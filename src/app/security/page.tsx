'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Navbar } from '@/components/layout/Navbar'

const heading = 'text-[28px] font-bold text-text m-0'
const subheading = 'text-[20px] font-semibold text-text mt-10 mb-3'
const body = 'text-[16px] leading-[1.8] text-text-secondary'

export default function SecurityPage() {
  const router = useRouter()
  const [search, setSearch] = useState('')

  return (
    <div className="bg-bg min-h-screen">
      <Navbar activeCategory="" onCategoryChange={(cat) => router.push(`/?category=${cat}`)} search={search} onSearchChange={setSearch} />
      <main className="mx-auto max-w-[680px] px-5 pt-12 pb-32 flex flex-col gap-6">
        <div>
          <h1 className={heading}>Security</h1>
          <p className="text-[13px] text-text-secondary mt-2">How we protect your data</p>
        </div>

        <div className={`${body} space-y-4`}>
          <p>
            Security is foundational to everything we build at Saut. We handle sensitive sentiment data
            for enterprises, governments, and financial institutions. We treat every piece of data with
            the care it deserves.
          </p>
        </div>

        <h2 className={subheading}>Infrastructure</h2>
        <div className={`${body} space-y-4`}>
          <ul className="list-disc list-inside space-y-2 pl-2">
            <li>Hosted on Vercel and Supabase with enterprise-grade infrastructure</li>
            <li>All data encrypted in transit (TLS 1.3) and at rest (AES-256)</li>
            <li>Database backups with point-in-time recovery</li>
            <li>Edge network with DDoS protection and WAF</li>
            <li>Automatic failover and redundancy across regions</li>
          </ul>
        </div>

        <h2 className={subheading}>Authentication</h2>
        <div className={`${body} space-y-4`}>
          <ul className="list-disc list-inside space-y-2 pl-2">
            <li>Powered by Clerk with enterprise SSO support</li>
            <li>Multi-factor authentication (MFA) available for all accounts</li>
            <li>OAuth 2.0 integration with Google, GitHub, and Microsoft</li>
            <li>Session management with automatic expiration</li>
            <li>Organization-level access controls for enterprise plans</li>
          </ul>
        </div>

        <h2 className={subheading}>API Security</h2>
        <div className={`${body} space-y-4`}>
          <ul className="list-disc list-inside space-y-2 pl-2">
            <li>Scoped API keys with granular permissions</li>
            <li>Rate limiting to prevent abuse</li>
            <li>Request signing and validation</li>
            <li>Audit logs for all API access</li>
            <li>Separate production and staging environments</li>
          </ul>
        </div>

        <h2 className={subheading}>Data Handling</h2>
        <div className={`${body} space-y-4`}>
          <ul className="list-disc list-inside space-y-2 pl-2">
            <li>Saut only processes publicly available social media data</li>
            <li>No private messages, DMs, or non-public content is ever accessed</li>
            <li>Enterprise data is isolated per workspace with row-level security</li>
            <li>Data retention policies configurable per enterprise plan</li>
            <li>Full data export and deletion available on request</li>
          </ul>
        </div>

        <h2 className={subheading}>Monitoring</h2>
        <div className={`${body} space-y-4`}>
          <ul className="list-disc list-inside space-y-2 pl-2">
            <li>24/7 uptime monitoring with sub-minute alerting</li>
            <li>Anomaly detection on API usage patterns</li>
            <li>Automated vulnerability scanning</li>
            <li>Dependency auditing for supply chain security</li>
          </ul>
        </div>

        <h2 className={subheading}>Reporting Vulnerabilities</h2>
        <div className={`${body} space-y-4`}>
          <p>
            If you discover a security vulnerability, please report it responsibly to{' '}
            <a href="mailto:security@saut.app" className="text-accent">security@saut.app</a>.
            We take all reports seriously and will respond within 48 hours.
          </p>
        </div>
      </main>
    </div>
  )
}
