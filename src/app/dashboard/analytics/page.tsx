'use client'

import { useState } from 'react'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { AreaChart, BarList, DonutChart, Tracker } from '@tremor/react'

const TIME_RANGES = ['24h', '7d', '30d', '90d'] as const
type TimeRange = (typeof TIME_RANGES)[number]

const RANGE_DAYS: Record<TimeRange, number> = { '24h': 1, '7d': 7, '30d': 30, '90d': 90 }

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
  Reddit: '🟠', X: '𝕏', News: '📰', Forums: '💬',
}

const topVoices = [
  { platform: 'Reddit', author: 'u/cedar_dev', content: 'The digital transformation strategy finally addresses the infrastructure gap...', engagement: 842, sentiment: 72 },
  { platform: 'X', author: '@bey_tech', content: 'MITAI accelerator batch 3 dropped impressive numbers. 12 startups, $4M raised...', engagement: 1_203, sentiment: 81 },
  { platform: 'News', author: "L'Orient Today", content: 'Public institutions remain critically understaffed in IT departments...', engagement: 3_420, sentiment: 31 },
  { platform: 'Forums', author: 'anon_961', content: 'Diaspora trust at all-time low after latest transparency report...', engagement: 567, sentiment: 24 },
  { platform: 'X', author: '@infra_lb', content: 'New fiber backbone connecting Beirut-Tripoli corridor 78% complete...', engagement: 956, sentiment: 68 },
]

const CHART_DATA_30 = generateChartData(30)
const TRACKER_DATA = generateTrackerData()

export default function AnalyticsPage() {
  const [range, setRange] = useState<TimeRange>('30d')
  const chartData = range === '30d' ? CHART_DATA_30 : generateChartData(RANGE_DAYS[range])

  return (
    <div className="px-6 py-5 space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-sm font-semibold text-[#111827]">Analytics</h1>
        <Tabs value={range} onValueChange={(v) => setRange(v as TimeRange)}>
          <TabsList className="rounded-lg h-8">
            {TIME_RANGES.map((r) => (
              <TabsTrigger key={r} value={r} className="text-[11px] rounded-md px-2.5">{r}</TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </div>

      {/* Inline stats bar */}
      <div className="flex items-center gap-8 px-5 py-2.5 border border-[#e5e7eb] bg-[#fafafa]/50 rounded-xl">
        <InlineStat label="POLLS" value="8" />
        <InlineStat label="VOICES" value="4,040" />
        <InlineStat label="AVG SENTIMENT" value="54" />
        <InlineStat label="ACTIVE ALERTS" value="3" />
      </div>

      {/* Sentiment chart */}
      <div className="rounded-xl border border-[#e5e7eb] bg-white p-4">
        <div className="text-[11px] font-medium uppercase tracking-wider text-[#9ca3af] mb-3">Sentiment Over Time</div>
        <AreaChart
          className="h-56"
          data={chartData}
          index="date"
          categories={['Supportive', 'Critical', 'Neutral']}
          colors={['emerald', 'red', 'gray']}
          valueFormatter={(v: number) => `${v}`}
          showLegend
          showGridLines={false}
          curveType="monotone"
        />
      </div>

      {/* Middle row */}
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="rounded-xl border border-[#e5e7eb] bg-white p-4">
          <div className="text-[11px] font-medium uppercase tracking-wider text-[#9ca3af] mb-3">Sentiment by Topic</div>
          <BarList data={topicSentiment} color="blue" />
        </div>
        <div className="rounded-xl border border-[#e5e7eb] bg-white p-4 flex flex-col items-center">
          <div className="text-[11px] font-medium uppercase tracking-wider text-[#9ca3af] mb-3 self-start">Platform Distribution</div>
          <DonutChart
            data={platformDistribution}
            category="value"
            index="name"
            colors={['orange', 'blue', 'slate', 'violet']}
            className="h-40 w-40"
            showLabel
            valueFormatter={(v: number) => `${v}%`}
          />
        </div>
        <div className="rounded-xl border border-[#e5e7eb] bg-white p-4">
          <div className="text-[11px] font-medium uppercase tracking-wider text-[#9ca3af] mb-3">Geographic Breakdown</div>
          <BarList data={geoBreakdown} valueFormatter={(v: number) => `${v}%`} color="indigo" />
        </div>
      </div>

      {/* Velocity tracker */}
      <div className="rounded-xl border border-[#e5e7eb] bg-white p-4">
        <div className="text-[11px] font-medium uppercase tracking-wider text-[#9ca3af] mb-3">Velocity — Last 14 Days</div>
        <Tracker data={TRACKER_DATA} />
        <div className="flex items-center gap-4 mt-2.5 text-[11px] text-[#9ca3af]">
          <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-sm bg-emerald-500" />Stable</span>
          <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-sm bg-amber-500" />Elevated</span>
          <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-sm bg-red-500" />Spike</span>
        </div>
      </div>

      {/* Top Voices */}
      <div className="rounded-xl border border-[#e5e7eb] bg-white overflow-hidden">
        <div className="px-4 py-2.5 border-b border-[#e5e7eb]">
          <span className="text-[11px] font-medium uppercase tracking-wider text-[#9ca3af]">Top Voices</span>
        </div>
        <table className="w-full">
          <thead>
            <tr className="border-b border-[#e5e7eb] text-[11px] font-medium uppercase tracking-wider text-[#9ca3af]">
              <th className="py-2 px-4 text-left">Platform</th>
              <th className="py-2 px-3 text-left">Author</th>
              <th className="py-2 px-3 text-left">Content</th>
              <th className="py-2 px-3 text-right">Engagement</th>
              <th className="py-2 px-3 text-right">Sent</th>
            </tr>
          </thead>
          <tbody>
            {topVoices.map((voice) => (
              <tr key={`${voice.platform}-${voice.author}`} className="border-b border-[#e5e7eb] last:border-0 hover:bg-[#f9fafb] transition-colors">
                <td className="py-2 px-4 text-[13px]">
                  <span className="mr-1">{PLATFORM_ICONS[voice.platform]}</span>{voice.platform}
                </td>
                <td className="py-2 px-3 text-[13px] font-medium text-[#111827]">{voice.author}</td>
                <td className="py-2 px-3 text-[13px] text-[#6b7280] max-w-[280px] truncate">{voice.content}</td>
                <td className="py-2 px-3 text-right text-[13px] tabular-nums text-[#6b7280]">{voice.engagement.toLocaleString()}</td>
                <td className="py-2 px-3 text-right">
                  <span className={`text-[13px] font-medium tabular-nums ${
                    voice.sentiment >= 60 ? 'text-emerald-600' : voice.sentiment >= 40 ? 'text-amber-600' : 'text-red-600'
                  }`}>
                    {voice.sentiment}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function InlineStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline gap-1.5">
      <span className="text-[11px] font-medium uppercase tracking-wider text-[#9ca3af]">{label}</span>
      <span className="text-[13px] font-semibold text-[#111827]">{value}</span>
    </div>
  )
}
