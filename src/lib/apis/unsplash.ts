/**
 * Unsplash — topic-specific images for poll cards.
 * Uses the Unsplash API to search for relevant photos.
 * Falls back to Unsplash Source URL if no API key.
 *
 * Rate limit: 50 req/hour (demo), 5000 req/hour (production).
 * Docs: https://unsplash.com/documentation#search-photos
 */

const UNSPLASH_BASE = 'https://api.unsplash.com'

interface UnsplashPhoto {
  urls: {
    raw: string
    full: string
    regular: string
    small: string
  }
  alt_description: string | null
  user: {
    name: string
    links: { html: string }
  }
}

const IMG_STOPWORDS = new Set([
  'should', 'the', 'be', 'is', 'are', 'a', 'an', 'of', 'in', 'to',
  'and', 'or', 'for', 'on', 'at', 'by', 'more', 'we', 'it', 'do',
  'does', 'has', 'have', 'been', 'will', 'can', 'would', 'could',
  'about', 'over', 'with', 'than', 'its', 'their', 'too', 'very',
  'how', 'what', 'held', 'used', 'prioritize', 'focus', 'embrace',
  'regulate', 'accountable', 'strictly', 'think', 'you', 'far',
  'gone', 'too', 'yet', 'also', 'just', 'really', 'move', 'going',
  'way', 'become', 'get', 'got', 'being', 'make', 'made', 'take',
  'ever', 'enough', 'need', 'like', 'much', 'many', 'new', 'now',
  'say', 'said', 'may', 'might', 'still', 'actually', 'already',
  'officially', 'renamed', 'prioritized', 'weakened', 'damaged',
  'misjudged', 'banned', 'receive', 'funding',
])

function extractKeywords(topic: string): string {
  const words = topic
    .replace(/['']/g, '')
    .replace(/[^a-zA-Z0-9\s]/g, '')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !IMG_STOPWORDS.has(w.toLowerCase()))

  const capitalized = words.filter((w) => w[0] === w[0]?.toUpperCase() && w[0] !== w[0]?.toLowerCase())
  if (capitalized.length >= 2) return capitalized.slice(0, 3).join(' ')

  return words.slice(0, 3).map((w) => w.toLowerCase()).join(' ')
}

/**
 * Search Unsplash for a topic-relevant photo.
 * Returns the image URL sized for poll cards (1200x600).
 */
export async function searchUnsplashImage(topic: string): Promise<string | null> {
  const key = process.env.UNSPLASH_ACCESS_KEY
  if (!key) {
    return getUnsplashSourceUrl(topic)
  }

  const query = extractKeywords(topic)
  if (!query) return null

  try {
    const url = `${UNSPLASH_BASE}/search/photos?query=${encodeURIComponent(query)}&per_page=3&orientation=landscape&content_filter=high`
    const res = await fetch(url, {
      headers: { Authorization: `Client-ID ${key}` },
      signal: AbortSignal.timeout(8000),
    })

    if (!res.ok) {
      return getUnsplashSourceUrl(topic)
    }

    const data = await res.json() as { results?: UnsplashPhoto[] }
    const photos = data.results ?? []

    if (photos.length === 0) return getUnsplashSourceUrl(topic)

    const pick = photos[Math.floor(Math.random() * Math.min(photos.length, 3))]!
    return `${pick.urls.raw}&w=1200&h=600&fit=crop&q=80`
  } catch {
    return getUnsplashSourceUrl(topic)
  }
}

/**
 * Fallback: use Unsplash Source (no API key needed, less control).
 */
function getUnsplashSourceUrl(topic: string): string {
  const query = extractKeywords(topic)
  return `https://images.unsplash.com/photo-random?w=1200&h=600&fit=crop&q=80&sig=${encodeURIComponent(query)}`
}
