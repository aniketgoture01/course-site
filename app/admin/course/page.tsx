import { requireAdmin } from '@/lib/auth'
import { db } from '@/lib/db'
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
      {(courses ?? []).map((c: any) => (
        <AdminForm key={c.id} action="course" className="card space-y-3">
          <Hidden name="id" value={c.id} />
          <p className="text-xs text-slate-500">Page: /courses/{c.slug}</p>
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
