import { NextRequest, NextResponse } from 'next/server'

export async function POST(req: NextRequest): Promise<NextResponse> {
  const body = await req.text()
  return NextResponse.json({
    rawBody: body,
    headers: Object.fromEntries(req.headers.entries()),
  })
}
