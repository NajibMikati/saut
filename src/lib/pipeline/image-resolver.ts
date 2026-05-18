/**
 * Poll image resolver — legal sources only.
 *
 * Cascade (stops at first success):
 *   1. Wikipedia / Wikimedia Commons (CC-licensed, no key)
 *   2. Unsplash (free commercial, attribution required, key optional)
 *   3. Category placeholder SVG bundled in public/poll-placeholders/
 *
 * Absolute prohibition: never scrape, hotlink, or extract images from
 * any competitor prediction-market platform. The cascade here only
 * touches public APIs whose licensing permits redistribution.
 */

const CATEGORY_PLACEHOLDERS: Record<string, string> = {
  politics:    '/poll-placeholders/politics.svg',
  economics:   '/poll-placeholders/economics.svg',
  geopolitics: '/poll-placeholders/geopolitics.svg',
  culture:     '/poll-placeholders/culture.svg',
  sports:      '/poll-placeholders/sports.svg',
  tech:        '/poll-placeholders/tech.svg',
  climate:     '/poll-placeholders/climate.svg',
  companies:   '/poll-placeholders/companies.svg',
  trending:    '/poll-placeholders/default.svg',
  default:     '/poll-placeholders/default.svg',
}

const COMMON_QUESTION_WORDS = new Set([
  'should', 'will', 'is', 'are', 'does', 'do', 'can', 'has', 'have', 'was',
  'were', 'would', 'could', 'might', 'may', 'the', 'and', 'or', 'but',
  'with', 'for', 'from', 'into', 'onto', 'about', 'over', 'under', 'after',
  'before', 'between', 'against', 'win', 'lose', 'open', 'close', 'rise',
  'fall', 'fund', 'cut', 'raise',
])

/**
 * Extract capitalized multi-word proper-noun phrases from a poll topic.
 * Heuristic, intentionally conservative: only takes runs of consecutive
 * capitalized tokens that aren't at the start of the sentence and aren't
 * common interrogative/auxiliary words.
 */
function extractProperNounCandidates(topic: string): string[] {
  // Drop punctuation noise then split.
  const tokens = topic
    .replace(/["“”'’?!.,:;()\[\]|–—]/g, '')
    .split(/\s+/)
    .filter(Boolean)

  const candidates: string[] = []
  let current: string[] = []

  const flush = () => {
    if (current.length > 0) {
      candidates.push(current.join(' '))
      current = []
    }
  }

  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i]!
    const lower = tok.toLowerCase()
    const isCap = /^[A-Z]/.test(tok) || /^[A-Z]{2,}$/.test(tok)
    // Skip the first capitalized word (often "Will", "Should", etc.).
    const isQuestionStart = i === 0 && COMMON_QUESTION_WORDS.has(lower)
    if (isCap && !isQuestionStart && !COMMON_QUESTION_WORDS.has(lower) && tok.length > 1) {
      current.push(tok)
    } else {
      flush()
    }
  }
  flush()

  // Sort longest first, dedupe.
  const seen = new Set<string>()
  return candidates
    .filter((c) => c.length > 1)
    .sort((a, b) => b.length - a.length)
    .filter((c) => {
      const key = c.toLowerCase()
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })
}

interface WikiSummary {
  title?: string
  type?: string
  thumbnail?: { source?: string; width?: number; height?: number }
  originalimage?: { source?: string; width?: number; height?: number }
}

async function fetchWikipediaImage(candidate: string): Promise<string | null> {
  try {
    const res = await fetch(
      `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(candidate)}`,
      {
        headers: { 'User-Agent': 'Saut/1.0 (najib@saut.app)' },
        signal: AbortSignal.timeout(8000),
      },
    )
    if (!res.ok) return null
    const data = (await res.json()) as WikiSummary
    // Disambiguation pages don't have a real image — skip.
    if (data.type === 'disambiguation') return null
    return data.originalimage?.source ?? data.thumbnail?.source ?? null
  } catch {
    return null
  }
}

async function fetchUnsplashImage(query: string): Promise<string | null> {
  const key = process.env.UNSPLASH_ACCESS_KEY
  if (!key) return null
  try {
    const res = await fetch(
      `https://api.unsplash.com/search/photos?query=${encodeURIComponent(query)}&per_page=1&orientation=landscape`,
      {
        headers: { Authorization: `Client-ID ${key}` },
        signal: AbortSignal.timeout(8000),
      },
    )
    if (!res.ok) return null
    const data = (await res.json()) as { results?: { urls?: { regular?: string } }[] }
    return data.results?.[0]?.urls?.regular ?? null
  } catch {
    return null
  }
}

function placeholderForCategory(category: string | null | undefined): string {
  const key = (category ?? '').toString().trim().toLowerCase()
  return CATEGORY_PLACEHOLDERS[key] ?? CATEGORY_PLACEHOLDERS.default!
}

export async function resolvePollImage(
  poll: { id: string; topic: string; category: string | null },
): Promise<string | null> {
  // STEP 1 — Wikipedia. Try each proper-noun candidate, longest first.
  const candidates = extractProperNounCandidates(poll.topic)
  for (const cand of candidates) {
    const img = await fetchWikipediaImage(cand)
    if (img) return img
  }

  // STEP 2 — Unsplash. Only runs if UNSPLASH_ACCESS_KEY is set.
  const unsplashUrl = await fetchUnsplashImage(poll.topic)
  if (unsplashUrl) return unsplashUrl

  // STEP 3 — Category placeholder. Always returns something.
  return placeholderForCategory(poll.category)
}

export const _internals = {
  extractProperNounCandidates,
  placeholderForCategory,
  CATEGORY_PLACEHOLDERS,
}
