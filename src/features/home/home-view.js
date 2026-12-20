/**
 * @fileoverview Lean Vanir Editorial Home Shell (hydrates live widgets & KPI rail from study.js).
 */
import { clear, el } from '../../ui/dom.js';
import { icon } from '../../ui/icons.js';
import { isZh, t } from '../../core/i18n.js';
import { getStore, getU } from '../../core/env.js';
import { getChunk } from '../../core/chunks.js';
import { withStudy } from '../../core/loader.js';
import { getPoeticGreeting } from '../../core/omnibar.js';
import { getHomeWidgets, getManifestLabel } from '../../core/widget-registry.js';
import { renderOmnibarWidget } from '../../ui/omnibar-widget.js';

export function renderHomeView(ctx = {}) {
  const store = getStore(), u = getU(), zh = isZh();
  const root = el('div', { className: 'home-launchpad', 'data-testid': 'home-launchpad' });
  const greetingEl = el('h2', {
    className: 'editorial-cover__hello home-greeting',
    'data-testid': 'home-greeting',
    text: getPoeticGreeting(store?.settings?.()?.displayName || '')
  });
  const chipsEl = el('div', { className: 'editorial-cover__chips', 'data-testid': 'home-cover-chips' },
    el('button', { type: 'button', className: 'cover-chip', 'data-testid': 'cover-chip-today', text: zh ? '今日待办' : 'Today', onClick: () => ctx.navigate?.('tasks') })
  );
  const kpiEl = el('div', { className: 'kpi-grid', 'data-testid': 'home-kpi-grid' });
  const tipSlot = el('div');
  const nextCardBody = el('div', { className: 'stack', style: { gap: '4px' } });
  const belowSlot = el('div', { className: 'stack', 'data-testid': 'home-desk-slot', style: { width: '100%' } });
  const widgetsGrid = el('div', { className: 'home-widgets-grid', 'data-testid': 'home-widgets-grid' });

  const omniWidget = renderOmnibarWidget({ mode: 'home', store, u, zh, navigate: ctx.navigate, onCommitted: () => refreshAll() });
  const railSlots = { chipsEl, kpiEl, nextCardBody, tipSlot };
  const railCtx = { navigate: ctx.navigate, onMutate: () => refreshAll(), focusOmni: () => omniWidget.el.querySelector('textarea')?.focus?.() };

  const renderFallbackWidgets = () => {
    clear(widgetsGrid);
    for (const m of getHomeWidgets(store)) {
      widgetsGrid.appendChild(el('button', {
        type: 'button',
        className: 'home-widget-card',
        'data-testid': `home-widget-${m.id}`,
        onClick: () => ctx.navigate?.(m.view, m.sub || '')
      }, el('div', 'home-widget-card__head', el('span', { className: 'home-widget-card__ico' }, icon(m.icon, 15)), el('span', { className: 'home-widget-card__title', text: getManifestLabel(m, zh) }))));
    }
  };

  const refreshAll = () => {
    const study = getChunk('study');
    const deskCtx = { navigate: ctx.navigate, onMutate: refreshAll };
    if (study?.renderLiveHomeWidgets) {
      study.renderHomeRail?.(railSlots, railCtx);
      study.renderLiveHomeWidgets(widgetsGrid, deskCtx);
      study.renderHomeDesk?.(belowSlot, deskCtx);
      return;
    }
    renderFallbackWidgets();
    withStudy((s) => {
      s.renderHomeRail?.(railSlots, railCtx);
      s.renderLiveHomeWidgets?.(widgetsGrid, deskCtx);
      s.renderHomeDesk?.(belowSlot, deskCtx);
    });
  };

  const todayLabel = u?.formatDateLong ? u.formatDateLong(u.today(), zh ? 'zh' : 'en') : '';
  const cover = el('section', { className: 'editorial-cover', 'data-testid': 'home-editorial-cover' },
    todayLabel ? el('span', { className: 'eyebrow', text: todayLabel }) : null,
    greetingEl,
    chipsEl
  );
  const widgetsHead = el('div', 'home-widgets__head',
    el('span', { className: 'home-widgets__title', text: t('home_widgets_title') }),
    el('div', 'row row--wrap',
      el('button', {
        type: 'button',
        className: 'btn btn--xs btn--ghost',
        'data-testid': 'home-progress-reset-btn',
        'aria-label': zh ? '重置进度' : 'Reset progress',
        title: zh ? '重置进度' : 'Reset',
        onClick: () => { store?.setSettings?.({ progressResetAt: u?.today?.() || '' }); refreshAll(); }
      }, icon('rotateCcw', 13)),
      el('button', {
        type: 'button',
        className: 'btn btn--xs btn--soft',
        'data-testid': 'home-customize-widgets-btn',
        onClick: () => withStudy((s) => s.openWidgetCustomizer?.(store, refreshAll, 'home'))
      }, icon('sliders', 13), el('span', { text: t('home_customize') }))
    )
  );
  const nextCard = el('div', { className: 'card', style: { padding: '14px 16px' } },
    el('div', { className: 'row row--between', style: { marginBottom: '8px' } },
      el('span', { className: 'eyebrow', text: zh ? '下节课程' : 'Up Next' }),
      el('button', { type: 'button', className: 'btn btn--xs btn--ghost', text: zh ? '课表' : 'Schedule', onClick: () => ctx.navigate?.('timetable') })
    ),
    nextCardBody
  );
  const durBtn = el('button', {
    type: 'button', className: 'btn btn--xs btn--ghost', 'data-testid': 'home-durability-pill',
    style: { alignSelf: 'flex-start' },
    text: zh ? '耐久备份：本地 + 安全副本' : 'Backups: Local + Safety Copies',
    onClick: () => ctx.navigate?.('settings', 'data')
  });

  root.appendChild(cover);
  root.appendChild(el('div', 'home-layout', el('div', 'home-main', omniWidget.el, belowSlot, widgetsHead, widgetsGrid, tipSlot), el('aside', 'home-rail', kpiEl, nextCard, durBtn)));
  refreshAll();
  return root;
}
