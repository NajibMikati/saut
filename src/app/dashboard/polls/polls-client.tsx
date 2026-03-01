'use client'

import { useState, useMemo, useCallback } from 'react'
import { Search, Star, Download, FileJson, Plus, X } from 'lucide-react'
import {
  SentimentBar,
  Sparkline,
  VelocityBadge,
  DeltaBadge,
  CategoryPill,
  OptionBars,
  VoiceCard,
  VoiceDetailSheet,
  PageHeader,
  SectionHeader,
  EmptyState,
  getSentimentLabel,
  type VoiceDetail,
} from '@/components/dashboard/ui'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import type { DashboardPoll, MonitorRow } from '@/lib/dashboard/queries'

const OPT_COLORS = ['#22c55e', '#eab308', '#ef4444', '#3b82f6', '#8b5cf6']
const CATEGORIES = ['All', 'GOV', 'TECH', 'ECON', 'POL', 'INFRA', 'Politics', 'Tech', 'Economics'] as const
const REGIONS = ['All', 'Lebanon', 'Diaspora'] as const

function rng(b: number, n: number): number[] {
  const a: number[] = []; let v = b
  for (let i = 0; i < n; i++) { v += (Math.random() - 0.5) * 8; a.push(Math.round(Math.max(0, Math.min(100, v)))) }
  return a
}

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime()
  const minutes = Math.floor(diff / 60000)
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  return `${Math.floor(hours / 24)}d ago`
}

function matchSentiment(s: number, r: string) {
  if (r === 'All') return true
  if (r === 'Low') return s < 40
  if (r === 'Mid') return s >= 40 && s <= 70
  return s > 70
}

interface PollDetailVoice {
  id: number
  platform: string
  author: string
  text: string
  stance: string
  engagement: number
  url: string | null
  time: string
}

interface Props {
  initialPolls: DashboardPoll[]
  monitors: MonitorRow[]
}

export function PollsClient({ initialPolls, monitors }: Props) {
  const [polls, setPolls] = useState(initialPolls)
  const [search, setSearch] = useState('')
  const [cat, setCat] = useState('All')
  const [region, setRegion] = useState('All')
  const [sentRange, setSentRange] = useState('All')
  const [selected, setSelected] = useState<DashboardPoll | null>(null)

  const [pushOpen, setPushOpen] = useState(false)
  const [newQ, setNewQ] = useState('')
  const [newOptions, setNewOptions] = useState(['', '', ''])
  const [newCat, setNewCat] = useState('Politics')
  const [newRegion, setNewRegion] = useState('Lebanon')
  const [newMonitor, setNewMonitor] = useState('')
  const [autoClassify, setAutoClassify] = useState(true)
  const [velocityAlert, setVelocityAlert] = useState(true)

  const [voiceSheet, setVoiceSheet] = useState<VoiceDetail | null>(null)
  const [detailVoices, setDetailVoices] = useState<PollDetailVoice[]>([])

  const sparkCache = useMemo(() => {
    const map: Record<string, number[]> = {}
    for (const p of polls) map[p.id] = rng(p.sentiment, 12)
    return map
  }, [polls])

  const filtered = useMemo(() => polls.filter((p) => {
    if (search && !p.question.toLowerCase().includes(search.toLowerCase())) return false
    if (cat !== 'All' && p.category !== cat) return false
    if (region !== 'All' && p.region !== region) return false
    if (!matchSentiment(p.sentiment, sentRange)) return false
    return true
  }), [polls, search, cat, region, sentRange])

  const selectPoll = useCallback(async (poll: DashboardPoll) => {
    setSelected(poll)
    setDetailVoices([])
    try {
      const res = await fetch(`/api/dashboard/polls/${poll.id}`)
      if (res.ok) {
        const data = await res.json()
        setDetailVoices(data.voices ?? [])
      }
    } catch { /* ignore */ }
  }, [])

  async function toggleStar(id: string) {
    setPolls((prev) => prev.map((p) => p.id === id ? { ...p, starred: !p.starred } : p))
    try { await fetch('/api/dashboard/star', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pollId: id }) }) } catch { /* ignore */ }
  }

  function handleExport(poll: DashboardPoll, fmt: 'csv' | 'json') {
    const payload = fmt === 'json'
      ? JSON.stringify(poll, null, 2)
      : ['Option,Pct', ...poll.options.map((o) => `${o.name},${o.percentage}`)].join('\n')
    const blob = new Blob([payload], { type: fmt === 'json' ? 'application/json' : 'text/csv' })
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `${poll.id}.${fmt}`; a.click()
  }

  async function handlePublish() {
    const validOpts = newOptions.filter((o) => o.trim())
    if (!newQ.trim() || validOpts.length < 2) return
    const newPoll: DashboardPoll = {
      id: `push-${Date.now()}`, question: newQ, category: newCat, region: newRegion,
      status: 'active', createdAt: new Date().toISOString(),
      options: validOpts.map((o) => ({ name: o, percentage: 0, post_count: 0, delta_24h: 0, sentiment_score: 50, keywords: [] })),
      voices: 0, sentiment: 0, delta24h: 0, velocity: 0, starred: true,
      monitorName: null, monitorColor: null,
    }
    setPolls((prev) => [newPoll, ...prev])
    setPushOpen(false)
    setNewQ(''); setNewOptions(['', '', '']); setNewCat('Politics'); setNewRegion('Lebanon'); setNewMonitor('')
    try {
      await fetch('/api/dashboard/polls/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: newQ, options: validOpts, category: newCat, region: newRegion, monitorId: newMonitor || undefined }),
      })
    } catch { /* ignore */ }
  }

  function enrichVoice(v: PollDetailVoice): VoiceDetail {
    return {
      id: String(v.id), platform: v.platform, source: v.author, author: v.author,
      time: timeAgo(v.time), fullText: v.text, stance: v.stance, sentiment: 50,
      topic: selected?.question ?? '', keywords: [],
      replies: Math.floor(v.engagement * 0.15), upvotes: v.engagement,
      originalUrl: v.url ?? undefined,
    }
  }

  return (
    <div className="flex flex-col h-full">
      <PageHeader title="All Polls">
        <div className="flex items-center gap-3">
          <span className="text-[11px] text-gray-400">
            {filtered.length} poll{filtered.length !== 1 && 's'} · {polls.filter((p) => p.starred).length} starred
          </span>
          <Dialog open={pushOpen} onOpenChange={setPushOpen}>
            <DialogTrigger asChild>
              <button className="flex items-center gap-2 px-4 py-2 bg-gray-900 text-white text-[13px] font-medium rounded-xl hover:bg-gray-800 transition-colors">
                <Plus size={14} /> New Question
              </button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-lg rounded-2xl border-gray-200 p-0 overflow-hidden">
              <DialogHeader className="px-5 pt-5 pb-0">
                <DialogTitle className="text-[14px] font-semibold">Ask the Public</DialogTitle>
              </DialogHeader>
              <form className="px-5 pb-5 pt-3 space-y-4" onSubmit={(e) => { e.preventDefault(); handlePublish() }}>
                <div className="space-y-1.5">
                  <Label className="text-[13px]">Question</Label>
                  <Textarea placeholder="Do Lebanese citizens support the proposed tax reform?" rows={2} value={newQ} onChange={(e) => setNewQ(e.target.value)} className="rounded-[10px] text-[13px] resize-none" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-[13px]">Answer Options</Label>
                  <div className="space-y-2">
                    {newOptions.map((opt, i) => (
                      <div key={i} className="flex items-center gap-2">
                        <Input placeholder={`Option ${i + 1}`} value={opt} onChange={(e) => { const next = [...newOptions]; next[i] = e.target.value; setNewOptions(next) }} className="rounded-[10px] text-[13px] flex-1" />
                        {newOptions.length > 2 && <button type="button" onClick={() => setNewOptions((prev) => prev.filter((_, j) => j !== i))} className="text-gray-300 hover:text-gray-500 transition-colors"><X size={14} /></button>}
                      </div>
                    ))}
                  </div>
                  <button type="button" onClick={() => setNewOptions((prev) => [...prev, ''])} className="text-[12px] text-gray-400 hover:text-gray-600 transition-colors">+ Add option</button>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div className="space-y-1.5">
                    <Label className="text-[13px]">Category</Label>
                    <Select value={newCat} onValueChange={setNewCat}>
                      <SelectTrigger className="rounded-[10px] text-[13px] h-9"><SelectValue /></SelectTrigger>
                      <SelectContent>{['Politics', 'Tech', 'Economics'].map((c) => <SelectItem key={c} value={c} className="text-[13px]">{c}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-[13px]">Region</Label>
                    <Select value={newRegion} onValueChange={setNewRegion}>
                      <SelectTrigger className="rounded-[10px] text-[13px] h-9"><SelectValue /></SelectTrigger>
                      <SelectContent>{['Lebanon', 'Diaspora'].map((r) => <SelectItem key={r} value={r} className="text-[13px]">{r}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-[13px]">Monitor</Label>
                    <Select value={newMonitor} onValueChange={setNewMonitor}>
                      <SelectTrigger className="rounded-[10px] text-[13px] h-9"><SelectValue placeholder="Select" /></SelectTrigger>
                      <SelectContent>{monitors.map((m) => <SelectItem key={m.id} value={m.id} className="text-[13px]">{m.title}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="space-y-2.5">
                  <label className="flex items-center gap-2 text-[13px] text-gray-600 cursor-pointer"><Checkbox checked={autoClassify} onCheckedChange={(v) => setAutoClassify(!!v)} /> Auto-classify incoming voices</label>
                  <label className="flex items-center gap-2 text-[13px] text-gray-600 cursor-pointer"><Checkbox checked={velocityAlert} onCheckedChange={(v) => setVelocityAlert(!!v)} /> Set velocity alert at 2× baseline</label>
                </div>
                <p className="text-[11px] text-gray-400 leading-relaxed">This question will be published on saut.app and tracked in your workspace.</p>
                <div className="flex items-center justify-end gap-2 pt-1">
                  <button type="button" onClick={() => setPushOpen(false)} className="px-4 py-2 text-[13px] font-medium text-gray-500 hover:text-gray-700 transition-colors rounded-xl">Cancel</button>
                  <button type="submit" className="px-4 py-2 bg-gray-900 text-white text-[13px] font-medium rounded-xl hover:bg-gray-800 transition-colors">Publish to SAUT →</button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </PageHeader>

      <div className="flex items-center gap-2 px-6 py-2.5 border-b border-gray-100 bg-gray-50/40">
        <div className="relative flex-1 min-w-[160px] max-w-[260px]">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400 pointer-events-none" />
          <Input placeholder="Search…" value={search} onChange={(e) => setSearch(e.target.value)} className="pl-8 rounded-[10px] text-[13px] h-8 border-gray-200" />
        </div>
        <Select value={cat} onValueChange={setCat}>
          <SelectTrigger className="w-[100px] rounded-[10px] text-[13px] h-8 border-gray-200"><SelectValue /></SelectTrigger>
          <SelectContent>{CATEGORIES.map((c) => <SelectItem key={c} value={c} className="text-[13px]">{c}</SelectItem>)}</SelectContent>
        </Select>
        <Select value={region} onValueChange={setRegion}>
          <SelectTrigger className="w-[110px] rounded-[10px] text-[13px] h-8 border-gray-200"><SelectValue /></SelectTrigger>
          <SelectContent>{REGIONS.map((r) => <SelectItem key={r} value={r} className="text-[13px]">{r === 'All' ? 'All Regions' : r}</SelectItem>)}</SelectContent>
        </Select>
        <div className="flex items-center gap-0.5 rounded-full border border-gray-200 p-0.5 bg-white">
          {['All', 'Low', 'Mid', 'High'].map((r) => (
            <button key={r} className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium transition-colors ${sentRange === r ? 'bg-gray-900 text-white' : 'text-gray-400 hover:text-gray-600'}`} onClick={() => setSentRange(r)}>
              {r === 'All' ? 'All' : r === 'Low' ? '0-40' : r === 'Mid' ? '40-70' : '70+'}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-1 min-h-0">
        <div className="flex-1 overflow-y-auto">
          <table className="w-full">
            <thead className="sticky top-0 bg-white z-10">
              <tr className="text-[10px] font-semibold text-gray-400 uppercase tracking-[0.06em] border-b border-gray-100">
                <th className="py-2 pl-5 w-8" />
                <th className="py-2 px-2 text-left">Poll</th>
                <th className="py-2 px-2 text-left w-14">Cat</th>
                <th className="py-2 px-2 w-[100px]">Sentiment</th>
                <th className="py-2 px-2 text-right w-16">Voices</th>
                <th className="py-2 px-2 text-center w-14">Vel</th>
                <th className="py-2 px-2 text-center w-14">Δ</th>
                <th className="py-2 px-2 w-[56px]" />
              </tr>
            </thead>
            <tbody>
              {filtered.map((p) => (
                <tr key={p.id} className={`border-b border-gray-50 cursor-pointer transition-colors ${selected?.id === p.id ? 'bg-blue-50/40' : 'hover:bg-gray-50/50'}`} onClick={() => selectPoll(p)}>
                  <td className="py-2 pl-5">
                    <button onClick={(e) => { e.stopPropagation(); toggleStar(p.id) }} className="focus:outline-none">
                      <Star className={`h-3.5 w-3.5 ${p.starred ? 'fill-yellow-400 text-yellow-400' : 'text-gray-200 hover:text-gray-400'}`} />
                    </button>
                  </td>
                  <td className="py-2 px-2 text-[13px] font-medium text-gray-900 max-w-[260px] truncate">{p.question}</td>
                  <td className="py-2 px-2"><CategoryPill cat={p.category} /></td>
                  <td className="py-2 px-2">{p.voices === 0 ? <span className="text-[11px] text-gray-400">Collecting…</span> : <SentimentBar value={p.sentiment} />}</td>
                  <td className="py-2 px-2 text-right text-[12px] text-gray-400 tabular-nums">{p.voices.toLocaleString()}</td>
                  <td className="py-2 px-2 text-center"><VelocityBadge value={p.velocity} /></td>
                  <td className="py-2 px-2 text-center"><DeltaBadge value={p.delta24h} /></td>
                  <td className="py-2 px-2"><Sparkline data={sparkCache[p.id] ?? []} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {selected && (
          <div className="w-[380px] flex-shrink-0 border-l border-gray-100 bg-gray-50/30 overflow-y-auto">
            <div className="p-5 space-y-5">
              <div>
                <h2 className="text-[13px] font-semibold text-gray-900 leading-snug">{selected.question}</h2>
                <button className="text-[11px] text-gray-400 hover:text-gray-600 mt-1" onClick={() => setSelected(null)}>Close</button>
              </div>
              {selected.voices === 0 ? (
                <EmptyState title="Collecting voices" description="Your question is live on saut.app. Voices will appear here as they're classified." actionLabel="View on SAUT" actionHref="https://saut-byfm.vercel.app" />
              ) : (
                <>
                  <section>
                    <SectionHeader label="Properties" />
                    <div className="grid grid-cols-2 gap-y-2 gap-x-3 text-[12px]">
                      <PropRow label="Category"><CategoryPill cat={selected.category} /></PropRow>
                      <PropRow label="Region">{selected.region}</PropRow>
                      <PropRow label="Voices">{selected.voices.toLocaleString()}</PropRow>
                      <PropRow label="Created">{timeAgo(selected.createdAt)}</PropRow>
                      <PropRow label="Velocity"><VelocityBadge value={selected.velocity} /></PropRow>
                      <PropRow label="Sentiment">
                        <span className="flex items-center gap-1.5">
                          <span className={`text-[10px] font-medium ${getSentimentLabel(selected.sentiment).color}`}>{getSentimentLabel(selected.sentiment).label}</span>
                          <span className="font-mono font-semibold text-gray-700">{selected.sentiment}</span>
                        </span>
                      </PropRow>
                    </div>
                  </section>
                  <section>
                    <SectionHeader label="Vote Breakdown" />
                    <OptionBars options={selected.options.map((o, i) => ({ label: o.name, pct: o.percentage, color: OPT_COLORS[i % OPT_COLORS.length]! }))} />
                  </section>
                  <section>
                    <SectionHeader label="Trend (14d)" />
                    <Sparkline data={sparkCache[selected.id] ?? rng(selected.sentiment, 14)} width={320} height={80} />
                  </section>
                  <section>
                    <SectionHeader label={`Voices (${detailVoices.length})`} />
                    {detailVoices.map((v) => (
                      <VoiceCard key={v.id} voice={{ platform: v.platform, source: v.author, time: timeAgo(v.time), text: v.text, stance: v.stance, topic: selected.question }} onClick={() => setVoiceSheet(enrichVoice(v))} />
                    ))}
                  </section>
                  <section>
                    <SectionHeader label="Actions" />
                    <div className="flex gap-2">
                      <button className="flex items-center gap-1.5 px-3 py-[6px] rounded-[10px] border border-gray-200 text-[12px] font-medium text-gray-600 hover:bg-gray-50 transition-colors" onClick={() => handleExport(selected, 'csv')}><Download size={13} />CSV</button>
                      <button className="flex items-center gap-1.5 px-3 py-[6px] rounded-[10px] border border-gray-200 text-[12px] font-medium text-gray-600 hover:bg-gray-50 transition-colors" onClick={() => handleExport(selected, 'json')}><FileJson size={13} />JSON</button>
                    </div>
                  </section>
                </>
              )}
            </div>
          </div>
        )}
      </div>

      <VoiceDetailSheet voice={voiceSheet} open={!!voiceSheet} onOpenChange={(open) => { if (!open) setVoiceSheet(null) }} />
    </div>
  )
}

function PropRow({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className="flex items-center gap-1.5"><span className="text-gray-400">{label}:</span><span className="text-gray-700">{children}</span></div>
}
