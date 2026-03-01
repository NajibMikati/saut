'use client'

import { useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Bell, Plus, ExternalLink, Trash2, Pencil } from 'lucide-react'

const ACTIVE_ALERTS = [
  {
    id: '1',
    type: 'Velocity Spike',
    severity: 'critical' as const,
    monitor: 'Trust in Lebanese public institutions',
    summary: 'Sentiment dropped 12 points in 4 hours',
    timeAgo: '2h ago',
  },
  {
    id: '2',
    type: 'Polarization Shift',
    severity: 'warning' as const,
    monitor: 'Sentiment toward MITAI initiatives',
    summary: 'Opinion splitting: 42% support vs 38% oppose',
    timeAgo: '6h ago',
  },
] as const

const ALERT_HISTORY = [
  { date: 'Feb 27, 2026', type: 'Velocity Spike', monitor: 'Public Trust Index', details: 'Sentiment dropped 8 pts in 6h', status: 'resolved' as const },
  { date: 'Feb 25, 2026', type: 'Sentiment Flip', monitor: 'MITAI Sentiment', details: 'Net sentiment flipped +14 to −3', status: 'resolved' as const },
  { date: 'Feb 22, 2026', type: 'Velocity Spike', monitor: 'Public Trust Index', details: 'Volume surged 4.2× baseline', status: 'dismissed' as const },
  { date: 'Feb 18, 2026', type: 'Polarization Shift', monitor: 'Electoral Reform', details: 'Support/oppose gap widened 20 pts', status: 'resolved' as const },
  { date: 'Feb 14, 2026', type: 'Sentiment Flip', monitor: 'Infrastructure', details: 'Majority shifted oppose → support', status: 'expired' as const },
] as const

interface AlertRule {
  id: string
  monitor: string
  type: string
  threshold: string
  channel: string
  active: boolean
}

const INITIAL_RULES: AlertRule[] = [
  { id: '1', monitor: 'Public Trust', type: 'Velocity Spike', threshold: '2.0×', channel: 'Email', active: true },
  { id: '2', monitor: 'MITAI Sentiment', type: 'Sentiment Flip', threshold: '—', channel: 'Email + Webhook', active: true },
]

const SEVERITY_DOT = { critical: 'bg-red-500', warning: 'bg-amber-500' } as const
const STATUS_STYLE = {
  resolved: 'bg-emerald-50 text-emerald-700',
  dismissed: 'bg-gray-100 text-gray-600',
  expired: 'bg-gray-100 text-gray-500',
} as const

export default function AlertsPage(): React.ReactElement {
  const [rules, setRules] = useState<AlertRule[]>(INITIAL_RULES)
  const [dismissed, setDismissed] = useState<Set<string>>(new Set())
  const [dialogOpen, setDialogOpen] = useState(false)
  const [newRule, setNewRule] = useState({ monitor: '', type: '', threshold: '', channel: '', webhookUrl: '' })

  function handleDismiss(id: string) { setDismissed((prev) => new Set(prev).add(id)) }
  function handleDeleteRule(id: string) { setRules((prev) => prev.filter((r) => r.id !== id)) }
  function handleSaveRule() {
    if (!newRule.monitor || !newRule.type || !newRule.channel) return
    const rule: AlertRule = {
      id: crypto.randomUUID(),
      monitor: newRule.monitor,
      type: newRule.type,
      threshold: newRule.threshold || '—',
      channel: newRule.channel === 'both' ? 'Email + Webhook' : newRule.channel === 'email' ? 'Email' : 'Webhook',
      active: true,
    }
    setRules((prev) => [...prev, rule])
    setNewRule({ monitor: '', type: '', threshold: '', channel: '', webhookUrl: '' })
    setDialogOpen(false)
  }

  const visibleAlerts = ACTIVE_ALERTS.filter((a) => !dismissed.has(a.id))
  const showWebhookField = newRule.channel === 'webhook' || newRule.channel === 'both'

  return (
    <div className="px-6 py-5 space-y-5">
      <h1 className="text-sm font-semibold text-[#111827]">Alerts</h1>

      {/* Active alerts */}
      <div className="rounded-xl border border-[#e5e7eb] bg-white overflow-hidden">
        <div className="px-4 py-2.5 border-b border-[#e5e7eb]">
          <span className="text-[11px] font-medium uppercase tracking-wider text-[#9ca3af]">Active Alerts</span>
        </div>
        {visibleAlerts.length === 0 ? (
          <div className="px-4 py-6 text-center text-[13px] text-[#9ca3af]">No active alerts — all clear.</div>
        ) : (
          visibleAlerts.map((alert, i) => (
            <div
              key={alert.id}
              className={`flex items-center gap-3 px-4 py-2.5 ${i > 0 ? 'border-t border-[#e5e7eb]' : ''} hover:bg-[#f9fafb] transition-colors`}
            >
              <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${SEVERITY_DOT[alert.severity]}`} />
              <span className="text-[13px] font-medium text-[#111827] shrink-0">{alert.type}</span>
              <span className="text-[13px] text-[#6b7280] flex-1 min-w-0 truncate">{alert.monitor} — {alert.summary}</span>
              <span className="text-[11px] text-[#9ca3af] shrink-0">{alert.timeAgo}</span>
              <Button variant="ghost" size="sm" className="text-[11px] rounded-lg h-7 px-2 shrink-0" onClick={() => handleDismiss(alert.id)}>
                Dismiss
              </Button>
              <Button variant="outline" size="sm" className="text-[11px] rounded-lg h-7 px-2 shrink-0">
                <ExternalLink className="size-3" />
              </Button>
            </div>
          ))
        )}
      </div>

      {/* Alert history */}
      <div className="rounded-xl border border-[#e5e7eb] bg-white overflow-hidden">
        <div className="px-4 py-2.5 border-b border-[#e5e7eb]">
          <span className="text-[11px] font-medium uppercase tracking-wider text-[#9ca3af]">History</span>
        </div>
        <table className="w-full">
          <thead>
            <tr className="border-b border-[#e5e7eb] text-[11px] font-medium uppercase tracking-wider text-[#9ca3af]">
              <th className="py-2 px-4 text-left">Date</th>
              <th className="py-2 px-3 text-left">Type</th>
              <th className="py-2 px-3 text-left">Monitor</th>
              <th className="py-2 px-3 text-left">Details</th>
              <th className="py-2 px-3 text-left">Status</th>
            </tr>
          </thead>
          <tbody>
            {ALERT_HISTORY.map((row, i) => (
              <tr key={i} className="border-b border-[#e5e7eb] last:border-0 hover:bg-[#f9fafb] transition-colors">
                <td className="py-2 px-4 text-[13px] text-[#9ca3af]">{row.date}</td>
                <td className="py-2 px-3 text-[13px] font-medium text-[#111827]">{row.type}</td>
                <td className="py-2 px-3 text-[13px] text-[#6b7280]">{row.monitor}</td>
                <td className="py-2 px-3 text-[13px] text-[#6b7280] max-w-[220px] truncate">{row.details}</td>
                <td className="py-2 px-3">
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${STATUS_STYLE[row.status]}`}>
                    {row.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Alert configuration */}
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-medium uppercase tracking-wider text-[#9ca3af]">Configuration</span>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button size="sm" className="rounded-lg text-[13px] h-8">
              <Plus className="size-3.5 mr-1" />
              New Rule
            </Button>
          </DialogTrigger>
          <DialogContent className="rounded-xl">
            <DialogHeader>
              <DialogTitle className="text-sm font-semibold">New Alert Rule</DialogTitle>
            </DialogHeader>
            <div className="space-y-3 py-1">
              <div className="space-y-1.5">
                <Label className="text-[13px]">Monitor</Label>
                <Select value={newRule.monitor} onValueChange={(v) => setNewRule((p) => ({ ...p, monitor: v }))}>
                  <SelectTrigger className="rounded-lg text-[13px]"><SelectValue placeholder="Select monitor" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Public Trust">Public Trust</SelectItem>
                    <SelectItem value="MITAI Sentiment">MITAI Sentiment</SelectItem>
                    <SelectItem value="Electoral Reform">Electoral Reform</SelectItem>
                    <SelectItem value="Infrastructure">Infrastructure</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-[13px]">Type</Label>
                <Select value={newRule.type} onValueChange={(v) => setNewRule((p) => ({ ...p, type: v }))}>
                  <SelectTrigger className="rounded-lg text-[13px]"><SelectValue placeholder="Select type" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Velocity Spike">Velocity Spike</SelectItem>
                    <SelectItem value="Polarization Shift">Polarization Shift</SelectItem>
                    <SelectItem value="Sentiment Flip">Sentiment Flip</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-[13px]">Threshold</Label>
                <Input placeholder="e.g. 2.0×" value={newRule.threshold} onChange={(e) => setNewRule((p) => ({ ...p, threshold: e.target.value }))} className="rounded-lg text-[13px]" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-[13px]">Channel</Label>
                <Select value={newRule.channel} onValueChange={(v) => setNewRule((p) => ({ ...p, channel: v }))}>
                  <SelectTrigger className="rounded-lg text-[13px]"><SelectValue placeholder="Select channel" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="email">Email</SelectItem>
                    <SelectItem value="webhook">Webhook</SelectItem>
                    <SelectItem value="both">Email + Webhook</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {showWebhookField && (
                <div className="space-y-1.5">
                  <Label className="text-[13px]">Webhook URL</Label>
                  <Input placeholder="https://…" value={newRule.webhookUrl} onChange={(e) => setNewRule((p) => ({ ...p, webhookUrl: e.target.value }))} className="rounded-lg text-[13px]" />
                </div>
              )}
            </div>
            <DialogFooter>
              <Button onClick={handleSaveRule} className="rounded-lg text-[13px]">Save Rule</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <div className="rounded-xl border border-[#e5e7eb] bg-white overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b border-[#e5e7eb] text-[11px] font-medium uppercase tracking-wider text-[#9ca3af]">
              <th className="py-2 px-4 text-left">Monitor</th>
              <th className="py-2 px-3 text-left">Type</th>
              <th className="py-2 px-3 text-left">Threshold</th>
              <th className="py-2 px-3 text-left">Channel</th>
              <th className="py-2 px-3 text-left">Status</th>
              <th className="py-2 px-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {rules.map((rule) => (
              <tr key={rule.id} className="border-b border-[#e5e7eb] last:border-0 hover:bg-[#f9fafb] transition-colors">
                <td className="py-2 px-4 text-[13px] font-medium text-[#111827]">{rule.monitor}</td>
                <td className="py-2 px-3 text-[13px] text-[#6b7280]">{rule.type}</td>
                <td className="py-2 px-3 text-[13px] tabular-nums text-[#6b7280]">{rule.threshold}</td>
                <td className="py-2 px-3 text-[13px] text-[#6b7280]">{rule.channel}</td>
                <td className="py-2 px-3">
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                    rule.active ? 'bg-emerald-50 text-emerald-700' : 'bg-gray-100 text-gray-500'
                  }`}>
                    {rule.active ? 'Active' : 'Paused'}
                  </span>
                </td>
                <td className="py-2 px-3 text-right">
                  <div className="flex items-center justify-end gap-1">
                    <button className="p-1 rounded-lg hover:bg-[#f3f4f6] transition-colors">
                      <Pencil className="size-3.5 text-[#9ca3af]" />
                    </button>
                    <button className="p-1 rounded-lg hover:bg-red-50 transition-colors" onClick={() => handleDeleteRule(rule.id)}>
                      <Trash2 className="size-3.5 text-red-400" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {rules.length === 0 && (
              <tr>
                <td colSpan={6} className="text-center py-6 text-[13px] text-[#9ca3af]">No alert rules configured.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
