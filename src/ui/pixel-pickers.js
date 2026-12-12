/**
 * @fileoverview Lazy 16-Bit Pixel Calendar & Time Picker Popovers (`pixel-pickers.js`).
 * Bundled inside `dist/study.js` so `dist/core.js` stays ultra-lean.
 */
import { clear, el } from './dom.js';
import { isZh, t } from '../core/i18n.js';
import { getU } from '../core/env.js';
import { playUiTick } from '../core/audio.js';

let popEl = null;
let boundInp = null;
let listenersBound = false;

const EN_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const EN_WD = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];
const ZH_WD = ['一', '二', '三', '四', '五', '六', '日'];

const pad2 = (n) => (n < 10 ? `0${n}` : String(n));

function containsNode(root, target) {
  if (!root || !target) return false;
  if (root === target) return true;
  if (typeof root.contains === 'function') return root.contains(target);
  let cur = target;
  while (cur) {
    if (cur === root) return true;
    cur = cur.parentNode;
  }
  return false;
}

function ensurePopEl() {
  if (popEl && popEl.parentNode) return popEl;
  popEl = document.getElementById('px-picker-pop') || el('div', {
    id: 'px-picker-pop',
    className: 'px-picker',
    role: 'dialog',
    hidden: true
  });
  if (!popEl.parentNode) document.body?.appendChild?.(popEl);
  if (!listenersBound && typeof document !== 'undefined') {
    listenersBound = true;
    document.addEventListener('mousedown', (e) => {
      if (popEl && !popEl.hidden && !containsNode(popEl, e.target) && e.target !== boundInp) {
        closePixelPickers(false);
      }
    }, true);
    globalThis.addEventListener?.('keydown', (e) => {
      if (popEl && !popEl.hidden && e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation?.();
        e.stopImmediatePropagation?.();
        closePixelPickers(true);
      }
    }, true);
  }
  return popEl;
}

function positionPicker(pop, inp) {
  const rect = inp?.getBoundingClientRect?.() || { left: 24, top: 80, bottom: 118, width: 160 };
  const vw = globalThis.innerWidth || 1024;
  const vh = globalThis.innerHeight || 768;
  const pr = pop.getBoundingClientRect?.() || { width: 244, height: 256 };
  const pw = Math.round(pr.width || 244);
  const ph = Math.round(pr.height || 256);
  let top = Math.round((rect.bottom || 0) + 4);
  if (top + ph > vh - 8 && (rect.top || 0) - ph - 4 >= 8) {
    top = Math.round((rect.top || 0) - ph - 4);
  } else {
    top = Math.max(8, Math.min(vh - ph - 8, top));
  }
  const left = Math.max(8, Math.min(vw - pw - 8, Math.round(rect.left || 8)));
  pop.style.left = `${left}px`;
  pop.style.top = `${top}px`;
}

function emitValue(inp, val) {
  if (!inp) return;
  inp.value = val;
  if (typeof Event === 'function') {
    inp.dispatchEvent?.(new Event('input', { bubbles: true }));
    inp.dispatchEvent?.(new Event('change', { bubbles: true }));
  } else {
    inp.dispatchEvent?.({ type: 'input', bubbles: true });
    inp.dispatchEvent?.({ type: 'change', bubbles: true });
  }
  playUiTick();
}

export function isPixelPickerOpen() {
  return Boolean(popEl && !popEl.hidden);
}

export function closePixelPickers(restoreFocus = false) {
  if (!popEl || popEl.hidden) return;
  const prev = boundInp;
  popEl.hidden = true;
  clear(popEl);
  boundInp = null;
  if (restoreFocus && prev && prev.isConnected !== false) {
    try { prev.focus({ preventScroll: true }); } catch (_) {}
  }
}

export function openPixelDatePicker(inp) {
  if (!inp) return;
  const u = getU();
  const todayKey = u?.today?.() || new Date().toISOString().slice(0, 10);
  const valMatch = String(inp.value || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const baseKey = valMatch ? inp.value : todayKey;
  let viewYear = Number(baseKey.slice(0, 4));
  let viewMonth = Number(baseKey.slice(5, 7)) - 1;
  const zh = isZh();

  const pop = ensurePopEl();
  pop.setAttribute('data-testid', 'px-date-picker');
  boundInp = inp;

  const draw = () => {
    clear(pop);
    const titleTxt = zh ? `${viewYear}年 ${viewMonth + 1}月` : `${EN_MONTHS[viewMonth]} ${viewYear}`;
    const hdr = el('div', 'px-cal__head',
      el('button', {
        type: 'button',
        className: 'btn btn--xs',
        text: '<',
        'aria-label': zh ? '上个月' : 'Previous month',
        onClick: () => { viewMonth--; if (viewMonth < 0) { viewMonth = 11; viewYear--; } draw(); }
      }),
      el('span', { className: 'px-cal__title', text: titleTxt }),
      el('button', {
        type: 'button',
        className: 'btn btn--xs',
        text: '>',
        'aria-label': zh ? '下个月' : 'Next month',
        onClick: () => { viewMonth++; if (viewMonth > 11) { viewMonth = 0; viewYear++; } draw(); }
      })
    );

    const grid = el('div', 'px-cal__grid');
    for (const wd of (zh ? ZH_WD : EN_WD)) {
      grid.appendChild(el('span', { className: 'px-cal__wd', text: wd }));
    }

    const first = new Date(viewYear, viewMonth, 1);
    const lead = (first.getDay() + 6) % 7;
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    for (let i = 0; i < lead; i++) grid.appendChild(el('span', 'px-cal__pad'));

    for (let d = 1; d <= daysInMonth; d++) {
      const key = `${viewYear}-${pad2(viewMonth + 1)}-${pad2(d)}`;
      const isToday = key === todayKey;
      const isSel = key === String(inp.value || '');
      grid.appendChild(el('button', {
        type: 'button',
        className: `px-cal__day${isToday ? ' is-today' : ''}${isSel ? ' is-sel' : ''}`,
        'data-date': key,
        text: String(d),
        onClick: () => {
          emitValue(inp, key);
          closePixelPickers(true);
        }
      }));
    }

    const foot = el('div', 'px-cal__foot',
      el('button', {
        type: 'button',
        className: 'btn btn--xs',
        text: t('today'),
        onClick: () => { emitValue(inp, todayKey); closePixelPickers(true); }
      }),
      el('button', {
        type: 'button',
        className: 'btn btn--xs',
        text: t('tomorrow'),
        onClick: () => {
          const tmrw = u?.addDays?.(todayKey, 1) || todayKey;
          emitValue(inp, tmrw);
          closePixelPickers(true);
        }
      }),
      el('button', {
        type: 'button',
        className: 'btn btn--xs btn--ghost',
        text: zh ? '清除' : 'Clear',
        onClick: () => { emitValue(inp, ''); closePixelPickers(true); }
      })
    );

    pop.appendChild(hdr);
    pop.appendChild(grid);
    pop.appendChild(foot);
  };

  draw();
  pop.hidden = false;
  positionPicker(pop, inp);
}

export function openPixelTimePicker(inp) {
  if (!inp) return;
  const zh = isZh();
  const m = String(inp.value || '08:00').match(/^(\d{1,2}):(\d{2})$/);
  let curH = m ? Math.min(23, Math.max(0, Number(m[1]))) : 8;
  let curM = m ? Math.min(59, Math.max(0, Number(m[2]))) : 0;

  const pop = ensurePopEl();
  pop.setAttribute('data-testid', 'px-time-picker');
  boundInp = inp;

  const applyHm = (closeAfter = false) => {
    emitValue(inp, `${pad2(curH)}:${pad2(curM)}`);
    if (closeAfter) closePixelPickers(true);
  };

  const draw = () => {
    clear(pop);
    const hdr = el('div', 'px-cal__head',
      el('span', { className: 'px-cal__title mono', text: `${pad2(curH)}:${pad2(curM)}` }),
      el('button', { type: 'button', className: 'btn btn--xs btn--primary', text: t('done'), onClick: () => closePixelPickers(true) })
    );

    const hCol = el('div', 'px-time__col');
    for (let h = 0; h < 24; h++) {
      hCol.appendChild(el('button', {
        type: 'button',
        className: `px-time__cell${h === curH ? ' is-sel' : ''}`,
        'data-hour': String(h),
        text: pad2(h),
        onClick: () => { curH = h; applyHm(false); draw(); }
      }));
    }

    const mCol = el('div', 'px-time__col');
    for (let min = 0; min < 60; min += 5) {
      mCol.appendChild(el('button', {
        type: 'button',
        className: `px-time__cell${min === curM ? ' is-sel' : ''}`,
        'data-min': String(min),
        text: pad2(min),
        onClick: () => { curM = min; applyHm(false); draw(); }
      }));
    }

    const fineRow = el('div', 'px-cal__foot',
      el('button', { type: 'button', className: 'btn btn--xs', text: '-1m', onClick: () => { curM = (curM + 59) % 60; applyHm(false); draw(); } }),
      el('button', { type: 'button', className: 'btn btn--xs', text: '+1m', onClick: () => { curM = (curM + 1) % 60; applyHm(false); draw(); } }),
      ...['08:00', '16:00', '20:00'].map((preset) => el('button', {
        type: 'button',
        className: 'btn btn--xs btn--soft',
        text: preset,
        onClick: () => {
          curH = Number(preset.slice(0, 2));
          curM = Number(preset.slice(3, 5));
          applyHm(true);
        }
      }))
    );

    pop.appendChild(hdr);
    pop.appendChild(el('div', 'px-time__cols',
      el('div', 'px-time__wrap', el('span', { className: 'px-cal__wd', text: zh ? '时' : 'Hr' }), hCol),
      el('div', 'px-time__wrap', el('span', { className: 'px-cal__wd', text: zh ? '分' : 'Min' }), mCol)
    ));
    pop.appendChild(fineRow);
  };

  draw();
  pop.hidden = false;
  positionPicker(pop, inp);
}
