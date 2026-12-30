import type { MetadataRoute } from 'next'
import { listPublishedCourses } from '@/lib/catalog'
import { siteUrl } from '@/lib/site'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl()
  const pages = ['', '/terms', '/privacy', '/refund', '/contact', '/about'].map((p) => ({ url: `${base}${p}` }))
  const courses = await listPublishedCourses().catch(() => [])
  return [...pages, ...courses.map((c) => ({ url: `${base}/courses/${c.slug}` }))]
}
