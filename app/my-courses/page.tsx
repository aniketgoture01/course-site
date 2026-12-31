import type { Metadata } from 'next'
import Link from 'next/link'
import { requireUser } from '@/lib/auth'
import { db } from '@/lib/db'
import { getCatalog, flattenLessons } from '@/lib/catalog'
import { decideAccess } from '@/lib/access'
import { getProgress } from '@/lib/student'
import { formatDate } from '@/lib/format'
import ProgressBar from '@/components/ProgressBar'

export const metadata: Metadata = { title: 'My courses', robots: { index: false } }

export default async function MyCourses() {
  const user = await requireUser('/my-courses')
  const { data: enrollments } = await db.from('enrollments')
    .select('status, expires_at, courses(slug)').eq('user_id', user.id)

  const cards = []
  for (const e of enrollments ?? []) {
    if (!decideAccess({ isPreview: false, loggedIn: true, enrollment: e }).ok) continue
    const catalog = await getCatalog((e as any).courses.slug, true)
    if (!catalog) continue
    const lessons = flattenLessons(catalog)
    const progress = await getProgress(user.id, lessons.map((l) => l.id))
    const done = lessons.filter((l) => progress.get(l.id)?.completed).length
    cards.push({
      catalog,
      expiresAt: e.expires_at as string | null,
      done,
      total: lessons.length,
      percent: lessons.length ? Math.round((done / lessons.length) * 100) : 0,
    })
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      <h1 className="page-title">My courses</h1>
      <p className="mt-1 text-sm text-slate-600">
        {cards.length === 0 ? 'Courses you buy will show up here.' : 'Pick up where you left off.'}
      </p>

      {cards.length === 0 ? (
        <section className="card mt-6 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-800" aria-hidden="true">
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 6.5A2.5 2.5 0 0 1 6.5 4H20v14.5A1.5 1.5 0 0 1 18.5 20H6.5A2.5 2.5 0 0 1 4 17.5v-11Z" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 17.5A2.5 2.5 0 0 1 6.5 15H20" />
            </svg>
          </div>
          <h2 className="mt-4 text-xl font-bold tracking-tight">No courses yet</h2>
          <p className="mx-auto mt-1 max-w-sm text-sm text-slate-600">
            Buy a course and it will appear here, with your progress and a button to start watching.
          </p>
          <Link href="/" className="btn mt-5">Browse courses</Link>
        </section>
      ) : (
        <div className="mt-6 space-y-4">
          {cards.map(({ catalog, expiresAt, done, total, percent }) => (
            <article key={catalog.course.id} className="card">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <h2 className="text-lg font-semibold">{catalog.course.title}</h2>
                  {catalog.course.description && (
                    <p className="mt-1 line-clamp-2 text-sm text-slate-600">{catalog.course.description}</p>
                  )}
                </div>
                <Link href={`/learn/${catalog.course.slug}`} className="btn shrink-0">
                  {percent > 0 ? 'Continue' : 'Start'}
                </Link>
              </div>
              <div className="mt-4">
                <div className="flex justify-between text-sm text-slate-600">
                  <span>{done} of {total} lessons</span>
                  <span>{percent}%</span>
                </div>
                <ProgressBar percent={percent} />
              </div>
              {expiresAt && (
                <p className="mt-3 text-sm text-slate-600">
                  Temporary access until {formatDate(expiresAt)}.{' '}
                  <Link href={`/checkout/${catalog.course.slug}`} className="font-semibold text-emerald-700 underline">Buy for lifetime access</Link>
                </p>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  )
}
