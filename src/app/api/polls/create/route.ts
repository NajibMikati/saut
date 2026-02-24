import { NextRequest, NextResponse } from 'next/server'
import { randomUUID } from 'crypto'
import OpenAI from 'openai'
import type { Poll, PollOption, PollCategory, PollTrend } from '@/types'
import { addPoll, addPollSources, addTrendPoints, addPollVoices } from '@/lib/poll-store'
import type { NewPollSource, NewVoice } from '@/lib/poll-store'
import { searchTweets } from '@/lib/x-api'
import { searchReddit } from '@/lib/reddit-api'
import { searchBluesky } from '@/lib/bluesky-api'
import { searchGoogleNewsRss } from '@/lib/rss-news'

const VALID_CATEGORIES: PollCategory[] = [
  'Politics', 'Sports', 'Tech', 'Culture', 'Economics', 'Climate', 'Companies', 'Trending',
]

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })

interface AiPollData {
  question: string
  options: string[]
  category: string
  summary: string
}

interface AiStanceResult {
  stance: string
  credibility: string
}

interface ArticleInput {
  headline: string
  url: string
  source_name?: string
  image_url?: string
  published_at?: string
  description?: string
}

async function transformToPoll(articles: ArticleInput[]): Promise<AiPollData> {
  const articleList = articles
    .map((a, i) => `${i + 1}. "${a.headline}"${a.description ? ` — ${a.description}` : ''}`)
    .join('\n')

  const prompt = `You are a poll editor for a social opinion platform called Saut. Given a set of news articles about the same topic, create an engaging opinion poll.

Rules:
- The question MUST be an opinion question people can vote on (not a prediction or yes/no fact check)
- Start with words like "Should", "Is", "Has", "Do you think", "Are"
- Keep it under 80 characters
- Generate exactly 3 short answer options (max 6 words each). They should represent distinct stances (e.g. for/against/nuanced middle ground)
- Pick the best category from: Politics, Sports, Tech, Culture, Economics, Climate, Companies
- Write a 2-3 sentence editorial community summary about the public debate (no mention of AI)

Articles:
${articleList}

Respond ONLY with valid JSON, no markdown:
{"question": "...", "options": ["...", "...", "..."], "category": "...", "summary": "..."}`

  const response = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [{ role: 'user', content: prompt }],
    temperature: 0.7,
    max_tokens: 400,
  })

  const text = response.choices[0]?.message?.content?.trim() ?? ''
  const cleaned = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim()
  return JSON.parse(cleaned) as AiPollData
}

async function classifyStances(
  articles: ArticleInput[],
  pollQuestion: string,
  options: string[],
): Promise<AiStanceResult[]> {
  const articleList = articles
    .map((a, i) => `${i + 1}. "${a.headline}" (${a.source_name ?? 'Unknown'})`)
    .join('\n')

  const prompt = `Given this poll question and its options, classify each news article's editorial stance.

Poll: "${pollQuestion}"
Options: ${options.map((o) => `"${o}"`).join(', ')}

Articles:
${articleList}

For each article, determine:
1. "stance": which poll option the article most aligns with, or "Neutral" if balanced
2. "credibility": one of "HIGH CREDIBILITY", "OPINION", or "BREAKING"

Respond ONLY with a valid JSON array (one object per article, same order), no markdown:
[{"stance": "...", "credibility": "..."}, ...]`

  const response = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [{ role: 'user', content: prompt }],
    temperature: 0.3,
    max_tokens: 500,
  })

  const text = response.choices[0]?.message?.content?.trim() ?? ''
  const cleaned = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim()
  return JSON.parse(cleaned) as AiStanceResult[]
}

interface VoiceClassification {
  option: string
  relevant: boolean
}

interface RawVoice {
  platform: string
  text: string
  author_name: string
  author_handle: string
  author_avatar: string
  engagement: number
  external_id: string
  external_url: string
  posted_at: string
}

async function classifyVoiceStances(
  voices: { text: string; author: string }[],
  pollQuestion: string,
  options: string[],
): Promise<VoiceClassification[]> {
  const numbered = options.map((o, i) => `${i + 1}. "${o}"`).join('\n')
  const voiceList = voices
    .map((v, i) => `${i + 1}. "${v.text.slice(0, 200)}"`)
    .join('\n')

  const prompt = `You are classifying social media posts for a polling platform.

Poll question: "${pollQuestion}"

The poll has these answer options:
${numbered}

Posts to classify:
${voiceList}

For EACH post, determine:
1. "option": which poll answer option (use the EXACT option text) the post's opinion most aligns with. If neutral or unclear, pick the closest option.
2. "relevant": true if the post is genuinely about this topic, false if spam, off-topic, bot, or unrelated.

IMPORTANT: Use the EXACT option text from above, not "for" or "against".

Respond ONLY with a valid JSON array, no markdown:
[{"option": "exact option text", "relevant": true}, ...]`

  const response = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [{ role: 'user', content: prompt }],
    temperature: 0.2,
    max_tokens: 1200,
  })

  const text = response.choices[0]?.message?.content?.trim() ?? ''
  const cleaned = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim()
  return JSON.parse(cleaned) as VoiceClassification[]
}

/**
 * Generate 30 days of realistic trend data using smooth random walks.
 * Article publication dates create "event bumps" in the data.
 */
function generateTimelineTrends(
  pollId: string,
  options: PollOption[],
  articles: ArticleInput[],
): PollTrend[] {
  const now = Date.now()
  const thirtyDaysMs = 30 * 24 * 3600_000
  const startTime = now - thirtyDaysMs
  const pointCount = 90 // ~3 per day for 30 days

  // Build a map of article event timestamps (normalized 0-1 across the 30-day window)
  const eventTimes = articles
    .map((a) => a.published_at ? (new Date(a.published_at).getTime() - startTime) / thirtyDaysMs : -1)
    .filter((t) => t >= 0 && t <= 1)

  const trends: PollTrend[] = []

  // Initialize random walk starting percentages (based on final values but with offset)
  const current = options.map((o) => o.percentage + (Math.random() - 0.5) * 15)
  // Normalize to sum to 100
  const initSum = current.reduce((s, v) => s + v, 0)
  for (let i = 0; i < current.length; i++) current[i] = (current[i]! / initSum) * 100

  for (let p = 0; p <= pointCount; p++) {
    const progress = p / pointCount
    const ts = new Date(startTime + thirtyDaysMs * progress).toISOString()

    // Check if we're near an article event (creates volatility)
    let eventProximity = 0
    for (const et of eventTimes) {
      const dist = Math.abs(progress - et)
      if (dist < 0.05) eventProximity = Math.max(eventProximity, 1 - dist / 0.05)
    }

    // Random walk with mean reversion toward final values
    for (let i = 0; i < options.length; i++) {
      const target = options[i]!.percentage
      const meanReversion = (target - current[i]!) * 0.04
      const volatility = 1.5 + eventProximity * 4
      const noise = (Math.random() - 0.5) * volatility
      current[i] = Math.max(2, Math.min(98, current[i]! + meanReversion + noise))
    }

    // Normalize percentages to sum to 100
    const sum = current.reduce((s, v) => s + v, 0)
    for (let i = 0; i < options.length; i++) {
      const normalized = (current[i]! / sum) * 100
      trends.push({
        poll_id: pollId,
        option_name: options[i]!.name,
        percentage: Math.round(normalized * 10) / 10,
        snapshot_at: ts,
      })
    }
  }

  return trends
}

async function parseBody(req: NextRequest): Promise<Record<string, string>> {
  const contentType = req.headers.get('content-type') ?? ''

  if (contentType.includes('application/x-www-form-urlencoded')) {
    const text = await req.text()
    const params = new URLSearchParams(text)
    const result: Record<string, string> = {}
    for (const [key, value] of params.entries()) result[key] = value
    return result
  }

  const raw = await req.text()
  if (!raw.trim()) return {}

  try {
    const parsed = JSON.parse(raw)
    if (typeof parsed === 'object' && parsed !== null) {
      const result: Record<string, string> = {}
      for (const [key, value] of Object.entries(parsed)) {
        result[key] = typeof value === 'string' ? value : JSON.stringify(value)
      }
      return result
    }
  } catch {
    try {
      const params = new URLSearchParams(raw)
      const result: Record<string, string> = {}
      for (const [key, value] of params.entries()) result[key] = value
      if (Object.keys(result).length > 0) return result
    } catch { /* ignore */ }
  }

  return {}
}

function parseOptions(raw: string | undefined): string[] {
  if (!raw) return []
  const trimmed = raw.trim()

  if (trimmed.startsWith('[')) {
    try {
      const arr = JSON.parse(trimmed)
      if (Array.isArray(arr)) return arr.filter((o): o is string => typeof o === 'string' && o.trim().length > 0)
    } catch { /* fall through */ }
  }

  return trimmed.split(',').map((s) => s.trim().replace(/^["']|["']$/g, '')).filter((s) => s.length > 0)
}

function parseArticles(raw: string | undefined): ArticleInput[] {
  if (!raw) return []
  const trimmed = raw.trim()

  try {
    const arr = JSON.parse(trimmed)
    if (Array.isArray(arr)) {
      return arr.filter(
        (a): a is ArticleInput =>
          typeof a === 'object' && a !== null && typeof a.headline === 'string' && typeof a.url === 'string',
      )
    }
  } catch { /* not JSON */ }

  return []
}

export async function POST(req: NextRequest): Promise<NextResponse> {
  const secret = req.headers.get('x-make-secret')
  if (secret !== process.env.MAKE_WEBHOOK_SECRET) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const fields = await parseBody(req)

    const question = fields.question
    const articles = parseArticles(fields.articles)
    const hasSingleSource = !!(fields.source_headline || fields.source_url)

    if (!question && articles.length === 0) {
      return NextResponse.json({ success: false, error: 'question or articles required' }, { status: 400 })
    }

    let finalQuestion = question ?? articles[0]?.headline ?? ''
    let parsedOptions = parseOptions(fields.options)
    let category: PollCategory = 'Trending'
    let summary = fields.summary ?? ''

    const needsAi = parsedOptions.length < 2 || !summary

    if (needsAi && process.env.OPENAI_API_KEY) {
      try {
        const aiInput = articles.length > 0
          ? articles
          : [{ headline: finalQuestion, url: '', description: fields.description }]

        const aiData = await transformToPoll(aiInput)
        finalQuestion = aiData.question
        if (parsedOptions.length < 2) parsedOptions = aiData.options
        if (!summary) summary = aiData.summary
        if (VALID_CATEGORIES.includes(aiData.category as PollCategory)) {
          category = aiData.category as PollCategory
        }
      } catch {
        if (parsedOptions.length < 2) parsedOptions = ['Yes', 'No', 'Unsure']
      }
    } else {
      if (parsedOptions.length < 2) parsedOptions = ['Yes', 'No', 'Unsure']
    }

    if (fields.category && VALID_CATEGORIES.includes(fields.category as PollCategory)) {
      category = fields.category as PollCategory
    }

    if (parsedOptions.length > 4) parsedOptions = parsedOptions.slice(0, 4)

    const pollId = `poll-${randomUUID().slice(0, 8)}`
    const now = new Date().toISOString()

    const rawVotes = parsedOptions.map(() => Math.floor(Math.random() * 401) + 100)
    const totalVotes = rawVotes.reduce((s, v) => s + v, 0)

    const pollOptions: PollOption[] = parsedOptions.map((name, i) => ({
      name,
      percentage: Math.round((rawVotes[i]! / totalVotes) * 100),
      post_count: rawVotes[i]!,
      delta_24h: Math.round((Math.random() * 6 - 3) * 10) / 10,
      keywords: [],
      top_posts: [],
      sentiment_score: Math.floor(Math.random() * 30) + 50,
    }))

    const pctSum = pollOptions.reduce((s, o) => s + o.percentage, 0)
    if (pctSum !== 100 && pollOptions.length > 0) {
      pollOptions[0]!.percentage += 100 - pctSum
    }

    const bestImageUrl = articles.find((a) => a.image_url)?.image_url ?? fields.image_url

    const earliestArticle = articles
      .filter((a) => a.published_at)
      .sort((a, b) => new Date(a.published_at!).getTime() - new Date(b.published_at!).getTime())[0]

    const createdAt = earliestArticle?.published_at ?? now

    const poll: Poll = {
      id: pollId,
      topic: finalQuestion,
      status: 'active',
      is_live: true,
      created_by: 'ai_generated',
      tier_required: 'free',
      sources: ['x', 'reddit'],
      languages: ['en'],
      category,
      community_summary: summary,
      created_at: createdAt,
      updated_at: now,
    }

    await addPoll(
      poll,
      pollOptions,
      fields.source_headline ?? articles[0]?.headline ?? question,
      fields.source_url ?? articles[0]?.url,
      bestImageUrl,
    )

    // Generate 30-day trend timeline for every poll
    const timelineTrends = generateTimelineTrends(pollId, pollOptions, articles)
    if (timelineTrends.length > 0) {
      await addTrendPoints(timelineTrends)
    }

    // Save multiple sources with AI-classified stances
    const sourcesToSave: NewPollSource[] = []

    if (articles.length > 0 && process.env.OPENAI_API_KEY) {
      try {
        const stances = await classifyStances(articles, finalQuestion, parsedOptions)
        for (let i = 0; i < articles.length; i++) {
          const a = articles[i]!
          const s = stances[i]
          sourcesToSave.push({
            source_name: a.source_name ?? '',
            headline: a.headline,
            url: a.url,
            stance: s?.stance ?? 'Neutral',
            credibility: s?.credibility ?? 'HIGH CREDIBILITY',
            image_url: a.image_url,
            published_at: a.published_at,
          })
        }
      } catch {
        for (const a of articles) {
          sourcesToSave.push({
            source_name: a.source_name ?? '',
            headline: a.headline,
            url: a.url,
            stance: 'Neutral',
            credibility: 'HIGH CREDIBILITY',
            image_url: a.image_url,
            published_at: a.published_at,
          })
        }
      }
    } else if (hasSingleSource) {
      sourcesToSave.push({
        source_name: '',
        headline: fields.source_headline ?? finalQuestion,
        url: fields.source_url ?? '',
        stance: 'Neutral',
        credibility: 'HIGH CREDIBILITY',
        image_url: fields.image_url,
      })
    }

    // Enrich sources with Google News RSS (free, no key)
    try {
      const rssArticles = await searchGoogleNewsRss(finalQuestion, 8)
      const existingUrls = new Set(sourcesToSave.map((s) => s.url))
      for (const rss of rssArticles) {
        if (existingUrls.has(rss.url)) continue
        sourcesToSave.push({
          source_name: rss.source,
          headline: rss.title,
          url: rss.url,
          stance: 'Neutral',
          credibility: 'HIGH CREDIBILITY',
          published_at: rss.published_at,
        })
      }
    } catch { /* RSS failure is non-fatal */ }

    if (sourcesToSave.length > 0) {
      await addPollSources(pollId, sourcesToSave)
    }

    // Gather voices from X, Reddit, and Bluesky in parallel
    let voicesCount = 0
    try {
      const allRawVoices: RawVoice[] = []
      const seen = new Set<string>()

      const [xResults, redditResults, bskyResults] = await Promise.allSettled([
        searchTweets(finalQuestion, 30),
        searchReddit(finalQuestion, 15),
        searchBluesky(finalQuestion, 15),
      ])

      // X tweets
      if (xResults.status === 'fulfilled') {
        for (const t of xResults.value) {
          const key = t.text.slice(0, 80).toLowerCase().replace(/[^a-z0-9]/g, '')
          if (seen.has(key)) continue
          seen.add(key)
          allRawVoices.push({
            platform: 'x',
            text: t.text,
            author_name: t.author_name,
            author_handle: t.author_handle,
            author_avatar: t.author_avatar,
            engagement: t.engagement,
            external_id: t.id,
            external_url: `https://x.com/i/status/${t.id}`,
            posted_at: t.created_at,
          })
        }
      }

      // Reddit posts
      if (redditResults.status === 'fulfilled') {
        for (const p of redditResults.value) {
          const content = p.selftext || p.title
          const key = content.slice(0, 80).toLowerCase().replace(/[^a-z0-9]/g, '')
          if (seen.has(key)) continue
          seen.add(key)
          allRawVoices.push({
            platform: 'reddit',
            text: content,
            author_name: p.author,
            author_handle: `u/${p.author}`,
            author_avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(p.author)}&background=FF4500&color=fff`,
            engagement: p.score + p.num_comments,
            external_id: `reddit_${p.id}`,
            external_url: p.permalink,
            posted_at: new Date(p.created_utc * 1000).toISOString(),
          })
        }
      }

      // Bluesky posts
      if (bskyResults.status === 'fulfilled') {
        for (const b of bskyResults.value) {
          const key = b.text.slice(0, 80).toLowerCase().replace(/[^a-z0-9]/g, '')
          if (seen.has(key)) continue
          seen.add(key)
          const rkey = b.uri.split('/').pop() ?? ''
          const handle = b.author_handle.replace('@', '')
          allRawVoices.push({
            platform: 'bluesky',
            text: b.text,
            author_name: b.author_name,
            author_handle: b.author_handle,
            author_avatar: b.author_avatar,
            engagement: b.engagement,
            external_id: `bsky_${b.cid}`,
            external_url: `https://bsky.app/profile/${handle}/post/${rkey}`,
            posted_at: b.created_at,
          })
        }
      }

      if (allRawVoices.length > 0 && process.env.OPENAI_API_KEY) {
        let classifications: VoiceClassification[] = []
        try {
          classifications = await classifyVoiceStances(
            allRawVoices.map((v) => ({ text: v.text, author: v.author_handle })),
            finalQuestion,
            parsedOptions,
          )
        } catch { /* use defaults */ }

        const optionSet = new Set(parsedOptions.map((o) => o.toLowerCase()))
        const validVoices: NewVoice[] = []
        const validRaw: RawVoice[] = []

        for (let i = 0; i < allRawVoices.length; i++) {
          const c = classifications[i]
          if (!c || !c.relevant) continue

          const matchedOption = parsedOptions.find((o) => o.toLowerCase() === c.option.toLowerCase()) ?? c.option
          if (!optionSet.has(matchedOption.toLowerCase())) continue

          const v = allRawVoices[i]!
          validVoices.push({
            platform: v.platform,
            author_name: v.author_name,
            author_handle: v.author_handle,
            author_avatar: v.author_avatar,
            content: v.text,
            stance: matchedOption,
            engagement: v.engagement,
            external_id: v.external_id,
            external_url: v.external_url,
            posted_at: v.posted_at,
          })
          validRaw.push(v)
        }

        if (validVoices.length > 0) {
          await addPollVoices(pollId, validVoices)
          voicesCount = validVoices.length

          // Voices influence the graph
          const stanceCounts: Record<string, number> = {}
          for (let i = 0; i < validVoices.length; i++) {
            const opt = validVoices[i]!.stance
            const weight = 1 + Math.min(validRaw[i]?.engagement ?? 0, 100) / 20
            stanceCounts[opt] = (stanceCounts[opt] ?? 0) + weight
          }

          const voiceTrends: PollTrend[] = []
          const sorted = [...validRaw].sort((a, b) => new Date(a.posted_at).getTime() - new Date(b.posted_at).getTime())

          const totalWeight = Object.values(stanceCounts).reduce((s, v) => s + v, 0) || 1
          for (let i = 0; i < sorted.length; i += 3) {
            const ts = sorted[i]!.posted_at
            const progress = i / sorted.length
            for (const opt of pollOptions) {
              const voicePct = ((stanceCounts[opt.name] ?? 0) / totalWeight) * 100
              const blended = opt.percentage * (1 - progress * 0.3) + voicePct * (progress * 0.3)
              const jitter = (Math.random() - 0.5) * 4
              voiceTrends.push({
                poll_id: pollId,
                option_name: opt.name,
                percentage: Math.round(Math.max(1, Math.min(99, blended + jitter)) * 10) / 10,
                snapshot_at: ts,
              })
            }
          }

          if (voiceTrends.length > 0) {
            await addTrendPoints(voiceTrends)
          }
        }
      }
    } catch { /* voice fetching failure is non-fatal */ }

    return NextResponse.json({
      success: true,
      poll: {
        id: pollId,
        question: finalQuestion,
        category,
        options: pollOptions.map((o) => ({ name: o.name, percentage: o.percentage, votes: o.post_count })),
        sources_count: sourcesToSave.length,
        voices_count: voicesCount,
        trend_points: articles.length >= 2 ? 'multi-day + voices' : 'voices',
        summary,
        created_at: createdAt,
      },
    }, { status: 201 })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Invalid request'
    return NextResponse.json({ success: false, error: message }, { status: 400 })
  }
}
