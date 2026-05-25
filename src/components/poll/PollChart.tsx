'use client'

import { useState, useMemo, useRef, useEffect, useId } from 'react'
import { Group } from '@visx/group'
import { scaleLinear, scaleTime } from '@visx/scale'
import { AxisRight, AxisBottom } from '@visx/axis'
import { GridRows } from '@visx/grid'
import { Line } from '@visx/shape'
import { curveStepAfter } from '@visx/curve'
import { ParentSize } from '@visx/responsive'
import { localPoint } from '@visx/event'
import { animated, useSpring, useTransition } from '@react-spring/web'
import { bisector } from 'd3-array'
import { line as d3Line } from 'd3-shape'
import { format } from 'date-fns'
import { processData as lttbProcess } from 'downsample-lttb'
import { motion } from 'framer-motion'
import { cn } from '@/lib/utils'
import type { PollTrend } from '@/types'

export const CHART_COLORS = ['#22c55e', '#64748b', '#f97316', '#8b5cf6', '#06b6d4', '#ec4899']

type Range = '1H' | '6H' | '1D' | '1W' | '1M' | 'ALL'
type Point = { date: Date; value: number }
type Option = { id: string; label: string; color: string; series: Point[] }

interface PollChartProps {
  trends: PollTrend[]
  optionNames: string[]
  height?: number
  // accepted for backwards-compat with older call sites; unused
  expanded?: boolean
  showControls?: boolean
}

const RANGES: Range[] = ['1H', '6H', '1D', '1W', '1M', 'ALL']

const RANGE_MS: Record<Range, number> = {
  '1H': 3_600_000,
  '6H': 6 * 3_600_000,
  '1D': 86_400_000,
  '1W': 7 * 86_400_000,
  '1M': 30 * 86_400_000,
  ALL: Infinity,
}

const TIME_FORMATS: Record<Range, string> = {
  '1H': 'MMM d, h:mm:ss a',
  '6H': 'MMM d, h:mm:ss a',
  '1D': 'MMM d, h:mm a',
  '1W': 'MMM d, h:mm a',
  '1M': 'MMM d, yyyy',
  ALL: 'MMM d, yyyy',
}

// Adaptive bottom-axis label per range — Kalshi shows time on short ranges
// and dates on longer ranges. Hover timestamp uses TIME_FORMATS for the
// full precision read-out.
const X_TICK_FORMATS: Record<Range, string> = {
  '1H': 'h:mm a',
  '6H': 'h a',
  '1D': 'h a',
  '1W': 'MMM d',
  '1M': 'MMM d',
  ALL: 'MMM d',
}

// right margin only needs room for the y-axis tick labels rendered inside
// the chart edge (no endpoint labels — those aren't a Kalshi pattern).
const MARGIN = { top: 28, right: 40, bottom: 28, left: 8 }

// Range-anchored coloring: green = up, red = down across the *visible window*.
// Kalshi uses these exact hex values for their "Yes" rising / falling line.
const CHART_GREEN = '#22c55e'
const CHART_RED = '#ef4444'

const bisectDate = bisector<Point, Date>((d) => d.date).left

/* Returns the value that the visible step-after line is showing at the
 * given timestamp. Step-after means the value held by the previous
 * snapshot stays in effect until the next snapshot, where it jumps.
 *
 * Earlier this function did linear interpolation between adjacent
 * points — which is what curveMonotoneX actually drew, so the hover
 * dot stayed glued to the line. After we switched to curveStepAfter
 * the line itself does sharp horizontal-then-vertical turns, but the
 * hover dot was still sliding up a non-existent slope between points,
 * floating above and below the actual line. The two now agree:
 * between two snapshots we return d0.value so the dot tracks the
 * horizontal segment the eye is looking at. */
function valueAt(series: Point[], date: Date): number {
  if (series.length === 0) return 0
  const i = bisectDate(series, date)
  const d0 = series[i - 1]
  const d1 = series[i]
  if (!d0) return d1?.value ?? 0
  return d0.value
}

function downsamplePoints(series: Point[], threshold: number): Point[] {
  if (series.length <= threshold) return series
  const tuples: [number, number][] = series.map((p) => [p.date.getTime(), p.value])
  const sampled = lttbProcess(tuples, threshold)
  return sampled.map(([t, v]) => ({ date: new Date(t), value: v }))
}

// Bar-chart fallback for sparse data (preserves prior behavior so empty/new
// polls don't render an empty axis).
function OptionBars({ options }: { options: { name: string; percentage: number; color: string }[] }) {
  return (
    <div>
      <div className="flex flex-col gap-2">
        {options.map((opt, i) => (
          <div key={opt.name} className="flex items-center gap-3">
            <div className="flex-1 h-9 rounded-md overflow-hidden bg-bg-tertiary">
              <motion.div
                className="h-full rounded-md"
                style={{ backgroundColor: opt.color }}
                initial={{ width: 0 }}
                animate={{ width: `${Math.max(opt.percentage, 1)}%` }}
                transition={{ duration: 0.5, ease: 'easeOut', delay: i * 0.06 }}
              />
            </div>
            <div className="flex items-center gap-2 shrink-0 min-w-[140px] sm:min-w-[180px]">
              <span className="text-sm font-semibold tabular-nums text-text w-10 text-right">{opt.percentage}%</span>
              <span className="text-sm text-text-secondary truncate">{opt.name}</span>
            </div>
          </div>
        ))}
      </div>
      <p className="text-xs text-text-tertiary mt-4">Trend chart available once sentiment shifts are detected</p>
    </div>
  )
}

type AnyScale = {
  (v: Date | number): number
  invert: (v: number) => Date
}

function AnimatedLine({
  data,
  color,
  xScale,
  yScale,
  delay,
  hovering,
  beforeClipId,
  afterClipId,
}: {
  data: Point[]
  color: string
  xScale: AnyScale
  yScale: AnyScale
  delay: number
  hovering: boolean
  beforeClipId: string
  afterClipId: string
}) {
  const pathRef = useRef<SVGPathElement>(null)
  const [pathLength, setPathLength] = useState<number | null>(null)
  const drawnRef = useRef(false)

  const d = useMemo(() => {
    if (data.length < 2) return ''
    /* curveStepAfter renders Kalshi-style horizontal segments
     * interrupted by vertical jumps. This is the honest shape for
     * discrete snapshots: "value held at X from this measurement
     * until the next one, when it changed to Y". A smooth curve
     * implied continuous transition between snapshots, which is a
     * lie — we only know the values at measurement times. */
    const generator = d3Line<Point>()
      .x((p) => xScale(p.date))
      .y((p) => yScale(p.value))
      .curve(curveStepAfter)
    return generator(data) || ''
  }, [data, xScale, yScale])

  /* Stroke-dashoffset draw-in. Two key invariants:
   *  1. Before we've measured the path's actual length, dasharray
   *     is omitted entirely (not 0 — that renders solid, but the
   *     measurement might fire before the *next* render, leaving us
   *     in an inconsistent state). Omitting it means the line draws
   *     as a normal solid stroke until the spring is wired up.
   *  2. On any subsequent `d` change we snap the offset to 0 and
   *     re-set the dasharray to the new length. Otherwise an old
   *     dasharray clips a new path mid-stride. */
  const [drawIn, drawApi] = useSpring(() => ({ offset: 0 }), [])

  useEffect(() => {
    if (!pathRef.current) return
    const len = pathRef.current.getTotalLength()
    if (!isFinite(len) || len <= 0) {
      setPathLength(null)
      return
    }
    setPathLength(len)
    if (!drawnRef.current) {
      drawnRef.current = true
      drawApi.set({ offset: len })
      drawApi.start({
        to: { offset: 0 },
        delay,
        config: {
          duration: 700,
          easing: (t: number) =>
            t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2,
        },
      })
    } else {
      /* Range/data change after the initial draw: snap to 0 so the
       * line is fully visible immediately. Without this, a path-length
       * change would leave the stroke partially clipped by the stale
       * dashoffset value. */
      drawApi.set({ offset: 0 })
    }
  }, [d, delay, drawApi])

  // Spring on the after-hover segment's opacity so it fades in/out smoothly
  // (120ms each way) instead of popping when the user enters/leaves.
  const fade = useSpring({
    opacity: hovering ? 0.3 : 0,
    config: { duration: 120 },
  })

  if (data.length < 2) return null

  const dashProps = pathLength
    ? { strokeDasharray: pathLength, strokeDashoffset: drawIn.offset as unknown as number }
    : {}

  return (
    <g>
      <animated.path
        ref={pathRef}
        d={d}
        fill="none"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
        {...dashProps}
        clipPath={hovering ? `url(#${beforeClipId})` : undefined}
      />
      <animated.path
        d={d}
        fill="none"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
        clipPath={`url(#${afterClipId})`}
        strokeOpacity={fade.opacity}
        pointerEvents="none"
      />
    </g>
  )
}

function ChartInner({
  width,
  height,
  options,
  activeRange,
  now,
}: {
  width: number
  height: number
  options: Option[]
  activeRange: Range
  now: number
}) {
  /* Apply directional coloring on binary (single-line) charts —
   * green when the line ends above where it started in the visible
   * window, red when it ends below. This matches Kalshi's behavior:
   * a 1D pill showing a net decline draws red even though the long-
   * term trend (ALL) is up. Multi-option polls keep their per-option
   * colors since direction loses meaning when stacked.
   *
   * The "first" reference is the FIRST point inside the active window,
   * not the absolute first point of the original series, because we
   * want the color to reflect the window's net move (Kalshi semantics:
   * "what happened over the timeframe you're looking at"). */
  const processedOptions = useMemo(() => {
    const downsampled = options.map((opt) => ({
      ...opt,
      series: downsamplePoints(opt.series, 400),
    }))

    /* Apply directional coloring (binary polls only). */
    let colored = downsampled
    if (downsampled.length === 1) {
      const series = downsampled[0]!.series
      if (series.length >= 2) {
        const first = series[0]!.value
        const last = series[series.length - 1]!.value
        const directional = last < first - 0.1 ? CHART_RED : CHART_GREEN
        colored = [{ ...downsampled[0]!, color: directional }]
      }
    }

    /* Extend each series to "now" with a synthetic flat point at the
     * last measured value. This is Kalshi's pattern: the line always
     * reaches the right edge of the plot area, holding the most recent
     * value flat from the last snapshot to the current time. Without
     * this the line stops at the last snapshot timestamp (e.g. May 24)
     * leaving an empty gap until the y-axis at "now" — which reads as
     * a broken/incomplete chart. The synthetic point is silent in the
     * hover read-out (we hover on snapshot timestamps via bisector). */
    return colored.map((opt) => {
      const last = opt.series[opt.series.length - 1]
      if (!last) return opt
      if (now - +last.date < 1000) return opt
      return {
        ...opt,
        series: [...opt.series, { date: new Date(now), value: last.value }],
      }
    })
  }, [options, now])

  const innerWidth = Math.max(0, width - MARGIN.left - MARGIN.right)
  const innerHeight = Math.max(0, height - MARGIN.top - MARGIN.bottom)

  /* xDomain — start clamped to first data, end always at "now".
   *
   * Two principles, both Kalshi-style:
   *
   *  1. The line ALWAYS starts at the left edge. If the active range
   *     asks for more history than we have (e.g. 1W pill on a poll
   *     with 3 days of data), we don't pad with empty space on the
   *     left — we just shorten the domain. The line never "spawns
   *     in the middle" of the chart.
   *
   *  2. The line ALWAYS ends at the right edge ("now"), with a
   *     synthetic flat segment held from the last snapshot. The
   *     endpoint dot lands flush against the y-axis instead of
   *     floating inset with empty space behind it. */
  const xDomain = useMemo<[Date, Date] | null>(() => {
    const allDates = processedOptions.flatMap((o) => o.series.map((p) => +p.date))
    if (allDates.length === 0) return null

    const firstDataMs = Math.min(...allDates)
    const end = new Date(now)

    /* Degenerate single-instant case. */
    if (firstDataMs >= now - 1000) {
      return [new Date(firstDataMs - 60_000), end]
    }

    if (activeRange === 'ALL') {
      return [new Date(firstDataMs), end]
    }

    const requestedStart = now - RANGE_MS[activeRange]
    const start = new Date(Math.max(requestedStart, firstDataMs))
    return [start, end]
  }, [processedOptions, activeRange, now])

  const xScale = useMemo(
    () => scaleTime({ domain: xDomain ?? [new Date(0), new Date(1)], range: [0, innerWidth] }),
    [xDomain, innerWidth],
  )

  /* Y-axis is auto-fit to the visible data, Kalshi-style. Each
   * timeframe shows its own zoom: a 1D view of a poll holding
   * 84-86% gets an axis spanning ~83-87, while ALL on the same
   * data might span ~50-90. This is what makes the timeframes
   * actually feel different — small movements become visible
   * instead of being crushed into a flat line on a 0-100 scale.
   *
   * Padding is 15% of the data spread on each side, with a small
   * absolute floor (1pt) so a perfectly flat segment still has
   * breathing room. Clamped to [0, 100] so the axis never lies. */
  const yDomain = useMemo<[number, number]>(() => {
    const allValues = processedOptions.flatMap((o) => o.series.map((p) => p.value))
    if (allValues.length < 2) return [0, 100]
    const dMin = Math.min(...allValues)
    const dMax = Math.max(...allValues)
    const spread = Math.max(1, dMax - dMin)
    const pad = Math.max(1, spread * 0.15)
    const lo = Math.max(0, Math.floor(dMin - pad))
    const hi = Math.min(100, Math.ceil(dMax + pad))
    /* Guard against degenerate domains when every value is identical. */
    if (hi - lo < 2) return [Math.max(0, lo - 1), Math.min(100, hi + 1)]
    return [lo, hi]
  }, [processedOptions])

  const yScale = useMemo(
    () => scaleLinear({ domain: yDomain, range: [innerHeight, 0] }),
    [innerHeight, yDomain],
  )

  /* Explicit y-axis tick values. We compute these ourselves instead of
   * trusting visx's `numTicks` hint because d3-scale's auto-tick algo
   * can silently drop "interior" ticks on tight domains (e.g. with
   * domain [70,90] and numTicks=4 it sometimes returns [70,75,85,90]
   * instead of [70,75,80,85,90]). Generating a nice round step from
   * the domain spread guarantees evenly spaced labels every render. */
  const yTicks = useMemo<number[]>(() => {
    const [lo, hi] = yDomain
    const span = hi - lo
    if (span <= 0) return [lo]
    const rough = span / 4
    const power = Math.pow(10, Math.floor(Math.log10(rough)))
    const norm = rough / power
    const step = (norm < 1.5 ? 1 : norm < 3 ? 2 : norm < 7 ? 5 : 10) * power
    const start = Math.ceil(lo / step) * step
    const ticks: number[] = []
    for (let v = start; v <= hi + 1e-9; v += step) {
      ticks.push(Number(v.toFixed(8)))
    }
    return ticks
  }, [yDomain])

  const [hoverX, setHoverX] = useState<number | null>(null)
  const [hoverDate, setHoverDate] = useState<Date | null>(null)

  const updateHoverFromX = (clientX: number, svgEl: SVGSVGElement) => {
    const rect = svgEl.getBoundingClientRect()
    const x = clientX - rect.left - MARGIN.left
    if (x < 0 || x > innerWidth) {
      setHoverX(null)
      setHoverDate(null)
      return
    }
    setHoverX(x)
    setHoverDate(xScale.invert(x))
  }

  const handleMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const pt = localPoint(e)
    if (!pt) return
    const x = pt.x - MARGIN.left
    if (x < 0 || x > innerWidth) {
      setHoverX(null)
      setHoverDate(null)
      return
    }
    setHoverX(x)
    setHoverDate(xScale.invert(x))
  }

  const handleLeave = () => {
    setHoverX(null)
    setHoverDate(null)
  }

  // Touch handlers — drag a finger across the chart to scrub. We
  // preventDefault on the SVG's touch events so the browser doesn't
  // try to scroll the page while the user is hovering the chart.
  // The chart itself owns vertical space inside a scrollable parent,
  // so a horizontal-ish gesture stays in the chart.
  const handleTouchStart = (e: React.TouchEvent<SVGSVGElement>) => {
    const t = e.touches[0]
    if (!t) return
    e.preventDefault()
    updateHoverFromX(t.clientX, e.currentTarget)
  }
  const handleTouchMove = (e: React.TouchEvent<SVGSVGElement>) => {
    const t = e.touches[0]
    if (!t) return
    e.preventDefault()
    updateHoverFromX(t.clientX, e.currentTarget)
  }
  const handleTouchEnd = () => {
    setHoverX(null)
    setHoverDate(null)
  }

  // Boolean-keyed transition so we fade in/out on hover state changes only,
  // not on every mousemove (which would cause flicker).
  const isHovering = hoverX != null && hoverDate != null
  const hoverTransitions = useTransition(isHovering, {
    from: { opacity: 0 },
    enter: { opacity: 1 },
    leave: { opacity: 0 },
    config: { duration: 120 },
  })

  // Endpoint markers fade out smoothly while hovering so the hover dot
  // can take over without two dots stacking on top of each other.
  const endpointFade = useSpring({
    opacity: isHovering ? 0 : 1,
    config: { duration: 140 },
  })

  /* Compute the "live" endpoint for each option — the most recent data
   * point we have. Kalshi anchors a small dot here, NOT at the right
   * edge of the plot area. The right edge is `now` (the time we're
   * computing the chart for), and any gap between the last snapshot
   * and now reads as visible empty space, which is the honest signal
   * that "we haven't received an update for X minutes". A synthetic
   * point pinned to `now` would lie about data freshness.
   *
   * We also gate on the endpoint's X being inside the visible window
   * so the dot doesn't render off-screen on the 1H/6H pills when the
   * last snapshot is older than the window. */
  const endpoints = useMemo(() => {
    return processedOptions
      .map((opt) => {
        const last = opt.series[opt.series.length - 1]
        if (!last) return null
        const cx = xScale(last.date)
        const cy = yScale(last.value)
        if (cx < -2 || cx > innerWidth + 2) return null
        return { id: opt.id, color: opt.color, cx, cy }
      })
      .filter((e): e is { id: string; color: string; cx: number; cy: number } => e !== null)
  }, [processedOptions, xScale, yScale, innerWidth])

  // Stable unique clip-path ids so multiple charts on a page don't collide.
  const clipUid = useId().replace(/[^a-zA-Z0-9]/g, '')
  const beforeClipId = `before-hover-${clipUid}`
  const afterClipId = `after-hover-${clipUid}`

  if (innerWidth <= 0 || innerHeight <= 0 || !xDomain) return null

  return (
    <svg
      width={width}
      height={height}
      shapeRendering="geometricPrecision"
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchEnd}
      style={{ display: 'block', touchAction: 'pan-y' }}
    >
      <Group left={MARGIN.left} top={MARGIN.top}>
        <defs>
          <clipPath id={beforeClipId}>
            <rect x={0} y={0} width={hoverX ?? innerWidth} height={innerHeight} />
          </clipPath>
          <clipPath id={afterClipId}>
            <rect
              x={hoverX ?? innerWidth}
              y={0}
              width={Math.max(0, innerWidth - (hoverX ?? innerWidth))}
              height={innerHeight}
            />
          </clipPath>
        </defs>

        <GridRows
          scale={yScale}
          width={innerWidth}
          tickValues={yTicks}
          stroke="var(--saut-border-subtle, rgba(0,0,0,0.05))"
          strokeWidth={1}
        />

        <AxisBottom
          top={innerHeight}
          scale={xScale}
          /* Adaptive tick count by range. Short windows get fewer ticks
           * so labels like "1 PM" / "2 PM" don't repeat or overlap when
           * the inner width is narrow. */
          numTicks={activeRange === '1H' ? 4 : activeRange === '6H' ? 5 : activeRange === '1D' ? 5 : 6}
          tickFormat={(d) => format(d as Date, X_TICK_FORMATS[activeRange])}
          hideAxisLine
          hideTicks
          /* Deduplicate consecutive identical labels (e.g. ALL view on
           * a 3-day-old poll formatted as MMM d would render
           * "May 22, May 22, May 23, May 23, May 24, May 24"). We pass
           * a custom tickComponent that suppresses repeats and lets
           * visx position the remaining ones. */
          tickComponent={(() => {
            let lastLabel = ''
            return ({ x, y, formattedValue }) => {
              if (formattedValue === lastLabel) return <></>
              lastLabel = formattedValue ?? ''
              return (
                <text
                  x={x}
                  y={y}
                  fontSize={11}
                  fill="var(--saut-text-muted, #6b7280)"
                  textAnchor="middle"
                  dy={4}
                >
                  {formattedValue}
                </text>
              )
            }
          })()}
          tickLabelProps={() => ({
            fontSize: 11,
            fill: 'var(--saut-text-muted, #6b7280)',
            textAnchor: 'middle',
            dy: 4,
          })}
        />

        {processedOptions.map((opt, i) => (
          <AnimatedLine
            key={opt.id}
            data={opt.series}
            color={opt.color}
            xScale={xScale as unknown as AnyScale}
            yScale={yScale as unknown as AnyScale}
            delay={i * 100}
            hovering={isHovering}
            beforeClipId={beforeClipId}
            afterClipId={afterClipId}
          />
        ))}

        {/* Endpoint markers — small dot at each line's last data point,
         * with a soft halo for emphasis. This is the Kalshi pattern:
         * the dot marks the most recent measurement, not "now". When the
         * data is fresh the dot sits at the right edge; when it's stale
         * the dot sits inset, which visually communicates staleness
         * without needing a "last updated X ago" label inside the chart. */}
        <animated.g style={endpointFade} pointerEvents="none">
          {endpoints.map((e) => (
            <g key={`endpoint-${e.id}`}>
              <circle cx={e.cx} cy={e.cy} r={7} fill={e.color} opacity={0.18} />
              <circle cx={e.cx} cy={e.cy} r={3.5} fill={e.color} />
            </g>
          ))}
        </animated.g>

        {/* Y-axis labels render AFTER the dots so they always sit on top
         * if a tick value lands within the dot's halo radius. Otherwise
         * the dot can silently swallow a label (e.g. "80%" disappearing
         * because a green endpoint at 82% painted over it). */}
        <AxisRight
          left={innerWidth}
          scale={yScale}
          tickValues={yTicks}
          tickFormat={(v) => `${Math.round(Number(v))}%`}
          hideAxisLine
          hideTicks
          tickLabelProps={() => ({
            fontSize: 11,
            fill: 'var(--saut-text-muted, #6b7280)',
            textAnchor: 'end',
            dx: -6,
            dy: 4,
            style: { fontVariantNumeric: 'tabular-nums' },
          })}
        />

        {hoverTransitions((styles, on) => {
          if (!on || hoverX == null || hoverDate == null) return null
          const hx = hoverX
          const hd = hoverDate

          const hoverPoints = processedOptions
            .map((opt) => {
              const v = valueAt(opt.series, hd)
              return { opt, value: v, dotY: yScale(v), y: yScale(v) }
            })
            .sort((a, b) => a.y - b.y)
          for (let i = 1; i < hoverPoints.length; i++) {
            if (hoverPoints[i]!.y - hoverPoints[i - 1]!.y < 22) {
              hoverPoints[i]!.y = hoverPoints[i - 1]!.y + 22
            }
          }

          return (
            <animated.g style={styles}>
              <Line
                from={{ x: hx, y: 0 }}
                to={{ x: hx, y: innerHeight }}
                stroke="var(--saut-text-faint, rgba(0,0,0,0.15))"
                strokeWidth={1}
                pointerEvents="none"
              />

              {hoverPoints.map(({ opt, value, dotY, y }) => (
                <g key={opt.id}>
                  <circle
                    cx={hx}
                    cy={dotY}
                    r={4}
                    fill={opt.color}
                    stroke="var(--saut-bg, #ffffff)"
                    strokeWidth={2}
                    pointerEvents="none"
                  />
                  <text
                    x={hx + 10}
                    y={y + 4}
                    fontSize={12}
                    fontWeight={600}
                    fill={opt.color}
                    pointerEvents="none"
                    style={{ fontVariantNumeric: 'tabular-nums' }}
                  >
                    {value.toFixed(1)}%
                  </text>
                </g>
              ))}

              <text
                x={hx}
                y={-10}
                textAnchor="middle"
                fontSize={12}
                fontWeight={500}
                fill="var(--saut-text, #111)"
                pointerEvents="none"
                style={{ fontVariantNumeric: 'tabular-nums' }}
              >
                {format(hd, TIME_FORMATS[activeRange])}
              </text>
            </animated.g>
          )
        })}
      </Group>
    </svg>
  )
}

export function PollChart({ trends, optionNames, height = 320 }: PollChartProps) {
  const [userRange, setUserRange] = useState<Range>('1M')

  // Read `Date.now()` from state so derived memos stay pure between renders;
  // refreshed every minute so the rolling-window pills (1H, 6H…) don't freeze.
  const [now, setNow] = useState<number>(() => Date.now())
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 60_000)
    return () => clearInterval(id)
  }, [])

  // Build per-option Point[] series from the flat PollTrend[] feed.
  // ────────────────────────────────────────────────────────────────
  // SEED-STATE TRIM: when a poll is created, every option is seeded
  // at exactly 100/N (50% for two options, 33.3% for three, ...).
  // Until real voices arrive that value just propagates through the
  // trend table on every cron tick. The chart used to render those
  // seed snapshots as a flat history line — making every poll look
  // like "boring 50/50 forever, then a sudden spike at the right
  // edge", regardless of which timeframe pill was active.
  //
  // We treat the seed lead-in as synthetic and chop it off here.
  // Detection runs in two gates:
  //
  //   1. Every option's FIRST snapshot must sit within 0.5pt of the
  //      mathematical seed (100/N). If even one option starts at a
  //      genuinely non-seed value, we assume the data is real from
  //      the start and don't trim.
  //
  //   2. For the trim to fire we must find a moment where any option
  //      deviates from seed by >= 3pt. That timestamp becomes the
  //      new chart start; everything before it is dropped from
  //      every option's series so the lines stay aligned in time.
  const allOptions: Option[] = useMemo(() => {
    const byOption = new Map<string, Point[]>()
    optionNames.forEach((n) => byOption.set(n, []))
    for (const t of trends) {
      const series = byOption.get(t.option_name)
      if (!series) continue
      series.push({ date: new Date(t.snapshot_at), value: t.percentage })
    }
    for (const series of byOption.values()) series.sort((a, b) => +a.date - +b.date)

    const raw: Option[] = optionNames.map((name, i) => ({
      id: name,
      label: name,
      color: CHART_COLORS[i % CHART_COLORS.length] || '#22c55e',
      series: byOption.get(name) || [],
    }))

    const N = Math.max(1, optionNames.length)
    const seedValue = 100 / N
    const SEED_TOLERANCE = 0.5
    const REAL_THRESHOLD = 3

    /* Gate 1: are all option series starting at seed? */
    let allStartAtSeed = true
    for (const opt of raw) {
      if (opt.series.length === 0) continue
      if (Math.abs(opt.series[0]!.value - seedValue) > SEED_TOLERANCE) {
        allStartAtSeed = false
        break
      }
    }
    if (!allStartAtSeed) return raw

    /* Gate 2: find the earliest deviation across all options. */
    let earliestRealTime = Infinity
    for (const opt of raw) {
      for (const p of opt.series) {
        if (Math.abs(p.value - seedValue) >= REAL_THRESHOLD) {
          if (+p.date < earliestRealTime) earliestRealTime = +p.date
          break
        }
      }
    }
    if (!isFinite(earliestRealTime)) return raw

    /* Drop everything before the first real deviation. We keep the
     * deviation point itself so the line begins at the actual value
     * (e.g. 85%) rather than implying a slope from 50% → 85%. */
    return raw.map((opt) => ({
      ...opt,
      series: opt.series.filter((p) => +p.date >= earliestRealTime),
    }))
  }, [trends, optionNames])

  /* Determine which range pills actually make sense given the data
   * we have. A pill is available only when:
   *
   *   1. The poll's data span is at least as long as the requested
   *      range. A 3-day-old poll does NOT show "1W" — that view
   *      would be 4 days of empty space and 3 days of line, which
   *      is exactly the "spawns in the middle" pathology Kalshi
   *      avoids. If it isn't a week old we don't fucking show it.
   *
   *   2. The rolling window contains at least MIN_DENSITY snapshots
   *      from at least one option. Step-after with 2-3 points looks
   *      like a diagram, not a trend. Five is the minimum for the
   *      shape to read as a real chart.
   *
   * ALL is always shown when there's any chartable data. New polls
   * show only ALL until they earn shorter ranges; mature polls earn
   * 6H, 1D, 1W, 1M as the data span grows. */
  const availableRanges = useMemo(() => {
    const set = new Set<Range>()
    const MIN_DENSITY = 5

    const allDates = allOptions.flatMap((o) => o.series.map((p) => +p.date))
    if (allDates.length < 2) {
      if (allDates.length >= 1) set.add('ALL')
      return set
    }
    const oldest = Math.min(...allDates)
    const newest = Math.max(...allDates)
    const dataSpanMs = Math.max(0, newest - oldest)

    for (const r of RANGES) {
      if (r === 'ALL') {
        if (allOptions.some((o) => o.series.length >= 2)) set.add(r)
        continue
      }
      const rangeMs = RANGE_MS[r]
      /* Strict gate: the data must cover the full requested window.
       * 1W needs 7 days, 1M needs 30. No fake pills. */
      if (dataSpanMs < rangeMs) continue
      const cutoff = now - rangeMs
      const ok = allOptions.some(
        (o) => o.series.filter((p) => p.date.getTime() >= cutoff).length >= MIN_DENSITY,
      )
      if (ok) set.add(r)
    }
    return set
  }, [allOptions, now])

  // Effective range = the user's pick if it has data, otherwise fall back
  // through the largest-window order. Derived (not stored) so we don't violate
  // the set-state-in-effect rule.
  const activeRange: Range = useMemo(() => {
    if (availableRanges.has(userRange)) return userRange
    const fallbackOrder: Range[] = ['1M', '1W', '1D', '6H', '1H', 'ALL']
    for (const r of fallbackOrder) {
      if (availableRanges.has(r)) return r
    }
    return userRange
  }, [availableRanges, userRange])

  /* Binary "yes/no" polls collapse to a single line. The two options
   * always sum to 100, so plotting both is just a mirror — visual
   * noise. Kalshi handles binary markets the same way (they show
   * the "Yes" probability only). For 3+ options we keep all lines.
   *
   * We always plot the FIRST option regardless of which side leads,
   * matching Kalshi's "Yes line stays Yes" behavior. The other side
   * is implied from the Cast Your Vote panel beside the chart. */
  const isBinary = optionNames.length === 2
  const visibleOptions: Option[] = useMemo(() => {
    return isBinary ? allOptions.slice(0, 1) : allOptions
  }, [allOptions, isBinary])

  const filteredOptions: Option[] = useMemo(() => {
    if (activeRange === 'ALL') return visibleOptions
    const cutoff = now - RANGE_MS[activeRange]
    return visibleOptions.map((opt) => ({
      ...opt,
      series: opt.series.filter((p) => p.date.getTime() >= cutoff),
    }))
  }, [visibleOptions, activeRange, now])

  const hasChartableData = useMemo(
    () => visibleOptions.some((o) => o.series.length >= 2),
    [visibleOptions],
  )

  const barOptions = useMemo(
    () =>
      optionNames.map((name, i) => {
        const opt = allOptions.find((o) => o.id === name)
        const last = opt?.series[opt.series.length - 1]
        return {
          name,
          percentage: last
            ? Math.round(last.value)
            : Math.round(100 / Math.max(optionNames.length, 1)),
          color: CHART_COLORS[i % CHART_COLORS.length] || '#22c55e',
        }
      }),
    [allOptions, optionNames],
  )

  if (!hasChartableData) return <OptionBars options={barOptions} />

  /* Snapshot count for the active range. This is the *real* signal that
   * tells the user "1H is showing fewer points than 1M" — without it,
   * two visually-similar lines feel like the same data. We sum across
   * all options so the count reflects the total density in the window. */
  const visibleSnapshotCount = filteredOptions.reduce((sum, o) => sum + o.series.length, 0)
  const optionCount = Math.max(1, filteredOptions.length)
  const snapshotsPerOption = Math.round(visibleSnapshotCount / optionCount)
  const rangeLabel: Record<Range, string> = {
    '1H': 'last hour',
    '6H': 'last 6 hours',
    '1D': 'last 24 hours',
    '1W': 'last 7 days',
    '1M': 'last 30 days',
    ALL: 'all time',
  }

  return (
    <div>
      {/* Only render the pills that have meaningful data. A new poll
       * with 5 hours of activity will see just 1H, 6H, ALL — no
       * "1W" or "1M" buttons leading nowhere. */}
      <div className="flex justify-end items-center gap-1 mb-3">
        {RANGES.filter((r) => availableRanges.has(r)).map((r) => {
          const active = activeRange === r
          return (
            <button
              key={r}
              onClick={() => setUserRange(r)}
              className={cn(
                'px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors',
                '[font-variant-numeric:tabular-nums]',
                active
                  ? 'bg-bg-tertiary text-text'
                  : 'text-text-tertiary hover:text-text hover:bg-bg-tertiary/60 cursor-pointer',
              )}
            >
              {r}
            </button>
          )
        })}
      </div>
      <ParentSize debounceTime={50}>
        {({ width: w }) =>
          w > 0 ? (
            <ChartInner
              width={w}
              height={height}
              options={filteredOptions}
              activeRange={activeRange}
              now={now}
            />
          ) : null
        }
      </ParentSize>
      {/* Density readout — confirms the timeframe filter is working
          and gives visible feedback that switching pills actually
          changed which data you're looking at.
          The right-hand side explains the line count: a binary poll
          shows one line because the other side is strictly 100% minus
          this one (drawing both is just a mirror). Multi-option polls
          show every line because there's no inverse relationship. */}
      <div className="flex items-center justify-between gap-3 mt-2 px-1 text-[11px] text-text-tertiary tabular-nums">
        <span>
          {snapshotsPerOption} snapshot{snapshotsPerOption === 1 ? '' : 's'} · {rangeLabel[activeRange]}
        </span>
        <span className="text-text-faint truncate max-w-[60%] text-right">
          {isBinary
            ? `${shortOptionLabel(optionNames[0] ?? '')} line · ${shortOptionLabel(optionNames[1] ?? '')} is the inverse`
            : `${filteredOptions.length} options compared`}
        </span>
      </div>
    </div>
  )
}

/* Shortens long option names for the legend. Polls phrased
 * "Yes, it weakens…" / "No, it risks…" collapse cleanly to "Yes" /
 * "No" by taking the segment before the first comma. Otherwise we
 * truncate at 18 characters with an ellipsis so the legend never
 * wraps or overflows. */
function shortOptionLabel(name: string): string {
  const c = name.indexOf(',')
  if (c > 0 && c <= 20) return name.slice(0, c).trim()
  return name.length > 18 ? `${name.slice(0, 17).trim()}…` : name
}
