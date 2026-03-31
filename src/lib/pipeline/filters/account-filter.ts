import type { CountryConfig } from '../country-config'

const GLOBAL_MEDIA_HANDLES = new Set([
  'ajenglish', 'ajenews', 'ajplus', 'aljazeera',
  'reuters', 'ap', 'afp', 'apnews',
  'cnn', 'cnnbrk', 'foxnews', 'msnbc', 'nbcnews', 'cbsnews',
  'nytimes', 'washingtonpost', 'guardian', 'guardianworld', 'theeconomist',
  'skynews', 'dw_news', 'euronews', 'france24',
  'bbcworld', 'bbcbreaking', 'bbcnews',
  'cnbc', 'bloomberg', 'thehill', 'politico', 'axios',
  'abcnews', 'nprnews', 'pbs', 'sbs', 'rt_com',
  'independent', 'telegraph', 'financialtimes',
  'theatlantic', 'newyorker', 'time', 'newsweek', 'usatoday',
  'latimes', 'chicagotribune', 'nypost', 'dailymail',
  'hindustantimes', 'timesofindia', 'ndtv', 'indiatoday',
  'arabnews', 'alarabiya', 'alarabyah', 'alarabiya_eng', 'alarabiyaenglish',
  'alarabiyabrk', 'almanar', 'almanarnews',
  'autonewsadmin', 'autonewspaperadmin', 'automoderator', 'newsbot',
  'grok', 'chatgpt', 'copilot', 'perplexity_ai', 'claudeai', 'openai',
  'xai', 'aibreakfast', 'deepmind',
  'fdd', 'brookings', 'cfr_org', 'carnegie_endow', 'chathamhouse',
  'wilsoncenter', 'rand', 'heritage', 'cato_institute',
  'amnesty', 'hrw', 'icrc', 'un', 'undp', 'unicef', 'unhcr',
  'who', 'worldbank', 'imfnews', 'nato',
  'sentdefender', 'intelcrab', 'liveuamap',
  'cryptonews', 'coindesk', 'coingecko', 'binance', 'cointelegraph', 'cryptoslate',
  'the_newarab', 'thenewarab', 'middleeasteye', 'middleeastmonitor',
  'jerusalempost', 'timesofisrael', 'i24news_en',
  'skynewsarabia', 'albawaba',
])

let _activeMediaHandles: Set<string> = GLOBAL_MEDIA_HANDLES
let _activePoliticianHandles: Set<string> = new Set()
let _activeOfficialPatterns: string[] = ['minister', 'president', 'governor', 'senator', 'ambassador', 'نائب', 'وزير', 'رئيس', 'سفير']

export function setCountryFilter(cfg: CountryConfig): void {
  _activeMediaHandles = new Set([...GLOBAL_MEDIA_HANDLES, ...cfg.mediaHandles.map(h => h.toLowerCase())])
  _activePoliticianHandles = new Set(cfg.politicianHandles.map(h => h.toLowerCase()))
  _activeOfficialPatterns = [...new Set([
    'minister', 'president', 'governor', 'senator', 'ambassador',
    ...cfg.officialTitlePatterns,
  ])]
}

const HANDLE_SUFFIX_REJECT = [
  'news', 'media', 'tv', 'fm', 'radio', 'press', 'wire',
  'monitor', 'alert', 'watch', 'bulletin', 'digest',
  'bot', 'feed', 'auto', 'tracker', 'update', 'repost',
  'official', 'broadcast', 'military', 'defense',
  'osint', 'intel', 'brief', 'report', 'wire',
  'coinews', 'crypto', 'nft',
]

const NAME_REJECT_PATTERNS = [
  'news', 'media', 'press', 'broadcast', 'wire service',
  'monitor', 'alert', 'tracker', 'aggregator',
  'military', 'defense', 'official',
  'breaking', 'bulletin',
  'osint', 'intelligence',
  'research', 'institute', 'foundation', 'council',
  'grok', 'chatgpt', 'ai bot', 'crypto',
]

export function isMediaOrBot(handle: string, name: string): boolean {
  const h = (handle || '').toLowerCase().replace(/^[@u\/]+/, '').replace(/[^a-z0-9_]/g, '')
  const n = (name || '').toLowerCase()

  if (_activeMediaHandles.has(h)) return true
  if (_activePoliticianHandles.has(h)) return true

  for (const suffix of HANDLE_SUFFIX_REJECT) {
    if (h.endsWith(suffix) && h.length > suffix.length) return true
  }

  if (/^auto(news|newspaper|mod)/i.test(h)) return true
  if (/^(grok|chatgpt|openai|xai)/i.test(h)) return true

  for (const pattern of NAME_REJECT_PATTERNS) {
    if (n.includes(pattern)) return true
  }

  if (/\b(CNN|BBC|NBC|CBS|ABC|FOX|AFP|AP|PBS|NPR|OSINT)\b/.test(name || '')) return true

  for (const p of _activeOfficialPatterns) {
    if (n.includes(p.toLowerCase())) return true
  }

  return false
}

export function isOpinionContent(text: string): boolean {
  const lower = text.toLowerCase()

  const linkCount = (text.match(/https?:\/\//g) || []).length
  const textWithoutLinks = text.replace(/https?:\/\/\S+/g, '').trim()
  if (linkCount > 0 && textWithoutLinks.length < 60) return false
  if (linkCount >= 3) return false

  if (lower.startsWith('rt @') || lower.startsWith('rt:')) return false

  // Politician quote pattern: "PersonName: statement" (Arabic or English)
  if (/^[\u0600-\u06FF\w]{3,}:\s/.test(textWithoutLinks) && textWithoutLinks.includes('@')) return false

  const reportingStarts = [
    'breaking:', 'just in:', 'developing:', 'update:',
    'press release', 'press conference',
    'thread:', '🧵', 'a thread',
    'report:', 'latest:', 'watch:', 'live:',
    '#breaking', '#justin', '#developing',
  ]
  if (reportingStarts.some(p => lower.startsWith(p))) return false

  const newsPatterns = [
    /via @?\w*(news|press|media|wire|times|post|herald|tribune)/i,
    /\b(source|sources|officials?)\s+(say|said|told|confirm|report)/i,
    /\b(according to|as reported by|per|citing)\s+\w/i,
  ]
  if (newsPatterns.some(rx => rx.test(text))) return false

  if (/^\[[\w\s]+\]\s*-\s*.+/.test(text)) return false
  if (/\|\s*\w[\w\s]*(times|post|news|herald|tribune|journal|reuters|bbc|cnn|ap)\s*$/i.test(text)) return false

  // Reject hashtag-heavy spam (4+ hashtags)
  const hashtagCount = (text.match(/#[\w\u0600-\u06FF]+/g) || []).length
  if (hashtagCount >= 4) return false

  // Reject @mention-heavy (starts with 3+ mentions)
  if (/^(@\w+\s+){3,}/.test(text.trim())) return false

  // Reject factual/encyclopedic responses (AI bot pattern)
  if (/^(The State of|According to|As of \d{4}|It (is|was) (a|the)|The \w+ is (a|the)|Here('s| is) (a|the))/i.test(textWithoutLinks)) return false

  const opinionSignals = [
    'i think', 'i believe', 'i feel', 'in my opinion', 'imo',
    'my take', 'my view', 'personally', 'i disagree', 'i agree',
    "i don't", "i can't", "i'm ", 'i am ', 'i was ', 'i have ',
    'my family', 'my daughter', 'my son', 'my country', 'my city',
    'we need', 'we should', "we can't", 'we deserve',
    'honestly', 'seriously', 'literally', 'absolutely',
    'ridiculous', 'unacceptable', 'disgusting', 'amazing',
    'insane', 'crazy', 'scary', 'terrifying', 'heartbreaking',
    'fuck', 'shit', 'hell', 'damn', 'wtf', 'smh',
    'lol', 'lmao',
    'why is', 'why are', 'why does', "why don't",
    'how is this', 'how can', 'how do they',
    'what about', 'what if',
    'does anyone', 'am i the only',
    'should', "shouldn't", 'must', 'need to', 'have to',
    'support', 'oppose', 'against',
    'better', 'worse', 'instead', 'rather',
    'living in', 'grew up', 'moved to', 'left because',
    'every day', 'every month', 'paying', "can't afford",
    'wallah', 'yalla', 'khalas', 'bas', 'ya3ni',
    'haram', 'inshallah', 'mashallah',
    '?',
  ]

  if (opinionSignals.some(m => lower.includes(m))) return true

  if (textWithoutLinks.length > 150) return true

  return false
}

export function filterVoices<T extends { authorHandle?: string; authorName?: string; content?: string; text?: string }>(
  items: T[],
): T[] {
  return items.filter(item => {
    const handle = item.authorHandle ?? ''
    const name = item.authorName ?? ''
    const content = item.content ?? item.text ?? ''
    if (isMediaOrBot(handle, name)) return false
    if (!isOpinionContent(content)) return false
    return true
  })
}
