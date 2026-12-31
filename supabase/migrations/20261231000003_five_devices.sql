-- Raise the device limit from two to five. Keep MAX_DEVICES in lib/site.ts the same,
-- because the site shows that number to students.
create or replace function register_device(p_user uuid, p_device uuid, p_agent text)
returns boolean language plpgsql set search_path = public as $$
begin
  perform pg_advisory_xact_lock(hashtext(p_user::text));
  update devices set last_seen = now()
    where user_id = p_user and device_id = p_device;
  if found then return true; end if;
  if (select count(*) from devices where user_id = p_user) >= 5 then
    return false;
  end if;
  insert into devices (user_id, device_id, user_agent)
    values (p_user, p_device, p_agent);
  return true;
end $$;
