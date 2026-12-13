/**
 * @fileoverview V10.1.10-XMAS 16-bit Pixel Christmas Theme Engine.
 * Provides 4 curated seasonal pixel palettes (Hearth / Evergreen / Gingerbread / Frostbite)
 * across OLED, Dark, and Light modes with zero blur and zero !important.
 */
import { getFolioHost, getStore } from './env.js';

export const THEMES = ['auto', 'light', 'dark', 'oled'];

export const ACCENTS = [
  { id: 'amber', hex: '#f5b82e', hex2: '#e12d39', en: 'Gold Lantern', zh: '暖灯金' },
  { id: 'rose', hex: '#e12d39', hex2: '#f5b82e', en: 'Holly Red', zh: '圣诞红' },
  { id: 'sage', hex: '#2e8b57', hex2: '#f5b82e', en: 'Pine Green', zh: '冷杉绿' },
  { id: 'cobalt', hex: '#3b82f6', hex2: '#38bdf8', en: 'Frost Blue', zh: '冰晶蓝' },
  { id: 'violet', hex: '#9333ea', hex2: '#f472b6', en: 'Sugar Plum', zh: '糖霜紫' },
  { id: 'slate', hex: '#64748b', hex2: '#94a3b8', en: 'Snow Slate', zh: '霜雪灰' }
];

export const PIXEL_STYLES = [
  { id: 'hearth', en: 'Hearth', zh: '炉火' },
  { id: 'pine', en: 'Evergreen', zh: '寒松' },
  { id: 'ginger', en: 'Gingerbread', zh: '陶褐' },
  { id: 'frost', en: 'Frostbite', zh: '霜灰' },
  { id: 'obsidian', en: 'Obsidian', zh: '寒曜' }
];

const LS_THEME = 'sp.theme';
const LS_ACCENT = 'sp.v10.accent';
const LS_DENSITY = 'sp.v10.density';
const LS_PIXEL = 'sp.v10.pixel';
const LS_SEASONAL = 'sp.v10.seasonal';
const LS_SNOW = 'sp.v10.snow';

const themeHooks = new Set();

export function registerThemeHook(fn) {
  if (typeof fn === 'function') themeHooks.add(fn);
  return () => themeHooks.delete(fn);
}

const mkMode = (a) => ({
  bg: a[0], panel: a[1], panel2: a[2], panel3: a[3],
  sidebar: a[4], topbar: a[5], edge: a[6], border: a[7], hi: a[8], lo: a[9], drop: a[10]
});
const mkCandy = (a, b, c, d) => `repeating-linear-gradient(90deg,${a} 0 8px,${b} 8px 16px,${c} 16px 24px,${d} 24px 32px)`;
const W_LIGHTS = 'repeating-linear-gradient(90deg,#7a1c24 0 6px,transparent 6px 12px,#b89047 12px 18px,transparent 18px 24px,#1e3f2d 24px 30px,transparent 30px 36px,#475569 36px 42px,transparent 42px 48px)';

const PIXEL_PALETTES = {
  hearth: {
    oled: mkMode(['#000000', '#120e0c', '#1d1613', '#281f1a', '#080605', '#0b0807', '#5a4334', '#34271e', '#4c382b', '#050403', '#201711']),
    dark: mkMode(['#15100e', '#201815', '#2c211c', '#382a23', '#191311', '#1b1412', '#684d3b', '#3f2f25', '#523d2f', '#0c0908', '#070504']),
    light: mkMode(['#f6efe4', '#fffaf2', '#efe3d1', '#e3d2bb', '#f1e6d5', '#f6efe4', '#4b3425', '#c4ad90', '#ffffff', '#cbb69b', '#8d7255']),
    candy: mkCandy('#7a1c24', '#cbd5e1', '#1e3f2d', '#b89047'),
    lights: W_LIGHTS
  },
  pine: {
    oled: mkMode(['#000000', '#0a120d', '#121f17', '#1a2c21', '#050907', '#070c09', '#2f523d', '#1d3426', '#284735', '#030604', '#0f1e15']),
    dark: mkMode(['#0d1511', '#14211a', '#1c2e24', '#253c2f', '#101a15', '#111d17', '#3d664e', '#274332', '#325641', '#080e0a', '#050906']),
    light: mkMode(['#ecf4ed', '#f8fcf8', '#deece0', '#cde0d0', '#e3efe4', '#ecf4ed', '#23422f', '#a6c6ac', '#ffffff', '#b2ceb6', '#5b8065']),
    candy: mkCandy('#1e3f2d', '#cbd5e1', '#7a1c24', '#b89047'),
    lights: W_LIGHTS
  },
  ginger: {
    oled: mkMode(['#000000', '#140e09', '#21170e', '#2e2014', '#0a0704', '#0d0906', '#634329', '#3e2919', '#523722', '#060402', '#23170d']),
    dark: mkMode(['#18110b', '#241a11', '#312317', '#402e1e', '#1d140d', '#20160f', '#775234', '#4e3521', '#62432a', '#0f0a06', '#080503']),
    light: mkMode(['#f7ece0', '#fff8f0', '#f0dec9', '#e4cab0', '#f3e4d2', '#f7ece0', '#5a381e', '#caa684', '#ffffff', '#cfb090', '#8c613f']),
    candy: mkCandy('#7a1c24', '#e6dfd1', '#8f5633', '#b89047'),
    lights: W_LIGHTS
  },
  frost: {
    oled: mkMode(['#000000', '#091018', '#101a26', '#182636', '#05080d', '#070b11', '#2f4e6d', '#1d3247', '#294561', '#03060a', '#101c2a']),
    dark: mkMode(['#0d1520', '#142030', '#1c2c40', '#253952', '#101926', '#121c2a', '#3e658c', '#28425e', '#35577a', '#080d14', '#05080d']),
    light: mkMode(['#edf3fa', '#f8fbff', '#deeaf6', '#cdddee', '#e3eef8', '#edf3fa', '#24405c', '#a8c2dc', '#ffffff', '#b5cbe0', '#5d7b99']),
    candy: mkCandy('#475569', '#cbd5e1', '#1e3f2d', '#b89047'),
    lights: W_LIGHTS
  },
  obsidian: {
    oled: mkMode(['#000000', '#0b0c10', '#14161d', '#1d2029', '#050608', '#08090c', '#474c5c', '#262933', '#353947', '#030305', '#101218']),
    dark: mkMode(['#0b0c10', '#13151c', '#1c1f29', '#262a37', '#0e1015', '#101218', '#4f5568', '#2c303c', '#3c4152', '#060709', '#040406']),
    light: mkMode(['#eceef2', '#f7f8fa', '#dde1e8', '#cdd3dd', '#e3e6ed', '#eceef2', '#2f3440', '#a9b1bf', '#ffffff', '#b8c0cd', '#5c6473']),
    candy: mkCandy('#475569', '#e6dfd1', '#7a1c24', '#b89047'),
    lights: W_LIGHTS
  }
};

function safeStorage() {
  if (typeof globalThis.document === 'undefined') return null;
  try { return globalThis.localStorage || null; } catch (_) { return null; }
}

const SNOW_DOTS = {
  light: [[14, 16, 'rgba(36,64,92,.09)'], [42, 28, 'rgba(180,83,9,.08)'], [74, 12, 'rgba(36,64,92,.08)'], [88, 58, 'rgba(36,64,92,.09)'], [26, 74, 'rgba(36,64,92,.08)'], [62, 84, 'rgba(180,83,9,.07)']],
  dark: [[12, 14, 'rgba(255,250,240,.22)'], [34, 26, 'rgba(245,184,46,.2)'], [68, 10, 'rgba(255,255,255,.18)'], [86, 32, 'rgba(125,211,252,.18)'], [22, 68, 'rgba(255,255,255,.14)'], [56, 54, 'rgba(245,184,46,.16)'], [78, 78, 'rgba(255,250,240,.18)'], [92, 88, 'rgba(255,255,255,.14)']]
};

function buildPixelSnowBg(eff, seasonalOn) {
  if (!seasonalOn) return 'none';
  return (eff === 'light' ? SNOW_DOTS.light : SNOW_DOTS.dark)
    .map(([x, y, c]) => `radial-gradient(2px 2px at ${x}% ${y}%,${c} 99%,transparent 100%)`)
    .join(',');
}

export function getThemePref() {
  const s = getStore()?.settings?.()?.theme;
  if (THEMES.includes(s)) return s;
  const ls = safeStorage()?.getItem(LS_THEME);
  if (THEMES.includes(ls)) return ls;
  return 'dark';
}

export function resolveEffectiveTheme(pref = getThemePref()) {
  if (pref === 'light' || pref === 'dark' || pref === 'oled') return pref;
  const dark = globalThis.matchMedia?.('(prefers-color-scheme: dark)').matches;
  return dark ? 'dark' : 'light';
}

export function getAccentPref() {
  const s = getStore()?.settings?.()?.v10Accent;
  if (ACCENTS.some((a) => a.id === s)) return s;
  const ls = safeStorage()?.getItem(LS_ACCENT);
  if (ACCENTS.some((a) => a.id === ls)) return ls;
  return 'amber';
}

export function getDensityPref() {
  const s = getStore()?.settings?.()?.v10Density;
  if (s === 'compact' || s === 'comfortable') return s;
  const ls = safeStorage()?.getItem(LS_DENSITY);
  if (ls === 'compact' || ls === 'comfortable') return ls;
  return 'compact';
}

export function getPixelPref() {
  const s = getStore()?.settings?.()?.v10Pixel;
  if (PIXEL_STYLES.some((p) => p.id === s)) return s;
  const ls = safeStorage()?.getItem(LS_PIXEL);
  if (PIXEL_STYLES.some((p) => p.id === ls)) return ls;
  return 'hearth';
}

export function getSeasonalPref() {
  const s = getStore()?.settings?.()?.v10Seasonal;
  if (typeof s === 'boolean') return s;
  const ls = safeStorage()?.getItem(LS_SEASONAL);
  if (ls === '0') return false;
  if (ls === '1') return true;
  return true;
}

export function getSnowPref() {
  const s = getStore()?.settings?.()?.v10Snow;
  if (typeof s === 'boolean') return s;
  const ls = safeStorage()?.getItem(LS_SNOW);
  if (ls === '0') return false;
  if (ls === '1') return true;
  return true;
}

/**
 * Compile crisp 16-bit Pixel Christmas tokens into CSS custom properties.
 * @param {HTMLElement} [root]
 * @param {'light'|'dark'|'oled'} [eff]
 * @param {{ hex: string, hex2: string }} [accentObj]
 * @param {typeof PIXEL_STYLES[number] | string} [pixelStyle]
 */
export function applyPixelTheme(
  root = globalThis.document?.documentElement,
  eff = resolveEffectiveTheme(),
  accentObj = ACCENTS.find((a) => a.id === getAccentPref()) || ACCENTS[0],
  pixelStyle = getPixelPref()
) {
  if (!root || typeof root.style?.setProperty !== 'function') return;
  const set = (k, v) => root.style.setProperty(k, v);

  const mode = (eff === 'light' || eff === 'dark' || eff === 'oled') ? eff : 'dark';
  const styleId = typeof pixelStyle === 'string' ? pixelStyle : pixelStyle?.id;
  const family = PIXEL_PALETTES[styleId] || PIXEL_PALETTES.hearth;
  const pal = family[mode] || family.dark;
  const acHex = accentObj?.hex || '#f5b82e';
  const acHex2 = accentObj?.hex2 || '#e12d39';
  const seasonalOn = getSeasonalPref();
  const snowBg = buildPixelSnowBg(mode, seasonalOn);

  // 16-bit Pixel Christmas tokens
  set('--px-bg', pal.bg);
  set('--px-panel', pal.panel);
  set('--px-panel-2', pal.panel2);
  set('--px-sidebar', pal.sidebar);
  set('--px-topbar', pal.topbar);
  set('--px-edge', pal.edge);
  set('--px-hi', pal.hi);
  set('--px-lo', pal.lo);
  set('--px-drop', pal.drop);
  set('--px-candy', family.candy);
  set('--px-lights', seasonalOn ? family.lights : 'none');
  set('--px-snow-bg', snowBg);

  // Synced semantic surface & brand tokens
  set('--bg', pal.bg);
  set('--surface', pal.panel);
  set('--surface-2', pal.panel2);
  set('--surface-3', pal.panel3);
  set('--border', pal.border);
  set('--border-strong', pal.edge);
  set('--topbar-bg', pal.topbar);
  set('--accent-2', acHex2);
  set('--grad-brand', `linear-gradient(135deg, ${acHex} 0%, ${acHex2} 100%)`);
  set('--bg-grad', snowBg);
}

export function getSilencePref() {
  return Boolean(getStore()?.settings?.()?.silenceMode);
}

export function setSilencePref(on) {
  getStore()?.setSettings?.({ silenceMode: Boolean(on) });
  applyThemeAttributes();
}

export function getScoreVeilPref() {
  return getStore()?.settings?.()?.showStandingNumbers === 'veiled';
}

export function setScoreVeilPref(mode) {
  getStore()?.setSettings?.({ showStandingNumbers: mode === 'veiled' ? 'veiled' : 'visible' });
  applyThemeAttributes();
}

export function applyThemeAttributes() {
  const root = globalThis.document?.documentElement;
  if (!root) return;
  const eff = resolveEffectiveTheme();
  const accentId = getAccentPref();
  const accentObj = ACCENTS.find((a) => a.id === accentId) || ACCENTS[0];
  const density = getDensityPref();
  const pixelId = getPixelPref();
  const pixelPreset = PIXEL_STYLES.find((p) => p.id === pixelId) || PIXEL_STYLES[0];
  const seasonal = getSeasonalPref();
  const snow = getSnowPref();

  root.setAttribute('data-theme', eff);
  root.setAttribute('data-accent', accentId);
  root.setAttribute('data-density', density);
  root.setAttribute('data-surface', 'pixel');
  root.setAttribute('data-pixel', pixelPreset.id);
  root.setAttribute('data-seasonal', seasonal ? '1' : '0');
  root.setAttribute('data-snow', snow ? '1' : '0');
  root.setAttribute('data-silence', getSilencePref() ? '1' : '0');
  root.setAttribute('data-score-veil', getScoreVeilPref() ? '1' : '0');

  applyPixelTheme(root, eff, accentObj, pixelPreset);

  const ls = safeStorage();
  if (ls) {
    try {
      ls.setItem(LS_THEME, getThemePref());
      ls.setItem(LS_ACCENT, accentId);
      ls.setItem(LS_DENSITY, density);
      ls.setItem(LS_PIXEL, pixelPreset.id);
      ls.setItem(LS_SEASONAL, seasonal ? '1' : '0');
      ls.setItem(LS_SNOW, snow ? '1' : '0');
    } catch (_) {}
  }

  for (const hook of themeHooks) {
    try { hook(); } catch (_) {}
  }

  const fh = getFolioHost();
  if (fh?.syncTheme) {
    try { fh.syncTheme(); } catch (_) {}
  }
}

export function setTheme(pref) {
  if (!THEMES.includes(pref)) return;
  try { safeStorage()?.setItem(LS_THEME, pref); } catch (_) {}
  getStore()?.setSettings?.({ theme: pref });
  applyThemeAttributes();
}

export function setAccent(accentId) {
  if (!ACCENTS.some((a) => a.id === accentId)) return;
  try { safeStorage()?.setItem(LS_ACCENT, accentId); } catch (_) {}
  getStore()?.setSettings?.({ v10Accent: accentId });
  applyThemeAttributes();
}

export function setDensity(density) {
  if (density !== 'compact' && density !== 'comfortable') return;
  try { safeStorage()?.setItem(LS_DENSITY, density); } catch (_) {}
  getStore()?.setSettings?.({ v10Density: density });
  applyThemeAttributes();
}

export function setPixel(pixelId) {
  if (!PIXEL_STYLES.some((p) => p.id === pixelId)) return;
  try { safeStorage()?.setItem(LS_PIXEL, pixelId); } catch (_) {}
  getStore()?.setSettings?.({ v10Pixel: pixelId });
  applyThemeAttributes();
}

export function setSeasonal(enabled) {
  const on = Boolean(enabled);
  try { safeStorage()?.setItem(LS_SEASONAL, on ? '1' : '0'); } catch (_) {}
  getStore()?.setSettings?.({ v10Seasonal: on });
  applyThemeAttributes();
}

export function setSnow(enabled) {
  const on = Boolean(enabled);
  try { safeStorage()?.setItem(LS_SNOW, on ? '1' : '0'); } catch (_) {}
  getStore()?.setSettings?.({ v10Snow: on });
  applyThemeAttributes();
}

let watcherInstalled = false;

export function initThemeWatcher() {
  applyThemeAttributes();
  if (watcherInstalled) return;
  try {
    const mq = globalThis.matchMedia?.('(prefers-color-scheme: dark)');
    if (mq?.addEventListener) {
      watcherInstalled = true;
      mq.addEventListener('change', () => {
        if (getThemePref() === 'auto') applyThemeAttributes();
      });
    }
  } catch (_) {}
}
