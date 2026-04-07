import Link from 'next/link'
import { Logo } from './Logo'

export function MinimalNav() {
  return (
    <header className="sticky top-0 z-40 bg-bg/85 backdrop-blur-xl border-b border-border">
      <div className="max-w-[1200px] mx-auto flex items-center justify-between h-14 px-5">
        <Link href="/" className="shrink-0 flex items-center">
          <Logo variant="full" />
        </Link>
      </div>
    </header>
  )
}
