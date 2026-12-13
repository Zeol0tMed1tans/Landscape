/**
 * @fileoverview Distraction-Free Claude / Notion Launchpad (`home-view.js`).
 * Poetic time-aware [Name] greeting + shared Offline Micro-NLU Smart Omnibar.
 */
import { el } from '../../ui/dom.js';
import { createPixelIcon } from '../../ui/pixel-icons.js';
import { isZh, t } from '../../core/i18n.js';
import { getStore, getU } from '../../core/env.js';
import { getChunk } from '../../core/chunks.js';
import { withStudy } from '../../core/loader.js';
import { openAlarmPanelLazy } from '../../ui/alarm-stub.js';
import { getPoeticGreeting } from '../../core/omnibar.js';
import { renderOmnibarWidget } from '../../ui/omnibar-widget.js';

/**
 * Render the #home Launchpad view.
 * @param {{ navigate?: (v: string, sub?: string) => void }} [ctx]
 */
export function renderHomeView(ctx = {}) {
  const store = getStore();
  const u = getU();
  const zh = isZh();
  const name = store?.settings?.()?.displayName || '';

  const root = el('div', { className: 'home-launchpad', 'data-testid': 'home-launchpad' });
  const greetingEl = el('h2', {
    className: 'home-greeting',
    'data-testid': 'home-greeting',
    text: getPoeticGreeting(name)
  });

  const belowSlot = el('div', {
    className: 'stack',
    'data-testid': 'home-desk-slot',
    style: { width: '100%' }
  });

  const refreshDesk = () => {
    const study = getChunk('study');
    const deskCtx = { navigate: ctx.navigate, onMutate: refreshDesk };
    if (study?.renderHomeDesk) {
      study.renderHomeDesk(belowSlot, deskCtx);
      return;
    }
    withStudy((s) => {
      s.renderHomeDesk?.(belowSlot, deskCtx);
    });
  };

  const omniWidget = renderOmnibarWidget({
    mode: 'home',
    store,
    u,
    zh,
    navigate: ctx.navigate,
    onCommitted: () => refreshDesk()
  });

  const navBar = el('div', 'row row--center row--wrap',
    el('button', { type: 'button', className: 'btn btn--xs btn--soft', text: t('nav_today'), onClick: () => ctx.navigate?.('today') }),
    el('button', { type: 'button', className: 'btn btn--xs btn--soft', onClick: () => ctx.navigate?.('valley') }, createPixelIcon('village', 10), el('span', { text: t('nav_valley') })),
    el('button', { type: 'button', className: 'btn btn--xs btn--soft', text: t('nav_notes'), onClick: () => ctx.navigate?.('notes') }),
    el('button', { type: 'button', className: 'btn btn--xs btn--soft', onClick: () => openAlarmPanelLazy() }, createPixelIcon('alarm', 12), el('span', { text: t('alarm_title') }))
  );

  root.appendChild(greetingEl);
  root.appendChild(omniWidget.el);
  root.appendChild(belowSlot);
  root.appendChild(navBar);

  refreshDesk();

  return root;
}
