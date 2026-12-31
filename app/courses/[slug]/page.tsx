import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { flattenLessons, getCatalog } from '@/lib/catalog'
import { site } from '@/lib/site'
import CourseSales from '@/components/CourseSales'

export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const catalog = await getCatalog(slug).catch(() => null)
  if (!catalog || flattenLessons(catalog).length === 0) return { title: 'Course' }
  return {
    title: catalog.course.title,
    description: catalog.course.description ?? site.subheadline,
    alternates: { canonical: `/courses/${slug}` },
  }
}

export default async function CoursePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const catalog = await getCatalog(slug).catch(() => null)
  if (!catalog || flattenLessons(catalog).length === 0) notFound()
  return <CourseSales catalog={catalog} />
}
