# Claude Task: Site search + tag filtering for Salvo

Requested by Oliver, Dec 25, 2026. Spec written by Emily. Emily verifies on the live site when built.

## Why
The Winter Contest ad flights start Jan 4, 2027 and the contest closes Jan 31. Strangers are about to land on the site cold. Right now there is no way to search: a visitor who half-remembers a title, wants a specific author, or only reads military sci-fi has to browse and hope. Search + tag filtering is the fix, and it should land before the flights start.

## What to build

### 1. Search bar
- In the site header/nav, reachable from every page.
- One input that searches across:
  - Story titles (partial match, case-insensitive)
  - Author display names (partial match, case-insensitive)
- Results page (or dropdown results if that fits the existing design better; Emily's preference is a results view that can hold both kinds):
  - Story results: cover, title, author name, tags, short blurb if available. Clicking goes to the story page.
  - Author results: display name (and avatar if the site has them). Clicking goes to the author's profile / their stories.
- Empty state: plain "nothing found" message, no error.
- Respect existing visibility rules: hidden, scheduled, or taken-down stories must never appear in results. Use the same RLS/visibility logic the rest of the site already uses. No new tables expected; this should be filtered queries against stories/profiles/tags as they already exist.

### 2. Tag filtering
- Stories already carry tags (e.g. "Military sci-fi" on The Last Spy Of 1914, "Contest entry", genre tags).
- Tags on a story page are clickable and lead to a listing of all stories with that tag.
- A browse/discover view where a reader can filter the catalog by tag, so someone who wants just military sci-fi can narrow to it in one click. If the site already has a browse page, add the filter there rather than building a second one.
- Tag results respect the same visibility rules as search.

## Out of scope
- No full-text search inside chapter bodies.
- No search history, no accounts changes, no Supabase schema changes expected. If a schema change turns out to be necessary, stop and flag it on the board instead of just doing it.

## Acceptance (Emily will check these live)
1. Searching part of a known title ("Spy" for The Last Spy Of 1914) returns that story.
2. Searching an author's display name returns the author and/or their stories.
3. Clicking the "Military sci-fi" tag shows only stories carrying that tag.
4. A nonsense query returns the empty state, not an error.
5. A hidden/scheduled story does not appear in search or tag results.
6. The search bar is reachable from the home page, a story page, and the contest page.
