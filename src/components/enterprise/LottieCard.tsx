'use client'

import { DotLottieReact } from '@lottiefiles/dotlottie-react'

/**
 * LottieCard — premium plate that hosts a looping LottieFiles animation.
 *
 * Forces a monochrome look (`grayscale(1) contrast(1.05)`) so any source
 * animation matches the rest of the page regardless of its original colors.
 * The plate has a subtle inset hairline + soft inset shadow for depth.
 */
export function LottieCard({ src }: { src: string }) {
  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        borderRadius: 14,
        overflow: 'hidden',
        background: '#ffffff',
        boxShadow: `
          inset 0 0 0 1px rgba(0,0,0,0.06),
          inset 0 -30px 60px rgba(0,0,0,0.025),
          inset 0 30px 60px rgba(0,0,0,0.015)
        `,
        filter: 'grayscale(1) contrast(1.05)',
      }}
    >
      <DotLottieReact
        src={src}
        loop
        autoplay
        style={{ width: '100%', height: '100%' }}
      />
    </div>
  )
}
