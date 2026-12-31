import { cookies } from 'next/headers'
import { z } from 'zod'
import { db } from '@/lib/db'
import { getUser } from '@/lib/auth'
import { decideAccess, isComplete } from '@/lib/access'

const fail = (error: string, status: number) => Response.json({ error }, { status })
const body = z.object({ position: z.number().min(0).max(86_400), duration: z.number().min(0).max(86_400).optional(), playing: z.boolean().optional() })

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const user = await getUser()
  if (!user) return fail('login_required', 401)

  const parsed = body.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return fail('bad_request', 400)

  const { data: lesson } = await db
    .from('lessons')
    .select('id, duration_seconds, modules!inner(course_id)')
    .eq('id', id)
    .maybeSingle()
  if (!lesson) return fail('not_found', 404)

  const courseId = (lesson.modules as unknown as { course_id: string }).course_id
  const { data: enrollment } = await db
    .from('enrollments').select('status, expires_at')
    .eq('user_id', user.id).eq('course_id', courseId).maybeSingle()
  const access = decideAccess({ isPreview: false, loggedIn: true, enrollment })
  if (!access.ok) return fail(access.error, access.status)

  const device = (await cookies()).get('device_id')?.value
  if (!device) return fail('login_required', 401)
  // Keeps the playback lock alive, and tells a second device to stop.
  const { data: free } = await db.rpc('claim_playback', { p_user: user.id, p_device: device })
  if (!free) return fail('playing_elsewhere', 409)
  // Paused, finished or left: another device may play straight away.
  if (parsed.data.playing === false) {
    await db.from('playback_locks').delete().eq('user_id', user.id).eq('device_id', device)
  }

  const position = Math.floor(parsed.data.position)
  const duration = parsed.data.duration || lesson.duration_seconds || 0
  const { data: existing } = await db
    .from('progress').select('completed').eq('user_id', user.id).eq('lesson_id', id).maybeSingle()

  const completed = isComplete(!!existing?.completed, position, duration)
  const { error } = await db.from('progress').upsert({
    user_id: user.id,
    lesson_id: id,
    position_seconds: position,
    completed,
    updated_at: new Date().toISOString(),
  })
  if (error) return fail('try_again', 500)
  return Response.json({ ok: true, completed })
}
