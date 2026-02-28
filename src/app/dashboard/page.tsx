import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { getUserId, getTier } from '@/lib/auth'
import { hasAccess } from '@/lib/tiers'
import { getDashboardStats, getWatchlistPolls, getAllPolls, getAllOptions, getTrends } from '@/lib/poll-store'
import { DashboardClient } from './client'

export const metadata: Metadata = {
  title: 'Dashboard — SAUT Enterprise',
  description: 'Enterprise sentiment intelligence dashboard. Monitor, analyze, and export poll data in real time.',
}

export const dynamic = 'force-dynamic'

export default async function DashboardPage() {
  const userId = await getUserId()
  if (!userId) redirect('/sign-in')

  const tier = await getTier()
  if (!hasAccess(tier, 'pro')) redirect('/enterprise')

  const [stats, watchlistData, allPolls, allOptions] = await Promise.all([
    getDashboardStats(userId),
    getWatchlistPolls(userId),
    getAllPolls(),
    getAllOptions(),
  ])

  const trendPromises = allPolls.slice(0, 30).map((p) => getTrends(p.id).then((t) => [p.id, t] as const))
  const trendEntries = await Promise.all(trendPromises)
  const allTrendsMap: Record<string, Awaited<ReturnType<typeof getTrends>>> = {}
  for (const [id, trends] of trendEntries) {
    allTrendsMap[id] = trends
  }

  return (
    <DashboardClient
      tier={tier}
      stats={stats}
      watchlistPolls={watchlistData.polls}
      watchlistOptions={watchlistData.optionsMap}
      watchlistTrends={watchlistData.trendsMap}
      allPolls={allPolls}
      allOptions={allOptions}
      allTrends={allTrendsMap}
    />
  )
}
