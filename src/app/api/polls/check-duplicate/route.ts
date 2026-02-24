import { NextRequest, NextResponse } from 'next/server'
import { getAllQuestions } from '@/lib/poll-store'
import { checkDuplicate } from '@/lib/dedup'

async function extractQuestion(req: NextRequest): Promise<string | null> {
  const raw = await req.text()
  if (!raw.trim()) return null

  try {
    const parsed = JSON.parse(raw)
    if (typeof parsed?.question === 'string') return parsed.question
  } catch { /* not JSON */ }

  try {
    const params = new URLSearchParams(raw)
    const q = params.get('question')
    if (q) return q
  } catch { /* not form */ }

  return null
}

export async function POST(req: NextRequest): Promise<NextResponse> {
  const secret = req.headers.get('x-make-secret')
  if (secret !== process.env.MAKE_WEBHOOK_SECRET) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const question = await extractQuestion(req)
    if (!question) {
      return NextResponse.json({ is_duplicate: false, score: 0, note: 'no question provided, skipping' })
    }

    const existing = await getAllQuestions()
    const result = checkDuplicate(question, existing)

    return NextResponse.json({
      is_duplicate: result.isDuplicate,
      score: result.score,
      matched_question: result.matchedQuestion,
    })
  } catch {
    return NextResponse.json({ is_duplicate: false, score: 0, note: 'parse error, skipping' })
  }
}
