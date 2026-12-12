/**
 * @fileoverview Deduplicated lazy script chunk loader with ?sharecode= propagation.
 */
import { getFolioHost, withRelayUrl } from './env.js';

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

export function isStudyLoaded() {
  return Boolean(globalThis.__SP_V10_STUDY__);
}

export function ensureStudyLoaded() {
  return loadScriptOnce('study', 'dist/study.js', isStudyLoaded);
}

export function ensureFolioLoaded() {
  return loadScriptOnce('folio', 'folio/folio-bundle.js', () => Boolean(getFolioHost()?.mount));
}

export function scheduleIdlePreload() {
  const idle = globalThis.requestIdleCallback || ((fn) => setTimeout(fn, 200));
  setTimeout(() => {
    idle(() => {
      ensureStudyLoaded();
    });
  }, 1200);
}
