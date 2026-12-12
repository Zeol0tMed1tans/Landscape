# S-Planner V10.1.10-NEO (Noema Core — Liquid Glass Edition)

**Build:** `2026-12-11.240-neo`  
**Service Worker:** `sp-v10110-neo-20261211240`

The **Noema Architecture** Liquid Glass flagship release of S-Planner: fuses Apple-grade Physical Liquid Glass (`src/core/liquid-optics.js`, `src/styles/06-liquid-glass.css` — G2 squircle SDF, 3D Snell Law refraction, Cauchy dispersion, Schlick Fresnel rims, damped-spring cursor caustics) with unified ES engine modules (`src/engines/*`), static contract checking (`scripts/typecheck.mjs`), token-aware JS minification + VLQ Source Maps v3, keyed DOM reconciliation (`patchKeyedList`), and automated real headless Chrome CDP E2E verification (`scripts/e2e-chrome.mjs`).

## Directory Layout

```text
.
├── README.md                 Overview, routes, and standalone deployment guide
├── package.json              Zero-dependency Node >=18 manifest (`npm start`)
├── server.js                 Static host, CSP/security headers, and SSE sync relay
├── start.sh                  PORT/HOST wrapper launching `node server.js`
├── src/                      Modular V10 ES source modules & CSS @layer stylesheets
├── scripts/
│   ├── build-v10.mjs         Zero-dependency CSS @layer + JS bundle compiler
│   └── verify-v10.mjs        Unit tests, DOM/CSS hygiene, and bundle budget gates
└── app/
    ├── index.html            V10 application shell
    ├── sw.js                 Offline-first Service Worker (`sp-v1010-20261211210`)
    ├── manifest.webmanifest  PWA manifest
    ├── version.json          Live build metadata (`/api/version`)
    ├── dist/                 Compiled `v10.css`, `core.js`, and lazy `study.js`
    ├── fonts/                Self-hosted Atkinson Hyperlegible Next & Mono (.woff2)
    ├── folio/                On-demand 3D Galaxy Notes assets
    ├── icons/                App & PWA icons
    └── js/                   Core offline engines & lazy OCR/timetable vendor assets
```

## Quick Start (Local)

Requires Node.js 18 or newer (`npm install` is **not** needed):

```sh
node server.js
# or: npm start
```

Environment variables:
- `PORT` (default `3000`)
- `HOST` (default `0.0.0.0`)
- `DATA_DIR` (default `.data/`) — stores paired room logs, uploaded files, and daily snapshots

Build & verify after editing `src/`:

```sh
npm run build && npm run verify
```

## Deploying Outside WorkBuddy

Because device sync uses long-lived Server-Sent Events (`/api/sync/stream`) and writes room state to disk (`DATA_DIR`), run `node server.js` on any persistent Node host or Linux VPS (not static-only hosts like GitHub Pages):

1. **Cloud PaaS (Railway / Render / Fly.io):**
   - Start command: `node server.js`
   - Mount a persistent volume at `/data` and set `DATA_DIR=/data`.
   - `PORT` is injected automatically; HTTPS enables PWA installation & offline Service Worker caching.
2. **Linux VPS + Reverse Proxy (Caddy or Nginx):**
   - Run `PORT=3000 HOST=127.0.0.1 DATA_DIR=/var/lib/s-planner node server.js` under `systemd` or `pm2`.
   - With **Caddy**: `reverse_proxy 127.0.0.1:3000` (automatic HTTPS).
   - With **Nginx**: set `proxy_buffering off;` and `proxy_read_timeout 3600s;` on `/api/sync/stream` so SSE sync updates stream immediately.

## HTTP Routes

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/` , `/index.html` | Serve the V10 shell (`app/index.html`) |
| `GET` | `/api/version` | Deployed build metadata |
| `GET` | `/api/health` , `/api/sync/health` | Service & sync relay health check |
| `POST` | `/api/sync/handshake` | Join or initialize a paired sync room |
| `POST` | `/api/sync/push` | Push validated record changes & tombstones |
| `GET` | `/api/sync/pull` | Pull changes since cursor |
| `GET` | `/api/sync/stream` | SSE live sync stream |
| `POST` | `/api/sync/device` , `/api/sync/rekey` | Manage paired devices & pairing codes |
| `GET`/`POST` | `/api/files/{list,get,upload,delete}` | Room file attachments |
