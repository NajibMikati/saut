import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { cache, Suspense } from 'react'
import {
  getPollById,
  getOptionsByPollId,
  getPollSource,
  getPollSources,
  getPollVoices,
  getVoteCounts,
  getTotalVotes,
  getPollComments,
} from '@/lib/poll-store'
import { getSeedSources, getSeedVoices, SEED_RESULTS } from '@/lib/seed'
import type { PollResult } from '@/types'
import type { SeedSource, SeedVoice, SourceCredibility } from '@/lib/seed'
import { PollDetailClient } from './client'
import { extractCountriesSync } from '@/lib/apis'
import { PollChartSection } from './sections/PollChartSection'
import { PollInsightsSection } from './sections/PollInsightsSection'
import { PollBioSection } from './sections/PollBioSection'
import { PollTimelineSection } from './sections/PollTimelineSection'
import { PollRelatedSection } from './sections/PollRelatedSection'
import { ChartSkeleton } from './skeletons/ChartSkeleton'
import { InsightsSkeleton } from './skeletons/InsightsSkeleton'
import { BioSkeleton } from './skeletons/BioSkeleton'
import { TimelineSkeleton } from './skeletons/TimelineSkeleton'
import { RelatedSkeleton } from './skeletons/RelatedSkeleton'

export const revalidate = 30

interface PollPageProps {
  params: Promise<{ id: string }>
}

const getPoll = cache((id: string) => getPollById(id))
const getOptions = cache((id: string) => getOptionsByPollId(id))
const getVoices = cache((id: string) => getPollVoices(id))

export async function generateMetadata({ params }: PollPageProps): Promise<Metadata> {
  const { id } = await params
  const [poll, options, voices] = await Promise.all([getPoll(id), getOptions(id), getVoices(id)])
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

const DOMAIN_MAP: Record<string, string> = {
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

function mapDbSource(s: { source_name: string; favicon: string | null; headline: string; url: string; published_at: string | null; created_at: string | null; credibility: string; stance: string }): SeedSource {
  let favicon = s.favicon ?? ''
  if (favicon.includes('domain=news.google.com') || favicon.includes('domain=source')) {
    const name = s.source_name.trim().toLowerCase()
    const mapped = DOMAIN_MAP[name]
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
}

export default async function PollPage({ params }: PollPageProps): Promise<React.ReactElement> {
  const { id } = await params

  // ── FAST WAVE ──
  // Everything below is bounded by an index and small in payload. The
  // bulky-by-default queries (trends, Claude poll-context, related polls)
  // are deferred into <Suspense> boundaries so the page can ship its HTML
  // shell before they resolve.
  const [poll, options] = await Promise.all([getPoll(id), getOptions(id)])
  if (!poll) notFound()

  const hasSeedSources = getSeedSources(id).length > 0

  const [
    dbSourcesResult,
    dbVoicesResult,
    voteCounts,
    voteTotal,
    comments,
  ] = await Promise.all([
    hasSeedSources ? null : getPollSources(id),
    getVoices(id),
    getVoteCounts(id),
    getTotalVotes(id),
    getPollComments(id),
  ])

  const result = buildResult(id, options)
  const countries = extractCountriesSync(poll.topic)

  let sources: SeedSource[] = hasSeedSources ? getSeedSources(id) : []
  if (sources.length === 0 && dbSourcesResult && dbSourcesResult.length > 0) {
    sources = dbSourcesResult.map(mapDbSource)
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

  // Single-row PK fallback for polls scraped without a poll_sources entry —
  // still bounded, still fast, only fires when nothing else surfaced sources.
  if (sources.length === 0 && !hasSeedSources) {
    const ps = await getPollSource(id)
    if (ps.headline && ps.url) {
      const domain = extractDomain(ps.url)
      sources = [{
        name: domain.charAt(0).toUpperCase() + domain.slice(1).split('.')[0]!,
        favicon: `https://www.google.com/s2/favicons?domain=${domain}&sz=32`,
        headline: ps.headline,
        url: ps.url,
        timeAgo: 'Recent',
        credibility: 'HIGH CREDIBILITY',
        stance: 'Neutral',
      }]
    }
  }

  const platCounts = voices.reduce<Record<string, number>>((acc, v) => {
    acc[v.platform] = (acc[v.platform] ?? 0) + 1
    return acc
  }, {})

  const sourcesForAI = sources.map(s => ({
    headline: s.headline, publishedAt: s.publishedAt, timeAgo: s.timeAgo, name: s.name, url: s.url,
  }))
  const sourcesJson = JSON.stringify(sourcesForAI)
  const sourceFingerprint = `${sources.length}:${sources.map(s => s.headline).sort().join('|').slice(0, 200)}`

  return (
    <PollDetailClient
      poll={poll}
      result={result}
      sources={sources}
      voices={voices}
      countries={countries}
      userVote={null}
      voteCounts={voteCounts}
      voteTotal={voteTotal}
      isSignedIn={false}
      comments={comments.map((c) => ({
        id: c.id,
        userName: c.user_name,
        userAvatar: c.user_avatar,
        content: c.content,
        optionName: c.option_name,
        likes: c.likes,
        createdAt: c.created_at,
      }))}
      chartSlot={
        <Suspense fallback={<ChartSkeleton />}>
          <PollChartSection pollId={id} options={options} createdAt={poll.created_at} />
        </Suspense>
      }
      insightsSlot={
        <Suspense fallback={<InsightsSkeleton />}>
          <PollInsightsSection
            pollId={id}
            options={options}
            voices={voices}
            sources={sources}
            platCounts={platCounts}
            createdAt={poll.created_at}
          />
        </Suspense>
      }
      bioSlot={
        <Suspense fallback={<BioSkeleton />}>
          <PollBioSection
            pollId={id}
            topic={poll.topic}
            category={poll.category}
            sourcesJson={sourcesJson}
            fingerprint={sourceFingerprint}
            communityFallback={poll.community_summary || null}
          />
        </Suspense>
      }
      timelineSlot={
        <Suspense fallback={<TimelineSkeleton />}>
          <PollTimelineSection
            pollId={id}
            topic={poll.topic}
            category={poll.category}
            sourcesJson={sourcesJson}
            fingerprint={sourceFingerprint}
          />
        </Suspense>
      }
      relatedSlot={
        <Suspense fallback={<RelatedSkeleton />}>
          <PollRelatedSection pollId={id} category={poll.category} />
        </Suspense>
      }
    />
  )
}
