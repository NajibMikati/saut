import { auth } from '@clerk/nextjs/server'
import { createServiceClient } from '@/lib/supabase/server'
import {
  DEMO_MONITORS,
  DEMO_POLLS,
  DEMO_VOICES,
  DEMO_ALERT_EVENTS,
  DEMO_ALERT_RULES,
  demoPollDetail,
  demoMonitorDetail,
  demoAnalytics,
} from './demo-data'

// ── Deterministic sparkline — same seed = same output every time ──

export function seededSparkline(seed: string, base: number, n: number): number[] {
  let h = 0
  for (let i = 0; i < seed.length; i++) h = ((h << 5) - h + seed.charCodeAt(i)) | 0
  const a: number[] = []
  let v = base
  for (let i = 0; i < n; i++) {
    h = ((h << 5) - h + i) | 0
    v += (((h & 0x7fffffff) % 1000) / 1000 - 0.5) * 8
    a.push(Math.round(Math.max(5, Math.min(95, v))))
  }
  return a
}

export function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  return `${Math.floor(hrs / 24)}d ago`
}

// ── Workspace resolution ──

async function resolveWorkspaceId(): Promise<string | null> {
  try {
    const { userId, orgId } = await auth()
    if (!userId) return null
    const supabase = createServiceClient()

    // 1. Direct ownership
    const { data: ws } = await supabase
      .from('workspaces')
      .select('id')
      .eq('user_id', userId)
      .single()
    if (ws) return ws.id

    // 2. Workspace membership
    const { data: member } = await supabase
      .from('workspace_members')
      .select('workspace_id')
      .eq('clerk_user_id', userId)
      .single()
    if (member) return member.workspace_id

    // 3. Clerk org match
    if (orgId) {
      const { data: orgWs } = await supabase
        .from('workspaces')
        .select('id')
        .eq('clerk_org_id', orgId)
        .single()
      if (orgWs) return orgWs.id
    }

    // 4. Single-tenant fallback: if exactly one workspace exists, use it
    //    (safe for single-org deployments; multi-tenant would have >1)
    const { data: all } = await supabase
      .from('workspaces')
      .select('id')
      .limit(2)
    if (all && all.length === 1) return all[0]!.id

    return null
  } catch {
    return null
  }
}

// ── Monitors ──

export interface MonitorRow {
  id: string
  title: string
  color: string
  keywords: string[]
  platforms: string[]
  regions: string[]
  is_active: boolean
  created_at: string
  monitor_polls: { poll_id: string; relevance_score: number }[]
}

export async function getMonitors(): Promise<MonitorRow[]> {
  const wsId = await resolveWorkspaceId()
  if (!wsId) return DEMO_MONITORS
  const supabase = createServiceClient()
  const { data } = await supabase
    .from('monitors')
    .select('id, title, color, keywords, platforms, regions, is_active, created_at, monitor_polls(poll_id, relevance_score)')
    .eq('workspace_id', wsId)
    .eq('is_active', true)
    .order('created_at', { ascending: true })
  return (data ?? []) as unknown as MonitorRow[]
}

// ── Poll IDs tracked by this workspace ──

export async function getWorkspacePollIds(): Promise<string[]> {
  const monitors = await getMonitors()
  return [...new Set(monitors.flatMap((m) => m.monitor_polls.map((mp) => mp.poll_id)))]
}

// ── Polls with aggregated stats ──

export interface DashboardPoll {
  id: string
  question: string
  category: string
  region: string
  status: string
  createdAt: string
  options: { name: string; percentage: number; post_count: number; delta_24h: number; sentiment_score: number; keywords: string[] }[]
  voices: number
  sentiment: number
  delta24h: number
  velocity: number
  starred: boolean
  monitorName: string | null
  monitorColor: string | null
}

export async function getPolls(): Promise<DashboardPoll[]> {
  const wsId = await resolveWorkspaceId()
  if (!wsId) return DEMO_POLLS
  const supabase = createServiceClient()
  const monitors = await getMonitors()
  const pollIds = [...new Set(monitors.flatMap((m) => m.monitor_polls.map((mp) => mp.poll_id)))]
  if (pollIds.length === 0) return []

  const [{ data: polls }, { data: options }, { data: stars }] = await Promise.all([
    supabase
      .from('polls')
      .select('id, topic, category, region, status, is_live, created_at')
      .in('id', pollIds)
      .eq('is_live', true),
    supabase
      .from('poll_options')
      .select('poll_id, name, percentage, post_count, delta_24h, sentiment_score, keywords')
      .in('poll_id', pollIds),
    supabase
      .from('enterprise_watchlist')
      .select('poll_id')
      .eq('workspace_id', wsId),
  ])

  const starredSet = new Set(stars?.map((s) => s.poll_id))

  return (polls ?? []).map((poll) => {
    const opts = options?.filter((o) => o.poll_id === poll.id) ?? []
    const totalPosts = opts.reduce((s, o) => s + (o.post_count ?? 0), 0)
    const avgSent = opts.length > 0
      ? Math.round(opts.reduce((s, o) => s + (o.sentiment_score ?? 50), 0) / opts.length)
      : 50
    const avgDelta = opts.length > 0
      ? +(opts.reduce((s, o) => s + (o.delta_24h ?? 0), 0) / opts.length).toFixed(1)
      : 0
    const monitor = monitors.find((m) => m.monitor_polls.some((mp) => mp.poll_id === poll.id))

    return {
      id: poll.id,
      question: poll.topic,
      category: poll.category ?? 'Politics',
      region: poll.region ?? 'Lebanon',
      status: poll.status ?? 'active',
      createdAt: poll.created_at,
      options: opts.map((o) => ({
        name: o.name,
        percentage: o.percentage,
        post_count: o.post_count,
        delta_24h: o.delta_24h,
        sentiment_score: o.sentiment_score,
        keywords: o.keywords ?? [],
      })),
      voices: totalPosts,
      sentiment: avgSent,
      delta24h: avgDelta,
      velocity: calcVelocity(totalPosts, avgDelta),
      starred: starredSet.has(poll.id),
      monitorName: monitor?.title ?? null,
      monitorColor: monitor?.color ?? null,
    }
  }).sort((a, b) => Math.abs(b.delta24h) - Math.abs(a.delta24h))
}

function calcVelocity(posts: number, delta: number): number {
  const d = Math.abs(delta)
  if (d > 10 && posts > 50) return +(1 + d / 5).toFixed(1)
  if (d > 5) return +(1 + d / 8).toFixed(1)
  return +(1 + d / 12).toFixed(1)
}

// ── Voices ──

export interface DashboardVoice {
  id: number
  pollId: string
  pollTopic: string
  platform: string
  author: string
  text: string
  stance: string
  engagement: number
  url: string | null
  time: string
}

export async function getVoices(limit = 25): Promise<DashboardVoice[]> {
  const wsId = await resolveWorkspaceId()
  if (!wsId) return DEMO_VOICES.slice(0, limit)
  const pollIds = await getWorkspacePollIds()
  if (pollIds.length === 0) return []
  const supabase = createServiceClient()

  const [{ data: voices }, { data: polls }] = await Promise.all([
    supabase
      .from('poll_voices')
      .select('id, poll_id, platform, author_name, author_handle, content, stance, engagement, external_url, posted_at')
      .in('poll_id', pollIds)
      .order('posted_at', { ascending: false })
      .limit(limit),
    supabase
      .from('polls')
      .select('id, topic')
      .in('id', pollIds),
  ])

  const pollMap = new Map(polls?.map((p) => [p.id, p.topic]) ?? [])

  return (voices ?? []).map((v) => ({
    id: v.id,
    pollId: v.poll_id,
    pollTopic: pollMap.get(v.poll_id) ?? v.poll_id,
    platform: v.platform,
    author: v.author_handle || v.author_name || 'Anonymous',
    text: v.content,
    stance: v.stance,
    engagement: v.engagement ?? 0,
    url: v.external_url,
    time: v.posted_at,
  }))
}

// ── Voice detail ──

export async function getVoiceDetail(voiceId: number) {
  const supabase = createServiceClient()
  const { data: voice } = await supabase
    .from('poll_voices')
    .select('*')
    .eq('id', voiceId)
    .single()
  if (!voice) return null

  const [{ data: poll }, { data: options }, { data: sources }] = await Promise.all([
    supabase.from('polls').select('id, topic, category, region').eq('id', voice.poll_id).single(),
    supabase.from('poll_options').select('name, percentage, sentiment_score, post_count').eq('poll_id', voice.poll_id),
    supabase.from('poll_sources').select('source_name, headline, url, stance, credibility').eq('poll_id', voice.poll_id).limit(5),
  ])
  return { voice, poll, options: options ?? [], sources: sources ?? [] }
}

// ── Poll detail ──

export async function getPollDetail(pollId: string) {
  const wsId = await resolveWorkspaceId()
  if (!wsId) return demoPollDetail(pollId)

  const supabase = createServiceClient()
  const [{ data: poll }, { data: options }, { data: voices }, { data: trends }, { data: sources }] = await Promise.all([
    supabase.from('polls').select('*').eq('id', pollId).single(),
    supabase.from('poll_options').select('*').eq('poll_id', pollId).order('percentage', { ascending: false }),
    supabase.from('poll_voices').select('id, platform, author_handle, author_name, content, stance, engagement, external_url, posted_at').eq('poll_id', pollId).order('posted_at', { ascending: false }).limit(500),
    supabase.from('poll_trends').select('option_name, percentage, snapshot_at').eq('poll_id', pollId).order('snapshot_at', { ascending: true }),
    supabase.from('poll_sources').select('*').eq('poll_id', pollId).order('published_at', { ascending: false }).limit(10),
  ])

  // Real workspace but unknown poll ID → degrade to demo so the page
  // always has something to render in the demo experience.
  if (!poll) return demoPollDetail(pollId)

  return {
    poll,
    options: options ?? [],
    voices: (voices ?? []).map((v) => ({
      id: v.id,
      platform: v.platform,
      author: v.author_handle || v.author_name || 'Anonymous',
      text: v.content,
      stance: v.stance,
      engagement: v.engagement ?? 0,
      url: v.external_url,
      time: v.posted_at,
    })),
    trends: trends ?? [],
    sources: sources ?? [],
  }
}

// ── Monitor detail ──

export async function getMonitorDetail(monitorId: string) {
  const wsId = await resolveWorkspaceId()
  if (!wsId) return demoMonitorDetail(monitorId)

  const supabase = createServiceClient()
  const { data: monitor } = await supabase.from('monitors').select('*').eq('id', monitorId).single()
  if (!monitor) return demoMonitorDetail(monitorId)

  const { data: links } = await supabase.from('monitor_polls').select('poll_id, relevance_score').eq('monitor_id', monitorId)
  const pollIds = links?.map((l) => l.poll_id) ?? []

  let polls: Array<{ id: string; question: string; category: string; sentiment: number; voices: number; delta24h: number; velocity: number; options: { name: string; percentage: number; post_count: number; delta_24h: number; sentiment_score: number }[] }> = []
  let voices: DashboardVoice[] = []

  if (pollIds.length > 0) {
    const [{ data: allOpts }, { data: voiceRows }, { data: pollMeta }] = await Promise.all([
      supabase.from('poll_options').select('poll_id, name, percentage, post_count, delta_24h, sentiment_score').in('poll_id', pollIds),
      supabase.from('poll_voices').select('id, poll_id, platform, author_name, author_handle, content, stance, engagement, external_url, posted_at').in('poll_id', pollIds).order('posted_at', { ascending: false }).limit(500),
      supabase.from('polls').select('id, topic, category').in('id', pollIds),
    ])

    const topicMap = new Map(pollMeta?.map((p) => [p.id, p.topic]) ?? [])
    const catMap = new Map(pollMeta?.map((p) => [p.id, (p as Record<string, string>).category ?? 'Politics']) ?? [])

    polls = pollIds.map((pid) => {
      const opts = (allOpts ?? []).filter((o) => o.poll_id === pid)
      const total = opts.reduce((s, o) => s + (o.post_count ?? 0), 0)
      const sent = opts.length > 0 ? Math.round(opts.reduce((s, o) => s + (o.sentiment_score ?? 50), 0) / opts.length) : 50
      const delta = opts.length > 0 ? +(opts.reduce((s, o) => s + (o.delta_24h ?? 0), 0) / opts.length).toFixed(1) : 0
      return {
        id: pid,
        question: topicMap.get(pid) ?? pid,
        category: catMap.get(pid) ?? 'Politics',
        sentiment: sent,
        voices: total,
        delta24h: delta,
        velocity: calcVelocity(total, delta),
        options: opts.map((o) => ({ name: o.name, percentage: o.percentage, post_count: o.post_count, delta_24h: o.delta_24h, sentiment_score: o.sentiment_score })),
      }
    })

    voices = (voiceRows ?? []).map((v) => ({
      id: v.id,
      pollId: v.poll_id,
      pollTopic: topicMap.get(v.poll_id) ?? v.poll_id,
      platform: v.platform,
      author: v.author_handle || v.author_name || 'Anonymous',
      text: v.content,
      stance: v.stance,
      engagement: v.engagement ?? 0,
      url: v.external_url,
      time: v.posted_at,
    }))
  }

  return {
    monitor: {
      id: monitor.id,
      title: monitor.title,
      description: monitor.description,
      color: monitor.color ?? '#6b7280',
      platforms: monitor.platforms ?? [],
      regions: monitor.regions ?? [],
      keywords: monitor.keywords ?? [],
      is_active: monitor.is_active,
    },
    polls,
    voices,
  }
}

// ── Alerts ──

export interface DashboardAlert {
  id: string
  type: string
  severity: 'critical' | 'warning'
  monitor: string
  summary: string
  timeAgo: string
  status: string
}

export async function getAlertEvents(): Promise<DashboardAlert[]> {
  const wsId = await resolveWorkspaceId()
  if (!wsId) return DEMO_ALERT_EVENTS
  const supabase = createServiceClient()

  const monitors = await getMonitors()
  const monitorIds = monitors.map((m) => m.id)
  if (monitorIds.length === 0) return []

  const { data } = await supabase
    .from('alert_events')
    .select('id, poll_id, status, data, triggered_at, alerts!inner(type, threshold, channel, monitor_id, monitors(title, color))')
    .order('triggered_at', { ascending: false })
    .limit(20)

  return (data ?? []).map((e) => {
    const alert = e.alerts as unknown as { type: string; monitors: { title: string } | null }
    const evtData = e.data as Record<string, unknown> | null
    return {
      id: e.id,
      type: alert?.type ?? 'velocity_spike',
      severity: (alert?.type === 'velocity_spike' ? 'critical' : 'warning') as 'critical' | 'warning',
      monitor: alert?.monitors?.title ?? '',
      summary: buildAlertSummary(evtData),
      timeAgo: e.triggered_at,
      status: e.status ?? 'active',
    }
  })
}

function buildAlertSummary(data: Record<string, unknown> | null): string {
  if (!data) return ''
  const parts: string[] = []
  if (data.sentiment_drop) parts.push(`Sentiment dropped ${data.sentiment_drop} pts`)
  if (data.gap_change) parts.push(`Gap widened ${data.gap_change} pts`)
  if (data.velocity) parts.push(`Velocity ${data.velocity}×`)
  return parts.join(' — ') || String(data.monitor ?? '')
}

export interface DashboardAlertRule {
  id: string
  monitor: string
  type: string
  threshold: string
  channel: string
  active: boolean
  createdAt: string
}

export async function getAlertRules(): Promise<DashboardAlertRule[]> {
  const wsId = await resolveWorkspaceId()
  if (!wsId) return DEMO_ALERT_RULES
  const supabase = createServiceClient()
  const { data } = await supabase
    .from('alerts')
    .select('id, type, threshold, channel, is_active, created_at, monitors(title)')
    .eq('workspace_id', wsId)
    .order('created_at', { ascending: false })
  return (data ?? []).map((r) => ({
    id: r.id,
    monitor: (r.monitors as unknown as { title: string } | null)?.title ?? '',
    type: r.type,
    threshold: r.threshold ? `${r.threshold}×` : '—',
    channel: r.channel === 'both' ? 'Email + Webhook' : r.channel === 'email' ? 'Email' : 'Webhook',
    active: r.is_active,
    createdAt: r.created_at,
  }))
}

// ── Analytics aggregations ──

export async function getAnalytics() {
  const wsId = await resolveWorkspaceId()
  if (!wsId) return demoAnalytics()
  const pollIds = await getWorkspacePollIds()
  if (pollIds.length === 0) return { trends: [], options: [], voices: [], polls: [], dailyCounts: [] }
  const supabase = createServiceClient()

  const [{ data: trends }, { data: options }, { data: voices }, { data: polls }, { data: dailyCounts }] = await Promise.all([
    supabase.from('poll_trends').select('poll_id, option_name, percentage, snapshot_at').in('poll_id', pollIds).order('snapshot_at', { ascending: true }),
    supabase.from('poll_options').select('poll_id, name, percentage, post_count, sentiment_score').in('poll_id', pollIds),
    supabase.from('poll_voices').select('platform, poll_id').in('poll_id', pollIds),
    supabase.from('polls').select('id, topic, category, region').in('id', pollIds),
    supabase.from('daily_poll_counts').select('date_key, count').order('date_key', { ascending: true }).limit(90),
  ])

  return {
    trends: trends ?? [],
    options: options ?? [],
    voices: voices ?? [],
    polls: polls ?? [],
    dailyCounts: dailyCounts ?? [],
  }
}

// ── Star toggle ──

export async function toggleStar(pollId: string): Promise<boolean> {
  const wsId = await resolveWorkspaceId()
  if (!wsId) return false
  const supabase = createServiceClient()

  const { data: existing } = await supabase
    .from('enterprise_watchlist')
    .select('id')
    .eq('workspace_id', wsId)
    .eq('poll_id', pollId)
    .single()

  if (existing) {
    await supabase.from('enterprise_watchlist').delete().eq('id', existing.id)
    return false
  }
  await supabase.from('enterprise_watchlist').insert({ workspace_id: wsId, poll_id: pollId })
  return true
}

// ── Push poll ──

export async function createPoll(body: { question: string; options: string[]; category: string; region: string; monitorId?: string }) {
  const wsId = await resolveWorkspaceId()
  if (!wsId) throw new Error('No workspace')
  const supabase = createServiceClient()

  const slug = body.question
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 80)

  const { data: poll, error } = await supabase
    .from('polls')
    .insert({
      id: slug,
      topic: body.question,
      category: body.category || 'Politics',
      region: body.region || 'Lebanon',
      status: 'active',
      is_live: true,
      created_by: 'enterprise',
      sources: ['reddit', 'x', 'news'],
      languages: ['en', 'ar'],
    })
    .select()
    .single()

  if (error) throw new Error(error.message)

  await supabase.from('poll_options').insert(
    body.options.map((name) => ({ poll_id: slug, name, percentage: 0, post_count: 0, delta_24h: 0, sentiment_score: 50 })),
  )

  if (body.monitorId) {
    await supabase.from('monitor_polls').insert({ monitor_id: body.monitorId, poll_id: slug, relevance_score: 1.0 })
  }

  await supabase.from('enterprise_watchlist').upsert(
    { workspace_id: wsId, poll_id: slug },
    { onConflict: 'workspace_id,poll_id' },
  )

  return { poll, slug }
}
