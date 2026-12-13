/**
 * @fileoverview Dedicated Lazy Bundle Entry Point (`dist/notes-desk.js`).
 * Exposes Full-Window Official Note Editor, Multi-Window Sync, Shared Pure-DOM
 * Formatting Toolbar, and Hovering Instant Notes Coordinator on `__NOEMA_CHUNKS__.notes`
 * (+ compatibility alias `globalThis.__LANDSCAPE_NOTES_DESK__`).
 */
import { getChunk, registerChunk } from './core/chunks.js';
import { getComputeClient } from './core/compute-client.ts';
import { createInstantNotesManager } from './notes-desk/instant-notes.js';
import { createOfficialNoteController } from './notes-desk/official-note-editor.js';
import { applyMarkdownFormat, renderMarkdownDom } from './notes-desk/markdown-dom.js';
import { evaluateCalcExpression } from './notes-desk/calc-expr.js';
import { extractCalcPrediction, filterAtCandidates } from './notes-desk/note-at-menu.js';
import {
  AT_CATEGORIES,
  executeAtCommand,
  extractAtPrediction,
  filterAtCandidates as kernelFilterAtCandidates,
  parseAtChipToken
} from './at-kernel/registry.ts';

let instantMgr = null;
let officialCtrl = null;
let lastRuntime = null;

function resolveRuntime(runtimeOverride) {
  return runtimeOverride || lastRuntime || getChunk('core') || {};
}

function ensureInitialized(runtimeOverride) {
  const rt = resolveRuntime(runtimeOverride);
  const isStandaloneNote = globalThis.document?.documentElement?.getAttribute?.('data-window-mode') === 'note';
  if (!instantMgr && rt.el && !isStandaloneNote) {
    lastRuntime = rt;
    instantMgr = createInstantNotesManager(rt);
    globalThis.__LANDSCAPE_INSTANT_NOTES__ = instantMgr;
  }
  if (!officialCtrl && rt.el) {
    lastRuntime = rt;
    officialCtrl = createOfficialNoteController(rt, instantMgr);
  }
}

export const NOTES_DESK = {
  version: 'noema-notes-desk-v1',
  init(runtime) {
    if (instantMgr) {
      try { instantMgr.destroy(); } catch (_) {}
      instantMgr = null;
    }
    if (officialCtrl) {
      try { officialCtrl.destroy?.(); } catch (_) {}
      officialCtrl = null;
    }
    const rt = runtime || getChunk('core') || {};
    lastRuntime = rt;
    ensureInitialized(rt);
    return NOTES_DESK;
  },
  openInstantNote() {
    ensureInitialized();
    return instantMgr?.openNew?.() || null;
  },
  openOfficialEditor(opts) {
    ensureInitialized();
    return officialCtrl?.openOfficialEditor?.(opts) || null;
  },
  openNoteWindow(noteId, title) {
    ensureInitialized();
    return officialCtrl?.openNoteWindow?.(noteId, title) || false;
  },
  setOfficialEditorState(open, noteId) {
    ensureInitialized();
    instantMgr?.setOfficialEditorState?.(Boolean(open), noteId || null);
  },
  hasDirtyOfficialNote() {
    return Boolean(officialCtrl?.hasDirtyOfficialNote?.());
  },
  requestCloseDirtyGuard(onProceed) {
    if (!officialCtrl) {
      onProceed?.();
      return;
    }
    officialCtrl.requestCloseDirtyGuard(onProceed);
  },
  flushInstantNotes() {
    instantMgr?.flushAll?.();
  },
  resetInstantNotes() {
    instantMgr?.resetAll?.();
  },
  getInstantState() {
    return instantMgr?.getState?.() || null;
  },
  applyMarkdownFormat,
  renderMarkdownDom,
  filterAtCandidates,
  extractCalcPrediction,
  evaluateCalcExpression,
  atKernel: {
    categories: AT_CATEGORIES,
    filterCandidates: kernelFilterAtCandidates,
    predictLine: extractAtPrediction,
    executeLine: executeAtCommand,
    parseChip: parseAtChipToken
  },
  compute: getComputeClient
};

registerChunk('notes', NOTES_DESK);
globalThis.__LANDSCAPE_NOTES_DESK__ = NOTES_DESK;
