/**
 * @fileoverview Canonical task priority normalizer and 1-line Quick-Add NLP parser.
 * Pure ES module (runnable directly in Node tests and bundled browser build).
 */
import { getStore, getU } from './env.js';
import { getChunk } from './chunks.js';
import { isZh } from './i18n.js';

export const HW_PRIORITIES = ['ui', 'i', 'u', 'normal', 'low'];
export const TODO_PRIORITIES = ['high', 'normal', 'low'];
export const CATEGORIES = ['homework', 'correction', 'test', 'project', 'exam'];

/**
 * Normalize any priority representation across homework and to-do schemas.
 * @param {string} priority
 * @param {'homework'|'todo'} targetKind
 * @returns {string}
 */
export function normalizePriority(priority, targetKind) {
  const key = String(priority || '').toLowerCase();
  if (targetKind === 'homework') {
    if (key === 'ui' || key === 'high' || key === 'urgent') return 'ui';
    if (key === 'i' || key === 'u' || key === 'low') return key;
    return 'normal';
  }
  if (key === 'ui' || key === 'i' || key === 'u' || key === 'high' || key === 'urgent') return 'high';
  if (key === 'low') return 'low';
  return 'normal';
}

const CAT_LABELS_EN = { homework: 'Homework', correction: 'Correction', test: 'Quiz / Test', project: 'Project', exam: 'Midterm / Final' };
const CAT_LABELS_ZH = { homework: '作业', correction: '订正', test: '测验', project: '项目', exam: '期中/期末' };

export function catLabel(cat, zh = isZh()) {
  const map = zh ? CAT_LABELS_ZH : CAT_LABELS_EN;
  return map[cat] || map.homework;
}

/**
 * Match a subject from freeform text if a single clear candidate matches.
 * @param {string} text
 * @param {any[]} subjects
 * @returns {string}
 */
export function guessSubjectId(text, subjects) {
  const t = ' ' + String(text || '').toLowerCase() + ' ';
  if (t.trim().length < 2) return '';
  const hits = (subjects || []).filter((sub) => [sub.name, sub.nameZh, sub.code].some((rawN) => {
    const n = String(rawN || '').toLowerCase().trim();
    if (!n) return false;
    if (/[\u4e00-\u9fff]/.test(n)) return t.includes(n);
    const esc = n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`[^a-z0-9]${esc}[^a-z0-9]`).test(t);
  }));
  return hits.length === 1 ? hits[0].id : '';
}

/**
 * Parse natural shorthand such as "Phy ws3 tmw 40m !! #exam" or "明天物理作业40分钟".
 * @param {string} rawText
 * @param {{ store?: any, u?: any, zh?: boolean }} [deps]
 */
export function parseQuickLine(rawText, deps = {}) {
  const store = deps.store || getStore();
  const u = deps.u || getU();
  const zh = deps.zh !== undefined ? deps.zh : isZh();
  const raw = String(rawText || '').trim();
  let rest = raw;
  const badges = [];
  let subjectId = '';
  let dueDate = '';
  let duePhrase = '';
  let timeStr = '';
  let timePhrase = '';
  let estMinutes = 0;
  let priority = '';
  let hwPriority = '';
  let category = '';
  let ambiguity = null;
  const baseDay = u.today();

  const strip = (re) => {
    let matched = null;
    rest = rest.replace(re, (...args) => {
      if (!matched) matched = args;
      return ' ';
    });
    return matched;
  };

  // 1. Category tags
  const catMap = {
    exam: 'exam', test: 'test', quiz: 'test', project: 'project', proj: 'project', essay: 'project',
    correction: 'correction', corrections: 'correction', correct: 'correction', corr: 'correction',
    hw: 'homework', homework: 'homework', reading: 'homework', read: 'homework', lab: 'homework', worksheet: 'homework',
    '考试': 'exam', '大考': 'exam', '测验': 'test', '小测': 'test', '项目': 'project', '论文': 'project',
    '订正': 'correction', '改错': 'correction', '纠错': 'correction',
    '作业': 'homework', '实验': 'homework', '阅读': 'homework'
  };
  const catMatch = strip(/(?:^|\s)#(exam|test|quiz|project|proj|essay|corrections?|correct|corr|hw|homework|reading|read|lab|worksheet|考试|大考|测验|小测|项目|论文|订正|改错|纠错|作业|实验|阅读)(?=\s|$)/i);
  if (catMatch) {
    category = catMap[catMatch[1].toLowerCase()] || 'homework';
    badges.push({ kind: 'category', value: category, label: catLabel(category, zh) });
  }
  if (!category && /\b(?:corrections?|correcting\s+works?|correct\s+works?)\b|订正|改错|纠错/i.test(raw)) {
    category = 'correction';
    badges.push({ kind: 'category', value: 'correction', label: catLabel('correction', zh) });
  }

  const nlp = getChunk('nlp') || globalThis.__LANDSCAPE_NLP__;
  if (nlp?.parseTemporal) {
    const temp = nlp.parseTemporal(rest, { baseDay, now: deps.now, zh, disambigChoice: deps.disambigChoice });
    rest = temp.rest;
    dueDate = temp.dueDate;
    duePhrase = temp.duePhrase;
    timeStr = temp.timeStr;
    timePhrase = temp.timePhrase;
    estMinutes = temp.estMinutes;
    priority = temp.priority;
    hwPriority = temp.hwPriority;
    ambiguity = temp.ambiguity || null;

    if (priority) {
      badges.push({
        kind: 'priority',
        value: hwPriority === 'i' ? 'important' : priority,
        label: hwPriority === 'i'
          ? (zh ? '重要' : 'Important')
          : priority === 'high'
            ? (zh ? '高优先级' : 'High priority')
            : (zh ? '低优先级' : 'Low priority')
      });
    }
    if (estMinutes > 0) {
      badges.push({
        kind: 'estMinutes',
        value: estMinutes,
        label: estMinutes >= 60 && estMinutes % 60 === 0
          ? `${estMinutes / 60}${zh ? ' 小时' : 'h'}`
          : `${estMinutes}${zh ? ' 分钟' : 'm'}`
      });
    }
    if (dueDate) {
      const dDiff = u.diffDays(baseDay, dueDate);
      const sameYear = dueDate.slice(0, 4) === baseDay.slice(0, 4);
      const shortFmt = !sameYear && u.formatDate
        ? u.formatDate(dueDate, zh ? 'zh' : 'en', { day: 'numeric', month: 'short', year: 'numeric' })
        : (u.formatDateShort ? u.formatDateShort(dueDate, zh ? 'zh' : 'en') : dueDate);
      const dueLabel = dDiff === 0 ? (zh ? '今天' : 'Today')
        : dDiff === 1 ? (zh ? '明天' : 'Tomorrow')
        : (zh && dDiff === 2) ? '后天'
        : shortFmt;
      badges.push({ kind: 'dueDate', value: dueDate, label: dueLabel });
    }
    if (timeStr) {
      badges.push({ kind: 'time', value: timeStr, label: timeStr });
    }
  } else {
    // Minimal safety fallback if dist/nlp.js has not registered yet
    const pm = strip(/(?:^|\s)(!!|!high|!urgent|!low|!)(?=\s|$)/i);
    if (pm) {
      const k = pm[1].toLowerCase();
      const rp = k === '!low' ? 'low' : (k === '!' ? 'i' : 'high');
      priority = normalizePriority(rp, 'todo');
      hwPriority = normalizePriority(rp, 'homework');
    }
    const dm = strip(/(?:^|\s)(\d+)\s*(h|hr|m|min|小时|分钟)(?=\s|$)/i);
    if (dm) estMinutes = Math.max(5, Math.min(480, Math.round(parseFloat(dm[1]) * (/^(?:h|小时)/i.test(dm[2]) ? 60 : 1))));
    const tm = strip(/(?:^|\s)(\d{4}-\d{2}-\d{2}|today|tmw|今天|明天)(?=\s|$)/i);
    if (tm) {
      const v = tm[1].toLowerCase();
      dueDate = /^\d{4}-/.test(v) ? v : u.addDays(baseDay, (v === 'tmw' || v === '明天') ? 1 : 0);
    }
  }

  // 5. Subject guess
  const subjects = store?.activeSubjects ? store.activeSubjects() : [];
  subjectId = nlp?.resolveSubject ? nlp.resolveSubject(raw, rest, store) : guessSubjectId(raw, subjects);
  if (subjectId && store?.subjectById) {
    const subObj = store.subjectById(subjectId);
    if (subObj) {
      const label = store.subjectName ? store.subjectName(subjectId) : (subObj.name || '');
      if (label) badges.unshift({ kind: 'subject', value: subjectId, label });
    }
  }

  const cleaned = rest.replace(/\s+/g, ' ').trim();
  return {
    raw,
    title: cleaned || raw,
    subjectId,
    dueDate,
    duePhrase,
    timeStr,
    timePhrase,
    estMinutes,
    category,
    priority,
    hwPriority,
    ambiguity,
    badges
  };
}

function clockToMin(hhmm) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(hhmm || '').trim());
  if (!m) return -1;
  return Number(m[1]) * 60 + Number(m[2]);
}

/**
 * Context-aware subject suggestion based on the running/recent timetable lesson.
 */
export function likelySubject(store, now = new Date()) {
  try {
    if (!store?.lessonsFor) return null;
    const u = globalThis.U;
    const dayKey = u?.today ? u.today() : now.toISOString().slice(0, 10);
    const lessons = store.lessonsFor(dayKey) || [];
    if (!lessons.length) return null;
    const nowMin = now.getHours() * 60 + now.getMinutes();

    for (const l of lessons) {
      if (!l.subjectId) continue;
      const st = clockToMin(l.start);
      const en = clockToMin(l.end);
      if (st >= 0 && en >= 0 && nowMin >= st && nowMin <= en) {
        return { subjectId: l.subjectId, reason: 'in_class', start: l.start, end: l.end };
      }
      if (en >= 0 && nowMin > en && nowMin - en <= 35) {
        return { subjectId: l.subjectId, reason: 'recent', start: l.start, end: l.end };
      }
    }
    const first = lessons.find((l) => l.subjectId);
    if (first) return { subjectId: first.subjectId, reason: 'today', start: first.start || '', end: first.end || '' };
  } catch (_) {}
  return null;
}

/**
 * Scan up to 21 days ahead for the next scheduled class of `subjectId`.
 */
export function suggestNextClassDueDate(store, subjectId, uOverride = null) {
  try {
    const u = uOverride || globalThis.U;
    if (!store?.lessonsFor || !subjectId || !u?.addDays || !u?.today) return '';
    const today = u.today();
    for (let i = 1; i <= 21; i++) {
      const day = u.addDays(today, i);
      const lessons = store.lessonsFor(day) || [];
      if (lessons.some((l) => l && l.subjectId === subjectId)) {
        return day;
      }
    }
  } catch (_) {}
  return '';
}
