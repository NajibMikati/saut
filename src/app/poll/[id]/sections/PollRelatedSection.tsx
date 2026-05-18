import { PollRelated } from '@/components/poll/PollRelated'
import { getRelatedPollsWithOptions } from '@/lib/poll-store'
import type { Poll, PollOption } from '@/types'

interface Props {
  pollId: string
  category: string | null
}

export async function PollRelatedSection({ pollId, category }: Props) {
  const related = await getRelatedPollsWithOptions(pollId, category, 3)
  const qualified = related.filter(
    (r) => r.options.reduce((s, o) => s + o.post_count, 0) >= 10,
  )
  if (qualified.length === 0) return null

  const polls: Poll[] = qualified.map((r) => r.poll)
  const relatedOptions: Record<string, PollOption[]> = Object.fromEntries(
    qualified.map((r) => [r.poll.id, r.options]),
  )

  return (
    <div>
      <h3 className="text-base font-semibold text-text mb-4">Related Polls</h3>
      <PollRelated polls={polls} relatedOptions={relatedOptions} />
    </div>
  )
}
