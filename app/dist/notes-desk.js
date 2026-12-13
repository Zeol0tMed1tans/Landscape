;(function(){
'use strict';
const __V10_FAC = globalThis.__V10_FAC || (globalThis.__V10_FAC = {});
const __V10_MODS = globalThis.__V10_MODS || (globalThis.__V10_MODS = {});
function __def(id, fn) { __V10_FAC[id] = fn; }
function __req(id) {
  if (__V10_MODS[id]) return __V10_MODS[id];
  const fn = __V10_FAC[id];
  if (!fn) throw new Error('Missing V10 module: ' + id);
  const exp = {};
  __V10_MODS[id] = exp;
  fn(__req, exp);
  return exp;
}
__def("notes-desk/notes-i18n.js", function(__req, __exp) {
const NOTES_DICT = {
en: {
note_popout: 'Pop Out',
note_unsaved_title: 'Unsaved Changes',
note_unsaved_msg: 'Save changes to this note before closing?',
note_dont_save: "Don't Save",
note_dirty: 'Unsaved',
note_saved_badge: 'Saved',
note_tags_ph: 'Tags (comma separated)',
note_write: 'Write',
note_preview: 'Read Preview',
note_conflict_msg: 'Linked Instant Note has newer edits.',
note_load_instant: 'Load Instant Note',
note_keep_official: 'Keep Official Copy',
instant_btn_tip: 'Instant Note (Auto-saved)',
instant_title_ph: 'Instant Note…',
instant_autosaved: 'Auto-saved',
instant_history: 'History',
instant_history_empty: 'No instant notes yet.',
instant_save_official: 'Save Note',
instant_max5_warn: 'Maximum 5 hovering Instant Notes open.',
instant_parked_msg: '{n} Instant Note(s) safely parked · auto-saved',
instant_restore: 'Restore',
instant_promoted: 'Saved as Official Note',
instant_storage_warn: 'Recovered Instant Notes cache cleanly.',
note_popup_blocked: 'Popup blocked — opened in full-window workspace.'
},
zh: {
note_popout: '独立窗口',
note_unsaved_title: '未保存的更改',
note_unsaved_msg: '关闭前是否保存对当前笔记的更改？',
note_dont_save: '不保存',
note_dirty: '未保存',
note_saved_badge: '已保存',
note_tags_ph: '标签（逗号分隔）',
note_write: '编辑',
note_preview: '阅读预览',
note_conflict_msg: '关联的随手记存在较新修改。',
note_load_instant: '载入随手记内容',
note_keep_official: '保留正式版',
instant_btn_tip: '随手悬浮记（自动保存）',
instant_title_ph: '随手记标题…',
instant_autosaved: '自动保存',
instant_history: '历史记录',
instant_history_empty: '暂无随手记历史。',
instant_save_official: '存入正式笔记',
instant_max5_warn: '最多同时悬浮打开 5 张随手记。',
instant_parked_msg: '已安全暂存 {n} 张随手记 · 自动保存',
instant_restore: '恢复显示',
instant_promoted: '已保存为正式笔记',
instant_storage_warn: '已安全恢复随手记本地缓存。',
note_popup_blocked: '弹窗被拦截，已在全屏窗口中打开。'
}
};
function nt(key, zhFlag, vars) {
const table = zhFlag ? NOTES_DICT.zh : NOTES_DICT.en;
let str = Object.prototype.hasOwnProperty.call(table, key)
? table[key]
: (Object.prototype.hasOwnProperty.call(NOTES_DICT.en, key) ? NOTES_DICT.en[key] : key);
if (vars) {
for (const k of Object.keys(vars)) {
str = str.split('{' + k + '}').join(String(vars[k]));
}
}
return str;
}
Object.defineProperty(__exp, "nt", { enumerable: true, get: () => nt });
});
__def("notes-desk/markdown-dom.js", function(__req, __exp) {
const { nt } = __req("notes-desk/notes-i18n.js");
const TOOLBAR_ACTIONS = [
{ id: 'bold', label: 'B', title: 'Bold (Ctrl/⌘+B)' },
{ id: 'italic', label: 'I', title: 'Italic (Ctrl/⌘+I)' },
{ id: 'strike', label: 'S', title: 'Strikethrough' },
{ id: 'heading', label: 'H2', title: 'Heading' },
{ id: 'ul', label: '• List', title: 'Bullet List' },
{ id: 'ol', label: '1. List', title: 'Numbered List' },
{ id: 'check', label: '[ ]', title: 'Checklist' },
{ id: 'quote', 'label': '> Quote', title: 'Blockquote' },
{ id: 'code', label: '</>', title: 'Code' },
{ id: 'link', label: 'Link', title: 'Link' }
];
function dispatchInputEvent(textarea) {
try {
textarea.dispatchEvent(new Event('input', { bubbles: true }));
} catch (_) {
try { textarea.dispatchEvent({ type: 'input', target: textarea }); } catch (__) {}
}
}
function applyMarkdownFormat(textarea, action) {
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
function appendInlineFormatted(parent, lineText, elFn) {
const doc = globalThis.document;
const textNode = (s) => (doc?.createTextNode ? doc.createTextNode(s) : s);
const inlineRe = /(\*\*(?!\s)(.+?)(?<!\s)\*\*|\*(?!\s)([^*\n]+?)(?<!\s)\*|~~([^~\n]+)~~|`([^`\n]+)`|\[([^\]]+)\]\((https?:\/\/(?:[^\s()]+|\([^\s()]*\))+)\)|@\[(?:HW|Task):\s*([^\]]+)\])/g;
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
parent.appendChild(elFn('span', { className: 'note-md__ref', text: tok }));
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
function renderMarkdownDom(markdownText, containerEl, elFn, clearFn) {
if (!containerEl) return;
clearFn(containerEl);
const lines = String(markdownText || '').replace(/\r\n/g, '\n').split('\n');
let i = 0;
while (i < lines.length) {
const line = lines[i];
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
const hMatch = line.match(/^(#{1,3})\s+(.+)$/);
if (hMatch) {
const lvl = hMatch[1].length;
const tag = lvl === 1 ? 'h2' : (lvl === 2 ? 'h3' : 'h4');
const hEl = elFn(tag, { className: 'note-md__h' });
appendInlineFormatted(hEl, hMatch[2], elFn);
containerEl.appendChild(hEl);
i++;
continue;
}
if (/^>\s?/.test(line)) {
const bq = elFn('blockquote', { className: 'note-md__quote' });
let firstLine = true;
while (i < lines.length && /^>\s?/.test(lines[i])) {
if (!firstLine) bq.appendChild(elFn('br'));
appendInlineFormatted(bq, lines[i].replace(/^>\s?/, ''), elFn);
firstLine = false;
i++;
}
containerEl.appendChild(bq);
continue;
}
if (/^\s*[-*]\s+\[[ xX]\]\s+/.test(line) || /^\s*[-*]\s+/.test(line)) {
const ul = elFn('ul', { className: 'note-md__list' });
while (i < lines.length && (/^\s*[-*]\s+/.test(lines[i]))) {
const cur = lines[i];
const chkM = cur.match(/^\s*[-*]\s+\[([ xX])\]\s+(.*)$/);
const li = elFn('li', { className: 'note-md__li' });
if (chkM) {
const checked = chkM[1].toLowerCase() === 'x';
li.appendChild(elFn('span', { className: 'note-md__chk', text: checked ? '[x] ' : '[ ] ' }));
appendInlineFormatted(li, chkM[2], elFn);
} else {
appendInlineFormatted(li, cur.replace(/^\s*[-*]\s+/, ''), elFn);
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
appendInlineFormatted(li, lines[i].replace(/^\s*\d+\.\s+/, ''), elFn);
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
appendInlineFormatted(pEl, line, elFn);
containerEl.appendChild(pEl);
i++;
}
}
function createFormattingToolbar(opts = {}) {
const { el, clear, isZh, textarea, previewEl, onTogglePreview } = opts;
let previewMode = false;
const fmtBtns = TOOLBAR_ACTIONS.map((act) => el('button', {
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
}));
const modeBtn = el('button', {
type: 'button',
className: 'btn btn--xs btn--soft note-fmtbar__mode',
'data-testid': 'fmt-preview-toggle',
text: nt('note_preview', isZh?.())
});
const setPreviewMode = (next) => {
previewMode = Boolean(next);
modeBtn.classList.toggle('is-active', previewMode);
modeBtn.textContent = previewMode ? nt('note_write', isZh?.()) : nt('note_preview', isZh?.());
if (textarea) textarea.hidden = previewMode;
if (previewEl) {
previewEl.hidden = !previewMode;
if (previewMode) renderMarkdownDom(textarea?.value || '', previewEl, el, clear);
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
el('div', { className: 'note-fmtbar__group' }, ...fmtBtns),
modeBtn
);
return {
el: barEl,
isPreview: () => previewMode,
setPreviewMode
};
}
Object.defineProperty(__exp, "applyMarkdownFormat", { enumerable: true, get: () => applyMarkdownFormat });
Object.defineProperty(__exp, "renderMarkdownDom", { enumerable: true, get: () => renderMarkdownDom });
Object.defineProperty(__exp, "createFormattingToolbar", { enumerable: true, get: () => createFormattingToolbar });
});
__def("notes-desk/calc-expr.js", function(__req, __exp) {
const CONSTANTS = { pi: Math.PI, e: Math.E };
const FUNCS = {
sqrt: Math.sqrt,
abs: Math.abs,
sin: Math.sin,
cos: Math.cos,
tan: Math.tan,
log: Math.log10,
ln: Math.log,
round: Math.round,
floor: Math.floor,
ceil: Math.ceil,
min: Math.min,
max: Math.max
};
function normalizeCalcExpression(raw) {
return String(raw || '')
.replace(/÷/g, '/')
.replace(/[−–]/g, '-')
.replace(/×/g, '*')
.replace(/(\d|\))\s*[xX]\s*(?=[+\-]?\d|\(|\.)/g, '$1*')
.trim();
}
function formatCalcNumber(val) {
if (typeof val !== 'number' || !Number.isFinite(val)) return null;
if (Math.abs(val) < 1e-14) return '0';
const cleaned = Number(val.toPrecision(12));
if (!Number.isFinite(cleaned)) return null;
return Object.is(cleaned, -0) ? '0' : String(cleaned);
}
function tokenizeCalc(src) {
const toks = [];
let i = 0;
while (i < src.length) {
const ch = src[i];
if (/\s/.test(ch)) { i++; continue; }
if (/[0-9.]/.test(ch)) {
const m = src.slice(i).match(/^(?:\d+\.?\d*|\.\d+)(?:[eE][+\-]?\d+)?/);
if (!m) return null;
const num = Number(m[0]);
if (!Number.isFinite(num)) return null;
toks.push({ t: 'n', v: num });
i += m[0].length;
continue;
}
if (/[A-Za-z_]/.test(ch)) {
const m = src.slice(i).match(/^[A-Za-z_][A-Za-z0-9_]*/);
toks.push({ t: 'id', v: m[0].toLowerCase() });
i += m[0].length;
continue;
}
if ('+-*/^%(),'.includes(ch)) {
toks.push({ t: ch, v: ch });
i++;
continue;
}
return null;
}
return toks;
}
function evaluateCalcExpression(raw) {
const rawStr = String(raw || '').trim();
if (!rawStr) return { ok: false };
const hasOpOrFn = /[+\-*/^%xX×÷]/.test(rawStr)
|| /\b(?:sqrt|abs|sin|cos|tan|log|ln|round|floor|ceil|min|max)\s*\(/i.test(rawStr);
if (!hasOpOrFn) return { ok: false };
const expr = normalizeCalcExpression(rawStr);
const toks = tokenizeCalc(expr);
if (!toks || !toks.length) return { ok: false };
let pos = 0;
const peek = () => toks[pos] || null;
const take = () => toks[pos++];
function parsePrimary() {
const tok = peek();
if (!tok) return NaN;
if (tok.t === 'n') { take(); return tok.v; }
if (tok.t === 'id') {
take();
if (peek()?.t === '(') {
const fn = FUNCS[tok.v];
if (!fn) return NaN;
take();
const args = [];
if (peek()?.t !== ')') {
args.push(parseAddSub());
while (peek()?.t === ',') { take(); args.push(parseAddSub()); }
}
if (take()?.t !== ')') return NaN;
if (!args.length && (tok.v === 'min' || tok.v === 'max')) return NaN;
return fn(...args);
}
return Object.prototype.hasOwnProperty.call(CONSTANTS, tok.v) ? CONSTANTS[tok.v] : NaN;
}
if (tok.t === '(') {
take();
const val = parseAddSub();
if (take()?.t !== ')') return NaN;
return val;
}
return NaN;
}
function parseImplicitMul() {
let left = parsePrimary();
while (Number.isFinite(left) && (peek()?.t === '(' || peek()?.t === 'id')) {
left *= parsePrimary();
}
return left;
}
function parsePower() {
const base = parseImplicitMul();
if (peek()?.t === '^') {
take();
return Math.pow(base, parseUnary());
}
return base;
}
function parseUnary() {
if (peek()?.t === '+') { take(); return parseUnary(); }
if (peek()?.t === '-') { take(); return -parseUnary(); }
return parsePower();
}
function parseMulDiv() {
let val = parseUnary();
while (peek()?.t === '*' || peek()?.t === '/' || peek()?.t === '%') {
const op = take().t;
const rhs = parseUnary();
if (op === '*') val *= rhs;
else if (op === '/') { if (rhs === 0) return NaN; val /= rhs; }
else { if (rhs === 0) return NaN; val %= rhs; }
}
return val;
}
function parseAddSub() {
let val = parseMulDiv();
while (peek()?.t === '+' || peek()?.t === '-') {
const op = take().t;
const rhs = parseMulDiv();
val = op === '+' ? val + rhs : val - rhs;
}
return val;
}
const result = parseAddSub();
if (pos !== toks.length || !Number.isFinite(result)) return { ok: false };
const formatted = formatCalcNumber(result);
return formatted === null ? { ok: false } : { ok: true, value: result, formatted };
}
Object.defineProperty(__exp, "normalizeCalcExpression", { enumerable: true, get: () => normalizeCalcExpression });
Object.defineProperty(__exp, "formatCalcNumber", { enumerable: true, get: () => formatCalcNumber });
Object.defineProperty(__exp, "evaluateCalcExpression", { enumerable: true, get: () => evaluateCalcExpression });
});
__def("notes-desk/note-at-menu.js", function(__req, __exp) {
const { evaluateCalcExpression } = __req("notes-desk/calc-expr.js");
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
function filterAtCandidates(query, storeRef, isZh) {
const qLow = String(query || '').toLowerCase();
const list = collectTaskCandidates(storeRef, isZh);
if (!qLow) return list.slice(0, 9);
return list.filter((item) => item.title.toLowerCase().startsWith(qLow)).slice(0, 9);
}
function extractCalcPrediction(textBeforeCaret) {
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
function attachNoteAtAssistant(opts = {}) {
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
Object.defineProperty(__exp, "filterAtCandidates", { enumerable: true, get: () => filterAtCandidates });
Object.defineProperty(__exp, "extractCalcPrediction", { enumerable: true, get: () => extractCalcPrediction });
Object.defineProperty(__exp, "attachNoteAtAssistant", { enumerable: true, get: () => attachNoteAtAssistant });
});
__def("notes-desk/instant-notes.js", function(__req, __exp) {
const { createFormattingToolbar } = __req("notes-desk/markdown-dom.js");
const { attachNoteAtAssistant } = __req("notes-desk/note-at-menu.js");
const { nt } = __req("notes-desk/notes-i18n.js");
const LS_INSTANT_NOTES = 'sp.v10.instant_notes.v1';
const MAX_INSTANT_NOTES = 5;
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
function createInstantNotesManager(runtime = {}) {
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
className: 'btn btn--xs btn--primary',
'data-testid': 'instant-note-promote-btn',
text: nt('instant_save_official', isZh?.()),
onClick: () => promoteToOfficial(rec.id)
});
const closeBtn = el('button', {
type: 'button',
className: 'iconbtn instant-pad__close',
'data-testid': 'instant-note-close-btn',
'aria-label': t?.('close') || 'Close',
onClick: () => closePad(rec.id)
}, icon ? icon('close', 14) : '×');
const head = el('div', { className: 'instant-pad__head', 'data-testid': 'instant-note-drag-handle' },
titleInp,
el('span', { className: 'cmdk__meta instant-pad__badge', text: nt('instant_autosaved', isZh?.()) }),
histBtn,
saveOfficialBtn,
closeBtn
);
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
textarea.addEventListener('input', () => {
rec.body = textarea.value;
rec.updated = Date.now();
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
textarea,
previewEl,
onTogglePreview: (pv) => {
editorWrap.hidden = Boolean(pv);
if (pv) atAssistant?.hide?.();
}
});
atAssistant = attachNoteAtAssistant({
textarea,
editorWrap,
toolbarEl: toolbar.el,
storeRef,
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
pad.style.height = `${Math.round(rec.h)}px`;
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
pad.appendChild(head);
pad.appendChild(drawerEl);
pad.appendChild(toolbar.el);
pad.appendChild(editorWrap);
pad.appendChild(previewEl);
pad.appendChild(resizeGrip);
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
for (const rec of active) {
const node = createPadElement(rec);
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
Object.defineProperty(__exp, "createInstantNotesManager", { enumerable: true, get: () => createInstantNotesManager });
Object.defineProperty(__exp, "LS_INSTANT_NOTES", { enumerable: true, get: () => LS_INSTANT_NOTES });
Object.defineProperty(__exp, "MAX_INSTANT_NOTES", { enumerable: true, get: () => MAX_INSTANT_NOTES });
});
__def("notes-desk/official-note-editor.js", function(__req, __exp) {
const { createFormattingToolbar } = __req("notes-desk/markdown-dom.js");
const { attachNoteAtAssistant } = __req("notes-desk/note-at-menu.js");
const { nt } = __req("notes-desk/notes-i18n.js");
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
function createOfficialNoteController(runtime = {}, instantMgr = null) {
const { el, clear, icon, createPixelIcon, t, isZh, showToast, openDialog, storeRef, syncRef, refresh } = runtime;
let activeSession = null;
let bus = null;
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
label: t?.('cancel') || 'Cancel',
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
label: t?.('save') || 'Save',
kind: 'primary',
submit: true,
onClick: () => onSaveChoice?.() !== false
}
]
});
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
const host = globalThis.document?.getElementById?.('modalRoot') || globalThis.document?.body;
if (!host) { onDiscardChoice?.(); return; }
const wrap = el('div', { className: 'modal-backdrop', 'data-testid': 'note-unsaved-guard' },
el('div', { className: 'dlg dlg--sm' },
el('div', { className: 'dlg__head' }, el('h3', { className: 'dlg__title', text: nt('note_unsaved_title', isZh?.()) })),
el('div', { className: 'dlg__body' }, el('p', { text: nt('note_unsaved_msg', isZh?.()) })),
el('div', { className: 'dlg__foot' },
el('button', { type: 'button', className: 'btn btn--sm btn--ghost', 'data-testid': 'note-guard-cancel', text: t?.('cancel') || 'Cancel', onClick: () => wrap.remove?.() }),
el('button', { type: 'button', className: 'btn btn--sm btn--danger', 'data-testid': 'note-guard-discard', text: nt('note_dont_save', isZh?.()), onClick: () => { wrap.remove?.(); onDiscardChoice?.(); } }),
el('button', { type: 'button', className: 'btn btn--sm btn--primary', 'data-testid': 'note-guard-save', text: t?.('save') || 'Save', onClick: () => { wrap.remove?.(); onSaveChoice?.(); } })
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
el,
clear,
isZh,
ac
});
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
hidden: !currentExisting,
onClick: () => {
if (isDirty() && !doSave()) return;
const nid = currentExisting?.id || activeNoteId;
if (nid && openNoteWindow(nid, titleInp.value.trim() || note.title)) {
destroySession(true);
}
}
}, createPixelIcon ? createPixelIcon('popout', 12) : null, el('span', { text: t?.('note_popout') || 'Pop Out' })) : null;
const delBtn = el('button', {
type: 'button',
className: 'btn btn--xs btn--danger',
'data-testid': 'note-desk-delete',
hidden: !currentExisting,
text: t?.('delete') || 'Delete',
onClick: () => {
if (!currentExisting) return;
storeRef?.remove?.('folio_note', currentExisting.id);
storeRef?.flush?.();
syncRef?.now?.();
broadcastNotesEvent({ type: 'note-updated', noteId: currentExisting.id });
showToast?.(t?.('toast_deleted') || 'Deleted', 'ok');
opts.onSaved?.(null);
destroySession(true);
}
});
const saveBtn = el('button', {
type: 'button',
className: 'btn btn--xs btn--primary',
'data-testid': 'note-desk-save',
text: t?.('save') || 'Save',
onClick: () => { doSave(); }
});
const topBar = el('div', { className: 'note-desk__top row row--between row--wrap' },
el('div', { className: 'note-desk__left row' }, closeBtn, titleInp, statusBadge),
el('div', { className: 'note-desk__right row' }, starBtn, popoutBtn, delBtn, saveBtn)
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
const modal = globalThis.document?.querySelector?.('[data-testid="note-unsaved-guard"]');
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
inv('open_note_window', { noteId: String(noteId), title: cleanTitle }).catch(() => {
openOfficialEditor({ noteId });
});
return true;
}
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
Object.defineProperty(__exp, "createOfficialNoteController", { enumerable: true, get: () => createOfficialNoteController });
});
__def("notes-desk-entry.js", function(__req, __exp) {
const { getChunk, registerChunk } = __req("core/chunks.js");
const { createInstantNotesManager } = __req("notes-desk/instant-notes.js");
const { createOfficialNoteController } = __req("notes-desk/official-note-editor.js");
const { applyMarkdownFormat, renderMarkdownDom } = __req("notes-desk/markdown-dom.js");
const { evaluateCalcExpression } = __req("notes-desk/calc-expr.js");
const { extractCalcPrediction, filterAtCandidates } = __req("notes-desk/note-at-menu.js");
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
const NOTES_DESK = {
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
evaluateCalcExpression
};
registerChunk('notes', NOTES_DESK);
globalThis.__LANDSCAPE_NOTES_DESK__ = NOTES_DESK;
Object.defineProperty(__exp, "NOTES_DESK", { enumerable: true, get: () => NOTES_DESK });
});
__req("notes-desk-entry.js");
})();
//# sourceMappingURL=notes-desk.js.map