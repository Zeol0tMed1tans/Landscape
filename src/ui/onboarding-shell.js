/**
 * @fileoverview Lightweight Core Onboarding Gate (`onboarding-shell.js`).
 * Keeps first-run Starter Quest + Step -1 Identity + Step 0 Language Gateways
 * lazily inside dist/study.js so core.js stays strictly below 120KB gz.
 */
import { ensureStudyLoaded } from '../core/loader.js';
import { getChunk } from '../core/chunks.js';
import { getStore } from '../core/env.js';

const LS_ONBOARDED = 'sp.v10.onboarded';

function needsOnboardingFast(storeOverride) {
  const store = storeOverride || getStore();
  try {
    if (localStorage.getItem(LS_ONBOARDED) === '1') return false;
  } catch (_) {}
  if (store?.settings?.()?.v10Onboarded === true) return false;

  const cols = ['timetable', 'homework', 'todos', 'notes', 'folio_note'];
  let total = 0;
  for (const col of cols) {
    const items = store?.all?.(col) || [];
    total += items.filter((x) => x && !x._del).length;
  }
  if (total > 0) {
    try { localStorage.setItem(LS_ONBOARDED, '1'); } catch (_) {}
    try { store?.setSettings?.({ v10Onboarded: true }); } catch (_) {}
    return false;
  }
  return true;
}

/**
 * Check synchronously if onboarding is needed; only lazy-load dist/study.js when true.
 * Returns `false` synchronously for returning users, or a Promise resolving after mount for fresh workspaces.
 * @param {any} [opts]
 */
export function maybeLaunchOnboardingLazy(opts = {}) {
  if (!needsOnboardingFast(opts.store)) return false;
  return ensureStudyLoaded().then((ok) => {
    if (ok) return getChunk('study')?.maybeOnboard?.(opts);
    return false;
  });
}

/**
 * Manually replay onboarding from Settings (lazy-loads dist/study.js if needed).
 * @param {any} [opts]
 */
export function startOnboardingLazy(opts = {}) {
  return ensureStudyLoaded().then((ok) => {
    if (ok) return getChunk('study')?.startOnboard?.(opts);
    return false;
  });
}
