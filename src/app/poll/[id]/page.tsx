import { notFound } from 'next/navigation'
import { getPollById, getOptionsByPollId, getRelatedPolls, getAllOptions } from '@/lib/poll-store'
import { getSeedTrends, getSeedSources, getSeedVoices, SEED_RESULTS } from '@/lib/seed'
import type { PollResult } from '@/types'
import { PollDetailClient } from './client'

export const dynamic = 'force-dynamic'

interface PollPageProps {
  params: Promise<{ id: string }>
}

function buildResult(pollId: string, options: import('@/types').PollOption[]): PollResult {
  const seed = SEED_RESULTS[pollId]
  if (seed) return { ...seed, options }

  const totalPosts = options.reduce((s, o) => s + o.post_count, 0)
  return {
    poll_id: pollId,
    options,
    total_posts: totalPosts,
    bot_filter_pct: Math.round(Math.random() * 5 * 10) / 10,
    platform_breakdown: { x: 45, reddit: 35, news: 20 },
    geo_breakdown: { US: 64, UK: 12, Canada: 8, Australia: 5, Other: 11 },
    language_breakdown: { en: 88, es: 6, fr: 3, de: 3 },
    last_updated: new Date().toISOString(),
  }
}

export default async function PollPage({ params }: PollPageProps): Promise<React.ReactElement> {
  const { id } = await params
  const poll = await getPollById(id)
  if (!poll) notFound()

  const options = await getOptionsByPollId(id)
  const result = buildResult(id, options)
  const trends = getSeedTrends(id)
  const related = await getRelatedPolls(id, 3)
  const sources = getSeedSources(id)
  const voices = getSeedVoices(id)

  const allOptions = await getAllOptions()
  const relatedOptions = Object.fromEntries(related.map((p) => [p.id, allOptions[p.id] ?? []]))

  return (
    <PollDetailClient
      poll={poll}
      result={result}
      trends={trends}
      sources={sources}
      voices={voices}
      relatedPolls={related}
      relatedOptions={relatedOptions}
    />
  )
}
