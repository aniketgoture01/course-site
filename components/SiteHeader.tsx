'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { site } from '@/lib/site'

const links = [
  { href: '/my-courses', label: 'My courses' },
  { href: '/account', label: 'Account' },
]

export default function SiteHeader() {
  const path = usePathname()
  const [open, setOpen] = useState(false)
  useEffect(() => { setOpen(false) }, [path])

  return (
    <header className="bg-emerald-700 text-white">
      <nav className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
        <Link href="/" className="font-bold">{site.name}</Link>
        <button
          type="button"
          className="rounded-lg border border-white/30 px-3 py-1.5 text-sm font-medium transition hover:bg-white/10 active:scale-[0.98] md:hidden"
          aria-expanded={open}
          aria-controls="site-menu"
          onClick={() => setOpen((v) => !v)}
        >
          {open ? 'Close' : 'Menu'}
        </button>
        <div className="hidden gap-1 md:flex">
          {links.map((l) => <NavLink key={l.href} href={l.href} label={l.label} path={path} />)}
        </div>
      </nav>
      {open && (
        <div id="site-menu" className="flex flex-col gap-1 border-t border-white/20 px-4 py-3 md:hidden">
          {links.map((l) => <NavLink key={l.href} href={l.href} label={l.label} path={path} />)}
        </div>
      )}
    </header>
  )
}

function NavLink({ href, label, path }: { href: string; label: string; path: string }) {
  const on = path === href || path.startsWith(`${href}/`)
  return (
    <Link
      href={href}
      aria-current={on ? 'page' : undefined}
      className={`rounded px-2 py-2 text-sm font-medium ${on ? 'bg-white text-emerald-700' : 'text-emerald-100 hover:bg-white/10 hover:text-white'}`}
    >
      {label}
    </Link>
  )
}
