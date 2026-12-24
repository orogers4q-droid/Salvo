# Task: "My Books" author stats overview page

From Oliver, Dec 24, 2026, relayed by Emily.

## What he asked for

A single page where an author can see each of their books with its numbers broken down in one place, instead of opening every story page one at a time to check views, comments, and the rest.

## Scope

- New signed-in page (route and nav placement your call, wherever it fits the existing layout, e.g. /my-books or inside the author/profile area).
- It lists every story owned by the signed-in user. For each story, one row or card showing:
  - Cover and title
  - Chapter count
  - Total views (summed across chapters if views are stored per chapter)
  - Followers
  - Star rating: average and number of ratings
  - Number of written reviews
  - Number of comments across the story's chapters
- Per-chapter breakdown for each story (expandable section or sub-list): chapter title, views, comment count. This breakdown is the heart of the ask.
- Presentation and aggregation only: views, follows, ratings, reviews, and comments all exist already. No new tracking.
- Respect existing RLS: an author sees stats for their own stories only. Nothing public, no cross-author visibility, no leaderboard.
- Performance: aggregate efficiently (one query or an RPC/view if the schema allows), not one query per story per stat.
- Match the site's existing look and theme conventions.

## Out of scope

- Public stats or leaderboards
- Exports or downloads
- Any change to how views or comments are recorded

## Done means

- The page is live, an author with multiple stories sees all of them with the breakdown above, and the numbers match what the individual story and chapter pages show.
