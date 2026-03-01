'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { FileDown, Calendar, FileText } from 'lucide-react'

const POLLS = [
  { id: 'p1', title: 'Trust in Lebanese public institutions' },
  { id: 'p2', title: 'Sentiment toward MITAI initiatives' },
  { id: 'p3', title: 'Public opinion on electoral reform' },
  { id: 'p4', title: 'Infrastructure spending priorities' },
  { id: 'p5', title: 'Digital transformation readiness' },
  { id: 'p6', title: 'Diaspora engagement and trust' },
  { id: 'p7', title: 'Tech talent retention in Lebanon' },
  { id: 'p8', title: 'Economic recovery sentiment' },
] as const

interface ScheduledReport {
  id: string
  label: string
  detail: string
  enabled: boolean
}

const INITIAL_SCHEDULES: ScheduledReport[] = [
  { id: 's1', label: 'Weekly sentiment digest', detail: 'PDF, Mondays', enabled: true },
  { id: 's2', label: 'Daily data dump', detail: 'JSON, webhook', enabled: false },
]

export default function ExportPage(): React.ReactElement {
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [format, setFormat] = useState<string>('csv')
  const [schedules, setSchedules] = useState(INITIAL_SCHEDULES)

  function togglePoll(id: string) {
    setSelected((prev) => { const next = new Set(prev); next.has(id) ? next.delete(id) : next.add(id); return next })
  }
  function toggleAll() { selected.size === POLLS.length ? setSelected(new Set()) : setSelected(new Set(POLLS.map((p) => p.id))) }
  function toggleSchedule(id: string) { setSchedules((prev) => prev.map((s) => (s.id === id ? { ...s, enabled: !s.enabled } : s))) }

  return (
    <div className="px-6 py-5 space-y-5">
      <h1 className="text-sm font-semibold text-[#111827]">Export</h1>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Quick Export */}
        <div className="rounded-xl border border-[#e5e7eb] bg-white p-4 space-y-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <FileDown className="size-3.5 text-[#9ca3af]" />
              <span className="text-[13px] font-semibold text-[#111827]">Quick Export</span>
            </div>
            <p className="text-[11px] text-[#9ca3af]">Select polls and choose a format.</p>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label className="text-[13px]">Polls</Label>
              <button onClick={toggleAll} className="text-[11px] text-[#9ca3af] hover:text-[#6b7280]">
                {selected.size === POLLS.length ? 'Deselect all' : 'Select all'}
              </button>
            </div>
            <div className="rounded-lg border border-[#e5e7eb] p-2.5 space-y-2">
              {POLLS.map((poll) => (
                <label key={poll.id} className="flex items-center gap-2.5 cursor-pointer">
                  <Checkbox checked={selected.has(poll.id)} onCheckedChange={() => togglePoll(poll.id)} />
                  <span className="text-[13px] text-[#6b7280]">{poll.title}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-[13px]">Format</Label>
            <Select value={format} onValueChange={setFormat}>
              <SelectTrigger className="rounded-lg text-[13px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="csv">CSV</SelectItem>
                <SelectItem value="json">JSON</SelectItem>
                <SelectItem value="pdf">PDF</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <Button className="w-full rounded-lg text-[13px]" disabled={selected.size === 0}>
            <FileDown className="size-3.5" />
            Download {selected.size > 0 ? `${selected.size} poll${selected.size > 1 ? 's' : ''}` : ''}
            {selected.size > 0 && (
              <Badge variant="secondary" className="ml-1 rounded-full text-[10px] uppercase">{format}</Badge>
            )}
          </Button>
        </div>

        {/* Scheduled */}
        <div className="rounded-xl border border-[#e5e7eb] bg-white p-4 space-y-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Calendar className="size-3.5 text-[#9ca3af]" />
              <span className="text-[13px] font-semibold text-[#111827]">Scheduled Reports</span>
            </div>
            <p className="text-[11px] text-[#9ca3af]">Automated exports on recurring schedule.</p>
          </div>

          {schedules.map((s) => (
            <div key={s.id} className="flex items-center justify-between rounded-lg border border-[#e5e7eb] p-3">
              <div>
                <p className="text-[13px] font-medium text-[#111827]">{s.label}</p>
                <p className="text-[11px] text-[#9ca3af]">{s.detail}</p>
              </div>
              <button
                role="switch"
                aria-checked={s.enabled}
                onClick={() => toggleSchedule(s.id)}
                className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full transition-colors ${s.enabled ? 'bg-emerald-500' : 'bg-gray-200'}`}
              >
                <span className={`block size-4 rounded-full bg-white shadow-sm transition-transform ${s.enabled ? 'translate-x-[18px]' : 'translate-x-0.5'}`} />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* PDF Preview */}
      <div className="rounded-xl border border-[#e5e7eb] bg-white p-4">
        <div className="flex items-center gap-2 mb-3">
          <FileText className="size-3.5 text-[#9ca3af]" />
          <span className="text-[13px] font-semibold text-[#111827]">PDF Report Preview</span>
        </div>
        <div className="relative mx-auto max-w-2xl rounded-lg border border-[#e5e7eb] bg-white overflow-hidden">
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none select-none">
            <span className="text-[72px] font-bold text-red-500/[0.04] -rotate-30 tracking-widest">CONFIDENTIAL</span>
          </div>
          <div className="relative p-6 space-y-5">
            <div className="flex items-start justify-between border-b border-[#e5e7eb] pb-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <div className="flex h-6 w-6 items-center justify-center rounded-md bg-emerald-600">
                    <span className="text-[9px] font-bold text-white">S</span>
                  </div>
                  <span className="text-[13px] font-semibold text-[#111827]">SAUT</span>
                  <span className="rounded-full border border-[#e5e7eb] px-2 py-0.5 text-[10px] text-[#9ca3af]">Enterprise</span>
                </div>
                <h2 className="text-[15px] font-semibold text-[#111827] mt-2">Weekly Sentiment Report</h2>
                <p className="text-[11px] text-[#9ca3af]">MITAI — Ministry of Technology & AI</p>
              </div>
              <div className="text-right text-[11px] text-[#9ca3af]">
                <p>Feb 28, 2026</p>
                <p>Feb 21 — Feb 28</p>
              </div>
            </div>
            <div className="grid grid-cols-4 gap-3">
              {[{ label: 'Monitors', value: '6' }, { label: 'Posts', value: '4,040' }, { label: 'Sentiment', value: '54' }, { label: 'Alerts', value: '3' }].map((s) => (
                <div key={s.label} className="rounded-lg border border-[#e5e7eb] p-2.5 text-center">
                  <p className="text-[15px] font-semibold text-[#111827] tabular-nums">{s.value}</p>
                  <p className="text-[10px] text-[#9ca3af]">{s.label}</p>
                </div>
              ))}
            </div>
            <div className="h-20 rounded-lg border border-[#e5e7eb] bg-[#fafafa] flex items-end gap-1 p-2.5">
              {[38, 42, 45, 40, 52, 56, 54].map((v, i) => (
                <div key={i} className="flex-1 flex flex-col items-center gap-0.5">
                  <div className="w-full rounded-sm bg-emerald-500/80" style={{ height: `${v}%` }} />
                  <span className="text-[8px] text-[#9ca3af] tabular-nums">{v}</span>
                </div>
              ))}
            </div>
            <div className="flex items-center justify-between border-t border-[#e5e7eb] pt-3 text-[10px] text-[#9ca3af]">
              <span>© 2026 SAUT · Confidential</span>
              <span>Page 1 of 3</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
