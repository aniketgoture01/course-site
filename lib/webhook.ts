import { createHmac, timingSafeEqual } from 'node:crypto'

/** Verifies Razorpay's X-Razorpay-Signature against the raw request body. */
export function isValidSignature(raw: string, signature: string, secret: string): boolean {
  const expected = Buffer.from(createHmac('sha256', secret).update(raw).digest('hex'))
  const received = Buffer.from(signature)
  return expected.length === received.length && timingSafeEqual(expected, received)
}
