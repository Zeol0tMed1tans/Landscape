/**
 * @fileoverview Vanir 5-Tab Dark Liquid Glass Settings View + Subjects Manager.
 * Updates controls in-place so segmented Liquid Glass pills flow smoothly without scroll/tab resets.
 */
import { clear, el } from '../../ui/dom.js';
import { isZh, setLang, t } from '../../core/i18n.js';
import { getStore, getSync, getU, withRelayUrl } from '../../core/env.js';
import {
  ACCENTS, AMBIENT_GLOW_MODES, GUI_MODES, NAV_STYLES, STARFIELD_MODES, THEMES,
  getAccentPref, getAmbientGlowPref, getCustomAccentHex, getDensityPref, getGlassPref,
  getGlowPrefs, getGuiModePref, getNavStylePref, getScoreVeilPref, getStarfieldPref, getThemePref,
  setAccent, setAmbientGlowPref, setCustomAccent, setDensity, setGlassPref,
  setGlowPrefs, setGuiModePref, setNavStyle, setScoreVeilPref, setStarfieldPref, setTheme
} from '../../core/theme.js';
import { GLASS_TIERS } from '../../core/glass-tier.js';
import { listPresets, resolvePresetManifest } from '../../core/preset-manifest.js';
import { getServerCapabilities } from '../../engines/server-adapters.js';
import { getDurabilityStatus, linkLocalVaultFile, syncOpfsMirror } from '../../engines/vault-durability.js';
import { openDialog, confirmDialog } from '../../ui/dialog.js';
import { showToast } from '../../ui/toast.js';
import { startOnboardingLazy } from '../../ui/onboarding-shell.js';
import { getSoundPref, playUiTick, setSoundPref } from '../../core/audio.js';
import { getChunk } from '../../core/chunks.js';
import { ensureStudyLoaded } from '../../core/loader.js';
import { clearCrashSeals, formatDiagnosticSeal, getCrashSeals } from '../../core/crash-seal.js';
import { exportLandscapeIcs, importIcsTransactional } from '../../ics/ics.ts';
import { st as stTr } from '../study/study-i18n.js';
import {
  buildVaultBackupBlob,
  clearAllAttachmentBlobs,
  formatFileSize,
  getAttachmentStorageQuota,
  importVaultBackupJson,
  requestPersistentAttachmentQuota
} from '../../core/attachments.js';
import { resetHomeDeskDismissState } from '../home/home-desk.js';
import { resetAlarmRuntime } from '../../core/alarms.js';
import {
  getContextualTipsPref,
  recordFeatureInteraction,
  resetContextualTipsState,
  setContextualTipsPref
} from '../../ui/contextual-tips.js';
import { openHolidaysManagerModal } from '../../ui/holidays-modal.js';
import { getActiveHolidays } from '../../core/holidays.js';

const SUBJECT_DOT_PALETTE = [
  '#ef4444', '#f97316', '#f59e0b', '#eab308', '#22c55e', '#10b981', '#14b8a6', '#06b6d4',
  '#0ea5e9', '#3b82f6', '#5850ec', '#7c3aed', '#a855f7', '#d946ef', '#ec4899', '#64748b'
];

const RESET_LS_KEYS = [
  'landscape.home_desk_dismiss.v1',
  'landscape.login_count.v1',
  'landscape.flux_mode.v1',
  'vanir.feature_interactions.v1',
  'vanir.tips_dismissed.v1',
  'vanir.tips_enabled.v1',
  'vanir.custom_accent.v1',
  'vanir.starfield.v1',
  'vanir.ambient_glow.v1',
  'sp.v10.alarms',
  'sp.v10.alarmPrefs',
  'sp.v10.notifs',
  'sp.v10.notifDismissed',
  'sp.v10.valley_season',
  'sp.v10.quest_bonus',
  'sp.v10.valley_salt',
  'sp.v10.instant_notes.v1',
  'sp.v10.quickcap_learned',
  'sp.v10.onboarded',
  'sp.v10.identity_done',
  'sp_notes_mode',
  'sp.v10.usage_log.v1',
  'sp.v10.usage_outbox.v1',
  'sp.v10.crash_seal.v1'
];

export async function resetAllLocalData(storeOverride) {
  const store = storeOverride || getStore();
  store?.snapshot?.('pre-reset');
  store?.wipe?.();
  for (const k of RESET_LS_KEYS) {
    try { globalThis.localStorage?.removeItem?.(k); } catch (_) {}
  }
  resetHomeDeskDismissState(true);
  resetAlarmRuntime();
  clearCrashSeals();
  getChunk('notes')?.resetInstantNotes?.();
  globalThis.document?.documentElement?.removeAttribute?.('data-flux');
  await clearAllAttachmentBlobs().catch(() => {});
  return true;
}

/**
 * Manage Subjects Dialog — Side glowing color stripe + circular glowing color dot (zero rectangles).
 */
export function openSubjectsManager(onDone) {
  const store = getStore();
  const u = getU();
  const wrap = el('div', 'stack');
  let expandedSubjId = '';

  const draw = () => {
    clear(wrap);
    const zh = isZh();
    const nameInp = el('input', {
      type: 'text',
      className: 'input',
      placeholder: zh ? '新增科目名称…' : 'New subject name…'
    });
    const addSubj = () => {
      const n = nameInp.value.trim();
      if (!n) return;
      store.addSubject({ name: n, color: u.colorFor(n) });
      draw();
    };
    nameInp.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); addSubj(); }
    });
    wrap.appendChild(el('div', 'row',
      nameInp,
      el('button', {
        type: 'button',
        className: 'btn btn--sm btn--primary',
        text: t('add'),
        onClick: addSubj
      })
    ));

    for (const s of store.all('subjects')) {
      if (s._del) continue;
      const curHex = /^#[0-9a-f]{6}$/i.test(s.color || '') ? s.color : '#5850ec';
      const applySubjectColor = (hex) => {
        recordFeatureInteraction('subject_color_customize');
        store.patch('subjects', s.id, { color: hex });
        getSync()?.now?.();
        draw();
        onDone?.();
      };

      const colIn = el('input', {
        type: 'color',
        className: 'sr-only',
        'data-testid': 'subj-mgr-color-input',
        'data-subject-id': s.id,
        value: curHex,
        'aria-label': `${store.subjectName(s.id)} color`
      });
      colIn.addEventListener('change', () => applySubjectColor(colIn.value));

      const isOpen = expandedSubjId === s.id;
      const dotBtn = el('button', {
        type: 'button',
        className: 'subj-color-dot',
        'data-testid': 'subj-mgr-color-dot',
        'data-subject-id': s.id,
        'aria-label': zh ? `修改 ${store.subjectName(s.id)} 颜色` : `Change ${store.subjectName(s.id)} color`,
        'aria-expanded': String(isOpen),
        title: zh ? '点击选择科目圆点颜色' : 'Click to choose subject color',
        style: { '--subj-col': curHex, background: curHex },
        onClick: () => {
          expandedSubjId = isOpen ? '' : s.id;
          draw();
        }
      });

      const paletteRow = isOpen
        ? el('div', { className: 'subj-dot-palette', 'data-testid': 'subj-mgr-dot-palette' },
            ...SUBJECT_DOT_PALETTE.map((hex) => el('button', {
              type: 'button',
              className: `subj-swatch-dot${curHex.toLowerCase() === hex ? ' is-active' : ''}`,
              'data-testid': 'subj-mgr-swatch-dot',
              'data-color': hex,
              'aria-label': hex,
              style: { background: hex, color: hex },
              onClick: () => applySubjectColor(hex)
            })),
            el('label', {
              className: 'subj-custom-dot',
              title: zh ? '自定义任意颜色' : 'Custom spectrum color'
            }, colIn)
          )
        : el('span', { className: 'sr-only' }, colIn);

      wrap.appendChild(el('div', {
        className: 'subj-mgr-row',
        'data-testid': 'subj-mgr-item',
        style: { '--subj-col': curHex }
      },
      el('span', { className: 'subj-mgr-rail', 'data-testid': 'subj-mgr-rail' }),
      el('div', 'subj-mgr-main',
        el('div', { className: 'row', style: { gap: '10px', minWidth: 0 } },
          dotBtn,
          el('strong', { text: store.subjectName(s.id), style: { overflowWrap: 'anywhere' } }),
          s.archived ? el('span', { className: 'chip', text: zh ? '已归档' : 'Archived' }) : null
        ),
        el('div', 'row',
          el('button', {
            type: 'button',
            className: 'btn btn--xs btn--ghost',
            text: s.archived ? (zh ? '恢复' : 'Restore') : (zh ? '归档' : 'Archive'),
            onClick: () => { store.patch('subjects', s.id, { archived: !s.archived }); draw(); }
          }),
          el('button', {
            type: 'button',
            className: 'btn btn--xs btn--danger',
            text: t('delete'),
            onClick: () => { store.deleteSubject(s.id); draw(); }
          })
        )
      ),
      paletteRow));
    }
  };
  draw();

  openDialog({
    title: stTr('set_subjects'),
    body: wrap,
    size: 'md',
    actions: [{ label: t('done'), kind: 'primary', onClick: () => onDone?.() }]
  });
}

/**
 * Build an in-place segmented control that updates active state without re-mounting the page,
 * allowing `.seg::before` Liquid Glass glider to flow smoothly between options.
 */
function makeInPlaceSeg({ testId = '', fill = false, options, value, onSelect }) {
  let cur = value;
  const btns = new Map();
  const seg = el('div', {
    className: `seg${fill ? ' seg--fill' : ''}`,
    role: 'tablist',
    ...(testId ? { 'data-testid': testId } : {})
  });

  const setActiveValue = (nextVal) => {
    cur = nextVal;
    for (const [val, b] of btns.entries()) {
      const act = val === cur;
      b.classList.toggle('is-active', act);
      b.setAttribute('aria-selected', String(act));
    }
  };

  for (const [val, label, btnTid] of options) {
    const act = val === cur;
    const btn = el('button', {
      type: 'button',
      role: 'tab',
      'aria-selected': String(act),
      className: `seg__btn${act ? ' is-active' : ''}`,
      ...(btnTid ? { 'data-testid': btnTid } : {}),
      text: label,
      onClick: () => {
        if (cur === val) return;
        const prevBox = seg.querySelector('.seg__btn.is-active')
          ? (() => {
              const a = seg.querySelector('.seg__btn.is-active');
              const sr = seg.getBoundingClientRect?.();
              const br = a?.getBoundingClientRect?.();
              return (sr && br && sr.width > 0)
                ? { x: br.left - sr.left, y: br.top - sr.top, w: br.width, h: br.height }
                : null;
            })()
          : null;
        setActiveValue(val);
        onSelect?.(val, setActiveValue);
        globalThis.__VANIR_GLASS_FX__?.syncSegGlider?.(seg, prevBox);
      }
    });
    btns.set(val, btn);
    seg.appendChild(btn);
  }
  return { el: seg, setValue: setActiveValue };
}

export function renderSettingsView(onGlobalRefresh, ctx = {}) {
  const store = getStore();
  const s = store.settings();
  const root = el('div', 'stack');
  let hashSub = '';
  try {
    const h = String(globalThis.location?.hash || '');
    const m = /^#settings\/([a-z0-9_-]+)/i.exec(h);
    if (m) hashSub = m[1].toLowerCase();
  } catch (_) {}
  const rawSub = String(ctx?.sub || hashSub || '').toLowerCase();
  let activeTab = rawSub === 'appearance' ? 'general'
    : (['general', 'grading', 'sync', 'data', 'about'].includes(rawSub) ? rawSub : 'general');

  const syncChromeOnly = () => {
    if (typeof ctx?.refreshChrome === 'function') ctx.refreshChrome();
  };

  const panelGeneral = el('div', { className: 'stack', role: 'tabpanel', 'data-testid': 'settings-panel-general' });
  const panelGrading = el('div', { className: 'stack', role: 'tabpanel', 'data-testid': 'settings-panel-grading' });
  const panelSync = el('div', { className: 'stack', role: 'tabpanel', 'data-testid': 'settings-panel-sync' });
  const panelData = el('div', { className: 'stack', role: 'tabpanel', 'data-testid': 'settings-panel-data' });
  const panelAbout = el('div', { className: 'stack', role: 'tabpanel', 'data-testid': 'settings-panel-about' });
  const panels = { general: panelGeneral, grading: panelGrading, sync: panelSync, data: panelData, about: panelAbout };

  const tabMeta = [
    ['general', isZh() ? '通用与外观' : 'General', isZh() ? '通用' : 'General'],
    ['grading', isZh() ? '科目与评分' : 'Subjects & Grading', isZh() ? '评分' : 'Grading'],
    ['sync', isZh() ? '同步与备份' : 'Sync & Backup', isZh() ? '同步' : 'Sync'],
    ['data', isZh() ? '数据与耐久' : 'Data & Durability', isZh() ? '数据' : 'Data'],
    ['about', isZh() ? '关于' : 'About', isZh() ? '关于' : 'About']
  ];
  const tabBtns = {};
  const tabBar = el('div', { className: 'seg seg--fill', role: 'tablist', 'data-testid': 'settings-tablist', style: { overflowX: 'auto' } });
  const applyActiveTab = (nextId, pushHash = false) => {
    const prevBtn = tabBar.querySelector('.seg__btn.is-active');
    const prevBox = (() => {
      const sr = tabBar.getBoundingClientRect?.();
      const br = prevBtn?.getBoundingClientRect?.();
      return (sr && br && sr.width > 0) ? { x: br.left - sr.left, y: br.top - sr.top, w: br.width, h: br.height } : null;
    })();
    activeTab = panels[nextId] ? nextId : 'general';
    ctx?.setSub?.(activeTab);
    Object.keys(panels).forEach((k) => {
      panels[k].hidden = (k !== activeTab);
      const b = tabBtns[k];
      if (b) {
        b.classList.toggle('is-active', k === activeTab);
        b.setAttribute('aria-selected', String(k === activeTab));
      }
    });
    globalThis.__VANIR_GLASS_FX__?.syncSegGlider?.(tabBar, prevBox);
    if (pushHash && globalThis.history?.replaceState) {
      try { globalThis.history.replaceState(null, '', `#settings/${activeTab}`); } catch (_) {}
    }
  };
  tabMeta.forEach(([id, longLabel, shortLabel]) => {
    const b = el('button', {
      type: 'button',
      role: 'tab',
      className: `seg__btn${id === activeTab ? ' is-active' : ''}`,
      'data-testid': `settings-tab-${id}`,
      'aria-selected': String(id === activeTab),
      onClick: () => applyActiveTab(id, true)
    },
    el('span', { className: 'tab__long', text: longLabel }),
    el('span', { className: 'tab__short', text: shortLabel }));
    tabBtns[id] = b;
    tabBar.appendChild(b);
  });
  root.appendChild(tabBar);
  root.appendChild(panelGeneral);
  root.appendChild(panelGrading);
  root.appendChild(panelSync);
  root.appendChild(panelData);
  root.appendChild(panelAbout);

  // 1. Interface Mode, Appearance, Colors, Starfield & Language
  const guiModeSeg = makeInPlaceSeg({
    testId: 'settings-gui-mode-seg',
    options: GUI_MODES.map((m) => [
      m,
      m === 'paper' ? (isZh() ? '纸本手记（黑白）' : 'Notebook Paper') : (isZh() ? '液态玻璃' : 'Liquid Glass'),
      `settings-gui-${m}`
    ]),
    value: getGuiModePref(),
    onSelect: (m) => {
      setGuiModePref(m);
      playUiTick();
      syncChromeOnly();
    }
  }).el;

  const themeSeg = makeInPlaceSeg({
    testId: 'settings-theme-seg',
    options: THEMES.map((th) => [th, t(`theme_${th}`) || th, `settings-theme-${th}`]),
    value: getThemePref(),
    onSelect: (th) => {
      setTheme(th);
      playUiTick();
      syncChromeOnly();
    }
  }).el;

  const glassSeg = makeInPlaceSeg({
    testId: 'glass-tier-seg',
    options: GLASS_TIERS.map((g) => [g, t(`glass_${g}`), `glass-tier-${g}`]),
    value: getGlassPref(),
    onSelect: (g) => {
      setGlassPref(g);
      playUiTick();
      syncChromeOnly();
    }
  }).el;

  const starLabels = {
    dense: isZh() ? '繁星深空' : 'Dense Cosmos',
    subtle: isZh() ? '微光星尘' : 'Subtle',
    off: isZh() ? '关闭' : 'Off'
  };
  const starfieldSeg = makeInPlaceSeg({
    testId: 'settings-starfield-seg',
    options: STARFIELD_MODES.map((m) => [m, starLabels[m] || m, `settings-starfield-${m}`]),
    value: getStarfieldPref(),
    onSelect: (m) => {
      setStarfieldPref(m);
      playUiTick();
    }
  }).el;

  const glowLabels = {
    rich: isZh() ? '绚丽星云' : 'Rich',
    balanced: isZh() ? '均衡' : 'Balanced',
    minimal: isZh() ? '极简' : 'Minimal'
  };
  const glowSeg = makeInPlaceSeg({
    testId: 'settings-ambient-glow-seg',
    options: AMBIENT_GLOW_MODES.map((m) => [m, glowLabels[m] || m, `settings-glow-${m}`]),
    value: getAmbientGlowPref(),
    onSelect: (m) => {
      setAmbientGlowPref(m);
      playUiTick();
    }
  }).el;

  // Customizable Glowing Text & Effects (default: Sidebar + Progress only; all others opt-in)
  const GLOW_LIST = [
    ['sidebar', 'Sidebar', '侧栏'],
    ['progress', 'Progress & Ring', '进度条与圆环'],
    ['flux', 'Flux Button', 'Flux 按钮'],
    ['tabs', 'Tabs & Controls', '标签与控件'],
    ['columns', 'Status & Columns', '状态与看板列'],
    ['headings', 'Headings & Focus', '标题与专注'],
    ['hover', 'Hover Glow', '悬停流光']
  ];
  const glowFxWrap = el('div', { className: 'stack', style: { gap: '8px', alignItems: 'flex-end' } });
  const glowFxChips = el('div', { className: 'chips', 'data-testid': 'settings-glow-effects', style: { justifyContent: 'flex-end' } });
  const glowFxBtns = new Map();
  const syncGlowFxBtns = () => {
    const cur = getGlowPrefs().fx;
    for (const [id, b] of glowFxBtns.entries()) {
      const on = Boolean(cur[id]);
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', String(on));
    }
  };
  const initGlow = getGlowPrefs();
  for (const [id, enLbl, zhLbl] of GLOW_LIST) {
    const on = Boolean(initGlow.fx[id]);
    const b = el('button', {
      type: 'button',
      className: `chip${on ? ' is-active' : ''}`,
      'aria-pressed': String(on),
      'data-testid': `settings-glow-fx-${id}`,
      onClick: () => {
        setGlowPrefs({ fx: { [id]: !getGlowPrefs().fx[id] } });
        playUiTick();
        syncGlowFxBtns();
      }
    }, el('span', { text: isZh() ? zhLbl : enLbl }));
    glowFxBtns.set(id, b);
    glowFxChips.appendChild(b);
  }
  glowFxWrap.appendChild(glowFxChips);
  glowFxWrap.appendChild(el('div', { className: 'row row--wrap', style: { gap: '6px' } },
    el('button', {
      type: 'button',
      className: 'btn btn--xs btn--ghost',
      'data-testid': 'settings-glow-fx-default',
      text: isZh() ? '默认（侧栏与进度）' : 'Default',
      onClick: () => {
        setGlowPrefs({ fx: Object.fromEntries(GLOW_LIST.map(([k]) => [k, k === 'sidebar' || k === 'progress'])) });
        playUiTick();
        syncGlowFxBtns();
      }
    }),
    el('button', {
      type: 'button',
      className: 'btn btn--xs btn--ghost',
      'data-testid': 'settings-glow-fx-all',
      text: isZh() ? '全部开启' : 'All On',
      onClick: () => {
        setGlowPrefs({ fx: Object.fromEntries(GLOW_LIST.map(([k]) => [k, true])) });
        playUiTick();
        syncGlowFxBtns();
      }
    }),
    el('button', {
      type: 'button',
      className: 'btn btn--xs btn--ghost',
      'data-testid': 'settings-glow-fx-off',
      text: isZh() ? '全部关闭' : 'All Off',
      onClick: () => {
        setGlowPrefs({ fx: Object.fromEntries(GLOW_LIST.map(([k]) => [k, false])) });
        playUiTick();
        syncGlowFxBtns();
      }
    })
  ));

  const glowIntSeg = makeInPlaceSeg({
    testId: 'settings-glow-intensity-seg',
    options: [
      ['subtle', isZh() ? '柔和' : 'Subtle', 'settings-glow-int-subtle'],
      ['normal', isZh() ? '标准' : 'Normal', 'settings-glow-int-normal'],
      ['vivid', isZh() ? '强烈' : 'Vivid', 'settings-glow-int-vivid']
    ],
    value: initGlow.intensity,
    onSelect: (intensity) => { setGlowPrefs({ intensity }); playUiTick(); }
  }).el;

  const glowSpdSeg = makeInPlaceSeg({
    testId: 'settings-glow-speed-seg',
    options: [
      ['slow', isZh() ? '缓慢' : 'Slow', 'settings-glow-spd-slow'],
      ['normal', isZh() ? '适中' : 'Normal', 'settings-glow-spd-normal'],
      ['fast', isZh() ? '快速' : 'Fast', 'settings-glow-spd-fast']
    ],
    value: initGlow.speed,
    onSelect: (speed) => { setGlowPrefs({ speed }); playUiTick(); }
  }).el;

  const glowDirSeg = makeInPlaceSeg({
    testId: 'settings-glow-dir-seg',
    options: [
      ['ltr', isZh() ? '从左到右 →' : 'Left → Right', 'settings-glow-dir-ltr'],
      ['rtl', isZh() ? '从右到左 ←' : 'Right → Left', 'settings-glow-dir-rtl'],
      ['alternate', isZh() ? '往复 ↔' : 'Ping-Pong ↔', 'settings-glow-dir-alternate']
    ],
    value: initGlow.dir,
    onSelect: (dir) => { setGlowPrefs({ dir }); playUiTick(); }
  }).el;

  const navSeg = makeInPlaceSeg({
    testId: 'settings-nav-style',
    options: NAV_STYLES.map((ns) => [
      ns,
      ns === 'float' ? (isZh() ? '悬浮栏' : 'Floating') : (isZh() ? '图标轨' : 'Rail'),
      `settings-nav-${ns}`
    ]),
    value: getNavStylePref(),
    onSelect: (ns) => {
      setNavStyle(ns);
      playUiTick();
      syncChromeOnly();
    }
  }).el;

  const denCtrl = makeInPlaceSeg({
    testId: 'settings-density-seg',
    options: [['comfortable', t('density_comfortable')], ['compact', t('density_compact')]],
    value: getDensityPref(),
    onSelect: (d) => {
      setDensity(d);
      playUiTick();
    }
  });

  const sfxSeg = makeInPlaceSeg({
    testId: 'sfx-toggle',
    options: [[true, isZh() ? '开启' : 'On'], [false, isZh() ? '关闭' : 'Off']],
    value: getSoundPref(),
    onSelect: (flag) => {
      setSoundPref(flag);
      if (flag) playUiTick();
    }
  }).el;

  const tipsCtrl = makeInPlaceSeg({
    testId: 'settings-tips-seg',
    options: [[true, isZh() ? '开启' : 'On'], [false, isZh() ? '关闭' : 'Off']],
    value: getContextualTipsPref(),
    onSelect: (flag) => {
      setContextualTipsPref(flag);
      playUiTick();
    }
  });

  // 16 Curated Dual-Tone Accent Chips + Custom Spectrum Color Picker (updates in-place)
  const accWrap = el('div', { className: 'stack', style: { gap: '8px', alignItems: 'flex-end' } });
  const accChipsRow = el('div', { className: 'chips', 'data-testid': 'settings-accent-grid', style: { justifyContent: 'flex-end' } });
  const customHexInit = getCustomAccentHex();
  const customColorInput = el('input', {
    type: 'color',
    className: 'sr-only',
    'data-testid': 'settings-custom-accent-picker',
    value: customHexInit
  });
  const customHexInput = el('input', {
    type: 'text',
    className: 'input mono',
    'data-testid': 'settings-custom-accent-hex',
    value: customHexInit,
    maxLength: 7,
    placeholder: '#6366f1',
    'aria-label': isZh() ? '自定义主题色十六进制' : 'Custom accent hex color',
    style: { width: '96px', minHeight: '30px', padding: '2px 8px', fontSize: '12px' }
  });
  const customPreviewDot = el('span', {
    className: 'subj-color-dot',
    style: { '--subj-col': customHexInit, background: customHexInit }
  });
  const customEditorRow = el('div', {
    className: 'row row--wrap',
    'data-testid': 'settings-custom-accent-row',
    hidden: getAccentPref() !== 'custom',
    style: { gap: '8px' }
  },
    customPreviewDot,
    el('label', { className: 'subj-custom-dot', title: isZh() ? '打开调色盘' : 'Open spectrum picker' }, customColorInput),
    customHexInput
  );

  const accChipBtns = new Map();
  const syncAccentButtons = () => {
    const cur = getAccentPref();
    for (const [id, b] of accChipBtns.entries()) {
      b.classList.toggle('is-active', id === cur);
    }
    customEditorRow.hidden = (cur !== 'custom');
  };

  for (const a of ACCENTS) {
    const btn = el('button', {
      type: 'button',
      className: `chip${getAccentPref() === a.id ? ' is-active' : ''}`,
      'data-testid': `settings-accent-${a.id}`,
      onClick: () => {
        setAccent(a.id);
        playUiTick();
        syncAccentButtons();
        syncChromeOnly();
      }
    },
    el('span', { className: 'taskrow__dot', style: { background: a.hex, '--subj-col': a.hex } }),
    el('span', { text: isZh() ? a.zh : a.en }));
    accChipBtns.set(a.id, btn);
    accChipsRow.appendChild(btn);
  }

  const customChipBtn = el('button', {
    type: 'button',
    className: `chip${getAccentPref() === 'custom' ? ' is-active' : ''}`,
    'data-testid': 'settings-custom-accent-btn',
    onClick: () => {
      setCustomAccent(customHexInput.value || getCustomAccentHex());
      playUiTick();
      syncAccentButtons();
      syncChromeOnly();
    }
  },
  el('span', { className: 'subj-custom-dot', style: { width: '12px', height: '12px', borderWidth: '1px' } }),
  el('span', { text: isZh() ? '自定义配色' : 'Custom' }));
  accChipBtns.set('custom', customChipBtn);
  accChipsRow.appendChild(customChipBtn);

  const applyCustomHexLive = (rawHex) => {
    const clean = /^#?[0-9a-f]{6}$/i.test(String(rawHex || '').trim())
      ? `#${String(rawHex).trim().replace(/^#/, '').toLowerCase()}`
      : null;
    if (!clean) return;
    customColorInput.value = clean;
    customHexInput.value = clean;
    customPreviewDot.style.setProperty('--subj-col', clean);
    customPreviewDot.style.background = clean;
    setCustomAccent(clean);
    syncAccentButtons();
    syncChromeOnly();
  };
  customColorInput.addEventListener('input', () => applyCustomHexLive(customColorInput.value));
  customColorInput.addEventListener('change', () => applyCustomHexLive(customColorInput.value));
  customHexInput.addEventListener('change', () => applyCustomHexLive(customHexInput.value));
  customHexInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); applyCustomHexLive(customHexInput.value); }
  });
  accWrap.appendChild(accChipsRow);
  accWrap.appendChild(customEditorRow);

  const langSeg = el('div', { className: 'seg', role: 'tablist' }, ...[['en', 'English'], ['zh', '中文']].map(([code, label]) => el('button', {
    type: 'button',
    role: 'tab',
    'aria-selected': String((s.lang || 'en') === code),
    className: `seg__btn${(s.lang || 'en') === code ? ' is-active' : ''}`,
    text: label,
    onClick: () => {
      ctx?.setSub?.(activeTab);
      store.setSettings({ lang: code });
      setLang(code);
      onGlobalRefresh?.();
    }
  })));

  const nameInp = el('input', {
    type: 'text',
    className: 'input',
    'data-testid': 'settings-display-name',
    value: s.displayName || '',
    placeholder: isZh() ? '你的称呼…' : 'Your name…'
  });
  nameInp.style.maxWidth = '170px';
  nameInp.addEventListener('change', () => {
    store.setSettings({ displayName: nameInp.value.trim().slice(0, 40) });
    syncChromeOnly();
  });

  panelGeneral.appendChild(el('div', 'card',
    el('div', 'card__head', el('div', 'card__title', el('span', { text: stTr('set_appearance') }))),
    el('div', 'card__body',
      el('div', 'kv-row',
        el('span', { text: stTr('set_display_name') }),
        el('div', 'row row--wrap',
          nameInp,
          el('button', {
            type: 'button',
            className: 'btn btn--xs btn--ghost',
            'data-testid': 'settings-forget-name-btn',
            text: isZh() ? '清除称呼' : 'Clear Name',
            onClick: () => {
              store.setSettings({ displayName: '', anonymousAgency: true });
              nameInp.value = '';
              showToast(isZh() ? '已清除称呼。' : 'Name cleared.', 'ok');
              syncChromeOnly();
            }
          })
        )
      ),
      el('div', 'kv-row', el('span', { text: isZh() ? '界面风格' : 'Interface Mode' }), guiModeSeg),
      el('div', 'kv-row', el('span', { text: t('set_theme') }), themeSeg),
      el('div', 'kv-row', el('span', { text: stTr('set_accent') }), accWrap),
      el('div', 'kv-row', el('span', { text: isZh() ? '星空背景密度' : 'Starfield Backdrop' }), starfieldSeg),
      el('div', 'kv-row', el('span', { text: isZh() ? '星云环境光晕' : 'Ambient Nebula Glow' }), glowSeg),
      el('div', 'kv-row', el('span', { text: isZh() ? '流光文字与光效' : 'Glowing Text & Effects' }), glowFxWrap),
      el('div', 'kv-row', el('span', { text: isZh() ? '流光强度' : 'Glow Intensity' }), glowIntSeg),
      el('div', 'kv-row', el('span', { text: isZh() ? '流光速度' : 'Glow Speed' }), glowSpdSeg),
      el('div', 'kv-row', el('span', { text: isZh() ? '流光方向' : 'Glow Direction' }), glowDirSeg),
      el('div', 'kv-row', el('span', { text: t('set_glass') }), glassSeg),
      el('div', 'kv-row', el('span', { text: isZh() ? '导航形态' : 'Navigation Style' }), navSeg),
      el('div', 'kv-row', el('span', { text: stTr('set_density') }), denCtrl.el),
      el('div', 'kv-row', el('span', { text: stTr('set_sfx') }), sfxSeg),
      el('div', 'kv-row',
        el('span', { text: isZh() ? '情境功能提示' : 'Contextual Feature Tips' }),
        el('div', 'row row--wrap',
          tipsCtrl.el,
          el('button', {
            type: 'button',
            className: 'btn btn--xs btn--ghost',
            'data-testid': 'settings-reset-tips-btn',
            text: isZh() ? '重置提示' : 'Reset Tips',
            onClick: () => {
              resetContextualTipsState();
              tipsCtrl.setValue(true);
              showToast(isZh() ? '已恢复所有功能提示。' : 'Contextual tips reset.', 'ok');
            }
          })
        )
      ),
      (() => {
        const isMac = /Mac/i.test(String(globalThis.navigator?.platform || globalThis.navigator?.userAgent || ''));
        const defAcc = isMac ? 'Alt+Space' : 'CmdOrCtrl+Shift+Space';
        const scSel = el('select', {
          className: 'select',
          'data-testid': 'quickcap-shortcut-select',
          value: s.quickCaptureShortcut !== undefined ? s.quickCaptureShortcut : defAcc
        },
          el('option', { value: 'CmdOrCtrl+Shift+Space', text: isMac ? '⌘⇧Space (Cmd+Shift+Space)' : (isZh() ? 'Ctrl+Shift+Space (Windows 默认)' : 'Ctrl+Shift+Space (Default)') }),
          el('option', { value: 'Alt+Space', text: isMac ? (isZh() ? '⌥Space (默认 · macOS 推荐)' : '⌥Space (Alt+Space Default)') : 'Alt+Space' }),
          el('option', { value: 'Ctrl+Space', text: isMac ? '⌃Space (Ctrl+Space)' : 'Ctrl+Space' }),
          el('option', { value: '', text: isZh() ? '已禁用' : 'Disabled' })
        );
        const scMsg = el('span', { className: 'chip', text: isZh() ? '快捷键已被占用，请更换' : 'Shortcut conflict detected' });
        scMsg.hidden = true;
        if (globalThis.__TAURI_INTERNALS__?.invoke) {
          globalThis.__TAURI_INTERNALS__.invoke('get_quick_capture_shortcut_status', {}).then((stSc) => {
            if (stSc?.conflict) scMsg.hidden = false;
          }).catch(() => {});
        }
        scSel.addEventListener('change', async () => {
          const acc = scSel.value;
          store.setSettings({ quickCaptureShortcut: acc });
          if (globalThis.__TAURI_INTERNALS__?.invoke) {
            try {
              const stSc = await globalThis.__TAURI_INTERNALS__.invoke('configure_quick_capture_shortcut', {
                accelerator: acc || null
              });
              scMsg.hidden = !stSc?.conflict;
              if (stSc?.conflict) showToast(scMsg.textContent, 'warn');
              else showToast(t('toast_saved'), 'ok');
            } catch (_) {}
          }
        });
        return el('div', 'kv-row',
          el('span', { text: isZh() ? '全局速记快捷键' : 'Global Quick-Capture Hotkey' }),
          el('div', 'row row--wrap', scSel, scMsg)
        );
      })(),
      el('div', 'kv-row',
        el('span', { text: stTr('set_replay_guide') }),
        el('button', {
          type: 'button',
          className: 'btn btn--sm btn--soft',
          'data-testid': 'replay-onboarding-btn',
          text: stTr('replay_guide_btn'),
          onClick: () => startOnboardingLazy({
            force: true,
            navigate: (v) => { globalThis.location.hash = `#${v}`; },
            refresh: onGlobalRefresh
          })
        })
      ),
      el('div', 'kv-row', el('span', { text: stTr('set_lang') }), langSeg)
    )
  ));

  // 2. Academic Preferences, Subjects & School Holidays (in-place segmented updates)
  const capInp = el('input', { type: 'number', className: 'input', min: 30, max: 360, step: 15, value: s.dailyCapMins || 90 });
  capInp.style.maxWidth = '110px';
  capInp.addEventListener('change', () => store.setSettings({ dailyCapMins: Number(capInp.value) || 90 }));

  const estInp = el('input', { type: 'number', className: 'input', min: 5, max: 240, step: 5, value: s.defaultEstimate || 30 });
  estInp.style.maxWidth = '110px';
  estInp.addEventListener('change', () => store.setSettings({ defaultEstimate: Number(estInp.value) || 30 }));

  const cutInp = el('input', { type: 'date', className: 'input', value: s.cutoff || '' });
  cutInp.style.maxWidth = '160px';
  cutInp.addEventListener('change', () => store.setSettings({ cutoff: cutInp.value }));

  const methodSeg = makeInPlaceSeg({
    testId: 'settings-method-seg',
    options: [['mean', isZh() ? '算术平均' : 'Mean'], ['weighted', isZh() ? '加权平均' : 'Weighted']],
    value: s.method || 'mean',
    onSelect: (m) => {
      store.setSettings({ method: m });
      playUiTick();
    }
  }).el;

  const gpaPresetBtns = new Map();
  let curGpaPreset = s.gpaPreset || '';
  const syncGpaPresetBtns = () => {
    for (const [pid, b] of gpaPresetBtns.entries()) {
      b.className = `btn btn--xs${curGpaPreset === pid ? ' btn--primary' : ' btn--soft'}`;
    }
  };
  panelGrading.appendChild(el('div', 'card',
    el('div', 'card__head', el('div', 'card__title', el('span', { text: isZh() ? 'GPA 方案预设' : 'GPA Preset Picker' }))),
    el('div', { className: 'card__body' },
      el('div', { className: 'row row--wrap', 'data-testid': 'preset-picker-gpa' },
        ...listPresets('gpa').map((p) => {
          const resolved = resolvePresetManifest(p.id, null, { schemaVersion: 2 });
          const act = curGpaPreset === p.id;
          const btn = el('button', {
            type: 'button',
            className: `btn btn--xs${act ? ' btn--primary' : ' btn--soft'}`,
            'data-testid': `preset-gpa-${p.id}`,
            text: `${isZh() ? (p.labelZh || p.label || p.id) : (p.label || p.id)} (${resolved?.params?.scale || 'custom'})`,
            onClick: () => {
              curGpaPreset = p.id;
              store.setSettings({ gpaPreset: p.id });
              syncGpaPresetBtns();
              showToast(isZh() ? `已切换 GPA 方案：${p.labelZh || p.label || p.id}` : `GPA preset: ${p.label || p.id}`, 'ok');
            }
          });
          gpaPresetBtns.set(p.id, btn);
          return btn;
        })
      )
    )
  ));

  const veilSeg = makeInPlaceSeg({
    testId: 'settings-score-veil-seg',
    options: [['visible', isZh() ? '显示' : 'Visible'], ['veiled', isZh() ? '隐藏遮蔽' : 'Hidden']],
    value: getScoreVeilPref() ? 'veiled' : 'visible',
    onSelect: (mode) => {
      setScoreVeilPref(mode === 'veiled');
      playUiTick();
    }
  }).el;

  const foresightSeg = makeInPlaceSeg({
    testId: 'settings-foresight-seg',
    options: [7, 14, 30].map((d) => [d, `${d}d`]),
    value: Number(s.foresightHorizonDays) || 14,
    onSelect: (d) => {
      store.setSettings({ foresightHorizonDays: d });
      playUiTick();
    }
  }).el;

  const holCountBadge = el('span', {
    className: 'chip mono',
    text: String(getActiveHolidays(store).length)
  });

  panelGrading.appendChild(el('div', 'card',
    el('div', 'card__head', el('div', 'card__title', el('span', { text: stTr('set_academic') }))),
    el('div', 'card__body',
      el('div', 'kv-row', el('span', { text: stTr('set_daily_cap') }), capInp),
      el('div', 'kv-row', el('span', { text: stTr('set_def_est') }), estInp),
      el('div', 'kv-row', el('span', { text: stTr('set_cutoff') }), cutInp),
      el('div', 'kv-row', el('span', { text: stTr('set_method') }), methodSeg),
      el('div', 'kv-row',
        el('span', { text: isZh() ? '成绩与 GPA 隐私遮蔽' : 'Hide Scores & GPA (Privacy Veil)' }),
        veilSeg
      ),
      el('div', 'kv-row',
        el('span', { text: isZh() ? '工作量预测窗口' : 'Workload Forecast Window' }),
        foresightSeg
      ),
      el('div', 'kv-row',
        el('span', { text: stTr('set_subjects') }),
        el('button', {
          type: 'button',
          className: 'btn btn--sm',
          'data-testid': 'settings-manage-subjects-btn',
          text: stTr('set_subjects'),
          onClick: () => openSubjectsManager(syncChromeOnly)
        })
      ),
      el('div', 'kv-row',
        el('div', 'row',
          el('span', { text: isZh() ? '学校假期与截止日期自动顺延' : 'School Holidays & Auto-Deadline Shift' }),
          holCountBadge
        ),
        el('button', {
          type: 'button',
          className: 'btn btn--sm btn--soft',
          'data-testid': 'settings-manage-holidays-btn',
          text: isZh() ? '管理假期' : 'Manage Holidays',
          onClick: () => openHolidaysManagerModal(() => {
            holCountBadge.textContent = String(getActiveHolidays(store).length);
            syncChromeOnly();
          })
        })
      )
    )
  ));

  // 3. Sync & Backup + Encrypted Permanent Server Archives
  const sync = getSync();
  const st = sync?.state?.() || {};
  const health = store.dataHealth?.() || {};
  const codeInp = el('input', { type: 'text', className: 'input mono', value: st.code || '', placeholder: stTr('set_pair_ph') });
  codeInp.style.maxWidth = '235px';

  const fileInp = el('input', { type: 'file', accept: '.json,application/json', className: 'sr-only' });
  fileInp.addEventListener('change', async () => {
    const f = fileInp.files?.[0];
    if (!f) return;
    try {
      const rawText = await f.text();
      const parsed = JSON.parse(rawText);
      if (!store.validate(parsed)) {
        showToast(t('toast_error'), 'error');
        return;
      }
      const doImport = async (mode) => {
        const res = await importVaultBackupJson(rawText, mode, store);
        if (!res?.ok) {
          showToast(t('toast_error'), 'error');
          return;
        }
        sync?.now?.();
        showToast(t('toast_saved'), 'ok');
        ctx?.setSub?.(activeTab);
        onGlobalRefresh?.();
      };
      openDialog({
        title: stTr('set_import'),
        body: stTr('set_import_mode'),
        size: 'sm',
        actions: [
          { label: t('cancel') },
          { label: stTr('set_import_merge'), onClick: () => { void doImport('merge'); } },
          { label: stTr('set_import_replace'), kind: 'danger', submit: true, onClick: () => { void doImport('replace'); } }
        ]
      });
    } catch (_) {
      showToast(t('toast_error'), 'error');
    } finally {
      fileInp.value = '';
    }
  });

  const syncStatusChip = st.code
    ? el('span', {
      className: `chip${st.phase === 'quarantined' || st.phase === 'error' ? ' chip--danger' : st.online ? ' chip--ok' : ''}`,
      text: `${st.phase || 'idle'} · ${stTr('set_sync_devices', { n: st.deviceCount || 1 })}`
    })
    : null;
  const e2eeChip = st.code
    ? el('span', {
      className: `chip${st.e2ee ? ' is-active' : ''}`,
      'data-testid': 'sync-e2ee-badge',
      text: st.e2ee ? (isZh() ? '零知识 E2EE' : 'Zero-Knowledge E2EE') : (isZh() ? '旧版未加密房间' : 'Legacy Unencrypted Room')
    })
    : null;

  const qState = sync?.quarantineState?.() || st.quarantine || {};
  const isQuarantined = st.phase === 'quarantined' || Boolean(qState.active) || Boolean(health.syncBlocked);
  const qReason = health.syncBlocked ? 'sqlite_corrupt' : (qState.reason || 'sync_quarantined');
  const qBanner = isQuarantined
    ? el('div', { className: 'card card--pad stack', 'data-testid': 'sync-quarantine-banner', style: { borderColor: 'var(--accent)', marginBottom: '8px' } },
      el('div', 'row row--between',
        el('strong', { text: isZh() ? '同步保护已暂停（Safe Desync）' : 'Sync Protection Paused (Safe Desync)' }),
        el('span', { className: 'chip mono', text: qReason })
      ),
      el('p', {
        className: 'cmdk__meta',
        text: qReason === 'sqlite_corrupt'
          ? (isZh() ? '检测到本地数据库异常，已从安全备份恢复并暂停上传以防覆盖其他设备。可先导出 JSON 备份，再确认恢复或断开连接。' : 'Local storage integrity check tripped. Records were rescued locally and outgoing sync is paused to protect paired devices.')
          : qReason === 'e2ee_downgrade'
            ? (isZh() ? '中继服务器返回了未经端到端加密的异常明文行，应用已拒绝应用并冻结同步游标，你的本地数据完整无损。' : 'Relay returned an unencrypted or mismatched row in a pinned E2EE room. Sync halted cleanly before modifying local records.')
            : (isZh() ? '部分远端记录校验失败或密钥不匹配，已冻结游标以防损坏本地数据。请重试校验、断开房间或确认跳过该坏记录。' : 'Remote ciphertext verification failed (AES-256-GCM/AAD mismatch). Cursor frozen cleanly to protect local data.')
      }),
      el('div', 'row row--wrap',
        el('button', {
          type: 'button',
          className: 'btn btn--sm btn--primary',
          'data-testid': 'quarantine-retry-btn',
          text: health.syncBlocked ? (isZh() ? '确认已核查并恢复同步' : 'Confirm Recovery & Retry') : (isZh() ? '重新校验同步' : 'Retry Verify'),
          onClick: async () => {
            if (health.syncBlocked) store.acknowledgeRecovery?.();
            await sync?.resumeFromQuarantine?.('retry');
            ctx?.setSub?.(activeTab);
            onGlobalRefresh?.();
          }
        }),
        el('button', {
          type: 'button',
          className: 'btn btn--sm',
          'data-testid': 'quarantine-disconnect-btn',
          text: isZh() ? '断开连接并保留本机数据' : 'Disconnect & Keep Local Data',
          onClick: () => {
            if (health.syncBlocked) store.acknowledgeRecovery?.();
            sync?.disable?.();
            showToast(t('toast_saved'), 'ok');
            ctx?.setSub?.(activeTab);
            onGlobalRefresh?.();
          }
        }),
        qReason === 'e2ee_tamper_or_wrong_key'
          ? el('button', {
            type: 'button',
            className: 'btn btn--sm btn--danger',
            'data-testid': 'quarantine-skip-btn',
            text: isZh() ? '跳过损坏记录' : 'Skip Unreadable Record',
            onClick: async () => {
              const ok = await confirmDialog({
                title: isZh() ? '跳过无法解密的远端记录' : 'Skip Unreadable Remote Record',
                message: isZh() ? `确认永久跳过序号 #${qState.seq || 0} 的无法解密记录并恢复同步吗？` : `Skip unreadable remote record #${qState.seq || 0} permanently and resume sync?`,
                confirmLabel: isZh() ? '跳过并继续' : 'Skip & Resume',
                kind: 'danger'
              });
              if (!ok) return;
              await sync?.resumeFromQuarantine?.('skip_one');
              ctx?.setSub?.(activeTab);
              onGlobalRefresh?.();
            }
          })
          : null
      )
    )
    : null;

  const syncCard = el('div', { id: 'settings-sync-card', className: 'card', 'data-testid': 'settings-sync-card' },
    el('div', 'card__head',
      el('div', 'card__title', el('span', { text: t('set_sync') })),
      el('div', 'row row--wrap',
        syncStatusChip,
        e2eeChip,
        el('span', { className: 'chip mono', text: `${globalThis.APP_VERSION || 'V11.1.0'} · ${globalThis.APP_BUILD || ''}` })
      )
    ),
    el('div', 'card__body',
      qBanner,
      el('div', 'kv-row',
        el('span', { text: stTr('set_pair_code') }),
        el('div', 'row row--wrap',
          codeInp,
          el('button', {
            type: 'button',
            className: 'btn btn--sm btn--primary',
            text: t('set_connect'),
            onClick: async () => {
              const code = codeInp.value.trim();
              if (code.length < 8) { showToast(stTr('set_code_short'), 'warn'); return; }
              try {
                await sync.pair(code);
                showToast(t('toast_saved'), 'ok');
                ctx?.setSub?.(activeTab);
                onGlobalRefresh?.();
              } catch (err) {
                showToast(err?.message || t('toast_error'), 'error');
              }
            }
          }),
          el('button', {
            type: 'button',
            className: 'btn btn--sm',
            text: stTr('set_gen_code'),
            onClick: async () => {
              const fresh = sync?.newPairCode?.();
              if (!fresh) return;
              codeInp.value = fresh;
              try {
                await sync.pair(fresh);
                showToast(t('toast_saved'), 'ok');
                ctx?.setSub?.(activeTab);
                onGlobalRefresh?.();
              } catch (err) {
                showToast(err?.message || t('toast_error'), 'error');
              }
            }
          }),
          st.code ? el('button', { type: 'button', className: 'btn btn--sm', text: stTr('set_sync_now'), onClick: () => sync?.now?.() }) : null,
          st.code ? el('button', {
            type: 'button',
            className: 'btn btn--sm',
            text: stTr('set_copy_link'),
            onClick: async () => {
              const link = `${globalThis.location.origin}${globalThis.location.pathname}?pair=${encodeURIComponent(st.code)}`;
              try {
                await globalThis.navigator?.clipboard?.writeText(link);
                showToast(stTr('set_link_copied'), 'ok');
              } catch (_) {
                codeInp.value = link;
                codeInp.select();
                showToast(stTr('set_link_copied'), 'ok');
              }
            }
          }) : null,
          st.code && !st.e2ee ? el('button', {
            type: 'button',
            className: 'btn btn--sm btn--primary',
            'data-testid': 'upgrade-e2ee-btn',
            text: isZh() ? '升级为零知识 E2EE' : 'Upgrade to Zero-Knowledge E2EE',
            onClick: async () => {
              try {
                await sync?.upgradeToE2ee?.();
                showToast(t('toast_saved'), 'ok');
                ctx?.setSub?.(activeTab);
                onGlobalRefresh?.();
              } catch (err) {
                showToast(err?.message || t('toast_error'), 'error');
              }
            }
          }) : null,
          st.code ? el('button', { type: 'button', className: 'btn btn--sm btn--danger', text: stTr('set_unpair'), onClick: () => { sync?.unpair?.(); ctx?.setSub?.(activeTab); onGlobalRefresh?.(); } }) : null
        )
      ),
      (() => {
        const quotaLbl = el('span', {
          'data-testid': 'settings-quota-label',
          text: isZh() ? '附件存储库: 检测中…' : 'Attachment Vault: checking…'
        });
        const refreshQuota = () => {
          getAttachmentStorageQuota().then((q) => {
            const zh = isZh();
            const usedStr = formatFileSize(q.usage || 0);
            const quotaStr = q.quota > 0 ? formatFileSize(q.quota) : (zh ? '不限' : 'Unlimited');
            const persStr = q.persisted ? (zh ? '已开启' : 'On') : (zh ? '未开启' : 'Off');
            quotaLbl.textContent = zh
              ? `附件存储库: ${usedStr} / ${quotaStr} · 持久存储: ${persStr}`
              : `Attachment Vault: ${usedStr} / ${quotaStr} · Persistent: ${persStr}`;
          }).catch(() => {});
        };
        refreshQuota();
        return el('div', { className: 'kv-row', 'data-testid': 'settings-attachment-quota' },
          quotaLbl,
          el('button', {
            type: 'button',
            className: 'btn btn--sm btn--soft',
            'data-testid': 'settings-request-persist-btn',
            text: isZh() ? '启用持久存储配额' : 'Request Persistent Storage',
            onClick: async () => {
              const res = await requestPersistentAttachmentQuota();
              refreshQuota();
              showToast(
                res.persisted
                  ? (isZh() ? '已获浏览器持久存储权限。' : 'Persistent attachment storage granted.')
                  : (isZh() ? '当前浏览器环境不支持或未授予持久存储。' : 'Persistent storage unavailable or declined by browser.'),
                res.persisted ? 'ok' : 'warn'
              );
            }
          })
        );
      })(),
      (() => {
        const durStatusLbl = el('span', { 'data-testid': 'set-vault-status' });
        const refreshDurLbl = () => {
          const dur = getDurabilityStatus(store, getSync());
          durStatusLbl.textContent = isZh()
            ? `耐久层：${dur.activeCount}/4 已启用（安全副本 ${dur.layers.localPrimary.safetyCopies}）`
            : `Durability layers: ${dur.activeCount}/4 active (${dur.layers.localPrimary.safetyCopies} safety copies)`;
        };
        refreshDurLbl();
        return el('div', 'kv-row',
          durStatusLbl,
          el('div', 'row row--wrap',
            el('button', {
              type: 'button',
              className: 'btn btn--sm btn--soft',
              'data-testid': 'set-vault-opfs-sync',
              text: isZh() ? '写入 OPFS 镜像' : 'Sync OPFS Mirror',
              onClick: async () => {
                const res = await syncOpfsMirror(store);
                showToast(res.ok ? (isZh() ? 'OPFS 镜像已更新' : 'OPFS mirror updated') : (isZh() ? '当前环境不支持 OPFS' : 'OPFS unavailable'), res.ok ? 'ok' : 'error');
                refreshDurLbl();
              }
            }),
            el('button', {
              type: 'button',
              className: 'btn btn--sm',
              'data-testid': 'set-vault-link-file',
              text: isZh() ? '关联 .planner.json' : 'Link .planner.json',
              onClick: async () => {
                const res = await linkLocalVaultFile(store);
                if (res.cancelled) return;
                showToast(res.ok ? (isZh() ? `已关联 ${res.name}` : `Linked ${res.name}`) : (isZh() ? '当前浏览器不支持文件关联' : 'File linking unavailable'), res.ok ? 'ok' : 'error');
                refreshDurLbl();
              }
            })
          )
        );
      })(),
      el('div', 'kv-row',
        el('span', { text: `${isZh() ? '记录总数' : 'Stored records'}: ${store.countRecords?.() || 0}` }),
        el('div', 'row row--wrap',
          fileInp,
          (() => {
            const icsInp = el('input', {
              type: 'file',
              accept: '.ics,text/calendar',
              hidden: true,
              onChange: async () => {
                const f = icsInp.files?.[0];
                if (!f) return;
                const txt = await f.text();
                icsInp.value = '';
                const res = importIcsTransactional(store, txt);
                ctx?.setSub?.(activeTab);
                onGlobalRefresh?.();
                showToast(isZh() ? `已导入 ${res.added} 条 / 更新 ${res.updated} 条日程` : `ICS: ${res.added} added, ${res.updated} updated`, 'ok', {
                  label: t('undo'),
                  onClick: () => { res.undo(); ctx?.setSub?.(activeTab); onGlobalRefresh?.(); }
                });
              }
            });
            return el('span', 'row row--wrap',
              icsInp,
              el('button', {
                type: 'button',
                className: 'btn btn--sm btn--soft',
                'data-testid': 'set-export-ics-btn',
                text: isZh() ? '导出 .ics' : 'Export .ics',
                onClick: () => {
                  getU().download(`vanir-schedule-${getU().today()}.ics`, exportLandscapeIcs(store, getU()), 'text/calendar');
                  showToast(t('toast_saved'), 'ok');
                }
              }),
              el('button', {
                type: 'button',
                className: 'btn btn--sm btn--soft',
                'data-testid': 'set-import-ics-btn',
                text: isZh() ? '导入 .ics' : 'Import .ics',
                onClick: () => icsInp.click()
              })
            );
          })(),
          el('button', {
            type: 'button',
            className: 'btn btn--sm',
            'data-testid': 'set-export-backup-btn',
            text: stTr('set_export'),
            onClick: async () => {
              const name = `vanir-backup-${getU().today()}.json`;
              try {
                if (typeof URL?.createObjectURL === 'function' && typeof Blob === 'function') {
                  const { blob } = await buildVaultBackupBlob(store);
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = name;
                  document.body?.appendChild?.(a);
                  a.click();
                  a.remove?.();
                  setTimeout(() => { try { URL.revokeObjectURL(url); } catch (_) {} }, 1000);
                  showToast(t('toast_saved'), 'ok');
                  return;
                }
              } catch (_) {}
              getU().download(name, store.exportText(), 'application/json');
            }
          }),
          el('button', { type: 'button', className: 'btn btn--sm', text: stTr('set_import'), onClick: () => fileInp.click() }),
          el('button', {
            type: 'button',
            className: 'btn btn--sm',
            'data-testid': 'settings-forget-traces-btn',
            text: isZh() ? '清除诊断记录' : 'Clear Diagnostic Traces',
            onClick: () => {
              try {
                globalThis.localStorage?.removeItem?.('sp.v10.usage_log.v1');
                globalThis.localStorage?.removeItem?.('sp.v10.usage_outbox.v1');
                globalThis.localStorage?.removeItem?.('sp.v10.crash_seal.v1');
              } catch (_) {}
              clearCrashSeals();
              showToast(isZh() ? '已清除诊断记录。' : 'Diagnostic traces cleared.', 'ok');
            }
          }),
          el('button', {
            type: 'button',
            className: 'btn btn--sm btn--danger',
            text: stTr('set_reset_data'),
            onClick: async () => {
              const ok = await confirmDialog({
                title: stTr('set_reset_data'),
                message: stTr('set_reset_confirm'),
                confirmLabel: stTr('set_reset_data'),
                kind: 'danger'
              });
              if (!ok) return;
              await resetAllLocalData(store);
              showToast(t('toast_deleted'), 'ok');
              ctx?.setSub?.(activeTab);
              onGlobalRefresh?.();
            }
          })
        )
      ),
      (() => {
        const seals = getCrashSeals();
        const labelBase = isZh() ? '复制诊断封签' : 'Copy Diagnostic Seal';
        const sealCountSpan = el('span', { text: isZh() ? `本地诊断记录: ${seals.length} 条` : `Diagnostic seal entries: ${seals.length}` });
        const copyBtn = el('button', {
          type: 'button',
          className: 'btn btn--sm',
          'data-testid': 'copy-diagnostic-seal-btn',
          text: seals.length ? `${labelBase} (${seals.length})` : labelBase,
          onClick: async () => {
            const payload = formatDiagnosticSeal();
            try {
              await globalThis.navigator?.clipboard?.writeText?.(payload);
              showToast(isZh() ? '已复制诊断封签' : 'Diagnostic seal copied', 'ok');
            } catch (_) {
              showToast(payload.slice(0, 120), 'ok');
            }
          }
        });
        return el('div', 'kv-row',
          sealCountSpan,
          el('div', 'row row--wrap',
            copyBtn,
            seals.length ? el('button', {
              type: 'button',
              className: 'btn btn--sm btn--ghost',
              text: isZh() ? '清空' : 'Clear',
              onClick: () => {
                clearCrashSeals();
                sealCountSpan.textContent = isZh() ? '本地诊断记录: 0 条' : 'Diagnostic seal entries: 0';
                copyBtn.textContent = labelBase;
              }
            }) : null
          )
        );
      })()
    )
  );
  panelSync.appendChild(syncCard);

  // Encrypted Permanent Server Archives Card (Zero-Knowledge E2EE safe)
  (() => {
    const zh = isZh();
    const archListEl = el('div', { className: 'stack', 'data-testid': 'server-archives-list' });
    const roomIdForFetch = () => {
      const liveSt = sync?.state?.() || {};
      return String(liveSt.roomId || liveSt.code || '').trim();
    };
    const loadArchives = async () => {
      clear(archListEl);
      const roomTok = roomIdForFetch();
      if (!roomTok || typeof fetch !== 'function') {
        archListEl.appendChild(el('span', {
          className: 'cmdk__meta',
          text: zh ? '连接同步房间后，可在此创建或恢复零知识加密服务端永久归档。' : 'Pair a sync room above to create or restore encrypted server permanent archives.'
        }));
        return;
      }
      try {
        const res = await fetch(withRelayUrl(`/api/sync/archives?code=${encodeURIComponent(roomTok)}`));
        const data = await res.json();
        const items = Array.isArray(data?.archives) ? data.archives : [];
        if (!items.length) {
          archListEl.appendChild(el('span', {
            className: 'cmdk__meta',
            text: zh ? '当前房间暂无永久归档快照。点击右上方按钮即可创建加密检查点。' : 'No permanent server checkpoints yet for this room. Create an encrypted checkpoint above.'
          }));
          return;
        }
        for (const arch of items.slice(0, 8)) {
          archListEl.appendChild(el('div', { className: 'kv-row', 'data-testid': 'server-archive-row' },
            el('div', 'row row--wrap',
              el('span', { className: 'mono', text: arch.createdAt ? String(arch.createdAt).replace('T', ' ').slice(0, 19) : arch.id }),
              el('span', { className: 'chip mono', text: formatFileSize(arch.size || 0) })
            ),
            el('button', {
              type: 'button',
              className: 'btn btn--xs btn--soft',
              'data-testid': `restore-archive-${arch.id}`,
              text: zh ? '恢复归档' : 'Restore',
              onClick: async () => {
                const ok = await confirmDialog({
                  title: zh ? '恢复加密永久归档' : 'Restore Encrypted Server Archive',
                  message: zh ? '服务器将先保存当前状态为新归档，再恢复该历史加密快照并同步到本机。继续吗？' : 'The server will snapshot current room ciphertext first, then restore this encrypted checkpoint. Continue?',
                  confirmLabel: zh ? '确认恢复' : 'Restore',
                  kind: 'primary'
                });
                if (!ok) return;
                const r2 = await fetch(withRelayUrl('/api/sync/archives/restore'), {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ code: roomTok, archiveId: arch.id })
                });
                const j2 = await r2.json().catch(() => ({}));
                if (j2?.ok) {
                  sync?.now?.();
                  showToast(zh ? '已恢复服务端加密归档。' : 'Encrypted server archive restored.', 'ok');
                  void loadArchives();
                } else {
                  showToast(j2?.error || t('toast_error'), 'error');
                }
              }
            })
          ));
        }
      } catch (_) {
        archListEl.appendChild(el('span', {
          className: 'cmdk__meta',
          text: zh ? '离线状态：连接中继服务器后可读取归档列表。' : 'Offline: connect to the sync relay to browse server archives.'
        }));
      }
    };

    const createCheckpointBtn = el('button', {
      type: 'button',
      className: 'btn btn--xs btn--primary',
      'data-testid': 'server-archive-create-btn',
      text: zh ? '+ 创建永久归档检查点' : '+ Create Checkpoint',
      onClick: async () => {
        const roomTok = roomIdForFetch();
        if (!roomTok || typeof fetch !== 'function') {
          showToast(zh ? '请先连接同步房间。' : 'Connect a sync room first.', 'warn');
          return;
        }
        try {
          const r = await fetch(withRelayUrl('/api/sync/archives/create'), {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ code: roomTok })
          });
          const j = await r.json().catch(() => ({}));
          if (j?.ok) {
            showToast(zh ? '已创建加密永久归档检查点。' : 'Encrypted permanent checkpoint saved.', 'ok');
            void loadArchives();
          } else {
            showToast(j?.error || t('toast_error'), 'warn');
          }
        } catch (_) {
          showToast(t('toast_error'), 'error');
        }
      }
    });
    const refreshArchBtn = el('button', {
      type: 'button',
      className: 'btn btn--xs btn--ghost',
      'data-testid': 'server-archive-refresh-btn',
      text: zh ? '刷新' : 'Refresh',
      onClick: () => { void loadArchives(); }
    });

    if (st.code) void loadArchives();
    else void loadArchives();

    panelSync.appendChild(el('div', { className: 'card', 'data-testid': 'settings-server-archives' },
      el('div', 'card__head',
        el('div', 'card__title', el('span', { text: zh ? '服务端零知识永久归档' : 'Encrypted Server Permanent Archives' })),
        el('div', 'row row--wrap', refreshArchBtn, createCheckpointBtn)
      ),
      el('div', 'card__body', archListEl)
    ));
  })();

  (() => {
    const caps = getServerCapabilities();
    const badges = [
      [isZh() ? '本地优先' : 'Local-First', Boolean(caps.localFirst)],
      [isZh() ? '零知识加密' : 'Zero-Knowledge E2EE', Boolean(caps.e2eeZeroKnowledge)],
      [isZh() ? '通行密钥就绪' : 'Passkey Ready', Boolean(caps.originBoundAuthReady)],
      [isZh() ? '永久备份归档' : 'Permanent Archive', Boolean(caps.permanentArchive)]
    ];
    panelSync.appendChild(el('div', { className: 'card', 'data-testid': 'settings-cloud-readiness' },
      el('div', 'card__head', el('div', 'card__title', el('span', { text: isZh() ? '云端适配器与通行密钥就绪度' : 'Cloud Adapters & Passkey Readiness' }))),
      el('div', 'card__body',
        el('div', { className: 'row row--wrap', style: { gap: '8px' } },
          ...badges.map(([lbl, ok]) => el('span', {
            className: `chip${ok ? ' chip--accent' : ''}`,
            text: ok ? lbl : `${lbl} (Off)`
          })),
          el('span', { className: 'chip mono', text: `${caps.active?.storage || 'local'} · ${caps.active?.sync || 'relay'}` })
        )
      )
    ));
  })();

  const durSnap = getDurabilityStatus(store, getSync());
  panelData.appendChild(el('div', 'card',
    el('div', 'card__head', el('div', 'card__title', el('span', { text: isZh() ? '数据与耐久' : 'Data & Durability' }))),
    el('div', 'card__body',
      el('div', 'kv-row',
        el('span', { text: isZh() ? '活跃耐久层' : 'Active durability layers' }),
        el('span', { className: 'chip chip--accent mono', text: `${durSnap.activeCount}/4` })
      ),
      el('div', {
        className: 'cmdk__meta',
        text: isZh()
          ? '本地存储、OPFS 镜像、关联文件与服务端永久加密归档均可在「同步与备份」中管理。'
          : 'Manage local storage, OPFS mirror, linked file, and encrypted server permanent archives under Sync & Backup.'
      })
    )
  ));

  const studyChunk = getChunk('study');
  const vanirAboutCard = el('div', { className: 'card', 'data-testid': 'settings-about-card' },
    el('div', 'card__head', el('div', 'card__title', el('span', { text: isZh() ? '关于' : 'About' }))),
    el('div', 'card__body',
      el('div', 'kv-row', el('span', { text: 'Bridgewater' }), el('span', { className: 'mono cmdk__meta', text: String(globalThis.APP_BUILD || 'V11.2.0-bridgewater') })),
      el('div', 'kv-row', el('span', { text: isZh() ? '作者' : 'Author' }), el('span', { className: 'cmdk__meta', text: '© 2026 Kairos' }))
    )
  );
  if (studyChunk?.renderPrivacyCard) {
    panelAbout.appendChild(studyChunk.renderPrivacyCard());
  } else {
    const privSlot = el('div', { 'data-testid': 'settings-privacy-slot' });
    panelAbout.appendChild(privSlot);
    ensureStudyLoaded().then((ok) => {
      const pCard = ok ? getChunk('study')?.renderPrivacyCard?.() : null;
      if (pCard && privSlot.parentNode) privSlot.parentNode.replaceChild(pCard, privSlot);
    });
  }
  panelAbout.appendChild(vanirAboutCard);

  applyActiveTab(activeTab, false);

  if (ctx?.sub === 'sync') {
    syncCard.style.borderColor = 'var(--accent)';
    const scrollToSync = () => {
      try {
        syncCard.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
      } catch (_) {
        syncCard.scrollIntoView?.();
      }
    };
    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(() => requestAnimationFrame(() => {
        if (syncCard.isConnected !== false) scrollToSync();
      }));
    } else {
      scrollToSync();
    }
  }

  return root;
}
