import type { Metadata } from 'next'
import Link from 'next/link'
import { requireUser } from '@/lib/auth'
import { db } from '@/lib/db'
import { formatINR } from '@/lib/pricing'
import { signOut } from '@/app/login/actions'

export const metadata: Metadata = { title: 'Account', robots: { index: false } }

export default async function AccountPage() {
  const user = await requireUser('/account')
  const [{ data: orders }, { data: devices }] = await Promise.all([
    db.from('orders').select('id, status, total_paise, invoice_no, created_at, courses(title)')
      .eq('user_id', user.id).order('created_at', { ascending: false }),
    db.from('devices').select('device_id, user_agent, last_seen').eq('user_id', user.id),
  ])

  return (
    <div className="mx-auto max-w-2xl space-y-8 px-4 py-12">
      <h1 className="text-2xl font-bold">Account</h1>

      <section className="card text-sm">
        <h2 className="mb-2 font-semibold">Profile</h2>
        <p>{user.name}</p><p>{user.email}</p><p>{user.phone}</p><p>{user.state}</p>
        {user.gstin && <p>GSTIN {user.gstin}</p>}
        <Link href="/onboarding?next=/account" className="mt-2 inline-block underline">Edit details</Link>
      </section>

      <section>
        <h2 className="mb-2 font-semibold">Devices ({devices?.length ?? 0} of 2)</h2>
        <ul className="space-y-1 text-sm">
          {(devices ?? []).map((d: any) => (
            <li key={d.device_id} className="truncate">{d.user_agent ?? 'Unknown device'}</li>
          ))}
        </ul>
        <Link href="/devices" className="mt-2 inline-block text-sm underline">Manage devices</Link>
      </section>

      <section>
        <h2 className="mb-2 font-semibold">Orders</h2>
        {(orders ?? []).length === 0 && <p className="text-sm text-slate-600">No orders yet.</p>}
        <ul className="space-y-2">
          {(orders ?? []).map((o: any) => (
            <li key={o.id} className="card card-hover flex items-center justify-between gap-3 text-sm">
              <div>
                <p className="font-medium">{o.courses.title}</p>
                <p className="text-slate-500">{new Date(o.created_at).toLocaleDateString('en-IN')} · {formatINR(o.total_paise)} · {o.status}</p>
              </div>
              {o.status !== 'created' && o.invoice_no && (
                <a className="btn-ghost" href={`/api/invoices/${o.id}`}>Invoice</a>
              )}
            </li>
          ))}
        </ul>
      </section>

      <form action={signOut}><button className="btn-ghost">Log out</button></form>
    </div>
  )
}
