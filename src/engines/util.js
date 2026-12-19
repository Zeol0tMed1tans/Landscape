/* Landscape — small utilities */
const global = globalThis;
  export const U = {};

  U.uid = function (prefix) {
    var t = Date.now().toString(36);
    var r = Math.random().toString(36).slice(2, 10);
    return (prefix ? prefix + '_' : '') + t + r;
  };

  /* ---------- dates (all keys are local-time YYYY-MM-DD) ---------- */
  U.pad = function (n) { return n < 10 ? '0' + n : '' + n; };

  U.isValidDateKey = function (key) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(key || '').trim());
    if (!m) return false;
    var y = +m[1], mo = +m[2], day = +m[3];
    if (y < 2000 || y > 2100 || mo < 1 || mo > 12 || day < 1 || day > 31) return false;
    var d = new Date(0);
    d.setFullYear(y, mo - 1, day);
    d.setHours(0, 0, 0, 0);
    return d.getFullYear() === y && d.getMonth() === mo - 1 && d.getDate() === day;
  };

  U.toKey = function (d) {
    if (typeof d === 'string') {
      var s = d.trim();
      if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
      if (s.indexOf('T') > 0) {
        var parsed = new Date(s);
        if (!isNaN(parsed.getTime())) d = parsed;
        else return s.slice(0, 10);
      } else {
        return s.slice(0, 10);
      }
    }
    if (!(d instanceof Date) || isNaN(d.getTime())) d = new Date();
    return d.getFullYear() + '-' + U.pad(d.getMonth() + 1) + '-' + U.pad(d.getDate());
  };

  U.fromKey = function (key) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(key || '').trim());
    if (!m) {
      var now = new Date();
      now.setHours(0, 0, 0, 0);
      return now;
    }
    var y = +m[1], mo = +m[2], day = +m[3];
    if (y < 2000 || y > 2100 || mo < 1 || mo > 12 || day < 1 || day > 31) {
      var fallback = new Date();
      fallback.setHours(0, 0, 0, 0);
      return fallback;
    }
    var d = new Date(0);
    d.setFullYear(y, mo - 1, day);
    d.setHours(0, 0, 0, 0);
    if (isNaN(d.getTime()) || d.getFullYear() !== y || d.getMonth() !== mo - 1 || d.getDate() !== day) {
      var today = new Date();
      today.setHours(0, 0, 0, 0);
      return today;
    }
    return d;
  };

  U.today = function () { return U.toKey(new Date()); };

  U.addDays = function (key, n) {
    var d = U.fromKey(key);
    d.setDate(d.getDate() + n);
    return U.toKey(d);
  };

  U.diffDays = function (a, b) {
    // whole days from a -> b; invalid keys return NaN instead of matching today
    if (!U.isValidDateKey(a) || !U.isValidDateKey(b)) return NaN;
    var da = U.fromKey(a), db = U.fromKey(b);
    return Math.round((db - da) / 86400000);
  };

  U.dayIndex = function (key) {
    // 0 = Sunday … 6 = Saturday
    return U.fromKey(key).getDay();
  };

  /* Monday-first index 0..6 */
  U.mondayIndex = function (key) {
    var d = U.dayIndex(key);
    return (d + 6) % 7;
  };

  U.weekStartKey = function (key, weekStartsMonday) {
    var idx = weekStartsMonday ? U.mondayIndex(key) : U.dayIndex(key);
    return U.addDays(key, -idx);
  };

  U.monthMatrix = function (year, month, weekStartsMonday) {
    // returns array of 6x7 day keys covering the month
    var first = new Date(year, month, 1);
    var start = new Date(year, month, 1);
    var dow = first.getDay();
    var offset = weekStartsMonday ? ((dow + 6) % 7) : dow;
    start.setDate(start.getDate() - offset);
    var out = [];
    for (var w = 0; w < 6; w++) {
      var row = [];
      for (var i = 0; i < 7; i++) {
        var d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + w * 7 + i);
        row.push(U.toKey(d));
      }
      out.push(row);
    }
    return out;
  };

  U.monthName = function (year, month, lang) {
    var d = new Date(year, month, 1);
    try {
      return U.dateFormatter(lang, { month: 'long', year: 'numeric' }).format(d);
    } catch (e) {
      return d.getFullYear() + '-' + U.pad(d.getMonth() + 1);
    }
  };

  /* toLocaleDateString builds a new Intl formatter on every call, which made
     long lists spend most of their render time formatting dates. One
     formatter per (locale, options) is reused instead; the output is the same. */
  var dateFormatters = {};
  U.dateFormatter = function (lang, opts) {
    var locale = lang === 'zh' ? 'zh-CN' : 'en-GB';
    var k = locale + JSON.stringify(opts);
    var f = dateFormatters[k];
    if (!f) f = dateFormatters[k] = new Intl.DateTimeFormat(locale, opts);
    return f;
  };

  U.formatDate = function (key, lang, opts) {
    if (!key) return '';
    var d = U.fromKey(key);
    opts = opts || { day: 'numeric', month: 'short' };
    try {
      return U.dateFormatter(lang, opts).format(d);
    } catch (e) { return key; }
  };

  U.formatDateLong = function (key, lang) {
    return U.formatDate(key, lang, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  };

  U.formatDateShort = function (key, lang) {
    return U.formatDate(key, lang, { day: 'numeric', month: 'short' });
  };

  /* "Tue, 20 Oct 2026". The long form needs ~175px at 14px and the calendar's
     right-hand card has 192px minus its chip, so the year was dropping onto a
     second line inside a 52px header. This one fits on one line. */
  U.formatDateCompact = function (key, lang) {
    return U.formatDate(key, lang, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
  };

  U.weekdayShort = function (key, lang) {
    try {
      return U.dateFormatter(lang, { weekday: 'short' }).format(U.fromKey(key));
    } catch (e) { return ''; }
  };

  U.relativeDay = function (key, lang) {
    var n = U.diffDays(U.today(), key);
    var T = global.I18N.t;
    if (n === 0) return T('today');
    if (n === 1) return T('tomorrow');
    if (n === -1) return T('yesterday');
    if (n > 1 && n <= 6) return U.weekdayShort(key, lang);
    return U.formatDateShort(key, lang);
  };

  U.nowTime = function () {
    var d = new Date();
    return U.pad(d.getHours()) + ':' + U.pad(d.getMinutes());
  };

  U.timeToMinutes = function (hhmm) {
    if (!hhmm) return 0;
    var p = String(hhmm).split(':');
    return (+p[0] || 0) * 60 + (+p[1] || 0);
  };

  U.minutesToTime = function (m) {
    m = Math.max(0, Math.round(m));
    var h = Math.floor(m / 60) % 24;
    var mm = m % 60;
    return U.pad(h) + ':' + U.pad(mm);
  };

  U.fmtMinutes = function (m) {
    m = Math.round(m || 0);
    if (m < 60) return m + 'm';
    var h = Math.floor(m / 60), r = m % 60;
    return r ? h + 'h ' + r + 'm' : h + 'h';
  };

  U.escapeHtml = function (s) {
    return String(s === undefined || s === null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  };

  U.clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };

  U.round = function (v, dp) {
    var f = Math.pow(10, dp === undefined ? 2 : dp);
    return Math.round((v + Number.EPSILON) * f) / f;
  };

  U.uniq = function (arr) {
    var seen = {}, out = [];
    for (var i = 0; i < arr.length; i++) {
      var v = arr[i];
      if (v === undefined || v === null || v === '') continue;
      if (!seen[v]) { seen[v] = 1; out.push(v); }
    }
    return out;
  };

  U.debounce = function (fn, ms) {
    var h = null;
    return function () {
      var args = arguments, self = this;
      clearTimeout(h);
      h = setTimeout(function () { fn.apply(self, args); }, ms);
    };
  };

  U.deepClone = function (o) {
    try { return JSON.parse(JSON.stringify(o)); } catch (e) { return o; }
  };

  U.download = function (filename, content, mime) {
    mime = mime || 'application/octet-stream';
    /* A packaged phone app runs inside an Android WebView, which cannot follow a
       blob: URL — the click is silently swallowed and the user gets a file that
       never appears. When the native side offers a bridge, hand it the bytes and
       let it write them into Downloads instead. Returns { ok, where } or null
       when the ordinary browser path was used. */
    var bridge = global.AndroidSave || (global.AndroidBridge && global.AndroidBridge.saveFile ? global.AndroidBridge : null);
    if (bridge && typeof bridge.saveFile === 'function' && typeof content === 'string') {
      try {
        var reply = bridge.saveFile(filename, content, mime);
        var parsed = typeof reply === 'string' ? JSON.parse(reply) : reply;
        if (parsed && parsed.ok) return { ok: true, where: parsed.where || 'Downloads' };
        if (parsed && parsed.ok === false) return { ok: false, where: '', error: parsed.error || '' };
      } catch (e) {
        /* fall through to the browser path — never lose the export */
      }
    }

    var blob = content instanceof Blob ? content : new Blob([content], { type: mime });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 1200);
    return { ok: true, where: 'download' };
  };

  U.pickFile = function (accept) {
    return new Promise(function (resolve) {
      var input = document.createElement('input');
      input.type = 'file';
      if (accept) input.accept = accept;
      input.style.position = 'fixed';
      input.style.left = '-9999px';
      document.body.appendChild(input);
      var settled = false;
      function finish(v) {
        if (settled) return;
        settled = true;
        try { document.body.removeChild(input); } catch (e) {}
        resolve(v);
      }
      input.addEventListener('change', function () {
        var f = input.files && input.files[0];
        if (!f) return finish(null);
        var fr = new FileReader();
        fr.onload = function () { finish({ name: f.name, text: String(fr.result) }); };
        /* A file that cannot be read is not a cancel: say so to the caller. */
        fr.onerror = function () { finish({ name: f.name, text: '', error: true }); };
        fr.readAsText(f);
      });
      // cancel safety
      window.addEventListener('focus', function () {
        setTimeout(function () { if (!settled && (!input.files || !input.files.length)) finish(null); }, 900);
      }, { once: true });
      input.click();
    });
  };

  U.hashString = function (s) {
    var h = 5381;
    for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
    return (h >>> 0).toString(36);
  };

  /* ---------- colours ---------- */

  /* Sixteen colours picked so that no two of them can be confused at swatch
     size. The old palette had near-duplicates — two blues, two teals, two
     greens, two oranges — which is exactly the thing that makes a subject hard
     to spot at a glance, and a subject's colour exists for nothing else.
     Deliberately no white and no black: a swatch has to stay visible both on
     the pale card it sits on and as the little dot next to a subject name. */
  U.PALETTE = [
    /* the spectrum, about one colour per 45 degrees of hue */
    '#e03131', /* red */
    '#f76707', /* orange */
    '#eab308', /* yellow */
    '#2f9e44', /* green */
    '#0ca678', /* teal */
    '#1098ad', /* cyan */
    '#1c7ed6', /* blue */
    '#7048e8', /* violet */
    /* hues the spectrum above misses, still far apart from each other */
    '#82c91e', /* lime */
    '#38d9a9', /* mint */
    '#4c6ef5', /* indigo */
    '#9c36b5', /* purple */
    '#d6336c', /* pink */
    '#a1662f', /* brown */
    '#f783ac', /* blush */
    '#495057'  /* slate */
  ];

  U.colorFor = function (seed) {
    if (!seed) return U.PALETTE[0];
    return U.PALETTE[parseInt(U.hashString(String(seed)), 36) % U.PALETTE.length];
  };

  /* ---- colour maths, used by the custom colour picker ---- */

  U.normHex = function (hex) {
    var c = String(hex == null ? '' : hex).trim().replace(/^#/, '');
    if (c.length === 3) c = c[0] + c[0] + c[1] + c[1] + c[2] + c[2];
    if (!/^[0-9a-fA-F]{6}$/.test(c)) return null;
    return '#' + c.toLowerCase();
  };

  U.hexToRgb = function (hex) {
    var h = U.normHex(hex);
    if (!h) return null;
    return {
      r: parseInt(h.slice(1, 3), 16),
      g: parseInt(h.slice(3, 5), 16),
      b: parseInt(h.slice(5, 7), 16)
    };
  };

  U.rgbToHex = function (r, g, b) {
    function two(n) {
      n = Math.max(0, Math.min(255, Math.round(Number(n) || 0)));
      return (n < 16 ? '0' : '') + n.toString(16);
    }
    return '#' + two(r) + two(g) + two(b);
  };

  /* White and black are not selectable anywhere in the app.
     A colour that is nearly all light or nearly all dark reads as "no colour"
     on a white card and makes the subject dot disappear, which defeats the
     point of choosing one. 0.94 / 0.08 still allows pale pastels and deep navy
     while refusing anything a person would actually call white or black. */
  U.colorAllowed = function (hex) {
    var rgb = U.hexToRgb(hex);
    if (!rgb) return false;
    var r = rgb.r / 255, g = rgb.g / 255, b = rgb.b / 255;
    var max = Math.max(r, g, b), min = Math.min(r, g, b);
    var l = (max + min) / 2;
    return !(l >= 0.94 || l <= 0.08);
  };

  U.contrastText = function (hex) {
    var c = String(hex || '#2447f0').replace('#', '');
    if (c.length === 3) c = c[0] + c[0] + c[1] + c[1] + c[2] + c[2];
    var r = parseInt(c.slice(0, 2), 16), g = parseInt(c.slice(2, 4), 16), b = parseInt(c.slice(4, 6), 16);
    var l = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    return l > 0.62 ? '#101418' : '#ffffff';
  };

  /* Pick the right noun for a count.
   *
   * `1 tasks` is the tell of a program that was never read out loud. The fix
   * is not "(s)" — "1 task(s)" is worse — it is two strings and a rule. Pass
   * already-translated words: U.plural(n, T('unit_task_one'), T('unit_task_other')).
   * Chinese passes the same word twice and the helper does nothing, which is
   * correct, because Chinese does not inflect for number. */
  U.plural = function (n, one, other) {
    var v = Number(n);
    if (isNaN(v)) return other;
    return Math.abs(v) === 1 ? one : other;
  };

  /* "3 tasks" — the count and its noun, spaced the way the language wants. */
  U.countOf = function (n, one, other) {
    return String(n) + ' ' + U.plural(n, one, other);
  };

  /* Normalize flexible time strings ('9:5', '09:05', '930') to 'HH:MM', or ''. */
  U.normalizeTime = function (str) {
    var s = String(str || '').trim();
    if (!s) return '';
    var m = /^(\d{1,2}):(\d{1,2})$/.exec(s);
    var h, min;
    if (m) {
      h = Number(m[1]); min = Number(m[2]);
    } else if (/^\d{3,4}$/.test(s)) {
      var padded = s.length === 3 ? '0' + s : s;
      h = Number(padded.slice(0, 2)); min = Number(padded.slice(2, 4));
    } else {
      return '';
    }
    if (!Number.isInteger(h) || !Number.isInteger(min) || h < 0 || h > 23 || min < 0 || min > 59) return '';
    return U.pad(h) + ':' + U.pad(min);
  };

  /* Return matching holiday entry for YYYY-MM-DD, or null. */
  U.holidayOn = function (dateKey, holidays) {
    var k = U.toKey(dateKey);
    if (!U.isValidDateKey(k) || !Array.isArray(holidays)) return null;
    for (var i = 0; i < holidays.length; i++) {
      var h = holidays[i];
      if (!h) continue;
      if (typeof h === 'string') {
        if (h === k) return { start: h, end: h, name: '' };
        continue;
      }
      var start = h.start || h.date || '';
      var end = h.end || start;
      if (start && k >= start && k <= end) return h;
    }
    return null;
  };

  U.isHoliday = function (dateKey, holidays) {
    return !!U.holidayOn(dateKey, holidays);
  };

  /* Next school day strictly after fromKey, skipping weekends and holidays. */
  U.nextSchoolDay = function (fromKey, holidays) {
    var k = U.toKey(fromKey);
    for (var step = 1; step <= 60; step++) {
      var next = U.addDays(k, step);
      var dow = U.dayIndex(next);
      if (dow !== 0 && dow !== 6 && !U.isHoliday(next, holidays)) return next;
    }
    return U.addDays(k, 1);
  };

  /* 1-day-ahead workload forecast target, clamped >= today. */
  U.workloadDay = function (nowOrKey, holidays) {
    var todayKey = U.today();
    var base = nowOrKey ? U.toKey(nowOrKey) : todayKey;
    if (!U.isValidDateKey(base) || base < todayKey) base = todayKey;
    return U.nextSchoolDay(base, holidays);
  };

  global.U = U;

