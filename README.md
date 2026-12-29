# Course site

A site that sells one recorded course (about 15 videos): email-code login, Razorpay payments,
VdoCipher DRM streaming. Built from `course-website-build-plan.md`.

Stack: Next.js 15 (App Router) · TypeScript · Tailwind 4 · Supabase (Postgres + email OTP) ·
VdoCipher · Razorpay · Resend · Vercel (bom1).

> **Status:** every phase of the plan is written, but the code has **not been installed, type-checked
> or run yet** (Node was not available where it was generated). Follow "First run" below and fix
> anything the compiler reports. The SQL has not been applied to a live database either: use a test project first.

## The five rules (and where they live)

1. **No video ID or secret in the browser.** `lib/catalog.ts` never selects `vdocipher_id`; only
   `app/api/lessons/[id]/play/route.ts` and admin pages read it. No `NEXT_PUBLIC_` variables exist.
2. **Price from the database.** `app/api/checkout/route.ts` reads only `slug` and `coupon` from the request.
3. **Only the webhook grants access.** `app/api/webhooks/razorpay/route.ts` → `fulfil_order`. The success page only polls.
4. **Every playback rechecks** login, enrollment and device (`play` and `progress` routes).
5. **Originals never in the repo.** `.gitignore` blocks `*.mp4`, `*.mov`, `*.mkv`.

Plus: browsers never contact `supabase.co`. There is no browser Supabase client; login runs in Server Actions.

## First run

```bash
npm install
cp .env.example .env.local        # fill in the values
npx supabase login
npx supabase link --project-ref <your-test-project-ref>
npx supabase db push              # applies the 5 migrations in supabase/migrations
```

Then run `supabase/seed.sql` in the SQL editor, log in once, and make yourself admin:

```sql
update profiles set role = 'admin' where id = '<your auth user id>';
```

```bash
npm run typecheck
npm test
npm run build
node --env-file=.env.local scripts/check-secrets.mjs   # fails if a secret reached .next/static
npm run dev
```

`next build` needs the env vars set (the Supabase client is created at import time).
On Next.js 16 or later, rename `middleware.ts` to `proxy.ts` and the exported function to `proxy`.

## Supabase settings to change by hand

- Auth → SMTP: set custom SMTP. Auth → Email template "Magic link / OTP": put `{{ .Token }}` in the body.
- Auth → Rate limits: raise them (all logins come from your server's IP). The app adds its own limits per email and IP.
- Region: Mumbai. Turn on daily backups, and test a restore.

## Razorpay

- Webhook URL: `https://<your-domain>/api/webhooks/razorpay`, events `order.paid` and `refund.processed`.
  Locally, use a tunnel. Live mode needs its own webhook with its own secret.
- Turn on automatic capture. Log one real payload of each type and confirm the field names used in the route.

## Map of the code

| Plan phase | Files |
| --- | --- |
| 1 Database | `supabase/migrations/*`, `lib/db.ts`, `lib/supabase-server.ts`, `middleware.ts` |
| 2 Login, devices | `app/login/*`, `app/onboarding/*`, `app/devices/*`, `lib/auth.ts` |
| 3 Playback | `app/api/lessons/[id]/play`, `components/LessonPlayer.tsx` |
| 4 Payments | `app/api/checkout`, `app/api/webhooks/razorpay`, `app/orders/[id]`, `components/CheckoutButton.tsx` |
| 5 Student area | `app/my-courses`, `app/learn/*`, `app/account`, `app/api/lessons/[id]/progress`, `app/api/files/[id]` |
| 6 Sales, policy | `app/page.tsx`, `lib/site.ts` (edit the copy), `app/{terms,privacy,refund,contact,about}` |
| 7 Admin | `app/admin/*`, `app/api/admin/[action]`, `lib/admin-actions.ts` |
| 8 Email, invoices | `lib/email.ts`, `lib/notify.ts`, `lib/invoice.ts`, `app/api/invoices/[id]`, `app/api/cron/abandoned` |
| 9 Tests | `tests/*` (vitest), `supabase/tests/functions.test.sql` (run in a test project) |

Admin mutations are plain forms posting to `/api/admin/<action>`. That route checks the admin role itself,
so a student calling it directly gets **403**; admin pages return **404** to non-admins.

## Things to know before launch

- **Placeholders:** sales copy (`lib/site.ts`), policy pages, `/public/og.png` share image and the seed video IDs.
- **Rate limits** (`lib/rate-limit.ts`) are in memory, per server instance. Swap for Redis for hard limits.
- **Coupon max uses** is counted at payment, so two simultaneous buyers can slightly exceed it.
- **Invoice:** `lib/invoice.ts` is a simple layout. The number series (`INV-000001`, no gaps, no yearly restart),
  SAC code and CGST/SGST vs IGST logic need your CA's approval. Fill the `SELLER_*` variables.
- **Content security policy** (`next.config.ts`) allows VdoCipher, Razorpay, Google and Meta. Test checkout and
  playback after any change. It uses `'unsafe-inline'` for scripts; add nonces if you want stricter.
- **Screen recording** cannot be fully blocked. Note which devices still allow it during Phase 3 testing.
- **Decisions still open** (from the plan): course name and price, access period, refund rule, free previews,
  selling outside India.

## Checklists

The "Done when" lists in the plan are the acceptance checks for each phase. Work through them in order.
