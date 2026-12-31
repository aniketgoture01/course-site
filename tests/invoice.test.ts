import { describe, expect, it, vi } from 'vitest'

vi.mock('server-only', () => ({}))

import { buildInvoice, type InvoiceOrder } from '@/lib/invoice'

const order: InvoiceOrder = {
  invoice_no: 1, paid_at: '2026-12-31T10:00:00Z', razorpay_payment_id: 'pay_1',
  base_paise: 99900, discount_paise: 0, gst_paise: 17982, total_paise: 117882, coupon_code: null,
  buyer_name: 'Asha Patil', buyer_state: 'Maharashtra', buyer_village: 'Wai', buyer_pincode: '412803',
  buyer_gstin: null, course_title: 'Sample Course', gst_percent: 18, buyer_email: 'asha@example.com',
}

describe('buildInvoice', () => {
  it('builds a PDF', async () => {
    expect((await buildInvoice(order)).length).toBeGreaterThan(500)
  })
  it('does not crash on text the PDF font cannot print', async () => {
    const hindi = { ...order, buyer_name: 'आशा पाटील', buyer_village: 'वाई', course_title: 'नमुना कोर्स' }
    expect((await buildInvoice(hindi)).length).toBeGreaterThan(500)
  })
})
