import { NextRequest, NextResponse } from 'next/server'
import { randomUUID } from 'crypto'
import type { Poll, PollOption, PollCategory } from '@/types'
import { addPoll } from '@/lib/poll-store'

const VALID_CATEGORIES: PollCategory[] = [
  'Politics', 'Sports', 'Tech', 'Culture', 'Economics', 'Climate', 'Companies', 'Trending',
]

export async function POST(req: NextRequest): Promise<NextResponse> {
  const secret = req.headers.get('x-make-secret')
  if (secret !== process.env.MAKE_WEBHOOK_SECRET) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = (await req.json()) as {
      question?: string
      options?: string[] | string
      category?: string
      summary?: string
      source_headline?: string
      source_url?: string
    }

    if (!body.question || typeof body.question !== 'string') {
      return NextResponse.json({ success: false, error: 'question is required' }, { status: 400 })
    }
    let parsedOptions: string[] = []
    if (Array.isArray(body.options)) {
      parsedOptions = body.options.filter((o): o is string => typeof o === 'string' && o.trim().length > 0)
    } else if (typeof body.options === 'string') {
      try {
        const parsed = JSON.parse(body.options)
        if (Array.isArray(parsed)) {
          parsedOptions = parsed.filter((o): o is string => typeof o === 'string' && o.trim().length > 0)
        }
      } catch {
        parsedOptions = (body.options as string).split(',').map((s) => s.trim()).filter((s) => s.length > 0)
      }
    }
    if (parsedOptions.length < 2 || parsedOptions.length > 4) {
      return NextResponse.json({ success: false, error: 'options must contain 2-4 items (array, JSON string, or comma-separated)' }, { status: 400 })
    }
    if (!body.category || !VALID_CATEGORIES.includes(body.category as PollCategory)) {
      return NextResponse.json({ success: false, error: `category must be one of: ${VALID_CATEGORIES.join(', ')}` }, { status: 400 })
    }
    if (!body.summary || typeof body.summary !== 'string') {
      return NextResponse.json({ success: false, error: 'summary is required' }, { status: 400 })
    }
    if (!body.source_headline || typeof body.source_headline !== 'string') {
      return NextResponse.json({ success: false, error: 'source_headline is required' }, { status: 400 })
    }
    if (!body.source_url || typeof body.source_url !== 'string') {
      return NextResponse.json({ success: false, error: 'source_url is required' }, { status: 400 })
    }

    const pollId = `poll-${randomUUID().slice(0, 8)}`
    const now = new Date().toISOString()

    const rawVotes = parsedOptions.map(() => Math.floor(Math.random() * 401) + 100)
    const totalVotes = rawVotes.reduce((s, v) => s + v, 0)

    const pollOptions: PollOption[] = parsedOptions.map((name, i) => ({
      name,
      percentage: Math.round((rawVotes[i]! / totalVotes) * 100),
      post_count: rawVotes[i]!,
      delta_24h: Math.round((Math.random() * 6 - 3) * 10) / 10,
      keywords: [],
      top_posts: [],
      sentiment_score: Math.floor(Math.random() * 30) + 50,
    }))

    const pctSum = pollOptions.reduce((s, o) => s + o.percentage, 0)
    if (pctSum !== 100 && pollOptions.length > 0) {
      pollOptions[0]!.percentage += 100 - pctSum
    }

    const voiceScore = Math.floor(Math.random() * 36) + 60

    const poll: Poll = {
      id: pollId,
      topic: body.question,
      status: 'active',
      is_live: true,
      created_by: 'ai_generated',
      tier_required: 'free',
      sources: ['x', 'reddit'],
      languages: ['en'],
      category: body.category as PollCategory,
      community_summary: body.summary,
      created_at: now,
      updated_at: now,
    }

    addPoll(poll, pollOptions)

    return NextResponse.json({
      success: true,
      poll: {
        id: pollId,
        question: body.question,
        category: body.category,
        options: pollOptions.map((o) => ({ name: o.name, percentage: o.percentage, votes: o.post_count })),
        voice_score: voiceScore,
        source: 'ai_generated',
        created_at: now,
      },
    }, { status: 201 })
  } catch {
    return NextResponse.json({ success: false, error: 'Invalid JSON body' }, { status: 400 })
  }
}
