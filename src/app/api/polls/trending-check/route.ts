import { NextRequest, NextResponse } from 'next/server'
import { searchAllPlatforms } from '@/lib/apis/apidirect'
import { searchGoogleNewsRss, GNEWS_REGIONS } from '@/lib/rss-news'
import { searchNewsData } from '@/lib/apis/newsdata'
import { getAllQuestions } from '@/lib/poll-store'
import OpenAI from 'openai'

const MIN_SOCIAL_POSTS = 3
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })

/**
 * n8n workflow endpoint: auto-discover trending topics, check social buzz, create polls.
 *
 * Flow:
 *   1. Pulls latest headlines from NewsData + Google News RSS
 *   2. Uses GPT to extract the top debatable topics (not source names)
 *   3. For each topic, checks API Direct for social media discussion
 *   4. If 3+ social posts exist about it, creates a poll
 */
export async function POST(req: NextRequest): Promise<NextResponse> {
  const secret = req.headers.get('x-make-secret')
  if (secret !== process.env.MAKE_WEBHOOK_SECRET) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = await req.json().catch(() => ({}))
    const mode = body.mode ?? (body.keywords ? 'manual' : 'auto')

    let keywords: string[] = []

    if (mode === 'manual' && body.keywords) {
      keywords = Array.isArray(body.keywords) ? body.keywords : [body.keywords]
    } else {
      keywords = await discoverTrendingTopics()
    }

    if (keywords.length === 0) {
      return NextResponse.json({ success: true, summary: { keywords: 0, created: 0, skipped: 0 }, results: [] })
    }

    const existingTopics = await getAllQuestions()
    const results: ResultEntry[] = []

    for (const keyword of keywords.slice(0, 6)) {
      const result = await checkAndCreate(keyword, existingTopics, req.url)
      results.push(result)
      if (result.pollCreated) existingTopics.push(result.pollQuestion ?? keyword)
    }

    const created = results.filter((r) => r.pollCreated).length
    const skipped = results.filter((r) => !r.pollCreated).length

    console.log(`[trending-check] mode=${mode} topics=${keywords.length} created=${created} skipped=${skipped}`)

    return NextResponse.json({
      success: true,
      summary: { mode, keywords: keywords.length, created, skipped, minPosts: MIN_SOCIAL_POSTS },
      results,
    })
  } catch (err) {
    console.error('[trending-check] error:', err)
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Internal error' },
      { status: 500 },
    )
  }
}

interface ResultEntry {
  keyword: string
  socialPostCount: number
  totalEngagement: number
  pollCreated: boolean
  pollId?: string
  pollQuestion?: string
  skippedReason?: string
}

/**
 * Pull headlines from news APIs across multiple world regions,
 * then use GPT to extract geographically diverse debatable topics.
 */
async function discoverTrendingTopics(): Promise<string[]> {
  const regionHeadlines: { region: string; title: string }[] = []

  const regionCalls = [
    { region: 'US', query: 'breaking news today', gnews: GNEWS_REGIONS.US! },
    { region: 'UK/Europe', query: 'breaking news today', gnews: GNEWS_REGIONS.GB! },
    { region: 'Middle East', query: 'breaking news today', gnews: GNEWS_REGIONS.AE! },
    { region: 'Asia', query: 'breaking news today', gnews: GNEWS_REGIONS.IN! },
    { region: 'Africa', query: 'breaking news today', gnews: GNEWS_REGIONS.NG! },
  ]

  const rssPromises = regionCalls.map((r) =>
    searchGoogleNewsRss(r.query, 12, r.gnews)
      .then((articles) => articles.map((a) => ({ region: r.region, title: a.title })))
      .catch(() => [] as { region: string; title: string }[]),
  )

  const newsdataPromise = searchNewsData('top', 20)
    .then((articles) => articles.map((a) => ({ region: 'Global', title: a.title })))
    .catch(() => [] as { region: string; title: string }[])

  const results = await Promise.all([...rssPromises, newsdataPromise])
  for (const batch of results) regionHeadlines.push(...batch)

  if (regionHeadlines.length === 0) return []

  const regionCounts = regionHeadlines.reduce((acc, h) => {
    acc[h.region] = (acc[h.region] ?? 0) + 1
    return acc
  }, {} as Record<string, number>)
  console.log(`[trending-check] fetched ${regionHeadlines.length} headlines:`, regionCounts)

  const headlineList = regionHeadlines
    .slice(0, 50)
    .map((h, i) => `${i + 1}. [${h.region}] ${h.title}`)
    .join('\n')

  const prompt = `You are the topic editor for Saut, a global social polling platform. Extract trending debate topics from today's headlines across world regions.

Headlines (with region tags):
${headlineList}

Extract exactly 8 specific, debatable topics that people would have strong opinions about.

CRITICAL RULES:
- GEOGRAPHIC DIVERSITY IS MANDATORY: at most 3 topics from the US. Include at least 2 topics from Europe, Middle East, Asia, or Africa.
- Each topic should be a short phrase (2-5 words) describing the SUBJECT
- Focus on specific events, policies, people, or controversies
- NEVER include news outlet names (CNN, NBC, Reuters, BBC, Al Jazeera, etc.)
- NEVER include generic words like "News", "Update", "Report"
- Prefer topics that are polarizing or opinion-worthy globally
- Use the actual names of people, companies, policies, or events
- Good: "Trump tariffs China", "EU AI regulation", "India cricket selection", "Gaza ceasefire talks", "Nigeria fuel subsidy"
- Bad: "CNN", "Breaking News", "Athletic", "report says"

Respond with ONLY a JSON array of strings, no markdown:
["topic 1", "topic 2", ...]`

  try {
    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.6,
      max_tokens: 400,
    })

    const text = response.choices[0]?.message?.content?.trim() ?? '[]'
    const cleaned = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim()
    const topics = JSON.parse(cleaned) as string[]

    console.log(`[trending-check] GPT extracted: ${topics.join(', ')}`)
    return topics.filter((t) => typeof t === 'string' && t.length > 2)
  } catch (err) {
    console.error('[trending-check] GPT extraction failed:', err)
    return fallbackExtraction(regionHeadlines.map((h) => h.title))
  }
}

/**
 * Fallback if GPT fails: simple entity extraction with source name filtering.
 */
function fallbackExtraction(headlines: string[]): string[] {
  const SOURCE_NAMES = new Set([
    'cnn', 'nbc', 'abc', 'cbs', 'fox', 'bbc', 'reuters', 'ap', 'npr', 'pbs',
    'msnbc', 'cnbc', 'espn', 'wndu', 'wsj', 'nyt', 'wapo', 'bloomberg',
    'politico', 'axios', 'thehill', 'guardian', 'forbes', 'yahoo', 'newsweek',
    'time', 'vice', 'vox', 'insider', 'athletic', 'associated', 'press',
    'herald', 'tribune', 'times', 'post', 'journal', 'gazette', 'daily',
    'tonight', 'exclusive', 'breaking', 'update', 'watch', 'live', 'video',
    'photo', 'opinion', 'editorial', 'analysis', 'report', 'reports', 'says',
  ])

  const stopwords = new Set([
    'should', 'would', 'could', 'think', 'about', 'their', 'there', 'these',
    'those', 'have', 'been', 'more', 'most', 'some', 'than', 'them', 'then',
    'they', 'this', 'what', 'when', 'will', 'with', 'your', 'from', 'that',
    'does', 'much', 'many', 'said', 'after', 'before', 'during', 'over',
    'into', 'just', 'also', 'only', 'still', 'even', 'back', 'like', 'know',
    'make', 'made', 'take', 'come', 'first', 'last', 'year', 'years', 'amid',
    'news', 'new', 'now', 'top', 'how', 'why', 'the', 'and', 'for', 'are',
    'but', 'not', 'you', 'all', 'can', 'has', 'was', 'one', 'our', 'out',
  ])

  const phraseCounts = new Map<string, number>()

  for (const headline of headlines) {
    const words = headline.replace(/["""''?!.,:;()\[\]|–—]/g, '').split(/\s+/).filter((w) => w.length > 1)
    const entities: string[] = []

    for (const w of words) {
      const lower = w.toLowerCase()
      if (SOURCE_NAMES.has(lower) || stopwords.has(lower)) continue
      if (/^[A-Z]/.test(w) && w.length > 2) entities.push(w)
    }

    if (entities.length >= 2) {
      const phrase = entities.slice(0, 3).join(' ')
      phraseCounts.set(phrase, (phraseCounts.get(phrase) ?? 0) + 1)
    }
  }

  return [...phraseCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([phrase]) => phrase)
}

async function checkAndCreate(
  keyword: string,
  existingTopics: string[],
  baseUrl: string,
): Promise<ResultEntry> {
  const ad = await searchAllPlatforms(keyword, { twitter: 15, reddit: 15, forums: 5 })
  const allPosts = [
    ...ad.twitter.map((p) => ({ ...p, _platform: 'twitter' as const })),
    ...ad.reddit.map((p) => ({ ...p, _platform: 'reddit' as const })),
    ...ad.forums.map((p) => ({ ...p, _platform: 'forums' as const })),
  ]

  // Filter to recent posts only
  const recentPosts = allPosts.filter((p) => {
    if (!p.date) return true
    const age = Date.now() - new Date(p.date).getTime()
    return age < 7 * 24 * 60 * 60 * 1000
  })

  const totalEngagement = recentPosts.reduce((sum, p) => {
    return sum + (p.likes ?? 0) + (p.comments ?? 0) + (p.replies ?? 0) + (p.retweets ?? 0)
  }, 0)

  // Signal: if there are enough social media posts discussing this topic, it's worth a poll
  if (recentPosts.length < MIN_SOCIAL_POSTS) {
    return {
      keyword,
      socialPostCount: recentPosts.length,
      totalEngagement,
      pollCreated: false,
      skippedReason: `Only ${recentPosts.length} social posts found (need ${MIN_SOCIAL_POSTS}+)`,
    }
  }

  // Build article inputs from the social posts for the create endpoint
  const articles = recentPosts
    .sort((a, b) => {
      const engA = (a.likes ?? 0) + (a.comments ?? 0) + (a.replies ?? 0)
      const engB = (b.likes ?? 0) + (b.comments ?? 0) + (b.replies ?? 0)
      return engB - engA
    })
    .slice(0, 10)
    .map((p) => ({
      headline: p.title || p.snippet?.slice(0, 120) || keyword,
      url: p.url,
      source_name: p.source || p.domain || p._platform,
      description: p.snippet?.slice(0, 300),
      published_at: p.date || undefined,
    }))

  try {
    const createUrl = new URL('/api/polls/create', baseUrl)
    const createRes = await fetch(createUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-make-secret': process.env.MAKE_WEBHOOK_SECRET!,
      },
      body: JSON.stringify({
        question: keyword,
        topic_anchor: keyword,
        articles: JSON.stringify(articles),
      }),
    })

    const createData = await createRes.json()

    return {
      keyword,
      socialPostCount: recentPosts.length,
      totalEngagement,
      pollCreated: createData.success === true,
      pollId: createData.poll?.id,
      pollQuestion: createData.poll?.question,
      skippedReason: createData.success ? undefined : createData.error || createData.message,
    }
  } catch (err) {
    return {
      keyword,
      socialPostCount: recentPosts.length,
      totalEngagement,
      pollCreated: false,
      skippedReason: err instanceof Error ? err.message : 'Create failed',
    }
  }
}
