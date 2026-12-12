# BizBoost SA™ Continuation Protocol

## Source of truth
Use this independent React/Vite + Express/SQLite repository as the current source. The publicly observable BizBoost SA™ website is the design and product reference. Do not claim access to private Base44 source, database rows, secrets or backend services unless those are explicitly exported and supplied.

## Non-negotiable product details
- Brand: BizBoost SA™
- Phone: 062 463 4108 / +27 62 463 4108
- Email: emmarentia299@gmail.com
- Location: Langebaanweg, Langebaan, West Coast, Western Cape, South Africa
- Mascot: Cammy Chameleon
- Network: all nine South African provinces; province, city, industry and platform filtering
- Main product pillars: communities, business directory, owner accounts, Growth Partner programme, reviews, admin cockpit

## Data integrity
- Never invent WhatsApp or Facebook invite links. Add only URLs verified by the BizBoost owner/admin.
- Keep demo businesses clearly identified until replaced with real approved listings.
- Do not represent the calculator as a guaranteed income promise. Written partner terms control.
- Preserve auditability when changing admin actions, review moderation or approval workflows.
- Never commit `.env`, JWT secrets, webhook secrets, production database files or real customer data.

## Current visual build — v2.1.0
- Local BizBoost SA vector wordmark and generated Cammy Chameleon spokesperson image are bundled in `client/public/assets/`.
- The shared shell displays Cammy across every route, with additional homepage and navigation placements.
- Photographic section/card backgrounds, dimensional navigation/dropdowns, stronger contrast, larger padding and layered shadows are implemented in `client/src/styles.css`.
- See `BRAND-ASSETS.md` for asset inventory and provenance. The exact original Base44 logo and mascot files were not supplied locally; the bundled artwork is a generated interpretation, not a claim of exact source recovery.

## Engineering protocol
1. Inspect existing files and current database schema before changing architecture.
2. Preserve working routes, validation, access controls and responsive UI.
3. Add migrations for schema changes; do not silently drop existing user data.
4. Validate inputs on the server; never trust client-side role or status fields.
5. Test auth, owner isolation, admin-only routes, filtering, approval, moderation and CSV export.
6. Run `npm run check`, `npm run build`, API health checks and a local browser smoke test before delivery.
7. Update README and this file whenever build commands, environment variables, routes or operational requirements change.

## Outstanding launch decisions
- Confirm actual Google Analytics measurement ID and analytics consent configuration.
- Replace/confirm demo communities and business records.
- Supply verified WhatsApp and Facebook group invite URLs.
- Approve commission rate, qualifying event, recurring period, reversals and payment cycle in a signed partner agreement.
- Decide email verification/password reset provider and production hosting/database strategy.
- Complete POPIA/PAIA and South African legal review.


## Visual rebuild 2.4.0
The homepage has been reduced to the approved reference composition: brand header, full-bleed Cape Town hero, headline/stats/CTAs, prominent Cammy speech panel, South African flag silhouette, five image feature cards, and compact contact/social footer. Inner routes and backend features remain in place. The new Cape Town hero photograph is local at `client/public/assets/cape-town-hero.png`.

## v2.4.0 continuation state

- Extended the approved homepage visual identity across every route and landing page.
- Updated global navigation, dropdowns, login/register pills, action buttons, search controls, cards, forms, calculator, dashboard, admin tabs/panels, notices, footer and Cammy assistant styling.
- Updated PageHero so all inner-page landing sections include a consistent photographic hero and a Cammy guide card linking to FAQs.
- Responsive layouts added for inner-page Cammy card, navigation, panels and footer.
- JSX syntax validation and Node server syntax checks passed. A full Vite production build remains unverified because dependencies are not installed in this environment.


## Latest update — v2.6.0
- Official Cammy mascot: `client/public/assets/cammy-rainbow-purple.webp`
- Homepage hero video: `client/public/assets/bizboost-focus-hero.mp4` (portrait 9:16, autoplay, muted by default, loop, user-controlled audio toggle)
- Hero poster: `client/public/assets/bizboost-focus-hero-poster.jpg`
- Footer includes BizBoost Focus official social URLs and WhatsApp +27 69 471 4574. Threads and WhatsApp Community remain marked as pending until invitation URLs are provided.
- Do not replace the supplied mascot or remove the hero video when continuing development. Preserve the rest of the v2.5.0 visual theme and application behavior.


## Latest update — v2.6.1
Footer contrast has been corrected. Footer surfaces are light translucent glass, all contact and social text is dark, and platform icon badges use their respective brand colours. Existing links and other site styling remain unchanged.


## Latest update — v2.7.0 (AI Marketing Engine)
- Built on v2.6.1 "Latest Preferred". Nothing on the public site, styling or existing admin tabs was changed. Only additions.
- Admin tabs added: `ai team`, `campaigns`, `calendar` (`client/src/marketing.jsx`, styles appended at the end of `styles.css`).
- API: `server/marketing.js` (routes under `/api/admin/ai/*`, `/api/admin/marketing`, `/api/admin/campaigns`, `/api/admin/content`, all admin-only) and `server/ai.js` (Claude agents, streaming, Autopilot JSON plan).
- DB: tables `campaigns`, `content_items` created with `CREATE TABLE IF NOT EXISTS`.
- Env: `ANTHROPIC_API_KEY` (required for AI), `CLAUDE_MODEL` (optional). Never commit `.env`.
- `server/index.js` JSON body limit raised to 1mb for chat history.


## Latest update — v2.7.1 (CSRF protection)
- README production item 4 done: double-submit CSRF token (`server/csrf.js`, mounted in `server/index.js` before the router). Client sends `X-CSRF-Token` from the `bb_csrf` cookie via `api()` / `csrfHeader()` in `client/src/api.js`.
- Any new client call that changes data must go through `api()` or add `csrfHeader()`.
- No styling, routes or existing behaviour changed.


## Latest update — v2.7.2 (production hardening, no visual or behaviour change)
- `server/app.js` now builds the Express app (`createApp`); `server/index.js` validates config, listens and shuts down gracefully (SIGTERM/SIGINT).
- Production start is refused for: weak/placeholder `JWT_SECRET`, localhost `APP_ORIGIN`, and a weak/default `ADMIN_PASSWORD` when the first admin has to be created (`server/config.js`). Development is unchanged.
- New: `/api/ready` (DB check), JSON request logs with request id (`server/logger.js`), audit trail table `audit_log` for admin actions and sign-in outcomes (`server/audit.js`, 400-day retention), per-account sign-in lockout (5 failures = 15 min, `server/loginThrottle.js`), `Permissions-Policy` header, `TRUST_PROXY`, `DATA_DIR`, `SEED_DEMO_DATA=false` option.
- `npm test` runs `tests/api.test.mjs` (auth, CSRF, owner isolation, admin-only, filtering, approval, moderation, CSV, marketing CRUD, audit, lockout). `npm run backup` makes an integrity-checked SQLite backup.
- Known open items for launch: email verification / password reset provider, admin MFA, admin role-management UI, CSP enforcement, POPIA/PAIA legal review, hosting choice.


## Latest update — v2.7.3 (deployment package, no app code change)
- Hosting decision 2026-12-12: bizboost-sa.online is on IONOS Deploy Now / web hosting (static and PHP only), so the Express + SQLite app runs on Render with a persistent disk; IONOS keeps the domain/DNS. See `DEPLOYMENT.md`, `render.yaml`, `Dockerfile`. Alternative: VPS with `docker-compose.yml` + Caddy.
- CI (`.github/workflows/ci.yml`): check, tests, build, npm audit (critical), Docker build. Dependabot weekly.
- Do not upgrade `zod` to 4 without re-testing every `.partial()` PATCH route: zod 4 applies defaults inside `.partial()` and would overwrite existing fields. The zod 3 advisory is accepted (1 MB body cap).
- The Docker image was not built in the authoring environment (no Docker daemon); the same install/start steps were run by hand. CI builds it on the first PR.


## Latest update — v2.7.3 repair (dependency majors reverted)
- Dependabot PRs #6-#11 were merged together on 2026-12-12 and broke the install on main (`vite@8` needs a newer `@vitejs/plugin-react`; `react-dom@19` does not match `react@18`; Render's Docker build failed with ERESOLVE). `package.json` and `package-lock.json` are restored to the verified v2.7.3 versions (dotenv 16, express-rate-limit 7, concurrently 9, vite 6, react-dom 18). The GitHub Actions bumps (checkout 7, setup-node 7) are kept.
- `.github/dependabot.yml` now ignores semver-major npm updates. Do majors as planned jobs: react + react-dom + react-router together, vite + plugin-react together, express-rate-limit 8 and dotenv 18 each with the tests, never zod 4 (see above).
- Rule: merge Dependabot PRs one at a time and only when CI is green.
