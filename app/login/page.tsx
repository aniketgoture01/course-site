import type { Metadata } from 'next'
import LoginForm from './LoginForm'
import { safeNext } from '@/lib/auth'

export const metadata: Metadata = { title: 'Log in', robots: { index: false } }

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams
  return (
    <div className="mx-auto max-w-sm px-4 py-16">
      <h1 className="page-title mb-2">Log in</h1>
      <p className="mb-6 text-sm text-slate-600">Use your email and a password, or ask for an email code. Your email is your username.</p>
      <LoginForm next={safeNext(next)} />
    </div>
  )
}
