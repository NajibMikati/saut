'use client'

import { useState, useMemo } from 'react'
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ReferenceLine,
} from 'recharts'

interface TrendPoint {
  option_name: string
  percentage: number
  snapshot_at: string
}

interface TrendChartProps {
  trends: TrendPoint[]
  optionNames: string[]
  height?: number
}

const COLORS = ['var(--color-chart-line)', '#6366F1', '#94A3B8']
const STROKE_COLORS = ['var(--color-chart-line)', '#6366F1', '#94A3B8']
const FILLS = ['url(#areaGrad0)', 'url(#areaGrad1)', 'url(#areaGrad2)']
const TIME_RANGES = ['1D', '7D', '1M', 'ALL'] as const

function filterByRange(trends: TrendPoint[], range: typeof TIME_RANGES[number]): TrendPoint[] {
  if (range === 'ALL') return trends
  const hours = range === '1D' ? 24 : range === '7D' ? 168 : 720
  const cutoff = Date.now() - hours * 3600_000
  return trends.filter((t) => new Date(t.snapshot_at).getTime() >= cutoff)
}

function ChartTooltip({ active, payload, label }: {
  active?: boolean
  payload?: Array<{ name: string; value: number; color: string }>
  label?: string
}) {
  if (!active || !payload?.length) return null
  return (
    <div
      className="rounded-lg px-3.5 py-2.5 shadow-xl"
      style={{ backgroundColor: '#0a0a0a', border: '1px solid #333' }}
    >
      <p className="text-[10px] font-medium mb-1.5" style={{ color: '#6B7280' }}>{label}</p>
      {payload.map((entry) => (
        <div key={entry.name} className="flex items-center gap-2.5 text-[12px] py-0.5">
          <div className="h-[6px] w-[6px] rounded-full shrink-0" style={{ backgroundColor: entry.color }} />
          <span className="truncate" style={{ color: '#9CA3AF', maxWidth: 120 }}>{entry.name}</span>
          <span className="ml-auto font-bold tabular-nums" style={{ color: '#FFFFFF' }}>
            {typeof entry.value === 'number' ? entry.value.toFixed(1) : entry.value}%
          </span>
        </div>
      ))}
    </div>
  )
}

export function TrendChart({ trends, optionNames, height = 320 }: TrendChartProps) {
  const [range, setRange] = useState<typeof TIME_RANGES[number]>('ALL')

  const filtered = useMemo(() => filterByRange(trends, range), [trends, range])

  const chartData = useMemo(() => {
    const grouped: Record<string, Record<string, number> & { _ts: number }> = {}
    const isShort = range === '1D' || range === '7D'

    for (const t of filtered) {
      const d = new Date(t.snapshot_at)
      const key = isShort
        ? d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: 'numeric' })
        : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })

      if (!grouped[key]) grouped[key] = { _ts: d.getTime() } as Record<string, number> & { _ts: number }
      grouped[key]![t.option_name] = Math.round(t.percentage * 10) / 10
    }

    return Object.entries(grouped)
      .sort((a, b) => a[1]._ts - b[1]._ts)
      .map(([label, values]) => {
        const { _ts, ...rest } = values
        return { time: label, ...rest }
      })
  }, [filtered, range])

  const lastValues = useMemo(() => {
    const last: Record<string, number> = {}
    if (chartData.length > 0) {
      const entry = chartData[chartData.length - 1]!
      for (const name of optionNames) {
        last[name] = (entry as Record<string, unknown>)[name] as number ?? 0
      }
    }
    return last
  }, [chartData, optionNames])

  return (
    <div>
      {/* Time range */}
      <div className="flex items-center justify-end mb-4">
        <div className="inline-flex rounded-lg overflow-hidden border border-border">
          {TIME_RANGES.map((r) => (
            <button
              key={r}
              onClick={() => setRange(r)}
              className="px-3.5 py-1.5 text-[11px] font-semibold transition-colors"
              style={{
                backgroundColor: range === r ? 'var(--color-text)' : 'var(--color-card)',
                color: range === r ? 'var(--color-bg)' : 'var(--color-text-tertiary)',
                borderRight: r !== 'ALL' ? '1px solid var(--color-border)' : 'none',
              }}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      {/* Chart */}
      <ResponsiveContainer width="100%" height={height}>
        <AreaChart data={chartData} margin={{ top: 8, right: 8, bottom: 0, left: -12 }}>
          <defs>
            <linearGradient id="areaGrad0" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--color-chart-line)" stopOpacity={0.08} />
              <stop offset="100%" stopColor="var(--color-chart-line)" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="areaGrad1" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#6366F1" stopOpacity={0.06} />
              <stop offset="100%" stopColor="#6366F1" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="areaGrad2" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#94A3B8" stopOpacity={0.04} />
              <stop offset="100%" stopColor="#94A3B8" stopOpacity={0} />
            </linearGradient>
          </defs>
          <XAxis
            dataKey="time"
            fontSize={10}
            tickLine={false}
            axisLine={false}
            stroke="var(--color-separator)"
            interval="preserveStartEnd"
            minTickGap={60}
            dy={6}
          />
          <YAxis
            fontSize={10}
            tickLine={false}
            axisLine={false}
            stroke="var(--color-separator)"
            domain={['dataMin - 5', 'dataMax + 5']}
            tickFormatter={(v: number) => `${Math.round(v)}%`}
            width={36}
          />
          <ReferenceLine y={50} stroke="var(--color-border)" strokeDasharray="4 4" />
          <Tooltip
            content={<ChartTooltip />}
            cursor={{ stroke: 'var(--color-separator)', strokeWidth: 1, strokeDasharray: '4 4' }}
          />
          {optionNames.map((name, i) => (
            <Area
              key={name}
              type="monotone"
              dataKey={name}
              stroke={STROKE_COLORS[i % STROKE_COLORS.length]}
              strokeWidth={i === 0 ? 2 : 1.5}
              fill={FILLS[i % FILLS.length]}
              dot={false}
              activeDot={{
                r: 4,
                strokeWidth: 2,
                fill: 'var(--color-card)',
                stroke: COLORS[i % COLORS.length],
              }}
              animationDuration={800}
            />
          ))}
        </AreaChart>
      </ResponsiveContainer>

      {/* Legend with last values */}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 mt-3 pt-3 border-t border-border">
        {optionNames.map((name, i) => (
          <div key={name} className="flex items-center gap-2">
            <div
              className="h-[3px] w-4 rounded-full"
              style={{ backgroundColor: COLORS[i % COLORS.length] }}
            />
            <span className="text-[11px] text-muted">{name}</span>
            <span className="text-[12px] font-bold tabular-nums text-text">
              {(lastValues[name] ?? 0).toFixed(1)}%
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}
