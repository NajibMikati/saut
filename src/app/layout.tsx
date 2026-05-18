import type { Metadata } from 'next'
import { ClerkProvider } from '@clerk/nextjs'
import { dark } from '@clerk/themes'
import { Geist, Geist_Mono, Noto_Sans_Arabic } from 'next/font/google'
import { Analytics } from '@vercel/analytics/next'
import { SpeedInsights } from '@vercel/speed-insights/next'
import { ConditionalFooter } from '@/components/layout/ConditionalFooter'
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
    images: [{ url: '/og-home.png', width: 1200, height: 630, alt: 'Saut — Real-Time Public Opinion Intelligence' }],
  },
  twitter: {
    card: 'summary_large_image',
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
  },
  verification: {},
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
        </head>
        <body className={`${geistSans.variable} ${geistMono.variable} ${notoArabic.variable} antialiased flex flex-col min-h-screen`}>
          {children}
          <ConditionalFooter />
          <Analytics />
          <SpeedInsights />
        </body>
      </html>
    </ClerkProvider>
  )
}
