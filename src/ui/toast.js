/**
 * @fileoverview Non-blocking accessible toast queue with optional 1-tap Undo & Cmd/Ctrl+Z shortcut.
 */
import { el } from './dom.js';

let lastUndo = null;
let undoKeyBound = false;

function ensureUndoKey() {
  if (undoKeyBound || typeof globalThis.addEventListener !== 'function') return;
  undoKeyBound = true;
  globalThis.addEventListener('keydown', (e) => {
    if (!lastUndo || (!e.metaKey && !e.ctrlKey) || e.shiftKey || e.key.toLowerCase() !== 'z') return;
    const tag = String(e.target?.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || e.target?.isContentEditable) return;
    e.preventDefault();
    const fn = lastUndo;
    lastUndo = null;
    try { fn(); } catch (_) {}
  });
}

/**
 * Show a temporary toast message.
 * @param {string} msg
 * @param {'ok'|'warn'|'error'|''} [kind]
 * @param {{ label?: string, onClick?: () => void, duration?: number }} [opts]
 */
export function showToast(msg, kind = '', opts = {}) {
  const root = document.getElementById('toastRoot');
  if (!root || !msg) return;
  ensureUndoKey();

  const hasAction = Boolean(opts.label && typeof opts.onClick === 'function');
  if (!hasAction) {
    for (const prev of Array.from(root.children)) {
      if (prev.getAttribute?.('data-has-action') !== '1') {
        prev.parentNode?.removeChild?.(prev);
      }
    }
  }

  const toast = el('div', {
    className: `toast${kind ? ` toast--${kind}` : ''}`,
    role: 'status',
    'data-has-action': hasAction ? '1' : '0'
  }, el('span', { text: msg }));

  let timer = null;
  let undoRef = null;
  const dismiss = () => {
    if (timer) clearTimeout(timer);
    if (undoRef && lastUndo === undoRef) lastUndo = null;
    if (toast.parentNode) toast.parentNode.removeChild(toast);
  };

  if (hasAction) {
    undoRef = () => {
      dismiss();
      try { opts.onClick(); } catch (_) {}
    };
    if (/undo|撤销/i.test(String(opts.label))) lastUndo = undoRef;
    const btn = el('button', {
      type: 'button',
      className: 'toast__action',
      text: opts.label,
      onClick: undoRef
    });
    toast.appendChild(btn);
  }

  root.appendChild(toast);
  timer = setTimeout(dismiss, opts.duration || (opts.onClick ? 5200 : 3200));
}
