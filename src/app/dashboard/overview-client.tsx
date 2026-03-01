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
import type { Monitor, AlertEvent } from '@/types/enterprise'
import type { MockPoll, MockVoice } from '@/lib/mock-enterprise-data'

interface OverviewStats {
  activeMonitors: number
  trackedPolls: number
  totalVoices: number
  avgSentiment: number
  alertCount: number
}

interface OverviewClientProps {
  stats: OverviewStats
  topMovers: MockPoll[]
  sparkDataMap: Record<string, number[]>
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

const ALERT_DOT: Record<string, string> = {
  velocity_spike: 'bg-red-500',
  polarization_shift: 'bg-amber-500',
}

function enrichVoice(v: MockVoice, polls: MockPoll[]): VoiceDetail {
  const topicPolls = polls
    .filter((p) => p.question.toLowerCase().includes(v.topic.toLowerCase().split(' ')[0] ?? ''))
    .slice(0, 2)
    .map((p) => ({ id: p.id, question: p.question }))

  return {
    id: v.id,
    platform: v.platform,
    source: v.handle,
    author: v.author,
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
    linkedPolls: topicPolls.length > 0 ? topicPolls : undefined,
    originalUrl: v.platform === 'Reddit'
      ? `https://reddit.com/r/lebanon/comments/1k${v.id}`
      : v.platform === 'X'
        ? `https://x.com/${v.handle.replace('@', '')}/status/189345678901234`
        : `https://${v.handle}/article/298${v.id}`,
  }
}

export function OverviewClient({ stats, topMovers, sparkDataMap, monitors, alertEvents, voices }: OverviewClientProps) {
  const [timeRange, setTimeRange] = useState('24h')
  const [voiceSheet, setVoiceSheet] = useState<VoiceDetail | null>(null)

  const monitorMap = useMemo(() => {
    const map: Record<string, string> = {}
    for (const m of monitors) map[m.id] = m.title
    return map
  }, [monitors])

  const voiceCards = useMemo(
    () =>
      voices.map((v) => ({
        platform: v.platform,
        source: v.handle,
        time: timeAgo(v.posted_at),
        text: v.content,
        stance: v.stance,
        topic: v.topic,
      })),
    [voices],
  )

  const mockPolls = topMovers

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
          { label: 'Monitors', value: stats.activeMonitors },
          { label: 'Polls', value: stats.trackedPolls },
          { label: 'Voices 24h', value: stats.totalVoices.toLocaleString() },
          { label: 'Avg Sentiment', value: stats.avgSentiment },
          { label: 'Alerts', value: stats.alertCount },
        ]}
      />

      <div className="flex flex-1 min-h-0">
        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-5">
          {alertEvents.length > 0 && (
            <div>
              <SectionHeader label="Active Alerts" />
              <div className="rounded-[12px] border border-gray-100 overflow-hidden">
                {alertEvents.map((evt, i) => {
                  const data = evt.data as Record<string, unknown> | null
                  const type = String(data?.type ?? 'velocity_spike')
                  const isVelocity = type === 'velocity_spike'
                  return (
                    <div
                      key={evt.id}
                      className={`flex items-center gap-3 px-4 py-2.5 text-[13px] ${i > 0 ? 'border-t border-gray-100' : ''} transition-colors ${
                        isVelocity ? 'bg-red-50/30 hover:bg-red-50/50' : 'hover:bg-gray-50/50'
                      }`}
                    >
                      <span className={`w-2 h-2 rounded-full flex-shrink-0 ${isVelocity ? 'animate-pulse' : ''} ${ALERT_DOT[type] ?? 'bg-gray-400'}`} />
                      <span className="font-medium text-gray-900">
                        {type === 'velocity_spike' ? 'Velocity spike' : 'Polarization shift'}
                      </span>
                      <span className="text-gray-500 truncate flex-1">
                        {String(data?.monitor ?? '')}
                        {data?.sentiment_drop != null && ` — dropped ${String(data.sentiment_drop)} pts`}
                        {data?.gap_change != null && ` — gap widened ${String(data.gap_change)} pts`}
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
                    <th className="py-2 px-2 text-center w-16">Vel</th>
                    <th className="py-2 px-2 w-[60px]" />
                  </tr>
                </thead>
                <tbody>
                  {topMovers.map((poll) => (
                    <tr
                      key={poll.id}
                      className="border-b border-gray-50 last:border-0 hover:bg-gray-50/50 transition-colors"
                    >
                      <td className="py-2.5 px-4 text-[13px] text-gray-900 font-medium max-w-[280px] truncate">
                        {poll.question}
                      </td>
                      <td className="py-2.5 px-2">
                        <CategoryPill cat={poll.category} />
                      </td>
                      <td className="py-2.5 px-2">
                        <SentimentBar value={poll.sentiment} />
                      </td>
                      <td className="py-2.5 px-2 text-center">
                        <DeltaBadge value={poll.delta_24h} />
                      </td>
                      <td className="py-2.5 px-2 text-center">
                        <VelocityBadge value={poll.velocity} />
                      </td>
                      <td className="py-2.5 px-2">
                        <Sparkline data={sparkDataMap[poll.id] ?? []} />
                      </td>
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
              Recent Voices
            </span>
          </div>
          <div className="flex-1 overflow-y-auto px-5">
            {voiceCards.map((v, i) => (
              <VoiceCard
                key={i}
                voice={v}
                onClick={() => setVoiceSheet(enrichVoice(voices[i]!, mockPolls))}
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
