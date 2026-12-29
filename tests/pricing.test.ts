import { describe, it, expect } from 'vitest'
import { computePrice, couponProblem, formatINR } from '@/lib/pricing'

describe('computePrice', () => {
  it('Rs 999 + 18% GST = 117882 paise', () => {
    const p = computePrice(99900, 18)
    expect(p).toMatchObject({ base: 99900, discount: 0, gst: 17982, total: 117882 })
  })
  it('rounds GST to the nearest paisa', () => {
    // 1001 * 18% = 180.18 -> 180
    expect(computePrice(1001, 18).gst).toBe(180)
    // 1003 * 18% = 180.54 -> 181
    expect(computePrice(1003, 18).gst).toBe(181)
  })
  it('percent coupon comes off before GST', () => {
    const p = computePrice(99900, 18, { kind: 'percent', value: 10 })
    expect(p.discount).toBe(9990)
    expect(p.taxable).toBe(89910)
    expect(p.gst).toBe(16184) // 89910 * 18% = 16183.8
    expect(p.total).toBe(106094)
  })
  it('fixed coupon comes off before GST', () => {
    const p = computePrice(99900, 18, { kind: 'fixed', value: 20000 })
    expect(p).toMatchObject({ discount: 20000, taxable: 79900, gst: 14382, total: 94282 })
  })
  it('a coupon larger than the price gives a zero total, never negative', () => {
    const p = computePrice(99900, 18, { kind: 'fixed', value: 500000 })
    expect(p).toMatchObject({ discount: 99900, taxable: 0, gst: 0, total: 0 })
  })
  it('a percent above 100 is capped', () => {
    expect(computePrice(1000, 18, { kind: 'percent', value: 250 }).total).toBe(0)
  })
})

describe('couponProblem', () => {
  const base = { code: 'X', kind: 'percent' as const, value: 10 }
  it('accepts a valid coupon', () => expect(couponProblem(base)).toBeNull())
  it('rejects a missing or inactive coupon', () => {
    expect(couponProblem(null)).toBe('invalid_coupon')
    expect(couponProblem({ ...base, active: false })).toBe('invalid_coupon')
  })
  it('rejects an expired coupon', () => {
    expect(couponProblem({ ...base, expires_at: '2020-01-01T00:00:00Z' })).toBe('coupon_expired')
  })
  it('rejects a fully used coupon', () => {
    expect(couponProblem({ ...base, max_uses: 5, used_count: 5 })).toBe('coupon_used_up')
  })
})

describe('formatINR', () => {
  it('formats whole and fractional rupees', () => {
    expect(formatINR(99900)).toBe('₹999')
    expect(formatINR(117882)).toBe('₹1,178.82')
  })
})
