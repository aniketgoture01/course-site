import Link from 'next/link'
import { notFound } from 'next/navigation'
import { requireAdmin } from '@/lib/auth'
import { db } from '@/lib/db'
import { AdminForm, Flash, Hidden } from '@/components/AdminUI'

export default async function AdminCourseLessons({
  params, searchParams,
}: {
  params: Promise<{ courseId: string }>
  searchParams: Promise<{ ok?: string; error?: string }>
}) {
  await requireAdmin()
  const { courseId } = await params
  const sp = await searchParams
  // Admin pages may read vdocipher_id: they are admin-only and never sent to students.
  const { data: course } = await db.from('courses')
    .select('id, title, modules(id, title, position, lessons(id, title, vdocipher_id, duration_seconds, position, is_preview))')
    .eq('id', courseId)
    .maybeSingle()
  if (!course) notFound()

  const modules = [...(course.modules ?? [])].sort((a: any, b: any) => a.position - b.position)

  return (
    <div className="space-y-6">
      <p><Link href="/admin/lessons" className="text-sm text-emerald-700">← All courses</Link></p>
      <h1 className="text-xl font-bold">{course.title}</h1>
      <Flash {...sp} />
      {modules.length === 0 && (
        <p className="text-sm text-slate-500">This course has no modules yet. Add a module, then add lessons inside it.</p>
      )}

      {modules.map((m: any) => (
        <div key={m.id} className="card space-y-3">
          <AdminForm action="module-save" className="flex gap-2">
            <Hidden name="id" value={m.id} /><Hidden name="course_id" value={course.id} />
            <input name="title" className="input" defaultValue={m.title} required />
            <input name="position" type="number" className="input w-24" defaultValue={m.position} required />
            <button className="btn-ghost">Save module</button>
          </AdminForm>

          {[...(m.lessons ?? [])].sort((a: any, b: any) => a.position - b.position).map((l: any) => (
            <div key={l.id} className="flex flex-wrap items-center gap-2 border-t pt-3">
              <AdminForm action="lesson-save" className="flex flex-1 flex-wrap items-center gap-2">
                <Hidden name="id" value={l.id} /><Hidden name="module_id" value={m.id} />
                <input name="title" className="input min-w-40 flex-1" defaultValue={l.title} required />
                <input name="vdocipher_id" className="input w-48" defaultValue={l.vdocipher_id} placeholder="VdoCipher video ID" required />
                <input name="duration_seconds" type="number" className="input w-24" defaultValue={l.duration_seconds ?? ''} placeholder="secs" />
                <input name="position" type="number" className="input w-20" defaultValue={l.position} required />
                <label className="text-sm"><input type="checkbox" name="is_preview" defaultChecked={l.is_preview} /> Preview</label>
                <button className="btn-ghost">Save</button>
              </AdminForm>
              <AdminForm action="lesson-move" className="flex gap-1">
                <Hidden name="id" value={l.id} />
                <button name="dir" value="up" className="btn-ghost px-2" aria-label="Move up">↑</button>
                <button name="dir" value="down" className="btn-ghost px-2" aria-label="Move down">↓</button>
              </AdminForm>
              <AdminForm action="lesson-delete" confirmMessage="Delete this lesson?"><Hidden name="id" value={l.id} /><button className="btn-ghost text-red-600">Delete</button></AdminForm>
            </div>
          ))}

          <AdminForm action="lesson-save" className="flex flex-wrap items-center gap-2 border-t pt-3">
            <Hidden name="module_id" value={m.id} />
            <input name="title" className="input min-w-40 flex-1" placeholder="New lesson title" required />
            <input name="vdocipher_id" className="input w-48" placeholder="VdoCipher video ID" required />
            <input name="duration_seconds" type="number" className="input w-24" placeholder="secs" />
            <input name="position" type="number" className="input w-20" defaultValue={(m.lessons?.length ?? 0) + 1} required />
            <label className="text-sm"><input type="checkbox" name="is_preview" /> Preview</label>
            <button className="btn">Add lesson</button>
          </AdminForm>
        </div>
      ))}

      <AdminForm action="module-save" className="flex gap-2">
        <Hidden name="course_id" value={course.id} />
        <input name="title" className="input" placeholder="New module title" required />
        <input name="position" type="number" className="input w-24" defaultValue={modules.length + 1} required />
        <button className="btn">Add module</button>
      </AdminForm>
    </div>
  )
}
