/**
 * @fileoverview Vanir Core Entry Point.
 */
import './engines/server-adapters.js';
import { APP_BUILD, APP_VERSION, IS_RELEASE_BUILD } from './engines/build.js';
import { clear, el } from './ui/dom.js';
import { icon } from './ui/icons.js';
import { initLang, isZh, setLang, t, installLegacyI18nBridge } from './core/i18n.js';
import { initAudioUnlock } from './core/audio-stub.js';
import { getFolioHost, getStore, getSync, getU, withRelayUrl } from './core/env.js';
import { getChunk, registerChunk } from './core/chunks.js';
import { applyThemeAttributes, getThemePref, initThemeWatcher, setTheme } from './core/theme.js';
import { getManifestLabel, getSidebarModules } from './core/widget-registry.js';
import { createPixelIcon, createPixelLandscapeMark } from './ui/pixel-icons.js';
import { maybeLaunchOnboardingLazy } from './ui/onboarding-shell.js';
import { ViewScope, formatHash, parseHash, shouldRefreshView } from './core/router.js';
import { formatDiagnosticSeal, initCrashSeal, recordCrashSeal } from './core/crash-seal.js';
import { ensureNlpLoaded, ensureNotesDeskLoaded, ensureStudyLoaded, renderStudySlot, scheduleIdlePreload, withStudy } from './core/loader.js';
import { showToast } from './ui/toast.js';
import { closeAllDialogs, confirmDialog, isDialogOpen, openDialog, setOnDialogsClosed } from './ui/dialog.js';
import { closePixelPopovers, initPixelControls } from './ui/pixel-controls.js';
import { renderOmnibarWidget } from './ui/omnibar-widget.js';
import { restoreFocusSession, getFocusState, startFocusTask, subscribeFocusChange } from './ui/focus-dock.js';
import { createTopbarAlarmButton, createTopbarNotifButton, initAlarmEngine, updateAlarmBadge, updateNotifBadge } from './ui/alarm-stub.js';
import { destroyNpcPerchesLazy, destroySeasonalLoopLazy, hydrateAmbientStudy, mountSeasonalSlot, syncSnowLazy } from './ui/ambient-bridge.js';
import { renderHomeView } from './features/home/home-view.js';
import { activateGalaxyStageShell, getNotesModePref, renderFastNotesListShell, setNotesModePref } from './features/notes/notes-shell.js';

const MOBILE_PRIMARY_TABS = [
  ['home', 'home', 'nav_home'],
  ['today', 'today', 'nav_today'],
  ['tasks', 'tasks', 'nav_tasks'],
  ['timetable', 'timetable', 'nav_timetable']
];

const platStr = () => String(globalThis.navigator?.platform || globalThis.navigator?.userAgent || '');
const isMacOs = () => /Mac/i.test(platStr());
const isWinOs = () => /Win/i.test(platStr());
const fmtShortcut = (acc) => {
  const m = isMacOs();
  const a = acc || (m ? 'Alt+Space' : 'CmdOrCtrl+Shift+Space');
  return a === 'Alt+Space' ? (m ? '⌥Space' : a) : a === 'Ctrl+Space' ? (m ? '⌃Space' : a) : a === 'CmdOrCtrl+Shift+Space' ? (m ? '⌘⇧Space' : 'Ctrl+Shift+Space') : a;
};

const route = { view: 'home', sub: '' };
/** @type {ViewScope | null} */
let activeScope = null;
let drawerOpen = false;
let folioStageEl = null;
let galaxyFlightActive = false;

function installCompatibilityGlobals() {
  installLegacyI18nBridge();

  globalThis.UI = {
    dialog: openDialog,
    closeAll: closeAllDialogs,
    toast: showToast,
    icon,
    isOpen: isDialogOpen,
    set onDialogsClosed(fn) { setOnDialogsClosed(fn); },
    el: (tag, cls, txt) => el(tag, { className: cls || '', text: txt || '' })
  };

  globalThis.App = {
    go: (v, sub) => navigate(v, sub, 'push'),
    refresh: () => renderCurrentView(),
    startFocusTask
  };
}

const tauri = (cmd, args) => { try { globalThis.__TAURI_INTERNALS__?.invoke?.(cmd, args); } catch (_) {} };
function openCommandPaletteLazy(navFn) { return withStudy((s) => s.openCommandPalette?.(navFn)); }

function setDrawer(open) {
  drawerOpen = Boolean(open);
  const sb = document.getElementById('sidebar');
  const scrim = document.getElementById('sidebar-scrim');
  sb?.classList.toggle('is-open', drawerOpen);
  scrim?.classList.toggle('is-open', drawerOpen);
}

function hasAnyDirtyNote() {
  return Boolean(getChunk('notes')?.hasDirtyOfficialNote?.() || globalThis.__V10_VILLAGE_NOTE_DIRTY__);
}

function guardDirtyNote(onProceed) {
  const desk = getChunk('notes');
  if (desk?.hasDirtyOfficialNote?.()) {
    desk.requestCloseDirtyGuard(onProceed);
    return;
  }
  if (globalThis.__V10_VILLAGE_NOTE_DIRTY__) {
    confirmDialog({
      title: isZh() ? '有未保存的更改' : 'Unsaved changes',
      message: isZh() ? '笔记编辑器中尚有未保存的内容，离开将放弃这些更改。' : 'Unsaved edits remain in the note editor. Leaving will discard them.',
      confirmLabel: isZh() ? '放弃更改' : 'Discard',
      kind: 'danger'
    }).then((ok) => {
      if (!ok) return;
      globalThis.__V10_VILLAGE_NOTE_DIRTY__ = false;
      tauri('set_window_dirty', { dirty: false });
      postGalaxyMessage({ type: 'orbit-close-noteview-discard' });
      onProceed?.();
    });
    return;
  }
  onProceed?.();
}

function postGalaxyMessage(msg) {
  try {
    const frame = document.querySelector('#folio-host')?.shadowRoot?.querySelector('iframe')
      || document.querySelector('#folio-stage iframe');
    frame?.contentWindow?.postMessage?.(msg, globalThis.location?.origin || '*');
    if (msg?.type === 'orbit-flight-core') {
      frame?.focus?.();
      frame?.contentWindow?.focus?.();
    }
  } catch (_) {}
}

function syncFlyBtn() {
  const btn = document.getElementById('notes-fly-btn');
  if (!btn) return;
  btn.setAttribute('aria-pressed', String(galaxyFlightActive));
  btn.className = `btn btn--xs ${galaxyFlightActive ? 'btn--soft is-armed' : 'btn--primary'}`;
  const sp = btn.querySelector('span');
  if (sp) sp.textContent = galaxyFlightActive ? (isZh() ? '退出飞行' : 'Exit Fly') : (isZh() ? '星际飞行' : 'Fly');
}

function navigate(view, sub = '', historyMode = 'push') {
  if (hasAnyDirtyNote()) {
    guardDirtyNote(() => navigate(view, sub, historyMode));
    return;
  }
  const normalized = parseHash(formatHash(view, sub));
  const changed = normalized.view !== route.view || normalized.sub !== route.sub;
  route.view = normalized.view;
  route.sub = normalized.sub;
  setDrawer(false);

  if (historyMode !== 'none' && changed) {
    const nextHash = formatHash(route.view, route.sub);
    try {
      if (historyMode === 'replace') globalThis.history.replaceState(null, '', nextHash);
      else globalThis.history.pushState(null, '', nextHash);
    } catch (_) {}
  }
  renderShell();
}

function onNavTabClick(id) {
  navigate(id);
  if (id === 'home') {
    requestAnimationFrame(() => document.querySelector('[data-testid="omnibar-input"]')?.focus());
  }
}

function taskCounts() {
  const s = getStore();
  const st = s.stats();
  const ts = s.todoStats?.() || { open: 0, overdue: 0 };
  return [st.open + ts.open, st.overdue + ts.overdue];
}

function renderSidebar() {
  const sb = document.getElementById('sidebar');
  if (!sb) return;
  destroySeasonalLoopLazy();
  clear(sb);
  const [openTasks, overdueTasks] = taskCounts();

  if (document.documentElement.getAttribute('data-tauri') === '1') {
    sb.appendChild(el('div', { className: 'sidebar__drag', 'data-tauri-drag-region': '' }));
  }

  const brandMark = el('span', { className: 'brand__mark' },
    createPixelLandscapeMark(34)
  );

  sb.appendChild(el('div', 'row row--between',
    el('button', { type: 'button', className: 'brand', onClick: () => onNavTabClick('home') },
      brandMark,
      el('div', 'brand__text',
        el('span', { className: 'brand__name', 'aria-label': t('app_name') },
          el('span', { className: 'brand__bridge', text: 'BRIDGE' }),
          el('span', { className: 'brand__horizon', 'aria-hidden': 'true' }),
          el('span', { className: 'brand__water', text: 'water' })
        )
      )
    ),
    el('button', {
      type: 'button',
      className: 'iconbtn sidebar__close',
      'aria-label': t('close'),
      onClick: () => setDrawer(false)
    }, icon('close', 16))
  ));

  const zh = isZh();
  const profSt = getStore()?.settings?.() || {};
  const profAv = typeof profSt.userAvatar === 'string' && /^data:image\//i.test(profSt.userAvatar) ? profSt.userAvatar : '';
  const profG = profSt.userGender === 'female' ? 'female' : (profSt.userGender === 'male' ? 'male' : '');
  const profName = String(profSt.displayName || '').trim() || (zh ? '个人档案' : 'Profile');
  const profSub = profG === 'female' ? (zh ? '女生形象 · 头像设置' : 'Female · Edit Profile')
    : (profG === 'male' ? (zh ? '男生形象 · 头像设置' : 'Male · Edit Profile') : (zh ? '设置头像与性别' : 'Avatar & Gender'));
  const profThumb = profAv
    ? el('img', { src: profAv, alt: profName, style: { width: '26px', height: '26px', borderRadius: '8px', border: '1px solid var(--border)', objectFit: 'cover', flex: '0 0 auto' } })
    : createPixelIcon(profG === 'female' ? 'avatarFemale' : (profG === 'male' ? 'avatarMale' : 'avatarUser'), 20);
  sb.appendChild(el('button', {
    type: 'button',
    className: 'navitem',
    'data-testid': 'sidebar-user-btn',
    'data-tip': profName,
    style: { padding: '7px 8px', border: '1px solid var(--border)', marginBottom: '4px' },
    onClick: () => withStudy((stMod) => stMod.openUserProfileModal?.(() => renderShell()))
  },
  profThumb,
  el('div', { className: 'stack user-chip__text', style: { gap: '0px', minWidth: '0', textAlign: 'left' } },
    el('span', { className: 'navitem__label truncate', text: profName }),
    el('span', { className: 'cmdk__meta truncate', style: { fontSize: '10.5px' }, text: profSub })
  )));

  const list = el('div', 'navlist');
  const mods = getSidebarModules(getStore());
  for (const mod of mods) {
    const isActive = route.view === mod.view && (mod.kind === 'tool' ? route.sub === mod.sub : !route.sub || mod.view !== 'study');
    const badge = mod.id === 'tasks' && openTasks > 0
      ? el('span', { className: `navitem__badge${overdueTasks ? ' is-alert' : ''}`, text: String(openTasks) })
      : null;
    list.appendChild(el('button', {
      type: 'button',
      className: `navitem${isActive ? ' is-active' : ''}`,
      dataset: { view: mod.view, module: mod.id },
      'data-testid': `sidebar-mod-${mod.id}`,
      onClick: () => {
        if (mod.kind === 'tool') { setDrawer(false); navigate(mod.view, mod.sub); }
        else onNavTabClick(mod.view);
      }
    }, icon(mod.icon, 16), el('span', { className: 'navitem__label', text: getManifestLabel(mod, zh) }), badge));
  }
  sb.appendChild(list);
  sb.appendChild(el('div', 'sidebar__spacer'));

  sb.appendChild(el('div', 'sidebar__footer',
    el('button', {
      type: 'button',
      className: 'navitem sidebar__customize',
      'data-testid': 'sidebar-customize-btn',
      onClick: () => withStudy((s) => s.openWidgetCustomizer?.(getStore(), () => renderShell(), 'sidebar'))
    }, icon('plus', 15), el('span', { className: 'navitem__label', text: t('nav_customize') })),
    el('button', {
      type: 'button',
      className: `navitem${route.view === 'settings' ? ' is-active' : ''}`,
      dataset: { view: 'settings' },
      onClick: () => navigate('settings')
    }, icon('settings', 16), el('span', { className: 'navitem__label', text: t('nav_settings') }))
  ));
}

function renderTabbar() {
  const tb = document.getElementById('tabbar');
  if (!tb) return;
  clear(tb);
  for (const [id, ic, key] of MOBILE_PRIMARY_TABS) {
    tb.appendChild(el('button', {
      type: 'button',
      className: `tabbar__btn${route.view === id ? ' is-active' : ''}`,
      dataset: { view: id },
      'aria-label': t(key),
      onClick: () => onNavTabClick(id)
    }, icon(ic, 18), el('span', { className: 'tabbar__label', text: t(key) })));
  }
  tb.appendChild(el('button', {
    type: 'button',
    className: 'tabbar__btn',
    'data-testid': 'tabbar-more-btn',
    'aria-label': t('menu'),
    onClick: () => setDrawer(!drawerOpen)
  }, icon('menu', 18), el('span', { className: 'tabbar__label', text: t('menu') })));
}

function viewSubtitle() {
  const u = getU();
  if (route.view === 'home') return t('home_sub');
  if (route.view === 'today') return u.formatDateLong(u.today(), isZh() ? 'zh' : 'en');
  if (route.view === 'tasks') return t('quick_ph');
  if (route.view === 'study') return t('study_hub_sub');
  return '';
}

function renderTopbar() {
  const bar = document.getElementById('topbar');
  if (!bar) return;
  clear(bar);
  bar.setAttribute('data-tauri-drag-region', '');

  const notesMode = route.view === 'notes' ? getNotesModePref() : '';
  const syncSt = getSync()?.state?.() || {};

  const modeBtn = route.view === 'notes'
    ? el('button', {
        type: 'button',
        id: 'notes-mode-btn',
        className: 'btn btn--xs btn--soft',
        onClick: () => {
          guardDirtyNote(() => {
            setNotesModePref(notesMode === 'list' ? 'galaxy' : 'list');
            renderShell();
          });
        }
      }, notesMode === 'list' ? icon('orbit', 15) : null, el('span', {
        text: notesMode === 'list' ? t('notes_to_galaxy') : t('notes_to_list')
      }))
    : null;

  const flyBtn = (route.view === 'notes' && notesMode === 'galaxy')
    ? el('button', {
        type: 'button',
        id: 'notes-fly-btn',
        'data-testid': 'notes-topbar-fly-btn',
        'aria-pressed': String(galaxyFlightActive),
        className: `btn btn--xs ${galaxyFlightActive ? 'btn--soft is-armed' : 'btn--primary'}`,
        onClick: () => postGalaxyMessage({ type: 'orbit-flight-core' })
      }, icon('orbit', 15), el('span', { text: galaxyFlightActive ? (isZh() ? '退出飞行' : 'Exit Fly') : (isZh() ? '星际飞行' : 'Fly') }))
    : null;
  const qWarn = syncSt.phase === 'quarantined' || Boolean(getStore()?.dataHealth?.()?.syncBlocked);
  const syncBtn = el('button', {
    type: 'button',
    id: 'sync-btn',
    className: `iconbtn${qWarn ? ' is-armed' : ''}`,
    'aria-label': t('set_sync'),
    title: qWarn ? 'Sync Paused (Safe Desync)' : (syncSt.code ? (syncSt.e2ee ? 'Synced (E2EE)' : 'Synced') : t('set_sync')),
    onClick: () => navigate('settings', 'sync')
  }, icon('cloud', 16));

  const themeBtn = el('button', {
    type: 'button',
    className: 'iconbtn',
    'aria-label': t('set_theme'),
    onClick: () => {
      const order = ['auto', 'light', 'dark', 'midnight', 'oled'];
      const cur = getThemePref();
      const idx = order.indexOf(cur);
      setTheme(order[(idx + 1) % order.length]);
    }
  }, icon(getThemePref() === 'light' ? 'sun' : 'moon', 16));

  const cmdBtn = el('button', {
    type: 'button',
    className: 'iconbtn',
    'aria-label': t('search'),
    title: isMacOs() ? '⌘K' : 'Ctrl+K',
    onClick: () => openCommandPaletteLazy((v, sub) => navigate(v, sub))
  }, icon('search', 16));

  const titlesEl = el('div', 'topbar__titles',
    el('h1', { id: 'topbar-title', className: 'topbar__title', text: t(`nav_${route.view}`) }),
    el('span', { id: 'topbar-sub', className: 'topbar__sub', text: viewSubtitle() })
  );
  bar.appendChild(titlesEl);

  const alarmBtn = createTopbarAlarmButton();
  const notifBtn = createTopbarNotifButton(navigate);
  const fluxOn = document.documentElement.getAttribute('data-flux') === '1';
  const fluxBtn = el('button', {
    type: 'button',
    'data-testid': fluxOn ? 'flux-restore-btn' : 'flux-toggle-btn',
    className: `btn btn--xs flux-btn${fluxOn ? ' btn--soft is-armed' : ''}`,
    'aria-label': fluxOn ? (isZh() ? '恢复特效' : 'Restore Effects') : (isZh() ? '省电模式' : 'Flux Mode'),
    onClick: () => withStudy((s) => s.setFluxMode?.(!fluxOn, { store: getStore(), onRefresh: () => renderShell() }))
  }, el('span', { text: fluxOn ? (isZh() ? '恢复' : 'Restore') : (isZh() ? '省电' : 'Flux') }));

  bar.appendChild(el('div', 'topbar__actions', flyBtn, modeBtn, fluxBtn, notifBtn, alarmBtn, cmdBtn, syncBtn, themeBtn));
}

function renderCurrentView(keepScroll) {
  const root = document.getElementById('view-root');
  if (!root) return;
  const sc = keepScroll ? (root.scrollTop || 0) : 0;
  const winY = keepScroll ? (globalThis.scrollY || document.documentElement?.scrollTop || 0) : 0;
  const resetTop = () => {
    root.scrollTop = 0;
    if (document.documentElement) document.documentElement.scrollTop = 0;
    if (document.body) document.body.scrollTop = 0;
    globalThis.scrollTo?.(0, 0);
  };
  if (!keepScroll) resetTop();

  if (activeScope) activeScope.dispose();
  activeScope = new ViewScope();

  const notesMode = route.view === 'notes' ? getNotesModePref() : '';
  document.body.setAttribute('data-view', route.view);
  if (notesMode) document.body.setAttribute('data-notes-mode', notesMode);
  else document.body.removeAttribute('data-notes-mode');

  // Remove old view containers while keeping #folio-stage cached if present
  for (const ch of Array.from(root.children)) {
    if (ch !== folioStageEl) root.removeChild(ch);
  }

  if (route.view === 'notes' && notesMode === 'galaxy') {
    root.className = 'main main--folio';
    if (!folioStageEl) {
      folioStageEl = el('div', { id: 'folio-stage' });
      root.appendChild(folioStageEl);
    }
    folioStageEl.inert = false;
    activateGalaxyStageShell(folioStageEl);
    return;
  }

  // Pause & hide Galaxy cleanly when in any other view or Fast List Mode
  galaxyFlightActive = false;
  if (folioStageEl) {
    folioStageEl.classList.add('folio-stage--hidden');
    folioStageEl.setAttribute('aria-hidden', 'true');
    folioStageEl.inert = true;
  }
  getChunk('notes')?.setOfficialEditorState?.(false, null);
  globalThis.__V10_VILLAGE_NOTE_DIRTY__ = false;
  getFolioHost()?.pause?.();

  root.className = 'main';
  const inner = el('div', 'main__inner');
  if (!keepScroll) inner.classList.add('is-entering');
  const ctx = {
    sub: route.sub,
    scope: activeScope,
    navigate: (v, sub) => navigate(v, sub),
    setSub: (nextSub) => { route.sub = String(nextSub || ''); },
    refreshChrome: () => { renderSidebar(); renderTopbar(); renderTabbar(); }
  };

  let viewEl;
  try {
    const map = {
      home: renderHomeView,
      today: (c) => renderStudySlot((s) => s.renderToday?.(c), c),
      tasks: (c) => renderStudySlot((s) => s.renderTasks?.(c), c),
      timetable: (c) => renderStudySlot((s) => s.renderTimetable?.(c), c),
      notes: (c) => renderFastNotesListShell(() => { setNotesModePref('galaxy'); renderShell(); }, c),
      study: (c) => renderStudySlot((s) => s.renderStudy?.(c), c),
      settings: (c) => renderStudySlot((s) => s.renderSettings?.(() => {
        renderSidebar();
        renderTopbar();
        renderTabbar();
        renderCurrentView(true);
      }, c), c)
    };
    viewEl = (map[route.view] || renderHomeView)(ctx);
  } catch (err) {
    recordCrashSeal(err, { route: route.view, type: 'view_render' });
    viewEl = el('div', { className: 'card card--pad stack', 'data-testid': 'crash-recovery-card' },
      el('div', { className: 'card__title', text: isZh() ? '页面渲染出现异常' : 'View could not render' }),
      el('p', { className: 'cmdk__meta', text: isZh() ? '本地数据安全无恙。可重新加载视图或复制诊断封签用于排查。' : 'Your local records remain safe. Reload the view or copy the local diagnostic seal.' }),
      el('div', { className: 'row row--wrap' },
        el('button', { type: 'button', className: 'btn btn--sm btn--primary', text: isZh() ? '重新加载视图' : 'Reload View', onClick: () => renderShell() }),
        el('button', {
          type: 'button',
          className: 'btn btn--sm',
          text: isZh() ? '复制诊断封签' : 'Copy Crash Seal',
          onClick: () => {
            try { globalThis.navigator?.clipboard?.writeText?.(formatDiagnosticSeal()); } catch (_) {}
            showToast(t('toast_saved'), 'ok');
          }
        })
      )
    );
  }

  inner.appendChild(viewEl);
  root.appendChild(inner);
  if (keepScroll) {
    if (sc > 0) root.scrollTop = sc;
    if (winY > 0) globalThis.scrollTo?.(0, winY);
  } else {
    resetTop();
  }
}

function syncBadge() {
  const b = document.querySelector('#sidebar .navitem[data-view="tasks"]');
  if (!b) return;
  const [n, od] = taskCounts();
  let badge = b.querySelector('.navitem__badge');
  if (n > 0) {
    if (!badge) { badge = el('span', 'navitem__badge'); b.appendChild(badge); }
    badge.className = `navitem__badge${od ? ' is-alert' : ''}`;
    badge.textContent = String(n);
  } else badge?.remove?.();
}

let ime = false;
function canRefreshView() {
  const r = document.getElementById('view-root');
  const a = document.activeElement;
  return !isDialogOpen() && !hasAnyDirtyNote() && !ime &&
    !(a && r?.contains(a) && a.matches?.('input:not([type="checkbox"]):not([type="radio"]):not([type="button"]),textarea,[contenteditable="true"]'));
}

function renderShell() {
  closePixelPopovers();
  renderSidebar();
  renderTopbar();
  renderTabbar();
  renderCurrentView();
}

function registerServiceWorker() {
  if (globalThis.__TAURI_INTERNALS__ || !('serviceWorker' in navigator)) return;
  const proto = globalThis.location?.protocol || '';
  if (proto !== 'http:' && proto !== 'https:') return;
  try {
    const sw = navigator.serviceWorker;
    const had = Boolean(sw.controller);
    let okReload = false;
    let prompted = false;
    sw.addEventListener('controllerchange', () => {
      if (had && okReload) { okReload = false; globalThis.location.reload(); }
    });
    const onWait = (reg) => {
      const w = reg?.waiting;
      if (!w || prompted) return;
      if (performance.now() < 12000 && !getFocusState()?.running && canRefreshView()) {
        okReload = true;
        w.postMessage({ type: 'SKIP_WAITING' });
        return;
      }
      prompted = true;
      showToast(t('sw_update_ready'), 'ok', {
        label: t('sw_reload_now'),
        duration: 15000,
        onClick: () => {
          getChunk('notes')?.flushInstantNotes?.();
          guardDirtyNote(() => { okReload = true; w.postMessage({ type: 'SKIP_WAITING' }); });
        }
      });
    };
    sw.register(withRelayUrl('sw.js')).then((reg) => {
      reg.update().catch(() => {});
      if (reg.waiting) onWait(reg);
      reg.addEventListener?.('updatefound', () => {
        const nw = reg.installing;
        nw?.addEventListener?.('statechange', () => {
          if (nw.state === 'installed' && sw.controller) onWait(reg);
        });
      });
    }).catch(() => {});
  } catch (_) {}
}

async function boot() {
  const store = getStore();
  const sync = getSync();
  let winMode = '';
  let winParams = null;
  try {
    winParams = new URLSearchParams(globalThis.location?.search || '');
    winMode = winParams.get('window') || '';
  } catch (_) {}

  installCompatibilityGlobals();
  const docEl = document.documentElement;
  docEl.setAttribute('data-platform', isMacOs() ? 'macos' : (isWinOs() ? 'windows' : 'linux'));
  try {
    if (globalThis.localStorage?.getItem?.('landscape.flux_mode.v1') === '1') docEl.setAttribute('data-flux', '1');
  } catch (_) {}
  if (globalThis.__TAURI_INTERNALS__) {
    docEl.setAttribute('data-tauri', '1');
    tauri('set_window_dirty', { dirty: false });
  }
  await store.hydrateAsync().catch(() => { store.init(); });
  if (winMode !== 'capture') {
    try {
      const prevLogins = Number(globalThis.localStorage?.getItem?.('landscape.login_count.v1') || '0') || 0;
      globalThis.localStorage?.setItem?.('landscape.login_count.v1', String(prevLogins + 1));
    } catch (_) {}
  }
  initPixelControls();
  initCrashSeal();
  initLang();
  initThemeWatcher();

  registerChunk('core', {
    el,
    clear,
    icon,
    createPixelIcon,
    t,
    isZh,
    showToast,
    openDialog,
    confirmDialog,
    storeRef: store,
    syncRef: sync,
    getStore,
    getSync,
    getU,
    navigate: (v, sub) => navigate(v, sub),
    refresh: () => renderShell(),
    getFocusState,
    updateAlarmBadge,
    updateNotifBadge,
    openSubjectsManager: () => withStudy((s) => s.openSubjectsManager?.(() => renderShell())),
    ensureNotesDesk: ensureNotesDeskLoaded
  });

  const finishBoot = () => {
    if (IS_RELEASE_BUILD) {
      ['Store', 'SYNC', 'U', 'UI', 'App'].forEach((k) => {
        try { if (globalThis[k] && typeof globalThis[k] === 'object') Object.freeze(globalThis[k]); } catch (_) {}
      });
    }
    globalThis.__spBooted = true;
    globalThis.__hideBoot?.();
  };

  globalThis.addEventListener?.('beforeunload', (e) => {
    const desk = getChunk('notes');
    desk?.flushInstantNotes?.();
    if (hasAnyDirtyNote()) {
      e.preventDefault();
      e.returnValue = '';
    }
  });
  globalThis.__onTauriCloseRequested = () => {
    getChunk('notes')?.flushInstantNotes?.();
    guardDirtyNote(() => tauri('force_close_window', {}));
  };

  if (winMode === 'capture') {
    const de = document.documentElement;
    [['window-mode', 'capture'], ['snow', '0'], ['seasonal', '0']].forEach(([k, v]) => de.setAttribute(`data-${k}`, v));
    ['sidebar', 'topbar', 'tabbar', 'pixel-snow-canvas'].forEach((k) => document.getElementById(k)?.remove());
    const viewRoot = document.getElementById('view-root');
    if (viewRoot) {
      clear(viewRoot);
      const qcWidget = renderOmnibarWidget({
        mode: 'capture',
        store,
        u: getU(),
        zh: isZh(),
        onCommitted: (res) => { if (!res?.stayOpen) tauri('hide_quick_capture', {}); },
        onHeightChange: (h) => tauri('resize_quick_capture', { height: h }),
        onPinChange: (pinned) => tauri('set_quick_capture_pinned', { pinned }),
        onEscape: () => tauri('hide_quick_capture', {})
      });
      const titleStrong = el('strong', { text: isZh() ? 'Vanir · 随手速记' : 'Vanir Quick Capture', 'data-tauri-drag-region': 'true' });
      const shortcutBadge = el('span', { className: 'chip mono', text: fmtShortcut(store.settings().quickCaptureShortcut) });
      const qcShell = el('div', {
        className: 'qc-win stack',
        'data-testid': 'quick-capture-window',
        style: { width: '100%', boxSizing: 'border-box', overflowX: 'hidden' }
      },
        el('div', { className: 'row row--between qc-win__head', 'data-tauri-drag-region': 'true' },
          el('div', { className: 'row', 'data-tauri-drag-region': 'true' },
            createPixelLandscapeMark(20),
            titleStrong
          ),
          shortcutBadge
        ),
        qcWidget.el
      );
      viewRoot.appendChild(qcShell);
      const syncCaptureMeta = () => {
        const st = store.settings();
        setLang(st.lang || 'en', false);
        titleStrong.textContent = isZh() ? 'Vanir · 随手速记' : 'Vanir Quick Capture';
        shortcutBadge.textContent = fmtShortcut(st.quickCaptureShortcut);
        qcWidget.refresh?.();
      };
      let syncTimer = null;
      store.on?.((evt) => {
        if (evt?.type === 'change' && evt.collection !== 'subjects' && evt.collection !== 'settings') return;
        if (syncTimer) clearTimeout(syncTimer);
        syncTimer = setTimeout(syncCaptureMeta, 50);
      });
      globalThis.__onQuickCaptureSummoned = () => {
        syncCaptureMeta();
        qcWidget.focusPreserveDraft();
      };
      qcWidget.focusPreserveDraft();
    }
    sync.init();
    ensureNlpLoaded();
    finishBoot();
    return;
  }

  // Standalone Note Window Mode (?window=note&noteId=...)
  if (winMode === 'note' && winParams?.get('noteId')) {
    document.documentElement.setAttribute('data-window-mode', 'note');
    const noteId = winParams.get('noteId');
    sync.init();
    ensureNotesDeskLoaded().then((ok) => {
      const desk = ok ? getChunk('notes') : null;
      if (desk?.openOfficialEditor) desk.openOfficialEditor({ noteId, standalone: true, allowEmpty: true });
      else document.getElementById('view-root')?.appendChild(el('button', { type: 'button', className: 'btn btn--sm btn--primary', text: t('sw_reload_now'), onClick: () => globalThis.location?.reload?.() }));
      finishBoot();
    }, () => finishBoot());
    return;
  }

  // Ensure #sidebar-scrim exists inside #app so it never outranks #sidebar's stacking context
  let scrim = document.getElementById('sidebar-scrim');
  if (!scrim) {
    scrim = el('div', { id: 'sidebar-scrim', className: 'sidebar-scrim', onClick: () => setDrawer(false) });
    (document.getElementById('app') || document.body).appendChild(scrim);
  }

  // Strip ?u= update query safely
  try {
    const here = new URL(globalThis.location.href);
    if (here.searchParams.has('u')) {
      here.searchParams.delete('u');
      globalThis.history.replaceState(null, '', here.pathname + here.search + here.hash);
    }
  } catch (_) {}

  // Parse initial route hash
  const initial = parseHash(globalThis.location.hash);
  route.view = initial.view;
  route.sub = initial.sub;

  let pendCols = null;
  let pendAll = false;
  let pendView = false;
  let queued = false;

  const flushRefresh = () => {
    queued = false;
    syncBadge();
    if (!canRefreshView()) { pendView = true; return; }
    const cols = pendAll ? null : pendCols;
    pendCols = null; pendAll = false; pendView = false;
    setLang(store.settings().lang || 'en', false);
    applyThemeAttributes();
    renderSidebar();
    renderTopbar();
    if (shouldRefreshView(route.view, cols)) renderCurrentView(true);
  };

  const queueRefresh = (cols) => {
    if (Array.isArray(cols) && cols.length) pendCols = (pendCols || []).concat(cols);
    else pendAll = true;
    if (!queued) { queued = true; queueMicrotask(flushRefresh); }
  };

  const vr = document.getElementById('view-root');
  if (vr) {
    vr.oncompositionstart = () => { ime = true; };
    vr.oncompositionend = () => { ime = false; if (pendView) setTimeout(flushRefresh, 0); };
    vr.addEventListener('focusout', () => { if (pendView) setTimeout(flushRefresh, 0); });
  }
  setOnDialogsClosed(() => { if (pendView || pendAll || pendCols) setTimeout(flushRefresh, 0); });
  subscribeFocusChange((k) => { if (k === 'complete') queueRefresh(['studySessions', 'homework', 'todos']); });

  store.on((evt) => {
    if (evt?.type === 'remote') queueRefresh(evt.collections || null);
    else if (evt?.type === 'change') {
      if (evt.collection === 'homework' || evt.collection === 'todos') syncBadge();
    } else if (evt?.type === 'reload') {
      withStudy((s) => { s.resetTodayState?.(); s.resetTasksViewState?.(); s.resetNotesFilterState?.(); });
      renderShell();
    } else if (evt?.type === 'settings') {
      setLang(store.settings().lang || 'en', false);
      applyThemeAttributes();
    }
  });

  sync.init();
  sync.on(() => renderTopbar());
  if (sync.isConfigured?.()) {
    try { sync.now(); } catch (_) {}
  }
  sync.consumePairLink?.({
    confirm: (info) => confirmDialog({
      title: t('set_pair_confirm_title'),
      message: t('set_pair_confirm_msg', { code: info.code, host: info.host }),
      confirmLabel: t('set_connect'),
      kind: 'primary'
    })
  })?.then((res) => {
    if (res?.ok) {
      showToast(t('toast_saved'), 'ok');
      renderShell();
    }
  });
  restoreFocusSession();
  initAudioUnlock();
  initAlarmEngine({ onRefresh: () => renderShell() });

  globalThis.addEventListener('hashchange', () => {
    const next = parseHash(globalThis.location.hash);
    if (hasAnyDirtyNote()) {
      try { globalThis.history.replaceState(null, '', formatHash(route.view, route.sub)); } catch (_) {}
      guardDirtyNote(() => navigate(next.view, next.sub, 'push'));
      return;
    }
    route.view = next.view;
    route.sub = next.sub;
    renderShell();
  });

  // Galaxy iframe flight state & keyboard relay
  globalThis.addEventListener?.('message', (ev) => {
    const origin = globalThis.location?.origin;
    if (ev.origin !== origin && ev.origin !== 'null') return;
    if (ev.data?.type === 'orbit-engine-state') {
      galaxyFlightActive = Boolean(ev.data.flightActive);
      syncFlyBtn();
    }
  });

  const GALAXY_KEYS = new Set(['w', 'a', 's', 'd', 'q', 'e', 'f', 'b', 'shift', 'escape', ' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright']);
  const forwardGalaxyKey = (phase, e) => {
    if (route.view !== 'notes' || getNotesModePref() !== 'galaxy' || isDialogOpen() || e.metaKey || e.ctrlKey || e.altKey) return;
    const tgt = e.target;
    if (tgt?.isContentEditable || tgt?.closest?.('input,textarea,select,[contenteditable="true"],[contenteditable=""]')) return;
    const kl = String(e.key || '').toLowerCase();
    if (!GALAXY_KEYS.has(kl)) return;
    if (galaxyFlightActive && (kl === ' ' || kl.startsWith('arrow'))) e.preventDefault();
    postGalaxyMessage({ type: 'orbit-key', phase, key: e.key });
  };

  // Global keyboard shortcuts (⌘K / Ctrl+K for Command Palette)
  globalThis.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      openCommandPaletteLazy((v, sub) => navigate(v, sub));
      return;
    }
    forwardGalaxyKey('down', e);
  });
  globalThis.addEventListener('keyup', (e) => forwardGalaxyKey('up', e));

  if (IS_RELEASE_BUILD && globalThis.__TAURI_INTERNALS__) {
    globalThis.addEventListener?.('contextmenu', (e) => {
      if (!e?.target?.closest?.('input, textarea, [contenteditable]')) {
        e.preventDefault();
      }
    });
  }

  renderShell();
  const obWait = maybeLaunchOnboardingLazy({ navigate: (v, sub) => navigate(v, sub), refresh: () => renderShell() });
  if (obWait && typeof obWait.then === 'function') obWait.then(finishBoot, finishBoot);
  else finishBoot();

  hydrateAmbientStudy();
  withStudy((s) => { s.recordUsageHeartbeat?.(); s.startUsageTracker?.(); });
  try {
    if (globalThis.localStorage?.getItem?.('sp.v10.instant_notes.v1')?.includes('"open":true')) ensureNotesDeskLoaded();
  } catch (_) {}

  const scPref = store.settings().quickCaptureShortcut;
  const defSc = isMacOs() ? 'Alt+Space' : 'CmdOrCtrl+Shift+Space';
  if (globalThis.__TAURI_INTERNALS__?.invoke && scPref !== undefined && scPref !== defSc) {
    tauri('configure_quick_capture_shortcut', { accelerator: scPref || null });
  }

  registerServiceWorker();
  scheduleIdlePreload();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}
