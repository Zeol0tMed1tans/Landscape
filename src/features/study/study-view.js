/**
 * @fileoverview Core lazy bridge for Study Hub & Studios.
 * Loads dist/study.js on demand when navigating to Study.
 */
import { clear, el } from '../../ui/dom.js';
import { getChunk } from '../../core/chunks.js';
import { ensureStudyLoaded, isStudyLoaded } from '../../core/loader.js';

export function renderStudyShellView(ctx) {
  const wrap = el('div', 'stack');

  const mount = () => {
    clear(wrap);
    const fn = getChunk('study')?.renderStudy;
    if (typeof fn === 'function') {
      wrap.appendChild(fn(ctx));
      return true;
    }
    return false;
  };

  if (!isStudyLoaded() || !mount()) {
    wrap.appendChild(el('div', 'card empty', el('span', { text: 'Loading Study Studios…' })));
    ensureStudyLoaded().then((ok) => {
      if (ok && !ctx.scope?.signal?.aborted) mount();
    });
  }
  return wrap;
}
