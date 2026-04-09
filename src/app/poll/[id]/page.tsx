import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import {
  getPollById,
  getOptionsByPollId,
  getRelatedPolls,
  getAllOptions,
  getTrends,
  getPollSource,
  getPollSources,
  getPollVoices,
  getUserVote,
  getVoteCounts,
  getTotalVotes,
  getPollComments,
} from '@/lib/poll-store'
import { getSeedTrends, getSeedSources, getSeedVoices, SEED_RESULTS } from '@/lib/seed'
import { getUserId } from '@/lib/auth'
import type { PollResult, PollTrend } from '@/types'
import type { SeedSource, SeedVoice, SourceCredibility } from '@/lib/seed'
import { PollDetailClient } from './client'
import { extractCountries } from '@/lib/apis'
import { getCachedPollContext } from '@/lib/events'

export const dynamic = 'force-dynamic'

interface PollPageProps {
  params: Promise<{ id: string }>
}

export async function generateMetadata({ params }: PollPageProps): Promise<Metadata> {
  const { id } = await params
  const [poll, options, voices] = await Promise.all([
    getPollById(id),
    getOptionsByPollId(id),
    getPollVoices(id),
  ])
  if (!poll) return { title: 'Poll Not Found | Saut' }

  const leading = options[0]
  const voiceCount = voices.length
  const platforms = [...new Set(voices.map(v => v.platform.toLowerCase()))]
  const platNames = platforms.map(p => p === 'x' ? 'X' : p === 'reddit' ? 'Reddit' : p === 'hackernews' ? 'HN' : p).join(', ')

  const desc = leading
    ? `${leading.percentage}% say "${leading.name}". ${voiceCount} voices from ${platNames || 'social media'}.`
    : 'Track real-time public opinion on this question.'

  const ogImageUrl = `${process.env.NEXT_PUBLIC_SITE_URL || 'https://www.saut.app'}/api/og/${id}`

  return {
    title: poll.topic,
    description: desc,
    openGraph: {
      title: poll.topic,
      description: desc,
      type: 'website',
      siteName: 'Saut',
      images: [{ url: ogImageUrl, width: 1200, height: 630 }],
    },
    twitter: {
      card: 'summary_large_image',
      title: poll.topic,
      description: desc,
      images: [ogImageUrl],
    },
  }
}

function buildResult(pollId: string, options: import('@/types').PollOption[]): PollResult {
  const seed = SEED_RESULTS[pollId]
  if (seed) return { ...seed, options }
  const totalPosts = options.reduce((s, o) => s + o.post_count, 0)
  return {
    poll_id: pollId,
    options,
    total_posts: totalPosts,
    bot_filter_pct: 0,
    platform_breakdown: {},
    geo_breakdown: {},
    language_breakdown: {},
    last_updated: new Date().toISOString(),
  }
}

function generateDeterministicTrends(options: import('@/types').PollOption[], createdAt: string): PollTrend[] {
  const trends: PollTrend[] = []
  const start = new Date(createdAt).getTime()
  const now = Date.now()
  const hourMs = 3600_000
  const hours = Math.min(48, Math.ceil((now - start) / hourMs))
  function seededJitter(optName: string, i: number): number {
    let h = 0
    for (let c = 0; c < optName.length; c++) h = ((h << 5) - h + optName.charCodeAt(c)) | 0
    h = ((h << 5) - h + i) | 0
    return (((h & 0x7fffffff) % 1000) / 1000 - 0.5) * 6
  }
  for (let i = 0; i <= hours; i++) {
    const ts = new Date(start + i * hourMs).toISOString()
    for (const opt of options) {
      const jitter = seededJitter(opt.name, i)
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
  try { return new URL(url).hostname.replace('www.', '') } catch { return 'source' }
}

function timeAgoFromDate(dateStr: string | null): string {
  if (!dateStr) return 'Recent'
  const d = new Date(dateStr)
  const diff = Date.now() - d.getTime()
  const hours = Math.floor(diff / 3_600_000)
  if (hours < 1) return 'Just now'
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  if (days <= 7) return `${days}d ago`
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: days > 365 ? 'numeric' : undefined })
}

const VALID_CREDIBILITIES = new Set(['HIGH CREDIBILITY', 'MODERATE CREDIBILITY', 'OPINION', 'BREAKING'])

interface TimelineEvent {
  date: string
  label: string
  url?: string
  impact: string | null
  type: 'source' | 'spike' | 'recent' | 'historical'
}

export default async function PollPage({ params }: PollPageProps): Promise<React.ReactElement> {
  const { id } = await params
  const poll = await getPollById(id)
  if (!poll) notFound()

  const options = await getOptionsByPollId(id)
  const result = buildResult(id, options)

  const [
    dbTrendsResult,
    related,
    dbSourcesResult,
    dbVoicesResult,
    allOptions,
    countriesResult,
    userIdResult,
  ] = await Promise.all([
    getSeedTrends(id).length > 0 ? Promise.resolve(null) : getTrends(id),
    getRelatedPolls(id, 3),
    getSeedSources(id).length > 0 ? Promise.resolve(null) : getPollSources(id),
    getPollVoices(id),
    getAllOptions(),
    extractCountries(poll.topic).catch(() => []),
    getUserId(),
  ])

  const seedTrends = getSeedTrends(id)
  let trends: PollTrend[]
  if (seedTrends.length > 0) {
    trends = seedTrends
  } else {
    trends = (dbTrendsResult && dbTrendsResult.length > 2) ? dbTrendsResult : generateDeterministicTrends(options, poll.created_at)
  }

  let sources: SeedSource[] = getSeedSources(id)
  if (sources.length === 0 && dbSourcesResult && dbSourcesResult.length > 0) {
    sources = dbSourcesResult.map((s) => {
      let favicon = s.favicon ?? ''
      if (favicon.includes('domain=news.google.com') || favicon.includes('domain=source')) {
        const name = s.source_name.trim().toLowerCase()
        const domainMap: Record<string, string> = {
          'cnn': 'cnn.com', 'bbc': 'bbc.com', 'axios': 'axios.com',
          'reuters': 'reuters.com', 'the hill': 'thehill.com',
          'nbc news': 'nbcnews.com', 'abc news': 'abcnews.go.com',
          'fox news': 'foxnews.com', 'cbs news': 'cbsnews.com',
          'politico': 'politico.com', 'npr': 'npr.org',
          'bloomberg': 'bloomberg.com', 'cnbc': 'cnbc.com',
          'usa today': 'usatoday.com', 'sky news': 'news.sky.com',
          'al jazeera': 'aljazeera.com', 'the guardian': 'theguardian.com',
          'forbes': 'forbes.com', 'newsweek': 'newsweek.com',
          'espn': 'espn.com', 'yahoo': 'news.yahoo.com',
          'dailymail': 'dailymail.co.uk', 'daily mail': 'dailymail.co.uk',
          'msnbc': 'msnbc.com', 'ap': 'apnews.com', 'ap news': 'apnews.com',
        }
        const mapped = domainMap[name]
        if (mapped) {
          favicon = `https://www.google.com/s2/favicons?domain=${mapped}&sz=32`
        } else {
          const cleaned = name.replace(/^the\s+/, '').replace(/[^a-z0-9]/g, '')
          if (cleaned.length > 2) favicon = `https://www.google.com/s2/favicons?domain=${cleaned}.com&sz=32`
        }
      }
      return {
        name: s.source_name,
        favicon,
        headline: s.headline,
        url: s.url,
        timeAgo: timeAgoFromDate(s.published_at ?? s.created_at),
        publishedAt: s.published_at ?? s.created_at ?? undefined,
        credibility: (VALID_CREDIBILITIES.has(s.credibility) ? s.credibility : 'HIGH CREDIBILITY') as SourceCredibility,
        stance: s.stance,
      }
    })
  }

  if (sources.length === 0) {
    const pollSource = await getPollSource(id)
    if (pollSource.headline && pollSource.url) {
      const domain = extractDomain(pollSource.url)
      sources = [{
        name: domain.charAt(0).toUpperCase() + domain.slice(1).split('.')[0]!,
        favicon: `https://www.google.com/s2/favicons?domain=${domain}&sz=32`,
        headline: pollSource.headline,
        url: pollSource.url,
        timeAgo: 'Recent',
        credibility: 'HIGH CREDIBILITY',
        stance: 'Neutral',
      }]
    }
  }

  let voices: SeedVoice[] = []
  if (dbVoicesResult.length > 0) {
    const firstOption = options[0]?.name.toLowerCase() ?? ''
    voices = dbVoicesResult
      .sort((a, b) => b.engagement - a.engagement)
      .slice(0, 20)
      .map((v) => ({
        name: v.author_name,
        handle: v.author_handle,
        avatar: '',
        quote: v.content,
        platform: v.platform.toLowerCase() as SeedVoice['platform'],
        side: v.stance.toLowerCase() === firstOption ? 'for' as const : 'against' as const,
        stance: v.stance,
        url: v.external_url ?? undefined,
        engagement: v.engagement,
        postedAt: v.posted_at ?? undefined,
      }))
  } else {
    voices = getSeedVoices(id)
  }

  const relatedOptions = Object.fromEntries(related.map((p) => [p.id, allOptions[p.id] ?? []]))

  const countries = countriesResult.map((c) => ({ name: c.name, flag: c.flag, cca2: c.cca2 }))

  const sourcesForAI = sources.map(s => ({
    headline: s.headline,
    publishedAt: s.publishedAt,
    timeAgo: s.timeAgo,
    name: s.name,
    url: s.url,
  }))

  const [pollContext, userVote, voteCounts, voteTotal, comments] = await Promise.all([
    getCachedPollContext(id, poll.topic, poll.category, JSON.stringify(sourcesForAI), poll.created_at),
    userIdResult ? getUserVote(id, userIdResult) : Promise.resolve(null),
    getVoteCounts(id),
    getTotalVotes(id),
    getPollComments(id),
  ])

  const events: TimelineEvent[] = pollContext.events.map(e => ({
    date: e.date,
    label: e.summary,
    url: e.url,
    impact: null,
    type: e.type,
  }))
  const pollBio = pollContext.bio
  const userId = userIdResult

  return (
    <PollDetailClient
      poll={poll}
      result={result}
      trends={trends}
      sources={sources}
      voices={voices}
      relatedPolls={related}
      relatedOptions={relatedOptions}
      countries={countries}
      events={events}
      pollBio={pollBio}
      userVote={userVote?.option_name ?? null}
      voteCounts={voteCounts}
      voteTotal={voteTotal}
      isSignedIn={!!userId}
      comments={comments.map((c) => ({
        id: c.id,
        userName: c.user_name,
        userAvatar: c.user_avatar,
        content: c.content,
        optionName: c.option_name,
        likes: c.likes,
        createdAt: c.created_at,
      }))}
    />
  )
}
