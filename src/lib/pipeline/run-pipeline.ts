import { createServiceClient } from '@/lib/supabase/server'
import { scrapeVoices } from './scrape-free'
import { classifyForPoll } from './classify'
import { ingestVoices } from './ingest'
import { updatePollStats } from './update-stats'
import { buildAllQueries } from './query-builder'
import type { PollWithOptions, ClassifiedVoice, PipelineResult } from './types'

export async function runPipeline(): Promise<PipelineResult> {
  const supabase = createServiceClient()
  const t0 = Date.now()
  console.log('[Pipeline] Starting...')

  const { data: polls } = await supabase
    .from('polls')
    .select('id, topic, category, region')
    .eq('is_live', true)

  if (!polls || polls.length === 0) {
    console.log('[Pipeline] No active polls')
    return empty()
  }

  // 1. Generate search queries for ALL polls in one GPT call (~2s)
  const queryMap = await buildAllQueries(polls)

  // 2. Load options
  const pollsReady: PollWithOptions[] = await Promise.all(
    polls.map(async (p) => {
      const { data: opts } = await supabase
        .from('poll_options')
        .select('id, name')
        .eq('poll_id', p.id)

      const queries = queryMap[p.id] ?? { twitter: [], reddit: [] }
      return {
        ...p,
        options: opts ?? [],
        twitterQueries: queries.twitter,
        redditQueries: queries.reddit,
      }
    }),
  )

  console.log(`[Pipeline] ${pollsReady.length} polls ready`)
  for (const p of pollsReady) {
    console.log(`  [${p.id.slice(0, 28)}] T:${p.twitterQueries.join(' | ')}`)
  }

  // 3. Scrape + classify in batches of 3 (Reddit rate limits)
  let totalScraped = 0
  let totalClassified = 0
  const allVoices: ClassifiedVoice[] = []
  const perPoll: PipelineResult['perPoll'] = {}
  const BATCH = 3

  for (let i = 0; i < pollsReady.length; i += BATCH) {
    const batch = pollsReady.slice(i, i + BATCH)

    const results = await Promise.all(
      batch.map(async (poll) => {
        const tag = poll.id.slice(0, 25)

        const posts = await scrapeVoices(poll.twitterQueries, poll.redditQueries)
        if (posts.length === 0) return { poll, posts: [], voices: [] as ClassifiedVoice[] }

        console.log(`[${tag}] ${posts.length} posts → classify`)
        const voices = await classifyForPoll(posts, poll)
        console.log(`[${tag}] ${voices.length}/${posts.length} relevant`)

        return { poll, posts, voices }
      }),
    )

    for (const { poll, posts, voices } of results) {
      totalScraped += posts.length
      totalClassified += voices.length
      allVoices.push(...voices)
      perPoll[poll.id] = { scraped: posts.length, classified: voices.length, inserted: 0 }
    }
  }

  console.log(`[Pipeline] ${totalScraped} scraped, ${totalClassified} relevant`)

  // 5. Ingest
  const { inserted, skipped } = allVoices.length > 0
    ? await ingestVoices(allVoices)
    : { inserted: 0, skipped: 0 }
  console.log(`[Pipeline] ${inserted} inserted, ${skipped} dupes`)

  for (const v of allVoices) {
    const entry = perPoll[v.pollId]
    if (entry) entry.inserted++
  }

  // 6. Update stats
  const affectedPolls = [...new Set(allVoices.map((v) => v.pollId))]
  if (affectedPolls.length > 0) await updatePollStats(affectedPolls)

  const dur = +((Date.now() - t0) / 1000).toFixed(1)
  console.log(`[Pipeline] Done in ${dur}s`)

  return {
    polls: pollsReady.length, scraped: totalScraped, classified: totalClassified,
    inserted, skipped, updatedPolls: affectedPolls.length,
    durationSeconds: dur, perPoll,
  }
}

function empty(): PipelineResult {
  return { polls: 0, scraped: 0, classified: 0, inserted: 0, skipped: 0, updatedPolls: 0, durationSeconds: 0, perPoll: {} }
}
