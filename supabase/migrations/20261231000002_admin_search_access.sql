-- The admin helpers join auth.users, which service_role may not read. Run them as their owner
-- instead. Only service_role can execute them, and the site calls them only after an admin check.
alter function find_user_by_email(text) security definer set search_path = public, auth, pg_temp;
alter function admin_search_orders(text, text) security definer set search_path = public, auth, pg_temp;
alter function admin_search_students(text) security definer set search_path = public, auth, pg_temp;
alter function admin_suspicious() security definer set search_path = public, auth, pg_temp;

revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on all functions in schema public to service_role;
