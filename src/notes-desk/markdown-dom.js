/**
 * @fileoverview Shared Pure-DOM Markdown Formatting Toolbar & Preview Renderer.
 * Zero innerHTML, zero external dependencies, safe URL sanitization,
 * and Cmd/Ctrl+B / Cmd/Ctrl+I keyboard shortcuts.
 */

import { nt } from './notes-i18n.js';
import { parseAtChipToken } from '../at-kernel/registry.ts';
import { evaluateCasExpression } from '../cas/index.ts';

const TOOLBAR_ACTIONS = [
  { id: 'bold', label: 'B', title: 'Bold (Ctrl/⌘+B)' },
  { id: 'italic', label: 'I', title: 'Italic (Ctrl/⌘+I)' },
  { id: 'strike', label: 'S', title: 'Strikethrough' },
  { id: 'heading', label: 'H2', title: 'Heading', sepBefore: true },
  { id: 'ul', label: '•', title: 'Bullet List' },
  { id: 'ol', label: '1.', title: 'Numbered List' },
  { id: 'check', label: '[ ]', title: 'Checklist' },
  { id: 'quote', label: '>', title: 'Blockquote', sepBefore: true },
  { id: 'code', label: '<>', title: 'Code' },
  { id: 'link', label: '↗', title: 'Link' }
];

function dispatchInputEvent(textarea) {
  try {
    textarea.dispatchEvent(new Event('input', { bubbles: true }));
  } catch (_) {
    try { textarea.dispatchEvent({ type: 'input', target: textarea }); } catch (__) {}
  }
}

/**
 * Apply Markdown formatting around current selection (or cursor) in a textarea.
 * @param {HTMLTextAreaElement} textarea
 * @param {string} action
 */
export function applyMarkdownFormat(textarea, action) {
  if (!textarea) return;
  const text = String(textarea.value || '');
  const start = typeof textarea.selectionStart === 'number' ? textarea.selectionStart : text.length;
  const end = typeof textarea.selectionEnd === 'number' ? textarea.selectionEnd : start;
  const selected = text.slice(start, end);

  let replacement = '';
  let selOffsetStart = 0;
  let selOffsetEnd = 0;

  const wrap = (prefix, suffix, placeholder) => {
    const body = selected || placeholder;
    replacement = `${prefix}${body}${suffix}`;
    selOffsetStart = start + prefix.length;
    selOffsetEnd = selOffsetStart + body.length;
  };

  const prefixLines = (prefix, placeholder) => {
    const lineStart = text.lastIndexOf('\n', Math.max(0, start - 1)) + 1;
    const lineEndIdx = text.indexOf('\n', end);
    const lineEnd = lineEndIdx < 0 ? text.length : lineEndIdx;
    const block = text.slice(lineStart, lineEnd);
    const lines = block ? block.split('\n') : [placeholder];
    const nextBlock = lines.map((ln, idx) => {
      if (action === 'ol') return `${idx + 1}. ${ln}`;
      return `${prefix}${ln}`;
    }).join('\n');
    textarea.value = text.slice(0, lineStart) + nextBlock + text.slice(lineEnd);
    const newCursor = lineStart + nextBlock.length;
    if (typeof textarea.setSelectionRange === 'function') {
      try { textarea.setSelectionRange(newCursor, newCursor); } catch (_) {}
    }
    textarea.focus?.();
    dispatchInputEvent(textarea);
  };

  if (action === 'bold') wrap('**', '**', 'bold');
  else if (action === 'italic') wrap('*', '*', 'italic');
  else if (action === 'strike') wrap('~~', '~~', 'text');
  else if (action === 'heading') { prefixLines('## ', 'Heading'); return; }
  else if (action === 'ul') { prefixLines('- ', 'List item'); return; }
  else if (action === 'ol') { prefixLines('1. ', 'Item'); return; }
  else if (action === 'check') { prefixLines('- [ ] ', 'Task item'); return; }
  else if (action === 'quote') { prefixLines('> ', 'Quote'); return; }
  else if (action === 'code') {
    if (selected.includes('\n')) wrap('\n```\n', '\n```\n', 'code');
    else wrap('`', '`', 'code');
  } else if (action === 'link') {
    const label = selected || 'link text';
    replacement = `[${label}](https://)`;
    selOffsetStart = start + label.length + 3;
    selOffsetEnd = selOffsetStart + 'https://'.length;
  } else {
    return;
  }

  textarea.value = text.slice(0, start) + replacement + text.slice(end);
  if (typeof textarea.setSelectionRange === 'function') {
    try { textarea.setSelectionRange(selOffsetStart, selOffsetEnd); } catch (_) {}
  }
  textarea.focus?.();
  dispatchInputEvent(textarea);
}

function daysRemainingBadge(dateKey) {
  const m = String(dateKey || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return '';
  const now = new Date();
  const todayUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const targetUtc = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  const diff = Math.round((targetUtc - todayUtc) / 86400000);
  if (diff === 0) return 'Today';
  return diff > 0 ? `D-${diff}` : `+${Math.abs(diff)}d`;
}

function buildInteractiveChipNode(rawTok, elFn, opts = {}) {
  const store = opts.storeRef || globalThis.Store;
  const chip = parseAtChipToken(rawTok);
  if (!chip) return elFn('span', { className: 'note-md__ref', text: rawTok });

  let label = `@[${chip.kind}: ${chip.title}]`;
  let isDone = false;
  let extraBadge = '';
  let onClick = null;

  if (chip.kind === 'HW' || chip.kind === 'Task') {
    const col = chip.kind === 'HW' ? 'homework' : 'todos';
    const rec = store?.all?.(col)?.find((r) => r && !r._del && ((chip.id && r.id === chip.id) || r.title === chip.title));
    isDone = rec ? (chip.kind === 'HW' ? rec.status === 'done' : Boolean(rec.done)) : false;
    label = `${isDone ? '[✓]' : '[ ]'} ${chip.kind}: ${chip.title}`;
    if (rec && store?.patch) {
      const recId = rec.id;
      onClick = (btn) => {
        const curRec = store.get?.(col, recId) || store.all?.(col)?.find((r) => r && !r._del && r.id === recId);
        if (!curRec) return;
        if (chip.kind === 'HW') {
          const nextStatus = curRec.status === 'done' ? 'todo' : 'done';
          store.patch('homework', curRec.id, { status: nextStatus, completedAt: nextStatus === 'done' ? Date.now() : undefined });
          isDone = nextStatus === 'done';
        } else {
          const nextDone = !curRec.done;
          store.patch('todos', curRec.id, { done: nextDone });
          isDone = nextDone;
        }
        store.flush?.();
        globalThis.SYNC?.now?.();
        btn.textContent = `${isDone ? '[✓]' : '[ ]'} ${chip.kind}: ${chip.title}`;
        btn.classList?.toggle?.('is-done', isDone);
      };
    } else {
      onClick = () => globalThis.App?.go?.('tasks');
    }
  } else if (chip.kind === 'Note') {
    onClick = (_btn, e) => {
      const desk = globalThis.__LANDSCAPE_NOTES_DESK__;
      if (e?.shiftKey && desk?.openNoteWindow && chip.id) desk.openNoteWindow(chip.id, chip.title);
      else if (desk?.openOfficialEditor && chip.id) desk.openOfficialEditor({ noteId: chip.id });
    };
  } else if (chip.kind === 'Exam') {
    const cd = store?.all?.('countdowns')?.find((c) => c && !c._del && ((chip.id && c.id === chip.id) || c.title === chip.title));
    if (cd?.date) extraBadge = daysRemainingBadge(cd.date);
    label = `${chip.title}${extraBadge ? ` · ${extraBadge}` : ''}`;
    onClick = () => globalThis.App?.go?.('study', 'utilities');
  } else if (chip.kind === 'Reading' || chip.kind === 'Book') {
    const bk = store?.all?.('reading')?.find((b) => b && !b._del && ((chip.id && b.id === chip.id) || b.title === chip.title));
    if (bk && Number(bk.total) > 0) {
      const cur = Number(bk.current || 0);
      const tot = Number(bk.total || 0);
      extraBadge = `p.${cur}/${tot} (${Math.round((cur / tot) * 100)}%)`;
    }
    label = `${chip.title}${extraBadge ? ` · ${extraBadge}` : ''}`;
    onClick = () => globalThis.App?.go?.('study', 'utilities');
  } else if (chip.kind === 'Focus') {
    const minsM = chip.title.match(/(\d+)\s*m/i);
    const estMinutes = minsM ? Math.max(5, Math.min(180, Number(minsM[1]))) : 25;
    onClick = () => {
      globalThis.App?.startFocusTask?.({
        id: chip.id || `note_focus_${Date.now()}`,
        kind: 'free',
        title: chip.title,
        estMinutes
      });
    };
  } else if (chip.kind === 'Subject') {
    label = chip.title;
    onClick = () => globalThis.App?.go?.('tasks');
  }

  if (chip.kind === 'Illuminate') {
    if (chip.title === 'plot') {
      const expr = chip.id || 'x^2';
      const wrap = elFn('div', { className: 'note-md__illuminate stack' });
      const canvas = elFn('canvas', {
        width: 220,
        height: 96,
        className: 'graph-canvas',
        'data-testid': 'note-illuminate-plot',
        'data-expr': expr
      });
      const ctx = canvas.getContext?.('2d');
      if (ctx) {
        ctx.imageSmoothingEnabled = false;
        ctx.fillStyle = '#0b0c10';
        ctx.fillRect(0, 0, 220, 96);
        ctx.fillStyle = '#334155';
        ctx.fillRect(0, 48, 220, 1);
        ctx.fillRect(110, 0, 1, 96);
        ctx.fillStyle = '#d4b06a';
        for (let px = 0; px < 220; px += 2) {
          const xVal = ((px - 110) / 110) * 6;
          const substituted = expr.replace(/(\d)(x\b)/gi, '$1*($2)').replace(/\bx\b/gi, `(${xVal.toFixed(3)})`);
          const res = evaluateCasExpression(substituted);
          const yVal = Number(res?.numeric ?? NaN);
          if (Number.isFinite(yVal)) {
            const py = Math.round(48 - (yVal / 6) * 40);
            if (py >= 0 && py < 95) ctx.fillRect(px, py, 2, 2);
          }
        }
      }
      wrap.appendChild(canvas);
      wrap.appendChild(elFn('span', { className: 'cmdk__meta mono', text: `f(x) = ${expr}` }));
      return wrap;
    }
    const topic = chip.id || 'Recall';
    const qLow = topic.toLowerCase();
    const cards = (store?.all?.('flashcards') || []).filter((c) => c && !c._del);
    const hit = cards.find((c) => `${c.front || ''} ${c.back || ''}`.toLowerCase().includes(qLow)) || cards[0];
    const echoWrap = elFn('div', {
      className: 'note-md__illuminate stack',
      'data-testid': 'note-illuminate-echo',
      'data-topic': topic
    });
    echoWrap.appendChild(elFn('strong', { text: hit ? `Echo: ${hit.front || ''}` : `Echo: ${topic}` }));
    if (hit) {
      const backEl = elFn('div', { className: 'cmdk__meta', hidden: true, text: hit.back || '' });
      const revBtn = elFn('button', {
        type: 'button',
        className: 'btn btn--xs btn--soft',
        text: 'Reveal Echo',
        onClick: () => { backEl.hidden = !backEl.hidden; }
      });
      echoWrap.appendChild(backEl);
      echoWrap.appendChild(revBtn);
    } else {
      echoWrap.appendChild(elFn('span', { className: 'cmdk__meta', text: 'No matching Remembrance cards logged yet.' }));
    }
    return echoWrap;
  }

  const btn = elFn('button', {
    type: 'button',
    className: `note-md__ref${isDone ? ' is-done' : ''}`,
    'data-testid': 'note-md-ref',
    'data-ref-kind': chip.kind,
    'data-ref-id': chip.id || '',
    text: label
  });
  if (onClick) {
    btn.addEventListener?.('click', (e) => onClick(btn, e));
  }
  return btn;
}

function appendInlineFormatted(parent, lineText, elFn, opts = {}) {
  const doc = globalThis.document;
  const textNode = (s) => (doc?.createTextNode ? doc.createTextNode(s) : s);
  const inlineRe = /(\*\*([^\s*](?:(?:[^*\n]|\*(?!\*))*?[^\s*])?)\*\*|\*([^\s*](?:[^*\n]*?[^\s*])?)\*|~~([^~\n]+)~~|`([^`\n]+)`|\[([^\]]+)\]\((https?:\/\/[^\s<>()]+(?:\([^\s<>()]*\)[^\s<>()]*)*)\)|@\[(?:HW|Task|Note|Subject|Exam|Book|Reading|Mistake|Card|Alarm|Focus|Illuminate):\s*([^\]]+)\])/g;
  let lastIdx = 0;
  let match;
  while ((match = inlineRe.exec(lineText)) !== null) {
    if (match.index > lastIdx) {
      const node = textNode(lineText.slice(lastIdx, match.index));
      if (typeof node !== 'string') parent.appendChild(node);
    }
    const tok = match[0];
    if (match[2] !== undefined) {
      parent.appendChild(elFn('strong', { text: match[2] }));
    } else if (match[3] !== undefined) {
      parent.appendChild(elFn('em', { text: match[3] }));
    } else if (match[4] !== undefined) {
      parent.appendChild(elFn('del', { text: match[4] }));
    } else if (match[5] !== undefined) {
      parent.appendChild(elFn('code', { className: 'note-md__code', text: match[5] }));
    } else if (match[6] !== undefined && match[7] !== undefined) {
      parent.appendChild(elFn('a', {
        href: match[7],
        target: '_blank',
        rel: 'noopener noreferrer',
        className: 'note-md__link',
        text: match[6]
      }));
    } else if (match[8] !== undefined) {
      parent.appendChild(buildInteractiveChipNode(tok, elFn, opts));
    } else {
      const node = textNode(tok);
      if (typeof node !== 'string') parent.appendChild(node);
    }
    lastIdx = match.index + tok.length;
  }
  if (lastIdx < lineText.length) {
    const node = textNode(lineText.slice(lastIdx));
    if (typeof node !== 'string') parent.appendChild(node);
  }
}

/**
 * Pure-DOM Markdown renderer (strictly zero innerHTML).
 * @param {string} markdownText
 * @param {HTMLElement} containerEl
 * @param {Function} elFn
 * @param {Function} clearFn
 */
export function renderMarkdownDom(markdownText, containerEl, elFn, clearFn, opts = {}) {
  if (!containerEl) return;
  clearFn(containerEl);
  const lines = String(markdownText || '').replace(/\r\n/g, '\n').split('\n');
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    // Fenced code block
    if (line.trim().startsWith('```')) {
      const buf = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        buf.push(lines[i]);
        i++;
      }
      if (i < lines.length) i++;
      containerEl.appendChild(elFn('pre', { className: 'note-md__pre' },
        elFn('code', { text: buf.join('\n') })
      ));
      continue;
    }

    // Headings
    const hMatch = line.match(/^(#{1,3})\s+(.+)$/);
    if (hMatch) {
      const lvl = hMatch[1].length;
      const tag = lvl === 1 ? 'h2' : (lvl === 2 ? 'h3' : 'h4');
      const hEl = elFn(tag, { className: 'note-md__h' });
      appendInlineFormatted(hEl, hMatch[2], elFn, opts);
      containerEl.appendChild(hEl);
      i++;
      continue;
    }

    // Blockquote (group consecutive > lines)
    if (/^>\s?/.test(line)) {
      const bq = elFn('blockquote', { className: 'note-md__quote' });
      let firstLine = true;
      while (i < lines.length && /^>\s?/.test(lines[i])) {
        if (!firstLine) bq.appendChild(elFn('br'));
        appendInlineFormatted(bq, lines[i].replace(/^>\s?/, ''), elFn, opts);
        firstLine = false;
        i++;
      }
      containerEl.appendChild(bq);
      continue;
    }

    // Checklist / Bullet / Ordered lists
    if (/^\s*[-*]\s+\[[ xX]\]\s+/.test(line) || /^\s*[-*]\s+/.test(line)) {
      const ul = elFn('ul', { className: 'note-md__list' });
      while (i < lines.length && (/^\s*[-*]\s+/.test(lines[i]))) {
        const cur = lines[i];
        const chkM = cur.match(/^\s*[-*]\s+\[([ xX])\]\s+(.*)$/);
        const li = elFn('li', { className: 'note-md__li' });
        if (chkM) {
          const checked = chkM[1].toLowerCase() === 'x';
          li.appendChild(elFn('span', { className: 'note-md__chk', text: checked ? '[x] ' : '[ ] ' }));
          appendInlineFormatted(li, chkM[2], elFn, opts);
        } else {
          appendInlineFormatted(li, cur.replace(/^\s*[-*]\s+/, ''), elFn, opts);
        }
        ul.appendChild(li);
        i++;
      }
      containerEl.appendChild(ul);
      continue;
    }

    if (/^\s*\d+\.\s+/.test(line)) {
      const ol = elFn('ol', { className: 'note-md__list' });
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        const li = elFn('li', { className: 'note-md__li' });
        appendInlineFormatted(li, lines[i].replace(/^\s*\d+\.\s+/, ''), elFn, opts);
        ol.appendChild(li);
        i++;
      }
      containerEl.appendChild(ol);
      continue;
    }

    if (!line.trim()) {
      containerEl.appendChild(elFn('div', { className: 'note-md__spacer' }));
      i++;
      continue;
    }

    const pEl = elFn('p', { className: 'note-md__p' });
    appendInlineFormatted(pEl, line, elFn, opts);
    containerEl.appendChild(pEl);
    i++;
  }
}

/**
 * Create shared pure-DOM formatting toolbar above a textarea + Write/Read preview toggle.
 */
export function createFormattingToolbar(opts = {}) {
  const { el, clear, isZh, textarea, previewEl, onTogglePreview, storeRef } = opts;
  let previewMode = false;

  const groupChildren = [];
  const fmtBtns = [];
  for (const act of TOOLBAR_ACTIONS) {
    if (act.sepBefore) groupChildren.push(el('span', { className: 'note-fmtbar__sep', 'aria-hidden': 'true' }));
    const btn = el('button', {
      type: 'button',
      className: 'btn btn--xs btn--ghost note-fmtbar__btn',
      'data-fmt': act.id,
      'data-testid': `fmt-btn-${act.id}`,
      title: act.title,
      text: act.label,
      onClick: () => {
        if (previewMode) setPreviewMode(false);
        applyMarkdownFormat(textarea, act.id);
      }
    });
    fmtBtns.push(btn);
    groupChildren.push(btn);
  }

  const modeBtn = el('button', {
    type: 'button',
    className: 'btn btn--xs btn--soft note-fmtbar__mode',
    'data-testid': 'fmt-preview-toggle',
    title: isZh?.() ? '阅读预览 / 编辑' : 'Read Preview / Write',
    text: nt('note_preview', isZh?.())
  });

  const setPreviewMode = (next) => {
    previewMode = Boolean(next);
    modeBtn.classList.toggle('is-active', previewMode);
    modeBtn.textContent = previewMode ? nt('note_write', isZh?.()) : nt('note_preview', isZh?.());
    if (textarea) textarea.hidden = previewMode;
    if (previewEl) {
      previewEl.hidden = !previewMode;
      if (previewMode) renderMarkdownDom(textarea?.value || '', previewEl, el, clear, { storeRef });
    }
    for (const b of fmtBtns) b.disabled = previewMode;
    onTogglePreview?.(previewMode);
  };

  modeBtn.addEventListener('click', () => setPreviewMode(!previewMode));

  if (textarea) {
    textarea.addEventListener('keydown', (e) => {
      if ((e.metaKey || e.ctrlKey) && !e.shiftKey) {
        const k = String(e.key || '').toLowerCase();
        if (k === 'b') {
          e.preventDefault();
          applyMarkdownFormat(textarea, 'bold');
        } else if (k === 'i') {
          e.preventDefault();
          applyMarkdownFormat(textarea, 'italic');
        }
      }
    });
  }

  const barEl = el('div', { className: 'note-fmtbar', 'data-testid': 'note-fmt-toolbar' },
    el('div', { className: 'note-fmtbar__group' }, ...groupChildren),
    modeBtn
  );

  return {
    el: barEl,
    isPreview: () => previewMode,
    setPreviewMode
  };
}
