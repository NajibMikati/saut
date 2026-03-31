'use client'

import { useState } from 'react'
import { ArrowLeft } from 'lucide-react'
import Link from 'next/link'
import {
  SentimentBar, Sparkline, DeltaBadge, VelocityBadge, CategoryPill,
  VoiceCard, VoiceDetailSheet, PageHeader, SectionHeader, TimePills,
  type VoiceDetail,
} from '@/components/dashboard/ui'

interface MonitorPoll {
  id: string; question: string; category: string; sentiment: number
  voices: number; velocity: number; delta24h: number; spark: number[]
}

interface MonitorVoice {
  id: number; platform: string; author: string; text: string
  stance: string; engagement: number; url: string | null; time: string; pollTopic: string
}

interface MonitorInfo {
  id: string; title: string; description: string; color: string; platforms: string[]
}

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  return `${Math.floor(hrs / 24)}d ago`
}

export function MonitorDetailClient({ monitor, polls, voices }: { monitor: MonitorInfo; polls: MonitorPoll[]; voices: MonitorVoice[] }) {
  const [timeRange, setTimeRange] = useState('30d')
  const [voiceSheet, setVoiceSheet] = useState<VoiceDetail | null>(null)

  const avgSentiment = polls.length ? Math.round(polls.reduce((s, p) => s + p.sentiment, 0) / polls.length) : 0
  const totalVoices = polls.reduce((s, p) => s + p.voices, 0)

  return (
    <div className="flex flex-col h-full">
      <div className="sticky top-0 z-10 flex items-center gap-3 px-6 py-3.5 bg-white/80 backdrop-blur-sm border-b border-gray-100 min-w-0">
        <Link href="/dashboard/monitors" className="text-gray-400 hover:text-gray-600 transition-colors shrink-0"><ArrowLeft className="h-4 w-4" /></Link>
        <span className="w-[7px] h-[7px] rounded-full shrink-0" style={{ background: monitor.color }} />
        <span className="text-[14px] font-semibold text-gray-900 truncate min-w-0">{monitor.title}</span>
        <span className="text-[12px] text-gray-400 truncate min-w-0 hidden sm:inline">{monitor.description}</span>
        <div className="ml-auto shrink-0"><TimePills value={timeRange} onChange={setTimeRange} /></div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 px-6 py-3">
        <StatCard label="Polls Tracked" value={polls.length} />
        <StatCard label="Total Voices" value={totalVoices.toLocaleString()} />
        <StatCard label="Avg Sentiment" value={avgSentiment} />
        <StatCard label="Platforms" value={monitor.platforms.join(', ')} />
      </div>

      <div className="flex flex-1 min-h-0">
        <div className="flex-1 min-w-0 overflow-y-auto px-6 py-4 space-y-5">
          <div><SectionHeader label="Tracked Polls" />
          <div className="rounded-[12px] border border-gray-100 overflow-hidden"><table className="w-full table-fixed">
            <thead><tr className="text-[10px] font-semibold text-gray-400 uppercase tracking-[0.06em] border-b border-gray-100">
              <th className="py-2 px-4 text-left">Poll</th><th className="py-2 px-2 w-[56px]">Cat</th><th className="py-2 px-2 w-[100px]">Sentiment</th>
              <th className="py-2 px-2 text-right w-[56px]">Voices</th><th className="py-2 px-2 text-center w-[56px]">Vel</th><th className="py-2 px-2 text-center w-[48px]">Δ</th><th className="py-2 px-2 w-[56px]" />
            </tr></thead>
            <tbody>{polls.map((p) => (
              <tr key={p.id} className="border-b border-gray-50 last:border-0 hover:bg-gray-50/50 transition-colors">
                <td className="py-2.5 px-4"><div className="text-[13px] font-medium text-gray-900 truncate">{p.question}</div></td>
                <td className="py-2.5 px-2"><CategoryPill cat={p.category} /></td>
                <td className="py-2.5 px-2"><SentimentBar value={p.sentiment} /></td>
                <td className="py-2.5 px-2 text-right text-[12px] text-gray-400 tabular-nums">{p.voices.toLocaleString()}</td>
                <td className="py-2.5 px-2 text-center"><VelocityBadge value={p.velocity} /></td>
                <td className="py-2.5 px-2 text-center"><DeltaBadge value={p.delta24h} /></td>
                <td className="py-2.5 px-2"><Sparkline data={p.spark} /></td>
              </tr>
            ))}</tbody>
          </table></div></div>
        </div>

        <div className="w-[340px] flex-shrink-0 border-l border-gray-100 flex flex-col">
          <div className="sticky top-0 px-5 py-3 bg-white/80 backdrop-blur-sm border-b border-gray-100 z-10">
            <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-[0.08em]">Recent Voices ({voices.length})</span>
          </div>
          <div className="flex-1 overflow-y-auto px-5">
            {voices.length === 0 ? <p className="text-[13px] text-gray-400 py-6 text-center">No voices yet.</p> :
            voices.map((v) => (
              <VoiceCard key={v.id} voice={{ platform: v.platform, source: v.author, time: timeAgo(v.time), text: v.text, stance: v.stance, topic: v.pollTopic }}
                onClick={() => setVoiceSheet({
                  id: String(v.id), platform: v.platform, source: v.author, author: v.author,
                  time: timeAgo(v.time), fullText: v.text, stance: v.stance, sentiment: 50,
                  topic: v.pollTopic, keywords: [], replies: Math.floor(v.engagement * 0.15),
                  upvotes: v.engagement, originalUrl: v.url ?? undefined,
                })} />
            ))}
          </div>
        </div>
      </div>

      <VoiceDetailSheet voice={voiceSheet} open={!!voiceSheet} onOpenChange={(o) => { if (!o) setVoiceSheet(null) }} />
    </div>
  )
}

function StatCard({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-[12px] border border-gray-100 px-4 py-3 min-w-0">
      <div className="text-[10px] font-semibold text-gray-400 uppercase tracking-[0.06em]">{label}</div>
      <div className="text-[18px] font-semibold text-gray-900 mt-0.5 truncate">{value}</div>
    </div>
  )
}
