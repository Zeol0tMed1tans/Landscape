/**
 * Static Type Contracts for Noema (Landscape Pixel Edition)
 * Consumed by IDEs/TypeScript (`jsconfig.json`) and checked statically by `scripts/typecheck.mjs`.
 */

declare global {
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
    raw: Record<string, any>;
  }

  interface SettingsRecord {
    id: string;
    lang: 'en' | 'zh';
    theme: 'auto' | 'light' | 'dark' | 'oled';
    v10Accent?: string;
    v10Density?: 'comfortable' | 'compact';
    v10Glass?: string;
    dailyCapMins?: number;
    defaultEstimate?: number;
    cutoff?: string;
    method?: 'mean' | 'weighted';
    gpaModel?: Record<string, any> | null;
    [key: string]: any;
  }

  interface StoreApi {
    init(): void;
    on(fn: (evt: any) => void): () => void;
    off(fn: (evt: any) => void): void;
    settings(): SettingsRecord;
    setSettings(patch: Partial<SettingsRecord>): void;
    all(col: string): any[];
    get(col: string, id: string): any | null;
    add(col: string, item: Record<string, any>): any;
    patch(col: string, id: string, patch: Record<string, any>): any;
    upsert(col: string, item: Record<string, any>): any;
    remove(col: string, id: string): void;
    restore(col: string, id: string): void;
    toggleHomework(id: string): any;
    toggleTodo(id: string): any;
    unifiedTasks(opts?: Record<string, any>): UnifiedTask[];
    activeSubjects(): any[];
    subjectName(id: string): string;
    addSubject(obj: { name: string; color?: string }): any;
    deleteSubject(id: string): void;
    stats(): { open: number; dueToday: number; overdue: number; done: number };
    todoStats(): { open: number; overdue: number; done: number };
    currentPeriod(): any;
    nextPeriod(): any;
    lessonsFor(dayKey: string): any[];
    eventsFor(dayKey: string): any[];
    setWeekRotation?(enabled: boolean, baseKey?: string): void;
    setWeekFor?(dayKey: string, week: 'A' | 'B'): 'A' | 'B';
    weekFor?(dayKey?: string): 'A' | 'B';
    exportText(): string;
    importEnvelope(env: any, mode: 'merge' | 'replace'): void;
    wipe(): void;
    [key: string]: any;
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
    consumePairLink?(opts: { confirm: (info: any) => Promise<boolean> }): Promise<{ ok: boolean } | null>;
    [key: string]: any;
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
    debounce<T extends (...args: any[]) => any>(fn: T, ms: number): T;
    [key: string]: any;
  }

  interface CalcApi {
    CUTOFF_DEFAULT?: string;
    rotationBaseDefault?(todayKey?: string): string;
    [key: string]: any;
  }

  var Store: StoreApi;
  var SYNC: SyncApi;
  var U: UtilApi;
  var CALC: CalcApi;
  var SHSIDGPA: Record<string, any>;
  var SCICALC: Record<string, any>;
  var APP_BUILD: string;
  var APP_VERSION: string;
  var __spBooted: boolean;
}

export {};
