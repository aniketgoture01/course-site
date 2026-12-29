import 'server-only'
import * as Sentry from '@sentry/nextjs'

/** Logs a failure and, when SENTRY_DSN is set, reports it. Never throws. */
export function captureError(err: unknown, where: string, extra: Record<string, unknown> = {}) {
  try {
    console.error(JSON.stringify({ level: 'error', where, message: err instanceof Error ? err.message : String(err), ...extra }))
    if (process.env.SENTRY_DSN) {
      Sentry.captureException(err, { tags: { where }, extra })
    }
  } catch {
    // Logging must never break a request.
  }
}

export function logInfo(where: string, extra: Record<string, unknown> = {}) {
  console.log(JSON.stringify({ level: 'info', where, ...extra }))
}
