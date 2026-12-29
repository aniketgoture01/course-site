import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { requireUser } from '@/lib/auth'
import { db } from '@/lib/db'
import { getCatalog, flattenLessons, formatDuration } from '@/lib/catalog'
import { getEnrollment, getProgress } from '@/lib/student'
import LessonPlayer from '@/components/LessonPlayer'

export const metadata: Metadata = { title: 'Lesson', robots: { index: false } }

export default async function LessonPage({ params }: { params: Promise<{ slug: string; lessonId: string }> }) {
  const { slug, lessonId } = await params
  const user = await requireUser(`/learn/${slug}/${lessonId}`)
  const catalog = await getCatalog(slug)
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
        <LessonPlayer
          key={lesson.id}
          lessonId={lesson.id}
          title={lesson.title}
          track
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

      <aside className="space-y-4">
        {catalog.modules.map((m) => (
          <div key={m.id}>
            <h2 className="mb-1 text-sm font-semibold uppercase tracking-wide text-slate-500">{m.title}</h2>
            <ul className="space-y-1">
              {m.lessons.map((l) => (
                <li key={l.id}>
                  <Link
                    href={`/learn/${slug}/${l.id}`}
                    className={`flex items-center gap-2 rounded px-2 py-2 text-sm hover:bg-slate-50 ${l.id === lesson.id ? 'bg-indigo-50 font-medium' : ''}`}
                  >
                    <span className="w-4 text-green-600">{progress.get(l.id)?.completed ? '✓' : ''}</span>
                    <span className="flex-1">{l.title}</span>
                    <span className="text-xs text-slate-500">{formatDuration(l.duration_seconds)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </aside>
    </div>
  )
}
