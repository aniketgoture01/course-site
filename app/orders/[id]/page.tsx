import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { requireUser } from '@/lib/auth'
import { db } from '@/lib/db'
import OrderStatus from '@/components/OrderStatus'

export const metadata: Metadata = { title: 'Your order', robots: { index: false } }

export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const user = await requireUser(`/orders/${id}`)
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound()

  const { data: order } = await db.from('orders')
    .select('id, status, total_paise, courses(slug, title)')
    .eq('id', id).eq('user_id', user.id).maybeSingle()
  if (!order) notFound()
  const course = (order as any).courses as { slug: string; title: string }

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <h1 className="mb-6 text-2xl font-bold">{course.title}</h1>
      <OrderStatus
        orderId={order.id} initial={order.status} slug={course.slug}
        totalPaise={order.total_paise} courseTitle={course.title}
      />
    </div>
  )
}
