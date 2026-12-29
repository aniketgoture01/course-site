import { db } from '@/lib/db'
import { sendAbandonedReminder } from '@/lib/notify'

// Emails buyers whose order is still 'created' after an hour, once only, and only
// if they agreed to marketing emails. Triggered by Vercel Cron (see vercel.json).
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET
  if (!secret || req.headers.get('authorization') !== `Bearer ${secret}`) {
    return new Response('forbidden', { status: 403 })
  }

  const hourAgo = new Date(Date.now() - 3_600_000).toISOString()
  const dayAgo = new Date(Date.now() - 86_400_000).toISOString()
  const { data: orders } = await db.from('orders')
    .select('id, razorpay_order_id, user_id, course_id, profiles!inner(marketing_consent)')
    .eq('status', 'created').is('reminder_sent_at', null)
    .lt('created_at', hourAgo).gt('created_at', dayAgo)
    .eq('profiles.marketing_consent', true)
    .limit(50)

  let sent = 0
  for (const o of orders ?? []) {
    // Skip anyone who has since bought through another order.
    const { data: owned } = await db.from('enrollments').select('status')
      .eq('user_id', o.user_id).eq('course_id', o.course_id).eq('status', 'active').maybeSingle()
    // Mark first so a crash can never cause a second email.
    await db.from('orders').update({ reminder_sent_at: new Date().toISOString() }).eq('id', o.id)
    if (!owned && (await sendAbandonedReminder(o.razorpay_order_id))) sent++
  }
  return Response.json({ checked: orders?.length ?? 0, sent })
}
