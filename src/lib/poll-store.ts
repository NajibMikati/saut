import type { Poll, PollOption, PollTrend, PollCategory } from '@/types'
import { createServiceClient } from './supabase/server'
import { processData as lttbProcess } from 'downsample-lttb'

// Cap the number of distinct snapshots we ship to the client. The chart
// can't render more than a few hundred points meaningfully and LTTB
// preserves the visual shape of the series. Per the latency audit this
// alone shrinks the trends payload from ~1.5 MB to <80 kB.
const TRENDS_SNAPSHOT_CAP = 500

interface DbPoll {
  id: string
  topic: string
  status: string
  is_live: boolean
  created_by: string
  tier_required: string
  sources: string[]
  languages: string[]
  category: string
  community_summary: string
  source_headline: string | null
  source_url: string | null
  image_url: string | null
  region: string | null
  created_at: string
  updated_at: string
}

interface DbOption {
  id: number
  poll_id: string
  name: string
  percentage: number
  post_count: number
  delta_24h: number
  keywords: string[]
  sentiment_score: number
}

function dbPollToApp(row: DbPoll): Poll {
  return {
    id: row.id,
    topic: row.topic,
    status: row.status as Poll['status'],
    is_live: row.is_live,
    created_by: row.created_by,
    tier_required: row.tier_required as Poll['tier_required'],
    sources: row.sources as Poll['sources'],
    languages: row.languages,
    category: row.category as PollCategory,
    community_summary: row.community_summary,
    image_url: row.image_url ?? undefined,
    region: row.region ?? undefined,
    created_at: row.created_at,
    updated_at: row.updated_at,
  }
}

function dbOptionToApp(row: DbOption): PollOption {
  return {
    name: row.name,
    percentage: row.percentage,
    post_count: row.post_count,
    delta_24h: row.delta_24h,
    keywords: row.keywords,
    top_posts: [],
    sentiment_score: row.sentiment_score,
  }
}

export async function getAllPolls(): Promise<Poll[]> {
  const supabase = createServiceClient()
  const { data, error } = await supabase
    .from('polls')
    .select('*')
    .eq('status', 'active')
    .eq('is_live', true)
    .order('created_at', { ascending: false })

  if (error) throw new Error(`Failed to fetch polls: ${error.message}`)
  return (data as DbPoll[]).map(dbPollToApp)
}

export async function getAllOptions(): Promise<Record<string, PollOption[]>> {
  const supabase = createServiceClient()
  const { data, error } = await supabase
    .from('poll_options')
    .select('*')

  if (error) throw new Error(`Failed to fetch options: ${error.message}`)

  const grouped: Record<string, PollOption[]> = {}
  for (const row of data as DbOption[]) {
    if (!grouped[row.poll_id]) grouped[row.poll_id] = []
    grouped[row.poll_id]!.push(dbOptionToApp(row))
  }
  return grouped
}

export async function getOptionsByPollIds(pollIds: string[]): Promise<Record<string, PollOption[]>> {
  if (pollIds.length === 0) return {}
  const supabase = createServiceClient()
  const { data, error } = await supabase
    .from('poll_options')
    .select('*')
    .in('poll_id', pollIds)

  if (error) throw new Error(`Failed to fetch options: ${error.message}`)

  const grouped: Record<string, PollOption[]> = {}
  for (const row of data as DbOption[]) {
    if (!grouped[row.poll_id]) grouped[row.poll_id] = []
    grouped[row.poll_id]!.push(dbOptionToApp(row))
  }
  return grouped
}

export async function getPollById(id: string): Promise<Poll | null> {
  const supabase = createServiceClient()
  const { data, error } = await supabase
    .from('polls')
    .select('*')
    .eq('id', id)
    .single()

  if (error || !data) return null
  return dbPollToApp(data as DbPoll)
}

export async function getOptionsByPollId(pollId: string): Promise<PollOption[]> {
  const supabase = createServiceClient()
  const { data, error } = await supabase
    .from('poll_options')
    .select('*')
    .eq('poll_id', pollId)
    .order('percentage', { ascending: false })

  if (error) return []
  return (data as DbOption[]).map(dbOptionToApp)
}

export async function addPoll(poll: Poll, pollOptions: PollOption[], sourceHeadline?: string, sourceUrl?: string, imageUrl?: string): Promise<void> {
  const supabase = createServiceClient()

  const { error: pollError } = await supabase.from('polls').insert({
    id: poll.id,
    topic: poll.topic,
    status: poll.status,
    is_live: poll.is_live,
    created_by: poll.created_by,
    tier_required: poll.tier_required,
    sources: poll.sources,
    languages: poll.languages,
    category: poll.category,
    community_summary: poll.community_summary,
    source_headline: sourceHeadline ?? null,
    source_url: sourceUrl ?? null,
    image_url: imageUrl ?? null,
    region: poll.region ?? null,
    created_at: poll.created_at,
    updated_at: poll.updated_at,
  })

  if (pollError) throw new Error(`Failed to insert poll: ${pollError.message}`)

  const optionRows = pollOptions.map((o) => ({
    poll_id: poll.id,
    name: o.name,
    percentage: o.percentage,
    post_count: o.post_count,
    delta_24h: o.delta_24h,
    keywords: o.keywords,
    sentiment_score: o.sentiment_score,
  }))

  const { error: optError } = await supabase.from('poll_options').insert(optionRows)
  if (optError) throw new Error(`Failed to insert options: ${optError.message}`)

  const trendRows = pollOptions.map((o) => ({
    poll_id: poll.id,
    option_name: o.name,
    percentage: o.percentage,
    snapshot_at: poll.created_at,
  }))
  await supabase.from('poll_trends').insert(trendRows)
}

export async function updatePollFields(pollId: string, fields: Record<string, unknown>): Promise<void> {
  const supabase = createServiceClient()
  await supabase.from('polls').update(fields).eq('id', pollId)
}

export async function deletePoll(pollId: string): Promise<void> {
  const supabase = createServiceClient()
  await supabase.from('polls').delete().eq('id', pollId)
}

export async function getAllQuestions(): Promise<string[]> {
  const supabase = createServiceClient()
  const { data, error } = await supabase
    .from('polls')
    .select('topic')

  if (error) return []
  return (data as { topic: string }[]).map((r) => r.topic)
}

export async function getTrends(pollId: string): Promise<PollTrend[]> {
  const supabase = createServiceClient()
  const { data, error } = await supabase
    .from('poll_trends')
    .select('poll_id, option_name, percentage, snapshot_at')
    .eq('poll_id', pollId)
    .order('snapshot_at', { ascending: true })

  if (error || !data) return []

  const rows = data as PollTrend[]
  if (rows.length === 0) return []

  // Trends are one row per (snapshot, option). Group by snapshot first so
  // we downsample on whole snapshots — losing an entire snapshot keeps the
  // per-option shape intact; losing individual option rows would break it.
  const snapshotMap = new Map<string, PollTrend[]>()
  const order: string[] = []
  for (const row of rows) {
    const key = row.snapshot_at
    const bucket = snapshotMap.get(key)
    if (bucket) {
      bucket.push(row)
    } else {
      snapshotMap.set(key, [row])
      order.push(key)
    }
  }

  if (order.length <= TRENDS_SNAPSHOT_CAP) return rows

  // Composite y-value per snapshot: sum of squared percentages.
  // Acts as a "movement intensity" proxy — snapshots where one option is
  // dominating (or two are flipping) score higher than a flat split, so
  // LTTB preserves the visually-interesting inflection points.
  const points = order.map<[number, number]>((snapshotAt, i) => {
    const bucket = snapshotMap.get(snapshotAt)!
    let intensity = 0
    for (const r of bucket) intensity += r.percentage * r.percentage
    return [i, intensity]
  })

  const sampled = lttbProcess(points, TRENDS_SNAPSHOT_CAP) as [number, number][]
  const keep = new Set<number>(sampled.map((p) => p[0]))

  const result: PollTrend[] = []
  for (let i = 0; i < order.length; i++) {
    if (!keep.has(i)) continue
    const bucket = snapshotMap.get(order[i]!)!
    for (const r of bucket) result.push(r)
  }
  return result
}

export async function getPollSource(pollId: string): Promise<{ headline: string | null; url: string | null }> {
  const supabase = createServiceClient()
  const { data, error } = await supabase
    .from('polls')
    .select('source_headline, source_url')
    .eq('id', pollId)
    .single()

  if (error || !data) return { headline: null, url: null }
  return { headline: data.source_headline, url: data.source_url }
}

export interface DbPollSource {
  id: number
  poll_id: string
  source_name: string
  headline: string
  url: string
  favicon: string | null
  stance: string
  credibility: string
  image_url: string | null
  published_at: string | null
  created_at: string
}

export async function getPollSources(pollId: string): Promise<DbPollSource[]> {
  const supabase = createServiceClient()
  const { data, error } = await supabase
    .from('poll_sources')
    .select('*')
    .eq('poll_id', pollId)
    .order('created_at', { ascending: true })

  if (error || !data) return []
  return data as DbPollSource[]
}

export interface NewPollSource {
  source_name: string
  headline: string
  url: string
  stance: string
  credibility?: string
  image_url?: string
  published_at?: string
}

const SOURCE_DOMAIN_MAP: Record<string, string> = {
  'cnn': 'cnn.com', 'bbc': 'bbc.com', 'axios': 'axios.com',
  'reuters': 'reuters.com', 'ap': 'apnews.com', 'ap news': 'apnews.com',
  'nbc': 'nbcnews.com', 'nbc news': 'nbcnews.com', 'abc': 'abcnews.go.com',
  'abc news': 'abcnews.go.com', 'cbs': 'cbsnews.com', 'cbs news': 'cbsnews.com',
  'fox': 'foxnews.com', 'fox news': 'foxnews.com', 'msnbc': 'msnbc.com',
  'the hill': 'thehill.com', 'politico': 'politico.com',
  'the washington post': 'washingtonpost.com', 'washington post': 'washingtonpost.com',
  'the new york times': 'nytimes.com', 'new york times': 'nytimes.com', 'nyt': 'nytimes.com',
  'the guardian': 'theguardian.com', 'guardian': 'theguardian.com',
  'bloomberg': 'bloomberg.com', 'cnbc': 'cnbc.com', 'the verge': 'theverge.com',
  'techcrunch': 'techcrunch.com', 'wired': 'wired.com', 'ars technica': 'arstechnica.com',
  'espn': 'espn.com', 'yahoo': 'yahoo.com', 'yahoo news': 'news.yahoo.com',
  'usa today': 'usatoday.com', 'dailymail': 'dailymail.co.uk', 'daily mail': 'dailymail.co.uk',
  'sky news': 'news.sky.com', 'al jazeera': 'aljazeera.com',
  'npr': 'npr.org', 'pbs': 'pbs.org', 'bbc news': 'bbc.com',
  'the atlantic': 'theatlantic.com', 'the economist': 'economist.com',
  'forbes': 'forbes.com', 'business insider': 'businessinsider.com',
  'insider': 'businessinsider.com', 'vox': 'vox.com', 'vice': 'vice.com',
  'time': 'time.com', 'newsweek': 'newsweek.com', 'the independent': 'independent.co.uk',
}

function resolveSourceDomain(url: string, sourceName: string): string {
  let domain = 'source'
  try { domain = new URL(url).hostname.replace('www.', '') } catch { /* ignore */ }

  const isGoogleRedirect = domain.includes('google.com') || domain.includes('google.co.')
  if (!isGoogleRedirect) return domain

  const nameKey = sourceName.trim().toLowerCase()
  if (SOURCE_DOMAIN_MAP[nameKey]) return SOURCE_DOMAIN_MAP[nameKey]!

  const cleaned = nameKey.replace(/^the\s+/, '').replace(/[^a-z0-9]/g, '')
  if (cleaned.length > 2) return `${cleaned}.com`

  return domain
}

export async function addPollSources(pollId: string, sources: NewPollSource[]): Promise<void> {
  if (sources.length === 0) return
  const supabase = createServiceClient()

  const rows = sources.map((s) => {
    const domain = resolveSourceDomain(s.url, s.source_name)

    return {
      poll_id: pollId,
      source_name: s.source_name || domain.split('.')[0]!,
      headline: s.headline,
      url: s.url,
      favicon: `https://www.google.com/s2/favicons?domain=${domain}&sz=32`,
      stance: s.stance,
      credibility: s.credibility ?? 'HIGH CREDIBILITY',
      image_url: s.image_url ?? null,
      published_at: s.published_at ?? null,
    }
  })

  const { error } = await supabase.from('poll_sources').insert(rows)
  if (error) throw new Error(`Failed to insert sources: ${error.message}`)
}

export async function addTrendPoints(points: PollTrend[]): Promise<void> {
  if (points.length === 0) return
  const supabase = createServiceClient()
  await supabase.from('poll_trends').insert(
    points.map((p) => ({
      poll_id: p.poll_id,
      option_name: p.option_name,
      percentage: p.percentage,
      snapshot_at: p.snapshot_at,
    })),
  )
}

export interface DbVoice {
  id: number
  poll_id: string
  platform: string
  author_name: string
  author_handle: string
  author_avatar: string | null
  content: string
  stance: string
  engagement: number
  external_id: string | null
  external_url: string | null
  posted_at: string | null
  created_at: string
}

export async function getPollVoices(pollId: string): Promise<DbVoice[]> {
  const supabase = createServiceClient()
  const { data, error } = await supabase
    .from('poll_voices')
    .select('*')
    .eq('poll_id', pollId)
    .order('engagement', { ascending: false })

  if (error || !data) return []
  return data as DbVoice[]
}

export interface NewVoice {
  platform: string
  author_name: string
  author_handle: string
  author_avatar?: string
  content: string
  stance: string
  engagement: number
  external_id?: string
  external_url?: string
  posted_at?: string
}

export async function addPollVoices(pollId: string, voices: NewVoice[]): Promise<void> {
  if (voices.length === 0) return
  const supabase = createServiceClient()

  const rows = voices.map((v) => ({
    poll_id: pollId,
    platform: v.platform,
    author_name: v.author_name,
    author_handle: v.author_handle,
    author_avatar: v.author_avatar ?? null,
    content: v.content,
    stance: v.stance,
    engagement: v.engagement,
    external_id: v.external_id ?? null,
    external_url: v.external_url ?? null,
    posted_at: v.posted_at ?? null,
  }))

  await supabase.from('poll_voices').insert(rows)
}

// ── Votes ──

export interface DbVote {
  id: number
  poll_id: string
  user_id: string
  option_name: string
  created_at: string
}

export async function getUserVote(pollId: string, userId: string): Promise<DbVote | null> {
  const supabase = createServiceClient()
  const { data, error } = await supabase
    .from('poll_votes')
    .select('*')
    .eq('poll_id', pollId)
    .eq('user_id', userId)
    .single()

  if (error || !data) return null
  return data as DbVote
}

export async function castVote(pollId: string, userId: string, optionName: string, ipHash?: string | null, fingerprint?: string | null): Promise<void> {
  const supabase = createServiceClient()
  const row: Record<string, unknown> = { poll_id: pollId, user_id: userId, option_name: optionName }
  if (ipHash) row.ip_hash = ipHash
  if (fingerprint) row.fingerprint = fingerprint
  const { error } = await supabase
    .from('poll_votes')
    .upsert(row, { onConflict: 'poll_id,user_id' })

  if (error) throw new Error(`Failed to cast vote: ${error.message}`)
}

export async function getVoteCounts(pollId: string): Promise<Record<string, number>> {
  const supabase = createServiceClient()
  const { data, error } = await supabase
    .rpc('get_vote_counts', { p_poll_id: pollId })

  if (error || !data) {
    const { data: fallback, error: fbErr } = await supabase
      .from('poll_votes')
      .select('option_name')
      .eq('poll_id', pollId)
    if (fbErr || !fallback) return {}
    const counts: Record<string, number> = {}
    for (const row of fallback as { option_name: string }[]) {
      counts[row.option_name] = (counts[row.option_name] ?? 0) + 1
    }
    return counts
  }

  const counts: Record<string, number> = {}
  for (const row of data as { option_name: string; cnt: number }[]) {
    counts[row.option_name] = row.cnt
  }
  return counts
}

export async function getTotalVotes(pollId: string): Promise<number> {
  const supabase = createServiceClient()
  const { count, error } = await supabase
    .from('poll_votes')
    .select('*', { count: 'exact', head: true })
    .eq('poll_id', pollId)

  if (error) return 0
  return count ?? 0
}

// ── Comments ──

export interface DbComment {
  id: number
  poll_id: string
  user_id: string
  user_name: string
  user_avatar: string | null
  content: string
  option_name: string | null
  likes: number
  created_at: string
}

export async function getPollComments(pollId: string): Promise<DbComment[]> {
  const supabase = createServiceClient()
  const { data, error } = await supabase
    .from('poll_comments')
    .select('*')
    .eq('poll_id', pollId)
    .order('created_at', { ascending: false })
    .limit(100)

  if (error || !data) return []
  return data as DbComment[]
}

export async function addComment(comment: {
  poll_id: string
  user_id: string
  user_name: string
  user_avatar?: string
  content: string
  option_name?: string
}): Promise<DbComment> {
  const supabase = createServiceClient()
  const { data, error } = await supabase
    .from('poll_comments')
    .insert({
      poll_id: comment.poll_id,
      user_id: comment.user_id,
      user_name: comment.user_name,
      user_avatar: comment.user_avatar ?? null,
      content: comment.content,
      option_name: comment.option_name ?? null,
    })
    .select()
    .single()

  if (error) throw new Error(`Failed to add comment: ${error.message}`)
  return data as DbComment
}

export async function likeComment(commentId: number): Promise<void> {
  const supabase = createServiceClient()
  await supabase.rpc('increment_comment_likes', { comment_id: commentId })
}

/**
 * Returns related polls + their options in ONE Supabase round-trip.
 *
 * Replaces the previous waterfall of getRelatedPolls() → getOptionsByPollIds()
 * (and a getPollById() lookup that's redundant when the caller already has the
 * current poll's category). Uses PostgREST's FK-embedded select so options
 * come back nested under each poll row.
 */
export async function getRelatedPollsWithOptions(
  currentId: string,
  currentCategory: string | null,
  count = 3,
): Promise<{ poll: Poll; options: PollOption[] }[]> {
  const supabase = createServiceClient()

  type Row = DbPoll & { poll_options: DbOption[] | null }

  async function fetchBatch(opts: {
    excludeIds: string[]
    category?: string | null
    limit: number
  }): Promise<Row[]> {
    let q = supabase
      .from('polls')
      .select('*, poll_options(*)')
      .eq('status', 'active')
      .eq('is_live', true)
      .order('created_at', { ascending: false })
      .limit(opts.limit)

    if (opts.category) q = q.eq('category', opts.category)
    if (opts.excludeIds.length === 1) {
      q = q.neq('id', opts.excludeIds[0]!)
    } else if (opts.excludeIds.length > 1) {
      q = q.not('id', 'in', `(${opts.excludeIds.join(',')})`)
    }
    const { data } = await q
    return (data ?? []) as Row[]
  }

  const primary = currentCategory
    ? await fetchBatch({ excludeIds: [currentId], category: currentCategory, limit: count })
    : []

  let rows: Row[] = primary
  if (rows.length < count) {
    const excludeIds = [currentId, ...rows.map((r) => r.id)]
    const more = await fetchBatch({ excludeIds, limit: count - rows.length })
    rows = rows.concat(more)
  }

  return rows.map((r) => ({
    poll: dbPollToApp(r),
    options: (r.poll_options ?? []).map(dbOptionToApp),
  }))
}

export async function getRelatedPolls(currentId: string, count = 3): Promise<Poll[]> {
  const supabase = createServiceClient()
  const current = await getPollById(currentId)

  if (!current) {
    const { data } = await supabase
      .from('polls')
      .select('*')
      .eq('status', 'active')
      .eq('is_live', true)
      .neq('id', currentId)
      .order('created_at', { ascending: false })
      .limit(count)
    return ((data ?? []) as DbPoll[]).map(dbPollToApp)
  }

  const { data: sameCat } = await supabase
    .from('polls')
    .select('*')
    .eq('status', 'active')
    .eq('is_live', true)
    .eq('category', current.category)
    .neq('id', currentId)
    .order('created_at', { ascending: false })
    .limit(count)

  const results = ((sameCat ?? []) as DbPoll[]).map(dbPollToApp)

  if (results.length < count) {
    const excludeIds = [currentId, ...results.map(p => p.id)]
    const { data: others } = await supabase
      .from('polls')
      .select('*')
      .eq('status', 'active')
      .eq('is_live', true)
      .not('id', 'in', `(${excludeIds.join(',')})`)
      .order('created_at', { ascending: false })
      .limit(count - results.length)
    results.push(...((others ?? []) as DbPoll[]).map(dbPollToApp))
  }

  return results
}

// ── Watchlist ──

export async function getWatchlist(userId: string): Promise<string[]> {
  const supabase = createServiceClient()
  const { data, error } = await supabase
    .from('poll_watchlist')
    .select('poll_id')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })

  if (error || !data) return []
  return (data as { poll_id: string }[]).map((r) => r.poll_id)
}

export async function addToWatchlist(userId: string, pollId: string): Promise<void> {
  const supabase = createServiceClient()
  await supabase
    .from('poll_watchlist')
    .upsert({ user_id: userId, poll_id: pollId }, { onConflict: 'user_id,poll_id' })
}

export async function removeFromWatchlist(userId: string, pollId: string): Promise<void> {
  const supabase = createServiceClient()
  await supabase
    .from('poll_watchlist')
    .delete()
    .eq('user_id', userId)
    .eq('poll_id', pollId)
}

export async function isOnWatchlist(userId: string, pollId: string): Promise<boolean> {
  const supabase = createServiceClient()
  const { count } = await supabase
    .from('poll_watchlist')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', userId)
    .eq('poll_id', pollId)
  return (count ?? 0) > 0
}

// ── Dashboard aggregate stats ──

export interface DashboardStats {
  totalPolls: number
  activePolls: number
  totalVoices: number
  totalSources: number
  avgSentiment: number
  watchlistCount: number
  categoryCounts: Record<string, number>
}

export async function getDashboardStats(userId: string): Promise<DashboardStats> {
  const supabase = createServiceClient()

  const [pollsRes, voicesRes, sourcesRes, optionsRes, watchlistRes] = await Promise.all([
    supabase.from('polls').select('id, status, category'),
    supabase.from('poll_voices').select('id', { count: 'exact', head: true }),
    supabase.from('poll_sources').select('id', { count: 'exact', head: true }),
    supabase.from('poll_options').select('sentiment_score'),
    supabase.from('poll_watchlist').select('id', { count: 'exact', head: true }).eq('user_id', userId),
  ])

  const polls = (pollsRes.data ?? []) as { id: string; status: string; category: string }[]
  const options = (optionsRes.data ?? []) as { sentiment_score: number }[]

  const categoryCounts: Record<string, number> = {}
  let activePolls = 0
  for (const p of polls) {
    categoryCounts[p.category] = (categoryCounts[p.category] ?? 0) + 1
    if (p.status === 'active') activePolls++
  }

  const avgSentiment = options.length > 0
    ? Math.round(options.reduce((s, o) => s + o.sentiment_score, 0) / options.length)
    : 0

  return {
    totalPolls: polls.length,
    activePolls,
    totalVoices: voicesRes.count ?? 0,
    totalSources: sourcesRes.count ?? 0,
    avgSentiment,
    watchlistCount: watchlistRes.count ?? 0,
    categoryCounts,
  }
}

export async function getWatchlistPolls(userId: string): Promise<{
  polls: Poll[]
  optionsMap: Record<string, PollOption[]>
  trendsMap: Record<string, PollTrend[]>
}> {
  const pollIds = await getWatchlist(userId)
  if (pollIds.length === 0) return { polls: [], optionsMap: {}, trendsMap: {} }

  const supabase = createServiceClient()

  const [pollsRes, optionsRes, trendsRes] = await Promise.all([
    supabase.from('polls').select('*').in('id', pollIds),
    supabase.from('poll_options').select('*').in('poll_id', pollIds),
    supabase.from('poll_trends').select('*').in('poll_id', pollIds).order('snapshot_at', { ascending: true }),
  ])

  const polls = ((pollsRes.data ?? []) as DbPoll[]).map(dbPollToApp)
  const orderedPolls = pollIds.map((id) => polls.find((p) => p.id === id)).filter(Boolean) as Poll[]

  const optionsMap: Record<string, PollOption[]> = {}
  for (const row of (optionsRes.data ?? []) as DbOption[]) {
    if (!optionsMap[row.poll_id]) optionsMap[row.poll_id] = []
    optionsMap[row.poll_id]!.push(dbOptionToApp(row))
  }

  const trendsMap: Record<string, PollTrend[]> = {}
  for (const row of (trendsRes.data ?? []) as { poll_id: string; option_name: string; percentage: number; snapshot_at: string }[]) {
    if (!trendsMap[row.poll_id]) trendsMap[row.poll_id] = []
    trendsMap[row.poll_id]!.push({
      poll_id: row.poll_id,
      option_name: row.option_name,
      percentage: row.percentage,
      snapshot_at: row.snapshot_at,
    })
  }

  return { polls: orderedPolls, optionsMap, trendsMap }
}
