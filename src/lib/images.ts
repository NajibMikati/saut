const CATEGORY_GRADIENTS: Record<string, string> = {
  Politics: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%)',
  Sports: 'linear-gradient(135deg, #0d4228 0%, #145a32 50%, #1e8449 100%)',
  Tech: 'linear-gradient(135deg, #1b1464 0%, #2d1b69 50%, #6c3483 100%)',
  Culture: 'linear-gradient(135deg, #4a1942 0%, #6b2d5b 50%, #8e3b6e 100%)',
  Economics: 'linear-gradient(135deg, #1c2833 0%, #2c3e50 50%, #34495e 100%)',
  Climate: 'linear-gradient(135deg, #0e4d44 0%, #117a65 50%, #148f77 100%)',
  Companies: 'linear-gradient(135deg, #1a1a2e 0%, #2d3436 50%, #636e72 100%)',
  Trending: 'linear-gradient(135deg, #2d1b69 0%, #c0392b 50%, #e74c3c 100%)',
  Governance: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%)',
  Infrastructure: 'linear-gradient(135deg, #1c2833 0%, #283747 50%, #34495e 100%)',
  Security: 'linear-gradient(135deg, #17202a 0%, #1c2833 50%, #273746 100%)',
  Environment: 'linear-gradient(135deg, #0e4d44 0%, #117a65 50%, #1a9f85 100%)',
}

const DEFAULT_GRADIENT = 'linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%)'

function seededGradient(id: string, category?: string): string {
  if (category && CATEGORY_GRADIENTS[category]) {
    return CATEGORY_GRADIENTS[category]!
  }

  // Deterministic hue based on poll ID
  let hash = 0
  for (let i = 0; i < id.length; i++) {
    hash = ((hash << 5) - hash) + id.charCodeAt(i)
    hash |= 0
  }
  const hue = Math.abs(hash) % 360
  return `linear-gradient(135deg, hsl(${hue}, 40%, 12%) 0%, hsl(${hue + 20}, 35%, 18%) 50%, hsl(${hue + 40}, 30%, 24%) 100%)`
}

export function getPollGradient(pollId: string, category?: string): string {
  return seededGradient(pollId, category)
}

export function getPollImage(pollId: string, category?: string, imageUrl?: string): string | null {
  if (imageUrl && imageUrl.startsWith('http')) return imageUrl
  return null
}

export function getPollThumbnail(pollId: string, category?: string, imageUrl?: string): string | null {
  if (imageUrl && imageUrl.startsWith('http')) return imageUrl
  return null
}
