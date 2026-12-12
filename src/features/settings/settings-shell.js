/**
 * @fileoverview Core lazy bridge for Settings View & Subjects Manager.
 * Keeps Settings (~3.8KB gz) inside `dist/study.js` so `dist/core.js` stays < 100KB gz.
 */
import { clear, el } from '../../ui/dom.js';
import { getChunk } from '../../core/chunks.js';
import { ensureStudyLoaded, isStudyLoaded } from '../../core/loader.js';

export function renderSettingsShellView(onGlobalRefresh, ctx = {}) {
  const wrap = el('div', 'stack');

  const mount = () => {
    clear(wrap);
    const fn = getChunk('study')?.renderSettings;
    if (typeof fn === 'function') {
      wrap.appendChild(fn(onGlobalRefresh));
      return true;
    }
    return false;
  };

  if (!isStudyLoaded() || !mount()) {
    wrap.appendChild(el('div', 'card empty', el('span', { text: 'Loading Settings…' })));
    ensureStudyLoaded().then((ok) => {
      if (ok && !ctx.scope?.signal?.aborted) mount();
    });
  }
  return wrap;
}

export function openSubjectsManagerLazy(onDone) {
  const fn = getChunk('study')?.openSubjectsManager;
  if (typeof fn === 'function') {
    fn(onDone);
    return;
  }
  ensureStudyLoaded().then((ok) => {
    if (ok) getChunk('study')?.openSubjectsManager?.(onDone);
  });
}
