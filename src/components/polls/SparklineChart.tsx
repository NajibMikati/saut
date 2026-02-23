'use client'

import { ResponsiveContainer, LineChart, Line } from 'recharts'
import type { PollTrend } from '@/types'
import { cn } from '@/lib/utils'

interface SparklineChartProps {
  trends: PollTrend[]
  color?: string
  className?: string
}

export function SparklineChart({
  trends,
  color = '#111111',
  className,
}: SparklineChartProps): React.ReactElement {
  const data = trends.map((t) => ({
    value: t.percentage,
  }))

  return (
    <div className={cn('h-8 w-full', className)}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data}>
          <Line
            type="monotone"
            dataKey="value"
            stroke={color}
            strokeWidth={1.5}
            dot={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
