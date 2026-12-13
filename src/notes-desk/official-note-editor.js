/**
 * @fileoverview Full-Window Official Note Editor, 3-Choice Unsaved Close Guard,
 * Instant-Note Conflict Banner, and Multi-Window Tauri/Browser Sync.
 * Pure DOM (zero innerHTML), zero core static imports.
 */
import { createFormattingToolbar } from './markdown-dom.js';
import { attachNoteAtAssistant } from './note-at-menu.js';
import { nt } from './notes-i18n.js';
import { syncExtractedCardsToStore } from '../fsrs/note-extractor.ts';

function broadcastNotesEvent(payload) {
  try {
    if (typeof globalThis.BroadcastChannel === 'function') {
      const ch = new globalThis.BroadcastChannel('landscape_notes_bus');
      ch.postMessage(payload);
      ch.close?.();
    }
  } catch (_) {}
}

function setTauriWindowDirty(dirty) {
  try {
    const inv = globalThis.__TAURI_INTERNALS__?.invoke;
    if (typeof inv === 'function') {
      inv('set_window_dirty', { dirty: Boolean(dirty || globalThis.__V10_VILLAGE_NOTE_DIRTY__) }).catch(() => {});
    }
  } catch (_) {}
}

function forceCloseTauriWindow() {
  try {
    const inv = globalThis.__TAURI_INTERNALS__?.invoke;
    if (typeof inv === 'function') {
      inv('force_close_window', {}).catch(() => {});
      return;
    }
  } catch (_) {}
  try { globalThis.close?.(); } catch (_) {}
  setTimeout(() => {
    try {
      if (!globalThis.closed && globalThis.location) {
        globalThis.location.replace(`${globalThis.location.pathname}#notes`);
      }
    } catch (_) {}
  }, 80);
}

function resolveSubjectMetaSafe(storeRef, sid) {
  if (!sid || !storeRef) return null;
  const raw = String(sid);
  if (raw.startsWith('ps_')) {
    const pid = raw.slice(3);
    const sub = storeRef.subjectById?.(pid);
    if (sub) return { id: raw, name: storeRef.subjectName(pid) };
  }
  const fSub = storeRef.get?.('folio_subject', raw);
  if (fSub && !fSub._del) return { id: fSub.id, name: fSub.name };
  const direct = storeRef.subjectById?.(raw);
  if (direct) return { id: `ps_${direct.id}`, name: storeRef.subjectName(direct.id) };
  return null;
}

/**
 * Create controller for Full-Window Official Notes + Windowalization + Close Guard.
 */
export function createOfficialNoteController(runtime = {}, instantMgr = null) {
  const { el, clear, icon, createPixelIcon, t, isZh, showToast, openDialog, storeRef, syncRef, refresh } = runtime;
  let activeSession = null;
  let bus = null;

  // Listen to sibling windows saving notes
  try {
    if (typeof globalThis.BroadcastChannel === 'function') {
      bus = new globalThis.BroadcastChannel('landscape_notes_bus');
      bus.addEventListener('message', (ev) => {
        if (ev?.data?.type === 'note-updated' && storeRef?._mergeOtherTab) {
          try {
            const raw = globalThis.localStorage?.getItem?.(storeRef?.STORAGE_KEY || 'landscape.data.v1');
            if (raw) {
              storeRef._mergeOtherTab(raw);
              if (globalThis.document?.documentElement?.getAttribute?.('data-window-mode') !== 'note') {
                syncRef?.now?.();
              }
              refresh?.();
            }
          } catch (_) {}
        }
      });
    }
  } catch (_) {}

  function closeGuardModal(onSaveChoice, onDiscardChoice) {
    if (typeof openDialog === 'function') {
      openDialog({
        title: nt('note_unsaved_title', isZh?.()),
        body: el('div', { 'data-testid': 'note-unsaved-guard' },
          el('p', { text: nt('note_unsaved_msg', isZh?.()) })
        ),
        size: 'sm',
        actions: [
          {
            label: t?.('cancel') || 'Leave As Is',
            kind: 'ghost',
            onClick: () => true
          },
          {
            label: nt('note_dont_save', isZh?.()),
            kind: 'danger',
            onClick: () => {
              onDiscardChoice?.();
              return true;
            }
          },
          {
            label: t?.('save') || 'Preserve',
            kind: 'primary',
            submit: true,
            onClick: () => onSaveChoice?.() !== false
          }
        ]
      });
      // Decorate guard action buttons cleanly with predictable testids
      const doc = globalThis.document;
      let p = doc?.querySelector?.('[data-testid="note-unsaved-guard"]')?.parentNode;
      while (p && !p.classList?.contains('dlg')) p = p.parentNode;
      const foot = Array.from(p?.children || []).find((ch) => ch.classList?.contains('dlg__foot'));
      if (foot) {
        const btns = Array.from(foot.children || []);
        if (btns[0]) btns[0].setAttribute('data-testid', 'note-guard-cancel');
        if (btns[1]) btns[1].setAttribute('data-testid', 'note-guard-discard');
        if (btns[2]) btns[2].setAttribute('data-testid', 'note-guard-save');
      }
      return;
    }

    // Headless fallback guard container if openDialog unavailable
    const host = globalThis.document?.getElementById?.('modalRoot') || globalThis.document?.body;
    if (!host) { onDiscardChoice?.(); return; }
    const wrap = el('div', { className: 'modal-backdrop', 'data-testid': 'note-unsaved-guard' },
      el('div', { className: 'dlg dlg--sm' },
        el('div', { className: 'dlg__head' }, el('h3', { className: 'dlg__title', text: nt('note_unsaved_title', isZh?.()) })),
        el('div', { className: 'dlg__body' }, el('p', { text: nt('note_unsaved_msg', isZh?.()) })),
        el('div', { className: 'dlg__foot' },
          el('button', { type: 'button', className: 'btn btn--sm btn--ghost', 'data-testid': 'note-guard-cancel', text: t?.('cancel') || 'Leave As Is', onClick: () => wrap.remove?.() }),
          el('button', { type: 'button', className: 'btn btn--sm btn--danger', 'data-testid': 'note-guard-discard', text: nt('note_dont_save', isZh?.()), onClick: () => { wrap.remove?.(); onDiscardChoice?.(); } }),
          el('button', { type: 'button', className: 'btn btn--sm btn--primary', 'data-testid': 'note-guard-save', text: t?.('save') || 'Preserve', onClick: () => { wrap.remove?.(); onSaveChoice?.(); } })
        )
      )
    );
    host.appendChild(wrap);
  }

  function hasDirtyOfficialNote() {
    return Boolean(activeSession && activeSession.isDirty());
  }

  function requestCloseDirtyGuard(onProceed) {
    if (!activeSession || !activeSession.isDirty()) {
      onProceed?.();
      return;
    }
    closeGuardModal(
      () => {
        if (!activeSession?.save()) return true;
        activeSession?.destroy(true);
        onProceed?.();
        return true;
      },
      () => {
        activeSession?.destroy(true);
        onProceed?.();
      }
    );
  }

  function openOfficialEditor(opts = {}) {
    if (activeSession) {
      if (activeSession.isDirty()) {
        requestCloseDirtyGuard(() => openOfficialEditor(opts));
        return activeSession;
      }
      activeSession.destroy(false);
    }

    const existing = opts.existing || (opts.noteId ? storeRef?.get?.('folio_note', opts.noteId) : null);
    if (opts.noteId && (!existing || existing._del) && !opts.allowEmpty) {
      instantMgr?.setOfficialEditorState?.(false, null);
      return null;
    }
    const isNew = !existing;
    const note = existing || {
      title: '',
      body: '',
      subjectId: opts.defaultSubjectId || '',
      tags: [],
      starred: false
    };
    const standalone = Boolean(opts.standalone);
    const activeNoteId = existing?.id || opts.noteId || null;

    instantMgr?.setOfficialEditorState?.(true, activeNoteId);

    const rootHost = globalThis.document?.getElementById?.('modalRoot') || globalThis.document?.body;
    if (!rootHost) return null;

    const ac = new AbortController();
    const wrap = el('div', {
      className: `note-desk${standalone ? ' note-desk--standalone' : ''}`,
      'data-testid': 'official-note-desk',
      role: 'dialog',
      'aria-modal': 'true',
      'aria-label': note.title || t?.('nav_notes') || 'Notes'
    });

    const titleInp = el('input', {
      type: 'text',
      className: 'input note-desk__title',
      'data-testid': 'note-desk-title',
      placeholder: t?.('title_label') || 'Title'
    });
    titleInp.value = note.title || '';

    let starred = Boolean(note.starred);
    const starBtn = el('button', {
      type: 'button',
      className: `btn btn--xs ${starred ? 'btn--primary' : 'btn--ghost'}`,
      'data-testid': 'note-desk-star',
      'aria-pressed': String(starred),
      text: `★ ${t?.('notes_starred') || 'Starred'}`
    });

    const subjSel = el('select', { className: 'select', 'data-testid': 'note-desk-subject' },
      el('option', { value: '', text: t?.('unfiled') || 'General' }),
      ...(storeRef?.activeSubjects?.() || []).map((s) => el('option', { value: `ps_${s.id}`, text: storeRef.subjectName(s.id) }))
    );
    if (note.subjectId && !Array.from(subjSel.options || []).some((o) => o.value === note.subjectId)) {
      const meta = resolveSubjectMetaSafe(storeRef, note.subjectId);
      if (meta) subjSel.appendChild(el('option', { value: meta.id, text: meta.name }));
    }
    subjSel.value = note.subjectId || '';

    const tagsInp = el('input', {
      type: 'text',
      className: 'input',
      'data-testid': 'note-desk-tags',
      placeholder: nt('note_tags_ph', isZh?.())
    });
    tagsInp.value = Array.isArray(note.tags) ? note.tags.join(', ') : '';

    const bodyArea = el('textarea', {
      className: 'textarea note-desk__editor',
      'data-testid': 'note-desk-body',
      placeholder: t?.('notes_body') || 'Notes'
    });
    bodyArea.value = note.body || '';

    const previewEl = el('div', {
      className: 'note-md note-desk__preview',
      'data-testid': 'note-desk-preview'
    });
    previewEl.hidden = true;

    const charsEl = el('span', { className: 'cmdk__meta mono', 'data-testid': 'note-desk-chars' });
    const statusBadge = el('span', { className: 'chip', 'data-testid': 'note-desk-dirty', text: nt('note_saved_badge', isZh?.()) });

    const takeSnapshot = () => JSON.stringify({
      title: titleInp.value.trim(),
      body: bodyArea.value,
      subjectId: subjSel.value || '',
      tags: tagsInp.value.split(',').map((x) => x.trim()).filter(Boolean),
      starred
    });
    let cleanSnap = takeSnapshot();
    let currentExisting = existing;

    const isDirty = () => takeSnapshot() !== cleanSnap;

    const updateStatus = () => {
      const len = bodyArea.value.replace(/\s+/g, '').length;
      charsEl.textContent = isZh?.() ? `${len} 字符` : `${len} chars`;
      const dirtyNow = isDirty();
      statusBadge.textContent = dirtyNow ? nt('note_dirty', isZh?.()) : nt('note_saved_badge', isZh?.());
      statusBadge.classList.toggle('chip--danger', dirtyNow);
      setTauriWindowDirty(dirtyNow);
    };

    starBtn.addEventListener('click', () => {
      starred = !starred;
      starBtn.className = `btn btn--xs ${starred ? 'btn--primary' : 'btn--ghost'}`;
      starBtn.setAttribute('aria-pressed', String(starred));
      updateStatus();
    });
    titleInp.addEventListener('input', updateStatus);
    subjSel.addEventListener('change', updateStatus);
    tagsInp.addEventListener('input', updateStatus);
    bodyArea.addEventListener('input', updateStatus);

    const editorWrap = el('div', { className: 'note-editor-wrap note-desk__editor-wrap' }, bodyArea);
    let atAssistant = null;
    const toolbar = createFormattingToolbar({
      el,
      clear,
      isZh,
      storeRef,
      textarea: bodyArea,
      previewEl,
      onTogglePreview: (pv) => {
        editorWrap.hidden = Boolean(pv);
        if (pv) atAssistant?.hide?.();
      }
    });
    atAssistant = attachNoteAtAssistant({
      textarea: bodyArea,
      editorWrap,
      toolbarEl: toolbar.el,
      storeRef,
      syncRef,
      getU: runtime.getU,
      showToast,
      noteId: () => currentExisting?.id || activeNoteId,
      getSubjectId: () => subjSel.value || '',
      getNoteTitle: () => titleInp.value.trim(),
      el,
      clear,
      isZh,
      ac
    });

    // Conflict banner if linked Instant Note has divergent body
    let conflictBox = null;
    const conflict = instantMgr?.checkLinkedConflict?.(activeNoteId, note);
    if (conflict) {
      conflictBox = el('div', { className: 'note-conflict row row--between row--wrap', 'data-testid': 'note-conflict-banner' },
        el('span', { className: 'cmdk__meta', text: nt('note_conflict_msg', isZh?.()) }),
        el('div', { className: 'row' },
          el('button', {
            type: 'button',
            className: 'btn btn--xs btn--primary',
            'data-testid': 'note-conflict-load',
            text: nt('note_load_instant', isZh?.()),
            onClick: () => {
              bodyArea.value = conflict.body;
              if (conflict.title && !titleInp.value.trim()) titleInp.value = conflict.title;
              updateStatus();
              conflictBox?.remove?.();
            }
          }),
          el('button', {
            type: 'button',
            className: 'btn btn--xs btn--ghost',
            'data-testid': 'note-conflict-keep',
            text: nt('note_keep_official', isZh?.()),
            onClick: () => conflictBox?.remove?.()
          })
        )
      );
    }

    const doSave = () => {
      const cleanTitle = titleInp.value.trim();
      const rawBody = bodyArea.value;
      if (!cleanTitle && !rawBody.trim()) {
        showToast?.(t?.('task_title_req') || 'Please enter a title.', 'warn');
        titleInp.focus?.();
        return false;
      }
      const tags = tagsInp.value.split(',').map((x) => x.trim()).filter(Boolean).slice(0, 20);
      const now = Date.now();
      let savedId = currentExisting?.id || '';
      const resolvedTitle = cleanTitle || rawBody.trim().split('\n')[0].slice(0, 60) || 'Untitled';
      if (!currentExisting) {
        savedId = `fn_${now.toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
        currentExisting = {
          id: savedId,
          title: resolvedTitle,
          body: rawBody,
          subjectId: subjSel.value || '',
          tags,
          starred,
          created: now,
          updated: now
        };
        storeRef?.add?.('folio_note', currentExisting);
      } else {
        const updatedObj = {
          ...currentExisting,
          title: resolvedTitle,
          body: rawBody,
          subjectId: subjSel.value || '',
          tags,
          starred,
          updated: now
        };
        storeRef?.put?.('folio_note', updatedObj);
        currentExisting = updatedObj;
        savedId = updatedObj.id;
      }
      storeRef?.flush?.();
      syncRef?.now?.();
      broadcastNotesEvent({ type: 'note-updated', noteId: savedId });
      titleInp.value = resolvedTitle;
      if (popoutBtn) popoutBtn.hidden = false;
      if (delBtn) delBtn.hidden = false;
      cleanSnap = takeSnapshot();
      updateStatus();
      showToast?.(t?.('toast_saved') || 'Saved', 'ok');
      opts.onSaved?.(currentExisting);
      return true;
    };

    const destroySession = (keepInstantRestore = true) => {
      ac.abort();
      setTauriWindowDirty(false);
      if (wrap.parentNode) wrap.parentNode.removeChild(wrap);
      activeSession = null;
      if (keepInstantRestore) instantMgr?.setOfficialEditorState?.(false, null);
      opts.onClosed?.();
      if (standalone) forceCloseTauriWindow();
    };

    const requestClose = () => {
      if (!isDirty()) {
        destroySession(true);
        return;
      }
      closeGuardModal(
        () => {
          if (!doSave()) return true;
          destroySession(true);
          return true;
        },
        () => {
          destroySession(true);
        }
      );
    };

    const closeBtn = el('button', {
      type: 'button',
      className: 'btn btn--xs btn--soft',
      'data-testid': 'note-desk-close',
      text: standalone ? (t?.('close') || 'Close') : `← ${t?.('nav_notes') || 'Notes'}`,
      onClick: requestClose
    });

    const popoutBtn = !standalone ? el('button', {
      type: 'button',
      className: 'btn btn--xs btn--soft',
      'data-testid': 'note-desk-popout',
      title: isZh?.() ? '在新窗口打开' : 'Open in New Window',
      onClick: () => {
        if (!currentExisting && !titleInp.value.trim() && !bodyArea.value.trim()) {
          titleInp.value = isZh?.() ? '未命名笔记' : 'Untitled Note';
        }
        if ((!currentExisting || isDirty()) && !doSave()) return;
        const nid = currentExisting?.id || activeNoteId;
        if (nid && openNoteWindow(nid, titleInp.value.trim() || note.title)) {
          destroySession(true);
        }
      }
    }, createPixelIcon ? createPixelIcon('popout', 12) : null, el('span', { text: isZh?.() ? '新窗口' : 'New Window' })) : null;

    const delBtn = el('button', {
      type: 'button',
      className: 'btn btn--xs btn--danger',
      'data-testid': 'note-desk-delete',
      hidden: !currentExisting,
      text: t?.('delete') || 'Forget',
      onClick: () => {
        if (!currentExisting) return;
        storeRef?.remove?.('folio_note', currentExisting.id);
        storeRef?.flush?.();
        syncRef?.now?.();
        broadcastNotesEvent({ type: 'note-updated', noteId: currentExisting.id });
        showToast?.(t?.('toast_deleted') || 'Left to be forgotten.', 'ok');
        opts.onSaved?.(null);
        destroySession(true);
      }
    });

    const saveBtn = el('button', {
      type: 'button',
      className: 'btn btn--xs btn--primary',
      'data-testid': 'note-desk-save',
      text: t?.('save') || 'Preserve',
      onClick: () => { doSave(); }
    });

    const syncCardsBtn = el('button', {
      type: 'button',
      className: 'btn btn--xs btn--soft',
      'data-testid': 'note-extract-cards-btn',
      text: isZh?.() ? '提取闪卡' : 'Sync Flashcards',
      onClick: () => {
        if (!currentExisting && !doSave()) return;
        const nid = currentExisting?.id || activeNoteId;
        const todayKey = runtime.getU?.()?.today?.() || new Date().toISOString().slice(0, 10);
        const res = syncExtractedCardsToStore(storeRef, [{
          id: nid,
          title: titleInp.value.trim(),
          body: bodyArea.value,
          subjectId: subjSel.value || ''
        }], todayKey);
        storeRef?.flush?.();
        syncRef?.now?.();
        const msg = isZh?.()
          ? `闪卡同步：新增 ${res.created}，更新 ${res.updated}`
          : `Synced flashcards: ${res.created} added, ${res.updated} updated`;
        showToast?.(msg, res.total > 0 ? 'ok' : 'info');
      }
    });

    const topBar = el('div', { className: 'note-desk__top row row--between row--wrap' },
      el('div', { className: 'note-desk__left row' }, closeBtn, titleInp, statusBadge),
      el('div', { className: 'note-desk__right row' }, starBtn, syncCardsBtn, popoutBtn, delBtn, saveBtn)
    );

    const metaBar = el('div', { className: 'note-desk__meta row row--between row--wrap' },
      el('div', { className: 'row row--wrap note-desk__meta-fields' },
        el('label', { className: 'row' }, el('span', { className: 'field__label', text: t?.('subject_label') || 'Subject' }), subjSel),
        el('label', { className: 'row' }, el('span', { className: 'field__label', text: t?.('omni_tags_label') || 'Tags' }), tagsInp)
      ),
      charsEl
    );

    const mainArea = el('div', { className: 'note-desk__main stack' },
      conflictBox,
      toolbar.el,
      editorWrap,
      previewEl
    );

    wrap.appendChild(topBar);
    wrap.appendChild(metaBar);
    wrap.appendChild(mainArea);
    rootHost.appendChild(wrap);
    updateStatus();

    globalThis.addEventListener?.('keydown', (e) => {
      if (e.defaultPrevented || atAssistant?.isPopupOpen?.()) return;
      if (e.target?.closest?.('.instant-pad')) return;
      if ((e.metaKey || e.ctrlKey) && String(e.key || '').toLowerCase() === 's') {
        e.preventDefault();
        doSave();
      } else if (e.key === 'Escape') {
        // Defer to open guard modal, generic dialog, or Command Palette if shown on top
        const modal = globalThis.document?.querySelector?.('[data-testid="note-unsaved-guard"], .dlg, .cmdk');
        if (modal) return;
        e.preventDefault();
        requestClose();
      }
    }, { signal: ac.signal });

    setTimeout(() => { try { (isNew ? titleInp : bodyArea).focus?.(); } catch (_) {} }, 10);

    activeSession = {
      el: wrap,
      noteId: activeNoteId,
      isDirty,
      save: doSave,
      requestClose,
      destroy: destroySession
    };
    return activeSession;
  }

  function openNoteWindow(noteId, title = '') {
    if (!noteId) return false;
    storeRef?.flush?.();
    const cleanTitle = String(title || storeRef?.get?.('folio_note', noteId)?.title || 'Note').slice(0, 80);

    const inv = globalThis.__TAURI_INTERNALS__?.invoke;
    if (typeof inv === 'function') {
      Promise.resolve(storeRef?.flushDriverNow?.()).finally(() => {
        inv('open_note_window', { noteId: String(noteId), title: cleanTitle }).catch(() => {
          openOfficialEditor({ noteId });
        });
      });
      return true;
    }

    try { Promise.resolve(storeRef?.flushDriverNow?.()).catch(() => {}); } catch (_) {}
    const url = `?window=note&noteId=${encodeURIComponent(String(noteId))}`;
    try {
      const popup = globalThis.open?.(url, `landscape_note_${String(noteId)}`, 'width=960,height=740,resizable=yes,scrollbars=yes');
      if (popup) return true;
    } catch (_) {}

    showToast?.(nt('note_popup_blocked', isZh?.()), 'warn');
    openOfficialEditor({ noteId });
    return false;
  }

  function destroy() {
    try { activeSession?.destroy?.(false); } catch (_) {}
    activeSession = null;
    try { bus?.close?.(); } catch (_) {}
    bus = null;
  }

  return {
    openOfficialEditor,
    openNoteWindow,
    hasDirtyOfficialNote,
    requestCloseDirtyGuard,
    destroy,
    getActiveSession: () => activeSession
  };
}
