'use client'

import { useMemo, useState } from 'react'
import {
  SentimentBar,
  Sparkline,
  VelocityBadge,
  DeltaBadge,
  CategoryPill,
  VoiceCard,
  VoiceDetailSheet,
  StatsBar,
  PageHeader,
  SectionHeader,
  TimePills,
  type VoiceDetail,
} from '@/components/dashboard/ui'
import { useOverview, type OverviewPoll, type OverviewVoice } from '@/hooks/useDashboard'

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime()
  const minutes = Math.floor(diff / 60000)
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  return `${Math.floor(hours / 24)}d ago`
}

function rng(base: number, n: number): number[] {
  const a: number[] = []; let v = base
  for (let i = 0; i < n; i++) { v += (Math.random() - 0.5) * 8; a.push(Math.round(Math.max(0, Math.min(100, v)))) }
  return a
}

const ALERT_DOT: Record<string, string> = {
  velocity_spike: 'bg-red-500',
  polarization_shift: 'bg-amber-500',
  sentiment_flip: 'bg-blue-500',
}

function enrichVoice(v: OverviewVoice, polls: OverviewPoll[]): VoiceDetail {
  return {
    id: v.id,
    platform: v.platform,
    source: v.author,
    author: v.author,
    time: timeAgo(v.time),
    fullText: v.text,
    stance: v.stance,
    sentiment: 50,
    topic: '',
    keywords: [],
    replies: Math.floor(v.engagement * 0.15),
    upvotes: v.engagement,
    engagementRank: v.engagement > 1000 ? `Top ${Math.max(1, Math.floor(5000 / v.engagement))}% for this topic` : undefined,
    linkedPolls: polls.slice(0, 2).map((p) => ({ id: p.id, question: p.question })),
    originalUrl: v.url ?? undefined,
  }
}

function LoadingSkeleton() {
  return (
    <div className="flex flex-col h-full animate-pulse">
      <div className="h-14 border-b border-gray-100 px-6 flex items-center">
        <div className="h-5 w-32 bg-gray-100 rounded-lg" />
      </div>
      <div className="flex gap-4 px-6 py-3 border-b border-gray-100">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="flex-1 h-10 bg-gray-50 rounded-lg" />
        ))}
      </div>
      <div className="flex flex-1 min-h-0">
        <div className="flex-1 px-6 py-4 space-y-4">
          <div className="h-6 w-40 bg-gray-100 rounded" />
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-10 bg-gray-50 rounded-lg" />
          ))}
        </div>
        <div className="w-[360px] border-l border-gray-100 px-5 py-4 space-y-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-16 bg-gray-50 rounded-lg" />
          ))}
        </div>
      </div>
    </div>
  )
}

export function OverviewClient() {
  const [timeRange, setTimeRange] = useState('24h')
  const [voiceSheet, setVoiceSheet] = useState<VoiceDetail | null>(null)
  const { data, isLoading } = useOverview(timeRange)

  const sparkCache = useMemo(() => {
    if (!data?.polls) return {}
    const map: Record<string, number[]> = {}
    for (const p of data.polls) map[p.id] = p.spark ?? rng(p.sentiment, 12)
    return map
  }, [data?.polls])

  if (isLoading || !data) return <LoadingSkeleton />

  const { stats, polls, voices, alerts } = data
  const topMovers = [...polls].sort((a, b) => Math.abs(b.delta_24h) - Math.abs(a.delta_24h)).slice(0, 6)

  return (
    <div className="flex flex-col h-full">
      <PageHeader title="Overview">
        <div className="flex items-center gap-3">
          <TimePills value={timeRange} onChange={setTimeRange} />
          <div className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-[11px] font-medium text-gray-400">Live</span>
          </div>
        </div>
      </PageHeader>

      <StatsBar
        items={[
          { label: 'Monitors', value: stats.monitors },
          { label: 'Polls', value: stats.polls },
          { label: 'Voices 24h', value: stats.voices.toLocaleString() },
          { label: 'Avg Sentiment', value: stats.avgSentiment },
          { label: 'Alerts', value: stats.activeAlerts },
        ]}
      />

      <div className="flex flex-1 min-h-0">
        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-5">
          {alerts.length > 0 && (
            <div>
              <SectionHeader label="Active Alerts" />
              <div className="rounded-[12px] border border-gray-100 overflow-hidden">
                {alerts.map((evt, i) => {
                  const isVelocity = evt.type === 'velocity_spike'
                  return (
                    <div
                      key={evt.id}
                      className={`flex items-center gap-3 px-4 py-2.5 text-[13px] ${i > 0 ? 'border-t border-gray-100' : ''} transition-colors ${
                        isVelocity ? 'bg-red-50/30 hover:bg-red-50/50' : 'hover:bg-gray-50/50'
                      }`}
                    >
                      <span className={`w-2 h-2 rounded-full flex-shrink-0 ${isVelocity ? 'animate-pulse' : ''} ${ALERT_DOT[evt.type] ?? 'bg-gray-400'}`} />
                      <span className="font-medium text-gray-900">
                        {evt.type === 'velocity_spike' ? 'Velocity spike' : evt.type === 'polarization_shift' ? 'Polarization shift' : 'Sentiment flip'}
                      </span>
                      <span className="text-gray-500 truncate flex-1">
                        {evt.data?.monitor ? String(evt.data.monitor) : ''}
                        {evt.data?.sentiment_drop != null && ` — dropped ${String(evt.data.sentiment_drop)} pts`}
                      </span>
                      <span className="text-[10px] font-mono text-gray-300 flex-shrink-0">
                        {timeAgo(evt.triggered_at)}
                      </span>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          <div>
            <SectionHeader label="Top Movers — 24h" />
            <div className="rounded-[12px] border border-gray-100 overflow-hidden">
              <table className="w-full">
                <thead>
                  <tr className="text-[10px] font-semibold text-gray-400 uppercase tracking-[0.06em] border-b border-gray-100">
                    <th className="py-2 px-4 text-left">Poll</th>
                    <th className="py-2 px-2 text-left w-16">Cat</th>
                    <th className="py-2 px-2 w-[110px]">Sentiment</th>
                    <th className="py-2 px-2 text-center w-14">Δ 24h</th>
                    <th className="py-2 px-2 w-[60px]" />
                  </tr>
                </thead>
                <tbody>
                  {topMovers.map((poll) => (
                    <tr key={poll.id} className="border-b border-gray-50 last:border-0 hover:bg-gray-50/50 transition-colors">
                      <td className="py-2.5 px-4 text-[13px] text-gray-900 font-medium max-w-[280px] truncate">{poll.question}</td>
                      <td className="py-2.5 px-2"><CategoryPill cat={poll.category} /></td>
                      <td className="py-2.5 px-2"><SentimentBar value={poll.sentiment} /></td>
                      <td className="py-2.5 px-2 text-center"><DeltaBadge value={poll.delta_24h} /></td>
                      <td className="py-2.5 px-2"><Sparkline data={sparkCache[poll.id] ?? []} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="w-[360px] flex-shrink-0 border-l border-gray-100 flex flex-col">
          <div className="sticky top-0 px-5 py-3 bg-white/80 backdrop-blur-sm border-b border-gray-100 z-10">
            <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-[0.08em]">
              Recent Voices ({voices.length})
            </span>
          </div>
          <div className="flex-1 overflow-y-auto px-5">
            {voices.map((v) => (
              <VoiceCard
                key={v.id}
                voice={{
                  platform: v.platform,
                  source: v.author,
                  time: timeAgo(v.time),
                  text: v.text,
                  stance: v.stance,
                  topic: '',
                }}
                onClick={() => setVoiceSheet(enrichVoice(v, polls))}
              />
            ))}
          </div>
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
