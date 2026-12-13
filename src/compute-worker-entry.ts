import { evaluateCasExpression } from './cas/index.ts';
import { parseText } from './features/timetable/layout-parser.js';
import { computeAdaptiveSchedule } from './planner/scheduler.ts';
import { previewRatings, scheduleFsrsReview } from './fsrs/fsrs.ts';
import { buildCopilotContext } from './copilot/context-graph.ts';

interface WorkerScopeLike {
  postMessage(msg: ComputeWorkerResponse): void;
  addEventListener(type: 'message', listener: (ev: MessageEvent<ComputeWorkerRequest>) => void): void;
}

const workerSelf = globalThis as unknown as WorkerScopeLike;
const cancelledIds = new Set<number>();

const SHSID_PERCENT_BANDS: ReadonlyArray<readonly [number, number]> = [
  [93, 4.5],
  [88, 4.2],
  [83, 3.9],
  [78, 3.6],
  [73, 3.3],
  [68, 3.0],
  [60, 2.6],
  [0, 0.0]
];

const DEFAULT_LEVEL_OFFSETS: Record<string, number> = {
  AP: 0, AL: 0, IB: 0, 'H+': -0.1, H: -0.2, 'S+': -0.35, S: -0.5, IX: -0.2, C5: -0.3, I34: -0.4, I2: -0.5
};

function shsidBasePoint(score: number): number {
  for (const [minScore, pts] of SHSID_PERCENT_BANDS) {
    if (score >= minScore) return pts;
  }
  return 0;
}

function rankNotesBm25(
  query: string,
  docs: readonly NoteSearchDoc[],
  limit: number = 25
): RankedNoteHit[] {
  const qNorm = String(query || '').trim().toLowerCase();
  if (!qNorm || !docs.length) return [];
  const terms = [...new Set(qNorm.split(/[\s,.;:!?/\\()[\]{}"'`]+/).filter(Boolean))];
  if (!terms.length) return [];

  const nDocs = docs.length;
  const df = new Map<string, number>();
  for (const term of terms) df.set(term, 0);
  for (const d of docs) {
    const hay = `${d.title || ''}\n${(d.tags || []).join(' ')}\n${d.body || ''}`.toLowerCase();
    for (const term of terms) {
      if (hay.includes(term)) df.set(term, (df.get(term) ?? 0) + 1);
    }
  }

  const hits: RankedNoteHit[] = [];
  for (const d of docs) {
    const titleLow = String(d.title || '').toLowerCase();
    const tagsLow = (d.tags || []).join(' ').toLowerCase();
    const bodyLow = String(d.body || '').toLowerCase();
    let score = 0;
    let firstPos = -1;

    if (titleLow.includes(qNorm)) score += 6;
    if (bodyLow.includes(qNorm)) score += 3;

    for (const term of terms) {
      const docFreq = df.get(term) ?? 0;
      if (docFreq === 0) continue;
      const idf = Math.log(1 + (nDocs - docFreq + 0.5) / (docFreq + 0.5));
      let tf = 0;
      if (titleLow.includes(term)) tf += 2.5;
      if (tagsLow.includes(term)) tf += 2.0;
      const idx = bodyLow.indexOf(term);
      if (idx >= 0) {
        tf += 1.0;
        if (firstPos < 0 || idx < firstPos) firstPos = idx;
      }
      if (tf > 0) score += idf * ((tf * 2.2) / (tf + 1.2));
    }
    if (score > 0) {
      const rawBody = String(d.body || '');
      const start = firstPos > 30 ? firstPos - 24 : 0;
      const snippet = rawBody.slice(start, start + 120).replace(/\s+/g, ' ').trim();
      hits.push({ id: d.id, score: Number(score.toFixed(4)), snippet });
    }
  }
  hits.sort((a, b) => (b.score - a.score) || a.id.localeCompare(b.id));
  return hits.slice(0, Math.max(1, Math.min(200, limit)));
}

interface SweepCourse {
  readonly label: string;
  readonly score: number;
  readonly credit: number;
  readonly offset: number;
}

function collectSweepCourses(stateRaw: unknown): SweepCourse[] {
  const st = (stateRaw || {}) as Record<string, unknown>;
  const out: SweepCourse[] = [];
  if (Array.isArray(st.courses)) {
    for (const item of st.courses as Array<Record<string, unknown>>) {
      const sc = Number(item?.score);
      if (!Number.isFinite(sc)) continue;
      const cr = Number(item?.credit);
      const lvl = String(item?.levelId || item?.level || 'H');
      const off = typeof item?.offset === 'number' ? item.offset : (DEFAULT_LEVEL_OFFSETS[lvl] ?? -0.2);
      out.push({ label: String(item?.name || item?.title || 'Course'), score: sc, credit: Number.isFinite(cr) && cr > 0 ? cr : 1, offset: off });
    }
    return out;
  }
  const sems = (st.semesters || {}) as Record<string, Record<string, Record<string, unknown>>>;
  for (const [semKey, map] of Object.entries(sems)) {
    if (!map || typeof map !== 'object') continue;
    for (const [slotId, entry] of Object.entries(map)) {
      if (!entry || typeof entry !== 'object') continue;
      const sc = Number(entry.score);
      if (!Number.isFinite(sc)) continue;
      const cr = Number(entry.credit);
      const lvl = String(entry.levelId || 'H');
      const off = typeof entry.offset === 'number' ? entry.offset : (DEFAULT_LEVEL_OFFSETS[lvl] ?? -0.2);
      out.push({ label: `${semKey}:${slotId}`, score: sc, credit: Number.isFinite(cr) && cr > 0 ? cr : 1, offset: off });
    }
  }
  return out;
}

function runGpaSweep(id: number, stateRaw: unknown, targetGpa?: number): Record<string, unknown> {
  const courses = collectSweepCourses(stateRaw);
  const totalCredits = courses.reduce((s, c) => s + c.credit, 0);
  const pointFor = (sc: number, off: number) => Math.max(0, shsidBasePoint(sc) + off);
  const totalPoints = courses.reduce((s, c) => s + pointFor(c.score, c.offset) * c.credit, 0);
  const baselineGpa = totalCredits > 0 ? totalPoints / totalCredits : null;

  const deltas: Array<{
    courseTitle: string;
    currentScore: number;
    plusFiveGpa: number | null;
    deltaGpa: number;
  }> = [];

  for (const c of courses) {
    if (cancelledIds.has(id)) break;
    if (baselineGpa === null || c.score >= 100) continue;
    const nextPts = totalPoints + (pointFor(Math.min(100, c.score + 5), c.offset) - pointFor(c.score, c.offset)) * c.credit;
    const nextGpa = nextPts / totalCredits;
    deltas.push({
      courseTitle: c.label,
      currentScore: c.score,
      plusFiveGpa: Number(nextGpa.toFixed(4)),
      deltaGpa: Number((nextGpa - baselineGpa).toFixed(4))
    });
  }
  deltas.sort((a, b) => b.deltaGpa - a.deltaGpa);
  return {
    overallGpa: baselineGpa !== null ? Number(baselineGpa.toFixed(4)) : null,
    targetGpa: typeof targetGpa === 'number' ? targetGpa : null,
    courseCount: courses.length,
    topLeverage: deltas.slice(0, 8)
  };
}

function handleMessage(ev: MessageEvent<ComputeWorkerRequest>): void {
  const req = ev.data;
  if (!req || typeof req.id !== 'number') return;
  const id = req.id;
  if (req.cancel) {
    cancelledIds.add(id);
    workerSelf.postMessage({ id, ok: false, cancelled: true, error: 'Cancelled' });
    return;
  }

  try {
    if (req.op === 'cas.eval') {
      const p = (req.payload || {}) as { expr?: string };
      const res = evaluateCasExpression(String(p.expr || ''));
      workerSelf.postMessage({ id, ok: true, result: res });
      return;
    }
    if (req.op === 'cas.batch') {
      const p = (req.payload || {}) as { exprs?: string[] };
      const exprs = Array.isArray(p.exprs) ? p.exprs : [];
      const out: CasEvalResult[] = [];
      for (const ex of exprs) {
        if (cancelledIds.has(id)) {
          cancelledIds.delete(id);
          workerSelf.postMessage({ id, ok: false, cancelled: true, error: 'Cancelled' });
          return;
        }
        out.push(evaluateCasExpression(String(ex || '')));
      }
      workerSelf.postMessage({ id, ok: true, result: out });
      return;
    }
    if (req.op === 'notes.search') {
      const p = (req.payload || {}) as { query?: string; docs?: NoteSearchDoc[]; limit?: number };
      const hits = rankNotesBm25(String(p.query || ''), Array.isArray(p.docs) ? p.docs : [], p.limit ?? 25);
      workerSelf.postMessage({ id, ok: true, result: hits });
      return;
    }
    if (req.op === 'timetable.parse') {
      const p = (req.payload || {}) as { text?: string; opts?: Record<string, unknown> };
      const parsed = parseText(String(p.text || ''), p.opts || {});
      workerSelf.postMessage({ id, ok: true, result: parsed });
      return;
    }
    if (req.op === 'gpa.sweep') {
      const p = (req.payload || {}) as { state?: unknown; targetGpa?: number };
      const swept = runGpaSweep(id, p.state, p.targetGpa);
      if (cancelledIds.has(id)) {
        cancelledIds.delete(id);
        workerSelf.postMessage({ id, ok: false, cancelled: true, error: 'Cancelled' });
        return;
      }
      workerSelf.postMessage({ id, ok: true, result: swept });
      return;
    }
    if (req.op === 'planner.schedule') {
      const p = (req.payload || {}) as ScheduleInput;
      const planOut = computeAdaptiveSchedule(p);
      workerSelf.postMessage({ id, ok: true, result: planOut });
      return;
    }
    if (req.op === 'fsrs.preview') {
      const p = (req.payload || {}) as { card?: FsrsCard; todayKey?: string; examDaysLeft?: number | null };
      const map = previewRatings(p.card || { front: '', back: '' }, String(p.todayKey || '2026-12-12'), p.examDaysLeft ?? null);
      workerSelf.postMessage({ id, ok: true, result: map });
      return;
    }
    if (req.op === 'fsrs.review') {
      const p = (req.payload || {}) as { card?: FsrsCard; rating?: FsrsRating; todayKey?: string; examDaysLeft?: number | null };
      const rev = scheduleFsrsReview(p.card || { front: '', back: '' }, (p.rating || 3) as FsrsRating, String(p.todayKey || '2026-12-12'), p.examDaysLeft ?? null);
      workerSelf.postMessage({ id, ok: true, result: rev });
      return;
    }
    if (req.op === 'copilot.context') {
      const p = (req.payload || {}) as CopilotContextRequest;
      const out = buildCopilotContext(p);
      workerSelf.postMessage({ id, ok: true, result: out });
      return;
    }
    workerSelf.postMessage({ id, ok: false, error: `Unknown op: ${String(req.op)}` });
  } catch (err) {
    workerSelf.postMessage({
      id,
      ok: false,
      error: err instanceof Error ? err.message : 'Worker execution failed'
    });
  } finally {
    cancelledIds.delete(id);
  }
}

workerSelf.addEventListener('message', handleMessage);
workerSelf.postMessage({ type: 'ready', version: 'noema-compute-v1' });
