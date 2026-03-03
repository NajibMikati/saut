import OpenAI from 'openai'
import type { ScrapedPost, Classification, PollInfo } from './types'

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })

export async function classifyBatch(
  posts: ScrapedPost[],
  polls: PollInfo[],
): Promise<Map<string, Classification>> {
  const results = new Map<string, Classification>()
  const BATCH = 10

  const pollCtx = polls
    .map((p) => `Poll "${p.id}": "${p.topic}" — Options: ${p.options.map((o) => o.name).join(', ')}`)
    .join('\n')

  for (let i = 0; i < posts.length; i += BATCH) {
    const batch = posts.slice(i, i + BATCH)
    const postsCtx = batch
      .map((p, idx) => `[${idx}] (${p.platform}, ${p.authorHandle}): "${p.content.slice(0, 500)}"`)
      .join('\n\n')

    try {
      const res = await openai.chat.completions.create({
        model: 'gpt-4o-mini',
        temperature: 0.3,
        messages: [
          {
            role: 'system',
            content: `You are a sentiment classification engine for Lebanese public opinion analysis.
For each post, determine:
1. Which poll it most relates to (poll_id). Use "none" if unrelated.
2. Stance: "Supportive", "Critical", "Neutral", or "Divided"
3. Sentiment 0-100 (0=extremely negative, 50=neutral, 100=positive)
4. Which poll option the voice most aligns with
5. Confidence 0-1
6. 2-4 keywords
Respond ONLY with a JSON array. No markdown fences, no explanation.`,
          },
          {
            role: 'user',
            content: `POLLS:\n${pollCtx}\n\nPOSTS:\n${postsCtx}\n\nReturn JSON array: [{ index, pollId, stance, sentiment, matchedOption, confidence, keywords }]`,
          },
        ],
      })

      const text = res.choices[0]?.message?.content ?? ''
      const cleaned = text.replace(/```json|```/g, '').trim()
      const classifications: Array<{
        index: number
        pollId: string
        stance: string
        sentiment: number
        matchedOption: string
        confidence: number
        keywords: string[]
      }> = JSON.parse(cleaned)

      for (const c of classifications) {
        if (c.pollId === 'none' || c.confidence < 0.4) continue
        const post = batch[c.index]
        if (!post) continue

        results.set(post.externalId, {
          pollId: c.pollId,
          stance: c.stance as Classification['stance'],
          sentiment: c.sentiment,
          matchedOption: c.matchedOption,
          confidence: c.confidence,
          keywords: c.keywords ?? [],
        })
      }
    } catch (e) {
      console.error(`[Classify] Batch ${i}-${i + BATCH} failed:`, e)
    }

    if (i + BATCH < posts.length) await new Promise((r) => setTimeout(r, 500))
  }

  return results
}
