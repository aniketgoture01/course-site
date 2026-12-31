-- Database tests for the payment and device functions.
-- Run in the SQL editor of a TEST project, never production. Everything rolls back.
-- Each `assert` raises an error if it fails; "ROLLBACK" at the end with no error means all passed.

begin;

-- Old counters in the test database would change the housekeeping result below.
delete from rate_limits;

-- Fixtures: one auth user, profile, course, order of Rs 999 + 18% GST.
insert into auth.users (id, email, instance_id, aud, role)
  values ('00000000-0000-0000-0000-0000000000a1', 'test@example.com',
          '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated');
insert into profiles (id) values ('00000000-0000-0000-0000-0000000000a1');
insert into courses (id, slug, title, price_paise)
  values ('00000000-0000-0000-0000-0000000000c1', 't', 'T', 99900);
insert into orders (id, user_id, course_id, razorpay_order_id, base_paise, gst_paise, total_paise)
  values ('00000000-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-0000000000a1',
          '00000000-0000-0000-0000-0000000000c1', 'order_T1', 99900, 17982, 117882);

do $$
declare r text; ok boolean; u uuid := '00000000-0000-0000-0000-0000000000a1';
begin
  -- Refund before payment must fail so Razorpay retries.
  begin
    perform refund_order('evt_r0', 'order_T1', 117882);
    raise exception 'refund before payment should have failed';
  exception when others then
    assert sqlerrm = 'refund before payment', 'unexpected: ' || sqlerrm;
  end;

  -- Wrong amount is refused.
  begin
    perform fulfil_order('evt_bad', 'order_T1', 'pay_1', 100);
    raise exception 'amount mismatch should have failed';
  exception when others then
    assert sqlerrm = 'amount mismatch', 'unexpected: ' || sqlerrm;
  end;

  -- First delivery enrolls; the same event ID again changes nothing.
  assert fulfil_order('evt_1', 'order_T1', 'pay_1', 117882) = 'enrolled';
  assert fulfil_order('evt_1', 'order_T1', 'pay_1', 117882) = 'duplicate';
  -- A different event for the same order does not enroll or number twice.
  assert fulfil_order('evt_2', 'order_T1', 'pay_1', 117882) = 'paid';
  assert (select count(*) from enrollments where user_id = u) = 1;
  assert (select n from invoice_counter) = 1;
  assert (select invoice_no from orders where razorpay_order_id = 'order_T1') = 1;

  -- Partial refund keeps access; full refund removes it, once.
  assert refund_order('evt_r1', 'order_T1', 5000) = 'partial';
  assert (select status from enrollments where user_id = u) = 'active';
  assert refund_order('evt_r2', 'order_T1', 117882) = 'revoked';
  assert (select status from enrollments where user_id = u) = 'revoked';
  assert refund_order('evt_r2', 'order_T1', 117882) = 'duplicate';

  -- Buying is for life: an old temporary expiry date is cleared by the purchase.
  update enrollments set status = 'active', expires_at = now() - interval '1 day' where user_id = u;
  insert into orders (id, user_id, course_id, razorpay_order_id, base_paise, gst_paise, total_paise)
    values ('00000000-0000-0000-0000-0000000000b2', u,
            '00000000-0000-0000-0000-0000000000c1', 'order_T2', 99900, 17982, 117882);
  assert fulfil_order('evt_3', 'order_T2', 'pay_2', 117882) = 'enrolled';
  assert (select status from enrollments where user_id = u) = 'active';
  assert (select expires_at from enrollments where user_id = u) is null, 'purchase must clear the expiry date';

  -- A paid enrollment cannot be given an expiry date.
  ok := false;
  begin
    update enrollments set expires_at = now() + interval '30 days' where user_id = u;
  exception when others then
    ok := sqlerrm like '%lifetime access%';
  end;
  assert ok, 'a paid enrollment must refuse an expiry date';

  -- Devices: five allowed, sixth refused until one is removed.
  for i in 1..4 loop
    assert register_device(u, gen_random_uuid(), 'a'), 'five devices must be allowed';
  end loop;
  assert register_device(u, '00000000-0000-0000-0000-0000000000d2', 'b'), 'five devices must be allowed';
  assert not register_device(u, gen_random_uuid(), 'c'), 'a sixth device must be refused';
  assert register_device(u, '00000000-0000-0000-0000-0000000000d2', 'b'); -- known device still works
  assert remove_device(u, '00000000-0000-0000-0000-0000000000d2') = 'removed';
  assert register_device(u, gen_random_uuid(), 'c');
  -- Third removal inside 30 days is refused after two.
  perform remove_device(u, (select device_id from devices where user_id = u limit 1));
  assert remove_device(u, (select device_id from devices where user_id = u limit 1)) = 'limit';

  -- Playback lock: a second device is refused while the first is fresh.
  assert claim_playback(u, '00000000-0000-0000-0000-0000000000e1');
  assert claim_playback(u, '00000000-0000-0000-0000-0000000000e1');
  assert not claim_playback(u, '00000000-0000-0000-0000-0000000000e2');
  update playback_locks set last_seen = now() - interval '2 minutes' where user_id = u;
  assert claim_playback(u, '00000000-0000-0000-0000-0000000000e2'); -- stale lock is taken over

  -- Rate limit: 3 allowed per window, the 4th is refused, a new window resets.
  assert rate_limit_hit('t:k', 3, 60);
  assert rate_limit_hit('t:k', 3, 60);
  assert rate_limit_hit('t:k', 3, 60);
  assert not rate_limit_hit('t:k', 3, 60);
  update rate_limits set window_start = now() - interval '2 minutes' where key = 't:k';
  assert rate_limit_hit('t:k', 3, 60);
  assert (purge_old_data() ->> 'rate_limits')::int = 0;
end $$;

-- The site calls the admin helpers as service_role, so they must work for that role and no other.
set local role service_role;
do $$
begin
  assert find_user_by_email('TEST@example.com') = '00000000-0000-0000-0000-0000000000a1';
  assert (select count(*) from admin_search_students('test@example.com')) = 1;
  assert (select count(*) from admin_search_orders('test@example.com', '')) = 2;
  perform admin_suspicious();
end $$;
reset role;
do $$
begin
  assert not has_function_privilege('anon', 'admin_search_students(text)', 'execute');
  assert not has_function_privilege('authenticated', 'find_user_by_email(text)', 'execute');
end $$;

rollback;
