import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'About Saut',
  description: 'Saut is a real-time sentiment intelligence platform that tracks and classifies public discourse across social media and news using AI.',
  alternates: {
    canonical: 'https://www.saut.app/about',
  },
}

export default function AboutLayout({ children }: { children: React.ReactNode }) {
  return children
}
