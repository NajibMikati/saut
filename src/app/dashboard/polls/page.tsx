'use client'

import { useState, useMemo } from 'react'
import {
  Search,
  Star,
  Users,
  Radio,
  Calendar,
  Download,
  FileJson,
  Tag,
  Globe,
  Activity,
} from 'lucide-react'
import { DonutChart, BarList, AreaChart, BadgeDelta } from '@tremor/react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

interface PollOption {
  name: string
  pct: number
  sentiment: number
}

interface Poll {
  id: string
  question: string
  category: string
  region: string
  sentiment: number
  voices: number
  velocity: number
  sources: number
  delta: number
  starred: boolean
  created: string
  options: PollOption[]
  keywords: string[]
}

const INITIAL_POLLS: Poll[] = [
  { id: 'mp-001', question: "Is MITAI effective at driving Lebanon's digital transformation?", category: 'GOV', region: 'Lebanon', sentiment: 58, voices: 423, velocity: 2.4, sources: 3, delta: -7, starred: true, created: '2d ago', options: [{ name: 'Yes, real progress', pct: 34, sentiment: 78 }, { name: 'Too early to tell', pct: 41, sentiment: 55 }, { name: 'No, just rhetoric', pct: 25, sentiment: 31 }], keywords: ['MITAI', 'digital', 'reform'] },
  { id: 'mp-002', question: 'Should Lebanon fast-track digital ID implementation?', category: 'TECH', region: 'Lebanon', sentiment: 71, voices: 189, velocity: 1.2, sources: 2, delta: 4, starred: false, created: '3d ago', options: [{ name: 'Yes, urgently needed', pct: 45, sentiment: 82 }, { name: 'Yes, but with safeguards', pct: 38, sentiment: 68 }, { name: 'No, privacy risk', pct: 17, sentiment: 29 }], keywords: ['digital ID', 'privacy'] },
  { id: 'mp-003', question: 'Do you trust Lebanese public institutions in 2026?', category: 'GOV', region: 'Lebanon', sentiment: 44, voices: 892, velocity: 3.1, sources: 4, delta: -12, starred: true, created: '5d ago', options: [{ name: 'More than before', pct: 18, sentiment: 72 }, { name: 'Same as always', pct: 35, sentiment: 45 }, { name: 'Less than ever', pct: 47, sentiment: 22 }], keywords: ['trust', 'institutions'] },
  { id: 'mp-004', question: 'Is the Sofrecom-MITAI partnership good for Lebanon?', category: 'TECH', region: 'Lebanon', sentiment: 63, voices: 312, velocity: 1.5, sources: 2, delta: 2, starred: false, created: '4d ago', options: [{ name: 'Yes, brings expertise', pct: 42, sentiment: 76 }, { name: 'Skeptical but hopeful', pct: 35, sentiment: 52 }, { name: 'No, another MoU', pct: 23, sentiment: 28 }], keywords: ['Sofrecom', 'partnership'] },
  { id: 'mp-005', question: 'Should Lebanon prioritize AI investment over basic infrastructure?', category: 'ECON', region: 'Lebanon', sentiment: 51, voices: 567, velocity: 1.8, sources: 3, delta: -3, starred: false, created: '6d ago', options: [{ name: 'AI first, leapfrog', pct: 22, sentiment: 68 }, { name: 'Fix basics first', pct: 51, sentiment: 41 }, { name: 'Do both', pct: 27, sentiment: 62 }], keywords: ['AI', 'infrastructure'] },
  { id: 'mp-006', question: 'Is Code for Lebanon effective at retaining tech talent?', category: 'TECH', region: 'Lebanon', sentiment: 55, voices: 234, velocity: 1.1, sources: 2, delta: 1, starred: false, created: '7d ago', options: [{ name: 'Yes, great initiative', pct: 31, sentiment: 71 }, { name: 'Too small to matter', pct: 44, sentiment: 42 }, { name: 'Brain drain unstoppable', pct: 25, sentiment: 35 }], keywords: ['talent', 'brain drain'] },
  { id: 'mp-007', question: "Do diaspora Lebanese trust the new government's reforms?", category: 'POL', region: 'Diaspora', sentiment: 39, voices: 1045, velocity: 2.1, sources: 4, delta: -5, starred: true, created: '3d ago', options: [{ name: 'Cautiously optimistic', pct: 23, sentiment: 58 }, { name: 'Same promises', pct: 45, sentiment: 33 }, { name: 'Completely lost trust', pct: 32, sentiment: 19 }], keywords: ['diaspora', 'reform'] },
  { id: 'mp-008', question: "Is Lebanon's National Digital Infrastructure plan realistic?", category: 'TECH', region: 'Lebanon', sentiment: 48, voices: 378, velocity: 1.4, sources: 3, delta: -2, starred: false, created: '8d ago', options: [{ name: 'Ambitious but achievable', pct: 28, sentiment: 72 }, { name: 'Good vision, bad execution', pct: 48, sentiment: 45 }, { name: 'Completely unrealistic', pct: 24, sentiment: 21 }], keywords: ['infrastructure', 'planning'] },
]

const CATEGORIES = ['All', 'GOV', 'TECH', 'ECON', 'POL'] as const
const REGIONS = ['All', 'Lebanon', 'Diaspora', 'Middle East'] as const
const SENTIMENT_RANGES = ['All', 'Low', 'Medium', 'High'] as const

const CATEGORY_COLOR: Record<string, string> = {
  GOV: 'bg-blue-50 text-blue-700',
  TECH: 'bg-violet-50 text-violet-700',
  ECON: 'bg-amber-50 text-amber-700',
  POL: 'bg-rose-50 text-rose-700',
}

const DONUT_COLORS = ['emerald', 'cyan', 'amber', 'rose', 'violet', 'blue'] as const

function sentimentColor(s: number): string {
  if (s < 40) return 'text-red-600'
  if (s <= 60) return 'text-amber-600'
  return 'text-emerald-600'
}

function sentimentBg(s: number): string {
  if (s < 40) return 'bg-red-500'
  if (s <= 60) return 'bg-amber-500'
  return 'bg-emerald-500'
}

function matchesSentimentRange(sentiment: number, range: string): boolean {
  if (range === 'All') return true
  if (range === 'Low') return sentiment < 40
  if (range === 'Medium') return sentiment >= 40 && sentiment <= 70
  return sentiment > 70
}

function generateTrend(base: number, days: number) {
  return Array.from({ length: days }, (_, i) => {
    const d = new Date()
    d.setDate(d.getDate() - (days - 1 - i))
    return {
      date: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      sentiment: Math.round(base + (Math.random() - 0.5) * 15),
    }
  })
}

export default function AllPollsPage(): React.ReactElement {
  const [polls, setPolls] = useState<Poll[]>(INITIAL_POLLS)
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('All')
  const [region, setRegion] = useState('All')
  const [sentimentRange, setSentimentRange] = useState('All')
  const [selectedPoll, setSelectedPoll] = useState<Poll | null>(null)

  const filtered = useMemo(() => {
    return polls.filter((p) => {
      if (search && !p.question.toLowerCase().includes(search.toLowerCase())) return false
      if (category !== 'All' && p.category !== category) return false
      if (region !== 'All' && p.region !== region) return false
      if (!matchesSentimentRange(p.sentiment, sentimentRange)) return false
      return true
    })
  }, [polls, search, category, region, sentimentRange])

  function toggleStar(id: string): void {
    setPolls((prev) => prev.map((p) => (p.id === id ? { ...p, starred: !p.starred } : p)))
  }

  function handleExport(poll: Poll, format: 'csv' | 'json'): void {
    const payload = format === 'json'
      ? JSON.stringify(poll, null, 2)
      : ['Option,Percentage,Sentiment', ...poll.options.map((o) => `${o.name},${o.pct},${o.sentiment}`)].join('\n')
    const blob = new Blob([payload], { type: format === 'json' ? 'application/json' : 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${poll.id}.${format}`
    a.click()
    URL.revokeObjectURL(url)
  }

  const trendData = useMemo(() => selectedPoll ? generateTrend(selectedPoll.sentiment, 14) : [], [selectedPoll])

  return (
    <div className="flex h-full">
      {/* Left: table */}
      <div className="flex-1 min-w-0 overflow-y-auto">
        <div className="px-6 py-5">
          <h1 className="text-sm font-semibold text-[#111827] mb-3">All Polls</h1>

          {/* Filters */}
          <div className="flex flex-wrap items-center gap-2 mb-3">
            <div className="relative flex-1 min-w-[180px]">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#9ca3af] pointer-events-none" />
              <Input
                placeholder="Search polls…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-8 rounded-lg text-[13px] h-8"
              />
            </div>
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger className="w-[120px] rounded-lg text-[13px] h-8">
                <SelectValue placeholder="Category" />
              </SelectTrigger>
              <SelectContent>
                {CATEGORIES.map((c) => (
                  <SelectItem key={c} value={c} className="text-[13px]">
                    {c === 'All' ? 'All' : c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={region} onValueChange={setRegion}>
              <SelectTrigger className="w-[130px] rounded-lg text-[13px] h-8">
                <SelectValue placeholder="Region" />
              </SelectTrigger>
              <SelectContent>
                {REGIONS.map((r) => (
                  <SelectItem key={r} value={r} className="text-[13px]">{r === 'All' ? 'All Regions' : r}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <div className="flex items-center gap-0.5 rounded-lg border border-[#e5e7eb] p-0.5">
              {SENTIMENT_RANGES.map((r) => (
                <button
                  key={r}
                  className={`px-2 py-1 text-[11px] font-medium rounded-md transition-colors ${
                    sentimentRange === r ? 'bg-[#111827] text-white' : 'text-[#6b7280] hover:text-[#111827]'
                  }`}
                  onClick={() => setSentimentRange(r)}
                >
                  {r === 'All' ? 'All' : r === 'Low' ? '0-40' : r === 'Medium' ? '40-70' : '70+'}
                </button>
              ))}
            </div>
          </div>

          {/* Count */}
          <div className="flex items-center justify-between mb-1 px-0.5">
            <span className="text-[11px] text-[#9ca3af]">{filtered.length} poll{filtered.length !== 1 && 's'}</span>
            <span className="text-[11px] text-[#9ca3af]">{polls.filter((p) => p.starred).length} starred</span>
          </div>

          {/* Table */}
          <div className="rounded-xl border border-[#e5e7eb] bg-white overflow-hidden">
            <table className="w-full">
              <thead>
                <tr className="border-b border-[#e5e7eb] text-[11px] font-medium uppercase tracking-wider text-[#9ca3af]">
                  <th className="w-8 py-2 pl-3" />
                  <th className="py-2 px-2 text-left">Poll</th>
                  <th className="py-2 px-2 text-left">Cat</th>
                  <th className="py-2 px-2 text-right">Sent</th>
                  <th className="py-2 px-2 text-right">Voices</th>
                  <th className="py-2 px-2 text-right">Vel</th>
                  <th className="py-2 px-2 text-right">24h Δ</th>
                  <th className="py-2 px-2 text-right pr-3">Age</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((poll) => (
                  <tr
                    key={poll.id}
                    className={`border-b border-[#e5e7eb] last:border-0 cursor-pointer transition-colors ${
                      selectedPoll?.id === poll.id ? 'bg-blue-50/50' : 'hover:bg-[#f9fafb]'
                    }`}
                    onClick={() => setSelectedPoll(poll)}
                  >
                    <td className="py-2 pl-3">
                      <button
                        onClick={(e) => { e.stopPropagation(); toggleStar(poll.id) }}
                        className="focus:outline-none"
                      >
                        <Star className={`h-3.5 w-3.5 ${poll.starred ? 'fill-yellow-400 text-yellow-400' : 'text-[#d1d5db] hover:text-[#9ca3af]'}`} />
                      </button>
                    </td>
                    <td className="py-2 px-2 text-[13px] font-medium text-[#111827] max-w-[280px] truncate">
                      {poll.question}
                    </td>
                    <td className="py-2 px-2">
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${CATEGORY_COLOR[poll.category] ?? 'bg-gray-100 text-gray-600'}`}>
                        {poll.category}
                      </span>
                    </td>
                    <td className={`py-2 px-2 text-right text-[13px] font-medium tabular-nums ${sentimentColor(poll.sentiment)}`}>
                      {poll.sentiment}
                    </td>
                    <td className="py-2 px-2 text-right text-[13px] tabular-nums text-[#6b7280]">
                      {poll.voices.toLocaleString()}
                    </td>
                    <td className="py-2 px-2 text-right text-[13px] tabular-nums text-[#6b7280]">
                      {poll.velocity}×
                    </td>
                    <td className="py-2 px-2 text-right">
                      <BadgeDelta
                        deltaType={poll.delta > 0 ? 'increase' : poll.delta < 0 ? 'decrease' : 'unchanged'}
                        size="sm"
                      >
                        {poll.delta > 0 ? '+' : ''}{poll.delta}
                      </BadgeDelta>
                    </td>
                    <td className="py-2 px-2 text-right pr-3 text-[11px] text-[#9ca3af]">{poll.created}</td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={8} className="text-center py-8 text-[13px] text-[#9ca3af]">
                      No polls match the current filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Right: detail panel */}
      {selectedPoll && (
        <div className="w-[340px] shrink-0 border-l border-[#e5e7eb] bg-white overflow-y-auto">
          <div className="p-4 space-y-5">
            {/* Title */}
            <div>
              <h2 className="text-[13px] font-semibold text-[#111827] leading-snug">{selectedPoll.question}</h2>
              <button
                className="text-[11px] text-[#9ca3af] hover:text-[#6b7280] mt-1"
                onClick={() => setSelectedPoll(null)}
              >
                Close panel
              </button>
            </div>

            {/* Properties */}
            <section>
              <div className="text-[11px] font-medium uppercase tracking-wider text-[#9ca3af] mb-2">Properties</div>
              <div className="grid grid-cols-2 gap-y-2 gap-x-3 text-[13px]">
                <PropRow icon={Tag} label="Category">
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${CATEGORY_COLOR[selectedPoll.category] ?? ''}`}>
                    {selectedPoll.category}
                  </span>
                </PropRow>
                <PropRow icon={Globe} label="Region">{selectedPoll.region}</PropRow>
                <PropRow icon={Radio} label="Sources">{selectedPoll.sources}</PropRow>
                <PropRow icon={Calendar} label="Created">{selectedPoll.created}</PropRow>
                <PropRow icon={Users} label="Voices">{selectedPoll.voices.toLocaleString()}</PropRow>
                <PropRow icon={Activity} label="Status">
                  <span className="flex items-center gap-1">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    Active
                  </span>
                </PropRow>
              </div>
            </section>

            {/* Donut */}
            <section>
              <div className="text-[11px] font-medium uppercase tracking-wider text-[#9ca3af] mb-2">Results</div>
              <DonutChart
                data={selectedPoll.options.map((o) => ({ name: o.name, value: o.pct }))}
                category="value"
                index="name"
                colors={[...DONUT_COLORS].slice(0, selectedPoll.options.length)}
                className="h-36"
                showLabel
                valueFormatter={(v: number) => `${v}%`}
              />
            </section>

            {/* Sentiment bars */}
            <section>
              <div className="text-[11px] font-medium uppercase tracking-wider text-[#9ca3af] mb-2">Sentiment by Option</div>
              <div className="space-y-2.5">
                {selectedPoll.options.map((opt) => (
                  <div key={opt.name} className="space-y-1">
                    <div className="flex items-center justify-between text-[12px]">
                      <span className="text-[#6b7280] truncate max-w-[180px]">{opt.name}</span>
                      <span className={`font-medium tabular-nums ${sentimentColor(opt.sentiment)}`}>{opt.sentiment}</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-[#f3f4f6] overflow-hidden">
                      <div className={`h-full rounded-full ${sentimentBg(opt.sentiment)}`} style={{ width: `${opt.sentiment}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Trend chart */}
            <section>
              <div className="text-[11px] font-medium uppercase tracking-wider text-[#9ca3af] mb-2">Trend (14d)</div>
              <AreaChart
                className="h-28"
                data={trendData}
                index="date"
                categories={['sentiment']}
                colors={['blue']}
                showLegend={false}
                showGridLines={false}
                curveType="monotone"
              />
            </section>

            {/* Keywords */}
            <section>
              <div className="text-[11px] font-medium uppercase tracking-wider text-[#9ca3af] mb-2">Keywords</div>
              <div className="flex flex-wrap gap-1.5">
                {selectedPoll.keywords.map((kw) => (
                  <span key={kw} className="rounded-full bg-[#f3f4f6] px-2 py-0.5 text-[11px] text-[#6b7280]">{kw}</span>
                ))}
              </div>
            </section>

            {/* Export */}
            <section>
              <div className="text-[11px] font-medium uppercase tracking-wider text-[#9ca3af] mb-2">Export</div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" className="rounded-lg text-[13px]" onClick={() => handleExport(selectedPoll, 'csv')}>
                  <Download className="h-3 w-3 mr-1" />CSV
                </Button>
                <Button variant="outline" size="sm" className="rounded-lg text-[13px]" onClick={() => handleExport(selectedPoll, 'json')}>
                  <FileJson className="h-3 w-3 mr-1" />JSON
                </Button>
              </div>
            </section>
          </div>
        </div>
      )}
    </div>
  )
}

function PropRow({ icon: Icon, label, children }: { icon: React.ElementType; label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-1.5">
      <Icon className="h-3 w-3 text-[#9ca3af] shrink-0" />
      <span className="text-[#9ca3af] text-[12px]">{label}:</span>
      <span className="text-[#111827] text-[12px]">{children}</span>
    </div>
  )
}
