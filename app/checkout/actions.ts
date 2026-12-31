'use server'

import { db } from '@/lib/db'
import { getUser } from '@/lib/auth'
import { computePrice, couponProblem } from '@/lib/pricing'
import { rateLimit } from '@/lib/rate-limit'

export type CheckoutQuote = {
  base: number
  discount: number
  gst: number
  total: number
  gstPercent: number
}

const problems: Record<string, string> = {
  invalid_coupon: 'That coupon code is not valid.',
  coupon_expired: 'That coupon has expired.',
  coupon_used_up: 'That coupon has been fully used.',
}

/** Price for a course, with a coupon applied when the code is valid. Does not create an order. */
export async function quoteCheckout(slug: string, code: string): Promise<{ quote?: CheckoutQuote; error?: string }> {
  const user = await getUser()
  if (!user) return { error: 'Please log in first.' }
  if (!(await rateLimit(`quote:${user.id}`, 30, 900_000))) return { error: 'Too many attempts. Please wait a while.' }

  const { data: course } = await db.from('courses')
    .select('price_paise, gst_percent')
    .eq('slug', slug).eq('is_published', true).maybeSingle()
  if (!course) return { error: 'This course is not available.' }

  const couponCode = code.trim().toUpperCase()
  let coupon = null
  if (couponCode) {
    const { data } = await db.from('coupons').select('*').eq('code', couponCode).maybeSingle()
    const problem = couponProblem(data)
    if (problem) return { error: problems[problem] ?? 'That coupon code is not valid.' }
    coupon = data
  }

  const gstPercent = Number(course.gst_percent)
  const price = computePrice(course.price_paise, gstPercent, coupon)
  return { quote: { base: price.base, discount: price.discount, gst: price.gst, total: price.total, gstPercent } }
}
