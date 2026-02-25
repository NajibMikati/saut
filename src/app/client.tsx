'use client'

import { useState, useMemo } from 'react'
import Link from 'next/link'
import { motion } from 'framer-motion'
import type { Poll, PollOption, PollCategory } from '@/types'
import { Navbar } from '@/components/layout/Navbar'
import { POLL_COLORS } from '@/lib/constants'
import { formatNumber, formatDelta, deltaColor, cn, computeVoiceScore, getDebateTemp, timeAgo } from '@/lib/utils'
import { getPollImage, getPollThumbnail } from '@/lib/images'

interface HomeClientProps {
  polls: Poll[]
  options: Record<string, PollOption[]>
  userTier: 'free' | 'pro' | 'enterprise'
}

const SENTIMENT_DATA = [
  { category: 'Politics', sentiment: 'against' as const, score: 65 },
  { category: 'Sports', sentiment: 'for' as const, score: 78 },
  { category: 'Tech', sentiment: 'neutral' as const, score: 50 },
  { category: 'Culture', sentiment: 'for' as const, score: 72 },
  { category: 'Economics', sentiment: 'against' as const, score: 58 },
]

const SENTIMENT_COLORS: Record<string, string> = {
  for: 'var(--color-text)',
  against: '#DC2626',
  neutral: 'var(--color-muted)',
}

export function HomeClient({ polls, options }: HomeClientProps): React.ReactElement {
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState<string>('Trending')

  const filtered = useMemo(() =>
    polls.filter((p) => {
      const matchesSearch = p.topic.toLowerCase().includes(search.toLowerCase())
      const matchesCategory = category === 'Trending' || category === 'Live'
        ? (category === 'Live' ? p.is_live : true)
        : p.category === (category as PollCategory)
      return matchesSearch && matchesCategory
    }), [polls, search, category])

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
    .slice(0, 5)

  const searchTrending = useMemo(() =>
    trending.map((t) => ({
      id: t.poll.id,
      topic: t.poll.topic,
      percentage: t.percentage,
      delta: t.delta,
      thumbnail: t.poll.image_url ?? undefined,
    })), [trending])

  return (
    <div className="bg-bg">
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
          {/* Left column */}
          <div className="flex-1 min-w-0 overflow-hidden">
            {/* Hero Featured Poll */}
            {featured && (
              <Link href={`/poll/${featured.id}`}>
                <motion.div
                  className="relative mb-6 overflow-hidden rounded-2xl h-[220px] sm:h-[320px]"
                  whileHover={{ scale: 1.01 }}
                  transition={{ duration: 0.2 }}
                >
                  <img
                    src={getPollImage(featured.id, featured.category, featured.image_url)}
                    alt=""
                    className="absolute inset-0 h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-black/10" />
                  <div className="relative z-10 flex h-full flex-col justify-end p-4 sm:p-8">
                    <div className="flex items-center gap-2 mb-2 sm:mb-3">
                      <span className="rounded-full bg-white/20 backdrop-blur-sm px-2.5 py-0.5 sm:px-3 sm:py-1 text-[11px] sm:text-xs font-medium text-white">
                        {featured.category}
                      </span>
                      {featured.is_live && (
                        <span className="flex items-center gap-1 rounded-full bg-white/10 backdrop-blur-sm px-3 py-1 text-xs font-medium text-white">
                          <span className="h-1.5 w-1.5 rounded-full animate-pulse" style={{ backgroundColor: '#3B82F6' }} />
                          DYNAMIC
                        </span>
                      )}
                    </div>
                    <h2 className="text-[20px] sm:text-[28px] font-bold text-white leading-tight max-w-[700px]">
                      {featured.topic}
                    </h2>
                    <div className="mt-3 sm:mt-4 flex items-center gap-3 sm:gap-4 max-w-md">
                      {featuredOpts.slice(0, 2).map((opt, i) => (
                        <div key={opt.name} className="flex-1">
                          <div className="flex items-center justify-between text-sm text-white/80 mb-1">
                            <span>{opt.name}</span>
                            <span className="font-semibold text-white">{opt.percentage}%</span>
                          </div>
                          <div className="h-2 w-full overflow-hidden rounded-full bg-white/20">
                            <div
                              className="h-full rounded-full"
                              style={{ width: `${opt.percentage}%`, backgroundColor: i === 0 ? '#FFFFFF' : '#999999' }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="mt-2 sm:mt-3 flex items-center gap-3 sm:gap-4 flex-wrap">
                      <span className="text-[10px] sm:text-xs text-white/50">{formatNumber(featuredTotal)} votes · Updated {timeAgo(featured.updated_at)}</span>
                      <span className="text-[10px] sm:text-xs text-white/60 hidden sm:inline" title="Based on social mentions in the last 24h">
                        Voice Score: {computeVoiceScore(featuredTotal)}
                      </span>
                    </div>
                  </div>
                </motion.div>
              </Link>
            )}

            {/* Sentiment Heatmap Strip */}
            <div className="mb-6">
              <p className="text-[10px] uppercase tracking-widest font-semibold text-text-tertiary mb-3">
                PUBLIC SENTIMENT RIGHT NOW
              </p>
              <div className="flex items-stretch gap-2 sm:gap-3 overflow-x-auto scrollbar-none -mx-4 px-4 sm:mx-0 sm:px-0">
                {SENTIMENT_DATA.map((item) => (
                  <div
                    key={item.category}
                    className="min-w-[120px] sm:min-w-0 flex-1 rounded-xl bg-card p-2.5 sm:p-3 border border-border"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-[11px] sm:text-[12px] font-semibold text-text">{item.category}</p>
                      <span className="text-[10px] font-medium tabular-nums" style={{ color: SENTIMENT_COLORS[item.sentiment] }}>
                        {item.score}%
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-bar-track">
                      <motion.div
                        className="h-full rounded-full"
                        style={{ backgroundColor: SENTIMENT_COLORS[item.sentiment] }}
                        initial={{ width: 0 }}
                        animate={{ width: `${item.score}%` }}
                        transition={{ duration: 0.8, ease: 'easeOut' }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Poll Grid */}
            {gridPolls.length === 0 && !featured ? (
              <div className="flex flex-col items-center justify-center pt-20 pb-40">
                <h2 className="text-xl font-bold text-text">No polls found</h2>
                <p className="mt-2 text-sm text-muted">
                  {search ? `No results for "${search}".` : 'No polls in this category.'}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                {gridPolls.map((poll, idx) => {
                  const opts = options[poll.id] ?? []
                  const total = opts.reduce((s, o) => s + o.post_count, 0)
                  const lead = opts[0]
                  const voiceScore = computeVoiceScore(total)
                  const debateTemp = getDebateTemp(opts)

                  return (
                    <Link key={poll.id} href={`/poll/${poll.id}`}>
                      <motion.div
                        className="overflow-hidden rounded-xl bg-card border border-border"
                        whileHover={{ boxShadow: '0 4px 16px rgba(0,0,0,0.08)' }}
                        initial={{ opacity: 0, y: 16 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.3, delay: idx * 0.05 }}
                      >
                        {/* Thumbnail */}
                        <div className="relative h-40 overflow-hidden">
                          <img
                            src={getPollThumbnail(poll.id, poll.category, poll.image_url)}
                            alt=""
                            className="h-full w-full object-cover"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                          <div className="absolute bottom-3 left-3 flex items-center gap-2">
                            <span className="rounded-full bg-white/20 backdrop-blur-sm px-2.5 py-0.5 text-[11px] font-medium text-white">
                              {poll.category}
                            </span>
                            {poll.is_live && (
                              <span className="flex items-center gap-1 rounded-full bg-white/10 backdrop-blur-sm px-2.5 py-0.5 text-[11px] font-medium text-white">
                                <span className="h-1 w-1 rounded-full animate-pulse" style={{ backgroundColor: '#3B82F6' }} />
                                DYNAMIC
                              </span>
                            )}
                          </div>
                          {debateTemp && (
                            <span
                              className="absolute top-3 right-3 rounded-full backdrop-blur-sm px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide"
                              style={{ backgroundColor: 'rgba(255,255,255,0.9)', color: debateTemp.color }}
                            >
                              {debateTemp.label}
                            </span>
                          )}
                        </div>

                        {/* Body */}
                        <div className="p-4 space-y-3">
                          <h3 className="text-[15px] font-semibold leading-snug line-clamp-2 text-text">
                            {poll.topic}
                          </h3>

                          {/* Top 2 options */}
                          <div className="space-y-2.5">
                            {opts.slice(0, 2).map((opt, i) => (
                              <div key={opt.name}>
                                <div className="flex items-center justify-between text-[13px] mb-1">
                                  <span className="text-text-secondary">{opt.name}</span>
                                  <span className="font-semibold tabular-nums text-text">{opt.percentage}%</span>
                                </div>
                                <div className="h-1.5 w-full overflow-hidden rounded-full bg-bar-track">
                                  <motion.div
                                    className="h-full rounded-full"
                                    style={{ backgroundColor: POLL_COLORS[i % POLL_COLORS.length] }}
                                    initial={{ width: 0 }}
                                    animate={{ width: `${opt.percentage}%` }}
                                    transition={{ duration: 0.6, ease: 'easeOut', delay: 0.2 + idx * 0.05 }}
                                  />
                                </div>
                              </div>
                            ))}
                          </div>

                          {/* Footer */}
                          <div className="flex items-center justify-between pt-1">
                            <div className="flex items-center gap-3">
                              <span className="text-[13px] tabular-nums text-text-tertiary">
                                {formatNumber(total)} votes
                              </span>
                              <span
                                className="text-[11px] tabular-nums cursor-default text-muted"
                                title="Based on social mentions in the last 24h"
                              >
                                VS {voiceScore}
                              </span>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className={cn('text-[12px] font-medium tabular-nums', deltaColor(lead?.delta_24h ?? 0))}>
                                {formatDelta(lead?.delta_24h ?? 0)}
                              </span>
                              <span className="text-[12px] text-text-tertiary">
                                {timeAgo(poll.created_at)}
                              </span>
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

          {/* Trending Sidebar — desktop only */}
          <aside className="hidden lg:block w-[280px] shrink-0">
            <div className="sticky top-[112px] rounded-xl bg-card p-4 border border-border">
              <h3 className="text-[12px] font-semibold uppercase tracking-wider text-text-tertiary mb-3">
                Trending Now
              </h3>
              <div className="space-y-0">
                {trending.map((item, i) => (
                  <Link
                    key={item.poll.id}
                    href={`/poll/${item.poll.id}`}
                    className="flex items-start gap-3 rounded-lg px-2 py-2.5 -mx-2 transition-colors hover:bg-card-hover"
                  >
                    <span className="shrink-0 text-[13px] font-semibold tabular-nums mt-0.5 text-text-tertiary" style={{ width: 16 }}>
                      {i + 1}
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className="text-[13px] font-medium leading-snug line-clamp-2 text-text">
                        {item.poll.topic}
                      </p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className={cn('text-[11px] font-medium tabular-nums', deltaColor(item.delta))}>
                          {formatDelta(item.delta)}
                        </span>
                        <span className="text-[11px] tabular-nums text-text-tertiary">
                          {formatNumber(item.total)} votes
                        </span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  )
}
