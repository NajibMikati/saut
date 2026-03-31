'use client'

import { useState, useMemo, useEffect } from 'react'
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts'
import { POLL_COLORS } from '@/lib/constants'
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

interface TrendChartProps {
  trends: PollTrend[]
  optionNames: string[]
  height?: number
  showRangeSelector?: boolean
  accentColor?: string
}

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
        backgroundColor: 'var(--color-card)',
        border: '1px solid var(--color-border)',
        borderRadius: '10px',
        padding: '10px 14px',
        boxShadow: '0 8px 24px rgba(0,0,0,0.15)',
        minWidth: 160,
      }}
    >
      <p style={{ fontSize: 11, color: 'var(--color-text-tertiary)', marginBottom: 8 }}>
        {dateStr}
      </p>
      {payload.map((entry) => (
        <div
          key={entry.name}
          style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '2px 0' }}
        >
          <span
            style={{
              width: 8,
              height: 8,
              borderRadius: '50%',
              backgroundColor: entry.color,
              flexShrink: 0,
            }}
          />
          <span style={{ fontSize: 12, color: 'var(--color-text-secondary)', flex: 1, lineHeight: 1.3 }}>
            {entry.name}
          </span>
          <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--color-text)', fontVariantNumeric: 'tabular-nums' }}>
            {entry.value?.toFixed(1)}%
          </span>
        </div>
      ))}
    </div>
  )
}

export function TrendChart({
  trends,
  optionNames,
  height = 340,
  showRangeSelector = true,
  accentColor,
}: TrendChartProps): React.ReactElement {
  const [range, setRange] = useState<TimeRange>('ALL')
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])

  const allData = useMemo(() => {
    const snapshots = [...new Set(trends.map((t) => t.snapshot_at))].sort()
    return snapshots.map((ts) => {
      const row: Record<string, unknown> = { ts: new Date(ts).getTime() }
      for (const t of trends) {
        if (t.snapshot_at === ts) row[t.option_name] = t.percentage
      }
      return row
    })
  }, [trends])

  const data = useMemo(() => {
    if (range === 'ALL' || allData.length === 0) return allData
    const cutoff = Date.now() - RANGE_MS[range]
    const filtered = allData.filter((d) => (d.ts as number) >= cutoff)
    return filtered.length > 1 ? filtered : allData
  }, [allData, range])

  const spanMs = data.length > 1
    ? (data[data.length - 1]!.ts as number) - (data[0]!.ts as number)
    : 0
  const spanDays = spanMs / 86_400_000

  const formatTick = (ts: number) => {
    const d = new Date(ts)
    if (spanDays < 1) return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
    if (spanDays < 7) return d.toLocaleDateString('en-US', { weekday: 'short' })
    if (spanDays < 90) return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
    if (spanDays < 365) return d.toLocaleDateString('en-US', { month: 'short' })
    return d.toLocaleDateString('en-US', { month: 'short', year: '2-digit' })
  }

  const tickCount = spanDays < 1 ? 5 : spanDays < 7 ? 7 : spanDays < 90 ? 6 : spanDays < 365 ? 6 : Math.min(8, Math.ceil(spanDays / 90))

  const singleOption = optionNames.length === 1
  const primaryColor = accentColor ?? POLL_COLORS[0]

  if (!mounted) {
    return <div style={{ width: '100%', height }} />
  }

  return (
    <div>
      <ResponsiveContainer width="100%" height={height}>
        <AreaChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
          <defs>
            {optionNames.map((name, i) => {
              const color = singleOption ? primaryColor : POLL_COLORS[i % POLL_COLORS.length]
              return (
                <linearGradient key={name} id={`trend-grad-${i}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={color} stopOpacity={0.15} />
                  <stop offset="100%" stopColor={color} stopOpacity={0} />
                </linearGradient>
              )
            })}
          </defs>
          <CartesianGrid
            strokeDasharray="3 3"
            stroke="var(--color-border)"
            strokeOpacity={0.4}
            vertical={false}
          />
          <XAxis
            dataKey="ts"
            type="number"
            domain={['dataMin', 'dataMax']}
            tickFormatter={formatTick}
            tickCount={tickCount}
            stroke="var(--color-text-tertiary)"
            fontSize={11}
            tickLine={false}
            axisLine={false}
            dy={8}
          />
          <YAxis
            stroke="var(--color-text-tertiary)"
            fontSize={11}
            domain={[0, 100]}
            tickLine={false}
            axisLine={false}
            tickFormatter={(v: number) => `${v}%`}
            width={45}
          />
          <Tooltip
            content={<CustomTooltip spanDays={spanDays} />}
            cursor={{
              stroke: 'var(--color-text-tertiary)',
              strokeWidth: 1,
              strokeDasharray: '4 4',
              strokeOpacity: 0.5,
            }}
          />
          {optionNames.map((name, i) => {
            const color = singleOption ? primaryColor : POLL_COLORS[i % POLL_COLORS.length]
            return (
              <Area
                key={name}
                type="monotone"
                dataKey={name}
                stroke={color}
                strokeWidth={2}
                fill={`url(#trend-grad-${i})`}
                dot={false}
                activeDot={{ r: 5, strokeWidth: 2, stroke: 'var(--color-card)', fill: color }}
              />
            )
          })}
        </AreaChart>
      </ResponsiveContainer>

      {showRangeSelector && (
        <div className="flex items-center justify-end gap-0.5 mt-2">
          {RANGES.map((r) => (
            <button
              key={r}
              onClick={() => setRange(r)}
              className="px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors cursor-pointer"
              style={{
                backgroundColor: range === r ? 'var(--color-text)' : 'transparent',
                color: range === r ? 'var(--color-bg)' : 'var(--color-text-tertiary)',
              }}
            >
              {r}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
