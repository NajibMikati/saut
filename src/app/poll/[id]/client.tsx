'use client'

import { useState, useMemo, useEffect } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { motion } from 'framer-motion'
import type { Poll, PollResult, PollTrend, PollOption } from '@/types'
import type { SeedSource, SeedVoice } from '@/lib/seed'
import { formatNumber, formatDelta, deltaColor, cn, timeAgo } from '@/lib/utils'
import { POLL_COLORS } from '@/lib/constants'
import { TrendChart } from '@/components/TrendChart'
import { AudioSentiment } from '@/components/AudioSentiment'

interface PollDetailClientProps {
  poll: Poll
  result: PollResult
  trends: PollTrend[]
  sources: SeedSource[]
  voices: SeedVoice[]
  relatedPolls: Poll[]
  relatedOptions: Record<string, PollOption[]>
  hasAudio?: boolean
  isPro?: boolean
}

const OPTION_COLORS = ['#3B82F6', '#6366F1', '#F59E0B', '#10B981']

export function PollDetailClient({
  poll,
  result,
  trends,
  sources,
  voices,
  relatedPolls,
  relatedOptions,
  hasAudio = false,
  isPro = false,
}: PollDetailClientProps): React.ReactElement {
  const [selectedOption, setSelectedOption] = useState<string | null>(null)
  const [geoFlag, setGeoFlag] = useState<string>('')

  const { options } = result
  const optionNames = options.map((o) => o.name)
  const leading = options[0]
  const totalVotes = result.total_posts

  const timeSince = useMemo(() => timeAgo(poll.created_at), [poll.created_at])
  const hasRealVoices = voices.some((v) => v.url)

  useEffect(() => {
    fetch('/api/geo')
      .then((r) => r.json())
      .then((d: { country_flag?: string }) => { if (d.country_flag) setGeoFlag(d.country_flag) })
      .catch(() => {})
  }, [])

  return (
    <div className="bg-bg min-h-screen">
      {/* Hero section */}
      {poll.image_url && (
        <div className="relative w-full h-[220px] sm:h-[300px] overflow-hidden">
          <Image
            src={poll.image_url}
            alt={poll.topic}
            fill
            className="object-cover"
            priority
            unoptimized
          />
          <div className="absolute inset-0" style={{ background: 'linear-gradient(to bottom, transparent 30%, var(--color-bg) 100%)' }} />
          <div className="absolute top-4 left-4">
            <Link href="/" className="inline-flex items-center gap-1.5 text-[13px] font-medium text-white/90 bg-black/30 backdrop-blur-sm rounded-full px-3 py-1.5 hover:bg-black/50 transition-colors">
              ← Back
            </Link>
          </div>
        </div>
      )}

      {/* Top bar (shown only when no hero image) */}
      {!poll.image_url && (
        <div className="border-b border-border bg-card">
          <div className="mx-auto max-w-[1120px] px-4 sm:px-6 py-3 flex items-center justify-between">
            <Link href="/" className="text-[13px] text-text-tertiary transition-colors hover:underline">
              ← All Polls
            </Link>
            <div className="flex items-center gap-2">
              <span className="rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide bg-badge text-muted">
                {poll.category}
              </span>
            </div>
          </div>
        </div>
      )}

      <div className="mx-auto max-w-[1120px] px-4 sm:px-6" style={{ marginTop: poll.image_url ? '-60px' : '0' }}>
        <div className="py-6 sm:py-8">
          <div className="flex flex-col md:flex-row gap-6 md:gap-8">
            {/* Main column */}
            <div className="flex-1 min-w-0 space-y-5">
              {/* Question header */}
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <span className="rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide bg-badge text-muted">
                    {poll.category}
                  </span>
                  {poll.is_live && (
                    <span className="flex items-center gap-1.5 text-[11px] font-medium text-muted">
                      <span className="h-1.5 w-1.5 rounded-full animate-pulse" style={{ backgroundColor: '#22C55E' }} />
                      Live
                    </span>
                  )}
                </div>
                <h1 className="text-[24px] sm:text-[30px] font-bold leading-tight tracking-tight text-text">
                  {poll.topic}
                </h1>
                <div className="flex items-center gap-3 mt-3 flex-wrap">
                  <span className="text-[13px] text-text-tertiary tabular-nums">{formatNumber(totalVotes)} votes</span>
                  <span className="text-[11px] text-separator">&middot;</span>
                  <span className="text-[13px] text-text-tertiary">Active {timeSince}</span>
                  {sources.length > 0 && (
                    <>
                      <span className="text-[11px] text-separator">&middot;</span>
                      <span className="text-[13px] text-text-tertiary">{sources.length} sources</span>
                    </>
                  )}
                  {voices.length > 0 && (
                    <>
                      <span className="text-[11px] text-separator">&middot;</span>
                      <span className="text-[13px] text-text-tertiary">{voices.length} voices</span>
                    </>
                  )}
                </div>
              </div>

              {/* Summary — moved up */}
              {poll.community_summary && (
                <div className="rounded-2xl bg-card p-5 border border-border" style={{ borderLeftWidth: 3, borderLeftColor: OPTION_COLORS[0] }}>
                  <p className="text-[14px] leading-relaxed text-text-secondary">
                    {poll.community_summary}
                  </p>
                </div>
              )}

              {/* Options */}
              <div className="rounded-2xl bg-card p-5 sm:p-6 border border-border">
                <div className="space-y-4">
                  {options.map((opt, i) => {
                    const color = OPTION_COLORS[i % OPTION_COLORS.length]!
                    return (
                      <div key={opt.name}>
                        <div className="flex items-center justify-between mb-1.5">
                          <div className="flex items-center gap-2">
                            <div className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: color }} />
                            <span className="text-[14px] font-medium text-text">{opt.name}</span>
                          </div>
                          <div className="flex items-center gap-3 tabular-nums">
                            <span className="text-[16px] font-bold text-text">{opt.percentage}%</span>
                            <span className={cn('text-[11px] font-semibold', deltaColor(opt.delta_24h))}>
                              {formatDelta(opt.delta_24h)}
                            </span>
                          </div>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full" style={{ backgroundColor: 'var(--color-border)' }}>
                          <motion.div
                            className="h-full rounded-full"
                            style={{ backgroundColor: color }}
                            initial={{ width: 0 }}
                            animate={{ width: `${opt.percentage}%` }}
                            transition={{ duration: 0.8, ease: 'easeOut', delay: i * 0.08 }}
                          />
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>

              {/* Chart */}
              <div className="rounded-2xl bg-card p-4 sm:p-6 border border-border">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-[12px] font-semibold uppercase tracking-wider text-text-tertiary">Sentiment Timeline</h2>
                  {leading && (
                    <div className="flex items-baseline gap-2">
                      <span className="text-[22px] font-bold tabular-nums text-text">{leading.percentage}%</span>
                      <span className={cn('text-[12px] font-semibold tabular-nums', deltaColor(leading.delta_24h))}>
                        {formatDelta(leading.delta_24h)}
                      </span>
                    </div>
                  )}
                </div>
                <TrendChart trends={trends} optionNames={optionNames} height={280} />
                <div className="flex items-center gap-4 mt-3 flex-wrap">
                  {optionNames.map((name, i) => (
                    <div key={name} className="flex items-center gap-1.5">
                      <div className="h-2 w-2 rounded-full" style={{ backgroundColor: POLL_COLORS[i % POLL_COLORS.length] }} />
                      <span className="text-[11px] text-text-tertiary">{name}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Sources */}
              {sources.length > 0 && (
                <div className="rounded-2xl bg-card p-4 sm:p-6 border border-border">
                  <div className="flex items-center gap-2 mb-4">
                    <h2 className="text-[12px] font-semibold uppercase tracking-wider text-text-tertiary">Sources</h2>
                    <span className="text-[11px] font-medium tabular-nums px-1.5 py-0.5 rounded bg-badge text-text-tertiary">{sources.length}</span>
                  </div>
                  <div className="space-y-0">
                    {sources.map((src, idx) => {
                      const stanceLabel = src.stance && src.stance !== 'Neutral' ? src.stance : null
                      const stanceColor = stanceLabel
                        ? optionNames.indexOf(stanceLabel) >= 0
                          ? OPTION_COLORS[optionNames.indexOf(stanceLabel) % OPTION_COLORS.length]
                          : undefined
                        : undefined
                      return (
                        <div key={`${src.headline}-${idx}`} className="flex items-start gap-3 py-3" style={{ borderBottom: idx < sources.length - 1 ? '1px solid var(--color-border)' : 'none' }}>
                          <img src={src.favicon} alt="" className="h-5 w-5 rounded-sm mt-0.5 shrink-0" />
                          <div className="min-w-0 flex-1">
                            {src.url ? (
                              <a href={src.url} target="_blank" rel="noopener noreferrer" className="text-[13px] font-medium hover:underline line-clamp-2 text-text">{src.headline}</a>
                            ) : (
                              <p className="text-[13px] font-medium line-clamp-2 text-text">{src.headline}</p>
                            )}
                            <div className="flex items-center gap-2 mt-1">
                              <span className="text-[11px] font-medium text-text-tertiary">{src.name}</span>
                              <span className="text-[11px] text-separator">&middot;</span>
                              <span className="text-[11px] text-text-tertiary">{src.timeAgo}</span>
                              {stanceLabel && (
                                <>
                                  <span className="text-[11px] text-separator">&middot;</span>
                                  <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full" style={{ backgroundColor: stanceColor ? `${stanceColor}15` : undefined, color: stanceColor ?? 'var(--color-muted)' }}>
                                    {stanceLabel}
                                  </span>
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

              {/* Voices / Public Discourse */}
              {voices.length > 0 && (
                <div className="rounded-2xl bg-card p-4 sm:p-6 border border-border">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="text-[12px] font-semibold uppercase tracking-wider text-text-tertiary">
                        {hasRealVoices ? 'Public Discourse' : 'Key Voices'}
                      </h2>
                      {hasRealVoices && (() => {
                        const platCounts: Record<string, number> = {}
                        for (const v of voices) platCounts[v.platform] = (platCounts[v.platform] ?? 0) + 1
                        return (
                          <div className="flex items-center gap-1">
                            {platCounts['x'] && <span className="text-[10px] font-medium tabular-nums px-1.5 py-0.5 rounded bg-badge text-text-tertiary">𝕏 {platCounts['x']}</span>}
                            {platCounts['reddit'] && <span className="text-[10px] font-medium tabular-nums px-1.5 py-0.5 rounded" style={{ backgroundColor: 'rgba(255, 69, 0, 0.1)', color: '#FF4500' }}>r/ {platCounts['reddit']}</span>}
                            {platCounts['tiktok'] && <span className="text-[10px] font-medium tabular-nums px-1.5 py-0.5 rounded" style={{ backgroundColor: 'rgba(0, 0, 0, 0.06)', color: 'var(--color-text)' }}>♪ {platCounts['tiktok']}</span>}
                            {platCounts['bluesky'] && <span className="text-[10px] font-medium tabular-nums px-1.5 py-0.5 rounded" style={{ backgroundColor: 'rgba(0, 133, 255, 0.1)', color: '#0085FF' }}>🦋 {platCounts['bluesky']}</span>}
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
                            <span key={label} className="text-[10px] font-medium tabular-nums px-2 py-0.5 rounded-full bg-badge text-muted">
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
                      const stanceIdx = optionNames.findIndex((o) => o.toLowerCase() === stanceLabel.toLowerCase())
                      const stanceColor = stanceIdx >= 0 ? OPTION_COLORS[stanceIdx % OPTION_COLORS.length] : undefined
                      return (
                        <div key={`${v.handle}-${idx}`} className="py-3" style={{ borderBottom: idx < voices.length - 1 ? '1px solid var(--color-border)' : 'none' }}>
                          <div className="flex gap-3">
                            <img src={v.avatar} alt="" className="h-8 w-8 rounded-full shrink-0" />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5 mb-0.5">
                                <span className="text-[13px] font-semibold text-text truncate">{v.name}</span>
                                <span className="text-[11px] text-separator truncate">{v.handle}</span>
                                {v.platform === 'x' && <span className="text-[10px] text-text-tertiary shrink-0">𝕏</span>}
                                {v.platform === 'reddit' && <span className="text-[10px] font-bold shrink-0" style={{ color: '#FF4500' }}>r/</span>}
                                {v.platform === 'tiktok' && <span className="text-[10px] font-bold shrink-0">♪</span>}
                                {v.platform === 'bluesky' && <span className="text-[10px] shrink-0" style={{ color: '#0085FF' }}>🦋</span>}
                                <span
                                  className="text-[9px] font-semibold px-1.5 py-0.5 rounded-full ml-auto shrink-0"
                                  style={{
                                    backgroundColor: stanceColor ? `${stanceColor}15` : 'var(--color-badge)',
                                    color: stanceColor ?? 'var(--color-muted)',
                                  }}
                                >
                                  {stanceLabel.length > 22 ? stanceLabel.slice(0, 22) + '…' : stanceLabel}
                                </span>
                              </div>
                              {v.url ? (
                                <a href={v.url} target="_blank" rel="noopener noreferrer" className="text-[13px] leading-relaxed block hover:underline text-text-secondary">{v.quote}</a>
                              ) : (
                                <p className="text-[13px] leading-relaxed text-text-secondary">&ldquo;{v.quote}&rdquo;</p>
                              )}
                            </div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}

              {/* Audio Sentiment (Pro feature) */}
              {(hasAudio || isPro) && (
                <AudioSentiment pollId={poll.id} isPro={isPro} />
              )}

              {/* Related Polls */}
              {relatedPolls.length > 0 && (
                <div>
                  <h2 className="text-[12px] font-semibold uppercase tracking-wider text-text-tertiary mb-4">Related</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {relatedPolls.map((rp) => {
                      const rOpts = relatedOptions[rp.id] ?? []
                      const rTotal = rOpts.reduce((s, o) => s + o.post_count, 0)
                      const rLead = rOpts[0]
                      return (
                        <Link key={rp.id} href={`/poll/${rp.id}`}>
                          <div className="rounded-xl bg-card p-4 transition-shadow hover:shadow-md border border-border">
                            <span className="text-[10px] font-medium uppercase tracking-wide text-text-tertiary">{rp.category}</span>
                            <h4 className="text-[13px] font-semibold leading-snug line-clamp-2 mt-1 text-text">{rp.topic}</h4>
                            <div className="flex items-center justify-between mt-3">
                              <span className="text-[11px] tabular-nums text-text-tertiary">{formatNumber(rTotal)} votes</span>
                              {rLead && <span className="text-[13px] font-bold tabular-nums text-text">{rLead.percentage}%</span>}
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
            <aside className="w-full md:w-[300px] md:shrink-0">
              <div className="sticky top-20 space-y-4">
                {/* Vote card */}
                <div className="rounded-2xl bg-card p-5 border border-border">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-[11px] font-semibold uppercase tracking-wider text-text-tertiary">Cast Your Vote</h3>
                    {geoFlag && <span className="text-lg" title="Your region">{geoFlag}</span>}
                  </div>
                  <div className="space-y-2">
                    {options.map((opt, i) => {
                      const color = OPTION_COLORS[i % OPTION_COLORS.length]!
                      const isSelected = selectedOption === opt.name
                      return (
                        <button
                          key={opt.name}
                          onClick={() => setSelectedOption(opt.name)}
                          className="w-full rounded-xl px-4 py-3 text-left transition-all border"
                          style={{
                            borderColor: isSelected ? color : 'var(--color-border)',
                            borderWidth: isSelected ? 2 : 1,
                            backgroundColor: isSelected ? `${color}10` : 'var(--color-card)',
                          }}
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <div className="h-2 w-2 rounded-full" style={{ backgroundColor: color }} />
                              <span className="text-[13px] font-medium text-text">{opt.name}</span>
                            </div>
                            <span className="text-[14px] font-bold tabular-nums text-text">{opt.percentage}%</span>
                          </div>
                        </button>
                      )
                    })}
                  </div>
                  {selectedOption && (
                    <motion.button
                      className="mt-4 w-full rounded-xl py-3 text-[13px] font-semibold text-white transition-colors hover:opacity-90"
                      style={{ backgroundColor: OPTION_COLORS[0] }}
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                    >
                      Submit Vote
                    </motion.button>
                  )}
                </div>

                {/* Quick stats */}
                <div className="rounded-2xl bg-card p-5 border border-border">
                  <h3 className="text-[11px] font-semibold uppercase tracking-wider text-text-tertiary mb-3">Stats</h3>
                  <div className="space-y-3">
                    {[
                      { label: 'Total Votes', value: formatNumber(totalVotes) },
                      { label: 'Leading', value: leading?.name ?? '—' },
                      { label: 'Active Since', value: timeSince },
                      { label: 'Sources', value: String(sources.length) },
                      { label: 'Voices', value: String(voices.length) },
                    ].map((row) => (
                      <div key={row.label} className="flex items-center justify-between">
                        <span className="text-[12px] text-text-tertiary">{row.label}</span>
                        <span className="text-[12px] font-semibold tabular-nums text-text">{row.value}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Share */}
                <button className="w-full rounded-xl py-2.5 text-[12px] font-medium transition-colors border border-border bg-card text-text hover:bg-card-hover">
                  Share Poll
                </button>
              </div>
            </aside>
          </div>
        </div>
      </div>
    </div>
  )
}
