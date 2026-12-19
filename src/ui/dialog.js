/**
 * @fileoverview Accessible Dialog / Mobile Bottom-Sheet manager.
 * Exposes window.UI compatibility surface for legacy TimetableImport.
 */
import { el } from './dom.js';
import { icon } from './icons.js';
import { t } from '../core/i18n.js';

let onClosedCb = null;
const activeClosers = new Set();

export function isDialogOpen() {
  return activeClosers.size > 0;
}

export function closeAllDialogs() {
  for (const fn of Array.from(activeClosers)) {
    try { fn(); } catch (_) {}
  }
}

export function setOnDialogsClosed(fn) {
  onClosedCb = typeof fn === 'function' ? fn : null;
}

/**
 * Open a modal dialog (turns into a bottom sheet on narrow phones).
 * @param {{
 *   title: string,
 *   body: HTMLElement | string,
 *   size?: 'sm'|'md'|'lg',
 *   onClose?: () => void,
 *   actions?: Array<{ label: string, kind?: string, apart?: boolean, submit?: boolean, value?: any, onClick?: (body: HTMLElement, close: (val?: any) => void) => boolean|void }>
 * }} opts
 */
export function openDialog(opts) {
  const root = document.getElementById('modalRoot') || document.body;
  const ac = new AbortController();
  const prevFocus = document.activeElement;

  const backdrop = el('div', { className: 'modal-backdrop' });
  const dlg = el('div', {
    className: `dlg dlg--${opts.size || 'md'}`,
    role: 'dialog',
    'aria-modal': 'true',
    'aria-label': opts.title || ''
  });

  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    activeClosers.delete(close);
    ac.abort();
    if (backdrop.parentNode) backdrop.parentNode.removeChild(backdrop);
    try { opts.onClose?.(); } catch (_) {}
    if (prevFocus && typeof prevFocus.focus === 'function') {
      try { prevFocus.focus({ preventScroll: true }); } catch (_) {}
    }
    if (activeClosers.size === 0 && onClosedCb) {
      try { onClosedCb(); } catch (_) {}
    }
  };
  activeClosers.add(close);

  const head = el('div', 'dlg__head',
    el('h3', { className: 'dlg__title', text: opts.title || '' }),
    el('button', {
      type: 'button',
      className: 'iconbtn',
      'aria-label': t('close'),
      onClick: () => close()
    }, icon('close', 16))
  );

  const body = el('div', 'dlg__body');
  if (typeof opts.body === 'string') {
    body.appendChild(el('p', { text: opts.body }));
  } else if (opts.body) {
    body.appendChild(opts.body);
  }

  dlg.appendChild(head);
  dlg.appendChild(body);

  let isDirty = false;
  let primaryBtnRef = null;
  body.addEventListener('input', () => { isDirty = true; }, { signal: ac.signal });

  const actions = Array.isArray(opts.actions) ? opts.actions : [];
  if (actions.length) {
    const foot = el('div', 'dlg__foot');
    let submitBtn = null;
    for (const act of actions) {
      const cls = ['btn', 'btn--sm'];
      if (act.kind === 'primary') cls.push('btn--primary');
      else if (act.kind === 'danger') cls.push('btn--danger');
      else if (act.kind === 'ghost') cls.push('btn--ghost');
      if (act.apart) cls.push('dlg__apart');

      const btn = el('button', {
        type: 'button',
        className: cls.join(' '),
        text: act.label,
        onClick: () => {
          if (typeof act.onClick === 'function') {
            const res = act.onClick(body, close);
            if (res !== false) close();
          } else {
            close();
          }
        }
      });
      if (act.submit) submitBtn = btn;
      if (act.kind === 'primary') primaryBtnRef = btn;
      foot.appendChild(btn);
    }
    dlg.appendChild(foot);

    body.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.isComposing && submitBtn && e.target?.tagName !== 'TEXTAREA') {
        e.preventDefault();
        submitBtn.click();
      }
    }, { signal: ac.signal });
  }

  backdrop.addEventListener('click', (e) => {
    if (e.target !== backdrop) return;
    if (isDirty && primaryBtnRef && !opts.allowDirtyBackdropClose) {
      primaryBtnRef.classList?.remove?.('is-nudge');
      void primaryBtnRef.offsetWidth;
      primaryBtnRef.classList?.add?.('is-nudge');
      return;
    }
    close();
  }, { signal: ac.signal });

  globalThis.addEventListener('keydown', (e) => {
    const ch = root.children;
    if (ch?.length && ch[ch.length - 1] !== backdrop) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopImmediatePropagation?.();
      close();
      return;
    }
    if (e.key === 'Tab') {
      const list = Array.from(dlg.querySelectorAll(
        'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )).filter((elNode) => elNode.offsetParent !== null || elNode === document.activeElement);
      if (!list.length) {
        e.preventDefault();
        return;
      }
      const first = list[0];
      const last = list[list.length - 1];
      const cur = document.activeElement;
      if (e.shiftKey) {
        if (cur === first || !dlg.contains(cur)) {
          e.preventDefault();
          last.focus();
        }
      } else if (cur === last || !dlg.contains(cur)) {
        e.preventDefault();
        first.focus();
      }
    }
  }, { signal: ac.signal });

  backdrop.appendChild(dlg);
  root.appendChild(backdrop);

  const autofocusEl = dlg.querySelector('[autofocus], input, select, textarea');
  if (autofocusEl && typeof autofocusEl.focus === 'function') {
    setTimeout(() => { try { autofocusEl.focus(); } catch (_) {} }, 10);
  }

  return close;
}

export function confirmDialog({ title, message, confirmLabel, kind = 'danger' }) {
  return new Promise((resolve) => {
    let settled = false;
    const done = (v) => {
      if (!settled) {
        settled = true;
        resolve(v);
      }
    };
    openDialog({
      title,
      body: message,
      size: 'sm',
      onClose: () => done(false),
      actions: [
        { label: t('cancel') },
        { label: confirmLabel || t('save'), kind, submit: true, onClick: () => done(true) }
      ]
    });
  });
}
