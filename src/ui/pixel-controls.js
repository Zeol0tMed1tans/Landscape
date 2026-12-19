/**
 * @fileoverview Core Liquid Glass Popover Control Engine (`pixel-controls.js`).
 * Replaces OS-native tooltips (`[title]`), native `<select>` popups (crisp check-mark
 * listbox with anchor-origin spring entrance), and hooks custom Date/Time pickers with zero unsafe DOM sinks.
 */
import { clear, el } from './dom.js';
import { playUiTick } from '../core/audio-stub.js';
import { getChunk } from '../core/chunks.js';
import { ensureStudyLoaded } from '../core/loader.js';

let initialized = false;
let tipEl = null;
let tipTimer = 0;
let tipTarget = null;

let menuEl = null;
let activeSel = null;
let menuOpts = [];
let activeIdx = -1;
let lastMouseEl = null;
let lastMouseAt = 0;
let typeBuf = '';
let typeResetTimer = 0;

const stopEvt = (e) => { e.preventDefault(); e.stopPropagation?.(); e.stopImmediatePropagation?.(); };
function fireEvt(target, type) {
  if (!target?.dispatchEvent) return;
  target.dispatchEvent(typeof Event === 'function' ? new Event(type, { bubbles: true }) : { type, bubbles: true });
}

function findTipHost(start) {
  let cur = start;
  while (cur && cur.nodeType === 1) {
    if (cur.hasAttribute?.('data-tip') || cur.hasAttribute?.('title')) return cur;
    cur = cur.parentNode;
  }
  return null;
}

function readTipText(host) {
  if (!host) return '';
  const nat = host.getAttribute?.('title');
  if (nat !== null && nat !== undefined) {
    host.removeAttribute('title');
    if (String(nat).trim() && !host.hasAttribute('data-tip')) host.setAttribute('data-tip', String(nat).trim());
  }
  return String(host.getAttribute?.('data-tip') || '').trim();
}

function ensurePop(id, cls, role) {
  let node = document.getElementById(id);
  if (!node) {
    node = el('div', { id, className: cls, role, 'data-testid': id, hidden: true });
    document.body?.appendChild?.(node);
  }
  return node;
}

export function hidePixelTooltip() {
  if (tipTimer) { clearTimeout(tipTimer); tipTimer = 0; }
  tipTarget = null;
  if (tipEl) tipEl.hidden = true;
}

function placePop(pop, rect, minW = 0, gap = 6, center = false) {
  const vw = globalThis.innerWidth || 1024;
  const vh = globalThis.innerHeight || 768;
  const pr = pop.getBoundingClientRect?.() || { width: 160, height: 120 };
  const pw = Math.max(minW, Math.round(pr.width || 160));
  const ph = Math.round(pr.height || 120);
  let top = Math.round((rect?.bottom || 0) + gap);
  let pos = 'bottom';
  if (top + ph > vh - 8 && (rect?.top || 0) - ph - gap >= 8) {
    top = Math.round((rect?.top || 0) - ph - gap);
    pos = 'top';
  } else {
    top = Math.max(8, Math.min(vh - ph - 8, top));
  }
  const rawLeft = center ? (rect?.left || 0) + ((rect?.width || 0) - pw) * 0.5 : (rect?.left || 8);
  const left = Math.max(8, Math.min(vw - pw - 8, Math.round(rawLeft)));
  pop.style.left = `${left}px`;
  pop.style.top = `${top}px`;
  pop.setAttribute?.('data-pos', pos);
  // Spring entrance hook: grow out of the anchor (horizontal anchor center, edge facing the control)
  const anchorX = Math.round((rect?.left || 0) + (rect?.width || 0) * 0.5 - left);
  pop.style.transformOrigin = `${Math.max(0, Math.min(pw, anchorX))}px ${pos === 'top' ? '100%' : '0'}`;
}

function showTooltipFor(host) {
  const text = readTipText(host);
  if (!text) return hidePixelTooltip();
  tipEl = ensurePop('px-tooltip', 'px-tip', 'tooltip');
  tipTarget = host;
  tipEl.textContent = text;
  tipEl.hidden = false;
  placePop(tipEl, host.getBoundingClientRect?.(), 0, 6, true);
}

const isCustomSelect = (n) => Boolean(n && n.tagName === 'SELECT' && !n.multiple && (!n.size || Number(n.size) <= 1) && !n.disabled);
function isCustomPickerInput(n) {
  if (!n || n.tagName !== 'INPUT' || n.disabled || n.readOnly) return '';
  const tp = String(n.getAttribute?.('type') || n.type || '').toLowerCase();
  return tp === 'date' || tp === 'time' ? tp : '';
}

function listSelectItems(sel) {
  const items = [];
  const walk = (parent) => {
    for (const ch of Array.from(parent?.children || [])) {
      if (ch.tagName === 'OPTGROUP') {
        const lbl = ch.getAttribute?.('label') || ch.label || '';
        if (lbl) items.push({ kind: 'group', label: lbl });
        walk(ch);
      } else if (ch.tagName === 'OPTION') {
        const attrVal = ch.getAttribute?.('value');
        const val = ch.value ? String(ch.value) : (attrVal !== null && attrVal !== undefined ? String(attrVal) : String(ch.textContent ?? ''));
        items.push({ kind: 'opt', value: val, label: String(ch.textContent || val), disabled: Boolean(ch.disabled) });
      }
    }
  };
  walk(sel);
  return items;
}

function setActiveOption(idx) {
  if (!menuOpts.length) return;
  activeIdx = Math.max(0, Math.min(menuOpts.length - 1, idx));
  menuOpts.forEach((e, i) => e.btn.classList.toggle('is-active', i === activeIdx));
  menuOpts[activeIdx]?.btn?.scrollIntoView?.({ block: 'nearest' });
}

function closeSelectMenu(restoreFocus = false) {
  if (!menuEl || menuEl.hidden) return;
  const prev = activeSel;
  menuEl.hidden = true;
  clear(menuEl);
  menuOpts = [];
  activeIdx = -1;
  activeSel = null;
  if (restoreFocus && prev && prev.isConnected !== false) {
    try { prev.focus({ preventScroll: true }); } catch (_) {}
  }
}

function commitSelectOption(idx) {
  const entry = menuOpts[idx];
  const sel = activeSel;
  if (!entry || entry.disabled || !sel) return;
  const changed = String(sel.value) !== String(entry.value);
  sel.value = entry.value;
  closeSelectMenu(true);
  if (changed) {
    fireEvt(sel, 'input');
    fireEvt(sel, 'change');
  }
  playUiTick();
}

export function openPixelSelectMenu(sel) {
  if (!isCustomSelect(sel)) return false;
  getChunk('study')?.closePixelPickers?.();
  hidePixelTooltip();
  if (activeSel === sel && menuEl && !menuEl.hidden) {
    closeSelectMenu(false);
    return false;
  }

  menuEl = ensurePop('px-select-menu', 'px-menu', 'listbox');
  clear(menuEl);
  menuOpts = [];
  activeSel = sel;

  const curVal = String(sel.value ?? '');
  let selIndex = -1;
  for (const item of listSelectItems(sel)) {
    if (item.kind === 'group') {
      menuEl.appendChild(el('div', { className: 'px-menu__group', text: item.label }));
      continue;
    }
    const idx = menuOpts.length;
    const isSel = curVal === item.value && selIndex < 0;
    if (isSel) selIndex = idx;
    const btn = el('button', {
      type: 'button',
      role: 'option',
      className: `px-menu__opt${isSel ? ' is-selected is-active' : ''}`,
      'aria-selected': String(isSel),
      'data-value': item.value,
      disabled: item.disabled,
      onMousedown: (e) => { e.preventDefault(); },
      onClick: (e) => { e.preventDefault(); e.stopPropagation(); commitSelectOption(idx); }
    }, el('span', { className: 'px-menu__mark', 'aria-hidden': 'true', text: '\u2713' }), el('span', { className: 'px-menu__label', text: item.label }));
    menuOpts.push({ value: item.value, label: item.label, disabled: item.disabled, btn });
    menuEl.appendChild(btn);
  }

  if (!menuOpts.length) { closeSelectMenu(false); return false; }
  setActiveOption(selIndex >= 0 ? selIndex : Math.max(0, menuOpts.findIndex((o) => !o.disabled)));
  const rect = sel.getBoundingClientRect?.() || { left: 16, top: 64, bottom: 100, width: 140 };
  const minW = Math.max(152, Math.round(rect.width || 152));
  menuEl.style.minWidth = `${minW}px`;
  menuEl.hidden = false;
  placePop(menuEl, rect, minW, 6, false);
  // Restart the CSS spring entrance on re-open even if the node was never display:none'd in between
  menuEl.style.animation = 'none';
  void menuEl.offsetWidth;
  menuEl.style.animation = '';
  menuOpts[activeIdx]?.btn?.scrollIntoView?.({ block: 'nearest' });
  return true;
}

function openPickerLazy(inp, kind) {
  closeSelectMenu(false);
  hidePixelTooltip();
  const call = (st) => (kind === 'time' ? st?.openPixelTimePicker : st?.openPixelDatePicker)?.(inp);
  const st = getChunk('study');
  if (st?.openPixelDatePicker || st?.openPixelTimePicker) return call(st);
  ensureStudyLoaded().then((ok) => { if (ok && inp.isConnected !== false) call(getChunk('study')); });
}

export function isPixelPopoverOpen() {
  return Boolean((menuEl && !menuEl.hidden) || getChunk('study')?.isPixelPickerOpen?.());
}

export function closePixelPopovers() {
  hidePixelTooltip();
  closeSelectMenu(false);
  getChunk('study')?.closePixelPickers?.();
}

export function initPixelControls() {
  if (initialized || typeof document === 'undefined') return;
  initialized = true;

  document.addEventListener('pointerover', (e) => {
    const host = findTipHost(e.target);
    if (!host) return hidePixelTooltip();
    if (tipTarget === host && tipEl && !tipEl.hidden) return;
    if (tipTimer) clearTimeout(tipTimer);
    tipTimer = setTimeout(() => { tipTimer = 0; if (host.isConnected !== false) showTooltipFor(host); }, 150);
  });
  document.addEventListener('pointerout', (e) => {
    if (tipTarget && findTipHost(e.relatedTarget) !== tipTarget) hidePixelTooltip();
  });
  document.addEventListener('focusin', (e) => {
    const host = findTipHost(e.target);
    let vis = false;
    try { vis = Boolean(host?.matches?.(':focus-visible')); } catch (_) {}
    if (host && vis && readTipText(host)) showTooltipFor(host);
  });
  document.addEventListener('focusout', hidePixelTooltip);

  const handleControlActivate = (target, fromClick, e) => {
    const selOk = isCustomSelect(target);
    const pickKind = selOk ? '' : isCustomPickerInput(target);
    if (!selOk && !pickKind) return;
    e.preventDefault();
    if (fromClick) {
      const dup = lastMouseEl === target && (Date.now() - lastMouseAt) < 320;
      lastMouseEl = null;
      if (dup) return;
    } else {
      try { target.focus?.({ preventScroll: true }); } catch (_) {}
      lastMouseEl = target;
      lastMouseAt = Date.now();
    }
    if (selOk) openPixelSelectMenu(target);
    else openPickerLazy(target, pickKind);
  };

  document.addEventListener('mousedown', (e) => {
    hidePixelTooltip();
    if (e.button && e.button !== 0) return;
    if (menuEl && !menuEl.hidden && !menuEl.contains?.(e.target) && e.target !== activeSel) closeSelectMenu(false);
    handleControlActivate(e.target, false, e);
  }, true);
  document.addEventListener('click', (e) => handleControlActivate(e.target, true, e), true);

  globalThis.addEventListener?.('keydown', (e) => {
    if (menuEl && !menuEl.hidden) {
      if (e.key === 'Escape') { stopEvt(e); return closeSelectMenu(true); }
      if (e.key === 'Tab') return closeSelectMenu(false);
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Home' || e.key === 'End') {
        stopEvt(e);
        const step = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0;
        let next = e.key === 'Home' ? 0 : e.key === 'End' ? menuOpts.length - 1 : activeIdx + step;
        for (let k = 0; k < menuOpts.length; k++) {
          const i = (next + menuOpts.length) % menuOpts.length;
          if (!menuOpts[i].disabled) { setActiveOption(i); break; }
          next += step || 1;
        }
        return;
      }
      if (e.key === 'Enter' || e.key === ' ') {
        stopEvt(e);
        return commitSelectOption(activeIdx);
      }
      if (e.key?.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
        typeBuf += e.key.toLowerCase();
        if (typeResetTimer) clearTimeout(typeResetTimer);
        typeResetTimer = setTimeout(() => { typeBuf = ''; }, 550);
        const hit = menuOpts.findIndex((o) => !o.disabled && o.label.trim().toLowerCase().startsWith(typeBuf));
        if (hit >= 0) setActiveOption(hit);
        return;
      }
    }
    const ae = document.activeElement;
    if (isCustomSelect(ae) && (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      stopEvt(e);
      openPixelSelectMenu(ae);
      return;
    }
    const aePick = isCustomPickerInput(ae);
    if (aePick && (e.key === ' ' || e.key === 'ArrowDown' || e.key === 'F4')) {
      stopEvt(e);
      openPickerLazy(ae, aePick);
    }
  }, true);

  document.addEventListener('scroll', (e) => {
    hidePixelTooltip();
    if (menuEl && !menuEl.hidden && !menuEl.contains?.(e.target)) closeSelectMenu(false);
  }, true);
  globalThis.addEventListener?.('resize', closePixelPopovers);
  globalThis.addEventListener?.('blur', closePixelPopovers);
}
