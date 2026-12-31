-- Buying a course gives lifetime access. Only students enrolled by hand can have an expiry date.

-- Same as before, except that a purchase now clears any expiry date left from temporary access.
create or replace function fulfil_order(p_event text, p_rzp_order text, p_payment text, p_amount int)
returns text language plpgsql set search_path = public as $$
declare o orders%rowtype; v_no int;
begin
  insert into webhook_events (event_id, type)
    values (p_event, 'order.paid') on conflict do nothing;
  if not found then return 'duplicate'; end if;

  select * into o from orders where razorpay_order_id = p_rzp_order for update;
  if not found then raise exception 'unknown order %', p_rzp_order; end if;
  if o.total_paise <> p_amount then raise exception 'amount mismatch'; end if;
  if o.status <> 'created' then return o.status; end if;

  update invoice_counter set n = n + 1 returning n into v_no;
  update orders set status = 'paid', razorpay_payment_id = p_payment,
    paid_at = now(), invoice_no = v_no where id = o.id;
  insert into enrollments (user_id, course_id, order_id)
    values (o.user_id, o.course_id, o.id)
    on conflict (user_id, course_id)
    do update set status = 'active', order_id = excluded.order_id, expires_at = null;
  -- A coupon use counts only now, when the order is paid.
  if o.coupon_code is not null then
    update coupons set used_count = used_count + 1 where code = o.coupon_code;
  end if;
  return 'enrolled';
end $$;

-- Refuses an expiry date on an enrollment whose order is paid, whichever admin form sent it.
create function keep_paid_access_lifetime()
returns trigger language plpgsql set search_path = public as $$
begin
  if new.expires_at is not null
     and exists (select 1 from orders where id = new.order_id and status = 'paid') then
    raise exception 'This student bought the course and has lifetime access, so an expiry date cannot be set.';
  end if;
  return new;
end $$;

-- Clear expiry dates already sitting on paid enrollments, then guard the table.
update enrollments e set expires_at = null
  from orders o where o.id = e.order_id and o.status = 'paid' and e.expires_at is not null;

create trigger paid_access_is_lifetime before insert or update on enrollments
  for each row execute function keep_paid_access_lifetime();

revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on all functions in schema public to service_role;
