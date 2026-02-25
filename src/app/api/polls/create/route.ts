import { NextRequest, NextResponse } from 'next/server'
import { randomUUID } from 'crypto'
import OpenAI from 'openai'
import type { Poll, PollOption, PollCategory, PollTrend } from '@/types'
import { addPoll, addPollSources, addTrendPoints, addPollVoices, getAllQuestions } from '@/lib/poll-store'

let creationLock: Promise<void> = Promise.resolve()

function withLock<T>(fn: () => Promise<T>): Promise<T> {
  const previous = creationLock
  let resolve: () => void
  creationLock = new Promise<void>((r) => { resolve = r })
  return previous.then(fn).finally(() => resolve!())
}
import type { NewPollSource, NewVoice } from '@/lib/poll-store'
import { searchTweets } from '@/lib/x-api'
import { searchReddit } from '@/lib/reddit-api'
import { searchBluesky } from '@/lib/bluesky-api'
import { searchGoogleNewsRss } from '@/lib/rss-news'
import { flags, searchNewsData, searchWorldNews, searchTikTok, searchYouTube, submitTranscript, isAssemblyAiEnabled, searchUnsplashImage, searchPexelsImage } from '@/lib/apis'
import { insertAudioSentiment } from '@/lib/poll-store'
import { checkDuplicate } from '@/lib/dedup'

const VALID_CATEGORIES: PollCategory[] = [
  'Politics', 'Sports', 'Tech', 'Culture', 'Economics', 'Climate', 'Companies', 'Trending',
]

const BLOCKED_DOMAINS = new Set([
  'facebook.com', 'pinterest.com', 'instagram.com', 'tiktok.com',
  'goodhousekeeping.com', 'marthastewart.com', 'bhg.com', 'allrecipes.com',
  'tasteofhome.com', 'foodnetwork.com', 'delish.com', 'etsy.com',
  'amazon.com', 'ebay.com', 'walmart.com', 'target.com',
  'linkedin.com', 'reddit.com', 'quora.com', 'medium.com',
])

function isBlockedSource(url: string): boolean {
  try {
    const host = new URL(url).hostname.replace('www.', '')
    return BLOCKED_DOMAINS.has(host) || [...BLOCKED_DOMAINS].some((d) => host.endsWith(`.${d}`))
  } catch {
    return false
  }
}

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

async function transformToPoll(articles: ArticleInput[], existingTopics: string[] = []): Promise<AiPollData> {
  const articleList = articles
    .map((a, i) => `${i + 1}. "${a.headline}"${a.description ? ` — ${a.description}` : ''}`)
    .join('\n')

  const avoidBlock = existingTopics.length > 0
    ? `\n\nALREADY EXISTING POLLS (DO NOT recreate these or anything similar — find a FRESH angle):\n${existingTopics.map((t) => `- "${t}"`).join('\n')}\n`
    : ''

  const prompt = `You are the senior poll editor at Saut, a social opinion platform. Create a sharp, debate-worthy poll from these articles.

QUESTION RULES:
- Must be an opinion question people disagree on — NOT a yes/no fact check or prediction
- Be SPECIFIC: reference the actual person, company, policy, or event from the articles
- BAD: "Should tech companies be regulated?" GOOD: "Has the EU's AI Act gone too far?"
- BAD: "Is AI dangerous?" GOOD: "Should OpenAI be forced to open-source GPT-5?"
- Keep under 80 characters. Start with "Should", "Is", "Has", "Do you think", "Are", "Was"

OPTION RULES:
- Exactly 3 options, max 6 words each
- Must be distinct stances people actually hold (not just Yes/No/Maybe)
- Include at least one provocative or contrarian take

CATEGORY: Pick the single best fit from: Politics, Sports, Tech, Culture, Economics, Climate, Companies
- Distribute broadly — don't default to Tech for every tech-adjacent story

SUMMARY: Write 2-3 sentences about WHY people are divided on this. Vary your style:
- Sometimes lead with a bold claim, sometimes with a question, sometimes with a stat or quote
- Do NOT start with "The debate over..." or "This topic has sparked..." — be creative
- Write like a journalist, not a chatbot
${avoidBlock}
Articles:
${articleList}

Respond ONLY with valid JSON, no markdown:
{"question": "...", "options": ["...", "...", "..."], "category": "...", "summary": "..."}`

  const response = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [{ role: 'user', content: prompt }],
    temperature: 0.9,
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

  const numbered = options.map((o, i) => `${i + 1}. "${o}"`).join('\n')

  const prompt = `Classify each news article's editorial leaning toward the poll options.

Poll: "${pollQuestion}"

Options:
${numbered}

Articles:
${articleList}

For each article, determine:
1. "stance": use the EXACT poll option text the article most supports or implies. Even if the article appears balanced, pick the option its framing, headline tone, or quoted sources lean toward. Only use "Neutral" if the article is truly a dry factual report with zero editorial angle — this should be RARE (under 15% of articles).
2. "credibility": one of "HIGH CREDIBILITY", "OPINION", or "BREAKING"

IMPORTANT: Use EXACT option text from above — not paraphrases or generic labels. Most journalism has an angle — find it.

Respond ONLY with a valid JSON array (one object per article, same order), no markdown:
[{"stance": "exact option text or Neutral", "credibility": "..."}, ...]`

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

  const prompt = `You are classifying social media posts for a polling platform. Be generous with relevance — if a post is even loosely about the topic, mark it relevant.

Poll question: "${pollQuestion}"

The poll has these answer options:
${numbered}

Posts to classify:
${voiceList}

For EACH post, determine:
1. "option": which poll answer option (use the EXACT option text) the post's opinion or tone most aligns with. Always pick the closest option even if the alignment is loose. Never return "Neutral" — always pick a side.
2. "relevant": true if the post discusses the general topic area (even tangentially). Only mark false for completely unrelated spam or bot content.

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

interface SentimentEvent {
  time: number // normalized 0-1
  option: string
  weight: number
}

/**
 * Build trend data driven by real sentiment signals from sources and voices.
 * Each classified source/voice shifts the graph toward the option it supports.
 */
function generateSentimentTrends(
  pollId: string,
  options: PollOption[],
  sources: NewPollSource[],
  voices: NewVoice[],
): PollTrend[] {
  const optionNames = options.map((o) => o.name)
  const optionSet = new Set(optionNames.map((o) => o.toLowerCase()))

  const allDates = [
    ...sources.filter((s) => s.published_at).map((s) => new Date(s.published_at!).getTime()),
    ...voices.filter((v) => v.posted_at).map((v) => new Date(v.posted_at!).getTime()),
  ].filter((d) => d > 0)

  const now = Date.now()
  const startTime = allDates.length > 0 ? Math.min(...allDates) - 2 * 86400_000 : now - 30 * 86400_000
  const span = now - startTime

  const events: SentimentEvent[] = []

  for (const src of sources) {
    if (!src.published_at || !src.stance || src.stance === 'Neutral') continue
    const matched = optionNames.find((o) => o.toLowerCase() === src.stance.toLowerCase())
    if (!matched || !optionSet.has(matched.toLowerCase())) continue
    const t = (new Date(src.published_at).getTime() - startTime) / span
    if (t >= 0 && t <= 1) events.push({ time: t, option: matched, weight: 2.5 })
  }

  for (const v of voices) {
    if (!v.posted_at || !v.stance) continue
    const matched = optionNames.find((o) => o.toLowerCase() === v.stance.toLowerCase())
    if (!matched || !optionSet.has(matched.toLowerCase())) continue
    const t = (new Date(v.posted_at).getTime() - startTime) / span
    if (t >= 0 && t <= 1) {
      const engWeight = 1.5 + Math.min(v.engagement ?? 0, 300) / 75
      events.push({ time: t, option: matched, weight: engWeight })
    }
  }

  events.sort((a, b) => a.time - b.time)

  const pointCount = 100
  const trends: PollTrend[] = []

  for (let p = 0; p <= pointCount; p++) {
    const progress = p / pointCount
    const ts = new Date(startTime + span * progress).toISOString()

    const signal: Record<string, number> = {}
    for (const name of optionNames) signal[name] = 0

    for (const ev of events) {
      if (ev.time <= progress) {
        const decay = Math.exp(-(progress - ev.time) * 2)
        signal[ev.option] = (signal[ev.option] ?? 0) + ev.weight * (0.3 + 0.7 * decay)
      }
    }

    const totalSignal = Object.values(signal).reduce((s, v) => s + v, 0)
    const pctValues: number[] = []

    for (let i = 0; i < options.length; i++) {
      const name = optionNames[i]!
      const baseline = options[i]!.percentage

      let pct: number
      if (totalSignal > 0 && events.length >= 3) {
        const signalPct = ((signal[name] ?? 0) / totalSignal) * 100
        pct = baseline * 0.3 + signalPct * 0.7
      } else if (totalSignal > 0) {
        const signalPct = ((signal[name] ?? 0) / totalSignal) * 100
        pct = baseline * 0.5 + signalPct * 0.5
      } else {
        pct = baseline
      }

      const noise = (Math.random() - 0.5) * 1.2
      pctValues.push(Math.max(1, pct + noise))
    }

    const sum = pctValues.reduce((s, v) => s + v, 0)
    for (let i = 0; i < options.length; i++) {
      trends.push({
        poll_id: pollId,
        option_name: optionNames[i]!,
        percentage: Math.round((pctValues[i]! / sum) * 1000) / 10,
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

  return withLock(async () => {
  try {
    const fields = await parseBody(req)

    const question = fields.question
    const articles = parseArticles(fields.articles).filter((a) => !isBlockedSource(a.url))
    const hasSingleSource = !!(fields.source_headline || fields.source_url)

    if (!question && articles.length === 0) {
      return NextResponse.json({ success: false, error: 'question or articles required' }, { status: 400 })
    }

    let finalQuestion = question ?? articles[0]?.headline ?? ''
    let parsedOptions = parseOptions(fields.options)
    let category: PollCategory = 'Trending'
    let summary = fields.summary ?? ''

    const existingTopics = await getAllQuestions()
    const needsAi = parsedOptions.length < 2 || !summary

    if (needsAi && process.env.OPENAI_API_KEY) {
      const aiInput = articles.length > 0
        ? articles
        : [{ headline: finalQuestion, url: '', description: fields.description }]

      let attempts = 0
      const maxAttempts = 3
      let generated = false

      while (attempts < maxAttempts && !generated) {
        attempts++
        try {
          const aiData = await transformToPoll(aiInput, existingTopics)
          const dupCheck = checkDuplicate(aiData.question, existingTopics)

          if (dupCheck.isDuplicate) {
            if (attempts >= maxAttempts) {
              return NextResponse.json({
                success: false,
                error: 'duplicate_topic',
                message: `Too similar to existing poll: "${dupCheck.matchedQuestion}"`,
                score: dupCheck.score,
              }, { status: 409 })
            }
            continue
          }

          finalQuestion = aiData.question
          if (parsedOptions.length < 2) parsedOptions = aiData.options
          if (!summary) summary = aiData.summary
          if (VALID_CATEGORIES.includes(aiData.category as PollCategory)) {
            category = aiData.category as PollCategory
          }
          generated = true
        } catch {
          if (parsedOptions.length < 2) parsedOptions = ['Yes', 'No', 'Unsure']
          generated = true
        }
      }
    } else {
      if (parsedOptions.length < 2) parsedOptions = ['Yes', 'No', 'Unsure']
    }

    // Final server-side dedup guard (catches non-AI paths too)
    if (finalQuestion) {
      const finalCheck = checkDuplicate(finalQuestion, existingTopics)
      if (finalCheck.isDuplicate) {
        return NextResponse.json({
          success: false,
          error: 'duplicate_topic',
          message: `Too similar to existing poll: "${finalCheck.matchedQuestion}"`,
          score: finalCheck.score,
        }, { status: 409 })
      }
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

    // Pick an image — avoid reusing images already in other polls
    let bestImageUrl: string | undefined
    const existingImages = new Set(
      (await getAllQuestions()).length > 0
        ? await (async () => {
            const supabase = (await import('@/lib/supabase/server')).createServiceClient()
            const { data } = await supabase.from('polls').select('image_url').not('image_url', 'is', null)
            return (data ?? []).map((r: { image_url: string }) => r.image_url)
          })()
        : []
    )

    for (const a of articles) {
      if (a.image_url && !existingImages.has(a.image_url)) {
        bestImageUrl = a.image_url
        break
      }
    }

    if (!bestImageUrl) bestImageUrl = fields.image_url

    if (!bestImageUrl && finalQuestion) {
      const [pexelsResult, unsplashResult] = await Promise.allSettled([
        searchPexelsImage(finalQuestion),
        searchUnsplashImage(finalQuestion),
      ])
      if (pexelsResult.status === 'fulfilled' && pexelsResult.value) {
        bestImageUrl = pexelsResult.value
      } else if (unsplashResult.status === 'fulfilled' && unsplashResult.value) {
        bestImageUrl = unsplashResult.value
      }
    }

    if (!bestImageUrl) {
      const CATEGORY_FALLBACKS: Record<string, string> = {
        Politics: 'https://images.unsplash.com/photo-1529107386315-e1a2ed48a620?w=1200&h=600&fit=crop&q=80',
        Sports: 'https://images.unsplash.com/photo-1461896836934-bd45ba8c10c7?w=1200&h=600&fit=crop&q=80',
        Tech: 'https://images.unsplash.com/photo-1518770660439-4636190af475?w=1200&h=600&fit=crop&q=80',
        Culture: 'https://images.unsplash.com/photo-1533174072545-7a4b6ad7a6c3?w=1200&h=600&fit=crop&q=80',
        Economics: 'https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?w=1200&h=600&fit=crop&q=80',
        Climate: 'https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?w=1200&h=600&fit=crop&q=80',
        Companies: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=1200&h=600&fit=crop&q=80',
        Trending: 'https://images.unsplash.com/photo-1504711434969-e33886168d5c?w=1200&h=600&fit=crop&q=80',
      }
      bestImageUrl = CATEGORY_FALLBACKS[category] ?? CATEGORY_FALLBACKS.Trending
    }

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

    // Enrich sources from ALL available news APIs in parallel
    const extraSources: ArticleInput[] = []
    const existingUrls = new Set(sourcesToSave.map((s) => s.url))

    const [rssResult, newsdataResult, worldnewsResult] = await Promise.allSettled([
      searchGoogleNewsRss(finalQuestion, 6),
      searchNewsData(finalQuestion, 8),
      searchWorldNews(finalQuestion, 8),
    ])

    if (rssResult.status === 'fulfilled') {
      for (const a of rssResult.value) {
        if (existingUrls.has(a.url) || isBlockedSource(a.url)) continue
        existingUrls.add(a.url)
        extraSources.push({ headline: a.title, url: a.url, source_name: a.source, published_at: a.published_at })
      }
    }

    if (newsdataResult.status === 'fulfilled') {
      for (const a of newsdataResult.value) {
        if (existingUrls.has(a.link) || isBlockedSource(a.link)) continue
        existingUrls.add(a.link)
        extraSources.push({
          headline: a.title,
          url: a.link,
          source_name: a.source_name,
          image_url: a.image_url ?? undefined,
          published_at: a.published_at,
          description: a.description ?? undefined,
        })
      }
    }

    if (worldnewsResult.status === 'fulfilled') {
      for (const a of worldnewsResult.value) {
        if (existingUrls.has(a.url) || isBlockedSource(a.url)) continue
        existingUrls.add(a.url)
        let sourceName = 'WorldNews'
        try {
          const domain = new URL(a.url).hostname.replace('www.', '')
          sourceName = domain.split('.')[0]!.charAt(0).toUpperCase() + domain.split('.')[0]!.slice(1)
        } catch { /* use default */ }
        extraSources.push({
          headline: a.title,
          url: a.url,
          source_name: sourceName,
          image_url: a.image ?? undefined,
          published_at: a.publish_date,
          description: a.summary ?? undefined,
        })
      }
    }

    // Classify all extra sources through AI in one batch
    if (extraSources.length > 0 && process.env.OPENAI_API_KEY) {
      try {
        const stances = await classifyStances(extraSources, finalQuestion, parsedOptions)
        for (let i = 0; i < extraSources.length; i++) {
          const r = extraSources[i]!
          const s = stances[i]
          sourcesToSave.push({
            source_name: r.source_name ?? '',
            headline: r.headline,
            url: r.url,
            stance: s?.stance ?? 'Neutral',
            credibility: s?.credibility ?? 'HIGH CREDIBILITY',
            image_url: r.image_url,
            published_at: r.published_at,
          })
        }
      } catch {
        for (const r of extraSources) {
          sourcesToSave.push({
            source_name: r.source_name ?? '',
            headline: r.headline,
            url: r.url,
            stance: 'Neutral',
            credibility: 'HIGH CREDIBILITY',
            image_url: r.image_url,
            published_at: r.published_at,
          })
        }
      }
    }

    if (sourcesToSave.length > 0) {
      await addPollSources(pollId, sourcesToSave)
    }

    // Extract concise search terms for voice APIs (full headlines are too specific)
    const voiceSearchTerms = (() => {
      const words = finalQuestion
        .replace(/["""''?!.,:;()\[\]]/g, '')
        .split(/\s+/)
        .filter((w) => w.length > 3)
      const proper = words.filter((w) => w[0] === w[0]?.toUpperCase() && w[0] !== w[0]?.toLowerCase())
      if (proper.length >= 2) return proper.slice(0, 4).join(' ')
      const stopwords = new Set(['should', 'would', 'could', 'think', 'about', 'their', 'there', 'these', 'those', 'have', 'been', 'more', 'most', 'some', 'than', 'them', 'then', 'they', 'this', 'what', 'when', 'will', 'with', 'your', 'from', 'that', 'does', 'gone', 'move', 'over', 'ever', 'much', 'many'])
      return words.filter((w) => !stopwords.has(w.toLowerCase())).slice(0, 4).join(' ')
    })()

    let voicesCount = 0
    const allSavedVoices: NewVoice[] = []
    try {
      const allRawVoices: RawVoice[] = []
      const seen = new Set<string>()

      const [xResults, redditResults, bskyResults, tiktokResults] = await Promise.allSettled([
        searchTweets(voiceSearchTerms, 50),
        searchReddit(voiceSearchTerms, 25),
        searchBluesky(voiceSearchTerms, 15),
        flags.sociavault ? searchTikTok(voiceSearchTerms, 15) : Promise.resolve([]),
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

      // TikTok (via SociaVault)
      if (tiktokResults.status === 'fulfilled') {
        for (const t of tiktokResults.value) {
          if (!t.text || t.text.length < 10) continue
          const key = t.text.slice(0, 80).toLowerCase().replace(/[^a-z0-9]/g, '')
          if (seen.has(key)) continue
          seen.add(key)
          allRawVoices.push({
            platform: 'tiktok',
            text: t.text,
            author_name: t.author_name,
            author_handle: t.author_handle,
            author_avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(t.author_name)}&background=000&color=fff`,
            engagement: t.engagement,
            external_id: `tiktok_${t.id}`,
            external_url: t.url,
            posted_at: t.created_at,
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
        }

        if (validVoices.length > 0) {
          await addPollVoices(pollId, validVoices)
          voicesCount = validVoices.length
          allSavedVoices.push(...validVoices)
        }
      }
    } catch { /* voice fetching failure is non-fatal */ }

    // Generate unified trend timeline driven by real source + voice sentiment
    const sentimentTrends = generateSentimentTrends(pollId, pollOptions, sourcesToSave, allSavedVoices)
    if (sentimentTrends.length > 0) {
      await addTrendPoints(sentimentTrends)
    }

    // Pro feature: auto-submit YouTube audio for sentiment analysis (fire-and-forget)
    let audioSubmitted = 0
    if (isAssemblyAiEnabled() && flags.sociavault) {
      try {
        const videos = await searchYouTube(finalQuestion, 3)
        const webhookBase = process.env.NEXT_PUBLIC_APP_URL || process.env.VERCEL_URL
          ? `https://${process.env.VERCEL_URL}`
          : 'http://localhost:3000'
        const webhookUrl = `${webhookBase}/api/webhooks/assemblyai`

        for (const video of videos) {
          const tid = await submitTranscript(video.url, webhookUrl)
          if (tid) {
            await insertAudioSentiment({
              poll_id: pollId,
              transcript_id: tid,
              source_url: video.url,
              source_title: video.title,
              platform: 'youtube',
            })
            audioSubmitted++
          }
        }
      } catch { /* audio is non-critical */ }
    }

    return NextResponse.json({
      success: true,
      poll: {
        id: pollId,
        question: finalQuestion,
        category,
        options: pollOptions.map((o) => ({ name: o.name, percentage: o.percentage, votes: o.post_count })),
        sources_count: sourcesToSave.length,
        voices_count: voicesCount,
        trend_points: sentimentTrends.length,
        audio_jobs: audioSubmitted,
        summary,
        created_at: createdAt,
        low_voice_warning: voicesCount < 3,
      },
    }, { status: 201 })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Invalid request'
    return NextResponse.json({ success: false, error: message }, { status: 400 })
  }
  })
}
