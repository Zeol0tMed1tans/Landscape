/**
 * @fileoverview FSRS v5 (Free Spaced Repetition Scheduler) pure math engine (`src/fsrs/fsrs.ts`).
 * Supports lazy `box: 0..5` migration, exam-proximity target retention scaling (0.90 -> 0.95 within 14d),
 * strict stability/difficulty bounds, and monotonic interval guarantees I(1) <= I(2) <= I(3) <= I(4).
 */

export const FSRS_FACTOR = 19 / 81;
export const FSRS_DECAY = -0.5;

export const FSRS_WEIGHTS: readonly number[] = [
  0.40255, 1.18385, 3.173, 15.69105,
  7.1949, 0.5345, 1.4604, 0.0046,
  1.54575, 0.1192, 1.01925, 1.9395,
  0.11, 0.29605, 2.2698, 0.2315,
  2.9898, 0.51655, 0.6621
];

function clamp(v: number, lo: number, hi: number): number {
  if (!Number.isFinite(v)) return lo;
  return Math.max(lo, Math.min(hi, v));
}

function pad2(n: number): string {
  const s = Math.floor(Math.max(0, n));
  return s < 10 ? `0${s}` : String(s);
}

export function addDaysKey(dayKey: string, delta: number): string {
  const m = String(dayKey || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return dayKey;
  const dt = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]) + delta));
  return `${dt.getUTCFullYear()}-${pad2(dt.getUTCMonth() + 1)}-${pad2(dt.getUTCDate())}`;
}

export function diffDaysKey(fromKey: string, toKey: string): number {
  const a = String(fromKey || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const b = String(toKey || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!a || !b) return 0;
  const msA = Date.UTC(Number(a[1]), Number(a[2]) - 1, Number(a[3]));
  const msB = Date.UTC(Number(b[1]), Number(b[2]) - 1, Number(b[3]));
  return Math.round((msB - msA) / 86400000);
}

export function migrateLegacyBoxToFsrs(box: number = 0, todayKey: string = '2026-12-12'): FsrsState {
  const safeBox = clamp(Math.round(Number(box) || 0), 0, 5);
  const initStabilities = [0.4, 1.0, 2.5, 6.0, 14.0, 30.0];
  const s = initStabilities[safeBox] ?? 0.4;
  const d = clamp(5.0 - safeBox * 0.25, 1, 10);
  return {
    s,
    d: Number(d.toFixed(4)),
    reps: safeBox,
    lapses: 0,
    lastReview: todayKey,
    state: safeBox > 0 ? 'review' : 'new'
  };
}

export function normalizeFsrsState(card: Pick<FsrsCard, 'box' | 'fsrs'>, todayKey: string): FsrsState {
  const raw = card?.fsrs;
  if (raw && Number.isFinite(raw.s) && Number.isFinite(raw.d)) {
    return {
      s: clamp(raw.s, 0.1, 36500),
      d: clamp(raw.d, 1, 10),
      reps: Math.max(0, Math.round(Number(raw.reps || 0))),
      lapses: Math.max(0, Math.round(Number(raw.lapses || 0))),
      lastReview: String(raw.lastReview || todayKey),
      state: raw.state === 'learning' || raw.state === 'review' || raw.state === 'relearning' ? raw.state : 'new'
    };
  }
  return migrateLegacyBoxToFsrs(Number(card?.box || 0), todayKey);
}

export function computeRetrievability(elapsedDays: number, stability: number): number {
  const t = Math.max(0, Number.isFinite(elapsedDays) ? elapsedDays : 0);
  const s = clamp(Number.isFinite(stability) ? stability : 0.4, 0.1, 36500);
  return clamp((1 + FSRS_FACTOR * (t / s)) ** FSRS_DECAY, 0, 1);
}

export function examDaysForSubject(
  subjectId: string | undefined,
  countdowns: ReadonlyArray<{ date?: string; subjectId?: string; title?: string }>,
  todayKey: string
): number | null {
  const sid = String(subjectId || '').replace(/^ps_/, '').trim();
  let best: number | null = null;
  for (const c of countdowns || []) {
    if (!c?.date) continue;
    const cSub = String(c.subjectId || '').replace(/^ps_/, '').trim();
    if (cSub && sid && cSub !== sid) continue;
    const dd = diffDaysKey(todayKey, String(c.date));
    if (dd < 0 || dd > 14) continue;
    if (best === null || dd < best) best = dd;
  }
  return best;
}

export function targetRetentionForExam(examDaysLeft: number | null | undefined): number {
  if (examDaysLeft === null || examDaysLeft === undefined || !Number.isFinite(examDaysLeft)) return 0.90;
  if (examDaysLeft < 0 || examDaysLeft > 14) return 0.90;
  return Number((0.90 + 0.05 * clamp((14 - examDaysLeft) / 14, 0, 1)).toFixed(4));
}

function nextIntervalDays(stability: number, targetRetention: number, rating: FsrsRating): number {
  if (rating === 1) return 0;
  const r = clamp(targetRetention, 0.75, 0.98);
  const raw = (stability / FSRS_FACTOR) * ((r ** (1 / FSRS_DECAY)) - 1);
  return Math.max(1, Math.min(3650, Math.round(raw)));
}

function initDifficulty(rating: FsrsRating): number {
  const w4 = FSRS_WEIGHTS[4]!;
  const w5 = FSRS_WEIGHTS[5]!;
  return clamp(w4 - Math.exp(w5 * (rating - 1)) + 1, 1, 10);
}

function nextDifficulty(d: number, rating: FsrsRating): number {
  const w4 = FSRS_WEIGHTS[4]!;
  const w6 = FSRS_WEIGHTS[6]!;
  const w7 = FSRS_WEIGHTS[7]!;
  const deltaD = -w6 * (rating - 3);
  const nextD = d + deltaD * ((10 - d) / 9);
  const d0Easy = initDifficulty(4);
  return clamp(w7 * d0Easy + (1 - w7) * nextD, 1, 10);
}

function formatIntervalLabel(days: number): string {
  if (days <= 0) return '<10m';
  if (days === 1) return '1d';
  if (days < 30) return `${days}d`;
  if (days < 365) return `${Math.round(days / 30)}mo`;
  return `${(days / 365).toFixed(1)}y`;
}

function rawScheduleSingle(
  st: FsrsState,
  rating: FsrsRating,
  todayKey: string,
  targetRet: number
): { intervalDays: number; nextState: FsrsState } {
  const elapsed = Math.max(0, diffDaysKey(st.lastReview || todayKey, todayKey));
  const r = computeRetrievability(elapsed, st.s);

  let nextS: number;
  let nextD: number;
  let nextLapses = st.lapses;
  let nextReps = st.reps + 1;
  let cardState: FsrsState['state'] = 'review';

  if (st.state === 'new' && st.reps === 0) {
    nextS = clamp(FSRS_WEIGHTS[rating - 1] ?? 0.4, 0.1, 36500);
    nextD = initDifficulty(rating);
    if (rating === 1) {
      cardState = 'learning';
      nextLapses += 1;
    } else if (rating === 2 || rating === 3) {
      cardState = 'review';
    }
  } else {
    nextD = nextDifficulty(st.d, rating);
    if (rating === 1) {
      const w11 = FSRS_WEIGHTS[11]!;
      const w12 = FSRS_WEIGHTS[12]!;
      const w13 = FSRS_WEIGHTS[13]!;
      const w14 = FSRS_WEIGHTS[14]!;
      const forgetS = w11 * (nextD ** -w12) * (((st.s + 1) ** w13) - 1) * Math.exp(w14 * (1 - r));
      nextS = clamp(Math.min(st.s * 0.85, forgetS), 0.1, 36500);
      nextLapses += 1;
      cardState = 'relearning';
    } else {
      const w8 = FSRS_WEIGHTS[8]!;
      const w9 = FSRS_WEIGHTS[9]!;
      const w10 = FSRS_WEIGHTS[10]!;
      const w15 = FSRS_WEIGHTS[15]!;
      const w16 = FSRS_WEIGHTS[16]!;
      const hardPenalty = rating === 2 ? w15 : 1;
      const easyBonus = rating === 4 ? w16 : 1;
      const recallMult = 1 + Math.exp(w8) * (11 - nextD) * (st.s ** -w9) * (Math.exp(w10 * (1 - r)) - 1) * hardPenalty * easyBonus;
      nextS = clamp(st.s * recallMult, 0.1, 36500);
      cardState = 'review';
    }
  }

  let intervalDays = nextIntervalDays(nextS, targetRet, rating);
  if (examDaysLeftCap(targetRet) && intervalDays > 14 && targetRet > 0.90) {
    intervalDays = Math.max(1, Math.min(intervalDays, Math.round(14 * (0.96 - (targetRet - 0.90) * 6))));
  }

  return {
    intervalDays,
    nextState: {
      s: Number(nextS.toFixed(4)),
      d: Number(nextD.toFixed(4)),
      reps: nextReps,
      lapses: nextLapses,
      lastReview: todayKey,
      state: cardState
    }
  };
}

function examDaysLeftCap(targetRet: number): boolean {
  return targetRet > 0.9001;
}

export function previewRatings(
  card: FsrsCard,
  todayKey: string,
  examDaysLeft: number | null = null
): FsrsPreviewMap {
  const st = normalizeFsrsState(card, todayKey);
  const targetRet = targetRetentionForExam(examDaysLeft);

  const raw1 = rawScheduleSingle(st, 1, todayKey, targetRet);
  const raw2 = rawScheduleSingle(st, 2, todayKey, targetRet);
  const raw3 = rawScheduleSingle(st, 3, todayKey, targetRet);
  const raw4 = rawScheduleSingle(st, 4, todayKey, targetRet);

  // Strict monotonic invariant: I(1) <= I(2) <= I(3) <= I(4)
  const i1 = Math.max(0, raw1.intervalDays);
  const i2 = Math.max(i1, Math.max(1, raw2.intervalDays));
  const i3 = Math.max(i2, raw3.intervalDays);
  const i4 = Math.max(i3, raw4.intervalDays);

  const mk = (rating: FsrsRating, intervalDays: number, fsrs: FsrsState): FsrsRatingPreview => ({
    rating,
    intervalDays,
    label: formatIntervalLabel(intervalDays),
    nextDue: addDaysKey(todayKey, intervalDays),
    fsrs
  });

  return {
    1: mk(1, i1, raw1.nextState),
    2: mk(2, i2, raw2.nextState),
    3: mk(3, i3, raw3.nextState),
    4: mk(4, i4, raw4.nextState)
  };
}

export function scheduleFsrsReview(
  card: FsrsCard,
  rating: FsrsRating,
  todayKey: string,
  examDaysLeft: number | null = null
): FsrsRatingPreview {
  const map = previewRatings(card, todayKey, examDaysLeft);
  return map[rating] || map[3];
}
