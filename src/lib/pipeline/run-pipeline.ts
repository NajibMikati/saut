import { createServiceClient } from '@/lib/supabase/server'
import { scrapeVoices } from './scrape-free'
import { classifyForPoll, generateSearchQueries } from './classify'
import { ingestVoices } from './ingest'
import { updatePollStats } from './update-stats'
import type { PollWithOptions, ClassifiedVoice, PipelineResult } from './types'

const POLL_CONCURRENCY = 4 // No API Direct bottleneck → run polls in parallel
const SCRAPE_LIMITS = { twitter: 40, reddit: 60 }

export async function runPipeline(): Promise<PipelineResult> {
  const supabase = createServiceClient()
  const t0 = Date.now()
  console.log('[Pipeline] Starting in-house voice pipeline...')

  const { data: polls } = await supabase
    .from('polls')
    .select('id, topic, category, region')
    .eq('region', 'Lebanon')
    .eq('is_live', true)

  if (!polls || polls.length === 0) {
    console.log('[Pipeline] No active Lebanese polls')
    return empty()
  }

  // Load options + generate queries in parallel for ALL polls at once
  const pollsReady: PollWithOptions[] = await Promise.all(
    polls.map(async (p) => {
      const [{ data: opts }, queries] = await Promise.all([
        supabase.from('poll_options').select('id, name').eq('poll_id', p.id),
        generateSearchQueries(p.topic),
      ])
      return { ...p, options: opts ?? [], searchQueries: queries }
    }),
  )

  console.log(`[Pipeline] ${pollsReady.length} polls loaded, starting scrape+classify...`)

  // Process polls in parallel batches
  let totalScraped = 0
  let totalClassified = 0
  const allVoices: ClassifiedVoice[] = []
  const perPoll: PipelineResult['perPoll'] = {}

  for (let i = 0; i < pollsReady.length; i += POLL_CONCURRENCY) {
    const batch = pollsReady.slice(i, i + POLL_CONCURRENCY)

    const batchResults = await Promise.all(
      batch.map(async (poll) => {
        const tag = poll.id.slice(0, 25)
        console.log(`[Pipeline] [${tag}] Scraping...`)

        const posts = await scrapeVoices(poll.searchQueries, SCRAPE_LIMITS)
        console.log(`[Pipeline] [${tag}] ${posts.length} posts`)

        if (posts.length === 0) return { poll, posts: [], voices: [] as ClassifiedVoice[] }

        const voices = await classifyForPoll(posts, poll)
        console.log(`[Pipeline] [${tag}] ${voices.length} relevant`)

        return { poll, posts, voices }
      }),
    )

    for (const { poll, posts, voices } of batchResults) {
      totalScraped += posts.length
      totalClassified += voices.length
      allVoices.push(...voices)
      perPoll[poll.id] = { scraped: posts.length, classified: voices.length, inserted: 0 }
    }
  }

  console.log(`[Pipeline] Totals: ${totalScraped} scraped, ${totalClassified} classified`)

  // Ingest all voices
  const { inserted, skipped } = allVoices.length > 0
    ? await ingestVoices(allVoices)
    : { inserted: 0, skipped: 0 }
  console.log(`[Pipeline] Ingested: ${inserted} new, ${skipped} skipped`)

  for (const v of allVoices) {
    const entry = perPoll[v.pollId]
    if (entry) entry.inserted++
  }

  // Update stats for polls that got new voices
  const affectedPolls = [...new Set(allVoices.map((v) => v.pollId))]
  if (affectedPolls.length > 0) {
    await updatePollStats(affectedPolls)
    console.log(`[Pipeline] Stats updated for ${affectedPolls.length} polls`)
  }

  const dur = +((Date.now() - t0) / 1000).toFixed(1)
  console.log(`[Pipeline] Done in ${dur}s`)

  return {
    polls: pollsReady.length,
    scraped: totalScraped,
    classified: totalClassified,
    inserted,
    skipped,
    updatedPolls: affectedPolls.length,
    durationSeconds: dur,
    perPoll,
  }
}

function empty(): PipelineResult {
  return { polls: 0, scraped: 0, classified: 0, inserted: 0, skipped: 0, updatedPolls: 0, durationSeconds: 0, perPoll: {} }
}
