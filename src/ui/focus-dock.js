/**
 * @fileoverview Persistent Mini Focus Dock (#focus-dock) with optional
 * 10-second calm Breathing Micro-Ritual before starting deep work.
 */
import { clear, el } from './dom.js';
import { icon } from './icons.js';
import { t } from '../core/i18n.js';
import { getStore, getU } from '../core/env.js';
import { showToast } from './toast.js';
import { setTaskDone } from '../core/tasks.js';
import { mountNpcPerchLazy } from './ambient-bridge.js';
import { playSuccessChime } from '../core/audio-stub.js';

const SS_KEY = 'sp.v10.focus';
const FOCUS_BOOST_MS = 5000;

const state = {
  /** @type {any | null} */
  task: null,
  totalSec: 1500,
  remainSec: 1500,
  running: false,
  breathingSec: 0,
  /** @type {number} */
  endAt: 0,
  /** @type {number} */
  breathEndAt: 0,
  /** @type {ReturnType<typeof setInterval> | null} */
  timerId: null,
  /** @type {ReturnType<typeof setTimeout> | null} */
  boostTimerId: null,
  /** @type {HTMLElement | null} */
  boostEl: null,
  /** @type {HTMLElement | null} */
  dockEl: null,
  /** @type {HTMLElement | null} */
  timeEl: null,
  /** @type {HTMLElement | null} */
  toggleBtn: null,
  /** @type {HTMLElement | null} */
  titleEl: null,
  /** @type {HTMLElement | null} */
  dotEl: null,
  /** @type {SVGElement | null} */
  spinEl: null
};

let legacyUnsub = null;
const subs = new Set();
let visBound = false;

function notifyFocus(kind = 'tick') {
  for (const fn of subs) {
    try { fn(kind); } catch (_) {}
  }
}

function persistSession() {
  try {
    if (!state.task) {
      globalThis.sessionStorage?.removeItem(SS_KEY);
      return;
    }
    globalThis.sessionStorage?.setItem(SS_KEY, JSON.stringify({
      task: state.task,
      totalSec: state.totalSec,
      remainSec: state.remainSec,
      running: state.running,
      breathingSec: state.breathingSec,
      endAt: state.endAt,
      breathEndAt: state.breathEndAt
    }));
  } catch (_) {}
}

export function syncFromClock() {
  if (!state.running || !state.task) return;
  const now = Date.now();
  if (state.breathingSec > 0 && state.breathEndAt > 0) {
    const remBreath = Math.ceil((state.breathEndAt - now) / 1000);
    if (remBreath > 0) {
      state.breathingSec = remBreath;
    } else {
      const spillover = Math.max(0, Math.floor((now - state.breathEndAt) / 1000));
      state.breathingSec = 0;
      state.breathEndAt = 0;
      state.endAt = now + Math.max(0, state.remainSec - spillover) * 1000;
      state.remainSec = Math.max(0, Math.ceil((state.endAt - now) / 1000));
    }
  } else if (state.endAt > 0) {
    state.remainSec = Math.max(0, Math.ceil((state.endAt - now) / 1000));
  }

  if (state.breathingSec === 0 && state.remainSec === 0) {
    state.running = false;
    state.endAt = 0;
    stopInterval();
    persistSession();
    playSuccessChime();
    showToast(t('focus_finished', { title: state.task.title || t('focus_btn') }), 'ok');
  }
}

function bindVisibilitySync() {
  if (visBound) return;
  visBound = true;
  globalThis.document?.addEventListener?.('visibilitychange', () => {
    if (globalThis.document?.visibilityState === 'visible' && state.running && state.task) {
      syncFromClock();
      if (state.dockEl) updateDockDom();
      notifyFocus('tick');
    }
  });
}

export function restoreFocusSession() {
  bindVisibilitySync();
  if (state.task) return false;
  try {
    const raw = globalThis.sessionStorage?.getItem(SS_KEY);
    if (!raw) return false;
    const saved = JSON.parse(raw);
    if (!saved || !saved.task) return false;
    state.task = saved.task;
    state.totalSec = Math.max(60, Number(saved.totalSec) || 1500);
    state.remainSec = Math.max(0, Number(saved.remainSec) ?? state.totalSec);
    state.breathingSec = Math.max(0, Number(saved.breathingSec) || 0);
    state.endAt = Number(saved.endAt) || 0;
    state.breathEndAt = Number(saved.breathEndAt) || 0;
    state.running = Boolean(saved.running);
    if (state.running) {
      syncFromClock();
      renderDock();
      if (state.running) ensureTicking();
    } else {
      renderDock();
    }
    return true;
  } catch (_) {
    return false;
  }
}

export function subscribeFocusChange(fn) {
  if (typeof fn !== 'function') return () => {};
  subs.add(fn);
  return () => subs.delete(fn);
}

export function setFocusChangeHandler(cb) {
  legacyUnsub?.();
  legacyUnsub = typeof cb === 'function' ? subscribeFocusChange(cb) : null;
}

export function getFocusSnapshot() {
  return {
    task: state.task,
    totalSec: state.totalSec,
    remainSec: state.remainSec,
    running: state.running,
    breathingSec: state.breathingSec
  };
}

export function fmtTimer(sec) {
  const s = Math.max(0, Math.floor(sec || 0));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

function stopInterval() {
  if (state.timerId) {
    clearInterval(state.timerId);
    state.timerId = null;
  }
}

function setFocusBoost(on) {
  if (state.boostTimerId) { clearTimeout(state.boostTimerId); state.boostTimerId = null; }
  const doc = globalThis.document;
  doc?.documentElement?.[on ? 'setAttribute' : 'removeAttribute']?.('data-focus-boost', '1');
  if (state.boostEl?.parentNode) state.boostEl.parentNode.removeChild(state.boostEl);
  state.boostEl = null;
  if (!on || !doc?.body) return;
  state.boostEl = el('div', { id: 'focus-boost-fx', className: 'focus-boost-fx', 'data-testid': 'focus-boost-fx', 'aria-hidden': 'true' });
  doc.body.appendChild(state.boostEl);
  state.boostTimerId = setTimeout(() => setFocusBoost(false), FOCUS_BOOST_MS);
}

export function stopFocusSession(notifyKind = 'stop') {
  stopInterval();
  setFocusBoost(false);
  state.task = null;
  state.running = false;
  state.breathingSec = 0;
  state.endAt = 0;
  state.breathEndAt = 0;
  persistSession();
  if (state.dockEl?.parentNode) state.dockEl.parentNode.removeChild(state.dockEl);
  state.dockEl = null;
  state.spinEl = null;
  document.body?.removeAttribute('data-focus-open');
  if (notifyKind) notifyFocus(notifyKind);
}

export function toggleFocusRunning() {
  if (!state.task) return;
  const now = Date.now();
  if (state.running) syncFromClock();
  if (state.breathingSec > 0) {
    state.breathingSec = 0;
    state.breathEndAt = 0;
    state.running = true;
    state.endAt = now + state.remainSec * 1000;
  } else {
    if (!state.running && state.remainSec <= 0) state.remainSec = state.totalSec;
    state.running = !state.running;
    state.endAt = state.running ? now + state.remainSec * 1000 : 0;
  }
  persistSession();
  if (state.running) ensureTicking();
  else stopInterval();
  renderDock();
  notifyFocus('toggle');
}

export function completeFocusSession() {
  const task = state.task;
  if (!task) return;
  syncFromClock();
  const store = getStore();
  const u = getU();
  const elapsedSec = Math.max(0, state.totalSec - state.remainSec);
  const elapsedMin = Math.max(1, Math.round(elapsedSec / 60));

  store.add('studySessions', {
    subjectId: task.subjectId || '',
    minutes: elapsedMin,
    date: u.today(),
    note: task.title || '',
    createdAt: new Date().toISOString()
  });

  if (task.id && task.kind !== 'free') {
    const col = task.kind === 'todo' ? 'todos' : 'homework';
    const raw = store.get(col, task.id);
    if (raw) {
      setTaskDone({ id: task.id, kind: task.kind, raw }, true, { store });
    }
  }

  const label = task.title || t('focus_btn');
  stopFocusSession('');
  notifyFocus('complete');
  globalThis.__notifyStudyValley?.('milestone');
  showToast(t('focus_logged', { m: elapsedMin, title: label }), 'ok');
}

function ensureTicking() {
  stopInterval();
  bindVisibilitySync();
  state.timerId = setInterval(() => {
    if (!state.running || !state.task) return;
    syncFromClock();
    if (state.dockEl) updateDockDom();
    notifyFocus('tick');
  }, 1000);
}

function breathLabel(sec) {
  if (sec >= 7) return t('breath_inhale');
  if (sec >= 5) return t('breath_hold');
  return t('breath_exhale');
}

function updateDockDom() {
  if (!state.dockEl || !state.task) return;
  const store = getStore();
  state.dockEl.setAttribute('data-breathing', state.breathingSec > 0 ? '1' : '0');
  state.dockEl.setAttribute('data-running', state.running ? '1' : '0');
  state.dotEl.style.background = state.task.subjectId && store?.subjectColor
    ? store.subjectColor(state.task.subjectId)
    : 'var(--accent)';

  clear(state.toggleBtn);
  if (state.breathingSec > 0) {
    state.titleEl.textContent = breathLabel(state.breathingSec);
    state.timeEl.textContent = `${state.breathingSec}s`;
    state.toggleBtn.textContent = t('breath_skip');
    state.toggleBtn.setAttribute('aria-label', t('breath_skip'));
    state.toggleBtn.setAttribute('title', t('breath_skip'));
  } else {
    state.titleEl.textContent = state.task.title || t('focus_btn');
    state.timeEl.textContent = fmtTimer(state.remainSec);
    const lbl = state.running ? t('focus_pause') : t('focus_resume');
    state.toggleBtn.appendChild(icon(state.running ? 'pause' : 'play', 15));
    state.toggleBtn.setAttribute('aria-label', lbl);
    state.toggleBtn.setAttribute('title', lbl);
  }
}

function renderDock() {
  if (!state.task) return;
  if (!state.dockEl) {
    state.dotEl = el('span', 'focusdock__dot');
    state.spinEl = icon('progressRing', 18);
    state.spinEl.setAttribute('data-testid', 'focus-dock-spinner');
    state.titleEl = el('span', 'focusdock__title');
    state.timeEl = el('span', 'focusdock__time');

    state.toggleBtn = el('button', {
      type: 'button',
      className: 'btn btn--sm',
      onClick: () => toggleFocusRunning()
    });
    const doneBtn = el('button', {
      type: 'button',
      className: 'btn btn--sm btn--primary',
      'aria-label': t('focus_done'),
      title: t('focus_done'),
      onClick: () => completeFocusSession()
    }, icon('check', 15));
    const closeBtn = el('button', {
      type: 'button',
      className: 'btn btn--sm btn--ghost',
      'aria-label': t('close'),
      title: t('close'),
      onClick: () => stopFocusSession()
    }, icon('close', 15));

    state.dockEl = el('div', {
      id: 'focus-dock',
      className: 'focusdock',
      role: 'region',
      'aria-label': t('focus_btn')
    },
    el('div', 'focusdock__info', state.dotEl, state.spinEl, state.titleEl, state.timeEl),
    el('div', 'focusdock__actions', state.toggleBtn, doneBtn, closeBtn));

    mountNpcPerchLazy(state.dockEl, { character: 'milo', slot: 'focus' });
    document.body.appendChild(state.dockEl);
  }
  document.body?.setAttribute('data-focus-open', '1');
  updateDockDom();
}

/**
 * Start a task-bound (or freeform) Focus session with optional 10s breathing ritual.
 * @param {{ id: string, kind: 'homework'|'todo'|'free', title: string, subjectId?: string, estMinutes?: number, withBreath?: boolean }} task
 */
export function startFocusTask(task) {
  if (!task) return;
  const mins = Math.max(5, Math.min(90, Math.round(Number(task.estMinutes) || 25)));
  const now = Date.now();
  state.task = {
    id: task.id || 'free',
    kind: task.kind || 'homework',
    title: String(task.title || t('focus_btn')),
    subjectId: task.subjectId || '',
    estMinutes: mins
  };
  state.totalSec = mins * 60;
  state.remainSec = state.totalSec;
  state.breathingSec = task.withBreath ? 10 : 0;
  state.breathEndAt = state.breathingSec ? now + state.breathingSec * 1000 : 0;
  state.endAt = state.breathingSec ? 0 : now + state.remainSec * 1000;
  state.running = true;
  persistSession();
  renderDock();
  ensureTicking();
  setFocusBoost(true);
  notifyFocus('start');
}

export function getFocusState() {
  return {
    active: Boolean(state.task),
    running: Boolean(state.running),
    boostActive: Boolean(state.boostTimerId),
    title: state.task?.title || '',
    totalSec: state.totalSec,
    remainSec: state.remainSec,
    elapsedMin: Math.max(0, Math.floor((state.totalSec - state.remainSec) / 60))
  };
}
