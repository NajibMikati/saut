import { createServiceClient } from '@/lib/supabase/server'
import { scrapeAll } from './scrape'
import { classifyBatch } from './classify'
import { ingestVoices } from './ingest'
import { updatePollStats } from './update-stats'

const STOP_WORDS = new Set([
  'should', 'does', 'have', 'been', 'from', 'with', 'that', 'this', 'your',
  'their', 'what', 'when', 'where', 'which', 'there', 'about', 'would', 'could',
  'other', 'into', 'than', 'them', 'made', 'real', 'will', 'more', 'most',
  'also', 'just', 'over', 'such', 'some', 'only', 'very', 'each', 'both',
  'after', 'before', 'between', 'under', 'through', 'during', 'above',
])

export async function runPipeline() {
  const supabase = createServiceClient()
  const t0 = Date.now()

  console.log('[Pipeline] Starting...')

  const { data: polls } = await supabase
    .from('polls')
    .select('id, topic, category, region')
    .eq('region', 'Lebanon')
    .eq('is_live', true)

  if (!polls || polls.length === 0) {
    return { error: 'No active Lebanese polls found' }
  }

  const pollsWithOpts = await Promise.all(
    polls.map(async (p) => {
      const { data: opts } = await supabase
        .from('poll_options')
        .select('name')
        .eq('poll_id', p.id)
      return { ...p, options: opts ?? [] }
    }),
  )

  // Extract search keywords from poll topics
  const keywords = [
    ...new Set(
      polls.flatMap((p) =>
        p.topic
          .toLowerCase()
          .replace(/[?.,!]/g, '')
          .split(/\s+/)
          .filter((w: string) => w.length > 3 && !STOP_WORDS.has(w)),
      ),
    ),
  ]

  console.log(`[Pipeline] ${polls.length} polls, ${keywords.length} keywords`)

  // Use API Direct (same as B2C trending-check) for Twitter, Reddit, Forums, News
  const allPosts = await scrapeAll(keywords, { social: 30, news: 15 })
  console.log(`[Pipeline] Scraped ${allPosts.length} posts via API Direct`)

  if (allPosts.length === 0) {
    return { polls: polls.length, scraped: 0, inserted: 0, skipped: 0 }
  }

  // Classify with GPT-4o-mini (same model as B2C)
  const classifications = await classifyBatch(allPosts, pollsWithOpts)
  console.log(`[Pipeline] Classified ${classifications.size}`)

  const { inserted, skipped } = await ingestVoices(allPosts, classifications)
  console.log(`[Pipeline] Inserted ${inserted}, skipped ${skipped}`)

  const affectedPolls = [...new Set([...classifications.values()].map((c) => c.pollId))]
  await updatePollStats(affectedPolls)
  console.log(`[Pipeline] Updated stats for ${affectedPolls.length} polls`)

  const dur = ((Date.now() - t0) / 1000).toFixed(1)
  console.log(`[Pipeline] Done in ${dur}s`)

  return {
    polls: polls.length,
    scraped: allPosts.length,
    classified: classifications.size,
    inserted,
    skipped,
    updatedPolls: affectedPolls.length,
    durationSeconds: +dur,
  }
}
