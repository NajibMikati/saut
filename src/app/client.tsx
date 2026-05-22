'use client'

import { useState, useMemo, useEffect, useRef, useCallback } from 'react'
import Link from 'next/link'
import { motion } from 'framer-motion'
import type { Poll, PollOption, PollCategory } from '@/types'
import { Navbar } from '@/components/layout/Navbar'
import { formatNumber, formatDelta, deltaColor, cn, timeAgo } from '@/lib/utils'
import { getTopicIcon, getCategoryInfo, TopicIconBox } from '@/components/TopicIcon'

interface VoiceMeta {
  count: number
  latestVoice: string | null
}

interface HomeClientProps {
  polls: Poll[]
  options: Record<string, PollOption[]>
  voiceMeta: Record<string, VoiceMeta>
  userTier: 'free' | 'pro' | 'enterprise'
}

function voiceCount(poll: Poll, meta: Record<string, VoiceMeta>): number {
  return meta[poll.id]?.count ?? 0
}

function latestVoiceTime(poll: Poll, meta: Record<string, VoiceMeta>): string | null {
  return meta[poll.id]?.latestVoice ?? null
}

const MIN_VOICES_TO_SHOW = 5

export function HomeClient({ polls, options, voiceMeta }: HomeClientProps): React.ReactElement {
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
    for (const p of polls) if (p.region) regions.add(p.region)
    return ['All', ...Array.from(regions).sort()]
  }, [polls])

  const filtered = useMemo(() =>
    polls.filter((p) => {
      const matchesSearch = p.topic.toLowerCase().includes(search.toLowerCase())
      const matchesCategory = category === 'Trending' || category === 'Dynamic'
        ? (category === 'Dynamic' ? p.is_live : true)
        : p.category === (category as PollCategory)
      const matchesRegion = regionFilter === 'All' || p.region === regionFilter
      // Hide polls with too few voices unless user is searching
      const hasEnoughVoices = search || voiceCount(p, voiceMeta) >= MIN_VOICES_TO_SHOW
      return matchesSearch && matchesCategory && matchesRegion && hasEnoughVoices
    }), [polls, search, category, regionFilter, voiceMeta])

  const dynamicCount = polls.filter((p) => p.is_live).length

  const sections = useMemo(() => {
    const catMap = new Map<string, Poll[]>()
    for (const p of filtered) {
      if (!catMap.has(p.category)) catMap.set(p.category, [])
      catMap.get(p.category)!.push(p)
    }
    return Array.from(catMap.entries())
      .map(([cat, catPolls]) => {
        const sorted = [...catPolls].sort((a, b) => {
          const aTime = latestVoiceTime(a, voiceMeta) ?? a.updated_at ?? a.created_at
          const bTime = latestVoiceTime(b, voiceMeta) ?? b.updated_at ?? b.created_at
          return new Date(bTime).getTime() - new Date(aTime).getTime()
        })
        return { category: cat, polls: sorted, totalVoices: sorted.reduce((s, p) => s + voiceCount(p, voiceMeta), 0) }
      })
      .sort((a, b) => b.totalVoices - a.totalVoices)
  }, [filtered, voiceMeta])

  const topPolls = useMemo(() =>
    [...polls]
      .map((p) => ({ poll: p, voices: voiceCount(p, voiceMeta), lead: (options[p.id] ?? [])[0] }))
      .filter((t) => t.voices >= MIN_VOICES_TO_SHOW)
      .sort((a, b) => b.voices - a.voices)
      .slice(0, 7),
    [polls, options, voiceMeta])

  const topMovers = useMemo(() =>
    polls
      .map((p) => {
        const lead = (options[p.id] ?? [])[0]
        return { poll: p, delta: lead?.delta_24h ?? 0, lead }
      })
      .filter((t) => t.delta !== 0)
      .sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta))
      .slice(0, 5),
    [polls, options])

  const highestVolume = useMemo(() =>
    [...polls]
      .map((p) => ({ poll: p, total: voiceCount(p, voiceMeta), lead: (options[p.id] ?? [])[0] }))
      .filter((t) => t.total > 0)
      .sort((a, b) => b.total - a.total)
      .slice(0, 5),
    [polls, voiceMeta, options])

  const trendingList = useMemo(() =>
    polls
      .filter(p => voiceCount(p, voiceMeta) >= MIN_VOICES_TO_SHOW)
      .map((p) => {
        const lead = (options[p.id] ?? [])[0]
        return { poll: p, percentage: lead?.percentage ?? 0, delta: lead?.delta_24h ?? 0, total: voiceCount(p, voiceMeta) }
      })
      .sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta))
      .slice(0, 5),
    [polls, options, voiceMeta])

  const searchTrending = useMemo(() =>
    trendingList.map((t) => ({
      id: t.poll.id,
      topic: t.poll.topic,
      percentage: t.percentage,
      delta: t.delta,
      thumbnail: t.poll.image_url ?? undefined,
    })), [trendingList])

  const showSections = category === 'Trending' && !search && regionFilter === 'All'
  const isSpecificCategory = category !== 'Trending' && category !== 'Live'

  return (
    <div className="bg-bg min-h-screen">
      <Navbar
        activeCategory={category}
        onCategoryChange={setCategory}
        search={search}
        onSearchChange={setSearch}
        dynamicCount={dynamicCount}
        trendingPolls={searchTrending}
        regions={availableRegions}
        activeRegion={regionFilter}
        onRegionChange={setRegionFilter}
      />

      <div className="mx-auto max-w-[1200px] px-4 sm:px-6 pt-5 pb-16 overflow-hidden">

        {/* Trending carousel — only on Trending tab */}
        {showSections && topPolls.length > 0 && (
          <TrendingCarousel items={topPolls} options={options} voiceMeta={voiceMeta} />
        )}

        <div className="flex gap-6">
          {/* Main content */}
          <div className="flex-1 min-w-0 overflow-hidden">
            {isSpecificCategory && (
              <h1 className="text-[22px] font-bold text-text mb-5">{category}</h1>
            )}

            {category === 'Dynamic' && (
              <h1 className="text-[22px] font-bold text-text mb-5">
                Dynamic <span className="text-support font-bold">({dynamicCount})</span>
              </h1>
            )}

            {regionFilter !== 'All' && (
              <div className="flex items-center gap-2 mb-4">
                <span className="text-[12px] text-text-tertiary">Filtered by</span>
                <span className="inline-flex items-center gap-1 rounded-md bg-text/8 px-2 py-0.5 text-[12px] font-medium text-text">
                  {regionFilter}
                  <button onClick={() => setRegionFilter('All')} className="ml-0.5 text-text-tertiary hover:text-text cursor-pointer">×</button>
                </span>
              </div>
            )}

            {showSections ? (
              <div className="space-y-10">
                {sections.map((section) => {
                  const catInfo = getCategoryInfo(section.category)
                  return (
                    <div key={section.category}>
                      <div className="flex items-center gap-1.5 mb-4">
                        <h2 className="text-[20px] font-bold text-text">{section.category}</h2>
                        <button
                          onClick={() => setCategory(section.category)}
                          className="transition-colors cursor-pointer"
                          style={{ color: catInfo.fg }}
                        >
                          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                          </svg>
                        </button>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {section.polls.slice(0, 4).map((poll, idx) => (
                          <PollCard key={poll.id} poll={poll} opts={options[poll.id] ?? []} voiceMeta={voiceMeta} idx={idx} />
                        ))}
                      </div>
                    </div>
                  )
                })}
              </div>
            ) : (
              filtered.length === 0 ? (
                <div className="flex flex-col items-center justify-center pt-20 pb-32">
                  <h2 className="text-lg font-bold text-text">No polls found</h2>
                  <p className="mt-1.5 text-sm text-text-tertiary">
                    {search ? `No results for "${search}".` : 'No polls in this category yet.'}
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {[...filtered].sort((a, b) => {
                    const aTime = latestVoiceTime(a, voiceMeta) ?? a.updated_at ?? a.created_at
                    const bTime = latestVoiceTime(b, voiceMeta) ?? b.updated_at ?? b.created_at
                    return new Date(bTime).getTime() - new Date(aTime).getTime()
                  }).map((poll, idx) => (
                    <PollCard key={poll.id} poll={poll} opts={options[poll.id] ?? []} voiceMeta={voiceMeta} idx={idx} />
                  ))}
                </div>
              )
            )}
          </div>

          {/* Right sidebar */}
          <aside className="hidden lg:block w-[280px] shrink-0">
            <div className="sticky top-[112px] space-y-6">
              <SidebarSection title="Trending" items={trendingList.map((t) => ({
                id: t.poll.id, topic: t.poll.topic,
                leadName: (options[t.poll.id] ?? [])[0]?.name,
                value: `${(options[t.poll.id] ?? [])[0]?.percentage ?? 0}%`,
                sub: t.delta !== 0 ? { text: `${t.delta > 0 ? '▲' : '▼'} ${Math.abs(t.delta)}`, color: t.delta > 0 ? 'text-emerald-500' : 'text-red-500' } : undefined,
              }))} />

              <SidebarSection title="Top movers" items={topMovers.map((t) => ({
                id: t.poll.id, topic: t.poll.topic,
                leadName: t.lead?.name,
                value: `${t.lead?.percentage ?? 0}%`,
                sub: { text: `${t.delta > 0 ? '▲' : '▼'} ${Math.abs(t.delta)}`, color: t.delta > 0 ? 'text-emerald-500' : 'text-red-500' },
              }))} />

              <SidebarSection title="Most voices" items={highestVolume.map((t) => ({
                id: t.poll.id, topic: t.poll.topic,
                leadName: t.lead?.name,
                value: `${t.lead?.percentage ?? 0}%`,
                sub: { text: `${t.total} voices`, color: 'text-text-tertiary' },
              }))} />
            </div>
          </aside>
        </div>
      </div>
    </div>
  )
}

/* ─── Trending carousel (like Kalshi's top row) ─── */

function TrendingCarousel({ items, options, voiceMeta }: {
  items: { poll: Poll; voices: number; lead?: PollOption }[]
  options: Record<string, PollOption[]>
  voiceMeta: Record<string, VoiceMeta>
}) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const scroll = useCallback((dir: number) => {
    scrollRef.current?.scrollBy({ left: dir * 340, behavior: 'smooth' })
  }, [])

  return (
    <div className="mb-8">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-[18px] font-bold text-text">Trending</h2>
        <div className="flex items-center gap-1">
          <button onClick={() => scroll(-1)} className="rounded-full border border-border p-1.5 hover:bg-card-hover transition-[background-color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.94] cursor-pointer">
            <svg className="h-3.5 w-3.5 text-text" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <button onClick={() => scroll(1)} className="rounded-full border border-border p-1.5 hover:bg-card-hover transition-[background-color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.94] cursor-pointer">
            <svg className="h-3.5 w-3.5 text-text" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>
      </div>
      <div
        ref={scrollRef}
        className="flex gap-3 overflow-x-auto scrollbar-none -mx-1 px-1 pb-1 snap-x snap-mandatory"
      >
        {items.map(({ poll, lead }) => {
          const icon = getTopicIcon(poll.topic, poll.category)
          const opts = options[poll.id] ?? []
          const top2 = opts.slice(0, 2)
          return (
            <Link
              key={poll.id}
              href={`/poll/${poll.id}`}
              className="snap-start shrink-0 w-[300px] rounded-xl border border-border bg-card hover:border-text/20 transition-colors duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] p-4 flex flex-col"
            >
              <div className="flex items-center gap-2 mb-2">
                <TopicIconBox icon={icon} category={poll.category} size={28} />
                <span className="text-[10px] font-bold uppercase tracking-wider text-text-tertiary truncate">
                  {'label' in icon ? icon.label : poll.category}
                </span>
              </div>
              <h3 className="text-[14px] font-bold leading-snug text-text line-clamp-2 mb-3 flex-1">
                {poll.topic}
              </h3>
              {top2.length >= 2 && (
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center justify-center rounded-md border border-support/30 bg-support/5 px-3 py-1 text-[13px] font-bold tabular-nums text-support flex-1 text-center">
                    {top2[0]!.percentage}%
                  </span>
                  <span className="inline-flex items-center justify-center rounded-md border border-border px-3 py-1 text-[13px] font-bold tabular-nums text-text-secondary flex-1 text-center">
                    {top2[1]!.percentage}%
                  </span>
                </div>
              )}
              {lead && (
                <div className="text-[11px] text-text-tertiary mt-2 tabular-nums">
                  {voiceMeta[poll.id]?.count ?? 0} voices
                </div>
              )}
            </Link>
          )
        })}
      </div>
    </div>
  )
}

/* ─── Sidebar section ─── */

function SidebarSection({ title, items }: {
  title: string
  items: { id: string; topic: string; leadName?: string; value: string; sub?: { text: string; color: string } }[]
}) {
  return (
    <div>
      <div className="flex items-center gap-1.5 mb-2">
        <h3 className="text-[15px] font-bold text-text">{title}</h3>
        <svg className="h-4 w-4 text-support" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
        </svg>
      </div>
      <div>
        {items.map((item, i) => (
          <Link
            key={item.id}
            href={`/poll/${item.id}`}
            className="flex items-start gap-2.5 rounded-lg px-2 py-2 -mx-2 transition-colors hover:bg-card-hover group"
          >
            <span className="shrink-0 text-[12px] font-semibold tabular-nums mt-0.5 text-text-tertiary w-3">
              {i + 1}
            </span>
            <div className="flex-1 min-w-0">
              <p className="text-[13px] font-medium leading-snug line-clamp-2 text-text group-hover:text-support transition-colors">
                {item.topic}
              </p>
              {item.leadName && (
                <span className="text-[11px] text-text-tertiary">{item.leadName}</span>
              )}
            </div>
            <div className="shrink-0 text-right mt-0.5">
              <span className="text-[13px] font-bold tabular-nums text-text">{item.value}</span>
              {item.sub && (
                <div className={cn('text-[11px] font-semibold tabular-nums', item.sub.color)}>
                  {item.sub.text}
                </div>
              )}
            </div>
          </Link>
        ))}
      </div>
    </div>
  )
}

/* ─── Poll card (Kalshi style) ─── */

function PollCard({ poll, opts, voiceMeta, idx }: { poll: Poll; opts: PollOption[]; voiceMeta: Record<string, VoiceMeta>; idx: number }): React.ReactElement {
  const voices = voiceMeta[poll.id]?.count ?? 0
  const latestVoice = voiceMeta[poll.id]?.latestVoice
  const icon = getTopicIcon(poll.topic, poll.category)
  const hasOpts = opts.length > 0
  const isDynamic = latestVoice && (Date.now() - new Date(latestVoice).getTime()) < 24 * 60 * 60 * 1000

  return (
    <Link href={`/poll/${poll.id}`}>
      <motion.div
        className="overflow-hidden rounded-xl bg-card border border-border hover:border-text/20 transition-colors duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] h-full flex flex-col"
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, delay: idx * 0.02 }}
      >
        <div className="p-4 sm:p-5 pb-3 sm:pb-4 flex-1">
          <div className="flex items-center gap-2.5 mb-2">
            <TopicIconBox icon={icon} category={poll.category} size={32} />
            <span className="text-[10px] font-bold uppercase tracking-wider text-text-tertiary">
              {'label' in icon ? icon.label : poll.category}
            </span>
            {isDynamic && (
              <span className="flex items-center gap-1 text-[10px] font-bold text-support ml-auto">
                <span className="h-1.5 w-1.5 rounded-full animate-pulse bg-support" />
                Dynamic
              </span>
            )}
          </div>

          <h3 className="text-[14px] sm:text-[15px] font-bold leading-snug text-text line-clamp-2 mb-1">
            {poll.topic}
          </h3>
          <p className="text-[11px] text-text-tertiary mb-3">
            Updated {timeAgo(latestVoice ?? poll.updated_at ?? poll.created_at)}
          </p>

          {hasOpts ? (
            <div className="space-y-2">
              {opts.slice(0, 2).map((opt) => (
                <div key={opt.name} className="flex items-center gap-2">
                  <span className="text-[13px] text-text min-w-0 truncate flex-1">{opt.name}</span>
                  <span className="inline-flex items-center justify-center rounded-full border border-support/25 bg-support/5 w-[52px] py-0.5 text-[13px] font-bold tabular-nums text-support shrink-0">
                    {opt.percentage}%
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-[12px] text-text-tertiary italic py-1">Gathering data...</p>
          )}
        </div>

        <div className="flex items-center justify-between px-4 sm:px-5 py-2.5 border-t border-border text-[11px] text-text-tertiary">
          <span className="tabular-nums">{voices} voices</span>
          {opts[0] && opts[0].delta_24h !== 0 && (
            <span className={cn('font-semibold tabular-nums', deltaColor(opts[0].delta_24h))}>
              {formatDelta(opts[0].delta_24h)}
            </span>
          )}
        </div>
      </motion.div>
    </Link>
  )
}
