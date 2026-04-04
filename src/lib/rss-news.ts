export interface RssArticle {
  title: string
  url: string
  source: string
  published_at: string
}

const STOPWORDS = new Set([
  'should', 'would', 'could', 'think', 'about', 'their', 'there', 'these',
  'those', 'being', 'have', 'been', 'more', 'most', 'some', 'than', 'them',
  'then', 'they', 'this', 'what', 'when', 'will', 'with', 'your', 'from',
  'that', 'does', 'held', 'much', 'many', 'into', 'already', 'going',
  'invest', 'prioritize', 'embrace', 'accountable', 'companies',
  'ever', 'before', 'after', 'still', 'really',
])

const IMPORTANT_SHORT = new Set([
  'uk', 'eu', 'us', 'un', 'ai', 'gop', 'uae', 'nba', 'nfl', 'mlb',
  'imf', 'who', 'btc', 'eth', 'gdp', 'oil', 'gas', 'war', 'hiv',
  'ceo', 'ipo', 'fed', 'ecb', 'nato', 'opec', 'cop', 'ice',
])

function extractSearchKeywords(topic: string): string {
  const cleaned = topic.replace(/["""''?!.,:;()\[\]]/g, '').toLowerCase()
  const words = cleaned.split(/\s+/)
  const kept = words.filter((w) => {
    if (IMPORTANT_SHORT.has(w)) return true
    return w.length > 3 && !STOPWORDS.has(w)
  })
  return kept.slice(0, 5).join(' ')
}

export interface GNewsRegion {
  gl: string
  hl: string
  ceid: string
  label: string
}

export const GNEWS_REGIONS: Record<string, GNewsRegion> = {
  US:     { gl: 'US', hl: 'en-US', ceid: 'US:en', label: 'United States' },
  GB:     { gl: 'GB', hl: 'en-GB', ceid: 'GB:en', label: 'United Kingdom' },
  IN:     { gl: 'IN', hl: 'en-IN', ceid: 'IN:en', label: 'India' },
  AE:     { gl: 'AE', hl: 'en-AE', ceid: 'AE:en', label: 'Middle East' },
  AU:     { gl: 'AU', hl: 'en-AU', ceid: 'AU:en', label: 'Australia' },
  SG:     { gl: 'SG', hl: 'en-SG', ceid: 'SG:en', label: 'Southeast Asia' },
  NG:     { gl: 'NG', hl: 'en-NG', ceid: 'NG:en', label: 'Africa' },
  WORLD:  { gl: 'US', hl: 'en-US', ceid: 'US:en', label: 'World' },
}

/**
 * Fetch news articles via Google News RSS for a given topic.
 * No API key needed — completely free.
 * Only returns articles from the last 30 days.
 * Accepts an optional region to pull headlines from different geographies.
 */
export async function searchGoogleNewsRss(
  topic: string,
  maxResults = 10,
  region?: GNewsRegion,
): Promise<RssArticle[]> {
  const keywords = extractSearchKeywords(topic)
  if (!keywords) return []

  const r = region ?? GNEWS_REGIONS.US!
  const q = encodeURIComponent(keywords)
  const url = `https://news.google.com/rss/search?q=${q}&hl=${r.hl}&gl=${r.gl}&ceid=${r.ceid}`

  const res = await fetch(url, {
    headers: { 'User-Agent': 'Mozilla/5.0 (compatible; Saut/1.0)' },
    redirect: 'follow',
    signal: AbortSignal.timeout(8000),
  })

  if (!res.ok) return []

  const xml = await res.text()
  const articles = parseRssItems(xml)

  const thirtyDaysAgo = Date.now() - 30 * 24 * 3600_000
  const keywordSet = new Set(keywords.split(' '))

  return articles
    .filter((a) => {
      if (new Date(a.published_at).getTime() < thirtyDaysAgo) return false
      const titleLower = a.title.toLowerCase()
      const matchCount = [...keywordSet].filter(kw => titleLower.includes(kw)).length
      return matchCount >= Math.min(2, keywordSet.size)
    })
    .slice(0, maxResults)
}

function parseRssItems(xml: string): RssArticle[] {
  const items: RssArticle[] = []
  const itemRegex = /<item>([\s\S]*?)<\/item>/g
  let match: RegExpExecArray | null

  while ((match = itemRegex.exec(xml)) !== null) {
    const block = match[1]!
    const title = extractTag(block, 'title')
    const link = extractTag(block, 'link')
    const pubDate = extractTag(block, 'pubDate')
    const source = extractTag(block, 'source')

    if (!title || !link) continue

    items.push({
      title: decodeHtmlEntities(title),
      url: link,
      source: source || extractDomainName(link),
      published_at: pubDate ? new Date(pubDate).toISOString() : new Date().toISOString(),
    })
  }

  return items
}

function extractTag(xml: string, tag: string): string {
  const cdata = new RegExp(`<${tag}[^>]*><!\\[CDATA\\[([\\s\\S]*?)\\]\\]></${tag}>`)
  const cdataMatch = cdata.exec(xml)
  if (cdataMatch) return cdataMatch[1]!.trim()

  const simple = new RegExp(`<${tag}[^>]*>([^<]*)</${tag}>`)
  const simpleMatch = simple.exec(xml)
  return simpleMatch?.[1]?.trim() ?? ''
}

function decodeHtmlEntities(s: string): string {
  return s
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
}

function extractDomainName(url: string): string {
  try {
    const host = new URL(url).hostname.replace('www.', '')
    return host.split('.')[0]!.charAt(0).toUpperCase() + host.split('.')[0]!.slice(1)
  } catch {
    return 'Unknown'
  }
}
