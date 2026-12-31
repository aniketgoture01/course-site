'use server'

import { randomUUID } from 'node:crypto'
import { cookies, headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { createSupabase } from '@/lib/supabase-server'
import { db } from '@/lib/db'
import { rateLimit, clientIp } from '@/lib/rate-limit'
import { safeNext } from '@/lib/auth'

export type LoginState = {
  step: 'password' | 'email' | 'code' | 'forgot' | 'reset'
  email?: string
  error?: string
  info?: string
  creating?: boolean
}

const passwordSchema = z.string().min(8).max(72)

const emailSchema = z.string().trim().toLowerCase().email().max(254)

/** Step 1: email the 6-digit code. Our own limits sit on top of Supabase's. */
export async function sendCode(_prev: LoginState, form: FormData): Promise<LoginState> {
  const parsed = emailSchema.safeParse(form.get('email'))
  if (!parsed.success) return { step: 'email', error: 'Enter a valid email address.' }
  const email = parsed.data

  const ip = clientIp(await headers())
  if (!(await rateLimit(`otp-email:${email}`, 5, 3_600_000)) || !(await rateLimit(`otp-ip:${ip}`, 20, 3_600_000))) {
    return { step: 'email', email, error: 'Too many attempts. Please wait a while and try again.' }
  }

  const supabase = await createSupabase()
  const { error } = await supabase.auth.signInWithOtp({ email, options: { shouldCreateUser: true } })
  if (error) return { step: 'email', email, error: 'We could not send the code. Please try again.' }
  return { step: 'code', email }
}

/** Step 2: verify the code, create the profile row, set the device cookie. */
export async function verifyCode(prev: LoginState, form: FormData): Promise<LoginState> {
  const email = prev.email ?? ''
  const token = String(form.get('token') ?? '').replace(/\s/g, '')
  const next = safeNext(form.get('next'))
  if (!/^\d{6}$/.test(token)) return { step: 'code', email, error: 'Enter the 6-digit code.' }

  const ip = clientIp(await headers())
  if (!(await rateLimit(`verify:${email}`, 10, 900_000)) || !(await rateLimit(`verify-ip:${ip}`, 40, 900_000))) {
    return { step: 'code', email, error: 'Too many attempts. Please wait and try again.' }
  }

  const supabase = await createSupabase()
  const { data, error } = await supabase.auth.verifyOtp({ email, token, type: 'email' })
  if (error || !data.user) return { step: 'code', email, error: 'That code is wrong or has expired.' }
  return finishLogin(data.user.id, next)
}

/** Shared ending for every successful sign-in: profile row, device slot, then redirect. */
async function finishLogin(userId: string, next: string): Promise<never> {
  // The profile must exist before orders or devices can reference it.
  await db.from('profiles').upsert({ id: userId }, { onConflict: 'id', ignoreDuplicates: true })

  const jar = await cookies()
  let deviceId = jar.get('device_id')?.value
  if (!deviceId) {
    deviceId = randomUUID()
    jar.set('device_id', deviceId, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 365,
    })
  }
  const agent = (await headers()).get('user-agent')
  const { data: ok } = await db.rpc('register_device', {
    p_user: userId, p_device: deviceId, p_agent: agent,
  })
  if (ok === false) redirect('/devices?limit=1')
  redirect(next)
}

/** Email plus password. The email address is the username. */
export async function signInWithPasswordAction(_prev: LoginState, form: FormData): Promise<LoginState> {
  const emailParsed = emailSchema.safeParse(form.get('email'))
  const password = String(form.get('password') ?? '')
  if (!emailParsed.success) return { step: 'password', error: 'Enter a valid email address.' }
  const email = emailParsed.data
  if (!passwordSchema.safeParse(password).success) {
    return { step: 'password', email, error: 'Password must be at least 8 characters.' }
  }

  const ip = clientIp(await headers())
  if (!(await rateLimit(`password:${email}`, 10, 900_000)) || !(await rateLimit(`password-ip:${ip}`, 30, 900_000))) {
    return { step: 'password', email, error: 'Too many attempts. Please wait and try again.' }
  }

  const supabase = await createSupabase()
  const { data, error } = await supabase.auth.signInWithPassword({ email, password })
  if (error || !data.user) return { step: 'password', email, error: 'Email or password is wrong.' }
  return finishLogin(data.user.id, safeNext(form.get('next')))
}

/** Create an account that can log in with a password. Email codes still work for the same address. */
export async function signUpWithPassword(_prev: LoginState, form: FormData): Promise<LoginState> {
  const emailParsed = emailSchema.safeParse(form.get('email'))
  const password = String(form.get('password') ?? '')
  const confirm = String(form.get('confirm') ?? '')
  if (!emailParsed.success) return { step: 'password', creating: true, error: 'Enter a valid email address.' }
  const email = emailParsed.data
  if (!passwordSchema.safeParse(password).success) {
    return { step: 'password', email, creating: true, error: 'Password must be at least 8 characters.' }
  }
  if (password !== confirm) return { step: 'password', email, creating: true, error: 'The two passwords do not match.' }

  const ip = clientIp(await headers())
  if (!(await rateLimit(`signup:${email}`, 5, 3_600_000)) || !(await rateLimit(`signup-ip:${ip}`, 20, 3_600_000))) {
    return { step: 'password', email, creating: true, error: 'Too many attempts. Please wait and try again.' }
  }

  const supabase = await createSupabase()
  const { data, error } = await supabase.auth.signUp({ email, password })
  if (error || !data.user) {
    const taken = /already|registered|exists/i.test(error?.message ?? '')
    return {
      step: 'password', email, creating: true,
      error: taken ? 'That email already has an account. Log in, or reset the password.' : 'Could not create the account. Please try again.',
    }
  }
  if (!data.session) {
    return { step: 'password', email, info: 'Account created. Check your email, then log in with your password.' }
  }
  return finishLogin(data.user.id, safeNext(form.get('next')))
}

/** Email a 6-digit code that lets the person choose a new password. */
export async function sendResetCode(_prev: LoginState, form: FormData): Promise<LoginState> {
  const parsed = emailSchema.safeParse(form.get('email'))
  if (!parsed.success) return { step: 'forgot', error: 'Enter a valid email address.' }
  const email = parsed.data

  const ip = clientIp(await headers())
  if (!(await rateLimit(`reset:${email}`, 5, 3_600_000)) || !(await rateLimit(`reset-ip:${ip}`, 20, 3_600_000))) {
    return { step: 'forgot', email, error: 'Too many attempts. Please wait a while and try again.' }
  }

  const supabase = await createSupabase()
  await supabase.auth.resetPasswordForEmail(email)
  return { step: 'reset', email, info: 'If that email has an account, we sent a 6-digit code. It expires in 10 minutes.' }
}

/** Check the reset code, save the new password, and sign the person in. */
export async function resetPassword(prev: LoginState, form: FormData): Promise<LoginState> {
  const email = prev.email ?? emailSchema.safeParse(form.get('email')).data ?? ''
  const token = String(form.get('token') ?? '').replace(/\s/g, '')
  const password = String(form.get('password') ?? '')
  const confirm = String(form.get('confirm') ?? '')
  if (!emailSchema.safeParse(email).success) return { step: 'forgot', error: 'Enter a valid email address.' }
  if (!/^\d{6}$/.test(token)) return { step: 'reset', email, error: 'Enter the 6-digit code.' }
  if (!passwordSchema.safeParse(password).success) return { step: 'reset', email, error: 'Password must be at least 8 characters.' }
  if (password !== confirm) return { step: 'reset', email, error: 'The two passwords do not match.' }

  const ip = clientIp(await headers())
  if (!(await rateLimit(`reset-verify:${email}`, 10, 900_000)) || !(await rateLimit(`reset-verify-ip:${ip}`, 30, 900_000))) {
    return { step: 'reset', email, error: 'Too many attempts. Please wait and try again.' }
  }

  const supabase = await createSupabase()
  const { data, error } = await supabase.auth.verifyOtp({ email, token, type: 'recovery' })
  if (error || !data.user) return { step: 'reset', email, error: 'That code is wrong or has expired.' }
  const { error: updateError } = await supabase.auth.updateUser({ password })
  if (updateError) return { step: 'reset', email, error: 'Could not save the new password. Please try again.' }
  return finishLogin(data.user.id, safeNext(form.get('next')))
}

export async function loginAction(prev: LoginState, form: FormData): Promise<LoginState> {
  const intent = String(form.get('intent') ?? '')
  if (intent === 'back') return { step: 'password' }
  if (intent === 'send-code') return sendCode(prev, form)
  if (intent === 'verify-code') return verifyCode(prev, form)
  if (intent === 'password') return signInWithPasswordAction(prev, form)
  if (intent === 'signup') return signUpWithPassword(prev, form)
  if (intent === 'forgot') return sendResetCode(prev, form)
  if (intent === 'reset') return resetPassword(prev, form)
  return prev
}

export async function signOut() {
  const supabase = await createSupabase()
  // 'local' ends only this browser's session. The default, 'global', would also log the
  // student out of their other device. The device_id cookie stays so the device slot is kept.
  await supabase.auth.signOut({ scope: 'local' })
  redirect('/')
}
