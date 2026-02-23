'use client'

import { ResponsiveContainer, PieChart as RechartsPie, Pie, Cell, Tooltip } from 'recharts'
import { POLL_COLORS } from '@/lib/constants'
import type { PollOption } from '@/types'

interface PieChartProps {
  options: PollOption[]
  size?: 'compact' | 'full'
}

export function PieChart({ options, size = 'compact' }: PieChartProps): React.ReactElement {
  const height = size === 'compact' ? 120 : 200
  const innerRadius = size === 'compact' ? 30 : 50
  const outerRadius = size === 'compact' ? 50 : 80

  const data = options.map((o) => ({
    name: o.name,
    value: o.percentage,
  }))

  return (
    <ResponsiveContainer width="100%" height={height}>
      <RechartsPie>
        <Pie
          data={data}
          dataKey="value"
          nameKey="name"
          cx="50%"
          cy="50%"
          innerRadius={innerRadius}
          outerRadius={outerRadius}
          strokeWidth={2}
          stroke="#0a0a0a"
        >
          {data.map((_, index) => (
            <Cell key={index} fill={POLL_COLORS[index % POLL_COLORS.length]} />
          ))}
        </Pie>
        <Tooltip
          contentStyle={{
            backgroundColor: '#1a1a1a',
            border: '1px solid #2a2a2a',
            borderRadius: '8px',
          }}
          itemStyle={{ color: '#fafafa' }}
          formatter={(value: number | undefined) => value !== undefined ? `${value.toFixed(1)}%` : ''}
        />
      </RechartsPie>
    </ResponsiveContainer>
  )
}
