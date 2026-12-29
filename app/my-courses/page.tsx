import type { Metadata } from 'next'
import Link from 'next/link'
import { requireUser } from '@/lib/auth'
import { db } from '@/lib/db'
import { getCatalog, flattenLessons } from '@/lib/catalog'
import { decideAccess } from '@/lib/access'
import { getProgress } from '@/lib/student'

export const metadata: Metadata = { title: 'My courses', robots: { index: false } }

export default async function MyCourses() {
  const user = await requireUser('/my-courses')
  const { data: enrollments } = await db.from('enrollments')
    .select('status, expires_at, courses(slug)').eq('user_id', user.id)

  const cards = []
  for (const e of enrollments ?? []) {
    if (!decideAccess({ isPreview: false, loggedIn: true, enrollment: e }).ok) continue
    const catalog = await getCatalog((e as any).courses.slug)
    if (!catalog) continue
    const lessons = flattenLessons(catalog)
    const progress = await getProgress(user.id, lessons.map((l) => l.id))
    const done = lessons.filter((l) => progress.get(l.id)?.completed).length
    cards.push({ catalog, percent: lessons.length ? Math.round((done / lessons.length) * 100) : 0 })
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="text-2xl font-bold">My courses</h1>
      {cards.length === 0 && (
        <p className="mt-6 text-slate-600">You are not enrolled in any course yet. <Link href="/" className="underline">See the course</Link>.</p>
      )}
      <div className="mt-6 space-y-4">
        {cards.map(({ catalog, percent }) => (
          <div key={catalog.course.id} className="card flex items-center justify-between gap-4">
            <div className="min-w-0 flex-1">
              <h2 className="font-semibold">{catalog.course.title}</h2>
              <div className="mt-2 h-2 rounded bg-slate-100"><div className="h-2 rounded bg-indigo-600" style={{ width: `${percent}%` }} /></div>
              <p className="mt-1 text-sm text-slate-600">{percent}% complete</p>
            </div>
            <Link href={`/learn/${catalog.course.slug}`} className="btn">{percent > 0 ? 'Continue' : 'Start'}</Link>
          </div>
        ))}
      </div>
    </div>
  )
}
