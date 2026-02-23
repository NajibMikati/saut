import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@clerk/nextjs/server'
import { getPolls, createPoll } from '@/lib/polls'
import { getTier } from '@/lib/auth'
import { hasAccess } from '@/lib/tiers'

export async function GET(req: NextRequest): Promise<NextResponse> {
  try {
    const { searchParams } = req.nextUrl
    const page = Number(searchParams.get('page') ?? '0')
    const limit = Number(searchParams.get('limit') ?? '20')

    const { polls, total } = await getPolls(page, limit)

    return NextResponse.json({
      data: polls,
      meta: { page, limit, total },
    })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal server error'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}

export async function POST(req: NextRequest): Promise<NextResponse> {
  try {
    const { userId } = await auth()
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const tier = await getTier()
    if (!hasAccess(tier, 'pro')) {
      return NextResponse.json({ error: 'Pro subscription required' }, { status: 403 })
    }

    const body = (await req.json()) as { topic?: string; sources?: string[] }
    if (!body.topic) {
      return NextResponse.json({ error: 'Topic is required' }, { status: 400 })
    }

    const poll = await createPoll(body.topic, userId, 'free', body.sources)

    return NextResponse.json({ data: poll }, { status: 201 })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal server error'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
