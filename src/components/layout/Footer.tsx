import Link from 'next/link'
import { Logo } from './Logo'

/**
 * Footer structure follows the YC-company convention used by Linear,
 * Vercel, Stripe, and Notion: a wide brand block, then small focused
 * link columns. Company groups About + Signal + Press so the editorial
 * surface area is in one logical place. Press and Signal each have
 * their own routes (/press, /signal) — they're listed under Company
 * the way Stripe lists "Stripe Press" or Vercel lists "Press" and
 * "Changelog" together.
 */
const PRODUCT_LINKS = [
  { label: 'Trending', href: '/' },
  { label: 'Categories', href: '/' },
  { label: 'Create a Poll', href: '/create' },
]

const ENTERPRISE_LINKS = [
  { label: 'Overview', href: '/enterprise' },
  { label: 'Security', href: '/security' },
  { label: 'Contact Sales', href: '/enterprise/contact' },
]

const COMPANY_LINKS = [
  { label: 'About', href: '/about' },
  { label: 'Signal', href: '/signal' },
  { label: 'Press', href: '/press' },
]

const LEGAL_LINKS = [
  { label: 'Terms', href: '/terms' },
  { label: 'Privacy', href: '/privacy' },
  { label: 'Cookies', href: '/cookies' },
]

function FooterColumn({ title, links }: { title: string; links: { label: string; href: string }[] }) {
  return (
    <div>
      <h4 className="text-[12px] font-semibold uppercase tracking-[0.06em] mb-4" style={{ color: '#F3F4F6' }}>{title}</h4>
      <ul className="space-y-2.5">
        {links.map((link) => (
          <li key={link.label}>
            <Link href={link.href} className="text-[13px] transition-colors hover:text-white" style={{ color: '#9CA3AF' }}>{link.label}</Link>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function Footer(): React.ReactElement {
  return (
    <footer className="mt-auto" style={{ backgroundColor: '#0A0A0A', paddingTop: 72, paddingBottom: 32 }}>
      <div className="mx-auto max-w-[1200px] px-6">
        <div className="grid grid-cols-2 gap-y-10 gap-x-8 sm:grid-cols-6 sm:gap-y-0">
          {/* Brand block — col-span-2 keeps the logo and tagline
              breathing wider than the link columns, the way Linear and
              Stripe lay theirs out. */}
          <div className="col-span-2 sm:col-span-2 sm:pr-12">
            <Logo variant="full" className="brightness-0 invert" />
            <p className="mt-4 text-[13px] leading-relaxed max-w-[280px]" style={{ color: '#9CA3AF' }}>
              Real-time public opinion, powered by the crowd.
            </p>
            <div className="mt-5 flex items-center gap-3">
              <a href="https://x.com/saut" target="_blank" rel="noopener noreferrer" className="transition-opacity hover:opacity-70" aria-label="X (Twitter)">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="#9CA3AF"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" /></svg>
              </a>
              <a href="https://linkedin.com/company/saut" target="_blank" rel="noopener noreferrer" className="transition-opacity hover:opacity-70" aria-label="LinkedIn">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="#9CA3AF"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" /></svg>
              </a>
            </div>
          </div>

          <FooterColumn title="Product" links={PRODUCT_LINKS} />
          <FooterColumn title="Enterprise" links={ENTERPRISE_LINKS} />
          <FooterColumn title="Company" links={COMPANY_LINKS} />
          <FooterColumn title="Legal" links={LEGAL_LINKS} />
        </div>

        <div className="mt-16 pt-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3" style={{ borderTop: '1px solid #1F1F1F' }}>
          <p className="text-[12px]" style={{ color: '#6B7280' }}>
            &copy; {new Date().getFullYear()} Saut. All rights reserved.
          </p>
          <div className="flex items-center gap-5">
            <Link href="/terms" className="text-[12px] transition-colors hover:text-white" style={{ color: '#6B7280' }}>Terms</Link>
            <Link href="/privacy" className="text-[12px] transition-colors hover:text-white" style={{ color: '#6B7280' }}>Privacy</Link>
            <Link href="/cookies" className="text-[12px] transition-colors hover:text-white" style={{ color: '#6B7280' }}>Cookies</Link>
          </div>
        </div>
      </div>
    </footer>
  )
}
