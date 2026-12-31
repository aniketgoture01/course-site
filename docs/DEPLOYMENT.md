# Deployment checklist for aithingslab.com

Maps each step of `aithingslab-tech-stack-setup.md` to what the code already does and what you do by hand.
**Done in code** means it is in this repository. **You do** means an account, DNS record or dashboard setting.

## 0. Domain
- You do: confirm you own `aithingslab.com` (it showed a GoDaddy sale page on 29 Dec 2026). Everything below needs it.

## 1. Local project
- Done in code: app, `vercel.json` (region `bom1`, two cron jobs), `.gitignore` covers `.env*.local`, `env/*.env`.
- You do: `npm install` on a machine where Node is allowed, then `npm run setup:local` (README).

## 2. GitHub and Vercel
- Done in code: `.github/workflows/ci.yml` (typecheck, tests, build, secret scan), `.nvmrc`.
- You do: push `main`, create the `staging` branch, import the repo into Vercel, upgrade to Pro, turn on 2FA.

## 3. Domain and DNS
- You do: everything (Vercel domain cards + registrar records). Use `www` for the live webhook URL.

## 4. Supabase (two projects, Mumbai)
- Done in code: 7 migrations (RLS on every table, private `course-files` bucket, functions), `seed.sql`.
- You do, for staging first, then production:
  ```bash
  npx supabase login
  npx supabase link --project-ref <ref>
  npx supabase db push
  ```
  Do not run `supabase init` (the config already exists). Run `seed.sql` on staging only.
- You do: Auth → URL Configuration site URLs. Paste `supabase/templates/otp.html` into both the Magic Link and
  Confirm Signup templates. Paste `supabase/templates/recovery.html` into the Reset Password template and set
  the subject to "Reset your password". Turn **Confirm email** off, so a new password account can sign in
  immediately. The email-code login already proves the person can read that inbox. Turn on daily backups
  (production) and keep the spend cap on.
- Check: every table shows RLS enabled.

## 5. Resend
- Done in code: `lib/email.ts` (HTTP API; prints to console when no key in local).
- You do: verify `mail.aithingslab.com` (SPF, DKIM, MX, DMARC), create two sending keys, set Supabase SMTP
  (`smtp.resend.com`, 465, user `resend`), raise the hourly auth email limit.
- Set `EMAIL_FROM=Your Brand <orders@mail.aithingslab.com>` and `SUPPORT_EMAIL`.

## 6. VdoCipher
- Done in code: OTP + watermark route, player, preview rate limit.
- You do: restrict domains to `www` and `staging`, keep downloads off, paste real video IDs in Admin → Lessons.

## 7. Razorpay
- Done in code: signed, idempotent webhook (`order.paid`, `refund.processed`), manual "Check payment" in admin.
- You do: KYC (policy pages must be real text first), auto-capture, test + live API keys, a separate webhook
  and secret per mode (`openssl rand -hex 32`), Vercel Deployment Protection bypass for the staging webhook.

## 8. Environment variables (Vercel → Settings → Environment Variables, mark secrets Sensitive)

| Variable | Preview (staging) | Production |
| --- | --- | --- |
| `APP_ENV` | `staging` | `production` |
| `SITE_URL` | `https://staging.aithingslab.com` | `https://www.aithingslab.com` |
| `SUPABASE_*` (3) | staging project | production project |
| `RAZORPAY_*` (3) | test keys + test webhook secret | live keys + live webhook secret |
| `VDOCIPHER_API_SECRET`, `EMAIL_API_KEY` | same | same |
| `EMAIL_FROM`, `SUPPORT_EMAIL`, `COURSE_SLUG`, `WHATSAPP_NUMBER` | set | set |
| `CRON_SECRET` | `openssl rand -hex 32` | different value |
| `SENTRY_DSN` | staging project | prod project |
| `GA_ID`, `META_PIXEL_ID` | leave empty | set (ignored outside production anyway) |
| `SELLER_*` | test values | **real**, approved by your CA |

The app refuses to start if these are wrong (for example a live Razorpay key in staging). Redeploy after any change.
Names differ from the setup guide on purpose: the analytics IDs are read on the server (`GA_ID`, not
`NEXT_PUBLIC_GA_ID`), so no `NEXT_PUBLIC_` variable exists at all.

## 9. Monitoring
- Done in code: Sentry (server-side, cookies and headers scrubbed) wired in `instrumentation.ts`, structured error logs,
  `/api/health` for the uptime monitor, `error.tsx` pages.
- You do: create the Sentry project and set `SENTRY_DSN`; add email alerts for `webhook.*` and `play.vdocipher` errors
  (they are tagged `where`); point the uptime monitor at `https://www.aithingslab.com/api/health`; set the Vercel spend
  limit; add Google Analytics, Meta Pixel and Search Console.
- Note: Sentry's `npx @sentry/wizard` is **not needed** (it would overwrite `next.config.ts`). The SDK is already wired.

## Go-live sequence
1. Staging passes the "Done when" checks from the build plan, phase by phase, with test payments.
2. Production Supabase: `link` + `db push` (no seed). Make yourself admin. Add the real course in Admin.
3. Production env vars with live Razorpay keys and the live webhook.
4. Buy the course yourself with real money, watch a lesson, download the invoice, refund it, confirm access is removed.
5. Open to 10 to 20 buyers, fix what they hit, then advertise.

## Weekly
Match paid orders against Razorpay settlements; check VdoCipher bandwidth; review **Admin → Suspicious use** and Sentry.
