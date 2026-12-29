export type Coupon = {
  code: string
  kind: 'percent' | 'fixed'
  value: number // percent 1-100, or paise
  expires_at?: string | null
  max_uses?: number | null
  used_count?: number | null
  active?: boolean | null
}

export type Price = {
  base: number
  discount: number
  taxable: number
  gst: number
  total: number
}

/** All amounts in paise. The discount comes off before GST. */
export function computePrice(
  basePaise: number,
  gstPercent: number,
  coupon?: Pick<Coupon, 'kind' | 'value'> | null
): Price {
  let discount = 0
  if (coupon) {
    discount =
      coupon.kind === 'percent'
        ? Math.round((basePaise * Math.min(coupon.value, 100)) / 100)
        : coupon.value
  }
  discount = Math.min(Math.max(discount, 0), basePaise)
  const taxable = basePaise - discount
  const gst = Math.round((taxable * gstPercent) / 100)
  return { base: basePaise, discount, taxable, gst, total: taxable + gst }
}

/** Returns why a coupon cannot be used, or null if it is fine. */
export function couponProblem(c: Coupon | null | undefined, now = new Date()): string | null {
  if (!c || c.active === false) return 'invalid_coupon'
  if (c.expires_at && new Date(c.expires_at) < now) return 'coupon_expired'
  if (c.max_uses != null && (c.used_count ?? 0) >= c.max_uses) return 'coupon_used_up'
  return null
}

export function formatINR(paise: number): string {
  const rupees = paise / 100
  return (
    '₹' +
    rupees.toLocaleString('en-IN', {
      minimumFractionDigits: paise % 100 === 0 ? 0 : 2,
      maximumFractionDigits: 2,
    })
  )
}
