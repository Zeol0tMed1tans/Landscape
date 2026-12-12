/**
 * @fileoverview Canonical task priority normalizer and 1-line Quick-Add NLP parser.
 * Pure ES module (runnable directly in Node tests and bundled browser build).
 */
import { getStore, getU } from './env.js';
import { isZh } from './i18n.js';

export const HW_PRIORITIES = ['ui', 'i', 'u', 'normal', 'low'];
export const TODO_PRIORITIES = ['high', 'normal', 'low'];
export const CATEGORIES = ['homework', 'test', 'project', 'exam'];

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

const CAT_LABELS_EN = { homework: 'Homework', test: 'Quiz / Test', project: 'Project', exam: 'Midterm / Final' };
const CAT_LABELS_ZH = { homework: '作业', test: '测验', project: '项目', exam: '期中/期末' };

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

const SUBJECT_ALIASES = {
  phy: ['phy', 'phys', 'physics', '物理'],
  chem: ['chem', 'chemistry', '化学'],
  bio: ['bio', 'biology', '生物'],
  math: ['math', 'maths', 'calc', 'calculus', 'alg', 'algebra', 'geom', 'geometry', '数学'],
  eng: ['eng', 'english', 'lit', 'ela', '英语', '英文'],
  hist: ['hist', 'history', 'apush', '历史'],
  geo: ['geo', 'geog', 'geography', '地理'],
  econ: ['econ', 'economics', '经济'],
  cs: ['cs', 'comp', 'compsci', 'coding', '信息', '计算机'],
  chi: ['chi', 'chinese', 'cn', '语文', '中文'],
  art: ['art', 'studio', '美术', '艺术'],
  mus: ['mus', 'music', '音乐']
};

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
  let estMinutes = 0;
  let priority = '';
  let hwPriority = '';
  let category = '';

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
    hw: 'homework', homework: 'homework', reading: 'homework', read: 'homework', lab: 'homework', worksheet: 'homework',
    '考试': 'exam', '大考': 'exam', '测验': 'test', '小测': 'test', '项目': 'project', '论文': 'project', '作业': 'homework', '实验': 'homework', '阅读': 'homework'
  };
  const catMatch = strip(/(?:^|\s)#(exam|test|quiz|project|proj|essay|hw|homework|reading|read|lab|worksheet|考试|大考|测验|小测|项目|论文|作业|实验|阅读)(?=\s|$)/i);
  if (catMatch) {
    category = catMap[catMatch[1].toLowerCase()] || 'homework';
    badges.push({ kind: 'category', value: category, label: catLabel(category, zh) });
  }

  // 2. Priority markers
  const prioMatch = strip(/(?:^|\s)(!!|!high|!urgent|!重要|!紧急|!low|!)(?=\s|$)/i);
  if (prioMatch) {
    const rawTok = prioMatch[1].toLowerCase();
    const rawP = rawTok === '!low' ? 'low' : (rawTok === '!' ? 'i' : 'high');
    priority = normalizePriority(rawP, 'todo');
    hwPriority = normalizePriority(rawP, 'homework');
    badges.push({
      kind: 'priority',
      value: rawTok === '!' ? 'important' : priority,
      label: rawTok === '!'
        ? (zh ? '重要' : 'Important')
        : priority === 'high'
          ? (zh ? '高优先级' : 'High priority')
          : (zh ? '低优先级' : 'Low priority')
    });
  }

  // 3. Duration (handles space-less Chinese and ASCII durations)
  let durNum = 0;
  let durIsHour = false;
  rest = rest.replace(/(^|\s|[^\x00-\x7f])(\d+(?:\.\d+)?)\s*(小时|分钟|分)(?=\s|$|[^\x00-\x7f])/, (full, pre, n, unit) => {
    if (!durNum) {
      durNum = parseFloat(n);
      durIsHour = unit === '小时';
      return `${pre} `;
    }
    return full;
  });
  if (!durNum) {
    rest = rest.replace(/(^|\s|[^\x00-\x7f])(\d+(?:\.\d+)?)\s*(h|hr|hrs|hour|hours|m|min|mins|minute|minutes)(?=\s|$|[^\x00-\x7f])/i, (full, pre, n, unit) => {
      if (!durNum) {
        durNum = parseFloat(n);
        durIsHour = /^h/i.test(unit);
        return `${pre} `;
      }
      return full;
    });
  }
  if (!isNaN(durNum) && durNum > 0) {
    estMinutes = Math.max(5, Math.min(480, Math.round(durNum * (durIsHour ? 60 : 1))));
    badges.push({
      kind: 'estMinutes',
      value: estMinutes,
      label: estMinutes >= 60 && estMinutes % 60 === 0
        ? `${estMinutes / 60}${zh ? ' 小时' : 'h'}`
        : `${estMinutes}${zh ? ' 分钟' : 'm'}`
    });
  }

  // 4. Due date
  const baseDay = u.today();
  const isoMatch = strip(/(?:^|\s)(\d{4}-\d{2}-\d{2})(?=\s|$)/);
  if (isoMatch && (!u.isValidDateKey || u.isValidDateKey(isoMatch[1]))) {
    dueDate = isoMatch[1];
  }
  if (!dueDate) {
    const plusMatch = strip(/(?:^|\s)\+(\d{1,3})d?(?=\s|$)/i);
    if (plusMatch) dueDate = u.addDays(baseDay, Math.min(365, parseInt(plusMatch[1], 10)));
  }
  if (!dueDate) {
    const zhRel = strip(/(今天|今日|今晚|明天|明日|后天|下周一|周末)/);
    if (zhRel) {
      const k = zhRel[1];
      const curDow = u.mondayIndex ? u.mondayIndex(baseDay) : 0;
      const off = (k === '今天' || k === '今日' || k === '今晚') ? 0
        : k === '后天' ? 2
        : k === '下周一' ? ((0 - curDow + 7) % 7 || 7)
        : k === '周末' ? ((5 - curDow + 7) % 7 || 7)
        : 1;
      dueDate = u.addDays(baseDay, off);
    }
  }
  if (!dueDate) {
    const relMatch = strip(/(?:^|\s)(today|tod|tonight|tmw|tmrw|tomorrow)(?=\s|$)/i);
    if (relMatch) {
      const k = relMatch[1].toLowerCase();
      dueDate = u.addDays(baseDay, (k === 'today' || k === 'tod' || k === 'tonight') ? 0 : 1);
    }
  }
  if (!dueDate) {
    const wkndMatch = strip(/(?:^|\s)(wknd|weekend)(?=\s|$)/i);
    if (wkndMatch) {
      const curDow = u.mondayIndex(baseDay);
      dueDate = u.addDays(baseDay, (5 - curDow + 7) % 7 || 7);
    }
  }
  if (!dueDate) {
    const wdMatch = strip(/(?:^|\s)(?:(next)\s+)?(mon|monday|tue|tues|tuesday|wed|wednesday|thu|thur|thurs|thursday|fri|friday|sat|saturday|sun|sunday)(?=\s|$)/i);
    if (wdMatch) {
      const wdMap = { mon: 0, monday: 0, tue: 1, tues: 1, tuesday: 1, wed: 2, wednesday: 2, thu: 3, thur: 3, thurs: 3, thursday: 3, fri: 4, friday: 4, sat: 5, saturday: 5, sun: 6, sunday: 6 };
      const targetDow = wdMap[wdMatch[2].toLowerCase()];
      const curDow = u.mondayIndex(baseDay);
      let delta = (targetDow - curDow + 7) % 7;
      if (delta === 0 || wdMatch[1]) delta += 7;
      dueDate = u.addDays(baseDay, delta);
    }
  }
  if (dueDate) {
    const dDiff = u.diffDays(baseDay, dueDate);
    const shortFmt = u.formatDateShort ? u.formatDateShort(dueDate, zh ? 'zh' : 'en') : dueDate;
    const dueLabel = dDiff === 0 ? (zh ? '今天' : 'Today')
      : dDiff === 1 ? (zh ? '明天' : 'Tomorrow')
      : dDiff === 2 ? (zh ? '后天' : shortFmt)
      : shortFmt;
    badges.push({ kind: 'dueDate', value: dueDate, label: dueLabel });
  }

  // 5. Subject guess
  const subjects = store?.activeSubjects ? store.activeSubjects() : [];
  subjectId = guessSubjectId(raw, subjects);
  if (!subjectId && subjects.length) {
    const lowerRest = ` ${rest.toLowerCase()} `;
    for (const terms of Object.values(SUBJECT_ALIASES)) {
      const matched = terms.some((term) => (/[\u4e00-\u9fff]/.test(term)
        ? lowerRest.includes(term)
        : new RegExp(`[^a-z0-9]${term}[^a-z0-9]`).test(lowerRest)));
      if (!matched) continue;
      const cand = subjects.filter((s) => {
        const hay = `${s.name || ''} ${s.nameZh || ''} ${s.code || ''}`.toLowerCase();
        return terms.some((t) => hay.includes(t));
      });
      if (cand.length === 1) {
        subjectId = cand[0].id;
        break;
      }
    }
  }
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
    estMinutes,
    category,
    priority,
    hwPriority,
    badges
  };
}
