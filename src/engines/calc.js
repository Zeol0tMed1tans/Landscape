/* Landscape — grading engine
 *
 * Letter scale (school standard). Bands are inclusive of the lower bound and
 * exclusive of the upper bound, so every 0.5 boundary resolves upward:
 *   92.25 -> A-   |   92.5 -> A   |   94.49 -> A   |   95.5 -> A+
 * (A+ begins at 95.5 as of the 2026-11-17 scale revision.)
 */
import { U } from './util.js';
const global = globalThis;
  export const CALC = {};

  /* School-year defaults. The 2026-27 year keeps the date the school set
     (after the National Day holiday); every later year starts counting on
     1 September, so a new install next year does not mix two school years.
     A saved cutoff is never touched: these only fill an empty setting. */
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  CALC.schoolYearOf = function (todayKey) {
    var k = String(todayKey || '');
    var d = /^\d{4}-\d{2}-\d{2}$/.test(k) ? new Date(+k.slice(0, 4), +k.slice(5, 7) - 1, +k.slice(8, 10)) : new Date();
    if (isNaN(d.getTime())) d = new Date();
    /* August onward belongs to the year that starts that autumn. */
    return d.getMonth() >= 7 ? d.getFullYear() : d.getFullYear() - 1;
  };
  CALC.cutoffDefault = function (todayKey) {
    var y = CALC.schoolYearOf(todayKey);
    return y <= 2026 ? '2026-10-08' : y + '-09-01';
  };
  /* The Monday of the week holding 1 September: week A of that year. For
     2026 this is 2026-08-31, the anchor earlier builds hard-coded. */
  CALC.rotationBaseDefault = function (todayKey) {
    var y = CALC.schoolYearOf(todayKey);
    var d = new Date(y, 8, 1);
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  };
  CALC.CUTOFF_DEFAULT = CALC.cutoffDefault();

  /* Ordered high -> low. lo inclusive, hi exclusive (null = open ended). */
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

  /* ------------------------------------------------------------------ *
   * Categories
   *   homework · test / ICTA · project · exam (midterm | final)
   * ------------------------------------------------------------------ */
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
    /* Case and stray whitespace are not a category change. "Exam" is an exam. */
    var c = String((item && item.category) || '').toLowerCase().trim();
    return CALC.CATEGORIES.indexOf(c) >= 0 ? c : 'homework';
  };

  /* Exam records fall into a midterm bucket or a final bucket. An explicit
   * `term` field wins; otherwise the bucket is inferred from the title, so
   * records written before the field existed still land in the right place.
   * Anything unrecognised counts towards neither bucket. */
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

  /* Percent -> letter.
   *
   * Round to 4 decimal places first, then band with plain inclusive/exclusive
   * comparisons. The previous version nudged both edges by 1e-9, which meant a
   * mark a hair BELOW 94.5 (94.4999999999) satisfied ">= 94.5 - 1e-9" and was
   * promoted to A+ while failing the A band's upper test. Rounding removes the
   * float noise without ever moving a real mark: 18.5/20*100 arrives as
   * 92.49999999999999, rounds to 92.5, and correctly earns an A. */
  CALC.letterOf = function (percent) {
    if (percent === null || percent === undefined || isNaN(percent)) return null;
    if (typeof percent === 'string' && percent.trim() === '') return null;   // Number('') is 0, not "no mark"
    var p = Math.round(Number(percent) * 1e10) / 1e10;
    for (var i = 0; i < CALC.BANDS.length; i++) {
      var b = CALC.BANDS[i];
      if (b.lo === null) return b.letter;          // F catch-all
      if (p >= b.lo && (b.hi === null || p < b.hi)) return b.letter;
    }
    return 'F';
  };

  /* Grade points -> nearest letter (ties resolve to the higher band). */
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

  /* How a letter-only score translates into a number, when a number average
   * is computed over a mix of numeric and letter-only items. The user picks
   * the policy once (Settings → Grading, or the ask-dialog that appears the
   * first time a mixed average is needed) and can change it any time.
   *   'mid'    band midpoint (the classic, forgiving-but-fair choice)
   *   'lo'     band lower bound (conservative)
   *   'hi'     band upper bound (optimistic)
   *   number   a custom fixed percent applied to every letter-only item
   * opts may be the raw settings object or the saved {mode,custom} block. */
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

  /* ------------------------------------------------------------------ *
   * Item normalisation
   * A finished record contributes a `score` object:
   *   number categories -> { value: 24, max: 30 }
   *   exam category     -> { letter: 'A-' }
   * ------------------------------------------------------------------ */
  /* '' / null / whitespace: no value entered (Number() would turn them into 0). */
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

  /* One item's percentage exactly as CALC.compute counts it: a numeric score
     keeps its own percentage even with a letter badge; a letter-only score
     takes its value from the user's letter policy. Null when unscored. */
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
    if (CALC.isLetter(score.letter)) return score.letter; // explicit override or letter-mode exam
    /* An exam entered as a number still earns its letter (for buckets,
       distributions and the letter average) — the number is the record. */
    var p = CALC.percentOf(score);
    return p === null ? null : CALC.letterOf(p);
  };

  CALC.isScored = function (item) {
    if (!item || !item.score) return false;
    /* categoryOf, not the raw field: a record written as "Exam" or "exam "
       used to be judged as numeric, fail the value/max test, and silently
       vanish from every average. Exams accept a letter OR a number since
       the 2026-11-17 score-form revision. */
    if (CALC.isLetter(item.score.letter)) return true;
    if (isBlank(item.score.value)) return false;
    var v = Number(item.score.value);
    var m = Number(item.score.max);
    return !isNaN(v) && !isNaN(m) && m > 0;
  };

  /* ------------------------------------------------------------------ *
   * Aggregation
   * ------------------------------------------------------------------ */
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

    /* Number average, out of 100. */
    if (g.percents.length) {
      var sum = 0;
      for (var i = 0; i < g.percents.length; i++) sum += g.percents[i];
      g.numberAverage = sum / g.percents.length;
    }
    if (method === 'weighted' && g.possible > 0) {
      g.weightedAverage = (g.earned / g.possible) * 100;
    }
    /* Letter average follows the number average (mean-of-percentages). */
    var basis = g.numberAverage;
    if (basis !== null) g.letterAverage = CALC.letterOf(basis);

    /* Points / GPA from the letter list (exams contribute their letter). */
    if (g.points.length) {
      var ps = 0;
      for (var j = 0; j < g.points.length; j++) ps += g.points[j];
      g.pointsAverage = ps / g.points.length;
      g.gpa = g.pointsAverage;
    }
    return g;
  }

  /**
   * items: array of finished records, each { category, subjectId, score, completedAt, dueDate, title }
   * opts:  { cutoff: 'YYYY-MM-DD', from, to, method: 'mean'|'weighted', examMethod: 'points'|'midpoint', includeUnscored:false }
   *        from/to filter on the *completion* date.
   */
  CALC.compute = function (items, opts) {
    opts = opts || {};
    var method = opts.method || 'mean';
    /* An explicit '' (or null) turns the cutoff off; only an omitted value
       falls back to the default. Callers that have already decided the exact
       set — the Finished page, whose list IS the set — must be able to say
       "do not filter again", or their totals would disagree with what is on
       screen. */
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

    /* Policy for turning letter-only scores into numbers for a mixed number
       average. Callers pass opts.letterValue (the settings block); when it
       is absent the band midpoint is used. The UI asks the user the first
       time a mixed average actually appears. */
    var letterPolicy = opts.letterValue !== undefined
      ? opts.letterValue
      : (global.Store && global.Store.settings ? global.Store.settings().letterValue : 'mid');

    kept.forEach(function (it) {
      var cat = CALC.categoryOf(it);
      var letter = CALC.letterOfScore(it.score, cat);
      var numericPercent = null;
      var vv = isBlank(it.score.value) ? NaN : Number(it.score.value), mm = Number(it.score.max);
      if (!isNaN(vv) && !isNaN(mm) && mm > 0) numericPercent = (vv / mm) * 100;
      /* A letter-only item takes its numeric stand-in from the user's policy;
         a numeric item keeps its own percentage even when a letter override
         is attached (the number is the record; the letter is a badge). */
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
        /* Points total: every item that carries its own number, exams included
           (exams may be entered as numbers since 2026-11-17); letter-only
           items have no points to add. */
        if (numericPercent !== null) { g.earned += vv; g.possible += mm; }
      }

      addTo(total);
      addTo(byCategory[cat]);
      /* Purely numeric total — only items that carry their own percentage. */
      if (numericPercent !== null) addTo(totalNumeric);

      var sid = it.subjectId || '__none__';
      if (!bySubject[sid]) bySubject[sid] = emptyGroup(sid);
      addTo(bySubject[sid]);

      /* Midterm / final buckets — used by the RAW GPA and the GPA tool.
         Letter-only exams contribute their policy value to the numeric
         exam average as well, via the same letterPolicy. */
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

    /* Letter stand-ins, averaged per exam bucket. */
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

    /* Exam average — letters where present, numeric percentages otherwise.
       Two interchangeable methods, both reported. */
    var examGroup = byCategory.exam;
    var examLetterAverage = null, examPercentAverage = null, examPointsAverage = null;
    if (examGroup.count) {
      /* Numeric exams count with their own percentage; letter-only exams with
         the letter-value policy (already in examGroup.percents, as for
         bucketAverage). Averaging band midpoints of derived letters turned
         96 and 88 (mean 92, A-) into an A. */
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
        /* Same default as settings (store.js defaultSettings): 'points'. */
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

  /* The five RAW GPA parts, read straight off a compute() result.
   * `overrides` lets the UI substitute a manual value for any part. */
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
      /* A typed part is a percentage: 1000 used to turn into a 386 % term
         mark with an A+. */
      if (!isNaN(n)) parts[k] = Math.min(100, Math.max(0, n));
    });
    /* A part carrying no weight is not "missing" — it is simply not counted.
       That call is made by rawGpaScore, which skips zero-weight terms before
       it looks at their values, so the value is left intact here. */
    return parts;
  };

  /* The most recent project score, optionally limited to one subject.
   * `items` are finished records; returns the record or null. */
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

  /* What-if: what percent is needed on the next item to hit a target. */
  CALC.whatIf = function (currentPercents, target, n) {
    n = n || 1;
    if (!currentPercents || !currentPercents.length) return { need: target, achievable: target <= 100 };
    var sum = 0;
    for (var i = 0; i < currentPercents.length; i++) sum += currentPercents[i];
    var need = (target * (currentPercents.length + n) - sum) / n;
    return { need: need, achievable: need <= 100 };
  };

  /* Weighted course grade from category weights (percentages that sum to 100). */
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

  /* ================================================================== *
   * RAW GPA SCORE
   * ------------------------------------------------------------------
   * The school's term mark, assembled from five weighted parts:
   *
   *     ICTA / Test   15%      Midterm   30%
   *     Homework      10%      Final     40%
   *     Daily work     5%   (defaults to a full 100%)
   *
   * Any part with no data behind it is dropped and the rest are
   * re-normalised, so a term without a midterm still produces a
   * meaningful number instead of a hole.
   * ================================================================== */
  CALC.RAW_WEIGHTS_DEFAULT = { test: 15, homework: 10, daily: 5, mid: 30, final: 40 };
  CALC.RAW_TERMS = ['test', 'homework', 'project', 'daily', 'mid', 'final'];
  CALC.DAILY_DEFAULT = 100;

  /* The terms whose value comes out of the student's own records. `daily` is
     a standing constant, not evidence: on its own it must never produce a
     term mark, or an empty page would confidently report a perfect 100. */
  CALC.RAW_DATA_TERMS = ['test', 'homework', 'project', 'mid', 'final'];

  /* Note: Number(null) is 0, not NaN — so absent keys must be tested for
   * nullishness explicitly or every default would silently collapse to 0. */
  CALC.normaliseRawWeights = function (w) {
    var out = {};
    CALC.RAW_TERMS.forEach(function (k) {
      var raw = w ? w[k] : undefined;
      var v = (raw === null || raw === undefined || raw === '') ? NaN : Number(raw);
      /* Missing means the school default; a typed negative means "not
         counted" (it used to silently become the default), and no single
         part can weigh more than 100 %. */
      out[k] = isNaN(v) ? (CALC.RAW_WEIGHTS_DEFAULT[k] || 0) : Math.min(100, Math.max(0, v));
    });
    return out;
  };

  /**
   * parts: { test, homework, project, daily, mid, final } — each a percent or null
   * weights: same keys; missing keys fall back to the school defaults
   * returns { percent, letter, points, used, missing, total }
   */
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

    /* At least one data-backed term has to contribute. Without that the only
       thing left is the daily constant, and a term mark cannot be built out
       of a constant. */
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
      /* The weight that actually carried a mark. When it is short of
         `total`, the percentage is a re-normalised projection over the
         part of the term that has been marked — not the finished term
         mark — and the UI has to say so. */
      counted: den,
      hasEvidence: true
    };
  };

  /* ================================================================== *
   * SHSID term score + GPA
   * ------------------------------------------------------------------
   * Shanghai High School International Division reports a per-subject
   * *term score* out of 100, then converts it to a letter on the school's
   * scale and a grade point on the 4.3 scale. Courses are credit-weighted
   * (the school counts a fixed number of credit-hours per term) and an
   * advanced course level carries a bonus on top of the base points.
   *
   * Term score resolution: an explicit term score always wins. When it is
   * absent the midterm and final are used instead — entered together they
   * combine 30 : 40, and entered alone either one stands in for the whole
   * term, so a midterm-only entry and a final-only entry of the same mark
   * give the same result.
   * ================================================================== */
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

  /**
   * course: { term, mid, final, level, credits }
   * returns { termScore, letter, points, weighted, source }
   */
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

  /**
   * courses: array of { name, term, mid, final, level, credits }
   * returns { gpa, unweighted, credits, rows, letters, best, worst }
   * Credit-weighted; courses with no usable score are excluded and listed
   * in `skipped`.
   */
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

  /* Full band table, for the reference sheet inside the GPA tool. */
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

