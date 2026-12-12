/**
 * @fileoverview Distraction-Free Claude / Notion Launchpad (`home-view.js`).
 * Poetic time-aware [Name] greeting + Offline Smart Omnibar with live intent
 * pills, Tab ghost autocomplete, and 1-click navigation shortcuts.
 */
import { clear, el } from '../../ui/dom.js';
import { createPixelIcon } from '../../ui/pixel-icons.js';
import { isZh, t } from '../../core/i18n.js';
import { getStore, getSync, getU } from '../../core/env.js';
import { showToast } from '../../ui/toast.js';
import { openAlarmPanel } from '../../ui/alarm-ui.js';
import { flyCapsuleToTarget, mountModularTagShelf } from '../../ui/tag-drag.js';
import { playSuccessChime } from '../../core/audio.js';
import {
  OMNIBAR_TARGETS,
  classifyOmnibarInput,
  commitOmnibarEntry,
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
  const name = store?.settings?.()?.displayName || '';
  let overrideTarget = '';

  const root = el('div', { className: 'home-launchpad', 'data-testid': 'home-launchpad' });
  const greetingEl = el('h2', {
    className: 'home-greeting',
    'data-testid': 'home-greeting',
    text: getPoeticGreeting(name)
  });

  const ghostTyped = el('span', { className: 'omni-ghost__typed' });
  const ghostSuffix = el('span', { className: 'omni-ghost__suffix' });
  const ghostEl = el('div', {
    className: 'omni-ghost',
    'data-testid': 'omnibar-ghost',
    'aria-hidden': 'true'
  }, ghostTyped, ghostSuffix);

  const inp = el('input', {
    type: 'text',
    className: 'input omni-input',
    'data-testid': 'omnibar-input',
    placeholder: '',
    'aria-label': t('home_ph'),
    autocomplete: 'off'
  });

  const submitBtn = el('button', {
    type: 'button',
    className: 'btn btn--sm btn--primary',
    'data-testid': 'omnibar-submit',
    text: t('add')
  });

  const sideSelect = el('select', {
    className: 'select omni-side-select',
    'data-testid': 'omni-side-selector',
    'aria-label': isZh() ? '模式' : 'Mode'
  },
    el('option', { value: '', text: isZh() ? '自动' : 'Auto' }),
    ...OMNIBAR_TARGETS.map((tgt) => el('option', { value: tgt, text: t(`omni_${tgt}`) }))
  );
  sideSelect.addEventListener('change', () => {
    overrideTarget = sideSelect.value;
    syncBar();
    inp.focus();
  });

  const targetRow = el('div', { className: 'chips', 'data-testid': 'omni-bottom-selector' });
  const previewRow = el('div', { className: 'chips', 'data-testid': 'omnibar-preview' });
  const statusEl = el('div', { className: 'cmdk__meta', text: t('home_tab_hint') });

  let lastGhost = { full: '', suffix: '' };
  let syncBar = () => {};
  const tagShelf = mountModularTagShelf({
    store,
    zh: isZh(),
    input: inp,
    onChange: () => syncBar(),
    testId: 'home-omni-tokens'
  });

  syncBar = () => {
    const val = inp.value;
    const cls = classifyOmnibarInput(val, { store, u });
    const activeTarget = overrideTarget || cls.target;
    lastGhost = computeOmnibarGhost(val, { store });

    sideSelect.value = overrideTarget;
    ghostTyped.textContent = val;
    ghostSuffix.textContent = lastGhost.suffix || (val ? '' : lastGhost.full);
    tagShelf.syncActive(val);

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

    clear(previewRow);
    if (val.trim()) {
      for (const b of cls.badges) {
        previewRow.appendChild(el('span', { className: 'chip', text: b }));
      }
    }
  };

  const handleSubmit = () => {
    if (!inp.value.trim()) return;
    const srcRect = inp.getBoundingClientRect?.() || null;
    const res = commitOmnibarEntry(inp.value, overrideTarget, { store, u });
    if (!res?.ok) return;
    getSync()?.now?.();
    inp.value = '';
    overrideTarget = '';
    syncBar();
    const destView = res.target === 'alarm' ? 'today' : (res.navigateTo || 'tasks');
    const alarmBtn = res.target === 'alarm' ? document.getElementById('alarm-topbar-btn') : null;
    const navMatch = Array.from(document.querySelectorAll(`#sidebar [data-view="${destView}"], #tabbar [data-view="${destView}"]`))
      .find((n) => (n.getBoundingClientRect?.()?.width || 0) > 0);
    const destEl = alarmBtn || navMatch || null;
    if (destEl && srcRect) flyCapsuleToTarget(srcRect, destEl, res.title);
    playSuccessChime();
    showToast(`${t(`omni_${res.target}`)}: ${res.title}`, 'ok', res.navigateTo && ctx.navigate ? {
      label: isZh() ? '查看' : 'Open',
      onClick: () => ctx.navigate(res.navigateTo)
    } : undefined);
    statusEl.textContent = `${t(`omni_${res.target}`)} · ${res.title}`;
  };

  inp.addEventListener('input', syncBar);
  inp.addEventListener('keydown', (e) => {
    if (e.key === 'Tab' && lastGhost.suffix) {
      e.preventDefault();
      inp.value = lastGhost.full;
      syncBar();
    } else if (e.key === 'ArrowRight' && lastGhost.suffix && inp.selectionStart === inp.value.length) {
      e.preventDefault();
      inp.value = lastGhost.full;
      syncBar();
    } else if (e.key === 'Enter') {
      e.preventDefault();
      handleSubmit();
    }
  });
  submitBtn.addEventListener('click', handleSubmit);

  const omniCard = el('div', 'card card--pad stack home-omni',
    el('div', 'row home-omni__row',
      sideSelect,
      el('div', 'omni-stack', ghostEl, inp),
      submitBtn
    ),
    tagShelf.el,
    previewRow,
    el('div', 'row row--between row--wrap', targetRow, statusEl)
  );

  // Clean quick navigation strip (never traps the user)
  const navBar = el('div', 'row row--center row--wrap',
    el('button', { type: 'button', className: 'btn btn--xs btn--soft', text: t('nav_today'), onClick: () => ctx.navigate?.('today') }),
    el('button', { type: 'button', className: 'btn btn--xs btn--soft', onClick: () => ctx.navigate?.('valley') }, createPixelIcon('village', 12), el('span', { text: t('nav_valley') })),
    el('button', { type: 'button', className: 'btn btn--xs btn--soft', text: t('nav_notes'), onClick: () => ctx.navigate?.('notes') }),
    el('button', { type: 'button', className: 'btn btn--xs btn--soft', onClick: () => openAlarmPanel() }, createPixelIcon('alarm', 12), el('span', { text: t('alarm_title') }))
  );

  root.appendChild(greetingEl);
  root.appendChild(omniCard);
  root.appendChild(navBar);
  syncBar();

  return root;
}
