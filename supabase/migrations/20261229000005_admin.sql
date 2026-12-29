-- Read helpers for the admin area. They join auth.users, which the
-- API cannot read directly. Only service_role may execute them.

create function find_user_by_email(p_email text)
returns uuid language sql stable set search_path = public, auth as $$
  select id from auth.users where lower(email) = lower(p_email) limit 1
$$;

create function admin_search_orders(p_q text, p_status text)
returns table (
  id uuid, email text, phone text, razorpay_order_id text, razorpay_payment_id text,
  total_paise int, status text, invoice_no int, created_at timestamptz
) language sql stable set search_path = public, auth as $$
  select o.id, u.email::text, p.phone, o.razorpay_order_id, o.razorpay_payment_id,
         o.total_paise, o.status, o.invoice_no, o.created_at
  from orders o
  join profiles p on p.id = o.user_id
  join auth.users u on u.id = o.user_id
  where (p_status = '' or o.status = p_status)
    and (p_q = '' or u.email ilike '%' || p_q || '%' or p.phone ilike '%' || p_q || '%'
         or o.razorpay_payment_id ilike '%' || p_q || '%' or o.razorpay_order_id ilike '%' || p_q || '%')
  order by o.created_at desc
  limit 200
$$;

create function admin_search_students(p_q text)
returns table (
  id uuid, email text, name text, phone text, role text,
  enrollment_status text, expires_at timestamptz, course_id uuid, device_count bigint
) language sql stable set search_path = public, auth as $$
  select p.id, u.email::text, p.name, p.phone, p.role,
         e.status, e.expires_at, e.course_id,
         (select count(*) from devices d where d.user_id = p.id)
  from profiles p
  join auth.users u on u.id = p.id
  left join enrollments e on e.user_id = p.id
  where p_q = '' or u.email ilike '%' || p_q || '%' or p.phone ilike '%' || p_q || '%'
        or p.name ilike '%' || p_q || '%'
  order by p.created_at desc
  limit 200
$$;

create function admin_suspicious()
returns table (user_id uuid, email text, plays bigint, ips bigint)
language sql stable set search_path = public, auth as $$
  select l.user_id, u.email::text, count(*), count(distinct l.ip)
  from play_logs l join auth.users u on u.id = l.user_id
  where l.created_at > now() - interval '7 days' and l.user_id is not null
  group by l.user_id, u.email
  having count(distinct l.ip) >= 4 or count(*) >= 150
  order by count(distinct l.ip) desc, count(*) desc
  limit 100
$$;

revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on all functions in schema public to service_role;
