import 'server-only'
import { cache } from 'react'
import { notFound, redirect } from 'next/navigation'
import { createSupabase } from '@/lib/supabase-server'
import { db } from '@/lib/db'

export type SessionUser = {
  id: string
  email: string
  phone: string | null // phone from the student's profile, used in the watermark
  name: string | null
  state: string | null
  village: string | null
  pincode: string | null
  gstin: string | null
  role: 'student' | 'admin'
}

// Identify the user with getClaims(), which verifies the JWT.
// getSession() is never trusted on the server.
export const getUser = cache(async (): Promise<SessionUser | null> => {
  const supabase = await createSupabase()
  const { data, error } = await supabase.auth.getClaims()
  const claims = data?.claims
  if (error || !claims?.sub) return null

  const { data: profile } = await db
    .from('profiles')
    .select('name, phone, state, village, pincode, gstin, role')
    .eq('id', claims.sub)
    .maybeSingle()

  return {
    id: claims.sub,
    email: (claims.email as string | undefined) ?? '',
    phone: profile?.phone ?? null,
    name: profile?.name ?? null,
    state: profile?.state ?? null,
    village: profile?.village ?? null,
    pincode: profile?.pincode ?? null,
    gstin: profile?.gstin ?? null,
    role: profile?.role === 'admin' ? 'admin' : 'student',
  }
})

/** Only same-site relative paths are allowed as a post-login destination. */
export function safeNext(value: unknown): string {
  const s = typeof value === 'string' ? value : ''
  return s.startsWith('/') && !s.startsWith('//') && !s.startsWith('/\\') ? s : '/my-courses'
}

/** Page guard: logged in, with name, phone, state, village and pincode saved. */
export async function requireUser(next = '/my-courses'): Promise<SessionUser> {
  const user = await getUser()
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`)
  if (!user.name || !user.phone || !user.state || !user.village || !user.pincode) {
    redirect(`/onboarding?next=${encodeURIComponent(next)}`)
  }
  return user
}

/** Page guard: admins only. Everyone else gets a 404, not a hint it exists. */
export async function requireAdmin(): Promise<SessionUser> {
  const user = await getUser()
  if (!user || user.role !== 'admin') notFound()
  return user
}

/** For route handlers: returns the admin, or null (caller answers 403). */
export async function getAdmin(): Promise<SessionUser | null> {
  const user = await getUser()
  return user && user.role === 'admin' ? user : null
}
