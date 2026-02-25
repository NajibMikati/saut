'use client'

import Link from 'next/link'
import {
  SignInButton,
  SignUpButton,
  SignedIn,
  SignedOut,
  UserButton,
} from '@clerk/nextjs'
import { cn } from '@/lib/utils'
import { Logo } from './Logo'
import { SearchBar } from './SearchBar'

const CATEGORIES = [
  'Trending',
  'Politics',
  'Sports',
  'Culture',
  'Tech',
  'Climate',
  'Economics',
  'Companies',
] as const

interface TrendingPoll {
  id: string
  topic: string
  percentage: number
  delta: number
  thumbnail?: string
}

interface NavbarProps {
  activeCategory: string
  onCategoryChange: (category: string) => void
  search: string
  onSearchChange: (value: string) => void
  liveCount?: number
  trendingPolls?: TrendingPoll[]
}

export function Navbar({
  activeCategory,
  onCategoryChange,
  search,
  onSearchChange,
  liveCount,
  trendingPolls,
}: NavbarProps): React.ReactElement {
  return (
    <header className="sticky top-0 z-40 bg-bg/80 backdrop-blur-md">
      {/* Top bar — 64px */}
      <div className="mx-auto flex h-14 max-w-[1200px] items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-3 sm:gap-6 min-w-0">
          <Link href="/" className="shrink-0">
            <Logo variant="full" />
          </Link>

          {liveCount !== undefined && liveCount > 0 && (
            <button
              onClick={() => onCategoryChange(activeCategory === 'Live' ? 'Trending' : 'Live')}
              className={cn(
                'hidden sm:flex items-center gap-1.5 text-sm font-medium transition-all cursor-pointer',
                activeCategory === 'Live' ? 'text-blue-500' : 'text-text hover:text-blue-500'
              )}
            >
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-blue-400 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-blue-500" />
              </span>
              DYNAMIC
              <span className={cn(
                'rounded-full px-1.5 py-0.5 text-xs tabular-nums transition-colors',
                activeCategory === 'Live' ? 'bg-blue-500/10 text-blue-500' : 'bg-badge text-muted'
              )}>
                {liveCount}
              </span>
            </button>
          )}
        </div>

        <SearchBar value={search} onChange={onSearchChange} trendingPolls={trendingPolls} />

        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <SignedOut>
            <SignInButton>
              <button className="text-xs sm:text-sm text-text/70 hover:text-text transition-colors cursor-pointer whitespace-nowrap">
                Log in
              </button>
            </SignInButton>
            <SignUpButton>
              <button className="rounded-full bg-black px-3 py-1.5 text-xs sm:px-4 sm:py-2 sm:text-sm font-medium text-white transition-colors hover:bg-black/80 dark:bg-white dark:text-black dark:hover:bg-white/90 cursor-pointer whitespace-nowrap">
                Sign up
              </button>
            </SignUpButton>
          </SignedOut>

          <SignedIn>
            <Link
              href="/create"
              className="rounded-full bg-black px-3 py-1.5 text-xs sm:px-4 sm:py-2 sm:text-sm font-medium text-white transition-colors hover:bg-black/80 dark:bg-white dark:text-black dark:hover:bg-white/90 whitespace-nowrap"
            >
              Create
            </Link>
            <UserButton
              appearance={{
                elements: {
                  avatarBox: 'h-7 w-7 sm:h-8 sm:w-8',
                },
              }}
            >
              <UserButton.MenuItems>
                <UserButton.Link label="My Profile" labelIcon={<ProfileIcon />} href="/profile" />
                <UserButton.Link label="My Votes" labelIcon={<VotesIcon />} href="/votes" />
                <UserButton.Link label="Settings" labelIcon={<SettingsIcon />} href="/settings" />
              </UserButton.MenuItems>
            </UserButton>
          </SignedIn>
        </div>
      </div>

      {/* Divider */}
      <div className="h-px w-full bg-border" />

      {/* Category tabs */}
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
        <nav className="-mx-1 flex items-center gap-0 overflow-x-auto scrollbar-none">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => onCategoryChange(cat)}
              className={cn(
                'shrink-0 border-b-2 px-3 py-2.5 text-[13px] transition-colors',
                activeCategory === cat
                  ? 'border-text font-semibold text-text'
                  : 'border-transparent font-medium text-muted hover:text-text/80'
              )}
            >
              {cat}
            </button>
          ))}
        </nav>
      </div>

      {/* Bottom border */}
      <div className="h-px w-full bg-border" />
    </header>
  )
}

function ProfileIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  )
}

function VotesIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 20V10" />
      <path d="M12 20V4" />
      <path d="M6 20v-6" />
    </svg>
  )
}

function SettingsIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  )
}
