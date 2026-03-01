'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'

interface CreatePollClientProps {
  userId: string
}

export function CreatePollClient({ userId }: CreatePollClientProps): React.ReactElement {
  const router = useRouter()
  const [topic, setTopic] = useState('')
  const [sources, setSources] = useState<string[]>(['reddit', 'x', 'youtube'])
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent): Promise<void> {
    e.preventDefault()
    if (!topic.trim()) return

    setLoading(true)
    try {
      const res = await fetch('/api/polls', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic, sources, created_by: userId }),
      })

      if (!res.ok) throw new Error('Failed to create poll')

      const { data } = (await res.json()) as { data: { id: string } }
      router.push(`/poll/${data.id}`)
    } catch {
      setLoading(false)
    }
  }

  function toggleSource(source: string): void {
    setSources((prev) =>
      prev.includes(source) ? prev.filter((s) => s !== source) : [...prev, source]
    )
  }

  return (
    <div className="min-h-screen bg-bg">
      <div className="mx-auto max-w-2xl px-4 py-16">
        <h1 className="text-2xl font-semibold tracking-tight text-text mb-8">
          Create New Poll
        </h1>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label htmlFor="topic" className="block text-sm font-medium text-text/80 mb-2">
              Topic
            </label>
            <input
              id="topic"
              type="text"
              placeholder="e.g. NYC Congestion Pricing"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              className="w-full rounded-lg border border-border bg-card px-4 py-3 text-sm text-text placeholder:text-muted outline-none focus:border-accent/50 focus:ring-1 focus:ring-accent/30"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-text/80 mb-2">Sources</label>
            <div className="flex gap-3">
              {(['reddit', 'x', 'youtube'] as const).map((src) => (
                <button
                  key={src}
                  type="button"
                  onClick={() => toggleSource(src)}
                  className={`rounded-lg border px-4 py-2 text-sm transition-colors ${
                    sources.includes(src)
                      ? 'border-accent bg-accent/10 text-accent'
                      : 'border-border bg-card text-muted hover:text-text/80'
                  }`}
                >
                  {src === 'x' ? 'X' : src.charAt(0).toUpperCase() + src.slice(1)}
                </button>
              ))}
            </div>
          </div>

          <Button type="submit" disabled={loading || !topic.trim()} className="w-full">
            {loading ? 'Creating...' : 'Create Poll'}
          </Button>
        </form>
      </div>
    </div>
  )
}
