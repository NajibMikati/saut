import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@clerk/nextjs/server'
import { getTier } from '@/lib/auth'
import { hasAccess } from '@/lib/tiers'
import { getPollResult } from '@/lib/polls'

export async function GET(req: NextRequest): Promise<NextResponse> {
  try {
    const { userId } = await auth()
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const tier = await getTier()
    if (!hasAccess(tier, 'pro')) {
      return NextResponse.json({ error: 'Pro subscription required' }, { status: 403 })
    }

    const { searchParams } = req.nextUrl
    const pollId = searchParams.get('poll_id')
    const format = searchParams.get('format') ?? 'json'

    if (!pollId) {
      return NextResponse.json({ error: 'poll_id is required' }, { status: 400 })
    }

    const result = await getPollResult(pollId)
    if (!result) {
      return NextResponse.json({ error: 'Poll not found' }, { status: 404 })
    }

    if (format === 'csv') {
      const headers = 'Option,Percentage,Posts,Delta 24h,Sentiment\n'
      const rows = result.options
        .map((o) => `${o.name},${o.percentage},${o.post_count},${o.delta_24h},${o.sentiment_score}`)
        .join('\n')

      return new NextResponse(headers + rows, {
        headers: {
          'Content-Type': 'text/csv',
          'Content-Disposition': `attachment; filename="poll-${pollId}.csv"`,
        },
      })
    }

    return NextResponse.json({ data: result })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal server error'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
