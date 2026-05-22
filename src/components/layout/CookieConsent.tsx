'use client'

/**
 * Cookie consent banner. GDPR/ePrivacy-friendly: nothing analytics-related
 * fires until the user makes a choice. Both "Accept all" and "Decline"
 * are equally prominent (regulators have been pushing against dark-pattern
 * cookie banners where "Accept" is a button and "Decline" is a tiny link).
 *
 * Storage shape (localStorage key `saut:consent:v1`):
 *   {
 *     status: 'accepted' | 'declined',
 *     ts: <epoch ms>,
 *   }
 *
 * Version-bumping the key lets us re-prompt if the policy materially
 * changes — bump from `v1` to `v2` and every user gets the banner again.
 *
 * The banner is hidden on:
 *   - any /dashboard route (authenticated surfaces, real users)
 *   - the dashboard host (dashboard.saut.app subdomain)
 *   - any page where we've already stored a decision
 */

import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import Link from 'next/link'

const STORAGE_KEY = 'saut:consent:v1'

export type ConsentStatus = 'accepted' | 'declined' | 'unset'

type Stored = { status: 'accepted' | 'declined'; ts: number }

function readConsent(): ConsentStatus {
  if (typeof window === 'undefined') return 'unset'
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return 'unset'
    const parsed = JSON.parse(raw) as Stored
    return parsed.status === 'accepted' || parsed.status === 'declined' ? parsed.status : 'unset'
  } catch {
    return 'unset'
  }
}

function writeConsent(status: 'accepted' | 'declined') {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ status, ts: Date.now() } satisfies Stored))
    // Notify same-tab listeners. `storage` only fires cross-tab, so we
    // dispatch a custom event for the analytics gate below.
    window.dispatchEvent(new CustomEvent('saut:consent-change', { detail: status }))
  } catch {
    // localStorage can throw in Safari private mode — silently swallow.
    // Worst case the user sees the banner again next visit.
  }
}

/** Hook for any component that needs to read or react to consent. */
export function useConsent(): ConsentStatus {
  const [status, setStatus] = useState<ConsentStatus>('unset')

  useEffect(() => {
    setStatus(readConsent())
    const onChange = (e: Event) => {
      const detail = (e as CustomEvent).detail as ConsentStatus
      setStatus(detail)
    }
    const onStorage = () => setStatus(readConsent())
    window.addEventListener('saut:consent-change', onChange)
    window.addEventListener('storage', onStorage)
    return () => {
      window.removeEventListener('saut:consent-change', onChange)
      window.removeEventListener('storage', onStorage)
    }
  }, [])

  return status
}

export function CookieConsent() {
  const pathname = usePathname()
  const [mounted, setMounted] = useState(false)
  const [status, setStatus] = useState<ConsentStatus>('unset')
  const [visible, setVisible] = useState(false)

  // Mount-only: read the persisted choice and reveal the banner if
  // unset. We delay the visible flip by a frame so the entrance
  // transition runs (CSS transitions need a paint between mount and
  // the class change to interpolate).
  useEffect(() => {
    setMounted(true)
    const initial = readConsent()
    setStatus(initial)
    if (initial === 'unset') {
      const t = requestAnimationFrame(() => setVisible(true))
      return () => cancelAnimationFrame(t)
    }
  }, [])

  // Hide on dashboard surfaces — that's authenticated UI, the user has
  // already accepted ToS at signup, and the banner just gets in the way.
  if (!mounted) return null
  if (pathname?.startsWith('/dashboard')) return null
  if (pathname?.startsWith('/sign-in') || pathname?.startsWith('/sign-up')) return null
  if (status !== 'unset') return null

  const choose = (next: 'accepted' | 'declined') => {
    writeConsent(next)
    setVisible(false)
    // Wait for the exit transition before unmounting via `status`.
    setTimeout(() => setStatus(next), 200)
  }

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-label="Cookie consent"
      // Fixed, bottom-aligned, full-width on mobile and centred on
      // desktop. Sits above the footer (z-50). pointer-events on the
      // wrapper are gated to `none` when invisible so the page
      // underneath stays interactive while the banner animates out.
      className={`
        fixed inset-x-0 bottom-0 z-50
        flex justify-center px-4 pb-4 sm:pb-6
        transition-[opacity,transform] duration-[280ms] ease-[cubic-bezier(0.23,1,0.32,1)]
        ${visible ? 'opacity-100 translate-y-0 pointer-events-auto' : 'opacity-0 translate-y-2 pointer-events-none'}
      `}
    >
      <div
        className={`
          w-full max-w-[640px]
          rounded-2xl border border-stone-200/70 dark:border-zinc-800
          bg-white dark:bg-zinc-900
          shadow-[0_8px_30px_rgba(0,0,0,0.08)] dark:shadow-[0_8px_30px_rgba(0,0,0,0.5)]
          px-5 py-4 sm:px-6 sm:py-5
        `}
      >
        <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-5">
          <p className="text-[13px] leading-[1.55] text-gray-700 dark:text-gray-300 flex-1">
            We use cookies to understand how Saut is used and to improve
            the product. You can decline non-essential cookies — auth and
            security cookies still load. Read our{' '}
            <Link
              href="/cookies"
              className="underline underline-offset-2 text-gray-900 dark:text-gray-100 hover:text-black dark:hover:text-white transition-colors"
            >
              cookie policy
            </Link>
            .
          </p>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => choose('declined')}
              className={`
                h-9 px-4 rounded-lg text-[13px] font-medium
                text-gray-700 dark:text-gray-200
                bg-stone-100/80 hover:bg-stone-200/80
                dark:bg-zinc-800/70 dark:hover:bg-zinc-800
                transition-[background-color,transform] duration-[120ms] ease-out
                active:scale-[0.97]
              `}
            >
              Decline
            </button>
            <button
              type="button"
              onClick={() => choose('accepted')}
              className={`
                h-9 px-4 rounded-lg text-[13px] font-medium
                text-white bg-gray-900 hover:bg-black
                dark:text-black dark:bg-white dark:hover:bg-gray-100
                transition-[background-color,transform] duration-[120ms] ease-out
                active:scale-[0.97]
              `}
            >
              Accept
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
