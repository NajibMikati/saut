import { Suspense } from 'react'
import { OverviewClient } from './overview-client'
import { MOCK_POLLS, MOCK_MONITORS, MOCK_VOICES, MOCK_ALERT_EVENTS } from '@/lib/mock-enterprise-data'

export const dynamic = 'force-dynamic'

function generateSparkNumbers(baseline: number, points: number): number[] {
  const arr: number[] = []
  let v = baseline
  for (let i = 0; i < points; i++) {
    v += (Math.random() - 0.5) * 6
    arr.push(Math.round(Math.max(0, Math.min(100, v))))
  }
  return arr
}

export default function DashboardOverview() {
  const stats = {
    activeMonitors: MOCK_MONITORS.filter((m) => m.is_active).length,
    trackedPolls: MOCK_POLLS.length,
    totalVoices: MOCK_POLLS.reduce((sum, p) => sum + p.voices, 0),
    avgSentiment: Math.round(MOCK_POLLS.reduce((sum, p) => sum + p.sentiment, 0) / MOCK_POLLS.length),
    alertCount: MOCK_ALERT_EVENTS.length,
  }

  const topMovers = [...MOCK_POLLS]
    .sort((a, b) => Math.abs(b.delta_24h) - Math.abs(a.delta_24h))
    .slice(0, 6)

  const sparkDataMap: Record<string, number[]> = {}
  for (const p of topMovers) {
    sparkDataMap[p.id] = generateSparkNumbers(p.sentiment, 12)
  }

  return (
    <Suspense>
      <OverviewClient
        stats={stats}
        topMovers={topMovers}
        sparkDataMap={sparkDataMap}
        monitors={MOCK_MONITORS}
        alertEvents={MOCK_ALERT_EVENTS}
        voices={MOCK_VOICES}
      />
    </Suspense>
  )
}
