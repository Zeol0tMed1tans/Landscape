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

export function createComputeClient(): ComputeClientApi {
  let worker: Worker | null = null;
  let workerActive = false;
  let nextId = 1;
  const pending = new Map<number, PendingJob>();

  const rejectAll = (reason: string) => {
    for (const [, job] of pending.entries()) {
      clearTimeout(job.timer);
      job.cleanupAbort();
      job.reject(new Error(reason));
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
        try { w.postMessage({ id, cancel: true } satisfies ComputeWorkerRequest); } catch (_) {}
        reject(new Error(`Compute worker timeout on ${op}`));
      }, REQUEST_TIMEOUT_MS);

      pending.set(id, {
        resolve: resolve as (v: unknown) => void,
        reject,
        timer,
        cleanupAbort: () => {
          if (signal) signal.removeEventListener('abort', onAbort);
        }
      });

      try {
        w.postMessage({ id, op, payload } satisfies ComputeWorkerRequest);
      } catch (err) {
        pending.delete(id);
        clearTimeout(timer);
        if (signal) signal.removeEventListener('abort', onAbort);
        reject(err instanceof Error ? err : new Error('Failed to post message to compute worker'));
      }
    });
  };

  return {
    async casEval(expr: string, signal?: AbortSignal): Promise<CasEvalResult> {
      try {
        return await callWorker<CasEvalResult>('cas.eval', { expr }, signal);
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') throw err;
        return evaluateCasExpression(expr);
      }
    },
    async casBatch(exprs: string[], signal?: AbortSignal): Promise<CasEvalResult[]> {
      try {
        return await callWorker<CasEvalResult[]>('cas.batch', { exprs }, signal);
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') throw err;
        return exprs.map((ex) => evaluateCasExpression(ex));
      }
    },
    async notesSearch(query: string, docs: NoteSearchDoc[], limit: number = 25, signal?: AbortSignal): Promise<RankedNoteHit[]> {
      try {
        return await callWorker<RankedNoteHit[]>('notes.search', { query, docs, limit }, signal);
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') throw err;
        return rankNotesLocal(query, docs, limit);
      }
    },
    async timetableParse(text: string, opts: Record<string, unknown> = {}, signal?: AbortSignal): Promise<Record<string, unknown>> {
      return callWorker<Record<string, unknown>>('timetable.parse', { text, opts }, signal);
    },
    async gpaSweep(state: unknown, targetGpa?: number, signal?: AbortSignal): Promise<Record<string, unknown>> {
      return callWorker<Record<string, unknown>>('gpa.sweep', { state, targetGpa }, signal);
    },
    async planSchedule(input: ScheduleInput, signal?: AbortSignal): Promise<ScheduleOutput> {
      try {
        return await callWorker<ScheduleOutput>('planner.schedule', input, signal);
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') throw err;
        return computeAdaptiveSchedule(input);
      }
    },
    async fsrsPreview(card: FsrsCard, todayKey: string, examDaysLeft: number | null = null, signal?: AbortSignal): Promise<FsrsPreviewMap> {
      try {
        return await callWorker<FsrsPreviewMap>('fsrs.preview', { card, todayKey, examDaysLeft }, signal);
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') throw err;
        return previewRatings(card, todayKey, examDaysLeft);
      }
    },
    async fsrsReview(card: FsrsCard, rating: FsrsRating, todayKey: string, examDaysLeft: number | null = null, signal?: AbortSignal): Promise<FsrsRatingPreview> {
      try {
        return await callWorker<FsrsRatingPreview>('fsrs.review', { card, rating, todayKey, examDaysLeft }, signal);
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') throw err;
        return scheduleFsrsReview(card, rating, todayKey, examDaysLeft);
      }
    },
    async copilotContext(req: CopilotContextRequest, signal?: AbortSignal): Promise<CopilotContextResponse> {
      try {
        return await callWorker<CopilotContextResponse>('copilot.context', req, signal);
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') throw err;
        return buildCopilotContext(req);
      }
    },
    isWorkerActive(): boolean {
      return workerActive;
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
