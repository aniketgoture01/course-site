-- Additions the plan needs in later phases: coupons, PDFs, tax snapshot,
-- marketing consent, progress ordering, device removal log.

alter table profiles add column marketing_consent boolean not null default false;

alter table progress add column updated_at timestamptz not null default now();

-- Snapshot of the buyer at purchase time, so invoices never change later.
alter table orders add column buyer_name text;
alter table orders add column buyer_state text;
alter table orders add column buyer_gstin text;
alter table orders add column reminder_sent_at timestamptz;

create table coupons (
  code text primary key,
  kind text not null check (kind in ('percent','fixed')),
  value int not null check (value > 0), -- percent: 1-100, fixed: paise
  expires_at timestamptz,
  max_uses int,
  used_count int not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  check (kind <> 'percent' or value <= 100)
);

create table course_files (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references courses on delete cascade,
  title text not null,
  storage_path text not null, -- path inside the private 'course-files' bucket
  position int not null default 0
);

create table device_removals (
  id bigint generated always as identity primary key,
  user_id uuid not null references profiles,
  device_id uuid not null,
  removed_at timestamptz not null default now()
);
create index on device_removals (user_id, removed_at);

-- Private bucket for course PDFs. Files are streamed through /api/files/[id].
insert into storage.buckets (id, name, public)
  values ('course-files', 'course-files', false)
  on conflict (id) do update set public = false;

alter table coupons enable row level security;
alter table course_files enable row level security;
alter table device_removals enable row level security;
revoke all on all tables in schema public from anon, authenticated;
grant all on all tables in schema public to service_role;
