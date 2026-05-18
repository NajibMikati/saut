import Anthropic from '@anthropic-ai/sdk'
import type { ScrapedPost, Classification } from './types'

let _anthropic: Anthropic | null = null
function getAnthropic() {
  if (!_anthropic) _anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY! })
  return _anthropic
}

interface PollInfo {
  id: string
  topic: string
  options: { name: string }[]
  category?: string | null
}

const SYSTEM_PROMPT = `You are a classifier that maps social media posts to debate polls. You will receive a list of POLLS and a list of POSTS. For each post, decide which (if any) poll it most clearly expresses an opinion on, and return a JSON array with:

[
  {
    "post_index": <integer index of the post in the input array>,
    "poll_id": <string id of the matched poll, or "none">,
    "matched_option": <string id of the option the post aligns with, or null>,
    "stance": "S" | "C" | "N" | "D",
              // S=supports option, C=challenges option,
              // N=neutral/observational, D=does not match clearly
    "sentiment": <integer 0-100, 0=very negative, 100=very positive>,
    "confidence": <float 0.0-1.0>
  }
]

MATCHING RULES (strict, in order):
1. The post must express an OPINION, not merely report news. News headlines and pure factual reports → poll_id: "none".
2. The post must address the SAME debate the poll asks about. Topical adjacency is not enough; the post must take or imply a position relevant to the poll's question.
3. The post may match ANY geographic origin. Do not down-weight posts that are not from a specific region. A post about US politics is as valid as a post about MENA, EU, Asia, or anywhere else.
4. Language: posts may be in any language. Match on meaning.

STANCE RULES:
- S (Supports): post explicitly or strongly implicitly agrees with the matched_option.
- C (Challenges): post explicitly or strongly implicitly disagrees with the matched_option.
- N (Neutral): post discusses the topic without taking a side.
- D (Does not match): use only when poll_id is "none".

SENTIMENT: rate emotional valence of the post itself, 0-100.

CONFIDENCE: your certainty in the (poll_id, matched_option, stance) triple. Be honest. Use values below 0.3 when uncertain.

Return only the JSON array. No prose. No markdown fences. Use COMPACT JSON: no indentation, no spaces between fields. The full response must fit within 4096 tokens.`

const STANCE_MAP: Record<string, Classification['stance']> = {
  S: 'Supportive',
  C: 'Critical',
  N: 'Neutral',
  D: 'Divided',
}

function buildPollsBlock(polls: PollInfo[]): string {
  return (
    'POLLS:\n' +
    polls
      .map(
        (p) =>
          `Poll "${p.id}": "${p.topic}" [${p.category ?? 'General'}] Options: [${p.options
            .map((o) => `"${o.name}"`)
            .join(', ')}]`,
      )
      .join('\n')
  )
}

function buildPostsBlock(posts: ScrapedPost[]): string {
  return (
    'POSTS:\n' +
    posts
      .map((p, idx) => `[${idx}] ${p.platform} @${p.authorHandle} e:${p.engagement} "${p.content.slice(0, 300)}"`)
      .join('\n')
  )
}

function stripJsonFences(s: string): string {
  return s
    .replace(/^\s*```(?:json)?\s*/i, '')
    .replace(/\s*```\s*$/i, '')
    .trim()
}

export async function classifyBatch(
  posts: ScrapedPost[],
  polls: PollInfo[],
  _country: string,
  _category?: string | null,
): Promise<Map<string, Classification>> {
  const results = new Map<string, Classification>()
  if (!posts.length || !polls.length) return results

  const pollsBlock = buildPollsBlock(polls)
  const postsBlock = buildPostsBlock(posts)

  try {
    const msg = await getAnthropic().messages.create({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 4096,
      temperature: 0.15,
      system: [{ type: 'text', text: SYSTEM_PROMPT }],
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'text',
              text: pollsBlock,
              cache_control: { type: 'ephemeral' },
            },
            {
              type: 'text',
              text: postsBlock,
            },
          ],
        },
      ],
    })

    const text = msg.content
      .filter((b): b is Anthropic.TextBlock => b.type === 'text')
      .map((b) => b.text)
      .join('')

    let parsed: unknown
    try {
      parsed = JSON.parse(stripJsonFences(text))
    } catch {
      // Fallback: try to extract the first JSON array from the response.
      const m = text.match(/\[[\s\S]*\]/)
      parsed = m ? JSON.parse(m[0]) : []
    }

    const items = Array.isArray(parsed)
      ? parsed
      : (parsed as { r?: unknown[]; results?: unknown[] })?.r ??
        (parsed as { results?: unknown[] })?.results ??
        []

    const pollIdSet = new Set(polls.map((p) => p.id))

    for (const raw of items as Array<Record<string, unknown>>) {
      const idx = Number(raw.post_index ?? raw.index ?? -1)
      const pollId = String(raw.poll_id ?? 'none')
      const stanceCode = String(raw.stance ?? 'D').toUpperCase()
      const sentiment = Math.max(0, Math.min(100, Number(raw.sentiment ?? 50)))
      const matchedOption = raw.matched_option == null ? '' : String(raw.matched_option)
      const confidence = Math.max(0, Math.min(1, Number(raw.confidence ?? 0.5)))

      if (pollId === 'none' || !pollIdSet.has(pollId)) continue
      const post = posts[idx]
      if (!post) continue

      const stance = STANCE_MAP[stanceCode] ?? 'Neutral'
      results.set(post.externalId, {
        pollId,
        stance,
        sentiment,
        matchedOption,
        confidence,
        keywords: [],
      })
    }

    const usage = msg.usage as unknown as {
      input_tokens?: number
      output_tokens?: number
      cache_read_input_tokens?: number
      cache_creation_input_tokens?: number
    }
    console.log(
      `[Classify] ${results.size}/${posts.length} matched · ` +
        `in=${usage?.input_tokens ?? '?'} out=${usage?.output_tokens ?? '?'} ` +
        `cache_read=${usage?.cache_read_input_tokens ?? 0} cache_write=${usage?.cache_creation_input_tokens ?? 0}`,
    )
  } catch (e) {
    console.error('[Classify] Failed:', (e as Error).message?.slice(0, 200))
  }

  return results
}
