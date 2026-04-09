import type { Metadata } from 'next'
import { getAllPolls, getAllOptions } from '@/lib/poll-store'
import { createServiceClient } from '@/lib/supabase/server'
import { HomeClient } from './client'

export const revalidate = 60

export const metadata: Metadata = {
  title: 'Saut — Real-Time Public Opinion Intelligence',
  description: 'Know what the world thinks before it makes headlines. Saut uses AI to track and classify public discourse in real time — delivering structured sentiment intelligence to newsrooms, governments, and enterprises.',
  openGraph: {
    title: 'Saut — Real-Time Public Opinion Intelligence',
    description: 'Know what the world thinks before it makes headlines. Saut uses AI to track and classify public discourse in real time — delivering structured sentiment intelligence to newsrooms, governments, and enterprises.',
    url: 'https://saut.app',
    siteName: 'Saut',
    images: [{ url: 'https://saut.app/og-home.png', width: 1200, height: 630 }],
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Saut — Real-Time Public Opinion Intelligence',
    description: 'Know what the world thinks before it makes headlines. Saut uses AI to track and classify public discourse in real time — delivering structured sentiment intelligence to newsrooms, governments, and enterprises.',
    images: ['https://saut.app/og-home.png'],
  },
}

const jsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebApplication',
      '@id': 'https://saut.app/#app',
      name: 'Saut',
      url: 'https://saut.app',
      description: 'Real-time public opinion intelligence. AI-powered sentiment tracking across social platforms.',
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'Web',
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'USD',
      },
    },
    {
      '@type': 'WebSite',
      '@id': 'https://saut.app/#website',
      name: 'Saut',
      alternateName: ['SAUT', 'Saut App'],
      url: 'https://saut.app',
      description: 'Real-time public opinion intelligence powered by AI.',
      potentialAction: {
        '@type': 'SearchAction',
        target: 'https://saut.app/poll/{search_term_string}',
        'query-input': 'required name=search_term_string',
      },
    },
    {
      '@type': 'Organization',
      '@id': 'https://saut.app/#organization',
      name: 'Saut',
      url: 'https://saut.app',
      logo: {
        '@type': 'ImageObject',
        url: 'https://saut.app/logo-black@3x.png',
      },
      description: 'Real-time public opinion intelligence',
      contactPoint: {
        '@type': 'ContactPoint',
        email: 'sales@saut.app',
        contactType: 'sales',
      },
      sameAs: [],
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
