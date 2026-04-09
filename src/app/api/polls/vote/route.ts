import { NextRequest, NextResponse } from 'next/server'
import { castVote, getVoteCounts, getTotalVotes } from '@/lib/poll-store'
import { createServiceClient } from '@/lib/supabase/server'
import { auth } from '@clerk/nextjs/server'
import { createHash } from 'crypto'
import { rateLimit, rateLimitResponse, getIPFromRequest } from '@/lib/rate-limit'

function hashValue(val: string): string {
  return createHash('sha256').update(val).digest('hex').slice(0, 16)
}

export async function POST(req: NextRequest) {
  try {
    const ip = getIPFromRequest(req)
    const { success } = rateLimit(`vote:${ip}`, { maxRequests: 30, windowMs: 60_000 })
    if (!success) return rateLimitResponse()

    const { userId } = await auth()
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { pollId, optionName, fingerprint } = await req.json()
    if (!pollId || !optionName) {
      return NextResponse.json({ error: 'Missing pollId or optionName' }, { status: 400 })
    }

    const ipRaw = getIPFromRequest(req)
    const ipHash = ipRaw !== 'unknown' ? hashValue(ipRaw + pollId) : null
    const fpHash = fingerprint ? hashValue(fingerprint + pollId) : null

    const supabase = createServiceClient()

    let isDuplicate = false

    if (ipHash) {
      const { count } = await supabase
        .from('poll_votes')
        .select('id', { count: 'exact', head: true })
        .eq('poll_id', pollId)
        .eq('ip_hash', ipHash)
      if ((count ?? 0) > 0) isDuplicate = true
    }

    if (!isDuplicate && fpHash) {
      const { count } = await supabase
        .from('poll_votes')
        .select('id', { count: 'exact', head: true })
        .eq('poll_id', pollId)
        .eq('fingerprint', fpHash)
      if ((count ?? 0) > 0) isDuplicate = true
    }

    if (isDuplicate) {
      const [counts, total] = await Promise.all([getVoteCounts(pollId), getTotalVotes(pollId)])
      return NextResponse.json({
        success: false,
        duplicate: true,
        error: 'You have already voted on this poll.',
        counts,
        total,
      })
    }

    await castVote(pollId, userId, optionName, ipHash, fpHash)
    const [counts, total] = await Promise.all([getVoteCounts(pollId), getTotalVotes(pollId)])

    return NextResponse.json({
      success: true,
      counts,
      total,
      voted: optionName,
    })
  } catch (err) {
    console.error('[vote] error:', err)
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to vote' },
      { status: 500 },
    )
  }
}
