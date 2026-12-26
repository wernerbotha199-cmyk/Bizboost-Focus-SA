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
