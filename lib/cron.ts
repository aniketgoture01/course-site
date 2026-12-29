import 'server-only'

/** Vercel Cron sends `Authorization: Bearer $CRON_SECRET`. No secret configured means nobody is allowed. */
export function isCronAuthorized(req: Request): boolean {
  const secret = process.env.CRON_SECRET
  return !!secret && req.headers.get('authorization') === `Bearer ${secret}`
}
