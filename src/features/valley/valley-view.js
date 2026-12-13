/**
 * @fileoverview Top-Level Study Valley Hub (`#valley`).
 * Renders the 4-Season Interactive Study Valley Strip alongside a calm,
 * non-punitive Valley Almanac (Clocktower, 3-stage Focus Hearth, Prosperity & Companions)
 * and a 1-tap Full Map jump into the Fairhaven God-View Notes Village.
 */
import { clear, el } from '../../ui/dom.js';
import { createPixelIcon } from '../../ui/pixel-icons.js';
import { isZh, t } from '../../core/i18n.js';
import { st } from '../study/study-i18n.js';
import { getStore } from '../../core/env.js';
import { computeHollowMaterials, computeValleyState, formatValleyStatus, getValleyPref, setValleyPref } from '../../core/valley-state.js';
import { getFocusState } from '../../ui/focus-dock.js';
import { destroyStudyValley, renderStudyValleyStrip } from '../../ui/study-valley.js';
import { showToast } from '../../ui/toast.js';
import { downloadAttachment, formatFileSize, getAllBurdenAttachments, openAttachment } from '../../core/attachments.js';

const HOLLOW_ARCHETYPES = [
  { id: 'observatory', en: 'Observatory', zh: '观星台' },
  { id: 'greenhouse', en: 'Winter Greenhouse', zh: '冬日温室' },
  { id: 'scriptorium', en: 'Scriptorium', zh: '抄经阁' },
  { id: 'workshop', en: 'Clockwork Workshop', zh: '钟表作坊' },
  { id: 'cottage', en: 'Cottage', zh: '守夜木屋' }
];

let builderOpen = false;
let activeArch = 'observatory';

export function renderValleyView(ctx = {}) {
  const store = getStore();
  const root = el('div', { className: 'stack', 'data-testid': 'valley-view' });

  if (!getValleyPref()) {
    root.appendChild(el('div', 'card card--pad stack',
      el('div', 'row', createPixelIcon('village', 20), el('strong', { text: t('valley_title') })),
      el('p', { className: 'cmdk__meta', text: st('valley_disabled_msg') }),
      el('div', 'row',
        el('button', {
          type: 'button',
          className: 'btn btn--sm btn--primary',
          text: st('valley_enable_btn'),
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
  const mats = computeHollowMaterials(store);
  const statusLine = formatValleyStatus(vs, isZh());
  const ctLabel = vs.clocktower?.status === 'in_class' && vs.clocktower.currentSubject
    ? vs.clocktower.currentSubject.name
    : vs.clocktower?.status === 'class_soon' && vs.clocktower.upcomingSubject
      ? `${vs.clocktower.upcomingSubject.name} (${vs.clocktower.minsUntil}m)`
      : (isZh() ? '安宁' : 'Calm');

  const buildsSlot = el('div', 'card card--quiet card--pad stack');
  buildsSlot.hidden = !builderOpen;
  const syncBuildsToFolio = (builds) => {
    try {
      globalThis.document?.querySelector?.('#folio-stage iframe')?.contentWindow?.postMessage?.({
        type: 'landscape-hollow-builds',
        builds
      }, '*');
    } catch (_) {}
  };

  const renderBuilder = () => {
    clear(buildsSlot);
    const zh = isZh();
    const builds = { ...(store?.settings?.()?.valleyBuilds || {}) };
    buildsSlot.appendChild(el('div', 'row row--between row--wrap',
      el('strong', { text: zh ? '寂谷修筑台 · 五种冬夜建筑' : 'Hollow Preservation Builder' }),
      el('span', { className: 'cmdk__meta', text: zh ? '选择形制后点击地块安放' : 'Choose an archetype then place onto a plot' })
    ));
    buildsSlot.appendChild(el('div', 'row row--wrap', ...HOLLOW_ARCHETYPES.map((a) => el('button', {
      type: 'button',
      className: `chip${activeArch === a.id ? ' is-active' : ''}`,
      'data-arch': a.id,
      text: zh ? a.zh : a.en,
      onClick: () => { activeArch = a.id; renderBuilder(); }
    }))));
    const grid = el('div', 'row row--wrap');
    for (let i = 0; i < 6; i++) {
      const placedId = builds[String(i)] || '';
      const archObj = HOLLOW_ARCHETYPES.find((a) => a.id === placedId);
      grid.appendChild(el('button', {
        type: 'button',
        className: `btn btn--xs${archObj ? ' btn--soft' : ''}`,
        'data-testid': `hollow-plot-${i}`,
        text: archObj ? `#${i + 1} · ${zh ? archObj.zh : archObj.en}` : `#${i + 1} · +`,
        onClick: () => {
          const next = { ...(store?.settings?.()?.valleyBuilds || {}) };
          if (next[String(i)] === activeArch) delete next[String(i)];
          else next[String(i)] = activeArch;
          store?.setSettings?.({ valleyBuilds: next });
          syncBuildsToFolio(next);
          showToast(t('toast_saved'), 'ok');
          renderBuilder();
        }
      }));
    }
    buildsSlot.appendChild(grid);
  };
  renderBuilder();

  const openVillageBtn = el('button', {
    type: 'button',
    className: 'btn btn--sm btn--primary',
    'data-testid': 'valley-open-village-btn',
    onClick: () => {
      try { localStorage.setItem('sp_notes_mode', 'galaxy'); } catch (_) {}
      ctx.navigate?.('notes');
    }
  }, createPixelIcon('village', 10), el('span', { text: st('valley_open_village') }));

  const shapeBtn = el('button', {
    type: 'button',
    className: `btn btn--sm${builderOpen ? ' btn--primary' : ' btn--soft'}`,
    'data-testid': 'village-stewardship-btn',
    onClick: () => {
      builderOpen = !builderOpen;
      buildsSlot.hidden = !builderOpen;
      if (builderOpen) renderBuilder();
    }
  }, createPixelIcon('preserve', 10), el('span', { text: isZh() ? '修筑寂谷' : 'Shape The Hollow' }));

  const folioBtn = el('button', {
    type: 'button',
    className: 'btn btn--xs btn--ghost',
    text: isZh() ? '阅读宪章 →' : 'Read The Folio →',
    onClick: () => ctx.navigate?.('settings')
  });

  root.appendChild(el('div', 'card card--pad stack',
    el('div', 'row row--between row--wrap',
      el('div', 'row', createPixelIcon('sparkle', 10), el('strong', { text: st('valley_almanac') })),
      el('div', 'row row--wrap', folioBtn, shapeBtn, openVillageBtn)
    ),
    el('div', { className: 'cmdk__meta', text: statusLine }),
    vs.integrityReverted ? el('div', {
      className: 'cmdk__meta',
      'data-testid': 'valley-integrity-notice',
      text: isZh()
        ? '检测到未验证的寂谷修改并已重置加成 —— 修筑仅反映真实留存积累。'
        : 'Unverified Hollow modification reset — stewardship reflects genuine preserved effort.'
    }) : null,
    el('div', 'row row--wrap',
      el('span', { className: 'chip is-active', 'data-testid': 'valley-clock-chip', text: `${st('valley_clock')}: ${ctLabel}` }),
      el('span', { className: 'chip', text: `${st('valley_hearth')}: ${vs.hearthStage}/3` }),
      el('span', { className: 'chip', 'data-testid': 'valley-prosperity-chip', text: `${st('valley_prosperity')}: Tier ${vs.prosperityTier}` }),
      vs.lushTrees ? el('span', { className: 'chip is-active', 'data-testid': 'valley-lush-chip', text: st('valley_lush') }) : null,
      el('span', { className: 'chip', 'data-testid': 'hollow-mat-timber', text: isZh() ? `陈木 ${mats.timber}` : `Weathered Timber ${mats.timber}` }),
      el('span', { className: 'chip', 'data-testid': 'hollow-mat-stone', text: isZh() ? `苍石 ${mats.stone}` : `Pale Stone ${mats.stone}` }),
      el('span', { className: 'chip', 'data-testid': 'hollow-mat-glass', text: isZh() ? `冬琉璃 ${mats.winterglass}` : `Winterglass ${mats.winterglass}` }),
      vs.activeCottage ? el('span', { className: 'chip', text: vs.activeCottage.name }) : null
    )
  ));

  root.appendChild(buildsSlot);

  // Synced Burden Attachments grouped by Subject
  const zh = isZh();
  const allAtts = getAllBurdenAttachments(store);
  const filesCard = el('div', { className: 'card card--pad stack', 'data-testid': 'valley-subject-files' },
    el('div', 'row row--between',
      el('strong', { text: zh ? '科目任务附件库（已同步）' : 'Subject Burden Files (Synced)' }),
      el('button', {
        type: 'button',
        className: 'btn btn--xs btn--ghost',
        text: zh ? '在笔记中查看 →' : 'Open Notes →',
        onClick: () => ctx.navigate?.('notes')
      })
    )
  );
  if (!allAtts.length) {
    filesCard.appendChild(el('span', {
      className: 'cmdk__meta',
      text: zh ? '在任意作业或待办中添加附件后，将按科目同步展示于此处与笔记中。' : 'Attach files to any burden to see them synced here and in Notes by subject.'
    }));
  } else {
    const groups = new Map();
    for (const item of allAtts) {
      const k = item.subjectId || '__general__';
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push(item);
    }
    for (const [sid, list] of groups.entries()) {
      const hasSub = sid !== '__general__';
      const sName = hasSub ? (store.subjectName(sid) || sid) : t('unfiled');
      const sCol = hasSub ? store.subjectColor(sid) : '#64748b';
      const rows = list.map((item) => el('div', 'kv-row',
        el('div', { className: 'stack', style: { gap: '2px', minWidth: 0 } },
          el('strong', { className: 'truncate', text: item.att.name }),
          el('span', { className: 'cmdk__meta mono', text: `${item.taskTitle || 'Burden'} · ${formatFileSize(item.att.size)}` })
        ),
        el('div', 'row',
          el('button', {
            type: 'button',
            className: 'btn btn--xs btn--primary',
            'data-testid': 'valley-file-show',
            text: zh ? '查看文件' : 'Show File',
            onClick: () => openAttachment(item.att, store)
          }),
          el('button', {
            type: 'button',
            className: 'btn btn--xs btn--soft',
            'data-testid': 'valley-file-download',
            text: zh ? '下载' : 'Download',
            onClick: () => downloadAttachment(item.att, store)
          })
        )
      ));
      filesCard.appendChild(el('div', 'card card--quiet card--pad stack',
        el('div', 'row',
          el('span', { className: 'taskrow__dot', style: { background: sCol } }),
          el('strong', { text: sName }),
          el('span', { className: 'chip mono', text: String(list.length) })
        ),
        ...rows
      ));
    }
  }
  root.appendChild(filesCard);

  return root;
}
