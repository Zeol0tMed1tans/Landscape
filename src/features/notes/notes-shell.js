/**
 * @fileoverview Core lazy bridge for Notes Workspace & Village Stage (`notes-shell.js`).
 * Keeps full Notes Fast List & Village host logic (~3.2KB gz) inside `dist/study.js`.
 */
import { getChunk } from '../../core/chunks.js';
import { getFolioHost } from '../../core/env.js';
import { ensureStudyLoaded, isStudyLoaded, renderStudySlot } from '../../core/loader.js';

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
  return renderStudySlot((s) => s.renderFastNotesList?.(onToggleGalaxy), ctx, 'Notes');
}

export async function activateGalaxyStageShell(folioStage) {
  if (!isStudyLoaded() || !getChunk('study')?.activateGalaxyStage) {
    await ensureStudyLoaded();
  }
  return getChunk('study')?.activateGalaxyStage?.(folioStage);
}
