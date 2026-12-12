/**
 * @fileoverview Core lazy bridge for Timetable View.
 * Keeps Timetable UI (~2.7KB gz) inside `dist/study.js` so `dist/core.js` stays < 100KB gz.
 */
import { clear, el } from '../../ui/dom.js';
import { getChunk } from '../../core/chunks.js';
import { ensureStudyLoaded, isStudyLoaded } from '../../core/loader.js';

export function renderTimetableShellView(ctx = {}) {
  const wrap = el('div', 'stack');

  const mount = () => {
    clear(wrap);
    const fn = getChunk('study')?.renderTimetable;
    if (typeof fn === 'function') {
      wrap.appendChild(fn());
      return true;
    }
    return false;
  };

  if (!isStudyLoaded() || !mount()) {
    wrap.appendChild(el('div', 'card empty', el('span', { text: 'Loading Timetable…' })));
    ensureStudyLoaded().then((ok) => {
      if (ok && !ctx.scope?.signal?.aborted) mount();
    });
  }
  return wrap;
}
