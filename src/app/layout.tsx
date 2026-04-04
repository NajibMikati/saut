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
  description: 'Track real-time public opinion on politics, tech, sports, and culture. AI-powered analysis of voices from X, Reddit, YouTube, and news sources.',
  keywords: ['public opinion', 'polls', 'sentiment analysis', 'AI polling', 'real-time polls', 'social listening', 'opinion intelligence', 'saut'],
  authors: [{ name: 'Saut' }],
  creator: 'Saut',
  publisher: 'Saut',
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: SITE_URL,
    siteName: 'Saut',
    title: 'Saut — Real-Time Public Opinion Intelligence',
    description: 'Track real-time public opinion on politics, tech, sports, and culture. AI-powered analysis from X, Reddit, YouTube, and news.',
    images: [{ url: '/og-template.png', width: 1200, height: 630, alt: 'Saut — Public Opinion Intelligence' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Saut — Real-Time Public Opinion Intelligence',
    description: 'AI-powered opinion tracking across social media and news.',
    images: ['/og-template.png'],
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
  alternates: {
    canonical: SITE_URL,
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
          <script
            dangerouslySetInnerHTML={{
              __html: `(function(){try{if(window.matchMedia('(prefers-color-scheme:dark)').matches)document.documentElement.classList.add('dark');window.matchMedia('(prefers-color-scheme:dark)').addEventListener('change',function(e){document.documentElement.classList.toggle('dark',e.matches)})}catch(e){}})()`,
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
