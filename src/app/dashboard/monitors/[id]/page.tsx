'use client'

import React, { useState } from 'react'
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
  getSentimentLabel,
  type Voice,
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
import { MOCK_VOICES as GLOBAL_VOICES, MOCK_POLLS, type MockVoice } from '@/lib/mock-enterprise-data'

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

interface MonitorDetail {
  id: string; title: string; status: 'active' | 'paused'; createdAt: string; color: string
}

const MONITORS_MAP: Record<string, MonitorDetail> = {
  'mon-1': { id: 'mon-1', title: 'Digital Government & E-Services', status: 'active', createdAt: '2026-01-15', color: '#22c55e' },
  'mon-2': { id: 'mon-2', title: 'MITAI Policy & Tech Partnerships', status: 'active', createdAt: '2026-02-01', color: '#8b5cf6' },
  'mon-3': { id: 'mon-3', title: 'Institutional Trust & Rule of Law', status: 'active', createdAt: '2025-12-20', color: '#ef4444' },
}

const MONITOR_POLL_IDS: Record<string, string[]> = {
  'mon-1': ['mp-001', 'mp-007'],
  'mon-2': ['mp-005'],
  'mon-3': ['mp-002', 'mp-006'],
}

const MONITOR_VOICE_TOPICS: Record<string, string[]> = {
  'mon-1': ['Biometric ID', 'Land Registry', 'MITAI Policy'],
  'mon-2': ['Telecom', 'MITAI Policy'],
  'mon-3': ['Institutional Trust', 'Judiciary'],
}

interface TrackedPoll { name: string; sentiment: number; voices: number; change24h: number; velocity: number; spark: number[] }

function getTrackedPolls(monitorId: string): TrackedPoll[] {
  const pollIds = MONITOR_POLL_IDS[monitorId] ?? []
  return MOCK_POLLS
    .filter((p) => pollIds.includes(p.id))
    .map((p) => ({
      name: p.question,
      sentiment: p.sentiment,
      voices: p.voices,
      change24h: p.delta_24h,
      velocity: p.velocity,
      spark: rng(p.sentiment, 10),
    }))
}

function getMonitorVoices(monitorId: string): MockVoice[] {
  const topics = MONITOR_VOICE_TOPICS[monitorId] ?? []
  return GLOBAL_VOICES.filter((v) => topics.some((t) => v.topic === t))
}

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

const RANGE_DAYS: Record<string, number> = { '7d': 7, '30d': 30, '90d': 90 }

interface PageProps { params: Promise<{ id: string }> }

export default function MonitorDetailPage({ params }: PageProps) {
  const { id } = React.use(params)
  const [range, setRange] = useState<string>('30d')
  const [alertChannel, setAlertChannel] = useState('email')
  const [voiceSheet, setVoiceSheet] = useState<VoiceDetail | null>(null)

  const monitor = MONITORS_MAP[id] ?? { id, title: 'Unknown Monitor', status: 'active' as const, createdAt: '—', color: '#94a3b8' }
  const polls = getTrackedPolls(id)
  const voices = getMonitorVoices(id)
  const days = RANGE_DAYS[range] ?? 30
  const labels = genLabels(days)

  const totalVoices = polls.reduce((s, p) => s + p.voices, 0)
  const avgSentiment = polls.length > 0 ? Math.round(polls.reduce((s, p) => s + p.sentiment, 0) / polls.length) : 0
  const activeAlerts = polls.filter((p) => p.velocity >= 2.5).length

  const chartLines = polls.length > 0
    ? polls.slice(0, 4).map((p) => ({
        data: rng(p.sentiment, days),
        color: ['#22c55e', '#3b82f6', '#f59e0b', '#ef4444'][polls.indexOf(p) % 4]!,
        label: p.name.length > 35 ? p.name.slice(0, 35) + '…' : p.name,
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
          <span
            className="w-[8px] h-[8px] rounded-full flex-shrink-0"
            style={{ background: monitor.color }}
          />
          <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${monitor.status === 'active' ? 'bg-emerald-50 text-emerald-600' : 'bg-gray-100 text-gray-500'}`}>
            {monitor.status}
          </span>
        </div>
      </PageHeader>

      <StatsBar items={[
        { label: 'Polls', value: polls.length },
        { label: 'Voices', value: totalVoices.toLocaleString() },
        { label: 'Avg Sentiment', value: avgSentiment },
        { label: 'Active Alerts', value: activeAlerts },
        { label: 'Created', value: monitor.createdAt },
      ]} />

      <div className="flex-1 overflow-y-auto px-6 py-4 space-y-5">
        <TimePills value={range} onChange={setRange} options={['7d', '30d', '90d']} />

        {/* Chart — one line per poll */}
        <div className="rounded-[12px] border border-gray-100 p-4">
          <SectionHeader label="Sentiment Over Time — All Polls" />
          <AreaChartSVG lines={chartLines} labels={labels} height={220} />
        </div>

        {/* Tracked polls */}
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
                <th className="py-2 px-2 text-center w-16">Vel</th>
                <th className="py-2 px-2 w-[60px]" />
              </tr>
            </thead>
            <tbody>
              {polls.map((p) => (
                <tr key={p.name} className="border-b border-gray-50 last:border-0 hover:bg-gray-50/50 transition-colors">
                  <td className="py-2.5 px-4 text-[13px] font-medium text-gray-900 max-w-[300px] truncate">{p.name}</td>
                  <td className="py-2.5 px-2"><SentimentBar value={p.sentiment} /></td>
                  <td className="py-2.5 px-2 text-right text-[12px] text-gray-400 tabular-nums">{p.voices.toLocaleString()}</td>
                  <td className="py-2.5 px-2 text-center"><DeltaBadge value={p.change24h} /></td>
                  <td className="py-2.5 px-2 text-center"><VelocityBadge value={p.velocity} /></td>
                  <td className="py-2.5 px-2"><Sparkline data={p.spark} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Recent voices — all from this monitor's topics */}
        <div className="rounded-[12px] border border-gray-100 p-4">
          <SectionHeader label={`Recent Voices (${voices.length})`} />
          <div className="space-y-0">
            {voices.map((v) => (
              <VoiceCard
                key={v.id}
                voice={{
                  platform: v.platform,
                  source: v.handle,
                  time: timeAgo(v.posted_at),
                  text: v.content,
                  stance: v.stance,
                  topic: v.topic,
                }}
                onClick={() => setVoiceSheet(enrichVoice(v))}
              />
            ))}
          </div>
        </div>

        {/* Alert config */}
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
