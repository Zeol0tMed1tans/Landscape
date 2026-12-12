/**
 * @fileoverview Thin Core Bridge for Ambient Study Widgets (NPC Perches, Seasonal Diorama, Snow).
 * Keeps ~20KB gz of sprites & particle loops strictly inside `dist/study.js` while hydrating seamlessly.
 */
import { getStore } from '../core/env.js';
import { getChunk } from '../core/chunks.js';
import { ensureStudyLoaded } from '../core/loader.js';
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
  const study = getChunk('study');
  if (study?.mountNpcPerch) {
    return applyPerchMount(study, hostEl, opts);
  }
  ensureStudyLoaded().then((ok) => {
    if (ok && hostEl.isConnected !== false) {
      applyPerchMount(getChunk('study'), hostEl, opts);
    }
  });
  return null;
}

export function mountSeasonalTraceLazy(hostEl, season) {
  if (!hostEl || !getValleyPref()) return null;
  const study = getChunk('study');
  if (study?.mountSeasonalTrace) {
    return study.mountSeasonalTrace(hostEl, season);
  }
  ensureStudyLoaded().then((ok) => {
    if (ok && hostEl.isConnected !== false) {
      getChunk('study')?.mountSeasonalTrace?.(hostEl, season);
    }
  });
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
  const study = getChunk('study');
  if (study?.createPixelSantaWidget) {
    appendSeasonalKind(study, hostEl, kind);
    return;
  }
  ensureStudyLoaded().then((ok) => {
    if (ok && hostEl.isConnected !== false && getSeasonalPref()) {
      appendSeasonalKind(getChunk('study'), hostEl, kind);
    }
  });
}

export function destroySeasonalLoopLazy() {
  getChunk('study')?.destroySeasonalLoop?.();
}

export function syncSnowLazy() {
  const study = getChunk('study');
  if (study?.syncPixelSnow) {
    const cv = globalThis.document?.getElementById?.('pixel-snow-canvas');
    if (!cv && study.initPixelSnow) study.initPixelSnow();
    else study.syncPixelSnow();
    return;
  }
  if (!getSnowPref()) return;
  ensureStudyLoaded().then((ok) => {
    if (ok) getChunk('study')?.initPixelSnow?.();
  });
}

export function hydrateAmbientStudy() {
  if (!getSeasonalPref() && !getSnowPref()) return;
  setTimeout(() => {
    ensureStudyLoaded().then((ok) => {
      if (!ok) return;
      const study = getChunk('study');
      if (getSnowPref() || globalThis.document?.getElementById?.('pixel-snow-canvas')) {
        study?.initPixelSnow?.();
      }
      if (getSeasonalPref()) {
        const markWrap = globalThis.document?.querySelector?.('#sidebar .brand__mark');
        if (markWrap) appendSeasonalKind(study, markWrap, 'hat');
        const sb = globalThis.document?.getElementById?.('sidebar');
        if (sb) appendSeasonalKind(study, sb, 'santa');
        const titles = globalThis.document?.querySelector?.('#topbar .topbar__titles');
        if (titles) {
          const sub = titles.querySelector?.('#topbar-sub');
          if (!titles.querySelector?.('[data-seasonal-mounted="holly"]')) {
            const h = study?.createPixelHolly?.();
            if (h) {
              h.setAttribute?.('data-seasonal-mounted', 'holly');
              if (sub) titles.insertBefore(h, sub);
              else titles.appendChild(h);
            }
          }
        }
      }
    });
  }, 0);
}
