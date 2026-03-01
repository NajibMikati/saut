import useSWR from 'swr'

const fetcher = (url: string) => fetch(url).then((r) => {
  if (!r.ok) throw new Error(`${r.status} ${r.statusText}`)
  return r.json()
})

// ── Overview ──

export interface OverviewPoll {
  id: string
  question: string
  category: string
  region: string
  status?: string
  options: { name: string; percentage: number; post_count: number; sentiment_score: number; delta_24h: number }[]
  voices: number
  sentiment: number
  delta_24h: number
  starred: boolean
  created_at: string
  spark?: number[]
}

export interface OverviewVoice {
  id: string
  pollId: string | null
  platform: string
  author: string
  text: string
  stance: string
  engagement: number
  url: string | null
  time: string
}

export interface OverviewAlert {
  id: string
  type: string
  monitor_id: string | null
  poll_id: string | null
  triggered_at: string
  data: Record<string, unknown> | null
  status: string
}

export interface OverviewMonitor {
  id: string
  title: string
  color: string
  pollCount: number
  sentiment: number
}

export interface OverviewStats {
  monitors: number
  polls: number
  voices: number
  avgSentiment: number
  activeAlerts: number
}

export interface OverviewData {
  workspace: { id: string; org_name: string; country: string }
  monitors: OverviewMonitor[]
  polls: OverviewPoll[]
  voices: OverviewVoice[]
  alerts: OverviewAlert[]
  stats: OverviewStats
}

export function useOverview(range: string) {
  return useSWR<OverviewData>(`/api/dashboard/overview?range=${range}`, fetcher, {
    refreshInterval: 30_000,
    revalidateOnFocus: false,
  })
}

// ── Monitors list ──

export interface MonitorSummary {
  id: string
  title: string
  description: string | null
  color: string
  platforms: string[]
  regions: string[]
  keywords: string[]
  is_active: boolean
  pollCount: number
  sentiment: number
  voices: number
  delta_24h: number
  created_at: string
}

export function useMonitors() {
  return useSWR<{ monitors: MonitorSummary[] }>('/api/dashboard/monitors', fetcher, {
    refreshInterval: 30_000,
    revalidateOnFocus: false,
  })
}

// ── Monitor detail ──

export interface MonitorDetailData {
  monitor: {
    id: string
    title: string
    description: string | null
    color: string
    platforms: string[]
    regions: string[]
    keywords: string[]
    is_active: boolean
  }
  polls: {
    id: string
    question: string
    category: string
    region: string
    status: string
    options: { poll_id: string; name: string; percentage: number; post_count: number; delta_24h: number; sentiment_score: number }[]
    voices: number
    sentiment: number
    delta_24h: number
  }[]
  voices: OverviewVoice[]
  trends: Record<string, { date: string; value: number }[]>
}

export function useMonitorDetail(id: string, range: string) {
  return useSWR<MonitorDetailData>(id ? `/api/dashboard/monitors/${id}?range=${range}` : null, fetcher, {
    refreshInterval: 30_000,
    revalidateOnFocus: false,
  })
}

// ── Poll trend ──

export interface PollTrendData {
  trends: Record<string, { date: string; value: number }[]>
  source: string
}

export function usePollTrend(pollId: string | null, range?: string) {
  return useSWR<PollTrendData>(
    pollId ? `/api/dashboard/polls/${pollId}/trend?range=${range ?? '30d'}` : null,
    fetcher,
    { revalidateOnFocus: false },
  )
}

// ── Voice detail ──

export interface VoiceDetailData {
  voice: {
    id: string
    pollId: string
    platform: string
    authorName: string
    authorHandle: string
    authorAvatar: string | null
    content: string
    stance: string
    engagement: number
    externalUrl: string | null
    postedAt: string
  }
  poll: { id: string; question: string; category: string; region: string } | null
  pollOptions: { name: string; percentage: number; sentiment_score: number; post_count: number }[]
  relatedSources: { source_name: string; headline: string; url: string; favicon: string; stance: string; credibility: string; published_at: string }[]
  audioAnalysis: { source_title: string; platform: string; overall_sentiment: number; positive_pct: number; negative_pct: number; neutral_pct: number }[]
}

export function useVoiceDetail(id: string | null) {
  return useSWR<VoiceDetailData>(id ? `/api/dashboard/voices/${id}` : null, fetcher, {
    revalidateOnFocus: false,
  })
}
