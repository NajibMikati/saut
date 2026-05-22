'use client'

import { useMemo, useCallback } from 'react'
import { Group } from '@visx/group'
import { scaleBand, scaleLinear } from '@visx/scale'
import { AxisBottom, AxisLeft } from '@visx/axis'
import { GridRows, GridColumns } from '@visx/grid'
import { useTooltip, TooltipWithBounds } from '@visx/tooltip'
import { localPoint } from '@visx/event'
import { ParentSize } from '@visx/responsive'
import { CHART_COLORS } from './PollChart'
import type { PollTrend, PollOption } from '@/types'
import { FaXTwitter } from 'react-icons/fa6'
import { FaRedditAlien, FaYoutube, FaTelegram } from 'react-icons/fa'
import { SiBluesky } from 'react-icons/si'
import { Heart } from 'lucide-react'
import { isRTL } from '@/lib/utils'

const PLAT_META: Record<string, { icon: React.ComponentType<{ className?: string }>; color: string; label: string }> = {
  x: { icon: FaXTwitter, color: '', label: 'X / Twitter' },
  reddit: { icon: FaRedditAlien, color: '#FF4500', label: 'Reddit' },
  youtube: { icon: FaYoutube, color: '#FF0000', label: 'YouTube' },
  telegram: { icon: FaTelegram, color: '#229ED9', label: 'Telegram' },
  bluesky: { icon: SiBluesky, color: '#0085FF', label: 'Bluesky' },
}

const STANCE_STYLE: Record<string, string> = {
  Supportive: 'bg-green-50 text-green-700 dark:bg-green-900/30 dark:text-green-400',
  Critical: 'bg-red-50 text-red-700 dark:bg-red-900/30 dark:text-red-400',
  Divided: 'bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
  Neutral: 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400',
}

interface Voice {
  name: string; handle: string; avatar: string; quote: string
  platform: string; side: 'for' | 'against'; stance?: string
  url?: string; engagement?: number; postedAt?: string
}

interface Props {
  trends: PollTrend[]
  options: PollOption[]
  optionNames: string[]
  voices: Voice[]
  sources: { name: string }[]
  platCounts: Record<string, number>
}

function fmtEng(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`
  return `${n}`
}

function computeChange(trends: PollTrend[], optionName: string, msAgo: number): number | null {
  const sorted = trends
    .filter(t => t.option_name === optionName)
    .sort((a, b) => new Date(b.snapshot_at).getTime() - new Date(a.snapshot_at).getTime())
  if (sorted.length === 0) return null
  const latest = sorted[0]!
  const cutoff = new Date(latest.snapshot_at).getTime() - msAgo
  const past = sorted.find(t => new Date(t.snapshot_at).getTime() <= cutoff)
  if (!past) return null
  return latest.percentage - past.percentage
}

/* Horizontal bar chart for sentiment distribution */
function SentimentBars({ options, width, height }: {
  options: { name: string; percentage: number; color: string }[]
  width: number; height: number
}) {
  const { showTooltip, hideTooltip, tooltipData, tooltipLeft, tooltipTop, tooltipOpen } =
    useTooltip<{ name: string; percentage: number }>()

  const margin = { top: 4, right: 48, bottom: 4, left: 8 }
  const iw = width - margin.left - margin.right
  const ih = height - margin.top - margin.bottom

  const yScale = useMemo(() => scaleBand({
    domain: options.map(o => o.name), range: [0, ih], padding: 0.35,
  }), [options, ih])

  const xScale = useMemo(() => scaleLinear({
    domain: [0, 100], range: [0, iw],
  }), [iw])

  if (iw <= 0 || ih <= 0) return null

  return (
    <div className="relative" style={{ outline: 'none', userSelect: 'none' }}>
      <svg width={width} height={height}>
        <Group top={margin.top} left={margin.left}>
          <GridColumns scale={xScale} height={ih} stroke="var(--saut-border, rgba(0,0,0,0.06))" strokeDasharray="1,4" numTicks={4} />
          {options.map(opt => {
            const barY = yScale(opt.name) ?? 0
            const barH = yScale.bandwidth()
            const barW = xScale(opt.percentage)
            return (
              <Group key={opt.name}>
                <rect x={0} y={barY} width={iw} height={barH} rx={4} fill="var(--saut-border, rgba(0,0,0,0.04))" />
                <rect
                  x={0} y={barY} width={barW} height={barH} rx={4}
                  fill={opt.color} opacity={0.85}
                  className="transition-[width,opacity] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)]"
                  onMouseMove={(e) => {
                    const pt = localPoint(e)
                    if (pt) showTooltip({ tooltipData: opt, tooltipLeft: pt.x, tooltipTop: pt.y - 12 })
                  }}
                  onMouseLeave={hideTooltip}
                />
                <text
                  x={barW + 6} y={barY + barH / 2}
                  dy="0.35em" fontSize={12} fontWeight={600}
                  fill="var(--saut-text, #000)"
                >
                  {opt.percentage}%
                </text>
              </Group>
            )
          })}
        </Group>
      </svg>
      {tooltipOpen && tooltipData && (
        <TooltipWithBounds left={tooltipLeft} top={tooltipTop} unstyled applyPositionStyle className="pointer-events-none z-10">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-100 dark:border-gray-700 px-3 py-2">
            <p className="text-xs text-gray-500 truncate max-w-[200px]">{tooltipData.name}</p>
            <p className="text-sm font-semibold text-text">{tooltipData.percentage}%</p>
          </div>
        </TooltipWithBounds>
      )}
    </div>
  )
}

/* Voice velocity bar chart */
function VolumeBarChart({ data, width, height }: { data: { date: string; count: number }[]; width: number; height: number }) {
  const { showTooltip, hideTooltip, tooltipData, tooltipLeft, tooltipTop, tooltipOpen } =
    useTooltip<{ date: string; count: number }>()

  const margin = { top: 8, right: 8, bottom: 28, left: 32 }
  const iw = width - margin.left - margin.right
  const ih = height - margin.top - margin.bottom

  const xScale = useMemo(() => scaleBand({ domain: data.map(d => d.date), range: [0, iw], padding: 0.3 }), [data, iw])
  const yScale = useMemo(() => scaleLinear({ domain: [0, Math.max(...data.map(d => d.count), 1)], range: [ih, 0], nice: true }), [data, ih])

  const handleHover = useCallback((event: React.MouseEvent, d: { date: string; count: number }) => {
    const pt = localPoint(event)
    if (!pt) return
    showTooltip({ tooltipData: d, tooltipLeft: pt.x, tooltipTop: pt.y - 12 })
  }, [showTooltip])

  if (iw <= 0 || ih <= 0) return null

  return (
    <div className="relative" style={{ outline: 'none', userSelect: 'none' }}>
      <svg width={width} height={height}>
        <Group top={margin.top} left={margin.left}>
          <GridRows scale={yScale} width={iw} stroke="var(--saut-border, rgba(0,0,0,0.1))" strokeDasharray="1,4" numTicks={4} />
          {data.map(d => (
            <rect
              key={d.date}
              x={xScale(d.date)}
              y={yScale(d.count)}
              width={xScale.bandwidth()}
              height={ih - yScale(d.count)}
              rx={3}
              fill="#94a3b8"
              className="transition-opacity hover:opacity-80"
              onMouseMove={(e) => handleHover(e, d)}
              onMouseLeave={hideTooltip}
            />
          ))}
          <AxisBottom
            scale={xScale} top={ih} stroke="transparent" tickStroke="transparent"
            tickLabelProps={() => ({ fill: 'var(--saut-text-muted, rgba(0,0,0,0.3))', fontSize: 10, textAnchor: 'middle' as const, dy: 4 })}
          />
          <AxisLeft
            scale={yScale} stroke="transparent" tickStroke="transparent" numTicks={4}
            tickLabelProps={() => ({ fill: 'var(--saut-text-muted, rgba(0,0,0,0.3))', fontSize: 10, textAnchor: 'end' as const, dx: -4 })}
            tickFormat={v => String(Math.round(Number(v)))}
          />
        </Group>
      </svg>
      {tooltipOpen && tooltipData && (
        <TooltipWithBounds left={tooltipLeft} top={tooltipTop} unstyled applyPositionStyle className="pointer-events-none z-10">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-100 dark:border-gray-700 px-3 py-2">
            <p className="text-xs text-gray-500">{tooltipData.date}</p>
            <p className="text-sm font-semibold text-text">{tooltipData.count} voices</p>
          </div>
        </TooltipWithBounds>
      )}
    </div>
  )
}

export function PollInsights({ trends, options, optionNames, voices, sources, platCounts }: Props) {
  const totalVoices = voices.length

  const barOptions = useMemo(() =>
    options.map((opt, i) => ({
      name: opt.name,
      percentage: opt.percentage,
      color: CHART_COLORS[i % CHART_COLORS.length]!,
    })),
  [options])

  const momentum = useMemo(() => {
    if (trends.length === 0) return []
    return options.map((opt, i) => ({
      name: opt.name,
      current: opt.percentage,
      d24h: computeChange(trends, opt.name, 86_400_000),
      d7d: computeChange(trends, opt.name, 7 * 86_400_000),
      d30d: computeChange(trends, opt.name, 30 * 86_400_000),
      color: CHART_COLORS[i % CHART_COLORS.length]!,
    }))
  }, [trends, options])

  const volumeData = useMemo(() => {
    const buckets: Record<string, number> = {}
    for (const v of voices) {
      if (v.postedAt) {
        const key = new Date(v.postedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
        buckets[key] = (buckets[key] ?? 0) + 1
      }
    }
    return Object.entries(buckets).map(([date, count]) => ({ date, count })).slice(-14)
  }, [voices])

  const sentimentByPlatform = useMemo(() => {
    const result: Record<string, Record<string, number>> = {}
    for (const v of voices) {
      if (!result[v.platform]) result[v.platform] = {}
      const stance = v.stance ?? 'Neutral'
      result[v.platform]![stance] = (result[v.platform]![stance] ?? 0) + 1
    }
    return result
  }, [voices])

  const topVoices = useMemo(() =>
    [...voices].sort((a, b) => (b.engagement ?? 0) - (a.engagement ?? 0)).slice(0, 5),
  [voices])

  const publications = useMemo(() => [...new Set(sources.map(s => s.name))], [sources])

  const formatChange = (v: number | null) => {
    if (v === null) return <span className="text-text-faint">&mdash;</span>
    const cls = v > 1 ? 'text-saut-supportive' : v < -1 ? 'text-saut-critical' : 'text-text-tertiary'
    const arrow = v > 1 ? '\u25B2' : v < -1 ? '\u25BC' : ''
    return <span className={`${cls} tabular-nums`}>{arrow} {v >= 0 ? '+' : ''}{v.toFixed(1)}</span>
  }

  return (
    <div className="space-y-10">
      {/* Sentiment Distribution — visx horizontal bar chart */}
      {barOptions.length > 0 && (
        <div>
          <h3 className="text-base font-semibold text-text mb-1">Sentiment Distribution</h3>
          <p className="text-sm text-text-tertiary mb-4">Current share of discourse by option</p>
          <div className="mb-2">
            {barOptions.map(opt => (
              <div key={opt.name} className="flex items-center gap-2 mb-1">
                <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: opt.color }} />
                <span className="text-xs text-text-secondary truncate">{opt.name}</span>
              </div>
            ))}
          </div>
          <ParentSize debounceTime={100}>
            {({ width }) => width > 0 ? <SentimentBars options={barOptions} width={width} height={Math.max(barOptions.length * 48, 120)} /> : null}
          </ParentSize>
        </div>
      )}

      {/* Momentum Table (24h / 7d / 30d) */}
      {momentum.length > 0 && (
        <div>
          <h3 className="text-base font-semibold text-text mb-4">Momentum</h3>
          <div className="border border-border rounded-lg overflow-x-auto">
            <table className="w-full text-sm" style={{ minWidth: 420 }}>
              <thead>
                <tr className="border-b border-border-subtle text-text-tertiary text-xs">
                  <th className="text-left px-3 sm:px-4 py-2.5 font-medium">Option</th>
                  <th className="text-right px-2 sm:px-4 py-2.5 font-medium w-14 sm:w-16">Current</th>
                  <th className="text-right px-2 sm:px-4 py-2.5 font-medium w-14 sm:w-20">24h</th>
                  <th className="text-right px-2 sm:px-4 py-2.5 font-medium w-14 sm:w-20">7d</th>
                  <th className="text-right px-2 sm:px-4 py-2.5 font-medium w-14 sm:w-20">30d</th>
                </tr>
              </thead>
              <tbody>
                {momentum.map((m, i) => (
                  <tr key={m.name} className={i > 0 ? 'border-t border-border-subtle' : ''}>
                    <td className="px-3 sm:px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: m.color }} />
                        <span className="text-text truncate max-w-[120px] sm:max-w-[200px]">{m.name}</span>
                      </div>
                    </td>
                    <td className="px-2 sm:px-4 py-3 text-right font-semibold text-text tabular-nums">{m.current}%</td>
                    <td className="px-2 sm:px-4 py-3 text-right text-sm">{formatChange(m.d24h)}</td>
                    <td className="px-2 sm:px-4 py-3 text-right text-sm">{formatChange(m.d7d)}</td>
                    <td className="px-2 sm:px-4 py-3 text-right text-sm">{formatChange(m.d30d)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Voice Velocity */}
      {volumeData.length > 2 && (
        <div>
          <h3 className="text-base font-semibold text-text mb-4">Voice Activity</h3>
          <ParentSize debounceTime={100}>
            {({ width }) => width > 0 ? <VolumeBarChart data={volumeData} width={width} height={200} /> : null}
          </ParentSize>
        </div>
      )}

      {/* Platform Breakdown */}
      {Object.keys(platCounts).length > 0 && (
        <div>
          <h3 className="text-base font-semibold text-text mb-4">Platform Breakdown</h3>
          <div className="border border-border rounded-lg overflow-hidden">
            {Object.entries(platCounts).sort((a, b) => b[1] - a[1]).map(([p, count], i) => {
              const meta = PLAT_META[p]
              const Icon = meta?.icon
              const pct = totalVoices > 0 ? Math.round((count / totalVoices) * 100) : 0
              return (
                <div key={p} className={`flex items-center gap-3 px-4 py-3 ${i > 0 ? 'border-t border-border-subtle' : ''}`}>
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    {Icon ? <span style={meta?.color ? { color: meta.color } : undefined}><Icon className="w-4 h-4" /></span> : <span className="text-sm">{p}</span>}
                    <span className="text-sm text-text">{meta?.label ?? p}</span>
                  </div>
                  <span className="text-sm text-text-secondary shrink-0">{count}</span>
                  <div className="w-16 sm:w-24 h-2 rounded-full bg-bg-tertiary overflow-hidden shrink-0">
                    <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: meta?.color || '#94a3b8' }} />
                  </div>
                  <span className="text-sm font-semibold text-text tabular-nums w-10 text-right shrink-0">{pct}%</span>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Sentiment by Platform */}
      {Object.keys(sentimentByPlatform).length > 0 && (
        <div>
          <h3 className="text-base font-semibold text-text mb-4">Sentiment by Platform</h3>
          <div className="border border-border rounded-lg overflow-x-auto">
            <table className="w-full text-sm" style={{ minWidth: 400 }}>
              <thead>
                <tr className="border-b border-border-subtle text-text-tertiary text-xs">
                  <th className="text-left px-3 sm:px-4 py-2.5 font-medium">Platform</th>
                  {['Supportive', 'Critical', 'Neutral', 'Divided'].map(s => (
                    <th key={s} className="text-right px-2 sm:px-3 py-2.5 font-medium">{s}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {Object.entries(sentimentByPlatform).sort((a, b) => {
                  const totalA = Object.values(a[1]).reduce((s, v) => s + v, 0)
                  const totalB = Object.values(b[1]).reduce((s, v) => s + v, 0)
                  return totalB - totalA
                }).map(([plat, stances], i) => {
                  const meta = PLAT_META[plat]
                  const Icon = meta?.icon
                  const total = Object.values(stances).reduce((s, v) => s + v, 0)
                  return (
                    <tr key={plat} className={i > 0 ? 'border-t border-border-subtle' : ''}>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          {Icon && <span style={meta?.color ? { color: meta.color } : undefined}><Icon className="w-3.5 h-3.5" /></span>}
                          <span className="text-text">{meta?.label ?? plat}</span>
                        </div>
                      </td>
                      {['Supportive', 'Critical', 'Neutral', 'Divided'].map(s => {
                        const c = stances[s] ?? 0
                        const p = total > 0 ? Math.round((c / total) * 100) : 0
                        return (
                          <td key={s} className="px-3 py-3 text-right tabular-nums">
                            {c > 0 ? <span className="text-text">{c} <span className="text-text-tertiary">({p}%)</span></span> : <span className="text-text-faint">0</span>}
                          </td>
                        )
                      })}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Top Voices */}
      {topVoices.length > 0 && (
        <div>
          <h3 className="text-base font-semibold text-text mb-4">Top Voices</h3>
          <div className="space-y-2">
            {topVoices.map((v, idx) => {
              const meta = PLAT_META[v.platform]
              const Icon = meta?.icon
              return (
                <div key={`${v.handle}-${idx}`} className="flex items-start gap-3 rounded-lg border border-border-subtle p-3 hover:border-text-faint transition-colors">
                  <div className="shrink-0 mt-0.5">
                    {Icon && <span style={meta?.color ? { color: meta.color } : undefined}><Icon className="w-4 h-4" /></span>}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 mb-0.5">
                      {v.url ? (
                        <a href={v.url} target="_blank" rel="noopener noreferrer" className="text-sm text-blue-600 dark:text-blue-400 hover:underline truncate">{v.handle || v.name}</a>
                      ) : (
                        <span className="text-sm text-text-secondary truncate">{v.handle || v.name}</span>
                      )}
                      {v.stance && <span className={`text-xs px-1.5 py-0.5 rounded-full ${STANCE_STYLE[v.stance] ?? STANCE_STYLE.Neutral}`}>{v.stance}</span>}
                    </div>
                    <p className="text-sm text-text line-clamp-2" dir={isRTL(v.quote) ? 'rtl' : 'ltr'}>{v.quote}</p>
                    {v.engagement != null && v.engagement > 0 && (
                      <span className="flex items-center gap-1 text-xs text-text-tertiary mt-1 tabular-nums"><Heart className="w-3 h-3" />{fmtEng(v.engagement)}</span>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Source Coverage */}
      {sources.length > 0 && (
        <div>
          <h3 className="text-base font-semibold text-text mb-2">Source Coverage</h3>
          <p className="text-sm text-text-secondary">{sources.length} sources from {publications.length} publication{publications.length !== 1 ? 's' : ''}</p>
        </div>
      )}
    </div>
  )
}
