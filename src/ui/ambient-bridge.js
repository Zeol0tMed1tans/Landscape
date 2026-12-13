/**
 * @fileoverview Thin Core Bridge for Ambient Study Widgets (NPC Perches, Seasonal Diorama, Snow).
 * Keeps ~20KB gz of sprites & particle loops strictly inside `dist/study.js` while hydrating seamlessly.
 */
import { getStore } from '../core/env.js';
import { getChunk } from '../core/chunks.js';
import { ensureStudyLoaded, withStudy } from '../core/loader.js';
import { getSeasonalPref, getSnowPref } from '../core/theme.js';
import { getValleyPref } from '../core/valley-pref.js';

function applyPerchMount(study, hostEl, opts) {
  if (!study?.mountNpcPerch || !hostEl || !getValleyPref()) return null;
  const merged = { ...opts };
  if (opts.withValleyState && study.computeValleyState) {
    const vState = study.computeValleyState(getStore());
    merged.state = vState;
    if (opts.withMiloScarf && vState?.companions?.milo?.scarfColor) {
      merged.accentColor = vState.companions.milo.scarfColor;
    }
  }
  return study.mountNpcPerch(hostEl, merged);
}

export function mountNpcPerchLazy(hostEl, opts = {}) {
  if (!hostEl || !getValleyPref()) return null;
  withStudy((s) => { if (hostEl.isConnected !== false) applyPerchMount(s, hostEl, opts); });
  return null;
}

export function mountSeasonalTraceLazy(hostEl, season) {
  if (!hostEl || !getValleyPref()) return null;
  withStudy((s) => { if (hostEl.isConnected !== false) s.mountSeasonalTrace?.(hostEl, season); });
  return null;
}

export function destroyNpcPerchesLazy(preserveFocus = false) {
  getChunk('study')?.destroyNpcPerches?.(preserveFocus);
}

function appendSeasonalKind(study, hostEl, kind) {
  if (!study || !hostEl) return;
  if (hostEl.querySelector?.(`[data-seasonal-mounted="${kind}"]`)) return;
  let node = null;
  if (kind === 'hat') node = study.createPixelSantaHat?.();
  else if (kind === 'holly') node = study.createPixelHolly?.();
  else if (kind === 'santa') node = study.createPixelSantaWidget?.();
  if (!node) return;
  node.setAttribute?.('data-seasonal-mounted', kind);
  if (kind === 'holly') {
    const sub = hostEl.querySelector?.('#topbar-sub');
    if (sub) {
      hostEl.insertBefore(node, sub);
      return;
    }
  }
  hostEl.appendChild(node);
}

export function mountSeasonalSlot(hostEl, kind) {
  if (!hostEl || !getSeasonalPref()) return;
  const s = getChunk('study');
  if (s) { appendSeasonalKind(s, hostEl, kind); return; }
  ensureStudyLoaded().then((ok) => { if (ok && hostEl.isConnected !== false && getSeasonalPref()) appendSeasonalKind(getChunk('study'), hostEl, kind); });
}

export function destroySeasonalLoopLazy() {
  getChunk('study')?.destroySeasonalLoop?.();
}

export function syncSnowLazy() {
  const study = getChunk('study');
  if (study?.syncPixelSnow) {
    if (!globalThis.document?.getElementById?.('pixel-snow-canvas')) study.initPixelSnow?.();
    else study.syncPixelSnow();
    return;
  }
  if (getSnowPref()) withStudy((s) => s.initPixelSnow?.());
}

export function hydrateAmbientStudy() {
  if (!getSeasonalPref() && !getSnowPref()) return;
  setTimeout(() => withStudy((study) => {
    if (getSnowPref() || globalThis.document?.getElementById?.('pixel-snow-canvas')) study?.initPixelSnow?.();
    if (getSeasonalPref()) {
      const doc = globalThis.document;
      appendSeasonalKind(study, doc?.querySelector?.('#sidebar .brand__mark'), 'hat');
      appendSeasonalKind(study, doc?.getElementById?.('sidebar'), 'santa');
      appendSeasonalKind(study, doc?.querySelector?.('#topbar .topbar__titles'), 'holly');
    }
  }), 0);
}
