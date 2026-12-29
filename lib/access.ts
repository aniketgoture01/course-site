export type AccessResult =
  | { ok: true }
  | { ok: false; error: 'login_required' | 'not_enrolled'; status: 401 | 403 }

type Enrollment = { status: string; expires_at?: string | null } | null | undefined

/**
 * Pure access decision for one lesson. Previews are open to everyone;
 * paid lessons need a login and an active, unexpired enrollment.
 */
export function decideAccess(input: {
  isPreview: boolean
  loggedIn: boolean
  enrollment: Enrollment
  now?: Date
}): AccessResult {
  if (input.isPreview) return { ok: true }
  if (!input.loggedIn) return { ok: false, error: 'login_required', status: 401 }
  const e = input.enrollment
  const expired = !!e?.expires_at && new Date(e.expires_at) < (input.now ?? new Date())
  if (!e || e.status !== 'active' || expired) {
    return { ok: false, error: 'not_enrolled', status: 403 }
  }
  return { ok: true }
}

/** A lesson is complete once 90% has been watched. It is never unmarked. */
export function isComplete(already: boolean, position: number, duration: number): boolean {
  return already || (duration > 0 && position / duration >= 0.9)
}
