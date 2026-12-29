import { db } from '@/lib/db'
import { isCronAuthorized } from '@/lib/cron'
import { captureError } from '@/lib/log'

// Daily housekeeping: expired rate-limit counters and old play logs.
export async function GET(req: Request) {
  if (!isCronAuthorized(req)) return new Response('forbidden', { status: 403 })
  const { data, error } = await db.rpc('purge_old_data')
  if (error) {
    captureError(error, 'cron.maintenance')
    return new Response('failed', { status: 500 })
  }
  return Response.json({ ok: true, purged: data })
}
