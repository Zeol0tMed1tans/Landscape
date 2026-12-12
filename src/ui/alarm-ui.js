/**
 * @fileoverview Apple-Clock-Simple x 16-Bit Pixel Alarm UI & Triple-Channel Delivery.
 * Renders topbar alarm badge, Apple-clean Synced + Custom Alarm manager,
 * 4-control Add/Edit sheet, and guaranteed Pop-up + OS Notification + Web Audio twin-bell chime.
 */
import { clear, el } from './dom.js';
import { createPixelIcon } from './pixel-icons.js';
import { openDialog } from './dialog.js';
import { showToast } from './toast.js';
import { isZh, t } from '../core/i18n.js';
import { getStore } from '../core/env.js';
import { getChunk } from '../core/chunks.js';
import { initAudioUnlock, playAlarmChime } from '../core/audio.js';
import {
  checkDueAlarms,
  completeAlarmTask,
  deleteCustomAlarm,
  dismissAlarm,
  formatDayKeyLocal,
  getAlarmPrefs,
  getAllArmedAlarms,
  getNextUpcomingAlarm,
  saveCustomAlarm,
  snoozeAlarm,
  toggleCustomAlarm,
  toggleSyncedAlarmMute
} from '../core/alarms.js';

let chimeTimer = 0;
let chimeStopAt = 0;
let pollTimer = 0;
let ringTimer = 0;
let activeRingOverlay = null;
let storeUnsub = null;
let onGlobalRefresh = null;

export function startPixelChime() {
  stopPixelChime();
  const prefs = getAlarmPrefs();
  if (!prefs.sound) return false;
  playAlarmChime();
  chimeStopAt = Date.now() + 60000;
  chimeTimer = setInterval(() => {
    if (Date.now() >= chimeStopAt) {
      stopPixelChime();
      return;
    }
    playAlarmChime();
  }, 2200);
  return true;
}

export function stopPixelChime() {
  if (chimeTimer) {
    clearInterval(chimeTimer);
    chimeTimer = 0;
  }
}

function sendOsNotification(alarm, onFocusClick) {
  try {
    const N = globalThis.Notification;
    if (typeof N !== 'function' || N.permission !== 'granted') return false;
    const n = new N(alarm.shortTitle || alarm.title || 'Landscape Alarm', {
      body: alarm.title || alarm.meta || '',
      tag: alarm.occurrenceKey || alarm.id || 'sp-alarm',
      requireInteraction: true,
      icon: 'icons/icon-192.png'
    });
    n.onclick = () => {
      try { globalThis.focus?.(); } catch (_) {}
      try { onFocusClick?.(); } catch (_) {}
      try { n.close?.(); } catch (_) {}
    };
    return true;
  } catch (_) {
    return false;
  }
}

function maybeRequestNotifications() {
  try {
    const N = globalThis.Notification;
    if (typeof N === 'function' && N.permission === 'default' && typeof N.requestPermission === 'function') {
      return N.requestPermission().catch(() => 'default');
    }
  } catch (_) {}
  return Promise.resolve('unsupported');
}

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

function renderPixelSwitch(checked, label, onToggle) {
  const sw = el('button', {
    type: 'button',
    role: 'switch',
    'aria-checked': String(Boolean(checked)),
    'aria-label': label,
    className: `px-switch${checked ? ' is-on' : ''}`,
    onClick: (e) => {
      e.stopPropagation();
      onToggle(!checked);
    }
  }, el('span', 'px-switch__knob'));
  return sw;
}

export function closeRingingAlarm() {
  stopPixelChime();
  if (ringTimer) {
    clearInterval(ringTimer);
    ringTimer = 0;
  }
  if (activeRingOverlay) {
    activeRingOverlay.remove?.();
    activeRingOverlay = null;
  }
}

/**
 * Show the triple-channel ringing alert popup (`data-testid="alarm-ring-popup"`),
 * start the repeating 16-bit twin-bell chime, and emit OS Notification if permitted.
 */
export function showRingingAlarm(alarm, options = {}) {
  const doc = globalThis.document;
  if (!alarm || !doc?.body) return null;
  closeRingingAlarm();

  try { globalThis.focus?.(); } catch (_) {}
  startPixelChime();
  if (!options.skipOsNotify) {
    sendOsNotification(alarm);
  }

  let ringFlip = false;
  const bellWrap = el('div', { className: 'alarm-ring__bell' }, createPixelIcon('alarmRing', 44));
  const snoozeBtn = el('button', {
    type: 'button',
    className: 'btn btn--primary',
    'data-testid': 'alarm-snooze-btn',
    text: t('alarm_snooze'),
    onClick: () => {
      snoozeAlarm(alarm, 5);
      closeRingingAlarm();
      updateAlarmBadge();
      showToast(`${t('alarm_snooze')} (${alarm.time})`, 'ok');
    }
  });
  const stopBtn = el('button', {
    type: 'button',
    className: 'btn btn--soft',
    'data-testid': 'alarm-stop-btn',
    text: t('alarm_stop'),
    onClick: () => {
      dismissAlarm(alarm.occurrenceKey);
      closeRingingAlarm();
      updateAlarmBadge();
    }
  });
  const handInBtn = alarm.taskRef
    ? el('button', {
        type: 'button',
        className: 'btn btn--primary',
        'data-testid': 'alarm-handin-btn',
        text: t('alarm_hand_in_done'),
        onClick: () => {
          completeAlarmTask(alarm);
          closeRingingAlarm();
          updateAlarmBadge();
          getChunk('core')?.updateAlarmBadge?.();
          onGlobalRefresh?.();
          getChunk('core')?.refresh?.();
          showToast(t('toast_saved'), 'ok');
        }
      })
    : null;

  const overlay = el('div', {
    className: 'alarm-ring-overlay',
    role: 'alertdialog',
    'aria-modal': 'true',
    'data-testid': 'alarm-ring-popup'
  },
  el('div', 'card card--pad alarm-ring-card',
    bellWrap,
    el('div', { className: 'alarm-ring__time mono', text: alarm.time || '--:--' }),
    el('div', { className: 'alarm-ring__title', text: alarm.shortTitle || alarm.title || t('alarm_title') }),
    el('div', { className: 'alarm-ring__meta', text: alarm.title || alarm.meta || '' }),
    el('div', 'row row--center row--wrap', handInBtn, snoozeBtn, stopBtn)
  ));

  doc.body.appendChild(overlay);
  activeRingOverlay = overlay;

  if (typeof globalThis.setInterval === 'function' && !options.staticPreview) {
    ringTimer = setInterval(() => {
      if (!overlay.isConnected) {
        closeRingingAlarm();
        return;
      }
      ringFlip = !ringFlip;
      clear(bellWrap);
      bellWrap.appendChild(createPixelIcon(ringFlip ? 'alarmRing' : 'alarm', 44));
    }, 160);
  }

  return overlay;
}

function openAlarmEditor(existing, onDone) {
  const store = getStore();
  const subjects = store?.activeSubjects?.() || [];
  const dayNames = isZh()
    ? ['一', '二', '三', '四', '五', '六', '日']
    : ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

  const timeInp = el('input', {
    type: 'time',
    className: 'input',
    value: existing?.time || '07:30'
  });
  const labelInp = el('input', {
    type: 'text',
    className: 'input',
    value: existing?.label || '',
    placeholder: t('alarm_label_ph')
  });
  let selectedDays = new Set(Array.isArray(existing?.days) ? existing.days : [0, 1, 2, 3, 4]);
  const dayBtns = dayNames.map((nm, idx) => {
    const b = el('button', {
      type: 'button',
      className: `chip${selectedDays.has(idx) ? ' is-active' : ''}`,
      text: nm,
      onClick: () => {
        if (selectedDays.has(idx)) selectedDays.delete(idx);
        else selectedDays.add(idx);
        b.classList.toggle('is-active', selectedDays.has(idx));
      }
    });
    return b;
  });

  const subjSel = el('select', 'select',
    el('option', { value: '', text: t('alarm_none_link') }),
    ...subjects.map((s) => el('option', { value: s.id, text: store.subjectName(s.id) }))
  );
  subjSel.value = existing?.subjectId || '';

  const actions = [];
  if (existing?.id) {
    actions.push({
      label: t('alarm_delete'),
      kind: 'danger',
      apart: true,
      onClick: () => {
        deleteCustomAlarm(existing.id);
        updateAlarmBadge();
        onDone?.();
      }
    });
  }
  actions.push({ label: t('cancel') });
  actions.push({
    label: t('alarm_save'),
    kind: 'primary',
    submit: true,
    onClick: () => {
      if (!timeInp.value) return false;
      maybeRequestNotifications();
      saveCustomAlarm({
        id: existing?.id,
        time: timeInp.value,
        label: labelInp.value.trim() || t('alarm_title'),
        days: Array.from(selectedDays).sort(),
        subjectId: subjSel.value || '',
        enabled: true
      });
      updateAlarmBadge();
      showToast(t('toast_saved'), 'ok');
      onDone?.();
      return true;
    }
  });

  openDialog({
    title: existing ? t('edit') : t('alarm_add'),
    size: 'sm',
    body: el('div', 'formgrid',
      el('label', 'field', el('span', { className: 'field__label', text: t('alarm_time_label') }), timeInp),
      el('label', 'field', el('span', { className: 'field__label', text: t('alarm_link_label') }), subjSel),
      el('label', 'field field--wide', el('span', { className: 'field__label', text: t('title_label') }), labelInp),
      el('div', 'field field--wide',
        el('span', { className: 'field__label', text: t('alarm_days_label') }),
        el('div', 'chips', ...dayBtns)
      )
    ),
    actions
  });
}

/**
 * Open the Apple-Clock-Simple x 16-Bit Pixel Alarm & Study Bell manager modal.
 */
export function openAlarmPanel() {
  initAudioUnlock();
  const body = el('div', { className: 'stack', 'data-testid': 'alarm-panel' });

  const renderPanel = () => {
    clear(body);
    const prefs = getAlarmPrefs();
    const now = new Date();
    const { synced, custom } = getAllArmedAlarms(now);
    const notifPerm = typeof globalThis.Notification === 'function' ? globalThis.Notification.permission : 'unsupported';

    // Top Summary Strip
    const addBtn = el('button', {
      type: 'button',
      className: 'btn btn--xs btn--primary',
      'data-testid': 'alarm-add-btn',
      text: t('alarm_add'),
      onClick: () => openAlarmEditor(null, renderPanel)
    });
    const testBtn = el('button', {
      type: 'button',
      className: 'btn btn--xs btn--soft',
      'data-testid': 'alarm-test-btn',
      text: t('alarm_test'),
      onClick: () => {
        maybeRequestNotifications();
        const sample = synced.find((x) => x.enabled) || {
          id: 'preview',
          time: `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`,
          shortTitle: isZh() ? '学习闹钟预览' : 'Study Bell Preview',
          title: isZh()
            ? `课前 ${prefs.hwLeadMins}m 自动提醒作业上交与测验`
            : `Auto-synced ${prefs.hwLeadMins}m before class · ICTA & Hand-Ins ready`,
          occurrenceKey: `preview@${Date.now()}`
        };
        showRingingAlarm(sample, { skipOsNotify: notifPerm !== 'granted' });
      }
    });
    const notifBtn = notifPerm === 'default'
      ? el('button', {
          type: 'button',
          className: 'chip',
          text: t('alarm_notif_enable'),
          onClick: () => maybeRequestNotifications().then(() => renderPanel())
        })
      : (notifPerm === 'granted' ? el('span', { className: 'chip is-active', text: t('alarm_notif_on') }) : null);

    body.appendChild(el('div', 'row row--between row--wrap',
      el('div', { className: 'cmdk__meta', text: `${t('alarm_lead_label')}: ${prefs.hwLeadMins}m · ${t('alarm_icta_eve_label')}: ${prefs.ictaEveTime}` }),
      el('div', 'row', notifBtn, testBtn, addBtn)
    ));

    // Section 1: Live Academic Synced Study Bells
    body.appendChild(el('div', { className: 'field__label', text: `${t('alarm_synced_head')} (${synced.length})` }));
    if (!synced.length) {
      body.appendChild(el('div', { className: 'card card--pad cmdk__meta', text: t('alarm_empty') }));
    } else {
      const list = el('div', 'alarm-list');
      for (const a of synced) {
        const badge = formatCountdownBadge(a, now);
        list.appendChild(el('div', {
          className: `alarm-row${a.enabled ? '' : ' is-off'}`,
          'data-testid': 'alarm-synced-row'
        },
        el('div', 'alarm-row__timewrap',
          el('strong', { className: 'alarm-row__time mono', text: a.time }),
          el('span', { className: 'alarm-row__badge', text: badge || a.badgeText })
        ),
        el('div', 'alarm-row__copy',
          el('div', { className: 'alarm-row__title', text: a.shortTitle || a.title }),
          el('div', { className: 'cmdk__meta', text: a.meta || a.title })
        ),
        renderPixelSwitch(a.enabled, a.shortTitle || a.title, (nextOn) => {
          toggleSyncedAlarmMute(a.muteKey, !nextOn);
          updateAlarmBadge();
          renderPanel();
        })));
      }
      body.appendChild(list);
    }

    // Section 2: Custom Alarms
    body.appendChild(el('div', { className: 'field__label', text: `${t('alarm_custom_head')} (${custom.length})` }));
    if (!custom.length) {
      body.appendChild(el('div', { className: 'cmdk__meta', text: t('alarm_custom_empty') }));
    } else {
      const cList = el('div', 'alarm-list');
      for (const ca of custom) {
        const repLabel = ca.days.length === 7 ? t('alarm_repeat_daily')
          : (ca.days.length === 5 && !ca.days.includes(5) && !ca.days.includes(6)) ? t('alarm_repeat_weekdays')
          : ca.days.length === 0 ? t('alarm_repeat_once')
          : ca.meta;
        const row = el('div', {
          className: `alarm-row${ca.enabled ? '' : ' is-off'}`,
          'data-testid': 'alarm-custom-row',
          onClick: () => openAlarmEditor(ca, renderPanel)
        },
        el('div', 'alarm-row__timewrap',
          el('strong', { className: 'alarm-row__time mono', text: ca.time }),
          el('span', { className: 'alarm-row__badge', text: repLabel })
        ),
        el('div', 'alarm-row__copy',
          el('div', { className: 'alarm-row__title', text: ca.label })
        ),
        renderPixelSwitch(ca.enabled, ca.label, (nextOn) => {
          toggleCustomAlarm(ca.id, nextOn);
          updateAlarmBadge();
          renderPanel();
        }));
        cList.appendChild(row);
      }
      body.appendChild(cList);
    }

    // Bottom Compact Controls: Lead time presets + ICTA eve time + Sound
    const leadChips = [10, 15, 20, 30].map((m) => el('button', {
      type: 'button',
      className: `chip${prefs.hwLeadMins === m ? ' is-active' : ''}`,
      text: `${m}m`,
      onClick: () => {
        setAlarmPrefs({ hwLeadMins: m });
        updateAlarmBadge();
        renderPanel();
      }
    }));
    const eveInp = el('input', {
      type: 'time',
      className: 'input alarm-eve-inp',
      value: prefs.ictaEveTime,
      'aria-label': t('alarm_icta_eve_label'),
      onChange: () => {
        if (eveInp.value) {
          setAlarmPrefs({ ictaEveTime: eveInp.value });
          updateAlarmBadge();
          renderPanel();
        }
      }
    });
    const sndBtn = el('button', {
      type: 'button',
      className: `chip${prefs.sound ? ' is-active' : ''}`,
      text: `${t('alarm_sound')}: ${prefs.sound ? 'ON' : 'OFF'}`,
      onClick: () => {
        const nextSound = !prefs.sound;
        setAlarmPrefs({ sound: nextSound });
        if (nextSound) playAlarmChime();
        renderPanel();
      }
    });

    body.appendChild(el('div', 'card card--pad row row--between row--wrap',
      el('div', 'row row--wrap', el('span', { className: 'field__label', text: t('alarm_lead_label') }), ...leadChips),
      el('div', 'row row--wrap', el('span', { className: 'field__label', text: t('alarm_icta_eve_label') }), eveInp, sndBtn)
    ));
  };

  renderPanel();
  openDialog({
    title: t('alarm_title'),
    size: 'md',
    body,
    actions: [{ label: t('close'), kind: 'primary', submit: true }]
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
    onClick: () => openAlarmPanel()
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
      showRingingAlarm(due[0]);
    }
  };

  tick();
  if (typeof globalThis.setInterval === 'function') {
    pollTimer = setInterval(tick, 15000);
  }
  const store = getStore();
  if (typeof store?.on === 'function') {
    storeUnsub = store.on(() => updateAlarmBadge());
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
  closeRingingAlarm();
}
