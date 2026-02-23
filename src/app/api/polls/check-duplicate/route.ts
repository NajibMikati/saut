import { NextRequest, NextResponse } from 'next/server'
import { getAllQuestions } from '@/lib/poll-store'

const STOPWORDS = new Set([
  'the', 'a', 'an', 'is', 'are', 'was', 'will', 'do', 'does',
  'should', 'has', 'have', 'it', 'in', 'of', 'to', 'and', 'or',
  'for', 'on', 'at', 'by',
])

function tokenize(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, '')
      .split(/\s+/)
      .filter((w) => w.length > 0 && !STOPWORDS.has(w))
  )
}

function overlapScore(a: Set<string>, b: Set<string>): number {
  let shared = 0
  for (const word of a) {
    if (b.has(word)) shared++
  }
  const uniqueAll = new Set([...a, ...b])
  if (uniqueAll.size === 0) return 0
  return shared / uniqueAll.size
}

export async function POST(req: NextRequest): Promise<NextResponse> {
  const secret = req.headers.get('x-make-secret')
  if (secret !== process.env.MAKE_WEBHOOK_SECRET) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = (await req.json()) as { question?: string }
    if (!body.question || typeof body.question !== 'string') {
      return NextResponse.json({ success: false, error: 'question is required' }, { status: 400 })
    }

    const incoming = tokenize(body.question)
    const existing = await getAllQuestions()

    let isDuplicate = false
    let bestScore = 0
    let matchedQuestion: string | null = null

    for (const q of existing) {
      const score = overlapScore(incoming, tokenize(q))
      if (score > bestScore) {
        bestScore = score
        matchedQuestion = q
      }
      if (score > 0.7) {
        isDuplicate = true
        break
      }
    }

    return NextResponse.json({
      isDuplicate,
      score: Math.round(bestScore * 100) / 100,
      matchedQuestion: isDuplicate ? matchedQuestion : null,
    })
  } catch {
    return NextResponse.json({ success: false, error: 'Invalid JSON body' }, { status: 400 })
  }
}
