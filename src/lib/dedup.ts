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

/**
 * Extract named entities: proper nouns + acronyms from original (case-preserved) text.
 * These are the semantic anchors — if two questions share 2+ entities, they're likely about the same topic.
 */
function extractEntities(text: string): string[] {
  const words = text.replace(/["""''?!.,:;()\[\]]/g, '').split(/\s+/)
  const entities: string[] = []

  for (let i = 0; i < words.length; i++) {
    const w = words[i]!
    if (i === 0) continue // skip first word (always capitalized)
    if (/^[A-Z]{2,}$/.test(w)) entities.push(w.toLowerCase()) // acronym: EU, AI, US, SEDC
    else if (/^[A-Z]/.test(w) && w.length > 2) entities.push(w.toLowerCase()) // proper noun: Trump, Iran
  }

  return [...new Set(entities)]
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
  const coreIncoming = incoming.slice(0, 6)
  const existSet = new Set(existing)
  const matched = coreIncoming.filter((w) => existSet.has(w)).length
  return matched >= 2
}

function entityOverlap(a: string[], b: string[]): number {
  if (a.length === 0 || b.length === 0) return 0
  const bSet = new Set(b)
  let matches = 0
  for (const e of a) {
    if (bSet.has(e)) matches++
    else {
      // Partial match: "sedc" ↔ "commission", check if entity is substring of any other entity
      for (const be of b) {
        if (be.includes(e) || e.includes(be)) { matches += 0.5; break }
      }
    }
  }
  return matches
}

export interface DedupResult {
  isDuplicate: boolean
  score: number
  matchedQuestion: string | null
}

export function checkDuplicate(question: string, existingQuestions: string[]): DedupResult {
  const incomingTokens = tokenize(question)
  const incomingSet = new Set(incomingTokens)
  const incomingEntities = extractEntities(question)

  let bestScore = 0
  let matchedQuestion: string | null = null

  for (const q of existingQuestions) {
    const existTokens = tokenize(q)
    const existSet = new Set(existTokens)
    const existEntities = extractEntities(q)

    const jaccard = jaccardScore(incomingSet, existSet)
    const coreMatch = containsCore(incomingTokens, existTokens) || containsCore(existTokens, incomingTokens)

    const entOverlap = entityOverlap(incomingEntities, existEntities)

    // Shared content words (non-entity tokens that overlap)
    let sharedTokens = 0
    for (const t of incomingSet) { if (existSet.has(t)) sharedTokens++ }

    // If they share a named entity + 2 content words, it's the same topic
    // e.g. "Ambani assets attached" vs "Ambani business dealings" both share "ambani" + content
    const entityBoost = entOverlap >= 2 ? 0.5
      : (entOverlap >= 1 && sharedTokens >= 2) ? 0.4
      : entOverlap >= 1 ? 0.2
      : 0

    let score = jaccard + entityBoost
    if (coreMatch) score = Math.max(score, 0.5)
    score = Math.min(score, 1)

    if (score > bestScore) {
      bestScore = score
      matchedQuestion = q
    }
    if (score >= 0.28) {
      return { isDuplicate: true, score: Math.round(bestScore * 100) / 100, matchedQuestion: q }
    }
  }

  return { isDuplicate: false, score: Math.round(bestScore * 100) / 100, matchedQuestion }
}
