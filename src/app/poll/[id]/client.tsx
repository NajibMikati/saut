'use client'

import { useState, useMemo } from 'react'
import Link from 'next/link'
import { motion } from 'framer-motion'
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
} from 'recharts'
import type { Poll, PollResult, PollTrend, PollOption } from '@/types'
import type { SeedSource, SeedVoice } from '@/lib/seed'
import { formatNumber, formatDelta, deltaColor, cn, timeAgo } from '@/lib/utils'
import { getPollThumbnail } from '@/lib/images'

interface PollDetailClientProps {
  poll: Poll
  result: PollResult
  trends: PollTrend[]
  sources: SeedSource[]
  voices: SeedVoice[]
  relatedPolls: Poll[]
  relatedOptions: Record<string, PollOption[]>
}

const TIME_RANGES = ['1H', '6H', '24H', '7D', 'ALL'] as const
const OPTION_COLORS = ['#000000', '#6366F1', '#9CA3AF']
const OPTION_FILLS = ['url(#grad0)', 'url(#grad1)', 'url(#grad2)']

function ChartTooltip({ active, payload, label }: { active?: boolean; payload?: Array<{ name: string; value: number; color: string }>; label?: string }) {
  if (!active || !payload) return null
  return (
    <div className="rounded-lg px-3 py-2.5 shadow-lg backdrop-blur-sm" style={{ backgroundColor: 'rgba(10,10,10,0.92)', border: 'none' }}>
      <p className="text-[10px] mb-1" style={{ color: '#6B7280' }}>{label}</p>
      {payload.map((entry) => (
        <div key={entry.name} className="flex items-center gap-2 text-[12px]">
          <div className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: entry.color }} />
          <span style={{ color: '#9CA3AF' }}>{entry.name}</span>
          <span className="ml-auto font-semibold tabular-nums" style={{ color: '#FFFFFF' }}>
            {typeof entry.value === 'number' ? entry.value.toFixed(1) : entry.value}%
          </span>
        </div>
      ))}
    </div>
  )
}

export function PollDetailClient({
  poll,
  result,
  trends,
  sources,
  voices,
  relatedPolls,
  relatedOptions,
}: PollDetailClientProps): React.ReactElement {
  const [timeRange, setTimeRange] = useState<typeof TIME_RANGES[number]>('ALL')
  const [selectedOption, setSelectedOption] = useState<string | null>(null)

  const { options } = result
  const optionNames = options.map((o) => o.name)
  const leading = options[0]
  const totalVotes = result.total_posts

  const timeSince = useMemo(() => timeAgo(poll.created_at), [poll.created_at])

  const chartData = useMemo(() => {
    const cutoffHours = timeRange === '1H' ? 1 : timeRange === '6H' ? 6 : timeRange === '24H' ? 24 : timeRange === '7D' ? 168 : 99999
    const cutoff = Date.now() - cutoffHours * 3600_000
    const filtered = trends.filter((t) => new Date(t.snapshot_at).getTime() >= cutoff)

    const grouped: Record<string, Record<string, number>> = {}
    for (const t of filtered) {
      const d = new Date(t.snapshot_at)
      const key = cutoffHours <= 24
        ? d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
        : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
      if (!grouped[key]) grouped[key] = {}
      grouped[key]![t.option_name] = Math.round(t.percentage * 10) / 10
    }
    return Object.entries(grouped).map(([time, values]) => ({ time, ...values }))
  }, [trends, timeRange])

  const hasRealVoices = voices.some((v) => v.url)

  return (
    <div style={{ backgroundColor: '#FAFAFA', minHeight: '100vh' }}>
      {/* Top bar */}
      <div style={{ borderBottom: '1px solid #EBEBEB', backgroundColor: '#FFFFFF' }}>
        <div className="mx-auto max-w-[1120px] px-6 py-3 flex items-center justify-between">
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

      <div className="mx-auto max-w-[1120px] px-6 py-8">
        <div className="flex gap-8">
          {/* Main column */}
          <div className="flex-1 min-w-0 space-y-6">
            {/* Question + leading stat */}
            <div>
              <h1 className="text-[28px] font-bold leading-tight tracking-tight" style={{ color: '#0a0a0a', maxWidth: 640 }}>
                {poll.topic}
              </h1>
              <div className="flex items-center gap-4 mt-3">
                <span className="text-[13px]" style={{ color: '#9CA3AF' }}>{formatNumber(totalVotes)} votes</span>
                <span className="text-[13px]" style={{ color: '#D1D5DB' }}>&middot;</span>
                <span className="text-[13px]" style={{ color: '#9CA3AF' }}>Active {timeSince}</span>
              </div>
            </div>

            {/* === THE CHART === Kalshi-style area chart */}
            <div className="rounded-2xl bg-white p-6" style={{ border: '1px solid #EBEBEB' }}>
              {/* Chart header: big percentage + option selector + time range */}
              <div className="flex items-start justify-between mb-1">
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
                <div className="flex items-center rounded-lg p-0.5" style={{ backgroundColor: '#F3F4F6' }}>
                  {TIME_RANGES.map((r) => (
                    <button
                      key={r}
                      onClick={() => setTimeRange(r)}
                      className="rounded-md px-3 py-1.5 text-[11px] font-semibold transition-all"
                      style={{
                        backgroundColor: timeRange === r ? '#FFFFFF' : 'transparent',
                        color: timeRange === r ? '#0a0a0a' : '#9CA3AF',
                        boxShadow: timeRange === r ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
                      }}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>

              {/* Chart */}
              <div className="mt-4">
                <ResponsiveContainer width="100%" height={300}>
                  <AreaChart data={chartData} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
                    <defs>
                      <linearGradient id="grad0" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#000000" stopOpacity={0.12} />
                        <stop offset="100%" stopColor="#000000" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="grad1" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#6366F1" stopOpacity={0.12} />
                        <stop offset="100%" stopColor="#6366F1" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="grad2" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#9CA3AF" stopOpacity={0.08} />
                        <stop offset="100%" stopColor="#9CA3AF" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <XAxis
                      dataKey="time"
                      stroke="#D1D5DB"
                      fontSize={10}
                      tickLine={false}
                      axisLine={false}
                      interval="preserveStartEnd"
                      dy={8}
                    />
                    <YAxis
                      stroke="#D1D5DB"
                      fontSize={10}
                      tickLine={false}
                      axisLine={false}
                      domain={[0, 100]}
                      tickFormatter={(v: number) => `${v}%`}
                      width={40}
                    />
                    <Tooltip content={<ChartTooltip />} />
                    {optionNames.map((name, i) => (
                      <Area
                        key={name}
                        type="monotone"
                        dataKey={name}
                        stroke={OPTION_COLORS[i % OPTION_COLORS.length]}
                        strokeWidth={i === 0 ? 2.5 : 1.5}
                        fill={OPTION_FILLS[i % OPTION_FILLS.length]}
                        dot={false}
                        activeDot={{ r: 4, strokeWidth: 2, fill: '#FFFFFF', stroke: OPTION_COLORS[i % OPTION_COLORS.length] }}
                      />
                    ))}
                  </AreaChart>
                </ResponsiveContainer>
              </div>

              {/* Legend */}
              <div className="flex items-center gap-5 mt-4 pt-4" style={{ borderTop: '1px solid #F3F4F6' }}>
                {options.map((opt, i) => (
                  <div key={opt.name} className="flex items-center gap-2">
                    <div className="h-2 w-2 rounded-full" style={{ backgroundColor: OPTION_COLORS[i % OPTION_COLORS.length] }} />
                    <span className="text-[12px]" style={{ color: '#6B7280' }}>{opt.name}</span>
                    <span className="text-[12px] font-semibold tabular-nums" style={{ color: '#0a0a0a' }}>{opt.percentage}%</span>
                  </div>
                ))}
              </div>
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
          <aside className="hidden md:block w-[320px] shrink-0">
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
