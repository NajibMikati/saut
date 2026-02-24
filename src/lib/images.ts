const POLL_IMAGES: Record<string, string> = {
  'poll-001': 'https://images.unsplash.com/photo-1501466044931-62695aada8e9?w=1200&h=600&fit=crop&q=80',
  'poll-002': 'https://images.unsplash.com/photo-1614107151491-6876eecbff89?w=1200&h=600&fit=crop&q=80',
  'poll-003': 'https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?w=1200&h=600&fit=crop&q=80',
  'poll-004': 'https://images.unsplash.com/photo-1677442136019-21780ecad995?w=1200&h=600&fit=crop&q=80',
  'poll-005': 'https://images.unsplash.com/photo-1611162617474-5b21e879e113?w=1200&h=600&fit=crop&q=80',
  'poll-006': 'https://images.unsplash.com/photo-1546519638-68e109498ffc?w=1200&h=600&fit=crop&q=80',
  'poll-007': 'https://images.unsplash.com/photo-1529156069898-49953e39b3ac?w=1200&h=600&fit=crop&q=80',
  'poll-008': 'https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?w=1200&h=600&fit=crop&q=80',
}

const CATEGORY_IMAGES: Record<string, string[]> = {
  Politics: [
    'https://images.unsplash.com/photo-1529107386315-e1a2ed48a620?w=1200&h=600&fit=crop&q=80',
    'https://images.unsplash.com/photo-1555848962-6e79363ec58f?w=1200&h=600&fit=crop&q=80',
    'https://images.unsplash.com/photo-1541872703-74c5e44368f9?w=1200&h=600&fit=crop&q=80',
  ],
  Sports: [
    'https://images.unsplash.com/photo-1461896836934-bd45ba8c10c7?w=1200&h=600&fit=crop&q=80',
    'https://images.unsplash.com/photo-1579952363873-27f3bade9f55?w=1200&h=600&fit=crop&q=80',
    'https://images.unsplash.com/photo-1471295253337-3ceaaedca402?w=1200&h=600&fit=crop&q=80',
  ],
  Tech: [
    'https://images.unsplash.com/photo-1518770660439-4636190af475?w=1200&h=600&fit=crop&q=80',
    'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?w=1200&h=600&fit=crop&q=80',
    'https://images.unsplash.com/photo-1488590528505-98d2b5aba04b?w=1200&h=600&fit=crop&q=80',
  ],
  Culture: [
    'https://images.unsplash.com/photo-1533174072545-7a4b6ad7a6c3?w=1200&h=600&fit=crop&q=80',
    'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=1200&h=600&fit=crop&q=80',
    'https://images.unsplash.com/photo-1459749411175-04bf5292ceea?w=1200&h=600&fit=crop&q=80',
  ],
  Economics: [
    'https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?w=1200&h=600&fit=crop&q=80',
    'https://images.unsplash.com/photo-1526304640581-d334cdbbf45e?w=1200&h=600&fit=crop&q=80',
    'https://images.unsplash.com/photo-1590283603385-17ffb3a7f29f?w=1200&h=600&fit=crop&q=80',
  ],
  Climate: [
    'https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?w=1200&h=600&fit=crop&q=80',
    'https://images.unsplash.com/photo-1473448912268-2022ce9509d8?w=1200&h=600&fit=crop&q=80',
    'https://images.unsplash.com/photo-1446776811953-b23d57bd21aa?w=1200&h=600&fit=crop&q=80',
  ],
  Companies: [
    'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=1200&h=600&fit=crop&q=80',
    'https://images.unsplash.com/photo-1560179707-f14e90ef3623?w=1200&h=600&fit=crop&q=80',
  ],
  Trending: [
    'https://images.unsplash.com/photo-1504711434969-e33886168d5c?w=1200&h=600&fit=crop&q=80',
    'https://images.unsplash.com/photo-1557804506-669a67965ba0?w=1200&h=600&fit=crop&q=80',
  ],
}

const FALLBACK = 'https://images.unsplash.com/photo-1504711434969-e33886168d5c?w=1200&h=600&fit=crop&q=80'

function hashString(str: string): number {
  let hash = 0
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) - hash) + str.charCodeAt(i)
    hash |= 0
  }
  return Math.abs(hash)
}

export function getPollImage(pollId: string, category?: string, imageUrl?: string, topic?: string): string {
  if (imageUrl) return imageUrl

  if (POLL_IMAGES[pollId]) return POLL_IMAGES[pollId]!

  if (category && CATEGORY_IMAGES[category]) {
    const images = CATEGORY_IMAGES[category]!
    return images[hashString(pollId) % images.length]!
  }

  return FALLBACK
}

export function getPollThumbnail(pollId: string, category?: string, imageUrl?: string, topic?: string): string {
  if (imageUrl) return imageUrl

  const base = getPollImage(pollId, category, undefined, topic)
  return base.replace('w=1200&h=600', 'w=600&h=320')
}
