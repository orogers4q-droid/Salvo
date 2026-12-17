-- Salvo security update (Dec 17). Paste into Supabase > SQL Editor > New query (empty), then Run.
-- Safe to run more than once. Deletes nothing and changes no data already there.
--
-- What it closes:
-- 1. An author could move one of their chapters into SOMEONE ELSE'S story (the chapter update rule
--    checked who owned the chapter before the edit, but not after). Same hole on ratings and reviews:
--    a reader could rate someone else's story, then move the rating onto their own story.
-- 2. The browser could choose its own created_at / updated_at times. Back-dating skipped every spam
--    limit (they count rows from the last minute/hour/day), and a future updated_at pinned a story to
--    the top of "Latest updates" forever.
-- 3. Comments could be posted on hidden or not-yet-published chapters.
-- 4. Reports could be sent already marked "dismissed".

-- ---------------- 1 + 2: server-controlled columns ----------------
-- Only applies to requests from the site (anon / authenticated). You in the dashboard, and the
-- database's own functions (such as bump_story), are unaffected.
create or replace function lock_columns() returns trigger language plpgsql as $$
begin
  if current_user not in ('anon', 'authenticated') then return new; end if;
  if tg_op = 'INSERT' then
    new.created_at := now();
    if tg_table_name in ('stories', 'ratings', 'reviews') then new.updated_at := now(); end if;
    if tg_table_name = 'reports' then new.status := 'open'; end if;
  else
    new.created_at := old.created_at;
    if tg_table_name = 'stories' then
      new.updated_at := old.updated_at;     -- only a new chapter (bump_story) moves a story up the list
    elsif tg_table_name = 'chapters' then
      new.story_id := old.story_id;
    elsif tg_table_name = 'comments' then
      new.chapter_id := old.chapter_id; new.user_id := old.user_id;
    elsif tg_table_name in ('ratings', 'reviews') then
      new.story_id := old.story_id; new.user_id := old.user_id; new.updated_at := now();
    end if;
  end if;
  return new;
end $$;

drop trigger if exists stories_lock on stories;
create trigger stories_lock before insert or update on stories for each row execute function lock_columns();
drop trigger if exists chapters_lock on chapters;
create trigger chapters_lock before insert or update on chapters for each row execute function lock_columns();
drop trigger if exists comments_lock on comments;
create trigger comments_lock before insert or update on comments for each row execute function lock_columns();
drop trigger if exists ratings_lock on ratings;
create trigger ratings_lock before insert or update on ratings for each row execute function lock_columns();
drop trigger if exists reviews_lock on reviews;
create trigger reviews_lock before insert or update on reviews for each row execute function lock_columns();
drop trigger if exists reports_lock on reports;
create trigger reports_lock before insert on reports for each row execute function lock_columns();
drop trigger if exists suggestions_lock on suggestions;
create trigger suggestions_lock before insert on suggestions for each row execute function lock_columns();

-- Belt and braces: the rules themselves also check ownership after the edit.
drop policy if exists "author chapter update" on chapters;
create policy "author chapter update" on chapters for update
  using (exists (select 1 from stories s where s.id = story_id and s.author_id = auth.uid()))
  with check (hidden = false and exists (select 1 from stories s where s.id = story_id and s.author_id = auth.uid()));

drop policy if exists "change own rating" on ratings;
create policy "change own rating" on ratings for update using (user_id = auth.uid())
  with check (user_id = auth.uid() and not exists (select 1 from stories s where s.id = story_id and s.author_id = auth.uid()));

drop policy if exists "edit own review" on reviews;
create policy "edit own review" on reviews for update using (user_id = auth.uid())
  with check (user_id = auth.uid() and not exists (select 1 from stories s where s.id = story_id and s.author_id = auth.uid()));

-- ---------------- 3: comments only on chapters the commenter can actually read ----------------
-- (The chapters rules apply inside this check, so hidden and scheduled chapters don't count.)
drop policy if exists "own comment insert" on comments;
create policy "own comment insert" on comments for insert with check (
  user_id = auth.uid() and exists (select 1 from chapters c where c.id = chapter_id));

notify pgrst, 'reload schema';
