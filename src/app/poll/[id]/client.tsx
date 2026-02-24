'use client'

import { useState, useMemo } from 'react'
import Link from 'next/link'
import { motion } from 'framer-motion'
import type { Poll, PollResult, PollTrend, PollOption } from '@/types'
import type { SeedSource, SeedVoice } from '@/lib/seed'
import { formatNumber, formatDelta, deltaColor, cn, timeAgo } from '@/lib/utils'
import { TrendChart } from '@/components/TrendChart'

interface PollDetailClientProps {
  poll: Poll
  result: PollResult
  trends: PollTrend[]
  sources: SeedSource[]
  voices: SeedVoice[]
  relatedPolls: Poll[]
  relatedOptions: Record<string, PollOption[]>
}

const OPTION_COLORS = ['#000000', '#6366F1', '#94A3B8']

export function PollDetailClient({
  poll,
  result,
  trends,
  sources,
  voices,
  relatedPolls,
  relatedOptions,
}: PollDetailClientProps): React.ReactElement {
  const [selectedOption, setSelectedOption] = useState<string | null>(null)

  const { options } = result
  const optionNames = options.map((o) => o.name)
  const leading = options[0]
  const totalVotes = result.total_posts

  const timeSince = useMemo(() => timeAgo(poll.created_at), [poll.created_at])
  const hasRealVoices = voices.some((v) => v.url)

  return (
    <div style={{ backgroundColor: '#FAFAFA', minHeight: '100vh' }}>
      {/* Top bar */}
      <div style={{ borderBottom: '1px solid #EBEBEB', backgroundColor: '#FFFFFF' }}>
        <div className="mx-auto max-w-[1120px] px-4 sm:px-6 py-3 flex items-center justify-between">
          <Link href="/" className="text-[13px] transition-colors hover:underline" style={{ color: '#9CA3AF' }}>
            ← All Polls
          </Link>
          <div className="flex items-center gap-2">
            <span className="rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide" style={{ backgroundColor: '#F3F4F6', color: '#6B7280' }}>
              {poll.category}
            </span>
            {poll.is_live && (
              <span className="flex items-center gap-1.5 text-[11px] font-medium" style={{ color: '#6B7280' }}>
                <span className="h-1.5 w-1.5 rounded-full animate-pulse" style={{ backgroundColor: '#22C55E' }} />
                Live
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-[1120px] px-4 sm:px-6 py-6 sm:py-8">
        <div className="flex flex-col md:flex-row gap-6 md:gap-8">
          {/* Main column */}
          <div className="flex-1 min-w-0 space-y-5">
            {/* Question + leading stat */}
            <div>
              <h1 className="text-[22px] sm:text-[28px] font-bold leading-tight tracking-tight" style={{ color: '#0a0a0a' }}>
                {poll.topic}
              </h1>
              <div className="flex items-center gap-4 mt-3">
                <span className="text-[13px]" style={{ color: '#9CA3AF' }}>{formatNumber(totalVotes)} votes</span>
                <span className="text-[13px]" style={{ color: '#D1D5DB' }}>&middot;</span>
                <span className="text-[13px]" style={{ color: '#9CA3AF' }}>Active {timeSince}</span>
              </div>
            </div>

            {/* === THE CHART === TradingView Lightweight Charts */}
            <div className="rounded-2xl bg-white p-6" style={{ border: '1px solid #EBEBEB' }}>
              <div className="flex items-start justify-between mb-4">
                <div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-[42px] font-bold tabular-nums tracking-tight" style={{ color: '#0a0a0a', lineHeight: 1 }}>
                      {leading?.percentage ?? 0}%
                    </span>
                    {leading && (
                      <span className={cn('text-[14px] font-semibold tabular-nums', deltaColor(leading.delta_24h))}>
                        {formatDelta(leading.delta_24h)}
                      </span>
                    )}
                  </div>
                  <p className="text-[13px] mt-1" style={{ color: '#6B7280' }}>
                    {leading?.name ?? 'Leading'}
                  </p>
                </div>
              </div>

              <TrendChart trends={trends} optionNames={optionNames} height={320} />
            </div>

            {/* Options — clean financial-style bars */}
            <div className="rounded-2xl bg-white p-6" style={{ border: '1px solid #EBEBEB' }}>
              <div className="space-y-4">
                {options.map((opt, i) => (
                  <div key={opt.name}>
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="flex items-center gap-2">
                        <div className="h-2 w-2 rounded-full" style={{ backgroundColor: OPTION_COLORS[i % OPTION_COLORS.length] }} />
                        <span className="text-[14px] font-medium" style={{ color: '#0a0a0a' }}>{opt.name}</span>
                      </div>
                      <div className="flex items-center gap-3 tabular-nums">
                        <span className="text-[15px] font-bold" style={{ color: '#0a0a0a' }}>{opt.percentage}%</span>
                        <span className={cn('text-[11px] font-semibold', deltaColor(opt.delta_24h))}>
                          {formatDelta(opt.delta_24h)}
                        </span>
                        <span className="text-[11px]" style={{ color: '#9CA3AF' }}>{formatNumber(opt.post_count)}</span>
                      </div>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full" style={{ backgroundColor: '#F3F4F6' }}>
                      <motion.div
                        className="h-full rounded-full"
                        style={{ backgroundColor: OPTION_COLORS[i % OPTION_COLORS.length] }}
                        initial={{ width: 0 }}
                        animate={{ width: `${opt.percentage}%` }}
                        transition={{ duration: 0.8, ease: 'easeOut', delay: i * 0.08 }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Sources */}
            {sources.length > 0 && (
              <div className="rounded-2xl bg-white p-6" style={{ border: '1px solid #EBEBEB' }}>
                <div className="flex items-center gap-2 mb-4">
                  <h2 className="text-[12px] font-semibold uppercase tracking-wider" style={{ color: '#9CA3AF' }}>Sources</h2>
                  <span className="text-[11px] font-medium tabular-nums px-1.5 py-0.5 rounded" style={{ backgroundColor: '#F3F4F6', color: '#9CA3AF' }}>{sources.length}</span>
                </div>
                <div className="space-y-0">
                  {sources.map((src, idx) => {
                    const stanceLabel = src.stance && src.stance !== 'Neutral' ? src.stance : null
                    return (
                      <div key={`${src.headline}-${idx}`} className="flex items-start gap-3 py-3" style={{ borderBottom: idx < sources.length - 1 ? '1px solid #F5F5F5' : 'none' }}>
                        <img src={src.favicon} alt="" className="h-5 w-5 rounded-full mt-0.5 shrink-0" />
                        <div className="min-w-0 flex-1">
                          {src.url ? (
                            <a href={src.url} target="_blank" rel="noopener noreferrer" className="text-[13px] font-medium hover:underline line-clamp-2" style={{ color: '#0a0a0a' }}>{src.headline}</a>
                          ) : (
                            <p className="text-[13px] font-medium line-clamp-2" style={{ color: '#0a0a0a' }}>{src.headline}</p>
                          )}
                          <div className="flex items-center gap-2 mt-1">
                            <span className="text-[11px]" style={{ color: '#9CA3AF' }}>{src.name}</span>
                            <span className="text-[11px]" style={{ color: '#D1D5DB' }}>&middot;</span>
                            <span className="text-[11px]" style={{ color: '#9CA3AF' }}>{src.timeAgo}</span>
                            {stanceLabel && (
                              <>
                                <span className="text-[11px]" style={{ color: '#D1D5DB' }}>&middot;</span>
                                <span className="text-[10px] font-medium" style={{ color: '#6B7280' }}>{stanceLabel}</span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

            {/* Voices */}
            {voices.length > 0 && (
              <div className="rounded-2xl bg-white p-6" style={{ border: '1px solid #EBEBEB' }}>
                <div className="flex items-center justify-between mb-5">
                  <div className="flex items-center gap-2">
                    <h2 className="text-[12px] font-semibold uppercase tracking-wider" style={{ color: '#9CA3AF' }}>
                      {hasRealVoices ? 'Public Discourse' : 'Key Voices'}
                    </h2>
                    {hasRealVoices && (() => {
                      const platCounts: Record<string, number> = {}
                      for (const v of voices) platCounts[v.platform] = (platCounts[v.platform] ?? 0) + 1
                      return (
                        <div className="flex items-center gap-1">
                          {platCounts['x'] && <span className="text-[10px] font-medium tabular-nums px-1.5 py-0.5 rounded" style={{ backgroundColor: '#F3F4F6', color: '#9CA3AF' }}>𝕏 {platCounts['x']}</span>}
                          {platCounts['reddit'] && <span className="text-[10px] font-medium tabular-nums px-1.5 py-0.5 rounded" style={{ backgroundColor: '#FFF5F5', color: '#FF4500' }}>r/ {platCounts['reddit']}</span>}
                          {platCounts['bluesky'] && <span className="text-[10px] font-medium tabular-nums px-1.5 py-0.5 rounded" style={{ backgroundColor: '#F0F7FF', color: '#0085FF' }}>🦋 {platCounts['bluesky']}</span>}
                        </div>
                      )
                    })()}
                  </div>
                  {hasRealVoices && (() => {
                    const stanceCounts: Record<string, number> = {}
                    for (const v of voices) {
                      const label = v.stance ?? v.side
                      stanceCounts[label] = (stanceCounts[label] ?? 0) + 1
                    }
                    return (
                      <div className="flex items-center gap-1.5">
                        {Object.entries(stanceCounts).slice(0, 3).map(([label, count]) => (
                          <span key={label} className="text-[10px] font-medium tabular-nums px-2 py-0.5 rounded-full" style={{ backgroundColor: '#F3F4F6', color: '#6B7280' }}>
                            {count} {label.length > 18 ? label.slice(0, 18) + '…' : label}
                          </span>
                        ))}
                      </div>
                    )
                  })()}
                </div>

                <div className="space-y-0">
                  {voices.map((v, idx) => {
                    const stanceLabel = v.stance ?? v.side
                    return (
                      <div key={`${v.handle}-${idx}`} className="py-3" style={{ borderBottom: idx < voices.length - 1 ? '1px solid #F5F5F5' : 'none' }}>
                        <div className="flex gap-3">
                          <img src={v.avatar} alt="" className="h-8 w-8 rounded-full shrink-0" />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 mb-0.5">
                              <span className="text-[13px] font-semibold" style={{ color: '#0a0a0a' }}>{v.name}</span>
                              <span className="text-[11px]" style={{ color: '#D1D5DB' }}>{v.handle}</span>
                              {v.platform === 'x' && <span className="text-[10px]" style={{ color: '#9CA3AF' }}>𝕏</span>}
                              {v.platform === 'reddit' && <span className="text-[10px] font-bold" style={{ color: '#FF4500' }}>r/</span>}
                              {v.platform === 'bluesky' && <span className="text-[10px]" style={{ color: '#0085FF' }}>🦋</span>}
                              <span className="text-[9px] font-medium px-1.5 py-0.5 rounded-full ml-auto shrink-0" style={{ backgroundColor: '#F3F4F6', color: '#6B7280' }}>
                                {stanceLabel.length > 22 ? stanceLabel.slice(0, 22) + '…' : stanceLabel}
                              </span>
                            </div>
                            {v.url ? (
                              <a href={v.url} target="_blank" rel="noopener noreferrer" className="text-[13px] leading-relaxed block hover:underline" style={{ color: '#374151' }}>{v.quote}</a>
                            ) : (
                              <p className="text-[13px] leading-relaxed" style={{ color: '#374151' }}>&ldquo;{v.quote}&rdquo;</p>
                            )}
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

            {/* Community Summary */}
            {poll.community_summary && (
              <div className="rounded-2xl bg-white p-6" style={{ borderLeft: '3px solid #000000', border: '1px solid #EBEBEB', borderLeftWidth: 3, borderLeftColor: '#000' }}>
                <h2 className="text-[11px] font-semibold uppercase tracking-wider mb-2" style={{ color: '#9CA3AF' }}>Summary</h2>
                <p className="text-[14px] leading-relaxed" style={{ color: '#374151' }}>
                  {poll.community_summary}
                </p>
              </div>
            )}

            {/* Related Polls */}
            {relatedPolls.length > 0 && (
              <div>
                <h2 className="text-[12px] font-semibold uppercase tracking-wider mb-4" style={{ color: '#9CA3AF' }}>Related</h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {relatedPolls.map((rp) => {
                    const rOpts = relatedOptions[rp.id] ?? []
                    const rTotal = rOpts.reduce((s, o) => s + o.post_count, 0)
                    const rLead = rOpts[0]
                    return (
                      <Link key={rp.id} href={`/poll/${rp.id}`}>
                        <div className="rounded-xl bg-white p-4 transition-shadow hover:shadow-md" style={{ border: '1px solid #EBEBEB' }}>
                          <span className="text-[10px] font-medium uppercase tracking-wide" style={{ color: '#9CA3AF' }}>{rp.category}</span>
                          <h4 className="text-[13px] font-semibold leading-snug line-clamp-2 mt-1" style={{ color: '#0a0a0a' }}>{rp.topic}</h4>
                          <div className="flex items-center justify-between mt-3">
                            <span className="text-[11px] tabular-nums" style={{ color: '#9CA3AF' }}>{formatNumber(rTotal)} votes</span>
                            {rLead && <span className="text-[13px] font-bold tabular-nums" style={{ color: '#0a0a0a' }}>{rLead.percentage}%</span>}
                          </div>
                        </div>
                      </Link>
                    )
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Right panel */}
          <aside className="w-full md:w-[320px] md:shrink-0">
            <div className="sticky top-20 space-y-4">
              {/* Vote card */}
              <div className="rounded-2xl bg-white p-5" style={{ border: '1px solid #EBEBEB' }}>
                <h3 className="text-[11px] font-semibold uppercase tracking-wider mb-4" style={{ color: '#9CA3AF' }}>Cast Your Vote</h3>
                <div className="space-y-2">
                  {options.map((opt, i) => (
                    <button
                      key={opt.name}
                      onClick={() => setSelectedOption(opt.name)}
                      className="w-full rounded-xl px-4 py-3 text-left transition-all"
                      style={{
                        border: selectedOption === opt.name
                          ? `2px solid ${OPTION_COLORS[i % OPTION_COLORS.length]}`
                          : '1px solid #EBEBEB',
                        backgroundColor: selectedOption === opt.name ? '#FAFAFA' : '#FFFFFF',
                      }}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="h-2 w-2 rounded-full" style={{ backgroundColor: OPTION_COLORS[i % OPTION_COLORS.length] }} />
                          <span className="text-[13px] font-medium" style={{ color: '#0a0a0a' }}>{opt.name}</span>
                        </div>
                        <span className="text-[14px] font-bold tabular-nums" style={{ color: '#0a0a0a' }}>{opt.percentage}%</span>
                      </div>
                    </button>
                  ))}
                </div>
                {selectedOption && (
                  <motion.button
                    className="mt-4 w-full rounded-xl py-3 text-[13px] font-semibold text-white transition-colors hover:opacity-90"
                    style={{ backgroundColor: '#000000' }}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                  >
                    Submit Vote
                  </motion.button>
                )}
              </div>

              {/* Quick stats */}
              <div className="rounded-2xl bg-white p-5" style={{ border: '1px solid #EBEBEB' }}>
                <div className="space-y-3">
                  {[
                    { label: 'Total Votes', value: formatNumber(totalVotes) },
                    { label: 'Leading', value: leading?.name ?? '—' },
                    { label: 'Active Since', value: timeSince },
                    { label: 'Sources', value: String(sources.length) },
                    { label: 'Voices', value: String(voices.length) },
                  ].map((row) => (
                    <div key={row.label} className="flex items-center justify-between">
                      <span className="text-[12px]" style={{ color: '#9CA3AF' }}>{row.label}</span>
                      <span className="text-[12px] font-semibold tabular-nums" style={{ color: '#0a0a0a' }}>{row.value}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Actions */}
              <div className="space-y-2">
                <button
                  className="w-full rounded-xl py-2.5 text-[12px] font-medium transition-colors hover:bg-[#F5F5F5]"
                  style={{ border: '1px solid #EBEBEB', color: '#0a0a0a', backgroundColor: '#FFFFFF' }}
                >
                  Share Poll
                </button>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  )
}
