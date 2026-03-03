import type { ScrapedPost } from './types'

export async function scrapeNews(keywords: string[], limit = 15): Promise<ScrapedPost[]> {
  const posts: ScrapedPost[] = []
  const query = keywords.slice(0, 4).join('+')

  // Google News RSS — free, no API key
  try {
    const url = `https://news.google.com/rss/search?q=${encodeURIComponent(query + ' Lebanon')}&hl=en&gl=LB&ceid=LB:en`
    const res = await fetch(url)
    const text = await res.text()

    const items = text.match(/<item>([\s\S]*?)<\/item>/g) ?? []

    for (const item of items.slice(0, limit)) {
      const title = item.match(/<title>(.*?)<\/title>/)?.[1]?.replace(/<!\[CDATA\[|\]\]>/g, '') ?? ''
      const link = item.match(/<link>(.*?)<\/link>/)?.[1] ?? ''
      const source = item.match(/<source.*?>(.*?)<\/source>/)?.[1] ?? ''
      const pubDate = item.match(/<pubDate>(.*?)<\/pubDate>/)?.[1] ?? ''

      if (!title || title.length < 20) continue

      const hash = Buffer.from(link).toString('base64url').slice(0, 20)

      posts.push({
        externalId: `news_${hash}`,
        platform: 'News',
        authorName: source || 'News',
        authorHandle: source || 'News Source',
        content: title,
        engagement: 0,
        externalUrl: link,
        postedAt: pubDate ? new Date(pubDate).toISOString() : new Date().toISOString(),
      })
    }
  } catch (e) {
    console.error('[News] Google News RSS failed:', e)
  }

  return posts
}
