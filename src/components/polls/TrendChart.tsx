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

export function TrendChart({ trends, optionNames }: TrendChartProps): React.ReactElement {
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
        <CartesianGrid strokeDasharray="3 3" stroke="#2a2a2a" />
        <XAxis dataKey="date" stroke="#6b7280" fontSize={12} />
        <YAxis stroke="#6b7280" fontSize={12} domain={[0, 100]} />
        <Tooltip
          contentStyle={{
            backgroundColor: '#1a1a1a',
            border: '1px solid #2a2a2a',
            borderRadius: '8px',
          }}
          itemStyle={{ color: '#fafafa' }}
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
