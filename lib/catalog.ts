import 'server-only'
import { db } from '@/lib/db'

export type LessonSummary = {
  id: string
  title: string
  duration_seconds: number | null
  is_preview: boolean
  position: number
}
export type ModuleSummary = { id: string; title: string; position: number; lessons: LessonSummary[] }
export type Catalog = {
  course: {
    id: string
    slug: string
    title: string
    description: string | null
    price_paise: number
    gst_percent: number
  }
  modules: ModuleSummary[]
}

export const COURSE_SLUG = process.env.COURSE_SLUG || 'sample-course'

export type CourseCard = {
  id: string
  slug: string
  title: string
  description: string | null
  price_paise: number
  gst_percent: number
  lessonCount: number
  previewCount: number
  durationSeconds: number
  lessonTitles: string[]
}

/** Every published course that has at least one lesson. Empty courses stay in admin. */
export async function listPublishedCourses(): Promise<CourseCard[]> {
  const { data } = await db
    .from('courses')
    .select('id, slug, title, description, price_paise, gst_percent, modules(lessons(id, title, duration_seconds, is_preview))')
    .eq('is_published', true)
    .order('title')
  return (data ?? []).flatMap((c: any) => {
    const lessons = (c.modules ?? []).flatMap((m: any) => m.lessons ?? [])
    if (lessons.length === 0) return []
    return [{
      id: c.id,
      slug: c.slug,
      title: c.title,
      description: c.description,
      price_paise: c.price_paise,
      gst_percent: Number(c.gst_percent),
      lessonCount: lessons.length,
      previewCount: lessons.filter((l: any) => l.is_preview).length,
      durationSeconds: lessons.reduce((n: number, l: any) => n + (l.duration_seconds ?? 0), 0),
      lessonTitles: lessons.map((l: any) => l.title as string),
    }]
  })
}

/**
 * Course, modules and lessons for display. `vdocipher_id` is never selected:
 * it must not reach page data. Pass includeUnpublished only from
 * admin code, or for a student whose enrollment is checked: buyers keep a course that is no longer sold.
 */
export async function getCatalog(slug: string, includeUnpublished = false): Promise<Catalog | null> {
  let q = db
    .from('courses')
    .select('id, slug, title, description, price_paise, gst_percent')
    .eq('slug', slug)
  if (!includeUnpublished) q = q.eq('is_published', true)
  const { data: course } = await q.maybeSingle()
  if (!course) return null

  const { data: modules } = await db
    .from('modules')
    .select('id, title, position, lessons(id, title, duration_seconds, is_preview, position)')
    .eq('course_id', course.id)
    .order('position')

  return {
    course,
    modules: (modules ?? []).map((m: any) => ({
      id: m.id,
      title: m.title,
      position: m.position,
      lessons: [...(m.lessons ?? [])].sort((a: any, b: any) => a.position - b.position),
    })),
  }
}

export const flattenLessons = (c: Catalog): LessonSummary[] => c.modules.flatMap((m) => m.lessons)

export { formatDuration } from '@/lib/format'
