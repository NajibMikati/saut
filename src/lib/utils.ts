import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'
import type { PollOption } from '@/types'

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs))
}

export function formatDelta(delta: number): string {
  if (delta > 0) return `↑${delta.toFixed(1)}%`
  if (delta < 0) return `↓${Math.abs(delta).toFixed(1)}%`
  return '—'
}

export function formatNumber(n: number): string {
  return new Intl.NumberFormat('en-US', { notation: 'compact' }).format(n)
}

export function deltaColor(delta: number): string {
  if (delta > 0) return 'text-emerald-600'
  if (delta < 0) return 'text-red-500'
  return 'text-zinc-400'
}

export function computeVoiceScore(totalPosts: number): number {
  const normalized = Math.min(1, Math.max(0, (totalPosts - 8000) / (45000 - 8000)))
  return Math.round(60 + normalized * 35)
}

export function getDebateTemp(opts: PollOption[]): { label: string; color: string } | null {
  if (opts.length < 2) return null
  const sorted = [...opts].sort((a, b) => b.percentage - a.percentage)
  const top = sorted[0]!.percentage
  const second = sorted[1]!.percentage
  const gap = top - second

  if (top > 70) return { label: 'Consensus', color: '#6B7280' }
  if (gap <= 10) return { label: 'Heated', color: '#EF4444' }
  if (gap <= 20) return { label: 'Divided', color: '#F59E0B' }
  return { label: 'Divided', color: '#9CA3AF' }
}

export function timeAgo(dateStr: string): string {
  const d = new Date(dateStr)
  const diff = Date.now() - d.getTime()
  const hours = Math.floor(diff / 3600_000)
  if (hours < 1) return 'just now'
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  if (days <= 7) return `${days}d ago`
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}
