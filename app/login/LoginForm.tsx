'use client'

import { useEffect, useState } from 'react'
import { useActionState } from 'react'
import { loginAction, type LoginState } from './actions'

export default function LoginForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(loginAction, { step: 'password' })
  const [method, setMethod] = useState<'password' | 'code'>('password')
  const [creating, setCreating] = useState(false)
  const [quiet, setQuiet] = useState(false)
  const showCreate = creating || state.creating
  const busy = pending
  const shown = quiet ? { ...state, error: undefined, info: undefined } : state

  useEffect(() => {
    setQuiet(false)
  }, [state.error, state.info, state.step])

  function choose(nextMethod: 'password' | 'code') {
    setMethod(nextMethod)
    setQuiet(true)
  }

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="next" value={next} />
      {state.step === 'code' ? (
        <>
          <p className="text-sm text-slate-600">We sent a 6-digit code to <strong>{state.email}</strong>.</p>
          <CodeField />
          <button name="intent" value="verify-code" className="btn w-full" disabled={busy}>{busy ? 'Checking…' : 'Log in'}</button>
          <button name="intent" value="back" formNoValidate className="w-full text-sm font-medium text-emerald-700">Use a different method</button>
        </>
      ) : state.step === 'forgot' || state.step === 'reset' ? (
        <ResetFields state={state} pending={busy} />
      ) : (
        <>
          <div className="grid grid-cols-2 rounded-lg bg-slate-100 p-1 text-sm font-semibold">
            <button type="button" className={tabClass(method === 'password')} onClick={() => choose('password')}>Password</button>
            <button type="button" className={tabClass(method === 'code')} onClick={() => choose('code')}>Email code</button>
          </div>
          <label className="block text-sm font-medium">Email address</label>
          <input name="email" type="email" required autoComplete="username" className="input" defaultValue={state.email} />
          {method === 'code' ? (
            <>
              <p className="text-sm text-slate-600">We will email you a 6-digit code. No password needed.</p>
              <button name="intent" value="send-code" className="btn w-full" disabled={busy}>{busy ? 'Sending…' : 'Email me a code'}</button>
            </>
          ) : (
            <>
              <label className="block text-sm font-medium">Password</label>
              <input name="password" type="password" required minLength={8} autoComplete={showCreate ? 'new-password' : 'current-password'} className="input" />
              {showCreate && (
                <>
                  <label className="block text-sm font-medium">Confirm password</label>
                  <input name="confirm" type="password" required minLength={8} autoComplete="new-password" className="input" />
                </>
              )}
              <button name="intent" value={showCreate ? 'signup' : 'password'} className="btn w-full" disabled={busy}>
                {busy ? 'Please wait…' : showCreate ? 'Create account' : 'Log in'}
              </button>
              <div className="flex items-center justify-between text-sm">
                <button type="button" className="font-medium text-emerald-700" onClick={() => setCreating((v) => !v)}>
                  {showCreate ? 'I already have a password' : 'Create an account'}
                </button>
                <button name="intent" value="forgot" formNoValidate className="font-medium text-emerald-700">Forgot password?</button>
              </div>
            </>
          )}
        </>
      )}
      {shown.info && <p className="text-sm text-slate-600">{shown.info}</p>}
      {shown.error && <p role="alert" className="text-sm text-red-600">{shown.error}</p>}
    </form>
  )
}

function tabClass(on: boolean) {
  return `rounded-md px-3 py-2 transition ${on ? 'bg-white text-emerald-800 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`
}

function CodeField() {
  return (
    <input
      name="token" inputMode="numeric" autoComplete="one-time-code" pattern="\d{6}"
      maxLength={6} required className="input text-center text-2xl tracking-[0.5em]"
    />
  )
}

function ResetFields({ state, pending }: { state: LoginState; pending: boolean }) {
  if (state.step === 'forgot') {
    return (
      <>
        <p className="text-sm text-slate-600">Enter your email and we will send a code to choose a new password.</p>
        <label className="block text-sm font-medium">Email address</label>
        <input name="email" type="email" required autoComplete="username" className="input" defaultValue={state.email} />
        <button name="intent" value="forgot" className="btn w-full" disabled={pending}>{pending ? 'Sending…' : 'Send reset code'}</button>
        <button name="intent" value="back" formNoValidate className="w-full text-sm font-medium text-emerald-700">Back to log in</button>
      </>
    )
  }
  return (
    <>
      <p className="text-sm text-slate-600">Enter the code sent to <strong>{state.email}</strong> and choose a new password.</p>
      <CodeField />
      <label className="block text-sm font-medium">New password</label>
      <input name="password" type="password" required minLength={8} autoComplete="new-password" className="input" />
      <label className="block text-sm font-medium">Confirm password</label>
      <input name="confirm" type="password" required minLength={8} autoComplete="new-password" className="input" />
      <button name="intent" value="reset" className="btn w-full" disabled={pending}>{pending ? 'Saving…' : 'Save password and log in'}</button>
      <button name="intent" value="back" formNoValidate className="w-full text-sm font-medium text-emerald-700">Back to log in</button>
    </>
  )
}
