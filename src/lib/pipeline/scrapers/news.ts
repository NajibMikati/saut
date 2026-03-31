import type { ScrapedPost } from '../types'
import type { CountryConfig } from '../country-config'

export async function scrapeNews(
  queries: string[],
  country: string,
  max = 15,
  cfg?: CountryConfig,
): Promise<ScrapedPost[]> {
  const posts: ScrapedPost[] = []
  const seen = new Set<string>()

  const locale = cfg?.googleNewsLocale ?? { hl: 'en', gl: 'US', ceid: 'US:en' }
  const rssFeeds = cfg?.newsRssFeeds ?? []

  for (const q of queries.slice(0, 6)) {
    try {
      const r = await fetch(
        `https://news.google.com/rss/search?q=${encodeURIComponent(q)}&hl=${locale.hl}&gl=${locale.gl}&ceid=${locale.ceid}`,
        { signal: AbortSignal.timeout(8000) },
      )
      if (!r.ok) continue
      const xml = await r.text()
      const items = xml.match(/<item>([\s\S]*?)<\/item>/g) ?? []

      for (const item of items.slice(0, max)) {
        const title = ext(item, 'title')?.replace(/<!\[CDATA\[|\]\]>/g, '').trim()
        const link = ext(item, 'link')?.trim()
        const source = ext(item, 'source')?.replace(/<!\[CDATA\[|\]\]>/g, '').trim()
        const pub = ext(item, 'pubDate')?.trim()
        if (!title || title.length < 20 || !link) continue

        const id = Buffer.from(link).toString('base64').slice(0, 24)
        if (seen.has(id)) continue
        seen.add(id)

        posts.push({
          externalId: `news_${id}`,
          platform: 'news',
          authorName: source ?? 'News',
          authorHandle: source ?? 'News',
          content: title,
          engagement: 0,
          externalUrl: link,
          postedAt: pub ? new Date(pub).toISOString() : new Date().toISOString(),
        })
      }
      await sleep(500)
    } catch (e) {
      console.error(`[News] "${q}":`, e)
    }
  }

  for (const feed of rssFeeds) {
    try {
      const r = await fetch(feed, { signal: AbortSignal.timeout(8000) })
      if (!r.ok) continue
      const xml = await r.text()
      const items = xml.match(/<item>([\s\S]*?)<\/item>/g) ?? []

      for (const item of items.slice(0, 10)) {
        const title = ext(item, 'title')?.replace(/<!\[CDATA\[|\]\]>/g, '').trim()
        const link = ext(item, 'link')?.trim()
        const desc = ext(item, 'description')
          ?.replace(/<!\[CDATA\[|\]\]>/g, '')
          .replace(/<[^>]*>/g, '')
          .trim()
        const pub = ext(item, 'pubDate')?.trim()
        if (!title || title.length < 15) continue

        const combined = `${title} ${desc ?? ''}`.toLowerCase()
        if (!queries.some((q) => q.split(' ').some((w) => w.length > 3 && combined.includes(w.toLowerCase()))))
          continue

        const id = Buffer.from(link ?? title).toString('base64').slice(0, 24)
        if (seen.has(id)) continue
        seen.add(id)

        let hostname = 'news'
        try { hostname = new URL(feed).hostname.replace('www.', '') } catch { /* noop */ }

        posts.push({
          externalId: `news_${id}`,
          platform: 'news',
          authorName: hostname,
          authorHandle: hostname,
          content:
            desc && desc.length > title.length ? `${title}. ${desc}`.slice(0, 1000) : title,
          engagement: 0,
          externalUrl: link ?? feed,
          postedAt: pub ? new Date(pub).toISOString() : new Date().toISOString(),
        })
      }
    } catch (e) {
      console.error(`[News] RSS ${feed}:`, e)
    }
  }

  return posts
}

function ext(xml: string, tag: string): string | null {
  return xml.match(new RegExp(`<${tag}[^>]*>(.*?)</${tag}>`, 's'))?.[1] ?? null
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
