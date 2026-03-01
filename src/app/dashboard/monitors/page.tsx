'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Plus, Activity, Globe } from 'lucide-react'
import { SparkAreaChart } from '@tremor/react'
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
  dotColor: string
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
    dotColor: '#10b981',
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
    dotColor: '#f59e0b',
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
    dotColor: '#ef4444',
  },
]

const PLATFORM_OPTIONS = ['Reddit', 'X', 'News', 'YouTube', 'Forums'] as const

export default function MonitorsPage() {
  const [dialogOpen, setDialogOpen] = useState(false)
  const [selectedPlatforms, setSelectedPlatforms] = useState<string[]>([])

  function togglePlatform(platform: string) {
    setSelectedPlatforms((prev) =>
      prev.includes(platform) ? prev.filter((p) => p !== platform) : [...prev, platform],
    )
  }

  return (
    <div className="px-6 py-5">
      {/* Page header */}
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-sm font-semibold text-[#111827]">Monitors</h1>

        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button size="sm" className="rounded-lg text-[13px] h-8">
              <Plus className="size-3.5 mr-1" />
              Create Monitor
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-lg rounded-xl">
            <DialogHeader>
              <DialogTitle className="text-sm font-semibold">Create Monitor</DialogTitle>
            </DialogHeader>

            <form
              className="space-y-4 pt-1"
              onSubmit={(e) => {
                e.preventDefault()
                setDialogOpen(false)
              }}
            >
              <div className="space-y-1.5">
                <Label htmlFor="mon-title" className="text-[13px]">Title</Label>
                <Input id="mon-title" placeholder="e.g. Public trust in institutions" className="rounded-lg text-[13px]" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="mon-desc" className="text-[13px]">Description</Label>
                <Textarea id="mon-desc" placeholder="What should this monitor track?" rows={3} className="rounded-lg text-[13px]" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-[13px]">Platforms</Label>
                <div className="flex flex-wrap gap-3">
                  {PLATFORM_OPTIONS.map((p) => (
                    <label key={p} className="flex items-center gap-1.5 text-[13px] text-[#6b7280] cursor-pointer">
                      <Checkbox
                        checked={selectedPlatforms.includes(p)}
                        onCheckedChange={() => togglePlatform(p)}
                      />
                      {p}
                    </label>
                  ))}
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="mon-regions" className="text-[13px]">Regions</Label>
                <Input id="mon-regions" placeholder="e.g. Lebanon, Middle East" className="rounded-lg text-[13px]" />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="ghost" onClick={() => setDialogOpen(false)} className="rounded-lg text-[13px]">
                  Cancel
                </Button>
                <Button type="submit" className="rounded-lg text-[13px]">
                  <Activity className="size-3.5 mr-1" />
                  Create
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Monitor list */}
      <div className="rounded-xl border border-[#e5e7eb] bg-white overflow-hidden">
        {MONITORS.map((monitor, i) => {
          const deltaPositive = monitor.sentimentDelta > 0
          const deltaLabel = deltaPositive ? `+${monitor.sentimentDelta}` : `${monitor.sentimentDelta}`
          const deltaColor = deltaPositive ? 'text-emerald-600' : 'text-red-600'

          return (
            <Link
              key={monitor.id}
              href={`/dashboard/monitors/${monitor.id}`}
              className={`flex items-center gap-4 px-4 py-3 hover:bg-[#f9fafb] transition-colors ${
                i > 0 ? 'border-t border-[#e5e7eb]' : ''
              }`}
            >
              {/* Status dot */}
              <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: monitor.dotColor }} />

              {/* Title */}
              <div className="flex-1 min-w-0">
                <span className="text-[13px] font-medium text-[#111827] truncate block">{monitor.title}</span>
              </div>

              {/* Stats */}
              <span className="text-[11px] text-[#9ca3af] shrink-0 tabular-nums">{monitor.polls} polls</span>
              <span className="text-[11px] text-[#9ca3af] shrink-0 tabular-nums">{monitor.voices.toLocaleString()} voices</span>

              {/* Sentiment */}
              <span className="text-[13px] font-medium text-[#111827] tabular-nums shrink-0 w-8 text-right">{monitor.sentiment}</span>
              <span className={`text-[11px] font-medium shrink-0 w-8 text-right tabular-nums ${deltaColor}`}>{deltaLabel}</span>

              {/* Platform tags */}
              <div className="flex gap-1 shrink-0">
                {monitor.platforms.map((p) => (
                  <span key={p} className="rounded-full bg-[#f3f4f6] px-2 py-0.5 text-[10px] font-medium text-[#6b7280]">
                    {p}
                  </span>
                ))}
              </div>

              {/* Velocity alert */}
              {monitor.velocityAlert && (
                <Badge variant="outline" className="rounded-full text-[10px] text-amber-600 border-amber-200 bg-amber-50 shrink-0">
                  ⚠ Velocity
                </Badge>
              )}

              {/* Sparkline */}
              <SparkAreaChart
                data={monitor.sparkData}
                categories={['sentiment']}
                index="day"
                colors={[deltaPositive ? 'emerald' : 'red']}
                className="h-6 w-16 shrink-0"
              />
            </Link>
          )
        })}
      </div>
    </div>
  )
}
