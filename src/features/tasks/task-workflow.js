/**
 * @fileoverview 4-State Task Workflow Engine (`todo` -> `in_progress` -> `correction` -> `done`)
 * and idempotent Mistake Log synchronization. Bundled lazily inside `dist/study.js`.
 */
import { getStore } from '../../core/env.js';
import { t } from '../../core/i18n.js';
import { invalidateAdaptivePlans } from '../../core/tasks.js';

export function priLabel(p) {
  return t(`pri_${p}`) || p;
}

/**
 * Resolve normalized 4-state workflow status: 'todo' | 'in_progress' | 'correction' | 'done'.
 * @param {any} task
 * @returns {'todo'|'in_progress'|'correction'|'done'}
 */
export function getTaskWorkflowStatus(task) {
  const raw = task?.raw || task || {};
  if (task?.done || raw.done === true || raw.status === 'done') return 'done';
  if (raw.status === 'correction') return 'correction';
  if (raw.status === 'in_progress' || Boolean(raw.inProgress)) return 'in_progress';
  if (raw.category === 'correction' && !raw.status) return 'correction';
  return 'todo';
}

export function syncCorrectionToMistakeLog(task, store = getStore()) {
  if (!task || !store?.all) return null;
  const raw = task.raw || task;
  const cat = String(task.category || raw.category || '').toLowerCase();
  const st = String(task.status || raw.status || '').toLowerCase();
  const tags = Array.isArray(task.tags || raw.tags) ? (task.tags || raw.tags) : [];
  const isCorr = st === 'correction' || cat === 'correction' || tags.some((tg) => String(tg).toLowerCase() === 'correction');
  if (!isCorr) return null;
  const taskId = String(task.id || '');
  if (!taskId) return null;
  const existing = (store.all('mistakes') || []).find((m) => m && !m._del && m.sourceTaskId === taskId);
  const topic = String(task.title || raw.title || 'Correction').trim();
  const subjectId = String(task.subjectId || raw.subjectId || '');
  if (existing) {
    if (existing.topic !== topic || existing.subjectId !== subjectId) {
      store.patch('mistakes', existing.id, { topic, subjectId });
    }
    return existing;
  }
  return store.add('mistakes', {
    sourceTaskId: taskId,
    topic,
    subjectId,
    fix: String(task.desc || raw.desc || '').trim(),
    reviewed: false,
    createdAt: new Date().toISOString()
  });
}

/**
 * Transition a task across the 4-state pipeline ('todo' -> 'in_progress' -> 'correction' -> 'done')
 * with full undo callback and idempotent Mistake Log sync on 'correction'.
 * @param {any} task
 * @param {'todo'|'in_progress'|'correction'|'done'} nextStatus
 * @param {{ store?: any }} [deps]
 */
export function setTaskWorkflowStatus(task, nextStatus, deps = {}) {
  const store = deps.store || getStore();
  if (!store || !task) return () => {};
  const valid = ['todo', 'in_progress', 'correction', 'done'].includes(nextStatus) ? nextStatus : 'todo';
  const isTodo = task.kind === 'todo' || task.collection === 'todos';
  const col = isTodo ? 'todos' : 'homework';
  const live = store.get?.(col, task.id) || task.raw || {};
  const prevPatch = isTodo
    ? { done: Boolean(live.done), status: live.status || 'todo', inProgress: Boolean(live.inProgress), completedAt: live.completedAt || '' }
    : { status: live.status || 'todo', inProgress: Boolean(live.inProgress), completedAt: live.completedAt || '' };

  const isDone = valid === 'done';
  const isInProg = valid === 'in_progress';
  const patch = isTodo
    ? { done: isDone, status: valid, inProgress: isInProg, completedAt: isDone ? new Date().toISOString() : '' }
    : { status: valid, inProgress: isInProg, completedAt: isDone ? new Date().toISOString() : '' };

  store.patch(col, task.id, patch);
  if (valid === 'correction' || (isDone && (live.status === 'correction' || live.category === 'correction'))) {
    syncCorrectionToMistakeLog({ ...live, id: task.id, status: valid === 'correction' ? 'correction' : live.status }, store);
  }
  invalidateAdaptivePlans(store);
  return () => {
    store.patch(col, task.id, prevPatch);
    invalidateAdaptivePlans(store);
  };
}
