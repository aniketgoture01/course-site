import * as Sentry from '@sentry/nextjs'
import { appEnv } from './lib/app-env'

// Runs once when the server starts. Deployed environments refuse to boot
// with bad configuration instead of failing later in front of a student.
export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    const { assertEnv } = await import('./lib/env')
    assertEnv()
  }

  if (process.env.SENTRY_DSN) {
    Sentry.init({
      dsn: process.env.SENTRY_DSN,
      environment: appEnv(),
      tracesSampleRate: appEnv() === 'production' ? 0.1 : 0,
      sendDefaultPii: false,
      // Never ship cookies or auth headers to a third party.
      beforeSend(event) {
        if (event.request) {
          delete event.request.cookies
          delete event.request.headers
        }
        return event
      },
    })
  }
}

export const onRequestError = Sentry.captureRequestError
