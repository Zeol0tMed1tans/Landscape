/**
 * @fileoverview Vanir Theme, Accent, Optical Glass Preset & Nav Style Manager.
 * Compiles live WCAG >= 4.5:1 contrast & 2-tier Liquid Glass tokens via glass-optics.js.
 */
import { getStore } from './env.js';
import { applyGlassTier, initGlassTierWatcher } from './glass-tier-core.js';
import { ensurePaperCssLoaded } from './loader.js';

export const GLASS_PRESET_IDS = ['clear', 'frosted', 'deep', 'prism', 'liquid'];
export const GLASS_PRESETS = Object.fromEntries(
  'clear:Clear:澄澈|frosted:Frosted:雾面|deep:Deep:深邃|prism:Prism:棱镜|liquid:Liquid:液态高反'
    .split('|').map((s) => { const [id, en, zh] = s.split(':'); return [id, { id, en, zh }]; })
);

export const THEME_MODES = ['auto', 'light', 'dark', 'midnight', 'oled'];
export const THEMES = THEME_MODES;
export const NAV_STYLES = ['float', 'rail'];
export const STARFIELD_MODES = ['dense', 'subtle', 'off'];
export const AMBIENT_GLOW_MODES = ['rich', 'balanced', 'minimal'];
export const GUI_MODES = ['glass', 'paper'];
const GLOW_IDS = ['sidebar', 'progress', 'flux', 'tabs', 'columns', 'headings', 'hover'];

export const ACCENT_PRESETS = (
  'indigo:#5850ec:#7c5cff:Indigo:靛紫|cobalt:#2447f0:#6f4ff2:Cobalt:钴蓝|ocean:#0284c7:#2563eb:Ocean:海蓝|'
  + 'cyan:#0891b2:#0284c7:Cyan:青蓝|teal:#0d9488:#059669:Teal:松石|emerald:#059669:#10b981:Emerald:翠绿|'
  + 'lime:#4d7c0f:#16a34a:Forest:森绿|amber:#c2590a:#d97706:Amber:琥珀|gold:#b45309:#eab308:Gold:流金|'
  + 'coral:#e04f33:#f97316:Coral:珊瑚|crimson:#be123c:#e11d48:Crimson:绯红|rose:#d11f4c:#9333ea:Rose:玫红|'
  + 'magenta:#a21caf:#db2777:Magenta:品红|violet:#7c3aed:#4f46e5:Violet:紫罗兰|plum:#6d28d9:#9333ea:Nebula:星云紫|'
  + 'slate:#475569:#334155:Slate:岩灰'
).split('|').map((r) => { const [id, hex, hex2, en, zh] = r.split(':'); return { id, hex, hex2, en, zh }; });
export const ACCENTS = ACCENT_PRESETS;

const kLs = (k) => `vanir.${k}.v1`;
const LS_THEME = kLs('theme'), LS_ACCENT = kLs('accent'), LS_CUSTOM_ACCENT = kLs('custom_accent'),
  LS_STARFIELD = kLs('starfield'), LS_GLOW = kLs('ambient_glow'), LS_GLASS = kLs('glass_tier'),
  LS_PRESET = kLs('glass_preset'), LS_NAV_STYLE = kLs('nav_style'), LS_DENSITY = kLs('density'), LS_VEIL = kLs('score_veil'), LS_GLOW_CFG = kLs('glow'), LS_GUI = kLs('gui');
let watcherBound = false;

function safeLs() {
  try { return globalThis.localStorage || null; } catch { return null; }
}

// Frozen store defaultSettings() seeds theme:'dark' / v10Accent:'indigo'. A seeded value only wins once the
// user (or API) explicitly chose it (explicitKey flag, sync-safe in Store settings); otherwise LS -> new default.
function readEnumPref(storeKey, lsKey, list, fb, explicitKey, legacySeed) {
  const st = getStore()?.settings?.();
  const s = st?.[storeKey];
  const c = safeLs()?.getItem(lsKey);
  if (explicitKey) {
    if (st?.[explicitKey] === true && list.includes(s)) return s;
    if (list.includes(c)) return c;
    if (s !== legacySeed && list.includes(s)) return s;
    return fb;
  }
  if (list.includes(s)) return s;
  return list.includes(c) ? c : fb;
}

export function getThemePref() { return readEnumPref('theme', LS_THEME, THEME_MODES, 'light', 'vanirThemeExplicit', 'dark'); }

function normHex6(raw, fb = '#b4b6fd') {
  const s = String(raw || '').trim().replace(/^#/, '');
  const f = s.length === 3 ? s[0] + s[0] + s[1] + s[1] + s[2] + s[2] : s;
  return /^[0-9a-f]{6}$/i.test(f) ? `#${f.toLowerCase()}` : fb;
}

function shiftHex(hex) {
  const n = parseInt(hex.slice(1), 16);
  const clamp = (v, lo) => Math.min(255, Math.max(lo, v));
  return `#${((1 << 24) | (clamp(((n >> 16) & 255) + 28, 24) << 16) | (clamp(((n >> 8) & 255) - 10, 20) << 8) | clamp((n & 255) + 34, 36)).toString(16).slice(1)}`;
}

export function getCustomAccentHex() {
  const st = getStore()?.settings?.()?.customAccentHex || safeLs()?.getItem(LS_CUSTOM_ACCENT) || '';
  return /^#[0-9a-f]{6}$/i.test(st) ? st.toLowerCase() : '#b4b6fd';
}

export function getAccentPref() {
  const valid = ['custom', ...ACCENT_PRESETS.map((a) => a.id)];
  return readEnumPref('v10Accent', LS_ACCENT, valid, 'custom', 'vanirAccentExplicit', 'indigo');
}

export function getStarfieldPref() { return readEnumPref('starfieldMode', LS_STARFIELD, STARFIELD_MODES, 'dense'); }
export function getAmbientGlowPref() { return readEnumPref('ambientGlow', LS_GLOW, AMBIENT_GLOW_MODES, 'balanced'); }
export function getGlassPref() { return readEnumPref('glassTier', LS_GLASS, ['auto', 'full', 'lite', 'solid'], 'auto'); }
export function getGlassPresetPref() { return readEnumPref('glassPreset', LS_PRESET, GLASS_PRESET_IDS, 'clear'); }
export function getNavStylePref() { return readEnumPref('navStyle', LS_NAV_STYLE, NAV_STYLES, 'float'); }
export function getGuiModePref() { return readEnumPref('guiMode', LS_GUI, GUI_MODES, 'glass'); }

const normGlow = (r) => {
  const s = r && typeof r === 'object' ? r : {};
  const fx = {};
  for (const k of GLOW_IDS) fx[k] = typeof s.fx?.[k] === 'boolean' ? s.fx[k] : (k === 'sidebar' || k === 'progress');
  return {
    fx,
    intensity: ['subtle', 'normal', 'vivid'].includes(s.intensity) ? s.intensity : 'normal',
    speed: ['slow', 'normal', 'fast'].includes(s.speed) ? s.speed : 'normal',
    dir: ['ltr', 'rtl', 'alternate'].includes(s.dir) ? s.dir : 'ltr'
  };
};

export function getGlowPrefs() {
  const st = getStore()?.settings?.()?.glow;
  if (st && typeof st === 'object') return normGlow(st);
  try { const raw = safeLs()?.getItem(LS_GLOW_CFG); if (raw) return normGlow(JSON.parse(raw)); } catch (_) {}
  return normGlow(null);
}

export function resolveEffectiveTheme(pref = getThemePref()) {
  if (pref === 'light' || pref === 'dark' || pref === 'midnight' || pref === 'oled') return pref;
  const isDark = typeof globalThis.matchMedia === 'function' && globalThis.matchMedia('(prefers-color-scheme: dark)').matches;
  return isDark ? 'dark' : 'light';
}

export function applyThemeAttributes(overrides = {}) {
  const root = globalThis.document?.documentElement;
  if (!root?.setAttribute) return;
  const pref = overrides.theme || getThemePref();
  const mode = resolveEffectiveTheme(pref);
  const accentId = overrides.accent || getAccentPref();
  const glassPref = overrides.glassTier || getGlassPref();
  const presetId = overrides.glassPreset || getGlassPresetPref();
  const navStyle = overrides.navStyle || getNavStylePref();
  const starfield = overrides.starfield || getStarfieldPref();
  const ambientGlow = overrides.ambientGlow || getAmbientGlowPref();
  const guiMode = overrides.guiMode || getGuiModePref();
  const glow = overrides.glow ? normGlow(overrides.glow) : getGlowPrefs();
  const customHex = normHex6(overrides.customHex || getCustomAccentHex());
  const accent = accentId === 'custom'
    ? { id: 'custom', hex: customHex, hex2: shiftHex(customHex) }
    : (ACCENT_PRESETS.find((a) => a.id === accentId) || ACCENT_PRESETS[0]);
  const glowScale = ambientGlow === 'minimal' ? 0.35 : (ambientGlow === 'balanced' ? 0.85 : 1.22);

  root.setAttribute('data-theme', (mode === 'oled' || mode === 'midnight') ? 'dark' : mode);
  root.setAttribute('data-oled', mode === 'oled' ? '1' : '0');
  root.setAttribute('data-midnight', mode === 'midnight' ? '1' : '0');
  root.setAttribute('data-theme-pref', pref);
  root.setAttribute('data-accent', accent.id);
  root.setAttribute('data-nav-style', navStyle);
  root.setAttribute('data-glass-preset', presetId);
  root.setAttribute('data-starfield', starfield);
  root.setAttribute('data-ambient-glow', ambientGlow);
  root.setAttribute('data-gui', guiMode);
  if (guiMode === 'paper') ensurePaperCssLoaded();
  root.setAttribute('data-glow-intensity', glow.intensity);
  root.setAttribute('data-glow-speed', glow.speed);
  root.setAttribute('data-glow-dir', glow.dir);
  for (const k of GLOW_IDS) root.setAttribute(`data-glow-${k}`, glow.fx[k] ? '1' : '0');
  root.style?.setProperty?.('--accent', accent.hex);
  root.style?.setProperty?.('--accent-2', accent.hex2);

  const fx = globalThis.__VANIR_GLASS_FX__;
  const optics = fx?.applyOpticalTokens?.({
    mode,
    accentHex: accent.hex,
    accent2Hex: accent.hex2,
    presetId,
    glassPref,
    glowScale
  });
  const tier = optics?.tier || applyGlassTier(glassPref);
  fx?.syncStarfield?.();

  const metaTheme = globalThis.document?.querySelector?.('meta[name="theme-color"]');
  if (metaTheme?.setAttribute) {
    metaTheme.setAttribute('content', guiMode === 'paper'
      ? (mode === 'light' ? '#faf9f5' : '#1b1a18')
      : (mode === 'oled' ? '#000000' : mode === 'midnight' ? '#060913' : mode === 'dark' ? '#101421' : '#dde5f1'));
  }
  const ls = safeLs();
  if (ls) {
    try {
      ls.setItem(LS_THEME, pref);
      ls.setItem(LS_ACCENT, accent.id);
      if (accent.id === 'custom') ls.setItem(LS_CUSTOM_ACCENT, customHex);
      ls.setItem(LS_STARFIELD, starfield);
      ls.setItem(LS_GLOW, ambientGlow);
      ls.setItem(LS_GLASS, glassPref);
      ls.setItem(LS_PRESET, presetId);
      ls.setItem(LS_NAV_STYLE, navStyle);
      ls.setItem(LS_GUI, guiMode);
      ls.setItem(LS_GLOW_CFG, JSON.stringify(glow));
    } catch (_) {}
  }
  return { mode, pref, accent: accent.id, glassTier: tier, glassPreset: presetId, navStyle, starfield, ambientGlow, guiMode, glow };
}

function writeEnumPref(storeKey, ovKey, list, val, fb) {
  const next = list.includes(val) ? val : fb;
  try { getStore()?.setSettings?.({ [storeKey]: next }); } catch (_) {}
  return applyThemeAttributes({ [ovKey]: next });
}

export function setTheme(pref) {
  const next = THEME_MODES.includes(pref) ? pref : 'light';
  try { getStore()?.setSettings?.({ theme: next, vanirThemeExplicit: true }); } catch (_) {}
  return applyThemeAttributes({ theme: next });
}

export function setAccent(accentId, customHex) {
  if (accentId === 'custom') {
    const clean = normHex6(customHex || getCustomAccentHex());
    try { safeLs()?.setItem(LS_CUSTOM_ACCENT, clean); } catch (_) {}
    try { getStore()?.setSettings?.({ v10Accent: 'custom', customAccentHex: clean, vanirAccentExplicit: true }); } catch (_) {}
    return applyThemeAttributes({ accent: 'custom', customHex: clean });
  }
  const valid = ACCENT_PRESETS.map((a) => a.id);
  const next = valid.includes(accentId) ? accentId : 'indigo';
  try { getStore()?.setSettings?.({ v10Accent: next, vanirAccentExplicit: true }); } catch (_) {}
  return applyThemeAttributes({ accent: next });
}

export function setCustomAccent(hex) { return setAccent('custom', hex); }
export function setStarfieldPref(m) { return writeEnumPref('starfieldMode', 'starfield', STARFIELD_MODES, m, 'dense'); }
export function setAmbientGlowPref(m) { return writeEnumPref('ambientGlow', 'ambientGlow', AMBIENT_GLOW_MODES, m, 'balanced'); }
export function setGlassPref(p) { return writeEnumPref('glassTier', 'glassTier', ['auto', 'full', 'lite', 'solid'], p, 'auto'); }
export function setGlassPreset(p) { return writeEnumPref('glassPreset', 'glassPreset', GLASS_PRESET_IDS, p, 'clear'); }
export function setNavStyle(s) { return writeEnumPref('navStyle', 'navStyle', NAV_STYLES, s, 'float'); }
export function setGuiModePref(m) { return writeEnumPref('guiMode', 'guiMode', GUI_MODES, m, 'glass'); }
export function setGlowPrefs(patch) {
  const cur = getGlowPrefs();
  const next = normGlow({ ...cur, ...(patch || {}), fx: { ...cur.fx, ...(patch?.fx || {}) } });
  try { safeLs()?.setItem(LS_GLOW_CFG, JSON.stringify(next)); } catch (_) {}
  try { getStore()?.setSettings?.({ glow: next }); } catch (_) {}
  return applyThemeAttributes({ glow: next });
}

export function getDensityPref() {
  const cached = safeLs()?.getItem(LS_DENSITY);
  return cached === 'compact' ? 'compact' : 'comfortable';
}
export function setDensity(pref) {
  const next = pref === 'compact' ? 'compact' : 'comfortable';
  try { safeLs()?.setItem(LS_DENSITY, next); } catch (_) {}
  globalThis.document?.documentElement?.setAttribute?.('data-density', next);
  return next;
}
export function getScoreVeilPref() {
  return safeLs()?.getItem(LS_VEIL) === '1';
}
export function setScoreVeilPref(on) {
  const v = Boolean(on);
  try { safeLs()?.setItem(LS_VEIL, v ? '1' : '0'); } catch (_) {}
  globalThis.document?.documentElement?.setAttribute?.('data-score-veil', v ? '1' : '0');
  return v;
}
export function getSilencePref() {
  return safeLs()?.getItem('vanir.silence.v1') === '1';
}
export function setSilencePref(on) {
  const v = Boolean(on);
  try { safeLs()?.setItem('vanir.silence.v1', v ? '1' : '0'); } catch (_) {}
  return v;
}

// Back-compat shims for legacy callers
export const PIXEL_STYLES = [];
export const getPixelPref = () => 'default';
export const setPixel = () => applyThemeAttributes();
export const getSeasonalPref = () => false;
export const getSnowPref = () => false;
export const setSeasonal = () => applyThemeAttributes();
export const setSnow = () => applyThemeAttributes();

export function initThemeWatcher() {
  applyThemeAttributes();
  initGlassTierWatcher(getGlassPref);
  if (watcherBound) return;
  watcherBound = true;
  try {
    if (typeof globalThis.matchMedia === 'function') {
      const m = globalThis.matchMedia('(prefers-color-scheme: dark)');
      m?.addEventListener?.('change', () => {
        if (getThemePref() === 'auto') applyThemeAttributes();
      });
    }
  } catch (_) {}
}
