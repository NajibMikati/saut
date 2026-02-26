import { NextRequest, NextResponse } from 'next/server'
import { randomUUID } from 'crypto'
import OpenAI from 'openai'
import type { Poll, PollOption, PollCategory, PollTrend } from '@/types'
import { addPoll, addPollSources, addTrendPoints, addPollVoices, getAllQuestions, updatePollFields, deletePoll } from '@/lib/poll-store'

import type { NewPollSource, NewVoice } from '@/lib/poll-store'
import { searchAllPlatforms, searchNews as searchApiDirectNews } from '@/lib/apis/apidirect'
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

const SOCIAL_DOMAINS = new Set([
  'x.com', 'twitter.com', 'mobile.twitter.com',
  'reddit.com', 'old.reddit.com',
  'tripadvisor.com', 'tripadvisor.co.uk',
  'ricksteves.com', 'lonelyplanet.com',
  'researchgate.net',
])

const FORUM_SOURCE_NAMES = new Set([
  'twitter (x)', 'x (twitter)', 'reddit', 'tripadvisor',
  'rick steves', 'lonely planet', 'researchgate',
])

function isSocialOrForumSource(url: string, sourceName?: string): boolean {
  if (sourceName) {
    const lower = sourceName.trim().toLowerCase()
    if (FORUM_SOURCE_NAMES.has(lower)) return true
    if (lower.includes('on x') || lower.includes('forum')) return true
  }
  try {
    const host = new URL(url).hostname.replace('www.', '')
    return SOCIAL_DOMAINS.has(host) || [...SOCIAL_DOMAINS].some((d) => host.endsWith(`.${d}`))
  } catch { return false }
}

function stripHtml(raw: string): string {
  return raw
    .replace(/<[^>]*>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&#32;/g, ' ')
    .replace(/&#x200[bB];/g, '')
    .replace(/&#\d+;/g, ' ')
    .replace(/&\w+;/g, ' ')
    .replace(/submitted by\s+\/u\/\S+\s+to\s+<?\s*a\s*href[^>]*>?[^<]*<?\/?a>?\s*/gi, '')
    .replace(/submitted by\s+\\?\/u\/\S+\s+to\b.*/gi, '')
    .replace(/\s+/g, ' ')
    .trim()
}

const NEWS_BOT_HANDLES = new Set([
  'autonewsadmin', 'autonewspaperadmin', 'automoderator', 'newsbot',
  'washingtonpost', 'nytimes', 'reuters', 'ap', 'afp', 'apnews',
  'cnnbrk', 'cnbc', 'bloomberg', 'thehill', 'politico', 'axios',
  'nbcnews', 'abcnews', 'cbsnews', 'foxnews', 'mabordes',
  'aljazeera', 'france24', 'skynews', 'skynewsaust',
  'bbcworld', 'bbcbreaking', 'bbcnews', 'guardianworld', 'guardian',
  'ctvnationalnews', 'globalnews', 'cbcnews', 'nationalpost', 'globeandmail',
  'nprnews', 'pbs', 'abc', 'sbs', 'dw_news', 'rt_com',
  'independent', 'telegraph', 'financialtimes', 'economist',
  'theatlantic', 'newyorker', 'time', 'newsweek', 'usatoday',
  'latimes', 'chicagotribune', 'nypost', 'dailymail',
  'hindustantimes', 'timesofindia', 'ndtv', 'indiatoday',
  'scikitnews', 'tabordes', 'toabordes', 'newsabordes',
])

function isNewsAccount(handle: string): boolean {
  const cleaned = handle.toLowerCase().replace(/^[@u\/]+/g, '').replace(/[^a-z0-9_]/g, '')
  if (NEWS_BOT_HANDLES.has(cleaned)) return true
  if (/^auto(news|newspaper|mod)/i.test(cleaned)) return true
  if (/news(bot|feed|alert|wire|desk)$/i.test(cleaned)) return true
  return false
}

function isNewsHeadlineText(text: string): boolean {
  if (/^\[[\w\s]+\]\s*-\s*.+/i.test(text)) return true
  if (/\|\s*\w[\w\s]*(times|post|news|herald|tribune|journal|reuters|bbc|cnn|ap)\s*$/i.test(text)) return true
  if (/^(breaking|just in|developing|exclusive|update)\s*:/i.test(text)) return true
  const noUrls = text.replace(/https?:\/\/\S+/g, '').trim()
  const hasOpinionSignal = /\b(I |I'm|my |me |we |our |think|believe|agree|disagree|honestly|personally|imo|imho|tbh|lol|lmao|wtf|smh|damn|hell|fuck|shit|wrong|right|good|bad|crazy|stupid|amazing|terrible|ridiculous|insane|love|hate)\b/i.test(noUrls)
  if (!hasOpinionSignal && noUrls.length < 200) {
    const sentenceCount = noUrls.split(/[.!?]+/).filter((s) => s.trim().length > 10).length
    if (sentenceCount <= 1) return true
  }
  return false
}

function isGarbageVoice(text: string, authorHandle?: string): boolean {
  if (authorHandle && isNewsAccount(authorHandle)) return true
  if (text.length < 40) return true
  if (text.startsWith('OCR:')) return true
  const htmlRatio = (text.match(/[<>&;]/g) || []).length / text.length
  if (htmlRatio > 0.05) return true
  const urls = text.match(/https?:\/\/\S+/g) || []
  const urlLen = urls.join('').length
  if (urlLen / text.length > 0.4) return true
  const textWithoutUrls = text.replace(/https?:\/\/\S+/g, '').trim()
  if (textWithoutUrls.length < 30) return true
  if (/^(check out|read more|click here|watch|see|look at|via @)/i.test(textWithoutUrls)) return true
  if (/^@\w+\s+@\w+/.test(text) && textWithoutUrls.length < 60) return true
  if (isNewsHeadlineText(text)) return true
  return false
}

function extractKeywordsFromQuestion(question: string): Set<string> {
  const stop = new Set(['should', 'would', 'could', 'think', 'about', 'their', 'there', 'these', 'those', 'have', 'been', 'more', 'most', 'some', 'than', 'them', 'then', 'they', 'this', 'what', 'when', 'will', 'with', 'your', 'from', 'that', 'does', 'much', 'many', 'has', 'are', 'the', 'for', 'you', 'too', 'far', 'can', 'its', 'was', 'were', 'not', 'all', 'do', 'is', 'in', 'on', 'an', 'or', 'be', 'to', 'of', 'if', 'by', 'at', 'so', 'no', 'up', 'how', 'why', 'did', 'only', 'help', 'hurt', 'enough', 'right', 'wrong', 'effective', 'increase', 'continue', 'accelerate', 'prioritize', 'reshape', 'disrupt'])
  return new Set(
    question.replace(/["""''?!.,:;()\[\]]/g, '').toLowerCase().split(/\s+/)
      .filter((w) => w.length > 2 && !stop.has(w))
  )
}

function voiceMatchesTopicKeywords(text: string, keywords: Set<string>): boolean {
  const textLower = text.toLowerCase()
  let matched = 0
  for (const kw of keywords) {
    if (textLower.includes(kw)) matched++
  }
  return matched >= Math.min(2, Math.ceil(keywords.size * 0.25))
}

const COUNTRY_TO_REGION: Record<string, string> = {
  US: 'North America', CA: 'North America', MX: 'North America',
  GB: 'Europe', DE: 'Europe', FR: 'Europe', IT: 'Europe', ES: 'Europe', NL: 'Europe', BE: 'Europe', CH: 'Europe', AT: 'Europe', PL: 'Europe', SE: 'Europe', NO: 'Europe', DK: 'Europe', FI: 'Europe', IE: 'Europe', PT: 'Europe', GR: 'Europe', CZ: 'Europe', HU: 'Europe', RO: 'Europe', UA: 'Europe', RU: 'Europe',
  AE: 'Middle East', SA: 'Middle East', IL: 'Middle East', LB: 'Middle East', EG: 'Middle East', IQ: 'Middle East', IR: 'Middle East', JO: 'Middle East', SY: 'Middle East', YE: 'Middle East', QA: 'Middle East', KW: 'Middle East', OM: 'Middle East', BH: 'Middle East', PS: 'Middle East', TR: 'Middle East',
  IN: 'Asia', CN: 'Asia', JP: 'Asia', KR: 'Asia', SG: 'Asia', PK: 'Asia', BD: 'Asia', TH: 'Asia', VN: 'Asia', MY: 'Asia', ID: 'Asia', PH: 'Asia', TW: 'Asia', MM: 'Asia', NP: 'Asia', LK: 'Asia', KH: 'Asia',
  AU: 'Oceania', NZ: 'Oceania',
  NG: 'Africa', ZA: 'Africa', KE: 'Africa', ET: 'Africa', GH: 'Africa', TZ: 'Africa', UG: 'Africa', SD: 'Africa', DZ: 'Africa', MA: 'Africa', TN: 'Africa', LY: 'Africa', SN: 'Africa', CM: 'Africa', CI: 'Africa', AO: 'Africa', MZ: 'Africa', MG: 'Africa', RW: 'Africa', CD: 'Africa',
  BR: 'South America', AR: 'South America', CO: 'South America', CL: 'South America', PE: 'South America', VE: 'South America', EC: 'South America', BO: 'South America', PY: 'South America', UY: 'South America',
}

function deriveRegionFromCountries(countries: { name: string; cca2: string }[]): string {
  if (countries.length === 0) return 'Global'
  const regions = new Set(countries.map((c) => COUNTRY_TO_REGION[c.cca2.toUpperCase()] ?? 'Global'))
  if (regions.size === 1) return [...regions][0]!
  return 'Global'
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
- Be SPECIFIC: the question MUST name the actual person, company, country, or policy. Never write a vague question like "Is regulation needed?" — say "Is the EU AI Act too restrictive?"
- BAD (vague): "Should gun laws change?" GOOD (specific): "Should the US reinstate the assault weapons ban?"
- BAD (niche): "Should Kyle Seraphin's FBI suspension be overturned?" GOOD (broad appeal): "Is the FBI losing public trust?"
- The question MUST be NEUTRAL and non-leading. Do NOT embed a bias or assume guilt/failure.
- BAD (leading): "Should Trump be investigated for X?" or "Has Biden mishandled Y?"
- GOOD (neutral): "Will Trump's tariffs help or hurt the US economy?" or "Is the government shutdown justified?"
- BAD (leading): "Should X be punished?" GOOD (neutral): "Is X's approach the right one?"
- Frame questions so both sides feel their view is represented fairly
- The topic must have BROAD APPEAL — avoid hyperlocal or niche stories that only matter to a small group
- NEVER write a vague question. Every question must name WHO or WHAT specifically.
- BAD (vague): "Should the investigation continue?" GOOD: "Should France reopen the Mazan rape case?"
- BAD (vague): "Should the Supreme Court ruling be upheld?" GOOD: "Should Brazil uphold Bolsonaro's Jan 8 conviction?"
- BAD (vague): "Should fraud initiatives be expanded?" GOOD: "Should Trump's DOGE fraud investigations expand?"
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

  const prompt = `You are a strict relevance and opinion filter for a polling platform. Your job is to find PERSONAL OPINIONS only.

Poll question: "${pollQuestion}"

The poll has these answer options:
${numbered}

Posts to classify:
${voiceList}

For EACH post, decide "relevant" — mark true ONLY if ALL of these are true:
1. The post is DIRECTLY about the SPECIFIC topic in the poll question (same subject, person, event, or policy)
2. The post expresses a PERSONAL OPINION, reaction, or argument — not just reporting facts
3. The post is NOT a news headline, article excerpt, or verbatim quote from a news outlet

REJECT (relevant=false) these types:
- News headlines shared without commentary (e.g., "[Politics] - Biden signs new bill | NY Times")
- Posts from news outlet accounts just broadcasting their articles
- Verbatim article excerpts or summaries with no personal opinion added
- Posts that are purely informational with no stance (e.g., "The court ruled X on Tuesday")
- Generic commentary without mentioning the specific topic
- Posts about a DIFFERENT topic that only shares keywords

ACCEPT (relevant=true):
- "I think the tariffs are insane, this will hurt everyone" — personal opinion
- "Trump is wrong on this, sanctions never work" — clear stance
- "As someone in the industry, this policy is devastating" — firsthand reaction
- Replies and arguments between people debating the topic

When in doubt, mark false. Better fewer high-quality opinions than many news reposts.
Expect 40-70% to be irrelevant — that is normal.

If relevant=true, "option" = which poll option (EXACT text) the opinion leans toward.
If relevant=false, "option" = first option text.

Respond ONLY with valid JSON array, no markdown:
[{"option": "exact option text", "relevant": true/false}, ...]`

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
    const articles = parseArticles(fields.articles).filter((a) => !isBlockedSource(a.url) && !isSocialOrForumSource(a.url, a.source_name))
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
    } else if (fields.category_hint && VALID_CATEGORIES.includes(fields.category_hint as PollCategory)) {
      category = fields.category_hint as PollCategory
    }

    if (parsedOptions.length > 4) parsedOptions = parsedOptions.slice(0, 4)

    const pollId = `poll-${randomUUID().slice(0, 8)}`
    const now = new Date().toISOString()

    const evenPct = Math.floor(100 / parsedOptions.length)
    const pollOptions: PollOption[] = parsedOptions.map((name, i) => ({
      name,
      percentage: i === 0 ? 100 - evenPct * (parsedOptions.length - 1) : evenPct,
      post_count: 0,
      delta_24h: 0,
      keywords: [],
      top_posts: [],
      sentiment_score: 50,
    }))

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

    // Use search_keywords from request if provided (from trending-check GPT), otherwise extract from question
    const searchKeywords = (() => {
      if (fields.search_keywords && typeof fields.search_keywords === 'string' && fields.search_keywords.trim().length > 2) {
        return fields.search_keywords.trim()
      }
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

    const FOURTEEN_DAYS_MS = 14 * 24 * 60 * 60 * 1000
    function isSourceTooOld(dateStr: string | undefined): boolean {
      if (!dateStr) return false
      const ts = new Date(dateStr).getTime()
      if (isNaN(ts)) return false
      return (Date.now() - ts) > FOURTEEN_DAYS_MS
    }

    function isValidNewsSource(url: string, sourceName?: string, publishedAt?: string): boolean {
      if (isBlockedSource(url, sourceName)) return false
      if (isSocialOrForumSource(url, sourceName)) return false
      if (isSourceTooOld(publishedAt)) return false
      return true
    }

    const [rssResult, newsdataResult, worldnewsResult, adNewsResult] = await Promise.allSettled([
      searchGoogleNewsRss(searchKeywords, 10),
      searchNewsData(searchKeywords, 8),
      searchWorldNews(searchKeywords, 8),
      searchApiDirectNews(searchKeywords, 10),
    ])

    if (rssResult.status === 'fulfilled') {
      for (const a of rssResult.value) {
        if (existingUrls.has(a.url) || !isValidNewsSource(a.url, a.source, a.published_at)) continue
        existingUrls.add(a.url)
        extraSources.push({ headline: a.title, url: a.url, source_name: a.source, published_at: a.published_at })
      }
    }

    if (newsdataResult.status === 'fulfilled') {
      for (const a of newsdataResult.value) {
        if (existingUrls.has(a.link) || !isValidNewsSource(a.link, a.source_name, a.published_at)) continue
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
        if (existingUrls.has(a.url) || !isValidNewsSource(a.url, undefined, a.publish_date)) continue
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

    if (adNewsResult.status === 'fulfilled') {
      for (const a of adNewsResult.value) {
        if (!a.url || existingUrls.has(a.url) || !isValidNewsSource(a.url, a.domain, a.published_datetime_utc)) continue
        existingUrls.add(a.url)
        let sourceName = a.domain || 'News'
        try {
          sourceName = a.domain.replace('www.', '').split('.')[0]!
          sourceName = sourceName.charAt(0).toUpperCase() + sourceName.slice(1)
        } catch { /* use domain */ }
        extraSources.push({
          headline: a.title || a.snippet?.slice(0, 120) || '',
          url: a.url,
          source_name: sourceName,
          image_url: a.photo_url,
          published_at: a.published_datetime_utc,
          description: a.snippet,
        })
      }
    }

    console.log(`[sources] enrichment found ${extraSources.length} extra sources from news APIs`)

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
    const topicKeywords = extractKeywordsFromQuestion(finalQuestion)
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
        const cleaned = stripHtml(text)
        return cleaned.length > max ? cleaned.slice(0, max) + '…' : cleaned
      }

      const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000
      function isTooOld(dateStr: string | undefined): boolean {
        if (!dateStr) return false
        const ts = new Date(dateStr).getTime()
        if (isNaN(ts)) return false
        return (Date.now() - ts) > SEVEN_DAYS_MS
      }

      function realTimestamp(dateStr: string | undefined): string {
        if (!dateStr) return ''
        const ts = new Date(dateStr).getTime()
        if (isNaN(ts) || ts < 0) return ''
        return new Date(ts).toISOString()
      }

      function fixRedditHandle(author: string): string {
        const cleaned = author.replace(/^(\/u\/|u\/)+/g, '').replace(/^\/+/g, '').trim()
        return `u/${cleaned}`
      }

      for (const p of ad.twitter) {
        if (isTooOld(p.date)) continue
        const text = clip(p.snippet || p.title || '')
        const handle = p.author ? p.author.replace(/^@+/, '') : 'unknown'
        if (isGarbageVoice(text, handle)) continue
        const key = text.slice(0, 80).toLowerCase().replace(/[^a-z0-9]/g, '')
        if (seen.has(key)) continue
        seen.add(key)
        allRawVoices.push({
          platform: 'x',
          text,
          author_name: p.author || 'Unknown',
          author_handle: `@${handle}`,
          author_avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(p.author || 'U')}&background=111111&color=fff`,
          engagement: (p.likes ?? 0) + (p.retweets ?? 0) + (p.replies ?? 0),
          external_id: p.url,
          external_url: p.url,
          posted_at: realTimestamp(p.date),
        })
      }

      for (const p of ad.reddit) {
        if (isTooOld(p.date)) continue
        const text = clip(p.snippet || p.title || '')
        if (isGarbageVoice(text, p.author)) continue
        const key = text.slice(0, 80).toLowerCase().replace(/[^a-z0-9]/g, '')
        if (seen.has(key)) continue
        seen.add(key)
        allRawVoices.push({
          platform: 'reddit',
          text,
          author_name: p.author || 'unknown',
          author_handle: fixRedditHandle(p.author || 'unknown'),
          author_avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(p.author || 'R')}&background=FF4500&color=fff`,
          engagement: (p.likes ?? 0) + (p.comments ?? 0),
          external_id: p.url,
          external_url: p.url,
          posted_at: realTimestamp(p.date),
        })
      }

      for (const p of ad.forums) {
        if (isTooOld(p.date)) continue
        const text = clip(p.snippet || p.title || '')
        if (isGarbageVoice(text, p.author)) continue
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
          posted_at: realTimestamp(p.date),
        })
      }

      for (const p of redditPosts) {
        const raw = p.selftext && p.selftext.length > 30 ? p.selftext : p.title
        const content = clip(raw)
        if (isGarbageVoice(content, p.author)) continue
        const key = content.slice(0, 80).toLowerCase().replace(/[^a-z0-9]/g, '')
        if (seen.has(key)) continue
        seen.add(key)
        allRawVoices.push({
          platform: 'reddit',
          text: content,
          author_name: p.author,
          author_handle: fixRedditHandle(p.author),
          author_avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(p.author)}&background=FF4500&color=fff`,
          engagement: p.score + p.num_comments,
          external_id: `reddit_${p.id}`,
          external_url: p.permalink,
          posted_at: new Date(p.created_utc * 1000).toISOString(),
        })
      }

      // Pre-filter: keyword overlap check removes obviously off-topic voices before AI
      const preFiltered = allRawVoices.filter((v) => voiceMatchesTopicKeywords(v.text, topicKeywords))
      const voicesForAI = preFiltered.length >= 5 ? preFiltered : allRawVoices
      console.log(`[voices] pre-filter: ${allRawVoices.length} raw -> ${preFiltered.length} keyword-matched, sending ${voicesForAI.length} to AI`)

      if (voicesForAI.length > 0 && process.env.OPENAI_API_KEY) {
        let classifications: VoiceClassification[] = []
        try {
          classifications = await classifyVoiceStances(
            voicesForAI.map((v) => ({ text: v.text, author: v.author_handle })),
            finalQuestion,
            parsedOptions,
          )
        } catch { /* use defaults */ }

        const optionSet = new Set(parsedOptions.map((o) => o.toLowerCase()))
        const candidateVoices: (NewVoice & { _platform: string })[] = []

        for (let i = 0; i < voicesForAI.length; i++) {
          const c = classifications[i]
          if (!c) continue
          if (!c.relevant) continue

          const matchedOption = parsedOptions.find((o) => o.toLowerCase() === c.option.toLowerCase()) ?? c.option
          if (!optionSet.has(matchedOption.toLowerCase())) continue

          const v = voicesForAI[i]!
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
            posted_at: v.posted_at || undefined,
          })
        }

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
    } catch (err) {
      console.error('[voices] error:', err)
    }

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

    const MIN_VOICES = 3
    const MIN_SOURCES = 1
    if (voicesCount < MIN_VOICES || sourcesToSave.length < MIN_SOURCES) {
      console.log(`[create] QUALITY GATE FAILED: ${voicesCount} voices, ${sourcesToSave.length} sources for "${finalQuestion.slice(0, 50)}" — DELETING POLL`)
      await deletePoll(pollId)
      return NextResponse.json({
        success: false,
        error: `Quality gate: ${voicesCount} voices and ${sourcesToSave.length} sources — need at least ${MIN_VOICES} voices AND ${MIN_SOURCES} source`,
        quality: { voices: voicesCount, sources: sourcesToSave.length, min_voices: MIN_VOICES, min_sources: MIN_SOURCES },
      }, { status: 422 })
    }

    // Store region if provided (graceful — silently ignored if column missing)
    const requestRegion = fields.region as string | undefined
    const derivedRegion = requestRegion || deriveRegionFromCountries(countries)
    if (derivedRegion) {
      await updatePollFields(pollId, { region: derivedRegion }).catch(() => {})
    }

    return NextResponse.json({
      success: true,
      poll: {
        id: pollId,
        question: finalQuestion,
        category,
        region: derivedRegion || null,
        options: pollOptions.map((o) => ({ name: o.name, percentage: o.percentage, votes: o.post_count })),
        sources_count: sourcesToSave.length,
        voices_count: voicesCount,
        trend_points: sentimentTrends.length,
        summary,
        created_at: createdAt,
        countries,
        market_odds: marketOdds,
      },
    }, { status: 201 })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Invalid request'
    return NextResponse.json({ success: false, error: message }, { status: 400 })
  }
}
