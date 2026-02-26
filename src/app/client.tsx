'use client'

import { useState, useMemo, useEffect } from 'react'
import Link from 'next/link'
import { motion } from 'framer-motion'
import type { Poll, PollOption, PollCategory } from '@/types'
import { Navbar } from '@/components/layout/Navbar'
import { POLL_COLORS } from '@/lib/constants'
import { formatNumber, formatDelta, deltaColor, cn, timeAgo } from '@/lib/utils'
import { getPollImage, getPollThumbnail } from '@/lib/images'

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

  // Group polls by category for sectioned view
  const sections = useMemo(() => {
    const cats: PollCategory[] = ['Politics', 'Economics', 'Companies', 'Tech', 'Sports', 'Culture', 'Climate', 'Trending']
    const grouped: { category: string; polls: Poll[] }[] = []
    for (const cat of cats) {
      const catPolls = filtered.filter((p) => p.category === cat)
      if (catPolls.length > 0) grouped.push({ category: cat, polls: catPolls })
    }
    return grouped
  }, [filtered])

  const featured = filtered[0]
  const featuredOpts = featured ? (options[featured.id] ?? []) : []
  const featuredTotal = featuredOpts.reduce((s, o) => s + o.post_count, 0)

  const trending = useMemo(() =>
    polls
      .map((p) => {
        const opts = options[p.id] ?? []
        const lead = opts[0]
        return { poll: p, percentage: lead?.percentage ?? 0, delta: lead?.delta_24h ?? 0, total: opts.reduce((s, o) => s + o.post_count, 0) }
      })
      .sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta))
      .slice(0, 8), [polls, options])

  const searchTrending = useMemo(() =>
    trending.map((t) => ({
      id: t.poll.id,
      topic: t.poll.topic,
      percentage: t.percentage,
      delta: t.delta,
      thumbnail: t.poll.image_url ?? undefined,
    })), [trending])

  const showSections = category === 'Trending' && !search && regionFilter === 'All'

  return (
    <div className="bg-bg min-h-screen">
      <Navbar
        activeCategory={category}
        onCategoryChange={setCategory}
        search={search}
        onSearchChange={setSearch}
        liveCount={liveCount}
        trendingPolls={searchTrending}
        regions={availableRegions}
        activeRegion={regionFilter}
        onRegionChange={setRegionFilter}
      />

      <div className="mx-auto max-w-[1200px] px-4 sm:px-6 pt-5 pb-16 overflow-hidden">
        <div className="flex gap-6">
          {/* Main content */}
          <div className="flex-1 min-w-0 overflow-hidden">

            {/* Featured poll — compact hero */}
            {featured && (
              <Link href={`/poll/${featured.id}`}>
                <motion.div
                  className="relative mb-5 overflow-hidden rounded-xl h-[180px] sm:h-[220px]"
                  whileHover={{ scale: 1.003 }}
                  transition={{ duration: 0.2 }}
                >
                  <img
                    src={getPollImage(featured.id, featured.category, featured.image_url)}
                    alt=""
                    className="absolute inset-0 h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-black/10" />
                  <div className="relative z-10 flex h-full flex-col justify-end p-4 sm:p-6">
                    <div className="flex items-center gap-2 mb-1.5">
                      <span className="rounded bg-white/20 backdrop-blur-sm px-2 py-0.5 text-[10px] font-semibold text-white uppercase tracking-wide">
                        {featured.category}
                      </span>
                      {featured.region && (
                        <span className="text-[10px] text-white/60">{featured.region}</span>
                      )}
                      {featured.is_live && (
                        <span className="flex items-center gap-1 text-[10px] font-medium text-blue-300">
                          <span className="h-1.5 w-1.5 rounded-full animate-pulse bg-blue-400" />
                          DYNAMIC
                        </span>
                      )}
                    </div>
                    <h2 className="text-[18px] sm:text-[22px] font-bold text-white leading-tight max-w-[600px]">
                      {featured.topic}
                    </h2>
                    <div className="mt-2 flex items-center gap-4 max-w-sm">
                      {featuredOpts.slice(0, 2).map((opt, i) => (
                        <div key={opt.name} className="flex items-center gap-2">
                          <span className="text-[12px] text-white/70 truncate">{opt.name}</span>
                          <span className="text-[14px] font-bold text-white tabular-nums">{opt.percentage}%</span>
                          <div className="w-16 h-1 overflow-hidden rounded-full bg-white/20">
                            <div
                              className="h-full rounded-full"
                              style={{ width: `${opt.percentage}%`, backgroundColor: i === 0 ? '#fff' : '#9CA3AF' }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                    <span className="mt-1.5 text-[10px] text-white/40 tabular-nums">
                      {formatNumber(featuredTotal)} vol · {timeAgo(featured.updated_at)}
                    </span>
                  </div>
                </motion.div>
              </Link>
            )}

            {/* Active filter indicator */}
            {regionFilter !== 'All' && (
              <div className="flex items-center gap-2 mb-4">
                <span className="text-[12px] text-text-tertiary">Filtered by</span>
                <span className="inline-flex items-center gap-1 rounded-md bg-text/8 px-2 py-0.5 text-[12px] font-medium text-text">
                  {regionFilter}
                  <button onClick={() => setRegionFilter('All')} className="ml-0.5 text-text-tertiary hover:text-text cursor-pointer">×</button>
                </span>
              </div>
            )}

            {/* Sectioned view (when on "Trending" with no search/filter) */}
            {showSections ? (
              <div className="space-y-6">
                {sections.map((section) => (
                  <div key={section.category}>
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-[15px] font-bold text-text">{section.category}</h3>
                      <button
                        onClick={() => setCategory(section.category)}
                        className="text-[12px] font-medium text-text-tertiary hover:text-text transition-colors cursor-pointer"
                      >
                        View all →
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      {section.polls.slice(0, 3).map((poll, idx) => (
                        <CompactCard key={poll.id} poll={poll} opts={options[poll.id] ?? []} idx={idx} />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              /* Flat grid view (when filtering by category/search/region) */
              filtered.length <= 1 && !featured ? (
                <div className="flex flex-col items-center justify-center pt-20 pb-32">
                  <h2 className="text-lg font-bold text-text">No polls found</h2>
                  <p className="mt-1.5 text-sm text-text-tertiary">
                    {search ? `No results for "${search}".` : 'No polls in this category yet.'}
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {filtered.slice(1).map((poll, idx) => (
                    <CompactCard key={poll.id} poll={poll} opts={options[poll.id] ?? []} idx={idx} />
                  ))}
                </div>
              )
            )}
          </div>

          {/* Sidebar */}
          <aside className="hidden lg:block w-[260px] shrink-0">
            <div className="sticky top-[112px] space-y-4">
              {/* Top movers */}
              <div className="rounded-xl bg-card p-3.5 border border-border">
                <h3 className="text-[11px] font-semibold uppercase tracking-wider text-text-tertiary mb-2">
                  Top Movers
                </h3>
                <div className="space-y-0">
                  {trending.slice(0, 5).map((item, i) => {
                    const opts = options[item.poll.id] ?? []
                    const lead = opts[0]
                    return (
                      <Link
                        key={item.poll.id}
                        href={`/poll/${item.poll.id}`}
                        className="flex items-start gap-2.5 rounded-lg px-2 py-2 -mx-2 transition-colors hover:bg-card-hover"
                      >
                        <span className="shrink-0 text-[11px] font-semibold tabular-nums mt-0.5 text-text-tertiary w-3">
                          {i + 1}
                        </span>
                        <div className="flex-1 min-w-0">
                          <p className="text-[12px] font-medium leading-snug line-clamp-2 text-text">
                            {item.poll.topic}
                          </p>
                          <div className="flex items-center gap-1.5 mt-0.5">
                            {lead && (
                              <span className="text-[11px] font-semibold tabular-nums text-text">
                                {lead.percentage}%
                              </span>
                            )}
                            <span className={cn('text-[10px] font-medium tabular-nums', deltaColor(item.delta))}>
                              {formatDelta(item.delta)}
                            </span>
                          </div>
                        </div>
                      </Link>
                    )
                  })}
                </div>
              </div>

              {/* Highest volume */}
              <div className="rounded-xl bg-card p-3.5 border border-border">
                <h3 className="text-[11px] font-semibold uppercase tracking-wider text-text-tertiary mb-2">
                  Highest Volume
                </h3>
                <div className="space-y-0">
                  {[...polls]
                    .map((p) => ({ poll: p, total: (options[p.id] ?? []).reduce((s, o) => s + o.post_count, 0) }))
                    .sort((a, b) => b.total - a.total)
                    .slice(0, 5)
                    .map((item, i) => (
                      <Link
                        key={item.poll.id}
                        href={`/poll/${item.poll.id}`}
                        className="flex items-start gap-2.5 rounded-lg px-2 py-2 -mx-2 transition-colors hover:bg-card-hover"
                      >
                        <span className="shrink-0 text-[11px] font-semibold tabular-nums mt-0.5 text-text-tertiary w-3">
                          {i + 1}
                        </span>
                        <div className="flex-1 min-w-0">
                          <p className="text-[12px] font-medium leading-snug line-clamp-2 text-text">
                            {item.poll.topic}
                          </p>
                          <span className="text-[10px] tabular-nums text-text-tertiary">
                            {formatNumber(item.total)} vol
                          </span>
                        </div>
                      </Link>
                    ))}
                </div>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  )
}

function CompactCard({ poll, opts, idx }: { poll: Poll; opts: PollOption[]; idx: number }): React.ReactElement {
  const total = opts.reduce((s, o) => s + o.post_count, 0)
  const lead = opts[0]

  return (
    <Link href={`/poll/${poll.id}`}>
      <motion.div
        className="overflow-hidden rounded-lg bg-card border border-border hover:border-text/10 transition-colors h-full"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, delay: idx * 0.03 }}
      >
        {/* Thumbnail — shorter */}
        <div className="relative h-24 overflow-hidden">
          <img
            src={getPollThumbnail(poll.id, poll.category, poll.image_url)}
            alt=""
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
          <div className="absolute bottom-2 left-2 flex items-center gap-1">
            {poll.region && (
              <span className="rounded bg-black/40 backdrop-blur-sm px-1.5 py-0.5 text-[9px] font-medium text-white/80">
                {poll.region}
              </span>
            )}
            {poll.is_live && (
              <span className="flex items-center gap-0.5 rounded bg-black/40 backdrop-blur-sm px-1.5 py-0.5 text-[9px] font-medium text-blue-300">
                <span className="h-1 w-1 rounded-full bg-blue-400 animate-pulse" />
                DYNAMIC
              </span>
            )}
          </div>
        </div>

        <div className="p-3 space-y-2">
          <h3 className="text-[13px] font-semibold leading-snug line-clamp-2 text-text">
            {poll.topic}
          </h3>

          {/* Top 2 options */}
          <div className="space-y-1.5">
            {opts.slice(0, 2).map((opt, i) => (
              <div key={opt.name}>
                <div className="flex items-center justify-between text-[11px] mb-0.5">
                  <span className="text-text-secondary truncate mr-2">{opt.name}</span>
                  <span className="font-bold tabular-nums text-text">{opt.percentage}%</span>
                </div>
                <div className="h-1 w-full overflow-hidden rounded-full bg-bar-track">
                  <motion.div
                    className="h-full rounded-full"
                    style={{ backgroundColor: POLL_COLORS[i % POLL_COLORS.length] }}
                    initial={{ width: 0 }}
                    animate={{ width: `${opt.percentage}%` }}
                    transition={{ duration: 0.5, ease: 'easeOut', delay: 0.1 + idx * 0.03 }}
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between pt-0.5 text-[10px] text-text-tertiary">
            <span className="tabular-nums">{formatNumber(total)} vol</span>
            <div className="flex items-center gap-1.5">
              {lead && lead.delta_24h !== 0 && (
                <span className={cn('font-medium tabular-nums', deltaColor(lead.delta_24h))}>
                  {formatDelta(lead.delta_24h)}
                </span>
              )}
              <span>{timeAgo(poll.created_at)}</span>
            </div>
          </div>
        </div>
      </motion.div>
    </Link>
  )
}
