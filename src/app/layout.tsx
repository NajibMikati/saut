import type { Metadata } from 'next'
import { ClerkProvider } from '@clerk/nextjs'
import { dark } from '@clerk/themes'
import { Geist, Geist_Mono, Noto_Sans_Arabic } from 'next/font/google'
import { ConditionalFooter } from '@/components/layout/ConditionalFooter'
import { CookieConsent } from '@/components/layout/CookieConsent'
import { GatedAnalytics } from '@/components/layout/GatedAnalytics'
import './globals.css'

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
})

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
})

const notoArabic = Noto_Sans_Arabic({
  variable: '--font-noto-arabic',
  subsets: ['arabic'],
  weight: ['400', '500', '600', '700'],
})

const SITE_URL = 'https://www.saut.app'

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'Saut — Real-Time Public Opinion Intelligence',
    template: '%s | Saut',
  },
  description: 'Know what the world thinks before it makes headlines. Saut uses AI to track and classify public discourse in real time — delivering structured sentiment intelligence to newsrooms, governments, and enterprises.',
  keywords: ['sentiment intelligence', 'public opinion', 'sentiment analysis', 'AI polling', 'real-time sentiment', 'social listening', 'opinion intelligence', 'voice tracking', 'saut'],
  authors: [{ name: 'Saut' }],
  creator: 'Saut',
  publisher: 'Saut',
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: SITE_URL,
    siteName: 'Saut',
    title: 'Saut — Real-Time Public Opinion Intelligence',
    description: 'Know what the world thinks before it makes headlines. AI-powered sentiment intelligence for teams and organizations.',
    images: [{ url: '/og-home.png', width: 2400, height: 1260, alt: 'Saut — Real-Time Public Opinion Intelligence' }],
  },
  twitter: {
    card: 'summary_large_image',
    site: '@sautapp',
    creator: '@sautapp',
    title: 'Saut — Real-Time Public Opinion Intelligence',
    description: 'AI-powered sentiment intelligence across social platforms and news sources.',
    images: ['/og-home.png'],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  icons: {
    icon: '/favicon.png',
    apple: '/apple-icon.png',
  },
  applicationName: 'Saut',
  alternates: {
    canonical: SITE_URL,
  },
  other: {
    'application-name': 'Saut',
    'apple-mobile-web-app-title': 'Saut',
    'msapplication-TileColor': '#FFFFFF',
    // Help Google pick the brand label in SERP. The "site name" feature
    // is algorithmic, but a well-formed WebSite JSON-LD (in <body> via
    // the script tag below) plus consistent OG `siteName` is what
    // Google looks for. See https://developers.google.com/search/docs/appearance/site-names
  },
  verification: {},
}

// Global JSON-LD for site identity. Renders on EVERY page so Google
// sees the canonical brand name "Saut" (not "saut.app") and the org
// metadata regardless of which URL the crawler lands on. Page-level
// scripts can add their own WebPage / BreadcrumbList nodes that
// reference these via @id.
const SITE_JSONLD = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebSite',
      '@id': `${SITE_URL}/#website`,
      name: 'Saut',
      alternateName: ['Saut App', 'SAUT'],
      url: SITE_URL,
      description: 'Real-time public opinion intelligence powered by AI.',
      publisher: { '@id': `${SITE_URL}/#organization` },
      inLanguage: 'en-US',
      potentialAction: {
        '@type': 'SearchAction',
        target: {
          '@type': 'EntryPoint',
          urlTemplate: `${SITE_URL}/poll/{search_term_string}`,
        },
        'query-input': 'required name=search_term_string',
      },
    },
    {
      '@type': 'Organization',
      '@id': `${SITE_URL}/#organization`,
      name: 'Saut',
      legalName: 'Saut',
      url: SITE_URL,
      logo: {
        '@type': 'ImageObject',
        url: `${SITE_URL}/logo-black@3x.png`,
        width: 512,
        height: 512,
      },
      image: `${SITE_URL}/logo-black@3x.png`,
      description: 'Real-time public opinion intelligence',
      contactPoint: [
        {
          '@type': 'ContactPoint',
          email: 'sales@saut.app',
          contactType: 'sales',
          areaServed: 'Worldwide',
          availableLanguage: ['English'],
        },
        {
          '@type': 'ContactPoint',
          email: 'press@saut.app',
          contactType: 'press',
          areaServed: 'Worldwide',
          availableLanguage: ['English'],
        },
      ],
      sameAs: [],
    },
  ],
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <ClerkProvider
      appearance={{
        baseTheme: dark,
        variables: {
          colorPrimary: '#16A34A',
          colorBackground: '#09090B',
          colorInputBackground: '#18181B',
          colorInputText: '#FAFAFA',
          colorText: '#FAFAFA',
          colorTextSecondary: '#A1A1AA',
          colorDanger: '#EF4444',
          borderRadius: '0.5rem',
          fontFamily: 'Inter, system-ui, sans-serif',
          fontSize: '14px',
        },
        elements: {
          card: 'shadow-none border border-[#27272A]',
          headerTitle: 'text-[20px] font-semibold',
          headerSubtitle: 'text-[14px] text-[#A1A1AA]',
          socialButtonsBlockButton: 'border-[#27272A] hover:bg-[#18181B] transition-colors',
          formButtonPrimary: 'bg-[#16A34A] hover:bg-[#15803D] text-white font-medium shadow-none',
          formFieldInput: 'border-[#27272A] bg-[#18181B] focus:border-[#16A34A] focus:ring-1 focus:ring-[#16A34A]',
          footerActionLink: 'text-[#16A34A] hover:text-[#15803D]',
          identityPreviewEditButton: 'text-[#16A34A]',
          userButtonPopoverCard: 'border border-[#27272A] shadow-lg',
          userButtonPopoverActionButton: 'hover:bg-[#18181B]',
        },
      }}
    >
      <html lang="en" suppressHydrationWarning>
        <head>
          {/* Theme sync. Toggles the `.dark` class on <html> based on the
              OS color scheme. We re-sync on every signal that can change
              the desired state without a fresh document load:
                - initial load (synchronous, before paint)
                - matchMedia 'change' (OS-level toggle while tab is open)
                - 'pageshow' with e.persisted=true (bfcache back/forward)
                - 'visibilitychange' (tab re-focused — OS may have flipped
                  while we were hidden, and matchMedia 'change' doesn't
                  always fire on background tabs)
              Older Safari only exposes addListener/removeListener on
              MediaQueryList — fallback included. */}
          <script
            dangerouslySetInnerHTML={{
              __html: `(function(){function s(){try{document.documentElement.classList.toggle('dark',window.matchMedia('(prefers-color-scheme:dark)').matches)}catch(e){}}s();try{var m=window.matchMedia('(prefers-color-scheme:dark)');if(m.addEventListener)m.addEventListener('change',s);else if(m.addListener)m.addListener(s)}catch(e){}window.addEventListener('pageshow',function(e){if(e.persisted)s()});document.addEventListener('visibilitychange',function(){if(!document.hidden)s()})})()`,
            }}
          />
          {/* Site-wide JSON-LD (WebSite + Organization). Loaded on every
              route so the brand name "Saut" is reinforced regardless of
              which page Google crawls first. */}
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(SITE_JSONLD) }}
          />
        </head>
        <body className={`${geistSans.variable} ${geistMono.variable} ${notoArabic.variable} antialiased flex flex-col min-h-screen`}>
          {children}
          <ConditionalFooter />
          <CookieConsent />
          <GatedAnalytics />
        </body>
      </html>
    </ClerkProvider>
  )
}
