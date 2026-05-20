/**
 * Live-poll reconciliation
 * ─────────────────────────────────────────────────────────────────────
 * Runs once per pipeline cron after the scrapers/classifier finish.
 * For every poll where is_live=true AND status='active', this:
 *
 *   (i)   Recomputes per-option stats so the dashboard's voice counts
 *         and percentages reflect reality (delegates to updatePollStats).
 *   (ii)  Writes a poll_trends snapshot if the last one is older than
 *         SNAPSHOT_STALE_MIN. This is the critical fix — without
 *         continuous snapshots the trend chart gets gaps.
 *   (iii) Resolves a real image_url for polls that still have null.
 *   (iv)  Infers a sensible region for polls with NULL or 'unknown'.
 *   (v)   Backfills missing author_avatar values, capped per run.
 *   (vi)  Repairs root-only external_url values, capped per run.
 *
 * Everything is idempotent and best-effort: a failed image fetch or
 * avatar lookup never blocks the rest of the run.
 */

import { createServiceClient } from '@/lib/supabase/server'
import { updatePollStats } from './stats'
import { resolvePollImage } from './image-resolver'

const SNAPSHOT_STALE_MIN = 30
const SNAPSHOT_STALE_MS = SNAPSHOT_STALE_MIN * 60_000
const AVATAR_CAP_PER_RUN = 10
const EXTERNAL_URL_CAP_PER_RUN = 20

export interface ReconciliationResult {
  polls_checked: number
  voice_counts_recomputed: number
  snapshots_written: number
  snapshots_skipped_recent: number
  images_resolved: number
  regions_fixed: number
  avatars_fetched: number
  sources_fixed: number
  errors: string[]
  duration_ms: number
}

interface PollRow {
  id: string
  topic: string
  category: string | null
  region: string | null
  image_url: string | null
}

interface VoiceRow {
  id: string
  poll_id: string
  platform: string | null
  author_handle: string | null
  author_avatar: string | null
  external_id: string | null
  external_url: string | null
}

/* ─── Region inference ─────────────────────────────────────────────── */

type RegionCode = 'global' | 'us' | 'eu' | 'mena' | 'asia' | 'latam' | 'africa'

interface RegionPattern {
  region: RegionCode
  terms: string[]
}

const REGION_PATTERNS: RegionPattern[] = [
  { region: 'us', terms: ['united states', 'america', 'american', 'usa', 'u.s.', 'biden', 'trump', 'congress', 'senate', 'pentagon', 'silicon valley', 'wall street', 'florida', 'california', 'texas', 'new york', 'washington'] },
  { region: 'eu', terms: ['european union', 'european', 'eu ', ' eu', 'britain', 'british', 'uk ', ' uk', 'england', 'germany', 'german', 'france', 'french', 'italy', 'italian', 'spain', 'spanish', 'poland', 'polish', 'ukraine', 'russia', 'russian', 'putin', 'macron', 'merkel', 'scholz', 'brussels', 'westminster'] },
  { region: 'mena', terms: ['middle east', 'iran', 'iranian', 'iraq', 'syria', 'saudi', 'saudi arabia', 'israel', 'israeli', 'palestine', 'palestinian', 'gaza', 'hezbollah', 'lebanon', 'lebanese', 'turkey', 'turkish', 'erdogan', 'uae', 'qatar', 'jordan', 'yemen', 'egypt', 'egyptian', 'tehran', 'baghdad', 'beirut', 'riyadh', 'tel aviv', 'mena'] },
  { region: 'asia', terms: ['china', 'chinese', 'beijing', 'xi jinping', 'japan', 'japanese', 'tokyo', 'india', 'indian', 'modi', 'delhi', 'mumbai', 'pakistan', 'pakistani', 'korea', 'korean', 'seoul', 'pyongyang', 'taiwan', 'taiwanese', 'hong kong', 'vietnam', 'thailand', 'philippines', 'singapore', 'indonesia', 'asean'] },
  { region: 'latam', terms: ['latin america', 'south america', 'brazil', 'brazilian', 'bolsonaro', 'lula', 'argentina', 'argentine', 'milei', 'mexico', 'mexican', 'amlo', 'colombia', 'colombian', 'venezuela', 'venezuelan', 'maduro', 'chile', 'peru', 'cuba', 'cuban'] },
  { region: 'africa', terms: ['africa', 'african', 'nigeria', 'nigerian', 'south africa', 'kenya', 'ethiopia', 'ghana', 'morocco', 'sudan', 'congo', 'ruwanda', 'rwanda', 'sahel', 'tunisia', 'algeria'] },
]

function inferRegion(topic: string): RegionCode {
  const lower = ' ' + topic.toLowerCase() + ' '
  const hits: RegionCode[] = []
  for (const p of REGION_PATTERNS) {
    if (p.terms.some((t) => lower.includes(t))) hits.push(p.region)
  }
  const uniq = Array.from(new Set(hits))
  if (uniq.length === 0) return 'global'
  if (uniq.length === 1) return uniq[0]!
  return 'global'
}

/* ─── Avatar fetching ──────────────────────────────────────────────── */

const API_DIRECT_KEY = process.env.API_DIRECT_KEY
const API_DIRECT_BASE = 'https://apidirect.io/v1'

async function fetchTwitterAvatar(handle: string): Promise<string | null> {
  const clean = handle.replace(/^@/, '').trim()
  if (!clean) return null

  // Try API Direct first — most reliable when it works.
  if (API_DIRECT_KEY) {
    try {
      const res = await fetch(`${API_DIRECT_BASE}/twitter/users?username=${encodeURIComponent(clean)}`, {
        headers: { 'X-API-Key': API_DIRECT_KEY },
        signal: AbortSignal.timeout(6000),
      })
      if (res.ok) {
        const data = (await res.json()) as { profile_image_url?: string; avatar?: string; user?: { profile_image_url?: string; avatar?: string } }
        const url = data.profile_image_url ?? data.avatar ?? data.user?.profile_image_url ?? data.user?.avatar
        if (url && typeof url === 'string' && url.startsWith('http')) return url
      }
    } catch {
      // fall through
    }
  }

  // unavatar.io: free, no key, redirects to a canonical avatar URL.
  // It always returns something, so we keep a HEAD probe to confirm
  // it isn't the default fallback. We accept the URL on a 200 with
  // a Content-Type of image/*.
  try {
    const url = `https://unavatar.io/twitter/${clean}`
    const res = await fetch(url, {
      method: 'HEAD',
      redirect: 'follow',
      signal: AbortSignal.timeout(6000),
    })
    const ct = res.headers.get('content-type') ?? ''
    if (res.ok && ct.startsWith('image/')) return url
  } catch {
    // ignore
  }
  return null
}

async function fetchRedditAvatar(handle: string): Promise<string | null> {
  const clean = handle.replace(/^u\//, '').replace(/^@/, '').trim()
  if (!clean) return null
  try {
    const res = await fetch(`https://www.reddit.com/user/${encodeURIComponent(clean)}/about.json`, {
      headers: { 'User-Agent': 'Saut/1.0 (poll reconciler)' },
      signal: AbortSignal.timeout(6000),
    })
    if (!res.ok) return null
    const data = (await res.json()) as { data?: { icon_img?: string; snoovatar_img?: string } }
    const raw = data.data?.snoovatar_img || data.data?.icon_img || ''
    if (typeof raw !== 'string') return null
    const cleaned = raw.split('?')[0]
    if (cleaned && cleaned.startsWith('http')) return cleaned
  } catch {
    // ignore
  }
  return null
}

async function fetchAvatarForVoice(v: VoiceRow): Promise<string | null> {
  const handle = v.author_handle?.trim()
  if (!handle) return null
  const platform = (v.platform ?? '').toLowerCase()
  if (platform === 'reddit') return fetchRedditAvatar(handle)
  if (platform === 'twitter' || platform === 'x' || platform === '') return fetchTwitterAvatar(handle)
  return null
}

/* ─── External URL repair ──────────────────────────────────────────── */

function isRootOrMissing(url: string | null): boolean {
  if (!url) return true
  try {
    const u = new URL(url)
    return u.pathname === '' || u.pathname === '/'
  } catch {
    return true
  }
}

function rebuildExternalUrl(v: VoiceRow): string | null {
  const id = v.external_id?.trim()
  if (!id) return null
  const platform = (v.platform ?? '').toLowerCase()
  if (platform === 'twitter' || platform === 'x') {
    if (v.author_handle) {
      const h = v.author_handle.replace(/^@/, '')
      return `https://x.com/${h}/status/${id}`
    }
    return `https://x.com/i/web/status/${id}`
  }
  if (platform === 'reddit') {
    return `https://www.reddit.com/comments/${id}`
  }
  return null
}

/* ─── Main reconciler ──────────────────────────────────────────────── */

export async function reconcileAllLivePolls(): Promise<ReconciliationResult> {
  const start = Date.now()
  const supabase = createServiceClient()
  const errors: string[] = []

  const result: ReconciliationResult = {
    polls_checked: 0,
    voice_counts_recomputed: 0,
    snapshots_written: 0,
    snapshots_skipped_recent: 0,
    images_resolved: 0,
    regions_fixed: 0,
    avatars_fetched: 0,
    sources_fixed: 0,
    errors,
    duration_ms: 0,
  }

  const { data: pollsRaw, error: pollsErr } = await supabase
    .from('polls')
    .select('id, topic, category, region, image_url')
    .eq('is_live', true)
    .eq('status', 'active')

  if (pollsErr) {
    errors.push(`polls fetch: ${pollsErr.message}`)
    result.duration_ms = Date.now() - start
    return result
  }
  const polls = (pollsRaw ?? []) as PollRow[]
  result.polls_checked = polls.length
  if (polls.length === 0) {
    result.duration_ms = Date.now() - start
    return result
  }
  const pollIds = polls.map((p) => p.id)

  // (i) Recompute voice/option stats. updatePollStats already handles
  // percentage, post_count, delta, and sentiment_score — exactly what
  // "voice_count fix" means in this codebase.
  try {
    await updatePollStats(pollIds)
    result.voice_counts_recomputed = pollIds.length
  } catch (e: unknown) {
    errors.push(`updatePollStats: ${e instanceof Error ? e.message : String(e)}`)
  }

  // (ii) Trend snapshots. Pull the most recent snapshot_at per poll in
  // one query (PostgREST: order desc + limit 1 per poll isn't native,
  // so we pull a small recent window and reduce client-side).
  const cutoff = new Date(Date.now() - 2 * SNAPSHOT_STALE_MS).toISOString()
  const { data: recentTrends } = await supabase
    .from('poll_trends')
    .select('poll_id, snapshot_at')
    .in('poll_id', pollIds)
    .gte('snapshot_at', cutoff)
    .order('snapshot_at', { ascending: false })
    .limit(10_000)

  const lastSnapshotAt = new Map<string, number>()
  for (const r of recentTrends ?? []) {
    const t = +new Date(r.snapshot_at as string)
    const cur = lastSnapshotAt.get(r.poll_id as string)
    if (cur === undefined || t > cur) lastSnapshotAt.set(r.poll_id as string, t)
  }
  const now = Date.now()
  const pollsNeedingSnapshot: string[] = []
  for (const p of polls) {
    const last = lastSnapshotAt.get(p.id)
    if (last !== undefined && now - last < SNAPSHOT_STALE_MS) {
      result.snapshots_skipped_recent++
    } else {
      pollsNeedingSnapshot.push(p.id)
    }
  }

  if (pollsNeedingSnapshot.length > 0) {
    const { data: opts } = await supabase
      .from('poll_options')
      .select('poll_id, name, percentage')
      .in('poll_id', pollsNeedingSnapshot)

    const rows: { poll_id: string; option_name: string; percentage: number | null; snapshot_at: string }[] = []
    const snapshotAt = new Date().toISOString()
    for (const o of opts ?? []) {
      rows.push({
        poll_id: o.poll_id as string,
        option_name: o.name as string,
        percentage: (o.percentage as number | null) ?? null,
        snapshot_at: snapshotAt,
      })
    }
    if (rows.length > 0) {
      const { error } = await supabase.from('poll_trends').insert(rows)
      if (error) {
        errors.push(`trend insert: ${error.message}`)
      } else {
        result.snapshots_written = pollsNeedingSnapshot.length
      }
    }
  }

  // (iii) Image resolution for polls with NULL image_url.
  const pollsNeedingImage = polls.filter((p) => !p.image_url)
  for (const p of pollsNeedingImage) {
    try {
      const url = await resolvePollImage({ id: p.id, topic: p.topic, category: p.category })
      if (url) {
        const { error } = await supabase
          .from('polls')
          .update({ image_url: url })
          .eq('id', p.id)
        if (!error) result.images_resolved++
      }
    } catch (e: unknown) {
      errors.push(`image ${p.id}: ${e instanceof Error ? e.message : String(e)}`)
    }
  }

  // (iv) Region inference.
  for (const p of polls) {
    const currentRegion = (p.region ?? '').toLowerCase()
    if (currentRegion && currentRegion !== 'unknown' && currentRegion !== 'null') continue
    const inferred = inferRegion(p.topic)
    const { error } = await supabase
      .from('polls')
      .update({ region: inferred })
      .eq('id', p.id)
    if (!error) result.regions_fixed++
  }

  // (v) Avatars — prioritize most-voiced polls. Pull poll voice counts
  // first, then pick voices from the top polls that need backfilling.
  const { data: voiceRowsForCount } = await supabase
    .from('poll_voices')
    .select('poll_id')
    .in('poll_id', pollIds)
    .limit(100_000)
  const countByPoll = new Map<string, number>()
  for (const v of voiceRowsForCount ?? []) {
    countByPoll.set(v.poll_id as string, (countByPoll.get(v.poll_id as string) ?? 0) + 1)
  }
  const pollPriority = [...pollIds].sort(
    (a, b) => (countByPoll.get(b) ?? 0) - (countByPoll.get(a) ?? 0)
  )

  const { data: voicesNeedingAvatar } = await supabase
    .from('poll_voices')
    .select('id, poll_id, platform, author_handle, author_avatar, external_id, external_url')
    .in('poll_id', pollIds)
    .is('author_avatar', null)
    .not('author_handle', 'is', null)
    .limit(500)

  const voicesByPoll = new Map<string, VoiceRow[]>()
  for (const v of (voicesNeedingAvatar ?? []) as VoiceRow[]) {
    const arr = voicesByPoll.get(v.poll_id) ?? []
    arr.push(v)
    voicesByPoll.set(v.poll_id, arr)
  }

  const avatarCandidates: VoiceRow[] = []
  for (const pid of pollPriority) {
    const list = voicesByPoll.get(pid)
    if (!list) continue
    for (const v of list) {
      avatarCandidates.push(v)
      if (avatarCandidates.length >= AVATAR_CAP_PER_RUN) break
    }
    if (avatarCandidates.length >= AVATAR_CAP_PER_RUN) break
  }

  for (const v of avatarCandidates) {
    try {
      const avatar = await fetchAvatarForVoice(v)
      if (avatar) {
        const { error } = await supabase
          .from('poll_voices')
          .update({ author_avatar: avatar })
          .eq('id', v.id)
        if (!error) result.avatars_fetched++
      }
    } catch (e: unknown) {
      errors.push(`avatar ${v.id}: ${e instanceof Error ? e.message : String(e)}`)
    }
  }

  // (vi) External URL fixes — repair root-only or missing URLs when we
  // have external_id + platform we can reconstruct from. Cap=20.
  const { data: voicesBadUrl } = await supabase
    .from('poll_voices')
    .select('id, poll_id, platform, author_handle, author_avatar, external_id, external_url')
    .in('poll_id', pollIds)
    .not('external_id', 'is', null)
    .limit(500)

  let sourcesFixed = 0
  for (const v of (voicesBadUrl ?? []) as VoiceRow[]) {
    if (sourcesFixed >= EXTERNAL_URL_CAP_PER_RUN) break
    if (!isRootOrMissing(v.external_url)) continue
    const rebuilt = rebuildExternalUrl(v)
    if (!rebuilt || rebuilt === v.external_url) continue
    const { error } = await supabase
      .from('poll_voices')
      .update({ external_url: rebuilt })
      .eq('id', v.id)
    if (!error) sourcesFixed++
  }
  result.sources_fixed = sourcesFixed

  result.duration_ms = Date.now() - start
  return result
}
