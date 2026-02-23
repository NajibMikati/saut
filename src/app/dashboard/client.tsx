'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'

export function DashboardClient(): React.ReactElement {
  const router = useRouter()
  useEffect(() => { router.replace('/') }, [router])
  return <div />
}
