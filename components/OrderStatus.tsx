'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'

type Status = 'created' | 'paid' | 'refunded'

/** Polls every 2 seconds. Shows "Start learning" only once the webhook has marked the order paid. */
export default function OrderStatus({
  orderId, initial, slug, totalPaise, courseTitle,
}: { orderId: string; initial: Status; slug: string; totalPaise: number; courseTitle: string }) {
  const [status, setStatus] = useState<Status>(initial)
  const [waited, setWaited] = useState(0)

  useEffect(() => {
    if (status !== 'created') return
    const t = setInterval(async () => {
      setWaited((w) => w + 2)
      const res = await fetch(`/api/orders/${orderId}/status`, { cache: 'no-store' }).catch(() => null)
      if (res?.ok) setStatus((await res.json()).status)
    }, 2000)
    return () => clearInterval(t)
  }, [status, orderId])

  // Fire the purchase event once per order, even if the page is reloaded.
  useEffect(() => {
    if (status !== 'paid') return
    const key = `purchase_tracked_${orderId}`
    if (localStorage.getItem(key)) return
    localStorage.setItem(key, '1')
    const value = totalPaise / 100
    const w = window as any
    w.gtag?.('event', 'purchase', { transaction_id: orderId, value, currency: 'INR', items: [{ item_name: courseTitle }] })
    w.fbq?.('track', 'Purchase', { value, currency: 'INR' }, { eventID: orderId })
  }, [status, orderId, totalPaise, courseTitle])

  if (status === 'paid') {
    return (
      <div className="card text-center">
        <p className="text-lg font-semibold text-green-700">Payment received. You are enrolled.</p>
        <Link href={`/learn/${slug}`} className="btn mt-4">Start learning</Link>
        <p className="mt-3 text-sm"><Link href={`/api/invoices/${orderId}`} className="underline">Download invoice</Link></p>
      </div>
    )
  }
  if (status === 'refunded') return <p className="card">This order was refunded and access was removed.</p>
  return (
    <div className="card text-center">
      <p className="font-semibold">Confirming your payment…</p>
      <p className="mt-2 text-sm text-slate-600">
        {waited < 60
          ? 'This usually takes a few seconds. You can close this page: access is granted once the payment is confirmed.'
          : 'This is taking longer than usual. If money left your account, access will appear shortly; otherwise contact support with this order ID: ' + orderId}
      </p>
    </div>
  )
}
