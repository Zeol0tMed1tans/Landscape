/**
 * @fileoverview Lightweight Core Preference for Study Valley Companion & Perches.
 * Keeps `src/core/valley-state.js` (~4.5KB gz) strictly inside `dist/study.js`.
 */
import { getStore } from './env.js';

const LS_VALLEY_ON = 'sp.v10.valley';

export function getValleyPref() {
  try {
    const ls = localStorage.getItem(LS_VALLEY_ON);
    if (ls === '0') return false;
    if (ls === '1') return true;
  } catch (_) {}
  const st = getStore()?.settings?.()?.v10Valley;
  return st !== false;
}

export function setValleyPref(enabled) {
  const on = Boolean(enabled);
  try { localStorage.setItem(LS_VALLEY_ON, on ? '1' : '0'); } catch (_) {}
  try { getStore()?.setSettings?.({ v10Valley: on }); } catch (_) {}
  return on;
}
