'use client'

import { useState, useEffect, useCallback } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import type { PollPost } from '@/types'

interface QuoteCarouselProps {
  posts: PollPost[]
  intervalMs?: number
}

export function QuoteCarousel({
  posts,
  intervalMs = 4000,
}: QuoteCarouselProps): React.ReactElement | null {
  const [index, setIndex] = useState(0)

  const advance = useCallback(() => {
    setIndex((prev) => (prev + 1) % posts.length)
  }, [posts.length])

  useEffect(() => {
    if (posts.length <= 1) return
    const timer = setInterval(advance, intervalMs)
    return () => clearInterval(timer)
  }, [advance, intervalMs, posts.length])

  if (posts.length === 0) return null

  const current = posts[index]
  if (!current) return null

  return (
    <div className="relative h-14 overflow-hidden">
      <AnimatePresence mode="wait">
        <motion.blockquote
          key={index}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.3 }}
          className="absolute inset-0 border-l-2 border-border pl-3"
        >
          <p className="text-xs italic text-muted line-clamp-2">
            &ldquo;{current.text}&rdquo;
          </p>
          <p className="mt-0.5 text-xs text-muted">
            &mdash;{current.author}
          </p>
        </motion.blockquote>
      </AnimatePresence>
    </div>
  )
}
