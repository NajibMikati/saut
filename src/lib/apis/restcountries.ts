/**
 * REST Countries API — free, no key required.
 * Provides country names, flags, regions for poll localization.
 * Docs: https://restcountries.com/
 */

export interface CountryInfo {
  name: string
  officialName: string
  cca2: string
  cca3: string
  flag: string       // emoji flag
  flagSvg: string    // SVG URL
  region: string
  subregion: string
  capital: string
  population: number
  languages: string[]
}

interface RestCountryResponse {
  name: { common: string; official: string }
  cca2: string
  cca3: string
  flag: string
  flags: { svg: string; png: string }
  region: string
  subregion: string
  capital?: string[]
  population: number
  languages?: Record<string, string>
}

function mapCountry(c: RestCountryResponse): CountryInfo {
  return {
    name: c.name.common,
    officialName: c.name.official,
    cca2: c.cca2,
    cca3: c.cca3,
    flag: c.flag,
    flagSvg: c.flags.svg,
    region: c.region,
    subregion: c.subregion ?? '',
    capital: c.capital?.[0] ?? '',
    population: c.population,
    languages: c.languages ? Object.values(c.languages) : [],
  }
}

const cache = new Map<string, CountryInfo>()

export async function getCountryByCode(code: string): Promise<CountryInfo | null> {
  const key = code.toUpperCase()
  if (cache.has(key)) return cache.get(key)!

  try {
    const res = await fetch(
      `https://restcountries.com/v3.1/alpha/${encodeURIComponent(key)}?fields=name,cca2,cca3,flag,flags,region,subregion,capital,population,languages`,
      { signal: AbortSignal.timeout(5000) },
    )
    if (!res.ok) return null
    const data = (await res.json()) as RestCountryResponse | RestCountryResponse[]
    const country = Array.isArray(data) ? data[0] : data
    if (!country) return null
    const info = mapCountry(country)
    cache.set(key, info)
    return info
  } catch {
    return null
  }
}

export async function getCountryByName(name: string): Promise<CountryInfo | null> {
  const cached = [...cache.values()].find(
    (c) => c.name.toLowerCase() === name.toLowerCase() || c.officialName.toLowerCase() === name.toLowerCase(),
  )
  if (cached) return cached

  try {
    const res = await fetch(
      `https://restcountries.com/v3.1/name/${encodeURIComponent(name)}?fields=name,cca2,cca3,flag,flags,region,subregion,capital,population,languages`,
      { signal: AbortSignal.timeout(5000) },
    )
    if (!res.ok) return null
    const data = (await res.json()) as RestCountryResponse[]
    if (!data[0]) return null
    const info = mapCountry(data[0])
    cache.set(info.cca2, info)
    return info
  } catch {
    return null
  }
}

/**
 * Extract country names from a poll question and resolve them.
 * Returns array of country info for mentioned countries.
 */
const KEYWORD_TO_CODE: Record<string, string> = {
  'us': 'US', 'usa': 'US', 'united states': 'US', 'america': 'US',
  'uk': 'GB', 'britain': 'GB', 'united kingdom': 'GB', 'england': 'GB',
  'china': 'CN', 'russia': 'RU', 'india': 'IN', 'japan': 'JP',
  'germany': 'DE', 'france': 'FR', 'brazil': 'BR', 'canada': 'CA',
  'australia': 'AU', 'mexico': 'MX', 'south korea': 'KR', 'korea': 'KR',
  'italy': 'IT', 'spain': 'ES', 'iran': 'IR', 'turkey': 'TR',
  'saudi arabia': 'SA', 'nigeria': 'NG', 'israel': 'IL', 'ukraine': 'UA',
  'pakistan': 'PK', 'indonesia': 'ID', 'egypt': 'EG', 'taiwan': 'TW',
  'philippines': 'PH', 'vietnam': 'VN', 'thailand': 'TH', 'poland': 'PL',
  'argentina': 'AR', 'colombia': 'CO', 'south africa': 'ZA', 'kenya': 'KE',
  'palestine': 'PS', 'syria': 'SY', 'iraq': 'IQ', 'yemen': 'YE',
  'lebanon': 'LB', 'jordan': 'JO', 'qatar': 'QA', 'kuwait': 'KW',
  'bahrain': 'BH', 'oman': 'OM', 'uae': 'AE', 'morocco': 'MA',
  'tunisia': 'TN', 'algeria': 'DZ', 'libya': 'LY', 'sudan': 'SD',
  'ethiopia': 'ET', 'ghana': 'GH', 'tanzania': 'TZ',
  'eu': 'EU', 'european union': 'EU',
}

const STATIC_COUNTRIES: Record<string, { name: string; flag: string }> = {
  US: { name: 'United States', flag: '🇺🇸' }, GB: { name: 'United Kingdom', flag: '🇬🇧' },
  CN: { name: 'China', flag: '🇨🇳' }, RU: { name: 'Russia', flag: '🇷🇺' },
  IN: { name: 'India', flag: '🇮🇳' }, JP: { name: 'Japan', flag: '🇯🇵' },
  DE: { name: 'Germany', flag: '🇩🇪' }, FR: { name: 'France', flag: '🇫🇷' },
  BR: { name: 'Brazil', flag: '🇧🇷' }, CA: { name: 'Canada', flag: '🇨🇦' },
  AU: { name: 'Australia', flag: '🇦🇺' }, MX: { name: 'Mexico', flag: '🇲🇽' },
  KR: { name: 'South Korea', flag: '🇰🇷' }, IT: { name: 'Italy', flag: '🇮🇹' },
  ES: { name: 'Spain', flag: '🇪🇸' }, IR: { name: 'Iran', flag: '🇮🇷' },
  TR: { name: 'Turkey', flag: '🇹🇷' }, SA: { name: 'Saudi Arabia', flag: '🇸🇦' },
  NG: { name: 'Nigeria', flag: '🇳🇬' }, IL: { name: 'Israel', flag: '🇮🇱' },
  UA: { name: 'Ukraine', flag: '🇺🇦' }, PK: { name: 'Pakistan', flag: '🇵🇰' },
  ID: { name: 'Indonesia', flag: '🇮🇩' }, EG: { name: 'Egypt', flag: '🇪🇬' },
  TW: { name: 'Taiwan', flag: '🇹🇼' }, PH: { name: 'Philippines', flag: '🇵🇭' },
  VN: { name: 'Vietnam', flag: '🇻🇳' }, TH: { name: 'Thailand', flag: '🇹🇭' },
  PL: { name: 'Poland', flag: '🇵🇱' }, AR: { name: 'Argentina', flag: '🇦🇷' },
  CO: { name: 'Colombia', flag: '🇨🇴' }, ZA: { name: 'South Africa', flag: '🇿🇦' },
  KE: { name: 'Kenya', flag: '🇰🇪' }, PS: { name: 'Palestine', flag: '🇵🇸' },
  SY: { name: 'Syria', flag: '🇸🇾' }, IQ: { name: 'Iraq', flag: '🇮🇶' },
  YE: { name: 'Yemen', flag: '🇾🇪' }, LB: { name: 'Lebanon', flag: '🇱🇧' },
  JO: { name: 'Jordan', flag: '🇯🇴' }, QA: { name: 'Qatar', flag: '🇶🇦' },
  KW: { name: 'Kuwait', flag: '🇰🇼' }, BH: { name: 'Bahrain', flag: '🇧🇭' },
  OM: { name: 'Oman', flag: '🇴🇲' }, AE: { name: 'UAE', flag: '🇦🇪' },
  MA: { name: 'Morocco', flag: '🇲🇦' }, TN: { name: 'Tunisia', flag: '🇹🇳' },
  DZ: { name: 'Algeria', flag: '🇩🇿' }, LY: { name: 'Libya', flag: '🇱🇾' },
  SD: { name: 'Sudan', flag: '🇸🇩' }, ET: { name: 'Ethiopia', flag: '🇪🇹' },
  GH: { name: 'Ghana', flag: '🇬🇭' }, TZ: { name: 'Tanzania', flag: '🇹🇿' },
  EU: { name: 'European Union', flag: '🇪🇺' },
}

export function extractCountriesSync(text: string): { name: string; flag: string; cca2: string }[] {
  const lower = text.toLowerCase()
  const codes = new Set<string>()
  for (const [kw, code] of Object.entries(KEYWORD_TO_CODE)) {
    if (lower.includes(kw)) codes.add(code)
  }
  const results: { name: string; flag: string; cca2: string }[] = []
  for (const code of codes) {
    const c = STATIC_COUNTRIES[code]
    if (c) results.push({ name: c.name, flag: c.flag, cca2: code })
  }
  return results
}

export async function extractCountries(text: string): Promise<CountryInfo[]> {
  return extractCountriesSync(text).map(c => ({
    name: c.name,
    officialName: c.name,
    cca2: c.cca2,
    cca3: '',
    flag: c.flag,
    flagSvg: '',
    region: '',
    subregion: '',
    capital: '',
    population: 0,
    languages: [],
  }))
}
