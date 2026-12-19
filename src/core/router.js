/**
 * @fileoverview Clean V10 hash router with legacy route normalization,
 * AbortController view lifecycle scopes, and collection-scoped sync refresh gating.
 */

export const VALID_VIEWS = new Set(['home', 'today', 'tasks', 'timetable', 'notes', 'study', 'settings']);

const TOOL_TO_STUDIO = {
  calc: 'math', solver: 'math', ftable: 'math', graph: 'math', units: 'math', percent: 'math', basen: 'math', complex: 'math', stats: 'math',
  gpacalc: 'records', report: 'records',
  pomodoro: 'focus', stopwatch: 'focus', studylog: 'focus', habit: 'focus',
  flashcards: 'recall', vocab: 'recall', mistakes: 'recall',
  essay: 'writing', wordcount: 'writing', cite: 'writing',
  dayplan: 'tasks:list', workload: 'tasks:forecast', matrix: 'tasks:matrix',
  countdown: 'utilities:countdown', attendance: 'utilities:attendance', reading: 'utilities:reading',
  formulas: 'utilities:formulas', elements: 'utilities:elements', subjects: 'utilities:subjects',
  printhub: 'utilities:printhub', transfer: 'utilities:transfer', freetime: 'timetable', timetable: 'timetable'
};

/**
 * Parse a location hash into canonical { view, sub }.
 * Preserves legacy V9 bookmarks cleanly.
 * @param {string} hash
 * @returns {{ view: string, sub: string }}
 */
export function parseHash(hash) {
  let raw = String(hash || '').replace(/^#\/?/, '').trim();
  if (!raw) return { view: 'home', sub: '' };
  try { raw = decodeURIComponent(raw); } catch (_) {}
  const parts = raw.split('/');
  const head = parts[0].toLowerCase();
  const arg = (parts[1] || '').trim();

  if (head === 'valley') return { view: 'home', sub: '' };
  if (head === 'calendar') return { view: 'today', sub: arg };
  if (head === 'homework') return { view: 'tasks', sub: arg === 'finished' ? 'done' : 'list' };
  if (head === 'finished') return { view: 'tasks', sub: 'done' };
  if (head === 'grades') return { view: 'study', sub: 'records' };
  if (head === 'tools') return { view: 'study', sub: '' };
  if (head === 'folio') return { view: 'notes', sub: arg };
  if (head === 'changelog') return { view: 'settings', sub: 'about' };
  if (head === 'tool') {
    const mapped = TOOL_TO_STUDIO[arg];
    if (!mapped) return { view: 'study', sub: '' };
    if (mapped === 'timetable') return { view: 'timetable', sub: '' };
    if (mapped.startsWith('tasks:')) return { view: 'tasks', sub: mapped.split(':')[1] };
    return { view: 'study', sub: mapped };
  }
  if (VALID_VIEWS.has(head)) return { view: head, sub: arg };
  return { view: 'home', sub: '' };
}

export function formatHash(view, sub = '') {
  return sub ? `#${view}/${encodeURIComponent(sub)}` : `#${view}`;
}

const VIEW_COLLECTIONS = {
  home: new Set(['homework', 'todos', 'events', 'folio_note', 'plans', 'subjects', 'holidays', 'hwFiles', 'settings']),
  today: new Set(['homework', 'todos', 'events', 'timetable', 'periods', 'subjects', 'studySessions', 'plans', 'flashcards', 'countdowns', 'folio_note', 'holidays', 'hwFiles', 'settings']),
  tasks: new Set(['homework', 'todos', 'subjects', 'studySessions', 'plans', 'folio_note', 'hwFiles', 'settings']),
  timetable: new Set(['timetable', 'periods', 'subjects', 'holidays', 'settings']),
  notes: new Set(['notes', 'folio_note', 'folio_subject', 'folio_review', 'homework', 'todos', 'subjects', 'formulas', 'hwFiles', 'settings']),
  study: new Set(['homework', 'studySessions', 'flashcards', 'vocab', 'mistakes', 'essays', 'formulas', 'habits', 'countdowns', 'attendance', 'reading', 'subjects', 'periods', 'timetable', 'holidays', 'settings']),
  settings: new Set(['subjects', 'settings'])
};

/**
 * Collection-scoped refresh gate so unrelated background sync writes
 * do not disrupt active typing, focus, or scroll position.
 * @param {string} view
 * @param {string[] | null | undefined} collections
 * @returns {boolean}
 */
export function shouldRefreshView(view, collections) {
  if (!Array.isArray(collections) || collections.length === 0) return true;
  if (collections.includes('settings')) return true;
  const relevant = VIEW_COLLECTIONS[view];
  if (!relevant) return true;
  return collections.some((c) => relevant.has(c));
}

/**
 * Per-view lifecycle controller wrapping AbortController + cleanups.
 */
export class ViewScope {
  constructor() {
    this.ac = new AbortController();
    /** @type {Array<() => void>} */
    this.cleanups = [];
  }
  get signal() {
    return this.ac.signal;
  }
  /** @param {() => void} fn */
  onCleanup(fn) {
    if (typeof fn === 'function') this.cleanups.push(fn);
  }
  dispose() {
    try { this.ac.abort(); } catch (_) {}
    while (this.cleanups.length) {
      const fn = this.cleanups.pop();
      try { fn(); } catch (_) {}
    }
  }
}
