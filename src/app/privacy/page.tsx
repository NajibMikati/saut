'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Navbar } from '@/components/layout/Navbar'

const heading = 'text-[28px] font-bold text-text m-0'
const subheading = 'text-[20px] font-semibold text-text mt-10 mb-3'
const body = 'text-[16px] leading-[1.8] text-text-secondary'

export default function PrivacyPage() {
  const router = useRouter()
  const [search, setSearch] = useState('')

  return (
    <div className="bg-bg min-h-screen">
      <Navbar activeCategory="" onCategoryChange={(cat) => router.push(`/?category=${cat}`)} search={search} onSearchChange={setSearch} />
      <main className="mx-auto max-w-[680px] px-5 pt-12 pb-32 flex flex-col gap-6">
        <div>
          <h1 className={heading}>Privacy Policy</h1>
          <p className="text-[13px] text-text-secondary mt-2">Last updated: February 23, 2026</p>
        </div>

        <div className={`${body} space-y-4`}>
          <p>
            At Saut, we take your privacy seriously. This Privacy Policy explains what data we collect,
            how we use it, and your rights regarding your information.
          </p>
        </div>

        <h2 className={subheading}>1. Information We Collect</h2>
        <div className={`${body} space-y-4`}>
          <p><strong className="text-text">Account Information:</strong> When you create a Saut account, we collect your name, email address, and authentication credentials through our identity provider (Clerk).</p>
          <p><strong className="text-text">Usage Data:</strong> We collect information about how you interact with Saut, including pages visited, features used, search queries, and polls created.</p>
          <p><strong className="text-text">Device Information:</strong> We collect browser type, operating system, IP address, and general location data for analytics and security purposes.</p>
          <p><strong className="text-text">Public Social Data:</strong> Saut processes publicly available posts from social media platforms (X, Reddit, Hacker News, YouTube) for sentiment analysis. We do not collect private messages or non-public content.</p>
        </div>

        <h2 className={subheading}>2. How We Use Your Information</h2>
        <div className={`${body} space-y-4`}>
          <ul className="list-disc list-inside space-y-2 pl-2">
            <li>To provide, maintain, and improve the Saut platform</li>
            <li>To process and analyze publicly available social media data for sentiment intelligence</li>
            <li>To personalize your experience and deliver relevant content</li>
            <li>To communicate with you about your account, updates, and security alerts</li>
            <li>To detect and prevent fraud, abuse, and security incidents</li>
            <li>To comply with legal obligations</li>
          </ul>
        </div>

        <h2 className={subheading}>3. Data Sharing</h2>
        <div className={`${body} space-y-4`}>
          <p>We do not sell your personal information. We may share data with:</p>
          <ul className="list-disc list-inside space-y-2 pl-2">
            <li><strong className="text-text">Service Providers:</strong> Third-party services that help us operate the platform (hosting, authentication, analytics)</li>
            <li><strong className="text-text">Enterprise Customers:</strong> Aggregated and anonymized analytics within enterprise workspaces</li>
            <li><strong className="text-text">Legal Requirements:</strong> When required by law, legal process, or to protect our rights</li>
          </ul>
        </div>

        <h2 className={subheading}>4. Data Retention</h2>
        <div className={`${body} space-y-4`}>
          <p>
            We retain your account information for as long as your account is active. You can request deletion
            of your account and associated data at any time. Aggregated, anonymized analytics data may be
            retained indefinitely. Public social media data is retained in accordance with the source
            platform&apos;s terms of service.
          </p>
        </div>

        <h2 className={subheading}>5. Data Security</h2>
        <div className={`${body} space-y-4`}>
          <p>
            We implement industry-standard security measures to protect your data, including encryption in
            transit (TLS 1.3), encryption at rest, and regular security audits. However, no method of
            transmission over the internet is 100% secure.
          </p>
        </div>

        <h2 className={subheading}>6. Your Rights</h2>
        <div className={`${body} space-y-4`}>
          <p>Depending on your jurisdiction, you may have the right to:</p>
          <ul className="list-disc list-inside space-y-2 pl-2">
            <li>Access the personal data we hold about you</li>
            <li>Request correction of inaccurate data</li>
            <li>Request deletion of your data</li>
            <li>Object to or restrict processing of your data</li>
            <li>Data portability</li>
            <li>Withdraw consent at any time</li>
          </ul>
          <p>To exercise any of these rights, contact us at <a href="mailto:privacy@saut.app" className="text-accent">privacy@saut.app</a>.</p>
        </div>

        <h2 className={subheading}>7. Cookies and Tracking</h2>
        <div className={`${body} space-y-4`}>
          <p>
            Saut uses essential cookies for authentication and session management. We use analytics tools
            to understand how the platform is used. You can control cookie preferences through your browser settings.
          </p>
        </div>

        <h2 className={subheading}>8. International Data Transfers</h2>
        <div className={`${body} space-y-4`}>
          <p>
            Saut operates globally. Your data may be transferred to and processed in countries other than
            your own. We ensure appropriate safeguards are in place for international transfers in compliance
            with applicable data protection laws.
          </p>
        </div>

        <h2 className={subheading}>9. Children&apos;s Privacy</h2>
        <div className={`${body} space-y-4`}>
          <p>
            Saut is not intended for users under 16 years of age. We do not knowingly collect personal
            information from children. If you believe we have collected data from a child, please contact us immediately.
          </p>
        </div>

        <h2 className={subheading}>10. Changes to This Policy</h2>
        <div className={`${body} space-y-4`}>
          <p>
            We may update this Privacy Policy from time to time. We will notify you of material changes
            by email or through a prominent notice on the platform.
          </p>
        </div>

        <h2 className={subheading}>11. Contact</h2>
        <div className={`${body} space-y-4`}>
          <p>
            For privacy-related inquiries, contact us at{' '}
            <a href="mailto:privacy@saut.app" className="text-accent">privacy@saut.app</a>.
          </p>
        </div>
      </main>
    </div>
  )
}
