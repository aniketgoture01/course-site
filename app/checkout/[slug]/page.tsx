import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import { requireUser } from '@/lib/auth'
import { db } from '@/lib/db'
import { getCatalog } from '@/lib/catalog'
import { computePrice } from '@/lib/pricing'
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
      <h1 className="page-title">{catalog.course.title}</h1>
      <p className="mt-2 text-sm text-slate-600">A coupon lowers the course fee first. GST is worked out on what is left.</p>
      <div className="mt-6">
        <CheckoutButton slug={slug} initial={{ base: p.base, discount: 0, gst: p.gst, total: p.total, gstPercent: Number(catalog.course.gst_percent) }} />
      </div>
      <p className="mt-4 text-xs text-slate-500">Logged in as {user.email}. Payments are processed by Razorpay.</p>
    </div>
  )
}
