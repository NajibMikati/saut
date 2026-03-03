import { createServiceClient } from '@/lib/supabase/server'
import { scrapeReddit } from './scrape-reddit'
import { scrapeNews } from './scrape-news'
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

  const [redditPosts, newsPosts] = await Promise.all([
    scrapeReddit(keywords, 30),
    scrapeNews(keywords, 15),
  ])

  const allPosts = [...redditPosts, ...newsPosts]
  console.log(`[Pipeline] Scraped ${redditPosts.length} Reddit + ${newsPosts.length} News = ${allPosts.length}`)

  if (allPosts.length === 0) {
    return { polls: polls.length, scraped: 0, inserted: 0, skipped: 0 }
  }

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
