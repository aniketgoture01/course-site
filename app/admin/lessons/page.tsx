import Link from 'next/link'
import { requireAdmin } from '@/lib/auth'
import { db } from '@/lib/db'

export default async function AdminLessons() {
  await requireAdmin()
  const { data: courses } = await db.from('courses')
    .select('id, title, slug, modules(lessons(id))')
    .order('title')

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold">Lessons</h1>
      <p className="text-sm text-slate-500">Choose the course whose lessons you want to add, edit, or delete.</p>
      {(courses ?? []).length === 0 && <p className="text-sm text-slate-500">No courses yet. Create one on the Course page first.</p>}
      <div className="grid gap-3">
        {(courses ?? []).map((c: any) => {
          const lessonCount = (c.modules ?? []).reduce((n: number, m: any) => n + (m.lessons?.length ?? 0), 0)
          const moduleCount = c.modules?.length ?? 0
          return (
            <div key={c.id} className="card card-hover flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-semibold">{c.title}</h2>
                <p className="text-sm text-slate-500">{moduleCount} {moduleCount === 1 ? 'module' : 'modules'} · {lessonCount} {lessonCount === 1 ? 'lesson' : 'lessons'}</p>
              </div>
              <Link href={`/admin/lessons/${c.id}`} className="btn">Edit lessons</Link>
            </div>
          )
        })}
      </div>
    </div>
  )
}
