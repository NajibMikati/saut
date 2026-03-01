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

interface MonitorDetail {
  id: string; title: string; status: 'active' | 'paused'; createdAt: string; pollsTracked: number; color: string
}

const MONITORS_MAP: Record<string, MonitorDetail> = {
  'mon-1': { id: 'mon-1', title: "Public confidence in Lebanon's digital transformation", status: 'active', createdAt: '2026-01-15', pollsTracked: 3, color: '#22c55e' },
  'mon-2': { id: 'mon-2', title: 'Sentiment toward MITAI initiatives', status: 'active', createdAt: '2026-02-01', pollsTracked: 5, color: '#f59e0b' },
  'mon-3': { id: 'mon-3', title: 'Trust in Lebanese public institutions', status: 'active', createdAt: '2025-12-20', pollsTracked: 4, color: '#ef4444' },
  'mon-4': { id: 'mon-4', title: 'Infrastructure spending priorities', status: 'active', createdAt: '2026-01-10', pollsTracked: 3, color: '#3b82f6' },
  'mon-5': { id: 'mon-5', title: 'Economic recovery and outlook', status: 'active', createdAt: '2026-02-05', pollsTracked: 4, color: '#f59e0b' },
}

interface TrackedPoll { name: string; sentiment: number; voices: number; change24h: number; velocity: number; spark: number[] }

const TRACKED_POLLS: Record<string, TrackedPoll[]> = {
  'mon-1': [
    { name: 'Digital ID rollout approval', sentiment: 68, voices: 312, change24h: 2.1, velocity: 1.0, spark: rng(68, 10) },
    { name: 'E-government portal satisfaction', sentiment: 61, voices: 289, change24h: -0.4, velocity: 1.3, spark: rng(61, 10) },
    { name: 'Cybersecurity readiness perception', sentiment: 55, voices: 246, change24h: 4.7, velocity: 0.9, spark: rng(55, 10) },
  ],
  'mon-2': [
    { name: 'MITAI funding transparency', sentiment: 52, voices: 401, change24h: -3.2, velocity: 1.8, spark: rng(52, 10) },
    { name: 'AI regulation awareness', sentiment: 64, voices: 298, change24h: 1.8, velocity: 1.0, spark: rng(64, 10) },
    { name: 'Tech education investment', sentiment: 71, voices: 187, change24h: 0.3, velocity: 0.8, spark: rng(71, 10) },
    { name: 'Innovation hub impact', sentiment: 49, voices: 156, change24h: -5.1, velocity: 2.6, spark: rng(49, 10) },
    { name: 'Digital skills gap concern', sentiment: 44, voices: 161, change24h: -2.0, velocity: 1.5, spark: rng(44, 10) },
  ],
  'mon-3': [
    { name: 'Parliament approval rating', sentiment: 31, voices: 892, change24h: -4.6, velocity: 3.1, spark: rng(31, 10) },
    { name: 'Judiciary independence trust', sentiment: 38, voices: 612, change24h: -1.2, velocity: 1.5, spark: rng(38, 10) },
    { name: 'Municipal services satisfaction', sentiment: 52, voices: 498, change24h: 0.8, velocity: 1.0, spark: rng(52, 10) },
    { name: 'Anti-corruption progress', sentiment: 29, voices: 339, change24h: -8.3, velocity: 3.4, spark: rng(29, 10) },
  ],
}

const MONITOR_VOICES: Record<string, Voice[]> = {
  'mon-1': [
    { platform: 'Reddit', source: 'u/cedar_dev', time: '2h ago', text: "The digital transformation strategy finally addresses the infrastructure gap we've been complaining about.", stance: 'Supportive', topic: 'Digital Transform.' },
    { platform: 'X', source: '@infra_lb', time: '5h ago', text: 'New fiber backbone connecting Beirut-Tripoli corridor 78% complete.', stance: 'Supportive', topic: 'Infrastructure' },
    { platform: 'News', source: 'The Daily Star', time: '8h ago', text: 'E-government portal sees 340% increase in adoption following UX overhaul.', stance: 'Neutral', topic: 'E-Government' },
  ],
  'mon-2': [
    { platform: 'X', source: '@bey_tech', time: '4h ago', text: 'MITAI accelerator batch 3 just dropped impressive numbers. 12 startups, $4M raised.', stance: 'Supportive', topic: 'MITAI' },
    { platform: 'Reddit', source: 'u/skeptic_lb', time: '6h ago', text: "Where's the transparency report on MITAI spending? We were promised quarterly updates.", stance: 'Critical', topic: 'Transparency' },
    { platform: 'News', source: "L'Orient Today", time: '12h ago', text: "MITAI announces expanded partnership with Sofrecom for Phase 2 of digital infrastructure plan.", stance: 'Neutral', topic: 'Partnership' },
  ],
  'mon-3': [
    { platform: 'Reddit', source: 'u/reform_now_lb', time: '1h ago', text: "Every government since 2019 has promised digital reform. We've seen zero results.", stance: 'Critical', topic: 'Public Trust' },
    { platform: 'X', source: '@diaspora_lb', time: '3h ago', text: 'We want to believe in reform, but every time we send money home, it disappears into the same system.', stance: 'Critical', topic: 'Diaspora Trust' },
    { platform: 'Forums', source: 'anon_policy', time: '7h ago', text: "The question isn't whether Lebanon needs reform—it's whether the current political class will let it succeed.", stance: 'Divided', topic: 'Political Will' },
  ],
}

const VOICE_DETAILS: Record<string, VoiceDetail> = {
  'u/cedar_dev': {
    id: 'mvd-1', platform: 'Reddit', source: 'r/lebanon', author: 'u/cedar_dev', time: '2h ago',
    fullText: "The digital transformation strategy finally addresses the infrastructure gap we've been complaining about for years. The fiber backbone project connecting Beirut to Tripoli is 78% complete, and the new data centers in Zahle are already operational.",
    stance: 'Supportive', sentiment: 72, topic: 'Digital Transform.',
    keywords: ['infrastructure', 'fiber', 'data centers'],
    threadTitle: 'MITAI Digital Infrastructure Update Thread',
    replies: 47, upvotes: 312, engagementRank: 'Top 5% for this topic',
    linkedPolls: [{ id: 'mp-001', question: "Is MITAI effective at driving Lebanon's digital transformation?" }],
    originalUrl: 'https://reddit.com/r/lebanon',
  },
  'u/reform_now_lb': {
    id: 'mvd-2', platform: 'Reddit', source: 'r/lebanon', author: 'u/reform_now_lb', time: '1h ago',
    fullText: "Every government since 2019 has promised digital reform. We've seen zero results. Why would MITAI be different? The same people are running the show, just with newer PowerPoint slides. Show us audited results, not press conferences.",
    stance: 'Critical', sentiment: 18, topic: 'Public Trust',
    keywords: ['reform', 'trust', 'accountability'],
    threadTitle: 'Another empty promise from the government',
    replies: 89, upvotes: 634, engagementRank: 'Top 3% for this topic',
    linkedPolls: [{ id: 'mp-003', question: 'Do you trust Lebanese public institutions in 2026?' }],
    originalUrl: 'https://reddit.com/r/lebanon',
  },
}

const RANGES = ['7d', '30d', '90d'] as const
const RANGE_DAYS: Record<string, number> = { '7d': 7, '30d': 30, '90d': 90 }

interface PageProps { params: Promise<{ id: string }> }

export default function MonitorDetailPage({ params }: PageProps) {
  const { id } = React.use(params)
  const [range, setRange] = useState<string>('30d')
  const [alertChannel, setAlertChannel] = useState('email')
  const [voiceSheet, setVoiceSheet] = useState<VoiceDetail | null>(null)

  const monitor = MONITORS_MAP[id] ?? { id, title: 'Unknown Monitor', status: 'active' as const, createdAt: '—', pollsTracked: 0, color: '#94a3b8' }
  const polls = TRACKED_POLLS[id] ?? []
  const voices = MONITOR_VOICES[id] ?? MONITOR_VOICES['mon-1']!
  const days = RANGE_DAYS[range] ?? 30
  const labels = genLabels(days)

  const totalVoices = polls.reduce((s, p) => s + p.voices, 0)
  const avgSentiment = polls.length > 0 ? Math.round(polls.reduce((s, p) => s + p.sentiment, 0) / polls.length) : 0
  const activeAlerts = polls.filter((p) => p.velocity >= 2.5).length

  const chartLines = polls.length > 0
    ? polls.slice(0, 4).map((p) => ({
        data: rng(p.sentiment, days),
        color: ['#22c55e', '#3b82f6', '#f59e0b', '#ef4444'][polls.indexOf(p) % 4]!,
        label: p.name.length > 25 ? p.name.slice(0, 25) + '…' : p.name,
      }))
    : [
        { data: rng(55, days), color: '#22c55e', label: 'Supportive' },
        { data: rng(25, days), color: '#ef4444', label: 'Critical' },
      ]

  function openVoice(v: Voice) {
    const detail = VOICE_DETAILS[v.source]
    if (detail) setVoiceSheet(detail)
  }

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
        { label: 'Polls', value: monitor.pollsTracked },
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

        {/* Recent voices */}
        <div className="rounded-[12px] border border-gray-100 p-4">
          <SectionHeader label="Recent Voices" />
          <div className="space-y-0">
            {voices.map((v, i) => (
              <VoiceCard key={i} voice={v} onClick={() => openVoice(v)} />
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
