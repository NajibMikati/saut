import { getMonitors, getPolls, seededSparkline } from '@/lib/dashboard/queries'
import { MonitorsClient } from './monitors-client'

export const dynamic = 'force-dynamic'

export default async function MonitorsPage() {
  let monitors: Awaited<ReturnType<typeof getMonitors>> = []
  let polls: Awaited<ReturnType<typeof getPolls>> = []
  try { ;[monitors, polls] = await Promise.all([getMonitors(), getPolls()]) } catch { /* */ }

  const monitorsWithStats = monitors.map((m) => {
    const pollIds = m.monitor_polls.map((mp) => mp.poll_id)
    const linked = polls.filter((p) => pollIds.includes(p.id))
    const sentiment = linked.length > 0
      ? Math.round(linked.reduce((s, p) => s + p.sentiment, 0) / linked.length)
      : 50
    const delta = linked.length > 0
      ? +(linked.reduce((s, p) => s + p.delta24h, 0) / linked.length).toFixed(1)
      : 0
    return {
      id: m.id,
      title: m.title,
      color: m.color ?? '#6b7280',
      pollCount: linked.length,
      voices: linked.reduce((s, p) => s + p.voices, 0),
      sentiment,
      delta,
      velocity: linked.length > 0 ? +(linked.reduce((s, p) => s + p.velocity, 0) / linked.length).toFixed(1) : 1,
      platforms: m.platforms,
      spark: seededSparkline(m.id, sentiment, 12),
    }
  })

  return <MonitorsClient monitors={monitorsWithStats} />
}
