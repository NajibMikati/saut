import { NextResponse } from 'next/server'
import { runPipelineForWorkspace } from '@/lib/pipeline/engine'
import { createServiceClient } from '@/lib/supabase/server'

export const maxDuration = 60

export async function POST(req: Request) {
  const secret = req.headers.get('x-trigger-secret')
  if (!process.env.MITAI_TRIGGER_SECRET) {
    return NextResponse.json(
      { error: 'MITAI_TRIGGER_SECRET not configured on server' },
      { status: 500 },
    )
  }
  if (secret !== process.env.MITAI_TRIGGER_SECRET) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  }

  const supabase = createServiceClient()

  const { data: mitai, error } = await supabase
    .from('workspaces')
    .select('id, org_name')
    .ilike('org_name', '%MITAI%')
    .single()

  if (error || !mitai) {
    return NextResponse.json(
      { error: 'mitai workspace not found', details: error?.message },
      { status: 404 },
    )
  }

  const startedAt = Date.now()
  try {
    const result = await runPipelineForWorkspace(mitai.id)
    return NextResponse.json({
      ok: true,
      workspace: mitai.org_name,
      workspace_id: mitai.id,
      elapsed_ms: Date.now() - startedAt,
      ...result,
    })
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    return NextResponse.json(
      { ok: false, error: msg, elapsed_ms: Date.now() - startedAt },
      { status: 500 },
    )
  }
}
