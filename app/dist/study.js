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
__def("engines/calc.js", function(__req, __exp) {
const { U } = __req("engines/util.js");
const global = globalThis;
const CALC = {};
function pad2(n) { return (n < 10 ? '0' : '') + n; }
CALC.schoolYearOf = function (todayKey) {
var k = String(todayKey || '');
var d = /^\d{4}-\d{2}-\d{2}$/.test(k) ? new Date(+k.slice(0, 4), +k.slice(5, 7) - 1, +k.slice(8, 10)) : new Date();
if (isNaN(d.getTime())) d = new Date();
return d.getMonth() >= 7 ? d.getFullYear() : d.getFullYear() - 1;
};
CALC.cutoffDefault = function (todayKey) {
var y = CALC.schoolYearOf(todayKey);
return y <= 2026 ? '2026-10-08' : y + '-09-01';
};
CALC.rotationBaseDefault = function (todayKey) {
var y = CALC.schoolYearOf(todayKey);
var d = new Date(y, 8, 1);
d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
};
CALC.CUTOFF_DEFAULT = CALC.cutoffDefault();
CALC.BANDS = [
{ letter: 'A+', lo: 95.5, hi: null, points: 4.3, mid: 97 },
{ letter: 'A', lo: 92.5, hi: 95.5, points: 4.0, mid: 94 },
{ letter: 'A-', lo: 87.5, hi: 92.5, points: 3.7, mid: 90 },
{ letter: 'B+', lo: 82.5, hi: 87.5, points: 3.3, mid: 85 },
{ letter: 'B', lo: 77.5, hi: 82.5, points: 3.0, mid: 80 },
{ letter: 'B-', lo: 72.5, hi: 77.5, points: 2.7, mid: 75 },
{ letter: 'C', lo: 67.5, hi: 72.5, points: 2.0, mid: 70 },
{ letter: 'D', lo: 59.5, hi: 67.5, points: 1.0, mid: 63.5 },
{ letter: 'F', lo: null, hi: 59.5, points: 0.0, mid: 50 }
];
CALC.LETTERS = CALC.BANDS.map(function (b) { return b.letter; });
CALC.POINTS = {};
CALC.MID = {};
CALC.BANDS.forEach(function (b) { CALC.POINTS[b.letter] = b.points; CALC.MID[b.letter] = b.mid; });
CALC.CATEGORIES = ['homework', 'test', 'project', 'exam', 'essay'];
CALC.weightsForSubject = function (subjectId, settings) {
var base = { homework: 20, test: 25, project: 20, exam: 35, essay: 0 };
var globalW = settings && settings.weights && typeof settings.weights === 'object' ? settings.weights : null;
var perSubj = subjectId && settings && settings.subjectWeights && typeof settings.subjectWeights[subjectId] === 'object'
? settings.subjectWeights[subjectId]
: null;
var out = {};
CALC.CATEGORIES.forEach(function (cat) {
var raw = (perSubj && perSubj[cat] !== undefined) ? perSubj[cat]
: ((globalW && globalW[cat] !== undefined) ? globalW[cat] : base[cat]);
var n = Number(raw);
out[cat] = (isFinite(n) && n >= 0) ? n : base[cat];
});
return out;
};
CALC.categoryOf = function (item) {
var c = String((item && item.category) || '').toLowerCase().trim();
return CALC.CATEGORIES.indexOf(c) >= 0 ? c : 'homework';
};
CALC.examTermOf = function (item) {
if (!item) return '';
var t = String(item.term || '').toLowerCase();
if (t === 'mid' || t === 'midterm') return 'mid';
if (t === 'final') return 'final';
var s = String(item.title || '').toLowerCase();
if (/\bfinal\b|\u671f\u672b|\u5e74\u7ec8/.test(s)) return 'final';
if (/\bmid\b|midterm|\u671f\u4e2d|\u6bb5\u8003/.test(s)) return 'mid';
return '';
};
CALC.EXAM_TERMS = ['mid', 'final'];
CALC.isLetter = function (v) {
return typeof v === 'string' && Object.prototype.hasOwnProperty.call(CALC.POINTS, v);
};
CALC.letterOf = function (percent) {
if (percent === null || percent === undefined || isNaN(percent)) return null;
if (typeof percent === 'string' && percent.trim() === '') return null;
var p = Math.round(Number(percent) * 1e10) / 1e10;
for (var i = 0; i < CALC.BANDS.length; i++) {
var b = CALC.BANDS[i];
if (b.lo === null) return b.letter;
if (p >= b.lo && (b.hi === null || p < b.hi)) return b.letter;
}
return 'F';
};
CALC.letterFromPoints = function (points) {
if (points === null || points === undefined || isNaN(points)) return null;
var best = CALC.BANDS[0];
var bestD = Infinity;
for (var i = 0; i < CALC.BANDS.length; i++) {
var b = CALC.BANDS[i];
var d = Math.abs(b.points - points);
if (d < bestD - 1e-9) { bestD = d; best = b; }
}
return best.letter;
};
CALC.percentFromLetter = function (letter) {
return CALC.MID[letter] === undefined ? null : CALC.MID[letter];
};
CALC.resolveLetterValue = function (opts) {
var mode = opts;
var custom = null;
if (opts && typeof opts === 'object') {
mode = opts.mode;
custom = opts.custom;
}
if (mode === 'mid' || mode === undefined || mode === null || mode === 'ask' || mode === '') mode = 'mid';
if (mode === 'lo' || mode === 'hi') return { mode: mode };
var c = Number(custom);
if (mode === 'custom' && !isNaN(c)) return { mode: 'custom', value: Math.max(0, Math.min(100, c)) };
return { mode: 'mid' };
};
CALC.letterValue = function (letter, opts) {
var r = CALC.resolveLetterValue(opts);
var band = null;
for (var i = 0; i < CALC.BANDS.length; i++) if (CALC.BANDS[i].letter === letter) { band = CALC.BANDS[i]; break; }
if (!band) return null;
if (r.mode === 'lo') return band.lo === null ? 0 : band.lo;
if (r.mode === 'hi') return band.hi === null ? 100 : band.hi - 0.01;
if (r.mode === 'custom') return r.value;
return band.mid;
};
function isBlank(v) {
return v === null || v === undefined || (typeof v === 'string' && v.trim() === '');
}
CALC.percentOf = function (score) {
if (!score) return null;
if (CALC.isLetter(score.letter)) return CALC.MID[score.letter];
if (isBlank(score.value)) return null;
var v = Number(score.value);
var m = Number(score.max);
if (isNaN(v) || isNaN(m) || m <= 0) return null;
return (v / m) * 100;
};
CALC.itemPercent = function (item, letterPolicy) {
if (!item || !item.score) return null;
var sc = item.score;
var vv = isBlank(sc.value) ? NaN : Number(sc.value), mm = Number(sc.max);
if (!isNaN(vv) && !isNaN(mm) && mm > 0) return (vv / mm) * 100;
var letter = CALC.letterOfScore(sc, CALC.categoryOf(item));
if (!letter) return null;
if (letterPolicy === undefined) letterPolicy = global.Store && global.Store.settings ? global.Store.settings().letterValue : 'mid';
var v = CALC.letterValue(letter, letterPolicy);
return v === undefined ? null : v;
};
CALC.letterOfScore = function (score, category) {
if (!score) return null;
if (CALC.isLetter(score.letter)) return score.letter;
var p = CALC.percentOf(score);
return p === null ? null : CALC.letterOf(p);
};
CALC.isScored = function (item) {
if (!item || !item.score) return false;
if (CALC.isLetter(item.score.letter)) return true;
if (isBlank(item.score.value)) return false;
var v = Number(item.score.value);
var m = Number(item.score.max);
return !isNaN(v) && !isNaN(m) && m > 0;
};
function emptyGroup(label) {
return {
label: label,
count: 0,
percents: [],
points: [],
letters: [],
earned: 0,
possible: 0,
numberAverage: null,
letterAverage: null,
pointsAverage: null,
gpa: null,
letterOnly: 0
};
}
function finalize(g, method) {
if (!g.count) return g;
if (g.percents.length) {
var sum = 0;
for (var i = 0; i < g.percents.length; i++) sum += g.percents[i];
g.numberAverage = sum / g.percents.length;
}
if (method === 'weighted' && g.possible > 0) {
g.weightedAverage = (g.earned / g.possible) * 100;
}
var basis = g.numberAverage;
if (basis !== null) g.letterAverage = CALC.letterOf(basis);
if (g.points.length) {
var ps = 0;
for (var j = 0; j < g.points.length; j++) ps += g.points[j];
g.pointsAverage = ps / g.points.length;
g.gpa = g.pointsAverage;
}
return g;
}
CALC.compute = function (items, opts) {
opts = opts || {};
var method = opts.method || 'mean';
var cutoff = opts.cutoff === undefined ? CALC.CUTOFF_DEFAULT : opts.cutoff;
var kept = [], skipped = 0;
for (var i = 0; i < (items || []).length; i++) {
var it = items[i];
if (!it) continue;
if (it.status && it.status !== 'done') continue;
var when = it.completedAt || it.dueDate || it.assignedDate || '';
var day = when ? String(when).slice(0, 10) : '';
if (cutoff && day && day < cutoff) { skipped++; continue; }
if (opts.from && day && day < opts.from) { skipped++; continue; }
if (opts.to && day && day > opts.to) { skipped++; continue; }
if (!CALC.isScored(it)) { skipped++; continue; }
kept.push(it);
}
var total = emptyGroup('total');
var totalNumeric = emptyGroup('totalNumeric');
var byCategory = {
homework: emptyGroup('homework'), test: emptyGroup('test'),
project: emptyGroup('project'), exam: emptyGroup('exam'),
essay: emptyGroup('essay')
};
var bySubject = {};
var byMonth = {};
var distribution = {};
var examTerms = { mid: [], final: [] };
var letterPolicy = opts.letterValue !== undefined
? opts.letterValue
: (global.Store && global.Store.settings ? global.Store.settings().letterValue : 'mid');
kept.forEach(function (it) {
var cat = CALC.categoryOf(it);
var letter = CALC.letterOfScore(it.score, cat);
var numericPercent = null;
var vv = isBlank(it.score.value) ? NaN : Number(it.score.value), mm = Number(it.score.max);
if (!isNaN(vv) && !isNaN(mm) && mm > 0) numericPercent = (vv / mm) * 100;
var letterOnly = false;
var percent = numericPercent;
if (percent === null && letter) {
letterOnly = true;
percent = CALC.letterValue(letter, letterPolicy);
}
function addTo(g) {
g.count++;
if (percent !== null) g.percents.push(percent);
if (letter) {
g.letters.push(letter);
g.points.push(CALC.POINTS[letter]);
distribution[letter] = (distribution[letter] || 0) + 1;
}
if (letterOnly) g.letterOnly = (g.letterOnly || 0) + 1;
if (numericPercent !== null) { g.earned += vv; g.possible += mm; }
}
addTo(total);
addTo(byCategory[cat]);
if (numericPercent !== null) addTo(totalNumeric);
var sid = it.subjectId || '__none__';
if (!bySubject[sid]) bySubject[sid] = emptyGroup(sid);
addTo(bySubject[sid]);
if (cat === 'exam' && letter) {
var bucket = CALC.examTermOf(it);
if (bucket) examTerms[bucket].push({ letter: letter, percent: percent });
}
var mk = (it.completedAt || it.dueDate || '').slice(0, 7);
if (mk) {
if (!byMonth[mk]) byMonth[mk] = emptyGroup(mk);
addTo(byMonth[mk]);
}
});
function bucketAverage(list) {
if (!list.length) return null;
var s = 0, n = 0;
for (var i = 0; i < list.length; i++) {
var p = list[i].percent;
if (p === null || p === undefined) p = CALC.letterValue(list[i].letter, letterPolicy);
s += p; n++;
}
return n ? s / n : null;
}
function midpointAverage(list) {
if (!list.length) return null;
var s = 0;
for (var i = 0; i < list.length; i++) s += CALC.MID[list[i].letter || list[i]];
return s / list.length;
}
var midAverage = bucketAverage(examTerms.mid);
var finalAverage = bucketAverage(examTerms.final);
var examGroup = byCategory.exam;
var examLetterAverage = null, examPercentAverage = null, examPointsAverage = null;
if (examGroup.count) {
if (examGroup.percents.length) {
var pSum = 0;
for (var e = 0; e < examGroup.percents.length; e++) pSum += examGroup.percents[e];
examPercentAverage = pSum / examGroup.percents.length;
}
if (examGroup.points.length) {
var ptSum = 0;
for (var q = 0; q < examGroup.points.length; q++) ptSum += examGroup.points[q];
examPointsAverage = ptSum / examGroup.points.length;
}
if (examPointsAverage !== null) {
examLetterAverage = (opts.examMethod || 'points') === 'points'
? CALC.letterFromPoints(examPointsAverage)
: CALC.letterOf(examPercentAverage);
} else if (examPercentAverage !== null) {
examLetterAverage = CALC.letterOf(examPercentAverage);
}
}
finalize(total, method);
finalize(totalNumeric, method);
finalize(byCategory.homework, method);
finalize(byCategory.test, method);
finalize(byCategory.project, method);
finalize(byCategory.exam, method);
Object.keys(bySubject).forEach(function (k) { finalize(bySubject[k], method); });
Object.keys(byMonth).forEach(function (k) { finalize(byMonth[k], method); });
return {
total: total,
totalNumeric: totalNumeric,
byCategory: byCategory,
bySubject: bySubject,
byMonth: byMonth,
examLetterAverage: examLetterAverage,
examPercentAverage: examPercentAverage,
examPointsAverage: examPointsAverage,
midAverage: midAverage,
finalAverage: finalAverage,
distribution: distribution,
counted: kept.length,
skipped: skipped,
cutoff: cutoff,
method: method,
letterValue: letterPolicy
};
};
CALC.rawParts = function (res, overrides) {
var parts = {
test: res && res.byCategory.test ? res.byCategory.test.numberAverage : null,
homework: res && res.byCategory.homework ? res.byCategory.homework.numberAverage : null,
project: res && res.byCategory.project ? res.byCategory.project.numberAverage : null,
daily: CALC.DAILY_DEFAULT,
mid: res ? res.midAverage : null,
final: res ? res.finalAverage : null
};
Object.keys(overrides || {}).forEach(function (k) {
var v = overrides[k];
if (v === null || v === undefined || v === '') return;
var n = Number(v);
if (!isNaN(n)) parts[k] = Math.min(100, Math.max(0, n));
});
return parts;
};
CALC.latestProject = function (items, subjectId) {
var best = null;
(items || []).forEach(function (it) {
if (!it || it.category !== 'project') return;
if (!CALC.isScored(it)) return;
if (subjectId && it.subjectId !== subjectId) return;
var when = it.completedAt || it.dueDate || it.assignedDate || '';
var bestWhen = best ? (best.completedAt || best.dueDate || best.assignedDate || '') : '';
if (!best || String(when) > String(bestWhen)) best = it;
});
return best;
};
CALC.whatIf = function (currentPercents, target, n) {
n = n || 1;
if (!currentPercents || !currentPercents.length) return { need: target, achievable: target <= 100 };
var sum = 0;
for (var i = 0; i < currentPercents.length; i++) sum += currentPercents[i];
var need = (target * (currentPercents.length + n) - sum) / n;
return { need: need, achievable: need <= 100 };
};
CALC.weightedCourse = function (catAverages, weights) {
var keys = ['homework', 'test', 'project', 'exam'];
var num = 0, den = 0, missing = [];
keys.forEach(function (k) {
var w = Number(weights && weights[k]);
if (!w || !isFinite(w) || w < 0) return;
var avg = catAverages[k] && catAverages[k].numberAverage;
if (avg === null || avg === undefined) { missing.push(k); return; }
num += avg * w;
den += w;
});
if (!den) return { percent: null, letter: null, missing: missing, scaled: false };
return {
percent: num / den,
letter: CALC.letterOf(num / den),
missing: missing,
scaled: den !== 100
};
};
CALC.RAW_WEIGHTS_DEFAULT = { test: 15, homework: 10, daily: 5, mid: 30, final: 40 };
CALC.RAW_TERMS = ['test', 'homework', 'project', 'daily', 'mid', 'final'];
CALC.DAILY_DEFAULT = 100;
CALC.RAW_DATA_TERMS = ['test', 'homework', 'project', 'mid', 'final'];
CALC.normaliseRawWeights = function (w) {
var out = {};
CALC.RAW_TERMS.forEach(function (k) {
var raw = w ? w[k] : undefined;
var v = (raw === null || raw === undefined || raw === '') ? NaN : Number(raw);
out[k] = isNaN(v) ? (CALC.RAW_WEIGHTS_DEFAULT[k] || 0) : Math.min(100, Math.max(0, v));
});
return out;
};
CALC.rawGpaScore = function (parts, weights) {
var w = CALC.normaliseRawWeights(weights);
parts = parts || {};
var num = 0, den = 0, used = [], missing = [];
CALC.RAW_TERMS.forEach(function (k) {
var weight = Number(w[k]) || 0;
if (!weight) return;
var v = parts[k];
if (v === null || v === undefined || isNaN(Number(v))) { missing.push(k); return; }
num += Number(v) * weight;
den += weight;
used.push(k);
});
var total = 0;
CALC.RAW_TERMS.forEach(function (k) { total += Number(w[k]) || 0; });
var hasEvidence = CALC.RAW_DATA_TERMS.some(function (k) { return used.indexOf(k) >= 0; });
if (!den || !hasEvidence) {
return {
percent: null, letter: null, points: null,
used: used, missing: missing, total: total, counted: 0, hasEvidence: false
};
}
var pct = num / den;
var letter = CALC.letterOf(pct);
return {
percent: pct,
letter: letter,
points: CALC.POINTS[letter],
used: used,
missing: missing,
total: total,
counted: den,
hasEvidence: true
};
};
CALC.SHSID_LEVELS = [
{ id: 'regular', bonus: 0.0, label: { en: 'Regular', zh: '\u666e\u901a' } },
{ id: 'honors', bonus: 0.5, label: { en: 'Honors', zh: '\u8363\u8a89' } },
{ id: 'ap', bonus: 1.0, label: { en: 'AP / IB HL', zh: 'AP / IB HL' } }
];
CALC.levelOf = function (id) {
for (var i = 0; i < CALC.SHSID_LEVELS.length; i++) {
if (CALC.SHSID_LEVELS[i].id === id) return CALC.SHSID_LEVELS[i];
}
return CALC.SHSID_LEVELS[0];
};
CALC.resolveTermScore = function (course, weights) {
var w = CALC.normaliseRawWeights(weights);
var term = Number(course && course.term);
var mid = course && !isBlank(course.mid) ? Number(course.mid) : NaN;
var fin = course && !isBlank(course.final) ? Number(course.final) : NaN;
var hasMid = !isNaN(mid), hasFin = !isNaN(fin);
var score = null, source = 'none';
if (!isNaN(term) && !isBlank(course.term)) {
score = term; source = 'term';
} else if (hasMid && hasFin) {
var wm = Number(w.mid) || 0, wf = Number(w.final) || 0;
if (wm + wf <= 0) { wm = 30; wf = 40; }
score = (mid * wm + fin * wf) / (wm + wf);
source = 'mid+final';
} else if (hasMid) {
score = mid; source = 'mid';
} else if (hasFin) {
score = fin; source = 'final';
}
if (score === null) return { termScore: null, letter: null, points: null, weighted: null, source: 'none' };
score = Math.max(0, Math.min(100, score));
var letter = CALC.letterOf(score);
var base = CALC.POINTS[letter];
var level = CALC.levelOf(course && course.level);
return {
termScore: score,
letter: letter,
points: base,
weighted: base + level.bonus,
level: level.id,
source: source
};
};
CALC.shsidGpa = function (courses, weights) {
var rows = [], skipped = [];
var numW = 0, numU = 0, den = 0;
(courses || []).forEach(function (c) {
var r = CALC.resolveTermScore(c, weights);
if (r.termScore === null) { skipped.push(c); return; }
var cr = Number(c && c.credits);
if (isNaN(cr) || cr <= 0) cr = 1;
var row = {
name: (c && c.name) || '',
termScore: r.termScore,
letter: r.letter,
points: r.points,
weighted: r.weighted,
credits: cr,
level: r.level,
source: r.source
};
rows.push(row);
numW += row.weighted * cr;
numU += row.points * cr;
den += cr;
});
var letters = rows.map(function (r) { return r.letter; });
return {
gpa: den ? numW / den : null,
unweighted: den ? numU / den : null,
credits: den,
rows: rows,
letters: letters,
skipped: skipped
};
};
CALC.bandTable = function () {
return CALC.BANDS.map(function (b) {
return { letter: b.letter, lo: b.lo, hi: b.hi, points: b.points, label: CALC.bandLabel(b) };
});
};
CALC.bandLabel = function (b) {
if (b.lo === null) return '< ' + b.hi + '%';
if (b.hi === null) return '\u2265 ' + b.lo + '%';
return b.lo + '% \u2013 <' + b.hi + '%';
};
global.CALC = CALC;
Object.defineProperty(__exp, "CALC", { enumerable: true, get: () => CALC });
});
__def("engines/shsid-gpa.js", function(__req, __exp) {
const { CALC } = __req("engines/calc.js");
const { Store } = __req("engines/store.js");
const global = globalThis;
var G = {};
var VERSION = 1;
function text(v) {
var lang = global.I18N && global.I18N.getLang ? global.I18N.getLang() : 'en';
if (v && typeof v === 'object') return skinMeta(v[lang] || v.en || '', lang);
return String(v || '');
}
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
var lv = String(value).trim().toUpperCase();
if (global.CALC && global.CALC.isLetter && global.CALC.isLetter(lv)) {
var mid = global.CALC.MID[lv];
if (mid !== undefined) return percentScore(String(mid));
}
var n = Number(value);
if (isNaN(n) || n < 0 || n > 100) return null;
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
const SHSIDGPA = G;
Object.defineProperty(__exp, "SHSIDGPA", { enumerable: true, get: () => SHSIDGPA });
});
__def("engines/scicalc.js", function(__req, __exp) {
const global = globalThis;
var SC = {};
SC.angleMode = 'DEG';
function toRad(x) {
if (SC.angleMode === 'RAD') return x;
if (SC.angleMode === 'GRA') return x * Math.PI / 200;
return x * Math.PI / 180;
}
function fromRad(x) {
if (SC.angleMode === 'RAD') return x;
if (SC.angleMode === 'GRA') return x * 200 / Math.PI;
return x * 180 / Math.PI;
}
SC.toRad = toRad;
SC.fromRad = fromRad;
var EPS = 1e-12;
function isZero(x) { return Math.abs(x) < 1e-12; }
var G = [676.5203681218851, -1259.1392167224028, 771.32342877765313,
-176.61502916214059, 12.507343278686905, -0.13857109526572012,
9.9843695780195716e-6, 1.5056327351493116e-7];
function gamma(z) {
if (z < 0.5) return Math.PI / (Math.sin(Math.PI * z) * gamma(1 - z));
z -= 1;
var x = 0.99999999999980993;
for (var i = 0; i < G.length; i++) x += G[i] / (z + i + 1);
var t = z + G.length - 0.5;
return Math.sqrt(2 * Math.PI) * Math.pow(t, z + 0.5) * Math.exp(-t) * x;
}
function factorial(n) {
if (n < 0 && Math.abs(n - Math.round(n)) < 1e-9) throw new Error('Math ERROR');
if (Math.abs(n - Math.round(n)) < 1e-9) {
n = Math.round(n);
if (n > 170) return Infinity;
var r = 1;
for (var i = 2; i <= n; i++) r *= i;
return r;
}
return gamma(n + 1);
}
function nCr(n, r) {
if (r < 0 || n < 0) throw new Error('Math ERROR');
if (Math.abs(n - Math.round(n)) < 1e-9 && Math.abs(r - Math.round(r)) < 1e-9) {
n = Math.round(n); r = Math.round(r);
if (r > n) return 0;
r = Math.min(r, n - r);
var res = 1;
for (var i = 1; i <= r; i++) {
res = res * (n - r + i) / i;
if (!isFinite(res)) throw new Error('Math ERROR');
}
return Math.round(res);
}
return gamma(n + 1) / (gamma(r + 1) * gamma(n - r + 1));
}
function nPr(n, r) {
if (r < 0 || r > n) throw new Error('Math ERROR');
return nCr(n, r) * factorial(r);
}
function gcd(a, b) {
a = Math.abs(Math.round(a)); b = Math.abs(Math.round(b));
while (b) { var t = b; b = a % b; a = t; }
return a;
}
function lcm(a, b) {
if (!a || !b) return 0;
return Math.abs(Math.round(a) * Math.round(b)) / gcd(a, b);
}
SC.gcd = gcd; SC.lcm = lcm; SC.factorial = factorial; SC.nCr = nCr; SC.nPr = nPr; SC.gamma = gamma;
SC.toFraction = function (x, maxDen) {
maxDen = maxDen || 100000;
if (!isFinite(x)) return null;
var sign = x < 0 ? -1 : 1;
var ax = Math.abs(x);
var h1 = 1, h0 = 0, k1 = 0, k0 = 1, b = ax;
var bestN = null, bestD = 0;
for (var guard = 0; guard < 64; guard++) {
var a = Math.floor(b);
var h2 = a * h1 + h0;
var k2 = a * k1 + k0;
if (k2 > maxDen) break;
bestN = h2; bestD = k2;
if (k2 > 0 && Math.abs(ax - h2 / k2) <= 1e-13) break;
var rem = b - a;
if (rem <= 0) break;
h0 = h1; h1 = h2; k0 = k1; k1 = k2;
b = 1 / rem;
}
if (bestN === null || bestD <= 0) return null;
var err = Math.abs(ax - bestN / bestD);
if (err > 1e-12 * Math.max(1, ax)) return null;
return { n: sign * bestN, d: bestD };
};
SC.surdForm = function (x) {
if (!isFinite(x) || x === 0) return null;
var pi = SC.toFraction(x / Math.PI, 1000);
if (pi && Math.abs(pi.n / pi.d * Math.PI - x) < 1e-9 && pi.d <= 12 && Math.abs(pi.n) <= 12) {
return { kind: 'pi', n: pi.n, d: pi.d };
}
var f = SC.toFraction(x * x, 100000);
if (f && f.n > 0 && f.d === 1) {
var n = f.n;
var outside = 1, inside = n;
for (var i = 2; i * i <= inside; i++) {
while (inside % (i * i) === 0) { inside /= i * i; outside *= i; }
}
if (inside > 1 && outside <= 1000 && inside <= 10000) {
return { kind: 'sqrt', a: outside, b: inside, neg: x < 0 };
}
}
return null;
};
SC.surdString = function (s) {
if (!s) return null;
if (s.kind === 'pi') {
var coef = s.n === 1 ? '' : s.n === -1 ? '-' : s.n;
if (s.d === 1) return coef + '\u03C0';
return coef + '\u03C0/' + s.d;
}
if (s.kind === 'sqrt') {
var a = s.a === 1 ? '' : s.a;
return (s.neg ? '-' : '') + a + '\u221A' + s.b;
}
return null;
};
SC.fractionString = function (f) {
if (!f) return null;
if (f.d === 1) return String(f.n);
return f.n + '/' + f.d;
};
var FUNCS = {
sin: 1, cos: 1, tan: 1, asin: 1, acos: 1, atan: 1,
sinh: 1, cosh: 1, tanh: 1, asinh: 1, acosh: 1, atanh: 1,
log: 1, ln: 1, log2: 1, lg: 1,
sqrt: 1, cbrt: 1, abs: 1, sign: 1, int: 1, intg: 1, rnd: 1, round: 1, floor: 1, ceil: 1,
exp: 1, pow: 1, ncr: 1, npr: 1, gcd: 1, lcm: 1, mod: 1, max: 1, min: 1, ranint: 1,
sum: 1, prod: 1, integ: 1, dms: 1, deg: 1, rad: 1, arg: 1, conj: 1, re: 1, im: 1,
not: 1, neg: 1, rec: 1, fact: 1
};
var CONSTS = { pi: Math.PI, '\u03C0': Math.PI, e: Math.E, ans: 0 };
var SYN = { '\u00D7': '*', '\u22C5': '*', '\u00F7': '/', '\u2212': '-', '\u2013': '-', '\u2014': '-' };
function nameToken(lw, word) {
if (FUNCS[lw]) return { t: 'func', v: lw };
if (CONSTS[lw] !== undefined) return { t: 'const', v: lw };
return { t: 'var', v: word };
}
function splitWord(word, out) {
var lw = word.toLowerCase();
var p = 0;
while (p < word.length) {
var take = 1;
for (var len = word.length - p; len > 1; len--) {
var part = lw.substr(p, len);
if (FUNCS[part] || CONSTS[part] !== undefined) { take = len; break; }
}
out.push(nameToken(lw.substr(p, take), word.substr(p, take)));
p += take;
}
}
function tokenize(src) {
var s = String(src);
var out = [];
var i = 0;
while (i < s.length) {
var c = s[i];
if (c === ' ' || c === '\t' || c === ',' && false) { i++; continue; }
if (c === ' ' || c === '\t') { i++; continue; }
if (SYN[c]) { out.push({ t: 'op', v: SYN[c] }); i++; continue; }
if (/[0-9.]/.test(c)) {
var j = i, seenDot = false;
while (j < s.length && /[0-9.]/.test(s[j])) {
if (s[j] === '.') { if (seenDot) throw new Error('Syntax ERROR'); seenDot = true; }
j++;
}
if (j - i === 1 && c === '.') throw new Error('Syntax ERROR');
if (s[j] === 'E' && (/[0-9]/.test(s[j + 1] || '') ||
((s[j + 1] === '+' || s[j + 1] === '-') && /[0-9]/.test(s[j + 2] || '')))) {
j++;
if (s[j] === '+' || s[j] === '-') j++;
while (j < s.length && /[0-9]/.test(s[j])) j++;
}
out.push({ t: 'num', v: parseFloat(s.slice(i, j)) });
i = j; continue;
}
if (/[A-Za-z_]/.test(c)) {
var k = i;
while (k < s.length && /[A-Za-z_]/.test(s[k])) k++;
if (s.slice(i, k).toLowerCase() === 'log' && s[k] === '2' && s[k + 1] === '(') k++;
splitWord(s.slice(i, k), out);
i = k; continue;
}
if (c === '\u221A') { out.push({ t: 'func', v: 'sqrt' }); i++; continue; }
if (c === '\u221B') { out.push({ t: 'func', v: 'cbrt' }); i++; continue; }
if (c === '\u03C0') { out.push({ t: 'const', v: 'pi' }); i++; continue; }
if (c === '\u03A3') { out.push({ t: 'func', v: 'sum' }); i++; continue; }
if (c === '\u03A0') { out.push({ t: 'func', v: 'prod' }); i++; continue; }
if (c === '\u222B') { out.push({ t: 'func', v: 'integ' }); i++; continue; }
if (c === '(' || c === ')' || c === ',') { out.push({ t: c }); i++; continue; }
if (c === '+' || c === '-' || c === '*' || c === '/' || c === '^') { out.push({ t: 'op', v: c }); i++; continue; }
if (c === '!') { out.push({ t: 'post', v: '!' }); i++; continue; }
if (c === '%') { out.push({ t: 'post', v: '%' }); i++; continue; }
if (c === '\u00B2') { out.push({ t: 'post', v: 'sq' }); i++; continue; }
if (c === '\u00B3') { out.push({ t: 'post', v: 'cube' }); i++; continue; }
if (c === '\u207B' && s[i + 1] === '\u00B9') { out.push({ t: 'post', v: 'inv' }); i += 2; continue; }
throw new Error('Syntax ERROR');
}
return out;
}
function Parser(tokens) { this.tk = tokens; this.p = 0; }
Parser.prototype.peek = function () { return this.tk[this.p]; };
Parser.prototype.next = function () { return this.tk[this.p++]; };
Parser.prototype.expect = function (t) {
var x = this.next();
if (!x || x.t !== t) throw new Error('Syntax ERROR');
return x;
};
function startsPrimary(tk) {
if (!tk) return false;
return tk.t === 'num' || tk.t === 'const' || tk.t === 'var' || tk.t === 'func' || tk.t === '(';
}
Parser.prototype.parse = function () {
var e = this.expr();
if (this.p < this.tk.length) throw new Error('Syntax ERROR');
return e;
};
Parser.prototype.expr = function () {
var left = this.term();
for (;;) {
var tk = this.peek();
if (tk && tk.t === 'op' && (tk.v === '+' || tk.v === '-')) {
this.next();
left = { k: 'bin', op: tk.v, l: left, r: this.term() };
} else break;
}
return left;
};
Parser.prototype.term = function () {
var left = this.implicitTerm();
for (;;) {
var tk = this.peek();
if (tk && tk.t === 'op' && (tk.v === '*' || tk.v === '/')) {
this.next();
left = { k: 'bin', op: tk.v, l: left, r: this.implicitTerm() };
} else break;
}
return left;
};
Parser.prototype.implicitTerm = function () {
var left = this.unary();
while (startsPrimary(this.peek())) {
left = { k: 'bin', op: '*', l: left, r: this.unary(), implicit: true };
}
return left;
};
Parser.prototype.unary = function () {
var tk = this.peek();
if (tk && tk.t === 'op' && (tk.v === '-' || tk.v === '+')) {
this.next();
var operand = this.unary();
return tk.v === '-' ? { k: 'neg', a: operand } : operand;
}
return this.power();
};
Parser.prototype.power = function () {
var base = this.postfix();
var tk = this.peek();
if (tk && tk.t === 'op' && tk.v === '^') {
this.next();
return { k: 'bin', op: '^', l: base, r: this.unary() };
}
return base;
};
Parser.prototype.postfix = function () {
var node = this.primary();
for (;;) {
var tk = this.peek();
if (tk && tk.t === 'post') {
this.next();
node = { k: 'post', op: tk.v, a: node };
} else break;
}
return node;
};
Parser.prototype.args = function () {
this.expect('(');
var list = [];
if (this.peek() && this.peek().t === ')') { this.next(); return list; }
for (;;) {
list.push(this.expr());
var tk = this.peek();
if (tk && tk.t === ',') { this.next(); continue; }
break;
}
this.expect(')');
return list;
};
Parser.prototype.primary = function () {
var tk = this.next();
if (!tk) throw new Error('Syntax ERROR');
if (tk.t === 'num') return { k: 'num', v: tk.v };
if (tk.t === 'const') return { k: 'const', v: tk.v };
if (tk.t === 'var') return { k: 'var', v: tk.v };
if (tk.t === '(') {
var e = this.expr();
this.expect(')');
return e;
}
if (tk.t === 'func') {
if (!(this.peek() && this.peek().t === '(')) {
return { k: 'call', name: tk.v, args: [this.unary()] };
}
var a = this.args();
return { k: 'call', name: tk.v, args: a };
}
throw new Error('Syntax ERROR');
};
function cancel(v, l, r) {
return Math.abs(v) < 1e-14 * Math.max(Math.abs(l), Math.abs(r)) ? 0 : v;
}
function quarterTurn(x) {
var q = SC.angleMode === 'RAD' ? x / (Math.PI / 2) : SC.angleMode === 'GRA' ? x / 100 : x / 90;
var n = Math.round(q);
if (n === 0 || Math.abs(q - n) > 1e-14 * Math.max(1, Math.abs(q))) return -1;
return ((n % 4) + 4) % 4;
}
function evalNode(node, vars) {
switch (node.k) {
case 'num': return node.v;
case 'const':
if (node.v === 'ans') return vars.Ans || 0;
return CONSTS[node.v];
case 'var': {
var name = node.v;
if (vars && vars[name] !== undefined) return vars[name];
var lower = name.toLowerCase();
if (vars && vars[lower] !== undefined) return vars[lower];
if (CONSTS[lower] !== undefined) return CONSTS[lower];
if (name === 'M') return vars.M || 0;
if (name === 'Ans') return vars.Ans || 0;
throw new Error('Variable ' + name + ' is undefined');
}
case 'neg': return -evalNode(node.a, vars);
case 'bin': {
var l = evalNode(node.l, vars), r = evalNode(node.r, vars);
switch (node.op) {
case '+': return cancel(l + r, l, r);
case '-': return cancel(l - r, l, r);
case '*': return l * r;
case '/':
if (r === 0) throw new Error('Math ERROR');
return l / r;
case '^': return Math.pow(l, r);
}
throw new Error('Syntax ERROR');
}
case 'post': {
var a = evalNode(node.a, vars);
switch (node.op) {
case '!': return factorial(a);
case '%': return a / 100;
case 'sq': return a * a;
case 'cube': return a * a * a;
case 'inv': if (a === 0) throw new Error('Math ERROR'); return 1 / a;
}
throw new Error('Syntax ERROR');
}
case 'call': return callFunc(node.name, node.args, vars);
}
throw new Error('Syntax ERROR');
}
function callFunc(name, argNodes, vars) {
function need(n) {
if (argNodes.length < n) throw new Error('Syntax ERROR');
}
if (name === 'sum' || name === 'prod') {
if (argNodes.length < 3) throw new Error('Syntax ERROR');
var body = argNodes[0];
var start = evalNode(argNodes[1], vars);
var end = evalNode(argNodes[2], vars);
if (!isFinite(start) || !isFinite(end)) throw new Error('Math ERROR');
if (end - start > 200000) throw new Error('Range ERROR');
var acc = name === 'sum' ? 0 : 1;
var scope = Object.assign({}, vars);
for (var i = Math.round(start); i <= Math.round(end); i++) {
scope.x = i; scope.X = i;
var v = evalNode(body, scope);
acc = name === 'sum' ? acc + v : acc * v;
}
return acc;
}
if (name === 'integ') {
if (argNodes.length < 3) throw new Error('Syntax ERROR');
var f = argNodes[0];
var lo = evalNode(argNodes[1], vars);
var hi = evalNode(argNodes[2], vars);
var scope2 = Object.assign({}, vars);
function fx(t) { scope2.x = t; scope2.X = t; return evalNode(f, scope2); }
return integrate(fx, lo, hi);
}
var a = argNodes.map(function (n) { return evalNode(n, vars); });
switch (name) {
case 'sin': need(1); var qs = quarterTurn(a[0]); if (qs >= 0) return [0, 1, 0, -1][qs]; return Math.sin(toRad(a[0]));
case 'cos': need(1); var qc = quarterTurn(a[0]); if (qc >= 0) return [1, 0, -1, 0][qc]; return Math.cos(toRad(a[0]));
case 'tan': {
need(1);
var qt = quarterTurn(a[0]);
if (qt === 1 || qt === 3) throw new Error('Math ERROR');
if (qt >= 0) return 0;
var t = Math.tan(toRad(a[0]));
if (Math.abs(t) > 1e15) throw new Error('Math ERROR');
return t;
}
case 'asin': need(1); if (a[0] < -1 || a[0] > 1) throw new Error('Math ERROR'); return fromRad(Math.asin(a[0]));
case 'acos': need(1); if (a[0] < -1 || a[0] > 1) throw new Error('Math ERROR'); return fromRad(Math.acos(a[0]));
case 'atan': need(1); return fromRad(Math.atan(a[0]));
case 'sinh': need(1); return Math.sinh(a[0]);
case 'cosh': need(1); return Math.cosh(a[0]);
case 'tanh': need(1); return Math.tanh(a[0]);
case 'asinh': need(1); return Math.asinh(a[0]);
case 'acosh': need(1); return Math.acosh(a[0]);
case 'atanh': need(1); return Math.atanh(a[0]);
case 'log': case 'lg':
need(1);
if (a.length >= 2) {
if (a[0] <= 0 || a[0] === 1 || a[1] <= 0) throw new Error('Math ERROR');
return Math.log(a[1]) / Math.log(a[0]);
}
if (a[0] <= 0) throw new Error('Math ERROR');
return Math.log10(a[0]);
case 'ln': need(1); if (a[0] <= 0) throw new Error('Math ERROR'); return Math.log(a[0]);
case 'log2': need(1); return Math.log2(a[0]);
case 'sqrt': need(1); if (a[0] < 0) throw new Error('Math ERROR'); return Math.sqrt(a[0]);
case 'cbrt': need(1); return Math.cbrt(a[0]);
case 'abs': need(1); return Math.abs(a[0]);
case 'sign': need(1); return Math.sign(a[0]);
case 'int': case 'intg': need(1); return Math.trunc(a[0]);
case 'rnd': need(1); return Math.round(a[0] * 1e9) / 1e9;
case 'round': need(1); return a.length >= 2 ? Math.round(a[0] * Math.pow(10, a[1])) / Math.pow(10, a[1]) : Math.round(a[0]);
case 'floor': need(1); return Math.floor(a[0]);
case 'ceil': need(1); return Math.ceil(a[0]);
case 'exp': need(1); return Math.exp(a[0]);
case 'pow': need(2); return Math.pow(a[0], a[1]);
case 'rec': need(1); return 1 / a[0];
case 'fact': need(1); return factorial(a[0]);
case 'ncr': need(2); return nCr(a[0], a[1]);
case 'npr': need(2); return nPr(a[0], a[1]);
case 'gcd': need(2); return gcd(a[0], a[1]);
case 'lcm': need(2); return lcm(a[0], a[1]);
case 'mod': need(2); return a[0] % a[1];
case 'max': return Math.max.apply(null, a);
case 'min': return Math.min.apply(null, a);
case 'ranint': {
need(2);
var rLo = Math.min(a[0], a[1]), rHi = Math.max(a[0], a[1]);
var ia = Math.ceil(rLo), ib = Math.floor(rHi);
if (!isFinite(ia) || !isFinite(ib) || ib < ia) throw new Error('Math ERROR');
return Math.floor(ia + Math.random() * (ib - ia + 1));
}
case 'dms': {
need(1);
var dd = a[0], mm = a[1] || 0, ss = a[2] || 0;
var neg = dd < 0 || (dd === 0 && (mm < 0 || ss < 0));
var dec = Math.abs(dd) + Math.abs(mm) / 60 + Math.abs(ss) / 3600;
return neg ? -dec : dec;
}
case 'deg': need(1); return a[0] * 180 / Math.PI;
case 'rad': need(1); return a[0] * Math.PI / 180;
case 'neg': need(1); return -a[0];
case 'not': need(1); return ~Math.trunc(a[0]);
case 'arg': {
need(1);
return fromRad(Math.atan2(a.length > 1 ? a[1] : 0, a[0]));
}
case 'conj': case 're': return a[0];
case 'im': return 0;
}
throw new Error('Syntax ERROR');
}
function simpson(f, a, b) {
var n = 200;
if (b === a) return 0;
var h = (b - a) / n;
var s = f(a) + f(b);
for (var i = 1; i < n; i++) s += f(a + i * h) * (i % 2 ? 4 : 2);
var r1 = s * h / 3;
n = 400; h = (b - a) / n; s = f(a) + f(b);
for (var j = 1; j < n; j++) s += f(a + j * h) * (j % 2 ? 4 : 2);
var r2 = s * h / 3;
return (Math.abs(r2 - r1) < 1e-8 * Math.max(1, Math.abs(r2))) ? r2 : (4 * r2 - r1) / 3;
}
SC.simpson = simpson;
var GK_X = [0.991455371120812639, 0.949107912342758525, 0.864864423359769073, 0.741531185599394440,
0.586087235467691130, 0.405845151377397167, 0.207784955007898468, 0];
var GK_WK = [0.022935322010529225, 0.063092092629978553, 0.104790010322250184, 0.140653259715525919,
0.169004726639267903, 0.190350578064785410, 0.204432940075298892, 0.209482141084727828];
var GK_WG = [0.129484966168869693, 0.279705391489276668, 0.381830050505118945, 0.417959183673469388];
function gk15(f, a, b) {
var c = (a + b) / 2, r = (b - a) / 2;
var fc = f(c), k = fc * GK_WK[7], g = fc * GK_WG[3], abs = Math.abs(fc) * GK_WK[7];
for (var i = 0; i < 7; i++) {
var dx = r * GK_X[i], f1 = f(c - dx), f2 = f(c + dx);
k += (f1 + f2) * GK_WK[i];
abs += (Math.abs(f1) + Math.abs(f2)) * GK_WK[i];
if (i % 2 === 1) g += (f1 + f2) * GK_WG[(i - 1) / 2];
}
return { v: k * r, err: Math.abs((k - g) * r), abs: abs * Math.abs(r) };
}
function integrate(f, a, b) {
if (a === b) return 0;
if (b < a) return -integrate(f, b, a);
var whole = gk15(f, a, b);
var scale = Math.max(Math.abs(whole.v), whole.abs);
var total = 0, panels = 0, unsettled = 0;
function panel(lo, hi, q, depth) {
panels++;
if (q.err <= 1e-12 * scale || depth >= 100 || panels > 4000) {
total += q.v;
if (q.err > 1e-8 * scale) unsettled += q.err;
return;
}
var mid = (lo + hi) / 2;
if (!(mid > lo && mid < hi)) { total += q.v; unsettled += q.err > 1e-8 * scale ? q.err : 0; return; }
panel(lo, mid, gk15(f, lo, mid), depth + 1);
panel(mid, hi, gk15(f, mid, hi), depth + 1);
}
panel(a, b, whole, 0);
if (!isFinite(total) || unsettled > 1e-8 * Math.max(scale, Math.abs(total))) throw new Error('Math ERROR');
return Math.abs(total) < 1e-11 * scale ? 0 : total;
}
SC.integrate = integrate;
SC.compile = function (src) {
var tokens = tokenize(src);
var ast = new Parser(tokens).parse();
return ast;
};
SC.evaluate = function (src, vars) {
var ast = typeof src === 'string' ? SC.compile(src) : src;
var v = evalNode(ast, vars || {});
if (typeof v === 'number' && !isFinite(v)) throw new Error('Math ERROR');
return v;
};
SC.tryEvaluate = function (src, vars) {
try { return { ok: true, value: SC.evaluate(src, vars) }; }
catch (e) { return { ok: false, error: e.message || 'Error' }; }
};
SC.format = function (x, opts) {
opts = opts || {};
if (x === null || x === undefined || isNaN(x)) return 'Math ERROR';
if (!isFinite(x)) return x > 0 ? '\u221E' : '-\u221E';
if (x === 0) x = 0;
var a = Math.abs(x);
function sci(v) {
var s = v.toExponential(9).replace(/\.?0+e/, 'e');
return s.replace('e+', '\u00D710^').replace('e-', '\u00D710^-');
}
if (a !== 0 && (a >= 1e10 || a < 1e-9)) return sci(x);
if (opts.dp !== undefined && opts.dp !== null && opts.dp !== '') {
var dp = Math.max(0, Math.min(9, Number(opts.dp)));
if (a !== 0 && a < Math.pow(10, -Math.min(6, dp)) * 0.5) return sci(x);
var fx = x.toFixed(dp);
return fx === ('-' + (0).toFixed(dp)) ? (0).toFixed(dp) : fx;
}
var r = Math.round(x * 1e9) / 1e9;
if (r === 0) r = 0;
var str = String(r);
if (str.indexOf('e') >= 0) str = sci(x);
return str;
};
function nz(v) { return v === 0 ? 0 : v; }
SC.solveQuadratic = function (a, b, c) {
if (isZero(a)) {
if (isZero(b)) return { type: 'none', roots: [], disc: null };
return { type: 'linear', roots: [nz(-c / b)], disc: null };
}
var d = b * b - 4 * a * c;
var dTol = 2e-15 * Math.max(b * b, Math.abs(4 * a * c));
if (d > dTol) {
var s = Math.sqrt(d);
var qq = -(b + (b < 0 ? -s : s)) / 2;
var r1 = nz(qq / a), r2 = nz(c / qq);
return { type: 'two', roots: [Math.max(r1, r2), Math.min(r1, r2)], disc: d, vertex: { x: nz(-b / (2 * a)), y: nz(c - b * b / (4 * a)) } };
}
if (Math.abs(d) <= dTol) return { type: 'double', roots: [nz(-b / (2 * a))], disc: 0, vertex: { x: nz(-b / (2 * a)), y: 0 } };
var re = nz(-b / (2 * a)), im = Math.abs(Math.sqrt(-d) / (2 * a));
return { type: 'complex', roots: [], complex: [{ re: re, im: im }, { re: re, im: -im }], disc: d };
};
SC.solveCubic = function (a, b, c, d) {
if (isZero(a)) {
var q = SC.solveQuadratic(b, c, d);
return { roots: q.roots, complex: q.complex || [], type: q.type };
}
b /= a; c /= a; d /= a;
var p = c - b * b / 3;
var q2 = 2 * b * b * b / 27 - b * c / 3 + d;
var disc = q2 * q2 / 4 + p * p * p / 27;
var roots = [], complex = [];
var S = Math.max(Math.abs(b), Math.sqrt(Math.abs(c)), Math.cbrt(Math.abs(d)));
var discTol = 1e-12 * Math.max(q2 * q2 / 4, Math.abs(p * p * p) / 27);
function polish(x) {
for (var it = 0; it < 3; it++) {
var fx = ((x + b) * x + c) * x + d, dfx = (3 * x + 2 * b) * x + c;
if (!dfx) break;
var nx = x - fx / dfx;
if (!isFinite(nx) || Math.abs(nx - x) > 1e-6 * Math.max(1, S)) break;
x = nx;
}
return x;
}
if (Math.abs(p) <= 1e-12 * S * S && Math.abs(q2) <= 1e-12 * S * S * S) {
roots = [-b / 3];
} else if (disc > discTol) {
var s = Math.sqrt(disc);
var u = Math.cbrt(-q2 / 2 + s), v = Math.cbrt(-q2 / 2 - s);
roots = [polish(u + v - b / 3)];
var re = -(u + v) / 2 - b / 3;
var im = Math.abs(u - v) * Math.sqrt(3) / 2;
if (im > 1e-12 * Math.max(1, S)) complex = [{ re: re, im: im }, { re: re, im: -im }];
else roots.push(re);
} else if (Math.abs(disc) <= discTol) {
var u2 = Math.cbrt(-q2 / 2);
roots = [2 * u2 - b / 3, -u2 - b / 3];
} else {
var r = Math.sqrt(-p * p * p / 27);
var phi = Math.acos(Math.max(-1, Math.min(1, -q2 / (2 * r))));
var m = 2 * Math.sqrt(-p / 3);
roots = [polish(m * Math.cos(phi / 3) - b / 3),
polish(m * Math.cos((phi + 2 * Math.PI) / 3) - b / 3),
polish(m * Math.cos((phi + 4 * Math.PI) / 3) - b / 3)];
}
return {
roots: roots.map(nz).sort(function (x, y) { return y - x; }),
complex: complex.map(function (c2) { return { re: nz(c2.re), im: c2.im }; }),
type: complex.length ? 'mixed' : 'real'
};
};
SC.solveLinear = function (A, B) {
var n = B.length;
var M = A.map(function (row, i) { return row.slice().concat([B[i]]); });
for (var col = 0; col < n; col++) {
var piv = col;
for (var r = col + 1; r < n; r++) if (Math.abs(M[r][col]) > Math.abs(M[piv][col])) piv = r;
if (isZero(M[piv][col])) return { singular: true, solution: null };
var tmp = M[col]; M[col] = M[piv]; M[piv] = tmp;
for (var r2 = 0; r2 < n; r2++) {
if (r2 === col) continue;
var f = M[r2][col] / M[col][col];
for (var k = col; k <= n; k++) M[r2][k] -= f * M[col][k];
}
}
var sol = [];
for (var i = 0; i < n; i++) sol.push(M[i][n] / M[i][i]);
return { singular: false, solution: sol };
};
SC.quadraticRootsString = function (res) {
if (res.type === 'complex' || (res.complex && res.complex.length && !res.roots.length)) {
var c0 = res.complex[0];
var imAbs = Math.abs(c0.im).toFixed(6).replace(/0+$/, '').replace(/\.$/, '');
return [c0.re.toFixed(6).replace(/0+$/, '').replace(/\.$/, '') + ' + ' + imAbs + 'i',
c0.re.toFixed(6).replace(/0+$/, '').replace(/\.$/, '') + ' \u2212 ' + imAbs + 'i'];
}
return res.roots.map(function (r) { return SC.format(r, { dp: 6 }); });
};
SC.BASES = { DEC: 10, HEX: 16, BIN: 2, OCT: 8 };
SC.toBase = function (value, base) {
var v = Math.trunc(Math.abs(value));
var s = v.toString(base).toUpperCase();
return (value < 0 ? '-' : '') + s;
};
SC.parseBase = function (str, base) {
var neg = /^-/.test(str);
var clean = String(str).replace(/^-/, '').replace(/\s/g, '').toUpperCase();
var digits = '0123456789ABCDEF'.slice(0, base);
if (!clean.length) throw new Error('Syntax ERROR');
for (var i = 0; i < clean.length; i++) if (digits.indexOf(clean[i]) < 0) throw new Error('Syntax ERROR');
var v = parseInt(clean, base);
if (isNaN(v)) throw new Error('Syntax ERROR');
return neg ? -v : v;
};
SC.cx = {
add: function (a, b) { return { re: a.re + b.re, im: a.im + b.im }; },
sub: function (a, b) { return { re: a.re - b.re, im: a.im - b.im }; },
mul: function (a, b) { return { re: a.re * b.re - a.im * b.im, im: a.re * b.im + a.im * b.re }; },
div: function (a, b) {
var d = b.re * b.re + b.im * b.im;
if (isZero(d)) throw new Error('Math ERROR');
return { re: (a.re * b.re + a.im * b.im) / d, im: (a.im * b.re - a.re * b.im) / d };
},
abs: function (a) { return Math.hypot(a.re, a.im); },
arg: function (a) { return Math.atan2(a.im, a.re); },
fmt: function (a) {
function r6(v) { return Math.round(v * 1e6) / 1e6; }
function s6(v) { return SC.format(r6(v)).replace('-', '\u2212'); }
if (r6(a.im) === 0) return s6(a.re);
var im = s6(Math.abs(a.im));
if (r6(a.re) === 0) return (a.im < 0 ? '\u2212' : '') + im + 'i';
return s6(a.re) + (a.im < 0 ? ' \u2212 ' : ' + ') + im + 'i';
}
};
SC.stat = function (xs, ys) {
var n = xs.length;
if (!n) return null;
var sx = 0, sy = 0;
xs.forEach(function (v) { sx += v; });
var mx = sx / n;
if (ys && ys.length === n) {
ys.forEach(function (v) { sy += v; });
var my = sy / n;
var sxy = 0, sxx = 0, syy = 0;
for (var i = 0; i < n; i++) {
sxy += (xs[i] - mx) * (ys[i] - my);
sxx += (xs[i] - mx) * (xs[i] - mx);
syy += (ys[i] - my) * (ys[i] - my);
}
var denom = Math.sqrt(sxx * syy);
var r = denom > 0 ? sxy / denom : null;
var b = sxx > 0 ? sxy / sxx : null;
var a = b !== null ? my - b * mx : null;
return { n: n, meanX: mx, meanY: my, sdX: Math.sqrt(sxx / n), sdY: Math.sqrt(syy / n), r: r, a: a, b: b };
}
var s2 = 0, s3 = 0, s4 = 0;
for (var j = 0; j < n; j++) {
var d = xs[j] - mx;
s2 += d * d; s3 += d * d * d; s4 += d * d * d * d;
}
var sd = Math.sqrt(s2 / n);
return {
n: n, sum: sx, sumSq: xs.reduce(function (a, v) { return a + v * v; }, 0),
mean: mx, sd: sd, sampleSd: n > 1 ? Math.sqrt(s2 / (n - 1)) : 0,
min: Math.min.apply(null, xs), max: Math.max.apply(null, xs),
median: median(xs), q1: quartile(xs, 0.25), q3: quartile(xs, 0.75),
skew: sd ? (s3 / n) / Math.pow(sd, 3) : 0
};
};
function median(a) {
var s = a.slice().sort(function (x, y) { return x - y; });
var m = Math.floor(s.length / 2);
return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}
function quartile(a, p) {
var s = a.slice().sort(function (x, y) { return x - y; });
if (s.length < 2) return s[0];
var half = Math.floor(s.length / 2);
return median(p < 0.5 ? s.slice(0, half) : s.slice(s.length - half));
}
global.SCICALC = SC;
const SCICALC = SC;
Object.defineProperty(__exp, "SCICALC", { enumerable: true, get: () => SCICALC });
});
__def("cas/rational.ts", function(__req, __exp) {
function bigintAbs(a) {
return a < 0n ? -a : a;
}
function bigintGcd(a, b) {
let x = bigintAbs(a);
let y = bigintAbs(b);
while (y !== 0n) {
const t = x % y;
x = y;
y = t;
}
return x === 0n ? 1n : x;
}
function bigintLcm(a, b) {
if (a === 0n || b === 0n) return 0n;
return bigintAbs(a / bigintGcd(a, b) * b);
}
function rat(n, d = 1n) {
if (d === 0n) throw new RangeError("Division by zero");
if (n === 0n) return { n: 0n, d: 1n };
const sign = d < 0n ? -1n : 1n;
const sn = n * sign;
const sd = d * sign;
const g = bigintGcd(sn, sd);
return { n: sn / g, d: sd / g };
}
function ratFromString(raw) {
const s = raw.trim();
if (!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(s)) {
throw new SyntaxError(`Invalid rational number: ${raw}`);
}
const parts = s.split(/[eE]/);
const mantissa = parts[0] ?? "0";
const exp = parts[1] !== void 0 ? Number(parts[1]) : 0;
if (!Number.isInteger(exp) || Math.abs(exp) > 100) {
throw new RangeError("Exponent out of range");
}
const sign = mantissa.startsWith("-") ? -1n : 1n;
const unsigned = mantissa.replace(/^[+-]/, "");
const dotIdx = unsigned.indexOf(".");
const fracLen = dotIdx >= 0 ? unsigned.length - dotIdx - 1 : 0;
const digits = unsigned.replace(".", "") || "0";
let num = sign * BigInt(digits);
let den = 10n ** BigInt(fracLen);
if (exp > 0) num *= 10n ** BigInt(exp);
else if (exp < 0) den *= 10n ** BigInt(-exp);
return rat(num, den);
}
function ratFromNumber(v) {
if (!Number.isFinite(v)) throw new RangeError("Non-finite number");
if (Number.isSafeInteger(v)) return rat(BigInt(v), 1n);
return ratFromString(String(v));
}
function ratAdd(a, b) {
return rat(a.n * b.d + b.n * a.d, a.d * b.d);
}
function ratSub(a, b) {
return rat(a.n * b.d - b.n * a.d, a.d * b.d);
}
function ratMul(a, b) {
return rat(a.n * b.n, a.d * b.d);
}
function ratDiv(a, b) {
if (b.n === 0n) throw new RangeError("Division by zero");
return rat(a.n * b.d, a.d * b.n);
}
function ratNeg(a) {
return { n: -a.n, d: a.d };
}
function ratAbs(a) {
return { n: bigintAbs(a.n), d: a.d };
}
function ratPow(base, exp) {
if (!Number.isInteger(exp) || Math.abs(exp) > 200) {
throw new RangeError("Rational exponent must be an integer with |exp| <= 200");
}
if (exp === 0) return { n: 1n, d: 1n };
let b = exp < 0 ? ratDiv({ n: 1n, d: 1n }, base) : base;
let e = Math.abs(exp);
let res = { n: 1n, d: 1n };
while (e > 0) {
if ((e & 1) === 1) res = ratMul(res, b);
e >>= 1;
if (e > 0) b = ratMul(b, b);
}
return res;
}
function ratEq(a, b) {
return a.n === b.n && a.d === b.d;
}
function ratCmp(a, b) {
const diff = a.n * b.d - b.n * a.d;
return diff < 0n ? -1 : diff > 0n ? 1 : 0;
}
function ratToNumber(r) {
const num = Number(r.n) / Number(r.d);
if (Number.isFinite(num)) return num;
const shift = Math.max(r.n.toString().length, r.d.toString().length) - 250;
if (shift > 0) {
const scale = 10n ** BigInt(shift);
return Number(r.n / scale) / Number(r.d / scale);
}
return num;
}
function ratToString(r) {
return r.d === 1n ? r.n.toString() : `${r.n.toString()}/${r.d.toString()}`;
}
function formatRationalDisplay(r) {
const exact = ratToString(r);
const numeric = ratToNumber(r);
if (r.d === 1n) {
return { formatted: exact, exact, numeric };
}
const approx = Number.isFinite(numeric) ? Number(numeric.toPrecision(10)).toString() : "overflow";
return { formatted: `${exact} (${approx})`, exact, numeric };
}
function ratFactorial(n) {
if (!Number.isInteger(n) || n < 0 || n > 50) {
throw new RangeError("Factorial domain is integer 0..50");
}
let acc = 1n;
for (let i = 2n; i <= BigInt(n); i++) acc *= i;
return acc;
}
function ratChoose(n, r) {
if (!Number.isInteger(n) || !Number.isInteger(r) || n < 0 || r < 0 || r > n || n > 200) {
throw new RangeError("nCr requires integers 0 <= r <= n <= 200");
}
const k = Math.min(r, n - r);
let res = 1n;
for (let i = 1; i <= k; i++) {
res = res * BigInt(n - k + i) / BigInt(i);
}
return res;
}

Object.defineProperty(__exp, "bigintAbs", { enumerable: true, get: () => bigintAbs });
Object.defineProperty(__exp, "bigintGcd", { enumerable: true, get: () => bigintGcd });
Object.defineProperty(__exp, "bigintLcm", { enumerable: true, get: () => bigintLcm });
Object.defineProperty(__exp, "formatRationalDisplay", { enumerable: true, get: () => formatRationalDisplay });
Object.defineProperty(__exp, "rat", { enumerable: true, get: () => rat });
Object.defineProperty(__exp, "ratAbs", { enumerable: true, get: () => ratAbs });
Object.defineProperty(__exp, "ratAdd", { enumerable: true, get: () => ratAdd });
Object.defineProperty(__exp, "ratChoose", { enumerable: true, get: () => ratChoose });
Object.defineProperty(__exp, "ratCmp", { enumerable: true, get: () => ratCmp });
Object.defineProperty(__exp, "ratDiv", { enumerable: true, get: () => ratDiv });
Object.defineProperty(__exp, "ratEq", { enumerable: true, get: () => ratEq });
Object.defineProperty(__exp, "ratFactorial", { enumerable: true, get: () => ratFactorial });
Object.defineProperty(__exp, "ratFromNumber", { enumerable: true, get: () => ratFromNumber });
Object.defineProperty(__exp, "ratFromString", { enumerable: true, get: () => ratFromString });
Object.defineProperty(__exp, "ratMul", { enumerable: true, get: () => ratMul });
Object.defineProperty(__exp, "ratNeg", { enumerable: true, get: () => ratNeg });
Object.defineProperty(__exp, "ratPow", { enumerable: true, get: () => ratPow });
Object.defineProperty(__exp, "ratSub", { enumerable: true, get: () => ratSub });
Object.defineProperty(__exp, "ratToNumber", { enumerable: true, get: () => ratToNumber });
Object.defineProperty(__exp, "ratToString", { enumerable: true, get: () => ratToString });
});
__def("cas/units.ts", function(__req, __exp) {
class DimensionError extends Error {
code = "DIMENSION_MISMATCH";
constructor(message) {
super(message);
this.name = "DimensionError";
}
}
const ZERO_DIM = [0, 0, 0, 0, 0, 0, 0];
const BASE_UNITS = {
m: { factor: 1, dims: [1, 0, 0, 0, 0, 0, 0] },
in: { factor: 0.0254, dims: [1, 0, 0, 0, 0, 0, 0], noPrefix: true },
ft: { factor: 0.3048, dims: [1, 0, 0, 0, 0, 0, 0], noPrefix: true },
yd: { factor: 0.9144, dims: [1, 0, 0, 0, 0, 0, 0], noPrefix: true },
mi: { factor: 1609.344, dims: [1, 0, 0, 0, 0, 0, 0], noPrefix: true },
AU: { factor: 149597870700, dims: [1, 0, 0, 0, 0, 0, 0], noPrefix: true },
g: { factor: 1e-3, dims: [0, 1, 0, 0, 0, 0, 0] },
tonne: { factor: 1e3, dims: [0, 1, 0, 0, 0, 0, 0], noPrefix: true },
lb: { factor: 0.45359237, dims: [0, 1, 0, 0, 0, 0, 0], noPrefix: true },
oz: { factor: 0.028349523125, dims: [0, 1, 0, 0, 0, 0, 0], noPrefix: true },
amu: { factor: 16605390666e-37, dims: [0, 1, 0, 0, 0, 0, 0], noPrefix: true },
s: { factor: 1, dims: [0, 0, 1, 0, 0, 0, 0] },
sec: { factor: 1, dims: [0, 0, 1, 0, 0, 0, 0], noPrefix: true },
min: { factor: 60, dims: [0, 0, 1, 0, 0, 0, 0], noPrefix: true },
h: { factor: 3600, dims: [0, 0, 1, 0, 0, 0, 0], noPrefix: true },
hr: { factor: 3600, dims: [0, 0, 1, 0, 0, 0, 0], noPrefix: true },
day: { factor: 86400, dims: [0, 0, 1, 0, 0, 0, 0], noPrefix: true },
yr: { factor: 31557600, dims: [0, 0, 1, 0, 0, 0, 0], noPrefix: true },
A: { factor: 1, dims: [0, 0, 0, 1, 0, 0, 0] },
K: { factor: 1, dims: [0, 0, 0, 0, 1, 0, 0] },
degC: { factor: 1, dims: [0, 0, 0, 0, 1, 0, 0], offsetK: 273.15, affine: "degC", noPrefix: true },
degF: { factor: 5 / 9, dims: [0, 0, 0, 0, 1, 0, 0], offsetK: 273.15 - 32 * 5 / 9, affine: "degF", noPrefix: true },
mol: { factor: 1, dims: [0, 0, 0, 0, 0, 1, 0] },
cd: { factor: 1, dims: [0, 0, 0, 0, 0, 0, 1] },
Hz: { factor: 1, dims: [0, 0, -1, 0, 0, 0, 0] },
N: { factor: 1, dims: [1, 1, -2, 0, 0, 0, 0] },
Pa: { factor: 1, dims: [-1, 1, -2, 0, 0, 0, 0] },
bar: { factor: 1e5, dims: [-1, 1, -2, 0, 0, 0, 0] },
atm: { factor: 101325, dims: [-1, 1, -2, 0, 0, 0, 0], noPrefix: true },
mmHg: { factor: 133.322387415, dims: [-1, 1, -2, 0, 0, 0, 0], noPrefix: true },
psi: { factor: 6894.757293168, dims: [-1, 1, -2, 0, 0, 0, 0], noPrefix: true },
J: { factor: 1, dims: [2, 1, -2, 0, 0, 0, 0] },
cal: { factor: 4.184, dims: [2, 1, -2, 0, 0, 0, 0] },
eV: { factor: 1602176634e-28, dims: [2, 1, -2, 0, 0, 0, 0] },
Wh: { factor: 3600, dims: [2, 1, -2, 0, 0, 0, 0] },
W: { factor: 1, dims: [2, 1, -3, 0, 0, 0, 0] },
C: { factor: 1, dims: [0, 0, 1, 1, 0, 0, 0] },
V: { factor: 1, dims: [2, 1, -3, -1, 0, 0, 0] },
ohm: { factor: 1, dims: [2, 1, -3, -2, 0, 0, 0] },
S: { factor: 1, dims: [-2, -1, 3, 2, 0, 0, 0] },
F: { factor: 1, dims: [-2, -1, 4, 2, 0, 0, 0] },
H: { factor: 1, dims: [2, 1, -2, -2, 0, 0, 0] },
T: { factor: 1, dims: [0, 1, -2, -1, 0, 0, 0] },
Wb: { factor: 1, dims: [2, 1, -2, -1, 0, 0, 0] },
L: { factor: 1e-3, dims: [3, 0, 0, 0, 0, 0, 0] },
l: { factor: 1e-3, dims: [3, 0, 0, 0, 0, 0, 0] },
M: { factor: 1e3, dims: [-3, 0, 0, 0, 0, 1, 0], noPrefix: true },
rad: { factor: 1, dims: ZERO_DIM, noPrefix: true },
deg: { factor: Math.PI / 180, dims: ZERO_DIM, noPrefix: true },
mph: { factor: 0.44704, dims: [1, 0, -1, 0, 0, 0, 0], noPrefix: true },
knot: { factor: 1852 / 3600, dims: [1, 0, -1, 0, 0, 0, 0], noPrefix: true }
};
const SI_PREFIXES = {
p: 1e-12,
n: 1e-9,
u: 1e-6,
m: 1e-3,
c: 0.01,
d: 0.1,
k: 1e3,
M: 1e6,
G: 1e9,
T: 1e12
};
const CONSTANTS = {
const_c: { value: 299792458, dims: [1, 0, -1, 0, 0, 0, 0] },
const_g: { value: 9.80665, dims: [1, 0, -2, 0, 0, 0, 0] },
const_h: { value: 662607015e-42, dims: [2, 1, -1, 0, 0, 0, 0] },
const_NA: { value: 602214076e15, dims: [0, 0, 0, 0, 0, -1, 0] },
const_R: { value: 8.314462618, dims: [2, 1, -2, 0, -1, -1, 0] },
const_e: { value: 1602176634e-28, dims: [0, 0, 1, 1, 0, 0, 0] },
const_kB: { value: 1380649e-29, dims: [2, 1, -2, 0, -1, 0, 0] },
const_G: { value: 66743e-15, dims: [3, -1, -2, 0, 0, 0, 0] }
};
const NAMED_SI = [
[[0, 0, -1, 0, 0, 0, 0], "Hz"],
[[1, 1, -2, 0, 0, 0, 0], "N"],
[[-1, 1, -2, 0, 0, 0, 0], "Pa"],
[[2, 1, -2, 0, 0, 0, 0], "J"],
[[2, 1, -3, 0, 0, 0, 0], "W"],
[[0, 0, 1, 1, 0, 0, 0], "C"],
[[2, 1, -3, -1, 0, 0, 0], "V"],
[[2, 1, -3, -2, 0, 0, 0], "ohm"],
[[-2, -1, 3, 2, 0, 0, 0], "S"],
[[-2, -1, 4, 2, 0, 0, 0], "F"],
[[2, 1, -2, -2, 0, 0, 0], "H"],
[[0, 1, -2, -1, 0, 0, 0], "T"],
[[2, 1, -2, -1, 0, 0, 0], "Wb"]
];
const BASE_LABELS = ["m", "kg", "s", "A", "K", "mol", "cd"];
function sameDims(a, b) {
for (let i = 0; i < 7; i++) {
if (Math.abs((a[i] ?? 0) - (b[i] ?? 0)) > 1e-9) return false;
}
return true;
}
function mulDims(a, b, sign = 1) {
return [
a[0] + sign * b[0],
a[1] + sign * b[1],
a[2] + sign * b[2],
a[3] + sign * b[3],
a[4] + sign * b[4],
a[5] + sign * b[5],
a[6] + sign * b[6]
];
}
function powDims(a, exp) {
return [a[0] * exp, a[1] * exp, a[2] * exp, a[3] * exp, a[4] * exp, a[5] * exp, a[6] * exp];
}
function formatDimVec(dims) {
if (sameDims(dims, ZERO_DIM)) return "";
for (const [vec, label] of NAMED_SI) {
if (sameDims(dims, vec)) return label;
}
const num = [];
const den = [];
for (let i = 0; i < 7; i++) {
const p = dims[i] ?? 0;
const sym = BASE_LABELS[i] ?? "";
if (Math.abs(p) < 1e-9) continue;
const ap = Math.abs(p);
const term = Math.abs(ap - 1) < 1e-9 ? sym : `${sym}^${Number(ap.toFixed(4))}`;
if (p > 0) num.push(term);
else den.push(term);
}
const left = num.length ? num.join("*") : "1";
if (!den.length) return left;
const right = den.length > 1 ? `(${den.join("*")})` : den[0] ?? "1";
return `${left}/${right}`;
}
function normalizeUnitToken(tok) {
return tok.replace(/Ω/g, "ohm").replace(/µ/g, "u").replace(/μ/g, "u").replace(/°C/g, "degC").replace(/°F/g, "degF").replace(/°/g, "deg");
}
function lookupUnit(rawName) {
const name = normalizeUnitToken(rawName.trim());
if (!name) return null;
if (BASE_UNITS[name]) return BASE_UNITS[name];
if (name.length >= 2) {
const pfx = name[0] ?? "";
const rest = name.slice(1);
const mult = SI_PREFIXES[pfx];
const base = BASE_UNITS[rest];
if (mult !== void 0 && base && !base.noPrefix) {
return { factor: mult * base.factor, dims: base.dims };
}
}
return null;
}
function tokenizeUnitExpr(raw) {
const s = normalizeUnitToken(raw);
const out = [];
let i = 0;
while (i < s.length) {
const c = s[i] ?? "";
if (/\s/.test(c)) {
i++;
continue;
}
if (/[0-9.]/.test(c)) {
const m = s.slice(i).match(/^(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/);
if (!m) return null;
out.push({ t: "num", v: m[0] });
i += m[0].length;
continue;
}
if (/[A-Za-z_]/.test(c)) {
const m = s.slice(i).match(/^[A-Za-z_][A-Za-z0-9_]*/);
if (!m) return null;
out.push({ t: "id", v: m[0] });
i += m[0].length;
continue;
}
if ("+-*/^()".includes(c)) {
out.push({ t: "op", v: c });
i++;
continue;
}
if (c === "\xD7") {
out.push({ t: "op", v: "*" });
i++;
continue;
}
if (c === "\xF7") {
out.push({ t: "op", v: "/" });
i++;
continue;
}
if (c === "\u2212" || c === "\u2013") {
out.push({ t: "op", v: "-" });
i++;
continue;
}
return null;
}
return out;
}
const FUNC_NAMES =  new Set(["sin", "cos", "tan", "sqrt", "ln", "log", "exp", "abs"]);
function evalUnitTokens(toks) {
if (!toks.length) return null;
let pos = 0;
let sawUnitOrConst = false;
const peek = () => toks[pos];
const take = () => toks[pos++];
const isFactorStart = (tk) => Boolean(tk && (tk.t === "num" || tk.t === "id" || tk.t === "op" && tk.v === "("));
const parseExpr = () => parseAdd();
const parseAdd = () => {
let left = parseMul();
if (!left) return null;
while (peek()?.t === "op" && (peek()?.v === "+" || peek()?.v === "-")) {
const op = take().v;
const right = parseMul();
if (!right) return null;
if (!sameDims(left.dims, right.dims)) {
const lName = formatDimVec(left.dims) || "scalar";
const rName = formatDimVec(right.dims) || "scalar";
throw new DimensionError(`Cannot ${op === "+" ? "add" : "subtract"} ${lName} and ${rName}`);
}
if ((left.affine || right.affine) && op === "+") {
throw new DimensionError("Cannot add affine temperature readings");
}
left = {
value: op === "+" ? left.value + right.value : left.value - right.value,
dims: left.dims
};
}
return left;
};
const parseMul = () => {
let left = parseUnary();
if (!left) return null;
while (peek()?.t === "op" && (peek()?.v === "*" || peek()?.v === "/")) {
const op = take().v;
const right = parseUnary();
if (!right) return null;
if (op === "*") {
left = { value: left.value * right.value, dims: mulDims(left.dims, right.dims, 1) };
} else {
if (right.value === 0) throw new RangeError("Division by zero");
left = { value: left.value / right.value, dims: mulDims(left.dims, right.dims, -1) };
}
}
return left;
};
const parseUnary = () => {
const pk = peek();
if (pk?.t === "op" && (pk.v === "+" || pk.v === "-")) {
const op = take().v;
const inner = parseUnary();
if (!inner) return null;
return op === "-" ? { value: -inner.value, dims: inner.dims } : inner;
}
return parseImplicit();
};
const parseImplicit = () => {
let left = parsePow();
if (!left) return null;
while (isFactorStart(peek())) {
const rhsPos = pos;
const right = parsePow();
if (!right) return null;
if (right.affine && !left.affine && sameDims(left.dims, ZERO_DIM)) {
const uDef = toks[rhsPos]?.t === "id" ? lookupUnit(toks[rhsPos].v) : null;
if (uDef && uDef.offsetK !== void 0) {
left = {
value: left.value * uDef.factor + uDef.offsetK,
dims: uDef.dims,
affine: uDef.affine
};
continue;
}
}
left = { value: left.value * right.value, dims: mulDims(left.dims, right.dims, 1) };
}
return left;
};
const parsePow = () => {
const base = parsePrimary();
if (!base) return null;
if (peek()?.t === "op" && peek()?.v === "^") {
take();
const exp = parseUnary();
if (!exp || !sameDims(exp.dims, ZERO_DIM)) {
throw new DimensionError("Exponent must be dimensionless");
}
return { value: Math.pow(base.value, exp.value), dims: powDims(base.dims, exp.value) };
}
return base;
};
const parsePrimary = () => {
const tk = peek();
if (!tk) return null;
if (tk.t === "num") {
take();
return { value: Number(tk.v), dims: ZERO_DIM };
}
if (tk.t === "id") {
take();
if (CONSTANTS[tk.v]) {
sawUnitOrConst = true;
return CONSTANTS[tk.v];
}
if (tk.v === "pi") return { value: Math.PI, dims: ZERO_DIM };
if (tk.v === "e") return { value: Math.E, dims: ZERO_DIM };
if (FUNC_NAMES.has(tk.v) && peek()?.t === "op" && peek()?.v === "(") {
take();
const arg = parseExpr();
if (!arg || peek()?.v !== ")") return null;
take();
if (!sameDims(arg.dims, ZERO_DIM) && tk.v !== "abs" && tk.v !== "sqrt") {
throw new DimensionError(`Function ${tk.v}() requires dimensionless input`);
}
if (tk.v === "sqrt") {
if (arg.value < 0) throw new RangeError("sqrt of negative number");
return { value: Math.sqrt(arg.value), dims: powDims(arg.dims, 0.5) };
}
const fnMap = {
sin: Math.sin,
cos: Math.cos,
tan: Math.tan,
ln: Math.log,
log: Math.log10,
exp: Math.exp,
abs: Math.abs
};
const fn = fnMap[tk.v];
if (!fn) return null;
return { value: fn(arg.value), dims: tk.v === "abs" ? arg.dims : ZERO_DIM };
}
const uDef = lookupUnit(tk.v);
if (!uDef) return null;
sawUnitOrConst = true;
return { value: uDef.factor, dims: uDef.dims, affine: uDef.affine };
}
if (tk.t === "op" && tk.v === "(") {
take();
const inner = parseExpr();
if (!inner || peek()?.v !== ")") return null;
take();
return inner;
}
return null;
};
const out = parseExpr();
if (!out || pos !== toks.length || !sawUnitOrConst || !Number.isFinite(out.value)) return null;
return out;
}
function tryEvaluateUnits(raw) {
const s = raw.trim();
const convM = s.match(/^([\s\S]+?)\s+(?:to|in|->)\s+([A-Za-zΩµμ°*^/0-9()._-]+)$/i);
const lhsRaw = convM ? convM[1] ?? "" : s;
const targetRaw = convM ? (convM[2] ?? "").trim() : "";
const lhsTokens = tokenizeUnitExpr(lhsRaw);
if (!lhsTokens) return null;
const hasNumOrConst = lhsTokens.some((t) => t.t === "num" || t.t === "id" && Boolean(CONSTANTS[t.v]));
if (!convM && !hasNumOrConst) return null;
try {
const qty = evalUnitTokens(lhsTokens);
if (!qty) return null;
if (convM) {
const targetTokens = tokenizeUnitExpr(targetRaw);
if (!targetTokens) return null;
const targetQty = evalUnitTokens(targetTokens);
if (!targetQty) return null;
if (!sameDims(qty.dims, targetQty.dims)) {
const lName = formatDimVec(qty.dims) || "scalar";
const rName = formatDimVec(targetQty.dims) || "scalar";
const msg = `Cannot convert ${lName} to ${rName}`;
return { ok: false, kind: "error", errorCode: "DIMENSION_MISMATCH", dimensionError: msg, formatted: `Dimension mismatch: ${msg}` };
}
const singleTargetDef = targetTokens.length === 1 && targetTokens[0]?.t === "id" ? lookupUnit(targetTokens[0].v) : null;
const numeric = singleTargetDef && singleTargetDef.offsetK !== void 0 ? (qty.value - singleTargetDef.offsetK) / singleTargetDef.factor : qty.value / targetQty.value;
const clean2 = Math.abs(numeric) < 1e-13 ? 0 : Number(numeric.toPrecision(10));
return {
ok: true,
kind: "unit",
value: clean2,
numeric: clean2,
unit: targetRaw,
formatted: `${clean2} ${targetRaw}`
};
}
const unitLabel = formatDimVec(qty.dims);
const clean = Math.abs(qty.value) < 1e-13 ? 0 : Number(qty.value.toPrecision(10));
const formatted = unitLabel ? `${clean} ${unitLabel}` : String(clean);
return {
ok: true,
kind: "unit",
value: clean,
numeric: clean,
unit: unitLabel,
formatted
};
} catch (err) {
if (err instanceof DimensionError) {
return {
ok: false,
kind: "error",
errorCode: "DIMENSION_MISMATCH",
dimensionError: err.message,
formatted: `Dimension mismatch: ${err.message}`
};
}
if (err instanceof RangeError) {
return { ok: false, kind: "error", errorCode: "MATH_ERROR", formatted: err.message };
}
return null;
}
}

Object.defineProperty(__exp, "DimensionError", { enumerable: true, get: () => DimensionError });
Object.defineProperty(__exp, "formatDimVec", { enumerable: true, get: () => formatDimVec });
Object.defineProperty(__exp, "lookupUnit", { enumerable: true, get: () => lookupUnit });
Object.defineProperty(__exp, "mulDims", { enumerable: true, get: () => mulDims });
Object.defineProperty(__exp, "powDims", { enumerable: true, get: () => powDims });
Object.defineProperty(__exp, "sameDims", { enumerable: true, get: () => sameDims });
Object.defineProperty(__exp, "tryEvaluateUnits", { enumerable: true, get: () => tryEvaluateUnits });
});
__def("cas/symbolic.ts", function(__req, __exp) {
const astNum = (v) => ({ kind: "num", v: Math.abs(v) < 1e-12 ? 0 : v });
const astSym = (name) => ({ kind: "sym", name });
const astAdd = (...args) => ({ kind: "add", args });
const astMul = (...args) => ({ kind: "mul", args });
const astPow = (base, exp) => ({ kind: "pow", base, exp });
const astCall = (fn, arg) => ({ kind: "call", fn, arg });
const ALLOWED_CALLS =  new Set(["sin", "cos", "tan", "ln", "log", "exp", "sqrt", "abs"]);
function tokenizeSym(raw) {
const s = raw.replace(/[−–]/g, "-").replace(/×/g, "*").replace(/÷/g, "/");
const out = [];
let i = 0;
while (i < s.length) {
const c = s[i] ?? "";
if (/\s/.test(c)) {
i++;
continue;
}
if (/[0-9.]/.test(c)) {
const m = s.slice(i).match(/^(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/);
if (!m) throw new SyntaxError(`Bad number near ${s.slice(i, i + 8)}`);
out.push({ t: "num", v: m[0] });
i += m[0].length;
continue;
}
if (/[A-Za-z_]/.test(c)) {
const m = s.slice(i).match(/^[A-Za-z_][A-Za-z0-9_]*/);
if (!m) throw new SyntaxError(`Bad identifier near ${s.slice(i, i + 8)}`);
const word = m[0];
if (ALLOWED_CALLS.has(word) || word === "pi" || word === "e") {
out.push({ t: "id", v: word });
} else {
out.push({ t: "id", v: word });
}
i += word.length;
continue;
}
if ("+-*/^()".includes(c)) {
out.push({ t: "op", v: c });
i++;
continue;
}
throw new SyntaxError(`Unexpected character '${c}' in symbolic expression`);
}
return out;
}
function parseSymExpr(raw) {
const toks = tokenizeSym(raw);
if (!toks.length) throw new SyntaxError("Empty symbolic expression");
let p = 0;
const peek = () => toks[p];
const take = () => toks[p++];
const canImplicitMul = (tk) => Boolean(tk && (tk.t === "id" || tk.t === "num" || tk.t === "op" && tk.v === "("));
const pAdd = () => {
const terms = [pMul()];
while (peek()?.t === "op" && (peek()?.v === "+" || peek()?.v === "-")) {
const op = take().v;
const rhs = pMul();
terms.push(op === "-" ? astMul(astNum(-1), rhs) : rhs);
}
return terms.length === 1 ? terms[0] : astAdd(...terms);
};
const pMul = () => {
const factors = [pUnary()];
while (true) {
const pk = peek();
if (pk?.t === "op" && (pk.v === "*" || pk.v === "/")) {
const op = take().v;
const rhs = pUnary();
factors.push(op === "/" ? astPow(rhs, astNum(-1)) : rhs);
} else if (canImplicitMul(pk)) {
factors.push(pPow());
} else {
break;
}
}
return factors.length === 1 ? factors[0] : astMul(...factors);
};
const pUnary = () => {
if (peek()?.t === "op" && peek()?.v === "+") {
take();
return pUnary();
}
if (peek()?.t === "op" && peek()?.v === "-") {
take();
return astMul(astNum(-1), pUnary());
}
return pPow();
};
const pPow = () => {
const base = pPrim();
if (peek()?.t === "op" && peek()?.v === "^") {
take();
return astPow(base, pUnary());
}
return base;
};
const pPrim = () => {
const tk = peek();
if (!tk) throw new SyntaxError("Unexpected end of expression");
if (tk.t === "num") {
take();
return astNum(Number(tk.v));
}
if (tk.t === "id") {
take();
if (ALLOWED_CALLS.has(tk.v) && peek()?.t === "op" && peek()?.v === "(") {
take();
const arg = pAdd();
if (peek()?.v !== ")") throw new SyntaxError("Expected closing parenthesis");
take();
return astCall(tk.v, arg);
}
return astSym(tk.v);
}
if (tk.t === "op" && tk.v === "(") {
take();
const inner = pAdd();
if (peek()?.v !== ")") throw new SyntaxError("Expected closing parenthesis");
take();
return inner;
}
throw new SyntaxError(`Unexpected token '${tk.v}'`);
};
const res = pAdd();
if (p !== toks.length) throw new SyntaxError(`Trailing token '${toks[p]?.v}'`);
return res;
}
function keyWithoutCoeff(node) {
if (node.kind === "num") return { coeff: node.v, core: "", coreAst: null };
if (node.kind === "mul") {
let coeff = 1;
const rest = [];
for (const f of node.args) {
if (f.kind === "num") coeff *= f.v;
else rest.push(f);
}
if (!rest.length) return { coeff, core: "", coreAst: null };
const coreAst = rest.length === 1 ? rest[0] : astMul(...rest);
return { coeff, core: formatAst(coreAst), coreAst };
}
return { coeff: 1, core: formatAst(node), coreAst: node };
}
function simplifyAst(node) {
if (node.kind === "num" || node.kind === "sym") return node;
if (node.kind === "call") {
const arg = simplifyAst(node.arg);
if (arg.kind === "num") {
const v = evalAst(astCall(node.fn, arg), {});
if (Number.isFinite(v) && Math.abs(v - Math.round(v)) < 1e-11) return astNum(Math.round(v));
}
return astCall(node.fn, arg);
}
if (node.kind === "pow") {
const b = simplifyAst(node.base);
const e = simplifyAst(node.exp);
if (e.kind === "num") {
if (Math.abs(e.v) < 1e-12) return astNum(1);
if (Math.abs(e.v - 1) < 1e-12) return b;
if (b.kind === "num") {
if (b.v === 0 && e.v < 0) throw new RangeError("Division by zero");
return astNum(Math.pow(b.v, e.v));
}
if (b.kind === "pow" && b.exp.kind === "num") {
return simplifyAst(astPow(b.base, astNum(b.exp.v * e.v)));
}
}
return astPow(b, e);
}
if (node.kind === "mul") {
const flat = [];
const pushFactor = (n) => {
const s = simplifyAst(n);
if (s.kind === "mul") flat.push(...s.args);
else flat.push(s);
};
for (const a of node.args) pushFactor(a);
let coeff = 1;
const powers =  new Map();
const others = [];
for (const f of flat) {
if (f.kind === "num") {
coeff *= f.v;
if (Math.abs(coeff) < 1e-12) return astNum(0);
} else if (f.kind === "sym" || f.kind === "pow" && f.exp.kind === "num") {
const base = f.kind === "sym" ? f : f.base;
const exp = f.kind === "sym" ? 1 : f.exp.v;
const bk = formatAst(base);
const cur = powers.get(bk);
if (cur) cur.exp += exp;
else powers.set(bk, { base, exp });
} else {
others.push(f);
}
}
const rebuilt = [];
const entries = [...powers.values()].sort((a, b) => formatAst(a.base).localeCompare(formatAst(b.base)));
for (const { base, exp } of entries) {
if (Math.abs(exp) < 1e-12) continue;
rebuilt.push(Math.abs(exp - 1) < 1e-12 ? base : astPow(base, astNum(exp)));
}
rebuilt.push(...others);
if (!rebuilt.length) return astNum(coeff);
if (Math.abs(coeff - 1) < 1e-12) {
return rebuilt.length === 1 ? rebuilt[0] : astMul(...rebuilt);
}
return astMul(astNum(coeff), ...rebuilt);
}
const flatTerms = [];
for (const a of node.args) {
const s = simplifyAst(a);
if (s.kind === "add") flatTerms.push(...s.args);
else flatTerms.push(s);
}
let constSum = 0;
const groups =  new Map();
for (const t of flatTerms) {
const { coeff, core, coreAst } = keyWithoutCoeff(t);
if (!coreAst) {
constSum += coeff;
} else {
const cur = groups.get(core);
if (cur) cur.coeff += coeff;
else groups.set(core, { coeff, coreAst });
}
}
const outTerms = [];
const ordered = [...groups.values()].filter((g) => Math.abs(g.coeff) > 1e-11).sort((a, b) => {
const deg = (n) => n.kind === "pow" && n.exp.kind === "num" ? n.exp.v : n.kind === "sym" ? 1 : 0;
const dDiff = deg(b.coreAst) - deg(a.coreAst);
return dDiff !== 0 ? dDiff : formatAst(a.coreAst).localeCompare(formatAst(b.coreAst));
});
for (const g of ordered) {
outTerms.push(Math.abs(g.coeff - 1) < 1e-11 ? g.coreAst : simplifyAst(astMul(astNum(g.coeff), g.coreAst)));
}
if (Math.abs(constSum) > 1e-11) outTerms.push(astNum(constSum));
if (!outTerms.length) return astNum(0);
return outTerms.length === 1 ? outTerms[0] : astAdd(...outTerms);
}
function mulExpandedPair(a, b) {
const aTerms = a.kind === "add" ? a.args : [a];
const bTerms = b.kind === "add" ? b.args : [b];
const prod = [];
for (const x of aTerms) {
for (const y of bTerms) {
prod.push(simplifyAst(astMul(x, y)));
}
}
return simplifyAst(astAdd(...prod));
}
function expandAst(node) {
const s = simplifyAst(node);
if (s.kind === "num" || s.kind === "sym") return s;
if (s.kind === "call") return simplifyAst(astCall(s.fn, expandAst(s.arg)));
if (s.kind === "add") return simplifyAst(astAdd(...s.args.map(expandAst)));
if (s.kind === "pow") {
const b = expandAst(s.base);
const e = expandAst(s.exp);
if (e.kind === "num" && Number.isInteger(e.v) && e.v >= 0 && e.v <= 12 && (b.kind === "add" || b.kind === "mul")) {
if (e.v === 0) return astNum(1);
let acc2 = astNum(1);
for (let i = 0; i < e.v; i++) acc2 = mulExpandedPair(acc2, b);
return acc2;
}
return simplifyAst(astPow(b, e));
}
let acc = astNum(1);
for (const factor of s.args) {
acc = mulExpandedPair(acc, expandAst(factor));
}
return acc;
}
function diffAst(node, v) {
const s = simplifyAst(node);
if (s.kind === "num") return astNum(0);
if (s.kind === "sym") return astNum(s.name === v ? 1 : 0);
if (s.kind === "add") return simplifyAst(astAdd(...s.args.map((a) => diffAst(a, v))));
if (s.kind === "mul") {
if (s.args.length === 2) {
const a = s.args[0];
const b = s.args[1];
return simplifyAst(astAdd(astMul(diffAst(a, v), b), astMul(a, diffAst(b, v))));
}
const first = s.args[0];
const rest = astMul(...s.args.slice(1));
return simplifyAst(astAdd(astMul(diffAst(first, v), rest), astMul(first, diffAst(rest, v))));
}
if (s.kind === "pow") {
const { base, exp } = s;
if (exp.kind === "num") {
return simplifyAst(astMul(astNum(exp.v), astPow(base, astNum(exp.v - 1)), diffAst(base, v)));
}
if (base.kind === "num") {
return simplifyAst(astMul(s, astCall("ln", base), diffAst(exp, v)));
}
return simplifyAst(astMul(
s,
astAdd(
astMul(diffAst(exp, v), astCall("ln", base)),
astMul(exp, diffAst(base, v), astPow(base, astNum(-1)))
)
));
}
const u = s.arg;
const du = diffAst(u, v);
if (s.fn === "sin") return simplifyAst(astMul(astCall("cos", u), du));
if (s.fn === "cos") return simplifyAst(astMul(astNum(-1), astCall("sin", u), du));
if (s.fn === "tan") return simplifyAst(astMul(astPow(astCall("cos", u), astNum(-2)), du));
if (s.fn === "exp") return simplifyAst(astMul(s, du));
if (s.fn === "ln") return simplifyAst(astMul(astPow(u, astNum(-1)), du));
if (s.fn === "log") return simplifyAst(astMul(astPow(astMul(u, astNum(Math.LN10)), astNum(-1)), du));
if (s.fn === "sqrt") return simplifyAst(astMul(astNum(0.5), astPow(s, astNum(-1)), du));
return simplifyAst(astMul(u, astPow(s, astNum(-1)), du));
}
function extractLinearCoeff(arg, v) {
const s = expandAst(arg);
const terms = s.kind === "add" ? s.args : [s];
let a = 0;
let b = 0;
for (const t of terms) {
if (t.kind === "num") {
b += t.v;
continue;
}
if (t.kind === "sym") {
if (t.name !== v) return null;
a += 1;
continue;
}
if (t.kind === "mul" && t.args.length === 2 && t.args[0]?.kind === "num" && t.args[1]?.kind === "sym" && t.args[1].name === v) {
a += t.args[0].v;
continue;
}
return null;
}
return a === 0 ? null : { a, b };
}
function integrateAst(node, v) {
const s = expandAst(node);
if (s.kind === "num") return simplifyAst(astMul(s, astSym(v)));
if (s.kind === "sym") {
return s.name === v ? simplifyAst(astMul(astNum(0.5), astPow(astSym(v), astNum(2)))) : simplifyAst(astMul(s, astSym(v)));
}
if (s.kind === "add") return simplifyAst(astAdd(...s.args.map((t) => integrateAst(t, v))));
if (s.kind === "pow" && s.base.kind === "sym" && s.base.name === v && s.exp.kind === "num") {
if (Math.abs(s.exp.v + 1) < 1e-11) return astCall("ln", astCall("abs", astSym(v)));
const np = s.exp.v + 1;
return simplifyAst(astMul(astNum(1 / np), astPow(astSym(v), astNum(np))));
}
if (s.kind === "mul") {
const consts = [];
const dep = [];
for (const f of s.args) {
if (!dependsOn(f, v)) consts.push(f);
else dep.push(f);
}
if (!dep.length) return simplifyAst(astMul(...consts, astSym(v)));
if (dep.length === 1) return simplifyAst(astMul(...consts, integrateAst(dep[0], v)));
}
if (s.kind === "call") {
const lin = extractLinearCoeff(s.arg, v);
if (lin) {
if (s.fn === "sin") return simplifyAst(astMul(astNum(-1 / lin.a), astCall("cos", s.arg)));
if (s.fn === "cos") return simplifyAst(astMul(astNum(1 / lin.a), astCall("sin", s.arg)));
if (s.fn === "exp") return simplifyAst(astMul(astNum(1 / lin.a), astCall("exp", s.arg)));
}
}
throw new Error("Symbolic antiderivative supports polynomials, 1/x, sin, cos, and exp linear forms");
}
function dependsOn(node, v) {
if (node.kind === "num") return false;
if (node.kind === "sym") return node.name === v;
if (node.kind === "call") return dependsOn(node.arg, v);
if (node.kind === "pow") return dependsOn(node.base, v) || dependsOn(node.exp, v);
return node.args.some((a) => dependsOn(a, v));
}
function evalAst(node, env) {
if (node.kind === "num") return node.v;
if (node.kind === "sym") {
if (node.name === "pi") return Math.PI;
if (node.name === "e") return Math.E;
if (env[node.name] !== void 0) return env[node.name];
throw new ReferenceError(`Unbound symbol '${node.name}'`);
}
if (node.kind === "add") return node.args.reduce((s, a) => s + evalAst(a, env), 0);
if (node.kind === "mul") return node.args.reduce((p, a) => p * evalAst(a, env), 1);
if (node.kind === "pow") return Math.pow(evalAst(node.base, env), evalAst(node.exp, env));
const x = evalAst(node.arg, env);
switch (node.fn) {
case "sin":
return Math.sin(x);
case "cos":
return Math.cos(x);
case "tan":
return Math.tan(x);
case "ln":
return Math.log(x);
case "log":
return Math.log10(x);
case "exp":
return Math.exp(x);
case "sqrt":
return Math.sqrt(x);
case "abs":
return Math.abs(x);
default:
return NaN;
}
}
const GL_NODES = [
-0.9894009349916499,
-0.9445750230732326,
-0.8656312023878318,
-0.755404408355003,
-0.6178762444026438,
-0.4580167776572274,
-0.2816035507792589,
-0.0950125098376374,
0.0950125098376374,
0.2816035507792589,
0.4580167776572274,
0.6178762444026438,
0.755404408355003,
0.8656312023878318,
0.9445750230732326,
0.9894009349916499
];
const GL_WEIGHTS = [
0.0271524594117541,
0.0622535239386479,
0.0951585116824928,
0.1246289712555339,
0.1495959888165767,
0.1691565193950025,
0.1826034150449236,
0.1894506104550685,
0.1894506104550685,
0.1826034150449236,
0.1691565193950025,
0.1495959888165767,
0.1246289712555339,
0.0951585116824928,
0.0622535239386479,
0.0271524594117541
];
function definiteIntegrateAst(node, v, a, b) {
const panels = 8;
const h = (b - a) / panels;
let total = 0;
for (let p = 0; p < panels; p++) {
const x0 = a + p * h;
const x1 = x0 + h;
const mid = 0.5 * (x0 + x1);
const half = 0.5 * h;
let seg = 0;
for (let i = 0; i < 16; i++) {
seg += GL_WEIGHTS[i] * evalAst(node, { [v]: mid + half * GL_NODES[i] });
}
total += seg * half;
}
return Math.abs(total) < 1e-12 ? 0 : Number(total.toPrecision(11));
}
function extractPolyCoeffs(node, v) {
const s = expandAst(node);
const terms = s.kind === "add" ? s.args : [s];
let c0 = 0;
let c1 = 0;
let c2 = 0;
for (const t of terms) {
if (t.kind === "num") {
c0 += t.v;
continue;
}
if (t.kind === "sym" && t.name === v) {
c1 += 1;
continue;
}
if (t.kind === "pow" && t.base.kind === "sym" && t.base.name === v && t.exp.kind === "num" && t.exp.v === 2) {
c2 += 1;
continue;
}
if (t.kind === "mul" && t.args.length === 2 && t.args[0]?.kind === "num") {
const k = t.args[0].v;
const rhs = t.args[1];
if (rhs.kind === "sym" && rhs.name === v) {
c1 += k;
continue;
}
if (rhs.kind === "pow" && rhs.base.kind === "sym" && rhs.base.name === v && rhs.exp.kind === "num" && rhs.exp.v === 2) {
c2 += k;
continue;
}
}
return null;
}
return [c2, c1, c0];
}
function solveEquation(exprText, v) {
const parts = exprText.split("=");
if (parts.length > 2) throw new SyntaxError('Equation may contain at most one "="');
const diffExpr = parts.length === 2 ? `(${parts[0]}) - (${parts[1]})` : parts[0];
const ast = simplifyAst(parseSymExpr(diffExpr));
const poly = extractPolyCoeffs(ast, v);
if (poly) {
const [a, b, c] = poly;
if (Math.abs(a) < 1e-12) {
if (Math.abs(b) < 1e-12) return [];
return [Number((-c / b).toPrecision(10))];
}
const disc = b * b - 4 * a * c;
if (disc < -1e-12) return [];
if (Math.abs(disc) <= 1e-12) return [Number((-b / (2 * a)).toPrecision(10))];
const sq = Math.sqrt(disc);
return [(-b - sq) / (2 * a), (-b + sq) / (2 * a)].map((r) => Math.abs(r) < 1e-12 ? 0 : Number(r.toPrecision(10))).sort((x, y) => x - y);
}
const dAst = diffAst(ast, v);
const f = (x) => {
try {
return evalAst(ast, { [v]: x });
} catch {
return NaN;
}
};
const df = (x) => {
try {
return evalAst(dAst, { [v]: x });
} catch {
return NaN;
}
};
const roots = [];
const step = 0.25;
for (let x = -100; x < 100; x += step) {
const y0 = f(x);
const y1 = f(x + step);
if (!Number.isFinite(y0) || !Number.isFinite(y1)) continue;
if (Math.abs(y0) < 1e-10) {
roots.push(x);
continue;
}
if (y0 * y1 > 0) continue;
let lo = x;
let hi = x + step;
let r = 0.5 * (lo + hi);
for (let it = 0; it < 40; it++) {
const yr = f(r);
const dyr = df(r);
const cand = Number.isFinite(dyr) && Math.abs(dyr) > 1e-12 ? r - yr / dyr : NaN;
if (Number.isFinite(cand) && cand > lo && cand < hi) r = cand;
else r = 0.5 * (lo + hi);
const vLo = f(lo);
const vR = f(r);
if (Math.abs(vR) < 1e-11) break;
if (vLo * vR <= 0) hi = r;
else lo = r;
}
const clean = Math.abs(r) < 1e-11 ? 0 : Number(r.toPrecision(9));
if (!roots.some((prev) => Math.abs(prev - clean) < 1e-5)) roots.push(clean);
}
return roots.sort((x, y) => x - y);
}
function fmtCoeffNum(n) {
const r = Math.abs(n - Math.round(n)) < 1e-10 ? Math.round(n) : Number(n.toPrecision(8));
return String(r);
}
function formatAst(node) {
if (node.kind === "num") return fmtCoeffNum(node.v);
if (node.kind === "sym") return node.name;
if (node.kind === "call") return `${node.fn}(${formatAst(node.arg)})`;
if (node.kind === "pow") {
const bStr = node.base.kind === "add" || node.base.kind === "mul" ? `(${formatAst(node.base)})` : formatAst(node.base);
if (node.exp.kind === "num" && node.exp.v === -1) return `1/${bStr}`;
const eStr = node.exp.kind === "add" || node.exp.kind === "mul" || node.exp.kind === "num" && node.exp.v < 0 ? `(${formatAst(node.exp)})` : formatAst(node.exp);
return `${bStr}^${eStr}`;
}
if (node.kind === "mul") {
let leadNeg = false;
const nums = [];
const rest = [];
for (const f of node.args) {
if (f.kind === "num") nums.push(f.v);
else rest.push(f);
}
const k = nums.reduce((a, b) => a * b, 1);
if (!rest.length) return fmtCoeffNum(k);
let coeffStr = "";
if (Math.abs(k + 1) < 1e-11) leadNeg = true;
else if (Math.abs(k - 1) > 1e-11) coeffStr = fmtCoeffNum(k);
const parts = rest.map((r) => r.kind === "add" ? `(${formatAst(r)})` : formatAst(r));
const body = (coeffStr ? [coeffStr, ...parts] : parts).join(coeffStr && /^[A-Za-z(]/.test(parts[0] ?? "") ? "" : "*");
return leadNeg ? `-${body}` : body;
}
const out = [];
node.args.forEach((t, idx) => {
const raw = formatAst(t);
if (idx === 0) out.push(raw);
else if (raw.startsWith("-")) out.push(`- ${raw.slice(1)}`);
else out.push(`+ ${raw}`);
});
return out.join(" ");
}
function splitTopLevelCommas(s) {
const out = [];
let depth = 0;
let start = 0;
for (let i = 0; i < s.length; i++) {
const c = s[i];
if (c === "(" || c === "[") depth++;
else if (c === ")" || c === "]") depth--;
else if (c === "," && depth === 0) {
out.push(s.slice(start, i).trim());
start = i + 1;
}
}
out.push(s.slice(start).trim());
return out.filter(Boolean);
}
function tryEvaluateSymbolic(raw) {
const m = raw.trim().match(/^(diff|integrate|expand|simplify|solve)\s*\(([\s\S]+)\)$/i);
if (!m) return null;
const cmd = (m[1] ?? "").toLowerCase();
const args = splitTopLevelCommas(m[2] ?? "");
try {
if (cmd === "expand" || cmd === "simplify") {
const ast = parseSymExpr(args[0] ?? "");
const out = cmd === "expand" ? expandAst(ast) : simplifyAst(ast);
return { ok: true, kind: "symbolic", formatted: formatAst(out) };
}
if (cmd === "diff") {
const ast = parseSymExpr(args[0] ?? "");
const v = (args[1] ?? "x").trim();
const out = diffAst(ast, v);
return { ok: true, kind: "symbolic", formatted: formatAst(out) };
}
if (cmd === "integrate") {
const ast = parseSymExpr(args[0] ?? "");
const v = (args[1] ?? "x").trim();
if (args.length >= 4) {
const a = evalAst(parseSymExpr(args[2] ?? "0"), {});
const b = evalAst(parseSymExpr(args[3] ?? "0"), {});
const val = definiteIntegrateAst(ast, v, a, b);
return { ok: true, kind: "symbolic", value: val, numeric: val, formatted: String(val) };
}
const anti = integrateAst(ast, v);
return { ok: true, kind: "symbolic", formatted: `${formatAst(anti)} + C` };
}
if (cmd === "solve") {
const v = (args[1] ?? "x").trim();
const roots = solveEquation(args[0] ?? "", v);
if (!roots.length) return { ok: true, kind: "symbolic", formatted: "No real solutions" };
return { ok: true, kind: "symbolic", formatted: `${v} = ${roots.join(", ")}` };
}
} catch (err) {
return {
ok: false,
kind: "error",
errorCode: "SYMBOLIC_ERROR",
formatted: err instanceof Error ? err.message : "Symbolic error"
};
}
return null;
}

Object.defineProperty(__exp, "definiteIntegrateAst", { enumerable: true, get: () => definiteIntegrateAst });
Object.defineProperty(__exp, "diffAst", { enumerable: true, get: () => diffAst });
Object.defineProperty(__exp, "evalAst", { enumerable: true, get: () => evalAst });
Object.defineProperty(__exp, "expandAst", { enumerable: true, get: () => expandAst });
Object.defineProperty(__exp, "formatAst", { enumerable: true, get: () => formatAst });
Object.defineProperty(__exp, "integrateAst", { enumerable: true, get: () => integrateAst });
Object.defineProperty(__exp, "parseSymExpr", { enumerable: true, get: () => parseSymExpr });
Object.defineProperty(__exp, "simplifyAst", { enumerable: true, get: () => simplifyAst });
Object.defineProperty(__exp, "solveEquation", { enumerable: true, get: () => solveEquation });
Object.defineProperty(__exp, "tryEvaluateSymbolic", { enumerable: true, get: () => tryEvaluateSymbolic });
});
__def("cas/matrix.ts", function(__req, __exp) {
const { rat, ratAdd, ratDiv, ratMul, ratSub, ratToNumber, ratToString, ratFromString } = __req("cas/rational.ts");
function cloneMat(m) {
return m.map((row) => row.map((v) => ({ n: v.n, d: v.d })));
}
function parseMatrixLiteral(raw) {
const s = raw.trim();
if (!s.startsWith("[[") || !s.endsWith("]]")) {
throw new SyntaxError("Matrix literal must use [[...],[...]] syntax");
}
let i = 1;
const rows = [];
const skipWs = () => {
while (i < s.length - 1 && /\s/.test(s[i] ?? "")) i++;
};
while (i < s.length - 1) {
skipWs();
if (s[i] !== "[") throw new SyntaxError('Expected "[" for matrix row');
i++;
const row = [];
while (i < s.length - 1) {
skipWs();
if (s[i] === "]") {
i++;
break;
}
const start = i;
while (i < s.length - 1 && s[i] !== "," && s[i] !== "]") i++;
const cell = s.slice(start, i).trim();
if (!cell) throw new SyntaxError("Empty matrix cell");
const frac = cell.split("/");
if (frac.length === 2) {
row.push(ratDiv(ratFromString(frac[0] ?? ""), ratFromString(frac[1] ?? "")));
} else if (frac.length === 1) {
row.push(ratFromString(cell));
} else {
throw new SyntaxError(`Invalid matrix entry: ${cell}`);
}
skipWs();
if (s[i] === ",") i++;
}
if (!row.length) throw new SyntaxError("Empty matrix row");
rows.push(row);
skipWs();
if (s[i] === ",") i++;
else break;
}
skipWs();
if (i !== s.length - 1 || !rows.length) throw new SyntaxError("Malformed matrix literal");
const cols = rows[0]?.length ?? 0;
for (const r of rows) {
if (r.length !== cols) throw new RangeError("Matrix rows must have equal length");
}
return rows;
}
function formatMatrix(m) {
return "[" + m.map((row) => "[" + row.map(ratToString).join(", ") + "]").join(", ") + "]";
}
function matTranspose(m) {
const rows = m.length;
const cols = m[0]?.length ?? 0;
const out = [];
for (let c = 0; c < cols; c++) {
const nr = [];
for (let r = 0; r < rows; r++) {
nr.push(m[r]?.[c] ?? rat(0n));
}
out.push(nr);
}
return out;
}
function matTrace(m) {
const n = m.length;
if (!n || (m[0]?.length ?? 0) !== n) throw new RangeError("Trace requires a square matrix");
let sum = rat(0n);
for (let i = 0; i < n; i++) sum = ratAdd(sum, m[i]?.[i] ?? rat(0n));
return sum;
}
function matAdd(a, b, sign = 1) {
if (a.length !== b.length || (a[0]?.length ?? 0) !== (b[0]?.length ?? 0)) {
throw new RangeError("Matrix dimensions do not match");
}
return a.map((row, r) => row.map((v, c) => (sign === 1 ? ratAdd : ratSub)(v, b[r]?.[c] ?? rat(0n))));
}
function matMul(a, b) {
const rows = a.length;
const inner = a[0]?.length ?? 0;
const cols = b[0]?.length ?? 0;
if (!rows || !cols || b.length !== inner) throw new RangeError("Incompatible matrix multiplication dimensions");
const out = [];
for (let r = 0; r < rows; r++) {
const rowOut = [];
for (let c = 0; c < cols; c++) {
let acc = rat(0n);
for (let k = 0; k < inner; k++) {
acc = ratAdd(acc, ratMul(a[r]?.[k] ?? rat(0n), b[k]?.[c] ?? rat(0n)));
}
rowOut.push(acc);
}
out.push(rowOut);
}
return out;
}
function matDet(m) {
const n = m.length;
if (!n || (m[0]?.length ?? 0) !== n) throw new RangeError("Determinant requires a square matrix");
if (n > 8) throw new RangeError("Matrix size limit is 8x8");
const a = cloneMat(m);
let det = rat(1n);
for (let col = 0; col < n; col++) {
let pivot = -1;
for (let r = col; r < n; r++) {
if ((a[r]?.[col]?.n ?? 0n) !== 0n) {
pivot = r;
break;
}
}
if (pivot < 0) return rat(0n);
if (pivot !== col) {
const tmp = a[col];
a[col] = a[pivot];
a[pivot] = tmp;
det = ratMul(det, rat(-1n));
}
const pv = a[col][col];
det = ratMul(det, pv);
for (let r = col + 1; r < n; r++) {
const target = a[r][col];
if (target.n === 0n) continue;
const factor = ratDiv(target, pv);
for (let c = col; c < n; c++) {
a[r][c] = ratSub(a[r][c], ratMul(factor, a[col][c]));
}
}
}
return det;
}
function matInv(m) {
const n = m.length;
if (!n || (m[0]?.length ?? 0) !== n) throw new RangeError("Inverse requires a square matrix");
if (n > 8) throw new RangeError("Matrix size limit is 8x8");
const aug = cloneMat(m).map((row, r) => [
...row,
...Array.from({ length: n }, (_, c) => r === c ? rat(1n) : rat(0n))
]);
for (let col = 0; col < n; col++) {
let pivot = -1;
for (let r = col; r < n; r++) {
if ((aug[r]?.[col]?.n ?? 0n) !== 0n) {
pivot = r;
break;
}
}
if (pivot < 0) throw new RangeError("Matrix is singular (det = 0)");
if (pivot !== col) {
const tmp = aug[col];
aug[col] = aug[pivot];
aug[pivot] = tmp;
}
const pv = aug[col][col];
for (let c = 0; c < 2 * n; c++) {
aug[col][c] = ratDiv(aug[col][c], pv);
}
for (let r = 0; r < n; r++) {
if (r === col) continue;
const factor = aug[r][col];
if (factor.n === 0n) continue;
for (let c = 0; c < 2 * n; c++) {
aug[r][c] = ratSub(aug[r][c], ratMul(factor, aug[col][c]));
}
}
}
return aug.map((row) => row.slice(n));
}
function evalMatrixCommand(raw) {
const s = raw.trim();
const cmdM = s.match(/^(det|inv|transpose|trace)\s*\(([\s\S]+)\)$/i);
if (cmdM) {
const fn = (cmdM[1] ?? "").toLowerCase();
const m = parseMatrixLiteral(cmdM[2] ?? "");
if (fn === "det") {
const d = matDet(m);
return { ok: true, formatted: ratToString(d), numeric: ratToNumber(d) };
}
if (fn === "trace") {
const tr = matTrace(m);
return { ok: true, formatted: ratToString(tr), numeric: ratToNumber(tr) };
}
if (fn === "transpose") return { ok: true, formatted: formatMatrix(matTranspose(m)) };
return { ok: true, formatted: formatMatrix(matInv(m)) };
}
const matMulM = s.match(/^matmul\s*\(\s*(\[\[[\s\S]*?\]\])\s*,\s*(\[\[[\s\S]*?\]\])\s*\)$/i);
if (matMulM) {
return { ok: true, formatted: formatMatrix(matMul(parseMatrixLiteral(matMulM[1] ?? ""), parseMatrixLiteral(matMulM[2] ?? ""))) };
}
const binM = s.match(/^(\[\[[\s\S]*?\]\])\s*(\*|\+|\-)\s*(\[\[[\s\S]*?\]\])$/);
if (binM) {
const a = parseMatrixLiteral(binM[1] ?? "");
const op = binM[2];
const b = parseMatrixLiteral(binM[3] ?? "");
if (op === "*") return { ok: true, formatted: formatMatrix(matMul(a, b)) };
return { ok: true, formatted: formatMatrix(matAdd(a, b, op === "-" ? -1 : 1)) };
}
return null;
}

Object.defineProperty(__exp, "evalMatrixCommand", { enumerable: true, get: () => evalMatrixCommand });
Object.defineProperty(__exp, "formatMatrix", { enumerable: true, get: () => formatMatrix });
Object.defineProperty(__exp, "matAdd", { enumerable: true, get: () => matAdd });
Object.defineProperty(__exp, "matDet", { enumerable: true, get: () => matDet });
Object.defineProperty(__exp, "matInv", { enumerable: true, get: () => matInv });
Object.defineProperty(__exp, "matMul", { enumerable: true, get: () => matMul });
Object.defineProperty(__exp, "matTrace", { enumerable: true, get: () => matTrace });
Object.defineProperty(__exp, "matTranspose", { enumerable: true, get: () => matTranspose });
Object.defineProperty(__exp, "parseMatrixLiteral", { enumerable: true, get: () => parseMatrixLiteral });
});
__def("cas/index.ts", function(__req, __exp) {
const { rat, ratFromString, ratAdd, ratSub, ratMul, ratDiv, ratNeg, ratPow, ratEq, ratToNumber, ratToString, formatRationalDisplay, bigintGcd, bigintLcm, ratFactorial, ratChoose } = __req("cas/rational.ts");
const { tryEvaluateUnits, formatDimVec, mulDims, sameDims } = __req("cas/units.ts");
const { parseSymExpr, evalAst, simplifyAst, expandAst, diffAst, integrateAst, definiteIntegrateAst, solveEquation, formatAst, tryEvaluateSymbolic } = __req("cas/symbolic.ts");
const { evalMatrixCommand } = __req("cas/matrix.ts");
function fail(errorCode, formatted) {
return { ok: false, kind: "error", errorCode, formatted };
}
function normalizeArith(raw) {
return String(raw || "").trim().replace(/÷/g, "/").replace(/[−–]/g, "-").replace(/×/g, "*").replace(/(\d|\))\s*[xX]\s*(?=[+\-]?\d|\(|\.)/g, "$1*");
}
function tryEvaluateExactRational(exprRaw) {
const expr = normalizeArith(exprRaw);
if (!expr) return null;
if (/[A-Za-z_%]/.test(expr.replace(/gcd|lcm|ncr/gi, "").replace(/[eE][+-]?\d+/g, ""))) {
if (!/^(?:gcd|lcm|ncr)\s*\(/i.test(expr)) return null;
}
let i = 0;
const n = expr.length;
const skipWs = () => {
while (i < n && /\s/.test(expr[i] ?? "")) i++;
};
const parseExpr = () => parseAdd();
const parseAdd = () => {
let left = parseMul();
skipWs();
while (i < n && (expr[i] === "+" || expr[i] === "-")) {
const op = expr[i++];
const right = parseMul();
left = op === "+" ? ratAdd(left, right) : ratSub(left, right);
skipWs();
}
return left;
};
const parseMul = () => {
let left = parseUnary();
skipWs();
while (i < n && (expr[i] === "*" || expr[i] === "/")) {
const op = expr[i++];
const right = parseUnary();
left = op === "*" ? ratMul(left, right) : ratDiv(left, right);
skipWs();
}
return left;
};
const parseUnary = () => {
skipWs();
if (expr[i] === "+") {
i++;
return parseUnary();
}
if (expr[i] === "-") {
i++;
return ratNeg(parseUnary());
}
return parsePow();
};
const parsePow = () => {
const base = parsePostfix();
skipWs();
if (expr[i] === "^") {
i++;
const exp = parseUnary();
if (exp.d !== 1n) throw new RangeError("Fractional exponent requires float evaluator");
return ratPow(base, Number(exp.n));
}
return base;
};
const parsePostfix = () => {
let val = parsePrimary();
skipWs();
while (expr[i] === "!") {
i++;
if (val.d !== 1n || val.n < 0n || val.n > 50n) {
throw new RangeError("Factorial domain is integer 0..50");
}
val = rat(ratFactorial(Number(val.n)), 1n);
skipWs();
}
return val;
};
const parsePrimary = () => {
skipWs();
if (expr[i] === "(") {
i++;
const inner = parseExpr();
skipWs();
if (expr[i] !== ")") throw new SyntaxError("Expected closing parenthesis");
i++;
return inner;
}
const rest = expr.slice(i);
const fnM = rest.match(/^(gcd|lcm|ncr)\s*\(/i);
if (fnM) {
const fn = (fnM[1] ?? "").toLowerCase();
i += fnM[0].length;
const a = parseExpr();
skipWs();
if (expr[i] !== ",") throw new SyntaxError("Expected comma argument");
i++;
const b = parseExpr();
skipWs();
if (expr[i] !== ")") throw new SyntaxError("Expected closing parenthesis");
i++;
if (a.d !== 1n || b.d !== 1n) throw new RangeError(`${fn} requires integers`);
if (fn === "gcd") return rat(bigintGcd(a.n, b.n), 1n);
if (fn === "lcm") return rat(bigintLcm(a.n, b.n), 1n);
return rat(ratChoose(Number(a.n), Number(b.n)), 1n);
}
const numM = rest.match(/^(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/);
if (numM) {
i += numM[0].length;
return ratFromString(numM[0]);
}
throw new SyntaxError("Unexpected token");
};
try {
const val = parseExpr();
skipWs();
if (i !== n) return null;
const disp = formatRationalDisplay(val);
return {
ok: true,
kind: "rational",
formatted: disp.formatted,
exact: disp.exact,
numeric: disp.numeric,
value: disp.numeric
};
} catch (err) {
if (err instanceof RangeError) {
if (err.message.includes("Division by zero")) return fail("DIV_ZERO", "Division by zero");
if (err.message.includes("Factorial") || err.message.includes("nCr")) return fail("DOMAIN_ERROR", err.message);
return null;
}
return null;
}
}
function tryEvaluateFloat(exprRaw) {
const expr = normalizeArith(exprRaw);
const toks = [];
let i = 0;
while (i < expr.length) {
const c = expr[i] ?? "";
if (/\s/.test(c)) {
i++;
continue;
}
if (/[0-9.]/.test(c)) {
const m = expr.slice(i).match(/^(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/);
if (!m) return null;
toks.push({ t: "n", v: m[0] });
i += m[0].length;
continue;
}
if (/[A-Za-z_]/.test(c)) {
const m = expr.slice(i).match(/^[A-Za-z_][A-Za-z0-9_]*/);
if (!m) return null;
toks.push({ t: "id", v: m[0] });
i += m[0].length;
continue;
}
if ("+-*/^%()".includes(c)) {
toks.push({ t: "op", v: c });
i++;
continue;
}
return null;
}
if (!toks.length) return null;
let p = 0;
const peek = () => toks[p];
const take = () => toks[p++];
const pPrim = () => {
const tk = peek();
if (!tk) return NaN;
if (tk.t === "n") {
take();
return Number(tk.v);
}
if (tk.t === "id") {
take();
if (tk.v === "pi") return Math.PI;
if (tk.v === "e") return Math.E;
if (peek()?.v === "(") {
take();
const x = pAdd();
if (take()?.v !== ")") return NaN;
const fns = {
sin: Math.sin,
cos: Math.cos,
tan: Math.tan,
ln: Math.log,
log: Math.log10,
exp: Math.exp,
sqrt: Math.sqrt,
abs: Math.abs
};
const fn = fns[tk.v];
return fn ? fn(x) : NaN;
}
return NaN;
}
if (tk.t === "op" && tk.v === "(") {
take();
const v = pAdd();
return take()?.v === ")" ? v : NaN;
}
return NaN;
};
const pPow = () => {
const b = pPrim();
if (peek()?.v === "^") {
take();
return Math.pow(b, pUn());
}
return b;
};
const pUn = () => {
if (peek()?.v === "+") {
take();
return pUn();
}
if (peek()?.v === "-") {
take();
return -pUn();
}
return pPow();
};
const pMul = () => {
let v = pUn();
while (peek()?.v === "*" || peek()?.v === "/" || peek()?.v === "%") {
const op = take().v;
const r = pUn();
v = op === "*" ? v * r : op === "/" ? r === 0 ? NaN : v / r : r === 0 ? NaN : v % r;
}
return v;
};
const pAdd = () => {
let v = pMul();
while (peek()?.v === "+" || peek()?.v === "-") {
const op = take().v;
v = op === "+" ? v + pMul() : v - pMul();
}
return v;
};
const out = pAdd();
if (p !== toks.length || !Number.isFinite(out)) return null;
const clean = Math.abs(out) < 1e-13 ? 0 : Number(out.toPrecision(12));
if (!Number.isFinite(clean)) return null;
return { ok: true, kind: "numeric", value: clean, numeric: clean, formatted: String(clean) };
}
function evaluateCasExpression(raw, opts = {}) {
const s = String(raw || "").trim();
if (!s) return fail("EMPTY", "Empty expression");
if (opts.requireOperator) {
const hasTrigger = /[+\-*/^%xX×÷!()]|\b(?:to|in)\b|^(?:diff|integrate|expand|simplify|solve|det|inv|transpose|trace|matmul|gcd|lcm|ncr)\s*\(|\[\[/.test(s);
if (!hasTrigger) return fail("NO_OP", "");
}
const sym = tryEvaluateSymbolic(s);
if (sym) return sym;
try {
const mat = evalMatrixCommand(s);
if (mat) {
return { ok: true, kind: "matrix", formatted: mat.formatted, value: mat.numeric, numeric: mat.numeric };
}
} catch (err) {
return fail("MATRIX_ERROR", err instanceof Error ? err.message : "Matrix error");
}
const exact = tryEvaluateExactRational(s);
if (exact) return exact;
const unitRes = tryEvaluateUnits(s);
if (unitRes) return unitRes;
const flt = tryEvaluateFloat(s);
if (flt) return flt;
return fail("PARSE_ERROR", "Unsupported expression");
}

Object.defineProperty(__exp, "bigintGcd", { enumerable: true, get: () => bigintGcd });
Object.defineProperty(__exp, "bigintLcm", { enumerable: true, get: () => bigintLcm });
Object.defineProperty(__exp, "definiteIntegrateAst", { enumerable: true, get: () => definiteIntegrateAst });
Object.defineProperty(__exp, "diffAst", { enumerable: true, get: () => diffAst });
Object.defineProperty(__exp, "evalAst", { enumerable: true, get: () => evalAst });
Object.defineProperty(__exp, "evalMatrixCommand", { enumerable: true, get: () => evalMatrixCommand });
Object.defineProperty(__exp, "evaluateCasExpression", { enumerable: true, get: () => evaluateCasExpression });
Object.defineProperty(__exp, "expandAst", { enumerable: true, get: () => expandAst });
Object.defineProperty(__exp, "formatAst", { enumerable: true, get: () => formatAst });
Object.defineProperty(__exp, "formatDimVec", { enumerable: true, get: () => formatDimVec });
Object.defineProperty(__exp, "integrateAst", { enumerable: true, get: () => integrateAst });
Object.defineProperty(__exp, "mulDims", { enumerable: true, get: () => mulDims });
Object.defineProperty(__exp, "parseSymExpr", { enumerable: true, get: () => parseSymExpr });
Object.defineProperty(__exp, "rat", { enumerable: true, get: () => rat });
Object.defineProperty(__exp, "ratAdd", { enumerable: true, get: () => ratAdd });
Object.defineProperty(__exp, "ratChoose", { enumerable: true, get: () => ratChoose });
Object.defineProperty(__exp, "ratDiv", { enumerable: true, get: () => ratDiv });
Object.defineProperty(__exp, "ratEq", { enumerable: true, get: () => ratEq });
Object.defineProperty(__exp, "ratFactorial", { enumerable: true, get: () => ratFactorial });
Object.defineProperty(__exp, "ratFromString", { enumerable: true, get: () => ratFromString });
Object.defineProperty(__exp, "ratMul", { enumerable: true, get: () => ratMul });
Object.defineProperty(__exp, "ratNeg", { enumerable: true, get: () => ratNeg });
Object.defineProperty(__exp, "ratPow", { enumerable: true, get: () => ratPow });
Object.defineProperty(__exp, "ratSub", { enumerable: true, get: () => ratSub });
Object.defineProperty(__exp, "ratToNumber", { enumerable: true, get: () => ratToNumber });
Object.defineProperty(__exp, "ratToString", { enumerable: true, get: () => ratToString });
Object.defineProperty(__exp, "sameDims", { enumerable: true, get: () => sameDims });
Object.defineProperty(__exp, "simplifyAst", { enumerable: true, get: () => simplifyAst });
Object.defineProperty(__exp, "solveEquation", { enumerable: true, get: () => solveEquation });
Object.defineProperty(__exp, "tryEvaluateUnits", { enumerable: true, get: () => tryEvaluateUnits });
});
__def("planner/scheduler.ts", function(__req, __exp) {
function clamp(v, lo, hi) {
return Math.max(lo, Math.min(hi, v));
}
function pad2(n) {
const s = Math.floor(Math.max(0, n));
return s < 10 ? `0${s}` : String(s);
}
function formatMinutesAsHm(mins) {
const m = clamp(Math.round(mins), 0, 1440);
const hh = Math.floor(m / 60);
const mm = m % 60;
return `${pad2(hh)}:${pad2(mm)}`;
}
function parseHmToMinutes(hm, fallback) {
const m = String(hm || "").trim().match(/^(\d{1,2}):(\d{2})$/);
if (!m) return fallback;
const hh = Number(m[1]);
const mm = Number(m[2]);
if (!Number.isFinite(hh) || !Number.isFinite(mm) || hh < 0 || hh > 24 || mm < 0 || mm > 59) return fallback;
return clamp(hh * 60 + mm, 0, 1440);
}
function addDayKey(dayKey, deltaDays) {
const m = String(dayKey || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
if (!m) return dayKey;
const dt = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]) + deltaDays));
const y = dt.getUTCFullYear();
const mo = pad2(dt.getUTCMonth() + 1);
const d = pad2(dt.getUTCDate());
return `${y}-${mo}-${d}`;
}
function diffDaysKeys(fromKey, toKey) {
const a = String(fromKey || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
const b = String(toKey || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
if (!a || !b) return null;
const msA = Date.UTC(Number(a[1]), Number(a[2]) - 1, Number(a[3]));
const msB = Date.UTC(Number(b[1]), Number(b[2]) - 1, Number(b[3]));
return Math.round((msB - msA) / 864e5);
}
function computeSubjectVelocities(sessions, tasks) {
const ratioSum =  new Map();
const ratioCount =  new Map();
for (const t of tasks) {
const sid = String(t?.subjectId || "").trim();
const est = Number(t?.estMinutes || 0);
const act = Number(t?.actualMinutes || 0);
if (!sid || !t?.done || !(est > 0) || !(act > 0)) continue;
const r = clamp(act / est, 0.4, 2.5);
ratioSum.set(sid, (ratioSum.get(sid) || 0) + r);
ratioCount.set(sid, (ratioCount.get(sid) || 0) + 1);
}
const completedBySubj =  new Map();
const sessionMinsBySubj =  new Map();
for (const s of sessions) {
const sid = String(s?.subjectId || "").trim();
const m = Number(s?.minutes || 0);
if (!sid || !(m > 0)) continue;
sessionMinsBySubj.set(sid, (sessionMinsBySubj.get(sid) || 0) + m);
}
for (const t of tasks) {
const sid = String(t?.subjectId || "").trim();
const est = Number(t?.estMinutes || 0);
if (!sid || !t?.done || !(est > 0) || Number(t?.actualMinutes || 0) > 0) continue;
completedBySubj.set(sid, (completedBySubj.get(sid) || 0) + est);
}
for (const [sid, sessMins] of sessionMinsBySubj.entries()) {
if (ratioCount.has(sid)) continue;
const estSum = completedBySubj.get(sid) || 0;
if (estSum >= 20 && sessMins >= 15) {
const r = clamp(sessMins / estSum, 0.5, 2);
ratioSum.set(sid, r * 2);
ratioCount.set(sid, 2);
}
}
const out = {};
const priorWeight = 3;
for (const [sid, sum] of ratioSum.entries()) {
const n = ratioCount.get(sid) || 0;
const smooth = (priorWeight * 1 + sum) / (priorWeight + n);
out[sid] = Number(clamp(smooth, 0.75, 1.6).toFixed(2));
}
return out;
}
function subtractBusy(baseStart, baseEnd, busyList) {
let free = baseEnd > baseStart ? [{ start: baseStart, end: baseEnd }] : [];
for (const b of busyList) {
if (b.end <= b.start) continue;
const next = [];
for (const f of free) {
if (b.end <= f.start || b.start >= f.end) {
next.push(f);
} else {
if (b.start > f.start) next.push({ start: f.start, end: b.start });
if (b.end < f.end) next.push({ start: b.end, end: f.end });
}
}
free = next;
}
return free.filter((w) => w.end - w.start >= 20);
}
function minExamDays(subjectId, countdowns, todayKey) {
let best = null;
for (const c of countdowns) {
const cSub = String(c?.subjectId || "").trim();
if (cSub && subjectId && cSub !== subjectId) continue;
const dd = diffDaysKeys(todayKey, String(c?.date || ""));
if (dd === null || dd < 0 || dd > 14) continue;
if (best === null || dd < best) best = dd;
}
return best;
}
function priorityScore(p, urgencyRank) {
const low = String(p || "").toLowerCase();
if (low === "urgent" || low === "high" || low === "!!" || urgencyRank === 3) return 40;
if (low === "med" || low === "medium" || low === "!" || low === "soon" || urgencyRank === 2) return 20;
return 5;
}
function computeAdaptiveSchedule(input) {
const todayKey = String(input?.todayKey || "2026-12-12");
const nowMinutes = clamp(Math.round(Number(input?.nowMinutes || 0)), 0, 1440);
const horizonDays = clamp(Math.round(Number(input?.horizonDays || 7)), 1, 14);
const dailyCapMins = clamp(Math.round(Number(input?.dailyCapMins || 240)), 30, 720);
const sleepCutoff = parseHmToMinutes(input?.sleepCutoff, 22 * 60 + 30);
const morningFloor = parseHmToMinutes(input?.morningFloor, 7 * 60);
const sessions = Array.isArray(input?.studySessions) ? input.studySessions : [];
const tasks = Array.isArray(input?.tasks) ? input.tasks : [];
const countdowns = Array.isArray(input?.countdowns) ? input.countdowns : [];
const events = Array.isArray(input?.events) ? input.events : [];
const holidays = Array.isArray(input?.holidays) ? input.holidays : [];
const lessonsByDay = input?.lessonsByDay || {};
const isRegisteredHoliday = (dk) => {
for (const h of holidays) {
if (!h || h.autoShift === false) continue;
const st = String(h.start || "").slice(0, 10);
const en = String(h.end || st).slice(0, 10);
if (st && dk >= st && dk <= en) return true;
}
return false;
};
const velocities = computeSubjectVelocities(sessions, tasks);
const completedTodayMins = sessions.filter((s) => s && s.date === todayKey && Number(s.minutes || 0) > 0).reduce((acc, s) => acc + Math.round(Number(s.minutes || 0)), 0);
const remainingTodayCap = Math.max(0, dailyCapMins - completedTodayMins);
const dayKeys = [];
const dayWindows =  new Map();
const dayCapLeft =  new Map();
for (let d = 0; d < horizonDays; d++) {
const dk = addDayKey(todayKey, d);
dayKeys.push(dk);
const floorStart = d === 0 ? Math.max(morningFloor, nowMinutes) : morningFloor;
const isHol = isRegisteredHoliday(dk);
const capLeft = isHol ? 0 : d === 0 ? remainingTodayCap : dailyCapMins;
dayCapLeft.set(dk, capLeft);
const busy = [];
for (const l of lessonsByDay[dk] || []) {
const s = clamp(Math.round(Number(l.startMin)), 0, 1440);
const e = clamp(Math.round(Number(l.endMin)), 0, 1440);
if (e > s) busy.push({ start: s, end: e });
}
for (const ev of events) {
if (!ev || ev.date !== dk) continue;
if (!ev.time && !ev.endTime) continue;
const s = parseHmToMinutes(ev.time, -1);
if (s < 0) continue;
const e = ev.endTime ? parseHmToMinutes(ev.endTime, s + 60) : clamp(s + Math.max(15, Number(ev.durationMins || 60)), s, 1440);
if (e > s) busy.push({ start: s, end: e });
}
dayWindows.set(dk, capLeft >= 20 ? subtractBusy(floorStart, sleepCutoff, busy) : []);
}
const openTasks = tasks.filter((t) => t && !t.done && String(t.title || "").trim()).map((t) => {
const sid = String(t.subjectId || "").trim();
const dd = t.dueDate ? diffDaysKeys(todayKey, t.dueDate) : null;
const examDays = minExamDays(sid, countdowns, todayKey);
let score = priorityScore(t.priority, t.urgencyRank);
if (dd !== null) {
if (dd < 0) score += 55 + Math.min(30, Math.abs(dd) * 3);
else if (dd <= 1) score += 45;
else if (dd <= 3) score += 28;
else if (dd <= 7) score += 14;
}
if (examDays !== null) {
score += Math.round(35 * clamp((14 - examDays) / 14, 0.1, 1));
}
const rawMins = clamp(Math.round(Number(t.estMinutes || 30)), 10, 480);
const vel = sid && velocities[sid] ? velocities[sid] : 1;
const calibratedMins = clamp(Math.round(rawMins * vel), 15, 600);
return {
task: t,
sid,
score,
dueDate: String(t.dueDate || "9999-12-31"),
calibratedMins
};
}).sort((a, b) => b.score - a.score || a.dueDate.localeCompare(b.dueDate) || String(a.task.id).localeCompare(String(b.task.id)));
const blocks = [];
let overloadMins = 0;
let seq = 1;
for (const item of openTasks) {
let rem = item.calibratedMins;
const chunks = [];
while (rem > 0) {
if (rem <= 45) {
chunks.push(Math.max(15, rem));
rem = 0;
} else {
const take = rem - 35 >= 20 ? 35 : 40;
chunks.push(take);
rem -= take;
}
}
let partIdx = 0;
for (const chunkMin of chunks) {
let placed = false;
for (const dk of dayKeys) {
const cap = dayCapLeft.get(dk) || 0;
if (cap < Math.min(20, chunkMin)) continue;
const wins = dayWindows.get(dk) || [];
for (let i = 0; i < wins.length; i++) {
const w = wins[i];
const avail = Math.min(w.end - w.start, cap);
if (avail < chunkMin) continue;
const startMin = w.start;
const endMin = startMin + chunkMin;
const restStart = endMin + 5;
if (restStart < w.end && w.end - restStart >= 20) {
wins[i] = { start: restStart, end: w.end };
} else {
wins.splice(i, 1);
}
dayCapLeft.set(dk, Math.max(0, cap - chunkMin));
blocks.push({
id: `pb_${seq++}`,
taskId: String(item.task.id),
taskKind: item.task.kind === "todo" ? "todo" : "homework",
title: String(item.task.title),
subjectId: item.sid,
dayKey: dk,
startMin,
endMin,
startTime: formatMinutesAsHm(startMin),
endTime: formatMinutesAsHm(endMin),
minutes: chunkMin,
calibratedMins: item.calibratedMins,
partLabel: chunks.length > 1 ? `${partIdx + 1}/${chunks.length}` : void 0
});
placed = true;
break;
}
if (placed) break;
}
if (!placed) overloadMins += chunkMin;
partIdx++;
}
}
const todayBlocks = blocks.filter((b) => b.dayKey === todayKey);
const suggestions = [];
if (overloadMins > 0) {
suggestions.push(`Overload of ${overloadMins}m exceeds ${horizonDays}-day capacity \u2014 defer low-priority tasks or raise daily cap.`);
}
const slowSubjects = Object.entries(velocities).filter(([, v]) => v >= 1.25).map(([k]) => k);
if (slowSubjects.length > 0) {
suggestions.push(`Calibrated extra focus buffer for ${slowSubjects.join(", ")}.`);
}
return {
velocities,
blocks,
todayBlocks,
overloadMins,
suggestions,
remainingTodayCap
};
}
function buildScheduleInputFromStore(store, u, nowDate =  new Date()) {
const todayKey = u?.today?.() || "2026-12-12";
const nowMinutes = nowDate.getHours() * 60 + nowDate.getMinutes();
const cfg = store?.settings?.() || {};
const horizonDays = 7;
const lessonsByDay = {};
for (let d = 0; d < horizonDays; d++) {
const dk = u?.addDays ? u.addDays(todayKey, d) : addDayKey(todayKey, d);
const rawLessons = typeof store?.lessonsFor === "function" ? store.lessonsFor(dk) : [];
const list = [];
for (const ls of rawLessons) {
if (!ls) continue;
const startMin = parseHmToMinutes(String(ls.start || ls.time || ""), -1);
const endMin = parseHmToMinutes(String(ls.end || ""), -1);
if (startMin >= 0 && endMin > startMin) {
list.push({ startMin, endMin, title: String(ls.subject || ls.title || "") });
}
}
lessonsByDay[dk] = list;
}
const tasks = [];
for (const h of store?.all?.("homework") || []) {
if (!h || h._del) continue;
tasks.push({
id: String(h.id || ""),
kind: "homework",
title: String(h.title || ""),
subjectId: String(h.subjectId || ""),
dueDate: String(h.dueDate || h.due || ""),
estMinutes: Number(h.estMinutes || h.duration || 30),
actualMinutes: Number(h.actualMinutes || 0) || void 0,
done: Boolean(h.done),
priority: String(h.priority || "normal")
});
}
for (const td of store?.all?.("todos") || []) {
if (!td || td._del) continue;
tasks.push({
id: String(td.id || ""),
kind: "todo",
title: String(td.title || ""),
subjectId: String(td.subjectId || ""),
dueDate: String(td.dueDate || td.due || ""),
estMinutes: Number(td.estMinutes || td.duration || 25),
actualMinutes: Number(td.actualMinutes || 0) || void 0,
done: Boolean(td.done),
priority: String(td.priority || "normal")
});
}
const events = (store?.all?.("events") || []).filter((e) => e && !e._del && e.date).map((e) => ({
date: String(e.date),
time: e.time ? String(e.time) : void 0,
endTime: e.endTime ? String(e.endTime) : void 0,
durationMins: Number(e.durationMins || 60) || void 0,
title: e.title ? String(e.title) : void 0
}));
const countdowns = (store?.all?.("countdowns") || []).filter((c) => c && !c._del && c.date).map((c) => ({
date: String(c.date),
subjectId: c.subjectId ? String(c.subjectId) : void 0,
title: c.title ? String(c.title) : void 0
}));
const studySessions = (store?.all?.("studySessions") || []).filter((s) => s && !s._del).map((s) => ({
date: s.date ? String(s.date) : void 0,
subjectId: s.subjectId ? String(s.subjectId) : void 0,
minutes: Number(s.minutes || s.durationMins || 0) || 0
}));
const holidays = (store?.all?.("holidays") || []).filter((h) => h && !h._del && (h.start || h.date)).map((h) => {
const start = String(h.start || h.date || "").slice(0, 10);
return {
start,
end: String(h.end || start).slice(0, 10),
name: h.name ? String(h.name) : void 0,
autoShift: h.autoShift !== false
};
});
return {
todayKey,
nowMinutes,
horizonDays,
dailyCapMins: Number(cfg.dailyStudyCapMins || 240),
sleepCutoff: typeof cfg.sleepCutoff === "string" ? cfg.sleepCutoff : "22:30",
morningFloor: typeof cfg.morningFloor === "string" ? cfg.morningFloor : "07:00",
lessonsByDay,
events,
countdowns,
studySessions,
holidays,
tasks
};
}

Object.defineProperty(__exp, "buildScheduleInputFromStore", { enumerable: true, get: () => buildScheduleInputFromStore });
Object.defineProperty(__exp, "computeAdaptiveSchedule", { enumerable: true, get: () => computeAdaptiveSchedule });
Object.defineProperty(__exp, "computeSubjectVelocities", { enumerable: true, get: () => computeSubjectVelocities });
Object.defineProperty(__exp, "formatMinutesAsHm", { enumerable: true, get: () => formatMinutesAsHm });
Object.defineProperty(__exp, "parseHmToMinutes", { enumerable: true, get: () => parseHmToMinutes });
});
__def("fsrs/fsrs.ts", function(__req, __exp) {
const FSRS_FACTOR = 19 / 81;
const FSRS_DECAY = -0.5;
const FSRS_WEIGHTS = [
0.40255,
1.18385,
3.173,
15.69105,
7.1949,
0.5345,
1.4604,
46e-4,
1.54575,
0.1192,
1.01925,
1.9395,
0.11,
0.29605,
2.2698,
0.2315,
2.9898,
0.51655,
0.6621
];
function clamp(v, lo, hi) {
if (!Number.isFinite(v)) return lo;
return Math.max(lo, Math.min(hi, v));
}
function pad2(n) {
const s = Math.floor(Math.max(0, n));
return s < 10 ? `0${s}` : String(s);
}
function addDaysKey(dayKey, delta) {
const m = String(dayKey || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
if (!m) return dayKey;
const dt = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]) + delta));
return `${dt.getUTCFullYear()}-${pad2(dt.getUTCMonth() + 1)}-${pad2(dt.getUTCDate())}`;
}
function diffDaysKey(fromKey, toKey) {
const a = String(fromKey || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
const b = String(toKey || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
if (!a || !b) return 0;
const msA = Date.UTC(Number(a[1]), Number(a[2]) - 1, Number(a[3]));
const msB = Date.UTC(Number(b[1]), Number(b[2]) - 1, Number(b[3]));
return Math.round((msB - msA) / 864e5);
}
function migrateLegacyBoxToFsrs(box = 0, todayKey = "2026-12-12") {
const safeBox = clamp(Math.round(Number(box) || 0), 0, 5);
const initStabilities = [0.4, 1, 2.5, 6, 14, 30];
const s = initStabilities[safeBox] ?? 0.4;
const d = clamp(5 - safeBox * 0.25, 1, 10);
return {
s,
d: Number(d.toFixed(4)),
reps: safeBox,
lapses: 0,
lastReview: todayKey,
state: safeBox > 0 ? "review" : "new"
};
}
function normalizeFsrsState(card, todayKey) {
const raw = card?.fsrs;
if (raw && Number.isFinite(raw.s) && Number.isFinite(raw.d)) {
return {
s: clamp(raw.s, 0.1, 36500),
d: clamp(raw.d, 1, 10),
reps: Math.max(0, Math.round(Number(raw.reps || 0))),
lapses: Math.max(0, Math.round(Number(raw.lapses || 0))),
lastReview: String(raw.lastReview || todayKey),
state: raw.state === "learning" || raw.state === "review" || raw.state === "relearning" ? raw.state : "new"
};
}
return migrateLegacyBoxToFsrs(Number(card?.box || 0), todayKey);
}
function computeRetrievability(elapsedDays, stability) {
const t = Math.max(0, Number.isFinite(elapsedDays) ? elapsedDays : 0);
const s = clamp(Number.isFinite(stability) ? stability : 0.4, 0.1, 36500);
return clamp((1 + FSRS_FACTOR * (t / s)) ** FSRS_DECAY, 0, 1);
}
function examDaysForSubject(subjectId, countdowns, todayKey) {
const sid = String(subjectId || "").replace(/^ps_/, "").trim();
let best = null;
for (const c of countdowns || []) {
if (!c?.date) continue;
const cSub = String(c.subjectId || "").replace(/^ps_/, "").trim();
if (cSub && sid && cSub !== sid) continue;
const dd = diffDaysKey(todayKey, String(c.date));
if (dd < 0 || dd > 14) continue;
if (best === null || dd < best) best = dd;
}
return best;
}
function targetRetentionForExam(examDaysLeft) {
if (examDaysLeft === null || examDaysLeft === void 0 || !Number.isFinite(examDaysLeft)) return 0.9;
if (examDaysLeft < 0 || examDaysLeft > 14) return 0.9;
return Number((0.9 + 0.05 * clamp((14 - examDaysLeft) / 14, 0, 1)).toFixed(4));
}
function nextIntervalDays(stability, targetRetention, rating) {
if (rating === 1) return 0;
const r = clamp(targetRetention, 0.75, 0.98);
const raw = stability / FSRS_FACTOR * (r ** (1 / FSRS_DECAY) - 1);
return Math.max(1, Math.min(3650, Math.round(raw)));
}
function initDifficulty(rating) {
const w4 = FSRS_WEIGHTS[4];
const w5 = FSRS_WEIGHTS[5];
return clamp(w4 - Math.exp(w5 * (rating - 1)) + 1, 1, 10);
}
function nextDifficulty(d, rating) {
const w4 = FSRS_WEIGHTS[4];
const w6 = FSRS_WEIGHTS[6];
const w7 = FSRS_WEIGHTS[7];
const deltaD = -w6 * (rating - 3);
const nextD = d + deltaD * ((10 - d) / 9);
const d0Easy = initDifficulty(4);
return clamp(w7 * d0Easy + (1 - w7) * nextD, 1, 10);
}
function formatIntervalLabel(days) {
if (days <= 0) return "<10m";
if (days === 1) return "1d";
if (days < 30) return `${days}d`;
if (days < 365) return `${Math.round(days / 30)}mo`;
return `${(days / 365).toFixed(1)}y`;
}
function rawScheduleSingle(st, rating, todayKey, targetRet) {
const elapsed = Math.max(0, diffDaysKey(st.lastReview || todayKey, todayKey));
const r = computeRetrievability(elapsed, st.s);
let nextS;
let nextD;
let nextLapses = st.lapses;
let nextReps = st.reps + 1;
let cardState = "review";
if (st.state === "new" && st.reps === 0) {
nextS = clamp(FSRS_WEIGHTS[rating - 1] ?? 0.4, 0.1, 36500);
nextD = initDifficulty(rating);
if (rating === 1) {
cardState = "learning";
nextLapses += 1;
} else if (rating === 2 || rating === 3) {
cardState = "review";
}
} else {
nextD = nextDifficulty(st.d, rating);
if (rating === 1) {
const w11 = FSRS_WEIGHTS[11];
const w12 = FSRS_WEIGHTS[12];
const w13 = FSRS_WEIGHTS[13];
const w14 = FSRS_WEIGHTS[14];
const forgetS = w11 * nextD ** -w12 * ((st.s + 1) ** w13 - 1) * Math.exp(w14 * (1 - r));
nextS = clamp(Math.min(st.s * 0.85, forgetS), 0.1, 36500);
nextLapses += 1;
cardState = "relearning";
} else {
const w8 = FSRS_WEIGHTS[8];
const w9 = FSRS_WEIGHTS[9];
const w10 = FSRS_WEIGHTS[10];
const w15 = FSRS_WEIGHTS[15];
const w16 = FSRS_WEIGHTS[16];
const hardPenalty = rating === 2 ? w15 : 1;
const easyBonus = rating === 4 ? w16 : 1;
const recallMult = 1 + Math.exp(w8) * (11 - nextD) * st.s ** -w9 * (Math.exp(w10 * (1 - r)) - 1) * hardPenalty * easyBonus;
nextS = clamp(st.s * recallMult, 0.1, 36500);
cardState = "review";
}
}
let intervalDays = nextIntervalDays(nextS, targetRet, rating);
if (examDaysLeftCap(targetRet) && intervalDays > 14 && targetRet > 0.9) {
intervalDays = Math.max(1, Math.min(intervalDays, Math.round(14 * (0.96 - (targetRet - 0.9) * 6))));
}
return {
intervalDays,
nextState: {
s: Number(nextS.toFixed(4)),
d: Number(nextD.toFixed(4)),
reps: nextReps,
lapses: nextLapses,
lastReview: todayKey,
state: cardState
}
};
}
function examDaysLeftCap(targetRet) {
return targetRet > 0.9001;
}
function previewRatings(card, todayKey, examDaysLeft = null) {
const st = normalizeFsrsState(card, todayKey);
const targetRet = targetRetentionForExam(examDaysLeft);
const raw1 = rawScheduleSingle(st, 1, todayKey, targetRet);
const raw2 = rawScheduleSingle(st, 2, todayKey, targetRet);
const raw3 = rawScheduleSingle(st, 3, todayKey, targetRet);
const raw4 = rawScheduleSingle(st, 4, todayKey, targetRet);
const i1 = Math.max(0, raw1.intervalDays);
const i2 = Math.max(i1, Math.max(1, raw2.intervalDays));
const i3 = Math.max(i2, raw3.intervalDays);
const i4 = Math.max(i3, raw4.intervalDays);
const mk = (rating, intervalDays, fsrs) => ({
rating,
intervalDays,
label: formatIntervalLabel(intervalDays),
nextDue: addDaysKey(todayKey, intervalDays),
fsrs
});
return {
1: mk(1, i1, raw1.nextState),
2: mk(2, i2, raw2.nextState),
3: mk(3, i3, raw3.nextState),
4: mk(4, i4, raw4.nextState)
};
}
function scheduleFsrsReview(card, rating, todayKey, examDaysLeft = null) {
const map = previewRatings(card, todayKey, examDaysLeft);
return map[rating] || map[3];
}

Object.defineProperty(__exp, "FSRS_DECAY", { enumerable: true, get: () => FSRS_DECAY });
Object.defineProperty(__exp, "FSRS_FACTOR", { enumerable: true, get: () => FSRS_FACTOR });
Object.defineProperty(__exp, "FSRS_WEIGHTS", { enumerable: true, get: () => FSRS_WEIGHTS });
Object.defineProperty(__exp, "addDaysKey", { enumerable: true, get: () => addDaysKey });
Object.defineProperty(__exp, "computeRetrievability", { enumerable: true, get: () => computeRetrievability });
Object.defineProperty(__exp, "diffDaysKey", { enumerable: true, get: () => diffDaysKey });
Object.defineProperty(__exp, "examDaysForSubject", { enumerable: true, get: () => examDaysForSubject });
Object.defineProperty(__exp, "migrateLegacyBoxToFsrs", { enumerable: true, get: () => migrateLegacyBoxToFsrs });
Object.defineProperty(__exp, "normalizeFsrsState", { enumerable: true, get: () => normalizeFsrsState });
Object.defineProperty(__exp, "previewRatings", { enumerable: true, get: () => previewRatings });
Object.defineProperty(__exp, "scheduleFsrsReview", { enumerable: true, get: () => scheduleFsrsReview });
Object.defineProperty(__exp, "targetRetentionForExam", { enumerable: true, get: () => targetRetentionForExam });
});
__def("copilot/context-graph.ts", function(__req, __exp) {
function cleanSubj(s) {
return String(s || "").replace(/^ps_/, "").trim().toLowerCase();
}
function tokenizeTerms(s) {
return [...new Set(
String(s || "").toLowerCase().split(/[\s,.;:!?/\\()[\]{}"'`@#$%^&*+=<>|~—–-]+/).filter((w) => w.length >= 2)
)];
}
function extractFormulas(body) {
const formulas = [];
const seen =  new Set();
const lines = String(body || "").split(/\r?\n/);
for (const raw of lines) {
const ln = raw.trim();
if (!ln || ln.length > 140) continue;
const calcM = ln.match(/@calculator:\s*(.+)$/i);
if (calcM) {
const item = calcM[1].trim();
if (item && !seen.has(item)) {
seen.add(item);
formulas.push(item);
}
continue;
}
if (/^[A-Za-z0-9_()\s+\-*/^.=]+=.+$/.test(ln) && (/[+\-*/^]/.test(ln) || /\d/.test(ln))) {
if (!seen.has(ln)) {
seen.add(ln);
formulas.push(ln);
}
}
}
return formulas.slice(0, 4);
}
function buildCopilotContext(req) {
const title = String(req?.title || "").trim();
const titleLow = title.toLowerCase();
const reqSub = cleanSubj(req?.subjectId);
const taskIdLow = String(req?.taskId || "").trim().toLowerCase();
const terms = tokenizeTerms(title);
const notes = Array.isArray(req?.notes) ? req.notes : [];
const mistakes = Array.isArray(req?.mistakes) ? req.mistakes : [];
const flashcards = Array.isArray(req?.flashcards) ? req.flashcards : [];
const todayKey = String(req?.todayKey || "2026-12-12");
const nDocs = notes.length;
const df =  new Map();
for (const t of terms) df.set(t, 0);
for (const n of notes) {
const hay = `${n?.title || ""}
${(n?.tags || []).join(" ")}
${n?.body || ""}`.toLowerCase();
for (const t of terms) {
if (hay.includes(t)) df.set(t, (df.get(t) || 0) + 1);
}
}
const noteHits = [];
for (const n of notes) {
if (!n || !n.id) continue;
const nTitle = String(n.title || "");
const nBody = String(n.body || "");
const tLow = nTitle.toLowerCase();
const bLow = nBody.toLowerCase();
const tagLow = (n.tags || []).join(" ").toLowerCase();
let score = 0;
let firstPos = -1;
if (titleLow && tLow.includes(titleLow)) score += 5;
if (titleLow && bLow.includes(titleLow)) score += 2.5;
for (const term of terms) {
const docFreq = df.get(term) || 0;
if (docFreq === 0) continue;
const idf = Math.log(1 + (nDocs - docFreq + 0.5) / (docFreq + 0.5));
let tf = 0;
if (tLow.includes(term)) tf += 2.5;
if (tagLow.includes(term)) tf += 1.8;
const idx = bLow.indexOf(term);
if (idx >= 0) {
tf += 1;
if (firstPos < 0 || idx < firstPos) firstPos = idx;
}
if (tf > 0) score += idf * (tf * 2.2 / (tf + 1.2));
}
const hasWikiLink = Boolean(
titleLow && (bLow.includes(`[[${titleLow}]]`) || bLow.includes(`@[${titleLow}]`)) || taskIdLow && (bLow.includes(taskIdLow) || bLow.includes(`|${taskIdLow}]`))
);
if (hasWikiLink) score += 4;
const nSub = cleanSubj(n.subjectId);
if (reqSub && nSub && reqSub === nSub) {
score += 1.5;
}
if (score > 0.2) {
const start = firstPos > 24 ? firstPos - 20 : 0;
const snippet = nBody.slice(start, start + 110).replace(/\s+/g, " ").trim();
noteHits.push({
id: String(n.id),
title: nTitle || "Untitled",
snippet,
score: Number(score.toFixed(4)),
formulas: extractFormulas(nBody)
});
}
}
noteHits.sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));
const matchedMistakes = [];
for (const m of mistakes) {
if (!m || !m.id || m.reviewed) continue;
const mSub = cleanSubj(m.subjectId);
const hay = `${m.topic || ""} ${m.fix || ""}`.toLowerCase();
const subMatch = Boolean(reqSub && mSub && reqSub === mSub);
const kwMatch = terms.some((t) => hay.includes(t));
if (subMatch || kwMatch) {
matchedMistakes.push({
id: String(m.id),
topic: String(m.topic || ""),
fix: String(m.fix || "")
});
}
}
let dueFlashcardsCount = 0;
for (const f of flashcards) {
if (!f || f._del) continue;
if (reqSub && cleanSubj(f.subjectId) !== reqSub) continue;
const due = String(f.nextReview || f.due || "");
if (!due || due <= todayKey) dueFlashcardsCount++;
}
return {
notes: noteHits.slice(0, 5),
mistakes: matchedMistakes.slice(0, 5),
dueFlashcardsCount
};
}

Object.defineProperty(__exp, "buildCopilotContext", { enumerable: true, get: () => buildCopilotContext });
});
__def("core/compute-client.ts", function(__req, __exp) {
const { evaluateCasExpression } = __req("cas/index.ts");
const { computeAdaptiveSchedule } = __req("planner/scheduler.ts");
const { previewRatings, scheduleFsrsReview } = __req("fsrs/fsrs.ts");
const { buildCopilotContext } = __req("copilot/context-graph.ts");
const REQUEST_TIMEOUT_MS = 8e3;
const isStop = (err) => err instanceof Error && (err.name === "AbortError" || err.name === "TimeoutError");
function rankNotesLocal(query, docs, limit = 25) {
const qLow = String(query || "").trim().toLowerCase();
if (!qLow) return [];
const hits = [];
for (const d of docs) {
const title = String(d.title || "").toLowerCase();
const body = String(d.body || "");
const bodyLow = body.toLowerCase();
let score = 0;
if (title.includes(qLow)) score += 4;
if (bodyLow.includes(qLow)) score += 2;
if (score > 0) {
hits.push({ id: d.id, score, snippet: body.slice(0, 120).replace(/\s+/g, " ").trim() });
}
}
hits.sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));
return hits.slice(0, Math.max(1, limit));
}
function createComputeClient(opts) {
let worker = null;
let workerActive = false;
let lastActiveAt = 0;
let nextId = 1;
const timeoutMs = Number(opts?.timeoutMs) > 0 ? Number(opts?.timeoutMs) : REQUEST_TIMEOUT_MS;
const pending =  new Map();
const rejectAll = (reason, isTimeout) => {
for (const [, job] of pending.entries()) {
clearTimeout(job.timer);
job.cleanupAbort();
const err = new Error(reason);
if (isTimeout) err.name = "TimeoutError";
job.reject(err);
}
pending.clear();
};
const ensureWorker = () => {
if (worker) return worker;
if (typeof Worker !== "function") return null;
try {
const buildTag = encodeURIComponent(String(globalThis.APP_BUILD || "dev"));
worker = new Worker(`dist/compute-worker.js?v=${buildTag}`);
worker.addEventListener("message", (ev) => {
const msg = ev.data;
if (!msg) return;
if (msg.type === "ready") {
workerActive = true;
return;
}
if (typeof msg.id !== "number") return;
workerActive = true;
lastActiveAt = Date.now();
const job = pending.get(msg.id);
if (!job) return;
pending.delete(msg.id);
clearTimeout(job.timer);
job.cleanupAbort();
if (msg.cancelled) {
job.reject(new DOMException("Aborted", "AbortError"));
} else if (msg.ok) {
job.resolve(msg.result);
} else {
job.reject(new Error(msg.error || "Compute worker error"));
}
});
worker.addEventListener("error", (err) => {
workerActive = false;
const w = worker;
worker = null;
try {
w?.terminate();
} catch (_) {
}
rejectAll(err?.message || "Compute worker crashed");
});
return worker;
} catch {
worker = null;
workerActive = false;
return null;
}
};
const callWorker = (op, payload, signal) => {
if (signal?.aborted) {
return Promise.reject(new DOMException("Aborted", "AbortError"));
}
const w = ensureWorker();
if (!w) return Promise.reject(new Error("Worker unavailable"));
const id = nextId++;
return new Promise((resolve, reject) => {
const onAbort = () => {
const job = pending.get(id);
if (!job) return;
pending.delete(id);
clearTimeout(job.timer);
try {
w.postMessage({ id, cancel: true });
} catch (_) {
}
reject(new DOMException("Aborted", "AbortError"));
};
if (signal) signal.addEventListener("abort", onAbort, { once: true });
const timer = setTimeout(() => {
const job = pending.get(id);
if (!job) return;
pending.delete(id);
job.cleanupAbort();
try {
w.terminate();
} catch (_) {
}
if (worker === w) {
worker = null;
workerActive = false;
}
const tErr = new Error(`Timeout: ${op}`);
tErr.name = "TimeoutError";
job.reject(tErr);
rejectAll(`Timeout: ${op}`, true);
}, timeoutMs);
pending.set(id, {
resolve,
reject,
timer,
cleanupAbort: () => {
if (signal) signal.removeEventListener("abort", onAbort);
}
});
try {
lastActiveAt = Date.now();
w.postMessage({ id, op, payload });
} catch (err) {
pending.delete(id);
clearTimeout(timer);
if (signal) signal.removeEventListener("abort", onAbort);
reject(err instanceof Error ? err : new Error("Failed to post message to compute worker"));
}
});
};
const run = async (op, payload, fb, signal) => {
try {
return await callWorker(op, payload, signal);
} catch (err) {
if (isStop(err)) throw err;
return fb();
}
};
return {
casEval: (expr, signal) => run("cas.eval", { expr }, () => evaluateCasExpression(expr), signal),
casBatch: (exprs, signal) => run("cas.batch", { exprs }, () => exprs.map((ex) => evaluateCasExpression(ex)), signal),
notesSearch: (query, docs, limit = 25, signal) => run("notes.search", { query, docs, limit }, () => rankNotesLocal(query, docs, limit), signal),
timetableParse: (text, opts2 = {}, signal) => callWorker("timetable.parse", { text, opts: opts2 }, signal),
gpaSweep: (state, targetGpa, signal) => callWorker("gpa.sweep", { state, targetGpa }, signal),
planSchedule: (input, signal) => run("planner.schedule", input, () => computeAdaptiveSchedule(input), signal),
fsrsPreview: (card, todayKey, examDaysLeft = null, signal) => run("fsrs.preview", { card, todayKey, examDaysLeft }, () => previewRatings(card, todayKey, examDaysLeft), signal),
fsrsReview: (card, rating, todayKey, examDaysLeft = null, signal) => run("fsrs.review", { card, rating, todayKey, examDaysLeft }, () => scheduleFsrsReview(card, rating, todayKey, examDaysLeft), signal),
copilotContext: (req, signal) => run("copilot.context", req, () => buildCopilotContext(req), signal),
isWorkerActive() {
return workerActive;
},
getPendingCount() {
return pending.size;
},
getLastActiveAt() {
return lastActiveAt;
},
terminate() {
workerActive = false;
const w = worker;
worker = null;
try {
w?.terminate();
} catch (_) {
}
rejectAll("Compute client terminated");
}
};
}
let singletonClient = null;
function getComputeClient() {
if (!singletonClient) singletonClient = createComputeClient();
return singletonClient;
}

Object.defineProperty(__exp, "createComputeClient", { enumerable: true, get: () => createComputeClient });
Object.defineProperty(__exp, "getComputeClient", { enumerable: true, get: () => getComputeClient });
});
__def("core/usage-log.js", function(__req, __exp) {
const LS_USAGE_LOG = 'sp.v10.usage_log.v1';
const LS_USAGE_OUTBOX = 'sp.v10.usage_outbox.v1';
const RETENTION_DAYS = 90;
const COALESCE_SEC = 900;
const ACTIVITY_THROTTLE_MS = 300000;
let memState = null;
let lastActivityMs = 0;
function pad2(n) {
return n < 10 ? `0${n}` : String(n);
}
function formatLocalDayKey(date = new Date()) {
const d = date instanceof Date ? date : new Date(date);
return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}
function isWeekendDate(date = new Date()) {
const d = date instanceof Date ? date : new Date(date);
const dow = d.getDay();
return dow === 0 || dow === 6;
}
function isDaytimeHour(hour) {
return hour >= 5 && hour < 18;
}
function emptyUsageState() {
return { v: 1, days: {} };
}
function normalizeUsageState(rawObj) {
const out = emptyUsageState();
const srcDays = rawObj && typeof rawObj === 'object' && rawObj.days && typeof rawObj.days === 'object'
? rawObj.days
: {};
for (const k of Object.keys(srcDays).sort().slice(-RETENTION_DAYS)) {
const rec = srcDays[k];
if (!rec || typeof rec !== 'object') continue;
out.days[k] = {
firstSeenAt: String(rec.firstSeenAt || ''),
lastSeenAt: String(rec.lastSeenAt || ''),
daytimeSeen: Boolean(rec.daytimeSeen),
nightSeen: Boolean(rec.nightSeen),
isWeekend: Boolean(rec.isWeekend),
sessions: Array.isArray(rec.sessions)
? rec.sessions.filter((p) => Array.isArray(p) && p.length === 2).slice(-32)
: []
};
}
return out;
}
function readOutboxSafe() {
try {
const raw = globalThis.localStorage?.getItem?.(LS_USAGE_OUTBOX);
const parsed = raw ? JSON.parse(raw) : [];
return Array.isArray(parsed) ? parsed : [];
} catch (_) {
return [];
}
}
function writeOutboxSafe(queue) {
try {
if (!queue.length) globalThis.localStorage?.removeItem?.(LS_USAGE_OUTBOX);
else globalThis.localStorage?.setItem?.(LS_USAGE_OUTBOX, JSON.stringify(queue.slice(-200)));
} catch (_) {}
}
function createLocalUsageAdapter() {
return {
mode: 'local',
load() {
try {
const raw = globalThis.localStorage?.getItem?.(LS_USAGE_LOG);
return raw ? normalizeUsageState(JSON.parse(raw)) : emptyUsageState();
} catch (_) {
return emptyUsageState();
}
},
save(state) {
try {
globalThis.localStorage?.setItem?.(LS_USAGE_LOG, JSON.stringify(normalizeUsageState(state)));
} catch (_) {}
},
enqueue() {},
async flush() {
return { ok: true, sent: 0, mode: 'local' };
},
clear() {
try {
globalThis.localStorage?.removeItem?.(LS_USAGE_LOG);
globalThis.localStorage?.removeItem?.(LS_USAGE_OUTBOX);
} catch (_) {}
}
};
}
function createServerUsageAdapter(opts = {}) {
const local = createLocalUsageAdapter();
const endpoint = String(opts.endpoint || '');
const headers = { 'Content-Type': 'application/json', ...(opts.headers || {}) };
const fetchFn = typeof opts.fetchImpl === 'function' ? opts.fetchImpl : globalThis.fetch;
return {
mode: 'server',
load: () => local.load(),
save: (state) => local.save(state),
enqueue(evt) {
const q = readOutboxSafe();
q.push(evt);
writeOutboxSafe(q);
},
async flush() {
const q = readOutboxSafe();
if (!q.length) return { ok: true, sent: 0, mode: 'server' };
if (!endpoint || typeof fetchFn !== 'function') {
return { ok: false, sent: 0, pending: q.length, mode: 'server' };
}
try {
const res = await fetchFn(endpoint, {
method: 'POST',
headers,
body: JSON.stringify({ events: q })
});
if (!res || !res.ok) {
return { ok: false, sent: 0, pending: q.length, mode: 'server' };
}
writeOutboxSafe([]);
return { ok: true, sent: q.length, mode: 'server' };
} catch (_) {
return { ok: false, sent: 0, pending: q.length, mode: 'server' };
}
},
clear: () => local.clear()
};
}
let activeAdapter = createLocalUsageAdapter();
function ensureState() {
if (!memState) memState = activeAdapter.load();
return memState;
}
function getUsageTransportMode() {
return activeAdapter.mode;
}
function configureUsageTransport(opts = {}) {
memState = null;
if (opts?.mode === 'server') {
activeAdapter = createServerUsageAdapter(opts);
} else {
activeAdapter = createLocalUsageAdapter();
}
return activeAdapter.mode;
}
async function flushUsageOutbox() {
return activeAdapter.flush();
}
function getUsageLogState() {
return normalizeUsageState(ensureState());
}
function getUsageDayRecord(dayKey = formatLocalDayKey()) {
const st = ensureState();
return st.days[dayKey] ? { ...st.days[dayKey] } : null;
}
function resolveEffortHorizon(now = new Date()) {
const d = now instanceof Date ? now : new Date(now);
if (isWeekendDate(d)) return 'today';
if (isDaytimeHour(d.getHours())) return 'today';
const dayKey = formatLocalDayKey(d);
const rec = ensureState().days[dayKey];
return rec && rec.daytimeSeen ? 'today' : 'tonight';
}
function recordUsageHeartbeat(now = new Date()) {
const d = now instanceof Date ? now : new Date(now);
const dayKey = formatLocalDayKey(d);
const iso = d.toISOString();
const epochSec = Math.floor(d.getTime() / 1000);
const st = ensureState();
const rec = st.days[dayKey] || {
firstSeenAt: iso,
lastSeenAt: iso,
daytimeSeen: false,
nightSeen: false,
isWeekend: isWeekendDate(d),
sessions: []
};
if (!rec.firstSeenAt) rec.firstSeenAt = iso;
rec.lastSeenAt = iso;
rec.isWeekend = isWeekendDate(d);
if (isDaytimeHour(d.getHours())) rec.daytimeSeen = true;
else rec.nightSeen = true;
if (!Array.isArray(rec.sessions)) rec.sessions = [];
const lastPair = rec.sessions[rec.sessions.length - 1];
if (lastPair && Math.abs(epochSec - lastPair[1]) <= COALESCE_SEC) {
lastPair[1] = Math.max(lastPair[1], epochSec);
} else {
rec.sessions.push([epochSec, epochSec]);
}
if (rec.sessions.length > 32) rec.sessions = rec.sessions.slice(-32);
st.days[dayKey] = rec;
const pruned = normalizeUsageState(st);
memState = pruned;
activeAdapter.save(pruned);
activeAdapter.enqueue({ dayKey, at: iso, daytime: isDaytimeHour(d.getHours()), weekend: rec.isWeekend });
return { dayKey, horizon: resolveEffortHorizon(d), record: { ...rec } };
}
function resetUsageLog() {
memState = null;
activeAdapter.clear();
}
function reloadUsageLogCache() {
memState = null;
}
function startUsageTracker() {
if (typeof globalThis.document === 'undefined') return () => {};
const ac = new AbortController();
lastActivityMs = Date.now();
const ping = () => {
const nowMs = Date.now();
if (nowMs - lastActivityMs < ACTIVITY_THROTTLE_MS) return;
lastActivityMs = nowMs;
recordUsageHeartbeat(new Date(nowMs));
};
globalThis.document.addEventListener?.('visibilitychange', () => {
if (globalThis.document?.visibilityState === 'visible') {
lastActivityMs = Date.now();
recordUsageHeartbeat(new Date());
}
}, { signal: ac.signal });
globalThis.document.addEventListener?.('pointerdown', ping, { passive: true, signal: ac.signal });
globalThis.document.addEventListener?.('keydown', ping, { passive: true, signal: ac.signal });
return () => ac.abort();
}
globalThis.__LANDSCAPE_RESET_USAGE__ = resetUsageLog;
globalThis.__LANDSCAPE_RELOAD_USAGE__ = reloadUsageLogCache;
Object.defineProperty(__exp, "flushUsageOutbox", { enumerable: true, get: () => flushUsageOutbox });
Object.defineProperty(__exp, "formatLocalDayKey", { enumerable: true, get: () => formatLocalDayKey });
Object.defineProperty(__exp, "isWeekendDate", { enumerable: true, get: () => isWeekendDate });
Object.defineProperty(__exp, "isDaytimeHour", { enumerable: true, get: () => isDaytimeHour });
Object.defineProperty(__exp, "getUsageTransportMode", { enumerable: true, get: () => getUsageTransportMode });
Object.defineProperty(__exp, "configureUsageTransport", { enumerable: true, get: () => configureUsageTransport });
Object.defineProperty(__exp, "getUsageLogState", { enumerable: true, get: () => getUsageLogState });
Object.defineProperty(__exp, "getUsageDayRecord", { enumerable: true, get: () => getUsageDayRecord });
Object.defineProperty(__exp, "resolveEffortHorizon", { enumerable: true, get: () => resolveEffortHorizon });
Object.defineProperty(__exp, "recordUsageHeartbeat", { enumerable: true, get: () => recordUsageHeartbeat });
Object.defineProperty(__exp, "resetUsageLog", { enumerable: true, get: () => resetUsageLog });
Object.defineProperty(__exp, "reloadUsageLogCache", { enumerable: true, get: () => reloadUsageLogCache });
Object.defineProperty(__exp, "startUsageTracker", { enumerable: true, get: () => startUsageTracker });
Object.defineProperty(__exp, "LS_USAGE_LOG", { enumerable: true, get: () => LS_USAGE_LOG });
Object.defineProperty(__exp, "LS_USAGE_OUTBOX", { enumerable: true, get: () => LS_USAGE_OUTBOX });
});
__def("ui/contextual-tips.js", function(__req, __exp) {
const { clear, el } = __req("ui/dom.js");
const { isZh } = __req("core/i18n.js");
const { getStore } = __req("core/env.js");
const LS_INTERACTIONS = 'vanir.feature_interactions.v1';
const LS_DISMISSED = 'vanir.tips_dismissed.v1';
const LS_ENABLED = 'vanir.tips_enabled.v1';
function readJsonMap(key) {
try {
const raw = globalThis.localStorage?.getItem?.(key);
if (!raw) return {};
const parsed = JSON.parse(raw);
return parsed && typeof parsed === 'object' ? parsed : {};
} catch {
return {};
}
}
function writeJsonMap(key, obj) {
try {
globalThis.localStorage?.setItem?.(key, JSON.stringify(obj || {}));
} catch (_) {}
}
function getContextualTipsPref() {
const fromStore = getStore()?.settings?.()?.contextualTips;
if (typeof fromStore === 'boolean') return fromStore;
try {
const v = globalThis.localStorage?.getItem?.(LS_ENABLED);
if (v === '0') return false;
} catch (_) {}
return true;
}
function setContextualTipsPref(enabled) {
const on = Boolean(enabled);
try { globalThis.localStorage?.setItem?.(LS_ENABLED, on ? '1' : '0'); } catch (_) {}
try { getStore()?.setSettings?.({ contextualTips: on }); } catch (_) {}
return on;
}
function hasFeatureInteraction(featureId) {
if (!featureId) return false;
const map = readJsonMap(LS_INTERACTIONS);
return Boolean(map[featureId]);
}
function recordFeatureInteraction(featureId) {
if (!featureId) return;
const map = readJsonMap(LS_INTERACTIONS);
if (map[featureId]) return;
map[featureId] = Date.now();
writeJsonMap(LS_INTERACTIONS, map);
}
function dismissContextualTip(tipId) {
if (!tipId) return;
const map = readJsonMap(LS_DISMISSED);
map[tipId] = Date.now();
writeJsonMap(LS_DISMISSED, map);
}
function isContextualTipDismissed(tipId) {
if (!tipId) return false;
const map = readJsonMap(LS_DISMISSED);
return Boolean(map[tipId]);
}
function resetContextualTipsState() {
try {
globalThis.localStorage?.removeItem?.(LS_INTERACTIONS);
globalThis.localStorage?.removeItem?.(LS_DISMISSED);
globalThis.localStorage?.setItem?.(LS_ENABLED, '1');
} catch (_) {}
try { getStore()?.setSettings?.({ contextualTips: true }); } catch (_) {}
}
const TIP_CATALOG = [
{
id: 'tip_home_widgets',
page: 'home',
featureId: 'widget_customize',
en: 'Pin or reorder tools like GPA Calculator, Math Lab, or Flashcards directly on your Sidebar and Home.',
zh: '可将 GPA 计算器、数学实验室、闪卡等工具一键固定或排序到侧边栏与首页。',
ctaEn: 'Customize',
ctaZh: '自定义'
},
{
id: 'tip_tasks_workflow',
page: 'tasks',
featureId: 'tasks_4state_or_correction',
en: 'Homework now supports a 4-stage flow (To Do → In Progress → Correction → Done) and a dedicated Correction view right inside Homework.',
zh: '作业现已支持四阶段流转（待办 → 进行中 → 订正 → 已完成），并可在「作业」标签直接切换看板与订正视图。',
ctaEn: 'Open Correction View',
ctaZh: '切换订正视图'
},
{
id: 'tip_tasks_holidays',
page: 'tasks',
featureId: 'holiday_register',
en: 'Register upcoming school holidays so task deadlines automatically shift off break days and balance post-holiday workload.',
zh: '登记学校假期后，落入假期的截止日期会自动顺延并均衡节后每日负荷。',
ctaEn: 'Manage Holidays',
ctaZh: '管理假期'
},
{
id: 'tip_today_holidays',
page: 'today',
featureId: 'holiday_register',
en: 'Going on break? Log your Holiday dates and Vanir will automatically shift & spread deadlines across school days.',
zh: '即将放假？添加假期区间后，系统将自动顺延假期截止任务并防止节后堆积。',
ctaEn: '+ Holiday',
ctaZh: '+ 登记假期'
},
{
id: 'tip_notes_galaxy_fly',
page: 'notes',
featureId: 'galaxy_fly_or_at',
en: 'Launch 3D Study Galaxy and press Fly (or F) to steer through 292,000 Andromeda stars, or type @ in any note for symbolic math.',
zh: '开启 3D 星系并点击「飞行 (F)」穿梭仙女座星海，或在笔记中输入 @ 调用符号计算。',
ctaEn: 'Open 3D Galaxy',
ctaZh: '打开 3D 星系'
},
{
id: 'tip_timetable_colors',
page: 'timetable',
featureId: 'subject_color_customize',
en: 'Customize each subject’s glowing color dot & rail stripe, or import your timetable from a PDF or screenshot.',
zh: '点击科目圆点即可自定义专属色条，也支持从 PDF 或截图自动识别导入课表。',
ctaEn: 'Subject Colors',
ctaZh: '科目配色'
},
{
id: 'tip_study_pin',
page: 'study',
featureId: 'tool_sidebar_pin',
en: 'Click "Pin to Sidebar" on any tool card below to dock it into your main navigation bar.',
zh: '点击任意工具卡片上的「固定至侧边栏」，即可将其常驻在左侧导航栏。',
ctaEn: 'Got it',
ctaZh: '知道了'
}
];
function selectContextualTipForPage(pageId) {
if (!getContextualTipsPref()) return null;
for (const tip of TIP_CATALOG) {
if (tip.page !== pageId) continue;
if (hasFeatureInteraction(tip.featureId)) continue;
if (isContextualTipDismissed(tip.id)) continue;
return tip;
}
return null;
}
function renderContextualTipBanner(pageId, opts = {}) {
const slot = el('div', { 'data-testid': `contextual-tip-slot-${pageId}` });
const draw = () => {
clear(slot);
const tip = selectContextualTipForPage(pageId);
if (!tip) {
slot.hidden = true;
return;
}
slot.hidden = false;
const zh = isZh();
const banner = el('div', {
className: 'ctx-tip-banner',
'data-testid': 'contextual-tip-banner',
'data-tip-id': tip.id
},
el('div', 'ctx-tip-banner__lead',
el('span', { className: 'ctx-tip-banner__badge', text: zh ? '功能提示' : 'Tip' }),
el('span', { className: 'ctx-tip-banner__text', text: zh ? tip.zh : tip.en })
),
el('div', 'ctx-tip-banner__actions',
opts.onAction
? el('button', {
type: 'button',
className: 'btn btn--xs btn--soft',
'data-testid': 'contextual-tip-action',
text: zh ? tip.ctaZh : tip.ctaEn,
onClick: () => {
recordFeatureInteraction(tip.featureId);
opts.onAction?.(tip.id, tip.featureId);
draw();
}
})
: null,
el('button', {
type: 'button',
className: 'btn btn--xs btn--ghost',
'data-testid': 'contextual-tip-dismiss',
'aria-label': zh ? '忽略提示' : 'Dismiss tip',
text: '×',
onClick: () => {
dismissContextualTip(tip.id);
draw();
}
})
));
slot.appendChild(banner);
};
draw();
return slot;
}
Object.defineProperty(__exp, "getContextualTipsPref", { enumerable: true, get: () => getContextualTipsPref });
Object.defineProperty(__exp, "setContextualTipsPref", { enumerable: true, get: () => setContextualTipsPref });
Object.defineProperty(__exp, "hasFeatureInteraction", { enumerable: true, get: () => hasFeatureInteraction });
Object.defineProperty(__exp, "recordFeatureInteraction", { enumerable: true, get: () => recordFeatureInteraction });
Object.defineProperty(__exp, "dismissContextualTip", { enumerable: true, get: () => dismissContextualTip });
Object.defineProperty(__exp, "isContextualTipDismissed", { enumerable: true, get: () => isContextualTipDismissed });
Object.defineProperty(__exp, "resetContextualTipsState", { enumerable: true, get: () => resetContextualTipsState });
Object.defineProperty(__exp, "selectContextualTipForPage", { enumerable: true, get: () => selectContextualTipForPage });
Object.defineProperty(__exp, "renderContextualTipBanner", { enumerable: true, get: () => renderContextualTipBanner });
});
__def("features/study/study-i18n.js", function(__req, __exp) {
const { isZh, t } = __req("core/i18n.js");
const STUDY_DICT = {
en: {
set_appearance: 'Appearance & Language',
set_accent: 'Accent',
set_pixel: 'Pixel Palette',
set_density: 'Density',
set_seasonal: 'Ambient Effects',
set_snow: 'Pixel Snow',
set_valley: 'Board',
set_sfx: 'Sound Effects',
set_about: 'About',
set_replay_guide: 'Onboarding Guide',
set_lang: 'Language',
set_academic: 'Academic Preferences',
set_daily_cap: 'Evening Effort Cap (min)',
set_def_est: 'Default Task Estimate (min)',
set_cutoff: 'Semester Cutoff Date',
set_method: 'Grade Averaging',
set_subjects: 'Manage Subjects',
set_pair_code: 'Relay / Pairing Code',
set_pair_ph: 'Enter 8+ char code…',
set_gen_code: 'Generate code',
set_copy_link: 'Copy pair link',
set_link_copied: 'Pairing link copied',
set_code_short: 'Pairing code must be at least 8 characters.',
set_sync_devices: '{n} devices',
set_import_mode: 'Choose how to fold this JSON archive into local memory:',
set_import_merge: 'Merge With Existing Data',
set_import_replace: 'Replace All Data',
set_reset_data: 'Reset All Local Data',
set_reset_confirm: 'Create a local snapshot and clear all Vanir data on this device? Paired sync rooms stay untouched.',
set_sync_now: 'Sync now',
set_unpair: 'Disconnect',
set_export: 'Export JSON',
set_import: 'Import JSON',
set_display_name: 'Display Name',
tt_week_a: 'Week A',
tt_week_b: 'Week B',
tt_import: 'Import OCR/PDF',
tt_periods: 'Edit periods',
tt_clear: 'Clear slot',
tt_room: 'Room',
tt_teacher: 'Teacher',
tt_week_scope: 'Rotation',
tt_both: 'Every week',
tt_err_rolled_back: 'Import failed and changes were safely rolled back: {msg}',
tt_err_pdf_engine: 'Offline PDF engine could not be loaded.',
tt_err_ocr_engine: 'Offline OCR engine could not be loaded.',
tt_err_image: 'This image file could not be decoded.',
tt_err_pdf: 'This PDF could not be read or may be password-protected.',
tt_imp_title: 'Import Timetable (Offline PDF & OCR)',
tt_imp_drop: 'Drop PDF / Photo / Screenshot, click to browse, or press Ctrl+V',
tt_imp_paste_toggle: 'Paste text or Excel / Sheets table',
tt_imp_apply: 'Import timetable',
tt_imp_sync_periods: 'Sync detected period times',
tt_imp_replace: 'Replace occupied slots instead of skipping',
tt_set_week: 'Set current week',
tt_subj_req: 'Choose a subject first (or tap Clear slot).',
studio_focus: 'Focus & Study Log',
studio_focus_desc: 'Pomodoro timer, stopwatch, study hours log & ambient chime',
studio_records: 'GPA & Grades',
studio_records_desc: 'Score trend chart, SHSID GPA (Art=1 & custom credits) & gradebook',
studio_math: 'Math Lab',
studio_math_desc: '6-col scientific evaluator, equation solver, grapher & units',
studio_recall: 'Flashcards & Recall',
studio_recall_desc: 'FSRS spaced repetition decks, vocabulary & mistake review',
studio_writing: 'Writing & Citations',
studio_writing_desc: 'Essay outline, CJK + word counter & MLA/APA citations',
studio_utils: 'Science & Utilities',
studio_utils_desc: 'Periodic table orbitals, formulas, countdowns, attendance & subjects',
breath_title: 'Take one calm breath before starting',
qc_show_hint: 'Show Hint',
qc_hide_hint: 'Hide Hint',
qc_try_example: 'Try Example',
notes_fast_list: 'Notes · Fast List',
notes_new: '+ New note',
notes_search_ph: 'Search note titles, text or tags…',
notes_starred: 'Starred',
notes_empty: 'No notes yet. Tap "+ New note" to start writing.',
notes_body: 'Notes',
valley_almanac: 'Summary',
valley_enable_btn: 'Show',
valley_disabled_msg: 'Hidden.',
valley_clock: 'Clocktower',
valley_hearth: 'Hearth',
valley_prosperity: 'Stewardship',
valley_open_village: 'Open →',
valley_lush: 'Lush Pines',
valley_spring: 'Spring Thaw',
valley_summer: 'Summer Solstice',
valley_autumn: 'Autumn Ash',
valley_winter: 'Winter Stillness',
replay_guide_btn: 'Replay Intro Guide',
forecast_due: 'Due date',
forecast_spread: 'Spread pacing',
forecast_busiest: 'Busiest day',
rec_weighted_gpa: 'Weighted GPA',
rec_scored_items: 'Scored Items',
rec_overall_gpa: 'Overall GPA',
rec_gpa_unavailable: 'SHSID GPA module unavailable.',
alarm_sub: 'Auto-synced with homework & timetable',
alarm_add: '+ Add',
alarm_synced_head: 'Synced Study Bells',
alarm_custom_head: 'Custom Alarms',
alarm_empty: 'All clear — new homework hand-ins, priority tasks & ICTAs auto-sync here.',
alarm_custom_empty: 'No custom alarms yet. Tap + Add for a daily wake or pack bell.',
alarm_lead_label: 'Before class',
alarm_icta_eve_label: 'ICTA eve',
alarm_sound: 'Sound',
alarm_test: 'Test Bell',
alarm_notif_enable: 'Enable OS Alerts',
alarm_notif_on: 'Alerts On',
alarm_snooze: 'Snooze 5m',
alarm_stop: 'Stop',
alarm_hand_in_done: 'Mark Handed In',
alarm_handin_msg: 'Hand in in {m}m',
alarm_icta_tom_msg: 'Exam / ICTA Tomorrow',
alarm_icta_today_msg: 'Exam / ICTA Today',
alarm_high_msg: 'Important Task',
alarm_repeat_once: 'Once',
alarm_repeat_daily: 'Daily',
alarm_repeat_weekdays: 'Weekdays',
alarm_save: 'Save Alarm',
alarm_delete: 'Delete',
alarm_label_ph: 'e.g. Pack Physics lab notebook',
alarm_days_label: 'Repeat',
alarm_link_label: 'Subject (optional)',
alarm_none_link: 'General',
alarm_next_bell: 'Next Bell',
alarm_cmd_meta: 'Apple-simple Pixel Study Bell & ICTA alerts',
back_to_study: '← Tools',
math_invalid_base: 'Invalid number for selected base.',
prev_month: 'Previous month',
next_month: 'Next month',
event_edit: 'Edit event',
event_repeat: 'Repeat',
repeat_none: 'Does not repeat',
repeat_daily: 'Daily',
repeat_weekly: 'Weekly',
repeat_monthly: 'Monthly',
after_school_title: 'Classes done for today',
after_school_sub: 'Pick a manageable evening block and take breaks cleanly.',
now_eyebrow: 'Right now',
up_next_eyebrow: 'Up next',
no_classes_today: 'No classes scheduled today',
ends_in: 'Ends in {m}m · {room}',
starts_in: 'Starts in {m}m · {room}',
budget_title: "Tonight's Workload",
budget_title_today: "Today's Workload",
budget_calm: 'Light load. Plenty of breathing room.',
budget_steady: 'Manageable load. Focus on your top priorities.',
budget_steady_today: 'Manageable load. Focus on your top priorities.',
budget_heavy: 'Heavy load. Defer or drop one task if needed.',
budget_clear: 'Nothing scheduled tonight.',
budget_clear_today: 'Nothing scheduled today.',
budget_custom: 'Custom',
budget_custom_ph: 'e.g. 6h',
budget_custom_err: 'Enter 15m–12h (e.g. 6h, 1.5h, 45m).',
top3_title: 'Top 3 Priorities',
top3_title_today: 'Top 3 Priorities',
see_all_tasks: 'See all ({n})',
month_toggle: 'Month view',
hide_month: 'Hide month',
add_event: '+ Event',
digest_title: 'Completed Today',
digest_val: '{mins}m preserved · {done} resolved',
task_open: 'Open',
task_soon: 'Due Soon',
task_exams: 'Exams & Tests',
task_done: 'Completed',
task_all_subj: 'All subjects',
task_tab_list: 'List',
task_tab_forecast: 'Forecast',
task_tab_matrix: 'Matrix',
forgive_title: '{n} Overdue Tasks',
forgive_sub: 'Make a decision: carry into tonight, defer to tomorrow, or let them be forgotten.',
forgive_sub_today: 'Make a decision: carry into today, defer to tomorrow, or let them be forgotten.',
forgive_tonight: 'Carry Into Tonight',
forgive_today: 'Carry Into Today',
forgive_tomorrow: 'Defer to Tomorrow',
forgive_moved: 'Redecided {n} item(s).',
matrix_q1: 'Q1 · Do First',
matrix_q2: 'Q2 · Schedule',
matrix_q3: 'Q3 · Quick / Delegate',
matrix_q4: 'Q4 · Later / Light'
},
zh: {
set_appearance: '外观与语言',
set_accent: '强调色',
set_pixel: '像素配色',
set_density: '界面密度',
set_seasonal: '冬至像素装饰',
set_snow: '像素飘雪',
set_valley: '看板',
set_sfx: '像素音效',
set_about: '关于',
set_replay_guide: '重播新手引导',
set_lang: '语言',
set_academic: '学习与成绩偏好',
set_daily_cap: '晚间精力上限 (分钟)',
set_def_est: '默认任务耗时 (分钟)',
set_cutoff: '学期统计起始日',
set_method: '均分方式',
set_subjects: '管理科目',
set_pair_code: '配对码 / Relay 房间码',
set_pair_ph: '输入 8 位以上同步码…',
set_gen_code: '生成同步码',
set_copy_link: '复制配对链接',
set_link_copied: '已复制配对链接',
set_code_short: '同步码至少需要 8 位字符。',
set_sync_devices: '{n} 台设备',
set_import_mode: '请选择如何将此 JSON 档案合并：',
set_import_merge: '合并到现有数据',
set_import_replace: '覆盖现有数据',
set_reset_data: '清空本机所有数据',
set_reset_confirm: '创建本地快照并清空此设备上的全部数据？已配对的同步房间不受影响。',
set_sync_now: '立即同步',
set_unpair: '断开配对',
set_export: '导出 JSON',
set_import: '导入 JSON',
set_display_name: '账册署名',
tt_week_a: '单周 (A)',
tt_week_b: '双周 (B)',
tt_import: '识别导入课表',
tt_periods: '编辑作息节次',
tt_clear: '清空该节',
tt_room: '教室',
tt_teacher: '教师',
tt_week_scope: '单双周',
tt_both: '每周',
tt_err_rolled_back: '导入失败，已安全回滚全部更改：{msg}',
tt_err_pdf_engine: '离线 PDF 引擎未能加载。',
tt_err_ocr_engine: '离线文字识别引擎未能加载。',
tt_err_image: '无法解码此图片文件。',
tt_err_pdf: '无法读取此 PDF（可能已损坏或受密码保护）。',
tt_imp_title: '离线课表识别与导入',
tt_imp_drop: '拖放 PDF / 照片 / 截图、点击选择文件，或按 Ctrl/⌘+V 粘贴图片',
tt_imp_paste_toggle: '粘贴文本或 Excel / 表格内容',
tt_imp_apply: '确认导入课表',
tt_imp_sync_periods: '同步识别到的节次作息时间',
tt_imp_replace: '覆盖已有冲突课程（默认跳过）',
tt_set_week: '设为本周',
tt_subj_req: '请先选择科目（或点击清除时段）。',
studio_focus: '专注与学时',
studio_focus_desc: '番茄钟、正计时秒表、学时统计与专注提示音',
studio_records: 'GPA 与成绩',
studio_records_desc: '成绩趋势图、SHSID GPA (Art=1 与自定义学分) 及成绩册',
studio_math: '数学工具',
studio_math_desc: '6 列科学计算器、方程求解、函数绘图与单位换算',
studio_recall: '闪卡与记忆',
studio_recall_desc: 'FSRS 间隔重复闪卡、生词本与错题复习',
studio_writing: '写作与引用',
studio_writing_desc: '论文大纲、中英字数统计与 MLA/APA 引用格式',
studio_utils: '理科速查与工具',
studio_utils_desc: '元素周期表电子排布、公式表、考试倒计时与考勤阅读',
breath_title: '开始前先做一次深呼吸',
qc_show_hint: '显示提示',
qc_hide_hint: '隐藏提示',
qc_try_example: '填入示例',
notes_fast_list: '笔记列表',
notes_new: '+ 新建笔记',
notes_search_ph: '搜索标题、正文或标签…',
notes_starred: '星标',
notes_empty: '此处尚无笔记。点击“+ 新建笔记”开始记录。',
notes_body: '笔记',
valley_almanac: '概要',
valley_enable_btn: '开启',
valley_disabled_msg: '已隐藏。',
valley_clock: '钟楼',
valley_hearth: '壁炉',
valley_prosperity: '营建',
valley_open_village: '打开 →',
valley_lush: '常青深松',
valley_spring: '初融春雪',
valley_summer: '夏至夜灯',
valley_autumn: '秋尽灰烬',
valley_winter: '冬至寂雪',
replay_guide_btn: '重播新手引导',
forecast_due: '按截止日',
forecast_spread: '均匀分摊',
forecast_busiest: '最忙一天',
rec_weighted_gpa: '加权 GPA',
rec_scored_items: '已评分项',
rec_overall_gpa: '总 GPA',
rec_gpa_unavailable: 'SHSID GPA 模块暂不可用。',
alarm_sub: '与作业和课表自动实时同步',
alarm_add: '+ 添加',
alarm_synced_head: '同步学习铃声',
alarm_custom_head: '自定义闹钟',
alarm_empty: '暂无待交警报 —— 新作业上交、重要任务与 ICTA/测验会自动同步到这里。',
alarm_custom_empty: '暂无自定义闹钟，点击“+ 添加”即可设置日常提醒。',
alarm_lead_label: '课前提醒',
alarm_icta_eve_label: '测验前晚',
alarm_sound: '铃声',
alarm_test: '试听响铃',
alarm_notif_enable: '开启系统通知',
alarm_notif_on: '通知已开启',
alarm_snooze: '稍后 5 分钟',
alarm_stop: '关闭',
alarm_hand_in_done: '标为已上交',
alarm_handin_msg: '距离上交还有 {m} 分钟',
alarm_icta_tom_msg: '明天有 ICTA / 测验',
alarm_icta_today_msg: '今天有 ICTA / 测验',
alarm_high_msg: '重要优先任务',
alarm_repeat_once: '单次',
alarm_repeat_daily: '每天',
alarm_repeat_weekdays: '工作日',
alarm_save: '保存闹钟',
alarm_delete: '删除',
alarm_label_ph: '例：带物理实验记录本',
alarm_days_label: '重复',
alarm_link_label: '关联科目（可选）',
alarm_none_link: '通用',
alarm_next_bell: '下一响铃',
alarm_cmd_meta: '极简像素学习闹钟与测验同步提醒',
back_to_study: '← 返回工具',
math_invalid_base: '当前进制下数字格式无效。',
prev_month: '上个月',
next_month: '下个月',
event_edit: '编辑日程',
event_repeat: '重复周期',
repeat_none: '不重复',
repeat_daily: '每天',
repeat_weekly: '每周',
repeat_monthly: '每月',
after_school_title: '今日课程已结束',
after_school_sub: '安排可控的晚间专注时段，保持节奏与休息。',
now_eyebrow: '正在进行',
up_next_eyebrow: '下一节',
no_classes_today: '今日暂无排课',
ends_in: '距下课 {m} 分钟 · {room}',
starts_in: '{m} 分钟后上课 · {room}',
budget_title: '今夜之重',
budget_title_today: '今日之重',
budget_calm: '任务量轻松。',
budget_steady: '任务量可控，优先完成这 3 项。',
budget_steady_today: '任务量可控，优先完成这 3 项。',
budget_heavy: '任务偏多，建议顺延部分任务。',
budget_clear: '今夜无事相迫。',
budget_clear_today: '今日无事相迫。',
budget_custom: '自定义',
budget_custom_ph: '如 6h',
budget_custom_err: '请输入 15m–12h（如 6h、1.5h、45m）。',
top3_title: '今日前三',
top3_title_today: '今日前三',
see_all_tasks: '查看全部 ({n})',
month_toggle: '月视图',
hide_month: '收起月视图',
add_event: '+ 日程',
digest_title: '今日完成',
digest_val: '已专注 {mins} 分钟 · 完成 {done} 项',
task_open: '待完成',
task_soon: '近期截止',
task_exams: '测验/大考',
task_done: '已完成',
task_all_subj: '全部科目',
task_tab_list: '列表',
task_tab_forecast: '工作量预测',
task_tab_matrix: '四象限',
forgive_title: '{n} 项逾期未完成任务',
forgive_sub: '选择：安排到今晚、顺延到明天，或删除。',
forgive_sub_today: '选择：安排到今天、顺延到明天，或删除。',
forgive_tonight: '纳入今夜',
forgive_today: '纳入今日',
forgive_tomorrow: '延至明日',
forgive_moved: '已重决 {n} 项。',
matrix_q1: 'Q1 · 立即完成',
matrix_q2: 'Q2 · 计划安排',
matrix_q3: 'Q3 · 快速处理',
matrix_q4: 'Q4 · 稍后轻任务'
}
};
function st(key, vars) {
const table = isZh() ? STUDY_DICT.zh : STUDY_DICT.en;
if (Object.prototype.hasOwnProperty.call(table, key)) {
let str = table[key];
if (vars) {
for (const k of Object.keys(vars)) {
str = str.split(`{${k}}`).join(String(vars[k]));
}
}
return str;
}
return t(key, vars);
}
Object.defineProperty(__exp, "st", { enumerable: true, get: () => st });
Object.defineProperty(__exp, "STUDY_DICT", { enumerable: true, get: () => STUDY_DICT });
});
__def("features/study/focus-studio.js", function(__req, __exp) {
const { clear, el } = __req("ui/dom.js");
const { icon } = __req("ui/icons.js");
const { isZh, t } = __req("core/i18n.js");
const { st } = __req("features/study/study-i18n.js");
const { getStore, getU } = __req("core/env.js");
const { getUnifiedTasks } = __req("core/tasks.js");
const { getChunk } = __req("core/chunks.js");
const { ensureNotesDeskLoaded } = __req("core/loader.js");
const { getComputeClient } = __req("core/compute-client.ts");
const { buildCopilotContext } = __req("copilot/context-graph.ts");
const { completeFocusSession, fmtTimer, getFocusSnapshot, startFocusTask, subscribeFocusChange, toggleFocusRunning } = __req("ui/focus-dock.js");
const { showToast } = __req("ui/toast.js");
let subTab = 'timer';
let studyLogScale = 'balanced';
let studyLogRange = 'all';
let presetMins = 25;
let withBreath = true;
let boundTaskIdx = 0;
let copilotOpen = true;
let swMs = 0;
let swRun = false;
let swStart = 0;
let swTimer = null;
let swLaps = [];
function resetFocusStudioState() {
subTab = 'timer';
presetMins = 25;
withBreath = true;
boundTaskIdx = 0;
swMs = 0;
swRun = false;
swStart = 0;
swLaps = [];
if (swTimer) {
clearInterval(swTimer);
swTimer = null;
}
}
function stopSwTimer() {
if (swTimer) {
clearInterval(swTimer);
swTimer = null;
}
}
function habitStreak(hb, today, u) {
const log = hb?.log || {};
let cursor = log[today] ? today : u.addDays(today, -1);
let count = 0;
while (log[cursor]) {
count++;
cursor = u.addDays(cursor, -1);
}
return count;
}
function buildCopilotDrawer(task, store, u, ctx) {
const zh = isZh();
const todayKey = u.today();
const req = {
taskId: String(task?.id || ''),
title: String(task?.title || ''),
subjectId: String(task?.subjectId || ''),
notes: [
...(store.all('folio_note') || []).filter((n) => n && !n._del && !n.unspoken),
...(store.all('notes') || []).filter((n) => n && !n._del && !n.unspoken)
].map((n) => ({
id: String(n.id),
title: String(n.title || ''),
body: String(n.body || ''),
tags: Array.isArray(n.tags) ? n.tags : [],
subjectId: String(n.subjectId || '')
})),
mistakes: (store.all('mistakes') || []).filter((m) => m && !m._del).map((m) => ({
id: String(m.id),
topic: String(m.topic || ''),
fix: String(m.fix || ''),
subjectId: String(m.subjectId || ''),
reviewed: Boolean(m.reviewed)
})),
flashcards: (store.all('flashcards') || []).filter((f) => f && !f._del).map((f) => ({
id: String(f.id),
subjectId: String(f.subjectId || ''),
nextReview: f.nextReview ? String(f.nextReview) : '',
due: f.due ? String(f.due) : ''
})),
todayKey
};
const wrap = el('div', { className: 'card card--pad stack', 'data-testid': 'focus-copilot-drawer' });
const bodySlot = el('div', 'stack');
bodySlot.hidden = !copilotOpen;
const toggleBtn = el('button', {
type: 'button',
className: 'btn btn--xs btn--ghost',
'aria-expanded': String(copilotOpen),
text: copilotOpen ? (zh ? '收起' : 'Hide') : (zh ? '展开' : 'Show'),
onClick: () => {
copilotOpen = !copilotOpen;
bodySlot.hidden = !copilotOpen;
toggleBtn.setAttribute('aria-expanded', String(copilotOpen));
toggleBtn.textContent = copilotOpen ? (zh ? '收起' : 'Hide') : (zh ? '展开' : 'Show');
}
});
const renderHits = (out) => {
clear(bodySlot);
if (out.dueFlashcardsCount > 0) {
bodySlot.appendChild(el('button', {
type: 'button',
className: 'btn btn--xs btn--soft',
text: zh ? `相关待复习闪卡 · ${out.dueFlashcardsCount} 张 →` : `Due Recall · ${out.dueFlashcardsCount} cards →`,
onClick: () => ctx?.navigate?.('study', 'recall')
}));
}
if (out.notes?.length) {
for (const n of out.notes) {
bodySlot.appendChild(el('div', 'kv-row',
el('div', null,
el('strong', { text: n.title }),
n.snippet ? el('div', { className: 'cmdk__meta', text: n.snippet }) : null,
n.formulas?.length ? el('div', { className: 'cmdk__meta mono', text: n.formulas.join(' · ') }) : null
),
el('button', {
type: 'button',
className: 'btn btn--xs btn--soft',
text: zh ? '打开笔记' : 'Open Note',
onClick: () => {
ensureNotesDeskLoaded().then(() => {
getChunk('notes')?.openOfficialEditor?.({ noteId: n.id });
});
}
})
));
}
}
if (out.mistakes?.length) {
for (const m of out.mistakes) {
bodySlot.appendChild(el('div', { className: 'cmdk__meta', text: `⚠ ${m.topic}${m.fix ? ` -> ${m.fix}` : ''}` }));
}
}
if (!out.notes?.length && !out.mistakes?.length && !out.dueFlashcardsCount) {
bodySlot.appendChild(el('div', { className: 'cmdk__meta', text: zh ? '暂无关联笔记或错题。' : 'No linked notes or mistakes for this task yet.' }));
}
};
renderHits(buildCopilotContext(req));
getComputeClient().copilotContext(req, ctx?.scope?.signal).then((res) => {
if (!ctx?.scope?.signal?.aborted && res) renderHits(res);
}).catch(() => {});
wrap.appendChild(el('div', 'card__head',
el('div', 'card__title', el('span', { text: zh ? '关联笔记与闪卡' : 'Related Notes & Flashcards' })),
toggleBtn
));
wrap.appendChild(bodySlot);
return wrap;
}
function renderFocusStudio(ctx) {
const store = getStore();
const u = getU();
const root = el('div', 'stack');
const slot = el('div', 'stack');
const draw = () => {
clear(slot);
if (subTab === 'timer') {
const snap = getFocusSnapshot();
const openTasks = getUnifiedTasks({ includeDone: false }, { store });
if (snap.task) {
slot.appendChild(el('div', 'card card--pad focus-hero',
el('span', { className: 'chip chip--accent', text: snap.task.title }),
el('div', { className: 'focus-clock', text: snap.breathingSec > 0 ? `${snap.breathingSec}s` : fmtTimer(snap.remainSec) }),
el('div', 'row',
el('button', {
type: 'button',
className: 'btn btn--sm',
text: snap.breathingSec > 0 ? t('breath_skip') : (snap.running ? t('focus_pause') : t('focus_resume')),
onClick: () => { toggleFocusRunning(); draw(); }
}),
el('button', {
type: 'button',
className: 'btn btn--sm btn--primary',
text: t('focus_done'),
onClick: () => { completeFocusSession(); draw(); }
})
)
));
slot.appendChild(buildCopilotDrawer(snap.task, store, u, ctx));
} else {
const taskSel = el('select', 'select',
el('option', { value: '-1', text: isZh() ? '自由专注（不绑定具体任务）' : 'Free deep-work session' }),
...openTasks.map((tk, i) => el('option', { value: String(i), text: tk.title }))
);
taskSel.value = openTasks.length && boundTaskIdx >= 0 && boundTaskIdx < openTasks.length ? String(boundTaskIdx) : '-1';
taskSel.addEventListener('change', () => { boundTaskIdx = Number(taskSel.value); draw(); });
const breathChk = el('input', { type: 'checkbox', className: 'px-check', checked: withBreath });
breathChk.addEventListener('change', () => { withBreath = breathChk.checked; });
slot.appendChild(el('div', 'card card--pad focus-hero',
el('div', { className: 'focus-clock', text: fmtTimer(presetMins * 60) }),
el('div', 'seg', ...[15, 25, 45, 60].map((m) => el('button', {
type: 'button',
className: `seg__btn${presetMins === m ? ' is-active' : ''}`,
text: `${m}m`,
onClick: () => { presetMins = m; draw(); }
}))),
taskSel,
el('label', 'row', breathChk, el('span', { className: 'cmdk__meta', text: st('breath_title') })),
el('button', {
type: 'button',
className: 'btn btn--primary',
onClick: () => {
const sel = boundTaskIdx >= 0 ? openTasks[boundTaskIdx] : null;
startFocusTask({
id: sel ? sel.id : `free_${Date.now()}`,
kind: sel ? sel.kind : 'free',
title: sel ? sel.title : (isZh() ? '深度专注' : 'Deep Focus'),
subjectId: sel?.subjectId || '',
estMinutes: presetMins,
withBreath
});
draw();
}
}, icon('play', 16), el('span', { text: t('focus_btn') }))
));
const previewTask = boundTaskIdx >= 0 ? openTasks[boundTaskIdx] : null;
if (previewTask) slot.appendChild(buildCopilotDrawer(previewTask, store, u, ctx));
}
return;
}
if (subTab === 'stopwatch') {
const disp = el('div', { className: 'focus-clock', text: fmtTimer(swMs / 1000) });
const fmtMs = (ms) => {
const s = Math.floor(ms / 1000);
const cs = Math.floor((ms % 1000) / 10);
return `${fmtTimer(s)}.${String(cs).padStart(2, '0')}`;
};
disp.textContent = fmtMs(swMs);
const tickSw = () => {
stopSwTimer();
if (!swRun) return;
swTimer = setInterval(() => {
swMs = Date.now() - swStart;
disp.textContent = fmtMs(swMs);
}, 50);
};
tickSw();
slot.appendChild(el('div', 'card card--pad focus-hero',
disp,
el('div', 'row row--wrap',
el('button', {
type: 'button',
className: 'btn btn--sm btn--primary',
text: swRun ? t('focus_pause') : t('focus_btn'),
onClick: () => {
if (swRun) {
swMs = Date.now() - swStart;
swRun = false;
if (swTimer) clearInterval(swTimer);
} else {
swStart = Date.now() - swMs;
swRun = true;
tickSw();
}
draw();
}
}),
el('button', {
type: 'button',
className: 'btn btn--sm',
text: isZh() ? '计次' : 'Lap',
disabled: !swRun,
onClick: () => { swLaps.unshift(fmtMs(Date.now() - swStart)); draw(); }
}),
el('button', {
type: 'button',
className: 'btn btn--sm btn--ghost',
text: isZh() ? '重置' : 'Reset',
onClick: () => { swRun = false; swMs = 0; swLaps = []; if (swTimer) clearInterval(swTimer); draw(); }
})
),
...swLaps.slice(0, 8).map((l, idx) => el('div', 'kv-row', el('span', { text: `#${swLaps.length - idx}` }), el('span', { className: 'mono', text: l })))
));
return;
}
if (subTab === 'log') {
const todayKey = u.today();
const cutoff7 = u.addDays(todayKey, -6);
const rawSessions = store.all('studySessions').filter((s) => !s._del).slice().reverse();
const sessions = studyLogRange === '7d'
? rawSessions.filter((s) => !s.date || s.date >= cutoff7)
: rawSessions;
const totalMins = sessions.reduce((acc, s) => acc + (Number(s.minutes) || 0), 0);
const maxMins = Math.max(1, ...sessions.map((s) => Number(s.minutes) || 0));
const rangeSel = el('select', { className: 'select', 'data-testid': 'studylog-date-filter', 'aria-label': isZh() ? '时间范围' : 'Range' },
el('option', { value: 'all', text: isZh() ? '全部' : 'All' }),
el('option', { value: '7d', text: isZh() ? '近 7 天' : 'Last 7d' })
);
rangeSel.value = studyLogRange;
rangeSel.style.maxWidth = '110px';
rangeSel.addEventListener('change', () => { studyLogRange = rangeSel.value; draw(); });
const scaleSeg = el('div', { className: 'seg', role: 'tablist', 'data-testid': 'studylog-scale-seg' },
...[['balanced', isZh() ? '均衡' : 'Balanced'], ['linear', isZh() ? '线性' : 'Linear']].map(([k, lbl]) => el('button', {
type: 'button',
role: 'tab',
'aria-selected': String(studyLogScale === k),
className: `seg__btn${studyLogScale === k ? ' is-active' : ''}`,
text: lbl,
onClick: () => { studyLogScale = k; draw(); }
}))
);
slot.appendChild(el('div', 'card card--pad stack',
el('div', 'row row--between row--wrap',
el('strong', { text: isZh() ? '学习记录' : 'Study Sessions' }),
el('div', 'row row--wrap',
rangeSel,
scaleSeg,
el('span', { className: 'chip chip--accent mono', text: `${sessions.length} · ${u.fmtMinutes(totalMins)}` })
)
),
...(sessions.length ? sessions.slice(0, 20).map((s) => {
const m = Number(s.minutes) || 0;
const pct = studyLogScale === 'balanced'
? Math.round(Math.sqrt(Math.max(0, m) / maxMins) * 100)
: Math.round((Math.max(0, m) / maxMins) * 100);
return el('div', 'kv-row',
el('div', { style: { minWidth: '0', flex: '1 1 160px' } },
el('strong', { text: s.note || store.subjectName(s.subjectId) || 'Focus' }),
el('div', { className: 'cmdk__meta', text: s.date || '' }),
el('div', { className: 'vanir-studylog-bar', style: { width: `${Math.max(4, pct)}%`, marginTop: '4px' } })
),
el('div', 'row',
el('button', {
type: 'button',
className: 'btn btn--xs btn--ghost mono',
'aria-label': 'Add 5 minutes',
text: '+5m',
onClick: () => { store.patch('studySessions', s.id, { minutes: m + 5 }); draw(); }
}),
el('span', { className: 'mono chip', text: `${m}m` })
)
);
}) : [el('div', { className: 'empty', text: t('task_empty') })])
));
return;
}
const today = u.today();
const days = [];
for (let i = 6; i >= 0; i--) days.push(u.addDays(today, -i));
const habits = store.all('habits').filter((h) => h && !h._del);
const newInp = el('input', { type: 'text', className: 'input', placeholder: isZh() ? '例如：背诵 20 个单词' : 'e.g. Read 20 pages daily' });
slot.appendChild(el('div', 'card card--pad stack',
el('div', 'row',
newInp,
el('button', {
type: 'button',
className: 'btn btn--sm btn--primary',
text: t('add'),
onClick: () => {
if (!newInp.value.trim()) return;
store.add('habits', { title: newInp.value.trim(), log: {}, createdAt: new Date().toISOString() });
showToast(t('toast_saved'), 'ok');
draw();
}
})
),
...(habits.length ? habits.map((hb) => {
const streak = habitStreak(hb, today, u);
return el('div', 'kv-row',
el('div', 'row',
el('strong', { text: hb.title }),
streak > 0 ? el('span', { className: 'chip chip--accent mono', text: `${streak}d` }) : null
),
el('div', 'row',
...days.map((dk) => {
const on = Boolean(hb.log?.[dk]);
return el('button', {
type: 'button',
className: `btn btn--xs${on ? ' btn--primary' : ''}`,
text: u.fromKey(dk).getDate().toString(),
onClick: () => {
const nextLog = { ...(hb.log || {}), [dk]: !on };
store.patch('habits', hb.id, { log: nextLog });
draw();
}
});
}),
el('button', {
type: 'button',
className: 'btn btn--xs btn--ghost',
'aria-label': t('delete'),
text: '✕',
onClick: () => { store.remove('habits', hb.id); draw(); }
})
)
);
}) : [el('div', { className: 'empty', text: t('task_empty') })])
));
};
const unsubFocus = subscribeFocusChange(() => {
if (subTab === 'timer') draw();
});
ctx.scope?.onCleanup(() => {
unsubFocus();
stopSwTimer();
});
const tabs = el('div', { className: 'seg', role: 'tablist' }, ...[
['timer', isZh() ? '专注计时' : 'Timer'],
['stopwatch', isZh() ? '秒表' : 'Stopwatch'],
['log', isZh() ? '学习记录' : 'Study log'],
['habits', isZh() ? '习惯打卡' : 'Habits']
].map(([id, lbl]) => el('button', {
type: 'button',
role: 'tab',
'aria-selected': String(subTab === id),
className: `seg__btn${subTab === id ? ' is-active' : ''}`,
text: lbl,
onClick: () => {
if (id !== 'stopwatch') stopSwTimer();
subTab = id;
Array.from(tabs.children).forEach((b, i) => {
const active = ['timer', 'stopwatch', 'log', 'habits'][i] === id;
b.classList.toggle('is-active', active);
b.setAttribute('aria-selected', String(active));
});
draw();
}
})));
root.appendChild(tabs);
root.appendChild(slot);
draw();
return root;
}
Object.defineProperty(__exp, "resetFocusStudioState", { enumerable: true, get: () => resetFocusStudioState });
Object.defineProperty(__exp, "renderFocusStudio", { enumerable: true, get: () => renderFocusStudio });
});
__def("features/study/records-studio.js", function(__req, __exp) {
const { clear, el } = __req("ui/dom.js");
const { isZh, t } = __req("core/i18n.js");
const { st } = __req("features/study/study-i18n.js");
const { getCalc, getShsidGpa, getStore, getU } = __req("core/env.js");
let recTab = 'gpa';
const locText = (v) => (v && typeof v === 'object' ? (isZh() ? (v.zh || v.en || '') : (v.en || v.zh || '')) : String(v || ''));
function loadGpaState(G) {
const store = getStore();
let raw = store?.settings?.()?.gpaModel;
let migrated = false;
if (!raw || typeof raw !== 'object') {
try {
const legacy = localStorage.getItem('shsid.gpa.v1');
if (legacy) {
raw = JSON.parse(legacy);
migrated = Boolean(raw && typeof raw === 'object');
}
} catch (_) {}
}
const clean = G.sanitizeState(raw);
if (migrated && store?.setSettings) {
try {
store.setSettings({ gpaModel: JSON.parse(JSON.stringify(clean)) });
localStorage.removeItem('shsid.gpa.v1');
} catch (_) {}
}
return clean;
}
function saveGpaState(state) {
const store = getStore();
if (!store?.setSettings) return;
try {
store.setSettings({ gpaModel: JSON.parse(JSON.stringify(state)) });
} catch (_) {}
}
function renderGpaPane() {
const G = getShsidGpa();
if (!G) return el('div', { className: 'empty', text: st('rec_gpa_unavailable') });
const state = loadGpaState(G);
const root = el('div', 'stack');
const draw = () => {
clear(root);
const schedules = G.schedulesForGrade(state.grade);
const schedule = G.scheduleById(state.scheduleId);
const live = G.computeState(state);
const semData = live.semesters[state.activeSemester];
const semInputs = state.semesters[state.activeSemester] || {};
const gradeSel = el('select', { className: 'select', 'aria-label': isZh() ? '年级' : 'Grade' },
...G.GRADES.map((g) => el('option', { value: String(g), text: isZh() ? `${g} 年级` : `Grade ${g}` }))
);
gradeSel.value = String(state.grade);
gradeSel.addEventListener('change', () => {
state.grade = Number(gradeSel.value);
const nextList = G.schedulesForGrade(state.grade);
state.scheduleId = nextList[0].id;
Object.assign(state, G.sanitizeState(state));
saveGpaState(state);
draw();
});
const schSel = el('select', { className: 'select', 'aria-label': isZh() ? '课程方案' : 'Schedule' },
...schedules.map((sc) => el('option', { value: sc.id, text: locText(sc.label) }))
);
schSel.value = schedule.id;
schSel.addEventListener('change', () => {
state.scheduleId = schSel.value;
Object.assign(state, G.sanitizeState(state));
saveGpaState(state);
draw();
});
const semSeg = el('div', { className: 'seg', role: 'tablist' }, ...[['s1', isZh() ? '第一学期' : 'Sem 1'], ['s2', isZh() ? '第二学期' : 'Sem 2']].map(([k, lbl]) => el('button', {
type: 'button',
role: 'tab',
'aria-selected': String(state.activeSemester === k),
className: `seg__btn${state.activeSemester === k ? ' is-active' : ''}`,
text: lbl,
onClick: () => { state.activeSemester = k; saveGpaState(state); draw(); }
})));
const uwSeg = el('div', { className: 'seg', role: 'tablist', 'data-testid': 'gpa-unweighted-seg' },
...[['simple', isZh() ? '按课程' : 'By Course'], ['credit', isZh() ? '按学分' : 'By Credit']].map(([mode, lbl]) => el('button', {
type: 'button',
role: 'tab',
'aria-selected': String((state.unweightedMode || 'simple') === mode),
className: `seg__btn${(state.unweightedMode || 'simple') === mode ? ' is-active' : ''}`,
text: lbl,
onClick: () => {
state.unweightedMode = mode;
saveGpaState(state);
draw();
}
}))
);
const syncGradesBtn = el('button', {
type: 'button',
className: 'btn btn--xs btn--soft',
'data-testid': 'gpa-sync-grades-btn',
text: isZh() ? '从我的成绩同步' : 'Sync from My Grades',
onClick: () => {
const calc = getCalc();
const store = getStore();
if (!calc || !store) return;
const hw = (store.all('homework') || []).filter((x) => x && !x._del);
const computed = calc.compute(hw, { cutoff: store.settings().cutoff || '' });
let updated = 0;
for (const slotDef of schedule.slots) {
const sTitle = String(locText(slotDef.label) || slotDef.id).toLowerCase();
const subj = store.activeSubjects().find((s) => {
const nm = String(store.subjectName(s.id) || '').toLowerCase();
return nm && (sTitle.includes(nm) || nm.includes(sTitle));
});
if (!subj) continue;
const avg = computed.bySubject?.[subj.id]?.numberAverage;
if (avg === null || avg === undefined) continue;
const curInp = semInputs[slotDef.id] || { level: slotDef.levels[0].id, score: '', credit: '', customGpa: '', offset: '' };
curInp.score = String(Math.round(avg * 10) / 10);
const wanted = String(curInp.level || '');
const hasLv = slotDef.levels.some((l) => l.id === wanted);
if (!hasLv) {
const fallbackLv = wanted === 'H+' ? 'H' : wanted === 'S+' ? 'S' : slotDef.levels[0].id;
curInp.level = slotDef.levels.some((l) => l.id === fallbackLv) ? fallbackLv : slotDef.levels[0].id;
}
semInputs[slotDef.id] = curInp;
updated++;
}
if (updated > 0) { saveGpaState(state); draw(); }
}
});
const toggleVeil = (e) => e.currentTarget?.classList?.toggle('is-revealed');
const veilAttrs = (text) => ({
className: 'stat-tile__val score-veil',
role: 'button',
tabIndex: 0,
'aria-label': isZh() ? '点击显隐数值' : 'Toggle veiled score',
onClick: toggleVeil,
onKeydown: (e) => {
if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleVeil(e); }
},
text
});
const weightedValEl = el('div', veilAttrs(live.weightedGPA === null ? '—' : live.weightedGPA.toFixed(3)));
const unweightedValEl = el('div', veilAttrs(live.unweightedGPA === null ? '—' : live.unweightedGPA.toFixed(3)));
const semCredValEl = el('div', { className: 'stat-tile__val', text: String(semData.credits || 0) });
const maxValEl = el('div', veilAttrs(live.maxGPA?.gpa ? live.maxGPA.gpa.toFixed(3) : '—'));
const hero = el('div', 'stat-row',
el('div', 'stat-tile',
el('span', { className: 'stat-tile__label', text: isZh() ? '累计加权 GPA' : 'Weighted GPA' }),
weightedValEl
),
el('div', 'stat-tile',
el('span', { className: 'stat-tile__label', text: isZh() ? '未加权均分' : 'Unweighted' }),
unweightedValEl
),
el('div', 'stat-tile',
el('span', { className: 'stat-tile__label', text: isZh() ? '当前学期学分' : 'Sem Credits' }),
semCredValEl
),
el('div', 'stat-tile',
el('span', { className: 'stat-tile__label', text: isZh() ? '方案上限' : 'Max Possible' }),
maxValEl
)
);
const badgeMap = new Map();
const refreshLiveTotals = () => {
const nextLive = G.computeState(state);
const nextSem = nextLive.semesters[state.activeSemester];
weightedValEl.textContent = nextLive.weightedGPA === null ? '—' : nextLive.weightedGPA.toFixed(3);
unweightedValEl.textContent = nextLive.unweightedGPA === null ? '—' : nextLive.unweightedGPA.toFixed(3);
semCredValEl.textContent = String(nextSem.credits || 0);
maxValEl.textContent = nextLive.maxGPA?.gpa ? nextLive.maxGPA.gpa.toFixed(3) : '—';
for (const [sid, bNode] of badgeMap.entries()) {
const rr = nextSem.rows.find((row) => row.slot.id === sid);
bNode.textContent = rr?.selected ? `${rr.score.badge} · ${rr.value.toFixed(2)}${rr.isCustomGpa ? ' *' : ''}` : '';
}
};
const gridCols = { gridTemplateColumns: 'minmax(115px, 1.25fr) minmax(66px, 0.65fr) minmax(72px, 0.72fr) minmax(58px, 0.55fr) minmax(64px, 0.58fr) minmax(78px, 0.72fr)', minWidth: '520px' };
const rowsEl = el('div', 'stack');
rowsEl.appendChild(el('div', { className: 'gpa-slot', style: gridCols },
el('span', { className: 'field__label', text: isZh() ? '课程' : 'Subject' }),
el('span', { className: 'field__label', text: isZh() ? '等级' : 'Level' }),
el('span', { className: 'field__label', text: isZh() ? '分数' : 'Score' }),
el('span', { className: 'field__label', text: isZh() ? '学分' : 'Credits' }),
el('span', { className: 'field__label', text: isZh() ? '加权偏移' : 'Offset' }),
el('span', { className: 'field__label', text: isZh() ? '自定义总评' : 'Overall GPA' })
));
for (const slotDef of schedule.slots) {
const inp = semInputs[slotDef.id] || { level: slotDef.levels[0].id, score: '', credit: '', customGpa: '' };
semInputs[slotDef.id] = inp;
const lvlObj = G.levelOf(slotDef, inp.level);
const r = semData.rows.find((row) => row.slot.id === slotDef.id);
const badgeEl = el('span', { className: 'cmdk__meta mono', style: { marginLeft: '6px' }, text: r?.selected ? `${r.score.badge} · ${r.value.toFixed(2)}${r.isCustomGpa ? ' *' : ''}` : '' });
badgeMap.set(slotDef.id, badgeEl);
const slotTitle = locText(slotDef.label) || slotDef.id;
const lvlSel = el('select', { className: 'select', 'aria-label': `${slotTitle} level` },
...slotDef.levels.map((lv) => el('option', { value: lv.id, text: locText(lv.label) }))
);
lvlSel.value = inp.level;
lvlSel.addEventListener('change', () => {
inp.level = lvlSel.value;
saveGpaState(state);
draw();
});
const scoreInp = el('input', { type: 'text', className: 'input', value: inp.score || '', placeholder: '95 / A' });
scoreInp.addEventListener('input', () => {
inp.score = scoreInp.value;
saveGpaState(state);
refreshLiveTotals();
});
scoreInp.addEventListener('change', () => {
inp.score = scoreInp.value;
saveGpaState(state);
draw();
});
const defCredit = lvlObj.credit || slotDef.credit;
const credInp = el('input', {
type: 'number',
className: 'input',
min: 0.5,
max: 20,
step: 0.5,
value: inp.credit !== '' && inp.credit !== undefined ? String(inp.credit) : '',
placeholder: String(defCredit),
'aria-label': `${slotTitle} credits`
});
credInp.addEventListener('input', () => {
const v = Number(credInp.value);
inp.credit = (!credInp.value.trim() || !isFinite(v) || v <= 0 || v > 20) ? '' : v;
saveGpaState(state);
refreshLiveTotals();
});
credInp.addEventListener('change', () => {
const v = Number(credInp.value);
inp.credit = (!credInp.value.trim() || !isFinite(v) || v <= 0 || v > 20) ? '' : v;
saveGpaState(state);
draw();
});
const autoVal = (!r?.isCustomGpa && r?.selected && r?.value !== null)
? r.value.toFixed(2)
: (isZh() ? '自动' : 'Auto');
const customGpaInp = el('input', {
type: 'number',
className: 'input',
'data-testid': 'gpa-custom-overall-input',
'data-slot-id': slotDef.id,
min: 0,
max: 5,
step: 0.01,
value: inp.customGpa !== '' && inp.customGpa !== undefined ? String(inp.customGpa) : '',
placeholder: autoVal,
'aria-label': `${slotTitle} custom overall GPA`
});
const applyCustomGpa = () => {
const rawG = customGpaInp.value.trim();
const vG = Number(rawG);
inp.customGpa = (!rawG || !isFinite(vG) || vG < 0 || vG > 5) ? '' : Math.round(vG * 1000) / 1000;
saveGpaState(state);
};
customGpaInp.addEventListener('input', () => { applyCustomGpa(); refreshLiveTotals(); });
customGpaInp.addEventListener('change', () => { applyCustomGpa(); draw(); });
const offInp = el('input', {
type: 'number',
className: 'input',
'data-testid': `gpa-row-offset-${slotDef.id}`,
min: -1.5,
max: 1.5,
step: 0.05,
value: inp.offset !== '' && inp.offset !== undefined ? String(inp.offset) : '',
placeholder: String(lvlObj.offset ?? 0),
'aria-label': `${slotTitle} offset`
});
const applyOffset = () => {
const rawO = offInp.value.trim();
const vO = Number(rawO);
inp.offset = (!rawO || !isFinite(vO) || vO < -1.5 || vO > 1.5) ? '' : Math.round(vO * 1000) / 1000;
saveGpaState(state);
};
offInp.addEventListener('input', () => { applyOffset(); refreshLiveTotals(); });
offInp.addEventListener('change', () => { applyOffset(); draw(); });
rowsEl.appendChild(el('div', { className: 'gpa-slot', style: gridCols },
el('div', null,
el('strong', { text: slotTitle }),
badgeEl
),
lvlSel,
scoreInp,
credInp,
offInp,
customGpaInp
));
}
root.appendChild(el('div', 'card card--pad stack',
el('div', 'row row--wrap row--between',
el('div', 'row row--wrap', gradeSel, schSel, semSeg),
el('div', 'row row--wrap', uwSeg, syncGradesBtn)
),
hero,
el('div', 'vanir-study-table-wrap', rowsEl)
));
};
draw();
return root;
}
function parseSubjectOverride(raw, calc) {
const str = String(raw ?? '').trim();
if (!str) return null;
const up = str.toUpperCase();
if (calc?.isLetter?.(up)) {
return { gpa: calc.POINTS[up], label: up };
}
const hasPct = str.endsWith('%');
const num = Number(hasPct ? str.slice(0, -1).trim() : str);
if (!isFinite(num) || num < 0) return null;
if (!hasPct && num <= 5 && (str.includes('.') || num <= 4.5)) {
return { gpa: Math.round(num * 1000) / 1000, label: num.toFixed(2) };
}
if (num <= 100) {
const letter = calc?.letterOf?.(num);
if (letter && calc.POINTS[letter] !== undefined) {
return { gpa: calc.POINTS[letter], label: `${num}% (${letter})` };
}
}
return null;
}
function computeGradesSummary(store, calc) {
const s = store.settings();
const done = store.all('homework').filter((h) => h && !h._del && h.status === 'done' && calc.isScored(h));
const res = calc.compute(done, {
method: s.method || 'mean',
examMethod: s.examMethod || 'points',
cutoff: s.cutoff ?? '',
weights: s.weights,
dailyScore: s.dailyScore,
letterValue: s.letterValue
});
const overrides = { ...(s.subjectScoreOverrides || {}) };
const rows = [];
const seen = new Set();
for (const sub of store.activeSubjects()) {
seen.add(sub.id);
const auto = res.bySubject?.[sub.id] || null;
const rawOvr = overrides[sub.id] ?? '';
const parsedOvr = parseSubjectOverride(rawOvr, calc);
const effGpa = parsedOvr ? parsedOvr.gpa : (auto?.gpa ?? null);
rows.push({ sid: sub.id, name: store.subjectName(sub.id), color: store.subjectColor(sub.id), auto, rawOvr, parsedOvr, effGpa });
}
for (const [sid, b] of Object.entries(res.bySubject || {})) {
if (seen.has(sid)) continue;
const rawOvr = overrides[sid] ?? '';
const parsedOvr = parseSubjectOverride(rawOvr, calc);
const effGpa = parsedOvr ? parsedOvr.gpa : (b?.gpa ?? null);
rows.push({ sid, name: store.subjectName(sid) || sid, color: store.subjectColor(sid), auto: b, rawOvr, parsedOvr, effGpa });
}
const scored = rows.filter((r) => r.effGpa !== null && isFinite(r.effGpa));
const overallGpa = scored.length ? scored.reduce((acc, r) => acc + r.effGpa, 0) / scored.length : res.total.gpa;
return { s, done, res, overrides, rows, overallGpa };
}
function renderGradesPane() {
const store = getStore();
const calc = getCalc();
const root = el('div', 'card card--pad stack');
const draw = () => {
clear(root);
const sum = computeGradesSummary(store, calc);
const saveOvr = (sid, val) => {
const next = { ...(store.settings().subjectScoreOverrides || {}) };
if (!val) delete next[sid];
else next[sid] = val;
store.setSettings({ subjectScoreOverrides: next });
};
const list = sum.rows.map((r) => {
const chipEl = el('span', {
className: 'mono chip',
text: r.effGpa !== null ? `${r.effGpa.toFixed(2)}${r.parsedOvr ? ' *' : (r.auto?.count ? ` (${r.auto.count})` : '')}` : '—'
});
const ovrIn = el('input', {
type: 'text',
className: 'input mono',
'data-testid': 'grades-subject-override-input',
'data-subject-id': r.sid,
value: r.rawOvr,
placeholder: r.auto?.gpa !== null && r.auto?.gpa !== undefined ? r.auto.gpa.toFixed(2) : (isZh() ? '分数 / A+ / 4.2' : '95 / A+ / 4.2'),
'aria-label': `${r.name} overall score override`,
style: { width: '112px', minHeight: '28px', padding: '2px 6px', fontSize: '12px' }
});
ovrIn.addEventListener('change', () => {
saveOvr(r.sid, ovrIn.value.trim());
draw();
});
return el('div', 'kv-row',
el('div', 'row',
el('span', { className: 'taskrow__dot', style: { background: r.color } }),
el('strong', { text: r.name })
),
el('div', 'row',
ovrIn,
r.rawOvr ? el('button', {
type: 'button',
className: 'btn btn--xs btn--ghost',
'aria-label': t('undo'),
text: '×',
onClick: () => { saveOvr(r.sid, ''); draw(); }
}) : null,
chipEl
)
);
});
root.appendChild(el('div', 'stat-row',
el('div', 'stat-tile', el('span', { className: 'stat-tile__label', text: st('rec_weighted_gpa') }), el('div', { className: 'stat-tile__val', 'data-testid': 'grades-overall-gpa', text: sum.overallGpa !== null ? sum.overallGpa.toFixed(3) : '—' })),
el('div', 'stat-tile', el('span', { className: 'stat-tile__label', text: st('rec_scored_items') }), el('div', { className: 'stat-tile__val', text: String(sum.res.counted ?? sum.done.length) }))
));
const ns = 'http://www.w3.org/2000/svg';
const mkSvg = (tag, attrs = {}) => {
const n = document.createElementNS(ns, tag);
for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, String(v));
return n;
};
const pts = sum.done
.map((it) => ({
date: String(it.completedAt || it.dueDate || '').slice(0, 10),
pct: calc?.itemPercent ? calc.itemPercent(it, sum.s.letterValue) : null
}))
.filter((p) => p.pct !== null && isFinite(p.pct))
.sort((a, b) => a.date.localeCompare(b.date));
const trendSvg = mkSvg('svg', { viewBox: '0 0 360 110', class: 'vanir-grade-trend-svg', 'data-testid': 'grades-trend-svg', role: 'img', 'aria-label': 'Grade trend' });
trendSvg.appendChild(mkSvg('line', { x1: 28, y1: 12, x2: 28, y2: 92, stroke: 'currentColor', 'stroke-opacity': '0.25' }));
trendSvg.appendChild(mkSvg('line', { x1: 28, y1: 92, x2: 348, y2: 92, stroke: 'currentColor', 'stroke-opacity': '0.25' }));
if (pts.length >= 1) {
const coords = pts.map((p, i) => {
const x = pts.length === 1 ? 188 : 34 + (i / (pts.length - 1)) * 308;
const y = 92 - Math.max(0, Math.min(100, p.pct)) * 0.78;
return [Math.round(x * 10) / 10, Math.round(y * 10) / 10, p];
});
if (coords.length >= 2) {
trendSvg.appendChild(mkSvg('polyline', {
fill: 'none',
stroke: 'var(--accent)',
'stroke-width': '2.2',
points: coords.map((c) => `${c[0]},${c[1]}`).join(' ')
}));
}
for (const [cx, cy] of coords) {
trendSvg.appendChild(mkSvg('circle', { cx, cy, r: 3.5, fill: 'var(--accent)' }));
}
}
const yLbl100 = mkSvg('text', { x: 4, y: 16, 'font-size': '9', fill: 'currentColor', opacity: '0.6' });
yLbl100.textContent = '100';
const yLbl0 = mkSvg('text', { x: 10, y: 94, 'font-size': '9', fill: 'currentColor', opacity: '0.6' });
yLbl0.textContent = '0';
trendSvg.appendChild(yLbl100);
trendSvg.appendChild(yLbl0);
root.appendChild(el('div', 'card card--quiet card--pad stack',
el('strong', { text: isZh() ? '成绩趋势' : 'Grade Trend' }),
trendSvg
));
const activeSubs = store.activeSubjects();
if (activeSubs.length && calc?.weightsForSubject) {
const weightsBox = el('div', 'stack');
weightsBox.hidden = true;
const wToggle = el('button', {
type: 'button',
className: 'btn btn--xs btn--soft',
'data-testid': 'grades-subject-weights-btn',
text: isZh() ? '分科权重设置' : 'Per-Subject Weights',
onClick: () => { weightsBox.hidden = !weightsBox.hidden; }
});
for (const sub of activeSubs) {
const w = calc.weightsForSubject(sub.id, store.settings());
const saveW = (cat, val) => {
const allSw = { ...(store.settings().subjectWeights || {}) };
const cur = { ...(allSw[sub.id] || w) };
const n = Math.max(0, Math.min(100, Number(val) || 0));
cur[cat] = n;
allSw[sub.id] = cur;
store.setSettings({ subjectWeights: allSw });
};
weightsBox.appendChild(el('div', 'kv-row',
el('span', { text: store.subjectName(sub.id) }),
el('div', 'row row--wrap',
...(calc.CATEGORIES || ['homework', 'test', 'project', 'exam', 'essay']).map((cat) => {
const inp = el('input', {
type: 'number',
className: 'input mono',
min: 0, max: 100, step: 5,
value: String(w[cat] ?? 0),
'aria-label': `${store.subjectName(sub.id)} ${cat} weight`,
style: { width: '52px', padding: '2px 4px', fontSize: '11px' }
});
inp.addEventListener('change', () => saveW(cat, inp.value));
return el('label', 'row', el('span', { className: 'cmdk__meta', text: cat.slice(0, 2).toUpperCase() }), inp);
})
)
));
}
root.appendChild(el('div', 'stack', el('div', 'row', wToggle), weightsBox));
}
root.appendChild(el('p', { className: 'cmdk__meta', text: isZh() ? '可输入各科自定义总评（百分制、等第或 0–5 绩点）覆盖自动计算；留空则自动计算。' : 'Enter a custom subject overall score (%, letter, or 0–5 GPA) to override, or leave blank for auto.' }));
for (const row of (list.length ? list : [el('div', { className: 'empty', text: t('task_empty') })])) {
root.appendChild(row);
}
};
draw();
return root;
}
function renderReportPane() {
const store = getStore();
const u = getU();
const calc = getCalc();
const sum = computeGradesSummary(store, calc);
const s = sum.s;
const todayStr = u.formatDateLong(u.today(), isZh() ? 'zh' : 'en');
const cutoffStr = s.cutoff ? u.formatDateLong(s.cutoff, isZh() ? 'zh' : 'en') : todayStr;
const stats = store.stats();
return el('div', 'card card--pad stack',
el('div', 'row row--between',
el('strong', { text: isZh() ? `成绩简报 · ${todayStr}` : `Academic Report · ${todayStr}` }),
el('button', { type: 'button', className: 'btn btn--sm no-print', text: isZh() ? '打印' : 'Print', onClick: () => globalThis.print() })
),
el('p', { className: 'cmdk__meta', text: isZh() ? `自 ${cutoffStr} 起的已评分记录纳入统计。` : `Only scored work from ${cutoffStr} onwards counts.` }),
el('div', 'stat-row',
el('div', 'stat-tile', el('span', { className: 'stat-tile__label', text: st('rec_overall_gpa') }), el('div', { className: 'stat-tile__val', text: sum.overallGpa !== null ? sum.overallGpa.toFixed(2) : '—' })),
el('div', 'stat-tile', el('span', { className: 'stat-tile__label', text: isZh() ? '已完成任务' : 'Completed' }), el('div', { className: 'stat-tile__val', text: String(stats.done) })),
el('div', 'stat-tile', el('span', { className: 'stat-tile__label', text: isZh() ? '累计专注' : 'Total Focus' }), el('div', { className: 'stat-tile__val', text: u.fmtMinutes(stats.minutesTotal) }))
)
);
}
function renderRecordsStudio() {
const root = el('div', 'stack');
const slot = el('div', 'stack');
const draw = () => {
clear(slot);
if (recTab === 'gpa') slot.appendChild(renderGpaPane());
else if (recTab === 'grades') slot.appendChild(renderGradesPane());
else slot.appendChild(renderReportPane());
};
const tabs = el('div', { className: 'seg', role: 'tablist' }, ...[
['gpa', 'SHSID GPA'],
['grades', isZh() ? '成绩概览' : 'Grades'],
['report', isZh() ? '报告单' : 'Report card']
].map(([id, lbl]) => el('button', {
type: 'button',
role: 'tab',
'aria-selected': String(recTab === id),
className: `seg__btn${recTab === id ? ' is-active' : ''}`,
text: lbl,
onClick: () => {
recTab = id;
Array.from(tabs.children).forEach((b, i) => {
const active = ['gpa', 'grades', 'report'][i] === id;
b.classList.toggle('is-active', active);
b.setAttribute('aria-selected', String(active));
});
draw();
}
})));
root.appendChild(tabs);
root.appendChild(slot);
draw();
return root;
}
Object.defineProperty(__exp, "parseSubjectOverride", { enumerable: true, get: () => parseSubjectOverride });
Object.defineProperty(__exp, "renderRecordsStudio", { enumerable: true, get: () => renderRecordsStudio });
});
__def("features/study/math-studio.js", function(__req, __exp) {
const { clear, el } = __req("ui/dom.js");
const { isZh, t } = __req("core/i18n.js");
const { st } = __req("features/study/study-i18n.js");
const { getSciCalc } = __req("core/env.js");
const { getComputeClient } = __req("core/compute-client.ts");
let mathTab = 'calc';
let expr = '';
let resultStr = '0';
let shift = false;
let alpha = false;
let ansVal = 0;
function renderCalcPane() {
const SC = getSciCalc();
if (!SC) return el('div', { className: 'empty', text: 'SCICALC unavailable' });
const root = el('div', 'card card--pad stack');
const statusEl = el('div', 'calc-status');
const exprInp = el('input', { type: 'text', className: 'input mono', value: expr, placeholder: '0' });
const resEl = el('div', { className: 'calc-result', text: resultStr });
const keysEl = el('div', 'calc-keys');
const syncHeader = () => {
clear(statusEl);
statusEl.appendChild(el('span', { text: SC.angleMode || 'DEG' }));
if (shift) statusEl.appendChild(el('span', { text: 'SHIFT' }));
if (alpha) statusEl.appendChild(el('span', { text: 'ALPHA' }));
};
const evalExpr = () => {
const src = exprInp.value.trim();
if (!src) return;
try {
const val = SC.evaluate(src, { Ans: ansVal, ans: ansVal });
ansVal = typeof val === 'number' ? val : ansVal;
resultStr = SC.format(val);
resEl.textContent = resultStr;
} catch (err) {
resEl.textContent = err?.message || 'Math ERROR';
}
};
const KEYS = [
['SHIFT', 'S', 'shift'], ['ALPHA', 'x', 'alpha'], ['DEG/RAD', '', 'mode'], ['(', '{', '(', ], [')', '}', ')'], ['DEL', 'AC', 'del'],
['sin', 'asin', 'sin('], ['cos', 'acos', 'cos('], ['tan', 'atan', 'tan('], ['ln', 'eˣ', 'ln('], ['log', '10ˣ', 'log('], ['^', '√', '^'],
['7', '', '7'], ['8', '', '8'], ['9', '', '9'], ['×', 'nCr', '*'], ['÷', 'nPr', '/'], ['π', 'e', 'pi'],
['4', '', '4'], ['5', '', '5'], ['6', '', '6'], ['+', '', '+'], ['-', '', '-'], ['!', 'abs', '!'],
['1', '', '1'], ['2', '', '2'], ['3', '', '3'], ['0', '', '0'], ['.', 'Ans', '.'], ['=', '', '=']
];
const drawKeys = () => {
clear(keysEl);
KEYS.forEach(([lbl, sec, tok]) => {
const cls = ['ckey'];
if (tok === '=') cls.push('ckey--accent');
else if (['shift', 'alpha', 'mode', 'del', '+', '-', '*', '/'].includes(tok)) cls.push('ckey--op');
keysEl.appendChild(el('button', {
type: 'button',
className: cls.join(' '),
onClick: () => {
if (tok === 'shift') { shift = !shift; syncHeader(); return; }
if (tok === 'alpha') {
exprInp.value += 'x';
expr = exprInp.value;
alpha = false;
syncHeader();
return;
}
if (tok === 'mode') {
SC.angleMode = SC.angleMode === 'DEG' ? 'RAD' : (SC.angleMode === 'RAD' ? 'GRA' : 'DEG');
syncHeader();
return;
}
if (tok === 'del') {
if (shift) { exprInp.value = ''; resultStr = '0'; resEl.textContent = '0'; shift = false; syncHeader(); }
else exprInp.value = exprInp.value.slice(0, -1);
expr = exprInp.value;
return;
}
if (tok === '=') { evalExpr(); return; }
let insert = tok;
if (shift && sec) {
const map = { asin: 'asin(', acos: 'acos(', atan: 'atan(', 'eˣ': 'exp(', '10ˣ': '10^(', '√': 'sqrt(', nCr: 'nCr(', nPr: 'nPr(', e: 'e', abs: 'abs(', Ans: 'Ans' };
insert = map[sec] || sec;
shift = false;
syncHeader();
}
exprInp.value += insert;
expr = exprInp.value;
}
}, sec ? el('small', { text: sec }) : null, el('span', { text: lbl })));
});
};
exprInp.addEventListener('keydown', (e) => {
if (e.key === 'Enter') { e.preventDefault(); evalExpr(); }
});
syncHeader();
drawKeys();
root.appendChild(el('div', 'calc-screen', statusEl, exprInp, resEl));
root.appendChild(keysEl);
return root;
}
function renderSolverPane() {
const SC = getSciCalc();
const aIn = el('input', { type: 'number', className: 'input', value: '1', 'aria-label': 'Coefficient a' });
const bIn = el('input', { type: 'number', className: 'input', value: '-5', 'aria-label': 'Coefficient b' });
const cIn = el('input', { type: 'number', className: 'input', value: '6', 'aria-label': 'Coefficient c' });
const out = el('div', { className: 'chip chip--accent mono', text: '' });
const metaEl = el('div', { className: 'cmdk__meta mono', text: '' });
const solve = () => {
const a = Number(aIn.value) || 0;
const b = Number(bIn.value) || 0;
const c = Number(cIn.value) || 0;
const res = SC.solveQuadratic(a, b, c);
const roots = SC.quadraticRootsString(res);
if (res.type === 'none') {
out.textContent = isZh() ? '无实数或唯一解' : 'No solution';
} else if (roots.length === 1) {
out.textContent = `x = ${roots[0]}`;
} else {
out.textContent = roots.map((r, i) => `x${i + 1} = ${r}`).join('  ,  ');
}
metaEl.textContent = res.disc !== null && res.disc !== undefined
? `Δ = b² − 4ac = ${SC.format(res.disc, { dp: 4 })}`
: '';
};
[aIn, bIn, cIn].forEach((i) => i.addEventListener('input', solve));
solve();
return el('div', 'card card--pad stack',
el('strong', { text: 'ax² + bx + c = 0' }),
el('div', 'row', aIn, bIn, cIn),
out,
metaEl
);
}
function renderGrapherPane() {
const SC = getSciCalc();
const fIn = el('input', { type: 'text', className: 'input mono', value: 'sin(x)', 'aria-label': 'y =' });
const errEl = el('div', { className: 'cmdk__meta', style: { color: 'var(--danger)' }, text: '' });
const canvas = el('canvas', 'graph-canvas');
let xRange = 6;
let yRange = 4;
const rangeChip = el('span', { className: 'chip mono', text: `±${xRange} × ±${yRange}` });
const drawGraph = () => {
const w = canvas.clientWidth || 320;
const h = canvas.clientHeight || 260;
const dpr = Math.min(2, globalThis.devicePixelRatio || 1);
canvas.width = Math.round(w * dpr);
canvas.height = Math.round(h * dpr);
const ctx = canvas.getContext('2d');
if (!ctx) return;
ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
ctx.clearRect(0, 0, w, h);
const xMin = -xRange;
const xMax = xRange;
const yMin = -yRange;
const yMax = yRange;
rangeChip.textContent = `±${Number(xRange.toFixed(1))} × ±${Number(yRange.toFixed(1))}`;
ctx.strokeStyle = 'rgba(128, 140, 165, 0.14)';
ctx.lineWidth = 1;
ctx.beginPath();
for (let gx = Math.ceil(xMin); gx <= Math.floor(xMax); gx++) {
const px = ((gx - xMin) / (xMax - xMin)) * w;
ctx.moveTo(px, 0); ctx.lineTo(px, h);
}
for (let gy = Math.ceil(yMin); gy <= Math.floor(yMax); gy++) {
const py = h - ((gy - yMin) / (yMax - yMin)) * h;
ctx.moveTo(0, py); ctx.lineTo(w, py);
}
ctx.stroke();
ctx.strokeStyle = 'rgba(128, 140, 165, 0.48)';
ctx.lineWidth = 1.25;
ctx.beginPath();
ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2);
ctx.moveTo(w / 2, 0); ctx.lineTo(w / 2, h);
ctx.stroke();
ctx.fillStyle = 'rgba(128, 140, 165, 0.78)';
ctx.font = '10px ui-monospace, monospace';
ctx.fillText(String(Number(xMin.toFixed(1))), 6, h / 2 - 4);
ctx.fillText(String(Number(xMax.toFixed(1))), w - 22, h / 2 - 4);
ctx.fillText(String(Number(yMax.toFixed(1))), w / 2 + 5, 12);
ctx.fillText(String(Number(yMin.toFixed(1))), w / 2 + 5, h - 6);
const src = fIn.value.trim();
if (!src) {
errEl.textContent = '';
return;
}
const prevMode = SC.angleMode;
SC.angleMode = 'RAD';
let ast;
try {
ast = SC.compile(src);
errEl.textContent = '';
} catch (e) {
SC.angleMode = prevMode;
errEl.textContent = e?.message || 'Syntax error';
return;
}
const accent = typeof globalThis.getComputedStyle === 'function'
? (globalThis.getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#2563eb')
: '#2563eb';
ctx.strokeStyle = accent;
ctx.lineWidth = 2.2;
ctx.beginPath();
let penDown = false;
let prevPy = null;
for (let px = 0; px <= w; px += 2) {
const x = xMin + (px / w) * (xMax - xMin);
const ev = SC.tryEvaluate(ast, { x });
const y = ev && ev.ok ? ev.value : NaN;
if (typeof y !== 'number' || !isFinite(y)) {
penDown = false;
prevPy = null;
continue;
}
const py = h - ((y - yMin) / (yMax - yMin)) * h;
if (penDown && prevPy !== null && Math.abs(py - prevPy) > h * 0.65) {
penDown = false;
}
if (!penDown) {
ctx.moveTo(px, py);
penDown = true;
} else {
ctx.lineTo(px, py);
}
prevPy = py;
}
ctx.stroke();
SC.angleMode = prevMode;
};
const zoomBar = el('div', 'row row--between row--wrap',
rangeChip,
el('div', 'row',
el('button', { type: 'button', className: 'btn btn--xs', text: isZh() ? '放大 +' : 'Zoom +', onClick: () => { xRange = Math.max(1.5, xRange * 0.65); yRange = Math.max(1, yRange * 0.65); drawGraph(); } }),
el('button', { type: 'button', className: 'btn btn--xs', text: isZh() ? '缩小 −' : 'Zoom −', onClick: () => { xRange = Math.min(60, xRange * 1.5); yRange = Math.min(40, yRange * 1.5); drawGraph(); } }),
el('button', { type: 'button', className: 'btn btn--xs btn--ghost', text: isZh() ? '重置' : 'Reset', onClick: () => { xRange = 6; yRange = 4; drawGraph(); } })
)
);
const presets = el('div', 'chips chips--scroll',
...['sin(x)', 'x^2 - 2', '1/x', 'tan(x)', 'cos(x) * x'].map((fn) => el('button', {
type: 'button',
className: 'chip mono',
text: fn,
onClick: () => { fIn.value = fn; drawGraph(); }
}))
);
fIn.addEventListener('input', drawGraph);
if (typeof globalThis.ResizeObserver === 'function') {
const ro = new globalThis.ResizeObserver(() => drawGraph());
try { ro.observe(canvas); } catch (_) {}
}
if (typeof globalThis.requestAnimationFrame === 'function') {
globalThis.requestAnimationFrame(() => setTimeout(drawGraph, 20));
} else {
setTimeout(drawGraph, 30);
}
return el('div', 'card card--pad stack',
el('div', 'row', el('strong', { text: 'y =' }), fIn),
presets,
zoomBar,
errEl,
canvas
);
}
function renderConvertersPane() {
const SC = getSciCalc();
const baseIn = el('input', { type: 'text', className: 'input mono', value: '255' });
const baseSel = el('select', 'select', ...['DEC', 'HEX', 'BIN', 'OCT'].map((b) => el('option', { value: b, text: b })));
const out = el('div', 'stack');
const update = () => {
clear(out);
let val = null;
try {
val = SC.parseBase(baseIn.value.trim() || '0', SC.BASES[baseSel.value] || 10);
} catch (_) {
val = null;
}
if (val === null) {
out.appendChild(el('span', { className: 'cmdk__meta', text: st('math_invalid_base') }));
return;
}
for (const [k, b] of Object.entries(SC.BASES)) {
out.appendChild(el('div', 'kv-row', el('strong', { text: k }), el('span', { className: 'mono', text: SC.toBase(val, b) })));
}
};
baseIn.addEventListener('input', update);
baseSel.addEventListener('change', update);
update();
const UNITS = {
length: { label: isZh() ? '长度' : 'Length', units: { m: 1, km: 1000, cm: 0.01, mm: 0.001, in: 0.0254, ft: 0.3048, mi: 1609.344 } },
mass: { label: isZh() ? '质量' : 'Mass', units: { kg: 1, g: 0.001, mg: 1e-6, lb: 0.45359237, oz: 0.0283495231 } },
speed: { label: isZh() ? '速度' : 'Speed', units: { 'm/s': 1, 'km/h': 1 / 3.6, mph: 0.44704 } },
temp: { label: isZh() ? '温度' : 'Temperature', units: { '°C': 1, '°F': 1, K: 1 } }
};
let cat = 'length';
const catSel = el('select', 'select', ...Object.entries(UNITS).map(([k, v]) => el('option', { value: k, text: v.label })));
const uValIn = el('input', { type: 'number', className: 'input mono', value: '1' });
const uFromSel = el('select', 'select');
const uOutEl = el('div', 'stack');
const populateUnitOpts = () => {
clear(uFromSel);
for (const uKey of Object.keys(UNITS[cat].units)) {
uFromSel.appendChild(el('option', { value: uKey, text: uKey }));
}
};
const updateUnits = () => {
clear(uOutEl);
const v = Number(uValIn.value);
if (!Number.isFinite(v)) {
uOutEl.appendChild(el('span', { className: 'cmdk__meta', text: st('math_invalid_base') }));
return;
}
const from = uFromSel.value;
if (cat === 'temp') {
const c = from === '°F' ? (v - 32) * (5 / 9) : (from === 'K' ? v - 273.15 : v);
for (const [lbl, val] of [['°C', c], ['°F', c * (9 / 5) + 32], ['K', c + 273.15]]) {
uOutEl.appendChild(el('div', 'kv-row', el('strong', { text: lbl }), el('span', { className: 'mono', text: Number(val.toFixed(4)).toString() })));
}
return;
}
const factors = UNITS[cat].units;
const baseVal = v * (factors[from] || 1);
for (const [k, factor] of Object.entries(factors)) {
const converted = baseVal / factor;
uOutEl.appendChild(el('div', 'kv-row', el('strong', { text: k }), el('span', { className: 'mono', text: Number(converted.toPrecision(6)).toString() })));
}
};
catSel.addEventListener('change', () => { cat = catSel.value; populateUnitOpts(); updateUnits(); });
uValIn.addEventListener('input', updateUnits);
uFromSel.addEventListener('change', updateUnits);
populateUnitOpts();
updateUnits();
return el('div', 'stack',
el('div', 'card card--pad stack',
el('strong', { text: isZh() ? '进制转换器' : 'Base-N Converter' }),
el('div', 'row', baseIn, baseSel),
out
),
el('div', 'card card--pad stack',
el('strong', { text: isZh() ? '物理单位换算' : 'Unit Converter' }),
el('div', 'row row--wrap', catSel, uValIn, uFromSel),
uOutEl
)
);
}
let casExprStr = '12 N * 4.5 m';
function renderCasPane() {
const zh = isZh();
const client = getComputeClient();
const root = el('div', 'card card--pad stack');
const inp = el('input', {
type: 'text',
className: 'input mono',
value: casExprStr,
'data-testid': 'cas-input',
placeholder: zh ? '输入符号、微积分、矩阵、分数或单位表达式' : 'Symbolic, calculus, matrix, fraction, or SI unit expression'
});
const evalBtn = el('button', {
type: 'button',
className: 'btn btn--primary',
'data-testid': 'cas-eval-btn',
text: zh ? '计算' : 'Evaluate'
});
const workerBadge = el('span', {
className: 'chip',
'data-testid': 'cas-worker-badge',
text: client.isWorkerActive() ? 'Worker Ready' : 'Compute Worker'
});
const outEl = el('div', { className: 'stack', 'data-testid': 'cas-output' });
let evalSeq = 0;
let activeCtrl = null;
const runCas = async () => {
const src = inp.value.trim();
casExprStr = inp.value;
if (!src) {
clear(outEl);
return;
}
const seq = ++evalSeq;
try { activeCtrl?.abort(); } catch (_) {}
activeCtrl = typeof AbortController === 'function' ? new AbortController() : null;
try {
const res = await client.casEval(src, activeCtrl?.signal);
if (seq !== evalSeq) return;
clear(outEl);
workerBadge.textContent = client.isWorkerActive() ? 'Worker Active' : 'Sync Fallback';
if (!res || !res.ok) {
outEl.appendChild(el('span', { className: 'cmdk__meta', text: res?.formatted || (zh ? '无法解析表达式' : 'Unsupported expression') }));
return;
}
outEl.appendChild(el('div', 'kv-row', el('strong', { text: zh ? '结果' : 'Result' }), el('span', { className: 'mono', text: res.formatted })));
if (res.exact && res.exact !== res.formatted) {
outEl.appendChild(el('div', 'kv-row', el('strong', { text: zh ? '精确值' : 'Exact' }), el('span', { className: 'mono', text: res.exact })));
}
if (res.unit) {
outEl.appendChild(el('div', 'kv-row', el('strong', { text: zh ? '量纲' : 'Unit' }), el('span', { className: 'mono', text: res.unit })));
}
} catch (err) {
if (err?.name === 'AbortError') return;
clear(outEl);
outEl.appendChild(el('span', { className: 'cmdk__meta', text: err?.message || 'Error' }));
}
};
evalBtn.addEventListener('click', runCas);
inp.addEventListener('keydown', (e) => {
if (e.key === 'Enter') { e.preventDefault(); runCas(); }
});
const EXAMPLES = [
'12 N * 4.5 m',
'diff(3x^2 + 2x, x)',
'integrate(x^2, x, 0, 3)',
'solve(x^2 - 5x + 6 = 0, x)',
'det([[1,2],[3,4]])',
'1/3 + 1/6'
];
const exRow = el('div', 'row row--wrap', ...EXAMPLES.map((ex) => el('button', {
type: 'button',
className: 'btn btn--ghost',
text: ex,
onClick: () => { inp.value = ex; runCas(); }
})));
root.appendChild(el('div', 'row', el('strong', { text: zh ? '符号微积分与 SI 单位实验室' : 'Symbolic CAS & SI Units' }), workerBadge));
root.appendChild(el('div', 'row', inp, evalBtn));
root.appendChild(outEl);
root.appendChild(exRow);
runCas();
return root;
}
function renderMathLabStudio() {
const root = el('div', 'stack');
const slot = el('div', 'stack');
const draw = () => {
clear(slot);
if (mathTab === 'calc') slot.appendChild(renderCalcPane());
else if (mathTab === 'solver') slot.appendChild(renderSolverPane());
else if (mathTab === 'graph') slot.appendChild(renderGrapherPane());
else if (mathTab === 'cas') slot.appendChild(renderCasPane());
else slot.appendChild(renderConvertersPane());
};
const tabIds = ['calc', 'solver', 'graph', 'conv', 'cas'];
const tabs = el('div', 'seg', ...[
['calc', isZh() ? '科学计算器' : 'Calculator'],
['solver', isZh() ? '方程求解' : 'Solver'],
['graph', isZh() ? '函数绘图' : 'Grapher'],
['conv', isZh() ? '进制换算' : 'Base-N'],
['cas', isZh() ? '符号与单位' : 'CAS & Units']
].map(([id, lbl]) => el('button', {
type: 'button',
className: `seg__btn${mathTab === id ? ' is-active' : ''}`,
'data-testid': `math-tab-${id}`,
text: lbl,
onClick: () => {
mathTab = id;
Array.from(tabs.children).forEach((b, i) => b.classList.toggle('is-active', tabIds[i] === id));
draw();
}
})));
root.appendChild(tabs);
root.appendChild(slot);
draw();
return root;
}
Object.defineProperty(__exp, "renderMathLabStudio", { enumerable: true, get: () => renderMathLabStudio });
});
__def("fsrs/note-extractor.ts", function(__req, __exp) {
const { migrateLegacyBoxToFsrs } = __req("fsrs/fsrs.ts");
function fnv1aHex(input) {
let hash = 2166136261;
const s = String(input || "");
for (let i = 0; i < s.length; i++) {
hash ^= s.charCodeAt(i);
hash = Math.imul(hash, 16777619) >>> 0;
}
return hash.toString(16).padStart(8, "0");
}
function stripFencedCodeBlocks(md) {
const lines = String(md || "").split(/\r?\n/);
const out = [];
let inFence = false;
for (const ln of lines) {
if (/^\s*```/.test(ln)) {
inFence = !inFence;
continue;
}
if (!inFence) out.push(ln);
}
return out.join("\n");
}
function cleanSubjectId(rawSubj) {
return String(rawSubj || "").replace(/^ps_/, "").trim();
}
function extractCardsFromNote(note) {
const noteId = String(note?.id || "note");
const subjectId = cleanSubjectId(note?.subjectId);
const body = stripFencedCodeBlocks(String(note?.body || ""));
const lines = body.split(/\r?\n/);
const out = [];
const seenKeys =  new Set();
const pushCard = (kind, frontRaw, backRaw) => {
const front = frontRaw.trim();
const back = backRaw.trim();
if (!front || !back) return;
const sourceKey = `${noteId}:${fnv1aHex(front)}`;
if (seenKeys.has(sourceKey)) return;
seenKeys.add(sourceKey);
out.push({ kind, sourceKey, noteId, subjectId, front, back });
};
for (let i = 0; i < lines.length; i++) {
const line = lines[i].trim();
if (!line) continue;
const qMatch = line.match(/^(?:Q|Question|问)[:：]\s*(.+)$/i);
if (qMatch) {
let j = i + 1;
while (j < lines.length && !lines[j].trim()) j++;
const nextLine = j < lines.length ? lines[j].trim() : "";
const aMatch = nextLine.match(/^(?:A|Answer|答)[:：]\s*(.+)$/i);
if (aMatch) {
pushCard("qa", qMatch[1], aMatch[1]);
i = j;
continue;
}
}
const defIdx = line.indexOf("::");
if (defIdx > 0) {
const left = line.slice(0, defIdx).replace(/^[-*•]\s+/, "").trim();
const right = line.slice(defIdx + 2).trim();
if (left && right) {
pushCard("term", left, right);
continue;
}
}
const clozeMatches = [];
const frontCloze = line.replace(/^[-*•]\s+/, "").replace(/\{\{([^{}]+)\}\}/g, (_m, inner) => {
const clean = String(inner || "").trim();
if (clean) clozeMatches.push(clean);
return "[...]";
});
if (clozeMatches.length > 0 && frontCloze.includes("[...]")) {
pushCard("cloze", frontCloze, clozeMatches.join(" / "));
}
}
return out;
}
function syncExtractedCardsToStore(store, notes, todayKey) {
const existing = (store.all("flashcards") || []).filter((c) => c && !c._del);
const bySource =  new Map();
for (const c of existing) {
if (typeof c.sourceKey === "string" && c.sourceKey) {
bySource.set(c.sourceKey, c);
}
}
let created = 0;
let updated = 0;
let total = 0;
for (const note of notes) {
if (!note || !note.id) continue;
const cards = extractCardsFromNote(note);
for (const card of cards) {
total++;
const hit = bySource.get(card.sourceKey);
if (hit && typeof hit.id === "string") {
if (hit.front !== card.front || hit.back !== card.back || (hit.subjectId || "") !== card.subjectId) {
store.patch("flashcards", hit.id, {
front: card.front,
back: card.back,
subjectId: card.subjectId,
noteId: card.noteId
});
updated++;
}
} else {
const rec = store.add("flashcards", {
front: card.front,
back: card.back,
subjectId: card.subjectId,
noteId: card.noteId,
sourceKey: card.sourceKey,
nextReview: todayKey,
box: 0,
fsrs: migrateLegacyBoxToFsrs(0, todayKey)
});
if (rec) bySource.set(card.sourceKey, rec);
created++;
}
}
}
return { created, updated, total };
}

Object.defineProperty(__exp, "cleanSubjectId", { enumerable: true, get: () => cleanSubjectId });
Object.defineProperty(__exp, "extractCardsFromNote", { enumerable: true, get: () => extractCardsFromNote });
Object.defineProperty(__exp, "fnv1aHex", { enumerable: true, get: () => fnv1aHex });
Object.defineProperty(__exp, "syncExtractedCardsToStore", { enumerable: true, get: () => syncExtractedCardsToStore });
});
__def("features/study/recall-studio.js", function(__req, __exp) {
const { clear, el } = __req("ui/dom.js");
const { isZh, t } = __req("core/i18n.js");
const { getStore, getU } = __req("core/env.js");
const { openDialog } = __req("ui/dialog.js");
const { showToast } = __req("ui/toast.js");
const { getComputeClient } = __req("core/compute-client.ts");
const { computeRetrievability, diffDaysKey, examDaysForSubject, migrateLegacyBoxToFsrs, normalizeFsrsState, previewRatings } = __req("fsrs/fsrs.ts");
const { cleanSubjectId, syncExtractedCardsToStore } = __req("fsrs/note-extractor.ts");
let recallTab = 'cards';
let cardIdx = 0;
let cardFlipped = false;
let subjectFilter = '';
function renderCardsPane(ctx) {
const store = getStore();
const u = getU();
const root = el('div', 'stack');
let ratingBusy = false;
let activeRateFn = null;
let hasActiveCard = false;
const draw = () => {
clear(root);
const today = u.today();
const zh = isZh();
const subjects = (store.all('subjects') || []).filter((s) => s && !s._del);
const countdowns = (store.all('countdowns') || []).filter((c) => c && !c._del);
const rawAll = (store.all('flashcards') || []).filter((c) => c && !c._del);
const rawCards = subjectFilter
? rawAll.filter((c) => cleanSubjectId(c.subjectId) === subjectFilter)
: rawAll;
const dueCards = rawCards.filter((c) => !c.nextReview || c.nextReview <= today);
const cards = dueCards.concat(rawCards.filter((c) => c.nextReview && c.nextReview > today));
const rSum = rawCards.reduce((acc, c) => {
const st = normalizeFsrsState(c, today);
const elapsed = Math.max(0, diffDaysKey(st.lastReview || today, today));
return acc + computeRetrievability(elapsed, st.s);
}, 0);
const readinessPct = rawCards.length ? Math.round((rSum / rawCards.length) * 100) : 100;
const subjSel = el('select', {
className: 'input',
'aria-label': zh ? '按学科筛选' : 'Filter by subject',
onChange: () => {
subjectFilter = subjSel.value;
cardIdx = 0;
cardFlipped = false;
draw();
}
},
el('option', { value: '', text: zh ? '全部学科' : 'All subjects' }),
...subjects.map((s) => el('option', { value: cleanSubjectId(s.id), text: s.name || s.id }))
);
subjSel.value = subjectFilter;
const extractBtn = el('button', {
type: 'button',
className: 'btn btn--xs btn--soft',
'data-testid': 'recall-extract-notes-btn',
text: zh ? '从笔记提取' : 'Extract from Notes',
onClick: () => {
const folio = (store.all('folio_note') || []).filter((n) => n && !n._del);
const fast = (store.all('notes') || []).filter((n) => n && !n._del);
const res = syncExtractedCardsToStore(store, [...folio, ...fast], today);
showToast(
zh ? `已从笔记提取：新增 ${res.created}，更新 ${res.updated}` : `Extracted ${res.created} new, ${res.updated} updated cards`,
res.total > 0 ? 'ok' : 'info'
);
draw();
}
});
const frontIn = el('input', { type: 'text', className: 'input', placeholder: zh ? '正面问题…' : 'Front / Prompt…' });
const backIn = el('input', { type: 'text', className: 'input', placeholder: zh ? '背面答案…' : 'Back / Answer…' });
root.appendChild(el('div', 'card card--pad stack',
el('div', 'row row--between row--wrap',
el('strong', { text: zh ? 'FSRS v5 记忆队列' : 'FSRS v5 Flashcard Queue' }),
el('div', 'row row--wrap',
el('span', { className: 'chip mono', 'data-testid': 'recall-readiness-chip', text: `${zh ? '记忆保持率' : 'Readiness'} ${readinessPct}%` }),
el('span', { className: 'chip chip--accent mono', text: zh ? `到期 ${dueCards.length} / 总 ${rawCards.length}` : `${dueCards.length} due / ${rawCards.length}` }),
extractBtn
)
),
el('div', 'row row--wrap', subjSel, frontIn, backIn, el('button', {
type: 'button',
className: 'btn btn--sm btn--primary',
text: t('add'),
onClick: () => {
if (!frontIn.value.trim() || !backIn.value.trim()) return;
store.add('flashcards', {
front: frontIn.value.trim(),
back: backIn.value.trim(),
subjectId: subjectFilter || '',
nextReview: today,
box: 0,
fsrs: migrateLegacyBoxToFsrs(0, today)
});
showToast(t('toast_saved'), 'ok');
cardIdx = 0;
cardFlipped = false;
draw();
}
}))
));
if (!cards.length) {
hasActiveCard = false;
activeRateFn = null;
root.appendChild(el('div', 'card empty', el('span', { text: t('task_empty') })));
return;
}
hasActiveCard = true;
cardIdx = ((cardIdx % cards.length) + cards.length) % cards.length;
const cur = cards[cardIdx];
const isDue = !cur.nextReview || cur.nextReview <= today;
const exDays = examDaysForSubject(cur.subjectId, countdowns, today);
const previews = previewRatings(cur, today, exDays);
const rateCard = async (rating) => {
if (ratingBusy) return;
ratingBusy = true;
try {
const res = await getComputeClient().fsrsReview(cur, rating, today, exDays);
store.patch('flashcards', cur.id, {
nextReview: res.nextDue,
fsrs: res.fsrs,
box: rating === 1 ? 0 : Math.min(5, (cur.box || 0) + 1)
});
cardFlipped = false;
cardIdx = rating === 1 ? cardIdx + 1 : 0;
draw();
} finally {
ratingBusy = false;
}
};
activeRateFn = rateCard;
const rateSpecs = [
[1, zh ? '重来' : 'Again', 'btn--danger'],
[2, zh ? '困难' : 'Hard', ''],
[3, zh ? '掌握' : 'Good', 'btn--soft'],
[4, zh ? '熟练' : 'Easy', 'btn--primary']
];
root.appendChild(el('div', {
className: 'card card--pad focus-hero',
role: 'button',
tabIndex: 0,
onClick: () => { cardFlipped = !cardFlipped; draw(); }
},
el('div', 'row row--wrap',
el('span', { className: `chip${isDue ? ' chip--accent' : ''}`, text: `${cardIdx + 1} / ${cards.length} · ${isDue ? (zh ? '今日到期' : 'Due') : cur.nextReview} · ${cardFlipped ? (zh ? '答案' : 'Answer') : (zh ? '点击或按空格翻面' : 'Tap / Space to flip')}` }),
exDays !== null ? el('span', { className: 'chip chip--accent mono', text: `Exam D-${exDays} · 95%` }) : null,
el('button', {
type: 'button',
className: 'btn btn--xs btn--ghost',
text: t('edit'),
onClick: (e) => {
e.stopPropagation();
const ef = el('input', { type: 'text', className: 'input', value: cur.front || '' });
const eb = el('input', { type: 'text', className: 'input', value: cur.back || '' });
openDialog({
title: t('edit'),
size: 'sm',
body: el('div', 'stack', ef, eb),
actions: [
{ label: t('cancel') },
{
label: t('save'),
kind: 'primary',
submit: true,
onClick: () => {
if (!ef.value.trim() || !eb.value.trim()) return false;
store.patch('flashcards', cur.id, { front: ef.value.trim(), back: eb.value.trim() });
showToast(t('toast_saved'), 'ok');
draw();
return true;
}
}
]
});
}
}),
el('button', {
type: 'button',
className: 'btn btn--xs btn--danger',
text: t('delete'),
onClick: (e) => {
e.stopPropagation();
store.remove('flashcards', cur.id);
cardFlipped = false;
showToast(t('toast_deleted'), 'ok');
draw();
}
})
),
el('div', { className: 'hero-now__title', text: cardFlipped ? cur.back : cur.front }),
el('div', 'row row--wrap', ...rateSpecs.map(([r, lbl, cls]) => {
const pv = previews[r];
return el('button', {
type: 'button',
className: `btn btn--xs${cls ? ` ${cls}` : ''}`,
'data-testid': `fsrs-rate-${r}`,
text: `${r}·${lbl} (${pv?.label || ''})`,
onClick: (e) => {
e.stopPropagation();
rateCard(r);
}
});
}))));
};
if (typeof globalThis.addEventListener === 'function' && ctx?.scope?.signal) {
globalThis.addEventListener('keydown', (e) => {
if (recallTab !== 'cards' || !hasActiveCard) return;
const ae = document.activeElement;
if (ae?.matches?.('input, textarea, select, [contenteditable]')) return;
if (e.key === ' ') {
e.preventDefault();
cardFlipped = !cardFlipped;
draw();
} else if (e.key === '1' || e.key === '2' || e.key === '3' || e.key === '4') {
e.preventDefault();
activeRateFn?.(Number(e.key));
}
}, { signal: ctx.scope.signal });
}
draw();
return root;
}
function renderVocabPane() {
const store = getStore();
const root = el('div', 'stack');
const draw = () => {
clear(root);
const wordIn = el('input', { type: 'text', className: 'input', placeholder: isZh() ? '单词 / 术语' : 'Word / Term' });
const defIn = el('input', { type: 'text', className: 'input', placeholder: isZh() ? '释义' : 'Definition' });
const list = store.all('vocab').filter((v) => v && !v._del);
root.appendChild(el('div', 'card card--pad stack',
el('div', 'row row--wrap', wordIn, defIn, el('button', {
type: 'button',
className: 'btn btn--sm btn--primary',
text: t('add'),
onClick: () => {
if (!wordIn.value.trim()) return;
store.add('vocab', { word: wordIn.value.trim(), meaning: defIn.value.trim(), known: false });
draw();
}
})),
...(list.length ? list.map((v) => el('div', 'kv-row',
el('div', null, el('strong', { text: v.word }), el('div', { className: 'cmdk__meta', text: v.meaning })),
el('div', 'row',
el('button', { type: 'button', className: `btn btn--xs${v.known ? ' btn--primary' : ''}`, text: v.known ? '✓' : '?', onClick: () => { store.patch('vocab', v.id, { known: !v.known }); draw(); } }),
el('button', { type: 'button', className: 'btn btn--xs btn--ghost', text: t('delete'), onClick: () => { store.remove('vocab', v.id); draw(); } })
)
)) : [el('div', { className: 'cmdk__meta', text: t('task_empty') })])
));
};
draw();
return root;
}
function renderMistakesPane() {
const store = getStore();
const u = getU();
const root = el('div', 'stack');
const draw = () => {
clear(root);
const topicIn = el('input', { type: 'text', className: 'input', placeholder: isZh() ? '错题知识点' : 'Topic' });
const fixIn = el('input', { type: 'text', className: 'input', placeholder: isZh() ? '正确解法 / 反思' : 'Correct fix' });
const list = store.all('mistakes').filter((m) => m && !m._del);
root.appendChild(el('div', 'card card--pad stack',
el('div', 'row row--wrap', topicIn, fixIn, el('button', {
type: 'button',
className: 'btn btn--sm btn--primary',
text: t('add'),
onClick: () => {
if (!topicIn.value.trim()) return;
store.add('mistakes', { topic: topicIn.value.trim(), fix: fixIn.value.trim(), date: u.today(), reviewed: false });
draw();
}
})),
...(list.length ? list.map((m) => el('div', 'kv-row',
el('div', null, el('strong', { text: m.topic }), el('div', { className: 'cmdk__meta', text: m.fix || '' })),
el('div', 'row',
el('button', {
type: 'button',
className: 'btn btn--xs btn--soft',
'data-testid': 'mistake-to-card-btn',
text: isZh() ? '转为闪卡' : 'To FSRS Card',
onClick: () => {
const skey = `mistake:${m.id}`;
const today = u.today();
const cards = (store.all('flashcards') || []).filter((c) => c && !c._del);
const existing = cards.find((c) => c.sourceKey === skey);
if (existing) {
store.patch('flashcards', existing.id, {
front: m.topic,
back: m.fix || m.topic,
subjectId: cleanSubjectId(m.subjectId)
});
} else {
store.add('flashcards', {
front: m.topic,
back: m.fix || m.topic,
subjectId: cleanSubjectId(m.subjectId),
sourceKey: skey,
nextReview: today,
box: 0,
fsrs: migrateLegacyBoxToFsrs(0, today)
});
}
showToast(t('toast_saved'), 'ok');
}
}),
el('button', {
type: 'button',
className: `btn btn--xs${m.reviewed ? ' btn--primary' : ''}`,
text: m.reviewed ? (isZh() ? '已复盘' : 'Reviewed') : (isZh() ? '标为已复盘' : 'Mark reviewed'),
onClick: () => { store.patch('mistakes', m.id, { reviewed: !m.reviewed }); draw(); }
}),
el('button', {
type: 'button',
className: 'btn btn--xs btn--ghost',
text: t('delete'),
onClick: () => { store.remove('mistakes', m.id); draw(); }
})
)
)) : [el('div', { className: 'cmdk__meta', text: t('task_empty') })])
));
};
draw();
return root;
}
function renderRecallStudio(ctx) {
const root = el('div', 'stack');
const slot = el('div', 'stack');
const draw = () => {
clear(slot);
if (recallTab === 'cards') slot.appendChild(renderCardsPane(ctx));
else if (recallTab === 'vocab') slot.appendChild(renderVocabPane());
else slot.appendChild(renderMistakesPane());
};
const tabs = el('div', 'seg', ...[
['cards', isZh() ? '闪卡' : 'Flashcards'],
['vocab', isZh() ? '词汇本' : 'Vocabulary'],
['mistakes', isZh() ? '错题本' : 'Mistake log']
].map(([id, lbl]) => el('button', {
type: 'button',
className: `seg__btn${recallTab === id ? ' is-active' : ''}`,
text: lbl,
onClick: () => {
recallTab = id;
Array.from(tabs.children).forEach((b, i) => b.classList.toggle('is-active', ['cards', 'vocab', 'mistakes'][i] === id));
draw();
}
})));
root.appendChild(tabs);
root.appendChild(slot);
draw();
return root;
}
Object.defineProperty(__exp, "renderRecallStudio", { enumerable: true, get: () => renderRecallStudio });
});
__def("features/study/writing-studio.js", function(__req, __exp) {
const { clear, el } = __req("ui/dom.js");
const { isZh, t } = __req("core/i18n.js");
const { getStore, getU } = __req("core/env.js");
const { showToast } = __req("ui/toast.js");
let writingTab = 'counter';
let activeEssayId = '';
function countWordsAndCjk(txt) {
const s = String(txt || '');
const cjk = (s.match(/[\u4e00-\u9fff]/g) || []).length;
const nonCjk = (s.replace(/[\u4e00-\u9fff]/g, ' ').trim().match(/[A-Za-z0-9'’-]+/g) || []).length;
return { total: cjk + nonCjk, cjk };
}
function makeBlankOutline(u) {
return {
title: isZh() ? '新写作提纲' : 'New Essay Outline',
thesis: '',
words: 800,
paragraphs: [
{ name: 'Introduction', target: 120, text: '' },
{ name: 'Body 1', target: 280, text: '' },
{ name: 'Body 2', target: 280, text: '' },
{ name: 'Conclusion', target: 120, text: '' }
],
date: u.today()
};
}
function renderCounterPane() {
const area = el('textarea', {
className: 'textarea',
placeholder: isZh() ? '粘贴英文或中文草稿，实时统计字数与阅读时间…' : 'Paste English or Chinese draft for live word, CJK, and reading stats…'
});
area.rows = 8;
const statsEl = el('div', 'stat-row');
const update = () => {
clear(statsEl);
const txt = area.value;
const { total, cjk } = countWordsAndCjk(txt);
const mins = Math.max(1, Math.ceil(total / 200));
statsEl.appendChild(el('div', 'stat-tile', el('span', { className: 'stat-tile__label', text: isZh() ? '总词/字数' : 'Words + CJK' }), el('div', { className: 'stat-tile__val', text: String(total) })));
statsEl.appendChild(el('div', 'stat-tile', el('span', { className: 'stat-tile__label', text: isZh() ? '汉字数' : 'CJK Chars' }), el('div', { className: 'stat-tile__val', text: String(cjk) })));
statsEl.appendChild(el('div', 'stat-tile', el('span', { className: 'stat-tile__label', text: isZh() ? '字符(含空格)' : 'Total Chars' }), el('div', { className: 'stat-tile__val', text: String(txt.length) })));
statsEl.appendChild(el('div', 'stat-tile', el('span', { className: 'stat-tile__label', text: isZh() ? '预计阅读' : 'Read Time' }), el('div', { className: 'stat-tile__val', text: total ? `${mins}m` : '0m' })));
};
area.addEventListener('input', update);
update();
return el('div', 'card card--pad stack', statsEl, area);
}
function renderOutlinePane() {
const store = getStore();
const u = getU();
const root = el('div', 'card card--pad stack');
const draw = () => {
clear(root);
const essays = store.all('essays').filter((e) => e && !e._del);
let active = essays.find((e) => e.id === activeEssayId) || essays[0] || null;
if (active) activeEssayId = active.id;
let draft = active ? null : makeBlankOutline(u);
const curObj = active || draft;
const essaySel = el('select', { className: 'select', 'aria-label': isZh() ? '选择提纲' : 'Select outline' },
...(essays.length
? essays.map((e) => el('option', { value: e.id, text: e.title || (isZh() ? '未命名提纲' : 'Untitled Outline') }))
: [el('option', { value: '', text: isZh() ? '（未保存草稿 — 编辑后自动保存）' : '(New draft — edits save automatically)' })])
);
essaySel.value = active ? active.id : '';
essaySel.addEventListener('change', () => {
activeEssayId = essaySel.value;
draw();
});
const headerBar = el('div', 'row row--wrap row--between',
essaySel,
el('div', 'row',
el('button', {
type: 'button',
className: 'btn btn--sm btn--soft',
text: `+ ${isZh() ? '新建提纲' : 'New Outline'}`,
onClick: () => {
const created = store.add('essays', makeBlankOutline(u));
activeEssayId = created.id;
showToast(t('toast_saved'), 'ok');
draw();
}
}),
active ? el('button', {
type: 'button',
className: 'btn btn--sm btn--danger',
text: t('delete'),
onClick: () => {
store.remove('essays', active.id);
activeEssayId = '';
showToast(t('toast_deleted'), 'ok');
draw();
}
}) : null
)
);
const totalChip = el('span', { className: 'chip chip--accent mono', text: '0w' });
const titleIn = el('input', { type: 'text', className: 'input', value: curObj.title || '', placeholder: isZh() ? '提纲标题' : 'Outline title…' });
const thesisIn = el('input', { type: 'text', className: 'input', value: curObj.thesis || '', placeholder: isZh() ? '中心论点 (Thesis)' : 'Thesis statement…' });
const ensurePersisted = () => {
if (active) return active;
active = store.add('essays', draft);
activeEssayId = active.id;
draft = null;
return active;
};
let saveTimer = null;
const scheduleSave = () => {
if (saveTimer) clearTimeout(saveTimer);
saveTimer = setTimeout(() => {
const rec = ensurePersisted();
store.patch('essays', rec.id, {
title: titleIn.value.trim() || (isZh() ? '新写作提纲' : 'Untitled Outline'),
thesis: thesisIn.value,
paragraphs: rec.paragraphs
});
}, 350);
};
const refreshTotalCount = () => {
const target = active || curObj;
const sum = (target.paragraphs || []).reduce((acc, p) => acc + countWordsAndCjk(p.text).total, 0);
totalChip.textContent = `${sum}w`;
};
titleIn.addEventListener('input', () => { curObj.title = titleIn.value; scheduleSave(); });
thesisIn.addEventListener('input', () => { curObj.thesis = thesisIn.value; scheduleSave(); });
const parasEl = el('div', 'stack', ...(curObj.paragraphs || []).map((p, idx) => {
const cntLbl = el('span', { className: 'mono cmdk__meta', text: `${countWordsAndCjk(p.text).total} / ${p.target}w` });
const pArea = el('textarea', { className: 'textarea', value: p.text || '', placeholder: p.name });
pArea.rows = 3;
pArea.addEventListener('input', () => {
const target = ensurePersisted();
const next = (target.paragraphs || curObj.paragraphs || []).map((x, j) => (j === idx ? { ...x, text: pArea.value } : x));
target.paragraphs = next;
cntLbl.textContent = `${countWordsAndCjk(pArea.value).total} / ${p.target}w`;
refreshTotalCount();
scheduleSave();
});
return el('div', 'field',
el('div', 'row row--between', el('span', { className: 'field__label', text: p.name }), cntLbl),
pArea
);
}));
refreshTotalCount();
root.appendChild(headerBar);
root.appendChild(el('div', 'row row--between', titleIn, totalChip));
root.appendChild(thesisIn);
root.appendChild(parasEl);
};
draw();
return root;
}
function renderCitePane() {
const authorIn = el('input', { type: 'text', className: 'input', placeholder: isZh() ? '作者（如：Smith, John）' : 'Author (e.g. Smith, John)' });
const titleIn = el('input', { type: 'text', className: 'input', placeholder: isZh() ? '文章或书名' : 'Title' });
const pubIn = el('input', { type: 'text', className: 'input', placeholder: isZh() ? '期刊/出版社' : 'Journal / Publisher' });
const yearIn = el('input', { type: 'text', className: 'input', placeholder: '2026' });
const styleSel = el('select', 'select',
el('option', { value: 'apa', text: 'APA 7' }),
el('option', { value: 'mla', text: 'MLA 9' })
);
const out = el('div', { className: 'card card--pad mono', style: { fontSize: '12.5px' }, text: '' });
const buildCite = () => {
const a = authorIn.value.trim() || 'Author.';
const ti = titleIn.value.trim() || 'Title';
const pub = pubIn.value.trim() || 'Publisher';
const y = yearIn.value.trim() || '2026';
out.textContent = styleSel.value === 'apa'
? `${a} (${y}). ${ti}. ${pub}.`
: `${a} "${ti}." ${pub}, ${y}.`;
};
[authorIn, titleIn, pubIn, yearIn, styleSel].forEach((x) => x.addEventListener('input', buildCite));
buildCite();
return el('div', 'card card--pad stack',
el('div', 'formgrid', authorIn, titleIn, pubIn, yearIn, styleSel),
out,
el('button', {
type: 'button',
className: 'btn btn--sm btn--primary',
text: isZh() ? '复制引用' : 'Copy Citation',
onClick: () => navigator.clipboard?.writeText(out.textContent).then(() => showToast(t('toast_saved'), 'ok'))
})
);
}
function renderWritingStudio() {
const root = el('div', 'stack');
const slot = el('div', 'stack');
const draw = () => {
clear(slot);
if (writingTab === 'counter') slot.appendChild(renderCounterPane());
else if (writingTab === 'outline') slot.appendChild(renderOutlinePane());
else slot.appendChild(renderCitePane());
};
const tabs = el('div', 'seg', ...[
['counter', isZh() ? '字数统计' : 'Word & CJK Counter'],
['outline', isZh() ? '论文大纲' : 'Essay Outliner'],
['cite', isZh() ? '引用生成' : 'Citation Maker']
].map(([id, lbl]) => el('button', {
type: 'button',
className: `seg__btn${writingTab === id ? ' is-active' : ''}`,
text: lbl,
onClick: () => {
writingTab = id;
Array.from(tabs.children).forEach((b, i) => b.classList.toggle('is-active', ['counter', 'outline', 'cite'][i] === id));
draw();
}
})));
root.appendChild(tabs);
root.appendChild(slot);
draw();
return root;
}
Object.defineProperty(__exp, "renderWritingStudio", { enumerable: true, get: () => renderWritingStudio });
});
__def("core/glass-optics.js", function(__req, __exp) {
const GLASS_TIERS = ['auto', 'full', 'lite', 'solid'];
const GLASS_PRESET_IDS = ['clear', 'frosted', 'deep', 'prism', 'liquid'];
const RAW = {
clear:   ['Clear', '澄澈', 24, 1.78, 1.04, 0.50, 0.38, 0.48, 0.52, 0.54, 0.50, 0.86, 0.28, 0.42, 0.14, 1.05, 22, 9],
frosted: ['Frosted', '雾面', 32, 1.62, 1.02, 0.64, 0.48, 0.64, 0.60, 0.62, 0.54, 0.74, 0.24, 0.30, 0.10, 0.95, 22, 5],
deep:    ['Deep', '深邃', 26, 1.56, 0.99, 0.70, 0.54, 0.72, 0.66, 0.56, 0.58, 0.68, 0.22, 0.22, 0.08, 1.2, 20, 7],
prism:   ['Prism', '棱镜', 20, 1.96, 1.06, 0.44, 0.34, 0.42, 0.44, 0.50, 0.46, 0.94, 0.36, 0.50, 0.17, 1.15, 24, 13],
liquid:  ['Liquid', '液态高反', 28, 1.88, 1.05, 0.48, 0.36, 0.48, 0.46, 0.54, 0.48, 0.92, 0.34, 0.46, 0.16, 1.18, 24, 12]
};
const GLASS_PRESETS = Object.fromEntries(GLASS_PRESET_IDS.map((id) => {
const [en, zh, blur, sat, bright, chrL, chrD, crdL, crdD, pilL, pilD, rimL, rimD, shnL, shnD, depth, radius, refract] = RAW[id];
return [id, { id, en, zh, blur, sat, bright, chrL, chrD, crdL, crdD, pilL, pilD, rimL, rimD, shnL, shnD, depth, radius, refract }];
}));
function hexToRgb(hex) {
const s = String(hex || '').replace(/[^0-9a-f]/gi, '');
const f = s.length === 3 ? s[0] + s[0] + s[1] + s[1] + s[2] + s[2] : s.padEnd(6, '0').slice(0, 6);
const n = parseInt(f, 16);
return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}
const srgb = (v) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
const relativeLuminance = (c) => 0.2126 * srgb(c.r) + 0.7152 * srgb(c.g) + 0.0722 * srgb(c.b);
const contrastRatio = (a, b) => {
const l1 = relativeLuminance(a), l2 = relativeLuminance(b);
return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
};
const mix = (a, b, t) => ({ r: Math.round(a.r + (b.r - a.r) * t), g: Math.round(a.g + (b.g - a.g) * t), b: Math.round(a.b + (b.b - a.b) * t) });
const rgba = (c, a) => a === undefined ? `rgb(${c.r},${c.g},${c.b})` : `rgba(${c.r},${c.g},${c.b},${+a.toFixed(3)})`;
function solveContrastTokens(h1, h2, mode) {
const dark = mode === 'dark' || mode === 'midnight' || mode === 'oled';
const a1 = hexToRgb(h1 || '#5850ec'), a2 = hexToRgb(h2 || h1 || '#7c5cff');
const W = { r: 255, g: 255, b: 255 }, K = { r: 15, g: 20, b: 30 };
const onAccent = contrastRatio(a1, W) >= contrastRatio(a1, K) ? '#ffffff' : '#0f141e';
const bg = dark ? (mode === 'oled' ? { r: 6, g: 8, b: 14 } : mode === 'midnight' ? { r: 9, g: 12, b: 24 } : { r: 16, g: 22, b: 36 }) : { r: 244, g: 247, b: 252 };
let ink = a1;
for (let i = 0; i <= 14 && contrastRatio(ink, bg) < 4.55; i++) ink = mix(a1, dark ? W : K, i / 14);
return { a1, a2, onAccent, accentInk: rgba(ink), accentSoft: rgba(a1, dark ? 0.22 : 0.13), accentBorder: rgba(a1, dark ? 0.38 : 0.28) };
}
const fitInk = (c, on, toward) => {
let out = c;
for (let i = 1; i <= 20 && contrastRatio(out, on) < 4.5; i++) out = mix(c, toward, i / 20);
return out;
};
function solveDropletOptics(h1, h2, mode) {
const dark = mode === 'dark' || mode === 'midnight' || mode === 'oled';
const tk = solveContrastTokens(h1, h2, mode);
const W = { r: 255, g: 255, b: 255 }, K = { r: 15, g: 20, b: 30 };
const pastel = tk.onAccent !== '#ffffff';
const on = pastel ? K : W, away = pastel ? W : K;
const lift = pastel ? (relativeLuminance(tk.a1) > 0.4 ? 0.46 : 0.26) : 0.16;
const top = fitInk(mix(tk.a1, W, lift), on, away);
const mid = fitInk(tk.a1, on, away);
const bot = fitInk(pastel ? mix(tk.a2, tk.a1, 0.4) : mix(mix(tk.a2, tk.a1, 0.3), K, 0.12), on, away);
const deepTint = mix(tk.a1, K, pastel ? 0.3 : 0.5);
const glowCol = pastel ? mix(tk.a1, K, 0.24) : tk.a1;
return {
pastel,
stops: [top, mid, bot],
grad: `linear-gradient(180deg,${rgba(top)} 0%,${rgba(mid)} 54%,${rgba(bot)} 100%)`,
inner: pastel
? `inset 0 1px 0 rgba(255,255,255,.92),inset 0 7px 10px -7px rgba(255,255,255,.72),inset 0 -4px 8px -3px ${rgba(tk.a2, 0.42)}`
: `inset 0 1px 0 rgba(255,255,255,.52),inset 0 7px 10px -7px rgba(255,255,255,.3),inset 0 -4px 8px -3px ${rgba(deepTint, 0.42)}`,
edge: pastel ? 'rgba(255,255,255,.74)' : 'rgba(255,255,255,.36)',
ring: pastel ? rgba(deepTint, dark ? 0.78 : 0.5) : rgba(mix(tk.a1, W, 0.22), 0.78),
glow: `0 1px 2px rgba(${dark ? '0,0,0,.45' : '15,23,42,.12'}),0 ${pastel ? '6px 18px -6px' : '8px 22px -5px'} ${rgba(glowCol, dark ? 0.62 : (pastel ? 0.5 : 0.42))}`
};
}
function isLegacyMacWkWebView(ua) {
const m = /Mac OS X 10_(\d+)|Mac OS X 11[_.](\d+)/i.exec(String(ua || ''));
return m ? (m[1] ? Number(m[1]) <= 15 : true) : false;
}
function resolveGlassTier(pref = 'auto', env = null) {
const p = String(pref || 'auto').toLowerCase();
if (p === 'full' || p === 'lite' || p === 'solid') return p;
const w = globalThis, mm = typeof w.matchMedia === 'function' ? w.matchMedia.bind(w) : null;
const e = env || {
userAgent: String(w.navigator?.userAgent || ''),
hardwareConcurrency: Number(w.navigator?.hardwareConcurrency || 8),
innerWidth: Number(w.innerWidth || 1280),
reducedTransparency: !!mm?.('(prefers-reduced-transparency: reduce)').matches,
reducedMotion: !!mm?.('(prefers-reduced-motion: reduce)').matches,
fluxMode: w.document?.documentElement?.getAttribute?.('data-flux') === '1'
};
if (e.fluxMode || e.reducedTransparency || e.reducedMotion || isLegacyMacWkWebView(e.userAgent)) return 'solid';
return (Number(e.innerWidth || 1280) <= 768 || (e.hardwareConcurrency > 0 && e.hardwareConcurrency <= 4)) ? 'lite' : 'full';
}
function applyGlassTier(pref = 'auto', env = null) {
const tier = resolveGlassTier(pref, env);
const root = globalThis.document?.documentElement;
if (root?.setAttribute) {
root.setAttribute('data-glass-tier', tier);
root.setAttribute('data-glass-pref', GLASS_TIERS.includes(pref) ? pref : 'auto');
}
return tier;
}
function applyOpticalTokens({ mode = 'dark', accentHex = '#5850ec', accent2Hex = '#7c5cff', presetId = 'clear', glassPref = 'auto', glowScale = 1 } = {}) {
const root = globalThis.document?.documentElement;
if (!root?.style?.setProperty) return { tier: resolveGlassTier(glassPref), preset: 'clear' };
const normPreset = presetId === 'paper' ? 'clear' : presetId;
const p = GLASS_PRESETS[normPreset] || GLASS_PRESETS.clear;
const oled = mode === 'oled', mid = mode === 'midnight';
const dark = mode === 'dark' || mid || oled;
const tier = applyGlassTier(glassPref);
const tk = solveContrastTokens(accentHex, accent2Hex, mode);
const set = (k, v) => root.style.setProperty(k, v);
const gs = Number.isFinite(glowScale) ? Math.max(0.2, Math.min(1.6, glowScale)) : 1;
root.setAttribute('data-glass-preset', p.id);
set('--accent', accentHex); set('--accent-2', accent2Hex);
set('--accent-ink', tk.accentInk); set('--accent-soft', tk.accentSoft);
set('--accent-border', tk.accentBorder); set('--on-accent', tk.onAccent);
const drop = solveDropletOptics(accentHex, accent2Hex, mode);
set('--grad-brand', drop.grad);
set('--glow-accent', drop.glow);
set('--lg-drop-in', drop.inner);
set('--lg-drop-edge', drop.edge);
set('--lg-drop-ring', drop.ring);
root.setAttribute('data-accent-tone', drop.pastel ? 'pastel' : 'deep');
set('--lg-radius', `${p.radius}px`);
const bg = oled
? 'linear-gradient(180deg,#020308,#060811)'
: mid
? 'linear-gradient(180deg,#080b17 0%,#060913 54%,#04060d 100%)'
: dark
? 'linear-gradient(180deg,#111524 0%,#0d101c 55%,#090c15 100%)'
: 'linear-gradient(148deg,#dce5f2,#eaedf7 50%,#e0e8f3)';
set('--bg-room', dark
? `radial-gradient(980px 600px at 14% -6%,${rgba(tk.a1, +(0.2 * gs).toFixed(3))},transparent 64%),radial-gradient(920px 580px at 88% 8%,${rgba(tk.a2, +(0.15 * gs).toFixed(3))},transparent 62%),radial-gradient(760px 460px at 52% 96%,${rgba(tk.a1, +(0.09 * gs).toFixed(3))},transparent 66%),${bg}`
: `radial-gradient(960px 680px at 8% -4%,${rgba(tk.a1, +(0.2 * gs).toFixed(3))},transparent 60%),radial-gradient(880px 640px at 94% 6%,${rgba(tk.a2, +(0.16 * gs).toFixed(3))},transparent 58%),${bg}`);
const blur = tier === 'full' ? p.blur : tier === 'lite' ? Math.min(14, p.blur) : 0;
const chrBump = tier === 'solid' ? (dark ? 0.56 : 0.44) : 0;
const crdBump = tier === 'solid' ? (dark ? 0.38 : 0.38) : 0;
const cb = oled ? { r: 9, g: 11, b: 18 } : mid ? { r: 13, g: 17, b: 31 } : dark ? { r: 18, g: 22, b: 36 } : { r: 255, g: 255, b: 255 };
const kb = oled ? { r: 13, g: 15, b: 24 } : mid ? { r: 17, g: 22, b: 38 } : dark ? { r: 24, g: 28, b: 42 } : { r: 255, g: 255, b: 255 };
set('--lg-chrome-bg', rgba(mix(cb, tk.a1, dark ? 0.05 : 0.03), Math.min(0.95, (dark ? p.chrD : p.chrL) + chrBump)));
set('--lg-card-bg', rgba(mix(kb, tk.a1, dark ? 0.03 : 0.035), Math.min(0.95, (dark ? p.crdD : p.crdL) + crdBump)));
set('--lg-pill-bg', dark ? `rgba(39,44,68,${Math.min(0.86, p.pilD)})` : `rgba(255,255,255,${p.pilL})`);
set('--lg-card-filter', blur > 0 ? `blur(${blur}px) saturate(${p.sat}) brightness(${p.bright})` : 'none');
const sp = dark ? p.shnD : p.shnL, rp = dark ? p.rimD : p.rimL;
const rPr = (p.id === 'prism' || p.id === 'liquid') ? rgba(tk.a2, dark ? 0.44 : 0.42) : `rgba(214,224,255,${+(rp * 0.62).toFixed(3)})`;
set('--lg-card-sheen', dark
? `linear-gradient(132deg,rgba(255,255,255,${sp}) 0%,rgba(255,255,255,${+(sp * 0.3).toFixed(3)}) 24%,rgba(255,255,255,0) 48%,rgba(145,160,255,${+(sp * 0.38).toFixed(3)}) 100%),radial-gradient(120% 75% at 14% -18%,rgba(255,255,255,${+(sp * 1.15).toFixed(3)}),transparent 56%)`
: `linear-gradient(132deg,rgba(255,255,255,${sp}),rgba(255,255,255,0) 40%,rgba(255,255,255,0) 78%,rgba(255,255,255,${+(sp * 0.32).toFixed(3)}))`);
set('--lg-rim-grad', `linear-gradient(132deg,rgba(226,234,255,${rp}),rgba(206,218,255,${+(rp * 0.34).toFixed(3)}) 42%,rgba(206,218,255,${+(rp * 0.2).toFixed(3)}) 68%,${rPr})`);
set('--lg-specular-color', dark ? 'rgba(226,234,255,.32)' : 'rgba(255,255,255,.78)');
const sh = dark ? '0,0,0' : '15,23,42', d = p.depth;
set('--lg-card-shadow', `inset 0 1.5px 0 rgba(${dark ? '255,255,255,0.22' : '255,255,255,0.84'}),inset 0 -1.5px 2px rgba(${sh},${dark ? 0.3 : 0.06}),0 1px 2px rgba(${sh},${dark ? 0.42 : 0.06}),0 ${Math.round(16 * d)}px ${Math.round(34 * d)}px -${Math.round(10 * d)}px rgba(${sh},${dark ? 0.48 : 0.14})`);
set('--lg-pill-border', dark ? '1px solid rgba(206,218,255,.15)' : '1px solid rgba(255,255,255,.76)');
set('--lg-chip-shadow', dark ? 'inset 0 1px 0 rgba(255,255,255,.14),0 2px 8px rgba(0,0,0,.3)' : 'inset 0 1px 0 rgba(255,255,255,.88),0 2px 6px -2px rgba(15,23,42,.1)');
const amb = rgba(mix(tk.a1, { r: 15, g: 20, b: 30 }, 0.42), +(0.26 * gs).toFixed(3));
set('--lg-float-edge', dark ? 'rgba(255,255,255,.14)' : 'rgba(255,255,255,.74)');
set('--lg-float-shadow', dark
? `inset 0 1px 0 rgba(255,255,255,.2),inset 0 -1px 1px rgba(0,0,0,.3),0 0 0 .5px rgba(0,0,0,.55),0 2px 6px rgba(0,0,0,.3),0 ${Math.round(22 * d)}px ${Math.round(48 * d)}px -16px rgba(0,0,0,.62)`
: `inset 0 1px 0 rgba(255,255,255,.96),inset 0 -1px 0 rgba(255,255,255,.42),0 0 0 .5px rgba(15,23,42,.14),0 1px 3px rgba(15,23,42,.07),0 ${Math.round(10 * d)}px ${Math.round(24 * d)}px -10px rgba(15,23,42,.16),0 ${Math.round(28 * d)}px ${Math.round(56 * d)}px -24px ${amb}`);
set('--lg-lift', dark ? '0 20px 40px -14px rgba(0,0,0,.62)' : `0 18px 36px -16px ${rgba(mix(tk.a1, { r: 15, g: 20, b: 30 }, 0.45), 0.32)}`);
globalThis.__VANIR_GLASS_FX__?.syncSnell?.(p.refract, tier);
return { tier, preset: p.id, accentInk: tk.accentInk, onAccent: tk.onAccent };
}
let bound = false;
function initGlassTierWatcher(getPref) {
if (bound) return;
bound = true;
const fn = () => { try { applyGlassTier(typeof getPref === 'function' ? getPref() : 'auto'); } catch (_) {} };
try {
globalThis.matchMedia?.('(prefers-reduced-transparency: reduce)')?.addEventListener?.('change', fn);
globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.addEventListener?.('change', fn);
globalThis.addEventListener?.('resize', fn, { passive: true });
} catch (_) {}
}
Object.defineProperty(__exp, "hexToRgb", { enumerable: true, get: () => hexToRgb });
Object.defineProperty(__exp, "solveContrastTokens", { enumerable: true, get: () => solveContrastTokens });
Object.defineProperty(__exp, "solveDropletOptics", { enumerable: true, get: () => solveDropletOptics });
Object.defineProperty(__exp, "isLegacyMacWkWebView", { enumerable: true, get: () => isLegacyMacWkWebView });
Object.defineProperty(__exp, "resolveGlassTier", { enumerable: true, get: () => resolveGlassTier });
Object.defineProperty(__exp, "applyGlassTier", { enumerable: true, get: () => applyGlassTier });
Object.defineProperty(__exp, "applyOpticalTokens", { enumerable: true, get: () => applyOpticalTokens });
Object.defineProperty(__exp, "initGlassTierWatcher", { enumerable: true, get: () => initGlassTierWatcher });
Object.defineProperty(__exp, "GLASS_TIERS", { enumerable: true, get: () => GLASS_TIERS });
Object.defineProperty(__exp, "GLASS_PRESET_IDS", { enumerable: true, get: () => GLASS_PRESET_IDS });
Object.defineProperty(__exp, "GLASS_PRESETS", { enumerable: true, get: () => GLASS_PRESETS });
Object.defineProperty(__exp, "relativeLuminance", { enumerable: true, get: () => relativeLuminance });
Object.defineProperty(__exp, "contrastRatio", { enumerable: true, get: () => contrastRatio });
});
__def("core/glass-tier.js", function(__req, __exp) {
const { GLASS_TIERS, GLASS_PRESET_IDS, GLASS_PRESETS, resolveGlassTier, applyGlassTier, applyOpticalTokens, initGlassTierWatcher } = __req("core/glass-optics.js");

Object.defineProperty(__exp, "GLASS_TIERS", { enumerable: true, get: () => GLASS_TIERS });
Object.defineProperty(__exp, "GLASS_PRESET_IDS", { enumerable: true, get: () => GLASS_PRESET_IDS });
Object.defineProperty(__exp, "GLASS_PRESETS", { enumerable: true, get: () => GLASS_PRESETS });
Object.defineProperty(__exp, "resolveGlassTier", { enumerable: true, get: () => resolveGlassTier });
Object.defineProperty(__exp, "applyGlassTier", { enumerable: true, get: () => applyGlassTier });
Object.defineProperty(__exp, "applyOpticalTokens", { enumerable: true, get: () => applyOpticalTokens });
Object.defineProperty(__exp, "initGlassTierWatcher", { enumerable: true, get: () => initGlassTierWatcher });
});
__def("core/preset-manifest.js", function(__req, __exp) {
const MAX_PRESET_DEPTH = 4;
const BUILTIN_PRESETS = Object.freeze({
'base-gpa': {
id: 'base-gpa',
kind: 'gpa',
minSchemaVersion: 1,
labelEn: 'Standard 4.0 Scale',
labelZh: '标准 4.0 制',
params: {
scale: 'percent-4.5',
unweightedMode: 'simple',
supportsCustomOffset: true,
separateArtCredit: false,
bands: [
{ id: 'f', min: 0, base: 0.0, unweighted: 0.0 },
{ id: 'cminus', min: 60, base: 2.3, unweighted: 1.7 },
{ id: 'c', min: 63, base: 2.6, unweighted: 2.0 },
{ id: 'cplus', min: 68, base: 3.0, unweighted: 2.0 },
{ id: 'bminus', min: 73, base: 3.3, unweighted: 3.0 },
{ id: 'b', min: 78, base: 3.6, unweighted: 3.0 },
{ id: 'bplus', min: 83, base: 3.9, unweighted: 3.0 },
{ id: 'aminus', min: 88, base: 4.2, unweighted: 4.0 },
{ id: 'a', min: 93, base: 4.5, unweighted: 4.0 }
]
}
},
shsid: {
id: 'shsid',
kind: 'gpa',
extends: 'base-gpa',
minSchemaVersion: 2,
labelEn: 'SHSID',
labelZh: 'SHSID',
params: {
separateArtCredit: true,
periodCredits: { '45m': 1.0, '60m': 1.5 },
offsets: { S: -0.5, 'S+': -0.35, H: -0.2, 'H+': -0.1, AP: 0, AL: 0 }
}
},
ib: {
id: 'ib',
kind: 'gpa',
extends: 'base-gpa',
minSchemaVersion: 2,
labelEn: 'IB Diploma',
labelZh: 'IB 课程',
params: {
scale: 'ib-7',
tokEeMatrix: true
}
},
ap: {
id: 'ap',
kind: 'gpa',
extends: 'base-gpa',
minSchemaVersion: 2,
labelEn: 'AP Track',
labelZh: 'AP 课程',
params: {
weightedBonus: { AP: 0.5, Honors: 0.3 }
}
},
'a-level': {
id: 'a-level',
kind: 'gpa',
extends: 'base-gpa',
minSchemaVersion: 2,
labelEn: 'A-Level',
labelZh: 'A-Level 课程',
params: {
scale: 'a-level',
weightedBonus: { AL: 0.5 }
}
},
'default-student': {
id: 'default-student',
kind: 'layout',
minSchemaVersion: 2,
labelEn: 'Default',
labelZh: '默认',
params: {
sidebarModules: ['home', 'today', 'tasks', 'timetable', 'notes', 'study'],
homeWidgets: ['today', 'tasks', 'timetable', 'notes', 'tool_gpa', 'tool_focus'],
density: 'comfortable'
}
},
'exam-cram': {
id: 'exam-cram',
kind: 'layout',
extends: 'default-student',
minSchemaVersion: 2,
labelEn: 'Exam Prep',
labelZh: '备考',
params: {
sidebarModules: ['home', 'today', 'tasks', 'timetable', 'notes', 'calendar', 'tool_focus', 'tool_recall', 'tool_countdown'],
homeWidgets: ['today', 'tasks', 'tool_focus', 'tool_recall', 'tool_countdown'],
density: 'compact'
}
},
minimalist: {
id: 'minimalist',
kind: 'layout',
extends: 'default-student',
minSchemaVersion: 2,
labelEn: 'Minimal',
labelZh: '精简',
params: {
sidebarModules: ['home', 'today', 'tasks', 'notes'],
homeWidgets: ['today', 'tasks', 'notes']
}
},
'stem-lab': {
id: 'stem-lab',
kind: 'layout',
extends: 'default-student',
minSchemaVersion: 2,
labelEn: 'STEM Lab',
labelZh: '理工实验室',
params: {
sidebarModules: ['home', 'today', 'tasks', 'timetable', 'notes', 'tool_math', 'tool_elements', 'tool_formulas', 'tool_gpa'],
homeWidgets: ['timetable', 'tasks', 'tool_math', 'tool_elements', 'tool_formulas', 'tool_gpa']
}
}
});
function isPlainObject(v) {
return Boolean(v) && typeof v === 'object' && !Array.isArray(v);
}
function deepClone(v) {
if (Array.isArray(v)) return v.map(deepClone);
if (isPlainObject(v)) {
const out = {};
for (const k of Object.keys(v)) out[k] = deepClone(v[k]);
return out;
}
return v;
}
function deepMerge(base, over) {
const out = isPlainObject(base) ? deepClone(base) : {};
if (!isPlainObject(over)) return out;
for (const k of Object.keys(over)) {
if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
const bv = out[k];
const ov = over[k];
if (isPlainObject(bv) && isPlainObject(ov)) out[k] = deepMerge(bv, ov);
else out[k] = deepClone(ov);
}
return out;
}
function resolvePresetManifest(id, registry = null, opts = {}) {
const currentSchemaVersion = Number.isFinite(opts.schemaVersion) ? opts.schemaVersion : 2;
const maxDepth = Number.isFinite(opts.maxDepth) ? Math.min(opts.maxDepth, MAX_PRESET_DEPTH) : MAX_PRESET_DEPTH;
const source = registry && typeof registry === 'object'
? { ...BUILTIN_PRESETS, ...registry }
: BUILTIN_PRESETS;
const chain = [];
const seen = new Set();
let curId = String(id || '').trim();
while (curId) {
if (seen.has(curId)) {
throw new Error(`Preset cycle detected at "${curId}"`);
}
if (chain.length >= maxDepth) {
throw new Error(`Preset inheritance depth exceeded max ${maxDepth} at "${curId}"`);
}
const def = Object.prototype.hasOwnProperty.call(source, curId) ? source[curId] : null;
if (!def || !isPlainObject(def)) {
throw new Error(`Unknown preset manifest "${curId}"`);
}
const minV = Number(def.minSchemaVersion || 1);
if (currentSchemaVersion < minV) {
throw new Error(`Preset "${curId}" requires schemaVersion >= ${minV} (got ${currentSchemaVersion})`);
}
seen.add(curId);
chain.push(def);
curId = def.extends ? String(def.extends).trim() : '';
}
let mergedParams = {};
let kind = chain[0]?.kind || 'layout';
let minSchemaVersion = 1;
for (let i = chain.length - 1; i >= 0; i--) {
const item = chain[i];
if (item.kind) kind = item.kind;
minSchemaVersion = Math.max(minSchemaVersion, Number(item.minSchemaVersion || 1));
mergedParams = deepMerge(mergedParams, item.params || {});
}
const leaf = chain[0];
return {
id: leaf.id,
kind,
minSchemaVersion,
labelEn: String(leaf.labelEn || leaf.id),
labelZh: String(leaf.labelZh || leaf.labelEn || leaf.id),
inheritance: chain.map((c) => c.id),
params: mergedParams
};
}
function listPresets(kind = '', registry = null) {
const source = registry && typeof registry === 'object'
? { ...BUILTIN_PRESETS, ...registry }
: BUILTIN_PRESETS;
return Object.keys(source)
.map((k) => source[k])
.filter((p) => isPlainObject(p) && (!kind || p.kind === kind))
.map((p) => ({
id: p.id,
kind: p.kind,
extends: p.extends || null,
minSchemaVersion: Number(p.minSchemaVersion || 1),
labelEn: String(p.labelEn || p.id),
labelZh: String(p.labelZh || p.labelEn || p.id)
}));
}
Object.defineProperty(__exp, "resolvePresetManifest", { enumerable: true, get: () => resolvePresetManifest });
Object.defineProperty(__exp, "listPresets", { enumerable: true, get: () => listPresets });
Object.defineProperty(__exp, "MAX_PRESET_DEPTH", { enumerable: true, get: () => MAX_PRESET_DEPTH });
Object.defineProperty(__exp, "BUILTIN_PRESETS", { enumerable: true, get: () => BUILTIN_PRESETS });
});
__def("engines/vault-durability.js", function(__req, __exp) {
const OPFS_MIRROR_NAME = 'vanir-vault-mirror.json';
let linkedFileHandle = null;
let lastOpfsSyncAt = 0;
let lastFileSyncAt = 0;
function hasOpfsSupport() {
try {
return typeof navigator !== 'undefined' &&
!!(navigator.storage && typeof navigator.storage.getDirectory === 'function');
} catch {
return false;
}
}
function hasFileSystemAccessSupport() {
try {
return typeof globalThis.showSaveFilePicker === 'function';
} catch {
return false;
}
}
async function syncOpfsMirror(store) {
if (!store || typeof store.exportText !== 'function') {
return { ok: false, error: 'store-missing' };
}
if (!hasOpfsSupport()) {
return { ok: false, error: 'opfs-unavailable' };
}
try {
const root = await navigator.storage.getDirectory();
const handle = await root.getFileHandle(OPFS_MIRROR_NAME, { create: true });
const writable = await handle.createWritable();
const payload = store.exportText();
await writable.write(payload);
await writable.close();
lastOpfsSyncAt = Date.now();
return { ok: true, fileName: OPFS_MIRROR_NAME, bytes: payload.length, at: lastOpfsSyncAt };
} catch (err) {
return { ok: false, error: String((err && err.message) || err || 'opfs-write-failed') };
}
}
async function readOpfsMirror() {
if (!hasOpfsSupport()) return null;
try {
const root = await navigator.storage.getDirectory();
const handle = await root.getFileHandle(OPFS_MIRROR_NAME, { create: false });
const file = await handle.getFile();
return await file.text();
} catch {
return null;
}
}
async function linkLocalVaultFile(store) {
if (!store || typeof store.exportText !== 'function') {
return { ok: false, error: 'store-missing' };
}
if (!hasFileSystemAccessSupport()) {
return { ok: false, error: 'fsa-unavailable' };
}
try {
const handle = await globalThis.showSaveFilePicker({
suggestedName: 'vanir-backup.planner.json',
types: [{
description: 'Vanir Backup (.planner.json)',
accept: { 'application/json': ['.json', '.planner.json'] }
}]
});
const writable = await handle.createWritable();
const payload = store.exportText();
await writable.write(payload);
await writable.close();
linkedFileHandle = handle;
lastFileSyncAt = Date.now();
return { ok: true, name: handle.name || 'vanir-backup.planner.json', bytes: payload.length, at: lastFileSyncAt };
} catch (err) {
if (err && err.name === 'AbortError') return { ok: false, cancelled: true };
return { ok: false, error: String((err && err.message) || err || 'link-failed') };
}
}
async function writeLinkedVaultFile(store) {
if (!linkedFileHandle || !store || typeof store.exportText !== 'function') {
return { ok: false, error: 'no-linked-file' };
}
try {
const writable = await linkedFileHandle.createWritable();
const payload = store.exportText();
await writable.write(payload);
await writable.close();
lastFileSyncAt = Date.now();
return { ok: true, name: linkedFileHandle.name || 'vanir-backup.planner.json', bytes: payload.length, at: lastFileSyncAt };
} catch (err) {
return { ok: false, error: String((err && err.message) || err || 'write-failed') };
}
}
function getDurabilityStatus(store, sync) {
const health = store && typeof store.dataHealth === 'function' ? store.dataHealth() : {};
const meta = store && typeof store.meta === 'function' ? store.meta() : {};
const syncStatus = sync && typeof sync.state === 'function' ? sync.state() : null;
const syncOn = !!(meta && meta.syncEnabled && meta.syncCode);
return {
layers: {
localPrimary: { ok: true, safetyCopies: Number(health.safetyCopies || 0) },
opfsMirror: { supported: hasOpfsSupport(), fileName: OPFS_MIRROR_NAME, lastSyncAt: lastOpfsSyncAt },
linkedFile: {
supported: hasFileSystemAccessSupport(),
linked: !!linkedFileHandle,
name: linkedFileHandle ? String(linkedFileHandle.name || '') : '',
lastSyncAt: lastFileSyncAt
},
permanentRelay: {
configured: syncOn,
connected: !!(syncStatus && syncStatus.state === 'connected'),
lastSync: Number((meta && meta.lastSync) || 0)
}
},
activeCount: 1 + (lastOpfsSyncAt ? 1 : 0) + (linkedFileHandle ? 1 : 0) + (syncOn ? 1 : 0)
};
}
Object.defineProperty(__exp, "syncOpfsMirror", { enumerable: true, get: () => syncOpfsMirror });
Object.defineProperty(__exp, "readOpfsMirror", { enumerable: true, get: () => readOpfsMirror });
Object.defineProperty(__exp, "linkLocalVaultFile", { enumerable: true, get: () => linkLocalVaultFile });
Object.defineProperty(__exp, "writeLinkedVaultFile", { enumerable: true, get: () => writeLinkedVaultFile });
Object.defineProperty(__exp, "hasOpfsSupport", { enumerable: true, get: () => hasOpfsSupport });
Object.defineProperty(__exp, "hasFileSystemAccessSupport", { enumerable: true, get: () => hasFileSystemAccessSupport });
Object.defineProperty(__exp, "getDurabilityStatus", { enumerable: true, get: () => getDurabilityStatus });
});
__def("core/audio.js", function(__req, __exp) {
const LS_SFX_ON = 'sp.v10.sfx';
let audioCtx = null;
let unlocked = false;
let hookBound = false;
function getSoundPref() {
try {
return localStorage.getItem(LS_SFX_ON) !== '0';
} catch (_) {
return true;
}
}
function setSoundPref(enabled) {
const on = Boolean(enabled);
try { localStorage.setItem(LS_SFX_ON, on ? '1' : '0'); } catch (_) {}
return on;
}
function getOrCreateCtx() {
const Ctx = globalThis.AudioContext || globalThis.webkitAudioContext;
if (typeof Ctx !== 'function') return null;
if (!audioCtx || audioCtx.state === 'closed') {
try {
audioCtx = new Ctx();
} catch (_) {
return null;
}
}
return audioCtx;
}
function tryUnlockFromGesture() {
const ctx = getOrCreateCtx();
if (!ctx) return;
if (ctx.state === 'suspended') {
try {
const p = ctx.resume?.();
if (p && typeof p.then === 'function') {
p.then(() => {
if (ctx.state === 'running') markUnlocked();
}).catch(() => {});
}
} catch (_) {}
}
try {
if (typeof ctx.createBuffer === 'function' && typeof ctx.createBufferSource === 'function') {
const buf = ctx.createBuffer(1, 1, 22050);
const src = ctx.createBufferSource();
src.buffer = buf;
src.connect(ctx.destination);
src.start(0);
}
} catch (_) {}
if (ctx.state === 'running') markUnlocked();
}
function markUnlocked() {
if (unlocked) return;
unlocked = true;
if (typeof globalThis.removeEventListener === 'function') {
for (const evt of ['pointerdown', 'click', 'touchstart', 'keydown']) {
globalThis.removeEventListener(evt, tryUnlockFromGesture, true);
}
}
}
function initAudioUnlock() {
if (hookBound || typeof globalThis.addEventListener !== 'function') return;
hookBound = true;
for (const evt of ['pointerdown', 'click', 'touchstart', 'keydown']) {
globalThis.addEventListener(evt, tryUnlockFromGesture, true);
}
}
function withAudio(fn) {
const ctx = getOrCreateCtx();
if (!ctx || ctx.state === 'closed') return false;
if (ctx.state === 'suspended' && typeof ctx.resume === 'function') {
try {
const p = ctx.resume();
if (p && typeof p.then === 'function') {
p.then(() => {
if (ctx.state !== 'closed') fn(ctx);
}).catch(() => {});
return true;
}
} catch (_) {}
}
try {
fn(ctx);
return true;
} catch (_) {
return false;
}
}
function playTone(ctx, freq, startOffset, duration, type, peakGain, endFreq) {
const t0 = (ctx.currentTime || 0) + startOffset;
const osc = ctx.createOscillator?.();
const gain = ctx.createGain?.();
if (!osc || !gain) return;
osc.type = type || 'triangle';
osc.frequency?.setValueAtTime?.(freq, t0);
if (endFreq && osc.frequency?.exponentialRampToValueAtTime) {
osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t0 + duration);
}
gain.gain?.setValueAtTime?.(0.0001, t0);
gain.gain?.linearRampToValueAtTime?.(peakGain, t0 + Math.min(0.015, duration * 0.3));
gain.gain?.exponentialRampToValueAtTime?.(0.0001, t0 + duration);
osc.connect?.(gain);
gain.connect?.(ctx.destination);
osc.start?.(t0);
osc.stop?.(t0 + duration + 0.02);
}
function playAlarmChime() {
return withAudio((ctx) => {
const notes = [523.25, 659.25, 783.99, 1046.5];
notes.forEach((freq, idx) => {
playTone(ctx, freq, 0.02 + idx * 0.11, 0.34, idx % 2 === 0 ? 'triangle' : 'square', idx % 2 === 0 ? 0.22 : 0.10);
});
});
}
function playUiTick() {
if (!getSoundPref()) return false;
return withAudio((ctx) => {
playTone(ctx, 680, 0.005, 0.045, 'triangle', 0.08, 920);
});
}
function playSuccessChime() {
if (!getSoundPref()) return false;
return withAudio((ctx) => {
const notes = [659.25, 783.99, 1046.5];
notes.forEach((f, idx) => playTone(ctx, f, 0.01 + idx * 0.08, 0.2, 'triangle', 0.16));
});
}
function playFanfare() {
if (!getSoundPref()) return false;
return withAudio((ctx) => {
const notes = [523.25, 659.25, 783.99, 987.77, 1046.5];
notes.forEach((f, idx) => playTone(ctx, f, 0.02 + idx * 0.085, idx === 4 ? 0.38 : 0.16, 'triangle', 0.18));
});
}
function playKairiosBoop(step = 1) {
if (!getSoundPref()) return false;
return withAudio((ctx) => {
const base = 360 + Math.min(20, Math.max(1, step)) * 28;
playTone(ctx, base, 0.005, 0.09, 'square', 0.11, base * 1.32);
});
}
function playKairiosBoom() {
if (!getSoundPref()) return false;
return withAudio((ctx) => {
playTone(ctx, 220, 0.01, 0.42, 'square', 0.18, 38);
if (typeof ctx.createBuffer === 'function' && typeof ctx.createBufferSource === 'function') {
const len = Math.max(1024, Math.floor((ctx.sampleRate || 44100) * 0.36));
const buf = ctx.createBuffer(1, len, ctx.sampleRate || 44100);
const data = buf.getChannelData?.(0);
if (data) {
for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
}
const src = ctx.createBufferSource();
const gain = ctx.createGain?.();
src.buffer = buf;
if (gain) {
const t0 = ctx.currentTime || 0;
gain.gain?.setValueAtTime?.(0.18, t0);
gain.gain?.exponentialRampToValueAtTime?.(0.0001, t0 + 0.36);
src.connect?.(gain);
gain.connect?.(ctx.destination);
}
src.start?.(ctx.currentTime || 0);
}
});
}
globalThis.__VANIR_AUDIO__ = { initAudioUnlock, playUiTick, playSuccessChime, playAlarmChime, playFanfare };
initAudioUnlock();
Object.defineProperty(__exp, "getSoundPref", { enumerable: true, get: () => getSoundPref });
Object.defineProperty(__exp, "setSoundPref", { enumerable: true, get: () => setSoundPref });
Object.defineProperty(__exp, "initAudioUnlock", { enumerable: true, get: () => initAudioUnlock });
Object.defineProperty(__exp, "playAlarmChime", { enumerable: true, get: () => playAlarmChime });
Object.defineProperty(__exp, "playUiTick", { enumerable: true, get: () => playUiTick });
Object.defineProperty(__exp, "playSuccessChime", { enumerable: true, get: () => playSuccessChime });
Object.defineProperty(__exp, "playFanfare", { enumerable: true, get: () => playFanfare });
Object.defineProperty(__exp, "playKairiosBoop", { enumerable: true, get: () => playKairiosBoop });
Object.defineProperty(__exp, "playKairiosBoom", { enumerable: true, get: () => playKairiosBoom });
});
__def("ics/ics.ts", function(__req, __exp) {
const textEnc = typeof TextEncoder === "function" ? new TextEncoder() : null;
function utf8ByteLen(s) {
if (textEnc) return textEnc.encode(s).length;
return unescape(encodeURIComponent(s)).length;
}
function foldIcsLine(line) {
const s = String(line || "").replace(/\r?\n/g, " ");
if (utf8ByteLen(s) <= 75) return s;
const chunks = [];
let cur = "";
let curBytes = 0;
let limit = 75;
for (const ch of s) {
const chBytes = utf8ByteLen(ch);
if (curBytes + chBytes > limit && cur.length > 0) {
chunks.push(cur);
cur = " " + ch;
curBytes = 1 + chBytes;
limit = 75;
} else {
cur += ch;
curBytes += chBytes;
}
}
if (cur.length > 0) chunks.push(cur);
return chunks.join("\r\n");
}
function unfoldIcsLines(raw) {
const normalized = String(raw || "").replace(/\r\n/g, "\n").replace(/\r/g, "\n");
const rawLines = normalized.split("\n");
const out = [];
for (const ln of rawLines) {
if ((ln.startsWith(" ") || ln.startsWith("	")) && out.length > 0) {
out[out.length - 1] += ln.slice(1);
} else {
out.push(ln);
}
}
return out;
}
function escapeIcsText(raw) {
return String(raw || "").replace(/\\/g, "\\\\").replace(/\r?\n/g, "\\n").replace(/;/g, "\\;").replace(/,/g, "\\,");
}
function unescapeIcsText(raw) {
let out = "";
const s = String(raw || "");
for (let i = 0; i < s.length; i++) {
const c = s[i];
if (c === "\\" && i + 1 < s.length) {
const nx = s[++i];
if (nx === "n" || nx === "N") out += "\n";
else if (nx === "\\") out += "\\";
else if (nx === ";") out += ";";
else if (nx === ",") out += ",";
else out += nx;
} else {
out += c;
}
}
return out;
}
function pad2(n) {
const v = Math.floor(Math.max(0, n));
return v < 10 ? `0${v}` : String(v);
}
function formatIcsDateTime(dayKey, hm) {
const compactDate = String(dayKey || "2026-12-12").replace(/-/g, "").slice(0, 8);
const m = String(hm || "").trim().match(/^(\d{1,2}):(\d{2})$/);
if (!m) return { prop: ";VALUE=DATE", val: compactDate };
return { prop: "", val: `${compactDate}T${pad2(Number(m[1]))}${pad2(Number(m[2]))}00` };
}
function parseIcsDateTime(rawVal) {
const v = String(rawVal || "").trim();
const dtM = v.match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})Z?)?$/);
if (!dtM) return null;
const date = `${dtM[1]}-${dtM[2]}-${dtM[3]}`;
if (!dtM[4] || !dtM[5]) return { date, allDay: true };
return { date, time: `${dtM[4]}:${dtM[5]}`, allDay: false };
}
function addDaysKey(dayKey, delta) {
const m = String(dayKey || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
if (!m) return dayKey;
const dt = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]) + delta));
return `${dt.getUTCFullYear()}-${pad2(dt.getUTCMonth() + 1)}-${pad2(dt.getUTCDate())}`;
}
function exportLandscapeIcs(store, u, opts = {}) {
const today = u?.today?.() || "2026-12-12";
const horizon = Math.max(1, Math.min(28, Number(opts.horizonDays || 7)));
const lines = [
"BEGIN:VCALENDAR",
"VERSION:2.0",
"PRODID:-//Landscape//Pixel Academic Flow V10//EN",
"CALSCALE:GREGORIAN",
"X-WR-CALNAME:Landscape Schedule"
];
const pushEvent = (ev) => {
const dtStart = formatIcsDateTime(ev.dayKey, ev.startTime);
const dtEnd = ev.endTime ? formatIcsDateTime(ev.dayKey, ev.endTime) : null;
lines.push("BEGIN:VEVENT");
lines.push(foldIcsLine(`UID:${ev.uid}`));
lines.push(foldIcsLine(`SUMMARY:${escapeIcsText(ev.summary)}`));
lines.push(`DTSTART${dtStart.prop}:${dtStart.val}`);
if (dtEnd) lines.push(`DTEND${dtEnd.prop}:${dtEnd.val}`);
if (ev.location) lines.push(foldIcsLine(`LOCATION:${escapeIcsText(ev.location)}`));
if (ev.description) lines.push(foldIcsLine(`DESCRIPTION:${escapeIcsText(ev.description)}`));
if (ev.alarmMins && ev.alarmMins > 0 && ev.startTime) {
lines.push("BEGIN:VALARM");
lines.push("ACTION:DISPLAY");
lines.push(`TRIGGER:-PT${Math.round(ev.alarmMins)}M`);
lines.push(foldIcsLine(`DESCRIPTION:${escapeIcsText(ev.summary)}`));
lines.push("END:VALARM");
}
lines.push("END:VEVENT");
};
for (let d = 0; d < horizon; d++) {
const dk = u?.addDays ? u.addDays(today, d) : addDaysKey(today, d);
const lessons = typeof store?.lessonsFor === "function" ? store.lessonsFor(dk) : [];
for (const ls of lessons) {
if (!ls || !ls.start) continue;
const pid = String(ls.id || ls.periodId || ls.period || ls.start).replace(/[^A-Za-z0-9_-]/g, "");
pushEvent({
uid: `landscape-lesson-${dk}-${pid}@landscape.local`,
summary: String(ls.subject || ls.title || "Class"),
dayKey: dk,
startTime: String(ls.start),
endTime: ls.end ? String(ls.end) : void 0,
location: ls.room ? String(ls.room) : void 0,
description: ls.teacher ? `Teacher: ${String(ls.teacher)}` : void 0,
alarmMins: 10
});
}
}
for (const pb of store?.all?.("plans") || []) {
if (!pb || pb._del || !pb.dayKey || !pb.startTime) continue;
pushEvent({
uid: `landscape-plan-${String(pb.id || pb.dayKey + "_" + pb.startTime)}@landscape.local`,
summary: `Study: ${String(pb.title || "Focus")}`,
dayKey: String(pb.dayKey),
startTime: String(pb.startTime),
endTime: pb.endTime ? String(pb.endTime) : void 0,
description: `Adaptive Focus Block (${Number(pb.minutes || 30)}m)`,
alarmMins: 5
});
}
for (const ev of store?.all?.("events") || []) {
if (!ev || ev._del || !ev.date) continue;
pushEvent({
uid: String(ev.icsUid || `landscape-event-${String(ev.id)}@landscape.local`),
summary: String(ev.title || "Event"),
dayKey: String(ev.date),
startTime: ev.time ? String(ev.time) : void 0,
endTime: ev.endTime ? String(ev.endTime) : void 0,
location: ev.location ? String(ev.location) : void 0,
description: ev.notes ? String(ev.notes) : void 0
});
}
for (const hw of store?.all?.("homework") || []) {
if (!hw || hw._del || hw.done) continue;
const due = String(hw.dueDate || hw.due || "");
if (!/^\d{4}-\d{2}-\d{2}$/.test(due)) continue;
pushEvent({
uid: `landscape-hw-${String(hw.id)}@landscape.local`,
summary: `[HW] ${String(hw.title || "")}`,
dayKey: due,
description: hw.estMinutes ? `Est ${hw.estMinutes}m` : void 0
});
}
lines.push("END:VCALENDAR");
return lines.join("\r\n") + "\r\n";
}
function parseIcsCalendar(raw) {
const lines = unfoldIcsLines(raw);
const events = [];
let cur = null;
let inAlarm = false;
for (const rawLine of lines) {
const ln = rawLine.trim();
if (!ln) continue;
const upper = ln.toUpperCase();
if (upper === "BEGIN:VEVENT") {
cur = {};
inAlarm = false;
continue;
}
if (upper === "END:VEVENT") {
if (cur && cur.date && cur.summary) {
events.push({
uid: String(cur.uid || `ics_${cur.date}_${cur.summary.slice(0, 24)}`),
summary: String(cur.summary),
date: String(cur.date),
time: cur.time,
endDate: cur.endDate,
endTime: cur.endTime,
location: cur.location,
description: cur.description,
allDay: cur.allDay
});
}
cur = null;
inAlarm = false;
continue;
}
if (upper === "BEGIN:VALARM") {
inAlarm = true;
continue;
}
if (upper === "END:VALARM") {
inAlarm = false;
continue;
}
if (!cur || inAlarm) continue;
const colon = ln.indexOf(":");
if (colon <= 0) continue;
const keyPart = ln.slice(0, colon);
const valPart = ln.slice(colon + 1);
const propName = keyPart.split(";")[0].toUpperCase();
if (propName === "UID") cur.uid = valPart.trim();
else if (propName === "SUMMARY") cur.summary = unescapeIcsText(valPart);
else if (propName === "DESCRIPTION") cur.description = unescapeIcsText(valPart);
else if (propName === "LOCATION") cur.location = unescapeIcsText(valPart);
else if (propName === "DTSTART") {
const parsed = parseIcsDateTime(valPart);
if (parsed) {
cur.date = parsed.date;
if (parsed.time) cur.time = parsed.time;
cur.allDay = parsed.allDay;
}
} else if (propName === "DTEND") {
const parsed = parseIcsDateTime(valPart);
if (parsed) {
cur.endDate = parsed.date;
if (parsed.time) cur.endTime = parsed.time;
}
}
}
return events;
}
function importIcsTransactional(store, raw) {
const parsed = parseIcsCalendar(raw);
const existing = (store.all("events") || []).filter((e) => e && !e._del);
const byUid =  new Map();
for (const e of existing) {
if (typeof e.icsUid === "string" && e.icsUid) byUid.set(e.icsUid, e);
}
const addedIds = [];
const snapshots = [];
let added = 0;
let updated = 0;
for (const ev of parsed) {
const hit = byUid.get(ev.uid);
const payload = {
title: ev.summary,
date: ev.date,
time: ev.time || "",
endTime: ev.endTime || "",
location: ev.location || "",
notes: ev.description || "",
icsUid: ev.uid
};
if (hit && typeof hit.id === "string") {
snapshots.push({ id: hit.id, prev: { ...hit } });
store.patch?.("events", hit.id, payload);
updated++;
} else {
const rec = store.add?.("events", payload);
if (rec && typeof rec.id === "string") {
addedIds.push(rec.id);
byUid.set(ev.uid, rec);
}
added++;
}
}
return {
added,
updated,
undo: () => {
for (const id of addedIds) store.remove?.("events", id);
for (const snap of snapshots) store.patch?.("events", snap.id, snap.prev);
}
};
}

Object.defineProperty(__exp, "escapeIcsText", { enumerable: true, get: () => escapeIcsText });
Object.defineProperty(__exp, "exportLandscapeIcs", { enumerable: true, get: () => exportLandscapeIcs });
Object.defineProperty(__exp, "foldIcsLine", { enumerable: true, get: () => foldIcsLine });
Object.defineProperty(__exp, "importIcsTransactional", { enumerable: true, get: () => importIcsTransactional });
Object.defineProperty(__exp, "parseIcsCalendar", { enumerable: true, get: () => parseIcsCalendar });
Object.defineProperty(__exp, "unescapeIcsText", { enumerable: true, get: () => unescapeIcsText });
Object.defineProperty(__exp, "unfoldIcsLines", { enumerable: true, get: () => unfoldIcsLines });
});
__def("core/attachment-blob-store.js", function(__req, __exp) {
const ATTACHMENT_BLOB_DB = 'landscape_att_blobs_v1';
const BLOB_STORE = 'blobs';
const memoryBlobs = new Map();
let dbPromise = null;
let openedIdbRef = null;
function openBlobDb() {
const idb = globalThis.indexedDB;
if (!idb || typeof idb.open !== 'function') {
dbPromise = null;
openedIdbRef = null;
return Promise.resolve(null);
}
if (dbPromise && openedIdbRef === idb) return dbPromise;
openedIdbRef = idb;
dbPromise = new Promise((resolve) => {
try {
const req = idb.open(ATTACHMENT_BLOB_DB, 1);
req.onupgradeneeded = () => {
const db = req.result;
if (!db.objectStoreNames.contains(BLOB_STORE)) {
db.createObjectStore(BLOB_STORE, { keyPath: 'id' });
}
};
req.onsuccess = () => {
const db = req.result;
db.onversionchange = () => {
try { db.close(); } catch (_) {}
dbPromise = null;
};
db.onclose = () => { dbPromise = null; };
resolve(db);
};
req.onerror = () => {
dbPromise = null;
resolve(null);
};
req.onblocked = () => {
dbPromise = null;
resolve(null);
};
} catch (_) {
dbPromise = null;
resolve(null);
}
});
return dbPromise;
}
async function putAttachmentBlob(id, blob, meta = {}) {
if (!id || !blob) return false;
const rec = {
id: String(id),
blob,
name: String(meta.name || blob.name || 'attachment').slice(0, 140),
mime: String(meta.mime || blob.type || 'application/octet-stream').slice(0, 120),
size: Number(meta.size ?? blob.size) || 0,
updatedAt: Date.now()
};
const db = await openBlobDb();
if (!db) {
memoryBlobs.set(rec.id, rec);
return true;
}
return new Promise((resolve) => {
try {
const tx = db.transaction(BLOB_STORE, 'readwrite');
tx.objectStore(BLOB_STORE).put(rec);
tx.oncomplete = () => resolve(true);
tx.onerror = () => resolve(false);
tx.onabort = () => resolve(false);
} catch (_) {
resolve(false);
}
});
}
function getMemoryAttachmentBlobCount() {
return memoryBlobs.size;
}
async function getAttachmentBlob(id) {
if (!id) return null;
const key = String(id);
const db = await openBlobDb();
if (db) {
const found = await new Promise((resolve) => {
try {
const tx = db.transaction(BLOB_STORE, 'readonly');
const req = tx.objectStore(BLOB_STORE).get(key);
req.onsuccess = () => resolve(req.result || null);
req.onerror = () => resolve(null);
} catch (_) {
resolve(null);
}
});
if (found?.blob) return found;
}
return memoryBlobs.get(key) || null;
}
async function listAttachmentBlobMeta() {
const out = [];
const seen = new Set();
const pickMeta = (r) => ({
id: String(r.id),
name: String(r.name || 'attachment'),
mime: String(r.mime || 'application/octet-stream'),
size: Number(r.size ?? r.blob?.size) || 0,
updatedAt: Number(r.updatedAt) || 0
});
const db = await openBlobDb();
if (db) {
const idbRows = await new Promise((resolve) => {
const list = [];
try {
const tx = db.transaction(BLOB_STORE, 'readonly');
const os = tx.objectStore(BLOB_STORE);
if (typeof os.openCursor === 'function') {
const req = os.openCursor();
req.onsuccess = () => {
const cur = req.result;
if (!cur) { resolve(list); return; }
if (cur.value?.id) list.push(pickMeta(cur.value));
cur.continue();
};
req.onerror = () => resolve(list);
} else if (typeof os.getAll === 'function') {
const req = os.getAll();
req.onsuccess = () => {
for (const r of (req.result || [])) if (r?.id) list.push(pickMeta(r));
resolve(list);
};
req.onerror = () => resolve(list);
} else {
resolve(list);
}
} catch (_) {
resolve(list);
}
});
for (const m of idbRows) {
if (!seen.has(m.id)) { seen.add(m.id); out.push(m); }
}
}
for (const r of memoryBlobs.values()) {
if (r?.id && !seen.has(r.id)) {
seen.add(r.id);
out.push(pickMeta(r));
}
}
return out;
}
async function hasAttachmentBlob(id) {
if (!id) return false;
const key = String(id);
const db = await openBlobDb();
if (db) {
const found = await new Promise((resolve) => {
try {
const tx = db.transaction(BLOB_STORE, 'readonly');
const os = tx.objectStore(BLOB_STORE);
if (typeof os.count === 'function') {
const req = os.count(key);
req.onsuccess = () => resolve(Number(req.result) > 0);
req.onerror = () => resolve(false);
} else if (typeof os.getKey === 'function') {
const req = os.getKey(key);
req.onsuccess = () => resolve(Boolean(req.result));
req.onerror = () => resolve(false);
} else {
const req = os.get(key);
req.onsuccess = () => resolve(Boolean(req.result?.blob));
req.onerror = () => resolve(false);
}
} catch (_) {
resolve(false);
}
});
if (found) return true;
}
return memoryBlobs.has(key);
}
async function deleteAttachmentBlob(id) {
if (!id) return false;
const key = String(id);
memoryBlobs.delete(key);
const db = await openBlobDb();
if (!db) return true;
return new Promise((resolve) => {
try {
const tx = db.transaction(BLOB_STORE, 'readwrite');
tx.objectStore(BLOB_STORE).delete(key);
tx.oncomplete = () => resolve(true);
tx.onerror = () => resolve(true);
} catch (_) {
resolve(true);
}
});
}
async function clearAllAttachmentBlobs() {
memoryBlobs.clear();
const db = await openBlobDb();
if (!db) return true;
return new Promise((resolve) => {
try {
const tx = db.transaction(BLOB_STORE, 'readwrite');
tx.objectStore(BLOB_STORE).clear();
tx.oncomplete = () => resolve(true);
tx.onerror = () => resolve(true);
} catch (_) {
resolve(true);
}
});
}
async function requestPersistentAttachmentQuota() {
const st = globalThis.navigator?.storage;
if (!st || typeof st.persist !== 'function') {
return { persisted: false, supported: false };
}
try {
const persisted = Boolean(await st.persist());
return { persisted, supported: true };
} catch (_) {
return { persisted: false, supported: true };
}
}
async function getAttachmentStorageQuota() {
const st = globalThis.navigator?.storage;
let usage = 0;
let quota = 0;
let persisted = false;
let supported = false;
if (st && typeof st.estimate === 'function') {
supported = true;
try {
const est = await st.estimate();
usage = Number(est?.usage) || 0;
quota = Number(est?.quota) || 0;
} catch (_) {}
}
if (st && typeof st.persisted === 'function') {
try {
persisted = Boolean(await st.persisted());
} catch (_) {}
}
if (!supported && memoryBlobs.size > 0) {
for (const r of memoryBlobs.values()) usage += Number(r?.size) || 0;
}
return { usage, quota, persisted, supported };
}
Object.defineProperty(__exp, "putAttachmentBlob", { enumerable: true, get: () => putAttachmentBlob });
Object.defineProperty(__exp, "getAttachmentBlob", { enumerable: true, get: () => getAttachmentBlob });
Object.defineProperty(__exp, "listAttachmentBlobMeta", { enumerable: true, get: () => listAttachmentBlobMeta });
Object.defineProperty(__exp, "hasAttachmentBlob", { enumerable: true, get: () => hasAttachmentBlob });
Object.defineProperty(__exp, "deleteAttachmentBlob", { enumerable: true, get: () => deleteAttachmentBlob });
Object.defineProperty(__exp, "clearAllAttachmentBlobs", { enumerable: true, get: () => clearAllAttachmentBlobs });
Object.defineProperty(__exp, "requestPersistentAttachmentQuota", { enumerable: true, get: () => requestPersistentAttachmentQuota });
Object.defineProperty(__exp, "getAttachmentStorageQuota", { enumerable: true, get: () => getAttachmentStorageQuota });
Object.defineProperty(__exp, "getMemoryAttachmentBlobCount", { enumerable: true, get: () => getMemoryAttachmentBlobCount });
Object.defineProperty(__exp, "ATTACHMENT_BLOB_DB", { enumerable: true, get: () => ATTACHMENT_BLOB_DB });
});
__def("core/attachments.js", function(__req, __exp) {
const { getStore, getSync, getU, withRelayUrl } = __req("core/env.js");
const { isZh, t } = __req("core/i18n.js");
const { el } = __req("ui/dom.js");
const { openDialog } = __req("ui/dialog.js");
const { showToast } = __req("ui/toast.js");
const { clearAllAttachmentBlobs, deleteAttachmentBlob, getAttachmentBlob, getAttachmentStorageQuota, hasAttachmentBlob, listAttachmentBlobMeta, putAttachmentBlob, requestPersistentAttachmentQuota } = __req("core/attachment-blob-store.js");
const MAX_ATTACHMENT_BYTES = Infinity;
const INLINE_ATTACHMENT_MAX_BYTES = 128 * 1024;

let activeViewerBlobUrl = '';
function formatFileSize(bytes) {
const n = Number(bytes) || 0;
if (n < 1024) return `${n} B`;
if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
if (n < 1024 * 1024 * 1024) return `${(n / (1024 * 1024)).toFixed(2)} MB`;
return `${(n / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}
function makeAttId() {
const u = getU();
return u?.uid ? u.uid('att') : `att_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}
function readSmallFileAsDataUrl(file) {
if (typeof FileReader === 'function') {
return new Promise((resolve, reject) => {
const reader = new FileReader();
reader.onerror = () => reject(new Error('read_failed'));
reader.onload = () => resolve(String(reader.result || ''));
reader.readAsDataURL(file);
});
}
return Promise.resolve(file.arrayBuffer?.()).then((buf) => {
if (!buf) return '';
const bytes = new Uint8Array(buf);
const mime = String(file.type || 'application/octet-stream');
if (typeof Buffer === 'function') {
return `data:${mime};base64,${Buffer.from(bytes).toString('base64')}`;
}
let bin = '';
for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
return `data:${mime};base64,${globalThis.btoa(bin)}`;
});
}
async function readFileAsAttachment(file) {
if (!file) throw new Error('no_file');
const id = makeAttId();
const name = String(file.name || 'file').slice(0, 140);
const mime = String(file.type || 'application/octet-stream').slice(0, 120);
const size = Number(file.size) || 0;
const addedAt = Date.now();
if (size > INLINE_ATTACHMENT_MAX_BYTES) {
requestPersistentAttachmentQuota().catch(() => {});
try {
const q = await getAttachmentStorageQuota();
if (q.quota > 0 && size > Math.max(0, q.quota - q.usage)) {
const zh = isZh();
showToast(zh ? '浏览器剩余空间可能不足，正在尝试写入附件存储库。' : 'Browser quota headroom is tight; attempting Attachment Vault write.', 'warn');
}
} catch (_) {}
const persisted = await putAttachmentBlob(id, file, { name, mime, size });
if (!persisted) {
const zh = isZh();
showToast(zh ? '本地附件存储写入失败（配额不足或 IndexedDB 异常）。' : 'Attachment Vault could not persist this file (storage quota or IndexedDB error).', 'warn');
}
return { id, name, mime, size, storage: 'idb', dataUrl: '', remoteFileId: '', addedAt };
}
const dataUrl = await readSmallFileAsDataUrl(file);
return { id, name, mime, size, storage: 'inline', dataUrl, remoteFileId: '', addedAt };
}
function noteIdForAtt(att) {
return att?.noteId || `fn_att_${att?.id || ''}`;
}
function patchAttachmentRemoteMeta(taskSpec, attId, patchFields, storeOverride) {
const store = storeOverride || getStore();
if (!store || !attId) return;
const col = taskSpec?.kind === 'todo' ? 'todos' : 'homework';
const cur = taskSpec?.id ? store.get?.(col, taskSpec.id) : null;
let patchedAtt = null;
if (cur && !cur._del && Array.isArray(cur.attachments)) {
const nextList = cur.attachments.map((x) => {
if (!x || x.id !== attId) return x;
patchedAtt = { ...x, ...patchFields };
return patchedAtt;
});
if (patchedAtt) store.patch(col, taskSpec.id, { attachments: nextList });
}
const nId = patchedAtt?.noteId || `fn_att_${attId}`;
const note = store.get?.('folio_note', nId);
if (note && !note._del && note.attachment?.id === attId) {
store.put('folio_note', {
...note,
attachment: { ...note.attachment, ...patchFields },
updated: Date.now()
});
}
store.flush?.();
getSync()?.now?.();
}
function resolveRelayFileUrl(pathWithQuery) {
const sync = getSync();
const rawBase = String(sync?.relayBase?.() || sync?.state?.()?.url || '').trim().replace(/\/+$/, '');
const cleanPath = String(pathWithQuery || '').startsWith('/') ? String(pathWithQuery) : `/${String(pathWithQuery || '')}`;
return withRelayUrl(rawBase ? `${rawBase}${cleanPath}` : cleanPath);
}
async function uploadAttachmentBlobToRelay(taskSpec, att, storeOverride, blobOverride = null) {
if (!att?.id || att.remoteFileId || typeof globalThis.fetch !== 'function') return null;
const sync = getSync();
const code = sync?.state?.()?.code || '';
if (!code) return null;
const blob = blobOverride || (await getAttachmentBlob(att.id))?.blob;
if (!blob) return null;
const e2ee = Boolean(sync?.isE2ee?.());
const wCode = e2ee ? (sync?.relayAuthCode?.() || code) : code;
let upName = att.name || 'attachment';
let upType = att.mime || 'application/octet-stream';
let upBody = blob;
if (e2ee && typeof sync?.encryptFile === 'function') {
const buf = await blob.arrayBuffer();
const packed = await sync.encryptFile(buf, { name: upName, type: upType });
if (packed) {
upName = `enc-${Date.now().toString(36)}.lzk`;
upType = 'application/octet-stream';
upBody = packed;
}
}
const url = resolveRelayFileUrl(`/api/files/upload?code=${encodeURIComponent(wCode)}&name=${encodeURIComponent(upName)}&type=${encodeURIComponent(upType)}`);
const res = await fetch(url, {
method: 'POST',
body: upBody
});
const j = await res.json();
if (!j?.ok || !j?.file?.id) return null;
patchAttachmentRemoteMeta(taskSpec, att.id, { remoteFileId: j.file.id, remoteEncrypted: e2ee }, storeOverride);
return j.file.id;
}
async function downloadRemoteAttachmentBlob(att) {
if (!att?.remoteFileId || typeof globalThis.fetch !== 'function') return null;
const sync = getSync();
const code = sync?.state?.()?.code || '';
if (!code) return null;
const e2ee = Boolean(sync?.isE2ee?.());
const wCode = e2ee ? (sync?.relayAuthCode?.() || code) : code;
const url = resolveRelayFileUrl(`/api/files/get?code=${encodeURIComponent(wCode)}&id=${encodeURIComponent(att.remoteFileId)}`);
const res = await fetch(url);
if (!res.ok) return null;
const buf = await res.arrayBuffer();
let blob = null;
let mime = inferAttachmentMime(att, '');
if ((att.remoteEncrypted || e2ee) && typeof sync?.decryptFile === 'function') {
const dec = await sync.decryptFile(new Uint8Array(buf));
if (!dec) return null;
mime = dec.meta?.type || mime;
blob = typeof Blob === 'function' ? new Blob([dec.bytes], { type: mime }) : null;
} else {
blob = typeof Blob === 'function' ? new Blob([buf], { type: mime }) : null;
}
if (blob) await putAttachmentBlob(att.id, blob, { name: att.name, mime, size: blob.size || att.size });
return blob ? { blob, mime } : null;
}
function syncAttachmentNote(taskSpec, att, storeOverride) {
const store = storeOverride || getStore();
if (!store || !att?.id) return null;
const noteId = noteIdForAtt(att);
att.noteId = noteId;
const existing = store.get?.('folio_note', noteId);
const subId = taskSpec?.subjectId ? (String(taskSpec.subjectId).startsWith('ps_') ? taskSpec.subjectId : `ps_${taskSpec.subjectId}`) : '';
const now = Date.now();
const sizeNum = Number(att.size) || 0;
const storageMode = att.storage || (sizeNum > INLINE_ATTACHMENT_MAX_BYTES ? 'idb' : 'inline');
const noteDataUrl = taskSpec?.id ? '' : (storageMode !== 'idb' && sizeNum <= INLINE_ATTACHMENT_MAX_BYTES ? (att.dataUrl || '') : '');
const payload = {
...(existing && !existing._del ? existing : {}),
id: noteId,
_del: false,
title: `[${att.name}] ${taskSpec?.title || 'Task'}`,
body: `Attached to ${taskSpec?.title || 'task'} (${formatFileSize(sizeNum)})`,
subjectId: subId,
tags: ['attachment', 'burden'],
starred: Boolean(existing?.starred),
attachment: {
id: att.id,
name: att.name,
mime: att.mime || '',
size: sizeNum,
storage: storageMode,
dataUrl: noteDataUrl,
remoteFileId: att.remoteFileId || '',
remoteEncrypted: Boolean(att.remoteEncrypted),
taskId: taskSpec?.id || '',
taskKind: taskSpec?.kind || 'homework',
taskTitle: taskSpec?.title || '',
subjectId: taskSpec?.subjectId || ''
},
created: existing?.created || now,
updated: now
};
store.put('folio_note', payload);
return payload;
}
function sanitizeAttRecord(att) {
const clean = { ...att, noteId: noteIdForAtt(att) };
delete clean._blob;
delete clean.blob;
return clean;
}
function attachFileToTask(taskSpec, att, storeOverride) {
const store = storeOverride || getStore();
if (!store || !taskSpec?.id || !att?.id) return null;
const col = taskSpec.kind === 'todo' ? 'todos' : 'homework';
const cur = store.get?.(col, taskSpec.id);
if (!cur || cur._del) return null;
const rawBlob = att._blob || att.blob || null;
const putPromise = rawBlob
? putAttachmentBlob(att.id, rawBlob, { name: att.name, mime: att.mime, size: att.size })
: null;
const list = Array.isArray(cur.attachments) ? cur.attachments.filter((x) => x && x.id !== att.id) : [];
const stamped = sanitizeAttRecord(att);
list.push(stamped);
store.patch(col, taskSpec.id, { attachments: list });
syncAttachmentNote({ id: taskSpec.id, kind: taskSpec.kind || 'homework', title: cur.title || taskSpec.title || '', subjectId: cur.subjectId ?? taskSpec.subjectId ?? '' }, stamped, store);
store.flush?.();
getSync()?.now?.();
const needUpload = (stamped.storage === 'idb' || (Number(stamped.size) || 0) > INLINE_ATTACHMENT_MAX_BYTES) && !stamped.remoteFileId;
if (putPromise) {
putPromise.then((ok) => {
if (!ok) {
const zh = isZh();
showToast(zh ? '本地附件存储写入失败（配额不足或 IndexedDB 异常）。' : 'Attachment Vault could not persist this file (storage quota or IndexedDB error).', 'warn');
}
if (needUpload) return uploadAttachmentBlobToRelay(taskSpec, stamped, store, rawBlob);
return null;
}).catch(() => {});
} else if (needUpload) {
uploadAttachmentBlobToRelay(taskSpec, stamped, store, rawBlob).catch(() => {});
}
return stamped;
}
function removeAttachmentFromTask(taskSpec, attId, storeOverride) {
const store = storeOverride || getStore();
if (!store || !taskSpec?.id || !attId) return false;
const col = taskSpec.kind === 'todo' ? 'todos' : 'homework';
const cur = store.get?.(col, taskSpec.id);
const existingAtt = cur?.attachments?.find?.((x) => x && x.id === attId);
if (cur && Array.isArray(cur.attachments)) {
store.patch(col, taskSpec.id, { attachments: cur.attachments.filter((x) => x && x.id !== attId) });
}
const nId = existingAtt?.noteId || `fn_att_${attId}`;
if (store.get?.('folio_note', nId)) store.remove('folio_note', nId);
deleteAttachmentBlob(attId).catch(() => {});
store.flush?.();
getSync()?.now?.();
return true;
}
function syncTaskAttachmentsMeta(taskSpec, prevAttachments, nextAttachments, storeOverride) {
const store = storeOverride || getStore();
if (!store) return;
const keepIds = new Set((nextAttachments || []).map((a) => a.id));
for (const prev of (prevAttachments || [])) {
if (prev?.id && !keepIds.has(prev.id)) {
const nId = prev.noteId || `fn_att_${prev.id}`;
if (store.get?.('folio_note', nId)) store.remove('folio_note', nId);
deleteAttachmentBlob(prev.id).catch(() => {});
}
}
const cleanNext = [];
for (const rawAtt of (nextAttachments || [])) {
const att = sanitizeAttRecord(rawAtt);
cleanNext.push(att);
syncAttachmentNote(taskSpec, att, store);
if ((att.storage === 'idb' || (Number(att.size) || 0) > INLINE_ATTACHMENT_MAX_BYTES) && !att.remoteFileId) {
uploadAttachmentBlobToRelay(taskSpec, att, store).catch(() => {});
}
}
if (taskSpec?.id) {
const col = taskSpec.kind === 'todo' ? 'todos' : 'homework';
const cur = store.get?.(col, taskSpec.id);
if (cur && !cur._del) store.patch(col, taskSpec.id, { attachments: cleanNext });
}
store.flush?.();
getSync()?.now?.();
}
async function migrateInlineAttachmentsToBlobStore(storeOverride, opts = {}) {
const store = storeOverride || getStore();
if (!store) return { migrated: 0, bytesFreed: 0 };
const maxInlineBytes = Number.isFinite(Number(opts?.maxInlineBytes)) ? Math.max(0, Number(opts.maxInlineBytes)) : INLINE_ATTACHMENT_MAX_BYTES;
let migrated = 0;
let bytesFreed = 0;
const synced = Boolean(getSync()?.state?.()?.code);
for (const col of ['homework', 'todos']) {
const kind = col === 'todos' ? 'todo' : 'homework';
for (const rec of (store.all?.(col) || [])) {
if (!rec || rec._del || !Array.isArray(rec.attachments) || !rec.attachments.length) continue;
let changed = false;
const nextAtts = [];
for (const att of rec.attachments) {
const sizeNum = Number(att?.size) || 0;
const overCap = Boolean(att?.id && att.dataUrl && (maxInlineBytes === 0 || sizeNum > maxInlineBytes || att.dataUrl.length > maxInlineBytes));
if (overCap) {
const blob = dataUrlToBlob(att.dataUrl, att.mime);
if (blob) {
const ok = await putAttachmentBlob(att.id, blob, { name: att.name, mime: att.mime, size: sizeNum || blob.size });
if (ok) {
bytesFreed += att.dataUrl.length;
const stripped = { ...att, storage: 'idb', dataUrl: '', size: sizeNum || blob.size };
nextAtts.push(stripped);
syncAttachmentNote({ id: rec.id, kind, title: rec.title || '', subjectId: rec.subjectId || '' }, stripped, store);
if (synced && !stripped.remoteFileId) uploadAttachmentBlobToRelay({ id: rec.id, kind }, stripped, store, blob).catch(() => {});
changed = true;
migrated++;
continue;
}
}
}
nextAtts.push(att);
}
if (changed) store.patch(col, rec.id, { attachments: nextAtts });
}
}
for (const n of (store.all?.('folio_note') || [])) {
if (!n || n._del || !n.attachment?.id || !n.attachment.dataUrl) continue;
const att = n.attachment;
const sizeNum = Number(att.size) || 0;
if (att.taskId) {
const ownerCol = att.taskKind === 'todo' ? 'todos' : 'homework';
const owner = store.get?.(ownerCol, att.taskId);
const ownerAtt = owner && !owner._del && Array.isArray(owner.attachments) ? owner.attachments.find((x) => x && x.id === att.id) : null;
const hasOwnerData = Boolean(ownerAtt?.dataUrl) || await hasAttachmentBlob(att.id);
if (!hasOwnerData) {
const blob = dataUrlToBlob(att.dataUrl, att.mime);
if (blob) await putAttachmentBlob(att.id, blob, { name: att.name, mime: att.mime, size: sizeNum || blob.size });
}
bytesFreed += att.dataUrl.length;
store.put('folio_note', {
...n,
attachment: { ...att, storage: ownerAtt?.storage || att.storage || 'idb', dataUrl: '' },
updated: Date.now()
});
migrated++;
continue;
}
if (maxInlineBytes === 0 || sizeNum > maxInlineBytes || att.dataUrl.length > maxInlineBytes) {
if (!(await hasAttachmentBlob(att.id))) {
const blob = dataUrlToBlob(att.dataUrl, att.mime);
if (blob) await putAttachmentBlob(att.id, blob, { name: att.name, mime: att.mime, size: sizeNum || blob.size });
}
bytesFreed += att.dataUrl.length;
store.put('folio_note', {
...n,
attachment: { ...att, storage: 'idb', dataUrl: '' },
updated: Date.now()
});
migrated++;
}
}
if (migrated > 0) store.flush?.();
return { migrated, bytesFreed };
}
function getAllBurdenAttachments(storeOverride, subjectFilterId = '') {
const store = storeOverride || getStore();
if (!store) return [];
const cleanFilter = String(subjectFilterId || '').replace(/^ps_/, '');
const out = [];
const seenIds = new Set();
for (const col of ['homework', 'todos']) {
const kind = col === 'todos' ? 'todo' : 'homework';
for (const rec of (store.all?.(col) || [])) {
if (!rec || rec._del || !Array.isArray(rec.attachments)) continue;
const subId = String(rec.subjectId || '').replace(/^ps_/, '');
if (cleanFilter && subId !== cleanFilter) continue;
for (const att of rec.attachments) {
if (!att?.id || seenIds.has(att.id)) continue;
seenIds.add(att.id);
out.push({
att,
taskId: rec.id,
taskKind: kind,
taskTitle: rec.title || '',
subjectId: subId
});
}
}
}
for (const n of (store.all?.('folio_note') || [])) {
if (!n || n._del || !n.attachment?.id || seenIds.has(n.attachment.id)) continue;
const ownerId = n.attachment.taskId;
if (ownerId) {
const ownerCol = n.attachment.taskKind === 'todo' ? 'todos' : 'homework';
const owner = store.get?.(ownerCol, ownerId);
if (!owner || owner._del) continue;
}
const subId = String(n.attachment.subjectId || n.subjectId || '').replace(/^ps_/, '');
if (cleanFilter && subId !== cleanFilter) continue;
seenIds.add(n.attachment.id);
out.push({
att: { ...n.attachment, noteId: n.id },
taskId: n.attachment.taskId || '',
taskKind: n.attachment.taskKind || 'homework',
taskTitle: n.attachment.taskTitle || n.title || '',
subjectId: subId
});
}
out.sort((a, b) => (Number(b.att?.addedAt) || 0) - (Number(a.att?.addedAt) || 0));
return out;
}
function resolveAttachmentDataUrl(att, storeOverride) {
if (att?.dataUrl) return String(att.dataUrl);
const store = storeOverride || getStore();
if (!store || !att?.id) return '';
if (att.taskId) {
const col = att.taskKind === 'todo' ? 'todos' : 'homework';
const rec = store.get?.(col, att.taskId);
const hit = rec && !rec._del && Array.isArray(rec.attachments)
? rec.attachments.find((x) => x && x.id === att.id && x.dataUrl)
: null;
if (hit?.dataUrl) return String(hit.dataUrl);
}
for (const col of ['homework', 'todos']) {
for (const rec of (store.all?.(col) || [])) {
if (!rec || rec._del || !Array.isArray(rec.attachments)) continue;
const hit = rec.attachments.find((x) => x && x.id === att.id && x.dataUrl);
if (hit?.dataUrl) return String(hit.dataUrl);
}
}
return '';
}
function resolveAttachmentMetaRecord(att, storeOverride) {
const store = storeOverride || getStore();
if (!store || !att?.id) return att;
if (att.taskId) {
const col = att.taskKind === 'todo' ? 'todos' : 'homework';
const rec = store.get?.(col, att.taskId);
const hit = rec && !rec._del && Array.isArray(rec.attachments)
? rec.attachments.find((x) => x && x.id === att.id)
: null;
if (hit) return { ...att, ...hit };
}
return att;
}
async function resolveAttachmentBlob(att, storeOverride) {
if (!att) return null;
const fullAtt = resolveAttachmentMetaRecord(att, storeOverride);
const dataUrl = resolveAttachmentDataUrl(fullAtt, storeOverride);
if (dataUrl) {
const mime = inferAttachmentMime(fullAtt, dataUrl);
return { blob: dataUrlToBlob(dataUrl, mime), mime, dataUrl };
}
if (fullAtt?.id) {
const stored = await getAttachmentBlob(fullAtt.id);
if (stored?.blob) {
const mime = inferAttachmentMime({ ...fullAtt, mime: stored.mime || fullAtt.mime }, '');
return { blob: stored.blob, mime, dataUrl: '' };
}
}
if (fullAtt?.remoteFileId) {
const remote = await downloadRemoteAttachmentBlob(fullAtt);
if (remote?.blob) return { blob: remote.blob, mime: remote.mime, dataUrl: '' };
}
return null;
}
function inferAttachmentMime(att, dataUrl) {
const m = String(att?.mime || '').trim().toLowerCase();
if (m && m !== 'application/octet-stream') return m;
const hdr = String(dataUrl || '').match(/^data:([^;,]+)/i);
if (hdr?.[1] && hdr[1].toLowerCase() !== 'application/octet-stream') return hdr[1].toLowerCase();
const ext = String(att?.name || '').toLowerCase().match(/\.([a-z0-9]+)$/)?.[1] || '';
const map = {
png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif',
webp: 'image/webp', svg: 'image/svg+xml', bmp: 'image/bmp', pdf: 'application/pdf',
txt: 'text/plain', md: 'text/markdown', csv: 'text/csv', json: 'application/json',
js: 'text/javascript', ts: 'text/typescript', py: 'text/x-python',
html: 'text/html', css: 'text/css', tex: 'text/plain', xml: 'application/xml', log: 'text/plain',
mp3: 'audio/mpeg', wav: 'audio/wav', m4a: 'audio/mp4', ogg: 'audio/ogg',
mp4: 'video/mp4', webm: 'video/webm', mov: 'video/quicktime'
};
return map[ext] || m || 'application/octet-stream';
}
function decodeBase64Bytes(b64) {
if (typeof globalThis.atob !== 'function') return null;
const bin = globalThis.atob(b64);
const bytes = new Uint8Array(bin.length);
for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
return bytes;
}
function dataUrlToBlob(dataUrl, fallbackMime) {
try {
const comma = dataUrl.indexOf(',');
if (comma < 0) return null;
const meta = dataUrl.slice(5, comma);
const payload = dataUrl.slice(comma + 1);
const mime = (meta.split(';')[0] || fallbackMime || 'application/octet-stream').trim();
if (/;base64$/i.test(meta)) {
const bytes = decodeBase64Bytes(payload);
return bytes && typeof Blob === 'function' ? new Blob([bytes], { type: mime }) : null;
}
return typeof Blob === 'function' ? new Blob([decodeURIComponent(payload)], { type: mime }) : null;
} catch (_) {
return null;
}
}
function dataUrlToBlobUrl(dataUrl, fallbackMime) {
try {
if (typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') return '';
const blob = dataUrlToBlob(dataUrl, fallbackMime);
return blob ? URL.createObjectURL(blob) : '';
} catch (_) {
return '';
}
}
function blobToObjectUrl(blob) {
try {
if (typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function' || !blob) return '';
return URL.createObjectURL(blob);
} catch (_) {
return '';
}
}
function decodeTextPreview(dataUrl) {
try {
const comma = dataUrl.indexOf(',');
if (comma < 0) return '';
const meta = dataUrl.slice(5, comma);
const payload = dataUrl.slice(comma + 1);
let txt = '';
if (/;base64$/i.test(meta)) {
const bytes = decodeBase64Bytes(payload);
if (bytes) {
const cap = Math.min(bytes.length, 262144);
txt = typeof TextDecoder === 'function'
? new TextDecoder('utf-8', { fatal: false }).decode(bytes.subarray(0, cap))
: Array.from(bytes.subarray(0, cap), (b) => String.fromCharCode(b)).join('');
if (bytes.length > cap) txt += '\n\n… (preview truncated at 256 KB)';
}
} else {
txt = decodeURIComponent(payload).slice(0, 262144);
}
return txt;
} catch (_) {
return '';
}
}
async function decodeBlobTextPreview(blob) {
if (!blob) return '';
try {
const cap = 262144;
const chunk = typeof blob.slice === 'function' ? blob.slice(0, cap) : blob;
let txt = '';
if (typeof chunk.text === 'function') {
txt = await chunk.text();
} else if (typeof chunk.arrayBuffer === 'function') {
const bytes = new Uint8Array(await chunk.arrayBuffer());
txt = typeof TextDecoder === 'function'
? new TextDecoder('utf-8', { fatal: false }).decode(bytes)
: Array.from(bytes, (b) => String.fromCharCode(b)).join('');
}
if ((Number(blob.size) || 0) > cap) txt += '\n\n… (preview truncated at 256 KB)';
return txt;
} catch (_) {
return '';
}
}
function revokeViewerBlob() {
if (!activeViewerBlobUrl) return;
try { URL.revokeObjectURL?.(activeViewerBlobUrl); } catch (_) {}
activeViewerBlobUrl = '';
}
function triggerHrefDownload(att, href, revokeOnDone) {
const doc = globalThis.document;
if (!doc || !href) return false;
try {
const a = doc.createElement('a');
a.href = href;
a.download = att?.name || 'attachment';
doc.body?.appendChild?.(a);
a.click();
a.remove?.();
if (revokeOnDone) setTimeout(() => { try { URL.revokeObjectURL?.(href); } catch (_) {} }, 15000);
return true;
} catch (_) {
if (revokeOnDone) { try { URL.revokeObjectURL?.(href); } catch (_2) {} }
return false;
}
}
function downloadAttachment(att, storeOverride) {
const dataUrl = resolveAttachmentDataUrl(att, storeOverride);
if (dataUrl) {
const blobUrl = dataUrlToBlobUrl(dataUrl, inferAttachmentMime(att, dataUrl));
return triggerHrefDownload(att, blobUrl || dataUrl, Boolean(blobUrl));
}
return resolveAttachmentBlob(att, storeOverride).then((resolved) => {
if (!resolved?.blob) return false;
const blobUrl = blobToObjectUrl(resolved.blob);
return triggerHrefDownload(att, blobUrl || 'about:blank', Boolean(blobUrl));
});
}
function renderViewerDialog(att, storeOverride, mime, openHref, textPreview) {
const zh = isZh();
const isTextExt = /\.(txt|md|csv|json|js|ts|py|html|css|tex|xml|log)$/i.test(String(att?.name || ''));
let previewEl;
if (mime.startsWith('image/')) {
previewEl = el('img', {
src: openHref,
alt: att?.name || 'Image',
'data-testid': 'att-preview-img',
style: { maxWidth: '100%', maxHeight: '62vh', objectFit: 'contain', display: 'block', margin: '0 auto', border: '1px solid var(--px-edge)' }
});
} else if (mime.startsWith('text/') || mime === 'application/json' || mime === 'application/xml' || isTextExt) {
previewEl = el('pre', {
className: 'mono',
'data-testid': 'att-preview-text',
text: textPreview,
style: {
maxHeight: '60vh', overflow: 'auto', whiteSpace: 'pre-wrap', wordBreak: 'break-word',
padding: '10px', margin: 0, border: '1px solid var(--px-edge)', background: 'var(--px-panel-2)', fontSize: '12px'
}
});
} else if (mime === 'application/pdf') {
previewEl = el('iframe', {
src: openHref,
title: att?.name || 'PDF',
'data-testid': 'att-preview-pdf',
style: { width: '100%', height: '62vh', border: '1px solid var(--px-edge)', background: '#fff' }
});
} else if (mime.startsWith('audio/')) {
previewEl = el('audio', { controls: true, src: openHref, 'data-testid': 'att-preview-audio', style: { width: '100%' } });
} else if (mime.startsWith('video/')) {
previewEl = el('video', { controls: true, src: openHref, 'data-testid': 'att-preview-video', style: { width: '100%', maxHeight: '62vh' } });
} else {
previewEl = el('div', { className: 'card card--quiet card--pad stack', 'data-testid': 'att-preview-fallback' },
el('strong', { text: att?.name || (zh ? '文件附件' : 'Attached File') }),
el('span', {
className: 'cmdk__meta',
text: zh ? '此文件类型暂不支持内嵌预览，可点击下方在新标签页打开或下载查看。' : 'Inline preview is unavailable for this format. Use Open in New Tab or Download below.'
})
);
}
const body = el('div', { className: 'stack', 'data-testid': 'attachment-viewer-modal' },
el('div', { className: 'row row--between row--wrap', style: { gap: '6px' } },
el('div', 'row row--wrap',
el('span', { className: 'chip mono', text: formatFileSize(att?.size || 0) }),
el('span', { className: 'chip', text: mime }),
att?.taskTitle ? el('span', { className: 'cmdk__meta', text: att.taskTitle }) : null
)
),
previewEl
);
openDialog({
title: att?.name || (zh ? '查看文件' : 'Show File'),
body,
size: 'lg',
onClose: () => revokeViewerBlob(),
actions: [
{
label: zh ? '新标签页打开' : 'Open in New Tab',
onClick: () => {
globalThis.open?.(openHref, '_blank', 'noopener,noreferrer');
return false;
}
},
{
label: zh ? '下载' : 'Download',
onClick: () => {
downloadAttachment(att, storeOverride);
return false;
}
},
{
label: t('close'),
kind: 'primary',
onClick: () => { revokeViewerBlob(); }
}
]
});
return true;
}
function openAttachment(att, storeOverride) {
const zh = isZh();
const dataUrl = resolveAttachmentDataUrl(att, storeOverride);
if (dataUrl) {
const mime = inferAttachmentMime(att, dataUrl);
revokeViewerBlob();
const blobUrl = dataUrlToBlobUrl(dataUrl, mime);
if (blobUrl) activeViewerBlobUrl = blobUrl;
const isText = mime.startsWith('text/') || mime === 'application/json' || mime === 'application/xml' || /\.(txt|md|csv|json|js|ts|py|html|css|tex|xml|log)$/i.test(String(att?.name || ''));
return renderViewerDialog(att, storeOverride, mime, blobUrl || dataUrl, isText ? decodeTextPreview(dataUrl) : '');
}
return resolveAttachmentBlob(att, storeOverride).then(async (resolved) => {
if (!resolved?.blob) {
showToast(zh ? '找不到该文件内容。' : 'Attachment data is unavailable.', 'warn');
return false;
}
const mime = resolved.mime || inferAttachmentMime(att, '');
revokeViewerBlob();
const blobUrl = blobToObjectUrl(resolved.blob);
if (blobUrl) activeViewerBlobUrl = blobUrl;
const isText = mime.startsWith('text/') || mime === 'application/json' || mime === 'application/xml' || /\.(txt|md|csv|json|js|ts|py|html|css|tex|xml|log)$/i.test(String(att?.name || ''));
const txt = isText ? await decodeBlobTextPreview(resolved.blob) : '';
return renderViewerDialog(att, storeOverride, mime, blobUrl || '', txt);
});
}
function encodeBytesChunksToParts(bytes, parts) {
const CHUNK = 49152;
for (let off = 0; off < bytes.length; off += CHUNK) {
const slice = bytes.subarray(off, Math.min(bytes.length, off + CHUNK));
if (typeof globalThis.btoa === 'function') {
let bin = '';
for (let i = 0; i < slice.length; i++) bin += String.fromCharCode(slice[i]);
parts.push(globalThis.btoa(bin));
} else if (typeof Buffer === 'function') {
parts.push(Buffer.from(slice).toString('base64'));
}
}
}
function strictDecodeBase64(b64) {
if (typeof b64 !== 'string') return null;
const clean = b64.replace(/\s+/g, '');
if (clean.length % 4 !== 0 || !/^[A-Za-z0-9+/]*={0,2}$/.test(clean)) return null;
try {
if (typeof globalThis.atob === 'function') {
const bin = globalThis.atob(clean);
const out = new Uint8Array(bin.length);
for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
return out;
}
if (typeof Buffer === 'function') {
return new Uint8Array(Buffer.from(clean, 'base64'));
}
} catch (_) {}
return null;
}
async function buildVaultBackupBlob(storeOverride) {
const store = storeOverride || getStore();
if (!store) throw new Error('missing_store');
const rawEnv = store.exportEnvelope?.() || {};
const env = {
...rawEnv,
app: 'landscape',
kind: 'landscape-backup',
schema: 1,
exportedAt: rawEnv.exportedAt || new Date().toISOString(),
build: String(globalThis.APP_BUILD || '')
};
const baseJson = JSON.stringify(env);
const parts = [baseJson.slice(0, -1), ',"_attachmentVault":{"version":1,"entries":{'];
const refs = getAllBurdenAttachments(store);
const seen = new Set();
let attachmentCount = 0;
let vaultBytes = 0;
let wroteEntry = false;
for (const ref of refs) {
const id = ref?.att?.id;
if (!id || seen.has(id)) continue;
seen.add(id);
const rec = await getAttachmentBlob(id);
if (!rec?.blob) continue;
const buf = await rec.blob.arrayBuffer();
const bytes = new Uint8Array(buf);
if (wroteEntry) parts.push(',');
wroteEntry = true;
const metaHead = `${JSON.stringify(String(id))}:{"name":${JSON.stringify(String(rec.name || ref.att.name || 'attachment'))},"mime":${JSON.stringify(String(rec.mime || ref.att.mime || 'application/octet-stream'))},"size":${Number(bytes.byteLength) || 0},"base64":"`;
parts.push(metaHead);
encodeBytesChunksToParts(bytes, parts);
parts.push('"}');
attachmentCount += 1;
vaultBytes += bytes.byteLength;
if (bytes.byteLength > 1024 * 1024) {
await new Promise((r) => setTimeout(r, 0));
}
}
parts.push('}}}');
const blob = new Blob(parts, { type: 'application/json' });
return { blob, attachmentCount, vaultBytes };
}
async function importVaultBackupJson(rawText, mode = 'replace', storeOverride) {
const store = storeOverride || getStore();
if (!store || typeof rawText !== 'string') return { ok: false, error: 'invalid', restoredBlobs: 0 };
let parsed = null;
try {
parsed = JSON.parse(rawText);
} catch (_) {
return { ok: false, error: 'invalid', restoredBlobs: 0 };
}
if (!store.validate?.(parsed)) {
return { ok: false, error: 'invalid', restoredBlobs: 0 };
}
const decoded = [];
if (parsed._attachmentVault !== undefined) {
const vault = parsed._attachmentVault;
if (!vault || typeof vault !== 'object' || vault.version !== 1 || !vault.entries || typeof vault.entries !== 'object' || Array.isArray(vault.entries)) {
return { ok: false, error: 'invalid_vault', restoredBlobs: 0 };
}
for (const [id, ent] of Object.entries(vault.entries)) {
if (!id || !ent || typeof ent !== 'object' || typeof ent.base64 !== 'string') {
return { ok: false, error: 'invalid_vault', restoredBlobs: 0 };
}
const bytes = strictDecodeBase64(ent.base64);
if (!bytes) {
return { ok: false, error: 'invalid_vault', restoredBlobs: 0 };
}
const mime = String(ent.mime || 'application/octet-stream');
const blob = typeof Blob === 'function' ? new Blob([bytes], { type: mime }) : null;
if (!blob) return { ok: false, error: 'blob_unsupported', restoredBlobs: 0 };
decoded.push({
id: String(id),
blob,
name: String(ent.name || 'attachment'),
mime,
size: Number(bytes.byteLength) || 0
});
}
}
const normalizedMode = mode === 'merge' ? 'merge' : 'replace';
const prevBlobsHadToWait = normalizedMode === 'replace' ? clearAllAttachmentBlobs() : Promise.resolve(true);
await prevBlobsHadToWait;
if (decoded.length) {
await Promise.all(decoded.map((d) => putAttachmentBlob(d.id, d.blob, { name: d.name, mime: d.mime, size: d.size })));
}
const res = store.importEnvelope?.(parsed, normalizedMode);
if (res && res.ok === false) {
return { ok: false, error: res.error || 'invalid', restoredBlobs: 0 };
}
return { ok: true, restoredBlobs: decoded.length };
}
Object.defineProperty(__exp, "readFileAsAttachment", { enumerable: true, get: () => readFileAsAttachment });
Object.defineProperty(__exp, "migrateInlineAttachmentsToBlobStore", { enumerable: true, get: () => migrateInlineAttachmentsToBlobStore });
Object.defineProperty(__exp, "resolveAttachmentBlob", { enumerable: true, get: () => resolveAttachmentBlob });
Object.defineProperty(__exp, "buildVaultBackupBlob", { enumerable: true, get: () => buildVaultBackupBlob });
Object.defineProperty(__exp, "importVaultBackupJson", { enumerable: true, get: () => importVaultBackupJson });
Object.defineProperty(__exp, "formatFileSize", { enumerable: true, get: () => formatFileSize });
Object.defineProperty(__exp, "resolveRelayFileUrl", { enumerable: true, get: () => resolveRelayFileUrl });
Object.defineProperty(__exp, "syncAttachmentNote", { enumerable: true, get: () => syncAttachmentNote });
Object.defineProperty(__exp, "attachFileToTask", { enumerable: true, get: () => attachFileToTask });
Object.defineProperty(__exp, "removeAttachmentFromTask", { enumerable: true, get: () => removeAttachmentFromTask });
Object.defineProperty(__exp, "syncTaskAttachmentsMeta", { enumerable: true, get: () => syncTaskAttachmentsMeta });
Object.defineProperty(__exp, "getAllBurdenAttachments", { enumerable: true, get: () => getAllBurdenAttachments });
Object.defineProperty(__exp, "resolveAttachmentDataUrl", { enumerable: true, get: () => resolveAttachmentDataUrl });
Object.defineProperty(__exp, "downloadAttachment", { enumerable: true, get: () => downloadAttachment });
Object.defineProperty(__exp, "openAttachment", { enumerable: true, get: () => openAttachment });
Object.defineProperty(__exp, "MAX_ATTACHMENT_BYTES", { enumerable: true, get: () => MAX_ATTACHMENT_BYTES });
Object.defineProperty(__exp, "INLINE_ATTACHMENT_MAX_BYTES", { enumerable: true, get: () => INLINE_ATTACHMENT_MAX_BYTES });
Object.defineProperty(__exp, "clearAllAttachmentBlobs", { enumerable: true, get: () => clearAllAttachmentBlobs });
Object.defineProperty(__exp, "getAttachmentStorageQuota", { enumerable: true, get: () => getAttachmentStorageQuota });
Object.defineProperty(__exp, "hasAttachmentBlob", { enumerable: true, get: () => hasAttachmentBlob });
Object.defineProperty(__exp, "listAttachmentBlobMeta", { enumerable: true, get: () => listAttachmentBlobMeta });
Object.defineProperty(__exp, "requestPersistentAttachmentQuota", { enumerable: true, get: () => requestPersistentAttachmentQuota });
});
__def("ui/card-shade.js", function(__req, __exp) {
const { el } = __req("ui/dom.js");
const PFX = 'ls.sh.';
const mem = {};
function resetCardShades() {
for (const k of Object.keys(mem)) delete mem[k];
try {
const ss = globalThis.sessionStorage;
if (ss) Object.keys(ss).forEach((k) => { if (k.startsWith(PFX)) ss.removeItem(k); });
} catch (_) {}
}
function createCardShadeControl(cardKey, cardEl, bodyEl, zh = false) {
const k = String(cardKey || '');
let sh = Boolean(mem[k]);
try { sh = (globalThis.sessionStorage?.getItem?.(PFX + k) ?? (sh ? '1' : '0')) === '1'; } catch (_) {}
const btn = el('button', {
type: 'button',
className: 'mac-winbox',
'data-testid': 'card-shade-btn',
title: zh ? '卷起 / 展开' : 'WindowShade',
onClick: () => {
sh = !sh;
if (k) { mem[k] = sh; try { globalThis.sessionStorage?.setItem?.(PFX + k, sh ? '1' : '0'); } catch (_) {} }
if (bodyEl) bodyEl.hidden = sh;
btn.setAttribute('aria-pressed', String(sh));
btn.textContent = sh ? '▭' : '⊟';
}
});
if (bodyEl) bodyEl.hidden = sh;
btn.setAttribute('aria-pressed', String(sh));
btn.textContent = sh ? '▭' : '⊟';
return btn;
}
Object.defineProperty(__exp, "resetCardShades", { enumerable: true, get: () => resetCardShades });
Object.defineProperty(__exp, "createCardShadeControl", { enumerable: true, get: () => createCardShadeControl });
});
__def("features/tasks/task-workflow.js", function(__req, __exp) {
const { getStore } = __req("core/env.js");
const { invalidateAdaptivePlans } = __req("core/tasks.js");
function getTaskWorkflowStatus(task) {
const raw = task?.raw || task || {};
if (task?.done || raw.done === true || raw.status === 'done') return 'done';
if (raw.status === 'correction') return 'correction';
if (raw.status === 'in_progress' || Boolean(raw.inProgress)) return 'in_progress';
if (raw.category === 'correction' && !raw.status) return 'correction';
return 'todo';
}
function syncCorrectionToMistakeLog(task, store = getStore()) {
if (!task || !store?.all) return null;
const raw = task.raw || task;
const cat = String(task.category || raw.category || '').toLowerCase();
const st = String(task.status || raw.status || '').toLowerCase();
const tags = Array.isArray(task.tags || raw.tags) ? (task.tags || raw.tags) : [];
const isCorr = st === 'correction' || cat === 'correction' || tags.some((tg) => String(tg).toLowerCase() === 'correction');
if (!isCorr) return null;
const taskId = String(task.id || '');
if (!taskId) return null;
const existing = (store.all('mistakes') || []).find((m) => m && !m._del && m.sourceTaskId === taskId);
const topic = String(task.title || raw.title || 'Correction').trim();
const subjectId = String(task.subjectId || raw.subjectId || '');
if (existing) {
if (existing.topic !== topic || existing.subjectId !== subjectId) {
store.patch('mistakes', existing.id, { topic, subjectId });
}
return existing;
}
return store.add('mistakes', {
sourceTaskId: taskId,
topic,
subjectId,
fix: String(task.desc || raw.desc || '').trim(),
reviewed: false,
createdAt: new Date().toISOString()
});
}
function setTaskWorkflowStatus(task, nextStatus, deps = {}) {
const store = deps.store || getStore();
if (!store || !task) return () => {};
const valid = ['todo', 'in_progress', 'correction', 'done'].includes(nextStatus) ? nextStatus : 'todo';
const isTodo = task.kind === 'todo' || task.collection === 'todos';
const col = isTodo ? 'todos' : 'homework';
const live = store.get?.(col, task.id) || task.raw || {};
const prevPatch = isTodo
? { done: Boolean(live.done), status: live.status || 'todo', inProgress: Boolean(live.inProgress), completedAt: live.completedAt || '' }
: { status: live.status || 'todo', inProgress: Boolean(live.inProgress), completedAt: live.completedAt || '' };
const isDone = valid === 'done';
const isInProg = valid === 'in_progress';
const patch = isTodo
? { done: isDone, status: valid, inProgress: isInProg, completedAt: isDone ? new Date().toISOString() : '' }
: { status: valid, inProgress: isInProg, completedAt: isDone ? new Date().toISOString() : '' };
store.patch(col, task.id, patch);
if (valid === 'correction' || (isDone && (live.status === 'correction' || live.category === 'correction'))) {
syncCorrectionToMistakeLog({ ...live, id: task.id, status: valid === 'correction' ? 'correction' : live.status }, store);
}
invalidateAdaptivePlans(store);
return () => {
store.patch(col, task.id, prevPatch);
invalidateAdaptivePlans(store);
};
}
Object.defineProperty(__exp, "getTaskWorkflowStatus", { enumerable: true, get: () => getTaskWorkflowStatus });
Object.defineProperty(__exp, "syncCorrectionToMistakeLog", { enumerable: true, get: () => syncCorrectionToMistakeLog });
Object.defineProperty(__exp, "setTaskWorkflowStatus", { enumerable: true, get: () => setTaskWorkflowStatus });
});
__def("features/tasks/task-ui.js", function(__req, __exp) {
const { clear, el } = __req("ui/dom.js");
const { icon } = __req("ui/icons.js");
const { isZh, t } = __req("core/i18n.js");
const { st } = __req("features/study/study-i18n.js");
const { getStore, getU } = __req("core/env.js");
const { getChunk } = __req("core/chunks.js");
const { ensureStudyLoaded } = __req("core/loader.js");
const { catLabel, parseQuickLine } = __req("core/parser.js");
const { adjustTaskEstimate, createTaskFromParsed, deferTask, setTaskDone } = __req("core/tasks.js");
const { getTaskWorkflowStatus, setTaskWorkflowStatus } = __req("features/tasks/task-workflow.js");
const { showToast } = __req("ui/toast.js");
const { startFocusTask } = __req("ui/focus-dock.js");
const { createPixelIcon } = __req("ui/pixel-icons.js");
const { bindPreviewDragToList, mountModularTagShelf } = __req("ui/tag-drag.js");
const { playSuccessChime, playUiTick } = __req("core/audio.js");
const { openAttachment } = __req("core/attachments.js");
const LS_QUICKCAP_LEARNED = 'sp.v10.quickcap_learned';
function priLabel(p) {
return t(`pri_${p}`) || p;
}
function renderQuickCapture(opts = {}) {
const store = getStore();
const u = getU();
const zh = isZh();
let kind = opts.defaultKind === 'todo' ? 'todo' : 'homework';
const inp = el('input', {
type: 'text',
className: 'input',
placeholder: t('quick_ph'),
'aria-label': t('quick_ph'),
enterkeyhint: 'done'
});
const badgesEl = el('div', { className: 'quickcap__badges quickcap__live', 'data-testid': 'quickcap-live-preview' });
badgesEl.style.display = 'none';
const hwBtn = el('button', {
type: 'button',
role: 'tab',
'aria-selected': String(kind === 'homework'),
className: 'seg__btn is-active',
text: t('quick_hw'),
onClick: () => {
kind = 'homework';
hwBtn.classList.add('is-active');
tdBtn.classList.remove('is-active');
hwBtn.setAttribute('aria-selected', 'true');
tdBtn.setAttribute('aria-selected', 'false');
}
});
const tdBtn = el('button', {
type: 'button',
role: 'tab',
'aria-selected': String(kind === 'todo'),
className: 'seg__btn',
text: t('quick_todo'),
onClick: () => {
kind = 'todo';
tdBtn.classList.add('is-active');
hwBtn.classList.remove('is-active');
tdBtn.setAttribute('aria-selected', 'true');
hwBtn.setAttribute('aria-selected', 'false');
}
});
if (kind === 'todo') {
hwBtn.classList.remove('is-active');
tdBtn.classList.add('is-active');
}
let tagShelf = null;
const updatePreview = () => {
clear(badgesEl);
const val = inp.value;
tagShelf?.syncActive(val);
if (!val.trim()) {
badgesEl.style.display = 'none';
return;
}
const parsed = parseQuickLine(val, { store, u, zh });
badgesEl.style.display = 'flex';
badgesEl.appendChild(el('span', {
className: 'quickcap__saving',
text: zh ? `-> 将保存：“${parsed.title}”` : `-> Saving: "${parsed.title}"`
}));
for (const b of parsed.badges) {
const cls = b.kind === 'priority' && b.value === 'high' ? 'chip chip--danger' : 'chip';
badgesEl.appendChild(el('span', { className: cls, text: b.label }));
}
};
tagShelf = mountModularTagShelf({ store, zh, input: inp, onChange: updatePreview, testId: 'quickcap-tokens' });
const tokensEl = tagShelf.el;
let loginCount = 0;
let learned = false;
try {
loginCount = Number(localStorage.getItem('landscape.login_count.v1') || '0') || 0;
learned = localStorage.getItem(LS_QUICKCAP_LEARNED) === '1';
} catch (_) {}
let showFormula = loginCount <= 1 && !learned;
const sampleText = zh ? '物理 练习卷3 明天 40分钟 !! #考试' : 'Phy Worksheet 3 tmw 40m !! #exam';
const formulaCard = el('div', { className: 'quickcap__formula', 'data-testid': 'quickcap-formula' },
el('div', 'quickcap__eq',
el('span', { className: 'chip', text: zh ? '物理 (科目)' : 'Phy (Subject)' }),
el('span', { className: 'quickcap__plus', text: '+' }),
el('span', { className: 'chip', text: zh ? '练习卷3 (标题)' : 'Worksheet 3 (Title)' }),
el('span', { className: 'quickcap__plus', text: '+' }),
el('span', { className: 'chip', text: zh ? '明天 (截止)' : 'tmw (Due)' }),
el('span', { className: 'quickcap__plus', text: '+' }),
el('span', { className: 'chip', text: zh ? '40分钟 (预算)' : '40m (Budget)' }),
el('span', { className: 'quickcap__plus', text: '+' }),
el('span', { className: 'chip', text: zh ? '!! (紧急)' : '!! (Urgent)' }),
el('span', { className: 'quickcap__plus', text: '+' }),
el('span', { className: 'chip', text: zh ? '#考试 (类型)' : '#exam (Tag)' })
),
el('button', {
type: 'button',
className: 'btn btn--xs btn--soft quickcap__try',
'data-testid': 'quickcap-try-example',
onClick: () => {
inp.value = sampleText;
inp.focus();
updatePreview();
}
}, createPixelIcon('bolt', 10), el('span', { text: st('qc_try_example') }))
);
formulaCard.hidden = !showFormula;
const guideLabel = el('span', { text: showFormula ? st('qc_hide_hint') : st('qc_show_hint') });
const guideToggleBtn = el('button', {
type: 'button',
className: `btn btn--xs btn--ghost quickcap__guide-btn${showFormula ? ' is-active' : ''}`,
'data-testid': 'quickcap-guide-toggle',
'aria-expanded': String(showFormula),
onClick: () => {
showFormula = !showFormula;
formulaCard.hidden = !showFormula;
guideToggleBtn.classList.toggle('is-active', showFormula);
guideToggleBtn.setAttribute('aria-expanded', String(showFormula));
guideLabel.textContent = showFormula ? st('qc_hide_hint') : st('qc_show_hint');
playUiTick();
}
}, createPixelIcon('sparkle', 10), guideLabel);
const submit = (overrideRect) => {
const raw = inp.value.trim();
if (!raw) {
showToast(t('task_title_req'), 'warn');
inp.focus();
return;
}
const parsed = parseQuickLine(raw, { store, u, zh });
const srcRect = overrideRect || inp.getBoundingClientRect?.() || null;
const summary = parsed.badges.length
? `${parsed.title} · ${parsed.badges.map((b) => b.label).join(' · ')}`
: parsed.title;
const added = createTaskFromParsed(parsed, kind, {}, { store, u });
if (added) {
try { localStorage.setItem(LS_QUICKCAP_LEARNED, '1'); } catch (_) {}
inp.value = '';
updatePreview();
playUiTick();
showToast(`${t('toast_saved')}: ${added.title}`, 'ok');
opts.onCreated?.(added, { taskKey: `${kind}:${added.id}`, srcRect, summary });
}
};
bindPreviewDragToList(badgesEl, {
getSummary: () => inp.value.trim(),
getDropZone: opts.getDropZone || (() => document.querySelector('[data-testid="tasks-list-slot"], [data-testid="today-top-card"]')),
onCommit: (meta) => submit(meta?.srcRect)
});
inp.addEventListener('input', updatePreview);
inp.addEventListener('keydown', (e) => {
if (e.key === 'Enter' && !e.isComposing) {
e.preventDefault();
submit();
}
});
const addBtn = el('button', {
type: 'button',
className: 'btn btn--primary btn--sm',
onClick: () => submit()
}, icon('plus', 16), el('span', { text: t('add') }));
const row = el('div', 'quickcap__row', inp, addBtn);
const top = el('div', 'row row--between row--wrap',
el('div', { className: 'seg', role: 'tablist' }, hwBtn, tdBtn),
el('div', 'row',
guideToggleBtn,
el('button', {
type: 'button',
className: 'btn btn--xs btn--ghost',
text: `+ ${t('task_new')}`,
onClick: () => openTaskEditor(null, opts.onCreated)
})
)
);
return el('div', 'card card--pad quickcap', top, formulaCard, row, tokensEl, badgesEl);
}
function createTaskTimeAddControls(task, onMutate) {
const store = getStore();
const zh = isZh();
const applyDelta = (deltaMins) => {
const res = adjustTaskEstimate(task, deltaMins, { store });
if (!res) return;
playUiTick();
onMutate?.();
getChunk('core')?.refresh?.();
showToast(zh ? `+${deltaMins}分钟 · 已同步工作量 (${res.next}m)` : `+${deltaMins}m · Workload ${res.next}m`, 'ok', {
label: t('undo'),
onClick: () => {
res.undo();
onMutate?.();
getChunk('core')?.refresh?.();
}
});
};
const custInp = el('input', {
type: 'number',
className: 'input mono',
'data-testid': 'task-add-custom-input',
min: 1,
max: 360,
placeholder: zh ? '分钟' : 'min',
'aria-label': zh ? '自定义增加分钟数' : 'Custom minutes to add',
style: { width: '54px', minHeight: '24px', height: '24px', padding: '1px 4px', fontSize: '11px' }
});
const custWrap = el('div', {
className: 'row',
'data-testid': 'task-add-custom-form',
style: { gap: '2px' }
},
custInp,
el('button', {
type: 'button',
className: 'btn btn--xs btn--primary',
'data-testid': 'task-add-custom-apply',
text: '✓',
style: { minHeight: '24px', height: '24px', padding: '0 6px' },
onClick: (e) => { e.stopPropagation(); submitCustom(); }
}));
const setCustOpen = (open) => {
custWrap.hidden = !open;
custWrap.style.display = open ? 'inline-flex' : 'none';
};
const submitCustom = () => {
const mins = Math.round(Number(custInp.value));
if (!isFinite(mins) || mins < 1 || mins > 360) {
custInp.focus?.();
return;
}
setCustOpen(false);
custInp.value = '';
applyDelta(mins);
};
setCustOpen(false);
custInp.addEventListener('click', (e) => e.stopPropagation());
custInp.addEventListener('keydown', (e) => {
e.stopPropagation();
if (e.key === 'Enter') { e.preventDefault(); submitCustom(); }
else if (e.key === 'Escape') { setCustOpen(false); }
});
const mkAdd = (mins, tid) => el('button', {
type: 'button',
className: 'btn btn--xs btn--ghost mono',
'data-testid': tid,
text: `+${mins}m`,
style: { minHeight: '24px', height: '24px', padding: '0 5px', fontSize: '11px' },
onClick: (e) => { e.stopPropagation(); applyDelta(mins); }
});
const customToggle = el('button', {
type: 'button',
className: 'btn btn--xs btn--ghost mono',
'data-testid': 'task-add-custom-btn',
text: '+…',
title: zh ? '自定义增加时间' : 'Custom time add',
style: { minHeight: '24px', height: '24px', padding: '0 5px', fontSize: '11px' },
onClick: (e) => {
e.stopPropagation();
setCustOpen(custWrap.hidden);
if (!custWrap.hidden) custInp.focus?.();
}
});
return el('div', {
className: 'row',
'data-testid': 'task-time-add-group',
style: { gap: '2px', flexWrap: 'nowrap' }
}, mkAdd(10, 'task-add-10m'), mkAdd(20, 'task-add-20m'), customToggle, custWrap);
}
function formatEstHuman(mins) {
const n = Math.max(0, Math.round(Number(mins) || 0));
if (!n) return '';
if (n < 60) return `${n}m`;
const h = Math.floor(n / 60);
const r = n % 60;
return r ? `${h}h ${r}m` : `${h}h`;
}
function renderTaskRow(task, opts = {}) {
const store = getStore();
const u = getU();
const today = u.today();
const tomorrow = u.addDays(today, 1);
const wfStatus = getTaskWorkflowStatus(task);
const isInProgress = wfStatus === 'in_progress';
const isCorrection = wfStatus === 'correction';
const checkBtn = el('button', {
type: 'button',
role: 'checkbox',
'aria-checked': String(Boolean(task.done)),
className: `taskrow__check${task.done ? ' is-done' : ''}`,
'aria-label': task.done ? t('undo') : t('done'),
onClick: (e) => {
e.stopPropagation();
const nextDone = !task.done;
const undo = setTaskDone(task, nextDone, { store });
if (nextDone) {
globalThis.__notifyStudyValley?.('task_done');
playSuccessChime();
}
opts.onMutate?.();
showToast(nextDone ? `${t('done')}: ${task.title}` : t('toast_restored'), 'ok', {
label: t('undo'),
onClick: () => {
undo();
opts.onMutate?.();
}
});
}
}, icon('check', 15));
const metaParts = [];
if (task.subjectId) {
const sName = store.subjectName(task.subjectId);
const sCol = store.subjectColor(task.subjectId);
if (sName) {
metaParts.push(el('span', { className: 'taskrow__subj', style: { '--subj-col': sCol } },
el('span', { className: 'taskrow__dot', style: { background: sCol, '--subj-col': sCol } }),
el('span', { text: sName })
));
}
}
if (task.kind === 'homework') {
const rawCat = task.raw?.category || 'homework';
const baseLabel = rawCat === 'correction' ? (isZh() ? '作业' : 'Homework') : catLabel(rawCat);
metaParts.push(el('span', { className: 'chip', text: baseLabel }));
} else {
metaParts.push(el('span', { className: 'chip', text: isZh() ? '待办' : 'To-Do' }));
}
if (isInProgress) {
metaParts.push(el('span', { className: 'chip chip--inprogress', 'data-testid': 'task-inprogress-pill', text: isZh() ? '进行中' : 'In Progress' }));
}
if (isCorrection) {
metaParts.push(el('span', { className: 'chip chip--correction', 'data-testid': 'task-correction-pill', text: isZh() ? '订正' : 'Correction' }));
}
if (task.raw?.holidayShiftedFrom && !task.done) {
metaParts.push(el('span', {
className: 'chip chip--accent',
'data-testid': 'task-holiday-shifted-pill',
title: isZh() ? `原截止 ${task.raw.holidayShiftedFrom}（假期自动顺延）` : `Shifted off holiday from ${task.raw.holidayShiftedFrom}`,
text: isZh() ? '假期顺延' : 'Holiday shifted'
}));
}
if (task.dueDate) {
const diff = u.diffDays(today, task.dueDate);
let label = u.formatDateShort(task.dueDate, isZh() ? 'zh' : 'en');
let cls = '';
if (diff < 0 && !task.done) {
label = isZh() ? `逾期 ${-diff}天` : `${-diff}d overdue`;
cls = 'chip chip--danger';
} else if (diff === 0) {
label = t('today');
cls = 'chip';
} else if (diff === 1) {
label = t('tomorrow');
}
metaParts.push(el('span', { className: cls || undefined, text: label }));
}
const estStr = formatEstHuman(task.estMinutes);
if (estStr) {
metaParts.push(el('span', { className: 'taskrow__est', text: estStr }));
}
if (Array.isArray(task.raw?.attachments) && task.raw.attachments.length > 0) {
metaParts.push(el('button', {
type: 'button',
className: 'chip',
'data-testid': 'task-att-chip',
title: isZh() ? '查看文件' : 'Show File',
text: isZh() ? `${task.raw.attachments.length} 附件` : `${task.raw.attachments.length} file${task.raw.attachments.length > 1 ? 's' : ''}`,
onClick: (e) => {
e.stopPropagation();
openAttachment(task.raw.attachments[0], store);
}
}));
}
if (task.hwPriority === 'ui' && !task.done) {
metaParts.push(el('span', { className: 'chip', text: priLabel('ui') }));
}
const actions = [];
if (!task.done) {
const nextStep = wfStatus === 'todo'
? ['in_progress', isZh() ? '开始 →' : 'Start →']
: (wfStatus === 'in_progress'
? ['correction', isZh() ? '进入订正 →' : 'Correction →']
: ['done', isZh() ? '订正完成 ✓' : 'Done ✓']);
actions.push(el('button', {
type: 'button',
className: `btn btn--xs ${wfStatus === 'in_progress' ? 'btn--soft' : 'btn--ghost'}`,
'data-testid': `task-step-${nextStep[0]}`,
text: nextStep[1],
onClick: (e) => {
e.stopPropagation();
const undo = setTaskWorkflowStatus(task, nextStep[0], { store });
playUiTick();
opts.onMutate?.();
showToast(`${nextStep[1]} ${task.title}`, 'ok', {
label: t('undo'),
onClick: () => { undo(); opts.onMutate?.(); }
});
}
}));
actions.push(createTaskTimeAddControls(task, opts.onMutate));
actions.push(el('button', {
type: 'button',
className: 'btn btn--xs btn--focus',
'data-testid': 'task-focus-btn',
'aria-label': `${t('focus_btn')}: ${task.title}`,
onClick: (e) => {
e.stopPropagation();
startFocusTask({
id: task.id,
kind: task.kind,
title: task.title,
subjectId: task.subjectId,
estMinutes: task.estMinutes,
withBreath: true
});
}
}, icon('play', 16), el('span', { text: t('focus_btn') })));
if (opts.showDefer !== false && task.dueDate !== tomorrow) {
actions.push(el('button', {
type: 'button',
className: 'btn btn--xs btn--ghost',
text: t('task_defer'),
onClick: (e) => {
e.stopPropagation();
const undo = deferTask(task, tomorrow, { store });
opts.onMutate?.();
showToast(`${t('task_defer')}: ${task.title}`, 'ok', {
label: t('undo'),
onClick: () => {
undo();
opts.onMutate?.();
}
});
}
}));
}
}
const railColor = task.subjectId ? store.subjectColor(task.subjectId) : '';
return el('div', {
className: `taskrow${task.done ? ' is-done' : ''}`,
'data-task-key': `${task.kind}:${task.id}`,
role: 'button',
tabIndex: 0,
style: railColor ? { '--rail-glow': railColor } : null,
onKeydown: (e) => {
if ((e.key === 'Enter' || e.key === ' ') && e.target === e.currentTarget) {
e.preventDefault();
openTaskEditor(task, opts.onMutate);
}
},
onClick: () => openTaskEditor(task, opts.onMutate)
},
railColor ? el('span', { className: 'taskrow__rail', 'aria-hidden': 'true', style: { background: railColor } }) : null,
checkBtn,
el('div', 'taskrow__body',
el('div', { className: 'taskrow__title', text: task.title }),
el('div', 'taskrow__meta', metaParts)
),
el('div', { className: 'taskrow__actions', style: { flexWrap: 'wrap', justifyContent: 'flex-end' } }, actions));
}
function openTaskEditor(existingTask, onSaved) {
const study = getChunk('study');
if (study?.openTaskEditor) {
study.openTaskEditor(existingTask, onSaved);
return;
}
ensureStudyLoaded().then((ok) => {
if (ok) getChunk('study')?.openTaskEditor?.(existingTask, onSaved);
});
}
Object.defineProperty(__exp, "renderQuickCapture", { enumerable: true, get: () => renderQuickCapture });
Object.defineProperty(__exp, "createTaskTimeAddControls", { enumerable: true, get: () => createTaskTimeAddControls });
Object.defineProperty(__exp, "renderTaskRow", { enumerable: true, get: () => renderTaskRow });
Object.defineProperty(__exp, "openTaskEditor", { enumerable: true, get: () => openTaskEditor });
});
__def("features/home/home-desk.js", function(__req, __exp) {
const { clear, el } = __req("ui/dom.js");
const { icon } = __req("ui/icons.js");
const { isZh, t } = __req("core/i18n.js");
const { getStore, getU } = __req("core/env.js");
const { catLabel } = __req("core/parser.js");
const { getUnifiedTasks, setTaskDone } = __req("core/tasks.js");
const { startFocusTask } = __req("ui/focus-dock.js");
const { showToast } = __req("ui/toast.js");
const { playSuccessChime, playUiTick } = __req("core/audio.js");
const { attachFileToTask, formatFileSize, openAttachment, readFileAsAttachment } = __req("core/attachments.js");
const { createCardShadeControl } = __req("ui/card-shade.js");
const { createTaskTimeAddControls } = __req("features/tasks/task-ui.js");
const LS_DESK_DISMISS = 'landscape.home_desk_dismiss.v1';
const sessionHiddenKeys = new Set();
let fallbackDismissState = { counts: {}, never: {} };
function normalizeDismissState(raw) {
const counts = raw && typeof raw.counts === 'object' && raw.counts ? { ...raw.counts } : {};
const never = raw && typeof raw.never === 'object' && raw.never ? { ...raw.never } : {};
return { counts, never };
}
function readDeskDismissState() {
try {
const ls = globalThis.localStorage;
if (ls) {
const raw = ls.getItem(LS_DESK_DISMISS);
if (!raw) return { counts: {}, never: {} };
return normalizeDismissState(JSON.parse(raw));
}
} catch (_) {}
return normalizeDismissState(fallbackDismissState);
}
function writeDeskDismissState(state) {
const clean = normalizeDismissState(state);
fallbackDismissState = clean;
try {
globalThis.localStorage?.setItem(LS_DESK_DISMISS, JSON.stringify(clean));
} catch (_) {}
return clean;
}
function deskItemKey(item) {
return `${item?.kind || 'homework'}:${item?.id || ''}`;
}
function isDeskItemHidden(key, state) {
return sessionHiddenKeys.has(key) || !!state.never[key];
}
function dismissDeskItemOnce(key) {
const st = readDeskDismissState();
const prevCount = Number(st.counts[key]) || 0;
st.counts[key] = prevCount + 1;
writeDeskDismissState(st);
sessionHiddenKeys.add(key);
return () => {
sessionHiddenKeys.delete(key);
const cur = readDeskDismissState();
if (prevCount <= 0) delete cur.counts[key];
else cur.counts[key] = prevCount;
writeDeskDismissState(cur);
};
}
function neverShowDeskItem(key) {
const st = readDeskDismissState();
const prevNever = !!st.never[key];
st.never[key] = true;
sessionHiddenKeys.delete(key);
writeDeskDismissState(st);
return () => {
const cur = readDeskDismissState();
if (prevNever) cur.never[key] = true;
else delete cur.never[key];
writeDeskDismissState(cur);
};
}
function restoreAllDeskItems() {
sessionHiddenKeys.clear();
writeDeskDismissState({ counts: {}, never: {} });
}
function clearHomeDeskSessionHides() {
sessionHiddenKeys.clear();
}
function resetHomeDeskDismissState(clearPersisted = true) {
sessionHiddenKeys.clear();
if (clearPersisted) {
fallbackDismissState = { counts: {}, never: {} };
try {
globalThis.localStorage?.removeItem(LS_DESK_DISMISS);
} catch (_) {}
}
}
const SUBJECT_ALIAS_GROUPS = [
['physics', 'phy', 'phys', '物理'],
['mathematics', 'maths', 'math', '数学'],
['history', 'hist', '历史'],
['chemistry', 'chem', '化学'],
['biology', 'bio', '生物'],
['english', 'eng', '英语'],
['chinese', 'chn', '语文', '中文'],
['arts', 'art', '美术', '艺术'],
['geometry', 'geo', '几何'],
['spanish', '西班牙语'],
['economics', 'econ', '经济'],
['computer science', 'cs', '计算机']
];
const TYPE_TOKENS = [
'homework', 'hw', 'assignment', 'task', 'todo', 'to-do',
'作业', '功课', '任务', '待办'
];
const CORRECTION_TOKENS = [
'correcting works', 'correcting work', 'correct works', 'correct work',
'corrections', 'correction', '订正', '改错', '纠错'
];
function escapeRegExp(s) {
return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
function collectSubjectTokens(subjectName, subjectNameZh, subjectCode) {
const tokens = new Set();
const cleanName = String(subjectName || '').replace(/\s*[（(][^()（）]*[)）]\s*/g, ' ').replace(/\s+/g, ' ').trim();
const baseParts = [cleanName, String(subjectNameZh || '').trim(), String(subjectCode || '').trim()].filter(Boolean);
for (const p of baseParts) {
tokens.add(p);
if (p.length >= 4 && /s$/i.test(p) && !/ics$/i.test(p)) tokens.add(p.slice(0, -1));
}
const hay = baseParts.join(' ').toLowerCase();
if (hay) {
for (const grp of SUBJECT_ALIAS_GROUPS) {
if (grp.some((alias) => {
if (/[\u4e00-\u9fff]/.test(alias)) return hay.includes(alias);
return new RegExp(`(^|[^a-z0-9])${escapeRegExp(alias)}(?=$|[^a-z0-9])`, 'i').test(hay);
})) {
for (const alias of grp) tokens.add(alias);
}
}
}
return Array.from(tokens).sort((a, b) => b.length - a.length);
}
function stripTokenList(text, tokens) {
let out = String(text || '');
for (const tok of tokens) {
if (!tok) continue;
if (/[\u4e00-\u9fff]/.test(tok)) {
out = out.split(tok).join(' ');
} else {
const rx = new RegExp(`(^|[^a-z0-9])${escapeRegExp(tok)}(?=$|[^a-z0-9])`, 'gi');
let next = out.replace(rx, '$1 ');
while (next !== out) {
out = next;
next = out.replace(rx, '$1 ');
}
}
}
return out;
}
function polishDeskTitle(text) {
let s = String(text || '').replace(/\s+/g, ' ').trim();
s = s.replace(/^[\s:：\-–—·/|.,]+|[\s:：\-–—·/|.,]+$/g, '').trim();
s = s.replace(/\s+/g, ' ');
return s ? s.replace(/^[a-z]/, (c) => c.toUpperCase()) : '';
}
function formatDeskTaskTitle(rawTitle, opts = {}) {
const raw = String(rawTitle ?? '').replace(/\s+/g, ' ').trim();
if (!raw) return 'Untitled';
const subjToks = collectSubjectTokens(opts.subjectName, opts.subjectNameZh, opts.subjectCode);
const typeToks = TYPE_TOKENS;
const bothToks = subjToks.concat(typeToks).sort((a, b) => b.length - a.length);
let cleaned = polishDeskTitle(stripTokenList(raw, bothToks));
if (cleaned && opts.category === 'correction') {
const noCorr = polishDeskTitle(stripTokenList(cleaned, CORRECTION_TOKENS));
if (noCorr) cleaned = noCorr;
}
if (!cleaned && subjToks.length) {
cleaned = polishDeskTitle(stripTokenList(raw, subjToks));
}
if (!cleaned) {
cleaned = polishDeskTitle(stripTokenList(raw, typeToks));
}
if (!cleaned) cleaned = raw;
const limit = Math.max(8, Number(opts.maxChars) || 46);
if (cleaned.length > limit) {
return `${cleaned.slice(0, limit - 3).trimEnd()}...`;
}
return cleaned;
}
function resolveDeskTitleParts(store, task, maxChars = 42) {
const sub = task?.subjectId ? store.subjectById?.(task.subjectId) : null;
const sName = task?.subjectId ? (store.subjectName?.(task.subjectId) || sub?.name || '') : '';
const display = formatDeskTaskTitle(task?.title, {
subjectName: sName,
subjectNameZh: sub?.nameZh || '',
subjectCode: sub?.code || '',
category: task?.raw?.category || '',
kind: task?.kind || 'homework',
maxChars
});
const full = String(task?.title || '').trim() || display;
return { display, full, subjectName: sName };
}
function makeSubjectBadge(store, subjectId, cachedName) {
if (!subjectId) return null;
const sCol = store.subjectColor(subjectId);
const sName = cachedName || store.subjectName(subjectId);
if (!sName) return null;
const shortSubj = sName.length > 16 ? `${sName.slice(0, 14)}...` : sName;
return el('span', {
className: 'row',
title: sName,
style: { gap: '5px', flexShrink: '0', fontSize: '12px', fontWeight: '700', color: sCol, maxWidth: '148px', overflow: 'hidden', minWidth: 0 }
},
el('span', { className: 'taskrow__dot', style: { background: sCol, flexShrink: '0' } }),
el('span', { style: { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', minWidth: 0 }, text: shortSubj })
);
}
function makeFocusBtn(task, zh, testId) {
return el('button', {
type: 'button',
className: 'btn btn--xs btn--focus',
'data-testid': testId || undefined,
'aria-label': `${t('focus_btn')}: ${task.title}`,
style: { flexShrink: '0' },
onClick: () => startFocusTask({
id: task.id,
kind: task.kind,
title: task.title,
subjectId: task.subjectId,
estMinutes: task.estMinutes,
withBreath: true
})
}, icon('play', 16), el('span', { text: zh ? '专注' : 'Focus' }));
}
function makeDoneCheck(task, store, onMutate) {
return el('button', {
type: 'button',
role: 'checkbox',
'aria-checked': 'false',
className: 'taskrow__check',
'aria-label': t('done'),
style: { flexShrink: '0' },
onClick: () => {
const undo = setTaskDone(task, true, { store });
playSuccessChime();
onMutate?.();
showToast(`${t('done')}: ${task.title}`, 'ok', {
label: t('undo'),
onClick: () => { undo(); onMutate?.(); }
});
}
}, icon('check', 16));
}
function formatDueBadgeText(u, today, dueDate, zh) {
if (!dueDate) return zh ? '待定' : 'Anytime';
const diff = u.diffDays(today, dueDate);
if (diff < 0) return zh ? `逾期 ${-diff}天` : `${-diff}d overdue`;
if (diff === 0) return t('today');
if (diff === 1) return t('tomorrow');
return u.formatDateShort ? u.formatDateShort(dueDate, zh ? 'zh' : 'en') : dueDate;
}
function makeHomeAttachmentControls(hw, store, zh, redraw) {
const col = hw.kind === 'todo' ? 'todos' : 'homework';
const live = store.get?.(col, hw.id);
const atts = Array.isArray(live?.attachments) ? live.attachments : (Array.isArray(hw.raw?.attachments) ? hw.raw.attachments : []);
const attInp = el('input', {
type: 'file',
multiple: true,
hidden: true,
'data-testid': 'home-hw-attach-input',
onChange: async () => {
let addedCount = 0;
let lastName = '';
for (const f of Array.from(attInp.files || [])) {
try {
const item = await readFileAsAttachment(f);
attachFileToTask({ id: hw.id, kind: hw.kind, title: hw.title, subjectId: hw.subjectId }, item, store);
addedCount++;
lastName = item.name;
} catch (_) {
showToast(zh ? '无法读取该文件。' : 'Could not read attachment.', 'warn');
}
}
attInp.value = '';
if (addedCount > 0) {
playUiTick();
showToast(zh ? `已添加附件: ${lastName}` : `Attached: ${lastName}`, 'ok');
redraw();
}
}
});
const attachBtn = el('button', {
type: 'button',
className: 'btn btn--xs btn--ghost',
'data-testid': 'home-hw-attach-btn',
'data-task-id': hw.id,
style: { maxWidth: '100%', flexShrink: '0' },
text: zh ? '+ 附件' : '+ Attach',
onClick: () => attInp.click()
});
const showBtns = atts.map((att) => {
const shortName = att.name && att.name.length > 12 ? `${att.name.slice(0, 9)}...` : (att.name || 'File');
const label = atts.length === 1
? (zh ? '查看文件' : 'Show File')
: (zh ? `查看: ${shortName}` : `Show: ${shortName}`);
return el('button', {
type: 'button',
className: 'btn btn--xs btn--soft',
'data-testid': 'home-hw-show-file-btn',
'data-att-id': att.id,
style: { maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis', flexShrink: '0' },
title: `${att.name || 'File'} (${formatFileSize(att.size)})`,
text: label,
onClick: () => openAttachment(att, store)
});
});
return [attInp, attachBtn, ...showBtns];
}
function makeDeskRow(leftNodes, rightNodes) {
return el('div', {
'data-testid': 'home-desk-row',
style: {
display: 'flex',
alignItems: 'center',
justifyContent: 'space-between',
gap: '8px',
flexWrap: 'wrap',
padding: '6px 9px',
border: '1px solid var(--px-edge)',
background: 'var(--px-panel-2)',
minWidth: 0,
width: '100%',
maxWidth: '100%',
overflow: 'hidden',
boxSizing: 'border-box'
}
},
el('div', {
style: {
display: 'flex',
alignItems: 'center',
gap: '8px',
flex: '1 1 140px',
minWidth: 0,
maxWidth: '100%',
overflow: 'hidden'
}
}, ...leftNodes),
el('div', {
style: {
display: 'flex',
alignItems: 'center',
justifyContent: 'flex-end',
gap: '5px',
flexWrap: 'wrap',
flex: '0 1 auto',
maxWidth: '100%',
minWidth: 0
}
}, ...rightNodes));
}
function makeDoubleLineDeskRow(line1Left, line1Right, line2Left, line2Right) {
return el('div', {
'data-testid': 'home-desk-row',
style: {
display: 'flex',
flexDirection: 'column',
gap: '6px',
padding: '8px 10px',
border: '1px solid var(--px-edge)',
background: 'var(--px-panel-2)',
width: '100%',
minWidth: 0,
maxWidth: '100%',
overflow: 'hidden',
boxSizing: 'border-box'
}
},
el('div', {
'data-testid': 'home-desk-line1',
style: {
display: 'flex',
alignItems: 'center',
justifyContent: 'space-between',
gap: '8px',
flexWrap: 'wrap',
width: '100%',
minWidth: 0,
maxWidth: '100%',
overflow: 'hidden'
}
},
el('div', {
style: {
display: 'flex',
alignItems: 'center',
gap: '7px',
flex: '1 1 140px',
minWidth: 0,
maxWidth: '100%',
overflow: 'hidden'
}
}, ...line1Left),
el('div', {
style: {
display: 'flex',
alignItems: 'center',
justifyContent: 'flex-end',
gap: '6px',
flexWrap: 'wrap',
flex: '0 1 auto',
maxWidth: '100%',
minWidth: 0
}
}, ...line1Right)),
el('div', {
'data-testid': 'home-desk-line2',
style: {
display: 'flex',
alignItems: 'center',
justifyContent: 'space-between',
gap: '6px',
flexWrap: 'wrap',
width: '100%',
minWidth: 0,
maxWidth: '100%',
paddingTop: '6px',
borderTop: '1px solid var(--px-edge)'
}
},
el('div', {
style: {
display: 'flex',
alignItems: 'center',
gap: '5px',
flexWrap: 'wrap',
minWidth: 0,
maxWidth: '100%'
}
}, ...line2Left),
el('div', {
style: {
display: 'flex',
alignItems: 'center',
justifyContent: 'flex-end',
gap: '5px',
flexWrap: 'wrap',
minWidth: 0,
maxWidth: '100%'
}
}, ...line2Right)));
}
function makeDeskDismissBtn(key, label, zh, dismissState, redraw) {
const dismissCount = Number(dismissState.counts[key]) || 0;
if (dismissCount >= 2) {
return el('button', {
type: 'button',
className: 'btn btn--xs btn--ghost',
'data-testid': 'home-desk-never-btn',
'data-desk-key': key,
title: zh ? '不再在主控台显示此项（不影响任务与通知）' : 'Never show on Home Desk (keeps task intact)',
'aria-label': zh ? '不再显示' : 'Never show',
text: zh ? '不再显示' : 'Never show',
style: { flexShrink: '0', maxWidth: '100%' },
onClick: () => {
const undo = neverShowDeskItem(key);
playUiTick();
redraw();
showToast(zh ? `已永久隐藏于主控台: ${label}` : `Hidden from Home Desk: ${label}`, 'ok', {
label: t('undo'),
onClick: () => { undo(); redraw(); }
});
}
});
}
return el('button', {
type: 'button',
className: 'btn btn--xs btn--ghost',
'data-testid': 'home-desk-dismiss-btn',
'data-desk-key': key,
title: zh ? '本次不显示（下次打开会恢复）' : 'Hide this time',
'aria-label': zh ? '本次不显示' : 'Hide this time',
text: '×',
style: { minWidth: '24px', padding: '0 6px', flexShrink: '0', fontSize: '14px', lineHeight: '1' },
onClick: () => {
const undo = dismissDeskItemOnce(key);
playUiTick();
redraw();
showToast(zh ? '本次已隐藏（任务与通知不受影响）' : 'Hidden for this session (task kept)', 'ok', {
label: t('undo'),
onClick: () => { undo(); redraw(); }
});
}
});
}
function makeDeskTitleSpan(display, full) {
return el('span', {
'data-testid': 'home-desk-title',
title: full,
text: display,
style: {
display: 'block',
flex: '1 1 0',
minWidth: 0,
maxWidth: '100%',
overflow: 'hidden',
textOverflow: 'ellipsis',
whiteSpace: 'nowrap',
fontWeight: '600',
fontSize: '13px',
color: 'var(--text)'
}
});
}
function renderHomeDesk(container, ctx = {}) {
if (!container) return;
const store = getStore();
const u = getU();
const zh = isZh();
const today = u.today();
const tomorrow = u.addDays(today, 1);
clear(container);
const redraw = () => {
renderHomeDesk(container, ctx);
ctx.onMutate?.();
};
const dismissState = readDeskDismissState();
const openAll = getUnifiedTasks({ includeDone: false }, { store });
const hwOpenAll = openAll
.filter((tk) => tk.kind === 'homework')
.slice()
.sort((a, b) => (a.dueDate || '9999-99-99').localeCompare(b.dueDate || '9999-99-99'));
const hwOpen = hwOpenAll.filter((tk) => !isDeskItemHidden(deskItemKey(tk), dismissState));
const importantAll = openAll.filter((tk) => (
tk.hwPriority === 'ui' || tk.hwPriority === 'i' || tk.priority === 'high'
|| (tk.kind === 'homework' && (tk.raw?.category === 'exam' || tk.raw?.category === 'test'))
|| (tk.dueDate && tk.dueDate < today)
));
const importantItems = importantAll.filter((tk) => !isDeskItemHidden(deskItemKey(tk), dismissState));
const dueEventsAll = [];
for (const dayK of [today, tomorrow]) {
for (const ev of (store.eventsFor?.(dayK) || [])) {
dueEventsAll.push({ ev, dayK });
}
}
const dueEvents = dueEventsAll.filter(({ ev }) => !isDeskItemHidden(`event:${ev.id}`, dismissState));
const cardStyle = { minWidth: 0, width: '100%', maxWidth: '100%', overflow: 'hidden', padding: '10px 12px', gap: '6px', boxSizing: 'border-box' };
const headStyle = { gap: '6px', minWidth: 0, borderBottom: '1px solid var(--px-edge)', paddingBottom: '6px' };
const chipTruncStyle = { flexShrink: '0', maxWidth: '140px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' };
const duesBody = el('div', { className: 'stack', style: { gap: '6px', width: '100%', minWidth: 0 } });
const duesFocusCard = el('div', { className: 'card card--quiet stack', 'data-testid': 'home-hw-dues', style: cardStyle },
el('div', { className: 'row row--between row--wrap', style: headStyle },
el('strong', { text: zh ? '作业 · 截止与专注' : 'Homework · Dues & Focus' }),
el('div', { className: 'row', style: { gap: '5px' } },
el('button', {
type: 'button',
className: 'btn btn--xs btn--ghost',
style: { maxWidth: '100%' },
text: zh ? `全部 (${hwOpenAll.length}) →` : `All (${hwOpenAll.length}) →`,
onClick: () => ctx.navigate?.('tasks')
}),
createCardShadeControl('home-hw-dues', null, duesBody, zh)
)
),
duesBody
);
if (!hwOpen.length) {
duesBody.appendChild(el('span', {
className: 'cmdk__meta',
text: hwOpenAll.length > 0
? (zh ? '当前作业已在此处隐藏。' : 'Homework items hidden for now.')
: (zh ? '暂无未完成作业。添加作业后即可在此处管理截止、附件并开始专注。' : 'No pending homework due. Add homework above to manage due dates, files, and Focus here.')
}));
} else {
for (const hw of hwOpen.slice(0, 6)) {
const diff = hw.dueDate ? u.diffDays(today, hw.dueDate) : 99;
const tp = resolveDeskTitleParts(store, hw, 52);
const key = deskItemKey(hw);
duesBody.appendChild(makeDoubleLineDeskRow(
[
makeDoneCheck(hw, store, redraw),
makeSubjectBadge(store, hw.subjectId, tp.subjectName),
hw.raw?.category && hw.raw.category !== 'homework'
? el('span', { className: 'chip', style: chipTruncStyle, text: catLabel(hw.raw.category, zh) })
: null,
makeDeskTitleSpan(tp.display, tp.full)
],
[
el('span', {
className: diff < 0 || diff === 0 ? 'chip chip--danger' : 'chip',
style: chipTruncStyle,
text: formatDueBadgeText(u, today, hw.dueDate, zh)
}),
makeDeskDismissBtn(key, tp.display, zh, dismissState, redraw)
],
[
hw.estMinutes ? el('span', { className: 'mono cmdk__meta', style: { flexShrink: '0' }, text: `${hw.estMinutes}m` }) : null,
createTaskTimeAddControls(hw, redraw)
],
[
...makeHomeAttachmentControls(hw, store, zh, redraw),
makeFocusBtn(hw, zh, 'home-start-focus-btn')
]
));
}
}
const impBody = el('div', { className: 'stack', style: { gap: '6px', width: '100%', minWidth: 0 } });
const impCard = el('div', { className: 'card card--quiet stack', 'data-testid': 'home-important', style: cardStyle },
el('div', { className: 'row row--between row--wrap', style: headStyle },
el('strong', { text: zh ? '重要事项' : 'Important' }),
el('div', { className: 'row', style: { gap: '5px' } },
el('button', {
type: 'button',
className: 'btn btn--xs btn--ghost',
style: { maxWidth: '100%' },
text: zh ? '决断 →' : 'Decisions →',
onClick: () => ctx.navigate?.('today')
}),
createCardShadeControl('home-important', null, impBody, zh)
)
),
impBody
);
if (!importantItems.length && !dueEvents.length) {
impBody.appendChild(el('span', { className: 'cmdk__meta', text: zh ? '暂无考试、重要优先或加急事项。' : 'No urgent items, exams, or priority alerts.' }));
} else {
for (const tk of importantItems.slice(0, 4)) {
const catTag = tk.kind === 'homework' && (tk.raw?.category === 'exam' || tk.raw?.category === 'test')
? catLabel(tk.raw.category, zh)
: (tk.hwPriority === 'ui' ? t('pri_ui') : (tk.dueDate && tk.dueDate < today ? t('overdue') : t('pri_i')));
const tp = resolveDeskTitleParts(store, tk, 42);
const key = deskItemKey(tk);
impBody.appendChild(makeDeskRow(
[
makeDoneCheck(tk, store, redraw),
el('span', { className: 'chip chip--danger', style: chipTruncStyle, text: catTag }),
makeSubjectBadge(store, tk.subjectId, tp.subjectName),
makeDeskTitleSpan(tp.display, tp.full)
],
[
tk.dueDate ? el('span', { className: 'cmdk__meta mono', style: { flexShrink: '0' }, text: formatDueBadgeText(u, today, tk.dueDate, zh) }) : null,
makeFocusBtn(tk, zh),
makeDeskDismissBtn(key, tp.display, zh, dismissState, redraw)
]
));
}
for (const { ev, dayK } of dueEvents.slice(0, 2)) {
const evTitle = formatDeskTaskTitle(ev.title || 'Event', { maxChars: 44 });
const key = `event:${ev.id}`;
impBody.appendChild(makeDeskRow(
[
makeDeskTitleSpan(evTitle, ev.title || 'Event')
],
[
el('span', { className: 'cmdk__meta mono', style: { flexShrink: '0' }, text: `${dayK === today ? t('today') : t('tomorrow')}${ev.time ? ` · ${ev.time}` : ''}` }),
el('button', {
type: 'button',
className: 'btn btn--xs btn--soft',
style: { flexShrink: '0' },
text: zh ? '查看' : 'Open',
onClick: () => ctx.navigate?.('today')
}),
makeDeskDismissBtn(key, evTitle, zh, dismissState, redraw)
]
));
}
}
const hiddenKeys = new Set(sessionHiddenKeys);
for (const k of Object.keys(dismissState.never)) {
if (dismissState.never[k]) hiddenKeys.add(k);
}
const hiddenCount = hiddenKeys.size;
const restoreBar = hiddenCount > 0
? el('div', { style: { display: 'flex', justifyContent: 'flex-end', width: '100%' } },
el('button', {
type: 'button',
className: 'btn btn--xs btn--ghost',
'data-testid': 'home-desk-restore-hidden',
text: zh ? `恢复已隐藏 (${hiddenCount})` : `Restore hidden (${hiddenCount})`,
onClick: () => {
restoreAllDeskItems();
playUiTick();
redraw();
}
})
)
: null;
container.appendChild(el('div', {
'data-testid': 'home-below-omnibar',
className: 'stack',
style: { width: '100%', minWidth: 0 }
},
el('div', {
style: { display: 'flex', flexDirection: 'column', gap: '8px', width: '100%', minWidth: 0 }
}, duesFocusCard, impCard, restoreBar)));
}
Object.defineProperty(__exp, "clearHomeDeskSessionHides", { enumerable: true, get: () => clearHomeDeskSessionHides });
Object.defineProperty(__exp, "resetHomeDeskDismissState", { enumerable: true, get: () => resetHomeDeskDismissState });
Object.defineProperty(__exp, "formatDeskTaskTitle", { enumerable: true, get: () => formatDeskTaskTitle });
Object.defineProperty(__exp, "renderHomeDesk", { enumerable: true, get: () => renderHomeDesk });
});
__def("core/alarms.js", function(__req, __exp) {
const { getStore, getU, safeStorage } = __req("core/env.js");
const { getUnifiedTasks, setTaskDone } = __req("core/tasks.js");
const LS_ALARMS = 'sp.v10.alarms';
const LS_PREFS = 'sp.v10.alarmPrefs';
const LS_NOTIFS = 'sp.v10.notifs';
const LS_NOTIF_DISMISSED = 'sp.v10.notifDismissed';
const DEFAULT_ALARM_PREFS = Object.freeze({
enabled: true,
hwLeadMins: 20,
ictaEveTime: '20:00',
ictaPreMins: 30,
sound: true,
mutedKeys: {}
});
const EXAM_RE = /\b(icta|test|quiz|exam|midterm|final)\b|测验|考试|小测/i;
const firedKeys = new Set();
let activeSnoozes = [];
function resetAlarmRuntime() {
firedKeys.clear();
activeSnoozes = [];
try {
safeStorage()?.removeItem(LS_NOTIFS);
safeStorage()?.removeItem(LS_NOTIF_DISMISSED);
} catch (_) {}
}
function pad2(n) {
return String(Math.max(0, Math.floor(Number(n) || 0))).padStart(2, '0');
}
function parseHm(hhmm) {
const m = String(hhmm || '').match(/^(\d{1,2}):(\d{2})$/);
if (!m) return null;
const h = Number(m[1]);
const min = Number(m[2]);
if (h < 0 || h > 23 || min < 0 || min > 59) return null;
return { h, m: min, totalMins: h * 60 + min, str: `${pad2(h)}:${pad2(min)}` };
}
function shiftHm(hhmm, deltaMins) {
const p = parseHm(hhmm);
if (!p) return null;
const clamped = Math.max(0, Math.min(23 * 60 + 59, p.totalMins + Math.round(deltaMins)));
return `${pad2(Math.floor(clamped / 60))}:${pad2(clamped % 60)}`;
}
function formatDayKeyLocal(d) {
const dt = d instanceof Date ? d : new Date(d);
return `${dt.getFullYear()}-${pad2(dt.getMonth() + 1)}-${pad2(dt.getDate())}`;
}
function timestampForDayHm(dayKey, hhmm) {
const m = String(dayKey || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
const hm = parseHm(hhmm);
if (!m || !hm) return NaN;
return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), hm.h, hm.m, 0, 0).getTime();
}
function getAlarmPrefs(deps = {}) {
const store = deps.store || getStore();
let raw = store?.settings?.()?.v10AlarmPrefs;
if (!raw || typeof raw !== 'object') {
try {
const ls = safeStorage()?.getItem(LS_PREFS);
if (ls) raw = JSON.parse(ls);
} catch (_) {}
}
const src = raw && typeof raw === 'object' ? raw : {};
const ictaHm = parseHm(src.ictaEveTime)?.str || DEFAULT_ALARM_PREFS.ictaEveTime;
const lead = Number(src.hwLeadMins);
const pre = Number(src.ictaPreMins);
return {
enabled: src.enabled !== false,
hwLeadMins: Number.isFinite(lead) && lead >= 5 && lead <= 120 ? Math.round(lead) : DEFAULT_ALARM_PREFS.hwLeadMins,
ictaEveTime: ictaHm,
ictaPreMins: Number.isFinite(pre) && pre >= 5 && pre <= 120 ? Math.round(pre) : DEFAULT_ALARM_PREFS.ictaPreMins,
sound: src.sound !== false,
mutedKeys: src.mutedKeys && typeof src.mutedKeys === 'object' ? { ...src.mutedKeys } : {}
};
}
function setAlarmPrefs(patch = {}, deps = {}) {
const store = deps.store || getStore();
const next = { ...getAlarmPrefs({ store }), ...patch };
if (patch.mutedKeys) next.mutedKeys = { ...patch.mutedKeys };
try { safeStorage()?.setItem(LS_PREFS, JSON.stringify(next)); } catch (_) {}
try { store?.setSettings?.({ v10AlarmPrefs: next }); } catch (_) {}
return next;
}
function getCustomAlarms(deps = {}) {
const store = deps.store || getStore();
let raw = store?.settings?.()?.v10Alarms;
if (!Array.isArray(raw)) {
try {
const ls = safeStorage()?.getItem(LS_ALARMS);
if (ls) raw = JSON.parse(ls);
} catch (_) {}
}
if (!Array.isArray(raw)) return [];
return raw
.filter((a) => a && typeof a === 'object' && parseHm(a.time))
.map((a) => ({
id: String(a.id || ''),
time: parseHm(a.time).str,
label: String(a.label || 'Alarm').slice(0, 120),
enabled: a.enabled !== false,
days: Array.isArray(a.days) ? a.days.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6) : [],
subjectId: String(a.subjectId || ''),
kind: 'custom'
}));
}
function writeCustomAlarms(list, deps = {}) {
const store = deps.store || getStore();
const clean = (Array.isArray(list) ? list : []).slice(0, 60);
try { safeStorage()?.setItem(LS_ALARMS, JSON.stringify(clean)); } catch (_) {}
try { store?.setSettings?.({ v10Alarms: clean }); } catch (_) {}
return clean;
}
function saveCustomAlarm(input, deps = {}) {
const hm = parseHm(input?.time);
if (!hm) return null;
const list = getCustomAlarms(deps).slice();
const id = input.id ? String(input.id) : `alm_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
const entry = {
id,
time: hm.str,
label: String(input.label || 'Study Bell').trim().slice(0, 120) || 'Study Bell',
enabled: input.enabled !== false,
days: Array.isArray(input.days) ? [...new Set(input.days.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6))].sort() : [],
subjectId: String(input.subjectId || ''),
kind: 'custom'
};
const idx = list.findIndex((x) => x.id === id);
if (idx >= 0) list[idx] = entry;
else list.push(entry);
writeCustomAlarms(list, deps);
return entry;
}
function toggleCustomAlarm(id, enabled, deps = {}) {
const list = getCustomAlarms(deps).map((a) => (a.id === id ? { ...a, enabled: typeof enabled === 'boolean' ? enabled : !a.enabled } : a));
writeCustomAlarms(list, deps);
return list.find((a) => a.id === id) || null;
}
function deleteCustomAlarm(id, deps = {}) {
const next = getCustomAlarms(deps).filter((a) => a.id !== id);
writeCustomAlarms(next, deps);
return next;
}
function toggleSyncedAlarmMute(muteKey, muted, deps = {}) {
const prefs = getAlarmPrefs(deps);
const nextMuted = { ...prefs.mutedKeys };
const willMute = typeof muted === 'boolean' ? muted : !nextMuted[muteKey];
if (willMute) nextMuted[muteKey] = true;
else delete nextMuted[muteKey];
return setAlarmPrefs({ mutedKeys: nextMuted }, deps);
}
function isExamOrIctaTask(task) {
if (!task) return false;
const raw = task.raw || {};
const cat = String(raw.category || '').toLowerCase();
if (cat === 'exam' || cat === 'test' || cat === 'quiz' || cat === 'icta') return true;
const tags = Array.isArray(raw.tags) ? raw.tags.map((x) => String(x).toLowerCase()) : [];
if (tags.some((tg) => tg === 'exam' || tg === 'test' || tg === 'quiz' || tg === 'icta')) return true;
return EXAM_RE.test(String(task.title || ''));
}
function isHighPriorityTask(task) {
if (!task) return false;
const p = String(task.priority || '').toLowerCase();
const rp = String(task.raw?.priority || '').toLowerCase();
return p === 'high' || p === 'urgent' || rp === 'ui' || rp === 'high' || rp === 'urgent';
}
function addDaysLocal(dayKey, delta) {
const m = String(dayKey || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
if (!m) return '';
const dt = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]) + delta);
return formatDayKeyLocal(dt);
}
function diffDaysLocal(dayKeyA, dayKeyB) {
const ma = String(dayKeyA || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
const mb = String(dayKeyB || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
if (!ma || !mb) return 0;
const ua = Date.UTC(Number(ma[1]), Number(ma[2]) - 1, Number(ma[3]));
const ub = Date.UTC(Number(mb[1]), Number(mb[2]) - 1, Number(mb[3]));
return Math.round((ub - ua) / 86400000);
}
function computeSyncedAlarms(now = new Date(), deps = {}) {
const store = deps.store || getStore();
const u = deps.u || getU();
const prefs = getAlarmPrefs({ store });
if (!store || !prefs.enabled) return [];
const dt = now instanceof Date ? now : new Date(now);
const todayKey = formatDayKeyLocal(dt);
const tomorrowKey = addDaysLocal(todayKey, 1);
const nowHm = `${pad2(dt.getHours())}:${pad2(dt.getMinutes())}`;
const todayLessons = typeof store.lessonsFor === 'function' ? (store.lessonsFor(todayKey) || []) : [];
const tasks = getUnifiedTasks({ includeDone: false }, { store });
const findSubjectLessonToday = (subjectId) => {
if (!subjectId) return null;
for (const l of todayLessons) {
const lSid = l?.subjectId || l?.entry?.subjectId || '';
if (lSid === subjectId && parseHm(l.start || l.period?.start)) return l;
}
return null;
};
const subjNameOf = (task) => {
if (!task?.subjectId) return '';
return (store.subjectName?.(task.subjectId) || store.subjectById?.(task.subjectId)?.name || '').trim();
};
const out = [];
for (const task of tasks) {
if (!task || task.done) continue;
const exam = isExamOrIctaTask(task);
const high = isHighPriorityTask(task);
const due = task.dueDate || '';
const subj = subjNameOf(task);
const subjPrefix = subj ? `${subj} — ` : '';
if (due && due < todayKey) {
const daysOver = diffDaysLocal(due, todayKey);
if (daysOver >= 1 && daysOver <= 2) {
const muteKey = `overdue:${task.kind}:${task.id}`;
out.push({
id: muteKey,
muteKey,
category: 'overdue',
time: nowHm,
dayKey: todayKey,
dueDate: due,
daysOverdue: daysOver,
triggerAt: dt.getTime(),
title: `Overdue ${daysOver}d · ${subjPrefix}${task.title}`,
shortTitle: task.title,
meta: `Due ${due} (${daysOver}d overdue · gives up after 2d)`,
notes: String(task.raw?.notes || ''),
estMinutes: Number(task.estMinutes) || 25,
subjectName: subj,
room: '',
subjectId: task.subjectId || '',
leadMins: 0,
badgeText: `OVERDUE ${daysOver}D`,
enabled: !prefs.mutedKeys[muteKey],
taskRef: task,
kind: 'synced'
});
}
continue;
}
if (exam && due === tomorrowKey) {
const muteKey = `icta_eve:${task.kind}:${task.id}`;
const time = prefs.ictaEveTime;
out.push({
id: muteKey,
muteKey,
category: 'icta_eve',
time,
dayKey: todayKey,
triggerAt: timestampForDayHm(todayKey, time),
title: `Exam / ICTA Tomorrow · ${subjPrefix}${task.title}`,
shortTitle: task.title,
meta: `${subj ? subj + ' · ' : ''}Review tonight for tomorrow`,
room: '',
subjectId: task.subjectId || '',
leadMins: 0,
badgeText: 'ICTA TMRW',
enabled: !prefs.mutedKeys[muteKey],
taskRef: task,
kind: 'synced'
});
continue;
}
if (exam && due === todayKey) {
const lesson = findSubjectLessonToday(task.subjectId);
const lessonStart = parseHm(lesson?.start || lesson?.period?.start)?.str || '';
const time = lessonStart ? shiftHm(lessonStart, -prefs.ictaPreMins) : '07:30';
const room = (lesson?.room || lesson?.entry?.room || '').trim();
const muteKey = `icta_day:${task.kind}:${task.id}`;
out.push({
id: muteKey,
muteKey,
category: 'icta_day',
time,
dayKey: todayKey,
triggerAt: timestampForDayHm(todayKey, time),
title: `Exam / ICTA Today · ${subjPrefix}${task.title}${room ? ` · ${room}` : ''}`,
shortTitle: task.title,
meta: lessonStart
? `${prefs.ictaPreMins}m before ${lessonStart} class${room ? ' · Rm ' + room : ''}`
: 'Exam / ICTA readiness check',
room,
subjectId: task.subjectId || '',
leadMins: lessonStart ? prefs.ictaPreMins : 0,
badgeText: 'ICTA TODAY',
enabled: !prefs.mutedKeys[muteKey],
taskRef: task,
kind: 'synced'
});
continue;
}
if (due === todayKey) {
const lesson = findSubjectLessonToday(task.subjectId);
const lessonStart = parseHm(lesson?.start || lesson?.period?.start)?.str || '';
const explicitDueHm = parseHm(task.raw?.dueTime)?.str || '';
const room = (lesson?.room || lesson?.entry?.room || '').trim();
const muteKey = `handin:${task.kind}:${task.id}`;
let time;
let meta;
if (lessonStart) {
time = shiftHm(lessonStart, -prefs.hwLeadMins);
meta = `Hand in in ${prefs.hwLeadMins}m before ${lessonStart}${room ? ' · Rm ' + room : ''}`;
} else if (explicitDueHm) {
time = shiftHm(explicitDueHm, -prefs.hwLeadMins);
meta = `Hand in in ${prefs.hwLeadMins}m before ${explicitDueHm}`;
} else {
time = nowHm < '08:00' ? '08:00' : '19:30';
meta = 'Due today · Hand-in check';
}
out.push({
id: muteKey,
muteKey,
category: 'handin',
time,
dayKey: todayKey,
triggerAt: timestampForDayHm(todayKey, time),
title: `Hand in in ${prefs.hwLeadMins}m · ${subjPrefix}${task.title}${room ? ` · Rm ${room}` : ''}`,
shortTitle: task.title,
meta,
room,
subjectId: task.subjectId || '',
leadMins: prefs.hwLeadMins,
badgeText: room ? `RM ${room}` : `${prefs.hwLeadMins}M PRE`,
enabled: !prefs.mutedKeys[muteKey],
taskRef: task,
kind: 'synced'
});
continue;
}
if (high) {
const muteKey = `high:${task.kind}:${task.id}`;
const lesson = findSubjectLessonToday(task.subjectId);
const lessonStart = parseHm(lesson?.start || lesson?.period?.start)?.str || '';
if (due === tomorrowKey) {
const time = prefs.ictaEveTime;
out.push({
id: muteKey,
muteKey,
category: 'high',
time,
dayKey: todayKey,
triggerAt: timestampForDayHm(todayKey, time),
title: `Important Tomorrow · ${subjPrefix}${task.title}`,
shortTitle: task.title,
meta: 'High-priority check for tomorrow',
room: '',
subjectId: task.subjectId || '',
leadMins: 0,
badgeText: 'IMPORTANT',
enabled: !prefs.mutedKeys[muteKey],
taskRef: task,
kind: 'synced'
});
} else {
const room = (lesson?.room || lesson?.entry?.room || '').trim();
const time = lessonStart ? shiftHm(lessonStart, -prefs.hwLeadMins) : (nowHm < '08:00' ? '08:00' : '19:30');
out.push({
id: muteKey,
muteKey,
category: 'high',
time,
dayKey: todayKey,
triggerAt: timestampForDayHm(todayKey, time),
title: `Important · ${subjPrefix}${task.title}${room ? ` · Rm ${room}` : ''}`,
shortTitle: task.title,
meta: lessonStart ? `${prefs.hwLeadMins}m before ${lessonStart}${room ? ' · Rm ' + room : ''}` : 'Auto-armed priority alert',
room,
subjectId: task.subjectId || '',
leadMins: lessonStart ? prefs.hwLeadMins : 0,
badgeText: 'PRIORITY',
enabled: !prefs.mutedKeys[muteKey],
taskRef: task,
kind: 'synced'
});
}
}
}
out.sort((a, b) => (a.triggerAt || 0) - (b.triggerAt || 0));
return out;
}
function getAllArmedAlarms(now = new Date(), deps = {}) {
const dt = now instanceof Date ? now : new Date(now);
const todayKey = formatDayKeyLocal(dt);
const monIdx = (dt.getDay() + 6) % 7;
const synced = computeSyncedAlarms(dt, deps);
const custom = getCustomAlarms(deps).map((ca) => {
const matchesToday = ca.days.length === 0 || ca.days.includes(monIdx);
let triggerAt = timestampForDayHm(todayKey, ca.time);
let targetDay = todayKey;
if (!matchesToday || triggerAt < dt.getTime() - 60000) {
for (let d = 1; d <= 7; d++) {
const dKey = addDaysLocal(todayKey, d);
const w = (monIdx + d) % 7;
if (ca.days.length === 0 || ca.days.includes(w)) {
targetDay = dKey;
triggerAt = timestampForDayHm(dKey, ca.time);
break;
}
}
}
return {
...ca,
dayKey: targetDay,
triggerAt,
title: ca.label,
shortTitle: ca.label,
meta: ca.days.length ? `${ca.days.length}d repeat` : 'Once',
badgeText: 'CUSTOM'
};
});
return { synced, custom };
}
function getNextUpcomingAlarm(now = new Date(), deps = {}) {
const dt = now instanceof Date ? now : new Date(now);
const nowMs = dt.getTime();
const { synced, custom } = getAllArmedAlarms(dt, deps);
const all = [...synced, ...custom].filter((a) => a.enabled && Number.isFinite(a.triggerAt) && a.triggerAt >= nowMs - 60000);
if (!all.length) return null;
all.sort((a, b) => a.triggerAt - b.triggerAt);
const first = all[0];
const minsUntil = Math.max(0, Math.round((first.triggerAt - nowMs) / 60000));
return { ...first, minsUntil };
}
function checkDueAlarms(now = new Date(), deps = {}) {
const dt = now instanceof Date ? now : new Date(now);
const nowMs = dt.getTime();
const todayKey = formatDayKeyLocal(dt);
const monIdx = (dt.getDay() + 6) % 7;
const due = [];
const remainingSnoozes = [];
for (const sn of activeSnoozes) {
if (sn.triggerAt <= nowMs && nowMs - sn.triggerAt < 180000) {
const occ = `snooze:${sn.occurrenceKey}@${sn.snoozeSeq}`;
if (!firedKeys.has(occ)) {
firedKeys.add(occ);
due.push({ ...sn, occurrenceKey: occ, isSnoozed: true });
}
} else if (sn.triggerAt > nowMs) {
remainingSnoozes.push(sn);
}
}
activeSnoozes = remainingSnoozes;
const synced = computeSyncedAlarms(dt, deps);
for (const a of synced) {
if (!a.enabled) continue;
const occ = a.category === 'overdue'
? `${a.id}@${a.dayKey}`
: `${a.id}@${a.dayKey}@${a.time}`;
const inWindow = a.category === 'overdue' || (a.triggerAt <= nowMs && nowMs - a.triggerAt < 120000);
if (inWindow && !firedKeys.has(occ)) {
firedKeys.add(occ);
const item = { ...a, occurrenceKey: occ };
due.push(item);
pushNotification(item, { store: deps.store, now: dt });
}
}
const custom = getCustomAlarms(deps);
for (const ca of custom) {
if (!ca.enabled) continue;
const matchesToday = ca.days.length === 0 || ca.days.includes(monIdx);
if (!matchesToday) continue;
const trig = timestampForDayHm(todayKey, ca.time);
if (trig <= nowMs && nowMs - trig < 120000) {
const occ = `${ca.id}@${todayKey}@${ca.time}`;
if (!firedKeys.has(occ)) {
firedKeys.add(occ);
const item = { ...ca, title: ca.label, shortTitle: ca.label, dayKey: todayKey, triggerAt: trig, occurrenceKey: occ };
due.push(item);
pushNotification(item, { store: deps.store, now: dt });
}
}
}
return due;
}
function readRawNotifStore(key, lsKey, fallback, store) {
const st = store || getStore();
let raw = st?.settings?.()?.[key];
if (raw === undefined) {
try {
const s = safeStorage()?.getItem(lsKey);
if (s) raw = JSON.parse(s);
} catch (_) {}
}
return raw !== undefined ? raw : fallback;
}
function writeRawNotifStore(key, lsKey, val, store) {
const st = store || getStore();
try { safeStorage()?.setItem(lsKey, JSON.stringify(val)); } catch (_) {}
try {
if (st?.setSettings && JSON.stringify(st.settings?.()?.[key]) !== JSON.stringify(val)) {
st.setSettings({ [key]: val });
}
} catch (_) {}
}
function serializeNotif(entry, nowMs) {
const tRef = entry.taskRef;
const kind = String(entry.kind === 'synced' && tRef ? tRef.kind : (entry.taskKind || tRef?.kind || ''));
const taskId = String(tRef?.id || entry.taskId || '');
const taskKey = entry.taskKey || (kind && taskId ? `${kind}:${taskId}` : '');
const id = String(entry.id || (entry.category === 'overdue' && taskKey ? `overdue:${taskKey}` : entry.occurrenceKey || `ntf_${nowMs}`));
return {
id,
category: String(entry.category || 'custom'),
muteKey: String(entry.muteKey || (entry.category === 'overdue' && taskKey ? `overdue:${taskKey}` : '')),
taskKey,
taskKind: kind,
taskId,
occurrenceKey: String(entry.occurrenceKey || ''),
badgeText: String(entry.badgeText || (entry.category === 'overdue' ? 'OVERDUE' : 'BELL')),
title: String(entry.shortTitle || entry.title || 'Reminder').slice(0, 120),
fullTitle: String(entry.title || entry.shortTitle || '').slice(0, 160),
meta: String(entry.meta || '').slice(0, 180),
time: String(entry.time || ''),
dueDate: String(entry.dueDate || tRef?.dueDate || ''),
daysOverdue: Number(entry.daysOverdue) || 0,
estMinutes: Number(entry.estMinutes) || Number(tRef?.estMinutes) || 0,
subjectName: String(entry.subjectName || ''),
notes: String(entry.notes || tRef?.raw?.notes || '').slice(0, 300),
createdAt: Number(entry.createdAt) || nowMs
};
}
function getNotifications(deps = {}) {
const store = deps.store || getStore();
const prefs = getAlarmPrefs({ store });
const rawList = readRawNotifStore('v10Notifications', LS_NOTIFS, [], store);
const dismissed = readRawNotifStore('v10NotifDismissed', LS_NOTIF_DISMISSED, {}, store);
const list = Array.isArray(rawList) ? rawList : [];
const dMap = dismissed && typeof dismissed === 'object' ? dismissed : {};
const todayKey = formatDayKeyLocal(deps.now || new Date());
const openMap = new Map();
if (store) {
for (const tk of getUnifiedTasks({ includeDone: false }, { store })) {
openMap.set(`${tk.kind}:${tk.id}`, tk);
}
}
return list.filter((n) => {
if (!n || !n.id || dMap[n.id]) return false;
if (n.muteKey && prefs.mutedKeys[n.muteKey]) return false;
if (n.taskKey && store) {
const tk = openMap.get(n.taskKey);
if (!tk) return false;
if (n.category === 'overdue') {
const d = tk.dueDate ? diffDaysLocal(tk.dueDate, todayKey) : 0;
if (d < 1 || d > 2) return false;
}
}
return true;
}).slice(0, 50);
}
function getUnreadNotificationCount(deps = {}) {
return getNotifications(deps).length;
}
function pushNotification(entry, deps = {}) {
if (!entry) return null;
const store = deps.store || getStore();
const nowMs = (deps.now instanceof Date ? deps.now : new Date(deps.now || Date.now())).getTime();
const item = serializeNotif(entry, nowMs);
const dismissed = readRawNotifStore('v10NotifDismissed', LS_NOTIF_DISMISSED, {}, store);
const dMap = dismissed && typeof dismissed === 'object' ? dismissed : {};
const prefs = getAlarmPrefs({ store });
if (dMap[item.id] || (item.muteKey && prefs.mutedKeys[item.muteKey])) return null;
const rawList = readRawNotifStore('v10Notifications', LS_NOTIFS, [], store);
const cur = Array.isArray(rawList) ? rawList.slice() : [];
const idx = cur.findIndex((x) => x && x.id === item.id);
if (idx >= 0) {
const prev = cur[idx];
if (prev.title === item.title && prev.meta === item.meta && prev.daysOverdue === item.daysOverdue) return prev;
cur[idx] = { ...prev, ...item, createdAt: prev.createdAt || item.createdAt };
} else {
cur.unshift(item);
}
writeRawNotifStore('v10Notifications', LS_NOTIFS, cur.slice(0, 50), store);
return item;
}
function syncOverdueNotifications(now = new Date(), deps = {}) {
const store = deps.store || getStore();
if (!store) return [];
const dt = now instanceof Date ? now : new Date(now);
const synced = computeSyncedAlarms(dt, { store });
for (const a of synced) {
if (a.category === 'overdue' && a.enabled) pushNotification(a, { store, now: dt });
}
return getNotifications({ store, now: dt });
}
function dismissNotification(id, deps = {}) {
if (!id) return false;
const store = deps.store || getStore();
const dismissed = readRawNotifStore('v10NotifDismissed', LS_NOTIF_DISMISSED, {}, store);
const dMap = { ...(dismissed && typeof dismissed === 'object' ? dismissed : {}), [id]: true };
writeRawNotifStore('v10NotifDismissed', LS_NOTIF_DISMISSED, dMap, store);
const rawList = readRawNotifStore('v10Notifications', LS_NOTIFS, [], store);
const next = (Array.isArray(rawList) ? rawList : []).filter((n) => n && n.id !== id);
writeRawNotifStore('v10Notifications', LS_NOTIFS, next, store);
return true;
}
function clearAllNotifications(deps = {}) {
const store = deps.store || getStore();
const prevList = Array.isArray(readRawNotifStore('v10Notifications', LS_NOTIFS, [], store))
? readRawNotifStore('v10Notifications', LS_NOTIFS, [], store)
: [];
const prevDismissed = { ...(readRawNotifStore('v10NotifDismissed', LS_NOTIF_DISMISSED, {}, store) || {}) };
const active = getNotifications({ store, now: deps.now });
const nextDismissed = { ...prevDismissed };
for (const n of active) nextDismissed[n.id] = true;
writeRawNotifStore('v10NotifDismissed', LS_NOTIF_DISMISSED, nextDismissed, store);
writeRawNotifStore('v10Notifications', LS_NOTIFS, [], store);
return {
count: active.length,
undo: () => {
writeRawNotifStore('v10NotifDismissed', LS_NOTIF_DISMISSED, prevDismissed, store);
writeRawNotifStore('v10Notifications', LS_NOTIFS, prevList, store);
}
};
}
function ignoreAlarm(alarmOrNotif, deps = {}) {
if (!alarmOrNotif) return false;
const store = deps.store || getStore();
const taskKey = alarmOrNotif.taskKey || (alarmOrNotif.taskRef ? `${alarmOrNotif.taskRef.kind}:${alarmOrNotif.taskRef.id}` : '');
const muteKey = alarmOrNotif.muteKey || (taskKey ? `overdue:${taskKey}` : '');
if (muteKey) toggleSyncedAlarmMute(muteKey, true, { store });
if (alarmOrNotif.occurrenceKey) dismissAlarm(alarmOrNotif.occurrenceKey);
if (alarmOrNotif.id) dismissNotification(alarmOrNotif.id, { store });
if (muteKey && muteKey !== alarmOrNotif.id) dismissNotification(muteKey, { store });
if (taskKey) {
activeSnoozes = activeSnoozes.filter((s) => `${s.taskRef?.kind}:${s.taskRef?.id}` !== taskKey);
}
return true;
}
function completeNotificationTask(notif, deps = {}) {
if (!notif) return false;
const store = deps.store || getStore();
const kind = notif.taskKind || notif.taskRef?.kind;
const id = notif.taskId || notif.taskRef?.id;
if (!kind || !id) return false;
const ok = setTaskDone({ kind, id }, true, { store });
if (notif.id) dismissNotification(notif.id, { store });
if (notif.occurrenceKey) dismissAlarm(notif.occurrenceKey);
return ok;
}
function snoozeAlarm(alarm, mins = 5, now = new Date()) {
if (!alarm) return null;
const baseMs = (now instanceof Date ? now : new Date(now)).getTime();
const wake = baseMs + Math.max(1, Number(mins) || 5) * 60000;
const wakeDt = new Date(wake);
const seq = Date.now();
const entry = {
...alarm,
time: `${pad2(wakeDt.getHours())}:${pad2(wakeDt.getMinutes())}`,
triggerAt: wake,
snoozeSeq: seq
};
activeSnoozes.push(entry);
return entry;
}
function dismissAlarm(occurrenceKey) {
if (!occurrenceKey) return;
firedKeys.add(String(occurrenceKey));
activeSnoozes = activeSnoozes.filter((s) => s.occurrenceKey !== occurrenceKey);
}
function completeAlarmTask(alarm, deps = {}) {
if (!alarm?.taskRef) return false;
setTaskDone(alarm.taskRef, true, deps);
if (alarm.occurrenceKey) dismissAlarm(alarm.occurrenceKey);
if (alarm.id) dismissNotification(alarm.id, deps);
return true;
}
Object.defineProperty(__exp, "resetAlarmRuntime", { enumerable: true, get: () => resetAlarmRuntime });
Object.defineProperty(__exp, "pad2", { enumerable: true, get: () => pad2 });
Object.defineProperty(__exp, "parseHm", { enumerable: true, get: () => parseHm });
Object.defineProperty(__exp, "shiftHm", { enumerable: true, get: () => shiftHm });
Object.defineProperty(__exp, "formatDayKeyLocal", { enumerable: true, get: () => formatDayKeyLocal });
Object.defineProperty(__exp, "timestampForDayHm", { enumerable: true, get: () => timestampForDayHm });
Object.defineProperty(__exp, "getAlarmPrefs", { enumerable: true, get: () => getAlarmPrefs });
Object.defineProperty(__exp, "setAlarmPrefs", { enumerable: true, get: () => setAlarmPrefs });
Object.defineProperty(__exp, "getCustomAlarms", { enumerable: true, get: () => getCustomAlarms });
Object.defineProperty(__exp, "saveCustomAlarm", { enumerable: true, get: () => saveCustomAlarm });
Object.defineProperty(__exp, "toggleCustomAlarm", { enumerable: true, get: () => toggleCustomAlarm });
Object.defineProperty(__exp, "deleteCustomAlarm", { enumerable: true, get: () => deleteCustomAlarm });
Object.defineProperty(__exp, "toggleSyncedAlarmMute", { enumerable: true, get: () => toggleSyncedAlarmMute });
Object.defineProperty(__exp, "isExamOrIctaTask", { enumerable: true, get: () => isExamOrIctaTask });
Object.defineProperty(__exp, "isHighPriorityTask", { enumerable: true, get: () => isHighPriorityTask });
Object.defineProperty(__exp, "diffDaysLocal", { enumerable: true, get: () => diffDaysLocal });
Object.defineProperty(__exp, "computeSyncedAlarms", { enumerable: true, get: () => computeSyncedAlarms });
Object.defineProperty(__exp, "getAllArmedAlarms", { enumerable: true, get: () => getAllArmedAlarms });
Object.defineProperty(__exp, "getNextUpcomingAlarm", { enumerable: true, get: () => getNextUpcomingAlarm });
Object.defineProperty(__exp, "checkDueAlarms", { enumerable: true, get: () => checkDueAlarms });
Object.defineProperty(__exp, "getNotifications", { enumerable: true, get: () => getNotifications });
Object.defineProperty(__exp, "getUnreadNotificationCount", { enumerable: true, get: () => getUnreadNotificationCount });
Object.defineProperty(__exp, "pushNotification", { enumerable: true, get: () => pushNotification });
Object.defineProperty(__exp, "syncOverdueNotifications", { enumerable: true, get: () => syncOverdueNotifications });
Object.defineProperty(__exp, "dismissNotification", { enumerable: true, get: () => dismissNotification });
Object.defineProperty(__exp, "clearAllNotifications", { enumerable: true, get: () => clearAllNotifications });
Object.defineProperty(__exp, "ignoreAlarm", { enumerable: true, get: () => ignoreAlarm });
Object.defineProperty(__exp, "completeNotificationTask", { enumerable: true, get: () => completeNotificationTask });
Object.defineProperty(__exp, "snoozeAlarm", { enumerable: true, get: () => snoozeAlarm });
Object.defineProperty(__exp, "dismissAlarm", { enumerable: true, get: () => dismissAlarm });
Object.defineProperty(__exp, "completeAlarmTask", { enumerable: true, get: () => completeAlarmTask });
Object.defineProperty(__exp, "DEFAULT_ALARM_PREFS", { enumerable: true, get: () => DEFAULT_ALARM_PREFS });
});
__def("core/holidays.js", function(__req, __exp) {
const { getStore, getSync, getU } = __req("core/env.js");
function normalizeHolidayInput(entry = {}, u = getU()) {
const today = u?.today?.() || '2026-12-19';
const rawStart = String(entry.start || entry.startDate || entry.date || today).slice(0, 10);
const rawEnd = String(entry.end || entry.endDate || rawStart).slice(0, 10);
const start = u?.isValidDateKey?.(rawStart) ? rawStart : today;
let end = u?.isValidDateKey?.(rawEnd) ? rawEnd : start;
if (end < start) end = start;
return {
name: String(entry.name || 'Holiday').trim() || 'Holiday',
start,
end,
autoShift: entry.autoShift !== false,
spreadLoad: entry.spreadLoad !== false,
skipWeekends: entry.skipWeekends !== false
};
}
function getActiveHolidays(store = getStore()) {
if (!store?.all) return [];
return (store.all('holidays') || []).filter((h) => h && !h._del && (h.start || h.date));
}
function findHolidayOnDate(dateKey, holidays, u = getU()) {
if (!dateKey || !u?.isValidDateKey?.(dateKey)) return null;
const list = Array.isArray(holidays) ? holidays : [];
for (const h of list) {
if (!h || h._del) continue;
const start = String(h.start || h.startDate || h.date || '').slice(0, 10);
const end = String(h.end || h.endDate || start).slice(0, 10);
if (start && dateKey >= start && dateKey <= end) return h;
}
return null;
}
function isNonWorkingHolidayOrWeekend(dateKey, holidays, u = getU(), skipWeekends = true) {
if (findHolidayOnDate(dateKey, holidays, u)) return true;
if (skipWeekends && typeof u?.dayIndex === 'function') {
const dow = u.dayIndex(dateKey);
if (dow === 0 || dow === 6) return true;
}
return false;
}
function nextWorkingDayFrom(dateKey, holidays, u = getU(), skipWeekends = true) {
let cur = dateKey;
for (let i = 0; i < 120; i++) {
if (!isNonWorkingHolidayOrWeekend(cur, holidays, u, skipWeekends)) return cur;
cur = u.addDays(cur, 1);
}
return cur;
}
function collectDailyMinutesMap(store, excludeKey = '') {
const map = new Map();
if (!store?.all) return map;
for (const col of ['homework', 'todos']) {
for (const r of store.all(col) || []) {
if (!r || r._del || r.done || r.status === 'done' || !r.dueDate) continue;
if (excludeKey && `${col}:${r.id}` === excludeKey) continue;
const mins = Math.max(10, Number(r.estMinutes) || (col === 'todos' ? 20 : 30));
map.set(r.dueDate, (map.get(r.dueDate) || 0) + mins);
}
}
return map;
}
function resolveHolidaySafeDueDate(dueDate, opts = {}) {
const store = opts.store || getStore();
const u = opts.u || getU();
if (!dueDate || !store || !u?.isValidDateKey?.(dueDate)) {
return { dueDate: dueDate || '', shifted: false, holiday: null };
}
const holidays = opts.holidays || getActiveHolidays(store);
const hit = findHolidayOnDate(dueDate, holidays, u);
if (!hit || hit.autoShift === false) {
return { dueDate, shifted: false, holiday: null };
}
const skipWeekends = hit.skipWeekends !== false;
const spreadLoad = hit.spreadLoad !== false;
const baseCap = Math.max(90, Number(store.settings?.()?.dailyCapMins) || 120);
const manageableCap = Math.max(120, Math.round(baseCap * 1.25));
const est = Math.max(15, Number(opts.estMinutes) || Number(store.settings?.()?.defaultEstimate) || 30);
const loadMap = opts.loadMap || collectDailyMinutesMap(store, opts.excludeKey || '');
let candidate = nextWorkingDayFrom(u.addDays(hit.end || hit.start || dueDate, 1), holidays, u, skipWeekends);
if (spreadLoad) {
for (let step = 0; step < 14; step++) {
const existingLoad = loadMap.get(candidate) || 0;
if (existingLoad === 0 || existingLoad + est <= manageableCap) break;
candidate = nextWorkingDayFrom(u.addDays(candidate, 1), holidays, u, skipWeekends);
}
}
loadMap.set(candidate, (loadMap.get(candidate) || 0) + est);
return { dueDate: candidate, shifted: candidate !== dueDate, holiday: hit };
}
function applyHolidayDeadlineAdjustments(deps = {}) {
const store = deps.store || getStore();
const u = deps.u || getU();
if (!store?.all || !u?.isValidDateKey) {
return { shiftedCount: 0, shifts: [], undo: () => {} };
}
const holidays = getActiveHolidays(store).filter((h) => h.autoShift !== false);
if (!holidays.length) {
return { shiftedCount: 0, shifts: [], undo: () => {} };
}
const candidates = [];
const loadMap = new Map();
for (const col of ['homework', 'todos']) {
for (const r of store.all(col) || []) {
if (!r || r._del || r.done || r.status === 'done' || !r.dueDate) continue;
const hit = findHolidayOnDate(r.dueDate, holidays, u);
const mins = Math.max(10, Number(r.estMinutes) || (col === 'todos' ? 20 : 30));
if (hit && hit.autoShift !== false) {
candidates.push({ col, rec: r, hit, mins });
} else {
loadMap.set(r.dueDate, (loadMap.get(r.dueDate) || 0) + mins);
}
}
}
const priRank = (p) => {
const s = String(p || '').toLowerCase();
return (s === 'high' || s === 'ui' || s === 'u') ? 0 : (s === 'low' || s === 'nui' ? 2 : 1);
};
candidates.sort((a, b) => {
const dc = String(a.rec.dueDate).localeCompare(String(b.rec.dueDate));
if (dc !== 0) return dc;
return priRank(a.rec.priority) - priRank(b.rec.priority);
});
const shifts = [];
for (const item of candidates) {
const res = resolveHolidaySafeDueDate(item.rec.dueDate, {
store,
u,
holidays,
estMinutes: item.mins,
loadMap
});
if (res.shifted && res.dueDate && res.dueDate !== item.rec.dueDate) {
const prevDue = item.rec.dueDate;
const prevShiftedFrom = item.rec.holidayShiftedFrom || '';
store.patch(item.col, item.rec.id, {
dueDate: res.dueDate,
holidayShiftedFrom: prevShiftedFrom || prevDue
});
shifts.push({
col: item.col,
id: item.rec.id,
title: item.rec.title || '',
from: prevDue,
to: res.dueDate,
prevShiftedFrom,
holidayName: item.hit.name || 'Holiday'
});
}
}
if (shifts.length) {
for (const p of store.all('plans') || []) {
if (p && !p._del && p.autoAdaptive) store.remove('plans', p.id);
}
getSync()?.now?.();
}
return {
shiftedCount: shifts.length,
shifts,
undo: () => {
if (!shifts.length) return false;
for (const sh of shifts) {
store.patch(sh.col, sh.id, {
dueDate: sh.from,
holidayShiftedFrom: sh.prevShiftedFrom
});
}
getSync()?.now?.();
return true;
}
};
}
function registerHolidayWithAutoShift(entry, deps = {}) {
const store = deps.store || getStore();
const u = deps.u || getU();
const norm = normalizeHolidayInput(entry, u);
const created = store.add('holidays', {
...norm,
createdAt: new Date().toISOString()
});
const adjustment = norm.autoShift ? applyHolidayDeadlineAdjustments({ store, u }) : { shiftedCount: 0, shifts: [], undo: () => false };
getSync()?.now?.();
return {
holiday: created,
adjustment,
shiftedCount: adjustment.shiftedCount,
shifts: adjustment.shifts,
undo: adjustment.undo
};
}
globalThis.__VANIR_HOLIDAY_SAFE__ = resolveHolidaySafeDueDate;
Object.defineProperty(__exp, "normalizeHolidayInput", { enumerable: true, get: () => normalizeHolidayInput });
Object.defineProperty(__exp, "getActiveHolidays", { enumerable: true, get: () => getActiveHolidays });
Object.defineProperty(__exp, "findHolidayOnDate", { enumerable: true, get: () => findHolidayOnDate });
Object.defineProperty(__exp, "isNonWorkingHolidayOrWeekend", { enumerable: true, get: () => isNonWorkingHolidayOrWeekend });
Object.defineProperty(__exp, "nextWorkingDayFrom", { enumerable: true, get: () => nextWorkingDayFrom });
Object.defineProperty(__exp, "resolveHolidaySafeDueDate", { enumerable: true, get: () => resolveHolidaySafeDueDate });
Object.defineProperty(__exp, "applyHolidayDeadlineAdjustments", { enumerable: true, get: () => applyHolidayDeadlineAdjustments });
Object.defineProperty(__exp, "registerHolidayWithAutoShift", { enumerable: true, get: () => registerHolidayWithAutoShift });
});
__def("ui/holidays-modal.js", function(__req, __exp) {
const { clear, el } = __req("ui/dom.js");
const { isZh, t } = __req("core/i18n.js");
const { getStore, getU } = __req("core/env.js");
const { applyHolidayDeadlineAdjustments, findHolidayOnDate, getActiveHolidays, registerHolidayWithAutoShift } = __req("core/holidays.js");
const { openDialog } = __req("ui/dialog.js");
const { showToast } = __req("ui/toast.js");
const { recordFeatureInteraction } = __req("ui/contextual-tips.js");
function openHolidaysManagerModal(onChanged) {
const store = getStore();
const u = getU();
const zh = isZh();
const today = u?.today?.() || '2026-12-19';
const box = el('div', { className: 'stack', 'data-testid': 'holidays-manager-modal' });
let autoShiftOn = true;
let spreadLoadOn = true;
const draw = () => {
clear(box);
const list = getActiveHolidays(store);
const nameIn = el('input', {
type: 'text',
className: 'input',
placeholder: zh ? '假期名称（如：寒假、国庆假期）…' : 'Holiday name (e.g. Winter Break)…',
'data-testid': 'holiday-name-input',
style: { flex: '1 1 180px' }
});
const startIn = el('input', {
type: 'date',
className: 'input',
value: today,
'data-testid': 'holiday-start-input',
'aria-label': zh ? '开始日期' : 'Start date'
});
const endIn = el('input', {
type: 'date',
className: 'input',
value: today,
'data-testid': 'holiday-end-input',
'aria-label': zh ? '结束日期' : 'End date'
});
const mkToggleChip = (tid, active, label, onToggle) => el('button', {
type: 'button',
className: `chip${active ? ' is-active' : ''}`,
'data-testid': tid,
'aria-pressed': String(active),
text: `${active ? '✓ ' : ''}${label}`,
onClick: onToggle
});
const shiftChip = mkToggleChip(
'holiday-autoshift-toggle',
autoShiftOn,
zh ? '自动顺延假期内的截止日期' : 'Auto-shift deadlines off holiday',
() => { autoShiftOn = !autoShiftOn; draw(); }
);
const spreadChip = mkToggleChip(
'holiday-spread-toggle',
spreadLoadOn,
zh ? '均衡节后每日作业负荷' : 'Balance post-holiday workload',
() => { spreadLoadOn = !spreadLoadOn; draw(); }
);
const submitHoliday = () => {
const nm = nameIn.value.trim();
if (!nm) {
showToast(zh ? '请输入假期名称。' : 'Please enter a holiday name.', 'warn');
nameIn.focus?.();
return;
}
recordFeatureInteraction('holiday_register');
const { adjustment } = registerHolidayWithAutoShift({
name: nm,
start: startIn.value || today,
end: endIn.value || startIn.value || today,
autoShift: autoShiftOn,
spreadLoad: spreadLoadOn
}, { store, u });
draw();
onChanged?.();
if (adjustment.shiftedCount > 0) {
showToast(
zh
? `已登记「${nm}」，并自动顺延均衡了 ${adjustment.shiftedCount} 项假期截止任务。`
: `Added "${nm}" & shifted ${adjustment.shiftedCount} holiday deadline${adjustment.shiftedCount === 1 ? '' : 's'}.`,
'ok',
{
label: t('undo'),
onClick: () => {
adjustment.undo();
draw();
onChanged?.();
}
}
);
} else {
showToast(zh ? `已登记假期：${nm}` : `Holiday registered: ${nm}`, 'ok');
}
};
nameIn.addEventListener('keydown', (e) => {
if (e.key === 'Enter' && !e.isComposing) {
e.preventDefault();
submitHoliday();
}
});
box.appendChild(el('div', 'card card--pad stack',
el('div', 'row row--wrap', nameIn, startIn, endIn, el('button', {
type: 'button',
className: 'btn btn--sm btn--primary',
'data-testid': 'holiday-add-submit',
text: t('add'),
onClick: submitHoliday
})),
el('div', 'row row--wrap', shiftChip, spreadChip)
));
let colliding = 0;
for (const col of ['homework', 'todos']) {
for (const r of store.all(col) || []) {
if (!r || r._del || r.done || r.status === 'done' || !r.dueDate) continue;
if (findHolidayOnDate(r.dueDate, list, u)) colliding++;
}
}
if (list.length > 0) {
box.appendChild(el('div', 'row row--between row--wrap',
el('span', {
className: 'cmdk__meta',
'data-testid': 'holiday-collision-summary',
text: colliding > 0
? (zh ? `发现 ${colliding} 项未完成任务落在假期区间内` : `${colliding} open task${colliding === 1 ? '' : 's'} currently fall inside registered holidays`)
: (zh ? '所有未完成任务的截止日期均已避开假期' : 'All open task deadlines are clear of registered holidays')
}),
el('button', {
type: 'button',
className: 'btn btn--xs btn--soft',
'data-testid': 'holiday-rebalance-now-btn',
text: zh ? '立即顺延并均衡截止日期' : 'Shift & Balance Deadlines Now',
onClick: () => {
recordFeatureInteraction('holiday_register');
const res = applyHolidayDeadlineAdjustments({ store, u });
draw();
onChanged?.();
if (res.shiftedCount > 0) {
showToast(
zh ? `已自动顺延 ${res.shiftedCount} 项假期任务。` : `Shifted ${res.shiftedCount} holiday task${res.shiftedCount === 1 ? '' : 's'}.`,
'ok',
{ label: t('undo'), onClick: () => { res.undo(); draw(); onChanged?.(); } }
);
} else {
showToast(zh ? '无需调整，无任务落在假期内。' : 'No deadlines fall on registered holidays.', 'ok');
}
}
})
));
}
for (const h of list) {
const rangeStr = `${h.start || ''}${h.end && h.end !== h.start ? ` → ${h.end}` : ''}`;
box.appendChild(el('div', { className: 'subj-mgr-row', 'data-testid': 'holiday-item-row', style: { '--subj-col': '#7c5cff' } },
el('span', { className: 'subj-mgr-rail' }),
el('div', 'subj-mgr-main',
el('div', { className: 'row row--wrap', style: { gap: '8px' } },
el('strong', { text: h.name || 'Holiday' }),
el('span', { className: 'chip mono', text: rangeStr }),
h.autoShift !== false ? el('span', { className: 'chip chip--accent', text: zh ? '自动顺延' : 'Auto-shift' }) : null
),
el('button', {
type: 'button',
className: 'btn btn--xs btn--danger',
'data-testid': `holiday-del-${h.id}`,
text: t('delete'),
onClick: () => {
store.remove('holidays', h.id);
draw();
onChanged?.();
}
})
)
));
}
if (!list.length) {
box.appendChild(el('div', { className: 'cmdk__meta', text: zh ? '尚未登记学校假期。添加假期后，作业与待办截止日期将自动避开假期。' : 'No holidays registered yet. Add break dates above so task deadlines shift off holidays automatically.' }));
}
};
draw();
openDialog({
title: zh ? '学校假期与截止日期自动顺延' : 'School Holidays & Auto-Deadline Shift',
body: box,
size: 'md',
actions: [{ label: t('done'), kind: 'primary' }]
});
}
Object.defineProperty(__exp, "openHolidaysManagerModal", { enumerable: true, get: () => openHolidaysManagerModal });
});
__def("features/settings/settings-view.js", function(__req, __exp) {
const { clear, el } = __req("ui/dom.js");
const { isZh, setLang, t } = __req("core/i18n.js");
const { getStore, getSync, getU, withRelayUrl } = __req("core/env.js");
const { ACCENTS, AMBIENT_GLOW_MODES, NAV_STYLES, STARFIELD_MODES, THEMES, getAccentPref, getAmbientGlowPref, getCustomAccentHex, getDensityPref, getGlassPref, getNavStylePref, getScoreVeilPref, getStarfieldPref, getThemePref, setAccent, setAmbientGlowPref, setCustomAccent, setDensity, setGlassPref, setNavStyle, setScoreVeilPref, setStarfieldPref, setTheme } = __req("core/theme.js");
const { GLASS_TIERS } = __req("core/glass-tier.js");
const { listPresets, resolvePresetManifest } = __req("core/preset-manifest.js");
const { getServerCapabilities } = __req("engines/server-adapters.js");
const { getDurabilityStatus, linkLocalVaultFile, syncOpfsMirror } = __req("engines/vault-durability.js");
const { openDialog, confirmDialog } = __req("ui/dialog.js");
const { showToast } = __req("ui/toast.js");
const { startOnboardingLazy } = __req("ui/onboarding-shell.js");
const { getSoundPref, playUiTick, setSoundPref } = __req("core/audio.js");
const { getChunk } = __req("core/chunks.js");
const { ensureStudyLoaded } = __req("core/loader.js");
const { clearCrashSeals, formatDiagnosticSeal, getCrashSeals } = __req("core/crash-seal.js");
const { exportLandscapeIcs, importIcsTransactional } = __req("ics/ics.ts");
const { st: stTr } = __req("features/study/study-i18n.js");
const { buildVaultBackupBlob, clearAllAttachmentBlobs, formatFileSize, getAttachmentStorageQuota, importVaultBackupJson, requestPersistentAttachmentQuota } = __req("core/attachments.js");
const { resetHomeDeskDismissState } = __req("features/home/home-desk.js");
const { resetAlarmRuntime } = __req("core/alarms.js");
const { getContextualTipsPref, recordFeatureInteraction, resetContextualTipsState, setContextualTipsPref } = __req("ui/contextual-tips.js");
const { openHolidaysManagerModal } = __req("ui/holidays-modal.js");
const { getActiveHolidays } = __req("core/holidays.js");
const SUBJECT_DOT_PALETTE = [
'#ef4444', '#f97316', '#f59e0b', '#eab308', '#22c55e', '#10b981', '#14b8a6', '#06b6d4',
'#0ea5e9', '#3b82f6', '#5850ec', '#7c3aed', '#a855f7', '#d946ef', '#ec4899', '#64748b'
];
const RESET_LS_KEYS = [
'landscape.home_desk_dismiss.v1',
'landscape.login_count.v1',
'landscape.flux_mode.v1',
'vanir.feature_interactions.v1',
'vanir.tips_dismissed.v1',
'vanir.tips_enabled.v1',
'vanir.custom_accent.v1',
'vanir.starfield.v1',
'vanir.ambient_glow.v1',
'sp.v10.alarms',
'sp.v10.alarmPrefs',
'sp.v10.notifs',
'sp.v10.notifDismissed',
'sp.v10.valley_season',
'sp.v10.quest_bonus',
'sp.v10.valley_salt',
'sp.v10.instant_notes.v1',
'sp.v10.quickcap_learned',
'sp.v10.onboarded',
'sp.v10.identity_done',
'sp_notes_mode',
'sp.v10.usage_log.v1',
'sp.v10.usage_outbox.v1',
'sp.v10.crash_seal.v1'
];
async function resetAllLocalData(storeOverride) {
const store = storeOverride || getStore();
store?.snapshot?.('pre-reset');
store?.wipe?.();
for (const k of RESET_LS_KEYS) {
try { globalThis.localStorage?.removeItem?.(k); } catch (_) {}
}
resetHomeDeskDismissState(true);
resetAlarmRuntime();
clearCrashSeals();
getChunk('notes')?.resetInstantNotes?.();
globalThis.document?.documentElement?.removeAttribute?.('data-flux');
await clearAllAttachmentBlobs().catch(() => {});
return true;
}
function openSubjectsManager(onDone) {
const store = getStore();
const u = getU();
const wrap = el('div', 'stack');
let expandedSubjId = '';
const draw = () => {
clear(wrap);
const zh = isZh();
const nameInp = el('input', {
type: 'text',
className: 'input',
placeholder: zh ? '新增科目名称…' : 'New subject name…'
});
const addSubj = () => {
const n = nameInp.value.trim();
if (!n) return;
store.addSubject({ name: n, color: u.colorFor(n) });
draw();
};
nameInp.addEventListener('keydown', (e) => {
if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); addSubj(); }
});
wrap.appendChild(el('div', 'row',
nameInp,
el('button', {
type: 'button',
className: 'btn btn--sm btn--primary',
text: t('add'),
onClick: addSubj
})
));
for (const s of store.all('subjects')) {
if (s._del) continue;
const curHex = /^#[0-9a-f]{6}$/i.test(s.color || '') ? s.color : '#5850ec';
const applySubjectColor = (hex) => {
recordFeatureInteraction('subject_color_customize');
store.patch('subjects', s.id, { color: hex });
getSync()?.now?.();
draw();
onDone?.();
};
const colIn = el('input', {
type: 'color',
className: 'sr-only',
'data-testid': 'subj-mgr-color-input',
'data-subject-id': s.id,
value: curHex,
'aria-label': `${store.subjectName(s.id)} color`
});
colIn.addEventListener('change', () => applySubjectColor(colIn.value));
const isOpen = expandedSubjId === s.id;
const dotBtn = el('button', {
type: 'button',
className: 'subj-color-dot',
'data-testid': 'subj-mgr-color-dot',
'data-subject-id': s.id,
'aria-label': zh ? `修改 ${store.subjectName(s.id)} 颜色` : `Change ${store.subjectName(s.id)} color`,
'aria-expanded': String(isOpen),
title: zh ? '点击选择科目圆点颜色' : 'Click to choose subject color',
style: { '--subj-col': curHex, background: curHex },
onClick: () => {
expandedSubjId = isOpen ? '' : s.id;
draw();
}
});
const paletteRow = isOpen
? el('div', { className: 'subj-dot-palette', 'data-testid': 'subj-mgr-dot-palette' },
...SUBJECT_DOT_PALETTE.map((hex) => el('button', {
type: 'button',
className: `subj-swatch-dot${curHex.toLowerCase() === hex ? ' is-active' : ''}`,
'data-testid': 'subj-mgr-swatch-dot',
'data-color': hex,
'aria-label': hex,
style: { background: hex, color: hex },
onClick: () => applySubjectColor(hex)
})),
el('label', {
className: 'subj-custom-dot',
title: zh ? '自定义任意颜色' : 'Custom spectrum color'
}, colIn)
)
: el('span', { className: 'sr-only' }, colIn);
wrap.appendChild(el('div', {
className: 'subj-mgr-row',
'data-testid': 'subj-mgr-item',
style: { '--subj-col': curHex }
},
el('span', { className: 'subj-mgr-rail', 'data-testid': 'subj-mgr-rail' }),
el('div', 'subj-mgr-main',
el('div', { className: 'row', style: { gap: '10px', minWidth: 0 } },
dotBtn,
el('strong', { text: store.subjectName(s.id), style: { overflowWrap: 'anywhere' } }),
s.archived ? el('span', { className: 'chip', text: zh ? '已归档' : 'Archived' }) : null
),
el('div', 'row',
el('button', {
type: 'button',
className: 'btn btn--xs btn--ghost',
text: s.archived ? (zh ? '恢复' : 'Restore') : (zh ? '归档' : 'Archive'),
onClick: () => { store.patch('subjects', s.id, { archived: !s.archived }); draw(); }
}),
el('button', {
type: 'button',
className: 'btn btn--xs btn--danger',
text: t('delete'),
onClick: () => { store.deleteSubject(s.id); draw(); }
})
)
),
paletteRow));
}
};
draw();
openDialog({
title: stTr('set_subjects'),
body: wrap,
size: 'md',
actions: [{ label: t('done'), kind: 'primary', onClick: () => onDone?.() }]
});
}
function makeInPlaceSeg({ testId = '', fill = false, options, value, onSelect }) {
let cur = value;
const btns = new Map();
const seg = el('div', {
className: `seg${fill ? ' seg--fill' : ''}`,
role: 'tablist',
...(testId ? { 'data-testid': testId } : {})
});
const setActiveValue = (nextVal) => {
cur = nextVal;
for (const [val, b] of btns.entries()) {
const act = val === cur;
b.classList.toggle('is-active', act);
b.setAttribute('aria-selected', String(act));
}
};
for (const [val, label, btnTid] of options) {
const act = val === cur;
const btn = el('button', {
type: 'button',
role: 'tab',
'aria-selected': String(act),
className: `seg__btn${act ? ' is-active' : ''}`,
...(btnTid ? { 'data-testid': btnTid } : {}),
text: label,
onClick: () => {
if (cur === val) return;
const prevBox = seg.querySelector('.seg__btn.is-active')
? (() => {
const a = seg.querySelector('.seg__btn.is-active');
const sr = seg.getBoundingClientRect?.();
const br = a?.getBoundingClientRect?.();
return (sr && br && sr.width > 0)
? { x: br.left - sr.left, y: br.top - sr.top, w: br.width, h: br.height }
: null;
})()
: null;
setActiveValue(val);
onSelect?.(val, setActiveValue);
globalThis.__VANIR_GLASS_FX__?.syncSegGlider?.(seg, prevBox);
}
});
btns.set(val, btn);
seg.appendChild(btn);
}
return { el: seg, setValue: setActiveValue };
}
function renderSettingsView(onGlobalRefresh, ctx = {}) {
const store = getStore();
const s = store.settings();
const root = el('div', 'stack');
let hashSub = '';
try {
const h = String(globalThis.location?.hash || '');
const m = /^#settings\/([a-z0-9_-]+)/i.exec(h);
if (m) hashSub = m[1].toLowerCase();
} catch (_) {}
const rawSub = String(ctx?.sub || hashSub || '').toLowerCase();
let activeTab = rawSub === 'appearance' ? 'general'
: (['general', 'grading', 'sync', 'data', 'about'].includes(rawSub) ? rawSub : 'general');
const syncChromeOnly = () => {
if (typeof ctx?.refreshChrome === 'function') ctx.refreshChrome();
};
const panelGeneral = el('div', { className: 'stack', role: 'tabpanel', 'data-testid': 'settings-panel-general' });
const panelGrading = el('div', { className: 'stack', role: 'tabpanel', 'data-testid': 'settings-panel-grading' });
const panelSync = el('div', { className: 'stack', role: 'tabpanel', 'data-testid': 'settings-panel-sync' });
const panelData = el('div', { className: 'stack', role: 'tabpanel', 'data-testid': 'settings-panel-data' });
const panelAbout = el('div', { className: 'stack', role: 'tabpanel', 'data-testid': 'settings-panel-about' });
const panels = { general: panelGeneral, grading: panelGrading, sync: panelSync, data: panelData, about: panelAbout };
const tabMeta = [
['general', isZh() ? '通用与外观' : 'General', isZh() ? '通用' : 'General'],
['grading', isZh() ? '科目与评分' : 'Subjects & Grading', isZh() ? '评分' : 'Grading'],
['sync', isZh() ? '同步与备份' : 'Sync & Backup', isZh() ? '同步' : 'Sync'],
['data', isZh() ? '数据与耐久' : 'Data & Durability', isZh() ? '数据' : 'Data'],
['about', isZh() ? '关于' : 'About', isZh() ? '关于' : 'About']
];
const tabBtns = {};
const tabBar = el('div', { className: 'seg seg--fill', role: 'tablist', 'data-testid': 'settings-tablist', style: { overflowX: 'auto' } });
const applyActiveTab = (nextId, pushHash = false) => {
const prevBtn = tabBar.querySelector('.seg__btn.is-active');
const prevBox = (() => {
const sr = tabBar.getBoundingClientRect?.();
const br = prevBtn?.getBoundingClientRect?.();
return (sr && br && sr.width > 0) ? { x: br.left - sr.left, y: br.top - sr.top, w: br.width, h: br.height } : null;
})();
activeTab = panels[nextId] ? nextId : 'general';
ctx?.setSub?.(activeTab);
Object.keys(panels).forEach((k) => {
panels[k].hidden = (k !== activeTab);
const b = tabBtns[k];
if (b) {
b.classList.toggle('is-active', k === activeTab);
b.setAttribute('aria-selected', String(k === activeTab));
}
});
globalThis.__VANIR_GLASS_FX__?.syncSegGlider?.(tabBar, prevBox);
if (pushHash && globalThis.history?.replaceState) {
try { globalThis.history.replaceState(null, '', `#settings/${activeTab}`); } catch (_) {}
}
};
tabMeta.forEach(([id, longLabel, shortLabel]) => {
const b = el('button', {
type: 'button',
role: 'tab',
className: `seg__btn${id === activeTab ? ' is-active' : ''}`,
'data-testid': `settings-tab-${id}`,
'aria-selected': String(id === activeTab),
onClick: () => applyActiveTab(id, true)
},
el('span', { className: 'tab__long', text: longLabel }),
el('span', { className: 'tab__short', text: shortLabel }));
tabBtns[id] = b;
tabBar.appendChild(b);
});
root.appendChild(tabBar);
root.appendChild(panelGeneral);
root.appendChild(panelGrading);
root.appendChild(panelSync);
root.appendChild(panelData);
root.appendChild(panelAbout);
const themeSeg = makeInPlaceSeg({
testId: 'settings-theme-seg',
options: THEMES.map((th) => [th, t(`theme_${th}`) || th, `settings-theme-${th}`]),
value: getThemePref(),
onSelect: (th) => {
setTheme(th);
playUiTick();
syncChromeOnly();
}
}).el;
const glassSeg = makeInPlaceSeg({
testId: 'glass-tier-seg',
options: GLASS_TIERS.map((g) => [g, t(`glass_${g}`), `glass-tier-${g}`]),
value: getGlassPref(),
onSelect: (g) => {
setGlassPref(g);
playUiTick();
syncChromeOnly();
}
}).el;
const starLabels = {
dense: isZh() ? '繁星深空' : 'Dense Cosmos',
subtle: isZh() ? '微光星尘' : 'Subtle',
off: isZh() ? '关闭' : 'Off'
};
const starfieldSeg = makeInPlaceSeg({
testId: 'settings-starfield-seg',
options: STARFIELD_MODES.map((m) => [m, starLabels[m] || m, `settings-starfield-${m}`]),
value: getStarfieldPref(),
onSelect: (m) => {
setStarfieldPref(m);
playUiTick();
}
}).el;
const glowLabels = {
rich: isZh() ? '绚丽星云' : 'Rich',
balanced: isZh() ? '均衡' : 'Balanced',
minimal: isZh() ? '极简' : 'Minimal'
};
const glowSeg = makeInPlaceSeg({
testId: 'settings-ambient-glow-seg',
options: AMBIENT_GLOW_MODES.map((m) => [m, glowLabels[m] || m, `settings-glow-${m}`]),
value: getAmbientGlowPref(),
onSelect: (m) => {
setAmbientGlowPref(m);
playUiTick();
}
}).el;
const navSeg = makeInPlaceSeg({
testId: 'settings-nav-style',
options: NAV_STYLES.map((ns) => [
ns,
ns === 'float' ? (isZh() ? '悬浮栏' : 'Floating') : (isZh() ? '图标轨' : 'Rail'),
`settings-nav-${ns}`
]),
value: getNavStylePref(),
onSelect: (ns) => {
setNavStyle(ns);
playUiTick();
syncChromeOnly();
}
}).el;
const denCtrl = makeInPlaceSeg({
testId: 'settings-density-seg',
options: [['comfortable', t('density_comfortable')], ['compact', t('density_compact')]],
value: getDensityPref(),
onSelect: (d) => {
setDensity(d);
playUiTick();
}
});
const sfxSeg = makeInPlaceSeg({
testId: 'sfx-toggle',
options: [[true, isZh() ? '开启' : 'On'], [false, isZh() ? '关闭' : 'Off']],
value: getSoundPref(),
onSelect: (flag) => {
setSoundPref(flag);
if (flag) playUiTick();
}
}).el;
const tipsCtrl = makeInPlaceSeg({
testId: 'settings-tips-seg',
options: [[true, isZh() ? '开启' : 'On'], [false, isZh() ? '关闭' : 'Off']],
value: getContextualTipsPref(),
onSelect: (flag) => {
setContextualTipsPref(flag);
playUiTick();
}
});
const accWrap = el('div', { className: 'stack', style: { gap: '8px', alignItems: 'flex-end' } });
const accChipsRow = el('div', { className: 'chips', 'data-testid': 'settings-accent-grid', style: { justifyContent: 'flex-end' } });
const customHexInit = getCustomAccentHex();
const customColorInput = el('input', {
type: 'color',
className: 'sr-only',
'data-testid': 'settings-custom-accent-picker',
value: customHexInit
});
const customHexInput = el('input', {
type: 'text',
className: 'input mono',
'data-testid': 'settings-custom-accent-hex',
value: customHexInit,
maxLength: 7,
placeholder: '#6366f1',
'aria-label': isZh() ? '自定义主题色十六进制' : 'Custom accent hex color',
style: { width: '96px', minHeight: '30px', padding: '2px 8px', fontSize: '12px' }
});
const customPreviewDot = el('span', {
className: 'subj-color-dot',
style: { '--subj-col': customHexInit, background: customHexInit }
});
const customEditorRow = el('div', {
className: 'row row--wrap',
'data-testid': 'settings-custom-accent-row',
hidden: getAccentPref() !== 'custom',
style: { gap: '8px' }
},
customPreviewDot,
el('label', { className: 'subj-custom-dot', title: isZh() ? '打开调色盘' : 'Open spectrum picker' }, customColorInput),
customHexInput
);
const accChipBtns = new Map();
const syncAccentButtons = () => {
const cur = getAccentPref();
for (const [id, b] of accChipBtns.entries()) {
b.classList.toggle('is-active', id === cur);
}
customEditorRow.hidden = (cur !== 'custom');
};
for (const a of ACCENTS) {
const btn = el('button', {
type: 'button',
className: `chip${getAccentPref() === a.id ? ' is-active' : ''}`,
'data-testid': `settings-accent-${a.id}`,
onClick: () => {
setAccent(a.id);
playUiTick();
syncAccentButtons();
syncChromeOnly();
}
},
el('span', { className: 'taskrow__dot', style: { background: a.hex, '--subj-col': a.hex } }),
el('span', { text: isZh() ? a.zh : a.en }));
accChipBtns.set(a.id, btn);
accChipsRow.appendChild(btn);
}
const customChipBtn = el('button', {
type: 'button',
className: `chip${getAccentPref() === 'custom' ? ' is-active' : ''}`,
'data-testid': 'settings-custom-accent-btn',
onClick: () => {
setCustomAccent(customHexInput.value || getCustomAccentHex());
playUiTick();
syncAccentButtons();
syncChromeOnly();
}
},
el('span', { className: 'subj-custom-dot', style: { width: '12px', height: '12px', borderWidth: '1px' } }),
el('span', { text: isZh() ? '自定义配色' : 'Custom' }));
accChipBtns.set('custom', customChipBtn);
accChipsRow.appendChild(customChipBtn);
const applyCustomHexLive = (rawHex) => {
const clean = /^#?[0-9a-f]{6}$/i.test(String(rawHex || '').trim())
? `#${String(rawHex).trim().replace(/^#/, '').toLowerCase()}`
: null;
if (!clean) return;
customColorInput.value = clean;
customHexInput.value = clean;
customPreviewDot.style.setProperty('--subj-col', clean);
customPreviewDot.style.background = clean;
setCustomAccent(clean);
syncAccentButtons();
syncChromeOnly();
};
customColorInput.addEventListener('input', () => applyCustomHexLive(customColorInput.value));
customColorInput.addEventListener('change', () => applyCustomHexLive(customColorInput.value));
customHexInput.addEventListener('change', () => applyCustomHexLive(customHexInput.value));
customHexInput.addEventListener('keydown', (e) => {
if (e.key === 'Enter') { e.preventDefault(); applyCustomHexLive(customHexInput.value); }
});
accWrap.appendChild(accChipsRow);
accWrap.appendChild(customEditorRow);
const langSeg = el('div', { className: 'seg', role: 'tablist' }, ...[['en', 'English'], ['zh', '中文']].map(([code, label]) => el('button', {
type: 'button',
role: 'tab',
'aria-selected': String((s.lang || 'en') === code),
className: `seg__btn${(s.lang || 'en') === code ? ' is-active' : ''}`,
text: label,
onClick: () => {
ctx?.setSub?.(activeTab);
store.setSettings({ lang: code });
setLang(code);
onGlobalRefresh?.();
}
})));
const nameInp = el('input', {
type: 'text',
className: 'input',
'data-testid': 'settings-display-name',
value: s.displayName || '',
placeholder: isZh() ? '你的称呼…' : 'Your name…'
});
nameInp.style.maxWidth = '170px';
nameInp.addEventListener('change', () => {
store.setSettings({ displayName: nameInp.value.trim().slice(0, 40) });
syncChromeOnly();
});
panelGeneral.appendChild(el('div', 'card',
el('div', 'card__head', el('div', 'card__title', el('span', { text: stTr('set_appearance') }))),
el('div', 'card__body',
el('div', 'kv-row',
el('span', { text: stTr('set_display_name') }),
el('div', 'row row--wrap',
nameInp,
el('button', {
type: 'button',
className: 'btn btn--xs btn--ghost',
'data-testid': 'settings-forget-name-btn',
text: isZh() ? '清除称呼' : 'Clear Name',
onClick: () => {
store.setSettings({ displayName: '', anonymousAgency: true });
nameInp.value = '';
showToast(isZh() ? '已清除称呼。' : 'Name cleared.', 'ok');
syncChromeOnly();
}
})
)
),
el('div', 'kv-row', el('span', { text: t('set_theme') }), themeSeg),
el('div', 'kv-row', el('span', { text: stTr('set_accent') }), accWrap),
el('div', 'kv-row', el('span', { text: isZh() ? '星空背景密度' : 'Starfield Backdrop' }), starfieldSeg),
el('div', 'kv-row', el('span', { text: isZh() ? '星云环境光晕' : 'Ambient Nebula Glow' }), glowSeg),
el('div', 'kv-row', el('span', { text: t('set_glass') }), glassSeg),
el('div', 'kv-row', el('span', { text: isZh() ? '导航形态' : 'Navigation Style' }), navSeg),
el('div', 'kv-row', el('span', { text: stTr('set_density') }), denCtrl.el),
el('div', 'kv-row', el('span', { text: stTr('set_sfx') }), sfxSeg),
el('div', 'kv-row',
el('span', { text: isZh() ? '情境功能提示' : 'Contextual Feature Tips' }),
el('div', 'row row--wrap',
tipsCtrl.el,
el('button', {
type: 'button',
className: 'btn btn--xs btn--ghost',
'data-testid': 'settings-reset-tips-btn',
text: isZh() ? '重置提示' : 'Reset Tips',
onClick: () => {
resetContextualTipsState();
tipsCtrl.setValue(true);
showToast(isZh() ? '已恢复所有功能提示。' : 'Contextual tips reset.', 'ok');
}
})
)
),
(() => {
const isMac = /Mac/i.test(String(globalThis.navigator?.platform || globalThis.navigator?.userAgent || ''));
const defAcc = isMac ? 'Alt+Space' : 'CmdOrCtrl+Shift+Space';
const scSel = el('select', {
className: 'select',
'data-testid': 'quickcap-shortcut-select',
value: s.quickCaptureShortcut !== undefined ? s.quickCaptureShortcut : defAcc
},
el('option', { value: 'CmdOrCtrl+Shift+Space', text: isMac ? '⌘⇧Space (Cmd+Shift+Space)' : (isZh() ? 'Ctrl+Shift+Space (Windows 默认)' : 'Ctrl+Shift+Space (Default)') }),
el('option', { value: 'Alt+Space', text: isMac ? (isZh() ? '⌥Space (默认 · macOS 推荐)' : '⌥Space (Alt+Space Default)') : 'Alt+Space' }),
el('option', { value: 'Ctrl+Space', text: isMac ? '⌃Space (Ctrl+Space)' : 'Ctrl+Space' }),
el('option', { value: '', text: isZh() ? '已禁用' : 'Disabled' })
);
const scMsg = el('span', { className: 'chip', text: isZh() ? '快捷键已被占用，请更换' : 'Shortcut conflict detected' });
scMsg.hidden = true;
if (globalThis.__TAURI_INTERNALS__?.invoke) {
globalThis.__TAURI_INTERNALS__.invoke('get_quick_capture_shortcut_status', {}).then((stSc) => {
if (stSc?.conflict) scMsg.hidden = false;
}).catch(() => {});
}
scSel.addEventListener('change', async () => {
const acc = scSel.value;
store.setSettings({ quickCaptureShortcut: acc });
if (globalThis.__TAURI_INTERNALS__?.invoke) {
try {
const stSc = await globalThis.__TAURI_INTERNALS__.invoke('configure_quick_capture_shortcut', {
accelerator: acc || null
});
scMsg.hidden = !stSc?.conflict;
if (stSc?.conflict) showToast(scMsg.textContent, 'warn');
else showToast(t('toast_saved'), 'ok');
} catch (_) {}
}
});
return el('div', 'kv-row',
el('span', { text: isZh() ? '全局速记快捷键' : 'Global Quick-Capture Hotkey' }),
el('div', 'row row--wrap', scSel, scMsg)
);
})(),
el('div', 'kv-row',
el('span', { text: stTr('set_replay_guide') }),
el('button', {
type: 'button',
className: 'btn btn--sm btn--soft',
'data-testid': 'replay-onboarding-btn',
text: stTr('replay_guide_btn'),
onClick: () => startOnboardingLazy({
force: true,
navigate: (v) => { globalThis.location.hash = `#${v}`; },
refresh: onGlobalRefresh
})
})
),
el('div', 'kv-row', el('span', { text: stTr('set_lang') }), langSeg)
)
));
const capInp = el('input', { type: 'number', className: 'input', min: 30, max: 360, step: 15, value: s.dailyCapMins || 90 });
capInp.style.maxWidth = '110px';
capInp.addEventListener('change', () => store.setSettings({ dailyCapMins: Number(capInp.value) || 90 }));
const estInp = el('input', { type: 'number', className: 'input', min: 5, max: 240, step: 5, value: s.defaultEstimate || 30 });
estInp.style.maxWidth = '110px';
estInp.addEventListener('change', () => store.setSettings({ defaultEstimate: Number(estInp.value) || 30 }));
const cutInp = el('input', { type: 'date', className: 'input', value: s.cutoff || '' });
cutInp.style.maxWidth = '160px';
cutInp.addEventListener('change', () => store.setSettings({ cutoff: cutInp.value }));
const methodSeg = makeInPlaceSeg({
testId: 'settings-method-seg',
options: [['mean', isZh() ? '算术平均' : 'Mean'], ['weighted', isZh() ? '加权平均' : 'Weighted']],
value: s.method || 'mean',
onSelect: (m) => {
store.setSettings({ method: m });
playUiTick();
}
}).el;
const gpaPresetBtns = new Map();
let curGpaPreset = s.gpaPreset || '';
const syncGpaPresetBtns = () => {
for (const [pid, b] of gpaPresetBtns.entries()) {
b.className = `btn btn--xs${curGpaPreset === pid ? ' btn--primary' : ' btn--soft'}`;
}
};
panelGrading.appendChild(el('div', 'card',
el('div', 'card__head', el('div', 'card__title', el('span', { text: isZh() ? 'GPA 方案预设' : 'GPA Preset Picker' }))),
el('div', { className: 'card__body' },
el('div', { className: 'row row--wrap', 'data-testid': 'preset-picker-gpa' },
...listPresets('gpa').map((p) => {
const resolved = resolvePresetManifest(p.id, null, { schemaVersion: 2 });
const act = curGpaPreset === p.id;
const btn = el('button', {
type: 'button',
className: `btn btn--xs${act ? ' btn--primary' : ' btn--soft'}`,
'data-testid': `preset-gpa-${p.id}`,
text: `${isZh() ? (p.labelZh || p.label || p.id) : (p.label || p.id)} (${resolved?.params?.scale || 'custom'})`,
onClick: () => {
curGpaPreset = p.id;
store.setSettings({ gpaPreset: p.id });
syncGpaPresetBtns();
showToast(isZh() ? `已切换 GPA 方案：${p.labelZh || p.label || p.id}` : `GPA preset: ${p.label || p.id}`, 'ok');
}
});
gpaPresetBtns.set(p.id, btn);
return btn;
})
)
)
));
const veilSeg = makeInPlaceSeg({
testId: 'settings-score-veil-seg',
options: [['visible', isZh() ? '显示' : 'Visible'], ['veiled', isZh() ? '隐藏遮蔽' : 'Hidden']],
value: getScoreVeilPref() ? 'veiled' : 'visible',
onSelect: (mode) => {
setScoreVeilPref(mode === 'veiled');
playUiTick();
}
}).el;
const foresightSeg = makeInPlaceSeg({
testId: 'settings-foresight-seg',
options: [7, 14, 30].map((d) => [d, `${d}d`]),
value: Number(s.foresightHorizonDays) || 14,
onSelect: (d) => {
store.setSettings({ foresightHorizonDays: d });
playUiTick();
}
}).el;
const holCountBadge = el('span', {
className: 'chip mono',
text: String(getActiveHolidays(store).length)
});
panelGrading.appendChild(el('div', 'card',
el('div', 'card__head', el('div', 'card__title', el('span', { text: stTr('set_academic') }))),
el('div', 'card__body',
el('div', 'kv-row', el('span', { text: stTr('set_daily_cap') }), capInp),
el('div', 'kv-row', el('span', { text: stTr('set_def_est') }), estInp),
el('div', 'kv-row', el('span', { text: stTr('set_cutoff') }), cutInp),
el('div', 'kv-row', el('span', { text: stTr('set_method') }), methodSeg),
el('div', 'kv-row',
el('span', { text: isZh() ? '成绩与 GPA 隐私遮蔽' : 'Hide Scores & GPA (Privacy Veil)' }),
veilSeg
),
el('div', 'kv-row',
el('span', { text: isZh() ? '工作量预测窗口' : 'Workload Forecast Window' }),
foresightSeg
),
el('div', 'kv-row',
el('span', { text: stTr('set_subjects') }),
el('button', {
type: 'button',
className: 'btn btn--sm',
'data-testid': 'settings-manage-subjects-btn',
text: stTr('set_subjects'),
onClick: () => openSubjectsManager(syncChromeOnly)
})
),
el('div', 'kv-row',
el('div', 'row',
el('span', { text: isZh() ? '学校假期与截止日期自动顺延' : 'School Holidays & Auto-Deadline Shift' }),
holCountBadge
),
el('button', {
type: 'button',
className: 'btn btn--sm btn--soft',
'data-testid': 'settings-manage-holidays-btn',
text: isZh() ? '管理假期' : 'Manage Holidays',
onClick: () => openHolidaysManagerModal(() => {
holCountBadge.textContent = String(getActiveHolidays(store).length);
syncChromeOnly();
})
})
)
)
));
const sync = getSync();
const st = sync?.state?.() || {};
const health = store.dataHealth?.() || {};
const codeInp = el('input', { type: 'text', className: 'input mono', value: st.code || '', placeholder: stTr('set_pair_ph') });
codeInp.style.maxWidth = '235px';
const fileInp = el('input', { type: 'file', accept: '.json,application/json', className: 'sr-only' });
fileInp.addEventListener('change', async () => {
const f = fileInp.files?.[0];
if (!f) return;
try {
const rawText = await f.text();
const parsed = JSON.parse(rawText);
if (!store.validate(parsed)) {
showToast(t('toast_error'), 'error');
return;
}
const doImport = async (mode) => {
const res = await importVaultBackupJson(rawText, mode, store);
if (!res?.ok) {
showToast(t('toast_error'), 'error');
return;
}
sync?.now?.();
showToast(t('toast_saved'), 'ok');
ctx?.setSub?.(activeTab);
onGlobalRefresh?.();
};
openDialog({
title: stTr('set_import'),
body: stTr('set_import_mode'),
size: 'sm',
actions: [
{ label: t('cancel') },
{ label: stTr('set_import_merge'), onClick: () => { void doImport('merge'); } },
{ label: stTr('set_import_replace'), kind: 'danger', submit: true, onClick: () => { void doImport('replace'); } }
]
});
} catch (_) {
showToast(t('toast_error'), 'error');
} finally {
fileInp.value = '';
}
});
const syncStatusChip = st.code
? el('span', {
className: `chip${st.phase === 'quarantined' || st.phase === 'error' ? ' chip--danger' : st.online ? ' chip--ok' : ''}`,
text: `${st.phase || 'idle'} · ${stTr('set_sync_devices', { n: st.deviceCount || 1 })}`
})
: null;
const e2eeChip = st.code
? el('span', {
className: `chip${st.e2ee ? ' is-active' : ''}`,
'data-testid': 'sync-e2ee-badge',
text: st.e2ee ? (isZh() ? '零知识 E2EE' : 'Zero-Knowledge E2EE') : (isZh() ? '旧版未加密房间' : 'Legacy Unencrypted Room')
})
: null;
const qState = sync?.quarantineState?.() || st.quarantine || {};
const isQuarantined = st.phase === 'quarantined' || Boolean(qState.active) || Boolean(health.syncBlocked);
const qReason = health.syncBlocked ? 'sqlite_corrupt' : (qState.reason || 'sync_quarantined');
const qBanner = isQuarantined
? el('div', { className: 'card card--pad stack', 'data-testid': 'sync-quarantine-banner', style: { borderColor: 'var(--accent)', marginBottom: '8px' } },
el('div', 'row row--between',
el('strong', { text: isZh() ? '同步保护已暂停（Safe Desync）' : 'Sync Protection Paused (Safe Desync)' }),
el('span', { className: 'chip mono', text: qReason })
),
el('p', {
className: 'cmdk__meta',
text: qReason === 'sqlite_corrupt'
? (isZh() ? '检测到本地数据库异常，已从安全备份恢复并暂停上传以防覆盖其他设备。可先导出 JSON 备份，再确认恢复或断开连接。' : 'Local storage integrity check tripped. Records were rescued locally and outgoing sync is paused to protect paired devices.')
: qReason === 'e2ee_downgrade'
? (isZh() ? '中继服务器返回了未经端到端加密的异常明文行，应用已拒绝应用并冻结同步游标，你的本地数据完整无损。' : 'Relay returned an unencrypted or mismatched row in a pinned E2EE room. Sync halted cleanly before modifying local records.')
: (isZh() ? '部分远端记录校验失败或密钥不匹配，已冻结游标以防损坏本地数据。请重试校验、断开房间或确认跳过该坏记录。' : 'Remote ciphertext verification failed (AES-256-GCM/AAD mismatch). Cursor frozen cleanly to protect local data.')
}),
el('div', 'row row--wrap',
el('button', {
type: 'button',
className: 'btn btn--sm btn--primary',
'data-testid': 'quarantine-retry-btn',
text: health.syncBlocked ? (isZh() ? '确认已核查并恢复同步' : 'Confirm Recovery & Retry') : (isZh() ? '重新校验同步' : 'Retry Verify'),
onClick: async () => {
if (health.syncBlocked) store.acknowledgeRecovery?.();
await sync?.resumeFromQuarantine?.('retry');
ctx?.setSub?.(activeTab);
onGlobalRefresh?.();
}
}),
el('button', {
type: 'button',
className: 'btn btn--sm',
'data-testid': 'quarantine-disconnect-btn',
text: isZh() ? '断开连接并保留本机数据' : 'Disconnect & Keep Local Data',
onClick: () => {
if (health.syncBlocked) store.acknowledgeRecovery?.();
sync?.disable?.();
showToast(t('toast_saved'), 'ok');
ctx?.setSub?.(activeTab);
onGlobalRefresh?.();
}
}),
qReason === 'e2ee_tamper_or_wrong_key'
? el('button', {
type: 'button',
className: 'btn btn--sm btn--danger',
'data-testid': 'quarantine-skip-btn',
text: isZh() ? '跳过损坏记录' : 'Skip Unreadable Record',
onClick: async () => {
const ok = await confirmDialog({
title: isZh() ? '跳过无法解密的远端记录' : 'Skip Unreadable Remote Record',
message: isZh() ? `确认永久跳过序号 #${qState.seq || 0} 的无法解密记录并恢复同步吗？` : `Skip unreadable remote record #${qState.seq || 0} permanently and resume sync?`,
confirmLabel: isZh() ? '跳过并继续' : 'Skip & Resume',
kind: 'danger'
});
if (!ok) return;
await sync?.resumeFromQuarantine?.('skip_one');
ctx?.setSub?.(activeTab);
onGlobalRefresh?.();
}
})
: null
)
)
: null;
const syncCard = el('div', { id: 'settings-sync-card', className: 'card', 'data-testid': 'settings-sync-card' },
el('div', 'card__head',
el('div', 'card__title', el('span', { text: t('set_sync') })),
el('div', 'row row--wrap',
syncStatusChip,
e2eeChip,
el('span', { className: 'chip mono', text: `${globalThis.APP_VERSION || 'V11.1.0'} · ${globalThis.APP_BUILD || ''}` })
)
),
el('div', 'card__body',
qBanner,
el('div', 'kv-row',
el('span', { text: stTr('set_pair_code') }),
el('div', 'row row--wrap',
codeInp,
el('button', {
type: 'button',
className: 'btn btn--sm btn--primary',
text: t('set_connect'),
onClick: async () => {
const code = codeInp.value.trim();
if (code.length < 8) { showToast(stTr('set_code_short'), 'warn'); return; }
try {
await sync.pair(code);
showToast(t('toast_saved'), 'ok');
ctx?.setSub?.(activeTab);
onGlobalRefresh?.();
} catch (err) {
showToast(err?.message || t('toast_error'), 'error');
}
}
}),
el('button', {
type: 'button',
className: 'btn btn--sm',
text: stTr('set_gen_code'),
onClick: async () => {
const fresh = sync?.newPairCode?.();
if (!fresh) return;
codeInp.value = fresh;
try {
await sync.pair(fresh);
showToast(t('toast_saved'), 'ok');
ctx?.setSub?.(activeTab);
onGlobalRefresh?.();
} catch (err) {
showToast(err?.message || t('toast_error'), 'error');
}
}
}),
st.code ? el('button', { type: 'button', className: 'btn btn--sm', text: stTr('set_sync_now'), onClick: () => sync?.now?.() }) : null,
st.code ? el('button', {
type: 'button',
className: 'btn btn--sm',
text: stTr('set_copy_link'),
onClick: async () => {
const link = `${globalThis.location.origin}${globalThis.location.pathname}?pair=${encodeURIComponent(st.code)}`;
try {
await globalThis.navigator?.clipboard?.writeText(link);
showToast(stTr('set_link_copied'), 'ok');
} catch (_) {
codeInp.value = link;
codeInp.select();
showToast(stTr('set_link_copied'), 'ok');
}
}
}) : null,
st.code && !st.e2ee ? el('button', {
type: 'button',
className: 'btn btn--sm btn--primary',
'data-testid': 'upgrade-e2ee-btn',
text: isZh() ? '升级为零知识 E2EE' : 'Upgrade to Zero-Knowledge E2EE',
onClick: async () => {
try {
await sync?.upgradeToE2ee?.();
showToast(t('toast_saved'), 'ok');
ctx?.setSub?.(activeTab);
onGlobalRefresh?.();
} catch (err) {
showToast(err?.message || t('toast_error'), 'error');
}
}
}) : null,
st.code ? el('button', { type: 'button', className: 'btn btn--sm btn--danger', text: stTr('set_unpair'), onClick: () => { sync?.unpair?.(); ctx?.setSub?.(activeTab); onGlobalRefresh?.(); } }) : null
)
),
(() => {
const quotaLbl = el('span', {
'data-testid': 'settings-quota-label',
text: isZh() ? '附件存储库: 检测中…' : 'Attachment Vault: checking…'
});
const refreshQuota = () => {
getAttachmentStorageQuota().then((q) => {
const zh = isZh();
const usedStr = formatFileSize(q.usage || 0);
const quotaStr = q.quota > 0 ? formatFileSize(q.quota) : (zh ? '不限' : 'Unlimited');
const persStr = q.persisted ? (zh ? '已开启' : 'On') : (zh ? '未开启' : 'Off');
quotaLbl.textContent = zh
? `附件存储库: ${usedStr} / ${quotaStr} · 持久存储: ${persStr}`
: `Attachment Vault: ${usedStr} / ${quotaStr} · Persistent: ${persStr}`;
}).catch(() => {});
};
refreshQuota();
return el('div', { className: 'kv-row', 'data-testid': 'settings-attachment-quota' },
quotaLbl,
el('button', {
type: 'button',
className: 'btn btn--sm btn--soft',
'data-testid': 'settings-request-persist-btn',
text: isZh() ? '启用持久存储配额' : 'Request Persistent Storage',
onClick: async () => {
const res = await requestPersistentAttachmentQuota();
refreshQuota();
showToast(
res.persisted
? (isZh() ? '已获浏览器持久存储权限。' : 'Persistent attachment storage granted.')
: (isZh() ? '当前浏览器环境不支持或未授予持久存储。' : 'Persistent storage unavailable or declined by browser.'),
res.persisted ? 'ok' : 'warn'
);
}
})
);
})(),
(() => {
const durStatusLbl = el('span', { 'data-testid': 'set-vault-status' });
const refreshDurLbl = () => {
const dur = getDurabilityStatus(store, getSync());
durStatusLbl.textContent = isZh()
? `耐久层：${dur.activeCount}/4 已启用（安全副本 ${dur.layers.localPrimary.safetyCopies}）`
: `Durability layers: ${dur.activeCount}/4 active (${dur.layers.localPrimary.safetyCopies} safety copies)`;
};
refreshDurLbl();
return el('div', 'kv-row',
durStatusLbl,
el('div', 'row row--wrap',
el('button', {
type: 'button',
className: 'btn btn--sm btn--soft',
'data-testid': 'set-vault-opfs-sync',
text: isZh() ? '写入 OPFS 镜像' : 'Sync OPFS Mirror',
onClick: async () => {
const res = await syncOpfsMirror(store);
showToast(res.ok ? (isZh() ? 'OPFS 镜像已更新' : 'OPFS mirror updated') : (isZh() ? '当前环境不支持 OPFS' : 'OPFS unavailable'), res.ok ? 'ok' : 'error');
refreshDurLbl();
}
}),
el('button', {
type: 'button',
className: 'btn btn--sm',
'data-testid': 'set-vault-link-file',
text: isZh() ? '关联 .planner.json' : 'Link .planner.json',
onClick: async () => {
const res = await linkLocalVaultFile(store);
if (res.cancelled) return;
showToast(res.ok ? (isZh() ? `已关联 ${res.name}` : `Linked ${res.name}`) : (isZh() ? '当前浏览器不支持文件关联' : 'File linking unavailable'), res.ok ? 'ok' : 'error');
refreshDurLbl();
}
})
)
);
})(),
el('div', 'kv-row',
el('span', { text: `${isZh() ? '记录总数' : 'Stored records'}: ${store.countRecords?.() || 0}` }),
el('div', 'row row--wrap',
fileInp,
(() => {
const icsInp = el('input', {
type: 'file',
accept: '.ics,text/calendar',
hidden: true,
onChange: async () => {
const f = icsInp.files?.[0];
if (!f) return;
const txt = await f.text();
icsInp.value = '';
const res = importIcsTransactional(store, txt);
ctx?.setSub?.(activeTab);
onGlobalRefresh?.();
showToast(isZh() ? `已导入 ${res.added} 条 / 更新 ${res.updated} 条日程` : `ICS: ${res.added} added, ${res.updated} updated`, 'ok', {
label: t('undo'),
onClick: () => { res.undo(); ctx?.setSub?.(activeTab); onGlobalRefresh?.(); }
});
}
});
return el('span', 'row row--wrap',
icsInp,
el('button', {
type: 'button',
className: 'btn btn--sm btn--soft',
'data-testid': 'set-export-ics-btn',
text: isZh() ? '导出 .ics' : 'Export .ics',
onClick: () => {
getU().download(`vanir-schedule-${getU().today()}.ics`, exportLandscapeIcs(store, getU()), 'text/calendar');
showToast(t('toast_saved'), 'ok');
}
}),
el('button', {
type: 'button',
className: 'btn btn--sm btn--soft',
'data-testid': 'set-import-ics-btn',
text: isZh() ? '导入 .ics' : 'Import .ics',
onClick: () => icsInp.click()
})
);
})(),
el('button', {
type: 'button',
className: 'btn btn--sm',
'data-testid': 'set-export-backup-btn',
text: stTr('set_export'),
onClick: async () => {
const name = `vanir-backup-${getU().today()}.json`;
try {
if (typeof URL?.createObjectURL === 'function' && typeof Blob === 'function') {
const { blob } = await buildVaultBackupBlob(store);
const url = URL.createObjectURL(blob);
const a = document.createElement('a');
a.href = url;
a.download = name;
document.body?.appendChild?.(a);
a.click();
a.remove?.();
setTimeout(() => { try { URL.revokeObjectURL(url); } catch (_) {} }, 1000);
showToast(t('toast_saved'), 'ok');
return;
}
} catch (_) {}
getU().download(name, store.exportText(), 'application/json');
}
}),
el('button', { type: 'button', className: 'btn btn--sm', text: stTr('set_import'), onClick: () => fileInp.click() }),
el('button', {
type: 'button',
className: 'btn btn--sm',
'data-testid': 'settings-forget-traces-btn',
text: isZh() ? '清除诊断记录' : 'Clear Diagnostic Traces',
onClick: () => {
try {
globalThis.localStorage?.removeItem?.('sp.v10.usage_log.v1');
globalThis.localStorage?.removeItem?.('sp.v10.usage_outbox.v1');
globalThis.localStorage?.removeItem?.('sp.v10.crash_seal.v1');
} catch (_) {}
clearCrashSeals();
showToast(isZh() ? '已清除诊断记录。' : 'Diagnostic traces cleared.', 'ok');
}
}),
el('button', {
type: 'button',
className: 'btn btn--sm btn--danger',
text: stTr('set_reset_data'),
onClick: async () => {
const ok = await confirmDialog({
title: stTr('set_reset_data'),
message: stTr('set_reset_confirm'),
confirmLabel: stTr('set_reset_data'),
kind: 'danger'
});
if (!ok) return;
await resetAllLocalData(store);
showToast(t('toast_deleted'), 'ok');
ctx?.setSub?.(activeTab);
onGlobalRefresh?.();
}
})
)
),
(() => {
const seals = getCrashSeals();
const labelBase = isZh() ? '复制诊断封签' : 'Copy Diagnostic Seal';
const sealCountSpan = el('span', { text: isZh() ? `本地诊断记录: ${seals.length} 条` : `Diagnostic seal entries: ${seals.length}` });
const copyBtn = el('button', {
type: 'button',
className: 'btn btn--sm',
'data-testid': 'copy-diagnostic-seal-btn',
text: seals.length ? `${labelBase} (${seals.length})` : labelBase,
onClick: async () => {
const payload = formatDiagnosticSeal();
try {
await globalThis.navigator?.clipboard?.writeText?.(payload);
showToast(isZh() ? '已复制诊断封签' : 'Diagnostic seal copied', 'ok');
} catch (_) {
showToast(payload.slice(0, 120), 'ok');
}
}
});
return el('div', 'kv-row',
sealCountSpan,
el('div', 'row row--wrap',
copyBtn,
seals.length ? el('button', {
type: 'button',
className: 'btn btn--sm btn--ghost',
text: isZh() ? '清空' : 'Clear',
onClick: () => {
clearCrashSeals();
sealCountSpan.textContent = isZh() ? '本地诊断记录: 0 条' : 'Diagnostic seal entries: 0';
copyBtn.textContent = labelBase;
}
}) : null
)
);
})()
)
);
panelSync.appendChild(syncCard);
(() => {
const zh = isZh();
const archListEl = el('div', { className: 'stack', 'data-testid': 'server-archives-list' });
const roomIdForFetch = () => {
const liveSt = sync?.state?.() || {};
return String(liveSt.roomId || liveSt.code || '').trim();
};
const loadArchives = async () => {
clear(archListEl);
const roomTok = roomIdForFetch();
if (!roomTok || typeof fetch !== 'function') {
archListEl.appendChild(el('span', {
className: 'cmdk__meta',
text: zh ? '连接同步房间后，可在此创建或恢复零知识加密服务端永久归档。' : 'Pair a sync room above to create or restore encrypted server permanent archives.'
}));
return;
}
try {
const res = await fetch(withRelayUrl(`/api/sync/archives?code=${encodeURIComponent(roomTok)}`));
const data = await res.json();
const items = Array.isArray(data?.archives) ? data.archives : [];
if (!items.length) {
archListEl.appendChild(el('span', {
className: 'cmdk__meta',
text: zh ? '当前房间暂无永久归档快照。点击右上方按钮即可创建加密检查点。' : 'No permanent server checkpoints yet for this room. Create an encrypted checkpoint above.'
}));
return;
}
for (const arch of items.slice(0, 8)) {
archListEl.appendChild(el('div', { className: 'kv-row', 'data-testid': 'server-archive-row' },
el('div', 'row row--wrap',
el('span', { className: 'mono', text: arch.createdAt ? String(arch.createdAt).replace('T', ' ').slice(0, 19) : arch.id }),
el('span', { className: 'chip mono', text: formatFileSize(arch.size || 0) })
),
el('button', {
type: 'button',
className: 'btn btn--xs btn--soft',
'data-testid': `restore-archive-${arch.id}`,
text: zh ? '恢复归档' : 'Restore',
onClick: async () => {
const ok = await confirmDialog({
title: zh ? '恢复加密永久归档' : 'Restore Encrypted Server Archive',
message: zh ? '服务器将先保存当前状态为新归档，再恢复该历史加密快照并同步到本机。继续吗？' : 'The server will snapshot current room ciphertext first, then restore this encrypted checkpoint. Continue?',
confirmLabel: zh ? '确认恢复' : 'Restore',
kind: 'primary'
});
if (!ok) return;
const r2 = await fetch(withRelayUrl('/api/sync/archives/restore'), {
method: 'POST',
headers: { 'Content-Type': 'application/json' },
body: JSON.stringify({ code: roomTok, archiveId: arch.id })
});
const j2 = await r2.json().catch(() => ({}));
if (j2?.ok) {
sync?.now?.();
showToast(zh ? '已恢复服务端加密归档。' : 'Encrypted server archive restored.', 'ok');
void loadArchives();
} else {
showToast(j2?.error || t('toast_error'), 'error');
}
}
})
));
}
} catch (_) {
archListEl.appendChild(el('span', {
className: 'cmdk__meta',
text: zh ? '离线状态：连接中继服务器后可读取归档列表。' : 'Offline: connect to the sync relay to browse server archives.'
}));
}
};
const createCheckpointBtn = el('button', {
type: 'button',
className: 'btn btn--xs btn--primary',
'data-testid': 'server-archive-create-btn',
text: zh ? '+ 创建永久归档检查点' : '+ Create Checkpoint',
onClick: async () => {
const roomTok = roomIdForFetch();
if (!roomTok || typeof fetch !== 'function') {
showToast(zh ? '请先连接同步房间。' : 'Connect a sync room first.', 'warn');
return;
}
try {
const r = await fetch(withRelayUrl('/api/sync/archives/create'), {
method: 'POST',
headers: { 'Content-Type': 'application/json' },
body: JSON.stringify({ code: roomTok })
});
const j = await r.json().catch(() => ({}));
if (j?.ok) {
showToast(zh ? '已创建加密永久归档检查点。' : 'Encrypted permanent checkpoint saved.', 'ok');
void loadArchives();
} else {
showToast(j?.error || t('toast_error'), 'warn');
}
} catch (_) {
showToast(t('toast_error'), 'error');
}
}
});
const refreshArchBtn = el('button', {
type: 'button',
className: 'btn btn--xs btn--ghost',
'data-testid': 'server-archive-refresh-btn',
text: zh ? '刷新' : 'Refresh',
onClick: () => { void loadArchives(); }
});
if (st.code) void loadArchives();
else void loadArchives();
panelSync.appendChild(el('div', { className: 'card', 'data-testid': 'settings-server-archives' },
el('div', 'card__head',
el('div', 'card__title', el('span', { text: zh ? '服务端零知识永久归档' : 'Encrypted Server Permanent Archives' })),
el('div', 'row row--wrap', refreshArchBtn, createCheckpointBtn)
),
el('div', 'card__body', archListEl)
));
})();
(() => {
const caps = getServerCapabilities();
const badges = [
[isZh() ? '本地优先' : 'Local-First', Boolean(caps.localFirst)],
[isZh() ? '零知识加密' : 'Zero-Knowledge E2EE', Boolean(caps.e2eeZeroKnowledge)],
[isZh() ? '通行密钥就绪' : 'Passkey Ready', Boolean(caps.originBoundAuthReady)],
[isZh() ? '永久备份归档' : 'Permanent Archive', Boolean(caps.permanentArchive)]
];
panelSync.appendChild(el('div', { className: 'card', 'data-testid': 'settings-cloud-readiness' },
el('div', 'card__head', el('div', 'card__title', el('span', { text: isZh() ? '云端适配器与通行密钥就绪度' : 'Cloud Adapters & Passkey Readiness' }))),
el('div', 'card__body',
el('div', { className: 'row row--wrap', style: { gap: '8px' } },
...badges.map(([lbl, ok]) => el('span', {
className: `chip${ok ? ' chip--accent' : ''}`,
text: ok ? lbl : `${lbl} (Off)`
})),
el('span', { className: 'chip mono', text: `${caps.active?.storage || 'local'} · ${caps.active?.sync || 'relay'}` })
)
)
));
})();
const durSnap = getDurabilityStatus(store, getSync());
panelData.appendChild(el('div', 'card',
el('div', 'card__head', el('div', 'card__title', el('span', { text: isZh() ? '数据与耐久' : 'Data & Durability' }))),
el('div', 'card__body',
el('div', 'kv-row',
el('span', { text: isZh() ? '活跃耐久层' : 'Active durability layers' }),
el('span', { className: 'chip chip--accent mono', text: `${durSnap.activeCount}/4` })
),
el('div', {
className: 'cmdk__meta',
text: isZh()
? '本地存储、OPFS 镜像、关联文件与服务端永久加密归档均可在「同步与备份」中管理。'
: 'Manage local storage, OPFS mirror, linked file, and encrypted server permanent archives under Sync & Backup.'
})
)
));
const studyChunk = getChunk('study');
const vanirAboutCard = el('div', { className: 'card', 'data-testid': 'settings-about-card' },
el('div', 'card__head', el('div', 'card__title', el('span', { text: isZh() ? '关于' : 'About' }))),
el('div', 'card__body',
el('div', 'kv-row', el('span', { text: 'Vanir' }), el('span', { className: 'mono cmdk__meta', text: String(globalThis.APP_BUILD || 'V11.1.0-vanir') })),
el('div', 'kv-row', el('span', { text: isZh() ? '作者' : 'Author' }), el('span', { className: 'cmdk__meta', text: '© 2026 Kairos' }))
)
);
if (studyChunk?.renderPrivacyCard) {
panelAbout.appendChild(studyChunk.renderPrivacyCard());
} else {
const privSlot = el('div', { 'data-testid': 'settings-privacy-slot' });
panelAbout.appendChild(privSlot);
ensureStudyLoaded().then((ok) => {
const pCard = ok ? getChunk('study')?.renderPrivacyCard?.() : null;
if (pCard && privSlot.parentNode) privSlot.parentNode.replaceChild(pCard, privSlot);
});
}
panelAbout.appendChild(vanirAboutCard);
applyActiveTab(activeTab, false);
if (ctx?.sub === 'sync') {
syncCard.style.borderColor = 'var(--accent)';
const scrollToSync = () => {
try {
syncCard.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
} catch (_) {
syncCard.scrollIntoView?.();
}
};
if (typeof requestAnimationFrame === 'function') {
requestAnimationFrame(() => requestAnimationFrame(() => {
if (syncCard.isConnected !== false) scrollToSync();
}));
} else {
scrollToSync();
}
}
return root;
}
Object.defineProperty(__exp, "resetAllLocalData", { enumerable: true, get: () => resetAllLocalData });
Object.defineProperty(__exp, "openSubjectsManager", { enumerable: true, get: () => openSubjectsManager });
Object.defineProperty(__exp, "renderSettingsView", { enumerable: true, get: () => renderSettingsView });
});
__def("features/study/utilities-studio.js", function(__req, __exp) {
const { clear, el } = __req("ui/dom.js");
const { isZh, t } = __req("core/i18n.js");
const { st } = __req("features/study/study-i18n.js");
const { getStore, getSync, getU } = __req("core/env.js");
const { openSubjectsManager } = __req("features/settings/settings-view.js");
const { showToast } = __req("ui/toast.js");
function accordionModule(title, defaultOpen, buildContent) {
let open = Boolean(defaultOpen);
const ind = el('span', { className: 'modrow__ind mono', 'aria-hidden': 'true', text: open ? '-' : '+' });
const body = el('div', 'modrow__body');
body.style.display = open ? 'flex' : 'none';
if (open) body.appendChild(buildContent());
const headerBtn = el('button', {
type: 'button',
className: 'modrow__head',
'aria-expanded': open ? 'true' : 'false',
onClick: () => {
open = !open;
headerBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
headerBtn.parentElement?.classList.toggle('is-open', open);
ind.textContent = open ? '-' : '+';
body.style.display = open ? 'flex' : 'none';
if (open && !body.hasChildNodes()) body.appendChild(buildContent());
}
}, el('strong', { text: title }), ind);
return el('div', { className: `card modrow${open ? ' is-open' : ''}` }, headerBtn, body);
}
function electronConfigOf(z) {
const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const toSup = (n) => String(n).split('').map((d) => SUP[Number(d)] || d).join('');
const ORDER = [
['1s', 2], ['2s', 2], ['2p', 6], ['3s', 2], ['3p', 6],
['4s', 2], ['3d', 10], ['4p', 6], ['5s', 2], ['4d', 10],
['5p', 6], ['6s', 2], ['4f', 14], ['5d', 10], ['6p', 6],
['7s', 2], ['5f', 14], ['6d', 10], ['7p', 6]
];
const EXC = {
24: { '4s': 1, '3d': 5 },
29: { '4s': 1, '3d': 10 },
42: { '5s': 1, '4d': 5 },
47: { '5s': 1, '4d': 10 },
79: { '6s': 1, '5d': 10 }
};
let rem = Math.max(1, Math.min(118, Math.floor(Number(z) || 1)));
const counts = {};
const list = [];
for (const [label, cap] of ORDER) {
if (rem <= 0) break;
const take = Math.min(rem, cap);
counts[label] = take;
list.push({ label, cap, count: take });
rem -= take;
}
const ex = EXC[Math.max(1, Math.min(118, Math.floor(Number(z) || 1)))];
if (ex) {
for (const item of list) {
if (ex[item.label] !== undefined) item.count = ex[item.label];
}
}
return {
subshells: list,
text: list.map((x) => `${x.label}${toSup(x.count)}`).join(' ')
};
}
function renderUtilitiesStudio(initialSub = '') {
const store = getStore();
const u = getU();
const root = el('div', 'stack');
root.appendChild(accordionModule(isZh() ? '重要日倒计时' : 'Countdowns', initialSub === 'countdown' || !initialSub, () => {
const box = el('div', 'stack');
const draw = () => {
clear(box);
const tIn = el('input', { type: 'text', className: 'input', placeholder: isZh() ? '例如：AP 微积分考试' : 'e.g. Final Exam' });
const dIn = el('input', { type: 'date', className: 'input', value: u.addDays(u.today(), 14) });
const list = store.all('countdowns').filter((c) => c && !c._del);
box.appendChild(el('div', 'row row--wrap', tIn, dIn, el('button', {
type: 'button',
className: 'btn btn--sm btn--primary',
text: t('add'),
onClick: () => {
if (!tIn.value.trim() || !dIn.value) return;
store.add('countdowns', { title: tIn.value.trim(), date: dIn.value });
showToast(t('toast_saved'), 'ok');
draw();
}
})));
for (const c of list) {
const diff = u.diffDays(u.today(), c.date);
box.appendChild(el('div', 'kv-row',
el('strong', { text: c.title }),
el('div', 'row',
el('span', { className: 'chip chip--accent mono', text: diff >= 0 ? `${diff}d` : `${-diff}d ago` }),
el('button', { type: 'button', className: 'btn btn--xs btn--ghost', text: t('delete'), onClick: () => { store.remove('countdowns', c.id); draw(); } })
)
));
}
};
draw();
return box;
}));
root.appendChild(accordionModule(isZh() ? '阅读记录' : 'Reading Log', initialSub === 'reading', () => {
const box = el('div', 'stack');
const draw = () => {
clear(box);
const bIn = el('input', { type: 'text', className: 'input', placeholder: isZh() ? '书名…' : 'Book title…' });
const totIn = el('input', { type: 'number', className: 'input', value: '240' });
totIn.style.maxWidth = '90px';
box.appendChild(el('div', 'row', bIn, totIn, el('button', {
type: 'button',
className: 'btn btn--sm btn--primary',
text: t('add'),
onClick: () => {
if (!bIn.value.trim()) return;
store.add('reading', { title: bIn.value.trim(), current: 0, total: Math.max(1, Number(totIn.value) || 200) });
draw();
}
})));
for (const bk of store.all('reading').filter((b) => b && !b._del)) {
const curPgIn = el('input', { type: 'number', className: 'input mono', min: 0, max: bk.total || 9999, value: String(bk.current || 0), 'aria-label': bk.title });
curPgIn.style.maxWidth = '78px';
curPgIn.addEventListener('change', () => {
const clamped = Math.max(0, Math.min(bk.total || 9999, Number(curPgIn.value) || 0));
store.patch('reading', bk.id, { current: clamped });
draw();
});
box.appendChild(el('div', 'kv-row',
el('span', { text: `${bk.title} (${bk.current || 0}/${bk.total})` }),
el('div', 'row',
curPgIn,
el('button', { type: 'button', className: 'btn btn--xs btn--soft', text: '+10p', onClick: () => { store.patch('reading', bk.id, { current: Math.min(bk.total, (bk.current || 0) + 10) }); draw(); } }),
el('button', { type: 'button', className: 'btn btn--xs btn--ghost', text: t('delete'), onClick: () => { store.remove('reading', bk.id); draw(); } })
)
));
}
};
draw();
return box;
}));
root.appendChild(accordionModule(isZh() ? '考勤与出勤记录' : 'Attendance Log', initialSub === 'attendance', () => {
const box = el('div', 'stack');
const draw = () => {
clear(box);
const subjects = store.activeSubjects();
const subjSel = el('select', 'select',
el('option', { value: '', text: t('unfiled') }),
...subjects.map((s) => el('option', { value: s.id, text: store.subjectName(s.id) }))
);
const dateIn = el('input', { type: 'date', className: 'input', value: u.today() });
const statusSel = el('select', 'select',
el('option', { value: 'present', text: isZh() ? '出勤' : 'Present' }),
el('option', { value: 'late', text: isZh() ? '迟到' : 'Late' }),
el('option', { value: 'absent', text: isZh() ? '缺勤' : 'Absent' })
);
const rows = store.all('attendance').filter((a) => a && !a._del);
const counts = { present: 0, late: 0, absent: 0 };
rows.forEach((r) => { if (counts[r.status] !== undefined) counts[r.status]++; });
box.appendChild(el('div', 'stat-row',
el('div', 'stat-tile', el('span', { className: 'stat-tile__label', text: isZh() ? '出勤' : 'Present' }), el('div', { className: 'stat-tile__val', text: String(counts.present) })),
el('div', 'stat-tile', el('span', { className: 'stat-tile__label', text: isZh() ? '迟到' : 'Late' }), el('div', { className: 'stat-tile__val', text: String(counts.late) })),
el('div', 'stat-tile', el('span', { className: 'stat-tile__label', text: isZh() ? '缺勤' : 'Absent' }), el('div', { className: 'stat-tile__val', text: String(counts.absent) }))
));
box.appendChild(el('div', 'row row--wrap', dateIn, subjSel, statusSel, el('button', {
type: 'button',
className: 'btn btn--sm btn--primary',
text: t('add'),
onClick: () => {
store.add('attendance', { date: dateIn.value || u.today(), subjectId: subjSel.value || '', status: statusSel.value || 'present' });
showToast(t('toast_saved'), 'ok');
draw();
}
})));
for (const a of rows.slice().reverse().slice(0, 20)) {
box.appendChild(el('div', 'kv-row',
el('span', { text: `${a.date || ''} · ${store.subjectName(a.subjectId) || t('unfiled')} (${a.status})` }),
el('button', { type: 'button', className: 'btn btn--xs btn--ghost', text: t('delete'), onClick: () => { store.remove('attendance', a.id); draw(); } })
));
}
};
draw();
return box;
}));
root.appendChild(accordionModule(isZh() ? '同房间文件快传' : 'File Transfer', initialSub === 'transfer', () => {
const box = el('div', 'stack');
const draw = async () => {
clear(box);
const sync = getSync();
const code = sync?.state?.()?.code || '';
if (!code) {
box.appendChild(el('div', { className: 'cmdk__meta', text: isZh() ? '请先在“设置 → 同步与备份”生成或连接同步房间码，即可与同房间设备互传文件。' : 'Connect or generate a sync room code in Settings → Sync & Backup to transfer files across paired devices.' }));
return;
}
const e2ee = Boolean(sync?.isE2ee?.());
const wireCode = () => (e2ee ? (sync?.relayAuthCode?.() || code) : code);
const fileInp = el('input', { type: 'file', className: 'sr-only' });
const listSlot = el('div', 'stack');
const loadFiles = async () => {
clear(listSlot);
try {
const wCode = wireCode();
const res = await fetch(`/api/files/list?code=${encodeURIComponent(wCode)}`);
const j = await res.json();
if (!j?.ok || !Array.isArray(j.files)) throw new Error('load failed');
if (!j.files.length) {
listSlot.appendChild(el('div', { className: 'cmdk__meta', text: t('task_empty') }));
return;
}
for (const f of j.files) {
const dlEl = e2ee
? el('button', {
type: 'button',
className: 'btn btn--xs btn--soft',
text: isZh() ? '解密下载' : 'Decrypt & Save',
onClick: async () => {
try {
const r = await fetch(`/api/files/get?code=${encodeURIComponent(wCode)}&id=${encodeURIComponent(f.id)}`);
const dec = await sync.decryptFile(new Uint8Array(await r.arrayBuffer()));
if (!dec) throw new Error('decrypt failed');
const blob = new Blob([dec.bytes], { type: dec.meta?.type || 'application/octet-stream' });
const url = URL.createObjectURL(blob);
const a = document.createElement('a');
a.href = url;
a.download = dec.meta?.name || f.name || 'file';
a.click();
setTimeout(() => URL.revokeObjectURL(url), 1000);
} catch (_) {
showToast(t('toast_error'), 'error');
}
}
})
: el('a', { className: 'btn btn--xs btn--soft', href: `/api/files/get?code=${encodeURIComponent(wCode)}&id=${encodeURIComponent(f.id)}`, text: isZh() ? '下载' : 'Download' });
listSlot.appendChild(el('div', 'kv-row',
el('span', { className: 'truncate', text: `${f.name} (${Math.max(1, Math.round((f.size || 0) / 1024))} KB)` }),
el('div', 'row',
dlEl,
el('button', {
type: 'button',
className: 'btn btn--xs btn--ghost',
text: t('delete'),
onClick: async () => {
await fetch('/api/files/delete', {
method: 'POST',
headers: { 'Content-Type': 'application/json' },
body: JSON.stringify({ code: wCode, id: f.id })
});
loadFiles();
}
})
)
));
}
} catch (_) {
listSlot.appendChild(el('div', { className: 'cmdk__meta', text: t('toast_error') }));
}
};
fileInp.addEventListener('change', async () => {
const f = fileInp.files?.[0];
if (!f) return;
try {
const wCode = wireCode();
let upName = f.name;
let upType = f.type || 'application/octet-stream';
let upBody = f;
if (e2ee) {
const packed = await sync.encryptFile(await f.arrayBuffer(), { name: f.name, type: upType });
if (packed) {
upName = `enc-${Date.now().toString(36)}.lzk`;
upType = 'application/octet-stream';
upBody = packed;
}
}
const res = await fetch(`/api/files/upload?code=${encodeURIComponent(wCode)}&name=${encodeURIComponent(upName)}&type=${encodeURIComponent(upType)}`, {
method: 'POST',
body: upBody
});
const j = await res.json();
if (!j?.ok) throw new Error(j?.error || 'upload failed');
showToast(t('toast_saved'), 'ok');
loadFiles();
} catch (err) {
showToast(err?.message || t('toast_error'), 'error');
}
});
box.appendChild(el('div', 'row row--between',
el('span', { className: 'chip mono', text: e2ee ? `${code.slice(0, 9)}… (E2EE)` : code }),
fileInp,
el('button', { type: 'button', className: 'btn btn--sm btn--primary', text: isZh() ? '上传文件' : 'Upload file', onClick: () => fileInp.click() })
));
box.appendChild(listSlot);
if (typeof globalThis.fetch === 'function') loadFiles();
};
draw();
return box;
}));
root.appendChild(accordionModule(isZh() ? '高频数理公式速查' : 'Formula Quick Reference', initialSub === 'formulas' || !initialSub, () => {
const m = (...parts) => el('span', 'math-expr', ...parts);
const frac = (num, den) => el('span', 'math-frac',
el('span', 'math-frac__num', ...(Array.isArray(num) ? num : [num])),
el('span', 'math-frac__den', ...(Array.isArray(den) ? den : [den]))
);
const sqrt = (body) => el('span', 'math-sqrt', '√', el('span', 'math-sqrt__body', ...(Array.isArray(body) ? body : [body])));
const sup = (s) => el('sup', { text: String(s) });
const sub = (s) => el('sub', { text: String(s) });
const FORMULAS = [
{ cat: 'alg', en: 'Algebra', zh: '代数', nameEn: 'Quadratic Formula', nameZh: '求根公式', expr: () => m('x =', frac(['−b ± ', sqrt(['b', sup(2), ' − 4ac'])], '2a')) },
{ cat: 'alg', en: 'Algebra', zh: '代数', nameEn: 'Discriminant', nameZh: '判别式', expr: () => m('Δ = b', sup(2), ' − 4ac') },
{ cat: 'alg', en: 'Algebra', zh: '代数', nameEn: 'AP Sum', nameZh: '等差数列前 n 项和', expr: () => m('S', sub('n'), ' =', frac('n', '2'), '(2a', sub('1'), ' + (n − 1)d)') },
{ cat: 'alg', en: 'Algebra', zh: '代数', nameEn: 'GP Sum', nameZh: '等比数列前 n 项和', expr: () => m('S', sub('n'), ' = a', frac(['1 − r', sup('n')], '1 − r')) },
{ cat: 'geo', en: 'Geometry', zh: '几何', nameEn: 'Sphere Volume', nameZh: '球体积', expr: () => m('V =', frac('4', '3'), 'πr', sup(3)) },
{ cat: 'geo', en: 'Geometry', zh: '几何', nameEn: 'Cone Volume', nameZh: '圆锥体积', expr: () => m('V =', frac('1', '3'), 'πr', sup(2), 'h') },
{ cat: 'geo', en: 'Geometry', zh: '几何', nameEn: 'Law of Cosines', nameZh: '余弦定理', expr: () => m('c', sup(2), ' = a', sup(2), ' + b', sup(2), ' − 2ab cos C') },
{ cat: 'geo', en: 'Geometry', zh: '几何', nameEn: 'Law of Sines', nameZh: '正弦定理', expr: () => m(frac('a', 'sin A'), '=', frac('b', 'sin B'), '=', frac('c', 'sin C')) },
{ cat: 'phy', en: 'Physics', zh: '物理', nameEn: 'Kinematics', nameZh: '匀变速位移', expr: () => m('Δx = v', sub(0), 't +', frac('1', '2'), 'at', sup(2)) },
{ cat: 'phy', en: 'Physics', zh: '物理', nameEn: 'Kinetic Energy', nameZh: '动能定理', expr: () => m('E', sub('k'), ' =', frac('1', '2'), 'mv', sup(2)) },
{ cat: 'phy', en: 'Physics', zh: '物理', nameEn: 'Centripetal Force', nameZh: '向心力', expr: () => m('F', sub('c'), ' =', frac(['mv', sup(2)], 'r')) },
{ cat: 'phy', en: 'Physics', zh: '物理', nameEn: 'Ohm & Power', nameZh: '欧姆与电功率', expr: () => m('V = IR ,  P = VI = I', sup(2), 'R') },
{ cat: 'chem', en: 'Chemistry', zh: '化学', nameEn: 'Ideal Gas Law', nameZh: '理想气体状态方程', expr: () => m('PV = nRT  (R = 8.314 J/mol·K)') },
{ cat: 'chem', en: 'Chemistry', zh: '化学', nameEn: 'Molarity', nameZh: '物质的量浓度', expr: () => m('c =', frac('n', 'V'), ' ,  n =', frac('m', 'M')) },
{ cat: 'stat', en: 'Statistics', zh: '统计', nameEn: 'Standard Deviation', nameZh: '标准差', expr: () => m('σ =', sqrt(frac(['Σ(x', sub('i'), ' − μ)', sup(2)], 'N'))) },
{ cat: 'stat', en: 'Statistics', zh: '统计', nameEn: 'z-score', nameZh: '标准分数 z', expr: () => m('z =', frac('x − μ', 'σ')) },
{ cat: 'alg', en: 'Calculus', zh: '微积分', nameEn: 'Integration by Parts', nameZh: '分部积分', expr: () => m('∫ u dv = uv − ∫ v du') }
];
let activeCat = 'all';
let q = '';
const box = el('div', 'stack');
const searchIn = el('input', { type: 'search', className: 'input', placeholder: isZh() ? '搜索公式名称或符号…' : 'Search formula name or symbol…' });
const chipsEl = el('div', 'chips chips--scroll');
const listEl = el('div', 'stack');
const CATS = [
['all', isZh() ? '全部' : 'All'],
['alg', isZh() ? '代数与微积分' : 'Algebra & Calc'],
['geo', isZh() ? '几何三角' : 'Geometry'],
['phy', isZh() ? '物理' : 'Physics'],
['chem', isZh() ? '化学' : 'Chemistry'],
['stat', isZh() ? '统计' : 'Statistics']
];
const draw = () => {
clear(chipsEl);
for (const [id, lbl] of CATS) {
chipsEl.appendChild(el('button', {
type: 'button',
className: `chip${activeCat === id ? ' is-active' : ''}`,
text: lbl,
onClick: () => { activeCat = id; draw(); }
}));
}
clear(listEl);
const term = q.trim().toLowerCase();
const filtered = FORMULAS.filter((f) => {
if (activeCat !== 'all' && f.cat !== activeCat) return false;
if (!term) return true;
return `${f.nameEn} ${f.nameZh} ${f.en} ${f.zh}`.toLowerCase().includes(term);
});
if (!filtered.length) {
listEl.appendChild(el('div', { className: 'cmdk__meta', text: t('cmd_empty') }));
return;
}
for (const f of filtered) {
listEl.appendChild(el('div', 'formula-row',
el('div', null,
el('div', { className: 'formula-row__label', text: isZh() ? f.nameZh : f.nameEn }),
el('span', { className: 'cmdk__meta', text: isZh() ? f.zh : f.en })
),
f.expr()
));
}
};
searchIn.addEventListener('input', () => { q = searchIn.value; draw(); });
draw();
box.appendChild(searchIn);
box.appendChild(chipsEl);
box.appendChild(listEl);
return box;
}));
root.appendChild(accordionModule(isZh() ? '元素周期表速查' : 'Periodic Table', initialSub === 'elements', () => {
const ELEMENTS_RAW = '1,H,Hydrogen,1.008,nonmetal;2,He,Helium,4.0026,noble;3,Li,Lithium,6.94,alkali;4,Be,Beryllium,9.0122,alkaline;5,B,Boron,10.81,metalloid;6,C,Carbon,12.011,nonmetal;7,N,Nitrogen,14.007,nonmetal;8,O,Oxygen,15.999,nonmetal;9,F,Fluorine,18.998,halogen;10,Ne,Neon,20.180,noble;11,Na,Sodium,22.990,alkali;12,Mg,Magnesium,24.305,alkaline;13,Al,Aluminium,26.982,post;14,Si,Silicon,28.085,metalloid;15,P,Phosphorus,30.974,nonmetal;16,S,Sulfur,32.06,nonmetal;17,Cl,Chlorine,35.45,halogen;18,Ar,Argon,39.948,noble;19,K,Potassium,39.098,alkali;20,Ca,Calcium,40.078,alkaline;21,Sc,Scandium,44.956,transition;22,Ti,Titanium,47.867,transition;23,V,Vanadium,50.942,transition;24,Cr,Chromium,51.996,transition;25,Mn,Manganese,54.938,transition;26,Fe,Iron,55.845,transition;27,Co,Cobalt,58.933,transition;28,Ni,Nickel,58.693,transition;29,Cu,Copper,63.546,transition;30,Zn,Zinc,65.38,transition;31,Ga,Gallium,69.723,post;32,Ge,Germanium,72.630,metalloid;33,As,Arsenic,74.922,metalloid;34,Se,Selenium,78.971,nonmetal;35,Br,Bromine,79.904,halogen;36,Kr,Krypton,83.798,noble;37,Rb,Rubidium,85.468,alkali;38,Sr,Strontium,87.62,alkaline;39,Y,Yttrium,88.906,transition;40,Zr,Zirconium,91.224,transition;41,Nb,Niobium,92.906,transition;42,Mo,Molybdenum,95.95,transition;43,Tc,Technetium,98,transition;44,Ru,Ruthenium,101.07,transition;45,Rh,Rhodium,102.91,transition;46,Pd,Palladium,106.42,transition;47,Ag,Silver,107.87,transition;48,Cd,Cadmium,112.41,transition;49,In,Indium,114.82,post;50,Sn,Tin,118.71,post;51,Sb,Antimony,121.76,metalloid;52,Te,Tellurium,127.60,metalloid;53,I,Iodine,126.90,halogen;54,Xe,Xenon,131.29,noble;55,Cs,Caesium,132.91,alkali;56,Ba,Barium,137.33,alkaline;57,La,Lanthanum,138.91,lanthanide;58,Ce,Cerium,140.12,lanthanide;59,Pr,Praseodymium,140.91,lanthanide;60,Nd,Neodymium,144.24,lanthanide;61,Pm,Promethium,145,lanthanide;62,Sm,Samarium,150.36,lanthanide;63,Eu,Europium,151.96,lanthanide;64,Gd,Gadolinium,157.25,lanthanide;65,Tb,Terbium,158.93,lanthanide;66,Dy,Dysprosium,162.50,lanthanide;67,Ho,Holmium,164.93,lanthanide;68,Er,Erbium,167.26,lanthanide;69,Tm,Thulium,168.93,lanthanide;70,Yb,Ytterbium,173.05,lanthanide;71,Lu,Lutetium,174.97,lanthanide;72,Hf,Hafnium,178.49,transition;73,Ta,Tantalum,180.95,transition;74,W,Tungsten,183.84,transition;75,Re,Rhenium,186.21,transition;76,Os,Osmium,190.23,transition;77,Ir,Iridium,192.22,transition;78,Pt,Platinum,195.08,transition;79,Au,Gold,196.97,transition;80,Hg,Mercury,200.59,transition;81,Tl,Thallium,204.38,post;82,Pb,Lead,207.2,post;83,Bi,Bismuth,208.98,post;84,Po,Polonium,209,post;85,At,Astatine,210,halogen;86,Rn,Radon,222,noble;87,Fr,Francium,223,alkali;88,Ra,Radium,226,alkaline;89,Ac,Actinium,227,actinide;90,Th,Thorium,232.04,actinide;91,Pa,Protactinium,231.04,actinide;92,U,Uranium,238.03,actinide;93,Np,Neptunium,237,actinide;94,Pu,Plutonium,244,actinide;95,Am,Americium,243,actinide;96,Cm,Curium,247,actinide;97,Bk,Berkelium,247,actinide;98,Cf,Californium,251,actinide;99,Es,Einsteinium,252,actinide;100,Fm,Fermium,257,actinide;101,Md,Mendelevium,258,actinide;102,No,Nobelium,259,actinide;103,Lr,Lawrencium,266,actinide;104,Rf,Rutherfordium,267,transition;105,Db,Dubnium,268,transition;106,Sg,Seaborgium,269,transition;107,Bh,Bohrium,270,transition;108,Hs,Hassium,269,transition;109,Mt,Meitnerium,278,transition;110,Ds,Darmstadtium,281,transition;111,Rg,Roentgenium,282,transition;112,Cn,Copernicium,285,transition;113,Nh,Nihonium,286,post;114,Fl,Flerovium,289,post;115,Mc,Moscovium,290,post;116,Lv,Livermorium,293,post;117,Ts,Tennessine,294,halogen;118,Og,Oganesson,294,noble';
const elems = ELEMENTS_RAW.split(';').map((r) => {
const [z, sym, name, mass, cat] = r.split(',');
return { z, sym, name, mass, cat };
});
const box = el('div', 'stack');
const searchIn = el('input', { type: 'search', className: 'input', placeholder: isZh() ? '搜索元素符号、名称或原子序数 (如 Au, 79)…' : 'Search symbol, name, or Z (e.g. Au, 79)…' });
const grid = el('div', 'elem-grid');
const orbitalDetail = el('div', { className: 'card card--quiet card--pad stack', 'data-testid': 'util-orbital-detail' });
orbitalDetail.hidden = true;
const renderOrbital = (elem) => {
clear(orbitalDetail);
const z = Number(elem.z) || 1;
const cfg = electronConfigOf(z);
const last = cfg.subshells[cfg.subshells.length - 1] || { label: '1s', count: 1, cap: 2 };
const boxes = Math.ceil(last.cap / 2);
const boxNodes = [];
for (let i = 0; i < boxes; i++) {
const up = last.count > i ? '↑' : '';
const dn = last.count > i + boxes ? '↓' : '';
boxNodes.push(el('span', { className: 'chip mono', text: (up + dn) || '·' }));
}
orbitalDetail.appendChild(el('div', 'row row--between row--wrap',
el('strong', { text: `${elem.z} · ${elem.sym} (${elem.name})` }),
el('span', { className: 'mono chip chip--accent', text: cfg.text })
));
orbitalDetail.appendChild(el('div', 'row row--wrap',
el('span', { className: 'cmdk__meta', text: `${last.label}:` }),
...boxNodes
));
orbitalDetail.hidden = false;
};
const draw = () => {
clear(grid);
const q = searchIn.value.trim().toLowerCase();
const shown = elems.filter((e) => !q || e.sym.toLowerCase() === q || e.sym.toLowerCase().includes(q) || e.name.toLowerCase().includes(q) || e.z === q).slice(0, q ? 40 : 18);
if (!shown.length) {
grid.appendChild(el('div', { className: 'cmdk__meta', text: t('cmd_empty') }));
return;
}
for (const e of shown) {
grid.appendChild(el('button', {
type: 'button',
className: 'elem-tile',
'data-testid': `elem-tile-${e.sym}`,
onClick: () => renderOrbital(e)
},
el('div', 'row row--between',
el('span', { className: 'mono cmdk__meta', text: e.z }),
el('span', { className: 'cmdk__meta', text: e.cat })
),
el('strong', { style: { fontSize: '18px' }, text: e.sym }),
el('span', { className: 'cmdk__meta truncate', text: `${e.name} · ${e.mass}` })));
}
};
searchIn.addEventListener('input', draw);
draw();
box.appendChild(searchIn);
box.appendChild(orbitalDetail);
box.appendChild(grid);
return box;
}));
root.appendChild(accordionModule(isZh() ? '自定义公式库' : 'Custom Formulas', initialSub === 'formulas', () => {
const box = el('div', { className: 'stack', 'data-testid': 'util-custom-formulas' });
const draw = () => {
clear(box);
const nameIn = el('input', { type: 'text', className: 'input', placeholder: isZh() ? '公式名称' : 'Formula name', 'data-testid': 'formula-title-input' });
const exprIn = el('input', { type: 'text', className: 'input mono', placeholder: 'E = mc^2', 'data-testid': 'formula-expr-input' });
const subjSel = el('select', 'select',
el('option', { value: '', text: t('unfiled') }),
...store.activeSubjects().map((s) => el('option', { value: s.id, text: store.subjectName(s.id) }))
);
const list = (store.all('formulas') || []).filter((f) => f && !f._del);
box.appendChild(el('div', 'row row--wrap', nameIn, exprIn, subjSel, el('button', {
type: 'button',
className: 'btn btn--sm btn--primary',
'data-testid': 'formula-add-btn',
text: t('add'),
onClick: () => {
if (!nameIn.value.trim() || !exprIn.value.trim()) return;
store.add('formulas', { title: nameIn.value.trim(), expr: exprIn.value.trim(), subjectId: subjSel.value || '' });
draw();
}
})));
for (const f of list) {
box.appendChild(el('div', 'kv-row',
el('div', null,
el('strong', { text: f.title || '' }),
el('div', { className: 'mono cmdk__meta', text: f.expr || '' })
),
el('button', { type: 'button', className: 'btn btn--xs btn--ghost', text: t('delete'), onClick: () => { store.remove('formulas', f.id); draw(); } })
));
}
if (!list.length) box.appendChild(el('div', { className: 'cmdk__meta', text: t('task_empty') }));
};
draw();
return box;
}));
root.appendChild(accordionModule(isZh() ? '错题本' : 'Mistake Log', initialSub === 'mistakes', () => {
const box = el('div', { className: 'stack', 'data-testid': 'util-mistake-log' });
const draw = () => {
clear(box);
const topicIn = el('input', { type: 'text', className: 'input', placeholder: isZh() ? '知识点 / 题目…' : 'Topic / problem…' });
const fixIn = el('input', { type: 'text', className: 'input', placeholder: isZh() ? '订正思路…' : 'Correction note…' });
const list = (store.all('mistakes') || []).filter((m) => m && !m._del);
box.appendChild(el('div', 'row row--wrap', topicIn, fixIn, el('button', {
type: 'button',
className: 'btn btn--sm btn--primary',
text: t('add'),
onClick: () => {
if (!topicIn.value.trim()) return;
store.add('mistakes', { topic: topicIn.value.trim(), fix: fixIn.value.trim(), reviewed: false });
draw();
}
})));
for (const m of list) {
box.appendChild(el('div', 'kv-row',
el('div', null,
el('strong', { text: m.topic || '' }),
m.fix ? el('div', { className: 'cmdk__meta', text: m.fix }) : null
),
el('div', 'row',
el('button', {
type: 'button',
className: `btn btn--xs${m.reviewed ? ' btn--primary' : ' btn--soft'}`,
text: m.reviewed ? (isZh() ? '已掌握' : 'Reviewed') : (isZh() ? '待复习' : 'Review'),
onClick: () => { store.patch('mistakes', m.id, { reviewed: !m.reviewed }); draw(); }
}),
el('button', { type: 'button', className: 'btn btn--xs btn--ghost', text: t('delete'), onClick: () => { store.remove('mistakes', m.id); draw(); } })
)
));
}
if (!list.length) box.appendChild(el('div', { className: 'cmdk__meta', text: t('task_empty') }));
};
draw();
return box;
}));
root.appendChild(accordionModule(isZh() ? '复习节奏与睡眠周期' : 'Revision & Sleep Calculators', initialSub === 'sleep', () => {
const box = el('div', { className: 'stack', 'data-testid': 'util-rev-sleep' });
const chaptersIn = el('input', { type: 'number', className: 'input mono', min: 1, value: '10', style: { maxWidth: '80px' } });
const daysIn = el('input', { type: 'number', className: 'input mono', min: 1, value: '5', style: { maxWidth: '80px' } });
const paceOut = el('span', { className: 'chip chip--accent mono' });
const updPace = () => {
const ch = Math.max(1, Number(chaptersIn.value) || 1);
const dy = Math.max(1, Number(daysIn.value) || 1);
paceOut.textContent = `${(ch / dy).toFixed(1)} ch/day`;
};
chaptersIn.addEventListener('input', updPace);
daysIn.addEventListener('input', updPace);
updPace();
const wakeIn = el('input', { type: 'time', className: 'input mono', value: '07:00', style: { maxWidth: '120px' } });
const sleepOut = el('div', 'row row--wrap');
const updSleep = () => {
clear(sleepOut);
const m = /^(\d{2}):(\d{2})$/.exec(wakeIn.value || '07:00');
if (!m) return;
const wakeMin = Number(m[1]) * 60 + Number(m[2]);
for (const cycles of [6, 5, 4]) {
const bed = (wakeMin - cycles * 90 - 15 + 1440 * 2) % 1440;
const hh = String(Math.floor(bed / 60)).padStart(2, '0');
const mm = String(bed % 60).padStart(2, '0');
sleepOut.appendChild(el('span', { className: 'chip mono', text: `${hh}:${mm} (${cycles}c)` }));
}
};
wakeIn.addEventListener('input', updSleep);
updSleep();
box.appendChild(el('div', 'row row--wrap', el('span', { text: isZh() ? '章节/天数' : 'Chapters / Days' }), chaptersIn, daysIn, paceOut));
box.appendChild(el('div', 'row row--wrap', el('span', { text: isZh() ? '起床时间' : 'Wake time' }), wakeIn, sleepOut));
return box;
}));
root.appendChild(accordionModule(isZh() ? '打印中心' : 'Print Hub', initialSub === 'printhub', () => {
const box = el('div', { className: 'stack', 'data-testid': 'util-print-hub' });
box.appendChild(el('div', {
className: 'cmdk__meta',
text: isZh() ? '打印当前课表、未完成作业或复习公式页。' : 'Print a clean sheet of your timetable, open homework, or formulas.'
}));
box.appendChild(el('div', 'row row--wrap',
el('button', { type: 'button', className: 'btn btn--sm btn--primary no-print', text: isZh() ? '打印当前视图' : 'Print Sheet', onClick: () => globalThis.print?.() })
));
return box;
}));
root.appendChild(el('div', 'card card--pad row row--between',
el('strong', { text: st('set_subjects') }),
el('button', { type: 'button', className: 'btn btn--sm btn--soft', text: t('edit'), onClick: () => openSubjectsManager() })
));
return root;
}
Object.defineProperty(__exp, "electronConfigOf", { enumerable: true, get: () => electronConfigOf });
Object.defineProperty(__exp, "renderUtilitiesStudio", { enumerable: true, get: () => renderUtilitiesStudio });
});
__def("features/study/atelier-builder.js", function(__req, __exp) {
const { clear, el } = __req("ui/dom.js");
const { isZh, t } = __req("core/i18n.js");
const { getStore, getU } = __req("core/env.js");
const { createPixelIcon } = __req("ui/pixel-icons.js");
const { showToast } = __req("ui/toast.js");
const { evaluateCasExpression } = __req("cas/index.ts");
const { startFocusTask } = __req("ui/focus-dock.js");
const { createCardShadeControl } = __req("ui/card-shade.js");
const ATELIER_INSTRUMENTS = [
{ id: 'inst_principia', order: 0, hidden: false, en: 'Quick Calculator', zh: '快捷计算器' },
{ id: 'inst_echo', order: 1, hidden: false, en: 'Flashcard Peek', zh: '待复习闪卡' },
{ id: 'inst_vigil', order: 2, hidden: false, en: 'Quick Focus Timer', zh: '快速专注计时' },
{ id: 'inst_omen', order: 3, hidden: false, en: 'Upcoming Deadlines', zh: '近期任务与大考' }
];
const OPUS_STAGES = ['Draft', 'Notes', 'Guide', 'Complete'];
function subjMatches(recSubjId, sid) {
const r = String(recSubjId || '');
return r === sid || r === `ps_${sid}`;
}
function computeCourseOpuses(storeOverride) {
const store = storeOverride || getStore();
if (!store) return [];
const subs = store.activeSubjects?.() || [];
const fNotes = (store.all?.('folio_note') || []).filter((n) => n && !n._del && !n.unspoken);
const rawNotes = (store.all?.('notes') || []).filter((n) => n && !n._del && !n.unspoken);
const cards = (store.all?.('flashcards') || []).filter((c) => c && !c._del);
const mistakes = (store.all?.('mistakes') || []).filter((m) => m && !m._del);
const sessions = (store.all?.('studySessions') || []).filter((s) => s && !s._del);
return subs.map((s) => {
const sid = s.id;
const notesCount = fNotes.filter((n) => subjMatches(n.subjectId, sid)).length
+ rawNotes.filter((n) => subjMatches(n.subjectId, sid)).length;
const cardsCount = cards.filter((c) => subjMatches(c.subjectId, sid)).length;
const mistakesCount = mistakes.filter((m) => subjMatches(m.subjectId, sid)).length;
const focusMins = sessions
.filter((ss) => subjMatches(ss.subjectId, sid))
.reduce((acc, ss) => acc + Math.max(0, Number(ss.minutes) || 0), 0);
const weight = notesCount * 2 + cardsCount + mistakesCount + Math.floor(focusMins / 25);
const stage = weight >= 8 ? 'Complete' : weight >= 4 ? 'Guide' : weight >= 2 ? 'Notes' : 'Draft';
return {
subjectId: sid,
name: store.subjectName?.(sid) || s.name || sid,
color: store.subjectColor?.(sid) || s.color || '#d4b06a',
notesCount,
cardsCount,
mistakesCount,
focusMins,
weight,
stage
};
});
}
function compileSubjectBroadsheet(subjectId, deps = {}) {
const store = deps.store || getStore();
if (!store || !subjectId) return { ok: false };
const sName = store.subjectName?.(subjectId) || subjectId;
const notes = [
...(store.all?.('folio_note') || []),
...(store.all?.('notes') || [])
].filter((n) => n && !n._del && !n.unspoken && subjMatches(n.subjectId, subjectId));
const cards = (store.all?.('flashcards') || []).filter((c) => c && !c._del && subjMatches(c.subjectId, subjectId));
const mistakes = (store.all?.('mistakes') || []).filter((m) => m && !m._del && subjMatches(m.subjectId, subjectId));
const lines = [
`# ${sName} — Study Summary`,
'',
`## Notes (${notes.length})`,
...(notes.length
? notes.slice(0, 12).map((n) => `- **${n.title || 'Untitled'}**: ${String(n.body || '').replace(/\s+/g, ' ').slice(0, 140)}`)
: ['- (None saved yet)']),
'',
`## Flashcards (${cards.length})`,
...(cards.length
? cards.slice(0, 12).map((c) => `- **Q:** ${c.front || ''} · **A:** ${c.back || ''}`)
: ['- (No flashcards yet)']),
'',
`## Mistake Log (${mistakes.length})`,
...(mistakes.length
? mistakes.slice(0, 10).map((m) => `- **${m.topic || m.title || 'Error'}**: ${m.fix || m.correction || m.notes || ''}`)
: ['- (No mistakes recorded)'])
];
const nowIso = new Date().toISOString();
const added = store.add?.('folio_note', {
title: `${sName} — Study Summary`,
body: lines.join('\n'),
subjectId: `ps_${subjectId}`,
category: 'summary',
tags: ['summary', 'guide'],
updatedAt: nowIso,
createdAt: nowIso
});
return added
? { ok: true, note: added, undo: () => store.remove?.('folio_note', added.id) }
: { ok: false };
}
function renderInstrumentBody(instId, ctx, zh) {
const store = getStore();
const u = getU();
if (instId === 'inst_principia') {
const out = el('div', { className: 'chip mono', text: 'x^2 - 5x + 6 = 0 -> x = 2, 3' });
const inp = el('input', {
type: 'text',
className: 'input',
placeholder: zh ? '输入表达式如 integrate(x^2, x)' : 'e.g. diff(x^3, x) or 2^10',
'aria-label': 'Principia expression'
});
const run = () => {
const val = inp.value.trim();
if (!val) return;
const res = evaluateCasExpression(val);
out.textContent = res.ok ? res.formatted : (zh ? '无法化简' : 'Cannot evaluate');
};
inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') run(); });
return el('div', 'stack',
el('div', 'row', inp, el('button', { type: 'button', className: 'btn btn--xs btn--primary', text: '=', onClick: run })),
out
);
}
if (instId === 'inst_echo') {
const today = u?.today?.() || new Date().toISOString().slice(0, 10);
const due = (store?.all?.('flashcards') || []).filter((c) => c && !c._del && (!c.nextReview || c.nextReview <= today));
const headCard = due[0];
if (!headCard) {
return el('div', 'stack',
el('span', { className: 'cmdk__meta', text: zh ? '今日暂无待复习卡片。' : 'No flashcards due right now.' }),
el('button', { type: 'button', className: 'btn btn--xs', text: zh ? '前往闪卡复习' : 'Open Flashcards', onClick: () => ctx.navigate?.('study', 'recall') })
);
}
const ans = el('div', { className: 'cmdk__meta', hidden: true, text: headCard.back || '' });
return el('div', 'stack',
el('strong', { text: headCard.front || '' }),
ans,
el('div', 'row',
el('button', { type: 'button', className: 'btn btn--xs btn--soft', text: zh ? '揭示答案' : 'Reveal', onClick: () => { ans.hidden = !ans.hidden; } }),
el('button', { type: 'button', className: 'btn btn--xs', text: `${due.length} due →`, onClick: () => ctx.navigate?.('study', 'recall') })
)
);
}
if (instId === 'inst_vigil') {
return el('div', 'stack',
el('span', { className: 'cmdk__meta', text: zh ? '开始 25 分钟无干扰专注计时。' : 'Start a focused 25-minute timer without distraction.' }),
el('div', 'row',
el('button', {
type: 'button',
className: 'btn btn--xs btn--primary',
text: zh ? '开始 25m 专注' : 'Start 25m Focus',
onClick: () => startFocusTask({ id: 'atelier_vigil', kind: 'free', title: zh ? '快速专注' : 'Quick Focus', estMinutes: 25, withBreath: false })
}),
el('button', { type: 'button', className: 'btn btn--xs', text: zh ? '打开专注计时' : 'Open Focus Timer', onClick: () => ctx.navigate?.('study', 'focus') })
)
);
}
const days = Number(store?.settings?.()?.foresightHorizonDays) || 14;
const openHw = (store?.all?.('homework') || []).filter((h) => h && !h._del && h.status !== 'done').length;
const exams = (store?.all?.('countdowns') || []).filter((c) => c && !c._del).length;
return el('div', 'stack',
el('span', {
className: 'cmdk__meta',
text: zh
? `未来 ${days} 天：${openHw} 项待办任务 · ${exams} 场考试倒计时`
: `Next ${days} days: ${openHw} open tasks · ${exams} upcoming exams`
}),
el('button', { type: 'button', className: 'btn btn--xs', text: zh ? '查看今日计划' : 'Open Today', onClick: () => ctx.navigate?.('today') })
);
}
function renderAtelierTopSection(ctx = {}, onRefresh) {
const store = getStore();
const u = getU();
const zh = isZh();
const rawOrdered = store?.orderedTools
? store.orderedTools(ATELIER_INSTRUMENTS)
: ATELIER_INSTRUMENTS.map((d, idx) => ({ tool: d, order: idx, hidden: false, fav: false }));
const ordered = rawOrdered.map((entry, idx) => ({
...(entry.tool || entry),
order: entry.order ?? idx,
hidden: Boolean(entry.hidden),
fav: Boolean(entry.fav)
}));
const visible = ordered.filter((tItem) => !tItem.hidden);
const cfgBar = el('div', 'row row--wrap',
...ordered.map((item, idx) => {
const label = zh ? item.zh : item.en;
return el('button', {
type: 'button',
className: `chip${!item.hidden ? ' is-active' : ''}`,
text: `${idx + 1}. ${label}`,
onClick: () => {
store?.setToolFlag?.(item.id, 'hidden', !item.hidden);
onRefresh?.();
}
});
})
);
const arrangementCard = el('div', {
className: 'card card--pad stack',
'data-testid': 'atelier-arrangement-table'
},
el('div', 'row row--between row--wrap',
el('div', 'card__title',
createPixelIcon('decision', 10),
el('span', { text: zh ? '置顶快捷工具' : 'Pinned Quick Tools' })
),
el('span', { className: 'cmdk__meta', text: zh ? '点击标签切换显示或隐藏' : 'Toggle quick widgets (saved automatically)' })
),
cfgBar,
visible.length
? el('div', 'atelier-arr-grid',
...visible.map((item, pos) => el('div', { className: 'card card--quiet card--pad stack', 'data-instrument': item.id },
el('div', 'row row--between',
el('strong', { text: zh ? item.zh : item.en }),
el('button', {
type: 'button',
className: 'btn btn--xs btn--ghost',
text: pos > 0 ? '↑ Pin' : 'Hide',
onClick: () => {
if (pos > 0) {
const reordered = [item.id, ...ordered.map((o) => o.id).filter((id) => id !== item.id)];
store?.setToolOrder?.(reordered);
store?.setToolFlag?.(item.id, 'hidden', false);
} else {
store?.setToolFlag?.(item.id, 'hidden', true);
}
onRefresh?.();
}
})
),
renderInstrumentBody(item.id, ctx, zh)
))
)
: el('p', { className: 'cmdk__meta', text: zh ? '所有快捷工具已隐藏，点击上方标签重新显示。' : 'All quick widgets hidden — click any pill above to show it.' })
);
const opuses = computeCourseOpuses(store);
const opusBody = opuses.length
? el('div', 'stack', ...opuses.map((op) => el('div', {
className: 'kv-row',
style: { gap: '8px', flexWrap: 'wrap', minWidth: 0, maxWidth: '100%', overflow: 'hidden' }
},
el('div', { className: 'row', style: { minWidth: 0, flex: '1 1 200px', flexWrap: 'wrap', gap: '6px' } },
el('span', { className: 'taskrow__dot', style: { background: op.color, flexShrink: '0' } }),
el('strong', { style: { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '100%' }, text: op.name }),
el('span', { className: 'chip opus-pill', style: { flexShrink: '0' }, text: op.stage }),
el('span', { className: 'cmdk__meta mono', style: { flexShrink: '0' }, text: `${op.notesCount}n · ${op.cardsCount}c · ${op.focusMins}m` })
),
el('button', {
type: 'button',
className: 'btn btn--xs btn--soft',
'data-testid': 'opus-compile-broadsheet',
style: { flexShrink: '0', maxWidth: '100%' },
text: zh ? '保存汇总页' : 'Save Summary',
onClick: () => {
const res = compileSubjectBroadsheet(op.subjectId, { store, u });
if (res.ok) {
showToast(t('toast_saved'), 'ok', {
label: t('undo'),
onClick: () => { res.undo?.(); onRefresh?.(); }
});
onRefresh?.();
}
}
})
)))
: el('p', { className: 'cmdk__meta', text: zh ? '先于设置或课表中添加学科，即可追踪进度。' : 'Add subjects in Settings or Hours to track subject progress.' });
const opusShelf = el('div', {
className: 'card card--quiet card--pad stack',
'data-testid': 'atelier-opus-shelf'
},
el('div', 'row row--between row--wrap',
el('div', 'card__title',
createPixelIcon('preserve', 10),
el('span', { text: zh ? '学科进度 · 草稿 → 笔记 → 指南 → 完成' : 'Subject Progress · Draft → Notes → Guide → Complete' })
),
el('div', { className: 'row', style: { gap: '6px' } },
el('span', { className: 'cmdk__meta', text: zh ? '由笔记、闪卡与错题整理累积' : 'Built from your notes, flashcards & focus time' }),
createCardShadeControl('atelier-progress', null, opusBody, zh)
)
),
opusBody
);
return el('div', 'stack', arrangementCard, opusShelf);
}
Object.defineProperty(__exp, "computeCourseOpuses", { enumerable: true, get: () => computeCourseOpuses });
Object.defineProperty(__exp, "compileSubjectBroadsheet", { enumerable: true, get: () => compileSubjectBroadsheet });
Object.defineProperty(__exp, "renderAtelierTopSection", { enumerable: true, get: () => renderAtelierTopSection });
Object.defineProperty(__exp, "ATELIER_INSTRUMENTS", { enumerable: true, get: () => ATELIER_INSTRUMENTS });
Object.defineProperty(__exp, "OPUS_STAGES", { enumerable: true, get: () => OPUS_STAGES });
});
__def("features/study/study-hub.js", function(__req, __exp) {
const { clear, el } = __req("ui/dom.js");
const { icon } = __req("ui/icons.js");
const { isZh, t } = __req("core/i18n.js");
const { getStore } = __req("core/env.js");
const { getHomeWidgetIds, getSidebarModuleIds, toggleHomeWidget, toggleSidebarModule } = __req("core/widget-registry.js");
const { showToast } = __req("ui/toast.js");
const { recordFeatureInteraction, renderContextualTipBanner } = __req("ui/contextual-tips.js");
const { st } = __req("features/study/study-i18n.js");
const { renderFocusStudio } = __req("features/study/focus-studio.js");
const { renderRecordsStudio } = __req("features/study/records-studio.js");
const { renderMathLabStudio } = __req("features/study/math-studio.js");
const { renderRecallStudio } = __req("features/study/recall-studio.js");
const { renderWritingStudio } = __req("features/study/writing-studio.js");
const { renderUtilitiesStudio } = __req("features/study/utilities-studio.js");
const { renderAtelierTopSection } = __req("features/study/atelier-builder.js");
const TOOL_CATALOG = [
{ studioId: 'records', sub: 'records', modId: 'tool_gpa', cat: 'grades', icon: 'chart', titleKey: 'studio_records', descKey: 'studio_records_desc', canHome: true },
{ studioId: 'focus', sub: 'focus', modId: 'tool_focus', cat: 'focus', icon: 'clock', titleKey: 'studio_focus', descKey: 'studio_focus_desc', canHome: true },
{ studioId: 'math', sub: 'math', modId: 'tool_math', cat: 'math', icon: 'calc', titleKey: 'studio_math', descKey: 'studio_math_desc', canHome: true },
{ studioId: 'recall', sub: 'recall', modId: 'tool_recall', cat: 'learn', icon: 'cards', titleKey: 'studio_recall', descKey: 'studio_recall_desc', canHome: true },
{ studioId: 'writing', sub: 'writing', modId: 'tool_writing', cat: 'learn', icon: 'pen', titleKey: 'studio_writing', descKey: 'studio_writing_desc', canHome: true },
{ studioId: 'utilities', sub: 'utilities', modId: 'tool_elements', cat: 'ref', icon: 'grid', titleKey: 'studio_utils', descKey: 'studio_utils_desc', canHome: true },
{ studioId: 'formulas', sub: 'utilities:formulas', modId: 'tool_formulas', cat: 'ref', icon: 'notes', en: 'Formula Sheet', zh: '公式速查表', descEn: 'Physics, chemistry & custom LaTeX/math formulas.', descZh: '数理化核心公式与自定义公式库。', canHome: true },
{ studioId: 'mistakes', sub: 'utilities:mistakes', modId: 'tool_mistakes', cat: 'learn', icon: 'edit', en: 'Mistake Log', zh: '错题本', descEn: 'Review homework corrections & recurring mistake takeaways.', descZh: '沉淀作业订正错因与考前复习要点。', canHome: true },
{ studioId: 'countdown', sub: 'utilities:countdown', modId: 'tool_countdown', cat: 'grades', icon: 'calendar', en: 'Exam Countdowns', zh: '考试倒计时', descEn: 'Track upcoming midterms, finals, and AP/IB milestones.', descZh: '追踪期中、期末与重要大考倒计时。', canHome: true },
{ studioId: 'printhub', sub: 'utilities:printhub', modId: 'tool_printhub', cat: 'ref', icon: 'tasks', en: 'Print Hub', zh: '打印中心', descEn: 'Clean printable weekly planner, timetable & formula sheets.', descZh: '生成高清晰可打印周计划、课表与公式单。', canHome: false }
];
function renderStudyFeature(ctx) {
const parts = String(ctx.sub || '').split(':');
const studioId = parts[0];
const utilSub = parts[1] || '';
if (studioId) {
const backBar = el('div', 'row row--between',
el('button', {
type: 'button',
className: 'btn btn--sm btn--ghost',
text: st('back_to_study'),
onClick: () => ctx.navigate('study', '')
})
);
let panel;
if (studioId === 'focus') panel = renderFocusStudio(ctx);
else if (studioId === 'records') panel = renderRecordsStudio();
else if (studioId === 'math') panel = renderMathLabStudio();
else if (studioId === 'recall') panel = renderRecallStudio(ctx);
else if (studioId === 'writing') panel = renderWritingStudio();
else if (studioId === 'utilities') panel = renderUtilitiesStudio(utilSub);
else return renderStudyFeature({ ...ctx, sub: '' });
return el('div', 'stack', backBar, panel);
}
const store = getStore();
const root = el('div', 'stack');
let query = '';
let activeCat = 'all';
const tipBanner = renderContextualTipBanner('study');
const topSlot = el('div');
const gridSlot = el('div', { className: 'tool-catalog-grid studio-grid', 'data-testid': 'tools-catalog-grid' });
const zh = isZh();
const searchInp = el('input', {
type: 'search',
className: 'input',
'data-testid': 'tools-catalog-search',
placeholder: zh ? '搜索工具（如 GPA、函数图像、错题本、元素周期表）…' : 'Search tools (GPA, Grapher, Mistake Log, Periodic Table)…',
'aria-label': t('search'),
style: { flex: '1 1 220px' }
});
const cats = [
['all', zh ? '全部' : 'All'],
['grades', zh ? '成绩与大考' : 'Grades & Exams'],
['focus', zh ? '专注计时' : 'Focus'],
['math', zh ? '数学与函数' : 'Math & Grapher'],
['learn', zh ? '记忆与错题' : 'Recall & Mistakes'],
['ref', zh ? '理科速查' : 'Reference']
];
const catBtns = new Map();
const catSeg = el('div', { className: 'seg', role: 'tablist', 'data-testid': 'tools-catalog-cats', style: { flexWrap: 'wrap' } },
...cats.map(([cid, lbl]) => {
const b = el('button', {
type: 'button',
role: 'tab',
'aria-selected': String(activeCat === cid),
className: `seg__btn${activeCat === cid ? ' is-active' : ''}`,
text: lbl,
onClick: () => {
activeCat = cid;
for (const [k, btn] of catBtns.entries()) {
btn.classList.toggle('is-active', k === activeCat);
btn.setAttribute('aria-selected', String(k === activeCat));
}
drawCards();
}
});
catBtns.set(cid, b);
return b;
})
);
const drawCards = () => {
clear(gridSlot);
const sbIds = getSidebarModuleIds(store);
const hwIds = getHomeWidgetIds(store);
const q = query.trim().toLowerCase();
const matches = TOOL_CATALOG.filter((item) => {
if (activeCat !== 'all' && item.cat !== activeCat) return false;
if (!q) return true;
const title = item.titleKey ? st(item.titleKey) : (zh ? item.zh : item.en);
const desc = item.descKey ? st(item.descKey) : (zh ? item.descZh : item.descEn);
return `${title} ${desc}`.toLowerCase().includes(q);
});
if (!matches.length) {
gridSlot.appendChild(el('div', 'card empty', icon('search', 20), el('span', { text: t('cmd_empty') })));
return;
}
for (const item of matches) {
const title = item.titleKey ? st(item.titleKey) : (zh ? item.zh : item.en);
const desc = item.descKey ? st(item.descKey) : (zh ? item.descZh : item.descEn);
const inSidebar = sbIds.includes(item.modId);
const inHome = hwIds.includes(item.modId);
const pinSbBtn = el('button', {
type: 'button',
className: `chip${inSidebar ? ' is-active' : ''}`,
'data-testid': `tool-pin-sidebar-${item.modId}`,
'aria-pressed': String(inSidebar),
text: inSidebar ? (zh ? '✓ 已在侧边栏' : '✓ In Sidebar') : (zh ? '+ 固定侧边栏' : '+ Pin Sidebar'),
onClick: (e) => {
e.stopPropagation();
recordFeatureInteraction('tool_sidebar_pin');
toggleSidebarModule(store, item.modId);
ctx.refreshChrome?.();
drawCards();
showToast(
!inSidebar
? (zh ? `已固定至侧边栏：${title}` : `Pinned to Sidebar: ${title}`)
: (zh ? `已从侧边栏移除：${title}` : `Unpinned from Sidebar: ${title}`),
'ok'
);
}
});
const pinHomeBtn = item.canHome
? el('button', {
type: 'button',
className: `chip${inHome ? ' is-active' : ''}`,
'data-testid': `tool-pin-home-${item.modId}`,
'aria-pressed': String(inHome),
text: inHome ? (zh ? '✓ 首页组件' : '✓ On Home') : (zh ? '+ 首页组件' : '+ Pin Home'),
onClick: (e) => {
e.stopPropagation();
recordFeatureInteraction('widget_customize');
toggleHomeWidget(store, item.modId);
drawCards();
}
})
: null;
gridSlot.appendChild(el('div', {
className: 'tool-cat-card studio-card',
'data-studio': item.studioId,
role: 'button',
tabIndex: 0,
onClick: () => ctx.navigate('study', item.sub),
onKeydown: (e) => {
if ((e.key === 'Enter' || e.key === ' ') && e.target === e.currentTarget) {
e.preventDefault();
ctx.navigate('study', item.sub);
}
}
},
el('div', 'stack',
el('div', 'row row--between',
el('div', 'row', icon(item.icon, 20), el('strong', { text: title })),
el('span', { className: 'cmdk__meta', text: '→' })
),
el('span', { className: 'cmdk__meta', text: desc })
),
el('div', 'row row--wrap', pinSbBtn, pinHomeBtn)));
}
};
searchInp.addEventListener('input', () => {
query = searchInp.value;
drawCards();
});
const drawTop = () => {
clear(topSlot);
topSlot.appendChild(renderAtelierTopSection(ctx, () => { drawTop(); drawCards(); }));
};
drawTop();
drawCards();
root.appendChild(tipBanner);
root.appendChild(topSlot);
root.appendChild(el('div', 'tasks-glass-card',
el('div', 'row row--between row--wrap', searchInp),
catSeg
));
root.appendChild(gridSlot);
return root;
}
Object.defineProperty(__exp, "renderStudyFeature", { enumerable: true, get: () => renderStudyFeature });
});
__def("features/today/today-view.js", function(__req, __exp) {
const { clear, el, patchKeyedList } = __req("ui/dom.js");
const { icon } = __req("ui/icons.js");
const { isZh, t } = __req("core/i18n.js");
const { st } = __req("features/study/study-i18n.js");
const { getStore, getSync, getU } = __req("core/env.js");
const { computeEffortBudget, formatCapLabel, getUnifiedTasks, parseCustomCapDuration, rescheduleOverdue, setTaskDone } = __req("core/tasks.js");
const { getSilencePref, setSilencePref } = __req("core/theme.js");
const { resolveEffortHorizon } = __req("core/usage-log.js");
const { getChunk } = __req("core/chunks.js");
const { ensureStudyLoaded } = __req("core/loader.js");
const { renderQuickCapture, renderTaskRow } = __req("features/tasks/task-ui.js");
const { showToast } = __req("ui/toast.js");
const { openDialog } = __req("ui/dialog.js");
const { getNextUpcomingAlarm } = __req("core/alarms.js");
const { openAlarmPanelLazy } = __req("ui/alarm-stub.js");
const { createPixelIcon } = __req("ui/pixel-icons.js");
const { flyCapsuleToTarget } = __req("ui/tag-drag.js");
const { startFocusTask } = __req("ui/focus-dock.js");
const { getComputeClient } = __req("core/compute-client.ts");
const { buildScheduleInputFromStore, computeAdaptiveSchedule } = __req("planner/scheduler.ts");
const { createCardShadeControl } = __req("ui/card-shade.js");
const { openHolidaysManagerModal } = __req("ui/holidays-modal.js");
const { renderContextualTipBanner } = __req("ui/contextual-tips.js");
let selectedDay = '';
let showMonth = false;
let monthCursor = '';
let lastTodayKey = '';
let todayMode = 'today';
function resetTodayState() {
selectedDay = '';
showMonth = false;
monthCursor = '';
lastTodayKey = '';
todayMode = 'today';
}
function parseHmMin(hhmm) {
const m = String(hhmm || '').match(/^(\d{1,2}):(\d{2})/);
if (!m) return NaN;
return Number(m[1]) * 60 + Number(m[2]);
}
function buildNowCard(today) {
const store = getStore();
const cur = store.currentPeriod?.();
const nxt = store.nextPeriod?.();
const lessons = store.lessonsFor?.(today) || [];
const nowM = Math.floor(new Date().getHours() * 60 + new Date().getMinutes());
const card = el('div', 'hero-now card--quiet');
if (cur?.entry) {
const subj = store.subjectName(cur.subjectId || cur.entry.subjectId) || cur.entry.subjectName || '';
const endMin = parseHmMin(cur.end || cur.period?.end);
const rem = Number.isFinite(endMin) ? Math.max(1, endMin - nowM) : 1;
card.appendChild(el('span', { className: 'hero-now__eyebrow', text: st('now_eyebrow') }));
card.appendChild(el('div', { className: 'hero-now__title', text: subj }));
card.appendChild(el('div', {
className: 'hero-now__meta',
text: st('ends_in', { m: rem, room: cur.room || cur.entry.room || '—' })
}));
} else if (nxt?.entry) {
const subj = store.subjectName(nxt.subjectId || nxt.entry.subjectId) || nxt.entry.subjectName || '';
const startMin = parseHmMin(nxt.start || nxt.period?.start);
const wait = Number.isFinite(startMin) ? Math.max(1, startMin - nowM) : 1;
card.appendChild(el('span', { className: 'hero-now__eyebrow', text: st('up_next_eyebrow') }));
card.appendChild(el('div', { className: 'hero-now__title', text: subj }));
card.appendChild(el('div', {
className: 'hero-now__meta',
text: st('starts_in', { m: wait, room: nxt.room || nxt.entry.room || '—' })
}));
} else {
card.appendChild(el('span', { className: 'hero-now__eyebrow', text: lessons.length ? t('today') : st('no_classes_today') }));
card.appendChild(el('div', { className: 'hero-now__title', text: st('after_school_title') }));
card.appendChild(el('div', { className: 'hero-now__meta', text: st('after_school_sub') }));
}
const nextBell = getNextUpcomingAlarm();
if (nextBell) {
card.appendChild(el('button', {
type: 'button',
className: 'chip alarm-today-pill',
'data-testid': 'today-next-bell',
onClick: () => openAlarmPanelLazy()
}, icon('clock', 15), el('span', { text: `${st('alarm_next_bell')}: ${nextBell.time} · ${nextBell.shortTitle}` })));
}
return card;
}
function buildBudgetCard(budget, onRefresh, horizon = 'today') {
const store = getStore();
const u = getU();
const pct = Math.min(100, Math.round(budget.ratio * 100));
const fillCls = budget.status === 'heavy' ? 'progress__fill is-over'
: budget.status === 'steady' ? 'progress__fill is-warn' : 'progress__fill';
const PRESETS = [60, 90, 120, 180];
const isCustomActive = !PRESETS.includes(budget.capMins);
const caps = PRESETS.map((m) => el('button', {
type: 'button',
className: `chip${budget.capMins === m ? ' is-active' : ''}`,
text: m >= 60 && m % 60 === 0 ? `${m / 60}h` : `${m}m`,
onClick: () => {
store.setSettings({ dailyCapMins: m });
onRefresh();
}
}));
const customInp = el('input', {
type: 'text',
className: 'input mono',
'data-testid': 'budget-custom-input',
value: isCustomActive ? formatCapLabel(budget.capMins) : '',
placeholder: st('budget_custom_ph'),
style: { width: '88px', minHeight: '26px', padding: '2px 6px', fontSize: '12px' }
});
const submitCustom = () => {
const mins = parseCustomCapDuration(customInp.value);
if (mins === null) {
showToast(st('budget_custom_err'), 'warn');
customInp.focus?.();
return;
}
store.setSettings({ dailyCapMins: mins });
onRefresh();
};
const customForm = el('div', {
className: 'row',
'data-testid': 'budget-custom-form',
style: { gap: '4px', marginTop: '4px' }
},
customInp,
el('button', {
type: 'button',
className: 'btn btn--xs btn--primary',
'data-testid': 'budget-custom-apply',
text: t('done'),
onClick: submitCustom
})
);
customForm.hidden = true;
customInp.addEventListener('keydown', (e) => {
if (e.key === 'Enter') { e.preventDefault(); submitCustom(); }
else if (e.key === 'Escape') { customForm.hidden = true; }
});
const customBtn = el('button', {
type: 'button',
className: `chip${isCustomActive ? ' is-active' : ''}`,
'data-testid': 'budget-custom-chip',
text: isCustomActive ? formatCapLabel(budget.capMins) : st('budget_custom'),
onClick: () => {
customForm.hidden = !customForm.hidden;
if (!customForm.hidden) {
customInp.focus?.();
customInp.select?.();
}
}
});
const titleKey = horizon === 'today' ? 'budget_title_today' : 'budget_title';
const statusKey = horizon === 'today' && (budget.status === 'clear' || budget.status === 'steady')
? `budget_${budget.status}_today`
: `budget_${budget.status}`;
return el('div', 'card card--quiet card--pad budget-card',
el('div', 'budget-card__row',
el('strong', { 'data-testid': 'budget-title', text: st(titleKey) }),
el('span', { className: 'mono', text: `${u.fmtMinutes(budget.openMins)} / ${u.fmtMinutes(budget.capMins)}` })
),
el('div', 'progress', el('div', { className: fillCls, style: { width: `${pct}%` } })),
el('div', 'budget-card__row',
el('span', { className: 'cmdk__meta', text: st(statusKey) }),
el('div', { className: 'chips' }, ...caps, customBtn)
),
customForm,
el('div', 'row row--between',
el('span', { className: 'cmdk__meta', text: st('digest_title') }),
el('span', { className: 'chip chip--ok', text: st('digest_val', { mins: budget.weekFocusMins, done: budget.completedCount }) })
)
);
}
function buildForgivenessBanner(overdueCount, onRefresh, horizon = 'today') {
const store = getStore();
const u = getU();
const today = u.today();
const tomorrow = u.addDays(today, 1);
const move = (targetDay) => {
const res = rescheduleOverdue(targetDay, { store, u });
onRefresh();
if (res.count > 0) {
globalThis.__notifyStudyValley?.('forgiven');
showToast(st('forgive_moved', { n: res.count }), 'ok', {
label: t('undo'),
onClick: () => {
res.undo();
onRefresh();
}
});
}
};
const forgetAll = () => {
const overdue = getUnifiedTasks({ includeDone: false }, { store }).filter((tk) => tk.dueDate && tk.dueDate < today);
const undos = overdue.map((tk) => setTaskDone(tk, true, { store }));
onRefresh();
if (undos.length) {
showToast(t('toast_deleted'), 'ok', {
label: t('undo'),
onClick: () => { undos.forEach((fn) => fn()); onRefresh(); }
});
}
};
return el('div', 'card card--pad forgiveness-card stack',
el('div', { className: 'card__title', text: st('forgive_title', { n: overdueCount }) }),
el('p', { className: 'cmdk__meta', text: st(horizon === 'today' ? 'forgive_sub_today' : 'forgive_sub') }),
el('div', 'row row--wrap',
el('button', {
type: 'button',
className: 'btn btn--sm btn--primary',
'data-testid': 'forgive-today-btn',
text: st(horizon === 'today' ? 'forgive_today' : 'forgive_tonight'),
onClick: () => move(today)
}),
el('button', { type: 'button', className: 'btn btn--sm', text: st('forgive_tomorrow'), onClick: () => move(tomorrow) }),
el('button', { type: 'button', className: 'btn btn--sm btn--ghost', 'data-testid': 'forgive-forget-btn', text: isZh() ? '删除逾期项' : 'Delete Overdue', onClick: forgetAll })
)
);
}
function buildAdaptivePlanCard(today, store, u, onRefresh) {
const zh = isZh();
const openTasks = getUnifiedTasks({ includeDone: false }, { store });
const openByKey = new Map();
for (const tk of openTasks) {
openByKey.set(`${tk.kind}:${tk.id}`, tk);
openByKey.set(tk.id, tk);
}
const allTodayPlans = (store.all('plans') || []).filter((p) => p && !p._del && p.dayKey === today);
const validPlans = [];
const orphanPlans = [];
for (const p of allTodayPlans) {
const live = p.taskId ? (openByKey.get(`${p.taskKind || 'homework'}:${p.taskId}`) || openByKey.get(p.taskId)) : null;
if (live) {
validPlans.push({
...p,
title: live.title || p.title,
subjectId: live.subjectId ?? p.subjectId ?? ''
});
} else {
orphanPlans.push(p);
}
}
let purgedOrphans = false;
for (const p of orphanPlans) {
if (p.autoAdaptive) {
store.remove('plans', p.id);
purgedOrphans = true;
}
}
if (purgedOrphans) getSync()?.now?.();
const plannedMinsByKey = new Map();
for (const p of validPlans) {
const key = `${p.taskKind || 'homework'}:${p.taskId}`;
plannedMinsByKey.set(key, (plannedMinsByKey.get(key) || 0) + (Number(p.minutes) || 0));
}
let plansFresh = validPlans.length > 0 && orphanPlans.length === 0;
if (plansFresh) {
for (const tk of openTasks) {
if (!tk.dueDate || tk.dueDate <= today) {
if (!plannedMinsByKey.has(`${tk.kind}:${tk.id}`)) { plansFresh = false; break; }
}
}
}
if (plansFresh) {
for (const [key, pm] of plannedMinsByKey.entries()) {
const tk = openByKey.get(key);
const est = Number(tk?.estMinutes) || 25;
if (Math.abs(pm - est) >= 5) { plansFresh = false; break; }
}
}
const previewOut = plansFresh
? { blocks: validPlans, todayBlocks: validPlans.slice().sort((a, b) => (a.startMin || 0) - (b.startMin || 0)), overloadMins: 0, suggestions: [] }
: computeAdaptiveSchedule(buildScheduleInputFromStore(store, u));
const todayBlocks = (previewOut.todayBlocks || []).slice(0, 8);
const reflowBtn = el('button', {
type: 'button',
className: 'btn btn--xs btn--primary',
'data-testid': 'today-reflow-btn',
text: zh ? '重决时序' : 'Redecide Hours',
onClick: async () => {
reflowBtn.disabled = true;
try {
const input = buildScheduleInputFromStore(store, u);
const out = await getComputeClient().planSchedule(input);
const prevPlans = (store.all('plans') || []).filter((p) => p && !p._del).map((p) => ({ ...p }));
const addedIds = [];
for (const oldP of prevPlans) store.remove('plans', oldP.id);
for (const blk of out.blocks || []) {
const added = store.add('plans', { ...blk, autoAdaptive: true });
if (added?.id) addedIds.push(added.id);
}
const scheduledSet = new Set((out.todayBlocks || []).map((b) => `${b.taskKind}:${b.taskId}`));
const tomorrow = u.addDays(today, 1);
const shifted = [];
for (const col of ['homework', 'todos']) {
const kind = col === 'todos' ? 'todo' : 'homework';
for (const tk of store.all(col) || []) {
if (!tk || tk._del || tk.done) continue;
const due = tk.dueDate || tk.due || '';
if (due && due < today && !scheduledSet.has(`${kind}:${tk.id}`)) {
shifted.push({ col, id: tk.id, prevDueDate: tk.dueDate, prevDue: tk.due });
store.patch(col, tk.id, { dueDate: tomorrow, due: tomorrow });
}
}
}
store.flush?.();
onRefresh();
showToast(
zh ? `已重决 ${out.todayBlocks.length} 个时辰` : `Redecided ${out.todayBlocks.length} hours`,
'ok',
{
label: t('undo'),
onClick: () => {
for (const nid of addedIds) store.remove('plans', nid);
for (const oldP of prevPlans) {
const { id: _oldId, ...rest } = oldP;
store.add('plans', rest);
}
for (const sh of shifted) {
store.patch(sh.col, sh.id, { dueDate: sh.prevDueDate || '', due: sh.prevDue || '' });
}
onRefresh();
}
}
);
} finally {
reflowBtn.disabled = false;
}
}
});
const rows = todayBlocks.length
? todayBlocks.map((b) => el('div', { className: 'kv-row', 'data-testid': 'adaptive-plan-block' },
el('div', null,
el('strong', { text: `${b.title}${b.partLabel ? ` (${b.partLabel})` : ''}` }),
el('div', { className: 'cmdk__meta mono', text: `${b.startTime}–${b.endTime} · ${b.minutes}m` })
),
el('button', {
type: 'button',
className: 'btn btn--xs btn--soft',
text: zh ? '▶ 专注' : '▶ Focus',
onClick: () => startFocusTask({
id: b.taskId,
kind: b.taskKind || 'homework',
title: b.title,
subjectId: b.subjectId || '',
estMinutes: b.minutes || 25
})
})
))
: [el('div', { className: 'cmdk__meta', text: zh ? '暂无待决时序，点击「重决时序」推演今日。' : 'No hours queued today — select Redecide Hours to project.' })];
const metaChips = el('div', 'row row--wrap',
plansFresh ? el('span', { className: 'chip chip--ok', text: zh ? '日程已就绪' : 'Schedule Ready' }) : null,
previewOut.overloadMins > 0
? el('span', { className: 'chip chip--danger', text: zh ? `过重 +${previewOut.overloadMins}m` : `Overweight +${previewOut.overloadMins}m` })
: null
);
const bodyEl = el('div', 'stack',
...rows,
...(previewOut.suggestions || []).slice(0, 1).map((msg) => el('div', { className: 'cmdk__meta', text: msg }))
);
return el('div', { className: 'card card--quiet card--pad stack', 'data-testid': 'today-adaptive-plan' },
el('div', 'card__head',
el('div', 'card__title', icon('today', 16), el('span', { text: zh ? '推演时序' : 'Predicted Hours' })),
el('div', 'row', metaChips, reflowBtn, createCardShadeControl('today-predicted', null, bodyEl, zh))
),
bodyEl
);
}
function openEventDialogLazy(dayKey, onSaved, existingEv = null) {
const study = getChunk('study');
if (study?.openEventDialog) {
study.openEventDialog(dayKey, onSaved, existingEv);
return;
}
ensureStudyLoaded().then((ok) => {
if (ok) getChunk('study')?.openEventDialog?.(dayKey, onSaved, existingEv);
});
}
function renderTodayView(ctx) {
const store = getStore();
const u = getU();
const today = u.today();
if (lastTodayKey && lastTodayKey !== today) {
selectedDay = today;
monthCursor = today;
}
lastTodayKey = today;
if (!selectedDay || !u.isValidDateKey(selectedDay)) selectedDay = today;
if (!monthCursor || !u.isValidDateKey(monthCursor)) monthCursor = today;
const root = el('div', 'stack');
const topBody = el('div', 'tasklist');
const seeAllBtn = el('button', {
type: 'button',
className: 'btn btn--xs btn--soft',
onClick: () => ctx.navigate('tasks', 'list')
});
const topTitleEl = el('span', { 'data-testid': 'top3-title', text: st('top3_title_today') });
const topCard = el('div', { className: 'card', 'data-testid': 'today-top-card' },
el('div', 'card__head',
el('div', 'card__title', icon('today', 16), topTitleEl),
seeAllBtn
),
topBody
);
const topSig = (tk) => `${tk.kind}|${tk.done ? 1 : 0}|${tk.title}|${tk.dueDate || ''}|${tk.subjectId || ''}|${tk.raw?.category || ''}|${tk.priority || ''}|${tk.estMinutes || 0}|${Array.isArray(tk.raw?.attachments) ? tk.raw.attachments.map((a) => a.id).join(',') : ''}`;
const rerender = () => {
clear(root);
root.appendChild(buildContent());
};
function buildContent() {
const horizon = resolveEffortHorizon(new Date());
const budget = computeEffortBudget(today, undefined, { store, u });
const frag = document.createDocumentFragment();
const silenceOn = getSilencePref();
const zh = isZh();
if (ctx?.sub === 'calendar' && todayMode === 'today') {
todayMode = 'month';
showMonth = true;
}
const qn = budget.topQueue.length;
topTitleEl.textContent = qn === 0
? (zh ? '今日抉择' : 'Decisions')
: qn === 1
? (zh ? '一项抉择' : 'One Decision')
: qn === 2
? (zh ? '两项抉择' : 'Two Decisions')
: (horizon === 'today' ? st('top3_title_today') : st('top3_title'));
const modeDefs = [
['today', zh ? '今日' : 'Today'],
['month', zh ? '月历' : 'Month'],
['week', zh ? '周视图' : 'Week'],
['agenda', zh ? '议程' : 'Agenda']
];
const modeBar = el('div', { className: 'seg', role: 'tablist', 'data-testid': 'today-mode-bar' },
...modeDefs.map(([mId, lbl]) => el('button', {
type: 'button',
role: 'tab',
'data-testid': `today-mode-${mId}`,
'aria-selected': String(todayMode === mId),
className: `seg__btn${todayMode === mId ? ' is-active' : ''}`,
text: lbl,
onClick: () => {
todayMode = mId;
showMonth = (mId === 'month');
rerender();
}
}))
);
const jumpTodayBtn = el('button', {
type: 'button',
className: 'btn btn--xs btn--soft',
'data-testid': 'today-jump-btn',
text: zh ? '回到今天' : 'Today',
onClick: () => {
selectedDay = today;
monthCursor = today.slice(0, 7);
rerender();
}
});
frag.appendChild(renderContextualTipBanner('today', {
onAction: () => openHolidaysManagerModal(rerender)
}));
frag.appendChild(el('div', 'vanir-filter-strip',
el('div', 'row row--wrap', modeBar, jumpTodayBtn),
el('button', {
type: 'button',
className: `btn btn--xs${silenceOn ? ' btn--primary' : ' btn--ghost'}`,
'data-testid': 'decisions-silence-btn',
'aria-pressed': String(silenceOn),
onClick: () => { setSilencePref(!getSilencePref()); rerender(); }
}, icon('silence', 16), el('span', { text: silenceOn ? (zh ? '免打扰: 开' : 'Quiet: ON') : (zh ? '免打扰' : 'Quiet') }))
));
const holidays = (store.all('holidays') || []).filter((h) => h && !h._del);
const activeHol = u.holidayOn ? u.holidayOn(today, holidays) : null;
const nextDay = u.nextSchoolDay ? u.nextSchoolDay(today, holidays) : u.addDays(today, 1);
frag.appendChild(el('div', { className: 'card card--pad row row--between row--wrap', 'data-testid': 'today-school-day-banner' },
el('span', {
className: 'cmdk__meta',
text: activeHol
? (zh ? `假期：${activeHol.name || '休息日'} · 下次上学：${nextDay}（截止日期已自动顺延）` : `Holiday: ${activeHol.name || 'Break'} · Next school day: ${nextDay} (deadlines auto-shifted)`)
: (zh ? `下次上学：${nextDay}` : `Next school day: ${nextDay}`)
}),
el('button', {
type: 'button',
className: 'btn btn--xs btn--soft',
'data-testid': 'today-add-holiday-btn',
text: zh ? '+ 假期' : '+ Holiday',
onClick: () => openHolidaysManagerModal(rerender)
})
));
if (todayMode === 'agenda') {
const agendaCard = el('div', { className: 'card card--pad stack', 'data-testid': 'today-agenda-view' });
let any = false;
for (let i = 0; i < 14; i++) {
const dk = u.addDays(today, i);
const hws = store.homeworkFor(dk);
const evs = store.eventsFor(dk);
const hol = u.holidayOn ? u.holidayOn(dk, holidays) : null;
if (!hws.length && !evs.length && !hol) continue;
any = true;
agendaCard.appendChild(el('div', 'stack',
el('strong', { text: `${dk}${hol ? ` · ${hol.name}` : ''}` }),
...evs.map((ev) => el('div', { className: 'cmdk__meta', text: `• ${ev.time ? ev.time + ' ' : ''}${ev.title}` })),
...hws.map((hw) => el('div', { className: 'cmdk__meta', text: `• ${hw.title} (${store.subjectName(hw.subjectId) || t('quick_hw')})` }))
));
}
if (!any) agendaCard.appendChild(el('div', { className: 'empty', text: t('task_empty') }));
frag.appendChild(agendaCard);
return frag;
}
if (todayMode === 'today') {
frag.appendChild(el('div', 'today-grid',
buildNowCard(today),
buildBudgetCard(budget, rerender, horizon)
));
}
const horizonDays = Number(store.settings()?.foresightHorizonDays) || 14;
const horizonEnd = u.addDays(today, horizonDays);
const openH = getUnifiedTasks({ includeDone: false }, { store }).filter((tk) => tk.dueDate && tk.dueDate <= horizonEnd);
const totalHMin = openH.reduce((acc, tk) => acc + (Number(tk.estMinutes) || 25), 0);
const horizonExams = (store.all('countdowns') || []).filter((c) => c && !c._del && (!c.date || c.date <= horizonEnd));
const dueCardsAll = store.all('flashcards').filter((c) => c && !c._del && (!c.nextReview || c.nextReview <= horizonEnd));
frag.appendChild(el('div', {
className: 'card card--quiet card--pad row row--between row--wrap',
'data-testid': 'long-horizon-foresight-strip'
},
el('div', 'row',
icon('chart', 15),
el('strong', { text: zh ? `${horizonDays}日负荷概览` : `${horizonDays}d Workload Outlook` }),
el('span', {
className: 'cmdk__meta',
text: zh
? `${openH.length} 项任务 (${u.fmtMinutes(totalHMin)}) · ${horizonExams.length} 场考试 · ${dueCardsAll.length} 张待复习闪卡`
: `${openH.length} tasks (${u.fmtMinutes(totalHMin)}) · ${horizonExams.length} upcoming exams · ${dueCardsAll.length} flashcards due`
})
),
el('button', {
type: 'button',
className: 'btn btn--xs btn--ghost',
text: zh ? '工作量预测 →' : 'Forecast →',
onClick: () => ctx.navigate('tasks', 'forecast')
})));
frag.appendChild(renderQuickCapture({
onCreated: (added, flyMeta) => {
rerender();
if (flyMeta?.taskKey && flyMeta?.srcRect) {
const destEl = root.querySelector(`[data-task-key="${flyMeta.taskKey}"]`);
if (destEl) flyCapsuleToTarget(flyMeta.srcRect, destEl, flyMeta.summary || added?.title || '');
}
}
}));
if (budget.overdueCount > 0) {
frag.appendChild(buildForgivenessBanner(budget.overdueCount, rerender, horizon));
}
const dueCards = store.all('flashcards').filter((c) => c && !c._del && (!c.nextReview || c.nextReview <= today));
if (dueCards.length > 0) {
frag.appendChild(el('button', {
type: 'button',
className: 'btn btn--xs btn--soft',
'data-testid': 'today-due-recall-pill',
text: zh ? `待复习闪卡 · ${dueCards.length} 张 →` : `Flashcards Due · ${dueCards.length} →`,
onClick: () => ctx.navigate('study', 'recall')
}));
}
frag.appendChild(buildAdaptivePlanCard(today, store, u, rerender));
const allOpenCount = store.stats().open + (store.todoStats?.().open || 0);
seeAllBtn.textContent = st('see_all_tasks', { n: allOpenCount });
if (!budget.topQueue.length) {
patchKeyedList(topBody, [], (tk) => `${tk.kind}:${tk.id}`, () => el('div'));
topBody.appendChild(el('div', 'empty', icon('check', 24), el('span', { text: t('task_empty') })));
} else {
patchKeyedList(
topBody,
budget.topQueue,
(tk) => `${tk.kind}:${tk.id}`,
(tk) => {
const r = renderTaskRow(tk, { onMutate: rerender });
r.setAttribute('data-sig', topSig(tk));
return r;
},
(existingRow, tk) => {
const ns = topSig(tk);
if (existingRow.getAttribute?.('data-sig') === ns) return existingRow;
const r = renderTaskRow(tk, { onMutate: rerender });
r.setAttribute('data-sig', ns);
return r;
}
);
}
frag.appendChild(topCard);
const weekStart = u.weekStartKey(selectedDay, store.settings().weekStartMonday !== false);
const weekDays = [];
const todosForDay = (dk) => (typeof store.todosFor === 'function'
? store.todosFor(dk)
: store.all('todos').filter((td) => td && !td._del && !td.done && td.dueDate === dk));
for (let i = 0; i < 7; i++) {
const k = u.addDays(weekStart, i);
const hasTask = store.homeworkFor(k).length > 0 || todosForDay(k).length > 0;
const hasEv = store.eventsFor(k).length > 0;
const dt = u.fromKey(k);
weekDays.push(el('button', {
type: 'button',
className: `weekstrip__day${k === today ? ' is-today' : ''}${k === selectedDay ? ' is-selected' : ''}`,
onClick: () => {
selectedDay = k;
monthCursor = k;
rerender();
}
},
el('span', { className: 'weekstrip__dow', text: u.weekdayShort(k, isZh() ? 'zh' : 'en') }),
el('span', { className: 'weekstrip__num', text: String(dt.getDate()) }),
el('span', 'weekstrip__dots',
hasTask ? el('span', 'weekstrip__dot') : null,
hasEv ? el('span', 'weekstrip__dot') : null
)));
}
const dayDetail = el('div', 'stack');
const dayLessons = store.lessonsFor(selectedDay);
const dayHw = store.homeworkFor(selectedDay);
const dayTodos = todosForDay(selectedDay);
const dayEvents = store.eventsFor(selectedDay);
if (dayLessons.length) {
dayDetail.appendChild(el('div', 'chips chips--scroll',
...dayLessons.map((l) => {
const pLbl = l.period?.label || (l.period?.index ? `P${l.period.index}` : '');
return el('span', {
className: 'chip',
text: `${pLbl} ${store.subjectName(l.subjectId)}`.trim()
});
})
));
}
for (const ev of dayEvents) {
dayDetail.appendChild(el('div', 'kv-row',
el('button', {
type: 'button',
className: 'btn btn--xs btn--ghost',
text: `${ev.time ? ev.time + ' · ' : ''}${ev.title}${ev.repeat && ev.repeat !== 'none' ? ` (${ev.repeat})` : ''}`,
onClick: () => openEventDialogLazy(selectedDay, rerender, ev)
}),
el('button', {
type: 'button',
className: 'btn btn--xs btn--ghost',
text: t('delete'),
onClick: () => {
store.remove('events', ev.id);
rerender();
}
})
));
}
for (const h of dayHw) {
dayDetail.appendChild(el('div', 'kv-row',
el('span', { text: `${h.title} (${store.subjectName(h.subjectId) || t('quick_hw')})` }),
el('span', { className: 'mono cmdk__meta', text: `${h.estMinutes || 30}m` })
));
}
for (const td of dayTodos) {
dayDetail.appendChild(el('div', 'kv-row',
el('span', { text: `${td.title} (${store.subjectName(td.subjectId) || t('quick_todo')})` }),
el('span', { className: 'mono cmdk__meta', text: `${td.estMinutes || 20}m` })
));
}
if (!dayLessons.length && !dayEvents.length && !dayHw.length && !dayTodos.length) {
dayDetail.appendChild(el('div', { className: 'cmdk__meta', text: t('task_empty') }));
}
const calBody = el('div', 'card__body',
el('div', 'weekstrip', ...weekDays),
dayDetail
);
if (showMonth) {
const renderDrawer = getChunk('study')?.renderMonthDrawer;
if (renderDrawer) {
calBody.appendChild(renderDrawer({
monthCursor,
selectedDay,
onCursor: (next) => { monthCursor = next; rerender(); },
onSelectDay: (k) => { selectedDay = k; rerender(); }
}));
} else {
ensureStudyLoaded().then((ok) => { if (ok && showMonth) rerender(); });
}
}
frag.appendChild(el('div', 'card',
el('div', 'card__head',
el('div', 'card__title', icon('calendar', 16), el('span', { text: u.formatDateLong(selectedDay, isZh() ? 'zh' : 'en') })),
el('div', 'row',
el('button', {
type: 'button',
className: 'btn btn--xs',
text: st('add_event'),
onClick: () => openEventDialogLazy(selectedDay, rerender)
}),
el('button', {
type: 'button',
className: 'btn btn--xs btn--soft',
text: showMonth ? st('hide_month') : st('month_toggle'),
onClick: () => { showMonth = !showMonth; rerender(); }
})
)
),
calBody
));
return frag;
}
rerender();
return root;
}
Object.defineProperty(__exp, "resetTodayState", { enumerable: true, get: () => resetTodayState });
Object.defineProperty(__exp, "renderTodayView", { enumerable: true, get: () => renderTodayView });
});
__def("features/tasks/tasks-extras.js", function(__req, __exp) {
const { clear, el } = __req("ui/dom.js");
const { icon } = __req("ui/icons.js");
const { isZh, t } = __req("core/i18n.js");
const { st } = __req("features/study/study-i18n.js");
const { getStore, getSync, getU } = __req("core/env.js");
const { normalizePriority } = __req("core/parser.js");
const { getUnifiedTasks, invalidateAdaptivePlans, setTaskDone } = __req("core/tasks.js");
const { getTaskWorkflowStatus, setTaskWorkflowStatus, syncCorrectionToMistakeLog } = __req("features/tasks/task-workflow.js");
const { openTaskEditor } = __req("features/tasks/task-ui.js");
const { showToast } = __req("ui/toast.js");
const { playSuccessChime, playUiTick } = __req("core/audio.js");
const { recordFeatureInteraction } = __req("ui/contextual-tips.js");
const { downloadAttachment, formatFileSize, openAttachment, readFileAsAttachment, syncTaskAttachmentsMeta } = __req("core/attachments.js");
function formatEstShort(mins) {
const n = Math.max(0, Math.round(Number(mins) || 0));
if (!n) return '—';
if (n < 60) return `${n}m`;
const h = Math.floor(n / 60);
const r = n % 60;
return r ? `${h}h ${r}m` : `${h}h`;
}
function formatDueShort(dueDate, u, zh) {
if (!dueDate) return '—';
const today = u.today();
const diff = u.diffDays(today, dueDate);
if (diff === 0) return t('today');
if (diff === 1) return t('tomorrow');
try {
const parts = String(dueDate).split('-').map(Number);
const dt = new Date(parts[0], parts[1] - 1, parts[2]);
if (diff > 1 && diff <= 6) {
return dt.toLocaleDateString(zh ? 'zh-CN' : 'en-US', { weekday: 'short' });
}
return dt.toLocaleDateString(zh ? 'zh-CN' : 'en-US', { day: 'numeric', month: 'short' });
} catch (_) {
return u.formatDateShort(dueDate, zh ? 'zh' : 'en');
}
}
function workflowMeta(wf, zh) {
if (wf === 'done') return { label: zh ? '已完成' : 'Done', cls: 'chip chip--ok', next: 'todo' };
if (wf === 'correction') return { label: zh ? '订正' : 'Correction', cls: 'chip chip--correction', next: 'done' };
if (wf === 'in_progress') return { label: zh ? '进行中' : 'In Progress', cls: 'chip chip--inprogress', next: 'correction' };
return { label: zh ? '待办' : 'To Do', cls: 'chip', next: 'in_progress' };
}
function makeSubjectPill(tk, store) {
if (!tk.subjectId) return el('span', { className: 'chip', text: isZh() ? '未分类' : 'Unassigned' });
const name = store.subjectName(tk.subjectId);
const col = store.subjectColor(tk.subjectId);
if (!name) return el('span', { className: 'chip', text: isZh() ? '未分类' : 'Unassigned' });
return el('span', { className: 'taskrow__subj', style: { '--subj-col': col } },
el('span', { className: 'taskrow__dot', style: { background: col, '--subj-col': col } }),
el('span', { text: name })
);
}
function renderTasksNotionTable(items, { onMutate }) {
const store = getStore();
const u = getU();
const zh = isZh();
if (!items.length) {
return el('div', { className: 'card empty', 'data-testid': 'tasks-notion-table' }, icon('check', 24), el('span', { text: t('task_empty') }));
}
const headers = zh
? ['完成', '标题', '科目', '类型', '状态', '截止', '优先级', '预计']
: ['Done', 'Title', 'Subject', 'Type', 'Status', 'Due', 'Priority', 'Est.'];
const tbody = el('tbody');
for (const tk of items) {
const wf = getTaskWorkflowStatus(tk);
const wm = workflowMeta(wf, zh);
const priVal = tk.raw?.priority === 'high' || tk.hwPriority === 'ui' ? (zh ? '高' : 'High')
: (tk.raw?.priority === 'low' || tk.hwPriority === 'nui' ? (zh ? '低' : 'Low') : (zh ? '普通' : 'Normal'));
const checkBtn = el('button', {
type: 'button',
role: 'checkbox',
'aria-checked': String(Boolean(tk.done)),
'aria-label': tk.done ? t('undo') : t('done'),
className: `taskrow__check${tk.done ? ' is-done' : ''}`,
onClick: (e) => {
e.stopPropagation();
const undo = setTaskDone(tk, !tk.done, { store });
playSuccessChime();
onMutate();
showToast(!tk.done ? `${t('done')}: ${tk.title}` : t('toast_restored'), 'ok', { label: t('undo'), onClick: () => { undo(); onMutate(); } });
}
}, icon('check', 15));
const tr = el('tr', {
className: `ntable__row${tk.done ? ' is-done' : ''}`,
'data-task-key': `${tk.kind}:${tk.id}`,
onClick: () => openTaskEditor(tk, onMutate)
},
el('td', 'ntable__td-check', checkBtn),
el('td', { className: 'ntable__td-title', text: tk.title }),
el('td', null, makeSubjectPill(tk, store)),
el('td', null, el('span', { className: 'chip ntable__kind', text: tk.kind === 'homework' ? (zh ? '作业' : 'Homework') : (zh ? '待办' : 'To-Do') })),
el('td', null, el('button', {
type: 'button',
className: wm.cls,
text: wm.label,
onClick: (e) => {
e.stopPropagation();
recordFeatureInteraction('tasks_4state_or_correction');
setTaskWorkflowStatus(tk, wm.next, { store });
playUiTick();
onMutate();
}
})),
el('td', { className: 'ntable__muted', text: formatDueShort(tk.dueDate, u, zh) }),
el('td', null, el('span', { className: `chip${priVal === 'High' || priVal === '高' ? ' chip--danger' : ' ntable__pri'}`, text: priVal })),
el('td', { className: 'ntable__muted', text: formatEstShort(tk.estMinutes) })
);
tbody.appendChild(tr);
}
return el('div', { className: 'card vanir-study-table-wrap ntable-card', 'data-testid': 'tasks-notion-table' },
el('table', 'ntable',
el('thead', null, el('tr', null, ...headers.map((h) => el('th', { text: h })))),
tbody
)
);
}
function renderTasksKanbanBoard(openItems, doneItems, { onMutate }) {
const store = getStore();
const u = getU();
const zh = isZh();
const todoList = openItems.filter((tk) => getTaskWorkflowStatus(tk) === 'todo');
const progList = openItems.filter((tk) => getTaskWorkflowStatus(tk) === 'in_progress');
const corrList = openItems.filter((tk) => getTaskWorkflowStatus(tk) === 'correction');
const renderCard = (tk, colId) => {
const priVal = tk.raw?.priority === 'high' || tk.hwPriority === 'ui' ? (zh ? '高' : 'High')
: (tk.raw?.priority === 'low' || tk.hwPriority === 'nui' ? (zh ? '低' : 'Low') : (zh ? '普通' : 'Normal'));
const kindBadge = el('span', { className: 'kanban-badge kanban-badge--kind', text: tk.kind === 'homework' ? (zh ? '作业' : 'Homework') : (zh ? '待办' : 'To-Do') });
const priBadge = el('span', { className: `kanban-badge${priVal === 'High' || priVal === '高' ? ' kanban-badge--high' : ' kanban-badge--pri'}`, text: priVal });
const footBtns = [];
if (colId === 'todo') {
footBtns.push(el('button', {
type: 'button',
className: 'btn btn--xs kanban-act',
'data-testid': `kanban-start-${tk.id}`,
text: zh ? '开始 →' : 'Start →',
onClick: (e) => {
e.stopPropagation();
recordFeatureInteraction('tasks_4state_or_correction');
setTaskWorkflowStatus(tk, 'in_progress', { store });
playUiTick();
onMutate();
}
}));
} else if (colId === 'prog') {
footBtns.push(el('button', {
type: 'button',
className: 'btn btn--xs kanban-act kanban-act--corr',
'data-testid': `kanban-corr-${tk.id}`,
text: zh ? '订正 →' : 'Correction →',
onClick: (e) => {
e.stopPropagation();
recordFeatureInteraction('tasks_4state_or_correction');
const undo = setTaskWorkflowStatus(tk, 'correction', { store });
playUiTick();
onMutate();
showToast(zh ? `已移入订正并同步错题本：${tk.title}` : `Moved to Correction → Mistake Log: ${tk.title}`, 'ok', {
label: t('undo'),
onClick: () => { undo(); onMutate(); }
});
}
}));
footBtns.push(el('button', {
type: 'button',
className: 'btn btn--xs kanban-act kanban-act--done',
'data-testid': `kanban-done-${tk.id}`,
text: zh ? '完成 ✓' : 'Done ✓',
onClick: (e) => {
e.stopPropagation();
const undo = setTaskWorkflowStatus(tk, 'done', { store });
playSuccessChime();
onMutate();
showToast(`${t('done')}: ${tk.title}`, 'ok', { label: t('undo'), onClick: () => { undo(); onMutate(); } });
}
}));
} else if (colId === 'correction') {
footBtns.push(el('button', {
type: 'button',
className: 'btn btn--xs btn--ghost kanban-act',
'data-testid': `kanban-back-prog-${tk.id}`,
text: zh ? '← 进行中' : '← Active',
onClick: (e) => {
e.stopPropagation();
setTaskWorkflowStatus(tk, 'in_progress', { store });
playUiTick();
onMutate();
}
}));
footBtns.push(el('button', {
type: 'button',
className: 'btn btn--xs kanban-act kanban-act--done',
'data-testid': `kanban-done-${tk.id}`,
text: zh ? '订正完成 ✓' : 'Done ✓',
onClick: (e) => {
e.stopPropagation();
const undo = setTaskWorkflowStatus(tk, 'done', { store });
playSuccessChime();
onMutate();
showToast(`${t('done')}: ${tk.title}`, 'ok', { label: t('undo'), onClick: () => { undo(); onMutate(); } });
}
}));
} else {
footBtns.push(el('button', {
type: 'button',
className: 'btn btn--xs kanban-act',
'data-testid': `kanban-reopen-${tk.id}`,
text: zh ? '重开 ↺' : 'Reopen ↺',
onClick: (e) => {
e.stopPropagation();
const undo = setTaskWorkflowStatus(tk, 'todo', { store });
playUiTick();
onMutate();
showToast(t('toast_restored'), 'ok', { label: t('undo'), onClick: () => { undo(); onMutate(); } });
}
}));
}
const dueLabel = formatDueShort(tk.dueDate, u, zh);
return el('div', {
className: 'kanban-card',
'data-task-key': `${tk.kind}:${tk.id}`,
role: 'button',
tabIndex: 0,
onKeydown: (e) => { if (e.key === 'Enter' && e.target === e.currentTarget) openTaskEditor(tk, onMutate); },
onClick: () => openTaskEditor(tk, onMutate)
},
el('div', 'kanban-card__top', kindBadge, priBadge),
el('div', { className: 'kanban-card__title', text: tk.title }),
el('div', 'kanban-card__meta',
tk.subjectId ? makeSubjectPill(tk, store) : null,
colId === 'correction' ? el('span', { className: 'chip chip--correction', text: zh ? '错题本已关联' : 'Mistake Log' }) : null,
dueLabel !== '—' ? el('span', { className: 'kanban-card__due', text: dueLabel }) : null
),
el('div', 'kanban-card__foot', ...footBtns));
};
const mkCol = (id, label, badgeCls, list) => el('section', {
className: 'kanban-col',
'data-testid': `kanban-col-${id}`
},
el('header', 'kanban-col__head',
el('span', { className: `kanban-col__pill ${badgeCls}`, text: label }),
el('span', { className: 'kanban-col__count', text: String(list.length) })
),
el('div', 'kanban-col__list',
...(list.length
? list.slice(0, 40).map((tk) => renderCard(tk, id))
: [el('div', { className: 'kanban-empty', text: zh ? '暂无任务' : 'No items' })])
));
return el('div', { className: 'kanban-board', 'data-testid': 'tasks-kanban-board' },
mkCol('todo', zh ? '待办' : 'To Do', 'kanban-col__pill--todo', todoList),
mkCol('prog', zh ? '进行中' : 'In Progress', 'kanban-col__pill--prog', progList),
mkCol('correction', zh ? '订正' : 'Correction', 'kanban-col__pill--corr', corrList),
mkCol('done', zh ? '已完成' : 'Done', 'kanban-col__pill--done', doneItems)
);
}
function renderTasksCorrectionDesk(openItems, { onMutate }) {
const store = getStore();
const u = getU();
const zh = isZh();
const inProg = openItems.filter((tk) => getTaskWorkflowStatus(tk) === 'in_progress');
const corr = openItems.filter((tk) => getTaskWorkflowStatus(tk) === 'correction');
const todoCandidates = openItems.filter((tk) => getTaskWorkflowStatus(tk) === 'todo').slice(0, 5);
const root = el('div', { className: 'stack', 'data-testid': 'tasks-correction-view' });
const corrCard = el('div', { className: 'tasks-glass-card stack', 'data-testid': 'correction-stage-card' },
el('div', 'row row--between row--wrap',
el('div', 'row',
el('span', { className: 'chip chip--correction', text: zh ? '阶段 3 · 订正 → 错题本' : 'Stage 3 · Correction → Mistake Log' }),
el('span', { className: 'mono cmdk__meta', text: String(corr.length) })
),
el('span', { className: 'cmdk__meta', text: zh ? '进行中完成后进入订正，自动沉淀至错题本' : 'Post-In Progress review synced automatically to your Mistake Log' })
)
);
if (!corr.length) {
corrCard.appendChild(el('div', { className: 'kanban-empty', text: zh ? '当前无待订正作业。从下方「进行中」点击「进入订正 →」即可转入此处。' : 'No items in Correction yet. Advance an active In Progress assignment below into Correction →.' }));
} else {
for (const tk of corr) {
const mRec = syncCorrectionToMistakeLog({ ...tk.raw, id: tk.id, status: 'correction' }, store);
const fixInp = el('input', {
type: 'text',
className: 'input',
'data-testid': `correction-fix-input-${tk.id}`,
value: mRec?.fix || '',
placeholder: zh ? '记录错因或订正要点（自动同步至错题本）…' : 'Write mistake cause or correction takeaway (synced to Mistake Log)…',
style: { flex: '1 1 220px', minHeight: '34px' }
});
fixInp.addEventListener('change', () => {
if (mRec?.id) {
store.patch('mistakes', mRec.id, { fix: fixInp.value.trim() });
getSync()?.now?.();
showToast(t('toast_saved'), 'ok');
}
});
const sCol = tk.subjectId ? store.subjectColor(tk.subjectId) : '#f5c451';
corrCard.appendChild(el('div', { className: 'subj-mgr-row', 'data-testid': `correction-row-${tk.id}`, style: { '--subj-col': sCol } },
el('span', { className: 'subj-mgr-rail' }),
el('div', 'subj-mgr-main',
el('div', { className: 'row row--wrap', style: { gap: '8px', minWidth: 0 } },
el('strong', { text: tk.title }),
tk.subjectId ? makeSubjectPill(tk, store) : null,
el('span', { className: 'chip chip--correction', text: zh ? '订正中' : 'Correction' }),
tk.dueDate ? el('span', { className: 'cmdk__meta', text: formatDueShort(tk.dueDate, u, zh) }) : null
),
el('div', 'row',
el('button', {
type: 'button',
className: 'btn btn--xs btn--ghost',
text: zh ? '详情' : 'Edit',
onClick: () => openTaskEditor(tk, onMutate)
}),
el('button', {
type: 'button',
className: 'btn btn--xs kanban-act kanban-act--done',
'data-testid': `correction-complete-${tk.id}`,
text: zh ? '订正完成 ✓' : 'Mark Corrected ✓',
onClick: () => {
if (mRec?.id && fixInp.value.trim()) {
store.patch('mistakes', mRec.id, { fix: fixInp.value.trim(), reviewed: true });
}
const undo = setTaskWorkflowStatus(tk, 'done', { store });
playSuccessChime();
onMutate();
showToast(`${t('done')}: ${tk.title}`, 'ok', { label: t('undo'), onClick: () => { undo(); onMutate(); } });
}
})
)
),
el('div', 'row row--wrap', fixInp)
));
}
}
root.appendChild(corrCard);
const progCard = el('div', { className: 'tasks-glass-card stack', 'data-testid': 'inprogress-stage-card' },
el('div', 'row row--between row--wrap',
el('div', 'row',
el('span', { className: 'chip chip--inprogress', text: zh ? '阶段 2 · 进行中（跨截止日汇总）' : 'Stage 2 · In Progress (Unified Active Work)' }),
el('span', { className: 'mono cmdk__meta', text: String(inProg.length) })
),
el('span', { className: 'cmdk__meta', text: zh ? '跨不同时间段与截止日汇总当前正在推进的任务' : 'Aggregates active assignments across all deadlines & time slots' })
)
);
if (!inProg.length) {
progCard.appendChild(el('div', { className: 'kanban-empty', text: zh ? '暂无「进行中」任务。可从下方待办一键开始。' : 'No active In Progress items right now. Start one from To Do below.' }));
} else {
for (const tk of inProg) {
const sCol = tk.subjectId ? store.subjectColor(tk.subjectId) : '#38bdf8';
progCard.appendChild(el('div', { className: 'subj-mgr-row', 'data-testid': `inprogress-row-${tk.id}`, style: { '--subj-col': sCol } },
el('span', { className: 'subj-mgr-rail' }),
el('div', 'subj-mgr-main',
el('div', { className: 'row row--wrap', style: { gap: '8px', minWidth: 0 } },
el('strong', { text: tk.title }),
tk.subjectId ? makeSubjectPill(tk, store) : null,
tk.dueDate ? el('span', { className: 'chip', text: formatDueShort(tk.dueDate, u, zh) }) : null,
el('span', { className: 'mono cmdk__meta', text: formatEstShort(tk.estMinutes) })
),
el('div', 'row row--wrap',
el('button', {
type: 'button',
className: 'btn btn--xs kanban-act kanban-act--corr',
'data-testid': `inprogress-to-corr-${tk.id}`,
text: zh ? '进入订正 →' : 'Move to Correction →',
onClick: () => {
recordFeatureInteraction('tasks_4state_or_correction');
setTaskWorkflowStatus(tk, 'correction', { store });
playUiTick();
onMutate();
}
}),
el('button', {
type: 'button',
className: 'btn btn--xs kanban-act kanban-act--done',
text: zh ? '直接完成 ✓' : 'Done ✓',
onClick: () => {
const undo = setTaskWorkflowStatus(tk, 'done', { store });
playSuccessChime();
onMutate();
showToast(`${t('done')}: ${tk.title}`, 'ok', { label: t('undo'), onClick: () => { undo(); onMutate(); } });
}
})
)
)
));
}
}
root.appendChild(progCard);
if (todoCandidates.length) {
const startCard = el('div', { className: 'tasks-glass-card stack' },
el('span', { className: 'cmdk__meta', text: zh ? '从「待办」快速启动至「进行中」：' : 'Quick-start from To Do into In Progress:' }),
el('div', 'row row--wrap',
...todoCandidates.map((tk) => el('button', {
type: 'button',
className: 'btn btn--xs btn--soft',
'data-testid': `corrdesk-start-${tk.id}`,
text: `${zh ? '开始' : 'Start'}: ${tk.title.slice(0, 28)}`,
onClick: () => {
recordFeatureInteraction('tasks_4state_or_correction');
setTaskWorkflowStatus(tk, 'in_progress', { store });
playUiTick();
onMutate();
}
}))
)
);
root.appendChild(startCard);
}
return root;
}
function renderTasksFilesPane({ onMutate }) {
const store = getStore();
const zh = isZh();
const root = el('div', { className: 'stack', 'data-testid': 'tasks-files-pane' });
let q = '';
let subj = '';
const listWrap = el('div', 'files-list');
const collectFiles = () => {
const out = [];
for (const col of ['homework', 'todos', 'folio_note']) {
for (const rec of store.all(col)) {
if (!rec || rec._del || !Array.isArray(rec.attachments)) continue;
for (const att of rec.attachments) {
if (!att || !att.id) continue;
out.push({ att, col, rec });
}
}
}
return out.sort((a, b) => String(b.att.addedAt || '').localeCompare(String(a.att.addedAt || '')));
};
const drawFiles = () => {
clear(listWrap);
const items = collectFiles().filter(({ att, rec }) => {
if (subj && rec.subjectId !== subj && rec.subjectId !== `ps_${subj}`) return false;
if (q.trim()) {
const hay = `${att.name || ''} ${rec.title || ''}`.toLowerCase();
if (!hay.includes(q.trim().toLowerCase())) return false;
}
return true;
});
if (!items.length) {
listWrap.appendChild(el('div', 'card empty', icon('notes', 24), el('span', { text: zh ? '暂无附件，拖拽文件到上方即可保存。' : 'No attachments yet. Drop files above to save them to your vault.' })));
return;
}
for (const { att, col, rec } of items) {
const cleanSid = String(rec.subjectId || '').replace(/^ps_/, '');
const sCol = cleanSid ? store.subjectColor(cleanSid) : '';
const sName = cleanSid ? store.subjectName(cleanSid) : '';
listWrap.appendChild(el('div', { className: 'taskrow files-row', 'data-testid': 'files-vault-row' },
sCol ? el('span', { className: 'taskrow__rail', style: { background: sCol, '--rail-glow': sCol } }) : null,
el('div', 'taskrow__body',
el('div', { className: 'taskrow__title', text: att.name || 'File' }),
el('div', 'taskrow__meta',
sName ? el('span', { className: 'taskrow__subj', style: { '--subj-col': sCol } }, el('span', { className: 'taskrow__dot', style: { background: sCol, '--subj-col': sCol } }), el('span', { text: sName })) : null,
el('span', { className: 'chip', text: formatFileSize(att.size || 0) }),
el('span', { className: 'chip', text: rec.title || col })
)
),
el('div', 'taskrow__actions',
el('button', { type: 'button', className: 'btn btn--xs btn--soft', text: zh ? '打开' : 'Open', onClick: () => openAttachment(att, store) }),
el('button', { type: 'button', className: 'btn btn--xs', text: zh ? '下载' : 'Download', onClick: () => downloadAttachment(att, store) }),
el('button', {
type: 'button',
className: 'btn btn--xs btn--ghost',
'aria-label': t('delete'),
text: '×',
onClick: () => {
const next = (rec.attachments || []).filter((x) => x.id !== att.id);
store.patch(col, rec.id, { attachments: next });
if (col === 'homework' || col === 'todos') {
syncTaskAttachmentsMeta({ id: rec.id, kind: col === 'todos' ? 'todo' : 'homework', title: rec.title || '', subjectId: rec.subjectId || '' }, rec.attachments || [], next, store);
}
drawFiles();
onMutate();
}
})
)
));
}
};
const fileInp = el('input', {
type: 'file',
multiple: true,
hidden: true,
'data-testid': 'files-upload-input',
onChange: async () => {
await ingestFiles(Array.from(fileInp.files || []));
fileInp.value = '';
}
});
const ingestFiles = async (files) => {
if (!files.length) return;
const saved = [];
for (const f of files) {
try { saved.push(await readFileAsAttachment(f)); } catch (_) {}
}
if (!saved.length) return;
const rec = store.add('todos', {
title: saved.length === 1 ? saved[0].name : (zh ? `附件组 (${saved.length})` : `File bundle (${saved.length})`),
subjectId: subj || '',
dueDate: '',
priority: 'normal',
done: false,
attachments: saved,
createdAt: new Date().toISOString()
});
if (rec?.id) syncTaskAttachmentsMeta({ id: rec.id, kind: 'todo', title: rec.title, subjectId: rec.subjectId }, [], saved, store);
showToast(zh ? `已保存 ${saved.length} 个文件` : `Saved ${saved.length} file${saved.length === 1 ? '' : 's'}`, 'ok');
drawFiles();
onMutate();
};
const dropzone = el('div', { className: 'card files-dropzone', 'data-testid': 'files-dropzone' },
fileInp,
icon('plus', 20),
el('span', { text: zh ? '拖拽文件到此处，或点击上传至本地加密仓库' : 'Drop files here, or click to upload into your vault' }),
el('button', { type: 'button', className: 'btn btn--primary btn--sm', text: zh ? '+ 上传文件' : '+ Upload File', onClick: () => fileInp.click() })
);
dropzone.addEventListener('dragover', (e) => { e.preventDefault(); dropzone.classList.add('is-dragover'); });
dropzone.addEventListener('dragleave', () => dropzone.classList.remove('is-dragover'));
dropzone.addEventListener('drop', (e) => {
e.preventDefault();
dropzone.classList.remove('is-dragover');
ingestFiles(Array.from(e.dataTransfer?.files || []));
});
const subjSel = el('select', 'select',
el('option', { value: '', text: zh ? '— 科目 —' : '— Subject —' }),
...store.activeSubjects().map((s) => el('option', { value: s.id, text: store.subjectName(s.id) }))
);
subjSel.style.maxWidth = '200px';
subjSel.addEventListener('change', () => { subj = subjSel.value; drawFiles(); });
const searchInp = el('input', { type: 'search', className: 'input', placeholder: t('search'), 'aria-label': t('search') });
searchInp.style.maxWidth = '220px';
searchInp.addEventListener('input', () => { q = searchInp.value; drawFiles(); });
root.appendChild(dropzone);
root.appendChild(el('div', 'card card--pad row row--wrap row--between', subjSel, searchInp));
root.appendChild(listWrap);
drawFiles();
return root;
}
function renderForecastPane(viewState) {
const store = getStore();
const u = getU();
const today = u.today();
const out = el('div', 'stack');
const draw = () => {
clear(out);
const days = [];
const byKey = {};
for (let i = 0; i < 14; i++) {
const k = u.addDays(today, i);
const d = { key: k, idx: i, mins: 0, entries: [] };
days.push(d);
byKey[k] = d;
}
const open = getUnifiedTasks({ includeDone: false }, { store });
for (const task of open) {
if (!task.dueDate || !byKey[task.dueDate]) continue;
const target = byKey[task.dueDate];
const dur = Number(task.estMinutes) || 25;
if (viewState.wfMode === 'spread' && target.idx > 0 && task.kind === 'homework') {
const span = target.idx + 1;
const per = Math.floor(dur / span);
const rem = dur - per * span;
for (let j = 0; j < span; j++) {
const slice = per + (j < rem ? 1 : 0);
if (slice <= 0) continue;
days[j].mins += slice;
days[j].entries.push({ ...task, slice });
}
} else {
target.mins += dur;
target.entries.push({ ...task, slice: dur });
}
}
const maxBar = Math.max(viewState.wfCap, ...days.map((d) => d.mins), 60);
const busiest = days.reduce((best, d) => (d.mins > best.mins ? d : best), days[0]);
if (!viewState.selectedDay || !byKey[viewState.selectedDay]) viewState.selectedDay = busiest.key;
const toolbar = el('div', 'row row--between row--wrap',
el('div', { className: 'seg', role: 'tablist' }, ...[60, 90, 120, 180].map((m) => el('button', {
type: 'button',
role: 'tab',
'aria-selected': String(viewState.wfCap === m),
className: `seg__btn${viewState.wfCap === m ? ' is-active' : ''}`,
text: m >= 60 && m % 60 === 0 ? `${m / 60}h` : `${m}m`,
onClick: () => { viewState.wfCap = m; draw(); }
}))),
el('div', { className: 'seg', role: 'tablist' }, ...[['due', st('forecast_due')], ['spread', st('forecast_spread')]].map(([mode, lbl]) => el('button', {
type: 'button',
role: 'tab',
'aria-selected': String(viewState.wfMode === mode),
className: `seg__btn${viewState.wfMode === mode ? ' is-active' : ''}`,
text: lbl,
onClick: () => { viewState.wfMode = mode; draw(); }
})))
);
const bars = el('div', 'forecast-bars', ...days.map((d) => {
const h = Math.max(4, Math.round((d.mins / maxBar) * 100));
const over = d.mins > viewState.wfCap;
return el('button', {
type: 'button',
className: 'forecast-col',
onClick: () => { viewState.selectedDay = d.key; draw(); }
},
el('span', { className: 'mono cmdk__meta', text: d.mins ? `${d.mins}m` : '' }),
el('div', 'forecast-track', el('div', { className: `forecast-fill${over ? ' is-over' : ''}`, style: { height: `${h}%` } })),
el('span', { className: 'cmdk__meta', text: u.formatDateShort(d.key, isZh() ? 'zh' : 'en') }));
}));
const selDay = byKey[viewState.selectedDay] || days[0];
const inspector = el('div', 'stack',
el('div', 'row row--between',
el('strong', { text: `${u.formatDateLong(selDay.key, isZh() ? 'zh' : 'en')} (${selDay.mins}m)` }),
el('span', { className: 'chip', text: `${st('forecast_busiest')}: ${u.formatDateShort(busiest.key, isZh() ? 'zh' : 'en')} (${busiest.mins}m)` })
),
...(selDay.entries.length
? selDay.entries.map((e) => el('div', 'kv-row', el('span', { text: e.title }), el('span', { className: 'mono', text: `${e.slice}m` })))
: [el('div', { className: 'cmdk__meta', text: t('task_empty') })])
);
const horizonDays = Number(store.settings()?.foresightHorizonDays) || 14;
const hEnd = u.addDays(today, horizonDays);
const hTasks = open.filter((tk) => tk.dueDate && tk.dueDate <= hEnd).length;
const hStrip = el('div', {
className: 'card card--quiet card--pad row row--between',
'data-testid': 'long-horizon-foresight-strip'
},
el('strong', { text: isZh() ? `${horizonDays} 日远期视窗` : `${horizonDays}d Long-Horizon Window` }),
el('span', { className: 'cmdk__meta', text: isZh() ? `视窗内任务：${hTasks} 项` : `Projected tasks in horizon: ${hTasks}` }));
out.appendChild(hStrip);
out.appendChild(el('div', 'card card--quiet',
el('div', 'card__head', el('div', 'card__title', icon('chart', 16), el('span', { text: st('task_tab_forecast') }))),
el('div', 'card__body', toolbar, bars, inspector)
));
};
draw();
return out;
}
function renderMatrixPane() {
const store = getStore();
const root = el('div', 'matrix-grid');
const quads = [
{ id: 'q1', tag: 'Q1', pri: 'ui', title: st('matrix_q1') },
{ id: 'q2', tag: 'Q2', pri: 'i', title: st('matrix_q2') },
{ id: 'q3', tag: 'Q3', pri: 'u', title: st('matrix_q3') },
{ id: 'q4', tag: 'Q4', pri: 'normal', title: st('matrix_q4') }
];
const draw = () => {
clear(root);
const open = getUnifiedTasks({ includeDone: false }, { store });
for (const q of quads) {
const items = open.filter((task) => {
if (q.id === 'q4') return task.hwPriority === 'normal' || task.hwPriority === 'low';
return task.hwPriority === q.pri;
});
const qBox = el('div', 'quad',
el('div', 'row row--between',
el('strong', { text: q.title }),
el('span', { className: 'chip', text: String(items.length) })
),
...(items.length ? items.map((task) => el('div', 'quad__item',
el('button', {
type: 'button',
className: 'truncate',
text: task.title,
onClick: () => openTaskEditor(task, draw)
}),
el('div', 'row', ...quads.map((dest) => el('button', {
type: 'button',
className: `btn btn--xs${dest.id === q.id ? ' btn--soft' : ' btn--ghost'}`,
disabled: dest.id === q.id,
text: dest.tag,
onClick: () => {
const col = task.kind === 'todo' ? 'todos' : 'homework';
store.patch(col, task.id, { priority: normalizePriority(dest.pri, task.kind) });
draw();
}
})))
)) : [el('span', { className: 'cmdk__meta', text: t('task_empty') })])
);
root.appendChild(qBox);
}
};
draw();
return root;
}
Object.defineProperty(__exp, "renderTasksNotionTable", { enumerable: true, get: () => renderTasksNotionTable });
Object.defineProperty(__exp, "renderTasksKanbanBoard", { enumerable: true, get: () => renderTasksKanbanBoard });
Object.defineProperty(__exp, "renderTasksCorrectionDesk", { enumerable: true, get: () => renderTasksCorrectionDesk });
Object.defineProperty(__exp, "renderTasksFilesPane", { enumerable: true, get: () => renderTasksFilesPane });
Object.defineProperty(__exp, "renderForecastPane", { enumerable: true, get: () => renderForecastPane });
Object.defineProperty(__exp, "renderMatrixPane", { enumerable: true, get: () => renderMatrixPane });
});
__def("features/tasks/tasks-view.js", function(__req, __exp) {
const { clear, el, patchKeyedList } = __req("ui/dom.js");
const { icon } = __req("ui/icons.js");
const { isZh, t } = __req("core/i18n.js");
const { getStore, getU } = __req("core/env.js");
const { getChunk } = __req("core/chunks.js");
const { ensureStudyLoaded } = __req("core/loader.js");
const { parseQuickLine } = __req("core/parser.js");
const { createTaskFromParsed, getUnifiedTasks } = __req("core/tasks.js");
const { getTaskWorkflowStatus } = __req("features/tasks/task-workflow.js");
const { openTaskEditor, renderTaskRow } = __req("features/tasks/task-ui.js");
const { renderTasksCorrectionDesk, renderTasksFilesPane, renderTasksKanbanBoard, renderTasksNotionTable } = __req("features/tasks/tasks-extras.js");
const { showToast } = __req("ui/toast.js");
const { playUiTick } = __req("core/audio.js");
const { recordFeatureInteraction, renderContextualTipBanner } = __req("ui/contextual-tips.js");
const { openHolidaysManagerModal } = __req("ui/holidays-modal.js");
const viewState = {
tab: 'homework',
filter: 'open',
viewMode: 'board',
includeHw: true,
subject: '',
search: '',
compDate: 'today',
compPri: 'normal',
compSubj: '',
wfCap: 90,
wfMode: 'due',
selectedDay: ''
};
function resetTasksViewState() {
viewState.tab = 'homework';
viewState.filter = 'open';
viewState.viewMode = 'board';
viewState.includeHw = true;
viewState.subject = '';
viewState.search = '';
viewState.compDate = 'today';
viewState.compPri = 'normal';
viewState.compSubj = '';
viewState.wfCap = 90;
viewState.wfMode = 'due';
viewState.selectedDay = '';
}
function makeProgressRingSvg(pct) {
const r = 27;
const circ = 2 * Math.PI * r;
const clamped = Math.max(0, Math.min(100, Number(pct) || 0));
const offset = circ * (1 - clamped / 100);
const NS = 'http://www.w3.org/2000/svg';
const svg = document.createElementNS(NS, 'svg');
svg.setAttribute('viewBox', '0 0 64 64');
svg.setAttribute('class', 'tasks-ring__svg');
svg.setAttribute('aria-hidden', 'true');
const track = document.createElementNS(NS, 'circle');
track.setAttribute('cx', '32');
track.setAttribute('cy', '32');
track.setAttribute('r', String(r));
track.setAttribute('class', 'tasks-ring__track');
svg.appendChild(track);
const arc = document.createElementNS(NS, 'circle');
arc.setAttribute('cx', '32');
arc.setAttribute('cy', '32');
arc.setAttribute('r', String(r));
arc.setAttribute('class', 'tasks-ring__arc');
arc.setAttribute('stroke-dasharray', `${circ.toFixed(2)}`);
arc.setAttribute('stroke-dashoffset', `${offset.toFixed(2)}`);
svg.appendChild(arc);
return svg;
}
function countVaultFiles(store) {
let n = 0;
for (const col of ['homework', 'todos', 'folio_note']) {
for (const r of store.all(col)) {
if (!r || r._del || !Array.isArray(r.attachments)) continue;
n += r.attachments.length;
}
}
return n;
}
function renderTasksView(ctx = {}) {
if (ctx.sub === 'forecast' || ctx.sub === 'matrix' || ctx.sub === 'todo' || ctx.sub === 'files') {
viewState.tab = ctx.sub;
if (viewState.tab === 'todo' && viewState.filter === 'done') viewState.filter = 'open';
if (viewState.tab === 'todo' && viewState.viewMode === 'correction') viewState.viewMode = 'list';
} else if (ctx.sub === 'correction') {
viewState.tab = 'homework';
viewState.viewMode = 'correction';
} else if (ctx.sub === 'board') {
viewState.tab = 'homework';
viewState.viewMode = 'board';
} else if (ctx.sub === 'list' || ctx.sub === 'homework') {
viewState.tab = 'homework';
if (viewState.filter === 'done') viewState.filter = 'open';
} else if (ctx.sub === 'done') {
viewState.tab = 'done';
viewState.filter = 'done';
}
const store = getStore();
const u = getU();
const zh = isZh();
const root = el('div', { className: 'stack tasks-root', 'data-testid': 'tasks-root' });
const workspace = el('div', 'tasks-workspace');
const mainCol = el('div', 'tasks-maincol');
const sideCol = el('aside', 'tasks-sidecol');
const listSlot = el('div', { className: 'tasks-data-slot', 'data-testid': 'tasks-list-slot' });
const kpiRow = el('div', { className: 'tasks-kpis', 'data-testid': 'tasks-kpi-grid' });
const ringCard = el('div', { className: 'tasks-ring-card', 'data-testid': 'tasks-progress-card' });
const composerSlot = el('div');
const filterSlot = el('div');
const listWrap = el('div', 'tasklist');
let composerInputRef = null;
const taskSig = (tk) => `${tk.kind}|${tk.done ? 1 : 0}|${tk.raw?.status || ''}|${tk.raw?.inProgress ? 1 : 0}|${tk.title}|${tk.dueDate || ''}|${tk.subjectId || ''}|${tk.raw?.category || ''}|${tk.priority || ''}|${tk.estMinutes || 0}|${Array.isArray(tk.raw?.attachments) ? tk.raw.attachments.map((a) => a.id).join(',') : ''}`;
const getModeTasks = () => {
const all = getUnifiedTasks({ includeDone: true }, { store });
const hwAll = all.filter((tk) => tk.kind === 'homework');
const tdAll = all.filter((tk) => tk.kind === 'todo');
const scopeAll = viewState.tab === 'todo'
? (viewState.includeHw ? all : tdAll)
: (viewState.tab === 'homework' ? hwAll : all);
return { all, hwAll, tdAll, scopeAll };
};
const tabBar = el('div', { className: 'seg seg--fill tasks-tabbar', role: 'tablist', 'data-testid': 'tasks-tabbar' });
const bridgeBar = el('div', { className: 'tasks-bridges', 'data-testid': 'tasks-bridges' });
const drawHeaderBars = () => {
const { all, hwAll } = getModeTasks();
const openHw = hwAll.filter((tk) => !tk.done).length;
const openTd = all.filter((tk) => tk.kind === 'todo' && !tk.done).length;
const doneAll = all.filter((tk) => tk.done).length;
const fileCnt = countVaultFiles(store);
clear(tabBar);
const tabs = [
['homework', 'tasks-tab-list', zh ? '作业' : 'Homework', openHw],
['todo', 'tasks-tab-todo', zh ? '待办' : 'To-Do', openTd > 0 ? openTd : null],
['files', 'tasks-tab-files', zh ? '文件' : 'Files', fileCnt > 0 ? fileCnt : null],
['done', 'tasks-tab-done', zh ? '已完成' : 'Finished', doneAll]
];
for (const [id, tid, label, cnt] of tabs) {
const active = viewState.tab === id;
tabBar.appendChild(el('button', {
type: 'button',
role: 'tab',
'data-testid': tid,
'aria-selected': String(active),
className: `seg__btn${active ? ' is-active' : ''}`,
onClick: () => {
viewState.tab = id;
if (id === 'done') viewState.filter = 'done';
else if (viewState.filter === 'done') viewState.filter = 'open';
playUiTick();
drawAll();
}
},
el('span', { text: label }),
cnt !== null ? el('span', { className: 'tasks-tab-count', text: String(cnt) }) : null));
}
clear(bridgeBar);
const mkBridge = (tid, ic, label, active, onClick) => el('button', {
type: 'button',
className: `tasks-bridge-pill${active ? ' is-active' : ''}`,
'data-testid': tid,
onClick
}, icon(ic, 15), el('span', { text: label }));
bridgeBar.appendChild(mkBridge('tasks-bridge-quickadd', 'plus', zh ? '快速添加' : 'Quick add', false, () => {
if (viewState.tab !== 'homework' && viewState.tab !== 'todo') {
viewState.tab = 'homework';
viewState.filter = 'open';
drawAll();
}
if (composerInputRef?.focus) composerInputRef.focus();
else openTaskEditor(null, drawAll);
}));
bridgeBar.appendChild(mkBridge('tasks-bridge-board', 'grid', zh ? '作业四阶看板' : '4-Stage Board', viewState.tab === 'homework' && viewState.viewMode === 'board', () => {
recordFeatureInteraction('tasks_4state_or_correction');
viewState.tab = 'homework';
viewState.viewMode = 'board';
drawAll();
}));
bridgeBar.appendChild(mkBridge('tasks-bridge-correction', 'edit', zh ? '订正与错题' : 'Correction Desk', viewState.tab === 'homework' && viewState.viewMode === 'correction', () => {
recordFeatureInteraction('tasks_4state_or_correction');
viewState.tab = 'homework';
viewState.viewMode = 'correction';
drawAll();
}));
bridgeBar.appendChild(mkBridge('tasks-bridge-holidays', 'calendar', zh ? '假期顺延' : 'Holidays', false, () => {
openHolidaysManagerModal(drawAll);
}));
bridgeBar.appendChild(mkBridge('tasks-bridge-plan', 'clock', zh ? '规划今晚' : 'Plan Tonight', false, () => {
if (ctx.navigate) ctx.navigate('today');
else globalThis.location.hash = '#today';
}));
bridgeBar.appendChild(mkBridge('tasks-tab-forecast', 'chart', zh ? '工作量预测' : 'Forecast', viewState.tab === 'forecast', () => {
viewState.tab = 'forecast';
drawAll();
}));
bridgeBar.appendChild(mkBridge('tasks-bridge-table', 'grid', zh ? '表格视图' : 'Notion Table', (viewState.tab === 'homework' || viewState.tab === 'todo') && viewState.viewMode === 'table', () => {
if (viewState.tab !== 'homework' && viewState.tab !== 'todo') viewState.tab = 'homework';
viewState.viewMode = 'table';
drawAll();
}));
bridgeBar.appendChild(mkBridge('tasks-tab-matrix', 'compass', zh ? '优先级矩阵' : 'Priority Matrix', viewState.tab === 'matrix', () => {
viewState.tab = 'matrix';
drawAll();
}));
};
const drawKpisAndRing = () => {
const today = u.today();
const { scopeAll } = getModeTasks();
const openCnt = scopeAll.filter((tk) => !tk.done).length;
const todayCnt = scopeAll.filter((tk) => !tk.done && tk.dueDate === today).length;
const priCnt = scopeAll.filter((tk) => !tk.done && (tk.raw?.priority === 'high' || tk.hwPriority === 'ui')).length;
const doneCnt = scopeAll.filter((tk) => tk.done).length;
const totalCnt = scopeAll.length;
const pct = totalCnt > 0 ? Math.round((doneCnt / totalCnt) * 100) : 0;
clear(kpiRow);
const kpiDefs = [
['OPEN', zh ? '待办' : 'OPEN', openCnt, 'open'],
['TODAY', zh ? '今日' : 'TODAY', todayCnt, 'today'],
['PRIORITY', zh ? '重要' : 'PRIORITY', priCnt, 'priority'],
['DONE', zh ? '完成' : 'DONE', doneCnt, 'done']
];
for (const [, lbl, val, targetFilter] of kpiDefs) {
kpiRow.appendChild(el('button', {
type: 'button',
className: 'tasks-kpi-tile',
'data-testid': `tasks-kpi-${targetFilter}`,
onClick: () => {
viewState.filter = targetFilter;
if (viewState.tab === 'done' && targetFilter !== 'done') viewState.tab = 'homework';
drawAll();
}
},
el('span', { className: 'tasks-kpi-tile__lbl', text: lbl }),
el('span', { className: 'tasks-kpi-tile__val', text: String(val) })));
}
clear(ringCard);
const ringTitle = viewState.tab === 'todo' ? (zh ? '待办' : 'To-Do')
: (viewState.tab === 'done' ? (zh ? '已完成' : 'Finished') : (zh ? '作业' : 'Homework'));
const ringSub = viewState.tab === 'todo'
? (zh ? '与科目联动的日常任务' : 'Daily tasks linked to your subjects')
: (zh ? '按科目整理的作业与考试' : 'Assignments & exams across subjects');
ringCard.appendChild(el('div', 'tasks-ring-card__head',
icon('check', 15),
el('span', { text: ringTitle })
));
ringCard.appendChild(el('div', 'tasks-ring-card__body',
el('div', 'tasks-ring__wrap',
makeProgressRingSvg(pct),
el('span', { className: 'tasks-ring__pct', text: `${pct}%` })
),
el('div', 'tasks-ring-card__meta',
el('div', { className: 'tasks-ring-card__done', text: `${zh ? '已完成' : 'Done'} · ${doneCnt} / ${totalCnt}` }),
el('div', { className: 'tasks-ring-card__sub', text: ringSub })
)
));
ringCard.appendChild(el('button', {
type: 'button',
className: 'btn btn--xs btn--soft tasks-reset-btn',
'data-testid': 'tasks-reset-progress-btn',
text: zh ? '重置进度环' : 'Reset Progress Ring',
onClick: () => {
store.setSettings({ progressResetAt: u.today() });
showToast(zh ? '已重置进度统计起点。' : 'Progress ring reset to today.', 'ok');
}
}));
};
const drawComposer = () => {
clear(composerSlot);
if (viewState.tab !== 'homework' && viewState.tab !== 'todo') {
composerInputRef = null;
return;
}
const isTodo = viewState.tab === 'todo';
const inp = el('input', {
type: 'text',
className: 'input tasks-comp__input',
'data-testid': 'tasks-composer-input',
placeholder: isTodo
? (zh ? '输入待办并按 Enter 添加…' : 'Add a to-do and press Enter...')
: (zh ? '输入作业并按 Enter 添加…' : 'Add homework and press Enter...'),
'aria-label': isTodo ? (zh ? '添加待办' : 'Add a to-do') : (zh ? '添加作业' : 'Add homework')
});
composerInputRef = inp;
const submit = () => {
const raw = inp.value.trim();
if (!raw) {
showToast(t('task_title_req'), 'warn');
inp.focus();
return;
}
const parsed = parseQuickLine(raw, { store, u, zh });
const dueDate = viewState.compDate === 'today' ? u.today()
: (viewState.compDate === 'tomorrow' ? u.addDays(u.today(), 1) : '');
const overrides = {
dueDate: parsed.dueDate || dueDate,
subjectId: parsed.subjectId || viewState.compSubj || '',
priority: viewState.compPri
};
const added = createTaskFromParsed(parsed, isTodo ? 'todo' : 'homework', overrides, { store, u });
if (added) {
inp.value = '';
playUiTick();
if (added.holidayShiftedFrom) {
showToast(
zh
? `${t('toast_saved')}: ${added.title}（已自动避开假期顺延至 ${added.dueDate}）`
: `${t('toast_saved')}: ${added.title} (shifted off holiday to ${added.dueDate})`,
'ok'
);
} else {
showToast(`${t('toast_saved')}: ${added.title}`, 'ok');
}
drawAll();
}
};
inp.addEventListener('keydown', (e) => {
if (e.key === 'Enter' && !e.isComposing) {
e.preventDefault();
submit();
}
});
const addBtn = el('button', {
type: 'button',
className: 'btn btn--primary tasks-comp__add',
'data-testid': 'tasks-composer-submit',
onClick: submit
}, icon('plus', 15), el('span', { text: isTodo ? (zh ? '添加待办' : 'Add to-do') : (zh ? '添加作业' : 'Add homework') }));
const detailsBtn = el('button', {
type: 'button',
className: 'btn tasks-comp__details',
'data-testid': 'tasks-composer-details',
onClick: () => openTaskEditor(null, drawAll)
}, icon('edit', 15), el('span', { text: zh ? '详情' : 'Details' }));
const dateSeg = el('div', { className: 'seg tasks-comp__seg', role: 'tablist' },
...[['today', zh ? '今日' : 'Today'], ['tomorrow', zh ? '明天' : 'Tomorrow'], ['none', zh ? '无日期' : 'No date']].map(([id, lbl]) => el('button', {
type: 'button',
role: 'tab',
'aria-selected': String(viewState.compDate === id),
className: `seg__btn${viewState.compDate === id ? ' is-active' : ''}`,
text: lbl,
onClick: () => { viewState.compDate = id; drawComposer(); }
}))
);
const priSeg = el('div', { className: 'seg tasks-comp__seg', role: 'tablist' },
...[['low', zh ? '低' : 'Low'], ['normal', zh ? '普通' : 'Normal'], ['high', zh ? '高' : 'High']].map(([id, lbl]) => el('button', {
type: 'button',
role: 'tab',
'aria-selected': String(viewState.compPri === id),
className: `seg__btn${viewState.compPri === id ? ' is-active' : ''}`,
text: lbl,
onClick: () => { viewState.compPri = id; drawComposer(); }
}))
);
const subjStrip = el('div', { className: 'tasks-subj-strip', 'data-testid': 'tasks-composer-subjects' },
el('button', {
type: 'button',
className: `tasks-subj-pill${!viewState.compSubj ? ' is-active' : ''}`,
text: zh ? '未分配' : 'Unassigned',
onClick: () => { viewState.compSubj = ''; drawComposer(); }
}),
...store.activeSubjects().map((s) => el('button', {
type: 'button',
className: `tasks-subj-pill${viewState.compSubj === s.id ? ' is-active' : ''}`,
style: { '--subj-col': s.color || '#5850ec' },
onClick: () => { viewState.compSubj = s.id; drawComposer(); }
},
el('span', { className: 'taskrow__dot', style: { background: s.color || '#5850ec', '--subj-col': s.color || '#5850ec' } }),
el('span', { text: store.subjectName(s.id) })))
);
composerSlot.appendChild(el('div', { className: 'tasks-glass-card tasks-comp', 'data-testid': 'tasks-inline-composer' },
el('div', 'tasks-comp__row1', inp, addBtn, detailsBtn),
el('div', 'tasks-comp__row2', dateSeg, priSeg),
subjStrip
));
};
const drawFilterCard = () => {
clear(filterSlot);
if (viewState.tab === 'files' || viewState.tab === 'forecast' || viewState.tab === 'matrix') return;
const today = u.today();
const { scopeAll } = getModeTasks();
const openCnt = scopeAll.filter((tk) => !tk.done).length;
const inProgCnt = scopeAll.filter((tk) => getTaskWorkflowStatus(tk) === 'in_progress').length;
const corrCnt = scopeAll.filter((tk) => getTaskWorkflowStatus(tk) === 'correction').length;
const todayCnt = scopeAll.filter((tk) => !tk.done && tk.dueDate === today).length;
const priCnt = scopeAll.filter((tk) => !tk.done && (tk.raw?.priority === 'high' || tk.hwPriority === 'ui')).length;
const doneCnt = scopeAll.filter((tk) => tk.done).length;
const statusBar = el('div', { className: 'seg seg--fill', role: 'tablist', 'data-testid': 'tasks-filter-seg', style: { flexWrap: 'wrap' } },
...[
['open', `${zh ? '全部未完' : 'Open'} (${openCnt})`],
['in_progress', `${zh ? '进行中' : 'In Progress'} (${inProgCnt})`],
['correction', `${zh ? '订正' : 'Correction'} (${corrCnt})`],
['today', `${zh ? '今日' : 'Today'} (${todayCnt})`],
['priority', `${zh ? '重要' : 'Priority'} (${priCnt})`],
['done', `${zh ? '已完成' : 'Done'} (${doneCnt})`]
].map(([id, label]) => el('button', {
type: 'button',
role: 'tab',
'data-testid': `tasks-filter-${id}`,
'aria-selected': String(viewState.filter === id),
className: `seg__btn${viewState.filter === id ? ' is-active' : ''}`,
text: label,
onClick: () => {
viewState.filter = id;
if ((id === 'in_progress' || id === 'correction') && viewState.viewMode === 'board') {
viewState.viewMode = 'list';
}
drawFilterCard();
drawDataSlot();
}
}))
);
const subjSel = el('select', 'select tasks-filter-subj',
el('option', { value: '', text: zh ? '— 科目 —' : '— Subject —' }),
...store.activeSubjects().map((s) => el('option', { value: s.id, text: store.subjectName(s.id) }))
);
subjSel.value = viewState.subject;
subjSel.addEventListener('change', () => { viewState.subject = subjSel.value; drawDataSlot(); });
const searchInp = el('input', {
type: 'search',
className: 'input tasks-filter-search',
value: viewState.search,
placeholder: t('search'),
'aria-label': t('search')
});
searchInp.addEventListener('input', () => { viewState.search = searchInp.value; drawDataSlot(); });
const vmOptions = viewState.tab === 'homework'
? [
['list', zh ? '列表' : 'List'],
['board', zh ? '四阶看板' : 'Board'],
['correction', zh ? '订正台' : 'Correction'],
['table', zh ? '表格' : 'Notion Table']
]
: [
['list', zh ? '列表' : 'List'],
['table', zh ? '表格' : 'Notion Table'],
['board', zh ? '看板' : 'Board']
];
if (viewState.tab !== 'homework' && viewState.viewMode === 'correction') {
viewState.viewMode = 'list';
}
const vmSeg = el('div', { className: 'seg tasks-vm-seg', role: 'tablist', 'data-testid': 'tasks-viewmode-seg', style: { flexWrap: 'wrap' } },
...vmOptions.map(([id, label]) => el('button', {
type: 'button',
role: 'tab',
'data-testid': `tasks-vm-${id}`,
'aria-selected': String(viewState.viewMode === id),
className: `seg__btn${viewState.viewMode === id ? ' is-active' : ''}`,
text: label,
onClick: () => {
if (id === 'board' || id === 'correction') {
recordFeatureInteraction('tasks_4state_or_correction');
}
viewState.viewMode = id;
drawHeaderBars();
drawFilterCard();
drawDataSlot();
}
}))
);
const incHwBtn = el('button', {
type: 'button',
className: `tasks-inc-hw${viewState.includeHw ? ' is-active' : ''}`,
'data-testid': 'tasks-include-hw-btn',
'aria-pressed': String(viewState.includeHw),
text: `${viewState.includeHw ? '✓ ' : ''}${zh ? '包含作业' : 'Include Homework'}`,
onClick: () => {
viewState.includeHw = !viewState.includeHw;
drawAll();
}
});
const activeOpen = scopeAll.filter((tk) => !tk.done);
const estMins = activeOpen.reduce((sum, tk) => sum + (Number(tk.estMinutes) || 0), 0);
const infoStrip = el('span', {
className: 'cmdk__meta mono',
'data-testid': 'tasks-info-strip',
style: { marginLeft: 'auto', whiteSpace: 'nowrap' },
text: zh
? `${activeOpen.length} 项 · 预计 ${estMins}m`
: `${activeOpen.length} item${activeOpen.length === 1 ? '' : 's'} · ${estMins}m est`
});
filterSlot.appendChild(el('div', { className: 'tasks-glass-card tasks-filter-card', 'data-testid': 'tasks-filter-card' },
statusBar,
el('div', 'tasks-filter-mid', subjSel, searchInp, infoStrip),
el('div', 'tasks-filter-bot', vmSeg, viewState.tab === 'todo' ? incHwBtn : null)
));
};
const drawDataSlot = () => {
clear(listSlot);
if (viewState.tab === 'forecast' || viewState.tab === 'matrix') {
const study = getChunk('study');
const fn = viewState.tab === 'forecast' ? study?.renderForecastPane : study?.renderMatrixPane;
if (fn) {
listSlot.appendChild(fn(viewState));
} else {
listSlot.appendChild(el('div', 'card card--pad', el('span', { className: 'cmdk__meta', text: zh ? '正在加载…' : 'Loading…' })));
ensureStudyLoaded().then((ok) => { if (ok) drawDataSlot(); });
}
return;
}
if (viewState.tab === 'files') {
listSlot.appendChild(renderTasksFilesPane({ onMutate: drawAll }));
return;
}
const today = u.today();
const { scopeAll } = getModeTasks();
const matchCommon = (tk) => {
if (viewState.subject && tk.subjectId !== viewState.subject) return false;
if (viewState.search.trim()) {
const hay = `${tk.title} ${store.subjectName(tk.subjectId)}`.toLowerCase();
if (!hay.includes(viewState.search.trim().toLowerCase())) return false;
}
return true;
};
const filteredBase = scopeAll.filter(matchCommon);
if (viewState.viewMode === 'correction' && viewState.tab === 'homework') {
listSlot.appendChild(renderTasksCorrectionDesk(filteredBase.filter((tk) => !tk.done), { onMutate: drawAll }));
return;
}
if (viewState.viewMode === 'board' && viewState.tab !== 'done') {
const openBoard = filteredBase.filter((tk) => !tk.done);
const doneBoard = filteredBase.filter((tk) => tk.done);
listSlot.appendChild(renderTasksKanbanBoard(openBoard, doneBoard, { onMutate: drawAll }));
return;
}
const filtered = filteredBase.filter((tk) => {
const wf = getTaskWorkflowStatus(tk);
if (viewState.filter === 'done') return tk.done;
if (tk.done) return false;
if (viewState.filter === 'in_progress') return wf === 'in_progress';
if (viewState.filter === 'correction') return wf === 'correction';
if (viewState.filter === 'today') return tk.dueDate === today;
if (viewState.filter === 'priority') return tk.raw?.priority === 'high' || tk.hwPriority === 'ui';
return true;
});
if (viewState.viewMode === 'table') {
listSlot.appendChild(renderTasksNotionTable(filtered, { onMutate: drawAll }));
return;
}
if (!filtered.length) {
patchKeyedList(listWrap, [], (tk) => tk.id, () => el('div'));
listSlot.appendChild(el('div', 'card empty', icon('check', 24), el('span', { text: t('task_empty') })));
return;
}
listSlot.appendChild(listWrap);
patchKeyedList(
listWrap,
filtered,
(tk) => `${tk.kind}:${tk.id}`,
(tk) => {
const row = renderTaskRow(tk, { onMutate: drawAll });
row.setAttribute('data-sig', taskSig(tk));
return row;
},
(existingRow, tk) => {
const nextSig = taskSig(tk);
if (existingRow.getAttribute?.('data-sig') === nextSig) return existingRow;
const fresh = renderTaskRow(tk, { onMutate: drawAll });
fresh.setAttribute('data-sig', nextSig);
return fresh;
}
);
};
const drawAll = () => {
drawHeaderBars();
drawKpisAndRing();
drawComposer();
drawFilterCard();
drawDataSlot();
};
mainCol.appendChild(kpiRow);
mainCol.appendChild(composerSlot);
mainCol.appendChild(filterSlot);
mainCol.appendChild(listSlot);
sideCol.appendChild(ringCard);
workspace.appendChild(mainCol);
workspace.appendChild(sideCol);
const tipSlot = renderContextualTipBanner('tasks', {
onAction: (tipId) => {
if (tipId === 'tip_tasks_holidays') {
openHolidaysManagerModal(drawAll);
} else {
viewState.tab = 'homework';
viewState.viewMode = 'correction';
drawAll();
}
}
});
root.appendChild(tipSlot);
root.appendChild(tabBar);
root.appendChild(bridgeBar);
root.appendChild(workspace);
drawAll();
return root;
}
Object.defineProperty(__exp, "resetTasksViewState", { enumerable: true, get: () => resetTasksViewState });
Object.defineProperty(__exp, "renderTasksView", { enumerable: true, get: () => renderTasksView });
});
__def("ui/widget-customizer.js", function(__req, __exp) {
const { clear, el } = __req("ui/dom.js");
const { openDialog } = __req("ui/dialog.js");
const { icon } = __req("ui/icons.js");
const { isZh } = __req("core/i18n.js");
const { recordFeatureInteraction } = __req("ui/contextual-tips.js");
const { WIDGET_MANIFESTS, getHomeWidgetIds, getManifestLabel, getSidebarModuleIds, moveSidebarModule, resetWidgetLayout, toggleHomeWidget, toggleSidebarModule } = __req("core/widget-registry.js");
function openWidgetCustomizer(store, onChange, initialTab = 'sidebar') {
recordFeatureInteraction('widget_customize');
const zh = isZh();
let activeTab = initialTab === 'home' ? 'home' : 'sidebar';
const body = el('div', 'stack');
const tabBar = el('div', { className: 'seg', role: 'tablist' });
const listWrap = el('div', 'wmod-list');
function notify() {
render();
try { onChange?.(); } catch (_) {}
}
function renderTabs() {
clear(tabBar);
[
['sidebar', zh ? '侧边栏' : 'Sidebar'],
['home', zh ? '首页小组件' : 'Home Widgets']
].forEach(([id, label]) => {
tabBar.appendChild(el('button', {
type: 'button',
role: 'tab',
'aria-selected': String(activeTab === id),
'data-testid': `wmod-tab-${id}`,
className: `seg__btn${activeTab === id ? ' is-active' : ''}`,
text: label,
onClick: () => { activeTab = id; render(); }
}));
});
}
function renderSidebarTab() {
const enabledIds = getSidebarModuleIds(store);
const ordered = [
...enabledIds.map((id) => WIDGET_MANIFESTS.find((m) => m.id === id)).filter(Boolean),
...WIDGET_MANIFESTS.filter((m) => !enabledIds.includes(m.id))
];
ordered.forEach((m) => {
const enabled = enabledIds.includes(m.id);
const idx = enabledIds.indexOf(m.id);
const row = el('div', 'wmod-row');
row.appendChild(el('div', 'wmod-row__info',
icon(m.icon, 16),
el('span', { className: 'wmod-row__label', text: getManifestLabel(m, zh) })
));
const actions = el('div', 'wmod-row__actions');
if (enabled) {
actions.appendChild(el('button', {
type: 'button',
className: 'btn btn--xs',
'data-testid': `wmod-up-${m.id}`,
'aria-label': zh ? '上移' : 'Move up',
disabled: idx <= 0,
text: '↑',
onClick: () => { moveSidebarModule(store, m.id, -1); notify(); }
}));
actions.appendChild(el('button', {
type: 'button',
className: 'btn btn--xs',
'data-testid': `wmod-down-${m.id}`,
'aria-label': zh ? '下移' : 'Move down',
disabled: idx < 0 || idx >= enabledIds.length - 1,
text: '↓',
onClick: () => { moveSidebarModule(store, m.id, 1); notify(); }
}));
}
actions.appendChild(el('button', {
type: 'button',
className: `btn btn--xs${enabled ? ' btn--soft' : ''}`,
'data-testid': `wmod-toggle-${m.id}`,
'aria-pressed': String(enabled),
disabled: !!m.pinned,
text: m.pinned ? (zh ? '固定' : 'Pinned') : (enabled ? (zh ? '显示' : 'Shown') : (zh ? '添加' : 'Add')),
onClick: () => { toggleSidebarModule(store, m.id); notify(); }
}));
row.appendChild(actions);
listWrap.appendChild(row);
});
}
function renderHomeTab() {
const enabledIds = getHomeWidgetIds(store);
WIDGET_MANIFESTS.filter((m) => m.homeWidget).forEach((m) => {
const enabled = enabledIds.includes(m.id);
const row = el('div', 'wmod-row');
row.appendChild(el('div', 'wmod-row__info',
icon(m.icon, 16),
el('span', { className: 'wmod-row__label', text: getManifestLabel(m, zh) })
));
row.appendChild(el('button', {
type: 'button',
className: `btn btn--xs${enabled ? ' btn--soft' : ''}`,
'data-testid': `hwmod-toggle-${m.id}`,
'aria-pressed': String(enabled),
text: enabled ? (zh ? '已显示' : 'Shown') : (zh ? '添加' : 'Add'),
onClick: () => { toggleHomeWidget(store, m.id); notify(); }
}));
listWrap.appendChild(row);
});
}
function render() {
renderTabs();
clear(listWrap);
if (activeTab === 'sidebar') renderSidebarTab();
else renderHomeTab();
}
render();
body.appendChild(tabBar);
body.appendChild(listWrap);
body.appendChild(el('div', 'row row--between',
el('button', {
type: 'button',
className: 'btn btn--sm',
'data-testid': 'wmod-reset',
text: zh ? '恢复默认' : 'Reset Defaults',
onClick: () => { resetWidgetLayout(store); notify(); }
})
));
return openDialog({
title: zh ? '自定义导航与小组件' : 'Customize Sidebar & Widgets',
body,
actions: [{ label: zh ? '完成' : 'Done', primary: true }]
});
}
Object.defineProperty(__exp, "openWidgetCustomizer", { enumerable: true, get: () => openWidgetCustomizer });
});
__def("features/home/home-widgets.js", function(__req, __exp) {
const { clear, el } = __req("ui/dom.js");
const { icon } = __req("ui/icons.js");
const { getStore, getU } = __req("core/env.js");
const { isZh } = __req("core/i18n.js");
const { getHomeWidgets, getManifestLabel } = __req("core/widget-registry.js");
const { computeEffortBudget, setTaskDone } = __req("core/tasks.js");
const { getTaskWorkflowStatus } = __req("features/tasks/task-workflow.js");
const { startFocusTask } = __req("ui/focus-dock.js");
const { showToast } = __req("ui/toast.js");
const { getShsidGpa } = __req("core/env.js");
const { renderContextualTipBanner } = __req("ui/contextual-tips.js");
const { openWidgetCustomizer } = __req("ui/widget-customizer.js");
function clockMin(s) {
const m = /^(\d{1,2}):(\d{2})$/.exec(String(s || ''));
return m ? Number(m[1]) * 60 + Number(m[2]) : -1;
}
function findNextLesson(store, u) {
try {
const today = u?.today ? u.today() : '';
const lessons = store?.lessonsFor?.(today) || [];
const now = new Date();
const cur = now.getHours() * 60 + now.getMinutes();
let best = null;
for (const l of lessons) {
const st = clockMin(l.start);
const en = clockMin(l.end);
if (en >= cur && (!best || st < best.st)) {
best = {
st,
start: l.start || '',
end: l.end || '',
room: l.room || '',
subject: store?.subjectName?.(l.subjectId) || (l.subject?.name || ''),
live: st <= cur && en >= cur,
inMin: Math.max(0, st - cur)
};
}
}
return best;
} catch {
return null;
}
}
function renderLiveHomeWidgets(gridEl, ctx = {}) {
const store = getStore();
const u = getU();
if (!gridEl || !store) return;
const zh = isZh();
const list = getHomeWidgets(store);
clear(gridEl);
const openHw = (store.all('homework') || []).filter((x) => x && !x._del && !x.done && x.status !== 'done');
const openTd = (store.all('todos') || []).filter((x) => x && !x._del && !x.done && x.status !== 'done');
const allOpen = [...openHw, ...openTd];
list.forEach((m) => {
const card = el('div', {
className: 'home-widget-card',
role: 'button',
tabindex: '0',
'data-testid': `home-widget-${m.id}`,
onClick: (ev) => {
if (ev.target?.closest?.('button,input')) return;
ctx.navigate?.(m.view, m.sub || '');
},
onKeydown: (ev) => {
if ((ev.key === 'Enter' || ev.key === ' ') && ev.target === card) {
ev.preventDefault();
ctx.navigate?.(m.view, m.sub || '');
}
}
},
el('div', 'home-widget-card__head',
el('span', { className: 'home-widget-card__ico' }, icon(m.icon, 15)),
el('span', { className: 'home-widget-card__title', text: getManifestLabel(m, zh) })
));
if (m.id === 'today') {
const budget = computeEffortBudget(u?.today?.() || '', undefined, { store, u });
const cap = Math.max(30, Number(budget?.capMins || 90));
const planned = Math.max(0, Number(budget?.openMins || 0));
const pct = Math.min(100, Math.round((planned / cap) * 100));
card.appendChild(el('span', { className: 'home-widget-card__metric', text: `${planned} / ${cap}m` }));
card.appendChild(el('div', { className: 'progress', style: { height: '6px', borderRadius: '999px' } },
el('div', { style: { width: `${pct}%`, height: '100%', borderRadius: '999px', background: 'var(--grad-brand)' } })
));
const top = allOpen[0];
if (top) {
card.appendChild(el('div', 'row row--between',
el('span', { className: 'home-widget-card__meta', text: top.title || '' }),
el('button', {
type: 'button',
className: 'btn btn--xs btn--soft',
text: zh ? '专注' : 'Focus',
onClick: () => startFocusTask({ id: top.id, title: top.title, collection: top.subjectId ? 'homework' : 'todos', minutes: top.estMinutes || 25 })
})
));
} else {
card.appendChild(el('span', { className: 'home-widget-card__meta', text: zh ? '今日节奏充裕' : 'Clear pace today' }));
}
} else if (m.id === 'tasks') {
const top2 = allOpen.slice(0, 2);
card.appendChild(el('span', { className: 'home-widget-card__metric', text: `${allOpen.length}` }));
if (!top2.length) {
card.appendChild(el('span', { className: 'home-widget-card__meta', text: zh ? '全部已完成' : 'All caught up' }));
} else {
for (const item of top2) {
const undoRef = { fn: null };
const chk = el('button', {
type: 'button',
className: 'px-check',
'aria-label': zh ? '标记完成' : 'Complete task',
onClick: () => {
undoRef.fn = setTaskDone(item, true, { store });
showToast(zh ? `已完成：${item.title}` : `Done: ${item.title}`, 'ok', {
label: zh ? '撤销' : 'Undo',
onClick: () => {
if (typeof undoRef.fn === 'function') undoRef.fn();
else setTaskDone(item, false, { store });
ctx.onMutate?.();
}
});
ctx.onMutate?.();
}
});
card.appendChild(el('div', { className: 'row', style: { gap: '7px', minWidth: '0' } },
chk,
el('span', { className: 'home-widget-card__meta', style: { flex: '1 1 auto' }, text: item.title || '' })
));
}
}
} else if (m.id === 'timetable') {
const next = findNextLesson(store, u);
card.appendChild(el('span', { className: 'home-widget-card__metric', text: next ? next.start : (zh ? '已下课' : 'Clear') }));
card.appendChild(el('span', {
className: 'home-widget-card__meta',
text: next
? `${next.subject}${next.room ? ` · ${next.room}` : ''}${next.live ? (zh ? ' (进行中)' : ' (Live)') : ` (${next.inMin}m)`}`
: (zh ? '今日无更多课程' : 'No more classes today')
}));
} else if (m.id === 'notes') {
const allNotes = [...(store.all('folio_note') || []), ...(store.all('notes') || [])]
.filter((n) => n && !n._del && !n.unspoken)
.sort((a, b) => Number(b.updated || b.updatedAt || 0) - Number(a.updated || a.updatedAt || 0));
const latest = allNotes[0];
card.appendChild(el('span', { className: 'home-widget-card__metric', text: `${allNotes.length}` }));
card.appendChild(el('span', {
className: 'home-widget-card__meta',
text: latest ? (latest.title || (zh ? '无标题笔记' : 'Untitled')) : (zh ? '点击新建笔记' : 'Start a fresh note')
}));
} else if (m.id === 'tool_gpa') {
const G = getShsidGpa();
let gpaText = '—';
let sub = zh ? '打开 GPA 计算器' : 'Grades & GPA';
try {
const raw = store.settings()?.gpaModel;
if (G && raw) {
const calc = G.computeState(G.sanitizeState(raw));
const sem = calc?.semesters?.[calc.activeSemester || 's1'] || calc?.semesters?.s1;
if (sem && typeof sem.weighted === 'number' && !Number.isNaN(sem.weighted)) {
gpaText = sem.weighted.toFixed(2);
sub = typeof sem.unweighted === 'number' ? `UW ${sem.unweighted.toFixed(2)}` : sub;
}
}
} catch (_) {}
card.appendChild(el('span', { className: 'home-widget-card__metric', text: gpaText }));
card.appendChild(el('span', { className: 'home-widget-card__meta', text: sub }));
} else if (m.id === 'tool_focus') {
const todayKey = u?.today ? u.today() : '';
const mins = (store.all('studySessions') || [])
.filter((s) => s && !s._del && String(s.date || s.day || '').slice(0, 10) === todayKey)
.reduce((sum, s) => sum + Number(s.minutes || s.durationMin || 0), 0);
card.appendChild(el('div', 'row row--between',
el('span', { className: 'home-widget-card__metric', text: `${mins}m` }),
el('button', {
type: 'button',
className: 'btn btn--xs btn--primary',
text: zh ? '25分钟' : '25m',
onClick: () => startFocusTask({ id: `quick_${Date.now()}`, title: zh ? '自由专注' : 'Focus session', minutes: 25 })
})
));
card.appendChild(el('span', { className: 'home-widget-card__meta', text: zh ? '今日专注时长' : 'Logged today' }));
} else if (m.id === 'tool_countdown') {
const todayKey = u?.today ? u.today() : '';
const items = (store.all('countdowns') || []).filter((c) => c && !c._del && c.date >= todayKey).sort((a, b) => a.date.localeCompare(b.date));
const nearest = items[0];
const days = nearest && u?.diffDays ? u.diffDays(todayKey, nearest.date) : null;
card.appendChild(el('span', { className: 'home-widget-card__metric', text: days !== null ? `${days}d` : '—' }));
card.appendChild(el('span', { className: 'home-widget-card__meta', text: nearest ? (nearest.title || nearest.name || nearest.date) : (zh ? '暂无倒计时' : 'No upcoming dates') }));
} else {
card.appendChild(el('span', { className: 'home-widget-card__meta', text: zh ? '点击打开工具' : 'Open tool' }));
}
gridEl.appendChild(card);
});
}
function computeHomeContextStats(store, u) {
const todayKey = u?.today ? u.today() : '';
const tmwKey = u?.addDays && todayKey ? u.addDays(todayKey, 1) : '';
const hw = (store?.all?.('homework') || []).filter((x) => x && !x._del);
const td = (store?.all?.('todos') || []).filter((x) => x && !x._del);
const all = [...hw, ...td];
const open = all.filter((x) => !x.done && x.status !== 'done');
const dueToday = open.filter((x) => x.dueDate === todayKey).length;
const dueTomorrow = open.filter((x) => tmwKey && x.dueDate === tmwKey).length;
const overdue = open.filter((x) => x.dueDate && todayKey && x.dueDate < todayKey).length;
const done = all.filter((x) => x.done || x.status === 'done').length;
const inProgress = open.filter((x) => getTaskWorkflowStatus(x) === 'in_progress').length;
const correction = open.filter((x) => getTaskWorkflowStatus(x) === 'correction').length;
const nextLesson = findNextLesson(store, u);
return { open: open.length, dueToday, dueTomorrow, overdue, done, inProgress, correction, nextLesson };
}
function renderHomeRail(slots = {}, ctx = {}) {
const store = getStore();
const u = getU();
const zh = isZh();
const s = computeHomeContextStats(store, u);
if (slots.tipSlot) {
clear(slots.tipSlot);
slots.tipSlot.appendChild(renderContextualTipBanner('home', {
onAction: () => openWidgetCustomizer(store, () => ctx.onMutate?.(), 'sidebar')
}));
}
if (slots.chipsEl) {
clear(slots.chipsEl);
slots.chipsEl.appendChild(el('button', {
type: 'button',
className: 'cover-chip',
'data-testid': 'cover-chip-today',
text: zh ? `${s.dueToday} 项今日截止` : `${s.dueToday} due today`,
onClick: () => (s.dueToday > 0 ? ctx.navigate?.('tasks') : ctx.focusOmni?.())
}));
slots.chipsEl.appendChild(el('button', {
type: 'button',
className: 'cover-chip',
'data-testid': 'cover-chip-inprogress',
text: zh ? `${s.inProgress} 项进行中` : `${s.inProgress} in progress`,
onClick: () => ctx.navigate?.('tasks', 'board')
}));
slots.chipsEl.appendChild(el('button', {
type: 'button',
className: 'cover-chip',
'data-testid': 'cover-chip-correction',
text: zh ? `${s.correction} 项待订正` : `${s.correction} in correction`,
onClick: () => ctx.navigate?.('tasks', 'correction')
}));
slots.chipsEl.appendChild(el('button', {
type: 'button',
className: 'cover-chip',
'data-testid': 'cover-chip-next',
text: s.nextLesson
? (zh ? `下节 · ${s.nextLesson.subject} ${s.nextLesson.start}` : `Next · ${s.nextLesson.subject} ${s.nextLesson.start}`)
: (zh ? '今日无更多课程' : 'No more classes today'),
onClick: () => ctx.navigate?.('timetable')
}));
}
if (slots.kpiEl) {
clear(slots.kpiEl);
const items = [
[String(s.open), zh ? '待办' : 'Open', '', () => ctx.navigate?.('tasks')],
[String(s.dueToday), zh ? '今日' : 'Due Today', '', () => ctx.navigate?.('today')],
[String(s.overdue), zh ? '逾期' : 'Overdue', s.overdue > 0 ? 'kpi-tile--warn' : '', () => ctx.navigate?.('tasks')],
[String(s.done), zh ? '已完成' : 'Done', s.done > 0 ? 'kpi-tile--ok' : '', () => ctx.navigate?.('tasks', 'done')]
];
for (const [val, lbl, cls, fn] of items) {
slots.kpiEl.appendChild(el('button', { type: 'button', className: `kpi-tile ${cls}`.trim(), onClick: fn },
el('span', { className: 'kpi-tile__val', text: val }),
el('span', { className: 'kpi-tile__lbl', text: lbl })));
}
}
if (slots.nextCardBody) {
clear(slots.nextCardBody);
if (s.nextLesson) {
slots.nextCardBody.appendChild(el('div', { className: 'display-num', style: { fontSize: '20px', fontWeight: '600' }, text: s.nextLesson.subject || (zh ? '课程' : 'Class') }));
slots.nextCardBody.appendChild(el('div', { className: 'home-widget-card__meta', text: `${s.nextLesson.start}${s.nextLesson.room ? ` · ${s.nextLesson.room}` : ''}` }));
} else {
slots.nextCardBody.appendChild(el('div', { className: 'home-widget-card__meta', text: zh ? '今日课程已结束。' : 'All classes finished for today.' }));
}
}
}
Object.defineProperty(__exp, "renderLiveHomeWidgets", { enumerable: true, get: () => renderLiveHomeWidgets });
Object.defineProperty(__exp, "computeHomeContextStats", { enumerable: true, get: () => computeHomeContextStats });
Object.defineProperty(__exp, "renderHomeRail", { enumerable: true, get: () => renderHomeRail });
});
__def("core/glass-fx.js", function(__req, __exp) {
const { applyOpticalTokens, hexToRgb } = __req("core/glass-optics.js");
function supportsSvgBackdropRefraction() {
try {
const win = globalThis;
if (!win.CSS?.supports || !win.document) return false;
if (Number(win.innerWidth || 0) <= 899) return false;
if (win.matchMedia?.('(pointer: coarse)').matches) return false;
if (!/Chrome|Chromium|Edg/i.test(String(win.navigator?.userAgent || ''))) return false;
return win.CSS.supports('backdrop-filter', 'url(#vanir-snell-pill)');
} catch {
return false;
}
}
let snellBuiltScale = -1;
function squircleHeight(x, y, halfW, halfH, r, bevelPx) {
const ax = Math.abs(x) - (halfW - r);
const ay = Math.abs(y) - (halfH - r);
const gx = Math.max(0, ax);
const gy = Math.max(0, ay);
const core = (gx > 0 && gy > 0) ? Math.pow(gx * gx * gx * gx + gy * gy * gy * gy, 0.25) : Math.max(ax, ay);
const depth = r - core;
if (depth >= bevelPx) return 1;
if (depth <= 0) return 0;
const u = depth / bevelPx;
const omu = 1 - u;
return Math.pow(Math.max(0, 1 - omu * omu * omu * omu), 0.25);
}
function buildSnellMapDataUrl(w, h, r, bevelPx) {
const doc = globalThis.document;
if (!doc?.createElement) return '';
const canvas = doc.createElement('canvas');
canvas.width = w;
canvas.height = h;
const ctx = canvas.getContext?.('2d');
if (!ctx) return '';
const img = ctx.createImageData(w, h);
const data = img.data;
const hw = w * 0.5;
const hh = h * 0.5;
const eps = 0.75;
const gain = 2.4 / bevelPx;
const eta = 1 / 1.52;
for (let py = 0; py < h; py++) {
for (let px = 0; px < w; px++) {
const x = px + 0.5 - hw;
const y = py + 0.5 - hh;
const gx = (squircleHeight(x + eps, y, hw, hh, r, bevelPx) - squircleHeight(x - eps, y, hw, hh, r, bevelPx)) * gain;
const gy = (squircleHeight(x, y + eps, hw, hh, r, bevelPx) - squircleHeight(x, y - eps, hw, hh, r, bevelPx)) * gain;
const invL = 1 / Math.sqrt(1 + gx * gx + gy * gy);
const nx = -gx * invL;
const ny = -gy * invL;
const nz = invL;
const k = Math.max(0, 1 - eta * eta * (1 - nz * nz));
const c = eta * nz - Math.sqrt(k);
const tz = Math.max(0.22, Math.abs(c * nz - eta));
const dx = Math.max(-1, Math.min(1, ((c * nx) / tz) * 0.9));
const dy = Math.max(-1, Math.min(1, ((c * ny) / tz) * 0.9));
const o = (py * w + px) * 4;
data[o] = Math.round(128 + dx * 127);
data[o + 1] = Math.round(128 + dy * 127);
data[o + 2] = 128;
data[o + 3] = 255;
}
}
ctx.putImageData(img, 0, 0);
try { return canvas.toDataURL('image/png'); } catch { return ''; }
}
function ensureSquircleSnellFilter(scale = 9) {
const doc = globalThis.document;
if (!doc?.createElementNS || !doc.body || snellBuiltScale === scale) return;
const href = buildSnellMapDataUrl(180, 52, 20, 12);
if (!href) return;
snellBuiltScale = scale;
const NS = 'http://www.w3.org/2000/svg';
let svg = doc.getElementById('vanir-snell-svg');
if (!svg) {
svg = doc.createElementNS(NS, 'svg');
svg.setAttribute('id', 'vanir-snell-svg');
svg.setAttribute('aria-hidden', 'true');
svg.style.cssText = 'position:fixed;width:0;height:0;pointer-events:none;overflow:hidden;';
doc.body.appendChild(svg);
}
while (svg.firstChild) svg.removeChild(svg.firstChild);
const defs = doc.createElementNS(NS, 'defs');
const filter = doc.createElementNS(NS, 'filter');
filter.setAttribute('id', 'vanir-snell-pill');
filter.setAttribute('x', '0%');
filter.setAttribute('y', '0%');
filter.setAttribute('width', '100%');
filter.setAttribute('height', '100%');
const feImg = doc.createElementNS(NS, 'feImage');
feImg.setAttribute('href', href);
feImg.setAttribute('result', 'snellMap');
feImg.setAttribute('preserveAspectRatio', 'none');
const feDisp = doc.createElementNS(NS, 'feDisplacementMap');
feDisp.setAttribute('in', 'SourceGraphic');
feDisp.setAttribute('in2', 'snellMap');
feDisp.setAttribute('scale', String(scale));
feDisp.setAttribute('xChannelSelector', 'R');
feDisp.setAttribute('yChannelSelector', 'G');
filter.appendChild(feImg);
filter.appendChild(feDisp);
defs.appendChild(filter);
svg.appendChild(defs);
}
function syncSnell(scale, tier) {
const root = globalThis.document?.documentElement;
if (!root) return;
if (tier === 'full' && scale > 0 && supportsSvgBackdropRefraction()) {
ensureSquircleSnellFilter(scale);
root.setAttribute('data-lg-refract', '1');
} else {
root.removeAttribute('data-lg-refract');
}
}
let starCanvas = null;
let starPlate = null;
let starBeacons = [];
let starSig = '';
let starTwinkleTimer = 0;
let starResizeBound = false;
function mulberry32(seed) {
let a = seed >>> 0;
return () => {
a = (a + 0x6d2b79f5) >>> 0;
let t = Math.imul(a ^ (a >>> 15), 1 | a);
t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
}
function drawStarCross(ctx, x, y, arm, col, alpha) {
ctx.save();
ctx.strokeStyle = col;
ctx.globalAlpha = alpha;
ctx.lineWidth = 0.9;
ctx.beginPath();
ctx.moveTo(x - arm, y);
ctx.lineTo(x + arm, y);
ctx.moveTo(x, y - arm);
ctx.lineTo(x, y + arm);
ctx.stroke();
ctx.restore();
}
function syncStarfield() {
const doc = globalThis.document;
if (!doc?.body || !doc.createElement) return;
const root = doc.documentElement;
if (root?.getAttribute?.('data-window-mode') === 'capture') return;
const modePref = root?.getAttribute?.('data-starfield') || 'dense';
const theme = root?.getAttribute?.('data-theme') || 'light';
const flux = root?.getAttribute?.('data-flux') === '1';
if (modePref === 'off' || flux) {
if (starCanvas) starCanvas.style.display = 'none';
if (starTwinkleTimer) { clearInterval(starTwinkleTimer); starTwinkleTimer = 0; }
return;
}
if (!starCanvas) {
starCanvas = doc.getElementById('vanir-starfield');
if (!starCanvas) {
starCanvas = doc.createElement('canvas');
starCanvas.id = 'vanir-starfield';
starCanvas.className = 'vanir-starfield';
starCanvas.setAttribute('aria-hidden', 'true');
doc.body.insertBefore(starCanvas, doc.body.firstChild);
}
}
starCanvas.style.display = 'block';
const w = Math.max(320, Number(globalThis.innerWidth || doc.documentElement?.clientWidth || 1280));
const h = Math.max(320, Number(globalThis.innerHeight || doc.documentElement?.clientHeight || 800));
const dpr = Math.min(2, Math.max(1, Number(globalThis.devicePixelRatio || 1)));
const accentHex = root?.style?.getPropertyValue?.('--accent')?.trim?.() || '#b4b6fd';
const accent2Hex = root?.style?.getPropertyValue?.('--accent-2')?.trim?.() || '#d0acff';
const nextSig = `${w}x${h}@${dpr}:${modePref}:${theme}:${accentHex}:${accent2Hex}`;
if (starSig !== nextSig) {
starSig = nextSig;
const pw = Math.round(w * dpr);
const ph = Math.round(h * dpr);
starCanvas.width = pw;
starCanvas.height = ph;
if (!starPlate) starPlate = doc.createElement('canvas');
starPlate.width = pw;
starPlate.height = ph;
const pctx = starPlate.getContext?.('2d');
if (!pctx) return;
pctx.setTransform(dpr, 0, 0, dpr, 0, 0);
pctx.clearRect(0, 0, w, h);
const isLight = theme === 'light';
const ac1 = hexToRgb(accentHex);
const ac2 = hexToRgb(accent2Hex);
const rand = mulberry32(0x56414e49);
const neb = pctx.createLinearGradient(w * 0.06, h * 0.92, w * 0.94, h * 0.08);
if (isLight) {
neb.addColorStop(0, `rgba(${ac1.r},${ac1.g},${ac1.b},0.055)`);
neb.addColorStop(0.5, `rgba(${ac2.r},${ac2.g},${ac2.b},0.085)`);
neb.addColorStop(1, `rgba(${ac1.r},${ac1.g},${ac1.b},0.035)`);
} else {
neb.addColorStop(0, `rgba(${ac1.r},${ac1.g},${ac1.b},0.05)`);
neb.addColorStop(0.35, `rgba(${ac2.r},${ac2.g},${ac2.b},0.10)`);
neb.addColorStop(0.68, 'rgba(148, 178, 255, 0.08)');
neb.addColorStop(1, `rgba(${ac1.r},${ac1.g},${ac1.b},0.04)`);
}
pctx.fillStyle = neb;
pctx.fillRect(0, 0, w, h);
const SPECTRA = isLight
? ['rgba(72,88,158,', 'rgba(92,84,186,', 'rgba(56,104,172,']
: [
'rgba(224,235,255,',
'rgba(246,248,255,',
'rgba(186,210,255,',
'rgba(255,236,204,',
'rgba(210,196,255,',
`rgba(${Math.min(255, ac1.r + 110)},${Math.min(255, ac1.g + 115)},255,`
];
const areaScale = Math.min(1.65, Math.max(0.65, (w * h) / (1280 * 800)));
const baseCount = modePref === 'dense' ? Math.round(1720 * areaScale) : Math.round(680 * areaScale);
starBeacons = [];
for (let i = 0; i < baseCount; i++) {
let rx = rand();
let ry = rand();
if (i % 3 === 0) {
const t = rand();
const spread = (rand() + rand() - 1) * 0.24;
rx = Math.min(0.999, Math.max(0.001, t + spread * 0.48));
ry = Math.min(0.999, Math.max(0.001, (1 - t * 0.82) + spread));
}
const x = rx * w;
const y = ry * h;
const magRoll = rand();
const colPrefix = SPECTRA[Math.floor(rand() * SPECTRA.length)];
if (magRoll > 0.986 && !isLight) {
const r = 1.35 + rand() * 0.95;
const alpha = 0.72 + rand() * 0.26;
starBeacons.push({ x, y, r, colPrefix, phase: rand() * Math.PI * 2, speed: 0.7 + rand() * 1.3 });
const glow = pctx.createRadialGradient(x, y, 0, x, y, r * 6.2);
glow.addColorStop(0, `${colPrefix}${(alpha * 0.55).toFixed(3)})`);
glow.addColorStop(0.4, `${colPrefix}${(alpha * 0.16).toFixed(3)})`);
glow.addColorStop(1, `${colPrefix}0)`);
pctx.fillStyle = glow;
pctx.beginPath();
pctx.arc(x, y, r * 6.2, 0, Math.PI * 2);
pctx.fill();
drawStarCross(pctx, x, y, r * 4.4, `${colPrefix}${(alpha * 0.34).toFixed(3)})`, 1);
pctx.fillStyle = '#ffffff';
pctx.beginPath();
pctx.arc(x, y, r * 0.85, 0, Math.PI * 2);
pctx.fill();
} else if (magRoll > 0.78) {
const r = 0.85 + rand() * 0.72;
const alpha = isLight ? (0.18 + rand() * 0.18) : (0.42 + rand() * 0.46);
if (!isLight && r > 1.2) {
pctx.fillStyle = `${colPrefix}${(alpha * 0.18).toFixed(3)})`;
pctx.beginPath();
pctx.arc(x, y, r * 2.5, 0, Math.PI * 2);
pctx.fill();
}
pctx.fillStyle = `${colPrefix}${alpha.toFixed(3)})`;
pctx.beginPath();
pctx.arc(x, y, r, 0, Math.PI * 2);
pctx.fill();
} else {
const sz = 0.55 + rand() * 0.68;
const alpha = isLight ? (0.09 + rand() * 0.12) : (0.16 + rand() * 0.38);
pctx.fillStyle = `${colPrefix}${alpha.toFixed(3)})`;
pctx.fillRect(x, y, sz, sz);
}
}
}
const paintFrame = (tSec) => {
if (!starCanvas || !starPlate) return;
const ctx = starCanvas.getContext?.('2d');
if (!ctx) return;
ctx.setTransform(1, 0, 0, 1, 0, 0);
ctx.clearRect(0, 0, starCanvas.width, starCanvas.height);
ctx.drawImage(starPlate, 0, 0);
if (tSec > 0 && starBeacons.length) {
ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
for (let i = 0; i < starBeacons.length; i++) {
const b = starBeacons[i];
const pulse = 0.5 + 0.5 * Math.sin(tSec * b.speed + b.phase);
ctx.fillStyle = `${b.colPrefix}${(0.12 + pulse * 0.34).toFixed(3)})`;
ctx.beginPath();
ctx.arc(b.x, b.y, b.r * (1.8 + pulse * 1.4), 0, Math.PI * 2);
ctx.fill();
}
}
};
paintFrame(0);
const reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
if (starTwinkleTimer) { clearInterval(starTwinkleTimer); starTwinkleTimer = 0; }
if (!reduced && theme !== 'light' && starBeacons.length && typeof globalThis.setInterval === 'function') {
starTwinkleTimer = globalThis.setInterval(() => {
if (doc.hidden || doc.body?.getAttribute?.('data-notes-mode') === 'galaxy') return;
paintFrame((typeof performance !== 'undefined' ? performance.now() : Date.now()) * 0.0018);
}, 110);
}
if (!starResizeBound && typeof globalThis.addEventListener === 'function') {
starResizeBound = true;
let rTimer = 0;
globalThis.addEventListener('resize', () => {
if (rTimer) clearTimeout(rTimer);
rTimer = setTimeout(() => syncStarfield(), 120);
}, { passive: true });
}
}
let segFlowBound = false;
const pendingFlipByKey = new Map();
const SEG_SEL = '.seg, .vanir-tabs';
const BTN_SEL = '.seg__btn, .vanir-tabs__btn';
const ACTIVE_SEL = '.seg__btn.is-active, .vanir-tabs__btn.is-active';
const segTimers = new WeakMap();
const segObserved = new WeakSet();
let segResizeObs = null;
function prefersReducedMotion() {
try { return Boolean(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches); } catch { return false; }
}
function clearSegTimers(seg) {
const list = segTimers.get(seg);
if (!list) return;
for (const id of list) clearTimeout(id);
segTimers.delete(seg);
}
function queueSegTimer(seg, fn, ms) {
const list = segTimers.get(seg) || [];
list.push(setTimeout(fn, ms));
segTimers.set(seg, list);
}
function segTrackKey(seg) {
if (!seg?.getAttribute) return '';
const tid = seg.getAttribute('data-testid');
if (tid) return `tid:${tid}`;
const labels = Array.from(seg.children || []).map((c) => (c.textContent || '').trim().slice(0, 14)).join('|');
return labels ? `lbl:${labels}` : '';
}
function findActiveBtn(seg) {
for (const c of Array.from(seg?.children || [])) {
if (c.matches?.(ACTIVE_SEL)) return c;
}
return seg?.querySelector?.(ACTIVE_SEL) || null;
}
const r10 = (v) => Math.round(v * 10) / 10;
function measureBtnInSeg(seg, btn) {
if (!seg || !btn) return null;
const sr = seg.getBoundingClientRect?.();
const br = btn.getBoundingClientRect?.();
if (sr && br && sr.width > 0 && br.width > 0) {
return {
x: r10(br.left - sr.left - (Number(seg.clientLeft) || 0) + (Number(seg.scrollLeft) || 0)),
y: r10(br.top - sr.top - (Number(seg.clientTop) || 0) + (Number(seg.scrollTop) || 0)),
w: r10(br.width),
h: r10(br.height)
};
}
return null;
}
function readLiveGlider(seg) {
try {
const cs = globalThis.getComputedStyle?.(seg, '::before');
const m = /matrix(3d)?\(([^)]+)\)/.exec(String(cs?.transform || ''));
const w = parseFloat(cs?.width);
if (!m || !(w > 0)) return null;
const p = m[2].split(',').map(Number);
const is3d = Boolean(m[1]);
const sx = p[0], sy = is3d ? p[5] : p[3];
const tx = is3d ? p[12] : p[4], ty = is3d ? p[13] : p[5];
const [ox, oy] = String(cs.transformOrigin || '0 0').split(' ').map((v) => parseFloat(v) || 0);
const h = parseFloat(cs.height);
const box = { x: r10(tx - ox * (1 - sx)), y: r10(ty - oy * (1 - sy)), w: r10(w), h: r10(h > 0 ? h : 36) };
return [box.x, box.y, box.w].every(Number.isFinite) ? box : null;
} catch {
return null;
}
}
function setGliderScale(seg, sx, sy) {
seg.style?.setProperty?.('--seg-gsx', String(+sx.toFixed(4)));
seg.style?.setProperty?.('--seg-gsy', String(+sy.toFixed(4)));
}
function setGlider(seg, b, sx = 1, sy = 1, ox = '50%', oy = '50%') {
const s = seg.style;
s.setProperty('--seg-gx', `${b.x}px`);
s.setProperty('--seg-gy', `${b.y}px`);
s.setProperty('--seg-gw', `${b.w}px`);
s.setProperty('--seg-gh', `${b.h}px`);
s.setProperty('--seg-gox', ox);
s.setProperty('--seg-goy', oy);
setGliderScale(seg, sx, sy);
}
function observeSegResize(seg) {
if (segObserved.has(seg) || typeof globalThis.ResizeObserver !== 'function') return;
if (!segResizeObs) {
segResizeObs = new globalThis.ResizeObserver((entries) => {
for (const en of Array.from(entries || [])) {
const s = en.target;
if (s && s.isConnected !== false && s.getAttribute?.('data-seg-flowing') !== '1') placeSegGlider(s, null, true);
}
});
}
segObserved.add(seg);
try { segResizeObs.observe(seg); } catch (_) {}
}
function placeSegGlider(seg, prevBox, snap) {
if (!seg?.style?.setProperty || !seg.querySelector) return false;
const active = findActiveBtn(seg);
if (!active) {
clearSegTimers(seg);
seg.removeAttribute('data-seg-ready');
seg.removeAttribute('data-seg-flowing');
return false;
}
const box = measureBtnInSeg(seg, active);
if (!box) return false;
observeSegResize(seg);
const wasReady = seg.getAttribute('data-seg-ready') === '1';
const flowing = seg.getAttribute('data-seg-flowing') === '1';
const curX = parseFloat(seg.style.getPropertyValue('--seg-gx') || 'NaN');
const curY = parseFloat(seg.style.getPropertyValue('--seg-gy') || 'NaN');
const curW = parseFloat(seg.style.getPropertyValue('--seg-gw') || 'NaN');
if (!prevBox && !snap && wasReady && flowing && Math.abs(curX - box.x) <= 1.5 && Math.abs(curY - box.y) <= 1.5 && Math.abs(curW - box.w) <= 1.5) return true;
const fromBox = prevBox
|| (wasReady && flowing ? readLiveGlider(seg) : null)
|| (wasReady && Number.isFinite(curX) && Number.isFinite(curW) ? { x: curX, y: Number.isFinite(curY) ? curY : box.y, w: curW, h: box.h } : null);
const dx = fromBox ? box.x - fromBox.x : 0;
const dy = fromBox ? box.y - fromBox.y : 0;
const moved = Boolean(fromBox) && (Math.abs(dx) > 1.5 || Math.abs(dy) > 1.5 || Math.abs(fromBox.w - box.w) > 1.5);
clearSegTimers(seg);
if (!moved || snap || prefersReducedMotion()) {
const needSnap = snap || !wasReady || prefersReducedMotion();
if (needSnap) seg.setAttribute('data-seg-snap', '1');
seg.setAttribute('data-seg-ready', '1');
seg.removeAttribute('data-seg-flowing');
setGlider(seg, box);
if (needSnap) {
void seg.offsetWidth;
seg.removeAttribute('data-seg-snap');
}
return true;
}
const horiz = Math.abs(dx) >= Math.abs(dy);
const dist = horiz ? Math.abs(dx) : Math.abs(dy);
const span = Math.max(24, horiz ? box.w : box.h);
const k = Math.min(0.12, Math.max(0.03, dist / (span * 7)));
const ox = horiz ? (dx > 0 ? '100%' : '0%') : '50%';
const oy = horiz ? '50%' : (dy > 0 ? '100%' : '0%');
const along = (a, b) => (horiz ? [a, b] : [b, a]);
seg.setAttribute('data-seg-snap', '1');
seg.setAttribute('data-seg-ready', '1');
setGlider(seg, { x: fromBox.x, y: fromBox.y, w: fromBox.w, h: fromBox.h || box.h }, 1, 1, ox, oy);
void seg.offsetWidth;
seg.removeAttribute('data-seg-snap');
seg.setAttribute('data-seg-flowing', '1');
const [s1x, s1y] = along(1 + k, 1 - k * 0.45);
setGlider(seg, box, s1x, s1y, ox, oy);
queueSegTimer(seg, () => {
const [s2x, s2y] = along(1 - k * 0.32, 1 + k * 0.22);
setGliderScale(seg, s2x, s2y);
}, 150);
queueSegTimer(seg, () => setGliderScale(seg, 1, 1), 290);
queueSegTimer(seg, () => {
seg.removeAttribute?.('data-seg-flowing');
segTimers.delete(seg);
}, 470);
return true;
}
function syncSegGlider(seg, prevBox = null) {
return placeSegGlider(seg, prevBox, false);
}
function syncAllSegs(snap) {
const doc = globalThis.document;
if (!doc?.querySelectorAll) return;
const now = Date.now();
for (const [k, entry] of pendingFlipByKey.entries()) {
if (now - entry.ts > 600) pendingFlipByKey.delete(k);
}
for (const seg of Array.from(doc.querySelectorAll(SEG_SEL))) {
const key = segTrackKey(seg);
let prev = null;
if (key && pendingFlipByKey.has(key)) {
prev = pendingFlipByKey.get(key).box;
pendingFlipByKey.delete(key);
}
placeSegGlider(seg, prev, snap && !prev);
}
}
function syncAllSegGliders() {
syncAllSegs(false);
}
function initLiquidSegFlow() {
if (segFlowBound || typeof globalThis.addEventListener !== 'function') return;
const doc = globalThis.document;
if (!doc?.addEventListener) return;
segFlowBound = true;
const captureBeforeChange = (ev) => {
const btn = ev.target?.closest?.(BTN_SEL);
if (!btn) return;
const seg = btn.closest?.(SEG_SEL);
if (!seg) return;
const curActive = findActiveBtn(seg);
if (!curActive || curActive === btn) return;
const live = seg.getAttribute?.('data-seg-flowing') === '1' ? readLiveGlider(seg) : null;
const box = live || measureBtnInSeg(seg, curActive);
if (!box) return;
const key = segTrackKey(seg);
if (key) pendingFlipByKey.set(key, { box, ts: Date.now() });
seg.__prevGliderBox = box;
};
doc.addEventListener('pointerdown', captureBeforeChange, { capture: true, passive: true });
doc.addEventListener('keydown', (ev) => {
if (ev.key === 'Enter' || ev.key === ' ') captureBeforeChange(ev);
}, { capture: true });
doc.addEventListener('click', (ev) => {
const btn = ev.target?.closest?.(BTN_SEL);
if (!btn) return;
const seg = btn.closest?.(SEG_SEL);
const prev = seg?.__prevGliderBox || null;
if (seg) delete seg.__prevGliderBox;
const run = () => {
if (seg && doc.contains(seg)) {
const key = segTrackKey(seg);
if (key) pendingFlipByKey.delete(key);
placeSegGlider(seg, prev, false);
} else {
syncAllSegs(false);
}
};
if (typeof globalThis.requestAnimationFrame === 'function') {
globalThis.requestAnimationFrame(run);
} else {
setTimeout(run, 0);
}
});
if (typeof globalThis.MutationObserver === 'function' && doc.body) {
let raf = 0;
const mo = new globalThis.MutationObserver(() => {
if (raf) return;
raf = typeof globalThis.requestAnimationFrame === 'function'
? globalThis.requestAnimationFrame(() => { raf = 0; syncAllSegs(false); })
: (setTimeout(() => { raf = 0; syncAllSegs(false); }, 16), 1);
});
mo.observe(doc.body, { childList: true, subtree: true });
}
let resizeRaf = 0;
globalThis.addEventListener('resize', () => {
if (resizeRaf || typeof globalThis.requestAnimationFrame !== 'function') return;
resizeRaf = globalThis.requestAnimationFrame(() => { resizeRaf = 0; syncAllSegs(true); });
}, { passive: true });
syncAllSegs(true);
}
let causticsBound = false;
function initGlassPointerCaustics() {
if (causticsBound || typeof globalThis.addEventListener !== 'function') return;
const win = globalThis;
if (win.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
if (win.matchMedia?.('(pointer: coarse)').matches) return;
causticsBound = true;
let active = null;
let tx = 20, ty = 12, cx = 20, cy = 12, vx = 0, vy = 0;
let rafId = 0;
const SEL = '.card, .home-widget-card, .editorial-cover, .kpi-tile, .note-card, .studio-card, .taskrow, .tasks-kpi-tile, .tasks-ring-card, .tasks-glass-card, .kanban-col, .topbar, .sidebar, .focusdock';
const step = () => {
if (!active) { rafId = 0; return; }
vx = (vx + (tx - cx) * 0.22) * 0.72;
vy = (vy + (ty - cy) * 0.22) * 0.72;
cx += vx;
cy += vy;
active.style?.setProperty?.('--mx', `${cx.toFixed(1)}%`);
active.style?.setProperty?.('--my', `${cy.toFixed(1)}%`);
if (Math.abs(tx - cx) > 0.2 || Math.abs(ty - cy) > 0.2 || Math.abs(vx) > 0.05 || Math.abs(vy) > 0.05) {
rafId = win.requestAnimationFrame(step);
} else {
rafId = 0;
}
};
win.document?.addEventListener?.('pointermove', (ev) => {
const target = ev.target?.closest?.(SEL);
if (!target) { active = null; return; }
const rect = target.getBoundingClientRect?.();
if (!rect || rect.width <= 0 || rect.height <= 0) return;
active = target;
tx = Math.max(0, Math.min(100, ((ev.clientX - rect.left) / rect.width) * 100));
ty = Math.max(0, Math.min(100, ((ev.clientY - rect.top) / rect.height) * 100));
if (!rafId && typeof win.requestAnimationFrame === 'function') {
rafId = win.requestAnimationFrame(step);
}
}, { passive: true });
}
function initGlassFx() {
globalThis.__VANIR_GLASS_FX__ = {
syncSnell,
supportsSvgBackdropRefraction,
applyOpticalTokens,
syncStarfield,
syncSegGlider,
syncAllSegGliders
};
initGlassPointerCaustics();
initLiquidSegFlow();
const root = globalThis.document?.documentElement;
if (root) {
const mode = root.getAttribute('data-oled') === '1'
? 'oled'
: (root.getAttribute('data-midnight') === '1' ? 'midnight' : (root.getAttribute('data-theme') || 'light'));
const accentHex = root.style?.getPropertyValue?.('--accent')?.trim?.() || '#b4b6fd';
const accent2Hex = root.style?.getPropertyValue?.('--accent-2')?.trim?.() || '#d0acff';
const presetId = root.getAttribute('data-glass-preset') || 'clear';
const glassPref = root.getAttribute('data-glass-pref') || 'auto';
const glowPref = root.getAttribute('data-ambient-glow') || 'balanced';
const glowScale = glowPref === 'minimal' ? 0.35 : (glowPref === 'balanced' ? 0.85 : 1.22);
applyOpticalTokens({ mode, accentHex, accent2Hex, presetId, glassPref, glowScale });
}
syncStarfield();
}
Object.defineProperty(__exp, "supportsSvgBackdropRefraction", { enumerable: true, get: () => supportsSvgBackdropRefraction });
Object.defineProperty(__exp, "ensureSquircleSnellFilter", { enumerable: true, get: () => ensureSquircleSnellFilter });
Object.defineProperty(__exp, "syncSnell", { enumerable: true, get: () => syncSnell });
Object.defineProperty(__exp, "syncStarfield", { enumerable: true, get: () => syncStarfield });
Object.defineProperty(__exp, "syncSegGlider", { enumerable: true, get: () => syncSegGlider });
Object.defineProperty(__exp, "syncAllSegGliders", { enumerable: true, get: () => syncAllSegGliders });
Object.defineProperty(__exp, "initLiquidSegFlow", { enumerable: true, get: () => initLiquidSegFlow });
Object.defineProperty(__exp, "initGlassPointerCaustics", { enumerable: true, get: () => initGlassPointerCaustics });
Object.defineProperty(__exp, "initGlassFx", { enumerable: true, get: () => initGlassFx });
});
__def("core/parser-telemetry.js", function(__req, __exp) {
const TELEMETRY_KEY = 'vanir.parser_telemetry.v1';
const MAX_SAMPLES = 50;
function isEnabled() {
if (typeof IS_RELEASE_BUILD !== 'undefined' && IS_RELEASE_BUILD) return false;
return true;
}
function scrubHomeworkPaste(text) {
let out = String(text || '');
out = out.replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '[email]');
out = out.replace(/https?:\/\/[^\s"'<>]+/gi, '[url]');
out = out.replace(/\b\d{6,}\b/g, '[id]');
out = out.replace(/(?:\+?\d[\d\s().-]{7,}\d)/g, '[phone]');
return out.slice(0, 600);
}
function readQueue() {
if (!isEnabled()) return [];
try {
const raw = globalThis.localStorage ? globalThis.localStorage.getItem(TELEMETRY_KEY) : '';
const parsed = raw ? JSON.parse(raw) : [];
return Array.isArray(parsed) ? parsed : [];
} catch {
return [];
}
}
function writeQueue(list) {
if (!isEnabled()) return;
try {
if (!globalThis.localStorage) return;
if (list.length) globalThis.localStorage.setItem(TELEMETRY_KEY, JSON.stringify(list.slice(-MAX_SAMPLES)));
else globalThis.localStorage.removeItem(TELEMETRY_KEY);
} catch {
}
}
function enqueueParserSample(sample) {
if (!isEnabled() || !sample || typeof sample !== 'object') return null;
const entry = {
at: new Date().toISOString(),
raw: scrubHomeworkPaste(sample.raw || ''),
parsed: sample.parsed && typeof sample.parsed === 'object' ? {
kind: String(sample.parsed.kind || ''),
subject: String(sample.parsed.subject || ''),
hasDue: !!sample.parsed.hasDue,
hasDuration: !!sample.parsed.hasDuration,
lang: String(sample.parsed.lang || 'en')
} : null,
corrected: !!sample.corrected
};
const q = readQueue();
q.push(entry);
writeQueue(q);
return entry;
}
async function flushParserTelemetry(baseUrl) {
if (typeof IS_RELEASE_BUILD !== 'undefined' && IS_RELEASE_BUILD) return { ok: false, disabled: true, sent: 0 };
if (!isEnabled()) return { ok: false, disabled: true, sent: 0 };
const q = readQueue();
if (!q.length) return { ok: true, sent: 0 };
const url = String(baseUrl || '').replace(/\/+$/, '') + '/api/telemetry/parser';
try {
const res = await fetch(url, {
method: 'POST',
headers: { 'Content-Type': 'application/json' },
body: JSON.stringify({ samples: q.slice(-MAX_SAMPLES) })
});
if (!res.ok) return { ok: false, status: res.status, sent: 0 };
writeQueue([]);
return { ok: true, sent: Math.min(q.length, MAX_SAMPLES) };
} catch {
return { ok: false, offline: true, sent: 0 };
}
}
function getTelemetryNotice(zh) {
if (!isEnabled()) return '';
return zh
? '开发测试版会匿名记录脱敏后的作业粘贴解析样本（不含邮箱、电话、链接或学号），以改进解析准确率。'
: 'Dev builds log scrubbed homework-paste parser samples (emails, phones, URLs & IDs removed) to improve parsing.';
}
Object.defineProperty(__exp, "flushParserTelemetry", { enumerable: true, get: () => flushParserTelemetry });
Object.defineProperty(__exp, "scrubHomeworkPaste", { enumerable: true, get: () => scrubHomeworkPaste });
Object.defineProperty(__exp, "enqueueParserSample", { enumerable: true, get: () => enqueueParserSample });
Object.defineProperty(__exp, "getTelemetryNotice", { enumerable: true, get: () => getTelemetryNotice });
});
__def("core/runtime-autophagy.js", function(__req, __exp) {
const { getFolioHost, getStore, safeStorage } = __req("core/env.js");
const { isZh } = __req("core/i18n.js");
const { getComputeClient } = __req("core/compute-client.ts");
const { migrateInlineAttachmentsToBlobStore } = __req("core/attachments.js");
const { invalidateAdaptivePlans } = __req("core/tasks.js");
const { el } = __req("ui/dom.js");
const { applyGlassTier } = __req("core/glass-tier.js");
const { getGlassPref } = __req("core/theme.js");
const LS_QUOTA_ASSUMED_BYTES = 5 * 1024 * 1024;
const AUTOPHAGY_HIGH_WATER = 0.70;
const AUTOPHAGY_LOW_WATER = 0.55;
const HOLLOW_IDLE_HIBERNATE_MS = 60_000;
const WORKER_IDLE_TERMINATE_MS = 45_000;
const SWEEP_COOLDOWN_MS = 120_000;
const LS_FLUX_PREF = 'landscape.flux_mode.v1';
let quotaArmed = true;
let lastSweepAt = 0;
function isGalaxyView() {
const b = globalThis.document?.body;
return b?.getAttribute?.('data-view') === 'notes' && b?.getAttribute?.('data-notes-mode') === 'galaxy';
}
function measureLocalStorageBytes() {
const ls = safeStorage();
const byKey = {};
let totalBytes = 0;
if (!ls) return { totalBytes: 0, ratio: 0, byKey };
try {
const len = Number(ls.length) || 0;
for (let i = 0; i < len; i++) {
const k = ls.key?.(i);
if (!k) continue;
const v = String(ls.getItem?.(k) || '');
const b = (k.length + v.length) * 2;
byKey[k] = b;
totalBytes += b;
}
} catch (_) {}
return {
totalBytes,
ratio: totalBytes / LS_QUOTA_ASSUMED_BYTES,
byKey
};
}
async function runSilentAutophagySweep(opts = {}) {
const store = opts.store || getStore();
const force = Boolean(opts.force);
const client = opts.computeClient || globalThis.__NOEMA_COMPUTE__ || getComputeClient();
const before = measureLocalStorageBytes();
if (before.ratio <= AUTOPHAGY_LOW_WATER) {
quotaArmed = true;
}
let hibernatedHollow = false;
let terminatedWorker = false;
let migratedBlobs = 0;
let tier = 0;
if (!opts.skipIdleShed) {
if (!isGalaxyView() && getFolioHost()?.hibernate?.()) {
hibernatedHollow = true;
tier = 1;
}
if (client && typeof client.getPendingCount === 'function' && client.getPendingCount() === 0 && client.isWorkerActive?.()) {
client.terminate();
terminatedWorker = true;
tier = 1;
}
}
try {
const ls = safeStorage();
if (ls?.getItem?.('orbitnotes.v1') !== null) {
ls.removeItem('orbitnotes.v1');
tier = Math.max(tier, 1);
}
} catch (_) {}
const now = Date.now();
const cooldownElapsed = now - lastSweepAt >= SWEEP_COOLDOWN_MS;
const underHighWater = before.ratio >= AUTOPHAGY_HIGH_WATER && quotaArmed && cooldownElapsed;
if (force || underHighWater) {
lastSweepAt = now;
if (before.ratio >= AUTOPHAGY_HIGH_WATER) quotaArmed = false;
const mig = await migrateInlineAttachmentsToBlobStore(store, { maxInlineBytes: 0 });
migratedBlobs = Number(mig?.migrated) || 0;
tier = 2;
const after = measureLocalStorageBytes();
const freedBytes = Math.max(Number(mig?.bytesFreed) || 0, Math.max(0, before.totalBytes - after.totalBytes));
return { tier:  (tier), freedBytes, hibernatedHollow, terminatedWorker, migratedBlobs };
}
const after = measureLocalStorageBytes();
return {
tier:  (tier),
freedBytes: Math.max(0, before.totalBytes - after.totalBytes),
hibernatedHollow,
terminatedWorker,
migratedBlobs
};
}
function isFluxMode() {
return Boolean(
globalThis.document?.documentElement?.getAttribute?.('data-flux') === '1'
|| safeStorage()?.getItem?.(LS_FLUX_PREF) === '1'
);
}
function removeFallbackRestorePill() {
globalThis.document?.getElementById?.('flux-restore-fallback')?.remove?.();
}
function ensureFallbackRestorePill(opts) {
const doc = globalThis.document;
if (!doc?.body || doc.querySelector?.('[data-testid="flux-restore-btn"]')) return;
const zh = isZh();
const btn = el('button', {
id: 'flux-restore-fallback',
type: 'button',
className: 'btn btn--xs btn--soft is-armed',
'data-testid': 'flux-restore-btn',
text: zh ? '恢复完整界面' : 'Restore Effects',
onClick: () => setFluxMode(false, opts)
});
doc.body.appendChild(btn);
}
function setFluxMode(active, opts = {}) {
const on = Boolean(active);
const store = opts.store || getStore();
const doc = globalThis.document;
const ls = safeStorage();
try {
if (on) ls?.setItem?.(LS_FLUX_PREF, '1');
else ls?.removeItem?.(LS_FLUX_PREF);
} catch (_) {}
if (doc?.documentElement) {
if (on) doc.documentElement.setAttribute('data-flux', '1');
else doc.documentElement.removeAttribute('data-flux');
}
if (on) {
getFolioHost()?.hibernate?.();
const client = opts.computeClient || globalThis.__NOEMA_COMPUTE__ || getComputeClient();
if (client?.getPendingCount?.() === 0 && client?.isWorkerActive?.()) {
client.terminate();
}
applyGlassTier(getGlassPref());
invalidateAdaptivePlans(store, false);
opts.onRefresh?.();
ensureFallbackRestorePill(opts);
} else {
removeFallbackRestorePill();
applyGlassTier(getGlassPref());
opts.onRefresh?.();
}
return on;
}
function initRuntimeAutophagy(ctx = {}) {
const store = ctx.store || getStore();
let hollowTimer = null;
let workerTimer = null;
let sweepTimer = null;
let disposed = false;
const scheduleHollowHibernate = () => {
if (hollowTimer) { clearTimeout(hollowTimer); hollowTimer = null; }
if (disposed || isGalaxyView()) return;
hollowTimer = setTimeout(() => {
hollowTimer = null;
if (disposed || isGalaxyView()) return;
getFolioHost()?.hibernate?.();
}, HOLLOW_IDLE_HIBERNATE_MS);
};
const checkWorkerIdle = () => {
if (disposed) return;
const cc = globalThis.__NOEMA_COMPUTE__ || getComputeClient();
if (cc && cc.isWorkerActive?.() && cc.getPendingCount?.() === 0) {
const last = cc.getLastActiveAt?.() || 0;
if (Date.now() - last >= WORKER_IDLE_TERMINATE_MS) {
cc.terminate();
}
}
};
const scheduleQuotaSweep = () => {
if (disposed || sweepTimer || globalThis.document?.hidden) return;
const run = () => {
sweepTimer = null;
if (!disposed) void runSilentAutophagySweep({ store, skipIdleShed: true });
};
if (typeof globalThis.requestIdleCallback === 'function') {
sweepTimer = globalThis.requestIdleCallback(run, { timeout: 3000 });
} else {
sweepTimer = setTimeout(run, 1500);
}
};
const onRouteOrVis = () => {
scheduleHollowHibernate();
if (!globalThis.document?.hidden) scheduleQuotaSweep();
};
globalThis.addEventListener?.('hashchange', onRouteOrVis);
globalThis.document?.addEventListener?.('visibilitychange', onRouteOrVis);
if (typeof globalThis.setInterval === 'function') {
workerTimer = setInterval(checkWorkerIdle, WORKER_IDLE_TERMINATE_MS);
}
if (typeof store?.on === 'function') {
store.on((e) => {
if (!disposed && (e?.type === 'change' || e?.type === 'reload')) scheduleQuotaSweep();
});
}
scheduleHollowHibernate();
scheduleQuotaSweep();
return () => {
disposed = true;
if (hollowTimer) clearTimeout(hollowTimer);
if (workerTimer) clearInterval(workerTimer);
if (sweepTimer) {
if (typeof globalThis.cancelIdleCallback === 'function') try { globalThis.cancelIdleCallback(sweepTimer); } catch (_) {}
clearTimeout(sweepTimer);
}
globalThis.removeEventListener?.('hashchange', onRouteOrVis);
globalThis.document?.removeEventListener?.('visibilitychange', onRouteOrVis);
};
}
Object.defineProperty(__exp, "runSilentAutophagySweep", { enumerable: true, get: () => runSilentAutophagySweep });
Object.defineProperty(__exp, "measureLocalStorageBytes", { enumerable: true, get: () => measureLocalStorageBytes });
Object.defineProperty(__exp, "isFluxMode", { enumerable: true, get: () => isFluxMode });
Object.defineProperty(__exp, "setFluxMode", { enumerable: true, get: () => setFluxMode });
Object.defineProperty(__exp, "initRuntimeAutophagy", { enumerable: true, get: () => initRuntimeAutophagy });
Object.defineProperty(__exp, "LS_QUOTA_ASSUMED_BYTES", { enumerable: true, get: () => LS_QUOTA_ASSUMED_BYTES });
Object.defineProperty(__exp, "AUTOPHAGY_HIGH_WATER", { enumerable: true, get: () => AUTOPHAGY_HIGH_WATER });
Object.defineProperty(__exp, "AUTOPHAGY_LOW_WATER", { enumerable: true, get: () => AUTOPHAGY_LOW_WATER });
Object.defineProperty(__exp, "HOLLOW_IDLE_HIBERNATE_MS", { enumerable: true, get: () => HOLLOW_IDLE_HIBERNATE_MS });
Object.defineProperty(__exp, "WORKER_IDLE_TERMINATE_MS", { enumerable: true, get: () => WORKER_IDLE_TERMINATE_MS });
Object.defineProperty(__exp, "SWEEP_COOLDOWN_MS", { enumerable: true, get: () => SWEEP_COOLDOWN_MS });
Object.defineProperty(__exp, "LS_FLUX_PREF", { enumerable: true, get: () => LS_FLUX_PREF });
});
__def("features/timetable/timetable-view.js", function(__req, __exp) {
const { clear, el } = __req("ui/dom.js");
const { icon } = __req("ui/icons.js");
const { isZh, t } = __req("core/i18n.js");
const { getStore, getSync, getTimetableImport, getU } = __req("core/env.js");
const { ensureStudyLoaded } = __req("core/loader.js");
const { openDialog } = __req("ui/dialog.js");
const { showToast } = __req("ui/toast.js");
const { exportLandscapeIcs, importIcsTransactional } = __req("ics/ics.ts");
const { st: stTr } = __req("features/study/study-i18n.js");
const { recordFeatureInteraction, renderContextualTipBanner } = __req("ui/contextual-tips.js");
const DOW_EN = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const DOW_ZH = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];
const SUBJECT_COLOR_PRESETS = [
'#ef4444', '#f97316', '#f59e0b', '#eab308', '#22c55e', '#10b981', '#14b8a6', '#06b6d4',
'#0ea5e9', '#3b82f6', '#5850ec', '#7c3aed', '#a855f7', '#d946ef', '#ec4899', '#64748b'
];
function findLesson(day, periodId, weekView) {
const store = getStore();
const rows = store.all('timetable').filter((e) => !e._del && e.day === day && e.periodId === periodId);
const wUpper = String(weekView || 'A').toUpperCase();
return rows.find((e) => String(e.week || 'all').toUpperCase() === wUpper)
|| rows.find((e) => String(e.week || 'all').toUpperCase() === 'ALL')
|| null;
}
function openCellDialog(day, period, weekView, onSaved) {
const store = getStore();
const existing = findLesson(day, period.id, weekView);
const subjects = store.activeSubjects();
const dowName = (isZh() ? DOW_ZH : DOW_EN)[day] || '';
const subjSel = el('select', 'select',
el('option', { value: '', text: t('unfiled') }),
...subjects.map((s) => el('option', { value: s.id, text: store.subjectName(s.id) }))
);
subjSel.value = existing?.subjectId || '';
const roomInp = el('input', { type: 'text', className: 'input', value: existing?.room || '' });
const teacherInp = el('input', { type: 'text', className: 'input', value: existing?.teacher || '' });
const weekSel = el('select', 'select',
el('option', { value: 'all', text: stTr('tt_both') }),
el('option', { value: 'A', text: stTr('tt_week_a') }),
el('option', { value: 'B', text: stTr('tt_week_b') })
);
weekSel.value = existing?.week || 'all';
let pendingColor = subjSel.value ? store.subjectColor(subjSel.value) : SUBJECT_COLOR_PRESETS[9];
const colorInp = el('input', {
type: 'color',
className: 'sr-only',
'data-testid': 'tt-cell-color-input',
value: /^#[0-9a-f]{6}$/i.test(pendingColor) ? pendingColor : '#3b82f6'
});
const liveDot = el('span', {
className: 'subj-color-dot',
style: { '--subj-col': pendingColor, background: pendingColor }
});
const colorHexLabel = el('span', { className: 'mono cmdk__meta', text: colorInp.value });
const dotBtns = [];
const applyPreviewColor = (hex) => {
pendingColor = hex;
if (/^#[0-9a-f]{6}$/i.test(hex)) colorInp.value = hex;
liveDot.style.setProperty('--subj-col', hex);
liveDot.style.background = hex;
colorHexLabel.textContent = hex;
for (const b of dotBtns) {
b.classList.toggle('is-active', b.getAttribute('data-color') === hex.toLowerCase());
}
recordFeatureInteraction('subject_color_customize');
};
colorInp.addEventListener('input', () => applyPreviewColor(colorInp.value));
colorInp.addEventListener('change', () => applyPreviewColor(colorInp.value));
subjSel.addEventListener('change', () => {
if (subjSel.value) applyPreviewColor(store.subjectColor(subjSel.value));
});
const swatches = el('div', 'subj-dot-palette',
liveDot,
...SUBJECT_COLOR_PRESETS.slice(0, 12).map((hex) => {
const btn = el('button', {
type: 'button',
className: `subj-swatch-dot${pendingColor.toLowerCase() === hex ? ' is-active' : ''}`,
'data-color': hex,
'aria-label': hex,
style: { background: hex, color: hex },
onClick: () => applyPreviewColor(hex)
});
dotBtns.push(btn);
return btn;
}),
el('label', { className: 'subj-custom-dot', title: isZh() ? '自定义颜色' : 'Custom color' }, colorInp),
colorHexLabel
);
const body = el('div', 'formgrid',
el('label', 'field field--wide', el('span', { className: 'field__label', text: t('subject_label') }), subjSel),
el('div', 'field field--wide', el('span', { className: 'field__label', text: isZh() ? '科目颜色' : 'Subject Color' }), swatches),
el('label', 'field', el('span', { className: 'field__label', text: stTr('tt_room') }), roomInp),
el('label', 'field', el('span', { className: 'field__label', text: stTr('tt_teacher') }), teacherInp),
el('label', 'field field--wide', el('span', { className: 'field__label', text: stTr('tt_week_scope') }), weekSel)
);
const actions = [];
if (existing) {
actions.push({
label: stTr('tt_clear'),
kind: 'danger',
apart: true,
onClick: () => {
store.remove('timetable', existing.id);
showToast(t('toast_deleted'), 'ok');
onSaved();
}
});
}
actions.push({ label: t('cancel') });
actions.push({
label: t('save'),
kind: 'primary',
submit: true,
onClick: () => {
if (!subjSel.value) {
showToast(stTr('tt_subj_req'), 'warn');
return false;
}
const patch = {
day,
periodId: period.id,
subjectId: subjSel.value,
room: roomInp.value.trim(),
teacher: teacherInp.value.trim(),
week: weekSel.value || 'all'
};
if (subjSel.value && pendingColor) {
store.patch('subjects', subjSel.value, { color: pendingColor });
}
if (existing) store.patch('timetable', existing.id, patch);
else store.add('timetable', patch);
getSync()?.now?.();
showToast(t('toast_saved'), 'ok');
onSaved();
return true;
}
});
openDialog({
title: `${dowName} · P${period.index || ''} (${period.start || ''}–${period.end || ''})`,
body,
size: 'sm',
actions
});
}
function openSubjectColorsDialog(onSaved) {
const store = getStore();
const zh = isZh();
const listEl = el('div', 'stack');
const draw = () => {
clear(listEl);
const subjects = store.activeSubjects();
if (!subjects.length) {
listEl.appendChild(el('p', { className: 'cmdk__meta', text: zh ? '暂无科目，请先在设置中新增科目。' : 'No active subjects yet.' }));
return;
}
for (const s of subjects) {
const curCol = store.subjectColor(s.id) || '#3b82f6';
const setColor = (hex) => {
recordFeatureInteraction('subject_color_customize');
store.patch('subjects', s.id, { color: hex });
getSync()?.now?.();
draw();
onSaved?.();
};
const pick = el('input', {
type: 'color',
className: 'sr-only',
'data-testid': 'tt-subject-color-input',
'data-subject-id': s.id,
value: /^#[0-9a-f]{6}$/i.test(curCol) ? curCol : '#3b82f6',
'aria-label': `${store.subjectName(s.id)} color`
});
pick.addEventListener('change', () => setColor(pick.value));
listEl.appendChild(el('div', {
className: 'subj-mgr-row',
'data-testid': 'tt-color-row',
style: { '--subj-col': curCol, flexDirection: 'column' }
},
el('span', { className: 'subj-mgr-rail' }),
el('div', {
className: 'subj-mgr-main',
'data-testid': 'tt-color-row-head'
},
el('div', { className: 'row', style: { minWidth: 0, gap: '8px' } },
el('span', { className: 'subj-color-dot', style: { '--subj-col': curCol, background: curCol } }),
el('strong', { text: store.subjectName(s.id), style: { overflowWrap: 'anywhere' } })
),
el('span', { className: 'mono cmdk__meta', text: curCol, style: { flexShrink: '0' } })
),
el('div', {
className: 'subj-dot-palette',
'data-testid': 'tt-color-row-swatches'
},
...SUBJECT_COLOR_PRESETS.map((hex) => el('button', {
type: 'button',
className: `subj-swatch-dot${curCol.toLowerCase() === hex ? ' is-active' : ''}`,
'data-testid': 'tt-color-swatch',
'data-subject-id': s.id,
'data-color': hex,
'aria-label': `${store.subjectName(s.id)} ${hex}`,
style: { background: hex, color: hex },
onClick: () => setColor(hex)
})),
el('label', { className: 'subj-custom-dot', title: zh ? '自定义颜色' : 'Custom color' }, pick)
)));
}
};
draw();
openDialog({
title: zh ? '自定义课程表科目颜色' : 'Customize Timetable Subject Colors',
body: listEl,
size: 'md',
actions: [{ label: t('done'), kind: 'primary', onClick: () => onSaved?.() }]
});
}
function openPeriodEditor(onSaved) {
const store = getStore();
const listEl = el('div', 'stack');
const draw = () => {
clear(listEl);
const cur = store.all('periods').slice().sort((a, b) => (a.index || 0) - (b.index || 0));
for (const p of cur) {
const startInp = el('input', { type: 'time', className: 'input', value: p.start || '08:00' });
const endInp = el('input', { type: 'time', className: 'input', value: p.end || '08:40' });
startInp.addEventListener('change', () => store.patch('periods', p.id, { start: startInp.value }));
endInp.addEventListener('change', () => store.patch('periods', p.id, { end: endInp.value }));
const delBtn = cur.length > 1
? el('button', {
type: 'button',
className: 'btn btn--xs btn--danger',
'aria-label': t('delete'),
text: '✕',
onClick: () => {
store.remove('periods', p.id);
draw();
}
})
: null;
listEl.appendChild(el('div', 'row',
el('strong', { text: `P${p.index}` }),
startInp,
el('span', { text: '–' }),
endInp,
delBtn
));
}
};
draw();
openDialog({
title: stTr('tt_periods'),
body: el('div', 'stack', listEl, el('button', {
type: 'button',
className: 'btn btn--sm btn--soft',
text: `+ ${isZh() ? '新增节次' : 'Add period'}`,
onClick: () => {
const curList = store.all('periods');
const nextIdx = (curList.length ? Math.max(...curList.map((x) => x.index || 0)) : 0) + 1;
store.add('periods', { index: nextIdx, label: `P${nextIdx}`, start: '16:00', end: '16:40' });
draw();
}
})),
size: 'sm',
actions: [{ label: t('done'), kind: 'primary', onClick: () => onSaved() }]
});
}
function renderTimetableView() {
const store = getStore();
const u = getU();
const today = u.today();
let weekView = store.weekFor(today);
if (weekView !== 'A' && weekView !== 'B') weekView = 'A';
const root = el('div', 'stack');
const rerender = () => {
clear(root);
root.appendChild(renderContextualTipBanner('timetable', {
onAction: () => openSubjectColorsDialog(rerender)
}));
const periods = store.all('periods').slice().sort((a, b) => (a.index || 0) - (b.index || 0));
const daysCount = store.settings().showWeekends ? 7 : 5;
const dowHeaders = (isZh() ? DOW_ZH : DOW_EN).slice(0, daysCount);
const actualWeek = store.weekFor(today);
const nextWeekOf = actualWeek === 'A' ? 'B' : 'A';
const wkSeg = el('div', { className: 'seg', role: 'tablist', 'data-testid': 'tt-week-seg' },
el('button', {
type: 'button',
role: 'tab',
'data-testid': 'tt-week-a',
'aria-selected': String(weekView === 'A'),
className: `seg__btn${weekView === 'A' ? ' is-active' : ''}`,
text: stTr('tt_week_a'),
onClick: () => { weekView = 'A'; rerender(); }
}),
el('button', {
type: 'button',
role: 'tab',
'data-testid': 'tt-week-b',
'aria-selected': String(weekView === 'B'),
className: `seg__btn${weekView === 'B' ? ' is-active' : ''}`,
text: stTr('tt_week_b'),
onClick: () => { weekView = 'B'; rerender(); }
}),
el('button', {
type: 'button',
role: 'tab',
'data-testid': 'tt-week-next',
'aria-selected': String(weekView === nextWeekOf),
className: `seg__btn${weekView === nextWeekOf && actualWeek !== weekView ? ' is-active' : ''}`,
text: isZh() ? '下周' : 'Next Week',
onClick: () => { weekView = nextWeekOf; rerender(); }
})
);
const icsInp = el('input', {
type: 'file',
accept: '.ics,text/calendar',
hidden: true,
onChange: async () => {
const f = icsInp.files?.[0];
if (!f) return;
const txt = await f.text();
icsInp.value = '';
const res = importIcsTransactional(store, txt);
rerender();
showToast(isZh() ? `已导入 ${res.added} 条 / 更新 ${res.updated} 条日程` : `ICS: ${res.added} added, ${res.updated} updated`, 'ok', {
label: t('undo'),
onClick: () => { res.undo(); rerender(); }
});
}
});
const icsMenu = el('div', { className: 'vanir-dropdown-menu', 'data-testid': 'tt-ics-menu', hidden: true },
el('button', {
type: 'button',
className: 'btn btn--sm btn--ghost',
'data-testid': 'tt-import-ics-btn',
text: isZh() ? '导入 .ics' : 'Import .ics',
onClick: () => { icsMenu.hidden = true; icsInp.click(); }
}),
el('button', {
type: 'button',
className: 'btn btn--sm btn--ghost',
'data-testid': 'tt-export-ics-btn',
text: isZh() ? '导出 .ics' : 'Export .ics',
onClick: () => {
icsMenu.hidden = true;
u.download(`vanir-schedule-${today}.ics`, exportLandscapeIcs(store, u), 'text/calendar');
showToast(t('toast_saved'), 'ok');
}
})
);
const custMenu = el('div', { className: 'vanir-dropdown-menu', 'data-testid': 'tt-customize-menu', hidden: true },
el('button', {
type: 'button',
className: 'btn btn--sm btn--ghost',
'data-testid': 'tt-colors-btn',
text: isZh() ? '科目颜色' : 'Subject Colors',
onClick: () => { custMenu.hidden = true; openSubjectColorsDialog(rerender); }
}),
el('button', {
type: 'button',
className: 'btn btn--sm btn--ghost',
'data-testid': 'tt-periods-btn',
text: stTr('tt_periods'),
onClick: () => { custMenu.hidden = true; openPeriodEditor(rerender); }
}),
actualWeek !== weekView ? el('button', {
type: 'button',
className: 'btn btn--sm btn--ghost',
'data-testid': 'tt-set-actual-btn',
text: stTr('tt_set_week'),
onClick: () => {
custMenu.hidden = true;
store.setRotationWeek(weekView, today);
showToast(t('toast_saved'), 'ok');
rerender();
}
}) : null
);
const icsToggle = el('button', {
type: 'button',
className: 'btn btn--sm btn--soft',
'data-testid': 'tt-ics-menu-btn',
'aria-expanded': 'false',
text: 'ICS ▾',
onClick: () => {
const nextOpen = icsMenu.hidden;
custMenu.hidden = true;
icsMenu.hidden = !nextOpen;
icsToggle.setAttribute('aria-expanded', String(nextOpen));
}
});
const custToggle = el('button', {
type: 'button',
className: 'btn btn--sm btn--soft',
'data-testid': 'tt-customize-menu-btn',
'aria-expanded': 'false',
text: isZh() ? '自定义 ▾' : 'Customize ▾',
onClick: () => {
const nextOpen = custMenu.hidden;
icsMenu.hidden = true;
custMenu.hidden = !nextOpen;
custToggle.setAttribute('aria-expanded', String(nextOpen));
}
});
const toolbar = el('div', 'row row--between row--wrap',
el('div', 'row row--wrap', wkSeg),
el('div', 'row row--wrap',
icsInp,
el('button', {
type: 'button',
className: 'btn btn--sm btn--primary',
'data-testid': 'tt-import-btn',
onClick: async () => {
await ensureStudyLoaded();
const imp = getTimetableImport();
if (imp?.open) imp.open(rerender);
}
}, icon('upload', 16), el('span', { text: stTr('tt_import') })),
el('div', 'vanir-menu-wrap', icsToggle, icsMenu),
el('div', 'vanir-menu-wrap', custToggle, custMenu)
)
);
const headRow = el('tr', null,
el('th', { text: '' }),
...dowHeaders.map((d) => el('th', { text: d }))
);
const bodyRows = periods.map((p) => {
const cells = [];
for (let d = 0; d < daysCount; d++) {
const entry = findLesson(d, p.id, weekView);
const sName = entry ? store.subjectName(entry.subjectId) : '';
const sCol = entry?.subjectId ? store.subjectColor(entry.subjectId) : '';
cells.push(el('td', null,
el('button', {
type: 'button',
className: 'tt-cell',
style: sCol ? {
borderLeftWidth: '4px',
borderLeftColor: sCol,
backgroundColor: `color-mix(in srgb, ${sCol} 16%, transparent)`
} : undefined,
onClick: () => openCellDialog(d, p, weekView, rerender)
},
sName
? [
el('div', 'row',
sCol ? el('span', { className: 'taskrow__dot', style: { background: sCol } }) : null,
el('span', { style: { fontWeight: '650', fontSize: '12.5px' }, text: sName })
),
entry.room ? el('div', { className: 'cmdk__meta', text: entry.room }) : null,
entry.teacher ? el('div', { className: 'cmdk__meta', style: { fontSize: '10.5px' }, text: entry.teacher }) : null
]
: el('div', { className: 'cmdk__meta', text: '+' }))
));
}
return el('tr', null,
el('th', null,
el('div', { style: { fontWeight: '700', fontSize: '12px' }, text: `P${p.index}` }),
el('div', { className: 'mono cmdk__meta', style: { fontSize: '10.5px' }, text: p.start || '' })
),
...cells
);
});
root.appendChild(toolbar);
const gridCard = el('div', 'card card--pad tt-grid-wrap vanir-study-table-wrap',
el('table', 'tt-table', el('thead', null, headRow), el('tbody', null, ...bodyRows))
);
root.appendChild(gridCard);
};
rerender();
return root;
}
Object.defineProperty(__exp, "renderTimetableView", { enumerable: true, get: () => renderTimetableView });
});
__def("ui/lang-gateway.js", function(__req, __exp) {
const { el } = __req("ui/dom.js");
const { setLang } = __req("core/i18n.js");
const { getStore } = __req("core/env.js");
const { createPixelIcon } = __req("ui/pixel-icons.js");
const DRAGON_TICK_MS = 150;
const EN_TICK_MS = 170;
const gwState = {
open: false,
cardEl: null,
dragonCanvas: null,
dragonTimerId: 0,
dragonRunning: false,
dragonX: -48,
dragonTick: 0,
enStageEl: null,
enCanvas: null,
enTimerId: 0,
enPreviewRunning: false,
choosingEn: false,
enTick: 0,
confirmTimerId: 0
};
function px(ctx, x, y, w, h, c) {
ctx.fillStyle = c;
ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}
function drawXiangyun(ctx, x, y, scale, flip = 1) {
const s = Math.max(1, scale);
const c1 = 'rgba(255, 244, 214, 0.52)';
const c2 = 'rgba(246, 196, 69, 0.42)';
px(ctx, x - 7 * s * flip, y, 14 * s, 2 * s, c1);
px(ctx, x - 5 * s * flip, y - 2 * s, 9 * s, 2 * s, c1);
px(ctx, x - 2 * s * flip, y - 4 * s, 5 * s, 2 * s, c2);
px(ctx, x + 4 * s * flip, y - 3 * s, 3 * s, 3 * s, c1);
px(ctx, x - 8 * s * flip, y - 1 * s, 3 * s, 2 * s, c2);
}
function drawLimb(ctx, sx, sy, front, phase, stride) {
const swing = Math.round(Math.sin(phase) * (front ? 4 : 3));
const lift = Math.round(Math.cos(phase) * 2);
const kx = sx + (front ? 3 : -3) + swing;
const ky = sy + 6 + lift;
const fx = kx + (front ? 5 : 2);
const fy = ky + 5;
const ink = '#26070d';
const red = '#b91c1c';
const hi = '#f25c3b';
const gold = '#f6c445';
const ivory = '#fff7d6';
px(ctx, sx - 2, sy + 1, 5, 5, ink);
px(ctx, sx - 1, sy + 2, 3, 3, red);
px(ctx, sx, sy + 2, 2, 2, hi);
px(ctx, Math.min(sx, kx) - 1, Math.min(sy + 4, ky), Math.abs(kx - sx) + 4, 4, ink);
px(ctx, Math.min(sx, kx), Math.min(sy + 4, ky) + 1, Math.abs(kx - sx) + 2, 2, red);
px(ctx, kx - 1, ky, Math.abs(fx - kx) + 3, fy - ky + 2, ink);
px(ctx, kx, ky + 1, Math.abs(fx - kx) + 1, fy - ky, gold);
const dir = stride >= 0 ? 1 : -1;
px(ctx, fx - 1, fy, 5, 2, gold);
px(ctx, fx + 3 * dir, fy - 1, 2, 1, ivory);
px(ctx, fx + 4 * dir, fy + 1, 2, 1, ivory);
px(ctx, fx + 2 * dir, fy + 2, 2, 1, ivory);
px(ctx, fx - 2 * dir, fy + 2, 2, 1, ivory);
}
function drawChineseDragonFrame(canvas) {
const ctx = canvas.getContext?.('2d');
if (!ctx) return;
ctx.imageSmoothingEnabled = false;
const W = canvas.width || 480;
const H = canvas.height || 220;
ctx.clearRect(0, 0, W, H);
const t = gwState.dragonTick;
const hx = gwState.dragonX;
const waveY = (phaseOffset) => 108
+ Math.sin(t * 0.44 - phaseOffset) * 20
+ Math.sin(t * 0.22 - phaseOffset * 0.5) * 6;
const headY = Math.round(waveY(0));
for (let c = 0; c < 5; c++) {
const cx = Math.round(hx - 18 - c * 38);
const cy = Math.round(waveY(c * 0.72) + (c % 2 === 0 ? -24 : 24));
if (cx > -24 && cx < W + 24) drawXiangyun(ctx, cx, cy, c % 2 === 0 ? 2 : 1, c % 2 === 0 ? 1 : -1);
}
const segCount = 34;
for (let i = segCount; i >= 1; i--) {
const phase = i * 0.24;
const sx = Math.round(hx - i * 4.4);
const sy = Math.round(waveY(phase));
const syPrev = Math.round(waveY(Math.max(0, (i - 1) * 0.24)));
const slope = syPrev - sy;
if (sx < -24 || sx > W + 24) continue;
const rad = i > 28 ? 2 : i > 22 ? 4 : i > 14 ? 6 : i > 4 ? 7 : 6;
if (i === 8 || i === 20) {
drawLimb(ctx, sx, sy, i === 8, t * 0.65 + (i === 20 ? Math.PI : 0), 1);
}
if (i === segCount) {
for (let f = 1; f <= 11; f++) {
const fx = sx - f * 2;
const fy1 = sy + Math.round(Math.sin(t * 0.8 + f * 0.5) * 3) - 3;
const fy2 = sy + Math.round(Math.cos(t * 0.7 + f * 0.4) * 3) + 2;
px(ctx, fx, fy1, 3, 2, f < 5 ? '#d62828' : '#f6c445');
px(ctx, fx - 1, fy2, 3, 2, f < 6 ? '#f25c3b' : '#fff1a8');
}
px(ctx, sx - 25, sy + ((t % 2) ? -4 : 3), 2, 2, '#2dd4bf');
px(ctx, sx - 29, sy + ((t % 2) ? 2 : -2), 2, 2, '#fff1a8');
}
px(ctx, sx - rad - 1, sy - rad - 1, rad * 2 + 2, rad * 2 + 2, '#26070d');
px(ctx, sx - rad, sy - rad, rad * 2, rad * 2, '#7c111b');
px(ctx, sx - rad, sy - rad, rad * 2, Math.max(2, rad * 2 - 2), i % 2 === 0 ? '#d62828' : '#b91c1c');
px(ctx, sx - rad + 1, sy - rad, Math.max(2, rad * 2 - 2), Math.max(1, Math.floor(rad * 0.7)), '#f25c3b');
const bellyY = sy + Math.max(1, rad - 3);
px(ctx, sx - rad + 1, bellyY, Math.max(2, rad * 2 - 2), 2, '#f6c445');
px(ctx, sx - Math.max(1, rad - 2), bellyY + 1, Math.max(2, rad * 2 - 4), 1, '#fff1a8');
if (i % 3 === 0 && rad >= 4) {
px(ctx, sx - 1, bellyY, 1, 2, '#b86814');
px(ctx, sx, sy - 1, 2, 2, '#991b1b');
}
if (i % 2 === 1 && i < 31) {
const spineH = rad >= 6 ? 4 : 3;
const spineTilt = slope > 1 ? -1 : slope < -1 ? 1 : 0;
px(ctx, sx - 2, sy - rad - spineH, 3, spineH, '#26070d');
px(ctx, sx - 1 + spineTilt, sy - rad - spineH + 1, 2, spineH - 1, i <= 7 ? '#2dd4bf' : '#f6c445');
px(ctx, sx - 1 + spineTilt, sy - rad - spineH + 1, 1, 1, '#fff1a8');
}
if (i === 7 || i === 19) {
px(ctx, sx - 4, sy - rad - 3, 5, 2, '#f25c3b');
px(ctx, sx - 6, sy - rad - 4, 3, 2, '#f6c445');
}
}
if (hx > -40 && hx < W + 40) {
const x0 = Math.round(hx - 6);
const y0 = Math.round(headY - 12);
px(ctx, x0 + 2, y0 - 9, 3, 10, '#26070d');
px(ctx, x0 + 3, y0 - 8, 2, 9, '#b86814');
px(ctx, x0 + 3, y0 - 9, 2, 4, '#f6c445');
px(ctx, x0 - 3, y0 - 11, 7, 2, '#f6c445');
px(ctx, x0 - 4, y0 - 13, 3, 3, '#fff1a8');
px(ctx, x0 - 1, y0 - 7, 4, 2, '#f6c445');
px(ctx, x0 + 7, y0 - 10, 2, 8, '#f6c445');
px(ctx, x0 + 5, y0 - 12, 3, 2, '#fff1a8');
px(ctx, x0 - 4, y0 - 1, 8, 15, '#26070d');
px(ctx, x0 - 5, y0 + 1, 4, 4, '#2dd4bf');
px(ctx, x0 - 6, y0 + 2, 3, 2, '#0f766e');
px(ctx, x0 - 3, y0, 7, 13, '#d62828');
px(ctx, x0 - 4, y0 + 6, 4, 6, '#f6c445');
px(ctx, x0 - 6, y0 + 9, 3, 4, '#f25c3b');
px(ctx, x0 + 2, y0 - 1, 18, 11, '#26070d');
px(ctx, x0 + 3, y0, 15, 9, '#d62828');
px(ctx, x0 + 5, y0, 11, 3, '#f25c3b');
px(ctx, x0 + 8, y0 + 1, 7, 2, '#f6c445');
px(ctx, x0 + 9, y0 + 1, 3, 1, '#fff1a8');
px(ctx, x0 + 10, y0 + 3, 4, 3, '#26070d');
px(ctx, x0 + 11, y0 + 3, 2, 2, '#2dd4bf');
px(ctx, x0 + 12, y0 + 3, 1, 1, '#fff7d6');
px(ctx, x0 + 17, y0 + 1, 8, 7, '#26070d');
px(ctx, x0 + 18, y0 + 2, 6, 5, '#f25c3b');
px(ctx, x0 + 21, y0, 3, 3, '#f6c445');
px(ctx, x0 + 22, y0 + 2, 2, 1, '#26070d');
px(ctx, x0 + 10, y0 + 8, 12, 5, '#26070d');
px(ctx, x0 + 12, y0 + 9, 7, 3, '#7c111b');
px(ctx, x0 + 13, y0 + 10, 5, 2, '#ef4444');
px(ctx, x0 + 16, y0 + 7, 2, 3, '#fff7d6');
px(ctx, x0 + 21, y0 + 7, 2, 3, '#fff7d6');
px(ctx, x0 + 17, y0 + 11, 1, 2, '#fff7d6');
px(ctx, x0 + 9, y0 + 12, 13, 4, '#26070d');
px(ctx, x0 + 10, y0 + 13, 11, 2, '#b91c1c');
px(ctx, x0 + 7, y0 + 14, 7, 3, '#f6c445');
px(ctx, x0 + 4, y0 + 16, 5, 3, '#fff1a8');
for (let w = 0; w < 14; w++) {
const wx = x0 + 22 + w;
const wyTop = y0 + 3 + Math.round(Math.sin(t * 0.7 + w * 0.45) * 2.5 - w * 0.25);
const wyBot = y0 + 11 + Math.round(Math.cos(t * 0.65 + w * 0.4) * 2 + w * 0.2);
px(ctx, wx, wyTop, 2, 1, w < 5 ? '#f6c445' : '#fff1a8');
if (w < 11) px(ctx, x0 + 19 - w * 0.3 + w, wyBot, 2, 1, '#f6c445');
}
const px0 = x0 + 40;
const py0 = y0 + 5 + Math.round(Math.sin(t * 0.55) * 3);
px(ctx, px0 - 3, py0 - 3, 9, 9, 'rgba(242, 92, 59, 0.35)');
px(ctx, px0 - 1, py0 - 1, 5, 5, '#26070d');
px(ctx, px0, py0, 4, 4, '#f97316');
px(ctx, px0 + 1, py0 + 1, 2, 2, '#fff7d6');
px(ctx, px0 + 1, py0 - 4 - (t % 2), 2, 2, '#f6c445');
px(ctx, px0 - 4, py0 + 1, 2, 1, '#f6c445');
px(ctx, px0 + 6, py0 + 1, 2, 1, '#2dd4bf');
}
}
function drawEnglishStageFrame(canvas) {
const ctx = canvas.getContext?.('2d');
if (!ctx) return;
ctx.imageSmoothingEnabled = false;
const W = 144;
const H = 68;
const t = gwState.enTick;
ctx.fillStyle = '#18243d';
ctx.fillRect(0, 0, W, H);
ctx.fillStyle = '#233559';
ctx.fillRect(0, 34, W, 34);
const cx = 14 + ((t * 2) % 40);
ctx.fillStyle = 'rgba(235, 245, 255, 0.72)';
ctx.fillRect(cx, 12, 16, 4);
ctx.fillRect(cx + 3, 9, 9, 3);
const bx = 36;
ctx.fillStyle = '#473628';
ctx.fillRect(bx, 28, 18, 40);
ctx.fillStyle = '#cbb082';
ctx.fillRect(bx + 1, 29, 16, 39);
ctx.fillStyle = '#a88d62';
for (let sy = 32; sy < 66; sy += 6) {
ctx.fillRect(bx + 3, sy, 2, 4);
ctx.fillRect(bx + 8, sy, 2, 4);
ctx.fillRect(bx + 13, sy, 2, 4);
}
ctx.fillStyle = '#785a3c';
ctx.fillRect(bx - 1, 16, 20, 14);
ctx.fillStyle = '#d9be8e';
ctx.fillRect(bx, 17, 18, 12);
ctx.fillStyle = '#18141c';
ctx.fillRect(bx + 4, 19, 10, 8);
ctx.fillStyle = '#fde68a';
ctx.fillRect(bx + 5, 20, 8, 6);
ctx.fillStyle = '#18141c';
ctx.fillRect(bx + 8, 21, 1, 3);
ctx.fillRect(bx + 9, 23, 2 + (t % 2), 1);
ctx.fillStyle = '#1e293b';
for (let i = 0; i < 12; i++) {
const hw = Math.max(1, 10 - Math.floor(i * 0.85));
ctx.fillRect(bx + 9 - hw, 15 - i, hw * 2, 1);
}
ctx.fillStyle = '#ffd166';
ctx.fillRect(bx + 8, 2, 2, 3);
const fx = 78;
const fy = 20;
ctx.fillStyle = '#94a3b8';
ctx.fillRect(fx - 2, fy - 2, 2, 48);
ctx.fillStyle = '#ffd166';
ctx.fillRect(fx - 2, fy - 4, 2, 2);
const fw = 36;
const fh = 22;
for (let col = 0; col < fw; col++) {
const waveY = Math.round(Math.sin(t * 0.65 + col * 0.25) * 1.4);
const sx = fx + col;
const sy = fy + waveY;
ctx.fillStyle = waveY > 0 ? '#dbe5f0' : '#ffffff';
ctx.fillRect(sx, sy, 1, fh);
ctx.fillStyle = '#dc2626';
ctx.fillRect(sx, sy + 9, 1, 4);
if (col >= 16 && col <= 19) {
ctx.fillRect(sx, sy, 1, fh);
}
}
for (let y = 0; y < H; y++) {
for (let x = 0; x < W; x++) {
const dist = Math.min(x, W - 1 - x, y, H - 1 - y);
if (dist <= 1) {
ctx.clearRect(x, y, 1, 1);
} else if (dist <= 4 && (x + y) % 2 === 0) {
ctx.clearRect(x, y, 1, 1);
} else if (dist <= 7 && (x % 2 === 0 && y % 2 === 0)) {
ctx.clearRect(x, y, 1, 1);
}
}
}
}
function triggerDragonFlight() {
if (gwState.dragonTimerId) {
clearInterval(gwState.dragonTimerId);
gwState.dragonTimerId = 0;
}
if (!gwState.dragonCanvas || !gwState.dragonCanvas.isConnected) {
const cv = el('canvas', {
className: 'lang-dragon-canvas',
width: 480,
height: 220,
'data-testid': 'lang-dragon-canvas',
'aria-hidden': 'true'
});
gwState.dragonCanvas = cv;
globalThis.document?.body?.appendChild?.(cv);
}
gwState.dragonX = -48;
gwState.dragonTick = 0;
drawChineseDragonFrame(gwState.dragonCanvas);
const reduced = Boolean(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
if (reduced) {
gwState.dragonX = 240;
drawChineseDragonFrame(gwState.dragonCanvas);
return;
}
gwState.dragonRunning = true;
gwState.dragonTimerId = setInterval(() => {
if (!gwState.dragonCanvas?.isConnected) {
clearInterval(gwState.dragonTimerId);
gwState.dragonTimerId = 0;
gwState.dragonRunning = false;
return;
}
gwState.dragonTick++;
gwState.dragonX += 11;
drawChineseDragonFrame(gwState.dragonCanvas);
if (gwState.dragonX > 660) {
clearInterval(gwState.dragonTimerId);
gwState.dragonTimerId = 0;
gwState.dragonRunning = false;
gwState.dragonCanvas?.remove?.();
gwState.dragonCanvas = null;
}
}, DRAGON_TICK_MS);
}
function stopEnglishStage(force = false) {
if (gwState.choosingEn && !force) return;
if (gwState.enTimerId) {
clearInterval(gwState.enTimerId);
gwState.enTimerId = 0;
}
gwState.enPreviewRunning = false;
if (gwState.enStageEl) gwState.enStageEl.hidden = true;
}
function startEnglishStage() {
if (gwState.enStageEl) gwState.enStageEl.hidden = false;
if (!gwState.enCanvas) return;
gwState.enTick = 0;
drawEnglishStageFrame(gwState.enCanvas);
if (gwState.enTimerId) return;
const reduced = Boolean(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
if (reduced) return;
gwState.enPreviewRunning = true;
gwState.enTimerId = setInterval(() => {
if (!gwState.enCanvas?.isConnected) {
clearInterval(gwState.enTimerId);
gwState.enTimerId = 0;
gwState.enPreviewRunning = false;
return;
}
gwState.enTick++;
drawEnglishStageFrame(gwState.enCanvas);
}, EN_TICK_MS);
}
function destroyLanguageGateway() {
if (gwState.dragonTimerId) { clearInterval(gwState.dragonTimerId); gwState.dragonTimerId = 0; }
if (gwState.enTimerId) { clearInterval(gwState.enTimerId); gwState.enTimerId = 0; }
if (gwState.confirmTimerId) { clearTimeout(gwState.confirmTimerId); gwState.confirmTimerId = 0; }
gwState.dragonRunning = false;
gwState.enPreviewRunning = false;
gwState.choosingEn = false;
gwState.open = false;
gwState.dragonCanvas?.remove?.();
gwState.dragonCanvas = null;
gwState.cardEl?.remove?.();
gwState.cardEl = null;
gwState.enStageEl = null;
gwState.enCanvas = null;
}
function getLanguageGatewayState() {
return {
open: gwState.open,
dragonRunning: gwState.dragonRunning,
dragonX: gwState.dragonX,
enPreviewRunning: gwState.enPreviewRunning
};
}
function openLanguageGateway(opts = {}) {
destroyLanguageGateway();
gwState.open = true;
const enCanvas = el('canvas', {
className: 'lang-en-stage__canvas',
width: 144,
height: 68,
'data-testid': 'lang-en-canvas',
'aria-hidden': 'true'
});
const enStage = el('div', { className: 'lang-en-stage', 'data-testid': 'lang-en-stage' }, enCanvas);
enStage.hidden = true;
gwState.enCanvas = enCanvas;
gwState.enStageEl = enStage;
const choose = (code) => {
const store = getStore();
try { store?.setSettings?.({ lang: code }); } catch (_) {}
setLang(code);
if (code === 'en' && !opts.instant) {
gwState.choosingEn = true;
startEnglishStage();
gwState.confirmTimerId = setTimeout(() => {
destroyLanguageGateway();
opts.onSelected?.(code);
}, 450);
} else {
destroyLanguageGateway();
opts.onSelected?.(code);
}
};
const btnEn = el('button', {
type: 'button',
className: 'btn btn--sm lang-opt',
'data-testid': 'lang-opt-en',
onMouseenter: startEnglishStage,
onMouseleave: () => stopEnglishStage(),
onFocus: startEnglishStage,
onBlur: () => stopEnglishStage(),
onClick: () => choose('en')
}, createPixelIcon('hourglass', 10), el('span', { text: 'English' }));
const btnZh = el('button', {
type: 'button',
className: 'btn btn--sm lang-opt',
'data-testid': 'lang-opt-zh',
onMouseenter: () => { stopEnglishStage(); triggerDragonFlight(); },
onFocus: () => { stopEnglishStage(); triggerDragonFlight(); },
onClick: () => choose('zh')
}, createPixelIcon('flame', 10), el('span', { text: '中文' }));
const hintEl = el('div', {
className: 'lang-gateway__hint',
'data-testid': 'lang-gateway-hint',
text: 'You can always change the language options in Settings · 随时可在设置中更改语言'
});
const card = el('div', {
className: 'card onboarding-card lang-gateway',
'data-testid': 'lang-gateway',
role: 'region',
'aria-label': 'Language Gateway'
},
el('div', 'onboarding-card__head',
el('div', 'row', createPixelIcon('sparkle', 10), el('strong', { text: 'Choose Language / 选择语言' })),
el('button', {
type: 'button',
className: 'btn btn--xs btn--ghost',
'data-testid': 'lang-skip',
text: 'Skip',
onClick: () => {
destroyLanguageGateway();
opts.onSkip?.();
}
})
),
enStage,
el('div', 'lang-gateway__grid', btnEn, btnZh),
hintEl);
gwState.cardEl = card;
globalThis.document?.body?.appendChild?.(card);
return card;
}
Object.defineProperty(__exp, "drawChineseDragonFrame", { enumerable: true, get: () => drawChineseDragonFrame });
Object.defineProperty(__exp, "triggerDragonFlight", { enumerable: true, get: () => triggerDragonFlight });
Object.defineProperty(__exp, "destroyLanguageGateway", { enumerable: true, get: () => destroyLanguageGateway });
Object.defineProperty(__exp, "getLanguageGatewayState", { enumerable: true, get: () => getLanguageGatewayState });
Object.defineProperty(__exp, "openLanguageGateway", { enumerable: true, get: () => openLanguageGateway });
});
__def("ui/user-profile.js", function(__req, __exp) {
const { clear, el } = __req("ui/dom.js");
const { isZh, t } = __req("core/i18n.js");
const { getStore, getSync } = __req("core/env.js");
const { openDialog } = __req("ui/dialog.js");
const { showToast } = __req("ui/toast.js");
function px(ctx, x, y, w, h, c) {
ctx.fillStyle = c;
ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}
function drawGenderFigureCanvas(canvas, gender = 'male', tick = 0) {
const ctx = canvas?.getContext?.('2d');
if (!ctx) return;
ctx.imageSmoothingEnabled = false;
const W = canvas.width || 48;
const H = canvas.height || 64;
ctx.clearRect(0, 0, W, H);
const bob = tick % 2 === 1 ? 1 : 0;
const blink = tick % 11 === 10;
const ink = '#14151c';
const skin = '#f5cba7';
const skinShadow = '#dfb08a';
const blush = '#eb8c8c';
px(ctx, 13, 58, 22, 3, 'rgba(0,0,0,0.22)');
if (gender === 'female') {
const hair = '#4a2b20';
const hairHi = '#7a4b38';
const ribbon = '#dc2626';
const card = '#b91c1c';
const cardShade = '#881337';
const collar = '#f8fafc';
const skirt = '#1e3a5f';
const skirtHi = '#2c5282';
const shoe = '#291d19';
px(ctx, 14, 12 + bob, 20, 22, ink);
px(ctx, 15, 13 + bob, 18, 20, hair);
px(ctx, 13, 21 + bob, 3, 13, hair);
px(ctx, 32, 21 + bob, 3, 13, hair);
px(ctx, 16, 6 + bob, 16, 8, ink);
px(ctx, 17, 7 + bob, 14, 7, hair);
px(ctx, 19, 8 + bob, 8, 2, hairHi);
px(ctx, 21, 5 + bob, 6, 3, ribbon);
px(ctx, 23, 6 + bob, 2, 1, '#fecaca');
px(ctx, 17, 13 + bob, 14, 12, skin);
px(ctx, 17, 23 + bob, 14, 2, skinShadow);
px(ctx, 17, 12 + bob, 5, 3, hair);
px(ctx, 26, 12 + bob, 5, 3, hair);
if (!blink) {
px(ctx, 19, 18 + bob, 2, 3, ink);
px(ctx, 27, 18 + bob, 2, 3, ink);
px(ctx, 19, 18 + bob, 1, 1, '#ffffff');
px(ctx, 27, 18 + bob, 1, 1, '#ffffff');
} else {
px(ctx, 19, 20 + bob, 2, 1, ink);
px(ctx, 27, 20 + bob, 2, 1, ink);
}
px(ctx, 18, 21 + bob, 2, 1, blush);
px(ctx, 28, 21 + bob, 2, 1, blush);
px(ctx, 23, 22 + bob, 2, 1, '#b4535a');
px(ctx, 22, 25 + bob, 4, 2, skinShadow);
px(ctx, 15, 27 + bob, 18, 12, ink);
px(ctx, 16, 28 + bob, 16, 10, card);
px(ctx, 19, 28 + bob, 10, 4, collar);
px(ctx, 22, 30 + bob, 4, 4, ribbon);
px(ctx, 16, 36 + bob, 16, 2, cardShade);
px(ctx, 12, 29 + bob, 3, 9, ink);
px(ctx, 13, 29 + bob, 2, 7, card);
px(ctx, 13, 36 + bob, 2, 3, skin);
px(ctx, 33, 29 + bob, 3, 9, ink);
px(ctx, 33, 29 + bob, 2, 7, card);
px(ctx, 33, 36 + bob, 2, 3, skin);
px(ctx, 14, 38 + bob, 20, 9, ink);
px(ctx, 15, 39 + bob, 18, 7, skirt);
for (let p = 17; p <= 29; p += 4) px(ctx, p, 39 + bob, 2, 7, skirtHi);
px(ctx, 18, 47 + bob, 4, 8, skin);
px(ctx, 26, 47 + bob, 4, 8, skin);
px(ctx, 18, 50 + bob, 4, 5, '#f8fafc');
px(ctx, 26, 50 + bob, 4, 5, '#f8fafc');
px(ctx, 17, 55, 5, 4, ink);
px(ctx, 18, 56, 3, 2, shoe);
px(ctx, 26, 55, 5, 4, ink);
px(ctx, 27, 56, 3, 2, shoe);
return;
}
const hair = '#1f2433';
const hairHi = '#3b4561';
const coat = '#254b7c';
const coatShade = '#1a365d';
const shirt = '#f1f5f9';
const tie = '#c2410c';
const pants = '#2d3345';
const boots = '#271e1a';
px(ctx, 15, 6 + bob, 18, 9, ink);
px(ctx, 16, 7 + bob, 16, 8, hair);
px(ctx, 18, 8 + bob, 9, 2, hairHi);
px(ctx, 14, 11 + bob, 3, 6, hair);
px(ctx, 31, 11 + bob, 3, 6, hair);
px(ctx, 17, 13 + bob, 14, 12, ink);
px(ctx, 17, 13 + bob, 14, 12, skin);
px(ctx, 17, 23 + bob, 14, 2, skinShadow);
px(ctx, 17, 12 + bob, 14, 2, hair);
px(ctx, 24, 13 + bob, 4, 2, hair);
if (!blink) {
px(ctx, 19, 18 + bob, 2, 2, ink);
px(ctx, 27, 18 + bob, 2, 2, ink);
px(ctx, 19, 18 + bob, 1, 1, '#ffffff');
px(ctx, 27, 18 + bob, 1, 1, '#ffffff');
} else {
px(ctx, 19, 19 + bob, 2, 1, ink);
px(ctx, 27, 19 + bob, 2, 1, ink);
}
px(ctx, 22, 22 + bob, 4, 1, '#9c5a44');
px(ctx, 22, 25 + bob, 4, 2, skinShadow);
px(ctx, 14, 27 + bob, 20, 15, ink);
px(ctx, 15, 28 + bob, 18, 13, coat);
px(ctx, 20, 28 + bob, 8, 7, shirt);
px(ctx, 23, 29 + bob, 2, 8, tie);
px(ctx, 15, 39 + bob, 18, 2, coatShade);
px(ctx, 11, 28 + bob, 3, 12, ink);
px(ctx, 12, 29 + bob, 2, 9, coat);
px(ctx, 12, 38 + bob, 2, 3, skin);
px(ctx, 34, 28 + bob, 3, 12, ink);
px(ctx, 34, 29 + bob, 2, 9, coat);
px(ctx, 34, 38 + bob, 2, 3, skin);
px(ctx, 16, 42 + bob, 16, 13, ink);
px(ctx, 17, 42 + bob, 6, 13, pants);
px(ctx, 25, 42 + bob, 6, 13, pants);
px(ctx, 23, 45 + bob, 2, 10, '#14151c');
px(ctx, 16, 55, 7, 4, ink);
px(ctx, 17, 56, 5, 2, boots);
px(ctx, 25, 55, 7, 4, ink);
px(ctx, 26, 56, 5, 2, boots);
}
const AVATAR_PRESETS = [
{ id: 'male_scholar', gender: 'male', labelEn: 'Scholar', labelZh: '学院男生', bg: '#1e3a5f', hair: '#1f2433', coat: '#254b7c', skin: '#f5cba7' },
{ id: 'male_ember', gender: 'male', labelEn: 'Ranger', labelZh: '林野男生', bg: '#245239', hair: '#4a2b13', coat: '#b57b45', skin: '#e5b887' },
{ id: 'male_night', gender: 'male', labelEn: 'Astronomer', labelZh: '观星男生', bg: '#312e81', hair: '#0f172a', coat: '#6366f1', skin: '#f8d5c2' },
{ id: 'female_academy', gender: 'female', labelEn: 'Academy', labelZh: '学院女生', bg: '#4c1d24', hair: '#4a2b20', coat: '#b91c1c', skin: '#f5cba7' },
{ id: 'female_pine', gender: 'female', labelEn: 'Herbalist', labelZh: '松林女生', bg: '#14532d', hair: '#2c1b12', coat: '#15803d', skin: '#ffe0bd' },
{ id: 'female_plum', gender: 'female', labelEn: 'Archivist', labelZh: '典籍女生', bg: '#3b0764', hair: '#18181b', coat: '#7c3aed', skin: '#f1c27d' }
];
function buildPresetAvatarDataUrl(presetId) {
const p = AVATAR_PRESETS.find((x) => x.id === presetId) || AVATAR_PRESETS[0];
const isFem = p.gender === 'female';
const hairTail = isFem
? `<rect x="4" y="6" width="8" height="7" fill="${p.hair}"/>`
: '';
const rib = isFem
? `<rect x="7" y="12" width="2" height="2" fill="#f8fafc"/>`
: `<rect x="7" y="12" width="2" height="3" fill="#eab308"/>`;
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges">`
+ `<rect width="16" height="16" fill="${p.bg}"/>`
+ hairTail
+ `<rect x="4" y="2" width="8" height="4" fill="${p.hair}"/>`
+ `<rect x="5" y="5" width="6" height="5" fill="${p.skin}"/>`
+ `<rect x="6" y="7" width="1" height="1" fill="#14151c"/><rect x="9" y="7" width="1" height="1" fill="#14151c"/>`
+ `<rect x="4" y="11" width="8" height="5" fill="${p.coat}"/>`
+ rib
+ `</svg>`;
return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}
function compressAvatarImageFile(file) {
return new Promise((resolve, reject) => {
if (!file) return reject(new Error('no_file'));
const reader = new FileReader();
reader.onerror = () => reject(new Error('read_failed'));
reader.onload = () => {
const rawUrl = String(reader.result || '');
if (!rawUrl) return reject(new Error('empty_file'));
const img = new Image();
img.onerror = () => resolve(rawUrl.slice(0, 64000));
img.onload = () => {
try {
const c = document.createElement('canvas');
c.width = 128;
c.height = 128;
const ctx = c.getContext('2d');
if (!ctx) return resolve(rawUrl);
const side = Math.min(img.width || 128, img.height || 128);
const sx = Math.max(0, Math.floor(((img.width || side) - side) / 2));
const sy = Math.max(0, Math.floor(((img.height || side) - side) / 2));
ctx.drawImage(img, sx, sy, side, side, 0, 0, 128, 128);
resolve(c.toDataURL('image/png'));
} catch (_) {
resolve(rawUrl);
}
};
img.src = rawUrl;
};
reader.readAsDataURL(file);
});
}
function openUserProfileModal(onSaved) {
const store = getStore();
const s = store?.settings?.() || {};
const zh = isZh();
let draftGender = s.userGender === 'female' || s.userGender === 'male' ? s.userGender : '';
let draftAvatar = typeof s.userAvatar === 'string' && /^data:image\//i.test(s.userAvatar) ? s.userAvatar : '';
const previewSlot = el('div', {
className: 'row row--center',
style: { width: '76px', height: '76px', border: '2px solid var(--px-edge)', background: 'var(--bg-elev)', overflow: 'hidden', flex: '0 0 auto' }
});
const nameInp = el('input', {
type: 'text',
className: 'input',
'data-testid': 'profile-name-input',
value: s.displayName || '',
placeholder: zh ? '账册署名…' : 'Ledger display name…'
});
const renderPreview = () => {
clear(previewSlot);
if (draftAvatar) {
previewSlot.appendChild(el('img', {
src: draftAvatar,
alt: 'Avatar preview',
style: { width: '100%', height: '100%', objectFit: 'cover', imageRendering: 'pixelated' }
}));
} else {
const cvs = el('canvas', { width: 48, height: 64, style: { width: '48px', height: '64px', imageRendering: 'pixelated' } });
drawGenderFigureCanvas(cvs, draftGender || 'male', 0);
previewSlot.appendChild(cvs);
}
};
renderPreview();
const genderHost = el('div', 'row row--wrap');
const renderGenders = () => {
clear(genderHost);
for (const [gId, lbl] of [['male', zh ? '男生' : 'Male'], ['female', zh ? '女生' : 'Female']]) {
const fig = el('canvas', { width: 48, height: 64, style: { width: '36px', height: '48px', imageRendering: 'pixelated' } });
drawGenderFigureCanvas(fig, gId, 0);
genderHost.appendChild(el('button', {
type: 'button',
className: `btn btn--xs${draftGender === gId ? ' btn--primary' : ' btn--soft'}`,
'data-testid': `profile-gender-${gId}`,
style: { height: 'auto', padding: '6px 10px' },
onClick: () => {
draftGender = gId;
renderGenders();
renderPreview();
}
}, fig, el('span', { text: lbl })));
}
genderHost.appendChild(el('button', {
type: 'button',
className: `chip${!draftGender ? ' is-active' : ''}`,
'data-testid': 'profile-gender-none',
text: zh ? '不指定' : 'Unspecified',
onClick: () => {
draftGender = '';
renderGenders();
renderPreview();
}
}));
};
renderGenders();
const fileInp = el('input', {
type: 'file',
accept: 'image/*',
hidden: true,
'data-testid': 'profile-avatar-file',
onChange: async () => {
const f = fileInp.files?.[0];
if (!f) return;
try {
draftAvatar = await compressAvatarImageFile(f);
renderPreview();
} catch (_) {
showToast(zh ? '无法读取该头像图片。' : 'Could not read that image.', 'warn');
}
}
});
const presetRow = el('div', 'row row--wrap', ...AVATAR_PRESETS.map((p) => {
const url = buildPresetAvatarDataUrl(p.id);
return el('button', {
type: 'button',
className: 'btn btn--xs btn--soft',
'data-testid': `profile-preset-${p.id}`,
style: { padding: '3px 6px', height: 'auto' },
onClick: () => {
draftAvatar = url;
if (!draftGender) draftGender = p.gender;
renderGenders();
renderPreview();
}
},
el('img', { src: url, alt: zh ? p.labelZh : p.labelEn, style: { width: '22px', height: '22px', imageRendering: 'pixelated' } }),
el('span', { text: zh ? p.labelZh : p.labelEn }));
}));
const body = el('div', 'stack',
el('div', 'row',
previewSlot,
el('div', { className: 'stack', style: { flex: '1', minWidth: 0 } },
el('label', 'field',
el('span', { className: 'field__label', text: zh ? '昵称 / 署名' : 'Display Name' }),
nameInp
),
el('div', 'row row--wrap',
fileInp,
el('button', {
type: 'button',
className: 'btn btn--xs btn--primary',
'data-testid': 'profile-avatar-upload',
text: zh ? '上传头像图片' : 'Upload Photo',
onClick: () => fileInp.click()
}),
el('button', {
type: 'button',
className: 'btn btn--xs btn--ghost',
'data-testid': 'profile-avatar-reset',
text: zh ? '使用像素角色形象' : 'Use Pixel Figure',
onClick: () => {
draftAvatar = '';
renderPreview();
}
})
)
)
),
el('div', 'stack',
el('span', { className: 'field__label', text: zh ? '选择性别与形象' : 'Gender & Figure' }),
genderHost
),
el('div', 'stack',
el('span', { className: 'field__label', text: zh ? '或选择像素头像预设' : 'Or Pick a Pixel Portrait' }),
presetRow
)
);
return openDialog({
title: zh ? '个人资料与头像' : 'User Profile & Avatar',
body,
size: 'md',
actions: [
{ label: t('cancel') },
{
label: t('save'),
kind: 'primary',
submit: true,
onClick: () => {
const cleanName = nameInp.value.trim().slice(0, 40);
store?.setSettings?.({
displayName: cleanName,
anonymousAgency: !cleanName && Boolean(store?.settings?.()?.anonymousAgency),
userGender: draftGender,
userAvatar: draftAvatar
});
getSync()?.now?.();
showToast(t('toast_saved'), 'ok');
onSaved?.();
return true;
}
}
]
});
}
Object.defineProperty(__exp, "drawGenderFigureCanvas", { enumerable: true, get: () => drawGenderFigureCanvas });
Object.defineProperty(__exp, "buildPresetAvatarDataUrl", { enumerable: true, get: () => buildPresetAvatarDataUrl });
Object.defineProperty(__exp, "compressAvatarImageFile", { enumerable: true, get: () => compressAvatarImageFile });
Object.defineProperty(__exp, "openUserProfileModal", { enumerable: true, get: () => openUserProfileModal });
});
__def("ui/identity-gateway.js", function(__req, __exp) {
const { el } = __req("ui/dom.js");
const { isZh } = __req("core/i18n.js");
const { getStore } = __req("core/env.js");
const { drawGenderFigureCanvas } = __req("ui/user-profile.js");
const LS_ID_DONE = 'sp.v10.identity_done';
const MORPH_MS = 450;
const MYSTERY_THRESHOLD_MS = 7000;
const PERSONAS = [
{ skin: '#f8d5c2', hair: '#2c1b12', coat: '#3b82f6', style: 'straight' },
{ skin: '#8d5524', hair: '#151218', coat: '#f59e0b', style: 'afro' },
{ skin: '#e5b887', hair: '#4a2b13', coat: '#ef4444', style: 'bun' },
{ skin: '#5c3317', hair: '#0d0c10', coat: '#10b981', style: 'braids' },
{ skin: '#c68642', hair: '#2b1e16', coat: '#8b5cf6', style: 'wavy' },
{ skin: '#ffe0bd', hair: '#c2410c', coat: '#14b8a6', style: 'fade' },
{ skin: '#a5693d', hair: '#19161b', coat: '#ec4899', style: 'afro' },
{ skin: '#f1c27d', hair: '#1f2430', coat: '#eab308', style: 'straight' }
];
const idState = {
open: false,
cardEl: null,
canvasEl: null,
maleFigureEl: null,
femaleFigureEl: null,
inputEl: null,
timerId: 0,
elapsedMs: 0,
tick: 0,
mode: 'morphing'
};
function hasIdentityCompleted(storeOverride) {
const store = storeOverride || getStore();
if (String(store?.settings?.()?.displayName || '').trim()) return true;
try {
if (localStorage.getItem(LS_ID_DONE) === '1') return true;
} catch (_) {}
return false;
}
function getIdentityGatewayState() {
return {
open: idState.open,
elapsedMs: idState.elapsedMs,
tick: idState.tick,
mode: idState.mode
};
}
function drawPerchCharacter(canvas) {
const ctx = canvas?.getContext?.('2d');
if (!ctx) return;
ctx.imageSmoothingEnabled = false;
ctx.clearRect(0, 0, 36, 36);
const px = (x, y, w, h, c) => {
ctx.fillStyle = c;
ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
};
if (idState.mode === 'mystery') {
const rim = '#e9d8a6';
const blk = '#050507';
const bob = idState.tick % 2 === 0 ? 0 : 1;
px(16, 1 + bob, 4, 1, rim);
px(19, 2 + bob, 1, 2, rim);
px(17, 4 + bob, 2, 1, rim);
px(17, 6 + bob, 2, 1, rim);
px(12, 9, 12, 11, rim);
px(11, 20, 14, 10, rim);
px(12, 30, 4, 5, rim);
px(20, 30, 4, 5, rim);
px(13, 10, 10, 9, blk);
px(12, 21, 12, 8, blk);
px(13, 29, 2, 5, blk);
px(21, 29, 2, 5, blk);
return;
}
const p = PERSONAS[idState.tick % PERSONAS.length];
const rim = '#18141c';
if (p.style === 'afro') {
px(10, 7, 16, 12, rim);
px(11, 8, 14, 10, p.hair);
} else if (p.style === 'bun') {
px(15, 5, 6, 4, p.hair);
px(12, 9, 12, 9, rim);
px(13, 10, 10, 7, p.hair);
} else if (p.style === 'braids') {
px(12, 9, 12, 12, p.hair);
px(10, 14, 2, 9, p.hair);
px(24, 14, 2, 9, p.hair);
} else {
px(12, 9, 12, 10, rim);
px(13, 10, 10, 8, p.hair);
}
px(13, 12, 10, 8, p.skin);
px(14, 10, 8, 3, p.hair);
px(15, 15, 1, 2, '#18141c');
px(20, 15, 1, 2, '#18141c');
px(11, 20, 14, 10, rim);
px(12, 21, 12, 8, p.coat);
px(10, 22, 2, 5, p.skin);
px(24, 22, 2, 5, p.skin);
const kick = idState.tick % 2;
px(13, 29, 3, 5 + kick, '#2b3040');
px(20, 29, 3, 6 - kick, '#2b3040');
}
function stepIdentityMorph(deltaMs = MORPH_MS) {
idState.elapsedMs += Math.max(0, Number(deltaMs) || 0);
idState.tick += 1;
idState.mode = idState.elapsedMs >= MYSTERY_THRESHOLD_MS ? 'mystery' : 'morphing';
if (idState.canvasEl) {
idState.canvasEl.setAttribute('data-state', idState.mode);
drawPerchCharacter(idState.canvasEl);
}
if (idState.maleFigureEl) drawGenderFigureCanvas(idState.maleFigureEl, 'male', idState.tick);
if (idState.femaleFigureEl) drawGenderFigureCanvas(idState.femaleFigureEl, 'female', idState.tick);
return getIdentityGatewayState();
}
function destroyIdentityGateway() {
if (idState.timerId) {
clearInterval(idState.timerId);
idState.timerId = 0;
}
if (idState.cardEl) {
idState.cardEl.remove?.();
idState.cardEl = null;
}
idState.canvasEl = null;
idState.maleFigureEl = null;
idState.femaleFigureEl = null;
idState.inputEl = null;
idState.open = false;
}
function openIdentityGateway(opts = {}) {
const doc = globalThis.document;
if (!doc?.body) return null;
destroyIdentityGateway();
idState.open = true;
idState.elapsedMs = 0;
idState.tick = 0;
idState.mode = 'morphing';
const perchCanvas = el('canvas', {
width: 36,
height: 36,
className: 'identity-perch',
'data-testid': 'identity-perch-canvas',
'data-state': 'morphing',
'aria-hidden': 'true'
});
idState.canvasEl = perchCanvas;
drawPerchCharacter(perchCanvas);
const zh = isZh();
const curStore = getStore();
let selectedGender = curStore?.settings?.()?.userGender === 'female' || curStore?.settings?.()?.userGender === 'male'
? curStore.settings().userGender
: '';
const nameInp = el('input', {
type: 'text',
className: 'input',
autofocus: true,
'data-testid': 'identity-name-input',
placeholder: zh ? '例如：小明…' : 'e.g. Alex…',
'aria-label': zh ? '账册署名' : 'What should we call you?'
});
idState.inputEl = nameInp;
const maleCvs = el('canvas', { width: 48, height: 64, 'data-testid': 'identity-figure-male', style: { width: '48px', height: '64px', imageRendering: 'pixelated' } });
const femaleCvs = el('canvas', { width: 48, height: 64, 'data-testid': 'identity-figure-female', style: { width: '48px', height: '64px', imageRendering: 'pixelated' } });
idState.maleFigureEl = maleCvs;
idState.femaleFigureEl = femaleCvs;
drawGenderFigureCanvas(maleCvs, 'male', 0);
drawGenderFigureCanvas(femaleCvs, 'female', 0);
const maleBtn = el('button', {
type: 'button',
className: `btn btn--sm${selectedGender === 'male' ? ' btn--primary' : ' btn--soft'}`,
'data-testid': 'identity-gender-male',
'aria-pressed': String(selectedGender === 'male'),
style: { flex: '1', height: 'auto', padding: '8px', flexDirection: 'column', gap: '4px' }
}, maleCvs, el('span', { text: zh ? '男生' : 'Male' }));
const femaleBtn = el('button', {
type: 'button',
className: `btn btn--sm${selectedGender === 'female' ? ' btn--primary' : ' btn--soft'}`,
'data-testid': 'identity-gender-female',
'aria-pressed': String(selectedGender === 'female'),
style: { flex: '1', height: 'auto', padding: '8px', flexDirection: 'column', gap: '4px' }
}, femaleCvs, el('span', { text: zh ? '女生' : 'Female' }));
const syncGenderUi = () => {
maleBtn.className = `btn btn--sm${selectedGender === 'male' ? ' btn--primary' : ' btn--soft'}`;
femaleBtn.className = `btn btn--sm${selectedGender === 'female' ? ' btn--primary' : ' btn--soft'}`;
maleBtn.setAttribute('aria-pressed', String(selectedGender === 'male'));
femaleBtn.setAttribute('aria-pressed', String(selectedGender === 'female'));
};
maleBtn.addEventListener('click', () => {
selectedGender = selectedGender === 'male' ? '' : 'male';
syncGenderUi();
});
femaleBtn.addEventListener('click', () => {
selectedGender = selectedGender === 'female' ? '' : 'female';
syncGenderUi();
});
const genderPicker = el('div', { className: 'stack', 'data-testid': 'identity-gender-picker', style: { width: '100%' } },
el('span', { className: 'field__label', text: zh ? '选择性别形象（可选）' : 'Select Figure / Gender (optional)' }),
el('div', 'row', maleBtn, femaleBtn)
);
const commit = () => {
const clean = nameInp.value.trim().slice(0, 40);
const store = getStore();
const patch = {};
if (clean) {
patch.displayName = clean;
patch.anonymousAgency = false;
}
if (selectedGender) patch.userGender = selectedGender;
if (Object.keys(patch).length) store?.setSettings?.(patch);
try { localStorage.setItem(LS_ID_DONE, '1'); } catch (_) {}
destroyIdentityGateway();
opts.onDone?.(clean);
};
const skip = () => {
if (selectedGender) getStore()?.setSettings?.({ userGender: selectedGender });
try { localStorage.setItem(LS_ID_DONE, '1'); } catch (_) {}
destroyIdentityGateway();
opts.onSkip?.();
};
const forgetName = () => {
const store = getStore();
idState.mode = 'mystery';
perchCanvas.setAttribute('data-state', 'mystery');
drawPerchCharacter(perchCanvas);
store?.setSettings?.({ displayName: '', anonymousAgency: true, ...(selectedGender ? { userGender: selectedGender } : {}) });
try { localStorage.setItem(LS_ID_DONE, '1'); } catch (_) {}
destroyIdentityGateway();
opts.onSkip?.();
};
nameInp.addEventListener('keydown', (e) => {
if (e.key === 'Enter') {
e.preventDefault();
commit();
}
});
const card = el('div', {
className: 'card card--pad identity-gw',
role: 'dialog',
'aria-modal': 'true',
'data-testid': 'identity-gateway'
},
perchCanvas,
el('div', { className: 'identity-gw__title', text: zh ? '账册将如何署名？' : 'What name shall the ledger keep?' }),
el('div', { className: 'identity-gw__sub', text: zh ? '你可以随时在设置中修改或清除昵称。' : 'You can change or remove your name anytime in Settings.' }),
nameInp,
genderPicker,
el('div', 'row row--between',
el('button', {
type: 'button',
className: 'btn btn--xs btn--ghost',
'data-testid': 'identity-skip-btn',
text: zh ? '暂不作答' : 'Ask Not Now',
onClick: skip
}),
el('button', {
type: 'button',
className: 'btn btn--sm btn--primary',
'data-testid': 'identity-submit-btn',
text: zh ? '铭记此名 →' : 'Inscribe Name →',
onClick: commit
})
),
el('button', {
type: 'button',
className: 'btn btn--xs btn--ghost',
'data-testid': 'identity-forget-name-btn',
style: {
whiteSpace: 'normal',
height: 'auto',
minHeight: '32px',
lineHeight: '1.35',
padding: '6px 10px',
width: '100%'
},
text: zh ? '跳过 · 暂不设置昵称' : 'Skip · Continue without a name',
onClick: forgetName
}));
const backdrop = el('div', { className: 'modal-backdrop' }, card);
doc.body.appendChild(backdrop);
idState.cardEl = backdrop;
if (opts.instant) nameInp.focus?.();
else setTimeout(() => nameInp.focus?.(), 20);
if (!opts.instant && typeof globalThis.setInterval === 'function') {
idState.timerId = setInterval(() => {
if (!backdrop.isConnected) {
destroyIdentityGateway();
return;
}
stepIdentityMorph(MORPH_MS);
}, MORPH_MS);
}
return backdrop;
}
Object.defineProperty(__exp, "hasIdentityCompleted", { enumerable: true, get: () => hasIdentityCompleted });
Object.defineProperty(__exp, "getIdentityGatewayState", { enumerable: true, get: () => getIdentityGatewayState });
Object.defineProperty(__exp, "stepIdentityMorph", { enumerable: true, get: () => stepIdentityMorph });
Object.defineProperty(__exp, "destroyIdentityGateway", { enumerable: true, get: () => destroyIdentityGateway });
Object.defineProperty(__exp, "openIdentityGateway", { enumerable: true, get: () => openIdentityGateway });
});
__def("ui/onboarding.js", function(__req, __exp) {
const { clear, el } = __req("ui/dom.js");
const { isZh, t } = __req("core/i18n.js");
const { getStore, getU } = __req("core/env.js");
const { createPixelIcon } = __req("ui/pixel-icons.js");
const { startFocusTask } = __req("ui/focus-dock.js");
const { destroyLanguageGateway, openLanguageGateway } = __req("ui/lang-gateway.js");
const { destroyIdentityGateway, hasIdentityCompleted, openIdentityGateway } = __req("ui/identity-gateway.js");
const { playFanfare, playSuccessChime } = __req("core/audio.js");
const LS_ONBOARDED = 'sp.v10.onboarded';
const FINALE_TICK_MS = 170;
const OB_STR = {
en: {
ob_guide_label: 'Skip Setup',
ob_claim_bonus: 'Ready',
ob_bonus_claimed: 'Done',
ob_skip: 'Skip',
ob_back: 'Back',
ob_next: 'Next Decision ->',
ob_finish: 'Finish Setup',
ob_finale_title: 'Setup Complete',
ob_finale_sub: 'Your timetable, tasks, and notes are ready whenever you are.',
ob_finale_cta: 'Make the First Decision'
},
zh: {
ob_guide_label: '跳过引导',
ob_claim_bonus: '留存（+修筑与松林）',
ob_bonus_claimed: '已留存 · +修筑与松林',
ob_skip: '作罢',
ob_back: '返回',
ob_next: '下一抉择 ->',
ob_finish: '封存并忘却过往',
ob_finale_title: '旧事已忘',
ob_finale_sub: '昨日已无权索取。只留存值得归你所有之物。',
ob_finale_cta: '作出第一项抉择'
}
};
const obTxt = (k) => (isZh() ? OB_STR.zh[k] : OB_STR.en[k]) || k;
const obState = {
active: false,
step: 0,
cardEl: null,
finaleEl: null,
finaleRunning: false,
finaleTick: 0,
finaleTimerId: 0,
marioJumpIdx: -1,
rockets: [],
sparks: [],
spotlightEl: null,
keyHandler: null,
opts: {}
};
const PX_GLYPHS = {
I: [0b111, 0b010, 0b010, 0b010, 0b111],
T: [0b111, 0b010, 0b010, 0b010, 0b010],
S: [0b111, 0b100, 0b111, 0b001, 0b111],
F: [0b111, 0b100, 0b110, 0b100, 0b100],
O: [0b111, 0b101, 0b101, 0b101, 0b111],
R: [0b110, 0b101, 0b110, 0b101, 0b101],
G: [0b111, 0b100, 0b101, 0b101, 0b111],
E: [0b111, 0b100, 0b110, 0b100, 0b111],
N: [0b101, 0b111, 0b111, 0b101, 0b101],
' ': [0, 0, 0, 0, 0]
};
function shouldAutoLaunchOnboarding(storeOverride) {
const store = storeOverride || getStore();
try {
if (localStorage.getItem(LS_ONBOARDED) === '1') return false;
} catch (_) {}
if (store?.settings?.()?.v10Onboarded === true) return false;
const cols = ['timetable', 'homework', 'todos', 'notes', 'folio_note'];
let total = 0;
for (const col of cols) {
const items = store?.all?.(col) || [];
total += items.filter((x) => x && !x._del).length;
}
if (total > 0) {
markOnboarded(store);
return false;
}
return true;
}
function markOnboarded(storeOverride) {
const store = storeOverride || getStore();
try { localStorage.setItem(LS_ONBOARDED, '1'); } catch (_) {}
try { store?.setSettings?.({ v10Onboarded: true }); } catch (_) {}
}
function clearSpotlight() {
if (obState.spotlightEl) {
obState.spotlightEl.classList?.remove('pixel-spotlight');
obState.spotlightEl = null;
}
}
function applySpotlight(selector) {
clearSpotlight();
if (!selector) return;
const elFound = globalThis.document?.querySelector?.(selector);
if (elFound) {
elFound.classList?.add('pixel-spotlight');
obState.spotlightEl = elFound;
}
}
function getOnboardingState() {
return {
active: obState.active,
step: obState.step,
finaleOpen: Boolean(obState.finaleEl),
finaleRunning: obState.finaleRunning,
finaleTick: obState.finaleTick,
marioJumpIdx: obState.marioJumpIdx
};
}
function destroyOnboarding() {
clearSpotlight();
destroyIdentityGateway();
destroyLanguageGateway();
if (obState.finaleTimerId) {
clearInterval(obState.finaleTimerId);
obState.finaleTimerId = 0;
}
obState.finaleRunning = false;
if (obState.keyHandler) {
globalThis.removeEventListener?.('keydown', obState.keyHandler);
obState.keyHandler = null;
}
if (obState.cardEl) {
obState.cardEl.remove?.();
obState.cardEl = null;
}
if (obState.finaleEl) {
obState.finaleEl.remove?.();
obState.finaleEl = null;
}
obState.active = false;
}
function spawnSideRocket(side) {
const palette = ['#e9d8a6', '#d4b06a', '#cbd5e1', '#7d96ad', '#9e2a35'];
obState.rockets.push({
x: side === 'left' ? 26 + ((obState.finaleTick * 3) % 9) : 134 - ((obState.finaleTick * 5) % 9),
y: 88,
vy: -4,
targetY: 24 + ((obState.finaleTick * 7) % 20),
col: palette[(obState.finaleTick + (side === 'left' ? 0 : 2)) % palette.length],
side
});
}
function stepFinaleWorld() {
const t = obState.finaleTick++;
const calmPhase = t >= 35;
if (obState.marioJumpIdx >= 0) {
obState.marioJumpIdx++;
if (obState.marioJumpIdx > 6) obState.marioJumpIdx = -1;
} else if (!calmPhase && t % 12 === 4) {
obState.marioJumpIdx = 0;
}
if (!calmPhase && t % 5 === 0) spawnSideRocket('left');
if (!calmPhase && t % 5 === 3) spawnSideRocket('right');
const nextRockets = [];
for (const r of obState.rockets) {
r.y += r.vy;
if (r.y <= r.targetY) {
const dirs = [
[0, -1.8], [1.4, -1.2], [1.8, 0], [1.4, 1.2], [0, 1.8], [-1.4, 1.2], [-1.8, 0], [-1.4, -1.2]
];
for (const [dx, dy] of dirs) {
obState.sparks.push({ x: r.x, y: r.y, vx: dx, vy: dy, col: r.col, life: 9 });
}
} else {
nextRockets.push(r);
}
}
obState.rockets = nextRockets;
const nextSparks = [];
for (const s of obState.sparks) {
s.x += s.vx * 0.7;
s.y += s.vy * 0.7;
s.vy += 0.18;
s.life--;
if (s.life > 0) nextSparks.push(s);
}
obState.sparks = nextSparks;
}
function drawBannerJiggle(ctx, tick) {
const msg = 'IT IS FORGOTTEN';
let x = 22;
const baseY = 9;
for (let i = 0; i < msg.length; i++) {
const glyph = PX_GLYPHS[msg[i]];
const boilY = ((tick + i) % 5 === 0) ? -1 : 0;
if (glyph) {
for (let r = 0; r < 5; r++) {
for (let c = 0; c < 3; c++) {
if ((glyph[r] >> (2 - c)) & 1) {
ctx.fillStyle = '#05070c';
ctx.fillRect(x + c + 1, baseY + r + boilY + 1, 1, 1);
ctx.fillStyle = msg[i] === ' ' ? 'transparent' : ((i % 2 === 0) ? '#e9d8a6' : '#cbd5e1');
ctx.fillRect(x + c, baseY + r + boilY, 1, 1);
}
}
}
}
x += msg[i] === ' ' ? 4 : 7;
}
}
function drawStardewMarioCharacter(ctx, tick, jumpIdx) {
const cx = 80;
const floor = 88;
const arcDy = [1, -4, -9, -12, -9, -4, 1];
const dy = jumpIdx >= 0 ? arcDy[jumpIdx] : 0;
const isJumping = jumpIdx >= 1 && jumpIdx <= 5;
const sway = tick % 4;
const px = (dx, yOff, w, h, col) => {
ctx.fillStyle = col;
ctx.fillRect(Math.round(cx + dx), Math.round(floor + dy + yOff), Math.round(w), Math.round(h));
};
ctx.fillStyle = 'rgba(2, 6, 14, 0.5)';
ctx.fillRect(cx - (isJumping ? 5 : 7), floor, isJumping ? 10 : 14, 3);
px(-4, -4, 3, 4, '#18181f');
px(1, -4, 3, 4, '#18181f');
px(-6, -15, 12, 11, '#292e3d');
px(-5, -14, 10, 9, '#4a1016');
px(-6, -15, 12, 2, '#cbd5e1');
const handY = isJumping ? -23 : (sway >= 2 ? -18 : -16);
px(6, handY, 2, 7, '#d8c2ab');
px(6, handY - 4, 3, 4, '#d4b06a');
px(7, handY - 3, 1, 2, '#fef08a');
px(-8, -14, 2, 5, '#d8c2ab');
px(-4, -22, 8, 7, '#1e2028');
px(-3, -20, 6, 5, '#d8c2ab');
px(-2, -18, 1, 2, '#121318');
px(1, -18, 1, 2, '#121318');
px(-5, -24, 10, 3, '#7a1c24');
px(-4, -25, 8, 2, '#cbd5e1');
}
function drawFinaleCanvas(canvas) {
const ctx = canvas.getContext?.('2d');
if (!ctx) return;
ctx.imageSmoothingEnabled = false;
const W = 160;
const H = 104;
const t = obState.finaleTick;
ctx.fillStyle = '#090d16';
ctx.fillRect(0, 0, W, H);
ctx.fillStyle = '#111827';
ctx.fillRect(0, 56, W, 32);
ctx.fillStyle = '#cbd5e1';
[[14, 22], [38, 30], [64, 19], [98, 26], [124, 20], [146, 32]].forEach(([sx, sy], i) => {
const syDrift = 16 + ((sy + t * (1 + (i % 2))) % 68);
ctx.fillRect(sx, syDrift, 1, 1);
});
ctx.fillStyle = '#e9d8a6';
[[24, 24], [78, 20], [132, 24]].forEach(([sx, sy], i) => {
ctx.fillRect(sx + ((t + i) % 2), sy, 2, 2);
});
ctx.fillStyle = '#1e293b';
ctx.fillRect(0, 88, W, 16);
ctx.fillStyle = '#cbd5e1';
for (let gx = 2; gx < W; gx += 10) {
ctx.fillRect(gx, 88, 6, 2);
}
[24, 132].forEach((mx) => {
ctx.fillStyle = '#334155';
ctx.fillRect(mx - 2, 82, 6, 6);
ctx.fillStyle = '#d4b06a';
ctx.fillRect(mx - 1, 81, 4, 2);
});
for (const r of obState.rockets) {
ctx.fillStyle = '#fef08a';
ctx.fillRect(Math.round(r.x), Math.round(r.y), 2, 3);
ctx.fillStyle = r.col;
ctx.fillRect(Math.round(r.x), Math.round(r.y + 3), 2, 2);
}
for (const s of obState.sparks) {
ctx.fillStyle = s.col;
ctx.fillRect(Math.round(s.x), Math.round(s.y), s.life > 4 ? 2 : 1, s.life > 4 ? 2 : 1);
}
drawBannerJiggle(ctx, t);
drawStardewMarioCharacter(ctx, t, obState.marioJumpIdx);
}
function openFinaleCelebration(onClose) {
if (obState.finaleTimerId) clearInterval(obState.finaleTimerId);
if (obState.finaleEl) { obState.finaleEl.remove(); obState.finaleEl = null; }
obState.finaleTick = 0;
obState.marioJumpIdx = 0;
obState.rockets = [];
obState.sparks = [];
spawnSideRocket('left');
spawnSideRocket('right');
const canvas = el('canvas', {
className: 'onboarding-finale__canvas',
width: 160,
height: 104,
'data-testid': 'onboarding-finale-canvas',
'aria-label': obTxt('ob_finale_title'),
onClick: () => {
obState.marioJumpIdx = 0;
spawnSideRocket(obState.finaleTick % 2 === 0 ? 'left' : 'right');
drawFinaleCanvas(canvas);
}
});
const closeModal = () => {
destroyOnboarding();
onClose?.();
};
const modal = el('div', {
className: 'modal-backdrop onboarding-finale-backdrop',
'data-testid': 'onboarding-finale-modal',
role: 'dialog',
'aria-modal': 'true'
}, el('div', 'modal modal--sm onboarding-finale',
el('div', 'modal__head',
el('div', 'row', createPixelIcon('confetti', 20), el('h2', { className: 'modal__title', text: obTxt('ob_finale_title') }))
),
el('div', 'modal__body stack',
canvas,
el('p', { className: 'onboarding-finale__copy', text: obTxt('ob_finale_sub') })
),
el('div', 'modal__foot',
el('button', {
type: 'button',
className: 'btn btn--primary',
'data-testid': 'onboarding-finale-close',
onClick: closeModal
}, createPixelIcon('play', 10), el('span', { text: obTxt('ob_finale_cta') }))
)
));
obState.finaleEl = modal;
globalThis.document?.body?.appendChild?.(modal);
drawFinaleCanvas(canvas);
const reduced = Boolean(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
if (!reduced) {
obState.finaleTimerId = setInterval(() => {
if (!obState.finaleEl?.isConnected) {
clearInterval(obState.finaleTimerId);
obState.finaleTimerId = 0;
obState.finaleRunning = false;
return;
}
stepFinaleWorld();
drawFinaleCanvas(canvas);
}, FINALE_TICK_MS);
obState.finaleRunning = true;
}
obState.keyHandler = (e) => { if (e.key === 'Escape') closeModal(); };
globalThis.addEventListener?.('keydown', obState.keyHandler);
return modal;
}
function getSteps(zh) {
return [
{
view: 'timetable',
spotlight: '[data-testid="tt-import-btn"], .card',
icon: 'scroll',
title: zh ? '第一步 · 添加课程表' : 'Step 1 · Add Your Timetable',
body: zh
? '先录入一周课程表。课表就绪后，当前节次、科目识别与 GPA 学分计算将自动联动。'
: 'Add your weekly timetable first so current periods, subject matching, and GPA credits work automatically.',
actionLabel: zh ? '写入 1 节示例物理课' : 'Add 1 Sample Class'
},
{
view: 'tasks',
spotlight: '.quickcap',
icon: 'decision',
title: zh ? '第二步 · 一行快速记作业' : 'Step 2 · Quick-Add a Task in One Line',
body: zh
? '无需填写复杂表单。输入“物理 练习卷3 明天 40分钟 !! #考试”，科目、截止日期、预计时长与优先级会自动识别。'
: 'No multi-box forms. Type one line like "Phy ws3 tmw 40m !! #exam" — subject, due date, duration, and priority parse automatically.',
actionLabel: zh ? '填入一行示范' : 'Insert Sample Task'
},
{
view: 'today',
spotlight: '.budget-card',
icon: 'hourglass',
title: zh ? '第三步 · 规划今日时长与专注' : 'Step 3 · Plan Today & Start Focusing',
body: zh
? '预计时长会汇总为今日工作量，逾期任务可随时延期或清理；需要安静专注时点击开始 25 分钟计时。'
: 'Estimated minutes total up cleanly into Today\'s workload. Defer or clear overdue items anytime, and launch a 25-minute focus timer.',
actionLabel: zh ? '开启 25 分钟专注' : 'Start 25m Focus'
},
{
view: 'notes',
spotlight: '#folio-stage, .notes-list, .topbar',
icon: 'preserve',
title: zh ? '第四步 · 记录笔记与使用工具' : 'Step 4 · Write Notes & Explore Tools',
body: zh
? '在笔记中支持 Markdown、公式与 3D 星系浏览；工具页内置计算器、闪卡复习、GPA 与错题本。'
: 'Write Markdown notes or browse them in the 3D Galaxy. Inside Tools you\'ll find the Calculator, Flashcards, GPA, and Mistake Log.',
actionLabel: ''
}
];
}
function runStepAction(idx, bonusBadge) {
const store = getStore();
const u = getU();
const zh = isZh();
if (idx === 0) {
const subs = store?.activeSubjects?.() || [];
let phy = subs.find((s) => /phy|物理/i.test(`${s.name || ''} ${s.code || ''}`));
if (!phy && store?.addSubject) {
const res = store.addSubject({ name: zh ? '物理' : 'Physics', code: 'Phy', color: '#38bdf8' });
phy = res?.subject || null;
}
const existingP = (store?.all?.('periods') || []).filter((p) => !p._del);
if (!existingP.length && store?.add) {
store.add('periods', { index: 1, label: 'P1', start: '08:00', end: '08:45' });
}
if (phy && store?.add) {
store.add('timetable', {
day: 0,
periodIndex: 1,
start: '08:00',
end: '08:45',
subjectId: phy.id,
room: 'Lab 302'
});
}
obState.opts.refresh?.();
bonusBadge.hidden = false;
} else if (idx === 1) {
const inp = globalThis.document?.querySelector?.('.quickcap input');
if (inp) {
inp.value = zh ? '物理 练习卷3 明天 40分钟 !! #考试' : 'Phy Worksheet 3 tmw 40m !! #exam';
inp.dispatchEvent(new Event('input', { bubbles: true }));
inp.focus();
} else {
obState.opts.navigate?.('tasks');
}
bonusBadge.hidden = false;
} else if (idx === 2) {
startFocusTask({
id: 'quest-demo',
kind: 'free',
title: zh ? '热身专注 25m' : 'Starter Focus Sprint',
estMinutes: 25,
withBreath: false
});
bonusBadge.hidden = false;
}
}
function renderOnboardingCard() {
const zh = isZh();
const steps = getSteps(zh);
const idx = Math.max(0, Math.min(steps.length - 1, obState.step));
const cur = steps[idx];
const isLast = idx === steps.length - 1;
if (!obState.cardEl) {
obState.cardEl = el('div', {
className: 'card onboarding-card',
'data-testid': 'onboarding-guide',
role: 'region',
'aria-label': obTxt('ob_guide_label')
});
globalThis.document?.body?.appendChild?.(obState.cardEl);
}
clear(obState.cardEl);
const store = getStore();
let bonusClaimed = Boolean(store?.settings?.()?.valleyLushTrees);
const bonusBadge = el('button', {
type: 'button',
className: bonusClaimed ? 'btn btn--xs btn--soft' : 'btn btn--xs btn--primary',
'data-testid': 'onboarding-claim-bonus',
disabled: bonusClaimed,
text: bonusClaimed ? obTxt('ob_bonus_claimed') : obTxt('ob_claim_bonus'),
onClick: () => {
if (bonusClaimed) return;
bonusClaimed = true;
playSuccessChime();
bonusBadge.disabled = true;
bonusBadge.className = 'btn btn--xs btn--soft';
bonusBadge.textContent = obTxt('ob_bonus_claimed');
globalThis.__notifyStudyValley?.('milestone');
obState.opts.refresh?.();
}
});
bonusBadge.hidden = !bonusClaimed;
const actionBtn = cur.actionLabel
? el('button', {
type: 'button',
className: 'btn btn--xs btn--soft',
'data-testid': 'onboarding-action',
onClick: () => runStepAction(idx, bonusBadge)
}, createPixelIcon(cur.icon, 10), el('span', { text: cur.actionLabel }))
: null;
const primaryBtn = isLast
? el('button', {
type: 'button',
className: 'btn btn--sm btn--primary',
'data-testid': 'onboarding-finish',
onClick: () => {
markOnboarded();
playFanfare();
clearSpotlight();
if (obState.cardEl) { obState.cardEl.remove(); obState.cardEl = null; }
obState.active = false;
openFinaleCelebration(() => obState.opts.refresh?.());
}
}, createPixelIcon('preserve', 10), el('span', { text: obTxt('ob_finish') }))
: el('button', {
type: 'button',
className: 'btn btn--sm btn--primary',
'data-testid': 'onboarding-next',
onClick: () => {
obState.step = Math.min(steps.length - 1, obState.step + 1);
const nxt = steps[obState.step];
obState.opts.navigate?.(nxt.view);
renderOnboardingCard();
}
}, el('span', { text: obTxt('ob_next') }));
obState.cardEl.appendChild(el('div', 'onboarding-card__head',
el('div', 'row', createPixelIcon('quest', 10), el('strong', { text: cur.title })),
el('span', { className: 'chip mono', text: `${idx + 1} / ${steps.length}` })
));
obState.cardEl.appendChild(el('p', { className: 'onboarding-card__body', text: cur.body }));
if (actionBtn) {
obState.cardEl.appendChild(el('div', 'row row--wrap', actionBtn, bonusBadge));
}
obState.cardEl.appendChild(el('div', 'onboarding-card__foot',
el('button', {
type: 'button',
className: 'btn btn--xs btn--ghost',
'data-testid': 'onboarding-skip',
onClick: () => {
markOnboarded();
destroyOnboarding();
}
}, el('span', { text: obTxt('ob_skip') })),
el('div', 'row',
idx > 0 ? el('button', {
type: 'button',
className: 'btn btn--xs',
onClick: () => {
obState.step = Math.max(0, obState.step - 1);
obState.opts.navigate?.(steps[obState.step].view);
renderOnboardingCard();
}
}, el('span', { text: obTxt('ob_back') })) : null,
primaryBtn
)
));
setTimeout(() => applySpotlight(cur.spotlight), 20);
}
function startOnboarding(opts = {}) {
obState.opts = opts;
const startQuest = () => {
obState.active = true;
obState.step = 0;
opts.navigate?.('timetable');
renderOnboardingCard();
};
const launchIdentityOrQuest = () => {
if (!opts.skipIdentity && (!hasIdentityCompleted() || opts.force)) {
openIdentityGateway({
onDone: () => {
opts.refresh?.();
startQuest();
},
onSkip: () => {
opts.refresh?.();
startQuest();
}
});
return;
}
startQuest();
};
if (!opts.skipLang) {
openLanguageGateway({
onSelected: () => {
opts.refresh?.();
launchIdentityOrQuest();
},
onSkip: () => {
markOnboarded();
destroyOnboarding();
}
});
return;
}
launchIdentityOrQuest();
}
function maybeLaunchOnboarding(opts = {}) {
if (!shouldAutoLaunchOnboarding(opts.store)) return false;
startOnboarding(opts);
return true;
}
Object.defineProperty(__exp, "shouldAutoLaunchOnboarding", { enumerable: true, get: () => shouldAutoLaunchOnboarding });
Object.defineProperty(__exp, "getOnboardingState", { enumerable: true, get: () => getOnboardingState });
Object.defineProperty(__exp, "destroyOnboarding", { enumerable: true, get: () => destroyOnboarding });
Object.defineProperty(__exp, "openFinaleCelebration", { enumerable: true, get: () => openFinaleCelebration });
Object.defineProperty(__exp, "startOnboarding", { enumerable: true, get: () => startOnboarding });
Object.defineProperty(__exp, "maybeLaunchOnboarding", { enumerable: true, get: () => maybeLaunchOnboarding });
});
__def("ui/privacy-charter.js", function(__req, __exp) {
const { el } = __req("ui/dom.js");
const { isZh } = __req("core/i18n.js");
const { getStore, getSync } = __req("core/env.js");
function clauseRow(label, text) {
return el('p', { style: { margin: '4px 0' } },
el('strong', { text: `${label} ` }),
el('span', { text })
);
}
function sectionBlock(heading, clauses) {
return el('div', { className: 'stack', style: { gap: '4px' } },
el('div', null, el('strong', { text: heading })),
...clauses.map(([label, text]) => clauseRow(label, text))
);
}
function renderPrivacyCard() {
const zh = isZh();
const syncSt = getSync()?.state?.() || {};
const paired = Boolean(syncSt.code);
const e2ee = Boolean(getSync()?.isE2ee?.() || syncSt.e2ee);
const count = Number(getStore()?.countRecords?.() || 0);
const statusText = zh
? (!paired ? '离线 · 仅保存在本设备' : e2ee ? '同步已开启 · 零知识端到端加密 (E2EE)' : '同步已开启 · 旧版未加密房间')
: (!paired ? 'Offline / On-Device Only' : e2ee ? 'Sync Active · Zero-Knowledge E2EE' : 'Sync Active · Legacy Unencrypted Room');
const countText = zh ? `本设备共 ${count} 条记录` : `${count} records on this device`;
const sec3bZh = e2ee
? '在 20 位零知识 E2EE 房间中，记录标题、正文、分类名称与记录 ID 均会在离开本设备前使用 AES-256-GCM 与 HMAC 盲化加密，主密钥与完整配对密钥永不发送给服务器；只有托管主机仍可观察到连接 IP、同步时间戳与密文大小。'
: '你当前连接的是旧版 12 位配对码房间（服务端记录未加密）；任何持有该房间码的人都可读取和修改房间内容。可在上方点击「升级为零知识 E2EE」开启本机端到端加密。';
const sec3bEn = e2ee
? 'In 20-char Zero-Knowledge E2EE rooms, record contents, titles, collection types, and IDs are AES-256-GCM encrypted and HMAC-blinded on-device before leaving your computer using keys never sent to the server. Network metadata (IP address, request timestamps, and ciphertext sizes) remains observable by the relay host.'
: 'You are paired to a legacy 12-char room whose server records are unencrypted; anyone with that code can read or modify the room. Click Upgrade to Zero-Knowledge E2EE above to encrypt all records on-device.';
const sections = zh
? [
[
'第一条 · 数据的保存位置',
[
['(a) 仅保存在本设备：', '你输入的全部内容——任务、作业、成绩、课程表、笔记、随手悬浮记、闹钟、使用时间记录、本地崩溃诊断记录与你的称呼——均仅保存在当前设备。'],
['(b) 防中断备份副本：', '应用会在同一台设备上自动保留几份恢复副本，防止保存过程被意外中断时丢失记录。'],
['(c) 无账号与无追踪：', '本应用不设注册登录，不含统计分析、广告或任何后台使用情况上报。']
]
],
[
'第二条 · 内置功能如何处理你的输入',
[
['(a) 快速输入栏与自动归类：', '识别日期、时间、预计耗时并整理智能标签均通过随应用打包的文件在本设备完成。你输入的文字不会发送到外部。'],
['(b) 课表图片与 PDF 导入：', '识别课表图片和 PDF 文件全部在本设备运行。你的文件不会被上传。'],
['(c) 字体、图标与声音：', '全部界面图形、字体及提示音效均随应用内置打包，不从外部网站加载。']
]
],
[
'第三条 · 唯一例外：你主动开启的同步功能',
[
['(a) 默认关闭：', '除非你在上方「同步与备份」中主动生成或输入配对码，否则没有任何数据会离开这台设备。'],
['(b) 开启后的透明说明：', sec3bZh],
['(c) 停止与清除：', '你可随时点击上方「断开配对」停止向外发送更新。点击「重置本地数据」仅清除当前设备记录，不会删除已配对的其他设备或同步房间里的已有副本。']
]
],
[
'第四条 · 如何亲自验证',
[
['(1) 断开网络测试：', '关闭 Wi-Fi 或打开飞行模式。照常添加任务、使用快速输入栏、写笔记、导入 PDF 或文本课表并重新打开应用。所有功能仍会正常运行且数据完好保留。'],
['(2) 查看实时网络请求：', '右键点击页面 ->「检查」->「Network（网络）」标签页。在未配对同步时输入任务与笔记，观察请求列表：不会有任何包含你文字内容的对外请求发出。'],
['(3) 导出并检查个人文件：', '点击上方「同步与备份」中的「导出 JSON」，即可下载并直接查看当前保存在本设备上的每一条明文记录。']
]
]
]
: [
[
'SECTION 1. WHERE YOUR DATA IS STORED',
[
['(a) On This Device Only:', 'Everything typed or recorded—tasks, homework, grades, class schedule, notes, instant notes, alarms, usage times, diagnostic crash logs, and display name—is saved only on this device.'],
['(b) Crash Safety Copies:', 'The app keeps automatic backup copies on this same device to recover your records if a save is interrupted.'],
['(c) No Accounts or Tracking:', 'No sign-up, no analytics, no ads, and no background usage reports exist in this app.']
]
],
[
'SECTION 2. HOW BUILT-IN FEATURES PROCESS YOUR INPUT',
[
['(a) Quick Bar & Sorting:', 'Reading dates, times, durations, and sorting tags happens completely inside this device using files packed into the app. Nothing typed is sent out.'],
['(b) Schedule Photo & PDF Import:', 'Reading schedule photos and PDFs happens on this device. Your files are never uploaded.'],
['(c) Fonts, Icons & Audio:', 'All visuals, fonts, and sounds are stored inside the app rather than loaded from outside websites.']
]
],
[
'SECTION 3. THE ONLY EXCEPTION — OPTIONAL SYNC',
[
['(a) Off by Default:', 'Zero data leaves this device unless you explicitly create or enter a Pairing Code in Sync & Backup above.'],
['(b) Plain Disclosure When Enabled:', sec3bEn],
['(c) Stopping & Deleting:', 'Click Disconnect above at any time to stop sending updates. Using Reset local data clears this device only; it does not wipe copies already on other paired devices or the sync room.']
]
],
[
'SECTION 4. HOW TO VERIFY THIS YOURSELF',
[
['(1) Turn Off Your Internet:', 'Switch off Wi-Fi or turn on Airplane Mode. Add tasks, type in the quick bar, write notes, import a PDF or text schedule file, and reopen the app. Everything will still work and stay saved.'],
['(2) Watch Live Network Activity:', 'Right-click this page -> Inspect -> Network tab. While Sync is disconnected, type tasks and notes and watch the list: zero outgoing messages will be sent with your text.'],
['(3) Inspect Your Own File:', 'Click Export JSON in Sync & Backup above to download a plain readable file of every record currently stored on this device.']
]
]
];
const subtitle = zh
? '关于 Vanir 如何处理你所输入的每一个字的实情说明。'
: 'Factual statement of how Vanir handles every word entered.';
return el('div', { className: 'card', 'data-testid': 'settings-privacy-card' },
el('div', 'card__head',
el('div', 'card__title', el('span', { text: zh ? '数据与隐私法案' : 'Data & Privacy Act' })),
el('span', { className: `chip${paired ? ' is-active' : ''}`, 'data-testid': 'privacy-live-badge', text: statusText })
),
el('div', {
className: 'card__body stack',
style: {
fontFamily: 'var(--font-note)',
lineHeight: '1.6',
fontSize: '13.5px',
WebkitFontSmoothing: 'antialiased'
}
},
el('div', { className: 'row row--between row--wrap', 'data-testid': 'privacy-live-status' },
el('span', { className: 'cmdk__meta', text: subtitle }),
el('span', { className: 'chip mono', text: `${zh ? '当前状态' : 'Current Mode'}: ${statusText} · ${countText}` })
),
...sections.map(([heading, clauses]) => sectionBlock(heading, clauses))
)
);
}
Object.defineProperty(__exp, "renderPrivacyCard", { enumerable: true, get: () => renderPrivacyCard });
});
__def("ui/alarm-ui.js", function(__req, __exp) {
const { clear, el } = __req("ui/dom.js");
const { createPixelIcon } = __req("ui/pixel-icons.js");
const { openDialog } = __req("ui/dialog.js");
const { showToast } = __req("ui/toast.js");
const { isZh, t } = __req("core/i18n.js");
const { st } = __req("features/study/study-i18n.js");
const { getStore } = __req("core/env.js");
const { getChunk } = __req("core/chunks.js");
const { initAudioUnlock, playAlarmChime } = __req("core/audio.js");
const { completeAlarmTask, deleteCustomAlarm, dismissAlarm, formatDayKeyLocal, getAlarmPrefs, getAllArmedAlarms, getNextUpcomingAlarm, ignoreAlarm, pushNotification, saveCustomAlarm, setAlarmPrefs, snoozeAlarm, toggleCustomAlarm, toggleSyncedAlarmMute } = __req("core/alarms.js");
let chimeTimer = 0;
let chimeStopAt = 0;
let ringTimer = 0;
let activeRingOverlay = null;
function startPixelChime() {
stopPixelChime();
const prefs = getAlarmPrefs();
if (!prefs.sound) return false;
playAlarmChime();
chimeStopAt = Date.now() + 60000;
chimeTimer = setInterval(() => {
if (Date.now() >= chimeStopAt) {
stopPixelChime();
return;
}
playAlarmChime();
}, 2200);
return true;
}
function stopPixelChime() {
if (chimeTimer) {
clearInterval(chimeTimer);
chimeTimer = 0;
}
}
function sendOsNotification(alarm, onFocusClick) {
try {
const N = globalThis.Notification;
if (typeof N !== 'function' || N.permission !== 'granted') return false;
const n = new N(alarm.shortTitle || alarm.title || 'Landscape Alarm', {
body: alarm.title || alarm.meta || '',
tag: alarm.occurrenceKey || alarm.id || 'sp-alarm',
requireInteraction: true,
icon: 'icons/icon-192.png'
});
n.onclick = () => {
try { globalThis.focus?.(); } catch (_) {}
try { onFocusClick?.(); } catch (_) {}
try { n.close?.(); } catch (_) {}
};
return true;
} catch (_) {
return false;
}
}
function maybeRequestNotifications() {
try {
const N = globalThis.Notification;
if (typeof N === 'function' && N.permission === 'default' && typeof N.requestPermission === 'function') {
return N.requestPermission().catch(() => 'default');
}
} catch (_) {}
return Promise.resolve('unsupported');
}
function formatCountdownBadge(alarm, now = new Date()) {
if (!alarm) return '';
const mins = Math.max(0, Math.round(((alarm.triggerAt || 0) - now.getTime()) / 60000));
if (alarm.dayKey && alarm.dayKey !== formatDayKeyLocal(now)) return isZh() ? '明日' : 'Tmrw';
if (mins <= 1) return isZh() ? '即将' : 'Now';
if (mins < 60) return `${mins}m`;
const h = Math.floor(mins / 60);
const m = mins % 60;
return m ? `${h}h${m}m` : `${h}h`;
}
function renderPixelSwitch(checked, label, onToggle) {
const sw = el('button', {
type: 'button',
role: 'switch',
'aria-checked': String(Boolean(checked)),
'aria-label': label,
className: `px-switch${checked ? ' is-on' : ''}`,
onClick: (e) => {
e.stopPropagation();
onToggle(!checked);
}
}, el('span', 'px-switch__knob'));
return sw;
}
function closeRingingAlarm() {
stopPixelChime();
if (ringTimer) {
clearInterval(ringTimer);
ringTimer = 0;
}
if (activeRingOverlay) {
activeRingOverlay.remove?.();
activeRingOverlay = null;
}
}
function showRingingAlarm(alarm, options = {}) {
const doc = globalThis.document;
if (!alarm || !doc?.body) return null;
closeRingingAlarm();
try { globalThis.focus?.(); } catch (_) {}
startPixelChime();
if (!options.staticPreview) {
pushNotification(alarm);
getChunk('core')?.updateNotifBadge?.();
}
if (!options.skipOsNotify) {
sendOsNotification(alarm);
}
const isOverdue = alarm.category === 'overdue';
let ringFlip = false;
const bellWrap = el('div', { className: 'alarm-ring__bell' }, createPixelIcon(isOverdue ? 'notifBell' : 'alarmRing', 48));
const snoozeBtn = el('button', {
type: 'button',
className: isOverdue ? 'btn btn--ghost' : 'btn btn--primary',
'data-testid': 'alarm-snooze-btn',
text: st('alarm_snooze'),
onClick: () => {
snoozeAlarm(alarm, 5);
closeRingingAlarm();
updateAlarmBadge();
showToast(`${st('alarm_snooze')} (${alarm.time})`, 'ok');
}
});
const ignoreBtn = isOverdue
? el('button', {
type: 'button',
className: 'btn btn--soft',
'data-testid': 'alarm-ignore-btn',
text: isZh() ? '忽略' : 'Ignore',
onClick: () => {
ignoreAlarm(alarm);
closeRingingAlarm();
updateAlarmBadge();
getChunk('core')?.updateAlarmBadge?.();
showToast(isZh() ? '已忽略此提醒' : 'Reminder ignored', 'ok');
}
})
: null;
const stopBtn = !isOverdue
? el('button', {
type: 'button',
className: 'btn btn--soft',
'data-testid': 'alarm-stop-btn',
text: st('alarm_stop'),
onClick: () => {
dismissAlarm(alarm.occurrenceKey);
closeRingingAlarm();
updateAlarmBadge();
}
})
: null;
const handInBtn = alarm.taskRef
? el('button', {
type: 'button',
className: 'btn btn--primary',
'data-testid': 'alarm-handin-btn',
text: isOverdue ? (isZh() ? '标为已完成' : 'Mark as Done') : st('alarm_hand_in_done'),
onClick: () => {
completeAlarmTask(alarm);
closeRingingAlarm();
updateAlarmBadge();
getChunk('core')?.updateAlarmBadge?.();
getChunk('core')?.refresh?.();
showToast(t('toast_saved'), 'ok');
}
})
: null;
const overlay = el('div', {
className: 'alarm-ring-overlay',
role: 'alertdialog',
'aria-modal': 'true',
'data-testid': 'alarm-ring-popup'
},
el('div', 'card card--pad alarm-ring-card',
bellWrap,
el('div', { className: 'alarm-ring__time mono', text: isOverdue ? (alarm.badgeText || 'OVERDUE') : (alarm.time || '--:--') }),
el('div', { className: 'alarm-ring__title', text: alarm.shortTitle || alarm.title || t('alarm_title') }),
el('div', { className: 'alarm-ring__meta', text: isOverdue ? `${alarm.meta || ''} · ${isZh() ? '超过 2 天自动停止' : 'Gives up after 2 days'}` : (alarm.title || alarm.meta || '') }),
el('div', 'row row--center row--wrap', handInBtn, ignoreBtn, snoozeBtn, stopBtn)
));
doc.body.appendChild(overlay);
activeRingOverlay = overlay;
if (typeof globalThis.setInterval === 'function' && !options.staticPreview) {
ringTimer = setInterval(() => {
if (!overlay.isConnected) {
closeRingingAlarm();
return;
}
ringFlip = !ringFlip;
clear(bellWrap);
bellWrap.appendChild(createPixelIcon(ringFlip ? 'alarmRing' : 'alarm', 48));
}, 160);
}
return overlay;
}
function openAlarmEditor(existing, onDone) {
const store = getStore();
const subjects = store?.activeSubjects?.() || [];
const dayNames = isZh()
? ['一', '二', '三', '四', '五', '六', '日']
: ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const timeInp = el('input', {
type: 'time',
className: 'input',
value: existing?.time || '07:30'
});
const labelInp = el('input', {
type: 'text',
className: 'input',
value: existing?.label || '',
placeholder: st('alarm_label_ph')
});
let selectedDays = new Set(Array.isArray(existing?.days) ? existing.days : [0, 1, 2, 3, 4]);
const dayBtns = dayNames.map((nm, idx) => {
const b = el('button', {
type: 'button',
className: `chip${selectedDays.has(idx) ? ' is-active' : ''}`,
text: nm,
onClick: () => {
if (selectedDays.has(idx)) selectedDays.delete(idx);
else selectedDays.add(idx);
b.classList.toggle('is-active', selectedDays.has(idx));
}
});
return b;
});
const subjSel = el('select', 'select',
el('option', { value: '', text: st('alarm_none_link') }),
...subjects.map((s) => el('option', { value: s.id, text: store.subjectName(s.id) }))
);
subjSel.value = existing?.subjectId || '';
const actions = [];
if (existing?.id) {
actions.push({
label: st('alarm_delete'),
kind: 'danger',
apart: true,
onClick: () => {
deleteCustomAlarm(existing.id);
updateAlarmBadge();
onDone?.();
}
});
}
actions.push({ label: t('cancel') });
actions.push({
label: st('alarm_save'),
kind: 'primary',
submit: true,
onClick: () => {
if (!timeInp.value) return false;
maybeRequestNotifications();
saveCustomAlarm({
id: existing?.id,
time: timeInp.value,
label: labelInp.value.trim() || t('alarm_title'),
days: Array.from(selectedDays).sort(),
subjectId: subjSel.value || '',
enabled: true
});
updateAlarmBadge();
showToast(t('toast_saved'), 'ok');
onDone?.();
return true;
}
});
openDialog({
title: existing ? t('edit') : st('alarm_add'),
size: 'sm',
body: el('div', 'formgrid',
el('label', 'field', el('span', { className: 'field__label', text: t('alarm_time_label') }), timeInp),
el('label', 'field', el('span', { className: 'field__label', text: st('alarm_link_label') }), subjSel),
el('label', 'field field--wide', el('span', { className: 'field__label', text: t('title_label') }), labelInp),
el('div', 'field field--wide',
el('span', { className: 'field__label', text: st('alarm_days_label') }),
el('div', 'chips', ...dayBtns)
)
),
actions
});
}
function openAlarmPanel() {
initAudioUnlock();
const body = el('div', { className: 'stack', 'data-testid': 'alarm-panel' });
const renderPanel = () => {
clear(body);
const prefs = getAlarmPrefs();
const now = new Date();
const { synced, custom } = getAllArmedAlarms(now);
const notifPerm = typeof globalThis.Notification === 'function' ? globalThis.Notification.permission : 'unsupported';
const addBtn = el('button', {
type: 'button',
className: 'btn btn--xs btn--primary',
'data-testid': 'alarm-add-btn',
text: st('alarm_add'),
onClick: () => openAlarmEditor(null, renderPanel)
});
const testBtn = el('button', {
type: 'button',
className: 'btn btn--xs btn--soft',
'data-testid': 'alarm-test-btn',
text: st('alarm_test'),
onClick: () => {
maybeRequestNotifications();
const sample = synced.find((x) => x.enabled) || {
id: 'preview',
time: `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`,
shortTitle: isZh() ? '学习闹钟预览' : 'Study Bell Preview',
title: isZh()
? `课前 ${prefs.hwLeadMins}m 自动提醒作业上交与测验`
: `Auto-synced ${prefs.hwLeadMins}m before class · ICTA & Hand-Ins ready`,
occurrenceKey: `preview@${Date.now()}`
};
showRingingAlarm(sample, { skipOsNotify: notifPerm !== 'granted' });
}
});
const notifBtn = notifPerm === 'default'
? el('button', {
type: 'button',
className: 'chip',
text: st('alarm_notif_enable'),
onClick: () => maybeRequestNotifications().then(() => renderPanel())
})
: (notifPerm === 'granted' ? el('span', { className: 'chip is-active', text: st('alarm_notif_on') }) : null);
body.appendChild(el('div', 'row row--between row--wrap',
el('div', { className: 'cmdk__meta', text: `${st('alarm_lead_label')}: ${prefs.hwLeadMins}m · ${st('alarm_icta_eve_label')}: ${prefs.ictaEveTime}` }),
el('div', 'row', notifBtn, testBtn, addBtn)
));
body.appendChild(el('div', { className: 'field__label', text: `${st('alarm_synced_head')} (${synced.length})` }));
if (!synced.length) {
body.appendChild(el('div', { className: 'card card--pad cmdk__meta', text: st('alarm_empty') }));
} else {
const list = el('div', 'alarm-list');
for (const a of synced) {
const badge = formatCountdownBadge(a, now);
list.appendChild(el('div', {
className: `alarm-row${a.enabled ? '' : ' is-off'}`,
'data-testid': 'alarm-synced-row'
},
el('div', 'alarm-row__timewrap',
el('strong', { className: 'alarm-row__time mono', text: a.time }),
el('span', { className: 'alarm-row__badge', text: badge || a.badgeText })
),
el('div', 'alarm-row__copy',
el('div', { className: 'alarm-row__title', text: a.shortTitle || a.title }),
el('div', { className: 'cmdk__meta', text: a.meta || a.title })
),
renderPixelSwitch(a.enabled, a.shortTitle || a.title, (nextOn) => {
toggleSyncedAlarmMute(a.muteKey, !nextOn);
updateAlarmBadge();
renderPanel();
})));
}
body.appendChild(list);
}
body.appendChild(el('div', { className: 'field__label', text: `${st('alarm_custom_head')} (${custom.length})` }));
if (!custom.length) {
body.appendChild(el('div', { className: 'cmdk__meta', text: st('alarm_custom_empty') }));
} else {
const cList = el('div', 'alarm-list');
for (const ca of custom) {
const repLabel = ca.days.length === 7 ? st('alarm_repeat_daily')
: (ca.days.length === 5 && !ca.days.includes(5) && !ca.days.includes(6)) ? st('alarm_repeat_weekdays')
: ca.days.length === 0 ? st('alarm_repeat_once')
: ca.meta;
const row = el('div', {
className: `alarm-row${ca.enabled ? '' : ' is-off'}`,
'data-testid': 'alarm-custom-row',
onClick: () => openAlarmEditor(ca, renderPanel)
},
el('div', 'alarm-row__timewrap',
el('strong', { className: 'alarm-row__time mono', text: ca.time }),
el('span', { className: 'alarm-row__badge', text: repLabel })
),
el('div', 'alarm-row__copy',
el('div', { className: 'alarm-row__title', text: ca.label })
),
renderPixelSwitch(ca.enabled, ca.label, (nextOn) => {
toggleCustomAlarm(ca.id, nextOn);
updateAlarmBadge();
renderPanel();
}));
cList.appendChild(row);
}
body.appendChild(cList);
}
const leadChips = [10, 15, 20, 30].map((m) => el('button', {
type: 'button',
className: `chip${prefs.hwLeadMins === m ? ' is-active' : ''}`,
text: `${m}m`,
onClick: () => {
setAlarmPrefs({ hwLeadMins: m });
updateAlarmBadge();
renderPanel();
}
}));
const eveInp = el('input', {
type: 'time',
className: 'input alarm-eve-inp',
value: prefs.ictaEveTime,
'aria-label': st('alarm_icta_eve_label'),
onChange: () => {
if (eveInp.value) {
setAlarmPrefs({ ictaEveTime: eveInp.value });
updateAlarmBadge();
renderPanel();
}
}
});
const sndBtn = el('button', {
type: 'button',
className: `chip${prefs.sound ? ' is-active' : ''}`,
text: `${st('alarm_sound')}: ${prefs.sound ? 'ON' : 'OFF'}`,
onClick: () => {
const nextSound = !prefs.sound;
setAlarmPrefs({ sound: nextSound });
if (nextSound) playAlarmChime();
renderPanel();
}
});
body.appendChild(el('div', 'card card--pad row row--between row--wrap',
el('div', 'row row--wrap', el('span', { className: 'field__label', text: st('alarm_lead_label') }), ...leadChips),
el('div', 'row row--wrap', el('span', { className: 'field__label', text: st('alarm_icta_eve_label') }), eveInp, sndBtn)
));
};
renderPanel();
openDialog({
title: t('alarm_title'),
size: 'md',
body,
actions: [{ label: t('close'), kind: 'primary', submit: true }]
});
}
function updateAlarmBadge() {
getChunk('core')?.updateNotifBadge?.();
const btn = globalThis.document?.getElementById('alarm-btn');
if (!btn) return;
const badge = btn.querySelector('[data-testid="alarm-badge"]');
const next = getNextUpcomingAlarm(new Date());
if (!badge) return;
if (!next) {
badge.hidden = true;
badge.textContent = '';
btn.classList.remove('is-alarm-hot');
btn.setAttribute('data-tip', t('alarm_title'));
return;
}
const showQuick = next.minsUntil <= 90 || next.category === 'icta_eve' || next.category === 'icta_day';
badge.hidden = !showQuick;
badge.textContent = showQuick ? formatCountdownBadge(next) : '';
btn.classList.toggle('is-alarm-hot', next.minsUntil <= 30);
btn.setAttribute('data-tip', `${next.time} · ${next.shortTitle || next.title}`);
}
Object.defineProperty(__exp, "startPixelChime", { enumerable: true, get: () => startPixelChime });
Object.defineProperty(__exp, "stopPixelChime", { enumerable: true, get: () => stopPixelChime });
Object.defineProperty(__exp, "closeRingingAlarm", { enumerable: true, get: () => closeRingingAlarm });
Object.defineProperty(__exp, "showRingingAlarm", { enumerable: true, get: () => showRingingAlarm });
Object.defineProperty(__exp, "openAlarmPanel", { enumerable: true, get: () => openAlarmPanel });
Object.defineProperty(__exp, "updateAlarmBadge", { enumerable: true, get: () => updateAlarmBadge });
});
__def("ui/notification-center.js", function(__req, __exp) {
const { clear, el } = __req("ui/dom.js");
const { createPixelIcon } = __req("ui/pixel-icons.js");
const { showToast } = __req("ui/toast.js");
const { isZh, t } = __req("core/i18n.js");
const { st } = __req("features/study/study-i18n.js");
const { getChunk } = __req("core/chunks.js");
const { clearAllNotifications, completeNotificationTask, dismissNotification, getNotifications, ignoreAlarm, snoozeAlarm, syncOverdueNotifications } = __req("core/alarms.js");
const { openAlarmPanel } = __req("ui/alarm-ui.js");
let panelEl = null;
let outsideCleanup = null;
let filterKind = 'all';
const expandedIds = new Set();
function refreshAllBadges() {
getChunk('core')?.updateAlarmBadge?.();
getChunk('core')?.updateNotifBadge?.();
}
function isNotificationCenterOpen() {
return Boolean(panelEl?.isConnected);
}
function closeNotificationCenter() {
if (typeof outsideCleanup === 'function') {
outsideCleanup();
outsideCleanup = null;
}
if (panelEl) {
panelEl.remove?.();
panelEl = null;
}
}
function openNotificationCenter(navigate, opts = {}) {
const doc = globalThis.document;
if (!doc?.body) return null;
closeNotificationCenter();
const refNow = opts.now instanceof Date ? opts.now : new Date();
syncOverdueNotifications(refNow);
const panel = el('div', {
className: 'card card--pad stack notif-pop',
'data-testid': 'notif-center-panel',
role: 'dialog',
'aria-label': isZh() ? '通知中心' : 'Notification Center'
});
const draw = () => {
clear(panel);
const zh = isZh();
const all = getNotifications({ now: refNow });
const items = filterKind === 'overdue'
? all.filter((n) => n.category === 'overdue')
: (filterKind === 'alarms' ? all.filter((n) => n.category !== 'overdue') : all);
panel.appendChild(el('div', 'row row--between',
el('div', 'row',
createPixelIcon('notifBell', 12),
el('strong', { text: zh ? '通知中心' : 'Notifications' }),
el('span', { className: 'chip mono', text: String(all.length) })
),
el('div', 'row',
all.length ? el('button', {
type: 'button',
className: 'btn btn--xs btn--danger',
'data-testid': 'notif-clear-all',
text: zh ? '全部清除' : 'Clear All',
onClick: () => {
const res = clearAllNotifications();
refreshAllBadges();
draw();
if (res.count > 0) {
showToast(zh ? `已清除 ${res.count} 条通知` : `Cleared ${res.count} notifications`, 'ok', {
label: t('undo'),
onClick: () => { res.undo(); refreshAllBadges(); if (isNotificationCenterOpen()) draw(); }
});
}
}
}) : null,
el('button', {
type: 'button',
className: 'btn btn--xs btn--ghost',
text: zh ? '闹钟' : 'Alarms',
onClick: () => { closeNotificationCenter(); openAlarmPanel(); }
}),
el('button', {
type: 'button',
className: 'btn btn--xs btn--ghost',
'aria-label': t('close'),
text: '×',
onClick: closeNotificationCenter
})
)
));
if (all.length > 0) {
panel.appendChild(el('div', 'row row--wrap',
...[['all', zh ? '全部' : 'All'], ['overdue', zh ? '逾期提醒' : 'Overdue'], ['alarms', zh ? '响铃' : 'Alarms']].map(([k, lbl]) => el('button', {
type: 'button',
className: `chip${filterKind === k ? ' is-active' : ''}`,
text: lbl,
onClick: () => { filterKind = k; draw(); }
}))
));
}
if (!items.length) {
panel.appendChild(el('p', {
className: 'cmdk__meta',
text: zh ? '暂无通知 —— 一切已清净。' : 'No active notifications.'
}));
return;
}
for (const n of items) {
const openDet = expandedIds.has(n.id);
const isOverdue = n.category === 'overdue';
const detailBox = el('div', {
className: 'card card--quiet card--pad stack',
'data-testid': 'notif-detail-panel',
hidden: !openDet
},
el('span', { className: 'cmdk__meta', text: n.fullTitle || n.meta || n.title }),
n.subjectName ? el('span', { className: 'cmdk__meta', text: `${zh ? '科目：' : 'Subject: '}${n.subjectName}` }) : null,
n.dueDate ? el('span', { className: 'cmdk__meta mono', text: `${zh ? '原定截止：' : 'Due: '}${n.dueDate}${n.daysOverdue ? ` · ${n.daysOverdue}d` : ''}` }) : null,
n.estMinutes ? el('span', { className: 'cmdk__meta mono', text: `${zh ? '预计耗时：' : 'Est: '}${n.estMinutes}m` }) : null,
n.notes ? el('span', { className: 'cmdk__meta', text: n.notes }) : null,
isOverdue ? el('span', { className: 'cmdk__meta', text: zh ? '超过 2 天后将自动停止提醒。' : 'Stops automatically after 2 days.' }) : null,
el('div', 'row',
el('button', {
type: 'button',
className: 'btn btn--xs btn--soft',
text: zh ? '前去查看 →' : 'Open View →',
onClick: () => {
closeNotificationCenter();
navigate?.(n.taskKey ? 'tasks' : 'today');
}
})
));
panel.appendChild(el('div', {
className: 'card card--quiet card--pad stack notif-item',
'data-testid': 'notif-item',
'data-kind': n.category
},
el('div', 'row row--between',
el('div', 'row',
el('span', { className: 'chip mono', text: n.badgeText || (isOverdue ? 'OVERDUE' : 'BELL') }),
n.time ? el('span', { className: 'cmdk__meta mono', text: n.time }) : null
),
el('button', {
type: 'button',
className: 'btn btn--xs btn--ghost',
'data-testid': 'notif-dismiss-btn',
'aria-label': zh ? '忽略此条通知' : 'Dismiss notification',
text: '×',
onClick: (e) => {
e.stopPropagation();
dismissNotification(n.id);
refreshAllBadges();
draw();
}
})
),
el('button', {
type: 'button',
className: 'row row--between',
style: { width: '100%', textAlign: 'left', background: 'transparent', border: 0, padding: 0, cursor: 'pointer', color: 'inherit' },
'data-testid': 'notif-expand-btn',
onClick: () => {
if (expandedIds.has(n.id)) expandedIds.delete(n.id);
else expandedIds.add(n.id);
draw();
}
},
el('div', { className: 'stack', style: { gap: '2px', minWidth: 0, flex: '1' } },
el('strong', { text: n.title }),
n.meta ? el('span', { className: 'cmdk__meta', text: n.meta }) : null
),
el('span', { className: 'cmdk__meta mono', text: openDet ? '▲' : '▼' })),
detailBox,
el('div', 'row row--wrap',
n.taskKey ? el('button', {
type: 'button',
className: 'btn btn--xs btn--primary',
'data-testid': 'notif-done-btn',
text: zh ? '标为已完成' : 'Mark as Done',
onClick: () => {
completeNotificationTask(n);
refreshAllBadges();
getChunk('core')?.refresh?.();
draw();
showToast(t('toast_saved'), 'ok');
}
}) : null,
isOverdue ? el('button', {
type: 'button',
className: 'btn btn--xs btn--ghost',
'data-testid': 'notif-ignore-btn',
text: zh ? '忽略' : 'Ignore',
onClick: () => {
ignoreAlarm(n);
refreshAllBadges();
draw();
showToast(zh ? '已忽略此提醒' : 'Reminder ignored', 'ok');
}
}) : null,
!n.taskKey ? el('button', {
type: 'button',
className: 'btn btn--xs btn--soft',
'data-testid': 'notif-snooze-btn',
text: st('alarm_snooze'),
onClick: () => {
snoozeAlarm({ id: n.id, label: n.title, time: n.time, occurrenceKey: n.occurrenceKey }, 5);
dismissNotification(n.id);
refreshAllBadges();
draw();
}
}) : null
)));
}
};
draw();
doc.body.appendChild(panel);
panelEl = panel;
const onDown = (e) => {
const tNode = e.target;
if (!panel.contains(tNode) && !tNode?.closest?.('#notif-btn')) closeNotificationCenter();
};
const onKey = (e) => { if (e.key === 'Escape') closeNotificationCenter(); };
doc.addEventListener?.('pointerdown', onDown, true);
doc.addEventListener?.('keydown', onKey, true);
outsideCleanup = () => {
doc.removeEventListener?.('pointerdown', onDown, true);
doc.removeEventListener?.('keydown', onKey, true);
};
return panel;
}
function toggleNotificationCenter(navigate) {
if (isNotificationCenterOpen()) {
closeNotificationCenter();
return false;
}
openNotificationCenter(navigate);
return true;
}
Object.defineProperty(__exp, "isNotificationCenterOpen", { enumerable: true, get: () => isNotificationCenterOpen });
Object.defineProperty(__exp, "closeNotificationCenter", { enumerable: true, get: () => closeNotificationCenter });
Object.defineProperty(__exp, "openNotificationCenter", { enumerable: true, get: () => openNotificationCenter });
Object.defineProperty(__exp, "toggleNotificationCenter", { enumerable: true, get: () => toggleNotificationCenter });
});
__def("ui/pixel-pickers.js", function(__req, __exp) {
const { clear, el } = __req("ui/dom.js");
const { isZh, t } = __req("core/i18n.js");
const { getU } = __req("core/env.js");
const { playUiTick } = __req("core/audio.js");
let popEl = null;
let boundInp = null;
let listenersBound = false;
const EN_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const EN_WD = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];
const ZH_WD = ['一', '二', '三', '四', '五', '六', '日'];
const pad2 = (n) => (n < 10 ? `0${n}` : String(n));
function containsNode(root, target) {
if (!root || !target) return false;
if (root === target) return true;
if (typeof root.contains === 'function') return root.contains(target);
let cur = target;
while (cur) {
if (cur === root) return true;
cur = cur.parentNode;
}
return false;
}
function ensurePopEl() {
if (popEl && popEl.parentNode) return popEl;
popEl = document.getElementById('px-picker-pop') || el('div', {
id: 'px-picker-pop',
className: 'px-picker',
role: 'dialog',
hidden: true
});
if (!popEl.parentNode) document.body?.appendChild?.(popEl);
if (!listenersBound && typeof document !== 'undefined') {
listenersBound = true;
document.addEventListener('mousedown', (e) => {
if (popEl && !popEl.hidden && !containsNode(popEl, e.target) && e.target !== boundInp) {
closePixelPickers(false);
}
}, true);
globalThis.addEventListener?.('keydown', (e) => {
if (popEl && !popEl.hidden && e.key === 'Escape') {
e.preventDefault();
e.stopPropagation?.();
e.stopImmediatePropagation?.();
closePixelPickers(true);
}
}, true);
}
return popEl;
}
function positionPicker(pop, inp) {
const rect = inp?.getBoundingClientRect?.() || { left: 24, top: 80, bottom: 118, width: 160 };
const vw = globalThis.innerWidth || 1024;
const vh = globalThis.innerHeight || 768;
const pr = pop.getBoundingClientRect?.() || { width: 244, height: 256 };
const pw = Math.round(pr.width || 244);
const ph = Math.round(pr.height || 256);
let top = Math.round((rect.bottom || 0) + 4);
if (top + ph > vh - 8 && (rect.top || 0) - ph - 4 >= 8) {
top = Math.round((rect.top || 0) - ph - 4);
} else {
top = Math.max(8, Math.min(vh - ph - 8, top));
}
const left = Math.max(8, Math.min(vw - pw - 8, Math.round(rect.left || 8)));
pop.style.left = `${left}px`;
pop.style.top = `${top}px`;
}
function emitValue(inp, val) {
if (!inp) return;
inp.value = val;
if (typeof Event === 'function') {
inp.dispatchEvent?.(new Event('input', { bubbles: true }));
inp.dispatchEvent?.(new Event('change', { bubbles: true }));
} else {
inp.dispatchEvent?.({ type: 'input', bubbles: true });
inp.dispatchEvent?.({ type: 'change', bubbles: true });
}
playUiTick();
}
function isPixelPickerOpen() {
return Boolean(popEl && !popEl.hidden);
}
function closePixelPickers(restoreFocus = false) {
if (!popEl || popEl.hidden) return;
const prev = boundInp;
popEl.hidden = true;
clear(popEl);
boundInp = null;
if (restoreFocus && prev && prev.isConnected !== false) {
try { prev.focus({ preventScroll: true }); } catch (_) {}
}
}
function openPixelDatePicker(inp) {
if (!inp) return;
const u = getU();
const todayKey = u?.today?.() || new Date().toISOString().slice(0, 10);
const valMatch = String(inp.value || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
const baseKey = valMatch ? inp.value : todayKey;
let viewYear = Number(baseKey.slice(0, 4));
let viewMonth = Number(baseKey.slice(5, 7)) - 1;
const zh = isZh();
const pop = ensurePopEl();
pop.setAttribute('data-testid', 'px-date-picker');
boundInp = inp;
const draw = () => {
clear(pop);
const titleTxt = zh ? `${viewYear}年 ${viewMonth + 1}月` : `${EN_MONTHS[viewMonth]} ${viewYear}`;
const hdr = el('div', 'px-cal__head',
el('button', {
type: 'button',
className: 'btn btn--xs',
text: '<',
'aria-label': zh ? '上个月' : 'Previous month',
onClick: () => { viewMonth--; if (viewMonth < 0) { viewMonth = 11; viewYear--; } draw(); }
}),
el('span', { className: 'px-cal__title', text: titleTxt }),
el('button', {
type: 'button',
className: 'btn btn--xs',
text: '>',
'aria-label': zh ? '下个月' : 'Next month',
onClick: () => { viewMonth++; if (viewMonth > 11) { viewMonth = 0; viewYear++; } draw(); }
})
);
const grid = el('div', 'px-cal__grid');
for (const wd of (zh ? ZH_WD : EN_WD)) {
grid.appendChild(el('span', { className: 'px-cal__wd', text: wd }));
}
const first = new Date(viewYear, viewMonth, 1);
const lead = (first.getDay() + 6) % 7;
const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
for (let i = 0; i < lead; i++) grid.appendChild(el('span', 'px-cal__pad'));
for (let d = 1; d <= daysInMonth; d++) {
const key = `${viewYear}-${pad2(viewMonth + 1)}-${pad2(d)}`;
const isToday = key === todayKey;
const isSel = key === String(inp.value || '');
grid.appendChild(el('button', {
type: 'button',
className: `px-cal__day${isToday ? ' is-today' : ''}${isSel ? ' is-sel' : ''}`,
'data-date': key,
text: String(d),
onClick: () => {
emitValue(inp, key);
closePixelPickers(true);
}
}));
}
const foot = el('div', 'px-cal__foot',
el('button', {
type: 'button',
className: 'btn btn--xs',
text: t('today'),
onClick: () => { emitValue(inp, todayKey); closePixelPickers(true); }
}),
el('button', {
type: 'button',
className: 'btn btn--xs',
text: t('tomorrow'),
onClick: () => {
const tmrw = u?.addDays?.(todayKey, 1) || todayKey;
emitValue(inp, tmrw);
closePixelPickers(true);
}
}),
el('button', {
type: 'button',
className: 'btn btn--xs btn--ghost',
text: zh ? '清除' : 'Clear',
onClick: () => { emitValue(inp, ''); closePixelPickers(true); }
})
);
pop.appendChild(hdr);
pop.appendChild(grid);
pop.appendChild(foot);
};
draw();
pop.hidden = false;
positionPicker(pop, inp);
}
function openPixelTimePicker(inp) {
if (!inp) return;
const zh = isZh();
const m = String(inp.value || '08:00').match(/^(\d{1,2}):(\d{2})$/);
let curH = m ? Math.min(23, Math.max(0, Number(m[1]))) : 8;
let curM = m ? Math.min(59, Math.max(0, Number(m[2]))) : 0;
const pop = ensurePopEl();
pop.setAttribute('data-testid', 'px-time-picker');
boundInp = inp;
const applyHm = (closeAfter = false) => {
emitValue(inp, `${pad2(curH)}:${pad2(curM)}`);
if (closeAfter) closePixelPickers(true);
};
const draw = () => {
clear(pop);
const hdr = el('div', 'px-cal__head',
el('span', { className: 'px-cal__title mono', text: `${pad2(curH)}:${pad2(curM)}` }),
el('button', { type: 'button', className: 'btn btn--xs btn--primary', text: t('done'), onClick: () => closePixelPickers(true) })
);
const hCol = el('div', 'px-time__col');
for (let h = 0; h < 24; h++) {
hCol.appendChild(el('button', {
type: 'button',
className: `px-time__cell${h === curH ? ' is-sel' : ''}`,
'data-hour': String(h),
text: pad2(h),
onClick: () => { curH = h; applyHm(false); draw(); }
}));
}
const mCol = el('div', 'px-time__col');
for (let min = 0; min < 60; min += 5) {
mCol.appendChild(el('button', {
type: 'button',
className: `px-time__cell${min === curM ? ' is-sel' : ''}`,
'data-min': String(min),
text: pad2(min),
onClick: () => { curM = min; applyHm(false); draw(); }
}));
}
const fineRow = el('div', 'px-cal__foot',
el('button', { type: 'button', className: 'btn btn--xs', text: '-1m', onClick: () => { curM = (curM + 59) % 60; applyHm(false); draw(); } }),
el('button', { type: 'button', className: 'btn btn--xs', text: '+1m', onClick: () => { curM = (curM + 1) % 60; applyHm(false); draw(); } }),
...['08:00', '16:00', '20:00'].map((preset) => el('button', {
type: 'button',
className: 'btn btn--xs btn--soft',
text: preset,
onClick: () => {
curH = Number(preset.slice(0, 2));
curM = Number(preset.slice(3, 5));
applyHm(true);
}
}))
);
pop.appendChild(hdr);
pop.appendChild(el('div', 'px-time__cols',
el('div', 'px-time__wrap', el('span', { className: 'px-cal__wd', text: zh ? '时' : 'Hr' }), hCol),
el('div', 'px-time__wrap', el('span', { className: 'px-cal__wd', text: zh ? '分' : 'Min' }), mCol)
));
pop.appendChild(fineRow);
};
draw();
pop.hidden = false;
positionPicker(pop, inp);
}
Object.defineProperty(__exp, "isPixelPickerOpen", { enumerable: true, get: () => isPixelPickerOpen });
Object.defineProperty(__exp, "closePixelPickers", { enumerable: true, get: () => closePixelPickers });
Object.defineProperty(__exp, "openPixelDatePicker", { enumerable: true, get: () => openPixelDatePicker });
Object.defineProperty(__exp, "openPixelTimePicker", { enumerable: true, get: () => openPixelTimePicker });
});
__def("core/subject-meta.js", function(__req, __exp) {
function resolveSubjectMeta(store, sid) {
if (!sid || !store) return null;
const raw = String(sid);
if (raw.startsWith('ps_')) {
const pid = raw.slice(3);
const sub = store.subjectById?.(pid);
if (sub) return { id: raw, name: store.subjectName(pid), color: store.subjectColor?.(pid) || '#64748b' };
}
const fSub = store.get?.('folio_subject', raw);
if (fSub && !fSub._del) return { id: fSub.id, name: fSub.name, color: fSub.color || '#64748b' };
const direct = store.subjectById?.(raw);
if (direct) return { id: `ps_${direct.id}`, name: store.subjectName(direct.id), color: store.subjectColor?.(direct.id) || '#64748b' };
return null;
}
Object.defineProperty(__exp, "resolveSubjectMeta", { enumerable: true, get: () => resolveSubjectMeta });
});
__def("features/notes/notes-view.js", function(__req, __exp) {
const { clear, el } = __req("ui/dom.js");
const { icon } = __req("ui/icons.js");
const { createPixelIcon } = __req("ui/pixel-icons.js");
const { isZh, t } = __req("core/i18n.js");
const { st } = __req("features/study/study-i18n.js");
const { getFolioHost, getStore, getSync } = __req("core/env.js");
const { getChunk } = __req("core/chunks.js");
const { ensureFolioLoaded, ensureNotesDeskLoaded } = __req("core/loader.js");
const { openDialog } = __req("ui/dialog.js");
const { showToast } = __req("ui/toast.js");
const { getNotesModePref, setNotesModePref } = __req("features/notes/notes-shell.js");
const { downloadAttachment, formatFileSize, openAttachment } = __req("core/attachments.js");
const { resolveSubjectMeta } = __req("core/subject-meta.js");
const { recordFeatureInteraction, renderContextualTipBanner } = __req("ui/contextual-tips.js");

let filterQ = '';
let filterSubject = 'all';
let notesSubTab = 'memories';
let notesLayout = 'list';
let lastForgottenNotice = '';
function getUnspokenPages(storeOverride) {
const store = storeOverride || getStore();
const raw = store?.settings?.()?.unspokenPages;
return Array.isArray(raw) ? raw.filter((p) => p && !p._del) : [];
}
function addUnspokenPage(entry, storeOverride) {
const store = storeOverride || getStore();
if (!store?.setSettings) return null;
const body = String(entry?.body || '').trim();
const rawTitle = String(entry?.title || '').trim();
if (!body && !rawTitle) return null;
const title = rawTitle || 'Unsent';
const page = { id: `unsp_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`, title, body, updated: Date.now() };
store.setSettings({ unspokenPages: [page, ...getUnspokenPages(store)] });
return page;
}
function forgetUnspokenPage(id, storeOverride) {
const store = storeOverride || getStore();
if (!store?.setSettings) return false;
const next = getUnspokenPages(store).filter((p) => p.id !== id);
store.setSettings({ unspokenPages: next });
return true;
}
function resetNotesFilterState() {
filterQ = '';
filterSubject = 'all';
notesSubTab = 'memories';
notesLayout = 'list';
lastForgottenNotice = '';
}
function openNoteFallback(store, existing, defaultSubjectId, onSaved) {
const isNew = !existing;
const titleInp = el('input', { type: 'text', className: 'input', autofocus: true, value: existing?.title || '', placeholder: t('title_label') });
const bodyArea = el('textarea', { className: 'textarea', value: existing?.body || '', placeholder: st('notes_body') });
openDialog({
title: isNew ? st('notes_new') : (existing.title || t('nav_notes')),
body: el('div', 'formgrid', titleInp, bodyArea),
size: 'md',
actions: [
{ label: t('cancel') },
{
label: t('save'),
kind: 'primary',
submit: true,
onClick: () => {
const title = titleInp.value.trim();
const bodyTxt = bodyArea.value;
if (!title && !bodyTxt.trim()) return false;
const now = Date.now();
if (isNew) store.add('folio_note', { id: `fn_${now.toString(36)}`, title: title || 'Untitled', body: bodyTxt, subjectId: defaultSubjectId || '', tags: [], starred: false, created: now, updated: now });
else store.put('folio_note', { ...existing, title: title || existing.title, body: bodyTxt, updated: now });
onSaved?.();
return true;
}
}
]
});
}
function openWithNotesDesk(opts, fallbackArgs) {
const loaded = getChunk('notes');
if (loaded?.openOfficialEditor) {
loaded.openOfficialEditor(opts);
return;
}
ensureNotesDeskLoaded().then((ok) => {
const desk = ok ? getChunk('notes') : null;
if (desk?.openOfficialEditor) desk.openOfficialEditor(opts);
else openNoteFallback(...fallbackArgs);
});
}
function openNoteModalById(noteId, onSaved) {
const store = getStore();
const existing = store?.get?.('folio_note', noteId);
if (!existing || existing._del) return false;
openWithNotesDesk({ existing, onSaved }, [store, existing, '', onSaved]);
return true;
}
function renderFastNotesList(onToggleGalaxy) {
const store = getStore();
ensureNotesDeskLoaded();
const root = el('div', { className: 'stack', 'data-testid': 'fast-notes-list' });
const chipsSlot = el('div', 'chips chips--scroll');
const listSlot = el('div', 'notes-list');
const subTitle = el('div', { className: 'mac-infobar mono', 'data-testid': 'notes-info-strip' });
const openNoteModal = (existing) => {
const defaultSubjectId = (filterSubject !== 'all' && filterSubject !== 'starred') ? filterSubject : '';
const refreshList = () => { drawChips(); drawCards(); };
openWithNotesDesk({ existing: existing || null, defaultSubjectId, onSaved: refreshList }, [store, existing, defaultSubjectId, refreshList]);
};
function drawChips() {
clear(chipsSlot);
const notes = store.all('folio_note').filter((n) => n && !n._del && !n.unspoken);
const starredNum = notes.filter((n) => n.starred).length;
subTitle.textContent = isZh()
? `${notes.length} 篇笔记 · 极速列表${starredNum ? ` · ★ ${starredNum}` : ''}`
: `${notes.length} notes · Fast List${starredNum ? ` · ★ ${starredNum}` : ''}`;
const mk = (key, label) => el('button', {
type: 'button',
className: `chip${filterSubject === key ? ' is-active' : ''}`,
text: label,
onClick: () => { filterSubject = key; drawChips(); drawCards(); }
});
chipsSlot.appendChild(mk('all', `${t('all')} (${notes.length})`));
const starredCount = notes.filter((n) => n.starred).length;
if (starredCount) chipsSlot.appendChild(mk('starred', `★ ${st('notes_starred')} (${starredCount})`));
for (const s of store.activeSubjects()) {
const sid = `ps_${s.id}`;
const cnt = notes.filter((n) => n.subjectId === sid || n.subjectId === s.id).length;
if (cnt) chipsSlot.appendChild(mk(sid, `${store.subjectName(s.id)} (${cnt})`));
}
}
function drawCards() {
clear(listSlot);
const q = filterQ.trim().toLowerCase();
const notes = store.all('folio_note')
.filter((n) => n && !n._del && !n.unspoken)
.slice()
.sort((a, b) => {
if (Boolean(a.starred) !== Boolean(b.starred)) return a.starred ? -1 : 1;
return (b.updated || 0) - (a.updated || 0);
})
.filter((n) => {
if (filterSubject === 'starred' && !n.starred) return false;
if (filterSubject !== 'all' && filterSubject !== 'starred') {
if (n.subjectId !== filterSubject && `ps_${n.subjectId}` !== filterSubject) return false;
}
if (!q) return true;
const sm = resolveSubjectMeta(store, n.subjectId);
return `${n.title || ''} ${n.body || ''} ${(n.tags || []).join(' ')} ${sm ? sm.name : ''}`.toLowerCase().includes(q);
});
if (!notes.length) {
listSlot.appendChild(el('div', 'card empty', icon('notes', 24), el('span', { text: st('notes_empty') })));
return;
}
for (const n of notes) {
const sm = resolveSubjectMeta(n.subjectId);
const excerpt = String(n.body || '').replace(/\s+/g, ' ').trim();
const starBtn = el('button', {
type: 'button',
className: 'iconbtn',
style: { flexShrink: '0' },
'aria-label': st('notes_starred'),
onClick: (e) => {
e.stopPropagation();
store.put('folio_note', { ...n, starred: !n.starred, updated: Date.now() });
getSync()?.now?.();
drawChips();
drawCards();
}
}, icon(n.starred ? 'starFilled' : 'star', 16));
const popBtn = el('button', {
type: 'button',
className: 'btn btn--xs btn--ghost',
'data-testid': 'note-card-popout',
'aria-label': isZh() ? '在新窗口打开' : 'Open in New Window',
title: isZh() ? '在新窗口打开' : 'Open in New Window',
style: { flexShrink: '0', maxWidth: '100%' },
onClick: (e) => {
e.stopPropagation();
const loaded = getChunk('notes') || globalThis.__LANDSCAPE_NOTES_DESK__;
if (loaded?.openNoteWindow) {
loaded.openNoteWindow(n.id, n.title);
return;
}
ensureNotesDeskLoaded().then((ok) => {
if (ok) (getChunk('notes') || globalThis.__LANDSCAPE_NOTES_DESK__)?.openNoteWindow?.(n.id, n.title);
});
}
}, createPixelIcon('popout', 10), el('span', { text: isZh() ? '新窗口' : 'New Window' }));
listSlot.appendChild(el('div', {
className: 'note-card',
role: 'button',
tabIndex: 0,
style: { minWidth: 0, maxWidth: '100%', overflow: 'hidden', boxSizing: 'border-box' },
onClick: () => openNoteModal(n),
onKeydown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openNoteModal(n); } }
},
el('div', {
'data-testid': 'note-card-header',
style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px', width: '100%', minWidth: 0, overflow: 'hidden' }
},
el('div', {
style: { display: 'flex', alignItems: 'center', gap: '6px', flex: '1 1 0', minWidth: 0, overflow: 'hidden' }
},
sm ? el('span', { className: 'taskrow__dot', style: { background: sm.color, flexShrink: '0' } }) : null,
el('strong', {
'data-testid': 'note-card-title',
title: n.title || 'Untitled',
text: n.title || 'Untitled',
style: { display: 'block', flex: '1 1 0', minWidth: 0, maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }
})
),
starBtn
),
el('div', {
'data-testid': 'note-card-actions',
style: { display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap', width: '100%', minWidth: 0, maxWidth: '100%' }
}, popBtn),
excerpt ? el('div', {
className: 'cmdk__meta note-card__excerpt',
style: { overflow: 'hidden', overflowWrap: 'anywhere', wordBreak: 'break-word', maxWidth: '100%' },
text: excerpt.length > 120 ? excerpt.slice(0, 120) + '…' : excerpt
}) : null,
n.attachment?.id ? el('div', { className: 'row row--wrap', style: { minWidth: 0, width: '100%' } },
el('span', {
className: 'chip mono',
style: { maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
text: `${n.attachment.name || 'File'} · ${formatFileSize(n.attachment.size)}`
}),
el('button', {
type: 'button',
className: 'btn btn--xs btn--primary',
'data-testid': 'note-attachment-show',
text: isZh() ? '查看文件' : 'Show File',
onClick: (e) => {
e.stopPropagation();
openAttachment(n.attachment, store);
}
}),
el('button', {
type: 'button',
className: 'btn btn--xs btn--soft',
'data-testid': 'note-attachment-download',
text: isZh() ? '下载附件' : 'Download',
onClick: (e) => {
e.stopPropagation();
downloadAttachment(n.attachment, store);
}
})
) : null,
el('div', { className: 'row row--between', style: { gap: '6px', flexWrap: 'wrap', minWidth: 0, width: '100%' } },
sm ? el('span', {
className: 'chip',
style: { maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
text: sm.name
}) : el('span'),
n.updated ? el('span', { className: 'mono cmdk__meta', style: { flexShrink: '0' }, text: new Date(n.updated).toLocaleDateString() }) : null
)));
}
}
const searchInp = el('input', {
type: 'search',
className: 'input',
value: filterQ,
placeholder: st('notes_search_ph'),
'aria-label': st('notes_search_ph')
});
searchInp.addEventListener('input', () => { filterQ = searchInp.value; drawCards(); });
const subTabs = el('div', { className: 'seg', role: 'tablist', 'data-testid': 'memories-mode-seg' },
el('button', {
type: 'button',
role: 'tab',
'aria-selected': String(notesSubTab === 'memories'),
className: `seg__btn${notesSubTab === 'memories' ? ' is-active' : ''}`,
text: t('nav_notes'),
onClick: () => { notesSubTab = 'memories'; renderUnspokenOrMemories(); }
}),
el('button', {
type: 'button',
role: 'tab',
'aria-selected': String(notesSubTab === 'unspoken'),
className: `seg__btn${notesSubTab === 'unspoken' ? ' is-active' : ''}`,
'data-testid': 'memories-unspoken-tab',
text: isZh() ? '私密随笔' : 'Private Notes',
onClick: () => { notesSubTab = 'unspoken'; renderUnspokenOrMemories(); }
})
);
const bodyHost = el('div', 'stack');
const dotIndexSlot = el('div', { className: 'notes-dot-index', 'data-testid': 'notes-dot-index' });
function drawDotIndex() {
clear(dotIndexSlot);
const zh = isZh();
const notes = store.all('folio_note')
.filter((n) => n && !n._del && !n.unspoken)
.slice()
.sort((a, b) => (b.updated || 0) - (a.updated || 0));
if (!notes.length) {
dotIndexSlot.appendChild(el('div', 'card empty', icon('notes', 24), el('span', { text: st('notes_empty') })));
return;
}
const latest = notes[0];
const latestSm = resolveSubjectMeta(store, latest.subjectId);
dotIndexSlot.appendChild(el('button', {
type: 'button',
className: 'notes-continue-pill',
'data-testid': 'notes-continue-writing',
onClick: () => openNoteModal(latest)
},
el('div', { className: 'stack', style: { gap: '2px', minWidth: '0', textAlign: 'left', flex: '1 1 auto' } },
el('span', { className: 'eyebrow', text: zh ? '继续写作' : 'Continue Writing' }),
el('strong', { className: 'display-num truncate', style: { fontSize: '20px' }, text: latest.title || (zh ? '无标题笔记' : 'Untitled') }),
el('span', { className: 'cmdk__meta truncate', text: latestSm ? latestSm.name : (zh ? '通用笔记' : 'General') })
),
icon('chevronRight', 18)));
const groups = new Map();
for (const n of notes) {
const key = n.subjectId || '__general__';
if (!groups.has(key)) groups.set(key, []);
groups.get(key).push(n);
}
const grid = el('div', 'dotindex-grid');
for (const [sid, list] of groups.entries()) {
const sm = sid === '__general__' ? null : resolveSubjectMeta(store, sid);
const col = sm?.color || 'var(--accent)';
const dots = el('div', 'dotindex-dots');
for (const item of list) {
dots.appendChild(el('button', {
type: 'button',
className: 'dotindex-dot-btn',
'aria-label': item.title || 'Untitled',
'data-tip': item.title || 'Untitled',
onClick: () => openNoteModal(item)
}, el('span', { className: 'dotindex-dot', style: { background: col } })));
}
grid.appendChild(el('div', 'card dotindex-card',
el('span', { className: 'taskrow__rail', 'aria-hidden': 'true', style: { background: col } }),
el('div', { className: 'row row--between', style: { paddingLeft: '8px' } },
el('strong', { className: 'truncate', text: sm?.name || (zh ? '通用' : 'General') }),
el('span', { className: 'chip mono', text: String(list.length) })
),
dots
));
}
dotIndexSlot.appendChild(grid);
}
function renderUnspokenOrMemories() {
clear(bodyHost);
Array.from(subTabs.children).forEach((b, i) => {
const act = (i === 0 && notesSubTab === 'memories') || (i === 1 && notesSubTab === 'unspoken');
b.classList.toggle('is-active', act);
b.setAttribute('aria-selected', String(act));
});
if (notesSubTab === 'unspoken') {
const zh = isZh();
const pages = getUnspokenPages(store);
const tInp = el('input', { type: 'text', className: 'input', 'data-testid': 'unspoken-title-input', placeholder: zh ? '未寄之题…' : 'Unsent title (optional)…' });
const bInp = el('textarea', { className: 'textarea', rows: 4, 'data-testid': 'unspoken-body-input', placeholder: zh ? '仅属于你的私密笔记：不被检索，不计入学科进度，可随时删除。' : 'Private note: excluded from search, links, and Subject Progress. Delete anytime.' });
const ashCanvas = el('canvas', { width: 220, height: 72, className: 'unspoken-canvas', hidden: true });
const notice = el('div', { className: 'chip', hidden: !lastForgottenNotice, text: lastForgottenNotice || '' });
const burnEntry = (pageId) => {
forgetUnspokenPage(pageId, store);
lastForgottenNotice = zh ? '已删除。' : 'Deleted.';
ashCanvas.hidden = false;
const ctx = ashCanvas.getContext?.('2d');
if (ctx) {
ctx.imageSmoothingEnabled = false;
ctx.fillStyle = '#090d16';
ctx.fillRect(0, 0, 220, 72);
ctx.fillStyle = '#cbd5e1';
for (let k = 0; k < 40; k++) ctx.fillRect((k * 17) % 218, (k * 23) % 68, 2, 2);
}
notice.hidden = false;
notice.textContent = lastForgottenNotice;
const reduced = Boolean(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
if (reduced || typeof globalThis.setTimeout !== 'function') {
renderUnspokenOrMemories();
} else {
setTimeout(() => renderUnspokenOrMemories(), 180);
}
};
const compCard = el('div', { className: 'card card--pad stack unspoken-card', 'data-testid': 'unspoken-composer' },
el('div', 'row row--between',
el('strong', { text: zh ? '私密随笔' : 'Private Notes' }),
el('span', { className: 'cmdk__meta', text: zh ? '不索引 · 不进全局检索 · 可随时彻底清除' : 'Unindexed · Excluded from search & @refs · Delete anytime' })
),
tInp,
bInp,
ashCanvas,
notice,
el('div', 'row row--between row--wrap',
el('button', {
type: 'button',
className: 'btn btn--sm btn--primary',
'data-testid': 'unspoken-preserve-btn',
text: t('save'),
onClick: () => {
const added = addUnspokenPage({ title: tInp.value, body: bInp.value }, store);
if (added) { lastForgottenNotice = ''; renderUnspokenOrMemories(); }
}
}),
pages[0]
? el('button', {
type: 'button',
className: 'btn btn--sm btn--ghost',
'data-testid': 'unspoken-forget-btn',
text: zh ? '永久删除' : 'Delete Permanently',
onClick: () => burnEntry(pages[0].id)
})
: null
)
);
bodyHost.appendChild(compCard);
for (const pg of pages) {
bodyHost.appendChild(el('div', { className: 'card card--quiet card--pad stack unspoken-card-item', 'data-unspoken-id': pg.id, style: { minWidth: 0, overflow: 'hidden' } },
el('div', { className: 'row row--between', style: { flexWrap: 'wrap', gap: '6px', minWidth: 0 } },
el('strong', { style: { minWidth: 0, overflowWrap: 'anywhere' }, text: pg.title }),
el('button', {
type: 'button',
className: 'btn btn--xs btn--ghost',
'data-testid': 'unspoken-forget-btn',
style: { flexShrink: '0' },
text: zh ? '永久删除' : 'Delete Permanently',
onClick: () => burnEntry(pg.id)
})
),
pg.body ? el('p', { className: 'cmdk__meta', style: { margin: 0, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }, text: pg.body }) : null
));
}
return;
}
const layoutSeg = el('div', { className: 'seg', role: 'tablist', 'data-testid': 'notes-layout-seg' },
...[['list', isZh() ? '列表' : 'Fast List'], ['dots', isZh() ? '点阵索引' : 'Dot Index']].map(([mode, lbl]) => el('button', {
type: 'button',
role: 'tab',
'aria-selected': String(notesLayout === mode),
className: `seg__btn${notesLayout === mode ? ' is-active' : ''}`,
text: lbl,
onClick: () => {
notesLayout = mode;
renderUnspokenOrMemories();
}
})),
el('button', {
type: 'button',
role: 'tab',
'data-testid': 'notes-layout-galaxy-btn',
'aria-selected': 'false',
className: 'seg__btn',
text: t('notes_to_galaxy'),
onClick: () => {
recordFeatureInteraction('galaxy_fly_or_at');
onToggleGalaxy?.();
}
})
);
const headerCard = el('div', 'card card--pad stack',
el('div', 'row row--between row--wrap',
el('strong', { text: notesLayout === 'dots' ? (isZh() ? '学科点阵索引' : 'Dot Index') : st('notes_fast_list') }),
el('div', 'row row--wrap',
layoutSeg,
el('button', { type: 'button', className: 'btn btn--sm btn--primary', text: st('notes_new'), onClick: () => openNoteModal(null) }),
el('button', {
type: 'button',
className: 'btn btn--sm btn--soft',
text: t('notes_to_galaxy'),
onClick: () => {
recordFeatureInteraction('galaxy_fly_or_at');
onToggleGalaxy?.();
}
})
)
),
subTitle,
notesLayout === 'list' ? searchInp : null,
notesLayout === 'list' ? chipsSlot : null
);
bodyHost.appendChild(headerCard);
if (notesLayout === 'dots') {
bodyHost.appendChild(dotIndexSlot);
drawDotIndex();
} else {
bodyHost.appendChild(listSlot);
drawChips();
drawCards();
}
}
root.appendChild(renderContextualTipBanner('notes', {
onAction: () => {
recordFeatureInteraction('galaxy_fly_or_at');
onToggleGalaxy?.();
}
}));
root.appendChild(subTabs);
root.appendChild(bodyHost);
renderUnspokenOrMemories();
return root;
}
async function activateGalaxyStage(folioStage) {
ensureNotesDeskLoaded();
await ensureFolioLoaded();
const fh = getFolioHost();
if (!fh?.mount) return;
if (!folioStage.querySelector('#folio-host') || fh.isHibernated?.()) {
const mounted = fh.mount();
if (mounted && !folioStage.querySelector('#folio-host')) folioStage.appendChild(mounted);
}
folioStage.classList.remove('folio-stage--hidden');
folioStage.setAttribute('aria-hidden', 'false');
folioStage.inert = false;
fh.syncTheme?.();
fh.syncRail?.();
fh.resume?.();
}
Object.defineProperty(__exp, "activateGalaxyStage", { enumerable: true, get: () => activateGalaxyStage });
Object.defineProperty(__exp, "getUnspokenPages", { enumerable: true, get: () => getUnspokenPages });
Object.defineProperty(__exp, "addUnspokenPage", { enumerable: true, get: () => addUnspokenPage });
Object.defineProperty(__exp, "forgetUnspokenPage", { enumerable: true, get: () => forgetUnspokenPage });
Object.defineProperty(__exp, "resetNotesFilterState", { enumerable: true, get: () => resetNotesFilterState });
Object.defineProperty(__exp, "openNoteModalById", { enumerable: true, get: () => openNoteModalById });
Object.defineProperty(__exp, "renderFastNotesList", { enumerable: true, get: () => renderFastNotesList });
Object.defineProperty(__exp, "getNotesModePref", { enumerable: true, get: () => getNotesModePref });
Object.defineProperty(__exp, "setNotesModePref", { enumerable: true, get: () => setNotesModePref });
});
__def("ui/command-palette.js", function(__req, __exp) {
const { clear, el } = __req("ui/dom.js");
const { t } = __req("core/i18n.js");
const { st } = __req("features/study/study-i18n.js");
const { getStore } = __req("core/env.js");
const { openDialog } = __req("ui/dialog.js");
const { openTaskEditor } = __req("features/tasks/task-ui.js");
const { openNoteModalById } = __req("features/notes/notes-view.js");
const { openAlarmPanelLazy } = __req("ui/alarm-stub.js");
const { isFluxMode, setFluxMode } = __req("core/runtime-autophagy.js");
function openCommandPalette(navigate) {
const store = getStore();
const entries = [];
const shortcuts = [
[t('nav_home'), t('home_sub'), () => navigate('home')],
[t('nav_today'), t('app_tag'), () => navigate('today')],
[t('nav_tasks'), st('task_open'), () => navigate('tasks', 'list')],
[st('task_tab_forecast'), t('nav_tasks'), () => navigate('tasks', 'forecast')],
[st('task_tab_matrix'), t('nav_tasks'), () => navigate('tasks', 'matrix')],
[t('nav_timetable'), st('tt_week_a') + ' / ' + st('tt_week_b'), () => navigate('timetable')],
[t('nav_notes'), st('notes_fast_list'), () => navigate('notes')],
[st('studio_focus'), t('nav_study'), () => navigate('study', 'focus')],
[st('studio_records'), t('nav_study'), () => navigate('study', 'records')],
[st('studio_math'), t('nav_study'), () => navigate('study', 'math')],
[st('studio_recall'), t('nav_study'), () => navigate('study', 'recall')],
[st('studio_writing'), t('nav_study'), () => navigate('study', 'writing')],
[st('studio_utils'), `${t('nav_study')} · Periodic Table & Formulas`, () => navigate('study', 'utilities')],
[t('alarm_title'), st('alarm_cmd_meta'), () => openAlarmPanelLazy()],
[t('nav_settings'), t('set_sync'), () => navigate('settings')],
[t('set_sync'), t('nav_settings'), () => navigate('settings', 'sync')],
[isFluxMode() ? 'Restore Structure' : 'Flux Mode', 'Runtime Shedding', () => setFluxMode(!isFluxMode(), { store, onRefresh: () => globalThis.App?.refresh?.() })]
];
for (const [label, meta, go] of shortcuts) entries.push({ label, meta, go });
for (const h of store.all('homework')) {
if (!h || h._del || h.status === 'done') continue;
entries.push({
label: h.title,
meta: t('quick_hw'),
go: () => {
navigate('tasks', 'list');
openTaskEditor({ id: h.id, kind: 'homework', raw: h }, () => globalThis.App?.refresh?.());
}
});
}
for (const td of store.all('todos')) {
if (!td || td._del || td.done) continue;
entries.push({
label: td.title,
meta: t('quick_todo'),
go: () => {
navigate('tasks', 'list');
openTaskEditor({ id: td.id, kind: 'todo', raw: td }, () => globalThis.App?.refresh?.());
}
});
}
for (const n of store.all('folio_note')) {
if (!n || n._del || n.unspoken) continue;
entries.push({
label: n.title || 'Note',
meta: t('nav_notes'),
go: () => {
navigate('notes');
openNoteModalById(n.id, () => globalThis.App?.refresh?.());
}
});
}
let selectedIdx = 0;
let filtered = entries.slice(0, 14);
const inp = el('input', {
type: 'search',
className: 'input',
autofocus: true,
placeholder: t('cmd_placeholder'),
'aria-label': t('search')
});
const listEl = el('div', 'stack');
const hint = el('div', { className: 'cmdk__meta', text: t('cmd_hint') });
const wrap = el('div', 'stack', inp, listEl, hint);
let closeFn = () => {};
const renderList = () => {
clear(listEl);
if (!filtered.length) {
listEl.appendChild(el('div', { className: 'empty', text: t('cmd_empty') }));
return;
}
filtered.forEach((item, idx) => {
const btn = el('button', {
type: 'button',
className: `cmdk__item${idx === selectedIdx ? ' is-selected' : ''}`,
onClick: () => {
closeFn();
item.go();
}
},
el('span', { text: item.label }),
el('span', { className: 'cmdk__meta', text: item.meta }));
listEl.appendChild(btn);
});
};
inp.addEventListener('input', () => {
const q = inp.value.trim().toLowerCase();
filtered = (q ? entries.filter((e) => `${e.label} ${e.meta}`.toLowerCase().includes(q)) : entries).slice(0, 10);
selectedIdx = 0;
renderList();
});
inp.addEventListener('keydown', (e) => {
if (e.key === 'ArrowDown') {
e.preventDefault();
selectedIdx = Math.min(filtered.length - 1, selectedIdx + 1);
renderList();
} else if (e.key === 'ArrowUp') {
e.preventDefault();
selectedIdx = Math.max(0, selectedIdx - 1);
renderList();
} else if (e.key === 'Enter' && filtered[selectedIdx]) {
e.preventDefault();
const target = filtered[selectedIdx];
closeFn();
target.go();
}
});
renderList();
closeFn = openDialog({ title: t('search'), body: wrap, size: 'md' });
}
Object.defineProperty(__exp, "openCommandPalette", { enumerable: true, get: () => openCommandPalette });
});
__def("features/tasks/task-editor.js", function(__req, __exp) {
const { clear, el } = __req("ui/dom.js");
const { isZh, t } = __req("core/i18n.js");
const { st } = __req("features/study/study-i18n.js");
const { getStore, getSync, getU } = __req("core/env.js");
const { invalidateAdaptivePlans } = __req("core/tasks.js");
const { getTaskWorkflowStatus, syncCorrectionToMistakeLog } = __req("features/tasks/task-workflow.js");
const { resolveHolidaySafeDueDate } = __req("core/holidays.js");
const { recordFeatureInteraction } = __req("ui/contextual-tips.js");
const { CATEGORIES, HW_PRIORITIES, TODO_PRIORITIES, catLabel, normalizePriority } = __req("core/parser.js");
const { showToast } = __req("ui/toast.js");
const { openDialog } = __req("ui/dialog.js");
const { downloadAttachment, formatFileSize, openAttachment, readFileAsAttachment, syncTaskAttachmentsMeta } = __req("core/attachments.js");
function priLabel(p) {
return t(`pri_${p}`) || p;
}
function openTaskEditor(existingTask, onSaved) {
const store = getStore();
const u = getU();
const isNew = !existingTask;
let kind = existingTask?.kind || 'homework';
const raw = existingTask?.raw || {};
const titleInp = el('input', {
type: 'text',
className: 'input',
autofocus: true,
value: raw.title || ''
});
const subjSel = el('select', 'select',
el('option', { value: '', text: t('unfiled') }),
...store.activeSubjects().map((s) => el('option', { value: s.id, text: store.subjectName(s.id) }))
);
subjSel.value = raw.subjectId || '';
const dueInp = el('input', {
type: 'date',
className: 'input',
value: raw.dueDate || u.today()
});
const estInp = el('input', {
type: 'number',
className: 'input',
min: 5,
max: 480,
step: 5,
value: raw.estMinutes || store.settings().defaultEstimate || 30
});
const customCats = Array.isArray(store.settings?.()?.customCategories)
? store.settings().customCategories.map((c) => (typeof c === 'string' ? c.trim() : String(c?.id || c?.name || '').trim())).filter(Boolean)
: [];
const allCats = Array.from(new Set([...CATEGORIES, ...customCats]));
const catSel = el('select', 'select',
...allCats.map((c) => el('option', { value: c, text: CATEGORIES.includes(c) ? catLabel(c) : c }))
);
catSel.value = raw.category || 'homework';
const priSel = el('select', 'select');
const refreshPriOptions = (selected) => {
clear(priSel);
const list = kind === 'todo' ? TODO_PRIORITIES : HW_PRIORITIES;
for (const p of list) {
priSel.appendChild(el('option', { value: p, text: priLabel(p) }));
}
priSel.value = normalizePriority(selected, kind);
};
refreshPriOptions(raw.priority || 'normal');
const descArea = el('textarea', {
className: 'textarea',
value: raw.desc || ''
});
const prevAttachments = Array.isArray(raw.attachments) ? raw.attachments.map((x) => ({ ...x })) : [];
let attachments = prevAttachments.map((x) => ({ ...x }));
const zh = isZh();
const attListEl = el('div', 'row row--wrap');
const drawAttachments = () => {
clear(attListEl);
for (const att of attachments) {
attListEl.appendChild(el('span', { className: 'chip', 'data-testid': 'task-editor-att-chip' },
el('button', {
type: 'button',
className: 'btn btn--xs btn--ghost',
'data-testid': 'task-editor-show-file',
title: zh ? '查看文件' : 'Show File',
style: { border: 0, padding: '0 4px', height: 'auto', minHeight: 0 },
text: `${att.name} (${formatFileSize(att.size)})`,
onClick: () => openAttachment(att)
}),
el('button', {
type: 'button',
className: 'btn btn--xs btn--ghost',
'aria-label': zh ? '下载' : 'Download',
title: zh ? '下载' : 'Download',
style: { border: 0, padding: '0 3px', height: 'auto', minHeight: 0 },
text: '↓',
onClick: () => downloadAttachment(att)
}),
el('button', {
type: 'button',
className: 'btn btn--xs btn--ghost',
'aria-label': t('delete'),
style: { border: 0, padding: '0 3px', height: 'auto', minHeight: 0 },
text: '×',
onClick: () => {
attachments = attachments.filter((x) => x.id !== att.id);
drawAttachments();
}
})
));
}
};
drawAttachments();
const attInp = el('input', {
type: 'file',
multiple: true,
hidden: true,
'data-testid': 'task-attach-input',
onChange: async () => {
for (const f of Array.from(attInp.files || [])) {
try {
const item = await readFileAsAttachment(f);
attachments.push(item);
} catch (_) {
showToast(zh ? '无法读取该文件。' : 'Could not read attachment.', 'warn');
}
}
attInp.value = '';
drawAttachments();
}
});
const attBox = el('div', { className: 'field field--wide', 'data-testid': 'task-attachments-box' },
el('span', { className: 'field__label', text: zh ? '任务附件（同步至寂谷与笔记）' : 'Attachments (Synced to Valley & Notes)' }),
el('div', 'row row--wrap',
attInp,
el('button', {
type: 'button',
className: 'btn btn--xs btn--soft',
'data-testid': 'task-attach-btn',
text: zh ? '+ 添加文件' : '+ Attach File',
onClick: () => attInp.click()
}),
attListEl
)
);
const statusOpts = [
['todo', zh ? '待办' : 'To do'],
['in_progress', zh ? '进行中' : 'In Progress'],
['correction', zh ? '订正 → 错题本' : 'Correction → Mistake Log'],
['done', zh ? '已完成' : 'Completed']
];
let statusVal = existingTask ? getTaskWorkflowStatus(existingTask) : 'todo';
const statusBtns = new Map();
const statusSeg = el('div', { className: 'seg seg--fill', role: 'tablist', 'data-testid': 'task-editor-status-seg', style: { flexWrap: 'wrap' } });
for (const [sid, slabel] of statusOpts) {
const act = statusVal === sid;
const btn = el('button', {
type: 'button',
role: 'tab',
'data-testid': `task-status-${sid}`,
'aria-selected': String(act),
className: `seg__btn${act ? ' is-active' : ''}`,
text: slabel,
onClick: () => {
if (statusVal === sid) return;
statusVal = sid;
if (sid === 'in_progress' || sid === 'correction') {
recordFeatureInteraction('tasks_4state_or_correction');
}
for (const [k, b] of statusBtns.entries()) {
b.classList.toggle('is-active', k === statusVal);
b.setAttribute('aria-selected', String(k === statusVal));
}
}
});
statusBtns.set(sid, btn);
statusSeg.appendChild(btn);
}
const statusField = el('div', 'field field--wide',
el('span', { className: 'field__label', text: zh ? '状态流程' : 'Status' }),
statusSeg
);
const grid = el('div', 'formgrid',
el('label', 'field field--wide', el('span', { className: 'field__label', text: t('title_label') }), titleInp),
el('label', 'field', el('span', { className: 'field__label', text: t('subject_label') }), subjSel),
el('label', 'field', el('span', { className: 'field__label', text: t('due_label') }), dueInp),
el('label', 'field', el('span', { className: 'field__label', text: t('est_label') }), estInp),
el('label', 'field', el('span', { className: 'field__label', text: t('pri_label') }), priSel),
statusField,
attBox,
el('label', 'field field--wide', el('span', { className: 'field__label', text: st('notes_body') }), descArea)
);
const catField = el('label', 'field field--wide', el('span', { className: 'field__label', text: t('cat_label') }), catSel);
catField.hidden = (kind !== 'homework');
grid.insertBefore(catField, descArea.parentElement);
if (isNew) {
const hwKindBtn = el('button', { type: 'button', role: 'tab', 'aria-selected': 'true', className: 'seg__btn is-active', text: t('quick_hw') });
const tdKindBtn = el('button', { type: 'button', role: 'tab', 'aria-selected': 'false', className: 'seg__btn', text: t('quick_todo') });
hwKindBtn.addEventListener('click', () => {
kind = 'homework';
hwKindBtn.classList.add('is-active');
tdKindBtn.classList.remove('is-active');
hwKindBtn.setAttribute('aria-selected', 'true');
tdKindBtn.setAttribute('aria-selected', 'false');
catField.hidden = false;
refreshPriOptions(priSel.value);
});
tdKindBtn.addEventListener('click', () => {
kind = 'todo';
tdKindBtn.classList.add('is-active');
hwKindBtn.classList.remove('is-active');
tdKindBtn.setAttribute('aria-selected', 'true');
hwKindBtn.setAttribute('aria-selected', 'false');
catField.hidden = true;
refreshPriOptions(priSel.value);
});
grid.prepend(el('div', 'field field--wide', el('div', { className: 'seg', role: 'tablist' }, hwKindBtn, tdKindBtn)));
}
let scoreValInp = null;
let scoreMaxInp = null;
if (!isNew && kind === 'homework' && raw.status === 'done') {
scoreValInp = el('input', { type: 'text', className: 'input', placeholder: 'e.g. 95 or A', value: raw.score?.letter || raw.score?.value || '' });
scoreMaxInp = el('input', { type: 'number', className: 'input', placeholder: '100', value: raw.score?.max ?? 100 });
grid.appendChild(el('label', 'field', el('span', { className: 'field__label', text: isZh() ? '分数 / 等第' : 'Score / Letter' }), scoreValInp));
grid.appendChild(el('label', 'field', el('span', { className: 'field__label', text: isZh() ? '满分' : 'Max points' }), scoreMaxInp));
}
const actions = [];
if (!isNew) {
actions.push({
label: t('delete'),
kind: 'danger',
apart: true,
onClick: () => {
const col = kind === 'todo' ? 'todos' : 'homework';
const copy = { ...raw };
store.remove(col, existingTask.id);
syncTaskAttachmentsMeta({ id: existingTask.id, kind, title: raw.title || '', subjectId: raw.subjectId || '' }, prevAttachments, [], store);
invalidateAdaptivePlans(store);
getSync()?.now?.();
onSaved?.();
showToast(t('toast_deleted'), 'ok', {
label: t('undo'),
onClick: () => {
store.add(col, copy);
syncTaskAttachmentsMeta({ id: existingTask.id, kind, title: copy.title || '', subjectId: copy.subjectId || '' }, [], prevAttachments, store);
invalidateAdaptivePlans(store);
getSync()?.now?.();
onSaved?.();
}
});
}
});
}
actions.push({ label: t('cancel') });
actions.push({
label: t('save'),
kind: 'primary',
submit: true,
onClick: () => {
const cleanTitle = titleInp.value.trim();
if (!cleanTitle) {
showToast(t('task_title_req'), 'warn');
titleInp.focus();
return false;
}
const estMins = Math.max(5, Math.min(480, Number(estInp.value) || 30));
const col = kind === 'todo' ? 'todos' : 'homework';
const rawDue = dueInp.value || '';
const safeDue = rawDue
? resolveHolidaySafeDueDate(rawDue, {
store,
u,
estMinutes: estMins,
excludeKey: existingTask?.id ? `${col}:${existingTask.id}` : ''
})
: { dueDate: '', shifted: false, holiday: null };
const patch = {
title: cleanTitle,
subjectId: subjSel.value || '',
dueDate: safeDue.dueDate,
...(safeDue.shifted ? { holidayShiftedFrom: rawDue } : {}),
estMinutes: estMins,
priority: normalizePriority(priSel.value, kind),
desc: descArea.value.trim()
};
if (kind === 'homework') {
patch.category = catSel.value || 'homework';
patch.status = statusVal;
patch.inProgress = statusVal === 'in_progress';
patch.completedAt = statusVal === 'done' ? (raw.completedAt || new Date().toISOString()) : '';
if (scoreValInp) {
const sv = scoreValInp.value.trim();
if (!sv) {
patch.score = null;
} else if (/^[a-f][+-]?$/i.test(sv)) {
patch.score = { kind: 'letter', letter: sv.toUpperCase() };
} else {
const num = Number(sv);
const mx = Number(scoreMaxInp?.value) || 100;
if (isFinite(num)) patch.score = { kind: 'points', value: num, max: mx };
}
}
} else {
patch.status = statusVal;
patch.done = statusVal === 'done';
patch.inProgress = statusVal === 'in_progress';
patch.completedAt = statusVal === 'done' ? (raw.completedAt || new Date().toISOString()) : '';
}
patch.attachments = attachments;
let targetId = existingTask?.id || '';
if (isNew) {
const addedRec = store.add(col, kind === 'todo'
? { ...patch, done: statusVal === 'done', status: statusVal, inProgress: statusVal === 'in_progress', createdAt: new Date().toISOString() }
: { ...patch, assignedDate: u.today(), dueTime: '', tags: [], labels: [], subtasks: [], status: statusVal, inProgress: statusVal === 'in_progress', createdAt: new Date().toISOString() }
);
targetId = addedRec?.id || '';
} else {
store.patch(col, existingTask.id, patch);
}
if (targetId && (attachments.length || prevAttachments.length)) {
syncTaskAttachmentsMeta(
{ id: targetId, kind, title: cleanTitle, subjectId: patch.subjectId || '' },
prevAttachments,
attachments,
store
);
}
if (targetId && (statusVal === 'correction' || (kind === 'homework' && patch.category === 'correction'))) {
syncCorrectionToMistakeLog({ id: targetId, ...patch, status: 'correction', category: 'correction' }, store);
}
invalidateAdaptivePlans(store);
getSync()?.now?.();
if (safeDue.shifted) {
showToast(
zh
? `已保存，截止日期已自动避开假期「${safeDue.holiday?.name || ''}」顺延至 ${safeDue.dueDate}。`
: `Saved & shifted deadline off "${safeDue.holiday?.name || 'Holiday'}" to ${safeDue.dueDate}.`,
'ok'
);
} else {
showToast(t('toast_saved'), 'ok');
}
onSaved?.();
return true;
}
});
openDialog({
title: isNew ? t('task_new') : (raw.title || t('edit')),
size: 'md',
body: grid,
actions
});
}
Object.defineProperty(__exp, "openTaskEditor", { enumerable: true, get: () => openTaskEditor });
});
__def("features/today/today-extras.js", function(__req, __exp) {
const { el } = __req("ui/dom.js");
const { icon } = __req("ui/icons.js");
const { isZh, t } = __req("core/i18n.js");
const { st } = __req("features/study/study-i18n.js");
const { getStore, getU } = __req("core/env.js");
const { showToast } = __req("ui/toast.js");
const { openDialog } = __req("ui/dialog.js");
function openEventDialog(dayKey, onSaved, existingEv = null) {
const store = getStore();
const isNew = !existingEv;
const titleInp = el('input', { type: 'text', className: 'input', autofocus: true, value: existingEv?.title || '' });
const dateInp = el('input', { type: 'date', className: 'input', value: existingEv?.date || dayKey });
const timeInp = el('input', { type: 'time', className: 'input', value: existingEv?.time || '16:00' });
const repSel = el('select', 'select',
el('option', { value: 'none', text: st('repeat_none') }),
el('option', { value: 'daily', text: st('repeat_daily') }),
el('option', { value: 'weekly', text: st('repeat_weekly') }),
el('option', { value: 'monthly', text: st('repeat_monthly') })
);
repSel.value = existingEv?.repeat || 'none';
const actions = [];
if (!isNew) {
actions.push({
label: t('delete'),
kind: 'danger',
apart: true,
onClick: () => {
store.remove('events', existingEv.id);
showToast(t('toast_deleted'), 'ok');
onSaved?.();
}
});
}
actions.push({ label: t('cancel') });
actions.push({
label: t('save'),
kind: 'primary',
submit: true,
onClick: () => {
if (!titleInp.value.trim()) {
showToast(t('task_title_req'), 'warn');
return false;
}
const patch = {
title: titleInp.value.trim(),
date: dateInp.value || dayKey,
time: timeInp.value || '',
repeat: repSel.value || 'none'
};
if (isNew) {
store.add('events', { ...patch, createdAt: new Date().toISOString() });
} else {
store.patch('events', existingEv.id, patch);
}
showToast(t('toast_saved'), 'ok');
onSaved?.();
return true;
}
});
openDialog({
title: isNew ? st('add_event') : st('event_edit'),
size: 'sm',
body: el('div', 'formgrid',
el('label', 'field field--wide', el('span', { className: 'field__label', text: t('title_label') }), titleInp),
el('label', 'field', el('span', { className: 'field__label', text: t('due_label') }), dateInp),
el('label', 'field', el('span', { className: 'field__label', text: isZh() ? '时间' : 'Time' }), timeInp),
el('label', 'field field--wide', el('span', { className: 'field__label', text: st('event_repeat') }), repSel)
),
actions
});
}
function renderMonthDrawer({ monthCursor, selectedDay, onCursor, onSelectDay }) {
const store = getStore();
const u = getU();
const todosForDay = (dk) => (typeof store.todosFor === 'function'
? store.todosFor(dk)
: store.all('todos').filter((td) => td && !td._del && !td.done && td.dueDate === dk));
const mDate = u.fromKey(monthCursor);
const yr = mDate.getFullYear();
const mo = mDate.getMonth();
const monFirst = store.settings().weekStartMonday !== false;
const keys = u.monthMatrix(yr, mo, monFirst).flat();
const navRow = el('div', 'row row--between',
el('button', {
type: 'button',
className: 'iconbtn iconbtn--bordered',
'aria-label': st('prev_month'),
onClick: () => onCursor?.(u.toKey(new Date(yr, mo - 1, 1)))
}, icon('chevronLeft', 16)),
el('strong', { text: u.monthName(yr, mo, isZh() ? 'zh' : 'en') }),
el('button', {
type: 'button',
className: 'iconbtn iconbtn--bordered',
'aria-label': st('next_month'),
onClick: () => onCursor?.(u.toKey(new Date(yr, mo + 1, 1)))
}, icon('chevronRight', 16))
);
const grid = el('div', 'monthgrid',
...keys.slice(0, 7).map((k) => el('div', {
className: 'monthgrid__hdr',
text: u.weekdayShort(k, isZh() ? 'zh' : 'en')
})),
...keys.map((key) => {
const dt = u.fromKey(key);
const inMonth = dt.getMonth() === mo;
const hasTask = store.homeworkFor(key).length > 0 || todosForDay(key).length > 0;
const hasEv = store.eventsFor(key).length > 0;
return el('button', {
type: 'button',
className: `monthgrid__cell${inMonth ? '' : ' is-out'}${key === selectedDay ? ' is-selected' : ''}`,
onClick: () => onSelectDay?.(key)
},
el('strong', { text: String(dt.getDate()) }),
(hasTask || hasEv) ? el('span', 'weekstrip__dots', hasTask ? el('span', 'weekstrip__dot') : null, hasEv ? el('span', 'weekstrip__dot') : null) : null);
})
);
return el('div', 'stack', navRow, grid);
}
Object.defineProperty(__exp, "openEventDialog", { enumerable: true, get: () => openEventDialog });
Object.defineProperty(__exp, "renderMonthDrawer", { enumerable: true, get: () => renderMonthDrawer });
});
__def("features/timetable/pdf-engine.js", function(__req, __exp) {
const { withRelayUrl } = __req("core/env.js");
let pdfLoadPromise = null;
function loadPdfJs() {
if (globalThis.pdfjsLib) return Promise.resolve(globalThis.pdfjsLib);
if (pdfLoadPromise) return pdfLoadPromise;
pdfLoadPromise = new Promise((resolve, reject) => {
const sc = document.createElement('script');
sc.src = withRelayUrl('js/vendor/pdf.min.js');
sc.async = true;
sc.onload = () => {
if (!globalThis.pdfjsLib) {
reject(new Error('PDF engine could not load'));
return;
}
globalThis.pdfjsLib.GlobalWorkerOptions.workerSrc = withRelayUrl('js/vendor/pdf.worker.js');
resolve(globalThis.pdfjsLib);
};
sc.onerror = () => reject(new Error('PDF engine could not load'));
document.head.appendChild(sc);
}).catch((err) => {
pdfLoadPromise = null;
throw err;
});
return pdfLoadPromise;
}
function checkAbort(signal) {
if (signal?.aborted) {
const err = new Error('Operation aborted');
err.name = 'AbortError';
throw err;
}
}
function computeMojibakeRatio(items) {
let total = 0;
let corrupt = 0;
for (const it of items || []) {
const s = String(it?.str ?? it?.text ?? it?.s ?? '');
for (let i = 0; i < s.length; i++) {
const code = s.charCodeAt(i);
const isBadC0 = code >= 0x00 && code <= 0x1f && code !== 0x09 && code !== 0x0a && code !== 0x0d;
const isBad = code === 0xfffd || (code >= 0xe000 && code <= 0xf8ff) || isBadC0;
if (isBad) {
corrupt++;
total++;
} else if (!/\s/.test(s[i])) {
total++;
}
}
}
return total > 0 ? corrupt / total : 0;
}
function mulMatrix(a, b) {
return [
a[0] * b[0] + a[2] * b[1],
a[1] * b[0] + a[3] * b[1],
a[0] * b[2] + a[2] * b[3],
a[1] * b[2] + a[3] * b[3],
a[0] * b[4] + a[2] * b[5] + a[4],
a[1] * b[4] + a[3] * b[5] + a[5]
];
}
function applyCtm(ctm, x, y) {
return [
ctm[0] * x + ctm[2] * y + ctm[4],
ctm[1] * x + ctm[3] * y + ctm[5]
];
}
function clampByte(n) {
return Math.max(0, Math.min(255, Math.round(n)));
}
function toHex(rgb) {
return `#${rgb.map((v) => clampByte(v).toString(16).padStart(2, '0')).join('')}`;
}
function parseRgbArgs(args) {
if (!Array.isArray(args) || !args.length) return null;
if (typeof args[0] === 'string') {
const str = args[0].trim();
const hm = str.match(/^#([0-9a-f]{6})$/i);
if (hm) {
const n = parseInt(hm[1], 16);
return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
const rm = str.match(/rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/i);
if (rm) return [clampByte(Number(rm[1])), clampByte(Number(rm[2])), clampByte(Number(rm[3]))];
return null;
}
if (args.length >= 3) {
const r = Number(args[0]);
const g = Number(args[1]);
const b = Number(args[2]);
if (!Number.isFinite(r) || !Number.isFinite(g) || !Number.isFinite(b)) return null;
const mx = Math.max(r, g, b);
const scale = mx <= 1 && (r % 1 !== 0 || g % 1 !== 0 || b % 1 !== 0 || mx === 1) ? 255 : 1;
return [clampByte(r * scale), clampByte(g * scale), clampByte(b * scale)];
}
return null;
}
function isNearWhite(rgb) {
return !rgb || (rgb[0] > 246 && rgb[1] > 246 && rgb[2] > 246);
}
function clusterCoords(coords, tol = 2.5) {
const sorted = coords.filter((n) => Number.isFinite(n)).sort((a, b) => a - b);
if (!sorted.length) return [];
const clusters = [[sorted[0]]];
for (let i = 1; i < sorted.length; i++) {
const cur = clusters[clusters.length - 1];
if (Math.abs(sorted[i] - cur[cur.length - 1]) <= tol) cur.push(sorted[i]);
else clusters.push([sorted[i]]);
}
return clusters.map((c) => c.reduce((s, v) => s + v, 0) / c.length);
}
function dedupeHSegments(segs) {
const sorted = segs.slice().sort((a, b) => a.y - b.y || a.x0 - b.x0);
const out = [];
for (const s of sorted) {
const hit = out.find((e) => Math.abs(e.y - s.y) <= 2 && s.x0 <= e.x1 + 3 && s.x1 >= e.x0 - 3);
if (hit) {
hit.y = (hit.y + s.y) / 2;
hit.x0 = Math.min(hit.x0, s.x0);
hit.x1 = Math.max(hit.x1, s.x1);
} else {
out.push({ y: s.y, x0: s.x0, x1: s.x1 });
}
}
return out;
}
function dedupeVSegments(segs) {
const sorted = segs.slice().sort((a, b) => a.x - b.x || a.y0 - b.y0);
const out = [];
for (const s of sorted) {
const hit = out.find((e) => Math.abs(e.x - s.x) <= 2 && s.y0 <= e.y1 + 3 && s.y1 >= e.y0 - 3);
if (hit) {
hit.x = (hit.x + s.x) / 2;
hit.y0 = Math.min(hit.y0, s.y0);
hit.y1 = Math.max(hit.y1, s.y1);
} else {
out.push({ x: s.x, y0: s.y0, y1: s.y1 });
}
}
return out;
}
function hasOp(OPS, key, fn) {
return OPS && OPS[key] !== undefined && fn === OPS[key];
}
async function extractVectorRules(pdfPage, viewport, pdfjsLib) {
const opList = await pdfPage.getOperatorList();
const OPS = pdfjsLib?.OPS || {};
const vpW = Number(viewport?.width) || 612;
const vpH = Number(viewport?.height) || 792;
const vpArea = Math.max(1, vpW * vpH);
const hSegmentsRaw = [];
const vSegmentsRaw = [];
const filledCellsRaw = [];
let ctm = Array.isArray(viewport?.transform) && viewport.transform.length === 6
? viewport.transform.slice()
: [1, 0, 0, -1, 0, vpH];
let fillRgb = null;
const stack = [];
let pendingSegments = [];
let pendingRects = [];
let pen = null;
let startPt = null;
const bufferSegment = (p0, p1) => {
pendingSegments.push([p0, p1]);
};
const bufferRect = (curCtm, rx, ry, rw, rh) => {
const c0 = applyCtm(curCtm, rx, ry);
const c1 = applyCtm(curCtm, rx + rw, ry);
const c2 = applyCtm(curCtm, rx + rw, ry + rh);
const c3 = applyCtm(curCtm, rx, ry + rh);
const xs = [c0[0], c1[0], c2[0], c3[0]];
const ys = [c0[1], c1[1], c2[1], c3[1]];
const x0 = Math.min(...xs);
const x1 = Math.max(...xs);
const y0 = Math.min(...ys);
const y1 = Math.max(...ys);
pendingRects.push({ x0, y0, x1, y1 });
};
const emitSeg = (p0, p1) => {
const dx = Math.abs(p1[0] - p0[0]);
const dy = Math.abs(p1[1] - p0[1]);
if (dx >= 18 && dy <= 2) {
hSegmentsRaw.push({ y: (p0[1] + p1[1]) / 2, x0: Math.min(p0[0], p1[0]), x1: Math.max(p0[0], p1[0]) });
}
if (dy >= 12 && dx <= 2) {
vSegmentsRaw.push({ x: (p0[0] + p1[0]) / 2, y0: Math.min(p0[1], p1[1]), y1: Math.max(p0[1], p1[1]) });
}
};
const flushPaint = (doStroke, doFill) => {
if (doStroke) {
for (const [p0, p1] of pendingSegments) emitSeg(p0, p1);
for (const r of pendingRects) {
const bw = r.x1 - r.x0;
const bh = r.y1 - r.y0;
if (bw >= 18 && bh <= 4.5) {
hSegmentsRaw.push({ y: (r.y0 + r.y1) / 2, x0: r.x0, x1: r.x1 });
} else if (bh >= 12 && bw <= 4.5) {
vSegmentsRaw.push({ x: (r.x0 + r.x1) / 2, y0: r.y0, y1: r.y1 });
} else if (bw >= 16 && bh >= 12 && bw * bh < vpArea * 0.85) {
emitSeg([r.x0, r.y0], [r.x1, r.y0]);
emitSeg([r.x0, r.y1], [r.x1, r.y1]);
emitSeg([r.x0, r.y0], [r.x0, r.y1]);
emitSeg([r.x1, r.y0], [r.x1, r.y1]);
}
}
}
if (doFill && fillRgb && !isNearWhite(fillRgb)) {
const hex = toHex(fillRgb);
for (const r of pendingRects) {
const bw = r.x1 - r.x0;
const bh = r.y1 - r.y0;
if (bw >= 18 && bh <= 4.5) {
hSegmentsRaw.push({ y: (r.y0 + r.y1) / 2, x0: r.x0, x1: r.x1 });
} else if (bh >= 12 && bw <= 4.5) {
vSegmentsRaw.push({ x: (r.x0 + r.x1) / 2, y0: r.y0, y1: r.y1 });
} else if (bw >= 16 && bh >= 12 && bw * bh < vpArea * 0.85) {
filledCellsRaw.push({ x0: r.x0, y0: r.y0, x1: r.x1, y1: r.y1, hex });
emitSeg([r.x0, r.y0], [r.x1, r.y0]);
emitSeg([r.x0, r.y1], [r.x1, r.y1]);
emitSeg([r.x0, r.y0], [r.x0, r.y1]);
emitSeg([r.x1, r.y0], [r.x1, r.y1]);
}
}
}
pendingSegments = [];
pendingRects = [];
pen = null;
startPt = null;
};
for (let idx = 0; idx < (opList?.fnArray?.length || 0); idx++) {
const fn = opList.fnArray[idx];
const args = opList.argsArray[idx];
if (hasOp(OPS, 'save', fn)) {
stack.push({ ctm: ctm.slice(), fillRgb: fillRgb ? fillRgb.slice() : null });
} else if (hasOp(OPS, 'restore', fn)) {
const prev = stack.pop();
if (prev) {
ctm = prev.ctm;
fillRgb = prev.fillRgb;
}
} else if (hasOp(OPS, 'transform', fn) && Array.isArray(args) && args.length >= 6) {
ctm = mulMatrix(ctm, args);
} else if (hasOp(OPS, 'setFillRGBColor', fn)) {
const rgb = parseRgbArgs(args);
if (rgb) fillRgb = rgb;
} else if (hasOp(OPS, 'setFillGray', fn) && Array.isArray(args) && args.length >= 1) {
const g = Number(args[0]);
if (Number.isFinite(g)) {
const v = clampByte(g <= 1 ? g * 255 : g);
fillRgb = [v, v, v];
}
} else if (hasOp(OPS, 'rectangle', fn) && Array.isArray(args) && args.length >= 4) {
bufferRect(ctm, args[0], args[1], args[2], args[3]);
} else if (hasOp(OPS, 'moveTo', fn) && Array.isArray(args) && args.length >= 2) {
pen = applyCtm(ctm, args[0], args[1]);
startPt = pen;
} else if (hasOp(OPS, 'lineTo', fn) && Array.isArray(args) && args.length >= 2) {
const next = applyCtm(ctm, args[0], args[1]);
if (pen) bufferSegment(pen, next);
pen = next;
} else if (hasOp(OPS, 'closePath', fn)) {
if (pen && startPt) bufferSegment(pen, startPt);
pen = startPt;
} else if (hasOp(OPS, 'constructPath', fn) && Array.isArray(args)) {
const subOps = args[0] || [];
const coords = Array.isArray(args[1]) || ArrayBuffer.isView(args[1]) ? args[1] : [];
let ci = 0;
for (let k = 0; k < subOps.length; k++) {
const sub = subOps[k];
if (hasOp(OPS, 'rectangle', sub)) {
bufferRect(ctm, coords[ci], coords[ci + 1], coords[ci + 2], coords[ci + 3]);
ci += 4;
pen = null;
startPt = null;
} else if (hasOp(OPS, 'moveTo', sub)) {
pen = applyCtm(ctm, coords[ci], coords[ci + 1]);
startPt = pen;
ci += 2;
} else if (hasOp(OPS, 'lineTo', sub)) {
const next = applyCtm(ctm, coords[ci], coords[ci + 1]);
if (pen) bufferSegment(pen, next);
pen = next;
ci += 2;
} else if (hasOp(OPS, 'curveTo', sub)) {
ci += 6;
pen = null;
} else if (hasOp(OPS, 'curveTo2', sub) || hasOp(OPS, 'curveTo3', sub)) {
ci += 4;
pen = null;
} else if (hasOp(OPS, 'closePath', sub)) {
if (pen && startPt) bufferSegment(pen, startPt);
pen = startPt;
}
}
} else if (hasOp(OPS, 'clip', fn) || hasOp(OPS, 'eoClip', fn) || hasOp(OPS, 'endPath', fn)) {
pendingSegments = [];
pendingRects = [];
pen = null;
startPt = null;
} else {
const doStroke =
hasOp(OPS, 'stroke', fn) ||
hasOp(OPS, 'closeStroke', fn) ||
hasOp(OPS, 'fillStroke', fn) ||
hasOp(OPS, 'eoFillStroke', fn) ||
hasOp(OPS, 'closeFillStroke', fn) ||
hasOp(OPS, 'closeEOFillStroke', fn);
const doFill =
hasOp(OPS, 'fill', fn) ||
hasOp(OPS, 'eoFill', fn) ||
hasOp(OPS, 'fillStroke', fn) ||
hasOp(OPS, 'eoFillStroke', fn) ||
hasOp(OPS, 'closeFillStroke', fn) ||
hasOp(OPS, 'closeEOFillStroke', fn);
if (doStroke || doFill) flushPaint(doStroke, doFill);
}
}
const hSegments = dedupeHSegments(hSegmentsRaw).filter((s) => s.y > 1 && s.y < vpH - 1);
const vSegments = dedupeVSegments(vSegmentsRaw).filter((s) => s.x > 1 && s.x < vpW - 1);
const filledCells = [];
for (const fc of filledCellsRaw) {
const dup = filledCells.some((e) => Math.abs(e.x0 - fc.x0) <= 2 && Math.abs(e.y0 - fc.y0) <= 2 && Math.abs(e.x1 - fc.x1) <= 2 && Math.abs(e.y1 - fc.y1) <= 2);
if (!dup) filledCells.push(fc);
}
return {
hLines: clusterCoords(hSegments.map((s) => s.y), 2.5),
vLines: clusterCoords(vSegments.map((s) => s.x), 2.5),
hSegments,
vSegments,
filledCells
};
}
function canvasInkRatio(canvas) {
const ctx = canvas.getContext('2d', { willReadFrequently: true });
if (!ctx || !canvas.width || !canvas.height) return 0;
const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
let ink = 0;
let sampled = 0;
for (let i = 0; i < data.length; i += 16) {
sampled++;
if (data[i] < 230 || data[i + 1] < 230 || data[i + 2] < 230) ink++;
}
return sampled ? ink / sampled : 0;
}
async function renderPageCanvas(pdfPage, maxWidth, maxScale, signal) {
checkAbort(signal);
const baseVp = pdfPage.getViewport({ scale: 1 });
const scale = Math.max(0.5, Math.min(maxScale, maxWidth / Math.max(1, baseVp.width)));
const vp = pdfPage.getViewport({ scale });
const canvas = document.createElement('canvas');
canvas.width = Math.max(1, Math.round(vp.width));
canvas.height = Math.max(1, Math.round(vp.height));
try {
const ctx = canvas.getContext('2d', { alpha: false });
ctx.fillStyle = '#ffffff';
ctx.fillRect(0, 0, canvas.width, canvas.height);
await pdfPage.render({ canvasContext: ctx, viewport: vp }).promise;
checkAbort(signal);
return canvas;
} catch (err) {
canvas.width = 0;
canvas.height = 0;
throw err;
}
}
async function readPdfDocument(file, onProgress, opts = {}) {
const signal = opts?.signal;
checkAbort(signal);
if (onProgress) onProgress({ status: 'loading pdf engine', progress: 0.1 });
const pdfjsLib = await loadPdfJs();
checkAbort(signal);
const bytes = new Uint8Array(await file.arrayBuffer());
checkAbort(signal);
const doc = await pdfjsLib.getDocument({
data: bytes,
cMapUrl: withRelayUrl('js/vendor/cmaps/'),
cMapPacked: true,
disableFontFace: true,
isEvalSupported: false
}).promise;
checkAbort(signal);
const pages = [];
const scans = [];
let preview = null;
const allocatedCanvases = [];
try {
const total = doc.numPages || 1;
for (let pageNum = 1; pageNum <= total; pageNum++) {
checkAbort(signal);
if (onProgress) {
onProgress({
status: 'reading pdf page',
progress: 0.15 + (pageNum / total) * 0.65
});
}
const pdfPage = await doc.getPage(pageNum);
checkAbort(signal);
const vp = pdfPage.getViewport({ scale: 1 });
const textContent = await pdfPage.getTextContent();
checkAbort(signal);
const styles = textContent.styles || {};
const rules = await extractVectorRules(pdfPage, vp, pdfjsLib);
checkAbort(signal);
const rawItems = textContent.items || [];
const mojibakeRatio = computeMojibakeRatio(rawItems);
const vpTr = Array.isArray(vp.transform) && vp.transform.length === 6 ? vp.transform : [1, 0, 0, -1, 0, vp.height];
const vpScale = Math.hypot(vpTr[0], vpTr[1]) || Math.hypot(vpTr[2], vpTr[3]) || 1;
const items = [];
let nonSpaceChars = 0;
for (const it of rawItems) {
const s = String(it.str || '').trim();
if (!s) continue;
nonSpaceChars += s.replace(/\s+/g, '').length;
const tr = it.transform || [10, 0, 0, 10, 0, 0];
const tx = typeof pdfjsLib.Util?.transform === 'function'
? pdfjsLib.Util.transform(vpTr, tr)
: mulMatrix(vpTr, tr);
const fontSize = Math.max(4, Math.hypot(tx[2], tx[3]) || Math.hypot(tx[0], tx[1]) || it.height || 10);
const fam = String(styles[it.fontName]?.fontFamily || it.fontName || '');
const isBold = /bold|black|heavy|semibold|demi/i.test(fam);
items.push({
s,
x: tx[4],
y: tx[5],
w: Math.max(1, (Number(it.width) || 0) * vpScale),
h: Math.max(fontSize, (Number(it.height) || 0) * vpScale),
fontSize,
isBold
});
}
const isScannedOrSparse = items.length < 6 || nonSpaceChars < 35 || mojibakeRatio > 0.18;
pages.push({
page: pageNum,
width: vp.width,
height: vp.height,
hLines: rules.hLines,
vLines: rules.vLines,
hSegments: rules.hSegments,
vSegments: rules.vSegments,
filledCells: rules.filledCells,
mojibakeRatio,
needsScanOcr: isScannedOrSparse,
items
});
if (isScannedOrSparse) {
const scanCanvas = await renderPageCanvas(pdfPage, 2200, 2.6, signal);
allocatedCanvases.push(scanCanvas);
if (canvasInkRatio(scanCanvas) > 0.002) {
scans.push({ page: pageNum, canvas: scanCanvas });
if (!preview && pageNum === 1) preview = scanCanvas;
}
} else if (pageNum === 1) {
preview = await renderPageCanvas(pdfPage, 1000, 2.0, signal);
allocatedCanvases.push(preview);
}
if (typeof pdfPage.cleanup === 'function') {
try { pdfPage.cleanup(); } catch (_) {}
}
}
} catch (err) {
for (const c of allocatedCanvases) {
try { c.width = 0; c.height = 0; } catch (_) {}
}
throw err;
} finally {
try { await doc.destroy(); } catch (_) {}
}
return {
pages,
preview: preview || document.createElement('canvas'),
scans,
pageCount: pages.length
};
}
Object.defineProperty(__exp, "extractVectorRules", { enumerable: true, get: () => extractVectorRules });
Object.defineProperty(__exp, "readPdfDocument", { enumerable: true, get: () => readPdfDocument });
Object.defineProperty(__exp, "loadPdfJs", { enumerable: true, get: () => loadPdfJs });
Object.defineProperty(__exp, "computeMojibakeRatio", { enumerable: true, get: () => computeMojibakeRatio });
});
__def("features/timetable/chroma-grid.js", function(__req, __exp) {
function deltaC(r1, g1, b1, r2, g2, b2) {
const dr = Math.abs(r1 - r2);
const dg = Math.abs(g1 - g2);
const db = Math.abs(b1 - b2);
const maxRgb = Math.max(dr, dg, db);
const dRg = Math.abs((r1 - g1) - (r2 - g2));
const dGb = Math.abs((g1 - b1) - (g2 - b2));
return maxRgb + 0.5 * (dRg + dGb);
}
function clampInt(v, lo, hi) {
return v < lo ? lo : (v > hi ? hi : v);
}
function medianByte(arr) {
if (!arr.length) return 0;
const s = arr.slice().sort((a, b) => a - b);
return s[s.length >> 1];
}
function rgbToHex(r, g, b) {
return `#${[r, g, b].map((v) => clampInt(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join('')}`;
}
function hexToRgb(hex) {
const m = String(hex || '').match(/^#([0-9a-f]{6})$/i);
if (!m) return null;
const n = parseInt(m[1], 16);
return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function sampleCellBackgroundHex(rgba, width, height, bbox) {
if (!rgba || !width || !height || !bbox) return '';
const x0 = clampInt(Math.round(bbox.x0), 0, width - 1);
const y0 = clampInt(Math.round(bbox.y0), 0, height - 1);
const x1 = clampInt(Math.round(bbox.x1), 0, width - 1);
const y1 = clampInt(Math.round(bbox.y1), 0, height - 1);
const bw = x1 - x0;
const bh = y1 - y0;
if (bw < 8 || bh < 8) return '';
const minPad = 2;
const maxPad = Math.min(6, Math.floor(Math.min(bw, bh) / 3));
const rsAll = [];
const gsAll = [];
const bsAll = [];
const rsBright = [];
const gsBright = [];
const bsBright = [];
const pushPx = (x, y) => {
const o = (y * width + x) * 4;
if ((rgba[o + 3] ?? 255) < 40) return;
const r = rgba[o];
const g = rgba[o + 1];
const b = rgba[o + 2];
rsAll.push(r);
gsAll.push(g);
bsAll.push(b);
if (r + g + b >= 180) {
rsBright.push(r);
gsBright.push(g);
bsBright.push(b);
}
};
for (let pad = minPad; pad <= maxPad; pad++) {
const lx = x0 + pad;
const rx = x1 - pad;
const ty = y0 + pad;
const by = y1 - pad;
if (lx >= rx || ty >= by) break;
const stepX = Math.max(1, Math.floor((rx - lx) / 16));
const stepY = Math.max(1, Math.floor((by - ty) / 16));
for (let x = lx; x <= rx; x += stepX) {
pushPx(x, ty);
pushPx(x, by);
}
for (let y = ty + stepY; y < by; y += stepY) {
pushPx(lx, y);
pushPx(rx, y);
}
}
if (!rsAll.length) return '';
const useBright = rsBright.length >= Math.max(4, rsAll.length * 0.35);
const rMed = medianByte(useBright ? rsBright : rsAll);
const gMed = medianByte(useBright ? gsBright : gsAll);
const bMed = medianByte(useBright ? bsBright : bsAll);
return rgbToHex(rMed, gMed, bMed);
}
function dedupeH(segs) {
const sorted = segs.slice().sort((a, b) => a.y - b.y || a.x0 - b.x0);
const out = [];
for (const s of sorted) {
const hit = out.find((e) => Math.abs(e.y - s.y) <= 3 && s.x0 <= e.x1 + 4 && s.x1 >= e.x0 - 4);
if (hit) {
hit.y = (hit.y + s.y) / 2;
hit.x0 = Math.min(hit.x0, s.x0);
hit.x1 = Math.max(hit.x1, s.x1);
} else {
out.push({ y: s.y, x0: s.x0, x1: s.x1 });
}
}
return out;
}
function dedupeV(segs) {
const sorted = segs.slice().sort((a, b) => a.x - b.x || a.y0 - b.y0);
const out = [];
for (const s of sorted) {
const hit = out.find((e) => Math.abs(e.x - s.x) <= 3 && s.y0 <= e.y1 + 4 && s.y1 >= e.y0 - 4);
if (hit) {
hit.x = (hit.x + s.x) / 2;
hit.y0 = Math.min(hit.y0, s.y0);
hit.y1 = Math.max(hit.y1, s.y1);
} else {
out.push({ x: s.x, y0: s.y0, y1: s.y1 });
}
}
return out;
}
function clusterAxis(vals, tol = 4) {
const sorted = vals.filter(Number.isFinite).sort((a, b) => a - b);
if (!sorted.length) return [];
const groups = [[sorted[0]]];
for (let i = 1; i < sorted.length; i++) {
const g = groups[groups.length - 1];
if (sorted[i] - g[g.length - 1] <= tol) g.push(sorted[i]);
else groups.push([sorted[i]]);
}
return groups.map((g) => g.reduce((s, v) => s + v, 0) / g.length);
}
function detectColoredCellGrid(rgba, width, height) {
const empty = { hSegments: [], vSegments: [], hLines: [], vLines: [], coloredCells: [] };
if (!rgba || rgba.length < width * height * 4 || width < 24 || height < 16) return empty;
const maxDim = Math.max(width, height);
const scale = Math.min(1, 480 / maxDim);
const dw = Math.max(16, Math.round(width * scale));
const dh = Math.max(12, Math.round(height * scale));
const invScale = 1 / scale;
const ds = new Uint8Array(dw * dh * 3);
for (let y = 0; y < dh; y++) {
const sy = clampInt(Math.floor(y * invScale), 0, height - 1);
for (let x = 0; x < dw; x++) {
const sx = clampInt(Math.floor(x * invScale), 0, width - 1);
const so = (sy * width + sx) * 4;
const doff = (y * dw + x) * 3;
ds[doff] = rgba[so];
ds[doff + 1] = rgba[so + 1];
ds[doff + 2] = rgba[so + 2];
}
}
const hEdge = new Uint8Array(dw * dh);
const vEdge = new Uint8Array(dw * dh);
let edgeCount = 0;
let interiorPixels = 0;
for (let y = 2; y < dh - 2; y++) {
for (let x = 2; x < dw - 2; x++) {
interiorPixels++;
const p = y * dw + x;
const up = ((y - 2) * dw + x) * 3;
const dn = ((y + 2) * dw + x) * 3;
const lf = (y * dw + (x - 2)) * 3;
const rt = (y * dw + (x + 2)) * 3;
const dcV = deltaC(ds[up], ds[up + 1], ds[up + 2], ds[dn], ds[dn + 1], ds[dn + 2]);
const dcH = deltaC(ds[lf], ds[lf + 1], ds[lf + 2], ds[rt], ds[rt + 1], ds[rt + 2]);
if (dcV >= 20) hEdge[p] = 1;
if (dcH >= 20) vEdge[p] = 1;
if (dcV >= 20 || dcH >= 20) edgeCount++;
}
}
if (!interiorPixels || edgeCount / interiorPixels > 0.25) return empty;
const minHRun = Math.max(12, Math.round(dw * 0.05));
const minVRun = Math.max(10, Math.round(dh * 0.04));
const rawH = [];
const rawV = [];
for (let y = 2; y < dh - 2; y++) {
let start = -1;
let gap = 0;
for (let x = 2; x < dw - 2; x++) {
if (hEdge[y * dw + x]) {
if (start < 0) start = x;
gap = 0;
} else if (start >= 0) {
if (++gap > 2) {
const end = x - gap;
if (end - start + 1 >= minHRun) {
rawH.push({ y: y * invScale, x0: start * invScale, x1: (end + 1) * invScale });
}
start = -1;
gap = 0;
}
}
}
if (start >= 0) {
const end = dw - 3 - gap;
if (end - start + 1 >= minHRun) {
rawH.push({ y: y * invScale, x0: start * invScale, x1: (end + 1) * invScale });
}
}
}
for (let x = 2; x < dw - 2; x++) {
let start = -1;
let gap = 0;
for (let y = 2; y < dh - 2; y++) {
if (vEdge[y * dw + x]) {
if (start < 0) start = y;
gap = 0;
} else if (start >= 0) {
if (++gap > 2) {
const end = y - gap;
if (end - start + 1 >= minVRun) {
rawV.push({ x: x * invScale, y0: start * invScale, y1: (end + 1) * invScale });
}
start = -1;
gap = 0;
}
}
}
if (start >= 0) {
const end = dh - 3 - gap;
if (end - start + 1 >= minVRun) {
rawV.push({ x: x * invScale, y0: start * invScale, y1: (end + 1) * invScale });
}
}
}
let hSegments = dedupeH(rawH);
let vSegments = dedupeV(rawV);
const coloredCells = [];
if (hSegments.length >= 2 && vSegments.length >= 2) {
const bgR = [];
const bgG = [];
const bgB = [];
for (let x = 0; x < dw; x += 2) {
for (const y of [0, dh - 1]) {
const o = (y * dw + x) * 3;
bgR.push(ds[o]);
bgG.push(ds[o + 1]);
bgB.push(ds[o + 2]);
}
}
for (let y = 1; y < dh - 1; y += 2) {
for (const x of [0, dw - 1]) {
const o = (y * dw + x) * 3;
bgR.push(ds[o]);
bgG.push(ds[o + 1]);
bgB.push(ds[o + 2]);
}
}
const baseR = medianByte(bgR);
const baseG = medianByte(bgG);
const baseB = medianByte(bgB);
const fg = new Uint8Array(dw * dh);
for (let y = 1; y < dh - 1; y++) {
for (let x = 1; x < dw - 1; x++) {
const p = y * dw + x;
if (hEdge[p] || vEdge[p]) continue;
const o = p * 3;
if (deltaC(ds[o], ds[o + 1], ds[o + 2], baseR, baseG, baseB) >= 16) {
fg[p] = 1;
}
}
}
const visited = new Uint8Array(dw * dh);
const queue = new Int32Array(dw * dh);
const origAreaLimit = width * height * 0.75;
for (let p = 0; p < dw * dh; p++) {
if (!fg[p] || visited[p]) continue;
let head = 0;
let tail = 0;
queue[tail++] = p;
visited[p] = 1;
let minBx = dw;
let maxBx = 0;
let minBy = dh;
let maxBy = 0;
let area = 0;
while (head < tail) {
const cur = queue[head++];
const cy = Math.floor(cur / dw);
const cx = cur - cy * dw;
area++;
if (cx < minBx) minBx = cx;
if (cx > maxBx) maxBx = cx;
if (cy < minBy) minBy = cy;
if (cy > maxBy) maxBy = cy;
if (cx > 0) {
const np = cur - 1;
if (fg[np] && !visited[np]) { visited[np] = 1; queue[tail++] = np; }
}
if (cx + 1 < dw) {
const np = cur + 1;
if (fg[np] && !visited[np]) { visited[np] = 1; queue[tail++] = np; }
}
if (cy > 0) {
const np = cur - dw;
if (fg[np] && !visited[np]) { visited[np] = 1; queue[tail++] = np; }
}
if (cy + 1 < dh) {
const np = cur + dw;
if (fg[np] && !visited[np]) { visited[np] = 1; queue[tail++] = np; }
}
}
const dBoxW = maxBx - minBx + 1;
const dBoxH = maxBy - minBy + 1;
if (dBoxW < 6 || dBoxH < 5) continue;
if (area / (dBoxW * dBoxH) < 0.50) continue;
const x0 = clampInt(Math.round((minBx - 1) * invScale), 0, width - 1);
const y0 = clampInt(Math.round((minBy - 1) * invScale), 0, height - 1);
const x1 = clampInt(Math.round((maxBx + 2) * invScale), 0, width);
const y1 = clampInt(Math.round((maxBy + 2) * invScale), 0, height);
const bw = x1 - x0;
const bh = y1 - y0;
if (bw < 24 || bh < 16 || bw * bh >= origAreaLimit) continue;
const hex = sampleCellBackgroundHex(rgba, width, height, { x0, y0, x1, y1 });
const rgb = hexToRgb(hex);
if (!rgb || deltaC(rgb[0], rgb[1], rgb[2], baseR, baseG, baseB) < 16) continue;
coloredCells.push({ x0, y0, x1, y1, hex });
hSegments.push({ y: y0, x0, x1 }, { y: y1, x0, x1 });
vSegments.push({ x: x0, y0, y1 }, { x: x1, y0, y1 });
}
hSegments = dedupeH(hSegments);
vSegments = dedupeV(vSegments);
}
return {
hSegments,
vSegments,
hLines: clusterAxis(hSegments.map((s) => s.y), 4),
vLines: clusterAxis(vSegments.map((s) => s.x), 4),
coloredCells
};
}
Object.defineProperty(__exp, "sampleCellBackgroundHex", { enumerable: true, get: () => sampleCellBackgroundHex });
Object.defineProperty(__exp, "detectColoredCellGrid", { enumerable: true, get: () => detectColoredCellGrid });
});
__def("features/timetable/layout-parser.js", function(__req, __exp) {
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
function normalizeText(raw) {
return String(raw ?? '')
.replace(/\u00a0/g, ' ')
.replace(/\s+/g, ' ')
.replace(/([\u4e00-\u9fa5])\s+(?=[\u4e00-\u9fa5\d])/g, '$1')
.replace(/\s*([（(])\s*/g, ' $1')
.replace(/\s*([）)])\s*/g, '$1 ')
.replace(/\s*([，,、])\s*/g, '$1 ')
.trim();
}
function dayOf(raw) {
const s = normalizeText(raw).replace(/\s+/g, '');
for (const [re, idx] of DAY_PATTERNS) {
if (re.test(s)) return idx;
}
return -1;
}
function parseTimeRange(raw) {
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
function extractWeek(raw) {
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
function extractRoom(raw) {
const s = normalizeText(raw);
if (!s) return null;
const atMatch = s.match(/^(.*?)\s+@([A-Za-z0-9\u4e00-\u9fa5][A-Za-z0-9\u4e00-\u9fa5\- .]{0,18})$/);
if (atMatch && !COURSE_CODE_NOISE_RE.test(atMatch[2].trim())) {
return { room: atMatch[2].trim(), rest: atMatch[1].trim() };
}
const parenMatch = s.match(/^(.*?)\s*[(\[（【]([^()\[\]（）【】]{1,22})[)\]）】]\s*$/);
if (parenMatch) {
const inner = parenMatch[2].trim();
if (!COURSE_CODE_NOISE_RE.test(inner) && /^(?:A|B|Odd|Even|单|双)$/i.test(inner) === false) {
if (EXPLICIT_ROOM_EN_RE.test(inner) || EXPLICIT_ROOM_ZH_RE.test(inner) || COMPACT_ROOM_RE.test(inner) || /^\d{3,4}[A-Za-z]?$/.test(inner)) {
return { room: inner.replace(/^(?:教室|Room|Rm\.?)[：:\s]+/i, '').trim(), rest: parenMatch[1].trim() };
}
}
}
const zhMatch = s.match(EXPLICIT_ROOM_ZH_RE);
if (zhMatch) {
const rm = zhMatch[0].replace(/^(?:教室|实验室|机房|地点|课室)[：:\s]+/, '').trim();
const rest = normalizeText(s.replace(zhMatch[0], ' '));
return { room: rm, rest };
}
if (CAMPUS_ROOM_RE.test(s)) {
return { room: s, rest: '' };
}
const enMatch = s.match(EXPLICIT_ROOM_EN_RE);
if (enMatch && /\S/.test(enMatch[0])) {
const rm = enMatch[0].replace(/^(?:Room|Classroom)[：:\s]+/i, '').trim();
const rest = normalizeText(s.replace(enMatch[0], ' '));
return { room: rm, rest };
}
if (COMPACT_ROOM_RE.test(s)) {
return { room: s.replace(/^#/, ''), rest: '' };
}
const tokens = s.split(/\s+/);
if (tokens.length >= 2) {
const tail = tokens[tokens.length - 1];
if (COMPACT_ROOM_RE.test(tail)) {
return { room: tail.replace(/^#/, ''), rest: tokens.slice(0, -1).join(' ') };
}
}
return null;
}
function extractTeacher(raw, knownSubjects, opts = {}) {
const s = normalizeText(raw);
if (!s || s.length > 44) return null;
if (knownSubjects && knownSubjects.has(s.toLowerCase())) return null;
const inlineEn = s.match(/^(.*?)\s+((?:mr|mrs|ms|miss|mx|dr|prof|coach|teacher)\.?\s+[A-Za-z][A-Za-z.'\- ]{0,24})$/i);
if (inlineEn) {
return { teacher: inlineEn[2].trim(), rest: inlineEn[1].trim() };
}
if (TEACHER_EN_TITLE_RE.test(` ${s}`)) {
return { teacher: s, rest: '' };
}
if (TEACHER_ZH_SUFFIX_RE.test(s) && s.length <= 8) {
return { teacher: s, rest: '' };
}
const inlineZh = s.match(/^(.*?)\s+([\u4e00-\u9fa5]{1,3}(?:老师|教师|教授|先生|女士))$/);
if (inlineZh) {
return { teacher: inlineZh[2].trim(), rest: inlineZh[1].trim() };
}
if (/^[\u4e00-\u9fa5]{2,3}$/.test(s) && COMMON_ZH_SURNAMES.includes(s[0])) {
return { teacher: s, rest: '' };
}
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
if ((/^[a-z]{2,4}\s+\d{2,4}\b/i.test(cur) || Boolean(extractRoom(cur))) && ROOM_CONT_RE.test(next)) {
cur = `${cur} ${next}`;
i++;
} else if (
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
if (ls.teacher && ls.teacher.length >= 4) {
const tcLow = ls.teacher.toLowerCase();
const hits = fullTeachers.filter((t) => t.toLowerCase().startsWith(tcLow) && t.length > ls.teacher.length);
if (hits.length === 1) ls.teacher = hits[0];
}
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
let dayCols = topDays;
if (dayCols.length < 3) {
dayCols = [0, 1, 2, 3, 4].map((d) => ({ day: d, x: minX + spanW * ((d + 0.5) / 5), guess: true }));
}
const headerY = dayCols[0]?.y ?? (minY + spanH * 0.14);
const defaultRoom = detectHeaderRoom(items, headerY);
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
function parsePages(pages, opts = {}) {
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
function parseText(rawText, opts = {}) {
const text = String(rawText || '');
const lines = text.split(/\r?\n/).filter((l) => l.trim());
if (!lines.length) return Object.assign([], { periods: [], meta: { defaultRoom: '', daysDetected: 0, periodCount: 0, transposed: false } });
const knownSubjectSet = buildKnownSubjectSet(opts.knownSubjects);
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
const parsed = lines.map((ln) => parseLineEntry(ln, knownSubjectSet)).filter((r) => r && (r.subject || r.room || r.teacher));
return Object.assign(parsed, {
periods: [],
meta: { defaultRoom: '', daysDetected: new Set(parsed.map((x) => x.day)).size, periodCount: Math.max(0, ...parsed.map((x) => x.periodIndex || 0)), transposed: false }
});
}
Object.defineProperty(__exp, "normalizeText", { enumerable: true, get: () => normalizeText });
Object.defineProperty(__exp, "dayOf", { enumerable: true, get: () => dayOf });
Object.defineProperty(__exp, "parseTimeRange", { enumerable: true, get: () => parseTimeRange });
Object.defineProperty(__exp, "extractWeek", { enumerable: true, get: () => extractWeek });
Object.defineProperty(__exp, "extractRoom", { enumerable: true, get: () => extractRoom });
Object.defineProperty(__exp, "extractTeacher", { enumerable: true, get: () => extractTeacher });
Object.defineProperty(__exp, "parsePages", { enumerable: true, get: () => parsePages });
Object.defineProperty(__exp, "parseText", { enumerable: true, get: () => parseText });
});
__def("features/timetable/ocr-backend.js", function(__req, __exp) {
const { withRelayUrl } = __req("core/env.js");
const BANNED_MODEL_RE = /(?:SLANeXt|PP-DocLayout-V3)/i;
function validateOcrManifest(manifest) {
if (!manifest || typeof manifest !== 'object') {
return { ok: false, reason: 'Manifest must be an object' };
}
const req = ['backend', 'format', 'sha256', 'detOpType', 'recOpType'];
for (const field of req) {
if (!String(manifest[field] || '').trim()) {
return { ok: false, reason: `Missing required manifest field: ${field}` };
}
}
const blob = JSON.stringify(manifest);
if (BANNED_MODEL_RE.test(blob)) {
return { ok: false, reason: 'Banned heavy layout model detected in OCR manifest' };
}
const format = String(manifest.format || '').toLowerCase();
const detPrec = String(manifest.detPrecision || format).toLowerCase();
const recPrec = String(manifest.recPrecision || format).toLowerCase();
const provider = String(manifest.executionProvider || 'wasm').toLowerCase();
const detOp = String(manifest.detOpType || '');
const recOp = String(manifest.recOpType || '');
if (provider !== 'webgpu' && (format === 'fp16' || detPrec === 'fp16' || recPrec === 'fp16' || /fp16/i.test(detOp))) {
return { ok: false, reason: 'FP16 Conv/weights are forbidden on CPU/WASM ORT' };
}
const lang = String(manifest.lang || '').toLowerCase();
const isCjkCtc =
String(manifest.recType || '').toLowerCase() === 'ctc' ||
/ctc/i.test(recOp) ||
/(?:zh|chi|cjk)/.test(lang);
if (isCjkCtc && (format === 'ptq-int8' || recPrec === 'ptq-int8')) {
return { ok: false, reason: 'Naive PTQ INT8 is forbidden for CJK CTC recognition (use qat-int8 or fp32)' };
}
if (format !== 'qat-int8' && format !== 'fp32') {
return { ok: false, reason: `Unsupported OCR precision format: ${manifest.format}` };
}
return { ok: true, manifest };
}
function resolveTesseractLang(opts = {}) {
const explicit = String(opts?.lang || '').toLowerCase();
const docLang = String(globalThis.document?.documentElement?.lang || '').toLowerCase();
if (opts?.preferCjk || explicit.startsWith('zh') || explicit.startsWith('chi') || (!explicit && docLang.startsWith('zh'))) {
return 'chi_sim+eng';
}
return 'eng+chi_sim';
}
function createTesseractWasmBackend(opts = {}) {
const lang = resolveTesseractLang(opts);
return {
id: 'tesseract-wasm',
available: true,
lang,
reason: 'bundled-offline'
};
}
async function createPpOcrBackend(opts = {}) {
const manifestUrl = withRelayUrl('js/vendor/ppocr/manifest.json');
if (typeof globalThis.fetch !== 'function' || opts?.disablePpOcr) {
return { id: 'ppocr-onnx', available: false, reason: 'ppocr-unavailable' };
}
try {
const res = await globalThis.fetch(manifestUrl, {
cache: 'no-store',
signal: opts?.signal
});
if (!res?.ok) {
return { id: 'ppocr-onnx', available: false, reason: `ppocr-manifest-http-${res?.status || 0}` };
}
const manifest = await res.json();
const check = validateOcrManifest(manifest);
if (!check.ok) {
return { id: 'ppocr-onnx', available: false, reason: check.reason };
}
return {
id: 'ppocr-onnx',
available: Boolean(globalThis.ort),
manifest: check.manifest,
reason: globalThis.ort ? 'ready' : 'onnxruntime-not-loaded'
};
} catch (err) {
if (err?.name === 'AbortError') throw err;
return { id: 'ppocr-onnx', available: false, reason: 'ppocr-not-installed' };
}
}
async function createTauriNativeOcrBackend() {
const invoke = globalThis.__TAURI__?.core?.invoke || globalThis.__TAURI__?.invoke;
if (typeof invoke !== 'function') {
return { id: 'tauri-native', available: false, reason: 'not-tauri' };
}
try {
const ok = await invoke('ocr_capabilities');
if (ok && ok.available) {
return { id: 'tauri-native', available: true, invoke };
}
} catch (_) {}
return { id: 'tauri-native', available: false, reason: 'native-ocr-unavailable' };
}
async function resolveOcrBackend(opts = {}) {
if (opts?.signal?.aborted) {
const err = new Error('Operation aborted');
err.name = 'AbortError';
throw err;
}
const native = await createTauriNativeOcrBackend();
if (native.available) return native;
if (opts?.probePpOcr && typeof globalThis.location?.origin === 'string' && /^https?:|^tauri:|^file:/i.test(globalThis.location.origin)) {
const ppocr = await createPpOcrBackend(opts);
if (ppocr.available) return ppocr;
}
return createTesseractWasmBackend(opts);
}
Object.defineProperty(__exp, "createPpOcrBackend", { enumerable: true, get: () => createPpOcrBackend });
Object.defineProperty(__exp, "createTauriNativeOcrBackend", { enumerable: true, get: () => createTauriNativeOcrBackend });
Object.defineProperty(__exp, "resolveOcrBackend", { enumerable: true, get: () => resolveOcrBackend });
Object.defineProperty(__exp, "validateOcrManifest", { enumerable: true, get: () => validateOcrManifest });
Object.defineProperty(__exp, "resolveTesseractLang", { enumerable: true, get: () => resolveTesseractLang });
Object.defineProperty(__exp, "createTesseractWasmBackend", { enumerable: true, get: () => createTesseractWasmBackend });
});
__def("features/timetable/wasm-cleaner.js", function(__req, __exp) {
const { withRelayUrl } = __req("core/env.js");
let exp = null;
let loadPromise = null;
let wasmReady = false;
let wasmSimd = false;
function hasSimd() {
try {
return typeof WebAssembly === 'object' && WebAssembly.validate(new Uint8Array([
0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123,
3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0, 253, 15, 253, 98, 11
]));
} catch (_) {
return false;
}
}
function getWasmCleanerState() {
return { ready: wasmReady, simd: wasmSimd };
}
function loadWasmCleaner() {
if (loadPromise) return loadPromise;
if (typeof WebAssembly !== 'object' || typeof globalThis.fetch !== 'function') {
return (loadPromise = Promise.resolve(false));
}
const simd = hasSimd();
const rel = simd ? 'wasm/sp_core.simd.wasm' : 'wasm/sp_core.wasm';
const ver = globalThis.APP_BUILD ? `?v=${encodeURIComponent(globalThis.APP_BUILD)}` : '';
const url = withRelayUrl(rel + ver);
const imports = { env: { sin: Math.sin, cos: Math.cos } };
loadPromise = globalThis.fetch(url)
.then((r) => {
if (!r.ok) throw new Error(`wasm ${r.status}`);
return r.arrayBuffer().then((b) => WebAssembly.instantiate(b, imports));
})
.then((m) => {
exp = m.instance.exports;
wasmReady = Boolean(exp && exp.alloc && exp.reset && exp.prepare);
wasmSimd = wasmReady && simd;
return wasmReady;
})
.catch(() => {
exp = null;
wasmReady = false;
wasmSimd = false;
return false;
});
return loadPromise;
}
async function prepareTimetableCanvas(imageData) {
if (!imageData || !imageData.data || !imageData.width || !imageData.height) {
return { usedWasm: false, inverted: 0, skewDeg: 0 };
}
const ok = wasmReady || await loadWasmCleaner();
if (!ok || !exp) {
return { usedWasm: false, inverted: 0, skewDeg: 0 };
}
try {
exp.reset();
const len = imageData.data.length;
const ptr = exp.alloc(len);
if (!ptr) return { usedWasm: false, inverted: 0, skewDeg: 0 };
new Uint8Array(exp.memory.buffer, ptr, len).set(imageData.data);
const inverted = exp.prepare(ptr, imageData.width, imageData.height) || 0;
imageData.data.set(new Uint8Array(exp.memory.buffer, ptr, len));
let skewDeg = 0;
if (typeof exp.deskew === 'function') {
exp.reset();
const ptr2 = exp.alloc(len);
if (ptr2) {
new Uint8Array(exp.memory.buffer, ptr2, len).set(imageData.data);
skewDeg = Number(exp.deskew(ptr2, imageData.width, imageData.height)) || 0;
}
}
exp.reset();
return { usedWasm: true, inverted, skewDeg };
} catch (_) {
try { exp.reset(); } catch (_2) {}
return { usedWasm: false, inverted: 0, skewDeg: 0 };
}
}
Object.defineProperty(__exp, "prepareTimetableCanvas", { enumerable: true, get: () => prepareTimetableCanvas });
Object.defineProperty(__exp, "getWasmCleanerState", { enumerable: true, get: () => getWasmCleanerState });
Object.defineProperty(__exp, "loadWasmCleaner", { enumerable: true, get: () => loadWasmCleaner });
});
__def("features/timetable/ocr-engine.js", function(__req, __exp) {
const { withRelayUrl } = __req("core/env.js");
const { detectColoredCellGrid } = __req("features/timetable/chroma-grid.js");
const { dayOf, parsePages } = __req("features/timetable/layout-parser.js");
const { resolveTesseractLang } = __req("features/timetable/ocr-backend.js");
const { prepareTimetableCanvas } = __req("features/timetable/wasm-cleaner.js");
let workerPromise = null;
let workerLang = '';
let idleTimer = null;
function checkAbort(signal) {
if (signal?.aborted) {
const err = new Error('Operation aborted');
err.name = 'AbortError';
throw err;
}
}
function zeroCanvas(c) {
if (!c) return;
try {
c.width = 0;
c.height = 0;
} catch (_) {}
}
function createCanvas(w, h) {
const c = document.createElement('canvas');
c.width = Math.max(1, Math.round(w));
c.height = Math.max(1, Math.round(h));
return c;
}
function releaseWorkerLater() {
if (idleTimer) clearTimeout(idleTimer);
idleTimer = setTimeout(() => {
idleTimer = null;
closeOcrWorker();
}, 60000);
}
function closeOcrWorker() {
if (idleTimer) {
clearTimeout(idleTimer);
idleTimer = null;
}
const p = workerPromise;
workerPromise = null;
workerLang = '';
return p ? p.then((w) => w.terminate(), () => {}) : Promise.resolve();
}
async function loadOcrWorker(onProgress, opts = {}) {
checkAbort(opts?.signal);
const requestedLang = resolveTesseractLang(opts);
if (workerPromise && workerLang === requestedLang) return workerPromise;
if (workerPromise && workerLang !== requestedLang) {
await closeOcrWorker();
}
workerLang = requestedLang;
workerPromise = new Promise((resolve, reject) => {
if (globalThis.Tesseract) {
resolve(globalThis.Tesseract);
return;
}
const sc = document.createElement('script');
sc.src = withRelayUrl('js/vendor/tesseract/tesseract.min.js');
sc.async = true;
sc.onload = () => {
if (globalThis.Tesseract) resolve(globalThis.Tesseract);
else reject(new Error('The offline recognition engine could not load.'));
};
sc.onerror = () => reject(new Error('The offline recognition engine could not load.'));
document.head.appendChild(sc);
}).then((Tesseract) => {
checkAbort(opts?.signal);
const base = new URL('js/vendor/tesseract/', document.baseURI).href;
return Tesseract.createWorker(requestedLang, 1, {
workerPath: `${base}worker.min.js`,
corePath: `${base}tesseract-core-lstm.wasm.js`,
langPath: `${base}lang`,
workerBlobURL: false,
cacheMethod: 'none',
gzip: true,
logger: (msg) => {
if (onProgress) onProgress(msg);
}
});
}).catch((err) => {
workerPromise = null;
workerLang = '';
throw err;
});
return workerPromise;
}
function decodeImageFile(file) {
if (typeof globalThis.createImageBitmap === 'function') {
return globalThis.createImageBitmap(file, { imageOrientation: 'from-image' })
.catch(() => globalThis.createImageBitmap(file));
}
return new Promise((resolve, reject) => {
const url = URL.createObjectURL(file);
const img = new Image();
img.onload = () => {
URL.revokeObjectURL(url);
resolve(img);
};
img.onerror = () => {
URL.revokeObjectURL(url);
reject(new Error('This image could not be opened.'));
};
img.src = url;
});
}
function normalizeImagePixels(rgba, w, h) {
const n = w * h;
const gray = new Float32Array(n);
let mean = 0;
let darkBg = 0;
for (let p = 0, i = 0; p < n; p++, i += 4) {
const g = rgba[i] * 0.299 + rgba[i + 1] * 0.587 + rgba[i + 2] * 0.114;
gray[p] = g;
mean += g;
if (g < 112) darkBg++;
}
mean /= Math.max(1, n);
if (mean < 118 && darkBg / Math.max(1, n) > 0.56) {
for (let p = 0; p < n; p++) gray[p] = 255 - gray[p];
}
const iw = w + 1;
const integ = new Float64Array(iw * (h + 1));
for (let y = 0; y < h; y++) {
let rowSum = 0;
const rowOff = (y + 1) * iw;
const prevOff = y * iw;
const gOff = y * w;
for (let x = 0; x < w; x++) {
rowSum += gray[gOff + x];
integ[rowOff + x + 1] = integ[prevOff + x + 1] + rowSum;
}
}
const rad = Math.max(16, Math.min(44, Math.round(Math.min(w, h) * 0.026)));
const norm = new Float32Array(n);
for (let y = 0; y < h; y++) {
const y0 = Math.max(0, y - rad);
const y1 = Math.min(h, y + rad + 1);
const off0 = y0 * iw;
const off1 = y1 * iw;
const dy = y1 - y0;
const rowOff = y * w;
for (let x = 0; x < w; x++) {
const x0 = Math.max(0, x - rad);
const x1 = Math.min(w, x + rad + 1);
const localMean = (integ[off1 + x1] - integ[off0 + x1] - integ[off1 + x0] + integ[off0 + x0]) / ((x1 - x0) * dy);
let val = (gray[rowOff + x] / Math.max(28, localMean)) * 246;
val = val >= 232 ? 255 : Math.max(0, Math.min(255, (val - 188) * 1.48 + 205));
norm[rowOff + x] = val;
}
}
for (let y = 0; y < h; y++) {
const row = y * w;
const up = Math.max(0, y - 1) * w;
const dn = Math.min(h - 1, y + 1) * w;
for (let x = 0; x < w; x++) {
const idx = row + x;
const v0 = norm[idx];
let v = v0;
if (v0 < 248 && x > 0 && x < w - 1) {
const blur = (norm[up + x] + norm[dn + x] + norm[idx - 1] + norm[idx + 1] + v0 * 4) * 0.125;
v = Math.max(0, Math.min(255, v0 + (v0 - blur) * 0.55));
}
const o = idx * 4;
rgba[o] = v;
rgba[o + 1] = v;
rgba[o + 2] = v;
rgba[o + 3] = 255;
}
}
}
function estimateDeskewAngle(canvas) {
const sw = Math.min(360, canvas.width);
const scale = sw / Math.max(1, canvas.width);
const sh = Math.max(32, Math.round(canvas.height * scale));
const tmp = createCanvas(sw, sh);
const ctx = tmp.getContext('2d', { willReadFrequently: true });
ctx.fillStyle = '#ffffff';
ctx.fillRect(0, 0, sw, sh);
ctx.drawImage(canvas, 0, 0, sw, sh);
const data = ctx.getImageData(0, 0, sw, sh).data;
const darkPts = [];
for (let y = Math.floor(sh * 0.06); y < sh * 0.94; y += 2) {
for (let x = Math.floor(sw * 0.06); x < sw * 0.94; x += 2) {
if (data[(y * sw + x) * 4] < 165) {
darkPts.push(x - sw * 0.5, y - sh * 0.5);
}
}
}
if (darkPts.length < 150) return 0;
const bins = new Int32Array(sh + 8);
const scoreAngle = (deg) => {
bins.fill(0);
const rad = (deg * Math.PI) / 180;
const s = Math.sin(rad);
const co = Math.cos(rad);
const half = sh * 0.5;
for (let i = 0; i < darkPts.length; i += 2) {
const ry = Math.round(darkPts[i] * s + darkPts[i + 1] * co + half);
if (ry >= 0 && ry < sh) bins[ry]++;
}
let energy = 0;
for (let j = 0; j < sh; j++) energy += bins[j] * bins[j];
return energy;
};
try {
const zeroScore = scoreAngle(0);
let bestDeg = 0;
let bestScore = zeroScore;
for (let d = -5.0; d <= 5.001; d += 0.75) {
const sc = scoreAngle(d);
if (sc > bestScore) {
bestScore = sc;
bestDeg = d;
}
}
for (let f = bestDeg - 0.5; f <= bestDeg + 0.501; f += 0.25) {
const sf = scoreAngle(f);
if (sf > bestScore) {
bestScore = sf;
bestDeg = f;
}
}
return Math.abs(bestDeg) >= 0.45 && bestScore > zeroScore * 1.06 ? bestDeg : 0;
} finally {
zeroCanvas(tmp);
}
}
function rotatePoint(x, y, deg, cx, cy, ncx, ncy) {
const rad = (deg * Math.PI) / 180;
const dx = x - cx;
const dy = y - cy;
const cs = Math.cos(rad);
const sn = Math.sin(rad);
return [ncx + dx * cs - dy * sn, ncy + dx * sn + dy * cs];
}
function transformChromaGrid(grid, deg, oldW, oldH, newW, newH) {
if (!grid || !deg) return grid;
const cx = oldW * 0.5;
const cy = oldH * 0.5;
const ncx = newW * 0.5;
const ncy = newH * 0.5;
const coloredCells = (grid.coloredCells || []).map((c) => {
const p0 = rotatePoint(c.x0, c.y0, deg, cx, cy, ncx, ncy);
const p1 = rotatePoint(c.x1, c.y1, deg, cx, cy, ncx, ncy);
return {
x0: Math.min(p0[0], p1[0]),
y0: Math.min(p0[1], p1[1]),
x1: Math.max(p0[0], p1[0]),
y1: Math.max(p0[1], p1[1]),
hex: c.hex
};
});
const isOrtho = Math.abs(deg) % 180 === 90;
const hSegments = isOrtho
? (grid.vSegments || []).map((s) => {
const p0 = rotatePoint(s.x, s.y0, deg, cx, cy, ncx, ncy);
const p1 = rotatePoint(s.x, s.y1, deg, cx, cy, ncx, ncy);
return { y: (p0[1] + p1[1]) * 0.5, x0: Math.min(p0[0], p1[0]), x1: Math.max(p0[0], p1[0]) };
})
: (grid.hSegments || []).map((s) => {
const p0 = rotatePoint(s.x0, s.y, deg, cx, cy, ncx, ncy);
const p1 = rotatePoint(s.x1, s.y, deg, cx, cy, ncx, ncy);
return { y: (p0[1] + p1[1]) * 0.5, x0: Math.min(p0[0], p1[0]), x1: Math.max(p0[0], p1[0]) };
});
const vSegments = isOrtho
? (grid.hSegments || []).map((s) => {
const p0 = rotatePoint(s.x0, s.y, deg, cx, cy, ncx, ncy);
const p1 = rotatePoint(s.x1, s.y, deg, cx, cy, ncx, ncy);
return { x: (p0[0] + p1[0]) * 0.5, y0: Math.min(p0[1], p1[1]), y1: Math.max(p0[1], p1[1]) };
})
: (grid.vSegments || []).map((s) => {
const p0 = rotatePoint(s.x, s.y0, deg, cx, cy, ncx, ncy);
const p1 = rotatePoint(s.x, s.y1, deg, cx, cy, ncx, ncy);
return { x: (p0[0] + p1[0]) * 0.5, y0: Math.min(p0[1], p1[1]), y1: Math.max(p0[1], p1[1]) };
});
return {
hSegments,
vSegments,
hLines: hSegments.map((s) => s.y).sort((a, b) => a - b),
vLines: vSegments.map((s) => s.x).sort((a, b) => a - b),
coloredCells
};
}
function preprocessCanvas(source) {
const sw = source.width || source.naturalWidth;
const sh = source.height || source.naturalHeight;
if (!sw || !sh) throw new Error('The image is empty.');
let scale = Math.min(2400 / Math.max(sw, sh), Math.sqrt(5000000 / (sw * sh)), 2200 / Math.min(sw, sh));
scale = Math.max(0.25, Math.min(2.5, scale));
const w = Math.round(sw * scale);
const h = Math.round(sh * scale);
const c = createCanvas(w, h);
const ctx = c.getContext('2d', { willReadFrequently: true });
ctx.fillStyle = '#ffffff';
ctx.fillRect(0, 0, w, h);
ctx.imageSmoothingEnabled = true;
ctx.imageSmoothingQuality = 'high';
ctx.drawImage(source, 0, 0, w, h);
const img = ctx.getImageData(0, 0, w, h);
const chromaGrid = detectColoredCellGrid(img.data, w, h);
normalizeImagePixels(img.data, w, h);
ctx.putImageData(img, 0, 0);
if (typeof source.close === 'function') source.close();
const deg = estimateDeskewAngle(c);
if (!deg) {
c.__chromaGrid = chromaGrid;
return c;
}
const out = createCanvas(c.width, c.height);
const octx = out.getContext('2d', { willReadFrequently: true });
octx.fillStyle = '#ffffff';
octx.fillRect(0, 0, out.width, out.height);
octx.translate(out.width / 2, out.height / 2);
octx.rotate((deg * Math.PI) / 180);
octx.imageSmoothingEnabled = true;
octx.imageSmoothingQuality = 'high';
octx.drawImage(c, -c.width / 2, -c.height / 2);
out.__deskewDeg = deg;
out.__chromaGrid = transformChromaGrid(chromaGrid, deg, c.width, c.height, out.width, out.height);
zeroCanvas(c);
return out;
}
function detectHorizontalRules(canvas) {
const ctx = canvas.getContext('2d', { willReadFrequently: true });
const w = canvas.width;
const h = canvas.height;
const data = ctx.getImageData(0, 0, w, h).data;
const spans = [];
let active = null;
const samples = Math.max(1, Math.ceil((w * 0.87) / 2));
for (let y = 0; y < h; y++) {
let dark = 0;
for (let x = Math.floor(w * 0.08); x < w * 0.95; x += 2) {
if (data[(y * w + x) * 4] < 188) dark++;
}
const isRule = dark / samples > 0.58;
if (isRule && active === null) active = y;
else if (!isRule && active !== null) {
spans.push({ pos: (active + y - 1) / 2, start: active, end: y - 1 });
active = null;
}
}
if (active !== null) spans.push({ pos: (active + h - 1) / 2, start: active, end: h - 1 });
const filtered = spans.filter((s, i, all) => (s.end - s.start) <= 10 && (!i || s.pos - all[i - 1].pos > 3));
const out = filtered.map((s) => s.pos);
out.spans = filtered;
return out;
}
function detectVerticalRules(canvas, hLines) {
const ctx = canvas.getContext('2d', { willReadFrequently: true });
const w = canvas.width;
const h = canvas.height;
const data = ctx.getImageData(0, 0, w, h).data;
const banded = Array.isArray(hLines) && hLines.length >= 2 && hLines[hLines.length - 1] - hLines[0] >= 20;
const top = banded ? Math.max(0, Math.floor(hLines[0])) : Math.floor(h * 0.08);
const bottom = banded ? Math.min(h, Math.ceil(hLines[hLines.length - 1])) : Math.floor(h * 0.95);
const spans = [];
let active = null;
for (let x = 0; x < w; x++) {
let dark = 0;
let total = 0;
for (let y = top; y < bottom; y += 2) {
total++;
if (data[(y * w + x) * 4] < 194) dark++;
}
const isRule = total > 0 && dark / total > 0.45;
if (isRule && active === null) active = x;
else if (!isRule && active !== null) {
spans.push({ pos: (active + x - 1) / 2, start: active, end: x - 1 });
active = null;
}
}
if (active !== null) spans.push({ pos: (active + w - 1) / 2, start: active, end: w - 1 });
const filtered = spans.filter((s, i, all) => (s.end - s.start) <= 10 && (!i || s.pos - all[i - 1].pos > 3));
const out = filtered.map((s) => s.pos);
out.spans = filtered;
return out;
}
function eraseGridRules(canvas, hLines, vLines) {
const clean = createCanvas(canvas.width, canvas.height);
const ctx = clean.getContext('2d', { willReadFrequently: true });
ctx.drawImage(canvas, 0, 0);
ctx.fillStyle = '#ffffff';
const hSpans = hLines?.spans || (hLines || []).map((y) => ({ start: Math.floor(y) - 1, end: Math.ceil(y) + 1 }));
const vSpans = vLines?.spans || (vLines || []).map((x) => ({ start: Math.floor(x) - 1, end: Math.ceil(x) + 1 }));
for (const sp of hSpans) {
const top = Math.max(0, sp.start - 1);
const thick = Math.min(7, Math.max(2, sp.end - sp.start + 3));
ctx.fillRect(0, top, clean.width, thick);
}
for (const sp of vSpans) {
const left = Math.max(0, sp.start - 1);
const thick = Math.min(7, Math.max(2, sp.end - sp.start + 3));
ctx.fillRect(left, 0, thick, clean.height);
}
return clean;
}
function repairOcrToken(raw) {
let tok = String(raw || '').replace(/[|｜]/g, ' ').trim();
if (/^[0-9OoIl]{1,2}[:：;.,][0-9OoIl]{2}(?:\s*[-–—~至]\s*[0-9OoIl]{1,2}[:：;.,][0-9OoIl]{2})?$/.test(tok)) {
tok = tok.replace(/[Oo]/g, '0').replace(/[Il]/g, '1').replace(/[：;]/g, ':');
}
return tok;
}
function itemsFromTsv(tsv, width, height, vLines) {
const lines = String(tsv || '').split(/\r?\n/);
const words = [];
for (let i = 1; i < lines.length; i++) {
const cols = lines[i].split('\t');
if (cols.length < 12 || cols[0] !== '5') continue;
const text = repairOcrToken(cols.slice(11).join('\t'));
const conf = Number(cols[10]);
if (!text || !Number.isFinite(conf) || conf < 0) continue;
const left = Number(cols[6]);
const top = Number(cols[7]);
const w = Number(cols[8]);
const h = Number(cols[9]);
words.push({
s: text,
x: left,
y: top + h * 0.78,
w,
h,
confidence: conf,
line: cols.slice(1, 5).join('/')
});
}
const lineGroups = new Map();
for (const w of words) {
if (!lineGroups.has(w.line)) lineGroups.set(w.line, []);
lineGroups.get(w.line).push(w);
}
const items = [];
const rules = vLines || [];
for (const [lineKey, arr] of lineGroups.entries()) {
const sorted = arr.slice().sort((a, b) => a.x - b.x);
let current = [];
let prev = null;
const flushSegment = () => {
if (!current.length) return;
const left = Math.min(...current.map((k) => k.x));
const right = Math.max(...current.map((k) => k.x + k.w));
const conf = current.reduce((s, k) => s + k.confidence, 0) / current.length;
const avgY = current.reduce((s, k) => s + k.y, 0) / current.length;
const maxH = Math.max(...current.map((k) => k.h));
const joined = current.map((k) => k.s).join(' ').replace(/\s+/g, ' ').trim();
if (joined) {
items.push({ s: joined, x: left, y: avgY, w: right - left, h: maxH, confidence: conf, line: lineKey });
}
current = [];
};
for (const wd of sorted) {
const crossedRule = prev && rules.some((rx) => rx > prev.x + prev.w - 2 && rx < wd.x + 2);
const farApart = prev && (wd.x - prev.x - prev.w > Math.max(wd.h * 1.5, 34));
if (prev && (crossedRule || farApart)) flushSegment();
current.push(wd);
prev = wd;
}
flushSegment();
}
items.sort((a, b) => a.y - b.y || a.x - b.x);
return { width, height, items, ocr: true };
}
function inkRatioOfBox(ctx, x0, y0, w, h) {
if (w < 6 || h < 6) return 0;
const data = ctx.getImageData(Math.floor(x0), Math.floor(y0), Math.floor(w), Math.floor(h)).data;
let dark = 0;
const total = data.length / 4;
for (let i = 0; i < data.length; i += 4) {
if (data[i] < 175) dark++;
}
return dark / Math.max(1, total);
}
async function refineGridCells(worker, readingCanvas, page, signal) {
checkAbort(signal);
const { hLines, vLines } = page;
if (!hLines || hLines.length < 4 || !vLines || vLines.length < 4) return;
const ctx = readingCanvas.getContext('2d', { willReadFrequently: true });
const candidates = [];
for (let r = 0; r < hLines.length - 1; r++) {
for (let c = 0; c < vLines.length - 1; c++) {
const x0 = vLines[c] + 4;
const x1 = vLines[c + 1] - 4;
const y0 = hLines[r] + 4;
const y1 = hLines[r + 1] - 4;
const w = x1 - x0;
const h = y1 - y0;
if (w < 28 || h < 18) continue;
const existing = page.items.filter(
(it) => it.x + it.w * 0.5 >= x0 - 2 && it.x + it.w * 0.5 <= x1 + 2 && it.y >= y0 - 2 && it.y <= y1 + 2
);
const avgConf = existing.length
? existing.reduce((s, it) => s + (it.confidence || 0), 0) / existing.length
: 0;
const ink = inkRatioOfBox(ctx, x0, y0, w, h);
if ((existing.length === 0 && ink > 0.014) || (existing.length > 0 && avgConf < 70 && ink > 0.01)) {
candidates.push({ x0, y0, w, h, existing, avgConf });
}
}
}
if (!candidates.length) return;
await worker.setParameters({ tessedit_pageseg_mode: '6', preserve_interword_spaces: '1' });
const pad = 12;
const zoom = 1.5;
for (const cell of candidates.slice(0, 24)) {
checkAbort(signal);
const crop = createCanvas(cell.w * zoom + pad * 2, cell.h * zoom + pad * 2);
try {
const cctx = crop.getContext('2d', { willReadFrequently: true });
cctx.fillStyle = '#ffffff';
cctx.fillRect(0, 0, crop.width, crop.height);
cctx.imageSmoothingEnabled = true;
cctx.imageSmoothingQuality = 'high';
cctx.drawImage(readingCanvas, cell.x0, cell.y0, cell.w, cell.h, pad, pad, cell.w * zoom, cell.h * zoom);
const res = await worker.recognize(crop, { rotateAuto: false, rotateRadians: 0 }, { tsv: true, text: true });
checkAbort(signal);
const parsed = itemsFromTsv(res.data.tsv, crop.width, crop.height, []);
const cellConf = Number(res.data.confidence) || 0;
if (!parsed.items.length) continue;
if (cell.existing.length && cellConf <= cell.avgConf + 4) continue;
const existingSet = new Set(cell.existing);
page.items = page.items.filter((it) => !existingSet.has(it));
for (const it of parsed.items) {
page.items.push({
s: it.s,
x: cell.x0 + (it.x - pad) / zoom,
y: cell.y0 + (it.y - pad) / zoom,
w: it.w / zoom,
h: it.h / zoom,
confidence: Math.max(it.confidence, cellConf),
line: `cell_${it.line}`
});
}
} finally {
zeroCanvas(crop);
}
}
}
async function runOcrPass(worker, readingCanvas, canvas, gridInfo, psm, opts) {
checkAbort(opts?.signal);
await worker.setParameters({ tessedit_pageseg_mode: String(psm), preserve_interword_spaces: '1' });
const out = await worker.recognize(readingCanvas, { rotateAuto: false, rotateRadians: 0 }, {
text: true,
tsv: true,
blocks: false,
hocr: false,
box: false,
unlv: false,
osd: false,
pdf: false
});
checkAbort(opts?.signal);
const page = itemsFromTsv(out.data.tsv, canvas.width, canvas.height, gridInfo.vLines);
page.page = Number(opts?.pageNum) || 1;
page.hLines = gridInfo.hLines;
page.vLines = gridInfo.vLines;
page.hSegments = gridInfo.hSegments;
page.vSegments = gridInfo.vSegments;
page.coloredCells = gridInfo.coloredCells;
page.confidence = Number(out.data.confidence) || 0;
page.text = out.data.text || '';
page.preview = canvas;
page.psm = psm;
page.rows = parsePages([page], { ...opts, isOcr: true });
return page;
}
function passScore(page) {
const days = new Set();
for (const it of page.items) {
const d = dayOf(it.s);
if (d >= 0) days.add(d);
}
return page.rows.length * 24 + page.confidence + days.size * 70;
}
function orientationScore(page) {
const days = new Set();
let times = 0;
for (const it of page.items) {
const d = dayOf(it.s);
if (d >= 0) days.add(d);
if (/^\d{1,2}[:.]\d{2}/.test(it.s)) times++;
}
const validLessons = page.rows.filter(
(r) => String(r.subject || '').replace(/[^A-Za-z0-9\u4e00-\u9fa5]/g, '').length >= 3
).length;
page.dayCount = days.size;
page.timeCount = times;
page.orientationScore = days.size * 300 + times * 150 + validLessons * 25 + page.confidence;
page.orientationReliable = days.size >= 3 || (days.size >= 2 && times >= 2);
return page.orientationScore;
}
function rotateCanvas(source, deg) {
if (!deg) return source;
const sideways = deg % 180 !== 0;
const c = createCanvas(sideways ? source.height : source.width, sideways ? source.width : source.height);
const ctx = c.getContext('2d');
ctx.translate(c.width / 2, c.height / 2);
ctx.rotate((deg * Math.PI) / 180);
ctx.drawImage(source, -source.width / 2, -source.height / 2);
if (source.__chromaGrid) {
c.__chromaGrid = transformChromaGrid(source.__chromaGrid, deg, source.width, source.height, c.width, c.height);
}
return c;
}
function scaledCanvas(source, k) {
const c = createCanvas(source.width * k, source.height * k);
const ctx = c.getContext('2d');
ctx.imageSmoothingEnabled = true;
ctx.imageSmoothingQuality = 'high';
ctx.drawImage(source, 0, 0, c.width, c.height);
if (source.__chromaGrid) {
const g = source.__chromaGrid;
c.__chromaGrid = {
hSegments: (g.hSegments || []).map((s) => ({ y: s.y * k, x0: s.x0 * k, x1: s.x1 * k })),
vSegments: (g.vSegments || []).map((s) => ({ x: s.x * k, y0: s.y0 * k, y1: s.y1 * k })),
hLines: (g.hLines || []).map((v) => v * k),
vLines: (g.vLines || []).map((v) => v * k),
coloredCells: (g.coloredCells || []).map((b) => ({ x0: b.x0 * k, y0: b.y0 * k, x1: b.x1 * k, y1: b.y1 * k, hex: b.hex }))
};
}
return c;
}
function mergeLines(baseLines, extraLines, tol = 4) {
const out = (baseLines || []).slice();
for (const v of extraLines || []) {
if (!Number.isFinite(v)) continue;
if (!out.some((e) => Math.abs(e - v) <= tol)) out.push(v);
}
out.sort((a, b) => a - b);
return out;
}
function extractCanvasChroma(canvas) {
if (canvas?.__chromaGrid) return canvas.__chromaGrid;
try {
const ctx = canvas.getContext('2d', { willReadFrequently: true });
if (ctx && canvas.width >= 24 && canvas.height >= 16) {
const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
return detectColoredCellGrid(img.data, canvas.width, canvas.height);
}
} catch (_) {}
return { hSegments: [], vSegments: [], hLines: [], vLines: [], coloredCells: [] };
}
async function recognizeCanvas(canvas, onProgress, opts = {}) {
const signal = opts?.signal;
checkAbort(signal);
if (idleTimer) {
clearTimeout(idleTimer);
idleTimer = null;
}
let readingCanvas = null;
try {
try {
const ctx2d = canvas?.getContext?.('2d');
if (ctx2d && canvas.width > 0 && canvas.height > 0) {
const img = ctx2d.getImageData(0, 0, canvas.width, canvas.height);
const prep = await prepareTimetableCanvas(img);
if (prep?.usedWasm) ctx2d.putImageData(img, 0, 0);
}
} catch (_) {}
const worker = await loadOcrWorker(onProgress, opts);
checkAbort(signal);
const chroma = extractCanvasChroma(canvas);
const darkH = detectHorizontalRules(canvas);
const mergedH = mergeLines(darkH, chroma.hLines, 4);
mergedH.spans = darkH.spans;
const darkV = detectVerticalRules(canvas, mergedH);
const mergedV = mergeLines(darkV, chroma.vLines, 4);
mergedV.spans = darkV.spans;
const gridInfo = {
hLines: mergedH,
vLines: mergedV,
hSegments: chroma.hSegments || [],
vSegments: chroma.vSegments || [],
coloredCells: chroma.coloredCells || []
};
readingCanvas = eraseGridRules(canvas, darkH, darkV);
let page = await runOcrPass(worker, readingCanvas, canvas, gridInfo, 11, opts);
const expectedMin = mergedH.length >= 4 && mergedV.length >= 4 ? Math.max(4, Math.floor((mergedH.length - 1) * 1.5)) : 4;
if (!opts.isProbe && (page.confidence < 68 || page.rows.length < expectedMin)) {
if (onProgress) onProgress({ status: 'refining dense table layout', progress: 0.72 });
const alt = await runOcrPass(worker, readingCanvas, canvas, gridInfo, 6, opts);
if (passScore(alt) > passScore(page)) page = alt;
}
if (!opts.isProbe) {
if (onProgress) onProgress({ status: 'refining low-confidence cells', progress: 0.86 });
await refineGridCells(worker, readingCanvas, page, signal);
page.rows = parsePages([page], { ...opts, isOcr: true });
}
const lowTokens = page.items.filter((it) => (it.confidence || 0) < 78).map((it) => it.s);
for (const r of page.rows) {
r.parseMethod = 'ocr-layout';
if (r.cellConfidence == null) {
const pageConf = Math.round(page.confidence || 0);
r.cellConfidence = pageConf;
r.minTokenConfidence = pageConf;
if (pageConf < 84) {
if (!Array.isArray(r.reviewReasons)) r.reviewReasons = [];
if (!r.reviewReasons.includes('low_confidence')) r.reviewReasons.push('low_confidence');
r.reviewRequired = true;
}
}
r.confidence = r.cellConfidence;
r.reviewRequired = Boolean(r.reviewRequired || r.reviewReasons?.length);
r.confirmed = !r.reviewRequired;
const hit = lowTokens.filter((tok) => (r.source || '').includes(tok));
if (hit.length && r.reviewRequired) {
r.note = (r.note ? `${r.note} · ` : '') + `Low-confidence text: ${hit.slice(0, 5).join(' ')}`;
}
}
return page;
} finally {
zeroCanvas(readingCanvas);
releaseWorkerLater();
}
}
async function recognizeImageFile(file, onProgress, opts = {}) {
const signal = opts?.signal;
checkAbort(signal);
if (idleTimer) {
clearTimeout(idleTimer);
idleTimer = null;
}
const probeCanvases = [];
let base = null;
let best = null;
try {
if (onProgress) onProgress({ status: 'enhancing image contrast & alignment', progress: 0.1 });
const decoded = await decodeImageFile(file);
checkAbort(signal);
base = preprocessCanvas(decoded);
probeCanvases.push(base);
checkAbort(signal);
const order = [0, 90, 270, 180];
const firstView = order[0] ? rotateCanvas(base, order[0]) : base;
if (firstView !== base) probeCanvases.push(firstView);
best = await recognizeCanvas(firstView, onProgress, opts);
best.angle = order[0];
orientationScore(best);
if (!best.orientationReliable) {
const probeScale = Math.min(base.width, base.height) >= 1400 ? 0.5 : 1;
let topProbe = null;
for (let i = 1; i < order.length; i++) {
checkAbort(signal);
if (onProgress) onProgress({ status: 'checking orientation', progress: 0.25 + 0.14 * i });
const view = rotateCanvas(base, order[i]);
probeCanvases.push(view);
const target = probeScale < 1 ? scaledCanvas(view, probeScale) : view;
if (target !== view) probeCanvases.push(target);
const probe = await recognizeCanvas(target, onProgress, { ...opts, isProbe: true });
probe.angle = order[i];
probe.view = view;
orientationScore(probe);
if (!topProbe || probe.orientationScore > topProbe.orientationScore) topProbe = probe;
if (probe.orientationReliable) break;
}
if (topProbe && topProbe.orientationScore > best.orientationScore * (probeScale < 1 ? 0.75 : 1)) {
const full = probeScale < 1
? await recognizeCanvas(topProbe.view, onProgress, opts)
: topProbe;
full.angle = topProbe.angle;
orientationScore(full);
if (full.orientationScore > best.orientationScore) best = full;
}
}
if (!best.rows.length) {
const err = new Error('No reliable timetable cells were found. Try a sharper, upright photo, or use the editable grid.');
err.noGrid = true;
throw err;
}
return best;
} finally {
const keep = best?.preview;
for (const c of probeCanvases) {
if (c && c !== keep) zeroCanvas(c);
}
releaseWorkerLater();
}
}
Object.defineProperty(__exp, "recognizeCanvas", { enumerable: true, get: () => recognizeCanvas });
Object.defineProperty(__exp, "recognizeImageFile", { enumerable: true, get: () => recognizeImageFile });
Object.defineProperty(__exp, "closeOcrWorker", { enumerable: true, get: () => closeOcrWorker });
Object.defineProperty(__exp, "preprocessCanvas", { enumerable: true, get: () => preprocessCanvas });
Object.defineProperty(__exp, "detectHorizontalRules", { enumerable: true, get: () => detectHorizontalRules });
Object.defineProperty(__exp, "detectVerticalRules", { enumerable: true, get: () => detectVerticalRules });
Object.defineProperty(__exp, "eraseGridRules", { enumerable: true, get: () => eraseGridRules });
Object.defineProperty(__exp, "repairOcrToken", { enumerable: true, get: () => repairOcrToken });
Object.defineProperty(__exp, "itemsFromTsv", { enumerable: true, get: () => itemsFromTsv });
});
__def("features/timetable/timetable-import-ui.js", function(__req, __exp) {
const { clear, el } = __req("ui/dom.js");
const { icon } = __req("ui/icons.js");
const { isZh, t } = __req("core/i18n.js");
const { getStore, getSync } = __req("core/env.js");
const { openDialog } = __req("ui/dialog.js");
const { showToast } = __req("ui/toast.js");
const { readPdfDocument } = __req("features/timetable/pdf-engine.js");
const { recognizeCanvas, recognizeImageFile } = __req("features/timetable/ocr-engine.js");
const { parsePages, parseText } = __req("features/timetable/layout-parser.js");
const { st: stTr } = __req("features/study/study-i18n.js");
const PALETTE = ['#2563eb', '#0d9488', '#d97706', '#e11d48', '#7c3aed', '#0284c7', '#16a34a', '#ea580c'];
const DOW_EN = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const DOW_ZH = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];
function loc(en, zh) {
return isZh() ? zh : en;
}
function normKey(s) {
let out = String(s || '').trim();
try {
if (out.normalize) out = out.normalize('NFKC');
} catch (_) {}
return out.replace(/\s+/g, ' ').toLowerCase();
}
function formatImportError(err) {
const msg = String(err?.message || err || '');
if (/PDF engine could not load/i.test(msg)) return stTr('tt_err_pdf_engine');
if (/offline recognition engine could not load/i.test(msg)) return stTr('tt_err_ocr_engine');
if (/image could not be opened/i.test(msg)) return stTr('tt_err_image');
if (err && /^(InvalidPDFException|MissingPDFException|UnexpectedResponseException|FormatError)$/.test(err.name)) {
return stTr('tt_err_pdf');
}
if (/invalid pdf|pdf structure|password/i.test(msg)) return stTr('tt_err_pdf');
return msg;
}
function blankLesson(day = 0, periodIndex = 1, week = 'all') {
return {
day,
periodIndex,
periodSpan: 1,
start: '',
end: '',
subject: '',
subjectEn: '',
teacher: '',
room: '',
week,
bbox: null,
detectedColorHex: '',
minTokenConfidence: null,
cellConfidence: null,
reviewReasons: [],
confirmed: false,
reviewRequired: false,
note: '',
source: '',
_blank: false
};
}
function pickConsistentSubjectColor(name, rows, fallbackHex) {
const targetKey = normKey(name);
const colored = (rows || []).filter(
(r) => normKey(r.subject) === targetKey && /^#[0-9a-f]{6}$/i.test(String(r.detectedColorHex || ''))
);
if (!colored.length) return fallbackHex;
const counts = new Map();
let topHex = '';
let topCount = 0;
for (const r of colored) {
const hex = String(r.detectedColorHex).toLowerCase();
const n = (counts.get(hex) || 0) + 1;
counts.set(hex, n);
if (n > topCount) {
topCount = n;
topHex = hex;
}
}
return topCount / colored.length >= 0.6 ? topHex : fallbackHex;
}
function commitTimetableImport(rawRows, opts = {}) {
const store = opts.store || getStore();
const rows = (rawRows || [])
.map((r) => ({ ...r, subject: String(r?.subject || '').trim() }))
.filter((r) => r.subject);
if (!rows.length) {
return { ok: false, validationError: loc('Add at least one class before importing.', '请至少填写一节课程后再导入。') };
}
const allSubjects = store.all('subjects').filter((s) => s && !s._del);
const subById = new Map(allSubjects.map((s) => [s.id, s]));
const distinctSubjects = Array.from(new Set(rows.map((r) => r.subject)));
const mapping = opts.subjectMap || new Map();
const plannedNew = [];
for (const name of distinctSubjects) {
const cfg = mapping.get(name) || autoSubjectPlan(name, allSubjects);
if (cfg.mode === 'sync') {
const target = store.get('subjects', cfg.targetId);
if (!target) {
return {
ok: false,
validationError: loc(`Choose an existing subject for "${name}".`, `请为“${name}”选择一个现有科目。`)
};
}
if (cfg.nameSrc === 'pdf' && name !== target.name) {
const patch = { name, ...( /[\u4e00-\u9fa5]/.test(name) ? { nameZh: name } : {}) };
if (store.findSubjectDuplicate({ ...target, ...patch }, target.id)) {
return {
ok: false,
validationError: loc(`"${name}" conflicts with another subject.`, `“${name}”与另一已有科目重名。`)
};
}
}
} else {
const baseTarget = cfg.nameSrc === 'existing' && cfg.targetId ? subById.get(cfg.targetId) : null;
const finalName = String((baseTarget ? baseTarget.name : name) || '').trim();
const code = String(cfg.code || '').trim();
if (!finalName) {
return { ok: false, validationError: loc('New subject must have a name.', '新科目必须填写名称。') };
}
const cand = { name: finalName, nameZh: /[\u4e00-\u9fa5]/.test(finalName) ? finalName : '', code };
if (store.findSubjectDuplicate(cand)) {
return {
ok: false,
validationError: loc(
`Subject "${finalName}" already exists. Switch it to "Sync existing" or add a distinct course code.`,
`科目“${finalName}”已存在。请切换为“同步现有课程”或填写课程代码。`
)
};
}
const dupKey = `${normKey(finalName)}|${normKey(code)}`;
if (plannedNew.some((x) => x.dupKey === dupKey)) {
return {
ok: false,
validationError: loc(
`Two imported names map to the same new subject "${finalName}". Map them cleanly or set distinct codes.`,
`有两个导入名称指向同一新科目“${finalName}”，请合并或区分代码。`
)
};
}
plannedNew.push({ origName: name, finalName, code, dupKey });
}
}
const snap = store.snapshot?.('pre-timetable-import');
const snapAt = snap?.at;
try {
const resolvedIds = {};
const existingPeriods = store.all('periods').filter((p) => p && !p._del).slice();
const periodByIdx = new Map(existingPeriods.map((p) => [Number(p.index), p]));
const settings = store.settings?.() || {};
let colorIdx = allSubjects.length;
const moveRefs = (fromId, toId) => {
if (fromId && toId && fromId !== toId) {
store.moveSubjectReferences(fromId, toId);
if (subById.has(fromId)) store.patch('subjects', fromId, { archived: true });
}
};
for (const name of distinctSubjects) {
const cfg = mapping.get(name) || autoSubjectPlan(name, allSubjects);
if (cfg.mode === 'sync') {
const sub = subById.get(cfg.targetId);
if (cfg.nameSrc === 'pdf' && name && name !== sub.name) {
const patch = { name, ...( /[\u4e00-\u9fa5]/.test(name) ? { nameZh: name } : {}) };
store.patch('subjects', sub.id, patch);
subById.set(sub.id, { ...sub, ...patch });
}
resolvedIds[name] = sub.id;
moveRefs(cfg.moveFromId, sub.id);
} else {
const baseTarget = cfg.nameSrc === 'existing' && cfg.targetId ? subById.get(cfg.targetId) : null;
const finalName = String((baseTarget ? baseTarget.name : name) || '').trim();
const fallbackColor = PALETTE[colorIdx++ % PALETTE.length];
const chosenColor = pickConsistentSubjectColor(name, rows, fallbackColor);
const created = store.addSubject({
name: finalName,
nameZh: /[\u4e00-\u9fa5]/.test(finalName) ? finalName : '',
code: String(cfg.code || '').trim(),
teacher: settings.teacher || '',
room: '',
color: chosenColor,
archived: false
});
if (!created?.ok || !created.subject) {
throw new Error(loc(`Could not create subject "${finalName}".`, `无法创建科目“${finalName}”。`));
}
subById.set(created.subject.id, created.subject);
resolvedIds[name] = created.subject.id;
moveRefs(cfg.moveFromId, created.subject.id);
}
}
if (typeof opts.onBeforeLessons === 'function') opts.onBeforeLessons();
if (opts.syncPeriodTimes && Array.isArray(opts.detectedPeriods)) {
for (const dp of opts.detectedPeriods) {
const existingP = periodByIdx.get(Number(dp.index));
if (existingP && dp.start) {
store.patch('periods', existingP.id, { start: dp.start, ...(dp.end ? { end: dp.end } : {}) });
}
}
}
let added = 0;
let replaced = 0;
let skipped = 0;
const conflictMode = opts.conflictMode === 'replace' ? 'replace' : 'skip';
for (const r of rows) {
const pIdx = Math.min(12, Math.max(1, Number(r.periodIndex) || 1));
let per = periodByIdx.get(pIdx);
if (!per) {
per = store.add('periods', {
index: pIdx,
label: `P${pIdx}`,
start: r.start || '08:00',
end: r.end || '08:45'
});
periodByIdx.set(pIdx, per);
}
const subjectId = resolvedIds[r.subject];
if (!subjectId) throw new Error(`Missing resolved subject for "${r.subject}"`);
const week = r.week || 'all';
const clash = store.all('timetable').find(
(cur) => cur && !cur._del && cur.day === r.day && cur.periodId === per.id && (cur.week || 'all') === week
);
const lessonData = {
subjectId,
periodId: per.id,
day: r.day,
week,
teacher: String(r.teacher || '').trim(),
room: String(r.room || '').trim(),
note: String(r.note || '').trim()
};
if (clash) {
if (conflictMode === 'replace') {
store.patch('timetable', clash.id, lessonData);
replaced++;
} else {
skipped++;
}
} else {
store.add('timetable', lessonData);
added++;
}
}
if (rows.some((r) => r.week === 'A' || r.week === 'B')) {
store.setSettings?.({ rotation: true });
}
return { ok: true, added, replaced, skipped };
} catch (err) {
let rolledBack = false;
if (snapAt && typeof store.restoreSnapshot === 'function') {
try { rolledBack = Boolean(store.restoreSnapshot(snapAt)); } catch (_) {}
}
return { ok: false, rolledBack, error: err, message: formatImportError(err) };
}
}
function autoSubjectPlan(name, activeSubjects) {
const k = normKey(name);
const hits = activeSubjects.filter((s) => normKey(s.name) === k || normKey(s.nameZh) === k || (s.code && normKey(s.code) === k));
if (hits.length === 1) {
return { mode: 'sync', targetId: hits[0].id, nameSrc: 'existing', code: '', moveFromId: '' };
}
return { mode: 'new', targetId: '', nameSrc: 'pdf', code: '', moveFromId: '' };
}
function drawPreviewWithOverlay(hostEl, sourceCanvas, pages, showOverlay) {
clear(hostEl);
if (!sourceCanvas || !sourceCanvas.width || !sourceCanvas.height) return;
const out = document.createElement('canvas');
out.width = sourceCanvas.width;
out.height = sourceCanvas.height;
out.className = 'ttimp__canvas';
const ctx = out.getContext('2d');
ctx.drawImage(sourceCanvas, 0, 0);
if (showOverlay && pages?.length) {
const p0 = pages[0];
const scaleX = out.width / Math.max(1, p0.width || out.width);
const scaleY = out.height / Math.max(1, p0.height || out.height);
ctx.save();
ctx.strokeStyle = 'rgba(37, 99, 235, 0.55)';
ctx.lineWidth = Math.max(1, out.width / 600);
for (const y of p0.hLines || []) {
ctx.beginPath();
ctx.moveTo(0, y * scaleY);
ctx.lineTo(out.width, y * scaleY);
ctx.stroke();
}
ctx.strokeStyle = 'rgba(13, 148, 136, 0.55)';
for (const x of p0.vLines || []) {
ctx.beginPath();
ctx.moveTo(x * scaleX, 0);
ctx.lineTo(x * scaleX, out.height);
ctx.stroke();
}
ctx.restore();
}
hostEl.appendChild(out);
}
function createCellCropCanvas(item, pageCanvases, previewCanvas, pages) {
const bbox = item?.bbox;
if (!bbox) return null;
const pageNum = Number(bbox.page) || 1;
const srcCanvas = pageCanvases?.get(pageNum) || previewCanvas;
if (!srcCanvas || !srcCanvas.width || !srcCanvas.height) return null;
const pg = (pages || []).find((p) => Number(p.page) === pageNum) || pages?.[0];
const pageW = Math.max(1, Number(pg?.width) || srcCanvas.width);
const pageH = Math.max(1, Number(pg?.height) || srcCanvas.height);
const sxScale = srcCanvas.width / pageW;
const syScale = srcCanvas.height / pageH;
const pad = 12;
const sx = Math.max(0, Math.floor(bbox.x0 * sxScale - pad));
const sy = Math.max(0, Math.floor(bbox.y0 * syScale - pad));
const ex = Math.min(srcCanvas.width, Math.ceil(bbox.x1 * sxScale + pad));
const ey = Math.min(srcCanvas.height, Math.ceil(bbox.y1 * syScale + pad));
const sw = Math.max(1, ex - sx);
const sh = Math.max(1, ey - sy);
const ratio = Math.min(1, 44 / sh, 180 / sw);
const dstW = Math.max(24, Math.round(sw * ratio));
const dstH = Math.max(16, Math.round(sh * ratio));
const out = el('canvas', {
'data-testid': 'ttimp-cell-crop',
style: {
display: 'block',
maxHeight: '44px',
maxWidth: '100%',
height: 'auto',
border: '2px solid var(--px-edge)',
margin: '4px 0'
}
});
out.width = dstW;
out.height = dstH;
try {
const ctx = typeof out.getContext === 'function' ? out.getContext('2d') : null;
if (ctx && typeof ctx.drawImage === 'function') {
ctx.drawImage(srcCanvas, sx, sy, sw, sh, 0, 0, dstW, dstH);
}
} catch (_) {}
return out;
}
function openTimetableImport(onImported, opts = {}) {
let cb = onImported;
let options = opts;
if (onImported && typeof onImported === 'object') {
options = onImported;
cb = onImported.onImported;
}
const store = options?.store || getStore();
const subjects = store.all('subjects').filter((s) => s && !s._del && !s.archived);
const ac = new AbortController();
let rows = [blankLesson(0, 1, 'all')];
let detectedPeriods = [];
let meta = { defaultRoom: '', daysDetected: 0, periodCount: 0, transposed: false };
let viewMode = 'grid';
let weekFilter = 'all';
let reviewOnly = false;
let syncPeriodTimes = true;
let conflictMode = 'skip';
let showGridOverlay = true;
let lastPreviewCanvas = null;
let lastPages = [];
const pageCanvases = new Map();
let loadSeq = 0;
const subjectMap = new Map();
const root = el('div', 'ttimp stack');
const fileInp = el('input', {
type: 'file',
className: 'ttimp__file',
accept: '.pdf,image/png,image/jpeg,image/webp',
'aria-label': loc('Choose timetable PDF or photo', '选择课表 PDF 或照片')
});
const statusText = el('div', {
className: 'cmdk__meta',
'aria-live': 'polite',
text: loc('Offline engine ready (PDF vector + bundled eng/chi_sim OCR).', '离线引擎就绪（支持 PDF 矢量网格 + 本地内置中英识别）。')
});
const progFill = el('div', { className: 'progress__fill', style: { width: '0%' } });
const progWrap = el('div', 'progress', progFill);
progWrap.style.display = 'none';
const dropzone = el('label', 'ttimp__dropzone',
icon('upload', 20),
el('strong', { text: stTr('tt_imp_drop') }),
el('span', { className: 'cmdk__meta', text: 'PDF · PNG · JPG · WEBP · 100% On-Device' }),
fileInp
);
let pasteOpen = false;
const pasteArea = el('textarea', {
className: 'textarea',
rows: 4,
placeholder: loc(
'One per line: "Mon 1 AP Physics | Dr. Lin | Lab 302"\nOr paste an Excel / Google Sheets table directly.',
'每行一节："周一 1 物理 | 李老师 | 实验楼302"\n或直接从 Excel / 表格复制整张课表。'
)
});
const parseTextBtn = el('button', {
type: 'button',
className: 'btn btn--sm btn--soft',
text: loc('Fill grid from text', '从文本提取课表'),
onClick: () => {
const parsed = parseText(pasteArea.value, { knownSubjects: subjects });
if (!parsed.length) {
statusText.textContent = loc('No lessons found in pasted text. Include weekday + period or a table header row.', '未识别到课表，请包含星期与节次或完整表格表头。');
return;
}
applyDetectedRows(parsed, parsed.periods, parsed.meta, true);
statusText.textContent = loc(`${parsed.length} classes extracted cleanly (with rooms/teachers).`, `已从文本智能解析 ${parsed.length} 节课程。`);
}
});
const pasteBody = el('div', 'stack', pasteArea, el('div', 'row row--between', parseTextBtn));
pasteBody.style.display = 'none';
const pasteToggle = el('button', {
type: 'button',
className: 'btn btn--xs btn--ghost',
text: stTr('tt_imp_paste_toggle'),
onClick: () => {
pasteOpen = !pasteOpen;
pasteBody.style.display = pasteOpen ? 'flex' : 'none';
}
});
const previewWrap = el('div', 'ttimp__preview');
const overlayChk = el('input', { type: 'checkbox', checked: true });
overlayChk.addEventListener('change', () => {
showGridOverlay = overlayChk.checked;
drawPreviewWithOverlay(previewCanvasSlot, lastPreviewCanvas, lastPages, showGridOverlay);
});
const previewCanvasSlot = el('div', 'ttimp__canvasslot');
const previewControls = el('div', 'row row--between row--wrap',
el('strong', { className: 'cmdk__meta', text: loc('Source preview', '原图预览') }),
el('label', 'row', overlayChk, el('span', { className: 'cmdk__meta', text: loc('Show detected grid', '显示识别网格线') }))
);
previewWrap.appendChild(previewControls);
previewWrap.appendChild(previewCanvasSlot);
previewWrap.style.display = 'none';
const statsSlot = el('div', 'ttimp__stats');
const subjDatalist = el('datalist', { id: 'ttimp-subj-list' });
const tableEl = el('table', 'ttimp__table');
const tableWrap = el('div', 'ttimp__tablewrap', subjDatalist, tableEl);
const subjectSyncSlot = el('div', 'stack');
const gridBtn = el('button', { type: 'button', className: 'btn btn--xs btn--soft', text: loc('Grid', '表格视图'), onClick: () => { viewMode = 'grid'; renderEditor(); } });
const listBtn = el('button', { type: 'button', className: 'btn btn--xs btn--ghost', text: loc('List', '列表视图'), onClick: () => { viewMode = 'list'; renderEditor(); } });
const wkSel = el('select', { className: 'select ttimp__wk', 'aria-label': stTr('tt_week_scope') },
el('option', { value: 'all', text: stTr('tt_both') }),
el('option', { value: 'A', text: stTr('tt_week_a') }),
el('option', { value: 'B', text: stTr('tt_week_b') })
);
wkSel.addEventListener('change', () => { weekFilter = wkSel.value; renderEditor(); });
const reviewBtn = el('button', {
type: 'button',
className: 'btn btn--xs btn--ghost',
text: loc('Review needed', '仅看未确认'),
onClick: () => { reviewOnly = !reviewOnly; renderEditor(); }
});
const addRowBtn = el('button', {
type: 'button',
className: 'btn btn--xs btn--ghost',
text: `+ ${loc('Row', '加一行')}`,
onClick: () => {
rows.push(blankLesson(0, 1, weekFilter));
renderEditor();
}
});
const checkAllBtn = el('button', {
type: 'button',
className: 'btn btn--xs btn--ghost',
text: loc('Check all', '全确认'),
onClick: () => {
rows.forEach((r) => { if (r.subject) r.confirmed = true; });
renderEditor();
}
});
const controlsBar = el('div', 'row row--between row--wrap',
el('div', 'row row--wrap', gridBtn, listBtn, wkSel),
el('div', 'row row--wrap', reviewBtn, addRowBtn, checkAllBtn)
);
const syncPerChk = el('input', { type: 'checkbox', checked: true });
syncPerChk.addEventListener('change', () => { syncPeriodTimes = syncPerChk.checked; });
const replaceChk = el('input', { type: 'checkbox', checked: false });
replaceChk.addEventListener('change', () => { conflictMode = replaceChk.checked ? 'replace' : 'skip'; });
const optionsRow = el('div', 'row row--between row--wrap card card--pad',
el('label', 'row', syncPerChk, el('span', { className: 'cmdk__meta', text: stTr('tt_imp_sync_periods') })),
el('label', 'row', replaceChk, el('span', { className: 'cmdk__meta', text: stTr('tt_imp_replace') }))
);
function refreshDatalist() {
clear(subjDatalist);
const seen = new Set();
for (const s of subjects) {
for (const nm of [s.name, s.nameZh]) {
if (nm && !seen.has(nm)) {
seen.add(nm);
subjDatalist.appendChild(el('option', { value: nm }));
}
}
}
for (const r of rows) {
if (r.subject && !seen.has(r.subject)) {
seen.add(r.subject);
subjDatalist.appendChild(el('option', { value: r.subject }));
}
}
}
function renderStats() {
clear(statsSlot);
const active = rows.filter((r) => r.subject?.trim());
const roomsCount = active.filter((r) => r.room?.trim()).length;
const teachersCount = active.filter((r) => r.teacher?.trim()).length;
statsSlot.appendChild(el('span', { className: 'chip chip--accent', text: loc(`${active.length} lessons`, `${active.length} 节课程`) }));
statsSlot.appendChild(el('span', { className: 'chip', text: loc(`${roomsCount} rooms detected`, `${roomsCount} 间教室`) }));
if (teachersCount) statsSlot.appendChild(el('span', { className: 'chip', text: loc(`${teachersCount} teachers`, `${teachersCount} 位教师`) }));
if (meta.transposed) statsSlot.appendChild(el('span', { className: 'chip', text: loc('Transposed grid', '横置课表') }));
if (meta.defaultRoom) {
statsSlot.appendChild(el('button', {
type: 'button',
className: 'btn btn--xs btn--soft',
text: loc(`Apply header room (${meta.defaultRoom})`, `填充默认教室 (${meta.defaultRoom})`),
onClick: () => {
let filled = 0;
rows.forEach((r) => {
if (r.subject && !r.room) {
r.room = meta.defaultRoom;
filled++;
}
});
showToast(loc(`Applied room to ${filled} classes`, `已填充 ${filled} 节课教室`), 'ok');
renderEditor();
}
}));
}
}
function renderSubjectSync() {
clear(subjectSyncSlot);
const names = Array.from(new Set(rows.map((r) => r.subject?.trim()).filter(Boolean)));
if (!names.length) return;
subjectSyncSlot.appendChild(el('strong', { text: loc('Subject Mapping', '科目同步映射') }));
for (const nm of names) {
if (!subjectMap.has(nm)) subjectMap.set(nm, autoSubjectPlan(nm, subjects));
const cfg = subjectMap.get(nm);
const modeSel = el('select', { className: 'select', 'aria-label': `${nm} mode` },
el('option', { value: 'new', text: loc('Create new subject', '新建科目') }),
...(subjects.length ? [el('option', { value: 'sync', text: loc('Sync existing course', '同步现有科目') })] : [])
);
modeSel.value = cfg.mode;
const targetSel = el('select', { className: 'select', 'aria-label': `${nm} target` },
el('option', { value: '', text: loc('Choose existing…', '选择现有课程…') }),
...subjects.map((s) => el('option', { value: s.id, text: store.subjectName(s.id) }))
);
targetSel.value = cfg.targetId || '';
targetSel.style.display = cfg.mode === 'sync' ? '' : 'none';
const codeInp = el('input', {
type: 'text',
className: 'input',
placeholder: loc('Optional code', '可选课程代码'),
value: cfg.code || ''
});
codeInp.style.maxWidth = '130px';
codeInp.style.display = cfg.mode === 'new' ? '' : 'none';
modeSel.addEventListener('change', () => {
cfg.mode = modeSel.value;
targetSel.style.display = cfg.mode === 'sync' ? '' : 'none';
codeInp.style.display = cfg.mode === 'new' ? '' : 'none';
});
targetSel.addEventListener('change', () => { cfg.targetId = targetSel.value; });
codeInp.addEventListener('input', () => { cfg.code = codeInp.value; });
subjectSyncSlot.appendChild(el('div', 'ttimp__map',
el('span', { className: 'ttimp__mapname', text: nm }),
modeSel,
targetSel,
codeInp
));
}
}
function renderEditor() {
const flaggedCount = rows.filter((r) => r.subject?.trim() && r.reviewRequired).length;
gridBtn.className = `btn btn--xs ${viewMode === 'grid' ? 'btn--soft' : 'btn--ghost'}`;
listBtn.className = `btn btn--xs ${viewMode === 'list' ? 'btn--soft' : 'btn--ghost'}`;
reviewBtn.className = `btn btn--xs ${reviewOnly ? 'btn--primary' : 'btn--ghost'}`;
reviewBtn.setAttribute('data-testid', 'ttimp-review-toggle');
reviewBtn.textContent = flaggedCount > 0
? loc(`Needs Review (${flaggedCount})`, `需复核 (${flaggedCount})`)
: loc('All Verified', '已全部核对');
wkSel.value = weekFilter;
refreshDatalist();
renderStats();
clear(tableEl);
if (viewMode === 'list') {
tableEl.className = 'ttimp__table ttimp__list';
const head = el('tr', null,
el('th', { text: loc('Day', '星期') }),
el('th', { text: loc('Period', '节次') }),
el('th', { text: t('subject_label') }),
el('th', { text: stTr('tt_room') }),
el('th', { text: stTr('tt_teacher') }),
el('th', { text: stTr('tt_week_scope') }),
el('th', { text: '' })
);
tableEl.appendChild(el('thead', null, head));
const tbody = el('tbody');
const dows = isZh() ? DOW_ZH : DOW_EN;
rows.forEach((r, idx) => {
if (reviewOnly && !r.reviewRequired && r.confirmed) return;
const daySel = el('select', 'select', ...dows.map((d, di) => el('option', { value: String(di), text: d })));
daySel.value = String(r.day || 0);
daySel.addEventListener('change', () => { r.day = Number(daySel.value); });
const pInp = el('input', { type: 'number', className: 'input', min: 1, max: 12, value: String(r.periodIndex || 1) });
pInp.style.width = '58px';
pInp.addEventListener('change', () => { r.periodIndex = Math.min(12, Math.max(1, Math.round(Number(pInp.value)) || 1)); });
const subInp = el('input', { type: 'text', className: 'input', list: 'ttimp-subj-list', value: r.subject || '', placeholder: t('subject_label') });
subInp.addEventListener('input', () => {
r.subject = subInp.value.trim();
r.confirmed = Boolean(r.subject);
r.reviewRequired = false;
r.reviewReasons = [];
});
subInp.addEventListener('change', () => { renderEditor(); });
const cropCanvas = r.subject && r.reviewRequired
? createCellCropCanvas(r, pageCanvases, lastPreviewCanvas, lastPages)
: null;
const confirmRowBtn = r.subject && r.reviewRequired
? el('button', {
type: 'button',
className: 'btn btn--xs btn--soft',
'data-testid': 'ttimp-confirm-row',
text: loc('Confirm ✓', '确认 ✓'),
onClick: () => {
r.confirmed = true;
r.reviewRequired = false;
r.reviewReasons = [];
renderEditor();
}
})
: null;
const rmInp = el('input', { type: 'text', className: 'input', value: r.room || '', placeholder: stTr('tt_room') });
rmInp.addEventListener('input', () => { r.room = rmInp.value.trim(); });
rmInp.addEventListener('change', () => renderStats());
const tcInp = el('input', { type: 'text', className: 'input', value: r.teacher || '', placeholder: stTr('tt_teacher') });
tcInp.addEventListener('input', () => { r.teacher = tcInp.value.trim(); });
const wSel = el('select', 'select',
el('option', { value: 'all', text: stTr('tt_both') }),
el('option', { value: 'A', text: 'A' }),
el('option', { value: 'B', text: 'B' })
);
wSel.value = r.week || 'all';
wSel.addEventListener('change', () => { r.week = wSel.value; });
const delBtn = el('button', {
type: 'button',
className: 'iconbtn',
'aria-label': t('delete'),
onClick: () => { rows.splice(idx, 1); renderEditor(); }
}, icon('close', 16));
tbody.appendChild(el('tr', r.subject && (r.reviewRequired || !r.confirmed) ? 'needs-review' : '',
el('td', null, daySel),
el('td', null, pInp),
el('td', null, subInp, cropCanvas, confirmRowBtn),
el('td', null, rmInp),
el('td', null, tcInp),
el('td', null, wSel),
el('td', null, delBtn)
));
});
tableEl.appendChild(tbody);
renderSubjectSync();
return;
}
tableEl.className = 'ttimp__table ttimp__grid';
const hasWeekend = rows.some((r) => r.day >= 5 && r.subject);
const daysCount = hasWeekend ? 7 : 5;
const dows = (isZh() ? DOW_ZH : DOW_EN).slice(0, daysCount);
const maxP = Math.max(
8,
store.all('periods').length,
...rows.map((r) => Number(r.periodIndex) || 0)
);
const thead = el('thead', null,
el('tr', null,
el('th', 'ttimp__ph', loc('Period', '节次')),
...dows.map((d) => el('th', { text: d }))
)
);
tableEl.appendChild(thead);
const tbody = el('tbody');
const existingPeriods = store.all('periods').slice().sort((a, b) => (a.index || 0) - (b.index || 0));
for (let pIdx = 1; pIdx <= maxP; pIdx++) {
const detP = detectedPeriods.find((x) => x.index === pIdx);
const exP = existingPeriods[pIdx - 1];
const timeStr = detP?.start ? `${detP.start}${detP.end ? '–' + detP.end : ''}` : (exP?.start ? `${exP.start}–${exP.end}` : '');
const tr = el('tr', null,
el('th', 'ttimp__ph',
el('div', { style: { fontWeight: '700' }, text: `P${pIdx}` }),
timeStr ? el('div', { className: 'mono cmdk__meta', style: { fontSize: '10px' }, text: timeStr }) : null
)
);
for (let d = 0; d < daysCount; d++) {
const cellMatches = rows.filter(
(r) => r.day === d && Number(r.periodIndex) === pIdx &&
(weekFilter === 'all' || (r.week || 'all') === weekFilter || (r.week || 'all') === 'all') &&
(!reviewOnly || r.reviewRequired || !r.confirmed)
);
const list = cellMatches.length ? cellMatches : [blankLesson(d, pIdx, weekFilter)];
const td = el('td', 'ttimp__cell');
for (const item of list) {
const needsRev = Boolean(item.subject && (item.reviewRequired || !item.confirmed));
const card = el('div', `ttimp__lesson${needsRev ? ' needs-review' : ''}`);
const wkBadge = el('span', {
className: 'chip',
style: { fontSize: '10px', padding: '1px 6px' },
text: item.week === 'A' ? 'A' : (item.week === 'B' ? 'B' : stTr('tt_both'))
});
const spanChip = (item.periodSpan || 1) > 1
? el('span', {
className: 'chip chip--accent',
style: { fontSize: '10px', padding: '1px 5px' },
text: `${item.periodSpan}P`
})
: null;
const confirmBtn = item.subject
? el('button', {
type: 'button',
className: item.reviewRequired ? 'btn btn--xs btn--soft' : 'btn btn--xs btn--ghost',
...(item.reviewRequired ? { 'data-testid': 'ttimp-confirm-row' } : {}),
text: item.reviewRequired
? loc('Confirm ✓', '确认 ✓')
: (item.confirmed ? '✓' : loc('Check', '核对')),
onClick: () => {
if (item.reviewRequired) {
item.confirmed = true;
item.reviewRequired = false;
item.reviewReasons = [];
} else {
item.confirmed = !item.confirmed;
}
renderEditor();
}
})
: null;
const cropCanvas = item.subject && item.reviewRequired
? createCellCropCanvas(item, pageCanvases, lastPreviewCanvas, lastPages)
: null;
const subInp = el('input', {
type: 'text',
className: 'input ttimp__subj',
list: 'ttimp-subj-list',
placeholder: `+ ${loc('Subject', '科目')}`,
value: item.subject || '',
'aria-label': `Day ${d + 1} P${pIdx} subject`
});
subInp.addEventListener('input', () => {
if (!rows.includes(item)) rows.push(item);
item.subject = subInp.value.trim();
item.confirmed = Boolean(item.subject);
item.reviewRequired = false;
item.reviewReasons = [];
card.classList.toggle('needs-review', false);
});
subInp.addEventListener('change', () => { renderEditor(); });
const rmInp = el('input', {
type: 'text',
className: 'input ttimp__mini',
placeholder: stTr('tt_room'),
value: item.room || '',
'aria-label': `Day ${d + 1} P${pIdx} ${stTr('tt_room')}`
});
rmInp.addEventListener('input', () => {
if (!rows.includes(item)) rows.push(item);
item.room = rmInp.value.trim();
});
rmInp.addEventListener('change', () => renderStats());
const tcInp = el('input', {
type: 'text',
className: 'input ttimp__mini',
placeholder: stTr('tt_teacher'),
value: item.teacher || '',
'aria-label': `Day ${d + 1} P${pIdx} ${stTr('tt_teacher')}`
});
tcInp.addEventListener('input', () => {
if (!rows.includes(item)) rows.push(item);
item.teacher = tcInp.value.trim();
});
card.appendChild(el('div', 'row row--between', el('div', 'row', wkBadge, spanChip), confirmBtn));
if (cropCanvas) card.appendChild(cropCanvas);
card.appendChild(subInp);
card.appendChild(el('div', 'ttimp__minirow', rmInp, tcInp));
td.appendChild(card);
}
tr.appendChild(td);
}
tbody.appendChild(tr);
}
tableEl.appendChild(tbody);
renderSubjectSync();
}
function applyDetectedRows(newRows, newPeriods = [], newMeta = {}, autoConfirm = false) {
rows = newRows.length
? newRows.map((r) => {
const merged = { ...blankLesson(r.day, r.periodIndex, r.week), ...r };
if (autoConfirm) {
merged.confirmed = true;
merged.reviewRequired = false;
} else {
merged.confirmed = r.reviewRequired ? false : (r.confirmed !== undefined ? Boolean(r.confirmed) : true);
}
return merged;
})
: [blankLesson(0, 1, 'all')];
detectedPeriods = Array.isArray(newPeriods) ? newPeriods : [];
meta = { defaultRoom: '', daysDetected: 0, periodCount: 0, transposed: false, ...(newMeta || {}) };
const hasAll = rows.some((r) => r.subject && (r.week || 'all') === 'all');
if (!hasAll && rows.some((r) => r.subject && r.week === 'A')) weekFilter = 'A';
else if (!hasAll && rows.some((r) => r.subject && r.week === 'B')) weekFilter = 'B';
else weekFilter = 'all';
renderEditor();
}
async function processFile(file) {
if (!file) return;
const mySeq = ++loadSeq;
fileInp.disabled = true;
progWrap.style.display = 'block';
progFill.style.width = '8%';
const updateProg = (info) => {
if (mySeq !== loadSeq) return;
const pct = Math.min(100, Math.max(8, Math.round((info?.progress || 0.1) * 100)));
progFill.style.width = `${pct}%`;
const st = String(info?.status || '');
if (/recognizing text/i.test(st)) statusText.textContent = `${loc('Offline OCR recognizing text…', '正在离线识别课表文字…')} ${pct}%`;
else if (/loading language/i.test(st)) statusText.textContent = loc('Loading bundled eng+chi_sim model…', '正在载入离线中英识别模型…');
else if (/refining/i.test(st)) statusText.textContent = loc('Refining low-confidence cells & rooms…', '正在精细重识教室与模糊格子…');
else if (/checking orientation/i.test(st)) statusText.textContent = `${loc('Checking page orientation…', '正在检测图片方向…')} ${pct}%`;
else statusText.textContent = loc('Analyzing timetable offline…', '正在本机离线解析课表…');
};
try {
const isPdf = /\.pdf$/i.test(file.name || '') || file.type === 'application/pdf';
if (isPdf) {
statusText.textContent = loc('Reading PDF vector grid & text offline…', '正在离线解析 PDF 表格线与文本…');
const doc = await readPdfDocument(file, updateProg, { signal: ac.signal });
if (mySeq !== loadSeq || ac.signal.aborted) return;
pageCanvases.clear();
if (doc.preview) pageCanvases.set(1, doc.preview);
lastPreviewCanvas = doc.preview;
lastPages = doc.pages;
previewWrap.style.display = 'flex';
drawPreviewWithOverlay(previewCanvasSlot, lastPreviewCanvas, lastPages, showGridOverlay);
const textPages = (doc.pages || []).filter((p) => !p.needsScanOcr);
const textParsed = parsePages(textPages, { knownSubjects: subjects });
const allRows = [...textParsed];
const mergedPeriods = new Map();
for (const p of textParsed.periods || []) {
if (p && !mergedPeriods.has(p.index)) mergedPeriods.set(p.index, p);
}
const scanPageMap = new Map();
if (doc.scans.length) {
for (const sc of doc.scans) {
pageCanvases.set(sc.page, sc.canvas);
statusText.textContent = loc(
`Running offline OCR on scanned page ${sc.page}…`,
`正在离线 OCR 识别扫描页第 ${sc.page} 页…`
);
const ocrPage = await recognizeCanvas(sc.canvas, updateProg, {
knownSubjects: subjects,
signal: ac.signal,
pageNum: sc.page
});
if (mySeq !== loadSeq || ac.signal.aborted) return;
allRows.push(...(ocrPage.rows || []));
scanPageMap.set(sc.page, ocrPage);
for (const p of ocrPage.rows?.periods || []) {
if (p && !mergedPeriods.has(p.index)) mergedPeriods.set(p.index, p);
}
}
lastPages = doc.pages.map((p) => scanPageMap.get(p.page) || p);
drawPreviewWithOverlay(previewCanvasSlot, lastPreviewCanvas, lastPages, showGridOverlay);
}
const mergedPeriodsArr = Array.from(mergedPeriods.values()).sort((a, b) => a.index - b.index);
const scanMeta = Array.from(scanPageMap.values())[0]?.rows?.meta || {};
const mergedMeta = {
defaultRoom: textParsed.meta?.defaultRoom || scanMeta.defaultRoom || '',
daysDetected: new Set(allRows.map((r) => r.day)).size,
periodCount: mergedPeriodsArr.length || textParsed.meta?.periodCount || scanMeta.periodCount || 0,
transposed: Boolean(textParsed.meta?.transposed || scanMeta.transposed)
};
const parsed = Object.assign(allRows, { periods: mergedPeriodsArr, meta: mergedMeta });
if (!parsed.length) {
statusText.textContent = loc('No timetable grid detected in this PDF. Edit manually below.', '此 PDF 未检测到标准课表网格，请在下方手动编辑。');
applyDetectedRows([]);
return;
}
const rmCount = parsed.filter((r) => r.room).length;
statusText.textContent = loc(
`Extracted ${parsed.length} classes (${rmCount} rooms detected) cleanly from PDF.`,
`已从 PDF 精准提取 ${parsed.length} 节课（含 ${rmCount} 个教室）。`
);
applyDetectedRows(parsed, parsed.periods, parsed.meta, false);
} else {
statusText.textContent = loc('Preparing image for offline OCR (eng+chi_sim)…', '正在增强图像对比度与纠偏（纯离线 OCR）…');
const ocr = await recognizeImageFile(file, updateProg, { knownSubjects: subjects, signal: ac.signal });
if (mySeq !== loadSeq || ac.signal.aborted) return;
pageCanvases.clear();
if (ocr.preview) pageCanvases.set(1, ocr.preview);
lastPreviewCanvas = ocr.preview;
lastPages = [ocr];
previewWrap.style.display = 'flex';
drawPreviewWithOverlay(previewCanvasSlot, lastPreviewCanvas, lastPages, showGridOverlay);
const rmCount = ocr.rows.filter((r) => r.room).length;
const flagged = ocr.rows.filter((r) => r.reviewRequired).length;
statusText.textContent = loc(
`OCR extracted ${ocr.rows.length} classes (${rmCount} rooms, ${flagged} need review).`,
`离线识别到 ${ocr.rows.length} 节课（含 ${rmCount} 个教室，${flagged} 项待核对）。`
);
applyDetectedRows(ocr.rows, ocr.rows.periods, ocr.rows.meta, false);
}
} catch (err) {
if (mySeq !== loadSeq || err?.name === 'AbortError' || ac.signal.aborted) return;
statusText.textContent = `${loc('Could not recognize file: ', '识别失败：')}${formatImportError(err)}`;
showToast(formatImportError(err), 'error');
} finally {
if (mySeq === loadSeq) {
fileInp.disabled = false;
progFill.style.width = '100%';
setTimeout(() => {
if (mySeq === loadSeq) progWrap.style.display = 'none';
}, 400);
}
}
}
fileInp.addEventListener('change', () => {
const f = fileInp.files?.[0];
if (f) processFile(f);
});
globalThis.addEventListener('paste', (e) => {
const items = e.clipboardData?.items;
if (!items) return;
for (const it of items) {
if (it.type && it.type.startsWith('image/')) {
const file = it.getAsFile();
if (file) {
e.preventDefault();
processFile(file);
return;
}
}
}
}, { signal: ac.signal });
root.appendChild(dropzone);
root.appendChild(el('div', 'row row--between row--wrap', statusText, pasteToggle));
root.appendChild(progWrap);
root.appendChild(pasteBody);
root.appendChild(previewWrap);
root.appendChild(statsSlot);
root.appendChild(controlsBar);
root.appendChild(tableWrap);
root.appendChild(optionsRow);
root.appendChild(subjectSyncSlot);
if (options?.initialState) {
const init = options.initialState;
if (Array.isArray(init.pages)) lastPages = init.pages;
if (init.previewCanvas) {
lastPreviewCanvas = init.previewCanvas;
pageCanvases.set(1, init.previewCanvas);
}
if (init.pageCanvases && typeof init.pageCanvases.forEach === 'function') {
init.pageCanvases.forEach((cv, k) => pageCanvases.set(Number(k), cv));
}
if (init.viewMode) viewMode = init.viewMode;
if (typeof init.reviewOnly === 'boolean') reviewOnly = init.reviewOnly;
if (Array.isArray(init.rows)) {
applyDetectedRows(init.rows, init.periods || [], init.meta || {}, Boolean(init.autoConfirm));
}
}
renderEditor();
openDialog({
title: stTr('tt_imp_title'),
body: root,
size: 'lg',
onClose: () => { ac.abort(); },
actions: [
{ label: t('cancel'), onClick: () => { ac.abort(); } },
{
label: stTr('tt_imp_apply'),
kind: 'primary',
onClick: () => {
const res = commitTimetableImport(rows, {
store,
subjectMap,
detectedPeriods,
syncPeriodTimes,
conflictMode
});
if (!res.ok) {
const errText = res.rolledBack
? stTr('tt_err_rolled_back').replace('{msg}', res.message || '')
: (res.validationError || res.message || 'Import failed');
statusText.textContent = errText;
showToast(errText, 'error');
return false;
}
ac.abort();
getSync()?.now?.();
globalThis.App?.refresh?.();
if (typeof cb === 'function') cb();
showToast(
loc(
`Imported ${res.added} lessons${res.replaced ? `, replaced ${res.replaced}` : ''}${res.skipped ? `, skipped ${res.skipped}` : ''}.`,
`已导入 ${res.added} 节课${res.replaced ? `，覆盖 ${res.replaced} 节` : ''}${res.skipped ? `，跳过 ${res.skipped} 个冲突` : ''}。`
),
'ok'
);
return true;
}
}
]
});
}
Object.defineProperty(__exp, "formatImportError", { enumerable: true, get: () => formatImportError });
Object.defineProperty(__exp, "commitTimetableImport", { enumerable: true, get: () => commitTimetableImport });
Object.defineProperty(__exp, "openTimetableImport", { enumerable: true, get: () => openTimetableImport });
});
__def("study-entry.js", function(__req, __exp) {
const { CALC } = __req("engines/calc.js");
const { SHSIDGPA } = __req("engines/shsid-gpa.js");
const { SCICALC } = __req("engines/scicalc.js");
const { registerChunk } = __req("core/chunks.js");
const { getComputeClient } = __req("core/compute-client.ts");
const { recordUsageHeartbeat, startUsageTracker } = __req("core/usage-log.js");
const { renderStudyFeature } = __req("features/study/study-hub.js");
const { compileSubjectBroadsheet, computeCourseOpuses } = __req("features/study/atelier-builder.js");
const { renderTodayView, resetTodayState } = __req("features/today/today-view.js");
const { renderTasksView, resetTasksViewState } = __req("features/tasks/tasks-view.js");
const { renderHomeDesk } = __req("features/home/home-desk.js");
const { computeHomeContextStats, renderHomeRail, renderLiveHomeWidgets } = __req("features/home/home-widgets.js");
const { initGlassFx } = __req("core/glass-fx.js");
const { openSubjectsManager, renderSettingsView } = __req("features/settings/settings-view.js");
const { migrateInlineAttachmentsToBlobStore } = __req("core/attachments.js");
const { getDriverTelemetry, installStoreSpillGuard } = __req("engines/storage-driver.js");
const { getDurabilityStatus, linkLocalVaultFile, syncOpfsMirror, writeLinkedVaultFile } = __req("engines/vault-durability.js");
const { BUILTIN_PRESETS, listPresets, resolvePresetManifest } = __req("core/preset-manifest.js");
const { enqueueParserSample, flushParserTelemetry, getTelemetryNotice, scrubHomeworkPaste } = __req("core/parser-telemetry.js");
const { openWidgetCustomizer } = __req("ui/widget-customizer.js");
const { AUTOPHAGY_HIGH_WATER, AUTOPHAGY_LOW_WATER, HOLLOW_IDLE_HIBERNATE_MS, LS_FLUX_PREF, WORKER_IDLE_TERMINATE_MS, initRuntimeAutophagy, isFluxMode, measureLocalStorageBytes, runSilentAutophagySweep, setFluxMode } = __req("core/runtime-autophagy.js");
const { renderTimetableView } = __req("features/timetable/timetable-view.js");
const { maybeLaunchOnboarding, startOnboarding } = __req("ui/onboarding.js");
const { drawGenderFigureCanvas, openUserProfileModal } = __req("ui/user-profile.js");
const { renderPrivacyCard } = __req("ui/privacy-charter.js");
const { checkDueAlarms, formatDayKeyLocal, getNextUpcomingAlarm, getUnreadNotificationCount, saveCustomAlarm, syncOverdueNotifications } = __req("core/alarms.js");
const { closeRingingAlarm, openAlarmPanel, showRingingAlarm, startPixelChime, stopPixelChime } = __req("ui/alarm-ui.js");
const { closeNotificationCenter, openNotificationCenter, toggleNotificationCenter } = __req("ui/notification-center.js");
const { closePixelPickers, isPixelPickerOpen, openPixelDatePicker, openPixelTimePicker } = __req("ui/pixel-pickers.js");
const { openCommandPalette } = __req("ui/command-palette.js");
const { openTaskEditor } = __req("features/tasks/task-editor.js");
const { openEventDialog, renderMonthDrawer } = __req("features/today/today-extras.js");
const { renderForecastPane, renderMatrixPane, renderTasksCorrectionDesk } = __req("features/tasks/tasks-extras.js");
const { activateGalaxyStage, renderFastNotesList, resetNotesFilterState } = __req("features/notes/notes-view.js");
const { dismissContextualTip, getContextualTipsPref, hasFeatureInteraction, recordFeatureInteraction, renderContextualTipBanner, resetContextualTipsState, selectContextualTipForPage, setContextualTipsPref } = __req("ui/contextual-tips.js");
const { openHolidaysManagerModal } = __req("ui/holidays-modal.js");
const { applyHolidayDeadlineAdjustments, registerHolidayWithAutoShift, resolveHolidaySafeDueDate } = __req("core/holidays.js");
const { openTimetableImport, commitTimetableImport } = __req("features/timetable/timetable-import-ui.js");
const { readPdfDocument } = __req("features/timetable/pdf-engine.js");
const { recognizeImageFile, recognizeCanvas, closeOcrWorker } = __req("features/timetable/ocr-engine.js");
const { parsePages, parseText, dayOf } = __req("features/timetable/layout-parser.js");
globalThis.CALC = CALC;
globalThis.SHSIDGPA = SHSIDGPA;
globalThis.SCICALC = SCICALC;
globalThis.__SP_V10_STUDY__ = true;
globalThis.__NOEMA_COMPUTE__ = getComputeClient();
try {
const curModel = globalThis.Store?.settings?.()?.gpaModel;
if (curModel && SHSIDGPA?.sanitizeState) {
const cleanModel = SHSIDGPA.sanitizeState(curModel);
if (JSON.stringify(cleanModel) !== JSON.stringify(curModel)) {
globalThis.Store.setSettings({ gpaModel: cleanModel });
}
}
migrateInlineAttachmentsToBlobStore(globalThis.Store).catch(() => {});
installStoreSpillGuard(globalThis.Store);
initRuntimeAutophagy({ store: globalThis.Store, onRefresh: () => globalThis.App?.refresh?.() });
initGlassFx();
} catch (_) {}
registerChunk('study', {
renderStudy: renderStudyFeature,
renderToday: renderTodayView,
resetTodayState,
renderTasks: renderTasksView,
resetTasksViewState,
renderHomeDesk,
renderHomeRail,
renderLiveHomeWidgets,
computeHomeContextStats,
openWidgetCustomizer,
openUserProfileModal,
drawGenderFigureCanvas,
renderTimetable: renderTimetableView,
renderSettings: renderSettingsView,
openSubjectsManager,
maybeOnboard: maybeLaunchOnboarding,
startOnboard: startOnboarding,
renderPrivacyCard,
computeCourseOpuses,
compileSubjectBroadsheet,
recordUsageHeartbeat,
startUsageTracker,
syncOpfsMirror,
linkLocalVaultFile,
writeLinkedVaultFile,
getDurabilityStatus,
BUILTIN_PRESETS,
listPresets,
resolvePresetManifest,
scrubHomeworkPaste,
enqueueParserSample,
flushParserTelemetry,
getTelemetryNotice,
openAlarmPanel,
showRingingAlarm,
closeRingingAlarm,
checkDueAlarms,
formatDayKeyLocal,
getNextUpcomingAlarm,
getUnreadNotificationCount,
saveCustomAlarm,
syncOverdueNotifications,
toggleNotificationCenter,
openNotificationCenter,
closeNotificationCenter,
startPixelChime,
stopPixelChime,
openPixelDatePicker,
openPixelTimePicker,
closePixelPickers,
isPixelPickerOpen,
openCommandPalette,
openTaskEditor,
openEventDialog,
renderMonthDrawer,
renderForecastPane,
renderMatrixPane,
renderTasksCorrectionDesk,
renderContextualTipBanner,
recordFeatureInteraction,
hasFeatureInteraction,
dismissContextualTip,
resetContextualTipsState,
selectContextualTipForPage,
getContextualTipsPref,
setContextualTipsPref,
openHolidaysManagerModal,
applyHolidayDeadlineAdjustments,
registerHolidayWithAutoShift,
resolveHolidaySafeDueDate,
renderFastNotesList,
activateGalaxyStage,
resetNotesFilterState,
installStoreSpillGuard,
getDriverTelemetry,
measureLocalStorageBytes,
runSilentAutophagySweep,
isFluxMode,
setFluxMode,
initRuntimeAutophagy,
AUTOPHAGY_HIGH_WATER,
AUTOPHAGY_LOW_WATER,
HOLLOW_IDLE_HIBERNATE_MS,
WORKER_IDLE_TERMINATE_MS,
LS_FLUX_PREF
});
globalThis.TimetableImport = {
open: openTimetableImport,
readPdf: readPdfDocument,
commit: commitTimetableImport
};
globalThis.TimetableParse = {
parsePages,
parseText,
parseLines: parseText,
dayOf
};
globalThis.TimetableOCR = {
recognize: recognizeImageFile,
recogniseCanvas: recognizeCanvas,
close: closeOcrWorker
};
});
__req("study-entry.js");
})();
//# sourceMappingURL=study.js.map