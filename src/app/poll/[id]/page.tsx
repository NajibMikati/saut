import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getPollById, getOptionsByPollId, getRelatedPolls, getAllOptions, getTrends, getPollSource, getPollSources, getPollVoices, getAudioSentiment, getUserVote, getVoteCounts, getTotalVotes, getPollComments } from '@/lib/poll-store'
import { getSeedTrends, getSeedSources, getSeedVoices, SEED_RESULTS } from '@/lib/seed'
import { getTier, getUserId } from '@/lib/auth'
import { isPro } from '@/lib/auth'
import type { PollResult, PollTrend } from '@/types'
import type { SeedSource, SeedVoice, SourceCredibility } from '@/lib/seed'
import { PollDetailClient } from './client'
import { extractCountries, findRelatedMarkets } from '@/lib/apis'

export const dynamic = 'force-dynamic'

interface PollPageProps {
  params: Promise<{ id: string }>
}

export async function generateMetadata({ params }: PollPageProps): Promise<Metadata> {
  const { id } = await params
  const poll = await getPollById(id)
  if (!poll) return { title: 'Poll Not Found | Saut' }

  const options = await getOptionsByPollId(id)
  const leading = options[0]
  const desc = leading
    ? `${leading.name} leads at ${leading.percentage}% — ${options.length} options tracked in real time.`
    : 'Track real-time public opinion on this question.'

  return {
    title: `${poll.topic} | Saut`,
    description: desc,
    openGraph: {
      title: poll.topic,
      description: desc,
      type: 'article',
      siteName: 'Saut',
    },
    twitter: {
      card: 'summary_large_image',
      title: poll.topic,
      description: desc,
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

  // Seeded deterministic jitter based on option name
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
  try {
    return new URL(url).hostname.replace('www.', '')
  } catch {
    return 'source'
  }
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
    trends = dbTrends.length > 2 ? dbTrends : generateDeterministicTrends(options, poll.created_at)
  }

  const related = await getRelatedPolls(id, 3)

  // 1. Try seed sources (for the original 8 polls)
  let sources: SeedSource[] = getSeedSources(id)

  // 2. Try poll_sources table (for n8n-created polls with multi-source)
  if (sources.length === 0) {
    const dbSources = await getPollSources(id)
    if (dbSources.length > 0) {
      sources = dbSources.map((s) => {
        let favicon = s.favicon ?? ''
        // Fix favicons that resolve to news.google.com (Google News RSS redirect)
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
          credibility: (VALID_CREDIBILITIES.has(s.credibility) ? s.credibility : 'HIGH CREDIBILITY') as SourceCredibility,
          stance: s.stance,
        }
      })
    }
  }

  // 3. Fallback to single source_headline/source_url on polls table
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

  // Voices: try DB first (real tweets), then seed data
  let voices: SeedVoice[] = []
  const dbVoices = await getPollVoices(id)
  if (dbVoices.length > 0) {
    const firstOption = options[0]?.name.toLowerCase() ?? ''
    voices = dbVoices
      .sort((a, b) => b.engagement - a.engagement)
      .slice(0, 18)
      .map((v) => ({
        name: v.author_name,
        handle: v.author_handle,
        avatar: v.author_avatar ?? `https://ui-avatars.com/api/?name=${encodeURIComponent(v.author_name)}&background=111111&color=fff&size=64`,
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

  const allOptions = await getAllOptions()
  const relatedOptions = Object.fromEntries(related.map((p) => [p.id, allOptions[p.id] ?? []]))

  const userTier = await getTier()
  const userIsPro = isPro(userTier)

  const audioResults = await getAudioSentiment(id)
  const hasAudio = audioResults.length > 0

  // Country flags + prediction market odds (non-blocking)
  let countries: { name: string; flag: string; cca2: string }[] = []
  let marketOdds: { title: string; platform: string; yesPrice: number; url: string }[] = []
  try {
    const optionNames = options.map((o) => o.name)
    const [countryResult, marketResult] = await Promise.allSettled([
      extractCountries(poll.topic),
      findRelatedMarkets(poll.topic, optionNames),
    ])
    if (countryResult.status === 'fulfilled') {
      countries = countryResult.value.map((c) => ({ name: c.name, flag: c.flag, cca2: c.cca2 }))
    }
    if (marketResult.status === 'fulfilled') {
      marketOdds = marketResult.value.map((m) => ({ title: m.title, platform: m.platform, yesPrice: m.yesPrice, url: m.url }))
    }
  } catch { /* non-fatal */ }

  // Votes + comments
  const userId = await getUserId()
  const [userVote, voteCounts, voteTotal, comments] = await Promise.all([
    userId ? getUserVote(id, userId) : Promise.resolve(null),
    getVoteCounts(id),
    getTotalVotes(id),
    getPollComments(id),
  ])

  return (
    <PollDetailClient
      poll={poll}
      result={result}
      trends={trends}
      sources={sources}
      voices={voices}
      relatedPolls={related}
      relatedOptions={relatedOptions}
      hasAudio={hasAudio}
      isPro={userIsPro}
      countries={countries}
      marketOdds={marketOdds}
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
