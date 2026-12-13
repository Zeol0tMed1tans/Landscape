/**
 * @fileoverview Pure Apple-Simple x 16-Bit Pixel Alarm & Academic Sync Engine (`alarms.js`).
 * Automatically derives alarms from Homework hand-ins, Exams/ICTAs, High-Priority
 * tasks, and the Timetable (zero setup), plus supports Custom Alarms & 5m Snooze.
 * Stores user config in Store.settings() (`v10Alarms`, `v10AlarmPrefs`) with
 * localStorage fallback so V9/V10 relay sync & exports remain 100% compatible.
 */
import { getStore, getU } from './env.js';
import { getUnifiedTasks, setTaskDone } from './tasks.js';

const LS_ALARMS = 'sp.v10.alarms';
const LS_PREFS = 'sp.v10.alarmPrefs';
const LS_NOTIFS = 'sp.v10.notifs';
const LS_NOTIF_DISMISSED = 'sp.v10.notifDismissed';

export const DEFAULT_ALARM_PREFS = Object.freeze({
  enabled: true,
  hwLeadMins: 20,
  ictaEveTime: '20:00',
  ictaPreMins: 30,
  sound: true,
  mutedKeys: {}
});

const EXAM_RE = /\b(icta|test|quiz|exam|midterm|final)\b|测验|考试|小测/i;

// Runtime firing dedupe & active snoozes (kept cycle-free & testable)
const firedKeys = new Set();
let activeSnoozes = [];

export function resetAlarmRuntime() {
  firedKeys.clear();
  activeSnoozes = [];
  try {
    safeStorage()?.removeItem(LS_NOTIFS);
    safeStorage()?.removeItem(LS_NOTIF_DISMISSED);
  } catch (_) {}
}

function safeStorage() {
  try {
    return globalThis.localStorage || null;
  } catch (_) {
    return null;
  }
}

export function pad2(n) {
  return String(Math.max(0, Math.floor(Number(n) || 0))).padStart(2, '0');
}

export function parseHm(hhmm) {
  const m = String(hhmm || '').match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h < 0 || h > 23 || min < 0 || min > 59) return null;
  return { h, m: min, totalMins: h * 60 + min, str: `${pad2(h)}:${pad2(min)}` };
}

export function shiftHm(hhmm, deltaMins) {
  const p = parseHm(hhmm);
  if (!p) return null;
  const clamped = Math.max(0, Math.min(23 * 60 + 59, p.totalMins + Math.round(deltaMins)));
  return `${pad2(Math.floor(clamped / 60))}:${pad2(clamped % 60)}`;
}

export function formatDayKeyLocal(d) {
  const dt = d instanceof Date ? d : new Date(d);
  return `${dt.getFullYear()}-${pad2(dt.getMonth() + 1)}-${pad2(dt.getDate())}`;
}

export function timestampForDayHm(dayKey, hhmm) {
  const m = String(dayKey || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const hm = parseHm(hhmm);
  if (!m || !hm) return NaN;
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), hm.h, hm.m, 0, 0).getTime();
}

export function getAlarmPrefs(deps = {}) {
  const store = deps.store || getStore();
  let raw = store?.settings?.()?.v10AlarmPrefs;
  if (!raw || typeof raw !== 'object') {
    try {
      const ls = safeStorage()?.getItem(LS_PREFS);
      if (ls) raw = JSON.parse(ls);
    } catch (_) {}
  }
  const src = raw && typeof raw === 'object' ? raw : {};
  const ictaHm = parseHm(src.ictaEveTime)?.str || DEFAULT_ALARM_PREFS.ictaEveTime;
  const lead = Number(src.hwLeadMins);
  const pre = Number(src.ictaPreMins);
  return {
    enabled: src.enabled !== false,
    hwLeadMins: Number.isFinite(lead) && lead >= 5 && lead <= 120 ? Math.round(lead) : DEFAULT_ALARM_PREFS.hwLeadMins,
    ictaEveTime: ictaHm,
    ictaPreMins: Number.isFinite(pre) && pre >= 5 && pre <= 120 ? Math.round(pre) : DEFAULT_ALARM_PREFS.ictaPreMins,
    sound: src.sound !== false,
    mutedKeys: src.mutedKeys && typeof src.mutedKeys === 'object' ? { ...src.mutedKeys } : {}
  };
}

export function setAlarmPrefs(patch = {}, deps = {}) {
  const store = deps.store || getStore();
  const next = { ...getAlarmPrefs({ store }), ...patch };
  if (patch.mutedKeys) next.mutedKeys = { ...patch.mutedKeys };
  try { safeStorage()?.setItem(LS_PREFS, JSON.stringify(next)); } catch (_) {}
  try { store?.setSettings?.({ v10AlarmPrefs: next }); } catch (_) {}
  return next;
}

export function getCustomAlarms(deps = {}) {
  const store = deps.store || getStore();
  let raw = store?.settings?.()?.v10Alarms;
  if (!Array.isArray(raw)) {
    try {
      const ls = safeStorage()?.getItem(LS_ALARMS);
      if (ls) raw = JSON.parse(ls);
    } catch (_) {}
  }
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((a) => a && typeof a === 'object' && parseHm(a.time))
    .map((a) => ({
      id: String(a.id || ''),
      time: parseHm(a.time).str,
      label: String(a.label || 'Alarm').slice(0, 120),
      enabled: a.enabled !== false,
      days: Array.isArray(a.days) ? a.days.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6) : [],
      subjectId: String(a.subjectId || ''),
      kind: 'custom'
    }));
}

function writeCustomAlarms(list, deps = {}) {
  const store = deps.store || getStore();
  const clean = (Array.isArray(list) ? list : []).slice(0, 60);
  try { safeStorage()?.setItem(LS_ALARMS, JSON.stringify(clean)); } catch (_) {}
  try { store?.setSettings?.({ v10Alarms: clean }); } catch (_) {}
  return clean;
}

export function saveCustomAlarm(input, deps = {}) {
  const hm = parseHm(input?.time);
  if (!hm) return null;
  const list = getCustomAlarms(deps).slice();
  const id = input.id ? String(input.id) : `alm_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  const entry = {
    id,
    time: hm.str,
    label: String(input.label || 'Study Bell').trim().slice(0, 120) || 'Study Bell',
    enabled: input.enabled !== false,
    days: Array.isArray(input.days) ? [...new Set(input.days.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6))].sort() : [],
    subjectId: String(input.subjectId || ''),
    kind: 'custom'
  };
  const idx = list.findIndex((x) => x.id === id);
  if (idx >= 0) list[idx] = entry;
  else list.push(entry);
  writeCustomAlarms(list, deps);
  return entry;
}

export function toggleCustomAlarm(id, enabled, deps = {}) {
  const list = getCustomAlarms(deps).map((a) => (a.id === id ? { ...a, enabled: typeof enabled === 'boolean' ? enabled : !a.enabled } : a));
  writeCustomAlarms(list, deps);
  return list.find((a) => a.id === id) || null;
}

export function deleteCustomAlarm(id, deps = {}) {
  const next = getCustomAlarms(deps).filter((a) => a.id !== id);
  writeCustomAlarms(next, deps);
  return next;
}

export function toggleSyncedAlarmMute(muteKey, muted, deps = {}) {
  const prefs = getAlarmPrefs(deps);
  const nextMuted = { ...prefs.mutedKeys };
  const willMute = typeof muted === 'boolean' ? muted : !nextMuted[muteKey];
  if (willMute) nextMuted[muteKey] = true;
  else delete nextMuted[muteKey];
  return setAlarmPrefs({ mutedKeys: nextMuted }, deps);
}

/**
 * Determine whether an open unified task represents an Exam / ICTA / Test / Quiz.
 */
export function isExamOrIctaTask(task) {
  if (!task) return false;
  const raw = task.raw || {};
  const cat = String(raw.category || '').toLowerCase();
  if (cat === 'exam' || cat === 'test' || cat === 'quiz' || cat === 'icta') return true;
  const tags = Array.isArray(raw.tags) ? raw.tags.map((x) => String(x).toLowerCase()) : [];
  if (tags.some((tg) => tg === 'exam' || tg === 'test' || tg === 'quiz' || tg === 'icta')) return true;
  return EXAM_RE.test(String(task.title || ''));
}

/**
 * Determine whether a task is marked High Priority (`!!` / `ui` / `high` / `urgent`).
 */
export function isHighPriorityTask(task) {
  if (!task) return false;
  const p = String(task.priority || '').toLowerCase();
  const rp = String(task.raw?.priority || '').toLowerCase();
  return p === 'high' || p === 'urgent' || rp === 'ui' || rp === 'high' || rp === 'urgent';
}

function addDaysLocal(dayKey, delta) {
  const m = String(dayKey || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return '';
  const dt = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]) + delta);
  return formatDayKeyLocal(dt);
}

export function diffDaysLocal(dayKeyA, dayKeyB) {
  const ma = String(dayKeyA || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const mb = String(dayKeyB || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!ma || !mb) return 0;
  const ua = Date.UTC(Number(ma[1]), Number(ma[2]) - 1, Number(ma[3]));
  const ub = Date.UTC(Number(mb[1]), Number(mb[2]) - 1, Number(mb[3]));
  return Math.round((ub - ua) / 86400000);
}

/**
 * Zero-setup live academic sync engine:
 * Reads open homework/todos + today's/tomorrow's Timetable lessons and returns
 * armed synchronized alarms for Hand-Ins (default 20m before class), ICTAs/Tests
 * (evening before at 20:00 + 30m before class on test day), and High-Priority tasks.
 *
 * @param {Date} [now]
 * @param {{ store?: any, u?: any }} [deps]
 */
export function computeSyncedAlarms(now = new Date(), deps = {}) {
  const store = deps.store || getStore();
  const u = deps.u || getU();
  const prefs = getAlarmPrefs({ store });
  if (!store || !prefs.enabled) return [];

  const dt = now instanceof Date ? now : new Date(now);
  const todayKey = formatDayKeyLocal(dt);
  const tomorrowKey = addDaysLocal(todayKey, 1);
  const nowHm = `${pad2(dt.getHours())}:${pad2(dt.getMinutes())}`;
  const todayLessons = typeof store.lessonsFor === 'function' ? (store.lessonsFor(todayKey) || []) : [];
  const tasks = getUnifiedTasks({ includeDone: false }, { store });

  const findSubjectLessonToday = (subjectId) => {
    if (!subjectId) return null;
    for (const l of todayLessons) {
      const lSid = l?.subjectId || l?.entry?.subjectId || '';
      if (lSid === subjectId && parseHm(l.start || l.period?.start)) return l;
    }
    return null;
  };

  const subjNameOf = (task) => {
    if (!task?.subjectId) return '';
    return (store.subjectName?.(task.subjectId) || store.subjectById?.(task.subjectId)?.name || '').trim();
  };

  const out = [];
  for (const task of tasks) {
    if (!task || task.done) continue;
    const exam = isExamOrIctaTask(task);
    const high = isHighPriorityTask(task);
    const due = task.dueDate || '';
    const subj = subjNameOf(task);
    const subjPrefix = subj ? `${subj} — ` : '';

    // 0. Past-due unfinished tasks (all priorities, 1..2 days overdue; stops after 2 days)
    if (due && due < todayKey) {
      const daysOver = diffDaysLocal(due, todayKey);
      if (daysOver >= 1 && daysOver <= 2) {
        const muteKey = `overdue:${task.kind}:${task.id}`;
        out.push({
          id: muteKey,
          muteKey,
          category: 'overdue',
          time: nowHm,
          dayKey: todayKey,
          dueDate: due,
          daysOverdue: daysOver,
          triggerAt: dt.getTime(),
          title: `Overdue ${daysOver}d · ${subjPrefix}${task.title}`,
          shortTitle: task.title,
          meta: `Due ${due} (${daysOver}d overdue · gives up after 2d)`,
          notes: String(task.raw?.notes || ''),
          estMinutes: Number(task.estMinutes) || 25,
          subjectName: subj,
          room: '',
          subjectId: task.subjectId || '',
          leadMins: 0,
          badgeText: `OVERDUE ${daysOver}D`,
          enabled: !prefs.mutedKeys[muteKey],
          taskRef: task,
          kind: 'synced'
        });
      }
      continue;
    }

    // 1. Exam / ICTA / Test due TOMORROW -> Evening alert (default 20:00 tonight)
    if (exam && due === tomorrowKey) {
      const muteKey = `icta_eve:${task.kind}:${task.id}`;
      const time = prefs.ictaEveTime;
      out.push({
        id: muteKey,
        muteKey,
        category: 'icta_eve',
        time,
        dayKey: todayKey,
        triggerAt: timestampForDayHm(todayKey, time),
        title: `Exam / ICTA Tomorrow · ${subjPrefix}${task.title}`,
        shortTitle: task.title,
        meta: `${subj ? subj + ' · ' : ''}Review tonight for tomorrow`,
        room: '',
        subjectId: task.subjectId || '',
        leadMins: 0,
        badgeText: 'ICTA TMRW',
        enabled: !prefs.mutedKeys[muteKey],
        taskRef: task,
        kind: 'synced'
      });
      continue;
    }

    // 2. Exam / ICTA / Test due TODAY -> 30m before subject lesson (or 07:30 morning readiness)
    if (exam && due === todayKey) {
      const lesson = findSubjectLessonToday(task.subjectId);
      const lessonStart = parseHm(lesson?.start || lesson?.period?.start)?.str || '';
      const time = lessonStart ? shiftHm(lessonStart, -prefs.ictaPreMins) : '07:30';
      const room = (lesson?.room || lesson?.entry?.room || '').trim();
      const muteKey = `icta_day:${task.kind}:${task.id}`;
      out.push({
        id: muteKey,
        muteKey,
        category: 'icta_day',
        time,
        dayKey: todayKey,
        triggerAt: timestampForDayHm(todayKey, time),
        title: `Exam / ICTA Today · ${subjPrefix}${task.title}${room ? ` · ${room}` : ''}`,
        shortTitle: task.title,
        meta: lessonStart
          ? `${prefs.ictaPreMins}m before ${lessonStart} class${room ? ' · Rm ' + room : ''}`
          : 'Exam / ICTA readiness check',
        room,
        subjectId: task.subjectId || '',
        leadMins: lessonStart ? prefs.ictaPreMins : 0,
        badgeText: 'ICTA TODAY',
        enabled: !prefs.mutedKeys[muteKey],
        taskRef: task,
        kind: 'synced'
      });
      continue;
    }

    // 3. Homework / Todo Hand-In due TODAY -> hwLeadMins (default 20m) before Timetable class
    if (due === todayKey) {
      const lesson = findSubjectLessonToday(task.subjectId);
      const lessonStart = parseHm(lesson?.start || lesson?.period?.start)?.str || '';
      const explicitDueHm = parseHm(task.raw?.dueTime)?.str || '';
      const room = (lesson?.room || lesson?.entry?.room || '').trim();
      const muteKey = `handin:${task.kind}:${task.id}`;
      let time;
      let meta;
      if (lessonStart) {
        time = shiftHm(lessonStart, -prefs.hwLeadMins);
        meta = `Hand in in ${prefs.hwLeadMins}m before ${lessonStart}${room ? ' · Rm ' + room : ''}`;
      } else if (explicitDueHm) {
        time = shiftHm(explicitDueHm, -prefs.hwLeadMins);
        meta = `Hand in in ${prefs.hwLeadMins}m before ${explicitDueHm}`;
      } else {
        time = nowHm < '08:00' ? '08:00' : '19:30';
        meta = 'Due today · Hand-in check';
      }
      out.push({
        id: muteKey,
        muteKey,
        category: 'handin',
        time,
        dayKey: todayKey,
        triggerAt: timestampForDayHm(todayKey, time),
        title: `Hand in in ${prefs.hwLeadMins}m · ${subjPrefix}${task.title}${room ? ` · Rm ${room}` : ''}`,
        shortTitle: task.title,
        meta,
        room,
        subjectId: task.subjectId || '',
        leadMins: prefs.hwLeadMins,
        badgeText: room ? `RM ${room}` : `${prefs.hwLeadMins}M PRE`,
        enabled: !prefs.mutedKeys[muteKey],
        taskRef: task,
        kind: 'synced'
      });
      continue;
    }

    // 4. High-Priority / Important task (`!!` / high / urgent) — zero setup auto-alarm
    if (high) {
      const muteKey = `high:${task.kind}:${task.id}`;
      const lesson = findSubjectLessonToday(task.subjectId);
      const lessonStart = parseHm(lesson?.start || lesson?.period?.start)?.str || '';
      if (due === tomorrowKey) {
        const time = prefs.ictaEveTime;
        out.push({
          id: muteKey,
          muteKey,
          category: 'high',
          time,
          dayKey: todayKey,
          triggerAt: timestampForDayHm(todayKey, time),
          title: `Important Tomorrow · ${subjPrefix}${task.title}`,
          shortTitle: task.title,
          meta: 'High-priority check for tomorrow',
          room: '',
          subjectId: task.subjectId || '',
          leadMins: 0,
          badgeText: 'IMPORTANT',
          enabled: !prefs.mutedKeys[muteKey],
          taskRef: task,
          kind: 'synced'
        });
      } else {
        const room = (lesson?.room || lesson?.entry?.room || '').trim();
        const time = lessonStart ? shiftHm(lessonStart, -prefs.hwLeadMins) : (nowHm < '08:00' ? '08:00' : '19:30');
        out.push({
          id: muteKey,
          muteKey,
          category: 'high',
          time,
          dayKey: todayKey,
          triggerAt: timestampForDayHm(todayKey, time),
          title: `Important · ${subjPrefix}${task.title}${room ? ` · Rm ${room}` : ''}`,
          shortTitle: task.title,
          meta: lessonStart ? `${prefs.hwLeadMins}m before ${lessonStart}${room ? ' · Rm ' + room : ''}` : 'Auto-armed priority alert',
          room,
          subjectId: task.subjectId || '',
          leadMins: lessonStart ? prefs.hwLeadMins : 0,
          badgeText: 'PRIORITY',
          enabled: !prefs.mutedKeys[muteKey],
          taskRef: task,
          kind: 'synced'
        });
      }
    }
  }

  out.sort((a, b) => (a.triggerAt || 0) - (b.triggerAt || 0));
  return out;
}

/**
 * Compute all armed alarms (synced + enabled custom) with next trigger timestamp >= now - 1m.
 */
export function getAllArmedAlarms(now = new Date(), deps = {}) {
  const dt = now instanceof Date ? now : new Date(now);
  const todayKey = formatDayKeyLocal(dt);
  const monIdx = (dt.getDay() + 6) % 7; // 0 = Mon .. 6 = Sun
  const synced = computeSyncedAlarms(dt, deps);

  const custom = getCustomAlarms(deps).map((ca) => {
    const matchesToday = ca.days.length === 0 || ca.days.includes(monIdx);
    let triggerAt = timestampForDayHm(todayKey, ca.time);
    let targetDay = todayKey;
    if (!matchesToday || triggerAt < dt.getTime() - 60000) {
      // Find next matching day within 7 days
      for (let d = 1; d <= 7; d++) {
        const dKey = addDaysLocal(todayKey, d);
        const w = (monIdx + d) % 7;
        if (ca.days.length === 0 || ca.days.includes(w)) {
          targetDay = dKey;
          triggerAt = timestampForDayHm(dKey, ca.time);
          break;
        }
      }
    }
    return {
      ...ca,
      dayKey: targetDay,
      triggerAt,
      title: ca.label,
      shortTitle: ca.label,
      meta: ca.days.length ? `${ca.days.length}d repeat` : 'Once',
      badgeText: 'CUSTOM'
    };
  });

  return { synced, custom };
}

/**
 * Find the earliest upcoming enabled alarm for topbar countdown badge / Today pill.
 */
export function getNextUpcomingAlarm(now = new Date(), deps = {}) {
  const dt = now instanceof Date ? now : new Date(now);
  const nowMs = dt.getTime();
  const { synced, custom } = getAllArmedAlarms(dt, deps);
  const all = [...synced, ...custom].filter((a) => a.enabled && Number.isFinite(a.triggerAt) && a.triggerAt >= nowMs - 60000);
  if (!all.length) return null;
  all.sort((a, b) => a.triggerAt - b.triggerAt);
  const first = all[0];
  const minsUntil = Math.max(0, Math.round((first.triggerAt - nowMs) / 60000));
  return { ...first, minsUntil };
}

/**
 * Check for any alarms due inside [triggerAt, triggerAt + 2 min), deduplicating occurrences.
 * @param {Date} [now]
 * @param {{ store?: any }} [deps]
 */
export function checkDueAlarms(now = new Date(), deps = {}) {
  const dt = now instanceof Date ? now : new Date(now);
  const nowMs = dt.getTime();
  const todayKey = formatDayKeyLocal(dt);
  const monIdx = (dt.getDay() + 6) % 7;
  const due = [];

  // 1. Active snoozes first
  const remainingSnoozes = [];
  for (const sn of activeSnoozes) {
    if (sn.triggerAt <= nowMs && nowMs - sn.triggerAt < 180000) {
      const occ = `snooze:${sn.occurrenceKey}@${sn.snoozeSeq}`;
      if (!firedKeys.has(occ)) {
        firedKeys.add(occ);
        due.push({ ...sn, occurrenceKey: occ, isSnoozed: true });
      }
    } else if (sn.triggerAt > nowMs) {
      remainingSnoozes.push(sn);
    }
  }
  activeSnoozes = remainingSnoozes;

  // 2. Synced study bells
  const synced = computeSyncedAlarms(dt, deps);
  for (const a of synced) {
    if (!a.enabled) continue;
    const occ = a.category === 'overdue'
      ? `${a.id}@${a.dayKey}`
      : `${a.id}@${a.dayKey}@${a.time}`;
    const inWindow = a.category === 'overdue' || (a.triggerAt <= nowMs && nowMs - a.triggerAt < 120000);
    if (inWindow && !firedKeys.has(occ)) {
      firedKeys.add(occ);
      const item = { ...a, occurrenceKey: occ };
      due.push(item);
      pushNotification(item, { store: deps.store, now: dt });
    }
  }

  // 3. Enabled custom alarms
  const custom = getCustomAlarms(deps);
  for (const ca of custom) {
    if (!ca.enabled) continue;
    const matchesToday = ca.days.length === 0 || ca.days.includes(monIdx);
    if (!matchesToday) continue;
    const trig = timestampForDayHm(todayKey, ca.time);
    if (trig <= nowMs && nowMs - trig < 120000) {
      const occ = `${ca.id}@${todayKey}@${ca.time}`;
      if (!firedKeys.has(occ)) {
        firedKeys.add(occ);
        const item = { ...ca, title: ca.label, shortTitle: ca.label, dayKey: todayKey, triggerAt: trig, occurrenceKey: occ };
        due.push(item);
        pushNotification(item, { store: deps.store, now: dt });
      }
    }
  }

  return due;
}

function readRawNotifStore(key, lsKey, fallback, store) {
  const st = store || getStore();
  let raw = st?.settings?.()?.[key];
  if (raw === undefined) {
    try {
      const s = safeStorage()?.getItem(lsKey);
      if (s) raw = JSON.parse(s);
    } catch (_) {}
  }
  return raw !== undefined ? raw : fallback;
}

function writeRawNotifStore(key, lsKey, val, store) {
  const st = store || getStore();
  try { safeStorage()?.setItem(lsKey, JSON.stringify(val)); } catch (_) {}
  try {
    if (st?.setSettings && JSON.stringify(st.settings?.()?.[key]) !== JSON.stringify(val)) {
      st.setSettings({ [key]: val });
    }
  } catch (_) {}
}

function serializeNotif(entry, nowMs) {
  const tRef = entry.taskRef;
  const kind = String(entry.kind === 'synced' && tRef ? tRef.kind : (entry.taskKind || tRef?.kind || ''));
  const taskId = String(tRef?.id || entry.taskId || '');
  const taskKey = entry.taskKey || (kind && taskId ? `${kind}:${taskId}` : '');
  const id = String(entry.id || (entry.category === 'overdue' && taskKey ? `overdue:${taskKey}` : entry.occurrenceKey || `ntf_${nowMs}`));
  return {
    id,
    category: String(entry.category || 'custom'),
    muteKey: String(entry.muteKey || (entry.category === 'overdue' && taskKey ? `overdue:${taskKey}` : '')),
    taskKey,
    taskKind: kind,
    taskId,
    occurrenceKey: String(entry.occurrenceKey || ''),
    badgeText: String(entry.badgeText || (entry.category === 'overdue' ? 'OVERDUE' : 'BELL')),
    title: String(entry.shortTitle || entry.title || 'Reminder').slice(0, 120),
    fullTitle: String(entry.title || entry.shortTitle || '').slice(0, 160),
    meta: String(entry.meta || '').slice(0, 180),
    time: String(entry.time || ''),
    dueDate: String(entry.dueDate || tRef?.dueDate || ''),
    daysOverdue: Number(entry.daysOverdue) || 0,
    estMinutes: Number(entry.estMinutes) || Number(tRef?.estMinutes) || 0,
    subjectName: String(entry.subjectName || ''),
    notes: String(entry.notes || tRef?.raw?.notes || '').slice(0, 300),
    createdAt: Number(entry.createdAt) || nowMs
  };
}

export function getNotifications(deps = {}) {
  const store = deps.store || getStore();
  const prefs = getAlarmPrefs({ store });
  const rawList = readRawNotifStore('v10Notifications', LS_NOTIFS, [], store);
  const dismissed = readRawNotifStore('v10NotifDismissed', LS_NOTIF_DISMISSED, {}, store);
  const list = Array.isArray(rawList) ? rawList : [];
  const dMap = dismissed && typeof dismissed === 'object' ? dismissed : {};
  const todayKey = formatDayKeyLocal(deps.now || new Date());
  const openMap = new Map();
  if (store) {
    for (const tk of getUnifiedTasks({ includeDone: false }, { store })) {
      openMap.set(`${tk.kind}:${tk.id}`, tk);
    }
  }
  return list.filter((n) => {
    if (!n || !n.id || dMap[n.id]) return false;
    if (n.muteKey && prefs.mutedKeys[n.muteKey]) return false;
    if (n.taskKey && store) {
      const tk = openMap.get(n.taskKey);
      if (!tk) return false;
      if (n.category === 'overdue') {
        const d = tk.dueDate ? diffDaysLocal(tk.dueDate, todayKey) : 0;
        if (d < 1 || d > 2) return false;
      }
    }
    return true;
  }).slice(0, 50);
}

export function getUnreadNotificationCount(deps = {}) {
  return getNotifications(deps).length;
}

export function pushNotification(entry, deps = {}) {
  if (!entry) return null;
  const store = deps.store || getStore();
  const nowMs = (deps.now instanceof Date ? deps.now : new Date(deps.now || Date.now())).getTime();
  const item = serializeNotif(entry, nowMs);
  const dismissed = readRawNotifStore('v10NotifDismissed', LS_NOTIF_DISMISSED, {}, store);
  const dMap = dismissed && typeof dismissed === 'object' ? dismissed : {};
  const prefs = getAlarmPrefs({ store });
  if (dMap[item.id] || (item.muteKey && prefs.mutedKeys[item.muteKey])) return null;
  const rawList = readRawNotifStore('v10Notifications', LS_NOTIFS, [], store);
  const cur = Array.isArray(rawList) ? rawList.slice() : [];
  const idx = cur.findIndex((x) => x && x.id === item.id);
  if (idx >= 0) {
    const prev = cur[idx];
    if (prev.title === item.title && prev.meta === item.meta && prev.daysOverdue === item.daysOverdue) return prev;
    cur[idx] = { ...prev, ...item, createdAt: prev.createdAt || item.createdAt };
  } else {
    cur.unshift(item);
  }
  writeRawNotifStore('v10Notifications', LS_NOTIFS, cur.slice(0, 50), store);
  return item;
}

export function syncOverdueNotifications(now = new Date(), deps = {}) {
  const store = deps.store || getStore();
  if (!store) return [];
  const dt = now instanceof Date ? now : new Date(now);
  const synced = computeSyncedAlarms(dt, { store });
  for (const a of synced) {
    if (a.category === 'overdue' && a.enabled) pushNotification(a, { store, now: dt });
  }
  return getNotifications({ store, now: dt });
}

export function dismissNotification(id, deps = {}) {
  if (!id) return false;
  const store = deps.store || getStore();
  const dismissed = readRawNotifStore('v10NotifDismissed', LS_NOTIF_DISMISSED, {}, store);
  const dMap = { ...(dismissed && typeof dismissed === 'object' ? dismissed : {}), [id]: true };
  writeRawNotifStore('v10NotifDismissed', LS_NOTIF_DISMISSED, dMap, store);
  const rawList = readRawNotifStore('v10Notifications', LS_NOTIFS, [], store);
  const next = (Array.isArray(rawList) ? rawList : []).filter((n) => n && n.id !== id);
  writeRawNotifStore('v10Notifications', LS_NOTIFS, next, store);
  return true;
}

export function clearAllNotifications(deps = {}) {
  const store = deps.store || getStore();
  const prevList = Array.isArray(readRawNotifStore('v10Notifications', LS_NOTIFS, [], store))
    ? readRawNotifStore('v10Notifications', LS_NOTIFS, [], store)
    : [];
  const prevDismissed = { ...(readRawNotifStore('v10NotifDismissed', LS_NOTIF_DISMISSED, {}, store) || {}) };
  const active = getNotifications({ store });
  const nextDismissed = { ...prevDismissed };
  for (const n of active) nextDismissed[n.id] = true;
  writeRawNotifStore('v10NotifDismissed', LS_NOTIF_DISMISSED, nextDismissed, store);
  writeRawNotifStore('v10Notifications', LS_NOTIFS, [], store);
  return {
    count: active.length,
    undo: () => {
      writeRawNotifStore('v10NotifDismissed', LS_NOTIF_DISMISSED, prevDismissed, store);
      writeRawNotifStore('v10Notifications', LS_NOTIFS, prevList, store);
    }
  };
}

export function ignoreAlarm(alarmOrNotif, deps = {}) {
  if (!alarmOrNotif) return false;
  const store = deps.store || getStore();
  const taskKey = alarmOrNotif.taskKey || (alarmOrNotif.taskRef ? `${alarmOrNotif.taskRef.kind}:${alarmOrNotif.taskRef.id}` : '');
  const muteKey = alarmOrNotif.muteKey || (taskKey ? `overdue:${taskKey}` : '');
  if (muteKey) toggleSyncedAlarmMute(muteKey, true, { store });
  if (alarmOrNotif.occurrenceKey) dismissAlarm(alarmOrNotif.occurrenceKey);
  if (alarmOrNotif.id) dismissNotification(alarmOrNotif.id, { store });
  if (muteKey && muteKey !== alarmOrNotif.id) dismissNotification(muteKey, { store });
  if (taskKey) {
    activeSnoozes = activeSnoozes.filter((s) => `${s.taskRef?.kind}:${s.taskRef?.id}` !== taskKey);
  }
  return true;
}

export function completeNotificationTask(notif, deps = {}) {
  if (!notif) return false;
  const store = deps.store || getStore();
  const kind = notif.taskKind || notif.taskRef?.kind;
  const id = notif.taskId || notif.taskRef?.id;
  if (!kind || !id) return false;
  const ok = setTaskDone({ kind, id }, true, { store });
  if (notif.id) dismissNotification(notif.id, { store });
  if (notif.occurrenceKey) dismissAlarm(notif.occurrenceKey);
  return ok;
}

export function snoozeAlarm(alarm, mins = 5, now = new Date()) {
  if (!alarm) return null;
  const baseMs = (now instanceof Date ? now : new Date(now)).getTime();
  const wake = baseMs + Math.max(1, Number(mins) || 5) * 60000;
  const wakeDt = new Date(wake);
  const seq = Date.now();
  const entry = {
    ...alarm,
    time: `${pad2(wakeDt.getHours())}:${pad2(wakeDt.getMinutes())}`,
    triggerAt: wake,
    snoozeSeq: seq
  };
  activeSnoozes.push(entry);
  return entry;
}

export function dismissAlarm(occurrenceKey) {
  if (!occurrenceKey) return;
  firedKeys.add(String(occurrenceKey));
  activeSnoozes = activeSnoozes.filter((s) => s.occurrenceKey !== occurrenceKey);
}

/**
 * Mark a linked homework/todo done directly from the ringing alarm popup & silence it.
 */
export function completeAlarmTask(alarm, deps = {}) {
  if (!alarm?.taskRef) return false;
  setTaskDone(alarm.taskRef, true, deps);
  if (alarm.occurrenceKey) dismissAlarm(alarm.occurrenceKey);
  if (alarm.id) dismissNotification(alarm.id, deps);
  return true;
}
