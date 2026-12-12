# BizBoost SA™ — Independent Platform Build

An independently implemented React/Vite + Express + SQLite application based on the publicly observable BizBoost SA™ website and the documented feature set in the connected Base44 editor. It is designed to run locally on Windows and to be extended into an independently hosted service.

> **Accuracy note:** This is a clean-room functional recreation, not a byte-for-byte export of the Base44 project. The public site and editor context expose the product structure and many behaviours, but do not expose Base44's private database, authentication internals, source assets in downloadable form, secrets or backend implementation. The application therefore implements equivalent local services. Existing account records, unpublished business data, admin users, private integrations and private community invitation URLs are not imported.

## Brand and visual assets (v2.4.0)

This build now bundles a local BizBoost SA wordmark SVG, Cammy Chameleon spokesperson image, a South African coastal hero background, and supporting business/community photography. The assets are stored in `client/public/assets/` and load locally; the interface no longer depends on the original Base44 image URLs. The visual system now follows the approved generated homepage reference: bright photographic South African backdrops, a floating pill navigation bar, prominent green and blue action buttons, oversized hero typography, dimensional white feature cards, generous padding, deep layered shadows, and Cammy integrated into the hero and persistent guide across every route. Interior pages now share the same high-visibility photographic banner treatment and raised card/form styling. The navigation includes Home, Communities, Businesses, Growth Partner, Calculator, Guide, More, Login and Register.

**Brand-asset provenance:** the original logo and Cammy image files were not supplied as local uploads in the source package, and the original Base44 asset host could not be retrieved during this build. The included logo is a clean, locally generated vector interpretation of the BizBoost SA branding; Cammy and supporting photography are generated visual assets. Replace these with the exact original files if strict brand-asset fidelity is required.

## Included

- v2.4.0 visual redesign across the full site, based on the approved BizBoost SA™ homepage reference image.

- Responsive BizBoost SA-style site shell, navigation, footer, province selector and Cammy guide.
- Nine South African provinces and 52 city/area options.
- 27 seeded community records, with filters for province, city, industry, platform and text search.
- Community details, review submission, one review per signed-in user and administrator moderation.
- Business directory with search and filters, business profiles, owner registration and submission workflow.
- Owner dashboard showing submitted listings and reviews.
- Growth Partner application form, illustrative commission calculator, admin status management and CSV export.
- Contact form stored in the local database.
- Admin cockpit for overview, listing approval/rejection, community management, partner applications, reviews and contact messages.
- Password hashing, signed HTTP-only session cookie, role checks, request rate limiting, validation and security headers.
- Consent-gated Google Analytics hook (only enabled when a measurement ID is configured and the visitor accepts analytics).
- Optional Growth Partner webhook to a Google Sheets automation endpoint (Make, Zapier, Apps Script or similar).

## Requirements

- Windows 10/11
- Node.js 20 LTS or newer (Node 22 LTS recommended)
- npm (included with Node.js)
- Internet access for the first `npm install` and optional Google Fonts

## Run locally (Windows CMD)

1. Extract this ZIP to a simple folder, for example `C:\Work\BizBoostSA`.
2. Open **Command Prompt (CMD)** and enter:

```cmd
cd /d C:\Work\BizBoostSA
copy .env.example .env
notepad .env
```

3. In `.env`, set a long random `JWT_SECRET` and a private `ADMIN_PASSWORD` before the first run. Example:

```env
PORT=4179
NODE_ENV=development
JWT_SECRET=replace-this-with-a-random-secret-of-at-least-32-characters
ADMIN_EMAIL=admin@bizboostsa.local
ADMIN_PASSWORD=Use-A-Unique-Long-Password-Here
APP_ORIGIN=http://localhost:5173
VITE_GA_MEASUREMENT_ID=
PARTNER_WEBHOOK_URL=
```

4. Install dependencies:

```cmd
npm install
```

5. Start the API and Vite development server:

```cmd
npm run dev
```

6. Open the site:

- Website: http://localhost:5173
- API health check: http://localhost:4179/api/health

Keep the CMD window open while demonstrating. Press `CTRL+C` to stop both servers.

## Demo administrator account

The first server start creates the administrator from `.env` if that email does not already exist.

- Email: the value of `ADMIN_EMAIL` (default `admin@bizboostsa.local`)
- Password: the value of `ADMIN_PASSWORD` (default in `.env.example` is a setup placeholder; change it before the first run)

**Important:** change the admin password in `.env` before first start. The initial admin is only seeded when the database is empty of that email. If you need to reset a disposable local demo database, stop the server and delete `server\data\bizboost.sqlite` plus its `-shm` and `-wal` sidecar files, then restart. This deletes all local accounts and submitted data and re-seeds the demo records.

## Production build and local production preview

Build the React application:

```cmd
npm run build
```

Then set production environment variables in `.env` (`NODE_ENV=production`, a secure `JWT_SECRET`, `APP_ORIGIN` set to your deployed origin, and a strong `ADMIN_PASSWORD`) and start:

```cmd
set NODE_ENV=production
npm start
```

Open http://localhost:4179. Express serves the built `dist` application and the API from the same origin. For an actual internet deployment, use HTTPS, a persistent disk for SQLite, managed backups, monitoring, and a platform that supports the required Node runtime and native `better-sqlite3` module.

## Optional integrations

### Google Analytics 4

Set `VITE_GA_MEASUREMENT_ID=G-XXXXXXXXXX` in the environment used for the Vite build. The app only loads GA after the visitor selects **Accept analytics**. Rebuild after changing Vite environment variables.

### Google Sheets / automation webhook

Set `PARTNER_WEBHOOK_URL` on the API server to a secured Make/Zapier/Apps Script webhook. Every Growth Partner application is first saved in SQLite; the webhook is then notified best-effort. Admin users can also export applications to CSV from the Admin → Partners panel. Do not expose webhook secrets in frontend code.

## Demo data and external invitations

- The database seeds 27 community records and 8 clearly labelled demo business listings.
- The current public site text reports 27+ communities and 52+ cities. The seeded community names and city mapping are a locally reconstructed demo dataset, not an export of the private Base44 records.
- The six featured community descriptions are based on the visible live page. Other community records are illustrative directory entries.
- The live site currently exposes incomplete/placeholder social invite links for some featured entries. This build leaves WhatsApp/Facebook invitations disabled until a real, verified URL is saved in Admin → Communities. Do not publish invented invitation URLs.
- All logo, Cammy and photography assets used by this build are bundled locally under `client/public/assets/`; no runtime dependency on Base44 image URLs is required. The Cape Town hero photograph is a locally generated asset. The original Base44 private data and private invitation URLs are not imported.

## Business rules and safeguards

- New business listings are `pending` until an administrator publishes them.
- Reviews are `pending` until an administrator publishes them. A user can submit one review per community; a subsequent submission updates their review and sends it back to moderation.
- Partner commission calculation is explicitly illustrative. The visible Base44 editor conversation referenced a 25% recurring scenario; this build uses 25% as a changeable calculator default, not as a legally binding or guaranteed commission promise. Approve and document the real commission terms before launch.
- Seeded business records are demo-only and should be removed or replaced before production launch.
- Privacy and Terms pages are starter text, not legal advice. Have South African counsel review POPIA notices, PAIA requirements, terms, moderation rules, partner terms, and data retention before launch.

## Important production work still required

This is a functional independent application foundation, not a claim that every production operation is complete. Before accepting public users/payments, complete at minimum:

1. Replace demo listings and verify every province/city/community record and group invitation.
2. Confirm business listing plans, partner commission, eligibility and payment terms.
3. Add email verification, password reset, MFA for admins and account recovery.
4. Add CSRF protection and stronger session lifecycle controls for the final hosting topology.
5. Add an audited admin account bootstrap and account/role management UI.
6. Configure backups, restore drills, monitoring, alerting, log retention and security testing.
7. Complete POPIA/PAIA/legal review and cookie/analytics consent review.
8. Add a production email/SMS provider and operational support workflow.
9. Conduct accessibility, mobile, load, penetration and cross-browser testing.
10. If payments are introduced, integrate a compliant payment provider and reconcile webhook events server-side.

## Project structure

```text
BizBoostSA_Independent/
├── client/
│   ├── public/assets/       # favicon and local assets
│   ├── src/                 # React pages, UI, API client and brand config
│   └── index.html
├── server/
│   ├── data/                # SQLite database created on first run
│   ├── db.js                # schema and initial seed data
│   ├── routes.js             # API, auth, directory and admin operations
│   └── index.js              # Express server and production static hosting
├── .env.example
├── package.json
└── vite.config.js
```


## v2.4.0 — Approved visual reference implementation
The homepage follows the approved BizBoost SA™ / Cammy Chameleon visual: coastal photographic hero, bold brand headline, Cammy spokesperson and speech bubble, dimensional buttons, raised feature cards, high-contrast navigation and responsive layouts. Local generated brand assets are bundled in `client/public/assets`. Existing inner-page routes and workflows remain available with the shared header, footer and Cammy assistant.

## Version 2.4.0 — Site-wide visual system

The approved v2.3 homepage visual direction has now been extended across the inner-page landing headers, directory and community cards, forms, authentication screens, calculators, dashboards, administration panels, navigation dropdowns, buttons, and footer. Inner-page hero sections use the same photographic treatment and now include a Cammy Chameleon guide panel. The persistent Cammy assistant remains available on every route. Responsive rules preserve the pill-navigation and dimensional-card design on smaller screens.

This is a styling and presentation update; it does not import private Base44 data or change the platform's underlying account and moderation model.


## Version 2.5.0 — Full-visibility photography and glass surfaces

- Scenic background photography is shown at full opacity across the site.
- Hero and interior-page overlays are reduced to subtle shading (generally 2–18% opacity).
- Navigation, cards, panels, banners and footer surfaces use approximately 20% opaque white/navy glass fills (about 80% transparent), with light blur and dimensional borders/shadows.
- Card photographs remain at 100% opacity with no dimming filter.
- Text remains fully opaque with contrast support; form inputs remain near-opaque for usable data entry; primary action buttons retain vivid brand colours.
- A reduced-transparency accessibility preference is respected.

The transparency setting affects surface fills, not text or photographic assets.


## Version 2.6.0 — Correct Cammy mascot, hero video and BizBoost Focus links

This update preserves the existing platform and visual theme while adding the supplied brand media and official social destinations:

- Replaced the previous mascot references throughout the site with the supplied `cammy-rainbow-purple.webp` artwork.
- Added the supplied BizBoost Focus promotional video as the homepage hero media. It starts automatically muted, loops, and includes an explicit mute/unmute control. The supplied portrait video is kept in its native 9:16 presentation so its text and visuals are not cropped.
- Added a local poster image so the hero has a visual fallback while the video loads.
- Added BizBoost Focus official Facebook, Instagram, WhatsApp Channel, The Weekly Boost (Substack), LinkedIn and WhatsApp contact links to the footer.
- Threads and WhatsApp Community are shown as pending because their URLs were not supplied; no placeholder or invented links are used.

The existing BizBoost SA contact details, routes, account flows, directory, communities and administration functions are retained.


## v2.6.1 — Footer contrast correction

- Footer surfaces now use a light translucent glass treatment for reliable contrast over page backgrounds.
- BizBoost SA contact text, address and email are dark and readable; phone, mail and location markers use distinct colours.
- BizBoost Focus social links now include recognisable coloured icon badges for Facebook, Instagram, WhatsApp, Substack and LinkedIn.
- Pending Threads and WhatsApp Community links remain clearly marked as awaiting confirmed URLs.
- Social link labels and contact details remain dark for legibility.


## v2.7.0 — AI Marketing Engine (Admin only)

Public pages, design, assets, Cammy, hero video and all existing functions are unchanged. Three new tabs were added to the Admin cockpit:

- **ai team**: six AI agents (Strategist, Copywriter, Social & WhatsApp, SEO, Email/CRM, Analyst). The Strategist and Analyst see live platform counts.
- **campaigns**: create and manage campaigns. **Campaign Autopilot** turns a short brief into a strategy, KPIs and two weeks of posts.
- **calendar**: monthly content calendar with ✨ AI write on each post.

New files: `server/ai.js`, `server/marketing.js`, `client/src/marketing.jsx`. New SQLite tables `campaigns` and `content_items` are created automatically on start; no existing data is touched.

Setup: add `ANTHROPIC_API_KEY=` to the server `.env` and restart (`CLAUDE_MODEL` is optional, default `claude-opus-5-5`). Then run `npm install` (adds `@anthropic-ai/sdk`).


## v2.7.1 — CSRF protection

Production work item 4 (CSRF protection). No visual or behaviour change for visitors, owners or admins.

- `server/csrf.js` (double-submit cookie): every API response sets a random `bb_csrf` cookie. Every POST, PUT, PATCH and DELETE to `/api` must send the same value in the `X-CSRF-Token` header, otherwise it is refused with 403.
- `client/src/api.js` adds the header automatically, so every existing form and admin action works as before. The AI chat stream in `client/src/marketing.jsx` uses the same helper.
- Requests that sign in with an `Authorization: Bearer` header and no session cookie are not affected.


## v2.7.2 — Production hardening

No visual or behaviour change for visitors, owners or admins. Operations additions:

| Area | What |
|---|---|
| Start-up safety | In `NODE_ENV=production` the server refuses to start with a weak or example `JWT_SECRET`, a localhost `APP_ORIGIN`, or (when creating the first admin) a weak or example `ADMIN_PASSWORD`. |
| Health | `GET /api/health` (process) and `GET /api/ready` (database) for load balancers and uptime monitors. |
| Logs | One JSON line per request (id, method, path, status, ms, user id). No query strings, bodies, cookies or IPs. Send the request id to support to trace an error. |
| Audit trail | Table `audit_log`: every state-changing admin call and every sign-in, sign-up, sign-out and failed sign-in (who, what, when, status; never bodies or passwords). Pruned after `AUDIT_RETENTION_DAYS`. |
| Brute force | Per-IP limit plus per-account lock: 5 failed sign-ins lock that email for 15 minutes. |
| Data | `DATA_DIR` for the SQLite folder, `SEED_DEMO_DATA=false` to start without demo records, `npm run backup` for integrity-checked backups (`BACKUP_DIR`, `BACKUP_KEEP`). Restore: stop the app, copy a backup over `bizboost.sqlite`, delete the `-wal` and `-shm` files, start the app. |
| Proxy | `TRUST_PROXY=1` when behind nginx, Caddy, Render, Fly or similar. |
| Shutdown | SIGTERM/SIGINT finish in-flight requests, checkpoint the WAL and close the database. |
| Tests | `npm test` (11 integration tests, temp database, no network). |
