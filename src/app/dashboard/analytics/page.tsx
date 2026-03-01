import { getAnalytics, getPolls, getMonitors, getVoices } from '@/lib/dashboard/queries'
import { AnalyticsClient } from './analytics-client'

export const dynamic = 'force-dynamic'

export default async function AnalyticsPage() {
  const [analytics, polls, monitors, topVoices] = await Promise.all([
    getAnalytics(),
    getPolls(),
    getMonitors(),
    getVoices(10),
  ])

  const stats = {
    polls: polls.length,
    voices: polls.reduce((s, p) => s + p.voices, 0),
    avgSentiment: polls.length > 0 ? Math.round(polls.reduce((s, p) => s + p.sentiment, 0) / polls.length) : 0,
    monitors: monitors.length,
  }

  const topicData = polls.map((p) => ({
    label: p.question.length > 30 ? p.question.slice(0, 30) + '…' : p.question,
    pct: p.sentiment,
    color: p.sentiment >= 60 ? '#22c55e' : p.sentiment >= 40 ? '#f59e0b' : '#ef4444',
  }))

  const platformCounts: Record<string, number> = {}
  for (const v of analytics.voices) {
    platformCounts[v.platform] = (platformCounts[v.platform] ?? 0) + 1
  }
  const totalVoiceCount = analytics.voices.length || 1
  const platformData = Object.entries(platformCounts).map(([label, count]) => ({
    label,
    pct: Math.round((count / totalVoiceCount) * 100),
    color: label === 'Reddit' ? '#f97316' : label === 'X' ? '#3b82f6' : label === 'News' ? '#64748b' : '#8b5cf6',
  }))

  const monitorTrends = monitors.map((m) => {
    const mPollIds = m.monitor_polls.map((mp) => mp.poll_id)
    const mPolls = polls.filter((p) => mPollIds.includes(p.id))
    const sent = mPolls.length > 0 ? Math.round(mPolls.reduce((s, p) => s + p.sentiment, 0) / mPolls.length) : 50
    const delta = mPolls.length > 0 ? +(mPolls.reduce((s, p) => s + p.delta24h, 0) / mPolls.length).toFixed(1) : 0
    return { id: m.id, title: m.title, sentiment: sent, delta, color: m.color || '#6b7280', href: `/dashboard/monitors/${m.id}` }
  })

  return (
    <AnalyticsClient
      stats={stats}
      topicData={topicData}
      platformData={platformData}
      monitorTrends={monitorTrends}
      topVoices={topVoices}
    />
  )
}
