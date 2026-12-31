import type { Metadata } from 'next'
import LoginForm from './LoginForm'
import { redirect } from 'next/navigation'
import { getUser, safeNext } from '@/lib/auth'

export const metadata: Metadata = { title: 'Log in', robots: { index: false } }

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams
  if (await getUser()) redirect(safeNext(next))
  return (
    <div className="mx-auto max-w-sm px-4 py-16">
      <h1 className="mb-6 text-2xl font-bold">Log in or create an account</h1>
      <LoginForm next={safeNext(next)} />
    </div>
  )
}
