'use client'

import { useState } from 'react'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { FileDown, Calendar, FileText } from 'lucide-react'
import { PageHeader, SectionHeader } from '@/components/dashboard/ui'

const POLLS = [
  { id: 'p1', title: 'Trust in Lebanese public institutions' },
  { id: 'p2', title: 'Sentiment toward MITAI initiatives' },
  { id: 'p3', title: 'Public opinion on electoral reform' },
  { id: 'p4', title: 'Infrastructure spending priorities' },
  { id: 'p5', title: 'Digital transformation readiness' },
  { id: 'p6', title: 'Diaspora engagement and trust' },
  { id: 'p7', title: 'Tech talent retention in Lebanon' },
  { id: 'p8', title: 'Economic recovery sentiment' },
]

interface Schedule { id: string; label: string; detail: string; enabled: boolean }

export default function ExportPage() {
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [format, setFormat] = useState('csv')
  const [schedules, setSchedules] = useState<Schedule[]>([
    { id: 's1', label: 'Weekly sentiment digest', detail: 'PDF, Mondays', enabled: true },
    { id: 's2', label: 'Daily data dump', detail: 'JSON, webhook', enabled: false },
  ])

  function togglePoll(id: string) { setSelected((p) => { const n = new Set(p); n.has(id) ? n.delete(id) : n.add(id); return n }) }
  function toggleAll() { selected.size === POLLS.length ? setSelected(new Set()) : setSelected(new Set(POLLS.map((p) => p.id))) }

  return (
    <div className="flex flex-col h-full">
      <PageHeader title="Export" />
      <div className="flex-1 overflow-y-auto px-6 py-4 space-y-5">
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-[12px] border border-gray-100 p-4 space-y-4">
            <div className="flex items-center gap-2"><FileDown size={14} className="text-gray-400" /><span className="text-[13px] font-semibold text-gray-900">Quick Export</span></div>
            <div className="space-y-2">
              <div className="flex items-center justify-between"><Label className="text-[13px]">Polls</Label><button onClick={toggleAll} className="text-[11px] text-gray-400 hover:text-gray-600">{selected.size === POLLS.length ? 'Deselect all' : 'Select all'}</button></div>
              <div className="rounded-[10px] border border-gray-200 p-2.5 space-y-2">
                {POLLS.map((p) => <label key={p.id} className="flex items-center gap-2.5 cursor-pointer"><Checkbox checked={selected.has(p.id)} onCheckedChange={() => togglePoll(p.id)} /><span className="text-[13px] text-gray-600">{p.title}</span></label>)}
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-[13px]">Format</Label>
              <Select value={format} onValueChange={setFormat}><SelectTrigger className="rounded-[10px] text-[13px]"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="csv">CSV</SelectItem><SelectItem value="json">JSON</SelectItem><SelectItem value="pdf">PDF</SelectItem></SelectContent></Select>
            </div>
            <button className="w-full flex items-center justify-center gap-1.5 py-[8px] rounded-[10px] bg-gray-900 text-white text-[13px] font-medium hover:bg-gray-800 transition-colors disabled:opacity-40" disabled={selected.size === 0}>
              <FileDown size={14} />Download {selected.size > 0 ? `${selected.size} poll${selected.size > 1 ? 's' : ''}` : ''} {selected.size > 0 && <span className="text-[10px] uppercase opacity-60">{format}</span>}
            </button>
          </div>
          <div className="rounded-[12px] border border-gray-100 p-4 space-y-4">
            <div className="flex items-center gap-2"><Calendar size={14} className="text-gray-400" /><span className="text-[13px] font-semibold text-gray-900">Scheduled Reports</span></div>
            {schedules.map((s) => (
              <div key={s.id} className="flex items-center justify-between rounded-[10px] border border-gray-200 p-3">
                <div><p className="text-[13px] font-medium text-gray-900">{s.label}</p><p className="text-[11px] text-gray-400">{s.detail}</p></div>
                <button role="switch" aria-checked={s.enabled} onClick={() => setSchedules((p) => p.map((x) => x.id === s.id ? { ...x, enabled: !x.enabled } : x))}
                  className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${s.enabled ? 'bg-emerald-500' : 'bg-gray-200'}`}>
                  <span className={`block size-4 rounded-full bg-white shadow-sm transition-transform ${s.enabled ? 'translate-x-[18px]' : 'translate-x-0.5'}`} />
                </button>
              </div>
            ))}
          </div>
        </div>
        <div className="rounded-[12px] border border-gray-100 p-4">
          <div className="flex items-center gap-2 mb-3"><FileText size={14} className="text-gray-400" /><span className="text-[13px] font-semibold text-gray-900">PDF Report Preview</span></div>
          <div className="relative mx-auto max-w-2xl rounded-[10px] border border-gray-200 bg-white overflow-hidden">
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none select-none"><span className="text-[72px] font-bold text-red-500/[0.04] -rotate-30 tracking-widest">CONFIDENTIAL</span></div>
            <div className="relative p-6 space-y-4">
              <div className="flex items-start justify-between border-b border-gray-100 pb-3">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <div className="w-6 h-6 rounded-[8px] bg-emerald-700 flex items-center justify-center"><span className="text-[9px] font-bold text-white">S</span></div>
                    <span className="text-[13px] font-semibold text-gray-900">SAUT</span>
                    <span className="text-[10px] text-gray-400 border border-gray-200 rounded-full px-2 py-0.5">Enterprise</span>
                  </div>
                  <h2 className="text-[15px] font-semibold text-gray-900 mt-2">Weekly Sentiment Report</h2>
                  <p className="text-[11px] text-gray-400">MITAI — Ministry of Technology & AI</p>
                </div>
                <div className="text-right text-[11px] text-gray-400"><p>Feb 28, 2026</p></div>
              </div>
              <div className="grid grid-cols-4 gap-3">{[{ l: 'Monitors', v: '6' }, { l: 'Posts', v: '4,040' }, { l: 'Sentiment', v: '54' }, { l: 'Alerts', v: '3' }].map((s) => <div key={s.l} className="rounded-[8px] border border-gray-200 p-2 text-center"><p className="text-[14px] font-semibold text-gray-900 tabular-nums">{s.v}</p><p className="text-[10px] text-gray-400">{s.l}</p></div>)}</div>
              <div className="h-16 rounded-[8px] border border-gray-200 bg-gray-50 flex items-end gap-1 p-2">{[38, 42, 45, 40, 52, 56, 54].map((v, i) => <div key={i} className="flex-1"><div className="w-full rounded-sm bg-emerald-500/80" style={{ height: `${v}%` }} /></div>)}</div>
              <div className="flex items-center justify-between border-t border-gray-100 pt-3 text-[10px] text-gray-400"><span>© 2026 SAUT</span><span>Page 1 of 3</span></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
