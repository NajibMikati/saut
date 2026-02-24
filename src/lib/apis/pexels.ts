/**
 * Pexels — high-quality stock photos for poll cards.
 * Free tier: 200 requests/hour.
 * Docs: https://www.pexels.com/api/documentation/
 */

const PEXELS_BASE = 'https://api.pexels.com/v1'

interface PexelsPhoto {
  id: number
  src: {
    original: string
    large2x: string
    large: string
    medium: string
  }
  alt: string | null
  photographer: string
}

interface PexelsSearchResponse {
  photos: PexelsPhoto[]
  total_results: number
}

function extractKeywords(topic: string): string {
  const stopwords = new Set([
    'should', 'the', 'be', 'is', 'are', 'a', 'an', 'of', 'in', 'to',
    'and', 'or', 'for', 'on', 'at', 'by', 'more', 'we', 'it', 'do',
    'does', 'has', 'have', 'been', 'will', 'can', 'would', 'could',
    'about', 'over', 'with', 'than', 'its', 'their', 'too', 'very',
    'how', 'what', 'held', 'used', 'prioritize', 'focus', 'embrace',
    'regulate', 'accountable', 'strictly', 'think', 'you',
  ])

  const words = topic
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !stopwords.has(w))

  return words.slice(0, 3).join(' ')
}

/**
 * Search Pexels for a topic-relevant landscape photo.
 * Returns the image URL sized for poll cards.
 */
export async function searchPexelsImage(topic: string): Promise<string | null> {
  const key = process.env.PEXELS_API_KEY
  if (!key) return null

  const query = extractKeywords(topic)
  if (!query) return null

  try {
    const url = `${PEXELS_BASE}/search?query=${encodeURIComponent(query)}&per_page=5&orientation=landscape`
    const res = await fetch(url, {
      headers: { Authorization: key },
      signal: AbortSignal.timeout(8000),
    })

    if (!res.ok) return null

    const data = (await res.json()) as PexelsSearchResponse
    const photos = data.photos ?? []
    if (photos.length === 0) return null

    const pick = photos[Math.floor(Math.random() * Math.min(photos.length, 5))]!
    return `${pick.src.large2x}?auto=compress&w=1200&h=600&fit=crop`
  } catch {
    return null
  }
}
