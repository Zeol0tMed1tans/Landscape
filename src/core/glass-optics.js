/**
 * @fileoverview Lean Core Optical Glass Engine (5 presets, WCAG >= 4.5:1 solver, 2-tier resolver).
 * Heavy interactive Snell/caustics live lazily in src/core/glass-fx.js (0 B in core.js).
 */
export const GLASS_TIERS = ['auto', 'full', 'lite', 'solid'];
export const GLASS_PRESET_IDS = ['clear', 'frosted', 'deep', 'prism', 'liquid'];

// Tuple: [en, zh, blur, sat, bright, chrL, chrD, crdL, crdD, pilL, pilD, rimL, rimD, shnL, shnD, depth, rad, refract]
const RAW = {
  clear:   ['Clear', '澄澈', 24, 1.78, 1.04, 0.50, 0.38, 0.48, 0.52, 0.54, 0.50, 0.86, 0.28, 0.42, 0.14, 1.05, 22, 9],
  frosted: ['Frosted', '雾面', 32, 1.62, 1.02, 0.64, 0.48, 0.64, 0.60, 0.62, 0.54, 0.74, 0.24, 0.30, 0.10, 0.95, 22, 5],
  deep:    ['Deep', '深邃', 26, 1.56, 0.99, 0.70, 0.54, 0.72, 0.66, 0.56, 0.58, 0.68, 0.22, 0.22, 0.08, 1.2, 20, 7],
  prism:   ['Prism', '棱镜', 20, 1.96, 1.06, 0.44, 0.34, 0.42, 0.44, 0.50, 0.46, 0.94, 0.36, 0.50, 0.17, 1.15, 24, 13],
  liquid:  ['Liquid', '液态高反', 28, 1.88, 1.05, 0.48, 0.36, 0.48, 0.46, 0.54, 0.48, 0.92, 0.34, 0.46, 0.16, 1.18, 24, 12]
};

export const GLASS_PRESETS = Object.fromEntries(GLASS_PRESET_IDS.map((id) => {
  const [en, zh, blur, sat, bright, chrL, chrD, crdL, crdD, pilL, pilD, rimL, rimD, shnL, shnD, depth, radius, refract] = RAW[id];
  return [id, { id, en, zh, blur, sat, bright, chrL, chrD, crdL, crdD, pilL, pilD, rimL, rimD, shnL, shnD, depth, radius, refract }];
}));

export function hexToRgb(hex) {
  const s = String(hex || '').replace(/[^0-9a-f]/gi, '');
  const f = s.length === 3 ? s[0] + s[0] + s[1] + s[1] + s[2] + s[2] : s.padEnd(6, '0').slice(0, 6);
  const n = parseInt(f, 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

const srgb = (v) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
export const relativeLuminance = (c) => 0.2126 * srgb(c.r) + 0.7152 * srgb(c.g) + 0.0722 * srgb(c.b);
export const contrastRatio = (a, b) => {
  const l1 = relativeLuminance(a), l2 = relativeLuminance(b);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
};
const mix = (a, b, t) => ({ r: Math.round(a.r + (b.r - a.r) * t), g: Math.round(a.g + (b.g - a.g) * t), b: Math.round(a.b + (b.b - a.b) * t) });
const rgba = (c, a) => a === undefined ? `rgb(${c.r},${c.g},${c.b})` : `rgba(${c.r},${c.g},${c.b},${+a.toFixed(3)})`;

export function solveContrastTokens(h1, h2, mode) {
  const dark = mode === 'dark' || mode === 'midnight' || mode === 'oled';
  const a1 = hexToRgb(h1 || '#5850ec'), a2 = hexToRgb(h2 || h1 || '#7c5cff');
  const W = { r: 255, g: 255, b: 255 }, K = { r: 15, g: 20, b: 30 };
  const onAccent = contrastRatio(a1, W) >= contrastRatio(a1, K) ? '#ffffff' : '#0f141e';
  const bg = dark ? (mode === 'oled' ? { r: 6, g: 8, b: 14 } : mode === 'midnight' ? { r: 9, g: 12, b: 24 } : { r: 16, g: 22, b: 36 }) : { r: 244, g: 247, b: 252 };
  let ink = a1;
  for (let i = 0; i <= 14 && contrastRatio(ink, bg) < 4.55; i++) ink = mix(a1, dark ? W : K, i / 14);
  return { a1, a2, onAccent, accentInk: rgba(ink), accentSoft: rgba(a1, dark ? 0.22 : 0.13), accentBorder: rgba(a1, dark ? 0.38 : 0.28) };
}

// Push a droplet stop just far enough from its on-accent ink to keep WCAG >= 4.5:1 (no muddy fixed dark mixes)
const fitInk = (c, on, toward) => {
  let out = c;
  for (let i = 1; i <= 20 && contrastRatio(out, on) < 4.5; i++) out = mix(c, toward, i / 20);
  return out;
};

/**
 * Luminous translucent Liquid droplet optics for active pills and primary buttons.
 * Pastel accents (dark ink) get airy white-lifted stops + tinted refractive inner glow;
 * deep accents (white ink) get a gently richer base + soft specular cap. Every stop is ink-safe.
 */
export function solveDropletOptics(h1, h2, mode) {
  const dark = mode === 'dark' || mode === 'midnight' || mode === 'oled';
  const tk = solveContrastTokens(h1, h2, mode);
  const W = { r: 255, g: 255, b: 255 }, K = { r: 15, g: 20, b: 30 };
  const pastel = tk.onAccent !== '#ffffff';
  const on = pastel ? K : W, away = pastel ? W : K;
  const lift = pastel ? (relativeLuminance(tk.a1) > 0.4 ? 0.46 : 0.26) : 0.16;
  const top = fitInk(mix(tk.a1, W, lift), on, away);
  const mid = fitInk(tk.a1, on, away);
  const bot = fitInk(pastel ? mix(tk.a2, tk.a1, 0.4) : mix(mix(tk.a2, tk.a1, 0.3), K, 0.12), on, away);
  const deepTint = mix(tk.a1, K, pastel ? 0.3 : 0.5);
  const glowCol = pastel ? mix(tk.a1, K, 0.24) : tk.a1;
  return {
    pastel,
    stops: [top, mid, bot],
    grad: `linear-gradient(180deg,${rgba(top)} 0%,${rgba(mid)} 54%,${rgba(bot)} 100%)`,
    inner: pastel
      ? `inset 0 1px 0 rgba(255,255,255,.92),inset 0 7px 10px -7px rgba(255,255,255,.72),inset 0 -4px 8px -3px ${rgba(tk.a2, 0.42)}`
      : `inset 0 1px 0 rgba(255,255,255,.52),inset 0 7px 10px -7px rgba(255,255,255,.3),inset 0 -4px 8px -3px ${rgba(deepTint, 0.42)}`,
    edge: pastel ? 'rgba(255,255,255,.74)' : 'rgba(255,255,255,.36)',
    ring: pastel ? rgba(deepTint, dark ? 0.78 : 0.5) : rgba(mix(tk.a1, W, 0.22), 0.78),
    glow: `0 1px 2px rgba(${dark ? '0,0,0,.45' : '15,23,42,.12'}),0 ${pastel ? '6px 18px -6px' : '8px 22px -5px'} ${rgba(glowCol, dark ? 0.62 : (pastel ? 0.5 : 0.42))}`
  };
}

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

export function applyOpticalTokens({ mode = 'dark', accentHex = '#5850ec', accent2Hex = '#7c5cff', presetId = 'clear', glassPref = 'auto', glowScale = 1 } = {}) {
  const root = globalThis.document?.documentElement;
  if (!root?.style?.setProperty) return { tier: resolveGlassTier(glassPref), preset: 'clear' };
  const normPreset = presetId === 'paper' ? 'clear' : presetId;
  const p = GLASS_PRESETS[normPreset] || GLASS_PRESETS.clear;
  const oled = mode === 'oled', mid = mode === 'midnight';
  const dark = mode === 'dark' || mid || oled;
  const tier = applyGlassTier(glassPref);
  const tk = solveContrastTokens(accentHex, accent2Hex, mode);
  const set = (k, v) => root.style.setProperty(k, v);
  const gs = Number.isFinite(glowScale) ? Math.max(0.2, Math.min(1.6, glowScale)) : 1;
  root.setAttribute('data-glass-preset', p.id);

  set('--accent', accentHex); set('--accent-2', accent2Hex);
  set('--accent-ink', tk.accentInk); set('--accent-soft', tk.accentSoft);
  set('--accent-border', tk.accentBorder); set('--on-accent', tk.onAccent);
  const drop = solveDropletOptics(accentHex, accent2Hex, mode);
  set('--grad-brand', drop.grad);
  set('--glow-accent', drop.glow);
  set('--lg-drop-in', drop.inner);
  set('--lg-drop-edge', drop.edge);
  set('--lg-drop-ring', drop.ring);
  root.setAttribute('data-accent-tone', drop.pastel ? 'pastel' : 'deep');
  set('--lg-radius', `${p.radius}px`);

  const bg = oled
    ? 'linear-gradient(180deg,#020308,#060811)'
    : mid
      ? 'linear-gradient(180deg,#080b17 0%,#060913 54%,#04060d 100%)'
      : dark
        ? 'linear-gradient(180deg,#111524 0%,#0d101c 55%,#090c15 100%)'
        : 'linear-gradient(148deg,#dce5f2,#eaedf7 50%,#e0e8f3)';
  set('--bg-room', dark
    ? `radial-gradient(980px 600px at 14% -6%,${rgba(tk.a1, +(0.2 * gs).toFixed(3))},transparent 64%),radial-gradient(920px 580px at 88% 8%,${rgba(tk.a2, +(0.15 * gs).toFixed(3))},transparent 62%),radial-gradient(760px 460px at 52% 96%,${rgba(tk.a1, +(0.09 * gs).toFixed(3))},transparent 66%),${bg}`
    : `radial-gradient(960px 680px at 8% -4%,${rgba(tk.a1, +(0.2 * gs).toFixed(3))},transparent 60%),radial-gradient(880px 640px at 94% 6%,${rgba(tk.a2, +(0.16 * gs).toFixed(3))},transparent 58%),${bg}`);

  const blur = tier === 'full' ? p.blur : tier === 'lite' ? Math.min(14, p.blur) : 0;
  const chrBump = tier === 'solid' ? (dark ? 0.56 : 0.44) : 0;
  const crdBump = tier === 'solid' ? (dark ? 0.38 : 0.38) : 0;
  const cb = oled ? { r: 9, g: 11, b: 18 } : mid ? { r: 13, g: 17, b: 31 } : dark ? { r: 18, g: 22, b: 36 } : { r: 255, g: 255, b: 255 };
  const kb = oled ? { r: 13, g: 15, b: 24 } : mid ? { r: 17, g: 22, b: 38 } : dark ? { r: 24, g: 28, b: 42 } : { r: 255, g: 255, b: 255 };
  set('--lg-chrome-bg', rgba(mix(cb, tk.a1, dark ? 0.05 : 0.03), Math.min(0.95, (dark ? p.chrD : p.chrL) + chrBump)));
  set('--lg-card-bg', rgba(mix(kb, tk.a1, dark ? 0.03 : 0.035), Math.min(0.95, (dark ? p.crdD : p.crdL) + crdBump)));
  set('--lg-pill-bg', dark ? `rgba(39,44,68,${Math.min(0.86, p.pilD)})` : `rgba(255,255,255,${p.pilL})`);
  set('--lg-card-filter', blur > 0 ? `blur(${blur}px) saturate(${p.sat}) brightness(${p.bright})` : 'none');

  const sp = dark ? p.shnD : p.shnL, rp = dark ? p.rimD : p.rimL;
  const rPr = (p.id === 'prism' || p.id === 'liquid') ? rgba(tk.a2, dark ? 0.44 : 0.42) : `rgba(214,224,255,${+(rp * 0.62).toFixed(3)})`;
  set('--lg-card-sheen', dark
    ? `linear-gradient(132deg,rgba(255,255,255,${sp}) 0%,rgba(255,255,255,${+(sp * 0.3).toFixed(3)}) 24%,rgba(255,255,255,0) 48%,rgba(145,160,255,${+(sp * 0.38).toFixed(3)}) 100%),radial-gradient(120% 75% at 14% -18%,rgba(255,255,255,${+(sp * 1.15).toFixed(3)}),transparent 56%)`
    : `linear-gradient(132deg,rgba(255,255,255,${sp}),rgba(255,255,255,0) 40%,rgba(255,255,255,0) 78%,rgba(255,255,255,${+(sp * 0.32).toFixed(3)}))`);
  set('--lg-rim-grad', `linear-gradient(132deg,rgba(226,234,255,${rp}),rgba(206,218,255,${+(rp * 0.34).toFixed(3)}) 42%,rgba(206,218,255,${+(rp * 0.2).toFixed(3)}) 68%,${rPr})`);
  set('--lg-specular-color', dark ? 'rgba(226,234,255,.32)' : 'rgba(255,255,255,.78)');
  const sh = dark ? '0,0,0' : '15,23,42', d = p.depth;
  set('--lg-card-shadow', `inset 0 1.5px 0 rgba(${dark ? '255,255,255,0.22' : '255,255,255,0.84'}),inset 0 -1.5px 2px rgba(${sh},${dark ? 0.3 : 0.06}),0 1px 2px rgba(${sh},${dark ? 0.42 : 0.06}),0 ${Math.round(16 * d)}px ${Math.round(34 * d)}px -${Math.round(10 * d)}px rgba(${sh},${dark ? 0.48 : 0.14})`);
  set('--lg-pill-border', dark ? '1px solid rgba(206,218,255,.15)' : '1px solid rgba(255,255,255,.76)');
  set('--lg-chip-shadow', dark ? 'inset 0 1px 0 rgba(255,255,255,.14),0 2px 8px rgba(0,0,0,.3)' : 'inset 0 1px 0 rgba(255,255,255,.88),0 2px 6px -2px rgba(15,23,42,.1)');
  // Floating chrome: crisp dual optical edge (inner specular + hairline contour) + layered ambient elevation
  const amb = rgba(mix(tk.a1, { r: 15, g: 20, b: 30 }, 0.42), +(0.26 * gs).toFixed(3));
  set('--lg-float-edge', dark ? 'rgba(255,255,255,.14)' : 'rgba(255,255,255,.74)');
  set('--lg-float-shadow', dark
    ? `inset 0 1px 0 rgba(255,255,255,.2),inset 0 -1px 1px rgba(0,0,0,.3),0 0 0 .5px rgba(0,0,0,.55),0 2px 6px rgba(0,0,0,.3),0 ${Math.round(22 * d)}px ${Math.round(48 * d)}px -16px rgba(0,0,0,.62)`
    : `inset 0 1px 0 rgba(255,255,255,.96),inset 0 -1px 0 rgba(255,255,255,.42),0 0 0 .5px rgba(15,23,42,.14),0 1px 3px rgba(15,23,42,.07),0 ${Math.round(10 * d)}px ${Math.round(24 * d)}px -10px rgba(15,23,42,.16),0 ${Math.round(28 * d)}px ${Math.round(56 * d)}px -24px ${amb}`);
  set('--lg-lift', dark ? '0 20px 40px -14px rgba(0,0,0,.62)' : `0 18px 36px -16px ${rgba(mix(tk.a1, { r: 15, g: 20, b: 30 }, 0.45), 0.32)}`);
  globalThis.__VANIR_GLASS_FX__?.syncSnell?.(p.refract, tier);
  return { tier, preset: p.id, accentInk: tk.accentInk, onAccent: tk.onAccent };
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
