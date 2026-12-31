import { requireAdmin } from '@/lib/auth'
import { db } from '@/lib/db'
import { AdminForm, Flash, Hidden, LoadError } from '@/components/AdminUI'
import { formatDate } from '@/lib/format'

export default async function AdminStudents({
  searchParams,
}: { searchParams: Promise<{ q?: string; ok?: string; error?: string }> }) {
  await requireAdmin()
  const sp = await searchParams
  const [{ data: students, error: loadError }, { data: courses }] = await Promise.all([
    db.rpc('admin_search_students', { p_q: (sp.q ?? '').trim() }),
    db.from('courses').select('id, title'),
  ])
  const ids = (students ?? []).map((s: any) => s.id)
  const { data: devices } = ids.length
    ? await db.from('devices').select('user_id, device_id, user_agent').in('user_id', ids)
    : { data: [] as any[] }
  const { data: paid } = ids.length
    ? await db.from('enrollments').select('user_id, course_id, orders!inner(status)')
      .in('user_id', ids).eq('orders.status', 'paid')
    : { data: [] as any[] }
  // Paid students have lifetime access, so they get no expiry form. The database refuses it too.
  const paidKeys = new Set((paid ?? []).map((e: any) => `${e.user_id}-${e.course_id}`))

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold">Students</h1>
      <Flash ok={sp.ok} error={sp.error} />
      <LoadError error={loadError} what="students" />
      {!loadError && (students ?? []).length === 0 && <p className="text-sm text-slate-600">No students found.</p>}

      <AdminForm action="enroll" className="card flex flex-wrap items-end gap-2">
        <label className="text-sm">Enroll by email<input name="email" type="email" className="input" required /></label>
        <label className="text-sm">Course
          <select name="course_id" className="input">{(courses ?? []).map((c: any) => <option key={c.id} value={c.id}>{c.title}</option>)}</select></label>
        <label className="text-sm">Expires (temporary access only)<input name="expires_at" type="date" className="input" /></label>
        <button className="btn">Enroll</button>
      </AdminForm>

      <form className="flex gap-2"><input name="q" defaultValue={sp.q} className="input" placeholder="Search email, name or phone" /><button className="btn">Search</button></form>

      <div className="space-y-3">
        {(students ?? []).map((s: any) => (
          <div key={`${s.id}-${s.course_id}`} className="card space-y-2 text-sm">
            <p className="font-medium">{s.name ?? '(no name)'} · {s.email} · {s.phone ?? 'no phone'}</p>
            <p className="text-slate-500">Enrollment: {s.enrollment_status ?? 'none'}{s.expires_at && ` · expires ${formatDate(s.expires_at)}`}{s.enrollment_status === 'active' && paidKeys.has(`${s.id}-${s.course_id}`) && ' · paid, lifetime access'}</p>
            {s.course_id && (
              <div className="flex flex-wrap items-center gap-2">
                <AdminForm action="revoke" confirmMessage={`Remove access to this course for ${s.email}?`}><Hidden name="user_id" value={s.id} /><Hidden name="course_id" value={s.course_id} /><button className="btn-ghost text-red-600">Revoke access</button></AdminForm>
                {!paidKeys.has(`${s.id}-${s.course_id}`) && (
                  <AdminForm action="expiry" className="flex gap-1"><Hidden name="user_id" value={s.id} /><Hidden name="course_id" value={s.course_id} />
                    <input name="expires_at" type="date" className="input" /><button className="btn-ghost">Set expiry</button></AdminForm>
                )}
              </div>
            )}
            <div className="space-y-1">
              {(devices ?? []).filter((d: any) => d.user_id === s.id).map((d: any) => (
                <AdminForm key={d.device_id} action="device-remove" confirmMessage={`Remove this device from ${s.email}?`} className="flex items-center gap-2">
                  <Hidden name="user_id" value={s.id} /><Hidden name="device_id" value={d.device_id} />
                  <span className="truncate text-xs text-slate-600">{d.user_agent}</span>
                  <button className="btn-ghost text-xs">Remove device</button>
                </AdminForm>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
