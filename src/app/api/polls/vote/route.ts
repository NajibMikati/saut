import { NextRequest, NextResponse } from 'next/server'
import { castVote, getVoteCounts, getTotalVotes } from '@/lib/poll-store'
import { auth } from '@clerk/nextjs/server'

export async function POST(req: NextRequest) {
  try {
    const { userId } = await auth()
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { pollId, optionName } = await req.json()
    if (!pollId || !optionName) {
      return NextResponse.json({ error: 'Missing pollId or optionName' }, { status: 400 })
    }

    await castVote(pollId, userId, optionName)
    const [counts, total] = await Promise.all([getVoteCounts(pollId), getTotalVotes(pollId)])

    return NextResponse.json({ success: true, counts, total, voted: optionName })
  } catch (err) {
    console.error('[vote] error:', err)
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to vote' },
      { status: 500 },
    )
  }
}
