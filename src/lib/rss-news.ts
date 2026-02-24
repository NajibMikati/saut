export interface RssArticle {
  title: string
  url: string
  source: string
  published_at: string
}

/**
 * Fetch news articles via Google News RSS for a given topic.
 * No API key needed — completely free.
 */
export async function searchGoogleNewsRss(topic: string, maxResults = 10): Promise<RssArticle[]> {
  const q = encodeURIComponent(topic)
  const url = `https://news.google.com/rss/search?q=${q}&hl=en&gl=US&ceid=US:en`

  const res = await fetch(url, {
    headers: { 'User-Agent': 'Saut/1.0 (news aggregator)' },
    signal: AbortSignal.timeout(8000),
  })

  if (!res.ok) return []

  const xml = await res.text()
  return parseRssItems(xml).slice(0, maxResults)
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
