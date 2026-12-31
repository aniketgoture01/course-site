'use client'

import { useActionState } from 'react'
import { changePassword, type PasswordState } from './actions'

export default function PasswordForm() {
  const [state, action, pending] = useActionState<PasswordState, FormData>(changePassword, {})

  return (
    <form action={action} className="mt-4 space-y-3">
      <div key={state.saved ?? 0} className="space-y-3">
        <label className="block text-sm font-medium">New password</label>
        <input name="password" type="password" required minLength={8} autoComplete="new-password" className="input" />
        <label className="block text-sm font-medium">Confirm password</label>
        <input name="confirm" type="password" required minLength={8} autoComplete="new-password" className="input" />
      </div>
      <button className="btn" disabled={pending}>{pending ? 'Saving…' : 'Save password'}</button>
      {state.info && <p className="text-sm text-emerald-700">{state.info}</p>}
      {state.error && <p role="alert" className="text-sm text-red-600">{state.error}</p>}
    </form>
  )
}
