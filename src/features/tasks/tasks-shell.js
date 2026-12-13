/**
 * @fileoverview Core lazy bridge for the #tasks view.
 * Loads dist/study.js on demand so dist/core.js stays strictly < 97 KB gz.
 */
import { clear, el } from '../../ui/dom.js';
import { getChunk } from '../../core/chunks.js';
import { ensureStudyLoaded, isStudyLoaded } from '../../core/loader.js';

export function resetTasksViewStateLazy() {
  getChunk('study')?.resetTasksViewState?.();
}

export function renderTasksShellView(ctx) {
  const wrap = el('div', 'stack');

  const mount = () => {
    clear(wrap);
    const fn = getChunk('study')?.renderTasks;
    if (typeof fn === 'function') {
      wrap.appendChild(fn(ctx));
      return true;
    }
    return false;
  };

  if (!isStudyLoaded() || !mount()) {
    wrap.appendChild(el('div', 'card empty', el('span', { text: 'Loading Tasks…' })));
    ensureStudyLoaded().then((ok) => {
      if (ok && !ctx.scope?.signal?.aborted) mount();
    });
  }
  return wrap;
}
