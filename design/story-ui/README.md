# Story screens for review (STORY-05)

Screenshots of the real build, taken by `apps/web/e2e/story.spec.ts`. The mode has been open to players as a beta since 2026-12-24 (D-034); no separate review of these screens is recorded.

- `desktop-1-home.jpg` … `desktop-5-failed.jpg`: 1440×900, one journey from Home to a valid result, then the same journey with the required stop skipped.
- `phone.jpg` (390×844), `phone-small.jpg` (320×568), `tablet.jpg` (768×1024): the same journey.
- `phone-other-rules.jpg`: brief and planning for a closed stop, a transfer limit and a preference.

- `desktop-6-lost.jpg`: Home after an update made an unfinished story unusable (STORY-06, D-031).

To retake the size matrix: `SCREENSHOT_DIR=/some/folder npx playwright test story.spec.ts --project=chromium` in `apps/web`, after `make web-build`.
