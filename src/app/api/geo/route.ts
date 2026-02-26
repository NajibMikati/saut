import { NextRequest, NextResponse } from 'next/server'
import { geolocateIp } from '@/lib/apis'

const CONTINENT_TO_REGION: Record<string, string> = {
  'North America': 'North America',
  'South America': 'South America',
  'Europe': 'Europe',
  'Asia': 'Asia',
  'Africa': 'Africa',
  'Oceania': 'Oceania',
}

const MIDDLE_EAST_CODES = new Set([
  'AE', 'SA', 'IL', 'LB', 'EG', 'IQ', 'IR', 'JO', 'SY', 'YE',
  'QA', 'KW', 'OM', 'BH', 'PS', 'TR',
])

export async function GET(req: NextRequest): Promise<NextResponse> {
  const forwarded = req.headers.get('x-forwarded-for')
  const ip = forwarded?.split(',')[0]?.trim()

  const geo = await geolocateIp(ip || undefined)

  if (!geo) {
    return NextResponse.json({ country_code: '', country_flag: '', country_name: '', saut_region: '' })
  }

  let sautRegion = CONTINENT_TO_REGION[geo.continent] ?? 'Global'
  if (MIDDLE_EAST_CODES.has(geo.country_code)) sautRegion = 'Middle East'

  return NextResponse.json({
    country_code: geo.country_code,
    country_flag: geo.country_flag,
    country_name: geo.country_name,
    city: geo.city,
    region: geo.region,
    continent: geo.continent,
    saut_region: sautRegion,
  })
}
