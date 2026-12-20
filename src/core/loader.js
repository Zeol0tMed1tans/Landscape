/**
 * @fileoverview Deduplicated lazy JS/CSS chunk loader with ?v= & relay query propagation.
 */
import { getFolioHost, withRelayUrl } from './env.js';
import { getChunk } from './chunks.js';
import { clear, el } from '../ui/dom.js';

const states = new Map();

function loadScriptOnce(key, relPath, isReady) {
  if (isReady()) return Promise.resolve(true);
  if (states.has(key)) return states.get(key);

  const p = new Promise((resolve) => {
    try {
      const ver = globalThis.APP_BUILD ? `?v=${encodeURIComponent(globalThis.APP_BUILD)}` : '';
      const sc = document.createElement('script');
      sc.src = withRelayUrl(relPath + ver);
      sc.async = true;
      sc.onload = () => resolve(true);
      sc.onerror = () => {
        states.delete(key);
        resolve(false);
      };
      document.head.appendChild(sc);
    } catch (_) {
      states.delete(key);
      resolve(false);
    }
  });

  states.set(key, p);
  return p;
}

function loadStylesheetOnce(key, relPath) {
  if (states.has(key)) return states.get(key);
  const p = new Promise((resolve) => {
    try {
      const doc = globalThis.document;
      if (!doc?.head) { resolve(true); return; }
      const existing = Array.from(doc.querySelectorAll?.('link[rel="stylesheet"]') || [])
        .find((ln) => String(ln.getAttribute?.('href') || '').includes(relPath));
      if (existing) { resolve(true); return; }
      const ver = globalThis.APP_BUILD ? `?v=${encodeURIComponent(globalThis.APP_BUILD)}` : '';
      const link = doc.createElement('link');
      link.rel = 'stylesheet';
      link.href = withRelayUrl(relPath + ver);
      link.onload = () => resolve(true);
      link.onerror = () => {
        states.delete(key);
        resolve(false);
      };
      doc.head.appendChild(link);
    } catch (_) {
      states.delete(key);
      resolve(false);
    }
  });
  states.set(key, p);
  return p;
}

export function isStudyLoaded() {
  return Boolean(getChunk('study') || globalThis.__SP_V10_STUDY__);
}

export function ensureStudyLoaded() {
  loadStylesheetOnce('study-css', 'dist/study-tools.css');
  return loadScriptOnce('study', 'dist/study.js', isStudyLoaded);
}

export function ensurePaperCssLoaded() {
  return loadStylesheetOnce('paper-css', 'dist/paper-mode.css');
}

export function withStudy(fn) {
  const s = getChunk('study');
  return s ? Promise.resolve(fn(s)) : ensureStudyLoaded().then((ok) => (ok ? fn(getChunk('study')) : null));
}

export function renderStudySlot(pickNode, ctx) {
  const wrap = el('div', 'stack');
  const mount = () => {
    const s = getChunk('study');
    const node = s ? pickNode(s) : null;
    if (!node) return false;
    clear(wrap);
    wrap.appendChild(node);
    return true;
  };
  if (!isStudyLoaded() || !mount()) {
    wrap.appendChild(el('div', 'card empty', el('span', { text: 'Loading…' })));
    ensureStudyLoaded().then((ok) => {
      if (ok && !ctx?.scope?.signal?.aborted) mount();
    });
  }
  return wrap;
}

export function isNlpLoaded() {
  return Boolean(getChunk('nlp') || globalThis.__LANDSCAPE_NLP__);
}

export function ensureNlpLoaded() {
  return loadScriptOnce('nlp', 'dist/nlp.js', isNlpLoaded);
}

export function isNotesDeskLoaded() {
  return Boolean(getChunk('notes') || globalThis.__LANDSCAPE_NOTES_DESK__);
}

export function ensureNotesDeskLoaded() {
  return Promise.all([
    loadStylesheetOnce('notes_css', 'dist/notes-desk.css'),
    loadScriptOnce('notes_js', 'dist/notes-desk.js', isNotesDeskLoaded)
  ]).then(([, ok]) => {
    const desk = getChunk('notes') || globalThis.__LANDSCAPE_NOTES_DESK__;
    if (ok && desk && !desk.getInstantState?.() && getChunk('core')) {
      desk.init?.(getChunk('core'));
    }
    return Boolean(ok && desk);
  });
}

export function ensureFolioLoaded() {
  return loadScriptOnce('folio', 'folio/folio-bundle.js', () => Boolean(getFolioHost()?.mount));
}

export function scheduleIdlePreload() {
  const idle = globalThis.requestIdleCallback || ((fn) => setTimeout(fn, 200));
  setTimeout(() => {
    idle(() => {
      ensureStudyLoaded().then(() => ensureNlpLoaded());
    });
  }, 1200);
}
