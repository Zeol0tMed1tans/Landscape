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

  let rest = String(rawText || '').trim();
  const skip = (slot) => Boolean(opts.suppressedSlots && (opts.suppressedSlots instanceof Set ? opts.suppressedSlots.has(slot) : opts.suppressedSlots.includes?.(slot)));

  // Mask quoted literals ("...", “...”, 「...」) so internal temporal/day words stay verbatim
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

  /* ------------------------------------------------------------------ */
  /* 0. Bilingual Recurrence Extraction (EN + ZH)                       */
  /* ------------------------------------------------------------------ */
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

  /* ------------------------------------------------------------------ */
  /* 1. Explicit full dates (YYYY-MM-DD, YYYY/MM/DD, YYYY年M月D日, EN Y) */
  /* ------------------------------------------------------------------ */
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

  /* ------------------------------------------------------------------ */
  /* 2. Compound relative year/month + month/day/season                 */
  /* ------------------------------------------------------------------ */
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

  /* ------------------------------------------------------------------ */
  /* 3. EN + ZH Day / Week / Month / Year Relative Offsets              */
  /* ------------------------------------------------------------------ */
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

  /* ------------------------------------------------------------------ */
  /* 4. Explicit MINUTE / HOUR Time-Offsets (LOGICAL DEDUCTION -> Later)*/
  /* ------------------------------------------------------------------ */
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

  /* ------------------------------------------------------------------ */
  /* 5. Relative Calendar Anchors & Boundaries (EN + ZH)                */
  /* ------------------------------------------------------------------ */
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

  /* ------------------------------------------------------------------ */
  /* 6. Weekdays (EN + ZH) + Generic "next week" / "下周"               */
  /* ------------------------------------------------------------------ */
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

  /* ------------------------------------------------------------------ */
  /* 7. Month-Day & Holidays (EN + ZH)                                  */
  /* ------------------------------------------------------------------ */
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

  /* ------------------------------------------------------------------ */
  /* 8. Clock Time-of-Day (EN + ZH)                                     */
  /* ------------------------------------------------------------------ */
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

  /* ------------------------------------------------------------------ */
  /* 9. Duration Database + Logical Duration vs. Later Disambiguation   */
  /* ------------------------------------------------------------------ */
  let rawDurMins = 0;
  let durIsPomodoro = false;
  let durHasCue = false;

  const detectDurationCueBefore = (beforeText) => {
    const tail = String(beforeText || '').trim();
    return /(?:^|\s)(?:for|takes?|taking|about|around|approx(?:imately)?|estimated?|est\.?|spend(?:ing)?|lasts?|duration)$/i.test(tail)
      || /(用时|耗时|预计|大概|大约|大约需要|需要|持续)$/.test(tail);
  };

  if (!skip('duration')) {
    // 9a. Compound durations ("1h 30m", "1h30m", "1小时30分", "1小时半")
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

    // 9b. Lexicon phrases ("half an hour", "an hour and a half", "半小时", "一个半小时", "一刻钟", "two pomodoros")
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

    // 9c. Spelled-out EN numeric durations ("forty-five minutes", "twenty mins", "4 hours")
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

    // 9d. ZH numeric / short durations ("40分钟", "2小时", "1.5小时", "2个番茄钟")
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

    // 9e. Compact ASCII durations ("40m", "50min", "1.5h", "50-min", "2hrs")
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

    // Resolve duration vs ambiguous offset logically!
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

  /* ------------------------------------------------------------------ */
  /* 10. Priority (Explicit markers + Natural EN & ZH phrases)          */
  /* ------------------------------------------------------------------ */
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

  // Final cleanup & restore quoted literals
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
