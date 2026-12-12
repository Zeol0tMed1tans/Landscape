/**
 * @fileoverview Top-Level Study Valley Hub (`#valley`).
 * Renders the 4-Season Interactive Study Valley Strip alongside a calm,
 * non-punitive Valley Almanac (Clocktower, 3-stage Focus Hearth, Prosperity & Companions)
 * and a 1-tap Full Map jump into the Fairhaven God-View Notes Village.
 */
import { el } from '../../ui/dom.js';
import { createPixelIcon } from '../../ui/pixel-icons.js';
import { isZh, t } from '../../core/i18n.js';
import { getStore } from '../../core/env.js';
import { computeValleyState, formatValleyStatus, getValleyPref, setValleyPref } from '../../core/valley-state.js';
import { getFocusState } from '../../ui/focus-dock.js';
import { destroyStudyValley, renderStudyValleyStrip } from '../../ui/study-valley.js';

/**
 * Render the #valley view.
 * @param {{ scope?: any, navigate?: (v: string, sub?: string) => void, refresh?: () => void }} [ctx]
 */
export function renderValleyView(ctx = {}) {
  const store = getStore();
  const root = el('div', { className: 'stack', 'data-testid': 'valley-view' });

  if (!getValleyPref()) {
    root.appendChild(el('div', 'card card--pad stack',
      el('div', 'row', createPixelIcon('village', 16), el('strong', { text: t('valley_title') })),
      el('p', { className: 'cmdk__meta', text: t('valley_disabled_msg') }),
      el('div', 'row',
        el('button', {
          type: 'button',
          className: 'btn btn--sm btn--primary',
          text: t('valley_enable_btn'),
          onClick: () => {
            setValleyPref(true);
            ctx.refresh?.();
          }
        })
      )
    ));
    return root;
  }

  root.appendChild(renderStudyValleyStrip());
  ctx.scope?.onCleanup?.(destroyStudyValley);

  const vs = computeValleyState(store, getFocusState());
  const statusLine = formatValleyStatus(vs, isZh());
  const ctLabel = vs.clocktower?.status === 'in_class' && vs.clocktower.currentSubject
    ? vs.clocktower.currentSubject.name
    : vs.clocktower?.status === 'class_soon' && vs.clocktower.upcomingSubject
      ? `${vs.clocktower.upcomingSubject.name} (${vs.clocktower.minsUntil}m)`
      : (isZh() ? '安宁' : 'Calm');

  const openVillageBtn = el('button', {
    type: 'button',
    className: 'btn btn--sm btn--primary',
    'data-testid': 'valley-open-village-btn',
    onClick: () => {
      try { localStorage.setItem('sp_notes_mode', 'galaxy'); } catch (_) {}
      ctx.navigate?.('notes');
    }
  }, createPixelIcon('village', 13), el('span', { text: t('valley_open_village') }));

  root.appendChild(el('div', 'card card--pad stack',
    el('div', 'row row--between row--wrap',
      el('div', 'row', createPixelIcon('sparkle', 14), el('strong', { text: t('valley_almanac') })),
      openVillageBtn
    ),
    el('div', { className: 'cmdk__meta', text: statusLine }),
    vs.integrityReverted ? el('div', {
      className: 'cmdk__meta',
      'data-testid': 'valley-integrity-notice',
      text: isZh()
        ? '检测到未验证的山谷修改并已重置加成 — 小镇繁荣度仅反映真实学习积累。'
        : 'Unverified Valley modification reset — village prosperity reflects genuine study effort.'
    }) : null,
    el('div', 'row row--wrap',
      el('span', { className: 'chip is-active', 'data-testid': 'valley-clock-chip', text: `${t('valley_clock')}: ${ctLabel}` }),
      el('span', { className: 'chip', text: `${t('valley_hearth')}: ${vs.hearthStage}/3` }),
      el('span', { className: 'chip', 'data-testid': 'valley-prosperity-chip', text: `${t('valley_prosperity')}: Tier ${vs.prosperityTier}` }),
      vs.lushTrees ? el('span', { className: 'chip is-active', 'data-testid': 'valley-lush-chip', text: t('valley_lush') }) : null,
      vs.activeCottage ? el('span', { className: 'chip', text: vs.activeCottage.name }) : null
    )
  ));

  return root;
}
