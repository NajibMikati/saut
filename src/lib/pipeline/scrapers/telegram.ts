import type { ScrapedPost } from '../types'
import type { CountryConfig } from '../country-config'
import { isMediaOrBot, isOpinionContent } from '../filters/account-filter'

export async function scrapeTelegram(
  country: string,
  keywords: string[],
  max = 15,
  cfg?: CountryConfig,
): Promise<ScrapedPost[]> {
  const posts: ScrapedPost[] = []
  const channels = cfg?.telegramChannels ?? []

  for (const ch of channels) {
    try {
      const r = await fetch(`https://t.me/s/${ch}`, {
        signal: AbortSignal.timeout(8000),
      })
      if (!r.ok) continue
      const html = await r.text()

      const blocks =
        html.match(
          /<div class="tgme_widget_message_text[^"]*"[^>]*>([\s\S]*?)<\/div>/g,
        ) || []

      for (const block of blocks.slice(-max)) {
        const text = block.replace(/<[^>]*>/g, '').trim()
        if (text.length < 30) continue
        if (!keywords.some((k) => text.toLowerCase().includes(k.toLowerCase())))
          continue
        if (isMediaOrBot(ch, ch)) continue
        if (!isOpinionContent(text)) continue
        const id = Buffer.from(text.slice(0, 50)).toString('base64').slice(0, 16)
        posts.push({
          externalId: `tg_${ch}_${id}`,
          platform: 'telegram',
          authorName: ch,
          authorHandle: `@${ch}`,
          content: text.slice(0, 1500),
          engagement: 0,
          externalUrl: `https://t.me/${ch}`,
          postedAt: new Date().toISOString(),
        })
      }
      await sleep(300)
    } catch (e) {
      console.error(`[TG] ${ch}:`, e)
    }
  }

  return posts
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
