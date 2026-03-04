import OpenAI from 'openai'

export interface PollSearchQueries {
  twitter: string[]
  reddit: string[]
}

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })

/**
 * Generate surgical search queries for ALL polls in a single GPT call.
 * Returns a map of pollId → { twitter, reddit } queries.
 * Works for any topic, any region, any language.
 */
export async function buildAllQueries(
  polls: { id: string; topic: string; region?: string | null }[],
): Promise<Record<string, PollSearchQueries>> {
  const pollBlock = polls
    .map((p, i) => `[${i}] id="${p.id}" topic="${p.topic}" region="${p.region ?? ''}"`)
    .join('\n')

  try {
    const res = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      temperature: 0.2,
      messages: [
        {
          role: 'system',
          content: `Generate search queries for social media scraping. For each poll below, produce:
- twitter: 4-5 short queries (2-4 words) as you'd type into Twitter search. Include the country/region name. Include relevant hashtags if applicable. Include 1 query in the local language (e.g. Arabic for Lebanon).
- reddit: 3-4 queries (3-5 words) for Reddit search. More specific.

RULES:
- Be SURGICAL. Each query should find posts specifically about THIS topic, not generic news.
- Include the entity names mentioned (e.g. "Ogero", "IMF", "EDL").
- Don't include generic words like "reform", "policy" without the specific entity.
- Queries must be ready to copy-paste into a search bar.

Respond with ONLY a JSON object mapping each poll index to {twitter: string[], reddit: string[]}. No markdown.`,
        },
        {
          role: 'user',
          content: pollBlock,
        },
      ],
    })

    const text = res.choices[0]?.message?.content ?? '{}'
    const cleaned = text.replace(/```json|```/g, '').trim()
    const parsed: Record<string, { twitter: string[]; reddit: string[] }> = JSON.parse(cleaned)

    const result: Record<string, PollSearchQueries> = {}
    for (let i = 0; i < polls.length; i++) {
      const entry = parsed[String(i)]
      if (entry) {
        result[polls[i]!.id] = {
          twitter: (entry.twitter ?? []).slice(0, 6),
          reddit: (entry.reddit ?? []).slice(0, 5),
        }
      } else {
        result[polls[i]!.id] = fallbackQueries(polls[i]!)
      }
    }

    return result
  } catch (e) {
    console.error('[QueryBuilder] GPT call failed, using fallback:', e)
    const result: Record<string, PollSearchQueries> = {}
    for (const p of polls) {
      result[p.id] = fallbackQueries(p)
    }
    return result
  }
}

function fallbackQueries(poll: { topic: string; region?: string | null }): PollSearchQueries {
  const words = poll.topic
    .replace(/[?!.,;:'"()]/g, '')
    .split(/\s+/)
    .filter((w) => w.length > 3 && !STOP.has(w.toLowerCase()))
  const region = poll.region ?? ''
  const key = words.slice(0, 3).join(' ')
  const q = region ? `${key} ${region}` : key
  return { twitter: [q], reddit: [q] }
}

const STOP = new Set([
  'should', 'would', 'could', 'does', 'have', 'been', 'this', 'that', 'with',
  'from', 'about', 'their', 'your', 'will', 'more', 'than', 'also', 'made',
  'make', 'real', 'operating', 'independently',
])
