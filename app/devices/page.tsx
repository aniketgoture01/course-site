import type { Metadata } from 'next'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { db } from '@/lib/db'
import { getUser } from '@/lib/auth'
import { removeDevice } from './actions'
import { deviceLabel } from '@/lib/device-label'
import { formatDateTime } from '@/lib/format'
import ConfirmButton from '@/components/ConfirmButton'

export const metadata: Metadata = { title: 'Your devices', robots: { index: false } }

export default async function DevicesPage({ searchParams }: { searchParams: Promise<{ limit?: string; error?: string }> }) {
  const user = await getUser()
  if (!user) redirect('/login?next=/devices')
  const sp = await searchParams
  const current = (await cookies()).get('device_id')?.value

  const { data: devices } = await db
    .from('devices').select('device_id, user_agent, last_seen')
    .eq('user_id', user.id).order('last_seen', { ascending: false })
  const mine = (devices ?? []).some((d: any) => d.device_id === current)

  return (
    <div className="mx-auto max-w-xl px-4 py-12">
      <h1 className="text-2xl font-bold">{mine ? 'Your devices' : 'Device limit reached'}</h1>
      <p className="mt-2 text-slate-600">
        Each account works on up to two devices.
        {!mine && ' Remove one below to use this device.'}
      </p>
      {sp.error === 'limit' && (
        <p role="alert" className="mt-4 rounded bg-amber-50 p-3 text-sm text-amber-800">
          You have already removed 2 devices in the last 30 days. Please contact support to change a device.
        </p>
      )}
      <ul className="mt-6 space-y-3">
        {(devices ?? []).map((d: any) => (
          <li key={d.device_id} className="card card-hover flex items-center justify-between gap-4">
            <div className="min-w-0 text-sm">
              <p className="truncate font-medium">{deviceLabel(d.user_agent)}</p>
              <p className="text-slate-500">
                Last used {formatDateTime(d.last_seen)}
              </p>
            </div>
            {d.device_id === current ? (
              <span className="shrink-0 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-800">This device</span>
            ) : (
              <form action={removeDevice}>
                <input type="hidden" name="device" value={d.device_id} />
                <ConfirmButton className="btn-ghost text-sm" message="Remove this device? You can remove only 2 devices in 30 days.">Remove</ConfirmButton>
              </form>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}
