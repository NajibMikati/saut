import { NextRequest, NextResponse } from 'next/server'
import { randomUUID } from 'crypto'
import OpenAI from 'openai'
import type { Poll, PollOption, PollCategory, PollTrend } from '@/types'
import { addPoll, addPollSources, addTrendPoints, addPollVoices, getAllQuestions, updatePollFields } from '@/lib/poll-store'

import type { NewPollSource, NewVoice } from '@/lib/poll-store'
import { searchAllPlatforms } from '@/lib/apis/apidirect'
import { searchReddit } from '@/lib/reddit-api'
import { searchGoogleNewsRss } from '@/lib/rss-news'
import { searchNewsData, searchWorldNews, searchUnsplashImage, searchPexelsImage, extractCountries, findRelatedMarkets } from '@/lib/apis'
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
  'dailymail.co.uk', 'dailymail.com',
])

const BLOCKED_SOURCE_NAMES = new Set([
  'daily mail', 'dailymail', 'facebook', 'pinterest', 'instagram',
  'tiktok', 'good housekeeping', 'martha stewart', 'allrecipes',
  'food network', 'etsy', 'amazon', 'ebay', 'walmart', 'target',
  'linkedin', 'quora', 'medium',
])

function isBlockedSource(url: string, sourceName?: string): boolean {
  if (sourceName) {
    const nameKey = sourceName.trim().toLowerCase()
    if (BLOCKED_SOURCE_NAMES.has(nameKey)) return true
  }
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

// AiStanceResult is now AiStanceResultFull (defined below with `relevant` field)

interface ArticleInput {
  headline: string
  url: string
  source_name?: string
  image_url?: string
  published_at?: string
  description?: string
}

async function transformToPoll(
  articles: ArticleInput[],
  existingTopics: string[] = [],
  topicAnchor?: string,
): Promise<AiPollData> {
  const articleList = articles
    .map((a, i) => `${i + 1}. "${a.headline}"${a.description ? ` — ${a.description}` : ''}`)
    .join('\n')

  const avoidBlock = existingTopics.length > 0
    ? `\n\nALREADY EXISTING POLLS (DO NOT recreate these or anything similar — find a FRESH angle):\n${existingTopics.map((t) => `- "${t}"`).join('\n')}\n`
    : ''

  const anchorBlock = topicAnchor
    ? `\nORIGINAL TOPIC: "${topicAnchor}"\nThe poll MUST be about this specific topic. Do NOT create a poll about a different subject even if some articles mention other things.\n`
    : ''

  const prompt = `You are the senior poll editor at Saut, a global social opinion platform. Create a sharp, debate-worthy poll from these articles.

Today's date: ${new Date().toISOString().slice(0, 10)}
${anchorBlock}
QUESTION RULES:
- The poll MUST be about something currently happening or an OPEN decision yet to be resolved
- If the articles describe something that already happened (a trade, election result, verdict), frame the question around the ONGOING CONSEQUENCES or CURRENT debate, not the past event itself
- BAD: "Should the Mavericks trade Doncic?" (if the trade already happened) GOOD: "Has the Doncic trade hurt the Mavericks?"
- Must be an opinion question people disagree on — NOT a yes/no fact check or prediction
- Be SPECIFIC: reference the actual person, company, policy, or event
- The question MUST be NEUTRAL and non-leading. Do NOT embed a bias or assume guilt/failure.
- BAD (leading): "Should Trump be investigated for X?" or "Has Biden mishandled Y?"
- GOOD (neutral): "Will Trump's tariffs help or hurt the US economy?" or "Is the government shutdown justified?"
- BAD (leading): "Should X be punished?" GOOD (neutral): "Is X's approach the right one?"
- Frame questions so both sides feel their view is represented fairly
- Keep under 80 characters. Start with "Should", "Is", "Has", "Do you think", "Are", "Was", "Will"

OPTION RULES:
- Exactly 3 options, max 6 words each
- Must be distinct stances people actually hold (not just Yes/No/Maybe)
- Options should represent genuinely different positions, not loaded vs neutral

CATEGORY: Pick the single best fit from: Politics, Sports, Tech, Culture, Economics, Climate, Companies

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

interface AiStanceResultFull {
  stance: string
  credibility: string
  relevant: boolean
}

async function classifyStances(
  articles: ArticleInput[],
  pollQuestion: string,
  options: string[],
): Promise<AiStanceResultFull[]> {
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
1. "relevant": true if the article is actually about the poll topic. false if it's completely unrelated (different subject, different person, different event). Be strict — off-topic articles hurt quality.
2. "stance": use the EXACT poll option text the article most supports or implies. Even if the article appears balanced, pick the option its framing, headline tone, or quoted sources lean toward. Only use "Neutral" if the article is truly a dry factual report with zero editorial angle — this should be RARE (under 15% of articles).
3. "credibility": one of "HIGH CREDIBILITY", "OPINION", or "BREAKING"

IMPORTANT: Use EXACT option text from above — not paraphrases or generic labels. Most journalism has an angle — find it.

Respond ONLY with a valid JSON array (one object per article, same order), no markdown:
[{"relevant": true, "stance": "exact option text or Neutral", "credibility": "..."}, ...]`

  const response = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [{ role: 'user', content: prompt }],
    temperature: 0.3,
    max_tokens: 800,
  })

  const text = response.choices[0]?.message?.content?.trim() ?? ''
  const cleaned = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim()
  return JSON.parse(cleaned) as AiStanceResultFull[]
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

For EACH post:
1. "relevant": Does this post actually discuss the SPECIFIC topic in the poll question? The post must reference the same subject/event/person. A post about a different topic from the same broad category is NOT relevant. Be strict: only mark true if the post clearly relates to this specific debate.
2. "option": If relevant, which poll option (EXACT text) does the post's opinion lean toward? Always pick a side — never return "Neutral".

IMPORTANT: Use EXACT option text from the list above.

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

  try {
    const fields = await parseBody(req)

    const question = fields.question
    const topicAnchor = fields.topic_anchor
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
          const aiData = await transformToPoll(aiInput, existingTopics, topicAnchor)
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

    // Final server-side dedup guard — re-fetch FRESH from DB to catch concurrent creations
    if (finalQuestion) {
      const freshTopics = await getAllQuestions()
      const finalCheck = checkDuplicate(finalQuestion, freshTopics)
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

    const earliestArticle = articles
      .filter((a) => a.published_at)
      .sort((a, b) => new Date(a.published_at!).getTime() - new Date(b.published_at!).getTime())[0]

    const createdAt = earliestArticle?.published_at ?? now

    // Insert poll EARLY with fallback image so concurrent requests see it in DB immediately
    const fallbackImage = CATEGORY_FALLBACKS[category] ?? CATEGORY_FALLBACKS.Trending!

    const poll: Poll = {
      id: pollId,
      topic: finalQuestion,
      status: 'active',
      is_live: true,
      created_by: 'ai_generated',
      tier_required: 'free',
      sources: ['x', 'reddit', 'linkedin', 'forums'],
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
      fallbackImage,
    )

    // Extract focused keywords once, reuse for images and voices
    const searchKeywords = (() => {
      const raw = finalQuestion.replace(/["""''?!.,:;()\[\]]/g, '').split(/\s+/).filter((w) => w.length > 1)
      const stopwords = new Set(['should', 'would', 'could', 'think', 'about', 'their', 'there', 'these', 'those', 'have', 'been', 'more', 'most', 'some', 'than', 'them', 'then', 'they', 'this', 'what', 'when', 'will', 'with', 'your', 'from', 'that', 'does', 'gone', 'move', 'over', 'ever', 'much', 'many', 'has', 'are', 'the', 'for', 'you', 'too', 'far', 'can', 'its', 'was', 'were', 'not', 'all', 'do', 'is', 'in', 'on', 'an', 'or', 'be', 'to', 'of', 'if', 'by', 'at', 'so', 'no', 'up', 'prioritize', 'focus', 'embrace', 'regulate'])
      const isAcronym = (w: string) => /^[A-Z]{2,}$/.test(w)
      const proper = raw.slice(1).filter((w) => (isAcronym(w) || (/^[A-Z]/.test(w) && w.length > 2)))
      const content = raw.filter((w) => w.length > 2 && !stopwords.has(w.toLowerCase()))
      const combined = [...new Set([...proper, ...content.filter((w) => !proper.includes(w))])].slice(0, 6)
      return combined.join(' ')
    })()

    // Broader fallback query: just the 2-3 most important keywords (proper nouns first)
    const broadKeywords = (() => {
      const raw = finalQuestion.replace(/["""''?!.,:;()\[\]]/g, '').split(/\s+/).filter((w) => w.length > 1)
      const isAcronym = (w: string) => /^[A-Z]{2,}$/.test(w)
      const proper = raw.slice(1).filter((w) => (isAcronym(w) || (/^[A-Z]/.test(w) && w.length > 2)))
      if (proper.length >= 2) return proper.slice(0, 3).join(' ')
      const stopwords = new Set(['should', 'would', 'could', 'think', 'about', 'their', 'there', 'these', 'those', 'have', 'been', 'more', 'most', 'some', 'than', 'them', 'then', 'they', 'this', 'what', 'when', 'will', 'with', 'your', 'from', 'that', 'does', 'gone', 'move', 'over', 'the', 'for', 'you', 'too', 'far', 'can', 'its', 'was', 'not', 'all', 'do', 'is', 'in', 'on', 'an', 'or', 'be', 'to', 'of', 'if', 'by', 'at', 'so', 'no', 'up'])
      return raw.filter((w) => w.length > 2 && !stopwords.has(w.toLowerCase())).slice(0, 3).join(' ')
    })()

    console.log(`[keywords] question="${finalQuestion.slice(0, 60)}" search="${searchKeywords}" broad="${broadKeywords}"`)

    // Now search for a better image using focused keywords
    let bestImageUrl: string | undefined
    try {
      const imageQuery = searchKeywords || category
      const [unsplashResult, pexelsResult] = await Promise.allSettled([
        searchUnsplashImage(imageQuery),
        searchPexelsImage(imageQuery),
      ])
      if (unsplashResult.status === 'fulfilled' && unsplashResult.value) {
        bestImageUrl = unsplashResult.value
      } else if (pexelsResult.status === 'fulfilled' && pexelsResult.value) {
        bestImageUrl = pexelsResult.value
      }
      if (bestImageUrl) {
        await updatePollFields(pollId, { image_url: bestImageUrl })
      }
    } catch { /* keep fallback image */ }

    // Save multiple sources with AI-classified stances
    const sourcesToSave: NewPollSource[] = []

    if (articles.length > 0 && process.env.OPENAI_API_KEY) {
      try {
        const stances = await classifyStances(articles, finalQuestion, parsedOptions)
        for (let i = 0; i < articles.length; i++) {
          const a = articles[i]!
          const s = stances[i]
          if (s && s.relevant === false) continue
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
      searchGoogleNewsRss(searchKeywords, 8),
      searchNewsData(searchKeywords, 8),
      searchWorldNews(searchKeywords, 8),
    ])

    if (rssResult.status === 'fulfilled') {
      for (const a of rssResult.value) {
        if (existingUrls.has(a.url) || isBlockedSource(a.url, a.source)) continue
        existingUrls.add(a.url)
        extraSources.push({ headline: a.title, url: a.url, source_name: a.source, published_at: a.published_at })
      }
    }

    if (newsdataResult.status === 'fulfilled') {
      for (const a of newsdataResult.value) {
        if (existingUrls.has(a.link) || isBlockedSource(a.link, a.source_name)) continue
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
        if (existingUrls.has(a.url) || isBlockedSource(a.url, undefined)) continue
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

    // Classify all extra sources through AI and filter out irrelevant ones
    if (extraSources.length > 0 && process.env.OPENAI_API_KEY) {
      try {
        const stances = await classifyStances(extraSources, finalQuestion, parsedOptions)
        for (let i = 0; i < extraSources.length; i++) {
          const r = extraSources[i]!
          const s = stances[i]
          if (s && s.relevant === false) continue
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

    // Voice search: try focused keywords first, then broader fallback if results are sparse
    let voicesCount = 0
    const allSavedVoices: NewVoice[] = []
    try {
      const allRawVoices: RawVoice[] = []
      const seen = new Set<string>()

      const [adResults, redditFallback] = await Promise.allSettled([
        searchAllPlatforms(searchKeywords, { twitter: 30, reddit: 25, forums: 15 }),
        searchReddit(searchKeywords, 25),
      ])

      const ad = adResults.status === 'fulfilled' ? adResults.value : { twitter: [], reddit: [], forums: [] }
      const redditPosts = redditFallback.status === 'fulfilled' ? redditFallback.value : []

      console.log(`[voices] search="${searchKeywords}" ad_twitter=${ad.twitter.length} ad_reddit=${ad.reddit.length} ad_forums=${ad.forums.length} reddit_fallback=${redditPosts.length}`)

      // If initial search returned very few results, try broader keywords
      const initialTotal = ad.twitter.length + ad.reddit.length + ad.forums.length + redditPosts.length
      if (initialTotal < 8 && broadKeywords && broadKeywords !== searchKeywords) {
        console.log(`[voices] sparse results (${initialTotal}), trying broader: "${broadKeywords}"`)
        const [broadAd, broadReddit] = await Promise.allSettled([
          searchAllPlatforms(broadKeywords, { twitter: 20, reddit: 15, forums: 10 }),
          searchReddit(broadKeywords, 15),
        ])
        if (broadAd.status === 'fulfilled') {
          ad.twitter.push(...broadAd.value.twitter)
          ad.reddit.push(...broadAd.value.reddit)
          ad.forums.push(...broadAd.value.forums)
        }
        if (broadReddit.status === 'fulfilled') {
          redditPosts.push(...broadReddit.value)
        }
        console.log(`[voices] after broad: twitter=${ad.twitter.length} reddit=${ad.reddit.length} forums=${ad.forums.length} reddit_fb=${redditPosts.length}`)
      }

      function clip(text: string, max = 280): string {
        return text.length > max ? text.slice(0, max) + '…' : text
      }

      const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000
      function isTooOld(dateStr: string | undefined): boolean {
        if (!dateStr) return false
        const ts = new Date(dateStr).getTime()
        if (isNaN(ts)) return false
        return (Date.now() - ts) > SEVEN_DAYS_MS
      }

      // API Direct — Twitter posts
      for (const p of ad.twitter) {
        if (isTooOld(p.date)) continue
        const text = clip(p.snippet || p.title || '')
        if (text.length < 25) continue
        const key = text.slice(0, 80).toLowerCase().replace(/[^a-z0-9]/g, '')
        if (seen.has(key)) continue
        seen.add(key)
        allRawVoices.push({
          platform: 'x',
          text,
          author_name: p.author || 'Unknown',
          author_handle: p.author ? `@${p.author}` : '@unknown',
          author_avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(p.author || 'U')}&background=111111&color=fff`,
          engagement: (p.likes ?? 0) + (p.retweets ?? 0) + (p.replies ?? 0),
          external_id: p.url,
          external_url: p.url,
          posted_at: p.date ? new Date(p.date).toISOString() : new Date().toISOString(),
        })
      }

      // API Direct — Reddit posts
      for (const p of ad.reddit) {
        if (isTooOld(p.date)) continue
        const text = clip(p.snippet || p.title || '')
        if (text.length < 20) continue
        const key = text.slice(0, 80).toLowerCase().replace(/[^a-z0-9]/g, '')
        if (seen.has(key)) continue
        seen.add(key)
        allRawVoices.push({
          platform: 'reddit',
          text,
          author_name: p.author || 'unknown',
          author_handle: `u/${p.author || 'unknown'}`,
          author_avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(p.author || 'R')}&background=FF4500&color=fff`,
          engagement: (p.likes ?? 0) + (p.comments ?? 0),
          external_id: p.url,
          external_url: p.url,
          posted_at: p.date ? new Date(p.date).toISOString() : new Date().toISOString(),
        })
      }

      // API Direct — Forum posts
      for (const p of ad.forums) {
        if (isTooOld(p.date)) continue
        const text = clip(p.snippet || p.title || '')
        if (text.length < 20) continue
        const key = text.slice(0, 80).toLowerCase().replace(/[^a-z0-9]/g, '')
        if (seen.has(key)) continue
        seen.add(key)
        const srcName = (p.source || p.domain || 'forum').toLowerCase()
        allRawVoices.push({
          platform: srcName.includes('linkedin') ? 'linkedin' : 'forum',
          text,
          author_name: p.author || p.title?.slice(0, 20) || 'Anonymous',
          author_handle: p.author || 'anonymous',
          author_avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(p.author || 'F')}&background=0A66C2&color=fff`,
          engagement: (p.likes ?? 0) + (p.comments ?? 0),
          external_id: p.url,
          external_url: p.url,
          posted_at: p.date ? new Date(p.date).toISOString() : new Date().toISOString(),
        })
      }

      // Reddit public JSON fallback (supplements API Direct)
      for (const p of redditPosts) {
        const raw = p.selftext && p.selftext.length > 30 ? p.selftext : p.title
        const content = clip(raw)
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
        const candidateVoices: (NewVoice & { _platform: string })[] = []
        const relevantCount = classifications.filter((c) => c?.relevant).length

        for (let i = 0; i < allRawVoices.length; i++) {
          const c = classifications[i]
          if (!c) continue
          if (!c.relevant && relevantCount >= 5) continue

          const matchedOption = parsedOptions.find((o) => o.toLowerCase() === c.option.toLowerCase()) ?? c.option
          if (!optionSet.has(matchedOption.toLowerCase())) continue

          const v = allRawVoices[i]!
          candidateVoices.push({
            _platform: v.platform,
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

        // Balance platforms: max 6 per platform, prioritize diversity
        const MAX_PER_PLATFORM = 6
        const MAX_TOTAL = 18
        const byPlatform: Record<string, typeof candidateVoices> = {}
        for (const v of candidateVoices) {
          ;(byPlatform[v._platform] ??= []).push(v)
        }
        for (const plat of Object.keys(byPlatform)) {
          byPlatform[plat]!.sort((a, b) => b.engagement - a.engagement)
        }

        const validVoices: NewVoice[] = []
        const platformKeys = Object.keys(byPlatform)

        // Round-robin: take 1 from each platform per round until we hit limits
        let round = 0
        while (validVoices.length < MAX_TOTAL) {
          let added = false
          for (const plat of platformKeys) {
            const pool = byPlatform[plat]!
            const taken = validVoices.filter((v) => v.platform === plat).length
            if (taken >= MAX_PER_PLATFORM || round >= pool.length) continue
            validVoices.push(pool[round]!)
            added = true
            if (validVoices.length >= MAX_TOTAL) break
          }
          if (!added) break
          round++
        }

        console.log(`[voices] balanced: ${platformKeys.map((p) => `${p}=${validVoices.filter((v) => v.platform === p).length}`).join(' ')} total=${validVoices.length}`)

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

    // Non-blocking enrichment: country flags + prediction market odds
    let countries: { name: string; flag: string; cca2: string }[] = []
    let marketOdds: { title: string; platform: string; yesPrice: number; url: string }[] = []
    try {
      const [countryResult, marketResult] = await Promise.allSettled([
        extractCountries(finalQuestion),
        findRelatedMarkets(finalQuestion, parsedOptions),
      ])
      if (countryResult.status === 'fulfilled') {
        countries = countryResult.value.map((c) => ({ name: c.name, flag: c.flag, cca2: c.cca2 }))
      }
      if (marketResult.status === 'fulfilled') {
        marketOdds = marketResult.value.map((m) => ({ title: m.title, platform: m.platform, yesPrice: m.yesPrice, url: m.url }))
      }
      console.log(`[enrichment] countries=${countries.map((c) => c.flag).join('')} markets=${marketOdds.length}`)
    } catch { /* non-fatal */ }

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
        summary,
        created_at: createdAt,
        low_voice_warning: voicesCount < 3,
        countries,
        market_odds: marketOdds,
      },
    }, { status: 201 })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Invalid request'
    return NextResponse.json({ success: false, error: message }, { status: 400 })
  }
}
