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

// Per-run caps. API Direct billing is dominated by Twitter; Reddit is the
// cheapest endpoint at ~$0.003/request so it stays uncapped.
const MAX_TWITTER_QUERIES_PER_RUN = 10
const MAX_NEWS_QUERIES_PER_RUN = 10
const MAX_FORUMS_QUERIES_PER_RUN = 8
const MAX_YOUTUBE_QUERIES_PER_RUN = 5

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

  const { data: polls } = await supabase
    .from('polls')
    .select('id,topic,category,region')
    .eq('is_live', true)

  if (!polls?.length) {
    log.push('[B2C] No live polls found')
    return { workspace: 'B2C', scraped: 0, preFiltered: 0, classified: 0, postFiltered: 0, inserted: 0, skipped: 0, updatedPolls: 0, duration: 0, log }
  }

  // Prioritize polls with fewer voices
  const voiceCounts: Record<string, number> = {}
  for (const p of polls) {
    const { count } = await supabase.from('poll_voices').select('*', { count: 'exact', head: true }).eq('poll_id', p.id)
    voiceCounts[p.id] = count ?? 0
  }
  polls.sort((a, b) => (voiceCounts[a.id] ?? 0) - (voiceCounts[b.id] ?? 0))

  const targetPolls = polls.slice(0, 40)
  log.push(`[B2C] ${targetPolls.length} polls targeted (${polls.length} total live)`)

  const withOpts: { id: string; topic: string; category: string | null; region: string | null; options: { name: string }[] }[] = []
  for (const p of targetPolls) {
    const { data: o } = await supabase.from('poll_options').select('name').eq('poll_id', p.id)
    withOpts.push({ ...p, options: o ?? [] })
  }

  const globalCfg = getCountryConfig('')
  setCountryFilter(globalCfg)

  // Rotate which polls generate search queries each run so we cover all polls
  // over multiple runs instead of always querying the same 15
  const runOffset = Math.floor(Date.now() / 60_000) % Math.max(withOpts.length, 1)
  const rotated = [...withOpts.slice(runOffset), ...withOpts.slice(0, runOffset)]

  // Build two styles of queries for diversity:
  // 1. Short keyword queries (broad reach)
  // 2. Phrase-style queries (precise match)
  const IMPORTANT_SHORT = new Set(['us', 'uk', 'eu', 'ai', 'un', 'uae', 'imf'])
  const topicQueries: string[] = []
  for (const p of rotated.slice(0, 20)) {
    const words = p.topic
      .replace(/[?!.,'"—–\-]/g, ' ')
      .split(/\s+/)
      .filter(w => w.length > 3 || IMPORTANT_SHORT.has(w.toLowerCase()))
      .slice(0, 5)
    if (words.length >= 2) topicQueries.push(words.join(' '))

    // Also add a tighter 2-3 word phrase from the core subject
    const core = words.filter(w => w.length > 4).slice(0, 3)
    if (core.length >= 2) topicQueries.push(core.join(' '))
  }
  // Deduplicate
  const seen = new Set<string>()
  const uniqueQueries = topicQueries.filter(q => {
    const k = q.toLowerCase()
    if (seen.has(k)) return false
    seen.add(k)
    return true
  })

  const CATEGORY_SUBS: Record<string, string[]> = {
    'US Politics': ['politics', 'PoliticalDiscussion', 'NeutralPolitics', 'Conservative', 'Liberal'],
    'Global Power': ['geopolitics', 'worldnews', 'internationalpolitics'],
    'Tech & AI': ['technology', 'artificial', 'Futurology', 'singularity'],
    'Economy': ['economics', 'economy', 'finance', 'personalfinance'],
    'Climate': ['climate', 'energy', 'environment', 'RenewableEnergy'],
    'Middle East': ['MiddleEast', 'lebanon', 'arabs', 'saudiarabia'],
    'Geopolitics': ['geopolitics', 'worldnews', 'GlobalTalk'],
  }
  const activeCats = new Set(withOpts.map(p => p.category).filter(Boolean))
  const defaultSubs = ['worldnews', 'politics', 'technology', 'economics', 'news', 'geopolitics']
  const categorySubs = [...activeCats].flatMap(c => CATEGORY_SUBS[c!] ?? [])
  const allSubs = [...new Set([...defaultSubs, ...categorySubs])]

  log.push(`[B2C] ${uniqueQueries.length} queries, ${allSubs.length} subreddits (offset ${runOffset})`)

  // Cap expensive endpoints. Reddit stays uncapped (cheapest endpoint).
  const twitterQueries = capQueries('Twitter', uniqueQueries, MAX_TWITTER_QUERIES_PER_RUN)
  const newsQueries    = capQueries('News',    uniqueQueries, MAX_NEWS_QUERIES_PER_RUN)
  const youtubeQueries = capQueries('YouTube', uniqueQueries, MAX_YOUTUBE_QUERIES_PER_RUN)

  const SCRAPER_TIMEOUT = 25_000
  const [r, t, n, yt] = await Promise.allSettled([
    withTimeout(scrapeReddit(allSubs, uniqueQueries), SCRAPER_TIMEOUT, 'Reddit'),
    withTimeout(scrapeTwitter(twitterQueries, '', globalCfg), SCRAPER_TIMEOUT, 'Twitter'),
    withTimeout(scrapeNews(newsQueries, '', 20, globalCfg), SCRAPER_TIMEOUT, 'News'),
    withTimeout(scrapeYouTube(youtubeQueries, ''), SCRAPER_TIMEOUT, 'YouTube'),
  ])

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

  const relevant = preFilterRelevance(all, withOpts, topicQueries, undefined)
  log.push(`[B2C] Pre-filter: ${all.length} -> ${relevant.length}`)

  // 50 posts × ~60 tokens output each ≈ 3000 tokens, well under the
  // 4096-token cap Claude has been pinned to. Above ~60 the classifier
  // truncates and the JSON parse drops to zero matches.
  let toClassify = relevant
  if (relevant.length > 50) {
    relevant.sort((a, b) => b.engagement - a.engagement)
    toClassify = relevant.slice(0, 50)
  }

  let allCls: Map<string, Classification>
  try {
    allCls = await classifyBatch(toClassify, withOpts, '')
    log.push(`[B2C] Classified: ${allCls.size}`)
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    log.push(`[B2C] Classification error: ${msg}`)
    allCls = new Map()
  }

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
    const refreshed = await refreshSourcesForActivePolls(supabase, polls)
    if (refreshed > 0) log.push(`[B2C] Source refresh: ${refreshed} new articles`)
  } catch (e) {
    log.push(`[B2C] Source refresh error: ${e instanceof Error ? e.message : String(e)}`)
  }

  // Snapshot current percentages for ALL active polls into poll_trends
  try {
    const snapped = await snapshotAllPollTrends(polls.map(p => p.id))
    if (snapped > 0) log.push(`[B2C] Trend snapshot: ${snapped} polls`)
  } catch (e) {
    log.push(`[B2C] Trend snapshot error: ${e instanceof Error ? e.message : String(e)}`)
  }

  const dur = +((Date.now() - start) / 1000).toFixed(1)
  log.push(`[B2C] Done in ${dur}s — ${affected.length} polls updated`)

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
