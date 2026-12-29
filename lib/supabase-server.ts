import 'server-only'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

// Server-side Supabase client bound to the visitor's session cookies.
// There is deliberately no browser client: students never talk to supabase.co.
export async function createSupabase() {
  const store = await cookies()
  return createServerClient(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll: () => store.getAll(),
        setAll(list) {
          try {
            for (const { name, value, options } of list) {
              store.set(name, value, { ...options, httpOnly: true })
            }
          } catch {
            // Called from a Server Component: middleware refreshes the session.
          }
        },
      },
    }
  )
}
