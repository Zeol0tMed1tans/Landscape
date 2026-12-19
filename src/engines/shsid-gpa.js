/* Landscape — SHSID GPA estimate and interface.
 *
 * Course availability is checked against local reference catalogs and public
 * SHSID department pages where possible. Numeric bands, credits and offsets
 * remain community reference rules, not an official transcript formula.
 * Results may be inaccurate and must be verified with SHSID records.
 */
import { CALC } from './calc.js';
import { Store } from './store.js';
const global = globalThis;
  var G = {};
  var VERSION = 1;

  function text(v) {
    var lang = global.I18N && global.I18N.getLang ? global.I18N.getLang() : 'en';
    if (v && typeof v === 'object') return skinMeta(v[lang] || v.en || '', lang);
    return String(v || '');
  }
  /* Programme labels use commas rather than middle dots. */
  function skinMeta(s, lang) {
    if (!(global.I18N && global.I18N.skin && global.I18N.skin())) return s;
    return String(s).replace(/ · /g, lang === 'zh' ? '，' : ', ');
  }
  function loc(en, zh) { return { en: en, zh: zh }; }

  var LEVEL_NAMES = {
    'S': loc('S', '标准'),
    'S+': loc('S+', '标准加'),
    'H': loc('H', '荣誉'),
    'H+': loc('H+', '荣誉加'),
    'AP': loc('AP', 'AP'),
    'AL': loc('A-Level', 'A-Level'),
    'IB': loc('IB', 'IB'),
    'I2': loc('I–II', 'I–II'),
    'I34': loc('III–IV', 'III–IV'),
    'C5': loc('V–VIII', 'V–VIII'),
    'IX': loc('IX', 'IX')
  };

  var PERCENT_BANDS = [
    { id: 'f', min: 0, max: 59.999999, badge: 'F', letter: 'F', base: 0.0, unweighted: 0 },
    { id: 'cminus', min: 60, max: 62.999999, badge: 'C-', letter: 'C-', base: 2.3, unweighted: 1.7 },
    { id: 'c', min: 63, max: 67.999999, badge: 'C', letter: 'C', base: 2.6, unweighted: 2.0 },
    { id: 'cplus', min: 68, max: 72.999999, badge: 'C+', letter: 'C+', base: 3.0, unweighted: 2 },
    { id: 'bminus', min: 73, max: 77.999999, badge: 'B-', letter: 'B-', base: 3.3, unweighted: 3 },
    { id: 'b', min: 78, max: 82.999999, badge: 'B', letter: 'B', base: 3.6, unweighted: 3 },
    { id: 'bplus', min: 83, max: 87.999999, badge: 'B+', letter: 'B+', base: 3.9, unweighted: 3 },
    { id: 'aminus', min: 88, max: 92.999999, badge: 'A-', letter: 'A-', base: 4.2, unweighted: 4 },
    { id: 'a', min: 93, max: 100.000001, badge: 'A+', letter: 'A/A+', base: 4.5, unweighted: 4 }
  ];

  var IB_BANDS = {
    1: { badge: 'F', letter: 'F', base: 0.0, unweighted: 0 },
    2: { badge: 'F', letter: 'F', base: 0.0, unweighted: 0 },
    3: { badge: 'F', letter: 'F', base: 0.0, unweighted: 0 },
    4: { badge: 'C', letter: 'C/C-', base: 2.6, unweighted: 2 },
    5: { badge: 'B-', letter: 'B-', base: 3.3, unweighted: 3 },
    6: { badge: 'B+', letter: 'B+', base: 3.9, unweighted: 3 },
    7: { badge: 'A+', letter: 'A/A+', base: 4.5, unweighted: 4 }
  };

  var IB_OTHER_BANDS = {
    F: { badge: 'F', letter: 'F', base: 0.0, unweighted: 0, matrix: 0 },
    D: { badge: 'D', letter: 'D', base: 0.0, unweighted: 1, matrix: 1 },
    C: { badge: 'C', letter: 'C', base: 2.5, unweighted: 2, matrix: 2 },
    B: { badge: 'B', letter: 'B', base: 4.0, unweighted: 3, matrix: 3 },
    A: { badge: 'A', letter: 'A', base: 4.5, unweighted: 4, matrix: 4 }
  };

  var TOK_EE_MATRIX = [
    [0.0, 0.0, 0.0, 0.0, 0.0],
    [0.0, 0.0, 0.0, 2.5, 4.0],
    [0.0, 0.0, 2.5, 2.5, 4.0],
    [0.0, 2.5, 2.5, 4.0, 4.5],
    [0.0, 4.0, 4.0, 4.5, 4.5]
  ];

  function lev(id, credit, offset) {
    return { id: id, label: LEVEL_NAMES[id], credit: credit, offset: offset };
  }

  function makeLevels(kind, credit, opts) {
    opts = opts || {};
    switch (kind) {
      case 'english':
        return [lev('S', credit, -0.5), lev('S+', credit, -0.35), lev('H', credit, -0.2), lev('H+', credit, -0.1)]
          .concat(opts.ap ? [lev('AP', opts.apCredit || credit, 0)] : []);
      case 'schoolPlus':
        return [lev('S', credit, -0.5), lev('S+', credit, -0.35), lev('H', credit, -0.2)];
      case 'schoolPlusNoH':
        return [lev('S', credit, -0.5), lev('S+', credit, -0.35)];
      case 'schoolHPlus':
        return [lev('S', credit, -0.5), lev('S+', credit, -0.35), lev('H', credit, -0.2), lev('H+', credit, -0.1)];
      case 'math9':
        return [lev('S', credit, -0.5), lev('S+', credit, -0.35), lev('H', credit, -0.2), lev('H+', credit, -0.1)];
      case 'math10':
        return [lev('S', credit, -0.5), lev('H', credit, -0.2)]
          .concat(opts.ap ? [lev('AP', opts.apCredit || credit, 0)] : []);
      case 'chem9':
        return [lev('S', credit, -0.5), lev('S+', credit, -0.35), lev('H', credit, -0.2)];
      case 'phys9':
        return [lev('S', credit, -0.5), lev('S+', credit, -0.35), lev('H', credit, -0.2)];
      case 'schoolNoPlus':
        return [lev('S', credit, -0.5), lev('H', credit, -0.2)];
      case 'schoolAP':
        return [lev('S', credit, -0.5), lev('H', credit, -0.2)]
          .concat(opts.ap ? [lev('AP', opts.apCredit || credit, 0)] : []);
      case 'chineseMiddle':
        return [lev('I2', credit, -0.4), lev('I34', credit, -0.3), lev('S', credit, -0.2), lev('IX', credit, -0.1)];
      case 'chineseHigh':
        return [lev('I2', credit, -0.5), lev('I34', credit, -0.4), lev('C5', credit, -0.3), lev('IX', credit, -0.2)]
          .concat(opts.ap ? [lev('AP', opts.apCredit || credit, -0.3)] : []);
      case 'mathAdvanced':
        return [lev('S', credit, -0.5), lev('S+', credit, -0.35), lev('H', credit, -0.2), lev('H+', credit, -0.1), lev('AL', credit, 0), lev('AP', credit, 0)];
      case 'moduleScience':
        return [lev('S', credit, -0.5), lev('S+', credit, -0.35), lev('H', credit, -0.2), lev('AL', credit, 0), lev('AP', credit, 0)];
      case 'moduleHumanities':
        return [lev('S', credit, -0.5), lev('S+', credit, -0.35), lev('H', credit, -0.2), lev('AP', credit, 0)];
      case 'moduleCombined':
        return [lev('S', credit, -0.5), lev('S+', credit, -0.35), lev('H', credit, -0.2),
          lev('AL', opts.alCredit || credit, 0), lev('AP', opts.apCredit || credit, 0)];
      case 'moduleM3':
        return [lev('S', credit, -0.5), lev('S+', credit, -0.35), lev('H', credit, -0.2)];
      case 'moduleM4':
        return [lev('S', credit, -0.5), lev('S+', credit, -0.35), lev('H', credit, -0.2),
          lev('AL', opts.alCredit || credit, 0), lev('AP', opts.apCredit || credit, 0)];
      case 'art':
        return [lev('S', credit, -0.5), lev('H', credit, -0.2)]
          .concat(opts.ap ? [lev('AP', opts.apCredit || credit, 0)] : []);
      case 'ib':
        return [lev('IB', credit, 0)];
      case 'ibOther':
        return [lev('IB', credit, 0)];
      default:
        return [lev('S', credit, -0.5), lev('S+', credit, -0.35), lev('H', credit, -0.2)];
    }
  }

  function slot(id, label, credit, scoreKind, choices, levelKind, opts, group) {
    opts = opts || {};
    return {
      id: id,
      label: label,
      credit: credit,
      kind: scoreKind || 'percent',
      choices: choices || null,
      levels: makeLevels(levelKind || 'schoolPlus', credit, opts),
      group: group || null,
      optional: !!opts.optional
    };
  }

  var SCIENCE_CHOICES = [loc('Biology', '生物'), loc('Chemistry', '化学'), loc('Physics', '物理')];
  var G9_ELECTIVES = [loc('Biology', '生物'), loc('Geography', '地理'), loc('Computer Science', '计算机科学')];
  var G10_SCIENCES = [loc('Biology', '生物'), loc('Chemistry', '化学'), loc('Physics', '物理')];
  var G10_ELECTIVES = [
    loc('Economics', '经济'), loc('Geography', '地理'), loc('Computer Science', '计算机科学'),
    loc('Music', '音乐'), loc('Visual Arts', '视觉艺术'), loc('Drama', '戏剧')
  ];
  var HUMANITY_CHOICES = [
    loc('US Overview', '美国概况'), loc('Human Geography', '人文地理'), loc('Chinese History', '中国历史'),
    loc('Western Civilization', '西方文明'), loc('Psychology', '心理学'), loc('Computer Science', '计算机科学'),
    loc('Art', '艺术'), loc('US History', '美国历史'), loc('World History', '世界历史'),
    loc('Economics', '经济'), loc('Art History', '艺术史')
  ];
  var M4_CHOICES = [
    loc('Environmental Engineering', '环境工程'), loc('Philosophy', '哲学'), loc('Creative Writing', '创意写作'),
    loc('Business Management', '商业管理'), loc('Computer Skills', '计算机技能'), loc('Introduction to Law', '法学入门'),
    loc('Psychology', '心理学'), loc('French', '法语'), loc('Spanish', '西班牙语'), loc('Japanese', '日语'),
    loc('Music Theory', '乐理')
  ];
  var M5_CHOICES = [
    loc('Opera Singing', '歌剧演唱'), loc('Acappella', '阿卡贝拉'), loc('Applied Acting', '应用表演'),
    loc('Arts 1', '艺术 1'), loc('French', '法语'), loc('Spanish', '西班牙语'), loc('Japanese', '日语'),
    loc('Economics', '经济'), loc('Environmental Science', '环境科学')
  ];
  var IB_ELECTIVES = [
    loc('Biology', '生物'), loc('Chemistry', '化学'), loc('Economics', '经济'),
    loc('Environmental Systems', '环境系统'), loc('History', '历史'), loc('Computer Science', '计算机科学'),
    loc('Music', '音乐'), loc('Physics', '物理'), loc('Psychology', '心理学'), loc('Visual Arts', '视觉艺术')
  ];
  var M45_CHOICES = M4_CHOICES.concat(M5_CHOICES);

  function buildSchedules() {
    var list = [];

    list.push({
      id: 'g7-school', grade: 7, track: 'school',
      label: loc('Grade 7 · School', '7 年级 · 校内课程'),
      slots: [
        slot('eng', loc('English', '英语'), 6, 'percent', null, 'english'),
        slot('math', loc('Mathematics', '数学'), 6, 'percent', null, 'schoolPlus'),
        slot('hist', loc('History', '历史'), 5, 'percent', null, 'schoolPlus'),
        slot('chi', loc('Chinese', '中文'), 5, 'percent', null, 'chineseMiddle'),
        slot('sci', loc('Science', '科学'), 3, 'percent', null, 'schoolPlusNoH'),
        slot('art', loc('Art', '艺术'), 1, 'percent', null, 'art')
      ]
    });

    list.push({
      id: 'g8-school', grade: 8, track: 'school',
      label: loc('Grade 8 · School', '8 年级 · 校内课程'),
      slots: [
        slot('eng', loc('English', '英语'), 6, 'percent', null, 'english'),
        slot('math', loc('Mathematics', '数学'), 6, 'percent', null, 'schoolHPlus'),
        slot('geo', loc('Geography', '地理'), 5, 'percent', null, 'schoolHPlus'),
        slot('chi', loc('Chinese', '中文'), 5, 'percent', null, 'chineseMiddle'),
        slot('bio', loc('Biological Science', '生物科学'), 3, 'percent', null, 'schoolNoPlus'),
        slot('phy', loc('Physical Science', '物理科学'), 2.5, 'percent', null, 'schoolNoPlus'),
        slot('art', loc('Art', '艺术'), 1, 'percent', null, 'art')
      ]
    });

    list.push({
      id: 'g9-school', grade: 9, track: 'school',
      label: loc('Grade 9 · School', '9 年级 · 校内课程'),
      slots: [
        slot('eng', loc('English', '英语'), 6.5, 'percent', null, 'english'),
        slot('math', loc('Geometry', '几何'), 6, 'percent', null, 'math9'),
        slot('hist', loc('History', '历史'), 4, 'percent', null, 'schoolHPlus'),
        slot('chem', loc('Chemistry', '化学'), 3, 'percent', null, 'chem9'),
        slot('chi', loc('Chinese', '中文'), 3, 'percent', null, 'chineseHigh'),
        slot('elec', loc('Elective', '选修'), 3, 'percent', G9_ELECTIVES, 'schoolPlus'),
        slot('phy', loc('Physics', '物理'), 3, 'percent', null, 'phys9'),
        slot('art', loc('Art', '艺术'), 1, 'percent', null, 'art')
      ]
    });

    list.push({
      id: 'g10-school', grade: 10, track: 'school',
      label: loc('Grade 10 · School + AP options', '10 年级 · 校内课程 + AP'),
      slots: [
        slot('eng', loc('English', '英语'), 6, 'percent', null, 'english', { ap: true }),
        slot('chi', loc('Chinese', '中文'), 3, 'percent', null, 'chineseHigh', { ap: true }),
        slot('math', loc('Pre-Calculus', '微积分预备'), 5.5, 'percent', null, 'math10', { ap: true }),
        slot('hist', loc('History', '历史'), 4, 'percent', null, 'schoolAP', { ap: true, apCredit: 5 }),
        slot('sci1', loc('Science 1', '科学 1'), 4, 'percent', G10_SCIENCES, 'schoolPlus'),
        slot('sci2', loc('Science 2', '科学 2'), 4, 'percent', G10_SCIENCES, 'schoolPlus'),
        slot('elec', loc('Elective', '选修'), 4, 'percent', G10_ELECTIVES, 'schoolAP', { ap: true }),
        slot('art', loc('Art', '艺术'), 1, 'percent', null, 'art')
      ]
    });

    function apSlots(twoScience, combined, splitElectives, grade) {
      var math = slot('math', loc('Mathematics', '数学'), 6, 'percent', null, 'mathAdvanced');
      var eng = slot('eng', loc('English', '英语'), 6, 'percent', null, 'english', { ap: true });
      var chi = slot('chi', loc('Chinese', '中文'), 3, 'percent', null, 'chineseHigh', { ap: true });
      var hum = slot('hum', loc('Humanities module', '人文模块'), 4.5, 'percent', HUMANITY_CHOICES, 'moduleHumanities');
      var artOpt = slot('art', loc('Art', '艺术'), 1, 'percent', null, 'art', { ap: true, optional: true });
      if (twoScience) {
        return [math, eng,
          slot('sci1', loc('Science module 1', '科学模块 1'), 6, 'percent', SCIENCE_CHOICES, 'moduleScience'),
          slot('sci2', loc('Science module 2', '科学模块 2'), 6, 'percent', SCIENCE_CHOICES, 'moduleScience'),
          hum, chi, artOpt];
      }
      if (combined) {
        return [math, eng,
          slot('sci', loc('Science module', '科学模块'), 6, 'percent', SCIENCE_CHOICES, 'moduleScience'),
          hum,
          slot('m34', loc('Elective module', '选修模块'), 3, 'percent', M45_CHOICES, 'moduleCombined', { alCredit: 6, apCredit: 4.5 }),
          chi, artOpt];
      }
      return [math, eng,
        slot('sci', loc('Science module', '科学模块'), 6, 'percent', SCIENCE_CHOICES, 'moduleScience'),
        hum,
        slot('m3', loc('Elective module 1', '选修模块 1'), 3, 'percent', M4_CHOICES, 'moduleM3', null, { kind: 'max', id: 'm34' }),
        slot('m4', loc('Elective module 2', '选修模块 2'), 3, 'percent', M5_CHOICES, 'moduleM4', { alCredit: 6, apCredit: 4.5 }, { kind: 'max', id: 'm34' }),
        chi, artOpt];
    }

    [11, 12].forEach(function (grade) {
      list.push({
        id: 'g' + grade + '-ap-2sci', grade: grade, track: 'ap-a-level',
        label: loc('Grade ' + grade + ' · AP/A-Level · 2 sciences', grade + ' 年级 · AP/A-Level · 2 门科学'),
        slots: apSlots(true, false, false, grade)
      });
      list.push({
        id: 'g' + grade + '-ap-combined', grade: grade, track: 'ap-a-level',
        label: loc('Grade ' + grade + ' · AP/A-Level · science + combined elective', grade + ' 年级 · AP/A-Level · 科学 + 合并选修'),
        slots: apSlots(false, true, false, grade)
      });
      list.push({
        id: 'g' + grade + '-ap-split', grade: grade, track: 'ap-a-level',
        label: loc('Grade ' + grade + ' · AP/A-Level · science + 2 electives', grade + ' 年级 · AP/A-Level · 科学 + 2 门选修'),
        slots: apSlots(false, false, true, grade)
      });
    });

    function ibSlots(withEE) {
      var out = [
        slot('math', loc('Mathematics', '数学'), 1, 'ib', null, 'ib'),
        slot('eng', loc('English', '英语'), 1, 'ib', null, 'ib'),
        slot('chi', loc('Chinese', '中文'), 1, 'ib', null, 'ib'),
        slot('e1', loc('IB elective 1', 'IB 选修 1'), 1, 'ib', IB_ELECTIVES, 'ib'),
        slot('e2', loc('IB elective 2', 'IB 选修 2'), 1, 'ib', IB_ELECTIVES, 'ib'),
        slot('e3', loc('IB elective 3', 'IB 选修 3'), 1, 'ib', IB_ELECTIVES, 'ib')
      ];
      if (withEE) {
        out.push(slot('tok', loc('Theory of Knowledge', '知识论'), 0.5, 'ibOther', null, 'ibOther', null, { kind: 'matrix', id: 'tokee', index: 0 }));
        out.push(slot('ee', loc('Extended Essay', '拓展论文'), 0.5, 'ibOther', null, 'ibOther', null, { kind: 'matrix', id: 'tokee', index: 1 }));
      } else {
        out.push(slot('tok', loc('Theory of Knowledge', '知识论'), 0.5, 'ibOther', null, 'ibOther'));
      }
      return out;
    }

    list.push({
      id: 'g11-ib', grade: 11, track: 'ib',
      label: loc('Grade 11 · IB · without EE', '11 年级 · IB · 不含 EE'),
      slots: ibSlots(false)
    });
    list.push({
      id: 'g11-ib-ee', grade: 11, track: 'ib',
      label: loc('Grade 11 · IB · with EE', '11 年级 · IB · 含 EE'),
      slots: ibSlots(true)
    });
    list.push({
      id: 'g12-ib', grade: 12, track: 'ib',
      label: loc('Grade 12 · IB', '12 年级 · IB'),
      slots: ibSlots(true)
    });

    return list;
  }

  var SCHEDULES = buildSchedules();
  var GRADES = [7, 8, 9, 10, 11, 12];

  function schedulesForGrade(grade) {
    return SCHEDULES.filter(function (s) { return s.grade === Number(grade); });
  }
  function scheduleById(id) {
    for (var i = 0; i < SCHEDULES.length; i++) if (SCHEDULES[i].id === id) return SCHEDULES[i];
    return null;
  }
  function levelOf(slotDef, levelId) {
    for (var i = 0; i < slotDef.levels.length; i++) {
      if (slotDef.levels[i].id === levelId) return slotDef.levels[i];
    }
    return slotDef.levels[0];
  }

  function percentScore(value) {
    if (value === '' || value === null || value === undefined) return null;
    if (typeof value === 'string') {
      value = value.trim();
      if (!value) return null;
    }
    /* A letter grade typed straight into a percent slot ("A-", "b+") maps to
       the band that letter's midpoint falls into — same stand-in the rest of
       the planner uses. */
    var lv = String(value).trim().toUpperCase();
    if (global.CALC && global.CALC.isLetter && global.CALC.isLetter(lv)) {
      var mid = global.CALC.MID[lv];
      if (mid !== undefined) return percentScore(String(mid));
    }
    var n = Number(value);
    if (isNaN(n) || n < 0 || n > 100) return null;
    /* Highest band whose lower bound is reached. Testing `max` too left gaps
       (59.9999995 fell between 59.999999 and 60 and the course vanished);
       `max` is only used for the scale labels. No rounding: 92.9 is an A-. */
    for (var i = PERCENT_BANDS.length - 1; i >= 0; i--) {
      if (n >= PERCENT_BANDS[i].min) return PERCENT_BANDS[i];
    }
    return null;
  }

  function scoreInfo(slotDef, value) {
    if (value === '' || value === null || value === undefined) return null;
    if (slotDef.kind === 'ib') {
      var n = Number(value);
      if (!Number.isInteger(n) || n < 1 || n > 7) return null;
      return IB_BANDS[n];
    }
    if (slotDef.kind === 'ibOther') {
      var key = String(value).trim().toUpperCase();
      return IB_OTHER_BANDS[key] || null;
    }
    return percentScore(value);
  }

  function topScoreValue(slotDef) {
    if (slotDef.kind === 'ib') return 7;
    if (slotDef.kind === 'ibOther') return 'A';
    return 100;
  }

  function validInput(slotDef, raw) {
    raw = raw && typeof raw === 'object' ? raw : {};
    var input = { course: -1, level: slotDef.levels[0].id, score: '', credit: '', customGpa: '', offset: '' };
    if (slotDef.choices) {
      var c = Number(raw.course);
      input.course = (!isNaN(c) && c >= 0 && c < slotDef.choices.length) ? c : -1;
    }
    var found = false;
    for (var i = 0; i < slotDef.levels.length; i++) {
      if (slotDef.levels[i].id === raw.level) { input.level = raw.level; found = true; break; }
    }
    if (!found) input.level = slotDef.levels[0].id;
    if (raw.score !== undefined && raw.score !== null) input.score = String(raw.score);
    if (scoreInfo(slotDef, input.score) === null) input.score = '';
    if (raw.credit !== '' && raw.credit !== undefined && raw.credit !== null) {
      var cr = Number(raw.credit);
      if (isFinite(cr) && cr > 0 && cr <= 20) input.credit = Math.round(cr * 100) / 100;
    }
    if (raw.customGpa !== '' && raw.customGpa !== undefined && raw.customGpa !== null) {
      var cg = Number(raw.customGpa);
      if (isFinite(cg) && cg >= 0 && cg <= 5) input.customGpa = Math.round(cg * 1000) / 1000;
    }
    if (raw.offset !== '' && raw.offset !== undefined && raw.offset !== null) {
      var ov = Number(raw.offset);
      if (isFinite(ov) && ov >= -1.5 && ov <= 1.5) input.offset = Math.round(ov * 1000) / 1000;
    }
    return input;
  }

  function defaultState() {
    return {
      version: VERSION,
      grade: 10,
      scheduleId: 'g10-school',
      activeSemester: 's1',
      /* 'simple': every course counts once. 'credit': courses count by credit,
         like the weighted GPA. Schools differ, so the student picks. */
      unweightedMode: 'simple',
      semesters: { s1: {}, s2: {} }
    };
  }

  function sanitizeState(candidate) {
    var state = defaultState();
    candidate = candidate && typeof candidate === 'object' ? candidate : {};
    if (GRADES.indexOf(Number(candidate.grade)) >= 0) state.grade = Number(candidate.grade);
    var byGrade = schedulesForGrade(state.grade);
    var wanted = scheduleById(candidate.scheduleId);
    state.scheduleId = (wanted && wanted.grade === state.grade) ? wanted.id : byGrade[0].id;
    state.activeSemester = candidate.activeSemester === 's2' ? 's2' : 's1';
    state.unweightedMode = candidate.unweightedMode === 'credit' ? 'credit' : 'simple';
    var schedule = scheduleById(state.scheduleId);
    ['s1', 's2'].forEach(function (semKey) {
      state.semesters[semKey] = {};
      var rawSem = candidate.semesters && candidate.semesters[semKey];
      schedule.slots.forEach(function (slotDef) {
        state.semesters[semKey][slotDef.id] = validInput(slotDef, rawSem && rawSem[slotDef.id]);
      });
    });
    return state;
  }

  function effectiveCredit(slotDef, level, input) {
    var cr = input && input.credit !== '' && input.credit !== undefined && input.credit !== null ? Number(input.credit) : NaN;
    if (isFinite(cr) && cr > 0 && cr <= 20) return cr;
    return level.credit || slotDef.credit;
  }

  function evaluateSlot(slotDef, input) {
    input = input || { level: slotDef.levels[0].id, score: '', credit: '', customGpa: '' };
    var level = levelOf(slotDef, input.level);
    var score = scoreInfo(slotDef, input.score);
    var credit = effectiveCredit(slotDef, level, input);
    var cgRaw = input.customGpa;
    var hasCustom = cgRaw !== '' && cgRaw !== undefined && cgRaw !== null && isFinite(Number(cgRaw)) && Number(cgRaw) >= 0 && Number(cgRaw) <= 5;
    if (slotDef.choices && Number(input.course) < 0) {
      return { slot: slotDef, input: input, level: level, score: null, selected: false, value: null, credit: credit, weightedValue: 0, unweighted: null };
    }
    if (!score && !hasCustom) {
      return { slot: slotDef, input: input, level: level, score: null, selected: false, value: null, credit: credit, weightedValue: 0, unweighted: null };
    }
    var hasCustomOffset = input.offset !== '' && input.offset !== undefined && input.offset !== null && isFinite(Number(input.offset));
    var effOffset = hasCustomOffset ? Number(input.offset) : (level.offset || 0);
    var value = hasCustom ? Number(cgRaw) : Math.max(0, score.base + effOffset);
    var effScore = score || { id: 'custom', badge: 'Custom', letter: 'Custom', base: value, unweighted: Math.min(4, value) };
    return {
      slot: slotDef,
      input: input,
      level: level,
      score: effScore,
      selected: true,
      isCustomGpa: hasCustom,
      value: value,
      credit: credit,
      weightedValue: value * credit,
      unweighted: effScore.unweighted
    };
  }

  function computeSemester(schedule, inputs, unweightedMode) {
    inputs = inputs || {};
    var normal = [], maxGroups = {}, matrixGroups = {};
    schedule.slots.forEach(function (slotDef) {
      var input = inputs[slotDef.id] || { level: slotDef.levels[0].id, score: '' };
      var result = evaluateSlot(slotDef, input);
      if (slotDef.group && slotDef.group.kind === 'max') {
        var key = slotDef.group.id;
        if (!maxGroups[key]) maxGroups[key] = [];
        maxGroups[key].push(result);
      } else if (slotDef.group && slotDef.group.kind === 'matrix') {
        var mkey = slotDef.group.id;
        if (!matrixGroups[mkey]) matrixGroups[mkey] = [];
        matrixGroups[mkey].push(result);
      } else {
        normal.push(result);
      }
    });

    Object.keys(maxGroups).forEach(function (key) {
      var candidates = maxGroups[key];
      var winner = null;
      candidates.forEach(function (r) {
        if (r.selected && (!winner || r.weightedValue > winner.weightedValue)) winner = r;
      });
      candidates.forEach(function (r) {
        r.groupWinner = r === winner;
        r.groupExcluded = r.selected && r !== winner;
        normal.push(r);
      });
    });

    Object.keys(matrixGroups).forEach(function (key) {
      var pair = matrixGroups[key].sort(function (a, b) {
        return (a.slot.group.index || 0) - (b.slot.group.index || 0);
      });
      var first = pair[0], second = pair[1];
      if (first && second && first.selected && second.selected) {
        var value = TOK_EE_MATRIX[first.score.matrix][second.score.matrix];
        first.matrixValue = value; second.matrixValue = value;
        first.value = value; second.value = value;
        first.weightedValue = value * first.credit;
        second.weightedValue = value * second.credit;
        /* Count TOK+EE matrix unweighted once (avoid double-counting pending/paired slots). */
        first.unweighted = Math.min(4, value);
        second.unweighted = null;
      } else {
        pair.forEach(function (r) { if (r.selected) r.matrixValue = r.value; });
      }
      pair.forEach(function (r) { normal.push(r); });
    });

    var weightedPoints = 0, credits = 0, selectedCourses = 0;
    var unweightedPoints = 0, unweightedCount = 0, unweightedCreditPoints = 0, unweightedCredits = 0;
    normal.forEach(function (r) {
      if (r.selected && !r.groupExcluded) {
        weightedPoints += r.weightedValue;
        credits += r.credit;
        selectedCourses++;
      }
      if (r.selected && !r.groupExcluded && r.unweighted !== null && r.unweighted !== undefined) {
        unweightedPoints += r.unweighted;
        unweightedCount++;
        unweightedCreditPoints += r.unweighted * r.credit;
        unweightedCredits += r.credit;
      }
    });

    return {
      rows: normal,
      weightedPoints: weightedPoints,
      credits: credits,
      selectedCourses: selectedCourses,
      gpa: credits > 0 ? weightedPoints / credits : null,
      unweightedPoints: unweightedPoints,
      unweightedCount: unweightedCount,
      unweightedCreditPoints: unweightedCreditPoints,
      unweightedCredits: unweightedCredits,
      unweightedSimple: unweightedCount > 0 ? unweightedPoints / unweightedCount : null,
      unweightedByCredit: unweightedCredits > 0 ? unweightedCreditPoints / unweightedCredits : null,
      unweighted: unweightedMode === 'credit'
        ? (unweightedCredits > 0 ? unweightedCreditPoints / unweightedCredits : null)
        : (unweightedCount > 0 ? unweightedPoints / unweightedCount : null)
    };
  }

  function avgOf(values) {
    var v = values.filter(function (x) { return x !== null && x !== undefined; });
    return v.length ? v.reduce(function (a, b) { return a + b; }, 0) / v.length : null;
  }

  /* "Unweighted · 3.500 (by course) · 3.600 by credit": the chosen mode first,
     the other in brackets so the two can be compared at a glance. */
  function unweightedLine(r) {
    var fmt = function (v) { return v === null || v === undefined ? '—' : v.toFixed(3); };
    var T = function (k) { return global.I18N.t(k); };
    var credit = r.unweightedMode === 'credit';
    var main = credit ? r.unweightedByCreditGPA : r.unweightedSimpleGPA;
    var other = credit ? r.unweightedSimpleGPA : r.unweightedByCreditGPA;
    var sep = global.I18N.colon ? global.I18N.colon(' · ') : ' · ';
    return T('gpa_unweighted') + sep + fmt(main) + ' (' + T(credit ? 'gpa_unweighted_simple' : 'gpa_unweighted_credit') + ' ' + fmt(other) + ')';
  }

  function computeState(state) {
    state = sanitizeState(state);
    var schedule = scheduleById(state.scheduleId);
    var s1 = computeSemester(schedule, state.semesters.s1, state.unweightedMode);
    var s2 = computeSemester(schedule, state.semesters.s2, state.unweightedMode);
    var totalCredits = s1.credits + s2.credits;
    var weightedGPA = totalCredits > 0 ? (s1.weightedPoints + s2.weightedPoints) / totalCredits : null;
    var totalUwCreds = (s1.unweightedCredits || 0) + (s2.unweightedCredits || 0);
    var unweightedByCreditGPA = totalUwCreds > 0 ? ((s1.unweightedCreditPoints || 0) + (s2.unweightedCreditPoints || 0)) / totalUwCreds : null;
    var totalUwCount = (s1.unweightedCount || 0) + (s2.unweightedCount || 0);
    var unweightedSimpleGPA = totalUwCount > 0 ? ((s1.unweightedPoints || 0) + (s2.unweightedPoints || 0)) / totalUwCount : null;
    var activeSemCount = (s1.gpa !== null ? 1 : 0) + (s2.gpa !== null ? 1 : 0);
    return {
      schedule: schedule,
      state: state,
      semesters: { s1: s1, s2: s2 },
      weightedGPA: weightedGPA,
      unweightedGPA: state.unweightedMode === 'credit' ? unweightedByCreditGPA : unweightedSimpleGPA,
      unweightedSimpleGPA: unweightedSimpleGPA,
      unweightedByCreditGPA: unweightedByCreditGPA,
      unweightedMode: state.unweightedMode,
      semesterCount: activeSemCount,
      maxGPA: maximumGpa(schedule)
    };
  }

  var maxCache = {};
  function slotMaximum(slotDef) {
    var top = scoreInfo(slotDef, topScoreValue(slotDef));
    var best = { weightedValue: -Infinity, credit: slotDef.credit, value: 0 };
    slotDef.levels.forEach(function (level) {
      var value = Math.max(0, top.base + (level.offset || 0));
      var credit = level.credit || slotDef.credit;
      var weightedValue = value * credit;
      if (weightedValue > best.weightedValue) best = { weightedValue: weightedValue, credit: credit, value: value };
    });
    return best;
  }

  function maximumGpa(schedule) {
    if (maxCache[schedule.id]) return maxCache[schedule.id];
    var normalPoints = 0, normalCredits = 0;
    var maxGroups = {}, matrixSeen = {};
    schedule.slots.forEach(function (slotDef) {
      if (slotDef.optional) return;
      var one = slotMaximum(slotDef);
      if (slotDef.group && slotDef.group.kind === 'max') {
        var key = slotDef.group.id;
        if (!maxGroups[key] || one.weightedValue > maxGroups[key].weightedValue) maxGroups[key] = one;
      } else if (slotDef.group && slotDef.group.kind === 'matrix') {
        var mkey = slotDef.group.id;
        if (!matrixSeen[mkey]) {
          matrixSeen[mkey] = { weightedValue: 4.5 * slotDef.credit, credit: slotDef.credit, value: 4.5 };
        } else {
          matrixSeen[mkey].credit += slotDef.credit;
          matrixSeen[mkey].weightedValue += 4.5 * slotDef.credit;
        }
      } else {
        normalPoints += one.weightedValue;
        normalCredits += one.credit;
      }
    });
    Object.keys(maxGroups).forEach(function (key) {
      normalPoints += maxGroups[key].weightedValue;
      normalCredits += maxGroups[key].credit;
    });
    Object.keys(matrixSeen).forEach(function (key) {
      normalPoints += matrixSeen[key].weightedValue;
      normalCredits += matrixSeen[key].credit;
    });
    var best = normalCredits > 0
      ? { gpa: normalPoints / normalCredits, credits: normalCredits, points: normalPoints }
      : { gpa: null, credits: 0, points: 0 };
    maxCache[schedule.id] = best;
    return best;
  }

  function uniqueLevels(schedule) {
    var out = [], seen = {};
    schedule.slots.forEach(function (slotDef) {
      slotDef.levels.forEach(function (level) {
        var key = level.id + ':' + level.offset;
        if (!seen[key]) {
          seen[key] = true;
          out.push(level);
        }
      });
    });
    return out.sort(function (a, b) { return (a.offset - b.offset) || String(a.id).localeCompare(String(b.id)); });
  }

  /* ------------------------------------------------------------------ */
  /* Interface                                                           */
  /* ------------------------------------------------------------------ */

  function renderTool(ctx, h) {
    var T = h.T;
    var frag = document.createDocumentFragment();
    var state = sanitizeState(global.Store.settings().gpaModel);
    var result = computeState(state);
    var schedule = result.schedule;

    function save(nextState, refresh) {
      state = sanitizeState(nextState);
      global.Store.setSettings({ gpaModel: state });
      if (refresh) global.App.refresh();
    }
    /* Scores live under each schedule's own slot ids, so a grade or schedule
       with other courses drops them. Count what would go and ask first. */
    function lostCount(nextState) {
      var after = sanitizeState(nextState), n = 0;
      ['s1', 's2'].forEach(function (semKey) {
        var was = state.semesters[semKey] || {}, now = after.semesters[semKey] || {};
        Object.keys(was).forEach(function (id) {
          if (was[id] && was[id].score !== '' && (!now[id] || now[id].score !== was[id].score)) n++;
        });
      });
      return n;
    }
    function switchTo(nextState, label, sel, oldValue) {
      var n = lostCount(nextState);
      if (!n) { save(nextState, true); return; }
      global.UI.confirm({ message: T('gpa_grade_switch_confirm', { grade: label, n: n }), danger: true }).then(function (ok) {
        if (ok) save(nextState, true);
        else sel.value = oldValue;
      });
    }

    var c = h.card(T('gpacalc'), 'chart');
    var head = c.querySelector('.card__head');

    var controls = h.el('div', 'gpa-controls');
    var gradeLabel = h.el('label', 'gpa-control');
    gradeLabel.appendChild(h.el('span', 'gpa-control__label', T('gpa_grade')));
    var gradeSel = document.createElement('select');
    gradeSel.className = 'input';
    GRADES.forEach(function (grade) {
      var o = new Option(T('gpa_grade_n').replace('{n}', grade), String(grade));
      if (grade === state.grade) o.selected = true;
      gradeSel.appendChild(o);
    });
    gradeSel.addEventListener('change', function () {
      var next = Object.assign({}, state, { grade: Number(gradeSel.value) });
      var first = schedulesForGrade(next.grade)[0];
      next.scheduleId = first.id;
      switchTo(next, T('gpa_grade_n').replace('{n}', next.grade), gradeSel, String(state.grade));
    });
    gradeLabel.appendChild(gradeSel);
    controls.appendChild(gradeLabel);

    var scheduleLabel = h.el('label', 'gpa-control gpa-control--wide');
    scheduleLabel.appendChild(h.el('span', 'gpa-control__label', T('gpa_schedule')));
    var scheduleSel = document.createElement('select');
    scheduleSel.className = 'input';
    schedulesForGrade(state.grade).forEach(function (s) {
      var o = new Option(text(s.label), s.id);
      if (s.id === state.scheduleId) o.selected = true;
      scheduleSel.appendChild(o);
    });
    scheduleSel.addEventListener('change', function () {
      var picked = scheduleById(scheduleSel.value);
      switchTo(Object.assign({}, state, { scheduleId: scheduleSel.value }), picked ? text(picked.label) : scheduleSel.value, scheduleSel, state.scheduleId);
    });
    scheduleLabel.appendChild(scheduleSel);
    controls.appendChild(scheduleLabel);

    var sem = h.el('div', 'segmented gpa-semesters');
    [['s1', T('gpa_semester_1')], ['s2', T('gpa_semester_2')]].forEach(function (item) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = item[1];
      b.className = state.activeSemester === item[0] ? 'is-active' : '';
      b.addEventListener('click', function () {
        save(Object.assign({}, state, { activeSemester: item[0] }), true);
      });
      sem.appendChild(b);
    });
    controls.appendChild(sem);

    var uwLabel = h.el('label', 'gpa-control');
    uwLabel.appendChild(h.el('span', 'gpa-control__label', T('gpa_unweighted_mode')));
    var uwSel = document.createElement('select');
    uwSel.className = 'input';
    [['simple', T('gpa_unweighted_simple')], ['credit', T('gpa_unweighted_credit')]].forEach(function (item) {
      var o = new Option(item[1], item[0]);
      if (state.unweightedMode === item[0]) o.selected = true;
      uwSel.appendChild(o);
    });
    uwSel.addEventListener('change', function () {
      save(Object.assign({}, state, { unweightedMode: uwSel.value }), true);
    });
    uwLabel.appendChild(uwSel);
    controls.appendChild(uwLabel);
    c.appendChild(controls);

    var b = h.el('div', 'card__body shsid-gpa');
    if (global.Views && global.Views.gpaDisclaimer) b.appendChild(global.Views.gpaDisclaimer());
    var hero = h.el('div', 'gpahero gpahero--shsid');
    var heroMain = h.el('div', 'gpahero__main');
    var big = h.el('div', 'gpahero__big', result.weightedGPA === null ? '—' : result.weightedGPA.toFixed(3));
    heroMain.appendChild(big);
    heroMain.appendChild(h.el('div', 'gpahero__cap', T('gpa_shsid_weighted')));
    var heroMeta = h.el('div', 'gpahero__meta');
    heroMeta.appendChild(h.el('span', '', unweightedLine(result)));
    heroMeta.appendChild(h.el('span', '', T('gpa_semesters_count', { n: result.semesterCount })));
    heroMeta.appendChild(h.el('span', '', T('gpa_schedule_max').replace('{v}', result.maxGPA.gpa === null ? '—' : result.maxGPA.gpa.toFixed(3))));
    heroMain.appendChild(heroMeta);
    hero.appendChild(heroMain);
    var meter = h.el('div', 'gpa-meter');
    var fill = h.el('span', '');
    meter.appendChild(fill);
    if (result.maxGPA.gpa !== null && result.weightedGPA !== null) {
      fill.style.width = Math.max(0, Math.min(100, (result.weightedGPA / result.maxGPA.gpa) * 100)) + '%';
    } else {
      meter.hidden = true;
    }
    hero.appendChild(meter);
    b.appendChild(hero);

    var table = h.el('div', 'shsid-table');
    var header = h.el('div', 'shsid-row shsid-row--head');
    [T('gpa_course_slot'), T('gpa_class_level'), T('gpa_score'), T('gpa_credits'), T('gpa_points')].forEach(function (label) {
      header.appendChild(h.el('div', 'shsid-cell', label));
    });
    table.appendChild(header);

    var semResult = result.semesters[state.activeSemester];
    var rowsById = {};
    semResult.rows.forEach(function (r) { rowsById[r.slot.id] = r; });

    schedule.slots.forEach(function (slotDef) {
      function currentInput() {
        if (!state.semesters[state.activeSemester] || typeof state.semesters[state.activeSemester] !== 'object') {
          state.semesters[state.activeSemester] = {};
        }
        if (!state.semesters[state.activeSemester][slotDef.id]) {
          state.semesters[state.activeSemester][slotDef.id] = { course: -1, level: slotDef.levels[0].id, score: '', credit: '', customGpa: '' };
        }
        return state.semesters[state.activeSemester][slotDef.id];
      }
      var input = currentInput();
      var rowResult = rowsById[slotDef.id];
      var row = h.el('div', 'shsid-row');
      if (rowResult && rowResult.groupExcluded) row.classList.add('is-muted');

      var courseCell = h.el('div', 'shsid-cell shsid-cell--course');
      if (slotDef.choices) {
        var courseSel = document.createElement('select');
        courseSel.className = 'input';
        var blank = new Option(T('gpa_choose_course'), '-1');
        courseSel.appendChild(blank);
        slotDef.choices.forEach(function (choice, idx) {
          var o = new Option(text(choice), String(idx));
          if (input.course === idx) o.selected = true;
          courseSel.appendChild(o);
        });
        courseSel.addEventListener('change', function () {
          currentInput().course = Number(courseSel.value);
          save(state, false);
          repaint();
        });
        courseCell.appendChild(courseSel);
      } else {
        courseCell.appendChild(h.el('span', 'shsid-course-name', text(slotDef.label)));
      }
      if (slotDef.group && slotDef.group.kind === 'max') courseCell.appendChild(h.el('span', 'chip chip--outline', T('gpa_counts_best')));
      if (slotDef.group && slotDef.group.kind === 'matrix') courseCell.appendChild(h.el('span', 'chip chip--outline', T('gpa_combined_group')));
      row.appendChild(courseCell);

      var levelSel = document.createElement('select');
      levelSel.className = 'input';
      slotDef.levels.forEach(function (level) {
        var o = new Option(text(level.label), level.id);
        if (input.level === level.id) o.selected = true;
        levelSel.appendChild(o);
      });
      levelSel.addEventListener('change', function () {
        currentInput().level = levelSel.value;
        save(state, false);
        repaint();
      });
      var levelCell = h.el('div', 'shsid-cell');
      levelCell.appendChild(levelSel);
      row.appendChild(levelCell);

      var scoreCell = h.el('div', 'shsid-cell');
      var scoreInput;
      if (slotDef.kind === 'ibOther') {
        scoreInput = document.createElement('select');
        scoreInput.className = 'input';
        scoreInput.appendChild(new Option('—', ''));
        ['A', 'B', 'C', 'D', 'F'].forEach(function (letter) {
          var o = new Option(letter, letter);
          if (String(input.score).toUpperCase() === letter) o.selected = true;
          scoreInput.appendChild(o);
        });
      } else {
        scoreInput = document.createElement('input');
        scoreInput.type = 'text';
        scoreInput.inputMode = 'decimal';
        scoreInput.className = 'input input--num';
        scoreInput.placeholder = slotDef.kind === 'ib' ? '1–7' : '0–100 / A+';
        scoreInput.value = input.score;
      }
      function updateScoreInput(commit) {
        var rawVal = String(scoreInput.value || '').trim();
        var bad = rawVal !== '' && scoreInfo(slotDef, rawVal) === null;
        scoreInput.classList.toggle('is-invalid', bad);
        scoreInput.setAttribute('aria-invalid', bad ? 'true' : 'false');
        currentInput().score = bad && !commit ? '' : rawVal;
        save(state, false);
        repaint();
      }
      scoreInput.addEventListener('input', function () { updateScoreInput(false); });
      scoreInput.addEventListener('change', function () { updateScoreInput(true); });
      scoreCell.appendChild(scoreInput);
      row.appendChild(scoreCell);

      var creditCell = h.el('div', 'shsid-cell shsid-cell--num');
      var creditIn = document.createElement('input');
      creditIn.type = 'number';
      creditIn.className = 'input input--num shsid-credit-in';
      creditIn.step = '0.5';
      creditIn.min = '0.5';
      creditIn.max = '20';
      creditIn.setAttribute('aria-label', text(slotDef.label) + ' ' + T('gpa_credits'));
      creditIn.placeholder = String(levelOf(slotDef, input.level).credit || slotDef.credit);
      creditIn.value = input.credit !== '' && input.credit !== undefined ? String(input.credit) : '';
      function updateCredit() {
        var rawC = creditIn.value.trim();
        var nC = Number(rawC);
        var badC = rawC !== '' && (!isFinite(nC) || nC <= 0 || nC > 20);
        creditIn.classList.toggle('is-invalid', badC);
        currentInput().credit = (!badC && rawC !== '') ? nC : '';
        save(state, false);
        repaint();
      }
      creditIn.addEventListener('input', updateCredit);
      creditIn.addEventListener('change', updateCredit);
      creditCell.appendChild(creditIn);
      row.appendChild(creditCell);

      var pts = h.el('div', 'shsid-cell shsid-cell--points');
      if (rowResult && rowResult.selected && !rowResult.groupExcluded) {
        pts.appendChild(h.el('span', 'shsid-letter', rowResult.score.badge));
        pts.appendChild(h.el('b', '', rowResult.value.toFixed(2)));
      } else if (rowResult && rowResult.selected && rowResult.groupExcluded) {
        pts.appendChild(h.el('span', 'shsid-letter shsid-letter--muted', rowResult.score.badge));
        pts.appendChild(h.el('b', 'shsid-muted-text', rowResult.value.toFixed(2)));
      } else {
        pts.appendChild(h.el('span', 'shsid-muted-text', '—'));
      }
      row.appendChild(pts);
      table.appendChild(row);
    });
    b.appendChild(table);

    var semSummary = h.el('div', 'gpa-sem-summary');
    semSummary.appendChild(h.el('span', '', T('gpa_current_semester').replace('{v}', semResult.gpa === null ? '—' : semResult.gpa.toFixed(3))));
    semSummary.appendChild(h.el('span', '', T('gpa_current_unweighted').replace('{v}', semResult.unweighted === null ? '—' : semResult.unweighted.toFixed(3))));
    semSummary.appendChild(h.el('span', '', T('gpa_credits_total') + ' ' + semResult.credits));
    b.appendChild(semSummary);

    var clear = h.el('button', 'btn btn--sm');
    clear.type = 'button';
    clear.textContent = T('gpa_clear_semester');
    clear.addEventListener('click', function () {
      state.semesters[state.activeSemester] = {};
      save(state, true);
    });
    b.appendChild(clear);

    c.appendChild(b);
    frag.appendChild(c);

    var scale = h.card(T('gpa_scale_title'), 'grid');
    var sb = h.el('div', 'card__body shsid-scale');
    var scoreGrid = h.el('div', 'shsid-scale__grid');
    PERCENT_BANDS.slice().reverse().forEach(function (band) {
      var item = h.el('div', 'shsid-scale__item');
      item.appendChild(h.el('b', '', band.badge));
      item.appendChild(h.el('span', '', band.min <= 0 ? '<60' : (band.min >= 93 ? '93+' : Math.round(band.min) + '–' + Math.floor(band.max))));
      item.appendChild(h.el('span', 'shsid-muted-text', band.base.toFixed(1)));
      scoreGrid.appendChild(item);
    });
    sb.appendChild(scoreGrid);
    sb.appendChild(h.el('div', 'section-title', T('gpa_level_offsets')));
    var levelWrap = h.el('div', 'gpa-levels');
    uniqueLevels(schedule).forEach(function (level) {
      var chip = h.el('span', 'chip');
      chip.appendChild(h.el('b', '', text(level.label)));
      chip.appendChild(h.el('span', '', ' ' + T('gpa_a_band_points').replace('{v}', Math.max(0, 4.5 + level.offset).toFixed(1))));
      levelWrap.appendChild(chip);
    });
    sb.appendChild(levelWrap);
    var note = h.el('p', 'note', T('gpa_catalog_note'));
    sb.appendChild(note);
    scale.appendChild(sb);
    frag.appendChild(scale);

    function repaint() {
      var live = computeState(state);
      big.textContent = live.weightedGPA === null ? '—' : live.weightedGPA.toFixed(3);
      if (live.maxGPA.gpa !== null && live.weightedGPA !== null) {
        meter.hidden = false;
        fill.style.width = Math.max(0, Math.min(100, (live.weightedGPA / live.maxGPA.gpa) * 100)) + '%';
      } else {
        meter.hidden = true;
      }
      heroMeta.textContent = '';
      heroMeta.appendChild(h.el('span', '', unweightedLine(live)));
      heroMeta.appendChild(h.el('span', '', T('gpa_semesters_count', { n: live.semesterCount })));
      heroMeta.appendChild(h.el('span', '', T('gpa_schedule_max').replace('{v}', live.maxGPA.gpa === null ? '—' : live.maxGPA.gpa.toFixed(3))));
      var current = live.semesters[state.activeSemester];
      semSummary.textContent = '';
      semSummary.appendChild(h.el('span', '', T('gpa_current_semester').replace('{v}', current.gpa === null ? '—' : current.gpa.toFixed(3))));
      semSummary.appendChild(h.el('span', '', T('gpa_current_unweighted').replace('{v}', current.unweighted === null ? '—' : current.unweighted.toFixed(3))));
      semSummary.appendChild(h.el('span', '', T('gpa_credits_total') + ' ' + current.credits));
      schedule.slots.forEach(function (slotDef, idx) {
        var r = current.rows.filter(function (row) { return row.slot.id === slotDef.id; })[0];
        var pointsCell = table.children[idx + 1].lastChild;
        pointsCell.textContent = '';
        if (r && r.selected && !r.groupExcluded) {
          pointsCell.appendChild(h.el('span', 'shsid-letter', r.score.badge));
          pointsCell.appendChild(h.el('b', '', r.value.toFixed(2)));
        } else if (r && r.selected && r.groupExcluded) {
          pointsCell.appendChild(h.el('span', 'shsid-letter shsid-letter--muted', r.score.badge));
          pointsCell.appendChild(h.el('b', 'shsid-muted-text', r.value.toFixed(2)));
        } else {
          pointsCell.appendChild(h.el('span', 'shsid-muted-text', '—'));
        }
        var creditCell = table.children[idx + 1].children[3];
        var inp = state.semesters[state.activeSemester][slotDef.id];
        var selectedLevel = levelOf(slotDef, inp.level);
        var crIn = creditCell.querySelector('input');
        if (crIn) crIn.placeholder = String(selectedLevel.credit || slotDef.credit);
        else creditCell.textContent = String((r && r.selected && !r.groupExcluded) ? r.credit : (selectedLevel.credit || slotDef.credit));
        table.children[idx + 1].classList.toggle('is-muted', !!(r && r.groupExcluded));
      });
    }

    return frag;
  }

  G.VERSION = VERSION;
  G.GRADES = GRADES;
  G.SCHEDULES = SCHEDULES;
  G.PERCENT_BANDS = PERCENT_BANDS;
  G.IB_BANDS = IB_BANDS;
  G.IB_OTHER_BANDS = IB_OTHER_BANDS;
  G.TOK_EE_MATRIX = TOK_EE_MATRIX;
  G.schedulesForGrade = schedulesForGrade;
  G.scheduleById = scheduleById;
  G.levelOf = levelOf;
  G.scoreInfo = scoreInfo;
  G.sanitizeState = sanitizeState;
  G.computeSemester = computeSemester;
  G.computeState = computeState;
  G.maximumGpa = maximumGpa;
  G.renderTool = renderTool;

  global.SHSIDGPA = G;

export const SHSIDGPA = G;
