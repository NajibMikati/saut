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
export async function extractCountries(text: string): Promise<CountryInfo[]> {
  const COMMON_COUNTRIES: Record<string, string> = {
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
    'eu': 'EU', 'european union': 'EU',
  }

  const lower = text.toLowerCase()
  const codes = new Set<string>()

  for (const [keyword, code] of Object.entries(COMMON_COUNTRIES)) {
    if (lower.includes(keyword)) codes.add(code)
  }

  if (codes.size === 0) return []

  const results: CountryInfo[] = []
  for (const code of codes) {
    if (code === 'EU') {
      results.push({
        name: 'European Union',
        officialName: 'European Union',
        cca2: 'EU',
        cca3: 'EUR',
        flag: '🇪🇺',
        flagSvg: '',
        region: 'Europe',
        subregion: '',
        capital: 'Brussels',
        population: 447_000_000,
        languages: [],
      })
      continue
    }
    const country = await getCountryByCode(code)
    if (country) results.push(country)
  }

  return results
}
