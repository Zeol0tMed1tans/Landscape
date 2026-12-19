;(function(){
'use strict';
const __V10_FAC = globalThis.__V10_FAC || (globalThis.__V10_FAC = {});
const __V10_MODS = globalThis.__V10_MODS || (globalThis.__V10_MODS = {});
function __def(id, fn) { __V10_FAC[id] = fn; }
function __req(id) {
  if (__V10_MODS[id]) return __V10_MODS[id];
  const fn = __V10_FAC[id];
  if (!fn) throw new Error('Missing V10 module: ' + id);
  const exp = {};
  __V10_MODS[id] = exp;
  fn(__req, exp);
  return exp;
}
__def("nlp/temporal-db.js", function(__req, __exp) {
const EN_CARDINALS = {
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
const EN_ORDINALS = {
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
const ZH_DIGITS = {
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
const EN_MONTHS = {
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
const EN_WEEKDAYS = {
mon: 0, monday: 0,
tue: 1, tues: 1, tuesday: 1,
wed: 2, weds: 2, wednesday: 2,
thu: 3, thur: 3, thurs: 3, thursday: 3,
fri: 4, friday: 4,
sat: 5, saturday: 5,
sun: 6, sunday: 6
};
const ZH_WEEKDAYS = {
'一': 0, '1': 0,
'二': 1, '2': 1,
'三': 2, '3': 2,
'四': 3, '4': 3,
'五': 4, '5': 4,
'六': 5, '6': 5,
'日': 6, '天': 6, '七': 6, '7': 6
};
const HOLIDAY_ANCHORS = [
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
const SEASON_MONTHS = {
spring: 3, '春': 3, '春天': 3, '春季': 3,
summer: 6, '夏': 6, '夏天': 6, '夏季': 6,
autumn: 9, fall: 9, '秋': 9, '秋天': 9, '秋季': 9,
winter: 12, '冬': 12, '冬天': 12, '冬季': 12
};
const DURATION_PHRASES = [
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
const DURATION_UNITS = {
minute: ['m', 'min', 'mins', 'minute', 'minutes', '分钟', '分'],
hour: ['h', 'hr', 'hrs', 'hour', 'hours', '小时', '个小时', '钟头'],
pomodoro: ['pomo', 'pomodoro', 'pomodoros', '番茄钟', '番茄']
};
const DAYPART_TIMES = {
dawn: '06:00', '凌晨': '06:00',
morning: '08:00', '早上': '08:00', '早晨': '08:00', '上午': '09:00', '今早': '08:00', '明早': '08:00',
noon: '12:00', midday: '12:00', '中午': '12:00',
afternoon: '14:00', '下午': '14:00',
evening: '19:00', '傍晚': '18:00',
tonight: '20:00', night: '20:00', '晚上': '20:00', '今晚': '20:00', '明晚': '20:00',
midnight: '00:00', '午夜': '00:00', '半夜': '00:00'
};
const EXTENDED_SUBJECT_ALIASES = {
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
const TAG_META = {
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
function formatDateKey(year, month1, day) {
return `${year}-${pad2Num(month1)}-${pad2Num(day)}`;
}
function parseDateKeyParts(key) {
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
function daysInCalendarMonth(year, month1) {
return new Date(year, month1, 0).getDate();
}
function isValidCalendarDate(year, month1, day) {
if (year < 2000 || year > 2100 || month1 < 1 || month1 > 12 || day < 1 || day > 31) return false;
const dt = new Date(0);
dt.setFullYear(year, month1 - 1, day);
dt.setHours(0, 0, 0, 0);
return dt.getFullYear() === year && dt.getMonth() === month1 - 1 && dt.getDate() === day;
}
function addCalendarDays(baseKey, deltaDays) {
const parts = parseDateKeyParts(baseKey);
const dt = new Date(0);
dt.setFullYear(parts.year, parts.month - 1, parts.day + Math.round(deltaDays));
dt.setHours(0, 0, 0, 0);
return formatDateKey(dt.getFullYear(), dt.getMonth() + 1, dt.getDate());
}
function addCalendarMonths(baseKey, deltaMonths) {
const parts = parseDateKeyParts(baseKey);
const totalMonths = parts.year * 12 + (parts.month - 1) + deltaMonths;
const targetYear = Math.floor(totalMonths / 12);
const targetMonth = ((totalMonths % 12) + 12) % 12 + 1;
const maxDay = daysInCalendarMonth(targetYear, targetMonth);
const targetDay = Math.min(parts.day, maxDay);
return formatDateKey(targetYear, targetMonth, targetDay);
}
function addCalendarYears(baseKey, deltaYears) {
const parts = parseDateKeyParts(baseKey);
const targetYear = parts.year + deltaYears;
const maxDay = daysInCalendarMonth(targetYear, parts.month);
const targetDay = Math.min(parts.day, maxDay);
return formatDateKey(targetYear, parts.month, targetDay);
}
function endOfMonthKey(year, month1) {
return formatDateKey(year, month1, daysInCalendarMonth(year, month1));
}
function mondayIndexOf(key) {
const parts = parseDateKeyParts(key);
const dt = new Date(0);
dt.setFullYear(parts.year, parts.month - 1, parts.day);
dt.setHours(0, 0, 0, 0);
return (dt.getDay() + 6) % 7;
}
function nextWeekdayKey(baseKey, targetDow, forceNextWeek = false) {
const curDow = mondayIndexOf(baseKey);
let delta = (targetDow - curDow + 7) % 7;
if (delta === 0 && !forceNextWeek) delta = 7;
if (forceNextWeek) {
delta = (7 - curDow) + targetDow;
}
return addCalendarDays(baseKey, delta);
}
function nextOccurrenceOfMonthDay(baseKey, month1, day) {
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
function parseEnNumber(raw) {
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
function parseZhNumber(raw) {
const clean = String(raw || '').replace(/个/g, '').trim();
if (!clean) return NaN;
if (/^\d+(?:\.\d+)?$/.test(clean)) return parseFloat(clean);
if (clean === '半') return 0.5;
if (clean === '几') return 3;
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
const OFFSET_CUES = ['later', 'from now', 'after', 'ahead', 'hence', 'away', 'in', 'within', '后', '之后', '以后', '过', '再过'];
const DURATION_CUES = ['for', 'takes', 'taking', 'about', 'around', 'approx', 'estimated', 'est', 'spend', 'lasts', 'duration', '用时', '耗时', '大概', '大约', '预计', '需要', '持续'];
function addMinutesToClock(nowRef, deltaMinutes = 0) {
const base = nowRef instanceof Date
? new Date(nowRef.getTime())
: (typeof nowRef === 'number' ? new Date(nowRef) : new Date());
const shifted = new Date(base.getTime() + Math.round(Number(deltaMinutes) || 0) * 60000);
return {
dateKey: formatDateKey(shifted.getFullYear(), shifted.getMonth() + 1, shifted.getDate()),
timeStr: `${pad2Num(shifted.getHours())}:${pad2Num(shifted.getMinutes())}`
};
}
Object.defineProperty(__exp, "formatDateKey", { enumerable: true, get: () => formatDateKey });
Object.defineProperty(__exp, "parseDateKeyParts", { enumerable: true, get: () => parseDateKeyParts });
Object.defineProperty(__exp, "daysInCalendarMonth", { enumerable: true, get: () => daysInCalendarMonth });
Object.defineProperty(__exp, "isValidCalendarDate", { enumerable: true, get: () => isValidCalendarDate });
Object.defineProperty(__exp, "addCalendarDays", { enumerable: true, get: () => addCalendarDays });
Object.defineProperty(__exp, "addCalendarMonths", { enumerable: true, get: () => addCalendarMonths });
Object.defineProperty(__exp, "addCalendarYears", { enumerable: true, get: () => addCalendarYears });
Object.defineProperty(__exp, "endOfMonthKey", { enumerable: true, get: () => endOfMonthKey });
Object.defineProperty(__exp, "mondayIndexOf", { enumerable: true, get: () => mondayIndexOf });
Object.defineProperty(__exp, "nextWeekdayKey", { enumerable: true, get: () => nextWeekdayKey });
Object.defineProperty(__exp, "nextOccurrenceOfMonthDay", { enumerable: true, get: () => nextOccurrenceOfMonthDay });
Object.defineProperty(__exp, "parseEnNumber", { enumerable: true, get: () => parseEnNumber });
Object.defineProperty(__exp, "parseZhNumber", { enumerable: true, get: () => parseZhNumber });
Object.defineProperty(__exp, "addMinutesToClock", { enumerable: true, get: () => addMinutesToClock });
Object.defineProperty(__exp, "EN_CARDINALS", { enumerable: true, get: () => EN_CARDINALS });
Object.defineProperty(__exp, "EN_ORDINALS", { enumerable: true, get: () => EN_ORDINALS });
Object.defineProperty(__exp, "ZH_DIGITS", { enumerable: true, get: () => ZH_DIGITS });
Object.defineProperty(__exp, "EN_MONTHS", { enumerable: true, get: () => EN_MONTHS });
Object.defineProperty(__exp, "EN_WEEKDAYS", { enumerable: true, get: () => EN_WEEKDAYS });
Object.defineProperty(__exp, "ZH_WEEKDAYS", { enumerable: true, get: () => ZH_WEEKDAYS });
Object.defineProperty(__exp, "HOLIDAY_ANCHORS", { enumerable: true, get: () => HOLIDAY_ANCHORS });
Object.defineProperty(__exp, "SEASON_MONTHS", { enumerable: true, get: () => SEASON_MONTHS });
Object.defineProperty(__exp, "DURATION_PHRASES", { enumerable: true, get: () => DURATION_PHRASES });
Object.defineProperty(__exp, "DURATION_UNITS", { enumerable: true, get: () => DURATION_UNITS });
Object.defineProperty(__exp, "DAYPART_TIMES", { enumerable: true, get: () => DAYPART_TIMES });
Object.defineProperty(__exp, "EXTENDED_SUBJECT_ALIASES", { enumerable: true, get: () => EXTENDED_SUBJECT_ALIASES });
Object.defineProperty(__exp, "TAG_META", { enumerable: true, get: () => TAG_META });
Object.defineProperty(__exp, "OFFSET_CUES", { enumerable: true, get: () => OFFSET_CUES });
Object.defineProperty(__exp, "DURATION_CUES", { enumerable: true, get: () => DURATION_CUES });
});
__def("nlp/temporal-parser.js", function(__req, __exp) {
const { DAYPART_TIMES, DURATION_PHRASES, EN_MONTHS, EN_WEEKDAYS, HOLIDAY_ANCHORS, SEASON_MONTHS, ZH_WEEKDAYS, addCalendarDays, addCalendarMonths, addMinutesToClock, daysInCalendarMonth, endOfMonthKey, formatDateKey, isValidCalendarDate, mondayIndexOf, nextOccurrenceOfMonthDay, nextWeekdayKey, parseDateKeyParts, parseEnNumber, parseZhNumber } = __req("nlp/temporal-db.js");
const EN_NUM_SEQ = '(?:an?\\s+couple\\s+(?:of\\s+)?|a\\s+few|a\\s+half|half\\s+(?:a|an)|(?:\\d+(?:\\.\\d+)?)|zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|dozen|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty(?:[-\\s](?:one|two|three|four|five|six|seven|eight|nine))?|thirty(?:[-\\s](?:one|two|three|four|five|six|seven|eight|nine))?|forty(?:[-\\s](?:one|two|three|four|five|six|seven|eight|nine))?|fifty|sixty|seventy|eighty|ninety|a|an|half|couple|few|several)';
const ZH_NUM_SEQ = '(?:[一二两三四五六七八九十几半]+半?|\\d+(?:\\.\\d+)?)';
const EN_ORD_PAT = '(?:first|1st|second|2nd|third|3rd|fourth|4th|fifth|5th|sixth|6th|seventh|7th|eighth|8th|ninth|9th|tenth|10th|eleventh|11th|twelfth|12th|thirteenth|13th|fourteenth|14th|fifteenth|15th|sixteenth|16th|seventeenth|17th|eighteenth|18th|nineteenth|19th|twentieth|20th|twenty[-\\s]?first|21st|twenty[-\\s]?second|22nd|twenty[-\\s]?third|23rd|twenty[-\\s]?fourth|24th|twenty[-\\s]?fifth|25th|twenty[-\\s]?sixth|26th|twenty[-\\s]?seventh|27th|twenty[-\\s]?eighth|28th|twenty[-\\s]?ninth|29th|thirtieth|30th|thirty[-\\s]?first|31st|\\d{1,2}(?:st|nd|rd|th)?)';
const MONTH_PAT = '(?:january|jan|february|feb|march|mar|april|apr|may|june|jun|july|jul|august|aug|september|sept|sep|october|oct|november|nov|december|dec)';
const WEEKDAY_PAT = '(?:monday|mon|tuesday|tues|tue|wednesday|weds|wed|thursday|thurs|thur|thu|friday|fri|saturday|sat|sunday|sun)';
function pad2Str(n) {
return n < 10 ? `0${n}` : `${n}`;
}
function escapeRegex(s) {
return String(s || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
function stripFirst(text, re, preTokens = '(?:due\\s+(?:on|by|at|in)?|due|by|on|at|before|until|within)') {
const m = re.exec(text);
if (!m) return null;
let start = m.index;
let end = m.index + m[0].length;
const leadSpace = m[0].match(/^\s+/);
if (leadSpace) start += leadSpace[0].length;
const matchedCore = text.slice(start, end).trim();
const before = text.slice(0, start);
const after = text.slice(end);
let cleanBefore = before;
if (preTokens) {
const preRe = new RegExp(`(?:^|\\s)${preTokens}\\s*$`, 'i');
cleanBefore = cleanBefore.replace(preRe, ' ');
}
cleanBefore = cleanBefore.replace(/(在|于|将于)\s*$/, '');
const joined = `${cleanBefore} ${after}`.replace(/\s+/g, ' ').trim();
return { match: m, matchedText: matchedCore, rest: joined, before };
}
function applyEnUnitOffset(baseKey, qty, unitRaw) {
const unitLower = String(unitRaw || '').toLowerCase();
if (unitLower.startsWith('fortnight')) return addCalendarDays(baseKey, Math.round(qty * 14));
if (unitLower.startsWith('day') || unitLower === 'd') return addCalendarDays(baseKey, Math.round(qty));
if (unitLower.startsWith('week') || unitLower === 'w') return addCalendarDays(baseKey, Math.round(qty * 7));
if (unitLower.startsWith('month') || unitLower === 'mo') {
if (Math.abs(qty - 0.5) < 0.01) return addCalendarDays(baseKey, 15);
return addCalendarMonths(baseKey, Math.round(qty));
}
if (unitLower.startsWith('year') || unitLower === 'yr') {
if (Math.abs(qty - 0.5) < 0.01) return addCalendarMonths(baseKey, 6);
if (Math.abs(qty - 0.25) < 0.01) return addCalendarMonths(baseKey, 3);
const whole = Math.floor(qty);
const fracMonths = Math.round((qty - whole) * 12);
let dk = addCalendarMonths(baseKey, whole * 12 + fracMonths);
if (fracMonths === 0 && whole > 0) {
const parts = parseDateKeyParts(baseKey);
const targetYear = parts.year + whole;
const clampedDay = Math.min(parts.day, daysInCalendarMonth(targetYear, parts.month));
dk = formatDateKey(targetYear, parts.month, clampedDay);
}
return dk;
}
return '';
}
function applyZhUnitOffset(baseKey, qty, unitRaw) {
const unitChar = String(unitRaw || '');
if (unitChar === '天' || unitChar === '日') return addCalendarDays(baseKey, Math.round(qty));
if (unitChar === '周' || unitChar === '星期' || unitChar === '礼拜') return addCalendarDays(baseKey, Math.round(qty * 7));
if (unitChar === '月' || unitChar === '个月') {
if (Math.abs(qty - 0.5) < 0.01) return addCalendarDays(baseKey, 15);
return addCalendarMonths(baseKey, Math.round(qty));
}
if (unitChar === '年') {
if (Math.abs(qty - 0.5) < 0.01) return addCalendarMonths(baseKey, 6);
const whole = Math.floor(qty);
const fracMonths = Math.round((qty - whole) * 12);
if (fracMonths === 0 && whole > 0) {
const parts = parseDateKeyParts(baseKey);
const targetYear = parts.year + whole;
const clampedDay = Math.min(parts.day, daysInCalendarMonth(targetYear, parts.month));
return formatDateKey(targetYear, parts.month, clampedDay);
}
return addCalendarMonths(baseKey, whole * 12 + fracMonths);
}
return '';
}
function parseOrdOrDay(token) {
const clean = String(token || '').toLowerCase().replace(/\s+/g, '-').trim();
const dig = clean.match(/^(\d{1,2})(?:st|nd|rd|th)?$/);
if (dig) return parseInt(dig[1], 10);
const val = parseEnNumber(clean);
return Number.isFinite(val) ? Math.round(val) : NaN;
}
function parseTemporalEntities(rawText, opts = {}) {
const nowDate = opts.now instanceof Date
? opts.now
: (typeof opts.now === 'number' ? new Date(opts.now) : new Date());
const baseDay = opts.baseDay && /^\d{4}-\d{2}-\d{2}$/.test(opts.baseDay)
? opts.baseDay
: formatDateKey(nowDate.getFullYear(), nowDate.getMonth() + 1, nowDate.getDate());
const baseParts = parseDateKeyParts(baseDay);
let rest = String(rawText || '').trim();
const skip = (slot) => Boolean(opts.suppressedSlots && (opts.suppressedSlots instanceof Set ? opts.suppressedSlots.has(slot) : opts.suppressedSlots.includes?.(slot)));
const maskedLiterals = [];
rest = rest.replace(/"([^"\n]+)"|“([^”\n]+)”|「([^」\n]+)」/g, (full) => {
const token = `\uE001${maskedLiterals.length}\uE002`;
maskedLiterals.push(full);
return token;
});
let dueDate = '';
let duePhrase = '';
let timeStr = '';
let timePhrase = '';
let impliedTimeStr = '';
let impliedEvening = false;
let estMinutes = 0;
let durationPhrase = '';
let priority = '';
let hwPriority = '';
let priorityPhrase = '';
let ambiguity = null;
let offsetMinutes = 0;
let repeat = 'none';
let repeatDays = [];
let repeatPhrase = '';
if (!skip('repeat')) {
const enEveryDaysRe = new RegExp(
`(?:^|\\s)every\\s+(${WEEKDAY_PAT}(?:(?:\\s*,\\s*|\\s+and\\s+|\\s+)${WEEKDAY_PAT})*)(?=\\s|$|[.,;!?])`,
'i'
);
const enEveryHit = stripFirst(rest, enEveryDaysRe);
if (enEveryHit) {
const daysSet = new Set();
const wdTokRe = new RegExp(`\\b(${WEEKDAY_PAT})\\b`, 'gi');
let wm;
while ((wm = wdTokRe.exec(enEveryHit.match[1])) !== null) {
const d = EN_WEEKDAYS[wm[1].toLowerCase()];
if (d !== undefined) daysSet.add(d);
}
if (daysSet.size) {
repeat = 'weekly';
repeatDays = Array.from(daysSet).sort((a, b) => a - b);
repeatPhrase = enEveryHit.matchedText;
rest = enEveryHit.rest;
}
}
if (repeat === 'none') {
const zhEveryDaysHit = stripFirst(rest, /每(?:周|星期|礼拜)([一二三四五六日天七](?:[、,，\s和与]?[一二三四五六日天七])*)/);
if (zhEveryDaysHit) {
const daysSet = new Set();
for (const ch of zhEveryDaysHit.match[1]) {
const d = ZH_WEEKDAYS[ch];
if (d !== undefined) daysSet.add(d);
}
if (daysSet.size) {
repeat = 'weekly';
repeatDays = Array.from(daysSet).sort((a, b) => a - b);
repeatPhrase = zhEveryDaysHit.matchedText;
rest = zhEveryDaysHit.rest;
}
}
}
if (repeat === 'none') {
const dailyHit = stripFirst(rest, /(?:^|\s)(?:every\s+day|daily)(?=\s|$|[.,;!?])/i) || stripFirst(rest, /每天|每日/);
if (dailyHit) {
repeat = 'daily';
repeatDays = [0, 1, 2, 3, 4, 5, 6];
repeatPhrase = dailyHit.matchedText;
rest = dailyHit.rest;
}
}
if (repeat === 'none') {
const wdHit = stripFirst(rest, /(?:^|\s)(?:every\s+weekday|weekdays)(?=\s|$|[.,;!?])/i) || stripFirst(rest, /每?工作日/);
if (wdHit) {
repeat = 'weekdays';
repeatDays = [0, 1, 2, 3, 4];
repeatPhrase = wdHit.matchedText;
rest = wdHit.rest;
}
}
if (repeat === 'none') {
const wkHit = stripFirst(rest, /(?:^|\s)(?:every\s+week|weekly)(?=\s|$|[.,;!?])/i) || stripFirst(rest, /每周|每星期|每礼拜/);
if (wkHit) {
repeat = 'weekly';
repeatDays = [];
repeatPhrase = wkHit.matchedText;
rest = wkHit.rest;
}
}
}
if (!dueDate && !skip('dueDate')) {
const hit = stripFirst(rest, /(?:^|\s)(\d{4})[-/](\d{1,2})[-/](\d{1,2})(?=\s|$)/);
if (hit) {
const y = parseInt(hit.match[1], 10);
const m = parseInt(hit.match[2], 10);
const d = parseInt(hit.match[3], 10);
if (isValidCalendarDate(y, m, d)) {
dueDate = formatDateKey(y, m, d);
duePhrase = hit.matchedText;
rest = hit.rest;
}
}
}
if (!dueDate && !skip('dueDate')) {
const hit = stripFirst(rest, /(\d{4})\s*年\s*(\d{1,2})\s*月\s*(\d{1,2})\s*[日号]?/);
if (hit) {
const y = parseInt(hit.match[1], 10);
const m = parseInt(hit.match[2], 10);
const d = parseInt(hit.match[3], 10);
if (isValidCalendarDate(y, m, d)) {
dueDate = formatDateKey(y, m, d);
duePhrase = hit.matchedText;
rest = hit.rest;
}
}
}
if (!dueDate && !skip('dueDate')) {
const enFullRe = new RegExp(`(?:^|\\s)(${MONTH_PAT})\\.?\\s+(${EN_ORD_PAT}),?\\s+(\\d{4})(?=\\s|$)`, 'i');
const hit = stripFirst(rest, enFullRe);
if (hit) {
const m = EN_MONTHS[hit.match[1].toLowerCase()];
const d = parseOrdOrDay(hit.match[2]);
const y = parseInt(hit.match[3], 10);
if (m && isValidCalendarDate(y, m, d)) {
dueDate = formatDateKey(y, m, d);
duePhrase = hit.matchedText;
rest = hit.rest;
}
}
}
if (!dueDate && !skip('dueDate')) {
const zhYearMonthDayRe = /(明年|后年|大后年|今年)\s*(?:(\d{1,2}|[一二两三四五六七八九十]{1,3})\s*月(?:\s*(\d{1,2}|[一二两三四五六七八九十]{1,3})\s*[日号]?)?|(春天|春季|春|夏天|夏季|夏|秋天|秋季|秋|冬天|冬季|冬))/;
const hit = stripFirst(rest, zhYearMonthDayRe);
if (hit) {
const yDelta = hit.match[1] === '今年' ? 0 : hit.match[1] === '明年' ? 1 : hit.match[1] === '后年' ? 2 : 3;
const targetYear = baseParts.year + yDelta;
if (hit.match[4]) {
const sm = SEASON_MONTHS[hit.match[4]] || 6;
dueDate = formatDateKey(targetYear, sm, 1);
} else {
const mNum = parseZhNumber(hit.match[2]);
const dNum = hit.match[3] ? parseZhNumber(hit.match[3]) : 1;
if (mNum >= 1 && mNum <= 12) {
const clampedDay = Math.min(Math.max(1, Math.round(dNum || 1)), daysInCalendarMonth(targetYear, Math.round(mNum)));
dueDate = formatDateKey(targetYear, Math.round(mNum), clampedDay);
}
}
if (dueDate) {
duePhrase = hit.matchedText;
rest = hit.rest;
}
}
}
if (!dueDate && !skip('dueDate')) {
const enNextYearCompoundRe = new RegExp(
`(?:^|\\s)(this|next)\\s+year(?:\\s+(?:in|on))?\\s+(?:(${MONTH_PAT})(?:\\s+(${EN_ORD_PAT}))?|(spring|summer|autumn|fall|winter))(?=\\s|$)`,
'i'
);
const hit = stripFirst(rest, enNextYearCompoundRe);
if (hit) {
const targetYear = baseParts.year + (hit.match[1].toLowerCase() === 'next' ? 1 : 0);
if (hit.match[4]) {
const sm = SEASON_MONTHS[hit.match[4].toLowerCase()] || 6;
dueDate = formatDateKey(targetYear, sm, 1);
} else {
const mNum = EN_MONTHS[hit.match[2].toLowerCase()];
const dNum = hit.match[3] ? parseOrdOrDay(hit.match[3]) : 1;
if (mNum) {
const clamped = Math.min(Math.max(1, dNum || 1), daysInCalendarMonth(targetYear, mNum));
dueDate = formatDateKey(targetYear, mNum, clamped);
}
}
if (dueDate) {
duePhrase = hit.matchedText;
rest = hit.rest;
}
}
}
if (!dueDate && !skip('dueDate')) {
const nextMonthDayRe = /(下下个月|下个月|下月|这个月|本月)\s*(\d{1,2}|[一二两三四五六七八九十]{1,3})\s*[日号]/;
const hit = stripFirst(rest, nextMonthDayRe);
if (hit) {
const moDelta = hit.match[1] === '下下个月' ? 2 : (hit.match[1] === '这个月' || hit.match[1] === '本月') ? 0 : 1;
const dNum = Math.round(parseZhNumber(hit.match[2]) || 1);
const totalMo = baseParts.year * 12 + (baseParts.month - 1) + moDelta;
const tY = Math.floor(totalMo / 12);
const tM = ((totalMo % 12) + 12) % 12 + 1;
dueDate = formatDateKey(tY, tM, Math.min(Math.max(1, dNum), daysInCalendarMonth(tY, tM)));
duePhrase = hit.matchedText;
rest = hit.rest;
}
}
if (!dueDate && !skip('dueDate')) {
const enPostRe = new RegExp(
`(?:^|\\s)(${EN_NUM_SEQ})\\s+(fortnights?|days?|weeks?|months?|years?)\\s+(?:later|from\\s+now|afterwards?|ahead|hence|away)(?=\\s|$|[.,;!?])`,
'i'
);
const hit = stripFirst(rest, enPostRe);
if (hit) {
const qty = parseEnNumber(hit.match[1]);
if (Number.isFinite(qty) && qty > 0) {
dueDate = applyEnUnitOffset(baseDay, qty, hit.match[2]);
duePhrase = hit.matchedText;
rest = hit.rest;
}
}
}
if (!dueDate && !skip('dueDate')) {
const enPreRe = new RegExp(
`(?:^|\\s)(in|after|within)\\s+(${EN_NUM_SEQ})\\s+(fortnights?|days?|weeks?|months?|years?)(?=\\s|$|[.,;!?])`,
'i'
);
const hit = stripFirst(rest, enPreRe, '(?:due\\s+(?:on|by)?|due|by)');
if (hit) {
const qty = parseEnNumber(hit.match[2]);
if (Number.isFinite(qty) && qty > 0) {
dueDate = applyEnUnitOffset(baseDay, qty, hit.match[3]);
duePhrase = hit.matchedText;
rest = hit.rest;
}
}
}
if (!dueDate && !skip('dueDate')) {
const plusHit = stripFirst(rest, /(?:^|\s)\+(\d{1,3})(d|w|m)?(?=\s|$)/i);
if (plusHit) {
const n = Math.min(365, parseInt(plusHit.match[1], 10));
const unitCode = (plusHit.match[2] || 'd').toLowerCase();
dueDate = unitCode === 'w' ? addCalendarDays(baseDay, n * 7) : unitCode === 'm' ? addCalendarMonths(baseDay, n) : addCalendarDays(baseDay, n);
duePhrase = plusHit.matchedText;
rest = plusHit.rest;
}
}
if (!dueDate && !skip('dueDate')) {
const zhPostRe = new RegExp(`(?:过|再过)?(${ZH_NUM_SEQ})\\s*(个)?(天|日|周|星期|礼拜|月|年)(?:之后|以后|后)`);
const hit = stripFirst(rest, zhPostRe);
if (hit) {
const qty = parseZhNumber(hit.match[1]);
if (Number.isFinite(qty) && qty > 0) {
dueDate = applyZhUnitOffset(baseDay, qty, hit.match[2] === '个' && hit.match[3] === '月' ? '个月' : hit.match[3]);
duePhrase = hit.matchedText;
rest = hit.rest;
}
}
}
if (!dueDate && !skip('dueDate')) {
const zhGuoRe = new RegExp(`(?:过|再过)(${ZH_NUM_SEQ})(个)?(天|日|周|星期|礼拜|月|年)`);
const hit = stripFirst(rest, zhGuoRe);
if (hit) {
const qty = parseZhNumber(hit.match[1]);
if (Number.isFinite(qty) && qty > 0) {
dueDate = applyZhUnitOffset(baseDay, qty, hit.match[3]);
duePhrase = hit.matchedText;
rest = hit.rest;
}
}
}
if (!skip('time')) {
const enMinPostRe = new RegExp(
`(?:^|\\s)(${EN_NUM_SEQ})\\s*(hrs?|hours?|mins?|minutes?|m|h)\\s+(?:later|from\\s+now|afterwards?|ahead|hence|away)(?=\\s|$|[.,;!?])`,
'i'
);
const hit = stripFirst(rest, enMinPostRe);
if (hit) {
const qty = parseEnNumber(hit.match[1]);
const isHr = /^h/i.test(hit.match[2]);
if (Number.isFinite(qty) && qty > 0) {
offsetMinutes = Math.round(qty * (isHr ? 60 : 1));
const clk = addMinutesToClock(nowDate, offsetMinutes);
timeStr = clk.timeStr;
timePhrase = hit.matchedText;
if (!dueDate && !skip('dueDate')) {
dueDate = clk.dateKey;
duePhrase = hit.matchedText;
}
rest = hit.rest;
}
}
}
if (!offsetMinutes && !skip('time')) {
const enMinPreRe = new RegExp(
`(?:^|\\s)(in|after|within)\\s+(${EN_NUM_SEQ})\\s*(hrs?|hours?|mins?|minutes?|m|h)(?=\\s|$|[.,;!?])`,
'i'
);
const hit = stripFirst(rest, enMinPreRe, '(?:due|at|before|by)');
if (hit) {
const qty = parseEnNumber(hit.match[2]);
const isHr = /^h/i.test(hit.match[3]);
if (Number.isFinite(qty) && qty > 0) {
offsetMinutes = Math.round(qty * (isHr ? 60 : 1));
const clk = addMinutesToClock(nowDate, offsetMinutes);
timeStr = clk.timeStr;
timePhrase = hit.matchedText;
if (!dueDate && !skip('dueDate')) {
dueDate = clk.dateKey;
duePhrase = hit.matchedText;
}
rest = hit.rest;
}
}
}
if (!offsetMinutes && !skip('time')) {
const zhMinOffsetRe = new RegExp(`(?:过|再过)?(${ZH_NUM_SEQ})(个)?(分钟|分|小时|钟头|刻钟)(?:之后|以后|后)`);
const hit = stripFirst(rest, zhMinOffsetRe);
if (hit) {
const qty = parseZhNumber(hit.match[1]);
const unitTxt = hit.match[3];
const mult = (unitTxt === '小时' || unitTxt === '钟头') ? 60 : unitTxt === '刻钟' ? 15 : 1;
if (Number.isFinite(qty) && qty > 0) {
offsetMinutes = Math.round(qty * mult);
const clk = addMinutesToClock(nowDate, offsetMinutes);
timeStr = clk.timeStr;
timePhrase = hit.matchedText;
if (!dueDate && !skip('dueDate')) {
dueDate = clk.dateKey;
duePhrase = hit.matchedText;
}
rest = hit.rest;
}
}
}
if (!offsetMinutes && !skip('time')) {
const zhGuoMinRe = new RegExp(`(?:过|再过)(${ZH_NUM_SEQ})(个)?(分钟|分|小时|钟头|刻钟)`);
const hit = stripFirst(rest, zhGuoMinRe);
if (hit) {
const qty = parseZhNumber(hit.match[1]);
const unitTxt = hit.match[3];
const mult = (unitTxt === '小时' || unitTxt === '钟头') ? 60 : unitTxt === '刻钟' ? 15 : 1;
if (Number.isFinite(qty) && qty > 0) {
offsetMinutes = Math.round(qty * mult);
const clk = addMinutesToClock(nowDate, offsetMinutes);
timeStr = clk.timeStr;
timePhrase = hit.matchedText;
if (!dueDate && !skip('dueDate')) {
dueDate = clk.dateKey;
duePhrase = hit.matchedText;
}
rest = hit.rest;
}
}
}
if (!dueDate && !skip('dueDate')) {
const enAnchorRes = [
{ re: /(?:^|\s)(?:the\s+)?day\s+after\s+tomorrow(?=\s|$|[.,;!?])/i, fn: () => addCalendarDays(baseDay, 2) },
{ re: /(?:^|\s)overmorrow(?=\s|$|[.,;!?])/i, fn: () => addCalendarDays(baseDay, 2) },
{ re: /(?:^|\s)(?:the\s+)?week\s+after\s+next(?=\s|$|[.,;!?])/i, fn: () => addCalendarDays(baseDay, 7 - mondayIndexOf(baseDay) + 7) },
{ re: /(?:^|\s)(?:the\s+)?month\s+after\s+next(?=\s|$|[.,;!?])/i, fn: () => {
const d2 = addCalendarMonths(formatDateKey(baseParts.year, baseParts.month, 1), 2);
return `${d2.slice(0, 7)}-01`;
} },
{ re: /(?:^|\s)(?:the\s+)?year\s+after\s+next(?=\s|$|[.,;!?])/i, fn: () => formatDateKey(baseParts.year + 2, 1, 1) },
{ re: /(?:^|\s)(?:by\s+the\s+|at\s+the\s+)?end\s+of\s+next\s+month(?=\s|$|[.,;!?])/i, fn: () => {
const nx = addCalendarMonths(formatDateKey(baseParts.year, baseParts.month, 1), 1);
const nxP = parseDateKeyParts(nx);
return endOfMonthKey(nxP.year, nxP.month);
} },
{ re: /(?:^|\s)(?:at\s+the\s+|by\s+the\s+)?(?:start|beginning)\s+of\s+next\s+month(?=\s|$|[.,;!?])/i, fn: () => addCalendarMonths(formatDateKey(baseParts.year, baseParts.month, 1), 1) },
{ re: /(?:^|\s)(?:by\s+the\s+|at\s+the\s+)?(?:end\s+of\s+(?:the\s+|this\s+)?month|eom)(?=\s|$|[.,;!?])/i, fn: () => endOfMonthKey(baseParts.year, baseParts.month) },
{ re: /(?:^|\s)(?:by\s+the\s+|at\s+the\s+)?(?:end\s+of\s+(?:the\s+|this\s+)?week|eow)(?=\s|$|[.,;!?])/i, fn: () => {
const dow = mondayIndexOf(baseDay);
return addCalendarDays(baseDay, dow <= 4 ? (4 - dow) : (11 - dow));
} },
{ re: /(?:^|\s)(?:by\s+the\s+|at\s+the\s+)?(?:end\s+of\s+(?:the\s+|this\s+)?year|eoy)(?=\s|$|[.,;!?])/i, fn: () => formatDateKey(baseParts.year, 12, 31) },
{ re: /(?:^|\s)(?:at\s+the\s+)?(?:start|beginning)\s+of\s+next\s+year(?=\s|$|[.,;!?])/i, fn: () => formatDateKey(baseParts.year + 1, 1, 1) },
{ re: /(?:^|\s)next\s+semester|next\s+term(?=\s|$|[.,;!?])/i, fn: () => (baseParts.month <= 6 ? formatDateKey(baseParts.year, 9, 1) : formatDateKey(baseParts.year + 1, 2, 1)) },
{ re: /(?:^|\s)next\s+weekend(?=\s|$|[.,;!?])/i, fn: () => nextWeekdayKey(baseDay, 5, true) },
{ re: /(?:^|\s)(?:this\s+)?(?:weekend|wknd)(?=\s|$|[.,;!?])/i, fn: () => {
const dow = mondayIndexOf(baseDay);
return addCalendarDays(baseDay, (5 - dow + 7) % 7 || 7);
} },
{ re: /(?:^|\s)next\s+week(?=\s|$|[.,;!?])/i, fn: () => addCalendarDays(baseDay, 7 - mondayIndexOf(baseDay)) },
{ re: /(?:^|\s)this\s+week(?=\s|$|[.,;!?])/i, fn: () => {
const dow = mondayIndexOf(baseDay);
return dow <= 4 ? addCalendarDays(baseDay, 4 - dow) : baseDay;
} },
{ re: /(?:^|\s)next\s+month(?=\s|$|[.,;!?])/i, fn: () => addCalendarMonths(formatDateKey(baseParts.year, baseParts.month, 1), 1) },
{ re: /(?:^|\s)next\s+year(?=\s|$|[.,;!?])/i, fn: () => formatDateKey(baseParts.year + 1, 1, 1) },
{ re: /(?:^|\s)(?:today|tod|tonight)(?=\s|$|[.,;!?])/i, fn: (mText) => {
if (/tonight/i.test(mText) && !impliedTimeStr) {
impliedTimeStr = DAYPART_TIMES.tonight;
impliedEvening = true;
}
return baseDay;
} },
{ re: /(?:^|\s)(?:tomorrow|tmrw|tmw)(?=\s|$|[.,;!?])/i, fn: () => addCalendarDays(baseDay, 1) },
{ re: /(?:^|\s)yesterday(?=\s|$|[.,;!?])/i, fn: () => addCalendarDays(baseDay, -1) }
];
for (const rule of enAnchorRes) {
const hit = stripFirst(rest, rule.re);
if (hit) {
dueDate = rule.fn(hit.matchedText);
duePhrase = hit.matchedText;
rest = hit.rest;
break;
}
}
}
if (!dueDate && !skip('dueDate')) {
const zhAnchorRes = [
{ re: /大后天/, fn: () => addCalendarDays(baseDay, 3) },
{ re: /后天/, fn: () => addCalendarDays(baseDay, 2) },
{ re: /明早/, fn: () => { impliedTimeStr = '08:00'; return addCalendarDays(baseDay, 1); } },
{ re: /明晚/, fn: () => { impliedTimeStr = '20:00'; impliedEvening = true; return addCalendarDays(baseDay, 1); } },
{ re: /(?:明天|明日)/, fn: () => addCalendarDays(baseDay, 1) },
{ re: /今早/, fn: () => { impliedTimeStr = '08:00'; return baseDay; } },
{ re: /今晚/, fn: () => { impliedTimeStr = '20:00'; impliedEvening = true; return baseDay; } },
{ re: /(?:今天|今日)/, fn: () => baseDay },
{ re: /(?:昨天|昨日)/, fn: () => addCalendarDays(baseDay, -1) },
{ re: /大后年/, fn: () => formatDateKey(baseParts.year + 3, 1, 1) },
{ re: /后年/, fn: () => formatDateKey(baseParts.year + 2, 1, 1) },
{ re: /明年初/, fn: () => formatDateKey(baseParts.year + 1, 1, 1) },
{ re: /明年/, fn: () => formatDateKey(baseParts.year + 1, 1, 1) },
{ re: /(?:今年底|年底)/, fn: () => formatDateKey(baseParts.year, 12, 31) },
{ re: /下下个月/, fn: () => addCalendarMonths(formatDateKey(baseParts.year, baseParts.month, 1), 2) },
{ re: /下月底/, fn: () => {
const nx = addCalendarMonths(formatDateKey(baseParts.year, baseParts.month, 1), 1);
const nxP = parseDateKeyParts(nx);
return endOfMonthKey(nxP.year, nxP.month);
} },
{ re: /下月初/, fn: () => addCalendarMonths(formatDateKey(baseParts.year, baseParts.month, 1), 1) },
{ re: /(?:本月底|这个月底|月底)/, fn: () => endOfMonthKey(baseParts.year, baseParts.month) },
{ re: /(?:下个月|下月)/, fn: () => addCalendarMonths(formatDateKey(baseParts.year, baseParts.month, 1), 1) },
{ re: /下学期/, fn: () => (baseParts.month <= 6 ? formatDateKey(baseParts.year, 9, 1) : formatDateKey(baseParts.year + 1, 2, 1)) },
{ re: /下下周/, fn: () => addCalendarDays(baseDay, 7 - mondayIndexOf(baseDay) + 7) },
{ re: /下周末/, fn: () => nextWeekdayKey(baseDay, 5, true) },
{ re: /(?:本周末|这周末|周末)/, fn: () => {
const dow = mondayIndexOf(baseDay);
return addCalendarDays(baseDay, (5 - dow + 7) % 7 || 7);
} },
{ re: /(?:本周五底|本周底)/, fn: () => {
const dow = mondayIndexOf(baseDay);
return addCalendarDays(baseDay, dow <= 4 ? (4 - dow) : (11 - dow));
} }
];
for (const rule of zhAnchorRes) {
const hit = stripFirst(rest, rule.re);
if (hit) {
dueDate = rule.fn();
duePhrase = hit.matchedText;
rest = hit.rest;
break;
}
}
}
if (!dueDate && !skip('dueDate')) {
const zhWdRe = /(下周|下星期|下礼拜|本周|这周|周|星期|礼拜)([一二三四五六日天七])/;
const hit = stripFirst(rest, zhWdRe);
if (hit) {
const targetDow = ZH_WEEKDAYS[hit.match[2]];
if (targetDow !== undefined) {
const isNext = hit.match[1].startsWith('下');
dueDate = nextWeekdayKey(baseDay, targetDow, isNext);
duePhrase = hit.matchedText;
rest = hit.rest;
}
}
}
if (!dueDate && !skip('dueDate')) {
const zhNextWeekHit = stripFirst(rest, /(?:下周|下星期|下礼拜)/);
if (zhNextWeekHit) {
dueDate = addCalendarDays(baseDay, 7 - mondayIndexOf(baseDay));
duePhrase = zhNextWeekHit.matchedText;
rest = zhNextWeekHit.rest;
}
}
if (!dueDate && !skip('dueDate')) {
const enWdRe = new RegExp(`(?:^|\\s)(?:(next|this|coming)\\s+)?(${WEEKDAY_PAT})(?=\\s|$|[.,;!?])`, 'i');
const hit = stripFirst(rest, enWdRe);
if (hit) {
const targetDow = EN_WEEKDAYS[hit.match[2].toLowerCase()];
const mod = (hit.match[1] || '').toLowerCase();
dueDate = nextWeekdayKey(baseDay, targetDow, mod === 'next');
duePhrase = hit.matchedText;
rest = hit.rest;
}
}
if (!dueDate && !skip('dueDate')) {
const zhMdRe = /(\d{1,2})\s*月\s*(\d{1,2})\s*[日号]/;
const hit = stripFirst(rest, zhMdRe);
if (hit) {
const m = parseInt(hit.match[1], 10);
const d = parseInt(hit.match[2], 10);
if (m >= 1 && m <= 12 && d >= 1 && d <= 31) {
dueDate = nextOccurrenceOfMonthDay(baseDay, m, d);
duePhrase = hit.matchedText;
rest = hit.rest;
}
}
}
if (!dueDate && !skip('dueDate')) {
const enMdRe = new RegExp(`(?:^|\\s)(${MONTH_PAT})\\.?\\s+(${EN_ORD_PAT})(?=\\s|$|[.,;!?])`, 'i');
const hit = stripFirst(rest, enMdRe);
if (hit) {
const m = EN_MONTHS[hit.match[1].toLowerCase()];
const d = parseOrdOrDay(hit.match[2]);
if (m && d >= 1 && d <= 31) {
dueDate = nextOccurrenceOfMonthDay(baseDay, m, d);
duePhrase = hit.matchedText;
rest = hit.rest;
}
}
}
if (!dueDate && !skip('dueDate')) {
const enDmRe = new RegExp(`(?:^|\\s)(${EN_ORD_PAT})\\s+(?:of\\s+)?(${MONTH_PAT})\\.?(?=\\s|$|[.,;!?])`, 'i');
const hit = stripFirst(rest, enDmRe);
if (hit) {
const d = parseOrdOrDay(hit.match[1]);
const m = EN_MONTHS[hit.match[2].toLowerCase()];
if (m && d >= 1 && d <= 31) {
dueDate = nextOccurrenceOfMonthDay(baseDay, m, d);
duePhrase = hit.matchedText;
rest = hit.rest;
}
}
}
if (!dueDate && !skip('dueDate')) {
const slashRe = /(?:^|\s)(\d{1,2})\/(\d{1,2})(?=\s|$|[.,;!?])/g;
let sm;
while ((sm = slashRe.exec(rest)) !== null) {
const m = parseInt(sm[1], 10);
const d = parseInt(sm[2], 10);
if (m < 1 || m > 12 || d < 1 || d > 31) continue;
const leadLen = (sm[0].match(/^\s+/) || [''])[0].length;
const matchStart = sm.index + leadLen;
const matchEnd = sm.index + sm[0].length;
const preCtx = rest.slice(0, matchStart);
const postCtx = rest.slice(matchEnd);
const isNonDatePre = /(?:^|\s)(?:fraction|score|got|page|p\.?|ch(?:apter)?|problem|prob|q\.?|#)\s*$/i.test(preCtx) || /(?:题|页|分之|第)\s*$/.test(preCtx);
const isNonDatePost = /^\s*(?:fraction|ratio|of|score|points?|pts?|正确|分之)\b/i.test(postCtx);
if (isNonDatePre || isNonDatePost) continue;
dueDate = nextOccurrenceOfMonthDay(baseDay, m, d);
duePhrase = rest.slice(matchStart, matchEnd).trim();
const cleanBefore = preCtx.replace(/(?:^|\s)(?:due\s+(?:on|by|at|in)?|due|by|on|at|before|until|within)\s*$/i, ' ').replace(/(在|于|将于)\s*$/, '');
rest = `${cleanBefore} ${postCtx}`.replace(/\s+/g, ' ').trim();
break;
}
}
if (!dueDate && !skip('dueDate')) {
for (const hol of HOLIDAY_ANCHORS) {
const hit = stripFirst(rest, hol.re);
if (hit) {
dueDate = nextOccurrenceOfMonthDay(baseDay, hol.month, hol.day);
duePhrase = hit.matchedText;
rest = hit.rest;
break;
}
}
}
if (!timeStr && !skip('time')) {
const zhClockRe = new RegExp(
`(凌晨|早上|早晨|上午|中午|下午|傍晚|晚上|今晚|明晚|明早)?(\\d{1,2}|[零一二两三四五六七八九十]{1,3})[点时](半|一刻|三刻|(\\d{1,2}|[零一二三四五六七八九十]{1,3})分?)?`
);
const hit = stripFirst(rest, zhClockRe);
if (hit) {
const period = hit.match[1] || '';
let hr = Math.round(parseZhNumber(hit.match[2]));
let min = 0;
const tail = hit.match[3] || '';
if (tail === '半') min = 30;
else if (tail === '一刻') min = 15;
else if (tail === '三刻') min = 45;
else if (hit.match[4]) min = Math.round(parseZhNumber(hit.match[4]) || 0);
if ((period === '下午' || period === '傍晚' || period === '晚上' || period === '今晚' || period === '明晚' || (!period && impliedEvening)) && hr >= 1 && hr <= 11) {
hr += 12;
} else if (period === '中午' && hr >= 1 && hr <= 10) {
hr += 12;
}
if (hr >= 0 && hr <= 23 && min >= 0 && min <= 59) {
timeStr = `${pad2Str(hr)}:${pad2Str(min)}`;
timePhrase = hit.matchedText;
if (period === '明早' || period === '明晚') {
if (!dueDate && !skip('dueDate')) {
dueDate = addCalendarDays(baseDay, 1);
duePhrase = period;
}
}
rest = hit.rest;
}
}
}
if (!timeStr && !skip('time')) {
const colonRe = /(?:^|\s)(\d{1,2}):(\d{2})(?:\s*(am|pm))?(?=\s|$|[.,;!?])/i;
const hit = stripFirst(rest, colonRe, '(?:at|by|around|before)');
if (hit) {
let hr = parseInt(hit.match[1], 10);
const min = parseInt(hit.match[2], 10);
const mer = (hit.match[3] || '').toLowerCase();
if (mer === 'pm' && hr >= 1 && hr <= 11) hr += 12;
else if (mer === 'am' && hr === 12) hr = 0;
if (hr >= 0 && hr <= 23 && min >= 0 && min <= 59) {
timeStr = `${pad2Str(hr)}:${pad2Str(min)}`;
timePhrase = hit.matchedText;
rest = hit.rest;
}
}
}
if (!timeStr && !skip('time')) {
const ampmRe = /(?:^|\s)(\d{1,2})\s*(am|pm)(?=\s|$|[.,;!?])/i;
const hit = stripFirst(rest, ampmRe, '(?:at|by|around|before)');
if (hit) {
let hr = parseInt(hit.match[1], 10);
const mer = hit.match[2].toLowerCase();
if (mer === 'pm' && hr >= 1 && hr <= 11) hr += 12;
else if (mer === 'am' && hr === 12) hr = 0;
if (hr >= 0 && hr <= 23) {
timeStr = `${pad2Str(hr)}:00`;
timePhrase = hit.matchedText;
rest = hit.rest;
}
}
}
if (!timeStr && !skip('time')) {
const pastToRe = /(?:^|\s)(half\s+past|quarter\s+past|quarter\s+to)\s+(\d{1,2}|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)(?:\s*(am|pm))?(?=\s|$|[.,;!?])/i;
const hit = stripFirst(rest, pastToRe, '(?:at|by|around)');
if (hit) {
const kind = hit.match[1].toLowerCase().replace(/\s+/g, ' ');
let hr = Math.round(parseEnNumber(hit.match[2]) || 0);
let min = kind === 'half past' ? 30 : 15;
if (kind === 'quarter to') {
hr = hr === 1 ? 12 : hr - 1;
min = 45;
}
const mer = (hit.match[3] || '').toLowerCase();
if (mer === 'pm' && hr >= 1 && hr <= 11) hr += 12;
else if (mer === 'am' && hr === 12) hr = 0;
if (hr >= 0 && hr <= 23) {
timeStr = `${pad2Str(hr)}:${pad2Str(min)}`;
timePhrase = hit.matchedText;
rest = hit.rest;
}
}
}
if (!timeStr && !skip('time')) {
const oclockRe = /(?:^|\s)(?:at\s+)?(\d{1,2})\s*o'?clock(?=\s|$|[.,;!?])/i;
const hit = stripFirst(rest, oclockRe);
if (hit) {
const hr = parseInt(hit.match[1], 10);
if (hr >= 0 && hr <= 23) {
timeStr = `${pad2Str(hr)}:00`;
timePhrase = hit.matchedText;
rest = hit.rest;
}
}
}
if (!timeStr && !skip('time')) {
const specialClockRe = /(?:^|\s)(at\s+)?(noon|midday|midnight)(?=\s|$|[.,;!?])/i;
const hit = stripFirst(rest, specialClockRe);
if (hit) {
timeStr = hit.match[2].toLowerCase() === 'midnight' ? '00:00' : '12:00';
timePhrase = hit.matchedText;
rest = hit.rest;
}
}
if (!timeStr && !skip('time') && impliedTimeStr) {
timeStr = impliedTimeStr;
}
let rawDurMins = 0;
let durIsPomodoro = false;
let durHasCue = false;
const detectDurationCueBefore = (beforeText) => {
const tail = String(beforeText || '').trim();
return /(?:^|\s)(?:for|takes?|taking|about|around|approx(?:imately)?|estimated?|est\.?|spend(?:ing)?|lasts?|duration)$/i.test(tail)
|| /(用时|耗时|预计|大概|大约|大约需要|需要|持续)$/.test(tail);
};
if (!skip('duration')) {
{
const compEnRe = /(?:^|\s)(?:for\s+)?(\d+(?:\.\d+)?)\s*(?:h|hr|hrs|hours?)\s*(?:and\s+)?(\d+)\s*(?:m|min|mins|minutes?)(?=\s|$|[.,;!?])/i;
const hit = stripFirst(rest, compEnRe, '(?:for|takes?|about|around|est(?:imated)?)');
if (hit) {
rawDurMins = Math.round(parseFloat(hit.match[1]) * 60 + parseInt(hit.match[2], 10));
durationPhrase = hit.matchedText;
durHasCue = /^for\s/i.test(hit.matchedText) || detectDurationCueBefore(hit.before);
rest = hit.rest;
}
}
if (!rawDurMins) {
const compZhRe = /(\d+(?:\.\d+)?)\s*小时\s*(\d{1,2})\s*分(?:钟)?/;
const hit = stripFirst(rest, compZhRe);
if (hit) {
rawDurMins = Math.round(parseFloat(hit.match[1]) * 60 + parseInt(hit.match[2], 10));
durationPhrase = hit.matchedText;
durHasCue = detectDurationCueBefore(hit.before);
rest = hit.rest;
}
}
if (!rawDurMins) {
const lowerRest = rest.toLowerCase();
for (const entry of DURATION_PHRASES) {
const idx = lowerRest.indexOf(entry.key);
if (idx < 0) continue;
const isAscii = /^[a-z0-9]/i.test(entry.key);
if (isAscii) {
const prevCh = idx > 0 ? lowerRest[idx - 1] : ' ';
const nextCh = idx + entry.key.length < lowerRest.length ? lowerRest[idx + entry.key.length] : ' ';
if (/[a-z0-9]/i.test(prevCh) || /[a-z0-9]/i.test(nextCh)) continue;
}
const exactRe = new RegExp(
`${isAscii ? '(?:^|\\s)(for\\s+)?' : ''}${escapeRegex(entry.key)}${isAscii ? '(?=\\s|$|[.,;!?])' : ''}`,
'i'
);
const hit = stripFirst(rest, exactRe, '(?:for|takes?|about|around|est(?:imated)?)');
if (hit) {
rawDurMins = entry.minutes;
durationPhrase = hit.matchedText;
durIsPomodoro = entry.pomodoro;
durHasCue = /^for\s/i.test(hit.matchedText) || detectDurationCueBefore(hit.before);
rest = hit.rest;
break;
}
}
}
if (!rawDurMins) {
const spelledEnRe = new RegExp(
`(?:^|\\s)(for\\s+)?(${EN_NUM_SEQ})[-\\s]+(hrs?|hours?|mins?|minutes?)(?=\\s|$|[.,;!?])`,
'i'
);
const hit = stripFirst(rest, spelledEnRe, '(?:for|takes?|about|around|est(?:imated)?)');
if (hit) {
const qty = parseEnNumber(hit.match[2]);
const unitStr = hit.match[3];
const isHr = /^h/i.test(unitStr);
if (Number.isFinite(qty) && qty > 0) {
rawDurMins = Math.round(qty * (isHr ? 60 : 1));
durationPhrase = hit.matchedText;
durHasCue = Boolean(hit.match[1]) || /-/.test(hit.matchedText) || detectDurationCueBefore(hit.before);
rest = hit.rest;
}
}
}
if (!rawDurMins) {
const zhDurRe = /(^|\s|[^\x00-\x7f])(\d+(?:\.\d+)?)\s*(小时|个小时|钟头|分钟|分|个?番茄钟?)(?=\s|$|[^\x00-\x7f]|[.,;!?])/;
const m = zhDurRe.exec(rest);
if (m) {
const lead = m[1] || '';
const startIdx = m.index + lead.length;
const matchedText = rest.slice(startIdx, m.index + m[0].length).trim();
const qty = parseFloat(m[2]);
const unitTxt = m[3];
const beforeText = rest.slice(0, startIdx);
const afterText = rest.slice(m.index + m[0].length);
if (Number.isFinite(qty) && qty > 0) {
const isHr = unitTxt.includes('小时') || unitTxt === '钟头';
const isPomo = unitTxt.includes('番茄');
rawDurMins = Math.round(qty * (isHr ? 60 : isPomo ? 25 : 1));
durationPhrase = matchedText;
durIsPomodoro = isPomo;
durHasCue = detectDurationCueBefore(beforeText);
rest = `${beforeText.replace(/(用时|耗时|预计|大概|大约|需要|持续)\s*$/, '')} ${afterText}`.replace(/\s+/g, ' ').trim();
}
}
}
if (!rawDurMins && !offsetMinutes) {
const asciiDurRe = /(?:^|\s|[^\x00-\x7f])(for\s+)?(\d+(?:\.\d+)?)(?:-|\s*)(h|hr|hrs|hour|hours|m|min|mins|minute|minutes|pomo)(?=\s|$|[.,;!?]|[^\x00-\x7f])/i;
const hit = stripFirst(rest, asciiDurRe, '(?:for|takes?|taking|about|around|est(?:imated)?)');
if (hit) {
const qty = parseFloat(hit.match[2]);
const unitStr = hit.match[3].toLowerCase();
if (Number.isFinite(qty) && qty > 0) {
const isHr = unitStr.startsWith('h');
const isPomo = unitStr === 'pomo';
rawDurMins = Math.round(qty * (isHr ? 60 : isPomo ? 25 : 1));
durationPhrase = hit.matchedText;
durIsPomodoro = isPomo;
durHasCue = Boolean(hit.match[1]) || /-/.test(hit.matchedText) || detectDurationCueBefore(hit.before);
rest = hit.rest;
}
}
}
if (rawDurMins > 0 && !offsetMinutes) {
const clampedDur = Math.max(5, Math.min(480, rawDurMins));
const isAmbiguousBareSpan = !durHasCue && !dueDate && !timeStr && !durIsPomodoro;
if (isAmbiguousBareSpan) {
const laterClk = addMinutesToClock(nowDate, rawDurMins);
ambiguity = {
kind: 'duration_or_later',
rawPhrase: durationPhrase,
minutes: rawDurMins,
resolvedLaterTime: laterClk.timeStr,
resolvedLaterDate: laterClk.dateKey,
defaultChoice: 'duration',
resolved: opts.disambigChoice === 'later'
? 'later'
: (opts.disambigChoice === 'duration' ? 'duration' : '')
};
if (opts.disambigChoice === 'later') {
if (!skip('time')) {
timeStr = laterClk.timeStr;
timePhrase = durationPhrase;
}
if (!skip('dueDate')) {
dueDate = laterClk.dateKey;
duePhrase = durationPhrase;
}
estMinutes = 0;
durationPhrase = '';
} else {
estMinutes = clampedDur;
}
} else {
estMinutes = clampedDur;
}
}
}
if (!skip('priority')) {
const explicitPriHit = stripFirst(rest, /(?:^|\s)(!!|!high|!urgent|!重要|!紧急|!low|!)(?=\s|$|[.,;!?])/i);
if (explicitPriHit) {
const tok = explicitPriHit.match[1].toLowerCase();
priorityPhrase = explicitPriHit.matchedText;
if (tok === '!low') {
priority = 'low';
hwPriority = 'low';
} else if (tok === '!') {
priority = 'high';
hwPriority = 'i';
} else {
priority = 'high';
hwPriority = 'ui';
}
rest = explicitPriHit.rest;
}
}
if (!priority && !skip('priority')) {
const natUrgRe = /(?:^|\s)(?:super\s+important|high\s+priority|top\s+priority|critical|urgent|asap)(?=\s|$|[.,;!?])/i;
const urgHit = stripFirst(rest, natUrgRe);
if (urgHit) {
priority = 'high';
hwPriority = 'ui';
priorityPhrase = urgHit.matchedText;
rest = urgHit.rest;
}
}
if (!priority && !skip('priority')) {
const zhUrgHit = stripFirst(rest, /(十万火急|非常紧急|超级急|很急|加急|紧急|极其重要|非常重要)/);
if (zhUrgHit) {
priority = 'high';
hwPriority = 'ui';
priorityPhrase = zhUrgHit.matchedText;
rest = zhUrgHit.rest;
}
}
if (!priority && !skip('priority')) {
const lowHit = stripFirst(rest, /(?:^|\s)(?:low\s+priority|no\s+rush|whenever)(?=\s|$|[.,;!?])/i);
if (lowHit) {
priority = 'low';
hwPriority = 'low';
priorityPhrase = lowHit.matchedText;
rest = lowHit.rest;
} else {
const zhLowHit = stripFirst(rest, /(不急|有空再做|低优先级)/);
if (zhLowHit) {
priority = 'low';
hwPriority = 'low';
priorityPhrase = zhLowHit.matchedText;
rest = zhLowHit.rest;
}
}
}
rest = rest.replace(/^[,.\-—:\s]+|[,.\s]+$/g, '').replace(/\s+/g, ' ').trim();
if (maskedLiterals.length) {
rest = rest.replace(/\uE001(\d+)\uE002/g, (_, idx) => maskedLiterals[Number(idx)] ?? '');
}
return {
dueDate,
duePhrase,
timeStr,
timePhrase,
estMinutes,
durationPhrase,
offsetMinutes,
priority,
hwPriority,
priorityPhrase,
ambiguity,
repeat,
repeatDays,
repeatPhrase,
rest
};
}
Object.defineProperty(__exp, "parseTemporalEntities", { enumerable: true, get: () => parseTemporalEntities });
});
__def("nlp/feature-extractor.js", function(__req, __exp) {
const HASH_DIM = 512;
const STRUCT_DIM = 16;
const INPUT_DIM = HASH_DIM + STRUCT_DIM;
const HIDDEN_DIM = 24;
const INTENTS = ['homework', 'todo', 'note', 'alarm', 'event'];
const TAGS = [
'exam', 'quiz', 'lab', 'essay', 'reading', 'project',
'worksheet', 'review', 'meeting', 'reminder', 'idea', 'formula'
];
const PRIORITIES = ['normal', 'important', 'urgent'];
function fnv1a32(str) {
let hash = 2166136261;
for (let i = 0; i < str.length; i++) {
hash ^= str.charCodeAt(i);
hash = Math.imul(hash, 16777619);
}
return hash >>> 0;
}
function addHashedToken(vec, featKey, weight) {
const h = fnv1a32(featKey);
const bucket = h & (HASH_DIM - 1);
const sign = (h & 512) ? 1 : -1;
vec[bucket] += sign * weight;
}
function stemEnToken(tok) {
if (tok.length > 5 && tok.endsWith('ing')) return tok.slice(0, -3);
if (tok.length > 4 && tok.endsWith('ed')) return tok.slice(0, -2);
if (tok.length > 4 && tok.endsWith('es')) return tok.slice(0, -2);
if (tok.length > 3 && tok.endsWith('s') && !tok.endsWith('ss')) return tok.slice(0, -1);
return tok;
}
function computeStructuralMeta(rawText, hints = {}) {
const txt = String(rawText || '');
const lower = txt.toLowerCase();
const cjk = txt.replace(/\s+/g, '');
return {
hasDate: Boolean(hints.hasDate),
hasTime: Boolean(hints.hasTime),
hasDuration: Boolean(hints.hasDuration),
hasSubject: Boolean(hints.hasSubject),
hasExplicitTag: Boolean(hints.hasExplicitTag || /#[a-zA-Z0-9_\u4e00-\u9fff]+/.test(txt)),
hasUrgent: Boolean(hints.hasUrgent || /!!|!high|!urgent|\b(?:urgent|asap|critical)\b|很急|紧急|加急|十万火急/i.test(txt)),
hasImportant: Boolean(hints.hasImportant || /(?:^|\s)!(?=\s|$)|!重要|\bimportant\b|重要/i.test(txt)),
hasFormulaSym: Boolean(/[=≈^→±√∫∑Δ]|\\frac|\b(?:formula|equation|theorem|law|relates|sin|cos|tan|theta)\b|公式|定理|方程|推导/i.test(lower)),
hasMarkdownOrBullet: Boolean(/(?:^|\n)\s*[-*#`>]\s/.test(txt) || /[`*]/.test(txt)),
isMultiline: txt.includes('\n'),
isLongText: txt.length > 48 || cjk.length > 26,
hasQuestion: /[?？]|\b(?:what is|how does|why does|explain)\b|为什么|什么是|怎么/i.test(lower),
hasExamCue: Boolean(hints.hasExamCue || /\b(?:exam|quiz|test|midterm|final|icta|mock|sat|ap)\b|考试|测验|小测|大考|期中|期末/i.test(lower)),
hasAlarmCue: Boolean(hints.hasAlarmCue || /\b(?:alarm|wake me|wake up|bell|remind me|timer|snooze)\b|闹钟|提醒我|叫醒|铃声/i.test(lower)),
hasEventCue: Boolean(hints.hasEventCue || /\b(?:meeting|club|practice|rehearsal|seminar|lecture|appointment|interview|showcase|concert|dinner|party|match|game)\b|日程|会议|社团|排练|讲座|面谈|面试|比赛|聚餐|活动/i.test(lower)),
hasNoteCue: Boolean(hints.hasNoteCue || /\b(?:note|notes|summary|takeaway|concept|definition|principle|idea|thoughts|remember that)\b|笔记|总结|要点|错题|心得|灵感|概念|原理/i.test(lower))
};
}
function extractSparseFeatures(rawText, hints = {}) {
const vec = new Float32Array(INPUT_DIM);
const txt = String(rawText || '').trim();
const lower = txt.toLowerCase();
const meta = computeStructuralMeta(txt, hints);
const words = lower.match(/[a-z0-9#]+/g) || [];
const stemmed = [];
for (let i = 0; i < words.length; i++) {
const w = words[i];
const st = stemEnToken(w);
stemmed.push(st);
addHashedToken(vec, `w:${w}`, 1.25);
if (st !== w) addHashedToken(vec, `s:${st}`, 0.9);
const padded = `<${w}>`;
for (let j = 0; j + 3 <= padded.length; j++) {
addHashedToken(vec, `c3:${padded.slice(j, j + 3)}`, 0.45);
if (j + 4 <= padded.length) {
addHashedToken(vec, `c4:${padded.slice(j, j + 4)}`, 0.4);
}
}
if (i > 0) {
addHashedToken(vec, `bg:${stemmed[i - 1]}_${st}`, 0.95);
}
}
const cjkChars = txt.match(/[\u4e00-\u9fff]/g) || [];
for (let i = 0; i < cjkChars.length; i++) {
addHashedToken(vec, `zh1:${cjkChars[i]}`, 1.0);
if (i + 1 < cjkChars.length) {
addHashedToken(vec, `zh2:${cjkChars[i]}${cjkChars[i + 1]}`, 1.35);
}
}
let normSq = 0;
for (let i = 0; i < HASH_DIM; i++) normSq += vec[i] * vec[i];
if (normSq > 1e-8) {
const inv = 1 / Math.sqrt(normSq);
for (let i = 0; i < HASH_DIM; i++) vec[i] *= inv;
}
const s = HASH_DIM;
vec[s + 0] = meta.hasDate ? 1 : 0;
vec[s + 1] = meta.hasTime ? 1 : 0;
vec[s + 2] = meta.hasDuration ? 1 : 0;
vec[s + 3] = meta.hasSubject ? 1 : 0;
vec[s + 4] = meta.hasExplicitTag ? 1 : 0;
vec[s + 5] = meta.hasUrgent ? 1 : 0;
vec[s + 6] = meta.hasImportant ? 1 : 0;
vec[s + 7] = meta.hasFormulaSym ? 1 : 0;
vec[s + 8] = meta.hasMarkdownOrBullet ? 1 : 0;
vec[s + 9] = meta.isMultiline ? 1 : 0;
vec[s + 10] = meta.isLongText ? 1 : 0;
vec[s + 11] = meta.hasQuestion ? 1 : 0;
vec[s + 12] = meta.hasExamCue ? 1 : 0;
vec[s + 13] = meta.hasAlarmCue ? 1 : 0;
vec[s + 14] = meta.hasEventCue ? 1 : 0;
vec[s + 15] = meta.hasNoteCue ? 1 : 0;
return vec;
}
Object.defineProperty(__exp, "computeStructuralMeta", { enumerable: true, get: () => computeStructuralMeta });
Object.defineProperty(__exp, "extractSparseFeatures", { enumerable: true, get: () => extractSparseFeatures });
Object.defineProperty(__exp, "HASH_DIM", { enumerable: true, get: () => HASH_DIM });
Object.defineProperty(__exp, "STRUCT_DIM", { enumerable: true, get: () => STRUCT_DIM });
Object.defineProperty(__exp, "INPUT_DIM", { enumerable: true, get: () => INPUT_DIM });
Object.defineProperty(__exp, "HIDDEN_DIM", { enumerable: true, get: () => HIDDEN_DIM });
Object.defineProperty(__exp, "INTENTS", { enumerable: true, get: () => INTENTS });
Object.defineProperty(__exp, "TAGS", { enumerable: true, get: () => TAGS });
Object.defineProperty(__exp, "PRIORITIES", { enumerable: true, get: () => PRIORITIES });
});
__def("nlp/ai-model-weights.js", function(__req, __exp) {
const OMNIBAR_AI_WEIGHTS = {
"name": "Noema Micro-NLU v1 (Int8-MLP)",
"trainedAt": "2026-12-12",
"dims": [
528,
24,
5,
12,
3
],
"metrics": {
"samples": 672,
"valIntentAcc": 0.9806,
"valTagF1": 0.9109
},
"tensors": {
"W1": {
"scale": 0.0122211,
"b64": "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"
},
"b1": {
"scale": 0.0099163,
"b64": "fzwgDB5fIS4fKUozPjs8Q2r0NkUmKz08"
},
"W_int": {
"scale": 0.0120756,
"b64": "yOcfGR/FO+ZdM9kc8N/p69kA//H+59BjXRjNqtEwgTCpKR0G2uIwYekAIjr33r0pDejM9B8lWgE3EP/Or+vP6mwAyxz94BCWPfcMOdgg398UrvpvM/gsttEAl5v8I/yTsdkWKhyl1gmr0vKcLyQsBdkADgMvLkvR"
},
"b_int": {
"scale": 0.002086,
"b64": "s381/YE="
},
"W_tag": {
"scale": 0.0197445,
"b64": "jvLX6QnRD/nMB8Ps9wcv9wcC+srutcw5F/UvItqwNvje4BXmwbHaGN0BDMwoCMvwowb8L+fQs/M7DdwCI7P+X8n92AnysAb96tbd1R4b6u0GJrcUyrG2p8AAH9QyHEQZBi3LMtvnOeYy7LwzxSTF2K8AyRDnCbXwLN6z9RDj8TXr6yIEQRe0sJcAEgCkrsUwkMVZv+bu8OE57dfE5inruREBJyK+Er8S2+7nH+DBOuvEBvvV684YIQ8B98Ec98Ei7NAn0v2lvPW9u/GoLxIHgd4BEiP2CR/KIvECLMI7ta8ExiszGdT2WpIAqsEYLOK4Mcrd1sf1LRZA293cwPrhoTr+0w0BwynHpxLo2CUGORWrB/H42frhFC/95PnG8gG5"
},
"b_tag": {
"scale": 0.0030786,
"b64": "oIiRnpK3n4G3vce3"
},
"W_pri": {
"scale": 0.0103491,
"b64": "/mBQL9kUADXDNtQuf8vj0Hn8tFwMAizvGovILh3W6cwwtTObnhtsosYAQdbFGf4on9vRlja6OPAeBQsTtTG+dcH/Jbr9I7T6"
},
"b_pri": {
"scale": 0.0028079,
"b64": "PfeB"
}
}
};
Object.defineProperty(__exp, "OMNIBAR_AI_WEIGHTS", { enumerable: true, get: () => OMNIBAR_AI_WEIGHTS });
});
__def("nlp/ai-classifier.js", function(__req, __exp) {
const { HIDDEN_DIM, INPUT_DIM, INTENTS, PRIORITIES, TAGS, extractSparseFeatures } = __req("nlp/feature-extractor.js");
const { OMNIBAR_AI_WEIGHTS } = __req("nlp/ai-model-weights.js");
const B64_ALPHA = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
let cachedTensors = null;
function decodeInt8Base64(b64, scale) {
const clean = String(b64 || '').replace(/[^A-Za-z0-9+/=]/g, '');
const len = clean.length;
const pad = clean.endsWith('==') ? 2 : (clean.endsWith('=') ? 1 : 0);
const byteLen = Math.max(0, (len * 3) / 4 - pad);
const out = new Float32Array(byteLen);
let outIdx = 0;
for (let i = 0; i < len; i += 4) {
const c0 = B64_ALPHA.indexOf(clean[i]);
const c1 = B64_ALPHA.indexOf(clean[i + 1]);
const c2 = clean[i + 2] === '=' ? 0 : B64_ALPHA.indexOf(clean[i + 2]);
const c3 = clean[i + 3] === '=' ? 0 : B64_ALPHA.indexOf(clean[i + 3]);
const trip = (c0 << 18) | (c1 << 12) | (c2 << 6) | c3;
const bytes = [(trip >>> 16) & 255, (trip >>> 8) & 255, trip & 255];
for (let j = 0; j < 3 && outIdx < byteLen; j++) {
const signed = bytes[j] > 127 ? bytes[j] - 256 : bytes[j];
out[outIdx++] = signed * scale;
}
}
return out;
}
function getTensors() {
if (cachedTensors) return cachedTensors;
const tMap = OMNIBAR_AI_WEIGHTS.tensors;
cachedTensors = {
W1: decodeInt8Base64(tMap.W1.b64, tMap.W1.scale),
b1: decodeInt8Base64(tMap.b1.b64, tMap.b1.scale),
W_int: decodeInt8Base64(tMap.W_int.b64, tMap.W_int.scale),
b_int: decodeInt8Base64(tMap.b_int.b64, tMap.b_int.scale),
W_tag: decodeInt8Base64(tMap.W_tag.b64, tMap.W_tag.scale),
b_tag: decodeInt8Base64(tMap.b_tag.b64, tMap.b_tag.scale),
W_pri: decodeInt8Base64(tMap.W_pri.b64, tMap.W_pri.scale),
b_pri: decodeInt8Base64(tMap.b_pri.b64, tMap.b_pri.scale)
};
return cachedTensors;
}
function softmaxArray(logits) {
let maxVal = -Infinity;
for (let i = 0; i < logits.length; i++) if (logits[i] > maxVal) maxVal = logits[i];
const probs = new Float32Array(logits.length);
let sum = 0;
for (let i = 0; i < logits.length; i++) {
const val = Math.exp(logits[i] - maxVal);
probs[i] = val;
sum += val;
}
const denom = sum || 1;
for (let i = 0; i < logits.length; i++) probs[i] /= denom;
return probs;
}
function sigmoidScalar(v) {
return v >= 0 ? 1 / (1 + Math.exp(-v)) : Math.exp(v) / (1 + Math.exp(v));
}
function predictOmnibarAI(rawText, hints = {}) {
const x = extractSparseFeatures(rawText, hints);
const w = getTensors();
const hid = new Float32Array(HIDDEN_DIM);
for (let hi = 0; hi < HIDDEN_DIM; hi++) {
let acc = w.b1[hi];
const off = hi * INPUT_DIM;
for (let xi = 0; xi < INPUT_DIM; xi++) {
if (x[xi] !== 0) acc += w.W1[off + xi] * x[xi];
}
hid[hi] = acc > 0 ? acc : 0;
}
const intLogits = new Float32Array(INTENTS.length);
for (let k = 0; k < INTENTS.length; k++) {
let acc = w.b_int[k];
const off = k * HIDDEN_DIM;
for (let hi = 0; hi < HIDDEN_DIM; hi++) acc += w.W_int[off + hi] * hid[hi];
intLogits[k] = acc;
}
const intProbs = softmaxArray(intLogits);
const intentScores = {};
let bestIntentIdx = 0;
for (let k = 0; k < INTENTS.length; k++) {
intentScores[INTENTS[k]] = Number(intProbs[k].toFixed(4));
if (intProbs[k] > intProbs[bestIntentIdx]) bestIntentIdx = k;
}
const tagCandidates = [];
const tagScores = {};
for (let k = 0; k < TAGS.length; k++) {
let acc = w.b_tag[k];
const off = k * HIDDEN_DIM;
for (let hi = 0; hi < HIDDEN_DIM; hi++) acc += w.W_tag[off + hi] * hid[hi];
const prob = sigmoidScalar(acc);
tagScores[TAGS[k]] = Number(prob.toFixed(4));
if (prob >= 0.5) {
tagCandidates.push({ id: TAGS[k], prob });
}
}
tagCandidates.sort((a, b) => b.prob - a.prob);
const tags = tagCandidates.slice(0, 3);
const priLogits = new Float32Array(PRIORITIES.length);
for (let k = 0; k < PRIORITIES.length; k++) {
let acc = w.b_pri[k];
const off = k * HIDDEN_DIM;
for (let hi = 0; hi < HIDDEN_DIM; hi++) acc += w.W_pri[off + hi] * hid[hi];
priLogits[k] = acc;
}
const priProbs = softmaxArray(priLogits);
let bestPriIdx = 0;
for (let k = 1; k < PRIORITIES.length; k++) {
if (priProbs[k] > priProbs[bestPriIdx]) bestPriIdx = k;
}
return {
intent: INTENTS[bestIntentIdx],
confidence: Number(intProbs[bestIntentIdx].toFixed(4)),
intentScores,
tags,
tagScores,
priority: PRIORITIES[bestPriIdx],
priorityConfidence: Number(priProbs[bestPriIdx].toFixed(4)),
modelName: OMNIBAR_AI_WEIGHTS.name
};
}
Object.defineProperty(__exp, "predictOmnibarAI", { enumerable: true, get: () => predictOmnibarAI });
});
__def("nlp/omnibar-analyzer.js", function(__req, __exp) {
const { EXTENDED_SUBJECT_ALIASES, TAG_META, addCalendarDays } = __req("nlp/temporal-db.js");
const { parseTemporalEntities } = __req("nlp/temporal-parser.js");
const { predictOmnibarAI } = __req("nlp/ai-classifier.js");
const CAT_TAG_MAP = {
exam: 'exam',
final: 'exam',
midterm: 'exam',
test: 'test',
quiz: 'test',
icta: 'test',
project: 'project',
proj: 'project',
essay: 'project',
correction: 'correction',
corrections: 'correction',
correct: 'correction',
corr: 'correction',
hw: 'homework',
homework: 'homework',
reading: 'homework',
read: 'homework',
lab: 'homework',
worksheet: 'homework',
'考试': 'exam',
'大考': 'exam',
'测验': 'test',
'小测': 'test',
'项目': 'project',
'论文': 'project',
'订正': 'correction',
'改错': 'correction',
'纠错': 'correction',
'作业': 'homework',
'实验': 'homework',
'阅读': 'homework'
};
const KNOWN_STRIP_TAG_RE = /(?:^|\s)#(exam|test|quiz|icta|project|proj|essay|corrections?|correct|corr|hw|homework|reading|read|lab|worksheet|review|考试|大考|测验|小测|项目|论文|订正|改错|纠错|作业|实验|阅读|复习)(?=\s|$|[.,;!?])/gi;
const PREFIX_MAP = [
[/^(?:note|formula)\s*:\s*/i, 'note', ''],
[/^(?:笔记|公式)\s*[:：]\s*/, 'note', ''],
[/^#{1,3}\s+/, 'note', ''],
[/^(?:alarm|bell|remind)\s*[:：]?\s+/i, 'alarm', ''],
[/^(?:闹钟|提醒)\s*[:：]?\s*/, 'alarm', ''],
[/^(?:event)\s*[:：]\s*/i, 'event', ''],
[/^(?:日程)\s*[:：]\s*/, 'event', ''],
[/^(?:correction|corr)\s*[:：]\s*/i, 'homework', 'correction'],
[/^(?:订正|改错)\s*[:：]\s*/, 'homework', 'correction'],
[/^(?:hw|homework)\s*[:：]\s*/i, 'homework', ''],
[/^(?:作业)\s*[:：]\s*/, 'homework', ''],
[/^(?:todo|task)\s*[:：]\s*/i, 'todo', ''],
[/^(?:待办)\s*[:：]\s*/, 'todo', '']
];
function escapeRx(s) {
return String(s || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
function resolveSubjectId(rawText, cleanedRest, storeRef) {
const subjects = storeRef?.activeSubjects ? storeRef.activeSubjects() : [];
if (!subjects.length) return '';
const hayRaw = ` ${String(rawText || '').toLowerCase()} `;
const exactHits = subjects.filter((sub) => [sub.name, sub.nameZh, sub.code].some((rawN) => {
const n = String(rawN || '').toLowerCase().trim();
if (!n || n.length < 2) return false;
if (/[\u4e00-\u9fff]/.test(n)) return hayRaw.includes(n);
return new RegExp(`[^a-z0-9]${escapeRx(n)}[^a-z0-9]`).test(hayRaw);
}));
if (exactHits.length === 1) return exactHits[0].id;
const hayRest = ` ${String(cleanedRest || rawText || '').toLowerCase()} `;
for (const terms of Object.values(EXTENDED_SUBJECT_ALIASES)) {
const matched = terms.some((term) => (/[\u4e00-\u9fff]/.test(term)
? hayRest.includes(term)
: new RegExp(`[^a-z0-9]${escapeRx(term)}[^a-z0-9]`).test(hayRest)));
if (!matched) continue;
const cand = subjects.filter((s) => {
const sHay = `${s.name || ''} ${s.nameZh || ''} ${s.code || ''}`.toLowerCase();
return terms.some((term) => sHay.includes(term));
});
if (cand.length === 1) return cand[0].id;
}
return '';
}
function formatDueBadge(dueDate, baseDay, dateUtil, zh) {
if (!dueDate) return '';
if (dueDate === baseDay) return zh ? '今天' : 'Today';
if (dueDate === addCalendarDays(baseDay, 1)) return zh ? '明天' : 'Tomorrow';
if (zh && dueDate === addCalendarDays(baseDay, 2)) return '后天';
const sameYear = dueDate.slice(0, 4) === baseDay.slice(0, 4);
if (!sameYear) {
if (dateUtil?.formatDate) {
return dateUtil.formatDate(dueDate, zh ? 'zh' : 'en', { day: 'numeric', month: 'short', year: 'numeric' });
}
return dueDate;
}
if (dateUtil?.formatDateShort) {
return dateUtil.formatDateShort(dueDate, zh ? 'zh' : 'en');
}
return dueDate;
}
function analyzeOmnibarInput(rawText, deps = {}) {
const storeRef = deps.store;
const dateUtil = deps.u;
const zh = Boolean(deps.zh);
const suppressed = deps.suppressedSlots
? (deps.suppressedSlots instanceof Set ? deps.suppressedSlots : new Set(deps.suppressedSlots))
: null;
const nowDate = deps.now instanceof Date
? deps.now
: (typeof deps.now === 'number' ? new Date(deps.now) : new Date());
const baseDay = dateUtil?.today ? dateUtil.today() : `${nowDate.getFullYear()}-${String(nowDate.getMonth() + 1).padStart(2, '0')}-${String(nowDate.getDate()).padStart(2, '0')}`;
const text = String(rawText || '').trim();
if (!text) {
return {
target: 'homework',
explicit: false,
cleanTitle: '',
body: '',
subjectId: '',
subjectName: '',
dueDate: '',
duePhrase: '',
estMinutes: 0,
priority: 'normal',
category: 'homework',
tags: [],
aiTags: [],
timeStr: '',
timePhrase: '',
repeat: 'none',
repeatDays: [],
repeatPhrase: '',
confidence: 1,
aiScores: {},
aiSource: 'empty',
modelName: 'Noema Micro-NLU v1',
ambiguity: null,
categorizedTags: [],
badges: []
};
}
let explicit = false;
let target = '';
let explicitCategory = '';
let work = text;
for (const [re, tgt, cat] of PREFIX_MAP) {
const m = work.match(re);
if (m) {
explicit = true;
target = tgt;
if (cat) explicitCategory = cat;
if (!/^#{1,3}\s+/.test(m[0])) work = work.slice(m[0].length).trim();
break;
}
}
const explicitTags = [];
for (const m of work.matchAll(/#([a-zA-Z0-9_\u4e00-\u9fff-]+)/g)) {
const tg = m[1].toLowerCase();
if (!explicitTags.includes(tg)) explicitTags.push(tg);
}
for (const tg of explicitTags) {
if (!explicitCategory && CAT_TAG_MAP[tg]) {
explicitCategory = CAT_TAG_MAP[tg];
break;
}
}
const workNoKnownTags = work.replace(KNOWN_STRIP_TAG_RE, ' ').replace(/\s+/g, ' ').trim();
const temp = parseTemporalEntities(workNoKnownTags, {
baseDay,
now: nowDate,
zh,
disambigChoice: deps.disambigChoice || '',
suppressedSlots: suppressed
});
const subjectId = suppressed?.has('subject') ? '' : resolveSubjectId(work, temp.rest, storeRef);
const subjectName = subjectId && storeRef?.subjectName ? storeRef.subjectName(subjectId) : '';
const hasExamCue = explicitCategory === 'exam' || explicitCategory === 'test'
|| /\b(icta|quiz|exam|test|midterm|final)\b|测验|考试|小测|大考|期中|期末/i.test(work);
const hasCorrectionCue = explicitCategory === 'correction'
|| /\b(?:corrections?|correcting\s+works?|correct\s+works?|fix\s+mistakes?)\b|订正|改错|纠错/i.test(work);
const hasStudyCues = Boolean(
hasExamCue || hasCorrectionCue || subjectId || explicitTags.some((tg) => Boolean(CAT_TAG_MAP[tg]))
|| /\b(ws\d*|worksheet|lab|essay|homework|problem\s+set|chapter|ch\d+)\b|作业|练习|实验|论文/i.test(work)
);
const hasEventCue = /\b(meeting|club|practice|rehearsal|seminar|lecture|appointment|interview|showcase|concert|dinner|party|match|game)\b|日程|会议|社团|排练|讲座|面谈|面试|比赛|聚餐|活动/i.test(work);
const ai = predictOmnibarAI(work, {
hasDate: Boolean(temp.dueDate),
hasTime: Boolean(temp.timeStr),
hasDuration: Boolean(temp.estMinutes > 0),
hasSubject: Boolean(subjectId),
hasExplicitTag: explicitTags.length > 0,
hasUrgent: temp.hwPriority === 'ui',
hasImportant: temp.hwPriority === 'i' || temp.hwPriority === 'ui',
hasExamCue
});
let aiSource = explicit ? 'explicit' : 'ai';
let confidence = explicit ? 1 : ai.confidence;
if (!target) {
if (deps.disambigChoice === 'later' && !hasStudyCues && !hasEventCue) {
target = 'alarm';
} else if (temp.offsetMinutes > 0 && !subjectId && !hasStudyCues && !hasEventCue) {
target = 'alarm';
} else if (temp.timeStr && !temp.dueDate && !hasStudyCues && !hasEventCue && !/\n/.test(work) && work.length <= 48) {
target = 'alarm';
} else if (/\n/.test(work) && !hasStudyCues && !hasEventCue) {
target = 'note';
} else {
target = ai.intent;
if ((hasExamCue || hasCorrectionCue || (subjectId && /\b(ws\d*|hw|worksheet|lab|essay|problem)\b|作业|练习|实验/i.test(work))) && target === 'todo') {
target = 'homework';
}
}
}
const aiTags = ai.tags.map((obj) => obj.id).filter((id) => !explicitTags.includes(id));
if (hasCorrectionCue && !explicitTags.includes('correction') && !aiTags.includes('correction')) {
aiTags.unshift('correction');
}
const mergedTags = [...explicitTags, ...aiTags];
let category = explicitCategory || '';
if (!category) {
if (hasCorrectionCue || aiTags.includes('correction')) category = 'correction';
else if (aiTags.includes('exam')) category = 'exam';
else if (aiTags.includes('quiz')) category = 'test';
else if (aiTags.includes('essay') || aiTags.includes('project')) category = 'project';
else category = 'homework';
}
let effectivePriority = temp.hwPriority || temp.priority;
if (!effectivePriority) {
if (ai.priority === 'urgent' && ai.priorityConfidence >= 0.65) effectivePriority = 'ui';
else if (ai.priority === 'important' && ai.priorityConfidence >= 0.65) effectivePriority = 'i';
else effectivePriority = 'normal';
}
let cleanTitle = temp.rest || work;
if (target === 'alarm') {
cleanTitle = temp.rest
.replace(/^(?:at|for|to|wake\s+me\s+up(?:\s+to)?|remind\s+me(?:\s+to)?)\s+/i, '')
.replace(/^(?:叫我|提醒我)\s*/, '')
.replace(/^[-—:\s]+/, '')
.trim() || (zh ? '学习提醒' : 'Study Bell');
} else {
cleanTitle = (temp.rest || work).replace(/^(?:due|to)\s+/i, '').trim() || text;
}
let ambiguity = temp.ambiguity ? { ...temp.ambiguity } : null;
if (ambiguity) {
const namesZh = { homework: '作业', todo: '待办', note: '笔记', alarm: '闹钟', event: '日程' };
const namesEn = { homework: 'Homework', todo: 'Task', note: 'Note', alarm: 'Alarm', event: 'Event' };
ambiguity.itemLabel = (zh ? namesZh[target] : namesEn[target]) || (zh ? '任务' : 'task');
}
const categorizedTags = [];
const badges = [];
if (subjectName) {
categorizedTags.push({ slot: 'subject', value: subjectId, label: subjectName, rawPhrase: subjectName, icon: 'book', source: 'lexicon', removable: false, restorable: true });
badges.push(subjectName);
}
if (temp.timeStr) {
const tLabel = temp.timePhrase && !/^\d{1,2}:\d{2}$/.test(temp.timePhrase)
? `${temp.timeStr} · ${temp.timePhrase}`
: temp.timeStr;
categorizedTags.push({ slot: 'time', value: temp.timeStr, label: tLabel, rawPhrase: temp.timePhrase, icon: 'alarm', source: 'temporal', removable: false, restorable: true });
badges.push(temp.timeStr);
}
if (temp.dueDate) {
const dueLabel = formatDueBadge(temp.dueDate, baseDay, dateUtil, zh);
const fullDueLabel = temp.duePhrase && temp.duePhrase.toLowerCase() !== dueLabel.toLowerCase() && temp.duePhrase !== temp.dueDate
? `${dueLabel} · ${temp.duePhrase}`
: dueLabel;
categorizedTags.push({ slot: 'dueDate', value: temp.dueDate, label: fullDueLabel, shortLabel: dueLabel, rawPhrase: temp.duePhrase, icon: 'calendar', source: 'temporal', removable: false, restorable: true });
badges.push(dueLabel);
}
if (temp.repeat && temp.repeat !== 'none') {
const dayNames = zh ? ['一', '二', '三', '四', '五', '六', '日'] : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const baseRep = temp.repeat === 'daily'
? (zh ? '每天' : 'Daily')
: temp.repeat === 'weekdays'
? (zh ? '工作日' : 'Weekdays')
: (temp.repeatDays?.length
? (zh ? `每周${temp.repeatDays.map((d) => dayNames[d]).join('')}` : `Every ${temp.repeatDays.map((d) => dayNames[d]).join(' ')}`)
: (zh ? '每周' : 'Weekly'));
categorizedTags.push({ slot: 'repeat', value: temp.repeat, days: temp.repeatDays, label: baseRep, rawPhrase: temp.repeatPhrase, icon: 'calendar', source: 'temporal', removable: false, restorable: true });
badges.push(baseRep);
}
if (temp.estMinutes > 0) {
const estLabel = temp.estMinutes >= 60 && temp.estMinutes % 60 === 0
? `${temp.estMinutes / 60}${zh ? ' 小时' : 'h'}`
: `${temp.estMinutes}${zh ? ' 分钟' : 'm'}`;
categorizedTags.push({ slot: 'duration', value: temp.estMinutes, label: estLabel, rawPhrase: temp.durationPhrase, icon: 'hourglass', source: 'duration', removable: false, restorable: true });
badges.push(`${temp.estMinutes}m`);
}
if (effectivePriority === 'ui' || effectivePriority === 'high') {
categorizedTags.push({ slot: 'priority', value: effectivePriority, label: zh ? '高优先级 !!' : 'Urgent !!', rawPhrase: temp.priorityPhrase || '!!', icon: 'flame', source: temp.priorityPhrase ? 'temporal' : 'ai', removable: false, restorable: true });
badges.push('!!');
} else if (effectivePriority === 'i') {
categorizedTags.push({ slot: 'priority', value: 'i', label: zh ? '重要 !' : 'Important !', rawPhrase: temp.priorityPhrase || '!', icon: 'flame', source: temp.priorityPhrase ? 'temporal' : 'ai', removable: false, restorable: true });
badges.push('!');
}
if (category === 'exam') {
badges.push(zh ? '测验/大考' : 'EXAM/ICTA');
}
for (const tg of explicitTags) {
const tagStr = `#${tg}`;
categorizedTags.push({ slot: 'tag', value: tg, label: tagStr, icon: TAG_META[tg]?.icon || 'tag', source: 'explicit', removable: false });
if (!badges.includes(tagStr)) badges.push(tagStr);
}
if (hasCorrectionCue && !explicitTags.some((tg) => CAT_TAG_MAP[tg] === 'correction')) {
const corrMeta = TAG_META.correction;
const corrTagStr = zh ? '#订正' : '#correction';
categorizedTags.push({
slot: 'tag',
value: 'correction',
label: corrTagStr,
title: zh ? corrMeta.zh : corrMeta.en,
icon: corrMeta.icon,
source: 'lexicon',
removable: false
});
if (!badges.includes(corrTagStr)) badges.push(corrTagStr);
}
for (const aiTagObj of ai.tags) {
if (explicitTags.includes(aiTagObj.id)) continue;
const meta = TAG_META[aiTagObj.id];
const tagStr = `#${aiTagObj.id}`;
categorizedTags.push({
slot: 'ai_tag',
value: aiTagObj.id,
label: tagStr,
title: meta ? (zh ? meta.zh : meta.en) : aiTagObj.id,
icon: meta?.icon || 'tag',
source: 'ai',
confidence: aiTagObj.prob,
removable: true
});
if (!badges.includes(tagStr)) badges.push(tagStr);
}
return {
target,
explicit,
cleanTitle,
body: target === 'note' ? work : '',
parsed: {
raw: text,
title: cleanTitle,
subjectId,
dueDate: temp.dueDate,
duePhrase: temp.duePhrase,
timeStr: temp.timeStr,
timePhrase: temp.timePhrase,
estMinutes: temp.estMinutes,
category,
priority: effectivePriority === 'ui' || effectivePriority === 'i' ? 'high' : effectivePriority,
hwPriority: effectivePriority,
ambiguity,
repeat: temp.repeat || 'none',
repeatDays: temp.repeatDays || [],
repeatPhrase: temp.repeatPhrase || '',
badges: categorizedTags
},
subjectId,
subjectName,
dueDate: temp.dueDate,
duePhrase: temp.duePhrase,
estMinutes: temp.estMinutes,
priority: effectivePriority,
category,
tags: mergedTags,
aiTags,
timeStr: temp.timeStr,
timePhrase: temp.timePhrase,
repeat: temp.repeat || 'none',
repeatDays: temp.repeatDays || [],
repeatPhrase: temp.repeatPhrase || '',
confidence,
aiScores: ai.intentScores,
aiSource,
modelName: ai.modelName,
ambiguity,
categorizedTags,
badges
};
}
Object.defineProperty(__exp, "resolveSubjectId", { enumerable: true, get: () => resolveSubjectId });
Object.defineProperty(__exp, "analyzeOmnibarInput", { enumerable: true, get: () => analyzeOmnibarInput });
});
__def("nlp/omnibar-step2.js", function(__req, __exp) {
const QUICK_S2_TAGS = ['exam', 'quiz', 'lab', 'essay', 'reading', 'project', 'review'];
function renderOmnibarDisambigBanner(boxEl, opts = {}) {
const { el, clear, t, activeTarget, cls, disambigChoice, onChoose } = opts;
clear(boxEl);
const amb = cls?.ambiguity;
if (!amb || amb.kind !== 'duration_or_later') {
boxEl.hidden = true;
return;
}
boxEl.hidden = false;
const durSelected = disambigChoice !== 'later';
boxEl.appendChild(el('span', {
className: 'cmdk__meta',
text: t('omni_disambig_q', {
phrase: amb.rawPhrase,
item: amb.itemLabel || t(`omni_${activeTarget}`),
mins: amb.minutes,
time: amb.resolvedLaterTime
})
}));
boxEl.appendChild(el('div', { className: 'chips' },
el('button', {
type: 'button',
className: `chip${durSelected ? ' is-active' : ''}`,
'data-testid': 'omni-disambig-duration',
text: t('omni_disambig_dur', { mins: amb.minutes }),
onClick: () => onChoose?.('duration')
}),
el('button', {
type: 'button',
className: `chip${!durSelected ? ' is-active' : ''}`,
'data-testid': 'omni-disambig-later',
text: t('omni_disambig_later', { mins: amb.minutes, time: amb.resolvedLaterTime }),
onClick: () => onChoose?.('later')
})
));
}
function renderOmnibarStep2Panel(panelEl, opts = {}) {
const {
el, clear, t, zh, storeRef, dateUtil,
categories, hwPriorities, tdPriorities, catLabel, normalizePriority,
targets, cls, overrideTarget, rawInput, dismissedAiTags,
existingDraft, onDraftMutate,
onOverrideTarget, onBack, onCommit
} = opts;
clear(panelEl);
if (!cls || !String(rawInput || '').trim()) {
panelEl.hidden = true;
return;
}
panelEl.hidden = false;
const activeTarget = existingDraft?.target || overrideTarget || cls.target;
const draft = existingDraft ? {
...existingDraft,
target: activeTarget
} : {
target: activeTarget,
title: cls.cleanTitle || String(rawInput || '').trim(),
body: String(rawInput || '').trim(),
subjectId: cls.subjectId || '',
dueDate: cls.dueDate || (activeTarget === 'event' ? (dateUtil?.today?.() || '') : ''),
timeStr: cls.timeStr || (activeTarget === 'alarm' ? '08:00' : ''),
estMinutes: cls.estMinutes || Number(storeRef?.settings?.()?.defaultEstimate) || 30,
priority: cls.priority || 'normal',
category: cls.category || 'homework',
repeat: cls.repeat || 'none',
repeatDays: Array.isArray(cls.repeatDays) ? cls.repeatDays.slice() : [],
tags: (cls.tags || []).filter((tg) => !dismissedAiTags?.has?.(tg))
};
const notifyMutate = () => onDraftMutate?.(draft);
notifyMutate();
const titleInp = el('input', {
type: 'text',
className: 'input',
'data-testid': 'omni-s2-title'
});
titleInp.value = draft.title;
titleInp.addEventListener('input', () => { draft.title = titleInp.value; notifyMutate(); });
titleInp.addEventListener('keydown', (e) => {
if (e.key === 'Enter' && !e.isComposing && e.keyCode !== 229) {
e.preventDefault();
onCommit?.(draft, Boolean(e.metaKey || e.ctrlKey));
}
});
const bodyInp = el('textarea', {
className: 'textarea',
rows: 3,
'data-testid': 'omni-s2-body',
style: { resize: 'vertical', minHeight: '64px', width: '100%', boxSizing: 'border-box' }
});
bodyInp.value = draft.body || '';
bodyInp.addEventListener('input', () => { draft.body = bodyInp.value; notifyMutate(); });
const subjSel = el('select', { className: 'select', 'data-testid': 'omni-s2-subject' },
el('option', { value: '', text: t('unfiled') }),
...(storeRef?.activeSubjects?.() || []).map((s) => el('option', { value: s.id, text: storeRef.subjectName(s.id) }))
);
subjSel.value = draft.subjectId;
subjSel.addEventListener('change', () => { draft.subjectId = subjSel.value; notifyMutate(); });
const dateInp = el('input', { type: 'date', className: 'input', 'data-testid': 'omni-s2-date' });
dateInp.value = draft.dueDate;
dateInp.addEventListener('input', () => { draft.dueDate = dateInp.value; notifyMutate(); });
const timeInp = el('input', { type: 'time', className: 'input', 'data-testid': 'omni-s2-time' });
timeInp.value = draft.timeStr;
timeInp.addEventListener('input', () => { draft.timeStr = timeInp.value; notifyMutate(); });
const estInp = el('input', { type: 'number', className: 'input', 'data-testid': 'omni-s2-est', min: 5, max: 480, step: 5 });
estInp.value = String(draft.estMinutes);
estInp.addEventListener('input', () => { draft.estMinutes = Number(estInp.value) || 30; notifyMutate(); });
const priSel = el('select', { className: 'select', 'data-testid': 'omni-s2-priority' });
const refreshPri = () => {
clear(priSel);
const list = draft.target === 'todo' ? tdPriorities : hwPriorities;
for (const p of list) priSel.appendChild(el('option', { value: p, text: t(`pri_${p}`) || p }));
draft.priority = normalizePriority(draft.priority, draft.target === 'todo' ? 'todo' : 'homework');
priSel.value = draft.priority;
};
refreshPri();
priSel.addEventListener('change', () => { draft.priority = priSel.value; notifyMutate(); });
const catSel = el('select', { className: 'select', 'data-testid': 'omni-s2-category' },
...categories.map((c) => el('option', { value: c, text: catLabel(c, zh) }))
);
catSel.value = draft.category;
catSel.addEventListener('change', () => { draft.category = catSel.value; notifyMutate(); });
const mkField = (lbl, ctrl, wide = false) => el('label', { className: wide ? 'field field--wide' : 'field' },
el('span', { className: 'field__label', text: lbl }),
ctrl
);
const bodyField = mkField(zh ? '内容' : 'Body', bodyInp, true);
const subjField = mkField(t('subject_label'), subjSel);
const dateField = mkField(t('due_label'), dateInp);
const timeField = mkField(t('alarm_time_label'), timeInp);
const estField = mkField(t('est_label'), estInp);
const priField = mkField(t('pri_label'), priSel);
const catField = mkField(t('cat_label'), catSel);
const syncVis = () => {
const tgt = draft.target;
bodyField.hidden = tgt !== 'note';
subjField.hidden = tgt === 'event';
dateField.hidden = tgt === 'note' || tgt === 'alarm';
timeField.hidden = !(tgt === 'alarm' || tgt === 'event' || Boolean(draft.timeStr));
estField.hidden = !(tgt === 'homework' || tgt === 'todo');
priField.hidden = !(tgt === 'homework' || tgt === 'todo');
catField.hidden = tgt !== 'homework';
};
syncVis();
const targetRow = el('div', { className: 'chips' });
const renderTargets = () => {
clear(targetRow);
for (const tgt of targets) {
targetRow.appendChild(el('button', {
type: 'button',
className: `chip${draft.target === tgt ? ' is-active' : ''}`,
text: t(`omni_${tgt}`),
onClick: () => {
draft.target = tgt;
notifyMutate();
onOverrideTarget?.(tgt);
refreshPri();
syncVis();
renderTargets();
}
}));
}
};
renderTargets();
const tagRow = el('div', { className: 'chips', 'data-testid': 'omni-s2-tags' });
const renderTags = () => {
clear(tagRow);
for (const tg of Array.from(new Set([...draft.tags, ...QUICK_S2_TAGS]))) {
const active = draft.tags.includes(tg);
tagRow.appendChild(el('button', {
type: 'button',
className: `chip${active ? ' is-active' : ''}`,
'aria-pressed': String(active),
text: `#${tg}`,
onClick: () => {
draft.tags = active ? draft.tags.filter((x) => x !== tg) : [...draft.tags, tg];
notifyMutate();
renderTags();
}
}));
}
};
renderTags();
const goBtn = el('button', {
type: 'button',
className: 'btn btn--xs btn--primary',
'data-testid': 'omni-s2-go',
text: (draft.target === 'homework' || draft.target === 'todo') ? t('omni_save_focus') : t('omni_save_open'),
onClick: () => onCommit?.(draft, true)
});
const saveBtn = el('button', {
type: 'button',
className: 'btn btn--xs btn--soft',
'data-testid': 'omni-s2-save',
text: t('save'),
onClick: () => onCommit?.(draft, false)
});
const backBtn = el('button', {
type: 'button',
className: 'btn btn--xs btn--ghost',
'data-testid': 'omni-s2-back',
text: t('omni_back'),
onClick: () => onBack?.()
});
panelEl.appendChild(el('div', { className: 'row row--between row--wrap' },
el('strong', { text: t('omni_review_title') }),
el('span', { className: 'cmdk__meta', text: `${t('omni_ai_local')} · ${Math.round((cls.confidence || 1) * 100)}%` })
));
panelEl.appendChild(targetRow);
panelEl.appendChild(el('div', { className: 'formgrid' }, mkField(t('title_label'), titleInp, true), bodyField, subjField, dateField, timeField, estField, priField, catField));
panelEl.appendChild(el('div', { className: 'stack' }, el('span', { className: 'field__label', text: t('omni_tags_label') }), tagRow));
panelEl.appendChild(el('div', { className: 'row row--between row--wrap' }, backBtn, el('div', { className: 'row' }, saveBtn, goBtn)));
}
function renderOmnibarAfterCommit(barEl, opts = {}) {
const { el, clear, t, zh, createPixelIcon, lastCommit, onFocusTask, onOpenAlarm, onNavigate } = opts;
clear(barEl);
if (!lastCommit) {
barEl.hidden = true;
return;
}
barEl.hidden = false;
const res = lastCommit;
const btns = [];
if ((res.target === 'homework' || res.target === 'todo') && res.id) {
btns.push(el('button', {
type: 'button',
className: 'btn btn--xs btn--primary',
onClick: () => onFocusTask?.(res)
}, createPixelIcon('play', 11), el('span', { text: t('focus_btn') })));
}
if (res.target === 'alarm') {
btns.push(el('button', {
type: 'button',
className: 'btn btn--xs btn--soft',
onClick: () => onOpenAlarm?.()
}, createPixelIcon('alarm', 11), el('span', { text: t('alarm_title') })));
} else if (res.navigateTo && onNavigate) {
btns.push(el('button', {
type: 'button',
className: 'btn btn--xs btn--soft',
text: zh ? '打开页面 ->' : 'Open ->',
onClick: () => onNavigate(res.navigateTo)
}));
}
barEl.appendChild(el('span', { className: 'cmdk__meta', text: `${t(`omni_${res.target}`)} · ${res.title}` }));
barEl.appendChild(el('div', { className: 'row' }, ...btns));
}
function renderOmnibarPreview(previewEl, opts = {}) {
const { el, clear, t, createPixelIcon, cls, overrideTarget, activeTarget, dismissedAiTags, onToggleAiTag, onToggleSlot, hasText } = opts;
clear(previewEl);
if (!hasText) return;
const pct = Math.round((cls.confidence || 1) * 100);
previewEl.appendChild(el('span', {
className: 'chip is-active omni-tag',
'data-testid': 'omni-ai-badge'
}, createPixelIcon('sparkle', 11), el('span', {
text: overrideTarget ? t(`omni_${activeTarget}`) : `${t(`omni_${activeTarget}`)} ${pct}%`
})));
const catList = cls.categorizedTags?.length
? cls.categorizedTags
: (cls.badges || []).map((b) => ({ slot: 'badge', value: b, label: b, icon: 'tag', removable: false }));
for (const item of catList) {
if (item.removable) {
const muted = dismissedAiTags?.has?.(item.value);
const aiBtn = el('button', {
type: 'button',
className: `chip omni-tag${muted ? '' : ' is-active'}`,
'data-testid': `omni-ai-tag-${item.value}`,
'aria-pressed': String(!muted),
onClick: () => onToggleAiTag?.(item.value)
}, createPixelIcon(item.icon || 'tag', 11), el('span', { text: item.label }));
if (muted) aiBtn.style.opacity = '0.45';
previewEl.appendChild(aiBtn);
} else {
const danger = item.slot === 'priority' && (item.value === 'ui' || item.value === 'high');
const restoreBtn = item.restorable && onToggleSlot
? el('button', {
type: 'button',
'data-testid': `omni-restore-${item.slot}`,
'aria-label': 'Keep literal text',
text: '×',
style: { border: 0, background: 'transparent', color: 'inherit', padding: '0 2px', marginLeft: '2px', cursor: 'pointer', fontSize: '12px', lineHeight: 1 },
onClick: (e) => {
e.stopPropagation?.();
onToggleSlot(item.slot);
}
})
: null;
previewEl.appendChild(el('span', {
className: `chip omni-tag${danger ? ' chip--danger' : ''}`,
'data-testid': `omni-cat-${item.slot}`
}, createPixelIcon(item.icon || 'tag', 11), el('span', { text: item.label }), restoreBtn));
}
}
}
Object.defineProperty(__exp, "renderOmnibarDisambigBanner", { enumerable: true, get: () => renderOmnibarDisambigBanner });
Object.defineProperty(__exp, "renderOmnibarStep2Panel", { enumerable: true, get: () => renderOmnibarStep2Panel });
Object.defineProperty(__exp, "renderOmnibarAfterCommit", { enumerable: true, get: () => renderOmnibarAfterCommit });
Object.defineProperty(__exp, "renderOmnibarPreview", { enumerable: true, get: () => renderOmnibarPreview });
});
__def("nlp/quick-capture-ux.js", function(__req, __exp) {
const KNOWN_HASHTAG_COMPLETIONS = [
'exam', 'quiz', 'lab', 'essay', 'reading', 'project',
'correction', 'review', 'homework', 'icta'
];
function splitBatchCaptureLines(rawText) {
const text = String(rawText || '');
const trimmedAll = text.trim();
if (!trimmedAll || /```/.test(text)) {
return { isBatch: false, items: [], noteBody: trimmedAll };
}
const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
if (lines.length < 2 || lines.length > 25) {
return { isBatch: false, items: [], noteBody: trimmedAll };
}
let bulletCount = 0;
let totalLen = 0;
const cleaned = [];
for (const ln of lines) {
if (ln.length > 90) {
return { isBatch: false, items: [], noteBody: trimmedAll };
}
const bulletMatch = ln.match(/^(?:[-*•]\s+|\[[ xX]?\]\s+|\d+[.)]\s+)(.+)$/);
const body = bulletMatch ? bulletMatch[1].trim() : ln;
if (bulletMatch) bulletCount++;
if (!body) continue;
totalLen += body.length;
cleaned.push(body);
}
if (cleaned.length < 2) {
return { isBatch: false, items: [], noteBody: trimmedAll };
}
const avgLen = totalLen / cleaned.length;
const looksLikeProse = bulletCount === 0 && (avgLen > 60 || cleaned.some((c) => /[,，]\s*$/.test(c)));
if (looksLikeProse) {
return { isBatch: false, items: [], noteBody: trimmedAll };
}
return { isBatch: true, items: cleaned, noteBody: trimmedAll };
}
function computeSmartGhost(rawText, deps = {}) {
const storeRef = deps.store;
const zh = Boolean(deps.zh);
const raw = String(rawText || '');
if (raw.includes('\n')) return { full: raw, suffix: '' };
const subjects = storeRef?.activeSubjects?.() || [];
const firstSub = subjects[0];
const subCode = firstSub ? String(firstSub.code || storeRef.subjectName(firstSub.id) || '').trim() : (zh ? '物理' : 'Phy');
const subFull = firstSub ? String(storeRef.subjectName(firstSub.id) || '').trim() : (zh ? '物理' : 'Physics');
if (!raw.trim()) {
const full = zh ? `${subCode} 练习3 明天 30m !! #exam` : `${subCode} ws3 tmw 30m !! #exam`;
return { full, suffix: full };
}
const suppressTaskTail = deps.overrideTarget === 'note' || deps.overrideTarget === 'alarm' ||
/^(?:note|formula|alarm|bell|remind|笔记|公式|闹钟|提醒)\s*[:：]?/i.test(raw.trim());
if (/^alarm\s*$/i.test(raw)) return { full: `${raw}07:30 Pack bag`, suffix: '07:30 Pack bag' };
if (/^alarm\s+\d{2}$/i.test(raw)) return { full: `${raw}:30 Study Bell`, suffix: ':30 Study Bell' };
if (/^note:\s*$/i.test(raw)) {
const s = `${subFull} — key takeaways`;
return { full: `${raw}${s}`, suffix: s };
}
if (/^#ic$/i.test(raw.trim())) return { full: `${raw}ta tmw`, suffix: 'ta tmw' };
if (/two days\s*$/i.test(raw)) return { full: `${raw.replace(/\s+$/, '')} later`, suffix: raw.endsWith(' ') ? 'later' : ' later' };
if (/next y$/i.test(raw)) return { full: `${raw}ear`, suffix: 'ear' };
const tailMatch = raw.match(/(?:^|\s)([#@])([A-Za-z0-9_\u4e00-\u9fff-]{1,24})$/);
if (tailMatch) {
const sigil = tailMatch[1];
const partial = tailMatch[2].toLowerCase();
if (sigil === '#') {
const hit = KNOWN_HASHTAG_COMPLETIONS.find((tg) => tg.startsWith(partial) && tg.length > partial.length);
if (hit) {
const suffix = hit.slice(partial.length);
return { full: `${raw}${suffix}`, suffix };
}
} else if (sigil === '@') {
for (const s of subjects) {
const name = String(storeRef.subjectName(s.id) || '').trim();
if (name && name.toLowerCase().startsWith(partial) && name.length > partial.length) {
const suffix = name.slice(partial.length);
return { full: `${raw}${suffix}`, suffix };
}
}
}
}
const trimmedLeft = raw.replace(/^\s+/, '');
if (trimmedLeft.length >= 2 && !/\s/.test(trimmedLeft)) {
const low = trimmedLeft.toLowerCase();
for (const s of subjects) {
const name = String(storeRef.subjectName(s.id) || '').trim();
if (name && name.toLowerCase().startsWith(low) && name.length > trimmedLeft.length) {
const tail = suppressTaskTail ? '' : ' tmw 30m';
const suffix = `${name.slice(trimmedLeft.length)}${tail}`;
return { full: `${raw}${suffix}`, suffix };
}
}
}
return { full: raw, suffix: '' };
}
function createCaptureUndoManager(maxDepth = 10) {
const stack = [];
let lastRawText = '';
return {
recordBatch(entries, rawText = '') {
const list = Array.isArray(entries) ? entries.filter((e) => e && e.id && e.target) : [];
if (rawText) lastRawText = String(rawText);
if (!list.length) return;
stack.push({ entries: list, rawText: String(rawText || '') });
if (stack.length > maxDepth) stack.shift();
},
peekLastRaw() {
return lastRawText || '';
},
depth() {
return stack.length;
},
undoLast(storeRef, deps = {}) {
const item = stack.pop();
if (!item || !item.entries.length) return { ok: false, count: 0, summary: '' };
let removed = 0;
for (const ent of item.entries) {
try {
if (ent.target === 'homework') {
if (storeRef?.remove?.('homework', ent.id)) removed++;
} else if (ent.target === 'todo') {
if (storeRef?.remove?.('todos', ent.id)) removed++;
} else if (ent.target === 'note') {
if (storeRef?.remove?.('folio_note', ent.id)) removed++;
} else if (ent.target === 'event') {
if (storeRef?.remove?.('events', ent.id)) removed++;
} else if (ent.target === 'alarm') {
const cur = Array.isArray(storeRef?.settings?.()?.v10Alarms) ? storeRef.settings().v10Alarms : [];
const next = cur.filter((a) => a && a.id !== ent.id);
try { globalThis.localStorage?.setItem?.('sp.v10.alarms', JSON.stringify(next)); } catch (_) {}
storeRef?.setSettings?.({ v10Alarms: next });
removed++;
} else if (ent.target === 'instant_note') {
let list = [];
try {
list = JSON.parse(globalThis.localStorage?.getItem?.('sp.v10.instant_notes.v1') || '[]');
if (!Array.isArray(list)) list = [];
} catch (_) { list = []; }
const next = list.filter((n) => n && n.id !== ent.id);
const rawJson = JSON.stringify(next);
try { globalThis.localStorage?.setItem?.('sp.v10.instant_notes.v1', rawJson); } catch (_) {}
deps.storageDriver?.upsertBatch?.([], [{ key: 'sp.v10.instant_notes.v1', value_json: rawJson }], storeRef?.meta?.()?.rev || 0);
removed++;
}
} catch (_) {}
}
try { storeRef?.flushDriverNow?.(); } catch (_) {}
try { (deps.syncNow || globalThis.SYNC?.now)?.(); } catch (_) {}
const firstTitle = item.entries[0]?.title || '';
const summary = removed === 1 ? firstTitle : `${removed} items`;
return { ok: removed > 0, count: removed, summary };
}
};
}
function renderBatchCaptureBar(hostEl, opts = {}) {
const { el, clear, zh, items = [], onCommitBatch, onSaveAsNote, onDismiss } = opts;
clear(hostEl);
if (!Array.isArray(items) || items.length < 2) {
hostEl.hidden = true;
return;
}
hostEl.hidden = false;
hostEl.setAttribute('data-testid', 'omni-batch-bar');
hostEl.appendChild(el('span', {
className: 'cmdk__meta',
text: zh ? `检测到 ${items.length} 行待录入条目` : `Detected ${items.length} multi-line items`
}));
hostEl.appendChild(el('div', { className: 'row row--wrap', style: { gap: '6px' } },
el('button', {
type: 'button',
className: 'btn btn--xs btn--primary',
'data-testid': 'omni-batch-commit',
text: zh ? `批量创建 ${items.length} 项` : `Create ${items.length} items`,
onClick: () => onCommitBatch?.(items)
}),
el('button', {
type: 'button',
className: 'btn btn--xs btn--soft',
'data-testid': 'omni-batch-note',
text: zh ? '存为 1 条笔记' : 'Save as 1 Note',
onClick: () => onSaveAsNote?.()
}),
el('button', {
type: 'button',
className: 'btn btn--xs btn--ghost',
'data-testid': 'omni-batch-dismiss',
'aria-label': zh ? '忽略批量提示' : 'Dismiss batch prompt',
text: '×',
onClick: () => onDismiss?.()
})
));
}
function syncBatchCaptureBox(batchBox, val, ctx) {
const { el, clear, zh, batchDismissed, commitEntry, overrideTarget, store, u, recordCommitted, finishCommitEffects, inp, onDismiss, onHeightChange } = ctx;
if (!val.includes('\n') || batchDismissed) {
clear(batchBox);
batchBox.hidden = true;
return false;
}
const info = splitBatchCaptureLines(val);
if (!info.isBatch) {
clear(batchBox);
batchBox.hidden = true;
return false;
}
renderBatchCaptureBar(batchBox, {
el,
clear,
zh,
items: info.items,
onCommitBatch: (items) => {
const entries = [];
for (const ln of items) {
const r = commitEntry(ln, overrideTarget, { store, u, zh });
if (r?.ok) entries.push({ target: r.target, id: r.id, title: r.title });
}
if (!entries.length) return;
recordCommitted(entries, val);
finishCommitEffects({ ok: true, target: entries[0].target, id: entries[0].id, title: `${entries.length} items` }, inp.getBoundingClientRect?.() || null, false);
},
onSaveAsNote: () => {
const r = commitEntry(val, 'note', { store, u, zh });
if (!r?.ok) return;
recordCommitted([{ target: r.target, id: r.id, title: r.title }], val);
finishCommitEffects(r, inp.getBoundingClientRect?.() || null, false);
},
onDismiss: () => {
onDismiss?.();
clear(batchBox);
batchBox.hidden = true;
onHeightChange?.();
}
});
return true;
}
async function saveCaptureInstantNote(body, ctx) {
const { u, store, storageDriver, recordCommitted } = ctx;
const id = u.uid('inst');
const now = Date.now();
let list = [];
try {
const raw = globalThis.localStorage?.getItem?.('sp.v10.instant_notes.v1');
list = raw ? JSON.parse(raw) : [];
if (!Array.isArray(list)) list = [];
} catch (_) { list = []; }
const item = { id, title: body.slice(0, 48), body, x: 48, y: 84, open: true, updated: now };
list.push(item);
const rawJson = JSON.stringify(list);
try { globalThis.localStorage?.setItem?.('sp.v10.instant_notes.v1', rawJson); } catch (_) {}
await Promise.resolve(storageDriver?.upsertBatch?.([], [{ key: 'sp.v10.instant_notes.v1', value_json: rawJson }], store?.meta?.()?.rev || 0));
recordCommitted?.([{ target: 'instant_note', id, title: item.title }], body);
return { ok: true, target: 'instant_note', id, title: item.title };
}
function handleExtendedOmnibarKey(e, ctx) {
const { inp, targets, undoMgr, fallbackLastRaw, store, storageDriver, syncNow, zh, showToast, statusEl, onSelectTarget, syncBar } = ctx;
const keyLower = String(e.key || '').toLowerCase();
if (e.key === 'ArrowUp' && !inp.value) {
const prev = undoMgr?.peekLastRaw?.() || fallbackLastRaw;
if (prev) {
e.preventDefault();
inp.value = prev;
syncBar();
return true;
}
}
if ((e.metaKey || e.ctrlKey) && !e.shiftKey && keyLower === 'z' && inp.value === '') {
const uRes = undoMgr?.undoLast?.(store, { storageDriver, syncNow });
if (uRes?.ok) {
e.preventDefault();
const msg = zh ? `已撤销 ${uRes.summary}` : `Undid ${uRes.summary}`;
if (statusEl) statusEl.textContent = msg;
showToast?.(msg, 'ok');
syncBar();
return true;
}
}
if (e.altKey && e.key >= '1' && e.key <= '5') {
e.preventDefault();
onSelectTarget?.(targets[Number(e.key) - 1] || '');
syncBar();
return true;
}
if (e.key === 'Enter' && e.altKey && !ctx.imeBusy) {
e.preventDefault();
const s = inp.selectionStart ?? inp.value.length;
const end = inp.selectionEnd ?? inp.value.length;
inp.value = `${inp.value.slice(0, s)}\n${inp.value.slice(end)}`;
syncBar();
return true;
}
return false;
}
function attachCaptureLayoutObserver(opts) {
const { card, onHeightChange, onPopoverPin, getExpandedHeight } = opts;
let lastH = 0;
let rafId = 0;
let focusTimer = null;
const flush = () => {
rafId = 0;
const sh = Number(card?.scrollHeight || 0);
const nextH = Math.max(250, Math.min(620, sh > 40 ? Math.ceil(sh + 20) : getExpandedHeight()));
if (Math.abs(nextH - lastH) >= 4) {
lastH = nextH;
onHeightChange?.(nextH);
}
};
const schedule = () => {
if (!lastH || typeof globalThis.requestAnimationFrame !== 'function') {
flush();
return;
}
if (!rafId) rafId = globalThis.requestAnimationFrame(flush);
};
if (typeof globalThis.ResizeObserver === 'function' && card) {
const ro = new globalThis.ResizeObserver(() => schedule());
ro.observe(card);
}
card?.addEventListener('focusin', (e) => {
const tag = e?.target?.tagName;
const tp = e?.target?.type;
if (tag === 'SELECT' || tp === 'date' || tp === 'time') {
if (focusTimer) clearTimeout(focusTimer);
onPopoverPin?.(true);
}
});
card?.addEventListener('focusout', () => {
if (focusTimer) clearTimeout(focusTimer);
focusTimer = setTimeout(() => onPopoverPin?.(false), 180);
});
return { schedule };
}
Object.defineProperty(__exp, "saveCaptureInstantNote", { enumerable: true, get: () => saveCaptureInstantNote });
Object.defineProperty(__exp, "splitBatchCaptureLines", { enumerable: true, get: () => splitBatchCaptureLines });
Object.defineProperty(__exp, "computeSmartGhost", { enumerable: true, get: () => computeSmartGhost });
Object.defineProperty(__exp, "createCaptureUndoManager", { enumerable: true, get: () => createCaptureUndoManager });
Object.defineProperty(__exp, "renderBatchCaptureBar", { enumerable: true, get: () => renderBatchCaptureBar });
Object.defineProperty(__exp, "syncBatchCaptureBox", { enumerable: true, get: () => syncBatchCaptureBox });
Object.defineProperty(__exp, "handleExtendedOmnibarKey", { enumerable: true, get: () => handleExtendedOmnibarKey });
Object.defineProperty(__exp, "attachCaptureLayoutObserver", { enumerable: true, get: () => attachCaptureLayoutObserver });
});
__def("nlp-entry.js", function(__req, __exp) {
const { registerChunk } = __req("core/chunks.js");
const { EXTENDED_SUBJECT_ALIASES, TAG_META, addMinutesToClock } = __req("nlp/temporal-db.js");
const { parseTemporalEntities } = __req("nlp/temporal-parser.js");
const { predictOmnibarAI } = __req("nlp/ai-classifier.js");
const { analyzeOmnibarInput, resolveSubjectId } = __req("nlp/omnibar-analyzer.js");
const { renderOmnibarAfterCommit, renderOmnibarDisambigBanner, renderOmnibarPreview, renderOmnibarStep2Panel } = __req("nlp/omnibar-step2.js");
const { attachCaptureLayoutObserver, computeSmartGhost, createCaptureUndoManager, handleExtendedOmnibarKey, renderBatchCaptureBar, saveCaptureInstantNote, splitBatchCaptureLines, syncBatchCaptureBox } = __req("nlp/quick-capture-ux.js");
const NLP_ENGINE = {
version: 'noema-micro-nlu-v1',
parseTemporal: parseTemporalEntities,
analyzeOmnibar: analyzeOmnibarInput,
resolveSubject: resolveSubjectId,
predictAI: predictOmnibarAI,
renderDisambig: renderOmnibarDisambigBanner,
renderPreview: renderOmnibarPreview,
renderStep2: renderOmnibarStep2Panel,
renderAfterCommit: renderOmnibarAfterCommit,
splitBatchCaptureLines,
computeSmartGhost,
createCaptureUndoManager,
renderBatchCaptureBar,
syncBatchCaptureBox,
saveCaptureInstantNote,
handleExtendedOmnibarKey,
attachCaptureLayoutObserver,
addMinutesToClock,
SUBJECT_ALIASES: EXTENDED_SUBJECT_ALIASES,
TAG_META
};
registerChunk('nlp', NLP_ENGINE);
globalThis.__LANDSCAPE_NLP__ = NLP_ENGINE;
Object.defineProperty(__exp, "NLP_ENGINE", { enumerable: true, get: () => NLP_ENGINE });
});
__req("nlp-entry.js");
})();
//# sourceMappingURL=nlp.js.map