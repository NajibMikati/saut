'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  SentimentBar,
  Sparkline,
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
import type { DashboardPoll, DashboardVoice, DashboardAlert } from '@/lib/dashboard/queries'
import { isRTL } from '@/lib/utils'

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  return `${Math.floor(hrs / 24)}d ago`
}

const ALERT_DOT: Record<string, string> = {
  velocity_spike: 'bg-red-500',
  polarization_shift: 'bg-amber-500',
  sentiment_flip: 'bg-blue-500',
}

interface Props {
  stats: { monitors: number; polls: number; voices: number; avgSentiment: number; activeAlerts: number }
  polls: DashboardPoll[]
  sparkMap: Record<string, number[]>
  voices: DashboardVoice[]
  alerts: DashboardAlert[]
}

export function OverviewClient({ stats, polls, sparkMap, voices, alerts }: Props) {
  const router = useRouter()
  const [timeRange, setTimeRange] = useState('24h')
  const [voiceSheet, setVoiceSheet] = useState<VoiceDetail | null>(null)

  const topMovers = polls.slice(0, 6)
  const activeAlerts = alerts.filter((a) => a.status === 'active')
  const arabicCount = voices.filter((v) => isRTL(v.text)).length
  const englishCount = voices.length - arabicCount

  function openVoice(v: DashboardVoice) {
    setVoiceSheet({
      id: String(v.id),
      platform: v.platform,
      source: v.author,
      author: v.author,
      time: timeAgo(v.time),
      fullText: v.text,
      stance: v.stance,
      sentiment: 50,
      topic: v.pollTopic,
      keywords: v.pollTopic.toLowerCase().split(/\s+/).slice(0, 3),
      replies: Math.floor(v.engagement * 0.15),
      upvotes: v.engagement,
      originalUrl: v.url ?? undefined,
    })
  }

  if (polls.length === 0) {
    return (
      <div className="flex flex-col h-full items-center justify-center text-center px-6">
        <div className="w-12 h-12 rounded-[14px] bg-gray-100 flex items-center justify-center mb-3">
          <span className="text-xl">📊</span>
        </div>
        <h2 className="text-[14px] font-semibold text-gray-900 mb-1">No data yet</h2>
        <p className="text-[13px] text-gray-400 max-w-sm">
          Run the SQL migrations in your Supabase dashboard to seed polls, voices, and monitors. Once the data is in the database, this page will populate automatically.
        </p>
      </div>
    )
  }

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
          { label: 'Voices', value: stats.voices.toLocaleString() },
          { label: 'Arabic', value: arabicCount },
          { label: 'English', value: englishCount },
          { label: 'Avg Sentiment', value: stats.avgSentiment },
        ]}
      />

      <div className="flex flex-1 min-h-0">
        <div className="flex-1 min-w-0 overflow-y-auto px-6 py-4 space-y-5">
          {activeAlerts.length > 0 && (
            <div>
              <SectionHeader label="Active Alerts" />
              <div className="rounded-[12px] border border-gray-100 overflow-hidden">
                {activeAlerts.map((evt, i) => {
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
                      <span className="text-gray-500 truncate flex-1">{evt.monitor} — {evt.summary}</span>
                      <span className="text-[10px] font-mono text-gray-300 flex-shrink-0">{timeAgo(evt.timeAgo)}</span>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          <div>
            <SectionHeader label="Top Movers — 24h" />
            <div className="rounded-[12px] border border-gray-100 overflow-hidden">
              <table className="w-full table-fixed">
                <thead>
                  <tr className="text-[10px] font-semibold text-gray-400 uppercase tracking-[0.06em] border-b border-gray-100">
                    <th className="py-2 px-4 text-left">Poll</th>
                    <th className="py-2 px-2 text-left w-[60px]">Cat</th>
                    <th className="py-2 px-2 text-center w-[50px]">Voices</th>
                    <th className="py-2 px-2 w-[100px]">Sentiment</th>
                    <th className="py-2 px-2 text-center w-[50px]">Δ 24h</th>
                    <th className="py-2 px-2 w-[56px]" />
                  </tr>
                </thead>
                <tbody>
                  {topMovers.map((poll) => (
                    <tr key={poll.id} className="border-b border-gray-50 last:border-0 hover:bg-gray-50/50 transition-colors cursor-pointer" onClick={() => router.push(`/dashboard/polls/${poll.id}`)}>
                      <td className="py-2.5 px-4"><div className="text-[13px] text-gray-900 font-medium truncate">{poll.question}</div></td>
                      <td className="py-2.5 px-2"><CategoryPill cat={poll.category} /></td>
                      <td className="py-2.5 px-2 text-center text-[12px] font-semibold text-gray-700 tabular-nums">{poll.voices}</td>
                      <td className="py-2.5 px-2"><SentimentBar value={poll.sentiment} /></td>
                      <td className="py-2.5 px-2 text-center"><DeltaBadge value={poll.delta24h} /></td>
                      <td className="py-2.5 px-2"><Sparkline data={sparkMap[poll.id] ?? []} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="w-[340px] flex-shrink-0 border-l border-gray-100 flex flex-col">
          <div className="sticky top-0 px-5 py-3 bg-white/80 backdrop-blur-sm border-b border-gray-100 z-10">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-[0.08em]">
                Voice Feed ({voices.length})
              </span>
              <div className="flex items-center gap-1.5">
                {arabicCount > 0 && (
                  <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded bg-blue-50 text-blue-500 border border-blue-100">
                    عربي {arabicCount}
                  </span>
                )}
                {englishCount > 0 && (
                  <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded bg-gray-50 text-gray-500 border border-gray-100">
                    EN {englishCount}
                  </span>
                )}
              </div>
            </div>
          </div>
          <div className="flex-1 overflow-y-auto px-5">
            {voices.length === 0 ? (
              <p className="text-[13px] text-gray-400 py-6 text-center">No voices yet.</p>
            ) : voices.map((v) => (
              <VoiceCard
                key={v.id}
                voice={{
                  platform: v.platform,
                  source: v.author,
                  time: timeAgo(v.time),
                  text: v.text,
                  stance: v.stance,
                  topic: v.pollTopic,
                }}
                onClick={() => openVoice(v)}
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
