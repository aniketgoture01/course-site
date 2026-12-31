import { requireAdmin } from '@/lib/auth'
import { db } from '@/lib/db'
import { formatINR } from '@/lib/pricing'
import { AdminForm, Flash, Hidden } from '@/components/AdminUI'
import { formatDate } from '@/lib/format'

export default async function AdminCoupons({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  await requireAdmin()
  const sp = await searchParams
  const { data: coupons } = await db.from('coupons').select('*').order('created_at', { ascending: false })

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold">Coupons</h1>
      <Flash {...sp} />
      <AdminForm action="coupon-save" className="card flex flex-wrap items-end gap-2">
        <label className="text-sm">Code<input name="code" className="input uppercase" required /></label>
        <label className="text-sm">Type
          <select name="kind" className="input"><option value="percent">Percent</option><option value="fixed">Fixed (rupees)</option></select></label>
        <label className="text-sm">Value<input name="value" type="number" step="0.01" min="1" className="input w-28" required /></label>
        <label className="text-sm">Expires<input name="expires_at" type="date" className="input" /></label>
        <label className="text-sm">Max uses<input name="max_uses" type="number" min="1" className="input w-24" /></label>
        <button className="btn">Save coupon</button>
      </AdminForm>
      <p className="text-xs text-slate-500">The discount is applied before GST. A use is counted only when the order is paid.</p>
      <table className="w-full text-left text-sm">
        <thead><tr className="border-b text-slate-500"><th className="p-2">Code</th><th>Discount</th><th>Used</th><th>Expires</th><th>Active</th></tr></thead>
        <tbody>{(coupons ?? []).map((c: any) => (
          <tr key={c.code} className="border-b">
            <td className="p-2 font-mono">{c.code}</td>
            <td>{c.kind === 'percent' ? `${c.value}%` : formatINR(c.value)}</td>
            <td>{c.used_count}{c.max_uses ? ` / ${c.max_uses}` : ''}</td>
            <td>{c.expires_at ? formatDate(c.expires_at) : 'never'}</td>
            <td><AdminForm action="coupon-toggle"><Hidden name="code" value={c.code} /><Hidden name="active" value={String(!c.active)} />
              <button className="btn-ghost text-xs">{c.active ? 'Disable' : 'Enable'}</button></AdminForm></td>
          </tr>
        ))}</tbody>
      </table>
    </div>
  )
}
