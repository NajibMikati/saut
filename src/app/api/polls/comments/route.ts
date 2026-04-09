import { NextRequest, NextResponse } from 'next/server'
import { addComment, getPollComments } from '@/lib/poll-store'
import { auth, currentUser } from '@clerk/nextjs/server'
import { rateLimit, rateLimitResponse, getIPFromRequest } from '@/lib/rate-limit'

export async function GET(req: NextRequest) {
  const pollId = req.nextUrl.searchParams.get('pollId')
  if (!pollId) return NextResponse.json({ error: 'Missing pollId' }, { status: 400 })

  const comments = await getPollComments(pollId)
  return NextResponse.json({ comments })
}

export async function POST(req: NextRequest) {
  try {
    const ip = getIPFromRequest(req)
    const { success } = rateLimit(`comment:${ip}`, { maxRequests: 10, windowMs: 60_000 })
    if (!success) return rateLimitResponse()

    const { userId } = await auth()
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const user = await currentUser()
    const userName = user?.firstName
      ? `${user.firstName}${user.lastName ? ' ' + user.lastName : ''}`
      : user?.username ?? 'Anonymous'
    const userAvatar = user?.imageUrl ?? null

    const { pollId, content, optionName } = await req.json()
    if (!pollId || !content?.trim()) {
      return NextResponse.json({ error: 'Missing pollId or content' }, { status: 400 })
    }

    if (content.trim().length > 500) {
      return NextResponse.json({ error: 'Comment too long (max 500 chars)' }, { status: 400 })
    }

    const comment = await addComment({
      poll_id: pollId,
      user_id: userId,
      user_name: userName,
      user_avatar: userAvatar ?? undefined,
      content: content.trim(),
      option_name: optionName,
    })

    return NextResponse.json({ success: true, comment })
  } catch (err) {
    console.error('[comment] error:', err)
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to add comment' },
      { status: 500 },
    )
  }
}
