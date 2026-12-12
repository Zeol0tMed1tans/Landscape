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
__def("engines/build.js", function(__req, __exp) {
const APP_BUILD = '2026-12-12.256-landscape';
const APP_VERSION = 'V10.1.10-XMAS';
globalThis.APP_BUILD = APP_BUILD;
globalThis.APP_VERSION = APP_VERSION;
Object.defineProperty(__exp, "APP_BUILD", { enumerable: true, get: () => APP_BUILD });
Object.defineProperty(__exp, "APP_VERSION", { enumerable: true, get: () => APP_VERSION });
});
__def("ui/dom.js", function(__req, __exp) {
function el(tag, attrs, ...children) {
const node = document.createElement(tag);
if (typeof attrs === 'string') {
if (attrs) node.className = attrs;
} else if (attrs && typeof attrs === 'object') {
for (const [k, v] of Object.entries(attrs)) {
if (v === undefined || v === null || v === false) continue;
if (k === 'className' || k === 'class') {
node.className = String(v);
} else if (k === 'text') {
node.textContent = String(v);
} else if (k === 'dataset' && typeof v === 'object') {
for (const [dk, dv] of Object.entries(v)) {
if (dv !== undefined && dv !== null) node.dataset[dk] = String(dv);
}
} else if (k === 'style' && typeof v === 'object') {
Object.assign(node.style, v);
} else if (k.startsWith('on') && typeof v === 'function') {
const evt = k.slice(2).toLowerCase();
node.addEventListener(evt, v, attrs.signal ? { signal: attrs.signal } : undefined);
} else if (k === 'signal') {
} else if (k in node && typeof v === 'boolean') {
node[k] = v;
} else if (v === true) {
node.setAttribute(k, '');
} else {
node.setAttribute(k, String(v));
}
}
}
appendChildren(node, children);
return node;
}
function appendChildren(parent, list) {
for (const ch of list) {
if (ch === null || ch === undefined || ch === false) continue;
if (Array.isArray(ch)) {
appendChildren(parent, ch);
} else if (ch instanceof globalThis.Node) {
parent.appendChild(ch);
} else {
parent.appendChild(document.createTextNode(String(ch)));
}
}
}
function clear(node) {
while (node.firstChild) node.removeChild(node.firstChild);
}
function patchKeyedList(container, items, getKey, createNode, updateNode) {
if (!container) return;
const existing = new Map();
for (const ch of Array.from(container.children || [])) {
const k = ch.getAttribute?.('data-key');
if (k) existing.set(k, ch);
else container.removeChild(ch);
}
const desiredKeys = new Set();
const targetNodes = items.map((item) => {
const k = String(getKey(item));
desiredKeys.add(k);
let node = existing.get(k);
if (node) {
if (typeof updateNode === 'function') {
const next = updateNode(node, item);
if (next && next !== node) {
container.insertBefore(next, node);
container.removeChild(node);
node = next;
}
}
} else {
node = createNode(item);
}
if (node && node.getAttribute?.('data-key') !== k) {
node.setAttribute?.('data-key', k);
}
return node;
});
for (const [k, oldNode] of existing) {
if (!desiredKeys.has(k) && oldNode.parentNode === container) {
container.removeChild(oldNode);
}
}
for (let i = 0; i < targetNodes.length; i++) {
const node = targetNodes[i];
if (!node) continue;
const ref = container.children[i] || null;
if (ref !== node) container.insertBefore(node, ref);
}
}
Object.defineProperty(__exp, "el", { enumerable: true, get: () => el });
Object.defineProperty(__exp, "appendChildren", { enumerable: true, get: () => appendChildren });
Object.defineProperty(__exp, "clear", { enumerable: true, get: () => clear });
Object.defineProperty(__exp, "patchKeyedList", { enumerable: true, get: () => patchKeyedList });
});
__def("ui/icons.js", function(__req, __exp) {
const NS = 'http://www.w3.org/2000/svg';
const ICON_DEFS = {
home: [
['path', { d: 'M3 10.5L12 3l9 7.5V20a1 1 0 01-1 1h-5.5v-6h-5v6H4a1 1 0 01-1-1z' }]
],
valley: [
['path', { d: 'M3 20h18M5 20v-7l4-3.5 4 3.5V20M15 20v-4l3-4 3 4v4M9 17v3' }]
],
today: [
['circle', { cx: 12, cy: 12, r: 4.5 }],
['path', { d: 'M12 2v2.5M12 19.5V22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M2 12h2.5M19.5 12H22M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8' }]
],
tasks: [
['rect', { x: 4, y: 4, width: 16, height: 16, rx: 3 }],
['path', { d: 'M8.5 12l2.5 2.5L16 9.5' }]
],
timetable: [
['rect', { x: 3, y: 4, width: 18, height: 16, rx: 2.5 }],
['path', { d: 'M3 10h18M9 4v16M15 4v16' }]
],
notes: [
['path', { d: 'M6 3h9l5 5v13H6z' }],
['path', { d: 'M15 3v5h5M9 13h6M9 17h4' }]
],
study: [
['path', { d: 'M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z' }],
['path', { d: 'M18.5 15.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z' }]
],
calendar: [
['rect', { x: 3, y: 5, width: 18, height: 16, rx: 3 }],
['path', { d: 'M8 3v4M16 3v4M3 10h18' }]
],
clock: [
['circle', { cx: 12, cy: 12, r: 8.5 }],
['path', { d: 'M12 7.5V12l3 2' }]
],
play: [['polygon', { points: '7,5 19,12 7,19', fill: 'currentColor', stroke: 'none' }]],
pause: [
['rect', { x: 7, y: 5, width: 3.5, height: 14, rx: 1, fill: 'currentColor', stroke: 'none' }],
['rect', { x: 13.5, y: 5, width: 3.5, height: 14, rx: 1, fill: 'currentColor', stroke: 'none' }]
],
check: [['path', { d: 'M5 12.5l4.5 4.5L19 7' }]],
plus: [['path', { d: 'M12 5v14M5 12h14' }]],
search: [
['circle', { cx: 11, cy: 11, r: 6.5 }],
['path', { d: 'M20 20l-4.2-4.2' }]
],
settings: [
['circle', { cx: 12, cy: 12, r: 3 }],
['path', { d: 'M12 2.5v2M12 19.5v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2.5 12h2M19.5 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4' }]
],
star: [['path', { d: 'M12 4l2.5 5.2 5.5.8-4 3.9 1 5.5-5-2.7-5 2.7 1-5.5-4-3.9 5.5-.8z' }]],
starFilled: [['path', { d: 'M12 4l2.5 5.2 5.5.8-4 3.9 1 5.5-5-2.7-5 2.7 1-5.5-4-3.9 5.5-.8z', fill: 'currentColor' }]],
trash: [['path', { d: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13' }]],
edit: [
['path', { d: 'M4 20h4l10-10-4-4L4 16z' }],
['path', { d: 'M14 6l4 4' }]
],
chevronDown: [['path', { d: 'M6 9l6 6 6-6' }]],
chevronLeft: [['path', { d: 'M15 5l-7 7 7 7' }]],
chevronRight: [['path', { d: 'M9 5l7 7-7 7' }]],
calc: [
['rect', { x: 5, y: 3, width: 14, height: 18, rx: 2.5 }],
['path', { d: 'M8.5 7.5h7M8.5 12h.01M12 12h.01M15.5 12h.01M8.5 16h.01M12 16h.01M15.5 16h.01' }]
],
cards: [
['rect', { x: 3, y: 7, width: 14, height: 12, rx: 2.5 }],
['path', { d: 'M7 7V5a2 2 0 012-2h9a2 2 0 012 2v10a2 2 0 01-2 2h-2' }]
],
book: [
['path', { d: 'M4 5.5A2.5 2.5 0 016.5 3H19v16H6.5A2.5 2.5 0 004 21.5z' }],
['path', { d: 'M4 5.5v16' }]
],
pen: [['path', { d: 'M12 20h9M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4z' }]],
chart: [['path', { d: 'M4 20V9M10 20V4M16 20v-7M22 20H2' }]],
cloud: [['path', { d: 'M7 18h10a4 4 0 000-8 5.5 5.5 0 00-10.6 1.6A3.5 3.5 0 007 18z' }]],
menu: [['path', { d: 'M4 7h16M4 12h16M4 17h16' }]],
close: [['path', { d: 'M6 6l12 12M18 6L6 18' }]],
grid: [
['rect', { x: 3, y: 3, width: 8, height: 8, rx: 2 }],
['rect', { x: 13, y: 3, width: 8, height: 8, rx: 2 }],
['rect', { x: 3, y: 13, width: 8, height: 8, rx: 2 }],
['rect', { x: 13, y: 13, width: 8, height: 8, rx: 2 }]
],
command: [['path', { d: 'M7 9a2 2 0 110-4 2 2 0 012 2v10a2 2 0 11-2-2h10a2 2 0 11-2 2V7a2 2 0 112 2H7z' }]],
arrowLeft: [['path', { d: 'M15 5l-7 7 7 7' }]],
arrowRight: [['path', { d: 'M9 5l7 7-7 7' }]],
upload: [['path', { d: 'M12 16V4M7 9l5-5 5 5M4 20h16' }]],
download: [['path', { d: 'M12 4v11M7 10l5 5 5-5M4 20h16' }]],
eye: [
['path', { d: 'M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12z' }],
['circle', { cx: 12, cy: 12, r: 2.8 }]
],
snow: [
['path', { d: 'M12 2v20M4 7l16 10M20 7L4 17' }],
['path', { d: 'M9.5 4.5L12 7l2.5-2.5M9.5 19.5L12 17l2.5 2.5M5 10l2.5-1.5L6.5 6M19 14l-2.5 1.5 1 2.5M19 10l-2.5-1.5 1-2.5M5 14l2.5 1.5L6.5 18' }]
]
};
function icon(name, size = 18) {
const svg = document.createElementNS(NS, 'svg');
svg.setAttribute('viewBox', '0 0 24 24');
svg.setAttribute('width', String(size));
svg.setAttribute('height', String(size));
svg.setAttribute('fill', 'none');
svg.setAttribute('stroke', 'currentColor');
svg.setAttribute('stroke-width', '1.9');
svg.setAttribute('stroke-linecap', 'round');
svg.setAttribute('stroke-linejoin', 'round');
svg.setAttribute('aria-hidden', 'true');
const specs = ICON_DEFS[name] || ICON_DEFS.grid;
for (const [tag, attrs] of specs) {
const child = document.createElementNS(NS, tag);
for (const [k, v] of Object.entries(attrs)) {
child.setAttribute(k, String(v));
}
svg.appendChild(child);
}
return svg;
}
Object.defineProperty(__exp, "icon", { enumerable: true, get: () => icon });
Object.defineProperty(__exp, "ICON_DEFS", { enumerable: true, get: () => ICON_DEFS });
});
__def("engines/util.js", function(__req, __exp) {
const global = globalThis;
const U = {};
U.uid = function (prefix) {
var t = Date.now().toString(36);
var r = Math.random().toString(36).slice(2, 10);
return (prefix ? prefix + '_' : '') + t + r;
};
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
if (!U.isValidDateKey(a) || !U.isValidDateKey(b)) return NaN;
var da = U.fromKey(a), db = U.fromKey(b);
return Math.round((db - da) / 86400000);
};
U.dayIndex = function (key) {
return U.fromKey(key).getDay();
};
U.mondayIndex = function (key) {
var d = U.dayIndex(key);
return (d + 6) % 7;
};
U.weekStartKey = function (key, weekStartsMonday) {
var idx = weekStartsMonday ? U.mondayIndex(key) : U.dayIndex(key);
return U.addDays(key, -idx);
};
U.monthMatrix = function (year, month, weekStartsMonday) {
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
var bridge = global.AndroidSave || (global.AndroidBridge && global.AndroidBridge.saveFile ? global.AndroidBridge : null);
if (bridge && typeof bridge.saveFile === 'function' && typeof content === 'string') {
try {
var reply = bridge.saveFile(filename, content, mime);
var parsed = typeof reply === 'string' ? JSON.parse(reply) : reply;
if (parsed && parsed.ok) return { ok: true, where: parsed.where || 'Downloads' };
if (parsed && parsed.ok === false) return { ok: false, where: '', error: parsed.error || '' };
} catch (e) {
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
fr.onerror = function () { finish({ name: f.name, text: '', error: true }); };
fr.readAsText(f);
});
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
U.PALETTE = [
'#e03131',
'#f76707',
'#eab308',
'#2f9e44',
'#0ca678',
'#1098ad',
'#1c7ed6',
'#7048e8',
'#82c91e',
'#38d9a9',
'#4c6ef5',
'#9c36b5',
'#d6336c',
'#a1662f',
'#f783ac',
'#495057'
];
U.colorFor = function (seed) {
if (!seed) return U.PALETTE[0];
return U.PALETTE[parseInt(U.hashString(String(seed)), 36) % U.PALETTE.length];
};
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
U.plural = function (n, one, other) {
var v = Number(n);
if (isNaN(v)) return other;
return Math.abs(v) === 1 ? one : other;
};
U.countOf = function (n, one, other) {
return String(n) + ' ' + U.plural(n, one, other);
};
global.U = U;
Object.defineProperty(__exp, "U", { enumerable: true, get: () => U });
});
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
__def("engines/store.js", function(__req, __exp) {
const { U } = __req("engines/util.js");
const { CALC } = __req("engines/calc.js");
const global = globalThis;
var LS_KEY = 'samsplanner.data.v1';
var LS_META = 'samsplanner.meta.v1';
var LS_SNAP = 'samsplanner.snapshots.v1';
var LS_RESCUE = 'samsplanner.rescue.v1';
var LS_SAFE_A = 'samsplanner.safety.a.v1';
var LS_SAFE_B = 'samsplanner.safety.b.v1';
var lastSafetyWrite = 0;
var LS_LASTBUILD = 'samsplanner.lastBuild.v1';
var SCHEMA = 1;
var APP_ID = 'sams-planner';
var COLLECTIONS = [
'subjects', 'periods', 'timetable', 'homework', 'todos', 'events',
'studySessions', 'flashcards', 'notes', 'attendance', 'countdowns',
'toolLayout', 'habits', 'reading', 'budget', 'vocab', 'plans',
'mistakes', 'essays', 'folio_subject', 'folio_note', 'folio_review'
];
var listeners = [];
var revCounter = 0;
var saveTimer = null;
var meta = { deviceId: '', deviceName: '', rev: 0, cursor: 0, lastBackup: '', lastSync: 0, email: '', syncEnabled: false, syncCode: '', rotationRecoveryV1: false };
var data = null;
var loadState = { status: '', bytes: 0, recovered: '', fromBuild: '', toBuild: '' };
function defaultSettings() {
return {
id: 'global',
lang: 'en',
displayName: '',
greetingStyle: 'editorial',
greetingFont: 'palatino',
greetingSize: 38,
greetingAlign: 'left',
greetingPhrases: [],
theme: 'dark',
uiMode: 'auto',
weekStartMonday: true,
cutoff: global.CALC ? global.CALC.CUTOFF_DEFAULT : '2026-10-08',
method: 'mean',
examMethod: 'points',
showWeighted: true,
reminders: true,
leadDays: 1,
rotation: false,
rotationBase: global.CALC && global.CALC.rotationBaseDefault ? global.CALC.rotationBaseDefault() : '2026-08-31',
showWeekends: true,
defaultEstimate: 30,
pomodoroFocus: 25,
pomodoroBreak: 5,
pomodoroLong: 15,
pomodoroAuto: false,
weights: { test: 15, homework: 10, project: 0, daily: 5, mid: 30, final: 40 },
dailyScore: 100,
gpaLevels: {},
gpaModel: null,
e67: { active: false, buttonHidden: false },
avgMode: 'number',
letterValue: { mode: 'ask', custom: null },
accent: { preset: 'cobalt', hex: '#2447f0', hex2: '#6f4ff2', hex2Manual: false, mode: 'solid', surface: 'glass', nav: 'float', glass: 'clear', blur: 18, opacity: 28, saturation: 160, radius: 26 },
art: { backdrop: { preset: 'prismrain', dim: 0.22 }, banner: { preset: 'horizon' } },
created: new Date().toISOString()
};
}
var PERIODS = [
['08:30', '09:30'], ['09:40', '10:20'], ['10:30', '11:10'], ['11:20', '12:05'],
['13:15', '14:10'], ['14:20', '15:00'], ['15:10', '15:50']
];
function periodCredits(index) {
return (index === 1 || index === 5) ? 1.5 : 1;
}
function defaultPeriods() {
return PERIODS.map(function (t, i) {
var idx = i + 1;
return { id: 'p' + idx, index: idx, start: t[0], end: t[1], label: '', credits: periodCredits(idx) };
});
}
function emptyData() {
return {
settings: defaultSettings(),
_tombstones: [],
subjects: [],
periods: defaultPeriods(),
timetable: [],
homework: [],
todos: [],
events: [],
studySessions: [],
flashcards: [],
notes: [],
attendance: [],
countdowns: [],
toolLayout: [],
habits: [],
reading: [],
budget: [],
vocab: [],
plans: [],
mistakes: [],
essays: [],
folio_subject: [],
folio_note: [],
folio_review: []
};
}
function loadMeta() {
try {
var raw = localStorage.getItem(LS_META);
if (raw) {
var m = JSON.parse(raw);
Object.keys(meta).forEach(function (k) { if (m[k] !== undefined) meta[k] = m[k]; });
}
} catch (e) {  }
if (!meta.deviceId) {
meta.deviceId = global.U.uid('dev');
}
if (!meta.deviceName || looksLikeOldName(meta.deviceName)) {
meta.deviceName = guessDeviceName();
}
revCounter = Number(meta.rev) || 0;
}
function looksLikeOldName(name) {
var n = String(name || '').trim();
if (!n) return true;
if (/^(sam|sams? planner|s-planner)$/i.test(n)) return true;
if (/^sam['\u2019]s?\s/i.test(n)) return true;
return false;
}
function guessDeviceName() {
var ua = (typeof navigator !== 'undefined' && navigator.userAgent) || '';
var t = global.T || function (k) { return k; };
if (/iPad|Tablet|PlayBook|Silk|(Android(?!.*Mobile))/i.test(ua)) return t('dev_default_tablet');
if (/iPhone|iPod|Android|Mobile|Windows Phone|IEMobile|BlackBerry/i.test(ua)) return t('dev_default_phone');
if (/Windows|Macintosh|Mac OS X|Linux|CrOS|X11/i.test(ua)) return t('dev_default_computer');
return t('dev_default_device');
}
function persistMeta() {
meta.rev = revCounter;
try { localStorage.setItem(LS_META, JSON.stringify(meta)); } catch (e) {}
}
var migration = { records: 0, fields: 0, categories: 0, scores: 0, weights: false };
var CATEGORY_ALIAS = {
quiz: 'test', quizzes: 'test', icta: 'test', assessment: 'test',
midterm: 'exam', final: 'exam', mid: 'exam', finals: 'exam',
exam: 'exam', test: 'test', homework: 'homework', project: 'project',
hw: 'homework', assignment: 'homework', coursework: 'homework'
};
var FIELD_ALIAS = {
title: ['name', 'text', 'label'],
dueDate: ['due', 'deadline', 'dueOn'],
assignedDate: ['assigned', 'assignedOn', 'givenDate'],
completedAt: ['doneAt', 'finishedAt', 'completed', 'completedOn'],
subjectId: ['subject', 'subject_id'],
notes: ['note', 'description', 'desc'],
estimate: ['estimateMinutes', 'minutes']
};
function adopt(rec, canonical, aliases, n) {
var have = rec[canonical] !== undefined && rec[canonical] !== null && rec[canonical] !== '';
var changed = false;
for (var i = 0; i < aliases.length; i++) {
var key = aliases[i];
if (rec[key] === undefined) continue;
if (!have) {
var v = rec[key];
if (v !== null && v !== '') { rec[canonical] = v; have = true; n.fields++; }
}
delete rec[key];
changed = true;
}
return changed;
}
var SCORE_VALUE_ALIAS = ['got', 'raw', 'earned', 'mark', 'points'];
var SCORE_MAX_ALIAS = ['out', 'outOf', 'total', 'possible', 'maximum', 'denominator'];
function firstNumber() {
for (var i = 0; i < arguments.length; i++) {
var v = arguments[i];
if (v === undefined || v === null || v === '') continue;
var n = Number(v);
if (!isNaN(n)) return n;
}
return undefined;
}
function migrateScore(h, n) {
var s = h.score;
var recMax = firstNumber(h.max, h.outOf, h.out, h.total, h.possible);
if (s === undefined || s === null || s === '') {
delete h.max; delete h.outOf; delete h.out; delete h.total; delete h.possible;
h.score = null;
return;
}
if (typeof s === 'number' || typeof s === 'string') {
var bare = Number(s);
if (isNaN(bare)) { h.score = null; }
else { h.score = { value: bare, max: (recMax && recMax > 0) ? recMax : 100 }; n.scores++; }
delete h.max; delete h.outOf; delete h.out; delete h.total; delete h.possible;
return;
}
if (typeof s !== 'object') { h.score = null; return; }
var changed = false;
if (s.value === undefined) {
var v = firstNumber.apply(null, SCORE_VALUE_ALIAS.map(function (k) { return s[k]; }));
if (v !== undefined) { s.value = v; changed = true; }
}
if (s.max === undefined) {
var m = firstNumber.apply(null, SCORE_MAX_ALIAS.map(function (k) { return s[k]; }));
if (m === undefined) m = recMax;
if (m !== undefined) { s.max = m; changed = true; }
}
SCORE_VALUE_ALIAS.forEach(function (k) { if (s[k] !== undefined) { delete s[k]; changed = true; } });
SCORE_MAX_ALIAS.forEach(function (k) { if (s[k] !== undefined) { delete s[k]; changed = true; } });
if (typeof s.value === 'string') { s.value = Number(s.value); changed = true; }
if (typeof s.max === 'string') { s.max = Number(s.max); changed = true; }
if (s.value !== undefined && isNaN(Number(s.value))) { s.value = undefined; changed = true; }
if (s.max !== undefined && (isNaN(Number(s.max)) || Number(s.max) <= 0)) { s.max = undefined; changed = true; }
delete h.max; delete h.outOf; delete h.out; delete h.total; delete h.possible;
if (changed) n.scores++;
}
function dedupeSubjects(d) {
return 0;
}
function normalizeSettings(st, mig) {
var def = defaultSettings();
mig = mig || { fields: 0, weights: false };
if (st.cutoff === undefined) {
var legacyCut = st.cutoffDate || st.startFrom;
if (legacyCut) { st.cutoff = legacyCut; mig.fields++; }
}
Object.keys(def).forEach(function (k) {
if (st[k] === undefined) st[k] = def[k];
});
var sw = st.weights;
if (!sw || typeof sw !== 'object' || sw.exam !== undefined || sw.mid === undefined) {
st.weights = Object.assign({}, def.weights);
if (sw) mig.weights = true;
} else {
var merged = {};
Object.keys(def.weights).forEach(function (k) {
merged[k] = (typeof sw[k] === 'number') ? sw[k] : def.weights[k];
});
st.weights = merged;
}
if (typeof st.dailyScore !== 'number') st.dailyScore = def.dailyScore;
if (st.examMethod !== 'points' && st.examMethod !== 'midpoint') st.examMethod = def.examMethod;
if (!st.gpaLevels || typeof st.gpaLevels !== 'object') st.gpaLevels = {};
if (global.SHSIDGPA) st.gpaModel = global.SHSIDGPA.sanitizeState(st.gpaModel);
var oldE67 = st.e67;
st.e67 = {
active: !!(oldE67 && oldE67.active),
buttonHidden: !!(oldE67 && oldE67.buttonHidden)
};
var DAY = /^\d{4}-\d{2}-\d{2}$/;
if (!isFinite(st.dailyScore)) st.dailyScore = def.dailyScore;
st.dailyScore = Math.min(100, Math.max(0, st.dailyScore));
if (typeof st.rotationBase !== 'string' || !DAY.test(st.rotationBase)) st.rotationBase = def.rotationBase;
if (st.cutoff === null) st.cutoff = '';
if (st.cutoff !== '' && (typeof st.cutoff !== 'string' || !DAY.test(st.cutoff))) st.cutoff = def.cutoff;
if (st.lang !== 'en' && st.lang !== 'zh') st.lang = def.lang;
if (st.avgMode !== 'letter') st.avgMode = 'number';
var lv = st.letterValue;
var lvMode = lv && typeof lv === 'object' ? lv.mode : (typeof lv === 'string' ? lv : 'ask');
if (['ask', 'mid', 'lo', 'hi', 'custom'].indexOf(lvMode) < 0) lvMode = 'ask';
st.letterValue = {
mode: lvMode,
custom: lv && typeof lv === 'object' && lv.custom !== null && lv.custom !== '' && !isNaN(Number(lv.custom)) ? Number(lv.custom) : null
};
return st;
}
var TODO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
var TODO_PRIORITY = { high: 'high', normal: 'normal', low: 'low', ui: 'high', i: 'high', u: 'low' };
var TODO_TEXT_MAX = 500;
function todoText(v) {
var s = typeof v === 'string' ? v : (v === undefined || v === null ? '' : String(v));
return s.length > TODO_TEXT_MAX ? s.slice(0, TODO_TEXT_MAX) : s;
}
function todoDate(v) {
if (typeof v !== 'string' || !v) return '';
if (TODO_DATE_RE.test(v)) return v;
return TODO_DATE_RE.test(v.slice(0, 10)) ? v.slice(0, 10) : '';
}
function normalizeTodo(t) {
if (!t || typeof t !== 'object') return t;
t.title = todoText(t.title);
t.done = !!t.done;
t.completedAt = todoDate(t.completedAt);
t.priority = TODO_PRIORITY[String(t.priority || '').toLowerCase()] || 'normal';
t.dueDate = todoDate(t.dueDate);
t.subjectId = typeof t.subjectId === 'string' ? t.subjectId : '';
t.notes = typeof t.notes === 'string' ? t.notes : '';
t.pinned = !!t.pinned;
t.subtasks = (Array.isArray(t.subtasks) ? t.subtasks : []).filter(function (st) {
return st && typeof st === 'object' && !Array.isArray(st) && typeof st.text === 'string' && st.text.trim();
}).map(function (st) {
return {
id: typeof st.id === 'string' && st.id ? st.id : (global.U && global.U.uid ? global.U.uid('st') : 'st' + Math.random().toString(36).slice(2)),
text: todoText(st.text),
done: !!st.done
};
});
return t;
}
function normalize() {
var d = data;
if (!d.settings || typeof d.settings !== 'object' || Array.isArray(d.settings)) d.settings = defaultSettings();
migration = { records: 0, fields: 0, categories: 0, scores: 0, weights: false };
normalizeSettings(d.settings, migration);
COLLECTIONS.forEach(function (c) {
if (!Array.isArray(d[c])) d[c] = [];
else d[c] = d[c].filter(function (r) { return r && typeof r === 'object' && !Array.isArray(r); });
});
var TFn = global.T || function (k) { return k; };
var unnamedKey = TFn('subject_unnamed');
d.subjects = d.subjects.filter(function (s) {
if (!s) return false;
if (String(s.name || '').trim() || String(s.nameZh || '').trim() || String(s.title || '').trim()) return true;
var used = d.homework.some(function (h) { return h && h.subjectId === s.id; }) ||
d.timetable.some(function (l) { return l && l.subjectId === s.id; });
if (used) { s.name = unnamedKey; return true; }
return false;
});
if (!Array.isArray(d._tombstones)) d._tombstones = [];
d.timetable.forEach(function (e) {
var w = String(e.week || 'all').trim().toUpperCase();
if (w === 'ODD' || w === '单' || w === '单周') w = 'A';
else if (w === 'EVEN' || w === '双' || w === '双周') w = 'B';
else if (w !== 'A' && w !== 'B') w = 'all';
e.week = w;
});
if (d.timetable.some(function (e) { return e.week === 'A' || e.week === 'B'; })) {
d.settings.rotation = true;
}
if (!Array.isArray(d.periods) || !d.periods.length) d.periods = defaultPeriods();
if (!d.settings._periodsFromPdf) {
var looksDefault = d.periods.length === 8 && d.periods[0] && d.periods[0].start === '08:00' && d.periods[0].end === '08:45';
if (looksDefault) d.periods = defaultPeriods();
d.settings._periodsFromPdf = true;
}
d.periods.forEach(function (p) {
if (typeof p.credits !== 'number' || p.credits <= 0) {
var ps = String(p.start || ''), pe = String(p.end || ''), span = NaN;
if (/^\d{2}:\d{2}$/.test(ps) && /^\d{2}:\d{2}$/.test(pe)) span = (+pe.slice(0, 2) * 60 + +pe.slice(3)) - (+ps.slice(0, 2) * 60 + +ps.slice(3));
p.credits = span > 0 ? Math.max(0.5, Math.round((span / 40) * 2) / 2) : periodCredits(Number(p.index) || 0);
}
});
if (!d.settings._uiMigrated) {
var ac = d.settings.accent || {};
if (ac.surface === 'paper' && (ac.nav === 'classic' || !ac.nav)) {
d.settings.accent = Object.assign({}, ac, { surface: 'glass', nav: 'float', glass: ac.glass || 'frosted' });
}
d.settings._uiMigrated = true;
}
if (!d.settings._uiMigratedV71) {
var a71 = d.settings.accent || {};
var oldDefaultGlass = a71.glass === 'frosted' &&
(a71.blur === undefined || a71.blur === 30) &&
(a71.opacity === undefined || a71.opacity === 70) &&
(a71.saturation === undefined || a71.saturation === 170) &&
(a71.radius === undefined || a71.radius === 24);
if (oldDefaultGlass) {
d.settings.accent = Object.assign({}, a71, { glass: 'clear', blur: 16, opacity: 42, saturation: 150, radius: 24 });
}
if (!d.settings.art || !d.settings.art.backdrop) {
d.settings.art = Object.assign({}, d.settings.art || {}, { backdrop: { preset: 'prismrain', dim: 0.22 } });
}
d.settings._uiMigratedV71 = true;
}
if (!d.settings._uiMigratedV8) {
if (d.settings.greetingStyle === 'script' || d.settings.greetingStyle === 'classic') d.settings.greetingStyle = 'editorial';
if (!d.settings.greetingFont) d.settings.greetingFont = 'palatino';
if (!d.settings.greetingSize) d.settings.greetingSize = 38;
if (!d.settings.greetingAlign) d.settings.greetingAlign = 'left';
var a8 = d.settings.accent || {};
if (a8.glass === 'clear' && a8.opacity === 42 && a8.radius === 24) {
d.settings.accent = Object.assign({}, a8, { blur: 18, opacity: 28, saturation: 160, radius: 26 });
}
d.settings._uiMigratedV8 = true;
}
d.homework.forEach(function (h) {
var touched = false;
Object.keys(FIELD_ALIAS).forEach(function (canon) {
if (adopt(h, canon, FIELD_ALIAS[canon], migration)) touched = true;
});
if (h.term === undefined) adopt(h, 'term', ['examTerm', 'examPeriod', 'bucket'], migration);
if (!Array.isArray(h.tags)) h.tags = [];
if (!Array.isArray(h.labels)) h.labels = [];
if (!Array.isArray(h.subtasks)) h.subtasks = [];
if (!h.status) h.status = 'todo';
if (h.status === 'finished') { h.status = 'done'; touched = true; }
if (!h.priority) h.priority = 'normal';
var canon = CATEGORY_ALIAS[String(h.category || '').toLowerCase().trim()];
if (canon && canon !== h.category) { h.category = canon; migration.categories++; touched = true; }
else if (!canon) { h.category = 'homework'; migration.categories++; touched = true; }
migrateScore(h, migration);
if (touched) migration.records++;
});
d.todos.forEach(normalizeTodo);
d.events.forEach(function (e) {
if (!e.type) e.type = 'event';
adopt(e, 'date', ['day', 'when'], migration);
adopt(e, 'title', ['name', 'text'], migration);
});
d.subjects.forEach(function (s) {
adopt(s, 'name', ['title', 'label'], migration);
adopt(s, 'color', ['colour'], migration);
});
var byName = {};
d.subjects.forEach(function (s) {
if (s && s.id && s.name) byName[String(s.name).toLowerCase()] = s.id;
});
var known = {};
d.subjects.forEach(function (s) { if (s && s.id) known[s.id] = true; });
function resolveSubject(rec) {
if (rec.subjectId && known[rec.subjectId]) return;
if (rec.subjectId && byName[String(rec.subjectId).toLowerCase()]) {
rec.subjectId = byName[String(rec.subjectId).toLowerCase()];
migration.fields++;
return;
}
if (rec.subject && byName[String(rec.subject).toLowerCase()]) {
rec.subjectId = byName[String(rec.subject).toLowerCase()];
migration.fields++;
}
}
d.homework.forEach(resolveSubject);
d.todos.forEach(resolveSubject);
d.timetable.forEach(resolveSubject);
d.events.forEach(resolveSubject);
d.studySessions.forEach(resolveSubject);
return d;
}
function dataHasUserRecords(d) {
if (!d || typeof d !== 'object' || Array.isArray(d)) return false;
for (var i = 0; i < COLLECTIONS.length; i++) {
var c = COLLECTIONS[i];
if (c !== 'periods' && Array.isArray(d[c]) && d[c].length) return true;
}
return false;
}
function readSafetyBackups() {
var out = [];
[LS_SAFE_A, LS_SAFE_B].forEach(function (key) {
try {
var raw = localStorage.getItem(key);
if (!raw) return;
var env = JSON.parse(raw);
if (!env || env.app !== APP_ID || env.kind !== 'sams-planner-safety' ||
!env.data || typeof env.data !== 'object' || Array.isArray(env.data)) return;
out.push({ day: env.at && !isNaN(new Date(env.at)) ? global.U.toKey(new Date(env.at)) : String(env.at || '').slice(0, 10), at: env.at || '',
reason: env.reason || 'safety', build: env.build || '', slot: key, data: env.data });
} catch (e) {  }
});
out.sort(function (a, b) { return String(b.at).localeCompare(String(a.at)); });
return out;
}
function writeSafetyCheckpoint(reason, force) {
if (!data) return null;
var now = Date.now();
if (!force && lastSafetyWrite && now - lastSafetyWrite < 5 * 60 * 1000) return null;
try {
var existing = readSafetyBackups();
if (!dataHasUserRecords(data) && existing.some(function (s) { return dataHasUserRecords(s.data); })) return null;
var slot = existing.length && existing[0].slot === LS_SAFE_A ? LS_SAFE_B : LS_SAFE_A;
var env = {
app: APP_ID, kind: 'sams-planner-safety', schema: SCHEMA,
at: new Date(now).toISOString(), build: String(global.APP_BUILD || ''),
reason: reason || 'autosave', data: global.U.deepClone(data)
};
localStorage.setItem(slot, JSON.stringify(env));
lastSafetyWrite = now;
meta.lastBackup = env.at;
persistMeta();
return env;
} catch (e) { return null; }
}
function load() {
loadMeta();
var build = String(global.APP_BUILD || '');
var lastBuild = '';
try { lastBuild = localStorage.getItem(LS_LASTBUILD) || ''; } catch (e) {}
var raw = null;
try { raw = localStorage.getItem(LS_KEY); } catch (e) {}
var parsed = null;
if (raw) {
try {
var obj = JSON.parse(raw);
if (obj && typeof obj === 'object' && !Array.isArray(obj)) parsed = obj;
} catch (e) { parsed = null; }
}
function snapshotHasUserRecords(sn) {
return !!(sn && dataHasUserRecords(sn.data));
}
var emptyInterruptedUpgrade = !!(raw && parsed && lastBuild !== build &&
!snapshotHasUserRecords({ data: parsed }) &&
!(parsed.settings && parsed.settings._rev) &&
!(Array.isArray(parsed._tombstones) && parsed._tombstones.length));
if (!parsed || emptyInterruptedUpgrade) {
if (raw) {
loadState.status = 'rescued';
loadState.bytes = raw.length;
loadState.rescueRaw = raw;
try { localStorage.setItem(LS_RESCUE, raw); loadState.rescueRaw = null; } catch (e) {
}
}
var snaps = [];
var fallback = null;
try {
snaps = Store.snapshots().concat(Store.safetyBackups());
snaps.sort(function (a, b) { return String(b.at || '').localeCompare(String(a.at || '')); });
} catch (e) {}
for (var si = 0; si < snaps.length; si++) {
if (!snaps[si] || !snaps[si].data || typeof snaps[si].data !== 'object' || Array.isArray(snaps[si].data)) continue;
if (!fallback) fallback = snaps[si];
if (snapshotHasUserRecords(snaps[si])) {
parsed = snaps[si].data;
loadState.status = 'recovered';
loadState.recovered = snaps[si].at || '';
break;
}
}
if (!parsed && raw && fallback) {
parsed = fallback.data;
loadState.status = 'recovered';
loadState.recovered = fallback.at || '';
}
}
data = parsed || emptyData();
loadState.fromBuild = lastBuild;
loadState.toBuild = build;
var hasContent = !!parsed && (function () {
for (var i = 0; i < COLLECTIONS.length; i++) {
if (Array.isArray(parsed[COLLECTIONS[i]]) && parsed[COLLECTIONS[i]].length) return true;
}
return false;
})();
if (hasContent && lastBuild !== build) {
try { Store.snapshot('pre-upgrade'); } catch (e) {}
}
normalize();
var rotationRecovery = { restored: 0 };
if (!loadState.status) rotationRecovery = Store.recoverRotationData();
loadState.rotationRecovered = rotationRecovery.restored || 0;
if (loadState.status === 'recovered') saveNow();
if (build) { try { localStorage.setItem(LS_LASTBUILD, build); } catch (e) {} }
var maxRev = 0;
eachRecord(function (rec) { if (rec._rev && rec._rev > maxRev) maxRev = rec._rev; });
if (data.settings._rev && data.settings._rev > maxRev) maxRev = data.settings._rev;
revCounter = Math.max(revCounter, maxRev);
return data;
}
function trimSnapshotsOnce() {
try {
var raw = localStorage.getItem(LS_SNAP);
var snaps = raw ? JSON.parse(raw) : [];
if (!Array.isArray(snaps) || snaps.length <= 1) return false;
snaps.pop();
localStorage.setItem(LS_SNAP, JSON.stringify(snaps));
return true;
} catch (e) { return false; }
}
function dropOlderSafety() {
try {
var slots = readSafetyBackups();
if (!slots.length) return false;
localStorage.removeItem(slots[slots.length - 1].slot);
return true;
} catch (e) { return false; }
}
var lastFullToast = 0;
function saveNow() {
if (loadState.rescueRaw) {
try { localStorage.setItem(LS_RESCUE, loadState.rescueRaw); loadState.rescueRaw = null; } catch (e) {}
if (loadState.rescueRaw) {
persistMeta();
storageFullToast();
return false;
}
}
var json = JSON.stringify(data);
var droppedSafety = 0;
for (var attempt = 0; attempt < 16; attempt++) {
try {
localStorage.setItem(LS_KEY, json);
persistMeta();
return true;
} catch (e) {
if (loadState.status === 'rescued' || !trimSnapshotsOnce()) {
if (loadState.status !== 'rescued' && droppedSafety < 2 && dropOlderSafety()) { droppedSafety++; continue; }
break;
}
}
}
storageFullToast();
return false;
}
function storageFullToast() {
var now = Date.now();
if (now - lastFullToast < 30000) return;
if (!(global.UI && global.UI.toast && typeof document !== 'undefined' && typeof document.getElementById === 'function' && document.getElementById('toastRoot'))) return;
lastFullToast = now;
var msg = global.I18N && global.I18N.t ? global.I18N.t('storage_full') : 'Storage is full. Changes are not being saved.';
global.UI.toast(msg, 'error', global.App && global.App.go ? {
label: global.I18N && global.I18N.t ? global.I18N.t('storage_full_fix') : 'Open Data',
onClick: function () { try { global.App.go('settings'); } catch (e) {} }
} : undefined);
}
var scheduleSave = global.U.debounce(function () { saveNow(); }, 220);
function nextRev() {
revCounter = Math.max(revCounter + 1, Date.now() * 1000);
return revCounter;
}
function stamp(rec, opts) {
opts = opts || {};
rec._rev = nextRev();
rec._upd = new Date().toISOString();
rec._dev = meta.deviceId;
rec._dirty = true;
if (opts.deleted) rec._del = true;
persistMeta();
return rec;
}
function eachRecord(fn) {
COLLECTIONS.forEach(function (c) {
var arr = data[c];
if (!Array.isArray(arr)) return;
arr.forEach(function (r) { fn(r, c); });
});
if (data.settings) fn(data.settings, 'settings');
}
function emit(evt) {
listeners.forEach(function (fn) {
try { fn(evt); } catch (e) { console.error(e); }
});
}
const Store = {};
Store.COLLECTIONS = COLLECTIONS;
Store.APP_ID = APP_ID;
Store.normalizeSettings = normalizeSettings;
Store.SCHEMA = SCHEMA;
Store.lastMigration = function () {
return {
records: migration.records,
fields: migration.fields,
categories: migration.categories,
scores: migration.scores,
weights: migration.weights,
total: migration.records + migration.fields + migration.categories + migration.scores + (migration.weights ? 1 : 0)
};
};
function revOf(rec) { return rec && Number(rec._rev) || 0; }
function markReplaced() {
if (data) data._replaced = Math.max(Date.now(), (Number(data._replaced) || 0) + 1);
}
function wins(a, b) {
var ra = revOf(a), rb = revOf(b);
if (ra !== rb) return ra > rb;
return JSON.stringify(a) > JSON.stringify(b);
}
function mergeOtherTab(raw) {
if (!data || !raw) return false;
var incoming = null;
try { incoming = JSON.parse(raw); } catch (e) { return false; }
if (!incoming || typeof incoming !== 'object' || Array.isArray(incoming)) return false;
var theirGen = Number(incoming._replaced) || 0, ourGen = Number(data._replaced) || 0;
if (theirGen > ourGen) {
data = incoming;
normalize();
eachRecord(function (rec) { if (revOf(rec) > revCounter) revCounter = revOf(rec); });
emit({ type: 'remote', reason: 'other-tab' });
return true;
}
if (ourGen > theirGen) { scheduleSave(); return true; }
var tombs = Array.isArray(incoming._tombstones) ? incoming._tombstones : [];
var tombIndex = {};
tombs.forEach(function (t, i) { if (t && t.collection && t.id) tombIndex[t.collection + '\u0000' + t.id] = i; });
(Array.isArray(data._tombstones) ? data._tombstones : []).forEach(function (t) {
if (!t || !t.collection || !t.id) return;
var k = t.collection + '\u0000' + t.id;
if (tombIndex[k] === undefined) { tombIndex[k] = tombs.length; tombs.push(t); }
else if (revOf(t) > revOf(tombs[tombIndex[k]])) tombs[tombIndex[k]] = t;
});
incoming._tombstones = tombs;
COLLECTIONS.forEach(function (c) {
var arr = Array.isArray(incoming[c]) ? incoming[c] : [];
var byId = {};
arr.forEach(function (r, i) { if (r && r.id !== undefined) byId[r.id] = i; });
(Array.isArray(data[c]) ? data[c] : []).forEach(function (r) {
if (!r || r.id === undefined) return;
var i = byId[r.id];
if (i === undefined) { byId[r.id] = arr.length; arr.push(r); }
else if (wins(r, arr[i])) arr[i] = r;
});
incoming[c] = arr.filter(function (r) {
var ti = r ? tombIndex[c + '\u0000' + r.id] : undefined;
return ti === undefined || revOf(tombs[ti]) < revOf(r);
});
});
if (data.settings && (!incoming.settings || wins(data.settings, incoming.settings))) {
incoming.settings = data.settings;
}
var localNewer = JSON.stringify(incoming) !== raw;
data = incoming;
normalize();
eachRecord(function (rec) { if (revOf(rec) > revCounter) revCounter = revOf(rec); });
tombs.forEach(function (t) { if (revOf(t) > revCounter) revCounter = revOf(t); });
if (localNewer) scheduleSave();
emit({ type: 'remote', reason: 'other-tab' });
return true;
}
Store._mergeOtherTab = mergeOtherTab;
var tabListener = false;
function listenToOtherTabs() {
if (tabListener || !global.addEventListener) return;
tabListener = true;
global.addEventListener('storage', function (e) {
if (!e) return;
if (e.key === LS_KEY && e.newValue) {
try { mergeOtherTab(e.newValue); } catch (err) { console.error(err); }
} else if (e.key === LS_META && e.newValue) {
try {
var m = JSON.parse(e.newValue);
if (m && Number(m.rev) > revCounter) revCounter = Number(m.rev);
} catch (err) {  }
}
});
}
Store.init = function () {
load();
listenToOtherTabs();
return Store;
};
Store.dataHealth = function () {
var counts = {};
COLLECTIONS.forEach(function (c) {
counts[c] = Array.isArray(data[c]) ? data[c].length : 0;
});
var total = countRecords();
var bytes = 0;
try { bytes = (localStorage.getItem(LS_KEY) || '').length; } catch (e) {}
var rescue = null;
try {
var r = localStorage.getItem(LS_RESCUE);
if (r) rescue = r.length;
} catch (e) {}
return {
status: loadState.status || 'ok',
rescuedBytes: loadState.bytes,
recoveredFrom: loadState.recovered,
rotationRecovered: loadState.rotationRecovered || 0,
rescueBytes: rescue,
fromBuild: loadState.fromBuild,
toBuild: loadState.toBuild,
upgraded: !!loadState.fromBuild && loadState.fromBuild !== loadState.toBuild,
records: total,
counts: counts,
bytes: bytes,
snapshots: Store.snapshots().length,
safetyCopies: Store.safetyBackups().length,
lastBackup: meta.lastBackup || ''
};
};
Store.clearRescue = function () {
try { localStorage.removeItem(LS_RESCUE); } catch (e) {}
loadState.rescueRaw = null;
loadState.status = '';
loadState.bytes = 0;
};
Store.storageStatus = function () {
var k = 'samsplanner.probe.v1';
try {
var ls = global.localStorage;
ls.setItem(k, '1');
var back = ls.getItem(k);
ls.removeItem(k);
return back === '1' ? 'ok' : 'blocked';
} catch (e) {
var n = String(e && (e.name || e.code) || '');
return /quota|22|1014/i.test(n) ? 'full' : 'blocked';
}
};
Store.raw = function () { return data; };
Store.settings = function () { return data.settings; };
Store.meta = function () { return meta; };
Store.deviceId = function () { return meta.deviceId; };
Store.all = function (collection) {
var arr = data[collection];
return Array.isArray(arr) ? arr : [];
};
Store.get = function (collection, id) {
var arr = Store.all(collection);
for (var i = 0; i < arr.length; i++) if (arr[i].id === id) return arr[i];
return null;
};
Store.find = function (collection, fn) {
return Store.all(collection).filter(fn);
};
function normSubjectLabel(value) {
var text = String(value || '').trim();
try { if (text.normalize) text = text.normalize('NFKC'); } catch (e) {}
return text.replace(/\s+/g, ' ').toLowerCase();
}
function subjectLabels(subject) {
return [subject && subject.name, subject && subject.nameZh]
.map(normSubjectLabel).filter(Boolean);
}
function sameSubjectIdentity(a, b) {
if (!a || !b || a.mergedInto || b.mergedInto) return false;
var aa = subjectLabels(a), bb = subjectLabels(b);
var sameName = aa.some(function (label) { return bb.indexOf(label) >= 0; });
if (!sameName) return false;
return normSubjectLabel(a.code) === normSubjectLabel(b.code);
}
Store.findSubjectDuplicates = function (candidate, excludeId, includeArchived) {
return Store.all('subjects').filter(function (subject) {
if (!subject || subject.id === excludeId || subject.mergedInto) return false;
if (!includeArchived && subject.archived) return false;
return sameSubjectIdentity(candidate, subject);
});
};
Store.findSubjectDuplicate = function (candidate, excludeId) {
return Store.findSubjectDuplicates(candidate, excludeId, false)[0] || null;
};
Store.addSubject = function (subject) {
if (!subject || typeof subject !== 'object') return { ok: false, reason: 'invalid' };
var sameId = subject.id && Store.get('subjects', subject.id);
if (sameId) return { ok: false, subject: sameId, duplicate: true, reason: 'id-exists' };
var duplicate = Store.findSubjectDuplicate(subject, subject && subject.id);
if (duplicate) return { ok: false, subject: duplicate, duplicate: true, reason: 'same-name-and-code' };
return { ok: true, subject: Store.add('subjects', subject) };
};
Store.subjectReferenceCount = function (id) {
var count = 0;
COLLECTIONS.forEach(function (collection) {
if (collection === 'subjects' || collection === 'folio_subject' || collection === 'folio_note') return;
Store.all(collection).forEach(function (rec) { if (rec && rec.subjectId === id) count++; });
});
Store.all('folio_note').forEach(function (note) { if (note && note.subjectId === 'ps_' + id) count++; });
return count;
};
Store.moveSubjectReferences = function (sourceId, targetId) {
if (!sourceId || !targetId || sourceId === targetId) return { refs: 0, folioNotes: 0 };
var changed = { refs: 0, folioNotes: 0 };
COLLECTIONS.forEach(function (collection) {
if (collection === 'subjects' || collection === 'folio_subject' || collection === 'folio_note') return;
Store.all(collection).slice().forEach(function (rec) {
if (rec && rec.subjectId === sourceId) {
Store.patch(collection, rec.id, { subjectId: targetId });
changed.refs++;
}
});
});
var folioFrom = 'ps_' + sourceId, folioTo = 'ps_' + targetId;
Store.all('folio_note').slice().forEach(function (note) {
if (note && (note.subjectId === folioFrom || note.subjectId === sourceId)) {
Store.patch('folio_note', note.id, { subjectId: folioTo });
changed.folioNotes++;
}
});
return changed;
};
Store.mergeSubjects = function (sourceId, targetId) {
if (!sourceId || !targetId || sourceId === targetId) return { ok: false, reason: 'invalid' };
var source = Store.get('subjects', sourceId), target = Store.get('subjects', targetId);
if (!source || !target) return { ok: false, reason: 'missing' };
if (!sameSubjectIdentity(source, target)) return { ok: false, reason: 'identity-mismatch' };
var sourceInfo = { teacher: source.teacher || '', room: source.room || '' };
var sourceLessonIds = Store.all('timetable').filter(function (lesson) {
return lesson && lesson.subjectId === sourceId;
}).map(function (lesson) { return lesson.id; });
var fields = {};
['name', 'nameZh', 'code', 'teacher', 'room', 'color', 'credits', 'art', 'artFocus'].forEach(function (key) {
var sv = source[key], tv = target[key];
var sourceHas = sv !== undefined && sv !== null && sv !== '';
var targetHas = tv !== undefined && tv !== null && tv !== '';
if (sourceHas && (!targetHas || (source._rev || 0) > (target._rev || 0))) fields[key] = global.U.deepClone(sv);
});
if (Object.keys(fields).length) Store.patch('subjects', targetId, fields);
var changed = Store.moveSubjectReferences(sourceId, targetId);
var mergedSubject = Store.get('subjects', targetId);
sourceLessonIds.forEach(function (lessonId) {
var lesson = Store.get('timetable', lessonId);
if (!lesson || !mergedSubject) return;
var lessonPatch = {};
['teacher', 'room'].forEach(function (key) {
var current = String(lesson[key] || '').trim();
var previous = String(sourceInfo[key] || '').trim();
var next = String(mergedSubject[key] || '').trim();
if (current !== next && (current === '' || current === previous)) lessonPatch[key] = next;
});
if (Object.keys(lessonPatch).length) Store.patch('timetable', lessonId, lessonPatch);
});
var folioFrom = 'ps_' + sourceId, folioTo = 'ps_' + targetId;
var fs = Store.get('folio_subject', folioFrom), ft = Store.get('folio_subject', folioTo);
if (fs && ft) {
var targetMirrorPatch = { plannerId: targetId, owner: 'planner' };
if (!ft.name && fs.name) targetMirrorPatch.name = fs.name;
Store.patch('folio_subject', folioTo, targetMirrorPatch);
Store.remove('folio_subject', folioFrom);
} else if (fs) {
var moved = global.U.deepClone(fs);
moved.id = folioTo;
moved.plannerId = targetId;
moved.owner = 'planner';
Store.add('folio_subject', moved);
Store.remove('folio_subject', folioFrom);
}
Store.remove('subjects', sourceId);
var redirectTombstone = findTombstone('subjects', sourceId);
if (redirectTombstone) {
redirectTombstone.mergedInto = targetId;
redirectTombstone._dirty = true;
scheduleSave();
}
emit({ type: 'folio-subject-ownership', subjectId: targetId });
return { ok: true, target: Store.get('subjects', targetId), refs: changed.refs, folioNotes: changed.folioNotes };
};
Store.reconcileSubject = function (id) {
var subject = Store.get('subjects', id);
if (!subject || subject.archived) return [];
return Store.findSubjectDuplicates(subject, id, false);
};
Store.deleteSubject = function (id) {
var subject = Store.get('subjects', id);
if (!subject) return null;
var detached = 0;
COLLECTIONS.forEach(function (collection) {
if (collection === 'subjects' || collection === 'folio_subject' || collection === 'folio_note') return;
Store.all(collection).slice().forEach(function (rec) {
if (rec && rec.subjectId === id) {
Store.patch(collection, rec.id, { subjectId: '' });
detached++;
}
});
});
var folioId = 'ps_' + id;
var mirror = Store.get('folio_subject', folioId);
Store.all('folio_note').slice().forEach(function (note) {
if (note && !note._del && note.subjectId === id) {
Store.patch('folio_note', note.id, { subjectId: folioId });
}
});
var hasFolioNotes = Store.all('folio_note').some(function (note) {
return note && note.subjectId === folioId && !note._del;
});
if (mirror) {
Store.patch('folio_subject', mirror.id, { plannerId: '', owner: 'notes' });
} else if (hasFolioNotes) {
Store.add('folio_subject', {
id: folioId, name: subject.name || subject.nameZh || 'Subject',
color: subject.color || '#2447f0', plannerId: '', owner: 'notes',
notesHidden: false, created: Date.now(), updated: Date.now()
});
}
Store.remove('subjects', id);
emit({ type: 'folio-subject-ownership', subjectId: id });
return { subject: subject, detached: detached };
};
Store.add = function (collection, obj) {
if (!obj.id) obj.id = global.U.uid(collection.slice(0, 3));
if (collection === 'subjects') {
var byId = Store.get('subjects', obj.id);
if (byId) return byId;
}
if (obj.subjectId) obj.subjectId = normalizeSubjectReference(collection, obj.subjectId);
clearTombstone(collection, obj.id);
stamp(obj);
if (!Array.isArray(data[collection])) data[collection] = [];
data[collection].push(obj);
scheduleSave();
emit({ type: 'change', collection: collection, id: obj.id, op: 'add', record: obj });
return obj;
};
function clearTombstone(collection, id) {
if (!Array.isArray(data._tombstones) || !data._tombstones.length) return;
data._tombstones = data._tombstones.filter(function (t) {
return !(t.collection === collection && t.id === id);
});
}
Store.put = function (collection, obj) {
var arr = Store.all(collection);
for (var i = 0; i < arr.length; i++) {
if (arr[i].id === obj.id) {
var merged = obj;
if (merged._rev === undefined) merged._rev = arr[i]._rev;
if (merged._del === undefined) merged._del = arr[i]._del;
stamp(merged);
arr[i] = merged;
scheduleSave();
emit({ type: 'change', collection: collection, id: merged.id, op: 'put', record: merged });
return merged;
}
}
return Store.add(collection, obj);
};
Store.patch = function (collection, id, patch) {
var rec = Store.get(collection, id);
if (!rec) return null;
if (Object.prototype.hasOwnProperty.call(patch, 'subjectId') && patch.subjectId) {
patch = Object.assign({}, patch, { subjectId: normalizeSubjectReference(collection, patch.subjectId) });
}
Object.keys(patch).forEach(function (k) { rec[k] = patch[k]; });
stamp(rec);
scheduleSave();
emit({ type: 'change', collection: collection, id: id, op: 'patch', record: rec });
return rec;
};
Store.remove = function (collection, id) {
var arr = Store.all(collection);
for (var i = 0; i < arr.length; i++) {
if (arr[i].id === id) {
var rec = arr[i];
rec._del = true;
stamp(rec, { deleted: true });
arr.splice(i, 1);
recordTombstone(collection, id, rec._rev);
scheduleSave();
emit({ type: 'change', collection: collection, id: id, op: 'remove', record: rec });
return rec;
}
}
return null;
};
var TOMBSTONE_LIMIT = 1500;
function recordTombstone(collection, id, rev) {
if (!Array.isArray(data._tombstones)) data._tombstones = [];
var existing = null;
for (var i = 0; i < data._tombstones.length; i++) {
if (data._tombstones[i].collection === collection && data._tombstones[i].id === id) { existing = data._tombstones[i]; break; }
}
if (existing) {
if ((rev || 0) >= (existing._rev || 0)) {
existing._rev = rev || nextRev();
existing._upd = new Date().toISOString();
existing._dev = meta.deviceId;
existing._dirty = true;
}
return existing;
}
var t = {
collection: collection,
id: id,
_rev: rev || nextRev(),
_upd: new Date().toISOString(),
_dev: meta.deviceId,
_del: true,
_dirty: true
};
data._tombstones.push(t);
if (data._tombstones.length > TOMBSTONE_LIMIT) pruneTombstones();
return t;
}
function pruneTombstones() {
var list = data._tombstones;
var excess = list.length - TOMBSTONE_LIMIT;
if (excess <= 0) return;
list = list.filter(function (x) {
if (excess > 0 && !x._dirty) { excess--; return false; }
return true;
});
if (list.length > TOMBSTONE_LIMIT * 2) list = list.slice(-TOMBSTONE_LIMIT * 2);
data._tombstones = list;
}
Store.recordTombstone = recordTombstone;
Store.tombstones = function () {
return Array.isArray(data._tombstones) ? data._tombstones.slice() : [];
};
function findTombstone(collection, id) {
if (!Array.isArray(data._tombstones)) return null;
for (var i = 0; i < data._tombstones.length; i++) {
var t = data._tombstones[i];
if (t.collection === collection && t.id === id) return t;
}
return null;
}
Store.resolveSubjectId = function (id) {
var current = String(id || ''), seen = {};
for (var hops = 0; hops < 24; hops++) {
if (!current || seen[current]) break;
seen[current] = true;
var redirect = findTombstone('subjects', current);
if (!redirect || !redirect.mergedInto) break;
current = String(redirect.mergedInto);
}
return current;
};
function normalizeSubjectReference(collection, id) {
if (!id || collection === 'subjects' || collection === 'folio_subject') return id;
if (collection === 'folio_note' && String(id).indexOf('ps_') === 0) {
return 'ps_' + Store.resolveSubjectId(String(id).slice(3));
}
return Store.resolveSubjectId(id);
}
Store.setSettings = function (patch) {
Object.keys(patch).forEach(function (k) { data.settings[k] = patch[k]; });
stamp(data.settings);
saveNow();
emit({ type: 'settings', settings: data.settings });
return data.settings;
};
Store.records = function () {
var out = [];
eachRecord(function (r, c) {
out.push({ collection: c, id: r.id || 'global', record: r });
});
(Array.isArray(data._tombstones) ? data._tombstones : []).forEach(function (t) {
out.push({ collection: t.collection, id: t.id, record: t, tombstone: true });
});
return out;
};
Store.dirty = function () {
return Store.records().filter(function (e) { return e.record._dirty; });
};
Store.markClean = function (collection, id, rev) {
var rec = collection === 'settings' ? data.settings : Store.get(collection, id);
if (!rec) rec = findTombstone(collection, id);
if (!rec) return;
if (rev === undefined || (rec._rev || 0) === (rev || 0)) rec._dirty = false;
scheduleSave();
};
Store.markDirty = function (collection, id, opts) {
var rec = collection === 'settings' ? data.settings : Store.get(collection, id);
if (!rec) rec = findTombstone(collection, id);
if (!rec) return null;
if (opts && opts.preserveRevision) rec._dirty = true;
else stamp(rec);
scheduleSave();
return rec;
};
Store.markDirtySettings = function () { return Store.markDirty('settings', 'global'); };
var DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
function safeArtSrc(src) {
if (typeof src !== 'string' || !src) return true;
if (/["'\\\s()<>]/.test(src)) return false;
return /^data:image\//i.test(src) || /^blob:/i.test(src);
}
function sanitizeRecord(collection, rec) {
if (!rec || typeof rec !== 'object') return rec;
if (rec.dueDate !== undefined && rec.dueDate !== null && rec.dueDate !== '') {
var due = String(rec.dueDate);
if (!DATE_RE.test(due)) rec.dueDate = DATE_RE.test(due.slice(0, 10)) ? due.slice(0, 10) : '';
}
if (collection === 'todos') normalizeTodo(rec);
if (collection === 'homework') {
['tags', 'labels'].forEach(function (k) {
if (Array.isArray(rec[k])) return;
rec[k] = typeof rec[k] === 'string' && rec[k].trim() ? [rec[k].trim()] : [];
});
if (!Array.isArray(rec.subtasks)) rec.subtasks = [];
if (rec.estMinutes !== undefined && rec.estMinutes !== null && rec.estMinutes !== '') {
var est = Number(rec.estMinutes);
rec.estMinutes = isFinite(est) && est > 0 ? est : null;
}
}
if (collection === 'studySessions' && rec.minutes !== undefined) {
var mins = Number(rec.minutes);
rec.minutes = isFinite(mins) && mins > 0 ? mins : 0;
}
if (collection === 'timetable') {
var wk = String(rec.week || 'all').trim().toUpperCase();
if (wk === 'ODD' || wk === '\u5355' || wk === '\u5355\u5468') wk = 'A';
else if (wk === 'EVEN' || wk === '\u53cc' || wk === '\u53cc\u5468') wk = 'B';
else if (wk !== 'A' && wk !== 'B') wk = 'all';
rec.week = wk;
}
if (collection === 'subjects' && rec.art && typeof rec.art === 'object' && !safeArtSrc(rec.art.src)) {
var subArt = Object.assign({}, rec.art);
delete subArt.src;
rec.art = subArt;
}
if (collection === 'settings' && rec.art && typeof rec.art === 'object') {
Object.keys(rec.art).forEach(function (slot) {
var v = rec.art[slot];
if (v && typeof v === 'object' && !safeArtSrc(v.src)) {
var copy = Object.assign({}, v);
delete copy.src;
rec.art[slot] = copy;
}
});
}
return rec;
}
Store.sanitizeRecord = sanitizeRecord;
Store.applyRemote = function (collection, id, record) {
if (!record || typeof record !== 'object' || Array.isArray(record)) return false;
if (!record._del) sanitizeRecord(collection, record);
if (record.subjectId) record.subjectId = normalizeSubjectReference(collection, record.subjectId);
var existing = collection === 'settings' ? data.settings : Store.get(collection, id);
if (record._del) {
var known = findTombstone(collection, id);
var knownRev = known ? (known._rev || 0) : 0;
if (existing && (existing._rev || 0) >= (record._rev || 0)) return false;
if (!existing && knownRev && knownRev >= (record._rev || 0)) return false;
var arr0 = Store.all(collection);
for (var d = 0; d < arr0.length; d++) {
if (arr0[d].id === id) { arr0.splice(d, 1); break; }
}
var t = recordTombstone(collection, id, record._rev);
if (t) {
t._dirty = false; t._upd = record._upd || t._upd; t._dev = record._dev || t._dev;
if (record.mergedInto) t.mergedInto = String(record.mergedInto);
}
if (record._rev && record._rev > revCounter) revCounter = record._rev;
persistMeta();
if (collection === 'subjects' && record.mergedInto) {
var redirectTarget = Store.resolveSubjectId(id);
if (redirectTarget && redirectTarget !== String(id)) Store.moveSubjectReferences(id, redirectTarget);
}
return true;
}
if (existing && (existing._rev || 0) >= (record._rev || 0)) return false;
var tomb = findTombstone(collection, id);
if (tomb && (tomb._rev || 0) >= (record._rev || 0)) return false;
if (collection === 'settings') {
var localUiMode = data.settings && data.settings.uiMode;
data.settings = normalizeSettings(Object.assign(defaultSettings(), record));
if (localUiMode !== undefined) data.settings.uiMode = localUiMode;
} else {
var arr = Store.all(collection);
var idx = -1;
for (var i = 0; i < arr.length; i++) if (arr[i].id === id) { idx = i; break; }
if (idx >= 0) arr[idx] = record;
else arr.push(record);
}
var stale = findTombstone(collection, id);
if (stale) {
data._tombstones = data._tombstones.filter(function (x) { return x !== stale; });
}
if (record._rev && record._rev > revCounter) revCounter = record._rev;
persistMeta();
return true;
};
Store.setCursor = function (v) { meta.cursor = v; persistMeta(); };
Store.cursor = function () { return meta.cursor || 0; };
Store.setMeta = function (patch) {
Object.keys(patch).forEach(function (k) { meta[k] = patch[k]; });
persistMeta();
};
Store.flush = function () {
saveNow();
writeSafetyCheckpoint('autosave', false);
};
Store.on = function (fn) { listeners.push(fn); };
Store.emit = emit;
Store.safetyBackups = readSafetyBackups;
Store.checkpoint = writeSafetyCheckpoint;
Store.snapshot = function (reason) {
if (loadState.status === 'rescued' && !dataHasUserRecords(data)) return null;
try {
var raw = localStorage.getItem(LS_SNAP);
var snaps = raw ? JSON.parse(raw) : [];
if (!Array.isArray(snaps)) snaps = [];
var today = global.U.today();
if ((reason || 'auto') === 'auto' && snaps.length && snaps[0].day === today) {
return writeSafetyCheckpoint('auto', false);
}
if (snaps.length && snaps[0] && snaps[0].data && contentKey(snaps[0].data) === contentKey(data)) {
writeSafetyCheckpoint(reason || 'snapshot', true);
return snaps[0];
}
var fresh = { day: today, at: new Date().toISOString(), reason: reason || 'auto', data: global.U.deepClone(data) };
snaps.unshift(fresh);
snaps = snaps.slice(0, 12);
for (;;) {
try { localStorage.setItem(LS_SNAP, JSON.stringify(snaps)); break; } catch (qe) {
if (snaps.length <= 1) throw qe;
snaps.pop();
}
}
meta.lastBackup = fresh.at;
persistMeta();
writeSafetyCheckpoint(reason || 'snapshot', true);
return fresh;
} catch (e) { return null; }
};
function contentKey(d) {
try {
return JSON.stringify(d, function (k, v) { return k === '_dirty' ? undefined : v; });
} catch (e) { return String(Math.random()); }
}
Store.snapshots = function () {
try {
var raw = localStorage.getItem(LS_SNAP);
var parsed = raw ? JSON.parse(raw) : [];
return Array.isArray(parsed) ? parsed : [];
} catch (e) { return []; }
};
Store.restoreSnapshot = function (at) {
var snaps = Store.snapshots();
for (var i = 0; i < snaps.length; i++) {
if (snaps[i].at === at) {
writeSafetyCheckpoint('pre-restore', true);
data = global.U.deepClone(snaps[i].data);
markReplaced();
normalize();
eachRecord(function (r) { r._dirty = true; r._rev = nextRev(); r._upd = new Date().toISOString(); r._dev = meta.deviceId; });
saveNow();
emit({ type: 'reload', reason: 'restore' });
return true;
}
}
return false;
};
Store.clearSnapshots = function () {
try { localStorage.removeItem(LS_SNAP); } catch (e) {}
};
Store.exportEnvelope = function () {
return {
app: APP_ID,
schema: SCHEMA,
kind: 'sams-planner-backup',
exportedAt: new Date().toISOString(),
device: meta.deviceName,
deviceId: meta.deviceId,
counts: countRecords(),
data: global.U.deepClone(data)
};
};
function countRecords() {
var n = 0;
eachRecord(function () { n++; });
n += (Array.isArray(data._tombstones) ? data._tombstones.length : 0);
return n;
}
Store.countRecords = countRecords;
Store.exportText = function () {
return JSON.stringify(Store.exportEnvelope(), null, 2);
};
Store.validate = function (obj) {
if (!obj || typeof obj !== 'object') return false;
if (obj.app !== APP_ID && obj.kind !== 'sams-planner-backup') return false;
if (!obj.data || typeof obj.data !== 'object') return false;
return true;
};
Store.importEnvelope = function (env, mode) {
mode = mode || 'replace';
if (!Store.validate(env)) return { ok: false, error: 'invalid' };
var incoming = env.data;
var inFile = {};
COLLECTIONS.forEach(function (c) { if (Array.isArray(incoming[c])) inFile[c] = true; });
COLLECTIONS.forEach(function (c) { if (!Array.isArray(incoming[c])) incoming[c] = []; });
if (mode === 'replace') {
var keepDevice = { deviceId: meta.deviceId, deviceName: meta.deviceName };
try { Store.snapshot('pre-import'); } catch (e) {}
var outgoing = [];
COLLECTIONS.forEach(function (c) {
(Array.isArray(data[c]) ? data[c] : []).forEach(function (r) {
if (r && r.id !== undefined && r.id !== null && r.id !== '') outgoing.push({ c: c, id: r.id });
});
});
var previous = data;
try {
data = incoming;
normalize();
eachRecord(function (r, c) { sanitizeRecord(c, r); });
} catch (err) {
data = previous;
return { ok: false, error: 'invalid' };
}
eachRecord(function (r) {
r._rev = nextRev();
r._upd = new Date().toISOString();
r._dev = keepDevice.deviceId;
r._dirty = true;
});
(data._tombstones || []).forEach(function (t) {
t._rev = nextRev();
t._upd = new Date().toISOString();
t._dev = keepDevice.deviceId;
t._dirty = true;
});
outgoing.forEach(function (o) {
if (!inFile[o.c] || Store.get(o.c, o.id)) return;
recordTombstone(o.c, o.id, nextRev());
});
markReplaced();
saveNow();
emit({ type: 'reload', reason: 'import' });
return { ok: true, mode: mode, count: countRecords() };
}
var added = 0, updated = 0;
if (incoming.settings && typeof incoming.settings === 'object' && !Array.isArray(incoming.settings) &&
(!data.settings._rev || (incoming.settings._rev || 0) > (data.settings._rev || 0))) {
var srev = data.settings._rev;
data.settings = incoming.settings;
sanitizeRecord('settings', data.settings);
if (!data.settings._rev || data.settings._rev <= srev) data.settings._rev = nextRev();
data.settings._dirty = true;
data.settings._dev = meta.deviceId;
updated++;
}
normalize();
COLLECTIONS.forEach(function (c) {
incoming[c].forEach(function (rec) {
if (!rec || typeof rec !== 'object' || Array.isArray(rec) || !rec.id) return;
sanitizeRecord(c, rec);
var cur = Store.get(c, rec.id);
if (!cur) {
var gone = findTombstone(c, rec.id);
if (gone && (gone._rev || 0) >= (rec._rev || 0)) return;
if (gone) clearTombstone(c, rec.id);
data[c].push(rec);
rec._dirty = true;
if (!rec._rev) rec._rev = nextRev();
if (rec._rev > revCounter) revCounter = rec._rev;
added++;
} else if ((rec._rev || 0) > (cur._rev || 0)) {
Store.applyRemote(c, rec.id, rec);
var nrec = Store.get(c, rec.id);
if (nrec) { nrec._dirty = true; nrec._dev = meta.deviceId; }
updated++;
}
});
});
(incoming._tombstones || []).forEach(function (t) {
if (!t || !t.collection || !t.id) return;
var cur = findTombstone(t.collection, t.id);
if (!cur || (t._rev || 0) > (cur._rev || 0)) {
var local = Store.get(t.collection, t.id);
if (local) {
var arr = Store.all(t.collection);
for (var i = 0; i < arr.length; i++) if (arr[i].id === t.id) { arr.splice(i, 1); break; }
}
if (cur) {
cur._rev = t._rev || nextRev();
cur._upd = t._upd || new Date().toISOString();
cur._dev = meta.deviceId;
cur._dirty = true;
} else {
var nt = recordTombstone(t.collection, t.id, t._rev);
if (nt) { nt._upd = t._upd || nt._upd; }
}
updated++;
}
});
saveNow();
emit({ type: 'reload', reason: 'merge' });
return { ok: true, mode: mode, added: added, updated: updated, count: countRecords() };
};
Store.wipe = function () {
data = emptyData();
markReplaced();
stamp(data.settings);
saveNow();
emit({ type: 'reload', reason: 'wipe' });
};
Store.subjectById = function (id) {
return id ? Store.get('subjects', id) : null;
};
Store.hasRotationWeeks = function () {
return Store.all('timetable').some(function (e) {
var w = String(e.week || 'all').toUpperCase();
return w === 'A' || w === 'B';
});
};
Store.weekFor = function (dayKey) {
if (!data.settings.rotation && !Store.hasRotationWeeks()) return 'all';
var base = data.settings.rotationBase || '2026-08-31';
var weeks = Math.floor(global.U.diffDays(base, global.U.weekStartKey(dayKey, true)) / 7);
return ((weeks % 2) + 2) % 2 === 0 ? 'A' : 'B';
};
Store.setRotationWeek = function (week, dayKey) {
week = String(week || '').toUpperCase();
if (week !== 'A' && week !== 'B') return Store.weekFor(dayKey || global.U.today());
var start = global.U.weekStartKey(dayKey || global.U.today(), true);
Store.setSettings({
rotation: true,
rotationBase: week === 'A' ? start : global.U.addDays(start, -7)
});
return Store.weekFor(dayKey || global.U.today());
};
Store.recoverRotationData = function () {
if (meta.rotationRecoveryV1 || data.settings._rotationRecoveryV1) return { changed: false, restored: 0 };
var sources = [];
try { sources = Store.snapshots().concat(Store.safetyBackups()); } catch (e) {}
sources.sort(function (a, b) { return String(b.at || '').localeCompare(String(a.at || '')); });
var candidate = null;
for (var i = 0; i < sources.length; i++) {
var rows = sources[i] && sources[i].data && sources[i].data.timetable;
if (Array.isArray(rows) && rows.some(function (r) {
var w = String(r && r.week || '').toUpperCase();
return !r._del && (w === 'A' || w === 'B');
})) { candidate = sources[i]; break; }
}
var restored = 0;
if (candidate) {
candidate.data.timetable.forEach(function (old) {
if (!old || !old.id || old._del) return;
var week = String(old.week || '').toUpperCase();
if (week !== 'A' && week !== 'B') return;
if (findTombstone('timetable', old.id) || Store.get('timetable', old.id)) return;
var conflict = Store.all('timetable').some(function (cur) {
return cur.day === old.day && cur.periodId === old.periodId && String(cur.week || 'all').toUpperCase() === week;
});
if (conflict) return;
var rec = global.U.deepClone(old);
rec.week = week;
delete rec._del;
Store.add('timetable', rec);
restored++;
});
}
var patch = {};
if (Store.hasRotationWeeks() && data.settings.rotation !== true) patch.rotation = true;
if (candidate && candidate.data.settings && candidate.data.settings.rotationBase &&
(!data.settings.rotationBase || data.settings.rotationBase === '2026-08-31') &&
candidate.data.settings.rotationBase !== data.settings.rotationBase) {
patch.rotationBase = candidate.data.settings.rotationBase;
}
if (Object.keys(patch).length) Store.setSettings(patch);
meta.rotationRecoveryV1 = true;
persistMeta();
return { changed: restored > 0 || Object.keys(patch).length > 0, restored: restored };
};
Store.repairTimetable = function () {
function when(r) {
var rev = Number(r && r._rev) || 0;
if (rev) return rev;
var t = Date.parse((r && (r._upd || r.at)) || '');
return isNaN(t) ? 0 : t * 1000;
}
var rows = Store.all('timetable').slice().sort(function (a, b) {
var d = when(b) - when(a);
if (d) return d;
var ia = String(a && a.id || ''), ib = String(b && b.id || '');
return ia < ib ? -1 : (ia > ib ? 1 : 0);
});
var seen = {}, removed = 0;
rows.forEach(function (r) {
var key = String(r.day) + '|' + String(r.periodId) + '|' + String(r.week || 'all').toUpperCase();
if (seen[key]) { Store.remove('timetable', r.id); removed++; return; }
seen[key] = true;
});
return removed;
};
Store.subjectName = function (id) {
var s = Store.subjectById(id);
if (!s) return '';
var lang = data.settings.lang;
return (lang === 'zh' && s.nameZh) ? s.nameZh : s.name;
};
Store.subjectColor = function (id) {
var s = Store.subjectById(id);
return s && s.color ? s.color : '#8a94a6';
};
Store.activeSubjects = function () {
return Store.all('subjects').filter(function (s) { return !s.archived; });
};
Store.homeworkFor = function (dayKey) {
return Store.all('homework').filter(function (h) {
return h.dueDate === dayKey && h.status !== 'done';
});
};
Store.eventsFor = function (dayKey) {
var out = [];
Store.all('events').forEach(function (ev) {
if (ev.repeat && ev.repeat !== 'none' && ev.date && ev.date <= dayKey) {
var step = ev.repeat === 'daily' ? 1 : (ev.repeat === 'weekly' ? 7 : 0);
if (ev.repeat === 'monthly') {
var a = global.U.fromKey(ev.date), b = global.U.fromKey(dayKey);
if (a.getDate() === b.getDate()) out.push(ev);
} else if (step && global.U.diffDays(ev.date, dayKey) % step === 0) {
out.push(ev);
}
} else if (ev.date === dayKey) {
out.push(ev);
} else if (ev.endDate && ev.date <= dayKey && dayKey <= ev.endDate) {
out.push(ev);
}
});
return out;
};
Store.lessonsFor = function (dayKey) {
var dow = global.U.mondayIndex(dayKey);
if (dow > 4 && !data.settings.showWeekends) return [];
var weekType = Store.weekFor(dayKey);
var periodIndex = {};
data.periods.forEach(function (p) { periodIndex[p.id] = p; });
return Store.all('timetable')
.filter(function (e) { return e.day === dow; })
.filter(function (e) {
var w = String(e.week || 'all').toUpperCase();
if (w === 'ALL') return true;
if (weekType === 'all') return false;
return w === String(weekType).toUpperCase();
})
.filter(function (e) {
if (String(e.week || 'all').toUpperCase() !== 'ALL') return true;
if (weekType === 'all') return true;
return !Store.all('timetable').some(function (o) {
return o.day === e.day && o.periodId === e.periodId &&
String(o.week || 'all').toUpperCase() === String(weekType).toUpperCase();
});
})
.sort(function (a, b) {
var pa = periodIndex[a.periodId], pb = periodIndex[b.periodId];
return (pa ? pa.index : 99) - (pb ? pb.index : 99);
})
.map(function (e) {
var p = periodIndex[e.periodId] || {};
return {
entry: e,
period: p,
subjectId: e.subjectId,
subject: Store.subjectById(e.subjectId),
start: p.start,
end: p.end,
room: e.room || (Store.subjectById(e.subjectId) || {}).room || '',
teacher: e.teacher || (Store.subjectById(e.subjectId) || {}).teacher || ''
};
});
};
Store.subjectsToday = function (dayKey) {
var seen = {}, out = [];
Store.lessonsFor(dayKey).forEach(function (l) {
if (!l.subjectId || seen[l.subjectId]) return;
seen[l.subjectId] = 1;
out.push(l.subjectId);
});
return out;
};
Store.syncLessonsWithSubject = function (subjectId, prev, next) {
if (!subjectId || !next) return 0;
prev = prev || {};
var count = 0;
Store.all('timetable').forEach(function (e) {
if (e.subjectId !== subjectId) return;
var patch = {};
['teacher', 'room'].forEach(function (key) {
var nv = String(next[key] || '').trim();
var cur = String(e[key] || '').trim();
var pv = String(prev[key] || '').trim();
if (cur === nv) return;
if (cur === '' || cur === pv) patch[key] = nv;
});
if (Object.keys(patch).length) {
Store.patch('timetable', e.id, patch);
count++;
}
});
return count;
};
Store.applyLessonInfo = function (subjectId, next, scope) {
if (scope !== 'all') return 0;
var subj = Store.subjectById(subjectId);
if (!subj) return 0;
var prev = { teacher: subj.teacher || '', room: subj.room || '' };
Store.patch('subjects', subj.id, {
teacher: String(next.teacher || '').trim(),
room: String(next.room || '').trim()
});
return Store.syncLessonsWithSubject(subjectId, prev, next);
};
Store.dedupeSubjectsNow = function () {
return dedupeSubjects(data);
};
Store.currentPeriod = function () {
var now = global.U.nowTime();
var lessons = Store.lessonsFor(global.U.today());
for (var i = 0; i < lessons.length; i++) {
if (lessons[i].start && lessons[i].end && lessons[i].start <= now && now < lessons[i].end) return lessons[i];
}
return null;
};
Store.nextPeriod = function () {
var now = global.U.nowTime();
var lessons = Store.lessonsFor(global.U.today());
for (var i = 0; i < lessons.length; i++) {
if (lessons[i].start && lessons[i].start > now) return lessons[i];
}
return null;
};
Store.allTags = function () {
var tags = [];
Store.all('homework').forEach(function (h) { (h.tags || []).forEach(function (t) { tags.push(t); }); });
return global.U.uniq(tags).sort();
};
Store.allLabels = function () {
var labels = [];
Store.all('homework').forEach(function (h) { (h.labels || []).forEach(function (t) { labels.push(t); }); });
return global.U.uniq(labels).sort();
};
Store.recentTags = function (n) {
var counts = {};
Store.all('homework').forEach(function (h) {
(h.tags || []).forEach(function (t) { counts[t] = (counts[t] || 0) + 1; });
(h.labels || []).forEach(function (t) { counts[t] = (counts[t] || 0) + 1; });
});
return Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a]; }).slice(0, n || 12);
};
Store.toolState = function (toolId) {
return Store.get('toolLayout', toolId) || null;
};
Store.setToolOrder = function (orderedIds) {
orderedIds.forEach(function (id, i) {
var rec = Store.get('toolLayout', id);
if (rec) {
if (rec.order !== i) Store.patch('toolLayout', id, { order: i });
} else {
Store.add('toolLayout', { id: id, order: i, hidden: false, fav: false });
}
});
};
Store.setToolFlag = function (toolId, key, value) {
var rec = Store.get('toolLayout', toolId);
if (rec) Store.patch('toolLayout', toolId, (function () { var o = {}; o[key] = value; return o; })());
else {
var fresh = { id: toolId, order: 999, hidden: false, fav: false };
fresh[key] = value;
Store.add('toolLayout', fresh);
}
};
Store.orderedTools = function (registry) {
var state = {};
Store.all('toolLayout').forEach(function (r) { state[r.id] = r; });
var list = registry.map(function (t) {
var s = state[t.id];
return {
tool: t,
order: s && s.order !== undefined ? s.order : 999,
hidden: !!(s && s.hidden),
fav: !!(s && s.fav)
};
});
list.sort(function (a, b) {
if (a.fav !== b.fav) return a.fav ? -1 : 1;
if (a.order !== b.order) return a.order - b.order;
return a.tool.id < b.tool.id ? -1 : 1;
});
return list;
};
Store.stats = function () {
var hw = Store.all('homework');
var done = hw.filter(function (h) { return h.status === 'done'; });
var open = hw.filter(function (h) { return h.status !== 'done'; });
var overdue = open.filter(function (h) { return h.dueDate && h.dueDate < global.U.today(); });
var dueToday = open.filter(function (h) { return h.dueDate === global.U.today(); });
var sessions = Store.all('studySessions');
var minutesToday = sessions.filter(function (s) { return (s.date || '') === global.U.today(); })
.reduce(function (a, s) { return a + (s.minutes || 0); }, 0);
var minutesTotal = sessions.reduce(function (a, s) { return a + (s.minutes || 0); }, 0);
return {
open: open.length,
done: done.length,
overdue: overdue.length,
dueToday: dueToday.length,
minutesToday: minutesToday,
minutesTotal: minutesTotal,
sessionsToday: sessions.filter(function (s) { return (s.date || '') === global.U.today(); }).length
};
};
Store.todosFor = function (dayKey) {
return Store.all('todos').filter(function (t) {
return t && !t.done && t.dueDate === dayKey;
});
};
Store.todoStats = function () {
var all = Store.all('todos');
var today = global.U.today();
var open = all.filter(function (t) { return !t.done; });
var done = all.filter(function (t) { return !!t.done; });
var dueToday = open.filter(function (t) { return t.dueDate === today; });
var overdue = open.filter(function (t) { return t.dueDate && t.dueDate < today; });
var high = open.filter(function (t) { return t.priority === 'high'; });
return {
total: all.length,
open: open.length,
done: done.length,
dueToday: dueToday.length,
overdue: overdue.length,
high: high.length
};
};
Store.unifiedTasks = function (filter) {
filter = filter || {};
var includeDone = !!filter.includeDone;
var kindFilter = filter.kind || '';
var subjFilter = filter.subjectId || '';
var dueBefore = filter.dueBefore || '';
var dueAfter = filter.dueAfter || '';
var today = global.U.today();
var defEst = Number(Store.settings().defaultEstimate) || 30;
var priOrder = { ui: 0, i: 1, u: 2, normal: 3, low: 4 };
function toHwPri(p) {
var k = String(p || '').toLowerCase();
if (k === 'ui' || k === 'high' || k === 'urgent') return 'ui';
if (k === 'i' || k === 'u' || k === 'low') return k;
return 'normal';
}
function toTodoPri(p) {
var k = String(p || '').toLowerCase();
if (k === 'ui' || k === 'i' || k === 'u' || k === 'high' || k === 'urgent') return 'high';
if (k === 'low') return 'low';
return 'normal';
}
function validDate(d) {
return d && (!global.U.isValidDateKey || global.U.isValidDateKey(d)) ? d : '';
}
function rankOf(due, hwP, done) {
if (done) return 5;
if (due && due < today) return 0;
if (due === today) return 1;
if (hwP === 'ui') return 2;
if (hwP === 'i' || hwP === 'u') return 3;
return 4;
}
var out = [];
if (!kindFilter || kindFilter === 'homework') {
Store.all('homework').forEach(function (h) {
if (!h || h._del) return;
var done = h.status === 'done';
if (!includeDone && done) return;
if (subjFilter && h.subjectId !== subjFilter) return;
var due = validDate(h.dueDate);
if (dueBefore && (!due || due > dueBefore)) return;
if (dueAfter && (!due || due < dueAfter)) return;
var hwP = toHwPri(h.priority);
var todoP = toTodoPri(h.priority);
var est = Number(h.estMinutes);
out.push({
id: h.id,
kind: 'homework',
title: h.title || '',
subjectId: h.subjectId || '',
dueDate: due,
estMinutes: isFinite(est) && est > 0 ? est : defEst,
urgencyRank: rankOf(due, hwP, done),
priority: h.priority || 'normal',
hwPriority: hwP,
todoPriority: todoP,
done: done,
raw: h
});
});
}
if (!kindFilter || kindFilter === 'todo') {
Store.all('todos').forEach(function (td) {
if (!td || td._del) return;
var done = !!td.done;
if (!includeDone && done) return;
if (subjFilter && td.subjectId !== subjFilter) return;
var due = validDate(td.dueDate);
if (dueBefore && (!due || due > dueBefore)) return;
if (dueAfter && (!due || due < dueAfter)) return;
var hwP = toHwPri(td.priority);
var todoP = toTodoPri(td.priority);
var est = Number(td.estMinutes);
out.push({
id: td.id,
kind: 'todo',
title: td.title || '',
subjectId: td.subjectId || '',
dueDate: due,
estMinutes: isFinite(est) && est > 0 ? est : 20,
urgencyRank: rankOf(due, hwP, done),
priority: td.priority || 'normal',
hwPriority: hwP,
todoPriority: todoP,
done: done,
raw: td
});
});
}
out.sort(function (a, b) {
if (a.urgencyRank !== b.urgencyRank) return a.urgencyRank - b.urgencyRank;
var pa = priOrder[a.hwPriority] !== undefined ? priOrder[a.hwPriority] : 3;
var pb = priOrder[b.hwPriority] !== undefined ? priOrder[b.hwPriority] : 3;
if (pa !== pb) return pa - pb;
var da = a.dueDate || '9999-12-31';
var db = b.dueDate || '9999-12-31';
return da < db ? -1 : da > db ? 1 : 0;
});
return out;
};
global.Store = Store;
Object.defineProperty(__exp, "Store", { enumerable: true, get: () => Store });
});
__def("engines/sync.js", function(__req, __exp) {
const { Store } = __req("engines/store.js");
const { U } = __req("engines/util.js");
const global = globalThis;
var LS_CFG = 'samsplanner.cloudcfg.v1';
var POLL_ACTIVE = 500;
var POLL_IDLE = 5000;
var BATCH = 200;
var CODE_RE = /^[a-z]{4}-[a-z]{4}-[a-z]{4}$/;
var state = {
transport: 'off',
phase: 'off',
online: typeof navigator !== 'undefined' ? navigator.onLine !== false : true,
pending: 0,
lastSync: 0,
lastError: '',
email: '',
code: '',
devices: [],
deviceCount: 0,
deviceLimit: 20,
deviceId: '',
roomCreated: '',
started: false
};
var cfg = null;
var cloud = null;
var sdkPromise = null;
var pollTimer = null;
var flushTimer = null;
var esStop = null;
var backoff = 0;
var busySince = 0;
var lastNetAt = 0;
var pushFails = 0;
var pushRetryAt = 0;
var listeners = [];
var busy = false;
var streamQueued = false;
var flushQueued = false;
var urgentBusy = false;
var uploadChain = Promise.resolve();
function emit() {
var snap = Object.assign({}, state);
listeners.forEach(function (fn) { try { fn(snap); } catch (e) { console.error(e); } });
}
function loadCfg() {
try {
var raw = localStorage.getItem(LS_CFG);
return raw ? JSON.parse(raw) : null;
} catch (e) { return null; }
}
function saveCfg(c) {
cfg = c;
try {
if (c) localStorage.setItem(LS_CFG, JSON.stringify(c));
else localStorage.removeItem(LS_CFG);
} catch (e) {}
}
function loadSdk() {
if (sdkPromise) return sdkPromise;
sdkPromise = (global.WorkBuddyCloud && global.WorkBuddyCloud.createWorkBuddyCloud)
? Promise.resolve(global.WorkBuddyCloud)
: Promise.reject(new Error('cloud sync is no longer available'));
sdkPromise.catch(function () {});
return sdkPromise;
}
function cloudClient() {
if (cloud) return Promise.resolve(cloud);
return loadSdk().then(function (WB) {
cloud = WB.createWorkBuddyCloud({
endpoint: cfg.endpoint,
publishableKey: cfg.publishableKey
});
return cloud;
});
}
var cloudTransport = {
name: 'cloud',
signInPassword: function (email, password) {
return cloudClient().then(function (c) {
return c.auth.signInWithPassword({ email: email, password: password });
}).then(function (r) {
if (r.error) throw r.error;
state.email = email;
return r.data;
});
},
sendOtp: function (email) {
return cloudClient().then(function (c) { return c.auth.sendOtp({ email: email }); })
.then(function (r) { if (r.error) throw r.error; return r.data; });
},
verifyOtp: function (email, verificationId, isExistingUser, token, password) {
return cloudClient().then(function (c) {
return c.auth.verifyOtp({
email: email, verificationId: verificationId, isExistingUser: isExistingUser,
token: token, password: isExistingUser ? undefined : password
});
}).then(function (r) { if (r.error) throw r.error; state.email = email; return r.data; });
},
resetPassword: function (email) {
return cloudClient().then(function (c) { return c.auth.resetPasswordForEmail(email); })
.then(function (r) { if (r.error) throw r.error; return r.data; });
},
updatePassword: function (nonce, password) {
return cloudClient().then(function (c) { return c.auth.getSession(); }).then(function () {
return null;
});
},
changePassword: function (oldPassword, newPassword) {
return cloudClient().then(function (c) {
return c.auth.resetPasswordForOld({ oldPassword: oldPassword, newPassword: newPassword });
}).then(function (r) { if (r.error) throw r.error; return r.data; });
},
session: function () {
return cloudClient().then(function (c) { return c.auth.getSession(); })
.then(function (r) { if (r.error) throw r.error; return r.data; });
},
signOut: function () {
return cloudClient().then(function (c) { return c.auth.signOut(); })
.then(function () { state.email = ''; });
},
push: function (rows) {
return cloudClient().then(function (c) {
return c.database.from('sp_records').upsert(rows, { onConflict: 'owner_id,collection,record_id' });
}).then(function (r) {
if (r.error) throw r.error;
return true;
});
},
pull: function (since) {
return cloudClient().then(function (c) {
return c.database.from('sp_records')
.select('seq,collection,record_id,rev,deleted,payload,updated_at')
.gt('seq', since)
.order('seq', { ascending: true })
.limit(BATCH);
}).then(function (r) {
if (r.error) throw r.error;
var rows = r.data || [];
var cursor = rows.length ? rows[rows.length - 1].seq : since;
return { rows: rows, cursor: cursor };
});
},
subscribe: function () { return null; }
};
var relayTransport = {
name: 'relay',
base: function () { return String(cfg.relayUrl || '').replace(/\/+$/, ''); },
token: function () { return activeCode(); },
signIn: function (code) {
return timedFetch(relayTransport.base() + '/api/sync/handshake', {
method: 'POST',
headers: { 'Content-Type': 'application/json' },
body: JSON.stringify({
code: code,
device: Store.meta().deviceName,
deviceId: Store.deviceId()
})
}).then(function (r) {
if (!r.ok) {
return r.json().then(function (j) {
var e = new Error((j && j.error) || 'code rejected');
e.code = (j && j.error) || 'code rejected';
e.minLength = j && j.minLength;
e.limit = j && j.limit;
e.deviceCount = j && j.deviceCount;
throw e;
}, function () { throw new Error('code rejected'); });
}
return r.json();
}).then(function (j) {
var canonical = (j && j.code) || code;
state.code = canonical;
state.devices = (j && j.devices) || [];
state.deviceCount = (j && j.deviceCount) || state.devices.length;
state.deviceLimit = (j && j.deviceLimit) || 20;
state.deviceId = (j && j.deviceId) || Store.deviceId();
state.roomCreated = (j && j.created) || '';
if (canonical !== code) {
savePair(canonical, relayTransport.base());
saveCfg({ mode: 'relay', relayUrl: relayTransport.base(), code: canonical });
try { Store.setMeta({ syncCode: canonical }); } catch (e) {}
}
emit();
return j;
});
},
signOut: function () { state.code = ''; return Promise.resolve(); },
session: function () { return Promise.resolve(state.code ? { code: state.code } : null); },
push: function (rows) {
return timedFetch(relayTransport.base() + '/api/sync/push', {
method: 'POST',
headers: { 'Content-Type': 'application/json' },
body: JSON.stringify({ code: relayTransport.token(), device: Store.meta().deviceName, rows: rows })
}).then(function (r) {
if (!r.ok) {
var e = new Error('push failed ' + r.status);
e.status = r.status;
throw e;
}
return r.json().then(function (j) {
if (j && j.ok === false) {
var bodyErr = new Error((j && j.error) || 'push rejected');
bodyErr.status = r.status;
throw bodyErr;
}
return j;
});
});
},
pull: function (since) {
var url = relayTransport.base() + '/api/sync/pull?code=' + encodeURIComponent(relayTransport.token()) + '&since=' + since + '&limit=500';
return timedFetch(url).then(function (r) {
if (!r.ok) throw new Error('pull failed ' + r.status);
return r.json();
});
},
subscribe: function (onChange) {
if (!global.EventSource) return null;
if (/^https?:\/\/(?:[^/@]+\.)?(?:loca\.lt|lhr\.life|agentos-app\.run)(?::\d+)?\/?$/i.test(relayTransport.base())) return null;
try {
var url = relayTransport.base() + '/api/sync/stream?code=' + encodeURIComponent(relayTransport.token());
var source = new EventSource(withRelayQuery(url));
source.addEventListener('changed', function () { onChange(); });
source.onerror = function () {  };
return function () { try { source.close(); } catch (e) {} };
} catch (e) { return null; }
}
};
function timedFetch(url, opts, ms) {
opts = opts || {};
var ctl = global.AbortController ? new global.AbortController() : null;
var timer = null;
if (ctl) {
opts.signal = ctl.signal;
timer = setTimeout(function () { try { ctl.abort(); } catch (e) {} }, ms || 15000);
}
lastNetAt = Date.now();
var done = function () { lastNetAt = Date.now(); if (timer) { clearTimeout(timer); timer = null; } };
return fetch(url, opts).then(function (r) {
lastNetAt = Date.now();
var wrap = function (name) {
var orig = r[name];
if (typeof orig !== 'function') return;
r[name] = function () { return orig.call(r).then(function (v) { done(); return v; }, function (e) { done(); throw e; }); };
};
try { wrap('json'); wrap('text'); } catch (e) { done(); }
return r;
}, function (e) { done(); throw e; });
}
function transport() {
if (!cfg) return null;
if (cfg.mode === 'relay') return relayTransport;
return null;
}
function refreshPending() {
state.pending = Store.dirty().length;
}
function toRow(entry) {
var rec = entry.record;
var payload = Object.assign({}, rec);
delete payload._dirty;
if (entry.collection === 'settings') delete payload.uiMode;
return {
collection: entry.collection,
record_id: entry.id,
rev: rec._rev || 0,
device: rec._dev || Store.deviceId(),
deleted: !!rec._del,
payload: payload
};
}
function mergeRows(rows) {
var changedCols = {};
rows.forEach(function (r) {
if (!r || !r.collection || !r.record_id) return;
var rec = Object.assign({}, r.payload || {});
rec.id = r.collection === 'settings' ? 'global' : r.record_id;
rec._rev = Number(r.rev) || 0;
rec._del = !!r.deleted;
rec._dirty = false;
if (Store.applyRemote(r.collection, r.record_id, rec)) changedCols[r.collection] = 1;
});
var cols = Object.keys(changedCols);
return { changed: cols.length > 0, collections: cols };
}
function flush() {
var t = transport();
if (!t || !cfg) return Promise.resolve();
if (!state.online) { refreshPending(); return Promise.resolve(); }
var dirty = Store.dirty();
if (!dirty.length) { refreshPending(); return Promise.resolve(); }
var rows = dirty.map(toRow);
var chunks = [];
for (var i = 0; i < rows.length; i += BATCH) chunks.push(rows.slice(i, i + BATCH));
var dirtyByKey = {};
dirty.forEach(function (d) {
var k = d.collection + '\u0000' + d.id;
if (!dirtyByKey[k]) dirtyByKey[k] = d;
});
function markSent(chunk) {
chunk.forEach(function (r) {
var src = dirtyByKey[r.collection + '\u0000' + r.record_id];
if (src && (src.record._rev || 0) === r.rev) Store.markClean(r.collection, r.record_id, r.rev);
});
}
function pushChunk(chunk) {
return t.push(chunk).then(function () { markSent(chunk); }, function (err) {
if (err && err.status === 413 && chunk.length > 1) {
var half = Math.ceil(chunk.length / 2);
var firstErr = null;
return pushChunk(chunk.slice(0, half)).catch(function (e) { firstErr = e; })
.then(function () { return pushChunk(chunk.slice(half)); })
.then(function () { if (firstErr) throw firstErr; });
}
throw err;
});
}
function sendChunks() {
var chain = Promise.resolve();
var firstErr = null;
chunks.forEach(function (chunk) {
chain = chain.then(function () {
return pushChunk(chunk).catch(function (e) { if (!firstErr) firstErr = e; });
});
});
return chain.then(function () { if (firstErr) throw firstErr; });
}
var queued = uploadChain.then(sendChunks, sendChunks).then(function () {
pushFails = 0;
pushRetryAt = 0;
}, function (err) {
pushFails = Math.min(pushFails + 1, 16);
var wait = Math.min(60000, 1000 * Math.pow(2, pushFails - 1));
pushRetryAt = Date.now() + Math.round(wait * (0.75 + Math.random() * 0.5));
throw err;
});
uploadChain = queued.catch(function () {  });
return queued;
}
function markAllDirty() {
Store.records().forEach(function (e) {
Store.markDirty(e.collection, e.id, { preserveRevision: true });
});
Store.markDirty('settings', 'global', { preserveRevision: true });
refreshPending();
emit();
}
function pullOnce() {
var t = transport();
if (!t || !cfg) return Promise.resolve({ changed: false, truncated: false, hasMore: false });
return t.pull(Store.cursor()).then(function (res) {
if (!res) return { changed: false, truncated: false, hasMore: false };
if (res.reset === true) return { changed: false, truncated: true, hasMore: false };
var logLen = Number(res.logLength);
if (res.reset === undefined && !isNaN(logLen) && Store.cursor() > logLen) {
return { changed: false, truncated: true, hasMore: false };
}
var rows = res.rows || [];
var merged = mergeRows(rows);
var changed = merged.changed;
var lastSeq = rows.length ? Number(rows[rows.length - 1].seq) || 0 : 0;
var reported = Number(res.cursor);
var next = isNaN(reported) ? Store.cursor() : reported;
var batchSize = cfg.mode === 'relay' ? 500 : BATCH;
var hasMore = res.hasMore === true;
if (rows.length && lastSeq && next > lastSeq && (hasMore || rows.length >= batchSize)) {
next = lastSeq;
hasMore = true;
}
if (next > Store.cursor()) Store.setCursor(next);
if (changed) {
Store.flush();
Store.emit({ type: 'remote', collections: merged.collections });
}
return { changed: changed, truncated: false, hasMore: hasMore };
});
}
function pullAll() {
var rounds = 0;
var anyChanged = false;
function nextPage() {
if (++rounds > 10000) return Promise.reject(new Error('sync pagination did not converge'));
return pullOnce().then(function (r) {
if (r && r.truncated) { Store.setCursor(0); return nextPage(); }
anyChanged = anyChanged || !!(r && r.changed);
return r && r.hasMore ? nextPage() : { changed: anyChanged, truncated: false, hasMore: false };
});
}
return nextPage();
}
function reconcileRoom(info) {
if (info && Number(info.cursor) < Store.cursor()) Store.setCursor(0);
return pullAll().then(function () {
markAllDirty();
return flush();
}).then(function () { return pullAll(); });
}
var activeCycle = null;
function cycle(reason) {
if (busy || !cfg) {
if (busy && (reason === 'stream' || reason === 'stream-queued')) streamQueued = true;
if (busy && (reason === 'change' || reason === 'sweep' || reason === 'change-queued')) flushQueued = true;
var mustRun = ['manual', 'restore', 'full', 'recover', 'pair', 'signin', 'push-all', 'online', 'stream-recovery'];
if (busy && activeCycle && mustRun.indexOf(reason) >= 0) {
return activeCycle.then(function () { return cycle(reason); });
}
return activeCycle || Promise.resolve({ ok: false, reason: reason, error: 'not configured', pending: state.pending });
}
var t = transport();
if (!t) return Promise.resolve({ ok: false, reason: reason, error: 'not configured', pending: state.pending });
busy = true;
busySince = Date.now();
state.phase = 'syncing';
emit();
var work;
if (reason === 'recover') {
try { Store.snapshot('pre-recovery'); } catch (e) {}
Store.setCursor(0);
work = pullAll();
} else if (reason === 'stream-recovery') {
work = reconcileRoom();
} else {
var pushErr = null;
var background = ['poll', 'sweep', 'burst', 'stream', 'stream-queued', 'visible', 'focus'];
var pushStep = (pushRetryAt && Date.now() < pushRetryAt && background.indexOf(reason) >= 0)
? Promise.resolve()
: flush().catch(function (e) { pushErr = e; });
work = pushStep.then(function () { return pullOnce(); }).then(function (r) {
if (r && r.truncated) { Store.setCursor(0); return reconcileRoom(); }
return r;
}).then(function (r) {
if (pushErr) throw pushErr;
return r;
});
}
activeCycle = work.then(function () {
state.phase = 'idle';
state.lastError = '';
state.lastSync = Date.now();
backoff = 0;
Store.setMeta({ lastSync: state.lastSync, email: state.email, syncEnabled: true });
refreshPending();
emit();
return { ok: true, reason: reason, pending: state.pending, lastSync: state.lastSync };
})
.catch(function (err) {
state.phase = 'error';
state.lastError = friendlyError(err);
backoff = Math.min(backoff + 1, 3);
refreshPending();
emit();
if (cfg && cfg.mode === 'relay') recoverRelay();
return { ok: false, reason: reason, error: state.lastError, pending: state.pending };
})
.then(function (result) {
busy = false;
busySince = 0;
schedulePoll();
if (flushQueued) {
flushQueued = false;
return cycle('change-queued');
} else if (streamQueued) {
streamQueued = false;
return cycle('stream-queued');
}
return result;
});
return activeCycle;
}
function friendlyError(err) {
if (!err) return 'Unknown error';
if (!navigator.onLine) return 'offline';
var m = err.message || err.error_description || err.msg || String(err);
if (/failed to fetch|networkerror|load failed/i.test(m)) return 'network';
if (err.name === 'SyntaxError' || /is not valid json|unexpected token|json\.parse/i.test(m)) return 'network';
if (err.name === 'AbortError' || /aborted/i.test(m)) return 'timed out';
return m;
}
function schedulePoll() {
clearTimeout(pollTimer);
if (!cfg) return;
var activeDelay = POLL_ACTIVE;
if (cfg && cfg.mode === 'relay' && /(?:loca\.lt|lhr\.life|agentos-app\.run)/i.test(relayTransport.base())) activeDelay = 200;
var delay = (document.hidden ? POLL_IDLE : activeDelay) * Math.pow(1.6, backoff);
pollTimer = setTimeout(function () {
if (cfg && cfg.mode === 'relay' && SYNC.KNOWN_RELAYS &&
relayTransport.base() === SYNC.KNOWN_RELAYS[1]) {
recoverRelay(SYNC.KNOWN_RELAYS[0]);
}
if (busy && busySince && Date.now() - Math.max(busySince, lastNetAt) > 20000) {
busy = false;
uploadChain = Promise.resolve();
state.phase = 'error';
state.lastError = 'timed out';
emit();
}
cycle('poll');
}, delay);
}
function urgentFlush() {
if (urgentBusy || !cfg || cfg.mode !== 'relay' || !state.online) return;
urgentBusy = true;
flush().catch(function (err) {
state.lastError = friendlyError(err); emit();
}).then(function () {
urgentBusy = false;
refreshPending(); emit(); schedulePoll();
if (Store.dirty().length) scheduleFlush();
});
}
function scheduleFlush() {
clearTimeout(flushTimer);
flushTimer = setTimeout(function () {
refreshPending();
emit();
if (busy && cfg && cfg.mode === 'relay') urgentFlush();
else cycle('change');
}, 30);
}
const SYNC = {};
SYNC.RELAY_QUERY = {};
function withRelayQuery(url) {
var raw = String(url || '');
Object.keys(SYNC.RELAY_QUERY).forEach(function (base) {
if (raw.indexOf(base) === 0 && raw.indexOf(SYNC.RELAY_QUERY[base]) < 0) {
raw += (raw.indexOf('?') >= 0 ? '&' : '?') + SYNC.RELAY_QUERY[base];
}
});
return raw;
}
SYNC.withRelayQuery = withRelayQuery;
if (global.fetch) {
var relayFetch = global.fetch.bind(global);
global.fetch = function (resource, options) {
if (typeof resource === 'string') resource = withRelayQuery(resource);
else if (resource && resource.url) {
var next = withRelayQuery(resource.url);
if (next !== resource.url) resource = new Request(next, resource);
}
return relayFetch(resource, options);
};
}
SYNC.state = function () { return Object.assign({}, state); };
SYNC.relayBase = function () {
return (cfg && cfg.mode === 'relay' && cfg.relayUrl) ? relayTransport.base() : '';
};
SYNC.on = function (fn) { listeners.push(fn); return function () { listeners = listeners.filter(function (f) { return f !== fn; }); }; };
SYNC.isConfigured = function () { return !!(cfg && (cfg.mode === 'cloud' ? (cfg.endpoint && cfg.publishableKey) : cfg.relayUrl)); };
SYNC.transportName = function () { return cfg ? cfg.mode : 'off'; };
SYNC.cloudClient = cloudClient;
SYNC.auth = function () { return cloudClient().then(function (c) { return c.auth; }); };
SYNC.init = function (options) {
cfg = loadCfg();
if (cfg && cfg.mode === 'cloud') saveCfg(null);
state.online = navigator.onLine !== false;
if (cfg) {
state.transport = cfg.mode;
state.phase = 'idle';
state.email = Store.meta().email || '';
state.code = cfg.code || (loadPair() && loadPair().code) || '';
state.lastSync = Store.meta().lastSync || 0;
}
refreshPending();
function launchBurst() {
var left = 2;
var t = setInterval(function () {
if (!cfg || left <= 0) { clearInterval(t); return; }
left -= 1;
cycle('burst');
}, 2500);
}
var sweepTimer = null;
function startSweeper() {
if (sweepTimer) return;
sweepTimer = setInterval(function () {
if (!cfg || busy || (pushRetryAt && Date.now() < pushRetryAt)) return;
try { if (Store.dirty().length) cycle('sweep'); } catch (e) {  }
}, 500);
}
startSweeperGlobal = startSweeper;
if (cfg) { launchBurst(); startSweeper(); }
if (cfg && cfg.mode === 'relay' && activeCode()) {
var reconcileKey = 'samsplanner.reconcile.pullFirst.v1.' + activeCode();
var reconciled = false;
try { reconciled = localStorage.getItem(reconcileKey) === '1'; } catch (e) {}
if (!reconciled) setTimeout(function () {
if (!cfg || cfg.mode !== 'relay' || !activeCode()) return;
cycle('stream-recovery').then(function (r) {
if (r && r.ok) try { localStorage.setItem(reconcileKey, '1'); } catch (e) {}
}).catch(function () {  });
}, 900);
}
Store.on(function (evt) {
if (evt && (evt.type === 'change' || evt.type === 'settings' || (evt.type === 'reload' && evt.reason !== 'wipe'))) scheduleFlush();
});
window.addEventListener('online', function () {
state.online = true; emit(); cycle('online');
});
window.addEventListener('offline', function () {
state.online = false; emit();
});
document.addEventListener('visibilitychange', function () {
if (!document.hidden) cycle('visible');
schedulePoll();
});
window.addEventListener('focus', function () { cycle('focus'); });
state.started = true;
emit();
if (cfg) {
SYNC.migrateCode().then(function () {
setTimeout(function () { cycle('boot'); }, 600);
});
schedulePoll();
}
return SYNC;
};
SYNC.configureCloud = function () { return false; };
var startSweeperGlobal = null;
SYNC.configureRelay = function (relayUrl, code) {
saveCfg({ mode: 'relay', relayUrl: relayUrl, code: code || '' });
if (code) savePair(code, relayUrl);
state.transport = 'relay';
state.phase = 'idle';
state.code = code || '';
if (startSweeperGlobal) startSweeperGlobal();
emit();
return true;
};
SYNC.disable = function () {
saveCfg(null);
state.transport = 'off';
state.phase = 'off';
state.email = '';
state.code = '';
state.devices = [];
state.deviceCount = 0;
stopStream();
clearTimeout(pollTimer);
emit();
};
SYNC.pending = function () { refreshPending(); return state.pending; };
SYNC.signInWithPassword = function (email, password) {
var t = transport();
if (!t || !t.signInPassword) return Promise.reject(new Error('Sync is not configured'));
return t.signInPassword(email, password).then(function () {
Store.setMeta({ email: email, syncEnabled: true });
emit();
return cycle('signin');
});
};
SYNC.sendCode = function (email) {
var t = transport();
if (!t || !t.sendOtp) return Promise.reject(new Error('Sync is not configured'));
return t.sendOtp(email);
};
SYNC.signInWithCode = function (email, pending, token, password) {
var t = transport();
if (!t || !t.verifyOtp) return Promise.reject(new Error('Sync is not configured'));
return t.verifyOtp(email, pending.verificationId, pending.isExistingUser, token, password).then(function () {
Store.setMeta({ email: email, syncEnabled: true });
emit();
return cycle('signin');
});
};
SYNC.resetPassword = function (email) {
var t = transport();
if (!t || !t.resetPassword) return Promise.reject(new Error('Sync is not configured'));
return t.resetPassword(email);
};
SYNC.changePassword = function (o, n) {
var t = transport();
if (!t || !t.changePassword) return Promise.reject(new Error('Sync is not configured'));
return t.changePassword(o, n);
};
SYNC.signInRelay = function (url, code) {
SYNC.configureRelay(url, code);
return relayTransport.signIn(code).then(function () {
Store.setMeta({ syncEnabled: true });
emit();
return cycle('signin');
});
};
SYNC.signOut = function () {
var t = transport();
var p = (t && t.signOut) ? t.signOut() : Promise.resolve();
return p.catch(function () {}).then(function () {
state.email = '';
state.code = '';
Store.setMeta({ email: '', syncEnabled: false });
stopStream();
emit();
});
};
SYNC.now = function () { return cycle('manual'); };
SYNC.restore = function () {
var t = transport();
if (!t) return Promise.resolve();
return cycle('recover');
};
SYNC.fullResync = function () {
return cycle('recover');
};
var LS_PAIR = 'sp.pair.v1';
SYNC.newPairCode = function () {
var alphabet = 'abcdefghijklmnopqrstuvwxyz';
var out = '';
var bytes;
try {
bytes = new Uint8Array(12);
(global.crypto || global.msCrypto).getRandomValues(bytes);
} catch (e) {
bytes = new Uint8Array(12);
for (var i = 0; i < 12; i++) bytes[i] = Math.floor(Math.random() * 256);
}
for (var j = 0; j < 12; j++) {
if (j === 4 || j === 8) out += '-';
out += alphabet[bytes[j] % alphabet.length];
}
return out;
};
SYNC.isCurrentCode = function (code) { return CODE_RE.test(String(code || '')); };
function loadPair() {
try {
var raw = localStorage.getItem(LS_PAIR);
if (!raw) return null;
var o = JSON.parse(raw);
return (o && o.code) ? o : null;
} catch (e) { return null; }
}
function savePair(code, url) {
try {
localStorage.setItem(LS_PAIR, JSON.stringify({ code: code, url: url || '', at: new Date().toISOString() }));
} catch (e) {}
}
function activeCode() {
if (cfg && cfg.code) return cfg.code;
var p = loadPair();
return (p && p.code) || '';
}
SYNC.activeCode = activeCode;
SYNC.pairCode = function () {
var p = loadPair();
return p ? p.code : '';
};
function rekeyAt(base, code) {
if (!base || !code || CODE_RE.test(code)) return Promise.resolve(code);
return fetch(base + '/api/sync/rekey', {
method: 'POST',
headers: { 'Content-Type': 'application/json' },
body: JSON.stringify({ code: code })
}).then(function (r) {
return r.ok ? r.json() : null;
}).then(function (j) {
return (j && j.ok && j.code) ? j.code : code;
}).catch(function () { return code; });
}
SYNC.rekeyAt = rekeyAt;
SYNC.migrateCode = function () {
if (!cfg || cfg.mode !== 'relay' || !activeCode()) return Promise.resolve('');
if (CODE_RE.test(activeCode())) return Promise.resolve(activeCode());
var base = String(cfg.relayUrl || '').replace(/\/+$/, '');
var old = activeCode();
return rekeyAt(base, old).then(function (next) {
if (!next || next === old) return old;
savePair(next, base);
saveCfg({ mode: 'relay', relayUrl: base, code: next });
state.code = next;
try { Store.setMeta({ syncCode: next }); } catch (e) {}
emit();
return next;
});
};
SYNC.roomInfo = function () {
if (!cfg || cfg.mode !== 'relay' || !activeCode()) return Promise.resolve(null);
var base = String(cfg.relayUrl || '').replace(/\/+$/, '');
return fetch(base + '/api/sync/room?code=' + encodeURIComponent(activeCode()))
.then(function (r) { return r.ok ? r.json() : null; })
.then(function (j) {
if (!j || !j.ok) return null;
state.devices = j.devices || [];
state.deviceCount = j.deviceCount || 0;
state.deviceLimit = j.deviceLimit || 20;
state.roomCreated = j.created || state.roomCreated;
emit();
return j;
}).catch(function () { return null; });
};
SYNC.removeDevice = function (deviceId) {
if (!cfg || cfg.mode !== 'relay' || !activeCode()) return Promise.reject(new Error('not paired'));
var base = String(cfg.relayUrl || '').replace(/\/+$/, '');
return fetch(base + '/api/sync/device', {
method: 'POST',
headers: { 'Content-Type': 'application/json' },
body: JSON.stringify({ code: activeCode(), op: 'remove', deviceId: deviceId })
}).then(function (r) { return r.json(); }).then(function (j) {
if (!j || !j.ok) throw new Error((j && j.error) || 'failed');
state.devices = j.devices || [];
state.deviceCount = j.deviceCount || 0;
emit();
return j;
});
};
SYNC.renameDevice = function (deviceId, name) {
if (!cfg || cfg.mode !== 'relay' || !activeCode()) return Promise.reject(new Error('not paired'));
var base = String(cfg.relayUrl || '').replace(/\/+$/, '');
return fetch(base + '/api/sync/device', {
method: 'POST',
headers: { 'Content-Type': 'application/json' },
body: JSON.stringify({ code: activeCode(), op: 'rename', deviceId: deviceId, name: name })
}).then(function (r) { return r.json(); }).then(function (j) {
if (!j || !j.ok) throw new Error((j && j.error) || 'failed');
state.devices = j.devices || [];
emit();
return j;
});
};
SYNC.KNOWN_RELAYS = [];
function probeRelay(base) {
if (!base) return Promise.resolve({ base: null, reason: 'unreachable' });
var opts = { method: 'GET' };
var ctl = null, timer = null;
try {
ctl = new AbortController();
opts.signal = ctl.signal;
timer = setTimeout(function () { try { ctl.abort(); } catch (e) {} }, 12000);
} catch (e) {  }
return fetch(base + '/api/sync/health', opts)
.then(function (r) {
if (!r.ok) return { base: base, reason: 'status', status: r.status };
return r.json().then(function (j) {
return (j && j.ok && j.app === 'S-Planner relay')
? { base: base, reason: 'ok' }
: { base: base, reason: 'not-relay' };
}, function () { return { base: base, reason: 'not-relay' }; });
})
.catch(function () { return { base: base, reason: 'unreachable' }; })
.then(function (res) { if (timer) clearTimeout(timer); return res; });
}
function relayCandidates() {
var list = [];
var origin = (global.location && global.location.origin) || '';
if (origin && origin !== 'null' && origin.indexOf('http') === 0) list.push(origin);
(SYNC.KNOWN_RELAYS || []).forEach(function (u) {
var c = String(u || '').replace(/\/+$/, '');
if (c && list.indexOf(c) === -1) list.push(c);
});
return list;
}
SYNC.findRelay = function () {
var list = relayCandidates();
if (!list.length) return Promise.resolve({ base: null, reason: 'none', tried: [] });
var first = null;
function step(i) {
if (i >= list.length) {
return Promise.resolve({
base: null,
reason: (first && first.reason) || 'none',
status: first && first.status,
host: first && first.base,
tried: list
});
}
return probeRelay(list[i]).then(function (res) {
if (res.reason === 'ok') return { base: res.base, reason: 'ok', tried: list.slice(0, i + 1) };
if (!first) first = res;
return step(i + 1);
});
}
return step(0);
};
var relayRecovery = null;
var lastRelayRecovery = 0;
function recoverRelay(preferredBase) {
if (!cfg || cfg.mode !== 'relay') return Promise.resolve(null);
if (relayRecovery) return relayRecovery;
if (Date.now() - lastRelayRecovery < 15000) return Promise.resolve(null);
lastRelayRecovery = Date.now();
var previous = relayTransport.base();
var finder = preferredBase ? probeRelay(preferredBase) : SYNC.findRelay();
relayRecovery = finder.then(function (found) {
if (!found || !found.base || found.base === previous || !cfg || cfg.mode !== 'relay') return null;
var code = activeCode();
saveCfg({ mode: 'relay', relayUrl: found.base, code: code });
savePair(code, found.base);
state.transport = 'relay';
state.code = code;
emit();
return relayTransport.signIn(code).then(function (info) {
Store.setCursor(0);
return cycle('stream-recovery').then(function () {
subscribeRelay();
schedulePoll();
return found.base;
});
});
}).catch(function () { return null; }).then(function (result) {
relayRecovery = null;
return result;
});
return relayRecovery;
}
SYNC.recoverRelay = recoverRelay;
SYNC.detectRelay = function () {
return SYNC.findRelay().then(function (r) { return r.base; });
};
function relayError(res, tried) {
var e = new Error('No sync relay found at this address');
e.code = 'no_relay';
e.reason = (res && res.reason) || 'none';
e.status = res && res.status;
e.host = res && res.base;
e.tried = tried || (res && res.tried) || [];
return e;
}
SYNC.pair = function (code, url) {
code = String(code || '').trim().toLowerCase() || SYNC.pairCode() || SYNC.newPairCode();
var resolved = String(url || '').trim() || (loadPair() && loadPair().url) || '';
var findUrl = resolved
? probeRelay(resolved).then(function (res) {
if (res.reason === 'ok') return res.base;
return SYNC.findRelay().then(function (found) {
if (found.base) return found.base;
throw relayError(res, [resolved].concat(found.tried || []));
});
})
: SYNC.findRelay().then(function (res) {
if (res.base) return res.base;
throw relayError(res, res.tried);
});
return findUrl.then(function (base) {
return rekeyAt(base, code).then(function (canonical) {
code = canonical || code;
savePair(code, base);
SYNC.configureRelay(base, code);
subscribeRelay();
return relayTransport.signIn(code).then(function (info) {
var live = (info && info.code) || code;
Store.setMeta({ syncEnabled: true, syncCode: live });
state.code = live;
emit();
Store.setCursor(0);
return cycle('stream-recovery');
}).then(function () {
schedulePoll();
return { ok: true, code: liveCode(), url: base };
});
});
});
function liveCode() {
return (state.code || code || '');
}
};
SYNC.unpair = function () {
try { localStorage.removeItem(LS_PAIR); } catch (e) {}
state.devices = [];
state.deviceCount = 0;
state.deviceId = '';
state.roomCreated = '';
return SYNC.disable();
};
SYNC.pushAll = function () {
markAllDirty();
return cycle('push-all');
};
function streamNow() {
if (!cfg) return Promise.resolve({ ok: false, error: 'not configured' });
return cycle('stream');
}
function stopStream() {
var stop = esStop;
esStop = null;
if (typeof stop === 'function') { try { stop(); } catch (e) {} }
}
function subscribeRelay() {
stopStream();
var t = transport();
if (!t || !t.subscribe) return;
esStop = t.subscribe(streamNow) || null;
}
SYNC.subscribeRelay = subscribeRelay;
function trustedRelayOrigin(raw) {
var u;
try { u = new URL(String(raw || ''), global.location.href); } catch (e) { return ''; }
var origin = u.origin;
var here = (global.location && global.location.origin) || '';
if (here && here !== 'null' && origin === here) return origin;
if (u.protocol !== 'https:') return '';
var known = (SYNC.KNOWN_RELAYS || []).map(function (k) { return String(k || '').replace(/\/+$/, ''); });
return known.indexOf(origin) >= 0 ? origin : '';
}
SYNC.isTrustedRelay = function (url) { return !!trustedRelayOrigin(url); };
SYNC.consumePairLink = function (options) {
if (!global.location || !global.location.search) return Promise.resolve(null);
var q = {};
global.location.search.replace(/^\?/, '').split('&').forEach(function (kv) {
if (!kv) return;
var i = kv.indexOf('=');
try {
var k = decodeURIComponent(i < 0 ? kv : kv.slice(0, i));
var v = decodeURIComponent(i < 0 ? '' : kv.slice(i + 1));
q[k] = v;
} catch (e) {  }
});
var code = String(q.pair || q.code || '').trim().toLowerCase();
var relay = String(q.relay || '').trim();
if (!code && !relay) return Promise.resolve(null);
if (global.history && global.history.replaceState) {
try {
var here = new URL(global.location.href);
['pair', 'code', 'relay'].forEach(function (k) { here.searchParams.delete(k); });
global.history.replaceState(null, '', here.pathname + here.search + here.hash);
} catch (e) {}
}
if (code && !/^[a-z0-9][a-z0-9-]{3,63}$/.test(code)) return Promise.resolve(null);
var relayOrigin = '';
if (relay) {
relayOrigin = trustedRelayOrigin(relay);
if (!relayOrigin) return Promise.resolve(null);
}
var current = activeCode();
var currentRelay = (cfg && cfg.mode === 'relay') ? relayTransport.base() : '';
if (current && (!code || code === current) && (!relayOrigin || relayOrigin === currentRelay)) {
return Promise.resolve(null);
}
var confirmFn = options && options.confirm;
if (typeof confirmFn !== 'function') return Promise.resolve(null);
var host = relayOrigin || currentRelay || ((loadPair() && loadPair().url) || '') ||
((global.location && global.location.origin) || '');
var info = {
code: code || current || '',
host: String(host).replace(/^https?:\/\//, ''),
relay: relayOrigin,
replacing: !!current,
currentCode: current
};
return Promise.resolve().then(function () { return confirmFn(info); }).then(function (ok) {
if (ok !== true) return null;
return SYNC.pair(code, relayOrigin || undefined);
}).catch(function () { return null; });
};
global.SYNC = SYNC;
Object.defineProperty(__exp, "SYNC", { enumerable: true, get: () => SYNC });
});
__def("core/env.js", function(__req, __exp) {
const { Store } = __req("engines/store.js");
const { SYNC } = __req("engines/sync.js");
const { U } = __req("engines/util.js");
const { CALC } = __req("engines/calc.js");
function getStore() {
return globalThis.Store || Store;
}
function getSync() {
return globalThis.SYNC || SYNC;
}
function getU() {
return globalThis.U || U;
}
function getCalc() {
return globalThis.CALC || CALC;
}
function getSciCalc() {
return globalThis.SCICALC;
}
function getShsidGpa() {
return globalThis.SHSIDGPA;
}
function getFolioHost() {
return globalThis.FolioHost || null;
}
function getTimetableImport() {
return globalThis.TimetableImport || null;
}
function withRelayUrl(relOrAbs) {
let href = String(relOrAbs || '');
const sync = getSync();
if (sync && typeof sync.withRelayQuery === 'function') {
href = sync.withRelayQuery(href);
}
return href;
}
Object.defineProperty(__exp, "getStore", { enumerable: true, get: () => getStore });
Object.defineProperty(__exp, "getSync", { enumerable: true, get: () => getSync });
Object.defineProperty(__exp, "getU", { enumerable: true, get: () => getU });
Object.defineProperty(__exp, "getCalc", { enumerable: true, get: () => getCalc });
Object.defineProperty(__exp, "getSciCalc", { enumerable: true, get: () => getSciCalc });
Object.defineProperty(__exp, "getShsidGpa", { enumerable: true, get: () => getShsidGpa });
Object.defineProperty(__exp, "getFolioHost", { enumerable: true, get: () => getFolioHost });
Object.defineProperty(__exp, "getTimetableImport", { enumerable: true, get: () => getTimetableImport });
Object.defineProperty(__exp, "withRelayUrl", { enumerable: true, get: () => withRelayUrl });
});
__def("core/i18n.js", function(__req, __exp) {
const { getStore } = __req("core/env.js");
const DICT = {
en: {
app_name: 'Landscape',
app_tag: 'Pixel Xmas Flow',
nav_today: 'Today',
nav_tasks: 'Tasks',
nav_timetable: 'Timetable',
nav_notes: 'Notes',
nav_study: 'Study',
nav_settings: 'Settings',
menu: 'Menu',
close: 'Close',
save: 'Save',
cancel: 'Cancel',
delete: 'Delete',
edit: 'Edit',
add: 'Add',
undo: 'Undo',
done: 'Done',
search: 'Search',
all: 'All',
today: 'Today',
tomorrow: 'Tomorrow',
someday: 'No date',
overdue: 'Overdue',
minutes_short: 'm',
hours_short: 'h',
cmd_placeholder: 'Jump to tasks, notes, subjects, or studios…',
cmd_empty: 'No matching results.',
cmd_hint: 'Type to search or press Esc to close',
now_eyebrow: 'Right now',
up_next_eyebrow: 'Up next',
after_school_title: 'Classes done for today',
after_school_sub: 'Pick a manageable evening block and take breaks cleanly.',
no_classes_today: 'No classes scheduled today',
ends_in: 'Ends in {m}m · {room}',
starts_in: 'Starts in {m}m · {room}',
budget_title: "Tonight's Effort Budget",
budget_calm: 'Comfortable pace — plenty of margin.',
budget_steady: 'Steady evening — stick to your top 3.',
budget_heavy: 'Heavy load — consider shifting 1 non-urgent item to tomorrow.',
budget_clear: 'Evening clear — zero pending load.',
forgive_title: '{n} slipped past due — reset calmly',
forgive_sub: 'Falling behind happens. Move them to tonight or tomorrow in one tap.',
forgive_tonight: 'Move to Tonight',
forgive_tomorrow: 'Shift to Tomorrow',
forgive_moved: 'Moved {n} item(s) smoothly.',
top3_title: "Tonight's Top 3",
see_all_tasks: 'See all ({n})',
week_strip_title: 'This Week',
month_toggle: 'Month view',
hide_month: 'Hide month',
add_event: '+ Event',
digest_title: 'Weekly Effort',
digest_val: '{mins}m focused · {done} completed',
quick_ph: 'Quick capture: e.g. Phy ws3 tmw 40m !! #exam',
qc_magic_btn: 'Magic Shorthand',
qc_try_example: 'Try Example',
quick_todo: 'To-Do',
quick_hw: 'Homework',
task_open: 'Open',
task_soon: 'Due Soon',
task_exams: 'Exams & Tests',
task_done: 'Completed',
task_all_subj: 'All subjects',
task_tab_list: 'List',
task_tab_forecast: 'Forecast',
task_tab_matrix: 'Matrix',
task_empty: 'Nothing here — enjoy the breathing room.',
task_defer: 'Tomorrow',
task_split: 'Split 25m piece',
task_new: 'New task',
task_title_req: 'Please enter a title.',
title_label: 'Title',
subject_label: 'Subject',
unfiled: 'General / No subject',
due_label: 'Due date',
est_label: 'Estimate (min)',
cat_label: 'Category',
pri_label: 'Priority',
cat_homework: 'Homework',
cat_test: 'Quiz / Test',
cat_project: 'Project',
cat_exam: 'Midterm / Final',
pri_ui: 'Urgent + Imp',
pri_i: 'Important',
pri_u: 'Urgent',
pri_high: 'High priority',
pri_normal: 'Normal',
pri_low: 'Low priority',
forecast_cap: 'Daily cap',
forecast_due: 'Due date',
forecast_spread: 'Spread pacing',
forecast_busiest: 'Busiest day',
matrix_q1: 'Q1 · Do First',
matrix_q2: 'Q2 · Schedule',
matrix_q3: 'Q3 · Quick / Delegate',
matrix_q4: 'Q4 · Later / Light',
focus_btn: 'Focus',
focus_pause: 'Pause',
focus_resume: 'Resume',
focus_done: '✓ Done',
focus_logged: 'Logged {m}m & completed: {title}',
breath_title: 'Take one calm breath before starting',
breath_inhale: 'Inhale slowly…',
breath_hold: 'Hold gently…',
breath_exhale: 'Exhale & begin',
breath_skip: 'Skip → Start now',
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
notes_fast_list: 'Notes · Fast List',
notes_to_galaxy: 'Pixel Village',
notes_to_list: 'Fast List',
notes_new: '+ New note',
notes_search_ph: 'Search titles, text or tags…',
notes_starred: 'Starred',
notes_empty: 'No notes yet. Tap "+ New note" to capture a thought.',
notes_body: 'Notes',
study_hub_sub: 'Focused academic tools — organized into 5 studios + essentials.',
studio_focus: 'Focus Studio',
studio_focus_desc: 'Serene Pomodoro, stopwatch, study log & habit streaks',
studio_records: 'Academic Records',
studio_records_desc: 'Grades breakdown, SHSID GPA (Art=1 & custom credits), report card',
studio_math: 'Math Lab',
studio_math_desc: '6-col scientific calculator, equation solver, grapher & converters',
studio_recall: 'Active Recall Studio',
studio_recall_desc: 'Spaced flashcards, vocabulary deck & mistake log',
studio_writing: 'Writing Studio',
studio_writing_desc: 'Essay outliner, CJK + word counter & MLA/APA citations',
studio_utils: 'Academic Utilities',
studio_utils_desc: 'Countdowns, attendance, reading log, formulas, periodic table, subjects & transfer',
back_to_study: '← Study',
set_appearance: 'Appearance & Language',
set_theme: 'Theme',
theme_auto: 'Auto',
theme_light: 'Light',
theme_dark: 'Dark',
theme_oled: 'OLED Black',
set_accent: 'Accent',
set_pixel: 'Pixel Palette',
set_density: 'Density',
density_comfortable: 'Comfortable',
density_compact: 'Compact',
set_seasonal: 'Christmas Decor',
seasonal_on: 'On',
seasonal_off: 'Off',
set_snow: 'Pixel Snow',
snow_hide: 'Hide snow',
snow_show: 'Show snow',
santa_hint: 'Tap Santa!',
set_valley: 'Study Valley',
valley_title: 'Study Valley',
valley_lush: 'Lush Trees',
valley_spring: 'Spring Blossom',
valley_summer: 'Summer Meadow',
valley_autumn: 'Autumn Harvest',
valley_winter: 'Winter Star',
set_sfx: 'Sound Effects',
set_about: 'About',
set_replay_guide: 'Starter Quest',
replay_guide_btn: 'Replay Starter Guide',
ob_guide_label: 'Interactive Starter Quest',
ob_quest_bonus: 'Quest Bonus!',
ob_claim_bonus: 'Claim Bonus (+Prosperity & Trees)',
ob_bonus_claimed: 'Claimed! +Prosperity & Lush Trees',
ob_skip: 'Skip Guide',
ob_back: 'Back',
ob_next: 'Next Step ->',
ob_finish: 'Finish Quest!',
ob_finale_title: 'Quest Complete!',
ob_finale_sub: 'Your Study Valley villagers are celebrating! Tap the stage to make them bounce.',
ob_finale_cta: 'Start Planning!',
set_lang: 'Language',
set_academic: 'Academic Preferences',
set_daily_cap: 'Evening Effort Cap (min)',
set_def_est: 'Default Task Estimate (min)',
set_cutoff: 'Semester Cutoff Date',
set_method: 'Grade Averaging',
set_subjects: 'Manage Subjects',
set_sync: 'Sync & Backup',
set_pair_code: 'Relay / Pairing Code',
set_pair_ph: 'Enter 8+ char code…',
set_gen_code: 'Generate code',
set_copy_link: 'Copy pair link',
set_link_copied: 'Pairing link copied',
set_code_short: 'Pairing code must be at least 8 characters.',
set_sync_devices: '{n} devices',
set_pair_confirm_title: 'Connect Sync Room?',
set_pair_confirm_msg: 'Pair this device with room "{code}" on {host}? Local data will merge with this room.',
storage_full: 'Browser storage is full. Export a JSON backup to prevent data loss.',
storage_full_fix: 'Open Settings',
focus_finished: 'Focus session complete: {title}',
rec_weighted_gpa: 'Weighted GPA',
rec_scored_items: 'Scored Items',
rec_overall_gpa: 'Overall GPA',
rec_gpa_unavailable: 'SHSID GPA module unavailable.',
math_invalid_base: 'Invalid number for selected base.',
prev_month: 'Previous month',
next_month: 'Next month',
tt_set_week: 'Set current week',
tt_subj_req: 'Choose a subject first (or tap Clear slot).',
event_edit: 'Edit event',
event_repeat: 'Repeat',
repeat_none: 'Does not repeat',
repeat_daily: 'Daily',
repeat_weekly: 'Weekly',
repeat_monthly: 'Monthly',
set_import_mode: 'Choose how to import this JSON backup:',
set_import_merge: 'Merge with existing',
set_import_replace: 'Replace all local data',
set_reset_data: 'Reset local data',
set_reset_confirm: 'Snapshot and clear all local Landscape records on this device? Paired sync rooms stay untouched.',
set_connect: 'Connect',
set_sync_now: 'Sync now',
set_unpair: 'Disconnect',
set_export: 'Export JSON',
set_import: 'Import JSON',
toast_saved: 'Saved',
toast_deleted: 'Deleted',
toast_restored: 'Restored',
toast_error: 'Action failed — try again.',
dev_default_phone: 'Phone',
dev_default_tablet: 'Tablet',
dev_default_computer: 'Computer',
dev_default_device: 'Device',
alarm_title: 'Alarms & Study Bell',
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
alarm_time_label: 'Time',
alarm_days_label: 'Repeat',
alarm_link_label: 'Subject (optional)',
alarm_none_link: 'General',
alarm_next_bell: 'Next Bell',
alarm_cmd_meta: 'Apple-simple Pixel Study Bell & ICTA alerts',
nav_home: 'Home',
nav_valley: 'Valley',
home_sub: 'Type anything — task, exam, note, or alarm (Tab to complete)',
home_ph: 'Ask or capture anything… (e.g. Phy ws3 tmw 30m, note: Lab notes, alarm 07:30)',
home_tab_hint: 'Press Tab to autocomplete · Enter to capture',
set_display_name: 'Your Name',
omni_homework: 'Homework',
omni_todo: 'Task',
omni_note: 'Note',
omni_alarm: 'Alarm',
omni_event: 'Event',
omni_next_step: 'Next ->',
omni_back: '<- Edit text',
omni_review_title: 'Step 2 · Review & Next Action',
omni_ai_local: 'Local AI',
omni_save_focus: 'Save & Focus',
omni_save_open: 'Save & Open',
omni_step_hint: 'Enter saves now · Shift+Enter or Next reviews tags',
omni_tags_label: 'Tags',
omni_disambig_q: 'Do you mean "{phrase}" as duration for your {item}, or {mins}m later ({time})?',
omni_disambig_dur: '{mins}m duration',
omni_disambig_later: 'Later ({time})',
valley_almanac: 'Valley Almanac',
valley_enable_btn: 'Enable Study Valley',
valley_disabled_msg: 'Study Valley is currently hidden. Enable it anytime to see companions and homestead vitality.',
valley_clock: 'Clocktower',
valley_hearth: 'Hearth',
valley_prosperity: 'Prosperity',
valley_open_village: 'Enter Fairhaven Village →'
},
zh: {
app_name: 'Landscape',
app_tag: '像素圣诞专注',
nav_today: '今天',
nav_tasks: '任务',
nav_timetable: '课表',
nav_notes: '笔记',
nav_study: '研习',
nav_settings: '设置',
menu: '菜单',
close: '关闭',
save: '保存',
cancel: '取消',
delete: '删除',
edit: '编辑',
add: '添加',
undo: '撤销',
done: '完成',
search: '搜索',
all: '全部',
today: '今天',
tomorrow: '明天',
someday: '无日期',
overdue: '已逾期',
minutes_short: '分钟',
hours_short: '小时',
cmd_placeholder: '快速跳转任务、笔记、科目或研习工具…',
cmd_empty: '没有匹配结果。',
cmd_hint: '输入关键词搜索，按 Esc 关闭',
now_eyebrow: '正在进行',
up_next_eyebrow: '下一节',
after_school_title: '今日课程已结束',
after_school_sub: '安排可控的晚间专注时段，保持节奏与休息。',
no_classes_today: '今日暂无排课',
ends_in: '距下课 {m} 分钟 · {room}',
starts_in: '{m} 分钟后上课 · {room}',
budget_title: '今晚精力预算',
budget_calm: '节奏从容，留有充足余量。',
budget_steady: '任务适中，先攻克前三项。',
budget_heavy: '负荷偏高，建议把 1 项非紧急任务顺延到明天。',
budget_clear: '今晚暂无待办负荷。',
forgive_title: '有 {n} 项任务已逾期 —— 轻松重整',
forgive_sub: '进度落后很正常，一键重新安排到今晚或明天即可。',
forgive_tonight: '全部移至今晚',
forgive_tomorrow: '顺延到明天',
forgive_moved: '已重新安排 {n} 项任务。',
top3_title: '今晚优先 Top 3',
see_all_tasks: '查看全部 ({n})',
week_strip_title: '本周日程',
month_toggle: '月视图',
hide_month: '收起月视图',
add_event: '+ 日程',
digest_title: '本周专注统计',
digest_val: '专注 {mins} 分钟 · 完成 {done} 项',
quick_ph: '一行快记：例如 物理练习 明天 40分钟 !! #exam',
qc_magic_btn: '魔法简写提示',
qc_try_example: '填入示例',
quick_todo: '待办',
quick_hw: '作业',
task_open: '待完成',
task_soon: '近期截止',
task_exams: '测验/大考',
task_done: '已完成',
task_all_subj: '全部科目',
task_tab_list: '列表',
task_tab_forecast: '工作量预测',
task_tab_matrix: '四象限',
task_empty: '暂无任务，保持好节奏。',
task_defer: '明天再做',
task_split: '拆出 25 分钟小步',
task_new: '新建任务',
task_title_req: '请输入任务名称。',
title_label: '标题',
subject_label: '科目',
unfiled: '通用 / 未分类',
due_label: '截止日期',
est_label: '预计耗时 (分钟)',
cat_label: '类别',
pri_label: '优先级',
cat_homework: '作业',
cat_test: '测验',
cat_project: '项目',
cat_exam: '期中/期末',
pri_ui: '重要且紧急',
pri_i: '重要',
pri_u: '紧急',
pri_high: '高优先级',
pri_normal: '普通',
pri_low: '低优先级',
forecast_cap: '每日上限',
forecast_due: '按截止日',
forecast_spread: '均匀分摊',
forecast_busiest: '最忙一天',
matrix_q1: 'Q1 · 立即完成',
matrix_q2: 'Q2 · 计划安排',
matrix_q3: 'Q3 · 快速处理',
matrix_q4: 'Q4 · 稍后轻任务',
focus_btn: '专注',
focus_pause: '暂停',
focus_resume: '继续',
focus_done: '✓ 完成',
focus_logged: '已记录 {m} 分钟并完成：{title}',
breath_title: '开始前先做一次深呼吸',
breath_inhale: '缓缓吸气…',
breath_hold: '轻停片刻…',
breath_exhale: '慢慢呼气，开始专注',
breath_skip: '跳过 → 立即开始',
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
notes_fast_list: '笔记 · 极速列表',
notes_to_galaxy: '像素小镇',
notes_to_list: '极速列表',
notes_new: '+ 新建笔记',
notes_search_ph: '搜索标题、正文或标签…',
notes_starred: '星标',
notes_empty: '还没有笔记，点击“+ 新建笔记”记录灵感。',
notes_body: '正文',
study_hub_sub: '高内聚学术工作室 —— 五大核心工坊与实用工具。',
studio_focus: '专注工坊',
studio_focus_desc: '静心番茄钟、秒表、学习记录与习惯打卡',
studio_records: '学业档案',
studio_records_desc: '成绩分析、SHSID GPA (Art=1 与自定义学分) 及成绩单',
studio_math: '数学实验室',
studio_math_desc: '6 列科学计算器、方程求解、函数绘图与换算',
studio_recall: '主动回忆工坊',
studio_recall_desc: '间隔重复闪卡、词汇本与错题本',
studio_writing: '写作工坊',
studio_writing_desc: '论文大纲、中英字数统计与引用生成',
studio_utils: '实用学术工具',
studio_utils_desc: '倒计时、考勤、阅读记录、公式表、元素周期表、科目与文件快传',
back_to_study: '← 返回研习',
set_appearance: '外观与语言',
set_theme: '主题模式',
theme_auto: '跟随系统',
theme_light: '浅色纸感',
theme_dark: '深色护眼',
theme_oled: '纯黑 OLED',
set_accent: '强调色',
set_pixel: '像素配色',
set_density: '界面密度',
density_comfortable: '舒适',
density_compact: '紧凑',
set_seasonal: '圣诞像素装饰',
seasonal_on: '开启',
seasonal_off: '关闭',
set_snow: '像素飘雪',
snow_hide: '关闭飘雪',
snow_show: '开启飘雪',
santa_hint: '点圣诞老人互动',
set_valley: '四季像素小镇',
valley_title: '四季自习村',
valley_lush: '繁茂树冠',
valley_spring: '春樱萌芽',
valley_summer: '夏夜流萤',
valley_autumn: '秋收南瓜',
valley_winter: '冬日星雪',
set_sfx: '像素音效',
set_about: '关于',
set_replay_guide: '新手引导任务',
replay_guide_btn: '重播新手引导',
ob_guide_label: '互动新手村指引',
ob_quest_bonus: '任务奖励达成!',
ob_claim_bonus: '领取奖励 (+繁荣度与繁茂树)',
ob_bonus_claimed: '已领取！+繁荣度与繁茂树',
ob_skip: '跳过引导',
ob_back: '上一步',
ob_next: '下一步 ->',
ob_finish: '完成新手任务!',
ob_finale_title: '新手村毕业!',
ob_finale_sub: '自习村的小伙伴为你放起了烟花！点击舞台可让他们继续雀跃跳跃。',
ob_finale_cta: '开始规划!',
set_lang: '语言',
set_academic: '学习与成绩偏好',
set_daily_cap: '晚间精力上限 (分钟)',
set_def_est: '默认任务耗时 (分钟)',
set_cutoff: '学期统计起始日',
set_method: '均分方式',
set_subjects: '管理科目',
set_sync: '同步与备份',
set_pair_code: '配对码 / Relay 房间码',
set_pair_ph: '输入 8 位以上同步码…',
set_gen_code: '生成同步码',
set_copy_link: '复制配对链接',
set_link_copied: '已复制配对链接',
set_code_short: '同步码至少需要 8 位字符。',
set_sync_devices: '{n} 台设备',
set_pair_confirm_title: '加入同步房间？',
set_pair_confirm_msg: '确定将本机与 {host} 上的房间“{code}”配对吗？本机数据将与该房间合并同步。',
storage_full: '浏览器存储空间已满，请先导出 JSON 备份以免数据丢失。',
storage_full_fix: '前往设置',
focus_finished: '专注时段已完成：{title}',
rec_weighted_gpa: '加权 GPA',
rec_scored_items: '已评分项',
rec_overall_gpa: '总 GPA',
rec_gpa_unavailable: 'SHSID GPA 模块暂不可用。',
math_invalid_base: '当前进制下数字格式无效。',
prev_month: '上个月',
next_month: '下个月',
tt_set_week: '设为本周',
tt_subj_req: '请先选择科目（或点击清除时段）。',
event_edit: '编辑日程',
event_repeat: '重复周期',
repeat_none: '不重复',
repeat_daily: '每天',
repeat_weekly: '每周',
repeat_monthly: '每月',
set_import_mode: '请选择如何导入此 JSON 备份：',
set_import_merge: '与现有数据合并',
set_import_replace: '清空并完全替换',
set_reset_data: '重置本地数据',
set_reset_confirm: '确定创建恢复点并清空本机所有 Landscape 记录吗？已同步的云端房间不会受影响。',
set_connect: '连接同步',
set_sync_now: '立即同步',
set_unpair: '断开配对',
set_export: '导出 JSON',
set_import: '导入 JSON',
toast_saved: '已保存',
toast_deleted: '已删除',
toast_restored: '已恢复',
toast_error: '操作失败，请重试。',
dev_default_phone: '手机',
dev_default_tablet: '平板',
dev_default_computer: '电脑',
dev_default_device: '设备',
alarm_title: '学习闹钟与提醒',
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
alarm_time_label: '时间',
alarm_days_label: '重复',
alarm_link_label: '关联科目（可选）',
alarm_none_link: '通用',
alarm_next_bell: '下一响铃',
alarm_cmd_meta: '极简像素学习闹钟与测验同步提醒',
nav_home: '主页',
nav_valley: '学习谷',
home_sub: '输入任何内容 —— 作业、测验、笔记或闹钟（Tab 补全）',
home_ph: '记录任何想法…（例：物理练习3 明天 30m / 笔记: 错题总结 / 闹钟 07:30）',
home_tab_hint: '按 Tab 智能补全 · Enter 立即写入',
set_display_name: '你的称呼',
omni_homework: '作业',
omni_todo: '待办',
omni_note: '笔记',
omni_alarm: '闹钟',
omni_event: '日程',
omni_next_step: '下一步 ->',
omni_back: '<- 返回修改',
omni_review_title: '第二步 · 确认标签与后续动作',
omni_ai_local: '本地AI',
omni_save_focus: '保存并专注',
omni_save_open: '保存并打开',
omni_step_hint: 'Enter 直接写入 · Shift+Enter 或“下一步”核对标签',
omni_tags_label: '智能标签',
omni_disambig_q: '你说的“{phrase}”是指这个{item}的预计耗时，还是 {mins} 分钟后 ({time})？',
omni_disambig_dur: '预计耗时 {mins}m',
omni_disambig_later: '{mins} 分钟后 ({time})',
valley_almanac: '山谷年鉴',
valley_enable_btn: '开启学习谷',
valley_disabled_msg: '学习谷目前已隐藏，随时点击即可重新开启村庄与伙伴陪伴。',
valley_clock: '钟楼',
valley_hearth: '壁炉',
valley_prosperity: '繁荣度',
valley_open_village: '进入星露谷全屏村庄 →'
}
};
let currentLang = 'en';
function lang() {
return currentLang;
}
function isZh() {
return currentLang === 'zh';
}
function setLang(next) {
currentLang = next === 'zh' ? 'zh' : 'en';
try {
if (globalThis.document?.documentElement) {
globalThis.document.documentElement.lang = currentLang === 'zh' ? 'zh-CN' : 'en';
}
} catch (_) {}
}
function initLang() {
const s = getStore()?.settings?.();
if (s?.lang === 'zh' || s?.lang === 'en') {
setLang(s.lang);
return;
}
const nav = (globalThis.navigator?.language || '').toLowerCase();
setLang(nav.startsWith('zh') ? 'zh' : 'en');
}
function t(key, vars) {
const table = DICT[currentLang] || DICT.en;
let str = Object.prototype.hasOwnProperty.call(table, key)
? table[key]
: (Object.prototype.hasOwnProperty.call(DICT.en, key) ? DICT.en[key] : key);
if (vars) {
for (const k of Object.keys(vars)) {
str = str.split('{' + k + '}').join(String(vars[k]));
}
}
return str;
}
function installLegacyI18nBridge() {
globalThis.T = t;
globalThis.I18N = {
t,
g: (a) => a,
sep: (a) => a,
colon: (a) => a,
getLang: () => currentLang,
setLang,
skin: () => false
};
}
Object.defineProperty(__exp, "lang", { enumerable: true, get: () => lang });
Object.defineProperty(__exp, "isZh", { enumerable: true, get: () => isZh });
Object.defineProperty(__exp, "setLang", { enumerable: true, get: () => setLang });
Object.defineProperty(__exp, "initLang", { enumerable: true, get: () => initLang });
Object.defineProperty(__exp, "t", { enumerable: true, get: () => t });
Object.defineProperty(__exp, "installLegacyI18nBridge", { enumerable: true, get: () => installLegacyI18nBridge });
Object.defineProperty(__exp, "DICT", { enumerable: true, get: () => DICT });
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
__def("core/theme.js", function(__req, __exp) {
const { getFolioHost, getStore } = __req("core/env.js");
const THEMES = ['auto', 'light', 'dark', 'oled'];
const ACCENTS = [
{ id: 'amber', hex: '#f5b82e', hex2: '#e12d39', en: 'Gold Lantern', zh: '暖灯金' },
{ id: 'rose', hex: '#e12d39', hex2: '#f5b82e', en: 'Holly Red', zh: '圣诞红' },
{ id: 'sage', hex: '#2e8b57', hex2: '#f5b82e', en: 'Pine Green', zh: '冷杉绿' },
{ id: 'cobalt', hex: '#3b82f6', hex2: '#38bdf8', en: 'Frost Blue', zh: '冰晶蓝' },
{ id: 'violet', hex: '#9333ea', hex2: '#f472b6', en: 'Sugar Plum', zh: '糖霜紫' },
{ id: 'slate', hex: '#64748b', hex2: '#94a3b8', en: 'Snow Slate', zh: '霜雪灰' }
];
const PIXEL_STYLES = [
{ id: 'hearth', en: 'Hearth', zh: '暖炉' },
{ id: 'pine', en: 'Evergreen', zh: '冷杉' },
{ id: 'ginger', en: 'Gingerbread', zh: '姜饼' },
{ id: 'frost', en: 'Frostbite', zh: '霜晶' }
];
const LS_THEME = 'sp.theme';
const LS_ACCENT = 'sp.v10.accent';
const LS_DENSITY = 'sp.v10.density';
const LS_PIXEL = 'sp.v10.pixel';
const LS_SEASONAL = 'sp.v10.seasonal';
const LS_SNOW = 'sp.v10.snow';
const themeHooks = new Set();
function registerThemeHook(fn) {
if (typeof fn === 'function') themeHooks.add(fn);
return () => themeHooks.delete(fn);
}
const PIXEL_PALETTES = {
hearth: {
oled: {
bg: '#000000',
panel: '#120e0c',
panel2: '#1d1613',
panel3: '#281f1a',
sidebar: '#080605',
topbar: '#0b0807',
edge: '#5a4334',
border: '#34271e',
hi: '#4c382b',
lo: '#050403',
drop: '#201711'
},
dark: {
bg: '#15100e',
panel: '#201815',
panel2: '#2c211c',
panel3: '#382a23',
sidebar: '#191311',
topbar: '#1b1412',
edge: '#684d3b',
border: '#3f2f25',
hi: '#523d2f',
lo: '#0c0908',
drop: '#070504'
},
light: {
bg: '#f6efe4',
panel: '#fffaf2',
panel2: '#efe3d1',
panel3: '#e3d2bb',
sidebar: '#f1e6d5',
topbar: '#f6efe4',
edge: '#4b3425',
border: '#c4ad90',
hi: '#ffffff',
lo: '#cbb69b',
drop: '#8d7255'
},
candy: 'repeating-linear-gradient(90deg, #e12d39 0 8px, #f7f1e3 8px 16px, #2e8b57 16px 24px, #f5b82e 24px 32px)',
lights: 'repeating-linear-gradient(90deg, #e12d39 0 6px, transparent 6px 12px, #f5b82e 12px 18px, transparent 18px 24px, #22c55e 24px 30px, transparent 30px 36px, #fb923c 36px 42px, transparent 42px 48px)'
},
pine: {
oled: {
bg: '#000000',
panel: '#0a120d',
panel2: '#121f17',
panel3: '#1a2c21',
sidebar: '#050907',
topbar: '#070c09',
edge: '#2f523d',
border: '#1d3426',
hi: '#284735',
lo: '#030604',
drop: '#0f1e15'
},
dark: {
bg: '#0d1511',
panel: '#14211a',
panel2: '#1c2e24',
panel3: '#253c2f',
sidebar: '#101a15',
topbar: '#111d17',
edge: '#3d664e',
border: '#274332',
hi: '#325641',
lo: '#080e0a',
drop: '#050906'
},
light: {
bg: '#ecf4ed',
panel: '#f8fcf8',
panel2: '#deece0',
panel3: '#cde0d0',
sidebar: '#e3efe4',
topbar: '#ecf4ed',
edge: '#23422f',
border: '#a6c6ac',
hi: '#ffffff',
lo: '#b2ceb6',
drop: '#5b8065'
},
candy: 'repeating-linear-gradient(90deg, #2e8b57 0 8px, #f4f7f2 8px 16px, #e12d39 16px 24px, #f5b82e 24px 32px)',
lights: 'repeating-linear-gradient(90deg, #4ade80 0 6px, transparent 6px 12px, #f5b82e 12px 18px, transparent 18px 24px, #e12d39 24px 30px, transparent 30px 36px, #38bdf8 36px 42px, transparent 42px 48px)'
},
ginger: {
oled: {
bg: '#000000',
panel: '#140e09',
panel2: '#21170e',
panel3: '#2e2014',
sidebar: '#0a0704',
topbar: '#0d0906',
edge: '#634329',
border: '#3e2919',
hi: '#523722',
lo: '#060402',
drop: '#23170d'
},
dark: {
bg: '#18110b',
panel: '#241a11',
panel2: '#312317',
panel3: '#402e1e',
sidebar: '#1d140d',
topbar: '#20160f',
edge: '#775234',
border: '#4e3521',
hi: '#62432a',
lo: '#0f0a06',
drop: '#080503'
},
light: {
bg: '#f7ece0',
panel: '#fff8f0',
panel2: '#f0dec9',
panel3: '#e4cab0',
sidebar: '#f3e4d2',
topbar: '#f7ece0',
edge: '#5a381e',
border: '#caa684',
hi: '#ffffff',
lo: '#cfb090',
drop: '#8c613f'
},
candy: 'repeating-linear-gradient(90deg, #e12d39 0 8px, #fff4e6 8px 16px, #d97706 16px 24px, #fff4e6 24px 32px)',
lights: 'repeating-linear-gradient(90deg, #fbbf24 0 6px, transparent 6px 12px, #f43f5e 12px 18px, transparent 18px 24px, #fff7ed 24px 30px, transparent 30px 36px, #34d399 36px 42px, transparent 42px 48px)'
},
frost: {
oled: {
bg: '#000000',
panel: '#091018',
panel2: '#101a26',
panel3: '#182636',
sidebar: '#05080d',
topbar: '#070b11',
edge: '#2f4e6d',
border: '#1d3247',
hi: '#294561',
lo: '#03060a',
drop: '#101c2a'
},
dark: {
bg: '#0d1520',
panel: '#142030',
panel2: '#1c2c40',
panel3: '#253952',
sidebar: '#101926',
topbar: '#121c2a',
edge: '#3e658c',
border: '#28425e',
hi: '#35577a',
lo: '#080d14',
drop: '#05080d'
},
light: {
bg: '#edf3fa',
panel: '#f8fbff',
panel2: '#deeaf6',
panel3: '#cdddee',
sidebar: '#e3eef8',
topbar: '#edf3fa',
edge: '#24405c',
border: '#a8c2dc',
hi: '#ffffff',
lo: '#b5cbe0',
drop: '#5d7b99'
},
candy: 'repeating-linear-gradient(90deg, #38bdf8 0 8px, #f8fafc 8px 16px, #2563eb 16px 24px, #e2e8f0 24px 32px)',
lights: 'repeating-linear-gradient(90deg, #38bdf8 0 6px, transparent 6px 12px, #e0f2fe 12px 18px, transparent 18px 24px, #818cf8 24px 30px, transparent 30px 36px, #f5b82e 36px 42px, transparent 42px 48px)'
}
};
function safeStorage() {
if (typeof globalThis.document === 'undefined') return null;
try { return globalThis.localStorage || null; } catch (_) { return null; }
}
function buildPixelSnowBg(eff, seasonalOn) {
if (!seasonalOn) return 'none';
if (eff === 'light') {
return [
'radial-gradient(2px 2px at 14% 16%, rgba(36, 64, 92, 0.09) 99%, transparent 100%)',
'radial-gradient(2px 2px at 42% 28%, rgba(180, 83, 9, 0.08) 99%, transparent 100%)',
'radial-gradient(2px 2px at 74% 12%, rgba(36, 64, 92, 0.08) 99%, transparent 100%)',
'radial-gradient(2px 2px at 88% 58%, rgba(36, 64, 92, 0.09) 99%, transparent 100%)',
'radial-gradient(2px 2px at 26% 74%, rgba(36, 64, 92, 0.08) 99%, transparent 100%)',
'radial-gradient(2px 2px at 62% 84%, rgba(180, 83, 9, 0.07) 99%, transparent 100%)'
].join(',');
}
return [
'radial-gradient(2px 2px at 12% 14%, rgba(255, 250, 240, 0.22) 99%, transparent 100%)',
'radial-gradient(2px 2px at 34% 26%, rgba(245, 184, 46, 0.20) 99%, transparent 100%)',
'radial-gradient(2px 2px at 68% 10%, rgba(255, 255, 255, 0.18) 99%, transparent 100%)',
'radial-gradient(2px 2px at 86% 32%, rgba(125, 211, 252, 0.18) 99%, transparent 100%)',
'radial-gradient(2px 2px at 22% 68%, rgba(255, 255, 255, 0.14) 99%, transparent 100%)',
'radial-gradient(2px 2px at 56% 54%, rgba(245, 184, 46, 0.16) 99%, transparent 100%)',
'radial-gradient(2px 2px at 78% 78%, rgba(255, 250, 240, 0.18) 99%, transparent 100%)',
'radial-gradient(2px 2px at 92% 88%, rgba(255, 255, 255, 0.14) 99%, transparent 100%)'
].join(',');
}
function getThemePref() {
const s = getStore()?.settings?.()?.theme;
if (THEMES.includes(s)) return s;
const ls = safeStorage()?.getItem(LS_THEME);
if (THEMES.includes(ls)) return ls;
return 'dark';
}
function resolveEffectiveTheme(pref = getThemePref()) {
if (pref === 'light' || pref === 'dark' || pref === 'oled') return pref;
const dark = globalThis.matchMedia?.('(prefers-color-scheme: dark)').matches;
return dark ? 'dark' : 'light';
}
function getAccentPref() {
const s = getStore()?.settings?.()?.v10Accent;
if (ACCENTS.some((a) => a.id === s)) return s;
const ls = safeStorage()?.getItem(LS_ACCENT);
if (ACCENTS.some((a) => a.id === ls)) return ls;
return 'amber';
}
function getDensityPref() {
const s = getStore()?.settings?.()?.v10Density;
if (s === 'compact' || s === 'comfortable') return s;
const ls = safeStorage()?.getItem(LS_DENSITY);
if (ls === 'compact' || ls === 'comfortable') return ls;
return 'compact';
}
function getPixelPref() {
const s = getStore()?.settings?.()?.v10Pixel;
if (PIXEL_STYLES.some((p) => p.id === s)) return s;
const ls = safeStorage()?.getItem(LS_PIXEL);
if (PIXEL_STYLES.some((p) => p.id === ls)) return ls;
return 'hearth';
}
function getSeasonalPref() {
const s = getStore()?.settings?.()?.v10Seasonal;
if (typeof s === 'boolean') return s;
const ls = safeStorage()?.getItem(LS_SEASONAL);
if (ls === '0') return false;
if (ls === '1') return true;
return true;
}
function getSnowPref() {
const s = getStore()?.settings?.()?.v10Snow;
if (typeof s === 'boolean') return s;
const ls = safeStorage()?.getItem(LS_SNOW);
if (ls === '0') return false;
if (ls === '1') return true;
return true;
}
function applyPixelTheme(
root = globalThis.document?.documentElement,
eff = resolveEffectiveTheme(),
accentObj = ACCENTS.find((a) => a.id === getAccentPref()) || ACCENTS[0],
pixelStyle = getPixelPref()
) {
if (!root || typeof root.style?.setProperty !== 'function') return;
const set = (k, v) => root.style.setProperty(k, v);
const mode = (eff === 'light' || eff === 'dark' || eff === 'oled') ? eff : 'dark';
const styleId = typeof pixelStyle === 'string' ? pixelStyle : pixelStyle?.id;
const family = PIXEL_PALETTES[styleId] || PIXEL_PALETTES.hearth;
const pal = family[mode] || family.dark;
const acHex = accentObj?.hex || '#f5b82e';
const acHex2 = accentObj?.hex2 || '#e12d39';
const seasonalOn = getSeasonalPref();
const snowBg = buildPixelSnowBg(mode, seasonalOn);
set('--px-bg', pal.bg);
set('--px-panel', pal.panel);
set('--px-panel-2', pal.panel2);
set('--px-sidebar', pal.sidebar);
set('--px-topbar', pal.topbar);
set('--px-edge', pal.edge);
set('--px-hi', pal.hi);
set('--px-lo', pal.lo);
set('--px-drop', pal.drop);
set('--px-candy', family.candy);
set('--px-lights', seasonalOn ? family.lights : 'none');
set('--px-snow-bg', snowBg);
set('--bg', pal.bg);
set('--surface', pal.panel);
set('--surface-2', pal.panel2);
set('--surface-3', pal.panel3);
set('--border', pal.border);
set('--border-strong', pal.edge);
set('--topbar-bg', pal.topbar);
set('--accent-2', acHex2);
set('--grad-brand', `linear-gradient(135deg, ${acHex} 0%, ${acHex2} 100%)`);
set('--bg-grad', snowBg);
}
function applyThemeAttributes() {
const root = globalThis.document?.documentElement;
if (!root) return;
const eff = resolveEffectiveTheme();
const accentId = getAccentPref();
const accentObj = ACCENTS.find((a) => a.id === accentId) || ACCENTS[0];
const density = getDensityPref();
const pixelId = getPixelPref();
const pixelPreset = PIXEL_STYLES.find((p) => p.id === pixelId) || PIXEL_STYLES[0];
const seasonal = getSeasonalPref();
const snow = getSnowPref();
root.setAttribute('data-theme', eff);
root.setAttribute('data-accent', accentId);
root.setAttribute('data-density', density);
root.setAttribute('data-surface', 'pixel');
root.setAttribute('data-pixel', pixelPreset.id);
root.setAttribute('data-seasonal', seasonal ? '1' : '0');
root.setAttribute('data-snow', snow ? '1' : '0');
applyPixelTheme(root, eff, accentObj, pixelPreset);
const ls = safeStorage();
if (ls) {
try {
ls.setItem(LS_THEME, getThemePref());
ls.setItem(LS_ACCENT, accentId);
ls.setItem(LS_DENSITY, density);
ls.setItem(LS_PIXEL, pixelPreset.id);
ls.setItem(LS_SEASONAL, seasonal ? '1' : '0');
ls.setItem(LS_SNOW, snow ? '1' : '0');
} catch (_) {}
}
for (const hook of themeHooks) {
try { hook(); } catch (_) {}
}
const fh = getFolioHost();
if (fh?.syncTheme) {
try { fh.syncTheme(); } catch (_) {}
}
}
function setTheme(pref) {
if (!THEMES.includes(pref)) return;
try { safeStorage()?.setItem(LS_THEME, pref); } catch (_) {}
getStore()?.setSettings?.({ theme: pref });
applyThemeAttributes();
}
function setAccent(accentId) {
if (!ACCENTS.some((a) => a.id === accentId)) return;
try { safeStorage()?.setItem(LS_ACCENT, accentId); } catch (_) {}
getStore()?.setSettings?.({ v10Accent: accentId });
applyThemeAttributes();
}
function setDensity(density) {
if (density !== 'compact' && density !== 'comfortable') return;
try { safeStorage()?.setItem(LS_DENSITY, density); } catch (_) {}
getStore()?.setSettings?.({ v10Density: density });
applyThemeAttributes();
}
function setPixel(pixelId) {
if (!PIXEL_STYLES.some((p) => p.id === pixelId)) return;
try { safeStorage()?.setItem(LS_PIXEL, pixelId); } catch (_) {}
getStore()?.setSettings?.({ v10Pixel: pixelId });
applyThemeAttributes();
}
function setSeasonal(enabled) {
const on = Boolean(enabled);
try { safeStorage()?.setItem(LS_SEASONAL, on ? '1' : '0'); } catch (_) {}
getStore()?.setSettings?.({ v10Seasonal: on });
applyThemeAttributes();
}
function setSnow(enabled) {
const on = Boolean(enabled);
try { safeStorage()?.setItem(LS_SNOW, on ? '1' : '0'); } catch (_) {}
getStore()?.setSettings?.({ v10Snow: on });
applyThemeAttributes();
}
let watcherInstalled = false;
function initThemeWatcher() {
applyThemeAttributes();
if (watcherInstalled) return;
try {
const mq = globalThis.matchMedia?.('(prefers-color-scheme: dark)');
if (mq?.addEventListener) {
watcherInstalled = true;
mq.addEventListener('change', () => {
if (getThemePref() === 'auto') applyThemeAttributes();
});
}
} catch (_) {}
}
Object.defineProperty(__exp, "registerThemeHook", { enumerable: true, get: () => registerThemeHook });
Object.defineProperty(__exp, "getThemePref", { enumerable: true, get: () => getThemePref });
Object.defineProperty(__exp, "resolveEffectiveTheme", { enumerable: true, get: () => resolveEffectiveTheme });
Object.defineProperty(__exp, "getAccentPref", { enumerable: true, get: () => getAccentPref });
Object.defineProperty(__exp, "getDensityPref", { enumerable: true, get: () => getDensityPref });
Object.defineProperty(__exp, "getPixelPref", { enumerable: true, get: () => getPixelPref });
Object.defineProperty(__exp, "getSeasonalPref", { enumerable: true, get: () => getSeasonalPref });
Object.defineProperty(__exp, "getSnowPref", { enumerable: true, get: () => getSnowPref });
Object.defineProperty(__exp, "applyPixelTheme", { enumerable: true, get: () => applyPixelTheme });
Object.defineProperty(__exp, "applyThemeAttributes", { enumerable: true, get: () => applyThemeAttributes });
Object.defineProperty(__exp, "setTheme", { enumerable: true, get: () => setTheme });
Object.defineProperty(__exp, "setAccent", { enumerable: true, get: () => setAccent });
Object.defineProperty(__exp, "setDensity", { enumerable: true, get: () => setDensity });
Object.defineProperty(__exp, "setPixel", { enumerable: true, get: () => setPixel });
Object.defineProperty(__exp, "setSeasonal", { enumerable: true, get: () => setSeasonal });
Object.defineProperty(__exp, "setSnow", { enumerable: true, get: () => setSnow });
Object.defineProperty(__exp, "initThemeWatcher", { enumerable: true, get: () => initThemeWatcher });
Object.defineProperty(__exp, "THEMES", { enumerable: true, get: () => THEMES });
Object.defineProperty(__exp, "ACCENTS", { enumerable: true, get: () => ACCENTS });
Object.defineProperty(__exp, "PIXEL_STYLES", { enumerable: true, get: () => PIXEL_STYLES });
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
__def("ui/pixel-icons.js", function(__req, __exp) {
const SVG_NS = 'http://www.w3.org/2000/svg';
const PIXEL_PALETTE = {
K: '#18141c',
W: '#ffffff',
Y: '#ffd166',
O: '#f97316',
R: '#e12d39',
P: '#f48fb1',
L: '#fbcfe8',
G: '#22c55e',
M: '#15803d',
C: '#38bdf8',
B: '#1d4ed8',
I: '#a5f3fc',
N: '#8f5633',
T: '#d6a36c',
V: '#c084fc',
S: '#94a3b8'
};
const SPRITES = {
spring: {
size: 12,
rows: [
'....KKKK....',
'...KPPLPK...',
'..KPWWWWPK..',
'.KPWKKKKWPK.',
'KPWKKYYKKWPK',
'KPWKYYYYKWPK',
'.KPWKKKKWPK.',
'..KPPYYPPK..',
'...KPKKPK...',
'....KGGK....',
'...KGMGGK...',
'....KKKK....'
]
},
summer: {
size: 12,
rows: [
'.....YY.....',
'.Y...YY...Y.',
'..Y.KKKK.Y..',
'...KYYYYK...',
'..KYYWWYYK..',
'YYKYWWWWYKYY',
'YYKYYYYYYKYY',
'..KYYYYYYK..',
'...KYYYYK...',
'..Y.KKKK.Y..',
'.Y...YY...Y.',
'.....YY.....'
]
},
autumn: {
size: 12,
rows: [
'.....KK.....',
'....KORK....',
'..KKORROKK..',
'.KORRYYRROK.',
'..KKORRROKK.',
'KKOORYYRROOK',
'KROOOYYOOORK',
'.KKROYYORKK.',
'...KROORK...',
'....KORK....',
'....KNNK....',
'.....KK.....'
]
},
winter: {
size: 12,
rows: [
'....W..W....',
'..I..CC..I..',
'...ICWWCI...',
'W.ICWKKWCI.W',
'.CCWCIICWCC.',
'..KCIWWICK..',
'..KCIWWICK..',
'.CCWCIICWCC.',
'W.ICWKKWCI.W',
'...ICWWCI...',
'..I..CC..I..',
'....W..W....'
]
},
auto: {
size: 12,
rows: [
'....KKKK....',
'...KPPCGK...',
'..KPPCCGGK..',
'.KPPCCCCGGK.',
'KKYYCCCCYYKK',
'KYYYY..YYYYK',
'KOYY....YYYK',
'KKOORRRRYYKK',
'.KOORRRRROK.',
'..KOORRRROK.',
'...KOOOOOK..',
'....KKKK....'
]
},
book: {
size: 10,
rows: [
'..KKKKKK..',
'.KNNNNNNK.',
'.KNYWWWNK.',
'.KNNNNNNK.',
'.KNWWWWWK.',
'.KNTTTTTK.',
'.KNWWWTWK.',
'.KNTTTTTK.',
'.KNNNNNNK.',
'..KKKKKK..'
]
},
calendar: {
size: 10,
rows: [
'..KK..KK..',
'.KRRRRRRK.',
'.KRRRRRRK.',
'.KWWWWWWK.',
'.KWCCWCCK.',
'.KWWWWWWK.',
'.KWCCWYYK.',
'.KWWWWWWK.',
'.KSSSSSSK.',
'..KKKKKK..'
]
},
hourglass: {
size: 10,
rows: [
'.KKKKKKKK.',
'.KTTTTTTK.',
'..KWWWWK..',
'...KYYK...',
'....KK....',
'....KK....',
'...KYYK...',
'..KYYYYK..',
'.KTTTTTTK.',
'.KKKKKKKK.'
]
},
flame: {
size: 10,
rows: [
'.....KK...',
'....KORK..',
'...KORK...',
'..KORYOK..',
'.KORYYYOK.',
'.KORWWWWK.',
'.KORYYYOK.',
'..KOOOOK..',
'...KKKK...',
'..........'
]
},
tag: {
size: 10,
rows: [
'.....KKKK.',
'....KVVWWK',
'...KVVVWK.',
'..KVVVVVK.',
'.KVVVVVK..',
'.KVVVVVK..',
'..KVVVK...',
'...KVK....',
'....K.....',
'..........'
]
},
sparkle: {
size: 10,
rows: [
'....KK....',
'....YY....',
'...YWWY...',
'..YYWWYY..',
'KYWWWWWWYK',
'.YYWWWWYY.',
'..YYWWYY..',
'...YWWY...',
'....YY....',
'....KK....'
]
},
bolt: {
size: 10,
rows: [
'.....KKKK.',
'....KYYYK.',
'...KYYWK..',
'..KYYWKK..',
'.KYYYYYYK.',
'.KKKKYYYK.',
'....KYYK..',
'...KYYK...',
'..KYKK....',
'..KK......'
]
},
village: {
size: 10,
rows: [
'.......KK.',
'....KK.SK.',
'...KRRKSK.',
'..KRRRRRK.',
'.KRRRRRRRK',
'KKTTTTTTTKK',
'.KTYYKNNK.',
'.KTTTKNNK.',
'.KTTTTTTK.',
'.KKKKKKKK.'
]
},
confetti: {
size: 10,
rows: [
'.R..Y...C.',
'..R..K..C.',
'...KKYK...',
'..KRRYYK..',
'.KROOYYYK.',
'.KROYYYYK.',
'KKOOOOOK..',
'.KKKKKK...',
'.G....V...',
'..G....P..'
]
},
scroll: {
size: 10,
rows: [
'..KKKKKKK.',
'.KTTTTTTWK',
'.KTPPPPWWK',
'.KTPWWPPWK',
'.KTWWWWWWK',
'.KTPPPPWWK',
'.KTTTTTTK.',
'KWWWWWWK..',
'.KKKKKK...',
'..........'
]
},
play: {
size: 10,
rows: [
'..KK......',
'..KGGK....',
'..KGGWK...',
'..KGGGGK..',
'..KGGGGWK.',
'..KGGGGWK.',
'..KGGGGK..',
'..KGGWK...',
'..KGGK....',
'..KK......'
]
},
quest: {
size: 10,
rows: [
'..KKKKKK..',
'.KYYYYYYK.',
'.KYKKKKYK.',
'.KYKWWKYK.',
'.KYKWWKYK.',
'.KYKWWKYK.',
'.KYKKKKYK.',
'.KYKWWKYK.',
'.KYYYYYYK.',
'..KKKKKK..'
]
},
alarm: {
size: 12,
rows: [
'.KK......KK.',
'KYYK.KK.KYYK',
'KYYKKKKKKYYK',
'.KKYYYYYYKK.',
'..KYYYYYYK..',
'.KYWWKKWWYK.',
'.KYWWKWWWYK.',
'.KYWWKWWWYK.',
'.KYWWWWKWYK.',
'..KYYYYYYK..',
'..KYYKKYYK..',
'.KK......KK.'
]
},
alarmRing: {
size: 12,
rows: [
'OKK......KKO',
'KRRK.KK.KRRK',
'.KKYYYYYYKK.',
'OKYYYYYYYYKO',
'.KYYYYYYYYK.',
'OKYWWKKWWYKO',
'.KYWWKWWWYK.',
'OKYWWKWKWYKO',
'.KYWWWWWWYK.',
'..KYYYYYYK..',
'.KKYYKKYYKK.',
'KK........KK'
]
}
};
const PIXEL_ICON_NAMES = Object.keys(SPRITES);
function createPixelIcon(name, size = 14) {
const spec = SPRITES[name] || SPRITES.sparkle;
const n = spec.size;
const doc = globalThis.document;
const svg = doc.createElementNS(SVG_NS, 'svg');
svg.setAttribute('viewBox', `0 0 ${n} ${n}`);
svg.setAttribute('width', String(size));
svg.setAttribute('height', String(size));
svg.setAttribute('shape-rendering', 'crispEdges');
svg.setAttribute('aria-hidden', 'true');
svg.setAttribute('class', `px-ico px-ico--${name}`);
for (let y = 0; y < spec.rows.length; y++) {
const row = spec.rows[y];
let x = 0;
while (x < row.length) {
const ch = row[x];
if (ch === '.' || !PIXEL_PALETTE[ch]) { x++; continue; }
let span = 1;
while (x + span < row.length && row[x + span] === ch) span++;
const rect = doc.createElementNS(SVG_NS, 'rect');
rect.setAttribute('x', String(x));
rect.setAttribute('y', String(y));
rect.setAttribute('width', String(span));
rect.setAttribute('height', '1');
rect.setAttribute('fill', PIXEL_PALETTE[ch]);
svg.appendChild(rect);
x += span;
}
}
return svg;
}
Object.defineProperty(__exp, "createPixelIcon", { enumerable: true, get: () => createPixelIcon });
Object.defineProperty(__exp, "PIXEL_ICON_NAMES", { enumerable: true, get: () => PIXEL_ICON_NAMES });
});
__def("core/loader.js", function(__req, __exp) {
const { getFolioHost, withRelayUrl } = __req("core/env.js");
const states = new Map();
function loadScriptOnce(key, relPath, isReady) {
if (isReady()) return Promise.resolve(true);
if (states.has(key)) return states.get(key);
const p = new Promise((resolve) => {
try {
const ver = globalThis.APP_BUILD ? `?v=${encodeURIComponent(globalThis.APP_BUILD)}` : '';
const sc = document.createElement('script');
sc.src = withRelayUrl(relPath + ver);
sc.async = true;
sc.onload = () => resolve(true);
sc.onerror = () => {
states.delete(key);
resolve(false);
};
document.head.appendChild(sc);
} catch (_) {
states.delete(key);
resolve(false);
}
});
states.set(key, p);
return p;
}
function isStudyLoaded() {
return Boolean(globalThis.__SP_V10_STUDY__);
}
function ensureStudyLoaded() {
return loadScriptOnce('study', 'dist/study.js', isStudyLoaded);
}
function ensureFolioLoaded() {
return loadScriptOnce('folio', 'folio/folio-bundle.js', () => Boolean(getFolioHost()?.mount));
}
function scheduleIdlePreload() {
const idle = globalThis.requestIdleCallback || ((fn) => setTimeout(fn, 200));
setTimeout(() => {
idle(() => {
ensureStudyLoaded();
});
}, 1200);
}
Object.defineProperty(__exp, "isStudyLoaded", { enumerable: true, get: () => isStudyLoaded });
Object.defineProperty(__exp, "ensureStudyLoaded", { enumerable: true, get: () => ensureStudyLoaded });
Object.defineProperty(__exp, "ensureFolioLoaded", { enumerable: true, get: () => ensureFolioLoaded });
Object.defineProperty(__exp, "scheduleIdlePreload", { enumerable: true, get: () => scheduleIdlePreload });
});
__def("ui/onboarding-shell.js", function(__req, __exp) {
const { ensureStudyLoaded } = __req("core/loader.js");
const { getStore } = __req("core/env.js");
const LS_ONBOARDED = 'sp.v10.onboarded';
function needsOnboardingFast(storeOverride) {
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
try { localStorage.setItem(LS_ONBOARDED, '1'); } catch (_) {}
try { store?.setSettings?.({ v10Onboarded: true }); } catch (_) {}
return false;
}
return true;
}
function maybeLaunchOnboardingLazy(opts = {}) {
if (!needsOnboardingFast(opts.store)) return false;
return ensureStudyLoaded().then((ok) => {
if (ok) return globalThis.__V10_MAYBE_ONBOARD__?.(opts);
return false;
});
}
function startOnboardingLazy(opts = {}) {
return ensureStudyLoaded().then((ok) => {
if (ok) return globalThis.__V10_START_ONBOARD__?.(opts);
return false;
});
}
Object.defineProperty(__exp, "maybeLaunchOnboardingLazy", { enumerable: true, get: () => maybeLaunchOnboardingLazy });
Object.defineProperty(__exp, "startOnboardingLazy", { enumerable: true, get: () => startOnboardingLazy });
});
__def("core/router.js", function(__req, __exp) {
const VALID_VIEWS = new Set(['home', 'today', 'tasks', 'timetable', 'notes', 'valley', 'study', 'settings']);
const TOOL_TO_STUDIO = {
calc: 'math', solver: 'math', ftable: 'math', graph: 'math', units: 'math', percent: 'math', basen: 'math', complex: 'math', stats: 'math',
gpacalc: 'records', report: 'records',
pomodoro: 'focus', stopwatch: 'focus', studylog: 'focus', habit: 'focus',
flashcards: 'recall', vocab: 'recall', mistakes: 'recall',
essay: 'writing', wordcount: 'writing', cite: 'writing',
dayplan: 'tasks:list', workload: 'tasks:forecast', matrix: 'tasks:matrix',
countdown: 'utilities:countdown', attendance: 'utilities:attendance', reading: 'utilities:reading',
formulas: 'utilities:formulas', elements: 'utilities:elements', subjects: 'utilities:subjects',
printhub: 'utilities:printhub', transfer: 'utilities:transfer', freetime: 'timetable', timetable: 'timetable'
};
function parseHash(hash) {
let raw = String(hash || '').replace(/^#\/?/, '').trim();
if (!raw) return { view: 'home', sub: '' };
try { raw = decodeURIComponent(raw); } catch (_) {}
const parts = raw.split('/');
const head = parts[0].toLowerCase();
const arg = (parts[1] || '').trim();
if (head === 'calendar') return { view: 'today', sub: arg };
if (head === 'homework') return { view: 'tasks', sub: arg === 'finished' ? 'done' : 'list' };
if (head === 'finished') return { view: 'tasks', sub: 'done' };
if (head === 'grades') return { view: 'study', sub: 'records' };
if (head === 'tools') return { view: 'study', sub: '' };
if (head === 'folio') return { view: 'notes', sub: arg };
if (head === 'changelog') return { view: 'settings', sub: 'about' };
if (head === 'tool') {
const mapped = TOOL_TO_STUDIO[arg];
if (!mapped) return { view: 'study', sub: '' };
if (mapped === 'timetable') return { view: 'timetable', sub: '' };
if (mapped.startsWith('tasks:')) return { view: 'tasks', sub: mapped.split(':')[1] };
return { view: 'study', sub: mapped };
}
if (VALID_VIEWS.has(head)) return { view: head, sub: arg };
return { view: 'home', sub: '' };
}
function formatHash(view, sub = '') {
return sub ? `#${view}/${encodeURIComponent(sub)}` : `#${view}`;
}
const VIEW_COLLECTIONS = {
home: new Set(['homework', 'todos', 'events', 'folio_note', 'subjects', 'settings']),
today: new Set(['homework', 'todos', 'events', 'timetable', 'periods', 'subjects', 'studySessions', 'settings']),
tasks: new Set(['homework', 'todos', 'subjects', 'studySessions', 'settings']),
timetable: new Set(['timetable', 'periods', 'subjects', 'settings']),
notes: new Set(['folio_note', 'folio_subject', 'folio_review', 'subjects', 'settings']),
valley: new Set(['homework', 'todos', 'timetable', 'periods', 'subjects', 'studySessions', 'folio_note', 'folio_subject', 'settings']),
study: new Set(['homework', 'studySessions', 'flashcards', 'vocab', 'mistakes', 'essays', 'habits', 'countdowns', 'attendance', 'reading', 'subjects', 'periods', 'timetable', 'settings']),
settings: new Set(['subjects', 'settings'])
};
function shouldRefreshView(view, collections) {
if (!Array.isArray(collections) || collections.length === 0) return true;
if (collections.includes('settings')) return true;
const relevant = VIEW_COLLECTIONS[view];
if (!relevant) return true;
return collections.some((c) => relevant.has(c));
}
class ViewScope {
constructor() {
this.ac = new AbortController();
this.cleanups = [];
}
get signal() {
return this.ac.signal;
}
onCleanup(fn) {
if (typeof fn === 'function') this.cleanups.push(fn);
}
dispose() {
try { this.ac.abort(); } catch (_) {}
while (this.cleanups.length) {
const fn = this.cleanups.pop();
try { fn(); } catch (_) {}
}
}
}
Object.defineProperty(__exp, "parseHash", { enumerable: true, get: () => parseHash });
Object.defineProperty(__exp, "formatHash", { enumerable: true, get: () => formatHash });
Object.defineProperty(__exp, "shouldRefreshView", { enumerable: true, get: () => shouldRefreshView });
Object.defineProperty(__exp, "ViewScope", { enumerable: true, get: () => ViewScope });
Object.defineProperty(__exp, "VALID_VIEWS", { enumerable: true, get: () => VALID_VIEWS });
});
__def("ui/toast.js", function(__req, __exp) {
const { el } = __req("ui/dom.js");
function showToast(msg, kind = '', opts = {}) {
const root = document.getElementById('toastRoot');
if (!root || !msg) return;
const hasAction = Boolean(opts.label && typeof opts.onClick === 'function');
if (!hasAction) {
for (const prev of Array.from(root.children)) {
if (prev.getAttribute?.('data-has-action') !== '1') {
prev.parentNode?.removeChild?.(prev);
}
}
}
const toast = el('div', {
className: `toast${kind ? ` toast--${kind}` : ''}`,
role: 'status',
'data-has-action': hasAction ? '1' : '0'
}, el('span', { text: msg }));
let timer = null;
const dismiss = () => {
if (timer) clearTimeout(timer);
if (toast.parentNode) toast.parentNode.removeChild(toast);
};
if (hasAction) {
const btn = el('button', {
type: 'button',
className: 'toast__action',
text: opts.label,
onClick: () => {
dismiss();
try { opts.onClick(); } catch (_) {}
}
});
toast.appendChild(btn);
}
root.appendChild(toast);
timer = setTimeout(dismiss, opts.duration || (opts.onClick ? 5200 : 3200));
}
Object.defineProperty(__exp, "showToast", { enumerable: true, get: () => showToast });
});
__def("ui/dialog.js", function(__req, __exp) {
const { el } = __req("ui/dom.js");
const { icon } = __req("ui/icons.js");
const { t } = __req("core/i18n.js");
let onClosedCb = null;
const activeClosers = new Set();
function isDialogOpen() {
return activeClosers.size > 0;
}
function closeAllDialogs() {
for (const fn of Array.from(activeClosers)) {
try { fn(); } catch (_) {}
}
}
function setOnDialogsClosed(fn) {
onClosedCb = typeof fn === 'function' ? fn : null;
}
function openDialog(opts) {
const root = document.getElementById('modalRoot') || document.body;
const ac = new AbortController();
const prevFocus = document.activeElement;
const backdrop = el('div', { className: 'modal-backdrop' });
const dlg = el('div', {
className: `dlg dlg--${opts.size || 'md'}`,
role: 'dialog',
'aria-modal': 'true',
'aria-label': opts.title || ''
});
let closed = false;
const close = () => {
if (closed) return;
closed = true;
activeClosers.delete(close);
ac.abort();
if (backdrop.parentNode) backdrop.parentNode.removeChild(backdrop);
if (prevFocus && typeof prevFocus.focus === 'function') {
try { prevFocus.focus({ preventScroll: true }); } catch (_) {}
}
if (activeClosers.size === 0 && onClosedCb) {
try { onClosedCb(); } catch (_) {}
}
};
activeClosers.add(close);
const head = el('div', 'dlg__head',
el('h3', { className: 'dlg__title', text: opts.title || '' }),
el('button', {
type: 'button',
className: 'iconbtn',
'aria-label': t('close'),
onClick: () => close()
}, icon('close', 17))
);
const body = el('div', 'dlg__body');
if (typeof opts.body === 'string') {
body.appendChild(el('p', { text: opts.body }));
} else if (opts.body) {
body.appendChild(opts.body);
}
dlg.appendChild(head);
dlg.appendChild(body);
const actions = Array.isArray(opts.actions) ? opts.actions : [];
if (actions.length) {
const foot = el('div', 'dlg__foot');
let submitBtn = null;
for (const act of actions) {
const cls = ['btn', 'btn--sm'];
if (act.kind === 'primary') cls.push('btn--primary');
else if (act.kind === 'danger') cls.push('btn--danger');
else if (act.kind === 'ghost') cls.push('btn--ghost');
if (act.apart) cls.push('dlg__apart');
const btn = el('button', {
type: 'button',
className: cls.join(' '),
text: act.label,
onClick: () => {
if (typeof act.onClick === 'function') {
const res = act.onClick(body, close);
if (res !== false) close();
} else {
close();
}
}
});
if (act.submit) submitBtn = btn;
foot.appendChild(btn);
}
dlg.appendChild(foot);
body.addEventListener('keydown', (e) => {
if (e.key === 'Enter' && !e.isComposing && submitBtn && e.target?.tagName !== 'TEXTAREA') {
e.preventDefault();
submitBtn.click();
}
}, { signal: ac.signal });
}
backdrop.addEventListener('click', (e) => {
if (e.target === backdrop) close();
}, { signal: ac.signal });
globalThis.addEventListener('keydown', (e) => {
if (e.key === 'Escape') {
e.preventDefault();
close();
return;
}
if (e.key === 'Tab') {
const list = Array.from(dlg.querySelectorAll(
'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
)).filter((elNode) => elNode.offsetParent !== null || elNode === document.activeElement);
if (!list.length) {
e.preventDefault();
return;
}
const first = list[0];
const last = list[list.length - 1];
const cur = document.activeElement;
if (e.shiftKey) {
if (cur === first || !dlg.contains(cur)) {
e.preventDefault();
last.focus();
}
} else if (cur === last || !dlg.contains(cur)) {
e.preventDefault();
first.focus();
}
}
}, { signal: ac.signal });
backdrop.appendChild(dlg);
root.appendChild(backdrop);
const autofocusEl = dlg.querySelector('[autofocus], input, select, textarea');
if (autofocusEl && typeof autofocusEl.focus === 'function') {
setTimeout(() => { try { autofocusEl.focus(); } catch (_) {} }, 10);
}
return close;
}
function confirmDialog({ title, message, confirmLabel, kind = 'danger' }) {
return new Promise((resolve) => {
let settled = false;
const done = (v) => {
if (!settled) {
settled = true;
resolve(v);
}
};
openDialog({
title,
body: message,
size: 'sm',
actions: [
{ label: t('cancel'), onClick: () => done(false) },
{ label: confirmLabel || t('save'), kind, submit: true, onClick: () => done(true) }
]
});
});
}
Object.defineProperty(__exp, "isDialogOpen", { enumerable: true, get: () => isDialogOpen });
Object.defineProperty(__exp, "closeAllDialogs", { enumerable: true, get: () => closeAllDialogs });
Object.defineProperty(__exp, "setOnDialogsClosed", { enumerable: true, get: () => setOnDialogsClosed });
Object.defineProperty(__exp, "openDialog", { enumerable: true, get: () => openDialog });
Object.defineProperty(__exp, "confirmDialog", { enumerable: true, get: () => confirmDialog });
});
__def("core/parser.js", function(__req, __exp) {
const { getStore, getU } = __req("core/env.js");
const { isZh } = __req("core/i18n.js");
const HW_PRIORITIES = ['ui', 'i', 'u', 'normal', 'low'];
const TODO_PRIORITIES = ['high', 'normal', 'low'];
const CATEGORIES = ['homework', 'test', 'project', 'exam'];
function normalizePriority(priority, targetKind) {
const key = String(priority || '').toLowerCase();
if (targetKind === 'homework') {
if (key === 'ui' || key === 'high' || key === 'urgent') return 'ui';
if (key === 'i' || key === 'u' || key === 'low') return key;
return 'normal';
}
if (key === 'ui' || key === 'i' || key === 'u' || key === 'high' || key === 'urgent') return 'high';
if (key === 'low') return 'low';
return 'normal';
}
const CAT_LABELS_EN = { homework: 'Homework', test: 'Quiz / Test', project: 'Project', exam: 'Midterm / Final' };
const CAT_LABELS_ZH = { homework: '作业', test: '测验', project: '项目', exam: '期中/期末' };
function catLabel(cat, zh = isZh()) {
const map = zh ? CAT_LABELS_ZH : CAT_LABELS_EN;
return map[cat] || map.homework;
}
function guessSubjectId(text, subjects) {
const t = ' ' + String(text || '').toLowerCase() + ' ';
if (t.trim().length < 2) return '';
const hits = (subjects || []).filter((sub) => [sub.name, sub.nameZh, sub.code].some((rawN) => {
const n = String(rawN || '').toLowerCase().trim();
if (!n) return false;
if (/[\u4e00-\u9fff]/.test(n)) return t.includes(n);
const esc = n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
return new RegExp(`[^a-z0-9]${esc}[^a-z0-9]`).test(t);
}));
return hits.length === 1 ? hits[0].id : '';
}
function parseQuickLine(rawText, deps = {}) {
const store = deps.store || getStore();
const u = deps.u || getU();
const zh = deps.zh !== undefined ? deps.zh : isZh();
const raw = String(rawText || '').trim();
let rest = raw;
const badges = [];
let subjectId = '';
let dueDate = '';
let duePhrase = '';
let timeStr = '';
let timePhrase = '';
let estMinutes = 0;
let priority = '';
let hwPriority = '';
let category = '';
let ambiguity = null;
const baseDay = u.today();
const strip = (re) => {
let matched = null;
rest = rest.replace(re, (...args) => {
if (!matched) matched = args;
return ' ';
});
return matched;
};
const catMap = {
exam: 'exam', test: 'test', quiz: 'test', project: 'project', proj: 'project', essay: 'project',
hw: 'homework', homework: 'homework', reading: 'homework', read: 'homework', lab: 'homework', worksheet: 'homework',
'考试': 'exam', '大考': 'exam', '测验': 'test', '小测': 'test', '项目': 'project', '论文': 'project', '作业': 'homework', '实验': 'homework', '阅读': 'homework'
};
const catMatch = strip(/(?:^|\s)#(exam|test|quiz|project|proj|essay|hw|homework|reading|read|lab|worksheet|考试|大考|测验|小测|项目|论文|作业|实验|阅读)(?=\s|$)/i);
if (catMatch) {
category = catMap[catMatch[1].toLowerCase()] || 'homework';
badges.push({ kind: 'category', value: category, label: catLabel(category, zh) });
}
const nlp = globalThis.__LANDSCAPE_NLP__;
if (nlp?.parseTemporal) {
const temp = nlp.parseTemporal(rest, { baseDay, now: deps.now, zh, disambigChoice: deps.disambigChoice });
rest = temp.rest;
dueDate = temp.dueDate;
duePhrase = temp.duePhrase;
timeStr = temp.timeStr;
timePhrase = temp.timePhrase;
estMinutes = temp.estMinutes;
priority = temp.priority;
hwPriority = temp.hwPriority;
ambiguity = temp.ambiguity || null;
if (priority) {
badges.push({
kind: 'priority',
value: hwPriority === 'i' ? 'important' : priority,
label: hwPriority === 'i'
? (zh ? '重要' : 'Important')
: priority === 'high'
? (zh ? '高优先级' : 'High priority')
: (zh ? '低优先级' : 'Low priority')
});
}
if (estMinutes > 0) {
badges.push({
kind: 'estMinutes',
value: estMinutes,
label: estMinutes >= 60 && estMinutes % 60 === 0
? `${estMinutes / 60}${zh ? ' 小时' : 'h'}`
: `${estMinutes}${zh ? ' 分钟' : 'm'}`
});
}
if (dueDate) {
const dDiff = u.diffDays(baseDay, dueDate);
const sameYear = dueDate.slice(0, 4) === baseDay.slice(0, 4);
const shortFmt = !sameYear && u.formatDate
? u.formatDate(dueDate, zh ? 'zh' : 'en', { day: 'numeric', month: 'short', year: 'numeric' })
: (u.formatDateShort ? u.formatDateShort(dueDate, zh ? 'zh' : 'en') : dueDate);
const dueLabel = dDiff === 0 ? (zh ? '今天' : 'Today')
: dDiff === 1 ? (zh ? '明天' : 'Tomorrow')
: (zh && dDiff === 2) ? '后天'
: shortFmt;
badges.push({ kind: 'dueDate', value: dueDate, label: dueLabel });
}
if (timeStr) {
badges.push({ kind: 'time', value: timeStr, label: timeStr });
}
} else {
const pm = strip(/(?:^|\s)(!!|!high|!urgent|!low|!)(?=\s|$)/i);
if (pm) {
const k = pm[1].toLowerCase();
const rp = k === '!low' ? 'low' : (k === '!' ? 'i' : 'high');
priority = normalizePriority(rp, 'todo');
hwPriority = normalizePriority(rp, 'homework');
}
const dm = strip(/(?:^|\s)(\d+)\s*(h|hr|m|min|小时|分钟)(?=\s|$)/i);
if (dm) estMinutes = Math.max(5, Math.min(480, Math.round(parseFloat(dm[1]) * (/^(?:h|小时)/i.test(dm[2]) ? 60 : 1))));
const tm = strip(/(?:^|\s)(\d{4}-\d{2}-\d{2}|today|tmw|今天|明天)(?=\s|$)/i);
if (tm) {
const v = tm[1].toLowerCase();
dueDate = /^\d{4}-/.test(v) ? v : u.addDays(baseDay, (v === 'tmw' || v === '明天') ? 1 : 0);
}
}
const subjects = store?.activeSubjects ? store.activeSubjects() : [];
subjectId = nlp?.resolveSubject ? nlp.resolveSubject(raw, rest, store) : guessSubjectId(raw, subjects);
if (subjectId && store?.subjectById) {
const subObj = store.subjectById(subjectId);
if (subObj) {
const label = store.subjectName ? store.subjectName(subjectId) : (subObj.name || '');
if (label) badges.unshift({ kind: 'subject', value: subjectId, label });
}
}
const cleaned = rest.replace(/\s+/g, ' ').trim();
return {
raw,
title: cleaned || raw,
subjectId,
dueDate,
duePhrase,
timeStr,
timePhrase,
estMinutes,
category,
priority,
hwPriority,
ambiguity,
badges
};
}
Object.defineProperty(__exp, "normalizePriority", { enumerable: true, get: () => normalizePriority });
Object.defineProperty(__exp, "catLabel", { enumerable: true, get: () => catLabel });
Object.defineProperty(__exp, "guessSubjectId", { enumerable: true, get: () => guessSubjectId });
Object.defineProperty(__exp, "parseQuickLine", { enumerable: true, get: () => parseQuickLine });
Object.defineProperty(__exp, "HW_PRIORITIES", { enumerable: true, get: () => HW_PRIORITIES });
Object.defineProperty(__exp, "TODO_PRIORITIES", { enumerable: true, get: () => TODO_PRIORITIES });
Object.defineProperty(__exp, "CATEGORIES", { enumerable: true, get: () => CATEGORIES });
});
__def("core/tasks.js", function(__req, __exp) {
const { getStore, getU } = __req("core/env.js");
const { normalizePriority } = __req("core/parser.js");
function getUnifiedTasks(filter = {}, deps = {}) {
const store = deps.store || getStore();
if (!store) return [];
if (typeof store.unifiedTasks === 'function') {
return store.unifiedTasks(filter);
}
return [];
}
function setTaskDone(task, done, deps = {}) {
const store = deps.store || getStore();
const col = task.kind === 'todo' ? 'todos' : 'homework';
if (col === 'todos') {
const prevDone = !!task.raw?.done;
const prevCompletedAt = task.raw?.completedAt || '';
store.patch('todos', task.id, {
done: !!done,
completedAt: done ? new Date().toISOString() : ''
});
return () => store.patch('todos', task.id, { done: prevDone, completedAt: prevCompletedAt });
}
const prevStatus = task.raw?.status || 'todo';
const prevCompletedAt = task.raw?.completedAt || '';
store.patch('homework', task.id, {
status: done ? 'done' : 'todo',
completedAt: done ? new Date().toISOString() : ''
});
return () => store.patch('homework', task.id, { status: prevStatus, completedAt: prevCompletedAt });
}
function deferTask(task, targetDay, deps = {}) {
const store = deps.store || getStore();
const col = task.kind === 'todo' ? 'todos' : 'homework';
const prevDue = task.raw?.dueDate || '';
store.patch(col, task.id, { dueDate: targetDay });
return () => store.patch(col, task.id, { dueDate: prevDue });
}
function rescheduleOverdue(targetDay, deps = {}) {
const store = deps.store || getStore();
const u = deps.u || getU();
const today = u.today();
const overdue = getUnifiedTasks({ includeDone: false }, { store }).filter(
(t) => t.dueDate && t.dueDate < today
);
const previous = overdue.map((t) => ({
col: t.kind === 'todo' ? 'todos' : 'homework',
id: t.id,
prevDue: t.raw?.dueDate || ''
}));
previous.forEach((item) => {
store.patch(item.col, item.id, { dueDate: targetDay });
});
return {
count: previous.length,
undo: () => {
previous.forEach((item) => store.patch(item.col, item.id, { dueDate: item.prevDue }));
}
};
}
function createTaskFromParsed(parsed, kind, overrides = {}, deps = {}) {
const store = deps.store || getStore();
const u = deps.u || getU();
const title = (overrides.title || parsed.title || parsed.raw || '').trim();
if (!title) return null;
const subjectId = overrides.subjectId !== undefined ? overrides.subjectId : (parsed.subjectId || '');
const dueDate = overrides.dueDate !== undefined ? overrides.dueDate : (parsed.dueDate || u.today());
const rawPri = overrides.priority || (kind === 'homework' ? parsed.hwPriority : parsed.priority) || 'normal';
if (kind === 'todo') {
return store.add('todos', {
title,
subjectId,
dueDate,
priority: normalizePriority(rawPri, 'todo'),
estMinutes: overrides.estMinutes || parsed.estMinutes || 20,
done: false,
createdAt: new Date().toISOString()
});
}
return store.add('homework', {
title,
desc: '',
subjectId,
category: overrides.category || parsed.category || 'homework',
assignedDate: u.today(),
dueDate,
dueTime: '',
priority: normalizePriority(rawPri, 'homework'),
tags: [],
labels: [],
estMinutes: overrides.estMinutes || parsed.estMinutes || store.settings().defaultEstimate || 30,
subtasks: [],
status: 'todo',
createdAt: new Date().toISOString()
});
}
function computeEffortBudget(dayKey, capMins, deps = {}) {
const store = deps.store || getStore();
const u = deps.u || getU();
const s = store.settings();
const cap = Math.max(30, Math.min(360, Number(capMins || s.dailyCapMins || 90)));
const allOpen = getUnifiedTasks({ includeDone: false }, { store });
const dueTonight = allOpen.filter((t) => !t.dueDate || t.dueDate <= dayKey);
const overdue = allOpen.filter((t) => t.dueDate && t.dueDate < dayKey);
const openMins = dueTonight.reduce((sum, t) => sum + (Number(t.estMinutes) || 20), 0);
const sessions = store.all('studySessions').filter((x) => !x._del && x.date === dayKey);
const focusedTodayMins = sessions.reduce((sum, x) => sum + (Number(x.minutes) || 0), 0);
const ratio = cap > 0 ? openMins / cap : 0;
const status = openMins === 0 ? 'clear' : (ratio <= 0.78 ? 'calm' : ratio <= 1.05 ? 'steady' : 'heavy');
const weekAgo = u.addDays(dayKey, -6);
const weekFocusMins = store.all('studySessions')
.filter((x) => !x._del && x.date && x.date >= weekAgo && x.date <= dayKey)
.reduce((sum, x) => sum + (Number(x.minutes) || 0), 0);
const completedCount = getUnifiedTasks({ includeDone: true }, { store })
.filter((t) => t.done && (!t.raw?.completedAt || String(t.raw.completedAt).slice(0, 10) >= weekAgo)).length;
const future = allOpen.filter((t) => t.dueDate && t.dueDate > dayKey);
const orderedQueue = dueTonight.concat(future);
return {
openMins,
capMins: cap,
ratio,
status,
overdueCount: overdue.length,
dueTonightCount: dueTonight.length,
focusedTodayMins,
weekFocusMins,
completedCount,
topQueue: orderedQueue.slice(0, 3)
};
}
Object.defineProperty(__exp, "getUnifiedTasks", { enumerable: true, get: () => getUnifiedTasks });
Object.defineProperty(__exp, "setTaskDone", { enumerable: true, get: () => setTaskDone });
Object.defineProperty(__exp, "deferTask", { enumerable: true, get: () => deferTask });
Object.defineProperty(__exp, "rescheduleOverdue", { enumerable: true, get: () => rescheduleOverdue });
Object.defineProperty(__exp, "createTaskFromParsed", { enumerable: true, get: () => createTaskFromParsed });
Object.defineProperty(__exp, "computeEffortBudget", { enumerable: true, get: () => computeEffortBudget });
});
__def("core/valley-state.js", function(__req, __exp) {
const { getStore } = __req("core/env.js");
const VALLEY_SEASONS = ['spring', 'summer', 'autumn', 'winter'];
const LS_VALLEY_ON = 'sp.v10.valley';
const LS_VALLEY_SEASON = 'sp.v10.valley_season';
function getValleyPref() {
try {
const ls = localStorage.getItem(LS_VALLEY_ON);
if (ls === '0') return false;
if (ls === '1') return true;
} catch (_) {}
const st = getStore()?.settings?.()?.v10Valley;
return st !== false;
}
function setValleyPref(enabled) {
const on = Boolean(enabled);
try { localStorage.setItem(LS_VALLEY_ON, on ? '1' : '0'); } catch (_) {}
try { getStore()?.setSettings?.({ v10Valley: on }); } catch (_) {}
return on;
}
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
function claimQuestBonus(storeOverride) {
const store = storeOverride || getStore();
const st = store?.settings?.() || {};
const nextBonus = Math.min(4, (Number(st.valleyQuestBonus) || 0) + 1);
const curFloor = Number(st.valleyFloor) || 0;
const nextFloor = Math.min(4, Math.max(curFloor + 1, nextBonus));
try { localStorage.setItem(LS_QUEST_BONUS, '1'); } catch (_) {}
try {
store?.setSettings?.({
valleyQuestBonus: nextBonus,
valleyFloor: nextFloor,
valleyLushTrees: true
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
for (const ss of sess) {
const mins = Math.max(0, Number(ss.minutes) || 0);
const dk = String(ss.date || ss.createdAt || '').slice(0, 10);
if (!dk || daysBetweenKeys(dk, today) <= 7) {
focusMinsWeek += mins;
const b = ensureSubj(ss.subjectId);
if (b) b.focusMins += mins;
}
if (mins >= 10) doneLifetime++;
}
const effortMood = focusRunning ? 'focused' : (overdueTasks >= 2 ? 'busy' : 'calm');
const rollingScore = doneRecent * 2 + Math.floor(focusMinsWeek / 20);
const rawTier = rollingScore >= 24 ? 4 : rollingScore >= 14 ? 3 : rollingScore >= 6 ? 2 : rollingScore >= 1 ? 1 : 0;
const st = store?.settings?.() || {};
const questBonus = Number(st.valleyQuestBonus) || 0;
let lsLush = false;
try { lsLush = localStorage.getItem(LS_QUEST_BONUS) === '1'; } catch (_) {}
const lushTrees = Boolean(st.valleyLushTrees || questBonus > 0 || lsLush);
const savedFloor = Number(st.valleyFloor) || 0;
const earnedFloor = doneLifetime >= 12 ? 2 : doneLifetime >= 4 ? 1 : 0;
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
function formatValleyStatus(vState, zh = false) {
if (!vState) return '';
if (vState.companionPosture === 'reading_together') {
return zh
? 'Milo 和 Pip 正安静地在炉火旁陪你自习。'
: 'Milo & Pip are studying quietly beside you by the hearth.';
}
if (vState.clocktower?.status === 'class_soon' && vState.clocktower.upcomingSubject) {
const { name } = vState.clocktower.upcomingSubject;
const m = vState.clocktower.minsUntil ?? 10;
return zh
? `Milo 戴上了${name}围巾 — ${m}分钟后上课。`
: `Milo put on a ${name} scarf — class starts in ${m}m.`;
}
if (vState.prosperityTier >= 4) {
return zh
? '山谷繁荣 4 阶 · 小猫 Nori 正在暮色灯笼旁打盹。'
: 'Valley Hearth Tier 4 · Valley cat Nori is napping by the dusk lanterns.';
}
if (vState.prosperityTier >= 3) {
return zh
? '山谷繁荣 3 阶 · 季节手作小摊已温暖开张。'
: 'Valley Hearth Tier 3 · Seasonal craft stall is open.';
}
if (vState.effortMood === 'busy') {
return zh
? 'Milo 正抱着一叠课本稳稳前行 — 可在上方轻松顺延任务。'
: 'Milo is carrying a neat book stack — forgive or defer overdue tasks anytime.';
}
return zh
? `山谷繁荣 ${vState.prosperityTier} 阶 · 小镇安宁静候。`
: `Valley Hearth Tier ${vState.prosperityTier} · The village waits calmly at your pace.`;
}
Object.defineProperty(__exp, "getValleyPref", { enumerable: true, get: () => getValleyPref });
Object.defineProperty(__exp, "setValleyPref", { enumerable: true, get: () => setValleyPref });
Object.defineProperty(__exp, "getValleySeasonPref", { enumerable: true, get: () => getValleySeasonPref });
Object.defineProperty(__exp, "setValleySeasonOverride", { enumerable: true, get: () => setValleySeasonOverride });
Object.defineProperty(__exp, "claimQuestBonus", { enumerable: true, get: () => claimQuestBonus });
Object.defineProperty(__exp, "getActiveValleySeason", { enumerable: true, get: () => getActiveValleySeason });
Object.defineProperty(__exp, "computeValleyState", { enumerable: true, get: () => computeValleyState });
Object.defineProperty(__exp, "formatValleyStatus", { enumerable: true, get: () => formatValleyStatus });
Object.defineProperty(__exp, "VALLEY_SEASONS", { enumerable: true, get: () => VALLEY_SEASONS });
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
if (resting) return zh ? '休息一下…' : 'Resting a moment...';
if (slot === 'focus') return zh ? '正安静地陪你自习。' : 'Studying right beside you.';
if (character === 'nori') return zh ? '安静的喘息角落。' : 'Quiet space to breathe.';
if (character === 'milo') {
const up = vState?.clocktower?.upcomingSubject;
const m = vState?.clocktower?.minsUntil;
if (up && m) {
return zh ? `${up.name} ${m}分钟后上课，围巾已备好。` : `${up.name} in ${m}m - scarf ready.`;
}
return zh ? '课程开始时我会帮你盯紧时钟。' : "Whenever classes start, I'll watch the clock.";
}
return zh ? '记下一小行就够啦。' : 'One small line is enough.';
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
__def("ui/focus-dock.js", function(__req, __exp) {
const { el } = __req("ui/dom.js");
const { t } = __req("core/i18n.js");
const { getStore, getU } = __req("core/env.js");
const { showToast } = __req("ui/toast.js");
const { setTaskDone } = __req("core/tasks.js");
const { mountNpcPerch } = __req("ui/npc-perch.js");
const { playSuccessChime } = __req("core/audio.js");
const SS_KEY = 'sp.v10.focus';
const state = {
task: null,
totalSec: 1500,
remainSec: 1500,
running: false,
breathingSec: 0,
endAt: 0,
breathEndAt: 0,
timerId: null,
dockEl: null,
timeEl: null,
toggleBtn: null,
titleEl: null,
dotEl: null
};
let onChangeCb = null;
let visBound = false;
function persistSession() {
try {
if (!state.task) {
globalThis.sessionStorage?.removeItem(SS_KEY);
return;
}
globalThis.sessionStorage?.setItem(SS_KEY, JSON.stringify({
task: state.task,
totalSec: state.totalSec,
remainSec: state.remainSec,
running: state.running,
breathingSec: state.breathingSec,
endAt: state.endAt,
breathEndAt: state.breathEndAt
}));
} catch (_) {}
}
function syncFromClock() {
if (!state.running || !state.task) return;
const now = Date.now();
if (state.breathingSec > 0 && state.breathEndAt > 0) {
const remBreath = Math.ceil((state.breathEndAt - now) / 1000);
if (remBreath > 0) {
state.breathingSec = remBreath;
} else {
const spillover = Math.max(0, Math.floor((now - state.breathEndAt) / 1000));
state.breathingSec = 0;
state.breathEndAt = 0;
state.endAt = now + Math.max(0, state.remainSec - spillover) * 1000;
state.remainSec = Math.max(0, Math.ceil((state.endAt - now) / 1000));
}
} else if (state.endAt > 0) {
state.remainSec = Math.max(0, Math.ceil((state.endAt - now) / 1000));
}
if (state.breathingSec === 0 && state.remainSec === 0) {
state.running = false;
state.endAt = 0;
stopInterval();
persistSession();
playSuccessChime();
showToast(t('focus_finished', { title: state.task.title || t('focus_btn') }), 'ok');
}
}
function bindVisibilitySync() {
if (visBound) return;
visBound = true;
globalThis.document?.addEventListener?.('visibilitychange', () => {
if (globalThis.document?.visibilityState === 'visible' && state.running && state.task) {
syncFromClock();
if (state.dockEl) updateDockDom();
onChangeCb?.();
}
});
}
function restoreFocusSession() {
bindVisibilitySync();
if (state.task) return false;
try {
const raw = globalThis.sessionStorage?.getItem(SS_KEY);
if (!raw) return false;
const saved = JSON.parse(raw);
if (!saved || !saved.task) return false;
state.task = saved.task;
state.totalSec = Math.max(60, Number(saved.totalSec) || 1500);
state.remainSec = Math.max(0, Number(saved.remainSec) ?? state.totalSec);
state.breathingSec = Math.max(0, Number(saved.breathingSec) || 0);
state.endAt = Number(saved.endAt) || 0;
state.breathEndAt = Number(saved.breathEndAt) || 0;
state.running = Boolean(saved.running);
if (state.running) {
syncFromClock();
renderDock();
if (state.running) ensureTicking();
} else {
renderDock();
}
return true;
} catch (_) {
return false;
}
}
function setFocusChangeHandler(cb) {
onChangeCb = typeof cb === 'function' ? cb : null;
}
function getFocusSnapshot() {
return {
task: state.task,
totalSec: state.totalSec,
remainSec: state.remainSec,
running: state.running,
breathingSec: state.breathingSec
};
}
function fmtTimer(sec) {
const s = Math.max(0, Math.floor(sec || 0));
const m = Math.floor(s / 60);
const r = s % 60;
return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}
function stopInterval() {
if (state.timerId) {
clearInterval(state.timerId);
state.timerId = null;
}
}
function stopFocusSession() {
stopInterval();
state.task = null;
state.running = false;
state.breathingSec = 0;
state.endAt = 0;
state.breathEndAt = 0;
persistSession();
if (state.dockEl?.parentNode) state.dockEl.parentNode.removeChild(state.dockEl);
state.dockEl = null;
document.body?.removeAttribute('data-focus-open');
onChangeCb?.();
}
function toggleFocusRunning() {
if (!state.task) return;
const now = Date.now();
if (state.running) syncFromClock();
if (state.breathingSec > 0) {
state.breathingSec = 0;
state.breathEndAt = 0;
state.running = true;
state.endAt = now + state.remainSec * 1000;
} else {
if (!state.running && state.remainSec <= 0) state.remainSec = state.totalSec;
state.running = !state.running;
state.endAt = state.running ? now + state.remainSec * 1000 : 0;
}
persistSession();
if (state.running) ensureTicking();
else stopInterval();
renderDock();
onChangeCb?.();
}
function completeFocusSession() {
const task = state.task;
if (!task) return;
syncFromClock();
const store = getStore();
const u = getU();
const elapsedSec = Math.max(0, state.totalSec - state.remainSec);
const elapsedMin = Math.max(1, Math.round(elapsedSec / 60));
store.add('studySessions', {
subjectId: task.subjectId || '',
minutes: elapsedMin,
date: u.today(),
note: task.title || '',
createdAt: new Date().toISOString()
});
if (task.id && task.kind !== 'free') {
const col = task.kind === 'todo' ? 'todos' : 'homework';
const raw = store.get(col, task.id);
if (raw) {
setTaskDone({ id: task.id, kind: task.kind, raw }, true, { store });
}
}
const label = task.title || t('focus_btn');
stopFocusSession();
globalThis.__notifyStudyValley?.('milestone');
showToast(t('focus_logged', { m: elapsedMin, title: label }), 'ok');
}
function ensureTicking() {
stopInterval();
bindVisibilitySync();
state.timerId = setInterval(() => {
if (!state.running || !state.task) return;
syncFromClock();
if (state.dockEl) updateDockDom();
onChangeCb?.();
}, 1000);
}
function breathLabel(sec) {
if (sec >= 7) return t('breath_inhale');
if (sec >= 5) return t('breath_hold');
return t('breath_exhale');
}
function updateDockDom() {
if (!state.dockEl || !state.task) return;
const store = getStore();
state.dockEl.setAttribute('data-breathing', state.breathingSec > 0 ? '1' : '0');
state.dotEl.style.background = state.task.subjectId && store?.subjectColor
? store.subjectColor(state.task.subjectId)
: 'var(--accent)';
if (state.breathingSec > 0) {
state.titleEl.textContent = breathLabel(state.breathingSec);
state.timeEl.textContent = `${state.breathingSec}s`;
state.toggleBtn.textContent = t('breath_skip');
} else {
state.titleEl.textContent = state.task.title || t('focus_btn');
state.timeEl.textContent = fmtTimer(state.remainSec);
state.toggleBtn.textContent = state.running ? t('focus_pause') : t('focus_resume');
}
}
function renderDock() {
if (!state.task) return;
if (!state.dockEl) {
state.dotEl = el('span', 'focusdock__dot');
state.titleEl = el('span', 'focusdock__title');
state.timeEl = el('span', 'focusdock__time');
state.toggleBtn = el('button', {
type: 'button',
className: 'btn btn--xs',
onClick: () => toggleFocusRunning()
});
const doneBtn = el('button', {
type: 'button',
className: 'btn btn--xs btn--primary',
text: t('focus_done'),
onClick: () => completeFocusSession()
});
const closeBtn = el('button', {
type: 'button',
className: 'btn btn--xs btn--ghost',
'aria-label': t('close'),
text: '✕',
onClick: () => stopFocusSession()
});
state.dockEl = el('div', {
id: 'focus-dock',
className: 'focusdock',
role: 'region',
'aria-label': t('focus_btn')
},
el('div', 'focusdock__info', state.dotEl, state.titleEl, state.timeEl),
el('div', 'focusdock__actions', state.toggleBtn, doneBtn, closeBtn));
mountNpcPerch(state.dockEl, { character: 'milo', slot: 'focus' });
document.body.appendChild(state.dockEl);
}
document.body?.setAttribute('data-focus-open', '1');
updateDockDom();
}
function startFocusTask(task) {
if (!task) return;
const mins = Math.max(5, Math.min(90, Math.round(Number(task.estMinutes) || 25)));
const now = Date.now();
state.task = {
id: task.id || 'free',
kind: task.kind || 'homework',
title: String(task.title || t('focus_btn')),
subjectId: task.subjectId || '',
estMinutes: mins
};
state.totalSec = mins * 60;
state.remainSec = state.totalSec;
state.breathingSec = task.withBreath ? 10 : 0;
state.breathEndAt = state.breathingSec ? now + state.breathingSec * 1000 : 0;
state.endAt = state.breathingSec ? 0 : now + state.remainSec * 1000;
state.running = true;
persistSession();
renderDock();
ensureTicking();
onChangeCb?.();
}
function getFocusState() {
return {
active: Boolean(state.task),
running: Boolean(state.running),
title: state.task?.title || '',
totalSec: state.totalSec,
remainSec: state.remainSec,
elapsedMin: Math.max(0, Math.floor((state.totalSec - state.remainSec) / 60))
};
}
Object.defineProperty(__exp, "syncFromClock", { enumerable: true, get: () => syncFromClock });
Object.defineProperty(__exp, "restoreFocusSession", { enumerable: true, get: () => restoreFocusSession });
Object.defineProperty(__exp, "setFocusChangeHandler", { enumerable: true, get: () => setFocusChangeHandler });
Object.defineProperty(__exp, "getFocusSnapshot", { enumerable: true, get: () => getFocusSnapshot });
Object.defineProperty(__exp, "fmtTimer", { enumerable: true, get: () => fmtTimer });
Object.defineProperty(__exp, "stopFocusSession", { enumerable: true, get: () => stopFocusSession });
Object.defineProperty(__exp, "toggleFocusRunning", { enumerable: true, get: () => toggleFocusRunning });
Object.defineProperty(__exp, "completeFocusSession", { enumerable: true, get: () => completeFocusSession });
Object.defineProperty(__exp, "startFocusTask", { enumerable: true, get: () => startFocusTask });
Object.defineProperty(__exp, "getFocusState", { enumerable: true, get: () => getFocusState });
});
__def("ui/tag-drag.js", function(__req, __exp) {
const { el } = __req("ui/dom.js");
const { createPixelIcon } = __req("ui/pixel-icons.js");
const DUE_STRIP_RE = /(?:^|\s)(today|tod|tonight|tmw|tmrw|tomorrow|wknd|weekend|mon|monday|tue|tuesday|wed|wednesday|thu|thursday|fri|friday|sat|saturday|sun|sunday|今天|今日|今晚|明天|明日|后天|下周一|周末)(?=\s|$)/gi;
const EST_STRIP_RE = /(?:^|\s)(\d+\s*(?:m|h|min|mins|hr|hrs|分钟|小时))(?=\s|$)/gi;
const PRI_STRIP_RE = /(?:^|\s)(!!|!high|!urgent|!重要|!紧急|!low|!)(?=\s|$)/gi;
const raf = (fn) => (typeof globalThis.requestAnimationFrame === 'function' ? globalThis.requestAnimationFrame(fn) : setTimeout(fn, 16));
const caf = (id) => (typeof globalThis.cancelAnimationFrame === 'function' ? globalThis.cancelAnimationFrame(id) : clearTimeout(id));
const prefersReducedMotion = () => Boolean(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);
function buildModularTagSpecs(store, zh) {
const activeSubs = (store?.activeSubjects?.() || []).slice(0, 6);
const subjTokens = activeSubs.length
? activeSubs.map((s) => {
const code = String(s.code || '').trim();
const rawName = String(store?.subjectName?.(s.id) || s.name || '').trim();
const shortTok = code && code.length <= 10 ? code : (rawName.split(/\s+/)[0] || rawName).slice(0, 12);
return { token: shortTok, group: 'subj', icon: 'book' };
})
: (zh ? ['物理', '数学', '生物', '化学', '英语', '历史'] : ['Phy', 'Math', 'Bio', 'Chem', 'Eng', 'Hist']).map(
(token) => ({ token, group: 'subj', icon: 'book' })
);
const dueTokens = (zh ? ['今天', '明天', '后天', '下周一', '周末'] : ['today', 'tmw', 'fri', 'mon', 'wknd']).map(
(token) => ({ token, group: 'due', icon: 'calendar' })
);
const estTokens = (zh ? ['15分钟', '30分钟', '45分钟', '1小时', '2小时'] : ['15m', '30m', '45m', '1h', '2h']).map(
(token) => ({ token, group: 'est', icon: 'hourglass' })
);
const priTokens = ['!', '!!'].map((token) => ({ token, group: 'priority', icon: 'flame' }));
const kindTokens = (zh ? ['#考试', '#测验', '#实验', '#论文', '#阅读'] : ['#exam', '#quiz', '#lab', '#essay', '#reading']).map(
(token) => ({ token, group: 'tag', icon: 'tag' })
);
return [...subjTokens, ...dueTokens, ...estTokens, ...priTokens, ...kindTokens];
}
function splitWords(text) {
return String(text || '').trim().split(/\s+/).filter(Boolean);
}
function insertModularToken(currentText, tok, group, dropFraction = null) {
let text = String(currentText || '').trim();
const hasExact = splitWords(text).some((w) => w.toLowerCase() === tok.toLowerCase());
if (typeof dropFraction === 'number' && Number.isFinite(dropFraction)) {
if (group === 'due') text = text.replace(DUE_STRIP_RE, ' ');
else if (group === 'est') text = text.replace(EST_STRIP_RE, ' ');
else if (group === 'priority') text = text.replace(PRI_STRIP_RE, ' ');
const words = splitWords(text).filter((w) => w.toLowerCase() !== tok.toLowerCase());
const clamped = Math.max(0, Math.min(1, dropFraction));
const idx = Math.max(0, Math.min(words.length, Math.round(clamped * words.length)));
words.splice(idx, 0, tok);
return words.join(' ');
}
if (group === 'priority') {
text = text.replace(PRI_STRIP_RE, ' ').replace(/\s+/g, ' ').trim();
if (!hasExact) text = text ? `${text} ${tok}` : tok;
return text;
}
if (group === 'due') {
text = text.replace(DUE_STRIP_RE, ' ').replace(/\s+/g, ' ').trim();
return hasExact ? text : (text ? `${text} ${tok}` : tok);
}
if (group === 'est') {
text = text.replace(EST_STRIP_RE, ' ').replace(/\s+/g, ' ').trim();
return hasExact ? text : (text ? `${text} ${tok}` : tok);
}
if (group === 'tag') {
const words = splitWords(text);
return hasExact
? words.filter((w) => w.toLowerCase() !== tok.toLowerCase()).join(' ')
: (text ? `${text} ${tok}` : tok);
}
const words = splitWords(text);
return hasExact
? words.filter((w) => w.toLowerCase() !== tok.toLowerCase()).join(' ')
: (text ? `${tok} ${text}` : tok);
}
function isRectHit(rect, x, y, padY = 16, padX = 8) {
if (!rect || (!rect.width && !rect.height)) return false;
return x >= rect.left - padX && x <= rect.right + padX && y >= rect.top - padY && y <= rect.bottom + padY;
}
function removeNodeSafe(node) {
try {
if (node && node.parentNode) node.parentNode.removeChild(node);
} catch (_) {}
}
function finishGhostSpring(ghost, toRect, absorb = false) {
const reduced = prefersReducedMotion();
if (!ghost || reduced || typeof ghost.animate !== 'function' || !toRect) {
removeNodeSafe(ghost);
return;
}
const cur = ghost.style.transform || 'translate3d(0px, 0px, 0px)';
const tx = absorb ? `${Math.round(toRect.x)}px` : `${Math.round(toRect.left)}px`;
const ty = absorb ? `${Math.round(toRect.y)}px` : `${Math.round(toRect.top)}px`;
const endTf = `translate3d(${tx}, ${ty}, 0) scale(${absorb ? 0.86 : 1})`;
const anim = ghost.animate(
absorb
? [{ transform: cur, opacity: 1 }, { transform: endTf, opacity: 0 }]
: [{ transform: cur, opacity: 0.95 }, { transform: endTf, opacity: 0.7 }],
{
duration: absorb ? 140 : 180,
easing: absorb ? 'cubic-bezier(0.2, 0.9, 0.3, 1)' : 'cubic-bezier(0.22, 1, 0.36, 1)',
fill: 'forwards'
}
);
const done = () => removeNodeSafe(ghost);
if (anim && anim.finished && typeof anim.finished.then === 'function') {
anim.finished.then(done, done);
} else {
setTimeout(done, absorb ? 150 : 190);
}
}
function mountModularTagShelf(opts) {
const { store, zh, input, onChange, testId = 'quickcap-tokens' } = opts || {};
const specs = buildModularTagSpecs(store, Boolean(zh));
const tokensEl = el('div', { className: 'quickcap__tokens', 'data-testid': testId });
const entries = [];
for (const spec of specs) {
let suppressClick = false;
const btn = el('button', {
type: 'button',
className: 'chip quickcap__tok',
'data-tok': spec.token,
'data-group': spec.group,
'aria-pressed': 'false',
onClick: () => {
if (suppressClick) {
suppressClick = false;
return;
}
input.value = insertModularToken(input.value, spec.token, spec.group, null);
input.focus?.();
onChange?.();
}
}, createPixelIcon(spec.icon, 11), el('span', { text: spec.token }));
btn.addEventListener('pointerdown', (e) => {
if (e.button && e.button !== 0) return;
const startX = Number(e.clientX) || 0;
const startY = Number(e.clientY) || 0;
let lastX = startX;
let lastY = startY;
let dragging = false;
let rafId = 0;
let ghost = null;
const originRect = btn.getBoundingClientRect?.();
const applyFrame = () => {
rafId = 0;
if (!ghost) return;
const gx = Math.round(lastX - (originRect?.width || 44) * 0.5);
const gy = Math.round(lastY - 14);
ghost.style.transform = `translate3d(${gx}px, ${gy}px, 0) scale(1.06)`;
const over = isRectHit(input.getBoundingClientRect?.(), lastX, lastY, 16, 8);
input.classList?.toggle?.('is-drop-target', over);
};
const onMove = (ev) => {
lastX = Number(ev.clientX) || 0;
lastY = Number(ev.clientY) || 0;
if (!dragging && Math.hypot(lastX - startX, lastY - startY) >= 6) {
dragging = true;
btn.classList?.add('is-dragging');
ghost = el('div', { className: 'tag-drag-ghost', 'aria-hidden': 'true' },
createPixelIcon(spec.icon, 11),
el('span', { text: spec.token })
);
document.body?.appendChild?.(ghost);
applyFrame();
}
if (dragging && !rafId) rafId = raf(applyFrame);
};
const cleanup = () => {
if (rafId) caf(rafId);
rafId = 0;
document.removeEventListener('pointermove', onMove);
document.removeEventListener('pointerup', onUp);
document.removeEventListener('pointercancel', onCancel);
btn.classList?.remove('is-dragging');
input.classList?.remove?.('is-drop-target');
};
const onUp = (ev) => {
const upX = Number(ev.clientX) || lastX;
const upY = Number(ev.clientY) || lastY;
const wasDragging = dragging;
const activeGhost = ghost;
ghost = null;
cleanup();
if (!wasDragging) return;
suppressClick = true;
setTimeout(() => { suppressClick = false; }, 0);
const rect = input.getBoundingClientRect?.();
if (isRectHit(rect, upX, upY, 16, 8)) {
const frac = Math.max(0, Math.min(1, (upX - rect.left) / Math.max(1, rect.width)));
input.value = insertModularToken(input.value, spec.token, spec.group, frac);
input.focus?.();
onChange?.();
finishGhostSpring(activeGhost, { x: upX - 18, y: upY - 12 }, true);
} else {
finishGhostSpring(activeGhost, originRect, false);
}
};
const onCancel = () => {
const activeGhost = ghost;
ghost = null;
cleanup();
removeNodeSafe(activeGhost);
};
document.addEventListener('pointermove', onMove);
document.addEventListener('pointerup', onUp);
document.addEventListener('pointercancel', onCancel);
});
entries.push({ token: spec.token, btn });
tokensEl.appendChild(btn);
}
const syncActive = (val) => {
const wordSet = new Set(splitWords(val).map((w) => w.toLowerCase()));
for (const item of entries) {
const hit = wordSet.has(item.token.toLowerCase());
item.btn.classList.toggle('is-active', hit);
item.btn.setAttribute('aria-pressed', String(hit));
}
};
return { el: tokensEl, syncActive };
}
function bindPreviewDragToList(previewEl, opts = {}) {
const { getSummary, getDropZone, onCommit } = opts;
if (!previewEl) return;
previewEl.addEventListener('pointerdown', (e) => {
if (e.button && e.button !== 0) return;
const summary = String(getSummary?.() || '').trim();
if (!summary) return;
const startX = Number(e.clientX) || 0;
const startY = Number(e.clientY) || 0;
let lastX = startX;
let lastY = startY;
let dragging = false;
let rafId = 0;
let ghost = null;
const originRect = previewEl.getBoundingClientRect?.();
const frame = () => {
rafId = 0;
if (!ghost) return;
ghost.style.transform = `translate3d(${Math.round(lastX - 60)}px, ${Math.round(lastY - 14)}px, 0) scale(1.04)`;
const dz = getDropZone?.();
dz?.classList?.toggle?.('is-drop-target', isRectHit(dz?.getBoundingClientRect?.(), lastX, lastY, 18, 12));
};
const stopListeners = () => {
if (rafId) caf(rafId);
rafId = 0;
document.removeEventListener('pointermove', onMove);
document.removeEventListener('pointerup', onUp);
document.removeEventListener('pointercancel', onCancel);
getDropZone?.()?.classList?.remove?.('is-drop-target');
};
const onMove = (ev) => {
lastX = Number(ev.clientX) || 0;
lastY = Number(ev.clientY) || 0;
if (!dragging && Math.hypot(lastX - startX, lastY - startY) >= 6) {
dragging = true;
ghost = el('div', { className: 'tag-drag-ghost', 'aria-hidden': 'true' },
el('span', { text: summary.slice(0, 44) })
);
document.body?.appendChild?.(ghost);
frame();
}
if (dragging && !rafId) rafId = raf(frame);
};
const onUp = (ev) => {
const upX = Number(ev.clientX) || lastX;
const upY = Number(ev.clientY) || lastY;
const dz = getDropZone?.();
const dropRect = dz?.getBoundingClientRect?.();
const srcRect = ghost?.getBoundingClientRect?.() || originRect;
const activeGhost = ghost;
const didDrag = dragging;
ghost = null;
stopListeners();
if (!didDrag) return;
removeNodeSafe(activeGhost);
if (isRectHit(dropRect, upX, upY, 18, 12)) {
onCommit?.({ srcRect });
}
};
const onCancel = () => {
const activeGhost = ghost;
ghost = null;
stopListeners();
removeNodeSafe(activeGhost);
};
document.addEventListener('pointermove', onMove);
document.addEventListener('pointerup', onUp);
document.addEventListener('pointercancel', onCancel);
});
}
function pulseNavLanding(destEl) {
if (!destEl?.classList) return;
destEl.classList.add('is-fly-landed');
setTimeout(() => destEl.classList?.remove?.('is-fly-landed'), 420);
}
function flyCapsuleToTarget(srcRect, destEl, label) {
if (!srcRect || !destEl || prefersReducedMotion()) return;
const destRect = destEl.getBoundingClientRect?.();
if (!destRect || (!destRect.width && !destRect.height)) return;
pulseNavLanding(destEl);
if (typeof destEl.animate === 'function') {
destEl.animate(
[
{ opacity: 0, transform: 'translate3d(0, -10px, 0)' },
{ opacity: 1, transform: 'translate3d(0, 0, 0)' }
],
{ duration: 280, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
);
}
if (!document.body?.appendChild) return;
const pill = el('div', { className: 'tag-fly-pill', 'aria-hidden': 'true' },
el('span', { text: String(label || '').slice(0, 48) })
);
document.body.appendChild(pill);
if (typeof pill.animate !== 'function') {
removeNodeSafe(pill);
return;
}
const fromX = Math.round(srcRect.left);
const fromY = Math.round(srcRect.top);
const toX = Math.round(destRect.left + Math.min(24, destRect.width * 0.25));
const toY = Math.round(destRect.top + Math.max(4, (destRect.height - 24) * 0.5));
const anim = pill.animate(
[
{ transform: `translate3d(${fromX}px, ${fromY}px, 0) scale(1)`, opacity: 0.96 },
{ transform: `translate3d(${toX}px, ${toY}px, 0) scale(0.92)`, opacity: 0 }
],
{ duration: 300, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'forwards' }
);
const cleanup = () => removeNodeSafe(pill);
if (anim && anim.finished && typeof anim.finished.then === 'function') {
anim.finished.then(cleanup, cleanup);
} else {
setTimeout(cleanup, 320);
}
}
Object.defineProperty(__exp, "buildModularTagSpecs", { enumerable: true, get: () => buildModularTagSpecs });
Object.defineProperty(__exp, "insertModularToken", { enumerable: true, get: () => insertModularToken });
Object.defineProperty(__exp, "mountModularTagShelf", { enumerable: true, get: () => mountModularTagShelf });
Object.defineProperty(__exp, "bindPreviewDragToList", { enumerable: true, get: () => bindPreviewDragToList });
Object.defineProperty(__exp, "pulseNavLanding", { enumerable: true, get: () => pulseNavLanding });
Object.defineProperty(__exp, "flyCapsuleToTarget", { enumerable: true, get: () => flyCapsuleToTarget });
});
__def("features/tasks/task-ui.js", function(__req, __exp) {
const { clear, el } = __req("ui/dom.js");
const { icon } = __req("ui/icons.js");
const { isZh, t } = __req("core/i18n.js");
const { getStore, getU } = __req("core/env.js");
const { CATEGORIES, HW_PRIORITIES, TODO_PRIORITIES, catLabel, normalizePriority, parseQuickLine } = __req("core/parser.js");
const { createTaskFromParsed, deferTask, setTaskDone } = __req("core/tasks.js");
const { showToast } = __req("ui/toast.js");
const { openDialog } = __req("ui/dialog.js");
const { startFocusTask } = __req("ui/focus-dock.js");
const { createPixelIcon } = __req("ui/pixel-icons.js");
const { bindPreviewDragToList, mountModularTagShelf } = __req("ui/tag-drag.js");
const { playSuccessChime, playUiTick } = __req("core/audio.js");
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
let learned = false;
try { learned = localStorage.getItem(LS_QUICKCAP_LEARNED) === '1'; } catch (_) {}
let showFormula = !learned;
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
}, createPixelIcon('bolt', 11), el('span', { text: t('qc_try_example') }))
);
formulaCard.hidden = !showFormula;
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
}
}, createPixelIcon('sparkle', 11), el('span', { text: t('qc_magic_btn') }));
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
}, icon('plus', 15), el('span', { text: t('add') }));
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
}, icon('check', 13));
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
if (task.hwPriority === 'ui' && !task.done) {
metaParts.push(el('span', { className: 'chip', text: priLabel('ui') }));
}
const actions = [];
if (!task.done) {
actions.push(el('button', {
type: 'button',
className: 'btn btn--xs btn--focus',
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
}, icon('play', 12), el('span', { text: t('focus_btn') })));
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
el('div', 'taskrow__actions', actions));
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
const grid = el('div', 'formgrid',
el('label', 'field field--wide', el('span', { className: 'field__label', text: t('title_label') }), titleInp),
el('label', 'field', el('span', { className: 'field__label', text: t('subject_label') }), subjSel),
el('label', 'field', el('span', { className: 'field__label', text: t('due_label') }), dueInp),
el('label', 'field', el('span', { className: 'field__label', text: t('est_label') }), estInp),
el('label', 'field', el('span', { className: 'field__label', text: t('pri_label') }), priSel),
el('label', 'field field--wide', el('span', { className: 'field__label', text: t('notes_body') }), descArea)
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
onSaved?.();
showToast(t('toast_deleted'), 'ok', {
label: t('undo'),
onClick: () => {
store.add(col, copy);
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
if (isNew) {
store.add(col, kind === 'todo'
? { ...patch, done: false, createdAt: new Date().toISOString() }
: { ...patch, assignedDate: u.today(), dueTime: '', tags: [], labels: [], subtasks: [], status: 'todo', createdAt: new Date().toISOString() }
);
} else {
store.patch(col, existingTask.id, patch);
}
showToast(t('toast_saved'), 'ok');
onSaved?.();
return true;
}
});
openDialog({
title: isNew ? t('task_new') : (raw.title || t('edit')),
body: grid,
size: 'md',
actions
});
}
Object.defineProperty(__exp, "renderQuickCapture", { enumerable: true, get: () => renderQuickCapture });
Object.defineProperty(__exp, "renderTaskRow", { enumerable: true, get: () => renderTaskRow });
Object.defineProperty(__exp, "openTaskEditor", { enumerable: true, get: () => openTaskEditor });
});
__def("features/notes/notes-view.js", function(__req, __exp) {
const { clear, el } = __req("ui/dom.js");
const { icon } = __req("ui/icons.js");
const { isZh, t } = __req("core/i18n.js");
const { getFolioHost, getStore, getSync } = __req("core/env.js");
const { ensureFolioLoaded } = __req("core/loader.js");
const { openDialog } = __req("ui/dialog.js");
const { showToast } = __req("ui/toast.js");
const { mountNpcPerch, mountSeasonalTrace } = __req("ui/npc-perch.js");
const LS_NOTES_MODE = 'sp_notes_mode';
let filterQ = '';
let filterSubject = 'all';
function getNotesModePref() {
try {
const saved = localStorage.getItem(LS_NOTES_MODE);
if (saved === 'list' || saved === 'galaxy') return saved;
} catch (_) {}
try {
if (globalThis.matchMedia?.('(max-width: 760px)').matches) return 'list';
} catch (_) {}
return 'galaxy';
}
function setNotesModePref(mode) {
const next = mode === 'list' ? 'list' : 'galaxy';
try { localStorage.setItem(LS_NOTES_MODE, next); } catch (_) {}
if (next === 'list') {
const fh = getFolioHost();
if (fh?.pause) fh.pause();
}
return next;
}
function resolveSubjectMeta(sid) {
if (!sid) return null;
const store = getStore();
const raw = String(sid);
if (raw.startsWith('ps_')) {
const pid = raw.slice(3);
const sub = store.subjectById(pid);
if (sub) return { id: raw, name: store.subjectName(pid), color: store.subjectColor(pid) };
}
const fSub = store.get('folio_subject', raw);
if (fSub && !fSub._del) return { id: fSub.id, name: fSub.name, color: fSub.color || '#64748b' };
const direct = store.subjectById(raw);
if (direct) return { id: `ps_${direct.id}`, name: store.subjectName(direct.id), color: store.subjectColor(direct.id) };
return null;
}
function resetNotesFilterState() {
filterQ = '';
filterSubject = 'all';
}
function openNoteModalById(noteId, onSaved) {
const store = getStore();
const existing = store?.get?.('folio_note', noteId);
if (!existing || existing._del) return false;
const note = existing;
const titleInp = el('input', { type: 'text', className: 'input', autofocus: true, value: note.title || '', placeholder: t('title_label') });
const subjSel = el('select', 'select',
el('option', { value: '', text: t('unfiled') }),
...store.activeSubjects().map((s) => el('option', { value: `ps_${s.id}`, text: store.subjectName(s.id) }))
);
if (note.subjectId && !Array.from(subjSel.options).some((o) => o.value === note.subjectId)) {
const m = resolveSubjectMeta(note.subjectId);
if (m) subjSel.appendChild(el('option', { value: m.id, text: m.name }));
}
subjSel.value = note.subjectId || '';
const starChk = el('input', { type: 'checkbox', checked: Boolean(note.starred) });
const bodyArea = el('textarea', { className: 'textarea', value: note.body || '', placeholder: t('notes_body') });
bodyArea.rows = 8;
openDialog({
title: note.title || t('nav_notes'),
body: el('div', 'formgrid',
el('label', 'field field--wide', el('span', { className: 'field__label', text: t('title_label') }), titleInp),
el('label', 'field', el('span', { className: 'field__label', text: t('subject_label') }), subjSel),
el('label', { className: 'field', style: { justifyContent: 'center' } }, el('span', 'row', starChk, el('span', { text: `★ ${t('notes_starred')}` }))),
el('label', 'field field--wide', el('span', { className: 'field__label', text: t('notes_body') }), bodyArea)
),
size: 'md',
actions: [
{
label: t('delete'),
kind: 'danger',
apart: true,
onClick: () => {
store.remove('folio_note', existing.id);
getSync()?.now?.();
showToast(t('toast_deleted'), 'ok');
onSaved?.();
}
},
{ label: t('cancel') },
{
label: t('save'),
kind: 'primary',
submit: true,
onClick: () => {
const title = titleInp.value.trim();
const bodyTxt = bodyArea.value.trim();
if (!title && !bodyTxt) { showToast(t('task_title_req'), 'warn'); return false; }
store.put('folio_note', {
...existing,
title: title || existing.title || 'Untitled',
body: bodyTxt,
subjectId: subjSel.value || '',
starred: starChk.checked,
updated: Date.now()
});
getSync()?.now?.();
showToast(t('toast_saved'), 'ok');
onSaved?.();
return true;
}
}
]
});
return true;
}
function renderFastNotesList(onToggleGalaxy) {
const store = getStore();
const root = el('div', { className: 'stack', 'data-testid': 'fast-notes-list' });
const chipsSlot = el('div', 'chips chips--scroll');
const listSlot = el('div', 'notes-list');
const subTitle = el('div', { className: 'cmdk__meta' });
const openNoteModal = (existing) => {
const isNew = !existing;
const note = existing || {
title: '',
body: '',
subjectId: (filterSubject !== 'all' && filterSubject !== 'starred') ? filterSubject : '',
starred: false
};
const titleInp = el('input', { type: 'text', className: 'input', autofocus: true, value: note.title || '', placeholder: t('title_label') });
const subjSel = el('select', 'select',
el('option', { value: '', text: t('unfiled') }),
...store.activeSubjects().map((s) => el('option', { value: `ps_${s.id}`, text: store.subjectName(s.id) }))
);
if (note.subjectId && !Array.from(subjSel.options).some((o) => o.value === note.subjectId)) {
const m = resolveSubjectMeta(note.subjectId);
if (m) subjSel.appendChild(el('option', { value: m.id, text: m.name }));
}
subjSel.value = note.subjectId || '';
const starChk = el('input', { type: 'checkbox', checked: Boolean(note.starred) });
const bodyArea = el('textarea', { className: 'textarea', value: note.body || '', placeholder: t('notes_body') });
bodyArea.rows = 8;
const wordsEl = el('div', { className: 'cmdk__meta mono' });
const updateWords = () => {
const txt = bodyArea.value;
const chars = txt.replace(/\s+/g, '').length;
wordsEl.textContent = isZh() ? `${chars} 字符` : `${chars} chars`;
};
bodyArea.addEventListener('input', updateWords);
updateWords();
const body = el('div', 'formgrid',
el('label', 'field field--wide', el('span', { className: 'field__label', text: t('title_label') }), titleInp),
el('label', 'field', el('span', { className: 'field__label', text: t('subject_label') }), subjSel),
el('label', { className: 'field', style: { justifyContent: 'center' } },
el('span', 'row', starChk, el('span', { text: `★ ${t('notes_starred')}` }))
),
el('label', 'field field--wide',
el('div', 'row row--between', el('span', { className: 'field__label', text: t('notes_body') }), wordsEl),
bodyArea
)
);
const actions = [];
if (!isNew) {
actions.push({
label: t('delete'),
kind: 'danger',
apart: true,
onClick: () => {
store.remove('folio_note', existing.id);
getSync()?.now?.();
showToast(t('toast_deleted'), 'ok');
drawChips();
drawCards();
}
});
}
actions.push({ label: t('cancel') });
actions.push({
label: t('save'),
kind: 'primary',
submit: true,
onClick: () => {
const title = titleInp.value.trim();
const bodyTxt = bodyArea.value.trim();
if (!title && !bodyTxt) {
showToast(t('task_title_req'), 'warn');
return false;
}
const now = Date.now();
if (isNew) {
store.add('folio_note', {
id: `fn_${now.toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
title: title || bodyTxt.split('\n')[0].slice(0, 60) || 'Untitled',
body: bodyTxt,
subjectId: subjSel.value || '',
tags: [],
starred: starChk.checked,
created: now,
updated: now
});
} else {
store.put('folio_note', {
...existing,
title: title || existing.title || 'Untitled',
body: bodyTxt,
subjectId: subjSel.value || '',
starred: starChk.checked,
updated: now
});
}
getSync()?.now?.();
showToast(t('toast_saved'), 'ok');
drawChips();
drawCards();
return true;
}
});
openDialog({
title: isNew ? t('notes_new') : (note.title || t('nav_notes')),
body,
size: 'md',
actions
});
};
function drawChips() {
clear(chipsSlot);
const notes = store.all('folio_note').filter((n) => n && !n._del);
subTitle.textContent = isZh() ? `${notes.length} 篇笔记 · 极速列表` : `${notes.length} notes · Fast List`;
const mk = (key, label) => el('button', {
type: 'button',
className: `chip${filterSubject === key ? ' is-active' : ''}`,
text: label,
onClick: () => { filterSubject = key; drawChips(); drawCards(); }
});
chipsSlot.appendChild(mk('all', `${t('all')} (${notes.length})`));
const starredCount = notes.filter((n) => n.starred).length;
if (starredCount) chipsSlot.appendChild(mk('starred', `★ ${t('notes_starred')} (${starredCount})`));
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
.filter((n) => n && !n._del)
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
const sm = resolveSubjectMeta(n.subjectId);
return `${n.title || ''} ${n.body || ''} ${(n.tags || []).join(' ')} ${sm ? sm.name : ''}`.toLowerCase().includes(q);
});
if (!notes.length) {
listSlot.appendChild(el('div', 'card empty', icon('notes', 24), el('span', { text: t('notes_empty') })));
return;
}
for (const n of notes) {
const sm = resolveSubjectMeta(n.subjectId);
const excerpt = String(n.body || '').replace(/\s+/g, ' ').trim();
const starBtn = el('button', {
type: 'button',
className: 'iconbtn',
'aria-label': t('notes_starred'),
onClick: (e) => {
e.stopPropagation();
store.put('folio_note', { ...n, starred: !n.starred, updated: Date.now() });
getSync()?.now?.();
drawChips();
drawCards();
}
}, icon(n.starred ? 'starFilled' : 'star', 16));
listSlot.appendChild(el('div', {
className: 'note-card',
role: 'button',
tabIndex: 0,
onClick: () => openNoteModal(n),
onKeydown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openNoteModal(n); } }
},
el('div', 'row row--between',
el('div', 'row',
sm ? el('span', { className: 'taskrow__dot', style: { background: sm.color } }) : null,
el('strong', { className: 'truncate', text: n.title || 'Untitled' })
),
starBtn
),
excerpt ? el('div', { className: 'cmdk__meta', text: excerpt.length > 120 ? excerpt.slice(0, 120) + '…' : excerpt }) : null,
el('div', 'row row--between',
sm ? el('span', { className: 'chip', text: sm.name }) : el('span'),
n.updated ? el('span', { className: 'mono cmdk__meta', text: new Date(n.updated).toLocaleDateString() }) : null
)));
}
}
const searchInp = el('input', {
type: 'search',
className: 'input',
value: filterQ,
placeholder: t('notes_search_ph'),
'aria-label': t('notes_search_ph')
});
searchInp.addEventListener('input', () => { filterQ = searchInp.value; drawCards(); });
const headerCard = el('div', 'card card--pad stack',
el('div', 'row row--between row--wrap',
el('div', null, el('strong', { text: t('notes_fast_list') }), subTitle),
el('div', 'row',
el('button', { type: 'button', className: 'btn btn--sm btn--primary', text: t('notes_new'), onClick: () => openNoteModal(null) }),
el('button', { type: 'button', className: 'btn btn--sm btn--soft', text: t('notes_to_galaxy'), onClick: () => onToggleGalaxy?.() })
)
),
searchInp,
chipsSlot
);
if (store.all('folio_note').filter((n) => n && !n._del).length === 0) {
mountNpcPerch(headerCard, { character: 'nori', slot: 'notes_empty' });
} else {
mountSeasonalTrace(headerCard);
}
root.appendChild(headerCard);
root.appendChild(listSlot);
drawChips();
drawCards();
return root;
}
async function activateGalaxyStage(folioStage) {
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
Object.defineProperty(__exp, "getNotesModePref", { enumerable: true, get: () => getNotesModePref });
Object.defineProperty(__exp, "setNotesModePref", { enumerable: true, get: () => setNotesModePref });
Object.defineProperty(__exp, "resetNotesFilterState", { enumerable: true, get: () => resetNotesFilterState });
Object.defineProperty(__exp, "openNoteModalById", { enumerable: true, get: () => openNoteModalById });
Object.defineProperty(__exp, "renderFastNotesList", { enumerable: true, get: () => renderFastNotesList });
});
__def("core/alarms.js", function(__req, __exp) {
const { getStore, getU } = __req("core/env.js");
const { getUnifiedTasks, setTaskDone } = __req("core/tasks.js");
const LS_ALARMS = 'sp.v10.alarms';
const LS_PREFS = 'sp.v10.alarmPrefs';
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
}
function safeStorage() {
try {
return globalThis.localStorage || null;
} catch (_) {
return null;
}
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
if (a.triggerAt <= nowMs && nowMs - a.triggerAt < 120000) {
const occ = `${a.id}@${a.dayKey}@${a.time}`;
if (!firedKeys.has(occ)) {
firedKeys.add(occ);
due.push({ ...a, occurrenceKey: occ });
}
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
due.push({ ...ca, title: ca.label, shortTitle: ca.label, dayKey: todayKey, triggerAt: trig, occurrenceKey: occ });
}
}
}
return due;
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
Object.defineProperty(__exp, "computeSyncedAlarms", { enumerable: true, get: () => computeSyncedAlarms });
Object.defineProperty(__exp, "getAllArmedAlarms", { enumerable: true, get: () => getAllArmedAlarms });
Object.defineProperty(__exp, "getNextUpcomingAlarm", { enumerable: true, get: () => getNextUpcomingAlarm });
Object.defineProperty(__exp, "checkDueAlarms", { enumerable: true, get: () => checkDueAlarms });
Object.defineProperty(__exp, "snoozeAlarm", { enumerable: true, get: () => snoozeAlarm });
Object.defineProperty(__exp, "dismissAlarm", { enumerable: true, get: () => dismissAlarm });
Object.defineProperty(__exp, "completeAlarmTask", { enumerable: true, get: () => completeAlarmTask });
Object.defineProperty(__exp, "DEFAULT_ALARM_PREFS", { enumerable: true, get: () => DEFAULT_ALARM_PREFS });
});
__def("ui/alarm-ui.js", function(__req, __exp) {
const { clear, el } = __req("ui/dom.js");
const { createPixelIcon } = __req("ui/pixel-icons.js");
const { openDialog } = __req("ui/dialog.js");
const { showToast } = __req("ui/toast.js");
const { isZh, t } = __req("core/i18n.js");
const { getStore } = __req("core/env.js");
const { initAudioUnlock, playAlarmChime } = __req("core/audio.js");
const { checkDueAlarms, completeAlarmTask, deleteCustomAlarm, dismissAlarm, formatDayKeyLocal, getAlarmPrefs, getAllArmedAlarms, getNextUpcomingAlarm, saveCustomAlarm, snoozeAlarm, toggleCustomAlarm, toggleSyncedAlarmMute } = __req("core/alarms.js");
let chimeTimer = 0;
let chimeStopAt = 0;
let pollTimer = 0;
let ringTimer = 0;
let activeRingOverlay = null;
let storeUnsub = null;
let onGlobalRefresh = null;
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
if (!options.skipOsNotify) {
sendOsNotification(alarm);
}
let ringFlip = false;
const bellWrap = el('div', { className: 'alarm-ring__bell' }, createPixelIcon('alarmRing', 44));
const snoozeBtn = el('button', {
type: 'button',
className: 'btn btn--primary',
'data-testid': 'alarm-snooze-btn',
text: t('alarm_snooze'),
onClick: () => {
snoozeAlarm(alarm, 5);
closeRingingAlarm();
updateAlarmBadge();
showToast(`${t('alarm_snooze')} (${alarm.time})`, 'ok');
}
});
const stopBtn = el('button', {
type: 'button',
className: 'btn btn--soft',
'data-testid': 'alarm-stop-btn',
text: t('alarm_stop'),
onClick: () => {
dismissAlarm(alarm.occurrenceKey);
closeRingingAlarm();
updateAlarmBadge();
}
});
const handInBtn = alarm.taskRef
? el('button', {
type: 'button',
className: 'btn btn--primary',
'data-testid': 'alarm-handin-btn',
text: t('alarm_hand_in_done'),
onClick: () => {
completeAlarmTask(alarm);
closeRingingAlarm();
updateAlarmBadge();
onGlobalRefresh?.();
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
el('div', { className: 'alarm-ring__time mono', text: alarm.time || '--:--' }),
el('div', { className: 'alarm-ring__title', text: alarm.shortTitle || alarm.title || t('alarm_title') }),
el('div', { className: 'alarm-ring__meta', text: alarm.title || alarm.meta || '' }),
el('div', 'row row--center row--wrap', handInBtn, snoozeBtn, stopBtn)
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
bellWrap.appendChild(createPixelIcon(ringFlip ? 'alarmRing' : 'alarm', 44));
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
placeholder: t('alarm_label_ph')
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
el('option', { value: '', text: t('alarm_none_link') }),
...subjects.map((s) => el('option', { value: s.id, text: store.subjectName(s.id) }))
);
subjSel.value = existing?.subjectId || '';
const actions = [];
if (existing?.id) {
actions.push({
label: t('alarm_delete'),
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
label: t('alarm_save'),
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
title: existing ? t('edit') : t('alarm_add'),
size: 'sm',
body: el('div', 'formgrid',
el('label', 'field', el('span', { className: 'field__label', text: t('alarm_time_label') }), timeInp),
el('label', 'field', el('span', { className: 'field__label', text: t('alarm_link_label') }), subjSel),
el('label', 'field field--wide', el('span', { className: 'field__label', text: t('title_label') }), labelInp),
el('div', 'field field--wide',
el('span', { className: 'field__label', text: t('alarm_days_label') }),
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
text: t('alarm_add'),
onClick: () => openAlarmEditor(null, renderPanel)
});
const testBtn = el('button', {
type: 'button',
className: 'btn btn--xs btn--soft',
'data-testid': 'alarm-test-btn',
text: t('alarm_test'),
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
text: t('alarm_notif_enable'),
onClick: () => maybeRequestNotifications().then(() => renderPanel())
})
: (notifPerm === 'granted' ? el('span', { className: 'chip is-active', text: t('alarm_notif_on') }) : null);
body.appendChild(el('div', 'row row--between row--wrap',
el('div', { className: 'cmdk__meta', text: `${t('alarm_lead_label')}: ${prefs.hwLeadMins}m · ${t('alarm_icta_eve_label')}: ${prefs.ictaEveTime}` }),
el('div', 'row', notifBtn, testBtn, addBtn)
));
body.appendChild(el('div', { className: 'field__label', text: `${t('alarm_synced_head')} (${synced.length})` }));
if (!synced.length) {
body.appendChild(el('div', { className: 'card card--pad cmdk__meta', text: t('alarm_empty') }));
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
body.appendChild(el('div', { className: 'field__label', text: `${t('alarm_custom_head')} (${custom.length})` }));
if (!custom.length) {
body.appendChild(el('div', { className: 'cmdk__meta', text: t('alarm_custom_empty') }));
} else {
const cList = el('div', 'alarm-list');
for (const ca of custom) {
const repLabel = ca.days.length === 7 ? t('alarm_repeat_daily')
: (ca.days.length === 5 && !ca.days.includes(5) && !ca.days.includes(6)) ? t('alarm_repeat_weekdays')
: ca.days.length === 0 ? t('alarm_repeat_once')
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
'aria-label': t('alarm_icta_eve_label'),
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
text: `${t('alarm_sound')}: ${prefs.sound ? 'ON' : 'OFF'}`,
onClick: () => {
const nextSound = !prefs.sound;
setAlarmPrefs({ sound: nextSound });
if (nextSound) playAlarmChime();
renderPanel();
}
});
body.appendChild(el('div', 'card card--pad row row--between row--wrap',
el('div', 'row row--wrap', el('span', { className: 'field__label', text: t('alarm_lead_label') }), ...leadChips),
el('div', 'row row--wrap', el('span', { className: 'field__label', text: t('alarm_icta_eve_label') }), eveInp, sndBtn)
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
const btn = globalThis.document?.getElementById('alarm-btn');
if (!btn) return;
const badge = btn.querySelector('[data-testid="alarm-badge"]');
const next = getNextUpcomingAlarm(new Date());
if (!badge) return;
if (!next) {
badge.hidden = true;
badge.textContent = '';
btn.classList.remove('is-alarm-hot');
btn.title = t('alarm_title');
return;
}
const showQuick = next.minsUntil <= 90 || next.category === 'icta_eve' || next.category === 'icta_day';
badge.hidden = !showQuick;
badge.textContent = showQuick ? formatCountdownBadge(next) : '';
btn.classList.toggle('is-alarm-hot', next.minsUntil <= 30);
btn.title = `${next.time} · ${next.shortTitle || next.title}`;
}
function createTopbarAlarmButton() {
const badge = el('span', { className: 'alarm-badge mono', 'data-testid': 'alarm-badge', hidden: true });
const next = getNextUpcomingAlarm(new Date());
const hot = Boolean(next && next.minsUntil <= 30);
if (next) {
const showQuick = next.minsUntil <= 90 || next.category === 'icta_eve' || next.category === 'icta_day';
if (showQuick) {
badge.hidden = false;
badge.textContent = formatCountdownBadge(next);
}
}
return el('button', {
type: 'button',
id: 'alarm-btn',
'data-testid': 'alarm-btn',
className: `iconbtn iconbtn--bordered alarm-topbtn${hot ? ' is-alarm-hot' : ''}`,
'aria-label': t('alarm_title'),
title: next ? `${next.time} · ${next.shortTitle || next.title}` : t('alarm_title'),
onClick: () => openAlarmPanel()
}, createPixelIcon('alarm', 16), badge);
}
function initAlarmEngine(options = {}) {
destroyAlarmEngine();
onGlobalRefresh = options.onRefresh || null;
initAudioUnlock();
const tick = () => {
updateAlarmBadge();
const due = checkDueAlarms(new Date());
if (due.length) {
showRingingAlarm(due[0]);
}
};
tick();
if (typeof globalThis.setInterval === 'function') {
pollTimer = setInterval(tick, 15000);
}
const store = getStore();
if (typeof store?.on === 'function') {
storeUnsub = store.on(() => updateAlarmBadge());
}
}
function destroyAlarmEngine() {
if (pollTimer) {
clearInterval(pollTimer);
pollTimer = 0;
}
if (typeof storeUnsub === 'function') {
try { storeUnsub(); } catch (_) {}
storeUnsub = null;
}
closeRingingAlarm();
}
Object.defineProperty(__exp, "startPixelChime", { enumerable: true, get: () => startPixelChime });
Object.defineProperty(__exp, "stopPixelChime", { enumerable: true, get: () => stopPixelChime });
Object.defineProperty(__exp, "closeRingingAlarm", { enumerable: true, get: () => closeRingingAlarm });
Object.defineProperty(__exp, "showRingingAlarm", { enumerable: true, get: () => showRingingAlarm });
Object.defineProperty(__exp, "openAlarmPanel", { enumerable: true, get: () => openAlarmPanel });
Object.defineProperty(__exp, "updateAlarmBadge", { enumerable: true, get: () => updateAlarmBadge });
Object.defineProperty(__exp, "createTopbarAlarmButton", { enumerable: true, get: () => createTopbarAlarmButton });
Object.defineProperty(__exp, "initAlarmEngine", { enumerable: true, get: () => initAlarmEngine });
Object.defineProperty(__exp, "destroyAlarmEngine", { enumerable: true, get: () => destroyAlarmEngine });
});
__def("ui/command-palette.js", function(__req, __exp) {
const { clear, el } = __req("ui/dom.js");
const { t } = __req("core/i18n.js");
const { getStore } = __req("core/env.js");
const { openDialog } = __req("ui/dialog.js");
const { openTaskEditor } = __req("features/tasks/task-ui.js");
const { openNoteModalById } = __req("features/notes/notes-view.js");
const { openAlarmPanel } = __req("ui/alarm-ui.js");
function openCommandPalette(navigate) {
const store = getStore();
const entries = [];
const shortcuts = [
[t('nav_home'), t('home_sub'), () => navigate('home')],
[t('nav_today'), t('app_tag'), () => navigate('today')],
[t('nav_tasks'), t('task_open'), () => navigate('tasks', 'list')],
[t('task_tab_forecast'), t('nav_tasks'), () => navigate('tasks', 'forecast')],
[t('task_tab_matrix'), t('nav_tasks'), () => navigate('tasks', 'matrix')],
[t('nav_timetable'), t('tt_week_a') + ' / ' + t('tt_week_b'), () => navigate('timetable')],
[t('nav_notes'), t('notes_fast_list'), () => navigate('notes')],
[t('nav_valley'), t('valley_title'), () => navigate('valley')],
[t('studio_focus'), t('nav_study'), () => navigate('study', 'focus')],
[t('studio_records'), t('nav_study'), () => navigate('study', 'records')],
[t('studio_math'), t('nav_study'), () => navigate('study', 'math')],
[t('studio_recall'), t('nav_study'), () => navigate('study', 'recall')],
[t('studio_writing'), t('nav_study'), () => navigate('study', 'writing')],
[t('studio_utils'), t('nav_study'), () => navigate('study', 'utilities')],
[t('alarm_title'), t('alarm_cmd_meta'), () => openAlarmPanel()],
[t('nav_settings'), t('set_sync'), () => navigate('settings')]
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
if (!n || n._del) continue;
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
__def("ui/seasonal.js", function(__req, __exp) {
const { clear, el } = __req("ui/dom.js");
const { isZh, t } = __req("core/i18n.js");
const { getSeasonalPref } = __req("core/theme.js");
const SVG_NS = 'http://www.w3.org/2000/svg';
const PALETTE = {
K: '#18141c',
R: '#e12d39',
D: '#a61b29',
W: '#ffffff',
C: '#dce4ef',
S: '#ffd4ac',
P: '#f48fb1',
E: '#14151a',
G: '#f6c445',
Y: '#fde68a',
B: '#26242c',
T: '#2dd4bf',
L: '#22c55e',
F: '#15803d',
M: '#0d4a26',
N: '#784421',
O: '#542c12'
};
const LANDSCAPE_MARK_PALETTE = {
a: '#21140e',
b: '#e9d8a6',
c: '#15100e',
d: '#241b17',
e: '#f5b841',
f: '#d68c2f',
g: '#38261e',
h: '#543628',
i: '#fff4d4',
j: '#824226',
k: '#b36229',
l: '#7d9458',
m: '#516942',
n: '#334730',
o: '#1f2b1f'
};
const LANDSCAPE_MARK_32X32 = [
'................................',
'................................',
'................................',
'........aaaaaaaaaaaaaaaa........',
'......aabbbbbbbbbbbbbbbbaa......',
'.....abbccccccccccccccccbba.....',
'....abccddddddddddddddddccba....',
'....abcdddbddddddddddddddcba....',
'...aecddddddddddddddfefdddcea...',
'...aeddddgdddddddddfeeefdddea...',
'...aedddddhdddddddfebbiefddea...',
'...aegggggggggggggeebiibeggea...',
'...aeggggggjggggggfebbbbfggea...',
'...aegggggjjkkkkfhhfeeefhhhea...',
'...aehhhhjjjkkkkffhhfefhhhhea...',
'...aehhhjjjkkkkkkffllllllhhea...',
'...aehhhhagggggggahllmmmmmlea...',
'...aellllageiieegalmmmmmmmmea...',
'...aemmmmageeeiegammmmmmnmmea...',
'...afmmmmaggfffggammmmmnnnmfa...',
'...afmmmmmlllllllmmmmmmnnnmfa...',
'...afmmllmmmmmmmmlllllnnnnnfa...',
'...afnnnnmmmmmmmmmmmmmmmommfa...',
'...afnnnnnnnnnnnnnnnnnnnnnnfa...',
'....afnnnnoooooooooooonnnnfa....',
'....affooooooooooooooooooffa....',
'.....affooooooooooooooooffa.....',
'......aaffffffffffffffffaa......',
'........aaaaaaaaaaaaaaaa........',
'................................',
'................................',
'................................'
];
const HAT_14X10 = [
'..........KK..',
'.........KWWK.',
'.......KKKWWK.',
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
'....KLFK....',
'...KLFFMK...',
'...KLRFMK...',
'..KLFGTFMK..',
'...KFFMFK...',
'..KLRFFMFK..',
'.KLFFGYFFMK.',
'..KFFTFMFK..',
'.KLFRFFRFMK.',
'.KKKKKKKKKK.',
'....KNOK....',
'....KKKK....'
],
b: [
'.....YG.....',
'....KYGK....',
'....KLFK....',
'...KLFFMK...',
'...KLYFMK...',
'..KLFRTFMK..',
'...KFFMFK...',
'..KLTFFMFK..',
'.KLFFGRFFMK.',
'..KFFYFMFK..',
'.KLFGFFTFMK.',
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
'.KKKRWRRKKK.',
'...KRDRRK...',
'....KRRK....',
'.....KK.....'
];
const SANTA_FRAMES = {
idleA: [
'.....KKKKKK.....',
'....KRRRRRRK....',
'...KRRRRRDWWK...',
'..KWWWWWWWWWWK..',
'..KSSSSSSSSSSK..',
'..KSESSSSSSESK..',
'..KPWWWWWWWWPK..',
'...KWWWWWWWWK...',
'...KRRRRRRRRK...',
'..KWRRRRRRRRWK..',
'..KWRKKGGKKRWK..',
'...KRRRRDRRRK...',
'...KWWWWWWWWK...',
'....KBBKKBBK....',
'...KBBBK.KBBBK..',
'...KKKK...KKKK..'
],
idleB: [
'................',
'.....KKKKKK.....',
'....KRRRRRRK....',
'...KRRRRRDWWK...',
'..KWWWWWWWWWWK..',
'..KSSSSSSSSSSK..',
'..KSESSSSSSESK..',
'..KPWWWWWWWWPK..',
'..KWWWWWWWWWWK..',
'.KWRRRRRRRRRRWK.',
'..KWRKKGGKKRWK..',
'...KRRRRDRRRK...',
'...KWWWWWWWWK...',
'....KBBKKBBK....',
'...KBBBK.KBBBK..',
'...KKKK...KKKK..'
],
scuttle: [
'................',
'.....KKKKKK.....',
'....KRRRRRRK....',
'...KRRRRRDWWK...',
'..KWWWWWWWWWWK..',
'..KSSSSSSSSSSK..',
'..KSESSSSSSESK..',
'..KPWWWWWWWWPK..',
'...KWWWWWWWWK...',
'..KWRRRRRRRRWK..',
'..KWRKKGGKKRWK..',
'...KRRRRDRRRK...',
'...KWWWWWWWWK...',
'....KBBKKBBK....',
'..KBBBK...KBBBK.',
'..KKKK.....KKKK.'
],
jump: [
'..G..........G..',
'.....KKKKKK.....',
'.T..KRRRRRRK..T.',
'.KKKRRRRRDWWKKK.',
'KWKKWWWWWWWWKKWK',
'KW.KSSSSSSSSK.WK',
'...KSESSSSESK...',
'...KWWWWWWWWK...',
'...KRRRRRRRRK...',
'...KRKKGGKKRK...',
'...KRRRRDRRRK...',
'...KWWWWWWWWK...',
'....KBBKKBBK....',
'...KBBBK.KBBBK..',
'...KKKK...KKKK..',
'................'
],
wave: [
'............G...',
'.....KKKKKK..KK.',
'....KRRRRRRKKWK.',
'...KRRRRRDWWKRK.',
'..KWWWWWWWWWWK..',
'..KSSSSSSSSSSK..',
'..KSESSSSSSESK..',
'..KPWWWWWWWWPK..',
'...KWWWWWWWWK...',
'..KWRRRRRRRRK...',
'..KWRKKGGKKRK...',
'...KRRRRDRRRK...',
'...KWWWWWWWWK...',
'....KBBKKBBK....',
'...KBBBK.KBBBK..',
'...KKKK...KKKK..'
]
};
const QUIPS_EN = [
'Ho ho ho! Stay sharp ✦',
'Crisp focus, warm cocoa',
'Finish 1 task → gift unlocked',
'Calm sleigh pacing on ✦'
];
const QUIPS_ZH = [
'圣诞快乐，保持专注 ✦',
'稳住节奏，效率拉满',
'完成一项任务再休息 ✦',
'冬日专注模式已开启'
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
function createPixelLandscapeMark(sizePx = 32) {
return el('span', { className: 'brand__icon', 'data-testid': 'brand-landscape-mark', 'aria-hidden': 'true' },
createPixelSprite(LANDSCAPE_MARK_32X32, sizePx, sizePx, 'brand__icon-svg', LANDSCAPE_MARK_PALETTE)
);
}
const createPixelBookQuill = createPixelLandscapeMark;
function createPixelSantaHat() {
return el('span', { className: 'seasonal-hat', 'aria-hidden': 'true' },
createPixelSprite(HAT_14X10, 26, 18, 'seasonal-hat__svg')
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
santaBtn.appendChild(createPixelSprite(SANTA_FRAMES[frameKey] || SANTA_FRAMES.idleA, 34, 34));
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
Object.defineProperty(__exp, "createPixelLandscapeMark", { enumerable: true, get: () => createPixelLandscapeMark });
Object.defineProperty(__exp, "createPixelSantaHat", { enumerable: true, get: () => createPixelSantaHat });
Object.defineProperty(__exp, "createPixelTree", { enumerable: true, get: () => createPixelTree });
Object.defineProperty(__exp, "createPixelHolly", { enumerable: true, get: () => createPixelHolly });
Object.defineProperty(__exp, "createPixelSantaWidget", { enumerable: true, get: () => createPixelSantaWidget });
Object.defineProperty(__exp, "createPixelBookQuill", { enumerable: true, get: () => createPixelBookQuill });
});
__def("core/omnibar.js", function(__req, __exp) {
const { getStore, getU } = __req("core/env.js");
const { parseQuickLine } = __req("core/parser.js");
const { pad2, parseHm, saveCustomAlarm } = __req("core/alarms.js");
const { isZh } = __req("core/i18n.js");
const OMNIBAR_TARGETS = ['homework', 'todo', 'note', 'alarm', 'event'];
const WILDCARD_GREETINGS = {
en: [
'Orchestrating life, {name}',
'Architecting the hours, {name}',
'Fortune favors the curious, {name}',
'What shall we conjure today, {name}?'
],
zh: [
'谱写生活，{name}',
'执笔岁月，{name}',
'运筹帷幄，{name}',
'今日当有何妙笔，{name}？'
]
};
const GREETINGS = {
morning: {
en: [
'Seek for truth, {name}',
'Hark, the morning breaks — onward, {name}',
'What fortune hath the dawn prepared, {name}?',
'Seize the golden hour, {name}',
'The day is yours to command, {name}'
],
zh: [
'求索真理，{name}',
'晨钟初响，万象更新，{name}',
'一日之计在于晨，{name}',
'朝气蓬勃，今日可期，{name}'
]
},
afternoon: {
en: [
'Seek for truth, {name}',
'Strike while the noon sun burns bright, {name}',
'Stand steadfast in the high noon, {name}',
'Momentum favors the bold, {name}',
'Half the sun remains — make it count, {name}'
],
zh: [
'求索真理，{name}',
'日正中天，趁势而行，{name}',
'稳如磐石，专注当下，{name}',
'午后乘风，势不可挡，{name}'
]
},
evening: {
en: [
'At dusk, the wise gather their stars, {name}',
'Twilight descends — light thy lamp, {name}',
'The evening hush belongs to thee, {name}',
'Crown the day in quiet brilliance, {name}'
],
zh: [
'暮色四合，智者拾星，{name}',
'华灯初上，秉烛夜读，{name}',
'晚风拂面，静享此刻，{name}',
'以从容收尾今日，{name}'
]
},
night: {
en: [
'Dance the night away, {name}!',
'Keep thy candle lit, {name}',
'The witching hour bids thee onward, {name}',
'In the deep of night, minds burn brightest, {name}',
'Stars keep watch with thee tonight, {name}'
],
zh: [
'尽情起舞于星夜，{name}！',
'秉烛长明，独步星河，{name}',
'万籁俱寂，思绪最明，{name}',
'今夜星辰与你同守，{name}'
]
}
};
const CHRISTMAS_GREETINGS = {
eve: {
en: [
'Silent night, bright hearth — merry Christmas Eve, {name}',
"Twas the night before Christmas, {name} — hang thy lantern high",
'Snow falls softly on Christmas Eve, {name}',
'Keep thy hearth aglow this Christmas Eve, {name}',
'Bells wait for midnight — dance the Eve away, {name}!'
],
zh: [
'平安夜钟声将近，灯火可亲，{name}',
'冬雪落窗前，平安夜安好，{name}',
'平安夜星河璀璨，愿你顺遂，{name}',
'今宵平安夜，围炉听雪，{name}'
]
},
day: {
en: [
'Merry Christmas, {name} — may joy crown thy day',
'Glad tidings of great joy, {name} — Merry Christmas!',
'Yuletide greetings, {name} — feast, rest, and shine',
'A bright and merry Christmas to thee, {name}',
'Hark, the Christmas bells ring for thee, {name}!'
],
zh: [
'圣诞快乐，{name}！愿喜乐与星光常伴',
'佳节安康，圣诞快乐，{name}',
'冬日暖阳，圣诞欢愉，{name}',
'岁末欢歌，圣诞吉庆，{name}'
]
},
days: {
en: [
'Merry Yuletide days, {name} — linger in the warmth',
'The Christmas days glow softly onward, {name}',
'Keep the Yuletide spirit bright, {name}',
'Winter rest and festive cheer belong to thee, {name}'
],
zh: [
'圣诞佳节余韵犹温，慢享冬日，{name}',
'岁末冬日暖意长存，{name}',
'佳节连日，愿你从容欢喜，{name}'
]
}
};
function getPoeticGreeting(name = '', now = new Date(), zh = isZh(), opts = {}) {
const dt = now instanceof Date ? now : new Date(now);
const m = dt.getMonth();
const d = dt.getDate();
const h = dt.getHours();
const bucket = (h < 5 || h >= 21) ? 'night' : h < 12 ? 'morning' : h < 18 ? 'afternoon' : 'evening';
const langKey = zh ? 'zh' : 'en';
const roll = typeof opts?.roll === 'number' ? opts.roll : Math.random();
let list;
if (m === 11 && d === 24) list = CHRISTMAS_GREETINGS.eve[langKey];
else if (m === 11 && d === 25) list = CHRISTMAS_GREETINGS.day[langKey];
else if (m === 11 && d >= 26 && d <= 28) list = CHRISTMAS_GREETINGS.days[langKey];
else list = roll < 0.15 ? WILDCARD_GREETINGS[langKey] : GREETINGS[bucket][langKey];
let idx;
if (typeof opts?.seed === 'number') idx = Math.abs(Math.floor(opts.seed)) % list.length;
else if (typeof opts?.roll === 'number') idx = Math.floor(Math.abs(roll) * 97) % list.length;
else idx = Math.floor(Math.random() * list.length);
const display = String(name || '').trim() || (zh ? '旅人' : 'Traveler');
return list[idx].replace('{name}', display);
}
function extractTimeToken(str) {
const m = String(str || '').match(/\b(\d{1,2}):(\d{2})\b/);
if (!m) return { timeStr: '', rest: str };
const hm = parseHm(`${pad2(m[1])}:${m[2]}`);
if (!hm) return { timeStr: '', rest: str };
const rest = str.replace(m[0], ' ').replace(/\bat\s*$/i, '').replace(/\s+/g, ' ').trim();
return { timeStr: hm.str, rest };
}
function classifyOmnibarInput(rawText, deps = {}) {
const store = deps.store || getStore();
const u = deps.u || getU();
const zh = typeof deps.zh === 'boolean' ? deps.zh : isZh();
const nlp = globalThis.__LANDSCAPE_NLP__;
if (nlp?.analyzeOmnibar) {
return nlp.analyzeOmnibar(rawText, {
store,
u,
zh,
now: deps.now,
disambigChoice: deps.disambigChoice || ''
});
}
const text = String(rawText || '').trim();
if (!text) {
return { target: 'homework', explicit: false, cleanTitle: '', body: '', subjectId: '', subjectName: '', dueDate: '', duePhrase: '', estMinutes: 0, priority: 'normal', category: 'homework', tags: [], aiTags: [], timeStr: '', timePhrase: '', confidence: 1, aiSource: 'empty', modelName: 'Noema', ambiguity: null, categorizedTags: [], badges: [] };
}
let explicit = false;
let target = '';
let work = text;
const pfx = [
[/^(?:note|formula|笔记|公式)\s*[:：]\s*/i, 'note'],
[/^#{1,3}\s+/, 'note'],
[/^(?:alarm|bell|remind|闹钟|提醒)\s*[:：]?\s+/i, 'alarm'],
[/^(?:event|日程)\s*[:：]\s*/i, 'event'],
[/^(?:hw|homework|作业)\s*[:：]\s*/i, 'homework'],
[/^(?:todo|task|待办)\s*[:：]\s*/i, 'todo']
];
for (const [re, tgt] of pfx) {
const m = work.match(re);
if (m) { explicit = true; target = tgt; if (!/^#/.test(m[0])) work = work.slice(m[0].length).trim(); break; }
}
const { timeStr, rest: noTime } = extractTimeToken(work);
const parsed = parseQuickLine(work, { store, u, zh, now: deps.now, disambigChoice: deps.disambigChoice });
const parsedTags = Array.from(work.matchAll(/#([a-zA-Z0-9_\u4e00-\u9fff-]+)/g)).map((m) => m[1].toLowerCase());
if (!target) {
const cues = Boolean(parsed.category === 'exam' || parsed.dueDate || parsed.estMinutes || parsed.subjectId || parsedTags.length || /\b(quiz|exam|ws\d*|lab)\b|测验|考试/i.test(work));
target = timeStr && !cues ? 'alarm' : ((work.includes('\n') || work.length > 48) && !cues ? 'note' : (cues ? 'homework' : 'todo'));
}
const cleanTitle = (target === 'alarm' ? (noTime.replace(/^[-—:\s]+/, '').trim() || (zh ? '学习提醒' : 'Study Bell')) : (parsed.title || work || text)).trim();
const subjectName = parsed.subjectId && store?.subjectName ? store.subjectName(parsed.subjectId) : '';
const badges = [subjectName, timeStr, parsed.dueDate, parsed.estMinutes ? `${parsed.estMinutes}m` : ''].filter(Boolean);
return {
target, explicit, cleanTitle, body: target === 'note' ? work : '', parsed,
subjectId: parsed.subjectId || '', subjectName, dueDate: parsed.dueDate || '', duePhrase: parsed.duePhrase || '',
estMinutes: parsed.estMinutes || 0, priority: parsed.hwPriority || parsed.priority || 'normal', category: parsed.category || 'homework',
tags: parsedTags, aiTags: [], timeStr, timePhrase: parsed.timePhrase || '',
confidence: 0.72, aiSource: explicit ? 'explicit' : 'heuristic', modelName: 'Fallback', ambiguity: parsed.ambiguity || null, categorizedTags: [], badges
};
}
function computeOmnibarGhost(rawText, deps = {}) {
const store = deps.store || getStore();
const zh = typeof deps.zh === 'boolean' ? deps.zh : isZh();
const raw = String(rawText || '');
const subjects = store?.activeSubjects?.() || [];
const firstSub = subjects[0];
const subCode = firstSub ? (firstSub.code || store.subjectName(firstSub.id)).trim() : (zh ? '物理' : 'Phy');
const subFull = firstSub ? store.subjectName(firstSub.id).trim() : (zh ? '物理' : 'Physics');
if (!raw.trim()) {
const full = zh ? `${subCode} 练习3 明天 30m !! #exam` : `${subCode} ws3 tmw 30m !! #exam`;
return { full, suffix: full };
}
if (/^alarm\s*$/i.test(raw)) return { full: `${raw}07:30 Pack bag`, suffix: '07:30 Pack bag' };
if (/^alarm\s+\d{2}$/i.test(raw)) return { full: `${raw}:30 Study Bell`, suffix: ':30 Study Bell' };
if (/^note:\s*$/i.test(raw)) {
const s = `${subFull} — key takeaways`;
return { full: `${raw}${s}`, suffix: s };
}
if (/^#ic$/i.test(raw.trim())) return { full: `${raw}ta tmw`, suffix: 'ta tmw' };
if (/two days\s*$/i.test(raw)) return { full: `${raw.replace(/\s+$/, '')} later`, suffix: raw.endsWith(' ') ? 'later' : ' later' };
if (/next y$/i.test(raw)) return { full: `${raw}ear`, suffix: 'ear' };
const trimmedLeft = raw.replace(/^\s+/, '');
if (trimmedLeft.length >= 2 && !/\s/.test(trimmedLeft)) {
const low = trimmedLeft.toLowerCase();
for (const s of subjects) {
const name = store.subjectName(s.id);
if (name && name.toLowerCase().startsWith(low) && name.length > trimmedLeft.length) {
const suffix = `${name.slice(trimmedLeft.length)} tmw 30m`;
return { full: `${raw}${suffix}`, suffix };
}
}
}
return { full: raw, suffix: '' };
}
function commitStructuredOmnibarEntry(draft, deps = {}) {
const store = deps.store || getStore();
const u = deps.u || getU();
const zh = typeof deps.zh === 'boolean' ? deps.zh : isZh();
if (!store) return { ok: false, reason: 'no_store' };
const target = OMNIBAR_TARGETS.includes(draft?.target) ? draft.target : 'homework';
const title = String(draft?.title || '').trim();
const rawBody = String(draft?.body || title || '').trim();
if (!title && !rawBody) return { ok: false, reason: 'empty' };
const subjectId = draft?.subjectId || '';
const dueDate = draft?.dueDate || '';
const timeStr = draft?.timeStr || '';
const estMinutes = Math.max(5, Math.min(480, Number(draft?.estMinutes) || Number(store.settings?.()?.defaultEstimate) || 30));
const priority = draft?.priority || 'normal';
const category = draft?.category || 'homework';
const tags = Array.isArray(draft?.tags) ? draft.tags : [];
const now = Date.now();
const iso = new Date(now).toISOString();
const rand = Math.random().toString(36).slice(2, 6);
const id = `om_${now.toString(36)}_${rand}`;
let outId = '';
let outTitle = title;
let outDue = dueDate;
let outTime = timeStr;
let outEst = estMinutes;
let ok = true;
if (target === 'alarm') {
outTitle = title || (zh ? '学习提醒' : 'Study Bell');
const res = saveCustomAlarm({ time: timeStr || '08:00', label: outTitle, subjectId, days: [], enabled: true }, { store });
ok = Boolean(res);
outId = res?.id || '';
outTime = res?.time || timeStr || '08:00';
outEst = 0;
} else if (target === 'note') {
outTitle = title.split('\n')[0].slice(0, 100) || (zh ? '无题笔记' : 'Untitled Note');
outId = `fn_${now.toString(36)}_${rand}`;
store.add('folio_note', { id: outId, title: outTitle, body: rawBody, subjectId: subjectId ? `ps_${subjectId}` : '', tags, starred: false, created: now, updated: now });
outDue = ''; outTime = ''; outEst = 0;
} else if (target === 'event') {
outId = `ev_${id}`;
outDue = dueDate || u?.today?.() || '';
store.add('events', { id: outId, title: outTitle || (zh ? '日程' : 'Event'), date: outDue, time: timeStr, repeat: 'none', created: iso });
outEst = 0;
} else if (target === 'todo') {
outId = `td_${id}`;
const todoPri = (priority === 'ui' || priority === 'i' || priority === 'high') ? 'high' : (priority === 'low' ? 'low' : 'normal');
store.add('todos', { id: outId, title: outTitle, subjectId, dueDate, estMinutes, priority: todoPri, done: false, created: iso });
} else {
outId = `hw_${id}`;
store.add('homework', { id: outId, title: outTitle, subjectId, dueDate, estMinutes, priority: priority === 'high' ? 'ui' : priority, category, tags, status: 'todo', created: iso });
}
return {
ok, target, id: outId, title: outTitle, subjectId, dueDate: outDue, timeStr: outTime, estMinutes: outEst, tags,
navigateTo: target === 'note' ? 'notes' : ((target === 'alarm' || target === 'event') ? 'today' : 'tasks')
};
}
function commitOmnibarEntry(rawText, overrideTarget = '', deps = {}) {
const store = deps.store || getStore();
const u = deps.u || getU();
const zh = typeof deps.zh === 'boolean' ? deps.zh : isZh();
if (!store) return { ok: false, reason: 'no_store' };
const cls = classifyOmnibarInput(rawText, { store, u, zh, now: deps.now, disambigChoice: deps.disambigChoice });
if (!cls.cleanTitle && !String(rawText || '').trim()) return { ok: false, reason: 'empty' };
const target = OMNIBAR_TARGETS.includes(overrideTarget) ? overrideTarget : cls.target;
const dismissed = new Set(Array.isArray(deps.dismissedTags) ? deps.dismissedTags : []);
const finalTags = (cls.tags || []).filter((tg) => !dismissed.has(tg));
return commitStructuredOmnibarEntry({
target,
title: cls.cleanTitle,
body: target === 'note' ? (cls.body || String(rawText || '').trim()) : '',
subjectId: cls.subjectId,
dueDate: cls.dueDate,
timeStr: cls.timeStr,
estMinutes: cls.estMinutes,
priority: cls.priority,
category: cls.category,
tags: finalTags
}, { store, u, zh });
}
Object.defineProperty(__exp, "getPoeticGreeting", { enumerable: true, get: () => getPoeticGreeting });
Object.defineProperty(__exp, "classifyOmnibarInput", { enumerable: true, get: () => classifyOmnibarInput });
Object.defineProperty(__exp, "computeOmnibarGhost", { enumerable: true, get: () => computeOmnibarGhost });
Object.defineProperty(__exp, "commitStructuredOmnibarEntry", { enumerable: true, get: () => commitStructuredOmnibarEntry });
Object.defineProperty(__exp, "commitOmnibarEntry", { enumerable: true, get: () => commitOmnibarEntry });
Object.defineProperty(__exp, "OMNIBAR_TARGETS", { enumerable: true, get: () => OMNIBAR_TARGETS });
Object.defineProperty(__exp, "WILDCARD_GREETINGS", { enumerable: true, get: () => WILDCARD_GREETINGS });
Object.defineProperty(__exp, "CHRISTMAS_GREETINGS", { enumerable: true, get: () => CHRISTMAS_GREETINGS });
});
__def("features/home/home-view.js", function(__req, __exp) {
const { clear, el } = __req("ui/dom.js");
const { createPixelIcon } = __req("ui/pixel-icons.js");
const { isZh, t } = __req("core/i18n.js");
const { getStore, getSync, getU } = __req("core/env.js");
const { CATEGORIES, HW_PRIORITIES, TODO_PRIORITIES, catLabel, normalizePriority } = __req("core/parser.js");
const { showToast } = __req("ui/toast.js");
const { openAlarmPanel } = __req("ui/alarm-ui.js");
const { startFocusTask } = __req("ui/focus-dock.js");
const { flyCapsuleToTarget, mountModularTagShelf } = __req("ui/tag-drag.js");
const { playSuccessChime, playUiTick } = __req("core/audio.js");
const { OMNIBAR_TARGETS, classifyOmnibarInput, commitOmnibarEntry, commitStructuredOmnibarEntry, computeOmnibarGhost, getPoeticGreeting } = __req("core/omnibar.js");
function renderHomeView(ctx = {}) {
const store = getStore();
const u = getU();
const zh = isZh();
const name = store?.settings?.()?.displayName || '';
let overrideTarget = '';
let disambigChoice = '';
let lastAmbigPhrase = '';
const dismissedAiTags = new Set();
let step2Open = false;
let lastCommit = null;
const root = el('div', { className: 'home-launchpad', 'data-testid': 'home-launchpad' });
const greetingEl = el('h2', {
className: 'home-greeting',
'data-testid': 'home-greeting',
text: getPoeticGreeting(name)
});
const ghostTyped = el('span', { className: 'omni-ghost__typed' });
const ghostSuffix = el('span', { className: 'omni-ghost__suffix' });
const ghostEl = el('div', { className: 'omni-ghost', 'data-testid': 'omnibar-ghost', 'aria-hidden': 'true' }, ghostTyped, ghostSuffix);
const inp = el('input', {
type: 'text',
className: 'input omni-input',
'data-testid': 'omnibar-input',
placeholder: '',
'aria-label': t('home_ph'),
autocomplete: 'off'
});
const nextStepBtn = el('button', {
type: 'button',
className: 'btn btn--sm btn--soft',
'data-testid': 'omnibar-next-step-btn',
text: t('omni_next_step'),
disabled: true
});
const submitBtn = el('button', {
type: 'button',
className: 'btn btn--sm btn--primary',
'data-testid': 'omnibar-submit',
text: t('add')
});
const sideSelect = el('select', {
className: 'select omni-side-select',
'data-testid': 'omni-side-selector',
'aria-label': zh ? '模式' : 'Mode'
},
el('option', { value: '', text: zh ? '自动' : 'Auto' }),
...OMNIBAR_TARGETS.map((tgt) => el('option', { value: tgt, text: t(`omni_${tgt}`) }))
);
const disambigBox = el('div', { className: 'row row--between row--wrap omni-step2', 'data-testid': 'omni-disambig' });
disambigBox.hidden = true;
const targetRow = el('div', { className: 'chips', 'data-testid': 'omni-bottom-selector' });
const previewRow = el('div', { className: 'chips', 'data-testid': 'omnibar-preview' });
const statusEl = el('div', { className: 'cmdk__meta', text: t('omni_step_hint') });
const step2Panel = el('div', { className: 'stack omni-step2', 'data-testid': 'omni-step2-panel' });
step2Panel.hidden = true;
const afterCommitEl = el('div', { className: 'row row--between row--wrap omni-step2', 'data-testid': 'omni-after-commit' });
afterCommitEl.hidden = true;
let lastGhost = { full: '', suffix: '' };
let syncBar = () => {};
const tagShelf = mountModularTagShelf({
store,
zh,
input: inp,
onChange: () => syncBar(),
testId: 'home-omni-tokens'
});
const finishCommitEffects = (res, srcRect) => {
getSync()?.now?.();
lastCommit = res;
inp.value = '';
overrideTarget = '';
disambigChoice = '';
lastAmbigPhrase = '';
dismissedAiTags.clear();
step2Open = false;
step2Panel.hidden = true;
syncBar();
const destView = res.target === 'alarm' ? 'today' : (res.navigateTo || 'tasks');
const alarmBtn = res.target === 'alarm' ? document.getElementById('alarm-topbar-btn') : null;
const navMatch = Array.from(document.querySelectorAll(`#sidebar [data-view="${destView}"], #tabbar [data-view="${destView}"]`))
.find((n) => (n.getBoundingClientRect?.()?.width || 0) > 0);
const destEl = alarmBtn || navMatch || null;
if (destEl && srcRect) flyCapsuleToTarget(srcRect, destEl, res.title);
playSuccessChime();
showToast(`${t(`omni_${res.target}`)}: ${res.title}`, 'ok', res.navigateTo && ctx.navigate ? {
label: zh ? '查看' : 'Open',
onClick: () => ctx.navigate(res.navigateTo)
} : undefined);
statusEl.textContent = `${t(`omni_${res.target}`)} · ${res.title}`;
};
syncBar = () => {
const val = inp.value;
if (!val.trim()) {
disambigChoice = '';
lastAmbigPhrase = '';
dismissedAiTags.clear();
step2Open = false;
step2Panel.hidden = true;
}
const cls = classifyOmnibarInput(val, { store, u, zh, disambigChoice });
if (cls.ambiguity) {
if (cls.ambiguity.rawPhrase !== lastAmbigPhrase) lastAmbigPhrase = cls.ambiguity.rawPhrase;
} else if (disambigChoice && !val.includes(lastAmbigPhrase)) {
disambigChoice = '';
lastAmbigPhrase = '';
}
const activeTarget = overrideTarget || cls.target;
lastGhost = computeOmnibarGhost(val, { store });
sideSelect.value = overrideTarget;
ghostTyped.textContent = val;
ghostSuffix.textContent = lastGhost.suffix || (val ? '' : lastGhost.full);
nextStepBtn.disabled = !val.trim();
tagShelf.syncActive(val);
const nlp = globalThis.__LANDSCAPE_NLP__;
if (nlp?.renderDisambig) {
nlp.renderDisambig(disambigBox, {
el, clear, t, activeTarget, cls, disambigChoice,
onChoose: (choice) => { disambigChoice = choice; playUiTick(); syncBar(); }
});
} else {
clear(disambigBox);
disambigBox.hidden = true;
}
clear(targetRow);
for (const tgt of OMNIBAR_TARGETS) {
targetRow.appendChild(el('button', {
type: 'button',
className: `chip${activeTarget === tgt ? ' is-active' : ''}`,
'data-testid': `omni-target-${tgt}`,
text: t(`omni_${tgt}`),
onClick: () => {
overrideTarget = overrideTarget === tgt ? '' : tgt;
syncBar();
inp.focus();
}
}));
}
if (nlp?.renderPreview) {
nlp.renderPreview(previewRow, {
el, clear, t, createPixelIcon, cls, overrideTarget, activeTarget, dismissedAiTags,
hasText: Boolean(val.trim()),
onToggleAiTag: (v) => { if (dismissedAiTags.has(v)) dismissedAiTags.delete(v); else dismissedAiTags.add(v); syncBar(); }
});
} else {
clear(previewRow);
if (val.trim()) for (const b of cls.badges) previewRow.appendChild(el('span', { className: 'chip', text: b }));
}
if (step2Open && val.trim() && nlp?.renderStep2) {
nlp.renderStep2(step2Panel, {
el, clear, t, zh, storeRef: store, dateUtil: u,
categories: CATEGORIES, hwPriorities: HW_PRIORITIES, tdPriorities: TODO_PRIORITIES,
catLabel, normalizePriority, targets: OMNIBAR_TARGETS, cls, overrideTarget,
rawInput: val, dismissedAiTags,
onOverrideTarget: (tgt) => { overrideTarget = tgt; sideSelect.value = tgt; },
onBack: () => { step2Open = false; step2Panel.hidden = true; inp.focus(); },
onCommit: (draft, andGo) => {
const srcRect = inp.getBoundingClientRect?.() || null;
const res = commitStructuredOmnibarEntry(draft, { store, u, zh });
if (!res?.ok) return;
finishCommitEffects(res, srcRect);
if (!andGo) return;
if (res.target === 'homework' || res.target === 'todo') {
startFocusTask({ id: res.id, kind: res.target, title: res.title, subjectId: res.subjectId, estMinutes: res.estMinutes, withBreath: true });
} else if (res.target === 'alarm') openAlarmPanel();
else if (res.navigateTo) ctx.navigate?.(res.navigateTo);
}
});
} else {
clear(step2Panel);
step2Panel.hidden = true;
}
if (nlp?.renderAfterCommit) {
nlp.renderAfterCommit(afterCommitEl, {
el, clear, t, zh, createPixelIcon, lastCommit,
onFocusTask: (res) => startFocusTask({ id: res.id, kind: res.target, title: res.title, subjectId: res.subjectId || '', estMinutes: res.estMinutes || 30, withBreath: true }),
onOpenAlarm: () => openAlarmPanel(),
onNavigate: (v) => ctx.navigate?.(v)
});
}
};
sideSelect.addEventListener('change', () => {
overrideTarget = sideSelect.value;
syncBar();
inp.focus();
});
nextStepBtn.addEventListener('click', () => {
if (!inp.value.trim()) return;
step2Open = true;
playUiTick();
syncBar();
});
const handleSubmit = () => {
if (!inp.value.trim()) return;
const srcRect = inp.getBoundingClientRect?.() || null;
const res = commitOmnibarEntry(inp.value, overrideTarget, {
store, u, zh, disambigChoice, dismissedTags: Array.from(dismissedAiTags)
});
if (!res?.ok) return;
finishCommitEffects(res, srcRect);
};
inp.addEventListener('input', syncBar);
inp.addEventListener('keydown', (e) => {
if (e.key === 'Tab' && lastGhost.suffix) {
e.preventDefault();
inp.value = lastGhost.full;
syncBar();
} else if (e.key === 'ArrowRight' && lastGhost.suffix && inp.selectionStart === inp.value.length) {
e.preventDefault();
inp.value = lastGhost.full;
syncBar();
} else if (e.key === 'Enter' && e.shiftKey) {
e.preventDefault();
if (inp.value.trim()) { step2Open = true; syncBar(); }
} else if (e.key === 'Enter' && !e.isComposing) {
e.preventDefault();
handleSubmit();
}
});
submitBtn.addEventListener('click', handleSubmit);
const omniCard = el('div', 'card card--pad stack home-omni',
el('div', 'row home-omni__row', sideSelect, el('div', 'omni-stack', ghostEl, inp), nextStepBtn, submitBtn),
disambigBox,
tagShelf.el,
previewRow,
step2Panel,
el('div', 'row row--between row--wrap', targetRow, statusEl),
afterCommitEl
);
const navBar = el('div', 'row row--center row--wrap',
el('button', { type: 'button', className: 'btn btn--xs btn--soft', text: t('nav_today'), onClick: () => ctx.navigate?.('today') }),
el('button', { type: 'button', className: 'btn btn--xs btn--soft', onClick: () => ctx.navigate?.('valley') }, createPixelIcon('village', 12), el('span', { text: t('nav_valley') })),
el('button', { type: 'button', className: 'btn btn--xs btn--soft', text: t('nav_notes'), onClick: () => ctx.navigate?.('notes') }),
el('button', { type: 'button', className: 'btn btn--xs btn--soft', onClick: () => openAlarmPanel() }, createPixelIcon('alarm', 12), el('span', { text: t('alarm_title') }))
);
root.appendChild(greetingEl);
root.appendChild(omniCard);
root.appendChild(navBar);
syncBar();
return root;
}
Object.defineProperty(__exp, "renderHomeView", { enumerable: true, get: () => renderHomeView });
});
__def("features/today/today-view.js", function(__req, __exp) {
const { clear, el, patchKeyedList } = __req("ui/dom.js");
const { icon } = __req("ui/icons.js");
const { isZh, t } = __req("core/i18n.js");
const { getStore, getU } = __req("core/env.js");
const { computeEffortBudget, rescheduleOverdue } = __req("core/tasks.js");
const { renderQuickCapture, renderTaskRow } = __req("features/tasks/task-ui.js");
const { showToast } = __req("ui/toast.js");
const { openDialog } = __req("ui/dialog.js");
const { getNextUpcomingAlarm } = __req("core/alarms.js");
const { openAlarmPanel } = __req("ui/alarm-ui.js");
const { createPixelIcon } = __req("ui/pixel-icons.js");
const { flyCapsuleToTarget } = __req("ui/tag-drag.js");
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
const card = el('div', 'hero-now');
if (cur?.entry) {
const subj = store.subjectName(cur.subjectId || cur.entry.subjectId) || cur.entry.subjectName || '';
const endMin = parseHmMin(cur.end || cur.period?.end);
const rem = Number.isFinite(endMin) ? Math.max(1, endMin - nowM) : 1;
card.appendChild(el('span', { className: 'hero-now__eyebrow', text: t('now_eyebrow') }));
card.appendChild(el('div', { className: 'hero-now__title', text: subj }));
card.appendChild(el('div', {
className: 'hero-now__meta',
text: t('ends_in', { m: rem, room: cur.room || cur.entry.room || '—' })
}));
} else if (nxt?.entry) {
const subj = store.subjectName(nxt.subjectId || nxt.entry.subjectId) || nxt.entry.subjectName || '';
const startMin = parseHmMin(nxt.start || nxt.period?.start);
const wait = Number.isFinite(startMin) ? Math.max(1, startMin - nowM) : 1;
card.appendChild(el('span', { className: 'hero-now__eyebrow', text: t('up_next_eyebrow') }));
card.appendChild(el('div', { className: 'hero-now__title', text: subj }));
card.appendChild(el('div', {
className: 'hero-now__meta',
text: t('starts_in', { m: wait, room: nxt.room || nxt.entry.room || '—' })
}));
} else {
card.appendChild(el('span', { className: 'hero-now__eyebrow', text: lessons.length ? t('today') : t('no_classes_today') }));
card.appendChild(el('div', { className: 'hero-now__title', text: t('after_school_title') }));
card.appendChild(el('div', { className: 'hero-now__meta', text: t('after_school_sub') }));
}
const nextBell = getNextUpcomingAlarm();
if (nextBell) {
card.appendChild(el('button', {
type: 'button',
className: 'chip alarm-today-pill',
'data-testid': 'today-next-bell',
onClick: () => openAlarmPanel()
}, createPixelIcon('alarm', 12), el('span', { text: `${t('alarm_next_bell')}: ${nextBell.time} · ${nextBell.shortTitle}` })));
}
return card;
}
function buildBudgetCard(budget, onRefresh) {
const store = getStore();
const u = getU();
const pct = Math.min(100, Math.round(budget.ratio * 100));
const fillCls = budget.status === 'heavy' ? 'progress__fill is-over'
: budget.status === 'steady' ? 'progress__fill is-warn' : 'progress__fill';
const caps = [60, 90, 120, 180].map((m) => el('button', {
type: 'button',
className: `chip${budget.capMins === m ? ' is-active' : ''}`,
text: m >= 60 && m % 60 === 0 ? `${m / 60}h` : `${m}m`,
onClick: () => {
store.setSettings({ dailyCapMins: m });
onRefresh();
}
}));
return el('div', 'card card--pad budget-card',
el('div', 'budget-card__row',
el('strong', { text: t('budget_title') }),
el('span', { className: 'mono', text: `${u.fmtMinutes(budget.openMins)} / ${u.fmtMinutes(budget.capMins)}` })
),
el('div', 'progress', el('div', { className: fillCls, style: { width: `${pct}%` } })),
el('div', 'budget-card__row',
el('span', { className: 'cmdk__meta', text: t(`budget_${budget.status}`) }),
el('div', 'chips', ...caps)
),
el('div', 'row row--between',
el('span', { className: 'cmdk__meta', text: t('digest_title') }),
el('span', { className: 'chip chip--ok', text: t('digest_val', { mins: budget.weekFocusMins, done: budget.completedCount }) })
)
);
}
function buildForgivenessBanner(overdueCount, onRefresh) {
const store = getStore();
const u = getU();
const today = u.today();
const tomorrow = u.addDays(today, 1);
const move = (targetDay) => {
const res = rescheduleOverdue(targetDay, { store, u });
onRefresh();
if (res.count > 0) {
notifyStudyValleyEvent('forgiven');
showToast(t('forgive_moved', { n: res.count }), 'ok', {
label: t('undo'),
onClick: () => {
res.undo();
onRefresh();
}
});
}
};
return el('div', 'card card--pad forgiveness-card stack',
el('div', { className: 'card__title', text: t('forgive_title', { n: overdueCount }) }),
el('p', { className: 'cmdk__meta', text: t('forgive_sub') }),
el('div', 'row row--wrap',
el('button', { type: 'button', className: 'btn btn--sm btn--primary', text: t('forgive_tonight'), onClick: () => move(today) }),
el('button', { type: 'button', className: 'btn btn--sm', text: t('forgive_tomorrow'), onClick: () => move(tomorrow) })
)
);
}
function openEventDialog(dayKey, onSaved, existingEv = null) {
const store = getStore();
const isNew = !existingEv;
const titleInp = el('input', { type: 'text', className: 'input', autofocus: true, value: existingEv?.title || '' });
const dateInp = el('input', { type: 'date', className: 'input', value: existingEv?.date || dayKey });
const timeInp = el('input', { type: 'time', className: 'input', value: existingEv?.time || '16:00' });
const repSel = el('select', 'select',
el('option', { value: 'none', text: t('repeat_none') }),
el('option', { value: 'daily', text: t('repeat_daily') }),
el('option', { value: 'weekly', text: t('repeat_weekly') }),
el('option', { value: 'monthly', text: t('repeat_monthly') })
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
onSaved();
return true;
}
});
openDialog({
title: isNew ? t('add_event') : t('event_edit'),
size: 'sm',
body: el('div', 'formgrid',
el('label', 'field field--wide', el('span', { className: 'field__label', text: t('title_label') }), titleInp),
el('label', 'field', el('span', { className: 'field__label', text: t('due_label') }), dateInp),
el('label', 'field', el('span', { className: 'field__label', text: isZh() ? '时间' : 'Time' }), timeInp),
el('label', 'field field--wide', el('span', { className: 'field__label', text: t('event_repeat') }), repSel)
),
actions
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
const topCard = el('div', { className: 'card', 'data-testid': 'today-top-card' },
el('div', 'card__head',
el('div', 'card__title', icon('today', 17), el('span', { text: t('top3_title') })),
seeAllBtn
),
topBody
);
const topSig = (tk) => `${tk.kind}|${tk.done ? 1 : 0}|${tk.title}|${tk.dueDate || ''}|${tk.priority || ''}|${tk.estMinutes || 0}`;
const rerender = () => {
clear(root);
root.appendChild(buildContent());
};
function buildContent() {
const budget = computeEffortBudget(today, undefined, { store, u });
const frag = document.createDocumentFragment();
frag.appendChild(el('div', 'today-grid',
buildNowCard(today),
buildBudgetCard(budget, rerender)
));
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
frag.appendChild(buildForgivenessBanner(budget.overdueCount, rerender));
}
const allOpenCount = store.stats().open + (store.todoStats?.().open || 0);
seeAllBtn.textContent = t('see_all_tasks', { n: allOpenCount });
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
onClick: () => openEventDialog(selectedDay, rerender, ev)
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
const mDate = u.fromKey(monthCursor);
const yr = mDate.getFullYear();
const mo = mDate.getMonth();
const monFirst = store.settings().weekStartMonday !== false;
const keys = u.monthMatrix(yr, mo, monFirst).flat();
const navRow = el('div', 'row row--between',
el('button', {
type: 'button',
className: 'iconbtn iconbtn--bordered',
'aria-label': t('prev_month'),
onClick: () => { monthCursor = u.toKey(new Date(yr, mo - 1, 1)); rerender(); }
}, icon('chevronLeft', 16)),
el('strong', { text: u.monthName(yr, mo, isZh() ? 'zh' : 'en') }),
el('button', {
type: 'button',
className: 'iconbtn iconbtn--bordered',
'aria-label': t('next_month'),
onClick: () => { monthCursor = u.toKey(new Date(yr, mo + 1, 1)); rerender(); }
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
onClick: () => { selectedDay = key; rerender(); }
},
el('strong', { text: String(dt.getDate()) }),
(hasTask || hasEv) ? el('span', 'weekstrip__dots', hasTask ? el('span', 'weekstrip__dot') : null, hasEv ? el('span', 'weekstrip__dot') : null) : null);
})
);
calBody.appendChild(navRow);
calBody.appendChild(grid);
}
frag.appendChild(el('div', 'card',
el('div', 'card__head',
el('div', 'card__title', icon('calendar', 17), el('span', { text: u.formatDateLong(selectedDay, isZh() ? 'zh' : 'en') })),
el('div', 'row',
el('button', {
type: 'button',
className: 'btn btn--xs',
text: t('add_event'),
onClick: () => openEventDialog(selectedDay, rerender)
}),
el('button', {
type: 'button',
className: 'btn btn--xs btn--soft',
text: showMonth ? t('hide_month') : t('month_toggle'),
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
const { getStore, getU } = __req("core/env.js");
const { normalizePriority } = __req("core/parser.js");
const { getUnifiedTasks } = __req("core/tasks.js");
const { renderQuickCapture, renderTaskRow, openTaskEditor } = __req("features/tasks/task-ui.js");
const { mountNpcPerch, mountSeasonalTrace } = __req("ui/npc-perch.js");
const { computeValleyState } = __req("core/valley-state.js");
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
function renderForecastPane() {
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
el('div', { className: 'seg', role: 'tablist' }, ...[['due', t('forecast_due')], ['spread', t('forecast_spread')]].map(([mode, lbl]) => el('button', {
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
el('span', { className: 'chip', text: `${t('forecast_busiest')}: ${u.formatDateShort(busiest.key, isZh() ? 'zh' : 'en')} (${busiest.mins}m)` })
),
...(selDay.entries.length
? selDay.entries.map((e) => el('div', 'kv-row', el('span', { text: e.title }), el('span', { className: 'mono', text: `${e.slice}m` })))
: [el('div', { className: 'cmdk__meta', text: t('task_empty') })])
);
out.appendChild(el('div', 'card',
el('div', 'card__head', el('div', 'card__title', icon('chart', 17), el('span', { text: t('task_tab_forecast') }))),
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
{ id: 'q1', tag: 'Q1', pri: 'ui', title: t('matrix_q1') },
{ id: 'q2', tag: 'Q2', pri: 'i', title: t('matrix_q2') },
{ id: 'q3', tag: 'Q3', pri: 'u', title: t('matrix_q3') },
{ id: 'q4', tag: 'Q4', pri: 'normal', title: t('matrix_q4') }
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
const modeSlot = el('div', 'stack');
const taskSig = (tk) => `${tk.kind}|${tk.done ? 1 : 0}|${tk.title}|${tk.dueDate || ''}|${tk.subjectId || ''}|${tk.priority || ''}|${tk.estMinutes || 0}`;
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
if (!all.length) {
patchKeyedList(listWrap, [], (tk) => tk.id, () => el('div'));
clear(listSlot);
const emp = el('div', 'empty', icon('check', 24), el('span', { text: t('task_empty') }));
mountSeasonalTrace(emp);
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
if (viewState.tab === 'forecast') {
modeSlot.appendChild(renderForecastPane());
return;
}
if (viewState.tab === 'matrix') {
modeSlot.appendChild(renderMatrixPane());
return;
}
const filterBtns = el('div', 'chips chips--scroll',
...[['open', t('task_open')], ['soon', t('task_soon')], ['exams', t('task_exams')], ['done', t('task_done')]].map(([id, label]) => el('button', {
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
el('option', { value: '', text: t('task_all_subj') }),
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
modeSlot.appendChild(listSlot);
drawList();
};
const tabBar = el('div', { className: 'seg', role: 'tablist' }, ...[
['list', t('task_tab_list')],
['forecast', t('task_tab_forecast')],
['matrix', t('task_tab_matrix')]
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
mountNpcPerch(qcCard, { character: 'pip', slot: 'tasks', state: computeValleyState(store) });
root.appendChild(qcCard);
root.appendChild(el('div', 'row row--between', tabBar));
root.appendChild(modeSlot);
drawMode();
return root;
}
Object.defineProperty(__exp, "resetTasksViewState", { enumerable: true, get: () => resetTasksViewState });
Object.defineProperty(__exp, "renderTasksView", { enumerable: true, get: () => renderTasksView });
});
__def("features/timetable/timetable-view.js", function(__req, __exp) {
const { clear, el } = __req("ui/dom.js");
const { icon } = __req("ui/icons.js");
const { isZh, t } = __req("core/i18n.js");
const { getStore, getTimetableImport, getU } = __req("core/env.js");
const { ensureStudyLoaded } = __req("core/loader.js");
const { openDialog } = __req("ui/dialog.js");
const { showToast } = __req("ui/toast.js");
const { mountNpcPerch } = __req("ui/npc-perch.js");
const { computeValleyState } = __req("core/valley-state.js");
const DOW_EN = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const DOW_ZH = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];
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
el('option', { value: 'all', text: t('tt_both') }),
el('option', { value: 'A', text: t('tt_week_a') }),
el('option', { value: 'B', text: t('tt_week_b') })
);
weekSel.value = existing?.week || 'all';
const body = el('div', 'formgrid',
el('label', 'field field--wide', el('span', { className: 'field__label', text: t('subject_label') }), subjSel),
el('label', 'field', el('span', { className: 'field__label', text: t('tt_room') }), roomInp),
el('label', 'field', el('span', { className: 'field__label', text: t('tt_teacher') }), teacherInp),
el('label', 'field field--wide', el('span', { className: 'field__label', text: t('tt_week_scope') }), weekSel)
);
const actions = [];
if (existing) {
actions.push({
label: t('tt_clear'),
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
showToast(t('tt_subj_req'), 'warn');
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
if (existing) store.patch('timetable', existing.id, patch);
else store.add('timetable', patch);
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
title: t('tt_periods'),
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
text: t('tt_week_a'),
onClick: () => { weekView = 'A'; rerender(); }
}),
el('button', {
type: 'button',
role: 'tab',
'aria-selected': String(weekView === 'B'),
className: `seg__btn${weekView === 'B' ? ' is-active' : ''}`,
text: t('tt_week_b'),
onClick: () => { weekView = 'B'; rerender(); }
})
);
const setActualBtn = actualWeek !== weekView
? el('button', {
type: 'button',
className: 'btn btn--xs btn--soft',
text: t('tt_set_week'),
onClick: () => {
store.setRotationWeek(weekView, today);
showToast(t('toast_saved'), 'ok');
rerender();
}
})
: null;
const toolbar = el('div', 'row row--between row--wrap',
el('div', 'row row--wrap', wkSeg, setActualBtn),
el('div', 'row',
el('button', {
type: 'button',
className: 'btn btn--sm',
'data-testid': 'tt-import-btn',
onClick: async () => {
await ensureStudyLoaded();
const imp = getTimetableImport();
if (imp?.open) imp.open(rerender);
}
}, icon('upload', 15), el('span', { text: t('tt_import') })),
el('button', {
type: 'button',
className: 'btn btn--sm btn--ghost',
text: t('tt_periods'),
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
style: sCol ? { borderLeftWidth: '3px', borderLeftColor: sCol } : undefined,
onClick: () => openCellDialog(d, p, weekView, rerender)
},
sName
? [
el('div', { style: { fontWeight: '650', fontSize: '12.5px' }, text: sName }),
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
const vState = computeValleyState(store);
mountNpcPerch(gridCard, {
character: 'milo',
slot: 'timetable',
accentColor: vState.companions.milo.scarfColor,
state: vState
});
root.appendChild(gridCard);
};
rerender();
return root;
}
Object.defineProperty(__exp, "renderTimetableView", { enumerable: true, get: () => renderTimetableView });
});
__def("features/valley/valley-shell.js", function(__req, __exp) {
const { clear, el } = __req("ui/dom.js");
const { ensureStudyLoaded, isStudyLoaded } = __req("core/loader.js");
function renderValleyShellView(ctx) {
const wrap = el('div', 'stack');
const mount = () => {
clear(wrap);
if (typeof globalThis.__V10_RENDER_VALLEY__ === 'function') {
wrap.appendChild(globalThis.__V10_RENDER_VALLEY__(ctx));
return true;
}
return false;
};
if (!isStudyLoaded() || !mount()) {
wrap.appendChild(el('div', 'card empty', el('span', { text: 'Loading Study Valley…' })));
ensureStudyLoaded().then((ok) => {
if (ok && !ctx.scope?.signal?.aborted) mount();
});
}
return wrap;
}
Object.defineProperty(__exp, "renderValleyShellView", { enumerable: true, get: () => renderValleyShellView });
});
__def("features/study/study-view.js", function(__req, __exp) {
const { clear, el } = __req("ui/dom.js");
const { ensureStudyLoaded, isStudyLoaded } = __req("core/loader.js");
function renderStudyShellView(ctx) {
const wrap = el('div', 'stack');
const mount = () => {
clear(wrap);
if (typeof globalThis.__V10_RENDER_STUDY__ === 'function') {
wrap.appendChild(globalThis.__V10_RENDER_STUDY__(ctx));
return true;
}
return false;
};
if (!isStudyLoaded() || !mount()) {
wrap.appendChild(el('div', 'card empty', el('span', { text: 'Loading Study Studios…' })));
ensureStudyLoaded().then((ok) => {
if (ok && !ctx.scope?.signal?.aborted) mount();
});
}
return wrap;
}
Object.defineProperty(__exp, "renderStudyShellView", { enumerable: true, get: () => renderStudyShellView });
});
__def("ui/kairios-egg.js", function(__req, __exp) {
const { el } = __req("ui/dom.js");
const { isZh, t } = __req("core/i18n.js");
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
el('div', 'card__title', el('span', { text: t('set_about') })),
el('span', { className: 'chip mono', text: `${globalThis.APP_VERSION || 'V10.1.10-XMAS'}` })
),
el('div', 'card__body', stage)
);
}
Object.defineProperty(__exp, "resetKairiosEggState", { enumerable: true, get: () => resetKairiosEggState });
Object.defineProperty(__exp, "renderKairiosAboutCard", { enumerable: true, get: () => renderKairiosAboutCard });
});
__def("features/settings/settings-view.js", function(__req, __exp) {
const { clear, el } = __req("ui/dom.js");
const { isZh, setLang, t } = __req("core/i18n.js");
const { getStore, getSync, getU } = __req("core/env.js");
const { ACCENTS, PIXEL_STYLES, THEMES, getAccentPref, getDensityPref, getPixelPref, getSeasonalPref, getSnowPref, getThemePref, setAccent, setDensity, setPixel, setSeasonal, setSnow, setTheme } = __req("core/theme.js");
const { openDialog, confirmDialog } = __req("ui/dialog.js");
const { showToast } = __req("ui/toast.js");
const { getValleyPref, setValleyPref } = __req("core/valley-state.js");
const { startOnboardingLazy } = __req("ui/onboarding-shell.js");
const { getSoundPref, playUiTick, setSoundPref } = __req("core/audio.js");
const { renderKairiosAboutCard } = __req("ui/kairios-egg.js");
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
wrap.appendChild(el('div', 'kv-row',
el('div', 'row',
el('span', { className: 'taskrow__dot', style: { background: s.color || '#2563eb' } }),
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
title: t('set_subjects'),
body: wrap,
size: 'md',
actions: [{ label: t('done'), kind: 'primary', onClick: () => onDone?.() }]
});
}
function renderSettingsView(onGlobalRefresh) {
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
el('div', 'card__head', el('div', 'card__title', el('span', { text: t('set_appearance') }))),
el('div', 'card__body',
el('div', 'kv-row', el('span', { text: t('set_display_name') }), nameInp),
el('div', 'kv-row', el('span', { text: t('set_theme') }), themeSeg),
el('div', 'kv-row', el('span', { text: t('set_accent') }), accRow),
el('div', 'kv-row', el('span', { text: t('set_pixel') }), pixelSeg),
el('div', 'kv-row', el('span', { text: t('set_density') }), denSeg),
el('div', 'kv-row', el('span', { text: t('set_seasonal') }), seasonalSeg),
el('div', 'kv-row', el('span', { text: t('set_snow') }), snowSeg),
el('div', 'kv-row', el('span', { text: t('set_sfx') }), sfxSeg),
el('div', 'kv-row', el('span', { text: t('set_valley') }), valleySeg),
el('div', 'kv-row',
el('span', { text: t('set_replay_guide') }),
el('button', {
type: 'button',
className: 'btn btn--sm btn--soft',
'data-testid': 'replay-onboarding-btn',
text: t('replay_guide_btn'),
onClick: () => startOnboardingLazy({
force: true,
navigate: (v) => { globalThis.location.hash = `#${v}`; },
refresh: onGlobalRefresh
})
})
),
el('div', 'kv-row', el('span', { text: t('set_lang') }), langSeg)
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
el('div', 'card__head', el('div', 'card__title', el('span', { text: t('set_academic') }))),
el('div', 'card__body',
el('div', 'kv-row', el('span', { text: t('set_daily_cap') }), capInp),
el('div', 'kv-row', el('span', { text: t('set_def_est') }), estInp),
el('div', 'kv-row', el('span', { text: t('set_cutoff') }), cutInp),
el('div', 'kv-row', el('span', { text: t('set_method') }), methodSeg),
el('div', 'kv-row',
el('span', { text: t('set_subjects') }),
el('button', { type: 'button', className: 'btn btn--sm', text: t('set_subjects'), onClick: () => openSubjectsManager(onGlobalRefresh) })
)
)
));
const sync = getSync();
const st = sync?.state?.() || {};
const codeInp = el('input', { type: 'text', className: 'input', value: st.code || '', placeholder: t('set_pair_ph') });
codeInp.style.maxWidth = '180px';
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
title: t('set_import'),
body: t('set_import_mode'),
size: 'sm',
actions: [
{ label: t('cancel') },
{ label: t('set_import_merge'), onClick: () => doImport('merge') },
{ label: t('set_import_replace'), kind: 'danger', submit: true, onClick: () => doImport('replace') }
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
className: `chip${st.status === 'error' ? ' chip--danger' : st.status === 'online' ? ' chip--ok' : ''}`,
text: `${st.status || 'idle'} · ${t('set_sync_devices', { n: st.deviceCount || 1 })}`
})
: null;
root.appendChild(el('div', 'card',
el('div', 'card__head',
el('div', 'card__title', el('span', { text: t('set_sync') })),
el('div', 'row',
syncStatusChip,
el('span', { className: 'chip mono', text: `${globalThis.APP_VERSION || 'V10.1.0'} · ${globalThis.APP_BUILD || ''}` })
)
),
el('div', 'card__body',
el('div', 'kv-row',
el('span', { text: t('set_pair_code') }),
el('div', 'row row--wrap',
codeInp,
el('button', {
type: 'button',
className: 'btn btn--sm btn--primary',
text: t('set_connect'),
onClick: async () => {
const code = codeInp.value.trim();
if (code.length < 8) { showToast(t('set_code_short'), 'warn'); return; }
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
text: t('set_gen_code'),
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
st.code ? el('button', { type: 'button', className: 'btn btn--sm', text: t('set_sync_now'), onClick: () => sync?.now?.() }) : null,
st.code ? el('button', {
type: 'button',
className: 'btn btn--sm',
text: t('set_copy_link'),
onClick: async () => {
const link = `${globalThis.location.origin}${globalThis.location.pathname}?pair=${encodeURIComponent(st.code)}`;
try {
await globalThis.navigator?.clipboard?.writeText(link);
showToast(t('set_link_copied'), 'ok');
} catch (_) {
codeInp.value = link;
codeInp.select();
showToast(t('set_link_copied'), 'ok');
}
}
}) : null,
st.code ? el('button', { type: 'button', className: 'btn btn--sm btn--danger', text: t('set_unpair'), onClick: () => { sync?.unpair?.(); onGlobalRefresh?.(); } }) : null
)
),
el('div', 'kv-row',
el('span', { text: `${isZh() ? '记录总数' : 'Stored records'}: ${store.countRecords?.() || 0}` }),
el('div', 'row row--wrap',
fileInp,
el('button', {
type: 'button',
className: 'btn btn--sm',
text: t('set_export'),
onClick: () => getU().download(`s-planner-backup-${getU().today()}.json`, store.exportText(), 'application/json')
}),
el('button', { type: 'button', className: 'btn btn--sm', text: t('set_import'), onClick: () => fileInp.click() }),
el('button', {
type: 'button',
className: 'btn btn--sm btn--danger',
text: t('set_reset_data'),
onClick: async () => {
const ok = await confirmDialog({
title: t('set_reset_data'),
message: t('set_reset_confirm'),
confirmLabel: t('set_reset_data'),
kind: 'danger'
});
if (!ok) return;
store.snapshot?.('pre-reset');
store.wipe();
showToast(t('toast_deleted'), 'ok');
onGlobalRefresh?.();
}
})
)
)
)
));
root.appendChild(renderKairiosAboutCard());
return root;
}
Object.defineProperty(__exp, "openSubjectsManager", { enumerable: true, get: () => openSubjectsManager });
Object.defineProperty(__exp, "renderSettingsView", { enumerable: true, get: () => renderSettingsView });
});
__def("main.js", function(__req, __exp) {
const { APP_BUILD, APP_VERSION } = __req("engines/build.js");
const { clear, el } = __req("ui/dom.js");
const { icon } = __req("ui/icons.js");
const { initLang, isZh, setLang, t, installLegacyI18nBridge } = __req("core/i18n.js");
const { initAudioUnlock } = __req("core/audio.js");
const { getFolioHost, getStore, getSync, getU, withRelayUrl } = __req("core/env.js");
const { applyThemeAttributes, getSeasonalPref, getSnowPref, getThemePref, initThemeWatcher, setSnow, setTheme } = __req("core/theme.js");
const { initPixelSnow, syncPixelSnow } = __req("ui/pixel-snow.js");
const { createPixelIcon } = __req("ui/pixel-icons.js");
const { maybeLaunchOnboardingLazy } = __req("ui/onboarding-shell.js");
const { ViewScope, formatHash, parseHash, shouldRefreshView } = __req("core/router.js");
const { scheduleIdlePreload } = __req("core/loader.js");
const { showToast } = __req("ui/toast.js");
const { closeAllDialogs, confirmDialog, isDialogOpen, openDialog, setOnDialogsClosed } = __req("ui/dialog.js");
const { openCommandPalette } = __req("ui/command-palette.js");
const { restoreFocusSession, getFocusState, startFocusTask } = __req("ui/focus-dock.js");
const { createTopbarAlarmButton, initAlarmEngine } = __req("ui/alarm-ui.js");
const { createPixelHolly, createPixelLandscapeMark, createPixelSantaHat, createPixelSantaWidget, destroySeasonalLoop } = __req("ui/seasonal.js");
const { computeValleyState } = __req("core/valley-state.js");
const { destroyNpcPerches } = __req("ui/npc-perch.js");
const { renderHomeView } = __req("features/home/home-view.js");
const { renderTodayView, resetTodayState } = __req("features/today/today-view.js");
const { renderTasksView, resetTasksViewState } = __req("features/tasks/tasks-view.js");
const { renderTimetableView } = __req("features/timetable/timetable-view.js");
const { activateGalaxyStage, getNotesModePref, renderFastNotesList, resetNotesFilterState, setNotesModePref } = __req("features/notes/notes-view.js");
const { renderValleyShellView } = __req("features/valley/valley-shell.js");
const { renderStudyShellView } = __req("features/study/study-view.js");
const { renderSettingsView } = __req("features/settings/settings-view.js");
const NAV_TABS = [
['home', 'home', 'nav_home'],
['today', 'today', 'nav_today'],
['tasks', 'tasks', 'nav_tasks'],
['timetable', 'timetable', 'nav_timetable'],
['notes', 'notes', 'nav_notes'],
['valley', 'valley', 'nav_valley'],
['study', 'study', 'nav_study']
];
const route = { view: 'home', sub: '' };
let activeScope = null;
let drawerOpen = false;
let folioStageEl = null;
function installCompatibilityGlobals() {
installLegacyI18nBridge();
if (!globalThis.Tools) {
const reg = [];
globalThis.Tools = {
registry: reg,
RETIRED: ['ai', 'summarize', 'quizgen', 'notes', 'picker', 'dice', 'budget', 'sleep', 'scratch', 'update'],
register: (def) => { if (def && !reg.some((x) => x.id === def.id)) reg.push(def); },
byId: (id) => reg.find((x) => x.id === id) || null,
label: (o) => (typeof o === 'string' ? o : (isZh() ? o?.zh : o?.en) || '')
};
}
globalThis.UI = {
dialog: openDialog,
closeAll: closeAllDialogs,
toast: showToast,
icon,
isOpen: isDialogOpen,
set onDialogsClosed(fn) { setOnDialogsClosed(fn); },
el: (tag, cls, txt) => el(tag, { className: cls || '', text: txt || '' })
};
globalThis.Views = {
el: (tag, cls, txt) => el(tag, { className: cls || '', text: txt || '' }),
card: (title) => el('div', 'card', el('div', 'card__head', el('div', { className: 'card__title', text: title || '' })))
};
globalThis.App = {
go: (v, sub) => navigate(v, sub, 'push'),
refresh: () => renderCurrentView(),
startFocusTask
};
globalThis.__computeValleyState = () => computeValleyState(getStore(), getFocusState());
}
function setDrawer(open) {
drawerOpen = Boolean(open);
const sb = document.getElementById('sidebar');
const scrim = document.getElementById('sidebar-scrim');
sb?.classList.toggle('is-open', drawerOpen);
scrim?.classList.toggle('is-open', drawerOpen);
}
function navigate(view, sub = '', historyMode = 'push') {
const normalized = parseHash(formatHash(view, sub));
const changed = normalized.view !== route.view || normalized.sub !== route.sub;
route.view = normalized.view;
route.sub = normalized.sub;
setDrawer(false);
if (historyMode !== 'none' && changed) {
const nextHash = formatHash(route.view, route.sub);
try {
if (historyMode === 'replace') globalThis.history.replaceState(null, '', nextHash);
else globalThis.history.pushState(null, '', nextHash);
} catch (_) {}
}
renderShell();
}
function onNavTabClick(id) {
navigate(id);
if (id === 'home') {
requestAnimationFrame(() => document.querySelector('[data-testid="omnibar-input"]')?.focus());
}
}
function renderSidebar() {
const sb = document.getElementById('sidebar');
if (!sb) return;
destroySeasonalLoop();
clear(sb);
const store = getStore();
const st = store.stats();
const ts = store.todoStats?.() || { open: 0, overdue: 0 };
const openTasks = st.open + ts.open;
const overdueTasks = st.overdue + ts.overdue;
const seasonalOn = getSeasonalPref();
if (document.documentElement.getAttribute('data-tauri') === '1') {
sb.appendChild(el('div', { className: 'sidebar__drag', 'data-tauri-drag-region': '' }));
}
const brandMark = el('span', { className: 'brand__mark' },
createPixelLandscapeMark(32),
seasonalOn ? createPixelSantaHat() : null
);
sb.appendChild(el('div', 'row row--between',
el('button', { type: 'button', className: 'brand', onClick: () => onNavTabClick('home') },
brandMark,
el('div', 'brand__text',
el('span', { className: 'brand__name', text: t('app_name') })
)
),
el('button', {
type: 'button',
className: 'iconbtn sidebar__close',
'aria-label': t('close'),
onClick: () => setDrawer(false)
}, icon('close', 17))
));
const list = el('div', 'navlist');
for (const [id, ic, key] of NAV_TABS) {
const badge = id === 'tasks' && openTasks > 0
? el('span', { className: `navitem__badge${overdueTasks ? ' is-alert' : ''}`, text: String(openTasks) })
: null;
list.appendChild(el('button', {
type: 'button',
className: `navitem${route.view === id ? ' is-active' : ''}`,
dataset: { view: id },
onClick: () => onNavTabClick(id)
}, icon(ic, 17), el('span', { className: 'navitem__label', text: t(key) }), badge));
}
sb.appendChild(list);
sb.appendChild(el('div', 'sidebar__spacer'));
sb.appendChild(el('div', 'sidebar__footer',
el('button', {
type: 'button',
className: `navitem${route.view === 'settings' ? ' is-active' : ''}`,
dataset: { view: 'settings' },
onClick: () => navigate('settings')
}, icon('settings', 17), el('span', { className: 'navitem__label', text: t('nav_settings') }))
));
if (seasonalOn) {
sb.appendChild(createPixelSantaWidget());
}
}
function renderTabbar() {
const tb = document.getElementById('tabbar');
if (!tb) return;
clear(tb);
for (const [id, ic, key] of NAV_TABS) {
tb.appendChild(el('button', {
type: 'button',
className: `tabbar__btn${route.view === id ? ' is-active' : ''}`,
dataset: { view: id },
'aria-label': t(key),
onClick: () => onNavTabClick(id)
}, icon(ic, 19), el('span', { className: 'tabbar__label', text: t(key) })));
}
}
function viewSubtitle() {
const u = getU();
if (route.view === 'home') return t('home_sub');
if (route.view === 'today') return u.formatDateLong(u.today(), isZh() ? 'zh' : 'en');
if (route.view === 'tasks') return t('quick_ph');
if (route.view === 'valley') return t('valley_title');
if (route.view === 'study') return t('study_hub_sub');
return '';
}
function renderTopbar() {
const bar = document.getElementById('topbar');
if (!bar) return;
clear(bar);
bar.setAttribute('data-tauri-drag-region', '');
const notesMode = route.view === 'notes' ? getNotesModePref() : '';
const syncSt = getSync()?.state?.() || {};
const modeBtn = route.view === 'notes'
? el('button', {
type: 'button',
id: 'notes-mode-btn',
className: 'btn btn--xs btn--soft',
onClick: () => {
setNotesModePref(notesMode === 'list' ? 'galaxy' : 'list');
renderShell();
}
}, notesMode === 'list' ? createPixelIcon('village', 12) : null, el('span', {
text: notesMode === 'list' ? t('notes_to_galaxy') : t('notes_to_list')
}))
: null;
const syncBtn = el('button', {
type: 'button',
id: 'sync-btn',
className: 'iconbtn',
'aria-label': t('set_sync'),
title: syncSt.code ? `Synced (${syncSt.code})` : t('set_sync'),
onClick: () => navigate('settings')
}, icon('cloud', 17));
const themeBtn = el('button', {
type: 'button',
className: 'iconbtn',
'aria-label': t('set_theme'),
onClick: () => {
const order = ['auto', 'light', 'dark', 'oled'];
const cur = getThemePref();
const idx = order.indexOf(cur);
setTheme(order[(idx + 1) % order.length]);
}
}, icon(getThemePref() === 'light' ? 'sun' : 'moon', 17));
const cmdBtn = el('button', {
type: 'button',
className: 'iconbtn iconbtn--bordered',
'aria-label': t('search'),
title: '⌘K',
onClick: () => openCommandPalette((v, sub) => navigate(v, sub))
}, icon('search', 16));
const snowOn = getSnowPref();
const snowBtn = el('button', {
type: 'button',
id: 'snow-toggle-btn',
'data-testid': 'snow-toggle-btn',
'aria-pressed': String(snowOn),
'aria-label': snowOn ? t('snow_hide') : t('snow_show'),
title: snowOn ? t('snow_hide') : t('snow_show'),
className: `iconbtn iconbtn--bordered${snowOn ? ' is-snow-on' : ''}`,
onClick: () => {
setSnow(!getSnowPref());
renderTopbar();
if (route.view === 'settings') renderCurrentView();
}
}, icon('snow', 16));
bar.appendChild(el('button', {
type: 'button',
id: 'sidebar-toggle',
className: 'iconbtn topbar__menu',
'aria-label': t('menu'),
onClick: () => setDrawer(!drawerOpen)
}, icon('menu', 18)));
bar.appendChild(el('div', 'topbar__titles',
el('h1', { id: 'topbar-title', className: 'topbar__title', text: t(`nav_${route.view}`) }),
getSeasonalPref() ? createPixelHolly() : null,
el('span', { id: 'topbar-sub', className: 'topbar__sub', text: viewSubtitle() })
));
const alarmBtn = createTopbarAlarmButton();
bar.appendChild(el('div', 'topbar__actions', modeBtn, alarmBtn, snowBtn, cmdBtn, syncBtn, themeBtn));
}
function renderCurrentView() {
const root = document.getElementById('view-root');
if (!root) return;
if (activeScope) activeScope.dispose();
activeScope = new ViewScope();
const notesMode = route.view === 'notes' ? getNotesModePref() : '';
document.body.setAttribute('data-view', route.view);
if (notesMode) document.body.setAttribute('data-notes-mode', notesMode);
else document.body.removeAttribute('data-notes-mode');
syncPixelSnow();
destroyNpcPerches(true);
if (route.view !== 'valley') globalThis.__V10_DESTROY_VALLEY__?.();
for (const ch of Array.from(root.children)) {
if (ch !== folioStageEl) root.removeChild(ch);
}
if (route.view === 'notes' && notesMode === 'galaxy') {
root.className = 'main main--folio';
if (!folioStageEl) {
folioStageEl = el('div', { id: 'folio-stage' });
root.appendChild(folioStageEl);
}
folioStageEl.inert = false;
activateGalaxyStage(folioStageEl);
return;
}
if (folioStageEl) {
folioStageEl.classList.add('folio-stage--hidden');
folioStageEl.setAttribute('aria-hidden', 'true');
folioStageEl.inert = true;
}
getFolioHost()?.pause?.();
root.className = 'main';
const inner = el('div', 'main__inner');
const ctx = {
sub: route.sub,
scope: activeScope,
navigate: (v, sub) => navigate(v, sub)
};
let viewEl;
if (route.view === 'home') {
viewEl = renderHomeView(ctx);
} else if (route.view === 'today') {
viewEl = renderTodayView(ctx);
} else if (route.view === 'tasks') {
viewEl = renderTasksView(ctx);
} else if (route.view === 'timetable') {
viewEl = renderTimetableView();
} else if (route.view === 'notes') {
viewEl = renderFastNotesList(() => {
setNotesModePref('galaxy');
renderShell();
});
} else if (route.view === 'valley') {
viewEl = renderValleyShellView({ ...ctx, refresh: () => renderShell() });
} else if (route.view === 'study') {
viewEl = renderStudyShellView(ctx);
} else if (route.view === 'settings') {
viewEl = renderSettingsView(() => {
renderShell();
});
} else {
viewEl = renderHomeView(ctx);
}
inner.appendChild(viewEl);
root.appendChild(inner);
}
function renderShell() {
renderSidebar();
renderTopbar();
renderTabbar();
renderCurrentView();
}
function registerServiceWorker() {
if (globalThis.__TAURI_INTERNALS__) return;
if (!('serviceWorker' in navigator)) return;
const proto = globalThis.location?.protocol || '';
if (proto !== 'http:' && proto !== 'https:') return;
try {
const sw = navigator.serviceWorker;
const hadController = Boolean(sw.controller);
let reloaded = false;
sw.addEventListener('controllerchange', () => {
if (hadController && !reloaded) {
reloaded = true;
globalThis.location.reload();
}
});
sw.register(withRelayUrl('sw.js')).then((reg) => {
reg.update().catch(() => {});
if (reg.waiting) reg.waiting.postMessage({ type: 'SKIP_WAITING' });
}).catch(() => {});
} catch (_) {}
}
function boot() {
const store = getStore();
const sync = getSync();
installCompatibilityGlobals();
if (globalThis.__TAURI_INTERNALS__) {
document.documentElement.setAttribute('data-tauri', '1');
const plat = String(globalThis.navigator?.platform || globalThis.navigator?.userAgent || '');
if (/Mac/i.test(plat)) document.documentElement.setAttribute('data-platform', 'macos');
}
store.init();
initLang();
initThemeWatcher();
initPixelSnow();
let scrim = document.getElementById('sidebar-scrim');
if (!scrim) {
scrim = el('div', { id: 'sidebar-scrim', className: 'sidebar-scrim', onClick: () => setDrawer(false) });
document.body.appendChild(scrim);
}
try {
const here = new URL(globalThis.location.href);
if (here.searchParams.has('u')) {
here.searchParams.delete('u');
globalThis.history.replaceState(null, '', here.pathname + here.search + here.hash);
}
} catch (_) {}
const initial = parseHash(globalThis.location.hash);
route.view = initial.view;
route.sub = initial.sub;
let remotePendingCols = null;
let hasUnscopedRemote = false;
const applyPendingRemote = (cols) => {
remotePendingCols = null;
hasUnscopedRemote = false;
setLang(store.settings().lang || 'en');
applyThemeAttributes();
if (!shouldRefreshView(route.view, cols)) {
renderSidebar();
renderTopbar();
return;
}
renderShell();
};
setOnDialogsClosed(() => {
if (hasUnscopedRemote || remotePendingCols) {
setTimeout(() => {
if (!isDialogOpen()) applyPendingRemote(hasUnscopedRemote ? null : remotePendingCols);
}, 0);
}
});
store.on((evt) => {
if (evt?.type === 'remote') {
if (isDialogOpen()) {
if (Array.isArray(evt.collections) && evt.collections.length) {
remotePendingCols = (remotePendingCols || []).concat(evt.collections);
} else {
hasUnscopedRemote = true;
}
} else {
applyPendingRemote(evt.collections || null);
}
} else if (evt?.type === 'reload') {
resetTodayState();
resetTasksViewState();
resetNotesFilterState();
renderShell();
} else if (evt?.type === 'settings') {
setLang(store.settings().lang || 'en');
applyThemeAttributes();
}
});
sync.init();
sync.on(() => renderTopbar());
if (sync.isConfigured?.()) {
try { sync.now(); } catch (_) {}
}
sync.consumePairLink?.({
confirm: (info) => confirmDialog({
title: t('set_pair_confirm_title'),
message: t('set_pair_confirm_msg', { code: info.code, host: info.host }),
confirmLabel: t('set_connect'),
kind: 'primary'
})
})?.then((res) => {
if (res?.ok) {
showToast(t('toast_saved'), 'ok');
renderShell();
}
});
restoreFocusSession();
initAudioUnlock();
initAlarmEngine({ onRefresh: () => renderShell() });
globalThis.addEventListener('hashchange', () => {
const next = parseHash(globalThis.location.hash);
route.view = next.view;
route.sub = next.sub;
renderShell();
});
globalThis.addEventListener('keydown', (e) => {
if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
e.preventDefault();
openCommandPalette((v, sub) => navigate(v, sub));
}
});
renderShell();
const finishBoot = () => {
globalThis.__spBooted = true;
if (typeof globalThis.__hideBoot === 'function') globalThis.__hideBoot();
};
const obWait = maybeLaunchOnboardingLazy({ navigate: (v, sub) => navigate(v, sub), refresh: () => renderShell() });
if (obWait && typeof obWait.then === 'function') obWait.then(finishBoot, finishBoot);
else finishBoot();
registerServiceWorker();
scheduleIdlePreload();
}
if (document.readyState === 'loading') {
document.addEventListener('DOMContentLoaded', boot);
} else {
boot();
}
});
__req("main.js");
})();
//# sourceMappingURL=core.js.map