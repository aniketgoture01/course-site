import Link from 'next/link'
import { requireAdmin } from '@/lib/auth'
import { db } from '@/lib/db'
import { formatINR } from '@/lib/pricing'
import { AdminForm, Flash, Hidden } from '@/components/AdminUI'

export default async function AdminCourse({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  await requireAdmin()
  const sp = await searchParams
  const { data: courses } = await db.from('courses').select('*').order('title')

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold">Courses</h1>
      <Flash {...sp} />
      <AdminForm action="course-create" className="card space-y-3">
        <h2 className="font-semibold">Add a course</h2>
        <p className="text-sm text-slate-500">This creates a separate course. Add its modules and lessons on the Lessons page. Leave Published off until the lessons are ready.</p>
        <label className="block text-sm">Title
          <input name="title" className="input" required placeholder="Portrait lighting" /></label>
        <label className="block text-sm">Slug, used in the link
          <input name="slug" className="input" required placeholder="portrait-lighting" pattern="[a-z0-9]+(-[a-z0-9]+)*" /></label>
        <label className="block text-sm">Description
          <textarea name="description" className="input" rows={3} /></label>
        <div className="flex gap-3">
          <label className="text-sm">Price in rupees, before GST
            <input name="price_rupees" type="number" step="0.01" min="0" className="input" required /></label>
          <label className="text-sm">GST %
            <input name="gst_percent" type="number" step="0.01" min="0" className="input" defaultValue={18} required /></label>
        </div>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="is_published" /> Published</label>
        <button className="btn">Create course</button>
      </AdminForm>
      <section>
        <h2 className="mb-3 font-semibold">Created courses</h2>
        {(courses ?? []).length === 0 && <p className="text-sm text-slate-500">No courses yet.</p>}
        <ul className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white">
          {(courses ?? []).map((c: any) => (
            <li key={c.id}>
              <details className="group">
                <summary className="flex cursor-pointer list-none flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3.5 transition duration-150 hover:bg-emerald-50 [&::-webkit-details-marker]:hidden">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-sm font-bold text-emerald-800">
                    {String(c.title).trim().slice(0, 1).toUpperCase()}
                  </span>
                  <span className="min-w-40 flex-1">
                    <span className="block font-semibold">{c.title}</span>
                    <span className="block text-sm text-slate-500">/courses/{c.slug}</span>
                  </span>
                  <span className="text-sm font-semibold">{formatINR(c.price_paise)}</span>
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${c.is_published ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'}`}>
                    {c.is_published ? 'Published' : 'Draft'}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-white px-3 py-1 text-sm font-semibold text-emerald-700 transition group-open:border-emerald-600 group-open:bg-emerald-600 group-open:text-white">
                    <span className="group-open:hidden">Edit</span>
                    <span className="hidden group-open:inline">Close</span>
                    <svg viewBox="0 0 20 20" className="h-4 w-4 transition duration-200 group-open:rotate-180" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" d="m5 8 5 5 5-5" />
                    </svg>
                  </span>
                </summary>
                <AdminForm action="course" className="space-y-3 border-t border-slate-100 px-4 py-4">
                  <Hidden name="id" value={c.id} />
                  <input name="title" className="input" defaultValue={c.title} required />
                  <textarea name="description" className="input" rows={3} defaultValue={c.description ?? ''} />
                  <div className="flex gap-3">
                    <label className="text-sm">Price in rupees, before GST
                      <input name="price_rupees" type="number" step="0.01" min="0" className="input" defaultValue={c.price_paise / 100} required /></label>
                    <label className="text-sm">GST %
                      <input name="gst_percent" type="number" step="0.01" min="0" className="input" defaultValue={c.gst_percent} required /></label>
                  </div>
                  <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="is_published" defaultChecked={c.is_published} /> Published</label>
                  <div className="flex flex-wrap gap-2">
                    <button className="btn">Save</button>
                    <Link href={`/admin/lessons/${c.id}`} className="btn-ghost">Edit lessons</Link>
                  </div>
                </AdminForm>
              </details>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
