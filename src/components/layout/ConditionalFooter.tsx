'use client'

import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { Footer } from './Footer'

export function ConditionalFooter() {
  const pathname = usePathname()
  const [isDashboardHost, setIsDashboardHost] = useState(false)

  useEffect(() => {
    setIsDashboardHost(window.location.hostname.startsWith('dashboard.'))
  }, [])

  if (pathname.startsWith('/dashboard') || isDashboardHost) return null
  return <Footer />
}
