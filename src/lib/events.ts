import OpenAI from 'openai'
import { unstable_cache } from 'next/cache'

let _openai: OpenAI | null = null
function getOpenAI() {
  if (!_openai) _openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY, timeout: 30_000 })
  return _openai
}

export interface AITimelineEvent {
  date: string
  summary: string
  url?: string
  type: 'recent' | 'historical'
}

export interface PollContext {
  bio: string
  events: AITimelineEvent[]
}

interface SourceInput {
  headline: string
  publishedAt?: string
  timeAgo?: string
  name?: string
  url?: string
}

async function generatePollContext(
  pollTopic: string,
  category: string,
  sources: SourceInput[],
): Promise<PollContext> {
  const sourceContext = sources
    .filter(s => s.headline)
    .slice(0, 12)
    .map((s, i) => `[${i}] [${s.publishedAt ?? s.timeAgo ?? 'unknown'}] ${s.name ?? 'Source'}: ${s.headline}${s.url ? ` (${s.url})` : ''}`)
    .join('\n')

  const today = new Date().toISOString().slice(0, 10)

  const prompt = `You are building a poll detail page for "${pollTopic}" (category: ${category}).

Today is ${today}.

${sourceContext ? `Recent news sources:\n${sourceContext}\n\n` : ''}Generate TWO things:

1. **bio**: A 2-3 sentence educational context paragraph explaining this topic to someone who knows nothing about it. Be factual, balanced, and engaging. Don't take sides. Write like The Economist — intelligent but accessible. Include key background facts, stakes, and why this matters now.

2. **events**: 4-6 timeline events. Rules:
   - Each event = ONE sentence, max 20 words, past tense, WHAT HAPPENED
   - Include the source index [N] if the event comes from a provided source
   - Most recent events FIRST
   - If sources are provided, base events on them with precise dates
   - If no sources, generate the 4-5 most important real-world events that shaped this debate (use real dates)
   - Mix recent developments with key historical context points
   - NEVER fabricate events — only include things that actually happened

Return JSON:
{
  "bio": "2-3 sentence educational context...",
  "events": [
    { "date": "YYYY-MM-DD", "summary": "What happened in one sentence", "sourceIndex": 0, "type": "recent" },
    { "date": "YYYY-MM-DD", "summary": "Key historical event", "sourceIndex": null, "type": "historical" }
  ]
}`

  try {
    const r = await getOpenAI().chat.completions.create({
      model: 'gpt-4o-mini',
      temperature: 0.2,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: 'You provide factual, balanced context for public opinion polls. Output JSON only.' },
        { role: 'user', content: prompt },
      ],
    })

    const text = r.choices?.[0]?.message?.content
    if (!text) return { bio: '', events: [] }

    const parsed = JSON.parse(text)
    const bio: string = parsed.bio || ''
    const events: AITimelineEvent[] = (parsed.events || [])
      .filter((e: { date?: string; summary?: string }) => e.date && e.summary)
      .map((e: { date: string; summary: string; sourceIndex?: number | null; type?: string }) => {
        let url: string | undefined
        if (e.sourceIndex != null && sources[e.sourceIndex]?.url) {
          url = sources[e.sourceIndex]!.url
        }
        return {
          date: e.date,
          summary: e.summary,
          url,
          type: (e.type === 'historical' ? 'historical' : 'recent') as 'recent' | 'historical',
        }
      })

    events.sort((a, b) => b.date.localeCompare(a.date))
    return { bio, events: events.slice(0, 6) }
  } catch (e) {
    console.error('[events] GPT context generation failed:', e)
    return { bio: '', events: [] }
  }
}

export const getCachedPollContext = unstable_cache(
  async (
    _pollId: string,
    pollTopic: string,
    category: string,
    sourcesJson: string,
    _sourceFingerprint: string,
  ): Promise<PollContext> => {
    const sources: SourceInput[] = JSON.parse(sourcesJson)
    return generatePollContext(pollTopic, category, sources)
  },
  ['poll-context-v5'],
  { revalidate: 14400 },
)

// Keep backward-compatible export
export const getCachedTimeline = unstable_cache(
  async (
    pollId: string,
    pollTopic: string,
    category: string,
    sourcesJson: string,
    sourceFingerprint: string,
  ): Promise<AITimelineEvent[]> => {
    const ctx = await getCachedPollContext(pollId, pollTopic, category, sourcesJson, sourceFingerprint)
    return ctx.events
  },
  ['event-timeline-v5'],
  { revalidate: 14400 },
)
