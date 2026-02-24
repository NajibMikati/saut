const STOPWORDS = new Set([
  'the', 'a', 'an', 'is', 'are', 'was', 'will', 'do', 'does',
  'should', 'has', 'have', 'had', 'it', 'its', 'in', 'of', 'to',
  'and', 'or', 'for', 'on', 'at', 'by', 'be', 'been', 'being',
  'this', 'that', 'these', 'those', 'more', 'most', 'too', 'very',
  'can', 'could', 'would', 'may', 'might', 'about', 'over', 'with',
  'from', 'into', 'their', 'they', 'them', 'we', 'our', 'us',
  'not', 'no', 'nor', 'but', 'so', 'if', 'than', 'how', 'what',
  'when', 'where', 'who', 'which', 'why', 'much', 'many',
  'really', 'actually', 'still', 'just', 'even', 'also',
  'local', 'domestic', 'global', 'globally', 'public',
  'companies', 'company', 'government', 'governments',
  'strictly', 'stricter',
])

function stem(word: string): string {
  let w = word
  if (w.endsWith('ies') && w.length > 4) w = w.slice(0, -3) + 'y'
  else if (w.endsWith('es') && w.length > 4) w = w.slice(0, -2)
  else if (w.endsWith('s') && !w.endsWith('ss') && w.length > 3) w = w.slice(0, -1)
  if (w.endsWith('ing') && w.length > 5) w = w.slice(0, -3)
  if (w.endsWith('ed') && w.length > 4) w = w.slice(0, -2)
  if (w.endsWith('ly') && w.length > 4) w = w.slice(0, -2)
  if (w.endsWith('tion') && w.length > 6) w = w.slice(0, -4)
  if (w.endsWith('ment') && w.length > 6) w = w.slice(0, -4)
  return w
}

export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .split(/\s+/)
    .map(stem)
    .filter((w) => w.length > 2 && !STOPWORDS.has(w))
}

function jaccardScore(a: Set<string>, b: Set<string>): number {
  let shared = 0
  for (const word of a) {
    if (b.has(word)) shared++
  }
  const union = new Set([...a, ...b])
  if (union.size === 0) return 0
  return shared / union.size
}

function containsCore(incoming: string[], existing: string[]): boolean {
  if (incoming.length < 2 || existing.length < 2) return false
  const coreIncoming = incoming.slice(0, 5)
  const existSet = new Set(existing)
  const matched = coreIncoming.filter((w) => existSet.has(w)).length
  return matched >= Math.min(2, coreIncoming.length)
}

export interface DedupResult {
  isDuplicate: boolean
  score: number
  matchedQuestion: string | null
}

export function checkDuplicate(question: string, existingQuestions: string[]): DedupResult {
  const incomingTokens = tokenize(question)
  const incomingSet = new Set(incomingTokens)

  let bestScore = 0
  let matchedQuestion: string | null = null

  for (const q of existingQuestions) {
    const existTokens = tokenize(q)
    const existSet = new Set(existTokens)

    const jaccard = jaccardScore(incomingSet, existSet)
    const coreMatch = containsCore(incomingTokens, existTokens) || containsCore(existTokens, incomingTokens)
    const score = coreMatch ? Math.max(jaccard, 0.5) : jaccard

    if (score > bestScore) {
      bestScore = score
      matchedQuestion = q
    }
    if (score >= 0.4) {
      return { isDuplicate: true, score: Math.round(bestScore * 100) / 100, matchedQuestion: q }
    }
  }

  return { isDuplicate: false, score: Math.round(bestScore * 100) / 100, matchedQuestion }
}
