import { runPipeline } from '@/lib/pipeline/run-pipeline'

export const maxDuration = 300

export async function POST(req: Request) {
  const authHeader = req.headers.get('authorization')
  if (authHeader !== `Bearer ${process.env.PIPELINE_SECRET}`) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const result = await runPipeline()
    return Response.json(result)
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : String(e)
    console.error('[Pipeline] Run failed:', msg)
    return Response.json({ error: msg }, { status: 500 })
  }
}
