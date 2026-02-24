'use client'

import { useState, useMemo } from 'react'
import Link from 'next/link'
import { motion } from 'framer-motion'
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  AreaChart,
  Area,
} from 'recharts'
import type { Poll, PollResult, PollTrend, PollOption } from '@/types'
import type { SeedSource, SeedVoice, SourceCredibility } from '@/lib/seed'
import { POLL_COLORS } from '@/lib/constants'
import { formatNumber, formatDelta, deltaColor, cn, computeVoiceScore, getDebateTemp, timeAgo } from '@/lib/utils'
import { getPollImage, getPollThumbnail } from '@/lib/images'

interface PollDetailClientProps {
  poll: Poll
  result: PollResult
  trends: PollTrend[]
  sources: SeedSource[]
  voices: SeedVoice[]
  relatedPolls: Poll[]
  relatedOptions: Record<string, PollOption[]>
}

const TIME_RANGES = ['1H', '6H', '24H', 'ALL'] as const

const OPTION_COLORS = ['#111111', '#555555', '#999999', '#CCCCCC']

const CREDIBILITY_COLORS: Record<SourceCredibility, { bg: string; text: string }> = {
  'HIGH CREDIBILITY': { bg: '#000000', text: '#FFFFFF' },
  'OPINION': { bg: '#FEF3C7', text: '#92400E' },
  'BREAKING': { bg: '#FEE2E2', text: '#991B1B' },
}

function CustomTooltip({ active, payload, label }: { active?: boolean; payload?: Array<{ name: string; value: number; color: string }>; label?: string }) {
  if (!active || !payload) return null
  return (
    <div className="rounded-lg p-3 shadow-lg" style={{ backgroundColor: '#1A1A1A', border: 'none' }}>
      <p className="text-[11px] mb-1.5" style={{ color: '#9CA3AF' }}>{label}</p>
      {payload.map((entry) => (
        <div key={entry.name} className="flex items-center gap-2 text-[13px]">
          <div className="h-2 w-2 rounded-full" style={{ backgroundColor: entry.color }} />
          <span style={{ color: '#D1D5DB' }}>{entry.name}</span>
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
  const [timeRange, setTimeRange] = useState<typeof TIME_RANGES[number]>('24H')
  const [selectedOption, setSelectedOption] = useState<string | null>(null)

  const { options } = result
  const optionNames = options.map((o) => o.name)
  const leading = options[0]
  const totalVotes = result.total_posts
  const overallDelta = leading?.delta_24h ?? 0
  const voiceScore = computeVoiceScore(totalVotes)
  const debateTemp = getDebateTemp(options)

  const timeSince = useMemo(() => timeAgo(poll.created_at), [poll.created_at])

  const chartData = useMemo(() => {
    const cutoffHours = timeRange === '1H' ? 1 : timeRange === '6H' ? 6 : timeRange === '24H' ? 24 : 999
    const cutoff = Date.now() - cutoffHours * 3600_000
    const filtered = trends.filter((t) => new Date(t.snapshot_at).getTime() >= cutoff)

    const grouped: Record<string, Record<string, number>> = {}
    for (const t of filtered) {
      const d = new Date(t.snapshot_at)
      const key = d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
      if (!grouped[key]) grouped[key] = {}
      grouped[key]![t.option_name] = Math.round(t.percentage * 10) / 10
    }
    return Object.entries(grouped).map(([time, values]) => ({ time, ...values }))
  }, [trends, timeRange])

  const sparkData = useMemo(() => {
    const last6h = trends.filter((t) => {
      const age = Date.now() - new Date(t.snapshot_at).getTime()
      return age < 6 * 3600_000 && t.option_name === leading?.name
    })
    return last6h.map((t) => ({ v: t.percentage }))
  }, [trends, leading?.name])

  const forVoices = voices.filter((v) => v.side === 'for')
  const againstVoices = voices.filter((v) => v.side === 'against')
  const hasRealTweets = voices.some((v) => v.url)

  const platformBreakdown = result.platform_breakdown

  return (
    <div style={{ backgroundColor: '#FAFAFA', fontSize: 16 }}>
      {/* Breadcrumb */}
      <div style={{ borderBottom: '1px solid #F0F0F0', backgroundColor: '#FFFFFF' }}>
        <div className="mx-auto max-w-[1200px] px-6 py-3">
          <Link href="/" className="text-[13px] transition-colors hover:underline" style={{ color: '#6B7280' }}>
            ← Back to Polls
          </Link>
        </div>
      </div>

      {/* Hero Image */}
      <div className="relative overflow-hidden" style={{ height: 240 }}>
        <img src={getPollImage(poll.id, poll.category, poll.image_url)} alt="" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-black/10" />
        <div className="relative z-10 mx-auto max-w-[1200px] px-6 flex h-full flex-col justify-end pb-6">
          <div className="flex items-center gap-2 mb-2">
            <span className="rounded-full bg-white/20 backdrop-blur-sm px-3 py-1 text-[11px] font-medium text-white">
              {poll.category}
            </span>
            {poll.is_live && (
              <span className="flex items-center gap-1 rounded-full bg-white/10 backdrop-blur-sm px-3 py-1 text-[11px] font-medium text-white">
                <span className="h-1.5 w-1.5 rounded-full animate-pulse" style={{ backgroundColor: '#3B82F6' }} />
                DYNAMIC
              </span>
            )}
            {debateTemp && (
              <span
                className="rounded-full backdrop-blur-sm px-3 py-1 text-[11px] font-semibold"
                style={{ backgroundColor: 'rgba(255,255,255,0.15)', color: '#FFFFFF' }}
              >
                {debateTemp.label}
              </span>
            )}
          </div>
          <h1 style={{ fontSize: 36, lineHeight: 1.2, fontWeight: 700, color: '#FFFFFF', maxWidth: 700 }}>
            {poll.topic}
          </h1>
        </div>
      </div>

      {/* Main content */}
      <div className="mx-auto max-w-[1200px] px-6 py-8">
        <div className="flex gap-8">
          {/* Left column */}
          <div className="flex-1 min-w-0 space-y-6">
            {/* Key Metrics */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
              {[
                { label: 'Total Votes', value: formatNumber(totalVotes) },
                { label: 'Leading', value: leading?.name ?? '—' },
                { label: 'Momentum', value: formatDelta(overallDelta), color: overallDelta > 0 ? '#111111' : overallDelta < 0 ? '#DC2626' : '#6B7280' },
                { label: 'Voice Score', value: String(voiceScore), tooltip: 'Based on social mentions in the last 24h' },
                { label: 'Time Active', value: timeSince },
              ].map((m) => (
                <div
                  key={m.label}
                  className="rounded-xl bg-white p-4"
                  style={{ border: '1px solid #F0F0F0' }}
                  title={'tooltip' in m ? m.tooltip : undefined}
                >
                  <p className="text-[11px] uppercase tracking-wider" style={{ color: '#9CA3AF' }}>{m.label}</p>
                  <p className="mt-1 text-lg font-semibold tabular-nums" style={{ color: m.color ?? '#0a0a0a' }}>
                    {m.value}
                  </p>
                </div>
              ))}
            </div>

            {/* Chart */}
            <div className="rounded-xl bg-white p-6" style={{ border: '1px solid #F0F0F0' }}>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-[13px] font-medium" style={{ color: '#6B7280' }}>Vote % Over Time</h2>
                <div className="flex items-center gap-1">
                  {TIME_RANGES.map((r) => (
                    <button
                      key={r}
                      onClick={() => setTimeRange(r)}
                      className="rounded-full px-3 py-1 text-[12px] font-medium transition-colors"
                      style={{
                        backgroundColor: timeRange === r ? '#000000' : 'transparent',
                        color: timeRange === r ? '#FFFFFF' : '#6B7280',
                      }}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>
              <ResponsiveContainer width="100%" height={320}>
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#F0F0F0" />
                  <XAxis dataKey="time" stroke="#9CA3AF" fontSize={11} tickLine={false} axisLine={false} interval="preserveStartEnd" />
                  <YAxis stroke="#9CA3AF" fontSize={11} tickLine={false} axisLine={false} domain={[0, 100]} tickFormatter={(v: number) => `${v}%`} />
                  <Tooltip content={<CustomTooltip />} />
                  {optionNames.map((name, i) => (
                    <Line
                      key={name}
                      type="monotone"
                      dataKey={name}
                      stroke={OPTION_COLORS[i % OPTION_COLORS.length]}
                      strokeWidth={2.5}
                      dot={false}
                      activeDot={{ r: 5, strokeWidth: 2, fill: '#FFFFFF' }}
                    />
                  ))}
                </LineChart>
              </ResponsiveContainer>
              <div className="mt-3 flex flex-wrap items-center gap-4">
                {optionNames.map((name, i) => (
                  <div key={name} className="flex items-center gap-1.5">
                    <div className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: OPTION_COLORS[i % OPTION_COLORS.length] }} />
                    <span className="text-[12px]" style={{ color: '#6B7280' }}>{name}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* All Options */}
            <div className="rounded-xl bg-white p-6" style={{ border: '1px solid #F0F0F0' }}>
              <h2 className="text-[13px] font-medium mb-5" style={{ color: '#6B7280' }}>All Options</h2>
              <div className="space-y-5">
                {options.map((opt, i) => (
                  <div key={opt.name}>
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <div className="h-3 w-3 rounded-full shrink-0" style={{ backgroundColor: OPTION_COLORS[i % OPTION_COLORS.length] }} />
                        <span className="text-[14px] font-medium" style={{ color: '#0a0a0a' }}>{opt.name}</span>
                      </div>
                      <div className="flex items-center gap-3 tabular-nums">
                        <span className="text-[14px] font-semibold" style={{ color: '#0a0a0a' }}>{opt.percentage}%</span>
                        <span className={cn('text-[12px] font-medium', deltaColor(opt.delta_24h))}>
                          {formatDelta(opt.delta_24h)}
                        </span>
                        <span className="text-[12px]" style={{ color: '#9CA3AF' }}>{formatNumber(opt.post_count)} votes</span>
                      </div>
                    </div>
                    <div className="h-3 w-full overflow-hidden rounded-full" style={{ backgroundColor: '#F0F0F0' }}>
                      <motion.div
                        className="h-full rounded-full"
                        style={{ backgroundColor: OPTION_COLORS[i % OPTION_COLORS.length] }}
                        initial={{ width: 0 }}
                        animate={{ width: `${opt.percentage}%` }}
                        transition={{ duration: 0.8, ease: 'easeOut', delay: i * 0.1 }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Where the Conversation is Happening */}
            <div className="rounded-xl bg-white p-6" style={{ border: '1px solid #F0F0F0' }}>
              <h2 className="text-[10px] font-semibold uppercase tracking-widest mb-4" style={{ color: '#9CA3AF' }}>
                WHERE THE CONVERSATION IS HAPPENING
              </h2>
              <div className="h-4 w-full overflow-hidden rounded-full flex" style={{ backgroundColor: '#F0F0F0' }}>
                {Object.entries(platformBreakdown).map(([platform, pct], i) => {
                  const colors = ['#111111', '#555555', '#BBBBBB']
                  return (
                    <motion.div
                      key={platform}
                      className="h-full"
                      style={{
                        backgroundColor: colors[i % colors.length],
                        borderRight: i < Object.keys(platformBreakdown).length - 1 ? '2px solid #FAFAFA' : undefined,
                      }}
                      initial={{ width: 0 }}
                      animate={{ width: `${pct}%` }}
                      transition={{ duration: 0.8, ease: 'easeOut', delay: i * 0.1 }}
                    />
                  )
                })}
              </div>
              <div className="flex items-center gap-4 mt-3">
                {Object.entries(platformBreakdown).map(([platform, pct], i) => {
                  const colors = ['#111111', '#555555', '#BBBBBB']
                  const labels: Record<string, string> = { x: 'X', reddit: 'Reddit', news: 'News', youtube: 'News' }
                  return (
                    <div key={platform} className="flex items-center gap-1.5">
                      <div className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: colors[i % colors.length] }} />
                      <span className="text-[12px] font-medium" style={{ color: '#374151' }}>
                        {labels[platform] ?? platform} {pct}%
                      </span>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Sources */}
            {sources.length > 0 && (
              <div className="rounded-xl bg-white p-6" style={{ border: '1px solid #F0F0F0' }}>
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-[13px] font-medium" style={{ color: '#6B7280' }}>Sources ({sources.length})</h2>
                  {sources.length > 1 && (
                    <div className="flex items-center gap-3 text-[11px]" style={{ color: '#9CA3AF' }}>
                      {(() => {
                        const stanceCounts: Record<string, number> = {}
                        for (const s of sources) {
                          const key = s.stance === 'Neutral' ? 'Neutral' : s.stance
                          stanceCounts[key] = (stanceCounts[key] ?? 0) + 1
                        }
                        return Object.entries(stanceCounts).slice(0, 4).map(([stance, count]) => (
                          <span key={stance} className="font-medium">{count} {stance}</span>
                        ))
                      })()}
                    </div>
                  )}
                </div>
                <div className="space-y-0">
                  {sources.map((src, idx) => {
                    const cred = CREDIBILITY_COLORS[src.credibility]
                    const stanceLabel = src.stance && src.stance !== 'Neutral' ? src.stance : null
                    const headlineEl = src.url
                      ? <a href={src.url} target="_blank" rel="noopener noreferrer" className="text-[13px] font-medium hover:underline" style={{ color: '#0a0a0a' }}>{src.headline}</a>
                      : <p className="text-[13px] font-medium" style={{ color: '#0a0a0a' }}>{src.headline}</p>
                    return (
                      <div key={`${src.headline}-${idx}`} className="flex items-start gap-3 py-3" style={{ borderBottom: '1px solid #F8F8F8' }}>
                        <img src={src.favicon} alt="" className="h-6 w-6 rounded-full mt-0.5 shrink-0" />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            {headlineEl}
                            <div className="flex items-center gap-1.5 shrink-0">
                              {stanceLabel && (
                                <span
                                  className="rounded-full px-2 py-0.5 text-[10px] font-semibold tracking-wide"
                                  style={{ backgroundColor: '#F3F4F6', color: '#374151' }}
                                >
                                  {stanceLabel}
                                </span>
                              )}
                              <span
                                className="rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide"
                                style={{ backgroundColor: cred.bg, color: cred.text }}
                              >
                                {src.credibility}
                              </span>
                            </div>
                          </div>
                          <p className="text-[11px] mt-0.5" style={{ color: '#9CA3AF' }}>{src.name} · {src.timeAgo}</p>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

            {/* Key Voices */}
            {voices.length > 0 && (
              <div className="rounded-xl bg-white p-6" style={{ border: '1px solid #F0F0F0' }}>
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-[13px] font-medium" style={{ color: '#6B7280' }}>
                    {hasRealTweets ? `Voices from 𝕏 (${voices.length})` : 'Key Voices'}
                  </h2>
                  {hasRealTweets && (
                    <div className="flex items-center gap-3 text-[11px]" style={{ color: '#9CA3AF' }}>
                      <span className="font-medium">{forVoices.length} For</span>
                      <span className="font-medium">{againstVoices.length} Against</span>
                    </div>
                  )}
                </div>

                {hasRealTweets ? (
                  <div className="space-y-0">
                    {voices.map((v, idx) => (
                      <div key={`${v.handle}-${idx}`} className="py-3" style={{ borderBottom: idx < voices.length - 1 ? '1px solid #F5F5F5' : 'none' }}>
                        <div className="flex gap-3">
                          <img src={v.avatar} alt="" className="h-10 w-10 rounded-full shrink-0" />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-1.5 min-w-0">
                                <span className="text-[13px] font-semibold truncate" style={{ color: '#0a0a0a' }}>{v.name}</span>
                                <span className="text-[12px] shrink-0" style={{ color: '#9CA3AF' }}>{v.handle}</span>
                                <span className="text-[12px] shrink-0" style={{ color: '#9CA3AF' }}>𝕏</span>
                              </div>
                              <span
                                className="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide"
                                style={{
                                  backgroundColor: v.side === 'for' ? '#111111' : '#F3F4F6',
                                  color: v.side === 'for' ? '#FFFFFF' : '#374151',
                                }}
                              >
                                {v.side}
                              </span>
                            </div>
                            {v.url ? (
                              <a href={v.url} target="_blank" rel="noopener noreferrer" className="text-[14px] leading-relaxed mt-1.5 block hover:bg-gray-50 rounded -mx-1 px-1 transition-colors" style={{ color: '#1F2937' }}>{v.quote}</a>
                            ) : (
                              <p className="text-[14px] leading-relaxed mt-1.5" style={{ color: '#1F2937' }}>{v.quote}</p>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wider mb-3" style={{ color: '#111111' }}>For</p>
                      <div className="space-y-4">
                        {forVoices.map((v) => (
                          <div key={v.handle} className="flex gap-3">
                            <img src={v.avatar} alt="" className="h-8 w-8 rounded-full shrink-0" />
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="text-[13px] font-medium" style={{ color: '#0a0a0a' }}>{v.name}</span>
                                <span className="text-[11px]" style={{ color: '#9CA3AF' }}>{v.handle}</span>
                                {v.platform === 'x' && <span className="text-[11px]" style={{ color: '#9CA3AF' }}>𝕏</span>}
                                {v.platform === 'reddit' && <span className="text-[11px]" style={{ color: '#FF4500' }}>●</span>}
                              </div>
                              <p className="text-[13px] leading-relaxed mt-1" style={{ color: '#374151' }}>&ldquo;{v.quote}&rdquo;</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wider mb-3" style={{ color: '#555555' }}>Against</p>
                      <div className="space-y-4">
                        {againstVoices.map((v) => (
                          <div key={v.handle} className="flex gap-3">
                            <img src={v.avatar} alt="" className="h-8 w-8 rounded-full shrink-0" />
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="text-[13px] font-medium" style={{ color: '#0a0a0a' }}>{v.name}</span>
                                <span className="text-[11px]" style={{ color: '#9CA3AF' }}>{v.handle}</span>
                                {v.platform === 'x' && <span className="text-[11px]" style={{ color: '#9CA3AF' }}>𝕏</span>}
                                {v.platform === 'reddit' && <span className="text-[11px]" style={{ color: '#FF4500' }}>●</span>}
                              </div>
                              <p className="text-[13px] leading-relaxed mt-1" style={{ color: '#374151' }}>&ldquo;{v.quote}&rdquo;</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Community Summary */}
            <div className="rounded-xl bg-white p-6" style={{ borderLeft: '4px solid #000000' }}>
              <h2 className="text-[13px] font-semibold uppercase tracking-wider mb-3" style={{ color: '#6B7280' }}>Community Summary</h2>
              <p style={{ fontSize: 16, lineHeight: 1.7, color: '#1F2937' }}>
                {poll.community_summary}
              </p>
            </div>

            {/* Related Polls */}
            {relatedPolls.length > 0 && (
              <div>
                <h2 className="text-[13px] font-medium mb-4" style={{ color: '#6B7280' }}>Related Polls</h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {relatedPolls.map((rp) => {
                    const rOpts = relatedOptions[rp.id] ?? []
                    const rTotal = rOpts.reduce((s, o) => s + o.post_count, 0)
                    return (
                      <Link key={rp.id} href={`/poll/${rp.id}`}>
                        <div className="overflow-hidden rounded-xl bg-white" style={{ border: '1px solid #F0F0F0' }}>
                          <div className="relative h-24 overflow-hidden">
                            <img src={getPollThumbnail(rp.id, rp.category, rp.image_url)} alt="" className="h-full w-full object-cover" />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
                            <span className="absolute bottom-2 left-2 rounded-full bg-white/20 backdrop-blur-sm px-2 py-0.5 text-[10px] font-medium text-white">
                              {rp.category}
                            </span>
                          </div>
                          <div className="p-3">
                            <h4 className="text-[13px] font-medium leading-snug line-clamp-2" style={{ color: '#0a0a0a' }}>{rp.topic}</h4>
                            <p className="text-[11px] mt-1.5 tabular-nums" style={{ color: '#9CA3AF' }}>{formatNumber(rTotal)} votes</p>
                          </div>
                        </div>
                      </Link>
                    )
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Right sticky panel */}
          <aside className="hidden md:block w-[340px] shrink-0">
            <div className="sticky top-20 space-y-4">
              {/* Vote Panel */}
              <div className="rounded-xl bg-white p-5" style={{ border: '1px solid #F0F0F0' }}>
                <h3 className="text-[13px] font-medium mb-4" style={{ color: '#6B7280' }}>Cast Your Vote</h3>
                <div className="space-y-2.5">
                  {options.map((opt, i) => (
                    <button
                      key={opt.name}
                      onClick={() => setSelectedOption(opt.name)}
                      className="w-full rounded-lg px-4 py-3 text-left text-[14px] font-medium transition-all"
                      style={{
                        border: selectedOption === opt.name
                          ? `2px solid ${OPTION_COLORS[i % OPTION_COLORS.length]}`
                          : '1px solid #F0F0F0',
                        backgroundColor: selectedOption === opt.name ? '#F5F5F5' : '#FFFFFF',
                        color: '#0a0a0a',
                      }}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: OPTION_COLORS[i % OPTION_COLORS.length] }} />
                          {opt.name}
                        </div>
                        <span className="tabular-nums font-semibold">{opt.percentage}%</span>
                      </div>
                    </button>
                  ))}
                </div>
                {selectedOption && (
                  <button
                    className="mt-4 w-full rounded-lg py-3 text-[14px] font-semibold text-white transition-colors hover:opacity-90"
                    style={{ backgroundColor: '#000000' }}
                  >
                    Submit Vote
                  </button>
                )}
              </div>

              {/* Mini Sparkline */}
              {sparkData.length > 0 && (
                <div className="rounded-xl bg-white p-5" style={{ border: '1px solid #F0F0F0' }}>
                  <h3 className="text-[13px] font-medium mb-2" style={{ color: '#6B7280' }}>
                    {leading?.name} — Last 6 Hours
                  </h3>
                  <ResponsiveContainer width="100%" height={80}>
                    <AreaChart data={sparkData}>
                      <defs>
                        <linearGradient id="sparkGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#111111" stopOpacity={0.15} />
                          <stop offset="100%" stopColor="#111111" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <Area type="monotone" dataKey="v" stroke="#111111" strokeWidth={2} fill="url(#sparkGrad)" dot={false} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}

              {/* Actions */}
              <div className="rounded-xl bg-white p-5 space-y-3" style={{ border: '1px solid #F0F0F0' }}>
                <button
                  className="w-full rounded-lg py-2.5 text-[13px] font-medium transition-colors hover:bg-[#F5F5F5]"
                  style={{ border: '1px solid #F0F0F0', color: '#0a0a0a' }}
                >
                  Share Poll
                </button>
                <button
                  className="w-full rounded-lg py-2.5 text-[13px] font-semibold text-white hover:opacity-90 transition-opacity"
                  style={{ backgroundColor: '#000000' }}
                >
                  View Full Data
                </button>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  )
}
