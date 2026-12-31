'use client'

import { type FormEvent, type ReactNode } from 'react'

export function Flash({ ok, error }: { ok?: string; error?: string }) {
  if (error) return <p role="alert" className="mb-4 rounded bg-red-50 p-3 text-sm text-red-700">{error}</p>
  if (ok) return <p className="mb-4 rounded bg-green-50 p-3 text-sm text-green-700">Saved.</p>
  return null
}

/** Shown when a list could not be read, so a failure never looks like an empty list. */
export function LoadError({ error, what }: { error: { message: string } | null; what: string }) {
  if (!error) return null
  return <p role="alert" className="rounded bg-red-50 p-3 text-sm text-red-700">Could not load {what}: {error.message}</p>
}

/** Posts to /api/admin/<action>. Shows a wait label, and can ask before a delete. */
export function AdminForm({
  action, children, className = '', confirmMessage,
}: { action: string; children: ReactNode; className?: string; confirmMessage?: string }) {
  function onSubmit(e: FormEvent<HTMLFormElement>) {
    if (confirmMessage && !window.confirm(confirmMessage)) {
      e.preventDefault()
      return
    }
    const submitter = (e.nativeEvent as SubmitEvent).submitter
    if (!(submitter instanceof HTMLButtonElement)) return
    const text = submitter.textContent?.trim() ?? ''
    const next = text === 'Delete' ? 'Deleting…' : text.length > 1 ? 'Saving…' : text
    // Change the label after this tick so the click still submits the button's value.
    setTimeout(() => {
      submitter.disabled = true
      submitter.textContent = next
    }, 0)
  }
  return <form method="post" action={`/api/admin/${action}`} className={className} onSubmit={onSubmit}>{children}</form>
}

export const Hidden = ({ name, value }: { name: string; value: string }) => <input type="hidden" name={name} value={value} />
