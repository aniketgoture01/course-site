import { cookies, headers } from 'next/headers'
import { db } from '@/lib/db'
import { getUser } from '@/lib/auth'
import { decideAccess } from '@/lib/access'
import { rateLimit, clientIp } from '@/lib/rate-limit'
import { captureError } from '@/lib/log'
import { postVdoCipher } from '@/lib/vdocipher'

const fail = (error: string, status: number) => Response.json({ error }, { status })
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!UUID.test(id)) return fail('not_found', 404)

  const { data: lesson } = await db
    .from('lessons')
    .select('id, vdocipher_id, is_preview, modules!inner(course_id)')
    .eq('id', id)
    .maybeSingle()
  if (!lesson) return fail('not_found', 404)

  const h = await headers()
  const user = await getUser()

  if (lesson.is_preview) {
    // Previews need no login, so limit them by IP address.
    if (!(await rateLimit(`preview:${clientIp(h)}`, 30, 3_600_000))) return fail('too_many_requests', 429)
  } else {
    if (!user) return fail('login_required', 401)

    const courseId = (lesson.modules as unknown as { course_id: string }).course_id
    const { data: enrollment } = await db
      .from('enrollments')
      .select('status, expires_at')
      .eq('user_id', user.id)
      .eq('course_id', courseId)
      .maybeSingle()
    const access = decideAccess({ isPreview: false, loggedIn: true, enrollment })
    if (!access.ok) return fail(access.error, access.status)

    const hourAgo = new Date(Date.now() - 3_600_000).toISOString()
    const { count } = await db
      .from('play_logs')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .gte('created_at', hourAgo)
    if ((count ?? 0) >= 60) return fail('too_many_requests', 429)

    const device = (await cookies()).get('device_id')?.value
    if (!device) return fail('login_required', 401)
    const { data: known } = await db.rpc('register_device', {
      p_user: user.id, p_device: device, p_agent: h.get('user-agent'),
    })
    if (!known) return fail('device_limit', 403)
    // "Play here instead" moves playback to this device. The other one stops at its next report.
    const asked = await req.json().catch(() => null)
    if (asked?.takeOver === true) {
      await db.from('playback_locks').upsert({ user_id: user.id, device_id: device, last_seen: new Date().toISOString() })
    }
    const { data: free } = await db.rpc('claim_playback', { p_user: user.id, p_device: device })
    if (!free) return fail('playing_elsewhere', 409)
  }

  const mark = user ? `${user.email} ${user.phone ?? ''}`.trim() : 'Free preview'
  const secret = process.env.VDOCIPHER_API_SECRET
  if (!secret || !lesson.vdocipher_id) return fail('video_unavailable', 502)

  let otp: string
  let playbackInfo: string
  try {
    const res = await postVdoCipher(
      `https://dev.vdocipher.com/api/videos/${lesson.vdocipher_id}/otp`,
      secret,
      {
        ttl: 300,
        annotate: JSON.stringify([{
          type: 'rtext', text: mark, alpha: '0.50',
          color: '0xFFFFFF', size: '15', interval: '5000', skip: '10000',
        }]),
      },
    )
    const body = (res.json ?? {}) as { otp?: string; playbackInfo?: string }
    if (res.status < 200 || res.status >= 300 || !body.otp || !body.playbackInfo) {
      captureError(new Error(`VdoCipher OTP request failed: ${res.status}`), 'play.vdocipher', { lessonId: id, status: res.status })
      return fail('video_unavailable', 502)
    }
    otp = body.otp
    playbackInfo = body.playbackInfo
  } catch (err) {
    captureError(err, 'play.vdocipher', { lessonId: id })
    return fail('video_unavailable', 502)
  }

  await db.from('play_logs').insert({ user_id: user?.id ?? null, lesson_id: id, ip: clientIp(h) })
  return Response.json({ otp, playbackInfo }, { headers: { 'Cache-Control': 'no-store' } })
}
