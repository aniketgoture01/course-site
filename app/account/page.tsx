import type { Metadata } from 'next'
import Link from 'next/link'
import { requireUser } from '@/lib/auth'
import { db } from '@/lib/db'
import { formatINR } from '@/lib/pricing'
import { signOut } from '@/app/login/actions'
import PasswordForm from './PasswordForm'

export const metadata: Metadata = { title: 'Account', robots: { index: false } }

function initials(name: string | null) {
  const parts = (name ?? '').trim().split(/\s+/).filter(Boolean)
  const letters = parts.slice(0, 2).map((part) => part[0]?.toUpperCase() ?? '')
  return letters.join('') || '?'
}

function deviceName(ua: string | null) {
  if (!ua) return 'Unknown device'
  const browser = /Edg\//.test(ua) ? 'Edge'
    : /OPR\//.test(ua) ? 'Opera'
    : /Chrome\//.test(ua) ? 'Chrome'
    : /Firefox\//.test(ua) ? 'Firefox'
    : /Safari\//.test(ua) ? 'Safari'
    : 'Browser'
  const os = /iPhone|iPad/.test(ua) ? 'iOS'
    : /Android/.test(ua) ? 'Android'
    : /Mac OS X/.test(ua) ? 'Mac'
    : /Windows/.test(ua) ? 'Windows'
    : /Linux/.test(ua) ? 'Linux'
    : ''
  return os ? `${browser} on ${os}` : browser
}

const statusLabel: Record<string, string> = { paid: 'Paid', created: 'Pending', refunded: 'Refunded' }
const statusStyle: Record<string, string> = {
  paid: 'bg-emerald-100 text-emerald-800',
  created: 'bg-amber-100 text-amber-800',
  refunded: 'bg-slate-100 text-slate-600',
}

export default async function AccountPage() {
  const user = await requireUser('/account')
  const [{ data: orders }, { data: devices }] = await Promise.all([
    db.from('orders').select('id, status, total_paise, invoice_no, created_at, courses(title)')
      .eq('user_id', user.id).order('created_at', { ascending: false }),
    db.from('devices').select('device_id, user_agent, last_seen').eq('user_id', user.id)
      .order('last_seen', { ascending: false }),
  ])
  const place = [user.village, user.state, user.pincode].filter(Boolean).join(', ')
  const deviceCount = devices?.length ?? 0

  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      <div className="mb-6 flex items-start justify-between gap-4">
        <div>
          <h1 className="page-title">Account</h1>
          <p className="mt-1 text-sm text-slate-600">Your details, password, devices, and invoices.</p>
        </div>
        <form action={signOut}>
          <button className="group inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-400 active:translate-y-0 active:scale-[0.98]">
            Log out
            <svg viewBox="0 0 20 20" className="h-4 w-4 transition duration-200 group-hover:translate-x-1" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M8 5H5.5A1.5 1.5 0 0 0 4 6.5v7A1.5 1.5 0 0 0 5.5 15H8" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M11 7.5 13.5 10 11 12.5M13.5 10H8" />
            </svg>
          </button>
        </form>
      </div>

      <div className="space-y-4">
        <section className="card">
          <div className="flex items-start justify-between gap-4">
            <div className="flex min-w-0 items-center gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-base font-semibold text-emerald-800" aria-hidden>
                {initials(user.name)}
              </div>
              <div className="min-w-0">
                <h2 className="truncate text-lg font-semibold">{user.name}</h2>
                <p className="truncate text-sm text-slate-600">{user.email}</p>
              </div>
            </div>
            <Link href="/onboarding?next=/account" className="btn-ghost shrink-0 text-sm">Edit</Link>
          </div>
          <div className="mt-5 grid gap-4 border-t border-slate-100 pt-5 text-sm sm:grid-cols-2">
            <p>
              <span className="block text-slate-500">Phone</span>
              <span className="mt-0.5 block font-medium">{user.phone}</span>
            </p>
            <p>
              <span className="block text-slate-500">Place</span>
              <span className="mt-0.5 block font-medium">{place}</span>
            </p>
            {user.gstin && (
              <p>
                <span className="block text-slate-500">GSTIN</span>
                <span className="mt-0.5 block font-medium">{user.gstin}</span>
              </p>
            )}
          </div>
        </section>

        <section className="card">
          <h2 className="font-semibold">Password</h2>
          <p className="mt-1 text-sm text-slate-600">
            Choose a password for {user.email}. At least 8 characters. You stay signed in on this device.
          </p>
          <PasswordForm />
        </section>

        <section className="card">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-semibold">Devices</h2>
            <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-800">
              {deviceCount} of 2
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-600">A course can be watched on two devices.</p>
          {deviceCount === 0 ? (
            <p className="mt-4 text-sm text-slate-600">No devices yet.</p>
          ) : (
            <ul className="mt-4 divide-y divide-slate-100">
              {(devices ?? []).map((d: { device_id: string; user_agent: string | null; last_seen: string }) => (
                <li key={d.device_id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="min-w-0">
                    <p className="font-medium">{deviceName(d.user_agent)}</p>
                    <p className="text-sm text-slate-500">
                      Last used {new Date(d.last_seen).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <Link href="/devices" className="mt-4 inline-block text-sm font-medium text-emerald-700 hover:text-emerald-800">
            Manage devices
          </Link>
        </section>

        <section className="card">
          <h2 className="font-semibold">Orders</h2>
          {(orders ?? []).length === 0 ? (
            <div className="mt-4 rounded-lg bg-slate-50 px-4 py-6 text-center">
              <p className="font-medium">No orders yet</p>
              <p className="mt-1 text-sm text-slate-600">When you buy a course, the receipt and invoice show up here.</p>
              <Link href="/" className="btn mt-4">Browse courses</Link>
            </div>
          ) : (
            <ul className="mt-4 divide-y divide-slate-100">
              {(orders ?? []).map((o: any) => (
                <li key={o.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{o.courses.title}</p>
                    <p className="mt-0.5 text-sm text-slate-500">
                      {new Date(o.created_at).toLocaleDateString('en-IN', { dateStyle: 'medium' })} · {formatINR(o.total_paise)}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${statusStyle[o.status] ?? 'bg-slate-100 text-slate-600'}`}>
                      {statusLabel[o.status] ?? o.status}
                    </span>
                    {o.status !== 'created' && o.invoice_no && (
                      <a className="btn-ghost px-3 py-1.5 text-sm" href={`/api/invoices/${o.id}`}>Invoice</a>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  )
}
