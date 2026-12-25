-- Salvo: recent reads count in Trending, and the featured spot can choose for itself (Dec 25).
-- Run 2026-12-22-security-2.sql first if you haven't already.
-- Paste into Supabase > SQL Editor > New query (empty), then Run. Safe to run more than once.
-- Changes no stories, chapters, views, follows or ratings already there.
--
-- 1. Reads per story per day, counted from now on. Until now only an all-time total per chapter was kept.
-- 2. Trending = new follows + new ratings + points for reads, all from the last 7 days.
-- 3. featured_story() goes: the site now reads the owner's pick itself, and shows the top trending story when there's no pick.

-- ---------------- 1. Daily reads ----------------
create table if not exists story_reads (
  story_id uuid not null references stories on delete cascade,
  day date not null default current_date,
  reads int not null default 0,
  primary key (story_id, day)
);
alter table story_reads enable row level security;       -- no rules on purpose: view numbers stay private to authors
revoke all on story_reads from anon, authenticated;

-- Same rules as before for what counts (published, not the author's own visit, at most 120 an hour per chapter).
create or replace function record_view(ch uuid) returns void language plpgsql security definer set search_path = public as $$
declare sid uuid;
begin
  select s.id into sid from chapters c join stories s on s.id = c.story_id
    where c.id = ch and not c.hidden and not s.hidden
      and (c.publish_at is null or c.publish_at <= now())
      and s.author_id is distinct from auth.uid();
  if sid is null then return; end if;
  insert into chapter_stats as cs (chapter_id, views, hour_start, hour_views) values (ch, 1, now(), 1)
  on conflict (chapter_id) do update set
    views      = cs.views + 1,
    hour_views = case when cs.hour_start <= now() - interval '1 hour' then 1 else cs.hour_views + 1 end,
    hour_start = case when cs.hour_start <= now() - interval '1 hour' then now() else cs.hour_start end
  where cs.hour_start <= now() - interval '1 hour' or cs.hour_views < 120;
  if found then
    insert into story_reads as r (story_id, reads) values (sid, 1)
    on conflict (story_id, day) do update set reads = r.reads + 1;
  end if;
end $$;
revoke execute on function record_view(uuid) from public;
grant execute on function record_view(uuid) to anon, authenticated;

-- ---------------- 2. Trending ----------------
-- Whole points only, so nobody can work out a story's real view count: 10 reads in a week = 1 point, 30 = 2, 70 = 3,
-- 150 = 4, 310 = 5, 630 = 6... Each point takes about twice the reads of the last, so faked views gain little.
create or replace function read_points(sid uuid) returns int language sql stable security definer set search_path = public as $$
  select floor(log(2, 1 + coalesce(sum(reads), 0) / 10.0))::int from story_reads
  where story_id = sid and day > current_date - 7
$$;
revoke execute on function read_points(uuid) from public;
grant execute on function read_points(uuid) to anon, authenticated;

drop view if exists story_cards;
create view story_cards with (security_invoker = true) as
select s.id, s.title, s.blurb, s.tags, s.cover_url, s.support_url, s.author_id, s.created_at,
  p.pen_name,
  (select count(*) from chapters c where c.story_id = s.id and not c.hidden and (c.publish_at is null or c.publish_at <= now())) as chapter_count,
  (select max(coalesce(c.publish_at, c.created_at)) from chapters c where c.story_id = s.id and not c.hidden and (c.publish_at is null or c.publish_at <= now())) as last_chapter_at,
  (select count(*) from follows f where f.story_id = s.id) as followers,
  (select round(avg(r.stars)::numeric, 2) from ratings r where r.story_id = s.id) as rating_avg,
  (select count(*) from ratings r where r.story_id = s.id) as rating_count,
  (select count(*) from follows f where f.story_id = s.id and f.created_at > now() - interval '7 days')
    + (select count(*) from ratings r where r.story_id = s.id and r.updated_at > now() - interval '7 days')
    + read_points(s.id) as trend_7d
from stories s join profiles p on p.id = s.author_id;
grant select on story_cards to anon, authenticated;

-- ---------------- 3. Featured spot ----------------
drop function if exists featured_story();

notify pgrst, 'reload schema';
