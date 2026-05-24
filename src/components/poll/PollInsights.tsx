'use client'

/**
 * Poll Insights — the analysis tab.
 *
 * Designed around one principle: surface the answer first, defend it
 * with charts after. The previous version was a flat list of charts
 * that buried the actual takeaway. The new layout reads top-to-bottom
 * as a story:
 *
 *   1. Hero takeaway      — "What's happening right now?"
 *   2. The Divide          — "What are the two strongest voices saying?"
 *   3. Momentum            — "Is this position hardening or eroding?"
 *   4. Where it's loud     — "Who's actually talking about this?"
 *   5. Top voices          — "Whose voices carried the conversation?"
 *   6. Source coverage     — "Which publications covered it?"
 *
 * We dropped two sections from the previous design:
 *   - "Sentiment Distribution" horizontal bar — duplicated the data
 *     already shown in the vote card and Overview chart.
 *   - "Sentiment by Platform" cross-tab — too dense to be useful at
 *     low voice counts, and visually crushed everything else.
 */

import { useMemo, useCallback } from 'react'
import { Group } from '@visx/group'
import { scaleBand, scaleLinear, scaleTime } from '@visx/scale'
import { AxisBottom, AxisLeft } from '@visx/axis'
import { GridRows } from '@visx/grid'
import { useTooltip, TooltipWithBounds } from '@visx/tooltip'
import { localPoint } from '@visx/event'
import { ParentSize } from '@visx/responsive'
import { line as d3Line, curveMonotoneX } from 'd3-shape'
import { CHART_COLORS } from './PollChart'
import type { PollTrend, PollOption } from '@/types'
import { FaXTwitter } from 'react-icons/fa6'
import { FaRedditAlien, FaYoutube } from 'react-icons/fa'
import { SiBluesky } from 'react-icons/si'
import { Heart, TrendingUp, TrendingDown, Minus } from 'lucide-react'
import { isRTL } from '@/lib/utils'

const PLAT_META: Record<string, { icon: React.ComponentType<{ className?: string }>; color: string; label: string }> = {
  x: { icon: FaXTwitter, color: '', label: 'X / Twitter' },
  reddit: { icon: FaRedditAlien, color: '#FF4500', label: 'Reddit' },
  youtube: { icon: FaYoutube, color: '#FF0000', label: 'YouTube' },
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

/* Tiny sparkline used inside the hero. Strips axes, labels, hovers —
 * just the line. We render at a fixed-ish ratio inside ParentSize so it
 * scales with the available width. */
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

  return (
    <svg width={width} height={height} className="overflow-visible block">
      <path d={d} fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
      <circle
        cx={xScale(points[points.length - 1]!.date)}
        cy={yScale(points[points.length - 1]!.value)}
        r={3}
        fill={color}
      />
    </svg>
  )
}

/* Volume bar chart (kept from previous version, slightly slimmed). */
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

/* Inline platform pill used in the divide cards. Mirrors the colour
 * conventions used elsewhere on the poll page. */
function PlatformBadge({ platform }: { platform: string }) {
  const meta = PLAT_META[platform]
  const Icon = meta?.icon
  if (!meta || !Icon) {
    return <span className="text-[11px] text-text-tertiary uppercase tracking-wider">{platform}</span>
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-[11px] text-text-tertiary uppercase tracking-wider">
      <span style={meta.color ? { color: meta.color } : undefined}><Icon className="w-3 h-3" /></span>
      {meta.label}
    </span>
  )
}

/* Card showing the strongest voice on one side of the divide. */
function DivideCard({
  side, optionName, percentage, color, voice,
}: {
  side: 'leading' | 'opposing'
  optionName: string
  percentage: number
  color: string
  voice: Voice | null
}) {
  return (
    <div className="rounded-xl border border-border bg-bg-secondary/40 p-4 sm:p-5 flex flex-col">
      <div className="flex items-center justify-between mb-3">
        <span className="text-[10px] font-semibold uppercase tracking-[0.1em] text-text-tertiary">
          {side === 'leading' ? 'Leading' : 'Opposing'}
        </span>
        <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-text-tertiary tabular-nums">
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
          <div className="flex items-center justify-between mt-auto pt-2">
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

export function PollInsights({ trends, options, optionNames, voices, sources, platCounts }: Props) {
  const totalVoices = voices.length

  /* Sort options by current percentage so the leading option always
   * gets pole position in derived components below. */
  const sortedOptions = useMemo(
    () => [...options].sort((a, b) => b.percentage - a.percentage),
    [options],
  )
  const leading = sortedOptions[0]
  const opposing = sortedOptions[1]
  const leadGap = leading && opposing ? leading.percentage - opposing.percentage : null

  /* 24h delta for the leading option — the headline number on the hero.
   * If trends history is too short to compute, we fall back to "—". */
  const leadingDelta24h = useMemo(() => {
    if (!leading) return null
    return computeChange(trends, leading.name, 86_400_000)
  }, [trends, leading])

  /* Strongest-voice picker per side. Sort by engagement desc, take the
   * top one. Falls back to most-recent voice if engagement isn't
   * populated for any voice on that side (typical for fresh polls). */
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

  /* Map each option to a side ('for' / 'against') by index. The vote
   * pipeline tags voices by side, so we infer that the first option is
   * "for" and the second is "against" — same convention used in vote
   * counting. This is a simplification and works for the binary case
   * which is 95% of polls; multi-option polls just show the top two. */
  const leadingVoice = topByside.for
  const opposingVoice = topByside.against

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

  /* Direction icon + colour for the hero's 24h delta. */
  const deltaMeta = (() => {
    if (leadingDelta24h == null) return null
    if (leadingDelta24h > 1) return { Icon: TrendingUp, cls: 'text-saut-supportive', label: 'rising' }
    if (leadingDelta24h < -1) return { Icon: TrendingDown, cls: 'text-saut-critical', label: 'falling' }
    return { Icon: Minus, cls: 'text-text-tertiary', label: 'stable' }
  })()

  return (
    <div className="space-y-10">
      {/* ── HERO TAKEAWAY ─────────────────────────────────────────
          The single most important read on the page: who's leading,
          by how much, and which way it's moving. We let the
          percentage breathe (5xl typography, tabular-nums) so it
          functions as the visual anchor. */}
      {leading && (
        <section className="rounded-xl border border-border bg-bg-secondary/30 p-5 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
            <div className="min-w-0">
              <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-text-tertiary mb-2">
                Currently leading
              </p>
              <p className="text-base sm:text-lg text-text font-medium leading-snug mb-3">
                &ldquo;{leading.name}&rdquo;
              </p>
              <div className="flex items-baseline gap-3">
                <span className="text-4xl sm:text-5xl font-bold text-text tabular-nums tracking-[-0.02em]">
                  {leading.percentage}<span className="text-2xl text-text-tertiary">%</span>
                </span>
                {leadGap != null && leadGap > 0 && (
                  <span className="text-sm text-text-secondary tabular-nums">
                    +{leadGap}pt lead
                  </span>
                )}
              </div>
            </div>

            {/* Delta + sparkline cluster */}
            <div className="flex items-center gap-5 sm:gap-6">
              {deltaMeta && (
                <div className="flex flex-col items-start sm:items-end">
                  <span className="text-[10px] font-semibold uppercase tracking-[0.1em] text-text-tertiary mb-1">
                    24h
                  </span>
                  <span className={`flex items-center gap-1.5 text-sm font-semibold tabular-nums ${deltaMeta.cls}`}>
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
                        color={CHART_COLORS[0]!}
                        width={width}
                        height={height}
                      />
                    ) : null}
                  </ParentSize>
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-4 mt-5 pt-4 border-t border-border-subtle text-xs text-text-tertiary">
            {totalVoices > 0 && <span className="tabular-nums">{totalVoices} {totalVoices === 1 ? 'voice' : 'voices'}</span>}
            {publications.length > 0 && (
              <span className="tabular-nums">
                {publications.length} {publications.length === 1 ? 'publication' : 'publications'}
              </span>
            )}
            {Object.keys(platCounts).length > 0 && (
              <span className="tabular-nums">
                {Object.keys(platCounts).length} {Object.keys(platCounts).length === 1 ? 'platform' : 'platforms'}
              </span>
            )}
          </div>
        </section>
      )}

      {/* ── THE DIVIDE ─────────────────────────────────────────────
          Two-column view of the strongest voice on each side. This is
          the most screenshottable element on the page — the section
          someone would clip and share. */}
      {(leadingVoice || opposingVoice) && leading && opposing && (
        <section>
          <h3 className="text-base font-semibold text-text mb-1">The Divide</h3>
          <p className="text-sm text-text-tertiary mb-4">Strongest voice on each side</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
            <DivideCard
              side="leading"
              optionName={leading.name}
              percentage={leading.percentage}
              color={CHART_COLORS[0]!}
              voice={leadingVoice}
            />
            <DivideCard
              side="opposing"
              optionName={opposing.name}
              percentage={opposing.percentage}
              color={CHART_COLORS[1]!}
              voice={opposingVoice}
            />
          </div>
        </section>
      )}

      {/* ── MOMENTUM ───────────────────────────────────────────────
          Existing table — kept verbatim. The 24h column already
          appears on the hero, but the 7d / 30d give the longer-arc
          view that the hero can't fit. */}
      {momentum.length > 0 && (
        <section>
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
        </section>
      )}

      {/* ── WHERE IT'S LOUD ────────────────────────────────────────
          Volume chart + platform breakdown live next to each other —
          they answer the same "where's this conversation happening?"
          question from two complementary angles (when vs. where). */}
      {(volumeData.length > 2 || Object.keys(platCounts).length > 0) && (
        <section>
          <h3 className="text-base font-semibold text-text mb-1">Where it&apos;s loud</h3>
          <p className="text-sm text-text-tertiary mb-4">Volume of voices over time and across platforms</p>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {volumeData.length > 2 && (
              <div className="rounded-lg border border-border bg-bg-secondary/30 p-4">
                <p className="text-xs font-medium text-text-tertiary mb-3 uppercase tracking-wider">Voice activity</p>
                <ParentSize debounceTime={100}>
                  {({ width }) => width > 0 ? <VolumeBarChart data={volumeData} width={width} height={180} /> : null}
                </ParentSize>
              </div>
            )}

            {Object.keys(platCounts).length > 0 && (
              <div className="rounded-lg border border-border bg-bg-secondary/30 p-4">
                <p className="text-xs font-medium text-text-tertiary mb-3 uppercase tracking-wider">Platform mix</p>
                <div className="space-y-2.5">
                  {Object.entries(platCounts).sort((a, b) => b[1] - a[1]).map(([p, count]) => {
                    const meta = PLAT_META[p]
                    const Icon = meta?.icon
                    const pct = totalVoices > 0 ? Math.round((count / totalVoices) * 100) : 0
                    return (
                      <div key={p} className="flex items-center gap-3">
                        <div className="flex items-center gap-2 w-[120px] shrink-0 min-w-0">
                          {Icon ? (
                            <span style={meta?.color ? { color: meta.color } : undefined}>
                              <Icon className="w-3.5 h-3.5" />
                            </span>
                          ) : (
                            <span className="text-xs">{p}</span>
                          )}
                          <span className="text-sm text-text truncate">{meta?.label ?? p}</span>
                        </div>
                        <div className="flex-1 h-1.5 rounded-full bg-bg-tertiary overflow-hidden">
                          <div
                            className="h-full rounded-full transition-[width] duration-500 ease-[cubic-bezier(0.23,1,0.32,1)]"
                            style={{ width: `${pct}%`, backgroundColor: meta?.color || '#94a3b8' }}
                          />
                        </div>
                        <span className="text-xs text-text-secondary tabular-nums w-12 text-right shrink-0">
                          {count} <span className="text-text-tertiary">·{pct}%</span>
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

      {/* ── TOP VOICES ──────────────────────────────────────────────
          Existing list, kept. Acts as a deeper read after the hero +
          divide cards have already shown the highlights. */}
      {topVoices.length > 0 && (
        <section>
          <h3 className="text-base font-semibold text-text mb-4">Top voices</h3>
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
        </section>
      )}

      {/* ── SOURCE COVERAGE ─────────────────────────────────────────
          One-line summary kept for now. The full source list is
          rendered in the Sources tab so we don't duplicate. */}
      {sources.length > 0 && (
        <section>
          <h3 className="text-base font-semibold text-text mb-2">Source coverage</h3>
          <p className="text-sm text-text-secondary">
            {sources.length} {sources.length === 1 ? 'source' : 'sources'} from{' '}
            {publications.length} {publications.length === 1 ? 'publication' : 'publications'}
          </p>
        </section>
      )}
    </div>
  )
}
