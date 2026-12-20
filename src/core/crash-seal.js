/**
 * @fileoverview Bounded On-Device Crash Seal Runtime (`sp.v10.crash_seal.v1`).
 * Captures scrubbed error coordinates locally (max 15 entries, 0 network calls)
 * for offline symbolication against private release source maps.
 */
import { APP_BUILD } from '../engines/build.js';

export const LS_CRASH_SEAL = 'sp.v10.crash_seal.v1';
const MAX_SEALS = 15;
let installed = false;

export function scrubMsg(raw) {
  return String(raw || 'Error')
    .replace(/https?:\/\/[^\s?)]+\?[^\s)]+/g, (urlStr) => `${urlStr.split('?')[0]}?...`)
    .replace(/\/(?:Users|home)\/[^/\s:)?]+/g, '/~')
    .replace(/(\.[a-z0-9]{1,6})\?[^\s)]+/gi, '$1?...')
    .slice(0, 160);
}

export function parseErrLoc(err, evt) {
  let file = '';
  let line = 0;
  let col = 0;
  if (evt && evt.filename) {
    file = String(evt.filename).split(/[/?#]/).filter(Boolean).pop() || '';
    line = Number(evt.lineno) || 0;
    col = Number(evt.colno) || 0;
  }
  if ((!file || !line) && err && err.stack) {
    const m = String(err.stack).match(/([A-Za-z0-9_.-]+\.(?:js|mjs|html)):(\d+):(\d+)/);
    if (m) {
      file = m[1];
      line = Number(m[2]) || 0;
      col = Number(m[3]) || 0;
    }
  }
  return { file, line, col };
}

function loadSealsSafe() {
  try {
    const raw = globalThis.localStorage?.getItem?.(LS_CRASH_SEAL);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((x) => x && typeof x === 'object') : [];
  } catch (_) {
    return [];
  }
}

function saveSealsSafe(list) {
  try {
    const trimmed = list.slice(-MAX_SEALS);
    if (!trimmed.length) globalThis.localStorage?.removeItem?.(LS_CRASH_SEAL);
    else globalThis.localStorage?.setItem?.(LS_CRASH_SEAL, JSON.stringify(trimmed));
  } catch (_) {}
}

export function recordCrashSeal(err, extra = {}) {
  const loc = parseErrLoc(err, extra.evt);
  const rawHash = String(globalThis.location?.hash || '#home').split('?')[0];
  const entry = {
    build: APP_BUILD,
    ts: new Date().toISOString(),
    route: String(extra.route || rawHash || '#home'),
    file: loc.file,
    line: loc.line,
    col: loc.col,
    type: String(extra.type || (err && err.name) || 'error'),
    msg: scrubMsg(err?.message || extra.message || String(err || 'Unknown error'))
  };
  const next = loadSealsSafe();
  next.push(entry);
  saveSealsSafe(next);
  return entry;
}

export function getCrashSeals() {
  return loadSealsSafe();
}

export function formatDiagnosticSeal() {
  return JSON.stringify({
    app: 'Bridgewater',
    build: APP_BUILD,
    entries: loadSealsSafe().slice(-5)
  }, null, 2);
}

export function clearCrashSeals() {
  try { globalThis.localStorage?.removeItem?.(LS_CRASH_SEAL); } catch (_) {}
}

export function initCrashSeal() {
  if (installed || typeof globalThis.addEventListener !== 'function') return;
  installed = true;
  globalThis.addEventListener('error', (evt) => {
    recordCrashSeal(evt?.error || null, { evt, type: 'error', message: evt?.message });
  });
  globalThis.addEventListener('unhandledrejection', (evt) => {
    recordCrashSeal(evt?.reason || null, { type: 'rejection', message: evt?.reason?.message || evt?.reason });
  });
}

globalThis.__LANDSCAPE_CLEAR_SEALS__ = clearCrashSeals;
