import { describe, it, expect } from 'vitest'
import { checkEnv } from '@/lib/env'

const full = {
  SUPABASE_URL: 'https://abc.supabase.co', SUPABASE_PUBLISHABLE_KEY: 'p', SUPABASE_SECRET_KEY: 's',
  RAZORPAY_KEY_ID: 'rzp_test_x', RAZORPAY_KEY_SECRET: 'x', RAZORPAY_WEBHOOK_SECRET: 'x',
  VDOCIPHER_API_SECRET: 'x', EMAIL_API_KEY: 'x', EMAIL_FROM: 'a <a@b.c>', SUPPORT_EMAIL: 'a@b.c', CRON_SECRET: 'x',
  SITE_URL: 'https://staging.example.com',
}
const env = (o: Record<string, string>) => ({ NODE_ENV: 'production', ...o }) as unknown as NodeJS.ProcessEnv

describe('checkEnv', () => {
  it('accepts a complete staging config with test keys', () => {
    expect(checkEnv(env({ ...full, APP_ENV: 'staging' })).errors).toEqual([])
  })
  it('refuses live Razorpay keys outside production', () => {
    const r = checkEnv(env({ ...full, APP_ENV: 'staging', RAZORPAY_KEY_ID: 'rzp_live_x' }))
    expect(r.errors.join()).toMatch(/TEST Razorpay key/)
  })
  it('requires live keys and https in production', () => {
    const r = checkEnv(env({ ...full, APP_ENV: 'production', SITE_URL: 'http://www.example.com' }))
    expect(r.errors.join()).toMatch(/live Razorpay key/)
    expect(r.errors.join()).toMatch(/https/)
  })
  it('production and staging cannot use a local database', () => {
    const r = checkEnv(env({ ...full, APP_ENV: 'staging', SUPABASE_URL: 'http://127.0.0.1:54321' }))
    expect(r.errors.join()).toMatch(/local Supabase/)
  })
  it('requires APP_ENV on a production build', () => {
    expect(checkEnv(env({ ...full })).errors.join()).toMatch(/APP_ENV/)
  })
  it('only warns about missing values on a local machine', () => {
    const r = checkEnv({ NODE_ENV: 'development', APP_ENV: 'local' } as unknown as NodeJS.ProcessEnv)
    expect(r.errors).toEqual([])
    expect(r.warnings.length).toBeGreaterThan(0)
  })
  it('flags a secret exposed with NEXT_PUBLIC_', () => {
    const r = checkEnv(env({ ...full, APP_ENV: 'staging', NEXT_PUBLIC_SUPABASE_SECRET_KEY: 'x' }))
    expect(r.errors.join()).toMatch(/NEXT_PUBLIC_SUPABASE_SECRET_KEY/)
  })
})
