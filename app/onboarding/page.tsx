import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import ProfileForm from './ProfileForm'
import { getUser, safeNext } from '@/lib/auth'
import { db } from '@/lib/db'

export const metadata: Metadata = { title: 'Your details', robots: { index: false } }

export default async function OnboardingPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const user = await getUser()
  const { next } = await searchParams
  if (!user) redirect(`/login?next=${encodeURIComponent(next ? `/onboarding?next=${encodeURIComponent(next)}` : '/onboarding')}`)
  const { data: profile } = await db.from('profiles').select('marketing_consent').eq('id', user.id).maybeSingle()
  return (
    <div className="mx-auto max-w-sm px-4 py-12">
      <h1 className="page-title mb-1">Tell us about you</h1>
      <p className="mb-6 text-sm text-slate-600">Two short groups: the address on your invoice, then the phone on your video watermark.</p>
      <ProfileForm next={safeNext(next)} initial={{ ...user, marketing: Boolean(profile?.marketing_consent) }} />
    </div>
  )
}
