'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Bell, Calendar, BarChart3, Save } from 'lucide-react'
import { AreaChart } from '@tremor/react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

function generateTrendData(days: number) {
  const now = new Date()
  return Array.from({ length: days }, (_, i) => {
    const d = new Date(now)
    d.setDate(d.getDate() - (days - 1 - i))
    return {
      date: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      Supportive: Math.round(40 + Math.random() * 25),
      Critical: Math.round(15 + Math.random() * 20),
      Neutral: Math.round(20 + Math.random() * 15),
    }
  })
}

const TREND_DATA: Record<string, ReturnType<typeof generateTrendData>> = {
  '7d': generateTrendData(7),
  '30d': generateTrendData(30),
  '90d': generateTrendData(90),
}

interface MonitorDetail {
  id: string
  title: string
  status: 'active' | 'paused'
  createdAt: string
  pollsTracked: number
}

const MONITORS_MAP: Record<string, MonitorDetail> = {
  'mon-1': { id: 'mon-1', title: "Public confidence in Lebanon's digital transformation", status: 'active', createdAt: '2026-01-15', pollsTracked: 3 },
  'mon-2': { id: 'mon-2', title: 'Sentiment toward MITAI initiatives', status: 'active', createdAt: '2026-02-01', pollsTracked: 5 },
  'mon-3': { id: 'mon-3', title: 'Trust in Lebanese public institutions', status: 'active', createdAt: '2025-12-20', pollsTracked: 4 },
}

interface TrackedPoll {
  name: string
  sentiment: number
  voices: number
  change24h: number
  velocity: 'low' | 'medium' | 'high'
}

const TRACKED_POLLS: Record<string, TrackedPoll[]> = {
  'mon-1': [
    { name: 'Digital ID rollout approval', sentiment: 68, voices: 312, change24h: 2.1, velocity: 'low' },
    { name: 'E-government portal satisfaction', sentiment: 61, voices: 289, change24h: -0.4, velocity: 'medium' },
    { name: 'Cybersecurity readiness perception', sentiment: 55, voices: 246, change24h: 4.7, velocity: 'low' },
  ],
  'mon-2': [
    { name: 'MITAI funding transparency', sentiment: 52, voices: 401, change24h: -3.2, velocity: 'medium' },
    { name: 'AI regulation awareness', sentiment: 64, voices: 298, change24h: 1.8, velocity: 'low' },
    { name: 'Tech education investment', sentiment: 71, voices: 187, change24h: 0.3, velocity: 'low' },
    { name: 'Innovation hub impact', sentiment: 49, voices: 156, change24h: -5.1, velocity: 'high' },
    { name: 'Digital skills gap concern', sentiment: 44, voices: 161, change24h: -2.0, velocity: 'medium' },
  ],
  'mon-3': [
    { name: 'Parliament approval rating', sentiment: 31, voices: 892, change24h: -4.6, velocity: 'high' },
    { name: 'Judiciary independence trust', sentiment: 38, voices: 612, change24h: -1.2, velocity: 'medium' },
    { name: 'Municipal services satisfaction', sentiment: 52, voices: 498, change24h: 0.8, velocity: 'low' },
    { name: 'Anti-corruption progress', sentiment: 29, voices: 339, change24h: -8.3, velocity: 'high' },
  ],
}

const VELOCITY_STYLES: Record<string, string> = {
  high: 'text-amber-600 bg-amber-50 border-amber-200',
  medium: 'text-[#6b7280] bg-[#f3f4f6] border-[#e5e7eb]',
  low: 'text-[#9ca3af] bg-white border-[#e5e7eb]',
}

interface PageProps {
  params: Promise<{ id: string }>
}

export default function MonitorDetailPage({ params }: PageProps) {
  const { id } = React.use(params)
  const [range, setRange] = useState<'7d' | '30d' | '90d'>('7d')
  const [alertChannel, setAlertChannel] = useState('email')

  const monitor = MONITORS_MAP[id] ?? {
    id,
    title: 'Unknown Monitor',
    status: 'active' as const,
    createdAt: '—',
    pollsTracked: 0,
  }

  const polls = TRACKED_POLLS[id] ?? []
  const trendData = TREND_DATA[range] ?? []

  return (
    <div className="px-6 py-5 space-y-5">
      {/* Back + header */}
      <div>
        <Link
          href="/dashboard/monitors"
          className="inline-flex items-center gap-1 text-[11px] text-[#9ca3af] hover:text-[#6b7280] transition-colors mb-2"
        >
          <ArrowLeft className="size-3" /> Back to Monitors
        </Link>

        <div className="flex items-center gap-2.5">
          <h1 className="text-sm font-semibold text-[#111827]">{monitor.title}</h1>
          <Badge
            variant={monitor.status === 'active' ? 'default' : 'secondary'}
            className="rounded-full text-[10px]"
          >
            {monitor.status}
          </Badge>
        </div>
        <div className="flex items-center gap-3 mt-1 text-[11px] text-[#9ca3af]">
          <span className="inline-flex items-center gap-1">
            <Calendar className="size-3" /> {monitor.createdAt}
          </span>
          <span className="inline-flex items-center gap-1">
            <BarChart3 className="size-3" /> {monitor.pollsTracked} polls
          </span>
        </div>
      </div>

      {/* Time range */}
      <Tabs value={range} onValueChange={(v) => setRange(v as typeof range)}>
        <TabsList className="rounded-lg">
          <TabsTrigger value="7d" className="text-[13px] rounded-lg">7d</TabsTrigger>
          <TabsTrigger value="30d" className="text-[13px] rounded-lg">30d</TabsTrigger>
          <TabsTrigger value="90d" className="text-[13px] rounded-lg">90d</TabsTrigger>
        </TabsList>
      </Tabs>

      {/* Chart */}
      <div className="rounded-xl border border-[#e5e7eb] bg-white p-4">
        <div className="text-[11px] font-medium uppercase tracking-wider text-[#9ca3af] mb-3">Sentiment Over Time</div>
        <AreaChart
          className="h-56"
          data={trendData}
          index="date"
          categories={['Supportive', 'Critical', 'Neutral']}
          colors={['emerald', 'red', 'gray']}
          valueFormatter={(v: number) => `${v}%`}
          showLegend
          showGridLines={false}
          curveType="monotone"
        />
      </div>

      {/* Tracked polls */}
      <div className="rounded-xl border border-[#e5e7eb] bg-white overflow-hidden">
        <div className="px-4 py-2.5 border-b border-[#e5e7eb]">
          <span className="text-[11px] font-medium uppercase tracking-wider text-[#9ca3af]">Tracked Polls</span>
        </div>
        <table className="w-full">
          <thead>
            <tr className="border-b border-[#e5e7eb] text-[11px] font-medium uppercase tracking-wider text-[#9ca3af]">
              <th className="py-2 px-4 text-left">Poll</th>
              <th className="py-2 px-3 text-right">Sentiment</th>
              <th className="py-2 px-3 text-right">Voices</th>
              <th className="py-2 px-3 text-right">24h Δ</th>
              <th className="py-2 px-3 text-right">Velocity</th>
            </tr>
          </thead>
          <tbody>
            {polls.map((p) => (
              <tr key={p.name} className="border-b border-[#e5e7eb] last:border-0 hover:bg-[#f9fafb] transition-colors">
                <td className="py-2 px-4 text-[13px] font-medium text-[#111827] max-w-[300px] truncate">{p.name}</td>
                <td className="py-2 px-3 text-right text-[13px] tabular-nums text-[#111827]">{p.sentiment}</td>
                <td className="py-2 px-3 text-right text-[13px] tabular-nums text-[#6b7280]">{p.voices.toLocaleString()}</td>
                <td className="py-2 px-3 text-right text-[13px] tabular-nums">
                  <span className={p.change24h > 0 ? 'text-emerald-600' : p.change24h < 0 ? 'text-red-600' : 'text-[#9ca3af]'}>
                    {p.change24h > 0 ? '+' : ''}{p.change24h.toFixed(1)}%
                  </span>
                </td>
                <td className="py-2 px-3 text-right">
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium border ${VELOCITY_STYLES[p.velocity]}`}>
                    {p.velocity}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Alert config */}
      <div className="rounded-xl border border-[#e5e7eb] bg-white p-4">
        <div className="text-[11px] font-medium uppercase tracking-wider text-[#9ca3af] mb-3 flex items-center gap-1.5">
          <Bell className="size-3.5" /> Alert Configuration
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <Label htmlFor="threshold" className="text-[13px]">Sentiment Threshold</Label>
            <Input id="threshold" type="number" defaultValue={40} min={0} max={100} className="rounded-lg text-[13px]" />
            <p className="text-[11px] text-[#9ca3af]">Alert when sentiment drops below this value.</p>
          </div>
          <div className="space-y-1.5">
            <Label className="text-[13px]">Channel</Label>
            <Select value={alertChannel} onValueChange={setAlertChannel}>
              <SelectTrigger className="rounded-lg text-[13px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="email">Email</SelectItem>
                <SelectItem value="webhook">Webhook</SelectItem>
                <SelectItem value="both">Both</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-end">
            <Button className="rounded-lg text-[13px]">
              <Save className="size-3.5 mr-1" />
              Save Config
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
