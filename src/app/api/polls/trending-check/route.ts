import { NextRequest, NextResponse } from 'next/server'
import { searchAllPlatforms } from '@/lib/apis/apidirect'
import { searchGoogleNewsRss } from '@/lib/rss-news'
import { searchNewsData } from '@/lib/apis/newsdata'
import { getAllQuestions } from '@/lib/poll-store'

const COMMENT_THRESHOLD = 50

/**
 * n8n workflow endpoint: auto-discover trending topics, check engagement, create polls.
 *
 * Two modes:
 *   1. Auto-discover: POST with empty body or {"mode":"auto"}
 *      - Fetches latest headlines from NewsData + Google News RSS
 *      - Extracts keywords from trending headlines
 *      - Checks API Direct for engagement on each keyword
 *      - Creates polls only for topics with 50+ comments
 *
 *   2. Manual keywords: POST with {"keywords": ["Trump tariffs", "EU AI Act"]}
 *      - Same engagement check + create flow, but with your keywords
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
      keywords = await discoverTrendingKeywords()
    }

    if (keywords.length === 0) {
      return NextResponse.json({ success: true, summary: { keywords: 0, created: 0, skipped: 0 }, results: [] })
    }

    const existingTopics = await getAllQuestions()
    const results: ResultEntry[] = []

    for (const keyword of keywords.slice(0, 8)) {
      const result = await checkAndCreate(keyword, existingTopics, req.url)
      results.push(result)
      if (result.pollCreated) existingTopics.push(result.pollQuestion ?? keyword)
    }

    const created = results.filter((r) => r.pollCreated).length
    const skipped = results.filter((r) => !r.pollCreated).length

    console.log(`[trending-check] mode=${mode} keywords=${keywords.length} created=${created} skipped=${skipped}`)

    return NextResponse.json({
      success: true,
      summary: { mode, keywords: keywords.length, created, skipped, threshold: COMMENT_THRESHOLD },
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
  hotPosts: { title: string; comments: number; platform: string; url: string }[]
  pollCreated: boolean
  pollId?: string
  pollQuestion?: string
  skippedReason?: string
}

/**
 * Pull latest headlines from news APIs and extract the 2-3 keyword phrases
 * that represent the hottest stories right now.
 */
async function discoverTrendingKeywords(): Promise<string[]> {
  const headlines: string[] = []

  const [rssResult, newsdataResult] = await Promise.allSettled([
    searchGoogleNewsRss('breaking news', 20),
    searchNewsData('top', 20),
  ])

  if (rssResult.status === 'fulfilled') {
    for (const a of rssResult.value) headlines.push(a.title)
  }
  if (newsdataResult.status === 'fulfilled') {
    for (const a of newsdataResult.value) headlines.push(a.title)
  }

  console.log(`[trending-check] discovered ${headlines.length} headlines`)

  // Extract keyword phrases from headlines
  const stopwords = new Set([
    'should', 'would', 'could', 'think', 'about', 'their', 'there', 'these',
    'those', 'have', 'been', 'more', 'most', 'some', 'than', 'them', 'then',
    'they', 'this', 'what', 'when', 'will', 'with', 'your', 'from', 'that',
    'does', 'much', 'many', 'says', 'said', 'after', 'before', 'during',
    'over', 'under', 'into', 'just', 'also', 'only', 'still', 'even',
    'back', 'like', 'know', 'make', 'made', 'take', 'took', 'come', 'came',
    'first', 'last', 'year', 'years', 'time', 'amid', 'could', 'report',
    'reports', 'news', 'update', 'updates', 'breaking', 'live', 'watch',
    'video', 'here', 'there', 'where', 'how', 'why', 'the', 'and', 'for',
    'are', 'but', 'not', 'you', 'all', 'can', 'has', 'her', 'was', 'one',
    'our', 'out', 'had', 'hot', 'his', 'its', 'let', 'may', 'new', 'now',
    'old', 'see', 'way', 'who', 'did', 'get', 'got', 'him', 'how', 'man',
    'top', 'too', 'use', 'day', 'big', 'set', 'try', 'ask', 'own', 'say',
  ])

  const entityCounts = new Map<string, number>()

  for (const headline of headlines) {
    const words = headline
      .replace(/["""''?!.,:;()\[\]|]/g, '')
      .split(/\s+/)
      .filter((w) => w.length > 1)

    // Extract proper nouns and acronyms (capitalized words, not at start of sentence)
    const entities: string[] = []
    for (let i = 1; i < words.length; i++) {
      const w = words[i]!
      if (/^[A-Z]{2,}$/.test(w)) entities.push(w)
      else if (/^[A-Z]/.test(w) && w.length > 2 && !stopwords.has(w.toLowerCase())) entities.push(w)
    }
    // First word if it's a proper noun
    if (words[0] && /^[A-Z]/.test(words[0]) && words[0].length > 2 && !stopwords.has(words[0].toLowerCase())) {
      entities.push(words[0])
    }

    // Build 2-3 word phrases from consecutive entities
    if (entities.length >= 2) {
      const phrase = entities.slice(0, 3).join(' ')
      entityCounts.set(phrase, (entityCounts.get(phrase) ?? 0) + 1)
    }
    for (const e of entities) {
      entityCounts.set(e, (entityCounts.get(e) ?? 0) + 1)
    }
  }

  // Sort by frequency, take the top keyword phrases
  const sorted = [...entityCounts.entries()]
    .filter(([k]) => k.length > 2)
    .sort((a, b) => b[1] - a[1])

  // Deduplicate: if "Trump" and "Trump Tariffs" both appear, prefer the longer one
  const selected: string[] = []
  const used = new Set<string>()
  for (const [phrase] of sorted) {
    const lower = phrase.toLowerCase()
    if (used.has(lower)) continue
    const words = lower.split(' ')
    const alreadyCovered = words.some((w) => used.has(w) && w.length > 3)
    if (alreadyCovered && phrase.split(' ').length === 1) continue
    selected.push(phrase)
    for (const w of words) used.add(w)
    if (selected.length >= 8) break
  }

  console.log(`[trending-check] extracted keywords: ${selected.join(', ')}`)
  return selected
}

async function checkAndCreate(
  keyword: string,
  existingTopics: string[],
  baseUrl: string,
): Promise<ResultEntry> {
  const ad = await searchAllPlatforms(keyword, { twitter: 20, reddit: 20, forums: 10 })
  const allPosts = [
    ...ad.twitter.map((p) => ({ ...p, _platform: 'twitter' as const })),
    ...ad.reddit.map((p) => ({ ...p, _platform: 'reddit' as const })),
    ...ad.forums.map((p) => ({ ...p, _platform: 'forums' as const })),
  ]

  const hotPosts = allPosts
    .filter((p) => {
      const engagement = (p.comments ?? 0) + (p.replies ?? 0)
      return engagement >= COMMENT_THRESHOLD
    })
    .filter((p) => {
      if (!p.date) return true
      const age = Date.now() - new Date(p.date).getTime()
      return age < 7 * 24 * 60 * 60 * 1000
    })
    .sort((a, b) => ((b.comments ?? 0) + (b.replies ?? 0)) - ((a.comments ?? 0) + (a.replies ?? 0)))

  if (hotPosts.length === 0) {
    const bestEngagement = allPosts.reduce((max, p) => {
      const eng = (p.comments ?? 0) + (p.replies ?? 0)
      return eng > max ? eng : max
    }, 0)
    return {
      keyword,
      hotPosts: [],
      pollCreated: false,
      skippedReason: `No posts with ${COMMENT_THRESHOLD}+ comments (best: ${bestEngagement})`,
    }
  }

  const articles = hotPosts.slice(0, 8).map((p) => ({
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
        articles: JSON.stringify(articles),
      }),
    })

    const createData = await createRes.json()

    return {
      keyword,
      hotPosts: hotPosts.slice(0, 5).map((p) => ({
        title: (p.title || p.snippet || '').slice(0, 100),
        comments: (p.comments ?? 0) + (p.replies ?? 0),
        platform: p._platform,
        url: p.url,
      })),
      pollCreated: createData.success === true,
      pollId: createData.poll?.id,
      pollQuestion: createData.poll?.question,
      skippedReason: createData.success ? undefined : createData.error || createData.message,
    }
  } catch (err) {
    return {
      keyword,
      hotPosts: [],
      pollCreated: false,
      skippedReason: err instanceof Error ? err.message : 'Create failed',
    }
  }
}
