import { requireAdmin } from '@/lib/auth'
import { db } from '@/lib/db'
import { AdminForm, Flash, Hidden } from '@/components/AdminUI'

export default async function AdminCourse({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  await requireAdmin()
  const sp = await searchParams
  const { data: courses } = await db.from('courses').select('*').order('title')

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold">Course</h1>
      <Flash {...sp} />
      {(courses ?? []).map((c: any) => (
        <AdminForm key={c.id} action="course" className="card space-y-3">
          <Hidden name="id" value={c.id} />
          <p className="text-xs text-slate-500">Slug: {c.slug}</p>
          <input name="title" className="input" defaultValue={c.title} required />
          <textarea name="description" className="input" rows={4} defaultValue={c.description ?? ''} />
          <div className="flex gap-3">
            <label className="text-sm">Price in rupees, before GST
              <input name="price_rupees" type="number" step="0.01" min="0" className="input" defaultValue={c.price_paise / 100} required /></label>
            <label className="text-sm">GST %
              <input name="gst_percent" type="number" step="0.01" min="0" className="input" defaultValue={c.gst_percent} required /></label>
          </div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="is_published" defaultChecked={c.is_published} /> Published</label>
          <button className="btn">Save</button>
        </AdminForm>
      ))}
    </div>
  )
}
