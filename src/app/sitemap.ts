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

  const now = new Date()

  /* Marketing surface — every public route Google should index.
     Priority ordered so the homepage and enterprise page (the two
     surfaces we most want as sitelinks) come first. */
  const staticEntries: MetadataRoute.Sitemap = [
    { url: SITE_URL,                        priority: 1.0, changeFrequency: 'daily',   lastModified: now },
    { url: `${SITE_URL}/enterprise`,        priority: 0.9, changeFrequency: 'weekly',  lastModified: now },
    { url: `${SITE_URL}/enterprise/contact`,priority: 0.8, changeFrequency: 'monthly', lastModified: now },
    { url: `${SITE_URL}/signal`,            priority: 0.8, changeFrequency: 'daily',   lastModified: now },
    { url: `${SITE_URL}/about`,             priority: 0.7, changeFrequency: 'monthly', lastModified: now },
    { url: `${SITE_URL}/press`,             priority: 0.6, changeFrequency: 'monthly', lastModified: now },
    { url: `${SITE_URL}/security`,          priority: 0.5, changeFrequency: 'yearly',  lastModified: now },
    { url: `${SITE_URL}/privacy`,           priority: 0.4, changeFrequency: 'yearly',  lastModified: now },
    { url: `${SITE_URL}/terms`,             priority: 0.4, changeFrequency: 'yearly',  lastModified: now },
    { url: `${SITE_URL}/cookies`,           priority: 0.3, changeFrequency: 'yearly',  lastModified: now },
  ]

  return [...staticEntries, ...pollEntries]
}
