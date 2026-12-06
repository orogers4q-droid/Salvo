-- Salvo fix (Dec 5): lets the owner save site settings again ("Mark as classic", "Feature on home page").
-- The live site_settings table was missing its permissions ("permission denied for table site_settings").
-- Paste into Supabase > SQL Editor > New query (empty), then Run. Safe to run more than once.
-- It changes nothing else and deletes nothing.

-- The table (only created if it's somehow missing) and the column the original update expected.
create table if not exists site_settings (
  key text primary key,
  value text,
  updated_at timestamptz not null default now()
);
alter table site_settings add column if not exists updated_at timestamptz not null default now();

-- Rules: everyone can read settings; only the owner (the admins table) can change them.
alter table site_settings enable row level security;
drop policy if exists "settings readable" on site_settings;
create policy "settings readable" on site_settings for select using (true);
drop policy if exists "owner writes settings" on site_settings;
create policy "owner writes settings" on site_settings for all
  using (exists (select 1 from admins a where a.user_id = auth.uid()))
  with check (exists (select 1 from admins a where a.user_id = auth.uid()));

-- The missing piece: table permissions for the site's signed-in and signed-out roles.
grant select on site_settings to anon, authenticated;
grant insert, update, delete on site_settings to authenticated;
-- The owner check above looks in admins; signed-in users may only ever see their own row there.
grant select on admins to authenticated;

notify pgrst, 'reload schema';
