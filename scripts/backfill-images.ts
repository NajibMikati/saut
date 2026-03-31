import 'dotenv/config'
import { createClient } from '@supabase/supabase-js'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
)

const PEXELS_BASE = 'https://api.pexels.com/v1'
const PEXELS_KEY = process.env.PEXELS_API_KEY!

interface PexelsPhoto {
  id: number
  src: { large2x: string; large: string; medium: string }
}

function extractKeywords(topic: string): string {
  const stopwords = new Set([
    'should', 'the', 'be', 'is', 'are', 'a', 'an', 'of', 'in', 'to',
    'and', 'or', 'for', 'on', 'at', 'by', 'more', 'we', 'it', 'do',
    'does', 'has', 'have', 'been', 'will', 'can', 'would', 'could',
    'about', 'over', 'with', 'than', 'its', 'their', 'too', 'very',
    'how', 'what', 'you', 'far', 'gone', 'being', 'make', 'take',
    'ever', 'need', 'like', 'much', 'many', 'think', 'believe',
  ])

  const words = topic
    .replace(/[''?!.,;:()\[\]""]/g, '')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !stopwords.has(w.toLowerCase()))

  const capitalized = words.filter(
    (w) => w[0] === w[0]?.toUpperCase() && w[0] !== w[0]?.toLowerCase(),
  )
  if (capitalized.length >= 2) return capitalized.slice(0, 3).join(' ')
  return words.slice(0, 3).map((w) => w.toLowerCase()).join(' ')
}

// Deterministic pick based on poll ID so we never get duplicates
function deterministicPick(photos: PexelsPhoto[], pollId: string): PexelsPhoto {
  let hash = 0
  for (let i = 0; i < pollId.length; i++) {
    hash = ((hash << 5) - hash) + pollId.charCodeAt(i)
    hash |= 0
  }
  return photos[Math.abs(hash) % photos.length]!
}

const usedPhotoIds = new Set<number>()

async function searchPexels(query: string, pollId: string): Promise<string | null> {
  try {
    const url = `${PEXELS_BASE}/search?query=${encodeURIComponent(query)}&per_page=15&orientation=landscape`
    const res = await fetch(url, {
      headers: { Authorization: PEXELS_KEY },
      signal: AbortSignal.timeout(10000),
    })
    if (!res.ok) return null

    const data = await res.json()
    const photos = (data.photos ?? []) as PexelsPhoto[]
    if (photos.length === 0) return null

    // Filter out already-used photos to prevent duplicates
    const unused = photos.filter((p) => !usedPhotoIds.has(p.id))
    const pool = unused.length > 0 ? unused : photos

    const pick = deterministicPick(pool, pollId)
    usedPhotoIds.add(pick.id)
    return pick.src.large2x
  } catch {
    return null
  }
}

// Category-level fallback queries for when topic keywords are too specific
const CATEGORY_QUERIES: Record<string, string> = {
  Politics: 'government parliament capitol',
  Sports: 'sports stadium athletes',
  Tech: 'technology digital innovation',
  Culture: 'culture diversity people',
  Economics: 'economy finance trading',
  Climate: 'environment nature green',
  Companies: 'business corporate office',
  Trending: 'news global world',
  Governance: 'government policy meeting',
  Infrastructure: 'infrastructure city building',
  Security: 'security defense military',
  Environment: 'nature environment sustainability',
}

async function main() {
  console.log('Fetching polls...')
  const { data: polls, error } = await supabase
    .from('polls')
    .select('id, topic, category, image_url')
    .order('created_at', { ascending: false })

  if (error || !polls) {
    console.error('Failed to fetch polls:', error)
    return
  }

  console.log(`Found ${polls.length} polls total`)

  // Find polls that need images (no image_url or broken Unsplash hotlinks)
  const needsImage = polls.filter((p) => {
    if (!p.image_url) return true
    if (p.image_url.includes('images.unsplash.com')) return true
    return false
  })

  console.log(`${needsImage.length} polls need new images`)

  let updated = 0
  let failed = 0

  for (const poll of needsImage) {
    const keywords = extractKeywords(poll.topic)
    let imageUrl = await searchPexels(keywords, poll.id)

    // If topic search failed, try category fallback
    if (!imageUrl && poll.category) {
      const catQuery = CATEGORY_QUERIES[poll.category]
      if (catQuery) {
        imageUrl = await searchPexels(catQuery, poll.id)
      }
    }

    if (imageUrl) {
      const { error: updateErr } = await supabase
        .from('polls')
        .update({ image_url: imageUrl })
        .eq('id', poll.id)

      if (updateErr) {
        console.error(`  ✗ ${poll.id}: ${updateErr.message}`)
        failed++
      } else {
        console.log(`  ✓ ${poll.id}: "${poll.topic.slice(0, 50)}..." → image set`)
        updated++
      }
    } else {
      console.log(`  - ${poll.id}: no image found for "${keywords}"`)
      failed++
    }

    // Rate limit: Pexels allows 200 req/hour
    await new Promise((r) => setTimeout(r, 400))
  }

  console.log(`\nDone: ${updated} updated, ${failed} failed`)
}

main().catch(console.error)
