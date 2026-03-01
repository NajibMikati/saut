'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
  AreaChartSVG,
  OptionBars,
  Sparkline,
  DeltaBadge,
  StatsBar,
  PageHeader,
  SectionHeader,
  TimePills,
  VoiceDetailSheet,
  getSentimentLabel,
  type VoiceDetail,
} from '@/components/dashboard/ui'
import { MOCK_VOICES as GLOBAL_VOICES, MOCK_POLLS, type MockVoice } from '@/lib/mock-enterprise-data'
import { useOverview, type OverviewPoll } from '@/hooks/useDashboard'

const RANGE_DAYS: Record<string, number> = { '24h': 24, '7d': 7, '30d': 30, '90d': 90 }

function rng(base: number, n: number): number[] {
  const a: number[] = []; let v = base
  for (let i = 0; i < n; i++) { v += (Math.random() - 0.5) * 8; a.push(Math.round(Math.max(5, Math.min(95, v)))) }
  return a
}

function genLabels(n: number, isHourly?: boolean) {
  return Array.from({ length: n }, (_, i) => {
    if (isHourly) return `${i}h`
    const d = new Date(); d.setDate(d.getDate() - (n - 1 - i))
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  })
}

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime()
  const minutes = Math.floor(diff / 60000)
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  return `${Math.floor(hours / 24)}d ago`
}

const topicData = [
  { label: 'Electricity & Power', pct: 31, color: '#ef4444' },
  { label: 'Institutional Trust', pct: 28, color: '#f97316' },
  { label: 'Judiciary & Rule of Law', pct: 19, color: '#eab308' },
  { label: 'Biometric ID & E-Gov', pct: 62, color: '#22c55e' },
  { label: 'Telecom & Connectivity', pct: 64, color: '#3b82f6' },
  { label: 'Land Registry', pct: 71, color: '#8b5cf6' },
  { label: 'Decentralization', pct: 58, color: '#06b6d4' },
  { label: 'IMF & Fiscal Reform', pct: 56, color: '#f59e0b' },
]

const platformData = [
  { label: 'Reddit', pct: 38, color: '#f97316' },
  { label: 'X', pct: 26, color: '#3b82f6' },
  { label: 'News', pct: 22, color: '#64748b' },
  { label: 'Forums', pct: 14, color: '#8b5cf6' },
]

const geoData = [
  { label: 'Lebanon', pct: 72, color: '#22c55e' },
  { label: 'Diaspora', pct: 18, color: '#3b82f6' },
  { label: 'Middle East', pct: 7, color: '#f59e0b' },
  { label: 'Global', pct: 3, color: '#94a3b8' },
]

const PLATFORM_ICONS: Record<string, string> = { Reddit: '🟠', X: '𝕏', News: '📰', Forums: '💬' }

const topVoices = GLOBAL_VOICES
  .slice()
  .sort((a, b) => b.engagement - a.engagement)
  .slice(0, 10)

const MONITOR_TRENDS = [
  { id: 'mon-3', title: 'Institutional Trust & Rule of Law', sentiment: 24, delta: -14, color: '#ef4444', href: '/dashboard/monitors/mon-3', spark: rng(24, 30) },
  { id: 'mon-1', title: 'Digital Government & E-Services', sentiment: 66, delta: 3, color: '#22c55e', href: '/dashboard/monitors/mon-1', spark: rng(66, 30) },
  { id: 'mon-2', title: 'MITAI Policy & Tech Partnerships', sentiment: 58, delta: -2, color: '#8b5cf6', href: '/dashboard/monitors/mon-2', spark: rng(58, 30) },
]

function enrichVoice(v: MockVoice): VoiceDetail {
  return {
    id: v.id,
    platform: v.platform,
    source: v.handle,
    author: v.platform === 'Reddit' ? `u/${v.author}` : v.platform === 'X' ? v.handle : v.author,
    time: timeAgo(v.posted_at),
    fullText: v.content,
    stance: v.stance,
    sentiment: v.sentiment,
    topic: v.topic,
    keywords: v.topic.toLowerCase().split(/\s+/).slice(0, 3),
    threadTitle: v.subreddit ? `${v.subreddit} discussion thread` : undefined,
    replies: Math.floor(v.engagement * 0.15),
    upvotes: v.engagement,
    engagementRank: v.engagement > 1000 ? `Top ${Math.max(1, Math.floor(5000 / v.engagement))}% for this topic` : undefined,
    linkedPolls: MOCK_POLLS
      .filter((p) => p.question.toLowerCase().includes(v.topic.toLowerCase().split(' ')[0] ?? ''))
      .slice(0, 2)
      .map((p) => ({ id: p.id, question: p.question })),
    originalUrl: v.platform === 'Reddit'
      ? `https://reddit.com/r/lebanon/comments/1k${v.id}`
      : v.platform === 'X'
        ? `https://x.com/${v.handle.replace('@', '')}/status/189345678901234`
        : v.platform === 'News'
          ? `https://${v.handle}/article/298${v.id.replace('v', '')}`
          : `https://${v.handle}/thread/${v.id.replace('v', '')}`,
  }
}

export default function AnalyticsPage() {
  const [range, setRange] = useState('30d')
  const [view, setView] = useState<'aggregate' | 'by-monitor'>('aggregate')
  const [voiceSheet, setVoiceSheet] = useState<VoiceDetail | null>(null)

  const { data: overviewData } = useOverview(range)
  const livePolls = overviewData?.polls
  const totalVoices = livePolls ? livePolls.reduce((s, p) => s + p.voices, 0) : MOCK_POLLS.reduce((s, p) => s + p.voices, 0)
  const avgSentiment = livePolls ? (livePolls.length > 0 ? Math.round(livePolls.reduce((s, p) => s + p.sentiment, 0) / livePolls.length) : 0) : Math.round(MOCK_POLLS.reduce((s, p) => s + p.sentiment, 0) / MOCK_POLLS.length)
  const monitorCount = overviewData?.stats?.monitors ?? 3

  const days = RANGE_DAYS[range] ?? 30
  const isHourly = range === '24h'
  const labels = genLabels(days, isHourly)

  const chartLines = [
    { data: rng(55, days), color: '#22c55e', label: 'Supportive' },
    { data: rng(25, days), color: '#ef4444', label: 'Critical' },
    { data: rng(20, days), color: '#94a3b8', label: 'Neutral' },
  ]

  return (
    <div className="flex flex-col h-full">
      <PageHeader title="Analytics">
        <TimePills value={range} onChange={setRange} />
      </PageHeader>

      <StatsBar items={[
        { label: 'Polls', value: livePolls?.length ?? MOCK_POLLS.length },
        { label: 'Voices', value: totalVoices.toLocaleString() },
        { label: 'Avg Sentiment', value: avgSentiment },
        { label: 'Monitors', value: String(monitorCount) },
      ]} />

      <div className="flex-1 overflow-y-auto px-6 py-4 space-y-5">
        {/* Chart area with view toggle */}
        <div className="rounded-[12px] border border-gray-100 p-4">
          <div className="flex items-center justify-between mb-2">
            <SectionHeader label="Sentiment Over Time" />
            <div className="flex items-center gap-0.5 rounded-full border border-gray-200 p-0.5 bg-white">
              <button
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium transition-colors ${view === 'aggregate' ? 'bg-gray-900 text-white' : 'text-gray-400 hover:text-gray-600'}`}
                onClick={() => setView('aggregate')}
              >
                Aggregate
              </button>
              <button
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium transition-colors ${view === 'by-monitor' ? 'bg-gray-900 text-white' : 'text-gray-400 hover:text-gray-600'}`}
                onClick={() => setView('by-monitor')}
              >
                By Monitor
              </button>
            </div>
          </div>

          {view === 'aggregate' ? (
            <AreaChartSVG lines={chartLines} labels={labels} height={240} />
          ) : (
            <div className="space-y-1 mt-2">
              <div className="grid grid-cols-[1fr_40px_40px_200px] gap-3 px-2 text-[10px] font-semibold text-gray-400 uppercase tracking-[0.06em] mb-1">
                <span>Monitor</span>
                <span className="text-right">Sent</span>
                <span className="text-right">Δ</span>
                <span>Trend — {range}</span>
              </div>
              {MONITOR_TRENDS.map((m) => (
                <Link
                  key={m.id}
                  href={m.href}
                  className="grid grid-cols-[1fr_40px_40px_200px] gap-3 items-center px-2 py-2 rounded-[10px] hover:bg-gray-50 transition-colors"
                >
                  <div className="flex items-center gap-2">
                    <span className="w-[7px] h-[7px] rounded-full flex-shrink-0" style={{ background: m.color }} />
                    <span className="text-[13px] font-medium text-gray-900">{m.title}</span>
                  </div>
                  <span className="text-[13px] font-mono font-semibold text-right tabular-nums" style={{ color: m.color }}>
                    {m.sentiment}
                  </span>
                  <span className="text-right">
                    <DeltaBadge value={m.delta} />
                  </span>
                  <Sparkline data={m.spark} width={200} height={28} />
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Three columns */}
        <div className="grid gap-4 lg:grid-cols-3">
          <div className="rounded-[12px] border border-gray-100 p-4">
            <SectionHeader label="Sentiment by Topic" />
            <OptionBars options={topicData} />
          </div>
          <div className="rounded-[12px] border border-gray-100 p-4">
            <SectionHeader label="Platform Distribution" />
            <OptionBars options={platformData} />
          </div>
          <div className="rounded-[12px] border border-gray-100 p-4">
            <SectionHeader label="Geographic Breakdown" />
            <OptionBars options={geoData} />
          </div>
        </div>

        {/* Velocity tracker */}
        <div className="rounded-[12px] border border-gray-100 p-4">
          <SectionHeader label="Velocity — Last 14 Days" />
          <div className="flex gap-1 mt-2">
            {Array.from({ length: 14 }, (_, i) => {
              const r = Math.random()
              const color = r > 0.85 ? '#ef4444' : r > 0.6 ? '#f59e0b' : '#22c55e'
              const d = new Date(); d.setDate(d.getDate() - (13 - i))
              const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
              return (
                <div key={i} className="flex-1 group relative">
                  <div className="h-6 rounded-[4px]" style={{ background: color, opacity: 0.7 }} />
                  <div className="absolute -top-7 left-1/2 -translate-x-1/2 hidden group-hover:block bg-gray-900 text-white text-[10px] px-2 py-0.5 rounded-md whitespace-nowrap z-10">
                    {label}
                  </div>
                </div>
              )
            })}
          </div>
          <div className="flex items-center gap-4 mt-2.5 text-[11px] text-gray-400">
            <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-sm bg-emerald-500" />Stable</span>
            <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-sm bg-amber-500" />Elevated</span>
            <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-sm bg-red-500" />Spike</span>
          </div>
        </div>

        {/* Top Voices — all 10 highest engagement */}
        <div className="rounded-[12px] border border-gray-100 overflow-hidden">
          <div className="px-4 py-2.5 border-b border-gray-100">
            <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-[0.08em]">Top Voices — by Engagement</span>
          </div>
          <table className="w-full">
            <thead>
              <tr className="text-[10px] font-semibold text-gray-400 uppercase tracking-[0.06em] border-b border-gray-100">
                <th className="py-2 px-4 text-left">Platform</th>
                <th className="py-2 px-2 text-left">Author</th>
                <th className="py-2 px-2 text-left">Content</th>
                <th className="py-2 px-2 text-right">Eng.</th>
                <th className="py-2 px-3 text-right">Sent</th>
              </tr>
            </thead>
            <tbody>
              {topVoices.map((v) => (
                <tr
                  key={v.id}
                  className="border-b border-gray-50 last:border-0 hover:bg-gray-50/50 transition-colors cursor-pointer"
                  onClick={() => setVoiceSheet(enrichVoice(v))}
                >
                  <td className="py-2 px-4 text-[12px] text-gray-600"><span className="mr-1">{PLATFORM_ICONS[v.platform]}</span>{v.platform}</td>
                  <td className="py-2 px-2 text-[12px] font-medium text-gray-900">{v.platform === 'Reddit' ? `u/${v.author}` : v.platform === 'X' ? v.handle : v.author}</td>
                  <td className="py-2 px-2 text-[12px] text-gray-500 max-w-[260px] truncate">{v.content.slice(0, 100)}…</td>
                  <td className="py-2 px-2 text-right text-[12px] tabular-nums text-gray-400">{v.engagement.toLocaleString()}</td>
                  <td className="py-2 px-3 text-right">
                    <span className="flex items-center justify-end gap-1.5">
                      <span className={`text-[10px] font-medium ${getSentimentLabel(v.sentiment).color}`}>
                        {getSentimentLabel(v.sentiment).label}
                      </span>
                      <span className={`text-[12px] font-semibold tabular-nums ${v.sentiment >= 60 ? 'text-emerald-600' : v.sentiment >= 40 ? 'text-amber-600' : 'text-red-600'}`}>
                        {v.sentiment}
                      </span>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <VoiceDetailSheet
        voice={voiceSheet}
        open={!!voiceSheet}
        onOpenChange={(open) => { if (!open) setVoiceSheet(null) }}
      />
    </div>
  )
}
