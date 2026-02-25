'use client'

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

interface TrendChartProps {
  trends: PollTrend[]
  optionNames: string[]
  height?: number
}

export function TrendChart({ trends, optionNames, height = 300 }: TrendChartProps): React.ReactElement {
  const snapshots = [...new Set(trends.map((t) => t.snapshot_at))].sort()

  const data = snapshots.map((ts) => {
    const row: Record<string, unknown> = { ts: new Date(ts).getTime() }
    for (const t of trends) {
      if (t.snapshot_at === ts) row[t.option_name] = t.percentage
    }
    return row
  })

  const spanMs = data.length > 1
    ? (data[data.length - 1]!.ts as number) - (data[0]!.ts as number)
    : 0
  const spanDays = spanMs / 86_400_000

  const formatTick = (ts: number) => {
    const d = new Date(ts)
    if (spanDays < 2) return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
    if (spanDays < 14) return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  }

  const formatTooltip = (label: unknown) => {
    const ts = typeof label === 'number' ? label : Number(label)
    if (isNaN(ts)) return ''
    const d = new Date(ts)
    if (spanDays < 2) return d.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
    return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
  }

  const tickCount = Math.min(data.length, spanDays < 3 ? 6 : spanDays < 14 ? 8 : 6)

  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={data} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
        <defs>
          {optionNames.map((name, i) => (
            <linearGradient key={name} id={`grad-${i}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={POLL_COLORS[i % POLL_COLORS.length]} stopOpacity={0.15} />
              <stop offset="100%" stopColor={POLL_COLORS[i % POLL_COLORS.length]} stopOpacity={0} />
            </linearGradient>
          ))}
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" strokeOpacity={0.5} vertical={false} />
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
        />
        <YAxis
          stroke="var(--color-text-tertiary)"
          fontSize={11}
          domain={[0, 100]}
          tickLine={false}
          axisLine={false}
          tickFormatter={(v: number) => `${v}%`}
        />
        <Tooltip
          labelFormatter={formatTooltip}
          contentStyle={{
            backgroundColor: 'var(--color-card)',
            border: '1px solid var(--color-border)',
            borderRadius: '10px',
            fontSize: '12px',
            boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
          }}
          itemStyle={{ color: 'var(--color-text)', fontSize: '12px' }}
          formatter={(value: number | undefined) => value !== undefined ? [`${value.toFixed(1)}%`] : ['']}
        />
        {optionNames.map((name, i) => (
          <Area
            key={name}
            type="monotone"
            dataKey={name}
            stroke={POLL_COLORS[i % POLL_COLORS.length]}
            strokeWidth={2}
            fill={`url(#grad-${i})`}
            dot={false}
            activeDot={{ r: 3, strokeWidth: 0 }}
          />
        ))}
      </AreaChart>
    </ResponsiveContainer>
  )
}
