/**
 * @fileoverview Order-Independent Bilingual (EN + ZH) Chrono/Duckling-Grade
 * Temporal, Duration, Clock-Time, Priority & Ambiguity Disambiguation Parser.
 * Pure ES module, zero network calls, zero unsafe sinks.
 */
import {
  DAYPART_TIMES,
  DURATION_PHRASES,
  EN_MONTHS,
  EN_WEEKDAYS,
  HOLIDAY_ANCHORS,
  SEASON_MONTHS,
  ZH_WEEKDAYS,
  addCalendarDays,
  addCalendarMonths,
  addMinutesToClock,
  daysInCalendarMonth,
  endOfMonthKey,
  formatDateKey,
  isValidCalendarDate,
  mondayIndexOf,
  nextOccurrenceOfMonthDay,
  nextWeekdayKey,
  parseDateKeyParts,
  parseEnNumber,
  parseZhNumber
} from './temporal-db.js';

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

/**
 * Replace a regex match span cleanly and optionally strip a directly attached
 * dangling EN/ZH preposition immediately before it.
 */
function stripFirst(text, re, preTokens = '(?:due\\s+(?:on|by|at|in)?|due|by|on|at|before|until|within)') {
  const m = re.exec(text);
  if (!m) return null;
  let start = m.index;
  let end = m.index + m[0].length;
  // Preserve leading whitespace if regex consumed it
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
  // If ZH marker like 于/在 sits immediately before a matched span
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

function applyMeridiem(hr, mer) {
  const m = (mer || '').toLowerCase();
  if (m === 'pm' && hr >= 1 && hr <= 11) return hr + 12;
  if (m === 'am' && hr === 12) return 0;
  return hr;
}

function collectWeekdaySet(segment, dict, wordPattern) {
  const set = new Set();
  if (wordPattern) {
    let m;
    while ((m = wordPattern.exec(segment)) !== null) {
      const d = dict[m[1].toLowerCase()];
      if (d !== undefined) set.add(d);
    }
    return set;
  }
  for (const ch of segment) {
    const d = dict[ch];
    if (d !== undefined) set.add(d);
  }
  return set;
}

function extractRecurrenceStage(rest) {
  const enEveryRe = new RegExp(
    `(?:^|\\s)every\\s+(${WEEKDAY_PAT}(?:(?:\\s*,\\s*|\\s+and\\s+|\\s+)${WEEKDAY_PAT})*)(?=\\s|$|[.,;!?])`,
    'i'
  );
  const enEveryHit = stripFirst(rest, enEveryRe);
  if (enEveryHit) {
    const daysSet = collectWeekdaySet(enEveryHit.match[1], EN_WEEKDAYS, new RegExp(`\\b(${WEEKDAY_PAT})\\b`, 'gi'));
    if (daysSet.size) {
      return { repeat: 'weekly', repeatDays: Array.from(daysSet).sort((a, b) => a - b), repeatPhrase: enEveryHit.matchedText, rest: enEveryHit.rest };
    }
  }
  const zhEveryHit = stripFirst(rest, /每(?:周|星期|礼拜)([一二三四五六日天七](?:[、,，\s和与]?[一二三四五六日天七])*)/);
  if (zhEveryHit) {
    const daysSet = collectWeekdaySet(zhEveryHit.match[1], ZH_WEEKDAYS, null);
    if (daysSet.size) {
      return { repeat: 'weekly', repeatDays: Array.from(daysSet).sort((a, b) => a - b), repeatPhrase: zhEveryHit.matchedText, rest: zhEveryHit.rest };
    }
  }
  const simpleRules = [
    { reEn: /(?:^|\s)(?:every\s+day|daily)(?=\s|$|[.,;!?])/i, reZh: /每天|每日/, repeat: 'daily', repeatDays: [0, 1, 2, 3, 4, 5, 6] },
    { reEn: /(?:^|\s)(?:every\s+weekday|weekdays)(?=\s|$|[.,;!?])/i, reZh: /每?工作日/, repeat: 'weekdays', repeatDays: [0, 1, 2, 3, 4] },
    { reEn: /(?:^|\s)(?:every\s+week|weekly)(?=\s|$|[.,;!?])/i, reZh: /每周|每星期|每礼拜/, repeat: 'weekly', repeatDays: [] }
  ];
  for (const rule of simpleRules) {
    const hit = stripFirst(rest, rule.reEn) || stripFirst(rest, rule.reZh);
    if (hit) return { repeat: rule.repeat, repeatDays: rule.repeatDays, repeatPhrase: hit.matchedText, rest: hit.rest };
  }
  return null;
}

function extractExplicitFullDateStage(rest) {
  for (const re of [/(?:^|\s)(\d{4})[-/](\d{1,2})[-/](\d{1,2})(?=\s|$)/, /(\d{4})\s*年\s*(\d{1,2})\s*月\s*(\d{1,2})\s*[日号]?/]) {
    const hit = stripFirst(rest, re);
    if (!hit) continue;
    const y = parseInt(hit.match[1], 10);
    const m = parseInt(hit.match[2], 10);
    const d = parseInt(hit.match[3], 10);
    if (isValidCalendarDate(y, m, d)) return { dueDate: formatDateKey(y, m, d), duePhrase: hit.matchedText, rest: hit.rest };
  }
  const enFullHit = stripFirst(rest, new RegExp(`(?:^|\\s)(${MONTH_PAT})\\.?\\s+(${EN_ORD_PAT}),?\\s+(\\d{4})(?=\\s|$)`, 'i'));
  if (enFullHit) {
    const m = EN_MONTHS[enFullHit.match[1].toLowerCase()];
    const d = parseOrdOrDay(enFullHit.match[2]);
    const y = parseInt(enFullHit.match[3], 10);
    if (m && isValidCalendarDate(y, m, d)) return { dueDate: formatDateKey(y, m, d), duePhrase: enFullHit.matchedText, rest: enFullHit.rest };
  }
  return null;
}

function resolveYearSeasonOrMonthDay(targetYear, seasonTok, mNum, dNum) {
  if (seasonTok) {
    const sm = SEASON_MONTHS[seasonTok] || SEASON_MONTHS[seasonTok.toLowerCase()] || 6;
    return formatDateKey(targetYear, sm, 1);
  }
  if (!mNum || mNum < 1 || mNum > 12) return '';
  const mr = Math.round(mNum);
  const clamped = Math.min(Math.max(1, Math.round(dNum || 1)), daysInCalendarMonth(targetYear, mr));
  return formatDateKey(targetYear, mr, clamped);
}

function extractCompoundRelativeDateStage(rest, baseParts) {
  const zhHit = stripFirst(rest, /(明年|后年|大后年|今年)\s*(?:(\d{1,2}|[一二两三四五六七八九十]{1,3})\s*月(?:\s*(\d{1,2}|[一二两三四五六七八九十]{1,3})\s*[日号]?)?|(春天|春季|春|夏天|夏季|夏|秋天|秋季|秋|冬天|冬季|冬))/);
  if (zhHit) {
    const yDelta = zhHit.match[1] === '今年' ? 0 : zhHit.match[1] === '明年' ? 1 : zhHit.match[1] === '后年' ? 2 : 3;
    const mNum = zhHit.match[2] ? parseZhNumber(zhHit.match[2]) : 0;
    const dNum = zhHit.match[3] ? parseZhNumber(zhHit.match[3]) : 1;
    const dueDate = resolveYearSeasonOrMonthDay(baseParts.year + yDelta, zhHit.match[4], mNum, dNum);
    if (dueDate) return { dueDate, duePhrase: zhHit.matchedText, rest: zhHit.rest };
  }
  const enRe = new RegExp(`(?:^|\\s)(this|next)\\s+year(?:\\s+(?:in|on))?\\s+(?:(${MONTH_PAT})(?:\\s+(${EN_ORD_PAT}))?|(spring|summer|autumn|fall|winter))(?=\\s|$)`, 'i');
  const enHit = stripFirst(rest, enRe);
  if (enHit) {
    const yDelta = enHit.match[1].toLowerCase() === 'next' ? 1 : 0;
    const mNum = enHit.match[2] ? EN_MONTHS[enHit.match[2].toLowerCase()] : 0;
    const dNum = enHit.match[3] ? parseOrdOrDay(enHit.match[3]) : 1;
    const dueDate = resolveYearSeasonOrMonthDay(baseParts.year + yDelta, enHit.match[4], mNum, dNum);
    if (dueDate) return { dueDate, duePhrase: enHit.matchedText, rest: enHit.rest };
  }
  const moHit = stripFirst(rest, /(下下个月|下个月|下月|这个月|本月)\s*(\d{1,2}|[一二两三四五六七八九十]{1,3})\s*[日号]/);
  if (moHit) {
    const moDelta = moHit.match[1] === '下下个月' ? 2 : (moHit.match[1] === '这个月' || moHit.match[1] === '本月') ? 0 : 1;
    const dNum = Math.round(parseZhNumber(moHit.match[2]) || 1);
    const totalMo = baseParts.year * 12 + (baseParts.month - 1) + moDelta;
    const tY = Math.floor(totalMo / 12);
    const tM = ((totalMo % 12) + 12) % 12 + 1;
    return { dueDate: formatDateKey(tY, tM, Math.min(Math.max(1, dNum), daysInCalendarMonth(tY, tM))), duePhrase: moHit.matchedText, rest: moHit.rest };
  }
  return null;
}

function extractRelativeOffsetDateStage(rest, baseDay) {
  const enPostHit = stripFirst(rest, new RegExp(`(?:^|\\s)(${EN_NUM_SEQ})\\s+(fortnights?|days?|weeks?|months?|years?)\\s+(?:later|from\\s+now|afterwards?|ahead|hence|away)(?=\\s|$|[.,;!?])`, 'i'));
  if (enPostHit) {
    const qty = parseEnNumber(enPostHit.match[1]);
    if (Number.isFinite(qty) && qty > 0) return { dueDate: applyEnUnitOffset(baseDay, qty, enPostHit.match[2]), duePhrase: enPostHit.matchedText, rest: enPostHit.rest };
  }
  const enPreHit = stripFirst(rest, new RegExp(`(?:^|\\s)(in|after|within)\\s+(${EN_NUM_SEQ})\\s+(fortnights?|days?|weeks?|months?|years?)(?=\\s|$|[.,;!?])`, 'i'), '(?:due\\s+(?:on|by)?|due|by)');
  if (enPreHit) {
    const qty = parseEnNumber(enPreHit.match[2]);
    if (Number.isFinite(qty) && qty > 0) return { dueDate: applyEnUnitOffset(baseDay, qty, enPreHit.match[3]), duePhrase: enPreHit.matchedText, rest: enPreHit.rest };
  }
  const plusHit = stripFirst(rest, /(?:^|\s)\+(\d{1,3})(d|w|m)?(?=\s|$)/i);
  if (plusHit) {
    const n = Math.min(365, parseInt(plusHit.match[1], 10));
    const unitCode = (plusHit.match[2] || 'd').toLowerCase();
    const dueDate = unitCode === 'w' ? addCalendarDays(baseDay, n * 7) : unitCode === 'm' ? addCalendarMonths(baseDay, n) : addCalendarDays(baseDay, n);
    return { dueDate, duePhrase: plusHit.matchedText, rest: plusHit.rest };
  }
  const zhPostHit = stripFirst(rest, new RegExp(`(?:过|再过)?(${ZH_NUM_SEQ})\\s*(个)?(天|日|周|星期|礼拜|月|年)(?:之后|以后|后)`));
  if (zhPostHit) {
    const qty = parseZhNumber(zhPostHit.match[1]);
    if (Number.isFinite(qty) && qty > 0) {
      const unit = zhPostHit.match[2] === '个' && zhPostHit.match[3] === '月' ? '个月' : zhPostHit.match[3];
      return { dueDate: applyZhUnitOffset(baseDay, qty, unit), duePhrase: zhPostHit.matchedText, rest: zhPostHit.rest };
    }
  }
  const zhGuoHit = stripFirst(rest, new RegExp(`(?:过|再过)(${ZH_NUM_SEQ})(个)?(天|日|周|星期|礼拜|月|年)`));
  if (zhGuoHit) {
    const qty = parseZhNumber(zhGuoHit.match[1]);
    if (Number.isFinite(qty) && qty > 0) return { dueDate: applyZhUnitOffset(baseDay, qty, zhGuoHit.match[3]), duePhrase: zhGuoHit.matchedText, rest: zhGuoHit.rest };
  }
  return null;
}

function buildClockOffsetResult(nowDate, qty, mult, hit) {
  if (!Number.isFinite(qty) || qty <= 0) return null;
  const offsetMinutes = Math.round(qty * mult);
  const clk = addMinutesToClock(nowDate, offsetMinutes);
  return { offsetMinutes, timeStr: clk.timeStr, timePhrase: hit.matchedText, dateKey: clk.dateKey, rest: hit.rest };
}

function extractClockOffsetStage(rest, nowDate) {
  const enPostHit = stripFirst(rest, new RegExp(`(?:^|\\s)(${EN_NUM_SEQ})\\s*(hrs?|hours?|mins?|minutes?|m|h)\\s+(?:later|from\\s+now|afterwards?|ahead|hence|away)(?=\\s|$|[.,;!?])`, 'i'));
  if (enPostHit) {
    const res = buildClockOffsetResult(nowDate, parseEnNumber(enPostHit.match[1]), /^h/i.test(enPostHit.match[2]) ? 60 : 1, enPostHit);
    if (res) return res;
  }
  const enPreHit = stripFirst(rest, new RegExp(`(?:^|\\s)(in|after|within)\\s+(${EN_NUM_SEQ})\\s*(hrs?|hours?|mins?|minutes?|m|h)(?=\\s|$|[.,;!?])`, 'i'), '(?:due|at|before|by)');
  if (enPreHit) {
    const res = buildClockOffsetResult(nowDate, parseEnNumber(enPreHit.match[2]), /^h/i.test(enPreHit.match[3]) ? 60 : 1, enPreHit);
    if (res) return res;
  }
  const zhMult = (u) => (u === '小时' || u === '钟头') ? 60 : (u === '刻钟' ? 15 : 1);
  for (const re of [
    new RegExp(`(?:过|再过)?(${ZH_NUM_SEQ})(个)?(分钟|分|小时|钟头|刻钟)(?:之后|以后|后)`),
    new RegExp(`(?:过|再过)(${ZH_NUM_SEQ})(个)?(分钟|分|小时|钟头|刻钟)`)
  ]) {
    const hit = stripFirst(rest, re);
    if (!hit) continue;
    const res = buildClockOffsetResult(nowDate, parseZhNumber(hit.match[1]), zhMult(hit.match[3]), hit);
    if (res) return res;
  }
  return null;
}

function buildAnchorTables(baseDay, baseParts, state) {
  const firstOfNextMonth = () => addCalendarMonths(formatDateKey(baseParts.year, baseParts.month, 1), 1);
  const endOfNextMonth = () => {
    const nxP = parseDateKeyParts(firstOfNextMonth());
    return endOfMonthKey(nxP.year, nxP.month);
  };
  const endOfWorkWeek = () => {
    const dow = mondayIndexOf(baseDay);
    return addCalendarDays(baseDay, dow <= 4 ? (4 - dow) : (11 - dow));
  };
  const thisWeekend = () => addCalendarDays(baseDay, (5 - mondayIndexOf(baseDay) + 7) % 7 || 7);
  const nextTerm = () => (baseParts.month <= 6 ? formatDateKey(baseParts.year, 9, 1) : formatDateKey(baseParts.year + 1, 2, 1));
  const enRules = [
    [/(?:^|\s)(?:the\s+)?day\s+after\s+tomorrow(?=\s|$|[.,;!?])/i, () => addCalendarDays(baseDay, 2)],
    [/(?:^|\s)overmorrow(?=\s|$|[.,;!?])/i, () => addCalendarDays(baseDay, 2)],
    [/(?:^|\s)(?:the\s+)?week\s+after\s+next(?=\s|$|[.,;!?])/i, () => addCalendarDays(baseDay, 7 - mondayIndexOf(baseDay) + 7)],
    [/(?:^|\s)(?:the\s+)?month\s+after\s+next(?=\s|$|[.,;!?])/i, () => `${addCalendarMonths(formatDateKey(baseParts.year, baseParts.month, 1), 2).slice(0, 7)}-01`],
    [/(?:^|\s)(?:the\s+)?year\s+after\s+next(?=\s|$|[.,;!?])/i, () => formatDateKey(baseParts.year + 2, 1, 1)],
    [/(?:^|\s)(?:by\s+the\s+|at\s+the\s+)?end\s+of\s+next\s+month(?=\s|$|[.,;!?])/i, endOfNextMonth],
    [/(?:^|\s)(?:at\s+the\s+|by\s+the\s+)?(?:start|beginning)\s+of\s+next\s+month(?=\s|$|[.,;!?])/i, firstOfNextMonth],
    [/(?:^|\s)(?:by\s+the\s+|at\s+the\s+)?(?:end\s+of\s+(?:the\s+|this\s+)?month|eom)(?=\s|$|[.,;!?])/i, () => endOfMonthKey(baseParts.year, baseParts.month)],
    [/(?:^|\s)(?:by\s+the\s+|at\s+the\s+)?(?:end\s+of\s+(?:the\s+|this\s+)?week|eow)(?=\s|$|[.,;!?])/i, endOfWorkWeek],
    [/(?:^|\s)(?:by\s+the\s+|at\s+the\s+)?(?:end\s+of\s+(?:the\s+|this\s+)?year|eoy)(?=\s|$|[.,;!?])/i, () => formatDateKey(baseParts.year, 12, 31)],
    [/(?:^|\s)(?:at\s+the\s+)?(?:start|beginning)\s+of\s+next\s+year(?=\s|$|[.,;!?])/i, () => formatDateKey(baseParts.year + 1, 1, 1)],
    [/(?:^|\s)next\s+semester|next\s+term(?=\s|$|[.,;!?])/i, nextTerm],
    [/(?:^|\s)next\s+weekend(?=\s|$|[.,;!?])/i, () => nextWeekdayKey(baseDay, 5, true)],
    [/(?:^|\s)(?:this\s+)?(?:weekend|wknd)(?=\s|$|[.,;!?])/i, thisWeekend],
    [/(?:^|\s)next\s+week(?=\s|$|[.,;!?])/i, () => addCalendarDays(baseDay, 7 - mondayIndexOf(baseDay))],
    [/(?:^|\s)this\s+week(?=\s|$|[.,;!?])/i, () => { const dow = mondayIndexOf(baseDay); return dow <= 4 ? addCalendarDays(baseDay, 4 - dow) : baseDay; }],
    [/(?:^|\s)next\s+month(?=\s|$|[.,;!?])/i, firstOfNextMonth],
    [/(?:^|\s)next\s+year(?=\s|$|[.,;!?])/i, () => formatDateKey(baseParts.year + 1, 1, 1)],
    [/(?:^|\s)(?:today|tod|tonight)(?=\s|$|[.,;!?])/i, (mText) => { if (/tonight/i.test(mText) && !state.impliedTimeStr) { state.impliedTimeStr = DAYPART_TIMES.tonight; state.impliedEvening = true; } return baseDay; }],
    [/(?:^|\s)(?:tomorrow|tmrw|tmw)(?=\s|$|[.,;!?])/i, () => addCalendarDays(baseDay, 1)],
    [/(?:^|\s)yesterday(?=\s|$|[.,;!?])/i, () => addCalendarDays(baseDay, -1)]
  ];
  const zhRules = [
    [/大后天/, () => addCalendarDays(baseDay, 3)],
    [/后天/, () => addCalendarDays(baseDay, 2)],
    [/明早/, () => { state.impliedTimeStr = '08:00'; return addCalendarDays(baseDay, 1); }],
    [/明晚/, () => { state.impliedTimeStr = '20:00'; state.impliedEvening = true; return addCalendarDays(baseDay, 1); }],
    [/(?:明天|明日)/, () => addCalendarDays(baseDay, 1)],
    [/今早/, () => { state.impliedTimeStr = '08:00'; return baseDay; }],
    [/今晚/, () => { state.impliedTimeStr = '20:00'; state.impliedEvening = true; return baseDay; }],
    [/(?:今天|今日)/, () => baseDay],
    [/(?:昨天|昨日)/, () => addCalendarDays(baseDay, -1)],
    [/大后年/, () => formatDateKey(baseParts.year + 3, 1, 1)],
    [/后年/, () => formatDateKey(baseParts.year + 2, 1, 1)],
    [/明年初/, () => formatDateKey(baseParts.year + 1, 1, 1)],
    [/明年/, () => formatDateKey(baseParts.year + 1, 1, 1)],
    [/(?:今年底|年底)/, () => formatDateKey(baseParts.year, 12, 31)],
    [/下下个月/, () => addCalendarMonths(formatDateKey(baseParts.year, baseParts.month, 1), 2)],
    [/下月底/, endOfNextMonth],
    [/下月初/, firstOfNextMonth],
    [/(?:本月底|这个月底|月底)/, () => endOfMonthKey(baseParts.year, baseParts.month)],
    [/(?:下个月|下月)/, firstOfNextMonth],
    [/下学期/, nextTerm],
    [/下下周/, () => addCalendarDays(baseDay, 7 - mondayIndexOf(baseDay) + 7)],
    [/下周末/, () => nextWeekdayKey(baseDay, 5, true)],
    [/(?:本周末|这周末|周末)/, thisWeekend],
    [/(?:本周五底|本周底)/, endOfWorkWeek]
  ];
  return [enRules, zhRules];
}

function extractCalendarAnchorStage(rest, baseDay, baseParts, state) {
  for (const table of buildAnchorTables(baseDay, baseParts, state)) {
    for (const [re, fn] of table) {
      const hit = stripFirst(rest, re);
      if (hit) return { dueDate: fn(hit.matchedText), duePhrase: hit.matchedText, rest: hit.rest };
    }
  }
  return null;
}

function extractWeekdayDateStage(rest, baseDay) {
  const zhWdHit = stripFirst(rest, /(下周|下星期|下礼拜|本周|这周|周|星期|礼拜)([一二三四五六日天七])/);
  if (zhWdHit) {
    const targetDow = ZH_WEEKDAYS[zhWdHit.match[2]];
    if (targetDow !== undefined) {
      return { dueDate: nextWeekdayKey(baseDay, targetDow, zhWdHit.match[1].startsWith('下')), duePhrase: zhWdHit.matchedText, rest: zhWdHit.rest };
    }
  }
  const zhNextWeekHit = stripFirst(rest, /(?:下周|下星期|下礼拜)/);
  if (zhNextWeekHit) return { dueDate: addCalendarDays(baseDay, 7 - mondayIndexOf(baseDay)), duePhrase: zhNextWeekHit.matchedText, rest: zhNextWeekHit.rest };
  const enWdHit = stripFirst(rest, new RegExp(`(?:^|\\s)(?:(next|this|coming)\\s+)?(${WEEKDAY_PAT})(?=\\s|$|[.,;!?])`, 'i'));
  if (enWdHit) {
    const targetDow = EN_WEEKDAYS[enWdHit.match[2].toLowerCase()];
    const mod = (enWdHit.match[1] || '').toLowerCase();
    return { dueDate: nextWeekdayKey(baseDay, targetDow, mod === 'next'), duePhrase: enWdHit.matchedText, rest: enWdHit.rest };
  }
  return null;
}

function extractSlashMonthDay(rest, baseDay) {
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
    const cleanBefore = preCtx.replace(/(?:^|\s)(?:due\s+(?:on|by|at|in)?|due|by|on|at|before|until|within)\s*$/i, ' ').replace(/(在|于|将于)\s*$/, '');
    return { dueDate: nextOccurrenceOfMonthDay(baseDay, m, d), duePhrase: rest.slice(matchStart, matchEnd).trim(), rest: `${cleanBefore} ${postCtx}`.replace(/\s+/g, ' ').trim() };
  }
  return null;
}

function extractMonthDayOrHolidayStage(rest, baseDay) {
  const zhMdHit = stripFirst(rest, /(\d{1,2})\s*月\s*(\d{1,2})\s*[日号]/);
  if (zhMdHit) {
    const m = parseInt(zhMdHit.match[1], 10);
    const d = parseInt(zhMdHit.match[2], 10);
    if (m >= 1 && m <= 12 && d >= 1 && d <= 31) return { dueDate: nextOccurrenceOfMonthDay(baseDay, m, d), duePhrase: zhMdHit.matchedText, rest: zhMdHit.rest };
  }
  const enMdHit = stripFirst(rest, new RegExp(`(?:^|\\s)(${MONTH_PAT})\\.?\\s+(${EN_ORD_PAT})(?=\\s|$|[.,;!?])`, 'i'));
  if (enMdHit) {
    const m = EN_MONTHS[enMdHit.match[1].toLowerCase()];
    const d = parseOrdOrDay(enMdHit.match[2]);
    if (m && d >= 1 && d <= 31) return { dueDate: nextOccurrenceOfMonthDay(baseDay, m, d), duePhrase: enMdHit.matchedText, rest: enMdHit.rest };
  }
  const enDmHit = stripFirst(rest, new RegExp(`(?:^|\\s)(${EN_ORD_PAT})\\s+(?:of\\s+)?(${MONTH_PAT})\\.?(?=\\s|$|[.,;!?])`, 'i'));
  if (enDmHit) {
    const d = parseOrdOrDay(enDmHit.match[1]);
    const m = EN_MONTHS[enDmHit.match[2].toLowerCase()];
    if (m && d >= 1 && d <= 31) return { dueDate: nextOccurrenceOfMonthDay(baseDay, m, d), duePhrase: enDmHit.matchedText, rest: enDmHit.rest };
  }
  const slashHit = extractSlashMonthDay(rest, baseDay);
  if (slashHit) return slashHit;
  for (const hol of HOLIDAY_ANCHORS) {
    const hit = stripFirst(rest, hol.re);
    if (hit) return { dueDate: nextOccurrenceOfMonthDay(baseDay, hol.month, hol.day), duePhrase: hit.matchedText, rest: hit.rest };
  }
  return null;
}

const ZH_PM_PERIODS = new Set(['下午', '傍晚', '晚上', '今晚', '明晚']);

function extractZhClockTime(rest, baseDay, state, allowDueDate) {
  const hit = stripFirst(rest, /(凌晨|早上|早晨|上午|中午|下午|傍晚|晚上|今晚|明晚|明早)?(\d{1,2}|[零一二两三四五六七八九十]{1,3})[点时](半|一刻|三刻|(\d{1,2}|[零一二三四五六七八九十]{1,3})分?)?/);
  if (!hit) return null;
  const period = hit.match[1] || '';
  let hr = Math.round(parseZhNumber(hit.match[2]));
  const tail = hit.match[3] || '';
  const min = tail === '半' ? 30 : tail === '一刻' ? 15 : tail === '三刻' ? 45 : (hit.match[4] ? Math.round(parseZhNumber(hit.match[4]) || 0) : 0);
  if ((ZH_PM_PERIODS.has(period) || (!period && state.impliedEvening)) && hr >= 1 && hr <= 11) hr += 12;
  else if (period === '中午' && hr >= 1 && hr <= 10) hr += 12;
  if (hr < 0 || hr > 23 || min < 0 || min > 59) return null;
  const result = { timeStr: `${pad2Str(hr)}:${pad2Str(min)}`, timePhrase: hit.matchedText, rest: hit.rest };
  if ((period === '明早' || period === '明晚') && !state.dueDate && allowDueDate) {
    result.dueDate = addCalendarDays(baseDay, 1);
    result.duePhrase = period;
  }
  return result;
}

function extractClockTimeStage(rest, baseDay, state, allowDueDate) {
  const zhHit = extractZhClockTime(rest, baseDay, state, allowDueDate);
  if (zhHit) return zhHit;
  const colonHit = stripFirst(rest, /(?:^|\s)(\d{1,2}):(\d{2})(?:\s*(am|pm))?(?=\s|$|[.,;!?])/i, '(?:at|by|around|before)');
  if (colonHit) {
    const hr = applyMeridiem(parseInt(colonHit.match[1], 10), colonHit.match[3]);
    const min = parseInt(colonHit.match[2], 10);
    if (hr >= 0 && hr <= 23 && min >= 0 && min <= 59) return { timeStr: `${pad2Str(hr)}:${pad2Str(min)}`, timePhrase: colonHit.matchedText, rest: colonHit.rest };
  }
  const ampmHit = stripFirst(rest, /(?:^|\s)(\d{1,2})\s*(am|pm)(?=\s|$|[.,;!?])/i, '(?:at|by|around|before)');
  if (ampmHit) {
    const hr = applyMeridiem(parseInt(ampmHit.match[1], 10), ampmHit.match[2]);
    if (hr >= 0 && hr <= 23) return { timeStr: `${pad2Str(hr)}:00`, timePhrase: ampmHit.matchedText, rest: ampmHit.rest };
  }
  const pastToHit = stripFirst(rest, /(?:^|\s)(half\s+past|quarter\s+past|quarter\s+to)\s+(\d{1,2}|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)(?:\s*(am|pm))?(?=\s|$|[.,;!?])/i, '(?:at|by|around)');
  if (pastToHit) {
    const kind = pastToHit.match[1].toLowerCase().replace(/\s+/g, ' ');
    let hr = Math.round(parseEnNumber(pastToHit.match[2]) || 0);
    let min = kind === 'half past' ? 30 : 15;
    if (kind === 'quarter to') { hr = hr === 1 ? 12 : hr - 1; min = 45; }
    hr = applyMeridiem(hr, pastToHit.match[3]);
    if (hr >= 0 && hr <= 23) return { timeStr: `${pad2Str(hr)}:${pad2Str(min)}`, timePhrase: pastToHit.matchedText, rest: pastToHit.rest };
  }
  const oclockHit = stripFirst(rest, /(?:^|\s)(?:at\s+)?(\d{1,2})\s*o'?clock(?=\s|$|[.,;!?])/i);
  if (oclockHit) {
    const hr = parseInt(oclockHit.match[1], 10);
    if (hr >= 0 && hr <= 23) return { timeStr: `${pad2Str(hr)}:00`, timePhrase: oclockHit.matchedText, rest: oclockHit.rest };
  }
  const specialHit = stripFirst(rest, /(?:^|\s)(at\s+)?(noon|midday|midnight)(?=\s|$|[.,;!?])/i);
  if (specialHit) {
    return { timeStr: specialHit.match[2].toLowerCase() === 'midnight' ? '00:00' : '12:00', timePhrase: specialHit.matchedText, rest: specialHit.rest };
  }
  return state.impliedTimeStr ? { timeStr: state.impliedTimeStr, timePhrase: '', rest } : null;
}

function detectDurationCueBefore(beforeText) {
  const tail = String(beforeText || '').trim();
  return /(?:^|\s)(?:for|takes?|taking|about|around|approx(?:imately)?|estimated?|est\.?|spend(?:ing)?|lasts?|duration)$/i.test(tail)
    || /(用时|耗时|预计|大概|大约|大约需要|需要|持续)$/.test(tail);
}

function matchRawDuration(rest, offsetMinutes) {
  const compEn = stripFirst(rest, /(?:^|\s)(?:for\s+)?(\d+(?:\.\d+)?)\s*(?:h|hr|hrs|hours?)\s*(?:and\s+)?(\d+)\s*(?:m|min|mins|minutes?)(?=\s|$|[.,;!?])/i, '(?:for|takes?|about|around|est(?:imated)?)');
  if (compEn) {
    const mins = Math.round(parseFloat(compEn.match[1]) * 60 + parseInt(compEn.match[2], 10));
    if (mins > 0) return { mins, phrase: compEn.matchedText, isPomo: false, hasCue: /^for\s/i.test(compEn.matchedText) || detectDurationCueBefore(compEn.before), rest: compEn.rest };
  }
  const compZh = stripFirst(rest, /(\d+(?:\.\d+)?)\s*小时\s*(\d{1,2})\s*分(?:钟)?/);
  if (compZh) {
    const mins = Math.round(parseFloat(compZh.match[1]) * 60 + parseInt(compZh.match[2], 10));
    if (mins > 0) return { mins, phrase: compZh.matchedText, isPomo: false, hasCue: detectDurationCueBefore(compZh.before), rest: compZh.rest };
  }

  const lowerRest = rest.toLowerCase();
  for (const entry of DURATION_PHRASES) {
    const idx = lowerRest.indexOf(entry.key);
    if (idx < 0) continue;
    const isAscii = /^[a-z0-9]/i.test(entry.key);
    if (isAscii && (/[a-z0-9]/i.test(idx > 0 ? lowerRest[idx - 1] : ' ') || /[a-z0-9]/i.test(idx + entry.key.length < lowerRest.length ? lowerRest[idx + entry.key.length] : ' '))) continue;
    const hit = stripFirst(rest, new RegExp(`${isAscii ? '(?:^|\\s)(for\\s+)?' : ''}${escapeRegex(entry.key)}${isAscii ? '(?=\\s|$|[.,;!?])' : ''}`, 'i'), '(?:for|takes?|about|around|est(?:imated)?)');
    if (hit) return { mins: entry.minutes, phrase: hit.matchedText, isPomo: entry.pomodoro, hasCue: /^for\s/i.test(hit.matchedText) || detectDurationCueBefore(hit.before), rest: hit.rest };
  }

  const spelledHit = stripFirst(rest, new RegExp(`(?:^|\\s)(for\\s+)?(${EN_NUM_SEQ})[-\\s]+(hrs?|hours?|mins?|minutes?)(?=\\s|$|[.,;!?])`, 'i'), '(?:for|takes?|about|around|est(?:imated)?)');
  if (spelledHit) {
    const qty = parseEnNumber(spelledHit.match[2]);
    if (Number.isFinite(qty) && qty > 0) return { mins: Math.round(qty * (/^h/i.test(spelledHit.match[3]) ? 60 : 1)), phrase: spelledHit.matchedText, isPomo: false, hasCue: Boolean(spelledHit.match[1]) || /-/.test(spelledHit.matchedText) || detectDurationCueBefore(spelledHit.before), rest: spelledHit.rest };
  }

  const zhM = /(^|\s|[^\x00-\x7f])(\d+(?:\.\d+)?)\s*(小时|个小时|钟头|分钟|分|个?番茄钟?)(?=\s|$|[^\x00-\x7f]|[.,;!?])/.exec(rest);
  if (zhM) {
    const startIdx = zhM.index + (zhM[1] || '').length;
    const qty = parseFloat(zhM[2]);
    if (Number.isFinite(qty) && qty > 0) {
      const unitTxt = zhM[3];
      const isPomo = unitTxt.includes('番茄');
      const beforeText = rest.slice(0, startIdx);
      const mult = (unitTxt.includes('小时') || unitTxt === '钟头') ? 60 : (isPomo ? 25 : 1);
      return {
        mins: Math.round(qty * mult),
        phrase: rest.slice(startIdx, zhM.index + zhM[0].length).trim(),
        isPomo,
        hasCue: detectDurationCueBefore(beforeText),
        rest: `${beforeText.replace(/(用时|耗时|预计|大概|大约|需要|持续)\s*$/, '')} ${rest.slice(zhM.index + zhM[0].length)}`.replace(/\s+/g, ' ').trim()
      };
    }
  }

  if (!offsetMinutes) {
    const asciiHit = stripFirst(rest, /(?:^|\s|[^\x00-\x7f])(for\s+)?(\d+(?:\.\d+)?)(?:-|\s*)(h|hr|hrs|hour|hours|m|min|mins|minute|minutes|pomo)(?=\s|$|[.,;!?]|[^\x00-\x7f])/i, '(?:for|takes?|taking|about|around|est(?:imated)?)');
    if (asciiHit) {
      const qty = parseFloat(asciiHit.match[2]);
      const unitStr = asciiHit.match[3].toLowerCase();
      if (Number.isFinite(qty) && qty > 0) {
        const isPomo = unitStr === 'pomo';
        const mult = unitStr.startsWith('h') ? 60 : (isPomo ? 25 : 1);
        return { mins: Math.round(qty * mult), phrase: asciiHit.matchedText, isPomo, hasCue: Boolean(asciiHit.match[1]) || /-/.test(asciiHit.matchedText) || detectDurationCueBefore(asciiHit.before), rest: asciiHit.rest };
      }
    }
  }
  return null;
}

function applyDurationStage(state, nowDate, opts, skip) {
  const hit = matchRawDuration(state.rest, state.offsetMinutes);
  if (!hit) return;
  state.rest = hit.rest;
  state.durationPhrase = hit.phrase;
  if (hit.mins <= 0 || state.offsetMinutes) return;

  const clampedDur = Math.max(5, Math.min(480, hit.mins));
  const isAmbiguous = !hit.hasCue && !state.dueDate && !state.timeStr && !hit.isPomo;
  if (!isAmbiguous) {
    state.estMinutes = clampedDur;
    return;
  }
  const laterClk = addMinutesToClock(nowDate, hit.mins);
  state.ambiguity = {
    kind: 'duration_or_later',
    rawPhrase: hit.phrase,
    minutes: hit.mins,
    resolvedLaterTime: laterClk.timeStr,
    resolvedLaterDate: laterClk.dateKey,
    defaultChoice: 'duration',
    resolved: opts.disambigChoice === 'later' ? 'later' : (opts.disambigChoice === 'duration' ? 'duration' : '')
  };
  if (opts.disambigChoice === 'later') {
    if (!skip('time')) { state.timeStr = laterClk.timeStr; state.timePhrase = hit.phrase; }
    if (!skip('dueDate')) { state.dueDate = laterClk.dateKey; state.duePhrase = hit.phrase; }
    state.estMinutes = 0;
    state.durationPhrase = '';
  } else {
    state.estMinutes = clampedDur;
  }
}

function extractPriorityStage(rest) {
  const expHit = stripFirst(rest, /(?:^|\s)(!!|!high|!urgent|!重要|!紧急|!low|!)(?=\s|$|[.,;!?])/i);
  if (expHit) {
    const tok = expHit.match[1].toLowerCase();
    const priority = tok === '!low' ? 'low' : 'high';
    const hwPriority = tok === '!low' ? 'low' : (tok === '!' ? 'i' : 'ui');
    return { priority, hwPriority, priorityPhrase: expHit.matchedText, rest: expHit.rest };
  }
  const rules = [
    [/(?:^|\s)(?:super\s+important|high\s+priority|top\s+priority|critical|urgent|asap)(?=\s|$|[.,;!?])/i, 'high', 'ui'],
    [/(十万火急|非常紧急|超级急|很急|加急|紧急|极其重要|非常重要)/, 'high', 'ui'],
    [/(?:^|\s)(?:low\s+priority|no\s+rush|whenever)(?=\s|$|[.,;!?])/i, 'low', 'low'],
    [/(不急|有空再做|低优先级)/, 'low', 'low']
  ];
  for (const [re, priority, hwPriority] of rules) {
    const hit = stripFirst(rest, re);
    if (hit) return { priority, hwPriority, priorityPhrase: hit.matchedText, rest: hit.rest };
  }
  return null;
}

/**
 * Parse natural time, date, duration, priority and ambiguity from free-form text
 * regardless of token order.
 *
 * @param {string} rawText
 * @param {{ baseDay?: string, now?: Date|number, zh?: boolean, disambigChoice?: ''|'duration'|'later' }} [opts]
 */
export function parseTemporalEntities(rawText, opts = {}) {
  const nowDate = opts.now instanceof Date
    ? opts.now
    : (typeof opts.now === 'number' ? new Date(opts.now) : new Date());
  const baseDay = opts.baseDay && /^\d{4}-\d{2}-\d{2}$/.test(opts.baseDay)
    ? opts.baseDay
    : formatDateKey(nowDate.getFullYear(), nowDate.getMonth() + 1, nowDate.getDate());
  const baseParts = parseDateKeyParts(baseDay);
  const skip = (slot) => Boolean(opts.suppressedSlots && (opts.suppressedSlots instanceof Set ? opts.suppressedSlots.has(slot) : opts.suppressedSlots.includes?.(slot)));

  const maskedLiterals = [];
  const initialRest = String(rawText || '').trim().replace(/"([^"\n]+)"|“([^”\n]+)”|「([^」\n]+)」/g, (full) => {
    const token = `\uE001${maskedLiterals.length}\uE002`;
    maskedLiterals.push(full);
    return token;
  });

  const state = {
    rest: initialRest,
    dueDate: '', duePhrase: '',
    timeStr: '', timePhrase: '',
    impliedTimeStr: '', impliedEvening: false,
    estMinutes: 0, durationPhrase: '',
    priority: '', hwPriority: '', priorityPhrase: '',
    ambiguity: null, offsetMinutes: 0,
    repeat: 'none', repeatDays: [], repeatPhrase: ''
  };

  const applyHit = (hit) => { if (hit) Object.assign(state, hit); };
  if (!skip('repeat')) applyHit(extractRecurrenceStage(state.rest));

  if (!skip('dueDate')) {
    applyHit(
      extractExplicitFullDateStage(state.rest)
      || extractCompoundRelativeDateStage(state.rest, baseParts)
      || extractRelativeOffsetDateStage(state.rest, baseDay)
    );
  }
  if (!skip('time')) {
    const clkHit = extractClockOffsetStage(state.rest, nowDate);
    if (clkHit) {
      state.offsetMinutes = clkHit.offsetMinutes;
      state.timeStr = clkHit.timeStr;
      state.timePhrase = clkHit.timePhrase;
      state.rest = clkHit.rest;
      if (!state.dueDate && !skip('dueDate')) { state.dueDate = clkHit.dateKey; state.duePhrase = clkHit.timePhrase; }
    }
  }
  if (!state.dueDate && !skip('dueDate')) {
    applyHit(
      extractCalendarAnchorStage(state.rest, baseDay, baseParts, state)
      || extractWeekdayDateStage(state.rest, baseDay)
      || extractMonthDayOrHolidayStage(state.rest, baseDay)
    );
  }
  if (!state.timeStr && !skip('time')) {
    applyHit(extractClockTimeStage(state.rest, baseDay, state, !skip('dueDate')));
  }
  if (!skip('duration')) applyDurationStage(state, nowDate, opts, skip);
  if (!skip('priority')) applyHit(extractPriorityStage(state.rest));

  let rest = state.rest.replace(/^[,.\-—:\s]+|[,.\s]+$/g, '').replace(/\s+/g, ' ').trim();
  if (maskedLiterals.length) rest = rest.replace(/\uE001(\d+)\uE002/g, (_, idx) => maskedLiterals[Number(idx)] ?? '');

  return {
    dueDate: state.dueDate, duePhrase: state.duePhrase,
    timeStr: state.timeStr, timePhrase: state.timePhrase,
    estMinutes: state.estMinutes, durationPhrase: state.durationPhrase,
    offsetMinutes: state.offsetMinutes,
    priority: state.priority, hwPriority: state.hwPriority, priorityPhrase: state.priorityPhrase,
    ambiguity: state.ambiguity,
    repeat: state.repeat, repeatDays: state.repeatDays, repeatPhrase: state.repeatPhrase,
    rest
  };
}
