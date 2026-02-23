import { notFound } from 'next/navigation'
import { getSeedPoll, getSeedResult, getSeedTrends, getRelatedPolls, getSeedSources, getSeedVoices, SEED_OPTIONS } from '@/lib/seed'
import { PollDetailClient } from './client'

interface PollPageProps {
  params: Promise<{ id: string }>
}

export default async function PollPage({ params }: PollPageProps): Promise<React.ReactElement> {
  const { id } = await params
  const poll = getSeedPoll(id)
  const result = getSeedResult(id)
  const trends = getSeedTrends(id)
  const related = getRelatedPolls(id, 3)
  const sources = getSeedSources(id)
  const voices = getSeedVoices(id)

  if (!poll || !result) notFound()

  return (
    <PollDetailClient
      poll={poll}
      result={result}
      trends={trends}
      sources={sources}
      voices={voices}
      relatedPolls={related}
      relatedOptions={Object.fromEntries(related.map((p) => [p.id, SEED_OPTIONS[p.id] ?? []]))}
    />
  )
}
