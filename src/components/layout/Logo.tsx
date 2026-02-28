'use client'

import Image from 'next/image'

interface LogoProps {
  variant?: 'full' | 'icon'
  className?: string
}

export function Logo({ variant = 'full', className }: LogoProps): React.ReactElement {
  const w = variant === 'full' ? 110 : 40
  const h = variant === 'full' ? 47 : 40

  return (
    <>
      <Image
        src={variant === 'full' ? '/logo-white.svg' : '/icon-white.svg'}
        alt="SAUT"
        width={w}
        height={h}
        className={`hidden dark:block ${className ?? ''}`}
        priority
        unoptimized
      />
      <Image
        src={variant === 'full' ? '/logo-black.svg' : '/icon-black.svg'}
        alt="SAUT"
        width={w}
        height={h}
        className={`block dark:hidden ${className ?? ''}`}
        priority
        unoptimized
      />
    </>
  )
}
