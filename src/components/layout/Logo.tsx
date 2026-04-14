'use client'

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
    <picture className={className}>
      <source srcSet={whiteSrc} media="(prefers-color-scheme: dark)" />
      <img
        src={blackSrc}
        alt="SAUT"
        width={w}
        height={h}
        fetchPriority="high"
        decoding="async"
        style={{ width: w, height: h }}
      />
    </picture>
  )
}
