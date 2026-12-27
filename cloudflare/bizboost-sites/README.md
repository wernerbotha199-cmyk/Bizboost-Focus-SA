# bizboost-sites: AI website builder (multi-tenant)

One Worker serves every member site (`<slug>.bizboost-sa.online`) from D1, plus the member builder (`/builder`),
the member API (`/api/sites/*`) and admin controls. No Pages project per member, no build step, no code from members.
Status: code + tests only. NOT deployed. The live `bizboost-cloud` Worker and all existing tables are untouched.

## Safety design
- Additive D1 migration only (`migrations/001_sites.sql`, `bbs_*` tables). `members` is only READ (to verify the same session token).
- Separate Worker: rolling back = remove the routes (site returns to exactly how it is now).
- Members supply data, never HTML. Fixed templates, everything escaped, tenant pages served with `script-src 'none'` CSP.
- Tenant isolation: member id always comes from the verified token, every query is scoped by it; assets checked for ownership.
- Uploads: PNG/JPG/WebP sniffed by bytes, 1.5 MB, 12 per member. SVG/HTML rejected.
- AI (Workers AI, no key): may only rewrite copy fields; contact details, address, links, colours, images are never changed by it. Daily per-member limit.
- Lifecycle: `active -> cancellation_pending -> deactivation_scheduled -> deactivated -> reinstated`. Deactivation date is capped at 30 days
  after cancellation; daily cron enforces it; edit/publish blocked after; data retained `retention_days` (default 365) then purged.
- Payments are admin-managed (`paid_until`), gateway can be added later.

## Tests
`npm test` (Node 22). 13 tests cover XSS, auth forgery, three-member isolation, publishing, WhatsApp link, enquiries, cancellation timing, suspend/resume, retention, AI limit.

## Deploy (needs Christo's approval and permissions; do in this order)
1. **Review DNS first** (list all records of bizboost-sa.online). A wildcard record never overrides explicit records, but any
   proxied subdomain currently served by Pages/another Worker must be checked before the wildcard route is added.
2. Apply `migrations/001_sites.sql` to D1 `bizboost_cloud` (take a D1 export first).
3. Upload Worker `bizboost-sites` (workers.dev only). Test with three members on the workers.dev staging URL: tenant pages need the Host header, so
   staging uses the real hostname only after step 4; before that use `/builder` + `/api/sites/*` on workers.dev.
4. Add DNS: proxied `AAAA 100::` (or A 192.0.2.1) record named `*`. Add routes listed in `wrangler.toml`, including the no-Worker route for `www`.
5. In `/builder` as admin: Activate access for chosen members. Nothing is public until a member presses Publish.
6. Add a "Website builder" link to the member area (one link; no restyle).
## Not built yet
Email notification of enquiries (enquiries are stored and shown in the builder; Brevo/Resend can be bound later), password recovery (reuses the existing bizboost-cloud flow), Turnstile, member-facing privacy notice text (needs legal review).

## AI pictures (added 2026-12-27)
Members can press "AI logo / AI banner / AI gallery picture" in step 3 of the builder. The Worker calls Workers AI `@cf/black-forest-labs/flux-1-schnell` (binding `AI`), checks the bytes are a real PNG/JPG/WebP, and stores them in `bbs_assets` (D1, persistent) like an uploaded image. Limits: 5 AI pictures per member per day (`ai_image_daily_limit` in `bbs_settings`), 12 images per member in total, 1.5 MB each. Prompts are built from the member's business facts; free text is reduced to letters and numbers. The builder tells members that AI pictures are illustrations, not photos of their business.

## Fix: images served empty (2026-12-27)
D1 returns BLOB columns as plain arrays of numbers. Serving them directly gave empty responses, so published images did not show. `bytesOf()` in `src/util.js` now normalises them, and the test D1 shim returns blobs as arrays so a regression fails the tests.

## Enquiry emails (added 2026-12-27)
When someone uses a member site's enquiry form, the Worker can email the member (their business email, else their account email) with the visitor as reply-to. It stays OFF until both exist on the `bizboost-sites` Worker: secret `RESEND_API_KEY` (a Resend key made for this Worker) and plain variable `MAIL_FROM` (a sender on a domain verified in Resend, e.g. `BizBoost SA <name@your-verified-domain>`). Without them enquiries are still stored and shown in the builder. Results are logged in `bbs_events` as `enquiry.email`.

## Member dashboard link (added 2026-12-27)
`src/bundle.js` adds a "Website builder" link to Quick links on `/dashboard`, only for members the builder is switched on for (`/api/sites/me` returns `canBuild`). The front-end source is lost, so the Worker patches the deployed bundle on the fly: zone routes `bizboost-sa.online/assets/main-Dk_NGOs8.js` and `www.` now point to `bizboost-sites`, which takes the already-patched file from `bizboost-cloud` through the service binding `CLOUD` and adds the link. If an anchor does not match exactly once, or anything fails, the unchanged file is served.
**Rollback:** set those two routes' script back to `bizboost-cloud` (Cloudflare dashboard, Workers Routes, or API `PUT /zones/{zone}/workers/routes/{id}`). Route ids: apex `a0119c35...`, www `ea4e3b75...`.
