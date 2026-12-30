import { randomUUID } from 'node:crypto'
import Razorpay from 'razorpay'
import { z } from 'zod'
import { db } from '@/lib/db'
import { getUser } from '@/lib/auth'
import { computePrice, couponProblem } from '@/lib/pricing'
import { rateLimit } from '@/lib/rate-limit'

// Created per request: the SDK throws if keys are missing, which would break `next build`.
const razorpayClient = () =>
  new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID!,
    key_secret: process.env.RAZORPAY_KEY_SECRET!,
  })

const input = z.object({ slug: z.string().max(100), coupon: z.string().trim().toUpperCase().max(40).optional() })
const fail = (error: string, status: number) => Response.json({ error }, { status })

export async function POST(req: Request) {
  const user = await getUser()
  if (!user) return fail('login_required', 401)
  if (!user.name || !user.state || !user.village || !user.pincode) return fail('profile_incomplete', 400)
  if (!(await rateLimit(`checkout:${user.id}`, 20, 3_600_000))) return fail('too_many_requests', 429)

  // Only the course slug and an optional coupon code come from the browser.
  // The price is always read from the database.
  const parsed = input.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return fail('bad_request', 400)

  const { data: course } = await db.from('courses')
    .select('id, title, price_paise, gst_percent')
    .eq('slug', parsed.data.slug).eq('is_published', true).maybeSingle()
  if (!course) return fail('not_found', 404)

  const { data: owned } = await db.from('enrollments').select('status')
    .eq('user_id', user.id).eq('course_id', course.id)
    .eq('status', 'active').maybeSingle()
  if (owned) return fail('already_enrolled', 409)

  let coupon = null
  if (parsed.data.coupon) {
    const { data } = await db.from('coupons').select('*').eq('code', parsed.data.coupon).maybeSingle()
    const problem = couponProblem(data)
    if (problem) return fail(problem, 400)
    coupon = data
  }

  const price = computePrice(course.price_paise, Number(course.gst_percent), coupon)
  // Razorpay cannot charge less than Rs 1. Free access is granted from admin.
  if (price.total < 100) return fail('invalid_total', 400)

  const id = randomUUID()
  const rzp = await razorpayClient().orders.create({ amount: price.total, currency: 'INR', receipt: id })
  const { error } = await db.from('orders').insert({
    id, user_id: user.id, course_id: course.id, razorpay_order_id: rzp.id,
    base_paise: price.base, discount_paise: price.discount,
    gst_paise: price.gst, total_paise: price.total,
    coupon_code: coupon?.code ?? null,
    buyer_name: user.name, buyer_state: user.state, buyer_village: user.village,
    buyer_pincode: user.pincode, buyer_gstin: user.gstin,
  })
  if (error) return fail('try_again', 500)

  return Response.json({
    orderId: id, razorpayOrderId: rzp.id, amount: price.total,
    key: process.env.RAZORPAY_KEY_ID, title: course.title,
    prefill: { name: user.name, email: user.email, contact: user.phone },
  })
}
