'use client'

import { useState } from 'react'
import Script from 'next/script'
import { useRouter } from 'next/navigation'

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

export default function CheckoutButton({ slug, label }: { slug: string; label: string }) {
  const router = useRouter()
  const [coupon, setCoupon] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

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
      <input
        className="input" placeholder="Coupon code (optional)" value={coupon}
        onChange={(e) => setCoupon(e.target.value.toUpperCase())} maxLength={40}
      />
      <button className="btn w-full" onClick={pay} disabled={busy}>{busy ? 'Please wait…' : label}</button>
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
    </div>
  )
}
