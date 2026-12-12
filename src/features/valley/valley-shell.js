/**
 * @fileoverview Core lazy bridge for the top-level Study Valley view.
 * Loads dist/study.js on demand when navigating to #valley.
 */
import { clear, el } from '../../ui/dom.js';
import { ensureStudyLoaded, isStudyLoaded } from '../../core/loader.js';

export function renderValleyShellView(ctx) {
  const wrap = el('div', 'stack');

  const mount = () => {
    clear(wrap);
    if (typeof globalThis.__V10_RENDER_VALLEY__ === 'function') {
      wrap.appendChild(globalThis.__V10_RENDER_VALLEY__(ctx));
      return true;
    }
    return false;
  };

  if (!isStudyLoaded() || !mount()) {
    wrap.appendChild(el('div', 'card empty', el('span', { text: 'Loading Study Valley…' })));
    ensureStudyLoaded().then((ok) => {
      if (ok && !ctx.scope?.signal?.aborted) mount();
    });
  }
  return wrap;
}
