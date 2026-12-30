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
  const visible = query
    ? courses.filter((course) => `${course.title} ${course.description ?? ''}`.toLowerCase().includes(query.toLowerCase()))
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
      <p className="text-xs font-semibold uppercase tracking-wide text-emerald-600">{site.name}</p>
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
          return (
            <li key={c.id}>
              <Link href={`/courses/${c.slug}`} className="card card-hover flex h-full flex-col">
                <h2 className="text-2xl font-extrabold tracking-tight">{c.title}</h2>
                {c.description && <p className="mt-2 flex-1 text-slate-600">{c.description}</p>}
                <p className="mt-4 text-sm text-slate-500">{c.lessonCount} lessons</p>
                <p className="mt-1 text-2xl font-extrabold">{formatINR(price.total)}</p>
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
