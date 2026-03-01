import { auth } from '@clerk/nextjs/server'
import { toggleStar } from '@/lib/dashboard/queries'

export async function POST(req: Request) {
  const { userId } = await auth()
  if (!userId) return Response.json({ error: 'Unauthorized' }, { status: 401 })

  const { pollId } = await req.json()
  if (!pollId) return Response.json({ error: 'pollId required' }, { status: 400 })

  const isNowStarred = await toggleStar(pollId)
  return Response.json({ starred: isNowStarred })
}
