import type { MetadataRoute } from 'next'
import { siteUrl } from '@/lib/site'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/', disallow: ['/api/', '/admin', '/account', '/learn/', '/orders/', '/checkout/', '/devices', '/onboarding', '/login'] },
    sitemap: `${siteUrl()}/sitemap.xml`,
  }
}
