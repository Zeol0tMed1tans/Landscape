/**
 * @fileoverview Unified task service bridging homework and todos,
 * Weight of Tonight computation, and 1-tap Unresolved Burden Decision Triage.
 */
import { getStore, getSync, getU } from './env.js';
import { normalizePriority } from './parser.js';

function resolveHolidaySafeDueDate(dueDate, opts = {}) {
  if (typeof globalThis.__VANIR_HOLIDAY_SAFE__ === 'function') {
    return globalThis.__VANIR_HOLIDAY_SAFE__(dueDate, opts);
  }
  const store = opts.store || getStore();
  const u = opts.u || getU();
  if (!dueDate || !store?.all || !u?.isValidDateKey?.(dueDate)) return { dueDate: dueDate || '', shifted: false };
  const hols = (store.all('holidays') || []).filter((h) => h && !h._del && h.autoShift !== false && (h.start || h.date));
  const hit = hols.find((h) => {
    const s = String(h.start || h.date || '').slice(0, 10);
    return s && dueDate >= s && dueDate <= String(h.end || s).slice(0, 10);
  });
  if (!hit) return { dueDate, shifted: false };
  const inHolOrWknd = (d) => hols.some((h) => {
    const s = String(h.start || h.date || '').slice(0, 10);
    return s && d >= s && d <= String(h.end || s).slice(0, 10);
  }) || (hit.skipWeekends !== false && [0, 6].includes(u.dayIndex?.(d)));
  let cand = u.addDays(String(hit.end || hit.start || dueDate).slice(0, 10), 1);
  for (let i = 0; i < 90 && inHolOrWknd(cand); i++) cand = u.addDays(cand, 1);
  return { dueDate: cand, shifted: cand !== dueDate };
}

/**
 * Retrieve normalized tasks across homework and todos collections.
 * @param {{ includeDone?: boolean, kind?: 'homework'|'todo'|'', subjectId?: string, dueBefore?: string, dueAfter?: string }} [filter]
 * @param {{ store?: any }} [deps]
 */
export function getUnifiedTasks(filter = {}, deps = {}) {
  const store = deps.store || getStore();
  if (!store) return [];
  if (typeof store.unifiedTasks === 'function') {
    return store.unifiedTasks(filter);
  }
  return [];
}

export function invalidateAdaptivePlans(storeOverride, triggerSync = true) {
  const store = storeOverride || getStore();
  if (store?.all && store?.remove) {
    for (const p of store.all('plans') || []) {
      if (p && !p._del && p.autoAdaptive) store.remove('plans', p.id);
    }
  }
  if (triggerSync) getSync()?.now?.();
}

export function setTaskDone(task, done, deps = {}) {
  const store = deps.store || getStore();
  if (!store || !task) return () => {};
  const isTodo = task.kind === 'todo';
  const col = isTodo ? 'todos' : 'homework';
  const live = store.get?.(col, task.id) || task.raw || {};
  const prev = isTodo
    ? { done: Boolean(live.done), status: live.status || 'todo', inProgress: Boolean(live.inProgress), completedAt: live.completedAt || '' }
    : { status: live.status || 'todo', inProgress: Boolean(live.inProgress), completedAt: live.completedAt || '' };
  const next = {
    ...(isTodo ? { done: Boolean(done) } : {}),
    status: done ? 'done' : 'todo',
    inProgress: false,
    completedAt: done ? new Date().toISOString() : ''
  };
  store.patch(col, task.id, next);
  invalidateAdaptivePlans(store);
  return () => {
    store.patch(col, task.id, prev);
    invalidateAdaptivePlans(store);
  };
}

/**
 * Defer a single task to targetDay and return an undo callback.
 * @param {any} task
 * @param {string} targetDay
 * @param {{ store?: any }} [deps]
 */
export function deferTask(task, targetDay, deps = {}) {
  const store = deps.store || getStore();
  const u = deps.u || getU();
  const col = task.kind === 'todo' ? 'todos' : 'homework';
  const prevDue = task.raw?.dueDate || '';
  const prevShifted = task.raw?.holidayShiftedFrom || '';
  const safe = resolveHolidaySafeDueDate(targetDay, {
    store,
    u,
    estMinutes: task.estMinutes || 30,
    excludeKey: `${col}:${task.id}`
  });
  store.patch(col, task.id, {
    dueDate: safe.dueDate,
    ...(safe.shifted ? { holidayShiftedFrom: targetDay } : {})
  });
  invalidateAdaptivePlans(store);
  return () => {
    store.patch(col, task.id, { dueDate: prevDue, holidayShiftedFrom: prevShifted });
    invalidateAdaptivePlans(store);
  };
}

/**
 * Add or subtract minutes on a task's workload estimate and sync immediately.
 * @param {any} task
 * @param {number} deltaMins
 * @param {{ store?: any }} [deps]
 */
export function adjustTaskEstimate(task, deltaMins, deps = {}) {
  const store = deps.store || getStore();
  if (!store || !task) return null;
  const col = task.kind === 'todo' ? 'todos' : 'homework';
  const fallbackEst = Number(store.settings?.()?.defaultEstimate) || (task.kind === 'todo' ? 20 : 30);
  const liveRec = store.get?.(col, task.id);
  const rawPrev = liveRec?.estMinutes ?? task.raw?.estMinutes ?? task.estMinutes;
  const baseEst = Number(rawPrev) > 0 ? Number(rawPrev) : fallbackEst;
  const delta = Math.round(Number(deltaMins) || 0);
  if (!delta) return null;
  const next = Math.max(5, Math.min(720, baseEst + delta));
  store.patch(col, task.id, { estMinutes: next });
  invalidateAdaptivePlans(store);
  return {
    prev: rawPrev ?? null,
    next,
    undo: () => {
      store.patch(col, task.id, { estMinutes: rawPrev ?? baseEst });
      invalidateAdaptivePlans(store);
    }
  };
}

/**
 * Shift all overdue open tasks to targetDay cleanly, returning undo function + count.
 * @param {string} targetDay
 * @param {{ store?: any, u?: any }} [deps]
 */
export function rescheduleOverdue(targetDay, deps = {}) {
  const store = deps.store || getStore();
  const u = deps.u || getU();
  const today = u.today();
  const overdue = getUnifiedTasks({ includeDone: false }, { store }).filter(
    (t) => t.dueDate && t.dueDate < today
  );
  const previous = overdue.map((t) => ({
    col: t.kind === 'todo' ? 'todos' : 'homework',
    id: t.id,
    prevDue: t.raw?.dueDate || ''
  }));
  previous.forEach((item) => {
    store.patch(item.col, item.id, { dueDate: targetDay });
  });
  invalidateAdaptivePlans(store);
  return {
    count: previous.length,
    undo: () => {
      previous.forEach((item) => store.patch(item.col, item.id, { dueDate: item.prevDue }));
      invalidateAdaptivePlans(store);
    }
  };
}

/**
 * Create a homework or to-do record from parsed shorthand.
 * @param {ReturnType<import('./parser.js').parseQuickLine>} parsed
 * @param {'homework'|'todo'} kind
 * @param {{ subjectId?: string, dueDate?: string, category?: string, estMinutes?: number, priority?: string }} [overrides]
 * @param {{ store?: any, u?: any }} [deps]
 */
export function createTaskFromParsed(parsed, kind, overrides = {}, deps = {}) {
  const store = deps.store || getStore();
  const u = deps.u || getU();
  const title = (overrides.title || parsed.title || parsed.raw || '').trim();
  if (!title) return null;

  const subjectId = overrides.subjectId !== undefined ? overrides.subjectId : (parsed.subjectId || '');
  const rawDueDate = overrides.dueDate !== undefined ? overrides.dueDate : (parsed.dueDate || u.today());
  const estMins = overrides.estMinutes || parsed.estMinutes || (kind === 'todo' ? 20 : (store.settings().defaultEstimate || 30));
  const safeDue = rawDueDate
    ? resolveHolidaySafeDueDate(rawDueDate, { store, u, estMinutes: estMins })
    : { dueDate: '', shifted: false };
  const dueDate = safeDue.dueDate;
  const rawPri = overrides.priority || (kind === 'homework' ? parsed.hwPriority : parsed.priority) || 'normal';

  const shared = {
    title,
    subjectId,
    dueDate,
    ...(safeDue.shifted ? { holidayShiftedFrom: rawDueDate } : {}),
    priority: normalizePriority(rawPri, kind === 'todo' ? 'todo' : 'homework'),
    estMinutes: estMins,
    status: 'todo',
    inProgress: false,
    createdAt: new Date().toISOString()
  };
  const created = kind === 'todo'
    ? store.add('todos', { ...shared, done: false })
    : store.add('homework', {
        ...shared,
        desc: '',
        category: overrides.category || parsed.category || 'homework',
        assignedDate: u.today(),
        dueTime: '',
        tags: [],
        labels: [],
        subtasks: []
      });
  if (created) invalidateAdaptivePlans(store);
  return created;
}

export function parseCustomCapDuration(raw) {
  const s = String(raw || '').trim().toLowerCase();
  if (!s) return null;
  const hm = s.match(/^(\d+(?:\.\d+)?)\s*(?:hours?|hrs?|h|小时)\s*(\d+)?\s*(?:mins?|minutes?|m|分钟?)?$/i);
  let mins = null;
  if (hm) {
    mins = Math.round(Number(hm[1]) * 60 + (hm[2] ? Number(hm[2]) : 0));
  } else {
    const mm = s.match(/^(\d+(?:\.\d+)?)\s*(?:mins?|minutes?|m|分钟?)$/i);
    if (mm) {
      mins = Math.round(Number(mm[1]));
    } else if (/^\d+(?:\.\d+)?$/.test(s)) {
      const n = Number(s);
      mins = Math.round(n <= 12 ? n * 60 : n);
    }
  }
  if (!Number.isFinite(mins) || mins < 15 || mins > 720) return null;
  return mins;
}

export function formatCapLabel(mins) {
  const m = Math.max(15, Math.min(720, Math.round(Number(mins) || 90)));
  if (m >= 60 && m % 60 === 0) return `${m / 60}h`;
  if (m > 120 && m % 60 !== 0) return `${Math.floor(m / 60)}h${m % 60}m`;
  return `${m}m`;
}

/**
 * Compute evening Weight metrics for Decisions Command Center.
 * @param {string} dayKey
 * @param {number} [capMins]
 * @param {{ store?: any, u?: any }} [deps]
 */
export function computeEffortBudget(dayKey, capMins, deps = {}) {
  const store = deps.store || getStore();
  const u = deps.u || getU();
  const s = store.settings();
  const cap = Math.max(15, Math.min(720, Number(capMins || s.dailyCapMins || 90)));
  const allOpen = getUnifiedTasks({ includeDone: false }, { store });

  const dueTonight = allOpen.filter((t) => !t.dueDate || t.dueDate <= dayKey);
  const overdue = allOpen.filter((t) => t.dueDate && t.dueDate < dayKey);
  const openMins = dueTonight.reduce((sum, t) => sum + (Number(t.estMinutes) || 20), 0);

  const sessions = store.all('studySessions').filter((x) => !x._del && x.date === dayKey);
  const focusedTodayMins = sessions.reduce((sum, x) => sum + (Number(x.minutes) || 0), 0);

  const ratio = cap > 0 ? openMins / cap : 0;
  const status = openMins === 0 ? 'clear' : (ratio <= 0.78 ? 'calm' : ratio <= 1.05 ? 'steady' : 'heavy');

  // Weekly digest stats (last 7 days inclusive)
  const weekAgo = u.addDays(dayKey, -6);
  const weekFocusMins = store.all('studySessions')
    .filter((x) => !x._del && x.date && x.date >= weekAgo && x.date <= dayKey)
    .reduce((sum, x) => sum + (Number(x.minutes) || 0), 0);
  const completedCount = getUnifiedTasks({ includeDone: true }, { store })
    .filter((t) => t.done && (!t.raw?.completedAt || String(t.raw.completedAt).slice(0, 10) >= weekAgo)).length;

  const future = allOpen.filter((t) => t.dueDate && t.dueDate > dayKey);
  const orderedQueue = dueTonight.concat(future);

  return {
    openMins,
    capMins: cap,
    ratio,
    status,
    overdueCount: overdue.length,
    dueTonightCount: dueTonight.length,
    focusedTodayMins,
    weekFocusMins,
    completedCount,
    topQueue: orderedQueue.slice(0, 3)
  };
}
