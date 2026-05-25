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

/* X-axis tick labels are now picked by the visible window's actual
 * span (see xTickLabels memo in ChartInner) rather than by which pill
 * is active. That decouples the formatting from the user's selection
 * — a 6-hour ALL view of a brand-new poll formats the same as the 6H
 * pill on a mature poll. The per-range constant is no longer needed. */

/* The right margin reserves space for two visual elements stacked
 * horizontally past the chart edge: the y-axis tick labels (e.g.
 * "86%") and the live current-value pill anchored to the line's
 * right endpoint. 60px gives both room without collision. */
const MARGIN = { top: 28, right: 60, bottom: 28, left: 8 }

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
  const [pathLength, setPathLength] = useState(0)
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

  // Spring for the draw-in stroke-dashoffset, driven imperatively so it only
  // fires once after the path has been measured (the literal `from: pathLength`
  // pattern doesn't work because pathLength is 0 on the render that creates
  // the spring).
  const [drawIn, drawApi] = useSpring(() => ({ offset: 0 }), [])

  useEffect(() => {
    if (!pathRef.current) return
    const len = pathRef.current.getTotalLength()
    setPathLength(len)
    if (!drawnRef.current && len > 0) {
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
    } else if (drawnRef.current) {
      /* Range/data change after the initial draw: snap the dashoffset
       * to 0 so the line is fully visible. Without this, a path-length
       * change would leave the stroke partially clipped by the stale
       * stroke-dasharray value. */
      drawApi.set({ offset: 0 })
    }
  }, [d, delay, drawApi])

  /* The previous implementation tweened the path's `d` attribute on
   * range changes via useSpring({ d }). react-spring requires both
   * keyframes to have the same arity (segment count), so any time
   * the new path had a different number of moveto/lineto segments
   * — switching pills, swapping options, the binary-collapse — it
   * would throw "The arity of each 'output' value must be equal"
   * and crash the whole chart. We drop the morph and snap directly
   * to the new `d`. The stroke-dashoffset draw-in still animates,
   * so range changes still feel intentional. */

  // Spring on the after-hover segment's opacity so it fades in/out smoothly
  // (120ms each way) instead of popping when the user enters/leaves.
  const fade = useSpring({
    opacity: hovering ? 0.3 : 0,
    config: { duration: 120 },
  })

  if (data.length < 2) return null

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
        strokeDasharray={pathLength}
        strokeDashoffset={drawIn.offset as unknown as number}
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
   * colors since direction loses meaning when stacked. */
  const processedOptions = useMemo(() => {
    const downsampled = options.map((opt) => ({
      ...opt,
      series: downsamplePoints(opt.series, 400),
    }))
    if (downsampled.length !== 1) return downsampled
    const series = downsampled[0]!.series
    if (series.length < 2) return downsampled
    const first = series[0]!.value
    const last = series[series.length - 1]!.value
    const directional = last < first - 0.1
      ? '#ef4444' /* red */
      : '#22c55e' /* green (also covers flat) */
    return [{ ...downsampled[0]!, color: directional }]
  }, [options])

  const innerWidth = Math.max(0, width - MARGIN.left - MARGIN.right)
  const innerHeight = Math.max(0, height - MARGIN.top - MARGIN.bottom)

  /* xDomain is range-anchored on the right edge to `now`, regardless
   * of when the last snapshot landed. Every visible window — ALL
   * included — terminates at the present moment, so the synthetic
   * endpoint appended in allOptionsWithEndpoint always renders inside
   * the chart area rather than getting clipped past the right edge.
   *
   * - For ALL: left edge = first real snapshot, right edge = now.
   *   The line stretches edge-to-edge with no left-side floating gap.
   * - For 1H / 6H / 1D / 1W / 1M: domain = [now - rangeMs, now], so
   *   sparse polls legitimately show empty space on the left ("we
   *   don't have data going back that far yet") instead of cheating
   *   by stretching the line to fill the window.
   *
   * Edge case: if the computed domain has zero width (single snapshot,
   * synthetic endpoint at the same millisecond), pad by 1s either side
   * so scaleTime doesn't crash on a degenerate domain. */
  const xDomain = useMemo<[Date, Date] | null>(() => {
    const allDates = processedOptions.flatMap((o) => o.series.map((p) => p.date))
    if (allDates.length === 0) return null

    if (activeRange === 'ALL') {
      const firstMs = Math.min(...allDates.map((d) => +d))
      const lastMs = now
      if (lastMs - firstMs < 1000) return [new Date(firstMs - 1000), new Date(lastMs + 1000)]
      return [new Date(firstMs), new Date(lastMs)]
    }

    const end = new Date(now)
    const start = new Date(now - RANGE_MS[activeRange])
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

  /* X-axis tick labels picked by the actual visible-window span,
   * not the active pill. Same data → same formatting regardless of
   * how the user got there. Consecutive identical labels (e.g. two
   * ticks both falling in "May") are blanked rather than stacked. */
  const xTickLabels = useMemo(() => {
    const empty = { values: [] as Date[], byMs: new Map<number, string>() }
    if (!xDomain) return empty
    const windowMs = +xDomain[1] - +xDomain[0]
    const fmt =
      windowMs <= 12 * 3_600_000 ? 'h:mm a' :
      windowMs <= 48 * 3_600_000 ? 'MMM d, h a' :
      windowMs <= 31 * 86_400_000 ? 'MMM d' :
      windowMs <= 365 * 86_400_000 ? 'MMM' :
      'MMM yyyy'
    const ticks = xScale.ticks(5)
    const seen = new Set<string>()
    const byMs = new Map<number, string>()
    for (const t of ticks) {
      const lbl = format(t, fmt)
      if (seen.has(lbl)) {
        byMs.set(+t, '')
      } else {
        seen.add(lbl)
        byMs.set(+t, lbl)
      }
    }
    return { values: ticks, byMs }
  }, [xScale, xDomain])

  /* Current-value endpoints — one per visible line. Each pill is
   * pushed down at least 22px from the one above so two near-identical
   * lines don't stack their labels on top of each other. The dot
   * itself always stays at the true y; only the pill nudges. */
  const endpoints = useMemo(() => {
    const raw = processedOptions
      .map((opt) => {
        const series = opt.series
        if (series.length === 0) return null
        const last = series[series.length - 1]!
        return {
          id: opt.id,
          color: opt.color,
          value: last.value,
          x: xScale(last.date),
          y: yScale(last.value),
          pillY: yScale(last.value),
        }
      })
      .filter((e): e is NonNullable<typeof e> => e !== null)
    raw.sort((a, b) => a.pillY - b.pillY)
    for (let i = 1; i < raw.length; i++) {
      const cur = raw[i]!
      const prev = raw[i - 1]!
      if (cur.pillY - prev.pillY < 22) cur.pillY = prev.pillY + 22
    }
    return raw
  }, [processedOptions, xScale, yScale])

  /* Y-axis tick values, with any tick within 14px of a current-value
   * pill suppressed so the pill text never overlaps a tick label. */
  const yTickValues = useMemo(() => {
    const all = yScale.ticks(4)
    if (endpoints.length === 0) return all
    return all.filter((t) => {
      const ty = yScale(t)
      return !endpoints.some((e) => Math.abs(ty - e.pillY) < 14)
    })
  }, [yScale, endpoints])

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
          numTicks={4}
          stroke="var(--saut-border-subtle, rgba(0,0,0,0.05))"
          strokeWidth={1}
        />

        <AxisRight
          left={innerWidth}
          scale={yScale}
          tickValues={yTickValues}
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

        <AxisBottom
          top={innerHeight}
          scale={xScale}
          tickValues={xTickLabels.values}
          tickFormat={(d) => xTickLabels.byMs.get(+(d as Date)) ?? ''}
          hideAxisLine
          hideTicks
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

        {/* Current-value markers: a dot anchored to each line's right
            endpoint (the synthetic `now` point) and a colour-filled
            pill in the reserved right margin showing the latest value.
            Drawn after the lines so the dot sits on top of any
            terminal stroke segment; drawn before the hover overlay so
            the hover lockup wins when both are visible. */}
        {endpoints.map((ep) => (
          <g key={`endpoint-${ep.id}`} pointerEvents="none">
            <circle
              cx={ep.x}
              cy={ep.y}
              r={3.5}
              fill={ep.color}
              stroke="var(--saut-bg, #ffffff)"
              strokeWidth={1.5}
            />
            <g transform={`translate(${ep.x + 6}, ${ep.pillY})`}>
              <rect
                x={0}
                y={-9}
                width={46}
                height={18}
                rx={4}
                fill={ep.color}
              />
              <text
                x={23}
                y={4}
                fontSize={11}
                fontWeight={600}
                fill="#ffffff"
                textAnchor="middle"
                style={{ fontVariantNumeric: 'tabular-nums' }}
              >
                {ep.value.toFixed(1)}%
              </text>
            </g>
          </g>
        ))}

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
   * we have. Three gates per range, all of which must pass:
   *
   *   1. The poll's total data span must be at least as long as half
   *      the range. A 5-hour-old poll has no business showing a
   *      "1M" pill — that view would be 99% empty space and 1% line.
   *
   *   2. The rolling window must contain at least MIN_DENSITY
   *      snapshots from at least one option. A step-after chart
   *      drawn with 2-3 points looks brutal — two horizontal blocks
   *      and a single vertical jump, nothing visually informative.
   *      Five is the minimum for a step chart to read like a chart
   *      instead of a diagram.
   *
   *   3. (implicit, pre-existing) The series must have ≥2 points so
   *      d3-shape has something to interpolate.
   *
   * ALL is always shown when there's any chartable data. The pills
   * thin out automatically — new polls show only ALL until they
   * earn the shorter ranges, mature polls earn 6H once they're
   * dense enough, and so on. The user's stated mental model exactly:
   * "some will have 1 week, some will have 1 month, depending". */
  const availableRanges = useMemo(() => {
    const set = new Set<Range>()
    const MIN_DENSITY = 5

    /* Compute total data span across all options. */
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
      if (dataSpanMs < rangeMs / 2) continue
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

  /* Extend each option's series to `now` with a synthetic flat-hold
   * point at the last known value. Without this, the line ended at
   * whenever the latest snapshot landed and left a gap to the right
   * edge — the "floating dot" Kalshi explicitly avoids. With the
   * appended point, curveStepAfter draws a clean horizontal segment
   * holding the last value all the way to the present, and the
   * current-value dot at the line's right end actually sits on the
   * line.
   *
   * `allOptions` (without the synthetic point) is still used for
   * data-density measurement so the pill-availability gate and the
   * footer counters aren't inflated by this purely visual point. */
  const allOptionsWithEndpoint: Option[] = useMemo(() => {
    return allOptions.map((opt) => {
      if (opt.series.length === 0) return opt
      const last = opt.series[opt.series.length - 1]!
      if (+last.date >= now - 1000) return opt
      return {
        ...opt,
        series: [...opt.series, { date: new Date(now), value: last.value }],
      }
    })
  }, [allOptions, now])

  const visibleOptions: Option[] = useMemo(() => {
    return isBinary ? allOptionsWithEndpoint.slice(0, 1) : allOptionsWithEndpoint
  }, [allOptionsWithEndpoint, isBinary])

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

  /* Snapshot count for the active range. We count from `allOptions`
   * (the unmodified series) rather than `filteredOptions` so the
   * synthetic line-extends-to-now endpoint doesn't inflate the
   * displayed density by 1. */
  const snapshotsPerOption = (() => {
    if (allOptions.length === 0) return 0
    const cutoff = activeRange === 'ALL' ? -Infinity : now - RANGE_MS[activeRange]
    return allOptions[0]!.series.filter((p) => +p.date >= cutoff).length
  })()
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
