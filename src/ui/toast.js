/**
 * @fileoverview Non-blocking accessible toast queue with optional 1-tap Undo.
 */
import { el } from './dom.js';

/**
 * Show a temporary toast message.
 * @param {string} msg
 * @param {'ok'|'warn'|'error'|''} [kind]
 * @param {{ label?: string, onClick?: () => void, duration?: number }} [opts]
 */
export function showToast(msg, kind = '', opts = {}) {
  const root = document.getElementById('toastRoot');
  if (!root || !msg) return;

  const hasAction = Boolean(opts.label && typeof opts.onClick === 'function');
  if (!hasAction) {
    // Coalesce routine non-Undo status toasts cleanly so at most 1 routine status toast sits in #toastRoot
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
  const dismiss = () => {
    if (timer) clearTimeout(timer);
    if (toast.parentNode) toast.parentNode.removeChild(toast);
  };

  if (hasAction) {
    const btn = el('button', {
      type: 'button',
      className: 'toast__action',
      text: opts.label,
      onClick: () => {
        dismiss();
        try { opts.onClick(); } catch (_) {}
      }
    });
    toast.appendChild(btn);
  }

  root.appendChild(toast);
  timer = setTimeout(dismiss, opts.duration || (opts.onClick ? 5200 : 3200));
}
