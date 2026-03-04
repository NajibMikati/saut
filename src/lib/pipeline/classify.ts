import OpenAI from 'openai'
import type { ScrapedPost, ClassifiedVoice, PollWithOptions } from './types'

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })

/**
 * Strict classifier. Accepts posts that are directly about the poll's
 * specific topic and context. Works for any region/topic.
 */
export async function classifyForPoll(
  posts: ScrapedPost[],
  poll: PollWithOptions,
): Promise<ClassifiedVoice[]> {
  const voices: ClassifiedVoice[] = []
  const BATCH = 25

  const optionList = poll.options.map((o) => `"${o.name}"`).join(', ')

  for (let i = 0; i < posts.length; i += BATCH) {
    const batch = posts.slice(i, i + BATCH)
    const postsBlock = batch
      .map((p, idx) => `[${idx}] (${p.platform}, ${p.authorHandle}): "${p.content.slice(0, 500)}"`)
      .join('\n')

    try {
      const res = await openai.chat.completions.create({
        model: 'gpt-4o-mini',
        temperature: 0.15,
        messages: [
          {
            role: 'system',
            content: `You classify social media posts for a public opinion poll.

POLL: "${poll.topic}"
OPTIONS: ${optionList}

For each post, decide:
1. relevant (true/false): Does this post discuss or express an opinion on the topic in the poll?
   - YES if it discusses the specific policy, entity, reform, or issue named in the poll.
   - YES if it references the relevant context (country, region, sector) for this poll.
   - NO if it's about an unrelated country or topic with no connection.
   - NO if it's completely off-topic.
2. stance: "Supportive", "Critical", "Neutral", or "Divided"
3. sentiment: 0-100 (0=strongly negative, 50=neutral, 100=strongly positive)
4. matchedOption: Which poll option best fits? Use EXACT option text.
5. confidence: 0.0-1.0

Respond with ONLY a JSON array. No markdown.`,
          },
          {
            role: 'user',
            content: `${postsBlock}\n\nReturn: [{ "index": <number>, "relevant": <bool>, "stance": "<str>", "sentiment": <0-100>, "matchedOption": "<exact option>", "confidence": <0-1> }]`,
          },
        ],
      })

      const text = res.choices[0]?.message?.content ?? ''
      const cleaned = text.replace(/```json|```/g, '').trim()
      const results: Array<{
        index: number
        relevant: boolean
        stance: string
        sentiment: number
        matchedOption: string
        confidence: number
      }> = JSON.parse(cleaned)

      for (const r of results) {
        if (!r.relevant || r.confidence < 0.55) continue
        const post = batch[r.index]
        if (!post) continue

        voices.push({
          post,
          pollId: poll.id,
          stance: r.stance as ClassifiedVoice['stance'],
          sentiment: r.sentiment,
          matchedOption: r.matchedOption,
          confidence: r.confidence,
        })
      }
    } catch (e) {
      console.error(`[Classify] ${poll.id} batch ${i} failed:`, e)
    }

    if (i + BATCH < posts.length) await new Promise((r) => setTimeout(r, 100))
  }

  return voices
}
