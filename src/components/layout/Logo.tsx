'use client'

interface LogoProps {
  variant?: 'full' | 'icon'
  className?: string
}

export function Logo({ variant = 'full', className }: LogoProps): React.ReactElement {
  const w = variant === 'full' ? 110 : 40
  const h = variant === 'full' ? 38 : 40
  const aspect = w / h

  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={variant === 'full' ? '/logo-white.svg' : '/icon-white.svg'}
        alt="SAUT"
        width={w * 3}
        height={h * 3}
        style={{ width: w, height: 'auto', aspectRatio: aspect }}
        className={`hidden dark:block ${className ?? ''}`}
        fetchPriority="high"
        decoding="async"
      />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={variant === 'full' ? '/logo-black.svg' : '/icon-black.svg'}
        alt="SAUT"
        width={w * 3}
        height={h * 3}
        style={{ width: w, height: 'auto', aspectRatio: aspect }}
        className={`block dark:hidden ${className ?? ''}`}
        fetchPriority="high"
        decoding="async"
      />
    </>
  )
}
