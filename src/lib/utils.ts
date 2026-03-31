import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatNumber(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`
  return n.toLocaleString()
}

export function formatDelta(d: number): string {
  if (d === 0) return '—'
  return d > 0 ? `+${d}%` : `${d}%`
}

export function deltaColor(d: number): string {
  if (d > 0) return 'text-emerald-500'
  if (d < 0) return 'text-red-500'
  return 'text-muted-foreground'
}

export function computeVoiceScore(input: number | { post_count: number }[]): number {
  if (typeof input === 'number') return input
  return input.reduce((sum, o) => sum + o.post_count, 0)
}

export function getDebateTemp(options: { percentage: number }[]): { label: string; color: string } | null {
  if (options.length < 2) return null
  const sorted = [...options].sort((a, b) => b.percentage - a.percentage)
  const gap = sorted[0]!.percentage - sorted[1]!.percentage
  if (gap < 5) return { label: '🔥 Extreme', color: '#ef4444' }
  if (gap < 15) return { label: '🔥 Hot', color: '#f59e0b' }
  if (gap < 30) return { label: 'Warm', color: '#6b7280' }
  return null
}

const ARABIC_RANGE = /[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/

export function isRTL(text: string): boolean {
  const stripped = text.replace(/@\w+/g, '').replace(/https?:\/\/\S+/g, '').trim()
  const arabicChars = (stripped.match(new RegExp(ARABIC_RANGE.source, 'g')) || []).length
  return arabicChars > stripped.length * 0.3
}

export function detectLang(text: string): 'ar' | 'en' {
  return isRTL(text) ? 'ar' : 'en'
}

export function formatHandle(handle: string): string {
  if (!handle) return 'Anonymous'
  if (handle.startsWith('@') || handle.startsWith('u/')) return handle
  return `@${handle}`
}

export function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime()
  const minutes = Math.floor(diff / 60000)
  if (minutes < 1) return 'just now'
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  if (days < 7) return `${days}d ago`
  return `${Math.floor(days / 7)}w ago`
}
