---
description: Vanir engineering rules and budgets.
---

# Vanir (`V11.0.0-vanir`)

This constitution governs every feature, bugfix, UI change, build, verification gate, and desktop/relay change in **Project Vanir**.

## 1. Non-Negotiable Engineering Invariants

1. **Store Schema v2 (Unfrozen, Versioned, 3-Way Compatible):**
   - `src/engines/store.js` uses `APP_ID = 'vanir'`, `SCHEMA = 2`, and storage key `vanir.v1` with **25 collections** (`formulas`, `holidays`, `hwFiles` included).
   - Controlled schema migrations are permitted with backward-compatible 3-way import accepting `vanir`, `landscape`, and `sams-planner` (schema `1` or `2`).
   - API contract: `store.on(fn)` (not `onChange`), `store.remove(col, id)` (not `del`).
2. **Adaptive Tiered Liquid Glass (Zero Pixel / Poetic Philosophy):**
   - Default visual language is **Vanir Adaptive Tiered Liquid Glass** (`full` / `lite` / `solid`), Light / Dark / OLED modes, and **plain EN/ZH student wording**.
   - Scoped `backdrop-filter: blur(...)` is allowed **strictly** under `:root[data-glass-tier="full"]` and `:root[data-glass-tier="lite"]` on non-animated chrome/hero/card surfaces, with crisp opaque `:root[data-glass-tier="solid"]` fallback for macOS 11 WKWebView, `prefers-reduced-transparency`, `prefers-reduced-motion`, and Flux Mode.
   - **Banned:** Landscape poetic lexicon (`Threshold`, `Decisions`, `Burdens`, `Hours`, `Memories`, `The Hollow`, `Atelier`, `Preserve`, `Leave As Is`, `Forget`), 16-bit Pixel Christmas styles, pixel fonts, NPC pets, pixel snow, and `e67`/dice easter eggs.
3. **Strict Bundle & CSS Budgets:**
   - `app/dist/v10.css` raw **must stay strictly `< 51,200` B** (target `< 48 KB`, `0 !important`).
   - `app/dist/core.js` Dev gzip **must stay `<= 96,500` B** locally (`< 98,511` B on Node 22 CI).
   - `app/dist/core.js` Release gzip **must stay `< 92,160` B** (`90 KB`).
   - `app/dist/compute-worker.js` Release gzip **must stay `< 49,152` B** (`48 KB`).
   - Place heavy features in lazy chunks (`src/study-entry.js`, `src/notes-desk/`, `src/nlp/`). Keep `src/features/timetable/layout-parser.js` 100% DOM-free.
4. **Forbidden Patterns & Cross-Platform Compatibility:**
   - **Zero** `.innerHTML`, `.outerHTML`, `document.write`, `eval(`, `new Function(` across `src/` (use `el()` / `clear()` from `src/ui/dom.js`).
   - **Zero** `!important` in any CSS (`src/styles/*`, `src/notes-desk/notes-desk.css`).
   - **Zero** ES2018 regex lookbehinds (`(?<=` or `(?<!`) anywhere in `src/` or `app/folio/` (macOS 11 WKWebView compatibility).
   - **Zero** Unicode emojis in UI chrome — use geometric SVG icons.
   - **Zero** `fetch()` or network calls inside `dist/nlp.js` (100% offline parser).
   - **Zero** `HTMLCollection.<arrayMethod>` hazards (`Array.from(el.children)` before array methods).
   - Normalize `.replace(/\r\n/g, '\n')` in static multi-line source checks; never shell out to POSIX-only CLI tools (`zip`, `grep`, `rm`) in cross-platform Node scripts.
5. **Dev-Only Telemetry & Privacy Isolation:**
   - `POST /api/telemetry/parser` and `src/core/parser-telemetry.js` are **dev/experimental only**, scrubbed of PII (emails, phones, tokens, 6+ digit IDs), kept strictly out of `src/nlp/*`, and dead-code eliminated in release builds (`IS_RELEASE_BUILD = true`). Release packaging asserts `0` occurrences of `/api/telemetry/parser` in `release-out/app/`.
   - Never modify generated files (`app/dist/`, `app/sw.js`, `app/version.json`, `release-out/`, `release-assets/`) by hand. Always build via `npm run build` / `npm run build:release`. Never `git push` unless explicitly requested.

## 2. Modularity, Serverization & Verification

- **Widget/Module Registry (`src/core/widget-registry.js`):** Every core module and tool registers a manifest providing toggleable/reorderable Sidebar navigation and optional Home dashboard widget cards.
- **Serverization Road:** Swappable `StorageAdapter`, `SyncTransport`, and `AuthProvider` contracts via `src/engines/server-adapters.js` (`globalThis.VANIR_ADAPTERS`), 4-layer durability (`src/engines/vault-durability.js`), and unpruned gzipped permanent server archives (`backups/permanent/*.gz` in `server.js`).
- **Verification Chain (Must Pass Before Finishing):**
  ```bash
  npm run build && npm run typecheck && npx tsc --noEmit && npm run fuzz && npm run verify && npm run build:release && npm run test:e2e && npm run test:e2e:release
  ```
- **5-Viewport E2E & Live Browser QA Matrix:** `1280x800`, `960x680`, `820x1180`, `390x844`, and `344x882` — zero horizontal overflow, zero console/page/HTTP errors.
