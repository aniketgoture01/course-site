import { NextResponse } from 'next/server'
import { getAdmin } from '@/lib/auth'
import { adminActions } from '@/lib/admin-actions'

// One entry point for every admin mutation. It checks the admin role itself,
// so a student calling it directly gets 403 whatever page they came from.
export async function POST(req: Request, { params }: { params: Promise<{ action: string }> }) {
  const admin = await getAdmin()
  if (!admin) return Response.json({ error: 'forbidden' }, { status: 403 })

  // Reject cross-site form posts (cookies are SameSite=Lax, this is a second layer).
  const origin = req.headers.get('origin')
  if (origin && new URL(origin).host !== new URL(req.url).host) {
    return Response.json({ error: 'forbidden' }, { status: 403 })
  }

  const { action } = await params
  const handler = Object.hasOwn(adminActions, action) ? adminActions[action] : undefined
  if (!handler) return Response.json({ error: 'not_found' }, { status: 404 })

  const referer = req.headers.get('referer')
  const back = referer ? new URL(referer).pathname : '/admin'
  const target = new URL(back, req.url)

  try {
    await handler(await req.formData())
    target.searchParams.set('ok', '1')
  } catch (err) {
    target.searchParams.set('error', err instanceof Error ? err.message.slice(0, 200) : 'failed')
  }
  return NextResponse.redirect(target, 303)
}
