/**
 * @fileoverview Offline Bilingual (EN + ZH) Chrono/Duckling-Grade Temporal,
 * Calendar, Holiday, Subject & Semantic Tag Database (`temporal-db.js`).
 * Zero network calls, zero external dependencies, pure ES module.
 */

export const EN_CARDINALS = {
  zero: 0, oh: 0,
  one: 1, a: 1, an: 1, single: 1,
  two: 2, couple: 2, pair: 2,
  three: 3, few: 3, several: 3,
  four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, dozen: 12,
  thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19,
  twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90,
  hundred: 100,
  half: 0.5, quarter: 0.25
};

export const EN_ORDINALS = {
  first: 1, '1st': 1,
  second: 2, '2nd': 2,
  third: 3, '3rd': 3,
  fourth: 4, '4th': 4,
  fifth: 5, '5th': 5,
  sixth: 6, '6th': 6,
  seventh: 7, '7th': 7,
  eighth: 8, '8th': 8,
  ninth: 9, '9th': 9,
  tenth: 10, '10th': 10,
  eleventh: 11, '11th': 11,
  twelfth: 12, '12th': 12,
  thirteenth: 13, '13th': 13,
  fourteenth: 14, '14th': 14,
  fifteenth: 15, '15th': 15,
  sixteenth: 16, '16th': 16,
  seventeenth: 17, '17th': 17,
  eighteenth: 18, '18th': 18,
  nineteenth: 19, '19th': 19,
  twentieth: 20, '20th': 20,
  'twenty-first': 21, '21st': 21,
  'twenty-second': 22, '22nd': 22,
  'twenty-third': 23, '23rd': 23,
  'twenty-fourth': 24, '24th': 24,
  'twenty-fifth': 25, '25th': 25,
  'twenty-sixth': 26, '26th': 26,
  'twenty-seventh': 27, '27th': 27,
  'twenty-eighth': 28, '28th': 28,
  'twenty-ninth': 29, '29th': 29,
  thirtieth: 30, '30th': 30,
  'thirty-first': 31, '31st': 31
};

export const ZH_DIGITS = {
  '零': 0, '〇': 0,
  '一': 1, '壹': 1,
  '二': 2, '两': 2, '俩': 2, '貳': 2, '贰': 2,
  '三': 3, '叁': 3,
  '四': 4, '肆': 4,
  '五': 5, '伍': 5,
  '六': 6, '陆': 6,
  '七': 7, '柒': 7,
  '八': 8, '捌': 8,
  '九': 9, '玖': 9,
  '十': 10, '拾': 10,
  '半': 0.5,
  '几': 3
};

export const EN_MONTHS = {
  jan: 1, january: 1,
  feb: 2, february: 2,
  mar: 3, march: 3,
  apr: 4, april: 4,
  may: 5,
  jun: 6, june: 6,
  jul: 7, july: 7,
  aug: 8, august: 8,
  sep: 9, sept: 9, september: 9,
  oct: 10, october: 10,
  nov: 11, november: 11,
  dec: 12, december: 12
};

// Monday-first indices: Mon=0 .. Sun=6
export const EN_WEEKDAYS = {
  mon: 0, monday: 0,
  tue: 1, tues: 1, tuesday: 1,
  wed: 2, weds: 2, wednesday: 2,
  thu: 3, thur: 3, thurs: 3, thursday: 3,
  fri: 4, friday: 4,
  sat: 5, saturday: 5,
  sun: 6, sunday: 6
};

export const ZH_WEEKDAYS = {
  '一': 0, '1': 0,
  '二': 1, '2': 1,
  '三': 2, '3': 2,
  '四': 3, '4': 3,
  '五': 4, '5': 4,
  '六': 5, '6': 5,
  '日': 6, '天': 6, '七': 6, '7': 6
};

export const HOLIDAY_ANCHORS = [
  { re: /\b(?:christmas eve|xmas eve)\b/i, month: 12, day: 24, en: 'Christmas Eve', zh: '平安夜' },
  { re: /(?:平安夜)/, month: 12, day: 24, en: 'Christmas Eve', zh: '平安夜' },
  { re: /\b(?:christmas day|christmas|xmas)\b/i, month: 12, day: 25, en: 'Christmas', zh: '圣诞节' },
  { re: /(?:圣诞节|圣诞)/, month: 12, day: 25, en: 'Christmas', zh: '圣诞节' },
  { re: /\bnew year'?s eve\b/i, month: 12, day: 31, en: "New Year's Eve", zh: '跨年夜' },
  { re: /(?:跨年夜|除夕夜)/, month: 12, day: 31, en: "New Year's Eve", zh: '跨年夜' },
  { re: /\bnew year(?:'?s day)?\b/i, month: 1, day: 1, en: 'New Year', zh: '元旦' },
  { re: /(?:元旦)/, month: 1, day: 1, en: 'New Year', zh: '元旦' },
  { re: /\bvalentine'?s(?: day)?\b/i, month: 2, day: 14, en: "Valentine's Day", zh: '情人节' },
  { re: /(?:情人节)/, month: 2, day: 14, en: "Valentine's Day", zh: '情人节' },
  { re: /\bhalloween\b/i, month: 10, day: 31, en: 'Halloween', zh: '万圣节' },
  { re: /(?:万圣节)/, month: 10, day: 31, en: 'Halloween', zh: '万圣节' },
  { re: /\bnational day\b/i, month: 10, day: 1, en: 'National Day', zh: '国庆节' },
  { re: /(?:国庆节|国庆)/, month: 10, day: 1, en: 'National Day', zh: '国庆节' }
];

export const SEASON_MONTHS = {
  spring: 3, '春': 3, '春天': 3, '春季': 3,
  summer: 6, '夏': 6, '夏天': 6, '夏季': 6,
  autumn: 9, fall: 9, '秋': 9, '秋天': 9, '秋季': 9,
  winter: 12, '冬': 12, '冬天': 12, '冬季': 12
};

export const DURATION_PHRASES = [
  { key: 'three quarters of an hour', minutes: 45, pomodoro: false },
  { key: 'three quarters hour', minutes: 45, pomodoro: false },
  { key: 'quarter of an hour', minutes: 15, pomodoro: false },
  { key: 'quarter hour', minutes: 15, pomodoro: false },
  { key: 'an hour and a half', minutes: 90, pomodoro: false },
  { key: 'one and a half hours', minutes: 90, pomodoro: false },
  { key: 'hour and a half', minutes: 90, pomodoro: false },
  { key: 'two and a half hours', minutes: 150, pomodoro: false },
  { key: 'a couple of hours', minutes: 120, pomodoro: false },
  { key: 'couple of hours', minutes: 120, pomodoro: false },
  { key: 'couple hours', minutes: 120, pomodoro: false },
  { key: 'half an hour', minutes: 30, pomodoro: false },
  { key: 'half hour', minutes: 30, pomodoro: false },
  { key: 'two hours', minutes: 120, pomodoro: false },
  { key: 'three hours', minutes: 180, pomodoro: false },
  { key: 'one hour', minutes: 60, pomodoro: false },
  { key: 'an hour', minutes: 60, pomodoro: false },
  { key: 'two pomodoros', minutes: 50, pomodoro: true },
  { key: 'a pomodoro', minutes: 25, pomodoro: true },
  { key: 'pomodoro', minutes: 25, pomodoro: true },
  { key: 'quick session', minutes: 15, pomodoro: true },
  { key: 'short session', minutes: 15, pomodoro: true },
  { key: 'study block', minutes: 45, pomodoro: true },
  { key: 'deep session', minutes: 90, pomodoro: true },
  { key: 'deep work', minutes: 90, pomodoro: true },
  { key: '两个半小时', minutes: 150, pomodoro: false },
  { key: '一个半小时', minutes: 90, pomodoro: false },
  { key: '一小时半', minutes: 90, pomodoro: false },
  { key: '两个番茄钟', minutes: 50, pomodoro: true },
  { key: '一个番茄钟', minutes: 25, pomodoro: true },
  { key: '番茄钟', minutes: 25, pomodoro: true },
  { key: '半个小时', minutes: 30, pomodoro: false },
  { key: '半小时', minutes: 30, pomodoro: false },
  { key: '半钟头', minutes: 30, pomodoro: false },
  { key: '三刻钟', minutes: 45, pomodoro: false },
  { key: '一刻钟', minutes: 15, pomodoro: false },
  { key: '两个小时', minutes: 120, pomodoro: false },
  { key: '两小时', minutes: 120, pomodoro: false },
  { key: '三个小时', minutes: 180, pomodoro: false },
  { key: '三小时', minutes: 180, pomodoro: false },
  { key: '一个小时', minutes: 60, pomodoro: false },
  { key: '一小时', minutes: 60, pomodoro: false }
];

export const DURATION_UNITS = {
  minute: ['m', 'min', 'mins', 'minute', 'minutes', '分钟', '分'],
  hour: ['h', 'hr', 'hrs', 'hour', 'hours', '小时', '个小时', '钟头'],
  pomodoro: ['pomo', 'pomodoro', 'pomodoros', '番茄钟', '番茄']
};

export const DAYPART_TIMES = {
  dawn: '06:00', '凌晨': '06:00',
  morning: '08:00', '早上': '08:00', '早晨': '08:00', '上午': '09:00', '今早': '08:00', '明早': '08:00',
  noon: '12:00', midday: '12:00', '中午': '12:00',
  afternoon: '14:00', '下午': '14:00',
  evening: '19:00', '傍晚': '18:00',
  tonight: '20:00', night: '20:00', '晚上': '20:00', '今晚': '20:00', '明晚': '20:00',
  midnight: '00:00', '午夜': '00:00', '半夜': '00:00'
};

export const EXTENDED_SUBJECT_ALIASES = {
  phy: ['phy', 'phys', 'physics', 'ap physics', 'mechanics', 'electromagnetism', 'optics', 'pendulum', 'kinematics', '物理'],
  chem: ['chem', 'chemistry', 'ap chem', 'organic', 'stoichiometry', 'titration', '化学'],
  bio: ['bio', 'biology', 'ap bio', 'genetics', 'ecology', 'anatomy', 'cell', '生物'],
  math: ['math', 'maths', 'calc', 'calculus', 'alg', 'algebra', 'geom', 'geometry', 'trig', 'trigonometry', 'stats', 'statistics', 'linear algebra', '数学', '高数', '微积分', '几何', '代数'],
  eng: ['eng', 'english', 'lit', 'literature', 'ela', 'rhetoric', 'ap lang', 'ap lit', '英语', '英文'],
  hist: ['hist', 'history', 'apush', 'world history', 'euro', '历史'],
  geo: ['geo', 'geog', 'geography', 'human geo', '地理'],
  econ: ['econ', 'economics', 'micro', 'macro', 'microeconomics', 'macroeconomics', '经济', '经济学'],
  cs: ['cs', 'comp', 'compsci', 'computer science', 'coding', 'programming', 'python', 'java', 'algorithm', '信息', '计算机', '编程'],
  chi: ['chi', 'chinese', 'cn', 'mandarin', '语文', '中文', '古文', '作文'],
  art: ['art', 'studio', 'painting', 'sketch', 'drawing', 'design', '美术', '艺术'],
  mus: ['mus', 'music', 'choir', 'orchestra', 'band', 'piano', 'theory', '音乐'],
  psych: ['psych', 'psychology', 'ap psych', '心理', '心理学'],
  lang: ['spanish', 'french', 'german', 'japanese', 'latin', 'espanol', '西班牙语', '法语', '日语', '德语'],
  pe: ['pe', 'gym', 'basketball', 'soccer', 'swim', 'sports', '体育', '篮球'],
  gov: ['gov', 'politics', 'civics', 'government', '政治', '思政']
};

export const TAG_META = {
  exam: { en: 'Exam', zh: '大考', icon: 'flame', category: 'exam' },
  correction: { en: 'Correcting Works', zh: '订正作业', icon: 'scroll', category: 'correction' },
  quiz: { en: 'Quiz / Test', zh: '测验', icon: 'bolt', category: 'test' },
  lab: { en: 'Lab Report', zh: '实验', icon: 'sparkle', category: 'homework' },
  essay: { en: 'Essay / Paper', zh: '论文', icon: 'scroll', category: 'project' },
  reading: { en: 'Reading', zh: '阅读', icon: 'book', category: 'homework' },
  project: { en: 'Project', zh: '项目', icon: 'quest', category: 'project' },
  worksheet: { en: 'Worksheet', zh: '练习卷', icon: 'scroll', category: 'homework' },
  review: { en: 'Review', zh: '复习', icon: 'book', category: 'homework' },
  meeting: { en: 'Meeting', zh: '会议/面谈', icon: 'calendar', category: 'homework' },
  reminder: { en: 'Reminder', zh: '提醒', icon: 'alarm', category: 'homework' },
  idea: { en: 'Idea / Note', zh: '灵感笔记', icon: 'sparkle', category: 'homework' },
  formula: { en: 'Formula', zh: '公式定理', icon: 'bolt', category: 'homework' }
};

function pad2Num(n) {
  return n < 10 ? `0${n}` : `${n}`;
}

export function formatDateKey(year, month1, day) {
  return `${year}-${pad2Num(month1)}-${pad2Num(day)}`;
}

export function parseDateKeyParts(key) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(key || '').trim());
  if (!match) {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate() };
  }
  return {
    year: parseInt(match[1], 10),
    month: parseInt(match[2], 10),
    day: parseInt(match[3], 10)
  };
}

export function daysInCalendarMonth(year, month1) {
  return new Date(year, month1, 0).getDate();
}

export function isValidCalendarDate(year, month1, day) {
  if (year < 2000 || year > 2100 || month1 < 1 || month1 > 12 || day < 1 || day > 31) return false;
  const dt = new Date(0);
  dt.setFullYear(year, month1 - 1, day);
  dt.setHours(0, 0, 0, 0);
  return dt.getFullYear() === year && dt.getMonth() === month1 - 1 && dt.getDate() === day;
}

export function addCalendarDays(baseKey, deltaDays) {
  const parts = parseDateKeyParts(baseKey);
  const dt = new Date(0);
  dt.setFullYear(parts.year, parts.month - 1, parts.day + Math.round(deltaDays));
  dt.setHours(0, 0, 0, 0);
  return formatDateKey(dt.getFullYear(), dt.getMonth() + 1, dt.getDate());
}

export function addCalendarMonths(baseKey, deltaMonths) {
  const parts = parseDateKeyParts(baseKey);
  const totalMonths = parts.year * 12 + (parts.month - 1) + deltaMonths;
  const targetYear = Math.floor(totalMonths / 12);
  const targetMonth = ((totalMonths % 12) + 12) % 12 + 1;
  const maxDay = daysInCalendarMonth(targetYear, targetMonth);
  const targetDay = Math.min(parts.day, maxDay);
  return formatDateKey(targetYear, targetMonth, targetDay);
}

export function addCalendarYears(baseKey, deltaYears) {
  const parts = parseDateKeyParts(baseKey);
  const targetYear = parts.year + deltaYears;
  const maxDay = daysInCalendarMonth(targetYear, parts.month);
  const targetDay = Math.min(parts.day, maxDay);
  return formatDateKey(targetYear, parts.month, targetDay);
}

export function endOfMonthKey(year, month1) {
  return formatDateKey(year, month1, daysInCalendarMonth(year, month1));
}

// Monday = 0 .. Sunday = 6
export function mondayIndexOf(key) {
  const parts = parseDateKeyParts(key);
  const dt = new Date(0);
  dt.setFullYear(parts.year, parts.month - 1, parts.day);
  dt.setHours(0, 0, 0, 0);
  return (dt.getDay() + 6) % 7;
}

export function nextWeekdayKey(baseKey, targetDow, forceNextWeek = false) {
  const curDow = mondayIndexOf(baseKey);
  let delta = (targetDow - curDow + 7) % 7;
  if (delta === 0 && !forceNextWeek) delta = 7;
  if (forceNextWeek) {
    // Next calendar week's target weekday (Mon..Sun of next week)
    delta = (7 - curDow) + targetDow;
  }
  return addCalendarDays(baseKey, delta);
}

export function nextOccurrenceOfMonthDay(baseKey, month1, day) {
  const baseParts = parseDateKeyParts(baseKey);
  let year = baseParts.year;
  const clampedDay = Math.min(day, daysInCalendarMonth(year, month1));
  let candidate = formatDateKey(year, month1, clampedDay);
  if (candidate < baseKey) {
    year += 1;
    const nextClamped = Math.min(day, daysInCalendarMonth(year, month1));
    candidate = formatDateKey(year, month1, nextClamped);
  }
  return candidate;
}

/**
 * Parse EN numeric tokens including digits, spelled-out numbers, hyphenated compounds,
 * "a couple of", "a few", "half a", "a"/"an".
 * @param {string} raw
 * @returns {number} NaN if not recognized
 */
export function parseEnNumber(raw) {
  let clean = String(raw || '')
    .toLowerCase()
    .replace(/\b(?:of|the)\b/g, ' ')
    .replace(/-/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!clean) return NaN;
  if (/^\d+(?:\.\d+)?$/.test(clean)) return parseFloat(clean);
  if (clean === 'a couple' || clean === 'couple') return 2;
  if (clean === 'a few' || clean === 'few') return 3;
  if (clean === 'half a' || clean === 'half an' || clean === 'half') return 0.5;
  if (clean === 'a quarter' || clean === 'quarter' || clean === 'quarter of a' || clean === 'quarter of an') return 0.25;
  if (clean === 'an hour and a half' || clean === 'hour and a half' || clean === 'one and a half') return 1.5;

  const words = clean.split(' ').filter(Boolean);
  let total = 0;
  let current = 0;
  let seen = false;

  for (const w of words) {
    if (w === 'and') continue;
    if (w === 'half' && seen) {
      total += current + 0.5;
      current = 0;
      continue;
    }
    if (Object.prototype.hasOwnProperty.call(EN_CARDINALS, w)) {
      const val = EN_CARDINALS[w];
      if (val === 100) {
        current = (current || 1) * 100;
      } else {
        current += val;
      }
      seen = true;
    } else if (Object.prototype.hasOwnProperty.call(EN_ORDINALS, w)) {
      current += EN_ORDINALS[w];
      seen = true;
    } else {
      return NaN;
    }
  }
  return seen ? total + current : NaN;
}

/**
 * Parse ZH numeric tokens including ASCII digits and Chinese numerals (`两`, `十二`, `二十五`, `半`, `一个半`).
 * @param {string} raw
 * @returns {number} NaN if not recognized
 */
export function parseZhNumber(raw) {
  const clean = String(raw || '').replace(/个/g, '').trim();
  if (!clean) return NaN;
  if (/^\d+(?:\.\d+)?$/.test(clean)) return parseFloat(clean);
  if (clean === '半') return 0.5;
  if (clean === '几') return 3;

  // Handle "一个半" / "两半" / "三个半"
  const halfMatch = clean.match(/^([一二两三四五六七八九十\d]+)半$/);
  if (halfMatch) {
    const base = parseZhNumber(halfMatch[1]);
    return Number.isFinite(base) ? base + 0.5 : NaN;
  }

  let total = 0;
  let hasTen = false;
  let cur = 0;
  let seen = false;

  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (!Object.prototype.hasOwnProperty.call(ZH_DIGITS, ch)) return NaN;
    seen = true;
    const val = ZH_DIGITS[ch];
    if (val === 10) {
      hasTen = true;
      total += (cur === 0 ? 1 : cur) * 10;
      cur = 0;
    } else {
      cur = val;
    }
  }
  if (!seen) return NaN;
  return hasTen ? total + cur : cur;
}

export const OFFSET_CUES = ['later', 'from now', 'after', 'ahead', 'hence', 'away', 'in', 'within', '后', '之后', '以后', '过', '再过'];
export const DURATION_CUES = ['for', 'takes', 'taking', 'about', 'around', 'approx', 'estimated', 'est', 'spend', 'lasts', 'duration', '用时', '耗时', '大概', '大约', '预计', '需要', '持续'];

/**
 * Add deltaMinutes to a local Date (or ISO/YYYY-MM-DD baseline) and return { dateKey, timeStr }.
 * Rolls over calendar date cleanly across midnight.
 * @param {Date | number | string} [nowRef]
 * @param {number} [deltaMinutes]
 * @returns {{ dateKey: string, timeStr: string }}
 */
export function addMinutesToClock(nowRef, deltaMinutes = 0) {
  const base = nowRef instanceof Date
    ? new Date(nowRef.getTime())
    : (typeof nowRef === 'number' ? new Date(nowRef) : new Date());
  const shifted = new Date(base.getTime() + Math.round(Number(deltaMinutes) || 0) * 60000);
  return {
    dateKey: formatDateKey(shifted.getFullYear(), shifted.getMonth() + 1, shifted.getDate()),
    timeStr: `${pad2Num(shifted.getHours())}:${pad2Num(shifted.getMinutes())}`
  };
}

