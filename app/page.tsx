import Link from 'next/link'
import type { Metadata } from 'next'
import { getCatalog, listPublishedCourses } from '@/lib/catalog'
import { computePrice, formatINR } from '@/lib/pricing'
import { site } from '@/lib/site'
import CourseSales from '@/components/CourseSales'

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  const courses = await listPublishedCourses().catch(() => [])
  if (courses.length === 1) {
    return { title: courses[0].title, description: courses[0].description ?? site.subheadline, alternates: { canonical: '/' } }
  }
  return { title: site.name, description: site.subheadline, alternates: { canonical: '/' } }
}

export default async function Home({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  let courses: Awaited<ReturnType<typeof listPublishedCourses>> = []
  try {
    courses = await listPublishedCourses()
  } catch (err) {
    console.error('[home] catalog unavailable', err)
  }
  const query = ((await searchParams).q ?? '').trim()
  const needle = query.toLowerCase()
  const visible = query
    ? courses.filter((course) => `${course.title} ${course.description ?? ''} ${course.lessonTitles.join(' ')}`.toLowerCase().includes(needle))
    : courses

  if (courses.length === 0) {
    return <div className="mx-auto max-w-3xl px-4 py-24 text-center text-slate-600">No courses are published right now.</div>
  }

  if (!query && courses.length === 1) {
    const catalog = await getCatalog(courses[0].slug)
    if (!catalog) return <div className="mx-auto max-w-3xl px-4 py-24 text-center text-slate-600">The course is not available right now.</div>
    return <CourseSales catalog={catalog} />
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-14">
      <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">{site.name}</p>
      <h1 className="page-title mt-1">{query ? `Results for “${query}”` : 'Courses'}</h1>
      <p className="mt-2 max-w-2xl text-slate-600">
        {query ? `${visible.length} ${visible.length === 1 ? 'course matches' : 'courses match'} your search.` : 'Pick a course. Each one is sold and taught separately.'}
      </p>
      {visible.length === 0 && (
        <p className="mt-8 text-slate-600">Nothing matches that search. <Link href="/" className="font-semibold text-emerald-700 underline">Browse all courses</Link>.</p>
      )}
      <ul className="mt-8 grid gap-5 md:grid-cols-2">
        {visible.map((c) => {
          const price = computePrice(c.price_paise, c.gst_percent)
          const length = lengthLabel(c.durationSeconds)
          const lessonHit = query
            ? c.lessonTitles.find((title) => title.toLowerCase().includes(query.toLowerCase()))
            : undefined
          return (
            <li key={c.id}>
              <Link href={`/courses/${c.slug}`} className="card card-hover flex h-full flex-col">
                <div className="flex items-start gap-4">
                  <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-xl font-bold text-emerald-800" aria-hidden>
                    {c.title.trim().slice(0, 1).toUpperCase()}
                  </span>
                  <div className="min-w-0">
                    <h2 className="text-2xl font-extrabold tracking-tight">{c.title}</h2>
                    <p className="mt-1 text-sm text-slate-500">
                      {c.lessonCount} {c.lessonCount === 1 ? 'lesson' : 'lessons'}
                      {length ? ` · ${length}` : ''}
                    </p>
                  </div>
                </div>
                {c.previewCount > 0 && (
                  <p className="mt-3 w-fit rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                    {c.previewCount} free {c.previewCount === 1 ? 'preview' : 'previews'}
                  </p>
                )}
                {c.description && <p className="mt-3 flex-1 text-slate-600">{c.description}</p>}
                {lessonHit && (
                  <p className="mt-2 text-sm text-slate-600">Includes the lesson “{lessonHit}”.</p>
                )}
                <p className="mt-4 text-2xl font-extrabold">{formatINR(price.total)}</p>
                <p className="text-xs text-slate-500">{formatINR(price.base)} + {formatINR(price.gst)} GST</p>
                <span className="btn mt-5">View course</span>
              </Link>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

function lengthLabel(seconds: number): string | null {
  if (!seconds) return null
  const minutes = Math.round(seconds / 60)
  if (minutes < 60) return `${Math.max(minutes, 1)} min`
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  return rest ? `${hours}h ${rest}m` : `${hours}h`
}
