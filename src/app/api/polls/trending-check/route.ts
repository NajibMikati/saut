import { NextRequest, NextResponse } from 'next/server'
import { searchAllPlatforms } from '@/lib/apis/apidirect'
import { GNEWS_REGIONS, type GNewsRegion } from '@/lib/rss-news'
import { searchNewsData } from '@/lib/apis/newsdata'
import { getAllQuestions } from '@/lib/poll-store'
import Anthropic from '@anthropic-ai/sdk'

const MIN_SOCIAL_POSTS = 3
let _anthropic: Anthropic | null = null
function getAnthropic() {
  if (!_anthropic) _anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY! })
  return _anthropic
}

async function claudeCompleteJson(prompt: string, opts: { max_tokens?: number; temperature?: number } = {}): Promise<string> {
  const msg = await getAnthropic().messages.create({
    model: 'claude-opus-4-7',
    max_tokens: opts.max_tokens ?? 4096,
    temperature: opts.temperature ?? 0.3,
    messages: [{ role: 'user', content: prompt }],
  })
  return msg.content
    .filter((b): b is Anthropic.TextBlock => b.type === 'text')
    .map((b) => b.text)
    .join('')
    .trim()
}

interface RegionConfig {
  label: string
  gnews: GNewsRegion[]
  newsdataCountries: string
  searchQueries: string[]
}

const REGION_MAP: Record<string, RegionConfig> = {
  'north-america': {
    label: 'North America',
    gnews: [GNEWS_REGIONS.US!],
    newsdataCountries: 'us,ca,mx',
    searchQueries: ['breaking news today', 'politics economy'],
  },
  'europe': {
    label: 'Europe',
    gnews: [GNEWS_REGIONS.GB!],
    newsdataCountries: 'gb,de,fr,it,es',
    searchQueries: ['breaking news today', 'EU policy politics'],
  },
  'middle-east': {
    label: 'Middle East',
    gnews: [GNEWS_REGIONS.AE!],
    newsdataCountries: 'ae,sa,il,lb,eg,iq',
    searchQueries: ['breaking news today', 'Middle East conflict diplomacy'],
  },
  'asia': {
    label: 'Asia',
    gnews: [GNEWS_REGIONS.IN!, GNEWS_REGIONS.SG!],
    newsdataCountries: 'in,cn,jp,kr,sg,pk',
    searchQueries: ['breaking news today', 'Asia politics economy'],
  },
  'africa': {
    label: 'Africa',
    gnews: [GNEWS_REGIONS.NG!],
    newsdataCountries: 'ng,za,ke,et,gh',
    searchQueries: ['breaking news today', 'Africa politics economy'],
  },
  'south-america': {
    label: 'South America',
    gnews: [GNEWS_REGIONS.US!],
    newsdataCountries: 'br,ar,co,cl,pe',
    searchQueries: ['South America Brazil Argentina politics', 'Latin America economy'],
  },
}

const CONCURRENCY = 4

async function runWithConcurrency<T>(
  tasks: (() => Promise<T>)[],
  limit: number,
): Promise<T[]> {
  const results: T[] = []
  let idx = 0

  async function worker() {
    while (idx < tasks.length) {
      const i = idx++
      results[i] = await tasks[i]!()
    }
  }

  await Promise.all(Array.from({ length: Math.min(limit, tasks.length) }, () => worker()))
  return results
}

/**
 * n8n workflow endpoint: discover trending topics, check social buzz, create polls.
 *
 * Recommended: call with NO body (auto mode) -- one call creates 6-8 diverse polls
 * from all regions in parallel. Much faster than calling per-region.
 *
 * Modes:
 *   - auto (default): One call, all regions, 6-8 polls created in parallel
 *   - region: { "region": "europe" } for 1-2 polls from one continent
 *   - manual: { "keywords": [...] } for specific keywords
 */
export async function POST(req: NextRequest): Promise<NextResponse> {
  const secret = req.headers.get('x-make-secret')
  if (secret !== process.env.MAKE_WEBHOOK_SECRET) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = await req.json().catch(() => ({}))
    const region = body.region as string | undefined
    const mode = region ? 'region' : body.mode ?? (body.keywords ? 'manual' : 'auto')

    let topicsWithRegion: TopicWithRegion[] = []
    let maxPolls = body.count ?? 12

    if (mode === 'manual' && body.keywords) {
      const kws = Array.isArray(body.keywords) ? body.keywords : [body.keywords]
      topicsWithRegion = kws.map((k: string) => ({ topic: k, region: 'Global' }))
    } else if (mode === 'region' && region) {
      const config = REGION_MAP[region]
      if (!config) {
        return NextResponse.json({
          error: `Unknown region "${region}". Valid: ${Object.keys(REGION_MAP).join(', ')}`,
        }, { status: 400 })
      }
      const keywords = await discoverRegionTopics(config)
      topicsWithRegion = keywords.map((k) => ({ topic: k, search_keywords: k.replace(/^(should|will|is|are|does|do|can|has|have)\s+/i, '').slice(0, 40), region: config.label }))
      maxPolls = body.count ?? 2
    } else {
      const existing = await getAllQuestions()
      topicsWithRegion = await discoverGlobalTopics(existing)
    }

    if (topicsWithRegion.length === 0) {
      return NextResponse.json({
        success: true,
        summary: { mode, region: region ?? null, keywords: 0, created: 0, skipped: 0 },
        results: [],
      })
    }

    const existingTopics = await getAllQuestions()
    const selected = topicsWithRegion.slice(0, maxPolls)

    console.log(`[trending-check] mode=${mode} launching ${selected.length} polls in parallel (concurrency=${CONCURRENCY})`)

    const results = await runWithConcurrency(
      selected.map((item) => () => checkAndCreate(item.topic, item.search_keywords, existingTopics, req.url, item.region, item.category)),
      CONCURRENCY,
    )

    for (const r of results) {
      if (r.pollCreated) existingTopics.push(r.pollQuestion ?? r.keyword)
    }

    const created = results.filter((r) => r.pollCreated).length
    const skipped = results.filter((r) => !r.pollCreated).length

    console.log(`[trending-check] mode=${mode} region=${region ?? 'all'} topics=${topicsWithRegion.length} created=${created} skipped=${skipped}`)

    return NextResponse.json({
      success: true,
      summary: { mode, region: region ?? null, keywords: topicsWithRegion.length, created, skipped, minPosts: MIN_SOCIAL_POSTS },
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
  region?: string
  socialPostCount: number
  totalEngagement: number
  pollCreated: boolean
  pollId?: string
  pollQuestion?: string
  voicesCount?: number
  sourcesCount?: number
  skippedReason?: string
}

/**
 * Discover topics for a specific region. Fetches headlines only from
 * that region's news sources, then extracts 2-3 debatable topics.
 */
async function discoverRegionTopics(config: RegionConfig): Promise<string[]> {
  const headlines: string[] = []

  const headlinePromises = config.gnews.map((gnews) =>
    fetchTopHeadlines(config.label, gnews).catch(() => []),
  )
  const newsdataPromise = searchNewsData('top', 15, config.newsdataCountries).catch(() => [])

  const [headlineResults, newsdataResults] = await Promise.all([
    Promise.all(headlinePromises),
    newsdataPromise,
  ])

  for (const batch of headlineResults) {
    for (const h of batch) headlines.push(h.title)
  }
  for (const a of newsdataResults) headlines.push(a.title)

  if (headlines.length === 0) return []

  console.log(`[trending-check] region=${config.label} fetched ${headlines.length} headlines`)

  const prompt = `You are the topic editor for Saut, a global social polling platform. Extract trending debate topics from today's ${config.label} headlines.

Today's date: ${new Date().toISOString().slice(0, 10)}

Headlines:
${headlines.slice(0, 30).map((h, i) => `${i + 1}. ${h}`).join('\n')}

Extract 2-3 specific, debatable topics from ${config.label} that people would have strong opinions about.

RULES:
- Topics MUST be about ${config.label} specifically — not generic global news
- Each topic MUST include a SPECIFIC named entity: a person, country, company, policy, or event
- BAD (vague): "economic reform" GOOD (specific): "Egypt pound devaluation"
- Focus on specific events, policies, people, or controversies in this region
- Topics must have BROAD APPEAL within the region — avoid hyperlocal stories
- ONLY include topics about events happening RIGHT NOW or decisions yet to be made
- REJECT retrospective/anniversary articles ("one year ago", "looking back", "on this day")
- REJECT topics about events that already concluded — the topic must be an OPEN question
- NEVER include news outlet names (CNN, BBC, Al Jazeera, etc.)
- NEVER include generic words like "News", "Update", "Report"
- NEVER include dollar amounts, rewards, or prices as topics
- Prefer topics that are polarizing or opinion-worthy
- Use the actual names of people, companies, policies, or events

Respond with ONLY a JSON array of strings, no markdown:
["topic 1", "topic 2", "topic 3"]`

  try {
    const text = await claudeCompleteJson(prompt, { max_tokens: 4096, temperature: 0.3 })
    const cleaned = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim()
    const topics = JSON.parse(cleaned) as string[]

    console.log(`[trending-check] region=${config.label} Claude extracted: ${topics.join(', ')}`)
    return topics.filter((t) => typeof t === 'string' && t.length > 2)
  } catch (err) {
    console.error(`[trending-check] Claude extraction failed for ${config.label}:`, err)
    return fallbackExtraction(headlines).slice(0, 2)
  }
}

/**
 * Global discovery: pull headlines from all regions and pick diverse topics.
 * Used when no specific region is provided.
 */
async function fetchTopHeadlines(
  region: string,
  gnews: GNewsRegion,
): Promise<{ region: string; title: string }[]> {
  try {
    const url = `https://news.google.com/rss?hl=${gnews.hl}&gl=${gnews.gl}&ceid=${gnews.ceid}`
    const res = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; Saut/1.0)' },
      redirect: 'follow',
      signal: AbortSignal.timeout(8000),
    })
    if (!res.ok) return []
    const xml = await res.text()
    const itemRegex = /<item>([\s\S]*?)<\/item>/g
    const headlines: { region: string; title: string }[] = []
    let match: RegExpExecArray | null
    while ((match = itemRegex.exec(xml)) !== null) {
      const block = match[1]!
      const titleMatch = block.match(/<title>(?:<!\[CDATA\[)?(.*?)(?:\]\]>)?<\/title>/)
      if (titleMatch?.[1]) {
        headlines.push({ region, title: titleMatch[1].replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>') })
      }
    }
    return headlines.slice(0, 15)
  } catch {
    return []
  }
}

interface TopicWithRegion {
  topic: string
  search_keywords: string
  region: string
  category?: string
}

async function discoverGlobalTopics(existingTopics: string[] = []): Promise<TopicWithRegion[]> {
  const regionHeadlines: { region: string; title: string }[] = []

  const headlinePromises = [
    fetchTopHeadlines('North America', GNEWS_REGIONS.US!),
    fetchTopHeadlines('Europe', GNEWS_REGIONS.GB!),
    fetchTopHeadlines('Middle East', GNEWS_REGIONS.AE!),
    fetchTopHeadlines('Asia', GNEWS_REGIONS.IN!),
    fetchTopHeadlines('Africa', GNEWS_REGIONS.NG!),
    fetchTopHeadlines('South America', GNEWS_REGIONS.US!),
  ]

  const newsdataPromise = searchNewsData('top', 20)
    .then((articles) => articles.map((a) => ({ region: 'Global', title: a.title })))
    .catch(() => [] as { region: string; title: string }[])

  const results = await Promise.all([...headlinePromises, newsdataPromise])
  for (const batch of results) regionHeadlines.push(...batch)

  if (regionHeadlines.length === 0) return []

  const regionCounts = regionHeadlines.reduce((acc, h) => {
    acc[h.region] = (acc[h.region] ?? 0) + 1
    return acc
  }, {} as Record<string, number>)
  console.log(`[trending-check] global: fetched ${regionHeadlines.length} headlines:`, regionCounts)

  const headlineList = regionHeadlines
    .slice(0, 60)
    .map((h, i) => `${i + 1}. [${h.region}] ${h.title}`)
    .join('\n')

  const existingBlock = existingTopics.length > 0
    ? `\nALREADY EXISTING POLLS (do NOT create topics that overlap with these):\n${existingTopics.slice(-20).map((t) => `- "${t}"`).join('\n')}\n`
    : ''

  const prompt = `You are the topic editor for Saut, a global social polling platform. Pick 12 trending, debate-worthy topics from today's headlines.

Today's date: ${new Date().toISOString().slice(0, 10)}
${existingBlock}
Headlines (with region tags):
${headlineList}

For EACH topic you pick, output:
- "topic": A short, neutral debate question (10-15 words max)
- "search_keywords": 2-4 word phrase people would actually search on Twitter/Reddit (THIS IS CRITICAL — if the search term is too long or too specific, we won't find social media posts)
- "region": The region tag
- "category": The category

SEARCH KEYWORDS EXAMPLES:
- topic: "Should the EU fine Meta for data privacy violations?" → search_keywords: "Meta EU fine"
- topic: "Will Trump's tariffs hurt the US economy?" → search_keywords: "Trump tariffs"
- topic: "Is India's moon mission worth the investment?" → search_keywords: "India moon mission"
- topic: "Should FIFA expand the World Cup format?" → search_keywords: "FIFA World Cup expansion"
- BAD search_keywords: "Should the US government investigate fraud claims" (too long, nobody searches this)
- BAD search_keywords: "recent AI developments impact regulations" (too generic)
- GOOD search_keywords are what you'd type into Twitter search: short, punchy, specific

MANDATORY CATEGORY DIVERSITY:
- Politics: max 4 topics
- Economics: at least 1 (trade, tariffs, inflation, markets, GDP, debt)
- Tech: at least 1 (AI, social media, cybersecurity, data privacy)
- Companies: at least 1 (corporate scandals, CEOs, mergers, layoffs)
- Sports: at least 1 (doping, leagues, athlete controversies, transfers)
- Climate: at least 1 (emissions, energy policy, disasters, EVs)
- Culture: at least 1 (education, religion, social movements, immigration)
Reframe political headlines into other categories when possible:
- "US tariffs on China" → Economics | "EU regulates AI" → Tech | "Apple antitrust" → Companies

MANDATORY REGIONAL QUOTAS (exactly 2 per region):
North America (US, Canada, Mexico): 2
Europe (UK, EU, Russia): 2
Middle East (Iran, Iraq, Syria, Saudi Arabia, Israel, UAE, Lebanon, Turkey, Yemen, Jordan, Qatar, Kuwait, Bahrain, Oman, Palestine): 2
Asia (China, Japan, India, South Korea, North Korea, Taiwan, Indonesia, Philippines, Thailand, Vietnam, Pakistan, Bangladesh): 2
Africa (Nigeria, South Africa, Kenya, Egypt, Ethiopia, Ghana, Morocco, Congo): 2
South America (Brazil, Argentina, Colombia, Chile, Venezuela, Peru) or Global: 2
IMPORTANT: Assign regions based on the COUNTRY the topic is about, NOT where it was published. Taiwan = Asia, NOT Middle East. Venezuela = South America, NOT Middle East.

TOPIC RULES:
- Each topic MUST come from an actual headline above — do NOT invent generic debates
- Name specific entities: person, country, company, policy, or event
- No two topics about the same entity or country
- No retrospective/concluded events
- No vague topics: "Should corporations face regulations?" is BAD. "Should Meta face EU antitrust fines?" is GOOD.

Respond ONLY with a JSON array, no markdown:
[{"topic": "...", "search_keywords": "...", "region": "North America", "category": "Economics"}, ...]`

  try {
    const text = await claudeCompleteJson(prompt, { max_tokens: 4096, temperature: 0.3 })
    const cleaned = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim()
    const parsed = JSON.parse(cleaned) as (TopicWithRegion | string)[]

    const structured: TopicWithRegion[] = parsed
      .map((item) => {
        if (typeof item === 'string') return { topic: item, search_keywords: item.slice(0, 40), region: 'Global' }
        if (typeof item === 'object' && item.topic) {
          const raw = item as unknown as Record<string, string>
          const searchKw = raw.search_keywords || item.topic.replace(/^(should|will|is|are|does|do|can|has|have)\s+/i, '').slice(0, 40)
          return {
            topic: item.topic,
            search_keywords: searchKw,
            region: item.region || 'Global',
            category: raw.category || undefined,
          }
        }
        return null
      })
      .filter((t): t is TopicWithRegion => t !== null && t.topic.length > 2)

    const regionCounts: Record<string, number> = {}
    for (const t of structured) {
      regionCounts[t.region] = (regionCounts[t.region] || 0) + 1
    }
    console.log(`[trending-check] global Claude extracted ${structured.length}: ${JSON.stringify(regionCounts)}`)
    console.log(`[trending-check] topics: ${structured.map((t) => `[${t.region}/${t.category || '?'}] "${t.search_keywords}" → ${t.topic}`).join(' | ')}`)
    return structured
  } catch (err) {
    console.error('[trending-check] Claude extraction failed:', err)
    return fallbackExtraction(regionHeadlines.map((h) => h.title)).map((t) => ({ topic: t, search_keywords: t.slice(0, 40), region: 'Global' }))
  }
}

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
  searchQuery: string,
  existingTopics: string[],
  baseUrl: string,
  region?: string,
  categoryHint?: string,
): Promise<ResultEntry> {
  const ad = await searchAllPlatforms(searchQuery, { twitter: 15, reddit: 15, forums: 5 })
  const allPosts = [
    ...ad.twitter.map((p) => ({ ...p, _platform: 'twitter' as const })),
    ...ad.reddit.map((p) => ({ ...p, _platform: 'reddit' as const })),
    ...ad.forums.map((p) => ({ ...p, _platform: 'forums' as const })),
  ]

  const recentPosts = allPosts.filter((p) => {
    if (!p.date) return true
    const age = Date.now() - new Date(p.date).getTime()
    return age < 7 * 24 * 60 * 60 * 1000
  })

  const totalEngagement = recentPosts.reduce((sum, p) => {
    return sum + (p.likes ?? 0) + (p.comments ?? 0) + (p.replies ?? 0) + (p.retweets ?? 0)
  }, 0)

  if (recentPosts.length < MIN_SOCIAL_POSTS) {
    return {
      keyword,
      region,
      socialPostCount: recentPosts.length,
      totalEngagement,
      pollCreated: false,
      skippedReason: `Only ${recentPosts.length} social posts found (need ${MIN_SOCIAL_POSTS}+)`,
    }
  }

  const SOCIAL_HOSTS = new Set(['x.com', 'twitter.com', 'mobile.twitter.com', 'reddit.com', 'old.reddit.com'])
  function isSocialUrl(url: string): boolean {
    try { return SOCIAL_HOSTS.has(new URL(url).hostname.replace('www.', '')) }
    catch { return false }
  }

  const articles = recentPosts
    .filter((p) => !isSocialUrl(p.url))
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
        search_keywords: searchQuery,
        region: region || undefined,
        category_hint: categoryHint || undefined,
        articles: JSON.stringify(articles),
      }),
    })

    const createData = await createRes.json()

    return {
      keyword,
      region,
      socialPostCount: recentPosts.length,
      totalEngagement,
      pollCreated: createData.success === true,
      pollId: createData.poll?.id,
      pollQuestion: createData.poll?.question,
      voicesCount: createData.poll?.voices_count ?? 0,
      sourcesCount: createData.poll?.sources_count ?? 0,
      skippedReason: createData.success ? undefined : createData.error || createData.message,
    }
  } catch (err) {
    return {
      keyword,
      region,
      socialPostCount: recentPosts.length,
      totalEngagement,
      pollCreated: false,
      skippedReason: err instanceof Error ? err.message : 'Create failed',
    }
  }
}
