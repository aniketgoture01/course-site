'use server'

import { randomUUID } from 'node:crypto'
import { cookies, headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { createSupabase } from '@/lib/supabase-server'
import { db } from '@/lib/db'
import { rateLimit, clientIp } from '@/lib/rate-limit'
import { safeNext } from '@/lib/auth'

export type LoginState = { step: 'email' | 'code'; email?: string; error?: string }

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

  // The profile must exist before orders or devices can reference it.
  await db.from('profiles').upsert({ id: data.user.id }, { onConflict: 'id', ignoreDuplicates: true })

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
    p_user: data.user.id, p_device: deviceId, p_agent: agent,
  })
  if (ok === false) redirect('/devices?limit=1')
  redirect(next)
}

export async function signOut() {
  const supabase = await createSupabase()
  // 'local' ends only this browser's session. The default, 'global', would also log the
  // student out of their other device. The device_id cookie stays so the device slot is kept.
  await supabase.auth.signOut({ scope: 'local' })
  redirect('/')
}
