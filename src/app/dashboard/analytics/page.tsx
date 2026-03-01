import { getPolls, getVoices, getMonitors, seededSparkline } from '@/lib/dashboard/queries'
import { AnalyticsClient } from './analytics-client'

export const dynamic = 'force-dynamic'

export default async function AnalyticsPage() {
  let polls: Awaited<ReturnType<typeof getPolls>> = []
  let voices: Awaited<ReturnType<typeof getVoices>> = []
  let monitors: Awaited<ReturnType<typeof getMonitors>> = []
  try { ;[polls, voices, monitors] = await Promise.all([getPolls(), getVoices(100), getMonitors()]) } catch { /* */ }

  const stats = {
    polls: polls.length,
    voices: polls.reduce((s, p) => s + p.voices, 0),
    avgSentiment: polls.length > 0 ? Math.round(polls.reduce((s, p) => s + p.sentiment, 0) / polls.length) : 0,
    monitors: monitors.length,
  }

  const catBreakdown: Record<string, number> = {}
  for (const p of polls) catBreakdown[p.category] = (catBreakdown[p.category] ?? 0) + 1

  const platformBreakdown: Record<string, number> = {}
  for (const v of voices) platformBreakdown[v.platform] = (platformBreakdown[v.platform] ?? 0) + 1

  const stanceBreakdown: Record<string, number> = {}
  for (const v of voices) stanceBreakdown[v.stance] = (stanceBreakdown[v.stance] ?? 0) + 1

  const sparkMap: Record<string, number[]> = {}
  for (const p of polls) sparkMap[p.id] = seededSparkline(p.id, p.sentiment, 12)

  return (
    <AnalyticsClient
      stats={stats}
      polls={polls}
      voices={voices}
      sparkMap={sparkMap}
      catBreakdown={catBreakdown}
      platformBreakdown={platformBreakdown}
      stanceBreakdown={stanceBreakdown}
    />
  )
}
