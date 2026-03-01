'use client'

import { useState } from 'react'
import { Bell, Zap, TrendingDown, BarChart3, Plus, Trash2, Save, ChevronDown, CheckCircle } from 'lucide-react'
import { PageHeader, SectionHeader, StatsBar } from '@/components/dashboard/ui'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import type { DashboardAlert } from '@/lib/dashboard/queries'

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime()
  const minutes = Math.floor(diff / 60000)
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  return `${Math.floor(hours / 24)}d ago`
}

const ALERT_ICONS: Record<string, typeof Zap> = {
  velocity_spike: Zap,
  polarization_shift: BarChart3,
  sentiment_flip: TrendingDown,
}

interface Rule { id: string; monitor: string; type: string; threshold: string; channel: string; active: boolean }

interface Props {
  events: DashboardAlert[]
  rules: Rule[]
}

export function AlertsClient({ events, rules: initialRules }: Props) {
  const [rules, setRules] = useState(initialRules)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [resolvedIds, setResolvedIds] = useState<Set<string>>(new Set())

  const active = events.filter((a) => a.status === 'active' && !resolvedIds.has(a.id))
  const resolved = events.filter((a) => a.status !== 'active' || resolvedIds.has(a.id))

  function resolveAlert(id: string) {
    setResolvedIds((prev) => new Set(prev).add(id))
  }

  return (
    <div className="flex flex-col h-full">
      <PageHeader title="Alerts">
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <button className="flex items-center gap-1.5 px-3 py-[7px] rounded-[10px] bg-gray-900 text-white text-[13px] font-medium hover:bg-gray-800 transition-colors">
              <Plus size={14} /> New Rule
            </button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-lg rounded-[16px]">
            <DialogHeader><DialogTitle className="text-[14px] font-semibold">Create Alert Rule</DialogTitle></DialogHeader>
            <form className="space-y-4 pt-1" onSubmit={(e) => { e.preventDefault(); setDialogOpen(false) }}>
              <div className="space-y-1.5"><Label className="text-[13px]">Type</Label><Select defaultValue="velocity_spike"><SelectTrigger className="rounded-[10px] text-[13px]"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="velocity_spike">Velocity Spike</SelectItem><SelectItem value="sentiment_flip">Sentiment Flip</SelectItem><SelectItem value="polarization_shift">Polarization Shift</SelectItem></SelectContent></Select></div>
              <div className="space-y-1.5"><Label className="text-[13px]">Threshold</Label><Input type="number" defaultValue={2} min={1} max={10} step={0.5} className="rounded-[10px] text-[13px]" /></div>
              <div className="space-y-1.5"><Label className="text-[13px]">Channel</Label><Select defaultValue="email"><SelectTrigger className="rounded-[10px] text-[13px]"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="email">Email</SelectItem><SelectItem value="webhook">Webhook</SelectItem><SelectItem value="both">Both</SelectItem></SelectContent></Select></div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setDialogOpen(false)} className="px-3 py-[7px] text-[13px] text-gray-500 hover:text-gray-700 transition-colors rounded-[10px]">Cancel</button>
                <button type="submit" className="flex items-center gap-1.5 px-4 py-[7px] bg-gray-900 text-white text-[13px] font-medium rounded-[10px] hover:bg-gray-800 transition-colors"><Save size={14} />Create</button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </PageHeader>

      <StatsBar items={[
        { label: 'Active', value: active.length },
        { label: 'Resolved', value: resolved.length },
        { label: 'Rules', value: rules.length },
      ]} />

      <div className="flex-1 overflow-y-auto px-6 py-4 space-y-5">
        {active.length > 0 && (
          <div>
            <SectionHeader label="Active Alerts" />
            <div className="rounded-[12px] border border-red-100 overflow-hidden">
              {active.map((evt, i) => {
                const Icon = ALERT_ICONS[evt.type] ?? Bell
                return (
                  <div key={evt.id} className={`flex items-center gap-3 px-4 py-3 ${i > 0 ? 'border-t border-red-50' : ''} bg-red-50/30 hover:bg-red-50/50 transition-colors`}>
                    <Icon size={14} className="text-red-500 flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-[13px] font-medium text-gray-900 truncate">{evt.monitor}</p>
                      <p className="text-[11px] text-gray-500 truncate">{evt.summary}</p>
                    </div>
                    <span className="text-[10px] font-mono text-gray-400 flex-shrink-0">{timeAgo(evt.timeAgo)}</span>
                    <button onClick={() => resolveAlert(evt.id)} className="flex items-center gap-1 px-2 py-1 rounded-[8px] text-[11px] text-emerald-600 hover:bg-emerald-50 transition-colors flex-shrink-0">
                      <CheckCircle size={12} /> Resolve
                    </button>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {resolved.length > 0 && (
          <div>
            <SectionHeader label="Resolved" />
            <div className="rounded-[12px] border border-gray-100 overflow-hidden">
              {resolved.map((evt, i) => {
                const Icon = ALERT_ICONS[evt.type] ?? Bell
                return (
                  <div key={evt.id} className={`flex items-center gap-3 px-4 py-2.5 ${i > 0 ? 'border-t border-gray-50' : ''} opacity-60 hover:opacity-80 transition-opacity`}>
                    <Icon size={14} className="text-gray-400 flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-[13px] font-medium text-gray-600 truncate">{evt.monitor}</p>
                      <p className="text-[11px] text-gray-400 truncate">{evt.summary}</p>
                    </div>
                    <span className="text-[10px] font-mono text-gray-400 flex-shrink-0">{timeAgo(evt.timeAgo)}</span>
                    <CheckCircle size={12} className="text-emerald-400 flex-shrink-0" />
                  </div>
                )
              })}
            </div>
          </div>
        )}

        <div>
          <SectionHeader label="Alert Rules" />
          <div className="rounded-[12px] border border-gray-100 overflow-hidden">
            <table className="w-full">
              <thead>
                <tr className="text-[10px] font-semibold text-gray-400 uppercase tracking-[0.06em] border-b border-gray-100">
                  <th className="py-2 px-4 text-left">Monitor</th>
                  <th className="py-2 px-2 text-left">Type</th>
                  <th className="py-2 px-2 text-left">Threshold</th>
                  <th className="py-2 px-2 text-left">Channel</th>
                  <th className="py-2 px-2 text-center w-16">Active</th>
                  <th className="py-2 px-2 w-10" />
                </tr>
              </thead>
              <tbody>
                {rules.map((r) => (
                  <tr key={r.id} className="border-b border-gray-50 last:border-0 hover:bg-gray-50/50 transition-colors">
                    <td className="py-2 px-4 text-[13px] font-medium text-gray-900">{r.monitor}</td>
                    <td className="py-2 px-2 text-[12px] text-gray-500">{r.type.replace(/_/g, ' ')}</td>
                    <td className="py-2 px-2 text-[12px] font-mono text-gray-500">{r.threshold}</td>
                    <td className="py-2 px-2 text-[12px] text-gray-500">{r.channel}</td>
                    <td className="py-2 px-2 text-center">
                      <button
                        onClick={() => setRules((prev) => prev.map((x) => x.id === r.id ? { ...x, active: !x.active } : x))}
                        className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${r.active ? 'bg-emerald-500' : 'bg-gray-200'}`}
                      >
                        <span className={`block size-4 rounded-full bg-white shadow-sm transition-transform ${r.active ? 'translate-x-[18px]' : 'translate-x-0.5'}`} />
                      </button>
                    </td>
                    <td className="py-2 px-2">
                      <button onClick={() => setRules((prev) => prev.filter((x) => x.id !== r.id))} className="text-gray-300 hover:text-red-400 transition-colors"><Trash2 size={13} /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}
