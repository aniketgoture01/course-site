# Course site (aithingslab)

Sells recorded courses: email-and-password login, email-code login, Razorpay payments, VdoCipher DRM streaming.
Built from `course-website-build-plan.md`; infrastructure steps follow `aithingslab-tech-stack-setup.md`.

Stack: Next.js 15 (App Router) · TypeScript · Tailwind 4 · Supabase (Postgres, email OTP, and passwords) · VdoCipher ·
Razorpay · Resend · Sentry · Vercel (bom1).

> **Status:** written but not yet installed, type-checked or run (the authoring machine could not run npm).
> Do the first run below on a machine with Node 20.9+ (`.nvmrc` says 22) and fix anything the compiler reports.

## Three environments, one switch

| Profile | Database | Razorpay | Email | Where |
| --- | --- | --- | --- | --- |
| `local` | Supabase in Docker (`supabase start`) | test keys | printed to terminal; login codes in Inbucket | your laptop |
| `staging` | hosted `aithingslab-staging` project | test keys | Resend | Vercel Preview, `staging.aithingslab.com` |
| `production` | hosted `aithingslab-prod` project | live keys | Resend | Vercel Production, `www.aithingslab.com` |

Profiles live in `env/*.env` (git-ignored; templates are `env/*.env.example`). Switching rewrites `.env.local`:

```bash
npm run env:local      # use the local database
npm run env:staging    # use the hosted staging project
npm run env:status     # which profile, database host and Razorpay mode are active (no secrets shown)
```

`npm run env:production` is refused on purpose: production secrets live only in Vercel.

The app also protects you. `APP_ENV` is checked at server start (`lib/env.ts`): staging and local refuse live
Razorpay keys, production refuses test keys and local databases, and a deployed environment will not boot with
a missing variable. Staging and local are never indexed, and analytics load in production only.

## First run: local database (needs Docker Desktop)

```bash
npm install
npm run setup:local        # starts local Supabase, applies migrations + seed, writes env/local.env, activates it
```

Then add your Razorpay **test** keys to `env/local.env` and run `npm run env:local` again. Start the app:

```bash
npm run dev
```

- App: http://localhost:3000 · Supabase Studio: http://127.0.0.1:54323 · **Login codes (Inbucket): http://127.0.0.1:54324**
- Reset the database to a clean seeded state any time: `npm run db:reset`. Stop it: `npm run db:stop`.
- Make yourself admin: log in once, then in Studio's SQL editor run
  `update profiles set role = 'admin' where id = (select id from auth.users where email = 'you@example.com');`
- Test a payment without a tunnel: press Pay in Razorpay's test checkout, find the order in the `orders` table, then
  `npm run webhook:simulate -- paid <razorpay_order_id> <total_paise>` (refuses to run against non-local URLs).
- Real video playback needs `VDOCIPHER_API_SECRET` and a real video ID in the seeded lesson.

## Checks

```bash
npm run typecheck
npm test                    # pricing, access rules, webhook signatures, env rules
npm run build
npm run check:secrets       # fails if any secret value reached .next/static
```

Database tests: paste `supabase/tests/functions.test.sql` into the SQL editor of a **test** project (it rolls back).
CI (`.github/workflows/ci.yml`) runs typecheck, tests, build and the secret scan on every push.
On Next.js 16+, rename `middleware.ts` to `proxy.ts` and the exported function to `proxy`.

## Going to staging and production

See **`docs/DEPLOYMENT.md`**: a checklist that maps each step of the tech-stack setup guide to what is already in
the code and what you still do by hand (accounts, DNS, dashboards).

## The five rules (and where they live)

1. **No video ID or secret in the browser.** `lib/catalog.ts` never selects `vdocipher_id`; only the play route and admin pages read it. No `NEXT_PUBLIC_` variables exist, and `lib/env.ts` flags any that look secret.
2. **Price from the database.** `app/api/checkout/route.ts` takes only `slug` and `coupon` from the request.
3. **Only the webhook grants access.** `app/api/webhooks/razorpay/route.ts` → `fulfil_order`. The success page only polls.
4. **Every playback rechecks** login, enrollment and device (`play` and `progress` routes).
5. **Originals never in the repo.** `.gitignore` blocks `*.mp4`, `*.mov`, `*.mkv`.

Plus: browsers never contact `supabase.co`. There is no browser Supabase client; login runs in Server Actions.

## Map of the code

| Area | Files |
| --- | --- |
| Database | `supabase/migrations/*` (7), `supabase/seed.sql`, `supabase/config.toml`, `lib/db.ts`, `lib/supabase-server.ts`, `middleware.ts` |
| Login, devices | `app/login/*`, `app/onboarding/*`, `app/devices/*`, `lib/auth.ts` |
| Playback | `app/api/lessons/[id]/play`, `…/progress`, `components/LessonPlayer.tsx` |
| Payments | `app/api/checkout`, `app/api/webhooks/razorpay`, `app/orders/[id]`, `components/CheckoutButton.tsx` |
| Student area | `app/my-courses`, `app/learn/*`, `app/account`, `app/api/files/[id]` |
| Sales, policy | `app/page.tsx`, `lib/site.ts` (edit the copy), `app/{terms,privacy,refund,contact,about}` |
| Admin | `app/admin/*`, `app/api/admin/[action]`, `lib/admin-actions.ts` |
| Email, invoices | `lib/email.ts`, `lib/notify.ts`, `lib/invoice.ts`, `app/api/invoices/[id]` |
| Operations | `instrumentation.ts` (env check + Sentry), `lib/log.ts`, `lib/rate-limit.ts` (Postgres-backed), `app/api/health`, `app/api/cron/*`, `vercel.json` |
| Config switching | `env/*.example`, `scripts/env.mjs`, `scripts/simulate-webhook.mjs`, `lib/app-env.ts`, `lib/env.ts` |

Admin mutations are plain forms posting to `/api/admin/<action>`, which checks the admin role itself:
a student calling it directly gets **403**; admin pages return **404** to non-admins.

## Still yours to decide or fill in

- Sales copy (`lib/site.ts`), policy page text (have a lawyer review), share image (`app/opengraph-image.png`), seed video IDs.
- Invoice layout, SAC code and number series: your CA must approve `lib/invoice.ts`. Fill the `SELLER_*` variables.
- Open decisions from the plan: course name and price, access period, refund rule, free previews, selling outside India.
- Coupon `max_uses` is counted at payment, so two simultaneous buyers can slightly exceed it.
- Screen recording cannot be fully blocked; record which devices allow it during playback testing.
- The content security policy uses `'unsafe-inline'` for scripts (Next.js inline bootstrap). Add nonces for a stricter policy.
