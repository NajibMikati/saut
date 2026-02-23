import Link from 'next/link'
import { Logo } from './Logo'

const PRODUCT_LINKS = [
  { label: 'Trending', href: '/' },
  { label: 'Categories', href: '/' },
  { label: 'Create a Poll', href: '/create' },
  { label: 'API', href: '/api' },
]

const ENTERPRISE_LINKS = [
  { label: 'Overview', href: '/enterprise' },
  { label: 'Government', href: '/enterprise/government' },
  { label: 'Media', href: '/enterprise/media' },
  { label: 'Pricing', href: '/enterprise/pricing' },
  { label: 'Contact Sales', href: '/enterprise/contact' },
]

const COMPANY_LINKS = [
  { label: 'About', href: '/about' },
  { label: 'Blog', href: '/blog' },
  { label: 'Careers', href: '/careers' },
  { label: 'Privacy Policy', href: '/privacy' },
  { label: 'Terms', href: '/terms' },
]

export function Footer(): React.ReactElement {
  return (
    <footer className="mt-auto" style={{ backgroundColor: '#111111', paddingTop: 64, paddingBottom: 32 }}>
      <div className="mx-auto max-w-[1200px] px-6">
        <div className="grid grid-cols-2 gap-8 sm:grid-cols-4">
          {/* Saut */}
          <div className="col-span-2 sm:col-span-1">
            <Logo variant="full" className="brightness-0 invert" />
            <p className="mt-3 text-[13px] leading-relaxed" style={{ color: '#9CA3AF' }}>
              Real-time public opinion, powered by the crowd.
            </p>
            <div className="mt-4 flex items-center gap-3">
              <a
                href="https://x.com/saut"
                target="_blank"
                rel="noopener noreferrer"
                className="transition-opacity hover:opacity-70"
                aria-label="X (Twitter)"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="#9CA3AF">
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                </svg>
              </a>
              <a
                href="https://linkedin.com/company/saut"
                target="_blank"
                rel="noopener noreferrer"
                className="transition-opacity hover:opacity-70"
                aria-label="LinkedIn"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="#9CA3AF">
                  <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
                </svg>
              </a>
            </div>
          </div>

          {/* Product */}
          <div>
            <h4 className="text-[12px] font-semibold uppercase tracking-wider mb-4" style={{ color: '#FFFFFF' }}>
              Product
            </h4>
            <ul className="space-y-2.5">
              {PRODUCT_LINKS.map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    className="text-[13px] transition-colors hover:text-white"
                    style={{ color: '#9CA3AF' }}
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Enterprise */}
          <div>
            <h4 className="text-[12px] font-semibold uppercase tracking-wider mb-4" style={{ color: '#FFFFFF' }}>
              Enterprise
            </h4>
            <ul className="space-y-2.5">
              {ENTERPRISE_LINKS.map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    className="text-[13px] transition-colors hover:text-white"
                    style={{ color: '#9CA3AF' }}
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Company */}
          <div>
            <h4 className="text-[12px] font-semibold uppercase tracking-wider mb-4" style={{ color: '#FFFFFF' }}>
              Company
            </h4>
            <ul className="space-y-2.5">
              {COMPANY_LINKS.map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    className="text-[13px] transition-colors hover:text-white"
                    style={{ color: '#9CA3AF' }}
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-12 pt-6" style={{ borderTop: '1px solid #222222' }}>
          <p className="text-[12px]" style={{ color: '#6B7280' }}>
            &copy; 2026 Saut. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  )
}
