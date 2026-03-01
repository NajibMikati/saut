'use client'

import { useState, useMemo } from 'react'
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
  type Voice,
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
import { MOCK_POLLS, MOCK_VOICES as GLOBAL_VOICES, type MockVoice } from '@/lib/mock-enterprise-data'

interface PollOption { name: string; pct: number; color: string }
interface Poll {
  id: string; question: string; category: string; region: string
  sentiment: number; voices: number; velocity: number; delta: number
  starred: boolean; created: string; options: PollOption[]; keywords: string[]
  spark: number[]; status?: 'active' | 'collecting'
}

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

const OPT_COLORS = ['#22c55e', '#eab308', '#ef4444', '#3b82f6', '#8b5cf6']

const POLL_TOPIC_MAP: Record<string, string[]> = {
  'mp-001': ['Biometric ID'],
  'mp-002': ['Institutional Trust'],
  'mp-003': ['IMF Reform'],
  'mp-004': ['Electricity'],
  'mp-005': ['Telecom'],
  'mp-006': ['Judiciary'],
  'mp-007': ['Land Registry'],
  'mp-008': ['Decentralization'],
}

const POLL_KEYWORDS: Record<string, string[]> = {
  'mp-001': ['biometric', 'digital ID', 'privacy', 'Aadhaar', 'MITAI'],
  'mp-002': ['trust', 'institutions', 'data protection', 'government'],
  'mp-003': ['IMF', 'reform', 'banking', 'BDL', 'capital controls'],
  'mp-004': ['electricity', 'EDL', 'generator', 'solar', 'power'],
  'mp-005': ['Ogero', 'telecom', 'privatization', '5G', 'internet'],
  'mp-006': ['judiciary', 'Bitar', 'explosion', 'independence', 'accountability'],
  'mp-007': ['land', 'cadastral', 'property', 'registry', 'Ottoman'],
  'mp-008': ['decentralization', 'municipal', 'Beirut', 'autonomy'],
}

const POLLS: Poll[] = MOCK_POLLS.map((mp) => ({
  id: mp.id,
  question: mp.question,
  category: mp.category,
  region: mp.region,
  sentiment: mp.sentiment,
  voices: mp.voices,
  velocity: mp.velocity,
  delta: mp.delta_24h,
  starred: mp.velocity >= 2.5 || mp.sentiment <= 30,
  created: timeAgo(mp.created_at),
  options: mp.options.map((o, i) => ({ name: o.name, pct: o.percentage, color: OPT_COLORS[i % OPT_COLORS.length]! })),
  keywords: POLL_KEYWORDS[mp.id] ?? [],
  spark: rng(mp.sentiment, 12),
}))

function enrichVoice(v: MockVoice): VoiceDetail {
  const topicPolls = MOCK_POLLS
    .filter((p) => POLL_TOPIC_MAP[p.id]?.some((t) => v.topic === t))
    .slice(0, 2)
    .map((p) => ({ id: p.id, question: p.question }))

  return {
    id: v.id,
    platform: v.platform,
    source: v.handle,
    author: v.platform === 'Reddit' ? `u/${v.author}` : v.platform === 'X' ? v.handle : v.author,
    time: timeAgo(v.posted_at),
    fullText: v.content,
    stance: v.stance,
    sentiment: v.sentiment,
    topic: v.topic,
    keywords: v.topic.toLowerCase().split(/\s+/).slice(0, 3),
    threadTitle: v.subreddit ? `${v.subreddit} discussion thread` : undefined,
    replies: Math.floor(v.engagement * 0.15),
    upvotes: v.engagement,
    engagementRank: v.engagement > 1000 ? `Top ${Math.max(1, Math.floor(5000 / v.engagement))}% for this topic` : undefined,
    linkedPolls: topicPolls.length > 0 ? topicPolls : undefined,
    originalUrl: v.platform === 'Reddit'
      ? `https://reddit.com/r/lebanon/comments/1k${v.id}`
      : v.platform === 'X'
        ? `https://x.com/${v.handle.replace('@', '')}/status/189345678901234`
        : v.platform === 'News'
          ? `https://${v.handle}/article/298${v.id.replace('v', '')}`
          : `https://${v.handle}/thread/${v.id.replace('v', '')}`,
  }
}

const CATEGORIES = ['All', 'GOV', 'TECH', 'ECON', 'POL', 'INFRA'] as const
const REGIONS = ['All', 'Lebanon', 'Diaspora'] as const
const MONITORS_LIST = ['Digital Government & E-Services', 'MITAI Policy & Tech Partnerships', 'Institutional Trust & Rule of Law']

function matchSentiment(s: number, r: string) { if (r === 'All') return true; if (r === 'Low') return s < 40; if (r === 'Mid') return s >= 40 && s <= 70; return s > 70 }

export default function AllPollsPage() {
  const [polls, setPolls] = useState(POLLS)
  const [search, setSearch] = useState('')
  const [cat, setCat] = useState('All')
  const [region, setRegion] = useState('All')
  const [sentRange, setSentRange] = useState('All')
  const [selected, setSelected] = useState<Poll | null>(null)

  const [pushOpen, setPushOpen] = useState(false)
  const [newQ, setNewQ] = useState('')
  const [newOptions, setNewOptions] = useState(['', '', ''])
  const [newCat, setNewCat] = useState('GOV')
  const [newRegion, setNewRegion] = useState('Lebanon')
  const [newMonitor, setNewMonitor] = useState('')
  const [autoClassify, setAutoClassify] = useState(true)
  const [velocityAlert, setVelocityAlert] = useState(true)

  const [voiceSheet, setVoiceSheet] = useState<VoiceDetail | null>(null)

  const filtered = useMemo(() => polls.filter((p) => {
    if (search && !p.question.toLowerCase().includes(search.toLowerCase())) return false
    if (cat !== 'All' && p.category !== cat) return false
    if (region !== 'All' && p.region !== region) return false
    if (!matchSentiment(p.sentiment, sentRange)) return false
    return true
  }), [polls, search, cat, region, sentRange])

  const relevantVoices = useMemo(() => {
    if (!selected) return []
    const topics = POLL_TOPIC_MAP[selected.id]
    if (!topics) return []
    return GLOBAL_VOICES.filter((v) => topics.some((t) => v.topic === t))
  }, [selected])

  function toggleStar(id: string) { setPolls((prev) => prev.map((p) => p.id === id ? { ...p, starred: !p.starred } : p)) }

  function handleExport(poll: Poll, fmt: 'csv' | 'json') {
    const payload = fmt === 'json' ? JSON.stringify(poll, null, 2) : ['Option,Pct', ...poll.options.map((o) => `${o.name},${o.pct}`)].join('\n')
    const blob = new Blob([payload], { type: fmt === 'json' ? 'application/json' : 'text/csv' })
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `${poll.id}.${fmt}`; a.click()
  }

  async function handlePublish() {
    const validOpts = newOptions.filter((o) => o.trim())
    if (!newQ.trim() || validOpts.length < 2) return

    // Optimistic local update
    const newPoll: Poll = {
      id: `mp-${String(Date.now()).slice(-4)}`,
      question: newQ,
      category: newCat,
      region: newRegion,
      sentiment: 0,
      voices: 0,
      velocity: 0,
      delta: 0,
      starred: false,
      created: 'Just now',
      options: validOpts.map((o, i) => ({ name: o, pct: 0, color: OPT_COLORS[i % OPT_COLORS.length]! })),
      keywords: [],
      spark: [],
      status: 'collecting',
    }
    setPolls((prev) => [newPoll, ...prev])
    setPushOpen(false)
    setNewQ(''); setNewOptions(['', '', '']); setNewCat('GOV'); setNewRegion('Lebanon'); setNewMonitor('')

    // Fire-and-forget API call
    try {
      await fetch('/api/dashboard/polls/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: newQ,
          options: validOpts,
          category: newCat,
          region: newRegion,
          monitorId: newMonitor || undefined,
          setAlert: velocityAlert,
        }),
      })
    } catch {
      // Silently handle — poll already shown optimistically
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
                <Plus size={14} />
                New Question
              </button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-lg rounded-2xl border-gray-200 p-0 overflow-hidden">
              <DialogHeader className="px-5 pt-5 pb-0">
                <DialogTitle className="text-[14px] font-semibold">Ask the Public</DialogTitle>
              </DialogHeader>
              <form className="px-5 pb-5 pt-3 space-y-4" onSubmit={(e) => { e.preventDefault(); handlePublish() }}>
                <div className="space-y-1.5">
                  <Label className="text-[13px]">Question</Label>
                  <Textarea
                    placeholder="Do Lebanese citizens support the proposed tax reform?"
                    rows={2}
                    value={newQ}
                    onChange={(e) => setNewQ(e.target.value)}
                    className="rounded-[10px] text-[13px] resize-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-[13px]">Answer Options</Label>
                  <div className="space-y-2">
                    {newOptions.map((opt, i) => (
                      <div key={i} className="flex items-center gap-2">
                        <Input
                          placeholder={`Option ${i + 1}`}
                          value={opt}
                          onChange={(e) => {
                            const next = [...newOptions]
                            next[i] = e.target.value
                            setNewOptions(next)
                          }}
                          className="rounded-[10px] text-[13px] flex-1"
                        />
                        {newOptions.length > 2 && (
                          <button
                            type="button"
                            onClick={() => setNewOptions((prev) => prev.filter((_, j) => j !== i))}
                            className="text-gray-300 hover:text-gray-500 transition-colors"
                          >
                            <X size={14} />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => setNewOptions((prev) => [...prev, ''])}
                    className="text-[12px] text-gray-400 hover:text-gray-600 transition-colors"
                  >
                    + Add option
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div className="space-y-1.5">
                    <Label className="text-[13px]">Category</Label>
                    <Select value={newCat} onValueChange={setNewCat}>
                      <SelectTrigger className="rounded-[10px] text-[13px] h-9"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {CATEGORIES.filter((c) => c !== 'All').map((c) => (
                          <SelectItem key={c} value={c} className="text-[13px]">{c}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-[13px]">Region</Label>
                    <Select value={newRegion} onValueChange={setNewRegion}>
                      <SelectTrigger className="rounded-[10px] text-[13px] h-9"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {REGIONS.filter((r) => r !== 'All').map((r) => (
                          <SelectItem key={r} value={r} className="text-[13px]">{r}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-[13px]">Monitor</Label>
                    <Select value={newMonitor} onValueChange={setNewMonitor}>
                      <SelectTrigger className="rounded-[10px] text-[13px] h-9"><SelectValue placeholder="Select" /></SelectTrigger>
                      <SelectContent>
                        {MONITORS_LIST.map((m) => (
                          <SelectItem key={m} value={m} className="text-[13px]">{m}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2.5">
                  <label className="flex items-center gap-2 text-[13px] text-gray-600 cursor-pointer">
                    <Checkbox checked={autoClassify} onCheckedChange={(v) => setAutoClassify(!!v)} />
                    Auto-classify incoming voices
                  </label>
                  <label className="flex items-center gap-2 text-[13px] text-gray-600 cursor-pointer">
                    <Checkbox checked={velocityAlert} onCheckedChange={(v) => setVelocityAlert(!!v)} />
                    Set velocity alert at 2× baseline
                  </label>
                </div>

                <p className="text-[11px] text-gray-400 leading-relaxed">
                  This question will be published on saut.app and tracked in your workspace.
                </p>

                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setPushOpen(false)}
                    className="px-4 py-2 text-[13px] font-medium text-gray-500 hover:text-gray-700 transition-colors rounded-xl"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-gray-900 text-white text-[13px] font-medium rounded-xl hover:bg-gray-800 transition-colors"
                  >
                    Publish to SAUT →
                  </button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </PageHeader>

      {/* Filters */}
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

      {/* Body: table + detail */}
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
                <tr
                  key={p.id}
                  className={`border-b border-gray-50 cursor-pointer transition-colors ${
                    selected?.id === p.id ? 'bg-blue-50/40' : 'hover:bg-gray-50/50'
                  }`}
                  onClick={() => setSelected(p)}
                >
                  <td className="py-2 pl-5">
                    <button onClick={(e) => { e.stopPropagation(); toggleStar(p.id) }} className="focus:outline-none">
                      <Star className={`h-3.5 w-3.5 ${p.starred ? 'fill-yellow-400 text-yellow-400' : 'text-gray-200 hover:text-gray-400'}`} />
                    </button>
                  </td>
                  <td className="py-2 px-2 text-[13px] font-medium text-gray-900 max-w-[260px] truncate">
                    <span className="flex items-center gap-2">
                      {p.status === 'collecting' && (
                        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse flex-shrink-0" />
                      )}
                      {p.question}
                    </span>
                  </td>
                  <td className="py-2 px-2"><CategoryPill cat={p.category} /></td>
                  <td className="py-2 px-2">
                    {p.status === 'collecting'
                      ? <span className="text-[11px] text-gray-400">Collecting…</span>
                      : <SentimentBar value={p.sentiment} />
                    }
                  </td>
                  <td className="py-2 px-2 text-right text-[12px] text-gray-400 tabular-nums">{p.voices.toLocaleString()}</td>
                  <td className="py-2 px-2 text-center"><VelocityBadge value={p.velocity} /></td>
                  <td className="py-2 px-2 text-center"><DeltaBadge value={p.delta} /></td>
                  <td className="py-2 px-2"><Sparkline data={p.spark} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Detail panel */}
        {selected && (
          <div className="w-[380px] flex-shrink-0 border-l border-gray-100 bg-gray-50/30 overflow-y-auto">
            <div className="p-5 space-y-5">
              <div>
                <h2 className="text-[13px] font-semibold text-gray-900 leading-snug">{selected.question}</h2>
                <button className="text-[11px] text-gray-400 hover:text-gray-600 mt-1" onClick={() => setSelected(null)}>Close</button>
              </div>

              {selected.status === 'collecting' ? (
                <EmptyState
                  title="Collecting voices"
                  description="Your question is live on saut.app. Voices will appear here as they're classified. This usually takes 15-30 minutes."
                  actionLabel="View on SAUT"
                  actionHref="https://saut-byfm.vercel.app"
                />
              ) : (
                <>
                  <section>
                    <SectionHeader label="Properties" />
                    <div className="grid grid-cols-2 gap-y-2 gap-x-3 text-[12px]">
                      <PropRow label="Category"><CategoryPill cat={selected.category} /></PropRow>
                      <PropRow label="Region">{selected.region}</PropRow>
                      <PropRow label="Voices">{selected.voices.toLocaleString()}</PropRow>
                      <PropRow label="Created">{selected.created}</PropRow>
                      <PropRow label="Velocity"><VelocityBadge value={selected.velocity} /></PropRow>
                      <PropRow label="Sentiment">
                        <span className="flex items-center gap-1.5">
                          <span className={`text-[10px] font-medium ${getSentimentLabel(selected.sentiment).color}`}>
                            {getSentimentLabel(selected.sentiment).label}
                          </span>
                          <span className="font-mono font-semibold text-gray-700">{selected.sentiment}</span>
                        </span>
                      </PropRow>
                    </div>
                  </section>

                  <section>
                    <SectionHeader label="Vote Breakdown" />
                    <OptionBars options={selected.options.map((o) => ({ label: o.name, pct: o.pct, color: o.color }))} />
                  </section>

                  <section>
                    <SectionHeader label="Trend (14d)" />
                    <Sparkline data={selected.spark} width={320} height={80} />
                  </section>

                  <section>
                    <SectionHeader label={`Voices (${relevantVoices.length})`} />
                    {relevantVoices.map((v) => (
                      <VoiceCard
                        key={v.id}
                        voice={{
                          platform: v.platform,
                          source: v.handle,
                          time: timeAgo(v.posted_at),
                          text: v.content,
                          stance: v.stance,
                          topic: v.topic,
                        }}
                        onClick={() => setVoiceSheet(enrichVoice(v))}
                      />
                    ))}
                  </section>

                  <section>
                    <SectionHeader label="Keywords" />
                    <div className="flex flex-wrap gap-1.5">
                      {selected.keywords.map((kw) => (
                        <span key={kw} className="rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-medium text-gray-500">{kw}</span>
                      ))}
                    </div>
                  </section>

                  <section>
                    <SectionHeader label="Actions" />
                    <div className="flex gap-2">
                      <button className="flex items-center gap-1.5 px-3 py-[6px] rounded-[10px] border border-gray-200 text-[12px] font-medium text-gray-600 hover:bg-gray-50 transition-colors" onClick={() => handleExport(selected, 'csv')}>
                        <Download size={13} />CSV
                      </button>
                      <button className="flex items-center gap-1.5 px-3 py-[6px] rounded-[10px] border border-gray-200 text-[12px] font-medium text-gray-600 hover:bg-gray-50 transition-colors" onClick={() => handleExport(selected, 'json')}>
                        <FileJson size={13} />JSON
                      </button>
                    </div>
                  </section>
                </>
              )}
            </div>
          </div>
        )}
      </div>

      <VoiceDetailSheet
        voice={voiceSheet}
        open={!!voiceSheet}
        onOpenChange={(open) => { if (!open) setVoiceSheet(null) }}
      />
    </div>
  )
}

function PropRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-1.5">
      <span className="text-gray-400">{label}:</span>
      <span className="text-gray-700">{children}</span>
    </div>
  )
}
