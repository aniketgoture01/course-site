import Link from 'next/link'
import type { Metadata } from 'next'
import { getCatalog, flattenLessons, COURSE_SLUG, type Catalog } from '@/lib/catalog'
import { computePrice, formatINR } from '@/lib/pricing'
import { site, siteUrl } from '@/lib/site'
import Curriculum from '@/components/Curriculum'

// Rendered statically and refreshed every 5 minutes: no per-visitor data on this page.
export const revalidate = 300

async function load(): Promise<Catalog | null> {
  try {
    return await getCatalog(COURSE_SLUG)
  } catch (err) {
    console.error('[home] catalog unavailable', err)
    return null
  }
}

export async function generateMetadata(): Promise<Metadata> {
  const c = await load()
  return {
    title: c?.course.title ?? site.name,
    description: c?.course.description ?? site.subheadline,
    alternates: { canonical: '/' },
  }
}

export default async function Home() {
  const catalog = await load()
  if (!catalog) {
    return <div className="mx-auto max-w-3xl px-4 py-24 text-center text-slate-600">The course is not available right now.</div>
  }
  const { course, modules } = catalog
  const lessons = flattenLessons(catalog)
  const price = computePrice(course.price_paise, Number(course.gst_percent))
  const buy = `/checkout/${course.slug}`
  const wa = process.env.WHATSAPP_NUMBER

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Course',
    name: course.title,
    description: course.description ?? site.subheadline,
    provider: { '@type': 'Organization', name: site.name, sameAs: siteUrl() },
    offers: { '@type': 'Offer', price: (price.total / 100).toFixed(2), priceCurrency: 'INR', url: `${siteUrl()}${buy}`, availability: 'https://schema.org/InStock' },
  }

  return (
    <div className="pb-24 md:pb-0">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />

      <section className="bg-slate-50">
        <div className="mx-auto max-w-5xl px-4 py-14 text-center">
          <h1 className="text-3xl font-extrabold md:text-5xl">{site.headline}</h1>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-slate-600">{site.subheadline}</p>
          <div className="mx-auto mt-8 max-w-3xl text-left"><Curriculum modules={modules.map((m) => ({ ...m, lessons: m.lessons.filter((l) => l.is_preview).slice(0, 1) })).filter((m) => m.lessons.length)} /></div>
          <p className="mt-8 text-3xl font-bold">{formatINR(price.base)} <span className="text-base font-normal text-slate-500">+ {formatINR(price.gst)} GST = {formatINR(price.total)}</span></p>
          <Link href={buy} className="btn mt-4 text-lg">Buy now</Link>
        </div>
      </section>

      <section className="mx-auto grid max-w-5xl gap-6 px-4 py-12 md:grid-cols-2">
        <div className="card"><h2 className="mb-2 font-bold">This course is for you if</h2>
          <ul className="list-inside list-disc space-y-1">{site.audienceFor.map((t) => <li key={t}>{t}</li>)}</ul></div>
        <div className="card"><h2 className="mb-2 font-bold">This course is not for you if</h2>
          <ul className="list-inside list-disc space-y-1">{site.audienceNotFor.map((t) => <li key={t}>{t}</li>)}</ul></div>
      </section>

      <section className="mx-auto max-w-3xl px-4 py-8">
        <h2 className="mb-4 text-2xl font-bold">Curriculum</h2>
        <p className="mb-4 text-sm text-slate-600">{lessons.length} lessons in {modules.length} modules</p>
        <Curriculum modules={modules} />
      </section>

      <section className="mx-auto max-w-3xl px-4 py-8">
        <h2 className="mb-4 text-2xl font-bold">Your instructor</h2>
        <div className="flex gap-4">
          {site.instructor.photo && <img src={site.instructor.photo} alt={site.instructor.name} className="h-24 w-24 rounded-full object-cover" />}
          <div><p className="font-semibold">{site.instructor.name}</p><p className="text-slate-600">{site.instructor.bio}</p></div>
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-4 py-8">
        <h2 className="mb-4 text-2xl font-bold">What is included</h2>
        <ul className="list-inside list-disc space-y-1">
          <li>{lessons.length} video lessons</li>
          {site.included.map((t) => <li key={t}>{t}</li>)}
        </ul>
      </section>

      {site.testimonials.length > 0 && (
        <section className="mx-auto max-w-3xl px-4 py-8">
          <h2 className="mb-4 text-2xl font-bold">What students say</h2>
          <div className="space-y-4">{site.testimonials.map((t) => (
            <blockquote key={t.name} className="card"><p>“{t.quote}”</p><footer className="mt-2 text-sm text-slate-500">{t.name}</footer></blockquote>
          ))}</div>
        </section>
      )}

      <section className="mx-auto max-w-3xl px-4 py-8 text-center">
        <h2 className="mb-2 text-2xl font-bold">Price</h2>
        <p className="text-slate-600">{formatINR(price.base)} + GST @ {Number(course.gst_percent)}% ({formatINR(price.gst)})</p>
        <p className="text-3xl font-bold">{formatINR(price.total)}</p>
        <Link href={buy} className="btn mt-4">Buy now</Link>
      </section>

      <section className="mx-auto max-w-3xl px-4 py-8">
        <h2 className="mb-4 text-2xl font-bold">Frequently asked questions</h2>
        <div className="space-y-2">{site.faq.map((f) => (
          <details key={f.q} className="card"><summary className="cursor-pointer font-medium">{f.q}</summary><p className="mt-2 text-slate-600">{f.a}</p></details>
        ))}</div>
      </section>

      {wa && (
        <a href={`https://wa.me/${wa.replace(/\D/g, '')}`} className="fixed bottom-20 right-4 rounded-full bg-green-500 px-4 py-3 font-semibold text-white shadow-lg md:bottom-4" target="_blank" rel="noopener noreferrer">
          WhatsApp us
        </a>
      )}
      <div className="fixed inset-x-0 bottom-0 flex items-center justify-between gap-3 border-t border-slate-200 bg-white p-3 md:hidden">
        <span className="font-bold">{formatINR(price.total)}</span>
        <Link href={buy} className="btn flex-1">Buy now</Link>
      </div>
    </div>
  )
}
