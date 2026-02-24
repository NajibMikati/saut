/**
 * IPGeolocation.io — resolve IP → country + flag emoji.
 * B2C: show country flags on polls.
 * B2B: region breakdowns (later).
 *
 * Docs: https://ipgeolocation.io/documentation.html
 * Free tier: 1,000 req/day, 30K/month
 */

import { flags } from './flags'

export interface GeoResult {
  ip: string
  country_code: string
  country_name: string
  country_flag: string   // emoji flag
  city: string
  region: string
  continent: string
  latitude: number
  longitude: number
}

const FLAG_OFFSET = 0x1F1E6 - 65 // 'A' = 65

function codeToEmoji(code: string): string {
  return [...code.toUpperCase()].map((c) => String.fromCodePoint(c.charCodeAt(0) + FLAG_OFFSET - 65 + 65)).join('')
}

export async function geolocateIp(ip?: string): Promise<GeoResult | null> {
  if (!flags.ipgeolocation) return null

  const key = process.env.IPGEOLOCATION_KEY!
  const url = ip
    ? `https://api.ipgeolocation.io/ipgeo?apiKey=${key}&ip=${ip}`
    : `https://api.ipgeolocation.io/ipgeo?apiKey=${key}`

  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(5000) })
    if (!res.ok) return null

    const data = await res.json() as Record<string, unknown>

    const countryCode = String(data.country_code2 ?? '')
    return {
      ip: String(data.ip ?? ''),
      country_code: countryCode,
      country_name: String(data.country_name ?? ''),
      country_flag: countryCode.length === 2 ? codeToEmoji(countryCode) : '',
      city: String(data.city ?? ''),
      region: String(data.state_prov ?? ''),
      continent: String(data.continent_name ?? ''),
      latitude: Number(data.latitude ?? 0),
      longitude: Number(data.longitude ?? 0),
    }
  } catch {
    return null
  }
}
