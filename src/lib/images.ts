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

const FALLBACK = 'https://images.unsplash.com/photo-1504711434969-e33886168d5c?w=1200&h=600&fit=crop&q=80'

export function getPollImage(pollId: string): string {
  return POLL_IMAGES[pollId] ?? FALLBACK
}

export function getPollThumbnail(pollId: string): string {
  const base = POLL_IMAGES[pollId] ?? FALLBACK
  return base.replace('w=1200&h=600', 'w=600&h=320')
}
