-- Salvo database update, 2026-12-08: admin user list.
-- Paste this whole file into Supabase > SQL Editor > New query, then Run.
-- Safe to run more than once: it only replaces the function below.
--
-- Adds admin_users(): the list behind the new Users panel on the Stats
-- page. Same lock as site_stats() — only accounts in the admins table
-- can call it; everyone else gets 'Not allowed'. Returns one row per
-- account: pen name, email, the day they joined, when they last signed
-- in, and their story / follow / comment counts, newest accounts first.

create or replace function admin_users() returns json language plpgsql security definer set search_path = public as $$
declare r json;
begin
  if not exists (select 1 from admins where user_id = auth.uid()) then
    raise exception 'Not allowed';
  end if;
  select coalesce(json_agg(row_to_json(u) order by u.joined desc), '[]'::json) into r
  from (
    select p.pen_name as pen_name,
           au.email as email,
           au.created_at as joined,
           au.last_sign_in_at as last_active,
           (select count(*) from stories s where s.author_id = au.id) as stories,
           (select count(*) from follows f where f.user_id = au.id) as follows,
           (select count(*) from comments c where c.user_id = au.id) as comments
    from auth.users au
    left join profiles p on p.id = au.id
  ) u;
  return r;
end $$;
revoke execute on function admin_users() from public, anon;
grant execute on function admin_users() to authenticated;
