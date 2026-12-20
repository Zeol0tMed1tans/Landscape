/**
 * @fileoverview Contextual Tips System for Feature Discoverability (`src/ui/contextual-tips.js`).
 * Surfaces calm, non-intrusive Liquid Glass tips on specific pages only when the user
 * has not yet interacted with the corresponding power feature.
 * Bundled lazily inside `dist/study.js` (0 B in `dist/core.js`).
 */
import { clear, el } from './dom.js';
import { isZh } from '../core/i18n.js';
import { getStore } from '../core/env.js';

const LS_INTERACTIONS = 'vanir.feature_interactions.v1';
const LS_DISMISSED = 'vanir.tips_dismissed.v1';
const LS_ENABLED = 'vanir.tips_enabled.v1';

function readJsonMap(key) {
  try {
    const raw = globalThis.localStorage?.getItem?.(key);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeJsonMap(key, obj) {
  try {
    globalThis.localStorage?.setItem?.(key, JSON.stringify(obj || {}));
  } catch (_) {}
}

export function getContextualTipsPref() {
  const fromStore = getStore()?.settings?.()?.contextualTips;
  if (typeof fromStore === 'boolean') return fromStore;
  try {
    const v = globalThis.localStorage?.getItem?.(LS_ENABLED);
    if (v === '0') return false;
  } catch (_) {}
  return true;
}

export function setContextualTipsPref(enabled) {
  const on = Boolean(enabled);
  try { globalThis.localStorage?.setItem?.(LS_ENABLED, on ? '1' : '0'); } catch (_) {}
  try { getStore()?.setSettings?.({ contextualTips: on }); } catch (_) {}
  return on;
}

export function hasFeatureInteraction(featureId) {
  if (!featureId) return false;
  const map = readJsonMap(LS_INTERACTIONS);
  return Boolean(map[featureId]);
}

export function recordFeatureInteraction(featureId) {
  if (!featureId) return;
  const map = readJsonMap(LS_INTERACTIONS);
  if (map[featureId]) return;
  map[featureId] = Date.now();
  writeJsonMap(LS_INTERACTIONS, map);
}

export function dismissContextualTip(tipId) {
  if (!tipId) return;
  const map = readJsonMap(LS_DISMISSED);
  map[tipId] = Date.now();
  writeJsonMap(LS_DISMISSED, map);
}

export function isContextualTipDismissed(tipId) {
  if (!tipId) return false;
  const map = readJsonMap(LS_DISMISSED);
  return Boolean(map[tipId]);
}

export function resetContextualTipsState() {
  try {
    globalThis.localStorage?.removeItem?.(LS_INTERACTIONS);
    globalThis.localStorage?.removeItem?.(LS_DISMISSED);
    globalThis.localStorage?.setItem?.(LS_ENABLED, '1');
  } catch (_) {}
  try { getStore()?.setSettings?.({ contextualTips: true }); } catch (_) {}
}

const TIP_CATALOG = [
  {
    id: 'tip_home_widgets',
    page: 'home',
    featureId: 'widget_customize',
    en: 'Pin or reorder tools in the sidebar and Home dashboard from Customize.',
    zh: '在「自定义」中可将工具固定或排序至侧边栏与首页。',
    ctaEn: 'Customize',
    ctaZh: '自定义'
  },
  {
    id: 'tip_tasks_workflow',
    page: 'tasks',
    featureId: 'tasks_4state_or_correction',
    en: 'Track homework across four states (To Do, In Progress, Correction, Done) and switch to Correction view directly.',
    zh: '作业支持四阶段状态流转（待办、进行中、订正、已完成），可直接切换订正视图。',
    ctaEn: 'Correction view',
    ctaZh: '订正视图'
  },
  {
    id: 'tip_tasks_holidays',
    page: 'tasks',
    featureId: 'holiday_register',
    en: 'Register holiday ranges to shift task due dates automatically off non-school days.',
    zh: '配置假期区间后，落入假期的截止日期会自动顺延至工作日。',
    ctaEn: 'Holidays',
    ctaZh: '管理假期'
  },
  {
    id: 'tip_today_holidays',
    page: 'today',
    featureId: 'holiday_register',
    en: 'Add holiday date ranges to reschedule deadlines and balance post-break workload.',
    zh: '添加假期区间后，系统将自动顺延截止日期并均衡节后负荷。',
    ctaEn: 'Holidays',
    ctaZh: '登记假期'
  },
  {
    id: 'tip_notes_galaxy_fly',
    page: 'notes',
    featureId: 'galaxy_fly_or_at',
    en: 'Open 3D Galaxy to browse notes spatially (press F to fly), or type @ in any note for inline commands.',
    zh: '打开 3D 星系按空间浏览笔记（按 F 飞行），或在笔记中输入 @ 调用行内命令。',
    ctaEn: '3D Galaxy',
    ctaZh: '3D 星系'
  },
  {
    id: 'tip_timetable_colors',
    page: 'timetable',
    featureId: 'subject_color_customize',
    en: 'Edit subject accent colors from the color dot or import a timetable from PDF or screenshot.',
    zh: '点击科目圆点可修改配色，或从 PDF 与截图导入课程表。',
    ctaEn: 'Subjects',
    ctaZh: '科目配色'
  },
  {
    id: 'tip_study_pin',
    page: 'study',
    featureId: 'tool_sidebar_pin',
    en: 'Toggle Sidebar on any tool row to add it to the main navigation bar.',
    zh: '点击任意工具行的「侧边栏」按钮可将其固定到主导航栏。',
    ctaEn: 'Dismiss',
    ctaZh: '知道了'
  }
];

export function selectContextualTipForPage(pageId) {
  if (!getContextualTipsPref()) return null;
  for (const tip of TIP_CATALOG) {
    if (tip.page !== pageId) continue;
    if (hasFeatureInteraction(tip.featureId)) continue;
    if (isContextualTipDismissed(tip.id)) continue;
    return tip;
  }
  return null;
}

/**
 * Render a live contextual discoverability tip banner if an unvisited feature exists for `pageId`.
 * @param {string} pageId
 * @param {{ onAction?: (tipId: string, featureId: string) => void }} [opts]
 */
export function renderContextualTipBanner(pageId, opts = {}) {
  const slot = el('div', { 'data-testid': `contextual-tip-slot-${pageId}` });
  const draw = () => {
    clear(slot);
    const tip = selectContextualTipForPage(pageId);
    if (!tip) {
      slot.hidden = true;
      return;
    }
    slot.hidden = false;
    const zh = isZh();
    const banner = el('div', {
      className: 'ctx-tip-banner',
      'data-testid': 'contextual-tip-banner',
      'data-tip-id': tip.id
    },
    el('div', 'ctx-tip-banner__lead',
      el('span', { className: 'ctx-tip-banner__badge', text: zh ? '功能提示' : 'Tip' }),
      el('span', { className: 'ctx-tip-banner__text', text: zh ? tip.zh : tip.en })
    ),
    el('div', 'ctx-tip-banner__actions',
      opts.onAction
        ? el('button', {
            type: 'button',
            className: 'btn btn--xs btn--soft',
            'data-testid': 'contextual-tip-action',
            text: zh ? tip.ctaZh : tip.ctaEn,
            onClick: () => {
              recordFeatureInteraction(tip.featureId);
              opts.onAction?.(tip.id, tip.featureId);
              draw();
            }
          })
        : null,
      el('button', {
        type: 'button',
        className: 'btn btn--xs btn--ghost',
        'data-testid': 'contextual-tip-dismiss',
        'aria-label': zh ? '忽略提示' : 'Dismiss tip',
        text: '×',
        onClick: () => {
          dismissContextualTip(tip.id);
          draw();
        }
      })
    ));
    slot.appendChild(banner);
  };
  draw();
  return slot;
}
