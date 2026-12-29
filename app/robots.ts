import type { MetadataRoute } from 'next'
import { siteUrl } from '@/lib/site'
import { isProduction } from '@/lib/app-env'

export default function robots(): MetadataRoute.Robots {
  // Staging and local: tell every crawler to stay out.
  if (!isProduction()) return { rules: { userAgent: '*', disallow: '/' } }
  return {
    rules: { userAgent: '*', allow: '/', disallow: ['/api/', '/admin', '/account', '/learn/', '/orders/', '/checkout/', '/devices', '/onboarding', '/login'] },
    sitemap: `${siteUrl()}/sitemap.xml`,
  }
}
