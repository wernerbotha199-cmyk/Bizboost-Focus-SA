# Operations: troubleshooting, backup, recovery, costs

## Where things are
Worker `bizboost-sites`, D1 `bizboost_cloud` (tables `bbs_*`), zone `bizboost-sa.online`: wildcard `A *` (proxied), routes `*.bizboost-sa.online/*`, `/api/sites/*` and `/builder*` on apex and www, and bypass routes for www, dev, autodiscover. Source: `cloudflare/bizboost-sites`.

## Troubleshooting
| Symptom | Check |
|---|---|
| Member sees "access not activated" | Admin must press Activate |
| Builder asks to sign in again | Sign in with the form on the builder page |
| New address shows "page not available" | Site is a draft, suspended or deactivated; member must Publish |
| AI says allowance used | Limit `ai_daily_limit` per member per day |
| Site changes not visible | Pages are cached up to 5 minutes |
| Whole site errors with 1027 | Workers Free daily request limit reached; upgrade to Workers Paid |

## Backup and recovery
D1 Time Travel keeps point-in-time restore (about 30 days). Export before big changes: `wrangler d1 export bizboost_cloud --output backup.sql`. Restore: `wrangler d1 time-travel restore bizboost_cloud --bookmark <bookmark>`. Recovery bookmark taken before go-live: `0000067c-00000000-0000514e-9b5e15314eaac8dc3dd68cab5123ac63`.

## Roll back the builder completely
Delete the 8 routes listed above and the `*` DNS record. Existing site and tables are untouched.

## Recurring costs
R0 on current free tiers. Likely first need: Workers Paid (about USD 5 per month) once combined traffic of all member sites and the admin approaches 100,000 requests per day. Workers AI beyond the free daily allowance is billed per use. No other paid services are used.

## Known limitations
No enquiry emails yet (enquiries are stored and shown in the builder), no link inside the member area yet, Turnstile not added, privacy notice and POPIA texts need legal review, payment verification is manual.
