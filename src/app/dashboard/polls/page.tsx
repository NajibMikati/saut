'use client'

import { useState, useMemo } from 'react'
import {
  Search,
  Star,
  Users,
  Radio,
  Zap,
  Calendar,
  Download,
  FileJson,
  Tag,
  Globe,
  Activity,
  ChevronRight,
} from 'lucide-react'
import { DonutChart, BarList, BadgeDelta } from '@tremor/react'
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
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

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

// ---------------------------------------------------------------------------
// Mock data
// ---------------------------------------------------------------------------

const INITIAL_POLLS: Poll[] = [
  { id: 'mp-001', question: "Is MITAI effective at driving Lebanon's digital transformation?", category: 'GOVERNMENT', region: 'Lebanon', sentiment: 58, voices: 423, velocity: 2.4, sources: 3, delta: -7, starred: true, created: '2d ago', options: [{ name: 'Yes, real progress', pct: 34, sentiment: 78 }, { name: 'Too early to tell', pct: 41, sentiment: 55 }, { name: 'No, just rhetoric', pct: 25, sentiment: 31 }], keywords: ['MITAI', 'digital', 'reform', 'government'] },
  { id: 'mp-002', question: 'Should Lebanon fast-track digital ID implementation?', category: 'TECH', region: 'Lebanon', sentiment: 71, voices: 189, velocity: 1.2, sources: 2, delta: 4, starred: false, created: '3d ago', options: [{ name: 'Yes, urgently needed', pct: 45, sentiment: 82 }, { name: 'Yes, but with safeguards', pct: 38, sentiment: 68 }, { name: 'No, privacy risk too high', pct: 17, sentiment: 29 }], keywords: ['digital ID', 'privacy', 'infrastructure'] },
  { id: 'mp-003', question: 'Do you trust Lebanese public institutions in 2026?', category: 'GOVERNMENT', region: 'Lebanon', sentiment: 44, voices: 892, velocity: 3.1, sources: 4, delta: -12, starred: true, created: '5d ago', options: [{ name: 'More than before', pct: 18, sentiment: 72 }, { name: 'Same as always', pct: 35, sentiment: 45 }, { name: 'Less than ever', pct: 47, sentiment: 22 }], keywords: ['trust', 'institutions', 'corruption'] },
  { id: 'mp-004', question: 'Is the Sofrecom-MITAI partnership good for Lebanon?', category: 'TECH', region: 'Lebanon', sentiment: 63, voices: 312, velocity: 1.5, sources: 2, delta: 2, starred: false, created: '4d ago', options: [{ name: 'Yes, brings expertise', pct: 42, sentiment: 76 }, { name: 'Skeptical but hopeful', pct: 35, sentiment: 52 }, { name: 'No, another MoU', pct: 23, sentiment: 28 }], keywords: ['Sofrecom', 'partnership', 'tech'] },
  { id: 'mp-005', question: 'Should Lebanon prioritize AI investment over basic infrastructure?', category: 'ECONOMICS', region: 'Lebanon', sentiment: 51, voices: 567, velocity: 1.8, sources: 3, delta: -3, starred: false, created: '6d ago', options: [{ name: 'AI first, leapfrog', pct: 22, sentiment: 68 }, { name: 'Fix basics first', pct: 51, sentiment: 41 }, { name: 'Do both simultaneously', pct: 27, sentiment: 62 }], keywords: ['AI', 'infrastructure', 'investment'] },
  { id: 'mp-006', question: 'Is Code for Lebanon effective at retaining tech talent?', category: 'TECH', region: 'Lebanon', sentiment: 55, voices: 234, velocity: 1.1, sources: 2, delta: 1, starred: false, created: '7d ago', options: [{ name: 'Yes, great initiative', pct: 31, sentiment: 71 }, { name: 'Too small to matter', pct: 44, sentiment: 42 }, { name: 'Brain drain is unstoppable', pct: 25, sentiment: 35 }], keywords: ['talent', 'brain drain', 'coding'] },
  { id: 'mp-007', question: "Do diaspora Lebanese trust the new government's reforms?", category: 'POLITICS', region: 'Diaspora', sentiment: 39, voices: 1045, velocity: 2.1, sources: 4, delta: -5, starred: true, created: '3d ago', options: [{ name: 'Cautiously optimistic', pct: 23, sentiment: 58 }, { name: 'Same promises', pct: 45, sentiment: 33 }, { name: 'Completely lost trust', pct: 32, sentiment: 19 }], keywords: ['diaspora', 'reform', 'trust'] },
  { id: 'mp-008', question: "Is Lebanon's National Digital Infrastructure plan realistic?", category: 'TECH', region: 'Lebanon', sentiment: 48, voices: 378, velocity: 1.4, sources: 3, delta: -2, starred: false, created: '8d ago', options: [{ name: 'Ambitious but achievable', pct: 28, sentiment: 72 }, { name: 'Good vision, bad execution', pct: 48, sentiment: 45 }, { name: 'Completely unrealistic', pct: 24, sentiment: 21 }], keywords: ['infrastructure', 'planning', 'execution'] },
]

const CATEGORIES = ['All', 'GOVERNMENT', 'TECH', 'ECONOMICS', 'POLITICS'] as const
const REGIONS = ['All', 'Lebanon', 'Diaspora', 'Middle East'] as const
const SENTIMENT_RANGES = ['All', 'Low', 'Medium', 'High'] as const

const CATEGORY_COLOR: Record<string, string> = {
  GOVERNMENT: 'bg-blue-500/15 text-blue-400 border-blue-500/20',
  TECH: 'bg-violet-500/15 text-violet-400 border-violet-500/20',
  ECONOMICS: 'bg-amber-500/15 text-amber-400 border-amber-500/20',
  POLITICS: 'bg-rose-500/15 text-rose-400 border-rose-500/20',
}

const DONUT_COLORS = ['emerald', 'cyan', 'amber', 'rose', 'violet', 'blue'] as const

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function sentimentColor(s: number): string {
  if (s < 40) return 'text-red-400'
  if (s <= 60) return 'text-amber-400'
  return 'text-emerald-400'
}

function sentimentBg(s: number): string {
  if (s < 40) return 'bg-red-500'
  if (s <= 60) return 'bg-amber-500'
  return 'bg-emerald-500'
}

function truncate(str: string, len: number): string {
  return str.length > len ? str.slice(0, len) + '…' : str
}

function matchesSentimentRange(sentiment: number, range: string): boolean {
  if (range === 'All') return true
  if (range === 'Low') return sentiment < 40
  if (range === 'Medium') return sentiment >= 40 && sentiment <= 70
  return sentiment > 70
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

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
    setPolls((prev) =>
      prev.map((p) => (p.id === id ? { ...p, starred: !p.starred } : p)),
    )
  }

  function handleExport(poll: Poll, format: 'csv' | 'json'): void {
    const payload =
      format === 'json'
        ? JSON.stringify(poll, null, 2)
        : [
            'Option,Percentage,Sentiment',
            ...poll.options.map((o) => `${o.name},${o.pct},${o.sentiment}`),
          ].join('\n')

    const blob = new Blob([payload], {
      type: format === 'json' ? 'application/json' : 'text/csv',
    })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${poll.id}.${format}`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-6 p-6">
      {/* Page header */}
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">All Polls</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Browse, filter, and inspect every tracked poll across your workspace.
        </p>
      </div>

      {/* ------------------------------------------------------------------ */}
      {/* Filter bar                                                         */}
      {/* ------------------------------------------------------------------ */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-wrap items-end gap-3">
            {/* Search */}
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
              <Input
                placeholder="Search polls…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-8"
              />
            </div>

            {/* Category */}
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger className="w-[150px]">
                <SelectValue placeholder="Category" />
              </SelectTrigger>
              <SelectContent>
                {CATEGORIES.map((c) => (
                  <SelectItem key={c} value={c}>
                    {c === 'All' ? 'All Categories' : c.charAt(0) + c.slice(1).toLowerCase()}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Region */}
            <Select value={region} onValueChange={setRegion}>
              <SelectTrigger className="w-[150px]">
                <SelectValue placeholder="Region" />
              </SelectTrigger>
              <SelectContent>
                {REGIONS.map((r) => (
                  <SelectItem key={r} value={r}>
                    {r === 'All' ? 'All Regions' : r}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Sentiment range */}
            <div className="flex items-center gap-1 rounded-md border p-0.5">
              {SENTIMENT_RANGES.map((r) => (
                <Button
                  key={r}
                  size="sm"
                  variant={sentimentRange === r ? 'default' : 'ghost'}
                  className="h-7 px-2.5 text-xs"
                  onClick={() => setSentimentRange(r)}
                >
                  {r === 'All' ? 'All' : r === 'Low' ? '0-40' : r === 'Medium' ? '40-70' : '70+'}
                </Button>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* ------------------------------------------------------------------ */}
      {/* Polls table                                                        */}
      {/* ------------------------------------------------------------------ */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base">
              {filtered.length} poll{filtered.length !== 1 && 's'}
            </CardTitle>
            <span className="text-xs text-muted-foreground tabular-nums">
              {polls.filter((p) => p.starred).length} starred
            </span>
          </div>
        </CardHeader>
        <CardContent className="px-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-10 pl-4" />
                <TableHead className="min-w-[260px]">Poll</TableHead>
                <TableHead>Category</TableHead>
                <TableHead className="text-right">Sentiment</TableHead>
                <TableHead className="text-right">Voices</TableHead>
                <TableHead className="text-right">Sources</TableHead>
                <TableHead className="text-right">Velocity</TableHead>
                <TableHead className="text-right">24h Δ</TableHead>
                <TableHead className="text-right pr-4">Created</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((poll) => (
                <TableRow
                  key={poll.id}
                  className="cursor-pointer group"
                  onClick={() => setSelectedPoll(poll)}
                >
                  {/* Star */}
                  <TableCell className="pl-4">
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        toggleStar(poll.id)
                      }}
                      className="focus:outline-none"
                    >
                      <Star
                        className={`h-4 w-4 transition-colors ${
                          poll.starred
                            ? 'fill-yellow-400 text-yellow-400'
                            : 'text-zinc-600 hover:text-zinc-400'
                        }`}
                      />
                    </button>
                  </TableCell>

                  {/* Question */}
                  <TableCell className="font-medium text-sm">
                    <div className="flex items-center gap-2">
                      <span className="group-hover:text-foreground transition-colors">
                        {truncate(poll.question, 60)}
                      </span>
                      <ChevronRight className="h-3.5 w-3.5 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                    </div>
                  </TableCell>

                  {/* Category */}
                  <TableCell>
                    <Badge
                      variant="outline"
                      className={`text-[11px] font-medium ${CATEGORY_COLOR[poll.category] ?? ''}`}
                    >
                      {poll.category}
                    </Badge>
                  </TableCell>

                  {/* Sentiment */}
                  <TableCell className="text-right">
                    <span className={`font-mono text-sm font-medium ${sentimentColor(poll.sentiment)}`}>
                      {poll.sentiment}
                    </span>
                  </TableCell>

                  {/* Voices */}
                  <TableCell className="text-right font-mono text-sm text-muted-foreground">
                    {poll.voices.toLocaleString()}
                  </TableCell>

                  {/* Sources */}
                  <TableCell className="text-right font-mono text-sm text-muted-foreground">
                    {poll.sources}
                  </TableCell>

                  {/* Velocity */}
                  <TableCell className="text-right font-mono text-sm text-muted-foreground">
                    {poll.velocity}×
                  </TableCell>

                  {/* Delta */}
                  <TableCell className="text-right">
                    <BadgeDelta
                      deltaType={
                        poll.delta > 0
                          ? 'increase'
                          : poll.delta < 0
                            ? 'decrease'
                            : 'unchanged'
                      }
                      size="sm"
                    >
                      {poll.delta > 0 ? '+' : ''}
                      {poll.delta}
                    </BadgeDelta>
                  </TableCell>

                  {/* Created */}
                  <TableCell className="text-right pr-4 text-xs text-muted-foreground">
                    {poll.created}
                  </TableCell>
                </TableRow>
              ))}

              {filtered.length === 0 && (
                <TableRow>
                  <TableCell colSpan={9} className="text-center py-12 text-muted-foreground">
                    No polls match the current filters.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* ------------------------------------------------------------------ */}
      {/* Detail sheet                                                       */}
      {/* ------------------------------------------------------------------ */}
      <Sheet open={!!selectedPoll} onOpenChange={(open) => !open && setSelectedPoll(null)}>
        <SheetContent side="right" className="w-full sm:max-w-lg overflow-y-auto">
          {selectedPoll && (
            <>
              <SheetHeader className="pr-8">
                <SheetTitle className="text-base leading-snug">
                  {selectedPoll.question}
                </SheetTitle>
              </SheetHeader>

              <div className="px-4 pb-6 space-y-6">
                {/* Properties */}
                <section className="space-y-3">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Properties
                  </h4>
                  <div className="grid grid-cols-2 gap-y-2.5 gap-x-4 text-sm">
                    <Property icon={Tag} label="Category">
                      <Badge
                        variant="outline"
                        className={`text-[11px] ${CATEGORY_COLOR[selectedPoll.category] ?? ''}`}
                      >
                        {selectedPoll.category}
                      </Badge>
                    </Property>
                    <Property icon={Globe} label="Region">
                      {selectedPoll.region}
                    </Property>
                    <Property icon={Radio} label="Sources">
                      {selectedPoll.sources} platform{selectedPoll.sources !== 1 && 's'}
                    </Property>
                    <Property icon={Calendar} label="Created">
                      {selectedPoll.created}
                    </Property>
                    <Property icon={Users} label="Voices">
                      {selectedPoll.voices.toLocaleString()}
                    </Property>
                    <Property icon={Activity} label="Status">
                      <span className="flex items-center gap-1.5">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                        Active
                      </span>
                    </Property>
                  </div>
                </section>

                {/* Donut chart */}
                <section className="space-y-3">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Results Distribution
                  </h4>
                  <DonutChart
                    data={selectedPoll.options.map((o) => ({
                      name: o.name,
                      value: o.pct,
                    }))}
                    category="value"
                    index="name"
                    colors={[...DONUT_COLORS].slice(0, selectedPoll.options.length)}
                    className="h-44"
                    showLabel
                    valueFormatter={(v: number) => `${v}%`}
                  />
                </section>

                {/* Sentiment breakdown */}
                <section className="space-y-3">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Sentiment by Option
                  </h4>
                  <div className="space-y-3">
                    {selectedPoll.options.map((opt) => (
                      <div key={opt.name} className="space-y-1">
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-muted-foreground truncate max-w-[200px]">
                            {opt.name}
                          </span>
                          <span className={`font-mono font-medium ${sentimentColor(opt.sentiment)}`}>
                            {opt.sentiment}
                          </span>
                        </div>
                        <div className="h-1.5 rounded-full bg-zinc-800 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all ${sentimentBg(opt.sentiment)}`}
                            style={{ width: `${opt.sentiment}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

                {/* Option breakdown bar list */}
                <section className="space-y-3">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Response Breakdown
                  </h4>
                  <BarList
                    data={selectedPoll.options.map((o) => ({
                      name: o.name,
                      value: o.pct,
                    }))}
                    valueFormatter={(v: number) => `${v}%`}
                    color="blue"
                    className="text-sm"
                  />
                </section>

                {/* Keywords */}
                <section className="space-y-3">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Keywords
                  </h4>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedPoll.keywords.map((kw) => (
                      <Badge key={kw} variant="secondary" className="text-xs font-normal">
                        {kw}
                      </Badge>
                    ))}
                  </div>
                </section>

                {/* Export buttons */}
                <section className="space-y-3">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Export
                  </h4>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleExport(selectedPoll, 'csv')}
                    >
                      <Download className="h-3.5 w-3.5 mr-1.5" />
                      CSV
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleExport(selectedPoll, 'json')}
                    >
                      <FileJson className="h-3.5 w-3.5 mr-1.5" />
                      JSON
                    </Button>
                  </div>
                </section>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Small helper component for property rows
// ---------------------------------------------------------------------------

function Property({
  icon: Icon,
  label,
  children,
}: {
  icon: React.ElementType
  label: string
  children: React.ReactNode
}): React.ReactElement {
  return (
    <div className="flex items-center gap-2">
      <Icon className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
      <span className="text-muted-foreground">{label}:</span>
      <span className="text-foreground">{children}</span>
    </div>
  )
}
