/**
 * @fileoverview Classic Macintosh Card WindowShade Collapse Control (`card-shade.js`).
 */
import { el } from './dom.js';

const PFX = 'ls.sh.';
const mem = {};

export function resetCardShades() {
  for (const k of Object.keys(mem)) delete mem[k];
  try {
    const ss = globalThis.sessionStorage;
    if (ss) Object.keys(ss).forEach((k) => { if (k.startsWith(PFX)) ss.removeItem(k); });
  } catch (_) {}
}

/**
 * Create a Macintosh WindowShade toggle button (`[data-testid="card-shade-btn"]`).
 * @param {string} cardKey
 * @param {HTMLElement | null} cardEl
 * @param {HTMLElement | null} bodyEl
 * @param {boolean} [zh]
 */
export function createCardShadeControl(cardKey, cardEl, bodyEl, zh = false) {
  const k = String(cardKey || '');
  let sh = Boolean(mem[k]);
  try { sh = (globalThis.sessionStorage?.getItem?.(PFX + k) ?? (sh ? '1' : '0')) === '1'; } catch (_) {}
  const btn = el('button', {
    type: 'button',
    className: 'mac-winbox',
    'data-testid': 'card-shade-btn',
    title: zh ? '卷起 / 展开' : 'WindowShade',
    onClick: () => {
      sh = !sh;
      if (k) { mem[k] = sh; try { globalThis.sessionStorage?.setItem?.(PFX + k, sh ? '1' : '0'); } catch (_) {} }
      if (bodyEl) bodyEl.hidden = sh;
      btn.setAttribute('aria-pressed', String(sh));
      btn.textContent = sh ? '▭' : '⊟';
    }
  });
  if (bodyEl) bodyEl.hidden = sh;
  btn.setAttribute('aria-pressed', String(sh));
  btn.textContent = sh ? '▭' : '⊟';
  return btn;
}
