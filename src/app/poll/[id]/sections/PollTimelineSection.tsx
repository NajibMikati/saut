import { PollTimeline } from '@/components/poll/PollTimeline'
import { loadPollContext } from './shared'

interface Props {
  pollId: string
  topic: string
  category: string
  sourcesJson: string
  fingerprint: string
}

export async function PollTimelineSection({
  pollId,
  topic,
  category,
  sourcesJson,
  fingerprint,
}: Props) {
  const ctx = await loadPollContext(pollId, topic, category, sourcesJson, fingerprint)

  const events = ctx.events
    .filter((e) => e.summary !== 'Poll created')
    .map((e) => ({
      date: e.date,
      label: e.summary,
      url: e.url,
      impact: null as string | null,
      type: e.type,
    }))

  if (events.length === 0) {
    return (
      <p className="text-sm text-text-tertiary">
        No timeline events have been surfaced for this poll yet.
      </p>
    )
  }

  return <PollTimeline events={events} />
}
