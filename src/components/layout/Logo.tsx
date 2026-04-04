'use client'

import Image from 'next/image'

interface LogoProps {
  variant?: 'full' | 'icon'
  className?: string
}

export function Logo({ variant = 'full', className }: LogoProps): React.ReactElement {
  const w = variant === 'full' ? 110 : 40
  const h = variant === 'full' ? 47 : 40
  const whiteSrc = variant === 'full' ? '/logo-white@3x.png' : '/icon-white@3x.png'
  const blackSrc = variant === 'full' ? '/logo-black@3x.png' : '/icon-black@3x.png'

  return (
    <>
      <Image
        src={whiteSrc}
        alt="SAUT"
        width={w}
        height={h}
        className={`hidden dark:block ${className ?? ''}`}
        priority
        unoptimized
      />
      <Image
        src={blackSrc}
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
