import type { Metadata } from 'next'
import { getAllPolls, getAllOptions } from '@/lib/poll-store'
import { createServiceClient } from '@/lib/supabase/server'
import { HomeClient } from './client'

export const revalidate = 60

export const metadata: Metadata = {
  title: 'Saut — Real-Time Public Opinion Intelligence',
  description: 'Know what the world thinks before it makes headlines. Saut uses AI to track and classify public discourse in real time — delivering structured sentiment intelligence to newsrooms, governments, and enterprises.',
  alternates: {
    canonical: 'https://www.saut.app',
  },
  openGraph: {
    title: 'Saut — Real-Time Public Opinion Intelligence',
    description: 'Know what the world thinks before it makes headlines. Saut uses AI to track and classify public discourse in real time — delivering structured sentiment intelligence to newsrooms, governments, and enterprises.',
    url: 'https://www.saut.app',
    siteName: 'Saut',
    images: [{ url: 'https://www.saut.app/og-home.png', width: 2400, height: 1260 }],
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Saut — Real-Time Public Opinion Intelligence',
    description: 'Know what the world thinks before it makes headlines. Saut uses AI to track and classify public discourse in real time — delivering structured sentiment intelligence to newsrooms, governments, and enterprises.',
    images: ['https://www.saut.app/og-home.png'],
  },
}

const jsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebPage',
      '@id': 'https://www.saut.app/#webpage',
      url: 'https://www.saut.app',
      name: 'Saut — Real-Time Public Opinion Intelligence',
      description: 'Know what the world thinks before it makes headlines. AI-powered sentiment intelligence across social platforms and news sources.',
      isPartOf: { '@id': 'https://www.saut.app/#website' },
      about: { '@id': 'https://www.saut.app/#organization' },
      inLanguage: 'en-US',
    },
    {
      '@type': 'WebApplication',
      '@id': 'https://www.saut.app/#app',
      name: 'Saut',
      url: 'https://www.saut.app',
      description: 'Real-time public opinion intelligence. AI-powered sentiment tracking across social platforms.',
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'Web',
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'USD',
      },
    },
  ],
}

export default async function HomePage(): Promise<React.ReactElement> {
  const supabase = createServiceClient()
  const [polls, options] = await Promise.all([getAllPolls(), getAllOptions()])

  const pollIds = polls.map(p => p.id)
  const voiceMeta: Record<string, { count: number; latestVoice: string | null }> = {}
  for (let i = 0; i < pollIds.length; i += 50) {
    const batch = pollIds.slice(i, i + 50)
    const { data } = await supabase
      .rpc('get_voice_meta', { p_poll_ids: batch })
    for (const row of (data ?? []) as { poll_id: string; cnt: number; latest: string | null }[]) {
      voiceMeta[row.poll_id] = { count: row.cnt, latestVoice: row.latest }
    }
  }

  if (Object.keys(voiceMeta).length === 0) {
    for (let i = 0; i < pollIds.length; i += 50) {
      const batch = pollIds.slice(i, i + 50)
      const { data } = await supabase
        .from('poll_voices')
        .select('poll_id, posted_at')
        .in('poll_id', batch)
        .order('posted_at', { ascending: false })
      for (const row of data ?? []) {
        if (!voiceMeta[row.poll_id]) {
          voiceMeta[row.poll_id] = { count: 0, latestVoice: row.posted_at }
        }
        voiceMeta[row.poll_id]!.count++
      }
    }
  }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <HomeClient polls={polls} options={options} voiceMeta={voiceMeta} userTier="free" />
    </>
  )
}
