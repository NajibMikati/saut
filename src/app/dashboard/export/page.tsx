'use client'

import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { FileDown, Calendar, FileText } from 'lucide-react'

const POLLS = [
  { id: 'p1', title: 'Trust in Lebanese public institutions' },
  { id: 'p2', title: 'Sentiment toward MITAI initiatives' },
  { id: 'p3', title: 'Public opinion on electoral reform' },
  { id: 'p4', title: 'Infrastructure spending priorities' },
  { id: 'p5', title: 'Digital transformation readiness' },
  { id: 'p6', title: 'Diaspora engagement and trust' },
  { id: 'p7', title: 'Tech talent retention in Lebanon' },
  { id: 'p8', title: 'Economic recovery sentiment' },
] as const

interface ScheduledReport {
  id: string
  label: string
  detail: string
  enabled: boolean
}

const INITIAL_SCHEDULES: ScheduledReport[] = [
  { id: 's1', label: 'Weekly sentiment digest', detail: 'PDF, Mondays', enabled: true },
  { id: 's2', label: 'Daily data dump', detail: 'JSON, webhook', enabled: false },
]

export default function ExportPage(): React.ReactElement {
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [format, setFormat] = useState<string>('csv')
  const [schedules, setSchedules] = useState(INITIAL_SCHEDULES)

  function togglePoll(id: string): void {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  function toggleAll(): void {
    if (selected.size === POLLS.length) {
      setSelected(new Set())
    } else {
      setSelected(new Set(POLLS.map((p) => p.id)))
    }
  }

  function toggleSchedule(id: string): void {
    setSchedules((prev) =>
      prev.map((s) => (s.id === id ? { ...s, enabled: !s.enabled } : s))
    )
  }

  return (
    <div className="space-y-8 p-6">
      {/* Page header */}
      <div>
        <div className="flex items-center gap-3">
          <FileDown className="size-5 text-muted-foreground" />
          <h1 className="text-2xl font-semibold tracking-tight">Export Center</h1>
        </div>
        <p className="text-sm text-muted-foreground mt-1 ml-8">
          Download reports and configure scheduled exports.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Quick Export */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <FileDown className="size-4 text-muted-foreground" />
              Quick Export
            </CardTitle>
            <CardDescription>Select polls and choose a format to download.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label className="text-sm font-medium">Select Polls</Label>
                <button
                  type="button"
                  onClick={toggleAll}
                  className="text-xs text-muted-foreground hover:text-foreground transition-colors"
                >
                  {selected.size === POLLS.length ? 'Deselect all' : 'Select all'}
                </button>
              </div>
              <div className="space-y-2.5 rounded-lg border p-3">
                {POLLS.map((poll) => (
                  <label
                    key={poll.id}
                    className="flex items-center gap-3 cursor-pointer group"
                  >
                    <Checkbox
                      checked={selected.has(poll.id)}
                      onCheckedChange={() => togglePoll(poll.id)}
                    />
                    <span className="text-sm text-muted-foreground group-hover:text-foreground transition-colors leading-tight">
                      {poll.title}
                    </span>
                  </label>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <Label className="text-sm font-medium">Format</Label>
              <Select value={format} onValueChange={setFormat}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="csv">CSV</SelectItem>
                  <SelectItem value="json">JSON</SelectItem>
                  <SelectItem value="pdf">PDF</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <Button className="w-full" disabled={selected.size === 0}>
              <FileDown className="size-4" />
              Download {selected.size > 0 ? `${selected.size} poll${selected.size > 1 ? 's' : ''}` : ''}
              {selected.size > 0 && (
                <Badge variant="secondary" className="ml-1 text-[10px] uppercase">
                  {format}
                </Badge>
              )}
            </Button>
          </CardContent>
        </Card>

        {/* Scheduled Reports */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Calendar className="size-4 text-muted-foreground" />
              Scheduled Reports
            </CardTitle>
            <CardDescription>Automated exports delivered on a recurring schedule.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {schedules.map((schedule) => (
              <div
                key={schedule.id}
                className="flex items-center justify-between rounded-lg border p-4"
              >
                <div className="space-y-1 min-w-0">
                  <p className="text-sm font-medium leading-none">{schedule.label}</p>
                  <p className="text-xs text-muted-foreground">{schedule.detail}</p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={schedule.enabled}
                  onClick={() => toggleSchedule(schedule.id)}
                  className={`
                    relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full
                    transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2
                    focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background
                    ${schedule.enabled ? 'bg-emerald-500' : 'bg-muted'}
                  `}
                >
                  <span
                    className={`
                      pointer-events-none block size-4 rounded-full bg-white shadow-sm transition-transform duration-200
                      ${schedule.enabled ? 'translate-x-[18px]' : 'translate-x-0.5'}
                    `}
                  />
                </button>
              </div>
            ))}

            <div className="rounded-lg border border-dashed p-4 text-center">
              <p className="text-xs text-muted-foreground">
                Need a custom schedule?{' '}
                <button type="button" className="text-foreground underline underline-offset-2 hover:no-underline">
                  Contact support
                </button>
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* PDF Report Preview */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <FileText className="size-4 text-muted-foreground" />
            PDF Report Preview
          </CardTitle>
          <CardDescription>Preview of the generated enterprise report layout.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="relative mx-auto max-w-2xl rounded-lg border bg-white shadow-sm overflow-hidden">
            {/* CONFIDENTIAL watermark */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none select-none">
              <span className="text-[72px] font-bold text-red-500/[0.06] -rotate-30 tracking-widest">
                CONFIDENTIAL
              </span>
            </div>

            <div className="relative p-8 space-y-6">
              {/* Header */}
              <div className="flex items-start justify-between border-b border-gray-200 pb-5">
                <div>
                  <div className="flex items-center gap-2.5 mb-1">
                    <div className="flex h-7 w-7 items-center justify-center rounded-md bg-emerald-600">
                      <span className="text-[10px] font-bold text-white">S</span>
                    </div>
                    <span className="text-sm font-semibold text-gray-900">SAUT</span>
                    <Badge variant="outline" className="text-[10px] text-gray-500 border-gray-300">
                      Enterprise
                    </Badge>
                  </div>
                  <h2 className="text-lg font-semibold text-gray-900 mt-3">
                    Weekly Sentiment Report
                  </h2>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Ministry of Information & AI Technology (MITAI)
                  </p>
                </div>
                <div className="text-right text-xs text-gray-400 space-y-0.5">
                  <p>Generated Feb 28, 2026</p>
                  <p>Period: Feb 21 — Feb 28</p>
                </div>
              </div>

              {/* Summary Stats */}
              <div className="grid grid-cols-4 gap-4">
                {[
                  { label: 'Active Monitors', value: '6' },
                  { label: 'Posts Analyzed', value: '4,040' },
                  { label: 'Avg Sentiment', value: '54' },
                  { label: 'Active Alerts', value: '3' },
                ].map((stat) => (
                  <div key={stat.label} className="rounded-md border border-gray-200 p-3 text-center">
                    <p className="text-lg font-semibold text-gray-900 tabular-nums">{stat.value}</p>
                    <p className="text-[10px] text-gray-500 mt-0.5">{stat.label}</p>
                  </div>
                ))}
              </div>

              {/* Mock Chart Area */}
              <div className="space-y-2">
                <h3 className="text-xs font-semibold text-gray-700 uppercase tracking-wider">
                  Sentiment Trend (7 days)
                </h3>
                <div className="h-24 rounded-md border border-gray-200 bg-gray-50 flex items-end gap-1 p-3">
                  {[38, 42, 45, 40, 52, 56, 54].map((v, i) => (
                    <div key={i} className="flex-1 flex flex-col items-center gap-1">
                      <div
                        className="w-full rounded-sm bg-emerald-500/80"
                        style={{ height: `${v}%` }}
                      />
                      <span className="text-[8px] text-gray-400 tabular-nums">{v}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Mock Table */}
              <div className="space-y-2">
                <h3 className="text-xs font-semibold text-gray-700 uppercase tracking-wider">
                  Top Movers
                </h3>
                <div className="text-xs">
                  <div className="grid grid-cols-[1fr_60px_60px] gap-2 pb-1.5 border-b border-gray-200 text-gray-500 font-medium">
                    <span>Topic</span>
                    <span className="text-right">Score</span>
                    <span className="text-right">Δ 7d</span>
                  </div>
                  {[
                    { topic: 'Digital Transformation', score: '68', delta: '+5.2', up: true },
                    { topic: 'Public Institutions', score: '44', delta: '−8.1', up: false },
                    { topic: 'MITAI Initiatives', score: '58', delta: '+2.4', up: true },
                  ].map((row) => (
                    <div key={row.topic} className="grid grid-cols-[1fr_60px_60px] gap-2 py-2 border-b border-gray-100 text-gray-700">
                      <span>{row.topic}</span>
                      <span className="text-right tabular-nums">{row.score}</span>
                      <span className={`text-right tabular-nums ${row.up ? 'text-emerald-600' : 'text-red-500'}`}>
                        {row.delta}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Footer */}
              <div className="flex items-center justify-between border-t border-gray-200 pt-4 text-[10px] text-gray-400">
                <span>© 2026 SAUT · Confidential — Do not distribute</span>
                <span>Page 1 of 3</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
