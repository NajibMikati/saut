'use client'

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
} from 'recharts'

interface PlatformBreakdownProps {
  breakdown: Record<string, number>
}

const PLATFORM_COLORS: Record<string, string> = {
  reddit: '#ff4500',
  x: '#a1a1aa',
  youtube: '#ff0000',
}

export function PlatformBreakdown({ breakdown }: PlatformBreakdownProps): React.ReactElement {
  const data = Object.entries(breakdown).map(([platform, pct]) => ({
    platform: platform.charAt(0).toUpperCase() + platform.slice(1),
    percentage: pct,
    fill: PLATFORM_COLORS[platform] ?? '#3b82f6',
  }))

  return (
    <ResponsiveContainer width="100%" height={200}>
      <BarChart data={data} layout="vertical">
        <XAxis type="number" domain={[0, 100]} stroke="#6b7280" fontSize={12} />
        <YAxis type="category" dataKey="platform" stroke="#6b7280" fontSize={12} width={70} />
        <Tooltip
          contentStyle={{
            backgroundColor: '#1a1a1a',
            border: '1px solid #2a2a2a',
            borderRadius: '8px',
          }}
          itemStyle={{ color: '#fafafa' }}
          formatter={(value: number | undefined) => value !== undefined ? `${value.toFixed(1)}%` : ''}
        />
        <Bar dataKey="percentage" radius={[0, 4, 4, 0]}>
          {data.map((entry) => (
            <rect key={entry.platform} fill={entry.fill} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}
