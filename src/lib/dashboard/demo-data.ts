// Demo data layer. Reshapes the rich MITAI mock dataset in
// `mock-enterprise-data.ts` into the exact shapes that the dashboard
// queries return, so unauthenticated visitors can navigate the real
// product surface populated with believable fake data.
//
// Used as a fallback in `queries.ts` whenever there's no resolvable
// workspace (i.e. no signed-in enterprise user). The dashboard pages
// themselves are unchanged — they just receive demo data instead of
// real DB rows.

import {
  MOCK_MONITORS,
  MOCK_POLLS,
  MOCK_VOICES,
  MOCK_ALERTS,
  MOCK_ALERT_EVENTS,
  generateTrendData,
  type MockVoice,
} from '@/lib/mock-enterprise-data'
import type {
  MonitorRow,
  DashboardPoll,
  DashboardVoice,
  DashboardAlert,
  DashboardAlertRule,
} from './queries'

// ─── Helpers ───────────────────────────────────────────────────────────

// Each MOCK_POLL declares a `monitor_id`; we invert that here so each
// monitor knows which polls it owns (mirrors the `monitor_polls`
// junction table in Supabase).
const monitorPollLinks: Record<string, { poll_id: string; relevance_score: number }[]> = {}
for (const p of MOCK_POLLS) {
  if (p.monitor_id) {
    if (!monitorPollLinks[p.monitor_id]) monitorPollLinks[p.monitor_id] = []
    monitorPollLinks[p.monitor_id]!.push({ poll_id: p.id, relevance_score: 0.95 })
  }
}

// Voices in the mock dataset are tagged with a free-form `topic`
// ("Biometric ID", "Telecom"…). We need to attach them to specific
// poll IDs so the dashboard can render them inside the right poll.
const TOPIC_TO_POLL_ID: Record<string, string> = {
  'Biometric ID':       'mp-001',
  'Institutional Trust':'mp-002',
  'IMF Reform':         'mp-003',
  'Electricity':        'mp-004',
  'Telecom':            'mp-005',
  'Judiciary':          'mp-006',
  'Land Registry':      'mp-007',
  'Decentralization':   'mp-008',
  'MITAI Policy':       'mp-005',
  'Infrastructure':     'mp-004',
}

function buildAlertSummary(data: Record<string, unknown> | null): string {
  if (!data) return ''
  const parts: string[] = []
  if (data.sentiment_drop) parts.push(`Sentiment dropped ${data.sentiment_drop} pts`)
  if (data.gap_change)     parts.push(`Gap widened ${data.gap_change} pts`)
  if (data.velocity)       parts.push(`Velocity ${data.velocity}×`)
  return parts.join(' — ') || String(data.monitor ?? '')
}

function calcVelocity(posts: number, delta: number): number {
  const d = Math.abs(delta)
  if (d > 10 && posts > 50) return +(1 + d / 5).toFixed(1)
  if (d > 5) return +(1 + d / 8).toFixed(1)
  return +(1 + d / 12).toFixed(1)
}

// ─── Demo monitors ─────────────────────────────────────────────────────

export const DEMO_MONITORS: MonitorRow[] = MOCK_MONITORS.map((m) => ({
  id: m.id,
  title: m.title,
  color: m.color || '#6b7280',
  keywords: m.keywords,
  platforms: m.platforms,
  regions: m.regions,
  is_active: m.is_active,
  created_at: m.created_at,
  monitor_polls: monitorPollLinks[m.id] ?? [],
}))

// ─── Demo polls ────────────────────────────────────────────────────────

export const DEMO_POLLS: DashboardPoll[] = MOCK_POLLS.map((p) => {
  const monitor = MOCK_MONITORS.find((m) => m.id === p.monitor_id)
  return {
    id: p.id,
    question: p.question,
    category: p.category,
    region: p.region,
    status: 'active',
    createdAt: p.created_at,
    options: p.options.map((o) => ({
      name: o.name,
      percentage: o.percentage,
      post_count: o.post_count,
      delta_24h: 0,
      sentiment_score: o.sentiment,
      keywords: [],
    })),
    voices: p.voices,
    sentiment: p.sentiment,
    delta24h: p.delta_24h,
    velocity: p.velocity,
    starred: false,
    monitorName: monitor?.title ?? null,
    monitorColor: monitor?.color ?? null,
  }
}).sort((a, b) => Math.abs(b.delta24h) - Math.abs(a.delta24h))

// ─── Demo voices ───────────────────────────────────────────────────────

function voiceToDashboard(v: MockVoice, idx: number): DashboardVoice {
  const pollId = TOPIC_TO_POLL_ID[v.topic] ?? 'mp-001'
  const poll = MOCK_POLLS.find((p) => p.id === pollId)
  return {
    id: idx + 1,
    pollId,
    pollTopic: poll?.question ?? v.topic,
    platform: v.platform,
    author: v.handle || v.author,
    text: v.content,
    stance: v.stance,
    engagement: v.engagement,
    url: null,
    time: v.posted_at,
  }
}

export const DEMO_VOICES: DashboardVoice[] = MOCK_VOICES
  .slice()
  .sort((a, b) => new Date(b.posted_at).getTime() - new Date(a.posted_at).getTime())
  .map(voiceToDashboard)

// ─── Demo alerts ───────────────────────────────────────────────────────

export const DEMO_ALERT_EVENTS: DashboardAlert[] = MOCK_ALERT_EVENTS.map((e) => {
  const alert = MOCK_ALERTS.find((a) => a.id === e.alert_id)
  const monitor = MOCK_MONITORS.find((m) => m.id === alert?.monitor_id)
  return {
    id: e.id,
    type: alert?.type ?? 'velocity_spike',
    severity: (alert?.type === 'velocity_spike' ? 'critical' : 'warning') as 'critical' | 'warning',
    monitor: monitor?.title ?? '',
    summary: buildAlertSummary(e.data as Record<string, unknown> | null),
    timeAgo: e.triggered_at,
    status: e.status ?? 'active',
  }
})

export const DEMO_ALERT_RULES: DashboardAlertRule[] = MOCK_ALERTS.map((a) => {
  const monitor = MOCK_MONITORS.find((m) => m.id === a.monitor_id)
  return {
    id: a.id,
    monitor: monitor?.title ?? '',
    type: a.type,
    threshold: a.threshold ? `${a.threshold}×` : '—',
    channel: a.channel === 'both' ? 'Email + Webhook' : a.channel === 'email' ? 'Email' : 'Webhook',
    active: a.is_active,
    createdAt: a.created_at,
  }
})

// ─── Demo poll detail ─────────────────────────────────────────────────

type DemoPollDetail = {
  poll: {
    id: string
    topic: string
    category: string
    region: string
    status: string
    total_voices: number
    created_at: string
  } | null
  options: {
    id: string
    name: string
    percentage: number
    post_count: number
    delta_24h: number
    sentiment_score: number
    keywords: string[]
  }[]
  voices: {
    id: number
    platform: string
    author: string
    text: string
    stance: string
    engagement: number
    url: string | null
    time: string
  }[]
  trends: { option_name: string; percentage: number; snapshot_at: string }[]
  sources: {
    id: string
    source_name: string
    headline: string
    url: string
    stance: string
    credibility: number
    published_at: string
  }[]
}

export function demoPollDetail(pollId: string): DemoPollDetail {
  const p = MOCK_POLLS.find((x) => x.id === pollId)
  if (!p) return { poll: null, options: [], voices: [], trends: [], sources: [] }

  // Trends: synth a 14-day curve per option ending at current percentage
  const trends: { option_name: string; percentage: number; snapshot_at: string }[] = []
  for (const opt of p.options) {
    const series = generateTrendData(opt.sentiment, 14).map((d) => d.sentiment)
    series.forEach((s, i) => {
      const d = new Date()
      d.setDate(d.getDate() - (series.length - 1 - i))
      const pct = Math.max(5, Math.min(85, Math.round(opt.percentage + (s - opt.sentiment) * 0.4)))
      trends.push({ option_name: opt.name, percentage: pct, snapshot_at: d.toISOString() })
    })
  }

  // Voices for this poll, sourced from MOCK_VOICES by topic match
  const matchingTopics = Object.entries(TOPIC_TO_POLL_ID)
    .filter(([, id]) => id === pollId)
    .map(([t]) => t)
  const voices = MOCK_VOICES
    .filter((v) => matchingTopics.includes(v.topic))
    .map((v, i) => ({
      id: i + 1,
      platform: v.platform,
      author: v.handle || v.author,
      text: v.content,
      stance: v.stance,
      engagement: v.engagement,
      url: null,
      time: v.posted_at,
    }))

  // Curated sources — believable Lebanese/Levant outlets
  const sources = [
    { id: `${pollId}-s1`, source_name: "L'Orient Today",   headline: 'Latest analysis on ' + p.question.slice(0, 60), url: 'https://today.lorientlejour.com', stance: 'Neutral',     credibility: 0.92, published_at: new Date(Date.now() - 3 * 3600 * 1000).toISOString() },
    { id: `${pollId}-s2`, source_name: 'Executive Magazine', headline: 'Business view: ' + p.question.slice(0, 50),    url: 'https://executive-magazine.com',  stance: 'Supportive',  credibility: 0.88, published_at: new Date(Date.now() - 8 * 3600 * 1000).toISOString() },
    { id: `${pollId}-s3`, source_name: 'An-Nahar English',   headline: 'Editorial: ' + p.question.slice(0, 55),         url: 'https://english.annahar.com',     stance: 'Critical',    credibility: 0.86, published_at: new Date(Date.now() - 14 * 3600 * 1000).toISOString() },
    { id: `${pollId}-s4`, source_name: 'The Daily Star',     headline: 'Data brief: ' + p.question.slice(0, 55),        url: 'https://dailystar.com.lb',        stance: 'Neutral',     credibility: 0.84, published_at: new Date(Date.now() - 26 * 3600 * 1000).toISOString() },
  ]

  return {
    poll: {
      id: p.id,
      topic: p.question,
      category: p.category,
      region: p.region,
      status: 'active',
      total_voices: p.voices,
      created_at: p.created_at,
    },
    options: p.options.map((o, i) => ({
      id: `${pollId}-o${i}`,
      name: o.name,
      percentage: o.percentage,
      post_count: o.post_count,
      delta_24h: 0,
      sentiment_score: o.sentiment,
      keywords: [],
    })),
    voices,
    trends,
    sources,
  }
}

// ─── Demo monitor detail ──────────────────────────────────────────────

export function demoMonitorDetail(monitorId: string) {
  const m = MOCK_MONITORS.find((x) => x.id === monitorId)
  if (!m) return null

  const pollIds = (monitorPollLinks[monitorId] ?? []).map((mp) => mp.poll_id)
  const polls = pollIds.map((pid) => {
    const p = MOCK_POLLS.find((x) => x.id === pid)
    if (!p) return null
    return {
      id: p.id,
      question: p.question,
      category: p.category,
      sentiment: p.sentiment,
      voices: p.voices,
      delta24h: p.delta_24h,
      velocity: p.velocity,
      options: p.options.map((o) => ({
        name: o.name,
        percentage: o.percentage,
        post_count: o.post_count,
        delta_24h: 0,
        sentiment_score: o.sentiment,
      })),
    }
  }).filter((x): x is NonNullable<typeof x> => x !== null)

  const matchingTopics = Object.entries(TOPIC_TO_POLL_ID)
    .filter(([, id]) => pollIds.includes(id))
    .map(([t]) => t)
  const voices = MOCK_VOICES
    .filter((v) => matchingTopics.includes(v.topic))
    .map((v, i) => {
      const pid = TOPIC_TO_POLL_ID[v.topic] ?? pollIds[0] ?? 'mp-001'
      const poll = MOCK_POLLS.find((p) => p.id === pid)
      return {
        id: i + 1,
        pollId: pid,
        pollTopic: poll?.question ?? v.topic,
        platform: v.platform,
        author: v.handle || v.author,
        text: v.content,
        stance: v.stance,
        engagement: v.engagement,
        url: null,
        time: v.posted_at,
      }
    })

  return {
    monitor: {
      id: m.id,
      title: m.title,
      description: m.description,
      color: m.color ?? '#6b7280',
      platforms: m.platforms,
      regions: m.regions,
      keywords: m.keywords,
      is_active: m.is_active,
    },
    polls,
    voices,
  }
}

// ─── Demo analytics ───────────────────────────────────────────────────

export function demoAnalytics() {
  const trends: { poll_id: string; option_name: string; percentage: number; snapshot_at: string }[] = []
  for (const p of MOCK_POLLS) {
    for (const o of p.options) {
      const series = generateTrendData(o.sentiment, 14).map((d) => d.sentiment)
      series.forEach((s, i) => {
        const d = new Date()
        d.setDate(d.getDate() - (series.length - 1 - i))
        const pct = Math.max(5, Math.min(85, Math.round(o.percentage + (s - o.sentiment) * 0.4)))
        trends.push({ poll_id: p.id, option_name: o.name, percentage: pct, snapshot_at: d.toISOString() })
      })
    }
  }

  const options = MOCK_POLLS.flatMap((p) =>
    p.options.map((o) => ({
      poll_id: p.id,
      name: o.name,
      percentage: o.percentage,
      post_count: o.post_count,
      sentiment_score: o.sentiment,
    })),
  )

  const voices = MOCK_VOICES.map((v) => ({
    platform: v.platform,
    poll_id: TOPIC_TO_POLL_ID[v.topic] ?? 'mp-001',
  }))

  const polls = MOCK_POLLS.map((p) => ({
    id: p.id,
    topic: p.question,
    category: p.category,
    region: p.region,
  }))

  // Daily poll counts — 30 days, gentle upward trend
  const dailyCounts: { date_key: string; count: number }[] = []
  for (let i = 30; i >= 0; i--) {
    const d = new Date()
    d.setDate(d.getDate() - i)
    const dateKey = d.toISOString().slice(0, 10)
    const base = 18 + (30 - i) * 0.3
    const jitter = Math.sin(i * 1.7) * 4
    dailyCounts.push({ date_key: dateKey, count: Math.round(base + jitter) })
  }

  return { trends, options, voices, polls, dailyCounts }
}

// ─── Helper: rebuild calcVelocity for any callers that need it ────────
export { calcVelocity as demoCalcVelocity }
