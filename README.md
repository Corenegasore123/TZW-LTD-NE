# TZW LTD — Fire Extinguisher Management System

Microservices backend + React frontend for TZW LTD fire-safety operations.

## Architecture

```
React (:5173) ──▶ Nginx (:80) ──▶ API Gateway (:5000)
                                    ├── /api/auth
                                    ├── /api/users
                                    ├── /api/extinguishers
                                    ├── /api/inspections
                                    ├── /api/maintenance
                                    └── /api/reports
```

Each service owns its own PostgreSQL database except reporting (HTTP aggregation only).

## Quick start

```bash
cp .env.example .env
npm install
docker compose build
docker compose up -d
npm run migrate:all
npm run seed:all    # admin only: corenegasore@gmail.com / @Admin@TZW@1
```

Compose project name is **`tzw`** (see `name: tzw` in `docker-compose.yml`). Container names are `tzw_*`; networks/volumes use the `tzw_` prefix.

**PostgreSQL (all five databases):** user `postgres`, password `12345678` (see `.env` / `docker-compose.yml`).

| DB | Host port (from your PC) |
|----|--------------------------|
| auth_db | **5437** (not 5432 — avoids clash with other local Postgres) |
| user_db | 5433 |
| extinguisher_db | 5434 |
| inspection_db | 5435 |
| notification_db | 5436 |

Run `npm run migrate:all` and `npm run seed:all` **after** `docker compose up -d` and Postgres is healthy. `.env` must use `localhost` and these ports for host-side migrations.

If you see **container name already in use** for `tzw_*`, plain `docker compose down` may not remove old containers. Use the clean script, then start:

```bash
npm run docker:clean
npm run docker:up
# wait ~30s for Postgres healthy
npm run migrate:all
npm run seed:all
```

Git Bash alternative: `bash scripts/docker-clean.sh` then `docker compose up -d --build`.

Fresh databases (wipes all TZW data volumes):

```bash
npm run docker:clean -- -v
npm run docker:up
npm run migrate:all
npm run seed:all
```

**Smoke test URLs:** http://localhost (recommended — nginx + API), http://localhost:5000/health (gateway), http://localhost:3000 (frontend + API after rebuild).

**Login API path:** browser calls `POST /api/auth/login` → gateway → auth-service `POST /auth/login`. If you see **404** on `/api/auth/*`, rebuild the gateway: `npm run docker:rebuild` (fixes proxy path rewriting).

**Verify routes after deploy:** `powershell -File scripts/test-api-routes.ps1` — expect **401** on login/refresh without credentials (not 404).

Frontend dev (proxies `/api` to gateway on port 5000):

```bash
cd frontend
npm install
npm run dev
```

## Seeding

`npm run seed:all` runs seeders on **auth-service** and **user-service** only. Nothing else is pre-loaded.

| Service | Table | What is created |
|---------|--------|-----------------|
| auth-service | `auth_users` | One **ADMIN** login: `corenegasore@gmail.com` / `@Admin@TZW@1`, name Admin TZW, verified and active |
| user-service | `user_profiles` | Matching profile row (same UUID) for `/users/me` after login |

**Not seeded:** extinguishers, inspections, maintenance records, notifications, OTP rows, refresh tokens, or any other users.

If an admin row already exists from an older seed, the script skips insert — update the password in the DB or run `seed:undo` then `seed:all` to apply the new credentials.

## Default admin login

Use the credentials above after `npm run seed:all` or Docker first boot with migrations + seeds.

## Login errors in the browser (401 / 502)

| Status | Route | Meaning |
|--------|--------|---------|
| **401** | `POST /api/auth/refresh-token` | Harmless on `/login` and other public auth pages — the app no longer calls refresh there. If you still see it elsewhere, you have no valid session cookie yet. |
| **401** | `POST /api/auth/login` | Wrong email/password, inactive user, or email validation failed (lowercase only, must include `@`). |
| **502** | `POST /api/auth/login` | Should not occur in development: login still succeeds when SMTP fails and returns `devOtpCode` on the verify screen. In production, fix SMTP. |

**Gmail in Docker:** use port **587** with `SMTP_SECURE=false` (STARTTLS). Set `SMTP_FROM` to the same address as `SMTP_USER` (e.g. `TZW LTD <you@gmail.com>`). Port 465 uses `SMTP_SECURE=true`.

If logs show `self-signed certificate in certificate chain`, set `SMTP_TLS_REJECT_UNAUTHORIZED=false` in `.env` for local/Docker only (already the default in development when unset).

**Dev fallback:** if email still fails, the verify screen shows the code in an amber banner, and auth-service logs it:

```bash
docker logs tzw_auth_service --tail 20
```

Look for `LOGIN OTP (dev fallback` if you need the code from logs.

**Credentials:** `corenegasore@gmail.com` / `@Admin@TZW@1` (after `npm run seed:all`).

## Email format

Addresses must include `@`, use **lowercase letters only** (no capitals), and pass a standard `user@domain.tld` check. The API normalizes valid emails to lowercase; invalid casing is rejected with a validation error.

## Themes

Use the sun/moon control in the dashboard header. Light and dark modes swap CSS variables (`fems-*` tokens) and Tailwind `dark:` styles. Preference is stored as `tzw-theme` in `localStorage`.

## Staff roles & inspector portal

| Role | Dashboard | Create account |
|------|-----------|----------------|
| **ADMIN** | `/admin/dashboard` | Seed: `corenegasore@gmail.com` / `@Admin@TZW@1` |
| **INSPECTOR** | `/inspector/dashboard` | Admin → **Inspectors** → **Add inspector** (`POST /api/auth/admin/staff`) |
| **USER** | `/user/dashboard` | Public register |

After creating an inspector, they sign in with the same OTP flow as admin, then land on the inspector portal (extinguishers, inspections with tabs, maintenance, reports).

## Login (two-factor)

Sign-in is a two-step flow:

1. `POST /api/auth/login` with email + password — verifies the password and emails a 6-digit code (no tokens issued yet).
2. `POST /api/auth/verify-login-otp` with email + code — verifies the code and returns the access token (refresh token set as an httpOnly cookie).

Codes expire after **5 minutes** (countdown shown on the verify screens). The auth-service stores login codes alongside password-reset codes in `otp_codes`, distinguished by a `purpose` column.

## Reports (PDF & CSV)

The reporting service exposes `GET /api/reports/export?type={inventory|inspection|compliance|maintenance}&format={pdf|csv}` (staff roles only). The Reports page in the admin/inspector portal provides **Export PDF** and **Export CSV** buttons for each report type.

> If you pulled these changes into an existing database, re-run `npm run migrate:all` (or `docker compose down -v && docker compose up --build`) so the `otp_codes.purpose` column is added.
