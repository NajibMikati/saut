import { NextRequest, NextResponse } from 'next/server'

export async function POST(req: NextRequest): Promise<NextResponse> {
  try {
    const body = (await req.json()) as { poll_id?: string }

    if (!body.poll_id) {
      return NextResponse.json({ error: 'poll_id is required' }, { status: 400 })
    }

    // AI ingestion pipeline trigger — to be implemented
    // 1. Fetch posts from Reddit/X/YouTube APIs
    // 2. Run Qwen3 for option extraction
    // 3. Run Claude for classification
    // 4. Calculate percentages & store results

    return NextResponse.json({ data: { status: 'queued', poll_id: body.poll_id } })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal server error'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
