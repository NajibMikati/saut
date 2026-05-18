import { loadPollContext } from './shared'

interface Props {
  pollId: string
  topic: string
  category: string
  sourcesJson: string
  fingerprint: string
  communityFallback?: string | null
}

export async function PollBioSection({
  pollId,
  topic,
  category,
  sourcesJson,
  fingerprint,
  communityFallback,
}: Props) {
  const ctx = await loadPollContext(pollId, topic, category, sourcesJson, fingerprint)

  if (ctx.bio) {
    return (
      <div className="mb-10">
        <h3 className="text-base font-semibold text-text mb-3">Context</h3>
        <p className="text-sm md:text-base text-text-secondary leading-relaxed max-w-prose">
          {ctx.bio}
        </p>
      </div>
    )
  }

  if (communityFallback) {
    return (
      <div className="mb-10 bg-bg-secondary rounded-lg p-4">
        <p className="text-sm text-text-secondary leading-relaxed">{communityFallback}</p>
      </div>
    )
  }

  return null
}
