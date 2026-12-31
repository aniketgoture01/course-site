# Run the course site on localhost

Run these commands from `~/Documents/AI Course`. You need Node 22 and Docker Desktop. The app listens at http://localhost:3000.

## 1. Install dependencies

```bash
cd ~/Documents/AI\ Course
npm install
```

On this laptop, `registry.npmjs.org` is blocked. npm must use the Artifactory registry `https://sailpoint.jfrog.io/artifactory/api/npm/sp-npm-dev/`, and the identity token in `~/.zshrc` has to be current. The previous token expired on December 27, 2026. Generate a new one at https://sailpoint.jfrog.io/ui/user_profile, store it, then point npm at Artifactory:

```bash
security add-generic-password -U -a "$USER" -s 'ARTIFACTORY_TOKEN' -w 'PASTE_TOKEN_HERE'
export ARTIFACTORY_TOKEN=$(security find-generic-password -a "$USER" -s 'ARTIFACTORY_TOKEN' -w)
npm config set //sailpoint.jfrog.io/artifactory/api/npm/sp-npm-dev/:_authToken "${ARTIFACTORY_TOKEN}"
npm config set registry https://sailpoint.jfrog.io/artifactory/api/npm/sp-npm-dev/
npm install
```

Do not paste the token into chat, and do not commit it.

## 2. Start the local database and write `.env.local`

Start Docker Desktop first, then:

```bash
npm run setup:local
```

That runs `supabase start`, applies the migrations and seed, and copies the local Supabase URL and keys into `env/local.env` and `.env.local`.

## 3. Add Razorpay test keys

Open `env/local.env` and set these from the Razorpay dashboard (test mode; keys start with `rzp_test_`):

```bash
RAZORPAY_KEY_ID=rzp_test_...
RAZORPAY_KEY_SECRET=...
```

`RAZORPAY_WEBHOOK_SECRET` is already `local-webhook-secret` in the example. Reload the profile:

```bash
npm run env:local
npm run env:status
```

`env:status` should show profile `local`, database `127.0.0.1`, and Razorpay `test`.

## 4. Start the app

```bash
npm run dev
```

| URL | What it is |
| --- | --- |
| http://localhost:3000 | the site |
| http://127.0.0.1:54323 | Supabase Studio |
| http://127.0.0.1:54324 | Inbucket, where login and password-reset codes appear |

After you log in once, make yourself admin in Studio's SQL editor:

```sql
update profiles set role = 'admin' where id = (select id from auth.users where email = 'you@example.com');
```

Stop the database later with `npm run db:stop`.

## Environment variables

These three must be set or every page fails. `npm run setup:local` fills them. Do not type them by hand.

| Variable | Local value |
| --- | --- |
| `SUPABASE_URL` | `http://127.0.0.1:54321` |
| `SUPABASE_PUBLISHABLE_KEY` | from `supabase status` |
| `SUPABASE_SECRET_KEY` | from `supabase status` |

Needed for checkout. The app refuses live keys (`rzp_live_`) when `APP_ENV=local`.

| Variable | Local value |
| --- | --- |
| `RAZORPAY_KEY_ID` | `rzp_test_...` |
| `RAZORPAY_KEY_SECRET` | test secret |
| `RAZORPAY_WEBHOOK_SECRET` | `local-webhook-secret` |

Already set for localhost. Leave them as they are.

| Variable | Local value |
| --- | --- |
| `APP_ENV` | `local` |
| `SITE_URL` | `http://localhost:3000` |
| `COURSE_SLUG` | `sample-course` |
| `SUPPORT_EMAIL` | `support@localhost` |
| `CRON_SECRET` | `local-cron-secret` |
| `SELLER_NAME` | `Chirveda Tech` |
| `SELLER_STATE` | `Maharashtra` |

Leave these empty on localhost. Emails print in the terminal, and login codes show up in Inbucket. `VDOCIPHER_API_SECRET` is only needed to play a real video. `SENTRY_DSN`, `GA_ID`, and `META_PIXEL_ID` are unused locally.

## Upload the course

`npm run setup:local` already inserts one published course from `supabase/seed.sql`:

- Slug `sample-course` (this must match `COURSE_SLUG`)
- Title "Sample Course", price Rs 999 before GST, GST 18%
- 3 modules, 15 lessons, 2 of them marked as free previews
- Every lesson video ID is the placeholder `REPLACE_WITH_VIDEO_ID`

The site never accepts an `.mp4`. Upload each video in the VdoCipher dashboard, copy that video's ID, and paste the ID into Admin. Original video files stay out of this repo.

### 1. Become an admin

Log in once at http://localhost:3000/login with an email and password, or with the email code from Inbucket at http://127.0.0.1:54324. Password-reset codes appear in Inbucket too. Then in Supabase Studio (http://127.0.0.1:54323) open the SQL editor and run:

```sql
update profiles set role = 'admin'
where id = (select id from auth.users where email = 'you@example.com');
```

Replace `you@example.com` with the address you used to log in. Sign out and sign in again. Admin pages return 404 until this role is set.

### 2. Edit the course

Open http://localhost:3000/admin/course.

- Change the title, description, price in rupees (before GST), and GST percent.
- Leave **Published** checked for the course to appear on the sales page.
- The slug cannot be changed here. `COURSE_SLUG` in `env/local.env` has to stay `sample-course` unless you also change the row in the database.

There is no "new course" button. This app edits the course created by the seed. To start over:

```bash
npm run db:reset
```

### 3. Upload videos and attach them to lessons

1. In VdoCipher, upload the video and copy its video ID.
2. Set the VdoCipher API secret in `env/local.env`. This is the account secret, not the video ID:

```bash
VDOCIPHER_API_SECRET=your-vdocipher-api-secret
```

3. Reload and restart:

```bash
npm run env:local
```

Stop `npm run dev` and start it again.

4. Open http://localhost:3000/admin/lessons.
5. On each lesson, replace `REPLACE_WITH_VIDEO_ID` with the VdoCipher ID, set the length in seconds, and check **Preview** only for lessons that should play without purchase.
6. Save. Use the arrows to reorder. **Add module** and **Add lesson** are at the bottom of each section. A lesson cannot be saved without a VdoCipher video ID.

Playback checks the secret on the server and asks VdoCipher for a one-time player token. The video ID is not sent to the browser in the catalog.

### 4. Add a PDF or other download

There is no upload form in the admin UI. Use Studio.

1. In Studio, open Storage and the private bucket `course-files`.
2. Upload the file, for example `sample-course/notes.pdf`.
3. In the SQL editor, point the course at that path:

```sql
insert into course_files (course_id, title, storage_path, position)
select id, 'Lesson notes', 'sample-course/notes.pdf', 1
from courses where slug = 'sample-course';
```

Enrolled students see the link on the lesson page. The file is downloaded through `/api/files/[id]` after the server checks enrollment. The storage path is not public.

### 5. Get access without a real payment

The student must log in once so a profile exists. Then either enroll them by hand at http://localhost:3000/admin/students (email, course, optional expiry), or run in Studio:

```sql
insert into enrollments (user_id, course_id)
select u.id, c.id
from auth.users u
join courses c on c.slug = 'sample-course'
where u.email = 'you@example.com';
```

Open http://localhost:3000/my-courses and play a lesson. Preview lessons play without this row. Paid lessons do not.

To test the payment path instead: on the sales page press Pay, complete Razorpay's test checkout, then copy `razorpay_order_id` and `total_paise` from the `orders` table in Studio. With `npm run dev` still running:

```bash
npm run webhook:simulate -- paid <razorpay_order_id> <total_paise>
```

That signed fake webhook is what grants access. The success page only checks whether the order was fulfilled. Refund the same way with `refund` in place of `paid`. This command refuses to run unless `SITE_URL` is localhost.

### 6. Coupons

http://localhost:3000/admin/coupons creates a code. **Percent** is a number from 1 to 100. **Fixed** is rupees, stored as paise. The buyer types the code at checkout. The server reads the price from the database, not from the browser.
