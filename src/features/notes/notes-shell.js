/**
 * @fileoverview Core lazy bridge for Notes Workspace & Village Stage (`notes-shell.js`).
 * Keeps full Notes Fast List & Village host logic (~3.2KB gz) inside `dist/study.js`.
 */
import { clear, el } from '../../ui/dom.js';
import { getChunk } from '../../core/chunks.js';
import { getFolioHost } from '../../core/env.js';
import { ensureStudyLoaded, isStudyLoaded } from '../../core/loader.js';

const LS_NOTES_MODE = 'sp_notes_mode';

export function getNotesModePref() {
  try {
    const saved = localStorage.getItem(LS_NOTES_MODE);
    if (saved === 'list' || saved === 'galaxy') return saved;
  } catch (_) {}
  try {
    if (globalThis.matchMedia?.('(max-width: 760px)').matches) return 'list';
  } catch (_) {}
  return 'galaxy';
}

export function setNotesModePref(mode) {
  const next = mode === 'list' ? 'list' : 'galaxy';
  try { localStorage.setItem(LS_NOTES_MODE, next); } catch (_) {}
  if (next === 'list') getFolioHost()?.pause?.();
  return next;
}

export function resetNotesFilterStateLazy() {
  getChunk('study')?.resetNotesFilterState?.();
}

export function renderFastNotesListShell(onToggleGalaxy, ctx = {}) {
  const wrap = el('div', 'stack');
  const mount = () => {
    clear(wrap);
    const fn = getChunk('study')?.renderFastNotesList;
    if (typeof fn === 'function') {
      wrap.appendChild(fn(onToggleGalaxy));
      return true;
    }
    return false;
  };
  if (!isStudyLoaded() || !mount()) {
    wrap.appendChild(el('div', 'card empty', el('span', { text: 'Loading Notes…' })));
    ensureStudyLoaded().then((ok) => {
      if (ok && !ctx.scope?.signal?.aborted) mount();
    });
  }
  return wrap;
}

export async function activateGalaxyStageShell(folioStage) {
  if (!isStudyLoaded() || !getChunk('study')?.activateGalaxyStage) {
    await ensureStudyLoaded();
  }
  return getChunk('study')?.activateGalaxyStage?.(folioStage);
}
