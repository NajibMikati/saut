'use client'

import { useState, useCallback, useMemo, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import Link from 'next/link'
import type { Poll, PollOption, PollTrend, Tier } from '@/types'
import type { DashboardStats } from '@/lib/poll-store'
import { POLL_COLORS } from '@/lib/constants'
import { cn, formatNumber, formatDelta, deltaColor, timeAgo } from '@/lib/utils'
import { PieChart } from '@/components/polls/PieChart'
import { SparklineChart } from '@/components/polls/SparklineChart'
import { TrendChart } from '@/components/polls/TrendChart'
import { SentimentScore } from '@/components/polls/SentimentScore'
import { KeywordChips } from '@/components/polls/KeywordChips'
import { UserButton } from '@clerk/nextjs'

type View = 'overview' | 'polls' | 'watchlist' | 'analytics' | 'alerts'
type SortKey = 'date' | 'sentiment' | 'posts' | 'delta'

interface DashboardClientProps {
  tier: Tier
  stats: DashboardStats
  watchlistPolls: Poll[]
  watchlistOptions: Record<string, PollOption[]>
  watchlistTrends: Record<string, PollTrend[]>
  allPolls: Poll[]
  allOptions: Record<string, PollOption[]>
  allTrends: Record<string, PollTrend[]>
}

/* ────────────────────────────────────────────────────────────────
   Icons — 18×18, 1.5 stroke, round joins
   ──────────────────────────────────────────────────────────────── */

function Icon({ d, filled }: { d: string; filled?: boolean }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
    </svg>
  )
}

const ico = {
  overview: <><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/></svg></>,
  polls: <Icon d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" />,
  star: <Icon d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />,
  starFilled: <Icon d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" filled />,
  analytics: <Icon d="M18 20V10M12 20V4M6 20v-6" />,
  alerts: <Icon d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 0 1-3.46 0" />,
  search: <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/></svg>,
  close: <Icon d="M18 6L6 18M6 6l12 12" />,
  download: <Icon d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3" />,
  external: <Icon d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14L21 3" />,
  menu: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M4 6h16M4 12h16M4 18h16"/></svg>,
}

/* ────────────────────────────────────────────────────────────────
   Small UI pieces
   ──────────────────────────────────────────────────────────────── */

function SidebarItem({ icon, label, active, count, onClick }: {
  icon: React.ReactNode; label: string; active: boolean; count?: number; onClick: () => void
}) {
  return (
    <button onClick={onClick} className={cn(
      'w-full flex items-center gap-2.5 px-2.5 py-[7px] rounded-lg text-[13px] font-medium transition-all duration-75',
      active ? 'bg-gray-900 text-white' : 'text-gray-500 hover:text-gray-900 hover:bg-gray-100'
    )}>
      <span className="shrink-0">{icon}</span>
      <span className="flex-1 text-left">{label}</span>
      {count !== undefined && count > 0 && (
        <span className={cn('text-[11px] tabular-nums px-1.5 py-0.5 rounded-md font-medium',
          active ? 'bg-white/20 text-white/80' : 'bg-gray-100 text-gray-400'
        )}>{count}</span>
      )}
    </button>
  )
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return <p className="px-2.5 pt-6 pb-1 text-[11px] font-semibold text-gray-400 uppercase tracking-wider">{children}</p>
}

function CategoryBadge({ category }: { category: string }) {
  const map: Record<string, string> = {
    Politics: 'bg-blue-50 text-blue-600', Economics: 'bg-emerald-50 text-emerald-600',
    Tech: 'bg-violet-50 text-violet-600', Culture: 'bg-pink-50 text-pink-600',
    Climate: 'bg-teal-50 text-teal-600', Sports: 'bg-orange-50 text-orange-600',
    Companies: 'bg-indigo-50 text-indigo-600', Trending: 'bg-gray-100 text-gray-600',
  }
  return <span className={cn('text-[10px] font-semibold uppercase tracking-wide px-1.5 py-0.5 rounded-md', map[category] ?? 'bg-gray-100 text-gray-500')}>{category}</span>
}

function SentimentBadge({ score }: { score: number }) {
  const c = score >= 70 ? 'bg-emerald-50 text-emerald-600' : score >= 40 ? 'bg-amber-50 text-amber-600' : 'bg-red-50 text-red-500'
  return <span className={cn('text-[11px] font-semibold tabular-nums px-1.5 py-0.5 rounded-md', c)}>{score}</span>
}

function Stat({ label, value, sub }: { label: string; value: string | number; sub?: string }) {
  return (
    <div className="rounded-xl border border-gray-100 bg-white p-4">
      <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider">{label}</p>
      <p className="text-xl font-semibold text-gray-900 mt-1 tabular-nums">{value}</p>
      {sub && <p className="text-[11px] text-gray-400 mt-0.5">{sub}</p>}
    </div>
  )
}

/* ────────────────────────────────────────────────────────────────
   Poll row — Linear issue-list style
   ──────────────────────────────────────────────────────────────── */

function PollRow({ poll, options, starred, selected, onClick, onStar }: {
  poll: Poll; options: PollOption[]; starred: boolean; selected: boolean; onClick: () => void; onStar: () => void
}) {
  const avg = options.length ? Math.round(options.reduce((s, o) => s + o.sentiment_score, 0) / options.length) : 0
  const posts = options.reduce((s, o) => s + o.post_count, 0)
  const top = options.length ? [...options].sort((a, b) => b.percentage - a.percentage)[0] : null

  return (
    <div onClick={onClick} className={cn(
      'flex items-center gap-3 px-4 py-2.5 cursor-pointer transition-colors border-b border-gray-50 group',
      selected ? 'bg-gray-50' : 'hover:bg-gray-50/60'
    )}>
      <button onClick={(e) => { e.stopPropagation(); onStar() }}
        className={cn('shrink-0 transition-all', starred ? 'text-amber-400' : 'text-gray-200 opacity-0 group-hover:opacity-100')}>
        {starred ? ico.starFilled : ico.star}
      </button>
      <span className={cn('w-[6px] h-[6px] rounded-full shrink-0', poll.is_live ? 'bg-emerald-400' : 'bg-gray-200')} />
      <p className="flex-1 text-[13px] font-medium text-gray-800 truncate">{poll.topic}</p>
      <span className="hidden md:inline-block shrink-0"><CategoryBadge category={poll.category} /></span>
      {top && (
        <span className="hidden lg:flex items-center gap-1.5 shrink-0 w-24">
          <span className="flex-1 h-1 rounded-full bg-gray-100 overflow-hidden"><span className="block h-full rounded-full bg-blue-400" style={{ width: `${top.percentage}%` }} /></span>
          <span className="text-[10px] tabular-nums text-gray-400 font-medium">{top.percentage}%</span>
        </span>
      )}
      <span className="hidden sm:inline-block shrink-0"><SentimentBadge score={avg} /></span>
      <span className="text-[11px] tabular-nums text-gray-400 w-12 text-right shrink-0">{formatNumber(posts)}</span>
      <span className="text-[11px] text-gray-400 w-14 text-right shrink-0">{timeAgo(poll.created_at)}</span>
    </div>
  )
}

/* ────────────────────────────────────────────────────────────────
   Detail panel — slides in from right
   ──────────────────────────────────────────────────────────────── */

function Detail({ poll, options, trends, onClose, starred, onStar }: {
  poll: Poll; options: PollOption[]; trends: PollTrend[]; onClose: () => void; starred: boolean; onStar: () => void
}) {
  const avg = options.length ? Math.round(options.reduce((s, o) => s + o.sentiment_score, 0) / options.length) : 0
  const posts = options.reduce((s, o) => s + o.post_count, 0)
  const names = options.map((o) => o.name)
  const [exporting, setExporting] = useState(false)

  const dl = useCallback(async (fmt: 'csv' | 'json') => {
    setExporting(true)
    try {
      const r = await fetch(`/api/export?poll_id=${poll.id}&format=${fmt}`)
      if (!r.ok) return
      const b = await r.blob(); const u = URL.createObjectURL(b)
      Object.assign(document.createElement('a'), { href: u, download: `saut-${poll.id}.${fmt}` }).click()
      URL.revokeObjectURL(u)
    } finally { setExporting(false) }
  }, [poll.id])

  return (
    <motion.div initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 16 }}
      transition={{ duration: 0.12 }}
      className="w-[380px] xl:w-[420px] shrink-0 border-l border-gray-100 bg-white overflow-y-auto h-full">

      {/* Header */}
      <div className="sticky top-0 z-10 bg-white/90 backdrop-blur-md border-b border-gray-100 px-5 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <CategoryBadge category={poll.category} />
          {poll.is_live && (
            <span className="flex items-center gap-1 text-[10px] font-semibold text-emerald-500 uppercase tracking-wider">
              <span className="w-[5px] h-[5px] rounded-full bg-emerald-400 animate-pulse" /> Live
            </span>
          )}
        </div>
        <div className="flex items-center gap-0.5">
          <button onClick={onStar} className={cn('p-1.5 rounded-lg transition-colors', starred ? 'text-amber-400' : 'text-gray-300 hover:text-gray-500')}>
            {starred ? ico.starFilled : ico.star}
          </button>
          <Link href={`/poll/${poll.id}`} className="p-1.5 rounded-lg text-gray-300 hover:text-gray-500 transition-colors">{ico.external}</Link>
          <button onClick={onClose} className="p-1.5 rounded-lg text-gray-300 hover:text-gray-500 transition-colors">{ico.close}</button>
        </div>
      </div>

      <div className="p-5 space-y-5">
        <div>
          <h2 className="text-[15px] font-semibold text-gray-900 leading-snug">{poll.topic}</h2>
          <p className="text-[12px] text-gray-400 mt-1.5">{formatNumber(posts)} posts · {timeAgo(poll.updated_at)}{poll.region && ` · ${poll.region}`}</p>
        </div>

        {/* Properties */}
        <div className="rounded-xl border border-gray-100 overflow-hidden divide-y divide-gray-50">
          <Prop label="Status" v={<span className="flex items-center gap-1.5 text-[13px] text-gray-700"><span className={cn('w-[6px] h-[6px] rounded-full', poll.is_live ? 'bg-emerald-400' : 'bg-gray-300')} />{poll.status === 'active' ? 'Active' : poll.status}</span>} />
          <Prop label="Sentiment" v={<SentimentBadge score={avg} />} />
          <Prop label="Category" v={<CategoryBadge category={poll.category} />} />
          {poll.region && <Prop label="Region" v={<span className="text-[13px] text-gray-600">{poll.region}</span>} />}
          <Prop label="Posts" v={<span className="text-[13px] tabular-nums text-gray-600">{formatNumber(posts)}</span>} />
          <Prop label="Created" v={<span className="text-[13px] text-gray-500">{new Date(poll.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>} />
        </div>

        {/* Results */}
        <Panel title="Results">
          <div className="flex gap-4">
            <div className="w-20 shrink-0"><PieChart options={options} size="compact" /></div>
            <div className="flex-1 space-y-1.5">
              {options.map((o, i) => (
                <div key={o.name} className="flex items-center justify-between text-[12px]">
                  <span className="flex items-center gap-1.5 text-gray-600 truncate min-w-0">
                    <span className="w-[7px] h-[7px] rounded-full shrink-0" style={{ backgroundColor: POLL_COLORS[i % POLL_COLORS.length] }} />
                    {o.name}
                  </span>
                  <span className="flex items-center gap-2 shrink-0 tabular-nums">
                    <span className="font-semibold text-gray-900">{o.percentage}%</span>
                    <span className={cn('text-[10px]', deltaColor(o.delta_24h))}>{formatDelta(o.delta_24h)}</span>
                  </span>
                </div>
              ))}
            </div>
          </div>
        </Panel>

        {/* Trend */}
        {trends.length > 0 && <Panel title="Trend"><TrendChart trends={trends} optionNames={names} light /></Panel>}

        {/* Sentiment per option */}
        <Panel title="Sentiment">
          <div className="space-y-2">
            {options.map((o) => (
              <div key={o.name} className="flex items-center justify-between">
                <span className="text-[12px] text-gray-500 truncate">{o.name}</span>
                <div className="flex items-center gap-2">
                  <div className="w-14 h-1 rounded-full bg-gray-100 overflow-hidden">
                    <div className="h-full rounded-full" style={{ width: `${o.sentiment_score}%`, backgroundColor: o.sentiment_score >= 70 ? '#10B981' : o.sentiment_score >= 40 ? '#F59E0B' : '#EF4444' }} />
                  </div>
                  <span className="text-[11px] tabular-nums font-medium text-gray-600">{o.sentiment_score}</span>
                </div>
              </div>
            ))}
          </div>
        </Panel>

        {/* Keywords */}
        {options.some((o) => o.keywords.length > 0) && (
          <Panel title="Keywords"><KeywordChips keywords={options.flatMap((o) => o.keywords).slice(0, 12)} /></Panel>
        )}

        {/* Actions */}
        <div className="flex items-center gap-2 pt-2">
          <Link href={`/poll/${poll.id}`} className="flex-1 h-9 rounded-lg bg-gray-900 text-white text-[12px] font-medium flex items-center justify-center hover:bg-gray-800 transition-colors">
            View Full Poll
          </Link>
          <button onClick={() => dl('csv')} disabled={exporting} className="h-9 px-3 rounded-lg border border-gray-200 text-[12px] font-medium text-gray-600 hover:bg-gray-50 transition-colors">CSV</button>
          <button onClick={() => dl('json')} disabled={exporting} className="h-9 px-3 rounded-lg border border-gray-200 text-[12px] font-medium text-gray-600 hover:bg-gray-50 transition-colors">JSON</button>
        </div>
      </div>
    </motion.div>
  )
}

function Prop({ label, v }: { label: string; v: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between px-3.5 py-2.5 hover:bg-gray-50/60 transition-colors">
      <span className="text-[12px] text-gray-400">{label}</span>{v}
    </div>
  )
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return <div><p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider mb-2.5">{title}</p>{children}</div>
}

/* ────────────────────────────────────────────────────────────────
   Bar chart (reusable)
   ──────────────────────────────────────────────────────────────── */

function BarRows({ data }: { data: Record<string, number> }) {
  const sorted = Object.entries(data).sort(([, a], [, b]) => b - a)
  const max = sorted[0]?.[1] ?? 1
  return (
    <div className="space-y-2">
      {sorted.map(([k, v]) => (
        <div key={k} className="flex items-center gap-3">
          <span className="w-20 shrink-0 text-[12px] text-gray-500 truncate">{k}</span>
          <div className="flex-1 h-[5px] rounded-full bg-gray-100 overflow-hidden">
            <motion.div className="h-full rounded-full bg-gray-900" initial={{ width: 0 }} animate={{ width: `${(v / max) * 100}%` }} transition={{ duration: 0.5 }} />
          </div>
          <span className="w-6 text-right text-[11px] tabular-nums text-gray-400 font-medium">{v}</span>
        </div>
      ))}
    </div>
  )
}

/* ────────────────────────────────────────────────────────────────
   MAIN DASHBOARD
   ──────────────────────────────────────────────────────────────── */

export function DashboardClient({
  tier, stats, watchlistPolls, watchlistOptions, watchlistTrends,
  allPolls, allOptions, allTrends,
}: DashboardClientProps) {
  const [view, setView] = useState<View>('overview')
  const [sel, setSel] = useState<string | null>(null)
  const [watched, setWatched] = useState(() => new Set(watchlistPolls.map((p) => p.id)))
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('all')
  const [sort, setSort] = useState<SortKey>('date')
  const [mob, setMob] = useState(false)
  const [cmdOpen, setCmdOpen] = useState(false)
  const cmdRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const fn = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') { e.preventDefault(); setCmdOpen(true); setTimeout(() => cmdRef.current?.focus(), 40) }
      if (e.key === 'Escape') { setCmdOpen(false); setSel(null) }
    }
    window.addEventListener('keydown', fn)
    return () => window.removeEventListener('keydown', fn)
  }, [])

  const toggle = useCallback(async (id: string) => {
    const has = watched.has(id)
    setWatched((p) => { const n = new Set(p); has ? n.delete(id) : n.add(id); return n })
    try { await fetch('/api/dashboard/watchlist', { method: has ? 'DELETE' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ poll_id: id }) }) }
    catch { setWatched((p) => { const n = new Set(p); has ? n.add(id) : n.delete(id); return n }) }
  }, [watched])

  const cats = useMemo(() => ['all', ...Array.from(new Set(allPolls.map((p) => p.category))).sort()], [allPolls])

  const sortedPolls = useCallback((src: Poll[]) => {
    let list = src
    if (cat !== 'all') list = list.filter((p) => p.category === cat)
    if (q.trim()) { const lc = q.toLowerCase(); list = list.filter((p) => p.topic.toLowerCase().includes(lc)) }
    return [...list].sort((a, b) => {
      const ao = allOptions[a.id] ?? [], bo = allOptions[b.id] ?? []
      if (sort === 'date') return new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      if (sort === 'posts') return bo.reduce((s, o) => s + o.post_count, 0) - ao.reduce((s, o) => s + o.post_count, 0)
      if (sort === 'sentiment') return (bo.length ? bo.reduce((s, o) => s + o.sentiment_score, 0) / bo.length : 0) - (ao.length ? ao.reduce((s, o) => s + o.sentiment_score, 0) / ao.length : 0)
      if (sort === 'delta') return (bo.length ? Math.max(...bo.map((o) => Math.abs(o.delta_24h))) : 0) - (ao.length ? Math.max(...ao.map((o) => Math.abs(o.delta_24h))) : 0)
      return 0
    })
  }, [cat, q, sort, allOptions])

  const selPoll = sel ? allPolls.find((p) => p.id === sel) : null
  const wlPolls = useMemo(() => allPolls.filter((p) => watched.has(p.id)), [allPolls, watched])

  return (
    <div className="flex h-screen overflow-hidden bg-[#FAFAFA]" style={{ fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif" }}>

      {/* Mobile overlay */}
      {mob && <div className="lg:hidden fixed inset-0 z-40 bg-black/20" onClick={() => setMob(false)} />}

      {/* Mobile hamburger */}
      <button onClick={() => setMob(!mob)}
        className="lg:hidden fixed top-3 left-3 z-50 w-9 h-9 rounded-lg bg-white border border-gray-200 flex items-center justify-center shadow-sm text-gray-500">
        {mob ? ico.close : ico.menu}
      </button>

      {/* ── Sidebar ── */}
      <aside className={cn(
        'fixed lg:relative z-40 top-0 left-0 h-full w-[232px] bg-white border-r border-gray-100 flex flex-col transition-transform duration-150',
        mob ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
      )}>
        {/* Company header */}
        <div className="px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-gray-900 flex items-center justify-center">
              <span className="text-[11px] font-bold text-white">S</span>
            </div>
            <div>
              <p className="text-[13px] font-semibold text-gray-900 leading-none">SAUT</p>
              <p className="text-[10px] text-gray-400 mt-0.5">Sentiment Intelligence</p>
            </div>
          </div>
          <button onClick={() => { setCmdOpen(true); setTimeout(() => cmdRef.current?.focus(), 40) }}
            className="w-7 h-7 rounded-lg flex items-center justify-center text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors">
            {ico.search}
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-2.5 overflow-y-auto pb-2">
          <div className="space-y-0.5">
            <SidebarItem icon={ico.overview} label="Overview" active={view === 'overview'} onClick={() => { setView('overview'); setMob(false) }} />
            <SidebarItem icon={ico.polls} label="All Polls" active={view === 'polls'} count={allPolls.length} onClick={() => { setView('polls'); setMob(false) }} />
            <SidebarItem icon={ico.star} label="Watchlist" active={view === 'watchlist'} count={watched.size || undefined} onClick={() => { setView('watchlist'); setMob(false) }} />
            <SidebarItem icon={ico.analytics} label="Analytics" active={view === 'analytics'} onClick={() => { setView('analytics'); setMob(false) }} />
            <SidebarItem icon={ico.alerts} label="Alerts" active={view === 'alerts'} onClick={() => { setView('alerts'); setMob(false) }} />
          </div>

          {/* Starred polls */}
          {wlPolls.length > 0 && (
            <>
              <SectionLabel>Starred</SectionLabel>
              <div className="space-y-0.5">
                {wlPolls.slice(0, 6).map((p) => (
                  <button key={p.id} onClick={() => { setSel(p.id); setView('polls'); setMob(false) }}
                    className={cn('w-full flex items-center gap-2 px-2.5 py-[6px] rounded-lg text-[12px] transition-colors truncate',
                      sel === p.id ? 'bg-gray-100 text-gray-900' : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50')}>
                    <span className={cn('w-[5px] h-[5px] rounded-full shrink-0', p.is_live ? 'bg-emerald-400' : 'bg-gray-300')} />
                    <span className="truncate">{p.topic}</span>
                  </button>
                ))}
              </div>
            </>
          )}
        </nav>

        {/* User */}
        <div className="px-3.5 py-3.5 border-t border-gray-100">
          <div className="flex items-center gap-2.5">
            <UserButton afterSignOutUrl="/dashboard" appearance={{ elements: { avatarBox: 'w-7 h-7' } }} />
            <div className="min-w-0 flex-1">
              <p className="text-[12px] font-medium text-gray-800 truncate">Dashboard</p>
              <p className="text-[10px] text-gray-400 capitalize">{tier} plan</p>
            </div>
          </div>
        </div>
      </aside>

      {/* ── Content + Detail ── */}
      <div className="flex-1 flex overflow-hidden">
        <main className="flex-1 overflow-y-auto bg-[#FAFAFA]">

          {/* Command palette */}
          <AnimatePresence>
            {cmdOpen && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                className="fixed inset-0 z-50 flex items-start justify-center pt-[18vh] bg-black/15 backdrop-blur-[2px]" onClick={() => setCmdOpen(false)}>
                <motion.div initial={{ opacity: 0, y: -8, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -8, scale: 0.98 }}
                  transition={{ duration: 0.1 }}
                  className="bg-white rounded-xl shadow-2xl border border-gray-200/80 w-full max-w-md overflow-hidden" onClick={(e) => e.stopPropagation()}>
                  <div className="flex items-center gap-3 px-4 py-3 border-b border-gray-100">
                    <span className="text-gray-400">{ico.search}</span>
                    <input ref={cmdRef} type="text" placeholder="Search polls..." value={q}
                      onChange={(e) => setQ(e.target.value)}
                      onKeyDown={(e) => { if (e.key === 'Enter') { setCmdOpen(false); setView('polls') } }}
                      className="flex-1 text-[14px] text-gray-900 placeholder:text-gray-300 focus:outline-none bg-transparent" />
                    <kbd className="hidden sm:inline text-[10px] text-gray-300 bg-gray-100 px-1.5 py-0.5 rounded font-mono">esc</kbd>
                  </div>
                  {q.trim() && (
                    <div className="max-h-60 overflow-y-auto py-1">
                      {allPolls.filter((p) => p.topic.toLowerCase().includes(q.toLowerCase())).slice(0, 8).map((p) => (
                        <button key={p.id} onClick={() => { setSel(p.id); setView('polls'); setCmdOpen(false) }}
                          className="w-full flex items-center gap-3 px-4 py-2 text-left hover:bg-gray-50 transition-colors">
                          <span className={cn('w-[5px] h-[5px] rounded-full shrink-0', p.is_live ? 'bg-emerald-400' : 'bg-gray-200')} />
                          <span className="text-[13px] text-gray-700 truncate flex-1">{p.topic}</span>
                          <CategoryBadge category={p.category} />
                        </button>
                      ))}
                    </div>
                  )}
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>

          <AnimatePresence mode="wait">
            {view === 'overview' && <Fade key="ov"><Overview stats={stats} polls={allPolls} opts={allOptions} watched={watched} onStar={toggle} onSel={setSel} goTo={setView} /></Fade>}
            {view === 'polls' && <Fade key="po"><PollsList polls={sortedPolls(allPolls)} opts={allOptions} watched={watched} sel={sel} onSel={setSel} onStar={toggle} q={q} setQ={setQ} cat={cat} setCat={setCat} cats={cats} sort={sort} setSort={setSort} title="All Polls" /></Fade>}
            {view === 'watchlist' && <Fade key="wl"><PollsList polls={sortedPolls(wlPolls)} opts={allOptions} watched={watched} sel={sel} onSel={setSel} onStar={toggle} q={q} setQ={setQ} cat={cat} setCat={setCat} cats={cats} sort={sort} setSort={setSort} title="Watchlist" empty="Star polls to track them here." /></Fade>}
            {view === 'analytics' && <Fade key="an"><Analytics stats={stats} polls={allPolls} opts={allOptions} /></Fade>}
            {view === 'alerts' && <Fade key="al"><Alerts /></Fade>}
          </AnimatePresence>
        </main>

        {/* Detail panel */}
        <AnimatePresence>
          {selPoll && (
            <Detail key={selPoll.id} poll={selPoll} options={allOptions[selPoll.id] ?? []}
              trends={allTrends[selPoll.id] ?? []} onClose={() => setSel(null)}
              starred={watched.has(selPoll.id)} onStar={() => toggle(selPoll.id)} />
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}

function Fade({ children }: { children: React.ReactNode }) {
  return <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.08 }}>{children}</motion.div>
}

/* ────────────────────────────────────────────────────────────────
   VIEW: Overview
   ──────────────────────────────────────────────────────────────── */

function Overview({ stats, polls, opts, watched, onStar, onSel, goTo }: {
  stats: DashboardStats; polls: Poll[]; opts: Record<string, PollOption[]>
  watched: Set<string>; onStar: (id: string) => void; onSel: (id: string) => void; goTo: (v: View) => void
}) {
  const movers = useMemo(() =>
    [...polls].map((p) => { const o = opts[p.id] ?? []; return { p, d: o.length ? Math.max(...o.map((x) => Math.abs(x.delta_24h))) : 0 } })
      .sort((a, b) => b.d - a.d).slice(0, 5).map((x) => x.p), [polls, opts])

  return (
    <div className="p-6 lg:p-8 max-w-5xl space-y-8">
      <div>
        <h1 className="text-[20px] font-semibold text-gray-900 tracking-tight">Overview</h1>
        <p className="text-[13px] text-gray-400 mt-0.5">Sentiment intelligence across all active polls</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Stat label="Active Polls" value={stats.activePolls} sub={`${stats.totalPolls} total`} />
        <Stat label="Voices" value={formatNumber(stats.totalVoices)} sub="All platforms" />
        <Stat label="Sources" value={formatNumber(stats.totalSources)} sub="News & media" />
        <Stat label="Avg Sentiment" value={stats.avgSentiment} sub="Global average" />
      </div>

      <Card title="Biggest 24h Movers">
        {movers.map((p) => <PollRow key={p.id} poll={p} options={opts[p.id] ?? []} starred={watched.has(p.id)} selected={false} onClick={() => onSel(p.id)} onStar={() => onStar(p.id)} />)}
      </Card>

      <div className="flex items-center justify-between">
        <h2 className="text-[13px] font-semibold text-gray-900">Recent Polls</h2>
        <button onClick={() => goTo('polls')} className="text-[12px] text-blue-500 hover:text-blue-600 font-medium">View all</button>
      </div>
      <Card>
        {polls.slice(0, 8).map((p) => <PollRow key={p.id} poll={p} options={opts[p.id] ?? []} starred={watched.has(p.id)} selected={false} onClick={() => onSel(p.id)} onStar={() => onStar(p.id)} />)}
      </Card>
    </div>
  )
}

/* ────────────────────────────────────────────────────────────────
   VIEW: Polls List (All Polls + Watchlist)
   ──────────────────────────────────────────────────────────────── */

function PollsList({ polls, opts, watched, sel, onSel, onStar, q, setQ, cat, setCat, cats, sort, setSort, title, empty }: {
  polls: Poll[]; opts: Record<string, PollOption[]>; watched: Set<string>; sel: string | null
  onSel: (id: string) => void; onStar: (id: string) => void; q: string; setQ: (s: string) => void
  cat: string; setCat: (s: string) => void; cats: string[]; sort: SortKey; setSort: (s: SortKey) => void
  title: string; empty?: string
}) {
  return (
    <div>
      {/* Toolbar */}
      <div className="sticky top-0 z-10 bg-[#FAFAFA]/90 backdrop-blur-md border-b border-gray-100 px-4 py-2 flex items-center gap-3">
        <h2 className="text-[13px] font-semibold text-gray-900 shrink-0">{title}</h2>
        <span className="text-[11px] text-gray-400 tabular-nums">{polls.length}</span>
        <div className="flex-1" />
        <div className="flex items-center gap-2">
          <div className="relative">
            <span className="absolute left-2 top-1/2 -translate-y-1/2 text-gray-300">{ico.search}</span>
            <input type="text" placeholder="Filter..." value={q} onChange={(e) => setQ(e.target.value)}
              className="h-7 w-36 pl-7 pr-2 rounded-lg bg-white border border-gray-150 text-[12px] text-gray-700 placeholder:text-gray-300 focus:outline-none focus:border-gray-300" />
          </div>
          <select value={cat} onChange={(e) => setCat(e.target.value)} className="h-7 px-2 rounded-lg bg-white border border-gray-150 text-[12px] text-gray-500 focus:outline-none">
            {cats.map((c) => <option key={c} value={c}>{c === 'all' ? 'All' : c}</option>)}
          </select>
          <select value={sort} onChange={(e) => setSort(e.target.value as SortKey)} className="h-7 px-2 rounded-lg bg-white border border-gray-150 text-[12px] text-gray-500 focus:outline-none">
            <option value="date">Newest</option><option value="sentiment">Sentiment</option><option value="posts">Posts</option><option value="delta">Movement</option>
          </select>
        </div>
      </div>

      {/* Column headers */}
      <div className="flex items-center gap-3 px-4 py-1.5 border-b border-gray-100 text-[10px] font-semibold text-gray-400 uppercase tracking-wider bg-white/60">
        <span className="w-[18px]" /><span className="w-[6px]" /><span className="flex-1">Poll</span>
        <span className="hidden md:block w-20">Category</span><span className="hidden lg:block w-24">Leading</span>
        <span className="hidden sm:block w-10">Sent.</span><span className="w-12 text-right">Posts</span><span className="w-14 text-right">Time</span>
      </div>

      <div className="bg-white rounded-b-xl">
        {polls.length === 0 ? (
          <div className="flex flex-col items-center py-20"><p className="text-[13px] text-gray-400">{empty || 'No polls found.'}</p></div>
        ) : polls.map((p) => (
          <PollRow key={p.id} poll={p} options={opts[p.id] ?? []} starred={watched.has(p.id)} selected={sel === p.id} onClick={() => onSel(p.id)} onStar={() => onStar(p.id)} />
        ))}
      </div>
    </div>
  )
}

/* ────────────────────────────────────────────────────────────────
   VIEW: Analytics
   ──────────────────────────────────────────────────────────────── */

function Analytics({ stats, polls, opts }: { stats: DashboardStats; polls: Poll[]; opts: Record<string, PollOption[]> }) {
  const platforms = useMemo(() => { const c: Record<string, number> = {}; polls.forEach((p) => p.sources.forEach((s) => c[s] = (c[s] ?? 0) + 1)); return c }, [polls])
  const sentBuckets = useMemo(() => {
    const b: Record<string, number> = { 'High (70+)': 0, 'Medium (40-69)': 0, 'Low (<40)': 0 }
    polls.forEach((p) => {
      const o = opts[p.id] ?? []; if (!o.length) return
      const a = Math.round(o.reduce((s, x) => s + x.sentiment_score, 0) / o.length)
      if (a >= 70) b['High (70+)'] = (b['High (70+)'] ?? 0) + 1
      else if (a >= 40) b['Medium (40-69)'] = (b['Medium (40-69)'] ?? 0) + 1
      else b['Low (<40)'] = (b['Low (<40)'] ?? 0) + 1
    })
    return b
  }, [polls, opts])
  const top = useMemo(() => [...polls].map((p) => { const o = opts[p.id] ?? []; return { p, posts: o.reduce((s, x) => s + x.post_count, 0), sent: o.length ? Math.round(o.reduce((s, x) => s + x.sentiment_score, 0) / o.length) : 0 } }).sort((a, b) => b.posts - a.posts).slice(0, 10), [polls, opts])

  return (
    <div className="p-6 lg:p-8 max-w-5xl space-y-8">
      <div><h1 className="text-[20px] font-semibold text-gray-900 tracking-tight">Analytics</h1><p className="text-[13px] text-gray-400 mt-0.5">Aggregate intelligence across all polls</p></div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Stat label="Total Polls" value={stats.totalPolls} /><Stat label="Voices" value={formatNumber(stats.totalVoices)} />
        <Stat label="Sources" value={formatNumber(stats.totalSources)} /><Stat label="Sentiment" value={stats.avgSentiment} />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card title="Categories"><BarRows data={stats.categoryCounts} /></Card>
        <Card title="Platforms"><BarRows data={platforms} /></Card>
      </div>
      <Card title="Sentiment Distribution"><BarRows data={sentBuckets} /></Card>
      <div>
        <h2 className="text-[13px] font-semibold text-gray-900 mb-3">Top Polls by Volume</h2>
        <Card>
          <table className="w-full">
            <thead><tr className="border-b border-gray-100">
              <th className="text-left text-[10px] font-semibold text-gray-400 uppercase tracking-wider px-4 py-2">Poll</th>
              <th className="text-right text-[10px] font-semibold text-gray-400 uppercase tracking-wider px-4 py-2 hidden sm:table-cell">Category</th>
              <th className="text-right text-[10px] font-semibold text-gray-400 uppercase tracking-wider px-4 py-2">Posts</th>
              <th className="text-right text-[10px] font-semibold text-gray-400 uppercase tracking-wider px-4 py-2">Sent.</th>
            </tr></thead>
            <tbody>{top.map(({ p, posts, sent }) => (
              <tr key={p.id} className="border-b border-gray-50 last:border-0 hover:bg-gray-50/60 transition-colors">
                <td className="px-4 py-2.5"><Link href={`/poll/${p.id}`} className="text-[12px] text-gray-600 hover:text-gray-900 transition-colors line-clamp-1">{p.topic}</Link></td>
                <td className="text-right px-4 py-2.5 hidden sm:table-cell"><CategoryBadge category={p.category} /></td>
                <td className="text-right px-4 py-2.5"><span className="text-[12px] tabular-nums font-medium text-gray-600">{formatNumber(posts)}</span></td>
                <td className="text-right px-4 py-2.5"><SentimentBadge score={sent} /></td>
              </tr>
            ))}</tbody>
          </table>
        </Card>
      </div>
    </div>
  )
}

/* ────────────────────────────────────────────────────────────────
   VIEW: Alerts (placeholder)
   ──────────────────────────────────────────────────────────────── */

function Alerts() {
  return (
    <div className="p-6 lg:p-8 max-w-5xl">
      <div className="mb-8"><h1 className="text-[20px] font-semibold text-gray-900 tracking-tight">Alerts</h1><p className="text-[13px] text-gray-400 mt-0.5">Get notified when sentiment shifts</p></div>
      <div className="flex flex-col items-center py-20 text-center">
        <div className="w-12 h-12 rounded-xl bg-gray-100 flex items-center justify-center mb-4 text-gray-400">{ico.alerts}</div>
        <h3 className="text-[14px] font-semibold text-gray-900 mb-1">Alerts coming soon</h3>
        <p className="text-[13px] text-gray-400 max-w-sm">Configure velocity alerts, polarization thresholds, and keyword triggers. Notifications via email or webhook.</p>
      </div>
    </div>
  )
}

/* ────────────────────────────────────────────────────────────────
   Shared Card wrapper
   ──────────────────────────────────────────────────────────────── */

function Card({ title, children }: { title?: string; children: React.ReactNode }) {
  return (
    <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
      {title && <div className="px-4 pt-4 pb-0"><p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider mb-3">{title}</p></div>}
      <div className={title ? 'px-4 pb-4' : ''}>{children}</div>
    </div>
  )
}
