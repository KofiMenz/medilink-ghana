# Backend Deployment Guide

## Runtime

- Node.js 20+ (uses `node:sqlite` — no native dependencies, `npm install`
  only needed for tooling, not for the server itself)
- The API is a single process: `node server/index.mjs`

## Environment

See `.env.example`. Minimum production set:

```bash
PORT=4000
HOST=0.0.0.0
MEDILINK_DB=/var/lib/medilink/medilink.db
MEDILINK_ADMIN_PHONE=<admin phone>
MEDILINK_ADMIN_PIN=<strong PIN>
# PAYSTACK_SECRET_KEY=...   (when payments go live)
```

## Process management

Any process manager works — examples:

```bash
# systemd unit sketch
[Service]
WorkingDirectory=/opt/medilink
EnvironmentFile=/opt/medilink/.env
ExecStart=/usr/bin/node server/index.mjs
Restart=always
```

## Database

SQLite with WAL mode. For production:

- Place `MEDILINK_DB` on a persistent, backed-up volume.
- Schedule backups: `sqlite3 medilink.db ".backup backup-$(date +%F).db"`
  or simply copy the `.db` file while the server runs (WAL-safe with
  `VACUUM INTO` preferred).
- The schema migrates in place on startup (columns are added when missing).

## HTTPS

Terminate TLS at a reverse proxy (nginx/Caddy/Traefik) — the app expects
`https://` for `EXPO_PUBLIC_API_URL` on real devices.

## Health check

`GET /health` returns `{ ok: true }` — use it for load-balancer checks.

## Admin console

`GET /admin` serves the admin web console. Sign in with the
`MEDILINK_ADMIN_*` account; all admin actions are written to `audit_log`.
