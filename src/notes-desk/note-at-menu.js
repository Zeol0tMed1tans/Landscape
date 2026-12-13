/**
 * @fileoverview Categorized 4-Tier Notes `@` Command Menu, Tier 1 Ghost Completion (`Tab`),
 * Tier 3 Transactional Inline Actions (`Enter` / Action Pill + 1-Tap Undo), and Tier 4 Workflows.
 * Shared across Official Note Desk and Hovering Instant Notes (`0 innerHTML`).
 */
import {
  executeAtCommand,
  extractAtPrediction,
  filterAtCandidates as kernelFilterAtCandidates
} from '../at-kernel/registry.ts';

export function filterAtCandidates(query, storeRef, isZh) {
  return kernelFilterAtCandidates(query, storeRef, isZh);
}

export function extractCalcPrediction(textBeforeCaret, ctx = {}) {
  return extractAtPrediction(textBeforeCaret, ctx);
}

export function attachNoteAtAssistant(opts = {}) {
  const {
    textarea,
    editorWrap,
    toolbarEl,
    storeRef,
    syncRef,
    getU,
    showToast,
    el,
    clear,
    isZh,
    noteId = '',
    getSubjectId,
    getNoteTitle,
    ac
  } = opts;
  if (!textarea || !editorWrap || !el || !clear) {
    return { update: () => {}, hide: () => {}, isPopupOpen: () => false };
  }

  const mirrorPre = el('span', { className: 'note-calc-mirror__pre' });
  const ghostEl = el('span', { className: 'note-calc-ghost', 'data-testid': 'note-calc-ghost' });
  const mirrorEl = el('div', { className: 'note-calc-mirror', 'aria-hidden': 'true' }, mirrorPre, ghostEl);

  const popupEl = el('div', {
    className: 'note-at-popup card',
    'data-testid': 'note-at-popup',
    role: 'listbox'
  });
  popupEl.hidden = true;

  const tabPillBtn = el('button', {
    type: 'button',
    className: 'btn btn--xs btn--ghost note-calc-tab-pill',
    'data-testid': 'note-calc-tab-pill',
    title: 'Tab'
  });
  tabPillBtn.hidden = true;

  const actionPillBtn = el('button', {
    type: 'button',
    className: 'btn btn--xs btn--primary note-at-action-pill',
    'data-testid': 'note-at-action-pill',
    title: 'Enter'
  });
  actionPillBtn.hidden = true;

  editorWrap.insertBefore?.(mirrorEl, textarea);
  editorWrap.appendChild(popupEl);
  if (toolbarEl) {
    const modeBtn = toolbarEl.querySelector?.('[data-testid="fmt-preview-toggle"]');
    if (modeBtn && toolbarEl.insertBefore) {
      toolbarEl.insertBefore(tabPillBtn, modeBtn);
      toolbarEl.insertBefore(actionPillBtn, modeBtn);
    } else {
      toolbarEl.appendChild(tabPillBtn);
      toolbarEl.appendChild(actionPillBtn);
    }
  }

  let triggerStart = -1;
  let triggerQuery = '';
  let matches = [];
  let activeIdx = 0;
  let activeInlinePred = null;
  let activeActionPred = null;
  let dismissedLineKey = '';

  const buildCtx = () => ({
    storeRef,
    syncRef,
    u: typeof getU === 'function' ? getU() : undefined,
    isZh,
    noteId: String((typeof noteId === 'function' ? noteId() : noteId) || ''),
    subjectId: String(typeof getSubjectId === 'function' ? getSubjectId() : ''),
    getNoteBody: () => String(textarea.value || ''),
    getNoteTitle: () => String(typeof getNoteTitle === 'function' ? getNoteTitle() : '')
  });

  const hidePopup = () => {
    triggerStart = -1;
    triggerQuery = '';
    matches = [];
    activeIdx = 0;
    popupEl.hidden = true;
    clear(popupEl);
  };

  const clearGhost = () => {
    activeInlinePred = null;
    activeActionPred = null;
    mirrorPre.textContent = '';
    ghostEl.textContent = '';
    mirrorEl.scrollTop = textarea.scrollTop || 0;
    tabPillBtn.hidden = true;
    tabPillBtn.textContent = '';
    actionPillBtn.hidden = true;
    actionPillBtn.textContent = '';
  };

  const emitInput = () => {
    try { textarea.dispatchEvent(new Event('input', { bubbles: true })); } catch (_) {
      try { textarea.dispatchEvent({ type: 'input', target: textarea }); } catch (__) {}
    }
  };

  const setCaret = (pos) => {
    if (typeof textarea.setSelectionRange === 'function') {
      try { textarea.setSelectionRange(pos, pos); } catch (_) {}
    } else {
      try {
        textarea.selectionStart = pos;
        textarea.selectionEnd = pos;
      } catch (_) {}
    }
  };

  const insertAtSelection = (startIdx, endIdx, inserted) => {
    const val = String(textarea.value || '');
    textarea.value = val.slice(0, startIdx) + inserted + val.slice(endIdx);
    setCaret(startIdx + inserted.length);
    textarea.focus?.();
    emitInput();
  };

  const commitCandidate = (idx) => {
    const item = matches[idx];
    if (!item || triggerStart < 0) return false;
    const caret = typeof textarea.selectionStart === 'number' ? textarea.selectionStart : String(textarea.value || '').length;
    const inserted = item.insertText || (item.id === 'tool:calculator' ? '@calculator: ' : `@[${item.badge}: ${item.title}] `);
    const startIdx = triggerStart;
    hidePopup();
    insertAtSelection(startIdx, caret, inserted);
    return true;
  };

  const commitInlinePrediction = () => {
    if (!activeInlinePred) return false;
    const caret = typeof textarea.selectionStart === 'number' ? textarea.selectionStart : String(textarea.value || '').length;
    const text = activeInlinePred.ghostText;
    dismissedLineKey = '';
    clearGhost();
    insertAtSelection(caret, caret, text);
    return true;
  };

  const commitActionPrediction = () => {
    if (!activeActionPred) return false;
    const caret = typeof textarea.selectionStart === 'number' ? textarea.selectionStart : String(textarea.value || '').length;
    const fullBeforeVal = String(textarea.value || '');
    const before = fullBeforeVal.slice(0, caret);
    const res = executeAtCommand(before, buildCtx());
    if (!res || !res.ok) return false;
    const origCmd = fullBeforeVal.slice(res.replaceStart, res.replaceEnd);
    dismissedLineKey = '';
    clearGhost();
    insertAtSelection(res.replaceStart, res.replaceEnd, res.replacement);
    syncRef?.now?.();
    showToast?.(res.toastMsg, 'ok', {
      label: isZh?.() ? '撤销' : 'Undo',
      onClick: () => {
        res.undo?.();
        const applyRevert = (curText) => {
          const idx = curText.indexOf(res.replacement, Math.max(0, res.replaceStart - 8));
          if (idx >= 0) {
            return { next: curText.slice(0, idx) + origCmd + curText.slice(idx + res.replacement.length), caretPos: idx + origCmd.length };
          }
          const lastIdx = curText.lastIndexOf(res.replacement);
          if (lastIdx >= 0) {
            return { next: curText.slice(0, lastIdx) + origCmd + curText.slice(lastIdx + res.replacement.length), caretPos: lastIdx + origCmd.length };
          }
          return null;
        };
        if (textarea.isConnected !== false) {
          const patch = applyRevert(String(textarea.value || ''));
          if (patch) {
            textarea.value = patch.next;
            setCaret(patch.caretPos);
            emitInput();
          }
        } else if (typeof opts.onApplyText === 'function') {
          opts.onApplyText(applyRevert);
        }
      }
    });
    return true;
  };

  tabPillBtn.addEventListener('pointerdown', (e) => e.preventDefault?.());
  tabPillBtn.addEventListener('click', () => commitInlinePrediction());
  actionPillBtn.addEventListener('pointerdown', (e) => e.preventDefault?.());
  actionPillBtn.addEventListener('click', () => commitActionPrediction());

  const renderPopup = () => {
    clear(popupEl);
    if (!matches.length) {
      popupEl.appendChild(el('div', {
        className: 'note-at-empty cmdk__meta',
        text: isZh?.() ? '无匹配项' : 'No matching reference'
      }));
      popupEl.hidden = false;
      return;
    }

    const qParts = triggerQuery.trim().split(/\s+/);
    const hlNeedle = (qParts.length > 1 ? qParts.slice(1).join(' ') : triggerQuery).toLowerCase();
    let lastCat = '';
    const multiCat = new Set(matches.map((m) => m.category)).size > 1;

    matches.forEach((item, idx) => {
      if (multiCat && item.category && item.category !== lastCat) {
        lastCat = item.category;
        popupEl.appendChild(el('div', { className: 'note-at-cat', text: item.category }));
      }
      const titleSpan = el('span', { className: 'note-at__title' });
      const titleStr = String(item.title || '');
      const hitIdx = hlNeedle ? titleStr.toLowerCase().indexOf(hlNeedle) : -1;
      if (hitIdx >= 0 && hlNeedle.length > 0) {
        if (hitIdx > 0) titleSpan.appendChild(el('span', { text: titleStr.slice(0, hitIdx) }));
        titleSpan.appendChild(el('mark', { className: 'note-at__hl', text: titleStr.slice(hitIdx, hitIdx + hlNeedle.length) }));
        if (hitIdx + hlNeedle.length < titleStr.length) {
          titleSpan.appendChild(el('span', { text: titleStr.slice(hitIdx + hlNeedle.length) }));
        }
      } else {
        titleSpan.appendChild(el('span', { text: titleStr }));
      }

      const fallbackTid = item.id === 'tool:calculator'
        ? 'note-at-item-calculator'
        : (item.kind === 'HW' || item.kind === 'Task' ? 'note-at-item-task' : `note-at-item-${String(item.id || idx).replace(/[^a-z0-9_-]/gi, '-')}`);
      const row = el('button', {
        type: 'button',
        className: `note-at-row${idx === activeIdx ? ' is-active' : ''}`,
        role: 'option',
        'aria-selected': String(idx === activeIdx),
        'data-testid': item.testId || fallbackTid,
        onClick: () => commitCandidate(idx)
      },
      el('span', { className: 'note-at__badge', text: item.badge }),
      titleSpan,
      item.meta ? el('span', { className: 'note-at__meta cmdk__meta', text: item.meta }) : null
      );
      row.addEventListener('pointerdown', (e) => e.preventDefault?.());
      popupEl.appendChild(row);
    });
    popupEl.hidden = false;
  };

  const syncMirrorMetrics = () => {
    try {
      const cs = globalThis.getComputedStyle?.(textarea);
      if (cs) {
        mirrorEl.style.fontFamily = cs.fontFamily;
        mirrorEl.style.fontSize = cs.fontSize;
        mirrorEl.style.lineHeight = cs.lineHeight;
        mirrorEl.style.padding = `${cs.paddingTop} ${cs.paddingRight} ${cs.paddingBottom} ${cs.paddingLeft}`;
      }
    } catch (_) {}
    mirrorEl.scrollTop = textarea.scrollTop || 0;
  };

  const update = () => {
    if (textarea.hidden) {
      hidePopup();
      clearGhost();
      return;
    }
    const val = String(textarea.value || '');
    const start = typeof textarea.selectionStart === 'number' ? textarea.selectionStart : val.length;
    const end = typeof textarea.selectionEnd === 'number' ? textarea.selectionEnd : start;
    if (start !== end) {
      hidePopup();
      clearGhost();
      return;
    }
    const before = val.slice(0, start);
    const scopedTrig = before.match(/(?:^|[\s([{"'])(@(note|hw|task|subject|exam|book|reading|mistake|card)\s+([^@\n:]*))$/i);
    const simpleTrig = !scopedTrig ? before.match(/(?:^|[\s([{"'])(@([^\s@:]*))$/) : null;
    if (scopedTrig || simpleTrig) {
      clearGhost();
      triggerQuery = scopedTrig ? `${scopedTrig[2]} ${scopedTrig[3]}` : simpleTrig[2];
      triggerStart = before.length - (scopedTrig ? scopedTrig[1].length : simpleTrig[1].length);
      matches = filterAtCandidates(triggerQuery, storeRef, isZh);
      activeIdx = Math.min(activeIdx, Math.max(0, matches.length - 1));
      renderPopup();
      return;
    }
    hidePopup();

    const pred = extractAtPrediction(before, buildCtx());
    if (pred && pred.lineKey !== dismissedLineKey) {
      if (pred.kind === 'inline') {
        activeActionPred = null;
        actionPillBtn.hidden = true;
        actionPillBtn.textContent = '';
        activeInlinePred = pred;
        syncMirrorMetrics();
        mirrorPre.textContent = before;
        ghostEl.textContent = pred.ghostText;
        tabPillBtn.textContent = pred.pillLabel || `Tab → ${pred.ghostText}`;
        tabPillBtn.hidden = false;
      } else {
        activeInlinePred = null;
        mirrorPre.textContent = '';
        ghostEl.textContent = '';
        tabPillBtn.hidden = true;
        tabPillBtn.textContent = '';
        activeActionPred = pred;
        actionPillBtn.textContent = pred.pillLabel;
        actionPillBtn.hidden = false;
      }
    } else {
      clearGhost();
      if (!pred) dismissedLineKey = '';
    }
  };

  const sig = ac ? { signal: ac.signal } : undefined;
  textarea.addEventListener('input', update, sig);
  textarea.addEventListener('click', update, sig);
  textarea.addEventListener('keyup', (e) => {
    if (['ArrowUp', 'ArrowDown', 'Enter', 'Tab', 'Escape'].includes(e.key)) return;
    update();
  }, sig);
  textarea.addEventListener('scroll', () => {
    mirrorEl.scrollTop = textarea.scrollTop || 0;
  }, sig);
  textarea.addEventListener('blur', () => {
    setTimeout(() => { hidePopup(); clearGhost(); }, 120);
  }, sig);
  textarea.addEventListener('keydown', (e) => {
    if (e.isComposing || e.keyCode === 229) return;
    if (!popupEl.hidden) {
      if (e.key === 'ArrowDown' && matches.length) {
        e.preventDefault?.();
        e.stopPropagation?.();
        activeIdx = (activeIdx + 1) % matches.length;
        renderPopup();
      } else if (e.key === 'ArrowUp' && matches.length) {
        e.preventDefault?.();
        e.stopPropagation?.();
        activeIdx = (activeIdx - 1 + matches.length) % matches.length;
        renderPopup();
      } else if ((e.key === 'Enter' || e.key === 'Tab') && matches.length) {
        e.preventDefault?.();
        e.stopPropagation?.();
        commitCandidate(activeIdx);
      } else if (e.key === 'Escape') {
        e.preventDefault?.();
        e.stopPropagation?.();
        hidePopup();
      }
      return;
    }
    if (activeInlinePred) {
      if (e.key === 'Tab') {
        e.preventDefault?.();
        e.stopPropagation?.();
        commitInlinePrediction();
      } else if (e.key === 'Escape') {
        e.preventDefault?.();
        e.stopPropagation?.();
        dismissedLineKey = activeInlinePred.lineKey;
        clearGhost();
      }
      return;
    }
    if (activeActionPred) {
      if (e.key === 'Enter') {
        e.preventDefault?.();
        e.stopPropagation?.();
        commitActionPrediction();
      } else if (e.key === 'Escape') {
        e.preventDefault?.();
        e.stopPropagation?.();
        dismissedLineKey = activeActionPred.lineKey;
        clearGhost();
      }
    }
  }, { capture: true, ...(ac ? { signal: ac.signal } : {}) });

  return {
    update,
    hide: () => { hidePopup(); clearGhost(); },
    isPopupOpen: () => !popupEl.hidden
  };
}
