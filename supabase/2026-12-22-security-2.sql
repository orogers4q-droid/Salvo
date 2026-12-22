-- Salvo security update 2 (Dec 22). Run 2026-12-17-security.sql first if you haven't already.
-- Paste into Supabase > SQL Editor > New query (empty), then Run. Safe to run more than once.
-- Deletes nothing and changes no stories, chapters, comments, ratings or reviews already there.
--
-- 1. Follows: the database sets the time, so nobody can future-date one to keep a story trending.
-- 2. Spam limits: count what was posted, even if it was deleted afterwards.
-- 3. Chapter views: at most 120 an hour count per chapter, so a script can't run the number up quickly.
-- 4. Contest: a story labelled AI-assisted can't also be a contest entry, however the tags are set.

-- ---------------- 1. Follow times ----------------
drop trigger if exists follows_lock on follows;
create trigger follows_lock before insert on follows for each row execute function lock_columns();

-- ---------------- 2. Spam limits that deleting can't reset ----------------
-- One row per post: who, what kind, when. Never the content. Rows over a day old are cleared as people post.
create table if not exists post_log (
  user_id uuid not null references auth.users on delete cascade,
  kind text not null,
  at timestamptz not null default now()
);
create index if not exists post_log_user_idx on post_log (user_id, kind, at);
create index if not exists post_log_at_idx on post_log (at);
alter table post_log enable row level security;          -- no rules on purpose: the site can't read or change it
revoke all on post_log from anon, authenticated;

create or replace function limit_rate() returns trigger language plpgsql security definer set search_path = public as $$
declare n int; uid uuid := auth.uid();
begin
  if uid is null then return new; end if;   -- you, working in the dashboard
  -- Changing a rating or review you already have isn't a new post.
  if tg_table_name = 'ratings' then
    if exists (select 1 from ratings r where r.user_id = uid and r.story_id = new.story_id) then return new; end if;
  elsif tg_table_name = 'reviews' then
    if exists (select 1 from reviews r where r.user_id = uid and r.story_id = new.story_id) then return new; end if;
  end if;

  delete from post_log where at < now() - interval '1 day';
  select count(*) into n from post_log where user_id = uid and kind = tg_table_name and at > now() -
    case when tg_table_name = 'comments' then interval '1 minute'
         when tg_table_name in ('stories', 'reviews') then interval '1 day'
         else interval '1 hour' end;

  if tg_table_name = 'comments' and n >= 5 then raise exception 'Slow down: please wait a minute before commenting again.';
  elsif tg_table_name = 'stories' and n >= 5 then raise exception 'You can start up to 5 new stories a day.';
  elsif tg_table_name = 'chapters' and n >= 200 then raise exception 'You can post up to 200 chapters an hour.';
  elsif tg_table_name = 'reports' and n >= 10 then raise exception 'Too many reports in an hour. Please try again later.';
  elsif tg_table_name = 'ratings' and n >= 30 then raise exception 'Too many ratings in an hour. Please try again later.';
  elsif tg_table_name = 'reviews' and n >= 5 then raise exception 'You can post up to 5 reviews a day.';
  end if;
  insert into post_log (user_id, kind) values (uid, tg_table_name);
  return new;
end $$;

-- ---------------- 3. Chapter views ----------------
alter table chapter_stats add column if not exists hour_start timestamptz not null default now();
alter table chapter_stats add column if not exists hour_views int not null default 0;

create or replace function record_view(ch uuid) returns void language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from chapters c join stories s on s.id = c.story_id
             where c.id = ch and not c.hidden and not s.hidden
               and (c.publish_at is null or c.publish_at <= now())
               and s.author_id is distinct from auth.uid()) then
    insert into chapter_stats as cs (chapter_id, views, hour_start, hour_views) values (ch, 1, now(), 1)
    on conflict (chapter_id) do update set
      views      = cs.views + 1,
      hour_views = case when cs.hour_start <= now() - interval '1 hour' then 1 else cs.hour_views + 1 end,
      hour_start = case when cs.hour_start <= now() - interval '1 hour' then now() else cs.hour_start end
    where cs.hour_start <= now() - interval '1 hour' or cs.hour_views < 120;
  end if;
end $$;
revoke execute on function record_view(uuid) from public;
grant execute on function record_view(uuid) to anon, authenticated;

-- ---------------- 4. No AI-assisted contest entries ----------------
create or replace function contest_no_ai() returns trigger language plpgsql as $$
begin
  if new.tags @> array['AI-assisted', 'Contest entry'] then
    new.tags := array_remove(new.tags, 'Contest entry');
  end if;
  return new;
end $$;
drop trigger if exists stories_contest_no_ai on stories;
create trigger stories_contest_no_ai before insert or update on stories for each row execute function contest_no_ai();

notify pgrst, 'reload schema';
