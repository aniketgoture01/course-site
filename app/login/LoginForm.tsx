'use client'

import { useActionState } from 'react'
import { sendCode, verifyCode, type LoginState } from './actions'

export default function LoginForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(
    async (prev, form) => (prev.step === 'email' ? sendCode(prev, form) : verifyCode(prev, form)),
    { step: 'email' }
  )

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="next" value={next} />
      {state.step === 'email' ? (
        <>
          <label className="block text-sm font-medium">Email address</label>
          <input name="email" type="email" required autoComplete="email" className="input" defaultValue={state.email} />
          <button className="btn w-full" disabled={pending}>{pending ? 'Sending…' : 'Email me a code'}</button>
        </>
      ) : (
        <>
          <p className="text-sm text-slate-600">We sent a 6-digit code to <strong>{state.email}</strong>.</p>
          <input
            name="token" inputMode="numeric" autoComplete="one-time-code" pattern="\d{6}"
            maxLength={6} required className="input text-center text-2xl tracking-[0.5em]"
          />
          <button className="btn w-full" disabled={pending}>{pending ? 'Checking…' : 'Log in'}</button>
        </>
      )}
      {state.error && <p role="alert" className="text-sm text-red-600">{state.error}</p>}
    </form>
  )
}
