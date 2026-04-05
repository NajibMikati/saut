'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Navbar } from '@/components/layout/Navbar'

const heading = 'text-[28px] font-bold text-text m-0'
const subheading = 'text-[20px] font-semibold text-text mt-10 mb-3'
const body = 'text-[16px] leading-[1.8] text-text-secondary'

export default function TermsPage() {
  const router = useRouter()
  const [search, setSearch] = useState('')

  return (
    <div className="bg-bg min-h-screen">
      <Navbar activeCategory="" onCategoryChange={(cat) => router.push(`/?category=${cat}`)} search={search} onSearchChange={setSearch} />
      <main className="mx-auto max-w-[680px] px-5 pt-12 pb-32 flex flex-col gap-6">
        <div>
          <h1 className={heading}>Terms of Service</h1>
          <p className="text-[13px] text-text-secondary mt-2">Last updated: February 23, 2026</p>
        </div>

        <div className={`${body} space-y-4`}>
          <p>
            Welcome to Saut. These Terms of Service govern your access to and use of the Saut platform,
            including our website, APIs, and all related services. By using Saut, you agree to these terms.
          </p>
        </div>

        <h2 className={subheading}>1. Acceptance of Terms</h2>
        <div className={`${body} space-y-4`}>
          <p>
            By creating an account or using any part of Saut, you agree to be bound by these Terms of Service,
            our Privacy Policy, and any additional terms applicable to specific features. If you are using Saut
            on behalf of an organization, you represent that you have the authority to bind that organization.
          </p>
        </div>

        <h2 className={subheading}>2. Description of Service</h2>
        <div className={`${body} space-y-4`}>
          <p>
            Saut is a real-time sentiment intelligence platform that collects, classifies, and analyzes publicly
            available voices from social media platforms and other public sources. The platform provides sentiment
            analysis, velocity tracking, AI-generated insights, and related tools for understanding public opinion.
          </p>
        </div>

        <h2 className={subheading}>3. User Accounts</h2>
        <div className={`${body} space-y-4`}>
          <p>
            You are responsible for maintaining the confidentiality of your account credentials and for all
            activity under your account. You must provide accurate information when creating an account and
            keep it up to date. You must notify us immediately of any unauthorized use.
          </p>
        </div>

        <h2 className={subheading}>4. Acceptable Use</h2>
        <div className={`${body} space-y-4`}>
          <p>You agree not to:</p>
          <ul className="list-disc list-inside space-y-2 pl-2">
            <li>Use Saut to harass, abuse, or harm others</li>
            <li>Attempt to reverse-engineer, decompile, or extract source code from the platform</li>
            <li>Scrape or collect data from Saut except through official APIs</li>
            <li>Use the platform to violate any applicable law or regulation</li>
            <li>Interfere with or disrupt the platform or its infrastructure</li>
            <li>Share your API keys or account credentials with unauthorized parties</li>
          </ul>
        </div>

        <h2 className={subheading}>5. Intellectual Property</h2>
        <div className={`${body} space-y-4`}>
          <p>
            Saut and its original content, features, and functionality are owned by Saut and are protected by
            international copyright, trademark, patent, trade secret, and other intellectual property laws.
            You retain ownership of any content you submit to the platform.
          </p>
        </div>

        <h2 className={subheading}>6. Data and Privacy</h2>
        <div className={`${body} space-y-4`}>
          <p>
            Saut processes publicly available data from social media and other public sources. Our collection
            and use of personal information is described in our Privacy Policy. By using Saut, you acknowledge
            that sentiment analysis is performed on publicly posted content.
          </p>
        </div>

        <h2 className={subheading}>7. Enterprise Plans</h2>
        <div className={`${body} space-y-4`}>
          <p>
            Enterprise customers are subject to additional terms outlined in their enterprise agreement.
            In the event of a conflict between these Terms and an enterprise agreement, the enterprise
            agreement will govern.
          </p>
        </div>

        <h2 className={subheading}>8. API Usage</h2>
        <div className={`${body} space-y-4`}>
          <p>
            Access to the Saut API is subject to rate limits and usage quotas as described in the API
            documentation. We reserve the right to throttle or suspend API access for accounts that
            exceed their allocated limits or engage in abusive patterns.
          </p>
        </div>

        <h2 className={subheading}>9. Disclaimers</h2>
        <div className={`${body} space-y-4`}>
          <p>
            Saut is provided &ldquo;as is&rdquo; without warranty of any kind. We do not guarantee the accuracy,
            completeness, or reliability of any sentiment analysis, AI-generated insights, or other data
            provided through the platform. Saut should not be used as the sole basis for financial,
            political, or business decisions.
          </p>
        </div>

        <h2 className={subheading}>10. Limitation of Liability</h2>
        <div className={`${body} space-y-4`}>
          <p>
            To the maximum extent permitted by law, Saut shall not be liable for any indirect, incidental,
            special, consequential, or punitive damages, or any loss of profits or revenues, whether incurred
            directly or indirectly, or any loss of data, use, goodwill, or other intangible losses.
          </p>
        </div>

        <h2 className={subheading}>11. Changes to Terms</h2>
        <div className={`${body} space-y-4`}>
          <p>
            We may update these Terms from time to time. We will notify you of material changes by posting
            the new Terms on this page and updating the &ldquo;Last updated&rdquo; date. Your continued use of
            Saut after changes constitutes acceptance of the updated Terms.
          </p>
        </div>

        <h2 className={subheading}>12. Contact</h2>
        <div className={`${body} space-y-4`}>
          <p>
            If you have questions about these Terms, please contact us at{' '}
            <a href="mailto:legal@saut.app" className="text-accent">legal@saut.app</a>.
          </p>
        </div>
      </main>
    </div>
  )
}
