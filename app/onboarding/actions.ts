'use server'

import { redirect } from 'next/navigation'
import { z } from 'zod'
import { db } from '@/lib/db'
import { getUser, safeNext } from '@/lib/auth'

export type ProfileValues = { name: string; phone: string; state: string; village: string; pincode: string; gstin: string; marketing: boolean }
export type ProfileState = { error?: string; values?: ProfileValues }

// The invoice PDF font has Latin letters only.
const LATIN = /^[\x20-\x7E\u00A0-\u00FF]+$/

const schema = z.object({
  name: z.string().trim().min(2).max(100),
  phone: z.string().trim().regex(/^\+?[0-9 ()-]{10,15}$/),
  state: z.string().trim().min(2).max(60),
  village: z.string().trim().min(2).max(80),
  pincode: z.string().trim().regex(/^[1-9][0-9]{5}$/),
  gstin: z.string().trim().toUpperCase().max(15).optional().or(z.literal('')),
})

export async function saveProfile(_prev: ProfileState, form: FormData): Promise<ProfileState> {
  const user = await getUser()
  if (!user) redirect('/login')

  // Sent back with every error, because the browser clears the form after it is submitted.
  const text = (key: string) => String(form.get(key) ?? '')
  const values: ProfileValues = {
    name: text('name'), phone: text('phone'), state: text('state'), village: text('village'),
    pincode: text('pincode'), gstin: text('gstin'), marketing: form.get('marketing') === 'on',
  }
  const parsed = schema.safeParse(values)
  if (!parsed.success) return { values, error: 'Please check your name, phone number (10-15 digits), state, village and 6-digit pincode.' }
  if (!LATIN.test(parsed.data.name) || !LATIN.test(parsed.data.village)) {
    return { values, error: 'Please write your name and village in English letters, so they print correctly on your invoice.' }
  }
  const gstin = parsed.data.gstin
  if (gstin && !/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(gstin)) {
    return { values, error: 'That GSTIN does not look valid. Leave it empty if you do not need a business invoice.' }
  }

  const { error } = await db.from('profiles').upsert({
    id: user.id,
    name: parsed.data.name,
    phone: parsed.data.phone,
    state: parsed.data.state,
    village: parsed.data.village,
    pincode: parsed.data.pincode,
    gstin: gstin || null,
    marketing_consent: values.marketing,
  })
  if (error) return { values, error: 'Could not save. Please try again.' }
  redirect(safeNext(form.get('next')))
}
