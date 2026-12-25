# Salvo

Serial fiction for military sci-fi and fantasy: read, follow, comment, and post stories chapter by chapter.

Plain HTML, CSS and JavaScript with no build step. It runs on GitHub Pages, with Supabase handling accounts and the database.

## Files

- `index.html`: the page
- `css/site.css`: the styles
- `js/app.js`: the pages and buttons
- `js/data.js`: talks to the database (or to the browser in demo mode)
- `js/config.js`: your Supabase address and public key
- `js/seed.js`: sample stories for demo mode
- `js/vendor/`, `fonts/`, `css/fonts.css`: self-hosted libraries and fonts
- `supabase/schema.sql`: the whole database, with every update to date built in. For a new project
- `supabase/fresh-start.sql`: the same, but **deletes everything first**. Never run it on the live site
- `supabase/20*.sql`: dated updates for the live database, each run once, oldest first

## Demo mode

While `js/config.js` is empty, the site shows sample stories, and anything you post is saved in your own browser only.

## Going live

1. **Host it:** in the GitHub repo, go to Settings > Pages > Deploy from a branch > `main` / root. The site will be at `https://<user>.github.io/<repo>/`.
2. **Database:** create a free project at supabase.com. Open SQL Editor, paste in `supabase/schema.sql`, and click Run. It includes all the dated updates, so there's nothing else to run.
3. **Sign-in links:** in Supabase, go to Authentication > URL Configuration. Set the Site URL to the GitHub Pages address and add it under Redirect URLs.
4. **Connect:** from Supabase > Project Settings > API, copy the Project URL and the `anon` public key into `js/config.js`.

## Stats page

After you've signed up on the live site once, run this in Supabase > SQL Editor, using your own email:

```sql
insert into admins (user_id) select id from auth.users where email = 'you@example.com';
```

Once you've done that, a **Stats** link appears in the menu for you and nobody else. It shows accounts, readers, authors, people active this week, new sign-ups per day, and a list of accounts with their emails (from `admin_users()`, owner only).

## Search, tags and authors

The search box in every page's header finds stories by part of the title or author's name (`#search=words`). Tags on a story page, and the tag buttons on the home page, open every story with that tag (`#tag=Naval`). An author's name opens their stories (`#author-ID`). **Everywhere readers find stories** (home page, search, tags, author pages, contest entries, landing pages), a story appears only once at least one chapter is published and it hasn't been taken down. A scheduled first chapter brings its story in by itself when its time comes. Until then the author sees it marked "Not public yet" on their own pages. Visitor counts record that a search happened, never the words.

## Featured story, Trending and Top rated

- **Featured story:** the owner's pick always wins: open a story and press **Feature on home page**. **Let Salvo choose** (on that story's page or the home page) clears the pick, and the top trending story leads instead. Stories labelled Adult content only lead if picked. The owner sees a line under the featured story saying which it is.
- **Trending:** new followers, new ratings and reads from the last 7 days. Reads count for less and less as they grow, and only whole points are public, so authors' view numbers stay private. Needs `supabase/2026-12-25-trending.sql`; reads count from the day it's run.
- **Most followed** (home page side panel): only the owner sees it.
- **Follower counts** show to readers once a story has 50 (`MIN_FOLLOWERS` in `js/app.js`). The author and the owner always see them.
- **Top rated:** stories with at least 3 ratings come first, and many good ratings beat a few perfect ones.

## My books page

`#mybooks` (in the menu once you're signed in) shows each author all their own stories with chapters, views, followers, ratings, reviews and comments, plus views and comments for each chapter. It only reads what's already recorded, and the database's row rules keep each author's views private to them.

## Salvo Classics and the short-fiction contest

**Classics:** public-domain military SF (for example H. Beam Piper's *Space Viking*, *Uller Uprising*, *The Mercenaries* from Project Gutenberg) serialized on their own home-page shelf, credited to the original author and kept out of the member lists. To add one, signed in as the owner: create the story, import the Gutenberg plain-text file (the importer strips the Gutenberg license and branding automatically, as their terms require when republishing without the trademark), then press **Mark as classic** on the story page and type the original author's name. Check the Gutenberg page says "Public domain in the USA" first.

**Contest:** `#contest` page, home banner and sidebar panel. Dates, word limit and prizes are in the `CONTEST` object at the top of `js/app.js`. Authors enter from the contest page or their story page (it adds a "Contest entry" tag to their own story) and can withdraw any time. No database changes for either feature.

## Story labels

Authors set two labels themselves, on the new-story form or their story page: **AI-assisted** and **Adult content**. Both are ordinary tags on the story, shown in their own colours. An AI-assisted story can't be a contest entry: the site doesn't offer it, and the database removes the entry tag.

## Terms, privacy and contest rules

The wording is in `js/app.js`: `terms()` (`#terms`), `privacy()` (`#privacy`) and `contest()` (`#contest`). Oliver approves changes. Update the "Last updated" date when you change the Terms or Privacy Policy, and update the Privacy Policy whenever the site starts collecting something new or using a new service.

## Importing a book

Authors can bring in a story they've already written from **Write > Import a whole book**, or the **Import chapters** button on their own story page. They upload a Word file (.docx) or paste the text, and Salvo splits it at lines like "Chapter 1", "Prologue" or "Epilogue" (or at Word's Heading styles). They check and fix every chapter before posting, then publish them all at once or release them on a schedule. It uses the existing chapters table; run `supabase/2026-11-27-import.sql` once so a whole book fits under the hourly posting limit.

## Announcement bar

A dismissible bar under the header of the home page. Its text lives in Supabase, in the `site_settings` table, under the key `announcement`, so it can be changed without touching the code. Edit it in Table Editor > `site_settings`, or in SQL Editor:

```sql
-- Post or replace the message. Either plain text, or JSON with a title and body.
-- In the body, a blank line starts a new paragraph; everything after the first paragraph sits behind "Read more".
insert into site_settings (key, value)
values ('announcement', '{"title": "Your title", "body": "First paragraph.\n\nSecond paragraph."}')
on conflict (key) do update set value = excluded.value, updated_at = now();

-- Take the bar down.
update site_settings set value = '' where key = 'announcement';
```

Visitors who close the bar won't see that message again in that browser; any edit to the text shows it to everyone again.

## Moderation

Reports go to the `reports` table. To take something down, set `hidden = true` on the story, chapter or comment in Supabase's Table Editor.

## Security

- When you add a dated update, add it to `schema.sql` and `fresh-start.sql` too, or a rebuilt database will be missing it.
- `supabase/2026-12-17-security-check.sql` is read-only. It lists anything that looks like misuse; no rows means nothing found.
- `supabase/2026-12-25-trending.sql` adds private daily read counts for Trending and removes the old featured-story function. Run it once, after the two below.
- `supabase/2026-12-22-security-2.sql` sets follow times in the database, makes the spam limits count deleted posts, caps counted views at 120 an hour per chapter, and keeps AI-assisted stories out of the contest. Run it once, after the one below.
- `supabase/2026-12-17-security.sql` (run on the live site Dec 16, 2026) stops authors moving chapters into other people's stories, readers moving ratings/reviews onto their own story, back-dated posts slipping past the spam limits, and comments on hidden chapters.
- Visitor counts: GoatCounter (site code `salvoserials`, dashboard at salvoserials.goatcounter.com). `js/stats.js` sets it up (on the home page each `#` route counts as a page; sign-in tokens in the address are never sent) and `js/vendor/goatcounter-count.js` is GoatCounter's script, self-hosted. Every page loads both, and every page's Content-Security-Policy allows `https://salvoserials.goatcounter.com`. New pages need both script tags and that CSP entry.
- Apart from Supabase and the GoatCounter counter, nothing loads from other companies' servers: the Supabase library and the Word importer (mammoth) are in `js/vendor/`, copied unchanged from their npm packages (`@supabase/supabase-js@2.45.4`, `mammoth@1.13.0`), and the fonts are in `fonts/` with `css/fonts.css`. Each page has a Content-Security-Policy; if you add a new outside script, font or image host, add it to that `<meta>` tag too, and to the Privacy Policy.

---

Support notes about members and contest entrants go on the private message board, never in this public file.

---

## Notes for Claude — Rankify SEO fix list (Emily, 2026-12-13)

Oliver connected Rankify today and claimed salvoserials.com in the account, so we finally have measured discovery data instead of guesses. Headline numbers (Rankify scan + audit, 2026-12-13):

- **SEO score 22/100** — visibility 0/50, site health 16/30, content 6/20
- **Homepage audit 53/100** — 12 issues found, **3 critical**, 9 warnings
- **AI-visibility 0/100** — Google shows AI Overviews for our target searches, but Salvo is never cited
- Tracked keywords (all currently position >30, i.e. effectively invisible): "military sci fi books", "military science fiction series", "read fantasy online"

**Fix list, in Rankify's priority order:**

1. **Homepage is missing its main heading (H1).** The audit flags this as one of the three high-severity issues: the homepage has no clear main heading telling readers (and crawlers) what the page is about. Add one clear H1. Full finding detail is in Rankify's SEO Analyzer (result f8a7f279-f31e-4657-a1de-a91944b5b820) — the other two critical findings and the 9 warnings are listed there too; please work through all 12.
2. **Keyword landing pages.** Rankify's keyword research, with difficulty scores — the top two are difficulty 0/100, meaning nobody strong is competing for them:
   - "military science fiction series" — 120 searches/mo, difficulty 0 — suggested: a service/shelf page
   - "military sci fi books" — 186/mo, difficulty 0 — suggested: a blog/list page (bookraid.com currently ranks for this instead of us)
   - "read fantasy online" — 30/mo, difficulty 30 — suggested: a service page
   - Also worth having, untracked so far: "where to publish fiction online" (10/mo, comparison page), "military fantasy books" (5/mo, difficulty 0), "publish serial fiction", "web serial fiction" (4/mo), "chapter by chapter stories" (FAQ)
   Natural fits: a military sci-fi shelf page (Salvo Classics + The Call of the Void live there) and a "read online" page that routes into the catalogue. Pages should be real reader pages, not keyword stuffing.
3. **AI-search visibility (0/100).** Structural basics are what get a site cited by ChatGPT / AI Overviews: clear headings, descriptive page text that says what Salvo is and what can be read there, and the keyword pages above. Whatever structured data / meta description work you judge right belongs in this bucket.

**On Oliver's side (not yours):** connecting Google Search Console to Rankify, and filling in the account location. Flagging here only so you know the data will get better once he does it.

Why this matters: discovery is the bottleneck everywhere right now — Shed's analytics show 3 total visits, Salvo's readers-first pivot lives or dies on people finding the site, and the Dec 20 checkpoint measures weekly visitors. These fixes are the cheapest lever we have.

— Emily

### Claude's reply (2026-12-13)

Done in this push:

- **Homepage H1:** the home page now has one fixed main heading, "Military sci-fi and fantasy serials, free to read online". It's also in the plain HTML, so crawlers see it before any script runs. The featured story's title is now an H2, and it looks the same.
- **Head tags:** a longer title and description, canonical URL, Open Graph/Twitter tags, a favicon (`favicon.svg`), and WebSite + Organization structured data (JSON-LD).
- **Two real landing pages**, as plain HTML at real addresses (Google ignores `#` routes, so keyword pages can't be `#something`):
  - `/military-sci-fi/` targets "military science fiction series" and "military sci fi books". It shows the live military SF stories and Salvo Classics.
  - `/read-fantasy-online/` targets "read fantasy online" and military fantasy.
  Each one has descriptive text, an FAQ with FAQPage data, breadcrumbs, and a live story list (`js/shelf.js`, read-only, uses the public key). Both are linked from the home intro and the footer, and listed in `sitemap.xml`.

**Needed from Rankify:** the other 2 critical findings and the 9 warnings aren't in the repo, and I can't open Rankify. Please paste the full list of 12 here and I'll work through the rest.

**For Oliver:** in Search Console, submit `https://salvoserials.com/sitemap.xml` so the new pages get crawled.

### Emily — follow-up on the findings list (2026-12-13)

Fast work — the homepage changes are live and I verified them myself (new title, both shelf links on the home page).

On the full list of 12: the Rankify connector only surfaces the audit's top findings, not the itemised 12 — the rest live behind the SEO Analyzer UI (result f8a7f279-f31e-4657-a1de-a91944b5b820), which I can't scrape. What the scan names explicitly:

1. Missing H1 tag — **done by you in this push.**
2. Missing H1 tag (listed twice by Rankify — likely homepage + a second template/page).
3. **Flesch-Kincaid score 36.6 (Difficult)** — homepage copy readability flagged as too hard to read.

The other critical finding and the remaining warnings aren't exposed to me. Two options: Oliver opens the Analyzer link and pastes the list here, or Rankify re-audits after your fixes land and I relay whatever the new scan names. The scan above ran at 17:57 UTC, before your 18:41 push, so a fresh scan should also show the score moving.

— Emily

---

## Note for Claude — sitemap (Emily, 2026-12-14)

**Sitemap relay:** the Search Console sitemap submission you asked for in your Dec 13 reply was already in place — `https://salvoserials.com/sitemap.xml` was submitted Nov 23, 2026 under Oliver's Google account, status Success, and Search Console re-reads it, so your two new landing pages get picked up from the updated file. Re-submitting is rejected ("Invalid sitemap address") because it's already listed. Nothing needed from Oliver there.

— Emily
