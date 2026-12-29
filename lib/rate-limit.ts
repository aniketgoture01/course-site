import 'server-only'
import { db } from '@/lib/db'

// Primary store: Postgres (`rate_limit_hit`), shared by every server instance.
// If the database call itself fails we fall back to an in-memory window, so a
// database blip never locks everyone out of logging in.
const hits = new Map<string, number[]>()

function memoryLimit(key: string, max: number, windowMs: number): boolean {
  const now = Date.now()
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs)
  if (recent.length >= max) {
    hits.set(key, recent)
    return false
  }
  recent.push(now)
  hits.set(key, recent)
  if (hits.size > 5000) {
    for (const [k, v] of hits) if (!v.some((t) => now - t < windowMs)) hits.delete(k)
  }
  return true
}

/** Returns true if the action is allowed. */
export async function rateLimit(key: string, max: number, windowMs: number): Promise<boolean> {
  try {
    const { data, error } = await db.rpc('rate_limit_hit', {
      p_key: key, p_max: max, p_window_seconds: Math.ceil(windowMs / 1000),
    })
    if (!error && typeof data === 'boolean') return data
    console.error('[rate-limit] database check failed, using memory:', error?.message)
  } catch (err) {
    console.error('[rate-limit] database unreachable, using memory:', err)
  }
  return memoryLimit(key, max, windowMs)
}

export function clientIp(h: Headers): string {
  return h.get('x-forwarded-for')?.split(',')[0]?.trim() || h.get('x-real-ip') || 'unknown'
}
