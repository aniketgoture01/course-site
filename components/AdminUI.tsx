import type { ReactNode } from 'react'

export function Flash({ ok, error }: { ok?: string; error?: string }) {
  if (error) return <p role="alert" className="mb-4 rounded bg-red-50 p-3 text-sm text-red-700">{error}</p>
  if (ok) return <p className="mb-4 rounded bg-green-50 p-3 text-sm text-green-700">Saved.</p>
  return null
}

/** A plain HTML form that posts to /api/admin/<action>. No client JavaScript. */
export function AdminForm({
  action, children, className = '',
}: { action: string; children: ReactNode; className?: string }) {
  return <form method="post" action={`/api/admin/${action}`} className={className}>{children}</form>
}

export const Hidden = ({ name, value }: { name: string; value: string }) => <input type="hidden" name={name} value={value} />
