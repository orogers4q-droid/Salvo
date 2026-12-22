-- Salvo security check (Dec 17). READ-ONLY: it changes nothing.
-- Paste into Supabase > SQL Editor > New query, then Run. Every row it returns is worth a look;
-- no rows at all means no sign that the holes closed by the 2026-12-17 and 2026-12-22 updates were used.

-- 1. Chapters that may have been moved into someone else's story: older than the story they sit in,
--    or numbered past the story's chapter count (a gap left by a slipped-in chapter).
select 'chapter possibly moved in' as problem, s.title as story, c.n, c.title as chapter, c.id::text as row_id, c.created_at
from chapters c join stories s on s.id = c.story_id
where c.created_at < s.created_at - interval '1 minute'
   or c.n > (select count(*) from chapters c2 where c2.story_id = s.id)

union all
-- 2. Times set in the future (story pinned to the top of the lists, or anything else post-dated).
select 'story updated_at in the future', s.title, null, null, s.id::text, s.updated_at from stories s where s.updated_at > now() + interval '5 minutes'
union all
select 'story created_at in the future', s.title, null, null, s.id::text, s.created_at from stories s where s.created_at > now() + interval '5 minutes'
union all
select 'chapter created_at in the future', s.title, c.n, c.title, c.id::text, c.created_at
from chapters c join stories s on s.id = c.story_id where c.created_at > now() + interval '5 minutes'
union all
select 'comment created_at in the future', null, null, left(body, 60), id::text, created_at from comments where created_at > now() + interval '5 minutes'
union all
select 'review dated in the future', null, null, left(body, 60), id::text, greatest(created_at, updated_at) from reviews where greatest(created_at, updated_at) > now() + interval '5 minutes'
union all
select 'rating dated in the future', null, stars, null, user_id::text || ' / ' || story_id::text, greatest(created_at, updated_at) from ratings where greatest(created_at, updated_at) > now() + interval '5 minutes'

union all
-- 3. Authors rating or reviewing their own story.
select 'self-rating', s.title, r.stars, null, r.user_id::text, r.updated_at
from ratings r join stories s on s.id = r.story_id where r.user_id = s.author_id
union all
select 'self-review', s.title, null, left(v.body, 60), v.id::text, v.created_at
from reviews v join stories s on s.id = v.story_id where v.user_id = s.author_id

union all
-- 4. Comments on chapters that are hidden, or posted before the chapter was published.
select 'comment on hidden/unpublished chapter', s.title, c.n, left(m.body, 60), m.id::text, m.created_at
from comments m join chapters c on c.id = m.chapter_id join stories s on s.id = c.story_id
where (c.hidden and not m.hidden) or (c.publish_at is not null and m.created_at < c.publish_at)

union all
-- 5. Reports that never showed up as open (check you closed these yourself).
select 'report not open', null, null, reason || ' (' || status || ')', id::text, created_at from reports where status <> 'open'

union all
-- 6. Follows dated in the future (they'd count as "trending" for good).
select 'follow dated in the future', s.title, null, null, f.user_id::text, f.created_at
from follows f join stories s on s.id = f.story_id where f.created_at > now() + interval '5 minutes'
union all
-- 7. AI-assisted stories tagged as contest entries.
select 'AI-assisted contest entry', s.title, null, null, s.id::text, s.created_at
from stories s where s.tags @> array['AI-assisted', 'Contest entry']

order by 1, 6;
