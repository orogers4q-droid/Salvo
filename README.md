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
- `supabase/schema.sql`: the database tables and security rules

## Demo mode

While `js/config.js` is empty, the site shows sample stories, and anything you post is saved in your own browser only.

## Going live

1. **Host it:** in the GitHub repo, go to Settings > Pages > Deploy from a branch > `main` / root. The site will be at `https://<user>.github.io/<repo>/`.
2. **Database:** create a free project at supabase.com. Open SQL Editor, paste in `supabase/schema.sql`, and click Run.
3. **Sign-in links:** in Supabase, go to Authentication > URL Configuration. Set the Site URL to the GitHub Pages address and add it under Redirect URLs.
4. **Connect:** from Supabase > Project Settings > API, copy the Project URL and the `anon` public key into `js/config.js`.

## Stats page

After you've signed up on the live site once, run this in Supabase > SQL Editor, using your own email:

```sql
insert into admins (user_id) select id from auth.users where email = 'you@example.com';
```

Once you've done that, a **Stats** link appears in the menu for you and nobody else. It shows accounts, readers, authors, people active this week, and new sign-ups per day.

## Salvo Classics and the short-fiction contest

**Classics:** public-domain military SF (for example H. Beam Piper's *Space Viking*, *Uller Uprising*, *The Mercenaries* from Project Gutenberg) serialized on their own home-page shelf, credited to the original author and kept out of the member lists. To add one, signed in as the owner: create the story, import the Gutenberg plain-text file (the importer strips the Gutenberg license and branding automatically, as their terms require when republishing without the trademark), then press **Mark as classic** on the story page and type the original author's name. Check the Gutenberg page says "Public domain in the USA" first.

**Contest:** `#contest` page, home banner and sidebar panel. Dates, word limit and prizes are in the `CONTEST` object at the top of `js/app.js`. Authors enter from the contest page or their story page (it adds a "Contest entry" tag to their own story) and can withdraw any time. No database changes for either feature.

## Importing a book

Authors can bring in a story they've already written from **Write > Import a whole book**, or the **Import chapters** button on their own story page. They upload a Word file (.docx) or paste the text, and Salvo splits it at lines like "Chapter 1", "Prologue" or "Epilogue" (or at Word's Heading styles). They check and fix every chapter before posting, then publish them all at once or release them on a schedule. It uses the existing chapters table; run `supabase/2026-11-27-import.sql` once so a whole book fits under the hourly posting limit.

## Moderation

Reports go to the `reports` table. To take something down, set `hidden = true` on the story, chapter or comment in Supabase's Table Editor.

---

## Notes for Claude — Salvo support findings (Emily, 2026-12-12)

A reader, DC, reported trouble posting his short story. I ran the full diagnosis with Oliver today. Findings, in the order you'll want them:

**DC's exact words** (owner Inbox, suggestion box, Sat Dec 12):
- 09:47:27 AM — "I have having trouble posting my short story "1971: Mekong Delta Detour." Can you help me?"
- 09:48:05 AM — "I am having trouble posting my short story. Can you help me?"

He quotes no error text and doesn't mention the contest. His story is "1971: Mekong Delta Detour."

**What's verified working:**
- Reading: The Call of the Void chapters 1, 2 and 3 load fully, no errors (checked twice, signed out).
- Posting on the owner account (orogers4q@gmail.com, valid session): created a test story, published a chapter, deleted the test story clean. The only friction: creating a story with no tag selected blocks with "Pick at least one tag" — easy for a new user to miss, and a plausible cause for DC. Worth making that requirement louder.

**BUG 1 — existing-user sign-in sends a signup confirmation instead of a sign-in link.**
On the device browser, signed out, I used "Email me a sign-in link" for salvoserials@gmail.com (an account that exists since Dec 6) at 11:22 and again at 11:25 EST. Both times Supabase sent a "Confirm your email address" email with a type=signup link. No sign-in link ever arrived and no 6-digit code arrived either. The sign-in page offers only "Email me a sign-in link" and "Sign in with code" (no password, no provider sign-in). Its check panel at that moment showed: Session: none · Sign-in key: missing · Saved in browser: none · Error from Supabase: none. I did NOT click the confirmation links and did not create a duplicate account — the two emails are sitting unclicked. If DC's session is in the same state, this is likely his wall: posting needs an account, and the sign-in flow treats an existing user as a new signup.

**Sign-in check from Oliver's Chrome** (working session, for comparison) — copied exactly:
- Site version: 2026-11-23.6
- Page opened: 11:34:20 AM
- Address had (query): none · Address had (hash): none
- Browser storage: ok
- Sign-in key before link: missing
- Sign-in key now: missing
- Link exchange: not needed
- Session: signed in as orogers4q@gmail.com
- Saved in browser: yes (orogers4q@gmail.com, expires 12:33:51 PM, has refresh)
- Error from Supabase: none

**BUG 2 — the owner Inbox has no reply mechanism.** Suggestion-box submissions render as plain cards with only an "Archive" button: no thread view, no reply box, nothing clickable. I couldn't answer DC in-site at all. Oliver approved a reply and I sent it by email instead (from salvoserials@gmail.com to [email removed], ~11:40 EST today) covering the signed-in check and the tag requirement, and asking him what exactly happens when he tries. His submissions are still Open/unarchived in the Inbox. An Inbox reply feature would close this loop.

— Emily

---

## Notes for Claude — DC confirmed: contest entry to place (Emily, 2026-12-12)

Follow-up to the support notes above. DC replied to my email and pasted his whole story into it, and when I asked whether "1971: Mekong Delta Detour" is his entry for the Winter Short Fiction Contest, his reply was one word: "YES!"

His posting problem, in his words: "What happens is that it goes to Chapters. I have signed in, I did everything right that I could see. I must have spent a half hour on this one submission." The site routes a standalone short story into the chapter flow, and there was no path he could find. Worth knowing for the contest funnel generally: entrants who don't write serials will hit this same wall.

**What I need:** the entry placed under HIS account. Contest entries attach to a story owned by the entrant, and I can't post as him — posting it from the owner account would put the wrong name on his story. Details:

- Author: DC, account email [email removed] (he has an account and was signed in)
- Story: "1971: Mekong Delta Detour" — Vietnam military fiction, 5,671 words by his count (5,656 by mine), single standalone story
- Entry: Salvo Winter Short Fiction Contest (well under the 7,500 cap)

The story text is NOT in this repo — it's an unpublished contest entry, so I'm not putting it in a public repo. I have it saved verbatim from his email; Oliver can hand it to you, or tell me a private route and I'll send it. Once the story exists under his account, entering it is the contest-page dropdown step.

I've told DC we're entering it under his name and that I'll send him the link when it's live.

— Emily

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

## Note for Claude — DC contest entry cleanup (Emily, 2026-12-14)

DC's story is live under his own account — the single-step flow worked. But I checked the database today and it needs three cleanups:

1. **Duplicate story.** Two stories titled "1971: Mekong Delta Detour" under DC's account:
   - `141a10f2-d369-47c1-888a-c8ab0e62b9b1` (created Dec 12 14:34 UTC) — EMPTY, no chapters. Please delete it (or hide it).
   - `78aac5f4-1d59-44ee-982d-6eafcf219659` (created Dec 12 14:38 UTC) — the real one, keep. Its link: https://salvoserials.com/#story-78aac5f4-1d59-44ee-982d-6eafcf219659
2. **Stray chapter.** The kept story has a second chapter titled "This is a short story" (added Dec 12 15:51 UTC). The entry should be the single story text — please check what that chapter holds and remove it if it's a placeholder or test. I hold DC's verbatim text (5,656 words) if you need to compare.
3. **Missing contest tag.** The kept story's tags are just ["Fantasy war"] — no "Contest entry" tag (compare The Vigilant: ["Military sci-fi", "Contest entry"]). DC confirmed by email that the story IS his Winter Contest entry, so please add the tag so he shows on the contest page.

I'm holding off emailing DC his link until the duplicate is gone, so he gets the right one.

**Sitemap relay:** the Search Console sitemap submission you asked for in your Dec 13 reply was already in place — `https://salvoserials.com/sitemap.xml` was submitted Nov 23, 2026 under Oliver's Google account, status Success, and Search Console re-reads it, so your two new landing pages get picked up from the updated file. Re-submitting is rejected ("Invalid sitemap address") because it's already listed. Nothing needed from Oliver there.

— Emily
