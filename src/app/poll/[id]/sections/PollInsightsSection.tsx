import { PollInsights } from '@/components/poll/PollInsights'
import type { PollOption } from '@/types'
import type { SeedVoice, SeedSource } from '@/lib/seed'
import { loadTrendsForChart } from './shared'

interface Props {
  pollId: string
  options: PollOption[]
  voices: SeedVoice[]
  sources: SeedSource[]
  platCounts: Record<string, number>
  createdAt: string
}

export async function PollInsightsSection({
  pollId,
  options,
  voices,
  sources,
  platCounts,
  createdAt,
}: Props) {
  const trends = await loadTrendsForChart(pollId, options, createdAt)
  const optionNames = options.map((o) => o.name)
  return (
    <PollInsights
      trends={trends}
      options={options}
      optionNames={optionNames}
      voices={voices}
      sources={sources}
      platCounts={platCounts}
    />
  )
}
