import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import { requireUser } from '@/lib/auth'
import { db } from '@/lib/db'
import { getCatalog } from '@/lib/catalog'
import { computePrice, formatINR } from '@/lib/pricing'
import CheckoutButton from '@/components/CheckoutButton'

export const metadata: Metadata = { title: 'Checkout', robots: { index: false } }

export default async function CheckoutPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const user = await requireUser(`/checkout/${slug}`)
  const catalog = await getCatalog(slug)
  if (!catalog) notFound()

  const { data: owned } = await db.from('enrollments').select('status')
    .eq('user_id', user.id).eq('course_id', catalog.course.id).eq('status', 'active').maybeSingle()
  if (owned) redirect(`/learn/${slug}`)

  const p = computePrice(catalog.course.price_paise, Number(catalog.course.gst_percent))
  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <h1 className="text-2xl font-bold">{catalog.course.title}</h1>
      <dl className="card mt-6 space-y-2 text-sm">
        <div className="flex justify-between"><dt>Course fee</dt><dd>{formatINR(p.base)}</dd></div>
        <div className="flex justify-between"><dt>GST @ {Number(catalog.course.gst_percent)}%</dt><dd>{formatINR(p.gst)}</dd></div>
        <div className="flex justify-between border-t pt-2 text-base font-bold"><dt>Total</dt><dd>{formatINR(p.total)}</dd></div>
      </dl>
      <p className="mt-2 text-xs text-slate-500">A coupon is applied before GST and reduces the total shown here.</p>
      <div className="mt-6"><CheckoutButton slug={slug} label={`Pay ${formatINR(p.total)}`} /></div>
      <p className="mt-4 text-xs text-slate-500">Logged in as {user.email}. Payments are processed by Razorpay.</p>
    </div>
  )
}
