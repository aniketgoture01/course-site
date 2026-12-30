'use server'

import { redirect } from 'next/navigation'
import { z } from 'zod'
import { db } from '@/lib/db'
import { getUser, safeNext } from '@/lib/auth'

const schema = z.object({
  name: z.string().trim().min(2).max(100),
  phone: z.string().trim().regex(/^\+?[0-9 ()-]{10,15}$/),
  state: z.string().trim().min(2).max(60),
  village: z.string().trim().min(2).max(80),
  pincode: z.string().trim().regex(/^[1-9][0-9]{5}$/),
  gstin: z.string().trim().toUpperCase().max(15).optional().or(z.literal('')),
})

export async function saveProfile(_prev: { error?: string }, form: FormData): Promise<{ error?: string }> {
  const user = await getUser()
  if (!user) redirect('/login')

  const parsed = schema.safeParse({
    name: form.get('name'), phone: form.get('phone'),
    state: form.get('state'), village: form.get('village'),
    pincode: form.get('pincode'), gstin: form.get('gstin') ?? '',
  })
  if (!parsed.success) return { error: 'Please check your name, phone number (10-15 digits), state, village and 6-digit pincode.' }
  const gstin = parsed.data.gstin
  if (gstin && !/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(gstin)) {
    return { error: 'That GSTIN does not look valid. Leave it empty if you do not need a business invoice.' }
  }

  const { error } = await db.from('profiles').upsert({
    id: user.id,
    name: parsed.data.name,
    phone: parsed.data.phone,
    state: parsed.data.state,
    village: parsed.data.village,
    pincode: parsed.data.pincode,
    gstin: gstin || null,
    marketing_consent: form.get('marketing') === 'on',
  })
  if (error) return { error: 'Could not save. Please try again.' }
  redirect(safeNext(form.get('next')))
}
