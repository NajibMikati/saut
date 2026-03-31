import { runPipelineForWorkspace } from '@/lib/pipeline/engine'

export const maxDuration = 120

export async function POST(req: Request) {
  const authHeader = req.headers.get('authorization')
  if (authHeader !== `Bearer ${process.env.PIPELINE_SECRET}`) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = await req.json().catch(() => ({}))
    const workspaceId = body.workspaceId || process.env.DEFAULT_WORKSPACE_ID
    if (!workspaceId) return Response.json({ error: 'No workspaceId' }, { status: 400 })
    const result = await runPipelineForWorkspace(workspaceId)
    return Response.json(result)
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : String(e)
    console.error('[Pipeline] Run failed:', msg)
    return Response.json({ error: msg }, { status: 500 })
  }
}
