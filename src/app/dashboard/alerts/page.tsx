'use client'

import { useState } from 'react'
import { Plus, ExternalLink, Trash2, Pencil } from 'lucide-react'
import { PageHeader, SectionHeader } from '@/components/dashboard/ui'
import { Button } from '@/components/ui/button'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

const ACTIVE_ALERTS = [
  { id: '1', type: 'Velocity Spike', severity: 'critical' as const, monitor: 'Institutional Trust & Rule of Law', summary: 'Sentiment dropped 14 pts in 4h — viral thread on r/lebanon about judiciary appointments favoring political blocs', timeAgo: '2h ago' },
  { id: '2', type: 'Polarization Shift', severity: 'warning' as const, monitor: 'MITAI Policy & Tech Partnerships', summary: 'Opinion splitting on telecom privatization: 52% support vs 15% oppose, gap widened 15 pts after leaked Ogero memo', timeAgo: '6h ago' },
]

const ALERT_HISTORY = [
  { date: 'Feb 21', type: 'Velocity Spike', monitor: 'Institutional Trust', details: 'Dropped 8 pts in 6h — August 4 Justice account thread reached 12,400 engagements on judiciary obstruction', status: 'resolved' as const },
  { date: 'Feb 19', type: 'Sentiment Flip', monitor: 'MITAI & Tech Policy', details: 'Flipped from +14 to −3 after 68% of gov employees surveyed said their ministry is "not ready" for digital transformation', status: 'resolved' as const },
  { date: 'Feb 16', type: 'Velocity Spike', monitor: 'Institutional Trust', details: 'Volume surged 4.2× — Information International poll: only 11% of Lebanese trust public institutions (6% among 18-30)', status: 'dismissed' as const },
  { date: 'Feb 12', type: 'Polarization', monitor: 'Digital Government', details: 'Biometric ID debate: privacy camp vs efficiency camp gap widened 20 pts after Amnesty flagged missing data retention policy', status: 'resolved' as const },
  { date: 'Feb 8', type: 'Sentiment Flip', monitor: 'Digital Government', details: 'Majority shifted positive after MITAI land registry pilot discovered 340 duplicate registrations in Metn district', status: 'expired' as const },
]

interface AlertRule { id: string; monitor: string; type: string; threshold: string; channel: string; active: boolean }

const INITIAL_RULES: AlertRule[] = [
  { id: '1', monitor: 'Institutional Trust', type: 'Velocity Spike', threshold: '2.0×', channel: 'Email', active: true },
  { id: '2', monitor: 'MITAI & Tech Policy', type: 'Sentiment Flip', threshold: '—', channel: 'Email + Slack Webhook', active: true },
  { id: '3', monitor: 'Digital Government', type: 'Polarization Shift', threshold: '15 pts', channel: 'Email', active: true },
]

const SEV_DOT = { critical: 'bg-red-500', warning: 'bg-amber-500' }
const STATUS_STYLE = { resolved: 'bg-emerald-50 text-emerald-600', dismissed: 'bg-gray-100 text-gray-500', expired: 'bg-gray-100 text-gray-400' }

export default function AlertsPage() {
  const [rules, setRules] = useState(INITIAL_RULES)
  const [dismissed, setDismissed] = useState<Set<string>>(new Set())
  const [dialogOpen, setDialogOpen] = useState(false)
  const [newRule, setNewRule] = useState({ monitor: '', type: '', threshold: '', channel: '' })

  const visible = ACTIVE_ALERTS.filter((a) => !dismissed.has(a.id))

  function saveRule() {
    if (!newRule.monitor || !newRule.type || !newRule.channel) return
    setRules((p) => [...p, { id: crypto.randomUUID(), monitor: newRule.monitor, type: newRule.type, threshold: newRule.threshold || '—', channel: newRule.channel === 'both' ? 'Email + Webhook' : newRule.channel === 'email' ? 'Email' : 'Webhook', active: true }])
    setNewRule({ monitor: '', type: '', threshold: '', channel: '' }); setDialogOpen(false)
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
          <DialogContent className="rounded-[16px] border-gray-200">
            <DialogHeader><DialogTitle className="text-[14px] font-semibold">New Alert Rule</DialogTitle></DialogHeader>
            <div className="space-y-3 py-1">
              <div className="space-y-1.5">
                <Label className="text-[13px]">Monitor</Label>
                <Select value={newRule.monitor} onValueChange={(v) => setNewRule((p) => ({ ...p, monitor: v }))}>
                  <SelectTrigger className="rounded-[10px] text-[13px]"><SelectValue placeholder="Select" /></SelectTrigger>
                  <SelectContent>
                    {['Institutional Trust', 'MITAI & Tech Policy', 'Digital Government'].map((m) => <SelectItem key={m} value={m}>{m}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-[13px]">Type</Label>
                <Select value={newRule.type} onValueChange={(v) => setNewRule((p) => ({ ...p, type: v }))}>
                  <SelectTrigger className="rounded-[10px] text-[13px]"><SelectValue placeholder="Select" /></SelectTrigger>
                  <SelectContent>
                    {['Velocity Spike', 'Polarization Shift', 'Sentiment Flip'].map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-[13px]">Threshold</Label>
                <Input placeholder="e.g. 2.0×" value={newRule.threshold} onChange={(e) => setNewRule((p) => ({ ...p, threshold: e.target.value }))} className="rounded-[10px] text-[13px]" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-[13px]">Channel</Label>
                <Select value={newRule.channel} onValueChange={(v) => setNewRule((p) => ({ ...p, channel: v }))}>
                  <SelectTrigger className="rounded-[10px] text-[13px]"><SelectValue placeholder="Select" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="email">Email</SelectItem><SelectItem value="webhook">Webhook</SelectItem><SelectItem value="both">Both</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <button onClick={saveRule} className="px-4 py-[7px] rounded-[10px] bg-gray-900 text-white text-[13px] font-medium hover:bg-gray-800 transition-colors">Save Rule</button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </PageHeader>

      <div className="flex-1 overflow-y-auto px-6 py-4 space-y-5">
        {/* Active */}
        <div>
          <SectionHeader label="Active Alerts" />
          <div className="rounded-[12px] border border-gray-100 overflow-hidden">
            {visible.length === 0 ? (
              <div className="px-4 py-6 text-center text-[13px] text-gray-400">No active alerts — all clear.</div>
            ) : visible.map((a, i) => (
              <div key={a.id} className={`flex items-center gap-3 px-4 py-2.5 ${i > 0 ? 'border-t border-gray-100' : ''} transition-colors ${a.type === 'Velocity Spike' ? 'bg-red-50/30 hover:bg-red-50/50' : 'hover:bg-gray-50/50'}`}>
                <span className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${a.severity === 'critical' ? 'animate-pulse' : ''} ${SEV_DOT[a.severity]}`} />
                <span className="text-[13px] font-medium text-gray-900 flex-shrink-0">{a.type}</span>
                <span className="text-[13px] text-gray-500 flex-1 truncate">{a.monitor} — {a.summary}</span>
                <span className="text-[10px] font-mono text-gray-300 flex-shrink-0">{a.timeAgo}</span>
                <button className="text-[11px] text-gray-400 hover:text-gray-600 transition-colors" onClick={() => setDismissed((p) => new Set(p).add(a.id))}>Dismiss</button>
                <button className="text-gray-300 hover:text-gray-500 transition-colors"><ExternalLink size={13} /></button>
              </div>
            ))}
          </div>
        </div>

        {/* History */}
        <div>
          <SectionHeader label="History" />
          <div className="rounded-[12px] border border-gray-100 overflow-hidden">
            <table className="w-full">
              <thead>
                <tr className="text-[10px] font-semibold text-gray-400 uppercase tracking-[0.06em] border-b border-gray-100">
                  <th className="py-2 px-4 text-left">Date</th>
                  <th className="py-2 px-2 text-left">Type</th>
                  <th className="py-2 px-2 text-left">Monitor</th>
                  <th className="py-2 px-2 text-left">Details</th>
                  <th className="py-2 px-2 text-left">Status</th>
                </tr>
              </thead>
              <tbody>
                {ALERT_HISTORY.map((r, i) => (
                  <tr key={i} className="border-b border-gray-50 last:border-0 hover:bg-gray-50/50 transition-colors">
                    <td className="py-2 px-4 text-[12px] text-gray-400">{r.date}</td>
                    <td className="py-2 px-2 text-[13px] font-medium text-gray-900">{r.type}</td>
                    <td className="py-2 px-2 text-[12px] text-gray-500">{r.monitor}</td>
                    <td className="py-2 px-2 text-[12px] text-gray-400 max-w-[200px] truncate">{r.details}</td>
                    <td className="py-2 px-2"><span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${STATUS_STYLE[r.status]}`}>{r.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Config */}
        <div>
          <SectionHeader label="Configuration" />
          <div className="rounded-[12px] border border-gray-100 overflow-hidden">
            <table className="w-full">
              <thead>
                <tr className="text-[10px] font-semibold text-gray-400 uppercase tracking-[0.06em] border-b border-gray-100">
                  <th className="py-2 px-4 text-left">Monitor</th>
                  <th className="py-2 px-2 text-left">Type</th>
                  <th className="py-2 px-2 text-left">Threshold</th>
                  <th className="py-2 px-2 text-left">Channel</th>
                  <th className="py-2 px-2 text-left">Status</th>
                  <th className="py-2 px-2 text-right" />
                </tr>
              </thead>
              <tbody>
                {rules.map((r) => (
                  <tr key={r.id} className="border-b border-gray-50 last:border-0 hover:bg-gray-50/50 transition-colors">
                    <td className="py-2 px-4 text-[13px] font-medium text-gray-900">{r.monitor}</td>
                    <td className="py-2 px-2 text-[12px] text-gray-500">{r.type}</td>
                    <td className="py-2 px-2 text-[12px] tabular-nums text-gray-500">{r.threshold}</td>
                    <td className="py-2 px-2 text-[12px] text-gray-500">{r.channel}</td>
                    <td className="py-2 px-2"><span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${r.active ? 'bg-emerald-50 text-emerald-600' : 'bg-gray-100 text-gray-400'}`}>{r.active ? 'Active' : 'Paused'}</span></td>
                    <td className="py-2 px-2 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button className="p-1 rounded-lg hover:bg-gray-100 transition-colors"><Pencil size={13} className="text-gray-400" /></button>
                        <button className="p-1 rounded-lg hover:bg-red-50 transition-colors" onClick={() => setRules((p) => p.filter((x) => x.id !== r.id))}><Trash2 size={13} className="text-red-400" /></button>
                      </div>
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
