/**
 * @fileoverview Unified task service bridging homework and todos,
 * Weight of Tonight computation, and 1-tap Unresolved Burden Decision Triage.
 */
import { getStore, getSync, getU } from './env.js';
import { normalizePriority } from './parser.js';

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

/**
 * Toggle task completion and return an undo callback.
 * @param {any} task
 * @param {boolean} done
 * @param {{ store?: any }} [deps]
 * @returns {() => void}
 */
export function setTaskDone(task, done, deps = {}) {
  const store = deps.store || getStore();
  const isTodo = task.kind === 'todo';
  const col = isTodo ? 'todos' : 'homework';
  const key = isTodo ? 'done' : 'status';
  const prev = isTodo ? !!task.raw?.done : (task.raw?.status || 'todo');
  const prevAt = task.raw?.completedAt || '';
  const next = isTodo ? !!done : (done ? 'done' : 'todo');
  store.patch(col, task.id, { [key]: next, completedAt: done ? new Date().toISOString() : '' });
  invalidateAdaptivePlans(store);
  return () => {
    store.patch(col, task.id, { [key]: prev, completedAt: prevAt });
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
  const col = task.kind === 'todo' ? 'todos' : 'homework';
  const prevDue = task.raw?.dueDate || '';
  store.patch(col, task.id, { dueDate: targetDay });
  invalidateAdaptivePlans(store);
  return () => {
    store.patch(col, task.id, { dueDate: prevDue });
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
  const dueDate = overrides.dueDate !== undefined ? overrides.dueDate : (parsed.dueDate || u.today());
  const rawPri = overrides.priority || (kind === 'homework' ? parsed.hwPriority : parsed.priority) || 'normal';

  let created;
  if (kind === 'todo') {
    created = store.add('todos', {
      title,
      subjectId,
      dueDate,
      priority: normalizePriority(rawPri, 'todo'),
      estMinutes: overrides.estMinutes || parsed.estMinutes || 20,
      done: false,
      createdAt: new Date().toISOString()
    });
  } else {
    created = store.add('homework', {
      title,
      desc: '',
      subjectId,
      category: overrides.category || parsed.category || 'homework',
      assignedDate: u.today(),
      dueDate,
      dueTime: '',
      priority: normalizePriority(rawPri, 'homework'),
      tags: [],
      labels: [],
      estMinutes: overrides.estMinutes || parsed.estMinutes || store.settings().defaultEstimate || 30,
      subtasks: [],
      status: 'todo',
      createdAt: new Date().toISOString()
    });
  }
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
