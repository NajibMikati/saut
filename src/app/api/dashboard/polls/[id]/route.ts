import { auth } from '@clerk/nextjs/server'
import { getPollDetail } from '@/lib/dashboard/queries'

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { userId } = await auth()
  if (!userId) return Response.json({ error: 'Unauthorized' }, { status: 401 })

  const { id } = await params
  const data = await getPollDetail(id)
  if (!data.poll) return Response.json({ error: 'Not found' }, { status: 404 })
  return Response.json(data)
}
