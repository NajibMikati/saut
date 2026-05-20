/**
 * Trending check — discover real debates from social volume.
 * ─────────────────────────────────────────────────────────────────────
 * Stage 1: Pull ~100 highest-engagement social posts NOW.
 *   - Twitter: top tweets from the last 6h matching a politics/policy
 *     keyword list, ranked by engagement.
 *   - Reddit: top posts from the last 24h from a curated list of debate
 *     subreddits, ranked by score.
 *
 * Stage 2: Sonnet identifies enduring debates underneath the news volume.
 *   100 items → 4 chunks of 25 → 4 parallel Sonnet 4.6 calls. Each
 *   call returns a JSON array of debate candidates that pass all five
 *   editorial rules in the system prompt.
 *
 * Stage 3: Validate + insert each candidate.
 *   - Dedup vs existing poll topics (>70% string similarity → skip).
 *   - Validate options (2-4, each 4-7 words), topic ends with ?,
 *     category/region in their enums.
 *   - Insert with status='active', is_live=true.
 *   - Resolve a real image URL.
 */

import { NextRequest, NextResponse } from 'next/server'
import { randomUUID } from 'crypto'
import { searchTwitter, searchRedditAD } from '@/lib/apis/apidirect'
import { getAllQuestions, addPoll, updatePollFields } from '@/lib/poll-store'
import { resolvePollImage } from '@/lib/pipeline/image-resolver'
import { claudeText, parseClaudeJson } from '@/lib/anthropic'
import type { Poll, PollCategory, PollOption } from '@/types'

export const maxDuration = 300

/* ─── Auth ───────────────────────────────────────────────────────── */

function isAuthorized(req: NextRequest): boolean {
  const bearer = req.headers.get('authorization')?.replace(/^Bearer\s+/i, '')
  const make = req.headers.get('x-make-secret')
  const valid = [process.env.CRON_SECRET, process.env.PIPELINE_SECRET, process.env.MAKE_WEBHOOK_SECRET]
    .filter(Boolean) as string[]
  if (bearer && valid.includes(bearer)) return true
  if (make && make === process.env.MAKE_WEBHOOK_SECRET) return true
  return false
}

/* ─── Stage 1: pull trending posts ───────────────────────────────── */

interface TrendingItem {
  id: string
  platform: 'twitter' | 'reddit'
  engagement: number
  text: string
  url: string
  date: string
  subreddit?: string
}

const TWITTER_KEYWORDS = [
  'politics', 'election', 'climate', 'economy', 'AI war',
  'protest', 'court', 'supreme', 'government', 'policy',
  'immigration', 'energy', 'healthcare', 'tariff', 'sanctions', 'treaty',
]

const REDDIT_SUBREDDITS = [
  'worldnews', 'politics', 'news', 'economics', 'technology',
  'AskReddit', 'changemyview', 'geopolitics', 'NeutralPolitics',
]

const SIX_HOURS_MS = 6 * 60 * 60 * 1000
const ONE_DAY_MS = 24 * 60 * 60 * 1000

async function fetchTwitterTrending(): Promise<TrendingItem[]> {
  // Run a small, diverse subset of the keyword list in parallel to keep
  // request volume reasonable. The merged result is then ranked by
  // engagement and capped to 40.
  const selectedKeywords = ['politics', 'election', 'climate', 'economy', 'court', 'tariff']
  const results = await Promise.allSettled(
    selectedKeywords.map((kw) => searchTwitter(kw, 20))
  )
  const cutoff = Date.now() - SIX_HOURS_MS
  const items: TrendingItem[] = []
  const seenUrls = new Set<string>()

  for (const r of results) {
    if (r.status !== 'fulfilled') continue
    for (const p of r.value) {
      if (seenUrls.has(p.url)) continue
      seenUrls.add(p.url)
      const ts = p.date ? new Date(p.date).getTime() : Date.now()
      if (isNaN(ts) || ts < cutoff) continue
      const engagement = (p.likes ?? 0) + (p.retweets ?? 0) + (p.replies ?? 0) + (p.comments ?? 0)
      items.push({
        id: `tw_${seenUrls.size}`,
        platform: 'twitter',
        engagement,
        text: ((p.title || '') + ' ' + (p.snippet || '')).trim().slice(0, 600),
        url: p.url,
        date: p.date || new Date().toISOString(),
      })
    }
  }
  items.sort((a, b) => b.engagement - a.engagement)
  return items.slice(0, 40)
}

interface RedditPost {
  data: {
    id: string
    title: string
    selftext?: string
    permalink: string
    score: number
    num_comments: number
    created_utc: number
    subreddit: string
    stickied?: boolean
    over_18?: boolean
  }
}

// Reddit's public JSON aggressively blocks generic / cloud-IP user
// agents. The hosts old.reddit.com and api.reddit.com sometimes
// answer when www.reddit.com doesn't, and a desktop-browser-style
// UA tends to clear the bot heuristic. We try old.reddit.com first
// and fall back to www.reddit.com — and try .json and the unofficial
// search API as a final fallback.
const REDDIT_UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36'

async function fetchRedditJson(url: string): Promise<RedditPost[] | null> {
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': REDDIT_UA, 'Accept': 'application/json' },
      signal: AbortSignal.timeout(8000),
      redirect: 'follow',
    })
    if (!res.ok) return null
    const ct = res.headers.get('content-type') ?? ''
    if (!ct.includes('json')) return null
    const data = (await res.json()) as { data?: { children?: RedditPost[] } }
    return data.data?.children ?? null
  } catch {
    return null
  }
}

async function fetchOneSubreddit(sub: string): Promise<TrendingItem[]> {
  const endpoints = [
    `https://old.reddit.com/r/${sub}/top.json?t=day&limit=20`,
    `https://www.reddit.com/r/${sub}/top.json?t=day&limit=20`,
    `https://old.reddit.com/r/${sub}/hot.json?limit=20`,
  ]
  let children: RedditPost[] | null = null
  for (const url of endpoints) {
    children = await fetchRedditJson(url)
    if (children && children.length > 0) break
  }
  if (!children) return []

  const cutoff = Date.now() - ONE_DAY_MS
  const items: TrendingItem[] = []
  for (const c of children) {
    const d = c.data
    if (d.stickied || d.over_18) continue
    const ts = d.created_utc * 1000
    if (ts < cutoff) continue
    items.push({
      id: `rd_${d.id}`,
      platform: 'reddit',
      engagement: d.score + (d.num_comments * 2),
      text: ((d.title || '') + (d.selftext ? ` — ${d.selftext.slice(0, 400)}` : '')).slice(0, 600),
      url: `https://www.reddit.com${d.permalink}`,
      date: new Date(ts).toISOString(),
      subreddit: d.subreddit,
    })
  }
  return items
}

// API Direct fallback: Reddit's public JSON tends to block Vercel
// egress with a 403 / HTML page. searchRedditAD goes through the same
// API Direct key the rest of the pipeline uses and returns posts with
// the subreddit field populated. We query a representative set of
// hot debate terms and then dedupe by subreddit so each of our target
// subs gets fair representation.
const REDDIT_FALLBACK_QUERIES = [
  'politics', 'election', 'world news', 'economy', 'climate change',
  'technology AI', 'court ruling', 'protest', 'policy debate',
]

async function fetchRedditViaApiDirect(): Promise<TrendingItem[]> {
  const subSet = new Set(REDDIT_SUBREDDITS.map((s) => s.toLowerCase()))
  const results = await Promise.allSettled(
    REDDIT_FALLBACK_QUERIES.map((q) => searchRedditAD(q, 15))
  )
  const cutoff = Date.now() - ONE_DAY_MS
  const items: TrendingItem[] = []
  const seenUrls = new Set<string>()

  for (const r of results) {
    if (r.status !== 'fulfilled') continue
    for (const p of r.value) {
      if (seenUrls.has(p.url)) continue
      seenUrls.add(p.url)
      const subLower = (p.subreddit ?? '').toLowerCase()
      if (subSet.size > 0 && subLower && !subSet.has(subLower)) continue
      const ts = p.date ? new Date(p.date).getTime() : Date.now()
      if (isNaN(ts) || ts < cutoff) continue
      const engagement = (p.likes ?? 0) + (p.comments ?? 0) + (p.replies ?? 0)
      items.push({
        id: `rd_${seenUrls.size}`,
        platform: 'reddit',
        engagement,
        text: ((p.title || '') + (p.snippet ? ` — ${p.snippet.slice(0, 400)}` : '')).slice(0, 600),
        url: p.url,
        date: p.date || new Date().toISOString(),
        subreddit: p.subreddit,
      })
    }
  }
  items.sort((a, b) => b.engagement - a.engagement)
  return items
}

async function fetchRedditTrending(): Promise<TrendingItem[]> {
  // Try the public JSON first (cheap, no API quota), fall back to API
  // Direct when egress is blocked.
  const directResults = await Promise.allSettled(REDDIT_SUBREDDITS.map(fetchOneSubreddit))
  const directItems: TrendingItem[] = []
  for (const r of directResults) {
    if (r.status === 'fulfilled') directItems.push(...r.value)
  }
  if (directItems.length >= 10) {
    directItems.sort((a, b) => b.engagement - a.engagement)
    return directItems.slice(0, 60)
  }
  // Fallback: API Direct.
  const adItems = await fetchRedditViaApiDirect()
  // Combine whatever direct items we did get, prefer them.
  const merged = [...directItems, ...adItems]
  const seenUrls = new Set<string>()
  const out: TrendingItem[] = []
  for (const it of merged) {
    if (seenUrls.has(it.url)) continue
    seenUrls.add(it.url)
    out.push(it)
  }
  out.sort((a, b) => b.engagement - a.engagement)
  return out.slice(0, 60)
}

/* ─── Stage 2: Sonnet identifies debates ─────────────────────────── */

interface Candidate {
  poll_topic: string
  category: string
  region: string
  options: string[]
  reasoning: string
  source_post_ids: string[]
}

// Anthropic's published id for Sonnet 4.6. The dated alias
// (claude-sonnet-4-6-20251201) is not exposed by the API; the
// generation-only id is the supported form.
const SONNET_MODEL = 'claude-sonnet-4-6'

const SYSTEM_PROMPT = `You identify enduring public debates from social media trending volume. You will receive 25 currently-trending posts. Find the underlying DEBATE that explains the volume, not the news event.

A valid debate satisfies ALL FIVE rules:

1. RECOGNIZABLE — Someone in 3+ countries understands without context. No 'Should San Diego do X'. Yes to 'Should governments mandate armed security at houses of worship?'

2. ENDURING — Will matter in 6 months. No 'Will X celebrity be charged'. Yes to 'Should celebrities face the same accountability as ordinary citizens?'

3. TWO+ DEFENSIBLE SIDES — Reasonable adults can argue either side.

4. EXISTING DEBATE — Argued for 2+ years OR is the global form of an ongoing flashpoint (major election, treaty, war, crisis).

5. KNOWN ENTITIES — Globally recognizable names. Putin yes, Ken Paxton no. NATO yes, F.S.U. no.

Output JSON only:
[
  {
    "poll_topic": "clear question ending with ?",
    "category": "politics|geopolitics|economics|tech|climate|culture|society",
    "region": "global|us|eu|mena|asia|latam|africa",
    "options": ["side A 4-7 words", "side B 4-7 words"],
    "reasoning": "why this passes all 5 rules in one sentence",
    "source_post_ids": ["id1", "id2"]
  }
]

If a cluster fails any rule, OMIT it. Zero polls is acceptable. No prose. No markdown.`

function buildUserPrompt(items: TrendingItem[]): string {
  const lines = items.map((it) => {
    const meta = it.platform === 'reddit'
      ? `{id: "${it.id}", platform: "reddit", engagement: ${it.engagement}, subreddit: "${it.subreddit ?? ''}", text: ${JSON.stringify(it.text)}}`
      : `{id: "${it.id}", platform: "twitter", engagement: ${it.engagement}, text: ${JSON.stringify(it.text)}}`
    return meta
  })
  return `Trending posts (sorted by engagement):\n[\n  ${lines.join(',\n  ')}\n]\nIdentify enduring debates.`
}

async function identifyDebates(chunk: TrendingItem[]): Promise<{ candidates: Candidate[]; error?: string; rawSnippet?: string }> {
  let text = ''
  try {
    text = await claudeText(buildUserPrompt(chunk), {
      model: SONNET_MODEL,
      max_tokens: 4096,
      temperature: 0.3,
      system: SYSTEM_PROMPT,
    })
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err)
    console.error('[TrendingCheck] Sonnet call failed:', msg)
    return { candidates: [], error: msg }
  }
  try {
    const parsed = parseClaudeJson<Candidate[]>(text)
    if (!Array.isArray(parsed)) return { candidates: [], rawSnippet: text.slice(0, 300) }
    return { candidates: parsed }
  } catch {
    return { candidates: [], rawSnippet: text.slice(0, 300) }
  }
}

/* ─── Stage 3: validate + insert ─────────────────────────────────── */

const CATEGORY_ENUM = ['politics', 'geopolitics', 'economics', 'tech', 'climate', 'culture', 'society']
const REGION_ENUM = ['global', 'us', 'eu', 'mena', 'asia', 'latam', 'africa']

function mapCategory(raw: string): PollCategory {
  const lower = raw.toLowerCase()
  switch (lower) {
    case 'politics': return 'Politics'
    case 'geopolitics': return 'Geopolitics'
    case 'economics': case 'economy': return 'Economics'
    case 'tech': return 'Tech'
    case 'climate': return 'Climate'
    case 'culture': return 'Culture'
    case 'society': return 'Society'
    default: return 'Trending'
  }
}

interface ValidatedCandidate extends Candidate {
  normalizedTopic: string
}

function normalizeTopic(topic: string): string {
  return topic.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim()
}

function similarity(a: string, b: string): number {
  // Token-overlap Jaccard similarity. Cheap, robust enough for the
  // dedup window we care about (existing poll topics).
  const ta = new Set(a.split(' ').filter((w) => w.length >= 3))
  const tb = new Set(b.split(' ').filter((w) => w.length >= 3))
  if (ta.size === 0 || tb.size === 0) return 0
  let intersection = 0
  for (const w of ta) if (tb.has(w)) intersection++
  const union = ta.size + tb.size - intersection
  return union === 0 ? 0 : intersection / union
}

interface ValidationFailure {
  candidate: Candidate
  reason: string
}

function validateCandidate(c: Candidate, existingNormalized: string[]): { ok: true; normalized: ValidatedCandidate } | { ok: false; reason: string } {
  if (!c.poll_topic || typeof c.poll_topic !== 'string') return { ok: false, reason: 'missing topic' }
  const topic = c.poll_topic.trim()
  if (!topic.endsWith('?')) return { ok: false, reason: 'topic does not end with ?' }
  if (topic.length < 10 || topic.length > 200) return { ok: false, reason: 'topic length out of bounds' }

  if (!c.category || !CATEGORY_ENUM.includes(c.category.toLowerCase())) {
    return { ok: false, reason: `category "${c.category}" not in enum` }
  }
  if (!c.region || !REGION_ENUM.includes(c.region.toLowerCase())) {
    return { ok: false, reason: `region "${c.region}" not in enum` }
  }

  if (!Array.isArray(c.options) || c.options.length < 2 || c.options.length > 4) {
    return { ok: false, reason: `options count = ${c.options?.length ?? 0}` }
  }
  for (const opt of c.options) {
    if (typeof opt !== 'string') return { ok: false, reason: 'option is not string' }
    const words = opt.trim().split(/\s+/).filter(Boolean)
    if (words.length < 4 || words.length > 7) {
      return { ok: false, reason: `option "${opt}" has ${words.length} words (need 4-7)` }
    }
  }

  const normalized = normalizeTopic(topic)
  for (const ex of existingNormalized) {
    if (similarity(normalized, ex) > 0.7) {
      return { ok: false, reason: `>70% similarity to existing poll "${ex.slice(0, 60)}..."` }
    }
  }

  return { ok: true, normalized: { ...c, poll_topic: topic, normalizedTopic: normalized } }
}

function makePollId(topic: string): string {
  const slug = topic
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .slice(0, 50)
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
  return `${slug}-${randomUUID().slice(0, 6)}`
}

async function insertCandidate(c: ValidatedCandidate): Promise<{ id: string; topic: string; region: string; category: PollCategory } | null> {
  const category = mapCategory(c.category)
  const id = makePollId(c.poll_topic)
  const now = new Date().toISOString()

  const poll: Poll = {
    id,
    topic: c.poll_topic,
    status: 'active',
    is_live: true,
    created_by: 'system',
    tier_required: 'free',
    sources: ['x', 'reddit'],
    languages: ['en'],
    category,
    community_summary: c.reasoning || c.poll_topic,
    region: c.region.toLowerCase(),
    created_at: now,
    updated_at: now,
  }

  const pct = Math.floor(100 / c.options.length)
  const remainder = 100 - pct * c.options.length
  const options: PollOption[] = c.options.map((name, i) => ({
    name,
    percentage: pct + (i === 0 ? remainder : 0),
    post_count: 0,
    delta_24h: 0,
    keywords: [],
    top_posts: [],
    sentiment_score: 50,
  }))

  try {
    await addPoll(poll, options, undefined, undefined, undefined)
  } catch (err) {
    console.error(`[TrendingCheck] insert failed for "${c.poll_topic}":`, err)
    return null
  }

  // Image resolution is best-effort — don't roll back the poll if it
  // returns nothing.
  try {
    const img = await resolvePollImage({ id: poll.id, topic: poll.topic, category })
    if (img) await updatePollFields(poll.id, { image_url: img })
  } catch {
    // skip
  }

  console.log(`[TrendingCheck] Created ${poll.id}: ${poll.topic}`)
  return { id: poll.id, topic: poll.topic, region: poll.region!, category }
}

/* ─── Orchestrator ───────────────────────────────────────────────── */

async function runTrendingCheck() {
  const stageStart = Date.now()
  console.log('[TrendingCheck] Stage 1: pulling trending posts')

  const [twitter, reddit] = await Promise.all([
    fetchTwitterTrending(),
    fetchRedditTrending(),
  ])

  console.log(`[TrendingCheck] Stage 1 done in ${Date.now() - stageStart}ms: twitter=${twitter.length} reddit=${reddit.length}`)

  const all = [...twitter, ...reddit]
  if (all.length === 0) {
    return {
      stage1: { twitter: 0, reddit: 0, total: 0 },
      stage2: { candidates: 0 },
      stage3: { created: [], rejected: [], existingPolls: 0 },
    }
  }

  const stage2Start = Date.now()
  const CHUNK_SIZE = 25
  const chunks: TrendingItem[][] = []
  for (let i = 0; i < all.length; i += CHUNK_SIZE) chunks.push(all.slice(i, i + CHUNK_SIZE))

  const chunkResults = await Promise.allSettled(chunks.map(identifyDebates))
  const allCandidates: Candidate[] = []
  const claudeErrors: string[] = []
  const claudeSnippets: string[] = []
  for (const r of chunkResults) {
    if (r.status !== 'fulfilled') {
      claudeErrors.push(r.reason instanceof Error ? r.reason.message : String(r.reason))
      continue
    }
    allCandidates.push(...r.value.candidates)
    if (r.value.error) claudeErrors.push(r.value.error)
    if (r.value.rawSnippet) claudeSnippets.push(r.value.rawSnippet)
  }
  console.log(`[TrendingCheck] Stage 2 done in ${Date.now() - stage2Start}ms: ${allCandidates.length} candidates across ${chunks.length} chunks${claudeErrors.length ? ` (errors: ${claudeErrors.length})` : ''}`)
  if (claudeErrors.length > 0) console.error('[TrendingCheck] Sonnet errors:', claudeErrors)
  if (claudeSnippets.length > 0) console.warn('[TrendingCheck] Sonnet non-JSON snippets:', claudeSnippets)

  const stage3Start = Date.now()
  const existing = await getAllQuestions()
  const existingNormalized = existing.map(normalizeTopic)

  const created: { id: string; topic: string; region: string; category: PollCategory }[] = []
  const rejected: ValidationFailure[] = []

  // Process in-candidate dedup: as we accept, push to existingNormalized
  // so two candidates from different chunks describing the same debate
  // don't both insert.
  for (const cand of allCandidates) {
    const v = validateCandidate(cand, existingNormalized)
    if (!v.ok) {
      rejected.push({ candidate: cand, reason: v.reason })
      continue
    }
    const inserted = await insertCandidate(v.normalized)
    if (inserted) {
      created.push(inserted)
      existingNormalized.push(v.normalized.normalizedTopic)
    } else {
      rejected.push({ candidate: cand, reason: 'DB insert failed' })
    }
  }

  console.log(`[TrendingCheck] Stage 3 done in ${Date.now() - stage3Start}ms: created=${created.length} rejected=${rejected.length}`)

  return {
    stage1: { twitter: twitter.length, reddit: reddit.length, total: all.length },
    stage2: {
      candidates: allCandidates.length,
      chunks: chunks.length,
      errors: claudeErrors,
      non_json_snippets: claudeSnippets,
    },
    stage3: {
      created,
      rejected: rejected.slice(0, 20).map((r) => ({
        topic: r.candidate.poll_topic,
        reason: r.reason,
        reasoning: r.candidate.reasoning,
      })),
      existingPolls: existing.length,
    },
    duration_ms: Date.now() - stageStart,
  }
}

export async function POST(req: NextRequest): Promise<NextResponse> {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  try {
    const result = await runTrendingCheck()
    return NextResponse.json({ success: true, ...result })
  } catch (err) {
    console.error('[trending-check] error:', err)
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Internal error' },
      { status: 500 },
    )
  }
}

export async function GET(req: NextRequest): Promise<NextResponse> {
  // Same payload as POST — allows triggering from a browser / cron
  // tooling that prefers GET.
  return POST(req)
}
