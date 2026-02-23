'use client'

import useSWR from 'swr'
import type { Poll, PollResult } from '@/types'

const fetcher = async <T>(url: string): Promise<T> => {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`API error: ${res.status}`)
  const json = await res.json() as { data: T }
  return json.data
}

export function usePoll(id: string) {
  const { data, error, isLoading, mutate } = useSWR<Poll>(
    `/api/polls/${id}`,
    fetcher,
    { refreshInterval: 60_000, dedupingInterval: 5_000 }
  )
  return { poll: data, error, isLoading, mutate }
}

export function usePollResult(id: string) {
  const { data, error, isLoading, mutate } = useSWR<PollResult>(
    `/api/polls/${id}/results`,
    fetcher,
    { refreshInterval: 60_000, dedupingInterval: 5_000 }
  )
  return { result: data, error, isLoading, mutate }
}
