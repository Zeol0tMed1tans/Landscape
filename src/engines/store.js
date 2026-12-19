/* Vanir — local-first store (Schema v2)
 *
 * Every record carries sync metadata:
 *   _rev    Lamport-style revision (monotonic across devices)
 *   _upd    ISO timestamp of the last local edit
 *   _dev    device id that made the edit
 *   _del    tombstone flag
 *   _dirty  needs upload
 *
 * The store is the single source of truth for the UI. It never depends on the
 * network, so a failed or absent connection can never lose a write.
 */
import { U } from './util.js';
import { getStorageDriver, setStorageDriver } from './storage-driver.js';
const global = globalThis;
  var LS_KEY = 'vanir.v1';
  var LS_META = 'vanir.meta.v1';
  var LS_SNAP = 'vanir.snaps.v1';
  var LS_PRE_SQLITE_RESCUE = 'vanir.pre_sqlite_rescue.v1';
  var LS_INSTANT_NOTES = 'sp.v10.instant_notes.v1';
  var LS_USAGE_LOG = 'sp.v10.usage_log.v1';
  var LS_USAGE_OUTBOX = 'sp.v10.usage_outbox.v1';
  var LS_CRASH_SEAL = 'sp.v10.crash_seal.v1';
  /* Written verbatim when the main blob cannot be parsed, so a corrupt
     read can never be the last time the data exists. */
  var LS_RESCUE = 'vanir.rescue.v1';
  /* Two independent, automatically readable last-known-good copies. They are
     deliberately outside the snapshot list: a damaged or truncated snapshot
     write must not take the only other usable copy down with it. */
  var LS_SAFE_A = 'vanir.safety.a.v1';
  var LS_SAFE_B = 'vanir.safety.b.v1';
  var lastSafetyWrite = 0;
  /* The build that last opened this browser. A change here is an upgrade. */
  var LS_LASTBUILD = 'vanir.lastBuild.v1';
  var SCHEMA = 2;
  var APP_ID = 'vanir';

  var COLLECTIONS = [
    'subjects', 'periods', 'timetable', 'homework', 'todos', 'events',
    'studySessions', 'flashcards', 'notes', 'attendance', 'countdowns',
    'toolLayout', 'habits', 'reading', 'budget', 'vocab', 'plans',
    'mistakes', 'essays', 'formulas', 'holidays', 'hwFiles',
    'folio_subject', 'folio_note', 'folio_review'
  ];

  var listeners = [];
  var revCounter = 0;
  var saveTimer = null;
  var meta = { deviceId: '', deviceName: '', rev: 0, cursor: 0, lastBackup: '', lastSync: 0, email: '', syncEnabled: false, syncCode: '', rotationRecoveryV1: false };
  var data = null;
  /* What the last load had to do to keep the data: '' when nothing was
     wrong, otherwise 'rescued' (the blob was unreadable) or
     'recovered' (unreadable, but a snapshot brought it back). */
  var loadState = { status: '', bytes: 0, recovered: '', fromBuild: '', toBuild: '', syncBlocked: false, integrityError: '', quarantinedPath: '' };

  function schoolYearFallback() {
    var k = global.U && global.U.today ? String(global.U.today()) : '';
    var d = /^\d{4}-\d{2}-\d{2}$/.test(k) ? new Date(+k.slice(0, 4), +k.slice(5, 7) - 1, +k.slice(8, 10)) : new Date();
    if (isNaN(d.getTime())) d = new Date();
    return d.getMonth() >= 7 ? d.getFullYear() : d.getFullYear() - 1;
  }
  function defaultCutoffDate() {
    if (global.CALC && global.CALC.CUTOFF_DEFAULT) return global.CALC.CUTOFF_DEFAULT;
    var y = schoolYearFallback();
    return y <= 2026 ? '2026-10-08' : y + '-09-01';
  }
  function defaultRotationBaseDate() {
    if (global.CALC && global.CALC.rotationBaseDefault) return global.CALC.rotationBaseDefault();
    var y = schoolYearFallback();
    var d = new Date(y, 8, 1);
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    var m = d.getMonth() + 1;
    var day = d.getDate();
    return d.getFullYear() + '-' + (m < 10 ? '0' : '') + m + '-' + (day < 10 ? '0' : '') + day;
  }
  function readInstantNotes() {
    try {
      var raw = global.localStorage ? global.localStorage.getItem(LS_INSTANT_NOTES) : '';
      if (!raw) return [];
      var parsed = JSON.parse(raw);
      return Array.isArray(parsed)
        ? parsed.filter(function (item) { return item && typeof item === 'object' && typeof item.id === 'string'; })
        : [];
    } catch (_) {
      return [];
    }
  }
  function writeInstantNotes(list) {
    try {
      if (!global.localStorage) return;
      if (Array.isArray(list) && list.length) {
        global.localStorage.setItem(LS_INSTANT_NOTES, JSON.stringify(list));
      } else {
        global.localStorage.removeItem(LS_INSTANT_NOTES);
      }
      var notesChunk = global.__NOEMA_CHUNKS__ && global.__NOEMA_CHUNKS__.notes;
      var coreChunk = global.__NOEMA_CHUNKS__ && global.__NOEMA_CHUNKS__.core;
      if (notesChunk && notesChunk.init && coreChunk) notesChunk.init(coreChunk);
      if (!suppressDriverWrite) scheduleDriverFlush();
    } catch (_) {}
  }
  function readUsageLog() {
    try {
      var raw = global.localStorage ? global.localStorage.getItem(LS_USAGE_LOG) : '';
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' && parsed.days ? parsed : null;
    } catch (_) {
      return null;
    }
  }
  function writeUsageLog(logObj) {
    try {
      if (!global.localStorage) return;
      if (logObj && typeof logObj === 'object' && logObj.days && Object.keys(logObj.days).length) {
        global.localStorage.setItem(LS_USAGE_LOG, JSON.stringify({ v: 1, days: logObj.days }));
      } else {
        global.localStorage.removeItem(LS_USAGE_LOG);
      }
      if (!suppressDriverWrite) scheduleDriverFlush();
    } catch (_) {}
  }

  /* ------------------------------------------------------------------ */
  function defaultSettings() {
    return {
      id: 'global',
      lang: 'en',
      displayName: '',
      greetingStyle: 'editorial',
      greetingFont: 'palatino',
      greetingSize: 38,
      greetingAlign: 'left',
      greetingPhrases: [],
      theme: 'dark',
      uiMode: 'auto',
      glassTier: 'auto',
      vanirSidebarModules: null,
      vanirHomeWidgets: null,
      v10Accent: 'indigo',
      syncNudgeDismissedAt: 0,
      autoLocalBackup: true,
      progressResetAt: '',
      weekStartMonday: true,
      cutoff: defaultCutoffDate(),
      method: 'mean',
      examMethod: 'points',
      showWeighted: true,
      reminders: true,
      leadDays: 1,
      rotation: false,
      rotationBase: defaultRotationBaseDate(),
      showWeekends: true,
      defaultEstimate: 30,
      pomodoroFocus: 25,
      pomodoroBreak: 5,
      pomodoroLong: 15,
      pomodoroAuto: false,
      /* RAW GPA SCORE — the school's term-mark weighting.
         ICTA/Test 15% · Homework 10% · Daily 5% · Midterm 30% · Final 40%.
         `project` and `essay` are available with 0 weight by default. */
      weights: { test: 15, homework: 10, project: 0, essay: 0, daily: 5, mid: 30, final: 40 },
      subjectWeights: {},
      customCategories: [],
      subjectPassports: {},
      /* Daily performance defaults to a full 100%, i.e. all 5% earned. */
      dailyScore: 100,
      /* Per-subject class level for the SHSID GPA tool: id -> regular|honors|ap */
      gpaLevels: {},
      gpaModel: null,
      /* The 67 easter egg is a reversible display filter; these flags only
         control the trigger and the persistent on/off state. */
      e67: { active: false, buttonHidden: false },
      avgMode: 'number',
      letterValue: { mode: 'ask', custom: null },
      /* V3.0 — the user's own colour scheme. Kept in settings so it syncs like
         everything else: the laptop and the phone look the same. */
      accent: { preset: 'indigo', hex: '#5850ec', hex2: '#7c5cff', hex2Manual: false, mode: 'solid', surface: 'glass', nav: 'float', glass: 'clear', blur: 22, opacity: 58, saturation: 172, radius: 24 },
      /* V3.0 — the user's own photographs, one per slot. Empty by default:
         nothing is shipped with the app, the user adds their own. */
      art: { backdrop: { preset: 'prismrain', dim: 0.22 }, banner: { preset: 'horizon' } },
      created: new Date().toISOString()
    };
  }

  /* The real timetable, taken from the school's own PDF:
       1  08:30-09:30   60 min   ← long block, 1.5 课时
       2  09:40-10:20   40 min
       3  10:30-11:10   40 min
       4  11:20-12:05   45 min
       5  13:15-14:10   55 min   ← long block, 1.5 课时
       6  14:20-15:00   40 min
       7  15:10-15:50   40 min
     `credits` is the 课时 each period is worth. It is a property of the PERIOD,
     not something derived from the clock: a 45-minute period still counts as
     one 课时, which is why the chart only ever shows .0 or .5. */
  var PERIODS = [
    ['08:30', '09:30'], ['09:40', '10:20'], ['10:30', '11:10'], ['11:20', '12:05'],
    ['13:15', '14:10'], ['14:20', '15:00'], ['15:10', '15:50']
  ];
  function periodCredits(index) {
    return (index === 1 || index === 5) ? 1.5 : 1;
  }
  function defaultPeriods() {
    return PERIODS.map(function (t, i) {
      var idx = i + 1;
      return { id: 'p' + idx, index: idx, start: t[0], end: t[1], label: '', credits: periodCredits(idx) };
    });
  }

  function emptyData() {
    return {
      settings: defaultSettings(),
      /* Tombstones live outside the collections: a deleted record is gone from
         its collection, so without this list the delete could never be sent to
         the other device. Each entry is { collection, id, _rev, _upd, _dev, _del }. */
      _tombstones: [],
      subjects: [],
      periods: defaultPeriods(),
      timetable: [],
      homework: [],
      todos: [],
      events: [],
      studySessions: [],
      flashcards: [],
      notes: [],
      attendance: [],
      countdowns: [],
      toolLayout: [],
      habits: [],
      reading: [],
      budget: [],
      vocab: [],
      plans: [],
      mistakes: [],
      essays: [],
      formulas: [],
      holidays: [],
      hwFiles: [],
      folio_subject: [],
      folio_note: [],
      folio_review: []
    };
  }

  /* ------------------------------------------------------------------ */
  function loadMeta() {
    try {
      var raw = localStorage.getItem(LS_META);
      if (raw) {
        var m = JSON.parse(raw);
        Object.keys(meta).forEach(function (k) { if (m[k] !== undefined) meta[k] = m[k]; });
      }
    } catch (e) { /* ignore */ }
    if (!meta.deviceId) {
      meta.deviceId = global.U.uid('dev');
    }
    if (!meta.deviceName || looksLikeOldName(meta.deviceName)) {
      meta.deviceName = guessDeviceName();
    }
    revCounter = Number(meta.rev) || 0;
  }

  /* Builds before V4 seeded the device name from the owner's first name, so a
     pairing created back then lists a bare "Sam" (or "Sam's laptop") next to
     the other machines. That is not a name anyone can tell apart from a second
     laptop, and it is not the app's name any more. A stored name that is only
     the old owner, or the old product, is replaced with the kind of machine —
     the user can rename it from Settings at any time. */
  function looksLikeOldName(name) {
    var n = String(name || '').trim();
    if (!n) return true;
    if (/^(vanir|landscape|sams? planner|s-planner|device|this device)$/i.test(n)) return true;
    if (/^sam['\u2019]s?\s/i.test(n)) return true;
    return false;
  }

  /* A kind, never a vendor and never a person: "Laptop", "Phone", "Tablet",
     "Computer". Two laptops are told apart by the rename button, not by
     guessing which OS they run. */
  function guessDeviceName() {
    var ua = (typeof navigator !== 'undefined' && navigator.userAgent) || '';
    var t = global.T || function (k) { return k; };
    if (/iPad|Tablet|PlayBook|Silk|(Android(?!.*Mobile))/i.test(ua)) return t('dev_default_tablet');
    if (/iPhone|iPod|Android|Mobile|Windows Phone|IEMobile|BlackBerry/i.test(ua)) return t('dev_default_phone');
    if (/Windows|Macintosh|Mac OS X|Linux|CrOS|X11/i.test(ua)) return t('dev_default_computer');
    return t('dev_default_device');
  }

  function persistMeta() {
    meta.rev = revCounter;
    try { localStorage.setItem(LS_META, JSON.stringify(meta)); } catch (e) {}
  }

  /* ------------------------------------------------------------------ */
  /* Legacy adaptation                                                    */
  /* ------------------------------------------------------------------ */
  /* This app has been through several shapes. A record written by an older
     build must keep working, and "keep working" has to mean more than "still
     be in the array" — an old field name that nothing reads any more is a
     silent data loss from the user's point of view.

     So every known historical spelling is aliased onto the canonical one, but
     ONLY when the canonical field is absent. That makes the pass idempotent
     and makes it impossible for it to overwrite a value the new code wrote. */

  /* What each pass actually changed, so the app can tell the user their data
     came across instead of leaving them to guess. Reset per normalize() run. */
  var migration = { records: 0, fields: 0, categories: 0, scores: 0, weights: false };

  var CATEGORY_ALIAS = {
    quiz: 'test', quizzes: 'test', icta: 'test', assessment: 'test',
    midterm: 'exam', final: 'exam', mid: 'exam', finals: 'exam',
    exam: 'exam', test: 'test', homework: 'homework', project: 'project',
    hw: 'homework', assignment: 'homework', coursework: 'homework'
  };

  /* Field aliases, in the order they were introduced. First match wins. */
  var FIELD_ALIAS = {
    title: ['name', 'text', 'label'],
    dueDate: ['due', 'deadline', 'dueOn'],
    assignedDate: ['assigned', 'assignedOn', 'givenDate'],
    completedAt: ['doneAt', 'finishedAt', 'completed', 'completedOn'],
    subjectId: ['subject', 'subject_id'],
    notes: ['note', 'description', 'desc'],
    estimate: ['estimateMinutes', 'minutes']
  };

  /* Read a canonical field, taking the first legacy spelling that is present.
     The legacy keys are then DELETED: leaving them behind would let a stale
     `due` shadow a later `dueDate` on the next pass, and would bloat every
     record the sync relay has to carry. */
  /* Returns true only when it actually CHANGED something. Returning "the
     canonical field is present" would make every record look migrated on
     every load, which would both mis-report and make the pass non-idempotent. */
  function adopt(rec, canonical, aliases, n) {
    var have = rec[canonical] !== undefined && rec[canonical] !== null && rec[canonical] !== '';
    var changed = false;
    for (var i = 0; i < aliases.length; i++) {
      var key = aliases[i];
      if (rec[key] === undefined) continue;
      if (!have) {
        var v = rec[key];
        if (v !== null && v !== '') { rec[canonical] = v; have = true; n.fields++; }
      }
      delete rec[key];
      changed = true;
    }
    return changed;
  }

  /* A score used to be a bare number in some builds, {got,out} in others, and
     in one early shape the maximum sat on the *record* rather than inside the
     score. All of them are folded into the {value,max,letter} shape the engine
     reads, which is what stops an old mark from silently dropping out of the
     average. */
  var SCORE_VALUE_ALIAS = ['got', 'raw', 'earned', 'mark', 'points'];
  var SCORE_MAX_ALIAS = ['out', 'outOf', 'total', 'possible', 'maximum', 'denominator'];

  function firstNumber() {
    for (var i = 0; i < arguments.length; i++) {
      var v = arguments[i];
      if (v === undefined || v === null || v === '') continue;
      var n = Number(v);
      if (!isNaN(n)) return n;
    }
    return undefined;
  }

  function migrateScore(h, n) {
    var s = h.score;
    /* The maximum may have been stored beside the score rather than in it. */
    var recMax = firstNumber(h.max, h.outOf, h.out, h.total, h.possible);

    if (s === undefined || s === null || s === '') {
      /* No score at all — but a stray maximum is still worth clearing so it
         cannot be mistaken for one later. */
      delete h.max; delete h.outOf; delete h.out; delete h.total; delete h.possible;
      h.score = null;
      return;
    }
    if (typeof s === 'number' || typeof s === 'string') {
      var bare = Number(s);
      if (isNaN(bare)) { h.score = null; }
      else { h.score = { value: bare, max: (recMax && recMax > 0) ? recMax : 100 }; n.scores++; }
      delete h.max; delete h.outOf; delete h.out; delete h.total; delete h.possible;
      return;
    }
    if (typeof s !== 'object') { h.score = null; return; }

    var changed = false;
    if (s.value === undefined) {
      var v = firstNumber.apply(null, SCORE_VALUE_ALIAS.map(function (k) { return s[k]; }));
      if (v !== undefined) { s.value = v; changed = true; }
    }
    if (s.max === undefined) {
      var m = firstNumber.apply(null, SCORE_MAX_ALIAS.map(function (k) { return s[k]; }));
      if (m === undefined) m = recMax;
      if (m !== undefined) { s.max = m; changed = true; }
    }
    SCORE_VALUE_ALIAS.forEach(function (k) { if (s[k] !== undefined) { delete s[k]; changed = true; } });
    SCORE_MAX_ALIAS.forEach(function (k) { if (s[k] !== undefined) { delete s[k]; changed = true; } });
    if (typeof s.value === 'string') { s.value = Number(s.value); changed = true; }
    if (typeof s.max === 'string') { s.max = Number(s.max); changed = true; }

    /* A letter-only exam mark is legitimate; anything else that cannot be read
       as a number is not a score, and pretending otherwise would corrupt the
       average. It is parked as undefined rather than deleted, so the entry
       itself — its title, subject and dates — is never lost. */
    if (s.value !== undefined && isNaN(Number(s.value))) { s.value = undefined; changed = true; }
    if (s.max !== undefined && (isNaN(Number(s.max)) || Number(s.max) <= 0)) { s.max = undefined; changed = true; }

    delete h.max; delete h.outOf; delete h.out; delete h.total; delete h.possible;
    if (changed) n.scores++;
  }

  /* Automatic subject dedupe is retired. It merged by name alone (ignoring the
     course code that keeps two sections apart), dropped the duplicate without a
     tombstone, rewrote only some references and never stamped them, so two
     paired devices each deleted the other's card and never converged. Possible
     duplicates are now only reported (findSubjectDuplicates) and merged by the
     user through Store.mergeSubjects, which tombstones the source with
     `mergedInto` and moves every reference with a revision. The function stays
     so older call sites keep working; it never changes data. */
  function dedupeSubjects(d) {
    return 0;
  }

  /* The one place a settings object is repaired: normalize() runs it on load
     and import, applyRemote() on every settings row pulled from another
     device. Mutates `st`; `mig` (optional) counts what had to change. */
  function normalizeSettings(st, mig) {
    var def = defaultSettings();
    mig = mig || { fields: 0, weights: false };

    /* Older builds stored the National-Day cutoff under its own name. */
    if (st.cutoff === undefined) {
      var legacyCut = st.cutoffDate || st.startFrom;
      if (legacyCut) { st.cutoff = legacyCut; mig.fields++; }
    }

    Object.keys(def).forEach(function (k) {
      if (st[k] === undefined) st[k] = def[k];
    });
    /* Grading weights used to be a 3-term model (homework/test/exam). An old
       object is recognisable by carrying `exam` and no `mid`, and is replaced
       wholesale; anything already in the new shape just gets its gaps filled. */
    var sw = st.weights;
    if (!sw || typeof sw !== 'object' || sw.exam !== undefined || sw.mid === undefined) {
      st.weights = Object.assign({}, def.weights);
      if (sw) mig.weights = true;
    } else {
      var merged = {};
      Object.keys(def.weights).forEach(function (k) {
        merged[k] = (typeof sw[k] === 'number') ? sw[k] : def.weights[k];
      });
      st.weights = merged;
    }
    if (typeof st.dailyScore !== 'number') st.dailyScore = def.dailyScore;
    /* One default for every page: an unknown value counts as 'points'. */
    if (st.examMethod !== 'points' && st.examMethod !== 'midpoint') st.examMethod = def.examMethod;
    if (!st.gpaLevels || typeof st.gpaLevels !== 'object') st.gpaLevels = {};
    if (!st.subjectWeights || typeof st.subjectWeights !== 'object' || Array.isArray(st.subjectWeights)) st.subjectWeights = {};
    if (!Array.isArray(st.customCategories)) st.customCategories = [];
    if (!st.subjectPassports || typeof st.subjectPassports !== 'object' || Array.isArray(st.subjectPassports)) st.subjectPassports = {};
    if (st.glassTier !== 'auto' && st.glassTier !== 'full' && st.glassTier !== 'lite' && st.glassTier !== 'solid') st.glassTier = 'auto';
    if (st.vanirSidebarModules !== null && !Array.isArray(st.vanirSidebarModules)) st.vanirSidebarModules = null;
    if (st.vanirHomeWidgets !== null && !Array.isArray(st.vanirHomeWidgets)) st.vanirHomeWidgets = null;
    if (typeof st.syncNudgeDismissedAt !== 'number' || !isFinite(st.syncNudgeDismissedAt)) st.syncNudgeDismissedAt = 0;
    if (typeof st.autoLocalBackup !== 'boolean') st.autoLocalBackup = true;
    if (typeof st.progressResetAt !== 'string') st.progressResetAt = '';
    if (global.SHSIDGPA) st.gpaModel = global.SHSIDGPA.sanitizeState(st.gpaModel);
    var oldE67 = st.e67;
    st.e67 = {
      active: !!(oldE67 && oldE67.active),
      buttonHidden: !!(oldE67 && oldE67.buttonHidden)
    };
    /* V8.1.17 — how averages treat letter-only scores, and which average the
       headline shows. avgMode: 'number' | 'letter'. letterValue: {mode, custom}.
       Both live in settings so they sync across devices like everything else. */
    /* Values that arrive from sync or a file without passing a form. */
    var DAY = /^\d{4}-\d{2}-\d{2}$/;
    if (!isFinite(st.dailyScore)) st.dailyScore = def.dailyScore;
    st.dailyScore = Math.min(100, Math.max(0, st.dailyScore));
    if (typeof st.rotationBase !== 'string' || !DAY.test(st.rotationBase)) st.rotationBase = def.rotationBase;
    /* '' (or null, as older builds wrote it) turns the cutoff off on
       purpose; anything else must be a date. */
    if (st.cutoff === null) st.cutoff = '';
    if (st.cutoff !== '' && (typeof st.cutoff !== 'string' || !DAY.test(st.cutoff))) st.cutoff = def.cutoff;
    if (st.lang !== 'en' && st.lang !== 'zh') st.lang = def.lang;
    if (st.avgMode !== 'letter') st.avgMode = 'number';
    var lv = st.letterValue;
    var lvMode = lv && typeof lv === 'object' ? lv.mode : (typeof lv === 'string' ? lv : 'ask');
    if (['ask', 'mid', 'lo', 'hi', 'custom'].indexOf(lvMode) < 0) lvMode = 'ask';
    st.letterValue = {
      mode: lvMode,
      /* null and '' stay null: Number(null) is 0, so a second pass used to turn "no custom value" into 0. */
      custom: lv && typeof lv === 'object' && lv.custom !== null && lv.custom !== '' && !isNaN(Number(lv.custom)) ? Number(lv.custom) : null
    };
    return st;
  }

  /* To-dos: one shape for every row, whatever wrote it (an older build, a
     backup file, another device). Runs on load, import and every pulled row,
     so the views never meet a missing or malformed field. */
  var TODO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
  var TODO_PRIORITY = { high: 'high', normal: 'normal', low: 'low', ui: 'high', i: 'high', u: 'low' };
  var TODO_TEXT_MAX = 500;
  function todoText(v) {
    var s = typeof v === 'string' ? v : (v === undefined || v === null ? '' : String(v));
    return s.length > TODO_TEXT_MAX ? s.slice(0, TODO_TEXT_MAX) : s;
  }
  function todoDate(v) {
    if (typeof v !== 'string' || !v) return '';
    if (TODO_DATE_RE.test(v)) return v;
    return TODO_DATE_RE.test(v.slice(0, 10)) ? v.slice(0, 10) : '';
  }
  function normalizeTodo(t) {
    if (!t || typeof t !== 'object') return t;
    t.title = todoText(t.title);
    t.done = !!t.done;
    t.completedAt = todoDate(t.completedAt);
    t.priority = TODO_PRIORITY[String(t.priority || '').toLowerCase()] || 'normal';
    t.dueDate = todoDate(t.dueDate);
    t.subjectId = typeof t.subjectId === 'string' ? t.subjectId : '';
    t.notes = typeof t.notes === 'string' ? t.notes : '';
    t.pinned = !!t.pinned;
    t.subtasks = (Array.isArray(t.subtasks) ? t.subtasks : []).filter(function (st) {
      return st && typeof st === 'object' && !Array.isArray(st) && typeof st.text === 'string' && st.text.trim();
    }).map(function (st) {
      return {
        id: typeof st.id === 'string' && st.id ? st.id : (global.U && global.U.uid ? global.U.uid('st') : 'st' + Math.random().toString(36).slice(2)),
        text: todoText(st.text),
        done: !!st.done
      };
    });
    return t;
  }

  function normalize() {
    var d = data;
    if (!d.settings || typeof d.settings !== 'object' || Array.isArray(d.settings)) d.settings = defaultSettings();
    migration = { records: 0, fields: 0, categories: 0, scores: 0, weights: false };
    normalizeSettings(d.settings, migration);
    COLLECTIONS.forEach(function (c) {
      if (!Array.isArray(d[c])) d[c] = [];
      /* A null or non-object row (a damaged backup, a bad sync row) used to
         throw further down and stop the app from starting at all. */
      else d[c] = d[c].filter(function (r) { return r && typeof r === 'object' && !Array.isArray(r); });
    });
    /* V8.1.21 — blank subjects minted by the old timetable-import bug (a
       whitespace-only scanned name became a nameless subject, one per row).
       Delete the ones nothing references; give a one-time name to any that
       still have lessons or homework so no blank card can survive. */
    var TFn = global.T || function (k) { return k; };
    var unnamedKey = TFn('subject_unnamed');
    d.subjects = d.subjects.filter(function (s) {
      if (!s) return false;
      if (String(s.name || '').trim() || String(s.nameZh || '').trim() || String(s.title || '').trim()) return true; /* legacy title migrates later in clean() */
      var used = d.homework.some(function (h) { return h && h.subjectId === s.id; }) ||
                 d.timetable.some(function (l) { return l && l.subjectId === s.id; });
      if (used) { s.name = unnamedKey; return true; }
      return false;
    });
    if (!Array.isArray(d._tombstones)) d._tombstones = [];

    /* A/B rows are themselves proof that rotation is in use. Older sync and
       import paths could reset the switch without removing those rows, which
       hid the week controls even though the student's data was still present. */
    d.timetable.forEach(function (e) {
      var w = String(e.week || 'all').trim().toUpperCase();
      if (w === 'ODD' || w === '单' || w === '单周') w = 'A';
      else if (w === 'EVEN' || w === '双' || w === '双周') w = 'B';
      else if (w !== 'A' && w !== 'B') w = 'all';
      e.week = w;
    });
    if (d.timetable.some(function (e) { return e.week === 'A' || e.week === 'B'; })) {
      d.settings.rotation = true;
    }


    if (!Array.isArray(d.periods) || !d.periods.length) d.periods = defaultPeriods();

    /* One-time move to the school's real times. Only when the stored periods
       still look like the old factory default (08:00, eight of them) — a
       timetable the user has edited is left exactly as it is. */
    if (!d.settings._periodsFromPdf) {
      var looksDefault = d.periods.length === 8 && d.periods[0] && d.periods[0].start === '08:00' && d.periods[0].end === '08:45';
      if (looksDefault) d.periods = defaultPeriods();
      d.settings._periodsFromPdf = true;
    }
    /* Credits are additive: a period without one is worth 1, or 1.5 for the
       two long blocks, so an imported or hand-made period still counts. */
    d.periods.forEach(function (p) {
      /* From the period's length when it has valid times (40 min = 1, to
         the nearest half: the school's own periods come out as 1 and 1.5);
         the period number is only the fallback. */
      if (typeof p.credits !== 'number' || p.credits <= 0) {
        var ps = String(p.start || ''), pe = String(p.end || ''), span = NaN;
        if (/^\d{2}:\d{2}$/.test(ps) && /^\d{2}:\d{2}$/.test(pe)) span = (+pe.slice(0, 2) * 60 + +pe.slice(3)) - (+ps.slice(0, 2) * 60 + +ps.slice(3));
        p.credits = span > 0 ? Math.max(0.5, Math.round((span / 40) * 2) / 2) : periodCredits(Number(p.index) || 0);
      }
    });

    /* One-time move to the floating-glass shell.
       The default look was "paper + classic": a square white strip across the
       top and a tab bar welded to the bottom edge. The design that was always
       intended — floating, rounded, translucent bars — existed as a style but
       was never the default, so nobody saw it. Existing installs still carry
       the old values in storage, so changing the default alone would only
       affect new installs. This upgrades a device exactly once, and only when
       its appearance still matches the old default (a deliberate choice of
       another style is left alone). */
    if (!d.settings._uiMigrated) {
      var ac = d.settings.accent || {};
      if (ac.surface === 'paper' && (ac.nav === 'classic' || !ac.nav)) {
        d.settings.accent = Object.assign({}, ac, { surface: 'glass', nav: 'float', glass: ac.glass || 'frosted' });
      }
      d.settings._uiMigrated = true;
    }

    if (!d.settings._uiMigratedV71) {
      var a71 = d.settings.accent || {};
      var oldDefaultGlass = a71.glass === 'frosted' &&
        (a71.blur === undefined || a71.blur === 30) &&
        (a71.opacity === undefined || a71.opacity === 70) &&
        (a71.saturation === undefined || a71.saturation === 170) &&
        (a71.radius === undefined || a71.radius === 24);
      if (oldDefaultGlass) {
        d.settings.accent = Object.assign({}, a71, { glass: 'clear', blur: 16, opacity: 42, saturation: 150, radius: 24 });
      }
      if (!d.settings.art || !d.settings.art.backdrop) {
        d.settings.art = Object.assign({}, d.settings.art || {}, { backdrop: { preset: 'prismrain', dim: 0.22 } });
      }
      d.settings._uiMigratedV71 = true;
    }

    if (!d.settings._uiMigratedV8) {
      if (d.settings.greetingStyle === 'script' || d.settings.greetingStyle === 'classic') d.settings.greetingStyle = 'editorial';
      if (!d.settings.greetingFont) d.settings.greetingFont = 'palatino';
      if (!d.settings.greetingSize) d.settings.greetingSize = 38;
      if (!d.settings.greetingAlign) d.settings.greetingAlign = 'left';
      var a8 = d.settings.accent || {};
      if (a8.glass === 'clear' && a8.opacity === 42 && a8.radius === 24) {
        d.settings.accent = Object.assign({}, a8, { blur: 18, opacity: 28, saturation: 160, radius: 26 });
      }
      d.settings._uiMigratedV8 = true;
    }

    d.homework.forEach(function (h) {
      var touched = false;
      Object.keys(FIELD_ALIAS).forEach(function (canon) {
        if (adopt(h, canon, FIELD_ALIAS[canon], migration)) touched = true;
      });
      /* An exam bucket (midterm vs final) is new. Records written before it
         existed simply have no term and are classified from their title by
         CALC.examTermOf, so nothing has to be invented here. */
      if (h.term === undefined) adopt(h, 'term', ['examTerm', 'examPeriod', 'bucket'], migration);

      if (!Array.isArray(h.tags)) h.tags = [];
      if (!Array.isArray(h.labels)) h.labels = [];
      if (!Array.isArray(h.subtasks)) h.subtasks = [];
      if (!h.status) h.status = 'todo';
      if (h.status === 'finished') { h.status = 'done'; touched = true; }
      if (!h.priority) h.priority = 'normal';

      /* The category vocabulary grew from three values to four. Anything
         unrecognised — including a value from a build that named its types
         differently — lands on `homework`, which is what it was in practice. */
      var canon = CATEGORY_ALIAS[String(h.category || '').toLowerCase().trim()];
      if (canon && canon !== h.category) { h.category = canon; migration.categories++; touched = true; }
      else if (!canon) { h.category = 'homework'; migration.categories++; touched = true; }

      migrateScore(h, migration);
      if (touched) migration.records++;
    });

    d.todos.forEach(normalizeTodo);

    d.events.forEach(function (e) {
      if (!e.type) e.type = 'event';
      adopt(e, 'date', ['day', 'when'], migration);
      adopt(e, 'title', ['name', 'text'], migration);
    });
    d.subjects.forEach(function (s) {
      adopt(s, 'name', ['title', 'label'], migration);
      adopt(s, 'color', ['colour'], migration);
    });

    /* Some early records referenced a subject by NAME rather than by id. Those
       still resolve as long as the subject list is intact — which it is, since
       it lives in the same file. Doing this after the subjects are normalised
       means a renamed-by-alias subject still matches. */
    var byName = {};
    d.subjects.forEach(function (s) {
      if (s && s.id && s.name) byName[String(s.name).toLowerCase()] = s.id;
    });
    var known = {};
    d.subjects.forEach(function (s) { if (s && s.id) known[s.id] = true; });

    function resolveSubject(rec) {
      if (rec.subjectId && known[rec.subjectId]) return;
      if (rec.subjectId && byName[String(rec.subjectId).toLowerCase()]) {
        rec.subjectId = byName[String(rec.subjectId).toLowerCase()];
        migration.fields++;
        return;
      }
      if (rec.subject && byName[String(rec.subject).toLowerCase()]) {
        rec.subjectId = byName[String(rec.subject).toLowerCase()];
        migration.fields++;
      }
    }
    d.homework.forEach(resolveSubject);
    d.todos.forEach(resolveSubject);
    d.timetable.forEach(resolveSubject);
    d.events.forEach(resolveSubject);
    d.studySessions.forEach(resolveSubject);

    return d;
  }

  function dataHasUserRecords(d) {
    if (!d || typeof d !== 'object' || Array.isArray(d)) return false;
    /* Factory periods exist even in a brand-new file. They are not evidence
       that a backup contains the student's own work. */
    for (var i = 0; i < COLLECTIONS.length; i++) {
      var c = COLLECTIONS[i];
      if (c !== 'periods' && Array.isArray(d[c]) && d[c].length) return true;
    }
    return false;
  }

  var ACCEPTED_APPS = ['vanir', 'landscape', 'sams-planner'];
  var ACCEPTED_SAFETY_KINDS = ['vanir-safety', 'landscape-safety', 'sams-planner-safety'];
  var ACCEPTED_BACKUP_KINDS = ['vanir-backup', 'landscape-backup', 'sams-planner-backup'];

  function readSafetyBackups() {
    var out = [];
    [LS_SAFE_A, LS_SAFE_B, 'landscape.safety.a.v1', 'landscape.safety.b.v1'].forEach(function (key) {
      try {
        var raw = localStorage.getItem(key);
        if (!raw) return;
        var env = JSON.parse(raw);
        if (!env || ACCEPTED_APPS.indexOf(env.app) === -1 || ACCEPTED_SAFETY_KINDS.indexOf(env.kind) === -1 ||
            !env.data || typeof env.data !== 'object' || Array.isArray(env.data)) return;
        out.push({ day: env.at && !isNaN(new Date(env.at)) ? global.U.toKey(new Date(env.at)) : String(env.at || '').slice(0, 10), at: env.at || '',
          reason: env.reason || 'safety', build: env.build || '', slot: key, data: env.data });
      } catch (e) { /* one damaged slot never hides the other */ }
    });
    out.sort(function (a, b) { return String(b.at).localeCompare(String(a.at)); });
    return out;
  }

  function writeSafetyCheckpoint(reason, force) {
    if (!data) return null;
    var now = Date.now();
    if (!force && lastSafetyWrite && now - lastSafetyWrite < 5 * 60 * 1000) return null;
    try {
      var existing = readSafetyBackups();
      /* An interrupted empty state must never replace a useful safety copy.
         Deliberate wipes still leave the old copy available for recovery. */
      if (!dataHasUserRecords(data) && existing.some(function (s) { return dataHasUserRecords(s.data); })) return null;
      var slot = existing.length && existing[0].slot === LS_SAFE_A ? LS_SAFE_B : LS_SAFE_A;
      var env = {
        app: APP_ID, kind: 'vanir-safety', schema: SCHEMA,
        at: new Date(now).toISOString(), build: String(global.APP_BUILD || ''),
        reason: reason || 'autosave', data: global.U.deepClone(data)
      };
      localStorage.setItem(slot, JSON.stringify(env));
      lastSafetyWrite = now;
      meta.lastBackup = env.at;
      persistMeta();
      return env;
    } catch (e) { return null; }
  }

  function load() {
    loadMeta();
    var build = String(global.APP_BUILD || '');
    var lastBuild = '';
    try { lastBuild = localStorage.getItem(LS_LASTBUILD) || ''; } catch (e) {}

    var raw = null;
    var migratedFrom = '';
    try {
      raw = localStorage.getItem(LS_KEY);
      if (!raw) {
        var leg = localStorage.getItem('landscape.v1') || localStorage.getItem('landscape.data.v1');
        if (leg) { raw = leg; migratedFrom = 'landscape'; }
        else {
          var sp = localStorage.getItem('samsplanner.v1') || localStorage.getItem('samsplanner.data.v1');
          if (sp) { raw = sp; migratedFrom = 'sams-planner'; }
        }
      }
    } catch (e) {}

    var parsed = null;
    if (raw) {
      try {
        var obj = JSON.parse(raw);
        if (obj && typeof obj === 'object' && !Array.isArray(obj)) parsed = obj;
      } catch (e) { parsed = null; }
    }

    function snapshotHasUserRecords(sn) {
      return !!(sn && dataHasUserRecords(sn.data));
    }

    /* A previous failed launch may already have written a structurally valid
       empty file. Recover it only across a build change, only without delete
       markers, and never when settings carry an explicit wipe revision. This
       deliberately conservative case cannot resurrect an intentional wipe. */
    var emptyInterruptedUpgrade = !!(raw && parsed && lastBuild !== build &&
      !snapshotHasUserRecords({ data: parsed }) &&
      !(parsed.settings && parsed.settings._rev) &&
      !(Array.isArray(parsed._tombstones) && parsed._tombstones.length));

    if (!parsed || emptyInterruptedUpgrade) {
      /* A missing main key is just as much a recovery case as corrupt JSON.
         An install identity change, a browser partition or an interrupted
         migration can leave the snapshots behind while the main key is absent.
         Starting empty in that situation made the data look permanently lost. */
      if (raw) {
        loadState.status = 'rescued';
        loadState.bytes = raw.length;
        loadState.rescueRaw = raw;
        try { localStorage.setItem(LS_RESCUE, raw); loadState.rescueRaw = null; } catch (e) {
          /* Never destroy snapshots to make room for another copy. A failed
             rescue write is preferable to deleting the remaining restore points. */
        }
      }
      var snaps = [];
      var fallback = null;
      try {
        /* Snapshots and both standalone safety slots share one automatic
           recovery path. No export, server or manual file selection is needed. */
        snaps = Store.snapshots().concat(Store.safetyBackups());
        snaps.sort(function (a, b) { return String(b.at || '').localeCompare(String(a.at || '')); });
      } catch (e) {}
      for (var si = 0; si < snaps.length; si++) {
        if (!snaps[si] || !snaps[si].data || typeof snaps[si].data !== 'object' || Array.isArray(snaps[si].data)) continue;
        if (!fallback) fallback = snaps[si];
        /* An automatic empty snapshot must not hide an older snapshot that
           still holds the student's records. */
        if (snapshotHasUserRecords(snaps[si])) {
          parsed = snaps[si].data;
          loadState.status = 'recovered';
          loadState.recovered = snaps[si].at || '';
          break;
        }
      }
      /* With corrupt bytes, a structurally valid empty snapshot is still safer
         than half-reading the corrupt file. With a genuinely absent main key,
         do not resurrect an empty snapshot over a legitimate first run. */
      if (!parsed && raw && fallback) {
        parsed = fallback.data;
        loadState.status = 'recovered';
        loadState.recovered = fallback.at || '';
      }
    }

    data = parsed || emptyData();

    /* A new build is about to run normalize() over data written by an older
       one. Snapshot the file exactly as it was found first, so an upgrade is
       always reversible — the promise is only worth something if it can be
       undone. */
    loadState.fromBuild = lastBuild;
    loadState.toBuild = build;
    var hasContent = !!parsed && (function () {
      for (var i = 0; i < COLLECTIONS.length; i++) {
        if (Array.isArray(parsed[COLLECTIONS[i]]) && parsed[COLLECTIONS[i]].length) return true;
      }
      return false;
    })();
    if (hasContent && lastBuild !== build) {
      try { Store.snapshot('pre-upgrade'); } catch (e) {}
    }

    normalize();
    /* Restore A/B lessons before the timetable duplicate repair runs. During
       rescue of an unreadable main blob, never write anything: the original
       damaged bytes must remain untouched for a later manual recovery. */
    var rotationRecovery = { restored: 0 };
    if (!loadState.status) rotationRecovery = Store.recoverRotationData();
    loadState.rotationRecovered = rotationRecovery.restored || 0;
    /* Rebuild the missing main blob from the recovered snapshot or legacy migration only after
       normalization succeeds. The snapshots and original legacy keys remain untouched. */
    loadState.migratedFrom = migratedFrom;
    if (loadState.status === 'recovered' || (migratedFrom && parsed && !loadState.status)) saveNow();
    if (build) { try { localStorage.setItem(LS_LASTBUILD, build); } catch (e) {} }
    // Adopt the highest revision we have ever seen.
    var maxRev = 0;
    eachRecord(function (rec) { if (rec._rev && rec._rev > maxRev) maxRev = rec._rev; });
    if (data.settings._rev && data.settings._rev > maxRev) maxRev = data.settings._rev;
    revCounter = Math.max(revCounter, maxRev);
    return data;
  }

  /* Make room for the live dataset by dropping the oldest snapshots. The
     newest snapshot and both safety slots always stay. Returns true when
     something was removed. */
  function trimSnapshotsOnce() {
    try {
      var raw = localStorage.getItem(LS_SNAP);
      var snaps = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(snaps) || snaps.length <= 1) return false;
      snaps.pop();
      localStorage.setItem(LS_SNAP, JSON.stringify(snaps));
      return true;
    } catch (e) { return false; }
  }

  function dropOlderSafety() {
    try {
      /* Oldest first. The newer slot can be the big stale one (a launch
         checkpoint of an empty file is often the older, tiny slot), so the
         second call removes it too. The live file being written is newer
         than both, and the newest snapshot stays. */
      var slots = readSafetyBackups();
      if (!slots.length) return false;
      localStorage.removeItem(slots[slots.length - 1].slot);
      return true;
    } catch (e) { return false; }
  }

  var lastFullToast = 0;
  var suppressDriverWrite = false;
  var driverUnsub = null;
  var driverFlushQueued = false;
  var driverFlushGen = 0;

  function toDbRow(collection, rec, isTombstone) {
    var rid = collection === 'settings' ? 'global' : String((rec && rec.id) || '');
    return {
      collection: String(collection),
      id: rid,
      rev: Number((rec && rec._rev) || 0),
      upd: String((rec && rec._upd) || ''),
      dev: String((rec && rec._dev) || meta.deviceId || ''),
      del: isTombstone || (rec && rec._del) ? 1 : 0,
      dirty: (rec && rec._dirty) ? 1 : 0,
      payload_json: JSON.stringify(rec || {})
    };
  }

  function buildFullDriverBatch() {
    var rows = [];
    if (data) {
      COLLECTIONS.forEach(function (c) {
        (Array.isArray(data[c]) ? data[c] : []).forEach(function (r) {
          if (r && r.id !== undefined && r.id !== null && r.id !== '') rows.push(toDbRow(c, r, false));
        });
      });
      if (data.settings) rows.push(toDbRow('settings', data.settings, false));
      (Array.isArray(data._tombstones) ? data._tombstones : []).forEach(function (t) {
        if (t && t.collection && t.id) rows.push(toDbRow(t.collection, t, true));
      });
    }
    var kv = [
      { key: LS_META, value_json: JSON.stringify(meta) },
      { key: LS_INSTANT_NOTES, value_json: JSON.stringify(readInstantNotes()) },
      { key: LS_USAGE_LOG, value_json: JSON.stringify(readUsageLog() || { v: 1, days: {} }) }
    ];
    if (data && data._replaced) kv.push({ key: '_replaced', value_json: String(data._replaced) });
    return { rows: rows, kv: kv };
  }

  function flushDriverNow() {
    if (suppressDriverWrite || !data) return Promise.resolve(null);
    var drv = getStorageDriver();
    var batch = buildFullDriverBatch();
    return Promise.resolve(drv.upsertBatch(batch.rows, batch.kv, revCounter)).catch(function (err) {
      var msg = String((err && err.message) || err || '');
      if (/SQLITE_CORRUPT|malformed|not a database/i.test(msg)) {
        loadState.status = 'sqlite_corrupt';
        loadState.syncBlocked = true;
        loadState.integrityError = msg;
      }
      return null;
    });
  }

  function scheduleDriverFlush() {
    if (suppressDriverWrite || driverFlushQueued || !data) return;
    driverFlushQueued = true;
    var gen = driverFlushGen;
    Promise.resolve().then(function () {
      driverFlushQueued = false;
      if (gen !== driverFlushGen) return;
      flushDriverNow();
    });
  }

  function saveNow() {
    /* An unreadable main file is left exactly as found until its bytes are
       safely copied to the rescue slot. Retry that copy on every save. */
    if (loadState.rescueRaw) {
      try { localStorage.setItem(LS_RESCUE, loadState.rescueRaw); loadState.rescueRaw = null; } catch (e) {}
      if (loadState.rescueRaw) {
        persistMeta();
        storageFullToast();
        return false;
      }
    }
    var json = JSON.stringify(data);
    var droppedSafety = 0;
    for (var attempt = 0; attempt < 16; attempt++) {
      try {
        localStorage.setItem(LS_KEY, json);
        persistMeta();
        if (!suppressDriverWrite) scheduleDriverFlush();
        return true;
      } catch (e) {
        /* Live edits matter more than the twelfth restore point. Never trim
           while a rescue is pending: the snapshots are its recovery source. */
        if (loadState.status === 'rescued' || !trimSnapshotsOnce()) {
          /* Last resort before losing live edits: the older of the two safety
             copies (the newer one and the snapshots' newest entry stay). */
          if (loadState.status !== 'rescued' && droppedSafety < 2 && dropOlderSafety()) { droppedSafety++; continue; }
          break;
        }
      }
    }
    storageFullToast();
    return false;
  }

  function storageFullToast() {
    var now = Date.now();
    if (now - lastFullToast < 30000) return;
    /* Before the UI exists there is no one to tell; don't use up the cooldown. */
    if (!(global.UI && global.UI.toast && typeof document !== 'undefined' && typeof document.getElementById === 'function' && document.getElementById('toastRoot'))) return;
    lastFullToast = now;
    var msg = global.I18N && global.I18N.t ? global.I18N.t('storage_full') : 'Storage is full. Changes are not being saved.';
    global.UI.toast(msg, 'error', global.App && global.App.go ? {
      label: global.I18N && global.I18N.t ? global.I18N.t('storage_full_fix') : 'Open Data',
      onClick: function () { try { global.App.go('settings'); } catch (e) {} }
    } : undefined);
  }

  var scheduleSave = global.U.debounce(function () { saveNow(); }, 220);

  function nextRev() {
    revCounter = Math.max(revCounter + 1, Date.now() * 1000);
    return revCounter;
  }

  function stamp(rec, opts) {
    opts = opts || {};
    rec._rev = nextRev();
    rec._upd = new Date().toISOString();
    rec._dev = meta.deviceId;
    rec._dirty = true;
    if (opts.deleted) rec._del = true;
    persistMeta();
    return rec;
  }

  function eachRecord(fn) {
    COLLECTIONS.forEach(function (c) {
      var arr = data[c];
      if (!Array.isArray(arr)) return;
      arr.forEach(function (r) { fn(r, c); });
    });
    if (data.settings) fn(data.settings, 'settings');
  }

  function emit(evt) {
    listeners.forEach(function (fn) {
      try { fn(evt); } catch (e) { console.error(e); }
    });
  }

  /* ------------------------------------------------------------------ */
  export const Store = {};

  Store.COLLECTIONS = COLLECTIONS;
  Store.APP_ID = APP_ID;
  Store.STORAGE_KEY = LS_KEY;
  Store.normalizeSettings = normalizeSettings;
  Store.SCHEMA = SCHEMA;

  /* What the last normalize() pass had to adapt. The app uses it to tell the
     user, once, that data written by an older version came across intact —
     which is a claim worth being able to back up with a number. */
  Store.lastMigration = function () {
    return {
      records: migration.records,
      fields: migration.fields,
      categories: migration.categories,
      scores: migration.scores,
      weights: migration.weights,
      total: migration.records + migration.fields + migration.categories + migration.scores + (migration.weights ? 1 : 0)
    };
  };

  /* ------------------------------------------------------------------ */
  /* Several tabs or windows on one device                               */
  /* Each tab holds its own copy of the dataset and saves all of it, so a
     stale tab used to overwrite edits and deletes made in another one. When
     another tab writes the main key, merge its file with ours record by
     record (higher revision wins, tombstones included), adopt the result and
     re-render. Only when this tab still holds something newer is the merged
     file written back, so two tabs settle after one exchange. */
  function revOf(rec) { return rec && Number(rec._rev) || 0; }

  /* Wipe, snapshot restore and Replace import swap the whole file. They stamp
     `_replaced` so another tab adopts the new file as a whole instead of
     merging its own old records back in (those have no tombstones). */
  function markReplaced() {
    if (data) data._replaced = Math.max(Date.now(), (Number(data._replaced) || 0) + 1);
  }

  /* Newer revision wins. Two tabs can stamp the same revision in the same
     millisecond; then both pick the same copy (the larger JSON), so they
     converge instead of each adopting the other's edit. */
  function wins(a, b) {
    var ra = revOf(a), rb = revOf(b);
    if (ra !== rb) return ra > rb;
    return JSON.stringify(a) > JSON.stringify(b);
  }

  function mergeOtherTab(raw) {
    if (!data || !raw) return false;
    var incoming = null;
    try { incoming = JSON.parse(raw); } catch (e) { return false; }
    if (!incoming || typeof incoming !== 'object' || Array.isArray(incoming)) return false;

    var theirGen = Number(incoming._replaced) || 0, ourGen = Number(data._replaced) || 0;
    if (theirGen > ourGen) {
      data = incoming;
      normalize();
      eachRecord(function (rec) { if (revOf(rec) > revCounter) revCounter = revOf(rec); });
      emit({ type: 'remote', reason: 'other-tab' });
      return true;
    }
    if (ourGen > theirGen) { scheduleSave(); return true; }

    var tombs = Array.isArray(incoming._tombstones) ? incoming._tombstones : [];
    var tombIndex = {};
    tombs.forEach(function (t, i) { if (t && t.collection && t.id) tombIndex[t.collection + '\u0000' + t.id] = i; });
    (Array.isArray(data._tombstones) ? data._tombstones : []).forEach(function (t) {
      if (!t || !t.collection || !t.id) return;
      var k = t.collection + '\u0000' + t.id;
      if (tombIndex[k] === undefined) { tombIndex[k] = tombs.length; tombs.push(t); }
      else if (revOf(t) > revOf(tombs[tombIndex[k]])) tombs[tombIndex[k]] = t;
    });
    incoming._tombstones = tombs;

    var js = JSON.stringify;
    var changedCols = [];
    var prevSettings = js(data.settings || {});

    COLLECTIONS.forEach(function (c) {
      var curArr = Array.isArray(data[c]) ? data[c] : [];
      var prevSerialized = curArr.length ? js(curArr) : '[]';
      var arr = Array.isArray(incoming[c]) ? incoming[c] : [];
      var byId = {};
      arr.forEach(function (r, i) { if (r && r.id !== undefined) byId[r.id] = i; });
      curArr.forEach(function (r) {
        if (!r || r.id === undefined) return;
        var i = byId[r.id];
        if (i === undefined) { byId[r.id] = arr.length; arr.push(r); }
        else if (wins(r, arr[i])) arr[i] = r;
      });
      /* A delete recorded in either tab removes every copy that is not newer. */
      incoming[c] = arr.filter(function (r) {
        var ti = r ? tombIndex[c + '\u0000' + r.id] : undefined;
        return ti === undefined || revOf(tombs[ti]) < revOf(r);
      });
      if ((incoming[c].length ? js(incoming[c]) : '[]') !== prevSerialized) changedCols.push(c);
    });

    if (data.settings && (!incoming.settings || wins(data.settings, incoming.settings))) {
      incoming.settings = data.settings;
    }
    if (js(incoming.settings || {}) !== prevSettings && changedCols.indexOf('settings') < 0) {
      changedCols.push('settings');
    }

    /* Write back only when this tab contributed something the other lacks. */
    var localNewer = js(incoming) !== raw;
    data = incoming;
    normalize();
    eachRecord(function (rec) { if (revOf(rec) > revCounter) revCounter = revOf(rec); });
    tombs.forEach(function (t) { if (revOf(t) > revCounter) revCounter = revOf(t); });
    if (localNewer) scheduleSave();
    if (changedCols.length) emit({ type: 'remote', reason: 'other-tab', collections: changedCols });
    return true;
  }
  Store._mergeOtherTab = mergeOtherTab;

  var tabListener = false;
  function listenToOtherTabs() {
    if (tabListener || !global.addEventListener) return;
    tabListener = true;
    global.addEventListener('storage', function (e) {
      if (!e) return;
      if (e.key === LS_KEY && e.newValue) {
        try { mergeOtherTab(e.newValue); } catch (err) { console.error(err); }
      } else if (e.key === LS_META && e.newValue) {
        /* Never hand out a revision another tab has already used. */
        try {
          var m = JSON.parse(e.newValue);
          if (m && Number(m.rev) > revCounter) revCounter = Number(m.rev);
        } catch (err) { /* ignore */ }
      }
    });
  }

  Store.init = function () {
    load();
    listenToOtherTabs();
    ensureDriverSubscription();
    return Store;
  };

  function ensureDriverSubscription() {
    if (driverUnsub) return;
    try {
      driverUnsub = getStorageDriver().onCommitted(function (evt) {
        try { Store.applyCommittedRows(evt); } catch (_) {}
      });
    } catch (_) {}
  }

  Store.setStorageDriver = function (drv) {
    driverFlushGen++;
    driverFlushQueued = false;
    if (driverUnsub) { try { driverUnsub(); } catch (_) {} driverUnsub = null; }
    return setStorageDriver(drv);
  };

  Store.storageDriverName = function () {
    return getStorageDriver().name || 'memory';
  };

  function quietSave() {
    suppressDriverWrite = true;
    try { saveNow(); } finally { suppressDriverWrite = false; }
  }

  function adoptMaxRev() {
    eachRecord(function (r) { if (r._rev && r._rev > revCounter) revCounter = r._rev; });
  }

  function applyKvEntries(list, targetData) {
    var touched = false;
    (Array.isArray(list) ? list : []).forEach(function (entry) {
      if (!entry || !entry.key) return;
      try {
        var v = JSON.parse(entry.value_json);
        if (entry.key === LS_INSTANT_NOTES && Array.isArray(v)) {
          if (targetData) {
            var curInst = readInstantNotes();
            var curMaxU = curInst.reduce(function (m, x) { return Math.max(m, Number(x && x.updated || 0)); }, 0);
            var dbMaxU = v.reduce(function (m, x) { return Math.max(m, Number(x && x.updated || 0)); }, 0);
            if (!v.length && curInst.length) return;
            if (curMaxU > dbMaxU) return;
          }
          suppressDriverWrite = true;
          try { writeInstantNotes(v); } finally { suppressDriverWrite = false; }
          touched = true;
        } else if (entry.key === LS_USAGE_LOG && v && v.days) {
          suppressDriverWrite = true;
          try { writeUsageLog(v); } finally { suppressDriverWrite = false; }
          if (typeof global.__LANDSCAPE_RELOAD_USAGE__ === 'function') global.__LANDSCAPE_RELOAD_USAGE__();
        } else if (entry.key === LS_META && v && typeof v === 'object') {
          if (targetData) Object.keys(meta).forEach(function (k) { if (v[k] !== undefined) meta[k] = v[k]; });
          else if (Number(v.rev || 0) > revCounter) revCounter = Number(v.rev);
        } else if (targetData && entry.key === '_replaced') {
          targetData._replaced = Number(v) || 0;
        }
      } catch (_) {}
    });
    return touched;
  }

  Store.applyCommittedRows = function (evt) {
    if (!evt || typeof evt !== 'object') return false;
    if (!data) Store.init();
    if (evt.wiped) {
      suppressDriverWrite = true;
      try { Store.wipe(); } finally { suppressDriverWrite = false; }
      return true;
    }
    var changedCols = {};
    (Array.isArray(evt.rows) ? evt.rows : []).forEach(function (row) {
      if (!row || !row.collection || !row.id) return;
      var rec = null;
      try { rec = row.payload && typeof row.payload === 'object' ? Object.assign({}, row.payload) : JSON.parse(row.payload_json || '{}'); } catch (_) { return; }
      if (!rec || typeof rec !== 'object') return;
      rec.id = row.collection === 'settings' ? 'global' : row.id;
      rec._rev = Number(row.rev !== undefined ? row.rev : (rec._rev || 0));
      rec._upd = row.upd || rec._upd || '';
      rec._dev = row.dev || rec._dev || '';
      rec._del = !!(row.del || rec._del);
      rec._dirty = !!row.dirty;
      if (Store.applyRemote(row.collection, row.id, rec)) changedCols[row.collection] = 1;
    });
    if (applyKvEntries(evt.kv, null)) changedCols.notes = 1;
    if (Number(evt.meta_rev) > revCounter) revCounter = Number(evt.meta_rev);
    var cols = Object.keys(changedCols);
    if (!cols.length) return false;
    quietSave();
    emit({ type: 'remote', reason: 'cross-window', collections: cols });
    return true;
  };

  function recoverFromRescueOrSnapshots(lsRaw, lsParsed) {
    var picked = null;
    try {
      var rParsed = JSON.parse((global.localStorage && global.localStorage.getItem(LS_PRE_SQLITE_RESCUE)) || 'null');
      if (rParsed && typeof rParsed === 'object' && !Array.isArray(rParsed) && dataHasUserRecords(rParsed)) picked = rParsed;
    } catch (_) {}
    if (!picked && lsParsed && dataHasUserRecords(lsParsed)) picked = lsParsed;
    if (!picked) {
      try {
        var snaps = Store.snapshots().concat(Store.safetyBackups()).sort(function (a, b) { return String(b.at || '').localeCompare(String(a.at || '')); });
        for (var i = 0; i < snaps.length; i++) {
          if (snaps[i] && dataHasUserRecords(snaps[i].data)) { picked = snaps[i].data; break; }
        }
      } catch (_) {}
    }
    data = picked || emptyData();
    normalize();
    adoptMaxRev();
    if (lsRaw === null || picked) quietSave();
  }

  Store.hydrateAsync = async function () {
    driverFlushGen++;
    driverFlushQueued = false;
    var drv = getStorageDriver();
    listenToOtherTabs();
    ensureDriverSubscription();
    loadMeta();
    var boot = null;
    var bootFailed = false;
    try { boot = await drv.bootstrap(); } catch (_) { bootFailed = true; }
    var dbRows = Array.isArray(boot && boot.records) ? boot.records : [];
    var dbKv = Array.isArray(boot && boot.kv) ? boot.kv : [];
    var lsRaw = null;
    var lsParsed = null;
    try {
      lsRaw = global.localStorage ? global.localStorage.getItem(LS_KEY) : null;
      var p = lsRaw ? JSON.parse(lsRaw) : null;
      if (p && typeof p === 'object' && !Array.isArray(p)) lsParsed = p;
    } catch (_) {}

    if (bootFailed || (boot && boot.integrity_ok === false)) {
      loadState.status = 'sqlite_corrupt';
      loadState.syncBlocked = true;
      loadState.integrityError = String((boot && boot.integrity_error) || 'SQLite integrity check failed');
      loadState.quarantinedPath = String((boot && boot.quarantined_path) || '');
      recoverFromRescueOrSnapshots(lsRaw, lsParsed);
      return Store;
    }

    if (dbRows.length === 0 && lsParsed && dataHasUserRecords(lsParsed)) {
      try { if (global.localStorage && !global.localStorage.getItem(LS_PRE_SQLITE_RESCUE)) global.localStorage.setItem(LS_PRE_SQLITE_RESCUE, lsRaw); } catch (_) {}
      data = lsParsed;
      normalize();
      adoptMaxRev();
      var migBatch = buildFullDriverBatch();
      var ack = await drv.upsertBatch(migBatch.rows, migBatch.kv, revCounter);
      if (ack && Number(ack.upserted || 0) >= migBatch.rows.length) {
        await drv.upsertBatch([], [{ key: 'migration_v1_done', value_json: 'true' }], revCounter);
      }
      quietSave();
      return Store;
    }

    if (dbRows.length > 0 || dbKv.length > 0) {
      var reconstructed = emptyData();
      dbRows.forEach(function (row) {
        if (!row || !row.collection || !row.id) return;
        var obj = null;
        try { obj = JSON.parse(row.payload_json || '{}'); } catch (_) { return; }
        if (!obj || typeof obj !== 'object') return;
        obj.id = row.collection === 'settings' ? 'global' : row.id;
        obj._rev = Number(row.rev || obj._rev || 0);
        obj._upd = row.upd || obj._upd || '';
        obj._dev = row.dev || obj._dev || '';
        obj._dirty = !!row.dirty;
        if (row.del) reconstructed._tombstones.push({ collection: row.collection, id: row.id, _rev: obj._rev, _upd: obj._upd, _dev: obj._dev, _dirty: obj._dirty, _del: true });
        else if (row.collection === 'settings') reconstructed.settings = obj;
        else if (Array.isArray(reconstructed[row.collection])) reconstructed[row.collection].push(obj);
      });
      applyKvEntries(dbKv, reconstructed);
      data = reconstructed;
      normalize();
      if (lsRaw) { suppressDriverWrite = true; try { mergeOtherTab(lsRaw); } finally { suppressDriverWrite = false; } }
      adoptMaxRev();
      quietSave();
      return Store;
    }

    Store.init();
    return Store;
  };

  Store.flushDriverNow = flushDriverNow;

  Store.acknowledgeRecovery = function () {
    loadState.syncBlocked = false;
    if (loadState.status === 'sqlite_corrupt') loadState.status = '';
    loadState.integrityError = '';
    loadState.quarantinedPath = '';
    return Store.dataHealth();
  };

  Store.searchNotesAsync = function (query, limit) {
    var fallback = []
      .concat(Store.all('notes').map(function (n) { return Object.assign({ _collection: 'notes' }, n); }))
      .concat(Store.all('folio_note').map(function (n) { return Object.assign({ _collection: 'folio_note' }, n); }));
    return Promise.resolve(getStorageDriver().searchNotes(query, limit || 30, fallback));
  };

  /* A plain-language report of what the last load found. The About page shows
     it, so the promise that nothing was lost is a number on screen rather
     than a sentence in a document. */
  Store.dataHealth = function () {
    var counts = {};
    COLLECTIONS.forEach(function (c) {
      counts[c] = Array.isArray(data[c]) ? data[c].length : 0;
    });
    /* countRecords() is the number the rest of the app shows, settings
       included. Reporting a different total here would make the two disagree
       on the same screen. */
    var total = countRecords();
    var bytes = 0;
    try { bytes = (localStorage.getItem(LS_KEY) || '').length; } catch (e) {}
    var rescue = null;
    try {
      var r = localStorage.getItem(LS_RESCUE);
      if (r) rescue = r.length;
    } catch (e) {}
    return {
      status: loadState.status || 'ok',
      rescuedBytes: loadState.bytes,
      recoveredFrom: loadState.recovered,
      rotationRecovered: loadState.rotationRecovered || 0,
      rescueBytes: rescue,
      fromBuild: loadState.fromBuild,
      toBuild: loadState.toBuild,
      upgraded: !!loadState.fromBuild && loadState.fromBuild !== loadState.toBuild,
      records: total,
      counts: counts,
      driver: Store.storageDriverName(),
      syncBlocked: !!loadState.syncBlocked,
      integrityError: loadState.integrityError || '',
      quarantinedPath: loadState.quarantinedPath || '',
      bytes: bytes,
      snapshots: Store.snapshots().length,
      safetyCopies: Store.safetyBackups().length,
      lastBackup: meta.lastBackup || ''
    };
  };

  /* The rescued bytes are kept for as long as they are useful and no longer:
     once the user has a good backup on disk, the copy is dead weight. */
  Store.clearRescue = function () {
    try { localStorage.removeItem(LS_RESCUE); } catch (e) {}
    loadState.rescueRaw = null;
    loadState.status = '';
    loadState.bytes = 0;
  };

  /* Whether this browser keeps what the app writes: 'ok', 'full' or 'blocked'
     (storage disabled, a blocking policy, some embedded WebViews). The app
     still runs in memory in the last two cases, so the user must be told. */
  Store.storageStatus = function () {
    var k = 'vanir.probe.v1';
    try {
      var ls = global.localStorage;
      ls.setItem(k, '1');
      var back = ls.getItem(k);
      ls.removeItem(k);
      return back === '1' ? 'ok' : 'blocked';
    } catch (e) {
      var n = String(e && (e.name || e.code) || '');
      return /quota|22|1014/i.test(n) ? 'full' : 'blocked';
    }
  };

  Store.raw = function () { return data; };
  Store.settings = function () { return data.settings; };
  Store.meta = function () { return meta; };
  Store.deviceId = function () { return meta.deviceId; };

  Store.all = function (collection) {
    var arr = data[collection];
    return Array.isArray(arr) ? arr : [];
  };

  Store.get = function (collection, id) {
    var arr = Store.all(collection);
    for (var i = 0; i < arr.length; i++) if (arr[i].id === id) return arr[i];
    return null;
  };

  Store.find = function (collection, fn) {
    return Store.all(collection).filter(fn);
  };

  function normSubjectLabel(value) {
    var text = String(value || '').trim();
    try { if (text.normalize) text = text.normalize('NFKC'); } catch (e) {}
    return text.replace(/\s+/g, ' ').toLowerCase();
  }

  function subjectLabels(subject) {
    return [subject && subject.name, subject && subject.nameZh]
      .map(normSubjectLabel).filter(Boolean);
  }

  function sameSubjectIdentity(a, b) {
    if (!a || !b || a.mergedInto || b.mergedInto) return false;
    var aa = subjectLabels(a), bb = subjectLabels(b);
    var sameName = aa.some(function (label) { return bb.indexOf(label) >= 0; });
    if (!sameName) return false;
    /* Course code distinguishes sections, while teacher and room are mutable
       metadata. A blank code is still a useful duplicate-review key, but never
       enough evidence for an automatic cross-device merge. */
    return normSubjectLabel(a.code) === normSubjectLabel(b.code);
  }

  Store.findSubjectDuplicates = function (candidate, excludeId, includeArchived) {
    return Store.all('subjects').filter(function (subject) {
      if (!subject || subject.id === excludeId || subject.mergedInto) return false;
      if (!includeArchived && subject.archived) return false;
      return sameSubjectIdentity(candidate, subject);
    });
  };

  Store.findSubjectDuplicate = function (candidate, excludeId) {
    return Store.findSubjectDuplicates(candidate, excludeId, false)[0] || null;
  };

  Store.addSubject = function (subject) {
    if (!subject || typeof subject !== 'object') return { ok: false, reason: 'invalid' };
    var sameId = subject.id && Store.get('subjects', subject.id);
    if (sameId) return { ok: false, subject: sameId, duplicate: true, reason: 'id-exists' };
    var duplicate = Store.findSubjectDuplicate(subject, subject && subject.id);
    if (duplicate) return { ok: false, subject: duplicate, duplicate: true, reason: 'same-name-and-code' };
    return { ok: true, subject: Store.add('subjects', subject) };
  };

  Store.subjectReferenceCount = function (id) {
    var count = 0;
    COLLECTIONS.forEach(function (collection) {
      if (collection === 'subjects' || collection === 'folio_subject' || collection === 'folio_note') return;
      Store.all(collection).forEach(function (rec) { if (rec && rec.subjectId === id) count++; });
    });
    Store.all('folio_note').forEach(function (note) { if (note && note.subjectId === 'ps_' + id) count++; });
    return count;
  };

  /* Move every known reference. Planner references use the raw subject id;
     Folio mirrors use the explicit `ps_` namespace. */
  Store.moveSubjectReferences = function (sourceId, targetId) {
    if (!sourceId || !targetId || sourceId === targetId) return { refs: 0, folioNotes: 0 };
    var changed = { refs: 0, folioNotes: 0 };
    COLLECTIONS.forEach(function (collection) {
      if (collection === 'subjects' || collection === 'folio_subject' || collection === 'folio_note') return;
      Store.all(collection).slice().forEach(function (rec) {
        if (rec && rec.subjectId === sourceId) {
          Store.patch(collection, rec.id, { subjectId: targetId });
          changed.refs++;
        }
      });
    });
    var folioFrom = 'ps_' + sourceId, folioTo = 'ps_' + targetId;
    Store.all('folio_note').slice().forEach(function (note) {
      if (note && (note.subjectId === folioFrom || note.subjectId === sourceId)) {
        Store.patch('folio_note', note.id, { subjectId: folioTo });
        changed.folioNotes++;
      }
    });
    return changed;
  };

  /* Merge only records that share the same normalized name and course code.
     This protects separate sections: assign different course codes to keep
     same-named courses distinct. */
  Store.mergeSubjects = function (sourceId, targetId) {
    if (!sourceId || !targetId || sourceId === targetId) return { ok: false, reason: 'invalid' };
    var source = Store.get('subjects', sourceId), target = Store.get('subjects', targetId);
    if (!source || !target) return { ok: false, reason: 'missing' };
    if (!sameSubjectIdentity(source, target)) return { ok: false, reason: 'identity-mismatch' };

    var sourceInfo = { teacher: source.teacher || '', room: source.room || '' };
    var sourceLessonIds = Store.all('timetable').filter(function (lesson) {
      return lesson && lesson.subjectId === sourceId;
    }).map(function (lesson) { return lesson.id; });
    var fields = {};
    ['name', 'nameZh', 'code', 'teacher', 'room', 'color', 'credits', 'art', 'artFocus'].forEach(function (key) {
      var sv = source[key], tv = target[key];
      var sourceHas = sv !== undefined && sv !== null && sv !== '';
      var targetHas = tv !== undefined && tv !== null && tv !== '';
      if (sourceHas && (!targetHas || (source._rev || 0) > (target._rev || 0))) fields[key] = global.U.deepClone(sv);
    });
    /* Keep the selected target id, but let the newer subject record supply
       fields it actually changed. For fields present on only one side, retain
       them rather than silently dropping useful metadata. */
    if (Object.keys(fields).length) Store.patch('subjects', targetId, fields);

    var changed = Store.moveSubjectReferences(sourceId, targetId);
    var mergedSubject = Store.get('subjects', targetId);
    sourceLessonIds.forEach(function (lessonId) {
      var lesson = Store.get('timetable', lessonId);
      if (!lesson || !mergedSubject) return;
      var lessonPatch = {};
      ['teacher', 'room'].forEach(function (key) {
        var current = String(lesson[key] || '').trim();
        var previous = String(sourceInfo[key] || '').trim();
        var next = String(mergedSubject[key] || '').trim();
        if (current !== next && (current === '' || current === previous)) lessonPatch[key] = next;
      });
      if (Object.keys(lessonPatch).length) Store.patch('timetable', lessonId, lessonPatch);
    });
    var folioFrom = 'ps_' + sourceId, folioTo = 'ps_' + targetId;
    var fs = Store.get('folio_subject', folioFrom), ft = Store.get('folio_subject', folioTo);
    if (fs && ft) {
      var targetMirrorPatch = { plannerId: targetId, owner: 'planner' };
      if (!ft.name && fs.name) targetMirrorPatch.name = fs.name;
      Store.patch('folio_subject', folioTo, targetMirrorPatch);
      Store.remove('folio_subject', folioFrom);
    } else if (fs) {
      var moved = global.U.deepClone(fs);
      moved.id = folioTo;
      moved.plannerId = targetId;
      moved.owner = 'planner';
      Store.add('folio_subject', moved);
      Store.remove('folio_subject', folioFrom);
    }
    Store.remove('subjects', sourceId);
    var redirectTombstone = findTombstone('subjects', sourceId);
    if (redirectTombstone) {
      redirectTombstone.mergedInto = targetId;
      redirectTombstone._dirty = true;
      scheduleSave();
    }
    emit({ type: 'folio-subject-ownership', subjectId: targetId });
    return { ok: true, target: Store.get('subjects', targetId), refs: changed.refs, folioNotes: changed.folioNotes };
  };

  /* Report possible duplicate candidates, but do not merge automatically.
     Names and even course codes can be shared by separate sections. Only a
     user-confirmed merge is allowed to move subject references or tombstone an id. */
  Store.reconcileSubject = function (id) {
    var subject = Store.get('subjects', id);
    if (!subject || subject.archived) return [];
    return Store.findSubjectDuplicates(subject, id, false);
  };

  Store.deleteSubject = function (id) {
    var subject = Store.get('subjects', id);
    if (!subject) return null;
    var detached = 0;
    COLLECTIONS.forEach(function (collection) {
      if (collection === 'subjects' || collection === 'folio_subject' || collection === 'folio_note') return;
      Store.all(collection).slice().forEach(function (rec) {
        if (rec && rec.subjectId === id) {
          Store.patch(collection, rec.id, { subjectId: '' });
          detached++;
        }
      });
    });
    /* The Notes copy becomes an independent Notes-owned heading. Preserve its
       id, visibility and note assignments so deleting a Planner course cannot
       erase or hide the separate Notes workspace. If Folio has notes but its
       mirror has not been materialized yet, create the heading before unlinking. */
    var folioId = 'ps_' + id;
    var mirror = Store.get('folio_subject', folioId);
    Store.all('folio_note').slice().forEach(function (note) {
      if (note && !note._del && note.subjectId === id) {
        Store.patch('folio_note', note.id, { subjectId: folioId });
      }
    });
    var hasFolioNotes = Store.all('folio_note').some(function (note) {
      return note && note.subjectId === folioId && !note._del;
    });
    if (mirror) {
      Store.patch('folio_subject', mirror.id, { plannerId: '', owner: 'notes' });
    } else if (hasFolioNotes) {
      Store.add('folio_subject', {
        id: folioId, name: subject.name || subject.nameZh || 'Subject',
        color: subject.color || '#2447f0', plannerId: '', owner: 'notes',
        notesHidden: false, created: Date.now(), updated: Date.now()
      });
    }
    Store.remove('subjects', id);
    emit({ type: 'folio-subject-ownership', subjectId: id });
    return { subject: subject, detached: detached };
  };

  Store.add = function (collection, obj) {
    if (!obj.id) obj.id = global.U.uid(collection.slice(0, 3));
    if (collection === 'subjects') {
      var byId = Store.get('subjects', obj.id);
      if (byId) return byId;
    }
    if (obj.subjectId) obj.subjectId = normalizeSubjectReference(collection, obj.subjectId);
    clearTombstone(collection, obj.id);      // re-creating something that was deleted
    stamp(obj);
    if (!Array.isArray(data[collection])) data[collection] = [];
    data[collection].push(obj);
    scheduleSave();
    emit({ type: 'change', collection: collection, id: obj.id, op: 'add', record: obj });
    return obj;
  };

  function clearTombstone(collection, id) {
    if (!Array.isArray(data._tombstones) || !data._tombstones.length) return;
    data._tombstones = data._tombstones.filter(function (t) {
      return !(t.collection === collection && t.id === id);
    });
  }

  Store.put = function (collection, obj) {
    var arr = Store.all(collection);
    for (var i = 0; i < arr.length; i++) {
      if (arr[i].id === obj.id) {
        // keep local sync metadata unless the caller supplied newer values
        var merged = obj;
        if (merged._rev === undefined) merged._rev = arr[i]._rev;
        if (merged._del === undefined) merged._del = arr[i]._del;
        stamp(merged);
        arr[i] = merged;
        scheduleSave();
        emit({ type: 'change', collection: collection, id: merged.id, op: 'put', record: merged });
        return merged;
      }
    }
    return Store.add(collection, obj);
  };

  /* Patch without replacing the whole object (keeps concurrent field edits safe). */
  Store.patch = function (collection, id, patch) {
    var rec = Store.get(collection, id);
    if (!rec) return null;
    if (Object.prototype.hasOwnProperty.call(patch, 'subjectId') && patch.subjectId) {
      patch = Object.assign({}, patch, { subjectId: normalizeSubjectReference(collection, patch.subjectId) });
    }
    Object.keys(patch).forEach(function (k) { rec[k] = patch[k]; });
    stamp(rec);
    scheduleSave();
    emit({ type: 'change', collection: collection, id: id, op: 'patch', record: rec });
    return rec;
  };

  Store.remove = function (collection, id) {
    var arr = Store.all(collection);
    for (var i = 0; i < arr.length; i++) {
      if (arr[i].id === id) {
        var rec = arr[i];
        rec._del = true;
        stamp(rec, { deleted: true });
        arr.splice(i, 1);
        /* Keep the tombstone so the delete can be uploaded. Without this the
           other device would keep the record forever. */
        recordTombstone(collection, id, rec._rev);
        scheduleSave();
        emit({ type: 'change', collection: collection, id: id, op: 'remove', record: rec });
        return rec;
      }
    }
    return null;
  };

  /* Tombstones are stored once per record and pruned when they get old. */
  var TOMBSTONE_LIMIT = 1500;
  function recordTombstone(collection, id, rev) {
    if (!Array.isArray(data._tombstones)) data._tombstones = [];
    var existing = null;
    for (var i = 0; i < data._tombstones.length; i++) {
      if (data._tombstones[i].collection === collection && data._tombstones[i].id === id) { existing = data._tombstones[i]; break; }
    }
    if (existing) {
      if ((rev || 0) >= (existing._rev || 0)) {
        existing._rev = rev || nextRev();
        existing._upd = new Date().toISOString();
        existing._dev = meta.deviceId;
        existing._dirty = true;
      }
      return existing;
    }
    var t = {
      collection: collection,
      id: id,
      _rev: rev || nextRev(),
      _upd: new Date().toISOString(),
      _dev: meta.deviceId,
      _del: true,
      _dirty: true
    };
    data._tombstones.push(t);
    if (data._tombstones.length > TOMBSTONE_LIMIT) pruneTombstones();
    return t;
  }
  /* Drop the oldest tombstones that have already reached the relay. One that
     is still waiting to upload is the only record of that delete, so it is
     kept past the limit. A device that never syncs keeps every tombstone
     dirty, so a hard cap of twice the limit still bounds the list. */
  function pruneTombstones() {
    var list = data._tombstones;
    var excess = list.length - TOMBSTONE_LIMIT;
    if (excess <= 0) return;
    list = list.filter(function (x) {
      if (excess > 0 && !x._dirty) { excess--; return false; }
      return true;
    });
    if (list.length > TOMBSTONE_LIMIT * 2) list = list.slice(-TOMBSTONE_LIMIT * 2);
    data._tombstones = list;
  }
  Store.recordTombstone = recordTombstone;

  /* Tombstones still need to reach other devices. */
  Store.tombstones = function () {
    return Array.isArray(data._tombstones) ? data._tombstones.slice() : [];
  };

  function findTombstone(collection, id) {
    if (!Array.isArray(data._tombstones)) return null;
    for (var i = 0; i < data._tombstones.length; i++) {
      var t = data._tombstones[i];
      if (t.collection === collection && t.id === id) return t;
    }
    return null;
  }

  Store.resolveSubjectId = function (id) {
    var current = String(id || ''), seen = {};
    for (var hops = 0; hops < 24; hops++) {
      if (!current || seen[current]) break;
      seen[current] = true;
      var redirect = findTombstone('subjects', current);
      if (!redirect || !redirect.mergedInto) break;
      current = String(redirect.mergedInto);
    }
    return current;
  };

  function normalizeSubjectReference(collection, id) {
    if (!id || collection === 'subjects' || collection === 'folio_subject') return id;
    if (collection === 'folio_note' && String(id).indexOf('ps_') === 0) {
      return 'ps_' + Store.resolveSubjectId(String(id).slice(3));
    }
    return Store.resolveSubjectId(id);
  }

  /* ------------------------------------------------------------------ */
  /* Settings                                                             */
  Store.setSettings = function (patch) {
    Object.keys(patch).forEach(function (k) { data.settings[k] = patch[k]; });
    stamp(data.settings);
    /* Settings must survive an immediate reload, app close or update. */
    saveNow();
    emit({ type: 'settings', settings: data.settings });
    return data.settings;
  };

  /* ------------------------------------------------------------------ */
  /* Change tracking for sync                                             */
  Store.records = function () {
    var out = [];
    eachRecord(function (r, c) {
      out.push({ collection: c, id: r.id || 'global', record: r });
    });
    /* Tombstones are part of the change set — they are how a delete travels. */
    (Array.isArray(data._tombstones) ? data._tombstones : []).forEach(function (t) {
      out.push({ collection: t.collection, id: t.id, record: t, tombstone: true });
    });
    return out;
  };

  Store.dirty = function () {
    return Store.records().filter(function (e) { return e.record._dirty; });
  };

  Store.markClean = function (collection, id, rev) {
    var rec = collection === 'settings' ? data.settings : Store.get(collection, id);
    if (!rec) rec = findTombstone(collection, id);
    if (!rec) return;
    /* A row that never had a revision travels as rev 0. */
    if (rev === undefined || (rec._rev || 0) === (rev || 0)) rec._dirty = false;
    scheduleSave();
  };

  /* Force a record back into the upload queue. The revision is bumped too,
     otherwise a relay holding a newer revision would reject the re-push. */
  Store.markDirty = function (collection, id, opts) {
    var rec = collection === 'settings' ? data.settings : Store.get(collection, id);
    if (!rec) rec = findTombstone(collection, id);
    if (!rec) return null;
    if (opts && opts.preserveRevision) rec._dirty = true;
    else stamp(rec);
    scheduleSave();
    return rec;
  };

  Store.markDirtySettings = function () { return Store.markDirty('settings', 'global'); };

  /* Fields that reach markup or CSS are checked where data enters the
     device (sync pull and backup import), not only where they are shown. */
  var DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
  function safeArtSrc(src) {
    if (typeof src !== 'string' || !src) return true;
    if (/["'\\\s()<>]/.test(src)) return false;
    return /^data:image\//i.test(src) || /^blob:/i.test(src);
  }
  function sanitizeRecord(collection, rec) {
    if (!rec || typeof rec !== 'object') return rec;
    if (rec.dueDate !== undefined && rec.dueDate !== null && rec.dueDate !== '') {
      var due = String(rec.dueDate);
      if (!DATE_RE.test(due)) rec.dueDate = DATE_RE.test(due.slice(0, 10)) ? due.slice(0, 10) : '';
    }
    if (collection === 'todos') normalizeTodo(rec);
    /* Record shapes the views rely on. load() fixes these through
       normalize(), but a sync pull or a merged file arrives without it, and
       `tags: "math"` then broke Store.allTags until the next reload. */
    if (collection === 'homework') {
      ['tags', 'labels'].forEach(function (k) {
        if (Array.isArray(rec[k])) return;
        rec[k] = typeof rec[k] === 'string' && rec[k].trim() ? [rec[k].trim()] : [];
      });
      if (!Array.isArray(rec.subtasks)) rec.subtasks = [];
      if (rec.estMinutes !== undefined && rec.estMinutes !== null && rec.estMinutes !== '') {
        var est = Number(rec.estMinutes);
        rec.estMinutes = isFinite(est) && est > 0 ? est : null;
      }
    }
    if (collection === 'studySessions' && rec.minutes !== undefined) {
      var mins = Number(rec.minutes);
      rec.minutes = isFinite(mins) && mins > 0 ? mins : 0;
    }
    if (collection === 'timetable') {
      var wk = String(rec.week || 'all').trim().toUpperCase();
      if (wk === 'ODD' || wk === '\u5355' || wk === '\u5355\u5468') wk = 'A';
      else if (wk === 'EVEN' || wk === '\u53cc' || wk === '\u53cc\u5468') wk = 'B';
      else if (wk !== 'A' && wk !== 'B') wk = 'all';
      rec.week = wk;
    }
    if (collection === 'subjects' && rec.art && typeof rec.art === 'object' && !safeArtSrc(rec.art.src)) {
      var subArt = Object.assign({}, rec.art);
      delete subArt.src;
      rec.art = subArt;
    }
    if (collection === 'settings' && rec.art && typeof rec.art === 'object') {
      Object.keys(rec.art).forEach(function (slot) {
        var v = rec.art[slot];
        if (v && typeof v === 'object' && !safeArtSrc(v.src)) {
          var copy = Object.assign({}, v);
          delete copy.src;
          rec.art[slot] = copy;
        }
      });
    }
    return rec;
  }
  Store.sanitizeRecord = sanitizeRecord;

  Store.applyRemote = function (collection, id, record) {
    if (!record || typeof record !== 'object' || Array.isArray(record)) return false;
    if (!record._del) sanitizeRecord(collection, record);
    if (record.subjectId) record.subjectId = normalizeSubjectReference(collection, record.subjectId);
    var existing = collection === 'settings' ? data.settings : Store.get(collection, id);

    if (record._del) {
      /* A delete from another device. Remember it locally (so a stale push
         cannot resurrect the record) and drop it from the collection. */
      var known = findTombstone(collection, id);
      var knownRev = known ? (known._rev || 0) : 0;
      if (existing && (existing._rev || 0) >= (record._rev || 0)) return false;
      if (!existing && knownRev && knownRev >= (record._rev || 0)) return false;
      var arr0 = Store.all(collection);
      for (var d = 0; d < arr0.length; d++) {
        if (arr0[d].id === id) { arr0.splice(d, 1); break; }
      }
      var t = recordTombstone(collection, id, record._rev);
      if (t) {
        t._dirty = false; t._upd = record._upd || t._upd; t._dev = record._dev || t._dev;
        if (record.mergedInto) t.mergedInto = String(record.mergedInto);
      }
      if (record._rev && record._rev > revCounter) revCounter = record._rev;
      persistMeta();
      if (collection === 'subjects' && record.mergedInto) {
        var redirectTarget = Store.resolveSubjectId(id);
        if (redirectTarget && redirectTarget !== String(id)) Store.moveSubjectReferences(id, redirectTarget);
      }
      return true;
    }

    if (existing && (existing._rev || 0) >= (record._rev || 0)) return false;
    /* A record arriving for an id we have already deleted is only a genuine
       undelete when it is strictly newer than the delete. Without this check a
       stale replay (an old copy still queued on the other device, or a late
       pull) would silently resurrect the record on this device while the other
       one keeps it deleted — the two devices would never converge again. */
    var tomb = findTombstone(collection, id);
    if (tomb && (tomb._rev || 0) >= (record._rev || 0)) return false;
    if (collection === 'settings') {
      /* Layout belongs to this device; a phone must never hide a laptop rail. */
      var localUiMode = data.settings && data.settings.uiMode;
      data.settings = normalizeSettings(Object.assign(defaultSettings(), record));
      if (localUiMode !== undefined) data.settings.uiMode = localUiMode;
    } else {
      var arr = Store.all(collection);
      var idx = -1;
      for (var i = 0; i < arr.length; i++) if (arr[i].id === id) { idx = i; break; }
      if (idx >= 0) arr[idx] = record;
      else arr.push(record);
    }
    /* If this record was deleted here and now comes back with a newer
       revision, that is a genuine undelete — drop our stale tombstone. */
    var stale = findTombstone(collection, id);
    if (stale) {
      data._tombstones = data._tombstones.filter(function (x) { return x !== stale; });
    }
    if (record._rev && record._rev > revCounter) revCounter = record._rev;
    persistMeta();
    return true;
  };

  Store.setCursor = function (v) { meta.cursor = v; persistMeta(); };
  Store.cursor = function () { return meta.cursor || 0; };
  Store.setMeta = function (patch) {
    Object.keys(patch).forEach(function (k) { meta[k] = patch[k]; });
    persistMeta();
  };

  Store.flush = function () {
    saveNow();
    /* Throttled internally, so rapid editing does not triple every write. */
    writeSafetyCheckpoint('autosave', false);
  };

  Store.on = function (fn) { listeners.push(fn); };
  Store.emit = emit;

  /* ------------------------------------------------------------------ */
  /* Snapshots + two standalone last-known-good safety copies            */
  Store.safetyBackups = readSafetyBackups;
  Store.checkpoint = writeSafetyCheckpoint;
  Store.snapshot = function (reason) {
    /* While the unreadable file is being rescued, an empty snapshot must not
       push a restore point that still holds the student's records out. */
    if (loadState.status === 'rescued' && !dataHasUserRecords(data)) return null;
    try {
      var raw = localStorage.getItem(LS_SNAP);
      var snaps = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(snaps)) snaps = [];
      var today = global.U.today();
      /* Only the routine daily snapshot is deduplicated. A pre-upgrade or
         pre-import snapshot is a specific moment that must be kept even if
         another snapshot was taken the same day. */
      if ((reason || 'auto') === 'auto' && snaps.length && snaps[0].day === today) {
        return writeSafetyCheckpoint('auto', false);
      }
      /* A second copy of exactly the same data adds no restore point; it only
         pushes an older, different one out (each update takes two or three).
         Upload flags are ignored for the comparison. */
      if (snaps.length && snaps[0] && snaps[0].data && contentKey(snaps[0].data) === contentKey(data)) {
        writeSafetyCheckpoint(reason || 'snapshot', true);
        return snaps[0];
      }
      var fresh = { day: today, at: new Date().toISOString(), reason: reason || 'auto', data: global.U.deepClone(data) };
      snaps.unshift(fresh);
      snaps = snaps.slice(0, 12);
      /* When the origin is full, rotate out the oldest restore points rather
         than failing to take the new one. */
      for (;;) {
        try { localStorage.setItem(LS_SNAP, JSON.stringify(snaps)); break; } catch (qe) {
          if (snaps.length <= 1) throw qe;
          snaps.pop();
        }
      }
      meta.lastBackup = fresh.at;
      persistMeta();
      writeSafetyCheckpoint(reason || 'snapshot', true);
      return fresh;
    } catch (e) { return null; }
  };

  function contentKey(d) {
    try {
      return JSON.stringify(d, function (k, v) { return k === '_dirty' ? undefined : v; });
    } catch (e) { return String(Math.random()); }
  }

  Store.snapshots = function () {
    try {
      var raw = localStorage.getItem(LS_SNAP);
      var parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) { return []; }
  };

  Store.restoreSnapshot = function (at) {
    var snaps = Store.snapshots();
    for (var i = 0; i < snaps.length; i++) {
      if (snaps[i].at === at) {
        /* Restoring is reversible too: preserve the outgoing live dataset in
           the other standalone slot before replacing it. */
        writeSafetyCheckpoint('pre-restore', true);
        data = global.U.deepClone(snaps[i].data);
        markReplaced();
        normalize();
        // Everything from a restore must be re-uploaded.
        eachRecord(function (r) { r._dirty = true; r._rev = nextRev(); r._upd = new Date().toISOString(); r._dev = meta.deviceId; });
        saveNow();
        emit({ type: 'reload', reason: 'restore' });
        return true;
      }
    }
    return false;
  };

  Store.clearSnapshots = function () {
    try { localStorage.removeItem(LS_SNAP); } catch (e) {}
  };

  /* ------------------------------------------------------------------ */
  /* Export / import                                                      */
  Store.exportEnvelope = function () {
    return {
      app: APP_ID,
      schema: SCHEMA,
      kind: 'vanir-backup',
      exportedAt: new Date().toISOString(),
      device: meta.deviceName,
      deviceId: meta.deviceId,
      counts: countRecords(),
      data: global.U.deepClone(data),
      instantNotes: readInstantNotes(),
      usageLog: readUsageLog()
    };
  };

  function countRecords() {
    var n = 0;
    eachRecord(function () { n++; });
    n += (Array.isArray(data._tombstones) ? data._tombstones.length : 0);
    n += readInstantNotes().length;
    return n;
  }
  Store.countRecords = countRecords;

  Store.exportText = function () {
    return JSON.stringify(Store.exportEnvelope(), null, 2);
  };

  Store.validate = function (obj) {
    if (!obj || typeof obj !== 'object') return false;
    var okApp = ACCEPTED_APPS.indexOf(obj.app) !== -1;
    var okKind = ACCEPTED_BACKUP_KINDS.indexOf(obj.kind) !== -1;
    var okSchema = obj.schema === 1 || obj.schema === SCHEMA;
    if (!okApp && !okKind && !(okSchema && Array.isArray(obj.data && obj.data.subjects))) return false;
    if (obj.schema !== undefined && !okSchema) return false;
    if (!obj.data || typeof obj.data !== 'object') return false;
    return true;
  };

  /**
   * mode: 'replace' (exact restore) | 'merge' (newest revision wins)
   */
  Store.importEnvelope = function (env, mode) {
    mode = mode || 'replace';
    if (!Store.validate(env)) return { ok: false, error: 'invalid' };
    var incoming = env.data;
    /* Collections the file actually carries. A backup made before a
       collection existed says nothing about it, so Replace must not delete
       that collection from the other devices. */
    var inFile = {};
    COLLECTIONS.forEach(function (c) { if (Array.isArray(incoming[c])) inFile[c] = true; });
    COLLECTIONS.forEach(function (c) { if (!Array.isArray(incoming[c])) incoming[c] = []; });

    if (mode === 'replace') {
      var keepDevice = { deviceId: meta.deviceId, deviceName: meta.deviceName };
      /* Replacing the whole file is the most destructive thing this app can
         do, so the outgoing file is snapshotted before it is dropped. */
      try { Store.snapshot('pre-import'); } catch (e) {}
      /* Remember what this device held, so records missing from the file can
         be deleted for real. Without a tombstone the next sync pull brings
         every one of them straight back from the room. */
      var outgoing = [];
      COLLECTIONS.forEach(function (c) {
        (Array.isArray(data[c]) ? data[c] : []).forEach(function (r) {
          if (r && r.id !== undefined && r.id !== null && r.id !== '') outgoing.push({ c: c, id: r.id });
        });
      });
      var previous = data;
      try {
        data = incoming;
        normalize();
        eachRecord(function (r, c) { sanitizeRecord(c, r); });
      } catch (err) {
        /* Keep what the user had; never save a half-cleaned file. */
        data = previous;
        return { ok: false, error: 'invalid' };
      }
      eachRecord(function (r) {
        r._rev = nextRev();
        r._upd = new Date().toISOString();
        r._dev = keepDevice.deviceId;
        r._dirty = true;
      });
      (data._tombstones || []).forEach(function (t) {
        t._rev = nextRev();
        t._upd = new Date().toISOString();
        t._dev = keepDevice.deviceId;
        t._dirty = true;
      });
      outgoing.forEach(function (o) {
        if (!inFile[o.c] || Store.get(o.c, o.id)) return;
        recordTombstone(o.c, o.id, nextRev());
      });
      markReplaced();
      saveNow();
      if (Array.isArray(env.instantNotes)) writeInstantNotes(env.instantNotes);
      if (env.usageLog && typeof env.usageLog === 'object') {
        writeUsageLog(env.usageLog);
        if (typeof global.__LANDSCAPE_RELOAD_USAGE__ === 'function') global.__LANDSCAPE_RELOAD_USAGE__();
      }
      emit({ type: 'reload', reason: 'import' });
      return { ok: true, mode: mode, count: countRecords() };
    }

    // merge
    var added = 0, updated = 0;
    if (incoming.settings && typeof incoming.settings === 'object' && !Array.isArray(incoming.settings) &&
        (!data.settings._rev || (incoming.settings._rev || 0) > (data.settings._rev || 0))) {
      var srev = data.settings._rev;
      data.settings = incoming.settings;
      sanitizeRecord('settings', data.settings);
      if (!data.settings._rev || data.settings._rev <= srev) data.settings._rev = nextRev();
      data.settings._dirty = true;
      data.settings._dev = meta.deviceId;
      updated++;
    }
    normalize();
    COLLECTIONS.forEach(function (c) {
      incoming[c].forEach(function (rec) {
        if (!rec || typeof rec !== 'object' || Array.isArray(rec) || !rec.id) return;
        sanitizeRecord(c, rec);
        var cur = Store.get(c, rec.id);
        if (!cur) {
          /* Same rule as a sync pull: a record this device deleted stays
             deleted unless the file's copy is strictly newer than the delete. */
          var gone = findTombstone(c, rec.id);
          if (gone && (gone._rev || 0) >= (rec._rev || 0)) return;
          if (gone) clearTombstone(c, rec.id);
          data[c].push(rec);
          rec._dirty = true;
          if (!rec._rev) rec._rev = nextRev();
          if (rec._rev > revCounter) revCounter = rec._rev;
          added++;
        } else if ((rec._rev || 0) > (cur._rev || 0)) {
          Store.applyRemote(c, rec.id, rec);
          var nrec = Store.get(c, rec.id);
          if (nrec) { nrec._dirty = true; nrec._dev = meta.deviceId; }
          updated++;
        }
      });
    });
    /* Tombstones from the file win when they are newer than what we hold. */
    (incoming._tombstones || []).forEach(function (t) {
      if (!t || !t.collection || !t.id) return;
      var cur = findTombstone(t.collection, t.id);
      if (!cur || (t._rev || 0) > (cur._rev || 0)) {
        var local = Store.get(t.collection, t.id);
        if (local) {
          var arr = Store.all(t.collection);
          for (var i = 0; i < arr.length; i++) if (arr[i].id === t.id) { arr.splice(i, 1); break; }
        }
        if (cur) {
          cur._rev = t._rev || nextRev();
          cur._upd = t._upd || new Date().toISOString();
          cur._dev = meta.deviceId;
          cur._dirty = true;
        } else {
          var nt = recordTombstone(t.collection, t.id, t._rev);
          if (nt) { nt._upd = t._upd || nt._upd; }
        }
        updated++;
      }
    });

    /* Preserve independently created subjects on import. Possible duplicates
       are reviewed explicitly in the subject manager; importing must not merge. */
    if (Array.isArray(env.instantNotes) && env.instantNotes.length) {
      var curInst = readInstantNotes();
      var instMap = {};
      curInst.forEach(function (r) { if (r && r.id) instMap[r.id] = r; });
      env.instantNotes.forEach(function (r) {
        if (!r || typeof r !== 'object' || typeof r.id !== 'string') return;
        if (!instMap[r.id] || (r.updated || 0) > (instMap[r.id].updated || 0)) instMap[r.id] = r;
      });
      writeInstantNotes(Object.keys(instMap).map(function (k) { return instMap[k]; }));
    }
    if (env.usageLog && env.usageLog.days && typeof env.usageLog.days === 'object') {
      var curLog = readUsageLog() || { v: 1, days: {} };
      Object.keys(env.usageLog.days).forEach(function (dk) {
        var inc = env.usageLog.days[dk];
        if (!inc || typeof inc !== 'object') return;
        var prev = curLog.days[dk];
        if (!prev) {
          curLog.days[dk] = inc;
        } else {
          curLog.days[dk] = {
            firstSeenAt: prev.firstSeenAt && (!inc.firstSeenAt || prev.firstSeenAt < inc.firstSeenAt) ? prev.firstSeenAt : (inc.firstSeenAt || prev.firstSeenAt || ''),
            lastSeenAt: prev.lastSeenAt && (!inc.lastSeenAt || prev.lastSeenAt > inc.lastSeenAt) ? prev.lastSeenAt : (inc.lastSeenAt || prev.lastSeenAt || ''),
            daytimeSeen: Boolean(prev.daytimeSeen || inc.daytimeSeen),
            nightSeen: Boolean(prev.nightSeen || inc.nightSeen),
            isWeekend: Boolean(prev.isWeekend || inc.isWeekend),
            sessions: (Array.isArray(prev.sessions) ? prev.sessions : []).concat(Array.isArray(inc.sessions) ? inc.sessions : []).slice(-32)
          };
        }
      });
      writeUsageLog(curLog);
      if (typeof global.__LANDSCAPE_RELOAD_USAGE__ === 'function') global.__LANDSCAPE_RELOAD_USAGE__();
    }
    saveNow();
    emit({ type: 'reload', reason: 'merge' });
    return { ok: true, mode: mode, added: added, updated: updated, count: countRecords() };
  };

  Store.wipe = function () {
    data = emptyData();
    markReplaced();
    stamp(data.settings);
    try {
      if (global.localStorage) {
        global.localStorage.removeItem(LS_INSTANT_NOTES);
        global.localStorage.removeItem(LS_USAGE_LOG);
        global.localStorage.removeItem(LS_USAGE_OUTBOX);
        global.localStorage.removeItem(LS_CRASH_SEAL);
        global.localStorage.removeItem(LS_PRE_SQLITE_RESCUE);
        global.localStorage.removeItem('sp.v10.quest_bonus');
        global.localStorage.removeItem('sp.v10.valley_salt');
        global.localStorage.removeItem('sp.v10.quickcap_learned');
        global.localStorage.removeItem('landscape.login_count.v1');
      }
    } catch (_) {}
    if (typeof global.__LANDSCAPE_RESET_USAGE__ === 'function') global.__LANDSCAPE_RESET_USAGE__();
    if (typeof global.__LANDSCAPE_CLEAR_SEALS__ === 'function') global.__LANDSCAPE_CLEAR_SEALS__();
    if (typeof global.__LANDSCAPE_RESET_VALLEY__ === 'function') global.__LANDSCAPE_RESET_VALLEY__();
    var notesChunk = global.__NOEMA_CHUNKS__ && global.__NOEMA_CHUNKS__.notes;
    if (notesChunk && notesChunk.resetInstantNotes) notesChunk.resetInstantNotes();
    driverFlushGen++;
    driverFlushQueued = false;
    quietSave();
    if (!suppressDriverWrite) {
      Promise.resolve(getStorageDriver().wipe()).catch(function () {});
    }
    emit({ type: 'reload', reason: 'wipe' });
  };

  /* ------------------------------------------------------------------ */
  /* Derived helpers                                                      */
  Store.subjectById = function (id) {
    return id ? Store.get('subjects', id) : null;
  };

  Store.hasRotationWeeks = function () {
    return Store.all('timetable').some(function (e) {
      var w = String(e.week || 'all').toUpperCase();
      return w === 'A' || w === 'B';
    });
  };

  /* The single source of truth for the automatic A/B week. Moving the anchor
     changes the displayed current week, after which every Monday alternates. */
  Store.weekFor = function (dayKey) {
    if (!data.settings.rotation && !Store.hasRotationWeeks()) return 'all';
    var base = data.settings.rotationBase || '2026-08-31';
    var weeks = Math.floor(global.U.diffDays(base, global.U.weekStartKey(dayKey, true)) / 7);
    return ((weeks % 2) + 2) % 2 === 0 ? 'A' : 'B';
  };

  Store.setRotationWeek = function (week, dayKey) {
    week = String(week || '').toUpperCase();
    if (week !== 'A' && week !== 'B') return Store.weekFor(dayKey || global.U.today());
    var start = global.U.weekStartKey(dayKey || global.U.today(), true);
    Store.setSettings({
      rotation: true,
      rotationBase: week === 'A' ? start : global.U.addDays(start, -7)
    });
    return Store.weekFor(dayKey || global.U.today());
  };

  /* Recover only from the newest local snapshot that still contains A/B rows.
     Never overwrite a current slot, never clear a tombstone, and run only once
     per synced dataset. An every-week row may coexist with A/B rows: it is used
     only for the other week when just one alternating lesson is present. */
  Store.recoverRotationData = function () {
    /* The "already ran" mark is device-local (meta), not a synced setting.
       Writing it into settings re-stamped the whole settings record on every
       fresh install, so a newly paired device pushed factory settings over
       every other device's language, weights and rotation anchor. The old
       settings flag is still honoured so upgraded devices do not run twice. */
    if (meta.rotationRecoveryV1 || data.settings._rotationRecoveryV1) return { changed: false, restored: 0 };
    var sources = [];
    try { sources = Store.snapshots().concat(Store.safetyBackups()); } catch (e) {}
    sources.sort(function (a, b) { return String(b.at || '').localeCompare(String(a.at || '')); });
    var candidate = null;
    for (var i = 0; i < sources.length; i++) {
      var rows = sources[i] && sources[i].data && sources[i].data.timetable;
      if (Array.isArray(rows) && rows.some(function (r) {
        var w = String(r && r.week || '').toUpperCase();
        return !r._del && (w === 'A' || w === 'B');
      })) { candidate = sources[i]; break; }
    }
    var restored = 0;
    if (candidate) {
      candidate.data.timetable.forEach(function (old) {
        if (!old || !old.id || old._del) return;
        var week = String(old.week || '').toUpperCase();
        if (week !== 'A' && week !== 'B') return;
        if (findTombstone('timetable', old.id) || Store.get('timetable', old.id)) return;
        var conflict = Store.all('timetable').some(function (cur) {
          return cur.day === old.day && cur.periodId === old.periodId && String(cur.week || 'all').toUpperCase() === week;
        });
        if (conflict) return;
        var rec = global.U.deepClone(old);
        rec.week = week;
        delete rec._del;
        Store.add('timetable', rec);
        restored++;
      });
    }
    var patch = {};
    if (Store.hasRotationWeeks() && data.settings.rotation !== true) patch.rotation = true;
    if (candidate && candidate.data.settings && candidate.data.settings.rotationBase &&
        (!data.settings.rotationBase || data.settings.rotationBase === '2026-08-31') &&
        candidate.data.settings.rotationBase !== data.settings.rotationBase) {
      patch.rotationBase = candidate.data.settings.rotationBase;
    }
    /* Only a real settings change gets a new revision. */
    if (Object.keys(patch).length) Store.setSettings(patch);
    meta.rotationRecoveryV1 = true;
    persistMeta();
    return { changed: restored > 0 || Object.keys(patch).length > 0, restored: restored };
  };

  /* Only true duplicates are removed: identical day, period AND week. An
     every-week lesson and its A/B alternatives are different records and must
     all survive. */
  Store.repairTimetable = function () {
    /* Newest first. `_upd`/`at` are ISO strings, so subtracting them gave NaN
       and kept array order. `_rev` is the revision every device agrees on, and
       the id breaks ties, so two devices repairing the same pair before they
       sync keep the SAME row instead of deleting each other's. */
    function when(r) {
      var rev = Number(r && r._rev) || 0;
      if (rev) return rev;
      var t = Date.parse((r && (r._upd || r.at)) || '');
      return isNaN(t) ? 0 : t * 1000;
    }
    var rows = Store.all('timetable').slice().sort(function (a, b) {
      var d = when(b) - when(a);
      if (d) return d;
      var ia = String(a && a.id || ''), ib = String(b && b.id || '');
      return ia < ib ? -1 : (ia > ib ? 1 : 0);
    });
    var seen = {}, removed = 0;
    rows.forEach(function (r) {
      var key = String(r.day) + '|' + String(r.periodId) + '|' + String(r.week || 'all').toUpperCase();
      if (seen[key]) { Store.remove('timetable', r.id); removed++; return; }
      seen[key] = true;
    });
    return removed;
  };

  Store.subjectName = function (id) {
    var s = Store.subjectById(id);
    if (!s) return '';
    var lang = data.settings.lang;
    return (lang === 'zh' && s.nameZh) ? s.nameZh : s.name;
  };

  Store.subjectColor = function (id) {
    var s = Store.subjectById(id);
    return s && s.color ? s.color : '#8a94a6';
  };

  Store.activeSubjects = function () {
    return Store.all('subjects').filter(function (s) { return !s.archived; });
  };

  Store.homeworkFor = function (dayKey) {
    return Store.all('homework').filter(function (h) {
      return h.dueDate === dayKey && h.status !== 'done';
    });
  };

  Store.eventsFor = function (dayKey) {
    var out = [];
    Store.all('events').forEach(function (ev) {
      if (ev.repeat && ev.repeat !== 'none' && ev.date && ev.date <= dayKey) {
        var step = ev.repeat === 'daily' ? 1 : (ev.repeat === 'weekly' ? 7 : 0);
        if (ev.repeat === 'monthly') {
          var a = global.U.fromKey(ev.date), b = global.U.fromKey(dayKey);
          if (a.getDate() === b.getDate()) out.push(ev);
        } else if (step && global.U.diffDays(ev.date, dayKey) % step === 0) {
          out.push(ev);
        }
      } else if (ev.date === dayKey) {
        out.push(ev);
      } else if (ev.endDate && ev.date <= dayKey && dayKey <= ev.endDate) {
        out.push(ev);
      }
    });
    return out;
  };

  /* Lessons for a calendar day, honouring A/B rotation. */
  Store.lessonsFor = function (dayKey) {
    var dow = global.U.mondayIndex(dayKey);           // 0 = Monday
    if (dow > 4 && !data.settings.showWeekends) return [];
    /* Calendar, timetable and homework all use the same automatic anchor. */
    var weekType = Store.weekFor(dayKey);
    var periodIndex = {};
    data.periods.forEach(function (p) { periodIndex[p.id] = p; });
    return Store.all('timetable')
      .filter(function (e) { return e.day === dow; })
      /* Keep only this week. Case-insensitive, because an imported timetable
         can carry 'a' where the app writes 'A'. */
      .filter(function (e) {
        var w = String(e.week || 'all').toUpperCase();
        if (w === 'ALL') return true;
        if (weekType === 'all') return false;
        return w === String(weekType).toUpperCase();
      })
      /* A specific row wins only in its own week. If just week A is specific,
         the shared row still covers week B instead of disappearing there. */
      .filter(function (e) {
        if (String(e.week || 'all').toUpperCase() !== 'ALL') return true;
        if (weekType === 'all') return true;
        return !Store.all('timetable').some(function (o) {
          return o.day === e.day && o.periodId === e.periodId &&
                 String(o.week || 'all').toUpperCase() === String(weekType).toUpperCase();
        });
      })
      .sort(function (a, b) {
        var pa = periodIndex[a.periodId], pb = periodIndex[b.periodId];
        return (pa ? pa.index : 99) - (pb ? pb.index : 99);
      })
      .map(function (e) {
        var p = periodIndex[e.periodId] || {};
        return {
          entry: e,
          period: p,
          subjectId: e.subjectId,
          subject: Store.subjectById(e.subjectId),
          start: p.start,
          end: p.end,
          room: e.room || (Store.subjectById(e.subjectId) || {}).room || '',
          teacher: e.teacher || (Store.subjectById(e.subjectId) || {}).teacher || ''
        };
      });
  };

  Store.subjectsToday = function (dayKey) {
    var seen = {}, out = [];
    Store.lessonsFor(dayKey).forEach(function (l) {
      if (!l.subjectId || seen[l.subjectId]) return;
      seen[l.subjectId] = 1;
      out.push(l.subjectId);
    });
    return out;
  };

  /* V8.1.20 — a subject's teacher/room and its timetable lessons must stay
     identical. Push the new values into every lesson of the subject whose
     current value is EMPTY (it was showing the subject value through the
     fallback) or EQUALS the old subject value (a stale explicit copy).
     Lessons holding a genuinely different value are one-off overrides and
     are left alone. Applies across every week variant (all / A / B), so an
     alternating-week lesson can never drift from its every-week siblings.
     Returns the number of lesson rows updated. */
  Store.syncLessonsWithSubject = function (subjectId, prev, next) {
    if (!subjectId || !next) return 0;
    prev = prev || {};
    var count = 0;
    Store.all('timetable').forEach(function (e) {
      if (e.subjectId !== subjectId) return;
      var patch = {};
      ['teacher', 'room'].forEach(function (key) {
        var nv = String(next[key] || '').trim();
        var cur = String(e[key] || '').trim();
        var pv = String(prev[key] || '').trim();
        if (cur === nv) return;
        if (cur === '' || cur === pv) patch[key] = nv;
      });
      if (Object.keys(patch).length) {
        Store.patch('timetable', e.id, patch);
        count++;
      }
    });
    return count;
  };

  /* The "apply to all same lessons" half of the same contract: rewrite the
     subject card itself and every lesson that followed it. scope 'all'
     syncs everything (subject + lessons, all weeks); anything else is a
     no-op so callers can pass the user's choice straight through. */
  Store.applyLessonInfo = function (subjectId, next, scope) {
    if (scope !== 'all') return 0;
    var subj = Store.subjectById(subjectId);
    if (!subj) return 0;
    var prev = { teacher: subj.teacher || '', room: subj.room || '' };
    Store.patch('subjects', subj.id, {
      teacher: String(next.teacher || '').trim(),
      room: String(next.room || '').trim()
    });
    return Store.syncLessonsWithSubject(subjectId, prev, next);
  };

  Store.dedupeSubjectsNow = function () {
    /* No automatic merge any more (see dedupeSubjects). Kept for callers. */
    return dedupeSubjects(data);
  };

  Store.currentPeriod = function () {
    var now = global.U.nowTime();
    var lessons = Store.lessonsFor(global.U.today());
    for (var i = 0; i < lessons.length; i++) {
      if (lessons[i].start && lessons[i].end && lessons[i].start <= now && now < lessons[i].end) return lessons[i];
    }
    return null;
  };

  Store.nextPeriod = function () {
    var now = global.U.nowTime();
    var lessons = Store.lessonsFor(global.U.today());
    for (var i = 0; i < lessons.length; i++) {
      if (lessons[i].start && lessons[i].start > now) return lessons[i];
    }
    return null;
  };

  Store.allTags = function () {
    var tags = [];
    Store.all('homework').forEach(function (h) { (h.tags || []).forEach(function (t) { tags.push(t); }); });
    return global.U.uniq(tags).sort();
  };

  Store.allLabels = function () {
    var labels = [];
    Store.all('homework').forEach(function (h) { (h.labels || []).forEach(function (t) { labels.push(t); }); });
    return global.U.uniq(labels).sort();
  };

  Store.recentTags = function (n) {
    var counts = {};
    Store.all('homework').forEach(function (h) {
      (h.tags || []).forEach(function (t) { counts[t] = (counts[t] || 0) + 1; });
      (h.labels || []).forEach(function (t) { counts[t] = (counts[t] || 0) + 1; });
    });
    return Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a]; }).slice(0, n || 12);
  };

  /* ------------------------------------------------------------------ */
  /* Tools hub layout — reordering is a normal record, so it syncs        */
  /* ------------------------------------------------------------------ */
  Store.toolState = function (toolId) {
    return Store.get('toolLayout', toolId) || null;
  };

  Store.setToolOrder = function (orderedIds) {
    orderedIds.forEach(function (id, i) {
      var rec = Store.get('toolLayout', id);
      if (rec) {
        if (rec.order !== i) Store.patch('toolLayout', id, { order: i });
      } else {
        Store.add('toolLayout', { id: id, order: i, hidden: false, fav: false });
      }
    });
  };

  Store.setToolFlag = function (toolId, key, value) {
    var rec = Store.get('toolLayout', toolId);
    if (rec) Store.patch('toolLayout', toolId, (function () { var o = {}; o[key] = value; return o; })());
    else {
      var fresh = { id: toolId, order: 999, hidden: false, fav: false };
      fresh[key] = value;
      Store.add('toolLayout', fresh);
    }
  };

  /** Merge the static tool registry with the stored layout. */
  Store.orderedTools = function (registry) {
    var state = {};
    Store.all('toolLayout').forEach(function (r) { state[r.id] = r; });
    var list = registry.map(function (t) {
      var s = state[t.id];
      return {
        tool: t,
        order: s && s.order !== undefined ? s.order : 999,
        hidden: !!(s && s.hidden),
        fav: !!(s && s.fav)
      };
    });
    list.sort(function (a, b) {
      if (a.fav !== b.fav) return a.fav ? -1 : 1;
      if (a.order !== b.order) return a.order - b.order;
      return a.tool.id < b.tool.id ? -1 : 1;
    });
    return list;
  };

  Store.stats = function () {
    var hw = Store.all('homework');
    var done = hw.filter(function (h) { return h.status === 'done'; });
    var open = hw.filter(function (h) { return h.status !== 'done'; });
    var overdue = open.filter(function (h) { return h.dueDate && h.dueDate < global.U.today(); });
    var dueToday = open.filter(function (h) { return h.dueDate === global.U.today(); });
    var sessions = Store.all('studySessions');
    var minutesToday = sessions.filter(function (s) { return (s.date || '') === global.U.today(); })
      .reduce(function (a, s) { return a + (s.minutes || 0); }, 0);
    var minutesTotal = sessions.reduce(function (a, s) { return a + (s.minutes || 0); }, 0);
    /* Homework only: every reader labels these as homework. To-do counts
       come from Store.todoStats(). */
    return {
      open: open.length,
      done: done.length,
      overdue: overdue.length,
      dueToday: dueToday.length,
      minutesToday: minutesToday,
      minutesTotal: minutesTotal,
      sessionsToday: sessions.filter(function (s) { return (s.date || '') === global.U.today(); }).length
    };
  };

  Store.todosFor = function (dayKey) {
    return Store.all('todos').filter(function (t) {
      return t && !t.done && t.dueDate === dayKey;
    });
  };

  Store.todoStats = function () {
    var all = Store.all('todos');
    var today = global.U.today();
    var open = all.filter(function (t) { return !t.done; });
    var done = all.filter(function (t) { return !!t.done; });
    var dueToday = open.filter(function (t) { return t.dueDate === today; });
    var overdue = open.filter(function (t) { return t.dueDate && t.dueDate < today; });
    var high = open.filter(function (t) { return t.priority === 'high'; });
    return {
      total: all.length,
      open: open.length,
      done: done.length,
      dueToday: dueToday.length,
      overdue: overdue.length,
      high: high.length
    };
  };

  /* Canonical unified task adapter across homework and todos. */
  Store.unifiedTasks = function (filter) {
    filter = filter || {};
    var includeDone = !!filter.includeDone;
    var kindFilter = filter.kind || '';
    var subjFilter = filter.subjectId || '';
    var dueBefore = filter.dueBefore || '';
    var dueAfter = filter.dueAfter || '';
    var today = global.U.today();
    var defEst = Number(Store.settings().defaultEstimate) || 30;
    var priOrder = { ui: 0, i: 1, u: 2, normal: 3, low: 4 };

    function toHwPri(p) {
      var k = String(p || '').toLowerCase();
      if (k === 'ui' || k === 'high' || k === 'urgent') return 'ui';
      if (k === 'i' || k === 'u' || k === 'low') return k;
      return 'normal';
    }
    function toTodoPri(p) {
      var k = String(p || '').toLowerCase();
      if (k === 'ui' || k === 'i' || k === 'u' || k === 'high' || k === 'urgent') return 'high';
      if (k === 'low') return 'low';
      return 'normal';
    }
    function validDate(d) {
      return d && (!global.U.isValidDateKey || global.U.isValidDateKey(d)) ? d : '';
    }
    function rankOf(due, hwP, done) {
      if (done) return 5;
      if (due && due < today) return 0;
      if (due === today) return 1;
      if (hwP === 'ui') return 2;
      if (hwP === 'i' || hwP === 'u') return 3;
      return 4;
    }

    var out = [];
    if (!kindFilter || kindFilter === 'homework') {
      Store.all('homework').forEach(function (h) {
        if (!h || h._del) return;
        var done = h.status === 'done';
        if (!includeDone && done) return;
        if (subjFilter && h.subjectId !== subjFilter) return;
        var due = validDate(h.dueDate);
        if (dueBefore && (!due || due > dueBefore)) return;
        if (dueAfter && (!due || due < dueAfter)) return;
        var hwP = toHwPri(h.priority);
        var todoP = toTodoPri(h.priority);
        var est = Number(h.estMinutes);
        out.push({
          id: h.id,
          kind: 'homework',
          title: h.title || '',
          subjectId: h.subjectId || '',
          dueDate: due,
          estMinutes: isFinite(est) && est > 0 ? est : defEst,
          urgencyRank: rankOf(due, hwP, done),
          priority: h.priority || 'normal',
          hwPriority: hwP,
          todoPriority: todoP,
          done: done,
          raw: h
        });
      });
    }
    if (!kindFilter || kindFilter === 'todo') {
      Store.all('todos').forEach(function (td) {
        if (!td || td._del) return;
        var done = !!td.done;
        if (!includeDone && done) return;
        if (subjFilter && td.subjectId !== subjFilter) return;
        var due = validDate(td.dueDate);
        if (dueBefore && (!due || due > dueBefore)) return;
        if (dueAfter && (!due || due < dueAfter)) return;
        var hwP = toHwPri(td.priority);
        var todoP = toTodoPri(td.priority);
        var est = Number(td.estMinutes);
        out.push({
          id: td.id,
          kind: 'todo',
          title: td.title || '',
          subjectId: td.subjectId || '',
          dueDate: due,
          estMinutes: isFinite(est) && est > 0 ? est : 20,
          urgencyRank: rankOf(due, hwP, done),
          priority: td.priority || 'normal',
          hwPriority: hwP,
          todoPriority: todoP,
          done: done,
          raw: td
        });
      });
    }

    out.sort(function (a, b) {
      if (a.urgencyRank !== b.urgencyRank) return a.urgencyRank - b.urgencyRank;
      var pa = priOrder[a.hwPriority] !== undefined ? priOrder[a.hwPriority] : 3;
      var pb = priOrder[b.hwPriority] !== undefined ? priOrder[b.hwPriority] : 3;
      if (pa !== pb) return pa - pb;
      var da = a.dueDate || '9999-12-31';
      var db = b.dueDate || '9999-12-31';
      return da < db ? -1 : da > db ? 1 : 0;
    });
    return out;
  };

  global.Store = Store;

