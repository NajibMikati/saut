'use client'

import { useMemo } from 'react'
import { SparkAreaChart, BadgeDelta } from '@tremor/react'
import { Badge } from '@/components/ui/badge'
import type { Monitor, AlertEvent } from '@/types/enterprise'
import type { MockPoll, MockVoice } from '@/lib/mock-enterprise-data'

interface OverviewStats {
  activeMonitors: number
  trackedPolls: number
  totalVoices: number
  avgSentiment: number
}

interface OverviewClientProps {
  stats: OverviewStats
  topMovers: MockPoll[]
  trendDataMap: Record<string, { date: string; sentiment: number }[]>
  monitors: Monitor[]
  alertEvents: AlertEvent[]
  voices: MockVoice[]
}

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime()
  const minutes = Math.floor(diff / 60000)
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  return `${Math.floor(hours / 24)}d ago`
}

const STANCE_COLORS: Record<string, string> = {
  Supportive: 'bg-emerald-50 text-emerald-700',
  Critical: 'bg-red-50 text-red-700',
  Neutral: 'bg-gray-100 text-gray-600',
  Divided: 'bg-amber-50 text-amber-700',
}

const PLATFORM_ICONS: Record<string, string> = {
  Reddit: '🟠',
  X: '𝕏',
  News: '📰',
  Forums: '💬',
}

const ALERT_DOT: Record<string, string> = {
  velocity_spike: 'bg-red-500',
  polarization_shift: 'bg-amber-500',
}

export function OverviewClient({ stats, topMovers, trendDataMap, monitors, alertEvents, voices }: OverviewClientProps) {
  const monitorMap = useMemo(() => {
    const map: Record<string, string> = {}
    for (const m of monitors) map[m.id] = m.title
    return map
  }, [monitors])

  return (
    <div className="flex h-full">
      {/* Left: main content */}
      <div className="flex-1 min-w-0">
        {/* Page title */}
        <div className="px-6 pt-5 pb-0">
          <h1 className="text-sm font-semibold text-[#111827]">Overview</h1>
        </div>

        {/* Inline stats bar */}
        <div className="flex items-center gap-8 px-6 py-2.5 border-b border-[#e5e7eb] bg-[#fafafa]/50">
          <Stat label="MONITORS" value={stats.activeMonitors} />
          <Stat label="POLLS" value={stats.trackedPolls} />
          <Stat label="VOICES (24H)" value={stats.totalVoices.toLocaleString()} />
          <Stat label="AVG SENTIMENT" value={stats.avgSentiment} delta={+3} />
        </div>

        {/* Velocity alerts */}
        {alertEvents.length > 0 && (
          <div className="mx-6 mt-4 rounded-xl border border-[#e5e7eb] bg-white overflow-hidden">
            <div className="px-4 py-2 border-b border-[#e5e7eb]">
              <span className="text-[11px] font-medium uppercase tracking-wider text-[#9ca3af]">Active Alerts</span>
            </div>
            {alertEvents.map((evt, i) => {
              const data = evt.data as Record<string, unknown> | null
              const type = String(data?.type ?? 'velocity_spike')
              return (
                <div
                  key={evt.id}
                  className={`flex items-center gap-3 px-4 py-2.5 text-[13px] ${i > 0 ? 'border-t border-[#e5e7eb]' : ''}`}
                >
                  <span className={`h-2 w-2 shrink-0 rounded-full ${ALERT_DOT[type] ?? 'bg-gray-400'}`} />
                  <span className="font-medium text-[#111827]">
                    {type === 'velocity_spike' ? 'Velocity spike' : 'Polarization shift'}
                  </span>
                  <span className="text-[#6b7280] truncate flex-1">
                    {String(data?.monitor ?? '')}
                    {data?.sentiment_drop != null && ` — dropped ${String(data.sentiment_drop)} pts`}
                    {data?.gap_change != null && ` — gap widened ${String(data.gap_change)} pts`}
                  </span>
                  <span className="text-[11px] text-[#9ca3af] shrink-0">{timeAgo(evt.triggered_at)}</span>
                </div>
              )
            })}
          </div>
        )}

        {/* Top Movers table */}
        <div className="mx-6 mt-4 rounded-xl border border-[#e5e7eb] bg-white overflow-hidden">
          <div className="px-4 py-2.5 border-b border-[#e5e7eb]">
            <span className="text-[11px] font-medium uppercase tracking-wider text-[#9ca3af]">Top Movers — 24h</span>
          </div>
          <table className="w-full">
            <thead>
              <tr className="border-b border-[#e5e7eb] text-[11px] font-medium uppercase tracking-wider text-[#9ca3af]">
                <th className="py-2 px-4 text-left">Poll</th>
                <th className="py-2 px-3 text-left">Category</th>
                <th className="py-2 px-3 text-right">Sentiment</th>
                <th className="py-2 px-3 text-right">24h Δ</th>
                <th className="py-2 px-3 text-right">Velocity</th>
                <th className="py-2 px-3 w-[80px]">Trend</th>
              </tr>
            </thead>
            <tbody>
              {topMovers.map((poll) => (
                <tr key={poll.id} className="border-b border-[#e5e7eb] last:border-0 hover:bg-[#f9fafb] transition-colors">
                  <td className="py-2 px-4 text-[13px] text-[#111827] font-medium max-w-[300px] truncate">
                    {poll.question}
                  </td>
                  <td className="py-2 px-3">
                    <span className="inline-block rounded-full bg-[#f3f4f6] px-2 py-0.5 text-[11px] font-medium text-[#6b7280]">
                      {poll.category}
                    </span>
                  </td>
                  <td className="py-2 px-3 text-right text-[13px] font-medium tabular-nums text-[#111827]">
                    {poll.sentiment}
                  </td>
                  <td className="py-2 px-3 text-right">
                    <BadgeDelta
                      deltaType={poll.delta_24h > 0 ? 'increase' : poll.delta_24h < 0 ? 'decrease' : 'unchanged'}
                      size="sm"
                    >
                      {poll.delta_24h > 0 ? '+' : ''}{poll.delta_24h}
                    </BadgeDelta>
                  </td>
                  <td className="py-2 px-3 text-right text-[13px] tabular-nums text-[#6b7280]">
                    {poll.velocity}×
                  </td>
                  <td className="py-2 px-3">
                    <SparkAreaChart
                      data={trendDataMap[poll.id] ?? []}
                      categories={['sentiment']}
                      index="date"
                      colors={[poll.delta_24h >= 0 ? 'emerald' : 'red']}
                      className="h-6 w-16"
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Right: Recent Voices panel */}
      <div className="w-[340px] shrink-0 border-l border-[#e5e7eb] bg-white overflow-y-auto">
        <div className="px-4 pt-5 pb-2">
          <span className="text-[11px] font-medium uppercase tracking-wider text-[#9ca3af]">Recent Voices</span>
        </div>
        <div className="px-4 space-y-0">
          {voices.map((voice) => (
            <div key={voice.id} className="py-3 border-b border-[#e5e7eb] last:border-0">
              <div className="flex items-center gap-1.5 text-[11px] text-[#9ca3af]">
                <span>{PLATFORM_ICONS[voice.platform] ?? '💬'}</span>
                <span className="font-medium text-[#6b7280]">{voice.platform}</span>
                <span>·</span>
                <span>{voice.handle}</span>
                <span className="ml-auto">{timeAgo(voice.posted_at)}</span>
              </div>
              <p className="mt-1 text-[13px] leading-relaxed text-[#111827]">&ldquo;{voice.content}&rdquo;</p>
              <div className="mt-1.5 flex items-center gap-2">
                <Badge variant="outline" className={`rounded-full text-[10px] px-2 py-0 ${STANCE_COLORS[voice.stance] ?? ''}`}>
                  {voice.stance}
                </Badge>
                <span className="text-[11px] text-[#9ca3af]">{voice.topic}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function Stat({ label, value, delta }: { label: string; value: string | number; delta?: number }) {
  return (
    <div className="flex items-baseline gap-1.5">
      <span className="text-[11px] font-medium uppercase tracking-wider text-[#9ca3af]">{label}</span>
      <span className="text-[13px] font-semibold text-[#111827]">{value}</span>
      {delta != null && (
        <span className={`text-[11px] font-medium ${delta >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
          {delta >= 0 ? '+' : ''}{delta}
        </span>
      )}
    </div>
  )
}
