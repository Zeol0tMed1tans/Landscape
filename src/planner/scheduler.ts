/**
 * @fileoverview Adaptive Study Scheduler (`src/planner/scheduler.ts`).
 * Pure TypeScript 7-day time-blocking engine with Bayesian subject velocity calibration,
 * exam-proximity urgency scoring, Pomodoro block splitting with 5m breathing buffers,
 * and zero overlap against timetable lessons, timed events, sleep cutoff, or elapsed time.
 */

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function pad2(n: number): string {
  const s = Math.floor(Math.max(0, n));
  return s < 10 ? `0${s}` : String(s);
}

export function formatMinutesAsHm(mins: number): string {
  const m = clamp(Math.round(mins), 0, 1440);
  const hh = Math.floor(m / 60);
  const mm = m % 60;
  return `${pad2(hh)}:${pad2(mm)}`;
}

export function parseHmToMinutes(hm: string | undefined, fallback: number): number {
  const m = String(hm || '').trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return fallback;
  const hh = Number(m[1]);
  const mm = Number(m[2]);
  if (!Number.isFinite(hh) || !Number.isFinite(mm) || hh < 0 || hh > 24 || mm < 0 || mm > 59) return fallback;
  return clamp(hh * 60 + mm, 0, 1440);
}

function addDayKey(dayKey: string, deltaDays: number): string {
  const m = String(dayKey || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return dayKey;
  const dt = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]) + deltaDays));
  const y = dt.getUTCFullYear();
  const mo = pad2(dt.getUTCMonth() + 1);
  const d = pad2(dt.getUTCDate());
  return `${y}-${mo}-${d}`;
}

function diffDaysKeys(fromKey: string, toKey: string): number | null {
  const a = String(fromKey || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const b = String(toKey || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!a || !b) return null;
  const msA = Date.UTC(Number(a[1]), Number(a[2]) - 1, Number(a[3]));
  const msB = Date.UTC(Number(b[1]), Number(b[2]) - 1, Number(b[3]));
  return Math.round((msB - msA) / 86400000);
}

/**
 * Bayesian-smoothed subject velocity multiplier clamped to `[0.75, 1.60]`.
 * Uses prior weight 3 around 1.0x so sparse subjects stay well-behaved.
 */
export function computeSubjectVelocities(
  sessions: ScheduleInput['studySessions'],
  tasks: ScheduleInput['tasks']
): Record<string, number> {
  const ratioSum = new Map<string, number>();
  const ratioCount = new Map<string, number>();

  for (const t of tasks) {
    const sid = String(t?.subjectId || '').trim();
    const est = Number(t?.estMinutes || 0);
    const act = Number(t?.actualMinutes || 0);
    if (!sid || !t?.done || !(est > 0) || !(act > 0)) continue;
    const r = clamp(act / est, 0.4, 2.5);
    ratioSum.set(sid, (ratioSum.get(sid) || 0) + r);
    ratioCount.set(sid, (ratioCount.get(sid) || 0) + 1);
  }

  const completedBySubj = new Map<string, number>();
  const sessionMinsBySubj = new Map<string, number>();
  for (const s of sessions) {
    const sid = String(s?.subjectId || '').trim();
    const m = Number(s?.minutes || 0);
    if (!sid || !(m > 0)) continue;
    sessionMinsBySubj.set(sid, (sessionMinsBySubj.get(sid) || 0) + m);
  }
  for (const t of tasks) {
    const sid = String(t?.subjectId || '').trim();
    const est = Number(t?.estMinutes || 0);
    if (!sid || !t?.done || !(est > 0) || Number(t?.actualMinutes || 0) > 0) continue;
    completedBySubj.set(sid, (completedBySubj.get(sid) || 0) + est);
  }
  for (const [sid, sessMins] of sessionMinsBySubj.entries()) {
    if (ratioCount.has(sid)) continue;
    const estSum = completedBySubj.get(sid) || 0;
    if (estSum >= 20 && sessMins >= 15) {
      const r = clamp(sessMins / estSum, 0.5, 2.0);
      ratioSum.set(sid, r * 2);
      ratioCount.set(sid, 2);
    }
  }

  const out: Record<string, number> = {};
  const priorWeight = 3;
  for (const [sid, sum] of ratioSum.entries()) {
    const n = ratioCount.get(sid) || 0;
    const smooth = (priorWeight * 1.0 + sum) / (priorWeight + n);
    out[sid] = Number(clamp(smooth, 0.75, 1.60).toFixed(2));
  }
  return out;
}

interface Interval {
  start: number;
  end: number;
}

function subtractBusy(baseStart: number, baseEnd: number, busyList: Interval[]): Interval[] {
  let free: Interval[] = baseEnd > baseStart ? [{ start: baseStart, end: baseEnd }] : [];
  for (const b of busyList) {
    if (b.end <= b.start) continue;
    const next: Interval[] = [];
    for (const f of free) {
      if (b.end <= f.start || b.start >= f.end) {
        next.push(f);
      } else {
        if (b.start > f.start) next.push({ start: f.start, end: b.start });
        if (b.end < f.end) next.push({ start: b.end, end: f.end });
      }
    }
    free = next;
  }
  return free.filter((w) => (w.end - w.start) >= 20);
}

function minExamDays(subjectId: string, countdowns: ScheduleInput['countdowns'], todayKey: string): number | null {
  let best: number | null = null;
  for (const c of countdowns) {
    const cSub = String(c?.subjectId || '').trim();
    if (cSub && subjectId && cSub !== subjectId) continue;
    const dd = diffDaysKeys(todayKey, String(c?.date || ''));
    if (dd === null || dd < 0 || dd > 14) continue;
    if (best === null || dd < best) best = dd;
  }
  return best;
}

function priorityScore(p: string | undefined, urgencyRank?: number): number {
  const low = String(p || '').toLowerCase();
  if (low === 'urgent' || low === 'high' || low === '!!' || urgencyRank === 3) return 40;
  if (low === 'med' || low === 'medium' || low === '!' || low === 'soon' || urgencyRank === 2) return 20;
  return 5;
}

export function computeAdaptiveSchedule(input: ScheduleInput): ScheduleOutput {
  const todayKey = String(input?.todayKey || '2026-12-12');
  const nowMinutes = clamp(Math.round(Number(input?.nowMinutes || 0)), 0, 1440);
  const horizonDays = clamp(Math.round(Number(input?.horizonDays || 7)), 1, 14);
  const dailyCapMins = clamp(Math.round(Number(input?.dailyCapMins || 240)), 30, 720);
  const sleepCutoff = parseHmToMinutes(input?.sleepCutoff, 22 * 60 + 30);
  const morningFloor = parseHmToMinutes(input?.morningFloor, 7 * 60);

  const sessions = Array.isArray(input?.studySessions) ? input.studySessions : [];
  const tasks = Array.isArray(input?.tasks) ? input.tasks : [];
  const countdowns = Array.isArray(input?.countdowns) ? input.countdowns : [];
  const events = Array.isArray(input?.events) ? input.events : [];
  const holidays = Array.isArray(input?.holidays) ? input.holidays : [];
  const lessonsByDay = input?.lessonsByDay || {};

  const isRegisteredHoliday = (dk: string): boolean => {
    for (const h of holidays) {
      if (!h || h.autoShift === false) continue;
      const st = String(h.start || '').slice(0, 10);
      const en = String(h.end || st).slice(0, 10);
      if (st && dk >= st && dk <= en) return true;
    }
    return false;
  };

  const velocities = computeSubjectVelocities(sessions, tasks);
  const completedTodayMins = sessions
    .filter((s) => s && s.date === todayKey && Number(s.minutes || 0) > 0)
    .reduce((acc, s) => acc + Math.round(Number(s.minutes || 0)), 0);
  const remainingTodayCap = Math.max(0, dailyCapMins - completedTodayMins);

  const dayKeys: string[] = [];
  const dayWindows = new Map<string, Interval[]>();
  const dayCapLeft = new Map<string, number>();

  for (let d = 0; d < horizonDays; d++) {
    const dk = addDayKey(todayKey, d);
    dayKeys.push(dk);
    const floorStart = d === 0 ? Math.max(morningFloor, nowMinutes) : morningFloor;
    const isHol = isRegisteredHoliday(dk);
    const capLeft = isHol ? 0 : (d === 0 ? remainingTodayCap : dailyCapMins);
    dayCapLeft.set(dk, capLeft);

    const busy: Interval[] = [];
    for (const l of lessonsByDay[dk] || []) {
      const s = clamp(Math.round(Number(l.startMin)), 0, 1440);
      const e = clamp(Math.round(Number(l.endMin)), 0, 1440);
      if (e > s) busy.push({ start: s, end: e });
    }
    for (const ev of events) {
      if (!ev || ev.date !== dk) continue;
      if (!ev.time && !ev.endTime) continue;
      const s = parseHmToMinutes(ev.time, -1);
      if (s < 0) continue;
      const e = ev.endTime
        ? parseHmToMinutes(ev.endTime, s + 60)
        : clamp(s + Math.max(15, Number(ev.durationMins || 60)), s, 1440);
      if (e > s) busy.push({ start: s, end: e });
    }
    dayWindows.set(dk, capLeft >= 20 ? subtractBusy(floorStart, sleepCutoff, busy) : []);
  }

  const openTasks = tasks
    .filter((t) => t && !t.done && String(t.title || '').trim())
    .map((t) => {
      const sid = String(t.subjectId || '').trim();
      const dd = t.dueDate ? diffDaysKeys(todayKey, t.dueDate) : null;
      const examDays = minExamDays(sid, countdowns, todayKey);
      let score = priorityScore(t.priority, t.urgencyRank);
      if (dd !== null) {
        if (dd < 0) score += 55 + Math.min(30, Math.abs(dd) * 3);
        else if (dd <= 1) score += 45;
        else if (dd <= 3) score += 28;
        else if (dd <= 7) score += 14;
      }
      if (examDays !== null) {
        score += Math.round(35 * clamp((14 - examDays) / 14, 0.1, 1));
      }
      const rawMins = clamp(Math.round(Number(t.estMinutes || 30)), 10, 480);
      const vel = sid && velocities[sid] ? velocities[sid] : 1.0;
      const calibratedMins = clamp(Math.round(rawMins * vel), 15, 600);
      return {
        task: t,
        sid,
        score,
        dueDate: String(t.dueDate || '9999-12-31'),
        calibratedMins
      };
    })
    .sort((a, b) => (b.score - a.score) || a.dueDate.localeCompare(b.dueDate) || String(a.task.id).localeCompare(String(b.task.id)));

  const blocks: PlanBlock[] = [];
  let overloadMins = 0;
  let seq = 1;

  for (const item of openTasks) {
    let rem = item.calibratedMins;
    const chunks: number[] = [];
    while (rem > 0) {
      if (rem <= 45) {
        chunks.push(Math.max(15, rem));
        rem = 0;
      } else {
        const take = rem - 35 >= 20 ? 35 : 40;
        chunks.push(take);
        rem -= take;
      }
    }

    let partIdx = 0;
    for (const chunkMin of chunks) {
      let placed = false;
      for (const dk of dayKeys) {
        const cap = dayCapLeft.get(dk) || 0;
        if (cap < Math.min(20, chunkMin)) continue;
        const wins = dayWindows.get(dk) || [];
        for (let i = 0; i < wins.length; i++) {
          const w = wins[i]!;
          const avail = Math.min(w.end - w.start, cap);
          if (avail < chunkMin) continue;
          const startMin = w.start;
          const endMin = startMin + chunkMin;
          const restStart = endMin + 5; // 5m breathing buffer between Pomodoro blocks
          if (restStart < w.end && (w.end - restStart) >= 20) {
            wins[i] = { start: restStart, end: w.end };
          } else {
            wins.splice(i, 1);
          }
          dayCapLeft.set(dk, Math.max(0, cap - chunkMin));
          blocks.push({
            id: `pb_${seq++}`,
            taskId: String(item.task.id),
            taskKind: item.task.kind === 'todo' ? 'todo' : 'homework',
            title: String(item.task.title),
            subjectId: item.sid,
            dayKey: dk,
            startMin,
            endMin,
            startTime: formatMinutesAsHm(startMin),
            endTime: formatMinutesAsHm(endMin),
            minutes: chunkMin,
            calibratedMins: item.calibratedMins,
            partLabel: chunks.length > 1 ? `${partIdx + 1}/${chunks.length}` : undefined
          });
          placed = true;
          break;
        }
        if (placed) break;
      }
      if (!placed) overloadMins += chunkMin;
      partIdx++;
    }
  }

  const todayBlocks = blocks.filter((b) => b.dayKey === todayKey);
  const suggestions: string[] = [];
  if (overloadMins > 0) {
    suggestions.push(`Overload of ${overloadMins}m exceeds ${horizonDays}-day capacity — defer low-priority tasks or raise daily cap.`);
  }
  const slowSubjects = Object.entries(velocities).filter(([, v]) => v >= 1.25).map(([k]) => k);
  if (slowSubjects.length > 0) {
    suggestions.push(`Calibrated extra focus buffer for ${slowSubjects.join(', ')}.`);
  }

  return {
    velocities,
    blocks,
    todayBlocks,
    overloadMins,
    suggestions,
    remainingTodayCap
  };
}

interface StoreLikeForPlanner {
  all?(col: string): Array<Record<string, unknown>>;
  settings?(): Record<string, unknown>;
  lessonsFor?(dk: string): Array<Record<string, unknown>>;
}

interface UtilLikeForPlanner {
  today(): string;
  addDays?(dk: string, d: number): string;
}

export function buildScheduleInputFromStore(
  store: StoreLikeForPlanner,
  u: UtilLikeForPlanner,
  nowDate: Date = new Date()
): ScheduleInput {
  const todayKey = u?.today?.() || '2026-12-12';
  const nowMinutes = nowDate.getHours() * 60 + nowDate.getMinutes();
  const cfg = store?.settings?.() || {};
  const horizonDays = 7;

  const lessonsByDay: Record<string, Array<{ startMin: number; endMin: number; title?: string }>> = {};
  for (let d = 0; d < horizonDays; d++) {
    const dk = u?.addDays ? u.addDays(todayKey, d) : addDayKey(todayKey, d);
    const rawLessons = typeof store?.lessonsFor === 'function' ? store.lessonsFor(dk) : [];
    const list: Array<{ startMin: number; endMin: number; title?: string }> = [];
    for (const ls of rawLessons) {
      if (!ls) continue;
      const startMin = parseHmToMinutes(String(ls.start || ls.time || ''), -1);
      const endMin = parseHmToMinutes(String(ls.end || ''), -1);
      if (startMin >= 0 && endMin > startMin) {
        list.push({ startMin, endMin, title: String(ls.subject || ls.title || '') });
      }
    }
    lessonsByDay[dk] = list;
  }

  const tasks: ScheduleInput['tasks'] = [];
  for (const h of store?.all?.('homework') || []) {
    if (!h || h._del) continue;
    tasks.push({
      id: String(h.id || ''),
      kind: 'homework',
      title: String(h.title || ''),
      subjectId: String(h.subjectId || ''),
      dueDate: String(h.dueDate || h.due || ''),
      estMinutes: Number(h.estMinutes || h.duration || 30),
      actualMinutes: Number(h.actualMinutes || 0) || undefined,
      done: Boolean(h.done),
      priority: String(h.priority || 'normal')
    });
  }
  for (const td of store?.all?.('todos') || []) {
    if (!td || td._del) continue;
    tasks.push({
      id: String(td.id || ''),
      kind: 'todo',
      title: String(td.title || ''),
      subjectId: String(td.subjectId || ''),
      dueDate: String(td.dueDate || td.due || ''),
      estMinutes: Number(td.estMinutes || td.duration || 25),
      actualMinutes: Number(td.actualMinutes || 0) || undefined,
      done: Boolean(td.done),
      priority: String(td.priority || 'normal')
    });
  }

  const events = (store?.all?.('events') || [])
    .filter((e) => e && !e._del && e.date)
    .map((e) => ({
      date: String(e.date),
      time: e.time ? String(e.time) : undefined,
      endTime: e.endTime ? String(e.endTime) : undefined,
      durationMins: Number(e.durationMins || 60) || undefined,
      title: e.title ? String(e.title) : undefined
    }));

  const countdowns = (store?.all?.('countdowns') || [])
    .filter((c) => c && !c._del && c.date)
    .map((c) => ({
      date: String(c.date),
      subjectId: c.subjectId ? String(c.subjectId) : undefined,
      title: c.title ? String(c.title) : undefined
    }));

  const studySessions = (store?.all?.('studySessions') || [])
    .filter((s) => s && !s._del)
    .map((s) => ({
      date: s.date ? String(s.date) : undefined,
      subjectId: s.subjectId ? String(s.subjectId) : undefined,
      minutes: Number(s.minutes || s.durationMins || 0) || 0
    }));

  const holidays = (store?.all?.('holidays') || [])
    .filter((h) => h && !h._del && (h.start || h.date))
    .map((h) => {
      const start = String(h.start || h.date || '').slice(0, 10);
      return {
        start,
        end: String(h.end || start).slice(0, 10),
        name: h.name ? String(h.name) : undefined,
        autoShift: h.autoShift !== false
      };
    });

  return {
    todayKey,
    nowMinutes,
    horizonDays,
    dailyCapMins: Number(cfg.dailyStudyCapMins || 240),
    sleepCutoff: typeof cfg.sleepCutoff === 'string' ? cfg.sleepCutoff : '22:30',
    morningFloor: typeof cfg.morningFloor === 'string' ? cfg.morningFloor : '07:00',
    lessonsByDay,
    events,
    countdowns,
    studySessions,
    holidays,
    tasks
  };
}
