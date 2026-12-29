import { db } from '@/lib/db'
import { isValidSignature } from '@/lib/webhook'
import { sendWelcome, sendRefund } from '@/lib/notify'
import { captureError } from '@/lib/log'

export async function POST(req: Request) {
  const raw = await req.text() // verify the raw text before parsing
  const signature = req.headers.get('x-razorpay-signature') ?? ''
  if (!isValidSignature(raw, signature, process.env.RAZORPAY_WEBHOOK_SECRET!)) {
    return new Response('bad signature', { status: 400 })
  }
  const eventId = req.headers.get('x-razorpay-event-id')
  if (!eventId) return new Response('no event id', { status: 400 })

  let parsed: { event: string; payload: any }
  try {
    parsed = JSON.parse(raw)
  } catch {
    return new Response('bad json', { status: 400 })
  }
  const { event, payload } = parsed
  const payment = payload?.payment?.entity

  if (event === 'order.paid') {
    const rzpOrder = payload?.order?.entity?.id
    if (!rzpOrder || !payment) return new Response('bad payload', { status: 400 })
    const { data, error } = await db.rpc('fulfil_order', {
      p_event: eventId, p_rzp_order: rzpOrder,
      p_payment: payment.id, p_amount: payment.amount,
    })
    if (error) {
      captureError(error, 'webhook.fulfil_order', { eventId, rzpOrder })
      return new Response('retry', { status: 500 })
    }
    if (data === 'enrolled') await sendWelcome(rzpOrder) // logs its own errors
  }

  if (event === 'refund.processed') {
    if (!payment?.order_id) return new Response('bad payload', { status: 400 })
    const { data, error } = await db.rpc('refund_order', {
      p_event: eventId, p_rzp_order: payment.order_id,
      p_refunded: payment.amount_refunded,
    })
    if (error) {
      captureError(error, 'webhook.refund_order', { eventId, rzpOrder: payment.order_id })
      return new Response('retry', { status: 500 })
    }
    if (data === 'revoked') await sendRefund(payment.order_id)
  }

  return new Response('ok')
}
