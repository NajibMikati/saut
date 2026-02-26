export interface RedditPost {
  id: string
  title: string
  selftext: string
  author: string
  subreddit: string
  score: number
  num_comments: number
  permalink: string
  created_utc: number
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
    .replace(/\s+/g, ' ')
    .trim()
}

const REDDIT_STOPWORDS = new Set([
  'should', 'would', 'could', 'think', 'about', 'their', 'there', 'these',
  'those', 'being', 'have', 'been', 'more', 'most', 'some', 'than', 'them',
  'then', 'they', 'this', 'what', 'when', 'will', 'with', 'your', 'from',
  'that', 'does', 'much', 'many', 'into', 'already', 'going', 'really',
])

const USER_AGENTS = [
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
  'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36',
]

function getUA(): string {
  return USER_AGENTS[Math.floor(Math.random() * USER_AGENTS.length)]!
}

async function fetchRedditJson(url: string): Promise<RedditListingPost[]> {
  const domains = ['old.reddit.com', 'www.reddit.com']

  for (const domain of domains) {
    const fullUrl = url.replace('REDDIT_DOMAIN', domain)
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        if (attempt > 0) await new Promise((r) => setTimeout(r, 1000 * attempt))
        const res = await fetch(fullUrl, {
          headers: {
            'User-Agent': getUA(),
            'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,application/json',
          },
          signal: AbortSignal.timeout(10000),
        })
        if (res.status === 429) {
          await new Promise((r) => setTimeout(r, 2000))
          continue
        }
        if (!res.ok) break
        const data = (await res.json()) as RedditSearchResponse
        const posts = data?.data?.children?.map((c) => c.data).filter(Boolean) ?? []
        if (posts.length > 0) return posts
      } catch { continue }
    }
  }
  return []
}

export async function searchReddit(topic: string, maxResults = 25): Promise<RedditPost[]> {
  // Stagger to avoid rate-limiting when many polls are created concurrently
  await new Promise((r) => setTimeout(r, Math.random() * 3000))

  const allKeywords = topic
    .replace(/["""''?!.,:;()\[\]]/g, '')
    .toLowerCase()
    .split(/\s+/)
    .filter((w) => w.length > 3 && !REDDIT_STOPWORDS.has(w))

  if (allKeywords.length === 0) return []

  const queries = [
    allKeywords.slice(0, 4).join(' '),
    allKeywords.slice(0, 2).join(' '),
    allKeywords.length > 2 ? `${allKeywords[0]} ${allKeywords[allKeywords.length - 1]}` : null,
  ].filter(Boolean) as string[]

  const allPosts: RedditListingPost[] = []
  const seenIds = new Set<string>()

  // Sequential fetches with small delays to avoid Reddit rate-limiting from same IP
  const results: PromiseSettledResult<RedditListingPost[]>[] = []
  for (const q of queries) {
    results.push(await Promise.allSettled([
      fetchRedditJson(`https://REDDIT_DOMAIN/search.json?q=${encodeURIComponent(q)}&sort=relevance&t=week&limit=50`)
    ]).then((r) => r[0]!))
    await new Promise((r) => setTimeout(r, 500))
  }
  results.push(await Promise.allSettled([
    fetchRedditJson(`https://REDDIT_DOMAIN/search.json?q=${encodeURIComponent(queries[0]!)}&sort=top&t=week&limit=50`)
  ]).then((r) => r[0]!))

  for (const r of results) {
    if (r.status === 'fulfilled') {
      for (const p of r.value) {
        if (p && !seenIds.has(p.id)) {
          seenIds.add(p.id)
          allPosts.push(p)
        }
      }
    }
  }

  // If Reddit JSON API fails entirely, try RSS as last resort
  if (allPosts.length === 0) {
    const rssPosts = await searchRedditRss(queries[0]!)
    for (const p of rssPosts) {
      if (!seenIds.has(p.id)) {
        seenIds.add(p.id)
        allPosts.push(p)
      }
    }
  }

  const sevenDaysAgo = (Date.now() / 1000) - 7 * 24 * 60 * 60

  const posts = allPosts
    .filter((p): p is RedditListingPost => {
      if (!p || p.over_18 || p.removed_by_category) return false
      if (p.author === '[deleted]' || p.author === 'AutoModerator') return false
      const text = `${p.title} ${p.selftext}`.toLowerCase()
      if (text.length < 15) return false
      if (p.score < 1) return false
      if (p.created_utc && p.created_utc < sevenDaysAgo) return false
      return true
    })
    .sort((a, b) => (b.score + b.num_comments) - (a.score + a.num_comments))
    .slice(0, maxResults)

  return posts.map((p) => ({
    id: p.id,
    title: stripHtml(p.title),
    selftext: stripHtml((p.selftext || '').slice(0, 1000)).slice(0, 500),
    author: p.author,
    subreddit: p.subreddit_name_prefixed,
    score: p.score,
    num_comments: p.num_comments,
    permalink: `https://reddit.com${p.permalink}`,
    created_utc: p.created_utc,
  }))
}

async function searchRedditRss(query: string): Promise<RedditListingPost[]> {
  try {
    const url = `https://www.reddit.com/search.rss?q=${encodeURIComponent(query)}&sort=relevance&t=week&limit=25`
    const res = await fetch(url, {
      headers: { 'User-Agent': getUA() },
      signal: AbortSignal.timeout(8000),
    })
    if (!res.ok) return []
    const xml = await res.text()

    const entries: RedditListingPost[] = []
    const entryRegex = /<entry>([\s\S]*?)<\/entry>/g
    let match: RegExpExecArray | null

    while ((match = entryRegex.exec(xml)) !== null) {
      const block = match[1]!
      const title = extractXmlTag(block, 'title')?.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>') ?? ''
      const id = extractXmlTag(block, 'id') ?? `rss_${entries.length}`
      const author = extractXmlTag(block, 'name') ?? 'unknown'
      const content = extractXmlTag(block, 'content') ?? ''
      const link = block.match(/href="([^"]*?)"/)?.[1] ?? ''

      if (!title) continue

      entries.push({
        id: id.split('/').pop() ?? id,
        title,
        selftext: content.replace(/<[^>]+>/g, '').slice(0, 500),
        author,
        subreddit_name_prefixed: 'r/search',
        score: 10,
        num_comments: 0,
        permalink: link.replace('https://reddit.com', '').replace('https://www.reddit.com', ''),
        created_utc: Date.now() / 1000,
        over_18: false,
      })
    }

    return entries
  } catch {
    return []
  }
}

function extractXmlTag(xml: string, tag: string): string | null {
  const cdata = new RegExp(`<${tag}[^>]*><!\\[CDATA\\[([\\s\\S]*?)\\]\\]></${tag}>`)
  const cdataMatch = cdata.exec(xml)
  if (cdataMatch) return cdataMatch[1]!.trim()

  const simple = new RegExp(`<${tag}[^>]*>([^<]*)</${tag}>`)
  const simpleMatch = simple.exec(xml)
  return simpleMatch?.[1]?.trim() ?? null
}

interface RedditListingPost {
  id: string
  title: string
  selftext: string
  author: string
  subreddit_name_prefixed: string
  score: number
  num_comments: number
  permalink: string
  created_utc: number
  over_18: boolean
  removed_by_category?: string
}

interface RedditSearchResponse {
  data?: {
    children: Array<{ data: RedditListingPost }>
  }
}
