/**
 * @fileoverview Controlled Runtime Autophagy & Cooperative Flux Mode (`runtime-autophagy.js`).
 * Bundled inside `dist/study.js` (+0 B in `dist/core.js`).
 * - Tier 1 silent machine hygiene: 60s Hollow hibernation, 45s idle Compute Worker termination.
 * - Tier 2 quota pressure hysteresis (70% enter / 55% re-arm, 120s cooldown): migrates inline blobs cleanly.
 * - Cooperative Flux Mode (`data-flux="1"`): user-toggled animation/noise shedding with 1-click Restore
 *   and zero destruction of saved preferences or Valley prosperity floor.
 */
import { getFolioHost, getStore, safeStorage } from './env.js';
import { isZh } from './i18n.js';
import { getComputeClient } from './compute-client.ts';
import { migrateInlineAttachmentsToBlobStore } from './attachments.js';
import { invalidateAdaptivePlans } from './tasks.js';
import { el } from '../ui/dom.js';
import { applyGlassTier } from './glass-tier.js';
import { getGlassPref } from './theme.js';

export const LS_QUOTA_ASSUMED_BYTES = 5 * 1024 * 1024;
export const AUTOPHAGY_HIGH_WATER = 0.70;
export const AUTOPHAGY_LOW_WATER = 0.55;
export const HOLLOW_IDLE_HIBERNATE_MS = 60_000;
export const WORKER_IDLE_TERMINATE_MS = 45_000;
export const SWEEP_COOLDOWN_MS = 120_000;
export const LS_FLUX_PREF = 'landscape.flux_mode.v1';

let quotaArmed = true;
let lastSweepAt = 0;

function isGalaxyView() {
  const b = globalThis.document?.body;
  return b?.getAttribute?.('data-view') === 'notes' && b?.getAttribute?.('data-notes-mode') === 'galaxy';
}

/**
 * Measure total UTF-16 byte footprint across `localStorage`.
 * @returns {{ totalBytes: number, ratio: number, byKey: Record<string, number> }}
 */
export function measureLocalStorageBytes() {
  const ls = safeStorage();
  const byKey = {};
  let totalBytes = 0;
  if (!ls) return { totalBytes: 0, ratio: 0, byKey };
  try {
    const len = Number(ls.length) || 0;
    for (let i = 0; i < len; i++) {
      const k = ls.key?.(i);
      if (!k) continue;
      const v = String(ls.getItem?.(k) || '');
      const b = (k.length + v.length) * 2;
      byKey[k] = b;
      totalBytes += b;
    }
  } catch (_) {}
  return {
    totalBytes,
    ratio: totalBytes / LS_QUOTA_ASSUMED_BYTES,
    byKey
  };
}

/**
 * Perform non-destructive silent runtime hygiene + bistable quota shedding.
 * Never lowers Valley prosperity/floor and never auto-enables Flux Mode.
 * @param {{ store?: any, force?: boolean, computeClient?: any }} [opts]
 * @returns {Promise<{ tier: 0 | 1 | 2, freedBytes: number, hibernatedHollow: boolean, terminatedWorker: boolean, migratedBlobs: number }>}
 */
export async function runSilentAutophagySweep(opts = {}) {
  const store = opts.store || getStore();
  const force = Boolean(opts.force);
  const client = opts.computeClient || globalThis.__NOEMA_COMPUTE__ || getComputeClient();
  const before = measureLocalStorageBytes();

  if (before.ratio <= AUTOPHAGY_LOW_WATER) {
    quotaArmed = true;
  }

  let hibernatedHollow = false;
  let terminatedWorker = false;
  let migratedBlobs = 0;
  let tier = 0;

  if (!opts.skipIdleShed) {
    if (!isGalaxyView() && getFolioHost()?.hibernate?.()) {
      hibernatedHollow = true;
      tier = 1;
    }
    if (client && typeof client.getPendingCount === 'function' && client.getPendingCount() === 0 && client.isWorkerActive?.()) {
      client.terminate();
      terminatedWorker = true;
      tier = 1;
    }
  }
  try {
    const ls = safeStorage();
    if (ls?.getItem?.('orbitnotes.v1') !== null) {
      ls.removeItem('orbitnotes.v1');
      tier = Math.max(tier, 1);
    }
  } catch (_) {}

  const now = Date.now();
  const cooldownElapsed = now - lastSweepAt >= SWEEP_COOLDOWN_MS;
  const underHighWater = before.ratio >= AUTOPHAGY_HIGH_WATER && quotaArmed && cooldownElapsed;

  if (force || underHighWater) {
    lastSweepAt = now;
    if (before.ratio >= AUTOPHAGY_HIGH_WATER) quotaArmed = false;
    const mig = await migrateInlineAttachmentsToBlobStore(store, { maxInlineBytes: 0 });
    migratedBlobs = Number(mig?.migrated) || 0;
    tier = 2;
    const after = measureLocalStorageBytes();
    const freedBytes = Math.max(Number(mig?.bytesFreed) || 0, Math.max(0, before.totalBytes - after.totalBytes));
    return { tier: /** @type {0|1|2} */ (tier), freedBytes, hibernatedHollow, terminatedWorker, migratedBlobs };
  }

  const after = measureLocalStorageBytes();
  return {
    tier: /** @type {0|1|2} */ (tier),
    freedBytes: Math.max(0, before.totalBytes - after.totalBytes),
    hibernatedHollow,
    terminatedWorker,
    migratedBlobs
  };
}

export function isFluxMode() {
  return Boolean(
    globalThis.document?.documentElement?.getAttribute?.('data-flux') === '1'
    || safeStorage()?.getItem?.(LS_FLUX_PREF) === '1'
  );
}

function removeFallbackRestorePill() {
  globalThis.document?.getElementById?.('flux-restore-fallback')?.remove?.();
}

function ensureFallbackRestorePill(opts) {
  const doc = globalThis.document;
  if (!doc?.body || doc.querySelector?.('[data-testid="flux-restore-btn"]')) return;
  const zh = isZh();
  const btn = el('button', {
    id: 'flux-restore-fallback',
    type: 'button',
    className: 'btn btn--xs btn--soft is-armed',
    'data-testid': 'flux-restore-btn',
    text: zh ? '恢复完整界面' : 'Restore Effects',
    onClick: () => setFluxMode(false, opts)
  });
  doc.body.appendChild(btn);
}

/**
 * Toggle cooperative Flux Mode (`data-flux="1"`). Never mutates saved snow/seasonal/Valley prefs.
 * @param {boolean} active
 * @param {{ store?: any, onRefresh?: () => void, computeClient?: any }} [opts]
 * @returns {boolean}
 */
export function setFluxMode(active, opts = {}) {
  const on = Boolean(active);
  const store = opts.store || getStore();
  const doc = globalThis.document;
  const ls = safeStorage();
  try {
    if (on) ls?.setItem?.(LS_FLUX_PREF, '1');
    else ls?.removeItem?.(LS_FLUX_PREF);
  } catch (_) {}

  if (doc?.documentElement) {
    if (on) doc.documentElement.setAttribute('data-flux', '1');
    else doc.documentElement.removeAttribute('data-flux');
  }

  if (on) {
    getFolioHost()?.hibernate?.();
    const client = opts.computeClient || globalThis.__NOEMA_COMPUTE__ || getComputeClient();
    if (client?.getPendingCount?.() === 0 && client?.isWorkerActive?.()) {
      client.terminate();
    }
    applyGlassTier(getGlassPref());
    invalidateAdaptivePlans(store, false);
    opts.onRefresh?.();
    ensureFallbackRestorePill(opts);
  } else {
    removeFallbackRestorePill();
    applyGlassTier(getGlassPref());
    opts.onRefresh?.();
  }
  return on;
}

/**
 * Install idle timers (60s Hollow hibernation, 45s Compute Worker termination) & off-frame quota sweeps.
 * @param {{ store?: any, onRefresh?: () => void }} [ctx]
 * @returns {() => void}
 */
export function initRuntimeAutophagy(ctx = {}) {
  const store = ctx.store || getStore();
  let hollowTimer = null;
  let workerTimer = null;
  let sweepTimer = null;
  let disposed = false;

  const scheduleHollowHibernate = () => {
    if (hollowTimer) { clearTimeout(hollowTimer); hollowTimer = null; }
    if (disposed || isGalaxyView()) return;
    hollowTimer = setTimeout(() => {
      hollowTimer = null;
      if (disposed || isGalaxyView()) return;
      getFolioHost()?.hibernate?.();
    }, HOLLOW_IDLE_HIBERNATE_MS);
  };

  const checkWorkerIdle = () => {
    if (disposed) return;
    const cc = globalThis.__NOEMA_COMPUTE__ || getComputeClient();
    if (cc && cc.isWorkerActive?.() && cc.getPendingCount?.() === 0) {
      const last = cc.getLastActiveAt?.() || 0;
      if (Date.now() - last >= WORKER_IDLE_TERMINATE_MS) {
        cc.terminate();
      }
    }
  };

  const scheduleQuotaSweep = () => {
    if (disposed || sweepTimer || globalThis.document?.hidden) return;
    const run = () => {
      sweepTimer = null;
      if (!disposed) void runSilentAutophagySweep({ store, skipIdleShed: true });
    };
    if (typeof globalThis.requestIdleCallback === 'function') {
      sweepTimer = globalThis.requestIdleCallback(run, { timeout: 3000 });
    } else {
      sweepTimer = setTimeout(run, 1500);
    }
  };

  const onRouteOrVis = () => {
    scheduleHollowHibernate();
    if (!globalThis.document?.hidden) scheduleQuotaSweep();
  };

  globalThis.addEventListener?.('hashchange', onRouteOrVis);
  globalThis.document?.addEventListener?.('visibilitychange', onRouteOrVis);
  if (typeof globalThis.setInterval === 'function') {
    workerTimer = setInterval(checkWorkerIdle, WORKER_IDLE_TERMINATE_MS);
  }
  if (typeof store?.on === 'function') {
    store.on((e) => {
      if (!disposed && (e?.type === 'change' || e?.type === 'reload')) scheduleQuotaSweep();
    });
  }
  scheduleHollowHibernate();
  scheduleQuotaSweep();

  return () => {
    disposed = true;
    if (hollowTimer) clearTimeout(hollowTimer);
    if (workerTimer) clearInterval(workerTimer);
    if (sweepTimer) {
      if (typeof globalThis.cancelIdleCallback === 'function') try { globalThis.cancelIdleCallback(sweepTimer); } catch (_) {}
      clearTimeout(sweepTimer);
    }
    globalThis.removeEventListener?.('hashchange', onRouteOrVis);
    globalThis.document?.removeEventListener?.('visibilitychange', onRouteOrVis);
  };
}
