'use server'

import { cookies, headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { db } from '@/lib/db'
import { getUser } from '@/lib/auth'

/** Remove one of the student's devices, then register the current one. */
export async function removeDevice(form: FormData) {
  const user = await getUser()
  if (!user) redirect('/login')
  const target = String(form.get('device') ?? '')
  if (!/^[0-9a-f-]{36}$/i.test(target)) redirect('/devices')

  const { data: result } = await db.rpc('remove_device', { p_user: user.id, p_device: target })
  if (result === 'limit') redirect('/devices?error=limit')

  const current = (await cookies()).get('device_id')?.value
  if (current) {
    await db.rpc('register_device', {
      p_user: user.id, p_device: current, p_agent: (await headers()).get('user-agent'),
    })
  }
  redirect('/devices')
}
