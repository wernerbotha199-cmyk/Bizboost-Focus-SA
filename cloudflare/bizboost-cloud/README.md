# bizboost-cloud Worker: newsletter build fix

The Worker `bizboost-cloud` (Cloudflare account "Wernerbotha199@gmail.com's Account") runs the
PocketBase-style hooks, D1 database and the hourly newsletter cron. Its original source lived
only on the retired laptop, so this folder holds the fix as a patch against the deployed bundle.

## Incident
`newsletter_reports` showed `build-failed: The weekly build failed: row.join is not a function`
on every cron tick since 2026-12-23. Edition 2 stayed live; no new edition could be built.

## Root cause
The transpiler makes every callback `async`. `Array.from(src, mapFn)` does not await, so the
word-search grid became an array of Promises (`row.join` fails) and the Sudoku index list held
Promises. Patch 001 makes those two callbacks synchronous. No other native callbacks with async
mappers exist in the bundle (checked `Array.from`, `replace`, `sort`).

## Apply
    node patches/001-newsletter-games.mjs deployed.js patched.js   # exactly-one-match guard
    node test/games.test.mjs
Then upload `patched.js` as the Worker's module with existing bindings kept.
Ask the cron to retry: POST /api/bizboost/newsletter/tick (team login) or wait for the next hour.

## Newsletter upload (2026-12-26)
- Weekly auto build is paused: `newsletter_settings.auto_enabled = 0, hold = 1` (flip back in
  Admin > Newsletter to resume). Games, jokes and reading still come from the built-in library on manual build.
- `patches/002-newsletter-upload.mjs` adds `POST /api/bizboost/newsletter/upload` (PDF via Workers AI
  toMarkdown, or HTML) for Rentia and Christo's accounts only, plus `GET /api/bizboost/newsletter/img/:id`.
  The previous issue is saved in `_newsletter_upload_log` (column `prev_data`) for restore.
- `patches/003-admin-asset.mjs` + zone route `bizboost-sa.online/assets/main-Dk_NGOs8.js` serve the admin
  bundle with the "Upload an issue" block (fails safe to the original file). Remove the route to undo.
- Tests: `node test/games.test.mjs`, `SAMPLE_HTML=<file> node test/upload.test.mjs`.

## Contacts sync, Studio, Design AI and prompt help (patches 004-007)
004 contacts/listings sync (real on every cron tick; names starting "ZZ" are skipped), 005 Studio (`/studio`,
`/api/bizboost/studio/*`), 006 floating "Design AI" button, 007 "Improve my prompt" and "What can I ask?"
(`POST /api/bizboost/studio/improve`, team only). All are live. Run `for t in test/*.test.mjs; do node $t; done` first.

008: Studio is also served at `bizboost-sa.online/studio` (zone routes `bizboost-sa.online/studio*` and
`www.bizboost-sa.online/studio*` -> `bizboost-cloud`) and reuses the admin sign-in there.

009: the training manual is served from D1 `_manual` at an unlisted `bizboost-sa.online/manual/<key>` address
(routes `/manual/*` -> `bizboost-cloud`).

## Manual deploy (if Worker uploads from the assistant stay blocked)
1. Cloudflare dashboard > Workers & Pages > `bizboost-cloud` > Edit code (or `wrangler`), copy the whole current script to a file `live.js` and keep it as the backup.
2. `node patches/apply-all.mjs live.js patched.js` (prints which patches applied; stops if an anchor is missing).
3. Paste `patched.js` back (or `wrangler deploy`), keeping bindings (AI, DB, REALTIME) and the cron.
4. Check: `/api/health` is 200; `https://bizboost-sa.online/assets/main-Dk_NGOs8.js` has header `x-bb-widget: design-ai`; `https://api.bizboost-ai.online/studio` loads; unsigned POST `/api/bizboost/contacts-sync` gives 403.
5. Rollback: paste `live.js` back.

010: a newsletter edition with `data.page_url = "/weekly/<slug>"` shows that custom page (D1 `_nl_pages`) in place of
the template (zone routes `bizboost-sa.online/weekly/*` and `www.` -> `bizboost-cloud`). First use: New Year Edition 2027.
