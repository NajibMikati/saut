'use client'

import { useState, useMemo, useEffect, useCallback } from 'react'
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
} from 'recharts'
import { motion } from 'framer-motion'
import type { PollTrend } from '@/types'

type TimeRange = '6H' | '1D' | '1W' | '1M' | '1Y' | 'ALL'
const RANGES: TimeRange[] = ['6H', '1D', '1W', '1M', '1Y', 'ALL']

const RANGE_MS: Record<TimeRange, number> = {
  '6H': 6 * 3600_000,
  '1D': 24 * 3600_000,
  '1W': 7 * 24 * 3600_000,
  '1M': 30 * 24 * 3600_000,
  '1Y': 365 * 24 * 3600_000,
  'ALL': Infinity,
}

const CHART_COLORS = ['#16A34A', '#2563EB', '#D97706', '#7C3AED']

type Row = Record<string, unknown> & { ts: number }

interface TrendChartProps {
  trends: PollTrend[]
  optionNames: string[]
  height?: number
  showRangeSelector?: boolean
  accentColor?: string
}

/**
 * Check whether a slice of data has enough quality for a line chart:
 * - at least 3 distinct data points
 * - spans at least 20 hours
 * - at least one option changed by > 2pp between consecutive points
 */
function isChartWorthy(data: Row[], optionNames: string[]): boolean {
  if (data.length < 3) return false
  const spanMs = data[data.length - 1]!.ts - data[0]!.ts
  if (spanMs < 20 * 3600_000) return false

  for (const name of optionNames) {
    for (let i = 1; i < data.length; i++) {
      const prev = data[i - 1]![name] as number | undefined
      const curr = data[i]![name] as number | undefined
      if (prev != null && curr != null && Math.abs(curr - prev) > 2) return true
    }
  }
  return false
}

/**
 * Collapse multiple snapshots on the same calendar day into one (latest wins).
 * This prevents the chart from drawing flat lines between same-day data points.
 */
function deduplicateByDay(data: Row[], optionNames: string[]): Row[] {
  const byDay = new Map<string, Row>()
  for (const row of data) {
    const dayKey = new Date(row.ts).toISOString().slice(0, 10)
    const existing = byDay.get(dayKey)
    if (!existing || row.ts > existing.ts) {
      byDay.set(dayKey, row)
    } else {
      // Merge: fill in any missing option values from this row
      for (const name of optionNames) {
        if (existing[name] == null && row[name] != null) {
          existing[name] = row[name]
        }
      }
    }
  }
  return [...byDay.values()].sort((a, b) => a.ts - b.ts)
}

/* ─── Tooltip ─── */

function CustomTooltip({
  active,
  payload,
  label,
  spanDays,
}: {
  active?: boolean
  payload?: Array<{ name: string; value: number; color: string }>
  label?: number
  spanDays: number
}) {
  if (!active || !payload?.length || !label) return null

  const d = new Date(label)
  let dateStr: string
  if (spanDays < 2) {
    dateStr = d.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
  } else if (spanDays < 365) {
    dateStr = d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
  } else {
    dateStr = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
  }

  return (
    <div
      style={{
        backgroundColor: 'var(--saut-bg-secondary)',
        border: '1px solid var(--saut-border)',
        borderRadius: 8,
        padding: '8px 12px',
        boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
        minWidth: 140,
      }}
    >
      <p style={{ fontSize: 11, color: 'var(--saut-text-muted)', marginBottom: 6, margin: 0 }}>
        {dateStr}
      </p>
      {payload.map((entry) => (
        <div
          key={entry.name}
          style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '2px 0' }}
        >
          <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: entry.color, flexShrink: 0 }} />
          <span style={{ fontSize: 12, color: 'var(--saut-text-secondary)', flex: 1, lineHeight: 1.3 }}>
            {entry.name.length > 20 ? entry.name.slice(0, 20) + '…' : entry.name}
          </span>
          <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--saut-text)', fontVariantNumeric: 'tabular-nums' }}>
            {entry.value?.toFixed(1)}%
          </span>
        </div>
      ))}
    </div>
  )
}

/* ─── Stacked bar fallback ─── */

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
              <span className="text-[14px] font-semibold tabular-nums text-text w-[40px] text-right">{opt.percentage}%</span>
              <span className="text-[13px] text-text-secondary truncate">{opt.name}</span>
            </div>
          </div>
        ))}
      </div>
      <p className="text-[12px] text-text-tertiary mt-4">
        Trend chart available once sentiment shifts are detected
      </p>
    </div>
  )
}

/* ─── Main component ─── */

export function TrendChart({
  trends,
  optionNames,
  height = 240,
  showRangeSelector = true,
  accentColor,
}: TrendChartProps): React.ReactElement {
  const [range, setRange] = useState<TimeRange>('ALL')
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])

  const singleOption = optionNames.length === 1
  const primaryColor = accentColor ?? CHART_COLORS[0]

  // Build and deduplicate snapshot data
  const allData: Row[] = useMemo(() => {
    const snapshots = [...new Set(trends.map(t => t.snapshot_at))].sort()
    const raw: Row[] = snapshots.map(ts => {
      const row: Row = { ts: new Date(ts).getTime() }
      for (const t of trends) {
        if (t.snapshot_at === ts) row[t.option_name] = t.percentage
      }
      return row
    })
    return deduplicateByDay(raw, optionNames)
  }, [trends, optionNames])

  // Per-range data + chart-worthiness
  const rangeData = useMemo(() => {
    const result: Record<TimeRange, Row[]> = {} as Record<TimeRange, Row[]>
    const now = Date.now()
    for (const r of RANGES) {
      if (r === 'ALL') {
        result[r] = allData
      } else {
        const cutoff = now - RANGE_MS[r]
        result[r] = allData.filter(d => d.ts >= cutoff)
      }
    }
    return result
  }, [allData])

  // Which ranges are actually available (>= 3 data points within that window)
  const availableRanges = useMemo(() => {
    const set = new Set<TimeRange>()
    for (const r of RANGES) {
      if (rangeData[r].length >= 3) set.add(r)
    }
    return set
  }, [rangeData])

  // Auto-select best range on mount
  useEffect(() => {
    if (allData.length < 2) return
    const span = allData[allData.length - 1]!.ts - allData[0]!.ts
    const days = span / 86_400_000
    if (days >= 28 && availableRanges.has('1M')) setRange('1M')
    else if (days >= 7 && availableRanges.has('1W')) setRange('1W')
    else if (days >= 1 && availableRanges.has('1D')) setRange('1D')
    else setRange('ALL')
  }, [allData, availableRanges])

  const data = rangeData[range] ?? allData
  const chartWorthy = useMemo(() => isChartWorthy(data, optionNames), [data, optionNames])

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

  if (!mounted) {
    return <div style={{ width: '100%', height }} className="animate-pulse rounded-lg bg-bg-tertiary" />
  }

  // Build bars data from the latest snapshot
  const barOptions: { name: string; percentage: number; color: string }[] = optionNames.map((name, i) => {
    const lastPoint = allData.length > 0 ? allData[allData.length - 1]! : null
    return {
      name,
      percentage: lastPoint ? (lastPoint[name] as number ?? 0) : Math.round(100 / optionNames.length),
      color: (singleOption ? primaryColor : CHART_COLORS[i % CHART_COLORS.length]) || '#16A34A',
    }
  })

  // If current range data doesn't justify a chart, show bars
  if (!chartWorthy) {
    return <OptionBars options={barOptions} />
  }

  return (
    <div>
      <ResponsiveContainer width="100%" height={height}>
        <AreaChart data={data} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
          <defs>
            {optionNames.map((name, i) => {
              const color = singleOption ? primaryColor : CHART_COLORS[i % CHART_COLORS.length]
              return (
                <linearGradient key={name} id={`trend-grad-${i}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={color} stopOpacity={0.12} />
                  <stop offset="100%" stopColor={color} stopOpacity={0} />
                </linearGradient>
              )
            })}
          </defs>
          <XAxis
            dataKey="ts"
            type="number"
            domain={['dataMin', 'dataMax']}
            tickFormatter={formatTick}
            tickCount={tickCount}
            stroke="var(--saut-text-muted)"
            fontSize={11}
            tickLine={false}
            axisLine={false}
            dy={8}
          />
          <YAxis
            stroke="var(--saut-text-muted)"
            fontSize={11}
            domain={[0, 100]}
            ticks={[25, 50, 75]}
            tickLine={false}
            axisLine={false}
            tickFormatter={(v: number) => `${v}%`}
            width={40}
          />
          <Tooltip
            content={<CustomTooltip spanDays={spanDays} />}
            wrapperStyle={{ outline: 'none', border: 'none', background: 'none', boxShadow: 'none', zIndex: 10 }}
            cursor={{ stroke: 'var(--saut-text-faint)', strokeWidth: 1, strokeDasharray: '4 4' }}
          />
          {optionNames.map((name, i) => {
            const color = singleOption ? primaryColor : CHART_COLORS[i % CHART_COLORS.length]
            return (
              <Area
                key={name}
                type="monotone"
                dataKey={name}
                stroke={color}
                strokeWidth={2}
                fill={`url(#trend-grad-${i})`}
                dot={false}
                activeDot={{ r: 4, strokeWidth: 2, stroke: 'var(--saut-bg)', fill: color }}
              />
            )
          })}
        </AreaChart>
      </ResponsiveContainer>

      {optionNames.length > 1 && data.length > 0 && (
        <div className="flex flex-wrap items-center gap-4 mt-2 mb-1">
          {optionNames.map((name, i) => {
            const color = CHART_COLORS[i % CHART_COLORS.length]
            const lastPoint = data[data.length - 1]
            const pct = lastPoint ? (lastPoint[name] as number)?.toFixed(0) : ''
            return (
              <span key={name} className="flex items-center gap-1.5 text-[11px]" style={{ color }}>
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: color }} />
                {name.length > 22 ? name.slice(0, 22) + '…' : name}
                {pct && <span className="font-semibold ml-0.5">{pct}%</span>}
              </span>
            )
          })}
        </div>
      )}

      {showRangeSelector && (
        <div className="flex items-center justify-end gap-0.5 mt-2">
          {RANGES.map(r => {
            const available = availableRanges.has(r)
            const active = range === r
            return (
              <button
                key={r}
                onClick={() => available && setRange(r)}
                disabled={!available}
                className="px-2.5 py-1 text-[13px] rounded-md transition-colors duration-150"
                style={{
                  backgroundColor: active ? 'var(--saut-bg-tertiary)' : 'transparent',
                  color: !available ? 'var(--saut-text-faint)' : active ? 'var(--saut-text)' : 'var(--saut-text-muted)',
                  fontWeight: active ? 600 : 400,
                  cursor: available ? 'pointer' : 'default',
                  opacity: available ? 1 : 0.35,
                }}
              >
                {r}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
