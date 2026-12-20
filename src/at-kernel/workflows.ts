/**
 * @fileoverview Tier 4 Multi-Step Offline `@workflow:` Orchestrator (`src/at-kernel/workflows.ts`).
 * Deterministic local note pipelines (`study-pack`, `exam-brief`) with pure ghost preview
 * and single atomic Undo closures reverting all Store mutations + note text.
 */
import { extractCardsFromNote, cleanSubjectId } from '../fsrs/note-extractor.ts';
import { migrateLegacyBoxToFsrs } from '../fsrs/fsrs.ts';
import { buildCopilotContext } from '../copilot/context-graph.ts';
import { buildScheduleInputFromStore, computeAdaptiveSchedule } from '../planner/scheduler.ts';
import type { AtCommitResult, AtGhostPrediction, AtRuntimeContext } from './types.ts';

export function pad2(n: number): string {
  const v = Math.floor(Math.max(0, n));
  return v < 10 ? `0${v}` : String(v);
}

export function addDaysKey(dayKey: string, delta: number): string {
  const m = String(dayKey || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return dayKey;
  const dt = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]) + delta));
  return `${dt.getUTCFullYear()}-${pad2(dt.getUTCMonth() + 1)}-${pad2(dt.getUTCDate())}`;
}

export function todayKeyFromCtx(ctx: AtRuntimeContext): string {
  if (ctx.todayKey) return ctx.todayKey;
  if (ctx.u?.today) return String(ctx.u.today());
  const d = ctx.nowDate || new Date();
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export function parseWorkflowMatch(textBeforeCaret: string): {
  name: 'study-pack' | 'exam-brief';
  lineStart: number;
  cmdStart: number;
  cmdEnd: number;
  lineKey: string;
} | null {
  const raw = String(textBeforeCaret || '');
  const lineStart = raw.lastIndexOf('\n') + 1;
  const line = raw.slice(lineStart);
  const m = line.match(/@(?:workflow|agent):\s*(study-?pack|exam-?brief)\s*$/i);
  if (!m) return null;
  const norm = m[1]!.toLowerCase().includes('study') ? 'study-pack' : 'exam-brief';
  const cmdStart = lineStart + (m.index ?? 0);
  return {
    name: norm,
    lineStart,
    cmdStart,
    cmdEnd: raw.length,
    lineKey: `${lineStart}:${line}`
  };
}

export function predictWorkflowLine(
  textBeforeCaret: string,
  ctx: AtRuntimeContext = {}
): AtGhostPrediction | null {
  const m = parseWorkflowMatch(textBeforeCaret);
  if (!m) return null;
  const zh = Boolean(ctx.isZh?.());
  const isStudyPack = m.name === 'study-pack';
  const label = isStudyPack
    ? (zh ? '↵ 运行工作流: Study Pack (提取闪卡+收集待办+排程检查)' : '↵ Run Workflow: Study Pack (Cards + Tasks + Schedule)')
    : (zh ? '↵ 运行工作流: Exam Brief (汇总错题/闪卡/公式清单)' : '↵ Run Workflow: Exam Brief (Cards + Mistakes + Formulas)');

  return {
    kind: 'workflow',
    tier: 4,
    cmd: `workflow:${m.name}`,
    arg: m.name,
    lineKey: m.lineKey,
    lineStart: m.lineStart,
    cmdStart: m.cmdStart,
    ghostText: '',
    pillLabel: label,
    previewSummary: label,
    pure: true
  };
}

function harvestChecklistItems(body: string): string[] {
  const items: string[] = [];
  for (const rawLine of String(body || '').split(/\r?\n/)) {
    const m = rawLine.match(/^\s*[-*]\s+\[\s\]\s+(.+)$/);
    if (!m) continue;
    const text = m[1]!.trim();
    if (!text || /@\[(?:HW|Task):/i.test(text)) continue;
    items.push(text);
  }
  return items;
}

interface StoreFlashcardRecord {
  id?: string;
  _del?: boolean;
  sourceKey?: string;
  front?: string;
  back?: string;
  subjectId?: string;
  noteId?: string;
  nextReview?: string;
  due?: string;
}

interface PatchedCardSnapshot {
  readonly id: string;
  readonly prev: {
    readonly front: string;
    readonly back: string;
    readonly subjectId: string;
    readonly noteId: string;
  };
}

interface WorkflowMatch {
  readonly name: 'study-pack' | 'exam-brief';
  readonly lineStart: number;
  readonly cmdStart: number;
  readonly cmdEnd: number;
  readonly lineKey: string;
}

function syncStudyPackFlashcards(
  store: Record<string, any>,
  noteId: string,
  subjectId: string,
  body: string,
  todayKey: string
): { created: number; updated: number; addedIds: string[]; patchedSnaps: PatchedCardSnapshot[] } {
  const addedIds: string[] = [];
  const patchedSnaps: PatchedCardSnapshot[] = [];
  let created = 0;
  let updated = 0;

  const existing = (store.all('flashcards') || []).filter((c: StoreFlashcardRecord) => c && !c._del);
  const bySource = new Map<string, StoreFlashcardRecord>();
  for (const c of existing) {
    if (typeof c.sourceKey === 'string' && c.sourceKey) bySource.set(c.sourceKey, c);
  }
  for (const ec of extractCardsFromNote({ id: noteId, subjectId, body })) {
    const hit = bySource.get(ec.sourceKey);
    if (hit && typeof hit.id === 'string') {
      if (hit.front !== ec.front || hit.back !== ec.back || (hit.subjectId || '') !== ec.subjectId) {
        patchedSnaps.push({
          id: hit.id,
          prev: { front: hit.front || '', back: hit.back || '', subjectId: hit.subjectId || '', noteId: hit.noteId || '' }
        });
        store.patch('flashcards', hit.id, { front: ec.front, back: ec.back, subjectId: ec.subjectId, noteId: ec.noteId });
        updated++;
      }
      continue;
    }
    const rec = store.add('flashcards', {
      front: ec.front,
      back: ec.back,
      subjectId: ec.subjectId,
      noteId: ec.noteId,
      sourceKey: ec.sourceKey,
      nextReview: todayKey,
      box: 0,
      fsrs: migrateLegacyBoxToFsrs(0, todayKey)
    });
    if (rec?.id) {
      addedIds.push(String(rec.id));
      bySource.set(ec.sourceKey, rec);
    }
    created++;
  }
  return { created, updated, addedIds, patchedSnaps };
}

function harvestStudyPackTodos(
  store: Record<string, any>,
  u: Record<string, any> | undefined,
  zh: boolean,
  ctx: AtRuntimeContext,
  noteId: string,
  subjectId: string,
  body: string,
  todayKey: string
): string[] {
  const g = globalThis as { __NOEMA_CHUNKS__?: Record<string, any>; __LANDSCAPE_NLP__?: Record<string, any> };
  const nlp = g.__NOEMA_CHUNKS__?.nlp || g.__LANDSCAPE_NLP__;
  const existingTitles = new Set<string>(
    (store.all('todos') || [])
      .filter((t: Record<string, any>) => t && !t._del)
      .map((t: Record<string, any>) => String(t.title || '').trim().toLowerCase())
  );
  const addedTodoIds: string[] = [];
  for (const rawTitle of harvestChecklistItems(body)) {
    const analyzed = nlp?.analyzeOmnibar ? nlp.analyzeOmnibar(rawTitle, { store, u, zh, now: ctx.nowDate || new Date() }) : null;
    const cleanTitle = String(analyzed?.cleanTitle || rawTitle).trim();
    if (!cleanTitle || existingTitles.has(cleanTitle.toLowerCase())) continue;
    existingTitles.add(cleanTitle.toLowerCase());
    const added = store.add('todos', {
      title: cleanTitle,
      done: false,
      completedAt: '',
      priority: analyzed?.priority === 'high' ? 'high' : 'normal',
      dueDate: String(analyzed?.dueDate || todayKey),
      subjectId: String(analyzed?.subjectId || subjectId || ''),
      estMinutes: Number(analyzed?.estMinutes || 25) || 25,
      notes: `Harvested from note ${noteId}`,
      pinned: false,
      subtasks: []
    });
    if (added?.id) addedTodoIds.push(String(added.id));
  }
  return addedTodoIds;
}

function executeStudyPackWorkflow(
  m: WorkflowMatch,
  store: Record<string, any> | undefined,
  u: Record<string, any> | undefined,
  ctx: AtRuntimeContext,
  zh: boolean,
  noteId: string,
  subjectId: string,
  body: string,
  todayKey: string
): AtCommitResult {
  let cardsDelta = 0;
  let addedCardIds: string[] = [];
  let patchedCardSnapshots: PatchedCardSnapshot[] = [];
  let addedTodoIds: string[] = [];

  if (store?.all && store?.add && store?.patch) {
    const cardRes = syncStudyPackFlashcards(store, noteId, subjectId, body, todayKey);
    cardsDelta = cardRes.created + cardRes.updated;
    addedCardIds = cardRes.addedIds;
    patchedCardSnapshots = cardRes.patchedSnaps;
    addedTodoIds = harvestStudyPackTodos(store, u, zh, ctx, noteId, subjectId, body, todayKey);
    store.flush?.();
  }

  const uObj = { today: () => String(u?.today?.() || todayKey), addDays: typeof u?.addDays === 'function' ? u.addDays.bind(u) : undefined };
  const sched = computeAdaptiveSchedule(buildScheduleInputFromStore(store || { all: () => [], settings: () => ({}), lessonsFor: () => [] }, uObj, ctx.nowDate || new Date()));

  const replacement = zh
    ? `> [Study Pack 已同步：+${cardsDelta} 张闪卡，+${addedTodoIds.length} 项待办 · 今日已排 ${sched.todayBlocks.length} 个时段]`
    : `> [Study Pack Synced: ${cardsDelta} cards, ${addedTodoIds.length} tasks · ${sched.todayBlocks.length} blocks scheduled today]`;

  return {
    ok: true,
    replacement,
    replaceStart: m.cmdStart,
    replaceEnd: m.cmdEnd,
    toastMsg: zh
      ? `Study Pack 完成：${cardsDelta} 闪卡，${addedTodoIds.length} 任务`
      : `Study Pack complete: ${cardsDelta} cards, ${addedTodoIds.length} tasks`,
    undo: () => {
      for (const cid of addedCardIds) store?.remove?.('flashcards', cid);
      for (const snap of patchedCardSnapshots) store?.patch?.('flashcards', snap.id, snap.prev);
      for (const tid of addedTodoIds) store?.remove?.('todos', tid);
      store?.flush?.();
    },
    createdIds: [...addedCardIds, ...addedTodoIds]
  };
}

function executeExamBriefWorkflow(
  m: WorkflowMatch,
  store: Record<string, any> | undefined,
  ctx: AtRuntimeContext,
  zh: boolean,
  noteId: string,
  subjectId: string,
  body: string,
  todayKey: string
): AtCommitResult {
  const copilot = buildCopilotContext({
    taskId: noteId,
    title: String(ctx.getNoteTitle?.() || body.slice(0, 80) || subjectId || 'Exam'),
    subjectId,
    notes: (store?.all?.('folio_note') || []).filter((n: Record<string, any>) => n && !n._del && !n.unspoken).map((n: Record<string, any>) => ({
      id: String(n.id),
      title: String(n.title || ''),
      body: String(n.body || ''),
      tags: Array.isArray(n.tags) ? n.tags : [],
      subjectId: String(n.subjectId || '')
    })),
    mistakes: (store?.all?.('mistakes') || []).filter((mk: Record<string, any>) => mk && !mk._del).map((mk: Record<string, any>) => ({
      id: String(mk.id),
      topic: String(mk.topic || ''),
      fix: String(mk.fix || ''),
      subjectId: cleanSubjectId(mk.subjectId),
      reviewed: Boolean(mk.reviewed)
    })),
    flashcards: (store?.all?.('flashcards') || []).filter((f: StoreFlashcardRecord) => f && !f._del).map((f: StoreFlashcardRecord) => ({
      id: String(f.id),
      subjectId: cleanSubjectId(f.subjectId),
      nextReview: f.nextReview ? String(f.nextReview) : '',
      due: f.due ? String(f.due) : ''
    })),
    todayKey
  });

  const formulas = [...new Set(copilot.notes.flatMap((n) => n.formulas || []))].slice(0, 4);
  const openTasks = (typeof store?.unifiedTasks === 'function' ? store.unifiedTasks({ includeDone: false }) : [])
    .filter((t: Record<string, any>) => !subjectId || cleanSubjectId(t.subjectId) === subjectId)
    .slice(0, 4);

  const lines: string[] = [
    zh ? `### 考前速览清单 (${subjectId || '综合'})` : `### Exam Review Brief (${subjectId || 'General'})`,
    zh ? `- 待复习 FSRS 闪卡：${copilot.dueFlashcardsCount} 张` : `- Due FSRS Flashcards: ${copilot.dueFlashcardsCount}`
  ];
  for (const mk of copilot.mistakes.slice(0, 3)) {
    lines.push(`- [ ] ${zh ? '错题' : 'Mistake'}: ${mk.topic}${mk.fix ? ` (${mk.fix})` : ''}`);
  }
  for (const fm of formulas) lines.push(`- Formula: \`${fm}\``);
  for (const tk of openTasks) {
    lines.push(`- [ ] @[${tk.kind === 'todo' ? 'Task' : 'HW'}: ${tk.title}|${tk.id}]`);
  }

  return {
    ok: true,
    replacement: lines.join('\n'),
    replaceStart: m.cmdStart,
    replaceEnd: m.cmdEnd,
    toastMsg: zh ? '已插入考前速览清单' : 'Inserted Exam Review Brief',
    undo: () => {}
  };
}

export function executeWorkflowLine(
  textBeforeCaret: string,
  ctx: AtRuntimeContext = {}
): AtCommitResult | null {
  const m = parseWorkflowMatch(textBeforeCaret);
  if (!m) return null;
  const store = ctx.storeRef || (globalThis as { Store?: Record<string, any> }).Store;
  const u = ctx.u || (globalThis as { U?: Record<string, any> }).U;
  const todayKey = todayKeyFromCtx(ctx);
  const zh = Boolean(ctx.isZh?.());
  const body = String(ctx.getNoteBody ? ctx.getNoteBody() : textBeforeCaret);
  const noteId = String(ctx.noteId || 'note');
  const subjectId = cleanSubjectId(ctx.subjectId);

  return m.name === 'study-pack'
    ? executeStudyPackWorkflow(m, store, u, ctx, zh, noteId, subjectId, body, todayKey)
    : executeExamBriefWorkflow(m, store, ctx, zh, noteId, subjectId, body, todayKey);
}
