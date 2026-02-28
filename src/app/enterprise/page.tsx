import type { Metadata } from 'next'
import { EnterpriseClient } from './client'

export const metadata: Metadata = {
  title: 'SAUT Enterprise — Sentiment Velocity Intelligence',
  description: 'Real-time sentiment intelligence for newsrooms, enterprises, governments, and financial institutions. Know how fast the world is reacting before anyone else.',
}

export default function EnterprisePage() {
  return (
    <div style={{ overflowX: 'clip' }}>
      <EnterpriseClient />
    </div>
  )
}
