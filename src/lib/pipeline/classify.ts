import OpenAI from 'openai'
import type { ScrapedPost, ClassifiedVoice, PollWithOptions } from './types'

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })

/**
 * Classify scraped posts for a single, known poll.
 * Since we already know which poll these posts were scraped for,
 * the LLM only needs to determine relevance, stance, and option alignment.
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
      .map((p, idx) => `[${idx}] (${p.platform}, ${p.authorHandle}): "${p.content.slice(0, 400)}"`)
      .join('\n')

    try {
      const res = await openai.chat.completions.create({
        model: 'gpt-4o-mini',
        temperature: 0.2,
        messages: [
          {
            role: 'system',
            content: `You classify social media posts for a Lebanese public opinion poll.

POLL: "${poll.topic}"
OPTIONS: ${optionList}

For each post, decide:
1. relevant: Is this post actually about this poll's topic? (true/false)
2. stance: "Supportive", "Critical", "Neutral", or "Divided"
3. sentiment: 0-100 (0=extremely negative toward the topic, 50=neutral, 100=very positive)
4. matchedOption: Which poll option does the voice most align with? Use the exact option text.
5. confidence: 0-1 (how confident are you this post is relevant and your classification is correct)

Respond ONLY with a JSON array. No markdown, no explanation.`,
          },
          {
            role: 'user',
            content: `${postsBlock}\n\nReturn: [{ index, relevant, stance, sentiment, matchedOption, confidence }]`,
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
        if (!r.relevant || r.confidence < 0.5) continue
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
      console.error(`[Classify] Poll "${poll.id}" batch ${i} failed:`, e)
    }

    if (i + BATCH < posts.length) await new Promise((r) => setTimeout(r, 100))
  }

  return voices
}

/**
 * Use GPT to generate optimal search queries for a poll topic.
 * Returns 2-3 short, punchy queries that people would actually
 * search on Twitter/Reddit — not the full poll question.
 */
export async function generateSearchQueries(pollTopic: string): Promise<string[]> {
  try {
    const res = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      temperature: 0.4,
      messages: [
        {
          role: 'system',
          content: `Generate 3 short search queries (2-5 words each) to find social media posts about a Lebanese policy topic. These will be used to search Twitter, Reddit, and news.

RULES:
- Short and punchy, like what you'd type into Twitter search
- Include "Lebanon" or "Lebanese" in at least one query
- Include the specific entity/policy name
- One in English, one can mix Arabic transliteration if relevant
- No quotes, no operators, just plain keywords

Respond with ONLY a JSON array of strings.`,
        },
        {
          role: 'user',
          content: pollTopic,
        },
      ],
    })

    const text = res.choices[0]?.message?.content ?? '[]'
    const cleaned = text.replace(/```json|```/g, '').trim()
    return JSON.parse(cleaned) as string[]
  } catch (e) {
    console.error(`[SearchQueries] Failed for "${pollTopic}":`, e)
    // Fallback: extract key nouns
    const words = pollTopic.replace(/[?.,!]/g, '').split(/\s+/).filter((w) => w.length > 4)
    return [words.slice(0, 3).join(' ') + ' Lebanon']
  }
}
