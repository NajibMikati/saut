import Link from 'next/link'
import type { Poll, PollOption } from '@/types'

interface Props {
  polls: Poll[]
  relatedOptions: Record<string, PollOption[]>
}

export function PollRelated({ polls, relatedOptions }: Props) {
  if (polls.length === 0) return null

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
      {polls.map(rp => {
        const voices = (relatedOptions[rp.id] ?? []).reduce((s, o) => s + o.post_count, 0)
        return (
          <Link key={rp.id} href={`/poll/${rp.id}`}
            className="block rounded-lg border border-border p-4 hover:border-text-faint transition-colors"
          >
            <p className="text-sm font-medium text-text leading-snug line-clamp-2">{rp.topic}</p>
            <span className="text-xs text-text-tertiary mt-2 block">{voices} voices &middot; {rp.category}</span>
          </Link>
        )
      })}
    </div>
  )
}
