'use client'

import { useState, useMemo, useEffect } from 'react'
import Link from 'next/link'
import { motion } from 'framer-motion'
import type { Poll, PollOption, PollCategory } from '@/types'
import { Navbar } from '@/components/layout/Navbar'
import { POLL_COLORS } from '@/lib/constants'
import { formatNumber, formatDelta, deltaColor, cn, timeAgo } from '@/lib/utils'
import { getPollImage, getPollThumbnail } from '@/lib/images'

const REGION_FLAGS: Record<string, string> = {
  'North America': '🌎',
  'South America': '🌎',
  'Europe': '🌍',
  'Middle East': '🌍',
  'Africa': '🌍',
  'Asia': '🌏',
  'Oceania': '🌏',
  'Global': '🌐',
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
  const [userRegion, setUserRegion] = useState<string | null>(null)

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
  const featured = filtered[0]
  const gridPolls = filtered.slice(1)
  const featuredOpts = featured ? (options[featured.id] ?? []) : []
  const featuredTotal = featuredOpts.reduce((s, o) => s + o.post_count, 0)

  const trending = polls
    .map((p) => {
      const opts = options[p.id] ?? []
      const lead = opts[0]
      return { poll: p, percentage: lead?.percentage ?? 0, delta: lead?.delta_24h ?? 0, total: opts.reduce((s, o) => s + o.post_count, 0) }
    })
    .sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta))
    .slice(0, 6)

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

      <div className="mx-auto max-w-[1200px] px-4 sm:px-6 pt-6 pb-16 overflow-hidden">
        <div className="flex gap-6">
          <div className="flex-1 min-w-0 overflow-hidden">

            {/* Featured Poll */}
            {featured && (
              <Link href={`/poll/${featured.id}`}>
                <motion.div
                  className="relative mb-6 overflow-hidden rounded-2xl h-[200px] sm:h-[300px]"
                  whileHover={{ scale: 1.005 }}
                  transition={{ duration: 0.2 }}
                >
                  <img
                    src={getPollImage(featured.id, featured.category, featured.image_url)}
                    alt=""
                    className="absolute inset-0 h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-black/10" />
                  <div className="relative z-10 flex h-full flex-col justify-end p-4 sm:p-8">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="rounded-full bg-white/20 backdrop-blur-sm px-2.5 py-0.5 text-[11px] font-medium text-white">
                        {featured.category}
                      </span>
                      {featured.region && (
                        <span className="rounded-full bg-white/15 backdrop-blur-sm px-2.5 py-0.5 text-[11px] font-medium text-white/80">
                          {REGION_FLAGS[featured.region] ?? '🌐'} {featured.region}
                        </span>
                      )}
                      {featured.is_live && (
                        <span className="flex items-center gap-1 rounded-full bg-white/10 backdrop-blur-sm px-2.5 py-0.5 text-[11px] font-medium text-white">
                          <span className="h-1.5 w-1.5 rounded-full animate-pulse" style={{ backgroundColor: '#3B82F6' }} />
                          DYNAMIC
                        </span>
                      )}
                    </div>
                    <h2 className="text-[20px] sm:text-[28px] font-bold text-white leading-tight max-w-[700px]">
                      {featured.topic}
                    </h2>
                    <div className="mt-3 flex items-center gap-4 max-w-md">
                      {featuredOpts.slice(0, 2).map((opt, i) => (
                        <div key={opt.name} className="flex-1">
                          <div className="flex items-center justify-between text-[13px] text-white/80 mb-1">
                            <span className="truncate mr-2">{opt.name}</span>
                            <span className="font-semibold text-white tabular-nums">{opt.percentage}%</span>
                          </div>
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/20">
                            <div
                              className="h-full rounded-full transition-all"
                              style={{ width: `${opt.percentage}%`, backgroundColor: i === 0 ? '#FFFFFF' : '#9CA3AF' }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="mt-2 flex items-center gap-3">
                      <span className="text-[11px] text-white/50 tabular-nums">
                        {formatNumber(featuredTotal)} vol
                      </span>
                      <span className="text-[11px] text-white/40">
                        {timeAgo(featured.updated_at)}
                      </span>
                    </div>
                  </div>
                </motion.div>
              </Link>
            )}

            {/* Region Filter */}
            {hasRegionData && (
              <div className="flex items-center gap-2 mb-4 overflow-x-auto scrollbar-none pb-1">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-text-tertiary shrink-0">Region</span>
                {availableRegions.map((r) => (
                  <button
                    key={r}
                    onClick={() => setRegionFilter(r)}
                    className={cn(
                      'shrink-0 flex items-center gap-1 rounded-full px-3 py-1 text-[12px] font-medium transition-colors border cursor-pointer',
                      regionFilter === r
                        ? 'bg-text text-bg border-text'
                        : 'bg-card border-border text-text-secondary hover:border-text/30'
                    )}
                  >
                    {r !== 'All' && <span className="text-[11px]">{REGION_FLAGS[r] ?? '🌐'}</span>}
                    {r}
                    {r !== 'All' && (
                      <span className="text-[10px] tabular-nums opacity-60">
                        {polls.filter((p) => p.region === r).length}
                      </span>
                    )}
                    {r === 'All' && userRegion && <span className="text-[10px] opacity-40">({userRegion})</span>}
                  </button>
                ))}
              </div>
            )}

            {/* Poll Grid */}
            {gridPolls.length === 0 && !featured ? (
              <div className="flex flex-col items-center justify-center pt-24 pb-40">
                <h2 className="text-xl font-bold text-text">No polls found</h2>
                <p className="mt-2 text-sm text-text-tertiary">
                  {search ? `No results for "${search}".` : 'No polls in this category yet.'}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {gridPolls.map((poll, idx) => {
                  const opts = options[poll.id] ?? []
                  const total = opts.reduce((s, o) => s + o.post_count, 0)
                  const lead = opts[0]

                  return (
                    <Link key={poll.id} href={`/poll/${poll.id}`}>
                      <motion.div
                        className="overflow-hidden rounded-xl bg-card border border-border hover:border-text/10 transition-colors"
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.25, delay: idx * 0.04 }}
                      >
                        <div className="relative h-36 overflow-hidden">
                          <img
                            src={getPollThumbnail(poll.id, poll.category, poll.image_url)}
                            alt=""
                            className="h-full w-full object-cover"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
                          <div className="absolute bottom-2.5 left-2.5 flex items-center gap-1.5">
                            <span className="rounded-full bg-white/20 backdrop-blur-sm px-2 py-0.5 text-[10px] font-medium text-white">
                              {poll.category}
                            </span>
                            {poll.region && (
                              <span className="rounded-full bg-white/15 backdrop-blur-sm px-2 py-0.5 text-[10px] font-medium text-white/80">
                                {REGION_FLAGS[poll.region] ?? '🌐'} {poll.region}
                              </span>
                            )}
                            {poll.is_live && (
                              <span className="flex items-center gap-1 rounded-full bg-white/10 backdrop-blur-sm px-2 py-0.5 text-[10px] font-medium text-white">
                                <span className="h-1 w-1 rounded-full animate-pulse" style={{ backgroundColor: '#3B82F6' }} />
                                DYNAMIC
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="p-4 space-y-3">
                          <h3 className="text-[14px] font-semibold leading-snug line-clamp-2 text-text">
                            {poll.topic}
                          </h3>

                          <div className="space-y-2">
                            {opts.slice(0, 2).map((opt, i) => (
                              <div key={opt.name}>
                                <div className="flex items-center justify-between text-[12px] mb-0.5">
                                  <span className="text-text-secondary truncate mr-2">{opt.name}</span>
                                  <span className="font-semibold tabular-nums text-text">{opt.percentage}%</span>
                                </div>
                                <div className="h-1 w-full overflow-hidden rounded-full bg-bar-track">
                                  <motion.div
                                    className="h-full rounded-full"
                                    style={{ backgroundColor: POLL_COLORS[i % POLL_COLORS.length] }}
                                    initial={{ width: 0 }}
                                    animate={{ width: `${opt.percentage}%` }}
                                    transition={{ duration: 0.6, ease: 'easeOut', delay: 0.15 + idx * 0.04 }}
                                  />
                                </div>
                              </div>
                            ))}
                          </div>

                          <div className="flex items-center justify-between pt-1 text-[11px] text-text-tertiary">
                            <span className="tabular-nums">{formatNumber(total)} vol</span>
                            <div className="flex items-center gap-2">
                              {lead && (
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
                })}
              </div>
            )}
          </div>

          {/* Sidebar */}
          <aside className="hidden lg:block w-[280px] shrink-0">
            <div className="sticky top-[112px] space-y-4">
              <div className="rounded-xl bg-card p-4 border border-border">
                <h3 className="text-[11px] font-semibold uppercase tracking-wider text-text-tertiary mb-3">
                  Trending Now
                </h3>
                <div className="space-y-0">
                  {trending.map((item, i) => {
                    const opts = options[item.poll.id] ?? []
                    const lead = opts[0]
                    return (
                      <Link
                        key={item.poll.id}
                        href={`/poll/${item.poll.id}`}
                        className="flex items-start gap-3 rounded-lg px-2 py-2.5 -mx-2 transition-colors hover:bg-card-hover"
                      >
                        <span className="shrink-0 text-[12px] font-semibold tabular-nums mt-0.5 text-text-tertiary w-4">
                          {i + 1}
                        </span>
                        <div className="flex-1 min-w-0">
                          <p className="text-[13px] font-medium leading-snug line-clamp-2 text-text">
                            {item.poll.topic}
                          </p>
                          <div className="flex items-center gap-2 mt-1">
                            {lead && (
                              <span className="text-[12px] font-semibold tabular-nums text-text">
                                {lead.percentage}%
                              </span>
                            )}
                            <span className={cn('text-[11px] font-medium tabular-nums', deltaColor(item.delta))}>
                              {formatDelta(item.delta)}
                            </span>
                            <span className="text-[11px] tabular-nums text-text-tertiary">
                              {formatNumber(item.total)} vol
                            </span>
                          </div>
                        </div>
                      </Link>
                    )
                  })}
                </div>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  )
}
