import { db } from '@/lib/db'
import { sendAbandonedReminder } from '@/lib/notify'
import { isCronAuthorized } from '@/lib/cron'
import { ownsForLife } from '@/lib/student'

// Emails buyers whose order is still 'created' after an hour, once only, and only
// if they agreed to marketing emails. Triggered once a day by Vercel Cron (see vercel.json),
// because Vercel's Hobby plan refuses to deploy anything more frequent.
export async function GET(req: Request) {
  if (!isCronAuthorized(req)) return new Response('forbidden', { status: 403 })

  const hourAgo = new Date(Date.now() - 3_600_000).toISOString()
  // Two days, not one: an order made just before a run is too new for it and over a day old by the next.
  const twoDaysAgo = new Date(Date.now() - 2 * 86_400_000).toISOString()
  const { data: orders } = await db.from('orders')
    .select('id, razorpay_order_id, user_id, course_id, profiles!inner(marketing_consent)')
    .eq('status', 'created').is('reminder_sent_at', null)
    .lt('created_at', hourAgo).gt('created_at', twoDaysAgo)
    .eq('profiles.marketing_consent', true)
    .limit(50)

  let sent = 0
  for (const o of orders ?? []) {
    // Skip anyone who has since bought through another order.
    const owned = await ownsForLife(o.user_id, o.course_id)
    // Mark first so a crash can never cause a second email.
    await db.from('orders').update({ reminder_sent_at: new Date().toISOString() }).eq('id', o.id)
    if (!owned && (await sendAbandonedReminder(o.razorpay_order_id))) sent++
  }
  return Response.json({ checked: orders?.length ?? 0, sent })
}
