'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { site } from '@/lib/site'

export type HeaderCourse = { slug: string; title: string }
export type HeaderUser = { name: string | null; email: string; isAdmin: boolean } | null

function accountLabel(user: HeaderUser) {
  const first = user?.name?.trim().split(/\s+/)[0]
  return first || 'Account'
}

function mark(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  return parts.slice(0, 2).map((part) => part[0]?.toUpperCase() ?? '').join('') || '?'
}

export default function SiteHeader({ courses, user }: { courses: HeaderCourse[]; user: HeaderUser }) {
  const path = usePathname()
  const links = user
    ? [...(user.isAdmin ? [{ href: '/admin', label: 'Admin' }] : []), { href: '/my-courses', label: 'My courses' }, { href: '/account', label: accountLabel(user) }]
    : [{ href: '/login', label: 'Log in' }]
  const [open, setOpen] = useState(false)
  const [explore, setExplore] = useState(false)
  const exploreButton = useRef<HTMLButtonElement>(null)
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => { setOpen(false); setExplore(false) }, [path])
  useEffect(() => () => { if (closeTimer.current) clearTimeout(closeTimer.current) }, [])

  function showExplore() {
    if (closeTimer.current) clearTimeout(closeTimer.current)
    setExplore(true)
  }
  function hideExplore() {
    if (closeTimer.current) clearTimeout(closeTimer.current)
    closeTimer.current = setTimeout(() => setExplore(false), 160)
  }

  return (
    <header className="sticky top-0 z-30 bg-emerald-700 text-white shadow-md shadow-emerald-950/10">
      <nav className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3">
        <Link href="/" className="group flex min-w-0 shrink-0 items-center gap-2.5 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-sm font-bold text-emerald-700 transition duration-200 group-hover:scale-105">
            {mark(site.name)}
          </span>
          <span className="hidden truncate text-lg font-bold tracking-tight sm:block">{site.name}</span>
        </Link>
        {/* The panel follows its button in the page, so Tab moves from one into the other. */}
        <div
          onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) hideExplore() }}
          onFocus={() => { if (closeTimer.current) clearTimeout(closeTimer.current) }}
          onKeyDown={(e) => { if (e.key === 'Escape') { setExplore(false); exploreButton.current?.focus() } }}
        >
          <button
            ref={exploreButton}
            type="button"
            className={`hidden items-center gap-1 rounded-full px-3 py-1.5 text-[15px] font-semibold text-white transition md:inline-flex ${explore ? 'bg-white/15' : 'hover:bg-white/15'}`}
            aria-expanded={explore}
            aria-controls="explore-panel"
            onMouseEnter={showExplore}
            onMouseLeave={hideExplore}
            // A keyboard press has no click count. Hovering has already opened it for a mouse.
            onClick={(e) => { if (e.detail === 0 && explore) setExplore(false); else showExplore() }}
          >
            Explore
            <svg viewBox="0 0 20 20" className={`h-4 w-4 transition duration-200 ${explore ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="m5 8 5 5 5-5" />
            </svg>
          </button>
          <ExplorePanel courses={courses} user={user} open={explore} onEnter={showExplore} onLeave={hideExplore} />
        </div>
        <SearchForm id="course-search" className="hidden md:flex" />
        <button
          type="button"
          className="ml-auto rounded-full border border-white/40 bg-white/10 px-3.5 py-1.5 text-sm font-medium transition duration-150 hover:bg-white/20 active:scale-[0.98] md:hidden"
          aria-expanded={open}
          aria-controls="site-menu"
          onClick={() => setOpen((v) => !v)}
        >
          {open ? 'Close' : 'Menu'}
        </button>
        <div className="ml-auto hidden items-center gap-1 md:flex">
          {links.map((l) => <NavLink key={l.href} href={l.href} label={l.label} path={path} />)}
        </div>
      </nav>
      {open && (
        <div id="site-menu" className="flex flex-col gap-3 border-t border-white/15 px-4 py-3 md:hidden">
          <SearchForm id="course-search-menu" />
          <p className="text-xs font-semibold uppercase tracking-wide text-emerald-100">Explore</p>
          <ul className="space-y-2"><ExploreLinks courses={courses} onDark /></ul>
          {links.map((l) => <NavLink key={l.href} href={l.href} label={l.label} path={path} />)}
        </div>
      )}
    </header>
  )
}

function SearchForm({ id, className = '' }: { id: string; className?: string }) {
  return (
    <form action="/" className={`min-w-0 flex-1 items-center ${className}`}>
      <label htmlFor={id} className="sr-only">Search courses</label>
      <input
        id={id}
        name="q"
        placeholder="What do you want to learn?"
        className="h-10 w-full rounded-l-full border border-white bg-white px-4 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:ring-2 focus:ring-emerald-200"
      />
      <button type="submit" aria-label="Search" className="flex h-10 w-11 shrink-0 items-center justify-center rounded-r-full bg-emerald-900 text-white transition hover:bg-emerald-950">
        <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <circle cx="8.5" cy="8.5" r="5.5" />
          <path strokeLinecap="round" d="m13 13 4 4" />
        </svg>
      </button>
    </form>
  )
}

function ExplorePanel({ courses, user, open, onEnter, onLeave }: { courses: HeaderCourse[]; user: HeaderUser; open: boolean; onEnter: () => void; onLeave: () => void }) {
  return (
    <div
      id="explore-panel"
      className={`absolute left-0 right-0 top-full hidden origin-top border-t border-slate-200 bg-white text-slate-900 shadow-xl transition duration-200 md:block ${open ? 'visible translate-y-0 opacity-100' : 'pointer-events-none invisible -translate-y-2 opacity-0'}`}
      onMouseEnter={onEnter}
      onMouseLeave={onLeave}
    >
      <div className="mx-auto grid max-w-6xl gap-8 px-6 py-6 sm:grid-cols-2">
        <div>
          <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Courses</h2>
          <ul className="mt-3 space-y-1">
            <ExploreLinks courses={courses} />
          </ul>
        </div>
        <div>
          <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Your learning</h2>
          <ul className="mt-3 space-y-1">
            {user ? (
              <>
                <MenuCard href="/my-courses" title="My courses" detail="Continue watching" />
                <MenuCard href="/account" title={accountLabel(user)} detail="Profile, devices and invoices" />
              </>
            ) : (
              <MenuCard href="/login" title="Log in" detail="We email you a code" />
            )}
          </ul>
        </div>
      </div>
      <div className="flex items-center justify-between gap-3 border-t border-slate-100 bg-slate-50 px-6 py-3">
        <p className="text-sm text-slate-600">Not sure where to begin?</p>
        <Link href="/" className="rounded-full bg-emerald-700 px-4 py-1.5 text-sm font-semibold text-white transition hover:bg-emerald-800">Browse all courses</Link>
      </div>
    </div>
  )
}

function MenuCard({ href, title, detail, onDark = false }: { href: string; title: string; detail?: string; onDark?: boolean }) {
  return (
    <li>
      <Link href={href} className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 transition duration-150 ${onDark ? 'hover:bg-white/10' : 'hover:bg-emerald-50 hover:shadow-sm'}`}>
        <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition duration-150 ${onDark ? 'bg-white/15 text-white group-hover:bg-white group-hover:text-emerald-700' : 'bg-emerald-100 text-emerald-700 group-hover:bg-emerald-600 group-hover:text-white'}`}>
          <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 5.5A1.5 1.5 0 0 1 5.5 4H16v11.5a1 1 0 0 1-1 1H5.5A1.5 1.5 0 0 1 4 15V5.5Z" />
            <path strokeLinecap="round" d="M4 15a1.5 1.5 0 0 1 1.5-1.5H16" />
          </svg>
        </span>
        <span className="min-w-0">
          <span className={`block font-semibold ${onDark ? 'text-white' : 'text-slate-900'}`}>{title}</span>
          {detail && <span className={`block text-sm ${onDark ? 'text-emerald-100' : 'text-slate-500'}`}>{detail}</span>}
        </span>
        <svg viewBox="0 0 20 20" className={`ml-auto h-4 w-4 shrink-0 transition duration-150 group-hover:translate-x-0.5 ${onDark ? 'text-emerald-100 group-hover:text-white' : 'text-slate-300 group-hover:text-emerald-600'}`} fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="m8 5 5 5-5 5" />
        </svg>
      </Link>
    </li>
  )
}

function ExploreLinks({ courses, onDark = false }: { courses: HeaderCourse[]; onDark?: boolean }) {
  if (courses.length === 0) {
    return <li className={onDark ? 'text-sm text-emerald-100' : 'text-sm text-slate-500'}>No courses are published yet.</li>
  }
  return (
    <>
      {courses.slice(0, 8).map((course) => (
        <MenuCard key={course.slug} href={`/courses/${course.slug}`} title={course.title} detail="View course" onDark={onDark} />
      ))}
      <li>
        <Link href="/" className={onDark
          ? 'mt-1 inline-block text-sm font-semibold text-white underline'
          : 'mt-1 inline-flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-semibold text-emerald-700 transition hover:bg-emerald-50'}>
          View all courses
        </Link>
      </li>
    </>
  )
}

function NavLink({ href, label, path }: { href: string; label: string; path: string }) {
  const on = path === href || path.startsWith(`${href}/`)
  return (
    <Link
      href={href}
      aria-current={on ? 'page' : undefined}
      className={`w-fit rounded-full px-3.5 py-1.5 text-[15px] font-semibold tracking-wide transition duration-150 ${
        on
          ? 'bg-white text-emerald-800 shadow-sm'
          : 'border border-white/70 text-white hover:bg-white hover:text-emerald-800'
      }`}
    >
      {label}
    </Link>
  )
}
