/**
 * SociaVault — social media data extraction across platforms.
 * B2C: Pull viral TikTok + Twitter/X content → trending polls.
 *
 * Docs: https://docs.sociavault.com
 * Credit cost: 1 credit per request.
 */

import { flags } from './flags'

export interface SociaVaultPost {
  platform: 'tiktok' | 'x' | 'reddit' | 'threads'
  id: string
  text: string
  author_name: string
  author_handle: string
  engagement: number
  url: string
  created_at: string
}

const BASE = 'https://api.sociavault.com/v1/scrape'

function headers(): HeadersInit {
  return {
    'x-api-key': process.env.SOCIAVAULT_KEY!,
    'Accept': 'application/json',
  }
}

/**
 * Get trending TikTok videos — high-engagement viral content.
 */
export async function getTrendingTikToks(maxResults = 10): Promise<SociaVaultPost[]> {
  if (!flags.sociavault) return []

  try {
    const res = await fetch(`${BASE}/tiktok/trending`, {
      headers: headers(),
      signal: AbortSignal.timeout(15000),
    })
    if (!res.ok) return []

    const data = await res.json() as { data?: TikTokVideo[] }
    return (data.data ?? []).slice(0, maxResults).map((v) => ({
      platform: 'tiktok' as const,
      id: v.id ?? '',
      text: v.desc ?? v.title ?? '',
      author_name: v.author?.nickname ?? '',
      author_handle: `@${v.author?.uniqueId ?? ''}`,
      engagement: (v.stats?.diggCount ?? 0) + (v.stats?.commentCount ?? 0) + (v.stats?.shareCount ?? 0),
      url: `https://tiktok.com/@${v.author?.uniqueId}/video/${v.id}`,
      created_at: v.createTime ? new Date(v.createTime * 1000).toISOString() : new Date().toISOString(),
    }))
  } catch {
    return []
  }
}

/**
 * Search TikTok by keyword — find viral content for a topic.
 */
export async function searchTikTok(query: string, maxResults = 10): Promise<SociaVaultPost[]> {
  if (!flags.sociavault) return []

  const q = encodeURIComponent(query.slice(0, 100))
  try {
    const res = await fetch(`${BASE}/tiktok/search/keyword?query=${q}&sort_by=most-liked`, {
      headers: headers(),
      signal: AbortSignal.timeout(15000),
    })
    if (!res.ok) return []

    const raw = await res.json() as { data?: { search_item_list?: Record<string, { aweme_info?: TikTokVideo }> } | TikTokVideo[] }

    let videos: TikTokAweme[] = []

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const rawData = raw.data as any
    if (rawData && !Array.isArray(rawData) && rawData.search_item_list) {
      videos = Object.values(rawData.search_item_list as Record<string, { aweme_info?: TikTokAweme }>)
        .map((item) => item.aweme_info)
        .filter((v): v is TikTokAweme => !!v)
    } else if (rawData && Array.isArray(rawData)) {
      videos = rawData
    }

    return videos.slice(0, maxResults).map((v) => {
      const stats = v.statistics ?? v.stats ?? {}
      const authorId = v.author?.unique_id ?? v.author?.uniqueId ?? ''
      const videoId = v.aweme_id ?? v.id ?? ''
      return {
        platform: 'tiktok' as const,
        id: videoId,
        text: v.desc ?? v.title ?? '',
        author_name: v.author?.nickname ?? authorId,
        author_handle: `@${authorId}`,
        engagement: (stats.digg_count ?? stats.diggCount ?? 0) + (stats.comment_count ?? stats.commentCount ?? 0) + (stats.share_count ?? stats.shareCount ?? 0),
        url: `https://tiktok.com/@${authorId}/video/${videoId}`,
        created_at: v.create_time ? new Date(v.create_time * 1000).toISOString() : v.createTime ? new Date(v.createTime * 1000).toISOString() : new Date().toISOString(),
      }
    })
  } catch {
    return []
  }
}

/**
 * Search Threads by keyword — Meta's text platform.
 */
export async function searchThreads(query: string, maxResults = 10): Promise<SociaVaultPost[]> {
  if (!flags.sociavault) return []

  const q = encodeURIComponent(query.slice(0, 100))
  try {
    const res = await fetch(`${BASE}/threads/search/users?query=${q}`, {
      headers: headers(),
      signal: AbortSignal.timeout(10000),
    })
    if (!res.ok) return []

    // Threads search returns users, so we'd need to fetch their posts
    // For now, return empty — will enhance with post-level search when available
    return []
  } catch {
    return []
  }
}

/**
 * Search YouTube for videos on a topic — returns video URLs for audio analysis.
 */
export async function searchYouTube(query: string, maxResults = 5): Promise<YouTubeResult[]> {
  if (!flags.sociavault) return []

  const q = encodeURIComponent(query.slice(0, 100))
  try {
    const res = await fetch(`${BASE}/youtube/search?query=${q}`, {
      headers: headers(),
      signal: AbortSignal.timeout(15000),
    })
    if (!res.ok) return []

    const data = await res.json() as { data?: YouTubeSearchItem[] }
    return (data.data ?? [])
      .filter((v) => v.type === 'video' && v.videoId)
      .slice(0, maxResults)
      .map((v) => ({
        videoId: v.videoId!,
        title: v.title ?? '',
        channelTitle: v.channelTitle ?? '',
        url: `https://www.youtube.com/watch?v=${v.videoId}`,
        thumbnail: v.thumbnail ?? null,
        publishedAt: v.publishedAt ?? new Date().toISOString(),
      }))
  } catch {
    return []
  }
}

export interface YouTubeResult {
  videoId: string
  title: string
  channelTitle: string
  url: string
  thumbnail: string | null
  publishedAt: string
}

interface YouTubeSearchItem {
  type?: string
  videoId?: string
  title?: string
  channelTitle?: string
  thumbnail?: string
  publishedAt?: string
}

interface TikTokVideo {
  id?: string
  title?: string
  desc?: string
  createTime?: number
  author?: { nickname?: string; uniqueId?: string }
  stats?: { diggCount?: number; commentCount?: number; shareCount?: number; playCount?: number }
}

interface TikTokAweme {
  id?: string
  aweme_id?: string
  title?: string
  desc?: string
  createTime?: number
  create_time?: number
  author?: { nickname?: string; uniqueId?: string; unique_id?: string }
  statistics?: {
    digg_count?: number; comment_count?: number; share_count?: number; play_count?: number
    diggCount?: number; commentCount?: number; shareCount?: number; playCount?: number
  }
  stats?: {
    digg_count?: number; comment_count?: number; share_count?: number; play_count?: number
    diggCount?: number; commentCount?: number; shareCount?: number; playCount?: number
  }
}
