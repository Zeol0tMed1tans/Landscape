/**
 * @fileoverview Shared Smart Omnibar Widget (`src/ui/omnibar-widget.js`).
 * Reused identically by `#home` Launchpad and `?window=capture` floating Quick-Capture.
 */
import { clear, el } from './dom.js';
import { icon } from './icons.js';
import { createPixelIcon } from './pixel-icons.js';
import { isZh, t } from '../core/i18n.js';
import { getStore, getSync, getU } from '../core/env.js';
import { getStorageDriver } from '../engines/storage-driver.js';
import { getChunk } from '../core/chunks.js';
import { ensureNlpLoaded, ensureNotesDeskLoaded, withStudy } from '../core/loader.js';
import { CATEGORIES, HW_PRIORITIES, TODO_PRIORITIES, catLabel, normalizePriority } from '../core/parser.js';
import { showToast } from './toast.js';
import { openAlarmPanelLazy } from './alarm-stub.js';
import { startFocusTask } from './focus-dock.js';
import { playSuccessChime, playUiTick } from '../core/audio-stub.js';
import {
  OMNIBAR_TARGETS,
  classifyOmnibarInput,
  commitOmnibarEntry,
  commitStructuredOmnibarEntry,
  computeOmnibarGhost
} from '../core/omnibar.js';

/**
 * Render the shared Omnibar widget.
 * @param {{
 *   mode?: 'home'|'capture',
 *   store?: any,
 *   u?: any,
 *   zh?: boolean,
 *   navigate?: (v: string, sub?: string) => void,
 *   onCommitted?: (res: any) => void,
 *   onHeightChange?: (heightPx: number) => void,
 *   onEscape?: () => void
 * }} [opts]
 */
function renderTargetSelectorChips(targetRow, activeTarget, onToggleTarget) {
  clear(targetRow);
  for (const tgt of OMNIBAR_TARGETS) {
    targetRow.appendChild(el('button', {
      type: 'button',
      className: `chip${activeTarget === tgt ? ' is-active' : ''}`,
      'data-testid': `omni-target-${tgt}`,
      text: t(`omni_${tgt}`),
      onClick: () => onToggleTarget(tgt)
    }));
  }
}

function renderFallbackBadgeChips(previewRow, hasText, badges, onToggleSlot) {
  clear(previewRow);
  if (!hasText) return;
  badges.forEach((b, idx) => {
    previewRow.appendChild(el('button', {
      type: 'button',
      className: 'chip',
      'data-testid': `omni-chip-${idx}`,
      text: b,
      onClick: () => onToggleSlot(idx === 0 ? 'subject' : idx === 1 ? 'due' : 'duration')
    }));
  });
}

function runPostStep2Navigation(res, navigate) {
  if (res.target === 'homework' || res.target === 'todo') {
    startFocusTask({ id: res.id, kind: res.target, title: res.title, subjectId: res.subjectId, estMinutes: res.estMinutes, withBreath: true });
  } else if (res.target === 'alarm') {
    openAlarmPanelLazy();
  } else if (res.navigateTo) {
    navigate?.(res.navigateTo);
  }
}

function handleOmnibarTextareaKeydown(e, ctrl) {
  const imeBusy = Boolean(e.isComposing || e.keyCode === 229 || ctrl.isComposing());
  if (ctrl.handleExtended(e, imeBusy)) return;
  if (e.key === 'Tab' && ctrl.hasGhostSuffix()) {
    e.preventDefault(); ctrl.acceptGhost(); return;
  }
  if (e.key === 'ArrowRight' && ctrl.hasGhostSuffix() && ctrl.isCaretAtEnd()) {
    e.preventDefault(); ctrl.acceptGhost(); return;
  }
  if ((e.metaKey || e.ctrlKey) && String(e.key || '').toLowerCase() === 'i') {
    e.preventDefault(); ctrl.captureInstantNote(); return;
  }
  if (e.key === 'Escape') {
    e.preventDefault(); ctrl.handleEscape(); return;
  }
  if (e.key === 'Enter' && e.shiftKey && !imeBusy) {
    e.preventDefault(); ctrl.openStep2(); return;
  }
  if (e.key === 'Enter' && !imeBusy) {
    e.preventDefault(); ctrl.submit(Boolean(e.metaKey || e.ctrlKey));
  }
}

function runInstantNoteCapture(inp, ctx) {
  const { isCapture, statusEl, zh, getNlp, loadNlp, u, store, recordCommitted, onCommitted } = ctx;
  if (!isCapture) {
    const loaded = getChunk('notes');
    if (loaded?.openInstantNote) { loaded.openInstantNote(); return Promise.resolve(); }
    return ensureNotesDeskLoaded().then((ok) => { if (ok) getChunk('notes')?.openInstantNote?.(); });
  }
  const body = inp.value.trim();
  if (!body) {
    statusEl.textContent = zh ? '请先输入内容再保存便签' : 'Type a note first';
    try { inp.focus(); } catch (_) {}
    return Promise.resolve();
  }
  const proceed = async () => {
    if (!getNlp()) await Promise.race([loadNlp().catch(() => false), new Promise((r) => setTimeout(() => r(false), 250))]);
    const fn = getNlp()?.saveCaptureInstantNote;
    const res = fn ? await fn(body, { u, store, storageDriver: getStorageDriver(), recordCommitted }) : { ok: true, target: 'instant_note', title: body.slice(0, 48) };
    playSuccessChime();
    inp.value = '';
    onCommitted?.(res);
  };
  return proceed();
}

function dispatchHomeCommitFeedback(res, srcRect, zh, navigate, statusEl, onCommitted) {
  const destView = res.target === 'alarm' ? 'today' : (res.navigateTo || 'tasks');
  const alarmBtn = res.target === 'alarm' ? document.getElementById('alarm-btn') : null;
  const navMatch = Array.from(document.querySelectorAll(`#sidebar [data-view="${destView}"], #tabbar [data-view="${destView}"]`)).find((n) => (n.getBoundingClientRect?.()?.width || 0) > 0);
  const destEl = alarmBtn || navMatch || null;
  if (destEl && srcRect) getChunk('study')?.flyCapsuleToTarget?.(srcRect, destEl, res.title);
  showToast(`${t(`omni_${res.target}`)}: ${res.title}`, 'ok', res.navigateTo && navigate ? { label: zh ? '查看' : 'Open', onClick: () => navigate(res.navigateTo) } : undefined);
  statusEl.textContent = `${t(`omni_${res.target}`)} · ${res.title}`;
  onCommitted?.(res);
}

function syncOmnibarNlpSurfaces(nlp, ctx) {
  const {
    isCapture, val, cls, activeTarget, overrideTarget, disambigChoice, batchDismissed,
    store, u, zh, inp, dismissedAiTags, step2Open, step2Draft, lastCommit,
    disambigBox, batchBox, targetRow, previewRow, step2Panel, afterCommitEl,
    recordCommitted, finishCommitEffects, notifyHeight, navigate,
    onChooseDisambig, onDismissBatch, onToggleTarget, onToggleAiTag, onToggleSlot,
    onDraftMutate, onOverrideTarget, onBackStep2
  } = ctx;

  if (nlp?.renderDisambig) {
    nlp.renderDisambig(disambigBox, { el, clear, t, activeTarget, cls, disambigChoice, onChoose: onChooseDisambig });
  } else { clear(disambigBox); disambigBox.hidden = true; }

  if (nlp?.syncBatchCaptureBox) {
    nlp.syncBatchCaptureBox(batchBox, val, {
      el, clear, zh, batchDismissed, commitEntry: commitOmnibarEntry,
      overrideTarget, store, u, recordCommitted, finishCommitEffects, inp,
      onDismiss: onDismissBatch, onHeightChange: notifyHeight
    });
  } else { clear(batchBox); batchBox.hidden = true; }

  renderTargetSelectorChips(targetRow, activeTarget, onToggleTarget);

  const hasText = Boolean(val.trim());
  if (nlp?.renderPreview) {
    nlp.renderPreview(previewRow, {
      el, clear, t, createPixelIcon, cls, overrideTarget, activeTarget, dismissedAiTags, hasText,
      onToggleAiTag, onToggleSlot
    });
  } else renderFallbackBadgeChips(previewRow, hasText, cls.badges, onToggleSlot);

  if (step2Open && hasText && nlp?.renderStep2) {
    nlp.renderStep2(step2Panel, {
      el, clear, t, zh, storeRef: store, dateUtil: u, categories: CATEGORIES, hwPriorities: HW_PRIORITIES, tdPriorities: TODO_PRIORITIES,
      catLabel, normalizePriority, targets: OMNIBAR_TARGETS, cls, overrideTarget, rawInput: val, dismissedAiTags, existingDraft: step2Draft,
      onDraftMutate, onOverrideTarget, onBack: onBackStep2,
      onCommit: (draft, andGo) => {
        const srcRect = inp.getBoundingClientRect?.() || null;
        const res = commitStructuredOmnibarEntry(draft, { store, u, zh });
        if (!res?.ok) return;
        recordCommitted([{ target: res.target, id: res.id, title: res.title }], val);
        finishCommitEffects(res, srcRect, false);
        if (andGo && !isCapture) runPostStep2Navigation(res, navigate);
      }
    });
  } else { clear(step2Panel); step2Panel.hidden = true; }

  if (!isCapture && nlp?.renderAfterCommit) {
    nlp.renderAfterCommit(afterCommitEl, {
      el, clear, t, zh, createPixelIcon, lastCommit,
      onFocusTask: (res) => startFocusTask({ id: res.id, kind: res.target, title: res.title, subjectId: res.subjectId || '', estMinutes: res.estMinutes || 30, withBreath: true }),
      onOpenAlarm: () => openAlarmPanelLazy(),
      onNavigate: (v) => navigate?.(v)
    });
  }
}

export function renderOmnibarWidget(opts = {}) {
  const mode = opts.mode || 'home';
  const isCapture = mode === 'capture';
  const store = opts.store || getStore();
  const u = opts.u || getU();
  const zh = opts.zh !== undefined ? opts.zh : isZh();
  const loadNlp = opts.loadNlp || ensureNlpLoaded;

  let overrideTarget = '', disambigChoice = '', lastAmbigPhrase = '';
  const dismissedAiTags = new Set();
  const suppressedSlots = new Set();
  let step2Open = false, step2Draft = null, lastCommit = null;
  let composing = false, isSubmitting = false, stayOpenPinned = false, popoverFocused = false, batchDismissed = false;
  let lastSentHeight = 0, lastPinned = false, fallbackLastRaw = '', undoMgr = null;

  const getNlp = () => getChunk('nlp') || globalThis.__LANDSCAPE_NLP__;
  const getUndoMgr = () => {
    if (!undoMgr && getNlp()?.createCaptureUndoManager) undoMgr = getNlp().createCaptureUndoManager(10);
    return undoMgr;
  };
  const recordCommitted = (entries, raw) => { if (raw) fallbackLastRaw = raw; getUndoMgr()?.recordBatch(entries, raw); };

  const ghostTyped = el('span', { className: 'omni-ghost__typed' });
  const ghostSuffix = el('span', { className: 'omni-ghost__suffix' });
  const ghostEl = el('div', { className: 'omni-ghost', 'data-testid': 'omnibar-ghost', 'aria-hidden': 'true' }, ghostTyped, ghostSuffix);
  const inp = el('textarea', {
    rows: 1, className: 'input omni-input', 'data-testid': isCapture ? 'quickcap-win-input' : 'omnibar-input',
    placeholder: '', 'aria-label': t('home_ph'), autocomplete: 'off',
    style: { resize: 'none', overflow: 'hidden', minHeight: '38px', maxHeight: '140px', boxSizing: 'border-box' }
  });
  const nextStepBtn = el('button', { type: 'button', className: 'btn btn--sm btn--soft', 'data-testid': 'omnibar-next-step-btn', text: t('omni_next_step'), disabled: true });
  const submitBtn = el('button', { type: 'button', className: 'btn btn--sm btn--primary', 'data-testid': 'omnibar-submit', 'aria-label': t('add'), title: t('add') }, icon('plus', 15), el('span', { text: t('add') }));

  const captureInstantNote = () => runInstantNoteCapture(inp, {
    isCapture, statusEl, zh, getNlp, loadNlp, u, store, recordCommitted, onCommitted: opts.onCommitted
  });

  const instantBtn = el('button', {
    type: 'button', className: 'btn btn--soft omni-instant-btn', 'data-testid': 'omni-instant-note-btn',
    'aria-label': t('instant_btn_tip'), 'data-tip': t('instant_btn_tip'),
    style: { minWidth: '38px', minHeight: '38px', padding: '5px 8px', borderColor: 'var(--accent)', flex: '0 0 auto' },
    onClick: () => { playUiTick(); captureInstantNote(); }
  }, createPixelIcon('instantNote', 24));

  const sideSelect = el('select', { className: 'select omni-side-select', 'data-testid': 'omni-side-selector', 'aria-label': zh ? '模式' : 'Mode' },
    el('option', { value: '', text: zh ? '自动' : 'Auto' }),
    ...OMNIBAR_TARGETS.map((tgt) => el('option', { value: tgt, text: t(`omni_${tgt}`) }))
  );
  const disambigBox = el('div', { className: 'row row--between row--wrap omni-step2', 'data-testid': 'omni-disambig' });
  disambigBox.hidden = true;
  const batchBox = el('div', { className: 'row row--between row--wrap omni-step2' });
  batchBox.hidden = true;
  const targetRow = el('div', { className: 'chips', 'data-testid': 'omni-bottom-selector', style: { flexWrap: 'wrap', maxWidth: '100%', minWidth: 0 } });
  const previewRow = el('div', { className: 'chips', 'data-testid': 'omnibar-preview' });
  const isMacPlat = /Mac/i.test(String(globalThis.navigator?.platform || globalThis.navigator?.userAgent || ''));
  const statusEl = el('div', {
    className: 'cmdk__meta',
    text: isCapture
      ? (zh ? `Enter 保存 · Shift+Enter 详情 · ${isMacPlat ? '⌘I' : 'Ctrl+I'} 便签 · Esc 隐藏` : `Enter Save · Shift+Enter Details · ${isMacPlat ? '⌘I' : 'Ctrl+I'} Instant Note · Esc Hide`)
      : t('omni_step_hint')
  });
  const step2Panel = el('div', { className: 'stack omni-step2', 'data-testid': 'omni-step2-panel' });
  step2Panel.hidden = true;
  const afterCommitEl = el('div', { className: 'row row--between row--wrap omni-step2', 'data-testid': 'omni-after-commit' });
  afterCommitEl.hidden = true;

  let lastGhost = { full: '', suffix: '' };
  let syncBar = () => {};
  const tagShelfSlot = el('div');
  let tagShelfBuilt = null;
  let lastTagVal = '';
  const mountTagShelfFrom = (s) => {
    if (!s?.mountModularTagShelf) return false;
    clear(tagShelfSlot);
    tagShelfBuilt = s.mountModularTagShelf({ store, zh, input: inp, onChange: () => syncBar(), testId: isCapture ? 'capture-omni-tokens' : 'home-omni-tokens' });
    if (tagShelfBuilt?.el) tagShelfSlot.appendChild(tagShelfBuilt.el);
    tagShelfBuilt?.syncActive?.(lastTagVal);
    return true;
  };
  if (!isCapture && !mountTagShelfFrom(getChunk('study'))) withStudy(mountTagShelfFrom);
  const tagShelf = { el: tagShelfSlot, syncActive(v) { lastTagVal = v; tagShelfBuilt?.syncActive?.(v); } };

  let layoutObs = null;
  const syncPin = () => {
    if (!isCapture || !opts.onPinChange) return;
    const pinned = Boolean(step2Open || stayOpenPinned || popoverFocused || !batchBox.hidden || !disambigBox.hidden);
    if (pinned !== lastPinned) { lastPinned = pinned; opts.onPinChange(pinned); }
  };
  const notifyHeight = () => {
    if (!isCapture || !opts.onHeightChange) return;
    syncPin();
    if (layoutObs) { layoutObs.schedule(); return; }
    const nextH = (step2Open || !disambigBox.hidden || !batchBox.hidden) ? 430 : 250;
    if (nextH !== lastSentHeight) { lastSentHeight = nextH; opts.onHeightChange(nextH); }
  };

  const finishCommitEffects = (res, srcRect, stayOpen = false) => {
    getSync()?.now?.();
    lastCommit = res; inp.value = ''; overrideTarget = ''; disambigChoice = ''; lastAmbigPhrase = '';
    dismissedAiTags.clear(); suppressedSlots.clear();
    step2Open = false; step2Draft = null; batchDismissed = false; step2Panel.hidden = true; batchBox.hidden = true;
    syncBar(); playSuccessChime();
    if (isCapture) {
      Promise.resolve(store?.flushDriverNow?.()).then(() => { if (!stayOpen) stayOpenPinned = false; syncPin(); opts.onCommitted?.({ ...res, stayOpen }); });
      return;
    }
    dispatchHomeCommitFeedback(res, srcRect, zh, opts.navigate, statusEl, opts.onCommitted);
  };

  const toggleSetEntry = (set, key) => { if (set.has(key)) set.delete(key); else set.add(key); };

  syncBar = () => {
    const val = inp.value;
    if (!val.trim()) {
      disambigChoice = ''; lastAmbigPhrase = ''; dismissedAiTags.clear(); suppressedSlots.clear();
      step2Open = false; step2Draft = null; step2Panel.hidden = true;
    }
    if (!val.includes('\n')) batchDismissed = false;
    if (inp.style) { inp.style.height = 'auto'; if (inp.scrollHeight) inp.style.height = `${Math.min(140, Math.max(38, inp.scrollHeight))}px`; }

    const cls = classifyOmnibarInput(val, { store, u, zh, disambigChoice, suppressedSlots });
    if (cls.ambiguity) { if (cls.ambiguity.rawPhrase !== lastAmbigPhrase) lastAmbigPhrase = cls.ambiguity.rawPhrase; }
    else if (disambigChoice && !val.includes(lastAmbigPhrase)) { disambigChoice = ''; lastAmbigPhrase = ''; }

    const activeTarget = overrideTarget || cls.target;
    lastGhost = computeOmnibarGhost(val, { store, overrideTarget });
    sideSelect.value = overrideTarget;
    ghostEl.hidden = val.includes('\n');
    ghostTyped.textContent = val;
    ghostSuffix.textContent = val.includes('\n') ? '' : (lastGhost.suffix || (val ? '' : lastGhost.full));
    nextStepBtn.disabled = !val.trim();
    tagShelf.syncActive(val);

    const nlp = getNlp();
    if (isCapture && !layoutObs && nlp?.attachCaptureLayoutObserver && card) {
      layoutObs = nlp.attachCaptureLayoutObserver({
        card, onHeightChange: opts.onHeightChange,
        onPopoverPin: (p) => { popoverFocused = p; syncPin(); },
        getExpandedHeight: () => (step2Open || !disambigBox.hidden || !batchBox.hidden) ? 430 : 250
      });
    }
    syncOmnibarNlpSurfaces(nlp, {
      isCapture, val, cls, activeTarget, overrideTarget, disambigChoice, batchDismissed,
      store, u, zh, inp, dismissedAiTags, step2Open, step2Draft, lastCommit,
      disambigBox, batchBox, targetRow, previewRow, step2Panel, afterCommitEl,
      recordCommitted, finishCommitEffects, notifyHeight, navigate: opts.navigate,
      onChooseDisambig: (c) => { disambigChoice = c; playUiTick(); syncBar(); },
      onDismissBatch: () => { batchDismissed = true; },
      onToggleTarget: (tgt) => { overrideTarget = overrideTarget === tgt ? '' : tgt; if (step2Draft) step2Draft.target = overrideTarget || cls.target; syncBar(); inp.focus(); },
      onToggleAiTag: (v) => { toggleSetEntry(dismissedAiTags, v); syncBar(); },
      onToggleSlot: (slot) => { toggleSetEntry(suppressedSlots, slot); playUiTick(); syncBar(); },
      onDraftMutate: (d) => { step2Draft = d; },
      onOverrideTarget: (tgt) => { overrideTarget = tgt; sideSelect.value = tgt; },
      onBackStep2: () => { step2Open = false; step2Draft = null; step2Panel.hidden = true; notifyHeight(); inp.focus(); }
    });
    notifyHeight();
  };

  const kickNlp = () => (getNlp() ? Promise.resolve(true) : loadNlp().then((ok) => { if (ok && inp.isConnected !== false) syncBar(); return ok; }));
  const commitCurrentInput = (rawText, stayOpen) => {
    const srcRect = inp.getBoundingClientRect?.() || null;
    const res = commitOmnibarEntry(rawText, overrideTarget, { store, u, zh, disambigChoice, suppressedSlots, dismissedTags: Array.from(dismissedAiTags) });
    if (!res?.ok) return;
    recordCommitted([{ target: res.target, id: res.id, title: res.title }], rawText);
    finishCommitEffects(res, srcRect, stayOpen);
  };
  const handleSubmit = (stayOpen = false) => {
    const rawText = inp.value;
    if (isSubmitting || !rawText.trim()) return;
    isSubmitting = true;
    if (getNlp()) { try { commitCurrentInput(rawText, stayOpen); } finally { isSubmitting = false; } return; }
    Promise.race([loadNlp().catch(() => false), new Promise((r) => setTimeout(() => r(false), 250))])
      .then(() => commitCurrentInput(rawText, stayOpen))
      .finally(() => { isSubmitting = false; });
  };

  sideSelect.addEventListener('change', () => { overrideTarget = sideSelect.value; if (step2Draft) step2Draft.target = overrideTarget || step2Draft.target; syncBar(); inp.focus(); });
  nextStepBtn.addEventListener('click', () => { if (!inp.value.trim()) return; step2Open = true; playUiTick(); if (!getNlp()) kickNlp(); else syncBar(); });
  inp.addEventListener('compositionstart', () => { composing = true; });
  inp.addEventListener('compositionend', () => { setTimeout(() => { composing = false; }, 0); });
  inp.addEventListener('focus', () => kickNlp());
  inp.addEventListener('input', () => { if (!getNlp()) kickNlp(); syncBar(); });
  inp.addEventListener('keydown', (e) => handleOmnibarTextareaKeydown(e, {
    isComposing: () => composing,
    handleExtended: (ev, imeBusy) => Boolean(getNlp()?.handleExtendedOmnibarKey?.(ev, {
      inp, targets: OMNIBAR_TARGETS, undoMgr: getUndoMgr(), fallbackLastRaw, store,
      storageDriver: getStorageDriver(), syncNow: () => getSync()?.now?.(), zh, showToast,
      statusEl, onSelectTarget: (tgt) => { overrideTarget = tgt; }, syncBar, imeBusy
    })),
    hasGhostSuffix: () => Boolean(lastGhost.suffix),
    isCaretAtEnd: () => inp.selectionStart === inp.value.length,
    acceptGhost: () => { inp.value = lastGhost.full; syncBar(); },
    captureInstantNote,
    handleEscape: () => {
      if (step2Open) { step2Open = false; step2Draft = null; syncBar(); return; }
      if (inp.value) { inp.value = ''; syncBar(); return; }
      stayOpenPinned = false; syncPin(); opts.onEscape?.();
    },
    openStep2: () => { if (!inp.value.trim()) return; step2Open = true; if (!getNlp()) kickNlp(); else syncBar(); },
    submit: (stay) => { if (stay) stayOpenPinned = true; handleSubmit(stay); }
  }));
  submitBtn.addEventListener('click', () => handleSubmit(false));

  const card = el('div', { className: 'card card--pad stack home-omni', style: { width: '100%', maxWidth: '100%', minWidth: 0, overflow: 'hidden', boxSizing: 'border-box' } },
    el('div', 'row row--wrap home-omni__row', sideSelect, el('div', { className: 'omni-stack', style: { minWidth: '120px' } }, ghostEl, inp), nextStepBtn, submitBtn, instantBtn),
    disambigBox, batchBox, previewRow, step2Panel,
    el('div', 'row row--between row--wrap', el('details', { className: 'disclosure omni-more', 'data-testid': 'omni-more' }, el('summary', { className: 'disclosure__sum', text: zh ? '标签与类型' : 'Tags & type' }), el('div', 'disclosure__body', isCapture ? null : tagShelf.el, targetRow)), statusEl),
    isCapture ? null : afterCommitEl
  );
  syncBar();
  setTimeout(() => kickNlp(), 0);
  return {
    el: card, input: inp, refresh() { syncBar(); },
    focusPreserveDraft() { syncBar(); setTimeout(() => { try { inp.focus(); } catch (_) {} }, 10); },
    focusAndReset() { step2Open = false; step2Draft = null; overrideTarget = ''; disambigChoice = ''; suppressedSlots.clear(); syncBar(); setTimeout(() => { try { inp.focus(); } catch (_) {} }, 10); }
  };
}
