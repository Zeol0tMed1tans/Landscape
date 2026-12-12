/**
 * @fileoverview Lightweight Core Alarm Topbar Trigger, Ticker & Lazy Loader (`alarm-stub.js`).
 * Keeps full modal/ringing UI (`alarm-ui.js`, ~5.1KB gz) inside `dist/study.js`.
 */
import { el } from './dom.js';
import { createPixelIcon } from './pixel-icons.js';
import { isZh, t } from '../core/i18n.js';
import { getStore } from '../core/env.js';
import { getChunk } from '../core/chunks.js';
import { ensureStudyLoaded } from '../core/loader.js';
import { initAudioUnlock } from '../core/audio.js';
import { checkDueAlarms, formatDayKeyLocal, getNextUpcomingAlarm } from '../core/alarms.js';

let pollTimer = 0;
let storeUnsub = null;
let onGlobalRefresh = null;

function formatCountdownBadge(alarm, now = new Date()) {
  if (!alarm) return '';
  const mins = Math.max(0, Math.round(((alarm.triggerAt || 0) - now.getTime()) / 60000));
  if (alarm.dayKey && alarm.dayKey !== formatDayKeyLocal(now)) return isZh() ? '明日' : 'Tmrw';
  if (mins <= 1) return isZh() ? '即将' : 'Now';
  if (mins < 60) return `${mins}m`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m ? `${h}h${m}m` : `${h}h`;
}

export function openAlarmPanelLazy() {
  initAudioUnlock();
  const study = getChunk('study');
  if (study?.openAlarmPanel) {
    study.openAlarmPanel();
    return Promise.resolve(true);
  }
  return ensureStudyLoaded().then((ok) => {
    if (ok) getChunk('study')?.openAlarmPanel?.();
    return Boolean(ok);
  });
}

export function showRingingAlarmLazy(alarm, options = {}) {
  const study = getChunk('study');
  if (study?.showRingingAlarm) return Promise.resolve(study.showRingingAlarm(alarm, options));
  return ensureStudyLoaded().then((ok) => {
    if (ok) return getChunk('study')?.showRingingAlarm?.(alarm, options) || null;
    return null;
  });
}

/**
 * Update the topbar `#alarm-btn` countdown badge in place without rebuilding `#topbar`.
 */
export function updateAlarmBadge() {
  const btn = globalThis.document?.getElementById('alarm-btn');
  if (!btn) return;
  const badge = btn.querySelector('[data-testid="alarm-badge"]');
  const next = getNextUpcomingAlarm(new Date());
  if (!badge) return;
  if (!next) {
    badge.hidden = true;
    badge.textContent = '';
    btn.classList.remove('is-alarm-hot');
    btn.title = t('alarm_title');
    return;
  }
  const showQuick = next.minsUntil <= 90 || next.category === 'icta_eve' || next.category === 'icta_day';
  badge.hidden = !showQuick;
  badge.textContent = showQuick ? formatCountdownBadge(next) : '';
  btn.classList.toggle('is-alarm-hot', next.minsUntil <= 30);
  btn.title = `${next.time} · ${next.shortTitle || next.title}`;
}

export function createTopbarAlarmButton() {
  const badge = el('span', { className: 'alarm-badge mono', 'data-testid': 'alarm-badge', hidden: true });
  const next = getNextUpcomingAlarm(new Date());
  const hot = Boolean(next && next.minsUntil <= 30);
  if (next) {
    const showQuick = next.minsUntil <= 90 || next.category === 'icta_eve' || next.category === 'icta_day';
    if (showQuick) {
      badge.hidden = false;
      badge.textContent = formatCountdownBadge(next);
    }
  }
  return el('button', {
    type: 'button',
    id: 'alarm-btn',
    'data-testid': 'alarm-btn',
    className: `iconbtn iconbtn--bordered alarm-topbtn${hot ? ' is-alarm-hot' : ''}`,
    'aria-label': t('alarm_title'),
    title: next ? `${next.time} · ${next.shortTitle || next.title}` : t('alarm_title'),
    onClick: () => openAlarmPanelLazy()
  }, createPixelIcon('alarm', 16), badge);
}

export function initAlarmEngine(options = {}) {
  destroyAlarmEngine();
  onGlobalRefresh = options.onRefresh || null;
  initAudioUnlock();

  const tick = () => {
    updateAlarmBadge();
    const due = checkDueAlarms(new Date());
    if (due.length) {
      showRingingAlarmLazy(due[0]);
    }
  };

  tick();
  if (typeof globalThis.setInterval === 'function') {
    pollTimer = setInterval(tick, 15000);
  }
  const stRef = getStore();
  if (typeof stRef?.on === 'function') {
    storeUnsub = stRef.on(() => updateAlarmBadge());
  }
}

export function destroyAlarmEngine() {
  if (pollTimer) {
    clearInterval(pollTimer);
    pollTimer = 0;
  }
  if (typeof storeUnsub === 'function') {
    try { storeUnsub(); } catch (_) {}
    storeUnsub = null;
  }
  try {
    getChunk('study')?.closeRingingAlarm?.();
  } catch (_) {}
}

export function triggerAlarmGlobalRefresh() {
  onGlobalRefresh?.();
}
