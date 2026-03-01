'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import {
  OptionBars,
  PageHeader,
  StatsBar,
  SectionHeader,
  TimePills,
  AreaChartSVG,
  Sparkline,
  VoiceCard,
  VoiceDetailSheet,
  type VoiceDetail,
} from '@/components/dashboard/ui'
import type { DashboardVoice } from '@/lib/dashboard/queries'

function rng(b: number, n: number): number[] {
  const a: number[] = []; let v = b
  for (let i = 0; i < n; i++) { v += (Math.random() - 0.5) * 8; a.push(Math.round(Math.max(5, Math.min(95, v)))) }
  return a
}

function genLabels(n: number) {
  return Array.from({ length: n }, (_, i) => {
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

interface BarItem { label: string; pct: number; color: string }
interface MonitorTrend { id: string; title: string; sentiment: number; delta: number; color: string; href: string }

interface Props {
  stats: { polls: number; voices: number; avgSentiment: number; monitors: number }
  topicData: BarItem[]
  platformData: BarItem[]
  monitorTrends: MonitorTrend[]
  topVoices: DashboardVoice[]
}

const RANGE_DAYS: Record<string, number> = { '7d': 7, '30d': 30, '90d': 90 }

export function AnalyticsClient({ stats, topicData, platformData, monitorTrends, topVoices }: Props) {
  const [range, setRange] = useState('30d')
  const [voiceSheet, setVoiceSheet] = useState<VoiceDetail | null>(null)

  const days = RANGE_DAYS[range] ?? 30
  const labels = useMemo(() => genLabels(days), [days])

  const sentimentLines = useMemo(() => [
    { data: rng(55, days), color: '#22c55e', label: 'Supportive' },
    { data: rng(35, days), color: '#ef4444', label: 'Critical' },
    { data: rng(20, days), color: '#64748b', label: 'Neutral' },
  ], [days])

  return (
    <div className="flex flex-col h-full">
      <PageHeader title="Analytics">
        <TimePills value={range} onChange={setRange} options={['7d', '30d', '90d']} />
      </PageHeader>

      <StatsBar items={[
        { label: 'Monitors', value: stats.monitors },
        { label: 'Polls', value: stats.polls },
        { label: 'Total Voices', value: stats.voices.toLocaleString() },
        { label: 'Avg Sentiment', value: stats.avgSentiment },
      ]} />

      <div className="flex-1 overflow-y-auto px-6 py-4 space-y-5">
        <div className="rounded-[12px] border border-gray-100 p-4">
          <SectionHeader label="Sentiment Distribution" />
          <AreaChartSVG lines={sentimentLines} labels={labels} height={200} />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="rounded-[12px] border border-gray-100 p-4">
            <SectionHeader label="By Topic" />
            <OptionBars options={topicData.map((d) => ({ label: d.label, pct: d.pct, color: d.color }))} />
          </div>
          <div className="rounded-[12px] border border-gray-100 p-4">
            <SectionHeader label="By Platform" />
            <OptionBars options={platformData.map((d) => ({ label: d.label, pct: d.pct, color: d.color }))} />
          </div>
        </div>

        <div className="rounded-[12px] border border-gray-100 p-4">
          <SectionHeader label="Monitors" />
          <div className="space-y-3 mt-2">
            {monitorTrends.map((m) => (
              <Link key={m.id} href={m.href} className="flex items-center gap-3 p-3 rounded-[10px] hover:bg-gray-50/50 transition-colors">
                <span className="w-[7px] h-[7px] rounded-full flex-shrink-0" style={{ background: m.color }} />
                <span className="text-[13px] font-medium text-gray-900 flex-1">{m.title}</span>
                <span className="text-[12px] font-mono text-gray-600 tabular-nums">{m.sentiment}</span>
                <span className={`text-[11px] font-medium ${m.delta > 0 ? 'text-emerald-600' : m.delta < 0 ? 'text-red-500' : 'text-gray-400'}`}>
                  {m.delta > 0 ? '+' : ''}{m.delta}
                </span>
                <Sparkline data={rng(m.sentiment, 12)} />
              </Link>
            ))}
          </div>
        </div>

        <div className="rounded-[12px] border border-gray-100 p-4">
          <SectionHeader label="Top Voices by Engagement" />
          <div className="space-y-0">
            {topVoices.map((v) => (
              <VoiceCard key={v.id} voice={{ platform: v.platform, source: v.author, time: timeAgo(v.time), text: v.text, stance: v.stance, topic: v.pollTopic }}
                onClick={() => setVoiceSheet({
                  id: String(v.id), platform: v.platform, source: v.author, author: v.author,
                  time: timeAgo(v.time), fullText: v.text, stance: v.stance, sentiment: 50,
                  topic: v.pollTopic, keywords: [], replies: Math.floor(v.engagement * 0.15), upvotes: v.engagement,
                  originalUrl: v.url ?? undefined,
                })}
              />
            ))}
          </div>
        </div>
      </div>

      <VoiceDetailSheet voice={voiceSheet} open={!!voiceSheet} onOpenChange={(open) => { if (!open) setVoiceSheet(null) }} />
    </div>
  )
}
