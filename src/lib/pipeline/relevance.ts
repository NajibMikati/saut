import type { ScrapedPost, Classification } from './types'

const STOPWORDS = new Set([
  'should', 'does', 'have', 'been', 'from', 'with', 'that', 'this', 'your', 'their',
  'what', 'when', 'where', 'which', 'there', 'about', 'would', 'could', 'other',
  'into', 'than', 'them', 'the', 'and', 'for', 'are', 'but', 'not', 'can', 'has',
  'was', 'will', 'how', 'its', 'being', 'more', 'they', 'also', 'good', 'bad',
  'new', 'still', 'actually', 'really', 'very',
])

const TOPIC_EXPANSIONS: Record<string, string[]> = {
  electricity: ['edl', 'kahraba', 'generator', 'power', 'amps', 'outage', 'solar', 'energy', 'watts', 'bills'],
  telecom: ['ogero', 'internet', 'fiber', 'mic1', 'mic2', 'alfa', 'touch', 'broadband', 'mobile', '5g', 'sofrecom'],
  corruption: ['wasta', 'bribe', 'steal', 'embezzle', 'nepotism', 'cronyism', 'theft', 'fraud', 'accountability'],
  trust: ['trust', 'faith', 'confidence', 'believe', 'reliable', 'corrupt', 'broken', 'failed', 'institution'],
  judiciary: ['judge', 'court', 'trial', 'prosecution', 'bitar', 'investigation', 'immunity', 'law', 'justice'],
  biometric: ['id', 'identity', 'card', 'data', 'privacy', 'digital', 'system', 'nufous'],
  imf: ['imf', 'reform', 'loan', 'conditions', 'austerity', 'deposit', 'bank', 'lira', 'dollar', 'bdl'],
  decentralize: ['municipal', 'baladiye', 'local', 'centralize', 'regions', 'pothole', 'infrastructure'],
  reform: ['reform', 'change', 'progress', 'plan', 'promise', 'implement'],
  land: ['cadastral', 'registry', 'property', 'land', 'real estate'],
  privatize: ['privatize', 'privatization', 'private sector'],
}

const COUNTRY_WORDS: Record<string, string[]> = {
  Lebanon: ['lebanon', 'lebanese', 'beirut', 'liban'],
  Nigeria: ['nigeria', 'nigerian', 'naija', 'lagos', 'abuja'],
  Egypt: ['egypt', 'egyptian', 'cairo'],
  India: ['india', 'indian', 'delhi', 'mumbai'],
  UK: ['uk', 'britain', 'british', 'england', 'london'],
  USA: ['usa', 'america', 'american', 'washington'],
}

export function preFilterRelevance(
  posts: ScrapedPost[],
  polls: { topic: string; keywords?: string[] }[],
  monitorKeywords: string[],
  country?: string,
): ScrapedPost[] {
  const keywordSet = new Set<string>()

  for (const poll of polls) {
    poll.topic
      .toLowerCase()
      .replace(/[?.,!'"()]/g, '')
      .split(/\s+/)
      .filter((w) => w.length > 3 && !STOPWORDS.has(w))
      .forEach((w) => keywordSet.add(w))
    for (const k of poll.keywords ?? []) keywordSet.add(k.toLowerCase())
  }
  for (const k of monitorKeywords) keywordSet.add(k.toLowerCase())

  const expandedSet = new Set<string>()
  for (const kw of keywordSet) {
    expandedSet.add(kw)
    for (const [topic, expansions] of Object.entries(TOPIC_EXPANSIONS)) {
      if (kw.includes(topic) || topic.includes(kw)) {
        for (const e of expansions) expandedSet.add(e)
      }
    }
  }

  const countryWords = country ? (COUNTRY_WORDS[country] ?? []) : []

  return posts.filter((post) => {
    const text = post.content.toLowerCase()

    if (countryWords.some((w) => text.includes(w))) return true

    for (const keyword of expandedSet) {
      if (keyword.length >= 5 && text.includes(keyword)) return true
    }

    let matchCount = 0
    for (const keyword of expandedSet) {
      if (text.includes(keyword)) matchCount++
      if (matchCount >= 2) return true
    }

    return false
  })
}

// Relaxed for voice-density push. Phase 1 goal is 200 voices/poll;
// Claude's globally-neutral classifier returns lower confidence on
// ambiguous matches by design, so we accept slightly fuzzier matches
// in exchange for density. Once dense, tighten back to 0.25/0.15 in
// Phase 3 for precision.
export function postFilterConfidence(
  classifications: Map<string, Classification>,
  posts: ScrapedPost[],
): Map<string, Classification> {
  const postMap = new Map(posts.map((p) => [p.externalId, p]))
  const filtered = new Map<string, Classification>()

  for (const [id, cls] of classifications) {
    if (cls.confidence >= 0.20) {
      filtered.set(id, cls)
    } else if (cls.confidence >= 0.12) {
      const post = postMap.get(id)
      if (post && post.engagement > 2) filtered.set(id, cls)
    }
  }
  return filtered
}
