import AdminNav from '@/components/AdminNav'
import { requireAdmin } from '@/lib/auth'

export const metadata = { title: 'Admin', robots: { index: false } }

// The layout check is only a convenience. Every page and action checks the role itself.
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin()
  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <AdminNav />
      {children}
    </div>
  )
}
