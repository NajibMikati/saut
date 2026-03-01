'use client'

import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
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
import { AlertTriangle, Bell, Plus, ExternalLink, Trash2, Pencil } from 'lucide-react'

const ACTIVE_ALERTS = [
  {
    id: '1',
    type: 'Velocity Spike',
    severity: 'critical' as const,
    monitor: 'Trust in Lebanese public institutions',
    summary: 'Sentiment dropped 12 points in 4 hours',
    detail: 'Velocity: 3.1× baseline · Confidence: 91%',
    timeAgo: '2h ago',
  },
  {
    id: '2',
    type: 'Polarization Shift',
    severity: 'warning' as const,
    monitor: 'Sentiment toward MITAI initiatives',
    summary: 'Opinion splitting: 42% support vs 38% oppose',
    detail: 'Gap widened 15 points in 12 hours',
    timeAgo: '6h ago',
  },
] as const

const ALERT_HISTORY = [
  { date: 'Feb 27, 2026', type: 'Velocity Spike', monitor: 'Public Trust Index', details: 'Sentiment dropped 8 pts in 6 hours', status: 'resolved' as const },
  { date: 'Feb 25, 2026', type: 'Sentiment Flip', monitor: 'MITAI Sentiment', details: 'Net sentiment flipped from +14 to −3', status: 'resolved' as const },
  { date: 'Feb 22, 2026', type: 'Velocity Spike', monitor: 'Public Trust Index', details: 'Post volume surged 4.2× baseline', status: 'dismissed' as const },
  { date: 'Feb 18, 2026', type: 'Polarization Shift', monitor: 'Electoral Reform Opinion', details: 'Support/oppose gap widened 20 pts', status: 'resolved' as const },
  { date: 'Feb 14, 2026', type: 'Sentiment Flip', monitor: 'Infrastructure Spending', details: 'Majority shifted from oppose to support', status: 'expired' as const },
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

const SEVERITY_STYLES = {
  critical: 'border-l-red-500 bg-red-500/5',
  warning: 'border-l-amber-500 bg-amber-500/5',
} as const

const SEVERITY_DOT = {
  critical: 'bg-red-500',
  warning: 'bg-amber-500',
} as const

const STATUS_VARIANT = {
  resolved: 'secondary',
  dismissed: 'outline',
  expired: 'outline',
} as const

export default function AlertsPage(): React.ReactElement {
  const [rules, setRules] = useState<AlertRule[]>(INITIAL_RULES)
  const [dismissed, setDismissed] = useState<Set<string>>(new Set())
  const [dialogOpen, setDialogOpen] = useState(false)
  const [newRule, setNewRule] = useState({
    monitor: '',
    type: '',
    threshold: '',
    channel: '',
    webhookUrl: '',
  })

  function handleDismiss(id: string): void {
    setDismissed((prev) => new Set(prev).add(id))
  }

  function handleDeleteRule(id: string): void {
    setRules((prev) => prev.filter((r) => r.id !== id))
  }

  function handleSaveRule(): void {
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
    <div className="space-y-8">
      {/* Page header */}
      <div className="flex items-center gap-3">
        <Bell className="size-5 text-zinc-400" />
        <h1 className="text-2xl font-semibold tracking-tight">Alerts</h1>
      </div>

      {/* Active Alerts */}
      <section className="space-y-4">
        <h2 className="text-lg font-medium text-zinc-300">Active Alerts</h2>
        {visibleAlerts.length === 0 ? (
          <Card>
            <CardContent className="py-8 text-center text-sm text-muted-foreground">
              No active alerts — all clear.
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {visibleAlerts.map((alert) => (
              <Card
                key={alert.id}
                className={`border-l-4 ${SEVERITY_STYLES[alert.severity]}`}
              >
                <CardContent className="py-4 space-y-3">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-center gap-2.5">
                      <span className={`size-2.5 shrink-0 rounded-full ${SEVERITY_DOT[alert.severity]}`} />
                      <span className="font-medium text-sm">{alert.type}</span>
                      <span className="text-xs text-muted-foreground">{alert.timeAgo}</span>
                    </div>
                    <AlertTriangle className={`size-4 shrink-0 ${alert.severity === 'critical' ? 'text-red-500' : 'text-amber-500'}`} />
                  </div>

                  <div className="pl-5 space-y-1">
                    <p className="text-xs text-muted-foreground">
                      Monitor: <span className="text-zinc-300">{alert.monitor}</span>
                    </p>
                    <p className="text-sm text-zinc-200">{alert.summary}</p>
                    <p className="text-xs text-muted-foreground">{alert.detail}</p>
                  </div>

                  <div className="flex items-center gap-2 pl-5 pt-1">
                    <Button variant="outline" size="sm">
                      <ExternalLink className="size-3.5" />
                      View Monitor
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDismiss(alert.id)}
                    >
                      Dismiss
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* Alert History */}
      <section className="space-y-4">
        <h2 className="text-lg font-medium text-zinc-300">Alert History</h2>
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Monitor</TableHead>
                  <TableHead className="hidden sm:table-cell">Details</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {ALERT_HISTORY.map((row, i) => (
                  <TableRow key={i}>
                    <TableCell className="text-muted-foreground">{row.date}</TableCell>
                    <TableCell>{row.type}</TableCell>
                    <TableCell>{row.monitor}</TableCell>
                    <TableCell className="hidden sm:table-cell text-muted-foreground max-w-[260px] truncate">
                      {row.details}
                    </TableCell>
                    <TableCell>
                      <Badge variant={STATUS_VARIANT[row.status]} className="capitalize">
                        {row.status}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </section>

      {/* Alert Configuration */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-medium text-zinc-300">Alert Configuration</h2>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button size="sm">
                <Plus className="size-4" />
                Create New Alert Rule
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>New Alert Rule</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 py-2">
                <div className="space-y-2">
                  <Label>Monitor</Label>
                  <Select
                    value={newRule.monitor}
                    onValueChange={(v) => setNewRule((p) => ({ ...p, monitor: v }))}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Select monitor" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Public Trust">Public Trust</SelectItem>
                      <SelectItem value="MITAI Sentiment">MITAI Sentiment</SelectItem>
                      <SelectItem value="Electoral Reform Opinion">Electoral Reform Opinion</SelectItem>
                      <SelectItem value="Infrastructure Spending">Infrastructure Spending</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Alert Type</Label>
                  <Select
                    value={newRule.type}
                    onValueChange={(v) => setNewRule((p) => ({ ...p, type: v }))}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Select type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Velocity Spike">Velocity Spike</SelectItem>
                      <SelectItem value="Polarization Shift">Polarization Shift</SelectItem>
                      <SelectItem value="Sentiment Flip">Sentiment Flip</SelectItem>
                      <SelectItem value="New Voices">New Voices</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Threshold</Label>
                  <Input
                    placeholder="e.g. 2.0×"
                    value={newRule.threshold}
                    onChange={(e) => setNewRule((p) => ({ ...p, threshold: e.target.value }))}
                  />
                </div>

                <div className="space-y-2">
                  <Label>Channel</Label>
                  <Select
                    value={newRule.channel}
                    onValueChange={(v) => setNewRule((p) => ({ ...p, channel: v }))}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Select channel" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="email">Email</SelectItem>
                      <SelectItem value="webhook">Webhook</SelectItem>
                      <SelectItem value="both">Email + Webhook</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {showWebhookField && (
                  <div className="space-y-2">
                    <Label>Webhook URL</Label>
                    <Input
                      placeholder="https://your-endpoint.com/webhook"
                      value={newRule.webhookUrl}
                      onChange={(e) => setNewRule((p) => ({ ...p, webhookUrl: e.target.value }))}
                    />
                  </div>
                )}
              </div>
              <DialogFooter>
                <Button onClick={handleSaveRule}>Save Rule</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>

        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Monitor</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Threshold</TableHead>
                  <TableHead className="hidden sm:table-cell">Channel</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rules.map((rule) => (
                  <TableRow key={rule.id}>
                    <TableCell>{rule.monitor}</TableCell>
                    <TableCell>{rule.type}</TableCell>
                    <TableCell className="tabular-nums">{rule.threshold}</TableCell>
                    <TableCell className="hidden sm:table-cell">{rule.channel}</TableCell>
                    <TableCell>
                      <Badge variant={rule.active ? 'default' : 'outline'}>
                        {rule.active ? 'Active' : 'Paused'}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button variant="ghost" size="icon-xs">
                          <Pencil className="size-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-xs"
                          onClick={() => handleDeleteRule(rule.id)}
                        >
                          <Trash2 className="size-3.5 text-red-400" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
                {rules.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center text-muted-foreground py-6">
                      No alert rules configured.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </section>
    </div>
  )
}
