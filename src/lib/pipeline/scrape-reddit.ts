import type { ScrapedPost } from './types'

const SUBREDDITS = ['lebanon', 'arabs', 'middleeast', 'Lebanese']
const UA = 'SAUT-Pipeline/1.0 (sentiment analysis platform)'

export async function scrapeReddit(keywords: string[], limit = 25): Promise<ScrapedPost[]> {
  const posts: ScrapedPost[] = []
  const seen = new Set<string>()

  for (const sub of SUBREDDITS) {
    try {
      const query = keywords.slice(0, 3).join(' OR ')
      const url = `https://www.reddit.com/r/${sub}/search.json?q=${encodeURIComponent(query)}&sort=new&limit=${limit}&restrict_sr=on&t=week`
      const res = await fetch(url, { headers: { 'User-Agent': UA } })
      if (!res.ok) continue
      const data = await res.json()

      for (const child of data?.data?.children ?? []) {
        const p = child.data
        const text = p.selftext || p.title
        if (text.length < 30 || seen.has(p.id)) continue
        seen.add(p.id)

        posts.push({
          externalId: `reddit_${p.id}`,
          platform: 'Reddit',
          authorName: p.author,
          authorHandle: `u/${p.author}`,
          content: text.slice(0, 1000),
          engagement: (p.score ?? 0) + (p.num_comments ?? 0),
          externalUrl: `https://reddit.com/r/${sub}/comments/${p.id}`,
          postedAt: new Date((p.created_utc ?? 0) * 1000).toISOString(),
        })
      }
    } catch (e) {
      console.error(`[Reddit] r/${sub} search failed:`, e)
    }
  }

  // Also pull top-level comments from hot posts in r/lebanon
  try {
    const hotUrl = `https://www.reddit.com/r/lebanon/hot.json?limit=10`
    const hotRes = await fetch(hotUrl, { headers: { 'User-Agent': UA } })
    if (hotRes.ok) {
      const hotData = await hotRes.json()
      for (const child of hotData?.data?.children ?? []) {
        const postId = child.data.id
        const title = (child.data.title ?? '').toLowerCase()
        const isRelevant = keywords.some((k) => title.includes(k.toLowerCase()))
        if (!isRelevant) continue

        const cUrl = `https://www.reddit.com/r/lebanon/comments/${postId}.json?sort=top&limit=15`
        const cRes = await fetch(cUrl, { headers: { 'User-Agent': UA } })
        if (!cRes.ok) continue
        const cData = await cRes.json()

        for (const c of cData?.[1]?.data?.children ?? []) {
          const cm = c.data
          if (!cm.body || cm.body.length < 40 || cm.body === '[deleted]' || seen.has(cm.id)) continue
          seen.add(cm.id)

          posts.push({
            externalId: `reddit_c_${cm.id}`,
            platform: 'Reddit',
            authorName: cm.author,
            authorHandle: `u/${cm.author}`,
            content: cm.body.slice(0, 1000),
            engagement: cm.score ?? 0,
            externalUrl: `https://reddit.com/r/lebanon/comments/${postId}/_/${cm.id}`,
            postedAt: new Date((cm.created_utc ?? 0) * 1000).toISOString(),
          })
        }
      }
    }
  } catch (e) {
    console.error('[Reddit] comments scrape failed:', e)
  }

  return posts
}
