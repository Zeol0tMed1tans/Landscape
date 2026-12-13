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
CALC.CATEGORIES = ['homework', 'test', 'project', 'exam'];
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
project: emptyGroup('project'), exam: emptyGroup('exam')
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
{ id: 'c', min: 60, max: 67.999999, badge: 'C', letter: 'C/C-', base: 2.6, unweighted: 2 },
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
return [lev('S', credit, -0.5), lev('S+', credit, -0.4), lev('H', credit, -0.2), lev('H+', credit, -0.1)]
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
return [lev('S', credit, -0.5), lev('H', credit, -0.2), lev('AL', credit, 0), lev('AP', credit, 0)];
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
slot('elec', loc('Elective', '选修'), 3, 'percent', G9_ELECTIVES, 'schoolNoPlus'),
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
slot('sci1', loc('Science 1', '科学 1'), 4, 'percent', G10_SCIENCES, 'schoolNoPlus'),
slot('sci2', loc('Science 2', '科学 2'), 4, 'percent', G10_SCIENCES, 'schoolNoPlus'),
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
var input = { course: -1, level: slotDef.levels[0].id, score: '', credit: '', customGpa: '' };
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
var value = hasCustom ? Number(cgRaw) : Math.max(0, score.base + (level.offset || 0));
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
const lessonsByDay = input?.lessonsByDay || {};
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
const capLeft = d === 0 ? remainingTodayCap : dailyCapMins;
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
__def("core/valley-state.js", function(__req, __exp) {
const { getStore } = __req("core/env.js");
const { getValleyPref, setValleyPref } = __req("core/valley-pref.js");
const { IS_RELEASE_BUILD } = __req("engines/build.js");

const VALLEY_SEASONS = ['spring', 'summer', 'autumn', 'winter'];
const LS_VALLEY_SEASON = 'sp.v10.valley_season';
function getValleySeasonPref() {
try {
const s = localStorage.getItem(LS_VALLEY_SEASON);
if (VALLEY_SEASONS.includes(s)) return s;
} catch (_) {}
return 'auto';
}
function setValleySeasonOverride(mode) {
const clean = VALLEY_SEASONS.includes(mode) ? mode : 'auto';
try {
if (clean === 'auto') localStorage.removeItem(LS_VALLEY_SEASON);
else localStorage.setItem(LS_VALLEY_SEASON, clean);
} catch (_) {}
return clean;
}
const LS_QUEST_BONUS = 'sp.v10.quest_bonus';
const LS_VALLEY_SALT = 'sp.v10.valley_salt';
const VALLEY_PEPPER = 'noema-v10-fairhaven-hearth-263';
const MAX_SESSION_MINS = 180;
const MAX_DAILY_FOCUS_MINS = 720;
const FUTURE_SKEW_MS = 5 * 60 * 1000;
let integrityRevertLatch = null;
function resetValleyIntegrityState() {
integrityRevertLatch = null;
}
if (typeof globalThis !== 'undefined') {
globalThis.__LANDSCAPE_RESET_VALLEY__ = resetValleyIntegrityState;
}
function sealHash32(input) {
let h = 2166136261 >>> 0;
const s = `${VALLEY_PEPPER}|${String(input || '')}`;
for (let i = 0; i < s.length; i++) {
h ^= s.charCodeAt(i);
h = Math.imul(h, 16777619) >>> 0;
}
h ^= h >>> 16;
h = Math.imul(h, 0x85ebca6b) >>> 0;
h ^= h >>> 13;
h = Math.imul(h, 0xc2b2ae35) >>> 0;
h ^= h >>> 16;
return (h >>> 0).toString(16).padStart(8, '0');
}
function getValleySalt(store) {
try {
const devId = store?.deviceId?.() || getStore()?.deviceId?.();
if (devId) return String(devId);
} catch (_) {}
try {
const existing = localStorage.getItem(LS_VALLEY_SALT);
if (existing) return existing;
const generated = `vs_${sealHash32(`${Date.now()}:${Math.random()}`)}`;
localStorage.setItem(LS_VALLEY_SALT, generated);
return generated;
} catch (_) {}
return 'v10-local-salt';
}
function mintValleySeal(salt, payload) {
const qb = Math.max(0, Math.min(4, Number(payload.questBonus) || 0));
const vf = Math.max(0, Math.min(4, Number(payload.valleyFloor) || 0));
const lush = payload.lushTrees ? 1 : 0;
const done = Math.max(0, Math.floor(Number(payload.anchorDone) || 0));
const fc = Math.max(0, Math.floor(Number(payload.anchorFocusCount) || 0));
const body = `v1.${qb}.${vf}.${lush}.${done}.${fc}`;
return `${body}.${sealHash32(`${salt}|${body}`)}`;
}
function verifyValleySeal(sealStr, salt, st, currentDoneLifetime) {
if (typeof sealStr !== 'string') return false;
const parts = sealStr.split('.');
if (parts.length !== 7 || parts[0] !== 'v1') return false;
const qb = Number(parts[1]);
const vf = Number(parts[2]);
const lush = Number(parts[3]);
const anchorDone = Number(parts[4]);
const anchorFc = Number(parts[5]);
const tag = parts[6];
if (![qb, vf, lush, anchorDone, anchorFc].every((n) => Number.isInteger(n) && n >= 0)) return false;
if (!/^[0-9a-f]{8}$/.test(tag)) return false;
const body = `v1.${qb}.${vf}.${lush}.${anchorDone}.${anchorFc}`;
if (sealHash32(`${salt}|${body}`) !== tag) return false;
const rawQb = Number(st?.valleyQuestBonus) || 0;
const rawVf = Number(st?.valleyFloor) || 0;
const rawLush = Boolean(st?.valleyLushTrees) ? 1 : 0;
if (qb !== rawQb || vf !== rawVf || lush !== rawLush) return false;
if (anchorDone > currentDoneLifetime) return false;
return true;
}
function claimQuestBonus(storeOverride) {
const store = storeOverride || getStore();
const prevState = computeValleyState(store);
const verifiedBonus = prevState.questBonus || 0;
const verifiedFloor = prevState.lifetimeFloor || 0;
const nextBonus = Math.min(4, verifiedBonus + 1);
const nextFloor = Math.min(4, Math.max(verifiedFloor + 1, nextBonus));
const sessList = (store?.all?.('studySessions') || []).filter((x) => x && !x._del);
const salt = getValleySalt(store);
const seal = mintValleySeal(salt, {
questBonus: nextBonus,
valleyFloor: nextFloor,
lushTrees: true,
anchorDone: prevState.doneLifetime || 0,
anchorFocusCount: sessList.length
});
integrityRevertLatch = null;
try { localStorage.setItem(LS_QUEST_BONUS, '1'); } catch (_) {}
try {
store?.setSettings?.({
valleyQuestBonus: nextBonus,
valleyFloor: nextFloor,
valleyLushTrees: true,
valleyIntegritySeal: seal
});
} catch (_) {}
const world = computeValleyState(store);
return {
prosperityTier: world.prosperityTier,
lushTrees: world.lushTrees,
questBonus: world.questBonus
};
}
function getActiveValleySeason(date = new Date()) {
const ov = getValleySeasonPref();
if (ov !== 'auto') return ov;
const d = date instanceof Date ? date : new Date();
const dayNum = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
return VALLEY_SEASONS[((dayNum % 4) + 4) % 4];
}
function parseHm(hhmm) {
const m = String(hhmm || '').match(/^(\d{1,2}):(\d{2})/);
return m ? Number(m[1]) * 60 + Number(m[2]) : NaN;
}
function dayKeyFromNow(now) {
const d = new Date(now);
const y = d.getFullYear();
const m = String(d.getMonth() + 1).padStart(2, '0');
const day = String(d.getDate()).padStart(2, '0');
return `${y}-${m}-${day}`;
}
function daysBetweenKeys(aKey, bKey) {
if (!aKey || !bKey) return 999;
const t1 = Date.parse(`${aKey}T00:00:00Z`);
const t2 = Date.parse(`${bKey}T00:00:00Z`);
if (!Number.isFinite(t1) || !Number.isFinite(t2)) return 999;
return Math.round((t2 - t1) / 86400000);
}
function resolveSubjMeta(store, rawId, fallbackName = '', fallbackColor = '#3b82f6') {
const sid = String(rawId || '');
if (!sid) return null;
const sub = store?.subjectById?.(sid);
return {
id: sid,
name: (store?.subjectName?.(sid) || sub?.name || fallbackName || 'Study').trim(),
color: (store?.subjectColor?.(sid) || sub?.color || fallbackColor || '#3b82f6')
};
}
function computeValleyState(store, focusState = null, now = Date.now()) {
const today = dayKeyFromNow(now);
const nowMin = new Date(now).getHours() * 60 + new Date(now).getMinutes();
const ttRows = (store?.all?.('timetable') || []).filter((r) => r && !r._del);
const activeSubjects = store?.activeSubjects?.() || [];
const cur = store?.currentPeriod?.();
const nxt = store?.nextPeriod?.();
let currentSubject = null;
let upcomingSubject = null;
let minsUntil = null;
let clockStatus = ttRows.length ? 'calm' : 'waiting';
if (cur?.entry) {
currentSubject = resolveSubjMeta(store, cur.subjectId || cur.entry.subjectId, cur.entry.subjectName);
clockStatus = 'in_class';
}
if (nxt?.entry) {
const startMin = parseHm(nxt.start || nxt.period?.start);
const diff = Number.isFinite(startMin) ? (startMin - nowMin) : NaN;
if (Number.isFinite(diff) && diff >= 0 && diff <= 20) {
upcomingSubject = resolveSubjMeta(store, nxt.subjectId || nxt.entry.subjectId, nxt.entry.subjectName);
minsUntil = Math.max(1, diff);
if (diff <= 15 && clockStatus !== 'in_class') clockStatus = 'class_soon';
}
}
const focusRunning = Boolean(focusState?.active && focusState?.running);
const computedElapsed = Number.isFinite(focusState?.elapsedMin)
? Math.max(0, Number(focusState.elapsedMin))
: (focusState?.totalSec
? Math.max(0, Math.floor((Number(focusState.totalSec) - Number(focusState.remainSec ?? focusState.totalSec)) / 60))
: 0);
const hearthStage = !focusRunning ? 0 : (computedElapsed >= 25 ? 3 : computedElapsed >= 10 ? 2 : 1);
const companionPosture = focusRunning ? 'reading_together' : 'ambient';
const hw = (store?.all?.('homework') || []).filter((x) => x && !x._del);
const td = (store?.all?.('todos') || []).filter((x) => x && !x._del);
const sess = (store?.all?.('studySessions') || []).filter((x) => x && !x._del);
let openTasks = 0;
let overdueTasks = 0;
let doneRecent = 0;
let doneLifetime = 0;
let focusMinsWeek = 0;
const perSubj = {};
const ensureSubj = (sid) => {
const k = String(sid || '');
if (!k) return null;
if (!perSubj[k]) {
perSubj[k] = { openTasks: 0, doneWeek: 0, overdueTasks: 0, focusMins: 0, nextClassMins: null, state: 'resting' };
}
return perSubj[k];
};
for (const s of activeSubjects) ensureSubj(s.id);
for (const h of hw) {
const isDone = h.status === 'done';
const b = ensureSubj(h.subjectId);
if (isDone) {
doneLifetime++;
const dk = String(h.completedAt || h.updatedAt || h.createdAt || '').slice(0, 10);
if (daysBetweenKeys(dk, today) <= 14) {
doneRecent++;
if (b && daysBetweenKeys(dk, today) <= 7) b.doneWeek++;
} else if (!dk) {
doneRecent++;
if (b) b.doneWeek++;
}
} else {
openTasks++;
if (b) b.openTasks++;
if (h.dueDate && h.dueDate < today) {
overdueTasks++;
if (b) b.overdueTasks++;
}
}
}
for (const item of td) {
const isDone = Boolean(item.done);
const b = ensureSubj(item.subjectId);
if (isDone) {
doneLifetime++;
const dk = String(item.completedAt || item.updatedAt || item.createdAt || '').slice(0, 10);
if (!dk || daysBetweenKeys(dk, today) <= 14) {
doneRecent++;
if (b && (!dk || daysBetweenKeys(dk, today) <= 7)) b.doneWeek++;
}
} else {
openTasks++;
if (b) b.openTasks++;
if (item.dueDate && item.dueDate < today) {
overdueTasks++;
if (b) b.overdueTasks++;
}
}
}
const enforceIntegrity = IS_RELEASE_BUILD || Boolean(globalThis.__LANDSCAPE_ENFORCE_VALLEY_INTEGRITY__);
let forgedSessions = 0;
let clampedDayOverflow = false;
const maxAllowedDay = dayKeyFromNow(now + FUTURE_SKEW_MS);
const dayFocusTotals = {};
for (const ss of sess) {
if (!enforceIntegrity) {
const mins = Math.max(0, Number(ss.minutes) || 0);
const dk = String(ss.date || ss.createdAt || '').slice(0, 10);
if (!dk || daysBetweenKeys(dk, today) <= 7) {
focusMinsWeek += mins;
const b = ensureSubj(ss.subjectId);
if (b) b.focusMins += mins;
}
if (mins >= 10) doneLifetime++;
continue;
}
const rawMins = Number(ss.minutes);
if (!Number.isFinite(rawMins) || rawMins < 0 || rawMins > MAX_SESSION_MINS) {
forgedSessions++;
continue;
}
if (ss.createdAt) {
const ts = Date.parse(String(ss.createdAt));
if (!Number.isFinite(ts) || ts > now + FUTURE_SKEW_MS) {
forgedSessions++;
continue;
}
}
const rawDate = ss.date ? String(ss.date).slice(0, 10) : '';
const createdDay = ss.createdAt ? String(ss.createdAt).slice(0, 10) : '';
if (rawDate && (!/^\d{4}-\d{2}-\d{2}$/.test(rawDate) || rawDate > maxAllowedDay)) {
forgedSessions++;
continue;
}
const dk = rawDate || (createdDay && /^\d{4}-\d{2}-\d{2}$/.test(createdDay) ? createdDay : '');
if (dk && dk > maxAllowedDay) {
forgedSessions++;
continue;
}
const bucketKey = dk || today;
const usedToday = dayFocusTotals[bucketKey] || 0;
const countedMins = Math.min(rawMins, Math.max(0, MAX_DAILY_FOCUS_MINS - usedToday));
if (rawMins > countedMins) clampedDayOverflow = true;
dayFocusTotals[bucketKey] = usedToday + countedMins;
if (!dk || daysBetweenKeys(dk, today) <= 7) {
focusMinsWeek += countedMins;
const b = ensureSubj(ss.subjectId);
if (b) b.focusMins += countedMins;
}
if (countedMins >= 10) doneLifetime++;
}
const effortMood = focusRunning ? 'focused' : (overdueTasks >= 2 ? 'busy' : 'calm');
const rollingScore = doneRecent * 2 + Math.floor(focusMinsWeek / 20);
const rawTier = rollingScore >= 24 ? 4 : rollingScore >= 14 ? 3 : rollingScore >= 6 ? 2 : rollingScore >= 1 ? 1 : 0;
const st = store?.settings?.() || {};
const salt = getValleySalt(store);
const earnedFloor = doneLifetime >= 12 ? 2 : doneLifetime >= 4 ? 1 : 0;
const rawQuestBonus = Number(st.valleyQuestBonus) || 0;
const rawSavedFloor = Number(st.valleyFloor) || 0;
const rawLush = Boolean(st.valleyLushTrees);
let lsLush = false;
try { lsLush = localStorage.getItem(LS_QUEST_BONUS) === '1'; } catch (_) {}
const boostClaimed = rawQuestBonus > 0 || rawSavedFloor > earnedFloor || rawLush || lsLush;
const sealValid = boostClaimed ? verifyValleySeal(st.valleyIntegritySeal, salt, st, doneLifetime) : false;
const tamperDetected = enforceIntegrity && ((boostClaimed && !sealValid) || forgedSessions > 0 || clampedDayOverflow);
let questBonus = rawQuestBonus;
let savedFloor = rawSavedFloor;
let lushTrees = Boolean(rawLush || rawQuestBonus > 0 || lsLush);
if (tamperDetected) {
questBonus = 0;
savedFloor = earnedFloor;
lushTrees = false;
try { localStorage.removeItem(LS_QUEST_BONUS); } catch (_) {}
if (rawQuestBonus > 0 || rawSavedFloor > earnedFloor || rawLush || st.valleyIntegritySeal) {
try {
store?.setSettings?.({
valleyQuestBonus: 0,
valleyFloor: earnedFloor,
valleyLushTrees: false,
valleyIntegritySeal: ''
});
} catch (_) {}
}
integrityRevertLatch = { at: now, salt };
}
const latchedRevert = Boolean(
integrityRevertLatch
&& integrityRevertLatch.salt === salt
&& Math.abs(now - integrityRevertLatch.at) < 2000
);
const integrityReverted = enforceIntegrity ? Boolean(tamperDetected || latchedRevert) : false;
const lifetimeFloor = Math.min(4, Math.max(savedFloor, earnedFloor, questBonus));
const prosperityTier = Math.min(4, Math.max(lifetimeFloor, rawTier));
const subjectVitality = {};
for (const [sid, bucket] of Object.entries(perSubj)) {
if (upcomingSubject && upcomingSubject.id === sid) bucket.nextClassMins = minsUntil;
else if (currentSubject && currentSubject.id === sid) bucket.nextClassMins = 0;
if (bucket.nextClassMins !== null && bucket.nextClassMins <= 20) bucket.state = 'upcoming';
else if (bucket.doneWeek > 0 || bucket.focusMins >= 25) bucket.state = 'thriving';
else if (bucket.overdueTasks > 0) bucket.state = 'busy';
else bucket.state = 'resting';
subjectVitality[sid] = bucket;
subjectVitality[`ps_${sid}`] = bucket;
}
const milo = {
name: 'Milo',
scarfColor: upcomingSubject?.color || currentSubject?.color || '#3b82f6',
posture: companionPosture === 'reading_together'
? 'reading_together'
: clockStatus === 'class_soon'
? 'waiting_gate'
: effortMood === 'busy'
? 'book_stack'
: 'ambient'
};
const pip = {
name: 'Pip',
posture: companionPosture === 'reading_together' ? 'reading_together' : 'gardening'
};
const nori = {
name: 'Nori',
unlocked: prosperityTier >= 4
};
let activeCottage = currentSubject || upcomingSubject || null;
if (!activeCottage && activeSubjects.length) {
const busySub = activeSubjects.find((s) => (perSubj[s.id]?.openTasks || 0) > 0) || activeSubjects[0];
activeCottage = resolveSubjMeta(store, busySub.id);
}
return {
clocktower: {
status: clockStatus,
currentSubject,
upcomingSubject,
minsUntil
},
hearthStage,
companionPosture,
effortMood,
prosperityTier,
lifetimeFloor,
questBonus,
lushTrees,
integrityReverted,
rollingScore,
openTasks,
overdueTasks,
doneRecent,
doneLifetime,
focusMinsWeek,
companions: { milo, pip, nori },
activeCottage,
subjectVitality
};
}
function computeHollowMaterials(storeOverride) {
const store = storeOverride || getStore();
const sess = (store?.all?.('studySessions') || []).filter((x) => x && !x._del);
const hw = (store?.all?.('homework') || []).filter((x) => x && !x._del && x.status === 'done');
const td = (store?.all?.('todos') || []).filter((x) => x && !x._del && x.done);
const notes = (store?.all?.('folio_note') || []).filter((x) => x && !x._del && !x.unspoken);
const rawNotes = (store?.all?.('notes') || []).filter((x) => x && !x._del && !x.unspoken);
const focusMins = sess.reduce((acc, s) => acc + Math.max(0, Number(s.minutes) || 0), 0);
const timber = 4 + Math.floor(focusMins / 15) + hw.length * 2;
const stone = 3 + hw.length * 2 + td.length * 2;
const winterglass = 2 + notes.length + rawNotes.length;
return { timber, stone, winterglass };
}
function formatValleyStatus(vState, zh = false) {
if (!vState) return '';
if (vState.companionPosture === 'reading_together') {
return zh
? 'Milo 与 Pip 正陪你守夜于炉火之侧。'
: 'Milo & Pip are keeping the quiet vigil beside you.';
}
if (vState.clocktower?.status === 'class_soon' && vState.clocktower.upcomingSubject) {
const { name } = vState.clocktower.upcomingSubject;
const m = vState.clocktower.minsUntil ?? 10;
return zh
? `Milo 系上了${name}冬巾 —— ${m} 分钟后入席。`
: `Milo holds the ${name} scarf — ${m}m until the hour.`;
}
if (vState.prosperityTier >= 4) {
return zh
? '寂谷修筑 ${vState.prosperityTier} 阶 · Nori 栖息于冬灯之下。'.replace('${vState.prosperityTier}', String(vState.prosperityTier))
: 'Hollow Stewardship Tier 4 · Nori rests beneath the winter lantern.';
}
if (vState.prosperityTier >= 3) {
return zh
? '寂谷修筑 3 阶 · 冬夜石砌工坊微光长明。'
: 'Hollow Stewardship Tier 3 · Winter stone workshop keeps its lantern lit.';
}
if (vState.effortMood === 'busy') {
return zh
? 'Milo 捧着旧册静立廊下 —— 随时可抉择延后或遗忘。'
: 'Milo carries bound traces — defer or let unresolved burdens be forgotten anytime.';
}
return zh
? `寂谷修筑 ${vState.prosperityTier} 阶 · 雪落无声，静候落笔。`
: `Hollow Stewardship Tier ${vState.prosperityTier} · Snow settles quietly over what endures.`;
}
Object.defineProperty(__exp, "getValleySeasonPref", { enumerable: true, get: () => getValleySeasonPref });
Object.defineProperty(__exp, "setValleySeasonOverride", { enumerable: true, get: () => setValleySeasonOverride });
Object.defineProperty(__exp, "resetValleyIntegrityState", { enumerable: true, get: () => resetValleyIntegrityState });
Object.defineProperty(__exp, "claimQuestBonus", { enumerable: true, get: () => claimQuestBonus });
Object.defineProperty(__exp, "getActiveValleySeason", { enumerable: true, get: () => getActiveValleySeason });
Object.defineProperty(__exp, "computeValleyState", { enumerable: true, get: () => computeValleyState });
Object.defineProperty(__exp, "computeHollowMaterials", { enumerable: true, get: () => computeHollowMaterials });
Object.defineProperty(__exp, "formatValleyStatus", { enumerable: true, get: () => formatValleyStatus });
Object.defineProperty(__exp, "VALLEY_SEASONS", { enumerable: true, get: () => VALLEY_SEASONS });
Object.defineProperty(__exp, "getValleyPref", { enumerable: true, get: () => getValleyPref });
Object.defineProperty(__exp, "setValleyPref", { enumerable: true, get: () => setValleyPref });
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
__def("features/study/study-i18n.js", function(__req, __exp) {
const { isZh, t } = __req("core/i18n.js");
const STUDY_DICT = {
en: {
set_appearance: 'Appearance & Language',
set_accent: 'Accent',
set_pixel: 'Pixel Palette',
set_density: 'Density',
set_seasonal: 'Winter Solstice Decor',
set_snow: 'Pixel Snow',
set_valley: 'The Hollow',
set_sfx: 'Sound Effects',
set_about: 'About',
set_replay_guide: 'Let My Past Be Forgotten',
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
set_import_merge: 'Weave Into Memory',
set_import_replace: 'Overwrite & Forget Old',
set_reset_data: 'Let All Local Records Be Forgotten',
set_reset_confirm: 'Create a silent local snapshot and let all Landscape records on this device be forgotten? Paired sync rooms stay untouched.',
set_sync_now: 'Sync now',
set_unpair: 'Disconnect',
set_export: 'Export JSON',
set_import: 'Import JSON',
set_display_name: 'Name in Ledger',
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
studio_focus: 'Vigil',
studio_focus_desc: 'Keeping watch over an hour, stopwatch, log & silent cadence',
studio_records: 'Standing',
studio_records_desc: 'Institutional standing breakdown, SHSID GPA (Art=1) & veilable ledger',
studio_math: 'Principia',
studio_math_desc: '6-col scientific evaluator, equation solver, grapher & units',
studio_recall: 'Remembrance',
studio_recall_desc: 'FSRS spaced recall against forgetting, vocabulary & mistake scars',
studio_writing: 'Fable & Prose',
studio_writing_desc: 'Manuscript outline, CJK + word count & MLA/APA citations',
studio_utils: 'Remnants & Constants',
studio_utils_desc: 'Countdown horizons, attendance, reading, formulas, elements & subjects',
breath_title: 'Take one calm breath before starting',
qc_show_hint: 'Show Hint',
qc_hide_hint: 'Hide Hint',
qc_try_example: 'Try Example',
notes_fast_list: 'Memories · Fast List',
notes_new: '+ New memory',
notes_search_ph: 'Search preserved titles, text or tags…',
notes_starred: 'Starred',
notes_empty: 'Nothing preserved here yet. Tap "+ New memory" to keep a trace.',
notes_body: 'Memories',
valley_almanac: 'Hollow Chronicle',
valley_enable_btn: 'Unveil The Hollow',
valley_disabled_msg: 'The Hollow rests unseen. Unveil it anytime to keep the winter quiet and structures you preserved.',
valley_clock: 'Clocktower',
valley_hearth: 'Hearth',
valley_prosperity: 'Stewardship',
valley_open_village: 'Enter The Hollow →',
valley_lush: 'Lush Pines',
valley_spring: 'Spring Thaw',
valley_summer: 'Summer Solstice',
valley_autumn: 'Autumn Ash',
valley_winter: 'Winter Stillness',
replay_guide_btn: 'Begin Anew (Forget the Past)',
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
alarm_save: 'Preserve Bell',
alarm_delete: 'Forget',
alarm_label_ph: 'e.g. Pack Physics lab notebook',
alarm_days_label: 'Repeat',
alarm_link_label: 'Subject (optional)',
alarm_none_link: 'General',
alarm_next_bell: 'Next Bell',
alarm_cmd_meta: 'Apple-simple Pixel Study Bell & ICTA alerts',
back_to_study: '← Atelier',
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
budget_title: 'Weight of Tonight',
budget_title_today: 'Weight of Today',
budget_calm: 'Light weight. Keep your stillness.',
budget_steady: 'Measured weight. Hold to three decisions.',
budget_steady_today: 'Measured weight. Hold to three decisions.',
budget_heavy: 'Heavy weight. Defer or let one burden be forgotten.',
budget_clear: 'Nothing weighs on tonight.',
budget_clear_today: 'Nothing weighs on today.',
budget_custom: 'Custom',
budget_custom_ph: 'e.g. 6h',
budget_custom_err: 'Enter 15m–12h (e.g. 6h, 1.5h, 45m).',
top3_title: 'Three Decisions',
top3_title_today: 'Three Decisions',
see_all_tasks: 'See all ({n})',
month_toggle: 'Month view',
hide_month: 'Hide month',
add_event: '+ Event',
digest_title: 'Preserved Hours',
digest_val: '{mins}m preserved · {done} resolved',
task_open: 'Open',
task_soon: 'Due Soon',
task_exams: 'Exams & Tests',
task_done: 'Completed',
task_all_subj: 'All subjects',
task_tab_list: 'List',
task_tab_forecast: 'Forecast',
task_tab_matrix: 'Matrix',
forgive_title: '{n} Unresolved Burdens Remain',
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
set_valley: '寂谷',
set_sfx: '像素音效',
set_about: '关于',
set_replay_guide: '任过往归于遗忘',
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
set_import_mode: '请选择如何将此 JSON 档案织入记忆：',
set_import_merge: '织入现有记忆',
set_import_replace: '覆盖并遗忘旧录',
set_reset_data: '任本机所有记录归于遗忘',
set_reset_confirm: '创建本地恢复点并任此设备上的全部记录归于遗忘？已配对的同步房间不受影响。',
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
studio_focus: '守夜',
studio_focus_desc: '守望一小时、秒表、时辰录与静默节律',
studio_records: '位阶与衡度',
studio_records_desc: '成绩位阶、SHSID GPA (Art=1 与自定义学分) 及可缄默成绩单',
studio_math: '公理与推演',
studio_math_desc: '6 列科学计算器、方程求解、函数绘图与换算',
studio_recall: '回响 · 抗遗忘',
studio_recall_desc: 'FSRS 间隔回响、词汇本与错题伤痕',
studio_writing: '寓言与篇章',
studio_writing_desc: '手稿大纲、中英字数统计与引用体例',
studio_utils: '常数与遗物',
studio_utils_desc: '远期倒计时、考勤、阅读录、公式表、元素周期表与科目',
breath_title: '开始前先做一次深呼吸',
qc_show_hint: '显示提示',
qc_hide_hint: '隐藏提示',
qc_try_example: '填入示例',
notes_fast_list: '记忆 · 静录列表',
notes_new: '+ 新建记忆',
notes_search_ph: '搜索已留存的标题、正文或标签…',
notes_starred: '星标',
notes_empty: '此处尚无留存之物。点击“+ 新建记忆”记下一痕。',
notes_body: '记忆',
valley_almanac: '寂谷纪略',
valley_enable_btn: '开启寂谷',
valley_disabled_msg: '寂谷现已隐去。随时可重开此境，守住冬夜与所留存之筑。',
valley_clock: '钟楼',
valley_hearth: '壁炉',
valley_prosperity: '营建',
valley_open_village: '步入寂谷 →',
valley_lush: '常青深松',
valley_spring: '初融春雪',
valley_summer: '夏至夜灯',
valley_autumn: '秋尽灰烬',
valley_winter: '冬至寂雪',
replay_guide_btn: '重启此门（遗忘旧日）',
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
alarm_save: '留存响铃',
alarm_delete: '遗忘',
alarm_label_ph: '例：带物理实验记录本',
alarm_days_label: '重复',
alarm_link_label: '关联科目（可选）',
alarm_none_link: '通用',
alarm_next_bell: '下一响铃',
alarm_cmd_meta: '极简像素学习闹钟与测验同步提醒',
back_to_study: '← 返回研习斋',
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
budget_calm: '负重尚轻，守住静默。',
budget_steady: '负重可控，守此三项抉择。',
budget_steady_today: '负重可控，守此三项抉择。',
budget_heavy: '负重过沉，延后或遗忘一事。',
budget_clear: '今夜无事相迫。',
budget_clear_today: '今日无事相迫。',
budget_custom: '自定义',
budget_custom_ph: '如 6h',
budget_custom_err: '请输入 15m–12h（如 6h、1.5h、45m）。',
top3_title: '三项抉择',
top3_title_today: '三项抉择',
see_all_tasks: '查看全部 ({n})',
month_toggle: '月视图',
hide_month: '收起月视图',
add_event: '+ 日程',
digest_title: '已留存时辰',
digest_val: '已留存 {mins} 分钟 · 了结 {done} 项',
task_open: '待完成',
task_soon: '近期截止',
task_exams: '测验/大考',
task_done: '已完成',
task_all_subj: '全部科目',
task_tab_list: '列表',
task_tab_forecast: '工作量预测',
task_tab_matrix: '四象限',
forgive_title: '{n} 项旧日未决之重',
forgive_sub: '作出抉择：纳入今夜、延至明日，或任其遗忘。',
forgive_sub_today: '作出抉择：纳入今日、延至明日，或任其遗忘。',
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
el('div', 'card__title', el('span', { text: zh ? '旧忆回响 · 关联上下文' : 'Echoes · Related Context' })),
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
const sessions = store.all('studySessions').filter((s) => !s._del).slice().reverse();
const totalMins = sessions.reduce((acc, s) => acc + (Number(s.minutes) || 0), 0);
slot.appendChild(el('div', 'card card--pad stack',
el('div', 'row row--between',
el('strong', { text: isZh() ? '学习记录' : 'Study Sessions' }),
el('span', { className: 'chip chip--accent mono', text: `${sessions.length} · ${u.fmtMinutes(totalMins)}` })
),
...(sessions.length ? sessions.slice(0, 20).map((s) => el('div', 'kv-row',
el('div', null,
el('strong', { text: s.note || store.subjectName(s.subjectId) || 'Focus' }),
el('div', { className: 'cmdk__meta', text: s.date || '' })
),
el('span', { className: 'mono chip', text: `${s.minutes || 0}m` })
)) : [el('div', { className: 'empty', text: t('task_empty') })])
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
const gridCols = { gridTemplateColumns: 'minmax(115px, 1.3fr) minmax(70px, 0.7fr) minmax(78px, 0.8fr) minmax(66px, 0.6fr) minmax(82px, 0.75fr)' };
const rowsEl = el('div', 'stack');
rowsEl.appendChild(el('div', { className: 'gpa-slot', style: gridCols },
el('span', { className: 'field__label', text: isZh() ? '课程' : 'Subject' }),
el('span', { className: 'field__label', text: isZh() ? '等级' : 'Level' }),
el('span', { className: 'field__label', text: isZh() ? '分数' : 'Score' }),
el('span', { className: 'field__label', text: isZh() ? '学分' : 'Credits' }),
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
rowsEl.appendChild(el('div', { className: 'gpa-slot', style: gridCols },
el('div', null,
el('strong', { text: slotTitle }),
badgeEl
),
lvlSel,
scoreInp,
credInp,
customGpaInp
));
}
root.appendChild(el('div', 'card card--pad stack',
el('div', 'row row--wrap row--between', gradeSel, schSel, semSeg),
hero,
rowsEl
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
const { clearAllAttachmentBlobs, deleteAttachmentBlob, getAttachmentBlob, getAttachmentStorageQuota, putAttachmentBlob, requestPersistentAttachmentQuota } = __req("core/attachment-blob-store.js");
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
const noteDataUrl = storageMode !== 'idb' && sizeNum <= INLINE_ATTACHMENT_MAX_BYTES ? (att.dataUrl || '') : '';
const payload = {
...(existing && !existing._del ? existing : {}),
id: noteId,
_del: false,
title: `[${att.name}] ${taskSpec?.title || 'Burden'}`,
body: `Attached to ${taskSpec?.title || 'burden'} (${formatFileSize(sizeNum)})`,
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
async function migrateInlineAttachmentsToBlobStore(storeOverride) {
const store = storeOverride || getStore();
if (!store) return { migrated: 0 };
let migrated = 0;
for (const col of ['homework', 'todos']) {
for (const rec of (store.all?.(col) || [])) {
if (!rec || rec._del || !Array.isArray(rec.attachments) || !rec.attachments.length) continue;
let changed = false;
const nextAtts = [];
for (const att of rec.attachments) {
const sizeNum = Number(att?.size) || 0;
if (att?.id && att.dataUrl && (sizeNum > INLINE_ATTACHMENT_MAX_BYTES || att.dataUrl.length > INLINE_ATTACHMENT_MAX_BYTES)) {
const blob = dataUrlToBlob(att.dataUrl, att.mime);
if (blob) {
await putAttachmentBlob(att.id, blob, { name: att.name, mime: att.mime, size: sizeNum || blob.size });
const stripped = { ...att, storage: 'idb', dataUrl: '', size: sizeNum || blob.size };
nextAtts.push(stripped);
syncAttachmentNote({ id: rec.id, kind: col === 'todos' ? 'todo' : 'homework', title: rec.title || '', subjectId: rec.subjectId || '' }, stripped, store);
changed = true;
migrated++;
continue;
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
if (sizeNum > INLINE_ATTACHMENT_MAX_BYTES || att.dataUrl.length > INLINE_ATTACHMENT_MAX_BYTES) {
const existing = await getAttachmentBlob(att.id);
if (!existing?.blob) {
const blob = dataUrlToBlob(att.dataUrl, att.mime);
if (blob) await putAttachmentBlob(att.id, blob, { name: att.name, mime: att.mime, size: sizeNum || blob.size });
}
store.put('folio_note', {
...n,
attachment: { ...att, storage: 'idb', dataUrl: '' },
updated: Date.now()
});
migrated++;
}
}
if (migrated > 0) store.flush?.();
return { migrated };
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
Object.defineProperty(__exp, "readFileAsAttachment", { enumerable: true, get: () => readFileAsAttachment });
Object.defineProperty(__exp, "migrateInlineAttachmentsToBlobStore", { enumerable: true, get: () => migrateInlineAttachmentsToBlobStore });
Object.defineProperty(__exp, "resolveAttachmentBlob", { enumerable: true, get: () => resolveAttachmentBlob });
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
function renderTaskRow(task, opts = {}) {
const store = getStore();
const u = getU();
const today = u.today();
const tomorrow = u.addDays(today, 1);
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
}, icon('check', 16));
const metaParts = [];
if (task.subjectId) {
const sName = store.subjectName(task.subjectId);
const sCol = store.subjectColor(task.subjectId);
if (sName) {
metaParts.push(el('span', 'taskrow__subj',
el('span', { className: 'taskrow__dot', style: { background: sCol } }),
el('span', { text: sName })
));
}
}
if (task.kind === 'homework' && task.raw?.category && task.raw.category !== 'homework') {
metaParts.push(el('span', { className: 'chip', text: catLabel(task.raw.category) }));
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
if (task.estMinutes) {
metaParts.push(el('span', { className: 'mono', text: `${task.estMinutes}m` }));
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
return el('div', {
className: `taskrow${task.done ? ' is-done' : ''}`,
'data-task-key': `${task.kind}:${task.id}`,
role: 'button',
tabIndex: 0,
onKeydown: (e) => {
if ((e.key === 'Enter' || e.key === ' ') && e.target === e.currentTarget) {
e.preventDefault();
openTaskEditor(task, opts.onMutate);
}
},
onClick: () => openTaskEditor(task, opts.onMutate)
},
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
__def("features/settings/settings-view.js", function(__req, __exp) {
const { clear, el } = __req("ui/dom.js");
const { isZh, setLang, t } = __req("core/i18n.js");
const { getStore, getSync, getU } = __req("core/env.js");
const { ACCENTS, PIXEL_STYLES, THEMES, getAccentPref, getDensityPref, getPixelPref, getScoreVeilPref, getSeasonalPref, getSnowPref, getThemePref, setAccent, setDensity, setPixel, setScoreVeilPref, setSeasonal, setSnow, setTheme } = __req("core/theme.js");
const { openDialog, confirmDialog } = __req("ui/dialog.js");
const { showToast } = __req("ui/toast.js");
const { getValleyPref, setValleyPref } = __req("core/valley-pref.js");
const { startOnboardingLazy } = __req("ui/onboarding-shell.js");
const { getSoundPref, playUiTick, setSoundPref } = __req("core/audio.js");
const { getChunk } = __req("core/chunks.js");
const { ensureStudyLoaded } = __req("core/loader.js");
const { clearCrashSeals, formatDiagnosticSeal, getCrashSeals } = __req("core/crash-seal.js");
const { exportLandscapeIcs, importIcsTransactional } = __req("ics/ics.ts");
const { st: stTr } = __req("features/study/study-i18n.js");
const { clearAllAttachmentBlobs, formatFileSize, getAttachmentStorageQuota, requestPersistentAttachmentQuota } = __req("core/attachments.js");
const { resetHomeDeskDismissState } = __req("features/home/home-desk.js");
const { resetAlarmRuntime } = __req("core/alarms.js");
const RESET_LS_KEYS = [
'landscape.home_desk_dismiss.v1',
'landscape.login_count.v1',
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
await clearAllAttachmentBlobs().catch(() => {});
return true;
}
function openSubjectsManager(onDone) {
const store = getStore();
const u = getU();
const wrap = el('div', 'stack');
const draw = () => {
clear(wrap);
const nameInp = el('input', { type: 'text', className: 'input', placeholder: isZh() ? '新增科目名称…' : 'New subject name…' });
wrap.appendChild(el('div', 'row',
nameInp,
el('button', {
type: 'button',
className: 'btn btn--sm btn--primary',
text: t('add'),
onClick: () => {
const n = nameInp.value.trim();
if (!n) return;
store.addSubject({ name: n, color: u.colorFor(n) });
draw();
}
})
));
for (const s of store.all('subjects')) {
if (s._del) continue;
const colIn = el('input', {
type: 'color',
'data-testid': 'subj-mgr-color-input',
value: /^#[0-9a-f]{6}$/i.test(s.color || '') ? s.color : '#2563eb',
'aria-label': `${store.subjectName(s.id)} color`,
style: { width: '24px', height: '20px', padding: '0', border: '1px solid var(--border)', background: 'transparent', cursor: 'pointer' }
});
colIn.addEventListener('change', () => {
store.patch('subjects', s.id, { color: colIn.value });
getSync()?.now?.();
onDone?.();
});
wrap.appendChild(el('div', 'kv-row',
el('div', 'row',
colIn,
el('span', { text: store.subjectName(s.id) }),
s.archived ? el('span', { className: 'chip', text: isZh() ? '已归档' : 'Archived' }) : null
),
el('div', 'row',
el('button', {
type: 'button',
className: 'btn btn--xs btn--ghost',
text: s.archived ? (isZh() ? '恢复' : 'Restore') : (isZh() ? '归档' : 'Archive'),
onClick: () => { store.patch('subjects', s.id, { archived: !s.archived }); draw(); }
}),
el('button', {
type: 'button',
className: 'btn btn--xs btn--danger',
text: t('delete'),
onClick: () => { store.deleteSubject(s.id); draw(); }
})
)
));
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
function renderSettingsView(onGlobalRefresh, ctx = {}) {
const store = getStore();
const s = store.settings();
const root = el('div', 'stack');
const themeCur = getThemePref();
const themeSeg = el('div', { className: 'seg', role: 'tablist' }, ...THEMES.map((th) => el('button', {
type: 'button',
role: 'tab',
'aria-selected': String(themeCur === th),
className: `seg__btn${themeCur === th ? ' is-active' : ''}`,
text: t(`theme_${th}`),
onClick: () => {
setTheme(th);
onGlobalRefresh?.();
}
})));
const accCur = getAccentPref();
const accRow = el('div', 'chips', ...ACCENTS.map((a) => el('button', {
type: 'button',
className: `chip${accCur === a.id ? ' is-active' : ''}`,
onClick: () => { setAccent(a.id); onGlobalRefresh?.(); }
},
el('span', { className: 'taskrow__dot', style: { background: a.hex } }),
el('span', { text: isZh() ? a.zh : a.en }))));
const pixelCur = getPixelPref();
const pixelSeg = el('div', { className: 'seg', role: 'tablist', 'data-testid': 'pixel-style-seg' }, ...PIXEL_STYLES.map((p) => el('button', {
type: 'button',
role: 'tab',
'aria-selected': String(pixelCur === p.id),
className: `seg__btn${pixelCur === p.id ? ' is-active' : ''}`,
text: isZh() ? p.zh : p.en,
onClick: () => { setPixel(p.id); onGlobalRefresh?.(); }
})));
const denCur = getDensityPref();
const denSeg = el('div', { className: 'seg', role: 'tablist' }, ...['comfortable', 'compact'].map((d) => el('button', {
type: 'button',
role: 'tab',
'aria-selected': String(denCur === d),
className: `seg__btn${denCur === d ? ' is-active' : ''}`,
text: t(`density_${d}`),
onClick: () => { setDensity(d); onGlobalRefresh?.(); }
})));
const seaCur = getSeasonalPref();
const seasonalSeg = el('div', { className: 'seg', role: 'tablist', 'data-testid': 'seasonal-toggle' }, ...[[true, t('seasonal_on')], [false, t('seasonal_off')]].map(([flag, label]) => el('button', {
type: 'button',
role: 'tab',
'aria-selected': String(seaCur === flag),
className: `seg__btn${seaCur === flag ? ' is-active' : ''}`,
text: label,
onClick: () => { setSeasonal(flag); onGlobalRefresh?.(); }
})));
const snowCur = getSnowPref();
const snowSeg = el('div', { className: 'seg', role: 'tablist', 'data-testid': 'snow-toggle' }, ...[[true, t('seasonal_on')], [false, t('seasonal_off')]].map(([flag, label]) => el('button', {
type: 'button',
role: 'tab',
'aria-selected': String(snowCur === flag),
className: `seg__btn${snowCur === flag ? ' is-active' : ''}`,
text: label,
onClick: () => { setSnow(flag); onGlobalRefresh?.(); }
})));
const valleyCur = getValleyPref();
const valleySeg = el('div', { className: 'seg', role: 'tablist', 'data-testid': 'valley-toggle' }, ...[[true, t('seasonal_on')], [false, t('seasonal_off')]].map(([flag, label]) => el('button', {
type: 'button',
role: 'tab',
'aria-selected': String(valleyCur === flag),
className: `seg__btn${valleyCur === flag ? ' is-active' : ''}`,
text: label,
onClick: () => { setValleyPref(flag); onGlobalRefresh?.(); }
})));
const sfxCur = getSoundPref();
const sfxSeg = el('div', { className: 'seg', role: 'tablist', 'data-testid': 'sfx-toggle' }, ...[[true, t('seasonal_on')], [false, t('seasonal_off')]].map(([flag, label]) => el('button', {
type: 'button',
role: 'tab',
'aria-selected': String(sfxCur === flag),
className: `seg__btn${sfxCur === flag ? ' is-active' : ''}`,
text: label,
onClick: () => {
setSoundPref(flag);
if (flag) playUiTick();
onGlobalRefresh?.();
}
})));
const langSeg = el('div', { className: 'seg', role: 'tablist' }, ...[['en', 'English'], ['zh', '中文']].map(([code, label]) => el('button', {
type: 'button',
role: 'tab',
'aria-selected': String((s.lang || 'en') === code),
className: `seg__btn${(s.lang || 'en') === code ? ' is-active' : ''}`,
text: label,
onClick: () => {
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
onGlobalRefresh?.();
});
root.appendChild(el('div', 'card',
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
text: isZh() ? '遗忘吾名' : 'Let My Name Be Forgotten',
onClick: () => {
store.setSettings({ displayName: '', anonymousAgency: true });
nameInp.value = '';
showToast(isZh() ? '已将你的名字付诸遗忘。' : 'Your name has been forgotten.', 'ok');
onGlobalRefresh?.();
}
})
)
),
el('div', 'kv-row', el('span', { text: t('set_theme') }), themeSeg),
el('div', 'kv-row', el('span', { text: stTr('set_accent') }), accRow),
el('div', 'kv-row', el('span', { text: stTr('set_pixel') }), pixelSeg),
el('div', 'kv-row', el('span', { text: stTr('set_density') }), denSeg),
el('div', 'kv-row', el('span', { text: stTr('set_seasonal') }), seasonalSeg),
el('div', 'kv-row', el('span', { text: stTr('set_snow') }), snowSeg),
el('div', 'kv-row', el('span', { text: stTr('set_sfx') }), sfxSeg),
el('div', 'kv-row', el('span', { text: stTr('set_valley') }), valleySeg),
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
const methodSeg = el('div', { className: 'seg', role: 'tablist' }, ...[['mean', isZh() ? '算术平均' : 'Mean'], ['weighted', isZh() ? '加权平均' : 'Weighted']].map(([m, label]) => el('button', {
type: 'button',
role: 'tab',
'aria-selected': String((s.method || 'mean') === m),
className: `seg__btn${(s.method || 'mean') === m ? ' is-active' : ''}`,
text: label,
onClick: () => { store.setSettings({ method: m }); onGlobalRefresh?.(); }
})));
root.appendChild(el('div', 'card',
el('div', 'card__head', el('div', 'card__title', el('span', { text: stTr('set_academic') }))),
el('div', 'card__body',
el('div', 'kv-row', el('span', { text: stTr('set_daily_cap') }), capInp),
el('div', 'kv-row', el('span', { text: stTr('set_def_est') }), estInp),
el('div', 'kv-row', el('span', { text: stTr('set_cutoff') }), cutInp),
el('div', 'kv-row', el('span', { text: stTr('set_method') }), methodSeg),
el('div', 'kv-row',
el('span', { text: isZh() ? '分数与绩点缄默幕' : 'Institutional Score Veil' }),
el('div', { className: 'seg', role: 'tablist', 'data-testid': 'settings-score-veil-seg' },
...[['visible', isZh() ? '显现' : 'Visible'], ['veiled', isZh() ? '缄默遮蔽' : 'Veiled']].map(([mode, lbl]) => {
const veiled = getScoreVeilPref();
const act = (mode === 'veiled') === veiled;
return el('button', {
type: 'button',
role: 'tab',
'aria-selected': String(act),
className: `seg__btn${act ? ' is-active' : ''}`,
text: lbl,
onClick: () => { setScoreVeilPref(mode); onGlobalRefresh?.(); }
});
})
)
),
el('div', 'kv-row',
el('span', { text: isZh() ? '远期推演视窗' : 'Predicted Long-Horizon Window' }),
el('div', { className: 'seg', role: 'tablist', 'data-testid': 'settings-foresight-seg' },
...[7, 14, 30].map((d) => {
const curH = Number(s.foresightHorizonDays) || 14;
const act = curH === d;
return el('button', {
type: 'button',
role: 'tab',
'aria-selected': String(act),
className: `seg__btn${act ? ' is-active' : ''}`,
text: `${d}d`,
onClick: () => { store.setSettings({ foresightHorizonDays: d }); onGlobalRefresh?.(); }
});
})
)
),
el('div', 'kv-row',
el('span', { text: stTr('set_subjects') }),
el('button', { type: 'button', className: 'btn btn--sm', text: stTr('set_subjects'), onClick: () => openSubjectsManager(onGlobalRefresh) })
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
const parsed = JSON.parse(await f.text());
const doImport = (mode) => {
store.importEnvelope(parsed, mode);
sync?.now?.();
showToast(t('toast_saved'), 'ok');
onGlobalRefresh?.();
};
openDialog({
title: stTr('set_import'),
body: stTr('set_import_mode'),
size: 'sm',
actions: [
{ label: t('cancel') },
{ label: stTr('set_import_merge'), onClick: () => doImport('merge') },
{ label: stTr('set_import_replace'), kind: 'danger', submit: true, onClick: () => doImport('replace') }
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
onGlobalRefresh?.();
}
}),
el('button', {
type: 'button',
className: 'btn btn--sm',
'data-testid': 'quarantine-disconnect-btn',
text: isZh() ? '断开并留存本机账册' : 'Sever Link & Preserve Local Ledger',
onClick: () => {
if (health.syncBlocked) store.acknowledgeRecovery?.();
sync?.disable?.();
showToast(t('toast_saved'), 'ok');
onGlobalRefresh?.();
}
}),
qReason === 'e2ee_tamper_or_wrong_key'
? el('button', {
type: 'button',
className: 'btn btn--sm btn--danger',
'data-testid': 'quarantine-skip-btn',
text: isZh() ? '令此坏片段归于遗忘' : 'Let Unreadable Fragment Be Forgotten',
onClick: async () => {
const ok = await confirmDialog({
title: isZh() ? '令不可读片段归于遗忘' : 'Let Unreadable Fragment Be Forgotten',
message: isZh() ? `确认永久遗忘序号 #${qState.seq || 0} 的无法解密片段并恢复同步吗？` : `Let unreadable remote fragment #${qState.seq || 0} be forgotten permanently and resume?`,
confirmLabel: isZh() ? '任其遗忘' : 'Let It Be Forgotten',
kind: 'danger'
});
if (!ok) return;
await sync?.resumeFromQuarantine?.('skip_one');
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
el('span', { className: 'chip mono', text: `${globalThis.APP_VERSION || 'V10.1.0'} · ${globalThis.APP_BUILD || ''}` })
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
onGlobalRefresh?.();
} catch (err) {
showToast(err?.message || t('toast_error'), 'error');
}
}
}) : null,
st.code ? el('button', { type: 'button', className: 'btn btn--sm btn--danger', text: stTr('set_unpair'), onClick: () => { sync?.unpair?.(); onGlobalRefresh?.(); } }) : null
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
onGlobalRefresh?.();
showToast(isZh() ? `已导入 ${res.added} 条 / 更新 ${res.updated} 条日程` : `ICS: ${res.added} added, ${res.updated} updated`, 'ok', {
label: t('undo'),
onClick: () => { res.undo(); onGlobalRefresh?.(); }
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
getU().download(`landscape-schedule-${getU().today()}.ics`, exportLandscapeIcs(store, getU()), 'text/calendar');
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
text: stTr('set_export'),
onClick: () => getU().download(`landscape-backup-${getU().today()}.json`, store.exportText(), 'application/json')
}),
el('button', { type: 'button', className: 'btn btn--sm', text: stTr('set_import'), onClick: () => fileInp.click() }),
el('button', {
type: 'button',
className: 'btn btn--sm',
'data-testid': 'settings-forget-traces-btn',
text: isZh() ? '遗忘行为与诊断痕迹' : 'Forget Usage & Diagnostic Traces',
onClick: () => {
try {
globalThis.localStorage?.removeItem?.('sp.v10.usage_log.v1');
globalThis.localStorage?.removeItem?.('sp.v10.usage_outbox.v1');
globalThis.localStorage?.removeItem?.('sp.v10.crash_seal.v1');
} catch (_) {}
clearCrashSeals();
showToast(isZh() ? '行为与诊断痕迹已归于遗忘。' : 'Behavioral and diagnostic traces forgotten.', 'ok');
onGlobalRefresh?.();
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
onGlobalRefresh?.();
}
})
)
),
(() => {
const seals = getCrashSeals();
const labelBase = isZh() ? '复制诊断封签' : 'Copy Diagnostic Seal';
return el('div', 'kv-row',
el('span', { text: isZh() ? `本地诊断记录: ${seals.length} 条` : `Diagnostic seal entries: ${seals.length}` }),
el('div', 'row row--wrap',
el('button', {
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
}),
seals.length ? el('button', {
type: 'button',
className: 'btn btn--sm btn--ghost',
text: isZh() ? '清空' : 'Clear',
onClick: () => { clearCrashSeals(); onGlobalRefresh?.(); }
}) : null
)
);
})()
)
);
root.appendChild(syncCard);
const studyChunk = getChunk('study');
if (studyChunk?.renderPrivacyCard) {
root.appendChild(studyChunk.renderPrivacyCard());
} else {
const privSlot = el('div', { 'data-testid': 'settings-privacy-slot' });
root.appendChild(privSlot);
ensureStudyLoaded().then((ok) => {
const pCard = ok ? getChunk('study')?.renderPrivacyCard?.() : null;
if (pCard && privSlot.parentNode) privSlot.parentNode.replaceChild(pCard, privSlot);
});
}
if (studyChunk?.renderKairiosAboutCard) {
root.appendChild(studyChunk.renderKairiosAboutCard());
} else {
const aboutSlot = el('div', { 'data-testid': 'settings-about-slot' });
root.appendChild(aboutSlot);
ensureStudyLoaded().then((ok) => {
const card = ok ? getChunk('study')?.renderKairiosAboutCard?.() : null;
if (card && aboutSlot.parentNode) aboutSlot.parentNode.replaceChild(card, aboutSlot);
});
}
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
const draw = () => {
clear(grid);
const q = searchIn.value.trim().toLowerCase();
const shown = elems.filter((e) => !q || e.sym.toLowerCase() === q || e.sym.toLowerCase().includes(q) || e.name.toLowerCase().includes(q) || e.z === q).slice(0, q ? 40 : 18);
if (!shown.length) {
grid.appendChild(el('div', { className: 'cmdk__meta', text: t('cmd_empty') }));
return;
}
for (const e of shown) {
grid.appendChild(el('div', 'elem-tile',
el('div', 'row row--between',
el('span', { className: 'mono cmdk__meta', text: e.z }),
el('span', { className: 'cmdk__meta', text: e.cat })
),
el('strong', { style: { fontSize: '18px' }, text: e.sym }),
el('span', { className: 'cmdk__meta truncate', text: `${e.name} · ${e.mass}` })
));
}
};
searchIn.addEventListener('input', draw);
draw();
box.appendChild(searchIn);
box.appendChild(grid);
return box;
}));
root.appendChild(el('div', 'card card--pad row row--between',
el('strong', { text: st('set_subjects') }),
el('button', { type: 'button', className: 'btn btn--sm btn--soft', text: t('edit'), onClick: () => openSubjectsManager() })
));
return root;
}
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
{ id: 'inst_principia', order: 0, hidden: false, en: 'Principia Evaluator', zh: '公理速算器' },
{ id: 'inst_echo', order: 1, hidden: false, en: 'Remembrance Peek', zh: '抗遗忘回响' },
{ id: 'inst_vigil', order: 2, hidden: false, en: 'Vigil Watch', zh: '守夜计时' },
{ id: 'inst_omen', order: 3, hidden: false, en: 'Long-Horizon Omen', zh: '远期推演' }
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
`## Preserved Memories (${notes.length})`,
...(notes.length
? notes.slice(0, 12).map((n) => `- **${n.title || 'Untitled'}**: ${String(n.body || '').replace(/\s+/g, ' ').slice(0, 140)}`)
: ['- (None preserved yet)']),
'',
`## Remembrance Echoes (${cards.length})`,
...(cards.length
? cards.slice(0, 12).map((c) => `- **Q:** ${c.front || ''} · **A:** ${c.back || ''}`)
: ['- (No echoes logged yet)']),
'',
`## Mistake Scars (${mistakes.length})`,
...(mistakes.length
? mistakes.slice(0, 10).map((m) => `- **${m.topic || m.title || 'Error'}**: ${m.fix || m.correction || m.notes || ''}`)
: ['- (No scars recorded)'])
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
el('span', { className: 'cmdk__meta', text: zh ? '今日暂无待回响卡片。' : 'No Remembrance cards due right now.' }),
el('button', { type: 'button', className: 'btn btn--xs', text: zh ? '前往回响室' : 'Open Remembrance', onClick: () => ctx.navigate?.('study', 'recall') })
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
el('span', { className: 'cmdk__meta', text: zh ? '保持二十五分钟静默守夜。' : 'Hold a quiet 25-minute Vigil without distraction.' }),
el('div', 'row',
el('button', {
type: 'button',
className: 'btn btn--xs btn--primary',
text: zh ? '开始 25m 守夜' : 'Begin 25m Vigil',
onClick: () => startFocusTask({ id: 'atelier_vigil', kind: 'free', title: zh ? '研习斋守夜' : 'Atelier Vigil', estMinutes: 25, withBreath: false })
}),
el('button', { type: 'button', className: 'btn btn--xs', text: zh ? '进入守夜室' : 'Open Vigil', onClick: () => ctx.navigate?.('study', 'focus') })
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
? `未来 ${days} 日视野：${openHw} 项未决负重 · ${exams} 场远期大考`
: `${days}d Foresight: ${openHw} open burdens · ${exams} distant exam horizons`
}),
el('button', { type: 'button', className: 'btn btn--xs', text: zh ? '查看抉择视野' : 'Inspect Horizon', onClick: () => ctx.navigate?.('today') })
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
el('span', { text: zh ? '当前器物陈列 · 研习台' : 'Active Arrangement' })
),
el('span', { className: 'cmdk__meta', text: zh ? '点击器物名切换显隐（已持久同步）' : 'Toggle instruments (persisted in toolLayout)' })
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
: el('p', { className: 'cmdk__meta', text: zh ? '所有器物已收起，点击上方芯片重新陈列。' : 'All instruments veiled — select any chip above to arrange.' })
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
const { t } = __req("core/i18n.js");
const { st } = __req("features/study/study-i18n.js");
const { renderFocusStudio } = __req("features/study/focus-studio.js");
const { renderRecordsStudio } = __req("features/study/records-studio.js");
const { renderMathLabStudio } = __req("features/study/math-studio.js");
const { renderRecallStudio } = __req("features/study/recall-studio.js");
const { renderWritingStudio } = __req("features/study/writing-studio.js");
const { renderUtilitiesStudio } = __req("features/study/utilities-studio.js");
const { renderAtelierTopSection } = __req("features/study/atelier-builder.js");
const STUDIOS = [
{ id: 'records', icon: 'chart', titleKey: 'studio_records', descKey: 'studio_records_desc' },
{ id: 'focus', icon: 'clock', titleKey: 'studio_focus', descKey: 'studio_focus_desc' },
{ id: 'math', icon: 'calc', titleKey: 'studio_math', descKey: 'studio_math_desc' },
{ id: 'recall', icon: 'cards', titleKey: 'studio_recall', descKey: 'studio_recall_desc' },
{ id: 'writing', icon: 'pen', titleKey: 'studio_writing', descKey: 'studio_writing_desc' },
{ id: 'utilities', icon: 'grid', titleKey: 'studio_utils', descKey: 'studio_utils_desc' }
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
const root = el('div', 'stack');
const drawHub = () => {
clear(root);
root.appendChild(renderAtelierTopSection(ctx, drawHub));
root.appendChild(el('p', { className: 'cmdk__meta', text: t('study_hub_sub') }));
root.appendChild(el('div', 'studio-grid', ...STUDIOS.map((sd) => el('button', {
type: 'button',
className: 'studio-card',
'data-studio': sd.id,
onClick: () => ctx.navigate('study', sd.id)
},
el('div', 'row', icon(sd.icon, 20), el('strong', { text: st(sd.titleKey) })),
el('span', { className: 'cmdk__meta', text: st(sd.descKey) })))));
};
drawHub();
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
const { getNextUpcomingAlarm } = __req("core/alarms.js");
const { openAlarmPanelLazy } = __req("ui/alarm-stub.js");
const { createPixelIcon } = __req("ui/pixel-icons.js");
const { flyCapsuleToTarget } = __req("ui/tag-drag.js");
const { startFocusTask } = __req("ui/focus-dock.js");
const { getComputeClient } = __req("core/compute-client.ts");
const { buildScheduleInputFromStore, computeAdaptiveSchedule } = __req("planner/scheduler.ts");
const { createCardShadeControl } = __req("ui/card-shade.js");
let selectedDay = '';
let showMonth = false;
let monthCursor = '';
let lastTodayKey = '';
function resetTodayState() {
selectedDay = '';
showMonth = false;
monthCursor = '';
lastTodayKey = '';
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
}, createPixelIcon('alarm', 12), el('span', { text: `${st('alarm_next_bell')}: ${nextBell.time} · ${nextBell.shortTitle}` })));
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
el('button', { type: 'button', className: 'btn btn--sm btn--ghost', 'data-testid': 'forgive-forget-btn', text: isZh() ? '任其皆归遗忘' : 'Let Them Be Forgotten', onClick: forgetAll })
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
plansFresh ? el('span', { className: 'chip chip--ok', text: zh ? '已留存时序' : 'Preserved Hours' }) : null,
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
const qn = budget.topQueue.length;
topTitleEl.textContent = qn === 0
? (zh ? '今日抉择' : 'Decisions')
: qn === 1
? (zh ? '一项抉择' : 'One Decision')
: qn === 2
? (zh ? '两项抉择' : 'Two Decisions')
: (horizon === 'today' ? st('top3_title_today') : st('top3_title'));
frag.appendChild(el('div', 'row row--between',
el('span', { className: 'cmdk__meta', text: zh ? '抉择，而非训令。' : 'Decision over obedience.' }),
el('button', {
type: 'button',
className: `btn btn--xs${silenceOn ? ' btn--primary' : ' btn--ghost'}`,
'data-testid': 'decisions-silence-btn',
'aria-pressed': String(silenceOn),
onClick: () => { setSilencePref(!getSilencePref()); rerender(); }
}, icon('silence', 16), el('span', { text: silenceOn ? (zh ? '缄默: 开' : 'Silence: ON') : (zh ? '缄默' : 'Silence') }))
));
frag.appendChild(el('div', 'today-grid',
buildNowCard(today),
buildBudgetCard(budget, rerender, horizon)
));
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
createPixelIcon('decision', 10),
el('strong', { text: zh ? `${horizonDays}日远期推演` : `${horizonDays}d Long-Horizon Foresight` }),
el('span', {
className: 'cmdk__meta',
text: zh
? `${openH.length} 项负重 (${u.fmtMinutes(totalHMin)}) · ${horizonExams.length} 场远考 · ${dueCardsAll.length} 张回响衰减`
: `${openH.length} burdens (${u.fmtMinutes(totalHMin)}) · ${horizonExams.length} exam horizons · ${dueCardsAll.length} decaying memories`
})
),
el('button', {
type: 'button',
className: 'btn btn--xs btn--ghost',
text: zh ? '远期推演 →' : 'Forecast →',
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
text: zh ? `待回响记忆 · ${dueCards.length} 条 →` : `Remembrance Due · ${dueCards.length} →`,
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
__def("features/tasks/tasks-view.js", function(__req, __exp) {
const { clear, el, patchKeyedList } = __req("ui/dom.js");
const { icon } = __req("ui/icons.js");
const { isZh, t } = __req("core/i18n.js");
const { st } = __req("features/study/study-i18n.js");
const { getStore, getU } = __req("core/env.js");
const { getChunk } = __req("core/chunks.js");
const { ensureStudyLoaded } = __req("core/loader.js");
const { getUnifiedTasks } = __req("core/tasks.js");
const { renderQuickCapture, renderTaskRow } = __req("features/tasks/task-ui.js");
const { mountNpcPerchLazy, mountSeasonalTraceLazy } = __req("ui/ambient-bridge.js");
const { flyCapsuleToTarget } = __req("ui/tag-drag.js");
const viewState = {
tab: 'list',
status: 'open',
subject: '',
search: '',
wfCap: 90,
wfMode: 'due',
selectedDay: ''
};
function resetTasksViewState() {
viewState.tab = 'list';
viewState.status = 'open';
viewState.subject = '';
viewState.search = '';
viewState.wfCap = 90;
viewState.wfMode = 'due';
viewState.selectedDay = '';
}
function renderTasksView(ctx = {}) {
if (ctx.sub === 'forecast' || ctx.sub === 'matrix' || ctx.sub === 'list') {
viewState.tab = ctx.sub;
} else if (ctx.sub === 'done') {
viewState.tab = 'list';
viewState.status = 'done';
}
const store = getStore();
const u = getU();
const root = el('div', 'stack');
const listSlot = el('div', { className: 'card', 'data-testid': 'tasks-list-slot' });
const infoStrip = el('div', { className: 'mac-infobar mono', 'data-testid': 'tasks-info-strip' });
const modeSlot = el('div', 'stack');
const taskSig = (tk) => `${tk.kind}|${tk.done ? 1 : 0}|${tk.title}|${tk.dueDate || ''}|${tk.subjectId || ''}|${tk.raw?.category || ''}|${tk.priority || ''}|${tk.estMinutes || 0}|${Array.isArray(tk.raw?.attachments) ? tk.raw.attachments.map((a) => a.id).join(',') : ''}`;
const listWrap = el('div', 'tasklist');
const drawList = () => {
const today = u.today();
const soonMax = u.addDays(today, 3);
const includeDone = viewState.status === 'done';
const all = getUnifiedTasks({ includeDone }, { store }).filter((task) => {
if (viewState.status === 'done') return task.done;
if (task.done) return false;
if (viewState.status === 'soon' && (!task.dueDate || task.dueDate > soonMax)) return false;
if (viewState.status === 'exams' && task.raw?.category !== 'exam' && task.raw?.category !== 'test') return false;
if (viewState.subject && task.subjectId !== viewState.subject) return false;
if (viewState.search.trim()) {
const hay = `${task.title} ${store.subjectName(task.subjectId)}`.toLowerCase();
if (!hay.includes(viewState.search.trim().toLowerCase())) return false;
}
return true;
});
const totalMins = all.reduce((s, tk) => s + (Number(tk.estMinutes) || 0), 0);
const hrs = Math.floor(totalMins / 60);
const mins = totalMins % 60;
const estTxt = hrs > 0 ? `${hrs}h ${mins}m` : `${mins}m`;
const urgentCount = all.filter((tk) => tk.dueDate && tk.dueDate <= today).length;
infoStrip.textContent = isZh()
? `${all.length} 项 · 预计 ${estTxt}${urgentCount ? ` · ${urgentCount} 项今日/逾期` : ''}`
: `${all.length} item${all.length === 1 ? '' : 's'} · ${estTxt} est${urgentCount ? ` · ${urgentCount} due today/overdue` : ''}`;
if (!all.length) {
patchKeyedList(listWrap, [], (tk) => tk.id, () => el('div'));
clear(listSlot);
const emp = el('div', 'empty', icon('check', 24), el('span', { text: t('task_empty') }));
mountSeasonalTraceLazy(emp);
listSlot.appendChild(emp);
return;
}
if (listWrap.parentNode !== listSlot) {
clear(listSlot);
listSlot.appendChild(listWrap);
}
patchKeyedList(
listWrap,
all,
(tk) => `${tk.kind}:${tk.id}`,
(tk) => {
const row = renderTaskRow(tk, { onMutate: drawList });
row.setAttribute('data-sig', taskSig(tk));
return row;
},
(existingRow, tk) => {
const nextSig = taskSig(tk);
if (existingRow.getAttribute?.('data-sig') === nextSig) return existingRow;
const fresh = renderTaskRow(tk, { onMutate: drawList });
fresh.setAttribute('data-sig', nextSig);
return fresh;
}
);
};
const drawMode = () => {
clear(modeSlot);
if (viewState.tab === 'forecast' || viewState.tab === 'matrix') {
const study = getChunk('study');
const fn = viewState.tab === 'forecast' ? study?.renderForecastPane : study?.renderMatrixPane;
if (fn) {
modeSlot.appendChild(fn(viewState));
} else {
modeSlot.appendChild(el('div', 'card card--pad', el('span', { className: 'cmdk__meta', text: isZh() ? '正在加载…' : 'Loading…' })));
ensureStudyLoaded().then((ok) => { if (ok) drawMode(); });
}
return;
}
const filterBtns = el('div', 'chips chips--scroll',
...[['open', st('task_open')], ['soon', st('task_soon')], ['exams', st('task_exams')], ['done', st('task_done')]].map(([id, label]) => el('button', {
type: 'button',
className: `chip${viewState.status === id ? ' is-active' : ''}`,
text: label,
onClick: () => {
viewState.status = id;
drawMode();
}
}))
);
const subjSel = el('select', 'select',
el('option', { value: '', text: st('task_all_subj') }),
...store.activeSubjects().map((s) => el('option', { value: s.id, text: store.subjectName(s.id) }))
);
subjSel.value = viewState.subject;
subjSel.style.maxWidth = '180px';
subjSel.addEventListener('change', () => { viewState.subject = subjSel.value; drawList(); });
const searchInp = el('input', {
type: 'search',
className: 'input',
value: viewState.search,
placeholder: t('search'),
'aria-label': t('search')
});
searchInp.style.maxWidth = '200px';
searchInp.addEventListener('input', () => { viewState.search = searchInp.value; drawList(); });
modeSlot.appendChild(el('div', 'row row--between row--wrap', filterBtns, el('div', 'row', subjSel, searchInp)));
modeSlot.appendChild(infoStrip);
modeSlot.appendChild(listSlot);
drawList();
};
const tabBar = el('div', { className: 'seg', role: 'tablist' }, ...[
['list', st('task_tab_list')],
['forecast', st('task_tab_forecast')],
['matrix', st('task_tab_matrix')]
].map(([id, label]) => el('button', {
type: 'button',
role: 'tab',
'aria-selected': String(viewState.tab === id),
className: `seg__btn${viewState.tab === id ? ' is-active' : ''}`,
text: label,
onClick: () => {
viewState.tab = id;
Array.from(tabBar.children).forEach((b, idx) => {
const active = ['list', 'forecast', 'matrix'][idx] === id;
b.classList.toggle('is-active', active);
b.setAttribute('aria-selected', String(active));
});
drawMode();
}
})));
const qcCard = renderQuickCapture({
onCreated: (added, flyMeta) => {
if (viewState.tab === 'list') drawList();
else drawMode();
if (flyMeta?.taskKey && flyMeta?.srcRect) {
const destEl = root.querySelector(`[data-task-key="${flyMeta.taskKey}"]`);
if (destEl) flyCapsuleToTarget(flyMeta.srcRect, destEl, flyMeta.summary || added?.title || '');
}
}
});
mountNpcPerchLazy(qcCard, { character: 'pip', slot: 'tasks', withValleyState: true });
root.appendChild(qcCard);
root.appendChild(el('div', 'row row--between', tabBar));
root.appendChild(modeSlot);
drawMode();
return root;
}
Object.defineProperty(__exp, "resetTasksViewState", { enumerable: true, get: () => resetTasksViewState });
Object.defineProperty(__exp, "renderTasksView", { enumerable: true, get: () => renderTasksView });
});
__def("ui/reward-pacing.js", function(__req, __exp) {
const GLOBAL_EMOTE_COOLDOWN_MS = 15000;
const ENTITY_EMOTE_COOLDOWN_MS = 30000;
const ACTIVE_EMOTE_WINDOW_MS = 2200;
const POKE_WINDOW_MS = 3000;
const CALM_REST_COOLDOWN_MS = 45000;
const TIER1_EMOTE_PROB = 0.28;
const state = {
lastEmoteAt: 0,
activeEmoteUntil: 0,
perEntityCooldowns: {},
pokes: {},
suppressedCount: 0,
grantedByTier: { 0: 0, 1: 0, 2: 0, 3: 0 }
};
function resetRewardPacing() {
state.lastEmoteAt = 0;
state.activeEmoteUntil = 0;
state.perEntityCooldowns = {};
state.pokes = {};
state.suppressedCount = 0;
state.grantedByTier = { 0: 0, 1: 0, 2: 0, 3: 0 };
}
function getRewardPacingState() {
return {
lastEmoteAt: state.lastEmoteAt,
activeEmoteUntil: state.activeEmoteUntil,
perEntityCooldowns: { ...state.perEntityCooldowns },
suppressedCount: state.suppressedCount,
grantedByTier: { ...state.grantedByTier }
};
}
function requestSensoryReward(opts = {}) {
const tier = Math.max(0, Math.min(3, Number(opts.tier ?? 1)));
const entityId = String(opts.entityId || 'global');
const now = Number.isFinite(opts.now) ? opts.now : Date.now();
const focusActive = Boolean(opts.focusActive);
if (tier === 0) {
state.suppressedCount++;
return { allowed: true, showEmote: false, showSparkle: false, reason: 'ambient_quiet' };
}
if (tier >= 2) {
state.lastEmoteAt = now;
state.activeEmoteUntil = now + ACTIVE_EMOTE_WINDOW_MS;
state.perEntityCooldowns[entityId] = now + ENTITY_EMOTE_COOLDOWN_MS;
state.grantedByTier[tier] = (state.grantedByTier[tier] || 0) + 1;
return {
allowed: true,
showEmote: true,
showSparkle: true,
reason: tier >= 3 ? 'peak_capstone' : 'milestone_lift'
};
}
if (focusActive) {
state.suppressedCount++;
return { allowed: true, showEmote: false, showSparkle: false, reason: 'deep_focus_shield' };
}
const entityCooldownUntil = state.perEntityCooldowns[entityId] || 0;
if (
now < state.activeEmoteUntil
|| (state.lastEmoteAt > 0 && now - state.lastEmoteAt < GLOBAL_EMOTE_COOLDOWN_MS)
|| now < entityCooldownUntil
) {
state.suppressedCount++;
return { allowed: true, showEmote: false, showSparkle: false, reason: 'cooldown' };
}
const roll = typeof opts.roll === 'number' ? opts.roll : Math.random();
if (roll > TIER1_EMOTE_PROB) {
state.suppressedCount++;
return { allowed: true, showEmote: false, showSparkle: false, reason: 'prob_restraint' };
}
state.lastEmoteAt = now;
state.activeEmoteUntil = now + ACTIVE_EMOTE_WINDOW_MS;
state.perEntityCooldowns[entityId] = now + ENTITY_EMOTE_COOLDOWN_MS;
state.grantedByTier[1] = (state.grantedByTier[1] || 0) + 1;
return { allowed: true, showEmote: true, showSparkle: false, reason: 'micro_tactile' };
}
function recordPoke(entityId, now = Date.now()) {
const key = String(entityId || 'npc');
const prev = state.pokes[key];
const count = (prev && now - prev.lastAt <= POKE_WINDOW_MS) ? prev.count + 1 : 1;
state.pokes[key] = { count, lastAt: now };
if (count === 1) {
const res = requestSensoryReward({ source: 'poke', entityId: key, tier: 1, now, roll: 0 });
return { count: 1, stage: 'first', showEmote: res.showEmote };
}
if (count === 2) {
return { count: 2, stage: 'trip', showEmote: false };
}
state.perEntityCooldowns[key] = now + CALM_REST_COOLDOWN_MS;
return { count, stage: 'calm_rest', showEmote: false };
}
Object.defineProperty(__exp, "resetRewardPacing", { enumerable: true, get: () => resetRewardPacing });
Object.defineProperty(__exp, "getRewardPacingState", { enumerable: true, get: () => getRewardPacingState });
Object.defineProperty(__exp, "requestSensoryReward", { enumerable: true, get: () => requestSensoryReward });
Object.defineProperty(__exp, "recordPoke", { enumerable: true, get: () => recordPoke });
Object.defineProperty(__exp, "GLOBAL_EMOTE_COOLDOWN_MS", { enumerable: true, get: () => GLOBAL_EMOTE_COOLDOWN_MS });
Object.defineProperty(__exp, "ENTITY_EMOTE_COOLDOWN_MS", { enumerable: true, get: () => ENTITY_EMOTE_COOLDOWN_MS });
Object.defineProperty(__exp, "ACTIVE_EMOTE_WINDOW_MS", { enumerable: true, get: () => ACTIVE_EMOTE_WINDOW_MS });
Object.defineProperty(__exp, "POKE_WINDOW_MS", { enumerable: true, get: () => POKE_WINDOW_MS });
Object.defineProperty(__exp, "CALM_REST_COOLDOWN_MS", { enumerable: true, get: () => CALM_REST_COOLDOWN_MS });
Object.defineProperty(__exp, "TIER1_EMOTE_PROB", { enumerable: true, get: () => TIER1_EMOTE_PROB });
});
__def("ui/study-valley.js", function(__req, __exp) {
const { clear, el } = __req("ui/dom.js");
const { isZh, t } = __req("core/i18n.js");
const { st } = __req("features/study/study-i18n.js");
const { getStore, getU } = __req("core/env.js");
const { createPixelIcon } = __req("ui/pixel-icons.js");
const { getFocusState } = __req("ui/focus-dock.js");
const { recordPoke, requestSensoryReward } = __req("ui/reward-pacing.js");
const { playUiTick } = __req("core/audio.js");
const { VALLEY_SEASONS, computeValleyState, formatValleyStatus, getActiveValleySeason, getValleyPref, getValleySeasonPref, setValleyPref: setValleyPrefBase, setValleySeasonOverride: setValleySeasonOverrideBase } = __req("core/valley-state.js");

const VW = 240;
const VH = 52;
const FLOOR_Y = 44;
const TICK_MS = 125;
const EMOTE_MATRICES = {
bang: ['...R...', '...R...', '...R...', '...R...', '.......', '...R...', '.......'],
question: ['..YYY..', '.Y...Y.', '....Y..', '...Y...', '...Y...', '.......', '...Y...'],
sweat: ['...C...', '..CCC..', '.CWCCC.', '.CCCCC.', '.CCCCC.', '..CCC..', '.......'],
heart: ['.RR.RR.', 'RRRRRRR', 'RRRRRRR', '.RRRRR.', '..RRR..', '...R...', '.......'],
music: ['...MMM.', '...M.M.', '...M.M.', '.MMM.M.', 'MM..MM.', 'MM..MM.', '.......'],
zzz: ['.CCCC..', '....C..', '...C...', '..CCCC.', '.......', '.BBB...', '..B.BB.'],
anger: ['R..R..R', '.R.R.R.', 'R.....R', '.R...R.', 'R..R..R', '..R.R..', '.......'],
clock: ['..KKK..', '.KWWWK.', 'KWWKWWK', 'KWWKKWK', 'KWWWWWK', '.KWWWK.', '..KKK..'],
bulb: ['..YYY..', '.YWWWY.', '.YYYYY.', '..YYY..', '..SSS..', '..SSS..', '.......'],
sparkle: ['...Y...', '...Y...', '.Y.W.Y.', 'YYWWWYY', '.Y.W.Y.', '...Y...', '...Y...'],
shiver: ['..C.C..', '.CCCCC.', 'CCWWCCC', '..CCC..', '.C...C.', 'C.....C', '.......'],
water: ['...C...', '..CWC..', '.CCWCC.', '.CCCCC.', '.CCCCC.', '..CCC..', '.......']
};
const EMOTE_COLORS = {
R: '#e12d39',
Y: '#ffd166',
C: '#38bdf8',
W: '#ffffff',
M: '#63e2a5',
B: '#60a5fa',
K: '#18141c',
S: '#94a3b8'
};
const MICRO_FONT = {
H: [0b101, 0b101, 0b111, 0b101, 0b101],
E: [0b111, 0b100, 0b110, 0b100, 0b111],
Y: [0b101, 0b101, 0b010, 0b010, 0b010],
B: [0b110, 0b101, 0b110, 0b101, 0b110],
U: [0b101, 0b101, 0b101, 0b101, 0b111],
S: [0b111, 0b100, 0b111, 0b001, 0b111],
R: [0b110, 0b101, 0b110, 0b101, 0b101],
N: [0b111, 0b101, 0b101, 0b101, 0b101],
'!': [0b010, 0b010, 0b010, 0b000, 0b010]
};
const BIOMES = {
spring: {
sky: '#1d2d44',
skyLight: '#b9e3f7',
turf: '#338c47',
turfAlt: '#43a356',
treeLeaf: '#f48fb1',
treeLite: '#fbcfe8',
treeShade: '#be4b78',
particle: '#fbcfe8'
},
summer: {
sky: '#182b49',
skyLight: '#9fd8fa',
turf: '#3f9638',
turfAlt: '#5fb848',
treeLeaf: '#1e783d',
treeLite: '#45a856',
treeShade: '#134f28',
particle: '#ffd166'
},
autumn: {
sky: '#291a2e',
skyLight: '#f6d29f',
turf: '#965928',
turfAlt: '#b56e32',
treeLeaf: '#d95b26',
treeLite: '#f59e0b',
treeShade: '#96281b',
particle: '#f97316'
},
winter: {
sky: '#131d33',
skyLight: '#d1e7f7',
turf: '#bdd8ed',
turfAlt: '#e4f2fc',
treeLeaf: '#1c5c3a',
treeLite: '#e4f2fc',
treeShade: '#103b25',
particle: '#e8f6ff'
}
};
const TREES = [76, 178];
const COTTAGE = { x1: 12, x2: 46, y1: 18, y2: FLOOR_Y + 2 };
let valleyState = {
active: false,
running: false,
timerId: 0,
tick: 0,
canvas: null,
ctx: null,
stripEl: null,
seasonButtons: [],
seasonTagEl: null,
statusEl: null,
pokesTotal: 0,
completedWeek: 0,
overdueCount: 0,
focusActive: false,
classSoon: false,
villagers: [],
chicken: { x: 148, vx: 0, jumpT: 0, active: false },
props: [],
snowballs: [],
chimneyHearts: [],
confetti: [],
particles: Array.from({ length: 18 }, (_, i) => ({
x: (i * 19) % VW,
y: (i * 11) % VH,
dx: (i % 3) - 1,
speed: 0.45 + (i % 3) * 0.25
}))
};
function makeInitialVillagers() {
return [
{
id: 0,
x: 96,
y: FLOOR_Y,
vx: 0.65,
dir: 1,
state: 'stroll',
stateTimer: 0,
jumpDy: 0,
jumpFrame: 0,
peekTree: 76,
pokes: 0,
lastPokeMs: 0,
emote: null,
emoteTimer: 0,
caption: '',
captionTimer: 0,
hat: '#e12d39',
shirt: '#3b82f6'
},
{
id: 1,
x: 152,
y: FLOOR_Y,
vx: -0.55,
dir: -1,
state: 'stroll',
stateTimer: 0,
jumpDy: 0,
jumpFrame: 0,
peekTree: 178,
pokes: 0,
lastPokeMs: 0,
emote: null,
emoteTimer: 0,
caption: '',
captionTimer: 0,
hat: '#ffd166',
shirt: '#22c55e'
}
];
}
function setValleyPref(enabled) {
const on = setValleyPrefBase(enabled);
if (!on) destroyStudyValley();
return on;
}
function setValleySeasonOverride(mode) {
const clean = setValleySeasonOverrideBase(mode);
updateSeasonBadgeUI();
renderValleyFrame();
return clean;
}
function isLightMode() {
return globalThis.document?.documentElement?.getAttribute('data-theme') === 'light';
}
function syncContextFromStore() {
const store = getStore();
if (!store) return;
const world = computeValleyState(store, getFocusState?.());
valleyState.world = world;
valleyState.completedWeek = world.doneRecent;
valleyState.overdueCount = world.overdueTasks;
valleyState.focusActive = world.companionPosture === 'reading_together';
valleyState.classSoon = world.clocktower.status === 'class_soon';
if (valleyState.villagers[1] && world.companions?.milo) {
valleyState.villagers[1].scarf = world.companions.milo.scarfColor;
}
updateSeasonBadgeUI();
}
function notifyStudyValleyEvent(evt = 'task_done') {
if (!valleyState.active || !valleyState.villagers.length) return;
syncContextFromStore();
const v = valleyState.villagers[0];
const milo = valleyState.villagers[1] || v;
const tier = evt === 'milestone' || evt === 'forgiven' ? 2 : 1;
const rew = requestSensoryReward({
source: 'valley',
entityId: 'v' + v.id,
tier,
focusActive: valleyState.focusActive
});
if (evt === 'forgiven') {
milo.state = 'stroll';
milo.emote = 'heart';
milo.emoteTimer = 14;
valleyState.chimneyHearts.push({ x: 35, y: 12, life: 12 });
} else if (evt === 'milestone') {
v.state = 'jump';
v.jumpFrame = 0;
v.stateTimer = 8;
v.emote = 'sparkle';
v.emoteTimer = 14;
for (let i = 0; i < 8; i++) {
valleyState.confetti.push({
x: Math.round(v.x + (i - 4) * 2),
y: FLOOR_Y - 16 - (i % 3) * 3,
vx: (i % 2 === 0 ? -1 : 1) * (0.7 + (i % 3) * 0.35),
vy: -2.0 - (i % 2) * 0.6,
col: ['#ffd166', '#ff4d6d', '#2dd4bf', '#a78bfa'][i % 4],
life: 12
});
}
} else if (evt === 'task_done') {
valleyState.chimneyHearts.push({ x: 35, y: 12, life: 10 });
if (rew.showEmote) {
v.emote = 'heart';
v.emoteTimer = 10;
}
} else if (rew.showEmote) {
valleyState.chimneyHearts.push({ x: 35, y: 12, life: 10 });
v.emote = 'heart';
v.emoteTimer = 8;
}
renderValleyFrame();
}
function drawMicroCaption(ctx, cx, y, text) {
const s = String(text || '').toUpperCase();
let totalW = s.length * 4 - 1;
let sx = Math.round(cx - totalW / 2);
ctx.fillStyle = '#090503';
ctx.fillRect(sx - 2, y - 2, totalW + 4, 9);
ctx.fillStyle = '#ffd166';
for (let i = 0; i < s.length; i++) {
const rows = MICRO_FONT[s[i]];
if (!rows) { sx += 4; continue; }
for (let r = 0; r < 5; r++) {
for (let c = 0; c < 3; c++) {
if ((rows[r] >> (2 - c)) & 1) {
ctx.fillRect(sx + c, y + r, 1, 1);
}
}
}
sx += 4;
}
}
function drawEmoteBubble(ctx, cx, topY, key, tick) {
const mat = EMOTE_MATRICES[key];
if (!mat) return;
const wobble = tick % 2 === 0 ? 0 : 1;
const bx = Math.round(cx - 5);
const by = Math.round(topY - 12 + (key === 'anger' ? wobble : 0));
ctx.fillStyle = '#18141c';
ctx.fillRect(bx, by, 11, 10);
ctx.fillRect(Math.round(cx - 1), by + 10, 2, 2);
ctx.fillStyle = '#fffdf7';
ctx.fillRect(bx + 1, by + 1, 9, 8);
for (let ry = 0; ry < mat.length; ry++) {
const row = mat[ry];
for (let rx = 0; rx < row.length; rx++) {
const ch = row[rx];
if (ch !== '.' && EMOTE_COLORS[ch]) {
ctx.fillStyle = EMOTE_COLORS[ch];
ctx.fillRect(bx + 2 + rx, by + 1 + ry, 1, 1);
}
}
}
}
function drawTree(ctx, cx, season, shake, lush = false) {
const b = BIOMES[season];
const dx = shake ? ((valleyState.tick % 2 === 0) ? -1 : 1) : 0;
ctx.fillStyle = '#542c12';
ctx.fillRect(cx - 2, FLOOR_Y - 8, 4, 8);
if (season === 'winter') {
ctx.fillStyle = b.treeShade;
ctx.fillRect(cx - 9 + dx, FLOOR_Y - 14, 18, 7);
ctx.fillRect(cx - 7 + dx, FLOOR_Y - 21, 14, 7);
ctx.fillRect(cx - 4 + dx, FLOOR_Y - 27, 8, 6);
ctx.fillStyle = b.treeLeaf;
ctx.fillRect(cx - 7 + dx, FLOOR_Y - 14, 14, 5);
ctx.fillRect(cx - 5 + dx, FLOOR_Y - 21, 10, 5);
ctx.fillStyle = b.treeLite;
ctx.fillRect(cx - 6 + dx, FLOOR_Y - 15, 12, 2);
ctx.fillRect(cx - 4 + dx, FLOOR_Y - 22, 8, 2);
} else {
ctx.fillStyle = b.treeShade;
ctx.fillRect(cx - 10 + dx, FLOOR_Y - 24, 20, 15);
ctx.fillStyle = b.treeLeaf;
ctx.fillRect(cx - 9 + dx, FLOOR_Y - 25, 18, 13);
ctx.fillStyle = b.treeLite;
ctx.fillRect(cx - 6 + dx, FLOOR_Y - 24, 8, 5);
if (season === 'spring') {
ctx.fillStyle = '#ffffff';
ctx.fillRect(cx - 3 + dx, FLOOR_Y - 21, 2, 1);
ctx.fillRect(cx + 4 + dx, FLOOR_Y - 17, 2, 1);
}
}
if (lush) {
ctx.fillStyle = b.treeLite;
ctx.fillRect(cx - 6 + dx, FLOOR_Y - 28, 12, 4);
ctx.fillStyle = (valleyState.tick % 4 < 2) ? '#ffd166' : '#ffeaa7';
ctx.fillRect(cx - 5 + dx, FLOOR_Y - 11, 2, 2);
ctx.fillRect(cx + 4 + dx, FLOOR_Y - 16, 2, 2);
if (season === 'winter') ctx.fillRect(cx - 1 + dx, FLOOR_Y - 29, 2, 2);
}
}
function drawVillagerSprite(ctx, v, season) {
const px = Math.round(v.x);
const py = Math.round(v.y - v.jumpDy);
if (v.state === 'peek') {
ctx.fillStyle = '#f8cba6';
ctx.fillRect(px + 6, FLOOR_Y - 13, 5, 4);
ctx.fillStyle = '#18141c';
ctx.fillRect(px + 9, FLOOR_Y - 12, 1, 1);
ctx.fillStyle = v.hat;
ctx.fillRect(px + 5, FLOOR_Y - 15, 7, 2);
return;
}
if (v.state === 'trip') {
ctx.fillStyle = 'rgba(0,0,0,0.3)';
ctx.fillRect(px - 7, FLOOR_Y, 14, 2);
ctx.fillStyle = v.shirt;
ctx.fillRect(px - 6, FLOOR_Y - 4, 8, 4);
ctx.fillStyle = '#f8cba6';
ctx.fillRect(px + 2, FLOOR_Y - 5, 5, 4);
ctx.fillStyle = v.hat;
ctx.fillRect(px + 4, FLOOR_Y - 7, 4, 3);
if (v.emote) drawEmoteBubble(ctx, px, FLOOR_Y - 8, v.emote, valleyState.tick);
return;
}
const step = Math.abs(v.vx) > 0.1 ? (valleyState.tick % 2) : 0;
const crouch = v.state === 'jump' && v.jumpFrame === 0 ? 1 : 0;
ctx.fillStyle = 'rgba(0,0,0,0.35)';
ctx.fillRect(px - 4, FLOOR_Y, 8, 2);
ctx.fillStyle = '#3b2416';
ctx.fillRect(px - 3, py - 3 + step, 2, 3 - step);
ctx.fillRect(px + 1, py - 3 + (1 - step), 2, 3 - (1 - step));
ctx.fillStyle = '#2563eb';
ctx.fillRect(px - 3, py - 7 + crouch, 6, 4);
ctx.fillStyle = v.shirt;
ctx.fillRect(px - 4, py - 10 + crouch, 8, 4);
if (v.state === 'jump' || v.state === 'angry') {
ctx.fillStyle = '#f8cba6';
ctx.fillRect(px + 4, py - 14 + crouch, 2, 5);
}
ctx.fillStyle = '#f8cba6';
ctx.fillRect(px - 3, py - 14 + crouch, 6, 4);
ctx.fillStyle = '#f48fb1';
ctx.fillRect(v.dir > 0 ? px + 1 : px - 3, py - 12 + crouch, 1, 1);
ctx.fillStyle = '#18141c';
ctx.fillRect(v.dir > 0 ? px + 1 : px - 2, py - 13 + crouch, 1, 1);
ctx.fillStyle = season === 'winter' ? v.hat : '#e6a84c';
ctx.fillRect(px - 4, py - 16 + crouch, 8, 2);
ctx.fillRect(px - 2, py - 18 + crouch, 5, 2);
if (v.id === 1 && v.scarf) {
ctx.fillStyle = v.scarf;
ctx.fillRect(px - 3, py - 10 + crouch, 6, 1);
}
if (v.state === 'boulder') {
const bx = px + v.dir * 6;
const wob = valleyState.tick % 2;
ctx.fillStyle = '#8f5633';
ctx.fillRect(bx - 3, FLOOR_Y - 12 - wob, 6, 3);
ctx.fillStyle = '#38bdf8';
ctx.fillRect(bx - 3, FLOOR_Y - 9 - wob, 6, 3);
ctx.fillStyle = '#e12d39';
ctx.fillRect(bx - 3, FLOOR_Y - 6, 6, 3);
} else if (v.state === 'study') {
ctx.fillStyle = '#fdf6e3';
ctx.fillRect(px + 3, py - 8, 5, 3);
ctx.fillStyle = '#ffd166';
ctx.fillRect(px + 5, py - 8, 1, 3);
}
if (v.emote) drawEmoteBubble(ctx, px, py - 18, v.emote, valleyState.tick);
if (v.captionTimer > 0 && v.caption) drawMicroCaption(ctx, px, py - 30, v.caption);
}
function stepSimulation() {
const s = getActiveValleySeason();
valleyState.tick++;
if (valleyState.tick % 16 === 0) syncContextFromStore();
for (const pt of valleyState.particles) {
pt.x = (pt.x + pt.dx * 0.5 + VW) % VW;
if (s === 'summer') {
pt.y += Math.sin(valleyState.tick * 0.35 + pt.x) * 0.6;
if (pt.y < 6 || pt.y > FLOOR_Y - 4) pt.y = 18;
} else {
pt.y = (pt.y + pt.speed) % FLOOR_Y;
}
}
valleyState.confetti = valleyState.confetti.filter((c) => {
c.x += c.vx;
c.y += c.vy;
c.vy += 0.35;
c.life--;
return c.life > 0;
});
valleyState.chimneyHearts = valleyState.chimneyHearts.filter((h) => {
h.y -= 1;
h.life--;
return h.life > 0;
});
valleyState.snowballs = valleyState.snowballs.filter((sb) => {
sb.x += sb.vx;
sb.y = FLOOR_Y - 10 - Math.round(Math.sin(sb.t * 0.4) * 8);
sb.t++;
return sb.x > 10 && sb.x < VW - 10 && sb.t < 16;
});
if (valleyState.chicken.active) {
valleyState.chicken.x += valleyState.chicken.vx;
if (valleyState.chicken.jumpT > 0) valleyState.chicken.jumpT--;
if (valleyState.chicken.x < 30 || valleyState.chicken.x > VW - 14) {
valleyState.chicken.vx *= -1;
}
}
if (!valleyState.focusActive && valleyState.tick % 640 === 480 && !valleyState.chicken.active) {
valleyState.chicken = { x: 220, vx: -1.4, jumpT: 0, active: true };
}
if (!valleyState.focusActive && s === 'winter' && valleyState.tick % 96 === 0) {
valleyState.snowballs.push({ x: valleyState.villagers[0].x, y: FLOOR_Y - 10, vx: 3.2, t: 0 });
}
for (const v of valleyState.villagers) {
if (v.emoteTimer > 0) {
v.emoteTimer--;
if (v.emoteTimer === 0) v.emote = null;
}
if (v.captionTimer > 0) {
v.captionTimer--;
if (v.captionTimer === 0) v.caption = '';
}
if (v.stateTimer > 0) v.stateTimer--;
if (v.state === 'jump') {
const arc = [0, 6, 10, 11, 8, 3, 0];
v.jumpDy = arc[Math.min(arc.length - 1, v.jumpFrame)] || 0;
v.jumpFrame++;
if (v.jumpFrame >= arc.length) {
v.jumpDy = 0;
if (v.pokes >= 1 && v.stateTimer > 0) {
v.state = 'runaway';
v.vx = v.dir * 2.2;
v.emote = 'sweat';
v.emoteTimer = 14;
} else {
v.state = 'stroll';
v.vx = v.dir * 0.6;
}
}
continue;
}
if (v.state === 'trip') {
if (v.stateTimer <= 0) {
v.state = 'runaway';
v.vx = (v.peekTree > v.x ? 2.4 : -2.4);
v.dir = v.vx > 0 ? 1 : -1;
v.stateTimer = 22;
}
continue;
}
if (v.state === 'runaway') {
v.x += v.vx;
if (v.pokes >= 2 && Math.abs(v.x - v.peekTree) < 5) {
v.state = 'peek';
v.vx = 0;
v.stateTimer = 26;
} else if (v.stateTimer <= 0 || v.x < 56 || v.x > VW - 16) {
v.state = 'stroll';
v.dir = v.x < 60 ? 1 : -1;
v.vx = v.dir * 0.6;
}
v.x = Math.max(52, Math.min(VW - 12, v.x));
continue;
}
if (v.state === 'peek' || v.state === 'angry') {
if (v.stateTimer <= 0) {
v.state = 'stroll';
v.vx = (v.id === 0 ? 0.65 : -0.55);
}
continue;
}
if (valleyState.props.length > 0 && v.id === 0) {
const pr = valleyState.props[0];
if (Math.abs(v.x - pr.x) > 4) {
v.dir = pr.x > v.x ? 1 : -1;
v.x += v.dir * 1.1;
if (!v.emote) {
const r = requestSensoryReward({ source: 'valley', entityId: 'v0', tier: 1, focusActive: valleyState.focusActive });
if (r.showEmote) { v.emote = 'question'; v.emoteTimer = 8; }
}
} else {
valleyState.props.shift();
const r = requestSensoryReward({ source: 'valley', entityId: 'v0', tier: 1, focusActive: valleyState.focusActive });
if (r.showEmote) { v.emote = 'heart'; v.emoteTimer = 10; }
}
continue;
}
if (valleyState.focusActive) {
v.state = 'study';
v.vx = 0;
v.emote = null;
v.emoteTimer = 0;
v.x += ((v.id === 0 ? 105 : 132) - v.x) * 0.15;
continue;
}
if (valleyState.classSoon && v.id === 1) {
v.state = 'stroll';
v.vx = v.dir * 1.9;
if (!v.emote) {
const r = requestSensoryReward({ source: 'valley', entityId: 'v1', tier: 1, focusActive: false });
if (r.showEmote) { v.emote = 'clock'; v.emoteTimer = 10; }
}
} else if (valleyState.overdueCount >= 2 && v.id === 0) {
v.state = 'boulder';
v.vx = v.dir * 0.35;
if (valleyState.tick % 90 === 0) {
const r = requestSensoryReward({ source: 'valley', entityId: 'v0', tier: 1, focusActive: false });
if (r.showEmote) { v.emote = 'sweat'; v.emoteTimer = 9; }
}
} else {
v.state = 'stroll';
if (Math.abs(v.vx) < 0.3 || Math.abs(v.vx) > 1.2) v.vx = v.dir * 0.6;
if (valleyState.tick % 120 === v.id * 60) {
const r = requestSensoryReward({ source: 'valley', entityId: 'v' + v.id, tier: 1, focusActive: false });
if (r.showEmote) {
v.emote = s === 'spring' ? 'water' : s === 'summer' ? 'sparkle' : s === 'autumn' ? 'music' : 'heart';
v.emoteTimer = 8;
}
}
}
v.x += v.vx;
if (v.x < 56) { v.x = 56; v.dir = 1; v.vx = Math.abs(v.vx); }
if (v.x > VW - 16) { v.x = VW - 16; v.dir = -1; v.vx = -Math.abs(v.vx); }
}
}
function renderValleyFrame() {
const ctx = valleyState.ctx;
if (!ctx) return;
const s = getActiveValleySeason();
const b = BIOMES[s];
const lm = isLightMode();
ctx.fillStyle = lm ? b.skyLight : b.sky;
ctx.fillRect(0, 0, VW, FLOOR_Y);
ctx.fillStyle = lm ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.05)';
ctx.fillRect(0, 28, VW, FLOOR_Y - 28);
ctx.fillRect(36, 22, 64, 8);
ctx.fillRect(142, 20, 74, 10);
if (!lm) {
ctx.fillStyle = '#fde68a';
[[64, 7], [116, 11], [154, 6], [202, 13], [224, 8]].forEach(([sx, sy], i) => {
if ((valleyState.tick + i) % 9 !== 0) ctx.fillRect(sx, sy, 1, 1);
});
}
ctx.fillStyle = b.turf;
ctx.fillRect(0, FLOOR_Y, VW, VH - FLOOR_Y);
ctx.fillStyle = b.turfAlt;
for (let gx = 4; gx < VW; gx += 16) {
ctx.fillRect(gx, FLOOR_Y + 1, 8, 2);
}
const world = valleyState.world;
const tier = world ? world.prosperityTier : 0;
const hearthStage = world ? world.hearthStage : 0;
const cottageCol = world?.activeCottage?.color || (s === 'winter' ? '#e8f4fc' : '#b84237');
if (tier >= 1) {
ctx.fillStyle = lm ? '#b39573' : '#6e5746';
for (let cx = 42; cx < 198; cx += 10) ctx.fillRect(cx, FLOOR_Y + 1, 7, 2);
}
if (tier >= 2) {
ctx.fillStyle = '#24150d';
ctx.fillRect(46, 16, 134, 1);
const lCols = ['#ffd166', '#ff4d6d', '#2dd4bf', '#a78bfa'];
for (let lx = 52; lx < 176; lx += 12) {
ctx.fillStyle = lCols[Math.abs(lx) % lCols.length];
ctx.fillRect(lx, 17 + (lx % 24 === 0 ? 1 : 0), 2, 2);
}
}
ctx.fillStyle = '#542c12';
ctx.fillRect(14, FLOOR_Y - 14, 28, 14);
ctx.fillStyle = '#e6c89a';
ctx.fillRect(15, FLOOR_Y - 13, 26, 13);
ctx.fillStyle = cottageCol;
for (let i = 0; i < 8; i++) ctx.fillRect(12 + i, FLOOR_Y - 14 - i, 32 - i * 2, 1);
if (hearthStage > 0) {
ctx.fillStyle = hearthStage >= 3 ? 'rgba(255,209,102,0.34)' : hearthStage === 2 ? 'rgba(255,180,90,0.24)' : 'rgba(255,160,80,0.16)';
ctx.fillRect(110 - hearthStage * 4, FLOOR_Y - 14, 20 + hearthStage * 8, 14);
}
ctx.fillStyle = '#6e3d21';
ctx.fillRect(20, FLOOR_Y - 8, 5, 8);
ctx.fillStyle = '#ffd166';
ctx.fillRect(30, FLOOR_Y - 10, 6, 5);
ctx.fillStyle = '#64748b';
ctx.fillRect(34, FLOOR_Y - 25, 4, 8);
const sy = (valleyState.tick >> 1) % 6;
ctx.fillStyle = 'rgba(255,255,255,0.6)';
ctx.fillRect(35, FLOOR_Y - 28 - sy, 2, 2);
if (tier >= 3) {
ctx.fillStyle = '#8f5633';
ctx.fillRect(52, FLOOR_Y - 9, 14, 9);
ctx.fillStyle = cottageCol;
ctx.fillRect(50, FLOOR_Y - 12, 18, 3);
}
if (tier >= 4) {
ctx.fillStyle = '#f97316';
ctx.fillRect(14, FLOOR_Y - 3, 4, 3);
ctx.fillRect(17, FLOOR_Y - 4, 2, 2);
ctx.fillStyle = '#ffd166';
ctx.fillRect(202, FLOOR_Y - 12, 2, 2);
}
ctx.fillStyle = '#4f3524';
ctx.fillRect(214, FLOOR_Y - 24, 14, 24);
ctx.fillStyle = world?.clocktower?.status === 'waiting' ? '#6b4730' : '#fdf0d5';
ctx.fillRect(217, FLOOR_Y - 20, 8, 8);
if (world?.clocktower?.status !== 'waiting') {
ctx.fillStyle = world?.clocktower?.status === 'class_soon' ? '#ffd166' : '#18141c';
ctx.fillRect(220, FLOOR_Y - 18, 2, 4);
ctx.fillRect(220, FLOOR_Y - 16, 4, 2);
}
const p0 = valleyState.villagers[0]?.state === 'peek';
const p1 = valleyState.villagers[1]?.state === 'peek';
const isLush = Boolean(world?.lushTrees);
drawTree(ctx, TREES[0], s, p0, isLush);
drawTree(ctx, TREES[1], s, p1, isLush);
if (isLush) drawTree(ctx, 128, s, false, true);
if (s === 'autumn') {
[108, 118, 128, 138].forEach((px, i) => {
ctx.fillStyle = '#eab308';
ctx.fillRect(px, FLOOR_Y - 6, 1, 6);
ctx.fillRect(px - 1, FLOOR_Y - 7 + ((valleyState.tick >> 2) % 2), 3, 2);
if (i % 2 === 0) {
ctx.fillStyle = '#15803d';
ctx.fillRect(px + 4, FLOOR_Y - 5, 2, 1);
ctx.fillStyle = '#f97316';
ctx.fillRect(px + 2, FLOOR_Y - 4, 5, 4);
}
});
} else if (s === 'winter') {
ctx.fillStyle = '#ffffff';
ctx.fillRect(204, FLOOR_Y - 6, 6, 6);
ctx.fillRect(205, FLOOR_Y - 10, 4, 4);
ctx.fillStyle = '#f97316';
ctx.fillRect(209, FLOOR_Y - 9, 2, 1);
ctx.fillStyle = '#542c12';
ctx.fillRect(116, FLOOR_Y - 2, 8, 2);
ctx.fillStyle = (valleyState.tick % 2 === 0) ? '#f97316' : '#ffd166';
ctx.fillRect(118, FLOOR_Y - 5, 4, 3);
} else if (s === 'spring') {
[110, 124, 138].forEach((fx) => {
ctx.fillStyle = '#22c55e';
ctx.fillRect(fx, FLOOR_Y - 3, 1, 3);
ctx.fillStyle = '#f48fb1';
ctx.fillRect(fx - 1, FLOOR_Y - 5, 3, 2);
});
} else if (s === 'summer') {
ctx.fillStyle = '#b91c1c';
ctx.fillRect(116, FLOOR_Y - 2, 12, 2);
ctx.fillStyle = '#22c55e';
ctx.fillRect(120, FLOOR_Y - 5, 4, 3);
}
for (const pr of valleyState.props) {
ctx.fillStyle = s === 'autumn' ? '#f97316' : s === 'winter' ? '#ffffff' : s === 'spring' ? '#f48fb1' : '#e12d39';
ctx.fillRect(Math.round(pr.x - 2), FLOOR_Y - 4, 4, 4);
}
for (const sb of valleyState.snowballs) {
ctx.fillStyle = '#ffffff';
ctx.fillRect(Math.round(sb.x), Math.round(sb.y), 3, 3);
}
if (valleyState.chicken.active) {
const cx = Math.round(valleyState.chicken.x);
const cy = FLOOR_Y - 5 - (valleyState.chicken.jumpT > 0 ? 7 : 0);
ctx.fillStyle = '#ffffff';
ctx.fillRect(cx - 2, cy, 5, 4);
ctx.fillStyle = '#e12d39';
ctx.fillRect(cx - 1, cy - 1, 2, 1);
ctx.fillStyle = '#f59e0b';
ctx.fillRect(cx - 3, cy + 1, 1, 1);
}
for (const v of valleyState.villagers) {
drawVillagerSprite(ctx, v, s);
}
ctx.fillStyle = b.particle;
for (const pt of valleyState.particles) {
ctx.fillRect(Math.round(pt.x), Math.round(pt.y), s === 'summer' ? 2 : 1, s === 'summer' ? 2 : 1);
}
for (const c of valleyState.confetti) {
ctx.fillStyle = c.col;
ctx.fillRect(Math.round(c.x), Math.round(c.y), 2, 2);
}
for (const h of valleyState.chimneyHearts) {
ctx.fillStyle = '#ff4d6d';
ctx.fillRect(h.x, h.y, 3, 2);
ctx.fillRect(h.x + 1, h.y + 2, 1, 1);
}
}
function handleValleyClick(vx, vy) {
const now = Date.now();
const sIdx = valleyState.snowballs.findIndex((sb) => Math.abs(sb.x - vx) < 8 && Math.abs(sb.y - vy) < 8);
if (sIdx >= 0) {
const sb = valleyState.snowballs.splice(sIdx, 1)[0];
for (let i = 0; i < 6; i++) {
valleyState.confetti.push({ x: sb.x, y: sb.y, vx: (i - 3) * 0.8, vy: -1.5, col: '#ffffff', life: 8 });
}
renderValleyFrame();
return 'snowball';
}
if (valleyState.chicken.active && Math.abs(valleyState.chicken.x - vx) < 9 && vy >= FLOOR_Y - 12) {
valleyState.chicken.jumpT = 6;
renderValleyFrame();
return 'chicken';
}
for (const v of valleyState.villagers) {
if (Math.abs(v.x - vx) <= 10 && vy >= FLOOR_Y - 22) {
valleyState.pokesTotal++;
playUiTick();
const poke = recordPoke('v' + v.id, now);
v.pokes = poke.count;
v.lastPokeMs = now;
v.dir = vx <= v.x ? 1 : -1;
if (poke.stage === 'first') {
v.state = 'jump';
v.jumpFrame = 0;
v.stateTimer = 18;
if (poke.showEmote) {
v.emote = 'bang';
v.emoteTimer = 10;
}
} else if (poke.stage === 'trip') {
v.state = 'trip';
v.stateTimer = 7;
v.peekTree = Math.abs(v.x - TREES[0]) < Math.abs(v.x - TREES[1]) ? TREES[0] : TREES[1];
v.emote = null;
v.emoteTimer = 0;
} else {
v.state = 'peek';
v.vx = 0;
v.stateTimer = 28;
v.emote = null;
v.emoteTimer = 0;
v.caption = 'BUSY!';
v.captionTimer = 12;
}
renderValleyFrame();
return poke.stage;
}
}
if (vx >= COTTAGE.x1 && vx <= COTTAGE.x2 && vy >= COTTAGE.y1) {
valleyState.chimneyHearts.push({ x: 35, y: 12, life: 12 });
renderValleyFrame();
return 'cottage';
}
for (const tx of TREES) {
if (Math.abs(vx - tx) < 12 && vy >= 12 && vy <= FLOOR_Y) {
for (let i = 0; i < 6; i++) {
valleyState.confetti.push({ x: tx + (i - 3) * 3, y: 20, vx: (i - 3) * 0.4, vy: 0.8, col: BIOMES[getActiveValleySeason()].particle, life: 10 });
}
for (const v of valleyState.villagers) {
if (Math.abs(v.x - tx) < 22) {
v.state = 'jump'; v.jumpFrame = 0; v.stateTimer = 4;
const r = requestSensoryReward({ source: 'valley', entityId: 'v' + v.id, tier: 1, focusActive: valleyState.focusActive });
if (r.showEmote) { v.emote = 'shiver'; v.emoteTimer = 8; }
}
}
renderValleyFrame();
return 'tree';
}
}
valleyState.props.push({ x: Math.max(58, Math.min(VW - 18, Math.round(vx))) });
renderValleyFrame();
return 'prop';
}
function updateSeasonBadgeUI() {
const pref = getValleySeasonPref();
const active = getActiveValleySeason();
for (const btn of valleyState.seasonButtons) {
const mode = btn.getAttribute('data-season-mode');
btn.classList.toggle('is-active', pref === mode);
btn.setAttribute('aria-pressed', String(pref === mode));
}
if (valleyState.seasonTagEl) {
const statusLine = valleyState.world ? ` · ${formatValleyStatus(valleyState.world, isZh())}` : '';
valleyState.seasonTagEl.textContent = (isZh()
? (pref === 'auto' ? `每日轮换 · ${st(`valley_${active}`)}` : st(`valley_${active}`))
: (pref === 'auto' ? `Daily · ${st(`valley_${active}`)}` : st(`valley_${active}`))) + statusLine;
}
}
function destroyStudyValley() {
if (valleyState.timerId) {
clearInterval(valleyState.timerId);
valleyState.timerId = 0;
}
valleyState.running = false;
valleyState.active = false;
}
function getStudyValleyState() {
return {
active: valleyState.active,
running: valleyState.running,
season: getActiveValleySeason(),
seasonPref: getValleySeasonPref(),
tick: valleyState.tick,
pokesTotal: valleyState.pokesTotal,
villagerStates: valleyState.villagers.map((v) => v.state)
};
}
function renderStudyValleyStrip() {
destroyStudyValley();
valleyState.villagers = makeInitialVillagers();
valleyState.props = [];
valleyState.snowballs = [];
valleyState.confetti = [];
valleyState.chimneyHearts = [];
valleyState.tick = 0;
const canvas = el('canvas', {
className: 'study-valley__canvas',
width: VW,
height: VH,
'data-testid': 'study-valley-canvas',
'aria-label': t('valley_title')
});
const ctx = canvas.getContext?.('2d') || null;
if (ctx) ctx.imageSmoothingEnabled = false;
canvas.addEventListener?.('click', (e) => {
const rect = canvas.getBoundingClientRect?.();
if (!rect || !rect.width || !rect.height) {
handleValleyClick(valleyState.villagers[0].x, FLOOR_Y - 8);
return;
}
const vx = ((e.clientX - rect.left) / rect.width) * VW;
const vy = ((e.clientY - rect.top) / rect.height) * VH;
handleValleyClick(vx, vy);
});
const seasonButtons = [
el('button', {
type: 'button',
className: 'valley-pill',
'data-testid': 'valley-season-btn',
'data-season-mode': 'auto',
'data-season': 'auto',
title: isZh() ? '按日自动轮换四季' : 'Auto rotate daily',
onClick: () => setValleySeasonOverride('auto')
}, createPixelIcon('auto', 12), el('span', { text: isZh() ? '日轮' : 'Auto' })),
...VALLEY_SEASONS.map((s) => el('button', {
type: 'button',
className: 'valley-pill',
'data-testid': 'valley-season-btn',
'data-season-mode': s,
'data-season': s,
title: st(`valley_${s}`),
onClick: () => setValleySeasonOverride(s)
}, createPixelIcon(s, 12)))
];
const fullMapBtn = el('button', {
type: 'button',
className: 'valley-pill',
'data-testid': 'open-full-village-btn',
title: isZh() ? '打开全屏像素村庄地图' : 'Open Full-Screen Village Map',
onClick: () => {
try { localStorage.setItem('sp_notes_mode', 'galaxy'); } catch (_) {}
if (globalThis.location) globalThis.location.hash = '#notes';
}
}, createPixelIcon('village', 10), el('span', { text: isZh() ? '全屏村' : 'Full Map' }));
const seasonTagEl = el('span', { className: 'study-valley__tag' });
const bar = el('div', 'study-valley__bar',
el('div', 'study-valley__title', createPixelIcon('village', 20), el('strong', { text: t('valley_title') }), seasonTagEl),
el('div', 'study-valley__seasons', ...seasonButtons, fullMapBtn)
);
const stripEl = el('div', {
className: 'card study-valley',
'data-testid': 'study-valley-strip'
}, bar, canvas);
valleyState.canvas = canvas;
valleyState.ctx = ctx;
valleyState.stripEl = stripEl;
valleyState.seasonButtons = seasonButtons;
valleyState.seasonTagEl = seasonTagEl;
valleyState.active = true;
syncContextFromStore();
updateSeasonBadgeUI();
renderValleyFrame();
const reduced = Boolean(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
if (!reduced) {
valleyState.timerId = setInterval(() => {
if (!valleyState.stripEl?.isConnected || globalThis.document?.hidden) {
if (!valleyState.stripEl?.isConnected) destroyStudyValley();
return;
}
stepSimulation();
renderValleyFrame();
}, TICK_MS);
valleyState.running = true;
}
return stripEl;
}
globalThis.__notifyStudyValley = notifyStudyValleyEvent;
Object.defineProperty(__exp, "setValleyPref", { enumerable: true, get: () => setValleyPref });
Object.defineProperty(__exp, "setValleySeasonOverride", { enumerable: true, get: () => setValleySeasonOverride });
Object.defineProperty(__exp, "notifyStudyValleyEvent", { enumerable: true, get: () => notifyStudyValleyEvent });
Object.defineProperty(__exp, "renderValleyFrame", { enumerable: true, get: () => renderValleyFrame });
Object.defineProperty(__exp, "handleValleyClick", { enumerable: true, get: () => handleValleyClick });
Object.defineProperty(__exp, "destroyStudyValley", { enumerable: true, get: () => destroyStudyValley });
Object.defineProperty(__exp, "getStudyValleyState", { enumerable: true, get: () => getStudyValleyState });
Object.defineProperty(__exp, "renderStudyValleyStrip", { enumerable: true, get: () => renderStudyValleyStrip });
Object.defineProperty(__exp, "VALLEY_SEASONS", { enumerable: true, get: () => VALLEY_SEASONS });
Object.defineProperty(__exp, "getActiveValleySeason", { enumerable: true, get: () => getActiveValleySeason });
Object.defineProperty(__exp, "getValleyPref", { enumerable: true, get: () => getValleyPref });
Object.defineProperty(__exp, "getValleySeasonPref", { enumerable: true, get: () => getValleySeasonPref });
});
__def("features/valley/valley-view.js", function(__req, __exp) {
const { clear, el } = __req("ui/dom.js");
const { createPixelIcon } = __req("ui/pixel-icons.js");
const { isZh, t } = __req("core/i18n.js");
const { st } = __req("features/study/study-i18n.js");
const { getStore } = __req("core/env.js");
const { computeHollowMaterials, computeValleyState, formatValleyStatus, getValleyPref, setValleyPref } = __req("core/valley-state.js");
const { getFocusState } = __req("ui/focus-dock.js");
const { destroyStudyValley, renderStudyValleyStrip } = __req("ui/study-valley.js");
const { showToast } = __req("ui/toast.js");
const { downloadAttachment, formatFileSize, getAllBurdenAttachments, openAttachment } = __req("core/attachments.js");
const HOLLOW_ARCHETYPES = [
{ id: 'observatory', en: 'Observatory', zh: '观星台' },
{ id: 'greenhouse', en: 'Winter Greenhouse', zh: '冬日温室' },
{ id: 'scriptorium', en: 'Scriptorium', zh: '抄经阁' },
{ id: 'workshop', en: 'Clockwork Workshop', zh: '钟表作坊' },
{ id: 'cottage', en: 'Cottage', zh: '守夜木屋' }
];
let builderOpen = false;
let activeArch = 'observatory';
function renderValleyView(ctx = {}) {
const store = getStore();
const root = el('div', { className: 'stack', 'data-testid': 'valley-view' });
if (!getValleyPref()) {
root.appendChild(el('div', 'card card--pad stack',
el('div', 'row', createPixelIcon('village', 20), el('strong', { text: t('valley_title') })),
el('p', { className: 'cmdk__meta', text: st('valley_disabled_msg') }),
el('div', 'row',
el('button', {
type: 'button',
className: 'btn btn--sm btn--primary',
text: st('valley_enable_btn'),
onClick: () => {
setValleyPref(true);
ctx.refresh?.();
}
})
)
));
return root;
}
root.appendChild(renderStudyValleyStrip());
ctx.scope?.onCleanup?.(destroyStudyValley);
const vs = computeValleyState(store, getFocusState());
const mats = computeHollowMaterials(store);
const statusLine = formatValleyStatus(vs, isZh());
const ctLabel = vs.clocktower?.status === 'in_class' && vs.clocktower.currentSubject
? vs.clocktower.currentSubject.name
: vs.clocktower?.status === 'class_soon' && vs.clocktower.upcomingSubject
? `${vs.clocktower.upcomingSubject.name} (${vs.clocktower.minsUntil}m)`
: (isZh() ? '安宁' : 'Calm');
const buildsSlot = el('div', 'card card--quiet card--pad stack');
buildsSlot.hidden = !builderOpen;
const syncBuildsToFolio = (builds) => {
try {
globalThis.document?.querySelector?.('#folio-stage iframe')?.contentWindow?.postMessage?.({
type: 'landscape-hollow-builds',
builds
}, '*');
} catch (_) {}
};
const renderBuilder = () => {
clear(buildsSlot);
const zh = isZh();
const builds = { ...(store?.settings?.()?.valleyBuilds || {}) };
buildsSlot.appendChild(el('div', 'row row--between row--wrap',
el('strong', { text: zh ? '寂谷修筑台 · 五种冬夜建筑' : 'Hollow Preservation Builder' }),
el('span', { className: 'cmdk__meta', text: zh ? '选择形制后点击地块安放' : 'Choose an archetype then place onto a plot' })
));
buildsSlot.appendChild(el('div', 'row row--wrap', ...HOLLOW_ARCHETYPES.map((a) => el('button', {
type: 'button',
className: `chip${activeArch === a.id ? ' is-active' : ''}`,
'data-arch': a.id,
text: zh ? a.zh : a.en,
onClick: () => { activeArch = a.id; renderBuilder(); }
}))));
const grid = el('div', 'row row--wrap');
for (let i = 0; i < 6; i++) {
const placedId = builds[String(i)] || '';
const archObj = HOLLOW_ARCHETYPES.find((a) => a.id === placedId);
grid.appendChild(el('button', {
type: 'button',
className: `btn btn--xs${archObj ? ' btn--soft' : ''}`,
'data-testid': `hollow-plot-${i}`,
text: archObj ? `#${i + 1} · ${zh ? archObj.zh : archObj.en}` : `#${i + 1} · +`,
onClick: () => {
const next = { ...(store?.settings?.()?.valleyBuilds || {}) };
if (next[String(i)] === activeArch) delete next[String(i)];
else next[String(i)] = activeArch;
store?.setSettings?.({ valleyBuilds: next });
syncBuildsToFolio(next);
showToast(t('toast_saved'), 'ok');
renderBuilder();
}
}));
}
buildsSlot.appendChild(grid);
};
renderBuilder();
const openVillageBtn = el('button', {
type: 'button',
className: 'btn btn--sm btn--primary',
'data-testid': 'valley-open-village-btn',
onClick: () => {
try { localStorage.setItem('sp_notes_mode', 'galaxy'); } catch (_) {}
ctx.navigate?.('notes');
}
}, createPixelIcon('village', 10), el('span', { text: st('valley_open_village') }));
const shapeBtn = el('button', {
type: 'button',
className: `btn btn--sm${builderOpen ? ' btn--primary' : ' btn--soft'}`,
'data-testid': 'village-stewardship-btn',
onClick: () => {
builderOpen = !builderOpen;
buildsSlot.hidden = !builderOpen;
if (builderOpen) renderBuilder();
}
}, createPixelIcon('preserve', 10), el('span', { text: isZh() ? '修筑寂谷' : 'Shape The Hollow' }));
const folioBtn = el('button', {
type: 'button',
className: 'btn btn--xs btn--ghost',
text: isZh() ? '阅读宪章 →' : 'Read The Folio →',
onClick: () => ctx.navigate?.('settings')
});
root.appendChild(el('div', 'card card--pad stack',
el('div', 'row row--between row--wrap',
el('div', 'row', createPixelIcon('sparkle', 10), el('strong', { text: st('valley_almanac') })),
el('div', 'row row--wrap', folioBtn, shapeBtn, openVillageBtn)
),
el('div', { className: 'cmdk__meta', text: statusLine }),
vs.integrityReverted ? el('div', {
className: 'cmdk__meta',
'data-testid': 'valley-integrity-notice',
text: isZh()
? '检测到未验证的寂谷修改并已重置加成 —— 修筑仅反映真实留存积累。'
: 'Unverified Hollow modification reset — stewardship reflects genuine preserved effort.'
}) : null,
el('div', 'row row--wrap',
el('span', { className: 'chip is-active', 'data-testid': 'valley-clock-chip', text: `${st('valley_clock')}: ${ctLabel}` }),
el('span', { className: 'chip', text: `${st('valley_hearth')}: ${vs.hearthStage}/3` }),
el('span', { className: 'chip', 'data-testid': 'valley-prosperity-chip', text: `${st('valley_prosperity')}: Tier ${vs.prosperityTier}` }),
vs.lushTrees ? el('span', { className: 'chip is-active', 'data-testid': 'valley-lush-chip', text: st('valley_lush') }) : null,
el('span', { className: 'chip', 'data-testid': 'hollow-mat-timber', text: isZh() ? `陈木 ${mats.timber}` : `Weathered Timber ${mats.timber}` }),
el('span', { className: 'chip', 'data-testid': 'hollow-mat-stone', text: isZh() ? `苍石 ${mats.stone}` : `Pale Stone ${mats.stone}` }),
el('span', { className: 'chip', 'data-testid': 'hollow-mat-glass', text: isZh() ? `冬琉璃 ${mats.winterglass}` : `Winterglass ${mats.winterglass}` }),
vs.activeCottage ? el('span', { className: 'chip', text: vs.activeCottage.name }) : null
)
));
root.appendChild(buildsSlot);
const zh = isZh();
const allAtts = getAllBurdenAttachments(store);
const filesCard = el('div', { className: 'card card--pad stack', 'data-testid': 'valley-subject-files' },
el('div', 'row row--between',
el('strong', { text: zh ? '科目任务附件库（已同步）' : 'Subject Burden Files (Synced)' }),
el('button', {
type: 'button',
className: 'btn btn--xs btn--ghost',
text: zh ? '在笔记中查看 →' : 'Open Notes →',
onClick: () => ctx.navigate?.('notes')
})
)
);
if (!allAtts.length) {
filesCard.appendChild(el('span', {
className: 'cmdk__meta',
text: zh ? '在任意作业或待办中添加附件后，将按科目同步展示于此处与笔记中。' : 'Attach files to any burden to see them synced here and in Notes by subject.'
}));
} else {
const groups = new Map();
for (const item of allAtts) {
const k = item.subjectId || '__general__';
if (!groups.has(k)) groups.set(k, []);
groups.get(k).push(item);
}
for (const [sid, list] of groups.entries()) {
const hasSub = sid !== '__general__';
const sName = hasSub ? (store.subjectName(sid) || sid) : t('unfiled');
const sCol = hasSub ? store.subjectColor(sid) : '#64748b';
const rows = list.map((item) => el('div', 'kv-row',
el('div', { className: 'stack', style: { gap: '2px', minWidth: 0 } },
el('strong', { className: 'truncate', text: item.att.name }),
el('span', { className: 'cmdk__meta mono', text: `${item.taskTitle || 'Burden'} · ${formatFileSize(item.att.size)}` })
),
el('div', 'row',
el('button', {
type: 'button',
className: 'btn btn--xs btn--primary',
'data-testid': 'valley-file-show',
text: zh ? '查看文件' : 'Show File',
onClick: () => openAttachment(item.att, store)
}),
el('button', {
type: 'button',
className: 'btn btn--xs btn--soft',
'data-testid': 'valley-file-download',
text: zh ? '下载' : 'Download',
onClick: () => downloadAttachment(item.att, store)
})
)
));
filesCard.appendChild(el('div', 'card card--quiet card--pad stack',
el('div', 'row',
el('span', { className: 'taskrow__dot', style: { background: sCol } }),
el('strong', { text: sName }),
el('span', { className: 'chip mono', text: String(list.length) })
),
...rows
));
}
}
root.appendChild(filesCard);
return root;
}
Object.defineProperty(__exp, "renderValleyView", { enumerable: true, get: () => renderValleyView });
});
__def("features/timetable/timetable-view.js", function(__req, __exp) {
const { clear, el } = __req("ui/dom.js");
const { icon } = __req("ui/icons.js");
const { isZh, t } = __req("core/i18n.js");
const { getStore, getSync, getTimetableImport, getU } = __req("core/env.js");
const { ensureStudyLoaded } = __req("core/loader.js");
const { openDialog } = __req("ui/dialog.js");
const { showToast } = __req("ui/toast.js");
const { mountNpcPerchLazy } = __req("ui/ambient-bridge.js");
const { exportLandscapeIcs, importIcsTransactional } = __req("ics/ics.ts");
const { st: stTr } = __req("features/study/study-i18n.js");
const DOW_EN = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const DOW_ZH = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];
const SUBJECT_COLOR_PRESETS = [
'#ef4444', '#f97316', '#f59e0b', '#eab308', '#22c55e', '#14b8a6',
'#06b6d4', '#3b82f6', '#6366f1', '#a855f7', '#ec4899', '#64748b'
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
let pendingColor = subjSel.value ? store.subjectColor(subjSel.value) : SUBJECT_COLOR_PRESETS[7];
const colorInp = el('input', {
type: 'color',
'data-testid': 'tt-cell-color-input',
value: /^#[0-9a-f]{6}$/i.test(pendingColor) ? pendingColor : '#3b82f6',
style: { width: '34px', height: '26px', padding: '1px', border: '1px solid var(--border)', background: 'transparent', cursor: 'pointer' }
});
const colorHexLabel = el('span', { className: 'mono cmdk__meta', text: colorInp.value });
const applyPreviewColor = (hex) => {
pendingColor = hex;
if (/^#[0-9a-f]{6}$/i.test(hex)) colorInp.value = hex;
colorHexLabel.textContent = hex;
};
colorInp.addEventListener('input', () => applyPreviewColor(colorInp.value));
subjSel.addEventListener('change', () => {
if (subjSel.value) applyPreviewColor(store.subjectColor(subjSel.value));
});
const swatches = el('div', 'row row--wrap',
colorInp,
colorHexLabel,
...SUBJECT_COLOR_PRESETS.slice(0, 8).map((hex) => el('button', {
type: 'button',
'aria-label': hex,
style: { width: '16px', height: '16px', padding: '0', border: '1px solid var(--px-drop,#000)', background: hex, cursor: 'pointer' },
onClick: () => applyPreviewColor(hex)
}))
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
store.patch('subjects', s.id, { color: hex });
getSync()?.now?.();
draw();
onSaved?.();
};
const pick = el('input', {
type: 'color',
'data-testid': 'tt-subject-color-input',
'data-subject-id': s.id,
value: /^#[0-9a-f]{6}$/i.test(curCol) ? curCol : '#3b82f6',
'aria-label': `${store.subjectName(s.id)} color`,
style: { width: '30px', height: '24px', padding: '1px', border: '1px solid var(--border)', background: 'transparent', cursor: 'pointer' }
});
pick.addEventListener('change', () => setColor(pick.value));
listEl.appendChild(el('div', {
className: 'kv-row',
'data-testid': 'tt-color-row',
style: { flexDirection: 'column', alignItems: 'stretch', gap: '6px' }
},
el('div', {
className: 'row row--between',
'data-testid': 'tt-color-row-head',
style: { width: '100%', minWidth: 0, gap: '8px' }
},
el('div', { className: 'row', style: { minWidth: 0, gap: '6px' } },
el('span', { className: 'taskrow__dot', style: { background: curCol, flexShrink: '0' } }),
el('strong', { text: store.subjectName(s.id), style: { overflowWrap: 'anywhere' } })
),
el('span', { className: 'mono cmdk__meta', text: curCol, style: { flexShrink: '0' } })
),
el('div', {
className: 'row row--wrap',
'data-testid': 'tt-color-row-swatches',
style: { width: '100%', gap: '6px' }
},
...SUBJECT_COLOR_PRESETS.map((hex) => el('button', {
type: 'button',
'data-testid': 'tt-color-swatch',
'data-subject-id': s.id,
'data-color': hex,
'aria-label': `${store.subjectName(s.id)} ${hex}`,
style: {
width: '16px',
height: '16px',
padding: '0',
border: curCol.toLowerCase() === hex ? '2px solid var(--text)' : '1px solid var(--px-drop,#000)',
background: hex,
cursor: 'pointer'
},
onClick: () => setColor(hex)
})),
pick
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
const periods = store.all('periods').slice().sort((a, b) => (a.index || 0) - (b.index || 0));
const daysCount = store.settings().showWeekends ? 7 : 5;
const dowHeaders = (isZh() ? DOW_ZH : DOW_EN).slice(0, daysCount);
const actualWeek = store.weekFor(today);
const wkSeg = el('div', { className: 'seg', role: 'tablist' },
el('button', {
type: 'button',
role: 'tab',
'aria-selected': String(weekView === 'A'),
className: `seg__btn${weekView === 'A' ? ' is-active' : ''}`,
text: stTr('tt_week_a'),
onClick: () => { weekView = 'A'; rerender(); }
}),
el('button', {
type: 'button',
role: 'tab',
'aria-selected': String(weekView === 'B'),
className: `seg__btn${weekView === 'B' ? ' is-active' : ''}`,
text: stTr('tt_week_b'),
onClick: () => { weekView = 'B'; rerender(); }
})
);
const setActualBtn = actualWeek !== weekView
? el('button', {
type: 'button',
className: 'btn btn--xs btn--soft',
text: stTr('tt_set_week'),
onClick: () => {
store.setRotationWeek(weekView, today);
showToast(t('toast_saved'), 'ok');
rerender();
}
})
: null;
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
const toolbar = el('div', 'row row--between row--wrap',
el('div', 'row row--wrap', wkSeg, setActualBtn),
el('div', 'row row--wrap',
icsInp,
el('button', {
type: 'button',
className: 'btn btn--sm',
'data-testid': 'tt-import-btn',
onClick: async () => {
await ensureStudyLoaded();
const imp = getTimetableImport();
if (imp?.open) imp.open(rerender);
}
}, icon('upload', 16), el('span', { text: stTr('tt_import') })),
el('button', {
type: 'button',
className: 'btn btn--sm btn--soft',
'data-testid': 'tt-export-ics-btn',
text: isZh() ? '导出 .ics' : 'Export .ics',
onClick: () => {
u.download(`landscape-schedule-${today}.ics`, exportLandscapeIcs(store, u), 'text/calendar');
showToast(t('toast_saved'), 'ok');
}
}),
el('button', {
type: 'button',
className: 'btn btn--sm btn--soft',
'data-testid': 'tt-import-ics-btn',
text: isZh() ? '导入 .ics' : 'Import .ics',
onClick: () => icsInp.click()
}),
el('button', {
type: 'button',
className: 'btn btn--sm btn--soft',
'data-testid': 'tt-colors-btn',
text: isZh() ? '科目颜色' : 'Subject Colors',
onClick: () => openSubjectColorsDialog(rerender)
}),
el('button', {
type: 'button',
className: 'btn btn--sm btn--ghost',
text: stTr('tt_periods'),
onClick: () => openPeriodEditor(rerender)
})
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
const gridCard = el('div', 'card card--pad tt-grid-wrap',
el('table', 'tt-table', el('thead', null, headRow), el('tbody', null, ...bodyRows))
);
mountNpcPerchLazy(gridCard, {
character: 'milo',
slot: 'timetable',
withValleyState: true,
withMiloScarf: true
});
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
el('div', { className: 'identity-gw__sub', text: zh ? '亦可随时于设置中更改或任吾名被遗忘。' : 'You can change or forget your name anytime in Settings.' }),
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
text: zh ? '不愿具名 · 任吾名被遗忘' : 'Prefer not to say · Let my name be forgotten',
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
const { claimQuestBonus } = __req("core/valley-state.js");
const { playFanfare, playSuccessChime } = __req("core/audio.js");
const LS_ONBOARDED = 'sp.v10.onboarded';
const FINALE_TICK_MS = 170;
const OB_STR = {
en: {
ob_guide_label: 'Let My Past Be Forgotten',
ob_claim_bonus: 'Preserve +Prosperity & Pines',
ob_bonus_claimed: 'Preserved · +Prosperity & Pines',
ob_skip: 'Leave As Is',
ob_back: 'Back',
ob_next: 'Next Decision ->',
ob_finish: 'Seal & Forget Past',
ob_finale_title: 'It Is Forgotten',
ob_finale_sub: 'Yesterday holds no claim here. Preserve only what is yours to keep.',
ob_finale_cta: 'Make the First Decision'
},
zh: {
ob_guide_label: '任过往归于遗忘',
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
title: zh ? '第一重抉择 · 定下你的时序' : 'Decision I · Claim Your Hours',
body: zh
? '先把真实的一周课表落定于此。只要时序既明，当前节次、速记科目与寂谷节律皆会各归其位，不再盲目忙乱。'
: 'Map the claimed hours first. Once Hours are known, current periods, subject recognition, GPA credits, and The Hollow fall quietly into order.',
actionLabel: zh ? '写入 1 节示例物理课' : 'Place 1 Sample Hour'
},
{
view: 'tasks',
spotlight: '.quickcap',
icon: 'decision',
title: zh ? '第二重抉择 · 一行落笔记负重' : 'Decision II · Name a Burden in One Line',
body: zh
? '不必填写六格表单。落笔一行“物理 练习卷3 明天 40分钟 !! #考试”，科目、时限与缓急即刻归档；不愿背负之事，亦可延后或遗忘。'
: 'No six-box forms. Write one line like "Phy ws3 tmw 40m !! #exam" — subject, deadline, weight, and urgency separate immediately on the page.',
actionLabel: zh ? '填入一行示范' : 'Inscribe Sample Burden'
},
{
view: 'today',
spotlight: '.budget-card',
icon: 'hourglass',
title: zh ? '第三重抉择 · 衡度今夜之重，或归于缄默' : 'Decision III · Weigh Tonight or Invoke Silence',
body: zh
? '你的耗时估算将化作今夜之重，不加美化地呈于眼前。未决旧事可延后、纳入今夜或任其遗忘；若数字刺眼，随时开启「缄默」。'
: 'Estimated minutes weigh Tonight honestly without lectures. Unresolved burdens can be carried, deferred, or forgotten — and Silence veils the numbers anytime.',
actionLabel: zh ? '开启一次 25 分钟守夜' : 'Begin a 25m Vigil'
},
{
view: 'notes',
spotlight: '#folio-stage, .notes-list, .topbar',
icon: 'preserve',
title: zh ? '第四重抉择 · 留存记忆，并将未言留在身后' : 'Decision IV · Preserve Memories & Leave the Unspoken Behind',
body: zh
? '每一篇记忆皆可修筑寂谷；无需人见的念头可写入「未言之页」，随时任其化雪消散。研习斋中亦备有公理推演与抗遗忘回响。'
: 'Preserved Memories shape The Hollow; words meant for no eyes live in The Unspoken until you let them be forgotten. Inside Atelier await Principia and Remembrance.',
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
claimQuestBonus(store);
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
if (!getStore()?.settings?.()?.valleyLushTrees) {
claimQuestBonus(getStore());
}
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
__def("ui/kairios-egg.js", function(__req, __exp) {
const { el } = __req("ui/dom.js");
const { isZh } = __req("core/i18n.js");
const { st } = __req("features/study/study-i18n.js");
const { playKairiosBoom, playKairiosBoop } = __req("core/audio.js");
const SVG_NS = 'http://www.w3.org/2000/svg';
let kClicks = 0;
let kExploded = false;
function resetKairiosEggState() {
kClicks = 0;
kExploded = false;
}
const GOSSIP_EN = [
'Pip alphabetizes the autumn pumpkins by stem curvature every Tuesday.',
'Milo secretly knits a matching scarf for every single course in your timetable.',
'Valley cat Nori refuses to wake up unless Prosperity lanterns hit Tier 4.',
'Mayor Thomas insists Fairhaven turnip stew has zero sugar, yet Pip spots honey jars.',
'Bella claims her strawberry seeds whisper formulas before physics quizzes.',
'Robin measured every cottage porch with a three-pixel wooden ruler twice.',
'Pip keeps a backup feather behind his straw hat just in case ink runs dry.',
'At midnight, the Valley clocktower chimes once softly so sleepers never wake.',
'Milo tried stacking seven chemistry textbooks and invented a portable stool.',
'Someone hung miniature fairy lanterns inside the spring blossom trees.',
'Legend says writing notes by candlelight grows brighter flowers on North Hill.',
'Nori only chases shooting stars when overdue tasks are forgiven cleanly.',
'Mayor Thomas once raced Pip down Main Street on a shipping crate.',
'Bella traded two prize sunflowers for a rare 16-bit inkwell.',
'Pip swears the birch trees lean slightly closer whenever you start a 25m sprint.',
'The bridge planks play an exact C-major pentatonic scale if you hop slowly.',
'Everyone in the Valley agrees: resting well builds tomorrow faster than panic.'
];
const GOSSIP_ZH = [
'小道消息：Pip 每周二都会按瓜蒂弯曲度给南瓜排队。',
'Milo 悄悄为你课表里的每一门课都织了一条对应色围巾。',
'山谷猫 Nori 非要四阶灯笼亮起才肯睁眼伸懒腰。',
'Thomas 镇长嘴上说萝卜汤不放糖，厨房里却藏着三罐蜂蜜。',
'Bella 说她家的草莓苗在物理小测前会偷偷背公式。',
'木匠 Robin 用三像素木尺把每座小屋门廊量了两遍。',
'Pip 的草帽里永远备着第二支羽毛笔，以防墨水告急。',
'午夜钟楼只会轻敲半声，生怕吵醒已经睡下的旅人。',
'Milo 试着摞七本化学书，结果发明了一张便携矮凳。',
'听说有人在春樱树梢里偷偷挂上了暖金色像素小灯笼。',
'传说在烛火下记笔记，北山坡的花朵会开得更旺。',
'只有当你温和顺延逾期任务时，Nori 才会出门追流星。',
'Thomas 镇长曾经坐在木箱上和 Pip 在主街飙车。',
'Bella 用两朵金奖向日葵换了一瓶限量 16-bit 金墨水。',
'Pip 发誓每当你开启 25 分钟专注，桦树枝就会悄悄鼓掌。',
'慢慢走过木桥时，木板会依次奏出五声音阶。',
'全村公认的秘密：睡个好觉比连夜慌张更能建好明天。'
];
const K_MAIN_RECTS = [
[1, 1, 14, 2],
[4, 3, 8, 12],
[1, 15, 14, 2],
[29, 1, 16, 2],
[30, 15, 15, 2],
[29, 3, 12, 2],
[24, 4, 11, 2],
[19, 5, 11, 2],
[14, 6, 10, 2],
[12, 7, 7, 3],
[14, 9, 8, 2],
[18, 10, 9, 2],
[23, 11, 9, 2],
[27, 12, 10, 2],
[31, 13, 10, 2]
];
const K_HI_RECTS = [
[1, 1, 14, 1],
[4, 3, 2, 12],
[29, 1, 16, 1],
[30, 15, 14, 1],
[29, 3, 11, 1],
[24, 4, 9, 1]
];
function svgRect(x, y, w, h, fill) {
const r = document.createElementNS(SVG_NS, 'rect');
r.setAttribute('x', String(x));
r.setAttribute('y', String(y));
r.setAttribute('width', String(w));
r.setAttribute('height', String(h));
r.setAttribute('fill', fill);
return r;
}
function buildFashionBigKSvg() {
const svg = document.createElementNS(SVG_NS, 'svg');
svg.setAttribute('viewBox', '0 0 46 18');
svg.setAttribute('class', 'kairios-k-svg');
svg.setAttribute('shape-rendering', 'crispEdges');
svg.setAttribute('aria-hidden', 'true');
for (const [x, y, w, h] of K_MAIN_RECTS) svg.appendChild(svgRect(x + 1, y + 1, w, h, '#1a110a'));
for (const [x, y, w, h] of K_MAIN_RECTS) svg.appendChild(svgRect(x, y, w, h, '#e9d8a6'));
for (const [x, y, w, h] of K_HI_RECTS) svg.appendChild(svgRect(x, y, w, h, '#fff7dc'));
svg.appendChild(svgRect(12, 8, 4, 2, '#f5b841'));
return svg;
}
function spawnPixelExplosion(btn) {
const rect = btn.getBoundingClientRect?.();
if (!rect || (!rect.width && !rect.height) || !document.body?.appendChild) return;
const cx = rect.left + rect.width * 0.5;
const cy = rect.top + rect.height * 0.5;
const palette = ['#f5b841', '#e9d8a6', '#fff7dc', '#ef4444', '#22c55e', '#38bdf8'];
for (let i = 0; i < 26; i++) {
const shard = el('div', { className: 'kairios-shard', 'aria-hidden': 'true' });
shard.style.background = palette[i % palette.length];
document.body.appendChild(shard);
const angle = (Math.PI * 2 * i) / 26 + (i % 3) * 0.14;
const dist = 48 + (i % 5) * 28;
const sx = Math.round(cx + ((i % 7) - 3) * 14);
const sy = Math.round(cy + ((i % 5) - 2) * 8);
const ex = Math.round(sx + Math.cos(angle) * dist);
const ey = Math.round(sy + Math.sin(angle) * dist + 24);
if (typeof shard.animate === 'function') {
const anim = shard.animate(
[
{ transform: `translate3d(${sx}px, ${sy}px, 0) scale(1.2)`, opacity: 1 },
{ transform: `translate3d(${ex}px, ${ey}px, 0) scale(0.25)`, opacity: 0 }
],
{ duration: 520 + (i % 4) * 90, easing: 'cubic-bezier(0.2, 0.9, 0.3, 1)', fill: 'forwards' }
);
const rm = () => { try { shard.remove(); } catch (_) {} };
if (anim?.finished?.then) anim.finished.then(rm, rm);
else setTimeout(rm, 640);
} else {
shard.remove();
}
}
}
function getBubbleMessage(clicks, zh) {
if (clicks <= 1) return zh ? '本应用由 Kairios 打造' : 'The app is by Kairios';
if (clicks === 2) return zh ? '没有他们，山谷永远不会被建成' : 'Without them, the Valley will never be built';
if (clicks >= 20) {
return zh
? '轰！大 K 炸成像素星尘了——重新打开应用即可再次召唤。'
: 'BOOM! The K exploded into pixel dust — reopen the app to summon it again.';
}
const pool = zh ? GOSSIP_ZH : GOSSIP_EN;
return pool[(clicks - 3) % pool.length];
}
function renderKairiosAboutCard() {
const zh = isZh();
const bubble = el('div', {
className: 'kairios-bubble',
'data-testid': 'kairios-bubble'
});
bubble.hidden = !kClicks && !kExploded;
if (kClicks > 0 || kExploded) {
bubble.textContent = getBubbleMessage(kClicks || 20, zh);
}
const stage = el('div', {
className: 'kairios-stage',
'data-testid': 'kairios-stage',
'data-exploded': String(kExploded)
});
const kBtn = el('button', {
type: 'button',
className: 'kairios-k-btn',
'data-testid': 'kairios-big-k',
'aria-label': 'Kairios',
onClick: () => {
if (kExploded) return;
kClicks++;
bubble.hidden = false;
bubble.textContent = getBubbleMessage(kClicks, isZh());
if (kClicks >= 20) {
kExploded = true;
playKairiosBoom();
spawnPixelExplosion(kBtn);
kBtn.hidden = true;
kBtn.style.display = 'none';
stage.setAttribute('data-exploded', 'true');
return;
}
playKairiosBoop(kClicks);
kBtn.animate?.(
[
{ transform: 'translate3d(0, 0, 0) rotate(0deg) scale(1)' },
{ transform: 'translate3d(-4px, -2px, 0) rotate(-3deg) scale(1.04)' },
{ transform: 'translate3d(4px, 1px, 0) rotate(3deg) scale(1.03)' },
{ transform: 'translate3d(-2px, 0, 0) rotate(-1.5deg) scale(1.01)' },
{ transform: 'translate3d(0, 0, 0) rotate(0deg) scale(1)' }
],
{ duration: 240, easing: 'steps(4, end)' }
);
}
}, buildFashionBigKSvg());
kBtn.hidden = kExploded;
if (kExploded) kBtn.style.display = 'none';
stage.appendChild(bubble);
stage.appendChild(kBtn);
return el('div', { className: 'card kairios-about', 'data-testid': 'settings-about-card' },
el('div', 'card__head',
el('div', 'card__title', el('span', { text: st('set_about') })),
el('span', { className: 'chip mono', text: `${globalThis.APP_VERSION || 'V10.1.10-XMAS'}` })
),
el('div', 'card__body', stage)
);
}
Object.defineProperty(__exp, "resetKairiosEggState", { enumerable: true, get: () => resetKairiosEggState });
Object.defineProperty(__exp, "renderKairiosAboutCard", { enumerable: true, get: () => renderKairiosAboutCard });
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
? '关于 Landscape 如何处理你所输入的每一个字的实情说明。'
: 'Factual statement of how Landscape handles every word entered.';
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
__def("ui/philosophy-charter.js", function(__req, __exp) {
const { el } = __req("ui/dom.js");
const { createPixelIcon } = __req("ui/pixel-icons.js");
const { isZh } = __req("core/i18n.js");
const LENSES = [
{
id: 'memory',
enTitle: 'I · Sovereignty Over Memory & Oblivion',
zhTitle: '一 · 记忆与遗忘之主权',
enBody: 'Institutions preserve every stumble against you and decide your hours for you. Dignity returns when you command both halves: Preserve what deserves to endure, and say Let It Be Forgotten to drafts, old failures, traces, or even your own name.',
zhBody: '制度往往替你记住每一次失误，却替你决定每一小时。真正的尊严在于同时握有两半权柄：郑重留存值得经久之物，亦能对旧稿、过失、痕迹乃至自己的姓名说一声“任其遗忘”。'
},
{
id: 'interiority',
enTitle: 'II · Unredeemed Honesty & Silence',
zhTitle: '二 · 无需粉饰的幽暗与缄默',
enBody: 'Tiredness, resentment, and institutional pressure do not need forced positivity slogans. Landscape offers quiet winter darkness, Silence when scores cut too sharply, and The Unspoken where unshared words can rest or turn to ash.',
zhBody: '疲惫、怨怼与制度重压从不需要虚伪的安慰口号。Landscape 只留下一片安静的冬夜：当分数刺痛时可令数字缄默；无人诉说的话语，可安放于未言之页，直至化雪消散。'
},
{
id: 'decision',
enTitle: 'III · Existence as Quiet Decision',
zhTitle: '三 · 以抉择取代训令',
enBody: 'Nothing in your ledger is an unquestionable command. Every unresolved burden asks for a free human Decision: carry into tonight, defer to tomorrow, or let it be forgotten without lecture or guilt.',
zhBody: '账册里没有任何一条是不容置疑的训令。每一项未决之重，都在等待一次清醒的人类抉择：纳入今夜、延至明日，或令其归于遗忘——没有说教，也无负罪。'
},
{
id: 'poiesis',
enTitle: 'IV · Steady Progress (Draft → Notes → Guide → Complete)',
zhTitle: '四 · 循序积累（草稿 → 笔记 → 指南 → 完成）',
enBody: 'Study is not disappearing down an endless conveyor belt. What you choose to Preserve gathers tangibly from Draft to Notes, Guide, and Complete — shaping The Hollow you keep against time.',
zhBody: '治学并非在传送带上消失殆尽。凡你选择留存的笔记、回响与错题，皆自草稿而笔记、而指南、而完成，在寂谷之中筑起不被时间抹平的积累。'
},
{
id: 'foresight',
enTitle: 'V · Predicted Long-Horizon Execution',
zhTitle: '五 · 远期推演胜于今日恐慌',
enBody: 'Myopic 24-hour panic strips away judgment. By projecting 7, 14, and 30-day execution horizons, velocity drift, and memory decay across upcoming exams, foresight restores calm structural choice weeks ahead.',
zhBody: '二十四小时的短视恐慌会剥夺判断力。通过推演七日、十四日与三十日的负荷碰撞、个人速率漂移与遗忘曲线，你在危机未至之前便已重掌先手。'
},
{
id: 'winter',
enTitle: 'VI · Midwinter Stillness',
zhTitle: '六 · 冬至静夜',
enBody: 'Even winter festivity here speaks softly: slow snow burying old footsteps, silver pine, a hooded solstice lantern, and quiet hours where nothing more is owed.',
zhBody: '此处的冬日节令亦从不喧哗：细雪静静掩埋旧迹，寒松深翠，冬至灯火微明，漫长冬夜里再无他债相逼。'
}
];
function renderPhilosophyCard() {
const zh = isZh();
return el('div', {
className: 'card card--quiet',
'data-testid': 'philosophy-manifesto-card'
},
el('div', 'card__head',
el('div', 'card__title',
createPixelIcon('preserve', 10),
el('span', { text: zh ? '记忆、遗忘与抉择之册 · 六重观照' : 'The Folio of Memory & Decision · Six Lenses' })
),
el('span', { className: 'chip opus-pill', text: zh ? '常驻宪章' : 'CHARTER' })
),
el('div', 'card__body stack',
...LENSES.map((lens) => el('div', {
className: 'kv-row',
style: { alignItems: 'flex-start', flexDirection: 'column', gap: '4px' }
},
el('strong', { text: zh ? lens.zhTitle : lens.enTitle }),
el('p', {
className: 'cmdk__meta',
style: { margin: 0, lineHeight: '1.5', fontFamily: 'var(--font-note, var(--font-sans))' },
text: zh ? lens.zhBody : lens.enBody
})))
));
}
Object.defineProperty(__exp, "renderPhilosophyCard", { enumerable: true, get: () => renderPhilosophyCard });
});
__def("ui/npc-perch.js", function(__req, __exp) {
const { el } = __req("ui/dom.js");
const { isZh } = __req("core/i18n.js");
const { getActiveValleySeason, getValleyPref } = __req("core/valley-state.js");
const { recordPoke } = __req("ui/reward-pacing.js");
const SVG_NS = 'http://www.w3.org/2000/svg';
const BASE_PALETTE = {
K: '#18141c',
W: '#ffffff',
S: '#f8cba6',
P: '#f48fb1',
H: '#eab308',
Y: '#facc15',
R: '#e12d39',
B: '#2563eb',
G: '#22c55e',
M: '#15803d',
T: '#8f5633',
N: '#d97706',
O: '#f97316',
C: '#70d6ff',
D: '#452312',
A: '#3b82f6'
};
const PERCH_SPRITES = {
pip: {
idleA: [
'....HHHHH...',
'...HYYYYYH..',
'...HRRRRRH..',
'..KKKKKKKK..',
'..KSSSSSSK..',
'..KSKSKSKK..',
'..KSPSSPKS..',
'...KGGGGK...',
'..KSBBBBSK..',
'...KBBBBK...',
'...KBBBBK...',
'..KDD..DDK..'
],
idleB: [
'....HHHHH...',
'...HYYYYYH..',
'...HRRRRRH..',
'..KKKKKKKK..',
'..KSSSSSSK..',
'..KSKSKSKK..',
'..KSPSSPKS..',
'..SKGGGGKS..',
'..KKBBBBSK..',
'...KBBBBK...',
'...KBBBBK...',
'...KDDKDDK..'
],
wave: [
'..SKHHHHH...',
'.SSKYYYYYH..',
'..SKRRRRRH..',
'..KKKKKKKK..',
'..KSSSSSSK..',
'..KSKSKSKK..',
'..KSPSSPKS..',
'...KGGGGK...',
'...KBBBBKS..',
'...KBBBBK...',
'...KBBBBK...',
'..KDD..DDK..'
],
rest: [
'............',
'............',
'....HHHHH...',
'...HYYYYYH..',
'...HRRRRRH..',
'..KKKKKKKK..',
'..KSKSSKSK..',
'..KGGGGGGK..',
'..KBBBBBBK..',
'..KBBBBBBK..',
'.KDDD..DDDK.',
'............'
]
},
milo: {
idleA: [
'...TTTTTT...',
'..TTTTTTTT..',
'..KSSSSSSK..',
'..KSKSKSKK..',
'..KAAAAAAK..',
'..KAAAAKAK..',
'..KSBBBBKS..',
'...KBBBBK...',
'..WWBBBBK...',
'..WWBBBBK...',
'...KDDKDDK..',
'............'
],
idleB: [
'...TTTTTT...',
'..TTTTTTTT..',
'..KSSSSSSK..',
'..KSKSKSKK..',
'..KAAAAAAK..',
'..KAAAAKAK..',
'..KSBBBBKS..',
'...KBBBBK...',
'..WWBBBBK...',
'..WWBBBBK...',
'..KDD..DDK..',
'............'
],
wave: [
'..SKTTTTT...',
'.SSKTTTTTT..',
'..SKSSSSSK..',
'..KSKSKSKK..',
'..KAAAAAAK..',
'...KAAAKAK..',
'...KBBBBKS..',
'..WWBBBBK...',
'..WWBBBBK...',
'...KDDKDDK..',
'............',
'............'
],
rest: [
'............',
'............',
'...TTTTTT...',
'..TTTTTTTT..',
'..KSKSSKSK..',
'..KAAAAAAK..',
'..KBBBBBBK..',
'..WWBBBBK...',
'..KDD..DDK..',
'............',
'............',
'............'
]
},
nori: {
idleA: [
'............',
'............',
'............',
'..K..K......',
'.KNNNNK.....',
'.KNKNKNKKKK.',
'.KNNNNNNNNNK',
'.KNOOOOOONNK',
'.KNNNNNNNNK.',
'..KKKKKKKKK.',
'............',
'............'
],
idleB: [
'............',
'............',
'............',
'..K..K......',
'.KNNNNK.....',
'.KNSNSNKKKK.',
'.KNNNNNNNNNK',
'.KNOOOOOONNK',
'.KNNNNNNNNK.',
'..KKKKKKKKK.',
'............',
'............'
],
wave: [
'............',
'..K..K......',
'.KNNNNK.....',
'.KNKNKNK....',
'.KNNNNNNKK..',
'..KNNNNNNNK.',
'..KNOOOONNK.',
'.KNN..NNK...',
'.KK....KK...',
'............',
'............',
'............'
],
rest: [
'............',
'............',
'............',
'..K..K......',
'.KNNNNK.....',
'.KNSNSNKKKK.',
'.KNNNNNNNNNK',
'.KNOOOOOONNK',
'.KNNNNNNNNK.',
'..KKKKKKKKK.',
'............',
'............'
]
}
};
const TRACE_SPRITES = {
spring: [
'....PP....',
'..PPLLPP..',
'.PPLWWLPP.',
'..PPLLPP..',
'....PP....',
'..........',
'..PP......',
'.PLLP.....',
'..PP......',
'..........'
],
summer: [
'....GG....',
'..GGMMGG..',
'..GWWWWG..',
'..GGMMGG..',
'....MM....',
'....M.....',
'...MM.....',
'..........',
'..........',
'..........'
],
autumn: [
'....RR....',
'..RORROR..',
'RROOYYOORR',
'.RROYYORR.',
'...ROOR...',
'....TT....',
'....TT....',
'..........',
'..........',
'..........'
],
winter: [
'.CC....CC.',
'CCCC..CCCC',
'.CC....CC.',
'..........',
'.....CC...',
'....CCCC..',
'.....CC...',
'..........',
'..CC......',
'..........'
]
};
const perchState = {
active: [],
pokes: 0,
whispers: 0
};
function renderMatrixSvg(rows, sizePx, accentColor = '', cls = '') {
const doc = globalThis.document;
const n = rows.length;
const svg = doc.createElementNS(SVG_NS, 'svg');
svg.setAttribute('viewBox', `0 0 ${n} ${n}`);
svg.setAttribute('width', String(sizePx));
svg.setAttribute('height', String(sizePx));
svg.setAttribute('shape-rendering', 'crispEdges');
svg.setAttribute('aria-hidden', 'true');
if (cls) svg.setAttribute('class', cls);
const pal = accentColor ? { ...BASE_PALETTE, A: accentColor } : BASE_PALETTE;
for (let y = 0; y < n; y++) {
const row = rows[y];
let x = 0;
while (x < row.length) {
const ch = row[x];
if (ch === '.' || !pal[ch]) { x++; continue; }
let span = 1;
while (x + span < row.length && row[x + span] === ch) span++;
const rect = doc.createElementNS(SVG_NS, 'rect');
rect.setAttribute('x', String(x));
rect.setAttribute('y', String(y));
rect.setAttribute('width', String(span));
rect.setAttribute('height', '1');
rect.setAttribute('fill', pal[ch]);
svg.appendChild(rect);
x += span;
}
}
return svg;
}
function redrawSvg(svg, rows, accentColor) {
while (svg.firstChild) svg.removeChild(svg.firstChild);
const next = renderMatrixSvg(rows, Number(svg.getAttribute('width') || 24), accentColor);
for (const ch of Array.from(next.children)) svg.appendChild(ch);
}
function resolveWhisperText(character, slot, resting, vState, zh) {
if (resting) return zh ? '暂歇片刻…' : 'Resting a moment...';
if (slot === 'focus') return zh ? '同守此夜。' : 'Keeping the vigil beside you.';
if (character === 'nori') return zh ? '无人追问之地。' : 'A corner where nothing presses.';
if (character === 'milo') {
const up = vState?.clocktower?.upcomingSubject;
const m = vState?.clocktower?.minsUntil;
if (up && m) {
return zh ? `${up.name} 将在 ${m} 分钟后开始。` : `${up.name} opens in ${m}m.`;
}
return zh ? '钟声未响，各自安静。' : 'Still hours before the bell.';
}
return zh ? '记下一痕，余下皆可忘却。' : 'One trace kept; the rest may be forgotten.';
}
function destroyNpcPerches(preserveFocus = false) {
const kept = [];
for (const entry of perchState.active) {
if (preserveFocus && entry.slot === 'focus' && entry.btn?.isConnected) {
kept.push(entry);
continue;
}
if (entry.idleTimer) clearInterval(entry.idleTimer);
if (entry.whisperTimer) clearTimeout(entry.whisperTimer);
if (entry.hopTimer) clearTimeout(entry.hopTimer);
entry.btn?.remove?.();
}
perchState.active = kept;
}
function getNpcPerchState() {
const viewEntry = perchState.active.find((x) => x.slot !== 'focus') || perchState.active[0] || null;
return {
activeSlot: viewEntry?.slot || null,
character: viewEntry?.character || null,
count: perchState.active.length,
pokes: perchState.pokes,
whispers: perchState.whispers
};
}
function mountNpcPerch(hostEl, opts = {}) {
if (!hostEl || !getValleyPref()) return null;
const character = PERCH_SPRITES[opts.character] ? opts.character : 'pip';
const slot = String(opts.slot || 'tasks');
const accentColor = String(opts.accentColor || '');
if (slot === 'focus') {
for (let i = perchState.active.length - 1; i >= 0; i--) {
if (perchState.active[i].slot === 'focus') {
const old = perchState.active.splice(i, 1)[0];
if (old.idleTimer) clearInterval(old.idleTimer);
old.btn?.remove?.();
}
}
} else {
destroyNpcPerches(true);
}
hostEl.classList?.add('npc-perch-host');
const sprites = PERCH_SPRITES[character];
const svg = renderMatrixSvg(sprites.idleA, 24, accentColor, 'npc-perch__svg');
const whisperEl = el('span', { className: 'npc-perch__whisper', 'data-testid': 'npc-perch-whisper', role: 'status' });
whisperEl.hidden = true;
const entry = {
slot,
character,
btn: null,
svg,
whisperEl,
whisperTimer: 0,
hopTimer: 0,
idleTimer: 0,
frameIdx: 0,
accentColor
};
const label = character.charAt(0).toUpperCase() + character.slice(1);
const btn = el('button', {
type: 'button',
className: 'npc-perch',
'data-testid': `npc-perch-${character}`,
'data-character': character,
'data-slot': slot,
'aria-label': label,
onClick: (e) => {
e.stopPropagation?.();
perchState.pokes++;
const poke = recordPoke(`perch_${character}`);
const resting = poke.stage === 'calm_rest';
redrawSvg(svg, resting ? sprites.rest : sprites.wave, accentColor);
btn.setAttribute('data-hop', resting ? '0' : '1');
if (entry.hopTimer) clearTimeout(entry.hopTimer);
entry.hopTimer = setTimeout(() => {
btn.setAttribute('data-hop', '0');
redrawSvg(svg, resting ? sprites.rest : sprites.idleA, accentColor);
}, 360);
whisperEl.textContent = resolveWhisperText(character, slot, resting, opts.state, isZh());
whisperEl.hidden = false;
perchState.whispers++;
if (entry.whisperTimer) clearTimeout(entry.whisperTimer);
entry.whisperTimer = setTimeout(() => {
whisperEl.hidden = true;
}, 2600);
opts.onPoke?.({ ...poke, whisper: whisperEl.textContent });
}
}, svg, whisperEl);
entry.btn = btn;
hostEl.appendChild(btn);
perchState.active.push(entry);
const reduced = Boolean(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
if (!reduced && slot !== 'focus' && typeof globalThis.setInterval === 'function') {
entry.idleTimer = setInterval(() => {
if (!btn.isConnected || globalThis.document?.hidden) {
if (!btn.isConnected) {
clearInterval(entry.idleTimer);
entry.idleTimer = 0;
}
return;
}
entry.frameIdx = 1 - entry.frameIdx;
if (btn.getAttribute('data-hop') !== '1') {
redrawSvg(svg, entry.frameIdx ? sprites.idleB : sprites.idleA, accentColor);
}
}, 420);
}
return btn;
}
function mountSeasonalTrace(hostEl, season) {
if (!hostEl || !getValleyPref()) return null;
const active = TRACE_SPRITES[season] ? season : getActiveValleySeason();
hostEl.classList?.add('npc-perch-host');
const svg = renderMatrixSvg(TRACE_SPRITES[active], 10, '', 'npc-trace');
hostEl.appendChild(svg);
return svg;
}
Object.defineProperty(__exp, "destroyNpcPerches", { enumerable: true, get: () => destroyNpcPerches });
Object.defineProperty(__exp, "getNpcPerchState", { enumerable: true, get: () => getNpcPerchState });
Object.defineProperty(__exp, "mountNpcPerch", { enumerable: true, get: () => mountNpcPerch });
Object.defineProperty(__exp, "mountSeasonalTrace", { enumerable: true, get: () => mountSeasonalTrace });
});
__def("ui/seasonal.js", function(__req, __exp) {
const { clear, el } = __req("ui/dom.js");
const { createPixelLandscapeMark } = __req("ui/pixel-icons.js");
const { isZh, t } = __req("core/i18n.js");
const { getSeasonalPref } = __req("core/theme.js");

const SVG_NS = 'http://www.w3.org/2000/svg';
const PALETTE = {
K: '#121318',
R: '#7a1c24',
D: '#4a1016',
W: '#e2e8f0',
C: '#cbd5e1',
S: '#d8c2ab',
P: '#8f4f56',
E: '#14151a',
G: '#d4b06a',
Y: '#fef08a',
B: '#1e2028',
T: '#e9d8a6',
L: '#245239',
F: '#163826',
M: '#0d2217',
N: '#5b3c28',
O: '#3a2417'
};
const HAT_14X10 = [
'..........KK..',
'.........KCCK.',
'.......KKKCCK.',
'......KRRRRK..',
'.....KRRRRRDK.',
'....KRRRRRRRK.',
'...KRRRRRRRDK.',
'..KWWWWWWWWWWK',
'..KCCCCCCCCCCK',
'..KKKKKKKKKKKK'
];
const TREE_FRAMES = {
a: [
'.....GY.....',
'....KGGK....',
'....KCFK....',
'...KCFCMK...',
'...KLFMMK...',
'..KCCFYFMK..',
'...KFFMFK...',
'..KLCCFFMK..',
'.KLFFGFCMK..',
'..KFCFMFK...',
'.KCFFCCFMK..',
'.KKKKKKKKKK.',
'....KNOK....',
'....KKKK....'
],
b: [
'.....TG.....',
'....KTGK....',
'....KCFK....',
'...KCFCMK...',
'...KLFCMK...',
'..KLCFTFMK..',
'...KFFMFK...',
'..KLCCFMFK..',
'.KLFCCFMMK..',
'..KFGFMFK...',
'.KCFCCFFMK..',
'.KKKKKKKKKK.',
'....KNOK....',
'....KKKK....'
]
};
const HOLLY_12X8 = [
'..KK....KK..',
'.KLFK..KFLK.',
'KLFMFKKFMFLK',
'KFMKRRRRKMFK',
'.KKKRCWRKKK.',
'...KRDRRK...',
'....KRRK....',
'.....KK.....'
];
const SANTA_FRAMES = {
idleA: [
'.....KKKKKK.....',
'....KRRRRRRK....',
'...KRRRRRDCCK...',
'..KCCCCCCCCCCK..',
'..KSSSSSSSSSSK..',
'..KSESSSSSSESK..',
'..KPCCCCCCCCPK..',
'...KCCCCCCCCK...',
'...KRRRRRRRRK...',
'..KCRRRRRRRRDK..',
'..KCRKKGGKKRKK..',
'...KRRRRDRRYGYK.',
'...KCCCCCCCCGYK.',
'....KBBKKBBK.K..',
'...KBBBK.KBBBK..',
'...KKKK...KKKK..'
],
idleB: [
'................',
'.....KKKKKK.....',
'....KRRRRRRK....',
'...KRRRRRDCCK...',
'..KCCCCCCCCCCK..',
'..KSSSSSSSSSSK..',
'..KSESSSSSSESK..',
'..KPCCCCCCCCPK..',
'..KCCCCCCCCCCK..',
'.KCRRRRRRRRRDK..',
'..KCRKKGGKKRKK..',
'...KRRRRDRRTYTK.',
'...KCCCCCCCCGYK.',
'....KBBKKBBK.K..',
'...KBBBK.KBBBK..',
'...KKKK...KKKK..'
],
scuttle: [
'................',
'.....KKKKKK.....',
'....KRRRRRRK....',
'...KRRRRRDCCK...',
'..KCCCCCCCCCCK..',
'..KSSSSSSSSSSK..',
'..KSESSSSSSESK..',
'..KPCCCCCCCCPK..',
'...KCCCCCCCCK...',
'..KCRRRRRRRRDK..',
'..KCRKKGGKKRKK..',
'...KRRRRDRRKGK..',
'...KCCCCCCCCGYK.',
'....KBBKKBBK.K..',
'..KBBBK...KBBBK.',
'..KKKK.....KKKK.'
],
jump: [
'..T..........T..',
'.....KKKKKK.....',
'.W..KRRRRRRK..G.',
'.KKKRRRRRDCCKKK.',
'KCKKCCCCCCCCKKGK',
'KC.KSSSSSSSSK.YK',
'...KSESSSSESK.K.',
'...KCCCCCCCCK...',
'...KRRRRRRRRK...',
'...KRKKGGKKRK...',
'...KRRRRDRRRK...',
'...KCCCCCCCCK...',
'....KBBKKBBK....',
'...KBBBK.KBBBK..',
'...KKKK...KKKK..',
'................'
],
wave: [
'............G...',
'.....KKKKKK.YYK.',
'....KRRRRRRKGYK.',
'...KRRRRRDCCKRK.',
'..KCCCCCCCCCCK..',
'..KSSSSSSSSSSK..',
'..KSESSSSSSESK..',
'..KPCCCCCCCCPK..',
'...KCCCCCCCCK...',
'..KCRRRRRRRRK...',
'..KCRKKGGKKRK...',
'...KRRRRDRRRK...',
'...KCCCCCCCCK...',
'....KBBKKBBK....',
'...KBBBK.KBBBK..',
'...KKKK...KKKK..'
]
};
const QUIPS_EN = [
'Snow buries what you choose not to carry.',
'Midwinter keeps only what was preserved.',
'The longest night asks for one quiet decision.',
'Cold air, still lantern. Nothing else is owed.'
];
const QUIPS_ZH = [
'大雪会掩埋你决定不再背负的事。',
'隆冬只留存被郑重封存之物。',
'最长的冬夜，只待一次安静的抉择。',
'寒夜灯微，无债相逼。'
];
let idleTimer = null;
let reactTimers = [];
let visHandler = null;
function createPixelSprite(rows, widthPx, heightPx, cls = '', palette = PALETTE) {
const doc = globalThis.document;
const h = rows.length;
const w = rows[0]?.length || 16;
const svg = doc.createElementNS(SVG_NS, 'svg');
svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
svg.setAttribute('width', String(widthPx));
svg.setAttribute('height', String(heightPx));
svg.setAttribute('shape-rendering', 'crispEdges');
svg.setAttribute('aria-hidden', 'true');
if (cls) svg.setAttribute('class', cls);
for (let y = 0; y < h; y++) {
const line = rows[y];
let x = 0;
while (x < line.length) {
const ch = line[x];
const fill = palette[ch];
if (!fill) {
x++;
continue;
}
let end = x + 1;
while (end < line.length && line[end] === ch) end++;
const rect = doc.createElementNS(SVG_NS, 'rect');
rect.setAttribute('x', String(x));
rect.setAttribute('y', String(y));
rect.setAttribute('width', String(end - x));
rect.setAttribute('height', '1');
rect.setAttribute('fill', fill);
svg.appendChild(rect);
x = end;
}
}
return svg;
}
function destroySeasonalLoop() {
if (idleTimer !== null) {
clearInterval(idleTimer);
idleTimer = null;
}
for (const tid of reactTimers) clearTimeout(tid);
reactTimers = [];
if (visHandler && typeof globalThis.document?.removeEventListener === 'function') {
globalThis.document.removeEventListener('visibilitychange', visHandler);
}
visHandler = null;
}
function createPixelSantaHat() {
return el('span', { className: 'seasonal-hat', 'aria-hidden': 'true' },
createPixelSprite(HAT_14X10, 28, 20, 'seasonal-hat__svg')
);
}
function createPixelTree() {
return el('span', { className: 'seasonal-tree', 'data-testid': 'pixel-tree', 'aria-hidden': 'true' },
createPixelSprite(TREE_FRAMES.a, 24, 28, 'seasonal-tree__svg')
);
}
function createPixelHolly() {
return el('span', { className: 'seasonal-holly', 'aria-hidden': 'true' },
createPixelSprite(HOLLY_12X8, 24, 16, 'seasonal-holly__svg')
);
}
function createPixelSantaWidget() {
destroySeasonalLoop();
let tickStep = 0;
let reacting = false;
let quipIdx = -1;
const captionEl = el('span', { className: 'seasonal-caption', text: t('santa_hint') });
const treeEl = createPixelTree();
const santaBtn = el('button', {
type: 'button',
className: 'seasonal-santa',
'data-testid': 'pixel-santa',
'data-state': 'idle',
'aria-label': t('santa_hint'),
title: t('santa_hint')
});
const setPose = (frameKey, dx = 0, dy = 0) => {
clear(santaBtn);
santaBtn.appendChild(createPixelSprite(SANTA_FRAMES[frameKey] || SANTA_FRAMES.idleA, 32, 32));
santaBtn.style.transform = (dx || dy) ? `translate3d(${dx}px, ${dy}px, 0)` : 'none';
};
const setTreeFrame = (frameKey) => {
clear(treeEl);
treeEl.appendChild(createPixelSprite(TREE_FRAMES[frameKey] || TREE_FRAMES.a, 24, 28, 'seasonal-tree__svg'));
};
setPose('idleA', 0, 0);
const reducedMotion = () => {
try {
return Boolean(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
} catch (_) {
return false;
}
};
const stepIdle = () => {
if (reacting || !getSeasonalPref()) return;
if (globalThis.document?.hidden) return;
tickStep = (tickStep + 1) % 8;
if (tickStep === 5) setPose('scuttle', -3, 0);
else if (tickStep === 6) setPose('scuttle', 3, 0);
else if (tickStep === 7) setPose('wave', 0, 0);
else if (tickStep % 2 === 1) setPose('idleB', 0, 0);
else setPose('idleA', 0, 0);
setTreeFrame(tickStep % 2 === 1 ? 'b' : 'a');
};
const startIdle = () => {
if (idleTimer !== null || !getSeasonalPref() || reducedMotion()) return;
if (typeof globalThis.setInterval === 'function') {
idleTimer = globalThis.setInterval(stepIdle, 420);
}
};
let lastReactAt = 0;
santaBtn.addEventListener('click', () => {
const now = Date.now();
if (lastReactAt && now - lastReactAt < 8000) return;
lastReactAt = now;
for (const tid of reactTimers) clearTimeout(tid);
reactTimers = [];
reacting = true;
santaBtn.setAttribute('data-state', 'react');
setTreeFrame('b');
const quips = isZh() ? QUIPS_ZH : QUIPS_EN;
quipIdx = (quipIdx + 1) % quips.length;
captionEl.textContent = quips[quipIdx];
if (reducedMotion()) {
setPose('wave', 0, 0);
reactTimers.push(setTimeout(() => {
reacting = false;
santaBtn.setAttribute('data-state', 'idle');
setPose('idleA', 0, 0);
setTreeFrame('a');
}, 900));
return;
}
const seq = [
[0, 'idleB', 0, 1],
[140, 'jump', 0, -5],
[340, 'wave', 2, -2],
[560, 'jump', -2, -4],
[780, 'wave', 0, 0],
[1050, 'idleA', 0, 0]
];
for (let i = 0; i < seq.length; i++) {
const [delay, frame, dx, dy] = seq[i];
const isLast = i === seq.length - 1;
const tid = setTimeout(() => {
setPose(frame, dx, dy);
if (isLast) {
reacting = false;
santaBtn.setAttribute('data-state', 'idle');
setTreeFrame('a');
}
}, delay);
reactTimers.push(tid);
}
});
if (typeof globalThis.document?.addEventListener === 'function') {
visHandler = () => {
if (globalThis.document?.hidden) {
if (idleTimer !== null) {
clearInterval(idleTimer);
idleTimer = null;
}
} else {
startIdle();
}
};
globalThis.document.addEventListener('visibilitychange', visHandler);
}
startIdle();
return el('div', { className: 'seasonal-stage', 'data-testid': 'seasonal-stage' },
el('div', 'seasonal-diorama', santaBtn, treeEl),
el('div', 'seasonal-stage__text',
el('strong', { className: 'seasonal-stage__title', text: '★ Pixel Xmas' }),
captionEl
)
);
}
Object.defineProperty(__exp, "destroySeasonalLoop", { enumerable: true, get: () => destroySeasonalLoop });
Object.defineProperty(__exp, "createPixelSantaHat", { enumerable: true, get: () => createPixelSantaHat });
Object.defineProperty(__exp, "createPixelTree", { enumerable: true, get: () => createPixelTree });
Object.defineProperty(__exp, "createPixelHolly", { enumerable: true, get: () => createPixelHolly });
Object.defineProperty(__exp, "createPixelSantaWidget", { enumerable: true, get: () => createPixelSantaWidget });
Object.defineProperty(__exp, "createPixelLandscapeMark", { enumerable: true, get: () => createPixelLandscapeMark });
});
__def("ui/pixel-snow.js", function(__req, __exp) {
const { getPixelPref, getSnowPref, registerThemeHook, resolveEffectiveTheme } = __req("core/theme.js");
const CANVAS_ID = 'pixel-snow-canvas';
const STEP_MS = 50;
const TINTS_DARK = {
hearth: ['#ffffff', '#e2e8f0', '#bae6fd', '#fef3c7'],
pine: ['#ffffff', '#dcfce7', '#bae6fd', '#fef9c3'],
ginger: ['#fffaf0', '#fde68a', '#fed7aa', '#e2e8f0'],
frost: ['#ffffff', '#e0f2fe', '#bae6fd', '#cbd5e1']
};
const TINTS_LIGHT = ['#64748b', '#94a3b8', '#0284c7', '#475569'];
let canvasEl = null;
let ctx = null;
let width = 640;
let height = 400;
let particles = [];
let tickTimer = null;
let resizeTimer = null;
let tickCount = 0;
let resizeHandler = null;
let visHandler = null;
let unsubTheme = null;
let motionMq = null;
let motionHandler = null;
function isReducedMotion() {
try {
return Boolean(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
} catch (_) {
return false;
}
}
function isGalaxyActive() {
const b = globalThis.document?.body;
return b?.getAttribute?.('data-view') === 'notes' && b?.getAttribute?.('data-notes-mode') === 'galaxy';
}
function targetParticleCount() {
const vw = Number(globalThis.innerWidth || width * 2);
return vw < 900 ? 28 : 54;
}
function pickKind() {
const r = Math.random();
if (r < 0.44) return 'dot1';
if (r < 0.74) return 'dot2';
if (r < 0.90) return 'chunk';
return 'plus';
}
function makeParticle(spawnTop = false) {
const kind = pickKind();
let vy = 0.32 + Math.random() * 0.24;
let alpha = 0.28 + Math.random() * 0.22;
if (kind === 'dot2') {
vy = 0.48 + Math.random() * 0.36;
alpha = 0.44 + Math.random() * 0.24;
} else if (kind === 'chunk') {
vy = 0.70 + Math.random() * 0.42;
alpha = 0.56 + Math.random() * 0.24;
} else if (kind === 'plus') {
vy = 0.54 + Math.random() * 0.36;
alpha = 0.64 + Math.random() * 0.24;
}
return {
x: Math.random() * Math.max(1, width),
y: spawnTop ? -4 - Math.random() * 14 : Math.random() * Math.max(1, height),
vy,
vxDrift: -0.06 + Math.random() * 0.14,
phase: Math.random() * Math.PI * 2,
swayAmp: kind === 'dot1' ? 0.12 + Math.random() * 0.16 : 0.18 + Math.random() * 0.28,
swayFreq: 0.045 + Math.random() * 0.055,
alpha,
tintIdx: Math.floor(Math.random() * 4),
variant: Math.random() < 0.5 ? 0 : 1,
kind
};
}
function paletteForTheme() {
const eff = resolveEffectiveTheme();
if (eff === 'light') return TINTS_LIGHT;
return TINTS_DARK[getPixelPref()] || TINTS_DARK.hearth;
}
function syncCanvasDimensions() {
if (!canvasEl) return;
const vw = Math.max(320, Number(globalThis.innerWidth || 1280));
const vh = Math.max(240, Number(globalThis.innerHeight || 800));
width = Math.max(160, Math.ceil(vw / 2));
height = Math.max(120, Math.ceil(vh / 2));
if (canvasEl.width !== width) canvasEl.width = width;
if (canvasEl.height !== height) canvasEl.height = height;
}
function ensureParticlesSeeded() {
const target = targetParticleCount();
while (particles.length < target) particles.push(makeParticle(false));
if (particles.length > target) particles.length = target;
}
function drawFrame() {
if (!ctx) return;
ctx.clearRect?.(0, 0, width, height);
const colors = paletteForTheme();
for (let i = 0; i < particles.length; i++) {
const p = particles[i];
const px = Math.round(p.x);
const py = Math.round(p.y);
const twinkle = p.kind === 'plus' ? 0.85 + 0.15 * Math.sin(tickCount * 0.18 + p.phase) : 1;
ctx.globalAlpha = Math.max(0.1, Math.min(1, p.alpha * twinkle));
ctx.fillStyle = colors[p.tintIdx % colors.length];
if (p.kind === 'dot1') {
ctx.fillRect?.(px, py, 1, 1);
} else if (p.kind === 'dot2') {
ctx.fillRect?.(px, py, 2, 2);
} else if (p.kind === 'chunk') {
if (p.variant === 0) {
ctx.fillRect?.(px, py, 2, 1);
ctx.fillRect?.(px + 1, py + 1, 2, 1);
} else {
ctx.fillRect?.(px, py - 1, 1, 1);
ctx.fillRect?.(px - 1, py, 3, 1);
ctx.fillRect?.(px, py + 1, 1, 1);
}
} else if (p.variant === 0) {
ctx.fillRect?.(px - 1, py, 3, 1);
ctx.fillRect?.(px, py - 1, 1, 3);
} else {
ctx.fillRect?.(px - 2, py, 5, 1);
ctx.fillRect?.(px, py - 2, 1, 5);
ctx.fillRect?.(px - 1, py - 1, 1, 1);
ctx.fillRect?.(px + 1, py + 1, 1, 1);
}
}
ctx.globalAlpha = 1;
}
function stepFrame() {
tickCount += 1;
for (let i = 0; i < particles.length; i++) {
const p = particles[i];
p.y += p.vy;
p.x += p.vxDrift + Math.sin(tickCount * p.swayFreq + p.phase) * p.swayAmp;
if (p.x < -5) p.x = width + 4;
else if (p.x > width + 5) p.x = -4;
if (p.y > height + 5) {
particles[i] = makeParticle(true);
}
}
drawFrame();
}
function stopLoop() {
if (tickTimer !== null) {
clearInterval(tickTimer);
tickTimer = null;
}
}
function syncPixelSnow() {
if (!canvasEl) return;
const enabled = getSnowPref();
const visible = enabled && !isGalaxyActive();
canvasEl.hidden = !visible;
if (!visible || globalThis.document?.hidden) {
stopLoop();
if (!visible && ctx) ctx.clearRect?.(0, 0, width, height);
return;
}
syncCanvasDimensions();
ensureParticlesSeeded();
drawFrame();
if (isReducedMotion()) {
stopLoop();
return;
}
if (tickTimer === null && typeof globalThis.setInterval === 'function') {
tickTimer = globalThis.setInterval(stepFrame, STEP_MS);
}
}
function initPixelSnow() {
const doc = globalThis.document;
if (!doc?.body) return null;
if (!canvasEl || canvasEl.parentNode !== doc.body) {
canvasEl = doc.getElementById?.(CANVAS_ID) || null;
if (!canvasEl) {
canvasEl = doc.createElement('canvas');
canvasEl.id = CANVAS_ID;
canvasEl.setAttribute('aria-hidden', 'true');
doc.body.appendChild(canvasEl);
}
ctx = canvasEl.getContext?.('2d') || null;
}
if (!unsubTheme) {
unsubTheme = registerThemeHook(syncPixelSnow);
}
if (!resizeHandler && typeof globalThis.addEventListener === 'function') {
resizeHandler = () => {
if (resizeTimer !== null) clearTimeout(resizeTimer);
resizeTimer = globalThis.setTimeout(() => {
resizeTimer = null;
syncPixelSnow();
}, 120);
};
globalThis.addEventListener('resize', resizeHandler);
}
if (!visHandler && typeof doc.addEventListener === 'function') {
visHandler = () => syncPixelSnow();
doc.addEventListener('visibilitychange', visHandler);
}
if (!motionHandler && typeof globalThis.matchMedia === 'function') {
try {
motionMq = globalThis.matchMedia('(prefers-reduced-motion: reduce)');
if (motionMq?.addEventListener) {
motionHandler = () => syncPixelSnow();
motionMq.addEventListener('change', motionHandler);
}
} catch (_) {}
}
syncPixelSnow();
return canvasEl;
}
function destroyPixelSnow() {
stopLoop();
if (resizeTimer !== null) {
clearTimeout(resizeTimer);
resizeTimer = null;
}
if (resizeHandler && typeof globalThis.removeEventListener === 'function') {
globalThis.removeEventListener('resize', resizeHandler);
}
resizeHandler = null;
if (visHandler && typeof globalThis.document?.removeEventListener === 'function') {
globalThis.document.removeEventListener('visibilitychange', visHandler);
}
visHandler = null;
if (motionMq?.removeEventListener && motionHandler) {
motionMq.removeEventListener('change', motionHandler);
}
motionMq = null;
motionHandler = null;
if (unsubTheme) {
unsubTheme();
unsubTheme = null;
}
if (ctx) ctx.clearRect?.(0, 0, width, height);
if (canvasEl?.parentNode) canvasEl.parentNode.removeChild(canvasEl);
canvasEl = null;
ctx = null;
particles = [];
}
function getPixelSnowState() {
return {
active: getSnowPref() && !isGalaxyActive(),
running: tickTimer !== null,
count: particles.length,
canvasPresent: Boolean(canvasEl && canvasEl.parentNode)
};
}
Object.defineProperty(__exp, "syncPixelSnow", { enumerable: true, get: () => syncPixelSnow });
Object.defineProperty(__exp, "initPixelSnow", { enumerable: true, get: () => initPixelSnow });
Object.defineProperty(__exp, "destroyPixelSnow", { enumerable: true, get: () => destroyPixelSnow });
Object.defineProperty(__exp, "getPixelSnowState", { enumerable: true, get: () => getPixelSnowState });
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
function openNotificationCenter(navigate) {
const doc = globalThis.document;
if (!doc?.body) return null;
closeNotificationCenter();
syncOverdueNotifications(new Date());
const panel = el('div', {
className: 'card card--pad stack notif-pop',
'data-testid': 'notif-center-panel',
role: 'dialog',
'aria-label': isZh() ? '通知中心' : 'Notification Center'
});
const draw = () => {
clear(panel);
const zh = isZh();
const all = getNotifications();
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
const { mountNpcPerchLazy, mountSeasonalTraceLazy } = __req("ui/ambient-bridge.js");
const { getNotesModePref, setNotesModePref } = __req("features/notes/notes-shell.js");
const { downloadAttachment, formatFileSize, openAttachment } = __req("core/attachments.js");
const { resolveSubjectMeta } = __req("core/subject-meta.js");

let filterQ = '';
let filterSubject = 'all';
let notesSubTab = 'memories';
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
text: isZh() ? '未言之页' : 'The Unspoken',
onClick: () => { notesSubTab = 'unspoken'; renderUnspokenOrMemories(); }
})
);
const bodyHost = el('div', 'stack');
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
const bInp = el('textarea', { className: 'textarea', rows: 4, 'data-testid': 'unspoken-body-input', placeholder: zh ? '仅属于你的无人之页：不被检索，不计入学科进度，随时化雪而忘。' : 'Private unspoken words: excluded from search, links, and Subject Progress. Release to winter ash anytime.' });
const ashCanvas = el('canvas', { width: 220, height: 72, className: 'unspoken-canvas', hidden: true });
const notice = el('div', { className: 'chip', hidden: !lastForgottenNotice, text: lastForgottenNotice || '' });
const burnEntry = (pageId) => {
forgetUnspokenPage(pageId, store);
lastForgottenNotice = zh ? '已归于遗忘。' : 'It has been forgotten.';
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
el('strong', { text: zh ? '未言之页' : 'The Unspoken' }),
el('span', { className: 'cmdk__meta', text: zh ? '不索引 · 不进检索 · 仅留于你或归于遗忘' : 'Unindexed · Private · Release to oblivion anytime' })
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
text: zh ? '任此页归于遗忘' : 'Let This Be Forgotten',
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
text: zh ? '任此页归于遗忘' : 'Let This Be Forgotten',
onClick: () => burnEntry(pg.id)
})
),
pg.body ? el('p', { className: 'cmdk__meta', style: { margin: 0, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }, text: pg.body }) : null
));
}
return;
}
const headerCard = el('div', 'card card--pad stack',
el('div', 'row row--between row--wrap',
el('strong', { text: st('notes_fast_list') }),
el('div', 'row',
el('button', { type: 'button', className: 'btn btn--sm btn--primary', text: st('notes_new'), onClick: () => openNoteModal(null) }),
el('button', { type: 'button', className: 'btn btn--sm btn--soft', text: t('notes_to_galaxy'), onClick: () => onToggleGalaxy?.() })
)
),
subTitle,
searchInp,
chipsSlot
);
if (store.all('folio_note').filter((n) => n && !n._del && !n.unspoken).length === 0) {
mountNpcPerchLazy(headerCard, { character: 'nori', slot: 'notes_empty' });
} else {
mountSeasonalTraceLazy(headerCard);
}
bodyHost.appendChild(headerCard);
bodyHost.appendChild(listSlot);
drawChips();
drawCards();
}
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
if (!folioStage.querySelector('#folio-host')) {
const mounted = fh.mount();
if (mounted) folioStage.appendChild(mounted);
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
[t('nav_valley'), t('valley_title'), () => navigate('valley')],
[st('studio_focus'), t('nav_study'), () => navigate('study', 'focus')],
[st('studio_records'), t('nav_study'), () => navigate('study', 'records')],
[st('studio_math'), t('nav_study'), () => navigate('study', 'math')],
[st('studio_recall'), t('nav_study'), () => navigate('study', 'recall')],
[st('studio_writing'), t('nav_study'), () => navigate('study', 'writing')],
[st('studio_utils'), `${t('nav_study')} · Remnants & Constants · Academic Utilities`, () => navigate('study', 'utilities')],
[t('alarm_title'), st('alarm_cmd_meta'), () => openAlarmPanelLazy()],
[t('nav_settings'), t('set_sync'), () => navigate('settings')],
[t('set_sync'), t('nav_settings'), () => navigate('settings', 'sync')]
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
const catSel = el('select', 'select',
...CATEGORIES.map((c) => el('option', { value: c, text: catLabel(c) }))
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
const grid = el('div', 'formgrid',
el('label', 'field field--wide', el('span', { className: 'field__label', text: t('title_label') }), titleInp),
el('label', 'field', el('span', { className: 'field__label', text: t('subject_label') }), subjSel),
el('label', 'field', el('span', { className: 'field__label', text: t('due_label') }), dueInp),
el('label', 'field', el('span', { className: 'field__label', text: t('est_label') }), estInp),
el('label', 'field', el('span', { className: 'field__label', text: t('pri_label') }), priSel),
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
const patch = {
title: cleanTitle,
subjectId: subjSel.value || '',
dueDate: dueInp.value || '',
estMinutes: Math.max(5, Math.min(480, Number(estInp.value) || 30)),
priority: normalizePriority(priSel.value, kind),
desc: descArea.value.trim()
};
if (kind === 'homework') {
patch.category = catSel.value || 'homework';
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
}
const col = kind === 'todo' ? 'todos' : 'homework';
patch.attachments = attachments;
let targetId = existingTask?.id || '';
if (isNew) {
const addedRec = store.add(col, kind === 'todo'
? { ...patch, done: false, createdAt: new Date().toISOString() }
: { ...patch, assignedDate: u.today(), dueTime: '', tags: [], labels: [], subtasks: [], status: 'todo', createdAt: new Date().toISOString() }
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
invalidateAdaptivePlans(store);
getSync()?.now?.();
showToast(t('toast_saved'), 'ok');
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
__def("features/tasks/tasks-extras.js", function(__req, __exp) {
const { clear, el } = __req("ui/dom.js");
const { icon } = __req("ui/icons.js");
const { isZh, t } = __req("core/i18n.js");
const { st } = __req("features/study/study-i18n.js");
const { getStore, getU } = __req("core/env.js");
const { normalizePriority } = __req("core/parser.js");
const { getUnifiedTasks } = __req("core/tasks.js");
const { openTaskEditor } = __req("features/tasks/task-editor.js");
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
const hBurdens = open.filter((tk) => tk.dueDate && tk.dueDate <= hEnd).length;
const hStrip = el('div', {
className: 'card card--quiet card--pad row row--between',
'data-testid': 'long-horizon-foresight-strip'
},
el('strong', { text: isZh() ? `${horizonDays} 日远期视窗` : `${horizonDays}d Long-Horizon Window` }),
el('span', { className: 'cmdk__meta', text: isZh() ? `视窗内负重：${hBurdens} 项` : `Projected burdens in horizon: ${hBurdens}` }));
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
Object.defineProperty(__exp, "renderForecastPane", { enumerable: true, get: () => renderForecastPane });
Object.defineProperty(__exp, "renderMatrixPane", { enumerable: true, get: () => renderMatrixPane });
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
async function extractVectorRules(pdfPage, viewport, pdfjsLib) {
const opList = await pdfPage.getOperatorList();
const OPS = pdfjsLib.OPS;
const hRaw = [];
const vRaw = [];
const pushSegment = (p0, p1) => {
const dx = Math.abs(p1[0] - p0[0]);
const dy = Math.abs(p1[1] - p0[1]);
if (dx >= 40 && dy <= 4) {
hRaw.push(viewport.height - (p0[1] + p1[1]) / 2);
}
if (dy >= 28 && dx <= 4) {
vRaw.push((p0[0] + p1[0]) / 2);
}
};
const pushRect = (ctm, rx, ry, rw, rh) => {
const p0 = applyCtm(ctm, rx, ry);
const p1 = applyCtm(ctm, rx + rw, ry + rh);
const minX = Math.min(p0[0], p1[0]);
const maxX = Math.max(p0[0], p1[0]);
const minY = Math.min(p0[1], p1[1]);
const maxY = Math.max(p0[1], p1[1]);
const boxW = maxX - minX;
const boxH = maxY - minY;
if (boxW >= 40 && boxH <= 4.5) {
hRaw.push(viewport.height - (minY + maxY) / 2);
return;
}
if (boxH >= 28 && boxW <= 4.5) {
vRaw.push((minX + maxX) / 2);
return;
}
if (boxW >= 32 && boxH >= 14) {
pushSegment([minX, minY], [maxX, minY]);
pushSegment([minX, maxY], [maxX, maxY]);
pushSegment([minX, minY], [minX, maxY]);
pushSegment([maxX, minY], [maxX, maxY]);
}
};
let ctm = [1, 0, 0, 1, 0, 0];
const stack = [];
for (let idx = 0; idx < opList.fnArray.length; idx++) {
const fn = opList.fnArray[idx];
const args = opList.argsArray[idx];
if (fn === OPS.save) {
stack.push(ctm.slice());
} else if (fn === OPS.restore) {
ctm = stack.pop() || ctm;
} else if (fn === OPS.transform && Array.isArray(args)) {
ctm = mulMatrix(ctm, args);
} else if (fn === OPS.rectangle && Array.isArray(args) && args.length >= 4) {
pushRect(ctm, args[0], args[1], args[2], args[3]);
} else if (fn === OPS.constructPath && Array.isArray(args)) {
const subOps = args[0] || [];
const coords = args[1] || [];
let ci = 0;
let pen = null;
let startPt = null;
for (let k = 0; k < subOps.length; k++) {
const sub = subOps[k];
if (sub === OPS.rectangle) {
pushRect(ctm, coords[ci], coords[ci + 1], coords[ci + 2], coords[ci + 3]);
ci += 4;
pen = null;
startPt = null;
} else if (sub === OPS.moveTo) {
pen = applyCtm(ctm, coords[ci], coords[ci + 1]);
startPt = pen;
ci += 2;
} else if (sub === OPS.lineTo) {
const next = applyCtm(ctm, coords[ci], coords[ci + 1]);
if (pen) pushSegment(pen, next);
pen = next;
ci += 2;
} else if (sub === OPS.curveTo) {
ci += 6;
pen = null;
} else if (sub === OPS.curveTo2 || sub === OPS.curveTo3) {
ci += 4;
pen = null;
} else if (sub === OPS.closePath) {
if (pen && startPt) pushSegment(pen, startPt);
pen = startPt;
}
}
}
}
return {
hLines: clusterCoords(hRaw, 2.5).filter((y) => y > 1 && y < viewport.height - 1),
vLines: clusterCoords(vRaw, 2.5).filter((x) => x > 1 && x < viewport.width - 1)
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
async function renderPageCanvas(pdfPage, maxWidth, maxScale) {
const baseVp = pdfPage.getViewport({ scale: 1 });
const scale = Math.max(0.5, Math.min(maxScale, maxWidth / Math.max(1, baseVp.width)));
const vp = pdfPage.getViewport({ scale });
const canvas = document.createElement('canvas');
canvas.width = Math.max(1, Math.round(vp.width));
canvas.height = Math.max(1, Math.round(vp.height));
const ctx = canvas.getContext('2d', { alpha: false });
ctx.fillStyle = '#ffffff';
ctx.fillRect(0, 0, canvas.width, canvas.height);
await pdfPage.render({ canvasContext: ctx, viewport: vp }).promise;
return canvas;
}
async function readPdfDocument(file, onProgress) {
if (onProgress) onProgress({ status: 'loading pdf engine', progress: 0.1 });
const pdfjsLib = await loadPdfJs();
const bytes = new Uint8Array(await file.arrayBuffer());
const doc = await pdfjsLib.getDocument({
data: bytes,
disableFontFace: true,
isEvalSupported: false
}).promise;
const pages = [];
const scans = [];
let preview = null;
try {
const total = doc.numPages || 1;
for (let pageNum = 1; pageNum <= total; pageNum++) {
if (onProgress) {
onProgress({
status: 'reading pdf page',
progress: 0.15 + (pageNum / total) * 0.65
});
}
const pdfPage = await doc.getPage(pageNum);
const vp = pdfPage.getViewport({ scale: 1 });
const textContent = await pdfPage.getTextContent();
const styles = textContent.styles || {};
const rules = await extractVectorRules(pdfPage, vp, pdfjsLib);
const items = [];
let nonSpaceChars = 0;
for (const it of textContent.items || []) {
const s = String(it.str || '').trim();
if (!s) continue;
nonSpaceChars += s.replace(/\s+/g, '').length;
const tr = it.transform || [10, 0, 0, 10, 0, 0];
const fontSize = Math.max(4, Math.hypot(tr[0], tr[1]) || it.height || 10);
const fam = String(styles[it.fontName]?.fontFamily || it.fontName || '');
const isBold = /bold|black|heavy|semibold|demi/i.test(fam);
items.push({
s,
x: tr[4],
y: vp.height - tr[5],
w: Math.max(0, Number(it.width) || 0),
h: Math.max(fontSize, Number(it.height) || 0),
fontSize,
isBold
});
}
pages.push({
page: pageNum,
width: vp.width,
height: vp.height,
hLines: rules.hLines,
vLines: rules.vLines,
items
});
const isScannedOrSparse = items.length < 6 || nonSpaceChars < 35;
if (isScannedOrSparse) {
const scanCanvas = await renderPageCanvas(pdfPage, 2200, 2.6);
if (canvasInkRatio(scanCanvas) > 0.002) {
scans.push({ page: pageNum, canvas: scanCanvas });
if (!preview && pageNum === 1) preview = scanCanvas;
}
} else if (pageNum === 1) {
preview = await renderPageCanvas(pdfPage, 1000, 2.0);
}
if (typeof pdfPage.cleanup === 'function') {
try { pdfPage.cleanup(); } catch (_) {}
}
}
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
for (const ls of lessons) {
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
const prefixM = ls.room.match(/^([a-z]{2,4}\s+\d{2,4})\b/i);
if (prefixM) {
const codePrefix = prefixM[1].toLowerCase();
const roomHits = fullRoomList.filter((r) => r.toLowerCase().startsWith(codePrefix) && r.length > ls.room.length);
const uniqRooms = Array.from(new Set(roomHits));
if (uniqRooms.length === 1) ls.room = uniqRooms[0];
} else {
const rmLow = ls.room.toLowerCase();
const hits = fullRoomList.filter((r) => r.toLowerCase().startsWith(rmLow) && r.length > ls.room.length);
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
const teacherSubs = ls.teacher ? Array.from(teacherToSubjects.get(ls.teacher.toLowerCase()) || []) : [];
const scopedHits = teacherSubs.filter((s) => s.toLowerCase().startsWith(subLow) && s.length > ls.subject.length);
if (scopedHits.length === 1) {
ls.subject = scopedHits[0];
} else {
const globalHits = fullSubjects.filter((s) => s.toLowerCase().startsWith(subLow) && s.length > ls.subject.length);
if (globalHits.length === 1) ls.subject = globalHits[0];
}
}
}
delete ls._clippedCol;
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
function parseSinglePage(page, knownSubjectSet, isOcr) {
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
const lessons = [];
for (const col of colBands) {
for (const row of rowBands) {
const cellItems = items.filter((it) => {
const cy = it.y - (it.h || 8) * 0.35;
return it.x + Math.min(it.w * 0.25, 8) >= col.left && it.x < col.right && cy >= row.top && cy < row.bottom;
});
if (!cellItems.length) continue;
for (const blk of splitCellSegments(clusterLinesByY(cellItems))) {
const parsed = classifyCellLines(blk, knownSubjectSet);
if (!parsed) continue;
parsed.day = col.day;
parsed.periodIndex = row.index;
parsed.start = row.start;
parsed.end = row.end;
parsed.parseMethod = vectorMatched ? 'vector-grid' : 'text-layout';
parsed._clippedCol = Boolean(col.clipped);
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
for (const page of pages || []) {
const res = parseSinglePage(page, knownSubjectSet, Boolean(opts.isOcr || page.ocr));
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
__def("features/timetable/ocr-engine.js", function(__req, __exp) {
const { withRelayUrl } = __req("core/env.js");
const { dayOf, parsePages } = __req("features/timetable/layout-parser.js");
let workerPromise = null;
let idleTimer = null;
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
}, 90000);
}
function closeOcrWorker() {
if (idleTimer) {
clearTimeout(idleTimer);
idleTimer = null;
}
const p = workerPromise;
workerPromise = null;
return p ? p.then((w) => w.terminate(), () => {}) : Promise.resolve();
}
function loadOcrWorker(onProgress) {
if (workerPromise) return workerPromise;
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
const base = new URL('js/vendor/tesseract/', document.baseURI).href;
return Tesseract.createWorker('eng+chi_sim', 1, {
workerPath: `${base}worker.min.js`,
corePath: base.replace(/\/$/, ''),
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
normalizeImagePixels(img.data, w, h);
ctx.putImageData(img, 0, 0);
if (typeof source.close === 'function') source.close();
const deg = estimateDeskewAngle(c);
if (!deg) return c;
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
async function refineGridCells(worker, readingCanvas, page) {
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
const crop = createCanvas(cell.w * zoom + pad * 2, cell.h * zoom + pad * 2);
const cctx = crop.getContext('2d', { willReadFrequently: true });
cctx.fillStyle = '#ffffff';
cctx.fillRect(0, 0, crop.width, crop.height);
cctx.imageSmoothingEnabled = true;
cctx.imageSmoothingQuality = 'high';
cctx.drawImage(readingCanvas, cell.x0, cell.y0, cell.w, cell.h, pad, pad, cell.w * zoom, cell.h * zoom);
const res = await worker.recognize(crop, { rotateAuto: false, rotateRadians: 0 }, { tsv: true, text: true });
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
}
}
async function runOcrPass(worker, readingCanvas, canvas, hLines, vLines, psm, opts) {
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
const page = itemsFromTsv(out.data.tsv, canvas.width, canvas.height, vLines);
page.hLines = hLines;
page.vLines = vLines;
page.confidence = Number(out.data.confidence) || 0;
page.text = out.data.text || '';
page.preview = canvas;
page.readingPreview = readingCanvas;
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
return c;
}
function scaledCanvas(source, k) {
const c = createCanvas(source.width * k, source.height * k);
const ctx = c.getContext('2d');
ctx.imageSmoothingEnabled = true;
ctx.imageSmoothingQuality = 'high';
ctx.drawImage(source, 0, 0, c.width, c.height);
return c;
}
function profileContrast(c) {
const sw = Math.min(360, c.width);
const sh = Math.max(16, Math.round((c.height * sw) / Math.max(1, c.width)));
const t = createCanvas(sw, sh);
const ctx = t.getContext('2d', { willReadFrequently: true });
ctx.fillStyle = '#ffffff';
ctx.fillRect(0, 0, sw, sh);
ctx.drawImage(c, 0, 0, sw, sh);
const d = ctx.getImageData(0, 0, sw, sh).data;
const rows = new Float64Array(sh);
const cols = new Float64Array(sw);
for (let y = 0; y < sh; y++) {
for (let x = 0; x < sw; x++) {
if (d[(y * sw + x) * 4] < 150) {
rows[y]++;
cols[x]++;
}
}
}
const measure = (arr) => {
let mean = 0;
let diff = 0;
for (let i = 0; i < arr.length; i++) mean += arr[i];
mean /= Math.max(1, arr.length);
if (!mean) return 0;
for (let i = 1; i < arr.length; i++) diff += Math.abs(arr[i] - arr[i - 1]);
return diff / (arr.length * mean);
};
return { rows: measure(rows), cols: measure(cols) };
}
async function recognizeCanvas(canvas, onProgress, opts = {}) {
if (idleTimer) {
clearTimeout(idleTimer);
idleTimer = null;
}
try {
const worker = await loadOcrWorker(onProgress);
const hLines = detectHorizontalRules(canvas);
const vLines = detectVerticalRules(canvas, hLines);
const readingCanvas = eraseGridRules(canvas, hLines, vLines);
let page = await runOcrPass(worker, readingCanvas, canvas, hLines, vLines, 11, opts);
const expectedMin = hLines.length >= 4 && vLines.length >= 4 ? Math.max(4, Math.floor((hLines.length - 1) * 1.5)) : 4;
if (!opts.isProbe && (page.confidence < 68 || page.rows.length < expectedMin)) {
if (onProgress) onProgress({ status: 'refining dense table layout', progress: 0.72 });
const alt = await runOcrPass(worker, readingCanvas, canvas, hLines, vLines, 6, opts);
if (passScore(alt) > passScore(page)) page = alt;
}
if (!opts.isProbe) {
if (onProgress) onProgress({ status: 'refining low-confidence cells', progress: 0.86 });
await refineGridCells(worker, readingCanvas, page);
page.rows = parsePages([page], { ...opts, isOcr: true });
}
const lowTokens = page.items.filter((it) => (it.confidence || 0) < 72).map((it) => it.s);
for (const r of page.rows) {
r.parseMethod = 'ocr-layout';
r.confidence = page.confidence;
r.reviewRequired = true;
r.confirmed = false;
const hit = lowTokens.filter((tok) => (r.source || '').includes(tok));
if (hit.length) {
r.note = (r.note ? `${r.note} · ` : '') + `Low-confidence text: ${hit.slice(0, 5).join(' ')}`;
}
}
return page;
} finally {
releaseWorkerLater();
}
}
async function recognizeImageFile(file, onProgress, opts = {}) {
if (idleTimer) {
clearTimeout(idleTimer);
idleTimer = null;
}
try {
if (onProgress) onProgress({ status: 'enhancing image contrast & alignment', progress: 0.1 });
const decoded = await decodeImageFile(file);
const base = preprocessCanvas(decoded);
const order = [0, 90, 270, 180];
let best = await recognizeCanvas(order[0] ? rotateCanvas(base, order[0]) : base, onProgress, opts);
best.angle = order[0];
orientationScore(best);
if (!best.orientationReliable) {
const probeScale = Math.min(base.width, base.height) >= 1400 ? 0.5 : 1;
let topProbe = null;
for (let i = 1; i < order.length; i++) {
if (onProgress) onProgress({ status: 'checking orientation', progress: 0.25 + 0.14 * i });
const view = rotateCanvas(base, order[i]);
const target = probeScale < 1 ? scaledCanvas(view, probeScale) : view;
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
const { normalizeText, parsePages, parseText } = __req("features/timetable/layout-parser.js");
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
start: '',
end: '',
subject: '',
subjectEn: '',
teacher: '',
room: '',
week,
confirmed: false,
reviewRequired: false,
note: '',
source: '',
_blank: false
};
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
const created = store.addSubject({
name: finalName,
nameZh: /[\u4e00-\u9fa5]/.test(finalName) ? finalName : '',
code: String(cfg.code || '').trim(),
teacher: settings.teacher || '',
room: '',
color: PALETTE[colorIdx++ % PALETTE.length],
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
function openTimetableImport(onImported) {
const store = getStore();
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
gridBtn.className = `btn btn--xs ${viewMode === 'grid' ? 'btn--soft' : 'btn--ghost'}`;
listBtn.className = `btn btn--xs ${viewMode === 'list' ? 'btn--soft' : 'btn--ghost'}`;
reviewBtn.className = `btn btn--xs ${reviewOnly ? 'btn--primary' : 'btn--ghost'}`;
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
if (reviewOnly && r.confirmed) return;
const daySel = el('select', 'select', ...dows.map((d, di) => el('option', { value: String(di), text: d })));
daySel.value = String(r.day || 0);
daySel.addEventListener('change', () => { r.day = Number(daySel.value); });
const pInp = el('input', { type: 'number', className: 'input', min: 1, max: 12, value: String(r.periodIndex || 1) });
pInp.style.width = '58px';
pInp.addEventListener('change', () => { r.periodIndex = Math.min(12, Math.max(1, Math.round(Number(pInp.value)) || 1)); });
const subInp = el('input', { type: 'text', className: 'input', list: 'ttimp-subj-list', value: r.subject || '', placeholder: t('subject_label') });
subInp.addEventListener('input', () => { r.subject = subInp.value.trim(); r.confirmed = Boolean(r.subject); });
subInp.addEventListener('change', () => { renderStats(); renderSubjectSync(); });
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
tbody.appendChild(el('tr', r.subject && !r.confirmed ? 'needs-review' : '',
el('td', null, daySel),
el('td', null, pInp),
el('td', null, subInp),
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
(!reviewOnly || !r.confirmed)
);
const list = cellMatches.length ? cellMatches : [blankLesson(d, pIdx, weekFilter)];
const td = el('td', 'ttimp__cell');
for (const item of list) {
const card = el('div', `ttimp__lesson${item.subject && !item.confirmed ? ' needs-review' : ''}`);
const wkBadge = el('span', {
className: 'chip',
style: { fontSize: '10px', padding: '1px 6px' },
text: item.week === 'A' ? 'A' : (item.week === 'B' ? 'B' : stTr('tt_both'))
});
const confirmBtn = item.subject
? el('button', {
type: 'button',
className: 'btn btn--xs btn--ghost',
text: item.confirmed ? '✓' : loc('Check', '核对'),
onClick: () => { item.confirmed = !item.confirmed; renderEditor(); }
})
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
card.classList.toggle('needs-review', false);
});
subInp.addEventListener('change', () => { renderStats(); renderSubjectSync(); });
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
card.appendChild(el('div', 'row row--between', wkBadge, confirmBtn));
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
? newRows.map((r) => ({ ...blankLesson(r.day, r.periodIndex, r.week), ...r, confirmed: autoConfirm }))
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
const doc = await readPdfDocument(file, updateProg);
if (mySeq !== loadSeq) return;
lastPreviewCanvas = doc.preview;
lastPages = doc.pages;
previewWrap.style.display = 'flex';
drawPreviewWithOverlay(previewCanvasSlot, lastPreviewCanvas, lastPages, showGridOverlay);
let parsed = parsePages(doc.pages, { knownSubjects: subjects });
if (!parsed.length && doc.scans.length) {
const allScanRows = [];
const scanPages = [];
for (const sc of doc.scans) {
statusText.textContent = loc(`PDF has no text layer — running offline OCR on page ${sc.page}…`, `PDF 无文本层，正在离线 OCR 识别第 ${sc.page} 页…`);
const ocrPage = await recognizeCanvas(sc.canvas, updateProg, { knownSubjects: subjects });
if (mySeq !== loadSeq) return;
allScanRows.push(...(ocrPage.rows || []));
scanPages.push(ocrPage);
}
parsed = Object.assign(allScanRows, {
periods: parsed.periods,
meta: scanPages[0]?.rows?.meta || { defaultRoom: '', transposed: false }
});
if (scanPages.length) lastPages = scanPages;
drawPreviewWithOverlay(previewCanvasSlot, lastPreviewCanvas, lastPages, showGridOverlay);
}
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
const ocr = await recognizeImageFile(file, updateProg, { knownSubjects: subjects });
if (mySeq !== loadSeq) return;
lastPreviewCanvas = ocr.preview;
lastPages = [ocr];
previewWrap.style.display = 'flex';
drawPreviewWithOverlay(previewCanvasSlot, lastPreviewCanvas, lastPages, showGridOverlay);
const rmCount = ocr.rows.filter((r) => r.room).length;
statusText.textContent = loc(
`OCR extracted ${ocr.rows.length} classes (${rmCount} rooms, ${Math.round(ocr.confidence)}% confidence). Review below.`,
`离线识别到 ${ocr.rows.length} 节课（含 ${rmCount} 个教室，置信度 ${Math.round(ocr.confidence)}%），请核对。`
);
applyDetectedRows(ocr.rows, ocr.rows.periods, ocr.rows.meta, false);
}
} catch (err) {
if (mySeq !== loadSeq) return;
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
renderEditor();
openDialog({
title: stTr('tt_imp_title'),
body: root,
size: 'lg',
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
if (typeof onImported === 'function') onImported();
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
const { computeValleyState } = __req("core/valley-state.js");
const { recordUsageHeartbeat, startUsageTracker } = __req("core/usage-log.js");
const { renderStudyFeature } = __req("features/study/study-hub.js");
const { compileSubjectBroadsheet, computeCourseOpuses } = __req("features/study/atelier-builder.js");
const { renderTodayView, resetTodayState } = __req("features/today/today-view.js");
const { renderTasksView, resetTasksViewState } = __req("features/tasks/tasks-view.js");
const { renderValleyView } = __req("features/valley/valley-view.js");
const { renderHomeDesk } = __req("features/home/home-desk.js");
const { openSubjectsManager, renderSettingsView } = __req("features/settings/settings-view.js");
const { migrateInlineAttachmentsToBlobStore } = __req("core/attachments.js");
const { renderTimetableView } = __req("features/timetable/timetable-view.js");
const { destroyStudyValley } = __req("ui/study-valley.js");
const { maybeLaunchOnboarding, startOnboarding } = __req("ui/onboarding.js");
const { drawGenderFigureCanvas, openUserProfileModal } = __req("ui/user-profile.js");
const { renderKairiosAboutCard } = __req("ui/kairios-egg.js");
const { renderPrivacyCard } = __req("ui/privacy-charter.js");
const { renderPhilosophyCard } = __req("ui/philosophy-charter.js");
const { destroyNpcPerches, mountNpcPerch, mountSeasonalTrace } = __req("ui/npc-perch.js");
const { createPixelHolly, createPixelSantaHat, createPixelSantaWidget, destroySeasonalLoop } = __req("ui/seasonal.js");
const { initPixelSnow, syncPixelSnow } = __req("ui/pixel-snow.js");
const { closeRingingAlarm, openAlarmPanel, showRingingAlarm, startPixelChime, stopPixelChime } = __req("ui/alarm-ui.js");
const { closeNotificationCenter, openNotificationCenter, toggleNotificationCenter } = __req("ui/notification-center.js");
const { closePixelPickers, isPixelPickerOpen, openPixelDatePicker, openPixelTimePicker } = __req("ui/pixel-pickers.js");
const { openCommandPalette } = __req("ui/command-palette.js");
const { openTaskEditor } = __req("features/tasks/task-editor.js");
const { openEventDialog, renderMonthDrawer } = __req("features/today/today-extras.js");
const { renderForecastPane, renderMatrixPane } = __req("features/tasks/tasks-extras.js");
const { activateGalaxyStage, renderFastNotesList, resetNotesFilterState } = __req("features/notes/notes-view.js");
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
} catch (_) {}
registerChunk('study', {
renderStudy: renderStudyFeature,
renderToday: renderTodayView,
resetTodayState,
renderTasks: renderTasksView,
resetTasksViewState,
renderValley: renderValleyView,
renderHomeDesk,
openUserProfileModal,
drawGenderFigureCanvas,
renderTimetable: renderTimetableView,
renderSettings: renderSettingsView,
openSubjectsManager,
destroyValley: destroyStudyValley,
maybeOnboard: maybeLaunchOnboarding,
startOnboard: startOnboarding,
renderKairiosAboutCard,
renderPrivacyCard,
renderPhilosophyCard,
computeCourseOpuses,
compileSubjectBroadsheet,
mountNpcPerch,
mountSeasonalTrace,
destroyNpcPerches,
computeValleyState,
recordUsageHeartbeat,
startUsageTracker,
createPixelSantaHat,
createPixelHolly,
createPixelSantaWidget,
destroySeasonalLoop,
initPixelSnow,
syncPixelSnow,
openAlarmPanel,
showRingingAlarm,
closeRingingAlarm,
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
renderFastNotesList,
activateGalaxyStage,
resetNotesFilterState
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