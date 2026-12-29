import { db } from '@/lib/db'
import { getUser } from '@/lib/auth'

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const user = await getUser()
  if (!user) return Response.json({ error: 'login_required' }, { status: 401 })
  if (!/^[0-9a-f-]{36}$/i.test(id)) return Response.json({ error: 'not_found' }, { status: 404 })

  const { data } = await db.from('orders').select('status')
    .eq('id', id).eq('user_id', user.id).maybeSingle()
  if (!data) return Response.json({ error: 'not_found' }, { status: 404 })
  return Response.json({ status: data.status }, { headers: { 'Cache-Control': 'no-store' } })
}
