import { createServiceClient } from '@/lib/supabase/server'
import { scrapeForPoll } from './scrape'
import { classifyForPoll, generateSearchQueries } from './classify'
import { ingestVoices } from './ingest'
import { updatePollStats } from './update-stats'
import type { PollWithOptions, ClassifiedVoice, PipelineResult } from './types'

/**
 * Enterprise pipeline: for each active Lebanese poll, scrape targeted posts,
 * classify per-poll with GPT-4o-mini, ingest into poll_voices, and update stats.
 *
 * Uses the same API Direct + OpenAI stack as the B2C trending-check.
 */
export async function runPipeline(): Promise<PipelineResult> {
  const supabase = createServiceClient()
  const t0 = Date.now()
  console.log('[Pipeline] Starting poll-centric run...')

  // 1. Fetch all active Lebanese polls with their options
  const { data: polls } = await supabase
    .from('polls')
    .select('id, topic, category, region')
    .eq('region', 'Lebanon')
    .eq('is_live', true)

  if (!polls || polls.length === 0) {
    console.log('[Pipeline] No active Lebanese polls found')
    return { polls: 0, scraped: 0, classified: 0, inserted: 0, skipped: 0, updatedPolls: 0, durationSeconds: 0, perPoll: {} }
  }

  // 2. Load options for each poll + generate search queries via GPT
  const pollsReady: PollWithOptions[] = await Promise.all(
    polls.map(async (p) => {
      const [{ data: opts }, queries] = await Promise.all([
        supabase.from('poll_options').select('id, name').eq('poll_id', p.id),
        generateSearchQueries(p.topic),
      ])
      return { ...p, options: opts ?? [], searchQueries: queries }
    }),
  )

  console.log(`[Pipeline] ${pollsReady.length} polls ready:`)
  for (const p of pollsReady) {
    console.log(`  → ${p.id}: queries=[${p.searchQueries.join(', ')}]`)
  }

  // 3. For each poll: scrape → classify → collect
  let totalScraped = 0
  let totalClassified = 0
  const allVoices: ClassifiedVoice[] = []
  const perPoll: PipelineResult['perPoll'] = {}

  // Process 2 polls at a time to respect rate limits
  const CONCURRENCY = 2
  for (let i = 0; i < pollsReady.length; i += CONCURRENCY) {
    const batch = pollsReady.slice(i, i + CONCURRENCY)

    const batchResults = await Promise.all(
      batch.map(async (poll) => {
        console.log(`[Pipeline] Scraping for "${poll.id}"...`)
        const posts = await scrapeForPoll(poll.searchQueries)
        console.log(`[Pipeline]   "${poll.id}": ${posts.length} posts scraped`)

        if (posts.length === 0) return { poll, posts: [], voices: [] }

        console.log(`[Pipeline] Classifying ${posts.length} posts for "${poll.id}"...`)
        const voices = await classifyForPoll(posts, poll)
        console.log(`[Pipeline]   "${poll.id}": ${voices.length} classified as relevant`)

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

  console.log(`[Pipeline] Total: ${totalScraped} scraped, ${totalClassified} classified`)

  // 4. Ingest all classified voices in one pass
  const { inserted, skipped } = allVoices.length > 0
    ? await ingestVoices(allVoices)
    : { inserted: 0, skipped: 0 }
  console.log(`[Pipeline] Ingested: ${inserted} inserted, ${skipped} skipped`)

  // Track per-poll insertions
  const insertedByPoll: Record<string, number> = {}
  for (const v of allVoices) insertedByPoll[v.pollId] = (insertedByPoll[v.pollId] ?? 0) + 1
  for (const [pid, count] of Object.entries(insertedByPoll)) {
    if (perPoll[pid]) perPoll[pid].inserted = count
  }

  // 5. Update stats for affected polls
  const affectedPolls = [...new Set(allVoices.map((v) => v.pollId))]
  if (affectedPolls.length > 0) {
    await updatePollStats(affectedPolls)
    console.log(`[Pipeline] Updated stats for ${affectedPolls.length} polls`)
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
