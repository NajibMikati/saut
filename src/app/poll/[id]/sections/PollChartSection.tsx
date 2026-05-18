import { PollChart } from '@/components/poll/PollChart'
import type { PollOption } from '@/types'
import { loadTrendsForChart } from './shared'

interface Props {
  pollId: string
  options: PollOption[]
  createdAt: string
}

export async function PollChartSection({ pollId, options, createdAt }: Props) {
  const trends = await loadTrendsForChart(pollId, options, createdAt)
  if (trends.length === 0) return null
  const optionNames = options.map((o) => o.name)
  return <PollChart trends={trends} optionNames={optionNames} height={320} />
}
