/**
 * @fileoverview V10.1.10-XMAS 16-bit Pixel Christmas Theme Engine.
 * Provides 4 curated seasonal pixel palettes (Hearth / Evergreen / Gingerbread / Frostbite)
 * across OLED, Dark, and Light modes with zero blur, zero liquid glass, and zero !important.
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
  { id: 'hearth', en: 'Hearth', zh: '暖炉' },
  { id: 'pine', en: 'Evergreen', zh: '冷杉' },
  { id: 'ginger', en: 'Gingerbread', zh: '姜饼' },
  { id: 'frost', en: 'Frostbite', zh: '霜晶' }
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

const PIXEL_PALETTES = {
  hearth: {
    oled: {
      bg: '#000000',
      panel: '#120e0c',
      panel2: '#1d1613',
      panel3: '#281f1a',
      sidebar: '#080605',
      topbar: '#0b0807',
      edge: '#5a4334',
      border: '#34271e',
      hi: '#4c382b',
      lo: '#050403',
      drop: '#201711'
    },
    dark: {
      bg: '#15100e',
      panel: '#201815',
      panel2: '#2c211c',
      panel3: '#382a23',
      sidebar: '#191311',
      topbar: '#1b1412',
      edge: '#684d3b',
      border: '#3f2f25',
      hi: '#523d2f',
      lo: '#0c0908',
      drop: '#070504'
    },
    light: {
      bg: '#f6efe4',
      panel: '#fffaf2',
      panel2: '#efe3d1',
      panel3: '#e3d2bb',
      sidebar: '#f1e6d5',
      topbar: '#f6efe4',
      edge: '#4b3425',
      border: '#c4ad90',
      hi: '#ffffff',
      lo: '#cbb69b',
      drop: '#8d7255'
    },
    candy: 'repeating-linear-gradient(90deg, #e12d39 0 8px, #f7f1e3 8px 16px, #2e8b57 16px 24px, #f5b82e 24px 32px)',
    lights: 'repeating-linear-gradient(90deg, #e12d39 0 6px, transparent 6px 12px, #f5b82e 12px 18px, transparent 18px 24px, #22c55e 24px 30px, transparent 30px 36px, #fb923c 36px 42px, transparent 42px 48px)'
  },
  pine: {
    oled: {
      bg: '#000000',
      panel: '#0a120d',
      panel2: '#121f17',
      panel3: '#1a2c21',
      sidebar: '#050907',
      topbar: '#070c09',
      edge: '#2f523d',
      border: '#1d3426',
      hi: '#284735',
      lo: '#030604',
      drop: '#0f1e15'
    },
    dark: {
      bg: '#0d1511',
      panel: '#14211a',
      panel2: '#1c2e24',
      panel3: '#253c2f',
      sidebar: '#101a15',
      topbar: '#111d17',
      edge: '#3d664e',
      border: '#274332',
      hi: '#325641',
      lo: '#080e0a',
      drop: '#050906'
    },
    light: {
      bg: '#ecf4ed',
      panel: '#f8fcf8',
      panel2: '#deece0',
      panel3: '#cde0d0',
      sidebar: '#e3efe4',
      topbar: '#ecf4ed',
      edge: '#23422f',
      border: '#a6c6ac',
      hi: '#ffffff',
      lo: '#b2ceb6',
      drop: '#5b8065'
    },
    candy: 'repeating-linear-gradient(90deg, #2e8b57 0 8px, #f4f7f2 8px 16px, #e12d39 16px 24px, #f5b82e 24px 32px)',
    lights: 'repeating-linear-gradient(90deg, #4ade80 0 6px, transparent 6px 12px, #f5b82e 12px 18px, transparent 18px 24px, #e12d39 24px 30px, transparent 30px 36px, #38bdf8 36px 42px, transparent 42px 48px)'
  },
  ginger: {
    oled: {
      bg: '#000000',
      panel: '#140e09',
      panel2: '#21170e',
      panel3: '#2e2014',
      sidebar: '#0a0704',
      topbar: '#0d0906',
      edge: '#634329',
      border: '#3e2919',
      hi: '#523722',
      lo: '#060402',
      drop: '#23170d'
    },
    dark: {
      bg: '#18110b',
      panel: '#241a11',
      panel2: '#312317',
      panel3: '#402e1e',
      sidebar: '#1d140d',
      topbar: '#20160f',
      edge: '#775234',
      border: '#4e3521',
      hi: '#62432a',
      lo: '#0f0a06',
      drop: '#080503'
    },
    light: {
      bg: '#f7ece0',
      panel: '#fff8f0',
      panel2: '#f0dec9',
      panel3: '#e4cab0',
      sidebar: '#f3e4d2',
      topbar: '#f7ece0',
      edge: '#5a381e',
      border: '#caa684',
      hi: '#ffffff',
      lo: '#cfb090',
      drop: '#8c613f'
    },
    candy: 'repeating-linear-gradient(90deg, #e12d39 0 8px, #fff4e6 8px 16px, #d97706 16px 24px, #fff4e6 24px 32px)',
    lights: 'repeating-linear-gradient(90deg, #fbbf24 0 6px, transparent 6px 12px, #f43f5e 12px 18px, transparent 18px 24px, #fff7ed 24px 30px, transparent 30px 36px, #34d399 36px 42px, transparent 42px 48px)'
  },
  frost: {
    oled: {
      bg: '#000000',
      panel: '#091018',
      panel2: '#101a26',
      panel3: '#182636',
      sidebar: '#05080d',
      topbar: '#070b11',
      edge: '#2f4e6d',
      border: '#1d3247',
      hi: '#294561',
      lo: '#03060a',
      drop: '#101c2a'
    },
    dark: {
      bg: '#0d1520',
      panel: '#142030',
      panel2: '#1c2c40',
      panel3: '#253952',
      sidebar: '#101926',
      topbar: '#121c2a',
      edge: '#3e658c',
      border: '#28425e',
      hi: '#35577a',
      lo: '#080d14',
      drop: '#05080d'
    },
    light: {
      bg: '#edf3fa',
      panel: '#f8fbff',
      panel2: '#deeaf6',
      panel3: '#cdddee',
      sidebar: '#e3eef8',
      topbar: '#edf3fa',
      edge: '#24405c',
      border: '#a8c2dc',
      hi: '#ffffff',
      lo: '#b5cbe0',
      drop: '#5d7b99'
    },
    candy: 'repeating-linear-gradient(90deg, #38bdf8 0 8px, #f8fafc 8px 16px, #2563eb 16px 24px, #e2e8f0 24px 32px)',
    lights: 'repeating-linear-gradient(90deg, #38bdf8 0 6px, transparent 6px 12px, #e0f2fe 12px 18px, transparent 18px 24px, #818cf8 24px 30px, transparent 30px 36px, #f5b82e 36px 42px, transparent 42px 48px)'
  }
};

function safeStorage() {
  if (typeof globalThis.document === 'undefined') return null;
  try { return globalThis.localStorage || null; } catch (_) { return null; }
}

function buildPixelSnowBg(eff, seasonalOn) {
  if (!seasonalOn) return 'none';
  if (eff === 'light') {
    return [
      'radial-gradient(2px 2px at 14% 16%, rgba(36, 64, 92, 0.09) 99%, transparent 100%)',
      'radial-gradient(2px 2px at 42% 28%, rgba(180, 83, 9, 0.08) 99%, transparent 100%)',
      'radial-gradient(2px 2px at 74% 12%, rgba(36, 64, 92, 0.08) 99%, transparent 100%)',
      'radial-gradient(2px 2px at 88% 58%, rgba(36, 64, 92, 0.09) 99%, transparent 100%)',
      'radial-gradient(2px 2px at 26% 74%, rgba(36, 64, 92, 0.08) 99%, transparent 100%)',
      'radial-gradient(2px 2px at 62% 84%, rgba(180, 83, 9, 0.07) 99%, transparent 100%)'
    ].join(',');
  }
  return [
    'radial-gradient(2px 2px at 12% 14%, rgba(255, 250, 240, 0.22) 99%, transparent 100%)',
    'radial-gradient(2px 2px at 34% 26%, rgba(245, 184, 46, 0.20) 99%, transparent 100%)',
    'radial-gradient(2px 2px at 68% 10%, rgba(255, 255, 255, 0.18) 99%, transparent 100%)',
    'radial-gradient(2px 2px at 86% 32%, rgba(125, 211, 252, 0.18) 99%, transparent 100%)',
    'radial-gradient(2px 2px at 22% 68%, rgba(255, 255, 255, 0.14) 99%, transparent 100%)',
    'radial-gradient(2px 2px at 56% 54%, rgba(245, 184, 46, 0.16) 99%, transparent 100%)',
    'radial-gradient(2px 2px at 78% 78%, rgba(255, 250, 240, 0.18) 99%, transparent 100%)',
    'radial-gradient(2px 2px at 92% 88%, rgba(255, 255, 255, 0.14) 99%, transparent 100%)'
  ].join(',');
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
