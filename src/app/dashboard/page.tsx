import { getPolls, getVoices, getMonitors, getAlertEvents, seededSparkline } from '@/lib/dashboard/queries'
import { OverviewClient } from './overview-client'

export const dynamic = 'force-dynamic'

export default async function OverviewPage() {
  const [polls, voices, monitors, alerts] = await Promise.all([
    getPolls(),
    getVoices(25),
    getMonitors(),
    getAlertEvents(),
  ])

  const stats = {
    monitors: monitors.length,
    polls: polls.length,
    voices: polls.reduce((s, p) => s + p.voices, 0),
    avgSentiment: polls.length > 0
      ? Math.round(polls.reduce((s, p) => s + p.sentiment, 0) / polls.length)
      : 0,
    activeAlerts: alerts.filter((a) => a.status === 'active').length,
  }

  const sparkMap: Record<string, number[]> = {}
  for (const p of polls) sparkMap[p.id] = seededSparkline(p.id, p.sentiment, 12)

  return (
    <OverviewClient
      stats={stats}
      polls={polls}
      sparkMap={sparkMap}
      voices={voices}
      alerts={alerts}
    />
  )
}
