/**
 * @fileoverview Runtime environment bindings to ES core engines
 * (Store, SYNC, U, CALC, SCICALC, SHSIDGPA, FolioHost, TimetableImport)
 * with optional global overrides preserved for headless test mocks.
 */
import { Store } from '../engines/store.js';
import { SYNC } from '../engines/sync.js';
import { U } from '../engines/util.js';

export function getStore() {
  return globalThis.Store || Store;
}

export function getSync() {
  return globalThis.SYNC || SYNC;
}

export function getU() {
  return globalThis.U || U;
}

export function getCalc() {
  return globalThis.CALC || null;
}

export function getSciCalc() {
  return globalThis.SCICALC;
}

export function getShsidGpa() {
  return globalThis.SHSIDGPA;
}

export function getFolioHost() {
  return globalThis.FolioHost || null;
}

export function getTimetableImport() {
  return globalThis.TimetableImport || null;
}

/**
 * Safe access to `localStorage` across browser/SSR/restricted test environments.
 * @returns {Storage | null}
 */
export function safeStorage() {
  try {
    return globalThis.localStorage || null;
  } catch (_) {
    return null;
  }
}

/**
 * Append active relay query params (if configured by sync transport).
 * @param {string} relOrAbs
 * @returns {string}
 */
export function withRelayUrl(relOrAbs) {
  let href = String(relOrAbs || '');
  const sync = getSync();
  if (sync && typeof sync.withRelayQuery === 'function') {
    href = sync.withRelayQuery(href);
  }
  return href;
}
