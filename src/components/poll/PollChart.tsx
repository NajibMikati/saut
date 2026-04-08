'use client'

import { useState, useMemo, useEffect, useCallback, useRef } from 'react'
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts'
import { motion } from 'framer-motion'
import type { PollTrend } from '@/types'
import { Maximize2, X as XIcon, GitCompare } from 'lucide-react'

export const CHART_COLORS = ['#22c55e', '#64748b', '#f97316', '#8b5cf6', '#06b6d4', '#ec4899']

type TimeRange = '6H' | '1D' | '1W' | '1M' | '1Y' | 'ALL'
const RANGES: TimeRange[] = ['6H', '1D', '1W', '1M', '1Y', 'ALL']
const RANGE_MS: Record<TimeRange, number> = {
  '6H': 6 * 3600_000,
  '1D': 24 * 3600_000,
  '1W': 7 * 24 * 3600_000,
  '1M': 30 * 24 * 3600_000,
  '1Y': 365 * 24 * 3600_000,
  ALL: Infinity,
}

type Row = Record<string, unknown> & { ts: number }

interface PollChartProps {
  trends: PollTrend[]
  optionNames: string[]
  height?: number
  expanded?: boolean
  showControls?: boolean
}

function deduplicateByDay(data: Row[], names: string[]): Row[] {
  const byDay = new Map<string, Row>()
  for (const row of data) {
    const key = new Date(row.ts).toISOString().slice(0, 10)
    const ex = byDay.get(key)
    if (!ex || row.ts > ex.ts) {
      byDay.set(key, row)
    } else {
      for (const n of names) if (ex[n] == null && row[n] != null) ex[n] = row[n]
    }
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

function ChartTooltip({ active, payload, label, spanDays }: {
  active?: boolean
  payload?: Array<{ name: string; value: number; color: string }>
  label?: number
  spanDays: number
}) {
  if (!active || !payload?.length || !label) return null
  const d = new Date(label)
  let dateStr: string
  if (spanDays < 2) dateStr = d.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
  else if (spanDays < 365) dateStr = d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
  else dateStr = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })

  const sorted = [...payload].sort((a, b) => (b.value ?? 0) - (a.value ?? 0))

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-100 dark:border-gray-700 p-3 min-w-[160px]">
      <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">{dateStr}</p>
      {sorted.map(entry => (
        <div key={entry.name} className="flex items-center gap-2 py-0.5">
          <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: entry.color }} />
          <span className="text-xs text-gray-500 dark:text-gray-400 flex-1 truncate max-w-[140px]">
            {entry.name.length > 22 ? entry.name.slice(0, 22) + '\u2026' : entry.name}
          </span>
          <span className="text-sm font-semibold text-text tabular-nums">{entry.value?.toFixed(1)}%</span>
        </div>
      ))}
    </div>
  )
}

export function PollChart({ trends, optionNames, height = 400, expanded = false, showControls = false }: PollChartProps) {
  const [range, setRange] = useState<TimeRange>('ALL')
  const [mounted, setMounted] = useState(false)
  const [highlighted, setHighlighted] = useState<string | null>(null)
  const [compare, setCompare] = useState(false)
  const [fullscreen, setFullscreen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => { setMounted(true) }, [])

  const singleOption = optionNames.length === 1

  const allData: Row[] = useMemo(() => {
    const snaps = [...new Set(trends.map(t => t.snapshot_at))].sort()
    const raw: Row[] = snaps.map(ts => {
      const row: Row = { ts: new Date(ts).getTime() }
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
    for (const n of optionNames) base[n] = (rawData[0]![n] as number) || 0
    return rawData.map(row => {
      const nr: Row = { ts: row.ts }
      for (const n of optionNames) nr[n] = ((row[n] as number) || 0) - (base[n] || 0)
      return nr
    })
  }, [rawData, optionNames, compare])

  const spanMs = data.length > 1 ? data[data.length - 1]!.ts - data[0]!.ts : 0
  const spanDays = spanMs / 86_400_000

  const formatTick = useCallback((ts: number) => {
    const d = new Date(ts)
    if (spanDays < 1) return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
    if (spanDays < 7) return d.toLocaleDateString('en-US', { weekday: 'short' })
    if (spanDays < 90) return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
    if (spanDays < 365) return d.toLocaleDateString('en-US', { month: 'short' })
    return d.toLocaleDateString('en-US', { month: 'short', year: '2-digit' })
  }, [spanDays])

  const tickCount = spanDays < 1 ? 5 : spanDays < 7 ? 7 : 6

  if (!mounted) return <div style={{ width: '100%', height }} />

  const barOptions = optionNames.map((name, i) => {
    const last = allData.length > 0 ? allData[allData.length - 1]! : null
    return {
      name,
      percentage: last ? (last[name] as number ?? 0) : Math.round(100 / optionNames.length),
      color: CHART_COLORS[i % CHART_COLORS.length] || '#22c55e',
    }
  })

  if (!chartWorthy) return <OptionBars options={barOptions} />

  const yDomain: [number | string, number | string] = compare ? ['auto', 'auto'] : [0, 100]
  const yTicks = compare ? undefined : [0, 25, 50, 75, 100]

  const gradIdSuffix = expanded ? '-exp' : ''

  function renderLegend() {
    if (optionNames.length <= 1) return null
    return (
      <div className="flex flex-wrap items-center gap-x-6 gap-y-1 mb-3">
        {optionNames.map((name, i) => {
          const color = CHART_COLORS[i % CHART_COLORS.length]!
          const last = data[data.length - 1]
          const val = last ? (last[name] as number) : null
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

  function renderChart(h: number) {
    return (
      <ResponsiveContainer width="100%" height={h}>
        <AreaChart data={data} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
          <defs>
            {optionNames.map((name, i) => {
              const color = singleOption ? CHART_COLORS[0]! : CHART_COLORS[i % CHART_COLORS.length]!
              return (
                <linearGradient key={name} id={`poll-grad-${i}${gradIdSuffix}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={color} stopOpacity={0.2} />
                  <stop offset="100%" stopColor={color} stopOpacity={0} />
                </linearGradient>
              )
            })}
          </defs>
          <CartesianGrid horizontal vertical={false} strokeDasharray="4 4" stroke="var(--saut-border, #e5e7eb)" strokeOpacity={0.6} />
          <XAxis
            dataKey="ts" type="number" domain={['dataMin', 'dataMax']}
            tickFormatter={formatTick} tickCount={tickCount}
            stroke="var(--saut-text-muted, #9ca3af)" fontSize={11}
            tickLine={false} axisLine={false} dy={8}
          />
          <YAxis
            stroke="var(--saut-text-muted, #9ca3af)" fontSize={11}
            domain={yDomain} ticks={yTicks}
            tickLine={false} axisLine={false}
            tickFormatter={(v: number) => compare ? `${v >= 0 ? '+' : ''}${v.toFixed(0)}pp` : `${v}%`}
            width={compare ? 50 : 40}
          />
          <Tooltip
            content={<ChartTooltip spanDays={spanDays} />}
            wrapperStyle={{ outline: 'none', border: 'none', background: 'none', boxShadow: 'none', zIndex: 10 }}
            cursor={{ stroke: 'var(--saut-text-faint, #d1d5db)', strokeWidth: 1, strokeDasharray: '4 4' }}
            isAnimationActive={false}
          />
          {optionNames.map((name, i) => {
            const color = singleOption ? CHART_COLORS[0]! : CHART_COLORS[i % CHART_COLORS.length]!
            const dimmed = highlighted !== null && highlighted !== name
            return (
              <Area
                key={name} type="monotone" dataKey={name}
                stroke={color} strokeWidth={2}
                fill={`url(#poll-grad-${i}${gradIdSuffix})`}
                dot={false}
                activeDot={{ r: 4, strokeWidth: 2, stroke: 'var(--saut-bg, #ffffff)', fill: color }}
                strokeOpacity={dimmed ? 0.2 : 1}
                fillOpacity={dimmed ? 0.05 : 1}
                animationDuration={300}
              />
            )
          })}
        </AreaChart>
      </ResponsiveContainer>
    )
  }

  function renderRangeSelector() {
    return (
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
  }

  return (
    <div ref={containerRef}>
      {showControls && (
        <div className="flex items-center justify-end gap-2 mb-3">
          <button
            onClick={() => setCompare(!compare)}
            className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-md border transition-colors cursor-pointer ${
              compare ? 'bg-bg-tertiary border-border text-text' : 'border-border text-text-tertiary hover:text-text'
            }`}
          >
            <GitCompare className="w-3.5 h-3.5" />
            Compare
          </button>
          <button
            onClick={() => setFullscreen(true)}
            className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-md border border-border text-text-tertiary hover:text-text transition-colors cursor-pointer"
          >
            <Maximize2 className="w-3.5 h-3.5" />
            Fullscreen
          </button>
        </div>
      )}

      {renderLegend()}
      {renderChart(height)}
      {renderRangeSelector()}

      {fullscreen && (
        <div className="fixed inset-0 z-50 bg-bg flex flex-col">
          <div className="flex items-center justify-between px-6 py-4 border-b border-border">
            <span className="text-base font-semibold text-text">Sentiment Chart</span>
            <button onClick={() => setFullscreen(false)} className="p-2 rounded-lg hover:bg-bg-tertiary transition-colors cursor-pointer">
              <XIcon className="w-5 h-5 text-text-tertiary" />
            </button>
          </div>
          <div className="flex-1 p-6 overflow-hidden flex flex-col">
            <div className="flex items-center justify-end gap-2 mb-4">
              <button
                onClick={() => setCompare(!compare)}
                className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-md border transition-colors cursor-pointer ${
                  compare ? 'bg-bg-tertiary border-border text-text' : 'border-border text-text-tertiary hover:text-text'
                }`}
              >
                <GitCompare className="w-3.5 h-3.5" />
                Compare
              </button>
            </div>
            {renderLegend()}
            <div className="flex-1 min-h-0">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
                  <defs>
                    {optionNames.map((name, i) => {
                      const color = singleOption ? CHART_COLORS[0]! : CHART_COLORS[i % CHART_COLORS.length]!
                      return (
                        <linearGradient key={name} id={`poll-grad-${i}-fs`} x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor={color} stopOpacity={0.2} />
                          <stop offset="100%" stopColor={color} stopOpacity={0} />
                        </linearGradient>
                      )
                    })}
                  </defs>
                  <CartesianGrid horizontal vertical={false} strokeDasharray="4 4" stroke="var(--saut-border, #e5e7eb)" strokeOpacity={0.6} />
                  <XAxis dataKey="ts" type="number" domain={['dataMin', 'dataMax']} tickFormatter={formatTick} tickCount={tickCount} stroke="var(--saut-text-muted)" fontSize={11} tickLine={false} axisLine={false} dy={8} />
                  <YAxis stroke="var(--saut-text-muted)" fontSize={11} domain={yDomain} ticks={yTicks} tickLine={false} axisLine={false} tickFormatter={(v: number) => compare ? `${v >= 0 ? '+' : ''}${v.toFixed(0)}pp` : `${v}%`} width={compare ? 50 : 40} />
                  <Tooltip content={<ChartTooltip spanDays={spanDays} />} wrapperStyle={{ outline: 'none', border: 'none', background: 'none', boxShadow: 'none', zIndex: 10 }} cursor={{ stroke: 'var(--saut-text-faint)', strokeWidth: 1, strokeDasharray: '4 4' }} isAnimationActive={false} />
                  {optionNames.map((name, i) => {
                    const color = singleOption ? CHART_COLORS[0]! : CHART_COLORS[i % CHART_COLORS.length]!
                    const dimmed = highlighted !== null && highlighted !== name
                    return (
                      <Area key={name} type="monotone" dataKey={name} stroke={color} strokeWidth={2} fill={`url(#poll-grad-${i}-fs)`} dot={false} activeDot={{ r: 4, strokeWidth: 2, stroke: 'var(--saut-bg)', fill: color }} strokeOpacity={dimmed ? 0.2 : 1} fillOpacity={dimmed ? 0.05 : 1} animationDuration={300} />
                    )
                  })}
                </AreaChart>
              </ResponsiveContainer>
            </div>
            {renderRangeSelector()}
          </div>
        </div>
      )}
    </div>
  )
}
