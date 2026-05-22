import type { Metadata } from 'next'
import { MinimalNav } from '@/components/layout/MinimalNav'
import Link from 'next/link'

export const metadata: Metadata = {
  title: 'Cookie Policy',
  description: 'Saut Cookie Policy. Learn what cookies we use, why, and how to manage them.',
  alternates: { canonical: 'https://www.saut.app/cookies' },
}

const h2 = 'text-[22px] font-semibold text-text mt-12 mb-4'
const h3 = 'text-[17px] font-semibold text-text mt-8 mb-3'
const p = 'text-[15px] leading-[1.85] text-text-secondary'

export default function CookiePolicyPage() {
  return (
    <div className="bg-bg min-h-screen">
      <MinimalNav />
      <main className="mx-auto max-w-[720px] px-5 pt-12 pb-32">
        <h1 className="text-[32px] font-bold text-text">Cookie Policy</h1>
        <p className="text-[13px] text-text-secondary mt-2 mb-10">Effective date: February 23, 2026</p>

        <div className={`${p} space-y-5`}>
          <p>
            This Cookie Policy explains how Saut Technologies Ltd. (&ldquo;Saut,&rdquo; &ldquo;we,&rdquo; &ldquo;us,&rdquo; or &ldquo;our&rdquo;) uses cookies and similar tracking technologies when you visit or use the Saut platform at saut.app, its subdomains, and related services (the &ldquo;Service&rdquo;). This policy should be read together with our <Link href="/privacy" className="text-accent underline underline-offset-2">Privacy Policy</Link> and <Link href="/terms" className="text-accent underline underline-offset-2">Terms of Service</Link>.
          </p>
        </div>

        <h2 className={h2}>1. What Are Cookies?</h2>
        <div className={`${p} space-y-4`}>
          <p>
            Cookies are small text files that are placed on your device (computer, tablet, or mobile phone) when you visit a website. They are widely used to make websites work efficiently, provide a better user experience, and supply information to the site operators. Cookies can be &ldquo;persistent&rdquo; (remaining on your device until they expire or you delete them) or &ldquo;session&rdquo; (deleted when you close your browser).
          </p>
          <p>
            In addition to cookies, we may use similar technologies such as local storage and session storage (collectively referred to as &ldquo;cookies&rdquo; in this policy for convenience).
          </p>
        </div>

        <h2 className={h2}>2. Cookies We Use</h2>

        <h3 className={h3}>2.1 Strictly Necessary Cookies</h3>
        <div className={`${p} space-y-4`}>
          <p>
            These cookies are essential for the Service to function and cannot be disabled. They are typically set in response to actions you take, such as signing in, setting preferences, or filling out forms. Without these cookies, the Service cannot operate properly.
          </p>
          <div className="overflow-x-auto mt-4">
            <table className="w-full text-[13px] leading-relaxed">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left py-2 pr-4 text-text font-semibold">Cookie</th>
                  <th className="text-left py-2 pr-4 text-text font-semibold">Provider</th>
                  <th className="text-left py-2 pr-4 text-text font-semibold">Purpose</th>
                  <th className="text-left py-2 text-text font-semibold">Duration</th>
                </tr>
              </thead>
              <tbody className="text-text-secondary">
                <tr className="border-b border-border/50">
                  <td className="py-2 pr-4 font-mono text-[12px]">__session</td>
                  <td className="py-2 pr-4">Clerk</td>
                  <td className="py-2 pr-4">Authenticated session management</td>
                  <td className="py-2">Session</td>
                </tr>
                <tr className="border-b border-border/50">
                  <td className="py-2 pr-4 font-mono text-[12px]">__client_uat</td>
                  <td className="py-2 pr-4">Clerk</td>
                  <td className="py-2 pr-4">Client-side authentication state</td>
                  <td className="py-2">1 year</td>
                </tr>
                <tr className="border-b border-border/50">
                  <td className="py-2 pr-4 font-mono text-[12px]">__clerk_db_jwt</td>
                  <td className="py-2 pr-4">Clerk</td>
                  <td className="py-2 pr-4">Secure token for session verification</td>
                  <td className="py-2">Session</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <h3 className={h3}>2.2 Analytics Cookies</h3>
        <div className={`${p} space-y-4`}>
          <p>
            These cookies help us understand how visitors interact with the Service by collecting and reporting information anonymously. They allow us to measure traffic, identify popular features, and improve the user experience. Analytics cookies are only set with your consent where required by law.
          </p>
          <p>
            We currently use minimal analytics and do not employ third-party analytics services such as Google Analytics. If we introduce analytics cookies in the future, we will update this policy and provide appropriate consent mechanisms for users in jurisdictions that require them (including the EEA, UK, and Switzerland).
          </p>
        </div>

        <h3 className={h3}>2.3 Cookies We Do NOT Use</h3>
        <div className={`${p} space-y-4`}>
          <p>
            Saut does not use:
          </p>
          <ul className="list-disc pl-6 space-y-2">
            <li><strong className="text-text">Advertising or marketing cookies</strong> — we do not serve ads or track you for advertising purposes</li>
            <li><strong className="text-text">Third-party tracking pixels</strong> — we do not embed Facebook Pixel, Google Ads tags, or similar cross-site trackers</li>
            <li><strong className="text-text">Social media cookies</strong> — we do not embed social media widgets that set tracking cookies (we display social content via our own API, not via third-party embeds)</li>
          </ul>
        </div>

        <h2 className={h2}>3. How to Manage Cookies</h2>
        <div className={`${p} space-y-4`}>
          <p>
            You can control and manage cookies in several ways:
          </p>
          <p><strong className="text-text">Browser Settings.</strong> Most web browsers allow you to control cookies through their settings. You can typically find these settings in the &ldquo;Privacy&rdquo; or &ldquo;Security&rdquo; section of your browser&apos;s preferences. You can choose to block all cookies, accept all cookies, or be notified when a cookie is set. Note that blocking strictly necessary cookies will impair the functionality of the Service (e.g., you will not be able to sign in).</p>
          <p><strong className="text-text">Common browser cookie settings:</strong></p>
          <ul className="list-disc pl-6 space-y-2">
            <li><a href="https://support.google.com/chrome/answer/95647" className="text-accent" target="_blank" rel="noopener noreferrer">Google Chrome</a></li>
            <li><a href="https://support.mozilla.org/en-US/kb/cookies-information-websites-store-on-your-computer" className="text-accent" target="_blank" rel="noopener noreferrer">Mozilla Firefox</a></li>
            <li><a href="https://support.apple.com/guide/safari/manage-cookies-sfri11471" className="text-accent" target="_blank" rel="noopener noreferrer">Apple Safari</a></li>
            <li><a href="https://support.microsoft.com/en-us/microsoft-edge/delete-cookies-in-microsoft-edge-63947406-40ac-c3b8-57b9-2a946a29ae09" className="text-accent" target="_blank" rel="noopener noreferrer">Microsoft Edge</a></li>
          </ul>
          <p><strong className="text-text">Device Settings.</strong> Your mobile device may also provide settings to control cookies and tracking in your mobile browser or across apps.</p>
        </div>

        <h2 className={h2}>4. Local Storage and Session Storage</h2>
        <div className={`${p} space-y-4`}>
          <p>
            In addition to cookies, we use browser local storage and session storage to store preferences and enhance the user experience. These technologies function similarly to cookies but are managed differently by your browser. Local storage data persists until explicitly deleted, while session storage data is cleared when the browser tab is closed. You can clear local storage through your browser&apos;s developer tools or settings.
          </p>
        </div>

        <h2 className={h2}>5. Updates to This Cookie Policy</h2>
        <div className={`${p} space-y-4`}>
          <p>
            We may update this Cookie Policy from time to time to reflect changes in the cookies we use or for other operational, legal, or regulatory reasons. We will post the updated Cookie Policy on this page and update the &ldquo;Effective date.&rdquo; For material changes, we will provide reasonable advance notice.
          </p>
        </div>

        <h2 className={h2}>6. Contact Us</h2>
        <div className={`${p} space-y-4 mb-4`}>
          <p>If you have questions about our use of cookies or this Cookie Policy, please contact us:</p>
          <ul className="list-none space-y-1">
            <li>Email: <a href="mailto:support@saut.app" className="text-accent">support@saut.app</a></li>
            <li>Website: <a href="https://saut.app" className="text-accent">saut.app</a></li>
          </ul>
          <p>
            For more information about how we handle your personal data, please see our <Link href="/privacy" className="text-accent underline underline-offset-2">Privacy Policy</Link>.
          </p>
        </div>
      </main>
    </div>
  )
}
