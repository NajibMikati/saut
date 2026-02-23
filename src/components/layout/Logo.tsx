'use client'

import Image from 'next/image'

interface LogoProps {
  variant?: 'full' | 'icon'
  className?: string
}

export function Logo({ variant = 'full', className }: LogoProps): React.ReactElement {
  const width = variant === 'full' ? 110 : 40
  const height = variant === 'full' ? 38 : 40

  return (
    <>
      <Image
        src={variant === 'full' ? '/logo-white.svg' : '/icon-white.svg'}
        alt="SAUT"
        width={width}
        height={height}
        className={`hidden dark:block ${className ?? ''}`}
        priority
        unoptimized
      />
      <Image
        src={variant === 'full' ? '/logo-black.svg' : '/icon-black.svg'}
        alt="SAUT"
        width={width}
        height={height}
        className={`block dark:hidden ${className ?? ''}`}
        priority
        unoptimized
      />
    </>
  )
}
