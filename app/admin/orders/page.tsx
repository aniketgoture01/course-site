import { requireAdmin } from '@/lib/auth'
import { db } from '@/lib/db'
import { formatINR } from '@/lib/pricing'
import { AdminForm, Flash, Hidden, LoadError } from '@/components/AdminUI'
import { formatDateTime } from '@/lib/format'

export default async function AdminOrders({
  searchParams,
}: { searchParams: Promise<{ q?: string; status?: string; ok?: string; error?: string }> }) {
  await requireAdmin()
  const sp = await searchParams
  const status = ['created', 'paid', 'refunded'].includes(sp.status ?? '') ? sp.status! : ''
  const { data: orders, error: loadError } = await db.rpc('admin_search_orders', { p_q: (sp.q ?? '').trim(), p_status: status })

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">Orders</h1>
      <Flash ok={sp.ok} error={sp.error} />
      <LoadError error={loadError} what="orders" />
      <form className="flex gap-2">
        <input name="q" defaultValue={sp.q} className="input" placeholder="Email, phone or payment ID" />
        <select name="status" defaultValue={status} className="input w-40">
          <option value="">All</option><option>created</option><option>paid</option><option>refunded</option>
        </select>
        <button className="btn">Search</button>
      </form>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead><tr className="border-b text-slate-500"><th className="p-2">Date</th><th>Email</th><th>Phone</th><th>Payment</th><th>Total</th><th>Status</th><th /></tr></thead>
          <tbody>
            {(orders ?? []).map((o: any) => (
              <tr key={o.id} className="border-b align-top">
                <td className="p-2">{formatDateTime(o.created_at)}</td>
                <td>{o.email}</td><td>{o.phone}</td>
                <td className="font-mono text-xs">{o.razorpay_payment_id ?? o.razorpay_order_id}</td>
                <td>{formatINR(o.total_paise)}</td><td>{o.status}</td>
                <td className="flex gap-1 py-1">
                  {o.status === 'created' && (
                    <AdminForm action="order-check"><Hidden name="order_id" value={o.id} /><button className="btn-ghost text-xs">Check payment</button></AdminForm>
                  )}
                  {o.status === 'paid' && (
                    <AdminForm action="email-resend"><Hidden name="order_id" value={o.id} /><button className="btn-ghost text-xs">Resend email</button></AdminForm>
                  )}
                  {o.invoice_no && <a className="btn-ghost text-xs" href={`/api/invoices/${o.id}`}>Invoice</a>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!loadError && (orders ?? []).length === 0 && <p className="text-sm text-slate-600">No orders found.</p>}
    </div>
  )
}
