import { NextRequest, NextResponse } from 'next/server'
import { getAllQuestions } from '@/lib/poll-store'
import { checkDuplicate } from '@/lib/dedup'

async function extractBody(req: NextRequest): Promise<Record<string, unknown>> {
  const raw = await req.text()
  if (!raw.trim()) return {}

  try {
    const parsed = JSON.parse(raw)
    if (typeof parsed === 'object' && parsed !== null) return parsed
  } catch { /* not JSON */ }

  try {
    const params = new URLSearchParams(raw)
    const result: Record<string, unknown> = {}
    for (const [key, value] of params.entries()) result[key] = value
    if (Object.keys(result).length > 0) return result
  } catch { /* not form */ }

  return {}
}

export async function POST(req: NextRequest): Promise<NextResponse> {
  const secret = req.headers.get('x-make-secret')
  if (secret !== process.env.MAKE_WEBHOOK_SECRET) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = await extractBody(req)
    const question = typeof body.question === 'string' ? body.question : null

    if (!question) {
      return NextResponse.json({ ...body, is_duplicate: false, score: 0, note: 'no question provided, skipping' })
    }

    const existing = await getAllQuestions()
    const result = checkDuplicate(question, existing)

    return NextResponse.json({
      ...body,
      is_duplicate: result.isDuplicate,
      score: result.score,
      matched_question: result.matchedQuestion,
    })
  } catch {
    return NextResponse.json({ is_duplicate: false, score: 0, note: 'parse error, skipping' })
  }
}
