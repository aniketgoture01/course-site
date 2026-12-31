import 'server-only'
import { db } from '@/lib/db'
import { sendEmail, esc } from '@/lib/email'
import { MAX_DEVICES } from '@/lib/site'

const site = () => process.env.SITE_URL || 'http://localhost:3000'
const support = () => process.env.SUPPORT_EMAIL || ''

async function orderContext(razorpayOrderId: string) {
  const { data: order } = await db
    .from('orders')
    .select('id, user_id, total_paise, courses(title, slug)')
    .eq('razorpay_order_id', razorpayOrderId)
    .maybeSingle()
  if (!order) return null
  const { data } = await db.auth.admin.getUserById(order.user_id)
  const email = data?.user?.email
  if (!email) return null
  return { order, email, course: (order as any).courses as { title: string; slug: string } }
}

/** Welcome email after fulfil_order returns 'enrolled'. Errors are logged, never thrown. */
export async function sendWelcome(razorpayOrderId: string): Promise<boolean> {
  try {
    const ctx = await orderContext(razorpayOrderId)
    if (!ctx) return false
    const { course, email, order } = ctx
    return await sendEmail({
      to: email,
      subject: `You're in: ${course.title}`,
      html: `<p>Thank you for enrolling in <strong>${esc(course.title)}</strong>.</p>
<p><a href="${site()}/learn/${esc(course.slug)}">Start learning</a></p>
<p>How to log in: open the site, enter this email address (${esc(email)}), and type the 6-digit code we send you.
You can use up to ${MAX_DEVICES} devices.</p>
<p>Your tax invoice: <a href="${site()}/api/invoices/${order.id}">download</a> (log in first).</p>
<p>Questions? Write to ${esc(support())}.</p>`,
    })
  } catch (err) {
    console.error('[notify] welcome failed', err)
    return false
  }
}

export async function sendRefund(razorpayOrderId: string): Promise<boolean> {
  try {
    const ctx = await orderContext(razorpayOrderId)
    if (!ctx) return false
    return await sendEmail({
      to: ctx.email,
      subject: `Refund processed: ${ctx.course.title}`,
      html: `<p>Your refund for <strong>${esc(ctx.course.title)}</strong> has been processed and your access has been removed.</p>
<p>Questions? Write to ${esc(support())}.</p>`,
    })
  } catch (err) {
    console.error('[notify] refund failed', err)
    return false
  }
}

export async function sendAbandonedReminder(razorpayOrderId: string): Promise<boolean> {
  const ctx = await orderContext(razorpayOrderId)
  if (!ctx) return false
  return sendEmail({
    to: ctx.email,
    subject: `Still thinking about ${ctx.course.title}?`,
    html: `<p>You started enrolling in <strong>${esc(ctx.course.title)}</strong> but did not finish.</p>
<p><a href="${site()}/checkout/${esc(ctx.course.slug)}">Complete your enrollment</a></p>
<p>Need help? Write to ${esc(support())}.</p>`,
  })
}
