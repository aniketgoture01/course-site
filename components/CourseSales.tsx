import Link from 'next/link'
import { flattenLessons, type Catalog } from '@/lib/catalog'
import { computePrice, formatINR } from '@/lib/pricing'
import { site, siteUrl } from '@/lib/site'
import Curriculum from '@/components/Curriculum'
import { getUser } from '@/lib/auth'
import { ownsForLife } from '@/lib/student'

/** Sales page for one course. Title, price and lessons come from the database. */
export default async function CourseSales({ catalog }: { catalog: Catalog }) {
  const { course, modules } = catalog
  const lessons = flattenLessons(catalog)
  const previews = lessons.filter((l) => l.is_preview).length
  const price = computePrice(course.price_paise, Number(course.gst_percent))
  const buy = `/checkout/${course.slug}`
  const user = await getUser().catch(() => null)
  const owned = user ? await ownsForLife(user.id, course.id).catch(() => false) : false
  const cta = owned ? { href: `/learn/${course.slug}`, label: 'Continue learning' } : { href: buy, label: 'Buy now' }
  const wa = process.env.WHATSAPP_NUMBER
  const previewModules = modules
    .map((m) => ({ ...m, lessons: m.lessons.filter((l) => l.is_preview).slice(0, 1) }))
    .filter((m) => m.lessons.length)
  const blurb = course.description || site.subheadline

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Course',
    name: course.title,
    description: blurb,
    provider: { '@type': 'Organization', name: site.name, sameAs: siteUrl() },
    offers: { '@type': 'Offer', price: (price.total / 100).toFixed(2), priceCurrency: 'INR', url: `${siteUrl()}${buy}`, availability: 'https://schema.org/InStock' },
  }

  return (
    <div className="pb-24 md:pb-0">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />

      <section className="relative overflow-hidden bg-slate-950 text-white">
        <div className="pointer-events-none absolute -left-24 top-0 h-72 w-72 rounded-full bg-emerald-600/40 blur-3xl" />
        <div className="pointer-events-none absolute -right-16 bottom-0 h-64 w-64 rounded-full bg-amber-400/30 blur-3xl" />
        <div className="relative mx-auto grid max-w-5xl items-center gap-10 px-4 py-16 md:grid-cols-[1.15fr_0.85fr] md:py-20">
          <div>
            <p className="mb-4 inline-flex rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold tracking-wide text-emerald-100">
              {modules.length} modules · {lessons.length} lessons · {previews} free previews
            </p>
            <h1 className="text-4xl font-extrabold leading-tight tracking-tight md:text-5xl">{course.title}</h1>
            <p className="mt-4 max-w-xl text-lg text-slate-300">{blurb}</p>
            <p className="mt-8 text-4xl font-extrabold">{formatINR(price.total)}</p>
            <p className="mt-1 text-sm text-slate-400">{formatINR(price.base)} + {formatINR(price.gst)} GST</p>
            <p className="mt-2 text-sm font-semibold text-emerald-200">One payment. Lifetime access.</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href={cta.href} className="btn text-lg shadow-lg shadow-emerald-900/40">{cta.label}</Link>
              <a href="#curriculum" className="inline-flex items-center justify-center rounded-lg border border-white/20 px-5 py-3 font-semibold text-white hover:bg-white/10">See the lessons</a>
            </div>
          </div>
          <div className="rounded-2xl bg-white p-5 text-slate-900 shadow-2xl shadow-black/40">
            <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-emerald-700">Watch free</p>
            <p className="mb-4 font-semibold">Start with a preview. No login needed.</p>
            {previewModules.length > 0
              ? <Curriculum modules={previewModules} />
              : <p className="text-sm text-slate-500">No free preview yet.</p>}
          </div>
        </div>
      </section>

      <section className="border-b border-slate-200 bg-white">
        <dl className="mx-auto grid max-w-5xl grid-cols-3 px-4 py-6 text-center">
          <div><dt className="text-2xl font-extrabold text-emerald-700">{lessons.length}</dt><dd className="text-sm text-slate-500">Video lessons</dd></div>
          <div><dt className="text-2xl font-extrabold text-emerald-700">{modules.length}</dt><dd className="text-sm text-slate-500">Modules</dd></div>
          <div><dt className="text-2xl font-extrabold text-emerald-700">{previews}</dt><dd className="text-sm text-slate-500">Free previews</dd></div>
        </dl>
      </section>

      {(site.audienceFor.length > 0 || site.audienceNotFor.length > 0) && (
        <section className="mx-auto grid max-w-5xl gap-6 px-4 py-14 md:grid-cols-2">
          {site.audienceFor.length > 0 && (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6">
              <h2 className="mb-3 font-bold text-emerald-900">This course is for you if</h2>
              <ul className="space-y-2 text-emerald-950">{site.audienceFor.map((t) => <li key={t} className="flex gap-2"><span className="mt-0.5 text-emerald-600">✓</span><span>{t}</span></li>)}</ul>
            </div>
          )}
          {site.audienceNotFor.length > 0 && (
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6">
              <h2 className="mb-3 font-bold">This course is not for you if</h2>
              <ul className="space-y-2 text-slate-700">{site.audienceNotFor.map((t) => <li key={t} className="flex gap-2"><span className="mt-0.5 text-slate-400">–</span><span>{t}</span></li>)}</ul>
            </div>
          )}
        </section>
      )}

      <section id="curriculum" className="bg-slate-50 py-14">
        <div className="mx-auto max-w-3xl px-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">Curriculum</p>
          <h2 className="mt-1 text-3xl font-extrabold">What you will watch</h2>
          <p className="mb-6 mt-2 text-slate-600">{lessons.length} lessons in {modules.length} modules. Free previews play on this page. Paid lessons unlock after you buy.</p>
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:p-6">
            <Curriculum modules={modules} />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 py-14">
        <h2 className="mb-6 text-3xl font-extrabold">What is included</h2>
        <ul className="grid gap-4 sm:grid-cols-2">
          <li className="card card-hover">{lessons.length} video lessons</li>
          {site.included.map((t) => <li key={t} className="card card-hover">{t}</li>)}
        </ul>
      </section>

      {site.instructor.name && (
        <section className="mx-auto max-w-3xl px-4 pb-6">
          <div className="flex items-center gap-5 rounded-2xl bg-slate-950 p-6 text-white md:p-8">
            {site.instructor.photo
              ? <img src={site.instructor.photo} alt={site.instructor.name} className="h-20 w-20 shrink-0 rounded-full object-cover" />
              : <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-2xl font-bold">{site.instructor.name.slice(0, 1)}</div>}
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-emerald-200">Your instructor</p>
              <p className="mt-1 text-xl font-bold">{site.instructor.name}</p>
              <p className="mt-1 text-slate-300">{site.instructor.bio}</p>
            </div>
          </div>
        </section>
      )}

      {site.testimonials.length > 0 && (
        <section className="mx-auto max-w-3xl px-4 py-8">
          <h2 className="mb-4 text-2xl font-bold">What students say</h2>
          <div className="space-y-4">{site.testimonials.map((t) => (
            <blockquote key={t.name} className="card card-hover"><p>“{t.quote}”</p><footer className="mt-2 text-sm text-slate-500">{t.name}</footer></blockquote>
          ))}</div>
        </section>
      )}

      <section className="mx-auto max-w-3xl px-4 py-14 text-center">
        <div className="rounded-3xl bg-emerald-700 px-6 py-10 text-white">
          <h2 className="text-3xl font-extrabold">{formatINR(price.total)}</h2>
          <p className="mt-1 text-emerald-100">{formatINR(price.base)} + GST @ {Number(course.gst_percent)}% ({formatINR(price.gst)})</p>
          <Link href={cta.href} className="mt-6 inline-flex rounded-lg bg-white px-6 py-3 font-semibold text-emerald-700 hover:bg-emerald-50">{cta.label}</Link>
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-4 pb-8">
        <h2 className="mb-4 text-3xl font-extrabold">Frequently asked questions</h2>
        <div className="space-y-2">{site.faq.map((f) => (
          <details key={f.q} className="faq card">
            <summary className="flex cursor-pointer items-center justify-between gap-3 font-medium">
              <span>{f.q}</span>
              <span className="chevron text-slate-400" aria-hidden="true">▾</span>
            </summary>
            <p className="mt-2 text-slate-600">
              {f.a}{' '}
              {'href' in f && f.href && <a className="font-semibold text-emerald-700 underline" href={f.href}>{f.hrefLabel}</a>}
            </p>
          </details>
        ))}</div>
      </section>

      {wa && (
        <a href={`https://wa.me/${wa.replace(/\D/g, '')}`} className="fixed bottom-20 right-4 rounded-full bg-green-500 px-4 py-3 font-semibold text-white shadow-lg md:bottom-4" target="_blank" rel="noopener noreferrer">
          WhatsApp us
        </a>
      )}
      <div className="fixed inset-x-0 bottom-0 flex items-center justify-between gap-3 border-t border-slate-200 bg-white p-3 md:hidden">
        <span className="font-bold">{formatINR(price.total)}</span>
        <Link href={cta.href} className="btn flex-1">{cta.label}</Link>
      </div>
    </div>
  )
}
