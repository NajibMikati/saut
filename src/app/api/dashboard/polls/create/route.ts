import { auth } from '@clerk/nextjs/server'
import { createPoll } from '@/lib/dashboard/queries'

export async function POST(req: Request) {
  const { userId } = await auth()
  if (!userId) return Response.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await req.json()
  const { question, options, category, region, monitorId } = body as {
    question: string
    options: string[]
    category: string
    region: string
    monitorId?: string
  }

  if (!question || !options?.length || options.length < 2) {
    return Response.json({ error: 'Question and at least 2 options required' }, { status: 400 })
  }

  try {
    const result = await createPoll({ question, options, category, region, monitorId })
    return Response.json(result)
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 400 })
  }
}
