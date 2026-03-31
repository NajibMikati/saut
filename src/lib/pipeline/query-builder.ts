import { getCountryConfig, getSubreddits, type CountryConfig } from './country-config'

const STOPWORDS = new Set([
  'should', 'does', 'have', 'been', 'from', 'with', 'that', 'this', 'your', 'their',
  'what', 'when', 'where', 'which', 'there', 'about', 'would', 'could', 'other',
  'into', 'than', 'them', 'made', 'real', 'think', 'believe', 'trust', 'support',
  'agree', 'opinion', 'the', 'and', 'for', 'are', 'but', 'not', 'can', 'has',
  'was', 'will', 'how', 'its', 'being', 'more', 'they', 'also', 'good', 'bad',
  'new', 'still', 'actually', 'really', 'very', 'operating', 'independently',
  'implement', 'accept', 'national', 'sector', 'public', 'government', 'financial',
  'here', 'stay', 'truly', 'over', 'ever', 'best', 'causing', 'worth', 'cost',
  'helping', 'hurting', 'meet', 'major', 'full', 'come', 'back',
])

export interface SearchQueries {
  reddit: { subreddits: string[]; queries: string[] }
  twitter: string[]
  news: string[]
  allKeywords: string[]
  countryConfig: CountryConfig
}

export function buildSearchQueries(
  polls: { topic: string; category: string | null; region?: string | null }[],
  monitors: { keywords: string[] | null }[],
  workspace: { country: string; secondary_regions: string[] | null },
): SearchQueries {
  const country = workspace.country ?? ''
  const countryLower = country.toLowerCase()
  const cfg = getCountryConfig(country)
  const regionLower = cfg.region.toLowerCase()

  const localPolls = polls.filter(p => {
    const r = (p.region ?? '').toLowerCase()
    return r === countryLower || r === regionLower
  })
  const globalPolls = polls.filter(p => {
    const r = (p.region ?? '').toLowerCase()
    return r !== countryLower && r !== regionLower
  })

  const extractPhrases = (pollList: typeof polls): string[] => {
    const phrases: string[] = []
    for (const p of pollList) {
      const words = p.topic
        .replace(/[?.,!'"()—]/g, '')
        .split(/\s+/)
        .filter(w => w.length > 2 && !STOPWORDS.has(w.toLowerCase()) && w.toLowerCase() !== countryLower)

      if (words.length >= 2) {
        phrases.push(words.slice(0, 3).join(' '))
      }
      for (const w of words) {
        if (w.length > 4 && !STOPWORDS.has(w.toLowerCase())) {
          phrases.push(w)
        }
      }
    }
    return [...new Set(phrases)]
  }

  const localPhrases = extractPhrases(localPolls)
  const globalPhrases = extractPhrases(globalPolls)
  const monitorKw = monitors.flatMap(m => m.keywords ?? [])
  const allKeywords = [...new Set([...localPhrases, ...globalPhrases, ...monitorKw])]

  const subreddits = getSubreddits(country)

  const queries: string[] = []

  for (const phrase of localPhrases.filter(p => p.split(' ').length >= 2).slice(0, 4)) {
    const q = phrase.toLowerCase().includes(countryLower)
      ? phrase
      : `${phrase} ${countryLower}`
    queries.push(q)
  }

  for (const phrase of globalPhrases.filter(p => p.split(' ').length >= 2).slice(0, 10)) {
    queries.push(phrase)
  }

  for (const kw of monitorKw.slice(0, 4)) {
    if (!queries.some(q => q.toLowerCase().includes(kw.toLowerCase()))) {
      queries.push(kw)
    }
  }

  const unique = [...new Set(queries)].slice(0, 18)

  return {
    reddit: { subreddits: [...new Set(subreddits)], queries: unique.slice(0, 12) },
    twitter: unique.slice(0, 10),
    news: unique.slice(0, 10),
    allKeywords,
    countryConfig: cfg,
  }
}
