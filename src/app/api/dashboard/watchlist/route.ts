import { NextRequest, NextResponse } from 'next/server'
import { getUserId } from '@/lib/auth'
import { addToWatchlist, removeFromWatchlist, getWatchlist } from '@/lib/poll-store'

export async function GET() {
  const userId = await getUserId()
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const pollIds = await getWatchlist(userId)
  return NextResponse.json({ data: pollIds })
}

export async function POST(req: NextRequest) {
  const userId = await getUserId()
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { poll_id } = await req.json()
  if (!poll_id) return NextResponse.json({ error: 'poll_id required' }, { status: 400 })

  await addToWatchlist(userId, poll_id)
  return NextResponse.json({ ok: true })
}

export async function DELETE(req: NextRequest) {
  const userId = await getUserId()
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { poll_id } = await req.json()
  if (!poll_id) return NextResponse.json({ error: 'poll_id required' }, { status: 400 })

  await removeFromWatchlist(userId, poll_id)
  return NextResponse.json({ ok: true })
}
