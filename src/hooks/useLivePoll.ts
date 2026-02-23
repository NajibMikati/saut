'use client'

import { useEffect } from 'react'
import Pusher from 'pusher-js'
import { usePollResult } from './usePoll'
import type { PollResult } from '@/types'

let pusherInstance: Pusher | null = null

function getPusher(): Pusher {
  if (!pusherInstance) {
    pusherInstance = new Pusher(process.env.NEXT_PUBLIC_PUSHER_KEY!, {
      cluster: process.env.NEXT_PUBLIC_PUSHER_CLUSTER!,
    })
  }
  return pusherInstance
}

export function useLivePoll(pollId: string) {
  const { result, error, isLoading, mutate } = usePollResult(pollId)

  useEffect(() => {
    const pusher = getPusher()
    const channel = pusher.subscribe(`poll-${pollId}`)

    channel.bind('results-updated', (data: PollResult) => {
      mutate(data, { revalidate: false })
    })

    return () => {
      channel.unbind_all()
      pusher.unsubscribe(`poll-${pollId}`)
    }
  }, [pollId, mutate])

  return { result, error, isLoading, mutate }
}
