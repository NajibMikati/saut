'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Plus, Activity } from 'lucide-react'
import {
  SentimentBar,
  Sparkline,
  DeltaBadge,
  VelocityBadge,
  PageHeader,
  TimePills,
} from '@/components/dashboard/ui'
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
import { useMonitors } from '@/hooks/useDashboard'

function rng(base: number, n: number): number[] {
  const a: number[] = []; let v = base
  for (let i = 0; i < n; i++) { v += (Math.random() - 0.5) * 8; a.push(Math.round(Math.max(0, Math.min(100, v)))) }
  return a
}

const PLATFORM_OPTIONS = ['Reddit', 'X', 'News', 'YouTube', 'Forums'] as const

function LoadingSkeleton() {
  return (
    <div className="animate-pulse flex-1 px-6 py-4">
      <div className="rounded-[12px] border border-gray-100 p-4 space-y-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="h-12 bg-gray-50 rounded-lg" />
        ))}
      </div>
    </div>
  )
}

export default function MonitorsPage() {
  const [dialogOpen, setDialogOpen] = useState(false)
  const [selectedPlatforms, setSelectedPlatforms] = useState<string[]>([])
  const [timeRange, setTimeRange] = useState('30d')

  const { data, isLoading } = useMonitors()
  const monitors = data?.monitors ?? []

  function togglePlatform(p: string) {
    setSelectedPlatforms((prev) => prev.includes(p) ? prev.filter((x) => x !== p) : [...prev, p])
  }

  return (
    <div className="flex flex-col h-full">
      <PageHeader title="Monitors">
        <div className="flex items-center gap-3">
          <TimePills value={timeRange} onChange={setTimeRange} />
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <button className="flex items-center gap-1.5 px-3 py-[7px] rounded-[10px] bg-gray-900 text-white text-[13px] font-medium hover:bg-gray-800 transition-colors">
                <Plus size={14} />
                New Monitor
              </button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-lg rounded-[16px] border-gray-200">
              <DialogHeader>
                <DialogTitle className="text-[14px] font-semibold">Create Monitor</DialogTitle>
              </DialogHeader>
              <form className="space-y-4 pt-1" onSubmit={(e) => { e.preventDefault(); setDialogOpen(false) }}>
                <div className="space-y-1.5">
                  <Label className="text-[13px]">Title</Label>
                  <Input placeholder="e.g. Public trust in institutions" className="rounded-[10px] text-[13px]" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-[13px]">Description</Label>
                  <Textarea placeholder="What should this monitor track?" rows={3} className="rounded-[10px] text-[13px]" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-[13px]">Platforms</Label>
                  <div className="flex flex-wrap gap-3">
                    {PLATFORM_OPTIONS.map((p) => (
                      <label key={p} className="flex items-center gap-1.5 text-[13px] text-gray-500 cursor-pointer">
                        <Checkbox checked={selectedPlatforms.includes(p)} onCheckedChange={() => togglePlatform(p)} />
                        {p}
                      </label>
                    ))}
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-[13px]">Regions</Label>
                  <Input placeholder="e.g. Lebanon, Middle East" className="rounded-[10px] text-[13px]" />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <Button type="button" variant="ghost" onClick={() => setDialogOpen(false)} className="rounded-[10px] text-[13px]">Cancel</Button>
                  <Button type="submit" className="rounded-[10px] text-[13px] bg-gray-900 hover:bg-gray-800">
                    <Activity size={14} className="mr-1" />Create
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </PageHeader>

      {isLoading ? (
        <LoadingSkeleton />
      ) : monitors.length === 0 ? (
        <div className="flex-1 flex items-center justify-center text-[13px] text-gray-400">
          No monitors yet. Create one to start tracking.
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto px-6 py-4">
          <div className="rounded-[12px] border border-gray-100 overflow-hidden">
            <table className="w-full">
              <thead>
                <tr className="text-[10px] font-semibold text-gray-400 uppercase tracking-[0.06em] border-b border-gray-100">
                  <th className="py-2 px-4 text-left w-8" />
                  <th className="py-2 px-2 text-left">Monitor</th>
                  <th className="py-2 px-2 text-right w-16">Polls</th>
                  <th className="py-2 px-2 text-right w-20">Voices</th>
                  <th className="py-2 px-2 w-[110px]">Sentiment</th>
                  <th className="py-2 px-2 text-center w-14">Δ 24h</th>
                  <th className="py-2 px-2 text-left w-32">Platforms</th>
                  <th className="py-2 px-2 w-[60px]" />
                </tr>
              </thead>
              <tbody>
                {monitors.map((m) => (
                  <tr key={m.id} className="border-b border-gray-50 last:border-0 hover:bg-gray-50/50 transition-colors group">
                    <td className="py-2.5 px-4">
                      <span className="w-[7px] h-[7px] rounded-full block" style={{ background: m.color }} />
                    </td>
                    <td className="py-2.5 px-2">
                      <Link href={`/dashboard/monitors/${m.id}`} className="text-[13px] font-medium text-gray-900 hover:underline underline-offset-2 decoration-gray-300">
                        {m.title}
                      </Link>
                    </td>
                    <td className="py-2.5 px-2 text-right text-[12px] text-gray-400 tabular-nums">{m.pollCount}</td>
                    <td className="py-2.5 px-2 text-right text-[12px] text-gray-400 tabular-nums">{m.voices.toLocaleString()}</td>
                    <td className="py-2.5 px-2"><SentimentBar value={m.sentiment} /></td>
                    <td className="py-2.5 px-2 text-center"><DeltaBadge value={m.delta_24h} /></td>
                    <td className="py-2.5 px-2">
                      <div className="flex gap-1">
                        {m.platforms.map((p) => (
                          <span key={p} className="px-1.5 py-0.5 rounded-full bg-gray-100 text-[10px] font-medium text-gray-500">{p}</span>
                        ))}
                      </div>
                    </td>
                    <td className="py-2.5 px-2"><Sparkline data={rng(m.sentiment, 12)} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
