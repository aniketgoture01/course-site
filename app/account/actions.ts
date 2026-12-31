'use server'

import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { getUser } from '@/lib/auth'
import { createSupabase } from '@/lib/supabase-server'
import { clientIp, rateLimit } from '@/lib/rate-limit'

export type PasswordState = {
  error?: string
  info?: string
  saved?: number
}

const passwordSchema = z.string().min(8).max(72)

/** Set a new password for the signed-in person. Email-code accounts can set one here too. */
export async function changePassword(prev: PasswordState, form: FormData): Promise<PasswordState> {
  const user = await getUser()
  if (!user) redirect('/login?next=/account')

  const password = String(form.get('password') ?? '')
  const confirm = String(form.get('confirm') ?? '')
  if (!passwordSchema.safeParse(password).success) {
    return { error: 'Password must be at least 8 characters.' }
  }
  if (password !== confirm) return { error: 'The two passwords do not match.' }

  const ip = clientIp(await headers())
  if (!(await rateLimit(`password-change:${user.id}`, 5, 3_600_000)) || !(await rateLimit(`password-change-ip:${ip}`, 20, 3_600_000))) {
    return { error: 'Too many attempts. Please wait and try again.' }
  }

  const supabase = await createSupabase()
  const { error } = await supabase.auth.updateUser({ password })
  if (error) {
    const same = /same|different/i.test(error.message)
    return { error: same ? 'Choose a different password from the one you use now.' : 'Could not save the password. Please try again.' }
  }
  return { info: 'Password saved. You can use it the next time you log in.', saved: (prev.saved ?? 0) + 1 }
}
