'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

const links = [
  ['course', 'Course'],
  ['lessons', 'Lessons'],
  ['orders', 'Orders'],
  ['students', 'Students'],
  ['coupons', 'Coupons'],
  ['suspicious', 'Suspicious use'],
] as const

export default function AdminNav() {
  const path = usePathname()
  return (
    <nav className="mb-6 flex flex-wrap gap-2 border-b pb-3 text-sm font-medium">
      {links.map(([href, label]) => {
        const to = `/admin/${href}`
        const on = path === to || path.startsWith(`${to}/`)
        return (
          <Link
            key={href}
            href={to}
            aria-current={on ? 'page' : undefined}
            className={`rounded px-2 py-1 ${on ? 'bg-emerald-50 text-emerald-700' : 'hover:bg-slate-50'}`}
          >
            {label}
          </Link>
        )
      })}
    </nav>
  )
}
