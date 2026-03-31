'use client'

import { useState, useMemo } from 'react'
import {
  SentimentBar, Sparkline, DeltaBadge, VelocityBadge, CategoryPill,
  VoiceCard, VoiceDetailSheet, PageHeader, SectionHeader, TimePills, StatsBar,
  type VoiceDetail,
} from '@/components/dashboard/ui'
import type { DashboardPoll, DashboardVoice } from '@/lib/dashboard/queries'

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  return `${Math.floor(hrs / 24)}d ago`
}

const BAR_COLORS = ['#22c55e', '#3b82f6', '#eab308', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4', '#f97316']

interface Props {
  stats: { polls: number; voices: number; avgSentiment: number; monitors: number }
  polls: DashboardPoll[]
  voices: DashboardVoice[]
  sparkMap: Record<string, number[]>
  catBreakdown: Record<string, number>
  platformBreakdown: Record<string, number>
  stanceBreakdown: Record<string, number>
}

export function AnalyticsClient({ stats, polls, voices, sparkMap, catBreakdown, platformBreakdown, stanceBreakdown }: Props) {
  const [timeRange, setTimeRange] = useState('30d')
  const [view, setView] = useState<'polls' | 'voices'>('polls')
  const [voiceSheet, setVoiceSheet] = useState<VoiceDetail | null>(null)

  const catMax = Math.max(...Object.values(catBreakdown), 1)
  const platMax = Math.max(...Object.values(platformBreakdown), 1)
  const stanceMax = Math.max(...Object.values(stanceBreakdown), 1)

  const sortedPolls = useMemo(() => [...polls].sort((a, b) => b.velocity - a.velocity), [polls])

  if (polls.length === 0) {
    return (
      <div className="flex flex-col h-full items-center justify-center text-center px-6">
        <div className="w-12 h-12 rounded-[14px] bg-gray-100 flex items-center justify-center mb-3"><span className="text-xl">📈</span></div>
        <h2 className="text-[14px] font-semibold text-gray-900 mb-1">No analytics data</h2>
        <p className="text-[13px] text-gray-400 max-w-sm">Seed the database to start seeing analytics.</p>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full">
      <PageHeader title="Analytics">
        <div className="flex items-center gap-3">
          <TimePills value={timeRange} onChange={setTimeRange} />
          <div className="flex items-center gap-0.5 rounded-full border border-gray-200 p-0.5 bg-white">
            {(['polls', 'voices'] as const).map((v) => (
              <button key={v} onClick={() => setView(v)} className={`px-3 py-0.5 rounded-full text-[11px] font-medium transition-colors capitalize ${view === v ? 'bg-gray-900 text-white' : 'text-gray-400 hover:text-gray-600'}`}>{v}</button>
            ))}
          </div>
        </div>
      </PageHeader>

      <StatsBar items={[
        { label: 'Total Polls', value: stats.polls },
        { label: 'Total Voices', value: stats.voices.toLocaleString() },
        { label: 'Avg Sentiment', value: stats.avgSentiment },
        { label: 'Monitors', value: stats.monitors },
      ]} />

      <div className="flex-1 overflow-y-auto px-6 py-4 space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <BreakdownCard title="By Category" data={catBreakdown} max={catMax} />
          <BreakdownCard title="By Platform" data={platformBreakdown} max={platMax} />
          <BreakdownCard title="By Stance" data={stanceBreakdown} max={stanceMax} />
        </div>

        {view === 'polls' ? (
          <div>
            <SectionHeader label="Polls — Ranked by Velocity" />
            <div className="rounded-[12px] border border-gray-100 overflow-hidden">
              <table className="w-full table-fixed">
                <thead><tr className="text-[10px] font-semibold text-gray-400 uppercase tracking-[0.06em] border-b border-gray-100">
                  <th className="py-2 px-4 text-left">Poll</th><th className="py-2 px-2 w-[56px]">Cat</th>
                  <th className="py-2 px-2 w-[100px]">Sentiment</th><th className="py-2 px-2 text-right w-[56px]">Voices</th>
                  <th className="py-2 px-2 text-center w-[56px]">Vel</th><th className="py-2 px-2 text-center w-[48px]">Δ</th><th className="py-2 px-2 w-[56px]" />
                </tr></thead>
                <tbody>{sortedPolls.map((p) => (
                  <tr key={p.id} className="border-b border-gray-50 last:border-0 hover:bg-gray-50/50 transition-colors">
                    <td className="py-2.5 px-4"><div className="text-[13px] font-medium text-gray-900 truncate">{p.question}</div></td>
                    <td className="py-2.5 px-2"><CategoryPill cat={p.category} /></td>
                    <td className="py-2.5 px-2"><SentimentBar value={p.sentiment} /></td>
                    <td className="py-2.5 px-2 text-right text-[12px] text-gray-400 tabular-nums">{p.voices.toLocaleString()}</td>
                    <td className="py-2.5 px-2 text-center"><VelocityBadge value={p.velocity} /></td>
                    <td className="py-2.5 px-2 text-center"><DeltaBadge value={p.delta24h} /></td>
                    <td className="py-2.5 px-2"><Sparkline data={sparkMap[p.id] ?? []} /></td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          </div>
        ) : (
          <div>
            <SectionHeader label={`All Voices (${voices.length})`} />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {voices.map((v) => (
                <VoiceCard key={v.id}
                  voice={{ platform: v.platform, source: v.author, time: timeAgo(v.time), text: v.text, stance: v.stance, topic: v.pollTopic }}
                  onClick={() => setVoiceSheet({
                    id: String(v.id), platform: v.platform, source: v.author, author: v.author,
                    time: timeAgo(v.time), fullText: v.text, stance: v.stance, sentiment: 50,
                    topic: v.pollTopic, keywords: [], replies: Math.floor(v.engagement * 0.15),
                    upvotes: v.engagement, originalUrl: v.url ?? undefined,
                  })} />
              ))}
            </div>
          </div>
        )}
      </div>

      <VoiceDetailSheet voice={voiceSheet} open={!!voiceSheet} onOpenChange={(o) => { if (!o) setVoiceSheet(null) }} />
    </div>
  )
}

function BreakdownCard({ title, data, max }: { title: string; data: Record<string, number>; max: number }) {
  const entries = Object.entries(data).sort((a, b) => b[1] - a[1])
  return (
    <div className="rounded-[12px] border border-gray-100 p-4 min-w-0">
      <h3 className="text-[10px] font-semibold text-gray-400 uppercase tracking-[0.06em] mb-3">{title}</h3>
      <div className="space-y-2">
        {entries.map(([label, count], i) => (
          <div key={label} className="flex items-center gap-2 min-w-0">
            <span className="text-[11px] font-medium text-gray-600 w-20 sm:w-24 shrink-0 truncate capitalize">{label}</span>
            <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden min-w-[40px]">
              <div className="h-full rounded-full" style={{ width: `${(count / max) * 100}%`, background: BAR_COLORS[i % BAR_COLORS.length] }} />
            </div>
            <span className="text-[10px] font-mono text-gray-400 w-8 text-right shrink-0">{count}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
