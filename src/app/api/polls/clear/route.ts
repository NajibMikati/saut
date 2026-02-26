import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'

export async function POST(req: NextRequest): Promise<NextResponse> {
  const secret = req.headers.get('x-make-secret')
  if (secret !== process.env.MAKE_WEBHOOK_SECRET) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const supabase = createServiceClient()

  const { count } = await supabase
    .from('polls')
    .select('*', { count: 'exact', head: true })

  const { error } = await supabase
    .from('polls')
    .delete()
    .neq('id', '')

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({
    success: true,
    deleted: count ?? 0,
    message: `Deleted ${count ?? 0} polls and all related data (cascaded)`,
  })
}
