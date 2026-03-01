'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Bell, Calendar, BarChart3, Save } from 'lucide-react'
import { AreaChart } from '@tremor/react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

// ---------------------------------------------------------------------------
// Mock helpers
// ---------------------------------------------------------------------------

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
  'mon-1': {
    id: 'mon-1',
    title: "Public confidence in Lebanon's digital transformation",
    status: 'active',
    createdAt: '2026-01-15',
    pollsTracked: 3,
  },
  'mon-2': {
    id: 'mon-2',
    title: 'Sentiment toward MITAI initiatives',
    status: 'active',
    createdAt: '2026-02-01',
    pollsTracked: 5,
  },
  'mon-3': {
    id: 'mon-3',
    title: 'Trust in Lebanese public institutions',
    status: 'active',
    createdAt: '2025-12-20',
    pollsTracked: 4,
  },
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

function velocityBadge(v: TrackedPoll['velocity']) {
  switch (v) {
    case 'high':
      return <Badge variant="outline" className="text-amber-400 border-amber-400/40 bg-amber-400/10 text-[10px]">High</Badge>
    case 'medium':
      return <Badge variant="secondary" className="text-[10px]">Med</Badge>
    default:
      return <Badge variant="outline" className="text-zinc-500 text-[10px]">Low</Badge>
  }
}

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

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
    <div className="space-y-6">
      {/* Back link + header */}
      <div>
        <Link
          href="/dashboard/monitors"
          className="inline-flex items-center gap-1 text-xs text-zinc-500 hover:text-zinc-300 transition-colors mb-3"
        >
          <ArrowLeft className="size-3" /> Back to Monitors
        </Link>

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-semibold tracking-tight text-zinc-100">
                {monitor.title}
              </h1>
              <Badge
                variant={monitor.status === 'active' ? 'default' : 'secondary'}
                className="text-[10px]"
              >
                {monitor.status}
              </Badge>
            </div>
            <div className="flex items-center gap-3 text-xs text-zinc-500">
              <span className="inline-flex items-center gap-1">
                <Calendar className="size-3" /> Created {monitor.createdAt}
              </span>
              <span className="inline-flex items-center gap-1">
                <BarChart3 className="size-3" /> {monitor.pollsTracked} polls tracked
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Time range tabs */}
      <Tabs value={range} onValueChange={(v) => setRange(v as typeof range)}>
        <TabsList>
          <TabsTrigger value="7d">7d</TabsTrigger>
          <TabsTrigger value="30d">30d</TabsTrigger>
          <TabsTrigger value="90d">90d</TabsTrigger>
        </TabsList>
      </Tabs>

      {/* Sentiment area chart */}
      <Card className="bg-zinc-900/60 border-zinc-800/60">
        <CardHeader>
          <CardTitle className="text-sm font-medium text-zinc-300">
            Sentiment Over Time
          </CardTitle>
        </CardHeader>
        <CardContent>
          <AreaChart
            className="h-72"
            data={trendData}
            index="date"
            categories={['Supportive', 'Critical', 'Neutral']}
            colors={['emerald', 'red', 'zinc']}
            valueFormatter={(v: number) => `${v}%`}
            showLegend
            showGridLines={false}
            curveType="monotone"
          />
        </CardContent>
      </Card>

      {/* Tracked polls table */}
      <Card className="bg-zinc-900/60 border-zinc-800/60">
        <CardHeader>
          <CardTitle className="text-sm font-medium text-zinc-300">Tracked Polls</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Poll</TableHead>
                <TableHead className="text-right">Sentiment</TableHead>
                <TableHead className="text-right">Voices</TableHead>
                <TableHead className="text-right">24h Change</TableHead>
                <TableHead className="text-right">Velocity</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {polls.map((p) => (
                <TableRow key={p.name}>
                  <TableCell className="font-medium text-zinc-200 max-w-[240px] truncate">
                    {p.name}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{p.sentiment}</TableCell>
                  <TableCell className="text-right tabular-nums">
                    {p.voices.toLocaleString()}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    <span
                      className={
                        p.change24h > 0
                          ? 'text-emerald-400'
                          : p.change24h < 0
                            ? 'text-red-400'
                            : 'text-zinc-500'
                      }
                    >
                      {p.change24h > 0 ? '+' : ''}
                      {p.change24h.toFixed(1)}%
                    </span>
                  </TableCell>
                  <TableCell className="text-right">{velocityBadge(p.velocity)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Alert configuration */}
      <Card className="bg-zinc-900/60 border-zinc-800/60">
        <CardHeader>
          <CardTitle className="text-sm font-medium text-zinc-300 inline-flex items-center gap-1.5">
            <Bell className="size-4" /> Alert Configuration
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="threshold">Sentiment Threshold</Label>
              <Input
                id="threshold"
                type="number"
                defaultValue={40}
                min={0}
                max={100}
                placeholder="e.g. 40"
              />
              <p className="text-[11px] text-zinc-500">
                Alert when sentiment drops below this value.
              </p>
            </div>

            <div className="space-y-2">
              <Label>Channel</Label>
              <Select value={alertChannel} onValueChange={setAlertChannel}>
                <SelectTrigger>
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
              <Button className="w-full sm:w-auto">
                <Save className="size-4 mr-1.5" />
                Save Config
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
