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

export async function GET(req: NextRequest): Promise<NextResponse> {
  const secret = req.headers.get('authorization')?.replace('Bearer ', '')
  const validSecrets = [process.env.PIPELINE_SECRET, process.env.CRON_SECRET].filter(Boolean)
  if (!secret || !validSecrets.includes(secret)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const testCases = [
    "Is Trump's border crackdown too extreme?",
    "Should we ban all social media for kids?",
    "Is AI replacing jobs too fast?",
  ]

  const existing = await getAllQuestions()

  const results = testCases.map((question) => {
    const incoming = tokenize(question)
    let bestScore = 0
    let matchedQuestion: string | null = null

    for (const q of existing) {
      const score = overlapScore(incoming, tokenize(q))
      if (score > bestScore) {
        bestScore = score
        matchedQuestion = q
      }
    }

    return {
      question,
      isDuplicate: bestScore > 0.7,
      score: Math.round(bestScore * 100) / 100,
      closestMatch: matchedQuestion,
    }
  })

  return NextResponse.json({
    existingPolls: existing.length,
    results,
  })
}
