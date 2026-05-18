import { createServiceClient } from '@/lib/supabase/server'
import { getCountryConfig } from './country-config'
import { buildSearchQueries } from './query-builder'
import { preFilterRelevance, postFilterConfidence } from './relevance'
import { scrapeReddit } from './scrapers/reddit'
import { scrapeTwitter } from './scrapers/twitter'
import { scrapeNews } from './scrapers/news'
import { scrapeYouTube } from './scrapers/youtube'
import { setCountryFilter } from './filters/account-filter'
import { classifyBatch } from './classify'
import { ingestVoices } from './ingest'
import { updatePollStats, snapshotAllPollTrends } from './stats'
import type { ScrapedPost, Classification, PipelineResult } from './types'
import { withTimeout } from './utils'
import { searchGoogleNewsRss } from '@/lib/rss-news'

// Per-run caps. Sized for the actual API Direct budget of $100/MONTH.
//
// Cron cadence: 12 runs/day (every 2 hours, see vercel.json).
// Per-run budget math:
//   Twitter:  8  × $0.006 = $0.048
//   News:     6  × $0.008 = $0.048
//   Reddit:   25 × $0.003 = $0.075
//   Forums / YouTube: disabled this phase (caps = 0)
//   API Direct subtotal: ~$0.17 / run
//   Anthropic (Claude Haiku 4.5, 1-2 chunks of 50 posts): ~$0.05 / run
//   Total ~$0.22 / run × 12 runs/day × 30 days ≈ $79/month
//   → inside the $100/month cap with ~$21 buffer.
//
// Setting a cap to 0 fully gates the scraper (the call is skipped
// and a "[Engine] X scraper disabled by quota." log line is emitted).
// The scraper files themselves are left intact for the moment caps
// are raised again.
const MAX_TWITTER_QUERIES_PER_RUN = 8
const MAX_NEWS_QUERIES_PER_RUN = 6
const MAX_FORUMS_QUERIES_PER_RUN = 0
const MAX_YOUTUBE_QUERIES_PER_RUN = 0
const MAX_REDDIT_QUERIES_PER_RUN = 25

// Reddit runs queries sequentially per call, which at 25 queries
// would blow the 30s wall-clock budget. We fan out 5 concurrent
// queries at a time via Promise.allSettled (see scrapeRedditConcurrent
// below) — 5 batches × ~3-5s/batch lands well under 30s.
const REDDIT_CONCURRENCY = 5

// Voice density target per live poll. Drives the urgency sort below.
const VOICE_TARGET = 200

// Classifier chunk size. Larger than this and Claude's 4096-token
// output cap truncates JSON; smaller is fine, just slower.
const CLASSIFY_CHUNK = 50

// Question-stem words to ignore when extracting proper-noun entities
// from poll topics (otherwise "Will" or "Should" always wins).
const QUESTION_STEMS = new Set([
  'Will', 'Should', 'Is', 'Are', 'Can', 'Do', 'Does', 'Has', 'Have',
  'Could', 'Would', 'May', 'Might', 'Was', 'Were',
])

const QUERY_STOPWORDS = new Set([
  'will', 'should', 'have', 'been', 'that', 'this', 'with', 'from',
  'what', 'when', 'where', 'which', 'their', 'there', 'about',
  'being', 'these', 'those', 'they', 'them', 'then', 'than', 'some',
  'such', 'more', 'most', 'many', 'much', 'very', 'also', 'only',
  'even', 'into', 'over', 'your', 'long', 'term',
])

interface PollForQueries {
  id: string
  topic: string
  category: string | null
  region: string | null
  options: { name: string; percentage?: number | null }[]
  currentVoiceCount: number
  urgency: number
}

function trimToQueryWords(text: string, limit = 5): string {
  return text
    .replace(/[?!.,'"—–\-:;]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 3 && !QUERY_STOPWORDS.has(w.toLowerCase()))
    .slice(0, limit)
    .join(' ')
}

function generateQueriesForPoll(poll: PollForQueries): string[] {
  const queries: string[] = []

  // (a) Topic-based — drop question stem, take 4-6 content words.
  const topicQ = trimToQueryWords(poll.topic, 5)
  if (topicQ) queries.push(topicQ)

  // (b) Leading-option text. If percentages are populated, pick the
  // top option; otherwise fall back to the first option.
  if (poll.options.length) {
    const sorted = [...poll.options].sort(
      (a, b) => (b.percentage ?? 0) - (a.percentage ?? 0),
    )
    const leading = sorted[0]!
    const optQ = trimToQueryWords(leading.name, 5)
    if (optQ) queries.push(optQ)
  }

  // (c) Category + proper-noun entities from the topic.
  const entities = poll.topic
    .replace(/[?!.,'"]/g, ' ')
    .split(/\s+/)
    .filter((w) => /^[A-Z]/.test(w) && w.length > 2 && !QUESTION_STEMS.has(w))
    .slice(0, 2)
    .join(' ')
  if (entities) {
    const cat = poll.category ? `${poll.category} ` : ''
    queries.push(`${cat}${entities}`.trim())
  }

  // Dedupe (case-insensitive) and drop blanks.
  const seen = new Set<string>()
  const out: string[] = []
  for (const q of queries) {
    const k = q.toLowerCase()
    if (!k || seen.has(k)) continue
    seen.add(k)
    out.push(q)
  }
  return out
}

function capQueries(label: string, queries: string[], max: number): string[] {
  if (queries.length > max) {
    console.log(`[Engine] ${label} queries capped: ${queries.length} → ${max}`)
    return queries.slice(0, max)
  }
  return queries
}

async function sendZeroVoiceAlert(args: {
  runId: string | undefined
  workspace: string
  scraped: number
  preFiltered: number
  classified: number
  filtered: number
  inserted: number
  startedAt: string
}) {
  try {
    const { Resend } = await import('resend')
    const resend = new Resend(process.env.RESEND_API_KEY!)
    const subject = args.scraped === 0
      ? '[Saut Alert] Pipeline ingested 0 voices — ALL SCRAPERS RETURNED EMPTY'
      : '[Saut Alert] Pipeline ingested 0 voices — classifier or filter rejected everything'

    const body = `Pipeline run completed but ingested 0 voices.

Workspace: ${args.workspace}
Run ID: ${args.runId ?? 'n/a'}
Started: ${args.startedAt}
Posts scraped:      ${args.scraped}
Posts pre-filtered: ${args.preFiltered}
Posts classified:   ${args.classified}
Posts post-filter:  ${args.filtered}
Voices inserted:    ${args.inserted}

Diagnosis hints:
- posts_scraped === 0
    → check API Direct billing at apidirect.io/dashboard
      (daily cap may be hit) or scan Vercel logs for 4xx/5xx
      from API Direct.

- posts_scraped > 0 but classified === 0
    → check Anthropic billing at console.anthropic.com
      (credits exhausted) or scan Vercel logs for Anthropic
      API errors.

- classified > 0 but inserted === 0
    → check the post-filter confidence threshold and the
      ingest dedup logic. Possible regression.

Supabase pipeline_runs filter: id = ${args.runId ?? 'n/a'}
`

    const from = process.env.ALERT_FROM_EMAIL || 'alerts@saut.app'
    const to = process.env.ALERT_TO_EMAIL || 'najib@saut.app'
    await resend.emails.send({ from, to, subject, text: body })
    console.log('[Alert] Zero-voice email sent')
  } catch (e) {
    console.error('[Alert] Failed to send Resend email:', (e as Error).message)
    // do not throw — alerting failure must not break the pipeline
  }
}

/* ─── Save news articles as poll_sources ─── */

async function saveNewsSources(
  supabase: ReturnType<typeof createServiceClient>,
  newsArticles: ScrapedPost[],
  classified: Map<string, Classification>,
  polls: { id: string; topic: string }[],
): Promise<number> {
  if (!newsArticles.length) return 0
  const pollIds = new Set([...classified.values()].map(c => c.pollId))
  if (!pollIds.size) return 0

  let saved = 0
  for (const pollId of pollIds) {
    const pollInfo = polls.find(p => p.id === pollId)
    if (!pollInfo) continue
    const pollWords = pollInfo.topic.toLowerCase().replace(/[?!.,'"]/g, '').split(/\s+/).filter(w => w.length > 3)

    // Find news articles relevant to this poll
    const relevant = newsArticles.filter(article => {
      const text = article.content.toLowerCase()
      return pollWords.filter(w => text.includes(w)).length >= 2
    }).slice(0, 5)

    if (!relevant.length) continue

    // Check existing sources to avoid duplicates
    const { data: existing } = await supabase
      .from('poll_sources')
      .select('headline')
      .eq('poll_id', pollId)
    const existingHeadlines = new Set((existing ?? []).map(s => s.headline?.toLowerCase()))

    const rows = relevant
      .filter(a => !existingHeadlines.has(a.content.toLowerCase()))
      .map(article => {
        const domain = (() => {
          try { return new URL(article.externalUrl ?? '').hostname.replace('www.', '') }
          catch { return article.authorName }
        })()
        return {
          poll_id: pollId,
          source_name: article.authorName || domain,
          headline: article.content,
          url: article.externalUrl ?? '',
          published_at: article.postedAt,
          credibility: 'HIGH CREDIBILITY',
          stance: 'Neutral',
          favicon: `https://www.google.com/s2/favicons?domain=${domain}&sz=32`,
        }
      })

    if (rows.length) {
      const { error } = await supabase.from('poll_sources').insert(rows)
      if (!error) saved += rows.length
    }
  }
  return saved
}

/* ─── Source Refresh: fetch fresh Google News for all active polls ─── */

async function refreshSourcesForActivePolls(
  supabase: ReturnType<typeof createServiceClient>,
  polls: { id: string; topic: string }[],
): Promise<number> {
  let added = 0

  for (const poll of polls) {
    try {
      const articles = await searchGoogleNewsRss(poll.topic, 6)
      if (!articles.length) continue

      const { data: existing } = await supabase
        .from('poll_sources')
        .select('headline')
        .eq('poll_id', poll.id)
      const existingSet = new Set(
        (existing ?? []).map(s => s.headline?.toLowerCase().slice(0, 40)),
      )

      const fresh = articles.filter(
        a => !existingSet.has(a.title.toLowerCase().slice(0, 40)),
      )
      if (!fresh.length) continue

      const rows = fresh.slice(0, 4).map(a => {
        const domain = (() => {
          try { return new URL(a.url).hostname.replace('www.', '') }
          catch { return 'news.google.com' }
        })()
        return {
          poll_id: poll.id,
          source_name: a.source || domain,
          headline: a.title,
          url: a.url,
          published_at: a.published_at,
          credibility: 'HIGH CREDIBILITY',
          stance: 'Neutral',
          favicon: `https://www.google.com/s2/favicons?domain=${domain}&sz=32`,
        }
      })

      const { error } = await supabase.from('poll_sources').insert(rows)
      if (!error) added += rows.length
    } catch {
      // non-fatal per poll
    }
  }
  return added
}

/* ─── B2C Pipeline: scrapes ALL live polls regardless of workspace ─── */

export async function runB2CPipeline(): Promise<PipelineResult> {
  const supabase = createServiceClient()
  const start = Date.now()
  const log: string[] = []
  log.push('[B2C] Starting B2C pipeline for all live polls')

  const { data: livePolls } = await supabase
    .from('polls')
    .select('id,topic,category,region,created_at')
    .eq('is_live', true)
    .eq('status', 'active')

  if (!livePolls?.length) {
    log.push('[B2C] No live polls found')
    return { workspace: 'B2C', scraped: 0, preFiltered: 0, classified: 0, postFiltered: 0, inserted: 0, skipped: 0, updatedPolls: 0, duration: 0, log }
  }

  // ─── Compute per-poll voice counts in ONE batched query ───
  // Old code ran N+1 SELECT count(*) per poll; with 100+ live polls
  // that's the slowest single thing in the run. PostgREST returns
  // rows, not aggregates, so we count client-side.
  const livePollIds = livePolls.map((p) => p.id)
  const { data: voiceRows } = await supabase
    .from('poll_voices')
    .select('poll_id')
    .in('poll_id', livePollIds)
    .limit(100_000)

  const countByPoll = new Map<string, number>()
  for (const v of voiceRows ?? []) {
    countByPoll.set(v.poll_id as string, (countByPoll.get(v.poll_id as string) ?? 0) + 1)
  }

  // Fetch all options for live polls in one query (includes percentage
  // so we can pick the leading option per poll for query generation).
  const { data: allOptions } = await supabase
    .from('poll_options')
    .select('poll_id,name,percentage')
    .in('poll_id', livePollIds)

  const optionsByPoll = new Map<string, { name: string; percentage: number | null }[]>()
  for (const o of allOptions ?? []) {
    const arr = optionsByPoll.get(o.poll_id as string) ?? []
    arr.push({ name: o.name as string, percentage: (o.percentage as number | null) ?? null })
    optionsByPoll.set(o.poll_id as string, arr)
  }

  // Urgency-sort: most-under-served polls first. Polls at or past the
  // target get urgency 0 and sink to the bottom but still receive
  // some attention via the trailing queries.
  const targetPolls: PollForQueries[] = livePolls
    .map((p) => {
      const current = countByPoll.get(p.id) ?? 0
      return {
        id: p.id,
        topic: p.topic,
        category: (p.category as string | null) ?? null,
        region: (p.region as string | null) ?? null,
        options: optionsByPoll.get(p.id) ?? [],
        currentVoiceCount: current,
        urgency: Math.max(0, VOICE_TARGET - current),
      }
    })
    .sort((a, b) => b.urgency - a.urgency)

  // Density histogram — published so we can compare run-to-run.
  const ranges = { '0-49': 0, '50-99': 0, '100-149': 0, '150-199': 0, '200+': 0 }
  for (const p of targetPolls) {
    const c = p.currentVoiceCount
    if (c < 50) ranges['0-49']++
    else if (c < 100) ranges['50-99']++
    else if (c < 150) ranges['100-149']++
    else if (c < 200) ranges['150-199']++
    else ranges['200+']++
  }
  const densityMsg = `[B2C] ${targetPolls.length} live polls. Urgency breakdown:`
  console.log(densityMsg)
  log.push(densityMsg)
  const histMsg = `[B2C] Voice density: ${JSON.stringify(ranges)}`
  console.log(histMsg)
  log.push(histMsg)

  // withOpts is the polls-with-options shape the rest of the pipeline
  // (preFilterRelevance, classifyBatch, saveNewsSources) consumes.
  const withOpts = targetPolls.map((p) => ({
    id: p.id,
    topic: p.topic,
    category: p.category,
    region: p.region,
    options: p.options.map((o) => ({ name: o.name })),
  }))

  const globalCfg = getCountryConfig('')
  setCountryFilter(globalCfg)

  // ─── Per-poll diverse query generation ───
  // Each poll yields up to 3 queries (topic / leading-option / category+entity).
  // We flatten across polls, tag each with the source poll's urgency,
  // and slice the top-K per platform. Most-urgent polls get covered first.
  const queriesByUrgency = targetPolls.flatMap((p) =>
    generateQueriesForPoll(p).map((q) => ({ pollId: p.id, query: q, urgency: p.urgency })),
  )
  queriesByUrgency.sort((a, b) => b.urgency - a.urgency)

  // Dedupe queries across polls (case-insensitive) before slicing so
  // we don't burn a Twitter slot on the same string twice.
  const seenQ = new Set<string>()
  const uniqueQueries: string[] = []
  for (const q of queriesByUrgency) {
    const k = q.query.toLowerCase()
    if (seenQ.has(k)) continue
    seenQ.add(k)
    uniqueQueries.push(q.query)
  }

  // Subreddit set — driven by active categories, same logic as before.
  const CATEGORY_SUBS: Record<string, string[]> = {
    'US Politics': ['politics', 'PoliticalDiscussion', 'NeutralPolitics', 'Conservative', 'Liberal'],
    'Global Power': ['geopolitics', 'worldnews', 'internationalpolitics'],
    'Tech & AI': ['technology', 'artificial', 'Futurology', 'singularity'],
    'Economy': ['economics', 'economy', 'finance', 'personalfinance'],
    'Climate': ['climate', 'energy', 'environment', 'RenewableEnergy'],
    'Middle East': ['MiddleEast', 'lebanon', 'arabs', 'saudiarabia'],
    'Geopolitics': ['geopolitics', 'worldnews', 'GlobalTalk'],
  }
  const activeCats = new Set(targetPolls.map((p) => p.category).filter(Boolean))
  const defaultSubs = ['worldnews', 'politics', 'technology', 'economics', 'news', 'geopolitics']
  const categorySubs = [...activeCats].flatMap((c) => CATEGORY_SUBS[c!] ?? [])
  const allSubs = [...new Set([...defaultSubs, ...categorySubs])]

  log.push(`[B2C] ${uniqueQueries.length} unique queries, ${allSubs.length} subreddits`)

  // Slice urgency-sorted queries per platform.
  const twitterQueries = capQueries('Twitter', uniqueQueries, MAX_TWITTER_QUERIES_PER_RUN)
  const newsQueries    = capQueries('News',    uniqueQueries, MAX_NEWS_QUERIES_PER_RUN)
  const redditQueries  = capQueries('Reddit',  uniqueQueries, MAX_REDDIT_QUERIES_PER_RUN)
  const youtubeQueries = capQueries('YouTube', uniqueQueries, MAX_YOUTUBE_QUERIES_PER_RUN)
  // Forums has no scraper wired (was routed via news+reddit). Cap
  // stays at 0 — no API spend regardless of voiding this reference.
  void MAX_FORUMS_QUERIES_PER_RUN

  // Quota-gated platforms. Cap=0 means "skip the call entirely and
  // log it so monitoring sees the gating, not a silent omission."
  // We keep youtubeQueries computed (cheap) and just skip the call.
  if (MAX_FORUMS_QUERIES_PER_RUN === 0) {
    const msg = '[Engine] Forums scraper disabled by quota.'
    console.log(msg)
    log.push(msg)
  }
  if (MAX_YOUTUBE_QUERIES_PER_RUN === 0) {
    const msg = '[Engine] YouTube scraper disabled by quota.'
    console.log(msg)
    log.push(msg)
  }

  // Per-scraper timeout budget. With capped, parallelized callers
  // each scraper finishes in well under 30s. 60s leaves headroom
  // for network jitter without blocking the whole pipeline.
  const SCRAPER_TIMEOUT = 60_000

  // Reddit fan-out — 5 concurrent calls at a time, batched. This
  // brings Reddit's wall-clock from 25×~2s = 50s sequential down
  // to ~5 batches × ~2-3s ≈ 12-15s.
  const redditPromise: Promise<ScrapedPost[]> =
    redditQueries.length === 0
      ? Promise.resolve([])
      : (async () => {
          const buckets: string[][] = []
          for (let i = 0; i < redditQueries.length; i += REDDIT_CONCURRENCY) {
            buckets.push(redditQueries.slice(i, i + REDDIT_CONCURRENCY))
          }
          const all: ScrapedPost[] = []
          for (const bucket of buckets) {
            const results = await Promise.allSettled(
              bucket.map((q) => scrapeReddit(allSubs, [q])),
            )
            for (const r of results) {
              if (r.status === 'fulfilled') all.push(...r.value)
            }
          }
          return all
        })()

  const twitterPromise: Promise<ScrapedPost[]> =
    twitterQueries.length === 0
      ? Promise.resolve([])
      : scrapeTwitter(twitterQueries, '', globalCfg)
  const newsPromise: Promise<ScrapedPost[]> =
    newsQueries.length === 0
      ? Promise.resolve([])
      : scrapeNews(newsQueries, '', 20, globalCfg)
  const youtubePromise: Promise<ScrapedPost[]> =
    MAX_YOUTUBE_QUERIES_PER_RUN === 0
      ? Promise.resolve([])
      : scrapeYouTube(youtubeQueries, '')

  const [r, t, n, yt] = await Promise.allSettled([
    withTimeout(redditPromise,  SCRAPER_TIMEOUT, 'Reddit'),
    withTimeout(twitterPromise, SCRAPER_TIMEOUT, 'Twitter'),
    withTimeout(newsPromise,    SCRAPER_TIMEOUT, 'News'),
    withTimeout(youtubePromise, SCRAPER_TIMEOUT, 'YouTube'),
  ])

  const apiCallsMsg = `[B2C] API calls: T=${twitterQueries.length} N=${newsQueries.length} F=${MAX_FORUMS_QUERIES_PER_RUN === 0 ? 0 : 0} YT=${MAX_YOUTUBE_QUERIES_PER_RUN === 0 ? 0 : youtubeQueries.length} R=${redditQueries.length}`
  console.log(apiCallsMsg)
  log.push(apiCallsMsg)

  const ok = (x: PromiseSettledResult<ScrapedPost[]>) => x.status === 'fulfilled' ? x.value : []
  const all = [...ok(r), ...ok(t), ...ok(n), ...ok(yt)]
  const scrapeMsg = `[B2C] Scraped: R${ok(r).length} X${ok(t).length} N${ok(n).length} YT${ok(yt).length} = ${all.length}`
  console.log(scrapeMsg)
  log.push(scrapeMsg)

  for (const [label, res] of [['Reddit', r], ['Twitter', t], ['News', n], ['YouTube', yt]] as const) {
    if (res.status === 'rejected') log.push(`[B2C] ${label} failed: ${(res.reason as Error)?.message?.slice(0, 80)}`)
  }

  if (!all.length) {
    log.push('[B2C] Nothing scraped')
    return { workspace: 'B2C', scraped: 0, preFiltered: 0, classified: 0, postFiltered: 0, inserted: 0, skipped: 0, updatedPolls: 0, duration: +((Date.now() - start) / 1000).toFixed(1), log }
  }

  const relevant = preFilterRelevance(all, withOpts, uniqueQueries, undefined)
  log.push(`[B2C] Pre-filter: ${all.length} -> ${relevant.length}`)

  // Highest-engagement first so the chunked classifier sees the most
  // signal-rich posts in the first chunks (in case of a downstream
  // cap or partial failure).
  relevant.sort((a, b) => b.engagement - a.engagement)

  // Chunked classification. Each chunk is bounded by CLASSIFY_CHUNK
  // (50) to stay under Claude's 4096-token output cap. Anthropic's
  // prompt cache makes the polls block cheap on every chunk after the
  // first.
  const allCls = new Map<string, Classification>()
  for (let i = 0; i < relevant.length; i += CLASSIFY_CHUNK) {
    const chunk = relevant.slice(i, i + CLASSIFY_CHUNK)
    try {
      const result = await classifyBatch(chunk, withOpts, '')
      for (const [k, v] of result) allCls.set(k, v)
      const chunkMsg = `[Classify] Chunk ${Math.floor(i / CLASSIFY_CHUNK) + 1}: ${result.size}/${chunk.length} matched`
      console.log(chunkMsg)
      log.push(chunkMsg)
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e)
      log.push(`[B2C] Classification error: ${msg}`)
    }
  }
  log.push(`[B2C] Classified total: ${allCls.size}`)

  const filtered = postFilterConfidence(allCls, relevant)
  log.push(`[B2C] Post-filter: ${allCls.size} -> ${filtered.size}`)

  const { inserted, skipped } = await ingestVoices(relevant, filtered)
  log.push(`[B2C] Inserted ${inserted}, skipped ${skipped}`)

  const affected = [...new Set([...filtered.values()].map(c => c.pollId))]
  if (affected.length) await updatePollStats(affected)

  // Save news articles as poll_sources for affected polls
  const newsSourcesSaved = await saveNewsSources(supabase, ok(n), filtered, withOpts)
  if (newsSourcesSaved > 0) log.push(`[B2C] Saved ${newsSourcesSaved} news sources`)

  // Refresh Google News sources for ALL active polls (not just classified ones)
  try {
    const refreshed = await refreshSourcesForActivePolls(supabase, livePolls)
    if (refreshed > 0) log.push(`[B2C] Source refresh: ${refreshed} new articles`)
  } catch (e) {
    log.push(`[B2C] Source refresh error: ${e instanceof Error ? e.message : String(e)}`)
  }

  // Snapshot current percentages for ALL active polls into poll_trends
  try {
    const snapped = await snapshotAllPollTrends(livePollIds)
    if (snapped > 0) log.push(`[B2C] Trend snapshot: ${snapped} polls`)
  } catch (e) {
    log.push(`[B2C] Trend snapshot error: ${e instanceof Error ? e.message : String(e)}`)
  }

  const dur = +((Date.now() - start) / 1000).toFixed(1)
  const doneMsg = `[Engine] Done in ${dur}s — ${affected.length} polls updated`
  console.log(doneMsg)
  log.push(doneMsg)

  if (inserted === 0) {
    await sendZeroVoiceAlert({
      runId: undefined,
      workspace: 'B2C',
      scraped: all.length,
      preFiltered: relevant.length,
      classified: allCls.size,
      filtered: filtered.size,
      inserted,
      startedAt: new Date(start).toISOString(),
    })
  }

  return {
    workspace: 'B2C',
    scraped: all.length,
    preFiltered: relevant.length,
    classified: allCls.size,
    postFiltered: filtered.size,
    inserted,
    skipped,
    updatedPolls: affected.length,
    duration: dur,
    log,
  }
}

async function logPipelineRun(
  supabase: ReturnType<typeof createServiceClient>,
  workspaceId: string,
  status: 'running' | 'completed' | 'failed',
  data?: Partial<PipelineResult> & { error?: string },
) {
  try {
    if (status === 'running') {
      const { data: row } = await supabase
        .from('pipeline_runs')
        .insert({ workspace_id: workspaceId, status: 'running' })
        .select('id')
        .single()
      return row?.id as string | undefined
    }
  } catch {
    // Table may not exist yet — non-fatal
  }
  return undefined
}

async function updatePipelineRun(
  supabase: ReturnType<typeof createServiceClient>,
  runId: string | undefined,
  status: 'completed' | 'failed',
  result: Partial<PipelineResult> & { error?: string },
) {
  if (!runId) return
  try {
    await supabase
      .from('pipeline_runs')
      .update({
        status,
        completed_at: new Date().toISOString(),
        scraped: result.scraped ?? 0,
        pre_filtered: result.preFiltered ?? 0,
        classified: result.classified ?? 0,
        inserted: result.inserted ?? 0,
        skipped: result.skipped ?? 0,
        duration_seconds: result.duration ?? 0,
        sources: {
          reddit: result.log?.find(l => l.includes('Scraped'))?.match(/R(\d+)/)?.[1] ?? '0',
          twitter: result.log?.find(l => l.includes('Scraped'))?.match(/X(\d+)/)?.[1] ?? '0',
          news: result.log?.find(l => l.includes('Scraped'))?.match(/N(\d+)/)?.[1] ?? '0',
          youtube: result.log?.find(l => l.includes('Scraped'))?.match(/YT(\d+)/)?.[1] ?? '0',
        },
        log: result.log ?? [],
        error: result.error ?? null,
      })
      .eq('id', runId)
  } catch {
    // Non-fatal
  }
}

export async function runPipelineForWorkspace(workspaceId: string): Promise<PipelineResult | { error: string }> {
  const supabase = createServiceClient()
  const start = Date.now()
  const log: string[] = []

  const runId = await logPipelineRun(supabase, workspaceId, 'running')

  const { data: ws } = await supabase
    .from('workspaces')
    .select('*')
    .eq('id', workspaceId)
    .single()
  if (!ws) {
    const err = { error: 'Workspace not found' }
    await updatePipelineRun(supabase, runId, 'failed', err)
    return err
  }
  log.push(`[Engine] ${ws.org_name} (${ws.country})`)

  const { data: monitors } = await supabase
    .from('monitors')
    .select('id,title,color,keywords,platforms,regions,monitor_polls(poll_id)')
    .eq('workspace_id', workspaceId)
    .eq('is_active', true)

  const pollIds = [
    ...new Set(
      (monitors ?? []).flatMap((m: { monitor_polls: { poll_id: string }[] }) =>
        m.monitor_polls.map((mp) => mp.poll_id),
      ),
    ),
  ]
  if (!pollIds.length) {
    const err = { error: 'No polls linked to active monitors' }
    await updatePipelineRun(supabase, runId, 'failed', err)
    return err
  }

  const { data: polls } = await supabase
    .from('polls')
    .select('id,topic,category,region')
    .in('id', pollIds)
    .eq('is_live', true)

  const withOpts: { id: string; topic: string; category: string | null; region: string | null; options: { name: string }[] }[] = []
  for (const p of polls ?? []) {
    const { data: o } = await supabase.from('poll_options').select('name').eq('poll_id', p.id)
    withOpts.push({ ...p, options: o ?? [] })
  }
  log.push(`[Engine] ${withOpts.length} polls, ${monitors?.length ?? 0} monitors`)

  if (!withOpts.length) {
    const err = { error: 'No live polls found' }
    await updatePipelineRun(supabase, runId, 'failed', err)
    return err
  }

  const cfg = getCountryConfig(ws.country ?? '')
  setCountryFilter(cfg)
  log.push(`[Engine] Country config: ${cfg.name} (${cfg.code}) — langs: ${cfg.languages.join(',')}`)

  const queries = buildSearchQueries(
    withOpts,
    (monitors ?? []) as { keywords: string[] | null }[],
    { country: ws.country ?? '', secondary_regions: ws.secondary_regions },
  )
  log.push(`[Engine] ${queries.twitter.length} queries, ${queries.reddit.subreddits.length} subreddits`)

  // Cap expensive endpoints per run.
  const twitterQueries = capQueries('Twitter', queries.twitter, MAX_TWITTER_QUERIES_PER_RUN)
  const newsQueries    = capQueries('News',    queries.news,    MAX_NEWS_QUERIES_PER_RUN)
  const forumsQueries  = capQueries('Forums',  queries.allKeywords ?? [], MAX_FORUMS_QUERIES_PER_RUN)
  const youtubeQueries = capQueries('YouTube', queries.news.slice(0, MAX_YOUTUBE_QUERIES_PER_RUN), MAX_YOUTUBE_QUERIES_PER_RUN)
  void forumsQueries // Reserved for future per-platform calls; currently routed via news + reddit.

  const SCRAPER_TIMEOUT = 25_000
  const [r, t, n, yt] = await Promise.allSettled([
    withTimeout(scrapeReddit(queries.reddit.subreddits, queries.reddit.queries), SCRAPER_TIMEOUT, 'Reddit'),
    withTimeout(scrapeTwitter(twitterQueries, ws.country ?? '', cfg), SCRAPER_TIMEOUT, 'Twitter'),
    withTimeout(scrapeNews(newsQueries, ws.country ?? '', 15, cfg), SCRAPER_TIMEOUT, 'News'),
    withTimeout(scrapeYouTube(youtubeQueries, ws.country ?? ''), SCRAPER_TIMEOUT, 'YouTube'),
  ])

  const ok = (x: PromiseSettledResult<ScrapedPost[]>) =>
    x.status === 'fulfilled' ? x.value : []

  const all = [...ok(r), ...ok(t), ...ok(n), ...ok(yt)]
  const scrapeMsg = `[Engine] Scraped: R${ok(r).length} X${ok(t).length} N${ok(n).length} YT${ok(yt).length} = ${all.length}`
  console.log(scrapeMsg)
  log.push(scrapeMsg)

  for (const [label, res] of [['Reddit', r], ['Twitter', t], ['News', n], ['YouTube', yt]] as const) {
    if (res.status === 'rejected') console.warn(`[Engine] ${label} failed:`, (res.reason as Error)?.message?.slice(0, 80))
  }

  if (!all.length) {
    console.log('[Engine] Nothing scraped')
    log.push('[Engine] Nothing scraped')
    const result: PipelineResult = {
      workspace: ws.org_name,
      scraped: 0, preFiltered: 0, classified: 0, postFiltered: 0,
      inserted: 0, skipped: 0, updatedPolls: 0,
      duration: +((Date.now() - start) / 1000).toFixed(1), log,
    }
    await updatePipelineRun(supabase, runId, 'completed', result)
    return result
  }

  const mKw = (monitors ?? []).flatMap((m: { keywords: string[] | null }) => m.keywords ?? [])
  const relevant = preFilterRelevance(all, withOpts, mKw, ws.country ?? undefined)
  console.log(`[Engine] Pre-filter: ${all.length} -> ${relevant.length}`)
  log.push(`[Engine] Pre-filter: ${all.length} -> ${relevant.length}`)

  let toClassify = relevant
  if (relevant.length > 40) {
    relevant.sort((a, b) => b.engagement - a.engagement)
    toClassify = relevant.slice(0, 40)
  }
  console.log(`[Engine] Classifying ${toClassify.length} posts against ${withOpts.length} polls`)
  let allCls: Map<string, Classification>
  try {
    allCls = await classifyBatch(toClassify, withOpts, ws.country ?? '')
    console.log(`[Engine] Classified: ${allCls.size}`)
    log.push(`[Engine] Classified: ${allCls.size}`)
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    console.error(`[Engine] Classification error: ${msg}`)
    log.push(`[Engine] Classification error: ${msg}`)
    allCls = new Map()
  }

  const filtered = postFilterConfidence(allCls, relevant)
  console.log(`[Engine] Post-filter: ${allCls.size} -> ${filtered.size}`)
  log.push(`[Engine] Post-filter: ${allCls.size} -> ${filtered.size}`)

  const { inserted, skipped } = await ingestVoices(relevant, filtered)
  console.log(`[Engine] Inserted ${inserted}, skipped ${skipped}`)
  log.push(`[Engine] Inserted ${inserted}, skipped ${skipped}`)

  const affected = [...new Set([...filtered.values()].map((c) => c.pollId))]
  if (affected.length) await updatePollStats(affected)

  // Save news articles as poll_sources
  const newsSourcesSaved = await saveNewsSources(supabase, ok(n), filtered, withOpts)
  if (newsSourcesSaved > 0) log.push(`[Engine] Saved ${newsSourcesSaved} news sources`)

  const dur = +((Date.now() - start) / 1000).toFixed(1)
  console.log(`[Engine] Done in ${dur}s`)
  log.push(`[Engine] Done in ${dur}s`)

  const result: PipelineResult = {
    workspace: ws.org_name,
    scraped: all.length,
    preFiltered: relevant.length,
    classified: allCls.size,
    postFiltered: filtered.size,
    inserted,
    skipped,
    updatedPolls: affected.length,
    duration: dur,
    log,
  }
  await updatePipelineRun(supabase, runId, 'completed', result)

  if (inserted === 0) {
    await sendZeroVoiceAlert({
      runId,
      workspace: ws.org_name,
      scraped: all.length,
      preFiltered: relevant.length,
      classified: allCls.size,
      filtered: filtered.size,
      inserted,
      startedAt: new Date(start).toISOString(),
    })
  }

  return result
}
