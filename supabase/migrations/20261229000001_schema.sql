create table profiles (
  id uuid primary key references auth.users on delete cascade,
  name text, phone text, state text, gstin text,
  role text not null default 'student' check (role in ('student','admin')),
  created_at timestamptz not null default now()
);
create table courses (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null, title text not null, description text,
  price_paise int not null check (price_paise >= 0),
  gst_percent numeric not null default 18,
  is_published boolean not null default false
);
create table modules (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references courses on delete cascade,
  title text not null, position int not null
);
create table lessons (
  id uuid primary key default gen_random_uuid(),
  module_id uuid not null references modules on delete cascade,
  title text not null, vdocipher_id text not null,
  duration_seconds int, position int not null,
  is_preview boolean not null default false
);
create table orders (
  id uuid primary key,
  user_id uuid not null references profiles,
  course_id uuid not null references courses,
  razorpay_order_id text unique not null, razorpay_payment_id text,
  base_paise int not null, discount_paise int not null default 0,
  gst_paise int not null, total_paise int not null,
  coupon_code text, invoice_no int unique,
  status text not null default 'created'
    check (status in ('created','paid','refunded')),
  created_at timestamptz not null default now(), paid_at timestamptz
);
create table enrollments (
  user_id uuid not null references profiles,
  course_id uuid not null references courses,
  order_id uuid references orders,
  status text not null default 'active' check (status in ('active','revoked')),
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  primary key (user_id, course_id)
);
create table progress (
  user_id uuid not null references profiles,
  lesson_id uuid not null references lessons on delete cascade,
  position_seconds int not null default 0,
  completed boolean not null default false,
  primary key (user_id, lesson_id)
);
create table devices (
  user_id uuid not null references profiles,
  device_id uuid not null, user_agent text,
  last_seen timestamptz not null default now(),
  primary key (user_id, device_id)
);
create table playback_locks (
  user_id uuid primary key references profiles,
  device_id uuid not null, last_seen timestamptz not null
);
create table play_logs (
  id bigint generated always as identity primary key,
  user_id uuid references profiles, lesson_id uuid references lessons on delete set null,
  ip text, created_at timestamptz not null default now()
);
create index on play_logs (user_id, created_at);
create table webhook_events (
  event_id text primary key, type text not null,
  received_at timestamptz not null default now()
);
create table invoice_counter (n int not null);
insert into invoice_counter values (0);

-- Lock every table: no policies means the browser can read nothing.
do $$ declare t record; begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t.tablename);
  end loop;
end $$;
revoke all on all tables in schema public from anon, authenticated;
grant all on all tables in schema public to service_role;
