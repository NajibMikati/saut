'use client'

import { useState, useMemo, useCallback, useRef, useEffect } from 'react'
import { Group } from '@visx/group'
import { AreaClosed, LinePath, Bar } from '@visx/shape'
import { scaleLinear, scaleTime } from '@visx/scale'
import { AxisBottom, AxisRight } from '@visx/axis'
import { GridRows } from '@visx/grid'
import { curveMonotoneX } from '@visx/curve'
import { useTooltip, TooltipWithBounds } from '@visx/tooltip'
import { localPoint } from '@visx/event'
import { ParentSize } from '@visx/responsive'
import { motion } from 'framer-motion'
import { Maximize2, X as XIcon, GitCompare } from 'lucide-react'
import type { PollTrend } from '@/types'

export const CHART_COLORS = ['#22c55e', '#64748b', '#f97316', '#8b5cf6', '#06b6d4', '#ec4899']

type TimeRange = '6H' | '1D' | '1W' | '1M' | '1Y' | 'ALL'
const RANGES: TimeRange[] = ['6H', '1D', '1W', '1M', '1Y', 'ALL']
const RANGE_MS: Record<TimeRange, number> = {
  '6H': 6 * 3600_000, '1D': 86_400_000, '1W': 7 * 86_400_000,
  '1M': 30 * 86_400_000, '1Y': 365 * 86_400_000, ALL: Infinity,
}

type Row = { ts: number } & Record<string, number>

interface PollChartProps {
  trends: PollTrend[]
  optionNames: string[]
  height?: number
  expanded?: boolean
  showControls?: boolean
}

interface TooltipData {
  time: number
  values: { name: string; value: number; color: string }[]
}

const MARGIN_DEFAULT = { top: 16, right: 56, bottom: 32, left: 12 }
const MARGIN_SMALL = { top: 12, right: 44, bottom: 28, left: 8 }

function deduplicateByDay(data: Row[], names: string[]): Row[] {
  const byDay = new Map<string, Row>()
  for (const row of data) {
    const key = new Date(row.ts).toISOString().slice(0, 10)
    const ex = byDay.get(key)
    if (!ex || row.ts > ex.ts) byDay.set(key, { ...row })
    else { for (const n of names) if (ex[n] == null && row[n] != null) ex[n] = row[n] }
  }
  return [...byDay.values()].sort((a, b) => a.ts - b.ts)
}

function isChartWorthy(data: Row[], names: string[]): boolean {
  if (data.length < 3) return false
  if (data[data.length - 1]!.ts - data[0]!.ts < 20 * 3600_000) return false
  for (const n of names) {
    for (let i = 1; i < data.length; i++) {
      const p = data[i - 1]![n] as number | undefined
      const c = data[i]![n] as number | undefined
      if (p != null && c != null && Math.abs(c - p) > 2) return true
    }
  }
  return false
}

function formatAxisDate(ts: number, spanDays: number): string {
  const d = new Date(ts)
  if (spanDays < 1) return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
  if (spanDays < 7) return d.toLocaleDateString('en-US', { weekday: 'short' })
  if (spanDays < 90) return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  if (spanDays < 365) return d.toLocaleDateString('en-US', { month: 'short' })
  return d.toLocaleDateString('en-US', { month: 'short', year: '2-digit' })
}

function formatTooltipDate(ts: number): string {
  const d = new Date(ts)
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) +
    ' \u00B7 ' + d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
}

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

function SentimentChart({
  data, optionNames, width, height, compare, highlighted, spanDays, singleOption,
}: {
  data: Row[]; optionNames: string[]; width: number; height: number
  compare: boolean; highlighted: string | null; spanDays: number; singleOption: boolean
}) {
  const { showTooltip, hideTooltip, tooltipData, tooltipLeft, tooltipTop, tooltipOpen } =
    useTooltip<TooltipData>()
  const svgRef = useRef<SVGSVGElement>(null)
  const MARGIN = width < 400 ? MARGIN_SMALL : MARGIN_DEFAULT

  const innerWidth = width - MARGIN.left - MARGIN.right
  const innerHeight = height - MARGIN.top - MARGIN.bottom

  const xScale = useMemo(() =>
    scaleTime({ domain: [new Date(data[0]?.ts ?? 0), new Date(data[data.length - 1]?.ts ?? 0)], range: [0, innerWidth] }),
    [data, innerWidth]
  )

  const yDomain: [number, number] = useMemo(() => {
    if (!compare) return [0, 100]
    let min = 0, max = 0
    for (const row of data) for (const n of optionNames) {
      const v = row[n]
      if (v != null) { if (v < min) min = v; if (v > max) max = v }
    }
    return [Math.min(min, -5), Math.max(max, 5)]
  }, [data, optionNames, compare])

  const yScale = useMemo(() =>
    scaleLinear({ domain: yDomain, range: [innerHeight, 0], nice: true }),
    [yDomain, innerHeight]
  )

  const handleHover = useCallback((event: React.MouseEvent<SVGRectElement> | React.TouchEvent<SVGRectElement>) => {
    const pt = localPoint(event)
    if (!pt || data.length === 0) return
    const x = pt.x - MARGIN.left
    const time = xScale.invert(x).getTime()
    let closest = data[0]!
    let minDist = Infinity
    for (const d of data) {
      const dist = Math.abs(d.ts - time)
      if (dist < minDist) { minDist = dist; closest = d }
    }
    const values = optionNames.map((name, i) => ({
      name,
      value: closest[name] ?? 0,
      color: singleOption ? CHART_COLORS[0]! : CHART_COLORS[i % CHART_COLORS.length]!,
    })).sort((a, b) => b.value - a.value)

    showTooltip({
      tooltipData: { time: closest.ts, values },
      tooltipLeft: xScale(new Date(closest.ts)) + MARGIN.left,
      tooltipTop: pt.y,
    })
  }, [data, optionNames, xScale, showTooltip, singleOption])

  if (innerWidth <= 0 || innerHeight <= 0) return null

  const crosshairX = tooltipData ? xScale(new Date(tooltipData.time)) : 0

  return (
    <div className="relative" style={{ outline: 'none', WebkitTapHighlightColor: 'transparent', userSelect: 'none' }}>
      <svg ref={svgRef} width={width} height={height} style={{ touchAction: 'pan-y', outline: 'none' }}>
        <Group top={MARGIN.top} left={MARGIN.left}>
          <GridRows
            scale={yScale}
            width={innerWidth}
            stroke="var(--saut-border, rgba(0,0,0,0.1))"
            strokeWidth={1}
            strokeDasharray="1,4"
            numTicks={5}
          />

          {optionNames.map((name, i) => {
            const color = singleOption ? CHART_COLORS[0]! : CHART_COLORS[i % CHART_COLORS.length]!
            const dimmed = highlighted !== null && highlighted !== name
            const opacity = dimmed ? 0.12 : 1
            const fillOpacity = dimmed ? 0.03 : 0.15
            const gradId = `area-grad-${i}-${width}`
            const seriesData = data.filter(d => d[name] != null)

            return (
              <Group key={name}>
                <defs>
                  <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={color} stopOpacity={fillOpacity} />
                    <stop offset="100%" stopColor={color} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <AreaClosed
                  data={seriesData}
                  x={d => xScale(new Date(d.ts))}
                  y={d => yScale(d[name] ?? 0)}
                  yScale={yScale}
                  fill={`url(#${gradId})`}
                  curve={curveMonotoneX}
                  opacity={opacity}
                />
                <LinePath
                  data={seriesData}
                  x={d => xScale(new Date(d.ts))}
                  y={d => yScale(d[name] ?? 0)}
                  stroke={color}
                  strokeWidth={2}
                  curve={curveMonotoneX}
                  opacity={opacity}
                />
              </Group>
            )
          })}

          {/* Crosshair + dots */}
          {tooltipOpen && tooltipData && (
            <>
              <line
                x1={crosshairX} x2={crosshairX}
                y1={0} y2={innerHeight}
                stroke="var(--saut-text-faint, rgba(0,0,0,0.15))"
                strokeWidth={1}
                strokeDasharray="4 4"
                pointerEvents="none"
              />
              {tooltipData.values.map(v => (
                <circle
                  key={v.name}
                  cx={crosshairX}
                  cy={yScale(v.value)}
                  r={4}
                  fill={v.color}
                  stroke="var(--saut-bg, #ffffff)"
                  strokeWidth={2}
                  pointerEvents="none"
                />
              ))}
            </>
          )}

          <AxisBottom
            scale={xScale}
            top={innerHeight}
            stroke="transparent"
            tickStroke="transparent"
            numTicks={Math.min(6, data.length)}
            tickFormat={(d) => formatAxisDate((d as Date).getTime(), spanDays)}
            tickLabelProps={() => ({
              fill: 'var(--saut-text-muted, rgba(0,0,0,0.3))',
              fontSize: 11,
              textAnchor: 'middle' as const,
              dy: 8,
            })}
          />

          <AxisRight
            scale={yScale}
            left={innerWidth}
            stroke="transparent"
            tickStroke="transparent"
            numTicks={5}
            tickFormat={(v) => compare ? `${Number(v) >= 0 ? '+' : ''}${Number(v).toFixed(0)}pp` : `${v}%`}
            tickLabelProps={() => ({
              fill: 'var(--saut-text-muted, rgba(0,0,0,0.3))',
              fontSize: 11,
              textAnchor: 'start' as const,
              dx: 4,
              paintOrder: 'stroke',
              stroke: 'var(--saut-bg, #ffffff)',
              strokeWidth: 4,
            })}
          />

          {/* Invisible overlay for mouse events */}
          <Bar
            x={0} y={0}
            width={innerWidth} height={innerHeight}
            fill="transparent"
            onMouseMove={handleHover}
            onMouseLeave={hideTooltip}
            onTouchMove={handleHover}
            onTouchEnd={hideTooltip}
          />
        </Group>
      </svg>

      {tooltipOpen && tooltipData && (
        <TooltipWithBounds
          left={tooltipLeft}
          top={tooltipTop}
          unstyled
          applyPositionStyle
          className="pointer-events-none z-10"
        >
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-100 dark:border-gray-700 p-3 min-w-[160px]">
            <p className="text-xs text-gray-500 dark:text-gray-400 mb-1.5">{formatTooltipDate(tooltipData.time)}</p>
            {tooltipData.values.map(v => (
              <div key={v.name} className="flex items-center gap-2 py-0.5">
                <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: v.color }} />
                <span className="text-xs text-gray-500 dark:text-gray-400 flex-1 truncate max-w-[140px]">
                  {v.name.length > 24 ? v.name.slice(0, 24) + '\u2026' : v.name}
                </span>
                <span className="text-sm font-semibold text-text tabular-nums">{v.value.toFixed(1)}%</span>
              </div>
            ))}
          </div>
        </TooltipWithBounds>
      )}
    </div>
  )
}

export function PollChart({ trends, optionNames, height = 400, expanded = false, showControls = false }: PollChartProps) {
  const [range, setRange] = useState<TimeRange>('ALL')
  const [highlighted, setHighlighted] = useState<string | null>(null)
  const [compare, setCompare] = useState(false)
  const [fullscreen, setFullscreen] = useState(false)

  const singleOption = optionNames.length === 1

  const allData: Row[] = useMemo(() => {
    const snaps = [...new Set(trends.map(t => t.snapshot_at))].sort()
    const raw: Row[] = snaps.map(ts => {
      const row = { ts: new Date(ts).getTime() } as Row
      for (const t of trends) if (t.snapshot_at === ts) row[t.option_name] = t.percentage
      return row
    })
    return deduplicateByDay(raw, optionNames)
  }, [trends, optionNames])

  const rangeData = useMemo(() => {
    const result = {} as Record<TimeRange, Row[]>
    const now = Date.now()
    for (const r of RANGES) result[r] = r === 'ALL' ? allData : allData.filter(d => d.ts >= now - RANGE_MS[r])
    return result
  }, [allData])

  const availableRanges = useMemo(() => {
    const s = new Set<TimeRange>()
    for (const r of RANGES) if (rangeData[r].length >= 3) s.add(r)
    return s
  }, [rangeData])

  useEffect(() => {
    if (allData.length < 2) return
    const span = allData[allData.length - 1]!.ts - allData[0]!.ts
    const days = span / 86_400_000
    if (days >= 28 && availableRanges.has('1M')) setRange('1M')
    else if (days >= 7 && availableRanges.has('1W')) setRange('1W')
    else if (days >= 1 && availableRanges.has('1D')) setRange('1D')
    else setRange('ALL')
  }, [allData, availableRanges])

  const rawData = rangeData[range] ?? allData
  const chartWorthy = useMemo(() => isChartWorthy(rawData, optionNames), [rawData, optionNames])

  const data = useMemo(() => {
    if (!compare || rawData.length === 0) return rawData
    const base: Record<string, number> = {}
    for (const n of optionNames) base[n] = rawData[0]![n] || 0
    return rawData.map(row => {
      const nr = { ts: row.ts } as Row
      for (const n of optionNames) nr[n] = (row[n] || 0) - (base[n] || 0)
      return nr
    })
  }, [rawData, optionNames, compare])

  const spanMs = data.length > 1 ? data[data.length - 1]!.ts - data[0]!.ts : 0
  const spanDays = spanMs / 86_400_000

  const barOptions = optionNames.map((name, i) => {
    const last = allData.length > 0 ? allData[allData.length - 1]! : null
    return {
      name,
      percentage: last ? (last[name] ?? 0) : Math.round(100 / optionNames.length),
      color: CHART_COLORS[i % CHART_COLORS.length] || '#22c55e',
    }
  })

  if (!chartWorthy) return <OptionBars options={barOptions} />

  const renderLegend = () => {
    if (optionNames.length <= 1) return null
    return (
      <div className="flex flex-wrap items-center gap-x-6 gap-y-1 mb-3">
        {optionNames.map((name, i) => {
          const color = CHART_COLORS[i % CHART_COLORS.length]!
          const last = data[data.length - 1]
          const val = last ? last[name] : null
          const pctStr = val != null ? (compare ? (val >= 0 ? '+' : '') + val.toFixed(1) + 'pp' : val.toFixed(0) + '%') : ''
          const dimmed = highlighted !== null && highlighted !== name
          return (
            <button
              key={name}
              className="flex items-center gap-1.5 text-sm transition-opacity cursor-pointer"
              style={{ opacity: dimmed ? 0.3 : 1 }}
              onMouseEnter={() => setHighlighted(name)}
              onMouseLeave={() => setHighlighted(null)}
            >
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: color }} />
              <span className="text-text-secondary">{name.length > 25 ? name.slice(0, 25) + '\u2026' : name}</span>
              {pctStr && <span className="font-semibold text-text ml-0.5">{pctStr}</span>}
            </button>
          )
        })}
      </div>
    )
  }

  const renderRangeSelector = () => (
    <div className="flex items-center justify-end gap-0.5 mt-3">
      {RANGES.map(r => {
        const avail = availableRanges.has(r)
        const active = range === r
        return (
          <button
            key={r}
            onClick={() => avail && setRange(r)}
            disabled={!avail}
            className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
              active ? 'bg-bg-tertiary text-text' :
              avail ? 'text-text-tertiary hover:text-text cursor-pointer' :
              'text-text-faint opacity-40'
            }`}
          >
            {r}
          </button>
        )
      })}
    </div>
  )

  return (
    <div style={{ outline: 'none' }}>
      {showControls && (
        <div className="flex items-center justify-end gap-2 mb-3">
          <button
            onClick={() => setCompare(!compare)}
            className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-md border transition-colors cursor-pointer ${
              compare ? 'bg-bg-tertiary border-border text-text' : 'border-border text-text-tertiary hover:text-text'
            }`}
          >
            <GitCompare className="w-3.5 h-3.5" /> Normalize
          </button>
          <button
            onClick={() => setFullscreen(true)}
            className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-md border border-border text-text-tertiary hover:text-text transition-colors cursor-pointer"
          >
            <Maximize2 className="w-3.5 h-3.5" /> Fullscreen
          </button>
        </div>
      )}

      {renderLegend()}
      <ParentSize debounceTime={100}>
        {({ width: w }) => w > 0 ? (
          <SentimentChart
            data={data} optionNames={optionNames}
            width={w} height={height}
            compare={compare} highlighted={highlighted}
            spanDays={spanDays} singleOption={singleOption}
          />
        ) : null}
      </ParentSize>
      {renderRangeSelector()}

      {fullscreen && (
        <div className="fixed inset-0 z-50 bg-bg flex flex-col">
          <div className="flex items-center justify-between px-6 py-4 border-b border-border">
            <span className="text-base font-semibold text-text">Sentiment Chart</span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setCompare(!compare)}
                className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-md border transition-colors cursor-pointer ${
                  compare ? 'bg-bg-tertiary border-border text-text' : 'border-border text-text-tertiary hover:text-text'
                }`}
              >
                <GitCompare className="w-3.5 h-3.5" /> Normalize
              </button>
              <button onClick={() => setFullscreen(false)} className="p-2 rounded-lg hover:bg-bg-tertiary transition-colors cursor-pointer">
                <XIcon className="w-5 h-5 text-text-tertiary" />
              </button>
            </div>
          </div>
          <div className="flex-1 p-6 overflow-hidden flex flex-col">
            {renderLegend()}
            <div className="flex-1 min-h-0">
              <ParentSize debounceTime={100}>
                {({ width: w, height: h }) => w > 0 && h > 0 ? (
                  <SentimentChart
                    data={data} optionNames={optionNames}
                    width={w} height={h}
                    compare={compare} highlighted={highlighted}
                    spanDays={spanDays} singleOption={singleOption}
                  />
                ) : null}
              </ParentSize>
            </div>
            {renderRangeSelector()}
          </div>
        </div>
      )}
    </div>
  )
}
