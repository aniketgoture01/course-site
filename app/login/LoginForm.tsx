'use client'

import { useActionState, useEffect, useState } from 'react'
import { sendCode, verifyCode, type LoginState } from './actions'

const RESEND_WAIT = 60 // seconds; the email service refuses a second code sooner than this

type FormState = LoginState & { sentAt?: number }

async function step(prev: FormState, form: FormData): Promise<FormState> {
  const intent = form.get('intent')
  if (intent === 'change') return { step: 'email', email: prev.email }
  if (intent === 'resend') {
    form.set('email', prev.email ?? '')
    const result = await sendCode(prev, form)
    // A failed resend stays on the code step: the first code may still work.
    return result.error
      ? { ...prev, error: result.error }
      : { ...result, sentAt: Date.now() }
  }
  if (prev.step === 'email') return { ...(await sendCode(prev, form)), sentAt: Date.now() }
  return { ...(await verifyCode(prev, form)), sentAt: prev.sentAt }
}

export default function LoginForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(step, { step: 'email' })

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="next" value={next} />
      {state.step === 'email' ? (
        <>
          <label htmlFor="email" className="block text-sm font-medium">Email address</label>
          <input id="email" name="email" type="email" required autoComplete="email" className="input" defaultValue={state.email} />
          <button className="btn w-full" disabled={pending}>{pending ? 'Sending…' : 'Email me a code'}</button>
        </>
      ) : (
        <>
          <label htmlFor="token" className="block text-sm text-slate-600">We sent a 6-digit code to <strong>{state.email}</strong>.</label>
          <input
            id="token" name="token" inputMode="numeric" autoComplete="one-time-code" pattern="\d{6}"
            maxLength={6} required autoFocus className="input text-center text-2xl tracking-[0.5em]"
          />
          <button className="btn w-full" disabled={pending}>{pending ? 'Please wait…' : 'Log in'}</button>
          <div className="flex items-center justify-between gap-3 text-sm">
            <ResendButton key={state.sentAt} disabled={pending} />
            <button name="intent" value="change" formNoValidate disabled={pending} className="font-semibold text-emerald-700 underline">Change email</button>
          </div>
        </>
      )}
      {state.error && <p role="alert" className="text-sm text-red-600">{state.error}</p>}
    </form>
  )
}

/** Counts down from the last send. A new `key` restarts it. */
function ResendButton({ disabled }: { disabled: boolean }) {
  const [left, setLeft] = useState(RESEND_WAIT)
  useEffect(() => {
    const timer = setInterval(() => setLeft((n) => Math.max(n - 1, 0)), 1000)
    return () => clearInterval(timer)
  }, [])
  return (
    <button name="intent" value="resend" formNoValidate disabled={disabled || left > 0} className="font-semibold text-emerald-700 underline disabled:text-slate-500 disabled:no-underline">
      {left > 0 ? `Resend code in ${left}s` : 'Resend code'}
    </button>
  )
}
