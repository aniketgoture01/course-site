import 'server-only'
import { createClient } from '@supabase/supabase-js'

// The only file that uses the secret key. It bypasses row level security,
// so every query for student data must filter by the logged-in user's ID.
export const db = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SECRET_KEY!,
  { auth: { persistSession: false } }
)
