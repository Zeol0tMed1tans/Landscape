/**
 * @fileoverview Ultra-lean core glass-tier resolver (< 600 B gz in core.js).
 * Full 5-preset optical & WCAG solver lives in glass-optics.js (loaded with study.js).
 */
export const GLASS_TIERS = ['auto', 'full', 'lite', 'solid'];

export function isLegacyMacWkWebView(ua) {
  const m = /Mac OS X 10_(\d+)|Mac OS X 11[_.](\d+)/i.exec(String(ua || ''));
  return m ? (m[1] ? Number(m[1]) <= 15 : true) : false;
}

export function resolveGlassTier(pref = 'auto', env = null) {
  const p = String(pref || 'auto').toLowerCase();
  if (p === 'full' || p === 'lite' || p === 'solid') return p;
  const w = globalThis, mm = typeof w.matchMedia === 'function' ? w.matchMedia.bind(w) : null;
  const e = env || {
    userAgent: String(w.navigator?.userAgent || ''),
    hardwareConcurrency: Number(w.navigator?.hardwareConcurrency || 8),
    innerWidth: Number(w.innerWidth || 1280),
    reducedTransparency: !!mm?.('(prefers-reduced-transparency: reduce)').matches,
    reducedMotion: !!mm?.('(prefers-reduced-motion: reduce)').matches,
    fluxMode: w.document?.documentElement?.getAttribute?.('data-flux') === '1'
  };
  if (e.fluxMode || e.reducedTransparency || e.reducedMotion || isLegacyMacWkWebView(e.userAgent)) return 'solid';
  return (Number(e.innerWidth || 1280) <= 768 || (e.hardwareConcurrency > 0 && e.hardwareConcurrency <= 4)) ? 'lite' : 'full';
}

export function applyGlassTier(pref = 'auto', env = null) {
  const tier = resolveGlassTier(pref, env);
  const root = globalThis.document?.documentElement;
  if (root?.setAttribute) {
    root.setAttribute('data-glass-tier', tier);
    root.setAttribute('data-glass-pref', GLASS_TIERS.includes(pref) ? pref : 'auto');
  }
  return tier;
}

let bound = false;
export function initGlassTierWatcher(getPref) {
  if (bound) return;
  bound = true;
  const fn = () => { try { applyGlassTier(typeof getPref === 'function' ? getPref() : 'auto'); } catch (_) {} };
  try {
    globalThis.matchMedia?.('(prefers-reduced-transparency: reduce)')?.addEventListener?.('change', fn);
    globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.addEventListener?.('change', fn);
    globalThis.addEventListener?.('resize', fn, { passive: true });
  } catch (_) {}
}
