import type { Metadata, Viewport } from 'next'
import Link from 'next/link'
import Script from 'next/script'
import './globals.css'
import SiteHeader from '@/components/SiteHeader'
import { listPublishedCourses } from '@/lib/catalog'
import { getUser } from '@/lib/auth'
import { seller } from '@/lib/seller'
import { site, siteUrl } from '@/lib/site'
import { isProduction } from '@/lib/app-env'

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: site.name, template: `%s | ${site.name}` },
  description: site.subheadline,
  // Add app/opengraph-image.png and Next.js picks it up as the share image automatically.
  openGraph: { title: site.name, description: site.subheadline, type: 'website' },
  ...(isProduction() ? {} : { robots: { index: false, follow: false } }),
}
export const viewport: Viewport = { width: 'device-width', initialScale: 1 }

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Analytics load on the live site only, so test traffic never pollutes the numbers.
  const ga = isProduction() ? process.env.GA_ID : undefined
  const pixel = isProduction() ? process.env.META_PIXEL_ID : undefined
  const [courses, user, business] = await Promise.all([
    listPublishedCourses()
      .then((list) => list.map((course) => ({ slug: course.slug, title: course.title })))
      .catch(() => []),
    getUser().catch(() => null),
    Promise.resolve(seller()),
  ])
  return (
    <html lang="en">
      <body>
        <SiteHeader courses={courses} user={user ? { name: user.name, email: user.email, isAdmin: user.role === 'admin' } : null} />
        <main className="flex-1">{children}</main>
        <footer className="border-t border-emerald-100 bg-white py-8 text-sm text-slate-600">
          <div className="mx-auto flex max-w-5xl flex-col gap-4 px-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="font-semibold text-slate-900">{business.name}</p>
              {business.address && <p className="mt-1 max-w-sm">{business.address}</p>}
              {business.state && <p>{business.state}</p>}
              {business.gstin && <p>GSTIN {business.gstin}</p>}
            </div>
            <div className="flex flex-wrap gap-x-6 gap-y-2">
              <Link href="/terms">Terms</Link>
              <Link href="/privacy">Privacy</Link>
              <Link href="/refund">Refund policy</Link>
              <Link href="/contact">Contact</Link>
              <Link href="/about">About</Link>
            </div>
          </div>
        </footer>

        {ga && (
          <>
            <Script src={`https://www.googletagmanager.com/gtag/js?id=${ga}`} strategy="afterInteractive" />
            <Script id="ga-init" strategy="afterInteractive">{`
              window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              gtag('js', new Date()); gtag('config', '${ga}');
            `}</Script>
          </>
        )}
        {pixel && (
          <Script id="meta-pixel" strategy="afterInteractive">{`
            !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?
            n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;
            n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;
            t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,
            document,'script','https://connect.facebook.net/en_US/fbevents.js');
            fbq('init', '${pixel}'); fbq('track', 'PageView');
          `}</Script>
        )}
      </body>
    </html>
  )
}
