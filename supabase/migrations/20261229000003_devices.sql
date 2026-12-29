create function register_device(p_user uuid, p_device uuid, p_agent text)
returns boolean language plpgsql set search_path = public as $$
begin
  perform pg_advisory_xact_lock(hashtext(p_user::text));
  update devices set last_seen = now()
    where user_id = p_user and device_id = p_device;
  if found then return true; end if;
  if (select count(*) from devices where user_id = p_user) >= 2 then
    return false;
  end if;
  insert into devices (user_id, device_id, user_agent)
    values (p_user, p_device, p_agent);
  return true;
end $$;

-- True when this device may play now. A lock goes stale after 90 seconds.
create function claim_playback(p_user uuid, p_device uuid)
returns boolean language plpgsql set search_path = public as $$
begin
  insert into playback_locks values (p_user, p_device, now())
  on conflict (user_id) do update
    set device_id = excluded.device_id, last_seen = now()
    where playback_locks.device_id = excluded.device_id
       or playback_locks.last_seen < now() - interval '90 seconds';
  return found;
end $$;

-- Removes one device and logs it. A student may remove 2 devices in 30 days.
-- Returns 'removed', 'limit' (send to support) or 'not_found'.
create function remove_device(p_user uuid, p_device uuid)
returns text language plpgsql set search_path = public as $$
begin
  perform pg_advisory_xact_lock(hashtext(p_user::text));
  if (select count(*) from device_removals
        where user_id = p_user and removed_at > now() - interval '30 days') >= 2 then
    return 'limit';
  end if;
  delete from devices where user_id = p_user and device_id = p_device;
  if not found then return 'not_found'; end if;
  delete from playback_locks where user_id = p_user and device_id = p_device;
  insert into device_removals (user_id, device_id) values (p_user, p_device);
  return 'removed';
end $$;

-- Admin override: no limit, still logged.
create function admin_remove_device(p_user uuid, p_device uuid)
returns void language plpgsql set search_path = public as $$
begin
  delete from devices where user_id = p_user and device_id = p_device;
  delete from playback_locks where user_id = p_user and device_id = p_device;
end $$;

revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on all functions in schema public to service_role;
