import type { MetadataRoute } from 'next'
import { createServiceClient } from '@/lib/supabase/server'

const SITE_URL = 'https://www.saut.app'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const supabase = createServiceClient()
  const { data: polls } = await supabase
    .from('polls')
    .select('id, updated_at')
    .eq('status', 'active')
    .order('updated_at', { ascending: false })

  const pollEntries = (polls ?? []).map((poll) => ({
    url: `${SITE_URL}/poll/${poll.id}`,
    lastModified: new Date(poll.updated_at),
    changeFrequency: 'weekly' as const,
    priority: 0.5,
  }))

  return [
    {
      url: SITE_URL,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 1,
    },
    {
      url: `${SITE_URL}/enterprise`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.9,
    },
    {
      url: `${SITE_URL}/about`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    ...pollEntries,
  ]
}
