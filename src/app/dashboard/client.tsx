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

// ── Types ──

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

// ── Sidebar colors (Linear-style dark sidebar) ──

const SB = {
  bg: '#1B1B1F',
  bgHover: '#27272B',
  bgActive: '#2E2E33',
  text: '#A1A1AA',
  textActive: '#FAFAFA',
  textMuted: '#71717A',
  border: '#27272B',
  accent: '#3B82F6',
}

// ── Icons (consistent 18x18, strokeWidth 1.5) ──

const icons = {
  overview: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/>
      <rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>
    </svg>
  ),
  polls: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>
    </svg>
  ),
  watchlist: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
    </svg>
  ),
  analytics: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 20V10M12 20V4M6 20v-6"/>
    </svg>
  ),
  alerts: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 0 1-3.46 0"/>
    </svg>
  ),
  search: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/>
    </svg>
  ),
  close: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 6L6 18M6 6l12 12"/>
    </svg>
  ),
  chevronDown: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 9l6 6 6-6"/>
    </svg>
  ),
  star: (filled: boolean) => filled ? (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" strokeWidth="1.5"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>
  ) : (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>
  ),
  export: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>
    </svg>
  ),
  externalLink: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14L21 3"/>
    </svg>
  ),
  menu: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M4 6h16M4 12h16M4 18h16"/></svg>
  ),
}

// ── Sidebar Nav Item ──

function SidebarItem({ icon, label, active, count, onClick }: {
  icon: React.ReactNode; label: string; active: boolean; count?: number; onClick: () => void
}) {
  return (
    <button
      onClick={onClick}
      className="w-full flex items-center gap-2.5 px-2.5 py-[7px] rounded-md text-[13px] transition-colors duration-100"
      style={{
        background: active ? SB.bgActive : 'transparent',
        color: active ? SB.textActive : SB.text,
      }}
      onMouseEnter={(e) => { if (!active) e.currentTarget.style.background = SB.bgHover }}
      onMouseLeave={(e) => { if (!active) e.currentTarget.style.background = 'transparent' }}
    >
      <span className="shrink-0 opacity-80">{icon}</span>
      <span className="flex-1 text-left font-medium">{label}</span>
      {count !== undefined && count > 0 && (
        <span className="text-[11px] tabular-nums px-1.5 py-0.5 rounded-md font-medium"
          style={{ background: active ? 'rgba(255,255,255,0.1)' : 'rgba(255,255,255,0.06)', color: SB.textMuted }}>
          {count}
        </span>
      )}
    </button>
  )
}

function SidebarSection({ label }: { label: string }) {
  return (
    <div className="px-2.5 pt-5 pb-1">
      <span className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: SB.textMuted }}>{label}</span>
    </div>
  )
}

// ── Stat Card ──

function StatCard({ label, value, sub, trend }: { label: string; value: string | number; sub?: string; trend?: 'up' | 'down' | 'neutral' }) {
  return (
    <div className="bg-white border border-gray-100 rounded-xl p-4 hover:border-gray-200 transition-colors">
      <div className="flex items-center justify-between mb-1">
        <span className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider">{label}</span>
        {trend && (
          <span className={cn('text-[10px] font-medium px-1.5 py-0.5 rounded-full',
            trend === 'up' ? 'text-emerald-700 bg-emerald-50' : trend === 'down' ? 'text-red-600 bg-red-50' : 'text-gray-500 bg-gray-50'
          )}>
            {trend === 'up' ? '↑' : trend === 'down' ? '↓' : '—'}
          </span>
        )}
      </div>
      <p className="text-xl font-semibold text-gray-900 tabular-nums">{value}</p>
      {sub && <p className="text-[11px] text-gray-400 mt-0.5">{sub}</p>}
    </div>
  )
}

// ── Sentiment Badge ──

function SentimentBadge({ score }: { score: number }) {
  const bg = score >= 70 ? 'bg-emerald-50 text-emerald-700' : score >= 40 ? 'bg-amber-50 text-amber-700' : 'bg-red-50 text-red-600'
  return <span className={cn('text-[11px] font-semibold tabular-nums px-1.5 py-0.5 rounded-md', bg)}>{score}</span>
}

// ── Category Badge ──

function CategoryBadge({ category }: { category: string }) {
  const colors: Record<string, string> = {
    Politics: 'bg-blue-50 text-blue-700', Economics: 'bg-emerald-50 text-emerald-700',
    Tech: 'bg-violet-50 text-violet-700', Culture: 'bg-pink-50 text-pink-700',
    Climate: 'bg-teal-50 text-teal-700', Sports: 'bg-orange-50 text-orange-700',
    Companies: 'bg-indigo-50 text-indigo-700', Trending: 'bg-gray-100 text-gray-700',
  }
  return (
    <span className={cn('text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded-md', colors[category] ?? 'bg-gray-50 text-gray-600')}>
      {category}
    </span>
  )
}

// ── Poll Row (Linear issue list style) ──

function PollRow({ poll, options, isWatched, isSelected, onClick, onToggleWatch }: {
  poll: Poll; options: PollOption[]; isWatched: boolean; isSelected: boolean; onClick: () => void; onToggleWatch: () => void
}) {
  const avgSentiment = options.length > 0
    ? Math.round(options.reduce((s, o) => s + o.sentiment_score, 0) / options.length)
    : 0
  const totalPosts = options.reduce((s, o) => s + o.post_count, 0)
  const topOption = options.length > 0 ? [...options].sort((a, b) => b.percentage - a.percentage)[0] : null

  return (
    <div
      onClick={onClick}
      className={cn(
        'flex items-center gap-3 px-4 py-2.5 cursor-pointer transition-colors border-b border-gray-50 group',
        isSelected ? 'bg-blue-50/60' : 'hover:bg-gray-50/80'
      )}
    >
      {/* Star */}
      <button
        onClick={(e) => { e.stopPropagation(); onToggleWatch() }}
        className={cn('shrink-0 transition-colors', isWatched ? 'text-amber-400' : 'text-gray-300 opacity-0 group-hover:opacity-100')}
      >
        {icons.star(isWatched)}
      </button>

      {/* Status indicator */}
      <div className={cn('w-1.5 h-1.5 rounded-full shrink-0', poll.is_live ? 'bg-emerald-500' : 'bg-gray-300')} />

      {/* Title + category */}
      <div className="flex-1 min-w-0">
        <p className="text-[13px] font-medium text-gray-900 truncate leading-tight">{poll.topic}</p>
      </div>

      {/* Category */}
      <div className="hidden md:block shrink-0">
        <CategoryBadge category={poll.category} />
      </div>

      {/* Leading option */}
      {topOption && (
        <div className="hidden lg:flex items-center gap-1.5 shrink-0 w-28">
          <div className="flex-1 h-1 rounded-full bg-gray-100 overflow-hidden">
            <div className="h-full rounded-full bg-blue-500" style={{ width: `${topOption.percentage}%` }} />
          </div>
          <span className="text-[11px] tabular-nums text-gray-500 font-medium">{topOption.percentage}%</span>
        </div>
      )}

      {/* Sentiment */}
      <div className="hidden sm:block shrink-0">
        <SentimentBadge score={avgSentiment} />
      </div>

      {/* Posts */}
      <span className="text-[11px] tabular-nums text-gray-400 font-medium shrink-0 w-14 text-right">{formatNumber(totalPosts)}</span>

      {/* Time */}
      <span className="text-[11px] text-gray-400 shrink-0 w-16 text-right">{timeAgo(poll.created_at)}</span>
    </div>
  )
}

// ── Detail Panel (right side, Linear-style) ──

function DetailPanel({ poll, options, trends, onClose, isWatched, onToggleWatch }: {
  poll: Poll; options: PollOption[]; trends: PollTrend[]; onClose: () => void; isWatched: boolean; onToggleWatch: () => void
}) {
  const avgSentiment = options.length > 0
    ? Math.round(options.reduce((s, o) => s + o.sentiment_score, 0) / options.length)
    : 0
  const totalPosts = options.reduce((s, o) => s + o.post_count, 0)
  const optionNames = options.map((o) => o.name)
  const [exportLoading, setExportLoading] = useState(false)

  const handleExport = useCallback(async (format: 'csv' | 'json') => {
    setExportLoading(true)
    try {
      const res = await fetch(`/api/export?poll_id=${poll.id}&format=${format}`)
      if (!res.ok) return
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `saut-${poll.id}.${format}`
      a.click()
      URL.revokeObjectURL(url)
    } finally { setExportLoading(false) }
  }, [poll.id])

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 20 }}
      transition={{ duration: 0.15 }}
      className="w-[380px] xl:w-[420px] shrink-0 border-l border-gray-100 bg-white overflow-y-auto h-full"
    >
      {/* Header */}
      <div className="sticky top-0 z-10 bg-white/90 backdrop-blur-md border-b border-gray-100 px-5 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <CategoryBadge category={poll.category} />
          {poll.is_live && (
            <span className="flex items-center gap-1 text-[10px] font-semibold text-emerald-600 uppercase tracking-wider">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" /> Live
            </span>
          )}
        </div>
        <div className="flex items-center gap-1">
          <button onClick={onToggleWatch} className={cn('p-1.5 rounded-md transition-colors', isWatched ? 'text-amber-400' : 'text-gray-400 hover:text-gray-600')}>
            {icons.star(isWatched)}
          </button>
          <Link href={`/poll/${poll.id}`} className="p-1.5 rounded-md text-gray-400 hover:text-gray-600 transition-colors">
            {icons.externalLink}
          </Link>
          <button onClick={onClose} className="p-1.5 rounded-md text-gray-400 hover:text-gray-600 transition-colors">
            {icons.close}
          </button>
        </div>
      </div>

      <div className="p-5 space-y-5">
        {/* Title */}
        <div>
          <h2 className="text-[15px] font-semibold text-gray-900 leading-snug">{poll.topic}</h2>
          <p className="text-[12px] text-gray-400 mt-1.5">
            {formatNumber(totalPosts)} posts · {timeAgo(poll.updated_at)}
            {poll.region && ` · ${poll.region}`}
          </p>
        </div>

        {/* Properties (Linear-style key-value rows) */}
        <div className="space-y-0 border border-gray-100 rounded-lg overflow-hidden">
          <PropertyRow label="Status" value={
            <span className="flex items-center gap-1.5 text-[13px]">
              <span className={cn('w-2 h-2 rounded-full', poll.is_live ? 'bg-emerald-500' : 'bg-gray-300')} />
              {poll.status === 'active' ? 'Active' : poll.status}
            </span>
          } />
          <PropertyRow label="Sentiment" value={<SentimentBadge score={avgSentiment} />} />
          <PropertyRow label="Category" value={<CategoryBadge category={poll.category} />} />
          {poll.region && <PropertyRow label="Region" value={<span className="text-[13px] text-gray-700">{poll.region}</span>} />}
          <PropertyRow label="Posts" value={<span className="text-[13px] tabular-nums text-gray-700">{formatNumber(totalPosts)}</span>} />
          <PropertyRow label="Created" value={<span className="text-[13px] text-gray-500">{new Date(poll.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>} />
        </div>

        {/* Results */}
        <Section title="Results">
          <div className="flex gap-4">
            <div className="w-24 shrink-0">
              <PieChart options={options} size="compact" />
            </div>
            <div className="flex-1 space-y-2">
              {options.map((o, i) => (
                <div key={o.name} className="flex items-center justify-between text-[12px]">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <div className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: POLL_COLORS[i % POLL_COLORS.length] }} />
                    <span className="text-gray-700 truncate">{o.name}</span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 tabular-nums">
                    <span className="font-semibold text-gray-900">{o.percentage}%</span>
                    <span className={cn('text-[10px]', deltaColor(o.delta_24h))}>{formatDelta(o.delta_24h)}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </Section>

        {/* Trend */}
        {trends.length > 0 && (
          <Section title="Trend">
            <TrendChart trends={trends} optionNames={optionNames} light />
          </Section>
        )}

        {/* Sentiment per option */}
        <Section title="Sentiment">
          <div className="space-y-2">
            {options.map((o) => (
              <div key={o.name} className="flex items-center justify-between">
                <span className="text-[12px] text-gray-500 truncate">{o.name}</span>
                <div className="flex items-center gap-2">
                  <div className="w-16 h-1 rounded-full bg-gray-100 overflow-hidden">
                    <div className="h-full rounded-full" style={{
                      width: `${o.sentiment_score}%`,
                      backgroundColor: o.sentiment_score >= 70 ? '#10B981' : o.sentiment_score >= 40 ? '#F59E0B' : '#EF4444'
                    }} />
                  </div>
                  <span className="text-[11px] tabular-nums font-medium text-gray-700">{o.sentiment_score}</span>
                </div>
              </div>
            ))}
          </div>
        </Section>

        {/* Keywords */}
        {options.some((o) => o.keywords.length > 0) && (
          <Section title="Keywords">
            <KeywordChips keywords={options.flatMap((o) => o.keywords).slice(0, 12)} />
          </Section>
        )}

        {/* Actions */}
        <div className="flex items-center gap-2 pt-2">
          <Link href={`/poll/${poll.id}`}
            className="flex-1 h-8 rounded-md bg-gray-900 text-white text-[12px] font-medium flex items-center justify-center hover:bg-gray-800 transition-colors">
            View Full Poll
          </Link>
          <button
            onClick={() => handleExport('csv')}
            disabled={exportLoading}
            className="h-8 px-3 rounded-md border border-gray-200 text-[12px] font-medium text-gray-600 hover:bg-gray-50 transition-colors flex items-center gap-1.5"
          >
            {icons.export} CSV
          </button>
          <button
            onClick={() => handleExport('json')}
            disabled={exportLoading}
            className="h-8 px-3 rounded-md border border-gray-200 text-[12px] font-medium text-gray-600 hover:bg-gray-50 transition-colors flex items-center gap-1.5"
          >
            {icons.export} JSON
          </button>
        </div>
      </div>
    </motion.div>
  )
}

function PropertyRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between px-3 py-2 border-b border-gray-50 last:border-0 hover:bg-gray-50/50 transition-colors">
      <span className="text-[12px] text-gray-400 font-medium">{label}</span>
      {value}
    </div>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider mb-2.5">{title}</h3>
      {children}
    </div>
  )
}

// ── Category Chart ──

function CategoryChart({ counts }: { counts: Record<string, number> }) {
  const sorted = Object.entries(counts).sort(([, a], [, b]) => b - a)
  const max = sorted[0]?.[1] ?? 1
  return (
    <div className="space-y-2">
      {sorted.map(([cat, count]) => (
        <div key={cat} className="flex items-center gap-3">
          <span className="w-20 shrink-0 text-[12px] text-gray-500 truncate">{cat}</span>
          <div className="flex-1 h-1.5 rounded-full bg-gray-100 overflow-hidden">
            <motion.div className="h-full rounded-full bg-blue-500" initial={{ width: 0 }}
              animate={{ width: `${(count / max) * 100}%` }} transition={{ duration: 0.5, ease: 'easeOut' }} />
          </div>
          <span className="w-6 text-right text-[11px] tabular-nums text-gray-400 font-medium">{count}</span>
        </div>
      ))}
    </div>
  )
}

// ── Main Dashboard Component ──

export function DashboardClient({
  tier, stats, watchlistPolls, watchlistOptions, watchlistTrends,
  allPolls, allOptions, allTrends,
}: DashboardClientProps) {
  const [view, setView] = useState<View>('overview')
  const [selectedPollId, setSelectedPollId] = useState<string | null>(null)
  const [watchedIds, setWatchedIds] = useState<Set<string>>(() => new Set(watchlistPolls.map((p) => p.id)))
  const [searchQuery, setSearchQuery] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [sortKey, setSortKey] = useState<SortKey>('date')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const searchRef = useRef<HTMLInputElement>(null)

  // Keyboard shortcut: Cmd+K for search
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault()
        setSearchOpen(true)
        setTimeout(() => searchRef.current?.focus(), 50)
      }
      if (e.key === 'Escape') {
        setSearchOpen(false)
        setSelectedPollId(null)
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [])

  const toggleWatch = useCallback(async (pollId: string) => {
    const isWatched = watchedIds.has(pollId)
    setWatchedIds((prev) => {
      const next = new Set(prev)
      if (isWatched) next.delete(pollId); else next.add(pollId)
      return next
    })
    try {
      await fetch('/api/dashboard/watchlist', {
        method: isWatched ? 'DELETE' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ poll_id: pollId }),
      })
    } catch {
      setWatchedIds((prev) => {
        const next = new Set(prev)
        if (isWatched) next.add(pollId); else next.delete(pollId)
        return next
      })
    }
  }, [watchedIds])

  const categories = useMemo(() => {
    const cats = new Set(allPolls.map((p) => p.category))
    return ['all', ...Array.from(cats).sort()]
  }, [allPolls])

  const getPolls = useCallback((source: Poll[]) => {
    let list = source
    if (categoryFilter !== 'all') list = list.filter((p) => p.category === categoryFilter)
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase()
      list = list.filter((p) => p.topic.toLowerCase().includes(q))
    }
    return [...list].sort((a, b) => {
      const aOpts = allOptions[a.id] ?? []
      const bOpts = allOptions[b.id] ?? []
      switch (sortKey) {
        case 'date': return new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        case 'sentiment': {
          const aS = aOpts.length ? aOpts.reduce((s, o) => s + o.sentiment_score, 0) / aOpts.length : 0
          const bS = bOpts.length ? bOpts.reduce((s, o) => s + o.sentiment_score, 0) / bOpts.length : 0
          return bS - aS
        }
        case 'posts': return bOpts.reduce((s, o) => s + o.post_count, 0) - aOpts.reduce((s, o) => s + o.post_count, 0)
        case 'delta': {
          const aD = aOpts.length ? Math.max(...aOpts.map((o) => Math.abs(o.delta_24h))) : 0
          const bD = bOpts.length ? Math.max(...bOpts.map((o) => Math.abs(o.delta_24h))) : 0
          return bD - aD
        }
        default: return 0
      }
    })
  }, [categoryFilter, searchQuery, sortKey, allOptions])

  const selectedPoll = selectedPollId ? allPolls.find((p) => p.id === selectedPollId) : null
  const currentWatchlistPolls = useMemo(() => allPolls.filter((p) => watchedIds.has(p.id)), [allPolls, watchedIds])

  return (
    <div className="flex h-screen overflow-hidden" style={{ fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif" }}>
      {/* Mobile overlay */}
      {sidebarOpen && <div className="lg:hidden fixed inset-0 z-40 bg-black/30" onClick={() => setSidebarOpen(false)} />}

      {/* Mobile hamburger */}
      <button
        onClick={() => setSidebarOpen(!sidebarOpen)}
        className="lg:hidden fixed top-3 left-3 z-50 w-9 h-9 rounded-lg bg-white border border-gray-200 flex items-center justify-center shadow-sm text-gray-600"
      >
        {sidebarOpen ? icons.close : icons.menu}
      </button>

      {/* ── Sidebar ── */}
      <aside
        className={cn(
          'fixed lg:relative z-40 top-0 left-0 h-full w-[220px] flex flex-col transition-transform duration-200',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        )}
        style={{ background: SB.bg }}
      >
        {/* Logo / Company */}
        <div className="px-3.5 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-md bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center">
              <span className="text-[10px] font-bold text-white">S</span>
            </div>
            <span className="text-[13px] font-semibold" style={{ color: SB.textActive }}>SAUT</span>
            <span className="text-[10px] font-medium px-1 py-0.5 rounded" style={{ background: 'rgba(59,130,246,0.15)', color: '#60A5FA' }}>
              {tier === 'enterprise' ? 'ENT' : 'PRO'}
            </span>
          </div>
          <button
            onClick={() => { setSearchOpen(true); setTimeout(() => searchRef.current?.focus(), 50) }}
            className="w-7 h-7 rounded-md flex items-center justify-center transition-colors"
            style={{ color: SB.textMuted }}
            onMouseEnter={(e) => { e.currentTarget.style.background = SB.bgHover }}
            onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent' }}
          >
            {icons.search}
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-2 overflow-y-auto">
          <div className="space-y-0.5">
            <SidebarItem icon={icons.overview} label="Overview" active={view === 'overview'} onClick={() => { setView('overview'); setSidebarOpen(false) }} />
            <SidebarItem icon={icons.polls} label="All Polls" active={view === 'polls'} count={allPolls.length} onClick={() => { setView('polls'); setSidebarOpen(false) }} />
            <SidebarItem icon={icons.watchlist} label="Watchlist" active={view === 'watchlist'} count={watchedIds.size} onClick={() => { setView('watchlist'); setSidebarOpen(false) }} />
            <SidebarItem icon={icons.analytics} label="Analytics" active={view === 'analytics'} onClick={() => { setView('analytics'); setSidebarOpen(false) }} />
            <SidebarItem icon={icons.alerts} label="Alerts" active={view === 'alerts'} onClick={() => { setView('alerts'); setSidebarOpen(false) }} />
          </div>

          {/* Favorites */}
          {currentWatchlistPolls.length > 0 && (
            <>
              <SidebarSection label="Favorites" />
              <div className="space-y-0.5">
                {currentWatchlistPolls.slice(0, 5).map((p) => (
                  <button
                    key={p.id}
                    onClick={() => { setSelectedPollId(p.id); setView('polls'); setSidebarOpen(false) }}
                    className="w-full flex items-center gap-2 px-2.5 py-[6px] rounded-md text-[12px] transition-colors truncate"
                    style={{ color: selectedPollId === p.id ? SB.textActive : SB.text }}
                    onMouseEnter={(e) => { e.currentTarget.style.background = SB.bgHover }}
                    onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent' }}
                  >
                    <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: p.is_live ? '#10B981' : '#52525B' }} />
                    <span className="truncate">{p.topic}</span>
                  </button>
                ))}
              </div>
            </>
          )}
        </nav>

        {/* User */}
        <div className="px-3 py-3 border-t" style={{ borderColor: SB.border }}>
          <div className="flex items-center gap-2.5">
            <UserButton afterSignOutUrl="/" appearance={{ elements: { avatarBox: 'w-7 h-7' } }} />
            <div className="min-w-0">
              <p className="text-[12px] font-medium truncate" style={{ color: SB.textActive }}>Dashboard</p>
              <p className="text-[10px]" style={{ color: SB.textMuted }}>{tier === 'enterprise' ? 'Enterprise' : 'Pro'}</p>
            </div>
          </div>
        </div>
      </aside>

      {/* ── Main Content ── */}
      <div className="flex-1 flex overflow-hidden bg-white">
        <main className="flex-1 overflow-y-auto">
          {/* Search bar (command palette style) */}
          <AnimatePresence>
            {searchOpen && (
              <motion.div
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                className="fixed inset-0 z-50 flex items-start justify-center pt-[20vh] bg-black/20 backdrop-blur-sm"
                onClick={() => setSearchOpen(false)}
              >
                <motion.div
                  initial={{ opacity: 0, y: -10, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -10, scale: 0.98 }}
                  transition={{ duration: 0.12 }}
                  className="bg-white rounded-xl shadow-2xl border border-gray-200 w-full max-w-lg overflow-hidden"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="flex items-center gap-3 px-4 py-3 border-b border-gray-100">
                    <span className="text-gray-400">{icons.search}</span>
                    <input
                      ref={searchRef}
                      type="text"
                      placeholder="Search polls..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      onKeyDown={(e) => { if (e.key === 'Enter') { setSearchOpen(false); setView('polls') } }}
                      className="flex-1 text-[14px] text-gray-900 placeholder:text-gray-400 focus:outline-none bg-transparent"
                    />
                    <kbd className="hidden sm:inline text-[10px] font-medium text-gray-400 bg-gray-100 px-1.5 py-0.5 rounded">ESC</kbd>
                  </div>
                  {searchQuery.trim() && (
                    <div className="max-h-64 overflow-y-auto py-1">
                      {allPolls.filter((p) => p.topic.toLowerCase().includes(searchQuery.toLowerCase())).slice(0, 8).map((p) => (
                        <button
                          key={p.id}
                          onClick={() => { setSelectedPollId(p.id); setView('polls'); setSearchOpen(false) }}
                          className="w-full flex items-center gap-3 px-4 py-2.5 text-left hover:bg-gray-50 transition-colors"
                        >
                          <div className={cn('w-1.5 h-1.5 rounded-full shrink-0', p.is_live ? 'bg-emerald-500' : 'bg-gray-300')} />
                          <span className="text-[13px] text-gray-900 truncate">{p.topic}</span>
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
            {view === 'overview' && (
              <motion.div key="ov" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.1 }}>
                <OverviewContent stats={stats} allPolls={allPolls} allOptions={allOptions} allTrends={allTrends}
                  watchedIds={watchedIds} onToggleWatch={toggleWatch} onSelect={setSelectedPollId} onGoTo={setView} />
              </motion.div>
            )}
            {view === 'polls' && (
              <motion.div key="po" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.1 }}>
                <PollsListContent polls={getPolls(allPolls)} allOptions={allOptions} watchedIds={watchedIds}
                  selectedPollId={selectedPollId} onSelect={setSelectedPollId} onToggleWatch={toggleWatch}
                  searchQuery={searchQuery} onSearchChange={setSearchQuery} categoryFilter={categoryFilter}
                  onCategoryChange={setCategoryFilter} categories={categories} sortKey={sortKey} onSortChange={setSortKey} />
              </motion.div>
            )}
            {view === 'watchlist' && (
              <motion.div key="wl" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.1 }}>
                <PollsListContent polls={getPolls(currentWatchlistPolls)} allOptions={allOptions} watchedIds={watchedIds}
                  selectedPollId={selectedPollId} onSelect={setSelectedPollId} onToggleWatch={toggleWatch}
                  searchQuery={searchQuery} onSearchChange={setSearchQuery} categoryFilter={categoryFilter}
                  onCategoryChange={setCategoryFilter} categories={categories} sortKey={sortKey} onSortChange={setSortKey}
                  title="Watchlist" emptyMessage="Star polls from All Polls to track them here." />
              </motion.div>
            )}
            {view === 'analytics' && (
              <motion.div key="an" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.1 }}>
                <AnalyticsContent stats={stats} allPolls={allPolls} allOptions={allOptions} />
              </motion.div>
            )}
            {view === 'alerts' && (
              <motion.div key="al" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.1 }}>
                <AlertsContent />
              </motion.div>
            )}
          </AnimatePresence>
        </main>

        {/* ── Detail Panel (right) ── */}
        <AnimatePresence>
          {selectedPoll && (
            <DetailPanel
              key={selectedPoll.id}
              poll={selectedPoll}
              options={allOptions[selectedPoll.id] ?? []}
              trends={allTrends[selectedPoll.id] ?? []}
              onClose={() => setSelectedPollId(null)}
              isWatched={watchedIds.has(selectedPoll.id)}
              onToggleWatch={() => toggleWatch(selectedPoll.id)}
            />
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}

// ── View: Overview ──

function OverviewContent({ stats, allPolls, allOptions, allTrends, watchedIds, onToggleWatch, onSelect, onGoTo }: {
  stats: DashboardStats; allPolls: Poll[]; allOptions: Record<string, PollOption[]>; allTrends: Record<string, PollTrend[]>
  watchedIds: Set<string>; onToggleWatch: (id: string) => void; onSelect: (id: string) => void; onGoTo: (v: View) => void
}) {
  const recentPolls = allPolls.slice(0, 8)
  const topMovers = useMemo(() => {
    return [...allPolls].map((p) => {
      const opts = allOptions[p.id] ?? []
      const maxDelta = opts.length ? Math.max(...opts.map((o) => Math.abs(o.delta_24h))) : 0
      return { poll: p, maxDelta }
    }).sort((a, b) => b.maxDelta - a.maxDelta).slice(0, 5)
  }, [allPolls, allOptions])

  return (
    <div className="p-6 lg:p-8 max-w-5xl space-y-8">
      <div>
        <h1 className="text-[20px] font-semibold text-gray-900 tracking-tight">Overview</h1>
        <p className="text-[13px] text-gray-400 mt-0.5">Sentiment intelligence across all active polls</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard label="Active Polls" value={stats.activePolls} sub={`${stats.totalPolls} total`} trend="up" />
        <StatCard label="Voices" value={formatNumber(stats.totalVoices)} sub="All platforms" />
        <StatCard label="Sources" value={formatNumber(stats.totalSources)} sub="News & media" />
        <StatCard label="Sentiment" value={stats.avgSentiment} sub="Global average" trend={stats.avgSentiment >= 60 ? 'up' : 'down'} />
      </div>

      {/* Top Movers */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-[13px] font-semibold text-gray-900">Biggest 24h Movers</h2>
        </div>
        <div className="bg-white border border-gray-100 rounded-xl overflow-hidden">
          {topMovers.map(({ poll, maxDelta }) => {
            const opts = allOptions[poll.id] ?? []
            return (
              <PollRow key={poll.id} poll={poll} options={opts} isWatched={watchedIds.has(poll.id)}
                isSelected={false} onClick={() => onSelect(poll.id)} onToggleWatch={() => onToggleWatch(poll.id)} />
            )
          })}
        </div>
      </div>

      {/* Recent */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-[13px] font-semibold text-gray-900">Recent Polls</h2>
          <button onClick={() => onGoTo('polls')} className="text-[12px] text-blue-500 hover:text-blue-600 font-medium">View all</button>
        </div>
        <div className="bg-white border border-gray-100 rounded-xl overflow-hidden">
          {recentPolls.map((poll) => (
            <PollRow key={poll.id} poll={poll} options={allOptions[poll.id] ?? []} isWatched={watchedIds.has(poll.id)}
              isSelected={false} onClick={() => onSelect(poll.id)} onToggleWatch={() => onToggleWatch(poll.id)} />
          ))}
        </div>
      </div>
    </div>
  )
}

// ── View: Polls List (used for both All Polls and Watchlist) ──

function PollsListContent({ polls, allOptions, watchedIds, selectedPollId, onSelect, onToggleWatch,
  searchQuery, onSearchChange, categoryFilter, onCategoryChange, categories, sortKey, onSortChange,
  title = 'All Polls', emptyMessage = 'No polls found.' }: {
  polls: Poll[]; allOptions: Record<string, PollOption[]>; watchedIds: Set<string>; selectedPollId: string | null
  onSelect: (id: string) => void; onToggleWatch: (id: string) => void; searchQuery: string
  onSearchChange: (q: string) => void; categoryFilter: string; onCategoryChange: (c: string) => void
  categories: string[]; sortKey: SortKey; onSortChange: (k: SortKey) => void
  title?: string; emptyMessage?: string
}) {
  return (
    <div>
      {/* Toolbar */}
      <div className="sticky top-0 z-10 bg-white/90 backdrop-blur-md border-b border-gray-100 px-4 py-2.5 flex items-center gap-3">
        <h2 className="text-[13px] font-semibold text-gray-900 shrink-0">{title}</h2>
        <span className="text-[11px] text-gray-400 tabular-nums shrink-0">{polls.length}</span>

        <div className="flex-1" />

        {/* Filters */}
        <div className="flex items-center gap-2">
          <div className="relative">
            <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400">{icons.search}</span>
            <input
              type="text" placeholder="Filter..."
              value={searchQuery} onChange={(e) => onSearchChange(e.target.value)}
              className="h-7 w-40 pl-8 pr-2 rounded-md bg-gray-50 border border-gray-100 text-[12px] text-gray-700 placeholder:text-gray-400 focus:outline-none focus:border-gray-300 transition-colors"
            />
          </div>
          <select value={categoryFilter} onChange={(e) => onCategoryChange(e.target.value)}
            className="h-7 px-2 rounded-md bg-gray-50 border border-gray-100 text-[12px] text-gray-600 focus:outline-none">
            {categories.map((c) => <option key={c} value={c}>{c === 'all' ? 'All' : c}</option>)}
          </select>
          <select value={sortKey} onChange={(e) => onSortChange(e.target.value as SortKey)}
            className="h-7 px-2 rounded-md bg-gray-50 border border-gray-100 text-[12px] text-gray-600 focus:outline-none">
            <option value="date">Newest</option>
            <option value="sentiment">Sentiment</option>
            <option value="posts">Posts</option>
            <option value="delta">Movement</option>
          </select>
        </div>
      </div>

      {/* Column headers */}
      <div className="flex items-center gap-3 px-4 py-1.5 border-b border-gray-100 bg-gray-50/50 text-[10px] font-semibold text-gray-400 uppercase tracking-wider">
        <span className="w-[14px]" />
        <span className="w-1.5" />
        <span className="flex-1">Poll</span>
        <span className="hidden md:block w-20">Category</span>
        <span className="hidden lg:block w-28">Leading</span>
        <span className="hidden sm:block w-10">Sent.</span>
        <span className="w-14 text-right">Posts</span>
        <span className="w-16 text-right">Time</span>
      </div>

      {/* Rows */}
      {polls.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center mb-3">
            {icons.polls}
          </div>
          <p className="text-[13px] text-gray-400">{emptyMessage}</p>
        </div>
      ) : (
        polls.map((poll) => (
          <PollRow key={poll.id} poll={poll} options={allOptions[poll.id] ?? []}
            isWatched={watchedIds.has(poll.id)} isSelected={selectedPollId === poll.id}
            onClick={() => onSelect(poll.id)} onToggleWatch={() => onToggleWatch(poll.id)} />
        ))
      )}
    </div>
  )
}

// ── View: Analytics ──

function AnalyticsContent({ stats, allPolls, allOptions }: {
  stats: DashboardStats; allPolls: Poll[]; allOptions: Record<string, PollOption[]>
}) {
  const platformCounts = useMemo(() => {
    const c: Record<string, number> = {}
    for (const p of allPolls) for (const s of p.sources) c[s] = (c[s] ?? 0) + 1
    return c
  }, [allPolls])

  const sentimentBuckets = useMemo(() => {
    const b = { 'High (70+)': 0, 'Medium (40-69)': 0, 'Low (<40)': 0 }
    for (const p of allPolls) {
      const opts = allOptions[p.id] ?? []
      if (!opts.length) continue
      const avg = Math.round(opts.reduce((s, o) => s + o.sentiment_score, 0) / opts.length)
      if (avg >= 70) b['High (70+)']++; else if (avg >= 40) b['Medium (40-69)']++; else b['Low (<40)']++
    }
    return b
  }, [allPolls, allOptions])

  const topByPosts = useMemo(() => {
    return [...allPolls].map((p) => {
      const opts = allOptions[p.id] ?? []
      return { poll: p, posts: opts.reduce((s, o) => s + o.post_count, 0), sentiment: opts.length ? Math.round(opts.reduce((s, o) => s + o.sentiment_score, 0) / opts.length) : 0 }
    }).sort((a, b) => b.posts - a.posts).slice(0, 10)
  }, [allPolls, allOptions])

  return (
    <div className="p-6 lg:p-8 max-w-5xl space-y-8">
      <div>
        <h1 className="text-[20px] font-semibold text-gray-900 tracking-tight">Analytics</h1>
        <p className="text-[13px] text-gray-400 mt-0.5">Aggregate intelligence across all polls</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard label="Total Polls" value={stats.totalPolls} />
        <StatCard label="Total Voices" value={formatNumber(stats.totalVoices)} />
        <StatCard label="Total Sources" value={formatNumber(stats.totalSources)} />
        <StatCard label="Avg Sentiment" value={stats.avgSentiment} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white border border-gray-100 rounded-xl p-5">
          <h3 className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider mb-4">Categories</h3>
          <CategoryChart counts={stats.categoryCounts} />
        </div>
        <div className="bg-white border border-gray-100 rounded-xl p-5">
          <h3 className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider mb-4">Platforms</h3>
          <CategoryChart counts={platformCounts} />
        </div>
      </div>

      <div className="bg-white border border-gray-100 rounded-xl p-5">
        <h3 className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider mb-4">Sentiment Distribution</h3>
        <CategoryChart counts={sentimentBuckets} />
      </div>

      <div>
        <h2 className="text-[13px] font-semibold text-gray-900 mb-3">Top Polls by Volume</h2>
        <div className="bg-white border border-gray-100 rounded-xl overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50/50">
                <th className="text-left text-[10px] font-semibold text-gray-400 uppercase tracking-wider px-4 py-2">Poll</th>
                <th className="text-right text-[10px] font-semibold text-gray-400 uppercase tracking-wider px-4 py-2 hidden sm:table-cell">Category</th>
                <th className="text-right text-[10px] font-semibold text-gray-400 uppercase tracking-wider px-4 py-2">Posts</th>
                <th className="text-right text-[10px] font-semibold text-gray-400 uppercase tracking-wider px-4 py-2">Sentiment</th>
              </tr>
            </thead>
            <tbody>
              {topByPosts.map(({ poll, posts, sentiment }) => (
                <tr key={poll.id} className="border-b border-gray-50 last:border-0 hover:bg-gray-50/50 transition-colors">
                  <td className="px-4 py-2.5">
                    <Link href={`/poll/${poll.id}`} className="text-[12px] text-gray-700 hover:text-gray-900 transition-colors line-clamp-1">{poll.topic}</Link>
                  </td>
                  <td className="text-right px-4 py-2.5 hidden sm:table-cell"><CategoryBadge category={poll.category} /></td>
                  <td className="text-right px-4 py-2.5"><span className="text-[12px] tabular-nums font-medium text-gray-700">{formatNumber(posts)}</span></td>
                  <td className="text-right px-4 py-2.5"><SentimentBadge score={sentiment} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

// ── View: Alerts (placeholder) ──

function AlertsContent() {
  return (
    <div className="p-6 lg:p-8 max-w-5xl">
      <div className="mb-8">
        <h1 className="text-[20px] font-semibold text-gray-900 tracking-tight">Alerts</h1>
        <p className="text-[13px] text-gray-400 mt-0.5">Get notified when sentiment shifts significantly</p>
      </div>

      <div className="flex flex-col items-center justify-center py-20 text-center">
        <div className="w-12 h-12 rounded-xl bg-gray-100 flex items-center justify-center mb-4 text-gray-400">
          {icons.alerts}
        </div>
        <h3 className="text-[14px] font-semibold text-gray-900 mb-1">Alerts coming soon</h3>
        <p className="text-[13px] text-gray-400 max-w-sm">
          Configure sentiment velocity alerts, polarization thresholds, and keyword triggers. Get notified via email or webhook when your watched polls cross critical thresholds.
        </p>
      </div>
    </div>
  )
}
