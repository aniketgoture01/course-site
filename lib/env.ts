import { appEnv } from './app-env'

export type EnvReport = { errors: string[]; warnings: string[] }

const ALWAYS = [
  'SUPABASE_URL', 'SUPABASE_PUBLISHABLE_KEY', 'SUPABASE_SECRET_KEY',
  'RAZORPAY_KEY_ID', 'RAZORPAY_KEY_SECRET', 'RAZORPAY_WEBHOOK_SECRET', 'SITE_URL',
]
// Needed on any deployed environment; only a warning on a developer machine.
const DEPLOYED = ['VDOCIPHER_API_SECRET', 'EMAIL_API_KEY', 'EMAIL_FROM', 'SUPPORT_EMAIL', 'CRON_SECRET']
const INVOICE = ['SELLER_NAME', 'SELLER_GSTIN', 'SELLER_ADDRESS', 'SELLER_STATE']

const isLocalUrl = (u: string) => /^(https?:\/\/)?(localhost|127\.0\.0\.1|\[::1\]|host\.docker\.internal)/i.test(u)

/**
 * Checks configuration for the current APP_ENV. Pure: reads process.env, returns a report.
 * The key rule: live Razorpay keys only in production, and production never points at a local database.
 */
export function checkEnv(env: NodeJS.ProcessEnv = process.env): EnvReport {
  const errors: string[] = []
  const warnings: string[] = []
  const mode = (env.APP_ENV === 'production' || env.APP_ENV === 'staging') ? env.APP_ENV : 'local'
  const missing = (k: string) => !env[k] || !String(env[k]).trim()

  if (env.NODE_ENV === 'production' && !env.APP_ENV) {
    errors.push('APP_ENV is not set. Set it to local, staging or production.')
  }
  for (const k of ALWAYS) if (missing(k)) (mode === 'local' ? warnings : errors).push(`${k} is not set`)
  for (const k of DEPLOYED) if (missing(k)) (mode === 'local' ? warnings : errors).push(`${k} is not set`)
  if (mode === 'production') for (const k of INVOICE) if (missing(k)) warnings.push(`${k} is not set (printed on invoices)`)

  const keyId = env.RAZORPAY_KEY_ID ?? ''
  if (keyId) {
    if (mode === 'production' && !keyId.startsWith('rzp_live_')) errors.push('Production must use a live Razorpay key (rzp_live_...)')
    if (mode !== 'production' && keyId.startsWith('rzp_live_')) errors.push(`${mode} must use a TEST Razorpay key (rzp_test_...), not a live key`)
  }

  const supa = env.SUPABASE_URL ?? ''
  if (supa) {
    if (mode !== 'local' && isLocalUrl(supa)) errors.push(`${mode} cannot use a local Supabase URL`)
    if (mode === 'local' && !isLocalUrl(supa)) warnings.push('Local mode is pointing at a REMOTE Supabase project. Run `npm run env:local` to use the local database.')
  }

  const site = env.SITE_URL ?? ''
  if (site && mode === 'production' && !site.startsWith('https://')) errors.push('SITE_URL must be https in production')
  if (site && mode !== 'local' && isLocalUrl(site)) errors.push(`SITE_URL cannot be localhost in ${mode}`)

  // The NEXT_PUBLIC_ prefix publishes a value to every visitor.
  for (const k of Object.keys(env)) {
    if (k.startsWith('NEXT_PUBLIC_') && /SECRET|SERVICE|PRIVATE|TOKEN|PASSWORD/i.test(k)) {
      errors.push(`${k} looks like a secret but is public (NEXT_PUBLIC_ prefix)`)
    }
  }
  return { errors, warnings }
}

/** Called once at server start (instrumentation.ts). Deployed environments refuse to start when misconfigured. */
export function assertEnv() {
  const { errors, warnings } = checkEnv()
  const mode = appEnv()
  for (const w of warnings) console.warn(`[env:${mode}] warning: ${w}`)
  if (errors.length) {
    const msg = `[env:${mode}] invalid configuration:\n - ${errors.join('\n - ')}`
    if (mode === 'local') console.error(msg)
    else throw new Error(msg)
  }
}
