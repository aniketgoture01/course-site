import Link from 'next/link'
import { requireAdmin } from '@/lib/auth'

export const metadata = { title: 'Admin', robots: { index: false } }

// The layout check is only a convenience. Every page and action checks the role itself.
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin()
  const links = [['course', 'Course'], ['lessons', 'Lessons'], ['orders', 'Orders'], ['students', 'Students'], ['coupons', 'Coupons'], ['suspicious', 'Suspicious use']]
  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <nav className="mb-6 flex flex-wrap gap-4 border-b pb-3 text-sm font-medium">
        {links.map(([href, label]) => <Link key={href} href={`/admin/${href}`}>{label}</Link>)}
      </nav>
      {children}
    </div>
  )
}
