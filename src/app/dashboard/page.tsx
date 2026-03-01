import { Suspense } from 'react'
import { OverviewClient } from './overview-client'
import { MOCK_POLLS, MOCK_MONITORS, MOCK_VOICES, MOCK_ALERT_EVENTS, generateTrendData } from '@/lib/mock-enterprise-data'

export const dynamic = 'force-dynamic'

export default function DashboardOverview() {
  const stats = {
    activeMonitors: MOCK_MONITORS.filter((m) => m.is_active).length,
    trackedPolls: MOCK_POLLS.length,
    totalVoices: MOCK_POLLS.reduce((sum, p) => sum + p.voices, 0),
    avgSentiment: Math.round(MOCK_POLLS.reduce((sum, p) => sum + p.sentiment, 0) / MOCK_POLLS.length),
  }

  const topMovers = [...MOCK_POLLS]
    .sort((a, b) => Math.abs(b.delta_24h) - Math.abs(a.delta_24h))
    .slice(0, 5)

  const trendDataMap: Record<string, ReturnType<typeof generateTrendData>> = {}
  for (const p of topMovers) {
    trendDataMap[p.id] = generateTrendData(p.sentiment, 14)
  }

  return (
    <Suspense>
      <OverviewClient
        stats={stats}
        topMovers={topMovers}
        trendDataMap={trendDataMap}
        monitors={MOCK_MONITORS}
        alertEvents={MOCK_ALERT_EVENTS}
        voices={MOCK_VOICES}
      />
    </Suspense>
  )
}
