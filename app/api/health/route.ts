import { db } from '@/lib/db'
import { appEnv } from '@/lib/app-env'

// For uptime monitors. Reveals nothing beyond "up or down".
export const dynamic = 'force-dynamic'

export async function GET() {
  const { error } = await db.from('courses').select('id').limit(1)
  const ok = !error
  return Response.json(
    { ok, env: appEnv(), time: new Date().toISOString() },
    { status: ok ? 200 : 503, headers: { 'Cache-Control': 'no-store' } }
  )
}
