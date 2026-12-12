/**
 * @fileoverview Distraction-Free Claude / Notion Launchpad (`home-view.js`).
 * Poetic time-aware [Name] greeting + Offline Micro-NLU Smart Omnibar with
 * live categorized tags, logical duration-vs-later disambiguation, Tab ghost
 * autocomplete, two-step tag review/transition flow, and 1-click navigation.
 */
import { clear, el } from '../../ui/dom.js';
import { createPixelIcon } from '../../ui/pixel-icons.js';
import { isZh, t } from '../../core/i18n.js';
import { getStore, getSync, getU } from '../../core/env.js';
import { getChunk } from '../../core/chunks.js';
import { ensureNlpLoaded, ensureNotesDeskLoaded } from '../../core/loader.js';
import { CATEGORIES, HW_PRIORITIES, TODO_PRIORITIES, catLabel, normalizePriority } from '../../core/parser.js';
import { showToast } from '../../ui/toast.js';
import { openAlarmPanelLazy } from '../../ui/alarm-stub.js';
import { startFocusTask } from '../../ui/focus-dock.js';
import { flyCapsuleToTarget, mountModularTagShelf } from '../../ui/tag-drag.js';
import { playSuccessChime, playUiTick } from '../../core/audio.js';
import {
  OMNIBAR_TARGETS,
  classifyOmnibarInput,
  commitOmnibarEntry,
  commitStructuredOmnibarEntry,
  computeOmnibarGhost,
  getPoeticGreeting
} from '../../core/omnibar.js';

/**
 * Render the #home Launchpad view.
 * @param {{ navigate?: (v: string, sub?: string) => void }} [ctx]
 */
export function renderHomeView(ctx = {}) {
  const store = getStore();
  const u = getU();
  const zh = isZh();
  const name = store?.settings?.()?.displayName || '';
  let overrideTarget = '';
  let disambigChoice = '';
  let lastAmbigPhrase = '';
  const dismissedAiTags = new Set();
  let step2Open = false;
  let lastCommit = null;

  const root = el('div', { className: 'home-launchpad', 'data-testid': 'home-launchpad' });
  const greetingEl = el('h2', {
    className: 'home-greeting',
    'data-testid': 'home-greeting',
    text: getPoeticGreeting(name)
  });

  const ghostTyped = el('span', { className: 'omni-ghost__typed' });
  const ghostSuffix = el('span', { className: 'omni-ghost__suffix' });
  const ghostEl = el('div', { className: 'omni-ghost', 'data-testid': 'omnibar-ghost', 'aria-hidden': 'true' }, ghostTyped, ghostSuffix);

  const inp = el('input', {
    type: 'text',
    className: 'input omni-input',
    'data-testid': 'omnibar-input',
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

  const instantBtn = el('button', {
    type: 'button',
    className: 'btn btn--soft omni-instant-btn',
    'data-testid': 'omni-instant-note-btn',
    'aria-label': t('instant_btn_tip'),
    title: t('instant_btn_tip'),
    style: { minWidth: '38px', minHeight: '38px', padding: '5px 8px', borderColor: 'var(--accent)', flex: '0 0 auto' },
    onClick: () => {
      playUiTick();
      const loaded = getChunk('notes');
      if (loaded?.openInstantNote) {
        loaded.openInstantNote();
        return;
      }
      ensureNotesDeskLoaded().then((ok) => {
        if (ok) getChunk('notes')?.openInstantNote?.();
      });
    }
  }, createPixelIcon('instantNote', 22));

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
  const targetRow = el('div', { className: 'chips', 'data-testid': 'omni-bottom-selector' });
  const previewRow = el('div', { className: 'chips', 'data-testid': 'omnibar-preview' });
  const statusEl = el('div', { className: 'cmdk__meta', text: t('omni_step_hint') });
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
    testId: 'home-omni-tokens'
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
    const destView = res.target === 'alarm' ? 'today' : (res.navigateTo || 'tasks');
    const alarmBtn = res.target === 'alarm' ? document.getElementById('alarm-topbar-btn') : null;
    const navMatch = Array.from(document.querySelectorAll(`#sidebar [data-view="${destView}"], #tabbar [data-view="${destView}"]`))
      .find((n) => (n.getBoundingClientRect?.()?.width || 0) > 0);
    const destEl = alarmBtn || navMatch || null;
    if (destEl && srcRect) flyCapsuleToTarget(srcRect, destEl, res.title);
    playSuccessChime();
    showToast(`${t(`omni_${res.target}`)}: ${res.title}`, 'ok', res.navigateTo && ctx.navigate ? {
      label: zh ? '查看' : 'Open',
      onClick: () => ctx.navigate(res.navigateTo)
    } : undefined);
    statusEl.textContent = `${t(`omni_${res.target}`)} · ${res.title}`;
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
        onBack: () => { step2Open = false; step2Panel.hidden = true; inp.focus(); },
        onCommit: (draft, andGo) => {
          const srcRect = inp.getBoundingClientRect?.() || null;
          const res = commitStructuredOmnibarEntry(draft, { store, u, zh });
          if (!res?.ok) return;
          finishCommitEffects(res, srcRect);
          if (!andGo) return;
          if (res.target === 'homework' || res.target === 'todo') {
            startFocusTask({ id: res.id, kind: res.target, title: res.title, subjectId: res.subjectId, estMinutes: res.estMinutes, withBreath: true });
          } else if (res.target === 'alarm') openAlarmPanelLazy();
          else if (res.navigateTo) ctx.navigate?.(res.navigateTo);
        }
      });
    } else {
      clear(step2Panel);
      step2Panel.hidden = true;
    }

    if (nlp?.renderAfterCommit) {
      nlp.renderAfterCommit(afterCommitEl, {
        el, clear, t, zh, createPixelIcon, lastCommit,
        onFocusTask: (res) => startFocusTask({ id: res.id, kind: res.target, title: res.title, subjectId: res.subjectId || '', estMinutes: res.estMinutes || 30, withBreath: true }),
        onOpenAlarm: () => openAlarmPanelLazy(),
        onNavigate: (v) => ctx.navigate?.(v)
      });
    }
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
    if (!getChunk('nlp') && !globalThis.__LANDSCAPE_NLP__) {
      kickNlp();
      return;
    }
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

  const omniCard = el('div', 'card card--pad stack home-omni',
    el('div', 'row row--wrap home-omni__row', sideSelect, el('div', { className: 'omni-stack', style: { minWidth: '160px' } }, ghostEl, inp), nextStepBtn, submitBtn, instantBtn),
    disambigBox,
    tagShelf.el,
    previewRow,
    step2Panel,
    el('div', 'row row--between row--wrap', targetRow, statusEl),
    afterCommitEl
  );

  const navBar = el('div', 'row row--center row--wrap',
    el('button', { type: 'button', className: 'btn btn--xs btn--soft', text: t('nav_today'), onClick: () => ctx.navigate?.('today') }),
    el('button', { type: 'button', className: 'btn btn--xs btn--soft', onClick: () => ctx.navigate?.('valley') }, createPixelIcon('village', 12), el('span', { text: t('nav_valley') })),
    el('button', { type: 'button', className: 'btn btn--xs btn--soft', text: t('nav_notes'), onClick: () => ctx.navigate?.('notes') }),
    el('button', { type: 'button', className: 'btn btn--xs btn--soft', onClick: () => openAlarmPanelLazy() }, createPixelIcon('alarm', 12), el('span', { text: t('alarm_title') }))
  );

  root.appendChild(greetingEl);
  root.appendChild(omniCard);
  root.appendChild(navBar);
  syncBar();
  setTimeout(() => kickNlp(), 0);

  return root;
}
