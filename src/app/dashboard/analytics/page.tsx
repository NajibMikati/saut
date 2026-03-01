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

const RANGES = ['24h', '7d', '30d', '90d'] as const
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

const topicData = [
  { label: 'Digital Transformation', pct: 68, color: '#22c55e' },
  { label: 'MITAI Initiatives', pct: 58, color: '#3b82f6' },
  { label: 'Infrastructure', pct: 61, color: '#06b6d4' },
  { label: 'Tech Talent', pct: 55, color: '#8b5cf6' },
  { label: 'Economic Recovery', pct: 52, color: '#f59e0b' },
  { label: 'Public Institutions', pct: 44, color: '#ef4444' },
  { label: 'Diaspora Trust', pct: 39, color: '#ec4899' },
]

const platformData = [
  { label: 'Reddit', pct: 34, color: '#f97316' },
  { label: 'X', pct: 28, color: '#3b82f6' },
  { label: 'News', pct: 22, color: '#64748b' },
  { label: 'Forums', pct: 16, color: '#8b5cf6' },
]

const geoData = [
  { label: 'Lebanon', pct: 72, color: '#22c55e' },
  { label: 'Diaspora', pct: 18, color: '#3b82f6' },
  { label: 'Middle East', pct: 7, color: '#f59e0b' },
  { label: 'Global', pct: 3, color: '#94a3b8' },
]

const PLATFORM_ICONS: Record<string, string> = { Reddit: '🟠', X: '𝕏', News: '📰', Forums: '💬' }

const topVoices = [
  { id: 'tv1', platform: 'Reddit', author: 'u/cedar_dev', content: 'The digital transformation strategy finally addresses the infrastructure gap...', fullContent: "The digital transformation strategy finally addresses the infrastructure gap we've been complaining about for years. The fiber backbone project connecting Beirut to Tripoli is 78% complete, and the new data centers in Zahle are already operational. For the first time, it feels like there's actual execution behind the promises.", engagement: 842, sentiment: 72, handle: 'r/lebanon', stance: 'Supportive' as const, topic: 'Digital Transform.', keywords: ['infrastructure', 'fiber', 'execution'] },
  { id: 'tv2', platform: 'X', author: '@bey_tech', content: 'MITAI accelerator batch 3 dropped impressive numbers. 12 startups, $4M...', fullContent: 'MITAI accelerator batch 3 just dropped impressive numbers. 12 startups, $4M raised collectively, and 3 already have international clients. The program is actually producing results, not just photo ops. This is what happens when you let techies run tech programs instead of politicians.', engagement: 1203, sentiment: 81, handle: '@bey_tech', stance: 'Supportive' as const, topic: 'MITAI', keywords: ['accelerator', 'startups', 'investment'] },
  { id: 'tv3', platform: 'News', author: "L'Orient Today", content: 'Public institutions remain critically understaffed in IT departments...', fullContent: "Public institutions remain critically understaffed in IT departments, with only 12% of government agencies meeting the minimum digital readiness standards set by MITAI's 2026 roadmap. The gap between policy ambition and operational capacity continues to widen, raising questions about implementation timelines.", engagement: 3420, sentiment: 31, handle: 'lorienttoday.com', stance: 'Critical' as const, topic: 'Public Trust', keywords: ['staffing', 'readiness', 'capacity'] },
  { id: 'tv4', platform: 'Forums', author: 'anon_961', content: 'Diaspora trust at all-time low after latest transparency report...', fullContent: "Diaspora trust in Lebanese institutions hit an all-time low after the latest transparency report revealed significant discrepancies between announced budgets and actual spending. The diaspora community, which contributes over $7B annually in remittances, is demanding independent audits before any further engagement with government programs.", engagement: 567, sentiment: 24, handle: 'mideastforum.org', stance: 'Critical' as const, topic: 'Diaspora Trust', keywords: ['transparency', 'remittances', 'audit'] },
  { id: 'tv5', platform: 'X', author: '@infra_lb', content: 'New fiber backbone connecting Beirut-Tripoli corridor 78% complete...', fullContent: 'New fiber backbone connecting Beirut-Tripoli corridor 78% complete. This is the largest infrastructure project since the highway expansion. Expected to bring 10Gbps connectivity to 2M citizens by Q3 2026. On schedule and on budget — a rarity for Lebanese public projects.', engagement: 956, sentiment: 68, handle: '@infra_lb', stance: 'Supportive' as const, topic: 'Infrastructure', keywords: ['fiber', 'connectivity', 'infrastructure'] },
]

const MONITOR_TRENDS = [
  { id: 'mon-3', title: 'Public Trust', sentiment: 41, delta: -12, color: '#ef4444', href: '/dashboard/monitors/mon-3', spark: rng(41, 30) },
  { id: 'mon-5', title: 'Economic Recovery', sentiment: 52, delta: 2, color: '#f59e0b', href: '/dashboard/monitors/mon-5', spark: rng(52, 30) },
  { id: 'mon-1', title: 'Digital Transform.', sentiment: 64, delta: 3, color: '#22c55e', href: '/dashboard/monitors/mon-1', spark: rng(64, 30) },
  { id: 'mon-4', title: 'Infrastructure', sentiment: 39, delta: -3, color: '#3b82f6', href: '/dashboard/monitors/mon-4', spark: rng(39, 30) },
  { id: 'mon-2', title: 'MITAI Sentiment', sentiment: 58, delta: -7, color: '#f59e0b', href: '/dashboard/monitors/mon-2', spark: rng(58, 30) },
]

export default function AnalyticsPage() {
  const [range, setRange] = useState('30d')
  const [view, setView] = useState<'aggregate' | 'by-monitor'>('aggregate')
  const [voiceSheet, setVoiceSheet] = useState<VoiceDetail | null>(null)

  const days = RANGE_DAYS[range] ?? 30
  const isHourly = range === '24h'
  const labels = genLabels(days, isHourly)

  const chartLines = [
    { data: rng(55, days), color: '#22c55e', label: 'Supportive' },
    { data: rng(25, days), color: '#ef4444', label: 'Critical' },
    { data: rng(20, days), color: '#94a3b8', label: 'Neutral' },
  ]

  function openVoice(v: typeof topVoices[0]) {
    setVoiceSheet({
      id: v.id,
      platform: v.platform,
      source: v.handle,
      author: v.author,
      time: 'Recent',
      fullText: v.fullContent,
      stance: v.stance,
      sentiment: v.sentiment,
      topic: v.topic,
      keywords: v.keywords,
      replies: Math.floor(v.engagement * 0.12),
      upvotes: v.engagement,
      engagementRank: v.engagement > 1000 ? `Top ${Math.max(1, Math.floor(5000 / v.engagement))}% for this topic` : undefined,
      originalUrl: v.platform === 'Reddit' ? 'https://reddit.com/r/lebanon' : `https://${v.handle.replace('@', '')}`,
    })
  }

  return (
    <div className="flex flex-col h-full">
      <PageHeader title="Analytics">
        <TimePills value={range} onChange={setRange} />
      </PageHeader>

      <StatsBar items={[
        { label: 'Polls', value: '8' },
        { label: 'Voices', value: '4,040' },
        { label: 'Avg Sentiment', value: '54' },
        { label: 'Alerts', value: '3' },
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

        {/* Top Voices */}
        <div className="rounded-[12px] border border-gray-100 overflow-hidden">
          <div className="px-4 py-2.5 border-b border-gray-100">
            <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-[0.08em]">Top Voices</span>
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
                  onClick={() => openVoice(v)}
                >
                  <td className="py-2 px-4 text-[12px] text-gray-600"><span className="mr-1">{PLATFORM_ICONS[v.platform]}</span>{v.platform}</td>
                  <td className="py-2 px-2 text-[12px] font-medium text-gray-900">{v.author}</td>
                  <td className="py-2 px-2 text-[12px] text-gray-500 max-w-[260px] truncate">{v.content}</td>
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
