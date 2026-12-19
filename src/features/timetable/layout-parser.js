/**
 * @fileoverview Production Dynamic Offline Timetable Layout & Entity Parser.
 * Zero DOM dependencies (runs identically in browser & Node tests).
 * Supports:
 *  - Mon-Sun (0..6), Standard & Transposed (days-as-rows) PDF/OCR tables
 *  - Vector grid rules, OCR grid rules, and borderless coordinate clustering
 *  - Two-pass dynamic entity extraction (inline + multi-line classifiers +
 *    table-wide structural slot consensus for custom/unconventional room labels)
 *  - Spreadsheet TSV grid paste & free-form line paste
 */

const DAY_PATTERNS = [
  [/^(?:mon|mond|monda|monday)\.?$/i, 0],
  [/^(?:tue|tues|tuesd|tuesda|tuesday)\.?$/i, 1],
  [/^(?:wed|wedn|wedne|wednes|wednesd|wednesda|wednesday)\.?$/i, 2],
  [/^(?:thu|thur|thurs|thursd|thursda|thursday)\.?$/i, 3],
  [/^(?:fri|frid|frida|friday)\.?$/i, 4],
  [/^(?:sat|satu|satur|saturd|saturda|saturday)\.?$/i, 5],
  [/^(?:sun|sund|sunda|sunday)\.?$/i, 6],
  [/^(?:一|周一|星期一|周1|星期1|礼拜一)$/, 0],
  [/^(?:二|周二|星期二|周2|星期2|礼拜二)$/, 1],
  [/^(?:三|周三|星期三|周3|星期3|礼拜三)$/, 2],
  [/^(?:四|周四|星期四|周4|星期4|礼拜四)$/, 3],
  [/^(?:五|周五|星期五|周5|星期5|礼拜五)$/, 4],
  [/^(?:六|周六|星期六|周6|星期6|礼拜六)$/, 5],
  [/^(?:日|天|周日|周天|星期日|星期天|礼拜日|礼拜天)$/, 6]
];

const STANDARD_DAY_RE = /^(?:mon|monday|tue|tues|tuesday|wed|wednesday|thu|thur|thurs|thursday|fri|friday|sat|saturday|sun|sunday)\.?$/i;

function isClippedDayToken(raw) {
  const s = normalizeText(raw).replace(/\s+/g, '');
  if (!/^[A-Za-z.]+$/.test(s)) return false;
  return dayOf(s) >= 0 && !STANDARD_DAY_RE.test(s);
}

const TIME_RE = /^(\d{1,2})[:：.](\d{2})(?:\s*[-–—~至]\s*(\d{1,2})[:：.](\d{2}))?/;
const TEACHER_EN_TITLE_RE = /(?:^|\s)(?:mr|mrs|ms|miss|mx|dr|prof|sir|madam|coach|teacher)\.?\s+/i;
const TEACHER_ZH_SUFFIX_RE = /(?:老师|教师|教授|先生|女士)$/;
const COMMON_ZH_SURNAMES = '赵钱孙李周吴郑王冯陈褚卫蒋沈韩杨朱秦尤许何吕施张孔曹严华金魏陶姜戚谢邹喻柏水窦章云苏潘葛奚范彭郎鲁韦昌马苗凤花方俞任袁柳鲍史唐费廉岑薛雷贺倪汤滕殷罗毕郝邬安常乐于时傅皮卞齐康伍余元卜顾孟平黄和穆萧尹姚邵湛汪祁毛禹狄米贝明臧计伏成戴谈宋茅庞熊纪舒屈项祝董梁杜阮蓝闵席季麻强贾路娄危江童颜郭梅盛林刁钟徐邱骆高夏蔡田樊胡凌霍虞万支柯昝管卢莫经房裘缪干解应宗丁宣邓郁单杭洪包诸左石崔吉钮龚程嵇邢滑裴陆荣翁荀羊於惠甄曲家封芮羿储靳汲邴糜松井段富巫乌焦巴弓牧隗山谷车侯宓蓬全郗班仰秋仲伊宫宁仇栾暴甘钭厉戎祖武符刘景詹束龙叶幸司韶郜黎蓟薄印宿白怀蒲邰从鄂索咸籍赖卓蔺屠蒙池乔阴郁胥能苍双闻莘党翟谭贡劳逄姬申扶堵冉宰郦雍却璩桑桂濮牛寿通边扈燕冀郏浦尚农温别庄晏柴瞿阎充慕连茹习宦艾鱼容向古易慎戈廖庾终暨居衡步都耿满弘匡国文寇广禄阙东欧殳沃利蔚越夔隆师巩厍聂晁勾敖融冷辛阚那简饶空曾毋沙乜养鞠须丰巢关蒯相查后荆红游竺权逯盖益桓公';

const EXPLICIT_ROOM_EN_RE = /\b(?:(?:Science|Computer|Chem(?:istry)?|Bio(?:logy)?|Phys(?:ics)?|Music|Art|Language|Design|Comp(?:uter)?|Drama|Dance)\s+)?(?:Room|Rm\.?|Lab|Studio|Hall|Gym|Auditorium|Library|Bldg|Building|Floor|Fl\.?|Suite|Classroom|Wing)\s*[#:]?\s*(?:[A-Za-z]{1,3}[- ]?\d{1,4}[A-Za-z]?|\d{1,4}[A-Za-z]?|[A-Z])?\b/i;
const EXPLICIT_ROOM_ZH_RE = /(?:[\u4e00-\u9fa5]{1,6}(?:楼|栋|馆|堂|中心)\s*[A-Za-z]?\d{1,4}[A-Za-z]?|[\u4e00-\u9fa5]{0,4}(?:教室|实验室|机房|微机室|语音室|阶梯教室|报告厅|体育馆|操场|图书馆|音乐室|美术室|画室|舞蹈房)\s*[A-Za-z]?\d{0,4}|(?:教室|实验室|机房|地点|课室)[：:\s]*[A-Za-z0-9\u4e00-\u9fa5\-]{1,14}|[A-Za-z]?\d{2,4}室)/;
const CAMPUS_ROOM_RE = /^[a-z]{2,4}\s+\d{2,4}(?:\s+[A-Za-z\u4e00-\u9fa5][A-Za-z\u4e00-\u9fa5\s\-]{0,36})?$/i;
const ROOM_CONT_RE = /^(?:(?:Zhong\s+)?Xing\s+B(?:uilding)?|Building|Bldg\.?|Hall|Center|Centre|Wing|Lab|Floor|楼|栋|馆|中心|教室|实验室)$/i;
const COMPACT_ROOM_RE = /^(?:[A-GHJ-NP-Z]\d{2,4}[A-Za-z]?|[A-Za-z]{1,2}-\d{2,4}[A-Za-z]?|\d{1,2}F[- ]?\d{2,3}|#\d{2,4}|(?:Rm|RM|Fl|FL|LT|ZT|XM|ZX)\d{2,4})$/;
const COURSE_CODE_NOISE_RE = /^(?:AP|IB|HL|SL|Honors?|Regular|Standard)$/i;
const SUBJECT_WORD_STOPLIST = new Set([
  'honors', 'honor', 'standard', 'regular', 'language', 'literature',
  'biology', 'chemistry', 'physics', 'english', 'chinese', 'spanish',
  'french', 'german', 'japanese', 'history', 'geography', 'geometry',
  'algebra', 'calculus', 'statistics', 'economics', 'psychology',
  'basketball', 'volleyball', 'football', 'swimming', 'tennis',
  'music', 'arts', 'art', 'drama', 'dance', 'computer', 'science',
  'introduction', 'a-level', 'ap', 'ib', 'cas', 'tok', 'theory',
  'world', 'modern', 'studio', 'seminar', 'studies', 'pe', 'writing'
]);

const OCR_WEEK_A_STAMP_RE = /(?:^|\s)(?:[围图固国早甲])(?:\s*[)\]])?(?=\s|$)/;
const OCR_WEEK_B_STAMP_RE = /(?:^|\s)(?:[园四又欢])(?:\s*[)\]])?(?=\s|$)/;

/**
 * Normalize whitespace and CJK inter-glyph spacing.
 * @param {string} raw
 * @returns {string}
 */
export function normalizeText(raw) {
  return String(raw ?? '')
    .replace(/\u00a0/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/([\u4e00-\u9fa5])\s+(?=[\u4e00-\u9fa5\d])/g, '$1')
    .replace(/\s*([（(])\s*/g, ' $1')
    .replace(/\s*([）)])\s*/g, '$1 ')
    .replace(/\s*([，,、])\s*/g, '$1 ')
    .trim();
}

/**
 * Parse a weekday header token into 0 (Mon) .. 6 (Sun), or -1.
 * @param {string} raw
 * @returns {number}
 */
export function dayOf(raw) {
  const s = normalizeText(raw).replace(/\s+/g, '');
  for (const [re, idx] of DAY_PATTERNS) {
    if (re.test(s)) return idx;
  }
  return -1;
}

/**
 * Parse a start or start-end time token (e.g. `08:15-09:00` or `8.30`).
 * @param {string} raw
 * @returns {{ start: string, end: string } | null}
 */
export function parseTimeRange(raw) {
  const m = normalizeText(raw).match(TIME_RE);
  if (!m) return null;
  const h1 = Number(m[1]);
  const m1 = Number(m[2]);
  if (h1 > 23 || m1 > 59) return null;
  const start = `${String(h1).padStart(2, '0')}:${String(m1).padStart(2, '0')}`;
  let end = '';
  if (m[3] !== undefined && m[3] !== '') {
    const h2 = Number(m[3]);
    const m2 = Number(m[4] || '00');
    if (h2 <= 23 && m2 <= 59) {
      end = `${String(h2).padStart(2, '0')}:${String(m2).padStart(2, '0')}`;
    }
  }
  return { start, end };
}

/**
 * Extract A/B week rotation marker (`A` | `B` | `''`) and return remaining text.
 * @param {string} raw
 * @returns {{ week: 'A' | 'B' | '', rest: string }}
 */
export function extractWeek(raw) {
  const s = normalizeText(raw);
  if (!s) return { week: '', rest: '' };

  let week = '';
  let rest = s;

  if (/(?:^|\s|[(\[])(?:单|单周|week\s*a|odd)(?=\s|[)\]]|$)/i.test(s) || OCR_WEEK_A_STAMP_RE.test(s)) {
    week = 'A';
    rest = s
      .replace(/(?:^|\s)[(\[]?(?:单周|单|week\s*a|odd)[)\]]?(?=\s|$)/gi, ' ')
      .replace(/(?:^|\s)[围图固国早甲](?:\s*[)\]])?(?=\s|$)/g, ' ');
  } else if (/(?:^|\s|[(\[])(?:双|双周|week\s*b|even)(?=\s|[)\]]|$)/i.test(s) || OCR_WEEK_B_STAMP_RE.test(s)) {
    week = 'B';
    rest = s
      .replace(/(?:^|\s)[(\[]?(?:双周|双|week\s*b|even)[)\]]?(?=\s|$)/gi, ' ')
      .replace(/(?:^|\s)[园四又欢](?:\s*[)\]])?(?=\s|$)/g, ' ');
  }

  return { week, rest: normalizeText(rest) };
}

/**
 * Extract room / location token dynamically from a line of text.
 * Handles inline brackets ("Physics (B204)"), @tags ("Calc @Rm 402"),
 * bilingual building+number names ("先棉堂201", "甄陶楼B102", "Lab 302"),
 * and compact alphanumeric room codes ("B204", "A-301", "C2-104").
 * @param {string} raw
 * @returns {{ room: string, rest: string } | null}
 */
export function extractRoom(raw) {
  const s = normalizeText(raw);
  if (!s) return null;

  // 1. Inline @Room tag: "AP Calc @Rm 402" or "Biology @B204"
  const atMatch = s.match(/^(.*?)\s+@([A-Za-z0-9\u4e00-\u9fa5][A-Za-z0-9\u4e00-\u9fa5\- .]{0,18})$/);
  if (atMatch && !COURSE_CODE_NOISE_RE.test(atMatch[2].trim())) {
    return { room: atMatch[2].trim(), rest: atMatch[1].trim() };
  }

  // 2. Inline parenthesized / bracketed room at end: "Physics (B204)" / "数学 [305]"
  const parenMatch = s.match(/^(.*?)\s*[(\[（【]([^()\[\]（）【】]{1,22})[)\]）】]\s*$/);
  if (parenMatch) {
    const inner = parenMatch[2].trim();
    if (!COURSE_CODE_NOISE_RE.test(inner) && /^(?:A|B|Odd|Even|单|双)$/i.test(inner) === false) {
      if (EXPLICIT_ROOM_EN_RE.test(inner) || EXPLICIT_ROOM_ZH_RE.test(inner) || COMPACT_ROOM_RE.test(inner) || /^\d{3,4}[A-Za-z]?$/.test(inner)) {
        return { room: inner.replace(/^(?:教室|Room|Rm\.?)[：:\s]+/i, '').trim(), rest: parenMatch[1].trim() };
      }
    }
  }

  // 3. Explicit Chinese room/building expression
  const zhMatch = s.match(EXPLICIT_ROOM_ZH_RE);
  if (zhMatch) {
    const rm = zhMatch[0].replace(/^(?:教室|实验室|机房|地点|课室)[：:\s]+/, '').trim();
    const rest = normalizeText(s.replace(zhMatch[0], ' '));
    return { room: rm, rest };
  }

  // 4. Campus room code + building phrase (e.g. "zxl 316 Zhong Xing Building", "zxl 409 Xing B")
  if (CAMPUS_ROOM_RE.test(s)) {
    return { room: s, rest: '' };
  }

  // 5. Explicit English room/lab/hall expression
  const enMatch = s.match(EXPLICIT_ROOM_EN_RE);
  if (enMatch && /\S/.test(enMatch[0])) {
    const rm = enMatch[0].replace(/^(?:Room|Classroom)[：:\s]+/i, '').trim();
    const rest = normalizeText(s.replace(enMatch[0], ' '));
    return { room: rm, rest };
  }

  // 6. Whole line is a compact alphanumeric room code (e.g. "B204", "A-301", "#302")
  if (COMPACT_ROOM_RE.test(s)) {
    return { room: s.replace(/^#/, ''), rest: '' };
  }

  // 7. Trailing compact room code on an inline string ("Physics B204", "Chem A-301")
  const tokens = s.split(/\s+/);
  if (tokens.length >= 2) {
    const tail = tokens[tokens.length - 1];
    if (COMPACT_ROOM_RE.test(tail)) {
      return { room: tail.replace(/^#/, ''), rest: tokens.slice(0, -1).join(' ') };
    }
  }

  return null;
}

/**
 * Extract teacher name from a line or trailing inline title ("Physics Dr. Lin").
 * @param {string} raw
 * @param {Set<string>} [knownSubjects]
 * @param {{ allowUntitledLatin?: boolean }} [opts]
 * @returns {{ teacher: string, rest: string } | null}
 */
export function extractTeacher(raw, knownSubjects, opts = {}) {
  const s = normalizeText(raw);
  if (!s || s.length > 44) return null;
  if (knownSubjects && knownSubjects.has(s.toLowerCase())) return null;

  // Inline title suffix: "AP Physics Dr. Lin" or "Math Mr Chen"
  const inlineEn = s.match(/^(.*?)\s+((?:mr|mrs|ms|miss|mx|dr|prof|coach|teacher)\.?\s+[A-Za-z][A-Za-z.'\- ]{0,24})$/i);
  if (inlineEn) {
    return { teacher: inlineEn[2].trim(), rest: inlineEn[1].trim() };
  }

  // Standalone English titled name
  if (TEACHER_EN_TITLE_RE.test(` ${s}`)) {
    return { teacher: s, rest: '' };
  }

  // Standalone Chinese teacher suffix: "王老师", "陈女士"
  if (TEACHER_ZH_SUFFIX_RE.test(s) && s.length <= 8) {
    return { teacher: s, rest: '' };
  }

  // Trailing Chinese teacher suffix inline: "数学 王老师"
  const inlineZh = s.match(/^(.*?)\s+([\u4e00-\u9fa5]{1,3}(?:老师|教师|教授|先生|女士))$/);
  if (inlineZh) {
    return { teacher: inlineZh[2].trim(), rest: inlineZh[1].trim() };
  }

  // Standalone 2-3 char Chinese person name with common surname
  if (/^[\u4e00-\u9fa5]{2,3}$/.test(s) && COMMON_ZH_SURNAMES.includes(s[0])) {
    return { teacher: s, rest: '' };
  }

  // Standalone First Last / J. Smith (non-course-like, guarded against line-0 subjects)
  if (opts.allowUntitledLatin !== false && /^[A-Z][a-z.'\-]+(?:\s+[A-Z][a-z.'\-]+){1,2}$/.test(s)) {
    const words = s.toLowerCase().split(/\s+/);
    if (!words.some((w) => SUBJECT_WORD_STOPLIST.has(w))) {
      return { teacher: s, rest: '' };
    }
  }

  return null;
}

function buildKnownSubjectSet(knownSubjects = []) {
  const set = new Set([
    'math', 'mathematics', 'english', 'chinese', 'physics', 'chemistry', 'biology',
    'history', 'geography', 'economics', 'art', 'music', 'pe', 'computer science',
    'calculus', 'ap calculus', 'ap physics', 'ap chemistry', 'ap biology', 'psychology',
    '数学', '语文', '英语', '物理', '化学', '生物', '历史', '地理', '政治', '体育', '音乐', '美术', '计算机', '信息', '微积分', '经济'
  ]);
  for (const s of knownSubjects) {
    if (!s) continue;
    if (typeof s === 'string') set.add(s.toLowerCase().trim());
    else {
      if (s.name) set.add(String(s.name).toLowerCase().trim());
      if (s.nameZh) set.add(String(s.nameZh).toLowerCase().trim());
      if (s.code) set.add(String(s.code).toLowerCase().trim());
    }
  }
  return set;
}

function stitchWrappedLines(lines) {
  const cleaned = lines
    .map((ln) => normalizeText(ln))
    .filter((clean) => clean && !/^[\d\s.()\-/:]+$/.test(clean) && dayOf(clean) < 0);

  const stitched = [];
  for (let i = 0; i < cleaned.length; i++) {
    let cur = cleaned[i];
    if (i + 1 < cleaned.length) {
      const next = cleaned[i + 1];
      // Stitch wrapped room building continuation: "zxl 316 Zhong" + "Xing Building"
      if ((/^[a-z]{2,4}\s+\d{2,4}\b/i.test(cur) || Boolean(extractRoom(cur))) && ROOM_CONT_RE.test(next)) {
        cur = `${cur} ${next}`;
        i++;
      } else if (
        // Stitch wrapped titled teacher continuation: "Mr. Xiao" + "Rongpei"
        TEACHER_EN_TITLE_RE.test(` ${cur}`) &&
        cur.split(/\s+/).length <= 3 &&
        /^[A-Z][a-z.'\-]{1,18}$/.test(next) &&
        !SUBJECT_WORD_STOPLIST.has(next.toLowerCase()) &&
        !/^(?:Odd|Even)$/i.test(next) &&
        dayOf(next) < 0 &&
        !extractRoom(next)
      ) {
        cur = `${cur} ${next}`;
        i++;
      }
    }
    stitched.push(cur);
  }
  return stitched;
}

function splitCellSegments(lines) {
  // Split lines inside one cell into 1 or more lesson blocks when a room/location terminates a sub-lesson (A/B split cell)
  const blocks = [];
  let cur = [];
  for (const clean of stitchWrappedLines(lines)) {
    cur.push(clean);
    if (extractRoom(clean)) {
      blocks.push(cur);
      cur = [];
    }
  }
  if (cur.length) blocks.push(cur);
  return blocks;
}

function classifyCellLines(blockLines, knownSubjectSet) {
  let week = '';
  let room = '';
  let teacher = '';
  const keptLines = [];

  for (let idx = 0; idx < blockLines.length; idx++) {
    const wk = extractWeek(blockLines[idx]);
    if (wk.week && !week) week = wk.week;
    let txt = wk.rest;
    if (!txt) continue;

    // Try inline splitting if formatted inside one PDF text run
    const rm = extractRoom(txt);
    if (rm) {
      if (!room) room = rm.room;
      txt = rm.rest;
    }

    if (txt) {
      const allowUntitledLatin = idx > 0 && blockLines.length >= 2;
      const tc = extractTeacher(txt, knownSubjectSet, { allowUntitledLatin });
      if (tc) {
        if (!teacher) teacher = tc.teacher;
        txt = tc.rest;
      }
    }

    if (txt) {
      keptLines.push({ text: txt, origIdx: idx });
    }
  }

  if (!keptLines.length && !teacher && !room) return null;

  const zhSubject = keptLines.find((l) => /[\u4e00-\u9fa5]/.test(l.text) && !/[A-Za-z]/.test(l.text));
  const anyZh = keptLines.find((l) => /[\u4e00-\u9fa5]/.test(l.text));
  const enLines = keptLines.filter((l) => /[A-Za-z]/.test(l.text)).map((l) => l.text);

  const subject = zhSubject?.text || anyZh?.text || enLines[0] || keptLines[0]?.text || '';
  const subjectEn = (zhSubject || anyZh) ? (enLines.find((e) => e !== subject) || '') : '';
  const leftovers = keptLines.filter((l) => l.text !== subject && l.text !== subjectEn);

  return {
    subject,
    subjectEn,
    teacher,
    room,
    week: week || 'all',
    leftovers,
    blockLines,
    source: blockLines.join(' | ')
  };
}

function extractImmutableTokens(raw) {
  const s = normalizeText(raw);
  if (!s) return '';
  const tokens = [];
  const xianMatches = s.match(/限\s*\d+/g) || [];
  for (const m of xianMatches) tokens.push(m.replace(/\s+/g, ''));
  const levelMatches = s.match(/\b(?:AB|BC|HL|SL|AP|IB|III|II|IV|I|V)\b/gi) || [];
  for (const m of levelMatches) tokens.push(m.toUpperCase());
  const cleaned = s.replace(/限\s*\d+/g, ' ');
  const numMatches = cleaned.match(/\d+/g) || [];
  for (const m of numMatches) tokens.push(`#${m}`);
  return tokens.sort().join('|');
}

function addReviewReason(ls, reason) {
  if (!ls.reviewReasons) ls.reviewReasons = [];
  if (!ls.reviewReasons.includes(reason)) ls.reviewReasons.push(reason);
  ls.reviewRequired = true;
}

function glitchSkeleton(text) {
  let out = normalizeText(text).toLowerCase();
  for (let pass = 0; pass < 3; pass++) {
    out = out.replace(/([a-z])([015])([a-z])/g, (_, a, d, b) => {
      if (d === '0') return `${a}o${b}`;
      if (d === '5') return `${a}s${b}`;
      return `${a}i${b}`;
    });
  }
  return out;
}

function glitchSkeletonAlt(text) {
  let out = normalizeText(text).toLowerCase();
  for (let pass = 0; pass < 3; pass++) {
    out = out.replace(/([a-z])([015])([a-z])/g, (_, a, d, b) => {
      if (d === '0') return `${a}o${b}`;
      if (d === '5') return `${a}s${b}`;
      return `${a}l${b}`;
    });
  }
  return out;
}

function canonicalSkeleton(text) {
  return normalizeText(text).toLowerCase();
}

/**
 * Pass 2 Dynamic Statistical Consensus across all extracted lesson cells:
 * - Infers line-slot roles (e.g. if >=45% of multi-line cells place a room on
 *   their last line, promotes short leftover tokens in that same slot like
 *   "West-2" or "308" to `room`!).
 * - Propagates confirmed teacher & room vocabulary across ambiguous cells.
 * - Repairs single-char cross-script OCR typos while strictly locking numbers,
 *   course levels (AB/BC/HL/SL), Roman numerals, and CJK elective markers.
 */
function applyDynamicConsensus(lessons, knownSubjectSet) {
  if (!lessons.length) return;

  const confirmedRooms = new Set();
  const confirmedTeachers = new Set();
  let multiLineCells = 0;
  let lastLineIsRoom = 0;

  for (const ls of lessons) {
    if (ls.room) confirmedRooms.add(ls.room.toLowerCase());
    if (ls.teacher) confirmedTeachers.add(ls.teacher.toLowerCase());
    if (ls.blockLines && ls.blockLines.length >= 2) {
      multiLineCells++;
      const last = ls.blockLines[ls.blockLines.length - 1];
      const rm = extractRoom(last);
      if (rm || (ls.room && last.toLowerCase().includes(ls.room.toLowerCase()))) {
        lastLineIsRoom++;
      }
    }
  }

  const roomSlotDominant = multiLineCells >= 2 && lastLineIsRoom / multiLineCells >= 0.45;

  for (const ls of lessons) {
    // 1. Vocabulary propagation for room or teacher recognized elsewhere in the same table
    if (!ls.room && ls.leftovers?.length) {
      for (let i = ls.leftovers.length - 1; i >= 0; i--) {
        const cand = ls.leftovers[i].text;
        if (confirmedRooms.has(cand.toLowerCase())) {
          ls.room = cand;
          ls.leftovers.splice(i, 1);
          break;
        }
      }
    }
    if (!ls.teacher && ls.leftovers?.length) {
      for (let i = ls.leftovers.length - 1; i >= 0; i--) {
        const cand = ls.leftovers[i].text;
        if (confirmedTeachers.has(cand.toLowerCase())) {
          ls.teacher = cand;
          ls.leftovers.splice(i, 1);
          break;
        }
      }
    }

    // 2. Positional slot promotion for unconventional room codes ("West-2", "Art Rm", "308")
    if (!ls.room && roomSlotDominant && ls.blockLines?.length >= 2) {
      const lastIdx = ls.blockLines.length - 1;
      const lastText = normalizeText(extractWeek(ls.blockLines[lastIdx]).rest);
      const isLeftover = ls.leftovers?.some((l) => l.origIdx === lastIdx && l.text === lastText);
      const candidate = isLeftover
        ? lastText
        : (ls.blockLines.length >= 2 && !ls.teacher && ls.subject !== lastText && !knownSubjectSet.has(lastText.toLowerCase()) ? lastText : '');

      if (candidate && candidate.length <= 22 && !/^[\W_]+$/.test(candidate) && !COURSE_CODE_NOISE_RE.test(candidate)) {
        if (isLeftover || /\d|[-#]/.test(candidate)) {
          ls.room = candidate;
          if (ls.leftovers) {
            ls.leftovers = ls.leftovers.filter((l) => l.origIdx !== lastIdx);
          }
          if (ls.subjectEn === candidate) ls.subjectEn = '';
          confirmedRooms.add(candidate.toLowerCase());
        }
      }
    }

    ls.note = (ls.leftovers || []).map((l) => l.text).join(' · ');
    delete ls.leftovers;
    delete ls.blockLines;
  }

  // 3. Pair-cell A/B stamp recovery & right-edge PDF clip recovery (locked on immutable tokens)
  const fullRooms = new Map();
  const fullTeachers = [];
  const fullSubjects = [];
  const teacherToSubjects = new Map();
  const subjectFreq = new Map();

  for (const ls of lessons) {
    if (ls.subject && !/[A-Za-z][015][A-Za-z]/.test(ls.subject)) {
      const k = ls.subject.toLowerCase();
      const prev = subjectFreq.get(k);
      subjectFreq.set(k, { name: prev?.name || ls.subject, count: (prev?.count || 0) + 1 });
    }
    if (ls._clippedCol) continue;
    if (ls.room) {
      const rmLow = ls.room.toLowerCase();
      if (!fullRooms.has(rmLow) || ls.room.length > fullRooms.get(rmLow).length) {
        fullRooms.set(rmLow, ls.room);
      }
    }
    if (ls.teacher && !fullTeachers.some((t) => t.toLowerCase() === ls.teacher.toLowerCase())) {
      fullTeachers.push(ls.teacher);
    }
    if (ls.subject && !fullSubjects.some((s) => s.toLowerCase() === ls.subject.toLowerCase())) {
      fullSubjects.push(ls.subject);
    }
    if (ls.teacher && ls.subject) {
      const tk = ls.teacher.toLowerCase();
      if (!teacherToSubjects.has(tk)) teacherToSubjects.set(tk, new Set());
      teacherToSubjects.get(tk).add(ls.subject);
    }
  }
  const fullRoomList = Array.from(fullRooms.values());

  for (const ls of lessons) {
    if (ls._clippedCol) {
      // Complete clipped campus room (e.g. "zxl 409 Xing B" -> "zxl 409 Zhong Xing Building")
      if (ls.room) {
        const rmLock = extractImmutableTokens(ls.room);
        const prefixM = ls.room.match(/^([a-z]{2,4}\s+\d{2,4})\b/i);
        if (prefixM) {
          const codePrefix = prefixM[1].toLowerCase();
          const roomHits = fullRoomList.filter(
            (r) => r.toLowerCase().startsWith(codePrefix) && r.length > ls.room.length && extractImmutableTokens(r) === rmLock
          );
          const uniqRooms = Array.from(new Set(roomHits));
          if (uniqRooms.length === 1) ls.room = uniqRooms[0];
        } else {
          const rmLow = ls.room.toLowerCase();
          const hits = fullRoomList.filter(
            (r) => r.toLowerCase().startsWith(rmLow) && r.length > ls.room.length && extractImmutableTokens(r) === rmLock
          );
          if (hits.length === 1) ls.room = hits[0];
        }
      }

      // Complete clipped teacher (e.g. "Mr. Sym" -> "Mr. Symonds", "Ms. Jian" -> "Ms. Jiangye Xu")
      if (ls.teacher && ls.teacher.length >= 4) {
        const tcLow = ls.teacher.toLowerCase();
        const hits = fullTeachers.filter((t) => t.toLowerCase().startsWith(tcLow) && t.length > ls.teacher.length);
        if (hits.length === 1) ls.teacher = hits[0];
      }

      // Complete clipped subject (e.g. "Honors" + "Mr. Hoorn" -> "Honors English")
      if (ls.subject && ls.subject.length >= 3) {
        const subLow = ls.subject.toLowerCase();
        const subLock = extractImmutableTokens(ls.subject);
        const teacherSubs = ls.teacher ? Array.from(teacherToSubjects.get(ls.teacher.toLowerCase()) || []) : [];
        const scopedHits = teacherSubs.filter(
          (s) => s.toLowerCase().startsWith(subLow) && s.length > ls.subject.length && (!subLock || extractImmutableTokens(s) === subLock)
        );
        if (scopedHits.length === 1) {
          ls.subject = scopedHits[0];
        } else {
          const globalHits = fullSubjects.filter(
            (s) => s.toLowerCase().startsWith(subLow) && s.length > ls.subject.length && (!subLock || extractImmutableTokens(s) === subLock)
          );
          if (globalHits.length === 1) ls.subject = globalHits[0];
        }
      }
    }
    delete ls._clippedCol;

    // 4. Cross-script interior glitch repair ("Phys1cs" -> "Physics") without ever touching numbers/levels/限N
    if (ls.subject && /(?:[A-Za-z]{2,}[015][A-Za-z]|[A-Za-z][015][A-Za-z]{2,})/.test(ls.subject)) {
      const strippedSubj = ls.subject.replace(/([A-Za-z])[015]([A-Za-z])/g, '$1$2');
      const lock = extractImmutableTokens(strippedSubj);
      const sk1 = glitchSkeleton(ls.subject);
      const sk2 = glitchSkeletonAlt(ls.subject);
      const minCount = lessons.length <= 4 ? 1 : 2;
      const candidates = [];
      for (const entry of subjectFreq.values()) {
        if (entry.count < minCount) continue;
        if (extractImmutableTokens(entry.name) !== lock) continue;
        const cSk = canonicalSkeleton(entry.name);
        if (cSk === sk1 || cSk === sk2) candidates.push(entry);
      }
      if (candidates.length === 1 && candidates[0].name !== ls.subject) {
        ls.subject = candidates[0].name;
        addReviewReason(ls, 'script_repair');
      }
    }
  }

  for (let i = 0; i < lessons.length; i++) {
    const row = lessons[i];
    const pair = lessons.filter((r) => r.day === row.day && r.periodIndex === row.periodIndex);
    if (pair.length !== 2 || pair.some((r) => (r.week || 'all') !== 'all')) continue;
    const wkA = OCR_WEEK_A_STAMP_RE.test(pair[0].source) ? 'A' : (OCR_WEEK_B_STAMP_RE.test(pair[0].source) ? 'B' : '');
    const wkB = OCR_WEEK_A_STAMP_RE.test(pair[1].source) ? 'A' : (OCR_WEEK_B_STAMP_RE.test(pair[1].source) ? 'B' : '');
    if (!wkA && !wkB) continue;
    pair[0].week = wkA || (wkB === 'A' ? 'B' : 'A');
    pair[1].week = wkB || (pair[0].week === 'A' ? 'B' : 'A');
  }
}

function mergeSplitLessons(lessons) {
  const merged = [];
  for (const ls of lessons) {
    const existing = merged.find((a) => {
      if (a.day !== ls.day || a.periodIndex !== ls.periodIndex) return false;
      const w1 = a.week || 'all';
      const w2 = ls.week || 'all';
      return (w1 === w2 || w1 === 'all' || w2 === 'all') && ((!a.teacher || !a.room) !== (!ls.teacher || !ls.room));
    });
    if (existing) {
      if (!existing.subject && ls.subject) existing.subject = ls.subject;
      if (!existing.subjectEn && ls.subjectEn) existing.subjectEn = ls.subjectEn;
      if (!existing.teacher && ls.teacher) existing.teacher = ls.teacher;
      if (!existing.room && ls.room) existing.room = ls.room;
      if (!existing.note && ls.note) existing.note = ls.note;
      if (existing.week === 'all' && ls.week && ls.week !== 'all') existing.week = ls.week;
      if ((ls.periodSpan || 1) > (existing.periodSpan || 1)) existing.periodSpan = ls.periodSpan;
      if (!existing.detectedColorHex && ls.detectedColorHex) existing.detectedColorHex = ls.detectedColorHex;
      if (!existing.bbox && ls.bbox) existing.bbox = ls.bbox;
      if (Array.isArray(ls.reviewReasons)) {
        for (const r of ls.reviewReasons) addReviewReason(existing, r);
      }
      if (ls.minTokenConfidence != null && (existing.minTokenConfidence == null || ls.minTokenConfidence < existing.minTokenConfidence)) {
        existing.minTokenConfidence = ls.minTokenConfidence;
      }
      if (ls.cellConfidence != null && (existing.cellConfidence == null || ls.cellConfidence < existing.cellConfidence)) {
        existing.cellConfidence = ls.cellConfidence;
      }
      if (ls.reviewRequired) existing.reviewRequired = true;
    } else {
      merged.push(ls);
    }
  }
  merged.sort((a, b) => a.day - b.day || a.periodIndex - b.periodIndex || (a.week || '').localeCompare(b.week || ''));
  return merged;
}

function clusterLinesByY(cellItems) {
  const lines = [];
  const sorted = cellItems.slice().sort((a, b) => a.y - b.y || a.x - b.x);
  for (const it of sorted) {
    const hit = lines.find((ln) => Math.abs(ln.y - it.y) < Math.max(5.5, (it.h || 10) * 0.48));
    if (hit) hit.items.push(it);
    else lines.push({ y: it.y, items: [it] });
  }
  for (const ln of lines) {
    ln.items.sort((a, b) => a.x - b.x);
    ln.text = normalizeText(ln.items.map((x) => x.s).join(' '));
  }
  lines.sort((a, b) => a.y - b.y);
  return lines.map((l) => l.text);
}

function detectHeaderRoom(items, headerBoundaryY) {
  const topLines = clusterLinesByY(items.filter((it) => it.y <= headerBoundaryY));
  for (const line of topLines) {
    if (/(?:Homeroom|Class(?:room)?|Room|Rm|教室|班级)[：:\s]/i.test(line)) {
      const rm = extractRoom(line);
      if (rm?.room) return rm.room;
    }
  }
  return '';
}

function computeCellConfidence(cellItems) {
  const confItems = (cellItems || []).filter((it) => Number.isFinite(Number(it?.confidence)));
  if (!confItems.length) return { minTokenConfidence: null, cellConfidence: null };
  let minConf = Infinity;
  let weightedSum = 0;
  let totalWeight = 0;
  for (const it of confItems) {
    const c = Number(it.confidence);
    if (c < minConf) minConf = c;
    const w = Math.max(1, String(it.s || '').replace(/\s+/g, '').length);
    weightedSum += c * w;
    totalWeight += w;
  }
  return {
    minTokenConfidence: Math.round(minConf),
    cellConfidence: totalWeight > 0 ? Math.round(weightedSum / totalWeight) : Math.round(minConf)
  };
}

function isNeutralHex(hex) {
  const m = String(hex || '').match(/^#([0-9a-f]{6})$/i);
  if (!m) return true;
  const n = parseInt(m[1], 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  if (r > 246 && g > 246 && b > 246) return true;
  return Math.max(r, g, b) - Math.min(r, g, b) < 16;
}

function matchColorCard(cards, x0, y0, x1, y1) {
  if (!cards?.length) return null;
  const cx = (x0 + x1) * 0.5;
  const cy = (y0 + y1) * 0.5;
  let best = null;
  let bestArea = Infinity;
  for (const card of cards) {
    if (cx >= card.x0 - 2 && cx <= card.x1 + 2 && cy >= card.y0 - 2 && cy <= card.y1 + 2) {
      const area = Math.max(1, (card.x1 - card.x0) * (card.y1 - card.y0));
      if (area < bestArea) {
        bestArea = area;
        best = card;
      }
    }
  }
  return best;
}

function hasAnyBoundaryRule(hSegments, y) {
  if (!hSegments?.length) return false;
  return hSegments.some((s) => Math.abs(s.y - y) <= 8);
}

function hasHorizontalDividerBetween(hSegments, x0, x1, y) {
  if (!hSegments?.length || x1 <= x0) return false;
  const width = x1 - x0;
  const spans = [];
  for (const s of hSegments) {
    if (Math.abs(s.y - y) > 8) continue;
    const ox0 = Math.max(x0, s.x0);
    const ox1 = Math.min(x1, s.x1);
    if (ox1 > ox0) spans.push([ox0, ox1]);
  }
  if (!spans.length) return false;
  spans.sort((a, b) => a[0] - b[0]);
  let covered = 0;
  let cur0 = spans[0][0];
  let cur1 = spans[0][1];
  for (let i = 1; i < spans.length; i++) {
    if (spans[i][0] <= cur1 + 2) {
      cur1 = Math.max(cur1, spans[i][1]);
    } else {
      covered += cur1 - cur0;
      cur0 = spans[i][0];
      cur1 = spans[i][1];
    }
  }
  covered += cur1 - cur0;
  return covered / width >= 0.6;
}

function attachCellTelemetry(parsed, pageNum, box, cellItems, cards, span = 1) {
  const { minTokenConfidence, cellConfidence } = computeCellConfidence(cellItems);
  const card = matchColorCard(cards, box.x0, box.y0, box.x1, box.y1);
  const hex = card?.hex && !isNeutralHex(card.hex) ? String(card.hex).toLowerCase() : '';

  parsed.periodSpan = span;
  parsed.bbox = {
    page: pageNum,
    x0: Math.round(box.x0),
    y0: Math.round(box.y0),
    x1: Math.round(box.x1),
    y1: Math.round(box.y1)
  };
  parsed.detectedColorHex = hex;
  parsed.minTokenConfidence = minTokenConfidence;
  parsed.cellConfidence = cellConfidence;
  parsed.reviewReasons = [];
  parsed.reviewRequired = false;

  if (span > 1) addReviewReason(parsed, 'merged_span');
  if (cellConfidence !== null && (minTokenConfidence < 78 || cellConfidence < 84)) {
    addReviewReason(parsed, 'low_confidence');
  }
  return parsed;
}

function parseSinglePage(page, knownSubjectSet, isOcr, pageIdx = 0) {
  const pageNum = Number(page.page) || (pageIdx + 1);
  const items = (page.items || [])
    .map((it) => ({
      ...it,
      s: normalizeText(it.s),
      x: Number(it.x) || 0,
      y: Number(it.y) || 0,
      w: Number(it.w) || 0,
      h: Number(it.h) || 10
    }))
    .filter((it) => it.s);

  if (!items.length) return { lessons: [], periods: [], defaultRoom: '', transposed: false };

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const it of items) {
    if (it.x < minX) minX = it.x;
    if (it.x + it.w > maxX) maxX = it.x + it.w;
    if (it.y < minY) minY = it.y;
    if (it.y > maxY) maxY = it.y;
  }
  const spanW = Math.max(maxX - minX, 1);
  const spanH = Math.max(maxY - minY, 1);

  const hSegments = Array.isArray(page.hSegments) ? page.hSegments : [];
  const cards = [
    ...(Array.isArray(page.filledCells) ? page.filledCells : []),
    ...(Array.isArray(page.coloredCells) ? page.coloredCells : [])
  ];

  // Detect standard (horizontal weekday header band anywhere in upper half) vs transposed (days in left column)
  const dayCandidates = items.filter((it) => it.s.length <= 24 && dayOf(it.s) >= 0);
  const yBands = [];
  for (const it of dayCandidates) {
    const band = yBands.find((b) => Math.abs(b.y - it.y) <= 14);
    if (band) band.items.push(it);
    else yBands.push({ y: it.y, items: [it] });
  }
  let topDays = [];
  for (const b of yBands) {
    const uniq = [];
    for (const it of b.items) {
      const d = dayOf(it.s);
      if (d >= 0 && !uniq.some((u) => u.day === d)) {
        uniq.push({ day: d, x: it.x + it.w * 0.5, y: it.y, clipped: isClippedDayToken(it.s) });
      }
    }
    if (uniq.length > topDays.length) topDays = uniq;
  }
  topDays.sort((a, b) => a.day - b.day);

  const leftDays = [];
  for (const it of items) {
    if (it.x <= minX + spanW * 0.25 && it.s.length <= 24) {
      const d = dayOf(it.s);
      if (d >= 0 && !leftDays.some((x) => x.day === d)) {
        leftDays.push({ day: d, x: it.x + it.w * 0.5, y: it.y });
      }
    }
  }
  leftDays.sort((a, b) => a.y - b.y);

  const transposed = leftDays.length >= 3 && topDays.length < 3;
  const hLines = (page.hLines || []).filter(Number.isFinite).sort((a, b) => a - b);
  const vLines = (page.vLines || []).filter(Number.isFinite).sort((a, b) => a - b);

  if (transposed) {
    const periodHeaders = items
      .filter((it) => it.y <= minY + spanH * 0.3 && (TIME_RE.test(it.s) || /^(?:Period\s*|P|第)?\d{1,2}节?$/i.test(it.s)))
      .sort((a, b) => a.x - b.x)
      .map((it, idx) => {
        const tm = parseTimeRange(it.s);
        const num = it.s.match(/\d{1,2}/)?.[0];
        return {
          index: num && !tm ? Number(num) : idx + 1,
          x: it.x + it.w * 0.5,
          start: tm?.start || '',
          end: tm?.end || ''
        };
      });

    if (!periodHeaders.length) return { lessons: [], periods: [], defaultRoom: '', transposed: true };

    const colBoxes = periodHeaders.map((ph, i) => {
      const step = periodHeaders.length > 1 ? (periodHeaders[1].x - periodHeaders[0].x) / 2 : spanW * 0.1;
      const left = i === 0 ? Math.max(minX, ph.x - step) : (periodHeaders[i - 1].x + ph.x) / 2;
      const right = i === periodHeaders.length - 1 ? Math.min(maxX, ph.x + step) : (ph.x + periodHeaders[i + 1].x) / 2;
      return { ...ph, left, right };
    });

    const rowBoxes = leftDays.map((ld, i) => {
      const step = leftDays.length > 1 ? (leftDays[1].y - leftDays[0].y) / 2 : 40;
      const top = i === 0 ? Math.max(minY, ld.y - step) : (leftDays[i - 1].y + ld.y) / 2;
      const bottom = i === leftDays.length - 1 ? maxY + 2 : (ld.y + leftDays[i + 1].y) / 2;
      return { day: ld.day, top, bottom };
    });

    const lessons = [];
    for (const rb of rowBoxes) {
      for (const cb of colBoxes) {
        const cellItems = items.filter((it) => it.x >= cb.left && it.x < cb.right && it.y >= rb.top && it.y < rb.bottom && dayOf(it.s) < 0);
        if (!cellItems.length) continue;
        for (const blk of splitCellSegments(clusterLinesByY(cellItems))) {
          const parsed = classifyCellLines(blk, knownSubjectSet);
          if (!parsed) continue;
          parsed.day = rb.day;
          parsed.periodIndex = cb.index;
          parsed.start = cb.start;
          parsed.end = cb.end;
          parsed.parseMethod = 'transposed-grid';
          attachCellTelemetry(parsed, pageNum, { x0: cb.left, y0: rb.top, x1: cb.right, y1: rb.bottom }, cellItems, cards, 1);
          lessons.push(parsed);
        }
      }
    }

    const defaultRoom = detectHeaderRoom(items, leftDays[0].y - 10);
    return {
      lessons,
      periods: colBoxes.map((c) => ({ index: c.index, start: c.start, end: c.end })).filter((p) => p.start),
      defaultRoom,
      transposed: true
    };
  }

  // Standard layout: days across top
  let dayCols = topDays;
  if (dayCols.length < 3) {
    dayCols = [0, 1, 2, 3, 4].map((d) => ({ day: d, x: minX + spanW * ((d + 0.5) / 5), guess: true }));
  }
  const headerY = dayCols[0]?.y ?? (minY + spanH * 0.14);
  const defaultRoom = detectHeaderRoom(items, headerY);

  // Extract left-column period numbers and time ranges
  const timeAnchors = items
    .filter((it) => it.x < minX + spanW * 0.22 && TIME_RE.test(it.s) && it.y > headerY - 2)
    .map((it) => ({ ...parseTimeRange(it.s), y: it.y, h: it.h }))
    .filter((t) => t.start)
    .sort((a, b) => a.y - b.y);

  const pairedTimes = [];
  for (const t of timeAnchors) {
    const prev = pairedTimes[pairedTimes.length - 1];
    const gap = Math.max(17, 2.5 * t.h, prev ? 2.5 * prev.h : 0);
    if (prev && !prev.end && t.y - prev.y < gap) {
      prev.end = t.start;
    } else {
      pairedTimes.push({ ...t });
    }
  }

  const periodNumbers = items
    .filter((it) => it.x < minX + spanW * 0.18 && /^(?:Period\s*|P|第)?([1-9]\d?)节?$/i.test(it.s) && it.y > headerY - 2)
    .map((it) => ({ n: Number(it.s.match(/\d{1,2}/)[0]), y: it.y }))
    .sort((a, b) => a.y - b.y);

  let rowAnchors = pairedTimes.length >= 1
    ? pairedTimes
    : periodNumbers.map((p) => ({ y: p.y, start: '', end: '', index: p.n }));

  if (!rowAnchors.length) {
    const bodyYs = items.filter((it) => it.y > headerY + 8).map((it) => it.y).sort((a, b) => a - b);
    const clusters = [];
    for (const y of bodyYs) {
      if (!clusters.length || y - clusters[clusters.length - 1] > 22) clusters.push(y);
    }
    rowAnchors = clusters.slice(0, 12).map((y, idx) => ({ y, start: '', end: '', index: idx + 1 }));
  }

  const mergedHLines = [];
  for (const y of hLines) {
    if (!mergedHLines.length || y - mergedHLines[mergedHLines.length - 1] >= 14) {
      mergedHLines.push(y);
    } else {
      mergedHLines[mergedHLines.length - 1] = (mergedHLines[mergedHLines.length - 1] + y) / 2;
    }
  }

  let rowBands = null;
  if (mergedHLines.length >= rowAnchors.length + 1) {
    const snapped = rowAnchors.map((ra, idx) => {
      for (let i = 0; i < mergedHLines.length - 1; i++) {
        if (ra.y >= mergedHLines[i] - 2 && ra.y < mergedHLines[i + 1] + 2) {
          const matchedNum = periodNumbers.reduce((best, p) => (!best || Math.abs(p.y - ra.y) < Math.abs(best.y - ra.y) ? p : best), null);
          return {
            index: ra.index || (matchedNum && Math.abs(matchedNum.y - ra.y) < 18 ? matchedNum.n : idx + 1),
            top: mergedHLines[i],
            bottom: mergedHLines[i + 1],
            start: ra.start || '',
            end: ra.end || ''
          };
        }
      }
      return null;
    });
    if (snapped.every(Boolean) && snapped.every((b, i) => !i || b.top >= snapped[i - 1].top)) {
      rowBands = snapped;
    }
  }

  const vectorMatched = Boolean(rowBands);
  if (!rowBands) {
    rowBands = rowAnchors.map((ra, idx) => {
      const prevY = rowAnchors[idx - 1]?.y ?? (ra.y - 26);
      const nextY = rowAnchors[idx + 1]?.y ?? maxY;
      const step = rowAnchors.length > 1 ? rowAnchors[1].y - rowAnchors[0].y : 40;
      const matchedNum = periodNumbers.reduce((best, p) => (!best || Math.abs(p.y - ra.y) < Math.abs(best.y - ra.y) ? p : best), null);
      return {
        index: ra.index || (matchedNum && Math.abs(matchedNum.y - ra.y) < 18 ? matchedNum.n : idx + 1),
        top: idx === 0 ? Math.max(headerY + 4, ra.y - step / 2) : (prevY + ra.y) / 2,
        bottom: idx === rowAnchors.length - 1 ? maxY + 2 : (ra.y + nextY) / 2,
        start: ra.start || '',
        end: ra.end || ''
      };
    });
  }

  let colBands = [];
  if (vLines.length >= 2) {
    const bracketed = dayCols.map((dc) => {
      let left = null;
      let right = null;
      for (const vx of vLines) {
        if (vx <= dc.x) left = vx;
        else if (right === null) right = vx;
      }
      if (left !== null && right === null) {
        right = Math.max(maxX + 6, page.width || maxX + 6);
      }
      return left !== null && right !== null && right - left >= 24
        ? { day: dc.day, left, right, clipped: Boolean(dc.clipped) }
        : null;
    });
    if (bracketed.every(Boolean) && bracketed.every((b, k) => !k || b.left >= bracketed[k - 1].right - 2)) {
      colBands = bracketed;
    }
  }
  if (!colBands.length) {
    dayCols.forEach((dc, idx) => {
      const step = dayCols.length > 1 ? (dayCols[1].x - dayCols[0].x) / 2 : spanW * 0.12;
      colBands.push({
        day: dc.day,
        left: idx === 0 ? Math.max(minX, dc.x - step) : (dayCols[idx - 1].x + dc.x) / 2,
        right: idx === dayCols.length - 1 ? Math.max(maxX + 6, dc.x + step) : (dc.x + dayCols[idx + 1].x) / 2,
        clipped: Boolean(dc.clipped)
      });
    });
  }

  const itemsInBand = (col, row) => items.filter((it) => {
    const cy = it.y - (it.h || 8) * 0.35;
    return it.x + Math.min(it.w * 0.25, 8) >= col.left && it.x < col.right && cy >= row.top && cy < row.bottom;
  });

  const lessons = [];
  for (const col of colBands) {
    const consumedRows = new Set();

    for (let rIdx = 0; rIdx < rowBands.length; rIdx++) {
      if (consumedRows.has(rIdx)) continue;
      const startRow = rowBands[rIdx];
      const baseItems = itemsInBand(col, startRow);
      if (!baseItems.length) continue;

      let endIdx = rIdx;
      const cellItems = baseItems.slice();

      while (endIdx + 1 < rowBands.length && (endIdx - rIdx + 1) < 4) {
        const curBottom = rowBands[endIdx].bottom;
        const nextRow = rowBands[endIdx + 1];
        const nextItems = itemsInBand(col, nextRow);
        const activeCard = matchColorCard(cards, col.left, startRow.top, col.right, rowBands[endIdx].bottom);
        const cardSpansNext = Boolean(activeCard && activeCard.y1 > curBottom + Math.max(8, (nextRow.bottom - nextRow.top) * 0.25));
        const missingDivider = hSegments.length > 0 &&
          hasAnyBoundaryRule(hSegments, curBottom) &&
          !hasHorizontalDividerBetween(hSegments, col.left, col.right, curBottom);

        if (!cardSpansNext && !missingDivider) break;

        if (nextItems.length > 0 && !cardSpansNext) {
          const nextCls = classifyCellLines(clusterLinesByY(nextItems), knownSubjectSet);
          if (nextCls && nextCls.subject) break;
        }

        endIdx++;
        consumedRows.add(endIdx);
        if (nextItems.length) cellItems.push(...nextItems);
      }

      const endRow = rowBands[endIdx];
      const periodSpan = endIdx - rIdx + 1;

      for (const blk of splitCellSegments(clusterLinesByY(cellItems))) {
        const parsed = classifyCellLines(blk, knownSubjectSet);
        if (!parsed) continue;
        parsed.day = col.day;
        parsed.periodIndex = startRow.index;
        parsed.start = startRow.start;
        parsed.end = endRow.end || startRow.end;
        parsed.parseMethod = vectorMatched ? 'vector-grid' : 'text-layout';
        parsed._clippedCol = Boolean(col.clipped);
        attachCellTelemetry(
          parsed,
          pageNum,
          { x0: col.left, y0: startRow.top, x1: col.right, y1: endRow.bottom },
          cellItems,
          cards,
          periodSpan
        );
        lessons.push(parsed);
      }
    }
  }

  return {
    lessons,
    periods: rowBands.filter((r) => r.start).map((r) => ({ index: r.index, start: r.start, end: r.end })),
    defaultRoom,
    transposed: false
  };
}

/**
 * Parse extracted PDF or OCR pages into normalized lesson rows + metadata.
 * @param {Array<{ items: any[], hLines?: number[], vLines?: number[] }>} pages
 * @param {{ knownSubjects?: any[], isOcr?: boolean }} [opts]
 */
export function parsePages(pages, opts = {}) {
  const knownSubjectSet = buildKnownSubjectSet(opts.knownSubjects);
  const allLessons = [];
  const periodMap = new Map();
  let defaultRoom = '';
  let transposed = false;

  const pageList = pages || [];
  for (let pIdx = 0; pIdx < pageList.length; pIdx++) {
    const page = pageList[pIdx];
    const res = parseSinglePage(page, knownSubjectSet, Boolean(opts.isOcr || page.ocr), pIdx);
    if (res.defaultRoom && !defaultRoom) defaultRoom = res.defaultRoom;
    if (res.transposed) transposed = true;
    for (const p of res.periods) {
      if (!periodMap.has(p.index)) periodMap.set(p.index, p);
    }
    allLessons.push(...res.lessons);
  }

  applyDynamicConsensus(allLessons, knownSubjectSet);
  const finalRows = mergeSplitLessons(allLessons);
  const daysDetected = new Set(finalRows.map((r) => r.day)).size;
  const periods = Array.from(periodMap.values()).sort((a, b) => a.index - b.index);

  return Object.assign(finalRows, {
    periods,
    meta: {
      defaultRoom,
      daysDetected,
      periodCount: periods.length || Math.max(0, ...finalRows.map((r) => r.periodIndex || 0)),
      transposed
    }
  });
}

function parseLineEntry(rawLine, knownSubjectSet) {
  const clean = normalizeText(rawLine);
  if (!clean) return null;

  // Pipe / tab / semicolon separated fields: "Mon | 1 | Physics | Dr. Lin | Lab 302 | Week A"
  let parts = null;
  if (rawLine.includes('\t')) parts = rawLine.split('\t').map((p) => p.trim());
  else if (/[|;]/.test(rawLine)) parts = rawLine.split(/\s*[|;]\s*/).map((p) => p.trim());

  if (parts && parts.length >= 4) {
    const d = dayOf(parts[0]);
    const pIdx = Number(String(parts[1]).replace(/\D/g, ''));
    if (d >= 0 && pIdx >= 1 && pIdx <= 12) {
      const wk = extractWeek(parts.slice(2).join(' '));
      const subjWk = extractWeek(parts[2] || '');
      return {
        day: d,
        periodIndex: pIdx,
        start: '',
        end: '',
        subject: subjWk.rest || parts[2] || '',
        subjectEn: '',
        teacher: parts[3] || '',
        room: parts[4] || '',
        week: wk.week || 'all',
        note: parts.slice(5).filter(Boolean).join(' · '),
        source: rawLine.trim()
      };
    }
  }

  // 3-part format: "Mon 1 Physics | Dr. Lin | Lab 302"
  if (parts && parts.length === 3) {
    const m = normalizeText(parts[0]).match(/^(\S+)\s+P?(\d{1,2})\s+(.+)$/i);
    if (m) {
      const d = dayOf(m[1]);
      if (d >= 0) {
        const wk = extractWeek(m[3]);
        return {
          day: d,
          periodIndex: Number(m[2]),
          start: '',
          end: '',
          subject: wk.rest.trim(),
          subjectEn: '',
          teacher: parts[1] || '',
          room: parts[2] || '',
          week: wk.week || 'all',
          note: '',
          source: rawLine.trim()
        };
      }
    }
  }

  // Space-delimited smart line: "Mon P2 AP Calc Dr. Lin (B204) Week A" or "周一 2 数学 王老师 302室"
  const mLine = clean.match(/^(\S+)\s+P?(\d{1,2})\s+(.+)$/i);
  if (!mLine) return null;
  const d = dayOf(mLine[1]);
  const pIdx = Number(mLine[2]);
  if (d < 0 || pIdx < 1 || pIdx > 12) return null;

  let body = mLine[3].replace(/[|;]/g, ' ');
  const wk = extractWeek(body);
  body = wk.rest;

  let room = '';
  const rm = extractRoom(body);
  if (rm) {
    room = rm.room;
    body = rm.rest;
  }

  let teacher = '';
  const tc = extractTeacher(body, knownSubjectSet);
  if (tc) {
    teacher = tc.teacher;
    body = tc.rest;
  }

  // Secondary check if room preceded teacher ("Mon 1 Physics B204 Mr Chen")
  if (!room && body) {
    const rm2 = extractRoom(body);
    if (rm2) {
      room = rm2.room;
      body = rm2.rest;
    }
  }

  return {
    day: d,
    periodIndex: pIdx,
    start: '',
    end: '',
    subject: normalizeText(body),
    subjectEn: '',
    teacher,
    room,
    week: wk.week || 'all',
    note: '',
    source: rawLine.trim()
  };
}

/**
 * Parse pasted Excel/Google Sheets grid OR line-by-line text using full
 * two-pass dynamic room/teacher entity detection.
 * @param {string} rawText
 * @param {{ knownSubjects?: any[] }} [opts]
 */
export function parseText(rawText, opts = {}) {
  const text = String(rawText || '');
  const lines = text.split(/\r?\n/).filter((l) => l.trim());
  if (!lines.length) return Object.assign([], { periods: [], meta: { defaultRoom: '', daysDetected: 0, periodCount: 0, transposed: false } });

  const knownSubjectSet = buildKnownSubjectSet(opts.knownSubjects);

  // Detect spreadsheet TSV grid copy-paste (first row has >= 2 weekday headers across tabs)
  const firstCols = lines[0].split('\t').map((c) => normalizeText(c));
  const headerDayMap = firstCols.map((c) => dayOf(c));
  if (headerDayMap.filter((d) => d >= 0).length >= 2) {
    const rows = [];
    const periods = [];
    for (let r = 1; r < lines.length; r++) {
      const cells = lines[r].split('\t');
      const rowHead = normalizeText(cells[0] || '');
      const tm = parseTimeRange(rowHead);
      const pMatch = rowHead.match(/\d{1,2}/);
      const pIdx = tm ? r : (pMatch ? Number(pMatch[0]) : r);
      if (tm?.start) periods.push({ index: pIdx, start: tm.start, end: tm.end || '' });

      for (let c = 0; c < Math.min(cells.length, headerDayMap.length); c++) {
        const d = headerDayMap[c];
        if (d < 0) continue;
        const val = cells[c]?.trim();
        if (!val) continue;
        const subLines = val.split(/\s*(?:\/|\n|·)\s*/).filter(Boolean);
        const classified = classifyCellLines(subLines, knownSubjectSet);
        if (!classified) continue;
        classified.day = d;
        classified.periodIndex = pIdx;
        classified.start = tm?.start || '';
        classified.end = tm?.end || '';
        classified.parseMethod = 'sheet-grid';
        rows.push(classified);
      }
    }
    applyDynamicConsensus(rows, knownSubjectSet);
    const finalRows = mergeSplitLessons(rows);
    return Object.assign(finalRows, {
      periods,
      meta: { defaultRoom: '', daysDetected: new Set(finalRows.map((x) => x.day)).size, periodCount: periods.length || finalRows.length, transposed: false }
    });
  }

  // Line-by-line parsing
  const parsed = lines.map((ln) => parseLineEntry(ln, knownSubjectSet)).filter((r) => r && (r.subject || r.room || r.teacher));
  return Object.assign(parsed, {
    periods: [],
    meta: { defaultRoom: '', daysDetected: new Set(parsed.map((x) => x.day)).size, periodCount: Math.max(0, ...parsed.map((x) => x.periodIndex || 0)), transposed: false }
  });
}
