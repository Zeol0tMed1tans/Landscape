/**
 * @fileoverview Vanir Sidebar & Home Widget Customizer Modal (lazy-loaded in study chunk).
 */
import { clear, el } from './dom.js';
import { openDialog } from './dialog.js';
import { icon } from './icons.js';
import { isZh } from '../core/i18n.js';
import { recordFeatureInteraction } from './contextual-tips.js';
import {
  WIDGET_MANIFESTS,
  getHomeWidgetIds,
  getManifestLabel,
  getSidebarModuleIds,
  moveSidebarModule,
  resetWidgetLayout,
  toggleHomeWidget,
  toggleSidebarModule
} from '../core/widget-registry.js';

export function openWidgetCustomizer(store, onChange, initialTab = 'sidebar') {
  recordFeatureInteraction('widget_customize');
  const zh = isZh();
  let activeTab = initialTab === 'home' ? 'home' : 'sidebar';
  const body = el('div', 'stack');

  const tabBar = el('div', { className: 'seg', role: 'tablist' });
  const listWrap = el('div', 'wmod-list');

  function notify() {
    render();
    try { onChange?.(); } catch (_) {}
  }

  function renderTabs() {
    clear(tabBar);
    [
      ['sidebar', zh ? '侧边栏' : 'Sidebar'],
      ['home', zh ? '首页小组件' : 'Home Widgets']
    ].forEach(([id, label]) => {
      tabBar.appendChild(el('button', {
        type: 'button',
        role: 'tab',
        'aria-selected': String(activeTab === id),
        'data-testid': `wmod-tab-${id}`,
        className: `seg__btn${activeTab === id ? ' is-active' : ''}`,
        text: label,
        onClick: () => { activeTab = id; render(); }
      }));
    });
  }

  function renderSidebarTab() {
    const enabledIds = getSidebarModuleIds(store);
    const ordered = [
      ...enabledIds.map((id) => WIDGET_MANIFESTS.find((m) => m.id === id)).filter(Boolean),
      ...WIDGET_MANIFESTS.filter((m) => !enabledIds.includes(m.id))
    ];
    ordered.forEach((m) => {
      const enabled = enabledIds.includes(m.id);
      const idx = enabledIds.indexOf(m.id);
      const row = el('div', 'wmod-row');
      row.appendChild(el('div', 'wmod-row__info',
        icon(m.icon, 16),
        el('span', { className: 'wmod-row__label', text: getManifestLabel(m, zh) })
      ));
      const actions = el('div', 'wmod-row__actions');
      if (enabled) {
        actions.appendChild(el('button', {
          type: 'button',
          className: 'btn btn--xs',
          'data-testid': `wmod-up-${m.id}`,
          'aria-label': zh ? '上移' : 'Move up',
          disabled: idx <= 0,
          text: '↑',
          onClick: () => { moveSidebarModule(store, m.id, -1); notify(); }
        }));
        actions.appendChild(el('button', {
          type: 'button',
          className: 'btn btn--xs',
          'data-testid': `wmod-down-${m.id}`,
          'aria-label': zh ? '下移' : 'Move down',
          disabled: idx < 0 || idx >= enabledIds.length - 1,
          text: '↓',
          onClick: () => { moveSidebarModule(store, m.id, 1); notify(); }
        }));
      }
      actions.appendChild(el('button', {
        type: 'button',
        className: `btn btn--xs${enabled ? ' btn--soft' : ''}`,
        'data-testid': `wmod-toggle-${m.id}`,
        'aria-pressed': String(enabled),
        disabled: !!m.pinned,
        onClick: () => { toggleSidebarModule(store, m.id); notify(); }
      },
      m.pinned ? null : icon(enabled ? 'check' : 'plus', 12),
      el('span', { text: m.pinned ? (zh ? '固定' : 'Pinned') : (enabled ? (zh ? '显示' : 'Shown') : (zh ? '添加' : 'Add')) })));
      row.appendChild(actions);
      listWrap.appendChild(row);
    });
  }

  function renderHomeTab() {
    const enabledIds = getHomeWidgetIds(store);
    WIDGET_MANIFESTS.filter((m) => m.homeWidget).forEach((m) => {
      const enabled = enabledIds.includes(m.id);
      const row = el('div', 'wmod-row');
      row.appendChild(el('div', 'wmod-row__info',
        icon(m.icon, 16),
        el('span', { className: 'wmod-row__label', text: getManifestLabel(m, zh) })
      ));
      row.appendChild(el('button', {
        type: 'button',
        className: `btn btn--xs${enabled ? ' btn--soft' : ''}`,
        'data-testid': `hwmod-toggle-${m.id}`,
        'aria-pressed': String(enabled),
        onClick: () => { toggleHomeWidget(store, m.id); notify(); }
      },
      icon(enabled ? 'check' : 'plus', 12),
      el('span', { text: enabled ? (zh ? '已显示' : 'Shown') : (zh ? '添加' : 'Add') })));
      listWrap.appendChild(row);
    });
  }

  function render() {
    renderTabs();
    clear(listWrap);
    if (activeTab === 'sidebar') renderSidebarTab();
    else renderHomeTab();
  }

  render();
  body.appendChild(tabBar);
  body.appendChild(listWrap);
  body.appendChild(el('div', 'row row--between',
    el('button', {
      type: 'button',
      className: 'btn btn--sm',
      'data-testid': 'wmod-reset',
      text: zh ? '恢复默认' : 'Reset Defaults',
      onClick: () => { resetWidgetLayout(store); notify(); }
    })
  ));

  return openDialog({
    title: zh ? '自定义导航与小组件' : 'Customize Sidebar & Widgets',
    body,
    actions: [{ label: zh ? '完成' : 'Done', primary: true }]
  });
}
