'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Plus, Activity } from 'lucide-react'
import { SentimentBar, Sparkline, DeltaBadge, VelocityBadge, PageHeader, TimePills } from '@/components/dashboard/ui'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Checkbox } from '@/components/ui/checkbox'

interface MonitorStat {
  id: string; title: string; color: string; pollCount: number; voices: number
  sentiment: number; delta: number; velocity: number; platforms: string[]; spark: number[]
}

const PLATFORM_OPTIONS = ['Reddit', 'X', 'News', 'YouTube', 'Forums'] as const

export function MonitorsClient({ monitors }: { monitors: MonitorStat[] }) {
  const [dialogOpen, setDialogOpen] = useState(false)
  const [selectedPlatforms, setSelectedPlatforms] = useState<string[]>([])
  const [timeRange, setTimeRange] = useState('30d')

  function togglePlatform(p: string) { setSelectedPlatforms((prev) => prev.includes(p) ? prev.filter((x) => x !== p) : [...prev, p]) }

  if (monitors.length === 0) {
    return (
      <div className="flex flex-col h-full items-center justify-center text-center px-6">
        <div className="w-12 h-12 rounded-[14px] bg-gray-100 flex items-center justify-center mb-3"><span className="text-xl">📡</span></div>
        <h2 className="text-[14px] font-semibold text-gray-900 mb-1">No monitors yet</h2>
        <p className="text-[13px] text-gray-400 max-w-sm">Run the SQL migrations to seed monitors, or create one above.</p>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full">
      <PageHeader title="Monitors">
        <div className="flex items-center gap-3">
          <TimePills value={timeRange} onChange={setTimeRange} />
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <button className="flex items-center gap-1.5 px-3 py-[7px] rounded-[10px] bg-gray-900 text-white text-[13px] font-medium hover:bg-gray-800 transition-colors"><Plus size={14} />New Monitor</button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-lg rounded-[16px] border-gray-200">
              <DialogHeader><DialogTitle className="text-[14px] font-semibold">Create Monitor</DialogTitle></DialogHeader>
              <form className="space-y-4 pt-1" onSubmit={(e) => { e.preventDefault(); setDialogOpen(false) }}>
                <div className="space-y-1.5"><Label className="text-[13px]">Title</Label><Input placeholder="e.g. Public trust in institutions" className="rounded-[10px] text-[13px]" /></div>
                <div className="space-y-1.5"><Label className="text-[13px]">Description</Label><Textarea placeholder="What should this monitor track?" rows={3} className="rounded-[10px] text-[13px]" /></div>
                <div className="space-y-1.5"><Label className="text-[13px]">Platforms</Label><div className="flex flex-wrap gap-3">{PLATFORM_OPTIONS.map((p) => <label key={p} className="flex items-center gap-1.5 text-[13px] text-gray-500 cursor-pointer"><Checkbox checked={selectedPlatforms.includes(p)} onCheckedChange={() => togglePlatform(p)} />{p}</label>)}</div></div>
                <div className="space-y-1.5"><Label className="text-[13px]">Regions</Label><Input placeholder="e.g. Lebanon, Middle East" className="rounded-[10px] text-[13px]" /></div>
                <div className="flex justify-end items-center gap-2 pt-2 flex-wrap">
                  <Button type="button" variant="ghost" onClick={() => setDialogOpen(false)} className="rounded-[10px] text-[13px]">Cancel</Button>
                  <Button type="submit" disabled className="rounded-[10px] text-[13px] bg-gray-900 hover:bg-gray-800 opacity-50 cursor-not-allowed"><Activity size={14} className="mr-1" />Create</Button>
                  <span className="ml-2 text-[10px] font-medium px-2 py-0.5 rounded-full bg-gray-100 text-gray-400">Coming soon</span>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </PageHeader>

      <div className="flex-1 overflow-y-auto px-6 py-4">
        <div className="rounded-[12px] border border-gray-100 overflow-hidden">
          <table className="w-full table-fixed">
            <thead><tr className="text-[10px] font-semibold text-gray-400 uppercase tracking-[0.06em] border-b border-gray-100">
              <th className="py-2 px-4 text-left w-[36px]" /><th className="py-2 px-2 text-left">Monitor</th><th className="py-2 px-2 text-right w-[56px]">Polls</th>
              <th className="py-2 px-2 text-right w-[64px]">Voices</th><th className="py-2 px-2 w-[100px]">Sentiment</th>
              <th className="py-2 px-2 text-center w-[50px]">Δ 24h</th><th className="py-2 px-2 text-center w-[56px]">Vel</th>
              <th className="py-2 px-2 text-left w-[120px]">Platforms</th><th className="py-2 px-2 w-[56px]" />
            </tr></thead>
            <tbody>{monitors.map((m) => (
              <tr key={m.id} className="border-b border-gray-50 last:border-0 hover:bg-gray-50/50 transition-colors">
                <td className="py-2.5 px-4"><span className="w-[7px] h-[7px] rounded-full block" style={{ background: m.color }} /></td>
                <td className="py-2.5 px-2"><Link href={`/dashboard/monitors/${m.id}`} className="text-[13px] font-medium text-gray-900 hover:underline underline-offset-2 decoration-gray-300 block truncate">{m.title}</Link></td>
                <td className="py-2.5 px-2 text-right text-[12px] text-gray-400 tabular-nums">{m.pollCount}</td>
                <td className="py-2.5 px-2 text-right text-[12px] text-gray-400 tabular-nums">{m.voices.toLocaleString()}</td>
                <td className="py-2.5 px-2"><SentimentBar value={m.sentiment} /></td>
                <td className="py-2.5 px-2 text-center"><DeltaBadge value={m.delta} /></td>
                <td className="py-2.5 px-2 text-center"><VelocityBadge value={m.velocity} /></td>
                <td className="py-2.5 px-2"><div className="flex gap-1 flex-wrap">{m.platforms.map((p) => <span key={p} className="px-1.5 py-0.5 rounded-full bg-gray-100 text-[10px] font-medium text-gray-500">{p}</span>)}</div></td>
                <td className="py-2.5 px-2"><Sparkline data={m.spark} /></td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
