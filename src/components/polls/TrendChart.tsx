'use client'

import {
  ResponsiveContainer,
  LineChart,
  Line,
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
}

interface TrendChartExtProps extends TrendChartProps {
  light?: boolean
}

export function TrendChart({ trends, optionNames, light }: TrendChartExtProps): React.ReactElement {
  const grouped = trends.reduce<Record<string, Record<string, number>>>((acc, t) => {
    const dateKey = new Date(t.snapshot_at).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    })
    if (!acc[dateKey]) acc[dateKey] = {}
    acc[dateKey]![t.option_name] = t.percentage
    return acc
  }, {})

  const data = Object.entries(grouped).map(([date, values]) => ({
    date,
    ...values,
  }))

  return (
    <ResponsiveContainer width="100%" height={300}>
      <LineChart data={data}>
        <CartesianGrid strokeDasharray="3 3" stroke={light ? '#F3F4F6' : '#2a2a2a'} />
        <XAxis dataKey="date" stroke={light ? '#9CA3AF' : '#6b7280'} fontSize={12} />
        <YAxis stroke={light ? '#9CA3AF' : '#6b7280'} fontSize={12} domain={[0, 100]} />
        <Tooltip
          contentStyle={{
            backgroundColor: light ? '#FFFFFF' : '#1a1a1a',
            border: `1px solid ${light ? '#E5E7EB' : '#2a2a2a'}`,
            borderRadius: '8px',
          }}
          itemStyle={{ color: light ? '#111827' : '#fafafa' }}
          formatter={(value: number | undefined) => value !== undefined ? `${value.toFixed(1)}%` : ''}
        />
        {optionNames.map((name, i) => (
          <Line
            key={name}
            type="monotone"
            dataKey={name}
            stroke={POLL_COLORS[i % POLL_COLORS.length]}
            strokeWidth={2}
            dot={false}
            activeDot={{ r: 4 }}
          />
        ))}
      </LineChart>
    </ResponsiveContainer>
  )
}
