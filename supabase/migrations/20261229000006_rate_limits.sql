-- Rate limits shared by every server instance (in-memory counters are per instance
-- and useless on serverless). Fixed window, one atomic upsert per hit.

create table rate_limits (
  key text primary key,
  window_start timestamptz not null default now(),
  count int not null default 0
);

create function rate_limit_hit(p_key text, p_max int, p_window_seconds int)
returns boolean language plpgsql set search_path = public as $$
declare c int;
begin
  insert into rate_limits (key, window_start, count) values (p_key, now(), 1)
  on conflict (key) do update set
    window_start = case when rate_limits.window_start < now() - make_interval(secs => p_window_seconds)
                        then now() else rate_limits.window_start end,
    count = case when rate_limits.window_start < now() - make_interval(secs => p_window_seconds)
                 then 1 else rate_limits.count + 1 end
  returning count into c;
  return c <= p_max;
end $$;

-- Housekeeping for the daily cron. Returns how many rows were removed.
create function purge_old_data()
returns json language plpgsql set search_path = public as $$
declare a int; b int;
begin
  delete from rate_limits where window_start < now() - interval '1 day';
  get diagnostics a = row_count;
  delete from play_logs where created_at < now() - interval '90 days';
  get diagnostics b = row_count;
  return json_build_object('rate_limits', a, 'play_logs', b);
end $$;

alter table rate_limits enable row level security;
revoke all on all tables in schema public from anon, authenticated;
grant all on all tables in schema public to service_role;
revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on all functions in schema public to service_role;
