/**
 * @fileoverview Persistent Draggable Hovering Instant Notes Manager (Max 5)
 * & `#notes` / Fairhaven Village Conflict & Parking Coordinator.
 * Auto-saved on every keystroke (`sp.v10.instant_notes.v1`), exempt from unsaved
 * close warnings, pure DOM (zero innerHTML), zero external network calls.
 */
import { createFormattingToolbar } from './markdown-dom.js';
import { attachNoteAtAssistant } from './note-at-menu.js';
import { nt } from './notes-i18n.js';
import { getChunk } from '../core/chunks.js';

export const LS_INSTANT_NOTES = 'sp.v10.instant_notes.v1';
export const MAX_INSTANT_NOTES = 5;

function clampNum(v, minV, maxV) {
  return Math.max(minV, Math.min(maxV, v));
}

function viewportBounds() {
  const vw = Number(globalThis.innerWidth) || 1024;
  const vh = Number(globalThis.innerHeight) || 768;
  return { vw, vh };
}

function broadcastNotesSync(payload) {
  try {
    if (typeof globalThis.BroadcastChannel === 'function') {
      const ch = new globalThis.BroadcastChannel('landscape_notes_bus');
      ch.postMessage(payload);
      ch.close?.();
    }
  } catch (_) {}
}

/**
 * Create the singleton Instant Notes Manager + Conflict Coordinator.
 */
export function createInstantNotesManager(runtime = {}) {
  const { el, clear, icon, createPixelIcon, t, isZh, showToast, storeRef, syncRef, navigate } = runtime;
  let records = [];
  let topZ = 140;
  let parked = false;
  let officialOpen = false;
  let activeOfficialNoteId = null;
  let saveTimer = null;
  let needsFlush = false;
  let layerEl = null;
  let parkedPillEl = null;
  const padEls = new Map();
  const dirtyIds = new Set();
  const deletedIds = new Set();
  const ac = new AbortController();

  function markDirty(recId) {
    needsFlush = true;
    if (recId) {
      dirtyIds.add(recId);
      deletedIds.delete(recId);
    }
  }

  function loadStorageSafe() {
    try {
      const raw = globalThis.localStorage?.getItem?.(LS_INSTANT_NOTES);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed.filter((item) => item && typeof item === 'object' && typeof item.id === 'string');
    } catch (_) {
      try { showToast?.(nt('instant_storage_warn', isZh?.()), 'warn'); } catch (__) {}
      return [];
    }
  }

  function flushAll() {
    if (saveTimer) {
      clearTimeout(saveTimer);
      saveTimer = null;
    }
    if (!needsFlush) return true;
    const payload = JSON.stringify(records);
    try {
      globalThis.localStorage?.setItem?.(LS_INSTANT_NOTES, payload);
      try { (storeRef || globalThis.Store)?.flushDriverNow?.(); } catch (_) {}
      needsFlush = false;
      dirtyIds.clear();
      deletedIds.clear();
      return true;
    } catch (_) {
      // QuotaExceededError recovery: prune oldest closed records (and empty closed ones first)
      for (let attempt = 0; attempt < 8; attempt++) {
        const closed = records
          .filter((r) => !r.open)
          .sort((a, b) => (a.updated || 0) - (b.updated || 0));
        if (!closed.length) break;
        const dropId = closed[0].id;
        records = records.filter((r) => r.id !== dropId);
        try {
          globalThis.localStorage?.setItem?.(LS_INSTANT_NOTES, JSON.stringify(records));
          needsFlush = false;
          dirtyIds.clear();
          deletedIds.clear();
          showToast?.(nt('instant_storage_warn', isZh?.()), 'warn');
          return true;
        } catch (__) {}
      }
      return false;
    }
  }

  function scheduleFlush() {
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      saveTimer = null;
      flushAll();
    }, 120);
  }

  function ensureLayer() {
    if (layerEl && layerEl.parentNode) return layerEl;
    const doc = globalThis.document;
    if (!doc?.body) return null;
    const existing = doc.getElementById?.('instant-notes-layer');
    layerEl = existing || el('div', { id: 'instant-notes-layer', className: 'instant-layer' });
    if (!layerEl.parentNode) doc.body.appendChild(layerEl);
    return layerEl;
  }

  function openList() {
    return records.filter((r) => Boolean(r.open));
  }

  function clampPadRect(rec) {
    const { vw, vh } = viewportBounds();
    const minW = Math.min(300, Math.max(240, vw - 16));
    const maxW = Math.min(640, vw - 16);
    const minH = Math.min(240, Math.max(200, vh - 32));
    const maxH = Math.min(560, vh - 32);
    rec.w = clampNum(Number(rec.w) || 380, minW, Math.max(minW, maxW));
    rec.h = clampNum(Number(rec.h) || 320, minH, Math.max(minH, maxH));
    rec.x = clampNum(Number(rec.x) || 24, 8, Math.max(8, vw - rec.w - 8));
    rec.y = clampNum(Number(rec.y) || 72, 8, Math.max(8, vh - 60));
  }

  function bringToFront(rec) {
    topZ += 1;
    rec.z = topZ;
    for (const [id, elNode] of padEls.entries()) {
      elNode.classList?.toggle?.('is-front', id === rec.id);
    }
    const node = padEls.get(rec.id);
    if (node) node.style.zIndex = String(topZ);
  }

  function promoteToOfficial(recId) {
    const rec = records.find((r) => r.id === recId);
    if (!rec || !storeRef) return null;
    flushAll();
    const now = Date.now();
    const rawBody = String(rec.body || '');
    const title = String(rec.title || '').trim()
      || rawBody.split('\n')[0]?.trim()?.slice(0, 60)
      || (isZh?.() ? '随手笔记' : 'Instant Note');

    let noteId = rec.linkedNoteId || '';
    const existing = noteId ? storeRef.get('folio_note', noteId) : null;
    if (existing && !existing._del) {
      storeRef.put('folio_note', {
        ...existing,
        title,
        body: rawBody,
        updated: now
      });
    } else {
      noteId = `fn_${now.toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
      storeRef.add('folio_note', {
        id: noteId,
        title,
        body: rawBody,
        subjectId: '',
        tags: [],
        starred: false,
        created: now,
        updated: now
      });
    }
    rec.linkedNoteId = noteId;
    rec.title = title;
    rec.updated = now;
    markDirty(rec.id);
    flushAll();
    storeRef.flush?.();
    syncRef?.now?.();
    broadcastNotesSync({ type: 'note-updated', noteId });
    showToast?.(nt('instant_promoted', isZh?.()), 'ok', navigate ? {
      label: isZh?.() ? '前往笔记' : 'Open in Notes',
      onClick: () => navigate('notes')
    } : undefined);
    renderAll();
    return noteId;
  }

  function closePad(recId) {
    const rec = records.find((r) => r.id === recId);
    if (!rec) return;
    rec.open = false;
    rec.updated = Date.now();
    markDirty(rec.id);
    flushAll();
    renderAll();
  }

  function deleteFromHistory(recId) {
    records = records.filter((r) => r.id !== recId);
    dirtyIds.delete(recId);
    deletedIds.add(recId);
    needsFlush = true;
    flushAll();
    renderAll();
  }

  function buildHistoryDrawer(rec, drawerEl, onDone) {
    clear(drawerEl);
    let q = '';
    const qInp = el('input', {
      type: 'search',
      className: 'input',
      placeholder: t?.('notes_search_ph') || 'Search…'
    });
    const listEl = el('div', { className: 'instant-history__list' });

    const drawRows = () => {
      clear(listEl);
      const ql = q.trim().toLowerCase();
      const sorted = records
        .slice()
        .sort((a, b) => (b.updated || 0) - (a.updated || 0))
        .filter((item) => {
          if (!ql) return true;
          return `${item.title || ''} ${item.body || ''}`.toLowerCase().includes(ql);
        });

      if (!sorted.length) {
        listEl.appendChild(el('div', { className: 'cmdk__meta', text: nt('instant_history_empty', isZh?.()) }));
        return;
      }

      for (const item of sorted) {
        const snippet = String(item.body || '').replace(/\s+/g, ' ').trim().slice(0, 64)
          || (isZh?.() ? '(空白)' : '(empty)');
        const stampTxt = item.updated ? new Date(item.updated).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';
        listEl.appendChild(el('div', { className: 'instant-history__row', 'data-testid': `instant-hist-item-${item.id}` },
          el('div', { className: 'instant-history__meta' },
            el('strong', { text: item.title || (isZh?.() ? '无题随手记' : 'Untitled Instant Note') }),
            el('span', { className: 'cmdk__meta', text: `${stampTxt} · ${snippet}` })
          ),
          el('div', { className: 'row' },
            el('button', {
              type: 'button',
              className: 'btn btn--xs btn--soft',
              text: isZh?.() ? '打开' : 'Open',
              onClick: () => {
                if (!item.open) {
                  if (openList().length >= MAX_INSTANT_NOTES && rec) {
                    // Swap current pad cleanly when already at 5
                    rec.open = false;
                    rec.updated = Date.now();
                    markDirty(rec.id);
                  }
                  item.open = true;
                  item.updated = Date.now();
                  clampPadRect(item);
                  bringToFront(item);
                  markDirty(item.id);
                  flushAll();
                } else {
                  bringToFront(item);
                }
                onDone?.();
                renderAll();
              }
            }),
            el('button', {
              type: 'button',
              className: 'btn btn--xs btn--danger',
              'aria-label': t?.('delete') || 'Delete',
              text: '×',
              onClick: () => {
                deleteFromHistory(item.id);
              }
            })
          )
        ));
      }
    };

    qInp.addEventListener('input', () => {
      q = qInp.value;
      drawRows();
    });
    drawerEl.appendChild(qInp);
    drawerEl.appendChild(listEl);
    drawRows();
  }

  function createPadElement(rec) {
    clampPadRect(rec);
    let histOpen = false;
    const pad = el('section', {
      className: 'instant-pad card',
      'data-testid': 'instant-note-pad',
      'data-instant-id': rec.id,
      role: 'region',
      'aria-label': t?.('instant_btn_tip') || nt('instant_btn_tip', isZh?.())
    });
    pad.style.width = `${rec.w}px`;
    pad.style.height = `${rec.h}px`;
    pad.style.transform = `translate3d(${Math.round(rec.x)}px, ${Math.round(rec.y)}px, 0)`;
    pad.style.zIndex = String(rec.z || topZ);

    pad.addEventListener('pointerdown', () => bringToFront(rec));

    const titleInp = el('input', {
      type: 'text',
      className: 'input instant-pad__title',
      'data-testid': 'instant-note-title',
      placeholder: nt('instant_title_ph', isZh?.())
    });
    titleInp.value = rec.title || '';
    titleInp.addEventListener('input', () => {
      rec.title = titleInp.value;
      rec.updated = Date.now();
      markDirty(rec.id);
      scheduleFlush();
    });
    titleInp.addEventListener('blur', () => flushAll());

    const drawerEl = el('div', { className: 'instant-history stack', 'data-testid': 'instant-note-history-drawer' });
    drawerEl.hidden = true;

    const histBtn = el('button', {
      type: 'button',
      className: 'btn btn--xs btn--ghost',
      'data-testid': 'instant-note-history-btn',
      text: nt('instant_history', isZh?.()),
      onClick: () => {
        histOpen = !histOpen;
        drawerEl.hidden = !histOpen;
        histBtn.classList.toggle('is-active', histOpen);
        if (histOpen) buildHistoryDrawer(rec, drawerEl, () => { histOpen = false; drawerEl.hidden = true; });
      }
    });

    const saveOfficialBtn = el('button', {
      type: 'button',
      className: 'btn btn--xs btn--primary mac-menubar__preserve',
      'data-testid': 'instant-note-promote-btn',
      title: nt('instant_save_official', isZh?.()),
      text: nt('instant_preserve_short', isZh?.()),
      onClick: () => promoteToOfficial(rec.id)
    });

    const rulerBtn = el('button', {
      type: 'button',
      className: 'btn btn--xs btn--ghost',
      'data-testid': 'instant-note-ruler-toggle',
      title: nt('instant_ruler_tip', isZh?.()),
      'aria-pressed': String(!rec.hideRuler),
      text: 'Aa'
    });

    const popoutInstantBtn = el('button', {
      type: 'button',
      className: 'mac-winbox mac-winbox--zoom',
      'data-testid': 'instant-note-popout-btn',
      title: isZh?.() ? '在新窗口打开' : 'Open in New Window',
      'aria-label': isZh?.() ? '在新窗口打开' : 'Open in New Window',
      onClick: () => {
        const nid = promoteToOfficial(rec.id);
        if (!nid) return;
        const opener = globalThis.__LANDSCAPE_NOTES_DESK__?.openNoteWindow || getChunk('notes')?.openNoteWindow;
        if (opener) {
          opener(nid, titleInp.value.trim() || rec.title);
        } else {
          globalThis.open?.(`?window=note&noteId=${encodeURIComponent(String(nid))}`, `landscape_note_${String(nid)}`, 'width=960,height=740,resizable=yes,scrollbars=yes');
        }
      }
    }, createPixelIcon ? createPixelIcon('popout', 10) : null);

    const shadeBtn = el('button', {
      type: 'button',
      className: 'mac-winbox mac-winbox--shade',
      'data-testid': 'instant-note-shade-btn',
      'aria-pressed': String(Boolean(rec.shaded)),
      title: nt('instant_shade_tip', isZh?.()),
      'aria-label': nt('instant_shade_tip', isZh?.()),
      text: rec.shaded ? '▭' : '⊟'
    });

    const closeBtn = el('button', {
      type: 'button',
      className: 'mac-winbox mac-winbox--close',
      'data-testid': 'instant-note-close-btn',
      title: t?.('close') || 'Close',
      'aria-label': t?.('close') || 'Close',
      text: '×',
      onClick: () => closePad(rec.id)
    });

    const titleCap = el('div', { className: 'mac-titlebar__capsule' }, titleInp);
    const rightBoxes = el('div', { className: 'mac-titlebar__right' }, shadeBtn, popoutInstantBtn);
    const head = el('div', { className: 'instant-pad__head mac-titlebar', 'data-testid': 'instant-note-drag-handle' },
      closeBtn,
      titleCap,
      rightBoxes
    );

    const menuBar = el('div', { className: 'mac-menubar', 'data-testid': 'instant-note-menubar' },
      el('div', { className: 'mac-menubar__left' }, histBtn, rulerBtn),
      saveOfficialBtn
    );

    // Dragging by header with iframe protection
    head.addEventListener('pointerdown', (e) => {
      if (e.button && e.button !== 0) return;
      if (e.target && (e.target.closest?.('button, input') || e.target === titleInp)) return;
      e.preventDefault?.();
      bringToFront(rec);
      const startX = Number(e.clientX) || 0;
      const startY = Number(e.clientY) || 0;
      const origX = rec.x;
      const origY = rec.y;
      globalThis.document?.body?.classList?.add('is-dragging-instant-note');

      const onMove = (ev) => {
        const { vw, vh } = viewportBounds();
        rec.x = clampNum(origX + ((Number(ev.clientX) || 0) - startX), 8, Math.max(8, vw - rec.w - 8));
        rec.y = clampNum(origY + ((Number(ev.clientY) || 0) - startY), 8, Math.max(8, vh - 60));
        pad.style.transform = `translate3d(${Math.round(rec.x)}px, ${Math.round(rec.y)}px, 0)`;
      };
      const stopDrag = () => {
        globalThis.document?.body?.classList?.remove('is-dragging-instant-note');
        globalThis.document?.removeEventListener('pointermove', onMove);
        globalThis.document?.removeEventListener('pointerup', stopDrag);
        globalThis.document?.removeEventListener('pointercancel', stopDrag);
        rec.updated = Date.now();
        markDirty(rec.id);
        flushAll();
      };
      globalThis.document?.addEventListener('pointermove', onMove);
      globalThis.document?.addEventListener('pointerup', stopDrag);
      globalThis.document?.addEventListener('pointercancel', stopDrag);
    });

    const textarea = el('textarea', {
      className: 'textarea instant-pad__editor',
      'data-testid': 'instant-note-body',
      placeholder: isZh?.() ? '随时记录灵感（实时自动保存）…' : 'Jot anything — always auto-saved…'
    });
    textarea.value = rec.body || '';

    const statusLeft = el('span', { className: 'mac-statusbar__txt' });
    const statusRight = el('span', { className: 'mac-statusbar__hint', text: nt('instant_at_hint', isZh?.()) });
    const statusBar = el('div', { className: 'mac-statusbar', 'data-testid': 'instant-note-statusbar' },
      statusLeft,
      statusRight
    );
    const updateStatusBar = () => {
      const charCount = String(textarea.value || '').replace(/\s+/g, '').length;
      const savedLbl = nt('instant_autosaved', isZh?.());
      statusLeft.textContent = `${savedLbl} · ${charCount}c`;
    };
    updateStatusBar();

    textarea.addEventListener('input', () => {
      rec.body = textarea.value;
      rec.updated = Date.now();
      updateStatusBar();
      markDirty(rec.id);
      scheduleFlush();
    });
    textarea.addEventListener('blur', () => flushAll());

    const previewEl = el('div', { className: 'note-md instant-pad__preview', 'data-testid': 'instant-note-preview' });
    previewEl.hidden = true;

    const editorWrap = el('div', { className: 'note-editor-wrap instant-pad__editor-wrap' }, textarea);
    let atAssistant = null;
    const toolbar = createFormattingToolbar({
      el,
      clear,
      isZh,
      storeRef,
      textarea,
      previewEl,
      onTogglePreview: (pv) => {
        editorWrap.hidden = Boolean(pv) || Boolean(rec.shaded);
        if (pv) atAssistant?.hide?.();
      }
    });
    toolbar.el.hidden = Boolean(rec.hideRuler);
    atAssistant = attachNoteAtAssistant({
      textarea,
      editorWrap,
      toolbarEl: toolbar.el,
      storeRef,
      syncRef,
      getU: runtime.getU,
      showToast,
      noteId: () => rec.linkedNoteId || rec.id,
      getSubjectId: () => '',
      getNoteTitle: () => titleInp.value.trim() || rec.title,
      onApplyText: (applyFn) => {
        const res = applyFn(String(rec.body || ''));
        if (!res) return;
        rec.body = res.next;
        rec.updated = Date.now();
        markDirty(rec.id);
        flushAll();
        renderAll();
      },
      el,
      clear,
      isZh,
      ac
    });

    const resizeGrip = el('div', {
      className: 'instant-pad__resize',
      'aria-hidden': 'true',
      title: 'Resize'
    });
    resizeGrip.addEventListener('pointerdown', (e) => {
      if (e.button && e.button !== 0) return;
      e.preventDefault?.();
      e.stopPropagation?.();
      bringToFront(rec);
      const startX = Number(e.clientX) || 0;
      const startY = Number(e.clientY) || 0;
      const origW = rec.w;
      const origH = rec.h;
      globalThis.document?.body?.classList?.add('is-dragging-instant-note');

      const onMove = (ev) => {
        const { vw, vh } = viewportBounds();
        rec.w = clampNum(origW + ((Number(ev.clientX) || 0) - startX), 300, Math.min(640, vw - 16));
        rec.h = clampNum(origH + ((Number(ev.clientY) || 0) - startY), 240, Math.min(560, vh - 32));
        pad.style.width = `${Math.round(rec.w)}px`;
        if (!rec.shaded) pad.style.height = `${Math.round(rec.h)}px`;
      };
      const stopResize = () => {
        globalThis.document?.body?.classList?.remove('is-dragging-instant-note');
        globalThis.document?.removeEventListener('pointermove', onMove);
        globalThis.document?.removeEventListener('pointerup', stopResize);
        globalThis.document?.removeEventListener('pointercancel', stopResize);
        rec.updated = Date.now();
        markDirty(rec.id);
        flushAll();
      };
      globalThis.document?.addEventListener('pointermove', onMove);
      globalThis.document?.addEventListener('pointerup', stopResize);
      globalThis.document?.addEventListener('pointercancel', stopResize);
    });

    const applyShadeState = () => {
      const sh = Boolean(rec.shaded);
      pad.classList?.toggle?.('is-shaded', sh);
      pad.style.height = sh ? 'auto' : `${Math.round(rec.h)}px`;
      shadeBtn.setAttribute('aria-pressed', String(sh));
      shadeBtn.textContent = sh ? '▭' : '⊟';
      menuBar.hidden = sh;
      drawerEl.hidden = sh || !histOpen;
      toolbar.el.hidden = sh || Boolean(rec.hideRuler);
      const pv = toolbar.isPreview();
      editorWrap.hidden = sh || pv;
      previewEl.hidden = sh || !pv;
      statusBar.hidden = sh;
      resizeGrip.hidden = sh;
    };

    const toggleShade = () => {
      rec.shaded = !rec.shaded;
      applyShadeState();
      rec.updated = Date.now();
      markDirty(rec.id);
      flushAll();
    };

    shadeBtn.addEventListener('click', toggleShade);
    head.addEventListener('dblclick', (e) => {
      if (e.target && (e.target.closest?.('button, input') || e.target === titleInp)) return;
      toggleShade();
    });

    rulerBtn.addEventListener('click', () => {
      rec.hideRuler = !rec.hideRuler;
      rulerBtn.setAttribute('aria-pressed', String(!rec.hideRuler));
      toolbar.el.hidden = Boolean(rec.shaded) || Boolean(rec.hideRuler);
      rec.updated = Date.now();
      markDirty(rec.id);
      flushAll();
    });

    pad.appendChild(head);
    pad.appendChild(menuBar);
    pad.appendChild(drawerEl);
    pad.appendChild(toolbar.el);
    pad.appendChild(editorWrap);
    pad.appendChild(previewEl);
    pad.appendChild(statusBar);
    pad.appendChild(resizeGrip);
    applyShadeState();
    return pad;
  }

  function renderParkedPill(layer, openCount) {
    if (parkedPillEl && parkedPillEl.parentNode) {
      parkedPillEl.parentNode.removeChild(parkedPillEl);
    }
    parkedPillEl = null;
    if (!parked || openCount === 0) return;
    parkedPillEl = el('div', {
      className: 'instant-parked-pill card',
      'data-testid': 'instant-notes-parked-pill'
    },
      createPixelIcon ? createPixelIcon('instantNote', 16) : null,
      el('span', {
        className: 'cmdk__meta',
        text: nt('instant_parked_msg', isZh?.(), { n: openCount })
      }),
      el('button', {
        type: 'button',
        className: 'btn btn--xs btn--soft',
        'data-testid': 'instant-notes-restore-btn',
        text: nt('instant_restore', isZh?.()),
        onClick: () => restoreParked()
      })
    );
    layer.appendChild(parkedPillEl);
  }

  function renderAll() {
    const layer = ensureLayer();
    if (!layer) return;
    clear(layer);
    padEls.clear();
    const active = openList();
    if (parked) {
      renderParkedPill(layer, active.length);
      return;
    }
    let frontId = '';
    let maxZ = -Infinity;
    for (const rec of active) {
      if ((rec.z || 0) >= maxZ) {
        maxZ = rec.z || 0;
        frontId = rec.id;
      }
    }
    for (const rec of active) {
      const node = createPadElement(rec);
      if (rec.id === frontId) node.classList?.add?.('is-front');
      padEls.set(rec.id, node);
      layer.appendChild(node);
    }
  }

  function openNew() {
    if (parked) {
      parked = false;
      renderAll();
    }
    const active = openList();
    if (active.length >= MAX_INSTANT_NOTES) {
      const highest = active.slice().sort((a, b) => (b.z || 0) - (a.z || 0))[0];
      if (highest) {
        bringToFront(highest);
        padEls.get(highest.id)?.querySelector?.('textarea')?.focus?.();
      }
      showToast?.(nt('instant_max5_warn', isZh?.()), 'warn');
      return null;
    }
    const now = Date.now();
    const offset = active.length * 26;
    const { vw } = viewportBounds();
    const w = Math.min(440, Math.max(280, vw - 24));
    const x = Math.max(12, Math.min(vw - w - 12, Math.round((vw - w) * 0.5) + offset));
    const y = 76 + offset;
    topZ += 1;
    const rec = {
      id: `in_${now.toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      title: '',
      body: '',
      x,
      y,
      w,
      h: 360,
      z: topZ,
      open: true,
      linkedNoteId: '',
      created: now,
      updated: now
    };
    clampPadRect(rec);
    records.push(rec);
    markDirty(rec.id);
    flushAll();
    renderAll();
    const createdPad = padEls.get(rec.id);
    createdPad?.querySelector?.('textarea')?.focus?.();
    return rec;
  }

  function openById(recId) {
    const rec = records.find((r) => r.id === recId);
    if (!rec) return false;
    if (!rec.open) {
      if (openList().length >= MAX_INSTANT_NOTES) {
        showToast?.(nt('instant_max5_warn', isZh?.()), 'warn');
        return false;
      }
      rec.open = true;
      rec.updated = Date.now();
      markDirty(rec.id);
    }
    parked = false;
    bringToFront(rec);
    flushAll();
    renderAll();
    return true;
  }

  function setOfficialEditorState(isOpen, noteId = null) {
    officialOpen = Boolean(isOpen);
    activeOfficialNoteId = isOpen ? (noteId || null) : null;
    try {
      flushAll();
      const hasOpen = openList().length > 0;
      if (officialOpen && hasOpen) {
        parked = true;
        renderAll();
      } else if (!officialOpen && parked) {
        parked = false;
        renderAll();
      }
    } catch (_) {}
  }

  function restoreParked() {
    parked = false;
    renderAll();
  }

  function checkLinkedConflict(noteId, officialNote) {
    if (!noteId) return null;
    const hit = records.find((r) => r.linkedNoteId === noteId && String(r.body || '').trim().length > 0);
    if (!hit) return null;
    const instBody = String(hit.body || '').trim();
    const offBody = String(officialNote?.body || '').trim();
    if (instBody === offBody) return null;
    return {
      instantId: hit.id,
      title: hit.title || '',
      body: hit.body || '',
      updated: hit.updated || 0
    };
  }

  // Initialize from localStorage + register safe flush lifecycle hooks
  records = loadStorageSafe();
  for (const r of records) {
    if (r.z && r.z > topZ) topZ = r.z;
  }
  if (openList().length > 0) {
    renderAll();
  }

  const safeFlushHandler = () => {
    globalThis.document?.body?.classList?.remove('is-dragging-instant-note');
    flushAll();
  };
  const onStorage = (e) => {
    if (!e || e.key !== LS_INSTANT_NOTES) return;
    let incoming = [];
    try {
      if (e.newValue) {
        const parsed = JSON.parse(e.newValue);
        if (Array.isArray(parsed)) {
          incoming = parsed.filter((item) => item && typeof item === 'object' && typeof item.id === 'string');
        }
      }
    } catch (_) {
      return;
    }
    const mergedMap = new Map();
    for (const item of incoming) {
      if (!deletedIds.has(item.id)) mergedMap.set(item.id, item);
    }
    if (needsFlush) {
      for (const localRec of records) {
        if (!dirtyIds.has(localRec.id)) continue;
        const ext = mergedMap.get(localRec.id);
        if (!ext || (localRec.updated || 0) >= (ext.updated || 0)) {
          mergedMap.set(localRec.id, localRec);
        }
      }
    }
    records = Array.from(mergedMap.values());
    for (const r of records) {
      if (r.z && r.z > topZ) topZ = r.z;
    }
    renderAll();
  };
  globalThis.addEventListener?.('storage', onStorage, { signal: ac.signal });
  globalThis.addEventListener?.('pagehide', safeFlushHandler, { signal: ac.signal });
  globalThis.document?.addEventListener?.('visibilitychange', () => {
    if (globalThis.document?.visibilityState === 'hidden') flushAll();
  }, { signal: ac.signal });

  function resetAll() {
    if (saveTimer) {
      clearTimeout(saveTimer);
      saveTimer = null;
    }
    records = [];
    parked = false;
    needsFlush = false;
    dirtyIds.clear();
    deletedIds.clear();
    try { globalThis.localStorage?.removeItem?.(LS_INSTANT_NOTES); } catch (_) {}
    renderAll();
  }

  function destroy() {
    flushAll();
    ac.abort();
    if (layerEl && layerEl.parentNode) layerEl.parentNode.removeChild(layerEl);
    layerEl = null;
    padEls.clear();
  }

  return {
    openNew,
    openById,
    flushAll,
    resetAll,
    promoteToOfficial,
    closePad,
    deleteFromHistory,
    setOfficialEditorState,
    restoreParked,
    checkLinkedConflict,
    destroy,
    getState: () => ({
      total: records.length,
      openCount: openList().length,
      parked,
      officialOpen,
      activeOfficialNoteId,
      records: records.map((r) => ({ ...r }))
    })
  };
}
