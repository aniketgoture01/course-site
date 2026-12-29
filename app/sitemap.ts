import type { MetadataRoute } from 'next'
import { siteUrl } from '@/lib/site'

export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl()
  return ['', '/terms', '/privacy', '/refund', '/contact', '/about'].map((p) => ({ url: `${base}${p}` }))
}
