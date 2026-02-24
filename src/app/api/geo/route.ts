import { NextRequest, NextResponse } from 'next/server'
import { geolocateIp } from '@/lib/apis'

export async function GET(req: NextRequest): Promise<NextResponse> {
  const forwarded = req.headers.get('x-forwarded-for')
  const ip = forwarded?.split(',')[0]?.trim()

  const geo = await geolocateIp(ip || undefined)

  if (!geo) {
    return NextResponse.json({ country_code: '', country_flag: '', country_name: '' })
  }

  return NextResponse.json({
    country_code: geo.country_code,
    country_flag: geo.country_flag,
    country_name: geo.country_name,
    city: geo.city,
    region: geo.region,
    continent: geo.continent,
  })
}
