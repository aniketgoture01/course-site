import { notFound, redirect } from 'next/navigation'
import { requireUser } from '@/lib/auth'
import { getCatalog, flattenLessons } from '@/lib/catalog'
import { getEnrollment, getProgress } from '@/lib/student'

// Sends the student to the last lesson they watched, or the first one.
export default async function LearnIndex({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const user = await requireUser(`/learn/${slug}`)
  const catalog = await getCatalog(slug, true)
  if (!catalog) notFound()
  if (!(await getEnrollment(user.id, catalog.course.id))) redirect(`/checkout/${slug}`)

  const lessons = flattenLessons(catalog)
  if (lessons.length === 0) notFound()
  const progress = await getProgress(user.id, lessons.map((l) => l.id))

  let last = lessons[0]
  let latest = ''
  for (const l of lessons) {
    const p = progress.get(l.id)
    if (p && p.updated_at > latest) { latest = p.updated_at; last = l }
  }
  redirect(`/learn/${slug}/${last.id}`)
}
