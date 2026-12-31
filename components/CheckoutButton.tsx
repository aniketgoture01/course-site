'use client'

import { useEffect, useState } from 'react'
import Script from 'next/script'
import { useRouter } from 'next/navigation'
import { formatINR } from '@/lib/pricing'
import { quoteCheckout, type CheckoutQuote } from '@/app/checkout/actions'

const MESSAGES: Record<string, string> = {
  login_required: 'Please log in first.',
  profile_incomplete: 'Please complete your details first.',
  already_enrolled: 'You already own this course.',
  invalid_coupon: 'That coupon code is not valid.',
  coupon_expired: 'That coupon has expired.',
  coupon_used_up: 'That coupon has been fully used.',
  invalid_total: 'This order cannot be paid online. Please contact support.',
  too_many_requests: 'Too many attempts. Please wait a while.',
}

declare global {
  interface Window { Razorpay?: new (opts: Record<string, unknown>) => { open: () => void; on: (e: string, cb: () => void) => void } }
}

export default function CheckoutButton({ slug, initial }: { slug: string; initial: CheckoutQuote }) {
  const router = useRouter()
  const [coupon, setCoupon] = useState('')
  const [quote, setQuote] = useState(initial)
  const [checking, setChecking] = useState(false)
  const [couponError, setCouponError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const code = coupon.trim()
    if (!code) {
      setQuote(initial)
      setCouponError(null)
      setChecking(false)
      return
    }
    let cancelled = false
    setChecking(true)
    const handle = setTimeout(() => {
      void quoteCheckout(slug, code).then((result) => {
        if (cancelled) return
        if (result.quote) {
          setQuote(result.quote)
          setCouponError(null)
        } else {
          setQuote(initial)
          setCouponError(result.error ?? 'That coupon code is not valid.')
        }
        setChecking(false)
      })
    }, 400)
    return () => { cancelled = true; clearTimeout(handle) }
  }, [coupon, initial, slug])

  async function pay() {
    setBusy(true); setError(null)
    try {
      const res = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug, coupon: coupon || undefined }),
      })
      const d = await res.json().catch(() => ({}))
      if (!res.ok) { setError(MESSAGES[d.error] ?? 'Could not start payment. Please try again.'); return }
      if (!window.Razorpay) { setError('Payment window failed to load. Refresh and try again.'); return }

      const rzp = new window.Razorpay({
        key: d.key,
        order_id: d.razorpayOrderId,
        amount: d.amount,
        currency: 'INR',
        name: d.title,
        prefill: d.prefill,
        // The success handler only redirects. Access comes from the webhook.
        handler: () => router.push(`/orders/${d.orderId}`),
        modal: { ondismiss: () => setBusy(false) },
      })
      rzp.on('payment.failed', () => setError('Payment failed. You have not been charged. Please try again.'))
      rzp.open()
    } catch {
      setError('Network problem. Check your connection and try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-3">
      <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="lazyOnload" />
      <dl className="card space-y-2 text-sm">
        <div className="flex justify-between"><dt>Course fee</dt><dd>{formatINR(quote.base)}</dd></div>
        {quote.discount > 0 && <div className="flex justify-between text-emerald-700"><dt>Coupon</dt><dd>− {formatINR(quote.discount)}</dd></div>}
        <div className="flex justify-between"><dt>GST @ {quote.gstPercent}%</dt><dd>{formatINR(quote.gst)}</dd></div>
        <div className="flex justify-between border-t pt-2 text-base font-bold"><dt>Total</dt><dd>{formatINR(quote.total)}</dd></div>
      </dl>
      <label className="block text-sm font-medium" htmlFor="coupon">Coupon code (optional)</label>
      <input
        id="coupon" className="input" placeholder="Enter a code" value={coupon}
        onChange={(e) => setCoupon(e.target.value.toUpperCase())} maxLength={40} autoComplete="off"
      />
      {checking && <p className="text-sm text-slate-500">Checking the code…</p>}
      {couponError && <p role="alert" className="text-sm text-red-600">{couponError}</p>}
      {!checking && !couponError && quote.discount > 0 && <p className="text-sm text-emerald-700">Coupon applied. GST is calculated after the discount.</p>}
      <button className="btn w-full" onClick={pay} disabled={busy || checking || Boolean(couponError)}>{busy ? 'Please wait…' : `Pay ${formatINR(quote.total)}`}</button>
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
    </div>
  )
}
