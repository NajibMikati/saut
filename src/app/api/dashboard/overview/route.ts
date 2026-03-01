import { auth } from '@clerk/nextjs/server'
import { createServiceClient } from '@/lib/supabase/server'
import { MOCK_WORKSPACE, MOCK_MONITORS, MOCK_POLLS, MOCK_VOICES, MOCK_ALERT_EVENTS } from '@/lib/mock-enterprise-data'

const RANGE_MS: Record<string, number> = {
  '24h': 86_400_000,
  '7d': 604_800_000,
  '30d': 2_592_000_000,
  '90d': 7_776_000_000,
}

const CATEGORY_MAP: Record<string, string> = {
  Politics: 'GOV',
  Tech: 'TECH',
  Economics: 'ECON',
  Climate: 'INFRA',
  Sports: 'MISC',
  Culture: 'SOC',
  Companies: 'BIZ',
  Trending: 'HOT',
  GOV: 'GOV',
  TECH: 'TECH',
  ECON: 'ECON',
  INFRA: 'INFRA',
  POL: 'POL',
}

function aggregateSentiment(options: { sentiment_score: number; post_count: number }[]): number {
  const totalPosts = options.reduce((s, o) => s + (o.post_count || 0), 0)
  if (totalPosts === 0) return 50
  const weighted = options.reduce((s, o) => s + (o.sentiment_score || 50) * (o.post_count || 0), 0)
  return Math.round(weighted / totalPosts)
}

export async function GET(req: Request) {
  const { userId } = await auth()
  if (!userId) return Response.json({ error: 'Unauthorized' }, { status: 401 })

  const range = new URL(req.url).searchParams.get('range') || '24h'
  const since = new Date(Date.now() - (RANGE_MS[range] || RANGE_MS['24h']!)).toISOString()

  const supabase = createServiceClient()

  // Try real data first
  const { data: workspace, error: wsError } = await supabase
    .from('workspaces')
    .select('*')
    .eq('user_id', userId)
    .single()

  if (wsError || !workspace) {
    return serveMockData(range)
  }

  // Get monitors with linked polls
  const { data: monitors } = await supabase
    .from('monitors')
    .select('id, title, color, is_active, created_at')
    .eq('workspace_id', workspace.id)
    .eq('is_active', true)

  // Get monitor-poll links
  const monitorIds = monitors?.map((m) => m.id) ?? []
  const { data: monitorPolls } = await supabase
    .from('monitor_polls')
    .select('monitor_id, poll_id, relevance_score')
    .in('monitor_id', monitorIds)

  const allPollIds = [...new Set(monitorPolls?.map((mp) => mp.poll_id) ?? [])]

  // Also include enterprise watchlist polls
  const { data: watchlist } = await supabase
    .from('enterprise_watchlist')
    .select('poll_id')
    .eq('workspace_id', workspace.id)

  const starredSet = new Set(watchlist?.map((w) => w.poll_id))
  const allTrackedIds = [...new Set([...allPollIds, ...(watchlist?.map((w) => w.poll_id) ?? [])])]

  if (allTrackedIds.length === 0) {
    return serveMockData(range)
  }

  // Get polls metadata
  const { data: polls } = await supabase
    .from('polls')
    .select('id, topic, category, region, status, created_at')
    .in('id', allTrackedIds)

  // Get poll options (sentiment + vote data)
  const { data: options } = await supabase
    .from('poll_options')
    .select('poll_id, name, percentage, post_count, delta_24h, sentiment_score, keywords')
    .in('poll_id', allTrackedIds)

  // Group options by poll
  const pollData = (polls ?? []).map((poll) => {
    const pollOpts = options?.filter((o) => o.poll_id === poll.id) ?? []
    const totalPosts = pollOpts.reduce((s, o) => s + (o.post_count || 0), 0)
    const sentiment = aggregateSentiment(pollOpts)
    const avgDelta = pollOpts.length > 0
      ? Math.round(pollOpts.reduce((s, o) => s + (o.delta_24h || 0), 0) / pollOpts.length * 10) / 10
      : 0

    return {
      id: poll.id,
      question: poll.topic,
      category: CATEGORY_MAP[poll.category] ?? poll.category,
      region: poll.region || 'Lebanon',
      status: poll.status,
      options: pollOpts.map((o) => ({
        name: o.name,
        percentage: o.percentage,
        post_count: o.post_count,
        sentiment_score: o.sentiment_score,
        delta_24h: o.delta_24h,
      })),
      voices: totalPosts,
      sentiment,
      delta_24h: avgDelta,
      starred: starredSet.has(poll.id),
      created_at: poll.created_at,
    }
  })

  // Get recent voices
  const { data: voices } = await supabase
    .from('poll_voices')
    .select('id, poll_id, platform, author_name, author_handle, author_avatar, content, stance, engagement, external_url, posted_at')
    .in('poll_id', allTrackedIds)
    .gte('posted_at', since)
    .order('posted_at', { ascending: false })
    .limit(50)

  // Voice count for stats
  const { count: voiceCount } = await supabase
    .from('poll_voices')
    .select('*', { count: 'exact', head: true })
    .in('poll_id', allTrackedIds)
    .gte('posted_at', since)

  // Active alert events
  const { data: alertEvents } = await supabase
    .from('alert_events')
    .select('id, alert_id, poll_id, triggered_at, data, delivered, status, alerts!inner(type, monitor_id)')
    .in('alerts.workspace_id', [workspace.id])
    .order('triggered_at', { ascending: false })
    .limit(20)

  const activeAlerts = (alertEvents ?? []).filter((e) => e.status === 'active' || !e.status)

  // Build monitor summary
  const monitorSummary = (monitors ?? []).map((m) => {
    const mPolls = monitorPolls?.filter((mp) => mp.monitor_id === m.id) ?? []
    const mPollData = pollData.filter((p) => mPolls.some((mp) => mp.poll_id === p.id))
    return {
      id: m.id,
      title: m.title,
      color: m.color || '#6b7280',
      pollCount: mPolls.length,
      sentiment: mPollData.length > 0
        ? Math.round(mPollData.reduce((s, p) => s + p.sentiment, 0) / mPollData.length)
        : 50,
    }
  })

  return Response.json({
    workspace: {
      id: workspace.id,
      org_name: workspace.org_name,
      country: workspace.country,
    },
    monitors: monitorSummary,
    polls: pollData.sort((a, b) => Math.abs(b.delta_24h) - Math.abs(a.delta_24h)),
    voices: (voices ?? []).map((v) => ({
      id: v.id,
      pollId: v.poll_id,
      platform: v.platform,
      author: v.author_handle || v.author_name,
      text: v.content,
      stance: v.stance,
      engagement: v.engagement,
      url: v.external_url,
      time: v.posted_at,
    })),
    alerts: activeAlerts.map((e) => ({
      id: e.id,
      type: (e.alerts as unknown as { type: string })?.type ?? 'velocity_spike',
      monitor_id: (e.alerts as unknown as { monitor_id: string })?.monitor_id,
      poll_id: e.poll_id,
      triggered_at: e.triggered_at,
      data: e.data,
      status: e.status || 'active',
    })),
    stats: {
      monitors: monitors?.length ?? 0,
      polls: allTrackedIds.length,
      voices: voiceCount ?? 0,
      avgSentiment: pollData.length > 0
        ? Math.round(pollData.reduce((s, p) => s + p.sentiment, 0) / pollData.length)
        : 0,
      activeAlerts: activeAlerts.length,
    },
  })
}

function serveMockData(range: string) {
  const since = new Date(Date.now() - (RANGE_MS[range] || RANGE_MS['24h']!))

  const sparkGen = (base: number, n: number) => {
    const a: number[] = []; let v = base
    for (let i = 0; i < n; i++) { v += (Math.random() - 0.5) * 8; a.push(Math.round(Math.max(0, Math.min(100, v)))) }
    return a
  }

  return Response.json({
    workspace: { id: MOCK_WORKSPACE.id, org_name: MOCK_WORKSPACE.org_name, country: MOCK_WORKSPACE.country },
    monitors: MOCK_MONITORS.map((m) => ({
      id: m.id,
      title: m.title,
      color: '#6b7280',
      pollCount: MOCK_POLLS.filter((p) => p.monitor_id === m.id).length,
      sentiment: Math.round(MOCK_POLLS.filter((p) => p.monitor_id === m.id).reduce((s, p) => s + p.sentiment, 0) / Math.max(MOCK_POLLS.filter((p) => p.monitor_id === m.id).length, 1)),
    })),
    polls: MOCK_POLLS.map((p) => ({
      id: p.id,
      question: p.question,
      category: p.category,
      region: p.region,
      options: p.options.map((o) => ({ name: o.name, percentage: o.percentage, post_count: o.post_count, sentiment_score: o.sentiment, delta_24h: 0 })),
      voices: p.voices,
      sentiment: p.sentiment,
      delta_24h: p.delta_24h,
      starred: false,
      created_at: p.created_at,
      spark: sparkGen(p.sentiment, 12),
    })),
    voices: MOCK_VOICES.filter((v) => new Date(v.posted_at) >= since).map((v) => ({
      id: v.id,
      pollId: null,
      platform: v.platform,
      author: v.handle,
      text: v.content,
      stance: v.stance,
      engagement: v.engagement,
      url: null,
      time: v.posted_at,
    })),
    alerts: MOCK_ALERT_EVENTS.map((e) => ({
      id: e.id,
      type: (e.data as Record<string, unknown>)?.type ?? 'velocity_spike',
      monitor_id: null,
      poll_id: e.poll_id,
      triggered_at: e.triggered_at,
      data: e.data,
      status: 'active',
    })),
    stats: {
      monitors: MOCK_MONITORS.length,
      polls: MOCK_POLLS.length,
      voices: MOCK_VOICES.length,
      avgSentiment: Math.round(MOCK_POLLS.reduce((s, p) => s + p.sentiment, 0) / MOCK_POLLS.length),
      activeAlerts: MOCK_ALERT_EVENTS.length,
    },
  })
}
