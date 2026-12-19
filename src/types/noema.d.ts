/**
 * Canonical Static Type Contracts for Vanir.
 * Checked strictly by `tsc --noEmit -p tsconfig.json` and `scripts/typecheck.mjs`.
 */

declare const IS_RELEASE_BUILD: boolean | undefined;

type StoreCollectionName =
  | 'subjects'
  | 'periods'
  | 'timetable'
  | 'homework'
  | 'todos'
  | 'events'
  | 'studySessions'
  | 'flashcards'
  | 'notes'
  | 'attendance'
  | 'countdowns'
  | 'toolLayout'
  | 'habits'
  | 'reading'
  | 'budget'
  | 'vocab'
  | 'plans'
  | 'mistakes'
  | 'essays'
  | 'formulas'
  | 'holidays'
  | 'hwFiles'
  | 'folio_subject'
  | 'folio_note'
  | 'folio_review';

interface StoreBaseRecord {
  id: string;
  _rev?: number;
  _upd?: number;
  _dev?: string;
  _del?: boolean;
  _dirty?: boolean;
  [key: string]: unknown;
}

interface SubjectRecord extends StoreBaseRecord {
  name: string;
  color?: string;
}

interface HomeworkRecord extends StoreBaseRecord {
  title: string;
  subjectId?: string;
  dueDate?: string;
  estMinutes?: number;
  status?: 'open' | 'todo' | 'in_progress' | 'correction' | 'done';
  priority?: string;
}

interface TodoRecord extends StoreBaseRecord {
  title: string;
  subjectId?: string;
  dueDate?: string;
  estMinutes?: number;
  done?: boolean;
  priority?: string;
}

interface NoteRecord extends StoreBaseRecord {
  title: string;
  body?: string;
  subjectId?: string;
  tags?: string[];
  updatedAt?: number;
}

interface StoreCollectionMap {
  subjects: SubjectRecord;
  periods: StoreBaseRecord;
  timetable: StoreBaseRecord;
  homework: HomeworkRecord;
  todos: TodoRecord;
  events: StoreBaseRecord;
  studySessions: StoreBaseRecord;
  flashcards: StoreBaseRecord;
  notes: NoteRecord;
  attendance: StoreBaseRecord;
  countdowns: StoreBaseRecord;
  toolLayout: StoreBaseRecord;
  habits: StoreBaseRecord;
  reading: StoreBaseRecord;
  budget: StoreBaseRecord;
  vocab: StoreBaseRecord;
  plans: StoreBaseRecord;
  mistakes: StoreBaseRecord;
  essays: StoreBaseRecord;
  formulas: StoreBaseRecord;
  holidays: StoreBaseRecord;
  hwFiles: StoreBaseRecord;
  folio_subject: StoreBaseRecord;
  folio_note: StoreBaseRecord;
  folio_review: StoreBaseRecord;
}

interface UnifiedTask {
  id: string;
  kind: 'homework' | 'todo';
  title: string;
  subjectId: string;
  dueDate: string;
  estMinutes: number;
  urgencyRank: number;
  priority: string;
  hwPriority: string;
  todoPriority: string;
  done: boolean;
  raw: Record<string, unknown>;
}

interface SettingsRecord {
  id: string;
  lang: 'en' | 'zh';
  theme: 'auto' | 'light' | 'dark' | 'midnight' | 'oled';
  v10Accent?: string;
  v10Density?: 'comfortable' | 'compact';
  v10Glass?: string;
  dailyCapMins?: number;
  defaultEstimate?: number;
  cutoff?: string;
  method?: 'mean' | 'weighted';
  gpaModel?: Record<string, unknown> | null;
  [key: string]: unknown;
}

interface StoreApi {
  init(): void;
  on(fn: (evt: unknown) => void): () => void;
  off(fn: (evt: unknown) => void): void;
  settings(): SettingsRecord;
  setSettings(patch: Partial<SettingsRecord>): void;
  all<K extends StoreCollectionName>(col: K): StoreCollectionMap[K][];
  all(col: string): StoreBaseRecord[];
  get(col: string, id: string): StoreBaseRecord | null;
  add(col: string, item: Record<string, unknown>): StoreBaseRecord;
  patch(col: string, id: string, patch: Record<string, unknown>): StoreBaseRecord;
  upsert(col: string, item: Record<string, unknown>): StoreBaseRecord;
  remove(col: string, id: string): void;
  restore(col: string, id: string): void;
  toggleHomework(id: string): StoreBaseRecord;
  toggleTodo(id: string): StoreBaseRecord;
  unifiedTasks(opts?: Record<string, unknown>): UnifiedTask[];
  activeSubjects(): SubjectRecord[];
  subjectName(id: string): string;
  addSubject(obj: { name: string; color?: string }): SubjectRecord;
  deleteSubject(id: string): void;
  stats(): { open: number; dueToday: number; overdue: number; done: number };
  todoStats(): { open: number; overdue: number; done: number };
  currentPeriod(): unknown;
  nextPeriod(): unknown;
  lessonsFor(dayKey: string): unknown[];
  eventsFor(dayKey: string): unknown[];
  setWeekRotation?(enabled: boolean, baseKey?: string): void;
  setWeekFor?(dayKey: string, week: 'A' | 'B'): 'A' | 'B';
  weekFor?(dayKey?: string): 'A' | 'B';
  exportText(): string;
  importEnvelope(env: unknown, mode: 'merge' | 'replace'): void;
  wipe(): void;
  flushDriverNow?(): Promise<void>;
  storageDriverName?(): string;
  [key: string]: unknown;
}

interface SyncApi {
  init(): void;
  on(fn: () => void): () => void;
  state(): { status: string; phase?: string; code?: string; deviceCount?: number; lastSync?: number; lastError?: string };
  isConfigured?(): boolean;
  newPairCode(): string;
  pair(code: string, url?: string): Promise<{ ok: boolean; error?: string }>;
  unpair(): void;
  now(): void;
  relayBase?(): string;
  withRelayQuery?(url: string): string;
  consumePairLink?(opts: { confirm: (info: unknown) => Promise<boolean> }): Promise<{ ok: boolean } | null>;
  [key: string]: unknown;
}

interface UtilApi {
  uid(prefix?: string): string;
  today(): string;
  addDays(dayKey: string, n: number): string;
  diffDays(a: string, b: string): number;
  weekStartKey(dayKey: string, startMonday?: boolean): string;
  mondayIndex(dayKey: string): number;
  isValidDateKey(key: string): boolean;
  toKey(d: Date | string): string;
  fromKey(key: string): Date;
  nowTime(): string;
  fmtMinutes(m: number): string;
  fmtDateShort(key: string, lang?: string): string;
  formatDateShort(key: string, lang?: string): string;
  formatDateLong(key: string, lang?: string): string;
  deepClone<T>(obj: T): T;
  colorFor(name: string): string;
  debounce<T extends (...args: never[]) => unknown>(fn: T, ms: number): T;
  [key: string]: unknown;
}

interface CalcApi {
  CUTOFF_DEFAULT?: string;
  rotationBaseDefault?(todayKey?: string): string;
  [key: string]: unknown;
}

interface ShsidGpaApi {
  VERSION: string;
  sanitizeState(state: unknown): Record<string, unknown>;
  computeSemester(sem: unknown, gradeLevel?: number): Record<string, unknown>;
  computeState(state: unknown): {
    overallGpa?: number;
    overallMax?: number;
    semesters?: unknown[];
    [key: string]: unknown;
  };
  maximumGpa(sem: unknown, gradeLevel?: number): number;
  [key: string]: unknown;
}

interface SciCalcApi {
  tryEvaluate(expr: string): { ok: boolean; value?: number; error?: string };
  [key: string]: unknown;
}

interface NoemaChunkMap {
  core: Record<string, unknown> | null;
  study: Record<string, unknown> | null;
  nlp: Record<string, unknown> | null;
  notes: Record<string, unknown> | null;
  compute?: ComputeClientApi | null;
}

interface CasEvalResult {
  ok: boolean;
  kind: 'rational' | 'unit' | 'symbolic' | 'matrix' | 'numeric' | 'error';
  formatted: string;
  exact?: string;
  numeric?: number;
  value?: number;
  unit?: string;
  dimensionError?: string;
  errorCode?: string;
}

type ComputeWorkerOp =
  | 'cas.eval'
  | 'cas.batch'
  | 'notes.search'
  | 'timetable.parse'
  | 'gpa.sweep'
  | 'planner.schedule'
  | 'fsrs.preview'
  | 'fsrs.review'
  | 'copilot.context';

interface ComputeWorkerRequest {
  id: number;
  cancel?: boolean;
  op?: ComputeWorkerOp;
  payload?: unknown;
}

interface ComputeWorkerResponse {
  id?: number;
  type?: 'ready';
  version?: string;
  ok?: boolean;
  result?: unknown;
  error?: string;
  cancelled?: boolean;
}

interface NoteSearchDoc {
  id: string;
  title: string;
  body: string;
  tags?: string[];
  updatedAt?: number;
}

interface RankedNoteHit {
  id: string;
  score: number;
  snippet: string;
}

interface PlanBlock {
  id: string;
  taskId: string;
  taskKind: 'homework' | 'todo';
  title: string;
  subjectId: string;
  dayKey: string;
  startMin: number;
  endMin: number;
  startTime: string;
  endTime: string;
  minutes: number;
  calibratedMins: number;
  partLabel?: string;
}

interface ScheduleInput {
  todayKey: string;
  nowMinutes: number;
  horizonDays?: number;
  dailyCapMins?: number;
  sleepCutoff?: string;
  morningFloor?: string;
  lessonsByDay: Record<string, Array<{ startMin: number; endMin: number; title?: string }>>;
  events: Array<{ date: string; time?: string; endTime?: string; durationMins?: number; title?: string }>;
  countdowns: Array<{ date?: string; subjectId?: string; title?: string }>;
  studySessions: Array<{ date?: string; subjectId?: string; minutes?: number }>;
  holidays?: Array<{ start: string; end?: string; name?: string; autoShift?: boolean }>;
  tasks: Array<{
    id: string;
    kind: 'homework' | 'todo';
    title: string;
    subjectId?: string;
    dueDate?: string;
    estMinutes?: number;
    actualMinutes?: number;
    done?: boolean;
    priority?: string;
    urgencyRank?: number;
  }>;
}

interface ScheduleOutput {
  velocities: Record<string, number>;
  blocks: PlanBlock[];
  todayBlocks: PlanBlock[];
  overloadMins: number;
  suggestions: string[];
  remainingTodayCap: number;
}

type FsrsRating = 1 | 2 | 3 | 4;

interface FsrsState {
  s: number;
  d: number;
  reps: number;
  lapses: number;
  lastReview: string;
  state: 'new' | 'learning' | 'review' | 'relearning';
}

interface FsrsCard {
  id?: string;
  front: string;
  back: string;
  subjectId?: string;
  sourceKey?: string;
  noteId?: string;
  due?: string;
  nextReview?: string;
  box?: number;
  fsrs?: FsrsState;
  [key: string]: unknown;
}

interface FsrsRatingPreview {
  rating: FsrsRating;
  intervalDays: number;
  label: string;
  nextDue: string;
  fsrs: FsrsState;
}

type FsrsPreviewMap = Record<FsrsRating, FsrsRatingPreview>;

interface ExtractedNoteCard {
  kind: 'qa' | 'term' | 'cloze';
  sourceKey: string;
  noteId: string;
  subjectId: string;
  front: string;
  back: string;
}

interface CopilotContextRequest {
  taskId?: string;
  title: string;
  subjectId?: string;
  notes: Array<{ id: string; title: string; body: string; tags?: string[]; subjectId?: string }>;
  mistakes: Array<{ id: string; topic: string; fix?: string; subjectId?: string; reviewed?: boolean }>;
  flashcards: Array<{ id: string; subjectId?: string; nextReview?: string; due?: string; _del?: boolean }>;
  todayKey: string;
}

interface CopilotNoteHit {
  id: string;
  title: string;
  snippet: string;
  score: number;
  formulas: string[];
}

interface CopilotContextResponse {
  notes: CopilotNoteHit[];
  mistakes: Array<{ id: string; topic: string; fix: string }>;
  dueFlashcardsCount: number;
}

interface IcsEvent {
  uid: string;
  summary: string;
  date: string;
  time?: string;
  endDate?: string;
  endTime?: string;
  location?: string;
  description?: string;
  allDay?: boolean;
}

interface IcsImportResult {
  added: number;
  updated: number;
  undo: () => void;
}

interface ComputeClientApi {
  casEval(expr: string, signal?: AbortSignal): Promise<CasEvalResult>;
  casBatch(exprs: string[], signal?: AbortSignal): Promise<CasEvalResult[]>;
  notesSearch(query: string, docs: NoteSearchDoc[], limit?: number, signal?: AbortSignal): Promise<RankedNoteHit[]>;
  timetableParse(text: string, opts?: Record<string, unknown>, signal?: AbortSignal): Promise<Record<string, unknown>>;
  gpaSweep(state: unknown, targetGpa?: number, signal?: AbortSignal): Promise<Record<string, unknown>>;
  planSchedule(input: ScheduleInput, signal?: AbortSignal): Promise<ScheduleOutput>;
  fsrsPreview(card: FsrsCard, todayKey: string, examDaysLeft?: number | null, signal?: AbortSignal): Promise<FsrsPreviewMap>;
  fsrsReview(card: FsrsCard, rating: FsrsRating, todayKey: string, examDaysLeft?: number | null, signal?: AbortSignal): Promise<FsrsRatingPreview>;
  copilotContext(req: CopilotContextRequest, signal?: AbortSignal): Promise<CopilotContextResponse>;
  isWorkerActive(): boolean;
  getPendingCount(): number;
  getLastActiveAt?(): number;
  terminate(): void;
}

interface TauriIpcApi {
  core?: {
    invoke<T = unknown>(cmd: string, args?: Record<string, unknown>): Promise<T>;
  };
}

declare var Store: StoreApi;
declare var SYNC: SyncApi;
declare var U: UtilApi;
declare var CALC: CalcApi;
declare var SHSIDGPA: ShsidGpaApi;
declare var SCICALC: SciCalcApi;
declare var APP_BUILD: string;
declare var APP_VERSION: string;
declare var __spBooted: boolean;
declare var __NOEMA_CHUNKS__: NoemaChunkMap | undefined;
declare var __NOEMA_COMPUTE__: ComputeClientApi | undefined;
declare var __TAURI__: TauriIpcApi | undefined;

declare module '*features/timetable/layout-parser.js' {
  export function parseText(rawText: string, opts?: Record<string, unknown>): Record<string, unknown>;
  export function parsePages(pages: unknown[], opts?: Record<string, unknown>): Record<string, unknown>;
  export function dayOf(raw: string): number;
}

declare module '*engines/shsid-gpa.js' {
  export const SHSIDGPA: ShsidGpaApi;
}

declare module '*engines/store.js' {}
declare module '*engines/util.js' {}

declare module '*core/e2ee-crypto.js' {
  export function isE2eeSecret(code: string): boolean;
  export function generateE2eeSecret(): string;
  export function deriveRoomKeys(secret: string, passphrase?: string, deviceId?: string): Promise<Record<string, unknown>>;
  export function encryptRow(keys: Record<string, unknown>, row: Record<string, unknown>): Promise<Record<string, unknown>>;
  export function decryptRow(keys: Record<string, unknown>, wireRow: Record<string, unknown>): Promise<Record<string, unknown>>;
}

declare module '*core/alarms.js' {
  export function parseHm(hhmm: string): { h: number; m: number; totalMins: number; str: string } | null;
  export function saveCustomAlarm(
    input: { id?: string; time: string; label?: string; enabled?: boolean; days?: number[]; subjectId?: string },
    deps?: { store?: unknown }
  ): Record<string, unknown> | null;
  export function deleteCustomAlarm(id: string, deps?: { store?: unknown }): Array<Record<string, unknown>>;
}

declare module '*nlp/omnibar-analyzer.js' {
  export function analyzeOmnibarInput(rawText: string, deps?: Record<string, unknown>): Record<string, unknown>;
}

declare module '*nlp/temporal-parser.js' {
  export function parseTemporalEntities(rawText: string, opts?: Record<string, unknown>): Record<string, unknown>;
}

declare module 'node:assert/strict' {
  const assert: {
    (value: unknown, message?: string | Error): asserts value;
    ok(value: unknown, message?: string | Error): asserts value;
    equal<T>(actual: unknown, expected: T, message?: string | Error): asserts actual is T;
    notEqual(actual: unknown, expected: unknown, message?: string | Error): void;
    deepEqual(actual: unknown, expected: unknown, message?: string | Error): void;
    fail(message?: string | Error): never;
  };
  export default assert;
}

declare module 'node:perf_hooks' {
  export const performance: { now(): number };
}

declare module 'node:url' {
  export function pathToFileURL(path: string): URL;
  export function fileURLToPath(url: string | URL): string;
}

declare module 'node:path' {
  const path: {
    resolve(...paths: string[]): string;
    join(...paths: string[]): string;
    dirname(p: string): string;
    relative(from: string, to: string): string;
  };
  export default path;
}

declare module 'node:fs' {
  const fs: {
    readFileSync(p: string, enc: 'utf8'): string;
    existsSync(p: string): boolean;
  };
  export default fs;
}

declare var process: {
  env: Record<string, string | undefined>;
  argv: string[];
  exit(code?: number): never;
  execPath: string;
};
