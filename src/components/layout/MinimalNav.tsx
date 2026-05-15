import Link from 'next/link'
import { Logo } from './Logo'
import { SignedIn, SignedOut, SignInButton, UserButton } from '@clerk/nextjs'

export function MinimalNav() {
  return (
    <header className="sticky top-0 z-40 bg-bg/85 backdrop-blur-xl border-b border-border">
      <div className="max-w-[1200px] mx-auto flex items-center justify-between h-14 px-5">
        <div className="flex items-center gap-4">
          <Link href="/" className="shrink-0 flex items-center">
            <Logo variant="full" />
          </Link>
          <span className="hidden sm:inline text-border">|</span>
          <Link href="/" className="hidden sm:inline text-sm text-text-secondary hover:text-text transition-colors">
            Back to Sentiment
          </Link>
        </div>
        <div className="flex items-center gap-3">
          <SignedOut>
            <SignInButton mode="modal" forceRedirectUrl="/">
              <button className="text-sm text-text-secondary hover:text-text transition-colors cursor-pointer bg-transparent border-none">
                Log in
              </button>
            </SignInButton>
          </SignedOut>
          <SignedIn>
            <UserButton appearance={{ elements: { avatarBox: 'h-8 w-8' } }} />
          </SignedIn>
        </div>
      </div>
    </header>
  )
}
