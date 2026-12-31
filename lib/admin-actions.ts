import 'server-only'
import Razorpay from 'razorpay'
import { db } from '@/lib/db'
import { sendWelcome } from '@/lib/notify'
import { endOfDayIST } from '@/lib/format'

// Every handler runs only after the route calls getAdmin(). Each takes the posted form.
type Handler = (f: FormData) => Promise<void>

const str = (f: FormData, k: string) => String(f.get(k) ?? '').trim()
const int = (f: FormData, k: string) => {
  const n = Math.round(Number(str(f, k)))
  if (!Number.isFinite(n)) throw new Error(`${k} must be a number`)
  return n
}
const must = <T extends { error: { message: string } | null }>(r: T) => {
  if (r.error) throw new Error(r.error.message)
}
const date = (f: FormData, k: string) => (str(f, k) ? endOfDayIST(str(f, k)) : null)

export const adminActions: Record<string, Handler> = {
  async course(f) {
    must(await db.from('courses').update({
      title: str(f, 'title'),
      description: str(f, 'description') || null,
      price_paise: Math.round(Number(str(f, 'price_rupees')) * 100),
      gst_percent: Number(str(f, 'gst_percent') || 18),
      is_published: f.get('is_published') === 'on',
    }).eq('id', str(f, 'id')))
  },

  async 'course-create'(f) {
    const slug = str(f, 'slug').toLowerCase()
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
      throw new Error('Slug must be lowercase words separated by hyphens, like portrait-lighting')
    }
    const title = str(f, 'title')
    if (!title) throw new Error('Title is required')
    const price = Math.round(Number(str(f, 'price_rupees')) * 100)
    if (!Number.isFinite(price) || price < 0) throw new Error('Price must be a number')
    const { error } = await db.from('courses').insert({
      slug, title,
      description: str(f, 'description') || null,
      price_paise: price,
      gst_percent: Number(str(f, 'gst_percent') || 18),
      is_published: f.get('is_published') === 'on',
    })
    if (error?.code === '23505') throw new Error('A course with that slug already exists')
    if (error) throw new Error(error.message)
  },

  async 'module-save'(f) {
    const row = { course_id: str(f, 'course_id'), title: str(f, 'title'), position: int(f, 'position') }
    must(str(f, 'id') ? await db.from('modules').update(row).eq('id', str(f, 'id')) : await db.from('modules').insert(row))
  },

  async 'lesson-save'(f) {
    const row = {
      module_id: str(f, 'module_id'), title: str(f, 'title'),
      vdocipher_id: str(f, 'vdocipher_id'),
      duration_seconds: str(f, 'duration_seconds') ? int(f, 'duration_seconds') : null,
      position: int(f, 'position'), is_preview: f.get('is_preview') === 'on',
    }
    if (!row.vdocipher_id) throw new Error('VdoCipher video ID is required')
    must(str(f, 'id') ? await db.from('lessons').update(row).eq('id', str(f, 'id')) : await db.from('lessons').insert(row))
  },

  async 'lesson-delete'(f) {
    must(await db.from('lessons').delete().eq('id', str(f, 'id')))
  },

  // Swap position with the neighbouring lesson in the same module.
  async 'lesson-move'(f) {
    const { data: me } = await db.from('lessons').select('id, module_id, position').eq('id', str(f, 'id')).single()
    if (!me) throw new Error('lesson not found')
    const up = str(f, 'dir') === 'up'
    const { data: siblings } = await db.from('lessons').select('id, position')
      .eq('module_id', me.module_id).order('position')
    const list = siblings ?? []
    const i = list.findIndex((l: any) => l.id === me.id)
    const other = list[up ? i - 1 : i + 1]
    if (!other) return
    // Position values may tie, so renumber the whole module.
    const order = list.map((l: any) => l.id)
    ;[order[i], order[up ? i - 1 : i + 1]] = [order[up ? i - 1 : i + 1], order[i]]
    for (let n = 0; n < order.length; n++) {
      must(await db.from('lessons').update({ position: n + 1 }).eq('id', order[n]))
    }
  },

  // Asks Razorpay whether the order was paid. Safe to press twice: the event ID
  // is fixed per payment, so fulfil_order answers 'duplicate' the second time.
  async 'order-check'(f) {
    const { data: order } = await db.from('orders').select('razorpay_order_id').eq('id', str(f, 'order_id')).single()
    if (!order) throw new Error('order not found')
    const rzp = new Razorpay({ key_id: process.env.RAZORPAY_KEY_ID!, key_secret: process.env.RAZORPAY_KEY_SECRET! })
    const payments: any = await rzp.orders.fetchPayments(order.razorpay_order_id)
    const paid = (payments.items ?? []).find((p: any) => p.status === 'captured')
    if (!paid) throw new Error('Razorpay shows no captured payment for this order')
    const { data, error } = await db.rpc('fulfil_order', {
      p_event: `manual-${paid.id}`, p_rzp_order: order.razorpay_order_id,
      p_payment: paid.id, p_amount: paid.amount,
    })
    if (error) throw new Error(error.message)
    if (data === 'enrolled') await sendWelcome(order.razorpay_order_id)
  },

  async 'email-resend'(f) {
    const { data: order } = await db.from('orders').select('razorpay_order_id, status').eq('id', str(f, 'order_id')).single()
    if (!order || order.status !== 'paid') throw new Error('order is not paid')
    if (!(await sendWelcome(order.razorpay_order_id))) throw new Error('email failed: see server logs')
  },

  async enroll(f) {
    const { data: userId, error } = await db.rpc('find_user_by_email', { p_email: str(f, 'email') })
    if (error) throw new Error(`Could not look up that email: ${error.message}`)
    if (!userId) throw new Error('No account with that email. The student must log in once first.')
    await db.from('profiles').upsert({ id: userId }, { onConflict: 'id', ignoreDuplicates: true })
    must(await db.from('enrollments').upsert({
      user_id: userId, course_id: str(f, 'course_id'), status: 'active', expires_at: date(f, 'expires_at'),
    }))
  },

  async revoke(f) {
    must(await db.from('enrollments').update({ status: 'revoked' })
      .eq('user_id', str(f, 'user_id')).eq('course_id', str(f, 'course_id')))
  },

  async expiry(f) {
    must(await db.from('enrollments').update({ expires_at: date(f, 'expires_at') })
      .eq('user_id', str(f, 'user_id')).eq('course_id', str(f, 'course_id')))
  },

  async 'device-remove'(f) {
    must(await db.rpc('admin_remove_device', { p_user: str(f, 'user_id'), p_device: str(f, 'device_id') }))
  },

  async 'coupon-save'(f) {
    const kind = str(f, 'kind')
    if (kind !== 'percent' && kind !== 'fixed') throw new Error('bad coupon kind')
    const raw = Number(str(f, 'value'))
    must(await db.from('coupons').upsert({
      code: str(f, 'code').toUpperCase(),
      kind,
      value: kind === 'fixed' ? Math.round(raw * 100) : Math.round(raw), // fixed is entered in rupees
      expires_at: date(f, 'expires_at'),
      max_uses: str(f, 'max_uses') ? int(f, 'max_uses') : null,
      active: true,
    }, { onConflict: 'code', ignoreDuplicates: false }))
  },

  async 'coupon-toggle'(f) {
    must(await db.from('coupons').update({ active: f.get('active') === 'true' }).eq('code', str(f, 'code')))
  },
}
