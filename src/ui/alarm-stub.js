/**
 * @fileoverview Lightweight Core Alarm Topbar Trigger, Ticker & Lazy Loader (`alarm-stub.js`).
 * Keeps full modal/ringing UI (`alarm-ui.js`, ~5.1KB gz) inside `dist/study.js`.
 */
import { el } from './dom.js';
import { createPixelIcon } from './pixel-icons.js';
import { isZh, t } from '../core/i18n.js';
import { getStore } from '../core/env.js';
import { getChunk } from '../core/chunks.js';
import { ensureStudyLoaded, withStudy } from '../core/loader.js';
import { initAudioUnlock } from '../core/audio-stub.js';

let pollTimer = 0;
let storeUnsub = null;

function formatCountdownBadge(alarm, study, now = new Date()) {
  if (!alarm) return '';
  const mins = Math.max(0, Math.round(((alarm.triggerAt || 0) - now.getTime()) / 60000));
  const todayKey = study?.formatDayKeyLocal?.(now) || '';
  if (alarm.dayKey && todayKey && alarm.dayKey !== todayKey) return isZh() ? '明日' : 'Tmrw';
  if (mins <= 1) return isZh() ? '即将' : 'Now';
  if (mins < 60) return `${mins}m`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m ? `${h}h${m}m` : `${h}h`;
}

export function openAlarmPanelLazy() {
  initAudioUnlock();
  return withStudy((s) => Boolean(s.openAlarmPanel?.()));
}

export function showRingingAlarmLazy(alarm, options = {}) {
  return withStudy((s) => s.showRingingAlarm?.(alarm, options) || null);
}

export function openNotificationCenterLazy(navigate) {
  initAudioUnlock();
  return withStudy((s) => Boolean(s.toggleNotificationCenter?.(navigate)));
}

export function updateNotifBadge() {
  const btn = globalThis.document?.getElementById('notif-btn');
  if (!btn) return;
  const badge = btn.querySelector('[data-testid="notif-badge"]');
  if (!badge) return;
  const count = getChunk('study')?.getUnreadNotificationCount?.() || 0;
  badge.hidden = count <= 0;
  badge.textContent = count > 9 ? '9+' : (count > 0 ? String(count) : '');
  btn.classList.toggle('is-armed', count > 0);
}

export function createTopbarNotifButton(navigate) {
  const count = getChunk('study')?.getUnreadNotificationCount?.() || 0;
  const badge = el('span', {
    className: 'notif-badge mono',
    'data-testid': 'notif-badge',
    hidden: count <= 0,
    text: count > 9 ? '9+' : (count > 0 ? String(count) : '')
  });
  return el('button', {
    type: 'button',
    id: 'notif-btn',
    'data-testid': 'notif-center-btn',
    className: `iconbtn notif-topbtn${count > 0 ? ' is-armed' : ''}`,
    'aria-label': isZh() ? '通知中心' : 'Notifications',
    title: isZh() ? '通知中心' : 'Notification Center',
    onClick: () => openNotificationCenterLazy(navigate)
  }, createPixelIcon('notifBell', 16), badge);
}

/**
 * Update the topbar `#alarm-btn` countdown badge in place without rebuilding `#topbar`.
 */
export function updateAlarmBadge() {
  const study = getChunk('study');
  const now = new Date();
  study?.syncOverdueNotifications?.(now);
  updateNotifBadge();
  const btn = globalThis.document?.getElementById('alarm-btn');
  if (!btn) return;
  const badge = btn.querySelector('[data-testid="alarm-badge"]');
  const next = study?.getNextUpcomingAlarm?.(now) || null;
  if (!badge) return;
  if (!next) {
    badge.hidden = true;
    badge.textContent = '';
    btn.classList.remove('is-alarm-hot');
    btn.setAttribute('data-tip', t('alarm_title'));
    return;
  }
  const showQuick = next.minsUntil <= 90 || next.category === 'icta_eve' || next.category === 'icta_day';
  badge.hidden = !showQuick;
  badge.textContent = showQuick ? formatCountdownBadge(next, study, now) : '';
  btn.classList.toggle('is-alarm-hot', next.minsUntil <= 30);
  btn.setAttribute('data-tip', `${next.time} · ${next.shortTitle || next.title}`);
}

export function createTopbarAlarmButton() {
  const study = getChunk('study');
  const now = new Date();
  const badge = el('span', { className: 'alarm-badge mono', 'data-testid': 'alarm-badge', hidden: true });
  const next = study?.getNextUpcomingAlarm?.(now) || null;
  const hot = Boolean(next && next.minsUntil <= 30);
  if (next) {
    const showQuick = next.minsUntil <= 90 || next.category === 'icta_eve' || next.category === 'icta_day';
    if (showQuick) {
      badge.hidden = false;
      badge.textContent = formatCountdownBadge(next, study, now);
    }
  }
  return el('button', {
    type: 'button',
    id: 'alarm-btn',
    'data-testid': 'alarm-btn',
    className: `iconbtn alarm-topbtn${hot ? ' is-alarm-hot is-armed' : ''}`,
    'aria-label': t('alarm_title'),
    title: next ? `${next.time} · ${next.shortTitle || next.title}` : t('alarm_title'),
    onClick: () => openAlarmPanelLazy()
  }, createPixelIcon('alarm', 12), badge);
}

export function initAlarmEngine() {
  destroyAlarmEngine();
  initAudioUnlock();

  const tick = () => {
    updateAlarmBadge();
    const due = getChunk('study')?.checkDueAlarms?.(new Date()) || [];
    if (due.length) {
      showRingingAlarmLazy(due[0]);
    }
  };

  tick();
  withStudy(() => tick());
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
