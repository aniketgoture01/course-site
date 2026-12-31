import { requireAdmin } from '@/lib/auth'
import { db } from '@/lib/db'
import { LoadError } from '@/components/AdminUI'

export default async function Suspicious() {
  await requireAdmin()
  const { data, error } = await db.rpc('admin_suspicious')
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">Suspicious use, last 7 days</h1>
      <p className="text-sm text-slate-500">Accounts with 4 or more IP addresses, or 150 or more plays. Possible account sharing.</p>
      <LoadError error={error} what="suspicious use" />
      <table className="w-full text-left text-sm">
        <thead><tr className="border-b text-slate-500"><th className="p-2">Email</th><th>IP addresses</th><th>Plays</th></tr></thead>
        <tbody>{(data ?? []).map((r: any) => (
          <tr key={r.user_id} className="border-b"><td className="p-2">{r.email}</td><td>{String(r.ips)}</td><td>{String(r.plays)}</td></tr>
        ))}</tbody>
      </table>
      {!error && (data ?? []).length === 0 && <p className="text-sm text-slate-600">Nothing suspicious.</p>}
    </div>
  )
}
