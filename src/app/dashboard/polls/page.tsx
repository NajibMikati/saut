import { getPolls, getMonitors, seededSparkline } from '@/lib/dashboard/queries'
import { PollsClient } from './polls-client'

export const dynamic = 'force-dynamic'

const CATEGORY_MAP: Record<string, string> = {
  Politics: 'GOV', Tech: 'TECH', Economics: 'ECON', Climate: 'INFRA',
  Sports: 'MISC', Culture: 'SOC', Companies: 'BIZ', Trending: 'HOT',
}

export default async function PollsPage() {
  let polls: Awaited<ReturnType<typeof getPolls>> = []
  let monitors: Awaited<ReturnType<typeof getMonitors>> = []
  try { ;[polls, monitors] = await Promise.all([getPolls(), getMonitors()]) } catch { /* */ }

  const mapped = polls.map((p) => ({
    id: p.id,
    question: p.question,
    category: CATEGORY_MAP[p.category] ?? p.category,
    region: p.region,
    sentiment: p.sentiment,
    voices: p.voices,
    velocity: p.velocity,
    delta: p.delta24h,
    starred: p.starred,
    created: p.createdAt,
    status: (p.status === 'active' ? 'active' : 'collecting') as 'active' | 'collecting',
    options: p.options.map((o, i) => ({
      name: o.name,
      pct: o.percentage,
      color: ['#22c55e', '#eab308', '#ef4444', '#3b82f6', '#8b5cf6'][i % 5]!,
    })),
    keywords: p.options.flatMap((o) => o.keywords).slice(0, 5),
    spark: seededSparkline(p.id, p.sentiment, 12),
  }))

  const monitorList = monitors.map((m) => ({ id: m.id, title: m.title }))

  return <PollsClient polls={mapped} monitors={monitorList} />
}
