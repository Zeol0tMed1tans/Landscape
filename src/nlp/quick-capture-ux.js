/**
 * @fileoverview Offline Quick Capture UX Helpers (`dist/nlp.js`).
 * Pure DOM-helper / callback-driven module: batch multi-line splitting,
 * mid-sentence smart ghost completion, atomic batch Undo, and batch bar UI.
 * Zero network calls, zero unsafe sinks, zero core imports.
 */

const KNOWN_HASHTAG_COMPLETIONS = [
  'exam', 'quiz', 'lab', 'essay', 'reading', 'project',
  'correction', 'review', 'homework', 'icta'
];

/**
 * Split multi-line pasted text into either batch tasks (`isBatch: true`) or a
 * single continuous note / code block (`isBatch: false`).
 * @param {string} rawText
 */
export function splitBatchCaptureLines(rawText) {
  const text = String(rawText || '');
  const trimmedAll = text.trim();
  if (!trimmedAll || /```/.test(text)) {
    return { isBatch: false, items: [], noteBody: trimmedAll };
  }
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (lines.length < 2 || lines.length > 25) {
    return { isBatch: false, items: [], noteBody: trimmedAll };
  }

  let bulletCount = 0;
  let totalLen = 0;
  const cleaned = [];
  for (const ln of lines) {
    if (ln.length > 90) {
      return { isBatch: false, items: [], noteBody: trimmedAll };
    }
    const bulletMatch = ln.match(/^(?:[-*•]\s+|\[[ xX]?\]\s+|\d+[.)]\s+)(.+)$/);
    const body = bulletMatch ? bulletMatch[1].trim() : ln;
    if (bulletMatch) bulletCount++;
    if (!body) continue;
    totalLen += body.length;
    cleaned.push(body);
  }

  if (cleaned.length < 2) {
    return { isBatch: false, items: [], noteBody: trimmedAll };
  }
  const avgLen = totalLen / cleaned.length;
  // Prose paragraph guard: multiple un-bulleted long lines ending in prose commas/periods stay Note
  const looksLikeProse = bulletCount === 0 && (avgLen > 60 || cleaned.some((c) => /[,，]\s*$/.test(c)));
  if (looksLikeProse) {
    return { isBatch: false, items: [], noteBody: trimmedAll };
  }
  return { isBatch: true, items: cleaned, noteBody: trimmedAll };
}

/**
 * Compute single-line inline ghost completion supporting subject prefix,
 * explicit commands, and mid-sentence `#tag` / `@subject` completions.
 * @param {string} rawText
 * @param {{ store?: any, zh?: boolean, overrideTarget?: string }} [deps]
 */
export function computeSmartGhost(rawText, deps = {}) {
  const storeRef = deps.store;
  const zh = Boolean(deps.zh);
  const raw = String(rawText || '');
  if (raw.includes('\n')) return { full: raw, suffix: '' };

  const subjects = storeRef?.activeSubjects?.() || [];
  const firstSub = subjects[0];
  const subCode = firstSub ? String(firstSub.code || storeRef.subjectName(firstSub.id) || '').trim() : (zh ? '物理' : 'Phy');
  const subFull = firstSub ? String(storeRef.subjectName(firstSub.id) || '').trim() : (zh ? '物理' : 'Physics');

  if (!raw.trim()) {
    const full = zh ? `${subCode} 练习3 明天 30m !! #exam` : `${subCode} ws3 tmw 30m !! #exam`;
    return { full, suffix: full };
  }

  const suppressTaskTail = deps.overrideTarget === 'note' || deps.overrideTarget === 'alarm' ||
    /^(?:note|formula|alarm|bell|remind|笔记|公式|闹钟|提醒)\s*[:：]?/i.test(raw.trim());

  if (/^alarm\s*$/i.test(raw)) return { full: `${raw}07:30 Pack bag`, suffix: '07:30 Pack bag' };
  if (/^alarm\s+\d{2}$/i.test(raw)) return { full: `${raw}:30 Study Bell`, suffix: ':30 Study Bell' };
  if (/^note:\s*$/i.test(raw)) {
    const s = `${subFull} — key takeaways`;
    return { full: `${raw}${s}`, suffix: s };
  }
  if (/^#ic$/i.test(raw.trim())) return { full: `${raw}ta tmw`, suffix: 'ta tmw' };
  if (/two days\s*$/i.test(raw)) return { full: `${raw.replace(/\s+$/, '')} later`, suffix: raw.endsWith(' ') ? 'later' : ' later' };
  if (/next y$/i.test(raw)) return { full: `${raw}ear`, suffix: 'ear' };

  // Trailing mid-sentence `#tag` or `@subject` prefix completion
  const tailMatch = raw.match(/(?:^|\s)([#@])([A-Za-z0-9_\u4e00-\u9fff-]{1,24})$/);
  if (tailMatch) {
    const sigil = tailMatch[1];
    const partial = tailMatch[2].toLowerCase();
    if (sigil === '#') {
      const hit = KNOWN_HASHTAG_COMPLETIONS.find((tg) => tg.startsWith(partial) && tg.length > partial.length);
      if (hit) {
        const suffix = hit.slice(partial.length);
        return { full: `${raw}${suffix}`, suffix };
      }
    } else if (sigil === '@') {
      for (const s of subjects) {
        const name = String(storeRef.subjectName(s.id) || '').trim();
        if (name && name.toLowerCase().startsWith(partial) && name.length > partial.length) {
          const suffix = name.slice(partial.length);
          return { full: `${raw}${suffix}`, suffix };
        }
      }
    }
  }

  // First-word subject completion (Gate J compatible)
  const trimmedLeft = raw.replace(/^\s+/, '');
  if (trimmedLeft.length >= 2 && !/\s/.test(trimmedLeft)) {
    const low = trimmedLeft.toLowerCase();
    for (const s of subjects) {
      const name = String(storeRef.subjectName(s.id) || '').trim();
      if (name && name.toLowerCase().startsWith(low) && name.length > trimmedLeft.length) {
        const tail = suppressTaskTail ? '' : ' tmw 30m';
        const suffix = `${name.slice(trimmedLeft.length)}${tail}`;
        return { full: `${raw}${suffix}`, suffix };
      }
    }
  }
  return { full: raw, suffix: '' };
}

/**
 * Atomic single & batch Undo stack + ArrowUp raw draft recall manager.
 * @param {number} [maxDepth]
 */
export function createCaptureUndoManager(maxDepth = 10) {
  const stack = [];
  let lastRawText = '';

  return {
    recordBatch(entries, rawText = '') {
      const list = Array.isArray(entries) ? entries.filter((e) => e && e.id && e.target) : [];
      if (rawText) lastRawText = String(rawText);
      if (!list.length) return;
      stack.push({ entries: list, rawText: String(rawText || '') });
      if (stack.length > maxDepth) stack.shift();
    },

    peekLastRaw() {
      return lastRawText || '';
    },

    depth() {
      return stack.length;
    },

    undoLast(storeRef, deps = {}) {
      const item = stack.pop();
      if (!item || !item.entries.length) return { ok: false, count: 0, summary: '' };
      let removed = 0;

      for (const ent of item.entries) {
        try {
          if (ent.target === 'homework') {
            if (storeRef?.remove?.('homework', ent.id)) removed++;
          } else if (ent.target === 'todo') {
            if (storeRef?.remove?.('todos', ent.id)) removed++;
          } else if (ent.target === 'note') {
            if (storeRef?.remove?.('folio_note', ent.id)) removed++;
          } else if (ent.target === 'event') {
            if (storeRef?.remove?.('events', ent.id)) removed++;
          } else if (ent.target === 'alarm') {
            const cur = Array.isArray(storeRef?.settings?.()?.v10Alarms) ? storeRef.settings().v10Alarms : [];
            const next = cur.filter((a) => a && a.id !== ent.id);
            try { globalThis.localStorage?.setItem?.('sp.v10.alarms', JSON.stringify(next)); } catch (_) {}
            storeRef?.setSettings?.({ v10Alarms: next });
            removed++;
          } else if (ent.target === 'instant_note') {
            let list = [];
            try {
              list = JSON.parse(globalThis.localStorage?.getItem?.('sp.v10.instant_notes.v1') || '[]');
              if (!Array.isArray(list)) list = [];
            } catch (_) { list = []; }
            const next = list.filter((n) => n && n.id !== ent.id);
            const rawJson = JSON.stringify(next);
            try { globalThis.localStorage?.setItem?.('sp.v10.instant_notes.v1', rawJson); } catch (_) {}
            deps.storageDriver?.upsertBatch?.([], [{ key: 'sp.v10.instant_notes.v1', value_json: rawJson }], storeRef?.meta?.()?.rev || 0);
            removed++;
          }
        } catch (_) {}
      }

      try { storeRef?.flushDriverNow?.(); } catch (_) {}
      try { (deps.syncNow || globalThis.SYNC?.now)?.(); } catch (_) {}

      const firstTitle = item.entries[0]?.title || '';
      const summary = removed === 1 ? firstTitle : `${removed} items`;
      return { ok: removed > 0, count: removed, summary };
    }
  };
}

/**
 * Render multi-line batch capture decision bar (`[data-testid="omni-batch-bar"]`).
 */
export function renderBatchCaptureBar(hostEl, opts = {}) {
  const { el, clear, zh, items = [], onCommitBatch, onSaveAsNote, onDismiss } = opts;
  clear(hostEl);
  if (!Array.isArray(items) || items.length < 2) {
    hostEl.hidden = true;
    return;
  }
  hostEl.hidden = false;
  hostEl.setAttribute('data-testid', 'omni-batch-bar');
  hostEl.appendChild(el('span', {
    className: 'cmdk__meta',
    text: zh ? `检测到 ${items.length} 行待录入条目` : `Detected ${items.length} multi-line items`
  }));
  hostEl.appendChild(el('div', { className: 'row row--wrap', style: { gap: '6px' } },
    el('button', {
      type: 'button',
      className: 'btn btn--xs btn--primary',
      'data-testid': 'omni-batch-commit',
      text: zh ? `批量创建 ${items.length} 项` : `Create ${items.length} items`,
      onClick: () => onCommitBatch?.(items)
    }),
    el('button', {
      type: 'button',
      className: 'btn btn--xs btn--soft',
      'data-testid': 'omni-batch-note',
      text: zh ? '存为 1 条笔记' : 'Save as 1 Note',
      onClick: () => onSaveAsNote?.()
    }),
    el('button', {
      type: 'button',
      className: 'btn btn--xs btn--ghost',
      'data-testid': 'omni-batch-dismiss',
      'aria-label': zh ? '忽略批量提示' : 'Dismiss batch prompt',
      text: '×',
      onClick: () => onDismiss?.()
    })
  ));
}

/**
 * Orchestrate batch bar visibility & multi-line commit inside `dist/nlp.js`.
 */
export function syncBatchCaptureBox(batchBox, val, ctx) {
  const { el, clear, zh, batchDismissed, commitEntry, overrideTarget, store, u, recordCommitted, finishCommitEffects, inp, onDismiss, onHeightChange } = ctx;
  if (!val.includes('\n') || batchDismissed) {
    clear(batchBox);
    batchBox.hidden = true;
    return false;
  }
  const info = splitBatchCaptureLines(val);
  if (!info.isBatch) {
    clear(batchBox);
    batchBox.hidden = true;
    return false;
  }
  renderBatchCaptureBar(batchBox, {
    el,
    clear,
    zh,
    items: info.items,
    onCommitBatch: (items) => {
      const entries = [];
      for (const ln of items) {
        const r = commitEntry(ln, overrideTarget, { store, u, zh });
        if (r?.ok) entries.push({ target: r.target, id: r.id, title: r.title });
      }
      if (!entries.length) return;
      recordCommitted(entries, val);
      finishCommitEffects({ ok: true, target: entries[0].target, id: entries[0].id, title: `${entries.length} items` }, inp.getBoundingClientRect?.() || null, false);
    },
    onSaveAsNote: () => {
      const r = commitEntry(val, 'note', { store, u, zh });
      if (!r?.ok) return;
      recordCommitted([{ target: r.target, id: r.id, title: r.title }], val);
      finishCommitEffects(r, inp.getBoundingClientRect?.() || null, false);
    },
    onDismiss: () => {
      onDismiss?.();
      clear(batchBox);
      batchBox.hidden = true;
      onHeightChange?.();
    }
  });
  return true;
}

/**
 * Save an Instant Note record directly from Capture window and await storage persistence.
 */
export async function saveCaptureInstantNote(body, ctx) {
  const { u, store, storageDriver, recordCommitted } = ctx;
  const id = u.uid('inst');
  const now = Date.now();
  let list = [];
  try {
    const raw = globalThis.localStorage?.getItem?.('sp.v10.instant_notes.v1');
    list = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(list)) list = [];
  } catch (_) { list = []; }
  const item = { id, title: body.slice(0, 48), body, x: 48, y: 84, open: true, updated: now };
  list.push(item);
  const rawJson = JSON.stringify(list);
  try { globalThis.localStorage?.setItem?.('sp.v10.instant_notes.v1', rawJson); } catch (_) {}
  await Promise.resolve(storageDriver?.upsertBatch?.([], [{ key: 'sp.v10.instant_notes.v1', value_json: rawJson }], store?.meta?.()?.rev || 0));
  recordCommitted?.([{ target: 'instant_note', id, title: item.title }], body);
  return { ok: true, target: 'instant_note', id, title: item.title };
}

/**
 * Handle extended Quick Capture keyboard shortcuts (`ArrowUp`, empty `Cmd/Ctrl+Z`,
 * `Alt+1..5`, `Alt+Enter`) inside `dist/nlp.js`.
 */
export function handleExtendedOmnibarKey(e, ctx) {
  const { inp, targets, undoMgr, fallbackLastRaw, store, storageDriver, syncNow, zh, showToast, statusEl, onSelectTarget, syncBar } = ctx;
  const keyLower = String(e.key || '').toLowerCase();
  if (e.key === 'ArrowUp' && !inp.value) {
    const prev = undoMgr?.peekLastRaw?.() || fallbackLastRaw;
    if (prev) {
      e.preventDefault();
      inp.value = prev;
      syncBar();
      return true;
    }
  }
  if ((e.metaKey || e.ctrlKey) && !e.shiftKey && keyLower === 'z' && inp.value === '') {
    const uRes = undoMgr?.undoLast?.(store, { storageDriver, syncNow });
    if (uRes?.ok) {
      e.preventDefault();
      const msg = zh ? `已撤销 ${uRes.summary}` : `Undid ${uRes.summary}`;
      if (statusEl) statusEl.textContent = msg;
      showToast?.(msg, 'ok');
      syncBar();
      return true;
    }
  }
  if (e.altKey && e.key >= '1' && e.key <= '5') {
    e.preventDefault();
    onSelectTarget?.(targets[Number(e.key) - 1] || '');
    syncBar();
    return true;
  }
  if (e.key === 'Enter' && e.altKey && !ctx.imeBusy) {
    e.preventDefault();
    const s = inp.selectionStart ?? inp.value.length;
    const end = inp.selectionEnd ?? inp.value.length;
    inp.value = `${inp.value.slice(0, s)}\n${inp.value.slice(end)}`;
    syncBar();
    return true;
  }
  return false;
}

/**
 * Attach rAF-throttled ResizeObserver and popover focus-pinning to the Capture shell.
 */
export function attachCaptureLayoutObserver(opts) {
  const { card, onHeightChange, onPopoverPin, getExpandedHeight } = opts;
  let lastH = 0;
  let rafId = 0;
  let focusTimer = null;

  const flush = () => {
    rafId = 0;
    const sh = Number(card?.scrollHeight || 0);
    const nextH = Math.max(250, Math.min(620, sh > 40 ? Math.ceil(sh + 20) : getExpandedHeight()));
    if (Math.abs(nextH - lastH) >= 4) {
      lastH = nextH;
      onHeightChange?.(nextH);
    }
  };
  const schedule = () => {
    if (!lastH || typeof globalThis.requestAnimationFrame !== 'function') {
      flush();
      return;
    }
    if (!rafId) rafId = globalThis.requestAnimationFrame(flush);
  };

  if (typeof globalThis.ResizeObserver === 'function' && card) {
    const ro = new globalThis.ResizeObserver(() => schedule());
    ro.observe(card);
  }
  card?.addEventListener('focusin', (e) => {
    const tag = e?.target?.tagName;
    const tp = e?.target?.type;
    if (tag === 'SELECT' || tp === 'date' || tp === 'time') {
      if (focusTimer) clearTimeout(focusTimer);
      onPopoverPin?.(true);
    }
  });
  card?.addEventListener('focusout', () => {
    if (focusTimer) clearTimeout(focusTimer);
    focusTimer = setTimeout(() => onPopoverPin?.(false), 180);
  });

  return { schedule };
}

