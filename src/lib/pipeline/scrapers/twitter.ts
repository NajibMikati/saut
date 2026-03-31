import type { ScrapedPost } from '../types'
import type { CountryConfig } from '../country-config'
import { isMediaOrBot, isOpinionContent } from '../filters/account-filter'

export async function scrapeTwitter(
  queries: string[],
  country: string,
  cfg?: CountryConfig,
): Promise<ScrapedPost[]> {
  const bearer = process.env.X_BEARER_TOKEN
  const apiKey = process.env.API_DIRECT_KEY
  const langs = cfg?.twitterLangs ?? ['en']

  if (bearer) {
    const v2Posts = await scrapeV2(queries, country, bearer, langs)
    if (v2Posts.length > 0) return v2Posts
    console.log('[Twitter] v2 API returned 0, falling back to API Direct')
  }

  if (apiKey) return scrapeApiDirect(queries, country, apiKey)
  console.warn('[Twitter] No X_BEARER_TOKEN or API_DIRECT_KEY — skipping')
  return []
}

async function scrapeApiDirect(queries: string[], country: string, apiKey: string): Promise<ScrapedPost[]> {
  const posts: ScrapedPost[] = []
  const seen = new Set<string>()
  let mediaSkipped = 0

  async function runQuery(q: string) {
    try {
      const searchQuery = q
      const params = new URLSearchParams({ query: searchQuery, sort_by: 'most_recent', page: '1' })
      const res = await fetch(`https://apidirect.io/v1/twitter/posts?${params}`, {
        headers: { 'X-API-Key': apiKey },
        signal: AbortSignal.timeout(8000),
      })

      if (!res.ok) {
        console.warn(`[Twitter/AD] "${q}" status ${res.status}`)
        return
      }

      const data = await res.json()
      for (const p of data.posts ?? []) {
        const url = p.url ?? ''
        if (seen.has(url) || !p.snippet || p.snippet.length < 20) continue
        seen.add(url)

        const handle = p.author ?? 'unknown'
        const name = p.author ?? 'Unknown'
        if (isMediaOrBot(handle, name)) { mediaSkipped++; continue }

        const text = (p.snippet ?? '').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim()
        if (!isOpinionContent(text)) { mediaSkipped++; continue }

        const tweetId = url.match(/status\/(\d+)/)?.[1] ?? url
        posts.push({
          externalId: `x_${tweetId}`,
          platform: 'x',
          authorName: name,
          authorHandle: handle.startsWith('@') ? handle : `@${handle}`,
          content: text.slice(0, 1000),
          engagement: (p.likes ?? 0) + (p.retweets ?? 0) + (p.replies ?? 0),
          externalUrl: url,
          postedAt: p.date ?? new Date().toISOString(),
        })
      }
    } catch (e) {
      console.error(`[Twitter/AD] "${q}":`, (e as Error).message?.slice(0, 80))
    }
  }

  // Run queries in parallel batches of 4
  const batch = queries.slice(0, 8)
  for (let i = 0; i < batch.length; i += 4) {
    await Promise.allSettled(batch.slice(i, i + 4).map(runQuery))
  }

  console.log(`[Twitter/AD] ${posts.length} opinion posts (${mediaSkipped} filtered)`)
  return posts
}

async function scrapeV2(queries: string[], country: string, bearer: string, langs: string[] = ['en']): Promise<ScrapedPost[]> {
  const posts: ScrapedPost[] = []
  const seen = new Set<string>()
  let mediaSkipped = 0

  const langFilter = langs.map(l => `lang:${l}`).join(' OR ')

  for (const q of queries.slice(0, 6)) {
    try {
      const searchQuery = `${q} ${country} (${langFilter}) -is:retweet`
      const url = `https://api.x.com/2/tweets/search/recent?query=${encodeURIComponent(searchQuery)}&max_results=50&tweet.fields=author_id,created_at,public_metrics,text&expansions=author_id&user.fields=name,username,profile_image_url`
      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${bearer}` },
        signal: AbortSignal.timeout(8000),
      })

      if (res.status === 429) { console.warn('[Twitter] Rate limited'); break }
      if (!res.ok) { console.warn(`[Twitter] "${q}" status ${res.status}`); continue }

      const data = await res.json()
      const users = new Map<string, { name: string; username: string; profile_image_url?: string }>()
      for (const u of data.includes?.users ?? []) users.set(u.id, u)

      for (const t of data.data ?? []) {
        if (seen.has(t.id) || !t.text || t.text.length < 20) continue
        seen.add(t.id)
        const user = users.get(t.author_id)
        const handle = user?.username ?? 'unknown'
        const name = user?.name ?? 'Unknown'
        if (isMediaOrBot(handle, name)) { mediaSkipped++; continue }
        if (!isOpinionContent(t.text)) { mediaSkipped++; continue }
        posts.push({
          externalId: `x_${t.id}`,
          platform: 'x',
          authorName: name,
          authorHandle: `@${handle}`,
          authorAvatar: user?.profile_image_url,
          content: t.text.slice(0, 1000),
          engagement: (t.public_metrics?.like_count ?? 0) + (t.public_metrics?.retweet_count ?? 0) + (t.public_metrics?.reply_count ?? 0),
          externalUrl: `https://x.com/${handle}/status/${t.id}`,
          postedAt: t.created_at ?? new Date().toISOString(),
        })
      }
      await sleep(100)
    } catch (e) {
      console.error(`[Twitter] "${q}":`, (e as Error).message?.slice(0, 80))
    }
  }

  console.log(`[Twitter] ${posts.length} opinion posts (${mediaSkipped} filtered)`)
  return posts
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
