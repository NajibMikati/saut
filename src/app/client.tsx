'use client'

import { useState, useMemo, useEffect } from 'react'
import Link from 'next/link'
import { motion } from 'framer-motion'
import type { Poll, PollOption, PollCategory } from '@/types'
import { Navbar } from '@/components/layout/Navbar'
import { formatNumber, formatDelta, deltaColor, cn, timeAgo } from '@/lib/utils'

const REGION_LABELS: Record<string, string> = {
  'North America': '🌎 Americas',
  'South America': '🌎 S. America',
  'Europe': '🌍 Europe',
  'Middle East': '🌍 Middle East',
  'Africa': '🌍 Africa',
  'Asia': '🌏 Asia',
  'Oceania': '🌏 Oceania',
  'Global': '🌐 Global',
}

interface HomeClientProps {
  polls: Poll[]
  options: Record<string, PollOption[]>
  userTier: 'free' | 'pro' | 'enterprise'
}

export function HomeClient({ polls, options }: HomeClientProps): React.ReactElement {
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState<string>('Trending')
  const [regionFilter, setRegionFilter] = useState<string>('All')
  const [, setUserRegion] = useState<string | null>(null)

  useEffect(() => {
    fetch('/api/geo')
      .then((r) => r.json())
      .then((d: { saut_region?: string }) => {
        if (d.saut_region) setUserRegion(d.saut_region)
      })
      .catch(() => {})
  }, [])

  const availableRegions = useMemo(() => {
    const regions = new Set<string>()
    for (const p of polls) {
      if (p.region) regions.add(p.region)
    }
    return ['All', ...Array.from(regions).sort()]
  }, [polls])

  const hasRegionData = availableRegions.length > 1

  const filtered = useMemo(() =>
    polls.filter((p) => {
      const matchesSearch = p.topic.toLowerCase().includes(search.toLowerCase())
      const matchesCategory = category === 'Trending' || category === 'Live'
        ? (category === 'Live' ? p.is_live : true)
        : p.category === (category as PollCategory)
      const matchesRegion = regionFilter === 'All' || p.region === regionFilter
      return matchesSearch && matchesCategory && matchesRegion
    }), [polls, search, category, regionFilter])

  const liveCount = polls.filter((p) => p.is_live).length

  const pollsWithData = useMemo(() =>
    filtered.map((p) => {
      const opts = options[p.id] ?? []
      const lead = opts[0]
      const total = opts.reduce((s, o) => s + o.post_count, 0)
      return { poll: p, opts, lead, total, delta: lead?.delta_24h ?? 0 }
    }), [filtered, options])

  const trending = useMemo(() =>
    polls
      .map((p) => {
        const opts = options[p.id] ?? []
        const lead = opts[0]
        return { poll: p, percentage: lead?.percentage ?? 0, delta: lead?.delta_24h ?? 0, total: opts.reduce((s, o) => s + o.post_count, 0) }
      })
      .sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta))
      .slice(0, 6), [polls, options])

  const searchTrending = useMemo(() =>
    trending.map((t) => ({
      id: t.poll.id,
      topic: t.poll.topic,
      percentage: t.percentage,
      delta: t.delta,
      thumbnail: t.poll.image_url ?? undefined,
    })), [trending])

  return (
    <div className="bg-bg min-h-screen">
      <Navbar
        activeCategory={category}
        onCategoryChange={setCategory}
        search={search}
        onSearchChange={setSearch}
        liveCount={liveCount}
        trendingPolls={searchTrending}
      />

      <div className="mx-auto max-w-[1400px] px-4 sm:px-6 pt-4 pb-16">

        {/* Region filter bar */}
        {hasRegionData && (
          <div className="flex items-center gap-1 mb-4 overflow-x-auto scrollbar-none">
            {availableRegions.map((r) => (
              <button
                key={r}
                onClick={() => setRegionFilter(r)}
                className={cn(
                  'shrink-0 px-2.5 py-1 text-[12px] font-medium rounded-md transition-colors cursor-pointer',
                  regionFilter === r
                    ? 'bg-text/10 text-text'
                    : 'text-text-tertiary hover:text-text hover:bg-text/5'
                )}
              >
                {r === 'All' ? 'All Regions' : REGION_LABELS[r] ?? r}
              </button>
            ))}
          </div>
        )}

        {/* Main content */}
        {pollsWithData.length === 0 ? (
          <div className="flex flex-col items-center justify-center pt-24 pb-40">
            <h2 className="text-xl font-bold text-text">No polls found</h2>
            <p className="mt-2 text-sm text-text-tertiary">
              {search ? `No results for "${search}".` : 'No polls in this category yet.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {pollsWithData.map((item, idx) => (
              <PollCard key={item.poll.id} item={item} idx={idx} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

function PollCard({ item, idx }: {
  item: { poll: Poll; opts: PollOption[]; lead: PollOption | undefined; total: number; delta: number }
  idx: number
}): React.ReactElement {
  const { poll, opts, lead, total, delta } = item
  const top2 = opts.slice(0, 2)

  return (
    <Link href={`/poll/${poll.id}`}>
      <motion.div
        className="group rounded-lg bg-card border border-border hover:border-text/15 transition-all p-4 h-full"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, delay: idx * 0.03 }}
      >
        {/* Top row: category + region + live badge */}
        <div className="flex items-center gap-1.5 mb-2">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-text-tertiary">
            {poll.category}
          </span>
          {poll.region && (
            <>
              <span className="text-text-tertiary text-[10px]">/</span>
              <span className="text-[10px] text-text-tertiary">
                {poll.region}
              </span>
            </>
          )}
          <div className="flex-1" />
          {poll.is_live && (
            <span className="flex items-center gap-1">
              <span className="h-1.5 w-1.5 rounded-full animate-pulse bg-blue-500" />
              <span className="text-[10px] font-medium text-blue-500">DYNAMIC</span>
            </span>
          )}
        </div>

        {/* Question */}
        <h3 className="text-[14px] font-semibold leading-snug text-text line-clamp-2 mb-3 group-hover:text-text/90 transition-colors">
          {poll.topic}
        </h3>

        {/* Options as compact percentage rows */}
        <div className="space-y-1.5 mb-3">
          {top2.map((opt, i) => {
            const isLead = i === 0 && opt.percentage > 0
            return (
              <div key={opt.name} className="relative">
                <div
                  className="absolute inset-0 rounded-md opacity-[0.08]"
                  style={{ width: `${Math.max(opt.percentage, 2)}%`, backgroundColor: isLead ? '#3B82F6' : '#6B7280' }}
                />
                <div className="relative flex items-center justify-between px-2.5 py-1.5">
                  <span className="text-[12px] font-medium text-text truncate mr-2">
                    {opt.name}
                  </span>
                  <span className={cn(
                    'text-[13px] font-bold tabular-nums shrink-0',
                    isLead ? 'text-blue-500' : 'text-text-secondary'
                  )}>
                    {opt.percentage}%
                  </span>
                </div>
              </div>
            )
          })}
        </div>

        {/* Footer: volume + delta + time */}
        <div className="flex items-center gap-2 text-[11px] text-text-tertiary">
          <span className="tabular-nums">{formatNumber(total)} vol</span>
          {lead && delta !== 0 && (
            <span className={cn('font-medium tabular-nums', deltaColor(delta))}>
              {formatDelta(delta)}
            </span>
          )}
          <span className="flex-1" />
          <span>{timeAgo(poll.created_at)}</span>
        </div>
      </motion.div>
    </Link>
  )
}
