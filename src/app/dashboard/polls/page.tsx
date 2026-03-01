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

const OPT_COLORS = ['#22c55e', '#eab308', '#ef4444', '#3b82f6', '#8b5cf6']

const POLLS: Poll[] = [
  { id: 'mp-001', question: "Is MITAI delivering on its digital transformation promise?", category: 'GOV', region: 'Lebanon', sentiment: 58, voices: 423, velocity: 2.4, delta: -7, starred: true, created: '2d ago', options: [{ name: 'Yes, real progress is happening', pct: 34, color: '#22c55e' }, { name: 'Too early to judge', pct: 41, color: '#eab308' }, { name: 'No, just rhetoric', pct: 25, color: '#ef4444' }], keywords: ['MITAI', 'digital', 'reform'], spark: rng(58, 12) },
  { id: 'mp-002', question: 'Should Lebanon adopt a national digital ID system?', category: 'TECH', region: 'Lebanon', sentiment: 71, voices: 189, velocity: 1.2, delta: 4, starred: false, created: '3d ago', options: [{ name: 'Yes, urgently needed', pct: 45, color: '#22c55e' }, { name: 'Only with privacy safeguards', pct: 38, color: '#eab308' }, { name: 'No — surveillance risk', pct: 17, color: '#ef4444' }], keywords: ['digital ID', 'privacy', 'biometrics'], spark: rng(71, 12) },
  { id: 'mp-003', question: 'Do you trust Lebanese public institutions to protect your data?', category: 'GOV', region: 'Lebanon', sentiment: 44, voices: 892, velocity: 3.1, delta: -12, starred: true, created: '5d ago', options: [{ name: 'More than before', pct: 18, color: '#22c55e' }, { name: 'Same distrust as always', pct: 35, color: '#eab308' }, { name: 'Less than ever', pct: 47, color: '#ef4444' }], keywords: ['trust', 'data protection', 'institutions'], spark: rng(44, 12) },
  { id: 'mp-004', question: 'Is the Sofrecom-MITAI partnership benefiting ordinary citizens?', category: 'TECH', region: 'Lebanon', sentiment: 63, voices: 312, velocity: 1.5, delta: 2, starred: false, created: '4d ago', options: [{ name: 'Yes — real technical expertise', pct: 42, color: '#22c55e' }, { name: 'Skeptical but hopeful', pct: 35, color: '#eab308' }, { name: 'Another MoU that leads nowhere', pct: 23, color: '#ef4444' }], keywords: ['Sofrecom', 'partnership', 'execution'], spark: rng(63, 12) },
  { id: 'mp-005', question: 'Should the government prioritize AI over fixing electricity and internet?', category: 'ECON', region: 'Lebanon', sentiment: 51, voices: 567, velocity: 1.8, delta: -3, starred: false, created: '6d ago', options: [{ name: 'AI first — leapfrog', pct: 22, color: '#3b82f6' }, { name: 'Fix the basics first', pct: 51, color: '#eab308' }, { name: 'Invest in both', pct: 27, color: '#22c55e' }], keywords: ['AI', 'electricity', 'infrastructure'], spark: rng(51, 12) },
  { id: 'mp-006', question: 'Is Code for Lebanon actually reducing brain drain?', category: 'TECH', region: 'Lebanon', sentiment: 55, voices: 234, velocity: 1.1, delta: 1, starred: false, created: '7d ago', options: [{ name: 'Creating local opportunities', pct: 31, color: '#22c55e' }, { name: 'Too small to matter', pct: 44, color: '#eab308' }, { name: 'Brain drain is unstoppable', pct: 25, color: '#ef4444' }], keywords: ['talent', 'brain drain', 'retention'], spark: rng(55, 12) },
  { id: 'mp-007', question: "Does the Lebanese diaspora trust the government's reform agenda?", category: 'POL', region: 'Diaspora', sentiment: 39, voices: 1045, velocity: 2.1, delta: -5, starred: true, created: '3d ago', options: [{ name: 'Cautiously optimistic', pct: 23, color: '#22c55e' }, { name: 'Same promises, different gov', pct: 45, color: '#eab308' }, { name: 'Completely lost trust', pct: 32, color: '#ef4444' }], keywords: ['diaspora', 'remittances', 'accountability'], spark: rng(39, 12) },
  { id: 'mp-008', question: "Is Lebanon's National Broadband Plan achievable by 2028?", category: 'INFRA', region: 'Lebanon', sentiment: 48, voices: 378, velocity: 1.4, delta: -2, starred: false, created: '8d ago', options: [{ name: 'Ambitious but achievable', pct: 28, color: '#22c55e' }, { name: 'Good vision, bad execution risk', pct: 48, color: '#eab308' }, { name: 'Completely unrealistic', pct: 24, color: '#ef4444' }], keywords: ['broadband', 'fiber optic', 'connectivity'], spark: rng(48, 12) },
]

const MOCK_VOICES: Voice[] = [
  { platform: 'Reddit', source: 'u/beirut_dev', time: '12m ago', text: "The digital ID project sounds promising but the same government that couldn't secure the voter registration database now wants biometric data? We need an independent cybersecurity audit first.", stance: 'Critical', topic: 'Digital Trust' },
  { platform: 'X', source: '@TechLebanon', time: '28m ago', text: 'MITAI Accelerator Batch 3: 12 startups, $4.2M raised, 3 with international clients. Real output, not press conferences.', stance: 'Supportive', topic: 'MITAI' },
  { platform: 'News', source: "L'Orient Today", time: '45m ago', text: "Only 12% of government agencies meet minimum IT staffing requirements in MITAI's 2026 roadmap, per leaked internal assessment.", stance: 'Neutral', topic: 'Digital Infrastructure' },
]

const VOICE_DETAILS: Record<string, VoiceDetail> = {
  'u/beirut_dev': {
    id: 'vd-1', platform: 'Reddit', source: 'r/lebanon', author: 'u/beirut_dev', time: '12m ago',
    fullText: "The digital ID project sounds promising in theory, but the same government that couldn't secure the voter registration database in 2024 now wants us to trust them with biometric data? We need an independent cybersecurity audit before a single citizen enrolls. Look at Estonia's X-Road — they had years of infrastructure building before they launched digital ID. We're skipping steps and it's going to backfire.",
    stance: 'Critical', sentiment: 31, topic: 'Digital Trust',
    keywords: ['cybersecurity', 'biometrics', 'digital ID'],
    threadTitle: 'MITAI Digital ID Rollout — Should We Be Worried?',
    replies: 47, upvotes: 847, engagementRank: 'Top 3% for this topic',
    linkedPolls: [
      { id: 'mp-002', question: 'Should Lebanon adopt a national digital ID system?' },
      { id: 'mp-003', question: 'Do you trust Lebanese public institutions to protect your data?' },
    ],
    originalUrl: 'https://reddit.com/r/lebanon/comments/1k8x2m/mitai_digital_id_rollout_should_we_be_worried',
  },
  '@TechLebanon': {
    id: 'vd-2', platform: 'X', source: '@TechLebanon', author: 'TechLebanon', time: '28m ago',
    fullText: "MITAI Accelerator Batch 3 results are in: 12 Lebanese startups, $4.2M raised collectively, 3 with international clients already. This is what happens when you let engineers run tech programs instead of politicians. Real output, not just press conferences and photo ops.",
    stance: 'Supportive', sentiment: 81, topic: 'MITAI',
    keywords: ['accelerator', 'startups', 'investment'],
    replies: 89, upvotes: 1203, engagementRank: 'Top 1% for this topic',
    linkedPolls: [{ id: 'mp-001', question: "Is MITAI delivering on its digital transformation promise?" }],
    originalUrl: 'https://x.com/TechLebanon/status/1893456789012345678',
  },
  "L'Orient Today": {
    id: 'vd-3', platform: 'News', source: 'today.lorientlejour.com', author: "L'Orient Today", time: '45m ago',
    fullText: "Lebanon's digital transformation hinges on a workforce crisis: only 12% of government agencies meet the minimum IT staffing requirements outlined in MITAI's 2026 roadmap, according to a leaked internal assessment obtained by L'Orient Today. The ministry acknowledged the gap but pointed to its new Code for Lebanon program as a long-term fix. Critics say the timeline is unrealistic.",
    stance: 'Neutral', sentiment: 48, topic: 'Digital Infrastructure',
    keywords: ['staffing', 'workforce', 'digital readiness'],
    linkedPolls: [
      { id: 'mp-001', question: "Is MITAI delivering on its digital transformation promise?" },
      { id: 'mp-008', question: "Is Lebanon's National Broadband Plan achievable by 2028?" },
    ],
    originalUrl: 'https://today.lorientlejour.com/article/298451/mitai-faces-workforce-crisis.html',
  },
}

const CATEGORIES = ['All', 'GOV', 'TECH', 'ECON', 'POL', 'INFRA'] as const
const REGIONS = ['All', 'Lebanon', 'Diaspora'] as const
const MONITORS_LIST = ['Public Trust', 'MITAI Sentiment', 'Digital Transformation', 'Infrastructure', 'Economic Recovery']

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

  function toggleStar(id: string) { setPolls((prev) => prev.map((p) => p.id === id ? { ...p, starred: !p.starred } : p)) }

  function handleExport(poll: Poll, fmt: 'csv' | 'json') {
    const payload = fmt === 'json' ? JSON.stringify(poll, null, 2) : ['Option,Pct', ...poll.options.map((o) => `${o.name},${o.pct}`)].join('\n')
    const blob = new Blob([payload], { type: fmt === 'json' ? 'application/json' : 'text/csv' })
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `${poll.id}.${fmt}`; a.click()
  }

  function handlePublish() {
    const validOpts = newOptions.filter((o) => o.trim())
    if (!newQ.trim() || validOpts.length < 2) return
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
  }

  function openVoiceDetail(v: Voice) {
    const detail = VOICE_DETAILS[v.source]
    if (detail) setVoiceSheet(detail)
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
                    <SectionHeader label="Recent Voices" />
                    {MOCK_VOICES.slice(0, 3).map((v, i) => (
                      <VoiceCard key={i} voice={v} onClick={() => openVoiceDetail(v)} />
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
