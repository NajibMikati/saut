'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'

/**
 * Signal article back-link with smart targeting:
 *
 *  - If the reader arrived from /enterprise (any sub-anchor) → back goes
 *    to /enterprise#signal so they land at the Signal section, not the
 *    top of the page.
 *  - If they arrived from /signal (the dispatch index) → back goes to
 *    /signal.
 *  - Anything else (direct, external, refresh) → default to /signal so
 *    the reader still ends up at the canonical Signal home.
 *
 * The decision is made client-side on mount using document.referrer.
 * Server-rendered initial markup uses the safe default (/signal); the
 * effect updates the href before the reader has time to click.
 */
export function BackLink() {
  const [{ href, label }, setTarget] = useState({ href: '/signal', label: 'The Signal' })

  useEffect(() => {
    try {
      const ref = document.referrer
      if (!ref) return
      const url = new URL(ref)
      if (url.origin !== window.location.origin) return
      if (url.pathname === '/enterprise' || url.pathname.startsWith('/enterprise/')) {
        setTarget({ href: '/enterprise#signal', label: 'Back to Enterprise' })
      } else if (url.pathname === '/signal') {
        setTarget({ href: '/signal', label: 'The Signal' })
      }
    } catch {
      // referrer not parseable — keep the default
    }
  }, [])

  return (
    <Link
      href={href}
      className="inline-flex items-center gap-1.5 text-[13px] text-text-secondary hover:text-text transition-colors no-underline mb-10"
    >
      <span aria-hidden>←</span> {label}
    </Link>
  )
}
