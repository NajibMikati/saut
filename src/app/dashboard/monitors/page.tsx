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

function rng(base: number, n: number): number[] {
  const a: number[] = []
  let v = base
  for (let i = 0; i < n; i++) { v += (Math.random() - 0.5) * 8; a.push(Math.round(Math.max(0, Math.min(100, v)))) }
  return a
}

interface Monitor {
  id: string
  title: string
  polls: number
  voices: number
  sentiment: number
  delta: number
  velocity: number
  platforms: string[]
  spark: number[]
  color: string
}

const MONITORS: Monitor[] = [
  { id: 'mon-1', title: 'Digital Government & E-Services', polls: 2, voices: 2070, sentiment: 66, delta: 3, velocity: 1.5, platforms: ['Reddit', 'X', 'News', 'Forums'], spark: rng(66, 12), color: '#22c55e' },
  { id: 'mon-2', title: 'MITAI Policy & Tech Partnerships', polls: 1, voices: 987, sentiment: 58, delta: -2, velocity: 1.5, platforms: ['X', 'News', 'Reddit'], spark: rng(58, 12), color: '#8b5cf6' },
  { id: 'mon-3', title: 'Institutional Trust & Rule of Law', polls: 2, voices: 3757, sentiment: 24, delta: -14, velocity: 3.4, platforms: ['Reddit', 'X', 'News', 'Forums'], spark: rng(24, 12), color: '#ef4444' },
]

const PLATFORM_OPTIONS = ['Reddit', 'X', 'News', 'YouTube', 'Forums'] as const

export default function MonitorsPage() {
  const [dialogOpen, setDialogOpen] = useState(false)
  const [selectedPlatforms, setSelectedPlatforms] = useState<string[]>([])
  const [timeRange, setTimeRange] = useState('30d')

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
                <th className="py-2 px-2 text-center w-16">Vel</th>
                <th className="py-2 px-2 text-left w-32">Platforms</th>
                <th className="py-2 px-2 w-[60px]" />
              </tr>
            </thead>
            <tbody>
              {MONITORS.map((m) => (
                <tr key={m.id} className="border-b border-gray-50 last:border-0 hover:bg-gray-50/50 transition-colors group">
                  <td className="py-2.5 px-4">
                    <span className="w-[7px] h-[7px] rounded-full block" style={{ background: m.color }} />
                  </td>
                  <td className="py-2.5 px-2">
                    <Link href={`/dashboard/monitors/${m.id}`} className="text-[13px] font-medium text-gray-900 hover:underline underline-offset-2 decoration-gray-300">
                      {m.title}
                    </Link>
                  </td>
                  <td className="py-2.5 px-2 text-right text-[12px] text-gray-400 tabular-nums">{m.polls}</td>
                  <td className="py-2.5 px-2 text-right text-[12px] text-gray-400 tabular-nums">{m.voices.toLocaleString()}</td>
                  <td className="py-2.5 px-2"><SentimentBar value={m.sentiment} /></td>
                  <td className="py-2.5 px-2 text-center"><DeltaBadge value={m.delta} /></td>
                  <td className="py-2.5 px-2 text-center"><VelocityBadge value={m.velocity} /></td>
                  <td className="py-2.5 px-2">
                    <div className="flex gap-1">
                      {m.platforms.map((p) => (
                        <span key={p} className="px-1.5 py-0.5 rounded-full bg-gray-100 text-[10px] font-medium text-gray-500">{p}</span>
                      ))}
                    </div>
                  </td>
                  <td className="py-2.5 px-2"><Sparkline data={m.spark} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
