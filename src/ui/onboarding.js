/**
 * @fileoverview Vanir Centered 4-Step Welcome & Setup Guide (`src/ui/onboarding.js`).
 * Replaces the legacy Language Gateway, Identity Gateway, corner RPG card, and pixel finale.
 * Pure DOM node composition, bilingual EN/ZH Linux-official copy, zero Unicode emojis.
 */
import { clear, el } from './dom.js';
import { icon } from './icons.js';
import { isZh, setLang } from '../core/i18n.js';
import { getStore, getU } from '../core/env.js';
import { getThemePref, setTheme } from '../core/theme.js';
import {
  getManifest,
  getManifestLabel,
  getSidebarModuleIds,
  toggleSidebarModule
} from '../core/widget-registry.js';
import { openWidgetCustomizer } from './widget-customizer.js';
import { playUiTick } from '../core/audio.js';

const LS_ONBOARDED = 'sp.v10.onboarded';
const LS_IDENTITY_DONE = 'sp.v10.identity_done';
const PIN_CHOICES = ['tool_gpa', 'tool_math', 'tool_focus', 'tool_recall', 'tool_mistakes', 'tool_countdown'];

const obState = {
  active: false,
  step: 0,
  sampleAdded: false,
  backdropEl: null,
  keyHandler: null,
  opts: {}
};

/**
 * Strict New-User Check:
 * Returns true only if not yet onboarded and all 5 core user data collections are empty.
 * @param {any} [storeOverride]
 */
export function shouldAutoLaunchOnboarding(storeOverride) {
  const store = storeOverride || getStore();
  try {
    if (globalThis.localStorage?.getItem(LS_ONBOARDED) === '1') return false;
  } catch (_) {}
  if (store?.settings?.()?.v10Onboarded === true) return false;

  const cols = ['timetable', 'homework', 'todos', 'notes', 'folio_note'];
  let total = 0;
  for (const col of cols) {
    const items = store?.all?.(col) || [];
    total += items.filter((x) => x && !x._del).length;
  }
  if (total > 0) {
    markOnboarded(store);
    return false;
  }
  return true;
}

function markOnboarded(storeOverride) {
  const store = storeOverride || getStore();
  try { globalThis.localStorage?.setItem(LS_ONBOARDED, '1'); } catch (_) {}
  try { store?.setSettings?.({ v10Onboarded: true }); } catch (_) {}
}

function markIdentityDone() {
  try { globalThis.localStorage?.setItem(LS_IDENTITY_DONE, '1'); } catch (_) {}
}

export function getOnboardingState() {
  return {
    active: obState.active,
    step: obState.step,
    finaleOpen: false,
    finaleRunning: false,
    sampleAdded: obState.sampleAdded
  };
}

export function destroyOnboarding() {
  if (obState.keyHandler) {
    globalThis.removeEventListener?.('keydown', obState.keyHandler);
    obState.keyHandler = null;
  }
  if (obState.backdropEl) {
    obState.backdropEl.remove?.();
    obState.backdropEl = null;
  }
  obState.active = false;
}

/**
 * Compatibility shim retained for legacy callers; no pixel finale modal is rendered.
 */
export function openFinaleCelebration(onClose) {
  destroyOnboarding();
  onClose?.();
  return null;
}

function seedSampleWorkspace(store, u, zh) {
  const subs = store?.activeSubjects?.() || [];
  let phy = subs.find((s) => /phy|物理/i.test(`${s.name || ''} ${s.code || ''}`));
  if (!phy && store?.addSubject) {
    const res = store.addSubject({ name: zh ? '物理' : 'Physics', code: 'Phy', color: '#38bdf8' });
    phy = res?.subject || null;
  }
  const existingP = (store?.all?.('periods') || []).filter((p) => p && !p._del);
  if (!existingP.length && store?.add) {
    store.add('periods', { index: 1, label: 'P1', start: '08:00', end: '08:45' });
  }
  const existingTt = (store?.all?.('timetable') || []).filter((x) => x && !x._del);
  if (phy && !existingTt.length && store?.add) {
    store.add('timetable', {
      day: 0,
      periodIndex: 1,
      start: '08:00',
      end: '08:45',
      subjectId: phy.id,
      room: 'Lab 302'
    });
  }
  const existingHw = (store?.all?.('homework') || []).filter((x) => x && !x._del);
  if (!existingHw.length && store?.add) {
    store.add('homework', {
      title: zh ? '物理 练习卷 3' : 'Physics Worksheet 3',
      subjectId: phy?.id || '',
      dueDate: u?.today ? u.today() : '',
      estMinutes: 30,
      category: 'homework',
      status: 'todo',
      done: false
    });
  }
  obState.sampleAdded = true;
  obState.opts.refresh?.();
}

function getStepMeta(zh) {
  return [
    { label: zh ? '基础设置' : 'Setup' },
    { label: zh ? '录入与流程' : 'Workflow' },
    { label: zh ? '侧边栏' : 'Sidebar' },
    { label: zh ? '开始使用' : 'Overview' }
  ];
}

function buildStep1Body(store, zh, rerender) {
  const curName = store?.settings?.()?.displayName || '';
  const nameInp = el('input', {
    type: 'text',
    className: 'input',
    'data-testid': 'onboarding-name-input',
    value: curName,
    placeholder: zh ? '输入显示名称' : 'Enter display name',
    'aria-label': zh ? '显示名称' : 'Display name'
  });
  nameInp.addEventListener('input', () => {
    const val = nameInp.value.trim();
    store?.setSettings?.({ displayName: val });
    if (val) markIdentityDone();
  });

  const curLang = isZh() ? 'zh' : 'en';
  const langSeg = el('div', { className: 'seg', role: 'tablist', 'aria-label': zh ? '界面语言' : 'Language' },
    el('button', {
      type: 'button',
      role: 'tab',
      'data-testid': 'onboarding-lang-en',
      'aria-selected': String(curLang === 'en'),
      className: `seg__btn${curLang === 'en' ? ' is-active' : ''}`,
      text: 'English',
      onClick: () => {
        setLang('en', true);
        playUiTick();
        obState.opts.refresh?.();
        rerender();
      }
    }),
    el('button', {
      type: 'button',
      role: 'tab',
      'data-testid': 'onboarding-lang-zh',
      'aria-selected': String(curLang === 'zh'),
      className: `seg__btn${curLang === 'zh' ? ' is-active' : ''}`,
      text: '中文',
      onClick: () => {
        setLang('zh', true);
        playUiTick();
        obState.opts.refresh?.();
        rerender();
      }
    })
  );

  const curTheme = getThemePref();
  const themeChoices = [
    ['light', zh ? '浅色' : 'Light'],
    ['dark', zh ? '深色' : 'Dark'],
    ['midnight', zh ? '星夜' : 'Midnight']
  ];
  const themeSeg = el('div', { className: 'seg', role: 'tablist', 'aria-label': zh ? '主题' : 'Theme' },
    ...themeChoices.map(([id, lbl]) => el('button', {
      type: 'button',
      role: 'tab',
      'data-testid': `onboarding-theme-${id}`,
      'aria-selected': String(curTheme === id),
      className: `seg__btn${curTheme === id ? ' is-active' : ''}`,
      text: lbl,
      onClick: () => {
        setTheme(id);
        playUiTick();
        obState.opts.refresh?.();
        rerender();
      }
    }))
  );

  return el('div', 'stack ob-pane',
    el('div', 'ob-intro',
      el('h3', { className: 'ob-pane__title', text: zh ? '配置 Bridgewater' : 'Configure Bridgewater' }),
      el('p', {
        className: 'ob-pane__desc',
        text: zh
          ? '设置显示名称、界面语言与主题。所有选项均可随时在设置中修改。'
          : 'Set display name, interface language, and theme. All options remain editable in Settings.'
      })
    ),
    el('label', 'field',
      el('span', { className: 'field__label', text: zh ? '显示名称' : 'Display name' }),
      nameInp
    ),
    el('div', 'ob-field-row',
      el('span', { className: 'field__label', text: zh ? '语言' : 'Language' }),
      langSeg
    ),
    el('div', 'ob-field-row',
      el('span', { className: 'field__label', text: zh ? '主题' : 'Theme' }),
      themeSeg
    )
  );
}

function buildStep2Body(store, u, zh, rerender) {
  const tokens = zh
    ? ['科目', '标题', '截止', '时长', '优先级', '#标签']
    : ['Subject', 'Title', 'Due', 'Duration', 'Priority', '#Tag'];

  const pipeline = [
    ['circle', zh ? '待办' : 'To Do', ''],
    ['progressRing', zh ? '进行中' : 'In Progress', 'is-prog'],
    ['correction', zh ? '订正' : 'Correction', 'is-corr'],
    ['checkCircle', zh ? '已完成' : 'Done', 'is-done']
  ];

  const sampleBtn = el('button', {
    type: 'button',
    className: `btn btn--sm${obState.sampleAdded ? ' btn--soft' : ' btn--primary'}`,
    'data-testid': 'onboarding-action',
    disabled: obState.sampleAdded,
    onClick: () => {
      if (obState.sampleAdded) return;
      seedSampleWorkspace(store, u, zh);
      playUiTick();
      rerender();
    }
  },
  icon(obState.sampleAdded ? 'check' : 'plus', 15),
  el('span', { text: obState.sampleAdded ? (zh ? '已添加示例课程与任务' : 'Sample added') : (zh ? '添加示例课程与任务' : 'Add sample class & task') }));

  return el('div', 'stack ob-pane',
    el('div', 'ob-intro',
      el('h3', { className: 'ob-pane__title', text: zh ? '快速录入与四阶流程' : 'Capture & task workflow' }),
      el('p', {
        className: 'ob-pane__desc',
        text: zh
          ? '在首页输入框单行键入任务，系统会自动解析科目、截止日期、预计时长与优先级。'
          : 'Enter a single line on Home. Bridgewater parses subject, due date, duration, and priority automatically.'
      })
    ),
    el('div', 'ob-example-box',
      el('code', { className: 'mono ob-example-code', text: zh ? '物理 练习卷3 明天 40m !! #考试' : 'Phy ws3 tmw 40m !! #exam' }),
      el('div', 'chips', ...tokens.map((tk) => el('span', { className: 'chip', text: tk })))
    ),
    el('div', 'ob-pipeline',
      ...pipeline.map(([ic, lbl, mod], i) => el('div', { className: `ob-stage ${mod}`.trim() },
        icon(ic, 15),
        el('span', { text: lbl }),
        i < pipeline.length - 1 ? el('span', { className: 'ob-stage__sep', 'aria-hidden': 'true', text: '›' }) : null
      ))
    ),
    el('div', 'row row--wrap', sampleBtn)
  );
}

function buildStep3Body(store, zh, rerender) {
  const sbIds = getSidebarModuleIds(store);
  const grid = el('div', { className: 'ob-pin-grid', 'data-testid': 'onboarding-sidebar-step' });

  for (const id of PIN_CHOICES) {
    const m = getManifest(id);
    if (!m) continue;
    const pinned = sbIds.includes(id);
    grid.appendChild(el('button', {
      type: 'button',
      className: `ob-pin-tile${pinned ? ' is-active' : ''}`,
      'data-testid': `onboarding-pin-${id}`,
      'aria-pressed': String(pinned),
      onClick: () => {
        toggleSidebarModule(store, id);
        playUiTick();
        obState.opts.refresh?.();
        rerender();
      }
    },
    el('span', 'ob-pin-tile__left',
      icon(m.icon, 16),
      el('span', { className: 'ob-pin-tile__label', text: getManifestLabel(m, zh) })
    ),
    icon(pinned ? 'check' : 'plus', 15)));
  }

  return el('div', 'stack ob-pane',
    el('div', 'ob-intro',
      el('h3', { className: 'ob-pane__title', text: zh ? '自定义侧边栏' : 'Customize your sidebar' }),
      el('p', {
        className: 'ob-pane__desc',
        text: zh
          ? '可在左侧导航栏与首页小组件中自由添加、移除或排序工具。点击侧边栏底部的「+ 自定义侧边栏」，或在工具页切换「侧边栏 / 首页」。'
          : 'Add, remove, or reorder tools in the left navigation bar and Home dashboard. Use + Customize Sidebar at the bottom of the sidebar, or toggle Sidebar / Home on any tool under Tools.'
      })
    ),
    grid,
    el('div', 'row row--wrap',
      el('button', {
        type: 'button',
        className: 'btn btn--sm btn--soft',
        'data-testid': 'onboarding-open-customizer',
        onClick: () => openWidgetCustomizer(store, () => { obState.opts.refresh?.(); rerender(); }, 'sidebar')
      },
      icon('sliders', 15),
      el('span', { text: zh ? '打开完整侧边栏配置' : 'Open full sidebar customizer' }))
    )
  );
}

function buildStep4Body(zh) {
  const rows = [
    [
      'notes',
      zh ? '笔记与 3D 星系' : 'Notes & 3D Galaxy',
      zh ? '编写 Markdown 笔记，支持 @ 数学命令，或在 3D 星系中按学科浏览。' : 'Write Markdown notes with inline @ math commands or browse by subject in 3D Galaxy.'
    ],
    [
      'progressRing',
      zh ? '专注计时器' : 'Focus timer',
      zh ? '可从任意任务启动定时专注，计时结束后自动写入学习记录。' : 'Start timed focus sessions from any task; progress logs automatically to Study Log.'
    ],
    [
      'cloud',
      zh ? '本地优先存储' : 'Local-first storage',
      zh ? '数据默认保存在本机 IndexedDB / SQLite。如需多端同步，可在设置中配置加密同步。' : 'Data persists locally in IndexedDB/SQLite. Optional encrypted sync is configurable in Settings.'
    ]
  ];

  return el('div', 'stack ob-pane',
    el('div', 'ob-intro',
      el('h3', { className: 'ob-pane__title', text: zh ? '准备就绪' : 'Ready to start' }),
      el('p', {
        className: 'ob-pane__desc',
        text: zh
          ? '核心模块均已就绪，可通过设置中的「使用引导」随时重新打开此向导。'
          : 'All modules are configured. Reopen this guide anytime under Settings → Setup Guide.'
      })
    ),
    el('div', 'ob-feature-list',
      ...rows.map(([ic, title, desc]) => el('div', 'ob-feature-row',
        el('span', 'ob-feature-row__ico', icon(ic, 17)),
        el('div', 'ob-feature-row__text',
          el('strong', { text: title }),
          el('span', { className: 'ob-feature-row__desc', text: desc })
        )
      ))
    )
  );
}

function finishOnboarding() {
  markOnboarded();
  markIdentityDone();
  destroyOnboarding();
  obState.opts.navigate?.('home');
  obState.opts.refresh?.();
}

function renderOnboardingModal() {
  const store = getStore();
  const u = getU();
  const zh = isZh();
  const steps = getStepMeta(zh);
  const idx = Math.max(0, Math.min(steps.length - 1, obState.step));
  const isLast = idx === steps.length - 1;

  if (!obState.backdropEl) {
    obState.backdropEl = el('div', {
      className: 'modal-backdrop ob-backdrop',
      'data-testid': 'onboarding-backdrop'
    });
    globalThis.document?.body?.appendChild?.(obState.backdropEl);
  }
  clear(obState.backdropEl);

  const rerender = () => renderOnboardingModal();

  const stepTrack = el('div', { className: 'ob-steps', role: 'tablist', 'aria-label': zh ? '引导步骤' : 'Setup steps' },
    ...steps.map((s, i) => el('button', {
      type: 'button',
      role: 'tab',
      'aria-selected': String(i === idx),
      className: `ob-step-pill${i === idx ? ' is-active' : (i < idx ? ' is-done' : '')}`,
      onClick: () => {
        obState.step = i;
        rerender();
      }
    },
    el('span', { className: 'ob-step-pill__num mono', text: String(i + 1) }),
    el('span', { className: 'ob-step-pill__lbl', text: s.label })))
  );

  const bodyEl = idx === 0
    ? buildStep1Body(store, zh, rerender)
    : (idx === 1
        ? buildStep2Body(store, u, zh, rerender)
        : (idx === 2
            ? buildStep3Body(store, zh, rerender)
            : buildStep4Body(zh)));

  const head = el('div', 'dlg__head ob-modal__head',
    el('div', 'row',
      icon('sidebar', 17),
      el('h2', { className: 'dlg__title', text: zh ? 'Bridgewater 设置向导' : 'Bridgewater Setup Guide' }),
      el('span', { className: 'chip mono', text: `${idx + 1} / ${steps.length}` })
    ),
    el('button', {
      type: 'button',
      className: 'iconbtn',
      'aria-label': zh ? '跳过引导' : 'Skip setup',
      title: zh ? '跳过' : 'Skip',
      onClick: () => {
        markOnboarded();
        destroyOnboarding();
      }
    }, icon('close', 16))
  );

  const primaryBtn = isLast
    ? el('button', {
        type: 'button',
        className: 'btn btn--sm btn--primary',
        'data-testid': 'onboarding-finish',
        onClick: finishOnboarding
      }, icon('check', 15), el('span', { text: zh ? '开始使用' : 'Get started' }))
    : el('button', {
        type: 'button',
        className: 'btn btn--sm btn--primary',
        'data-testid': 'onboarding-next',
        onClick: () => {
          obState.step = Math.min(steps.length - 1, obState.step + 1);
          playUiTick();
          rerender();
        }
      }, el('span', { text: zh ? '下一步' : 'Next' }), icon('chevronRight', 15));

  const foot = el('div', 'dlg__foot ob-modal__foot',
    el('button', {
      type: 'button',
      className: 'btn btn--sm btn--ghost dlg__apart',
      'data-testid': 'onboarding-skip',
      onClick: () => {
        markOnboarded();
        destroyOnboarding();
      }
    }, el('span', { text: zh ? '跳过' : 'Skip' })),
    idx > 0
      ? el('button', {
          type: 'button',
          className: 'btn btn--sm',
          'data-testid': 'onboarding-back',
          onClick: () => {
            obState.step = Math.max(0, obState.step - 1);
            rerender();
          }
        }, icon('chevronLeft', 15), el('span', { text: zh ? '上一步' : 'Back' }))
      : null,
    primaryBtn
  );

  const modal = el('div', {
    className: 'dlg ob-modal',
    'data-testid': 'onboarding-guide',
    role: 'dialog',
    'aria-modal': 'true',
    'aria-label': zh ? 'Bridgewater 设置向导' : 'Bridgewater Setup Guide'
  }, head, stepTrack, el('div', 'dlg__body ob-modal__body', bodyEl), foot);

  obState.backdropEl.appendChild(modal);
}

/**
 * Open the centered 4-step Vanir Setup Guide.
 * @param {{ force?: boolean, navigate?: (v: string) => void, refresh?: () => void }} [opts]
 */
export function startOnboarding(opts = {}) {
  destroyOnboarding();
  obState.opts = opts;
  obState.active = true;
  obState.step = 0;
  obState.sampleAdded = false;
  obState.keyHandler = (e) => {
    if (e.key === 'Escape') {
      markOnboarded();
      destroyOnboarding();
    }
  };
  globalThis.addEventListener?.('keydown', obState.keyHandler);
  renderOnboardingModal();
}

/**
 * Auto-launch only when workspace is completely fresh and not onboarded.
 */
export function maybeLaunchOnboarding(opts = {}) {
  if (!shouldAutoLaunchOnboarding(opts.store)) return false;
  startOnboarding(opts);
  return true;
}
