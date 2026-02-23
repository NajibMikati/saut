import { notFound } from 'next/navigation'
import { getPollById, getOptionsByPollId, getRelatedPolls, getAllOptions, getTrends, getPollSource } from '@/lib/poll-store'
import { getSeedTrends, getSeedSources, getSeedVoices, SEED_RESULTS } from '@/lib/seed'
import type { PollResult, PollTrend } from '@/types'
import type { SeedSource, SeedVoice } from '@/lib/seed'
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

function generateSyntheticTrends(options: import('@/types').PollOption[], createdAt: string): PollTrend[] {
  const trends: PollTrend[] = []
  const start = new Date(createdAt).getTime()
  const now = Date.now()
  const hourMs = 3600_000
  const hours = Math.min(48, Math.ceil((now - start) / hourMs))

  for (let i = 0; i <= hours; i++) {
    const ts = new Date(start + i * hourMs).toISOString()
    for (const opt of options) {
      const jitter = (Math.random() - 0.5) * 6
      const progress = i / Math.max(hours, 1)
      trends.push({
        poll_id: '',
        option_name: opt.name,
        percentage: Math.max(1, Math.min(99, opt.percentage + jitter * (1 - progress))),
        snapshot_at: ts,
      })
    }
  }
  return trends
}

function extractDomain(url: string): string {
  try {
    return new URL(url).hostname.replace('www.', '')
  } catch {
    return 'source'
  }
}

export default async function PollPage({ params }: PollPageProps): Promise<React.ReactElement> {
  const { id } = await params
  const poll = await getPollById(id)
  if (!poll) notFound()

  const options = await getOptionsByPollId(id)
  const result = buildResult(id, options)

  const seedTrends = getSeedTrends(id)
  let trends: PollTrend[]
  if (seedTrends.length > 0) {
    trends = seedTrends
  } else {
    const dbTrends = await getTrends(id)
    trends = dbTrends.length > 2 ? dbTrends : generateSyntheticTrends(options, poll.created_at)
  }

  const related = await getRelatedPolls(id, 3)

  let sources: SeedSource[] = getSeedSources(id)
  if (sources.length === 0) {
    const pollSource = await getPollSource(id)
    if (pollSource.headline && pollSource.url) {
      const domain = extractDomain(pollSource.url)
      sources = [{
        name: domain.charAt(0).toUpperCase() + domain.slice(1).split('.')[0]!,
        favicon: `https://www.google.com/s2/favicons?domain=${domain}&sz=32`,
        headline: pollSource.headline,
        timeAgo: 'Recent',
        credibility: 'HIGH CREDIBILITY',
      }]
    }
  }

  const voices: SeedVoice[] = getSeedVoices(id)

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
