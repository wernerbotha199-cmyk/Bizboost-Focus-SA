# BizBoost SA — Deployment and Operations

## Where it runs (decision 2026-12-12)
bizboost-sa.online is on **IONOS Deploy Now / web hosting**, which hosts static sites and PHP only. It cannot run this Node.js + SQLite app. So:

- **App (site + API together)**: one Docker web service on **Render** with a persistent disk (`render.yaml`). Same origin for the site and `/api`, so nothing in the frontend changes.
- **Domain and DNS**: stay at IONOS. You only change DNS records to point `bizboost-sa.online` at Render.
- Alternative: any Linux VPS (including an IONOS VPS) with `docker compose` and Caddy for automatic https (`docker-compose.yml`, `deploy/Caddyfile`).

## One-time setup on Render
1. Render → New → Blueprint → connect `wernerbotha199-cmyk/Bizboost-Focus-SA` → it reads `render.yaml`.
2. Fill the secret values when asked: `ADMIN_EMAIL`, `ADMIN_PASSWORD` (unique, 12+ characters; used once to create the first administrator), `ANTHROPIC_API_KEY` (for the AI team). `JWT_SECRET` is generated for you.
3. Deploy. The service refuses to start if a secret is weak or `APP_ORIGIN` is wrong, and says why in the logs.
4. Check `https://<service>.onrender.com/api/ready` returns `{"ok":true,"db":"up"}`.
5. Render → Settings → Custom Domains → add `bizboost-sa.online` and `www.bizboost-sa.online`. Render shows the exact DNS records to create.
6. In IONOS → Domains → DNS, create those records (and remove any old A/AAAA/CNAME records for the same names that point at IONOS hosting). Wait for DNS, Render issues https automatically.
7. Smoke tests (do not announce until these pass): home page, register, sign in/out, contact form, Growth Partner application, admin sign in, moderation, CSV export, admin tabs ai team / campaigns / calendar.

Render needs a paid instance for a persistent disk (check current pricing). Do not run it without the disk: the database would be lost on every deploy.

## Before real users arrive (your decisions)
- Set `SEED_DEMO_DATA=false` on a fresh database, or delete the demo communities/businesses in the admin cockpit, and add real verified listings and invite links.
- Sign in and change nothing about the admin password until you have stored it in a password manager.
- Email verification and password reset need an email provider (not built yet).
- Legal review (POPIA/PAIA, terms, partner agreement) before collecting real data.

## Everyday operations
| Task | How |
|---|---|
| Deploy an update | Merge a PR to `main`, then Render → Manual Deploy. CI must be green first. Render keeps the previous deploy so you can roll back from the dashboard. |
| Backup | `npm run backup` in the Render Shell writes an integrity-checked copy to `/app/backups` (inside the container). Also enable Render disk snapshots and download a backup copy off the server regularly. VPS: `docker compose exec app npm run backup` (folder `./backups` on the host). |
| Restore | Stop the service, replace `/data/bizboost.sqlite` with a backup file, delete `/data/bizboost.sqlite-wal` and `-shm`, start the service. |
| Rotate `JWT_SECRET` | Change the variable and redeploy. Everyone is signed out. |
| Reset admin password | Sign in as admin is the only way today; if locked out, set a new `ADMIN_EMAIL` plus `ADMIN_PASSWORD` and redeploy to create a second administrator. |
| Watch health | Point an uptime monitor at `/api/ready`. |
| Trace an error | Logs are JSON lines with a request id. The id is returned in the `x-request-id` header. |
| Who did what | `audit_log` table (admin actions, sign-ins). Query via a backup copy with any SQLite viewer. |
| Account lockout | 5 failed sign-ins lock that email for 15 minutes (clears on restart). |

## Known gaps (not production-ready until decided)
Email verification and password reset, admin MFA, admin role/user management screen, enforced Content-Security-Policy, off-site automated backups, load and penetration testing, legal review.
