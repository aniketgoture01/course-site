import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { requireUser } from '@/lib/auth'
import { db } from '@/lib/db'
import { getCatalog, flattenLessons } from '@/lib/catalog'
import { getEnrollment, getProgress } from '@/lib/student'
import LessonPlayer from '@/components/LessonPlayer'
import LessonNav from '@/components/LessonNav'

export async function generateMetadata({ params }: { params: Promise<{ slug: string; lessonId: string }> }): Promise<Metadata> {
  const { slug, lessonId } = await params
  const catalog = await getCatalog(slug).catch(() => null)
  const lesson = catalog ? flattenLessons(catalog).find((item) => item.id === lessonId) : undefined
  return { title: lesson?.title ?? 'Lesson', robots: { index: false } }
}

export default async function LessonPage({ params }: { params: Promise<{ slug: string; lessonId: string }> }) {
  const { slug, lessonId } = await params
  const user = await requireUser(`/learn/${slug}/${lessonId}`)
  const catalog = await getCatalog(slug, true)
  if (!catalog) notFound()
  if (!(await getEnrollment(user.id, catalog.course.id))) redirect(`/checkout/${slug}`)

  const lessons = flattenLessons(catalog)
  const index = lessons.findIndex((l) => l.id === lessonId)
  if (index < 0) notFound()
  const lesson = lessons[index]
  const progress = await getProgress(user.id, lessons.map((l) => l.id))
  const prev = lessons[index - 1]
  const next = lessons[index + 1]

  const { data: files } = await db.from('course_files')
    .select('id, title').eq('course_id', catalog.course.id).order('position')

  return (
    <div className="mx-auto grid max-w-6xl gap-6 px-4 py-6 lg:grid-cols-[1fr_320px]">
      <div className="min-w-0">
        <p className="mb-3 text-sm font-semibold text-emerald-700">{catalog.course.title}</p>
        <LessonPlayer
          key={lesson.id}
          lessonId={lesson.id}
          title={lesson.title}
          track
          completed={Boolean(progress.get(lesson.id)?.completed)}
          startAt={progress.get(lesson.id)?.completed ? 0 : progress.get(lesson.id)?.position_seconds ?? 0}
        />
        <h1 className="mt-4 text-xl font-bold">{lesson.title}</h1>
        <div className="mt-4 flex justify-between gap-3">
          {prev ? <Link className="btn-ghost" href={`/learn/${slug}/${prev.id}`}>← Previous</Link> : <span />}
          {next ? <Link className="btn" href={`/learn/${slug}/${next.id}`}>Next →</Link> : <span />}
        </div>
        {(files ?? []).length > 0 && (
          <div className="mt-8">
            <h2 className="font-semibold">Course files</h2>
            <ul className="mt-2 list-inside list-disc text-sm">
              {(files ?? []).map((f: any) => (
                <li key={f.id}><a className="underline" href={`/api/files/${f.id}`}>{f.title}</a></li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <LessonNav
        slug={slug}
        currentId={lesson.id}
        modules={catalog.modules.map((m) => ({
          id: m.id,
          title: m.title,
          lessons: m.lessons.map((l) => ({
            id: l.id,
            title: l.title,
            duration_seconds: l.duration_seconds,
            completed: Boolean(progress.get(l.id)?.completed),
          })),
        }))}
      />
    </div>
  )
}
