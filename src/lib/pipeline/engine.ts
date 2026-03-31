import { createServiceClient } from '@/lib/supabase/server'
import { getCountryConfig } from './country-config'
import { buildSearchQueries } from './query-builder'
import { preFilterRelevance, postFilterConfidence } from './relevance'
import { scrapeReddit } from './scrapers/reddit'
import { scrapeTwitter } from './scrapers/twitter'
import { scrapeNews } from './scrapers/news'
import { scrapeHackerNews } from './scrapers/hackernews'
import { scrapeTelegram } from './scrapers/telegram'
import { setCountryFilter } from './filters/account-filter'
import { classifyBatch } from './classify'
import { ingestVoices } from './ingest'
import { updatePollStats } from './stats'
import type { ScrapedPost, Classification, PipelineResult } from './types'
import { withTimeout } from './utils'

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
          hackernews: result.log?.find(l => l.includes('Scraped'))?.match(/HN(\d+)/)?.[1] ?? '0',
          telegram: result.log?.find(l => l.includes('Scraped'))?.match(/TG(\d+)/)?.[1] ?? '0',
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

  const SCRAPER_TIMEOUT = 25_000
  const [r, t, n, h, tg] = await Promise.allSettled([
    withTimeout(scrapeReddit(queries.reddit.subreddits, queries.reddit.queries), SCRAPER_TIMEOUT, 'Reddit'),
    withTimeout(scrapeTwitter(queries.twitter, ws.country ?? '', cfg), SCRAPER_TIMEOUT, 'Twitter'),
    withTimeout(scrapeNews(queries.news, ws.country ?? '', 15, cfg), SCRAPER_TIMEOUT, 'News'),
    withTimeout(scrapeHackerNews(queries.news.slice(0, 3)), SCRAPER_TIMEOUT, 'HN'),
    withTimeout(scrapeTelegram(ws.country ?? '', queries.allKeywords, 15, cfg), SCRAPER_TIMEOUT, 'Telegram'),
  ])

  const ok = (x: PromiseSettledResult<ScrapedPost[]>) =>
    x.status === 'fulfilled' ? x.value : []

  const all = [...ok(r), ...ok(t), ...ok(n), ...ok(h), ...ok(tg)]
  const scrapeMsg = `[Engine] Scraped: R${ok(r).length} X${ok(t).length} N${ok(n).length} HN${ok(h).length} TG${ok(tg).length} = ${all.length}`
  console.log(scrapeMsg)
  log.push(scrapeMsg)

  for (const [label, res] of [['Reddit', r], ['Twitter', t], ['News', n], ['HN', h], ['TG', tg]] as const) {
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
  if (relevant.length > 60) {
    relevant.sort((a, b) => b.engagement - a.engagement)
    toClassify = relevant.slice(0, 60)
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
  return result
}
