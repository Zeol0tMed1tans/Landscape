/**
 * @fileoverview Pure Behavioral-Psychology World State Engine (`valley-state.js`).
 * Connects Landscape's Timetable, Tasks, Decision Redecide & Focus Vigil Timing
 * to non-punitive named companions (Pip, Milo, Nori), landmarks (Clocktower,
 * 3-stage Study Hearth, Active-Subject Cottage), non-perishable Prosperity (0..4),
 * and per-subject Homestead Vitality across both #today and #notes.
 * Zero DOM dependencies, zero guilt decay, zero Unicode emojis.
 */
import { getStore } from './env.js';
import { getValleyPref, setValleyPref } from './valley-pref.js';
import { IS_RELEASE_BUILD } from '../engines/build.js';

export { getValleyPref, setValleyPref };

export const VALLEY_SEASONS = ['spring', 'summer', 'autumn', 'winter'];
const LS_VALLEY_SEASON = 'sp.v10.valley_season';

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
const LS_VALLEY_SALT = 'sp.v10.valley_salt';
const VALLEY_PEPPER = 'noema-v10-fairhaven-hearth-263';
const MAX_SESSION_MINS = 180;
const MAX_DAILY_FOCUS_MINS = 720;
const FUTURE_SKEW_MS = 5 * 60 * 1000;

let integrityRevertLatch = null;

export function resetValleyIntegrityState() {
  integrityRevertLatch = null;
}

if (typeof globalThis !== 'undefined') {
  globalThis.__LANDSCAPE_RESET_VALLEY__ = resetValleyIntegrityState;
}

function sealHash32(input) {
  let h = 2166136261 >>> 0;
  const s = `${VALLEY_PEPPER}|${String(input || '')}`;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b) >>> 0;
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35) >>> 0;
  h ^= h >>> 16;
  return (h >>> 0).toString(16).padStart(8, '0');
}

function getValleySalt(store) {
  try {
    const devId = store?.deviceId?.() || getStore()?.deviceId?.();
    if (devId) return String(devId);
  } catch (_) {}
  try {
    const existing = localStorage.getItem(LS_VALLEY_SALT);
    if (existing) return existing;
    const generated = `vs_${sealHash32(`${Date.now()}:${Math.random()}`)}`;
    localStorage.setItem(LS_VALLEY_SALT, generated);
    return generated;
  } catch (_) {}
  return 'v10-local-salt';
}

function mintValleySeal(salt, payload) {
  const qb = Math.max(0, Math.min(4, Number(payload.questBonus) || 0));
  const vf = Math.max(0, Math.min(4, Number(payload.valleyFloor) || 0));
  const lush = payload.lushTrees ? 1 : 0;
  const done = Math.max(0, Math.floor(Number(payload.anchorDone) || 0));
  const fc = Math.max(0, Math.floor(Number(payload.anchorFocusCount) || 0));
  const body = `v1.${qb}.${vf}.${lush}.${done}.${fc}`;
  return `${body}.${sealHash32(`${salt}|${body}`)}`;
}

function verifyValleySeal(sealStr, salt, st, currentDoneLifetime) {
  if (typeof sealStr !== 'string') return false;
  const parts = sealStr.split('.');
  if (parts.length !== 7 || parts[0] !== 'v1') return false;
  const qb = Number(parts[1]);
  const vf = Number(parts[2]);
  const lush = Number(parts[3]);
  const anchorDone = Number(parts[4]);
  const anchorFc = Number(parts[5]);
  const tag = parts[6];
  if (![qb, vf, lush, anchorDone, anchorFc].every((n) => Number.isInteger(n) && n >= 0)) return false;
  if (!/^[0-9a-f]{8}$/.test(tag)) return false;
  const body = `v1.${qb}.${vf}.${lush}.${anchorDone}.${anchorFc}`;
  if (sealHash32(`${salt}|${body}`) !== tag) return false;
  const rawQb = Number(st?.valleyQuestBonus) || 0;
  const rawVf = Number(st?.valleyFloor) || 0;
  const rawLush = Boolean(st?.valleyLushTrees) ? 1 : 0;
  if (qb !== rawQb || vf !== rawVf || lush !== rawLush) return false;
  if (anchorDone > currentDoneLifetime) return false;
  return true;
}

/**
 * Claim the Starter Quest reward: grants +1 Prosperity Floor (up to Tier 4),
 * upgrades Valley & Fairhaven trees to lush lantern/blossom trees,
 * and mints a keyed integrity seal bound to verified progress.
 * @param {any} [storeOverride]
 */
export function claimQuestBonus(storeOverride) {
  const store = storeOverride || getStore();
  const prevState = computeValleyState(store);
  const verifiedBonus = prevState.questBonus || 0;
  const verifiedFloor = prevState.lifetimeFloor || 0;
  const nextBonus = Math.min(4, verifiedBonus + 1);
  const nextFloor = Math.min(4, Math.max(verifiedFloor + 1, nextBonus));
  const sessList = (store?.all?.('studySessions') || []).filter((x) => x && !x._del);
  const salt = getValleySalt(store);
  const seal = mintValleySeal(salt, {
    questBonus: nextBonus,
    valleyFloor: nextFloor,
    lushTrees: true,
    anchorDone: prevState.doneLifetime || 0,
    anchorFocusCount: sessList.length
  });
  integrityRevertLatch = null;
  try { localStorage.setItem(LS_QUEST_BONUS, '1'); } catch (_) {}
  try {
    store?.setSettings?.({
      valleyQuestBonus: nextBonus,
      valleyFloor: nextFloor,
      valleyLushTrees: true,
      valleyIntegritySeal: seal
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

  const enforceIntegrity = IS_RELEASE_BUILD || Boolean(globalThis.__LANDSCAPE_ENFORCE_VALLEY_INTEGRITY__);
  let forgedSessions = 0;
  let clampedDayOverflow = false;
  const maxAllowedDay = dayKeyFromNow(now + FUTURE_SKEW_MS);
  const dayFocusTotals = {};

  for (const ss of sess) {
    if (!enforceIntegrity) {
      const mins = Math.max(0, Number(ss.minutes) || 0);
      const dk = String(ss.date || ss.createdAt || '').slice(0, 10);
      if (!dk || daysBetweenKeys(dk, today) <= 7) {
        focusMinsWeek += mins;
        const b = ensureSubj(ss.subjectId);
        if (b) b.focusMins += mins;
      }
      if (mins >= 10) doneLifetime++;
      continue;
    }
    const rawMins = Number(ss.minutes);
    if (!Number.isFinite(rawMins) || rawMins < 0 || rawMins > MAX_SESSION_MINS) {
      forgedSessions++;
      continue;
    }
    if (ss.createdAt) {
      const ts = Date.parse(String(ss.createdAt));
      if (!Number.isFinite(ts) || ts > now + FUTURE_SKEW_MS) {
        forgedSessions++;
        continue;
      }
    }
    const rawDate = ss.date ? String(ss.date).slice(0, 10) : '';
    const createdDay = ss.createdAt ? String(ss.createdAt).slice(0, 10) : '';
    if (rawDate && (!/^\d{4}-\d{2}-\d{2}$/.test(rawDate) || rawDate > maxAllowedDay)) {
      forgedSessions++;
      continue;
    }
    const dk = rawDate || (createdDay && /^\d{4}-\d{2}-\d{2}$/.test(createdDay) ? createdDay : '');
    if (dk && dk > maxAllowedDay) {
      forgedSessions++;
      continue;
    }
    const bucketKey = dk || today;
    const usedToday = dayFocusTotals[bucketKey] || 0;
    const countedMins = Math.min(rawMins, Math.max(0, MAX_DAILY_FOCUS_MINS - usedToday));
    if (rawMins > countedMins) clampedDayOverflow = true;
    dayFocusTotals[bucketKey] = usedToday + countedMins;

    if (!dk || daysBetweenKeys(dk, today) <= 7) {
      focusMinsWeek += countedMins;
      const b = ensureSubj(ss.subjectId);
      if (b) b.focusMins += countedMins;
    }
    if (countedMins >= 10) doneLifetime++;
  }

  const effortMood = focusRunning ? 'focused' : (overdueTasks >= 2 ? 'busy' : 'calm');

  // 4. Non-Perishable Prosperity Score & Authenticated Lifetime Floor (Tiers 0..4)
  const rollingScore = doneRecent * 2 + Math.floor(focusMinsWeek / 20);
  const rawTier = rollingScore >= 24 ? 4 : rollingScore >= 14 ? 3 : rollingScore >= 6 ? 2 : rollingScore >= 1 ? 1 : 0;
  const st = store?.settings?.() || {};
  const salt = getValleySalt(store);
  const earnedFloor = doneLifetime >= 12 ? 2 : doneLifetime >= 4 ? 1 : 0;

  const rawQuestBonus = Number(st.valleyQuestBonus) || 0;
  const rawSavedFloor = Number(st.valleyFloor) || 0;
  const rawLush = Boolean(st.valleyLushTrees);
  let lsLush = false;
  try { lsLush = localStorage.getItem(LS_QUEST_BONUS) === '1'; } catch (_) {}

  const boostClaimed = rawQuestBonus > 0 || rawSavedFloor > earnedFloor || rawLush || lsLush;
  const sealValid = boostClaimed ? verifyValleySeal(st.valleyIntegritySeal, salt, st, doneLifetime) : false;
  const tamperDetected = enforceIntegrity && ((boostClaimed && !sealValid) || forgedSessions > 0 || clampedDayOverflow);

  let questBonus = rawQuestBonus;
  let savedFloor = rawSavedFloor;
  let lushTrees = Boolean(rawLush || rawQuestBonus > 0 || lsLush);

  if (tamperDetected) {
    questBonus = 0;
    savedFloor = earnedFloor;
    lushTrees = false;
    try { localStorage.removeItem(LS_QUEST_BONUS); } catch (_) {}
    if (rawQuestBonus > 0 || rawSavedFloor > earnedFloor || rawLush || st.valleyIntegritySeal) {
      try {
        store?.setSettings?.({
          valleyQuestBonus: 0,
          valleyFloor: earnedFloor,
          valleyLushTrees: false,
          valleyIntegritySeal: ''
        });
      } catch (_) {}
    }
    integrityRevertLatch = { at: now, salt };
  }

  const latchedRevert = Boolean(
    integrityRevertLatch
    && integrityRevertLatch.salt === salt
    && Math.abs(now - integrityRevertLatch.at) < 2000
  );
  const integrityReverted = enforceIntegrity ? Boolean(tamperDetected || latchedRevert) : false;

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
    integrityReverted,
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
export function computeHollowMaterials(storeOverride) {
  const store = storeOverride || getStore();
  const sess = (store?.all?.('studySessions') || []).filter((x) => x && !x._del);
  const hw = (store?.all?.('homework') || []).filter((x) => x && !x._del && x.status === 'done');
  const td = (store?.all?.('todos') || []).filter((x) => x && !x._del && x.done);
  const notes = (store?.all?.('folio_note') || []).filter((x) => x && !x._del && !x.unspoken);
  const rawNotes = (store?.all?.('notes') || []).filter((x) => x && !x._del && !x.unspoken);
  const focusMins = sess.reduce((acc, s) => acc + Math.max(0, Number(s.minutes) || 0), 0);
  const timber = 4 + Math.floor(focusMins / 15) + hw.length * 2;
  const stone = 3 + hw.length * 2 + td.length * 2;
  const winterglass = 2 + notes.length + rawNotes.length;
  return { timber, stone, winterglass };
}

export function formatValleyStatus(vState, zh = false) {
  if (!vState) return '';
  if (vState.companionPosture === 'reading_together') {
    return zh
      ? 'Milo 与 Pip 正陪你守夜于炉火之侧。'
      : 'Milo & Pip are keeping the quiet vigil beside you.';
  }
  if (vState.clocktower?.status === 'class_soon' && vState.clocktower.upcomingSubject) {
    const { name } = vState.clocktower.upcomingSubject;
    const m = vState.clocktower.minsUntil ?? 10;
    return zh
      ? `Milo 系上了${name}冬巾 —— ${m} 分钟后入席。`
      : `Milo holds the ${name} scarf — ${m}m until the hour.`;
  }
  if (vState.prosperityTier >= 4) {
    return zh
      ? '寂谷修筑 ${vState.prosperityTier} 阶 · Nori 栖息于冬灯之下。'.replace('${vState.prosperityTier}', String(vState.prosperityTier))
      : 'Hollow Stewardship Tier 4 · Nori rests beneath the winter lantern.';
  }
  if (vState.prosperityTier >= 3) {
    return zh
      ? '寂谷修筑 3 阶 · 冬夜石砌工坊微光长明。'
      : 'Hollow Stewardship Tier 3 · Winter stone workshop keeps its lantern lit.';
  }
  if (vState.effortMood === 'busy') {
    return zh
      ? 'Milo 捧着旧册静立廊下 —— 随时可抉择延后或遗忘。'
      : 'Milo carries bound traces — defer or let unresolved burdens be forgotten anytime.';
  }
  return zh
    ? `寂谷修筑 ${vState.prosperityTier} 阶 · 雪落无声，静候落笔。`
    : `Hollow Stewardship Tier ${vState.prosperityTier} · Snow settles quietly over what endures.`;
}
