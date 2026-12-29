import type { Metadata, Viewport } from 'next'
import Link from 'next/link'
import Script from 'next/script'
import './globals.css'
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

export default function RootLayout({ children }: { children: React.ReactNode }) {
  // Analytics load on the live site only, so test traffic never pollutes the numbers.
  const ga = isProduction() ? process.env.GA_ID : undefined
  const pixel = isProduction() ? process.env.META_PIXEL_ID : undefined
  return (
    <html lang="en">
      <body>
        <header className="border-b border-slate-200">
          <nav className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
            <Link href="/" className="font-bold">{site.name}</Link>
            <div className="flex gap-4 text-sm">
              <Link href="/my-courses">My courses</Link>
              <Link href="/account">Account</Link>
            </div>
          </nav>
        </header>
        <main>{children}</main>
        <footer className="mt-16 border-t border-slate-200 py-8 text-sm text-slate-600">
          <div className="mx-auto flex max-w-5xl flex-wrap gap-x-6 gap-y-2 px-4">
            <Link href="/terms">Terms</Link>
            <Link href="/privacy">Privacy</Link>
            <Link href="/refund">Refund policy</Link>
            <Link href="/contact">Contact</Link>
            <Link href="/about">About</Link>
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
