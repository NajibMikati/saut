'use client'

import { useState } from 'react'
import { Bell, Plus, X } from 'lucide-react'
import { PageHeader, TimePills } from '@/components/dashboard/ui'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import type { DashboardAlert, DashboardAlertRule } from '@/lib/dashboard/queries'

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  return `${Math.floor(hrs / 24)}d ago`
}

const ALERT_DOT: Record<string, string> = {
  velocity_spike: 'bg-red-500',
  polarization_shift: 'bg-amber-500',
  sentiment_flip: 'bg-blue-500',
}

const TYPE_LABEL: Record<string, string> = {
  velocity_spike: 'Velocity spike',
  polarization_shift: 'Polarization shift',
  sentiment_flip: 'Sentiment flip',
}

export function AlertsClient({ events, rules, monitorNames }: { events: DashboardAlert[]; rules: DashboardAlertRule[]; monitorNames: string[] }) {
  const [timeRange, setTimeRange] = useState('7d')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [tab, setTab] = useState<'events' | 'rules'>('events')

  const active = events.filter((e) => e.status === 'active')
  const resolved = events.filter((e) => e.status !== 'active')

  if (events.length === 0 && rules.length === 0) {
    return (
      <div className="flex flex-col h-full items-center justify-center text-center px-6">
        <div className="w-12 h-12 rounded-[14px] bg-gray-100 flex items-center justify-center mb-3"><Bell className="h-5 w-5 text-gray-400" /></div>
        <h2 className="text-[14px] font-semibold text-gray-900 mb-1">No alerts configured</h2>
        <p className="text-[13px] text-gray-400 max-w-sm">Set up alert rules to get notified when sentiment shifts or velocity spikes.</p>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full">
      <PageHeader title="Alerts">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-0.5 rounded-full border border-gray-200 p-0.5 bg-white">
            {(['events', 'rules'] as const).map((t) => (
              <button key={t} onClick={() => setTab(t)} className={`px-3 py-0.5 rounded-full text-[11px] font-medium transition-colors capitalize ${tab === t ? 'bg-gray-900 text-white' : 'text-gray-400 hover:text-gray-600'}`}>{t}</button>
            ))}
          </div>
          <TimePills value={timeRange} onChange={setTimeRange} />
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <button className="flex items-center gap-1.5 px-3 py-[7px] rounded-[10px] bg-gray-900 text-white text-[13px] font-medium hover:bg-gray-800 transition-colors"><Plus size={14} />New Rule</button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md rounded-[16px] border-gray-200">
              <DialogHeader><DialogTitle className="text-[14px] font-semibold">Create Alert Rule</DialogTitle></DialogHeader>
              <form className="space-y-4 pt-1" onSubmit={(e) => { e.preventDefault(); setDialogOpen(false) }}>
                <div className="space-y-1.5"><Label className="text-[13px]">Trigger Type</Label><Select defaultValue="velocity_spike"><SelectTrigger className="rounded-[10px] text-[13px]"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="velocity_spike">Velocity Spike</SelectItem><SelectItem value="sentiment_flip">Sentiment Flip</SelectItem><SelectItem value="polarization_shift">Polarization Shift</SelectItem></SelectContent></Select></div>
                <div className="space-y-1.5"><Label className="text-[13px]">Monitor</Label><Select><SelectTrigger className="rounded-[10px] text-[13px]"><SelectValue placeholder="Select" /></SelectTrigger><SelectContent>{monitorNames.map((m) => <SelectItem key={m} value={m}>{m}</SelectItem>)}</SelectContent></Select></div>
                <div className="space-y-1.5"><Label className="text-[13px]">Threshold</Label><Input type="number" placeholder="e.g. 200" className="rounded-[10px] text-[13px]" /></div>
                <div className="flex justify-end items-center gap-2 pt-2 flex-wrap">
                  <Button type="button" variant="ghost" onClick={() => setDialogOpen(false)} className="rounded-[10px] text-[13px]">Cancel</Button>
                  <Button type="submit" disabled className="rounded-[10px] text-[13px] bg-gray-900 hover:bg-gray-800 opacity-50 cursor-not-allowed">Create</Button>
                  <span className="ml-2 text-[10px] font-medium px-2 py-0.5 rounded-full bg-gray-100 text-gray-400">Coming soon</span>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </PageHeader>

      <div className="flex-1 overflow-y-auto px-6 py-4 space-y-5">
        {tab === 'events' ? (
          <>
            {active.length > 0 && (
              <div>
                <div className="text-[10px] font-semibold text-gray-400 uppercase tracking-[0.06em] mb-2">Active ({active.length})</div>
                <div className="rounded-[12px] border border-gray-100 overflow-hidden">
                  {active.map((evt, i) => (
                    <AlertRow key={evt.id} event={evt} border={i > 0} />
                  ))}
                </div>
              </div>
            )}
            {resolved.length > 0 && (
              <div>
                <div className="text-[10px] font-semibold text-gray-400 uppercase tracking-[0.06em] mb-2">Resolved ({resolved.length})</div>
                <div className="rounded-[12px] border border-gray-100 overflow-hidden">
                  {resolved.map((evt, i) => (
                    <AlertRow key={evt.id} event={evt} border={i > 0} dimmed />
                  ))}
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="rounded-[12px] border border-gray-100 overflow-hidden">
            <table className="w-full">
              <thead><tr className="text-[10px] font-semibold text-gray-400 uppercase tracking-[0.06em] border-b border-gray-100">
                <th className="py-2 px-4 text-left">Type</th><th className="py-2 px-2 text-left">Monitor</th>
                <th className="py-2 px-2 text-right">Threshold</th><th className="py-2 px-2 text-right">Created</th>
              </tr></thead>
              <tbody>{rules.map((r) => (
                <tr key={r.id} className="border-b border-gray-50 last:border-0 hover:bg-gray-50/50 transition-colors">
                  <td className="py-2.5 px-4 text-[13px] font-medium text-gray-900">{TYPE_LABEL[r.type] ?? r.type}</td>
                  <td className="py-2.5 px-2 text-[13px] text-gray-500">{r.monitor}</td>
                  <td className="py-2.5 px-2 text-right text-[12px] text-gray-400 tabular-nums">{r.threshold}</td>
                  <td className="py-2.5 px-2 text-right text-[12px] text-gray-400">{timeAgo(r.createdAt)}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}

function AlertRow({ event, border, dimmed }: { event: DashboardAlert; border: boolean; dimmed?: boolean }) {
  const isVelocity = event.type === 'velocity_spike'
  return (
    <div className={`flex items-center gap-3 px-4 py-2.5 text-[13px] ${border ? 'border-t border-gray-100' : ''} transition-colors ${
      dimmed ? 'opacity-50' : isVelocity ? 'bg-red-50/30 hover:bg-red-50/50' : 'hover:bg-gray-50/50'
    }`}>
      <span className={`w-2 h-2 rounded-full flex-shrink-0 ${isVelocity && !dimmed ? 'animate-pulse' : ''} ${ALERT_DOT[event.type] ?? 'bg-gray-400'}`} />
      <span className="font-medium text-gray-900">{TYPE_LABEL[event.type] ?? event.type}</span>
      <span className="text-gray-500 truncate flex-1">{event.monitor} — {event.summary}</span>
      <span className="text-[10px] font-mono text-gray-300 flex-shrink-0">{timeAgo(event.timeAgo)}</span>
    </div>
  )
}
