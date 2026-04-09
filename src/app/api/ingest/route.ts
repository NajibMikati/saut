import { NextRequest, NextResponse } from 'next/server'

export async function POST(req: NextRequest): Promise<NextResponse> {
  const secret = req.headers.get('x-pipeline-secret') || req.headers.get('authorization')?.replace('Bearer ', '')
  const validSecrets = [process.env.PIPELINE_SECRET, process.env.CRON_SECRET].filter(Boolean)
  if (!secret || !validSecrets.includes(secret)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = (await req.json()) as { poll_id?: string }

    if (!body.poll_id) {
      return NextResponse.json({ error: 'poll_id is required' }, { status: 400 })
    }

    return NextResponse.json({ data: { status: 'queued', poll_id: body.poll_id } })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal server error'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
