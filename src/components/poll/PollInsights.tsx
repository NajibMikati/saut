'use client'

/**
 * Poll Insights — the analysis tab.
 *
 * Designed as an intelligence brief: dense, colorful, with the answer
 * up top and the supporting data progressively below. Layout reads
 * top-to-bottom as a story:
 *
 *   1. Hero takeaway       — leading option, point lead, 24h delta, sparkline
 *   2. Snapshot stats      — total voices, engagement, reach, platforms, sources
 *   3. The Divide          — strongest voice for vs against, side-by-side
 *   4. Sentiment Distribution — colored horizontal bars per option
 *   5. Momentum table      — 24h / 7d / 30d deltas with sparklines per row
 *   6. Where it's loud     — voice activity over time + platform mix
 *   7. Sentiment by Platform — colored cross-tab (X is supportive, Reddit divided, etc)
 *   8. Top voices          — engagement-ranked feed
 *   9. Source coverage     — publication chips
 *
 * Every numerical surface uses tabular-nums so columns line up. Color
 * palette comes from CHART_COLORS (poll options) + STANCE colors
 * (Supportive/Critical/Neutral/Divided) + the platform brand colors.
 */

import { useMemo, useCallback } from 'react'
import { Group } from '@visx/group'
import { scaleBand, scaleLinear, scaleTime } from '@visx/scale'
import { AxisBottom, AxisLeft } from '@visx/axis'
import { GridRows, GridColumns } from '@visx/grid'
import { useTooltip, TooltipWithBounds } from '@visx/tooltip'
import { localPoint } from '@visx/event'
import { ParentSize } from '@visx/responsive'
import { line as d3Line, curveMonotoneX } from 'd3-shape'
import { CHART_COLORS } from './PollChart'
import type { PollTrend, PollOption } from '@/types'
import { FaXTwitter } from 'react-icons/fa6'
import { FaRedditAlien, FaYoutube } from 'react-icons/fa'
import { SiBluesky } from 'react-icons/si'
import { Heart, TrendingUp, TrendingDown, Minus, Users, Eye, Globe, Newspaper, Layers } from 'lucide-react'
import { isRTL } from '@/lib/utils'

const PLAT_META: Record<string, { icon: React.ComponentType<{ className?: string }>; color: string; label: string }> = {
  x:        { icon: FaXTwitter,    color: '#000000', label: 'X / Twitter' },
  reddit:   { icon: FaRedditAlien, color: '#FF4500', label: 'Reddit' },
  youtube:  { icon: FaYoutube,     color: '#FF0000', label: 'YouTube' },
  bluesky:  { icon: SiBluesky,     color: '#0085FF', label: 'Bluesky' },
}

/* Stance pill style. Each stance gets a colored pill + a colored cell
 * background variant for the sentiment-by-platform table. */
const STANCE_STYLE: Record<string, string> = {
  Supportive: 'bg-green-50 text-green-700 dark:bg-green-900/30 dark:text-green-400',
  Critical:   'bg-red-50 text-red-700 dark:bg-red-900/30 dark:text-red-400',
  Divided:    'bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
  Neutral:    'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400',
}

const STANCE_TINT: Record<string, string> = {
  Supportive: 'bg-green-50/60 dark:bg-green-900/15',
  Critical:   'bg-red-50/60 dark:bg-red-900/15',
  Divided:    'bg-amber-50/60 dark:bg-amber-900/15',
  Neutral:    'bg-gray-50/60 dark:bg-gray-900/30',
}

const STANCE_BAR: Record<string, string> = {
  Supportive: 'bg-green-500',
  Critical:   'bg-red-500',
  Divided:    'bg-amber-500',
  Neutral:    'bg-gray-400',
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

/* Tiny sparkline used inside the hero AND inside the momentum table. */
function MiniSparkline({
  trends, optionName, color, width, height,
}: { trends: PollTrend[]; optionName: string; color: string; width: number; height: number }) {
  const points = useMemo(() => {
    return trends
      .filter(t => t.option_name === optionName)
      .map(t => ({ date: new Date(t.snapshot_at), value: t.percentage }))
      .sort((a, b) => +a.date - +b.date)
  }, [trends, optionName])

  if (points.length < 2) return null

  const pad = 2
  const xScale = scaleTime({
    domain: [points[0]!.date, points[points.length - 1]!.date],
    range: [pad, width - pad],
  })
  const yMin = Math.min(...points.map(p => p.value))
  const yMax = Math.max(...points.map(p => p.value))
  const yPad = Math.max(2, (yMax - yMin) * 0.15)
  const yScale = scaleLinear({
    domain: [Math.max(0, yMin - yPad), Math.min(100, yMax + yPad)],
    range: [height - pad, pad],
  })

  const generator = d3Line<{ date: Date; value: number }>()
    .x(p => xScale(p.date))
    .y(p => yScale(p.value))
    .curve(curveMonotoneX)
  const d = generator(points) ?? ''

  /* Soft area fill + crisp line. Area gives the sparkline visual
   * weight without overwhelming the surrounding text — like a
   * Bloomberg ticker. */
  const areaPoints = points.map(p => `${xScale(p.date)},${yScale(p.value)}`).join(' ')
  const areaPath = `M ${pad},${height - pad} L ${areaPoints.split(' ').map(p => p).join(' L ')} L ${width - pad},${height - pad} Z`

  return (
    <svg width={width} height={height} className="overflow-visible block">
      <path d={areaPath} fill={color} opacity={0.12} />
      <path d={d} fill="none" stroke={color} strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" />
      <circle
        cx={xScale(points[points.length - 1]!.date)}
        cy={yScale(points[points.length - 1]!.value)}
        r={2.75}
        fill={color}
      />
    </svg>
  )
}

/* Volume-of-voices bar chart. Slate fill keeps it neutral so the
 * eye goes to the sentiment-coloured charts instead. */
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
              fill="#3b82f6"
              opacity={0.85}
              className="transition-opacity hover:opacity-100"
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

/* Colored horizontal bars showing share of discourse per option. The
 * color matches the line color used in the Overview chart so the eye
 * can connect "this is the option that's leading" between tabs. */
function SentimentBars({ options, width, height }: {
  options: { name: string; percentage: number; color: string }[]
  width: number; height: number
}) {
  const { showTooltip, hideTooltip, tooltipData, tooltipLeft, tooltipTop, tooltipOpen } =
    useTooltip<{ name: string; percentage: number; color: string }>()

  const margin = { top: 4, right: 56, bottom: 4, left: 8 }
  const iw = width - margin.left - margin.right
  const ih = height - margin.top - margin.bottom

  const yScale = useMemo(() => scaleBand({
    domain: options.map(o => o.name), range: [0, ih], padding: 0.32,
  }), [options, ih])

  const xScale = useMemo(() => scaleLinear({
    domain: [0, 100], range: [0, iw],
  }), [iw])

  if (iw <= 0 || ih <= 0) return null

  return (
    <div className="relative" style={{ outline: 'none', userSelect: 'none' }}>
      <svg width={width} height={height}>
        <Group top={margin.top} left={margin.left}>
          <GridColumns scale={xScale} height={ih} stroke="var(--saut-border, rgba(0,0,0,0.06))" strokeDasharray="1,4" numTicks={5} />
          {options.map(opt => {
            const barY = yScale(opt.name) ?? 0
            const barH = yScale.bandwidth()
            const barW = xScale(opt.percentage)
            return (
              <Group key={opt.name}>
                <rect x={0} y={barY} width={iw} height={barH} rx={5} fill="var(--saut-border, rgba(0,0,0,0.04))" />
                <rect
                  x={0} y={barY} width={barW} height={barH} rx={5}
                  fill={opt.color}
                  className="transition-[width] duration-500 ease-[cubic-bezier(0.23,1,0.32,1)]"
                  onMouseMove={(e) => {
                    const pt = localPoint(e)
                    if (pt) showTooltip({ tooltipData: opt, tooltipLeft: pt.x, tooltipTop: pt.y - 12 })
                  }}
                  onMouseLeave={hideTooltip}
                />
                <text
                  x={barW + 8} y={barY + barH / 2}
                  dy="0.35em" fontSize={13} fontWeight={700}
                  fill="var(--saut-text, #000)"
                  style={{ fontVariantNumeric: 'tabular-nums' }}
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
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: tooltipData.color }} />
              <span className="text-xs text-gray-500 truncate max-w-[200px]">{tooltipData.name}</span>
            </div>
            <p className="text-sm font-semibold text-text mt-0.5">{tooltipData.percentage}%</p>
          </div>
        </TooltipWithBounds>
      )}
    </div>
  )
}

function PlatformBadge({ platform }: { platform: string }) {
  const meta = PLAT_META[platform]
  const Icon = meta?.icon
  if (!meta || !Icon) {
    return <span className="text-[11px] text-text-tertiary uppercase tracking-wider">{platform}</span>
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider" style={{ color: meta.color }}>
      <Icon className="w-3 h-3" />
      <span className="text-text-secondary">{meta.label}</span>
    </span>
  )
}

function DivideCard({
  side, optionName, percentage, color, voice,
}: {
  side: 'leading' | 'opposing'
  optionName: string
  percentage: number
  color: string
  voice: Voice | null
}) {
  /* Side-tinted backgrounds — leading gets a soft tint of the option
   * color, opposing gets a neutral surface. The contrast cues the
   * reader before they read a single word. */
  const tint = side === 'leading'
    ? { backgroundColor: `${color}10`, borderColor: `${color}40` }
    : undefined
  return (
    <div
      className="rounded-xl border border-border bg-bg-secondary/40 p-4 sm:p-5 flex flex-col"
      style={tint}
    >
      <div className="flex items-center justify-between mb-3">
        <span className="text-[10px] font-semibold uppercase tracking-[0.1em]" style={{ color: side === 'leading' ? color : 'var(--saut-text-tertiary)' }}>
          {side === 'leading' ? '▲ Leading' : 'Opposing'}
        </span>
        <span className="inline-flex items-center gap-1.5 text-[12px] font-bold tabular-nums" style={{ color }}>
          <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: color }} />
          {percentage}%
        </span>
      </div>
      <p className="text-sm font-semibold text-text mb-3 leading-snug">&ldquo;{optionName}&rdquo;</p>

      {voice ? (
        <div className="flex flex-col gap-3 flex-1">
          <PlatformBadge platform={voice.platform} />
          <p
            className="text-[14px] leading-[1.55] text-text-secondary line-clamp-4"
            dir={isRTL(voice.quote) ? 'rtl' : 'ltr'}
          >
            &ldquo;{voice.quote}&rdquo;
          </p>
          <div className="flex items-center justify-between mt-auto pt-2 border-t border-border-subtle">
            {voice.url ? (
              <a
                href={voice.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-text hover:text-text-secondary transition-colors truncate max-w-[140px]"
              >
                {voice.handle || voice.name}
              </a>
            ) : (
              <span className="text-xs text-text truncate max-w-[140px]">{voice.handle || voice.name}</span>
            )}
            {voice.engagement != null && voice.engagement > 0 && (
              <span className="flex items-center gap-1 text-xs text-text-tertiary tabular-nums">
                <Heart className="w-3 h-3" />
                {fmtEng(voice.engagement)}
              </span>
            )}
          </div>
        </div>
      ) : (
        <p className="text-xs text-text-tertiary italic">No voices captured on this side yet.</p>
      )}
    </div>
  )
}

/* Single stat tile for the snapshot row. Colored icon + tabular number. */
function StatTile({ label, value, icon: Icon, color }: { label: string; value: string; icon: React.ComponentType<{ className?: string }>; color: string }) {
  return (
    <div className="rounded-lg border border-border bg-bg-secondary/40 p-3 sm:p-4 flex items-center gap-3">
      <div
        className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0"
        style={{ backgroundColor: `${color}15`, color }}
      >
        <Icon className="w-4 h-4" />
      </div>
      <div className="min-w-0">
        <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-text-tertiary mb-0.5">{label}</p>
        <p className="text-base sm:text-lg font-bold text-text tabular-nums leading-none">{value}</p>
      </div>
    </div>
  )
}

export function PollInsights({ trends, options, optionNames, voices, sources, platCounts }: Props) {
  const totalVoices = voices.length

  const sortedOptions = useMemo(
    () => [...options].sort((a, b) => b.percentage - a.percentage),
    [options],
  )
  const leading = sortedOptions[0]
  const opposing = sortedOptions[1]
  const leadGap = leading && opposing ? leading.percentage - opposing.percentage : null

  /* Color map — uses CHART_COLORS in the original option order so the
   * "leading" card stays e.g. green even if the leading option happens
   * to be the second one in the original poll definition. */
  const optionColorByName = useMemo(() => {
    const m = new Map<string, string>()
    options.forEach((o, i) => {
      m.set(o.name, CHART_COLORS[i % CHART_COLORS.length]!)
    })
    return m
  }, [options])

  const leadingDelta24h = useMemo(() => {
    if (!leading) return null
    return computeChange(trends, leading.name, 86_400_000)
  }, [trends, leading])

  /* Strongest-voice picker per side. Engagement-ranked, falls back to
   * recency when no voice on the side has populated engagement. */
  const topByside = useMemo(() => {
    const byside: Record<'for' | 'against', Voice[]> = { for: [], against: [] }
    for (const v of voices) byside[v.side].push(v)
    const pick = (arr: Voice[]): Voice | null => {
      if (arr.length === 0) return null
      const withEng = arr.filter(v => (v.engagement ?? 0) > 0)
      if (withEng.length > 0) {
        return [...withEng].sort((a, b) => (b.engagement ?? 0) - (a.engagement ?? 0))[0]!
      }
      return [...arr].sort((a, b) => {
        const ta = a.postedAt ? new Date(a.postedAt).getTime() : 0
        const tb = b.postedAt ? new Date(b.postedAt).getTime() : 0
        return tb - ta
      })[0]!
    }
    return { for: pick(byside.for), against: pick(byside.against) }
  }, [voices])

  const leadingVoice = topByside.for
  const opposingVoice = topByside.against

  /* Aggregate engagement + reach proxies for the stat tiles. */
  const totalEngagement = useMemo(
    () => voices.reduce((sum, v) => sum + (v.engagement ?? 0), 0),
    [voices],
  )
  const voicesLast24h = useMemo(() => {
    const cutoff = Date.now() - 86_400_000
    return voices.filter(v => v.postedAt && new Date(v.postedAt).getTime() >= cutoff).length
  }, [voices])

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
    return <span className={`${cls} tabular-nums font-semibold`}>{arrow} {v >= 0 ? '+' : ''}{v.toFixed(1)}</span>
  }

  const deltaMeta = (() => {
    if (leadingDelta24h == null) return null
    if (leadingDelta24h > 1) return { Icon: TrendingUp, cls: 'text-saut-supportive', label: 'rising' }
    if (leadingDelta24h < -1) return { Icon: TrendingDown, cls: 'text-saut-critical', label: 'falling' }
    return { Icon: Minus, cls: 'text-text-tertiary', label: 'stable' }
  })()

  const leadingColor = leading ? optionColorByName.get(leading.name) ?? CHART_COLORS[0]! : CHART_COLORS[0]!
  const opposingColor = opposing ? optionColorByName.get(opposing.name) ?? CHART_COLORS[1]! : CHART_COLORS[1]!

  return (
    <div className="space-y-10">
      {/* ── HERO TAKEAWAY ───────────────────────────────────────── */}
      {leading && (
        <section
          className="rounded-xl border p-5 sm:p-6"
          style={{ backgroundColor: `${leadingColor}08`, borderColor: `${leadingColor}30` }}
        >
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
            <div className="min-w-0">
              <p
                className="text-[10px] font-semibold uppercase tracking-[0.1em] mb-2 inline-flex items-center gap-1.5"
                style={{ color: leadingColor }}
              >
                <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: leadingColor }} />
                Currently leading
              </p>
              <p className="text-base sm:text-lg text-text font-medium leading-snug mb-3">
                &ldquo;{leading.name}&rdquo;
              </p>
              <div className="flex items-baseline gap-3 flex-wrap">
                <span className="text-4xl sm:text-5xl font-bold tabular-nums tracking-[-0.02em]" style={{ color: leadingColor }}>
                  {leading.percentage}<span className="text-2xl text-text-tertiary">%</span>
                </span>
                {leadGap != null && leadGap > 0 && (
                  <span className="text-sm text-text-secondary tabular-nums font-medium">
                    +{leadGap}pt lead
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center gap-5 sm:gap-6">
              {deltaMeta && (
                <div className="flex flex-col items-start sm:items-end">
                  <span className="text-[10px] font-semibold uppercase tracking-[0.1em] text-text-tertiary mb-1">
                    24h
                  </span>
                  <span className={`flex items-center gap-1.5 text-sm font-bold tabular-nums ${deltaMeta.cls}`}>
                    <deltaMeta.Icon className="w-4 h-4" />
                    {leadingDelta24h! >= 0 ? '+' : ''}{leadingDelta24h!.toFixed(1)}
                  </span>
                </div>
              )}
              {trends.length >= 2 && (
                <div className="w-[120px] sm:w-[160px] h-[44px]">
                  <ParentSize debounceTime={100}>
                    {({ width, height }) => width > 0 ? (
                      <MiniSparkline
                        trends={trends}
                        optionName={leading.name}
                        color={leadingColor}
                        width={width}
                        height={height}
                      />
                    ) : null}
                  </ParentSize>
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* ── SNAPSHOT STATS ──────────────────────────────────────── */}
      <section>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
          <StatTile label="Voices"      value={totalVoices.toString()}                            icon={Users}     color="#3b82f6" />
          <StatTile label="Engagement"  value={fmtEng(totalEngagement)}                           icon={Heart}     color="#ec4899" />
          <StatTile label="Last 24h"    value={voicesLast24h.toString()}                          icon={Eye}       color="#8b5cf6" />
          <StatTile label="Platforms"   value={Object.keys(platCounts).length.toString()}        icon={Layers}    color="#f97316" />
          <StatTile label="Sources"     value={`${sources.length}`}                               icon={Newspaper} color="#06b6d4" />
        </div>
      </section>

      {/* ── THE DIVIDE ──────────────────────────────────────────── */}
      {(leadingVoice || opposingVoice) && leading && opposing && (
        <section>
          <h3 className="text-base font-semibold text-text mb-1">The Divide</h3>
          <p className="text-sm text-text-tertiary mb-4">Strongest voice on each side</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
            <DivideCard
              side="leading"
              optionName={leading.name}
              percentage={leading.percentage}
              color={leadingColor}
              voice={leadingVoice}
            />
            <DivideCard
              side="opposing"
              optionName={opposing.name}
              percentage={opposing.percentage}
              color={opposingColor}
              voice={opposingVoice}
            />
          </div>
        </section>
      )}

      {/* ── SENTIMENT DISTRIBUTION (restored) ───────────────────── */}
      {barOptions.length > 0 && (
        <section>
          <h3 className="text-base font-semibold text-text mb-1">Sentiment Distribution</h3>
          <p className="text-sm text-text-tertiary mb-4">Current share of discourse, colored by option</p>
          <div className="rounded-lg border border-border bg-bg-secondary/30 p-4 sm:p-5">
            <div className="mb-3 flex flex-wrap gap-x-4 gap-y-1">
              {barOptions.map(opt => (
                <span key={opt.name} className="inline-flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: opt.color }} />
                  <span className="text-xs text-text-secondary truncate max-w-[200px]">{opt.name}</span>
                </span>
              ))}
            </div>
            <ParentSize debounceTime={100}>
              {({ width }) => width > 0 ? <SentimentBars options={barOptions} width={width} height={Math.max(barOptions.length * 52, 130)} /> : null}
            </ParentSize>
          </div>
        </section>
      )}

      {/* ── MOMENTUM (with sparkline per row) ───────────────────── */}
      {momentum.length > 0 && (
        <section>
          <h3 className="text-base font-semibold text-text mb-1">Momentum</h3>
          <p className="text-sm text-text-tertiary mb-4">How each option moved over the last day, week, month</p>
          <div className="border border-border rounded-lg overflow-x-auto bg-bg-secondary/30">
            <table className="w-full text-sm" style={{ minWidth: 540 }}>
              <thead>
                <tr className="border-b border-border-subtle text-text-tertiary text-xs uppercase tracking-wider">
                  <th className="text-left px-3 sm:px-4 py-3 font-semibold">Option</th>
                  <th className="text-right px-2 sm:px-3 py-3 font-semibold w-14 sm:w-16">Now</th>
                  <th className="text-right px-2 sm:px-3 py-3 font-semibold w-14 sm:w-20">24h</th>
                  <th className="text-right px-2 sm:px-3 py-3 font-semibold w-14 sm:w-20">7d</th>
                  <th className="text-right px-2 sm:px-3 py-3 font-semibold w-14 sm:w-20">30d</th>
                  <th className="text-right px-2 sm:px-3 py-3 font-semibold w-[88px] sm:w-[120px]">Trend</th>
                </tr>
              </thead>
              <tbody>
                {momentum.map((m, i) => (
                  <tr key={m.name} className={i > 0 ? 'border-t border-border-subtle' : ''}>
                    <td className="px-3 sm:px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: m.color }} />
                        <span className="text-text font-medium truncate max-w-[120px] sm:max-w-[200px]">{m.name}</span>
                      </div>
                    </td>
                    <td className="px-2 sm:px-3 py-3 text-right font-bold tabular-nums" style={{ color: m.color }}>{m.current}%</td>
                    <td className="px-2 sm:px-3 py-3 text-right">{formatChange(m.d24h)}</td>
                    <td className="px-2 sm:px-3 py-3 text-right">{formatChange(m.d7d)}</td>
                    <td className="px-2 sm:px-3 py-3 text-right">{formatChange(m.d30d)}</td>
                    <td className="px-2 sm:px-3 py-3">
                      <div className="h-7 ml-auto" style={{ width: 88 }}>
                        <ParentSize debounceTime={100}>
                          {({ width, height }) => width > 0 ? (
                            <MiniSparkline trends={trends} optionName={m.name} color={m.color} width={width} height={height} />
                          ) : null}
                        </ParentSize>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* ── WHERE IT'S LOUD ─────────────────────────────────────── */}
      {(volumeData.length > 2 || Object.keys(platCounts).length > 0) && (
        <section>
          <h3 className="text-base font-semibold text-text mb-1">Where it&apos;s loud</h3>
          <p className="text-sm text-text-tertiary mb-4">Volume of voices over time and across platforms</p>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {volumeData.length > 2 && (
              <div className="rounded-lg border border-border bg-bg-secondary/30 p-4">
                <p className="text-xs font-semibold text-text-tertiary mb-3 uppercase tracking-wider">Voice activity</p>
                <ParentSize debounceTime={100}>
                  {({ width }) => width > 0 ? <VolumeBarChart data={volumeData} width={width} height={180} /> : null}
                </ParentSize>
              </div>
            )}

            {Object.keys(platCounts).length > 0 && (
              <div className="rounded-lg border border-border bg-bg-secondary/30 p-4">
                <p className="text-xs font-semibold text-text-tertiary mb-3 uppercase tracking-wider">Platform mix</p>
                <div className="space-y-3">
                  {Object.entries(platCounts).sort((a, b) => b[1] - a[1]).map(([p, count]) => {
                    const meta = PLAT_META[p]
                    const Icon = meta?.icon
                    const barColor = meta?.color || '#94a3b8'
                    const pct = totalVoices > 0 ? Math.round((count / totalVoices) * 100) : 0
                    return (
                      <div key={p} className="flex items-center gap-3">
                        <div className="flex items-center gap-2 w-[120px] shrink-0 min-w-0">
                          {Icon ? (
                            <span style={{ color: barColor }}>
                              <Icon className="w-3.5 h-3.5" />
                            </span>
                          ) : (
                            <span className="text-xs">{p}</span>
                          )}
                          <span className="text-sm text-text font-medium truncate">{meta?.label ?? p}</span>
                        </div>
                        <div className="flex-1 h-2 rounded-full bg-bg-tertiary overflow-hidden">
                          <div
                            className="h-full rounded-full transition-[width] duration-500 ease-[cubic-bezier(0.23,1,0.32,1)]"
                            style={{ width: `${pct}%`, backgroundColor: barColor }}
                          />
                        </div>
                        <span className="text-xs tabular-nums w-[78px] text-right shrink-0">
                          <span className="font-semibold text-text">{count}</span>
                          <span className="text-text-tertiary"> · {pct}%</span>
                        </span>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* ── SENTIMENT BY PLATFORM (restored, with stance colors) ──── */}
      {Object.keys(sentimentByPlatform).length > 0 && (
        <section>
          <h3 className="text-base font-semibold text-text mb-1">Sentiment by Platform</h3>
          <p className="text-sm text-text-tertiary mb-4">How each platform&apos;s voices break down across stances</p>
          <div className="border border-border rounded-lg overflow-x-auto bg-bg-secondary/30">
            <table className="w-full text-sm" style={{ minWidth: 480 }}>
              <thead>
                <tr className="border-b border-border-subtle text-text-tertiary text-xs uppercase tracking-wider">
                  <th className="text-left px-4 py-3 font-semibold">Platform</th>
                  {(['Supportive', 'Critical', 'Neutral', 'Divided'] as const).map(s => (
                    <th key={s} className="text-right px-2 sm:px-3 py-3 font-semibold">
                      <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full ${STANCE_STYLE[s]}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${STANCE_BAR[s]}`} />
                        {s}
                      </span>
                    </th>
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
                          {Icon && <span style={{ color: meta?.color ?? 'inherit' }}><Icon className="w-3.5 h-3.5" /></span>}
                          <span className="text-text font-medium">{meta?.label ?? plat}</span>
                          <span className="text-xs text-text-tertiary tabular-nums">({total})</span>
                        </div>
                      </td>
                      {(['Supportive', 'Critical', 'Neutral', 'Divided'] as const).map(s => {
                        const c = stances[s] ?? 0
                        const p = total > 0 ? Math.round((c / total) * 100) : 0
                        return (
                          <td
                            key={s}
                            className={`px-2 sm:px-3 py-3 text-right tabular-nums ${c > 0 ? STANCE_TINT[s] : ''}`}
                          >
                            {c > 0 ? (
                              <span>
                                <span className="text-text font-semibold">{c}</span>
                                <span className="text-text-tertiary text-xs"> · {p}%</span>
                              </span>
                            ) : (
                              <span className="text-text-faint">—</span>
                            )}
                          </td>
                        )
                      })}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* ── TOP VOICES ──────────────────────────────────────────── */}
      {topVoices.length > 0 && (
        <section>
          <h3 className="text-base font-semibold text-text mb-1">Top Voices</h3>
          <p className="text-sm text-text-tertiary mb-4">The most engaged-with voices on this poll</p>
          <div className="space-y-2">
            {topVoices.map((v, idx) => {
              const meta = PLAT_META[v.platform]
              const Icon = meta?.icon
              return (
                <div key={`${v.handle}-${idx}`} className="flex items-start gap-3 rounded-lg border border-border-subtle bg-bg-secondary/30 p-3 hover:border-text-faint transition-colors">
                  <div className="shrink-0 mt-0.5">
                    {Icon && <span style={{ color: meta?.color ?? 'inherit' }}><Icon className="w-4 h-4" /></span>}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                      {v.url ? (
                        <a href={v.url} target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-text hover:underline truncate">{v.handle || v.name}</a>
                      ) : (
                        <span className="text-sm font-medium text-text-secondary truncate">{v.handle || v.name}</span>
                      )}
                      {v.stance && <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${STANCE_STYLE[v.stance] ?? STANCE_STYLE.Neutral}`}>{v.stance}</span>}
                    </div>
                    <p className="text-sm text-text line-clamp-2" dir={isRTL(v.quote) ? 'rtl' : 'ltr'}>{v.quote}</p>
                    {v.engagement != null && v.engagement > 0 && (
                      <span className="flex items-center gap-1 text-xs text-text-tertiary mt-1.5 tabular-nums"><Heart className="w-3 h-3" />{fmtEng(v.engagement)}</span>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </section>
      )}

      {/* ── SOURCE COVERAGE ─────────────────────────────────────── */}
      {sources.length > 0 && (
        <section>
          <h3 className="text-base font-semibold text-text mb-1">Source Coverage</h3>
          <p className="text-sm text-text-tertiary mb-4">
            {sources.length} {sources.length === 1 ? 'source' : 'sources'} from{' '}
            {publications.length} {publications.length === 1 ? 'publication' : 'publications'}
          </p>
          <div className="flex flex-wrap gap-2">
            {publications.slice(0, 12).map((pub) => (
              <span
                key={pub}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs bg-bg-secondary/60 border border-border text-text-secondary"
              >
                <Globe className="w-3 h-3 text-text-tertiary" />
                {pub}
              </span>
            ))}
            {publications.length > 12 && (
              <span className="text-xs text-text-tertiary self-center">+{publications.length - 12} more</span>
            )}
          </div>
        </section>
      )}
    </div>
  )
}
