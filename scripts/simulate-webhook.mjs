#!/usr/bin/env node
// Sends a correctly signed fake Razorpay event to your LOCAL server, so you can test
// "payment -> access" without a tunnel or a real payment.
//
//   node --env-file=.env.local scripts/simulate-webhook.mjs paid   <razorpay_order_id> <amount_paise>
//   node --env-file=.env.local scripts/simulate-webhook.mjs refund <razorpay_order_id> <amount_paise>
//
// Get the order id from the `orders` table (or Studio at http://127.0.0.1:54323) after pressing Pay.
import { createHmac, randomUUID } from 'node:crypto'

const [kind, order, amountArg] = process.argv.slice(2)
const amount = Number(amountArg)
if (!['paid', 'refund'].includes(kind) || !order || !Number.isInteger(amount) || amount <= 0) {
  console.error('Usage: simulate-webhook.mjs paid|refund <razorpay_order_id> <amount_paise>')
  process.exit(1)
}
const site = process.env.SITE_URL || 'http://localhost:3000'
const secret = process.env.RAZORPAY_WEBHOOK_SECRET
if (!secret) { console.error('RAZORPAY_WEBHOOK_SECRET is not set. Use --env-file=.env.local'); process.exit(1) }
if (!/^https?:\/\/(localhost|127\.0\.0\.1)/.test(site) || process.env.APP_ENV === 'production') {
  console.error(`Refusing to send fake events to ${site}. This tool is for local use only.`)
  process.exit(1)
}

const payment = { id: `pay_sim_${randomUUID().slice(0, 8)}`, order_id: order, amount, status: 'captured', amount_refunded: kind === 'refund' ? amount : 0 }
const body = JSON.stringify(
  kind === 'paid'
    ? { event: 'order.paid', payload: { order: { entity: { id: order, amount } }, payment: { entity: payment } } }
    : { event: 'refund.processed', payload: { payment: { entity: payment } } }
)
const signature = createHmac('sha256', secret).update(body).digest('hex')
const eventId = process.env.EVENT_ID || `evt_sim_${randomUUID().slice(0, 8)}`

const res = await fetch(`${site}/api/webhooks/razorpay`, {
  method: 'POST',
  headers: { 'content-type': 'application/json', 'x-razorpay-signature': signature, 'x-razorpay-event-id': eventId },
  body,
})
console.log(`${res.status} ${await res.text()}  (event ${eventId})`)
console.log('Tip: run it twice with the same EVENT_ID=... to see the duplicate being ignored.')
