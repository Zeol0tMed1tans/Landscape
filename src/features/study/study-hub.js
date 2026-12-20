/**
 * @fileoverview Vanir Searchable & Pinnable Dark Liquid Glass Tools Hub (lazy-loaded in dist/study.js).
 */
import { clear, el } from '../../ui/dom.js';
import { icon } from '../../ui/icons.js';
import { isZh, t } from '../../core/i18n.js';
import { getStore } from '../../core/env.js';
import {
  getHomeWidgetIds,
  getSidebarModuleIds,
  toggleHomeWidget,
  toggleSidebarModule
} from '../../core/widget-registry.js';
import { showToast } from '../../ui/toast.js';
import { recordFeatureInteraction, renderContextualTipBanner } from '../../ui/contextual-tips.js';
import { st } from './study-i18n.js';
import { renderFocusStudio } from './focus-studio.js';
import { renderRecordsStudio } from './records-studio.js';
import { renderMathLabStudio } from './math-studio.js';
import { renderRecallStudio } from './recall-studio.js';
import { renderWritingStudio } from './writing-studio.js';
import { renderUtilitiesStudio } from './utilities-studio.js';
import { renderAtelierTopSection } from './atelier-builder.js';

const TOOL_CATALOG = [
  { studioId: 'records', sub: 'records', modId: 'tool_gpa', cat: 'grades', icon: 'chart', titleKey: 'studio_records', descKey: 'studio_records_desc', canHome: true },
  { studioId: 'focus', sub: 'focus', modId: 'tool_focus', cat: 'focus', icon: 'clock', titleKey: 'studio_focus', descKey: 'studio_focus_desc', canHome: true },
  { studioId: 'math', sub: 'math', modId: 'tool_math', cat: 'math', icon: 'calc', titleKey: 'studio_math', descKey: 'studio_math_desc', canHome: true },
  { studioId: 'recall', sub: 'recall', modId: 'tool_recall', cat: 'learn', icon: 'cards', titleKey: 'studio_recall', descKey: 'studio_recall_desc', canHome: true },
  { studioId: 'writing', sub: 'writing', modId: 'tool_writing', cat: 'learn', icon: 'pen', titleKey: 'studio_writing', descKey: 'studio_writing_desc', canHome: true },
  { studioId: 'utilities', sub: 'utilities', modId: 'tool_elements', cat: 'ref', icon: 'grid', titleKey: 'studio_utils', descKey: 'studio_utils_desc', canHome: true },
  { studioId: 'formulas', sub: 'utilities:formulas', modId: 'tool_formulas', cat: 'ref', icon: 'notes', en: 'Formula Sheet', zh: '公式速查表', descEn: 'Store and browse physics, chemistry, and custom math formulas.', descZh: '查阅与管理物理、化学及自定义数学公式。', canHome: true },
  { studioId: 'mistakes', sub: 'utilities:mistakes', modId: 'tool_mistakes', cat: 'learn', icon: 'correction', en: 'Mistake Log', zh: '错题本', descEn: 'Inspect correction entries and review recurring error notes.', descZh: '查看订正记录与高频错题分析。', canHome: true },
  { studioId: 'countdown', sub: 'utilities:countdown', modId: 'tool_countdown', cat: 'grades', icon: 'calendar', en: 'Exam Countdowns', zh: '考试倒计时', descEn: 'Track remaining days until exams and major deadlines.', descZh: '追踪考试与重要截止日期的剩余天数。', canHome: true },
  { studioId: 'printhub', sub: 'utilities:printhub', modId: 'tool_printhub', cat: 'ref', icon: 'notes', en: 'Print Hub', zh: '打印中心', descEn: 'Generate print-ready weekly schedules, timetables, and formula sheets.', descZh: '生成可打印的周计划、课程表与公式单。', canHome: false }
];

export function renderStudyFeature(ctx) {
  const parts = String(ctx.sub || '').split(':');
  const studioId = parts[0];
  const utilSub = parts[1] || '';

  if (studioId) {
    const backBar = el('div', 'row row--between',
      el('button', {
        type: 'button',
        className: 'btn btn--sm btn--ghost',
        text: st('back_to_study'),
        onClick: () => ctx.navigate('study', '')
      })
    );

    let panel;
    if (studioId === 'focus') panel = renderFocusStudio(ctx);
    else if (studioId === 'records') panel = renderRecordsStudio();
    else if (studioId === 'math') panel = renderMathLabStudio();
    else if (studioId === 'recall') panel = renderRecallStudio(ctx);
    else if (studioId === 'writing') panel = renderWritingStudio();
    else if (studioId === 'utilities') panel = renderUtilitiesStudio(utilSub);
    else return renderStudyFeature({ ...ctx, sub: '' });

    return el('div', 'stack', backBar, panel);
  }

  const store = getStore();
  const root = el('div', 'stack');
  let query = '';

  const tipBanner = renderContextualTipBanner('study');
  const topSlot = el('div');
  const gridSlot = el('div', { className: 'tool-list', 'data-testid': 'tools-catalog-grid' });

  const zh = isZh();
  const searchInp = el('input', {
    type: 'search',
    className: 'input',
    'data-testid': 'tools-catalog-search',
    placeholder: zh ? '搜索工具（如 GPA、函数图像、错题本、元素周期表）…' : 'Search tools (GPA, Grapher, Mistake Log, Periodic Table)…',
    'aria-label': t('search'),
    style: { width: '100%' }
  });

  const catGroups = [
    ['grades', zh ? '成绩与大考' : 'Grades & exams'],
    ['focus', zh ? '专注计时' : 'Focus'],
    ['math', zh ? '数学与函数' : 'Math & grapher'],
    ['learn', zh ? '记忆与错题' : 'Recall & mistakes'],
    ['ref', zh ? '理科速查' : 'Reference']
  ];

  const drawCards = () => {
    clear(gridSlot);
    const sbIds = getSidebarModuleIds(store);
    const hwIds = getHomeWidgetIds(store);
    const q = query.trim().toLowerCase();

    const matches = TOOL_CATALOG.filter((item) => {
      if (!q) return true;
      const title = item.titleKey ? st(item.titleKey) : (zh ? item.zh : item.en);
      const desc = item.descKey ? st(item.descKey) : (zh ? item.descZh : item.descEn);
      return `${title} ${desc}`.toLowerCase().includes(q);
    });

    if (!matches.length) {
      gridSlot.appendChild(el('div', 'card empty', icon('search', 20), el('span', { text: t('cmd_empty') })));
      return;
    }

    for (const [cid, groupTitle] of catGroups) {
      const groupItems = matches.filter((item) => item.cat === cid);
      if (!groupItems.length) continue;
      gridSlot.appendChild(el('div', { className: 'tool-group__title', text: groupTitle }));
      for (const item of groupItems) {
        const title = item.titleKey ? st(item.titleKey) : (zh ? item.zh : item.en);
        const desc = item.descKey ? st(item.descKey) : (zh ? item.descZh : item.descEn);
        const inSidebar = sbIds.includes(item.modId);
        const inHome = hwIds.includes(item.modId);

        const pinSbBtn = el('button', {
          type: 'button',
          className: `chip chip--toggle${inSidebar ? ' is-active' : ''}`,
          'data-testid': `tool-pin-sidebar-${item.modId}`,
          'aria-pressed': String(inSidebar),
          onClick: (e) => {
            e.stopPropagation();
            recordFeatureInteraction('tool_sidebar_pin');
            toggleSidebarModule(store, item.modId);
            ctx.refreshChrome?.();
            drawCards();
            showToast(
              !inSidebar
                ? (zh ? `已固定至侧边栏：${title}` : `Pinned to Sidebar: ${title}`)
                : (zh ? `已从侧边栏移除：${title}` : `Unpinned from Sidebar: ${title}`),
              'ok'
            );
          }
        }, icon('sidebar', 12), el('span', { text: zh ? '侧边栏' : 'Sidebar' }));

        const pinHomeBtn = item.canHome
          ? el('button', {
              type: 'button',
              className: `chip chip--toggle${inHome ? ' is-active' : ''}`,
              'data-testid': `tool-pin-home-${item.modId}`,
              'aria-pressed': String(inHome),
              onClick: (e) => {
                e.stopPropagation();
                recordFeatureInteraction('widget_customize');
                toggleHomeWidget(store, item.modId);
                drawCards();
              }
            }, icon('home', 12), el('span', { text: zh ? '首页' : 'Home' }))
          : null;

        gridSlot.appendChild(el('div', {
          className: 'tool-row',
          'data-studio': item.studioId,
          role: 'button',
          tabIndex: 0,
          onClick: () => ctx.navigate('study', item.sub),
          onKeydown: (e) => {
            if ((e.key === 'Enter' || e.key === ' ') && e.target === e.currentTarget) {
              e.preventDefault();
              ctx.navigate('study', item.sub);
            }
          }
        },
        icon(item.icon, 18),
        el('div', 'tool-row__text',
          el('strong', { text: title }),
          el('span', { className: 'tool-row__desc', text: desc })
        ),
        el('div', 'tool-row__pins', pinSbBtn, pinHomeBtn),
        el('span', { className: 'tool-row__go', 'aria-hidden': 'true', text: '\u203a' })));
      }
    }
  };

  searchInp.addEventListener('input', () => {
    query = searchInp.value;
    drawCards();
  });

  const drawTop = () => {
    clear(topSlot);
    topSlot.appendChild(renderAtelierTopSection(ctx, () => { drawTop(); drawCards(); }));
  };

  const quickDetails = el('details', { className: 'disclosure', 'data-testid': 'tools-quick-section' },
    el('summary', { className: 'disclosure__sum', text: zh ? '快捷工具与学科进度' : 'Quick tools & subject progress' }),
    el('div', 'disclosure__body', topSlot)
  );

  drawTop();
  drawCards();

  root.appendChild(searchInp);
  root.appendChild(gridSlot);
  root.appendChild(quickDetails);
  root.appendChild(tipBanner);
  return root;
}
