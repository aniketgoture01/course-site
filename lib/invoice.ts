import 'server-only'
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib'
import { formatDate } from '@/lib/format'

export type InvoiceOrder = {
  invoice_no: number
  paid_at: string
  razorpay_payment_id: string | null
  base_paise: number
  discount_paise: number
  gst_paise: number
  total_paise: number
  coupon_code: string | null
  buyer_name: string | null
  buyer_state: string | null
  buyer_village: string | null
  buyer_pincode: string | null
  buyer_gstin: string | null
  course_title: string
  gst_percent: number
  buyer_email: string
}

const rs = (paise: number) => `Rs ${(paise / 100).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
// The built-in PDF font has Latin letters only and throws on anything else, such as Devanagari.
const printable = (s: string | null | undefined) =>
  (s ?? '').replace(/[^\x20-\x7E\u00A0-\u00FF€–—‘’“”•…]/g, ' ').replace(/\s+/g, ' ').trim()
const norm = (s: string | null | undefined) => (s ?? '').trim().toLowerCase()

/**
 * Tax invoice built only from values saved on the order. It never recalculates
 * from the current course price. Have your CA approve the layout, SAC code and
 * invoice number series before you rely on it.
 */
export async function buildInvoice(o: InvoiceOrder): Promise<Uint8Array> {
  const seller = {
    name: process.env.SELLER_NAME || 'Seller name not set',
    gstin: process.env.SELLER_GSTIN || '',
    address: process.env.SELLER_ADDRESS || '',
    state: process.env.SELLER_STATE || '',
    sac: process.env.SELLER_SAC || '',
  }
  const doc = await PDFDocument.create()
  const page = doc.addPage([595, 842])
  const font = await doc.embedFont(StandardFonts.Helvetica)
  const bold = await doc.embedFont(StandardFonts.HelveticaBold)
  let y = 800
  const line = (text: string, opts: { b?: boolean; size?: number; x?: number } = {}) => {
    page.drawText(printable(text), { x: opts.x ?? 50, y, size: opts.size ?? 10, font: opts.b ? bold : font, color: rgb(0, 0, 0) })
    y -= (opts.size ?? 10) + 6
  }
  const row = (label: string, value: string, b = false) => {
    page.drawText(printable(label), { x: 50, y, size: 10, font: b ? bold : font })
    page.drawText(value, { x: 400, y, size: 10, font: b ? bold : font })
    y -= 16
  }

  line('TAX INVOICE', { b: true, size: 18 })
  y -= 6
  line(seller.name, { b: true, size: 12 })
  if (seller.address) line(seller.address)
  if (seller.gstin) line(`GSTIN: ${seller.gstin}`)
  y -= 8
  line(`Invoice no: INV-${String(o.invoice_no).padStart(6, '0')}`)
  line(`Date: ${formatDate(o.paid_at)}`)
  if (o.razorpay_payment_id) line(`Payment ID: ${o.razorpay_payment_id}`)
  y -= 8
  line('Billed to', { b: true })
  line(printable(o.buyer_name) || o.buyer_email)
  line(o.buyer_email)
  if (o.buyer_village || o.buyer_pincode) line([printable(o.buyer_village), o.buyer_pincode].filter(Boolean).join(', '))
  if (o.buyer_state) line(`Place of supply: ${o.buyer_state}`)
  if (o.buyer_gstin) line(`GSTIN: ${o.buyer_gstin}`)
  y -= 14

  line(`${printable(o.course_title) || 'Online course'}${seller.sac ? `  (SAC ${seller.sac})` : ''}`, { b: true })
  y -= 4
  row('Course fee', rs(o.base_paise))
  if (o.discount_paise > 0) row(`Discount${o.coupon_code ? ` (${o.coupon_code})` : ''}`, `- ${rs(o.discount_paise)}`)
  row('Taxable value', rs(o.base_paise - o.discount_paise))

  const sameState = norm(seller.state) !== '' && norm(seller.state) === norm(o.buyer_state)
  if (sameState) {
    const half = Math.floor(o.gst_paise / 2)
    row(`CGST @ ${o.gst_percent / 2}%`, rs(half))
    row(`SGST @ ${o.gst_percent / 2}%`, rs(o.gst_paise - half))
  } else {
    row(`IGST @ ${o.gst_percent}%`, rs(o.gst_paise))
  }
  y -= 4
  row('Total', rs(o.total_paise), true)
  y -= 20
  line('This is a computer-generated invoice.', { size: 8 })

  return doc.save()
}
