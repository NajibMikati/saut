'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Bell, Calendar, BarChart3, Save } from 'lucide-react'
import {
  SentimentBar,
  DeltaBadge,
  VelocityBadge,
  Sparkline,
  AreaChartSVG,
  VoiceCard,
  PageHeader,
  SectionHeader,
  StatsBar,
} from '@/components/dashboard/ui'
import { Button } from '@/components/ui/button'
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
  id: string; title: string; status: 'active' | 'paused'; createdAt: string; pollsTracked: number
}

const MONITORS_MAP: Record<string, MonitorDetail> = {
  'mon-1': { id: 'mon-1', title: "Public confidence in Lebanon's digital transformation", status: 'active', createdAt: '2026-01-15', pollsTracked: 3 },
  'mon-2': { id: 'mon-2', title: 'Sentiment toward MITAI initiatives', status: 'active', createdAt: '2026-02-01', pollsTracked: 5 },
  'mon-3': { id: 'mon-3', title: 'Trust in Lebanese public institutions', status: 'active', createdAt: '2025-12-20', pollsTracked: 4 },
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

const RANGES = ['7d', '30d', '90d'] as const
const RANGE_DAYS: Record<string, number> = { '7d': 7, '30d': 30, '90d': 90 }

interface PageProps { params: Promise<{ id: string }> }

export default function MonitorDetailPage({ params }: PageProps) {
  const { id } = React.use(params)
  const [range, setRange] = useState<string>('30d')
  const [alertChannel, setAlertChannel] = useState('email')

  const monitor = MONITORS_MAP[id] ?? { id, title: 'Unknown Monitor', status: 'active' as const, createdAt: '—', pollsTracked: 0 }
  const polls = TRACKED_POLLS[id] ?? []
  const days = RANGE_DAYS[range] ?? 30
  const labels = genLabels(days)

  const chartLines = [
    { data: rng(55, days), color: '#22c55e', label: 'Supportive' },
    { data: rng(25, days), color: '#ef4444', label: 'Critical' },
    { data: rng(20, days), color: '#94a3b8', label: 'Neutral' },
  ]

  return (
    <div className="flex flex-col h-full">
      <PageHeader title={monitor.title}>
        <div className="flex items-center gap-2">
          <Link href="/dashboard/monitors" className="text-[12px] text-gray-400 hover:text-gray-600 transition-colors flex items-center gap-1">
            <ArrowLeft size={13} /> Monitors
          </Link>
          <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${monitor.status === 'active' ? 'bg-emerald-50 text-emerald-600' : 'bg-gray-100 text-gray-500'}`}>
            {monitor.status}
          </span>
        </div>
      </PageHeader>

      <StatsBar items={[
        { label: 'Polls', value: monitor.pollsTracked },
        { label: 'Created', value: monitor.createdAt },
        { label: 'Voices', value: polls.reduce((s, p) => s + p.voices, 0).toLocaleString() },
      ]} />

      <div className="flex-1 overflow-y-auto px-6 py-4 space-y-5">
        {/* Range pills */}
        <div className="flex items-center gap-1">
          {RANGES.map((r) => (
            <button
              key={r}
              className={`px-3 py-1 rounded-full text-[11px] font-medium transition-colors ${range === r ? 'bg-gray-900 text-white' : 'text-gray-400 hover:text-gray-600'}`}
              onClick={() => setRange(r)}
            >
              {r}
            </button>
          ))}
        </div>

        {/* Chart */}
        <div className="rounded-[12px] border border-gray-100 p-4">
          <SectionHeader label="Sentiment Over Time" />
          <AreaChartSVG lines={chartLines} labels={labels} height={220} />
        </div>

        {/* Tracked polls */}
        <div className="rounded-[12px] border border-gray-100 overflow-hidden">
          <div className="px-4 py-2.5 border-b border-gray-100">
            <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-[0.08em]">Tracked Polls</span>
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
    </div>
  )
}
