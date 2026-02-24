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

const REDDIT_STOPWORDS = new Set([
  'should', 'would', 'could', 'think', 'about', 'their', 'there', 'these',
  'those', 'being', 'have', 'been', 'more', 'most', 'some', 'than', 'them',
  'then', 'they', 'this', 'what', 'when', 'will', 'with', 'your', 'from',
  'that', 'does', 'much', 'many', 'into', 'already', 'going', 'really',
])

/**
 * Search Reddit for relevant, opinionated posts using public JSON endpoints.
 * Filters aggressively for quality and topical relevance.
 */
export async function searchReddit(topic: string, maxResults = 20): Promise<RedditPost[]> {
  const allKeywords = topic
    .replace(/["""''?!.,:;()\[\]]/g, '')
    .toLowerCase()
    .split(/\s+/)
    .filter((w) => w.length > 3 && !REDDIT_STOPWORDS.has(w))

  const searchTerms = allKeywords.slice(0, 4).join(' ')
  if (!searchTerms) return []

  // Run two searches: one broad (relevance) and one by top score
  const urls = [
    `https://www.reddit.com/search.json?q=${encodeURIComponent(searchTerms)}&sort=relevance&t=month&limit=50`,
    `https://www.reddit.com/search.json?q=${encodeURIComponent(allKeywords.slice(0, 2).join(' '))}&sort=top&t=week&limit=50`,
  ]

  const allPosts: RedditListingPost[] = []
  const seenIds = new Set<string>()

  for (const url of urls) {
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': 'Saut/1.0 (opinion platform)' },
        signal: AbortSignal.timeout(8000),
      })
      if (!res.ok) continue
      const data = (await res.json()) as RedditSearchResponse
      for (const c of data?.data?.children ?? []) {
        if (c.data && !seenIds.has(c.data.id)) {
          seenIds.add(c.data.id)
          allPosts.push(c.data)
        }
      }
    } catch { continue }
  }

  const keywordSet = new Set(allKeywords)

  const posts = allPosts
    .filter((p): p is RedditListingPost => {
      if (!p || p.over_18 || p.removed_by_category) return false
      if (p.author === '[deleted]' || p.author === 'AutoModerator') return false

      const text = `${p.title} ${p.selftext}`.toLowerCase()
      if (text.length < 20) return false
      if (p.score < 2) return false

      const words = text.split(/[\s\-–—/.,!?]+/)
      const matchCount = words.filter((w) => keywordSet.has(w)).length
      if (matchCount === 0) return false

      return true
    })
    .sort((a, b) => (b.score + b.num_comments) - (a.score + a.num_comments))
    .slice(0, maxResults)

  return posts.map((p) => ({
    id: p.id,
    title: p.title,
    selftext: (p.selftext || '').slice(0, 500),
    author: p.author,
    subreddit: p.subreddit_name_prefixed,
    score: p.score,
    num_comments: p.num_comments,
    permalink: `https://reddit.com${p.permalink}`,
    created_utc: p.created_utc,
  }))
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
