-- Salvo helper: post a finished short story under an author's own account
-- (for when they couldn't post it themselves). Optionally enters it in the contest.
--
-- How to use: open Supabase > SQL Editor > New query, paste this whole file,
-- fill in the five spots marked FILL IN, then Run. Run it ONCE per story.
--
-- Nothing private goes in the repo: paste the story text into the editor only,
-- never back into this file.
--
-- Notes:
-- * The text goes between the $story$ markers exactly as written: quotes, apostrophes
--   and line breaks are all fine. Leave a blank line between paragraphs.
-- * The author must already have an account AND a pen name (they pick it on the
--   Write page the first time they sign in). If not, this stops and says so.
-- * Tag: pick one or two from Salvo's list:
--   Military sci-fi, Dark fantasy, Space marines, Naval, Mech, Drop troops,
--   LitRPG, Fantasy war, Alt history, Hard sci-fi
-- * To also enter the contest, keep 'Contest entry' in the tags. Remove it if not.

do $$
declare
  author_email text := 'FILL IN: their account email';
  story_title  text := $t$FILL IN: the title (up to 80 characters)$t$;
  story_blurb  text := $b$FILL IN: one or two sentences for the story card (up to 400 characters)$b$;
  story_tags   text[] := array['Alt history', 'Contest entry'];   -- FILL IN: their tag(s), plus 'Contest entry' to enter the contest
  story_text   text := $story$
FILL IN: paste the whole story here
$story$;
  uid uuid; sid uuid; n_words int;
begin
  select id into uid from auth.users where lower(email) = lower(trim(author_email));
  if uid is null then raise exception 'No Salvo account uses %', author_email; end if;
  if not exists (select 1 from profiles where id = uid) then
    raise exception 'That account has no pen name yet. Ask them to sign in and pick one on the Write page, then run this again.';
  end if;
  if story_text like 'FILL IN%' or story_title like 'FILL IN%' then raise exception 'Fill in the title and story text first.'; end if;
  if exists (select 1 from stories where author_id = uid and lower(title) = lower(story_title)) then
    raise exception 'They already have a story called "%". Nothing was posted.', story_title;
  end if;

  n_words := coalesce(array_length(regexp_split_to_array(trim(story_text), '\s+'), 1), 0);
  insert into stories (author_id, title, blurb, tags) values (uid, story_title, story_blurb, story_tags) returning id into sid;
  insert into chapters (story_id, n, title, body, word_count) values (sid, 1, story_title, trim(story_text), n_words);

  raise notice 'Posted "%" (% words). Link: https://salvoserials.com/#story-%', story_title, n_words, sid;
end $$;
