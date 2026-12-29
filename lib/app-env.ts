export type AppEnv = 'local' | 'staging' | 'production'

/**
 * Which environment this process runs as. Set APP_ENV explicitly everywhere
 * (Vercel: Production -> production, Preview -> staging). Anything missing or
 * unrecognised is treated as 'local', which is the safest default: it never
 * loads analytics and is never indexed by search engines.
 */
export function appEnv(): AppEnv {
  const v = process.env.APP_ENV
  return v === 'production' || v === 'staging' ? v : 'local'
}

export const isProduction = () => appEnv() === 'production'
export const isLocal = () => appEnv() === 'local'
