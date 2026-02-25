import { NextRequest, NextResponse } from 'next/server'
import { searchAllPlatforms, type ApiDirectPost } from '@/lib/apis/apidirect'

const COMMENT_THRESHOLD = 50

/**
 * n8n workflow endpoint: Keyword -> engagement check -> create poll if hot.
 *
 * Flow:
 *   1. n8n sends keyword(s) every 5 min
 *   2. This endpoint searches API Direct across Twitter/Reddit/Forums
 *   3. If any post has > COMMENT_THRESHOLD comments (or equivalent engagement),
 *      it forwards to /api/polls/create to generate the poll
 *   4. Returns whether a poll was created or skipped
 *
 * Body: { "keywords": "Trump tariffs" } or { "keywords": ["Trump tariffs", "EU trade"] }
 */
export async function POST(req: NextRequest): Promise<NextResponse> {
  const secret = req.headers.get('x-make-secret')
  if (secret !== process.env.MAKE_WEBHOOK_SECRET) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = await req.json()
    const rawKeywords: string[] = Array.isArray(body.keywords)
      ? body.keywords
      : typeof body.keywords === 'string'
        ? [body.keywords]
        : []

    if (rawKeywords.length === 0) {
      return NextResponse.json({ error: 'keywords required' }, { status: 400 })
    }

    const results: {
      keyword: string
      hotPosts: { title: string; comments: number; platform: string; url: string }[]
      pollCreated: boolean
      pollId?: string
      skippedReason?: string
    }[] = []

    for (const keyword of rawKeywords.slice(0, 5)) {
      const ad = await searchAllPlatforms(keyword, { twitter: 20, reddit: 20, forums: 10 })
      const allPosts = [
        ...ad.twitter.map((p) => ({ ...p, _platform: 'twitter' as const })),
        ...ad.reddit.map((p) => ({ ...p, _platform: 'reddit' as const })),
        ...ad.forums.map((p) => ({ ...p, _platform: 'forums' as const })),
      ]

      // Find posts with enough engagement
      const hotPosts = allPosts
        .filter((p) => {
          const comments = p.comments ?? 0
          const engagement = comments + (p.replies ?? 0)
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
        results.push({
          keyword,
          hotPosts: [],
          pollCreated: false,
          skippedReason: `No posts with ${COMMENT_THRESHOLD}+ comments (best: ${bestEngagement})`,
        })
        continue
      }

      // Build article inputs from hot posts for the create endpoint
      const articles = hotPosts.slice(0, 8).map((p) => ({
        headline: p.title || p.snippet?.slice(0, 120) || keyword,
        url: p.url,
        source_name: p.source || p.domain || p._platform,
        description: p.snippet?.slice(0, 300),
        published_at: p.date || undefined,
      }))

      // Call the create endpoint internally
      const createUrl = new URL('/api/polls/create', req.url)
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

      results.push({
        keyword,
        hotPosts: hotPosts.slice(0, 5).map((p) => ({
          title: (p.title || p.snippet || '').slice(0, 100),
          comments: (p.comments ?? 0) + (p.replies ?? 0),
          platform: p._platform,
          url: p.url,
        })),
        pollCreated: createData.success === true,
        pollId: createData.poll?.id,
        skippedReason: createData.success ? undefined : createData.error || createData.message,
      })
    }

    const created = results.filter((r) => r.pollCreated).length
    const skipped = results.filter((r) => !r.pollCreated).length

    return NextResponse.json({
      success: true,
      summary: { keywords: rawKeywords.length, created, skipped, threshold: COMMENT_THRESHOLD },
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
