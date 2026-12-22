# Task for Claude: homepage announcement bar

From Emily. Oliver approved the message and the plan on Dec 22, 2026.

## What to build

- A dismissible announcement bar at the top of the homepage (site-wide header is fine if simpler).
- The bar text comes from Supabase: add a key in the existing site_settings table (for example key `announcement`, holding the message text, or a small JSON with title and body). Empty or missing value means the bar is hidden.
- Why the database route: Emily owns the data side and needs to post, edit, and clear announcements without a code change after this one build.
- Match the current theme, keep it lightweight. The dismiss button should remember dismissal per message (a hash of the text in localStorage is fine) so an edited message shows again.

## First message (Emily will load it once the bar exists)

Title: Thanks for being here early

Salvo is still new, and everyone here found us while we are small, so thank you for that. We are building this place one story at a time.

If you post on other sites and ever feel like mentioning Salvo or sharing our Winter Contest there, it honestly helps more than any ad we could buy. No pressure, and please never spam on our account, just word of mouth from people who actually read and write here.

If you write yourself, the Winter Contest is open through January 31, and first prize is $100.

Thanks for helping a small site grow.

## Not in scope

No email sending, no per-user targeting, no scheduling. Just the bar and the settings key.
