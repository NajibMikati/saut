'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Plus, Activity, Globe, Radio } from 'lucide-react'
import { SparkAreaChart } from '@tremor/react'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Checkbox } from '@/components/ui/checkbox'

// ---------------------------------------------------------------------------
// Mock data
// ---------------------------------------------------------------------------

function generateSparkData(baseline: number, volatility: number): { day: string; sentiment: number }[] {
  return Array.from({ length: 7 }, (_, i) => ({
    day: `Day ${i + 1}`,
    sentiment: Math.round(baseline + (Math.random() - 0.5) * volatility * 2),
  }))
}

interface Monitor {
  id: string
  title: string
  polls: number
  voices: number
  sentiment: number
  sentimentDelta: number
  platforms: string[]
  regions: string[]
  velocityAlert: boolean
  sparkData: { day: string; sentiment: number }[]
}

const MONITORS: Monitor[] = [
  {
    id: 'mon-1',
    title: "Public confidence in Lebanon's digital transformation",
    polls: 3,
    voices: 847,
    sentiment: 62,
    sentimentDelta: 3,
    platforms: ['Reddit', 'X', 'News'],
    regions: ['Lebanon'],
    velocityAlert: false,
    sparkData: generateSparkData(62, 5),
  },
  {
    id: 'mon-2',
    title: 'Sentiment toward MITAI initiatives',
    polls: 5,
    voices: 1203,
    sentiment: 58,
    sentimentDelta: -7,
    platforms: ['X', 'News'],
    regions: ['Lebanon', 'ME'],
    velocityAlert: false,
    sparkData: generateSparkData(58, 8),
  },
  {
    id: 'mon-3',
    title: 'Trust in Lebanese public institutions',
    polls: 4,
    voices: 2341,
    sentiment: 44,
    sentimentDelta: -12,
    platforms: ['Reddit', 'X', 'News', 'Forums'],
    regions: ['Lebanon'],
    velocityAlert: true,
    sparkData: generateSparkData(44, 12),
  },
]

const PLATFORM_OPTIONS = ['Reddit', 'X', 'News', 'YouTube', 'Forums'] as const

// ---------------------------------------------------------------------------
// Components
// ---------------------------------------------------------------------------

function MonitorCard({ monitor }: { monitor: Monitor }) {
  const deltaPositive = monitor.sentimentDelta > 0
  const deltaLabel = deltaPositive
    ? `↑+${monitor.sentimentDelta}`
    : `↓${monitor.sentimentDelta}`
  const deltaColor = deltaPositive ? 'text-emerald-400' : 'text-red-400'

  return (
    <Link href={`/dashboard/monitors/${monitor.id}`} className="block group">
      <Card className="bg-zinc-900/60 border-zinc-800/60 hover:border-zinc-700 transition-colors">
        <CardContent className="p-5 space-y-4">
          {/* Header */}
          <div className="flex items-start gap-3">
            <span className="relative mt-1.5 flex h-2.5 w-2.5 shrink-0">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
            </span>
            <h3 className="text-sm font-semibold text-zinc-100 leading-snug line-clamp-2">
              {monitor.title}
            </h3>
          </div>

          {/* Stats line */}
          <p className="text-xs text-zinc-400">
            {monitor.polls} polls tracked · {monitor.voices.toLocaleString()} voices · Sentiment:{' '}
            <span className="text-zinc-200 font-medium">{monitor.sentiment}</span>{' '}
            <span className={deltaColor}>{deltaLabel}</span>
          </p>

          {/* Badges: platforms + regions */}
          <div className="flex flex-wrap gap-1.5">
            {monitor.platforms.map((p) => (
              <Badge key={p} variant="secondary" className="text-[10px] px-1.5 py-0.5">
                {p}
              </Badge>
            ))}
            {monitor.regions.map((r) => (
              <Badge key={r} variant="outline" className="text-[10px] px-1.5 py-0.5">
                <Globe className="size-3 mr-0.5" />
                {r}
              </Badge>
            ))}
          </div>

          {/* Spark chart */}
          <SparkAreaChart
            data={monitor.sparkData}
            categories={['sentiment']}
            index="day"
            colors={[deltaPositive ? 'emerald' : 'red']}
            className="h-10 w-full"
          />

          {/* Velocity alert */}
          {monitor.velocityAlert && (
            <Badge variant="outline" className="text-amber-400 border-amber-400/40 bg-amber-400/10 text-[11px]">
              <Radio className="size-3 mr-1" />
              ⚠ Velocity alert
            </Badge>
          )}
        </CardContent>
      </Card>
    </Link>
  )
}

export default function MonitorsPage() {
  const [dialogOpen, setDialogOpen] = useState(false)
  const [selectedPlatforms, setSelectedPlatforms] = useState<string[]>([])

  function togglePlatform(platform: string) {
    setSelectedPlatforms((prev) =>
      prev.includes(platform) ? prev.filter((p) => p !== platform) : [...prev, platform],
    )
  }

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-100">Monitors</h1>
          <p className="text-sm text-zinc-400 mt-1">
            Track sentiment across topics with continuous monitoring.
          </p>
        </div>

        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button size="sm">
              <Plus className="size-4 mr-1.5" />
              Create Monitor
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-lg bg-zinc-900 border-zinc-800">
            <DialogHeader>
              <DialogTitle>Create Monitor</DialogTitle>
            </DialogHeader>

            <form
              className="space-y-5 pt-2"
              onSubmit={(e) => {
                e.preventDefault()
                setDialogOpen(false)
              }}
            >
              <div className="space-y-2">
                <Label htmlFor="mon-title">Title</Label>
                <Input id="mon-title" placeholder="e.g. Public trust in institutions" />
              </div>

              <div className="space-y-2">
                <Label htmlFor="mon-desc">Description</Label>
                <Textarea
                  id="mon-desc"
                  placeholder="What should this monitor track?"
                  rows={3}
                />
              </div>

              <div className="space-y-2">
                <Label>Platforms</Label>
                <div className="flex flex-wrap gap-3">
                  {PLATFORM_OPTIONS.map((p) => (
                    <label key={p} className="flex items-center gap-1.5 text-sm text-zinc-300 cursor-pointer">
                      <Checkbox
                        checked={selectedPlatforms.includes(p)}
                        onCheckedChange={() => togglePlatform(p)}
                      />
                      {p}
                    </label>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="mon-regions">Regions</Label>
                <Input id="mon-regions" placeholder="e.g. Lebanon, Middle East" />
              </div>

              <div className="space-y-2">
                <Label htmlFor="mon-keywords">Keywords</Label>
                <Input id="mon-keywords" placeholder="e.g. digital, reform, governance" />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="ghost" onClick={() => setDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit">
                  <Activity className="size-4 mr-1.5" />
                  Create
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Monitor cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {MONITORS.map((m) => (
          <MonitorCard key={m.id} monitor={m} />
        ))}
      </div>
    </div>
  )
}
