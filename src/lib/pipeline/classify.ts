import OpenAI from 'openai'
import type { ScrapedPost, Classification } from './types'
import { buildClassificationContext } from './context-builder'

let _openai: OpenAI | null = null
function getOpenAI() {
  if (!_openai) _openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY, timeout: 45_000 })
  return _openai
}

interface PollInfo {
  id: string
  topic: string
  options: { name: string }[]
  category?: string | null
}

export async function classifyBatch(
  posts: ScrapedPost[],
  polls: PollInfo[],
  country: string,
  category?: string | null,
): Promise<Map<string, Classification>> {
  const results = new Map<string, Classification>()
  if (!posts.length || !polls.length) return results

  const ctx = buildClassificationContext(country, category)

  const pollCtx = polls
    .map(p => `Poll "${p.id}": "${p.topic}" [${p.category ?? 'General'}] Options: [${p.options.map(o => `"${o.name}"`).join(', ')}]`)
    .join('\n')

  const prompt = `You are classifying social media posts from ${country} into polls. ${ctx}

POLLS:
${pollCtx}

CRITICAL MATCHING RULES:
1. Read the poll question CAREFULLY — match posts to the SPECIFIC topic, not a vaguely similar one.
2. A post about an "ex-governor" is NOT relevant to a poll about a "new governor".
3. A post about "electricity bills" IS relevant to a poll about "electricity reform".
4. News headlines, article summaries, and bot-generated content should be skipped ("none").
5. Only match to personal opinions, frustrations, hopes, or commentary from real people.
6. If a post is borderline between two polls, pick the more specific match.
7. If a post is truly about a completely different subject, return "none".

STANCE RULES — Read carefully:
- "S" (Supportive): The author clearly SUPPORTS the policy/position/action in the poll question. They think it's good, necessary, or a step in the right direction.
- "C" (Critical): The author clearly OPPOSES or CRITICIZES the policy/position/action. They think it's bad, harmful, or wrong.
- "N" (Neutral): The author is presenting INFORMATION without taking a side, OR is genuinely undecided, OR is asking a question without revealing their stance. THIS SHOULD BE 15-25% OF ALL CLASSIFICATIONS. If you're classifying < 10% as Neutral, you're being too aggressive about assigning stances to ambiguous content.
- "D" (Divided): The author sees MERIT ON BOTH SIDES, expresses internal conflict, or explicitly says "on one hand... on the other hand." Expect 5-10%.

CALIBRATION CHECK: In any batch of 25 posts, you should typically have:
  - 8-12 Supportive
  - 8-12 Critical
  - 4-6 Neutral
  - 1-3 Divided
If your batch has 12 Supportive, 12 Critical, 1 Neutral, 0 Divided — you are being too binary. Re-examine the Neutral candidates.

matchedOption: pick the closest poll option name, or "" if unclear.
confidence: 0.0-1.0 (how specifically relevant the post is — 0.9+ means exact topic match)

SENTIMENT SCORING (0-100):
  0-15:  Rage, calls for action, profanity, "this is unacceptable"
  15-30: Strong criticism, frustration, "this is a disaster"
  30-45: Skepticism, doubt, disappointment, "I don't believe this will work"
  45-55: Neutral, factual, mixed feelings, "let's wait and see"
  55-70: Cautious optimism, conditional support, "could work if done right"
  70-85: Clear support, enthusiasm, "this is a good move"
  85-100: Strong endorsement, celebration, "exactly what we needed"
The average sentiment for ANY batch should be between 35-55. If your batch average is outside this range, recalibrate.
For MENA discourse, average is ~35-45. Score of 50+ is genuinely positive.

Return JSON: {"r":[[index,poll_id,"stance",sentiment,"matched_option",confidence],...]}`

  const text = posts
    .map((p, idx) => `[${idx}] ${p.platform} @${p.authorHandle} e:${p.engagement} "${p.content.slice(0, 300)}"`)
    .join('\n')

  try {
    const r = await getOpenAI().chat.completions.create({
      model: 'gpt-4o-mini',
      temperature: 0.15,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: prompt },
        { role: 'user', content: text },
      ],
    })

    const content = r.choices[0]?.message?.content ?? '{}'
    const parsed = JSON.parse(content)
    const STANCE_MAP: Record<string, string> = { S: 'Supportive', C: 'Critical', N: 'Neutral', D: 'Divided' }
    const keys = Object.keys(parsed)
    const firstKey = keys[0] as string | undefined
    const items = parsed.r ?? parsed.classifications ?? parsed.results ?? (firstKey ? parsed[firstKey] : []) ?? []

    for (const item of items) {
      let idx: number, pollId: string, stance: string, sentiment: number, matchedOption: string, confidence: number

      if (Array.isArray(item)) {
        [idx, pollId, stance, sentiment, matchedOption, confidence] = item
      } else {
        idx = item.index; pollId = item.poll_id; stance = item.stance
        sentiment = item.sentiment; matchedOption = item.matched_option; confidence = item.confidence
      }

      if (pollId === 'none' || !polls.some(p => p.id === pollId)) continue
      const post = posts[idx]
      if (!post) continue
      results.set(post.externalId, {
        pollId,
        stance: (STANCE_MAP[stance] ?? stance) as Classification['stance'],
        sentiment: Math.max(0, Math.min(100, sentiment)),
        matchedOption: matchedOption ?? '',
        confidence: confidence ?? 0.5,
        keywords: [],
      })
    }

    console.log(`[Classify] ${results.size}/${posts.length} posts matched to polls`)
  } catch (e) {
    console.error(`[Classify] Failed:`, (e as Error).message?.slice(0, 200))
    console.error(`[Classify] Stack:`, (e as Error).stack?.slice(0, 200))
  }

  return results
}
