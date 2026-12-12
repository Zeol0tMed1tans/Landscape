/**
 * @fileoverview Pure Behavioral-Psychology World State Engine (`valley-state.js`).
 * Connects S-Planner's Timetable, Tasks, Overdue Forgiveness & Focus Timing
 * to non-punitive named companions (Pip, Milo, Nori), landmarks (Clocktower,
 * 3-stage Study Hearth, Active-Subject Cottage), non-perishable Prosperity (0..4),
 * and per-subject Homestead Vitality across both #today and #notes.
 * Zero DOM dependencies, zero guilt decay, zero Unicode emojis.
 */
import { getStore } from './env.js';

export const VALLEY_SEASONS = ['spring', 'summer', 'autumn', 'winter'];
const LS_VALLEY_ON = 'sp.v10.valley';
const LS_VALLEY_SEASON = 'sp.v10.valley_season';

export function getValleyPref() {
  try {
    const ls = localStorage.getItem(LS_VALLEY_ON);
    if (ls === '0') return false;
    if (ls === '1') return true;
  } catch (_) {}
  const st = getStore()?.settings?.()?.v10Valley;
  return st !== false;
}

export function setValleyPref(enabled) {
  const on = Boolean(enabled);
  try { localStorage.setItem(LS_VALLEY_ON, on ? '1' : '0'); } catch (_) {}
  try { getStore()?.setSettings?.({ v10Valley: on }); } catch (_) {}
  return on;
}

export function getValleySeasonPref() {
  try {
    const s = localStorage.getItem(LS_VALLEY_SEASON);
    if (VALLEY_SEASONS.includes(s)) return s;
  } catch (_) {}
  return 'auto';
}

export function setValleySeasonOverride(mode) {
  const clean = VALLEY_SEASONS.includes(mode) ? mode : 'auto';
  try {
    if (clean === 'auto') localStorage.removeItem(LS_VALLEY_SEASON);
    else localStorage.setItem(LS_VALLEY_SEASON, clean);
  } catch (_) {}
  return clean;
}

const LS_QUEST_BONUS = 'sp.v10.quest_bonus';

/**
 * Claim the Starter Quest reward: grants +1 Prosperity Floor (up to Tier 4)
 * and permanently upgrades Valley & Fairhaven trees to lush lantern/blossom trees.
 * @param {any} [storeOverride]
 */
export function claimQuestBonus(storeOverride) {
  const store = storeOverride || getStore();
  const st = store?.settings?.() || {};
  const nextBonus = Math.min(4, (Number(st.valleyQuestBonus) || 0) + 1);
  const curFloor = Number(st.valleyFloor) || 0;
  const nextFloor = Math.min(4, Math.max(curFloor + 1, nextBonus));
  try { localStorage.setItem(LS_QUEST_BONUS, '1'); } catch (_) {}
  try {
    store?.setSettings?.({
      valleyQuestBonus: nextBonus,
      valleyFloor: nextFloor,
      valleyLushTrees: true
    });
  } catch (_) {}
  const world = computeValleyState(store);
  return {
    prosperityTier: world.prosperityTier,
    lushTrees: world.lushTrees,
    questBonus: world.questBonus
  };
}

/**
 * Deterministically rotates 1 season per calendar day (Spring -> Summer -> Autumn -> Winter),
 * unless the user explicitly selected a preview season button.
 * @param {Date} [date]
 */
export function getActiveValleySeason(date = new Date()) {
  const ov = getValleySeasonPref();
  if (ov !== 'auto') return ov;
  const d = date instanceof Date ? date : new Date();
  const dayNum = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
  return VALLEY_SEASONS[((dayNum % 4) + 4) % 4];
}

function parseHm(hhmm) {
  const m = String(hhmm || '').match(/^(\d{1,2}):(\d{2})/);
  return m ? Number(m[1]) * 60 + Number(m[2]) : NaN;
}

function dayKeyFromNow(now) {
  const d = new Date(now);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function daysBetweenKeys(aKey, bKey) {
  if (!aKey || !bKey) return 999;
  const t1 = Date.parse(`${aKey}T00:00:00Z`);
  const t2 = Date.parse(`${bKey}T00:00:00Z`);
  if (!Number.isFinite(t1) || !Number.isFinite(t2)) return 999;
  return Math.round((t2 - t1) / 86400000);
}

function resolveSubjMeta(store, rawId, fallbackName = '', fallbackColor = '#3b82f6') {
  const sid = String(rawId || '');
  if (!sid) return null;
  const sub = store?.subjectById?.(sid);
  return {
    id: sid,
    name: (store?.subjectName?.(sid) || sub?.name || fallbackName || 'Study').trim(),
    color: (store?.subjectColor?.(sid) || sub?.color || fallbackColor || '#3b82f6')
  };
}

/**
 * Compute deterministic emotional world state from Store + FocusDock state.
 * @param {any} store
 * @param {{ active?: boolean, running?: boolean, elapsedMin?: number, totalSec?: number, remainSec?: number } | null} [focusState]
 * @param {number} [now]
 */
export function computeValleyState(store, focusState = null, now = Date.now()) {
  const today = dayKeyFromNow(now);
  const nowMin = new Date(now).getHours() * 60 + new Date(now).getMinutes();
  const ttRows = (store?.all?.('timetable') || []).filter((r) => r && !r._del);
  const activeSubjects = store?.activeSubjects?.() || [];

  // 1. Timetable -> Clocktower & Upcoming Class Subject
  const cur = store?.currentPeriod?.();
  const nxt = store?.nextPeriod?.();
  let currentSubject = null;
  let upcomingSubject = null;
  let minsUntil = null;
  let clockStatus = ttRows.length ? 'calm' : 'waiting';

  if (cur?.entry) {
    currentSubject = resolveSubjMeta(store, cur.subjectId || cur.entry.subjectId, cur.entry.subjectName);
    clockStatus = 'in_class';
  }
  if (nxt?.entry) {
    const startMin = parseHm(nxt.start || nxt.period?.start);
    const diff = Number.isFinite(startMin) ? (startMin - nowMin) : NaN;
    if (Number.isFinite(diff) && diff >= 0 && diff <= 20) {
      upcomingSubject = resolveSubjMeta(store, nxt.subjectId || nxt.entry.subjectId, nxt.entry.subjectName);
      minsUntil = Math.max(1, diff);
      if (diff <= 15 && clockStatus !== 'in_class') clockStatus = 'class_soon';
    }
  }

  // 2. Focus Timer -> 3-Stage Study Hearth & Body Doubling
  const focusRunning = Boolean(focusState?.active && focusState?.running);
  const computedElapsed = Number.isFinite(focusState?.elapsedMin)
    ? Math.max(0, Number(focusState.elapsedMin))
    : (focusState?.totalSec
      ? Math.max(0, Math.floor((Number(focusState.totalSec) - Number(focusState.remainSec ?? focusState.totalSec)) / 60))
      : 0);
  const hearthStage = !focusRunning ? 0 : (computedElapsed >= 25 ? 3 : computedElapsed >= 10 ? 2 : 1);
  const companionPosture = focusRunning ? 'reading_together' : 'ambient';

  // 3. Tasks & Overdue Empathy + 14-day Rolling Effort
  const hw = (store?.all?.('homework') || []).filter((x) => x && !x._del);
  const td = (store?.all?.('todos') || []).filter((x) => x && !x._del);
  const sess = (store?.all?.('studySessions') || []).filter((x) => x && !x._del);

  let openTasks = 0;
  let overdueTasks = 0;
  let doneRecent = 0;
  let doneLifetime = 0;
  let focusMinsWeek = 0;

  const perSubj = {};
  const ensureSubj = (sid) => {
    const k = String(sid || '');
    if (!k) return null;
    if (!perSubj[k]) {
      perSubj[k] = { openTasks: 0, doneWeek: 0, overdueTasks: 0, focusMins: 0, nextClassMins: null, state: 'resting' };
    }
    return perSubj[k];
  };
  for (const s of activeSubjects) ensureSubj(s.id);

  for (const h of hw) {
    const isDone = h.status === 'done';
    const b = ensureSubj(h.subjectId);
    if (isDone) {
      doneLifetime++;
      const dk = String(h.completedAt || h.updatedAt || h.createdAt || '').slice(0, 10);
      if (daysBetweenKeys(dk, today) <= 14) {
        doneRecent++;
        if (b && daysBetweenKeys(dk, today) <= 7) b.doneWeek++;
      } else if (!dk) {
        doneRecent++;
        if (b) b.doneWeek++;
      }
    } else {
      openTasks++;
      if (b) b.openTasks++;
      if (h.dueDate && h.dueDate < today) {
        overdueTasks++;
        if (b) b.overdueTasks++;
      }
    }
  }

  for (const item of td) {
    const isDone = Boolean(item.done);
    const b = ensureSubj(item.subjectId);
    if (isDone) {
      doneLifetime++;
      const dk = String(item.completedAt || item.updatedAt || item.createdAt || '').slice(0, 10);
      if (!dk || daysBetweenKeys(dk, today) <= 14) {
        doneRecent++;
        if (b && (!dk || daysBetweenKeys(dk, today) <= 7)) b.doneWeek++;
      }
    } else {
      openTasks++;
      if (b) b.openTasks++;
      if (item.dueDate && item.dueDate < today) {
        overdueTasks++;
        if (b) b.overdueTasks++;
      }
    }
  }

  for (const ss of sess) {
    const mins = Math.max(0, Number(ss.minutes) || 0);
    const dk = String(ss.date || ss.createdAt || '').slice(0, 10);
    if (!dk || daysBetweenKeys(dk, today) <= 7) {
      focusMinsWeek += mins;
      const b = ensureSubj(ss.subjectId);
      if (b) b.focusMins += mins;
    }
    if (mins >= 10) doneLifetime++;
  }

  const effortMood = focusRunning ? 'focused' : (overdueTasks >= 2 ? 'busy' : 'calm');

  // 4. Non-Perishable Prosperity Score & Protected Lifetime Floor (Tiers 0..4)
  const rollingScore = doneRecent * 2 + Math.floor(focusMinsWeek / 20);
  const rawTier = rollingScore >= 24 ? 4 : rollingScore >= 14 ? 3 : rollingScore >= 6 ? 2 : rollingScore >= 1 ? 1 : 0;
  const st = store?.settings?.() || {};
  const questBonus = Number(st.valleyQuestBonus) || 0;
  let lsLush = false;
  try { lsLush = localStorage.getItem(LS_QUEST_BONUS) === '1'; } catch (_) {}
  const lushTrees = Boolean(st.valleyLushTrees || questBonus > 0 || lsLush);
  const savedFloor = Number(st.valleyFloor) || 0;
  const earnedFloor = doneLifetime >= 12 ? 2 : doneLifetime >= 4 ? 1 : 0;
  const lifetimeFloor = Math.min(4, Math.max(savedFloor, earnedFloor, questBonus));
  const prosperityTier = Math.min(4, Math.max(lifetimeFloor, rawTier));

  // 5. Finalize per-Subject Vitality (mapped under both raw id and Folio `ps_<id>`)
  const subjectVitality = {};
  for (const [sid, bucket] of Object.entries(perSubj)) {
    if (upcomingSubject && upcomingSubject.id === sid) bucket.nextClassMins = minsUntil;
    else if (currentSubject && currentSubject.id === sid) bucket.nextClassMins = 0;

    if (bucket.nextClassMins !== null && bucket.nextClassMins <= 20) bucket.state = 'upcoming';
    else if (bucket.doneWeek > 0 || bucket.focusMins >= 25) bucket.state = 'thriving';
    else if (bucket.overdueTasks > 0) bucket.state = 'busy';
    else bucket.state = 'resting';

    subjectVitality[sid] = bucket;
    subjectVitality[`ps_${sid}`] = bucket;
  }

  // 6. Named Companions + Active-Subject Cottage
  const milo = {
    name: 'Milo',
    scarfColor: upcomingSubject?.color || currentSubject?.color || '#3b82f6',
    posture: companionPosture === 'reading_together'
      ? 'reading_together'
      : clockStatus === 'class_soon'
        ? 'waiting_gate'
        : effortMood === 'busy'
          ? 'book_stack'
          : 'ambient'
  };
  const pip = {
    name: 'Pip',
    posture: companionPosture === 'reading_together' ? 'reading_together' : 'gardening'
  };
  const nori = {
    name: 'Nori',
    unlocked: prosperityTier >= 4
  };

  let activeCottage = currentSubject || upcomingSubject || null;
  if (!activeCottage && activeSubjects.length) {
    const busySub = activeSubjects.find((s) => (perSubj[s.id]?.openTasks || 0) > 0) || activeSubjects[0];
    activeCottage = resolveSubjMeta(store, busySub.id);
  }

  return {
    clocktower: {
      status: clockStatus,
      currentSubject,
      upcomingSubject,
      minsUntil
    },
    hearthStage,
    companionPosture,
    effortMood,
    prosperityTier,
    lifetimeFloor,
    questBonus,
    lushTrees,
    rollingScore,
    openTasks,
    overdueTasks,
    doneRecent,
    doneLifetime,
    focusMinsWeek,
    companions: { milo, pip, nori },
    activeCottage,
    subjectVitality
  };
}

/**
 * Calm, zero-emoji bilingual companion status sentence.
 * @param {ReturnType<typeof computeValleyState>} vState
 * @param {boolean} [zh]
 */
export function formatValleyStatus(vState, zh = false) {
  if (!vState) return '';
  if (vState.companionPosture === 'reading_together') {
    return zh
      ? 'Milo 和 Pip 正安静地在炉火旁陪你自习。'
      : 'Milo & Pip are studying quietly beside you by the hearth.';
  }
  if (vState.clocktower?.status === 'class_soon' && vState.clocktower.upcomingSubject) {
    const { name } = vState.clocktower.upcomingSubject;
    const m = vState.clocktower.minsUntil ?? 10;
    return zh
      ? `Milo 戴上了${name}围巾 — ${m}分钟后上课。`
      : `Milo put on a ${name} scarf — class starts in ${m}m.`;
  }
  if (vState.prosperityTier >= 4) {
    return zh
      ? '山谷繁荣 4 阶 · 小猫 Nori 正在暮色灯笼旁打盹。'
      : 'Valley Hearth Tier 4 · Valley cat Nori is napping by the dusk lanterns.';
  }
  if (vState.prosperityTier >= 3) {
    return zh
      ? '山谷繁荣 3 阶 · 季节手作小摊已温暖开张。'
      : 'Valley Hearth Tier 3 · Seasonal craft stall is open.';
  }
  if (vState.effortMood === 'busy') {
    return zh
      ? 'Milo 正抱着一叠课本稳稳前行 — 可在上方轻松顺延任务。'
      : 'Milo is carrying a neat book stack — forgive or defer overdue tasks anytime.';
  }
  return zh
    ? `山谷繁荣 ${vState.prosperityTier} 阶 · 小镇安宁静候。`
    : `Valley Hearth Tier ${vState.prosperityTier} · The village waits calmly at your pace.`;
}
