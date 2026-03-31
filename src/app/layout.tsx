import type { Metadata } from 'next'
import { ClerkProvider } from '@clerk/nextjs'
import { Geist, Geist_Mono, Noto_Sans_Arabic } from 'next/font/google'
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

export const metadata: Metadata = {
  title: 'SAUT — AI-Powered Social Polling',
  description: 'Turn any social conversation into a dynamic poll. Real-time opinion tracking from Reddit, X, and YouTube.',
  icons: {
    icon: '/favicon.png',
    apple: '/apple-icon.png',
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <ClerkProvider>
      <html lang="en" suppressHydrationWarning>
        <body className={`${geistSans.variable} ${geistMono.variable} ${notoArabic.variable} antialiased flex flex-col min-h-screen`}>
          {children}
          <ConditionalFooter />
        </body>
      </html>
    </ClerkProvider>
  )
}
