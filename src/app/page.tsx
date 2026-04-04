import { getAllPolls, getAllOptions } from '@/lib/poll-store'
import { createServiceClient } from '@/lib/supabase/server'
import { HomeClient } from './client'

export const dynamic = 'force-dynamic'

const jsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebSite',
      '@id': 'https://www.saut.app/#website',
      url: 'https://www.saut.app',
      name: 'Saut',
      description: 'Real-time public opinion intelligence powered by AI.',
      potentialAction: {
        '@type': 'SearchAction',
        target: 'https://www.saut.app/?q={search_term_string}',
        'query-input': 'required name=search_term_string',
      },
    },
    {
      '@type': 'Organization',
      '@id': 'https://www.saut.app/#organization',
      name: 'Saut',
      url: 'https://www.saut.app',
      logo: {
        '@type': 'ImageObject',
        url: 'https://www.saut.app/icon-black.png',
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
