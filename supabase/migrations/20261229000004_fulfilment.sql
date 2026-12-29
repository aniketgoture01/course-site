-- Any exception below rolls back the whole function, including the
-- webhook_events row, so Razorpay's retry is processed from scratch.

create function fulfil_order(p_event text, p_rzp_order text, p_payment text, p_amount int)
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
    do update set status = 'active', order_id = excluded.order_id;
  -- A coupon use counts only now, when the order is paid.
  if o.coupon_code is not null then
    update coupons set used_count = used_count + 1 where code = o.coupon_code;
  end if;
  return 'enrolled';
end $$;

create function refund_order(p_event text, p_rzp_order text, p_refunded int)
returns text language plpgsql set search_path = public as $$
declare o orders%rowtype;
begin
  insert into webhook_events (event_id, type)
    values (p_event, 'refund.processed') on conflict do nothing;
  if not found then return 'duplicate'; end if;

  select * into o from orders where razorpay_order_id = p_rzp_order for update;
  if not found then raise exception 'unknown order %', p_rzp_order; end if;
  -- Refund arrived before the payment was recorded: fail so Razorpay retries.
  if o.status = 'created' then raise exception 'refund before payment'; end if;
  if p_refunded < o.total_paise then return 'partial'; end if;
  if o.status = 'refunded' then return 'refunded'; end if;

  update orders set status = 'refunded' where id = o.id;
  update enrollments set status = 'revoked' where order_id = o.id;
  return 'revoked';
end $$;

revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on all functions in schema public to service_role;
