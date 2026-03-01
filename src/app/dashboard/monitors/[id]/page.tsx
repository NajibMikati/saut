'use client'

import React, { useState, useMemo } from 'react'
import Link from 'next/link'
import { ArrowLeft, Plus, Save } from 'lucide-react'
import {
  SentimentBar,
  DeltaBadge,
  VelocityBadge,
  Sparkline,
  AreaChartSVG,
  VoiceCard,
  VoiceDetailSheet,
  PageHeader,
  SectionHeader,
  StatsBar,
  TimePills,
  type VoiceDetail,
} from '@/components/dashboard/ui'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useMonitorDetail, type OverviewVoice } from '@/hooks/useDashboard'

function rng(base: number, n: number): number[] {
  const a: number[] = []; let v = base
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

function enrichVoice(v: OverviewVoice): VoiceDetail {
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
    originalUrl: v.url ?? undefined,
  }
}

const RANGE_DAYS: Record<string, number> = { '7d': 7, '30d': 30, '90d': 90 }

interface PageProps { params: Promise<{ id: string }> }

function LoadingSkeleton() {
  return (
    <div className="animate-pulse flex flex-col h-full">
      <div className="h-14 border-b border-gray-100 px-6 flex items-center">
        <div className="h-5 w-48 bg-gray-100 rounded-lg" />
      </div>
      <div className="flex gap-4 px-6 py-3 border-b border-gray-100">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="flex-1 h-10 bg-gray-50 rounded-lg" />
        ))}
      </div>
      <div className="flex-1 px-6 py-4 space-y-5">
        <div className="h-[220px] bg-gray-50 rounded-[12px]" />
        <div className="h-40 bg-gray-50 rounded-[12px]" />
      </div>
    </div>
  )
}

export default function MonitorDetailPage({ params }: PageProps) {
  const { id } = React.use(params)
  const [range, setRange] = useState<string>('30d')
  const [alertChannel, setAlertChannel] = useState('email')
  const [voiceSheet, setVoiceSheet] = useState<VoiceDetail | null>(null)

  const { data, isLoading } = useMonitorDetail(id, range)

  const days = RANGE_DAYS[range] ?? 30
  const labels = useMemo(() => genLabels(days), [days])

  if (isLoading || !data) return <LoadingSkeleton />

  const { monitor, polls, voices } = data

  const totalVoices = polls.reduce((s, p) => s + p.voices, 0)
  const avgSentiment = polls.length > 0 ? Math.round(polls.reduce((s, p) => s + p.sentiment, 0) / polls.length) : 0

  const chartLines = polls.length > 0
    ? polls.slice(0, 4).map((p, i) => ({
        data: rng(p.sentiment, days),
        color: ['#22c55e', '#3b82f6', '#f59e0b', '#ef4444'][i % 4]!,
        label: p.question.length > 35 ? p.question.slice(0, 35) + '…' : p.question,
      }))
    : [
        { data: rng(55, days), color: '#22c55e', label: 'Supportive' },
        { data: rng(25, days), color: '#ef4444', label: 'Critical' },
      ]

  return (
    <div className="flex flex-col h-full">
      <PageHeader title={monitor.title}>
        <div className="flex items-center gap-2">
          <Link href="/dashboard/monitors" className="text-[12px] text-gray-400 hover:text-gray-600 transition-colors flex items-center gap-1">
            <ArrowLeft size={13} /> Monitors
          </Link>
          <span className="w-[8px] h-[8px] rounded-full flex-shrink-0" style={{ background: monitor.color }} />
          <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${monitor.is_active ? 'bg-emerald-50 text-emerald-600' : 'bg-gray-100 text-gray-500'}`}>
            {monitor.is_active ? 'active' : 'paused'}
          </span>
        </div>
      </PageHeader>

      <StatsBar items={[
        { label: 'Polls', value: polls.length },
        { label: 'Voices', value: totalVoices.toLocaleString() },
        { label: 'Avg Sentiment', value: avgSentiment },
      ]} />

      <div className="flex-1 overflow-y-auto px-6 py-4 space-y-5">
        <TimePills value={range} onChange={setRange} options={['7d', '30d', '90d']} />

        <div className="rounded-[12px] border border-gray-100 p-4">
          <SectionHeader label="Sentiment Over Time — All Polls" />
          <AreaChartSVG lines={chartLines} labels={labels} height={220} />
        </div>

        <div className="rounded-[12px] border border-gray-100 overflow-hidden">
          <div className="px-4 py-2.5 border-b border-gray-100 flex items-center justify-between">
            <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-[0.08em]">Tracked Polls</span>
            <button className="flex items-center gap-1 text-[11px] font-medium text-gray-500 hover:text-gray-700 transition-colors">
              <Plus size={12} /> Add Poll
            </button>
          </div>
          <table className="w-full">
            <thead>
              <tr className="text-[10px] font-semibold text-gray-400 uppercase tracking-[0.06em] border-b border-gray-100">
                <th className="py-2 px-4 text-left">Poll</th>
                <th className="py-2 px-2 w-[110px]">Sentiment</th>
                <th className="py-2 px-2 text-right w-20">Voices</th>
                <th className="py-2 px-2 text-center w-14">Δ 24h</th>
                <th className="py-2 px-2 w-[60px]" />
              </tr>
            </thead>
            <tbody>
              {polls.map((p) => (
                <tr key={p.id} className="border-b border-gray-50 last:border-0 hover:bg-gray-50/50 transition-colors">
                  <td className="py-2.5 px-4 text-[13px] font-medium text-gray-900 max-w-[300px] truncate">{p.question}</td>
                  <td className="py-2.5 px-2"><SentimentBar value={p.sentiment} /></td>
                  <td className="py-2.5 px-2 text-right text-[12px] text-gray-400 tabular-nums">{p.voices.toLocaleString()}</td>
                  <td className="py-2.5 px-2 text-center"><DeltaBadge value={p.delta_24h} /></td>
                  <td className="py-2.5 px-2"><Sparkline data={rng(p.sentiment, 10)} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="rounded-[12px] border border-gray-100 p-4">
          <SectionHeader label={`Recent Voices (${voices.length})`} />
          <div className="space-y-0">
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
                onClick={() => setVoiceSheet(enrichVoice(v))}
              />
            ))}
          </div>
        </div>

        <div className="rounded-[12px] border border-gray-100 p-4">
          <SectionHeader label="Alert Configuration" />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-2">
            <div className="space-y-1.5">
              <Label className="text-[13px]">Threshold</Label>
              <Input type="number" defaultValue={40} min={0} max={100} className="rounded-[10px] text-[13px]" />
              <p className="text-[11px] text-gray-400">Alert below this value</p>
            </div>
            <div className="space-y-1.5">
              <Label className="text-[13px]">Channel</Label>
              <Select value={alertChannel} onValueChange={setAlertChannel}>
                <SelectTrigger className="rounded-[10px] text-[13px]"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="email">Email</SelectItem>
                  <SelectItem value="webhook">Webhook</SelectItem>
                  <SelectItem value="both">Both</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-end">
              <button className="flex items-center gap-1.5 px-4 py-[7px] rounded-[10px] bg-gray-900 text-white text-[13px] font-medium hover:bg-gray-800 transition-colors">
                <Save size={14} /> Save
              </button>
            </div>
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
