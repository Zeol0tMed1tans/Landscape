/**
 * @fileoverview Pure-DOM Notes `@` Reference Popup & Inline `@calculator:` Ghost Prediction
 * with `Tab` Auto-Fill. Shared cleanly across Official Note Desk and Instant Notes.
 */
import { evaluateCalcExpression } from './calc-expr.js';

function collectTaskCandidates(storeRef, isZh) {
  const zh = Boolean(isZh?.());
  const out = [{
    id: 'tool:calculator',
    kind: 'tool',
    title: 'Calculator',
    badge: 'CALC',
    meta: zh ? '行内计算器 (@calculator: )' : 'Inline calculator (@calculator: )'
  }];
  if (!storeRef) return out;

  const openTasks = typeof storeRef.unifiedTasks === 'function'
    ? storeRef.unifiedTasks({ includeDone: false })
    : [
        ...(storeRef.all?.('homework') || []).filter((x) => x && !x._del && x.status !== 'done')
          .map((x) => ({ kind: 'homework', id: x.id, title: x.title, subjectId: x.subjectId, dueDate: x.dueDate })),
        ...(storeRef.all?.('todos') || []).filter((x) => x && !x._del && !x.done)
          .map((x) => ({ kind: 'todo', id: x.id, title: x.title, subjectId: x.subjectId, dueDate: x.dueDate }))
      ];

  for (const tk of openTasks) {
    const title = String(tk?.title || '').trim();
    if (!title) continue;
    const isTodo = tk.kind === 'todo';
    const subName = tk.subjectId ? (storeRef.subjectName?.(tk.subjectId) || '') : '';
    const meta = [subName, tk.dueDate || ''].filter(Boolean).join(' · ');
    out.push({
      id: `${tk.kind}:${tk.id}`,
      kind: isTodo ? 'Task' : 'HW',
      title,
      badge: isTodo ? 'Task' : 'HW',
      meta
    });
  }
  return out;
}

export function filterAtCandidates(query, storeRef, isZh) {
  const qLow = String(query || '').toLowerCase();
  const list = collectTaskCandidates(storeRef, isZh);
  if (!qLow) return list.slice(0, 9);
  return list.filter((item) => item.title.toLowerCase().startsWith(qLow)).slice(0, 9);
}

export function extractCalcPrediction(textBeforeCaret) {
  const raw = String(textBeforeCaret || '');
  const lineStart = raw.lastIndexOf('\n') + 1;
  const line = raw.slice(lineStart);
  const m = line.match(/@calculator:\s*([^=\n]+?)(=)?\s*$/i);
  if (!m) return null;
  const res = evaluateCalcExpression(m[1]);
  if (!res.ok) return null;
  const hasEquals = Boolean(m[2]);
  return {
    lineKey: `${lineStart}:${line}`,
    expr: m[1],
    hasEquals,
    formatted: res.formatted,
    ghostText: hasEquals ? res.formatted : `=${res.formatted}`
  };
}

export function attachNoteAtAssistant(opts = {}) {
  const { textarea, editorWrap, toolbarEl, storeRef, el, clear, isZh, ac } = opts;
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

  editorWrap.insertBefore?.(mirrorEl, textarea);
  editorWrap.appendChild(popupEl);
  if (toolbarEl) {
    const modeBtn = toolbarEl.querySelector?.('[data-testid="fmt-preview-toggle"]');
    if (modeBtn && toolbarEl.insertBefore) toolbarEl.insertBefore(tabPillBtn, modeBtn);
    else toolbarEl.appendChild(tabPillBtn);
  }

  let triggerStart = -1;
  let triggerQuery = '';
  let matches = [];
  let activeIdx = 0;
  let activePred = null;
  let dismissedCalcKey = '';

  const hidePopup = () => {
    triggerStart = -1;
    triggerQuery = '';
    matches = [];
    activeIdx = 0;
    popupEl.hidden = true;
    clear(popupEl);
  };

  const clearGhost = () => {
    activePred = null;
    mirrorPre.textContent = '';
    ghostEl.textContent = '';
    mirrorEl.scrollTop = textarea.scrollTop || 0;
    tabPillBtn.hidden = true;
    tabPillBtn.textContent = '';
  };

  const insertAtSelection = (startIdx, endIdx, inserted) => {
    const val = String(textarea.value || '');
    textarea.value = val.slice(0, startIdx) + inserted + val.slice(endIdx);
    const nextPos = startIdx + inserted.length;
    if (typeof textarea.setSelectionRange === 'function') {
      try { textarea.setSelectionRange(nextPos, nextPos); } catch (_) {}
    } else {
      try {
        textarea.selectionStart = nextPos;
        textarea.selectionEnd = nextPos;
      } catch (_) {}
    }
    textarea.focus?.();
    try { textarea.dispatchEvent(new Event('input', { bubbles: true })); } catch (_) {
      try { textarea.dispatchEvent({ type: 'input', target: textarea }); } catch (__) {}
    }
  };

  const commitCandidate = (idx) => {
    const item = matches[idx];
    if (!item || triggerStart < 0) return false;
    const caret = typeof textarea.selectionStart === 'number' ? textarea.selectionStart : String(textarea.value || '').length;
    const inserted = item.id === 'tool:calculator'
      ? '@calculator: '
      : `@[${item.badge}: ${item.title}] `;
    const startIdx = triggerStart;
    hidePopup();
    insertAtSelection(startIdx, caret, inserted);
    return true;
  };

  const commitCalcPrediction = () => {
    if (!activePred) return false;
    const caret = typeof textarea.selectionStart === 'number' ? textarea.selectionStart : String(textarea.value || '').length;
    const text = activePred.ghostText;
    dismissedCalcKey = '';
    clearGhost();
    insertAtSelection(caret, caret, text);
    return true;
  };

  tabPillBtn.addEventListener('pointerdown', (e) => e.preventDefault?.());
  tabPillBtn.addEventListener('click', () => commitCalcPrediction());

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
    const qLen = triggerQuery.length;
    matches.forEach((item, idx) => {
      const titleSpan = el('span', { className: 'note-at__title' });
      if (qLen > 0) {
        titleSpan.appendChild(el('mark', { className: 'note-at__hl', text: item.title.slice(0, qLen) }));
      }
      titleSpan.appendChild(el('span', { text: item.title.slice(qLen) }));

      const row = el('button', {
        type: 'button',
        className: `note-at-row${idx === activeIdx ? ' is-active' : ''}`,
        role: 'option',
        'aria-selected': String(idx === activeIdx),
        'data-testid': item.id === 'tool:calculator' ? 'note-at-item-calculator' : 'note-at-item-task',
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
    const trig = before.match(/(?:^|[\s([{"'])@([^\s@:]*)$/);
    if (trig) {
      clearGhost();
      triggerQuery = trig[1];
      triggerStart = before.length - (triggerQuery.length + 1);
      matches = filterAtCandidates(triggerQuery, storeRef, isZh);
      activeIdx = Math.min(activeIdx, Math.max(0, matches.length - 1));
      renderPopup();
      return;
    }
    hidePopup();

    const pred = extractCalcPrediction(before);
    if (pred && pred.lineKey !== dismissedCalcKey) {
      activePred = pred;
      syncMirrorMetrics();
      mirrorPre.textContent = before;
      ghostEl.textContent = pred.ghostText;
      tabPillBtn.textContent = `Tab → ${pred.ghostText}`;
      tabPillBtn.hidden = false;
    } else {
      clearGhost();
      if (!pred) dismissedCalcKey = '';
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
    if (activePred) {
      if (e.key === 'Tab') {
        e.preventDefault?.();
        e.stopPropagation?.();
        commitCalcPrediction();
      } else if (e.key === 'Escape') {
        e.preventDefault?.();
        e.stopPropagation?.();
        dismissedCalcKey = activePred.lineKey;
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
