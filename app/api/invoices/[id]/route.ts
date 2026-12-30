import { db } from '@/lib/db'
import { getUser } from '@/lib/auth'
import { buildInvoice } from '@/lib/invoice'

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const user = await getUser()
  if (!user) return new Response('login required', { status: 401 })
  if (!/^[0-9a-f-]{36}$/i.test(id)) return new Response('not found', { status: 404 })

  // Admins may fetch any invoice; students only their own.
  let q = db.from('orders')
    .select('*, courses(title, gst_percent)')
    .eq('id', id)
  if (user.role !== 'admin') q = q.eq('user_id', user.id)
  const { data: o } = await q.maybeSingle()
  if (!o || !o.invoice_no || !o.paid_at) return new Response('not found', { status: 404 })

  const { data: owner } = await db.auth.admin.getUserById(o.user_id)
  const pdf = await buildInvoice({
    invoice_no: o.invoice_no,
    paid_at: o.paid_at,
    razorpay_payment_id: o.razorpay_payment_id,
    base_paise: o.base_paise,
    discount_paise: o.discount_paise,
    gst_paise: o.gst_paise,
    total_paise: o.total_paise,
    coupon_code: o.coupon_code,
    buyer_name: o.buyer_name,
    buyer_state: o.buyer_state,
    buyer_village: o.buyer_village,
    buyer_pincode: o.buyer_pincode,
    buyer_gstin: o.buyer_gstin,
    course_title: o.courses.title,
    gst_percent: Number(o.courses.gst_percent),
    buyer_email: owner?.user?.email ?? user.email,
  })

  return new Response(Buffer.from(pdf), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="invoice-${String(o.invoice_no).padStart(6, '0')}.pdf"`,
      'Cache-Control': 'private, no-store',
    },
  })
}
