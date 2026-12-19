import { evaluateCasExpression } from '../cas/index.ts';
import { computeAdaptiveSchedule } from '../planner/scheduler.ts';
import { previewRatings, scheduleFsrsReview } from '../fsrs/fsrs.ts';
import { buildCopilotContext } from '../copilot/context-graph.ts';

interface PendingJob {
  readonly resolve: (val: unknown) => void;
  readonly reject: (err: Error) => void;
  readonly timer: ReturnType<typeof setTimeout>;
  readonly cleanupAbort: () => void;
}

const REQUEST_TIMEOUT_MS = 8000;

const isStop = (err: unknown): boolean => err instanceof Error && (err.name === 'AbortError' || err.name === 'TimeoutError');

function rankNotesLocal(query: string, docs: readonly NoteSearchDoc[], limit: number = 25): RankedNoteHit[] {
  const qLow = String(query || '').trim().toLowerCase();
  if (!qLow) return [];
  const hits: RankedNoteHit[] = [];
  for (const d of docs) {
    const title = String(d.title || '').toLowerCase();
    const body = String(d.body || '');
    const bodyLow = body.toLowerCase();
    let score = 0;
    if (title.includes(qLow)) score += 4;
    if (bodyLow.includes(qLow)) score += 2;
    if (score > 0) {
      hits.push({ id: d.id, score, snippet: body.slice(0, 120).replace(/\s+/g, ' ').trim() });
    }
  }
  hits.sort((a, b) => (b.score - a.score) || a.id.localeCompare(b.id));
  return hits.slice(0, Math.max(1, limit));
}

export function createComputeClient(opts?: { timeoutMs?: number }): ComputeClientApi {
  let worker: Worker | null = null;
  let workerActive = false;
  let lastActiveAt = 0;
  let nextId = 1;
  const timeoutMs = Number(opts?.timeoutMs) > 0 ? Number(opts?.timeoutMs) : REQUEST_TIMEOUT_MS;
  const pending = new Map<number, PendingJob>();

  const rejectAll = (reason: string, isTimeout?: boolean) => {
    for (const [, job] of pending.entries()) {
      clearTimeout(job.timer);
      job.cleanupAbort();
      const err = new Error(reason);
      if (isTimeout) err.name = 'TimeoutError';
      job.reject(err);
    }
    pending.clear();
  };

  const ensureWorker = (): Worker | null => {
    if (worker) return worker;
    if (typeof Worker !== 'function') return null;
    try {
      const buildTag = encodeURIComponent(String((globalThis as { APP_BUILD?: string }).APP_BUILD || 'dev'));
      worker = new Worker(`dist/compute-worker.js?v=${buildTag}`);
      worker.addEventListener('message', (ev: MessageEvent<ComputeWorkerResponse>) => {
        const msg = ev.data;
        if (!msg) return;
        if (msg.type === 'ready') {
          workerActive = true;
          return;
        }
        if (typeof msg.id !== 'number') return;
        workerActive = true;
        lastActiveAt = Date.now();
        const job = pending.get(msg.id);
        if (!job) return;
        pending.delete(msg.id);
        clearTimeout(job.timer);
        job.cleanupAbort();
        if (msg.cancelled) {
          job.reject(new DOMException('Aborted', 'AbortError'));
        } else if (msg.ok) {
          job.resolve(msg.result);
        } else {
          job.reject(new Error(msg.error || 'Compute worker error'));
        }
      });
      worker.addEventListener('error', (err) => {
        workerActive = false;
        const w = worker;
        worker = null;
        try { w?.terminate(); } catch (_) {}
        rejectAll(err?.message || 'Compute worker crashed');
      });
      return worker;
    } catch {
      worker = null;
      workerActive = false;
      return null;
    }
  };

  const callWorker = <T>(op: ComputeWorkerOp, payload: unknown, signal?: AbortSignal): Promise<T> => {
    if (signal?.aborted) {
      return Promise.reject(new DOMException('Aborted', 'AbortError'));
    }
    const w = ensureWorker();
    if (!w) return Promise.reject(new Error('Worker unavailable'));

    const id = nextId++;
    return new Promise<T>((resolve, reject) => {
      const onAbort = () => {
        const job = pending.get(id);
        if (!job) return;
        pending.delete(id);
        clearTimeout(job.timer);
        try { w.postMessage({ id, cancel: true } satisfies ComputeWorkerRequest); } catch (_) {}
        reject(new DOMException('Aborted', 'AbortError'));
      };
      if (signal) signal.addEventListener('abort', onAbort, { once: true });

      const timer = setTimeout(() => {
        const job = pending.get(id);
        if (!job) return;
        pending.delete(id);
        job.cleanupAbort();
        try { w.terminate(); } catch (_) {}
        if (worker === w) {
          worker = null;
          workerActive = false;
        }
        const tErr = new Error(`Timeout: ${op}`);
        tErr.name = 'TimeoutError';
        job.reject(tErr);
        rejectAll(`Timeout: ${op}`, true);
      }, timeoutMs);

      pending.set(id, {
        resolve: resolve as (v: unknown) => void,
        reject,
        timer,
        cleanupAbort: () => {
          if (signal) signal.removeEventListener('abort', onAbort);
        }
      });

      try {
        lastActiveAt = Date.now();
        w.postMessage({ id, op, payload } satisfies ComputeWorkerRequest);
      } catch (err) {
        pending.delete(id);
        clearTimeout(timer);
        if (signal) signal.removeEventListener('abort', onAbort);
        reject(err instanceof Error ? err : new Error('Failed to post message to compute worker'));
      }
    });
  };

  const run = async <T>(op: ComputeWorkerOp, payload: unknown, fb: () => T, signal?: AbortSignal): Promise<T> => {
    try { return await callWorker<T>(op, payload, signal); }
    catch (err) { if (isStop(err)) throw err; return fb(); }
  };

  return {
    casEval: (expr: string, signal?: AbortSignal): Promise<CasEvalResult> =>
      run('cas.eval', { expr }, () => evaluateCasExpression(expr), signal),
    casBatch: (exprs: string[], signal?: AbortSignal): Promise<CasEvalResult[]> =>
      run('cas.batch', { exprs }, () => exprs.map((ex) => evaluateCasExpression(ex)), signal),
    notesSearch: (query: string, docs: NoteSearchDoc[], limit: number = 25, signal?: AbortSignal): Promise<RankedNoteHit[]> =>
      run('notes.search', { query, docs, limit }, () => rankNotesLocal(query, docs, limit), signal),
    timetableParse: (text: string, opts: Record<string, unknown> = {}, signal?: AbortSignal): Promise<Record<string, unknown>> =>
      callWorker<Record<string, unknown>>('timetable.parse', { text, opts }, signal),
    gpaSweep: (state: unknown, targetGpa?: number, signal?: AbortSignal): Promise<Record<string, unknown>> =>
      callWorker<Record<string, unknown>>('gpa.sweep', { state, targetGpa }, signal),
    planSchedule: (input: ScheduleInput, signal?: AbortSignal): Promise<ScheduleOutput> =>
      run('planner.schedule', input, () => computeAdaptiveSchedule(input), signal),
    fsrsPreview: (card: FsrsCard, todayKey: string, examDaysLeft: number | null = null, signal?: AbortSignal): Promise<FsrsPreviewMap> =>
      run('fsrs.preview', { card, todayKey, examDaysLeft }, () => previewRatings(card, todayKey, examDaysLeft), signal),
    fsrsReview: (card: FsrsCard, rating: FsrsRating, todayKey: string, examDaysLeft: number | null = null, signal?: AbortSignal): Promise<FsrsRatingPreview> =>
      run('fsrs.review', { card, rating, todayKey, examDaysLeft }, () => scheduleFsrsReview(card, rating, todayKey, examDaysLeft), signal),
    copilotContext: (req: CopilotContextRequest, signal?: AbortSignal): Promise<CopilotContextResponse> =>
      run('copilot.context', req, () => buildCopilotContext(req), signal),
    isWorkerActive(): boolean {
      return workerActive;
    },
    getPendingCount(): number {
      return pending.size;
    },
    getLastActiveAt(): number {
      return lastActiveAt;
    },
    terminate(): void {
      workerActive = false;
      const w = worker;
      worker = null;
      try { w?.terminate(); } catch (_) {}
      rejectAll('Compute client terminated');
    }
  };
}

let singletonClient: ComputeClientApi | null = null;

export function getComputeClient(): ComputeClientApi {
  if (!singletonClient) singletonClient = createComputeClient();
  return singletonClient;
}
