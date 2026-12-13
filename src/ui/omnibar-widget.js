/**
 * @fileoverview Shared Smart Omnibar Widget (`src/ui/omnibar-widget.js`).
 * Reused identically by `#home` Launchpad and `?window=capture` floating Quick-Capture.
 */
import { clear, el } from './dom.js';
import { createPixelIcon } from './pixel-icons.js';
import { isZh, t } from '../core/i18n.js';
import { getStore, getSync, getU } from '../core/env.js';
import { getStorageDriver } from '../engines/storage-driver.js';
import { getChunk } from '../core/chunks.js';
import { ensureNlpLoaded, ensureNotesDeskLoaded } from '../core/loader.js';
import { CATEGORIES, HW_PRIORITIES, TODO_PRIORITIES, catLabel, normalizePriority } from '../core/parser.js';
import { showToast } from './toast.js';
import { openAlarmPanelLazy } from './alarm-stub.js';
import { startFocusTask } from './focus-dock.js';
import { flyCapsuleToTarget, mountModularTagShelf } from './tag-drag.js';
import { playSuccessChime, playUiTick } from '../core/audio.js';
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
export function renderOmnibarWidget(opts = {}) {
  const mode = opts.mode || 'home';
  const isCapture = mode === 'capture';
  const store = opts.store || getStore();
  const u = opts.u || getU();
  const zh = opts.zh !== undefined ? opts.zh : isZh();

  let overrideTarget = '';
  let disambigChoice = '';
  let lastAmbigPhrase = '';
  const dismissedAiTags = new Set();
  let step2Open = false;
  let lastCommit = null;

  const ghostTyped = el('span', { className: 'omni-ghost__typed' });
  const ghostSuffix = el('span', { className: 'omni-ghost__suffix' });
  const ghostEl = el('div', { className: 'omni-ghost', 'data-testid': 'omnibar-ghost', 'aria-hidden': 'true' }, ghostTyped, ghostSuffix);

  const inp = el('input', {
    type: 'text',
    className: 'input omni-input',
    'data-testid': isCapture ? 'quickcap-win-input' : 'omnibar-input',
    placeholder: '',
    'aria-label': t('home_ph'),
    autocomplete: 'off'
  });

  const nextStepBtn = el('button', {
    type: 'button',
    className: 'btn btn--sm btn--soft',
    'data-testid': 'omnibar-next-step-btn',
    text: t('omni_next_step'),
    disabled: true
  });

  const submitBtn = el('button', {
    type: 'button',
    className: 'btn btn--sm btn--primary',
    'data-testid': 'omnibar-submit',
    text: t('add')
  });

  const captureInstantNote = () => {
    const body = inp.value.trim();
    if (isCapture && body) {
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
      try {
        globalThis.localStorage?.setItem?.('sp.v10.instant_notes.v1', JSON.stringify(list));
      } catch (_) {}
      Promise.resolve(getStorageDriver().upsertBatch([], [{ key: 'sp.v10.instant_notes.v1', value_json: JSON.stringify(list) }], store?.meta?.()?.rev || 0)).catch(() => {});
      playSuccessChime();
      inp.value = '';
      opts.onCommitted?.({ ok: true, target: 'instant_note', title: item.title });
      return;
    }
    const loaded = getChunk('notes');
    if (loaded?.openInstantNote) { loaded.openInstantNote(); return; }
    ensureNotesDeskLoaded().then((ok) => {
      if (ok) getChunk('notes')?.openInstantNote?.();
    });
  };

  const instantBtn = el('button', {
    type: 'button',
    className: 'btn btn--soft omni-instant-btn',
    'data-testid': 'omni-instant-note-btn',
    'aria-label': t('instant_btn_tip'),
    'data-tip': t('instant_btn_tip'),
    style: { minWidth: '38px', minHeight: '38px', padding: '5px 8px', borderColor: 'var(--accent)', flex: '0 0 auto' },
    onClick: () => {
      playUiTick();
      captureInstantNote();
    }
  }, createPixelIcon('instantNote', 24));

  const sideSelect = el('select', {
    className: 'select omni-side-select',
    'data-testid': 'omni-side-selector',
    'aria-label': zh ? '模式' : 'Mode'
  },
    el('option', { value: '', text: zh ? '自动' : 'Auto' }),
    ...OMNIBAR_TARGETS.map((tgt) => el('option', { value: tgt, text: t(`omni_${tgt}`) }))
  );

  const disambigBox = el('div', { className: 'row row--between row--wrap omni-step2', 'data-testid': 'omni-disambig' });
  disambigBox.hidden = true;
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
  const tagShelf = mountModularTagShelf({
    store,
    zh,
    input: inp,
    onChange: () => syncBar(),
    testId: isCapture ? 'capture-omni-tokens' : 'home-omni-tokens'
  });

  const finishCommitEffects = (res, srcRect) => {
    getSync()?.now?.();
    lastCommit = res;
    inp.value = '';
    overrideTarget = '';
    disambigChoice = '';
    lastAmbigPhrase = '';
    dismissedAiTags.clear();
    step2Open = false;
    step2Panel.hidden = true;
    syncBar();
    playSuccessChime();
    if (isCapture) {
      Promise.resolve(store?.flushDriverNow?.()).then(() => {
        opts.onCommitted?.(res);
      });
      return;
    }
    const destView = res.target === 'alarm' ? 'today' : (res.navigateTo || 'tasks');
    const alarmBtn = res.target === 'alarm' ? document.getElementById('alarm-btn') : null;
    const navMatch = Array.from(document.querySelectorAll(`#sidebar [data-view="${destView}"], #tabbar [data-view="${destView}"]`))
      .find((n) => (n.getBoundingClientRect?.()?.width || 0) > 0);
    const destEl = alarmBtn || navMatch || null;
    if (destEl && srcRect) flyCapsuleToTarget(srcRect, destEl, res.title);
    showToast(`${t(`omni_${res.target}`)}: ${res.title}`, 'ok', res.navigateTo && opts.navigate ? {
      label: zh ? '查看' : 'Open',
      onClick: () => opts.navigate(res.navigateTo)
    } : undefined);
    statusEl.textContent = `${t(`omni_${res.target}`)} · ${res.title}`;
    opts.onCommitted?.(res);
  };

  const notifyHeight = () => {
    if (!isCapture || !opts.onHeightChange) return;
    const expanded = step2Open || (!disambigBox.hidden);
    opts.onHeightChange(expanded ? 430 : 250);
  };

  syncBar = () => {
    const val = inp.value;
    if (!val.trim()) {
      disambigChoice = '';
      lastAmbigPhrase = '';
      dismissedAiTags.clear();
      step2Open = false;
      step2Panel.hidden = true;
    }

    const cls = classifyOmnibarInput(val, { store, u, zh, disambigChoice });
    if (cls.ambiguity) {
      if (cls.ambiguity.rawPhrase !== lastAmbigPhrase) lastAmbigPhrase = cls.ambiguity.rawPhrase;
    } else if (disambigChoice && !val.includes(lastAmbigPhrase)) {
      disambigChoice = '';
      lastAmbigPhrase = '';
    }

    const activeTarget = overrideTarget || cls.target;
    lastGhost = computeOmnibarGhost(val, { store });

    sideSelect.value = overrideTarget;
    ghostTyped.textContent = val;
    ghostSuffix.textContent = lastGhost.suffix || (val ? '' : lastGhost.full);
    nextStepBtn.disabled = !val.trim();
    tagShelf.syncActive(val);

    const nlp = getChunk('nlp') || globalThis.__LANDSCAPE_NLP__;
    if (nlp?.renderDisambig) {
      nlp.renderDisambig(disambigBox, {
        el, clear, t, activeTarget, cls, disambigChoice,
        onChoose: (choice) => { disambigChoice = choice; playUiTick(); syncBar(); }
      });
    } else {
      clear(disambigBox);
      disambigBox.hidden = true;
    }

    clear(targetRow);
    for (const tgt of OMNIBAR_TARGETS) {
      targetRow.appendChild(el('button', {
        type: 'button',
        className: `chip${activeTarget === tgt ? ' is-active' : ''}`,
        'data-testid': `omni-target-${tgt}`,
        text: t(`omni_${tgt}`),
        onClick: () => {
          overrideTarget = overrideTarget === tgt ? '' : tgt;
          syncBar();
          inp.focus();
        }
      }));
    }

    if (nlp?.renderPreview) {
      nlp.renderPreview(previewRow, {
        el, clear, t, createPixelIcon, cls, overrideTarget, activeTarget, dismissedAiTags,
        hasText: Boolean(val.trim()),
        onToggleAiTag: (v) => { if (dismissedAiTags.has(v)) dismissedAiTags.delete(v); else dismissedAiTags.add(v); syncBar(); }
      });
    } else {
      clear(previewRow);
      if (val.trim()) for (const b of cls.badges) previewRow.appendChild(el('span', { className: 'chip', text: b }));
    }

    if (step2Open && val.trim() && nlp?.renderStep2) {
      nlp.renderStep2(step2Panel, {
        el, clear, t, zh, storeRef: store, dateUtil: u,
        categories: CATEGORIES, hwPriorities: HW_PRIORITIES, tdPriorities: TODO_PRIORITIES,
        catLabel, normalizePriority, targets: OMNIBAR_TARGETS, cls, overrideTarget,
        rawInput: val, dismissedAiTags,
        onOverrideTarget: (tgt) => { overrideTarget = tgt; sideSelect.value = tgt; },
        onBack: () => { step2Open = false; step2Panel.hidden = true; notifyHeight(); inp.focus(); },
        onCommit: (draft, andGo) => {
          const srcRect = inp.getBoundingClientRect?.() || null;
          const res = commitStructuredOmnibarEntry(draft, { store, u, zh });
          if (!res?.ok) return;
          finishCommitEffects(res, srcRect);
          if (!andGo || isCapture) return;
          if (res.target === 'homework' || res.target === 'todo') {
            startFocusTask({ id: res.id, kind: res.target, title: res.title, subjectId: res.subjectId, estMinutes: res.estMinutes, withBreath: true });
          } else if (res.target === 'alarm') openAlarmPanelLazy();
          else if (res.navigateTo) opts.navigate?.(res.navigateTo);
        }
      });
    } else {
      clear(step2Panel);
      step2Panel.hidden = true;
    }

    if (!isCapture && nlp?.renderAfterCommit) {
      nlp.renderAfterCommit(afterCommitEl, {
        el, clear, t, zh, createPixelIcon, lastCommit,
        onFocusTask: (res) => startFocusTask({ id: res.id, kind: res.target, title: res.title, subjectId: res.subjectId || '', estMinutes: res.estMinutes || 30, withBreath: true }),
        onOpenAlarm: () => openAlarmPanelLazy(),
        onNavigate: (v) => opts.navigate?.(v)
      });
    }
    notifyHeight();
  };

  const kickNlp = () => {
    if (getChunk('nlp') || globalThis.__LANDSCAPE_NLP__) return Promise.resolve(true);
    return ensureNlpLoaded().then((ok) => {
      if (ok && inp.isConnected !== false) syncBar();
      return ok;
    });
  };

  sideSelect.addEventListener('change', () => {
    overrideTarget = sideSelect.value;
    syncBar();
    inp.focus();
  });

  nextStepBtn.addEventListener('click', () => {
    if (!inp.value.trim()) return;
    step2Open = true;
    playUiTick();
    if (!getChunk('nlp') && !globalThis.__LANDSCAPE_NLP__) { kickNlp(); return; }
    syncBar();
  });

  const handleSubmit = () => {
    if (!inp.value.trim()) return;
    const srcRect = inp.getBoundingClientRect?.() || null;
    const res = commitOmnibarEntry(inp.value, overrideTarget, {
      store, u, zh, disambigChoice, dismissedTags: Array.from(dismissedAiTags)
    });
    if (!res?.ok) return;
    finishCommitEffects(res, srcRect);
  };

  inp.addEventListener('focus', () => kickNlp());
  inp.addEventListener('input', () => {
    if (!getChunk('nlp') && !globalThis.__LANDSCAPE_NLP__) kickNlp();
    syncBar();
  });
  inp.addEventListener('keydown', (e) => {
    if (e.key === 'Tab' && lastGhost.suffix) {
      e.preventDefault();
      inp.value = lastGhost.full;
      syncBar();
    } else if (e.key === 'ArrowRight' && lastGhost.suffix && inp.selectionStart === inp.value.length) {
      e.preventDefault();
      inp.value = lastGhost.full;
      syncBar();
    } else if ((e.metaKey || e.ctrlKey) && String(e.key || '').toLowerCase() === 'i') {
      e.preventDefault();
      captureInstantNote();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      if (step2Open) { step2Open = false; syncBar(); return; }
      if (inp.value) { inp.value = ''; syncBar(); return; }
      opts.onEscape?.();
    } else if (e.key === 'Enter' && e.shiftKey) {
      e.preventDefault();
      if (inp.value.trim()) {
        step2Open = true;
        if (!getChunk('nlp') && !globalThis.__LANDSCAPE_NLP__) kickNlp();
        else syncBar();
      }
    } else if (e.key === 'Enter' && !e.isComposing) {
      e.preventDefault();
      handleSubmit();
    }
  });
  submitBtn.addEventListener('click', handleSubmit);

  const card = el('div', { className: 'card card--pad stack home-omni', style: { width: '100%', maxWidth: '100%', minWidth: 0, overflow: 'hidden' } },
    el('div', 'row row--wrap home-omni__row', sideSelect, el('div', { className: 'omni-stack', style: { minWidth: '120px' } }, ghostEl, inp), nextStepBtn, submitBtn, instantBtn),
    disambigBox,
    isCapture ? null : tagShelf.el,
    previewRow,
    step2Panel,
    el('div', 'row row--between row--wrap', targetRow, statusEl),
    isCapture ? null : afterCommitEl
  );

  syncBar();
  setTimeout(() => kickNlp(), 0);

  return {
    el: card,
    input: inp,
    focusAndReset() {
      step2Open = false;
      overrideTarget = '';
      disambigChoice = '';
      syncBar();
      setTimeout(() => { try { inp.focus(); } catch (_) {} }, 10);
    }
  };
}
