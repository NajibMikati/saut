/**
 * Feature flags — each API is auto-enabled when its env key is set.
 * Import this anywhere to check what's available at runtime.
 */

export const flags = {
  get ipgeolocation() { return !!process.env.IPGEOLOCATION_KEY },
  get newsdata() { return !!process.env.NEWSDATA_KEY },
  get worldnews() { return !!process.env.WORLDNEWS_KEY },
  get assemblyai() { return !!process.env.ASSEMBLYAI_KEY },
  get sociavault() { return !!process.env.SOCIAVAULT_KEY },
  get newsapi() { return !!process.env.NEWSAPI_KEY },
  get openai() { return !!process.env.OPENAI_API_KEY },
  get apidirect() { return !!process.env.API_DIRECT_KEY },
  get unsplash() { return !!process.env.UNSPLASH_ACCESS_KEY },
  get pexels() { return !!process.env.PEXELS_API_KEY },
  get finfeed() { return true }, // Kalshi + Polymarket are always free
} as const

export type ApiFlag = keyof typeof flags

export function enabledApis(): ApiFlag[] {
  return (Object.keys(flags) as ApiFlag[]).filter((k) => flags[k])
}
