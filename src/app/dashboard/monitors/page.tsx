import { getMonitors, getPolls } from '@/lib/dashboard/queries'
import { MonitorsClient } from './monitors-client'

export const dynamic = 'force-dynamic'

export default async function MonitorsPage() {
  const [monitors, polls] = await Promise.all([getMonitors(), getPolls()])

  const monitorsWithStats = monitors.map((m) => {
    const monitorPollIds = m.monitor_polls.map((mp) => mp.poll_id)
    const monitorPolls = polls.filter((p) => monitorPollIds.includes(p.id))
    return {
      id: m.id,
      title: m.title,
      color: m.color || '#6b7280',
      platforms: m.platforms,
      pollCount: monitorPolls.length,
      voices: monitorPolls.reduce((s, p) => s + p.voices, 0),
      sentiment: monitorPolls.length > 0
        ? Math.round(monitorPolls.reduce((s, p) => s + p.sentiment, 0) / monitorPolls.length)
        : 50,
      delta24h: monitorPolls.length > 0
        ? +(monitorPolls.reduce((s, p) => s + p.delta24h, 0) / monitorPolls.length).toFixed(1)
        : 0,
      velocity: monitorPolls.length > 0
        ? +(monitorPolls.reduce((s, p) => s + p.velocity, 0) / monitorPolls.length).toFixed(1)
        : 1.0,
    }
  })

  return <MonitorsClient monitors={monitorsWithStats} />
}
