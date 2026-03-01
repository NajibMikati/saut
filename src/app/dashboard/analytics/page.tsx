'use client'

import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { AreaChart, BarList, DonutChart, Tracker } from '@tremor/react'
import { BarChart3, Users, TrendingUp, Bell } from 'lucide-react'

const TIME_RANGES = ['24h', '7d', '30d', '90d'] as const
type TimeRange = (typeof TIME_RANGES)[number]

const RANGE_DAYS: Record<TimeRange, number> = {
  '24h': 1,
  '7d': 7,
  '30d': 30,
  '90d': 90,
}

function generateChartData(days: number) {
  return Array.from({ length: days }, (_, i) => {
    const d = new Date()
    d.setDate(d.getDate() - (days - 1 - i))
    const base = 50 + Math.sin(i / 5) * 10
    return {
      date: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      Supportive: Math.round(base * 0.6 + Math.random() * 10),
      Critical: Math.round((100 - base) * 0.6 + Math.random() * 10),
      Neutral: Math.round(20 + Math.random() * 10),
    }
  })
}

function generateTrackerData() {
  const colors: Array<'emerald' | 'amber' | 'red'> = ['emerald', 'amber', 'red']
  const weights = [0.6, 0.25, 0.15]
  return Array.from({ length: 14 }, (_, i) => {
    const rand = Math.random()
    let color: 'emerald' | 'amber' | 'red' = 'emerald'
    if (rand > weights[0]! + weights[1]!) color = 'red'
    else if (rand > weights[0]!) color = 'amber'
    const d = new Date()
    d.setDate(d.getDate() - (13 - i))
    return {
      color,
      tooltip: `${d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}: ${color === 'emerald' ? 'Stable' : color === 'amber' ? 'Elevated' : 'Spike'}`,
    }
  })
}

const STAT_CARDS = [
  { title: 'Total Polls', value: '8', icon: BarChart3, subtitle: 'Across all monitors' },
  { title: 'Total Voices', value: '4,040', icon: Users, subtitle: 'Posts analyzed' },
  { title: 'Avg Sentiment', value: '54', icon: TrendingUp, subtitle: 'Weighted average' },
  { title: 'Active Alerts', value: '3', icon: Bell, subtitle: '2 velocity, 1 polarization' },
] as const

const topicSentiment = [
  { name: 'Digital Transformation', value: 68 },
  { name: 'MITAI Initiatives', value: 58 },
  { name: 'Infrastructure', value: 61 },
  { name: 'Tech Talent', value: 55 },
  { name: 'Economic Recovery', value: 52 },
  { name: 'Public Institutions', value: 44 },
  { name: 'Diaspora Trust', value: 39 },
]

const platformDistribution = [
  { name: 'Reddit', value: 34 },
  { name: 'X', value: 28 },
  { name: 'News', value: 22 },
  { name: 'Forums', value: 16 },
]

const geoBreakdown = [
  { name: 'Lebanon', value: 72 },
  { name: 'Diaspora', value: 18 },
  { name: 'Middle East', value: 7 },
  { name: 'Global', value: 3 },
]

const PLATFORM_ICONS: Record<string, string> = {
  Reddit: '🟠',
  X: '𝕏',
  News: '📰',
  Forums: '💬',
}

const topVoices = [
  { platform: 'Reddit', author: 'u/cedar_dev', content: 'The digital transformation strategy finally addresses the infrastructure gap we\'ve been complaining about for years...', engagement: 842, sentiment: 72 },
  { platform: 'X', author: '@bey_tech', content: 'MITAI accelerator batch 3 just dropped some impressive numbers. 12 startups, $4M raised collectively...', engagement: 1_203, sentiment: 81 },
  { platform: 'News', author: 'L\'Orient Today', content: 'Public institutions remain critically understaffed in IT departments, leading to continued service delays...', engagement: 3_420, sentiment: 31 },
  { platform: 'Forums', author: 'anon_961', content: 'Diaspora trust is at an all-time low after the latest transparency report showed misallocated funds...', engagement: 567, sentiment: 24 },
  { platform: 'X', author: '@infra_lb', content: 'New fiber backbone connecting Beirut-Tripoli corridor is 78% complete. Should be live by Q3...', engagement: 956, sentiment: 68 },
]

const CHART_DATA_30 = generateChartData(30)
const TRACKER_DATA = generateTrackerData()

export default function AnalyticsPage() {
  const [range, setRange] = useState<TimeRange>('30d')

  const chartData = range === '30d' ? CHART_DATA_30 : generateChartData(RANGE_DAYS[range])

  return (
    <div className="space-y-6 p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Analytics</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Sentiment trends, platform distribution, and audience insights.
          </p>
        </div>
        <Tabs value={range} onValueChange={(v) => setRange(v as TimeRange)}>
          <TabsList>
            {TIME_RANGES.map((r) => (
              <TabsTrigger key={r} value={r}>{r}</TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </div>

      {/* Stat cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {STAT_CARDS.map(({ title, value, icon: Icon, subtitle }) => (
          <Card key={title}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
              <Icon className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{value}</div>
              <p className="text-xs text-muted-foreground mt-1">{subtitle}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Sentiment Over Time */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Sentiment Over Time</CardTitle>
        </CardHeader>
        <CardContent>
          <AreaChart
            className="h-72"
            data={chartData}
            index="date"
            categories={['Supportive', 'Critical', 'Neutral']}
            colors={['emerald', 'red', 'gray']}
            valueFormatter={(v: number) => `${v}`}
            showLegend
            showGridLines={false}
            curveType="monotone"
          />
        </CardContent>
      </Card>

      {/* Middle row: Topic Sentiment + Platform + Geo */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle className="text-base">Sentiment by Topic</CardTitle>
          </CardHeader>
          <CardContent>
            <BarList data={topicSentiment} className="mt-2" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Platform Distribution</CardTitle>
          </CardHeader>
          <CardContent className="flex items-center justify-center">
            <DonutChart
              data={platformDistribution}
              category="value"
              index="name"
              colors={['orange', 'blue', 'slate', 'violet']}
              className="h-44 w-44"
              showLabel
              valueFormatter={(v: number) => `${v}%`}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Geographic Breakdown</CardTitle>
          </CardHeader>
          <CardContent>
            <BarList
              data={geoBreakdown}
              valueFormatter={(v: number) => `${v}%`}
              className="mt-2"
            />
          </CardContent>
        </Card>
      </div>

      {/* Velocity Tracker */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Velocity Tracker — Last 14 Days</CardTitle>
        </CardHeader>
        <CardContent>
          <Tracker data={TRACKER_DATA} className="mt-2" />
          <div className="flex items-center gap-4 mt-3 text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 rounded-sm bg-emerald-500" />
              Stable
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 rounded-sm bg-amber-500" />
              Elevated
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 rounded-sm bg-red-500" />
              Spike
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Top Voices Table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Top Voices</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-muted-foreground">
                  <th className="pb-3 pr-4 font-medium">Platform</th>
                  <th className="pb-3 pr-4 font-medium">Author</th>
                  <th className="pb-3 pr-4 font-medium">Content</th>
                  <th className="pb-3 pr-4 font-medium text-right">Engagement</th>
                  <th className="pb-3 font-medium text-right">Sentiment</th>
                </tr>
              </thead>
              <tbody>
                {topVoices.map((voice) => (
                  <tr key={`${voice.platform}-${voice.author}`} className="border-b last:border-0">
                    <td className="py-3 pr-4">
                      <span className="mr-1.5">{PLATFORM_ICONS[voice.platform]}</span>
                      {voice.platform}
                    </td>
                    <td className="py-3 pr-4 font-medium">{voice.author}</td>
                    <td className="py-3 pr-4 max-w-xs truncate text-muted-foreground">{voice.content}</td>
                    <td className="py-3 pr-4 text-right tabular-nums">{voice.engagement.toLocaleString()}</td>
                    <td className="py-3 text-right">
                      <span className={
                        voice.sentiment >= 60
                          ? 'text-emerald-500 font-medium tabular-nums'
                          : voice.sentiment >= 40
                            ? 'text-amber-500 font-medium tabular-nums'
                            : 'text-red-500 font-medium tabular-nums'
                      }>
                        {voice.sentiment}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
