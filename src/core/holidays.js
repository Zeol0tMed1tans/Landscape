/**
 * @fileoverview Holiday Registration & Automated Holiday-Aware Deadline Adjustment Engine.
 * Prevents task deadlines from landing on registered holidays and load-balances shifted
 * deadlines across post-holiday school days so return days stay manageable.
 */
import { getStore, getSync, getU } from './env.js';

export function normalizeHolidayInput(entry = {}, u = getU()) {
  const today = u?.today?.() || '2026-12-19';
  const rawStart = String(entry.start || entry.startDate || entry.date || today).slice(0, 10);
  const rawEnd = String(entry.end || entry.endDate || rawStart).slice(0, 10);
  const start = u?.isValidDateKey?.(rawStart) ? rawStart : today;
  let end = u?.isValidDateKey?.(rawEnd) ? rawEnd : start;
  if (end < start) end = start;
  return {
    name: String(entry.name || 'Holiday').trim() || 'Holiday',
    start,
    end,
    autoShift: entry.autoShift !== false,
    spreadLoad: entry.spreadLoad !== false,
    skipWeekends: entry.skipWeekends !== false
  };
}

export function getActiveHolidays(store = getStore()) {
  if (!store?.all) return [];
  return (store.all('holidays') || []).filter((h) => h && !h._del && (h.start || h.date));
}

export function findHolidayOnDate(dateKey, holidays, u = getU()) {
  if (!dateKey || !u?.isValidDateKey?.(dateKey)) return null;
  const list = Array.isArray(holidays) ? holidays : [];
  for (const h of list) {
    if (!h || h._del) continue;
    const start = String(h.start || h.startDate || h.date || '').slice(0, 10);
    const end = String(h.end || h.endDate || start).slice(0, 10);
    if (start && dateKey >= start && dateKey <= end) return h;
  }
  return null;
}

export function isNonWorkingHolidayOrWeekend(dateKey, holidays, u = getU(), skipWeekends = true) {
  if (findHolidayOnDate(dateKey, holidays, u)) return true;
  if (skipWeekends && typeof u?.dayIndex === 'function') {
    const dow = u.dayIndex(dateKey);
    if (dow === 0 || dow === 6) return true;
  }
  return false;
}

export function nextWorkingDayFrom(dateKey, holidays, u = getU(), skipWeekends = true) {
  let cur = dateKey;
  for (let i = 0; i < 120; i++) {
    if (!isNonWorkingHolidayOrWeekend(cur, holidays, u, skipWeekends)) return cur;
    cur = u.addDays(cur, 1);
  }
  return cur;
}

function collectDailyMinutesMap(store, excludeKey = '') {
  const map = new Map();
  if (!store?.all) return map;
  for (const col of ['homework', 'todos']) {
    for (const r of store.all(col) || []) {
      if (!r || r._del || r.done || r.status === 'done' || !r.dueDate) continue;
      if (excludeKey && `${col}:${r.id}` === excludeKey) continue;
      const mins = Math.max(10, Number(r.estMinutes) || (col === 'todos' ? 20 : 30));
      map.set(r.dueDate, (map.get(r.dueDate) || 0) + mins);
    }
  }
  return map;
}

/**
 * Resolve a holiday-safe due date for a newly created or edited task.
 * If `dueDate` falls inside an `autoShift !== false` registered holiday, shifts it to the
 * next working school day and spreads across consecutive working days when `spreadLoad !== false`
 * so a single return day does not exceed a manageable workload cap.
 */
export function resolveHolidaySafeDueDate(dueDate, opts = {}) {
  const store = opts.store || getStore();
  const u = opts.u || getU();
  if (!dueDate || !store || !u?.isValidDateKey?.(dueDate)) {
    return { dueDate: dueDate || '', shifted: false, holiday: null };
  }
  const holidays = opts.holidays || getActiveHolidays(store);
  const hit = findHolidayOnDate(dueDate, holidays, u);
  if (!hit || hit.autoShift === false) {
    return { dueDate, shifted: false, holiday: null };
  }

  const skipWeekends = hit.skipWeekends !== false;
  const spreadLoad = hit.spreadLoad !== false;
  const baseCap = Math.max(90, Number(store.settings?.()?.dailyCapMins) || 120);
  const manageableCap = Math.max(120, Math.round(baseCap * 1.25));
  const est = Math.max(15, Number(opts.estMinutes) || Number(store.settings?.()?.defaultEstimate) || 30);
  const loadMap = opts.loadMap || collectDailyMinutesMap(store, opts.excludeKey || '');

  let candidate = nextWorkingDayFrom(u.addDays(hit.end || hit.start || dueDate, 1), holidays, u, skipWeekends);
  if (spreadLoad) {
    for (let step = 0; step < 14; step++) {
      const existingLoad = loadMap.get(candidate) || 0;
      if (existingLoad === 0 || existingLoad + est <= manageableCap) break;
      candidate = nextWorkingDayFrom(u.addDays(candidate, 1), holidays, u, skipWeekends);
    }
  }
  loadMap.set(candidate, (loadMap.get(candidate) || 0) + est);
  return { dueDate: candidate, shifted: candidate !== dueDate, holiday: hit };
}

/**
 * Scan all open tasks in `homework` and `todos` and automatically shift/balance
 * deadlines falling inside any active `autoShift !== false` registered holiday.
 * Returns `{ shiftedCount, shifts, undo }`.
 */
export function applyHolidayDeadlineAdjustments(deps = {}) {
  const store = deps.store || getStore();
  const u = deps.u || getU();
  if (!store?.all || !u?.isValidDateKey) {
    return { shiftedCount: 0, shifts: [], undo: () => {} };
  }
  const holidays = getActiveHolidays(store).filter((h) => h.autoShift !== false);
  if (!holidays.length) {
    return { shiftedCount: 0, shifts: [], undo: () => {} };
  }

  const candidates = [];
  const loadMap = new Map();
  for (const col of ['homework', 'todos']) {
    for (const r of store.all(col) || []) {
      if (!r || r._del || r.done || r.status === 'done' || !r.dueDate) continue;
      const hit = findHolidayOnDate(r.dueDate, holidays, u);
      const mins = Math.max(10, Number(r.estMinutes) || (col === 'todos' ? 20 : 30));
      if (hit && hit.autoShift !== false) {
        candidates.push({ col, rec: r, hit, mins });
      } else {
        loadMap.set(r.dueDate, (loadMap.get(r.dueDate) || 0) + mins);
      }
    }
  }

  // Sort high-priority & earlier due dates first so urgent tasks get the earliest post-holiday school day
  const priRank = (p) => {
    const s = String(p || '').toLowerCase();
    return (s === 'high' || s === 'ui' || s === 'u') ? 0 : (s === 'low' || s === 'nui' ? 2 : 1);
  };
  candidates.sort((a, b) => {
    const dc = String(a.rec.dueDate).localeCompare(String(b.rec.dueDate));
    if (dc !== 0) return dc;
    return priRank(a.rec.priority) - priRank(b.rec.priority);
  });

  const shifts = [];
  for (const item of candidates) {
    const res = resolveHolidaySafeDueDate(item.rec.dueDate, {
      store,
      u,
      holidays,
      estMinutes: item.mins,
      loadMap
    });
    if (res.shifted && res.dueDate && res.dueDate !== item.rec.dueDate) {
      const prevDue = item.rec.dueDate;
      const prevShiftedFrom = item.rec.holidayShiftedFrom || '';
      store.patch(item.col, item.rec.id, {
        dueDate: res.dueDate,
        holidayShiftedFrom: prevShiftedFrom || prevDue
      });
      shifts.push({
        col: item.col,
        id: item.rec.id,
        title: item.rec.title || '',
        from: prevDue,
        to: res.dueDate,
        prevShiftedFrom,
        holidayName: item.hit.name || 'Holiday'
      });
    }
  }

  if (shifts.length) {
    for (const p of store.all('plans') || []) {
      if (p && !p._del && p.autoAdaptive) store.remove('plans', p.id);
    }
    getSync()?.now?.();
  }

  return {
    shiftedCount: shifts.length,
    shifts,
    undo: () => {
      if (!shifts.length) return false;
      for (const sh of shifts) {
        store.patch(sh.col, sh.id, {
          dueDate: sh.from,
          holidayShiftedFrom: sh.prevShiftedFrom
        });
      }
      getSync()?.now?.();
      return true;
    }
  };
}

/**
 * Register a holiday in Store and automatically adjust colliding task deadlines.
 */
export function registerHolidayWithAutoShift(entry, deps = {}) {
  const store = deps.store || getStore();
  const u = deps.u || getU();
  const norm = normalizeHolidayInput(entry, u);
  const created = store.add('holidays', {
    ...norm,
    createdAt: new Date().toISOString()
  });
  const adjustment = norm.autoShift ? applyHolidayDeadlineAdjustments({ store, u }) : { shiftedCount: 0, shifts: [], undo: () => false };
  getSync()?.now?.();
  return {
    holiday: created,
    adjustment,
    shiftedCount: adjustment.shiftedCount,
    shifts: adjustment.shifts,
    undo: adjustment.undo
  };
}

globalThis.__VANIR_HOLIDAY_SAFE__ = resolveHolidaySafeDueDate;
