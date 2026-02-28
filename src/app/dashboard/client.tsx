'use client'

import { useState, useCallback, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import Link from 'next/link'
import type { Poll, PollOption, PollTrend, Tier } from '@/types'
import type { DashboardStats } from '@/lib/poll-store'
import { POLL_COLORS } from '@/lib/constants'
import { cn, formatNumber, formatDelta, deltaColor, timeAgo } from '@/lib/utils'
import { PieChart } from '@/components/polls/PieChart'
import { SparklineChart } from '@/components/polls/SparklineChart'
import { TrendChart } from '@/components/polls/TrendChart'
import { PlatformBreakdown } from '@/components/polls/PlatformBreakdown'
import { GeoBreakdown } from '@/components/polls/GeoBreakdown'
import { SentimentScore } from '@/components/polls/SentimentScore'
import { KeywordChips } from '@/components/polls/KeywordChips'
import { Logo } from '@/components/layout/Logo'
import { UserButton } from '@clerk/nextjs'

// ── Types ──

type View = 'overview' | 'watchlist' | 'browse' | 'analytics'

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

// ── Sidebar Nav Item ──

function NavItem({ icon, label, active, count, onClick }: {
  icon: React.ReactNode
  label: string
  active: boolean
  count?: number
  onClick: () => void
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors',
        active
          ? 'bg-accent/10 text-accent'
          : 'text-muted hover:text-text hover:bg-card-hover'
      )}
    >
      <span className="w-5 h-5 flex items-center justify-center shrink-0">{icon}</span>
      <span className="flex-1 text-left">{label}</span>
      {count !== undefined && count > 0 && (
        <span className={cn(
          'text-xs tabular-nums px-1.5 py-0.5 rounded-full',
          active ? 'bg-accent/20 text-accent' : 'bg-badge text-muted'
        )}>
          {count}
        </span>
      )}
    </button>
  )
}

// ── Stat Card ──

function StatCard({ label, value, sub, accent }: {
  label: string
  value: string | number
  sub?: string
  accent?: boolean
}) {
  return (
    <div className="bg-card border border-border rounded-xl p-5">
      <p className="text-xs font-medium text-muted uppercase tracking-wider">{label}</p>
      <p className={cn(
        'text-2xl font-semibold mt-1 tabular-nums',
        accent ? 'text-accent' : 'text-text'
      )}>
        {value}
      </p>
      {sub && <p className="text-xs text-muted mt-1">{sub}</p>}
    </div>
  )
}

// ── Enterprise Poll Card (inline, refined) ──

function DashboardPollCard({ poll, options, trends, isWatched, onToggleWatch, onExpand }: {
  poll: Poll
  options: PollOption[]
  trends: PollTrend[]
  isWatched: boolean
  onToggleWatch: () => void
  onExpand: () => void
}) {
  const avgSentiment = options.length > 0
    ? Math.round(options.reduce((s, o) => s + o.sentiment_score, 0) / options.length)
    : 0

  const totalPosts = options.reduce((s, o) => s + o.post_count, 0)

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      className="bg-card border border-border rounded-xl p-5 hover:border-accent/30 transition-colors group"
    >
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 mb-1">
            {poll.is_live && (
              <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-emerald-600">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Live
              </span>
            )}
            <span className="text-[10px] font-medium uppercase tracking-wider text-muted">{poll.category}</span>
            {poll.region && (
              <span className="text-[10px] font-medium uppercase tracking-wider text-muted">· {poll.region}</span>
            )}
          </div>
          <button onClick={onExpand} className="text-left">
            <h3 className="font-semibold text-text text-sm leading-snug group-hover:text-accent transition-colors line-clamp-2">
              {poll.topic}
            </h3>
          </button>
        </div>

        <button
          onClick={(e) => { e.stopPropagation(); onToggleWatch() }}
          className={cn(
            'shrink-0 w-8 h-8 rounded-lg flex items-center justify-center transition-colors',
            isWatched ? 'bg-accent/10 text-accent' : 'text-muted hover:text-text hover:bg-card-hover'
          )}
          title={isWatched ? 'Remove from watchlist' : 'Add to watchlist'}
        >
          {isWatched ? (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>
          ) : (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>
          )}
        </button>
      </div>

      <div className="grid grid-cols-2 gap-4 mb-3">
        <div>
          <PieChart options={options} size="compact" />
        </div>
        <div className="space-y-1.5">
          {options.map((o, i) => (
            <div key={o.name} className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-1.5 min-w-0">
                <div className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: POLL_COLORS[i % POLL_COLORS.length] }} />
                <span className="text-text/80 truncate">{o.name}</span>
              </div>
              <div className="flex items-center gap-1.5 tabular-nums shrink-0">
                <span className="font-medium text-text">{o.percentage}%</span>
                <span className={cn('text-[10px]', deltaColor(o.delta_24h))}>{formatDelta(o.delta_24h)}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {trends.length > 0 && (
        <div className="mb-3">
          <SparklineChart trends={trends} />
        </div>
      )}

      <div className="flex items-center gap-2 flex-wrap mb-3">
        <KeywordChips keywords={options.flatMap((o) => o.keywords).slice(0, 6)} />
      </div>

      <div className="flex items-center justify-between pt-3 border-t border-border">
        <div className="flex items-center gap-3 text-xs text-muted">
          <span className="tabular-nums">{formatNumber(totalPosts)} posts</span>
          <span>·</span>
          <SentimentInline score={avgSentiment} />
          <span>·</span>
          <span>{timeAgo(poll.created_at)}</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={onExpand}
            className="text-xs text-accent hover:text-accent/80 font-medium transition-colors"
          >
            Expand
          </button>
          <ExportButton pollId={poll.id} />
        </div>
      </div>
    </motion.div>
  )
}

function SentimentInline({ score }: { score: number }) {
  const color = score >= 70 ? 'text-emerald-600' : score >= 40 ? 'text-amber-500' : 'text-red-500'
  return <span className={cn('font-medium tabular-nums', color)}>{score}/100</span>
}

function ExportButton({ pollId }: { pollId: string }) {
  const [loading, setLoading] = useState(false)

  const handleExport = useCallback(async (format: 'csv' | 'json') => {
    setLoading(true)
    try {
      const res = await fetch(`/api/export?poll_id=${pollId}&format=${format}`)
      if (!res.ok) throw new Error('Export failed')
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `saut-poll-${pollId}.${format}`
      a.click()
      URL.revokeObjectURL(url)
    } catch {
      // silently fail for now
    } finally {
      setLoading(false)
    }
  }, [pollId])

  return (
    <div className="relative group/export">
      <button
        className="text-xs text-muted hover:text-text font-medium transition-colors"
        disabled={loading}
      >
        {loading ? '...' : 'Export'}
      </button>
      <div className="absolute right-0 top-full mt-1 bg-card border border-border rounded-lg shadow-lg py-1 opacity-0 pointer-events-none group-hover/export:opacity-100 group-hover/export:pointer-events-auto transition-opacity z-10 min-w-[80px]">
        <button
          onClick={() => handleExport('csv')}
          className="block w-full text-left px-3 py-1.5 text-xs text-muted hover:text-text hover:bg-card-hover"
        >
          CSV
        </button>
        <button
          onClick={() => handleExport('json')}
          className="block w-full text-left px-3 py-1.5 text-xs text-muted hover:text-text hover:bg-card-hover"
        >
          JSON
        </button>
      </div>
    </div>
  )
}

// ── Expanded Poll Panel ──

function ExpandedPanel({ poll, options, trends, tier, onClose }: {
  poll: Poll
  options: PollOption[]
  trends: PollTrend[]
  tier: Tier
  onClose: () => void
}) {
  const avgSentiment = options.length > 0
    ? Math.round(options.reduce((s, o) => s + o.sentiment_score, 0) / options.length)
    : 0

  const totalPosts = options.reduce((s, o) => s + o.post_count, 0)
  const optionNames = options.map((o) => o.name)

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex"
    >
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />

      <motion.aside
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        exit={{ x: '100%' }}
        transition={{ type: 'spring', damping: 30, stiffness: 300 }}
        className="absolute right-0 top-0 bottom-0 w-full max-w-2xl bg-bg border-l border-border overflow-y-auto shadow-2xl"
      >
        <div className="sticky top-0 bg-bg/80 backdrop-blur-md border-b border-border px-6 py-4 flex items-center justify-between z-10">
          <div className="flex items-center gap-3">
            {poll.is_live && (
              <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-emerald-600">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Live
              </span>
            )}
            <span className="text-xs font-medium uppercase tracking-wider text-muted">{poll.category}</span>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-muted hover:text-text hover:bg-card-hover transition-colors"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6L6 18M6 6l12 12"/></svg>
          </button>
        </div>

        <div className="p-6 space-y-6">
          <div>
            <h2 className="text-xl font-semibold text-text tracking-tight">{poll.topic}</h2>
            <p className="text-sm text-muted mt-1">
              {formatNumber(totalPosts)} posts analyzed · {timeAgo(poll.updated_at)}
              {poll.region && ` · ${poll.region}`}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-card border border-border rounded-xl p-5">
              <h3 className="text-xs font-medium text-muted uppercase tracking-wider mb-3">Results</h3>
              <PieChart options={options} size="full" />
              <div className="mt-4 space-y-2">
                {options.map((o, i) => (
                  <div key={o.name} className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2">
                      <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: POLL_COLORS[i % POLL_COLORS.length] }} />
                      <span className="text-text/80">{o.name}</span>
                    </div>
                    <div className="flex items-center gap-2 tabular-nums">
                      <span className="font-medium text-text">{o.percentage}%</span>
                      <span className={cn('text-xs', deltaColor(o.delta_24h))}>{formatDelta(o.delta_24h)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-card border border-border rounded-xl p-5">
              <h3 className="text-xs font-medium text-muted uppercase tracking-wider mb-3">Sentiment</h3>
              <SentimentScore score={avgSentiment} />
              <div className="mt-4 space-y-1">
                {options.map((o) => (
                  <div key={o.name} className="flex items-center justify-between text-xs">
                    <span className="text-muted truncate">{o.name}</span>
                    <span className="font-medium tabular-nums text-text">{o.sentiment_score}/100</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {trends.length > 0 && (
            <div className="bg-card border border-border rounded-xl p-5">
              <h3 className="text-xs font-medium text-muted uppercase tracking-wider mb-3">Trend</h3>
              <TrendChart trends={trends} optionNames={optionNames} />
            </div>
          )}

          <div className="bg-card border border-border rounded-xl p-5">
            <h3 className="text-xs font-medium text-muted uppercase tracking-wider mb-3">Keywords</h3>
            <div className="space-y-3">
              {options.map((o) => (
                <div key={o.name}>
                  <p className="text-xs text-text/60 mb-1">{o.name}</p>
                  <KeywordChips keywords={o.keywords} />
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-3 pt-4 border-t border-border">
            <Link
              href={`/poll/${poll.id}`}
              className="flex-1 h-10 rounded-lg bg-accent text-white text-sm font-medium flex items-center justify-center hover:bg-accent/90 transition-colors"
            >
              View Full Poll
            </Link>
            <ExportButton pollId={poll.id} />
          </div>
        </div>
      </motion.aside>
    </motion.div>
  )
}

// ── Category Breakdown Chart ──

function CategoryChart({ counts }: { counts: Record<string, number> }) {
  const sorted = Object.entries(counts).sort(([, a], [, b]) => b - a)
  const max = sorted[0]?.[1] ?? 1

  return (
    <div className="space-y-2">
      {sorted.map(([cat, count]) => (
        <div key={cat} className="flex items-center gap-3">
          <span className="w-20 shrink-0 text-xs text-muted truncate">{cat}</span>
          <div className="flex-1 h-2 rounded-full bg-border overflow-hidden">
            <motion.div
              className="h-full rounded-full bg-accent"
              initial={{ width: 0 }}
              animate={{ width: `${(count / max) * 100}%` }}
              transition={{ duration: 0.6, ease: 'easeOut' }}
            />
          </div>
          <span className="w-8 text-right text-xs tabular-nums text-muted">{count}</span>
        </div>
      ))}
    </div>
  )
}

// ── Empty State ──

function EmptyWatchlist() {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center">
      <div className="w-12 h-12 rounded-full bg-badge flex items-center justify-center mb-4">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-muted">
          <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
        </svg>
      </div>
      <h3 className="text-sm font-semibold text-text mb-1">No polls in your watchlist</h3>
      <p className="text-xs text-muted max-w-[280px]">
        Star polls from the Browse tab to track them here. You&apos;ll see trend updates and sentiment shifts at a glance.
      </p>
    </div>
  )
}

// ── Icons ──

const OverviewIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
    <rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/>
    <rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>
  </svg>
)

const WatchlistIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
    <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
  </svg>
)

const BrowseIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
    <circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/>
  </svg>
)

const AnalyticsIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
    <path d="M18 20V10M12 20V4M6 20v-6"/>
  </svg>
)

// ── Main Dashboard ──

export function DashboardClient({
  tier,
  stats,
  watchlistPolls,
  watchlistOptions,
  watchlistTrends,
  allPolls,
  allOptions,
  allTrends,
}: DashboardClientProps) {
  const [view, setView] = useState<View>('overview')
  const [expandedPollId, setExpandedPollId] = useState<string | null>(null)
  const [watchedIds, setWatchedIds] = useState<Set<string>>(() => new Set(watchlistPolls.map((p) => p.id)))
  const [searchQuery, setSearchQuery] = useState('')
  const [categoryFilter, setCategoryFilter] = useState<string>('all')
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const toggleWatch = useCallback(async (pollId: string) => {
    const isWatched = watchedIds.has(pollId)
    setWatchedIds((prev) => {
      const next = new Set(prev)
      if (isWatched) next.delete(pollId)
      else next.add(pollId)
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
        if (isWatched) next.add(pollId)
        else next.delete(pollId)
        return next
      })
    }
  }, [watchedIds])

  const categories = useMemo(() => {
    const cats = new Set(allPolls.map((p) => p.category))
    return ['all', ...Array.from(cats).sort()]
  }, [allPolls])

  const filteredPolls = useMemo(() => {
    let list = allPolls
    if (categoryFilter !== 'all') list = list.filter((p) => p.category === categoryFilter)
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase()
      list = list.filter((p) => p.topic.toLowerCase().includes(q))
    }
    return list
  }, [allPolls, categoryFilter, searchQuery])

  const currentWatchlistPolls = useMemo(() => {
    return allPolls.filter((p) => watchedIds.has(p.id))
  }, [allPolls, watchedIds])

  const expandedPoll = expandedPollId ? allPolls.find((p) => p.id === expandedPollId) : null

  return (
    <div className="flex h-screen bg-bg overflow-hidden">
      {/* Mobile hamburger */}
      <button
        onClick={() => setSidebarOpen(!sidebarOpen)}
        className="lg:hidden fixed top-4 left-4 z-50 w-10 h-10 rounded-lg bg-card border border-border flex items-center justify-center shadow-md"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          {sidebarOpen ? <path d="M18 6L6 18M6 6l12 12"/> : <><path d="M4 6h16"/><path d="M4 12h16"/><path d="M4 18h16"/></>}
        </svg>
      </button>

      {/* Sidebar Overlay (mobile) */}
      {sidebarOpen && (
        <div className="lg:hidden fixed inset-0 z-40 bg-black/30" onClick={() => setSidebarOpen(false)} />
      )}

      {/* Sidebar */}
      <aside className={cn(
        'fixed lg:relative z-40 top-0 left-0 h-full w-64 bg-card border-r border-border flex flex-col transition-transform duration-200',
        sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
      )}>
        <div className="px-5 py-5 border-b border-border">
          <Link href="/" className="flex items-center gap-2">
            <Logo variant="icon" className="w-7 h-7" />
            <span className="text-sm font-semibold tracking-tight text-text">SAUT</span>
            <span className="text-[10px] font-medium uppercase tracking-wider text-enterprise px-1.5 py-0.5 rounded bg-enterprise/10">
              {tier}
            </span>
          </Link>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          <NavItem icon={<OverviewIcon />} label="Overview" active={view === 'overview'} onClick={() => { setView('overview'); setSidebarOpen(false) }} />
          <NavItem icon={<WatchlistIcon />} label="Watchlist" active={view === 'watchlist'} count={watchedIds.size} onClick={() => { setView('watchlist'); setSidebarOpen(false) }} />
          <NavItem icon={<BrowseIcon />} label="Browse Polls" active={view === 'browse'} count={allPolls.length} onClick={() => { setView('browse'); setSidebarOpen(false) }} />
          <NavItem icon={<AnalyticsIcon />} label="Analytics" active={view === 'analytics'} onClick={() => { setView('analytics'); setSidebarOpen(false) }} />
        </nav>

        <div className="px-3 py-4 border-t border-border">
          <div className="flex items-center gap-3 px-3">
            <UserButton afterSignOutUrl="/" />
            <div className="min-w-0">
              <p className="text-xs font-medium text-text truncate">Dashboard</p>
              <p className="text-[10px] text-muted">{tier === 'enterprise' ? 'Enterprise' : 'Pro'} Plan</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
          <AnimatePresence mode="wait">
            {view === 'overview' && (
              <motion.div key="overview" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <OverviewView
                  stats={stats}
                  watchlistPolls={currentWatchlistPolls}
                  allOptions={allOptions}
                  allTrends={allTrends}
                  watchedIds={watchedIds}
                  onToggleWatch={toggleWatch}
                  onExpand={setExpandedPollId}
                  onGoToWatchlist={() => setView('watchlist')}
                  onGoToBrowse={() => setView('browse')}
                />
              </motion.div>
            )}
            {view === 'watchlist' && (
              <motion.div key="watchlist" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <WatchlistView
                  polls={currentWatchlistPolls}
                  allOptions={allOptions}
                  allTrends={allTrends}
                  watchedIds={watchedIds}
                  onToggleWatch={toggleWatch}
                  onExpand={setExpandedPollId}
                />
              </motion.div>
            )}
            {view === 'browse' && (
              <motion.div key="browse" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <BrowseView
                  polls={filteredPolls}
                  allOptions={allOptions}
                  allTrends={allTrends}
                  watchedIds={watchedIds}
                  onToggleWatch={toggleWatch}
                  onExpand={setExpandedPollId}
                  searchQuery={searchQuery}
                  onSearchChange={setSearchQuery}
                  categoryFilter={categoryFilter}
                  onCategoryChange={setCategoryFilter}
                  categories={categories}
                />
              </motion.div>
            )}
            {view === 'analytics' && (
              <motion.div key="analytics" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <AnalyticsView stats={stats} allPolls={allPolls} allOptions={allOptions} allTrends={allTrends} />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>

      {/* Expanded Poll Panel */}
      <AnimatePresence>
        {expandedPoll && (
          <ExpandedPanel
            poll={expandedPoll}
            options={allOptions[expandedPoll.id] ?? []}
            trends={allTrends[expandedPoll.id] ?? []}
            tier={tier}
            onClose={() => setExpandedPollId(null)}
          />
        )}
      </AnimatePresence>
    </div>
  )
}

// ── Views ──

function OverviewView({ stats, watchlistPolls, allOptions, allTrends, watchedIds, onToggleWatch, onExpand, onGoToWatchlist, onGoToBrowse }: {
  stats: DashboardStats
  watchlistPolls: Poll[]
  allOptions: Record<string, PollOption[]>
  allTrends: Record<string, PollTrend[]>
  watchedIds: Set<string>
  onToggleWatch: (id: string) => void
  onExpand: (id: string) => void
  onGoToWatchlist: () => void
  onGoToBrowse: () => void
}) {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-text">Dashboard</h1>
        <p className="text-sm text-muted mt-1">Sentiment intelligence overview across all active polls.</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Active Polls" value={stats.activePolls} sub={`${stats.totalPolls} total`} accent />
        <StatCard label="Voices" value={formatNumber(stats.totalVoices)} sub="Across all platforms" />
        <StatCard label="Sources" value={formatNumber(stats.totalSources)} sub="News & media" />
        <StatCard label="Avg Sentiment" value={`${stats.avgSentiment}/100`} sub="Global average" />
      </div>

      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-text">Watchlist</h2>
          {watchlistPolls.length > 0 && (
            <button onClick={onGoToWatchlist} className="text-xs text-accent hover:text-accent/80 font-medium">
              View all ({watchlistPolls.length})
            </button>
          )}
        </div>
        {watchlistPolls.length === 0 ? (
          <div className="bg-card border border-border rounded-xl p-8 text-center">
            <p className="text-sm text-muted mb-3">No polls on your watchlist yet.</p>
            <button
              onClick={onGoToBrowse}
              className="text-sm text-accent hover:text-accent/80 font-medium"
            >
              Browse polls to add
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {watchlistPolls.slice(0, 4).map((poll) => (
              <DashboardPollCard
                key={poll.id}
                poll={poll}
                options={allOptions[poll.id] ?? []}
                trends={allTrends[poll.id] ?? []}
                isWatched={watchedIds.has(poll.id)}
                onToggleWatch={() => onToggleWatch(poll.id)}
                onExpand={() => onExpand(poll.id)}
              />
            ))}
          </div>
        )}
      </div>

      <div>
        <h2 className="text-lg font-semibold text-text mb-4">Category Distribution</h2>
        <div className="bg-card border border-border rounded-xl p-5">
          <CategoryChart counts={stats.categoryCounts} />
        </div>
      </div>
    </div>
  )
}

function WatchlistView({ polls, allOptions, allTrends, watchedIds, onToggleWatch, onExpand }: {
  polls: Poll[]
  allOptions: Record<string, PollOption[]>
  allTrends: Record<string, PollTrend[]>
  watchedIds: Set<string>
  onToggleWatch: (id: string) => void
  onExpand: (id: string) => void
}) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-text">Watchlist</h1>
        <p className="text-sm text-muted mt-1">
          {polls.length === 0 ? 'Star polls to track them here.' : `Tracking ${polls.length} poll${polls.length === 1 ? '' : 's'}`}
        </p>
      </div>

      {polls.length === 0 ? (
        <EmptyWatchlist />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <AnimatePresence>
            {polls.map((poll) => (
              <DashboardPollCard
                key={poll.id}
                poll={poll}
                options={allOptions[poll.id] ?? []}
                trends={allTrends[poll.id] ?? []}
                isWatched={watchedIds.has(poll.id)}
                onToggleWatch={() => onToggleWatch(poll.id)}
                onExpand={() => onExpand(poll.id)}
              />
            ))}
          </AnimatePresence>
        </div>
      )}
    </div>
  )
}

function BrowseView({ polls, allOptions, allTrends, watchedIds, onToggleWatch, onExpand, searchQuery, onSearchChange, categoryFilter, onCategoryChange, categories }: {
  polls: Poll[]
  allOptions: Record<string, PollOption[]>
  allTrends: Record<string, PollTrend[]>
  watchedIds: Set<string>
  onToggleWatch: (id: string) => void
  onExpand: (id: string) => void
  searchQuery: string
  onSearchChange: (q: string) => void
  categoryFilter: string
  onCategoryChange: (c: string) => void
  categories: string[]
}) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-text">Browse Polls</h1>
        <p className="text-sm text-muted mt-1">Search and explore all {polls.length} polls in the system.</p>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/>
          </svg>
          <input
            type="text"
            placeholder="Search polls..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-full h-10 pl-10 pr-4 rounded-lg bg-card border border-border text-sm text-text placeholder:text-muted focus:outline-none focus:border-accent transition-colors"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => onCategoryChange(e.target.value)}
          className="h-10 px-3 rounded-lg bg-card border border-border text-sm text-text focus:outline-none focus:border-accent"
        >
          {categories.map((c) => (
            <option key={c} value={c}>{c === 'all' ? 'All Categories' : c}</option>
          ))}
        </select>
      </div>

      {polls.length === 0 ? (
        <div className="text-center py-16">
          <p className="text-sm text-muted">No polls match your search.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {polls.map((poll) => (
            <DashboardPollCard
              key={poll.id}
              poll={poll}
              options={allOptions[poll.id] ?? []}
              trends={allTrends[poll.id] ?? []}
              isWatched={watchedIds.has(poll.id)}
              onToggleWatch={() => onToggleWatch(poll.id)}
              onExpand={() => onExpand(poll.id)}
            />
          ))}
        </div>
      )}
    </div>
  )
}

function AnalyticsView({ stats, allPolls, allOptions, allTrends }: {
  stats: DashboardStats
  allPolls: Poll[]
  allOptions: Record<string, PollOption[]>
  allTrends: Record<string, PollTrend[]>
}) {
  const topPolls = useMemo(() => {
    return [...allPolls]
      .map((p) => {
        const opts = allOptions[p.id] ?? []
        const totalPosts = opts.reduce((s, o) => s + o.post_count, 0)
        const avgSentiment = opts.length > 0
          ? Math.round(opts.reduce((s, o) => s + o.sentiment_score, 0) / opts.length)
          : 0
        return { poll: p, totalPosts, avgSentiment, options: opts }
      })
      .sort((a, b) => b.totalPosts - a.totalPosts)
      .slice(0, 10)
  }, [allPolls, allOptions])

  const platformBreakdown = useMemo(() => {
    const counts: Record<string, number> = {}
    for (const p of allPolls) {
      for (const src of p.sources) {
        counts[src] = (counts[src] ?? 0) + 1
      }
    }
    const total = Object.values(counts).reduce((s, c) => s + c, 0) || 1
    const pcts: Record<string, number> = {}
    for (const [k, v] of Object.entries(counts)) {
      pcts[k] = Math.round((v / total) * 100)
    }
    return pcts
  }, [allPolls])

  const sentimentDistribution = useMemo(() => {
    const buckets = { 'High (70+)': 0, 'Medium (40-69)': 0, 'Low (<40)': 0 }
    for (const p of allPolls) {
      const opts = allOptions[p.id] ?? []
      if (opts.length === 0) continue
      const avg = Math.round(opts.reduce((s, o) => s + o.sentiment_score, 0) / opts.length)
      if (avg >= 70) buckets['High (70+)']++
      else if (avg >= 40) buckets['Medium (40-69)']++
      else buckets['Low (<40)']++
    }
    return buckets
  }, [allPolls, allOptions])

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-text">Analytics</h1>
        <p className="text-sm text-muted mt-1">Aggregate sentiment intelligence across all polls.</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total Polls" value={stats.totalPolls} />
        <StatCard label="Total Voices" value={formatNumber(stats.totalVoices)} />
        <StatCard label="Total Sources" value={formatNumber(stats.totalSources)} />
        <StatCard label="Avg Sentiment" value={`${stats.avgSentiment}/100`} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-card border border-border rounded-xl p-5">
          <h3 className="text-xs font-medium text-muted uppercase tracking-wider mb-4">Category Distribution</h3>
          <CategoryChart counts={stats.categoryCounts} />
        </div>

        <div className="bg-card border border-border rounded-xl p-5">
          <h3 className="text-xs font-medium text-muted uppercase tracking-wider mb-4">Platform Sources</h3>
          <PlatformBreakdown breakdown={platformBreakdown} />
        </div>
      </div>

      <div className="bg-card border border-border rounded-xl p-5">
        <h3 className="text-xs font-medium text-muted uppercase tracking-wider mb-4">Sentiment Distribution</h3>
        <CategoryChart counts={sentimentDistribution} />
      </div>

      <div>
        <h2 className="text-lg font-semibold text-text mb-4">Top Polls by Post Volume</h2>
        <div className="bg-card border border-border rounded-xl overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border">
                <th className="text-left text-xs font-medium text-muted uppercase tracking-wider px-4 py-3">Poll</th>
                <th className="text-right text-xs font-medium text-muted uppercase tracking-wider px-4 py-3 hidden sm:table-cell">Category</th>
                <th className="text-right text-xs font-medium text-muted uppercase tracking-wider px-4 py-3">Posts</th>
                <th className="text-right text-xs font-medium text-muted uppercase tracking-wider px-4 py-3">Sentiment</th>
              </tr>
            </thead>
            <tbody>
              {topPolls.map(({ poll, totalPosts, avgSentiment }, i) => (
                <tr key={poll.id} className={cn('border-b border-border last:border-0', i % 2 === 0 && 'bg-card-hover/30')}>
                  <td className="px-4 py-3">
                    <Link href={`/poll/${poll.id}`} className="text-sm text-text hover:text-accent transition-colors line-clamp-1">
                      {poll.topic}
                    </Link>
                  </td>
                  <td className="text-right px-4 py-3 hidden sm:table-cell">
                    <span className="text-xs text-muted">{poll.category}</span>
                  </td>
                  <td className="text-right px-4 py-3">
                    <span className="text-sm tabular-nums font-medium text-text">{formatNumber(totalPosts)}</span>
                  </td>
                  <td className="text-right px-4 py-3">
                    <SentimentInline score={avgSentiment} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
