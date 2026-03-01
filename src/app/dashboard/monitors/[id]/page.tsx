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
  'mon-2': { id: 'mon-2', title: 'Sentiment toward MITAI & Sofrecom partnership', status: 'active', createdAt: '2026-02-01', pollsTracked: 5, color: '#8b5cf6' },
  'mon-3': { id: 'mon-3', title: 'Trust in Lebanese public institutions', status: 'active', createdAt: '2025-12-20', pollsTracked: 4, color: '#ef4444' },
  'mon-4': { id: 'mon-4', title: 'Infrastructure & National Broadband Plan', status: 'active', createdAt: '2026-01-10', pollsTracked: 3, color: '#3b82f6' },
  'mon-5': { id: 'mon-5', title: 'Economic recovery & fiscal reform outlook', status: 'active', createdAt: '2026-02-05', pollsTracked: 4, color: '#f59e0b' },
}

interface TrackedPoll { name: string; sentiment: number; voices: number; change24h: number; velocity: number; spark: number[] }

const TRACKED_POLLS: Record<string, TrackedPoll[]> = {
  'mon-1': [
    { name: 'Should Lebanon adopt a national digital ID system?', sentiment: 71, voices: 189, change24h: 4, velocity: 1.2, spark: rng(71, 10) },
    { name: 'Should the government prioritize AI over fixing electricity?', sentiment: 51, voices: 567, change24h: -3, velocity: 1.8, spark: rng(51, 10) },
    { name: "Is Lebanon's National Broadband Plan achievable by 2028?", sentiment: 48, voices: 378, change24h: -2, velocity: 1.4, spark: rng(48, 10) },
  ],
  'mon-2': [
    { name: 'Is MITAI delivering on its digital transformation promise?', sentiment: 58, voices: 423, change24h: -7, velocity: 2.4, spark: rng(58, 10) },
    { name: 'Is the Sofrecom-MITAI partnership benefiting ordinary citizens?', sentiment: 63, voices: 312, change24h: 2, velocity: 1.5, spark: rng(63, 10) },
    { name: 'Is Code for Lebanon actually reducing brain drain?', sentiment: 55, voices: 234, change24h: 1, velocity: 1.1, spark: rng(55, 10) },
    { name: 'MITAI accelerator program effectiveness', sentiment: 71, voices: 187, change24h: 0.3, velocity: 0.8, spark: rng(71, 10) },
    { name: 'Gov tech hiring transparency', sentiment: 44, voices: 161, change24h: -2.0, velocity: 1.5, spark: rng(44, 10) },
  ],
  'mon-3': [
    { name: 'Do you trust Lebanese public institutions to protect your data?', sentiment: 44, voices: 892, change24h: -12, velocity: 3.1, spark: rng(44, 10) },
    { name: "Does the Lebanese diaspora trust the government's reform agenda?", sentiment: 39, voices: 1045, change24h: -5, velocity: 2.1, spark: rng(39, 10) },
    { name: 'Judiciary independence and accountability', sentiment: 38, voices: 612, change24h: -1.2, velocity: 1.5, spark: rng(38, 10) },
    { name: 'Anti-corruption enforcement progress', sentiment: 29, voices: 339, change24h: -8.3, velocity: 3.4, spark: rng(29, 10) },
  ],
}

const MONITOR_VOICES: Record<string, Voice[]> = {
  'mon-1': [
    { platform: 'Reddit', source: 'u/beirut_dev', time: '12m ago', text: "The digital ID project sounds promising but who trusts a government that couldn't secure voter data? We need an independent cybersecurity audit.", stance: 'Critical', topic: 'Digital Trust' },
    { platform: 'X', source: '@DrMayaKhoury', time: '2h ago', text: 'Code for Lebanon graduated 23 engineers, all employed locally at 3× public sector salary. Small but real proof.', stance: 'Supportive', topic: 'Tech Talent' },
    { platform: 'News', source: "L'Orient Today", time: '45m ago', text: "Only 12% of gov agencies meet MITAI's minimum IT staffing requirements per leaked internal assessment.", stance: 'Neutral', topic: 'Digital Infrastructure' },
  ],
  'mon-2': [
    { platform: 'X', source: '@TechLebanon', time: '28m ago', text: 'MITAI Accelerator Batch 3: 12 startups, $4.2M raised, 3 with international clients. Real output.', stance: 'Supportive', topic: 'MITAI' },
    { platform: 'Reddit', source: 'u/reform_skeptic', time: '1.5h ago', text: "Siniora's Paris III, Hariri's CEDRE, now MITAI. Same playbook: announce, fund, hire consultants, produce report, nothing changes.", stance: 'Critical', topic: 'Public Trust' },
    { platform: 'News', source: 'The Daily Star', time: '5h ago', text: "MITAI published its complete Q1 2026 spending report — first Lebanese gov body to do so voluntarily. Praised by Transparency International.", stance: 'Supportive', topic: 'Transparency' },
  ],
  'mon-3': [
    { platform: 'Reddit', source: 'u/reform_skeptic', time: '1.5h ago', text: "I've lived through every 'new era' since 2005. The playbook never changes. Wake me up when there's an actual audited result.", stance: 'Critical', topic: 'Public Trust' },
    { platform: 'X', source: '@LebDiaspora', time: '4h ago', text: "$7.2B in annual remittances, zero transparency. Show receipts, not PowerPoints.", stance: 'Critical', topic: 'Diaspora Trust' },
    { platform: 'Forums', source: 'PolicyAnalyst_ME', time: '3h ago', text: "The question isn't whether Lebanon needs reform — it's whether the sectarian system will let MITAI actually execute.", stance: 'Divided', topic: 'Political Will' },
  ],
}

const VOICE_DETAILS: Record<string, VoiceDetail> = {
  'u/beirut_dev': {
    id: 'mvd-1', platform: 'Reddit', source: 'r/lebanon', author: 'u/beirut_dev', time: '12m ago',
    fullText: "The digital ID project sounds promising in theory, but the same government that couldn't secure the voter registration database in 2024 now wants us to trust them with biometric data? We need an independent cybersecurity audit before a single citizen enrolls. Look at Estonia's X-Road — they had years of infrastructure before digital ID. We're skipping steps.",
    stance: 'Critical', sentiment: 31, topic: 'Digital Trust',
    keywords: ['cybersecurity', 'biometrics', 'digital ID'],
    threadTitle: 'MITAI Digital ID Rollout — Should We Be Worried?',
    replies: 47, upvotes: 847, engagementRank: 'Top 3% for this topic',
    linkedPolls: [
      { id: 'mp-002', question: 'Should Lebanon adopt a national digital ID system?' },
      { id: 'mp-003', question: 'Do you trust Lebanese public institutions to protect your data?' },
    ],
    originalUrl: 'https://reddit.com/r/lebanon/comments/1k8x2m/mitai_digital_id_rollout_should_we_be_worried',
  },
  'u/reform_skeptic': {
    id: 'mvd-2', platform: 'Reddit', source: 'r/lebanon', author: 'u/reform_skeptic', time: '1.5h ago',
    fullText: "I've lived through every 'new era' since 2005. Siniora's Paris III, Hariri's CEDRE, now MITAI's digital transformation. The playbook is always the same: announce, get international funding, hire French consultants, produce a report, nothing changes on the ground. Wake me up when there's an actual audited result that affects my daily life.",
    stance: 'Critical', sentiment: 18, topic: 'Public Trust',
    keywords: ['reform', 'accountability', 'execution'],
    threadTitle: 'Same promises, different acronym',
    replies: 89, upvotes: 634, engagementRank: 'Top 3% for this topic',
    linkedPolls: [{ id: 'mp-003', question: 'Do you trust Lebanese public institutions to protect your data?' }],
    originalUrl: 'https://reddit.com/r/lebanon/comments/1k7f4n/same_promises_different_acronym_mitai_edition',
  },
  '@TechLebanon': {
    id: 'mvd-3', platform: 'X', source: '@TechLebanon', author: 'TechLebanon', time: '28m ago',
    fullText: "MITAI Accelerator Batch 3 results are in: 12 Lebanese startups, $4.2M raised collectively, 3 with international clients already. This is what happens when you let engineers run tech programs instead of politicians. Real output, not press conferences.",
    stance: 'Supportive', sentiment: 81, topic: 'MITAI',
    keywords: ['accelerator', 'startups', 'investment'],
    replies: 89, upvotes: 1203, engagementRank: 'Top 1% for this topic',
    linkedPolls: [{ id: 'mp-001', question: "Is MITAI delivering on its digital transformation promise?" }],
    originalUrl: 'https://x.com/TechLebanon/status/1893456789012345678',
  },
  '@LebDiaspora': {
    id: 'mvd-4', platform: 'X', source: '@LebDiaspora', author: 'Lebanese Diaspora Network', time: '4h ago',
    fullText: "$7.2B in annual remittances from the diaspora. Zero transparency on how it's spent. The new 'diaspora engagement portal' is nice PR but until there's an independent audit of public spending, we're not investing in government programs. Show receipts, not PowerPoints.",
    stance: 'Critical', sentiment: 25, topic: 'Diaspora Trust',
    keywords: ['remittances', 'transparency', 'accountability'],
    replies: 312, upvotes: 2100, engagementRank: 'Top 1% for this topic',
    linkedPolls: [{ id: 'mp-007', question: "Does the Lebanese diaspora trust the government's reform agenda?" }],
    originalUrl: 'https://x.com/LebDiaspora/status/1892987654321098765',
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
