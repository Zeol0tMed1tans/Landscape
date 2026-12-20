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
__def("engines/server-adapters.js", function(__req, __exp) {
const storageAdapters = new Map();
const syncTransports = new Map();
const authProviders = new Map();
let activeStorage = 'local-storage-idb';
let activeSync = 'vanir-relay-sse';
let activeAuth = 'zero-knowledge-code';
function registerStorageAdapter(name, adapter) {
if (!name || !adapter) return false;
storageAdapters.set(String(name), adapter);
return true;
}
function getStorageAdapter(name) {
const key = name || activeStorage;
return storageAdapters.get(key) || storageAdapters.get('local-storage-idb') || null;
}
function registerSyncTransport(name, transport) {
if (!name || !transport) return false;
syncTransports.set(String(name), transport);
return true;
}
function getSyncTransport(name) {
const key = name || activeSync;
return syncTransports.get(key) || syncTransports.get('vanir-relay-sse') || null;
}
function registerAuthProvider(name, provider) {
if (!name || !provider) return false;
authProviders.set(String(name), provider);
return true;
}
function getAuthProvider(name) {
const key = name || activeAuth;
return authProviders.get(key) || authProviders.get('zero-knowledge-code') || null;
}
function setActiveAdapters(opts = {}) {
if (opts.storage && storageAdapters.has(opts.storage)) activeStorage = opts.storage;
if (opts.sync && syncTransports.has(opts.sync)) activeSync = opts.sync;
if (opts.auth && authProviders.has(opts.auth)) activeAuth = opts.auth;
}
function getServerCapabilities() {
return {
localFirst: true,
e2eeZeroKnowledge: true,
permanentArchive: true,
swappableBackends: true,
originBoundAuthReady: true,
active: { storage: activeStorage, sync: activeSync, auth: activeAuth },
storage: Array.from(storageAdapters.keys()),
sync: Array.from(syncTransports.keys()),
auth: Array.from(authProviders.keys())
};
}
registerStorageAdapter('local-storage-idb', {
kind: 'local',
persistent: true,
supportsOpfsMirror: () => typeof navigator !== 'undefined' && !!(navigator.storage && navigator.storage.getDirectory)
});
registerSyncTransport('vanir-relay-sse', {
kind: 'relay-sse',
e2ee: true,
supportsPermanentArchive: true
});
registerAuthProvider('zero-knowledge-code', {
kind: 'split-key-room',
originBound: false,
serverSeesPlaintext: false
});
registerAuthProvider('webauthn-passkey', {
kind: 'fido2-webauthn',
originBound: true,
serverSeesPlaintext: false,
reserved: true
});
const VANIR_ADAPTERS = {
registerStorageAdapter,
getStorageAdapter,
registerSyncTransport,
getSyncTransport,
registerAuthProvider,
getAuthProvider,
setActiveAdapters,
getServerCapabilities
};
globalThis.VANIR_ADAPTERS = VANIR_ADAPTERS;
Object.defineProperty(__exp, "registerStorageAdapter", { enumerable: true, get: () => registerStorageAdapter });
Object.defineProperty(__exp, "getStorageAdapter", { enumerable: true, get: () => getStorageAdapter });
Object.defineProperty(__exp, "registerSyncTransport", { enumerable: true, get: () => registerSyncTransport });
Object.defineProperty(__exp, "getSyncTransport", { enumerable: true, get: () => getSyncTransport });
Object.defineProperty(__exp, "registerAuthProvider", { enumerable: true, get: () => registerAuthProvider });
Object.defineProperty(__exp, "getAuthProvider", { enumerable: true, get: () => getAuthProvider });
Object.defineProperty(__exp, "setActiveAdapters", { enumerable: true, get: () => setActiveAdapters });
Object.defineProperty(__exp, "getServerCapabilities", { enumerable: true, get: () => getServerCapabilities });
Object.defineProperty(__exp, "VANIR_ADAPTERS", { enumerable: true, get: () => VANIR_ADAPTERS });
});
__def("engines/build.js", function(__req, __exp) {
const APP_BUILD = '2026-12-20.325-vanir';
const APP_VERSION = 'V11.1.0-vanir';
const IS_RELEASE_BUILD = false;
globalThis.APP_BUILD = APP_BUILD;
globalThis.APP_VERSION = APP_VERSION;
Object.defineProperty(__exp, "APP_BUILD", { enumerable: true, get: () => APP_BUILD });
Object.defineProperty(__exp, "APP_VERSION", { enumerable: true, get: () => APP_VERSION });
Object.defineProperty(__exp, "IS_RELEASE_BUILD", { enumerable: true, get: () => IS_RELEASE_BUILD });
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
} else if (k === 'title') {
const tip = String(v).trim();
if (tip) node.setAttribute('data-tip', tip);
} else if (k === 'signal') {
} else if (k === 'value') {
node.setAttribute('value', String(v));
if ('value' in node) node.value = String(v);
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
Object.defineProperty(__exp, "clear", { enumerable: true, get: () => clear });
Object.defineProperty(__exp, "patchKeyedList", { enumerable: true, get: () => patchKeyedList });
});
__def("ui/icons.js", function(__req, __exp) {
const NS = 'http://www.w3.org/2000/svg';
const ICON_DEFS = {
home: [
['path', { d: 'M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5.5v-6.5h-5V21H4a1 1 0 0 1-1-1z' }]
],
valley: [
['path', { d: 'M3 19h18M4 19l5-8 4 5 3-4 4 7' }]
],
today: [
['circle', { cx: 12, cy: 12, r: 4.5 }],
['path', { d: 'M12 2.5v2M12 19.5v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2.5 12h2M19.5 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4' }]
],
tasks: [
['rect', { x: 4, y: 4, width: 16, height: 16, rx: 3 }],
['path', { d: 'M8 9.5l1.5 1.5L12 8.5M14 9.5h3M8 14.5h9' }]
],
timetable: [
['rect', { x: 3, y: 4, width: 18, height: 16, rx: 3 }],
['path', { d: 'M3 10h18M9 4v16M15 4v16' }]
],
notes: [
['path', { d: 'M6 3h9l4 4v13a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z' }],
['path', { d: 'M14 3v5h5M8.5 13h7M8.5 16.5h5' }]
],
study: [
['rect', { x: 4, y: 4, width: 7, height: 7, rx: 2 }],
['rect', { x: 13, y: 4, width: 7, height: 7, rx: 2 }],
['rect', { x: 4, y: 13, width: 7, height: 7, rx: 2 }],
['rect', { x: 13, y: 13, width: 7, height: 7, rx: 2 }]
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
['rect', { x: 7, y: 5, width: 3.5, height: 14, fill: 'currentColor', stroke: 'none' }],
['rect', { x: 13.5, y: 5, width: 3.5, height: 14, fill: 'currentColor', stroke: 'none' }]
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
edit: [
['path', { d: 'M4 20h4l10-10-4-4L4 16z' }],
['path', { d: 'M14 6l4 4' }]
],
chevronLeft: [['path', { d: 'M15 5l-7 7 7 7' }]],
chevronRight: [['path', { d: 'M9 5l7 7-7 7' }]],
calc: [
['rect', { x: 5, y: 3, width: 14, height: 18, rx: 2.5 }],
['path', { d: 'M8.5 7.5h7M8.5 12h.01M12 12h.01M15.5 12h.01M8.5 16h.01M12 16h.01M15.5 16h.01' }]
],
cards: [
['rect', { x: 3, y: 7, width: 14, height: 12, rx: 2.5 }],
['path', { d: 'M7 7V3h13v12h-3' }]
],
book: [
['path', { d: 'M4 4h15v16H4z' }],
['path', { d: 'M8 4v16M11 9h5' }]
],
pen: [['path', { d: 'M12 20h9M16 4l4 4L8 20H4v-4z' }]],
chart: [['path', { d: 'M4 20V9M10 20V4M16 20v-7M22 20H2' }]],
cloud: [['path', { d: 'M6 18h12V11h-3V7H9v4H6z' }]],
menu: [['path', { d: 'M4 7h16M4 12h16M4 17h16' }]],
close: [['path', { d: 'M6 6l12 12M18 6L6 18' }]],
grid: [
['rect', { x: 3, y: 3, width: 8, height: 8, rx: 2 }],
['rect', { x: 13, y: 3, width: 8, height: 8, rx: 2 }],
['rect', { x: 3, y: 13, width: 8, height: 8, rx: 2 }],
['rect', { x: 13, y: 13, width: 8, height: 8, rx: 2 }]
],
command: [
['rect', { x: 4, y: 4, width: 5, height: 5, rx: 1.5 }],
['rect', { x: 15, y: 4, width: 5, height: 5, rx: 1.5 }],
['rect', { x: 4, y: 15, width: 5, height: 5, rx: 1.5 }],
['rect', { x: 15, y: 15, width: 5, height: 5, rx: 1.5 }],
['rect', { x: 9, y: 9, width: 6, height: 6 }]
],
upload: [['path', { d: 'M12 16V4M7 9l5-5 5 5M4 20h16' }]],
download: [['path', { d: 'M12 4v11M7 10l5 5 5-5M4 20h16' }]],
eye: [
['path', { d: 'M2 12l5-6h10l5 6-5 6H7z' }],
['rect', { x: 10, y: 10, width: 4, height: 4 }]
],
snow: [
['path', { d: 'M12 2v20M4 7l16 10M20 7L4 17' }],
['path', { d: 'M9.5 4.5L12 7l2.5-2.5M9.5 19.5L12 17l2.5 2.5M5 10l2.5-1.5L6.5 6M19 14l-2.5 1.5 1 2.5M19 10l-2.5-1.5 1-2.5M5 14l2.5 1.5L6.5 18' }]
],
preserve: [
['rect', { x: 5, y: 4, width: 14, height: 16 }],
['path', { d: 'M9 12l2 2 4-4' }]
],
forgotten: [
['path', { d: 'M4 8h10M7 12h13M5 16h8M17 6l3 3M20 6l-3 3' }]
],
decision: [
['path', { d: 'M12 20v-7l-6-6M12 13l6-6M6 10V7h3M18 10V7h-3' }]
],
silence: [
['path', { d: 'M4 12h16M7 7l10 10M17 7L7 17' }]
],
bell: [
['path', { d: 'M18 8a6 6 0 1 0-12 0c0 7-3 8-3 8h18s-3-1-3-8' }],
['path', { d: 'M10 19a2 2 0 0 0 4 0' }]
],
user: [
['circle', { cx: 12, cy: 8, r: 4 }],
['path', { d: 'M5 20a7 7 0 0 1 14 0' }]
],
sticky: [
['path', { d: 'M5 4h14v11l-5 5H5z' }],
['path', { d: 'M14 15v5M14 15h5' }]
],
popout: [
['path', { d: 'M14 4h6v6M10 14L20 4' }],
['path', { d: 'M18 13v6H5V6h6' }]
],
tag: [
['path', { d: 'M4 12V4h8l8 8-8 8-8-8z' }],
['circle', { cx: 8.5, cy: 8.5, r: 1.3, fill: 'currentColor', stroke: 'none' }]
],
sparkle: [
['path', { d: 'M12 3l2.1 6.4L20.5 12l-6.4 2.6L12 21l-2.1-6.4L3.5 12l6.4-2.6z' }]
],
bolt: [
['polygon', { points: '13,2 4,14 11,14 10,22 20,10 13,10' }]
],
hourglass: [
['path', { d: 'M6 3h12M6 21h12' }],
['path', { d: 'M7 3v4l5 5 5-5V3M7 21v-4l5-5 5 5v4' }]
],
flame: [
['path', { d: 'M12 3c3 3.5 6 6.5 6 10.5a6 6 0 1 1-12 0c0-2.5 1.3-4.7 3-6.5.2 1.8 1.2 2.8 2 3.2-.5-2.6.2-5 1-7.2z' }]
],
orbit: [
['circle', { cx: 12, cy: 12, r: 3.2 }],
['ellipse', { cx: 12, cy: 12, rx: 10, ry: 4.2, transform: 'rotate(-24 12 12)' }]
],
progressRing: [
['circle', { cx: 12, cy: 12, r: 8.5, 'stroke-opacity': '0.24' }],
['path', { d: 'M12 3.5a8.5 8.5 0 0 1 8.5 8.5' }]
],
correction: [
['path', { d: 'M21 12a9 9 0 1 1-3-6.7' }],
['path', { d: 'M21 3v5h-5' }],
['path', { d: 'M9 12l2 2 4-4' }]
],
checkCircle: [
['circle', { cx: 12, cy: 12, r: 9 }],
['path', { d: 'M8.5 12.5l2.3 2.3 4.7-4.8' }]
],
circle: [
['circle', { cx: 12, cy: 12, r: 8.5 }]
],
alert: [
['circle', { cx: 12, cy: 12, r: 9 }],
['path', { d: 'M12 8v4.5M12 16h.01' }]
],
rotateCcw: [
['path', { d: 'M3 12a9 9 0 1 0 2.6-6.4L3 8' }],
['path', { d: 'M3 3v5h5' }]
],
sliders: [
['path', { d: 'M4 7h16M4 17h16M9 4v6M15 14v6' }]
],
more: [
['path', { d: 'M5 12h.01M12 12h.01M19 12h.01', 'stroke-width': 3 }]
],
sidebar: [
['rect', { x: 3, y: 4, width: 18, height: 16, rx: 2.5 }],
['path', { d: 'M9 4v16' }]
],
compass: [
['circle', { cx: 12, cy: 12, r: 9 }],
['polygon', { points: '16,8 14,14 8,16 10,10' }]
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
if (name === 'progressRing') svg.setAttribute('class', 'ico-spin-ring');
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
U.nextSchoolDay = function (fromKey, holidays) {
var k = U.toKey(fromKey);
for (var step = 1; step <= 60; step++) {
var next = U.addDays(k, step);
var dow = U.dayIndex(next);
if (dow !== 0 && dow !== 6 && !U.isHoliday(next, holidays)) return next;
}
return U.addDays(k, 1);
};
U.workloadDay = function (nowOrKey, holidays) {
var todayKey = U.today();
var base = nowOrKey ? U.toKey(nowOrKey) : todayKey;
if (!U.isValidDateKey(base) || base < todayKey) base = todayKey;
return U.nextSchoolDay(base, holidays);
};
global.U = U;
Object.defineProperty(__exp, "U", { enumerable: true, get: () => U });
});
__def("engines/storage-driver.js", function(__req, __exp) {
const g = globalThis;
const IDB_NAME = 'landscape_idb_v1';
function buildFtsQueryTokens(query) {
return String(query || '').toLowerCase().trim().split(/\s+/)
.map((w) => w.replace(/[^a-z0-9_\u4e00-\u9fff-]/gi, '')).filter(Boolean).slice(0, 8);
}
function searchNotesMemory(notes, query, limit = 30) {
const toks = buildFtsQueryTokens(query);
if (!toks.length || !Array.isArray(notes)) return [];
const hits = [];
for (const n of notes) {
if (!n || n._del) continue;
const title = String(n.title || n.name || '');
const body = String(n.body || n.content || n.text || '');
const tags = Array.isArray(n.tags) ? n.tags.join(' ') : String(n.tags || '');
const tLow = title.toLowerCase();
const hay = `${tLow}\n${body.toLowerCase()}\n${tags.toLowerCase()}`;
let score = 0;
for (const tok of toks) {
if (!hay.includes(tok)) { score = -1; break; }
score += tLow.includes(tok) ? 10 : 3;
}
if (score < 0) continue;
hits.push({ note_id: String(n.id || ''), collection: String(n._collection || 'notes'), title, snippet: body.slice(0, 120), rank: -score });
}
return hits.sort((a, b) => a.rank - b.rank).slice(0, limit);
}
const winId = () => `w-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
function reqP(req) {
return new Promise((res, rej) => { req.onsuccess = () => res(req.result); req.onerror = () => rej(req.error); });
}
function txDone(tx) {
return new Promise((res, rej) => { tx.oncomplete = () => res(); tx.onerror = tx.onabort = () => rej(tx.error); });
}
const rSig = (r) => `${Number(r?.rev) || 0}:${r?.dirty ? 1 : 0}:${r?.del ? 1 : 0}`;
const rKey = (r) => `${r.collection}\0${r.id}`;
const RESCUE_KEYS = ['vanir.pre_sqlite_rescue.v1', 'landscape.pre_sqlite_rescue.v1', 'orbitnotes.v1'];
let flushedRev = 0, prevRep = 0, spillActive = false, bootSt = null, lastDelta = 0, lastTotal = 0, lastWm = 0, spillT = null, guardTok = 0;
const parseNum = (v) => { try { return Number(JSON.parse(String(v ?? '0'))) || 0; } catch (_) { return Number(v) || 0; } };
function resetSt() {
flushedRev = prevRep = lastDelta = lastTotal = lastWm = 0;
spillActive = false;
bootSt = null;
if (spillT) { clearTimeout(spillT); spillT = null; }
}
function trackKv(kv, mr) {
for (const e of (kv || [])) {
if (!e?.key) continue;
if (e.key === '_replaced') prevRep = Math.max(prevRep, parseNum(e.value_json));
if (e.key === 'migration_v1_done' && String(e.value_json) === 'true' && bootSt) bootSt.mig = true;
}
const n = Number(mr) || 0;
if (n > flushedRev) flushedRev = n;
}
function trackBoot(name, b) {
const recs = b?.records || [], kvs = b?.kv || [], ok = b?.integrity_ok !== false;
let maxR = 0, mig = false;
for (const r of recs) maxR = Math.max(maxR, Number(r?.rev) || 0);
for (const e of kvs) {
if (!e?.key) continue;
if (e.key === 'migration_v1_done' && String(e.value_json) === 'true') mig = true;
if (e.key === '_replaced') prevRep = Math.max(prevRep, parseNum(e.value_json));
if (e.key === 'sp.v10.meta') try { maxR = Math.max(maxR, Number(JSON.parse(e.value_json)?.rev) || 0); } catch (_) {}
}
bootSt = { name, ok, mig, count: recs.length };
if (ok && maxR > flushedRev) flushedRev = maxR;
}
function makeWm(name) {
const rM = new Map(), kM = new Map();
return {
async upsert(rows = [], kv = [], mr = null, writeFn) {
const vR = rows.filter((r) => r?.collection && r?.id), vK = kv.filter((e) => e?.key);
const dR = [], dK = [], nR = [], nK = [];
for (const r of vR) {
const k = rKey(r), s = rSig(r);
if (rM.get(k) !== s) { dR.push(r); nR.push([k, s]); }
}
for (const e of vK) {
const vj = e.key === '_replaced' && spillActive ? String(Math.max(parseNum(e.value_json), prevRep)) : String(e.value_json ?? '');
const ent = vj === e.value_json ? e : { key: e.key, value_json: vj };
if (kM.get(ent.key) !== vj) { dK.push(ent); nK.push([ent.key, vj]); }
}
if (!dR.length && !dK.length) {
lastDelta = 0; lastTotal = vR.length; lastWm = rM.size; trackKv([], mr);
return { ok: true, upserted: vR.length, kv_written: vK.length, delta_rows: 0, delta_kv: 0 };
}
await writeFn(dR, dK);
for (const [k, s] of nR) rM.set(k, s);
for (const [k, v] of nK) kM.set(k, v);
lastDelta = dR.length; lastTotal = vR.length; lastWm = rM.size;
if (bootSt && vR.length > bootSt.count) bootSt.count = vR.length;
trackKv(dK, mr);
return { ok: true, upserted: vR.length, kv_written: vK.length, delta_rows: dR.length, delta_kv: dK.length };
},
boot(b) {
trackBoot(name, b); rM.clear(); kM.clear();
if (b?.integrity_ok !== false) {
for (const r of (b?.records || [])) if (r?.collection && r?.id) rM.set(rKey(r), rSig(r));
for (const e of (b?.kv || [])) if (e?.key) kM.set(String(e.key), String(e.value_json ?? ''));
}
lastWm = rM.size;
return b;
},
remote(evt) {
if (!evt || typeof evt !== 'object') return;
if (evt.wiped) { this.clear(); return; }
for (const r of (Array.isArray(evt.rows) ? evt.rows : [])) {
if (!r?.collection || !r?.id) continue;
const k = rKey(r), cur = rM.get(k);
if (Number(r.rev || 0) >= (cur ? Number(cur.split(':')[0]) : -1)) rM.set(k, rSig(r));
}
for (const e of (Array.isArray(evt.kv) ? evt.kv : [])) if (e?.key) kM.set(String(e.key), String(e.value_json ?? ''));
trackKv(evt.kv, evt.meta_rev);
lastWm = rM.size;
},
clear() { rM.clear(); kM.clear(); resetSt(); }
};
}
function createTauriDriver(tauri) {
const wm = makeWm('tauri-sqlite'), ls = new Set();
let wired = false;
const emit = (p) => { if (p && typeof p === 'object') { wm.remote(p); ls.forEach((fn) => { try { fn(p); } catch (_) {} }); } };
const hook = () => {
if (wired) return;
wired = true; g.__onTauriStoreCommitted = emit;
try { (tauri.event || g.__TAURI__?.event)?.listen?.('store-rows-committed', (e) => emit(e?.payload)); } catch (_) {}
};
return {
name: 'tauri-sqlite', _wm: 1,
bootstrap: () => tauri.invoke('storage_bootstrap', {}).then((b) => wm.boot(b)),
upsertBatch: (r = [], kv = [], mr = null) => wm.upsert(r, kv, mr, (dR, dK) => tauri.invoke('storage_upsert_batch', { rows: dR, kv: dK, meta_rev: mr })),
searchNotes: (q, l = 30, fb = []) => tauri.invoke('storage_search_notes', { query: String(q || ''), limit: l }).catch(() => searchNotesMemory(fb, q, l)),
saveSnapshot: (s) => tauri.invoke('storage_save_snapshot', s),
wipe: () => tauri.invoke('storage_wipe', {}).then((r) => { wm.clear(); return r; }),
onCommitted: (fn) => { hook(); ls.add(fn); return () => ls.delete(fn); }
};
}
function createIndexedDbDriver() {
const id = winId(), wm = makeWm('indexeddb'), ls = new Set();
let dbP = null, bc = null;
const getDb = () => (dbP || (dbP = new Promise((res, rej) => {
try {
const req = g.indexedDB.open(IDB_NAME, 1);
req.onupgradeneeded = () => {
const db = req.result;
['records', ['collection', 'id'], 'kv_meta', 'key', 'snapshots', 'id'].forEach((_, i, a) => {
if (i % 2 === 0 && !db.objectStoreNames.contains(a[i])) db.createObjectStore(a[i], { keyPath: a[i + 1] });
});
};
req.onsuccess = () => res(req.result);
req.onerror = () => rej(req.error || new Error('idb_open_failed'));
} catch (e) { rej(e); }
})));
const hookBc = () => {
if (bc || typeof g.BroadcastChannel !== 'function') return;
try {
bc = new g.BroadcastChannel('landscape.store.v1');
bc.onmessage = (e) => { if (e?.data && e.data.source_window !== id) { wm.remote(e.data); ls.forEach((fn) => { try { fn(e.data); } catch (_) {} }); } };
} catch (_) { bc = null; }
};
const postBc = (rows, kv, meta_rev, wiped) => { hookBc(); try { bc?.postMessage({ source_window: id, rows, kv, meta_rev, wiped }); } catch (_) {} };
return {
name: 'indexeddb', _wm: 1,
async bootstrap() {
try {
const db = await getDb(), tx = db.transaction(['records', 'kv_meta', 'snapshots'], 'readonly');
const [records, kv, snapshots] = await Promise.all(['records', 'kv_meta', 'snapshots'].map((s) => reqP(tx.objectStore(s).getAll())));
return wm.boot({ records: records || [], kv: kv || [], snapshots: snapshots || [], integrity_ok: true, integrity_error: null, quarantined_path: null });
} catch (e) {
return wm.boot({ records: [], kv: [], snapshots: [], integrity_ok: false, integrity_error: e?.message || 'indexeddb_corrupt', quarantined_path: 'indexeddb://landscape_idb_v1' });
}
},
upsertBatch: (rows = [], kv = [], mr = null) => wm.upsert(rows, kv, mr, async (validRows, dK) => {
const db = await getDb(), tx = db.transaction(['records', 'kv_meta'], 'readwrite'), rs = tx.objectStore('records'), ks = tx.objectStore('kv_meta');
const existing = await Promise.all(validRows.map((row) => reqP(rs.get([row.collection, row.id]))));
validRows.forEach((row, i) => { if (!existing[i] || Number(existing[i].rev || 0) <= Number(row.rev || 0)) rs.put(row); });
for (const e of dK) ks.put(e);
await txDone(tx);
postBc(validRows, dK, mr, false);
}),
searchNotes: async (q, l = 30, fb = []) => searchNotesMemory(fb, q, l),
saveSnapshot: async (snap) => { const tx = (await getDb()).transaction(['snapshots'], 'readwrite'); tx.objectStore('snapshots').put(snap); return txDone(tx); },
async wipe() {
const tx = (await getDb()).transaction(['records', 'kv_meta', 'snapshots'], 'readwrite');
['records', 'kv_meta', 'snapshots'].forEach((s) => tx.objectStore(s).clear());
await txDone(tx); wm.clear(); postBc([], [], null, true);
},
onCommitted(fn) { hookBc(); ls.add(fn); return () => ls.delete(fn); }
};
}
function createMemoryDriver() {
const rM = new Map(), kM = new Map(), sM = new Map(), wm = makeWm('memory'), ls = new Set(), id = winId();
const bcast = (evt) => ls.forEach((fn) => { try { fn(evt); } catch (_) {} });
return {
name: 'memory', _wm: 1,
bootstrap: async () => wm.boot({ records: [...rM.values()], kv: [...kM.values()], snapshots: [...sM.values()], integrity_ok: true, integrity_error: null, quarantined_path: null }),
upsertBatch: (r = [], kv = [], mr = null) => wm.upsert(r, kv, mr, (dR, dK) => {
for (const row of dR) { const k = rKey(row), p = rM.get(k); if (!p || Number(p.rev || 0) <= Number(row.rev || 0)) rM.set(k, row); }
for (const e of dK) kM.set(e.key, e);
bcast({ source_window: id, rows: dR, kv: dK, meta_rev: mr, wiped: false });
}),
searchNotes: async (q, l = 30, fb = []) => searchNotesMemory(fb, q, l),
saveSnapshot: async (s) => { if (s?.id) sM.set(s.id, s); },
async wipe() { rM.clear(); kM.clear(); sM.clear(); wm.clear(); bcast({ source_window: id, rows: [], kv: [], meta_rev: null, wiped: true }); },
onCommitted: (fn) => { ls.add(fn); return () => ls.delete(fn); }
};
}
let activeDriver = null;
function createStorageDriver() {
if (g.__TAURI_INTERNALS__?.invoke) return createTauriDriver(g.__TAURI_INTERNALS__);
if (typeof g.indexedDB !== 'undefined') return createIndexedDbDriver();
return createMemoryDriver();
}
function getStorageDriver() { return activeDriver || (activeDriver = createStorageDriver()); }
function setStorageDriver(drv) {
resetSt();
if (!drv) return (activeDriver = createStorageDriver());
if (drv._wm) return (activeDriver = drv);
return (activeDriver = {
...drv, _wm: 1,
async bootstrap(...a) { const b = await drv.bootstrap?.(...a); if (b) trackBoot(drv.name || 'memory', b); return b; },
async upsertBatch(r = [], kv = [], mr = null) {
const res = await drv.upsertBatch?.(r, kv, mr);
if (res?.ok !== false) { trackKv(kv, mr); lastTotal = r.length; lastDelta = Number(res?.delta_rows ?? r.length); if (bootSt && lastTotal > bootSt.count) bootSt.count = lastTotal; }
return res;
},
async wipe(...a) { const r = await drv.wipe?.(...a); resetSt(); return r; },
onCommitted: (fn) => drv.onCommitted ? drv.onCommitted((e) => { if (e?.wiped) resetSt(); else if (e) trackKv(e.kv, e.meta_rev); fn(e); }) : () => {}
});
}
function getDriverTelemetry() {
return { driver: getStorageDriver().name || 'memory', watermarkedRows: lastWm, lastDeltaRows: lastDelta, lastTotalRows: lastTotal, spillActive };
}
function installStoreSpillGuard(store) {
if (!store || typeof store.on !== 'function') return () => {};
const tok = ++guardTok;
const cleanRescue = () => {
const n = store.storageDriverName?.() || getStorageDriver().name || 'memory';
if ((n !== 'tauri-sqlite' && n !== 'indexeddb') || store.dataHealth?.()?.syncBlocked || !bootSt?.ok || !bootSt?.mig || !(bootSt?.count > 0)) return;
for (const k of RESCUE_KEYS) try { g.localStorage?.removeItem?.(k); } catch (_) {}
};
const checkSpill = () => {
if (tok !== guardTok) return;
cleanRescue();
const n = store.storageDriverName?.() || getStorageDriver().name || 'memory';
if ((n !== 'tauri-sqlite' && n !== 'indexeddb') || store.dataHealth?.()?.syncBlocked) return;
if (spillT) clearTimeout(spillT);
spillT = setTimeout(async () => {
spillT = null;
if (tok !== guardTok || store.dataHealth?.()?.syncBlocked) return;
const rev = Number(store.meta?.()?.rev || 0);
if (rev > flushedRev) {
spillActive = true;
try { await store.flushDriverNow?.(); } catch (_) {}
prevRep = Math.max(Date.now(), prevRep + 1);
try { await getStorageDriver().upsertBatch([], [{ key: '_replaced', value_json: String(prevRep) }], rev); } catch (_) {}
if (rev > flushedRev) flushedRev = rev;
cleanRescue();
}
}, 260);
};
cleanRescue();
store.on((e) => { if (tok === guardTok && /^(change|settings|reload|wipe)$/.test(e?.type || '')) checkSpill(); });
return () => { if (tok === guardTok) guardTok += 1; if (spillT) { clearTimeout(spillT); spillT = null; } };
}
Object.defineProperty(__exp, "buildFtsQueryTokens", { enumerable: true, get: () => buildFtsQueryTokens });
Object.defineProperty(__exp, "createMemoryDriver", { enumerable: true, get: () => createMemoryDriver });
Object.defineProperty(__exp, "createStorageDriver", { enumerable: true, get: () => createStorageDriver });
Object.defineProperty(__exp, "getStorageDriver", { enumerable: true, get: () => getStorageDriver });
Object.defineProperty(__exp, "setStorageDriver", { enumerable: true, get: () => setStorageDriver });
Object.defineProperty(__exp, "getDriverTelemetry", { enumerable: true, get: () => getDriverTelemetry });
Object.defineProperty(__exp, "installStoreSpillGuard", { enumerable: true, get: () => installStoreSpillGuard });
});
__def("engines/store.js", function(__req, __exp) {
const { U } = __req("engines/util.js");
const { getStorageDriver, setStorageDriver } = __req("engines/storage-driver.js");
const global = globalThis;
var LS_KEY = 'vanir.v1';
var LS_META = 'vanir.meta.v1';
var LS_SNAP = 'vanir.snaps.v1';
var LS_PRE_SQLITE_RESCUE = 'vanir.pre_sqlite_rescue.v1';
var LS_INSTANT_NOTES = 'sp.v10.instant_notes.v1';
var LS_USAGE_LOG = 'sp.v10.usage_log.v1';
var LS_USAGE_OUTBOX = 'sp.v10.usage_outbox.v1';
var LS_CRASH_SEAL = 'sp.v10.crash_seal.v1';
var LS_RESCUE = 'vanir.rescue.v1';
var LS_SAFE_A = 'vanir.safety.a.v1';
var LS_SAFE_B = 'vanir.safety.b.v1';
var lastSafetyWrite = 0;
var LS_LASTBUILD = 'vanir.lastBuild.v1';
var SCHEMA = 2;
var APP_ID = 'vanir';
var COLLECTIONS = [
'subjects', 'periods', 'timetable', 'homework', 'todos', 'events',
'studySessions', 'flashcards', 'notes', 'attendance', 'countdowns',
'toolLayout', 'habits', 'reading', 'budget', 'vocab', 'plans',
'mistakes', 'essays', 'formulas', 'holidays', 'hwFiles',
'folio_subject', 'folio_note', 'folio_review'
];
var listeners = [];
var revCounter = 0;
var saveTimer = null;
var meta = { deviceId: '', deviceName: '', rev: 0, cursor: 0, lastBackup: '', lastSync: 0, email: '', syncEnabled: false, syncCode: '', rotationRecoveryV1: false };
var data = null;
var loadState = { status: '', bytes: 0, recovered: '', fromBuild: '', toBuild: '', syncBlocked: false, integrityError: '', quarantinedPath: '' };
function schoolYearFallback() {
var k = global.U && global.U.today ? String(global.U.today()) : '';
var d = /^\d{4}-\d{2}-\d{2}$/.test(k) ? new Date(+k.slice(0, 4), +k.slice(5, 7) - 1, +k.slice(8, 10)) : new Date();
if (isNaN(d.getTime())) d = new Date();
return d.getMonth() >= 7 ? d.getFullYear() : d.getFullYear() - 1;
}
function defaultCutoffDate() {
if (global.CALC && global.CALC.CUTOFF_DEFAULT) return global.CALC.CUTOFF_DEFAULT;
var y = schoolYearFallback();
return y <= 2026 ? '2026-10-08' : y + '-09-01';
}
function defaultRotationBaseDate() {
if (global.CALC && global.CALC.rotationBaseDefault) return global.CALC.rotationBaseDefault();
var y = schoolYearFallback();
var d = new Date(y, 8, 1);
d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
var m = d.getMonth() + 1;
var day = d.getDate();
return d.getFullYear() + '-' + (m < 10 ? '0' : '') + m + '-' + (day < 10 ? '0' : '') + day;
}
function readInstantNotes() {
try {
var raw = global.localStorage ? global.localStorage.getItem(LS_INSTANT_NOTES) : '';
if (!raw) return [];
var parsed = JSON.parse(raw);
return Array.isArray(parsed)
? parsed.filter(function (item) { return item && typeof item === 'object' && typeof item.id === 'string'; })
: [];
} catch (_) {
return [];
}
}
function writeInstantNotes(list) {
try {
if (!global.localStorage) return;
if (Array.isArray(list) && list.length) {
global.localStorage.setItem(LS_INSTANT_NOTES, JSON.stringify(list));
} else {
global.localStorage.removeItem(LS_INSTANT_NOTES);
}
var notesChunk = global.__NOEMA_CHUNKS__ && global.__NOEMA_CHUNKS__.notes;
var coreChunk = global.__NOEMA_CHUNKS__ && global.__NOEMA_CHUNKS__.core;
if (notesChunk && notesChunk.init && coreChunk) notesChunk.init(coreChunk);
if (!suppressDriverWrite) scheduleDriverFlush();
} catch (_) {}
}
function readUsageLog() {
try {
var raw = global.localStorage ? global.localStorage.getItem(LS_USAGE_LOG) : '';
if (!raw) return null;
var parsed = JSON.parse(raw);
return parsed && typeof parsed === 'object' && parsed.days ? parsed : null;
} catch (_) {
return null;
}
}
function writeUsageLog(logObj) {
try {
if (!global.localStorage) return;
if (logObj && typeof logObj === 'object' && logObj.days && Object.keys(logObj.days).length) {
global.localStorage.setItem(LS_USAGE_LOG, JSON.stringify({ v: 1, days: logObj.days }));
} else {
global.localStorage.removeItem(LS_USAGE_LOG);
}
if (!suppressDriverWrite) scheduleDriverFlush();
} catch (_) {}
}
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
glassTier: 'auto',
vanirSidebarModules: null,
vanirHomeWidgets: null,
v10Accent: 'indigo',
syncNudgeDismissedAt: 0,
autoLocalBackup: true,
progressResetAt: '',
weekStartMonday: true,
cutoff: defaultCutoffDate(),
method: 'mean',
examMethod: 'points',
showWeighted: true,
reminders: true,
leadDays: 1,
rotation: false,
rotationBase: defaultRotationBaseDate(),
showWeekends: true,
defaultEstimate: 30,
pomodoroFocus: 25,
pomodoroBreak: 5,
pomodoroLong: 15,
pomodoroAuto: false,
weights: { test: 15, homework: 10, project: 0, essay: 0, daily: 5, mid: 30, final: 40 },
subjectWeights: {},
customCategories: [],
subjectPassports: {},
dailyScore: 100,
gpaLevels: {},
gpaModel: null,
e67: { active: false, buttonHidden: false },
avgMode: 'number',
letterValue: { mode: 'ask', custom: null },
accent: { preset: 'indigo', hex: '#5850ec', hex2: '#7c5cff', hex2Manual: false, mode: 'solid', surface: 'glass', nav: 'float', glass: 'clear', blur: 22, opacity: 58, saturation: 172, radius: 24 },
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
formulas: [],
holidays: [],
hwFiles: [],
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
if (/^(vanir|landscape|sams? planner|s-planner|device|this device)$/i.test(n)) return true;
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
if (!st.subjectWeights || typeof st.subjectWeights !== 'object' || Array.isArray(st.subjectWeights)) st.subjectWeights = {};
if (!Array.isArray(st.customCategories)) st.customCategories = [];
if (!st.subjectPassports || typeof st.subjectPassports !== 'object' || Array.isArray(st.subjectPassports)) st.subjectPassports = {};
if (st.glassTier !== 'auto' && st.glassTier !== 'full' && st.glassTier !== 'lite' && st.glassTier !== 'solid') st.glassTier = 'auto';
if (st.vanirSidebarModules !== null && !Array.isArray(st.vanirSidebarModules)) st.vanirSidebarModules = null;
if (st.vanirHomeWidgets !== null && !Array.isArray(st.vanirHomeWidgets)) st.vanirHomeWidgets = null;
if (typeof st.syncNudgeDismissedAt !== 'number' || !isFinite(st.syncNudgeDismissedAt)) st.syncNudgeDismissedAt = 0;
if (typeof st.autoLocalBackup !== 'boolean') st.autoLocalBackup = true;
if (typeof st.progressResetAt !== 'string') st.progressResetAt = '';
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
var ACCEPTED_APPS = ['vanir', 'landscape', 'sams-planner'];
var ACCEPTED_SAFETY_KINDS = ['vanir-safety', 'landscape-safety', 'sams-planner-safety'];
var ACCEPTED_BACKUP_KINDS = ['vanir-backup', 'landscape-backup', 'sams-planner-backup'];
function readSafetyBackups() {
var out = [];
[LS_SAFE_A, LS_SAFE_B, 'landscape.safety.a.v1', 'landscape.safety.b.v1'].forEach(function (key) {
try {
var raw = localStorage.getItem(key);
if (!raw) return;
var env = JSON.parse(raw);
if (!env || ACCEPTED_APPS.indexOf(env.app) === -1 || ACCEPTED_SAFETY_KINDS.indexOf(env.kind) === -1 ||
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
app: APP_ID, kind: 'vanir-safety', schema: SCHEMA,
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
var migratedFrom = '';
try {
raw = localStorage.getItem(LS_KEY);
if (!raw) {
var leg = localStorage.getItem('landscape.v1') || localStorage.getItem('landscape.data.v1');
if (leg) { raw = leg; migratedFrom = 'landscape'; }
else {
var sp = localStorage.getItem('samsplanner.v1') || localStorage.getItem('samsplanner.data.v1');
if (sp) { raw = sp; migratedFrom = 'sams-planner'; }
}
}
} catch (e) {}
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
loadState.migratedFrom = migratedFrom;
if (loadState.status === 'recovered' || (migratedFrom && parsed && !loadState.status)) saveNow();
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
var suppressDriverWrite = false;
var driverUnsub = null;
var driverFlushQueued = false;
var driverFlushGen = 0;
function toDbRow(collection, rec, isTombstone) {
var rid = collection === 'settings' ? 'global' : String((rec && rec.id) || '');
return {
collection: String(collection),
id: rid,
rev: Number((rec && rec._rev) || 0),
upd: String((rec && rec._upd) || ''),
dev: String((rec && rec._dev) || meta.deviceId || ''),
del: isTombstone || (rec && rec._del) ? 1 : 0,
dirty: (rec && rec._dirty) ? 1 : 0,
payload_json: JSON.stringify(rec || {})
};
}
function buildFullDriverBatch() {
var rows = [];
if (data) {
COLLECTIONS.forEach(function (c) {
(Array.isArray(data[c]) ? data[c] : []).forEach(function (r) {
if (r && r.id !== undefined && r.id !== null && r.id !== '') rows.push(toDbRow(c, r, false));
});
});
if (data.settings) rows.push(toDbRow('settings', data.settings, false));
(Array.isArray(data._tombstones) ? data._tombstones : []).forEach(function (t) {
if (t && t.collection && t.id) rows.push(toDbRow(t.collection, t, true));
});
}
var kv = [
{ key: LS_META, value_json: JSON.stringify(meta) },
{ key: LS_INSTANT_NOTES, value_json: JSON.stringify(readInstantNotes()) },
{ key: LS_USAGE_LOG, value_json: JSON.stringify(readUsageLog() || { v: 1, days: {} }) }
];
if (data && data._replaced) kv.push({ key: '_replaced', value_json: String(data._replaced) });
return { rows: rows, kv: kv };
}
function flushDriverNow() {
if (suppressDriverWrite || !data) return Promise.resolve(null);
var drv = getStorageDriver();
var batch = buildFullDriverBatch();
return Promise.resolve(drv.upsertBatch(batch.rows, batch.kv, revCounter)).catch(function (err) {
var msg = String((err && err.message) || err || '');
if (/SQLITE_CORRUPT|malformed|not a database/i.test(msg)) {
loadState.status = 'sqlite_corrupt';
loadState.syncBlocked = true;
loadState.integrityError = msg;
}
return null;
});
}
function scheduleDriverFlush() {
if (suppressDriverWrite || driverFlushQueued || !data) return;
driverFlushQueued = true;
var gen = driverFlushGen;
Promise.resolve().then(function () {
driverFlushQueued = false;
if (gen !== driverFlushGen) return;
flushDriverNow();
});
}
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
if (!suppressDriverWrite) scheduleDriverFlush();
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
Store.STORAGE_KEY = LS_KEY;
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
var js = JSON.stringify;
var changedCols = [];
var prevSettings = js(data.settings || {});
COLLECTIONS.forEach(function (c) {
var curArr = Array.isArray(data[c]) ? data[c] : [];
var prevSerialized = curArr.length ? js(curArr) : '[]';
var arr = Array.isArray(incoming[c]) ? incoming[c] : [];
var byId = {};
arr.forEach(function (r, i) { if (r && r.id !== undefined) byId[r.id] = i; });
curArr.forEach(function (r) {
if (!r || r.id === undefined) return;
var i = byId[r.id];
if (i === undefined) { byId[r.id] = arr.length; arr.push(r); }
else if (wins(r, arr[i])) arr[i] = r;
});
incoming[c] = arr.filter(function (r) {
var ti = r ? tombIndex[c + '\u0000' + r.id] : undefined;
return ti === undefined || revOf(tombs[ti]) < revOf(r);
});
if ((incoming[c].length ? js(incoming[c]) : '[]') !== prevSerialized) changedCols.push(c);
});
if (data.settings && (!incoming.settings || wins(data.settings, incoming.settings))) {
incoming.settings = data.settings;
}
if (js(incoming.settings || {}) !== prevSettings && changedCols.indexOf('settings') < 0) {
changedCols.push('settings');
}
var localNewer = js(incoming) !== raw;
data = incoming;
normalize();
eachRecord(function (rec) { if (revOf(rec) > revCounter) revCounter = revOf(rec); });
tombs.forEach(function (t) { if (revOf(t) > revCounter) revCounter = revOf(t); });
if (localNewer) scheduleSave();
if (changedCols.length) emit({ type: 'remote', reason: 'other-tab', collections: changedCols });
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
ensureDriverSubscription();
return Store;
};
function ensureDriverSubscription() {
if (driverUnsub) return;
try {
driverUnsub = getStorageDriver().onCommitted(function (evt) {
try { Store.applyCommittedRows(evt); } catch (_) {}
});
} catch (_) {}
}
Store.setStorageDriver = function (drv) {
driverFlushGen++;
driverFlushQueued = false;
if (driverUnsub) { try { driverUnsub(); } catch (_) {} driverUnsub = null; }
return setStorageDriver(drv);
};
Store.storageDriverName = function () {
return getStorageDriver().name || 'memory';
};
function quietSave() {
suppressDriverWrite = true;
try { saveNow(); } finally { suppressDriverWrite = false; }
}
function adoptMaxRev() {
eachRecord(function (r) { if (r._rev && r._rev > revCounter) revCounter = r._rev; });
}
function applyKvEntries(list, targetData) {
var touched = false;
(Array.isArray(list) ? list : []).forEach(function (entry) {
if (!entry || !entry.key) return;
try {
var v = JSON.parse(entry.value_json);
if (entry.key === LS_INSTANT_NOTES && Array.isArray(v)) {
if (targetData) {
var curInst = readInstantNotes();
var curMaxU = curInst.reduce(function (m, x) { return Math.max(m, Number(x && x.updated || 0)); }, 0);
var dbMaxU = v.reduce(function (m, x) { return Math.max(m, Number(x && x.updated || 0)); }, 0);
if (!v.length && curInst.length) return;
if (curMaxU > dbMaxU) return;
}
suppressDriverWrite = true;
try { writeInstantNotes(v); } finally { suppressDriverWrite = false; }
touched = true;
} else if (entry.key === LS_USAGE_LOG && v && v.days) {
suppressDriverWrite = true;
try { writeUsageLog(v); } finally { suppressDriverWrite = false; }
if (typeof global.__LANDSCAPE_RELOAD_USAGE__ === 'function') global.__LANDSCAPE_RELOAD_USAGE__();
} else if (entry.key === LS_META && v && typeof v === 'object') {
if (targetData) Object.keys(meta).forEach(function (k) { if (v[k] !== undefined) meta[k] = v[k]; });
else if (Number(v.rev || 0) > revCounter) revCounter = Number(v.rev);
} else if (targetData && entry.key === '_replaced') {
targetData._replaced = Number(v) || 0;
}
} catch (_) {}
});
return touched;
}
Store.applyCommittedRows = function (evt) {
if (!evt || typeof evt !== 'object') return false;
if (!data) Store.init();
if (evt.wiped) {
suppressDriverWrite = true;
try { Store.wipe(); } finally { suppressDriverWrite = false; }
return true;
}
var changedCols = {};
(Array.isArray(evt.rows) ? evt.rows : []).forEach(function (row) {
if (!row || !row.collection || !row.id) return;
var rec = null;
try { rec = row.payload && typeof row.payload === 'object' ? Object.assign({}, row.payload) : JSON.parse(row.payload_json || '{}'); } catch (_) { return; }
if (!rec || typeof rec !== 'object') return;
rec.id = row.collection === 'settings' ? 'global' : row.id;
rec._rev = Number(row.rev !== undefined ? row.rev : (rec._rev || 0));
rec._upd = row.upd || rec._upd || '';
rec._dev = row.dev || rec._dev || '';
rec._del = !!(row.del || rec._del);
rec._dirty = !!row.dirty;
if (Store.applyRemote(row.collection, row.id, rec)) changedCols[row.collection] = 1;
});
if (applyKvEntries(evt.kv, null)) changedCols.notes = 1;
if (Number(evt.meta_rev) > revCounter) revCounter = Number(evt.meta_rev);
var cols = Object.keys(changedCols);
if (!cols.length) return false;
quietSave();
emit({ type: 'remote', reason: 'cross-window', collections: cols });
return true;
};
function recoverFromRescueOrSnapshots(lsRaw, lsParsed) {
var picked = null;
try {
var rParsed = JSON.parse((global.localStorage && global.localStorage.getItem(LS_PRE_SQLITE_RESCUE)) || 'null');
if (rParsed && typeof rParsed === 'object' && !Array.isArray(rParsed) && dataHasUserRecords(rParsed)) picked = rParsed;
} catch (_) {}
if (!picked && lsParsed && dataHasUserRecords(lsParsed)) picked = lsParsed;
if (!picked) {
try {
var snaps = Store.snapshots().concat(Store.safetyBackups()).sort(function (a, b) { return String(b.at || '').localeCompare(String(a.at || '')); });
for (var i = 0; i < snaps.length; i++) {
if (snaps[i] && dataHasUserRecords(snaps[i].data)) { picked = snaps[i].data; break; }
}
} catch (_) {}
}
data = picked || emptyData();
normalize();
adoptMaxRev();
if (lsRaw === null || picked) quietSave();
}
Store.hydrateAsync = async function () {
driverFlushGen++;
driverFlushQueued = false;
var drv = getStorageDriver();
listenToOtherTabs();
ensureDriverSubscription();
loadMeta();
var boot = null;
var bootFailed = false;
try { boot = await drv.bootstrap(); } catch (_) { bootFailed = true; }
var dbRows = Array.isArray(boot && boot.records) ? boot.records : [];
var dbKv = Array.isArray(boot && boot.kv) ? boot.kv : [];
var lsRaw = null;
var lsParsed = null;
try {
lsRaw = global.localStorage ? global.localStorage.getItem(LS_KEY) : null;
var p = lsRaw ? JSON.parse(lsRaw) : null;
if (p && typeof p === 'object' && !Array.isArray(p)) lsParsed = p;
} catch (_) {}
if (bootFailed || (boot && boot.integrity_ok === false)) {
loadState.status = 'sqlite_corrupt';
loadState.syncBlocked = true;
loadState.integrityError = String((boot && boot.integrity_error) || 'SQLite integrity check failed');
loadState.quarantinedPath = String((boot && boot.quarantined_path) || '');
recoverFromRescueOrSnapshots(lsRaw, lsParsed);
return Store;
}
if (dbRows.length === 0 && lsParsed && dataHasUserRecords(lsParsed)) {
try { if (global.localStorage && !global.localStorage.getItem(LS_PRE_SQLITE_RESCUE)) global.localStorage.setItem(LS_PRE_SQLITE_RESCUE, lsRaw); } catch (_) {}
data = lsParsed;
normalize();
adoptMaxRev();
var migBatch = buildFullDriverBatch();
var ack = await drv.upsertBatch(migBatch.rows, migBatch.kv, revCounter);
if (ack && Number(ack.upserted || 0) >= migBatch.rows.length) {
await drv.upsertBatch([], [{ key: 'migration_v1_done', value_json: 'true' }], revCounter);
}
quietSave();
return Store;
}
if (dbRows.length > 0 || dbKv.length > 0) {
var reconstructed = emptyData();
dbRows.forEach(function (row) {
if (!row || !row.collection || !row.id) return;
var obj = null;
try { obj = JSON.parse(row.payload_json || '{}'); } catch (_) { return; }
if (!obj || typeof obj !== 'object') return;
obj.id = row.collection === 'settings' ? 'global' : row.id;
obj._rev = Number(row.rev || obj._rev || 0);
obj._upd = row.upd || obj._upd || '';
obj._dev = row.dev || obj._dev || '';
obj._dirty = !!row.dirty;
if (row.del) reconstructed._tombstones.push({ collection: row.collection, id: row.id, _rev: obj._rev, _upd: obj._upd, _dev: obj._dev, _dirty: obj._dirty, _del: true });
else if (row.collection === 'settings') reconstructed.settings = obj;
else if (Array.isArray(reconstructed[row.collection])) reconstructed[row.collection].push(obj);
});
applyKvEntries(dbKv, reconstructed);
data = reconstructed;
normalize();
if (lsRaw) { suppressDriverWrite = true; try { mergeOtherTab(lsRaw); } finally { suppressDriverWrite = false; } }
adoptMaxRev();
quietSave();
return Store;
}
Store.init();
return Store;
};
Store.flushDriverNow = flushDriverNow;
Store.acknowledgeRecovery = function () {
loadState.syncBlocked = false;
if (loadState.status === 'sqlite_corrupt') loadState.status = '';
loadState.integrityError = '';
loadState.quarantinedPath = '';
return Store.dataHealth();
};
Store.searchNotesAsync = function (query, limit) {
var fallback = []
.concat(Store.all('notes').map(function (n) { return Object.assign({ _collection: 'notes' }, n); }))
.concat(Store.all('folio_note').map(function (n) { return Object.assign({ _collection: 'folio_note' }, n); }));
return Promise.resolve(getStorageDriver().searchNotes(query, limit || 30, fallback));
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
driver: Store.storageDriverName(),
syncBlocked: !!loadState.syncBlocked,
integrityError: loadState.integrityError || '',
quarantinedPath: loadState.quarantinedPath || '',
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
var k = 'vanir.probe.v1';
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
kind: 'vanir-backup',
exportedAt: new Date().toISOString(),
device: meta.deviceName,
deviceId: meta.deviceId,
counts: countRecords(),
data: global.U.deepClone(data),
instantNotes: readInstantNotes(),
usageLog: readUsageLog()
};
};
function countRecords() {
var n = 0;
eachRecord(function () { n++; });
n += (Array.isArray(data._tombstones) ? data._tombstones.length : 0);
n += readInstantNotes().length;
return n;
}
Store.countRecords = countRecords;
Store.exportText = function () {
return JSON.stringify(Store.exportEnvelope(), null, 2);
};
Store.validate = function (obj) {
if (!obj || typeof obj !== 'object') return false;
var okApp = ACCEPTED_APPS.indexOf(obj.app) !== -1;
var okKind = ACCEPTED_BACKUP_KINDS.indexOf(obj.kind) !== -1;
var okSchema = obj.schema === 1 || obj.schema === SCHEMA;
if (!okApp && !okKind && !(okSchema && Array.isArray(obj.data && obj.data.subjects))) return false;
if (obj.schema !== undefined && !okSchema) return false;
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
if (Array.isArray(env.instantNotes)) writeInstantNotes(env.instantNotes);
if (env.usageLog && typeof env.usageLog === 'object') {
writeUsageLog(env.usageLog);
if (typeof global.__LANDSCAPE_RELOAD_USAGE__ === 'function') global.__LANDSCAPE_RELOAD_USAGE__();
}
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
if (Array.isArray(env.instantNotes) && env.instantNotes.length) {
var curInst = readInstantNotes();
var instMap = {};
curInst.forEach(function (r) { if (r && r.id) instMap[r.id] = r; });
env.instantNotes.forEach(function (r) {
if (!r || typeof r !== 'object' || typeof r.id !== 'string') return;
if (!instMap[r.id] || (r.updated || 0) > (instMap[r.id].updated || 0)) instMap[r.id] = r;
});
writeInstantNotes(Object.keys(instMap).map(function (k) { return instMap[k]; }));
}
if (env.usageLog && env.usageLog.days && typeof env.usageLog.days === 'object') {
var curLog = readUsageLog() || { v: 1, days: {} };
Object.keys(env.usageLog.days).forEach(function (dk) {
var inc = env.usageLog.days[dk];
if (!inc || typeof inc !== 'object') return;
var prev = curLog.days[dk];
if (!prev) {
curLog.days[dk] = inc;
} else {
curLog.days[dk] = {
firstSeenAt: prev.firstSeenAt && (!inc.firstSeenAt || prev.firstSeenAt < inc.firstSeenAt) ? prev.firstSeenAt : (inc.firstSeenAt || prev.firstSeenAt || ''),
lastSeenAt: prev.lastSeenAt && (!inc.lastSeenAt || prev.lastSeenAt > inc.lastSeenAt) ? prev.lastSeenAt : (inc.lastSeenAt || prev.lastSeenAt || ''),
daytimeSeen: Boolean(prev.daytimeSeen || inc.daytimeSeen),
nightSeen: Boolean(prev.nightSeen || inc.nightSeen),
isWeekend: Boolean(prev.isWeekend || inc.isWeekend),
sessions: (Array.isArray(prev.sessions) ? prev.sessions : []).concat(Array.isArray(inc.sessions) ? inc.sessions : []).slice(-32)
};
}
});
writeUsageLog(curLog);
if (typeof global.__LANDSCAPE_RELOAD_USAGE__ === 'function') global.__LANDSCAPE_RELOAD_USAGE__();
}
saveNow();
emit({ type: 'reload', reason: 'merge' });
return { ok: true, mode: mode, added: added, updated: updated, count: countRecords() };
};
Store.wipe = function () {
data = emptyData();
markReplaced();
stamp(data.settings);
try {
if (global.localStorage) {
global.localStorage.removeItem(LS_INSTANT_NOTES);
global.localStorage.removeItem(LS_USAGE_LOG);
global.localStorage.removeItem(LS_USAGE_OUTBOX);
global.localStorage.removeItem(LS_CRASH_SEAL);
global.localStorage.removeItem(LS_PRE_SQLITE_RESCUE);
global.localStorage.removeItem('sp.v10.quest_bonus');
global.localStorage.removeItem('sp.v10.valley_salt');
global.localStorage.removeItem('sp.v10.quickcap_learned');
global.localStorage.removeItem('landscape.login_count.v1');
}
} catch (_) {}
if (typeof global.__LANDSCAPE_RESET_USAGE__ === 'function') global.__LANDSCAPE_RESET_USAGE__();
if (typeof global.__LANDSCAPE_CLEAR_SEALS__ === 'function') global.__LANDSCAPE_CLEAR_SEALS__();
if (typeof global.__LANDSCAPE_RESET_VALLEY__ === 'function') global.__LANDSCAPE_RESET_VALLEY__();
var notesChunk = global.__NOEMA_CHUNKS__ && global.__NOEMA_CHUNKS__.notes;
if (notesChunk && notesChunk.resetInstantNotes) notesChunk.resetInstantNotes();
driverFlushGen++;
driverFlushQueued = false;
quietSave();
if (!suppressDriverWrite) {
Promise.resolve(getStorageDriver().wipe()).catch(function () {});
}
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
__def("core/e2ee-crypto.js", function(__req, __exp) {
const B32 = 'abcdefghijklmnopqrstuvwxyz234567';
const TE = new TextEncoder();
const TD = new TextDecoder();
const E2EE_SECRET_RE = /^[a-z2-7]{4}(?:-[a-z2-7]{4}){4}$/;
function isE2eeSecret(code) {
return E2EE_SECRET_RE.test(String(code || '').trim().toLowerCase());
}
function generateE2eeSecret() {
const bytes = new Uint8Array(20);
globalThis.crypto.getRandomValues(bytes);
let out = '';
for (let i = 0; i < 20; i++) {
if (i && i % 4 === 0) out += '-';
out += B32[bytes[i] & 31];
}
return out;
}
function toB32(u8) {
let bits = 0;
let val = 0;
let out = '';
for (let i = 0; i < u8.length; i++) {
val = (val << 8) | u8[i];
bits += 8;
while (bits >= 5) {
bits -= 5;
out += B32[(val >>> bits) & 31];
}
}
if (bits > 0) out += B32[(val << (5 - bits)) & 31];
return out;
}
function toHex(buf) {
const u8 = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
let s = '';
for (let i = 0; i < u8.length; i++) s += u8[i].toString(16).padStart(2, '0');
return s;
}
function b64uEncode(u8) {
const arr = u8 instanceof Uint8Array ? u8 : new Uint8Array(u8);
let bin = '';
for (let i = 0; i < arr.length; i += 0x8000) {
bin += String.fromCharCode(...arr.subarray(i, i + 0x8000));
}
return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function b64uDecode(str) {
let b64 = String(str || '').replace(/-/g, '+').replace(/_/g, '/');
while (b64.length % 4) b64 += '=';
const bin = atob(b64);
const out = new Uint8Array(bin.length);
for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
return out;
}
function getSubtle() {
const sub = globalThis.crypto?.subtle;
if (!sub) throw new Error('WebCrypto subtle API unavailable');
return sub;
}
async function hmacHex(key, msg) {
const sig = await getSubtle().sign('HMAC', key, TE.encode(msg));
return toHex(sig);
}
async function blindRecordId(metaHmacKey, collection, id) {
const hex = await hmacHex(metaHmacKey, `${String(collection)}\0${String(id)}`);
return hex.slice(0, 40);
}
async function deriveRoomKeys(secret, passphrase = '', deviceId = '') {
const subtle = getSubtle();
const cleanSecret = String(secret || '').trim().toLowerCase();
const cleanPass = String(passphrase || '');
let ikmBytes = TE.encode(cleanSecret);
if (cleanPass) {
const pbkKey = await subtle.importKey('raw', TE.encode(cleanPass), 'PBKDF2', false, ['deriveBits']);
const bits = await subtle.deriveBits(
{
name: 'PBKDF2',
hash: 'SHA-256',
salt: TE.encode(`landscape-e2ee-v1-pbkdf2:${cleanSecret}`),
iterations: 210000
},
pbkKey,
256
);
ikmBytes = new Uint8Array(bits);
}
const baseKey = await subtle.importKey('raw', ikmBytes, 'HKDF', false, ['deriveBits', 'deriveKey']);
const salt = TE.encode('landscape-e2ee-v1');
const [authBits, masterEncKey, metaHmacKey] = await Promise.all([
subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info: TE.encode('relay-room-auth') }, baseKey, 128),
subtle.deriveKey(
{ name: 'HKDF', hash: 'SHA-256', salt, info: TE.encode('aes-256-gcm-record') },
baseKey,
{ name: 'AES-GCM', length: 256 },
false,
['encrypt', 'decrypt']
),
subtle.deriveKey(
{ name: 'HKDF', hash: 'SHA-256', salt, info: TE.encode('hmac-sha256-record-id') },
baseKey,
{ name: 'HMAC', hash: 'SHA-256', length: 256 },
false,
['sign', 'verify']
)
]);
const roomAuthCode = `zk1-${toB32(new Uint8Array(authBits)).slice(0, 20)}`;
const blindedDeviceTag = `dev-${(await hmacHex(metaHmacKey, `dev\0${String(deviceId || '')}`)).slice(0, 12)}`;
return {
secret: cleanSecret,
hasPassphrase: Boolean(cleanPass),
roomAuthCode,
masterEncKey,
metaHmacKey,
blindedDeviceTag
};
}
async function encryptRow(keys, row) {
const rev = Number(row.rev || 0);
const deleted = Boolean(row.deleted);
const blindedId = await blindRecordId(keys.metaHmacKey, row.collection, row.record_id);
const aad = TE.encode(`e2ee_v1|${blindedId}|${rev}|${deleted ? 1 : 0}`);
const iv = new Uint8Array(12);
globalThis.crypto.getRandomValues(iv);
const pt = TE.encode(JSON.stringify({ c: row.collection, id: row.record_id, payload: row.payload || {} }));
const ctBuf = await getSubtle().encrypt({ name: 'AES-GCM', iv, additionalData: aad, tagLength: 128 }, keys.masterEncKey, pt);
return {
collection: 'e2ee_v1',
record_id: blindedId,
rev,
device: keys.blindedDeviceTag,
deleted,
payload: {
_zk: 1,
iv: b64uEncode(iv),
ct: b64uEncode(new Uint8Array(ctBuf))
}
};
}
async function decryptRow(keys, wireRow) {
if (!wireRow || wireRow.collection !== 'e2ee_v1' || !wireRow.payload || wireRow.payload._zk !== 1) {
throw new Error('e2ee_invalid_envelope');
}
const rev = Number(wireRow.rev || 0);
const deleted = Boolean(wireRow.deleted);
const aad = TE.encode(`e2ee_v1|${String(wireRow.record_id)}|${rev}|${deleted ? 1 : 0}`);
const iv = b64uDecode(wireRow.payload.iv);
const ct = b64uDecode(wireRow.payload.ct);
const ptBuf = await getSubtle().decrypt({ name: 'AES-GCM', iv, additionalData: aad, tagLength: 128 }, keys.masterEncKey, ct);
const inner = JSON.parse(TD.decode(ptBuf));
if (!inner || typeof inner.c !== 'string' || typeof inner.id !== 'string') {
throw new Error('e2ee_malformed_inner');
}
const expectedId = await blindRecordId(keys.metaHmacKey, inner.c, inner.id);
if (expectedId !== wireRow.record_id) {
throw new Error('e2ee_record_id_mismatch');
}
return {
collection: inner.c,
record_id: inner.id,
rev,
deleted,
device: wireRow.device || '',
payload: inner.payload && typeof inner.payload === 'object' ? inner.payload : {}
};
}
async function encryptFileBuffer(keys, arrayBuf, meta = {}) {
const bytes = arrayBuf instanceof Uint8Array ? arrayBuf : new Uint8Array(arrayBuf);
const metaJson = TE.encode(JSON.stringify({ name: String(meta.name || 'file'), type: String(meta.type || 'application/octet-stream') }));
const plain = new Uint8Array(4 + metaJson.length + bytes.length);
new DataView(plain.buffer).setUint32(0, metaJson.length, false);
plain.set(metaJson, 4);
plain.set(bytes, 4 + metaJson.length);
const iv = new Uint8Array(12);
globalThis.crypto.getRandomValues(iv);
const ct = new Uint8Array(await getSubtle().encrypt(
{ name: 'AES-GCM', iv, additionalData: TE.encode('e2ee_file_v1'), tagLength: 128 },
keys.masterEncKey,
plain
));
const out = new Uint8Array(16 + ct.length);
out.set([0x4c, 0x5a, 0x4b, 0x31], 0);
out.set(iv, 4);
out.set(ct, 16);
return out;
}
async function decryptFileBuffer(keys, packedBuf) {
const u8 = packedBuf instanceof Uint8Array ? packedBuf : new Uint8Array(packedBuf);
if (u8.length < 24 || u8[0] !== 0x4c || u8[1] !== 0x5a || u8[2] !== 0x4b || u8[3] !== 0x31) {
throw new Error('e2ee_invalid_file_header');
}
const iv = u8.subarray(4, 16);
const ct = u8.subarray(16);
const plain = new Uint8Array(await getSubtle().decrypt(
{ name: 'AES-GCM', iv, additionalData: TE.encode('e2ee_file_v1'), tagLength: 128 },
keys.masterEncKey,
ct
));
const metaLen = new DataView(plain.buffer, plain.byteOffset, 4).getUint32(0, false);
if (4 + metaLen > plain.length) throw new Error('e2ee_corrupt_file_meta');
const meta = JSON.parse(TD.decode(plain.subarray(4, 4 + metaLen)));
return { meta, bytes: plain.slice(4 + metaLen) };
}
Object.defineProperty(__exp, "blindRecordId", { enumerable: true, get: () => blindRecordId });
Object.defineProperty(__exp, "deriveRoomKeys", { enumerable: true, get: () => deriveRoomKeys });
Object.defineProperty(__exp, "encryptRow", { enumerable: true, get: () => encryptRow });
Object.defineProperty(__exp, "decryptRow", { enumerable: true, get: () => decryptRow });
Object.defineProperty(__exp, "encryptFileBuffer", { enumerable: true, get: () => encryptFileBuffer });
Object.defineProperty(__exp, "decryptFileBuffer", { enumerable: true, get: () => decryptFileBuffer });
Object.defineProperty(__exp, "isE2eeSecret", { enumerable: true, get: () => isE2eeSecret });
Object.defineProperty(__exp, "generateE2eeSecret", { enumerable: true, get: () => generateE2eeSecret });
Object.defineProperty(__exp, "b64uEncode", { enumerable: true, get: () => b64uEncode });
Object.defineProperty(__exp, "b64uDecode", { enumerable: true, get: () => b64uDecode });
Object.defineProperty(__exp, "E2EE_SECRET_RE", { enumerable: true, get: () => E2EE_SECRET_RE });
});
__def("core/crash-seal.js", function(__req, __exp) {
const { APP_BUILD } = __req("engines/build.js");
const LS_CRASH_SEAL = 'sp.v10.crash_seal.v1';
const MAX_SEALS = 15;
let installed = false;
function scrubMsg(raw) {
return String(raw || 'Error')
.replace(/https?:\/\/[^\s?)]+\?[^\s)]+/g, (urlStr) => `${urlStr.split('?')[0]}?...`)
.replace(/\/(?:Users|home)\/[^/\s:)?]+/g, '/~')
.replace(/(\.[a-z0-9]{1,6})\?[^\s)]+/gi, '$1?...')
.slice(0, 160);
}
function parseErrLoc(err, evt) {
let file = '';
let line = 0;
let col = 0;
if (evt && evt.filename) {
file = String(evt.filename).split(/[/?#]/).filter(Boolean).pop() || '';
line = Number(evt.lineno) || 0;
col = Number(evt.colno) || 0;
}
if ((!file || !line) && err && err.stack) {
const m = String(err.stack).match(/([A-Za-z0-9_.-]+\.(?:js|mjs|html)):(\d+):(\d+)/);
if (m) {
file = m[1];
line = Number(m[2]) || 0;
col = Number(m[3]) || 0;
}
}
return { file, line, col };
}
function loadSealsSafe() {
try {
const raw = globalThis.localStorage?.getItem?.(LS_CRASH_SEAL);
const parsed = raw ? JSON.parse(raw) : [];
return Array.isArray(parsed) ? parsed.filter((x) => x && typeof x === 'object') : [];
} catch (_) {
return [];
}
}
function saveSealsSafe(list) {
try {
const trimmed = list.slice(-MAX_SEALS);
if (!trimmed.length) globalThis.localStorage?.removeItem?.(LS_CRASH_SEAL);
else globalThis.localStorage?.setItem?.(LS_CRASH_SEAL, JSON.stringify(trimmed));
} catch (_) {}
}
function recordCrashSeal(err, extra = {}) {
const loc = parseErrLoc(err, extra.evt);
const rawHash = String(globalThis.location?.hash || '#home').split('?')[0];
const entry = {
build: APP_BUILD,
ts: new Date().toISOString(),
route: String(extra.route || rawHash || '#home'),
file: loc.file,
line: loc.line,
col: loc.col,
type: String(extra.type || (err && err.name) || 'error'),
msg: scrubMsg(err?.message || extra.message || String(err || 'Unknown error'))
};
const next = loadSealsSafe();
next.push(entry);
saveSealsSafe(next);
return entry;
}
function getCrashSeals() {
return loadSealsSafe();
}
function formatDiagnosticSeal() {
return JSON.stringify({
app: 'Vanir',
build: APP_BUILD,
entries: loadSealsSafe().slice(-5)
}, null, 2);
}
function clearCrashSeals() {
try { globalThis.localStorage?.removeItem?.(LS_CRASH_SEAL); } catch (_) {}
}
function initCrashSeal() {
if (installed || typeof globalThis.addEventListener !== 'function') return;
installed = true;
globalThis.addEventListener('error', (evt) => {
recordCrashSeal(evt?.error || null, { evt, type: 'error', message: evt?.message });
});
globalThis.addEventListener('unhandledrejection', (evt) => {
recordCrashSeal(evt?.reason || null, { type: 'rejection', message: evt?.reason?.message || evt?.reason });
});
}
globalThis.__LANDSCAPE_CLEAR_SEALS__ = clearCrashSeals;
Object.defineProperty(__exp, "scrubMsg", { enumerable: true, get: () => scrubMsg });
Object.defineProperty(__exp, "parseErrLoc", { enumerable: true, get: () => parseErrLoc });
Object.defineProperty(__exp, "recordCrashSeal", { enumerable: true, get: () => recordCrashSeal });
Object.defineProperty(__exp, "getCrashSeals", { enumerable: true, get: () => getCrashSeals });
Object.defineProperty(__exp, "formatDiagnosticSeal", { enumerable: true, get: () => formatDiagnosticSeal });
Object.defineProperty(__exp, "clearCrashSeals", { enumerable: true, get: () => clearCrashSeals });
Object.defineProperty(__exp, "initCrashSeal", { enumerable: true, get: () => initCrashSeal });
Object.defineProperty(__exp, "LS_CRASH_SEAL", { enumerable: true, get: () => LS_CRASH_SEAL });
});
__def("engines/sync.js", function(__req, __exp) {
const { Store } = __req("engines/store.js");
const { U } = __req("engines/util.js");
const { isE2eeSecret, generateE2eeSecret, deriveRoomKeys, encryptRow, decryptRow, encryptFileBuffer, decryptFileBuffer } = __req("core/e2ee-crypto.js");
const { recordCrashSeal } = __req("core/crash-seal.js");
const global = globalThis;
var LS_CFG = 'landscape.cloudcfg.v1';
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
authCode: '',
e2ee: false,
tamperRejected: 0,
quarantine: { active: false, reason: '', seq: 0, recordId: '', at: '' },
devices: [],
deviceCount: 0,
deviceLimit: 20,
deviceId: '',
roomCreated: '',
started: false
};
var keysCache = null;
var passphraseMem = '';
var cfg = null;
var cloud = null;
var sdkPromise = null;
var pollTimer = null;
var flushTimer = null;
var esStop = null;
var backoff = 0;
var busySince = 0;
var lastNetAt = 0;
var activeDeadlineMs = 20000;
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
function cloudClient() {
return (global.WorkBuddyCloud && global.WorkBuddyCloud.createWorkBuddyCloud && cfg)
? Promise.resolve(cloud || (cloud = global.WorkBuddyCloud.createWorkBuddyCloud({ endpoint: cfg.endpoint, publishableKey: cfg.publishableKey })))
: Promise.reject(new Error('cloud sync is no longer available'));
}
function isE2eeActive() {
var code = activeCode();
return Boolean(isE2eeSecret(code) || (cfg && cfg.e2eePinned) || (Store.meta && Store.meta().e2eePinned));
}
function clearQ() { return { active: false, reason: '', seq: 0, recordId: '', at: '' }; }
function isSyncBlocked() { return !!(Store.dataHealth && Store.dataHealth().syncBlocked); }
function isQuarantined() { return !!(state.quarantine && state.quarantine.active); }
function ensureKeys() {
var code = activeCode();
if (!isE2eeSecret(code)) {
keysCache = null;
state.e2ee = Boolean((cfg && cfg.e2eePinned) || (Store.meta && Store.meta().e2eePinned));
state.authCode = '';
return Promise.resolve(null);
}
var devId = Store.deviceId ? Store.deviceId() : '';
if (keysCache && keysCache.secret === code && keysCache.passphrase === passphraseMem && keysCache.deviceId === devId) {
return keysCache.promise;
}
var p = deriveRoomKeys(code, passphraseMem, devId).then(function (k) {
state.e2ee = true;
state.authCode = k.roomAuthCode;
if (cfg && !cfg.e2eePinned) { cfg.e2eePinned = true; saveCfg(cfg); }
try { if (!Store.meta().e2eePinned) Store.setMeta({ e2eePinned: true }); } catch (_) {}
return k;
});
keysCache = { secret: code, passphrase: passphraseMem, deviceId: devId, promise: p };
return p;
}
function tripQuarantine(reason, seq, recordId) {
state.phase = 'quarantined';
state.lastError = reason;
state.quarantine = {
active: true,
reason: String(reason || 'sync_quarantined'),
seq: Number(seq) || 0,
recordId: String(recordId || '').slice(0, 64),
at: new Date().toISOString()
};
stopStream();
clearTimeout(pollTimer);
clearTimeout(flushTimer);
try { recordCrashSeal(new Error('sync_quarantine:' + state.quarantine.reason), { type: 'sync_quarantine', reason: state.quarantine.reason, seq: state.quarantine.seq }); } catch (_) {}
emit();
}
var relayTransport = {
name: 'relay',
base: function () { return String(cfg.relayUrl || '').replace(/\/+$/, ''); },
token: function () { return isE2eeSecret(activeCode()) ? (state.authCode || '') : activeCode(); },
signIn: function (code) {
return ensureKeys().then(function (keys) {
if (isE2eeActive() && !keys) {
tripQuarantine('e2ee_downgrade', Store.cursor(), '');
throw new Error('e2ee_downgrade');
}
var sendCode = keys ? keys.roomAuthCode : code;
var sendDev = keys ? keys.blindedDeviceTag : Store.meta().deviceName;
return timedFetch(relayTransport.base() + '/api/sync/handshake', {
method: 'POST',
headers: { 'Content-Type': 'application/json' },
body: JSON.stringify({ code: sendCode, device: sendDev, deviceId: Store.deviceId() })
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
var canonical = (j && j.code) || sendCode;
if (keys && canonical !== keys.roomAuthCode) {
tripQuarantine('e2ee_room_mismatch', Store.cursor(), canonical);
throw new Error('e2ee_room_mismatch');
}
state.code = code;
state.authCode = keys ? keys.roomAuthCode : '';
state.e2ee = !!keys;
state.devices = (j && j.devices) || [];
state.deviceCount = (j && j.deviceCount) || state.devices.length;
state.deviceLimit = (j && j.deviceLimit) || 20;
state.deviceId = (j && j.deviceId) || Store.deviceId();
state.roomCreated = (j && j.created) || '';
if (!keys && canonical !== code) {
savePair(canonical, relayTransport.base());
saveCfg({ mode: 'relay', relayUrl: relayTransport.base(), code: canonical });
try { Store.setMeta({ syncCode: canonical }); } catch (e) {}
state.code = canonical;
}
emit();
return j;
});
});
},
signOut: function () { state.code = ''; state.authCode = ''; keysCache = null; return Promise.resolve(); },
session: function () { return Promise.resolve(state.code ? { code: state.code } : null); },
push: function (rows) {
return ensureKeys().then(function (keys) {
if (isE2eeActive() && !keys) throw new Error('e2ee_key_missing');
var tok = keys ? keys.roomAuthCode : relayTransport.token();
var devLabel = keys ? keys.blindedDeviceTag : Store.meta().deviceName;
var outRowsPromise = keys ? Promise.all(rows.map(function (rw) { return encryptRow(keys, rw); })) : Promise.resolve(rows);
return outRowsPromise.then(function (wireRows) {
var bodyStr = JSON.stringify({ code: tok, device: devLabel, rows: wireRows });
var pushMs = Math.max(15000, Math.min(180000, 15000 + Math.ceil(bodyStr.length / 262144) * 1000));
return timedFetch(relayTransport.base() + '/api/sync/push', {
method: 'POST',
headers: { 'Content-Type': 'application/json' },
body: bodyStr
}, pushMs);
});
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
return ensureKeys().then(function (keys) {
var tok = keys ? keys.roomAuthCode : relayTransport.token();
if (!tok) throw new Error('missing room token');
var url = relayTransport.base() + '/api/sync/pull?code=' + encodeURIComponent(tok) + '&since=' + since + '&limit=500';
return timedFetch(url, {}, 60000).then(function (r) {
if (!r.ok) throw new Error('pull failed ' + r.status);
return r.json();
});
});
},
subscribe: function (onChange) {
if (!global.EventSource) return null;
if (/^https?:\/\/(?:[^/@]+\.)?(?:loca\.lt|lhr\.life|agentos-app\.run)(?::\d+)?\/?$/i.test(relayTransport.base())) return null;
var tok = relayTransport.token();
if (!tok) return null;
try {
var url = relayTransport.base() + '/api/sync/stream?code=' + encodeURIComponent(tok);
var source = new EventSource(withRelayQuery(url));
source.addEventListener('changed', function () { onChange(); });
source.onerror = function () {};
return function () { try { source.close(); } catch (e) {} };
} catch (e) { return null; }
}
};
function timedFetch(url, opts, ms) {
opts = opts || {};
var ctl = global.AbortController ? new global.AbortController() : null;
var timer = null;
activeDeadlineMs = Math.max(20000, (ms || 15000) + 5000);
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
async function mergeRowsSequential(rows, lastCursor) {
var changedCols = {};
var e2eeOn = isE2eeActive();
var keys = e2eeOn ? await ensureKeys() : null;
if (e2eeOn && !keys) {
return { changed: false, collections: [], quarantine: { reason: 'e2ee_downgrade', seq: rows[0]?.seq || lastCursor, recordId: '' }, lastVerifiedSeq: lastCursor };
}
var lastVerifiedSeq = lastCursor;
for (var i = 0; i < (rows ? rows.length : 0); i++) {
var r = rows[i];
if (!r || !r.collection || !r.record_id) continue;
var plain = r;
if (e2eeOn) {
if (r.collection !== 'e2ee_v1' || !r.payload || r.payload._zk !== 1 || typeof r.payload.iv !== 'string' || typeof r.payload.ct !== 'string') {
return {
changed: Object.keys(changedCols).length > 0,
collections: Object.keys(changedCols),
quarantine: { reason: 'e2ee_downgrade', seq: Number(r.seq) || 0, recordId: String(r.record_id || '') },
lastVerifiedSeq: lastVerifiedSeq
};
}
try {
plain = await decryptRow(keys, r);
if (!plain || typeof plain.collection !== 'string' || typeof plain.record_id !== 'string' || !plain.payload || typeof plain.payload !== 'object') {
throw new Error('e2ee_malformed_inner');
}
} catch (err) {
state.tamperRejected = (state.tamperRejected || 0) + 1;
return {
changed: Object.keys(changedCols).length > 0,
collections: Object.keys(changedCols),
quarantine: { reason: 'e2ee_tamper_or_wrong_key', seq: Number(r.seq) || 0, recordId: String(r.record_id || '') },
lastVerifiedSeq: lastVerifiedSeq
};
}
}
var rec = Object.assign({}, plain.payload || {});
rec.id = plain.collection === 'settings' ? 'global' : plain.record_id;
rec._rev = Number(plain.rev !== undefined ? plain.rev : r.rev) || 0;
rec._del = !!(plain.deleted !== undefined ? plain.deleted : r.deleted);
rec._dirty = false;
if (Store.applyRemote(plain.collection, plain.record_id, rec)) changedCols[plain.collection] = 1;
if (Number(r.seq) > lastVerifiedSeq) lastVerifiedSeq = Number(r.seq);
}
var cols = Object.keys(changedCols);
return { changed: cols.length > 0, collections: cols, quarantine: null, lastVerifiedSeq: lastVerifiedSeq };
}
function flush() {
if (isSyncBlocked()) {
tripQuarantine('sqlite_corrupt', Store.cursor(), '');
return Promise.reject(new Error('sqlite_corrupt'));
}
if (isQuarantined()) return Promise.resolve();
var t = transport();
if (!t || !cfg) return Promise.resolve();
if (!state.online) { refreshPending(); return Promise.resolve(); }
var dirty = Store.dirty();
if (!dirty.length) { refreshPending(); return Promise.resolve(); }
var rows = dirty.map(toRow);
var chunks = [], cur = [], curBytes = 0, MAX_CHUNK_BYTES = 4 * 1024 * 1024;
for (var i = 0; i < rows.length; i++) {
var est = JSON.stringify(rows[i]).length;
if (cur.length && (cur.length >= BATCH || curBytes + est > MAX_CHUNK_BYTES)) {
chunks.push(cur); cur = []; curBytes = 0;
}
cur.push(rows[i]); curBytes += est;
if (est > MAX_CHUNK_BYTES) { chunks.push(cur); cur = []; curBytes = 0; }
}
if (cur.length) chunks.push(cur);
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
uploadChain = queued.catch(function () {});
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
if (isQuarantined()) {
return Promise.resolve({ changed: false, truncated: false, hasMore: false, quarantined: true });
}
var t = transport();
if (!t || !cfg) return Promise.resolve({ changed: false, truncated: false, hasMore: false });
var startCursor = Store.cursor();
return t.pull(startCursor).then(function (res) {
if (!res) return { changed: false, truncated: false, hasMore: false };
if (res.reset === true) return { changed: false, truncated: true, hasMore: false };
var logLen = Number(res.logLength);
if (res.reset === undefined && !isNaN(logLen) && startCursor > logLen) {
return { changed: false, truncated: true, hasMore: false };
}
var rows = res.rows || [];
return mergeRowsSequential(rows, startCursor).then(function (merged) {
if (merged.quarantine) {
if (merged.lastVerifiedSeq > Store.cursor()) Store.setCursor(merged.lastVerifiedSeq);
if (merged.changed) {
Store.flush();
Store.emit({ type: 'remote', collections: merged.collections });
}
tripQuarantine(merged.quarantine.reason, merged.quarantine.seq, merged.quarantine.recordId);
return { changed: merged.changed, truncated: false, hasMore: false, quarantined: true };
}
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
});
}
function pullAll() {
var rounds = 0;
var anyChanged = false;
function nextPage() {
if (++rounds > 10000) return Promise.reject(new Error('sync pagination did not converge'));
return pullOnce().then(function (r) {
if (r && r.quarantined) return { changed: anyChanged || !!r.changed, truncated: false, hasMore: false, quarantined: true };
if (r && r.truncated) { Store.setCursor(0); return nextPage(); }
anyChanged = anyChanged || !!(r && r.changed);
return r && r.hasMore ? nextPage() : { changed: anyChanged, truncated: false, hasMore: false };
});
}
return nextPage();
}
function reconcileRoom(info) {
if (info && Number(info.cursor) < Store.cursor()) Store.setCursor(0);
return pullAll().then(function (r) {
if (r && r.quarantined) return r;
markAllDirty();
return flush().then(function () { return pullAll(); });
});
}
var activeCycle = null;
function cycle(reason) {
if (isSyncBlocked()) {
tripQuarantine('sqlite_corrupt', Store.cursor(), '');
return Promise.resolve({ ok: false, reason: reason, error: 'sqlite_corrupt', quarantined: true, pending: state.pending });
}
if (isQuarantined()) {
return Promise.resolve({ ok: false, reason: reason, error: state.quarantine.reason, quarantined: true, pending: state.pending });
}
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
if (isQuarantined()) {
refreshPending();
emit();
return { ok: false, reason: reason, error: state.quarantine.reason, quarantined: true, pending: state.pending };
}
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
if (!isQuarantined()) {
state.phase = 'error';
state.lastError = friendlyError(err);
}
backoff = Math.min(backoff + 1, 3);
refreshPending();
emit();
if (cfg && cfg.mode === 'relay' && !isQuarantined()) recoverRelay();
return { ok: false, reason: reason, error: state.lastError, pending: state.pending, quarantined: isQuarantined() };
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
if (!cfg || isQuarantined() || isSyncBlocked()) return;
var activeDelay = POLL_ACTIVE;
if (cfg && cfg.mode === 'relay' && /(?:loca\.lt|lhr\.life|agentos-app\.run)/i.test(relayTransport.base())) activeDelay = 200;
var delay = (document.hidden ? POLL_IDLE : activeDelay) * Math.pow(1.6, backoff);
pollTimer = setTimeout(function () {
if (cfg && cfg.mode === 'relay' && SYNC.KNOWN_RELAYS &&
relayTransport.base() === SYNC.KNOWN_RELAYS[1]) {
recoverRelay(SYNC.KNOWN_RELAYS[0]);
}
if (busy && busySince && Date.now() - Math.max(busySince, lastNetAt) > activeDeadlineMs) {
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
if (urgentBusy || !cfg || cfg.mode !== 'relay' || !state.online || isQuarantined() || isSyncBlocked()) return;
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
if (isQuarantined() || isSyncBlocked()) return;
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
if (!cfg || busy || (pushRetryAt && Date.now() < pushRetryAt) || isQuarantined() || isSyncBlocked()) return;
try { if (Store.dirty().length) cycle('sweep'); } catch (e) {}
}, 500);
}
startSweeperGlobal = startSweeper;
if (cfg) { launchBurst(); startSweeper(); }
if (cfg && cfg.mode === 'relay' && activeCode()) {
var reconcileKey = 'landscape.reconcile.pullFirst.v1.' + activeCode();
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
if (global.addEventListener && !state.started) {
global.addEventListener('online', function () { state.online = true; emit(); cycle('online'); });
global.addEventListener('offline', function () { state.online = false; emit(); });
global.addEventListener('focus', function () { cycle('focus'); });
if (typeof document !== 'undefined' && document.addEventListener) {
document.addEventListener('visibilitychange', function () {
if (!document.hidden) cycle('visible');
schedulePoll();
});
}
}
state.started = true;
emit();
if (cfg) {
ensureKeys().then(function () {
SYNC.migrateCode().then(function () {
setTimeout(function () { cycle('boot'); }, 600);
});
});
schedulePoll();
}
return SYNC;
};
SYNC.configureCloud = function () { return false; };
var startSweeperGlobal = null;
SYNC.configureRelay = function (relayUrl, code) {
var pinned = isE2eeSecret(code || '');
saveCfg({ mode: 'relay', relayUrl: relayUrl, code: code || '', e2eePinned: pinned });
if (code) savePair(code, relayUrl);
state.transport = 'relay';
state.phase = 'idle';
state.code = code || '';
state.e2ee = pinned;
state.quarantine = clearQ();
if (startSweeperGlobal) startSweeperGlobal();
emit();
return true;
};
SYNC.disable = function () {
saveCfg(null);
keysCache = null;
state.transport = 'off';
state.phase = 'off';
state.email = '';
state.code = '';
state.authCode = '';
state.e2ee = false;
state.quarantine = clearQ();
state.devices = [];
state.deviceCount = 0;
try { Store.setMeta({ e2eePinned: false, syncEnabled: false }); } catch (_) {}
stopStream();
clearTimeout(pollTimer);
emit();
};
SYNC.isE2ee = isE2eeActive;
SYNC.relayAuthCode = function () { return state.authCode || ''; };
SYNC.quarantineState = function () { return Object.assign({}, state.quarantine || clearQ()); };
SYNC.setPassphrase = function (p) { passphraseMem = String(p || ''); keysCache = null; };
SYNC.resumeFromQuarantine = function (action) {
if (isSyncBlocked()) {
tripQuarantine('sqlite_corrupt', Store.cursor(), '');
return Promise.resolve({ ok: false, error: 'sqlite_corrupt' });
}
var curQ = state.quarantine || {};
if (action === 'skip_one' && curQ.reason === 'e2ee_tamper_or_wrong_key' && curQ.seq > Store.cursor()) {
Store.setCursor(Number(curQ.seq));
}
state.quarantine = clearQ();
state.phase = cfg ? 'idle' : 'off';
state.lastError = '';
emit();
if (cfg && cfg.mode === 'relay') {
subscribeRelay();
schedulePoll();
return cycle('manual');
}
return Promise.resolve({ ok: true });
};
SYNC.encryptFile = function (buf, meta) {
return ensureKeys().then(function (k) { return k ? encryptFileBuffer(k, buf, meta) : null; });
};
SYNC.decryptFile = function (buf) {
return ensureKeys().then(function (k) { return k ? decryptFileBuffer(k, buf) : null; });
};
SYNC.pending = function () { refreshPending(); return state.pending; };
function noCloud() { return Promise.reject(new Error('Sync is not configured')); }
SYNC.signInWithPassword = noCloud;
SYNC.sendCode = noCloud;
SYNC.signInWithCode = noCloud;
SYNC.resetPassword = noCloud;
SYNC.changePassword = noCloud;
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
return generateE2eeSecret();
};
SYNC.isCurrentCode = function (code) {
var c = String(code || '').trim().toLowerCase();
return isE2eeSecret(c) || CODE_RE.test(c);
};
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
if (!base || !code || isE2eeSecret(code) || CODE_RE.test(code)) return Promise.resolve(code);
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
if (isE2eeSecret(activeCode()) || CODE_RE.test(activeCode())) return Promise.resolve(activeCode());
var base = String(cfg.relayUrl || '').replace(/\/+$/, '');
var old = activeCode();
return rekeyAt(base, old).then(function (next) {
if (!next || next === old) return old;
savePair(next, base);
saveCfg({ mode: 'relay', relayUrl: base, code: next, e2eePinned: isE2eeSecret(next) });
state.code = next;
try { Store.setMeta({ syncCode: next }); } catch (e) {}
emit();
return next;
});
};
SYNC.roomInfo = function () {
if (!cfg || cfg.mode !== 'relay' || !activeCode()) return Promise.resolve(null);
var base = String(cfg.relayUrl || '').replace(/\/+$/, '');
return ensureKeys().then(function (keys) {
var tok = keys ? keys.roomAuthCode : activeCode();
return fetch(base + '/api/sync/room?code=' + encodeURIComponent(tok))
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
});
};
function relayDeviceOp(op, deviceId, name) {
if (!cfg || cfg.mode !== 'relay' || !activeCode()) return Promise.reject(new Error('not paired'));
var base = String(cfg.relayUrl || '').replace(/\/+$/, '');
return ensureKeys().then(function (keys) {
var tok = keys ? keys.roomAuthCode : activeCode();
return fetch(base + '/api/sync/device', {
method: 'POST',
headers: { 'Content-Type': 'application/json' },
body: JSON.stringify({ code: tok, op: op, deviceId: deviceId, name: name })
}).then(function (r) { return r.json(); }).then(function (j) {
if (!j || !j.ok) throw new Error((j && j.error) || 'failed');
state.devices = j.devices || [];
if (op === 'remove') state.deviceCount = j.deviceCount || 0;
emit();
return j;
});
});
}
SYNC.removeDevice = function (deviceId) { return relayDeviceOp('remove', deviceId); };
SYNC.renameDevice = function (deviceId, name) { return relayDeviceOp('rename', deviceId, name); };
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
return (j && j.ok && (j.app === 'Vanir relay' || j.app === 'Landscape relay' || /relay$/i.test(String(j.app || ''))))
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
saveCfg({ mode: 'relay', relayUrl: found.base, code: code, e2eePinned: isE2eeSecret(code) });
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
return ensureKeys().then(function () {
subscribeRelay();
return relayTransport.signIn(code).then(function (info) {
var live = isE2eeSecret(code) ? code : ((info && info.code) || code);
Store.setMeta({ syncEnabled: true, syncCode: live, e2eePinned: isE2eeSecret(live) });
state.code = live;
emit();
Store.setCursor(0);
return cycle('stream-recovery');
}).then(function () {
schedulePoll();
return { ok: true, code: liveCode(), url: base, e2ee: isE2eeSecret(liveCode()) };
});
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
SYNC.upgradeToE2ee = function (passphrase) {
if (passphrase !== undefined) SYNC.setPassphrase(passphrase);
var base = SYNC.relayBase();
var fresh = generateE2eeSecret();
return SYNC.pair(fresh, base || undefined).then(function (r) {
return SYNC.pushAll().then(function () { return r; });
});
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
return globalThis.CALC || null;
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
function safeStorage() {
try {
return globalThis.localStorage || null;
} catch (_) {
return null;
}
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
Object.defineProperty(__exp, "safeStorage", { enumerable: true, get: () => safeStorage });
Object.defineProperty(__exp, "withRelayUrl", { enumerable: true, get: () => withRelayUrl });
});
__def("core/i18n.js", function(__req, __exp) {
const { getStore } = __req("core/env.js");
const DICT = {
en: {
app_name: 'Vanir',
app_tag: '',
nav_home: 'Home',
nav_today: 'Today',
nav_tasks: 'Tasks',
nav_timetable: 'Timetable',
nav_notes: 'Notes',
nav_study: 'Tools',
nav_settings: 'Settings',
nav_customize: 'Customize Sidebar',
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
overdue: 'Overdue',
cmd_placeholder: 'Jump to tasks, notes, subjects, or tools…',
cmd_empty: 'No matching results.',
cmd_hint: 'Type to search or press Esc to close',
quick_ph: 'Quick add: e.g. Phy ws3 tmw 40m !! #exam',
quick_todo: 'To-Do',
quick_hw: 'Homework',
task_empty: 'No open items in this view.',
task_defer: 'Tomorrow',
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
focus_btn: 'Focus',
focus_pause: 'Pause',
focus_resume: 'Resume',
focus_done: 'Done',
focus_logged: 'Logged {m}m & completed: {title}',
breath_inhale: 'Inhale slowly…',
breath_hold: 'Hold gently…',
breath_exhale: 'Exhale & begin',
breath_skip: 'Skip',
notes_to_galaxy: '3D Galaxy',
notes_to_list: 'Fast List',
study_hub_sub: 'Utilities for grades, math, focus, flashcards, and reference.',
set_theme: 'Theme',
set_glass: 'Glass Effect',
glass_auto: 'Auto',
glass_full: 'Full',
glass_lite: 'Lite',
glass_solid: 'Solid',
theme_auto: 'Auto',
theme_light: 'Light',
theme_dark: 'Dark',
theme_midnight: 'Midnight',
theme_oled: 'OLED Black',
density_comfortable: 'Comfortable',
density_compact: 'Compact',
set_sync: 'Sync & Backup',
set_pair_confirm_title: 'Connect Sync Room?',
set_pair_confirm_msg: 'Pair this device with room "{code}" on {host}? Local data will merge with this room.',
storage_full: 'Browser storage is full. Export a JSON backup to prevent data loss.',
storage_full_fix: 'Open Settings',
focus_finished: 'Focus session complete: {title}',
set_connect: 'Connect',
toast_saved: 'Saved.',
toast_deleted: 'Deleted.',
toast_restored: 'Restored.',
toast_error: 'Action failed — try again.',
dev_default_phone: 'Phone',
dev_default_tablet: 'Tablet',
dev_default_computer: 'Computer',
dev_default_device: 'Device',
alarm_title: 'Alarms',
alarm_time_label: 'Time',
home_sub: 'Capture homework, tasks, notes, alarms, or events from one input.',
home_ph: 'Add anything… (e.g. Phy ws3 tmw 30m, note: Lab notes, alarm 07:30)',
home_widgets_title: 'Widgets',
home_customize: 'Customize',
omni_homework: 'Homework',
omni_todo: 'Task',
omni_note: 'Note',
omni_alarm: 'Alarm',
omni_event: 'Event',
omni_next_step: 'Next ->',
omni_back: '<- Edit text',
omni_review_title: 'Step 2 · Review Tags',
omni_ai_local: 'Local Parser',
omni_save_focus: 'Save & Focus',
omni_save_open: 'Save & Open',
omni_step_hint: 'Enter saves now · Shift+Enter or Next reviews tags',
omni_tags_label: 'Tags',
omni_disambig_q: 'Do you mean "{phrase}" as duration for your {item}, or {mins}m later ({time})?',
omni_disambig_dur: '{mins}m duration',
omni_disambig_later: 'Later ({time})',
note_popout: 'Pop Out',
instant_btn_tip: 'Quick Note (Auto-saved)',
sw_update_ready: 'A new Vanir update is ready.',
sw_reload_now: 'Reload Now'
},
zh: {
app_name: 'Vanir',
app_tag: '',
nav_home: '首页',
nav_today: '今日',
nav_tasks: '任务',
nav_timetable: '课表',
nav_notes: '笔记',
nav_study: '工具',
nav_settings: '设置',
nav_customize: '自定义侧边栏',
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
overdue: '逾期',
cmd_placeholder: '跳转任务、笔记、学科或工具…',
cmd_empty: '没有找到匹配项。',
cmd_hint: '输入关键词搜索，或按 Esc 关闭',
quick_ph: '快速添加：例如 物理 卷3 明天 40m !! #考试',
quick_todo: '待办',
quick_hw: '作业',
task_empty: '当前视图无待处理项。',
task_defer: '明天',
task_new: '新建任务',
task_title_req: '请输入标题。',
title_label: '标题',
subject_label: '学科',
unfiled: '通用 / 未分类',
due_label: '截止日期',
est_label: '预计耗时（分钟）',
cat_label: '分类',
pri_label: '优先级',
cat_homework: '作业',
cat_test: '测验 / 考试',
cat_project: '项目',
cat_exam: '期中 / 期末',
pri_ui: '紧急且重要',
pri_i: '重要',
pri_u: '紧急',
pri_high: '高优先级',
pri_normal: '普通',
pri_low: '低优先级',
focus_btn: '专注',
focus_pause: '暂停',
focus_resume: '继续',
focus_done: '完成',
focus_logged: '已记录 {m} 分钟并完成：{title}',
breath_inhale: '缓慢吸气…',
breath_hold: '轻柔屏息…',
breath_exhale: '呼气并开始',
breath_skip: '跳过',
notes_to_galaxy: '3D 星系',
notes_to_list: '列表',
study_hub_sub: '常用学习工具合集。',
set_theme: '主题',
set_glass: '毛玻璃效果',
glass_auto: '自动',
glass_full: '完整',
glass_lite: '轻量',
glass_solid: '纯色',
theme_auto: '跟随系统',
theme_light: '浅色',
theme_dark: '深色',
theme_midnight: '星夜深蓝',
theme_oled: 'OLED 纯黑',
density_comfortable: '舒适',
density_compact: '紧凑',
set_sync: '同步与备份',
set_pair_confirm_title: '连接同步房间？',
set_pair_confirm_msg: '将本设备连接到 {host} 上的房间 “{code}”？本地数据将与房间合并。',
storage_full: '浏览器存储空间已满，请导出 JSON 备份以防数据丢失。',
storage_full_fix: '打开设置',
focus_finished: '专注结束：{title}',
set_connect: '连接',
toast_saved: '已保存。',
toast_deleted: '已删除。',
toast_restored: '已恢复。',
toast_error: '操作失败，请重试。',
dev_default_phone: '手机',
dev_default_tablet: '平板',
dev_default_computer: '电脑',
dev_default_device: '设备',
alarm_title: '闹钟提醒',
alarm_time_label: '时间',
home_sub: '快速记录作业、任务、笔记、闹钟或日程',
home_ph: '输入任意内容…（如 物理 卷3 明天 30m、笔记: 实验要点、闹钟 07:30）',
home_widgets_title: '小组件',
home_customize: '自定义',
omni_homework: '作业',
omni_todo: '任务',
omni_note: '笔记',
omni_alarm: '闹钟',
omni_event: '日程',
omni_next_step: '下一步 ->',
omni_back: '<- 编辑原文',
omni_review_title: '第二步 · 检查标签',
omni_ai_local: '本地解析',
omni_save_focus: '保存并专注',
omni_save_open: '保存并打开',
omni_step_hint: 'Enter 直接保存 · Shift+Enter 或“下一步”检查标签',
omni_tags_label: '标签',
omni_disambig_q: '“{phrase}”是指{item}的耗时，还是 {mins} 分钟后（{time}）？',
omni_disambig_dur: '耗时 {mins} 分钟',
omni_disambig_later: '{time} 提醒',
note_popout: '新窗口打开',
instant_btn_tip: '随手记（自动保存）',
sw_update_ready: 'Vanir 有新版本可用。',
sw_reload_now: '立即更新'
}
};
let currentLang = 'en';
function getLang() {
return currentLang;
}
function isZh() {
return currentLang === 'zh';
}
function initLang() {
try {
const saved = getStore()?.settings?.()?.lang;
if (saved === 'zh' || saved === 'en') {
currentLang = saved;
return currentLang;
}
const nav = String(globalThis.navigator?.language || '').toLowerCase();
currentLang = nav.startsWith('zh') ? 'zh' : 'en';
} catch {
currentLang = 'en';
}
return currentLang;
}
function setLang(lang, persist = true) {
currentLang = lang === 'zh' ? 'zh' : 'en';
if (globalThis.document?.documentElement) {
globalThis.document.documentElement.lang = currentLang === 'zh' ? 'zh-CN' : 'en';
}
if (persist) {
try {
const store = getStore();
if (store?.settings?.()?.lang !== currentLang) store?.setSettings?.({ lang: currentLang });
} catch (_) {}
}
return currentLang;
}
function t(key, vars = null) {
const dict = DICT[currentLang] || DICT.en;
let str = dict[key] !== undefined ? dict[key] : (DICT.en[key] !== undefined ? DICT.en[key] : key);
if (vars && typeof vars === 'object') {
Object.keys(vars).forEach((k) => {
str = str.replaceAll(`{${k}}`, String(vars[k]));
});
}
return str;
}
function installLegacyI18nBridge() {
globalThis.I18N = { t, getLang, setLang, isZh };
globalThis.T = t;
}
Object.defineProperty(__exp, "getLang", { enumerable: true, get: () => getLang });
Object.defineProperty(__exp, "isZh", { enumerable: true, get: () => isZh });
Object.defineProperty(__exp, "initLang", { enumerable: true, get: () => initLang });
Object.defineProperty(__exp, "setLang", { enumerable: true, get: () => setLang });
Object.defineProperty(__exp, "t", { enumerable: true, get: () => t });
Object.defineProperty(__exp, "installLegacyI18nBridge", { enumerable: true, get: () => installLegacyI18nBridge });
Object.defineProperty(__exp, "DICT", { enumerable: true, get: () => DICT });
});
__def("core/audio-stub.js", function(__req, __exp) {
function initAudioUnlock() { return globalThis.__VANIR_AUDIO__?.initAudioUnlock?.(); }
function playUiTick() { return globalThis.__VANIR_AUDIO__?.playUiTick?.() || false; }
function playSuccessChime() { return globalThis.__VANIR_AUDIO__?.playSuccessChime?.() || false; }
Object.defineProperty(__exp, "initAudioUnlock", { enumerable: true, get: () => initAudioUnlock });
Object.defineProperty(__exp, "playUiTick", { enumerable: true, get: () => playUiTick });
Object.defineProperty(__exp, "playSuccessChime", { enumerable: true, get: () => playSuccessChime });
});
__def("core/chunks.js", function(__req, __exp) {
function getChunks() {
if (!globalThis.__NOEMA_CHUNKS__) {
globalThis.__NOEMA_CHUNKS__ = {
core: null,
study: null,
nlp: null,
notes: null
};
}
return globalThis.__NOEMA_CHUNKS__;
}
function registerChunk(name, api) {
const reg = getChunks();
reg[name] = api;
return api;
}
function getChunk(name) {
return getChunks()[name] || null;
}
Object.defineProperty(__exp, "getChunks", { enumerable: true, get: () => getChunks });
Object.defineProperty(__exp, "registerChunk", { enumerable: true, get: () => registerChunk });
Object.defineProperty(__exp, "getChunk", { enumerable: true, get: () => getChunk });
});
__def("core/glass-tier-core.js", function(__req, __exp) {
const GLASS_TIERS = ['auto', 'full', 'lite', 'solid'];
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
Object.defineProperty(__exp, "isLegacyMacWkWebView", { enumerable: true, get: () => isLegacyMacWkWebView });
Object.defineProperty(__exp, "resolveGlassTier", { enumerable: true, get: () => resolveGlassTier });
Object.defineProperty(__exp, "applyGlassTier", { enumerable: true, get: () => applyGlassTier });
Object.defineProperty(__exp, "initGlassTierWatcher", { enumerable: true, get: () => initGlassTierWatcher });
Object.defineProperty(__exp, "GLASS_TIERS", { enumerable: true, get: () => GLASS_TIERS });
});
__def("core/loader.js", function(__req, __exp) {
const { getFolioHost, withRelayUrl } = __req("core/env.js");
const { getChunk } = __req("core/chunks.js");
const { clear, el } = __req("ui/dom.js");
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
function loadStylesheetOnce(key, relPath) {
if (states.has(key)) return states.get(key);
const p = new Promise((resolve) => {
try {
const doc = globalThis.document;
if (!doc?.head) { resolve(true); return; }
const existing = Array.from(doc.querySelectorAll?.('link[rel="stylesheet"]') || [])
.find((ln) => String(ln.getAttribute?.('href') || '').includes(relPath));
if (existing) { resolve(true); return; }
const ver = globalThis.APP_BUILD ? `?v=${encodeURIComponent(globalThis.APP_BUILD)}` : '';
const link = doc.createElement('link');
link.rel = 'stylesheet';
link.href = withRelayUrl(relPath + ver);
link.onload = () => resolve(true);
link.onerror = () => {
states.delete(key);
resolve(false);
};
doc.head.appendChild(link);
} catch (_) {
states.delete(key);
resolve(false);
}
});
states.set(key, p);
return p;
}
function isStudyLoaded() {
return Boolean(getChunk('study') || globalThis.__SP_V10_STUDY__);
}
function ensureStudyLoaded() {
loadStylesheetOnce('study-css', 'dist/study-tools.css');
return loadScriptOnce('study', 'dist/study.js', isStudyLoaded);
}
function ensurePaperCssLoaded() {
return loadStylesheetOnce('paper-css', 'dist/paper-mode.css');
}
function withStudy(fn) {
const s = getChunk('study');
return s ? Promise.resolve(fn(s)) : ensureStudyLoaded().then((ok) => (ok ? fn(getChunk('study')) : null));
}
function renderStudySlot(pickNode, ctx) {
const wrap = el('div', 'stack');
const mount = () => {
const s = getChunk('study');
const node = s ? pickNode(s) : null;
if (!node) return false;
clear(wrap);
wrap.appendChild(node);
return true;
};
if (!isStudyLoaded() || !mount()) {
wrap.appendChild(el('div', 'card empty', el('span', { text: 'Loading…' })));
ensureStudyLoaded().then((ok) => {
if (ok && !ctx?.scope?.signal?.aborted) mount();
});
}
return wrap;
}
function isNlpLoaded() {
return Boolean(getChunk('nlp') || globalThis.__LANDSCAPE_NLP__);
}
function ensureNlpLoaded() {
return loadScriptOnce('nlp', 'dist/nlp.js', isNlpLoaded);
}
function isNotesDeskLoaded() {
return Boolean(getChunk('notes') || globalThis.__LANDSCAPE_NOTES_DESK__);
}
function ensureNotesDeskLoaded() {
return Promise.all([
loadStylesheetOnce('notes_css', 'dist/notes-desk.css'),
loadScriptOnce('notes_js', 'dist/notes-desk.js', isNotesDeskLoaded)
]).then(([, ok]) => {
const desk = getChunk('notes') || globalThis.__LANDSCAPE_NOTES_DESK__;
if (ok && desk && !desk.getInstantState?.() && getChunk('core')) {
desk.init?.(getChunk('core'));
}
return Boolean(ok && desk);
});
}
function ensureFolioLoaded() {
return loadScriptOnce('folio', 'folio/folio-bundle.js', () => Boolean(getFolioHost()?.mount));
}
function scheduleIdlePreload() {
const idle = globalThis.requestIdleCallback || ((fn) => setTimeout(fn, 200));
setTimeout(() => {
idle(() => {
ensureStudyLoaded().then(() => ensureNlpLoaded());
});
}, 1200);
}
Object.defineProperty(__exp, "isStudyLoaded", { enumerable: true, get: () => isStudyLoaded });
Object.defineProperty(__exp, "ensureStudyLoaded", { enumerable: true, get: () => ensureStudyLoaded });
Object.defineProperty(__exp, "ensurePaperCssLoaded", { enumerable: true, get: () => ensurePaperCssLoaded });
Object.defineProperty(__exp, "withStudy", { enumerable: true, get: () => withStudy });
Object.defineProperty(__exp, "renderStudySlot", { enumerable: true, get: () => renderStudySlot });
Object.defineProperty(__exp, "isNlpLoaded", { enumerable: true, get: () => isNlpLoaded });
Object.defineProperty(__exp, "ensureNlpLoaded", { enumerable: true, get: () => ensureNlpLoaded });
Object.defineProperty(__exp, "isNotesDeskLoaded", { enumerable: true, get: () => isNotesDeskLoaded });
Object.defineProperty(__exp, "ensureNotesDeskLoaded", { enumerable: true, get: () => ensureNotesDeskLoaded });
Object.defineProperty(__exp, "ensureFolioLoaded", { enumerable: true, get: () => ensureFolioLoaded });
Object.defineProperty(__exp, "scheduleIdlePreload", { enumerable: true, get: () => scheduleIdlePreload });
});
__def("core/theme.js", function(__req, __exp) {
const { getStore } = __req("core/env.js");
const { applyGlassTier, initGlassTierWatcher } = __req("core/glass-tier-core.js");
const { ensurePaperCssLoaded } = __req("core/loader.js");
const GLASS_PRESET_IDS = ['clear', 'frosted', 'deep', 'prism', 'liquid'];
const GLASS_PRESETS = Object.fromEntries(
'clear:Clear:澄澈|frosted:Frosted:雾面|deep:Deep:深邃|prism:Prism:棱镜|liquid:Liquid:液态高反'
.split('|').map((s) => { const [id, en, zh] = s.split(':'); return [id, { id, en, zh }]; })
);
const THEME_MODES = ['auto', 'light', 'dark', 'midnight', 'oled'];
const THEMES = THEME_MODES;
const NAV_STYLES = ['float', 'rail'];
const STARFIELD_MODES = ['dense', 'subtle', 'off'];
const AMBIENT_GLOW_MODES = ['rich', 'balanced', 'minimal'];
const GUI_MODES = ['glass', 'paper'];
const GLOW_IDS = ['sidebar', 'progress', 'flux', 'tabs', 'columns', 'headings', 'hover'];
const ACCENT_PRESETS = (
'indigo:#5850ec:#7c5cff:Indigo:靛紫|cobalt:#2447f0:#6f4ff2:Cobalt:钴蓝|ocean:#0284c7:#2563eb:Ocean:海蓝|'
+ 'cyan:#0891b2:#0284c7:Cyan:青蓝|teal:#0d9488:#059669:Teal:松石|emerald:#059669:#10b981:Emerald:翠绿|'
+ 'lime:#4d7c0f:#16a34a:Forest:森绿|amber:#c2590a:#d97706:Amber:琥珀|gold:#b45309:#eab308:Gold:流金|'
+ 'coral:#e04f33:#f97316:Coral:珊瑚|crimson:#be123c:#e11d48:Crimson:绯红|rose:#d11f4c:#9333ea:Rose:玫红|'
+ 'magenta:#a21caf:#db2777:Magenta:品红|violet:#7c3aed:#4f46e5:Violet:紫罗兰|plum:#6d28d9:#9333ea:Nebula:星云紫|'
+ 'slate:#475569:#334155:Slate:岩灰'
).split('|').map((r) => { const [id, hex, hex2, en, zh] = r.split(':'); return { id, hex, hex2, en, zh }; });
const ACCENTS = ACCENT_PRESETS;
const kLs = (k) => `vanir.${k}.v1`;
const LS_THEME = kLs('theme'), LS_ACCENT = kLs('accent'), LS_CUSTOM_ACCENT = kLs('custom_accent'),
LS_STARFIELD = kLs('starfield'), LS_GLOW = kLs('ambient_glow'), LS_GLASS = kLs('glass_tier'),
LS_PRESET = kLs('glass_preset'), LS_NAV_STYLE = kLs('nav_style'), LS_DENSITY = kLs('density'), LS_VEIL = kLs('score_veil'), LS_GLOW_CFG = kLs('glow'), LS_GUI = kLs('gui');
let watcherBound = false;
function safeLs() {
try { return globalThis.localStorage || null; } catch { return null; }
}
function readEnumPref(storeKey, lsKey, list, fb, explicitKey, legacySeed) {
const st = getStore()?.settings?.();
const s = st?.[storeKey];
const c = safeLs()?.getItem(lsKey);
if (explicitKey) {
if (st?.[explicitKey] === true && list.includes(s)) return s;
if (list.includes(c)) return c;
if (s !== legacySeed && list.includes(s)) return s;
return fb;
}
if (list.includes(s)) return s;
return list.includes(c) ? c : fb;
}
function getThemePref() { return readEnumPref('theme', LS_THEME, THEME_MODES, 'light', 'vanirThemeExplicit', 'dark'); }
function normHex6(raw, fb = '#b4b6fd') {
const s = String(raw || '').trim().replace(/^#/, '');
const f = s.length === 3 ? s[0] + s[0] + s[1] + s[1] + s[2] + s[2] : s;
return /^[0-9a-f]{6}$/i.test(f) ? `#${f.toLowerCase()}` : fb;
}
function shiftHex(hex) {
const n = parseInt(hex.slice(1), 16);
const clamp = (v, lo) => Math.min(255, Math.max(lo, v));
return `#${((1 << 24) | (clamp(((n >> 16) & 255) + 28, 24) << 16) | (clamp(((n >> 8) & 255) - 10, 20) << 8) | clamp((n & 255) + 34, 36)).toString(16).slice(1)}`;
}
function getCustomAccentHex() {
const st = getStore()?.settings?.()?.customAccentHex || safeLs()?.getItem(LS_CUSTOM_ACCENT) || '';
return /^#[0-9a-f]{6}$/i.test(st) ? st.toLowerCase() : '#b4b6fd';
}
function getAccentPref() {
const valid = ['custom', ...ACCENT_PRESETS.map((a) => a.id)];
return readEnumPref('v10Accent', LS_ACCENT, valid, 'custom', 'vanirAccentExplicit', 'indigo');
}
function getStarfieldPref() { return readEnumPref('starfieldMode', LS_STARFIELD, STARFIELD_MODES, 'dense'); }
function getAmbientGlowPref() { return readEnumPref('ambientGlow', LS_GLOW, AMBIENT_GLOW_MODES, 'balanced'); }
function getGlassPref() { return readEnumPref('glassTier', LS_GLASS, ['auto', 'full', 'lite', 'solid'], 'auto'); }
function getGlassPresetPref() { return readEnumPref('glassPreset', LS_PRESET, GLASS_PRESET_IDS, 'clear'); }
function getNavStylePref() { return readEnumPref('navStyle', LS_NAV_STYLE, NAV_STYLES, 'float'); }
function getGuiModePref() { return readEnumPref('guiMode', LS_GUI, GUI_MODES, 'glass'); }
const normGlow = (r) => {
const s = r && typeof r === 'object' ? r : {};
const fx = {};
for (const k of GLOW_IDS) fx[k] = typeof s.fx?.[k] === 'boolean' ? s.fx[k] : (k === 'sidebar' || k === 'progress');
return {
fx,
intensity: ['subtle', 'normal', 'vivid'].includes(s.intensity) ? s.intensity : 'normal',
speed: ['slow', 'normal', 'fast'].includes(s.speed) ? s.speed : 'normal',
dir: ['ltr', 'rtl', 'alternate'].includes(s.dir) ? s.dir : 'ltr'
};
};
function getGlowPrefs() {
const st = getStore()?.settings?.()?.glow;
if (st && typeof st === 'object') return normGlow(st);
try { const raw = safeLs()?.getItem(LS_GLOW_CFG); if (raw) return normGlow(JSON.parse(raw)); } catch (_) {}
return normGlow(null);
}
function resolveEffectiveTheme(pref = getThemePref()) {
if (pref === 'light' || pref === 'dark' || pref === 'midnight' || pref === 'oled') return pref;
const isDark = typeof globalThis.matchMedia === 'function' && globalThis.matchMedia('(prefers-color-scheme: dark)').matches;
return isDark ? 'dark' : 'light';
}
function applyThemeAttributes(overrides = {}) {
const root = globalThis.document?.documentElement;
if (!root?.setAttribute) return;
const pref = overrides.theme || getThemePref();
const mode = resolveEffectiveTheme(pref);
const accentId = overrides.accent || getAccentPref();
const glassPref = overrides.glassTier || getGlassPref();
const presetId = overrides.glassPreset || getGlassPresetPref();
const navStyle = overrides.navStyle || getNavStylePref();
const starfield = overrides.starfield || getStarfieldPref();
const ambientGlow = overrides.ambientGlow || getAmbientGlowPref();
const guiMode = overrides.guiMode || getGuiModePref();
const glow = overrides.glow ? normGlow(overrides.glow) : getGlowPrefs();
const customHex = normHex6(overrides.customHex || getCustomAccentHex());
const accent = accentId === 'custom'
? { id: 'custom', hex: customHex, hex2: shiftHex(customHex) }
: (ACCENT_PRESETS.find((a) => a.id === accentId) || ACCENT_PRESETS[0]);
const glowScale = ambientGlow === 'minimal' ? 0.35 : (ambientGlow === 'balanced' ? 0.85 : 1.22);
root.setAttribute('data-theme', (mode === 'oled' || mode === 'midnight') ? 'dark' : mode);
root.setAttribute('data-oled', mode === 'oled' ? '1' : '0');
root.setAttribute('data-midnight', mode === 'midnight' ? '1' : '0');
root.setAttribute('data-theme-pref', pref);
root.setAttribute('data-accent', accent.id);
root.setAttribute('data-nav-style', navStyle);
root.setAttribute('data-glass-preset', presetId);
root.setAttribute('data-starfield', starfield);
root.setAttribute('data-ambient-glow', ambientGlow);
root.setAttribute('data-gui', guiMode);
if (guiMode === 'paper') ensurePaperCssLoaded();
root.setAttribute('data-glow-intensity', glow.intensity);
root.setAttribute('data-glow-speed', glow.speed);
root.setAttribute('data-glow-dir', glow.dir);
for (const k of GLOW_IDS) root.setAttribute(`data-glow-${k}`, glow.fx[k] ? '1' : '0');
root.style?.setProperty?.('--accent', accent.hex);
root.style?.setProperty?.('--accent-2', accent.hex2);
const fx = globalThis.__VANIR_GLASS_FX__;
const optics = fx?.applyOpticalTokens?.({
mode,
accentHex: accent.hex,
accent2Hex: accent.hex2,
presetId,
glassPref,
glowScale
});
const tier = optics?.tier || applyGlassTier(glassPref);
fx?.syncStarfield?.();
const metaTheme = globalThis.document?.querySelector?.('meta[name="theme-color"]');
if (metaTheme?.setAttribute) {
metaTheme.setAttribute('content', guiMode === 'paper'
? (mode === 'light' ? '#faf9f5' : '#1b1a18')
: (mode === 'oled' ? '#000000' : mode === 'midnight' ? '#060913' : mode === 'dark' ? '#101421' : '#dde5f1'));
}
const ls = safeLs();
if (ls) {
try {
ls.setItem(LS_THEME, pref);
ls.setItem(LS_ACCENT, accent.id);
if (accent.id === 'custom') ls.setItem(LS_CUSTOM_ACCENT, customHex);
ls.setItem(LS_STARFIELD, starfield);
ls.setItem(LS_GLOW, ambientGlow);
ls.setItem(LS_GLASS, glassPref);
ls.setItem(LS_PRESET, presetId);
ls.setItem(LS_NAV_STYLE, navStyle);
ls.setItem(LS_GUI, guiMode);
ls.setItem(LS_GLOW_CFG, JSON.stringify(glow));
} catch (_) {}
}
return { mode, pref, accent: accent.id, glassTier: tier, glassPreset: presetId, navStyle, starfield, ambientGlow, guiMode, glow };
}
function writeEnumPref(storeKey, ovKey, list, val, fb) {
const next = list.includes(val) ? val : fb;
try { getStore()?.setSettings?.({ [storeKey]: next }); } catch (_) {}
return applyThemeAttributes({ [ovKey]: next });
}
function setTheme(pref) {
const next = THEME_MODES.includes(pref) ? pref : 'light';
try { getStore()?.setSettings?.({ theme: next, vanirThemeExplicit: true }); } catch (_) {}
return applyThemeAttributes({ theme: next });
}
function setAccent(accentId, customHex) {
if (accentId === 'custom') {
const clean = normHex6(customHex || getCustomAccentHex());
try { safeLs()?.setItem(LS_CUSTOM_ACCENT, clean); } catch (_) {}
try { getStore()?.setSettings?.({ v10Accent: 'custom', customAccentHex: clean, vanirAccentExplicit: true }); } catch (_) {}
return applyThemeAttributes({ accent: 'custom', customHex: clean });
}
const valid = ACCENT_PRESETS.map((a) => a.id);
const next = valid.includes(accentId) ? accentId : 'indigo';
try { getStore()?.setSettings?.({ v10Accent: next, vanirAccentExplicit: true }); } catch (_) {}
return applyThemeAttributes({ accent: next });
}
function setCustomAccent(hex) { return setAccent('custom', hex); }
function setStarfieldPref(m) { return writeEnumPref('starfieldMode', 'starfield', STARFIELD_MODES, m, 'dense'); }
function setAmbientGlowPref(m) { return writeEnumPref('ambientGlow', 'ambientGlow', AMBIENT_GLOW_MODES, m, 'balanced'); }
function setGlassPref(p) { return writeEnumPref('glassTier', 'glassTier', ['auto', 'full', 'lite', 'solid'], p, 'auto'); }
function setGlassPreset(p) { return writeEnumPref('glassPreset', 'glassPreset', GLASS_PRESET_IDS, p, 'clear'); }
function setNavStyle(s) { return writeEnumPref('navStyle', 'navStyle', NAV_STYLES, s, 'float'); }
function setGuiModePref(m) { return writeEnumPref('guiMode', 'guiMode', GUI_MODES, m, 'glass'); }
function setGlowPrefs(patch) {
const cur = getGlowPrefs();
const next = normGlow({ ...cur, ...(patch || {}), fx: { ...cur.fx, ...(patch?.fx || {}) } });
try { safeLs()?.setItem(LS_GLOW_CFG, JSON.stringify(next)); } catch (_) {}
try { getStore()?.setSettings?.({ glow: next }); } catch (_) {}
return applyThemeAttributes({ glow: next });
}
function getDensityPref() {
const cached = safeLs()?.getItem(LS_DENSITY);
return cached === 'compact' ? 'compact' : 'comfortable';
}
function setDensity(pref) {
const next = pref === 'compact' ? 'compact' : 'comfortable';
try { safeLs()?.setItem(LS_DENSITY, next); } catch (_) {}
globalThis.document?.documentElement?.setAttribute?.('data-density', next);
return next;
}
function getScoreVeilPref() {
return safeLs()?.getItem(LS_VEIL) === '1';
}
function setScoreVeilPref(on) {
const v = Boolean(on);
try { safeLs()?.setItem(LS_VEIL, v ? '1' : '0'); } catch (_) {}
globalThis.document?.documentElement?.setAttribute?.('data-score-veil', v ? '1' : '0');
return v;
}
function getSilencePref() {
return safeLs()?.getItem('vanir.silence.v1') === '1';
}
function setSilencePref(on) {
const v = Boolean(on);
try { safeLs()?.setItem('vanir.silence.v1', v ? '1' : '0'); } catch (_) {}
return v;
}
const PIXEL_STYLES = [];
const getPixelPref = () => 'default';
const setPixel = () => applyThemeAttributes();
const getSeasonalPref = () => false;
const getSnowPref = () => false;
const setSeasonal = () => applyThemeAttributes();
const setSnow = () => applyThemeAttributes();
function initThemeWatcher() {
applyThemeAttributes();
initGlassTierWatcher(getGlassPref);
if (watcherBound) return;
watcherBound = true;
try {
if (typeof globalThis.matchMedia === 'function') {
const m = globalThis.matchMedia('(prefers-color-scheme: dark)');
m?.addEventListener?.('change', () => {
if (getThemePref() === 'auto') applyThemeAttributes();
});
}
} catch (_) {}
}
Object.defineProperty(__exp, "getThemePref", { enumerable: true, get: () => getThemePref });
Object.defineProperty(__exp, "getCustomAccentHex", { enumerable: true, get: () => getCustomAccentHex });
Object.defineProperty(__exp, "getAccentPref", { enumerable: true, get: () => getAccentPref });
Object.defineProperty(__exp, "getStarfieldPref", { enumerable: true, get: () => getStarfieldPref });
Object.defineProperty(__exp, "getAmbientGlowPref", { enumerable: true, get: () => getAmbientGlowPref });
Object.defineProperty(__exp, "getGlassPref", { enumerable: true, get: () => getGlassPref });
Object.defineProperty(__exp, "getGlassPresetPref", { enumerable: true, get: () => getGlassPresetPref });
Object.defineProperty(__exp, "getNavStylePref", { enumerable: true, get: () => getNavStylePref });
Object.defineProperty(__exp, "getGuiModePref", { enumerable: true, get: () => getGuiModePref });
Object.defineProperty(__exp, "getGlowPrefs", { enumerable: true, get: () => getGlowPrefs });
Object.defineProperty(__exp, "resolveEffectiveTheme", { enumerable: true, get: () => resolveEffectiveTheme });
Object.defineProperty(__exp, "applyThemeAttributes", { enumerable: true, get: () => applyThemeAttributes });
Object.defineProperty(__exp, "setTheme", { enumerable: true, get: () => setTheme });
Object.defineProperty(__exp, "setAccent", { enumerable: true, get: () => setAccent });
Object.defineProperty(__exp, "setCustomAccent", { enumerable: true, get: () => setCustomAccent });
Object.defineProperty(__exp, "setStarfieldPref", { enumerable: true, get: () => setStarfieldPref });
Object.defineProperty(__exp, "setAmbientGlowPref", { enumerable: true, get: () => setAmbientGlowPref });
Object.defineProperty(__exp, "setGlassPref", { enumerable: true, get: () => setGlassPref });
Object.defineProperty(__exp, "setGlassPreset", { enumerable: true, get: () => setGlassPreset });
Object.defineProperty(__exp, "setNavStyle", { enumerable: true, get: () => setNavStyle });
Object.defineProperty(__exp, "setGuiModePref", { enumerable: true, get: () => setGuiModePref });
Object.defineProperty(__exp, "setGlowPrefs", { enumerable: true, get: () => setGlowPrefs });
Object.defineProperty(__exp, "getDensityPref", { enumerable: true, get: () => getDensityPref });
Object.defineProperty(__exp, "setDensity", { enumerable: true, get: () => setDensity });
Object.defineProperty(__exp, "getScoreVeilPref", { enumerable: true, get: () => getScoreVeilPref });
Object.defineProperty(__exp, "setScoreVeilPref", { enumerable: true, get: () => setScoreVeilPref });
Object.defineProperty(__exp, "getSilencePref", { enumerable: true, get: () => getSilencePref });
Object.defineProperty(__exp, "setSilencePref", { enumerable: true, get: () => setSilencePref });
Object.defineProperty(__exp, "initThemeWatcher", { enumerable: true, get: () => initThemeWatcher });
Object.defineProperty(__exp, "GLASS_PRESET_IDS", { enumerable: true, get: () => GLASS_PRESET_IDS });
Object.defineProperty(__exp, "GLASS_PRESETS", { enumerable: true, get: () => GLASS_PRESETS });
Object.defineProperty(__exp, "THEME_MODES", { enumerable: true, get: () => THEME_MODES });
Object.defineProperty(__exp, "THEMES", { enumerable: true, get: () => THEMES });
Object.defineProperty(__exp, "NAV_STYLES", { enumerable: true, get: () => NAV_STYLES });
Object.defineProperty(__exp, "STARFIELD_MODES", { enumerable: true, get: () => STARFIELD_MODES });
Object.defineProperty(__exp, "AMBIENT_GLOW_MODES", { enumerable: true, get: () => AMBIENT_GLOW_MODES });
Object.defineProperty(__exp, "GUI_MODES", { enumerable: true, get: () => GUI_MODES });
Object.defineProperty(__exp, "ACCENT_PRESETS", { enumerable: true, get: () => ACCENT_PRESETS });
Object.defineProperty(__exp, "ACCENTS", { enumerable: true, get: () => ACCENTS });
Object.defineProperty(__exp, "PIXEL_STYLES", { enumerable: true, get: () => PIXEL_STYLES });
Object.defineProperty(__exp, "getPixelPref", { enumerable: true, get: () => getPixelPref });
Object.defineProperty(__exp, "setPixel", { enumerable: true, get: () => setPixel });
Object.defineProperty(__exp, "getSeasonalPref", { enumerable: true, get: () => getSeasonalPref });
Object.defineProperty(__exp, "getSnowPref", { enumerable: true, get: () => getSnowPref });
Object.defineProperty(__exp, "setSeasonal", { enumerable: true, get: () => setSeasonal });
Object.defineProperty(__exp, "setSnow", { enumerable: true, get: () => setSnow });
});
__def("core/widget-registry.js", function(__req, __exp) {
const { getStore } = __req("core/env.js");
const WIDGET_MANIFESTS = (
'home|core|home||home|Home|首页|1|0\n'
+ 'today|core|today||today|Today|今日|0|1\n'
+ 'tasks|core|tasks||tasks|Tasks|任务|0|1\n'
+ 'timetable|core|timetable||timetable|Timetable|课表|0|1\n'
+ 'notes|core|notes||notes|Notes|笔记|0|1\n'
+ 'study|core|study||study|Tools|工具|0|0\n'
+ 'tool_gpa|tool|study|records|chart|GPA Calculator|GPA 计算器|0|1\n'
+ 'tool_focus|tool|study|focus|clock|Focus Timer|专注计时|0|1\n'
+ 'tool_math|tool|study|math|calc|Math Lab|数学工具|0|1\n'
+ 'tool_recall|tool|study|recall|cards|Flashcards|闪卡复习|0|1\n'
+ 'tool_writing|tool|study|writing|pen|Writing|写作辅助|0|1\n'
+ 'tool_elements|tool|study|utilities:elements|grid|Periodic Table|元素周期表|0|1\n'
+ 'tool_formulas|tool|study|utilities:formulas|notes|Formulas|公式表|0|1\n'
+ 'tool_countdown|tool|study|utilities:countdown|calendar|Countdowns|倒计时|0|1\n'
+ 'tool_printhub|tool|study|utilities:printhub|notes|Print Hub|打印中心|0|0\n'
+ 'calendar|core|today|calendar|calendar|Calendar|日历|0|1\n'
+ 'finished|core|tasks|done|checkCircle|Finished|已完成|0|0\n'
+ 'tool_studylog|tool|study|focus|clock|Study Log|学习记录|0|1\n'
+ 'tool_mistakes|tool|study|utilities:mistakes|correction|Mistake Log|错题本|0|1\n'
+ 'tool_grades|tool|study|records|chart|Grades|成绩|0|1'
).split('\n').map((r) => {
const [id, kind, view, sub, icon, labelEn, labelZh, p, hw] = r.split('|');
return { id, kind, view, sub, icon, labelEn, labelZh, pinned: p === '1', homeWidget: hw === '1' };
});
const BY_ID = new Map(WIDGET_MANIFESTS.map((m) => [m.id, m]));
const DEFAULT_SIDEBAR_IDS = ['home', 'today', 'tasks', 'timetable', 'notes', 'study'];
const DEFAULT_HOME_WIDGET_IDS = ['today', 'tasks', 'timetable', 'notes', 'tool_gpa', 'tool_focus'];
function getManifest(id) {
return BY_ID.get(id) || null;
}
function getManifestLabel(manifest, zh) {
if (!manifest) return '';
return zh ? manifest.labelZh : manifest.labelEn;
}
function sanitizeIds(raw, fallback, ensurePinned = false) {
const arr = Array.isArray(raw) ? raw : fallback;
const seen = new Set();
const out = [];
for (const id of arr) {
if (BY_ID.has(id) && !seen.has(id)) {
seen.add(id);
out.push(id);
}
}
if (ensurePinned && !seen.has('home')) {
out.unshift('home');
}
return out;
}
function getSidebarModuleIds(store = getStore()) {
const raw = store?.settings?.()?.vanirSidebarModules;
return sanitizeIds(raw, DEFAULT_SIDEBAR_IDS, true);
}
function getSidebarModules(store) {
return getSidebarModuleIds(store).map((id) => BY_ID.get(id)).filter(Boolean);
}
function setSidebarModules(store, ids) {
const clean = sanitizeIds(ids, DEFAULT_SIDEBAR_IDS, true);
store?.setSettings?.({ vanirSidebarModules: clean });
return clean;
}
function toggleSidebarModule(store, id) {
const m = BY_ID.get(id);
if (!m || m.pinned) return getSidebarModuleIds(store);
const cur = getSidebarModuleIds(store);
const idx = cur.indexOf(id);
const next = idx >= 0 ? cur.filter((x) => x !== id) : [...cur, id];
return setSidebarModules(store, next);
}
function moveSidebarModule(store, id, dir) {
const cur = getSidebarModuleIds(store);
const idx = cur.indexOf(id);
if (idx < 0) return cur;
const target = idx + (dir < 0 ? -1 : 1);
if (target < 0 || target >= cur.length) return cur;
const next = cur.slice();
const tmp = next[idx];
next[idx] = next[target];
next[target] = tmp;
return setSidebarModules(store, next);
}
function getHomeWidgetIds(store) {
const raw = store?.settings?.()?.vanirHomeWidgets;
return sanitizeIds(raw, DEFAULT_HOME_WIDGET_IDS, false).filter((id) => BY_ID.get(id)?.homeWidget);
}
function getHomeWidgets(store) {
return getHomeWidgetIds(store).map((id) => BY_ID.get(id)).filter(Boolean);
}
function toggleHomeWidget(store, id) {
const m = BY_ID.get(id);
if (!m || !m.homeWidget) return getHomeWidgetIds(store);
const cur = getHomeWidgetIds(store);
const next = cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id];
store?.setSettings?.({ vanirHomeWidgets: next });
return next;
}
function resetWidgetLayout(store = getStore()) {
store?.setSettings?.({
vanirSidebarModules: DEFAULT_SIDEBAR_IDS.slice(),
vanirHomeWidgets: DEFAULT_HOME_WIDGET_IDS.slice()
});
return {
sidebar: DEFAULT_SIDEBAR_IDS.slice(),
home: DEFAULT_HOME_WIDGET_IDS.slice()
};
}
Object.defineProperty(__exp, "getManifest", { enumerable: true, get: () => getManifest });
Object.defineProperty(__exp, "getManifestLabel", { enumerable: true, get: () => getManifestLabel });
Object.defineProperty(__exp, "getSidebarModuleIds", { enumerable: true, get: () => getSidebarModuleIds });
Object.defineProperty(__exp, "getSidebarModules", { enumerable: true, get: () => getSidebarModules });
Object.defineProperty(__exp, "setSidebarModules", { enumerable: true, get: () => setSidebarModules });
Object.defineProperty(__exp, "toggleSidebarModule", { enumerable: true, get: () => toggleSidebarModule });
Object.defineProperty(__exp, "moveSidebarModule", { enumerable: true, get: () => moveSidebarModule });
Object.defineProperty(__exp, "getHomeWidgetIds", { enumerable: true, get: () => getHomeWidgetIds });
Object.defineProperty(__exp, "getHomeWidgets", { enumerable: true, get: () => getHomeWidgets });
Object.defineProperty(__exp, "toggleHomeWidget", { enumerable: true, get: () => toggleHomeWidget });
Object.defineProperty(__exp, "resetWidgetLayout", { enumerable: true, get: () => resetWidgetLayout });
Object.defineProperty(__exp, "WIDGET_MANIFESTS", { enumerable: true, get: () => WIDGET_MANIFESTS });
Object.defineProperty(__exp, "DEFAULT_SIDEBAR_IDS", { enumerable: true, get: () => DEFAULT_SIDEBAR_IDS });
Object.defineProperty(__exp, "DEFAULT_HOME_WIDGET_IDS", { enumerable: true, get: () => DEFAULT_HOME_WIDGET_IDS });
});
__def("ui/pixel-icons.js", function(__req, __exp) {
const { el } = __req("ui/dom.js");
const { icon } = __req("ui/icons.js");
const SVG_NS = 'http://www.w3.org/2000/svg';
function svgEl(tag, attrs = {}) {
const n = document.createElementNS(SVG_NS, tag);
Object.keys(attrs).forEach((k) => n.setAttribute(k, String(attrs[k])));
return n;
}
const NAME_MAP = Object.fromEntries(
'home:home today:today tasks:tasks timetable:timetable notes:notes study:study settings:settings alarm:clock alarmring:bell bell:bell notifbell:bell clock:clock focus:clock fire:flame flame:flame bolt:bolt hourglass:hourglass sparkle:sparkle confetti:sparkle quest:sparkle tag:tag popout:popout instantnote:sticky avataruser:user avatarmale:user avatarfemale:user decision:tasks village:grid star:check check:check preserve:check plus:plus search:search book:notes note:notes hw:tasks task:tasks event:calendar calendar:calendar play:play pause:pause snowflake:settings sliders:settings'
.split(' ').map((p) => p.split(':'))
);
const PIXEL_ICON_NAMES = Object.keys(NAME_MAP);
function createVanirMark(sizePx = 28) {
const svg = svgEl('svg', {
width: sizePx,
height: sizePx,
viewBox: '0 0 32 32',
fill: 'none',
'aria-hidden': 'true',
class: 'vanir-mark'
});
const defs = svgEl('defs');
const grad = svgEl('linearGradient', { id: 'vanirPrismG', x1: '0', y1: '0', x2: '32', y2: '32', gradientUnits: 'userSpaceOnUse' });
grad.appendChild(svgEl('stop', { offset: '0%', 'stop-color': 'var(--accent, #5850ec)' }));
grad.appendChild(svgEl('stop', { offset: '100%', 'stop-color': 'var(--accent-2, #7c5cff)' }));
defs.appendChild(grad);
svg.appendChild(defs);
svg.appendChild(svgEl('rect', { x: 2, y: 2, width: 28, height: 28, rx: 9, fill: 'url(#vanirPrismG)' }));
svg.appendChild(svgEl('path', {
d: 'M9.5 11.2L16 22.4L22.5 11.2',
stroke: '#ffffff',
'stroke-width': '2.6',
'stroke-linecap': 'round',
'stroke-linejoin': 'round'
}));
svg.appendChild(svgEl('path', {
d: 'M12.8 11.2L16 16.8L19.2 11.2',
stroke: 'rgba(255,255,255,0.55)',
'stroke-width': '1.6',
'stroke-linecap': 'round',
'stroke-linejoin': 'round'
}));
return svg;
}
const createPixelLandscapeMark = createVanirMark;
function createPixelIcon(name, size = 14) {
const mapped = NAME_MAP[String(name || '').toLowerCase()] || 'check';
const node = icon(mapped, Math.max(12, Number(size) || 14));
if (node) return node;
return el('span', { className: 'vanir-ico-fallback', 'aria-hidden': 'true' });
}
Object.defineProperty(__exp, "createVanirMark", { enumerable: true, get: () => createVanirMark });
Object.defineProperty(__exp, "createPixelIcon", { enumerable: true, get: () => createPixelIcon });
Object.defineProperty(__exp, "PIXEL_ICON_NAMES", { enumerable: true, get: () => PIXEL_ICON_NAMES });
Object.defineProperty(__exp, "createPixelLandscapeMark", { enumerable: true, get: () => createPixelLandscapeMark });
});
__def("ui/onboarding-shell.js", function(__req, __exp) {
const { withStudy } = __req("core/loader.js");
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
return withStudy((s) => s.maybeOnboard?.(opts) ?? false);
}
function startOnboardingLazy(opts = {}) {
return withStudy((s) => s.startOnboard?.(opts) ?? false);
}
Object.defineProperty(__exp, "maybeLaunchOnboardingLazy", { enumerable: true, get: () => maybeLaunchOnboardingLazy });
Object.defineProperty(__exp, "startOnboardingLazy", { enumerable: true, get: () => startOnboardingLazy });
});
__def("core/router.js", function(__req, __exp) {
const VALID_VIEWS = new Set(['home', 'today', 'tasks', 'timetable', 'notes', 'study', 'settings']);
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
if (head === 'valley') return { view: 'home', sub: '' };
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
home: new Set(['homework', 'todos', 'events', 'folio_note', 'plans', 'subjects', 'holidays', 'hwFiles', 'settings']),
today: new Set(['homework', 'todos', 'events', 'timetable', 'periods', 'subjects', 'studySessions', 'plans', 'flashcards', 'countdowns', 'folio_note', 'holidays', 'hwFiles', 'settings']),
tasks: new Set(['homework', 'todos', 'subjects', 'studySessions', 'plans', 'folio_note', 'hwFiles', 'settings']),
timetable: new Set(['timetable', 'periods', 'subjects', 'holidays', 'settings']),
notes: new Set(['notes', 'folio_note', 'folio_subject', 'folio_review', 'homework', 'todos', 'subjects', 'formulas', 'hwFiles', 'settings']),
study: new Set(['homework', 'studySessions', 'flashcards', 'vocab', 'mistakes', 'essays', 'formulas', 'habits', 'countdowns', 'attendance', 'reading', 'subjects', 'periods', 'timetable', 'holidays', 'settings']),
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
let lastUndo = null;
let undoKeyBound = false;
function ensureUndoKey() {
if (undoKeyBound || typeof globalThis.addEventListener !== 'function') return;
undoKeyBound = true;
globalThis.addEventListener('keydown', (e) => {
if (!lastUndo || (!e.metaKey && !e.ctrlKey) || e.shiftKey || e.key.toLowerCase() !== 'z') return;
const tag = String(e.target?.tagName || '').toLowerCase();
if (tag === 'input' || tag === 'textarea' || e.target?.isContentEditable) return;
e.preventDefault();
const fn = lastUndo;
lastUndo = null;
try { fn(); } catch (_) {}
});
}
function showToast(msg, kind = '', opts = {}) {
const root = document.getElementById('toastRoot');
if (!root || !msg) return;
ensureUndoKey();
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
let undoRef = null;
const dismiss = () => {
if (timer) clearTimeout(timer);
if (undoRef && lastUndo === undoRef) lastUndo = null;
if (toast.parentNode) toast.parentNode.removeChild(toast);
};
if (hasAction) {
undoRef = () => {
dismiss();
try { opts.onClick(); } catch (_) {}
};
if (/undo|撤销/i.test(String(opts.label))) lastUndo = undoRef;
const btn = el('button', {
type: 'button',
className: 'toast__action',
text: opts.label,
onClick: undoRef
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
try { opts.onClose?.(); } catch (_) {}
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
}, icon('close', 16))
);
const body = el('div', 'dlg__body');
if (typeof opts.body === 'string') {
body.appendChild(el('p', { text: opts.body }));
} else if (opts.body) {
body.appendChild(opts.body);
}
dlg.appendChild(head);
dlg.appendChild(body);
let isDirty = false;
let primaryBtnRef = null;
body.addEventListener('input', () => { isDirty = true; }, { signal: ac.signal });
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
if (act.kind === 'primary') primaryBtnRef = btn;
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
if (e.target !== backdrop) return;
if (isDirty && primaryBtnRef && !opts.allowDirtyBackdropClose) {
primaryBtnRef.classList?.remove?.('is-nudge');
void primaryBtnRef.offsetWidth;
primaryBtnRef.classList?.add?.('is-nudge');
return;
}
close();
}, { signal: ac.signal });
globalThis.addEventListener('keydown', (e) => {
const ch = root.children;
if (ch?.length && ch[ch.length - 1] !== backdrop) return;
if (e.key === 'Escape') {
e.preventDefault();
e.stopImmediatePropagation?.();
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
onClose: () => done(false),
actions: [
{ label: t('cancel') },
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
__def("ui/pixel-controls.js", function(__req, __exp) {
const { clear, el } = __req("ui/dom.js");
const { playUiTick } = __req("core/audio-stub.js");
const { getChunk } = __req("core/chunks.js");
const { ensureStudyLoaded } = __req("core/loader.js");
let initialized = false;
let tipEl = null;
let tipTimer = 0;
let tipTarget = null;
let menuEl = null;
let activeSel = null;
let menuOpts = [];
let activeIdx = -1;
let lastMouseEl = null;
let lastMouseAt = 0;
let typeBuf = '';
let typeResetTimer = 0;
const stopEvt = (e) => { e.preventDefault(); e.stopPropagation?.(); e.stopImmediatePropagation?.(); };
function fireEvt(target, type) {
if (!target?.dispatchEvent) return;
target.dispatchEvent(typeof Event === 'function' ? new Event(type, { bubbles: true }) : { type, bubbles: true });
}
function findTipHost(start) {
let cur = start;
while (cur && cur.nodeType === 1) {
if (cur.hasAttribute?.('data-tip') || cur.hasAttribute?.('title')) return cur;
cur = cur.parentNode;
}
return null;
}
function readTipText(host) {
if (!host) return '';
const nat = host.getAttribute?.('title');
if (nat !== null && nat !== undefined) {
host.removeAttribute('title');
if (String(nat).trim() && !host.hasAttribute('data-tip')) host.setAttribute('data-tip', String(nat).trim());
}
return String(host.getAttribute?.('data-tip') || '').trim();
}
function ensurePop(id, cls, role) {
let node = document.getElementById(id);
if (!node) {
node = el('div', { id, className: cls, role, 'data-testid': id, hidden: true });
document.body?.appendChild?.(node);
}
return node;
}
function hidePixelTooltip() {
if (tipTimer) { clearTimeout(tipTimer); tipTimer = 0; }
tipTarget = null;
if (tipEl) tipEl.hidden = true;
}
function placePop(pop, rect, minW = 0, gap = 6, center = false) {
const vw = globalThis.innerWidth || 1024;
const vh = globalThis.innerHeight || 768;
const pr = pop.getBoundingClientRect?.() || { width: 160, height: 120 };
const pw = Math.max(minW, Math.round(pr.width || 160));
const ph = Math.round(pr.height || 120);
let top = Math.round((rect?.bottom || 0) + gap);
let pos = 'bottom';
if (top + ph > vh - 8 && (rect?.top || 0) - ph - gap >= 8) {
top = Math.round((rect?.top || 0) - ph - gap);
pos = 'top';
} else {
top = Math.max(8, Math.min(vh - ph - 8, top));
}
const rawLeft = center ? (rect?.left || 0) + ((rect?.width || 0) - pw) * 0.5 : (rect?.left || 8);
const left = Math.max(8, Math.min(vw - pw - 8, Math.round(rawLeft)));
pop.style.left = `${left}px`;
pop.style.top = `${top}px`;
pop.setAttribute?.('data-pos', pos);
const anchorX = Math.round((rect?.left || 0) + (rect?.width || 0) * 0.5 - left);
pop.style.transformOrigin = `${Math.max(0, Math.min(pw, anchorX))}px ${pos === 'top' ? '100%' : '0'}`;
}
function showTooltipFor(host) {
const text = readTipText(host);
if (!text) return hidePixelTooltip();
tipEl = ensurePop('px-tooltip', 'px-tip', 'tooltip');
tipTarget = host;
tipEl.textContent = text;
tipEl.hidden = false;
placePop(tipEl, host.getBoundingClientRect?.(), 0, 6, true);
}
const isCustomSelect = (n) => Boolean(n && n.tagName === 'SELECT' && !n.multiple && (!n.size || Number(n.size) <= 1) && !n.disabled);
function isCustomPickerInput(n) {
if (!n || n.tagName !== 'INPUT' || n.disabled || n.readOnly) return '';
const tp = String(n.getAttribute?.('type') || n.type || '').toLowerCase();
return tp === 'date' || tp === 'time' ? tp : '';
}
function listSelectItems(sel) {
const items = [];
const walk = (parent) => {
for (const ch of Array.from(parent?.children || [])) {
if (ch.tagName === 'OPTGROUP') {
const lbl = ch.getAttribute?.('label') || ch.label || '';
if (lbl) items.push({ kind: 'group', label: lbl });
walk(ch);
} else if (ch.tagName === 'OPTION') {
const attrVal = ch.getAttribute?.('value');
const val = ch.value ? String(ch.value) : (attrVal !== null && attrVal !== undefined ? String(attrVal) : String(ch.textContent ?? ''));
items.push({ kind: 'opt', value: val, label: String(ch.textContent || val), disabled: Boolean(ch.disabled) });
}
}
};
walk(sel);
return items;
}
function setActiveOption(idx) {
if (!menuOpts.length) return;
activeIdx = Math.max(0, Math.min(menuOpts.length - 1, idx));
menuOpts.forEach((e, i) => e.btn.classList.toggle('is-active', i === activeIdx));
menuOpts[activeIdx]?.btn?.scrollIntoView?.({ block: 'nearest' });
}
function closeSelectMenu(restoreFocus = false) {
if (!menuEl || menuEl.hidden) return;
const prev = activeSel;
menuEl.hidden = true;
clear(menuEl);
menuOpts = [];
activeIdx = -1;
activeSel = null;
if (restoreFocus && prev && prev.isConnected !== false) {
try { prev.focus({ preventScroll: true }); } catch (_) {}
}
}
function commitSelectOption(idx) {
const entry = menuOpts[idx];
const sel = activeSel;
if (!entry || entry.disabled || !sel) return;
const changed = String(sel.value) !== String(entry.value);
sel.value = entry.value;
closeSelectMenu(true);
if (changed) {
fireEvt(sel, 'input');
fireEvt(sel, 'change');
}
playUiTick();
}
function openPixelSelectMenu(sel) {
if (!isCustomSelect(sel)) return false;
getChunk('study')?.closePixelPickers?.();
hidePixelTooltip();
if (activeSel === sel && menuEl && !menuEl.hidden) {
closeSelectMenu(false);
return false;
}
menuEl = ensurePop('px-select-menu', 'px-menu', 'listbox');
clear(menuEl);
menuOpts = [];
activeSel = sel;
const curVal = String(sel.value ?? '');
let selIndex = -1;
for (const item of listSelectItems(sel)) {
if (item.kind === 'group') {
menuEl.appendChild(el('div', { className: 'px-menu__group', text: item.label }));
continue;
}
const idx = menuOpts.length;
const isSel = curVal === item.value && selIndex < 0;
if (isSel) selIndex = idx;
const btn = el('button', {
type: 'button',
role: 'option',
className: `px-menu__opt${isSel ? ' is-selected is-active' : ''}`,
'aria-selected': String(isSel),
'data-value': item.value,
disabled: item.disabled,
onMousedown: (e) => { e.preventDefault(); },
onClick: (e) => { e.preventDefault(); e.stopPropagation(); commitSelectOption(idx); }
}, el('span', { className: 'px-menu__mark', 'aria-hidden': 'true', text: '\u2713' }), el('span', { className: 'px-menu__label', text: item.label }));
menuOpts.push({ value: item.value, label: item.label, disabled: item.disabled, btn });
menuEl.appendChild(btn);
}
if (!menuOpts.length) { closeSelectMenu(false); return false; }
setActiveOption(selIndex >= 0 ? selIndex : Math.max(0, menuOpts.findIndex((o) => !o.disabled)));
const rect = sel.getBoundingClientRect?.() || { left: 16, top: 64, bottom: 100, width: 140 };
const minW = Math.max(152, Math.round(rect.width || 152));
menuEl.style.minWidth = `${minW}px`;
menuEl.hidden = false;
placePop(menuEl, rect, minW, 6, false);
menuEl.style.animation = 'none';
void menuEl.offsetWidth;
menuEl.style.animation = '';
menuOpts[activeIdx]?.btn?.scrollIntoView?.({ block: 'nearest' });
return true;
}
function openPickerLazy(inp, kind) {
closeSelectMenu(false);
hidePixelTooltip();
const call = (st) => (kind === 'time' ? st?.openPixelTimePicker : st?.openPixelDatePicker)?.(inp);
const st = getChunk('study');
if (st?.openPixelDatePicker || st?.openPixelTimePicker) return call(st);
ensureStudyLoaded().then((ok) => { if (ok && inp.isConnected !== false) call(getChunk('study')); });
}
function isPixelPopoverOpen() {
return Boolean((menuEl && !menuEl.hidden) || getChunk('study')?.isPixelPickerOpen?.());
}
function closePixelPopovers() {
hidePixelTooltip();
closeSelectMenu(false);
getChunk('study')?.closePixelPickers?.();
}
function initPixelControls() {
if (initialized || typeof document === 'undefined') return;
initialized = true;
document.addEventListener('pointerover', (e) => {
const host = findTipHost(e.target);
if (!host) return hidePixelTooltip();
if (tipTarget === host && tipEl && !tipEl.hidden) return;
if (tipTimer) clearTimeout(tipTimer);
tipTimer = setTimeout(() => { tipTimer = 0; if (host.isConnected !== false) showTooltipFor(host); }, 150);
});
document.addEventListener('pointerout', (e) => {
if (tipTarget && findTipHost(e.relatedTarget) !== tipTarget) hidePixelTooltip();
});
document.addEventListener('focusin', (e) => {
const host = findTipHost(e.target);
let vis = false;
try { vis = Boolean(host?.matches?.(':focus-visible')); } catch (_) {}
if (host && vis && readTipText(host)) showTooltipFor(host);
});
document.addEventListener('focusout', hidePixelTooltip);
const handleControlActivate = (target, fromClick, e) => {
const selOk = isCustomSelect(target);
const pickKind = selOk ? '' : isCustomPickerInput(target);
if (!selOk && !pickKind) return;
e.preventDefault();
if (fromClick) {
const dup = lastMouseEl === target && (Date.now() - lastMouseAt) < 320;
lastMouseEl = null;
if (dup) return;
} else {
try { target.focus?.({ preventScroll: true }); } catch (_) {}
lastMouseEl = target;
lastMouseAt = Date.now();
}
if (selOk) openPixelSelectMenu(target);
else openPickerLazy(target, pickKind);
};
document.addEventListener('mousedown', (e) => {
hidePixelTooltip();
if (e.button && e.button !== 0) return;
if (menuEl && !menuEl.hidden && !menuEl.contains?.(e.target) && e.target !== activeSel) closeSelectMenu(false);
handleControlActivate(e.target, false, e);
}, true);
document.addEventListener('click', (e) => handleControlActivate(e.target, true, e), true);
globalThis.addEventListener?.('keydown', (e) => {
if (menuEl && !menuEl.hidden) {
if (e.key === 'Escape') { stopEvt(e); return closeSelectMenu(true); }
if (e.key === 'Tab') return closeSelectMenu(false);
if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Home' || e.key === 'End') {
stopEvt(e);
const step = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0;
let next = e.key === 'Home' ? 0 : e.key === 'End' ? menuOpts.length - 1 : activeIdx + step;
for (let k = 0; k < menuOpts.length; k++) {
const i = (next + menuOpts.length) % menuOpts.length;
if (!menuOpts[i].disabled) { setActiveOption(i); break; }
next += step || 1;
}
return;
}
if (e.key === 'Enter' || e.key === ' ') {
stopEvt(e);
return commitSelectOption(activeIdx);
}
if (e.key?.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
typeBuf += e.key.toLowerCase();
if (typeResetTimer) clearTimeout(typeResetTimer);
typeResetTimer = setTimeout(() => { typeBuf = ''; }, 550);
const hit = menuOpts.findIndex((o) => !o.disabled && o.label.trim().toLowerCase().startsWith(typeBuf));
if (hit >= 0) setActiveOption(hit);
return;
}
}
const ae = document.activeElement;
if (isCustomSelect(ae) && (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
stopEvt(e);
openPixelSelectMenu(ae);
return;
}
const aePick = isCustomPickerInput(ae);
if (aePick && (e.key === ' ' || e.key === 'ArrowDown' || e.key === 'F4')) {
stopEvt(e);
openPickerLazy(ae, aePick);
}
}, true);
document.addEventListener('scroll', (e) => {
hidePixelTooltip();
if (menuEl && !menuEl.hidden && !menuEl.contains?.(e.target)) closeSelectMenu(false);
}, true);
globalThis.addEventListener?.('resize', closePixelPopovers);
globalThis.addEventListener?.('blur', closePixelPopovers);
}
Object.defineProperty(__exp, "hidePixelTooltip", { enumerable: true, get: () => hidePixelTooltip });
Object.defineProperty(__exp, "openPixelSelectMenu", { enumerable: true, get: () => openPixelSelectMenu });
Object.defineProperty(__exp, "isPixelPopoverOpen", { enumerable: true, get: () => isPixelPopoverOpen });
Object.defineProperty(__exp, "closePixelPopovers", { enumerable: true, get: () => closePixelPopovers });
Object.defineProperty(__exp, "initPixelControls", { enumerable: true, get: () => initPixelControls });
});
__def("core/parser.js", function(__req, __exp) {
const { getStore, getU } = __req("core/env.js");
const { getChunk } = __req("core/chunks.js");
const { isZh } = __req("core/i18n.js");
const HW_PRIORITIES = ['ui', 'i', 'u', 'normal', 'low'];
const TODO_PRIORITIES = ['high', 'normal', 'low'];
const CATEGORIES = ['homework', 'correction', 'test', 'project', 'exam'];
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
const CAT_LABELS_EN = { homework: 'Homework', correction: 'Correction', test: 'Quiz / Test', project: 'Project', exam: 'Midterm / Final' };
const CAT_LABELS_ZH = { homework: '作业', correction: '订正', test: '测验', project: '项目', exam: '期中/期末' };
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
correction: 'correction', corrections: 'correction', correct: 'correction', corr: 'correction',
hw: 'homework', homework: 'homework', reading: 'homework', read: 'homework', lab: 'homework', worksheet: 'homework',
'考试': 'exam', '大考': 'exam', '测验': 'test', '小测': 'test', '项目': 'project', '论文': 'project',
'订正': 'correction', '改错': 'correction', '纠错': 'correction',
'作业': 'homework', '实验': 'homework', '阅读': 'homework'
};
const catMatch = strip(/(?:^|\s)#(exam|test|quiz|project|proj|essay|corrections?|correct|corr|hw|homework|reading|read|lab|worksheet|考试|大考|测验|小测|项目|论文|订正|改错|纠错|作业|实验|阅读)(?=\s|$)/i);
if (catMatch) {
category = catMap[catMatch[1].toLowerCase()] || 'homework';
badges.push({ kind: 'category', value: category, label: catLabel(category, zh) });
}
if (!category && /\b(?:corrections?|correcting\s+works?|correct\s+works?)\b|订正|改错|纠错/i.test(raw)) {
category = 'correction';
badges.push({ kind: 'category', value: 'correction', label: catLabel('correction', zh) });
}
const nlp = getChunk('nlp') || globalThis.__LANDSCAPE_NLP__;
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
function clockToMin(hhmm) {
const m = /^(\d{1,2}):(\d{2})$/.exec(String(hhmm || '').trim());
if (!m) return -1;
return Number(m[1]) * 60 + Number(m[2]);
}
function likelySubject(store, now = new Date()) {
try {
if (!store?.lessonsFor) return null;
const u = globalThis.U;
const dayKey = u?.today ? u.today() : now.toISOString().slice(0, 10);
const lessons = store.lessonsFor(dayKey) || [];
if (!lessons.length) return null;
const nowMin = now.getHours() * 60 + now.getMinutes();
for (const l of lessons) {
if (!l.subjectId) continue;
const st = clockToMin(l.start);
const en = clockToMin(l.end);
if (st >= 0 && en >= 0 && nowMin >= st && nowMin <= en) {
return { subjectId: l.subjectId, reason: 'in_class', start: l.start, end: l.end };
}
if (en >= 0 && nowMin > en && nowMin - en <= 35) {
return { subjectId: l.subjectId, reason: 'recent', start: l.start, end: l.end };
}
}
const first = lessons.find((l) => l.subjectId);
if (first) return { subjectId: first.subjectId, reason: 'today', start: first.start || '', end: first.end || '' };
} catch (_) {}
return null;
}
function suggestNextClassDueDate(store, subjectId, uOverride = null) {
try {
const u = uOverride || globalThis.U;
if (!store?.lessonsFor || !subjectId || !u?.addDays || !u?.today) return '';
const today = u.today();
for (let i = 1; i <= 21; i++) {
const day = u.addDays(today, i);
const lessons = store.lessonsFor(day) || [];
if (lessons.some((l) => l && l.subjectId === subjectId)) {
return day;
}
}
} catch (_) {}
return '';
}
Object.defineProperty(__exp, "normalizePriority", { enumerable: true, get: () => normalizePriority });
Object.defineProperty(__exp, "catLabel", { enumerable: true, get: () => catLabel });
Object.defineProperty(__exp, "guessSubjectId", { enumerable: true, get: () => guessSubjectId });
Object.defineProperty(__exp, "parseQuickLine", { enumerable: true, get: () => parseQuickLine });
Object.defineProperty(__exp, "likelySubject", { enumerable: true, get: () => likelySubject });
Object.defineProperty(__exp, "suggestNextClassDueDate", { enumerable: true, get: () => suggestNextClassDueDate });
Object.defineProperty(__exp, "HW_PRIORITIES", { enumerable: true, get: () => HW_PRIORITIES });
Object.defineProperty(__exp, "TODO_PRIORITIES", { enumerable: true, get: () => TODO_PRIORITIES });
Object.defineProperty(__exp, "CATEGORIES", { enumerable: true, get: () => CATEGORIES });
});
__def("ui/alarm-stub.js", function(__req, __exp) {
const { el } = __req("ui/dom.js");
const { createPixelIcon } = __req("ui/pixel-icons.js");
const { isZh, t } = __req("core/i18n.js");
const { getStore } = __req("core/env.js");
const { getChunk } = __req("core/chunks.js");
const { ensureStudyLoaded, withStudy } = __req("core/loader.js");
const { initAudioUnlock } = __req("core/audio-stub.js");
let pollTimer = 0;
let storeUnsub = null;
function formatCountdownBadge(alarm, study, now = new Date()) {
if (!alarm) return '';
const mins = Math.max(0, Math.round(((alarm.triggerAt || 0) - now.getTime()) / 60000));
const todayKey = study?.formatDayKeyLocal?.(now) || '';
if (alarm.dayKey && todayKey && alarm.dayKey !== todayKey) return isZh() ? '明日' : 'Tmrw';
if (mins <= 1) return isZh() ? '即将' : 'Now';
if (mins < 60) return `${mins}m`;
const h = Math.floor(mins / 60);
const m = mins % 60;
return m ? `${h}h${m}m` : `${h}h`;
}
function openAlarmPanelLazy() {
initAudioUnlock();
return withStudy((s) => Boolean(s.openAlarmPanel?.()));
}
function showRingingAlarmLazy(alarm, options = {}) {
return withStudy((s) => s.showRingingAlarm?.(alarm, options) || null);
}
function openNotificationCenterLazy(navigate) {
initAudioUnlock();
return withStudy((s) => Boolean(s.toggleNotificationCenter?.(navigate)));
}
function updateNotifBadge() {
const btn = globalThis.document?.getElementById('notif-btn');
if (!btn) return;
const badge = btn.querySelector('[data-testid="notif-badge"]');
if (!badge) return;
const count = getChunk('study')?.getUnreadNotificationCount?.() || 0;
badge.hidden = count <= 0;
badge.textContent = count > 9 ? '9+' : (count > 0 ? String(count) : '');
btn.classList.toggle('is-armed', count > 0);
}
function createTopbarNotifButton(navigate) {
const count = getChunk('study')?.getUnreadNotificationCount?.() || 0;
const badge = el('span', {
className: 'notif-badge mono',
'data-testid': 'notif-badge',
hidden: count <= 0,
text: count > 9 ? '9+' : (count > 0 ? String(count) : '')
});
return el('button', {
type: 'button',
id: 'notif-btn',
'data-testid': 'notif-center-btn',
className: `iconbtn notif-topbtn${count > 0 ? ' is-armed' : ''}`,
'aria-label': isZh() ? '通知中心' : 'Notifications',
title: isZh() ? '通知中心' : 'Notification Center',
onClick: () => openNotificationCenterLazy(navigate)
}, createPixelIcon('notifBell', 16), badge);
}
function updateAlarmBadge() {
const study = getChunk('study');
const now = new Date();
study?.syncOverdueNotifications?.(now);
updateNotifBadge();
const btn = globalThis.document?.getElementById('alarm-btn');
if (!btn) return;
const badge = btn.querySelector('[data-testid="alarm-badge"]');
const next = study?.getNextUpcomingAlarm?.(now) || null;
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
badge.textContent = showQuick ? formatCountdownBadge(next, study, now) : '';
btn.classList.toggle('is-alarm-hot', next.minsUntil <= 30);
btn.setAttribute('data-tip', `${next.time} · ${next.shortTitle || next.title}`);
}
function createTopbarAlarmButton() {
const study = getChunk('study');
const now = new Date();
const badge = el('span', { className: 'alarm-badge mono', 'data-testid': 'alarm-badge', hidden: true });
const next = study?.getNextUpcomingAlarm?.(now) || null;
const hot = Boolean(next && next.minsUntil <= 30);
if (next) {
const showQuick = next.minsUntil <= 90 || next.category === 'icta_eve' || next.category === 'icta_day';
if (showQuick) {
badge.hidden = false;
badge.textContent = formatCountdownBadge(next, study, now);
}
}
return el('button', {
type: 'button',
id: 'alarm-btn',
'data-testid': 'alarm-btn',
className: `iconbtn alarm-topbtn${hot ? ' is-alarm-hot is-armed' : ''}`,
'aria-label': t('alarm_title'),
title: next ? `${next.time} · ${next.shortTitle || next.title}` : t('alarm_title'),
onClick: () => openAlarmPanelLazy()
}, createPixelIcon('alarm', 12), badge);
}
function initAlarmEngine() {
destroyAlarmEngine();
initAudioUnlock();
const tick = () => {
updateAlarmBadge();
const due = getChunk('study')?.checkDueAlarms?.(new Date()) || [];
if (due.length) {
showRingingAlarmLazy(due[0]);
}
};
tick();
withStudy(() => tick());
if (typeof globalThis.setInterval === 'function') {
pollTimer = setInterval(tick, 15000);
}
const stRef = getStore();
if (typeof stRef?.on === 'function') {
storeUnsub = stRef.on(() => updateAlarmBadge());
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
try {
getChunk('study')?.closeRingingAlarm?.();
} catch (_) {}
}
Object.defineProperty(__exp, "openAlarmPanelLazy", { enumerable: true, get: () => openAlarmPanelLazy });
Object.defineProperty(__exp, "showRingingAlarmLazy", { enumerable: true, get: () => showRingingAlarmLazy });
Object.defineProperty(__exp, "openNotificationCenterLazy", { enumerable: true, get: () => openNotificationCenterLazy });
Object.defineProperty(__exp, "updateNotifBadge", { enumerable: true, get: () => updateNotifBadge });
Object.defineProperty(__exp, "createTopbarNotifButton", { enumerable: true, get: () => createTopbarNotifButton });
Object.defineProperty(__exp, "updateAlarmBadge", { enumerable: true, get: () => updateAlarmBadge });
Object.defineProperty(__exp, "createTopbarAlarmButton", { enumerable: true, get: () => createTopbarAlarmButton });
Object.defineProperty(__exp, "initAlarmEngine", { enumerable: true, get: () => initAlarmEngine });
Object.defineProperty(__exp, "destroyAlarmEngine", { enumerable: true, get: () => destroyAlarmEngine });
});
__def("core/tasks.js", function(__req, __exp) {
const { getStore, getSync, getU } = __req("core/env.js");
const { normalizePriority } = __req("core/parser.js");
function resolveHolidaySafeDueDate(dueDate, opts = {}) {
if (typeof globalThis.__VANIR_HOLIDAY_SAFE__ === 'function') {
return globalThis.__VANIR_HOLIDAY_SAFE__(dueDate, opts);
}
const store = opts.store || getStore();
const u = opts.u || getU();
if (!dueDate || !store?.all || !u?.isValidDateKey?.(dueDate)) return { dueDate: dueDate || '', shifted: false };
const hols = (store.all('holidays') || []).filter((h) => h && !h._del && h.autoShift !== false && (h.start || h.date));
const hit = hols.find((h) => {
const s = String(h.start || h.date || '').slice(0, 10);
return s && dueDate >= s && dueDate <= String(h.end || s).slice(0, 10);
});
if (!hit) return { dueDate, shifted: false };
const inHolOrWknd = (d) => hols.some((h) => {
const s = String(h.start || h.date || '').slice(0, 10);
return s && d >= s && d <= String(h.end || s).slice(0, 10);
}) || (hit.skipWeekends !== false && [0, 6].includes(u.dayIndex?.(d)));
let cand = u.addDays(String(hit.end || hit.start || dueDate).slice(0, 10), 1);
for (let i = 0; i < 90 && inHolOrWknd(cand); i++) cand = u.addDays(cand, 1);
return { dueDate: cand, shifted: cand !== dueDate };
}
function getUnifiedTasks(filter = {}, deps = {}) {
const store = deps.store || getStore();
if (!store) return [];
if (typeof store.unifiedTasks === 'function') {
return store.unifiedTasks(filter);
}
return [];
}
function invalidateAdaptivePlans(storeOverride, triggerSync = true) {
const store = storeOverride || getStore();
if (store?.all && store?.remove) {
for (const p of store.all('plans') || []) {
if (p && !p._del && p.autoAdaptive) store.remove('plans', p.id);
}
}
if (triggerSync) getSync()?.now?.();
}
function setTaskDone(task, done, deps = {}) {
const store = deps.store || getStore();
if (!store || !task) return () => {};
const isTodo = task.kind === 'todo';
const col = isTodo ? 'todos' : 'homework';
const live = store.get?.(col, task.id) || task.raw || {};
const prev = isTodo
? { done: Boolean(live.done), status: live.status || 'todo', inProgress: Boolean(live.inProgress), completedAt: live.completedAt || '' }
: { status: live.status || 'todo', inProgress: Boolean(live.inProgress), completedAt: live.completedAt || '' };
const next = {
...(isTodo ? { done: Boolean(done) } : {}),
status: done ? 'done' : 'todo',
inProgress: false,
completedAt: done ? new Date().toISOString() : ''
};
store.patch(col, task.id, next);
invalidateAdaptivePlans(store);
return () => {
store.patch(col, task.id, prev);
invalidateAdaptivePlans(store);
};
}
function deferTask(task, targetDay, deps = {}) {
const store = deps.store || getStore();
const u = deps.u || getU();
const col = task.kind === 'todo' ? 'todos' : 'homework';
const prevDue = task.raw?.dueDate || '';
const prevShifted = task.raw?.holidayShiftedFrom || '';
const safe = resolveHolidaySafeDueDate(targetDay, {
store,
u,
estMinutes: task.estMinutes || 30,
excludeKey: `${col}:${task.id}`
});
store.patch(col, task.id, {
dueDate: safe.dueDate,
...(safe.shifted ? { holidayShiftedFrom: targetDay } : {})
});
invalidateAdaptivePlans(store);
return () => {
store.patch(col, task.id, { dueDate: prevDue, holidayShiftedFrom: prevShifted });
invalidateAdaptivePlans(store);
};
}
function adjustTaskEstimate(task, deltaMins, deps = {}) {
const store = deps.store || getStore();
if (!store || !task) return null;
const col = task.kind === 'todo' ? 'todos' : 'homework';
const fallbackEst = Number(store.settings?.()?.defaultEstimate) || (task.kind === 'todo' ? 20 : 30);
const liveRec = store.get?.(col, task.id);
const rawPrev = liveRec?.estMinutes ?? task.raw?.estMinutes ?? task.estMinutes;
const baseEst = Number(rawPrev) > 0 ? Number(rawPrev) : fallbackEst;
const delta = Math.round(Number(deltaMins) || 0);
if (!delta) return null;
const next = Math.max(5, Math.min(720, baseEst + delta));
store.patch(col, task.id, { estMinutes: next });
invalidateAdaptivePlans(store);
return {
prev: rawPrev ?? null,
next,
undo: () => {
store.patch(col, task.id, { estMinutes: rawPrev ?? baseEst });
invalidateAdaptivePlans(store);
}
};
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
invalidateAdaptivePlans(store);
return {
count: previous.length,
undo: () => {
previous.forEach((item) => store.patch(item.col, item.id, { dueDate: item.prevDue }));
invalidateAdaptivePlans(store);
}
};
}
function createTaskFromParsed(parsed, kind, overrides = {}, deps = {}) {
const store = deps.store || getStore();
const u = deps.u || getU();
const title = (overrides.title || parsed.title || parsed.raw || '').trim();
if (!title) return null;
const subjectId = overrides.subjectId !== undefined ? overrides.subjectId : (parsed.subjectId || '');
const rawDueDate = overrides.dueDate !== undefined ? overrides.dueDate : (parsed.dueDate || u.today());
const estMins = overrides.estMinutes || parsed.estMinutes || (kind === 'todo' ? 20 : (store.settings().defaultEstimate || 30));
const safeDue = rawDueDate
? resolveHolidaySafeDueDate(rawDueDate, { store, u, estMinutes: estMins })
: { dueDate: '', shifted: false };
const dueDate = safeDue.dueDate;
const rawPri = overrides.priority || (kind === 'homework' ? parsed.hwPriority : parsed.priority) || 'normal';
const shared = {
title,
subjectId,
dueDate,
...(safeDue.shifted ? { holidayShiftedFrom: rawDueDate } : {}),
priority: normalizePriority(rawPri, kind === 'todo' ? 'todo' : 'homework'),
estMinutes: estMins,
status: 'todo',
inProgress: false,
createdAt: new Date().toISOString()
};
const created = kind === 'todo'
? store.add('todos', { ...shared, done: false })
: store.add('homework', {
...shared,
desc: '',
category: overrides.category || parsed.category || 'homework',
assignedDate: u.today(),
dueTime: '',
tags: [],
labels: [],
subtasks: []
});
if (created) invalidateAdaptivePlans(store);
return created;
}
function parseCustomCapDuration(raw) {
const s = String(raw || '').trim().toLowerCase();
if (!s) return null;
const hm = s.match(/^(\d+(?:\.\d+)?)\s*(?:hours?|hrs?|h|小时)\s*(\d+)?\s*(?:mins?|minutes?|m|分钟?)?$/i);
let mins = null;
if (hm) {
mins = Math.round(Number(hm[1]) * 60 + (hm[2] ? Number(hm[2]) : 0));
} else {
const mm = s.match(/^(\d+(?:\.\d+)?)\s*(?:mins?|minutes?|m|分钟?)$/i);
if (mm) {
mins = Math.round(Number(mm[1]));
} else if (/^\d+(?:\.\d+)?$/.test(s)) {
const n = Number(s);
mins = Math.round(n <= 12 ? n * 60 : n);
}
}
if (!Number.isFinite(mins) || mins < 15 || mins > 720) return null;
return mins;
}
function formatCapLabel(mins) {
const m = Math.max(15, Math.min(720, Math.round(Number(mins) || 90)));
if (m >= 60 && m % 60 === 0) return `${m / 60}h`;
if (m > 120 && m % 60 !== 0) return `${Math.floor(m / 60)}h${m % 60}m`;
return `${m}m`;
}
function computeEffortBudget(dayKey, capMins, deps = {}) {
const store = deps.store || getStore();
const u = deps.u || getU();
const s = store.settings();
const cap = Math.max(15, Math.min(720, Number(capMins || s.dailyCapMins || 90)));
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
Object.defineProperty(__exp, "invalidateAdaptivePlans", { enumerable: true, get: () => invalidateAdaptivePlans });
Object.defineProperty(__exp, "setTaskDone", { enumerable: true, get: () => setTaskDone });
Object.defineProperty(__exp, "deferTask", { enumerable: true, get: () => deferTask });
Object.defineProperty(__exp, "adjustTaskEstimate", { enumerable: true, get: () => adjustTaskEstimate });
Object.defineProperty(__exp, "rescheduleOverdue", { enumerable: true, get: () => rescheduleOverdue });
Object.defineProperty(__exp, "createTaskFromParsed", { enumerable: true, get: () => createTaskFromParsed });
Object.defineProperty(__exp, "parseCustomCapDuration", { enumerable: true, get: () => parseCustomCapDuration });
Object.defineProperty(__exp, "formatCapLabel", { enumerable: true, get: () => formatCapLabel });
Object.defineProperty(__exp, "computeEffortBudget", { enumerable: true, get: () => computeEffortBudget });
});
__def("ui/ambient-bridge.js", function(__req, __exp) {
function mountSeasonalSlot() {}
function mountNpcSlot() {}
function mountNpcPerchLazy() {}
function mountSeasonalTraceLazy() {}
function destroyNpcPerchesLazy() {}
function destroySeasonalLoopLazy() {}
function syncSnowLazy() {}
function hydrateAmbientStudy() {}
Object.defineProperty(__exp, "mountSeasonalSlot", { enumerable: true, get: () => mountSeasonalSlot });
Object.defineProperty(__exp, "mountNpcSlot", { enumerable: true, get: () => mountNpcSlot });
Object.defineProperty(__exp, "mountNpcPerchLazy", { enumerable: true, get: () => mountNpcPerchLazy });
Object.defineProperty(__exp, "mountSeasonalTraceLazy", { enumerable: true, get: () => mountSeasonalTraceLazy });
Object.defineProperty(__exp, "destroyNpcPerchesLazy", { enumerable: true, get: () => destroyNpcPerchesLazy });
Object.defineProperty(__exp, "destroySeasonalLoopLazy", { enumerable: true, get: () => destroySeasonalLoopLazy });
Object.defineProperty(__exp, "syncSnowLazy", { enumerable: true, get: () => syncSnowLazy });
Object.defineProperty(__exp, "hydrateAmbientStudy", { enumerable: true, get: () => hydrateAmbientStudy });
});
__def("ui/focus-dock.js", function(__req, __exp) {
const { clear, el } = __req("ui/dom.js");
const { icon } = __req("ui/icons.js");
const { t } = __req("core/i18n.js");
const { getStore, getU } = __req("core/env.js");
const { showToast } = __req("ui/toast.js");
const { setTaskDone } = __req("core/tasks.js");
const { mountNpcPerchLazy } = __req("ui/ambient-bridge.js");
const { playSuccessChime } = __req("core/audio-stub.js");
const SS_KEY = 'sp.v10.focus';
const FOCUS_BOOST_MS = 5000;
const state = {
task: null,
totalSec: 1500,
remainSec: 1500,
running: false,
breathingSec: 0,
endAt: 0,
breathEndAt: 0,
timerId: null,
boostTimerId: null,
boostEl: null,
dockEl: null,
timeEl: null,
toggleBtn: null,
titleEl: null,
dotEl: null,
spinEl: null
};
let legacyUnsub = null;
const subs = new Set();
let visBound = false;
function notifyFocus(kind = 'tick') {
for (const fn of subs) {
try { fn(kind); } catch (_) {}
}
}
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
notifyFocus('tick');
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
function subscribeFocusChange(fn) {
if (typeof fn !== 'function') return () => {};
subs.add(fn);
return () => subs.delete(fn);
}
function setFocusChangeHandler(cb) {
legacyUnsub?.();
legacyUnsub = typeof cb === 'function' ? subscribeFocusChange(cb) : null;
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
function setFocusBoost(on) {
if (state.boostTimerId) { clearTimeout(state.boostTimerId); state.boostTimerId = null; }
const doc = globalThis.document;
doc?.documentElement?.[on ? 'setAttribute' : 'removeAttribute']?.('data-focus-boost', '1');
if (state.boostEl?.parentNode) state.boostEl.parentNode.removeChild(state.boostEl);
state.boostEl = null;
if (!on || !doc?.body) return;
state.boostEl = el('div', { id: 'focus-boost-fx', className: 'focus-boost-fx', 'data-testid': 'focus-boost-fx', 'aria-hidden': 'true' });
doc.body.appendChild(state.boostEl);
state.boostTimerId = setTimeout(() => setFocusBoost(false), FOCUS_BOOST_MS);
}
function stopFocusSession(notifyKind = 'stop') {
stopInterval();
setFocusBoost(false);
state.task = null;
state.running = false;
state.breathingSec = 0;
state.endAt = 0;
state.breathEndAt = 0;
persistSession();
if (state.dockEl?.parentNode) state.dockEl.parentNode.removeChild(state.dockEl);
state.dockEl = null;
state.spinEl = null;
document.body?.removeAttribute('data-focus-open');
if (notifyKind) notifyFocus(notifyKind);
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
notifyFocus('toggle');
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
stopFocusSession('');
notifyFocus('complete');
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
notifyFocus('tick');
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
state.dockEl.setAttribute('data-running', state.running ? '1' : '0');
state.dotEl.style.background = state.task.subjectId && store?.subjectColor
? store.subjectColor(state.task.subjectId)
: 'var(--accent)';
clear(state.toggleBtn);
if (state.breathingSec > 0) {
state.titleEl.textContent = breathLabel(state.breathingSec);
state.timeEl.textContent = `${state.breathingSec}s`;
state.toggleBtn.textContent = t('breath_skip');
state.toggleBtn.setAttribute('aria-label', t('breath_skip'));
state.toggleBtn.setAttribute('title', t('breath_skip'));
} else {
state.titleEl.textContent = state.task.title || t('focus_btn');
state.timeEl.textContent = fmtTimer(state.remainSec);
const lbl = state.running ? t('focus_pause') : t('focus_resume');
state.toggleBtn.appendChild(icon(state.running ? 'pause' : 'play', 15));
state.toggleBtn.setAttribute('aria-label', lbl);
state.toggleBtn.setAttribute('title', lbl);
}
}
function renderDock() {
if (!state.task) return;
if (!state.dockEl) {
state.dotEl = el('span', 'focusdock__dot');
state.spinEl = icon('progressRing', 18);
state.spinEl.setAttribute('data-testid', 'focus-dock-spinner');
state.titleEl = el('span', 'focusdock__title');
state.timeEl = el('span', 'focusdock__time');
state.toggleBtn = el('button', {
type: 'button',
className: 'btn btn--sm',
onClick: () => toggleFocusRunning()
});
const doneBtn = el('button', {
type: 'button',
className: 'btn btn--sm btn--primary',
'aria-label': t('focus_done'),
title: t('focus_done'),
onClick: () => completeFocusSession()
}, icon('check', 15));
const closeBtn = el('button', {
type: 'button',
className: 'btn btn--sm btn--ghost',
'aria-label': t('close'),
title: t('close'),
onClick: () => stopFocusSession()
}, icon('close', 15));
state.dockEl = el('div', {
id: 'focus-dock',
className: 'focusdock',
role: 'region',
'aria-label': t('focus_btn')
},
el('div', 'focusdock__info', state.dotEl, state.spinEl, state.titleEl, state.timeEl),
el('div', 'focusdock__actions', state.toggleBtn, doneBtn, closeBtn));
mountNpcPerchLazy(state.dockEl, { character: 'milo', slot: 'focus' });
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
setFocusBoost(true);
notifyFocus('start');
}
function getFocusState() {
return {
active: Boolean(state.task),
running: Boolean(state.running),
boostActive: Boolean(state.boostTimerId),
title: state.task?.title || '',
totalSec: state.totalSec,
remainSec: state.remainSec,
elapsedMin: Math.max(0, Math.floor((state.totalSec - state.remainSec) / 60))
};
}
Object.defineProperty(__exp, "syncFromClock", { enumerable: true, get: () => syncFromClock });
Object.defineProperty(__exp, "restoreFocusSession", { enumerable: true, get: () => restoreFocusSession });
Object.defineProperty(__exp, "subscribeFocusChange", { enumerable: true, get: () => subscribeFocusChange });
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
const kindTokens = (zh ? ['#考试', '#测验', '#订正', '#实验', '#论文', '#阅读'] : ['#exam', '#quiz', '#correction', '#lab', '#essay', '#reading']).map(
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
}, createPixelIcon(spec.icon, 10), el('span', { text: spec.token }));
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
createPixelIcon(spec.icon, 10),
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
__def("core/omnibar.js", function(__req, __exp) {
const { getStore, getU, safeStorage } = __req("core/env.js");
const { getChunk } = __req("core/chunks.js");
const { parseQuickLine } = __req("core/parser.js");
const { isZh } = __req("core/i18n.js");
const pad2 = (n) => String(Math.max(0, Math.floor(Number(n) || 0))).padStart(2, '0');
function parseHm(hhmm) {
const m = String(hhmm || '').match(/^(\d{1,2}):(\d{2})$/);
if (!m) return null;
const h = Number(m[1]), min = Number(m[2]);
if (h < 0 || h > 23 || min < 0 || min > 59) return null;
return { h, m: min, totalMins: h * 60 + min, str: `${pad2(h)}:${pad2(min)}` };
}
function saveAlarmCore(input, store) {
const fn = getChunk('study')?.saveCustomAlarm;
if (fn) return fn(input, { store });
const hm = parseHm(input?.time);
if (!hm) return null;
let list = store?.settings?.()?.v10Alarms;
if (!Array.isArray(list)) {
try { list = JSON.parse(safeStorage()?.getItem('sp.v10.alarms') || '[]'); } catch (_) { list = []; }
}
const next = Array.isArray(list) ? list.filter((a) => a && parseHm(a.time)) : [];
const entry = {
id: input.id ? String(input.id) : `alm_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
time: hm.str, label: String(input.label || 'Study Bell').trim().slice(0, 120) || 'Study Bell',
enabled: input.enabled !== false,
days: Array.isArray(input.days) ? [...new Set(input.days.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6))].sort() : [],
subjectId: String(input.subjectId || ''), kind: 'custom'
};
const i = next.findIndex((x) => x.id === entry.id);
if (i >= 0) next[i] = entry; else next.push(entry);
const clean = next.slice(0, 60);
try { safeStorage()?.setItem('sp.v10.alarms', JSON.stringify(clean)); } catch (_) {}
try { store?.setSettings?.({ v10Alarms: clean }); } catch (_) {}
return entry;
}
const OMNIBAR_TARGETS = ['homework', 'todo', 'note', 'alarm', 'event'];
const WILDCARD_GREETINGS = {
en: ['Welcome back, {name}', 'Ready when you are, {name}', 'What are we working on, {name}?'],
zh: ['欢迎回来，{name}', '准备好了吗，{name}', '今天先完成哪一项，{name}？']
};
const ANON_GREETINGS = {
en: ['Welcome back', 'Ready to start'],
zh: ['欢迎回来', '准备开始']
};
const GREETINGS = {
morning: {
en: ['Good morning, {name}'],
zh: ['早上好，{name}']
},
afternoon: {
en: ['Good afternoon, {name}'],
zh: ['下午好，{name}']
},
evening: {
en: ['Good evening, {name}'],
zh: ['晚上好，{name}']
},
night: {
en: ['Good evening, {name}'],
zh: ['晚上好，{name}']
}
};
const CHRISTMAS_GREETINGS = {
eve: { en: ['Good evening, {name}'], zh: ['晚上好，{name}'] },
day: { en: ['Good morning, {name}'], zh: ['早上好，{name}'] },
days: { en: ['Welcome back, {name}'], zh: ['欢迎回来，{name}'] }
};
function getPoeticGreeting(name = '', now = new Date(), zh = isZh(), opts = {}) {
const dt = now instanceof Date ? now : new Date(now);
const m = dt.getMonth();
const d = dt.getDate();
const h = dt.getHours();
const bucket = (h < 5 || h >= 21) ? 'night' : h < 12 ? 'morning' : h < 18 ? 'afternoon' : 'evening';
const langKey = zh ? 'zh' : 'en';
const cleanName = String(name || '').trim();
const st = getStore()?.settings?.() || {};
const anonymous = Boolean(opts?.anonymous ?? st.anonymousAgency);
if (!cleanName && anonymous) {
const anonList = ANON_GREETINGS[langKey];
const seedIdx = Number.isFinite(opts?.seed)
? Math.abs(Math.floor(opts.seed)) % anonList.length
: Math.floor((Number.isFinite(opts?.roll) ? Math.abs(opts.roll) * 97 : Math.random() * anonList.length)) % anonList.length;
return anonList[seedIdx];
}
const roll = Number.isFinite(opts?.roll) ? opts.roll : Math.random();
let list;
if (m === 11 && d === 24) list = CHRISTMAS_GREETINGS.eve[langKey];
else if (m === 11 && d === 25) list = CHRISTMAS_GREETINGS.day[langKey];
else if (m === 11 && d >= 26 && d <= 28) list = CHRISTMAS_GREETINGS.days[langKey];
else list = roll < 0.15 ? WILDCARD_GREETINGS[langKey] : GREETINGS[bucket][langKey];
let idx;
if (Number.isFinite(opts?.seed)) idx = Math.abs(Math.floor(opts.seed)) % list.length;
else if (Number.isFinite(opts?.roll)) idx = Math.floor(Math.abs(roll) * 97) % list.length;
else idx = Math.floor(Math.random() * list.length);
const display = cleanName || (zh ? '无名者' : 'Unnamed');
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
const nlp = getChunk('nlp') || globalThis.__LANDSCAPE_NLP__;
if (nlp?.analyzeOmnibar) {
return nlp.analyzeOmnibar(rawText, {
store,
u,
zh,
now: deps.now,
disambigChoice: deps.disambigChoice || '',
suppressedSlots: deps.suppressedSlots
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
[/^(?:correction|corr|hw|homework|订正|改错|作业)\s*[:：]\s*/i, 'homework'],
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
const cues = Boolean(parsed.category === 'exam' || parsed.category === 'correction' || parsed.dueDate || parsed.estMinutes || parsed.subjectId || parsedTags.length || /\b(quiz|exam|ws\d*|lab|corrections?|correcting\s+works?)\b|测验|考试|订正|改错/i.test(work));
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
const nlp = getChunk('nlp') || globalThis.__LANDSCAPE_NLP__;
if (nlp?.computeSmartGhost) {
return nlp.computeSmartGhost(rawText, { store, zh, overrideTarget: deps.overrideTarget || '' });
}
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
const days = Array.isArray(draft?.repeatDays) ? draft.repeatDays : [];
const res = saveAlarmCore({ time: timeStr || '08:00', label: outTitle, subjectId, days, enabled: true }, store);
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
store.add('events', { id: outId, title: outTitle || (zh ? '日程' : 'Event'), date: outDue, time: timeStr, repeat: draft?.repeat || 'none', created: iso });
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
const cls = classifyOmnibarInput(rawText, { store, u, zh, now: deps.now, disambigChoice: deps.disambigChoice, suppressedSlots: deps.suppressedSlots });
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
repeat: cls.repeat || 'none',
repeatDays: cls.repeatDays || [],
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
__def("ui/omnibar-widget.js", function(__req, __exp) {
const { clear, el } = __req("ui/dom.js");
const { icon } = __req("ui/icons.js");
const { createPixelIcon } = __req("ui/pixel-icons.js");
const { isZh, t } = __req("core/i18n.js");
const { getStore, getSync, getU } = __req("core/env.js");
const { getStorageDriver } = __req("engines/storage-driver.js");
const { getChunk } = __req("core/chunks.js");
const { ensureNlpLoaded, ensureNotesDeskLoaded } = __req("core/loader.js");
const { CATEGORIES, HW_PRIORITIES, TODO_PRIORITIES, catLabel, normalizePriority } = __req("core/parser.js");
const { showToast } = __req("ui/toast.js");
const { openAlarmPanelLazy } = __req("ui/alarm-stub.js");
const { startFocusTask } = __req("ui/focus-dock.js");
const { flyCapsuleToTarget, mountModularTagShelf } = __req("ui/tag-drag.js");
const { playSuccessChime, playUiTick } = __req("core/audio-stub.js");
const { OMNIBAR_TARGETS, classifyOmnibarInput, commitOmnibarEntry, commitStructuredOmnibarEntry, computeOmnibarGhost } = __req("core/omnibar.js");
function renderOmnibarWidget(opts = {}) {
const mode = opts.mode || 'home';
const isCapture = mode === 'capture';
const store = opts.store || getStore();
const u = opts.u || getU();
const zh = opts.zh !== undefined ? opts.zh : isZh();
const loadNlp = opts.loadNlp || ensureNlpLoaded;
let overrideTarget = '';
let disambigChoice = '';
let lastAmbigPhrase = '';
const dismissedAiTags = new Set();
const suppressedSlots = new Set();
let step2Open = false;
let step2Draft = null;
let lastCommit = null;
let composing = false;
let isSubmitting = false;
let stayOpenPinned = false;
let popoverFocused = false;
let batchDismissed = false;
let lastSentHeight = 0;
let lastPinned = false;
let rafId = 0;
let fallbackLastRaw = '';
let undoMgr = null;
const getNlp = () => getChunk('nlp') || globalThis.__LANDSCAPE_NLP__;
const getUndoMgr = () => {
if (!undoMgr && getNlp()?.createCaptureUndoManager) undoMgr = getNlp().createCaptureUndoManager(10);
return undoMgr;
};
const recordCommitted = (entries, raw) => {
if (raw) fallbackLastRaw = raw;
getUndoMgr()?.recordBatch(entries, raw);
};
const ghostTyped = el('span', { className: 'omni-ghost__typed' });
const ghostSuffix = el('span', { className: 'omni-ghost__suffix' });
const ghostEl = el('div', { className: 'omni-ghost', 'data-testid': 'omnibar-ghost', 'aria-hidden': 'true' }, ghostTyped, ghostSuffix);
const inp = el('textarea', {
rows: 1,
className: 'input omni-input',
'data-testid': isCapture ? 'quickcap-win-input' : 'omnibar-input',
placeholder: '',
'aria-label': t('home_ph'),
autocomplete: 'off',
style: { resize: 'none', overflow: 'hidden', minHeight: '38px', maxHeight: '140px', boxSizing: 'border-box' }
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
'aria-label': t('add'),
title: t('add')
}, icon('plus', 15), el('span', { text: t('add') }));
const captureInstantNote = async () => {
const body = inp.value.trim();
if (isCapture) {
if (!body) {
statusEl.textContent = zh ? '请先输入内容再保存便签' : 'Type a note first';
try { inp.focus(); } catch (_) {}
return;
}
if (!getNlp()) await Promise.race([loadNlp().catch(() => false), new Promise((r) => setTimeout(() => r(false), 250))]);
const fn = getNlp()?.saveCaptureInstantNote;
const res = fn
? await fn(body, { u, store, storageDriver: getStorageDriver(), recordCommitted })
: { ok: true, target: 'instant_note', title: body.slice(0, 48) };
playSuccessChime();
inp.value = '';
opts.onCommitted?.(res);
return;
}
const loaded = getChunk('notes');
if (loaded?.openInstantNote) { loaded.openInstantNote(); return; }
ensureNotesDeskLoaded().then((ok) => {
if (ok) getChunk('notes')?.openInstantNote?.();
});
};
const instantBtn = el('button', {
type: 'button',
className: 'btn btn--soft omni-instant-btn',
'data-testid': 'omni-instant-note-btn',
'aria-label': t('instant_btn_tip'),
'data-tip': t('instant_btn_tip'),
style: { minWidth: '38px', minHeight: '38px', padding: '5px 8px', borderColor: 'var(--accent)', flex: '0 0 auto' },
onClick: () => {
playUiTick();
captureInstantNote();
}
}, createPixelIcon('instantNote', 24));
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
const batchBox = el('div', { className: 'row row--between row--wrap omni-step2' });
batchBox.hidden = true;
const targetRow = el('div', { className: 'chips', 'data-testid': 'omni-bottom-selector', style: { flexWrap: 'wrap', maxWidth: '100%', minWidth: 0 } });
const previewRow = el('div', { className: 'chips', 'data-testid': 'omnibar-preview' });
const isMacPlat = /Mac/i.test(String(globalThis.navigator?.platform || globalThis.navigator?.userAgent || ''));
const statusEl = el('div', {
className: 'cmdk__meta',
text: isCapture
? (zh ? `Enter 保存 · Shift+Enter 详情 · ${isMacPlat ? '⌘I' : 'Ctrl+I'} 便签 · Esc 隐藏` : `Enter Save · Shift+Enter Details · ${isMacPlat ? '⌘I' : 'Ctrl+I'} Instant Note · Esc Hide`)
: t('omni_step_hint')
});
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
testId: isCapture ? 'capture-omni-tokens' : 'home-omni-tokens'
});
let layoutObs = null;
const syncPin = () => {
if (!isCapture || !opts.onPinChange) return;
const pinned = Boolean(step2Open || stayOpenPinned || popoverFocused || !batchBox.hidden || !disambigBox.hidden);
if (pinned !== lastPinned) {
lastPinned = pinned;
opts.onPinChange(pinned);
}
};
const finishCommitEffects = (res, srcRect, stayOpen = false) => {
getSync()?.now?.();
lastCommit = res;
inp.value = '';
overrideTarget = '';
disambigChoice = '';
lastAmbigPhrase = '';
dismissedAiTags.clear();
suppressedSlots.clear();
step2Open = false;
step2Draft = null;
batchDismissed = false;
step2Panel.hidden = true;
batchBox.hidden = true;
syncBar();
playSuccessChime();
if (isCapture) {
Promise.resolve(store?.flushDriverNow?.()).then(() => {
if (!stayOpen) stayOpenPinned = false;
syncPin();
opts.onCommitted?.({ ...res, stayOpen });
});
return;
}
const destView = res.target === 'alarm' ? 'today' : (res.navigateTo || 'tasks');
const alarmBtn = res.target === 'alarm' ? document.getElementById('alarm-btn') : null;
const navMatch = Array.from(document.querySelectorAll(`#sidebar [data-view="${destView}"], #tabbar [data-view="${destView}"]`))
.find((n) => (n.getBoundingClientRect?.()?.width || 0) > 0);
const destEl = alarmBtn || navMatch || null;
if (destEl && srcRect) flyCapsuleToTarget(srcRect, destEl, res.title);
showToast(`${t(`omni_${res.target}`)}: ${res.title}`, 'ok', res.navigateTo && opts.navigate ? {
label: zh ? '查看' : 'Open',
onClick: () => opts.navigate(res.navigateTo)
} : undefined);
statusEl.textContent = `${t(`omni_${res.target}`)} · ${res.title}`;
opts.onCommitted?.(res);
};
const notifyHeight = () => {
if (!isCapture || !opts.onHeightChange) return;
syncPin();
if (layoutObs) { layoutObs.schedule(); return; }
const nextH = (step2Open || !disambigBox.hidden || !batchBox.hidden) ? 430 : 250;
if (nextH !== lastSentHeight) {
lastSentHeight = nextH;
opts.onHeightChange(nextH);
}
};
syncBar = () => {
const val = inp.value;
if (!val.trim()) {
disambigChoice = '';
lastAmbigPhrase = '';
dismissedAiTags.clear();
suppressedSlots.clear();
step2Open = false;
step2Draft = null;
step2Panel.hidden = true;
}
if (!val.includes('\n')) batchDismissed = false;
if (inp.style) {
inp.style.height = 'auto';
if (inp.scrollHeight) inp.style.height = `${Math.min(140, Math.max(38, inp.scrollHeight))}px`;
}
const cls = classifyOmnibarInput(val, { store, u, zh, disambigChoice, suppressedSlots });
if (cls.ambiguity) {
if (cls.ambiguity.rawPhrase !== lastAmbigPhrase) lastAmbigPhrase = cls.ambiguity.rawPhrase;
} else if (disambigChoice && !val.includes(lastAmbigPhrase)) {
disambigChoice = '';
lastAmbigPhrase = '';
}
const activeTarget = overrideTarget || cls.target;
lastGhost = computeOmnibarGhost(val, { store, overrideTarget });
sideSelect.value = overrideTarget;
ghostEl.hidden = val.includes('\n');
ghostTyped.textContent = val;
ghostSuffix.textContent = val.includes('\n') ? '' : (lastGhost.suffix || (val ? '' : lastGhost.full));
nextStepBtn.disabled = !val.trim();
tagShelf.syncActive(val);
const nlp = getNlp();
if (isCapture && !layoutObs && nlp?.attachCaptureLayoutObserver && card) {
layoutObs = nlp.attachCaptureLayoutObserver({
card,
onHeightChange: opts.onHeightChange,
onPopoverPin: (p) => { popoverFocused = p; syncPin(); },
getExpandedHeight: () => (step2Open || !disambigBox.hidden || !batchBox.hidden) ? 430 : 250
});
}
if (nlp?.renderDisambig) {
nlp.renderDisambig(disambigBox, {
el, clear, t, activeTarget, cls, disambigChoice,
onChoose: (choice) => { disambigChoice = choice; playUiTick(); syncBar(); }
});
} else {
clear(disambigBox);
disambigBox.hidden = true;
}
if (nlp?.syncBatchCaptureBox) {
nlp.syncBatchCaptureBox(batchBox, val, {
el, clear, zh, batchDismissed, commitEntry: commitOmnibarEntry,
overrideTarget, store, u, recordCommitted, finishCommitEffects, inp,
onDismiss: () => { batchDismissed = true; },
onHeightChange: notifyHeight
});
} else {
clear(batchBox);
batchBox.hidden = true;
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
if (step2Draft) step2Draft.target = overrideTarget || cls.target;
syncBar();
inp.focus();
}
}));
}
if (nlp?.renderPreview) {
nlp.renderPreview(previewRow, {
el, clear, t, createPixelIcon, cls, overrideTarget, activeTarget, dismissedAiTags,
hasText: Boolean(val.trim()),
onToggleAiTag: (v) => { if (dismissedAiTags.has(v)) dismissedAiTags.delete(v); else dismissedAiTags.add(v); syncBar(); },
onToggleSlot: (slot) => { if (suppressedSlots.has(slot)) suppressedSlots.delete(slot); else suppressedSlots.add(slot); playUiTick(); syncBar(); }
});
} else {
clear(previewRow);
if (val.trim()) {
cls.badges.forEach((b, idx) => {
previewRow.appendChild(el('button', {
type: 'button',
className: 'chip',
'data-testid': `omni-chip-${idx}`,
text: b,
onClick: () => {
const slot = idx === 0 ? 'subject' : idx === 1 ? 'due' : 'duration';
if (suppressedSlots.has(slot)) suppressedSlots.delete(slot);
else suppressedSlots.add(slot);
syncBar();
}
}));
});
}
}
if (step2Open && val.trim() && nlp?.renderStep2) {
nlp.renderStep2(step2Panel, {
el, clear, t, zh, storeRef: store, dateUtil: u,
categories: CATEGORIES, hwPriorities: HW_PRIORITIES, tdPriorities: TODO_PRIORITIES,
catLabel, normalizePriority, targets: OMNIBAR_TARGETS, cls, overrideTarget,
rawInput: val, dismissedAiTags,
existingDraft: step2Draft,
onDraftMutate: (d) => { step2Draft = d; },
onOverrideTarget: (tgt) => { overrideTarget = tgt; sideSelect.value = tgt; },
onBack: () => { step2Open = false; step2Draft = null; step2Panel.hidden = true; notifyHeight(); inp.focus(); },
onCommit: (draft, andGo) => {
const srcRect = inp.getBoundingClientRect?.() || null;
const res = commitStructuredOmnibarEntry(draft, { store, u, zh });
if (!res?.ok) return;
recordCommitted([{ target: res.target, id: res.id, title: res.title }], val);
finishCommitEffects(res, srcRect, false);
if (!andGo || isCapture) return;
if (res.target === 'homework' || res.target === 'todo') {
startFocusTask({ id: res.id, kind: res.target, title: res.title, subjectId: res.subjectId, estMinutes: res.estMinutes, withBreath: true });
} else if (res.target === 'alarm') openAlarmPanelLazy();
else if (res.navigateTo) opts.navigate?.(res.navigateTo);
}
});
} else {
clear(step2Panel);
step2Panel.hidden = true;
}
if (!isCapture && nlp?.renderAfterCommit) {
nlp.renderAfterCommit(afterCommitEl, {
el, clear, t, zh, createPixelIcon, lastCommit,
onFocusTask: (res) => startFocusTask({ id: res.id, kind: res.target, title: res.title, subjectId: res.subjectId || '', estMinutes: res.estMinutes || 30, withBreath: true }),
onOpenAlarm: () => openAlarmPanelLazy(),
onNavigate: (v) => opts.navigate?.(v)
});
}
notifyHeight();
};
const kickNlp = () => {
if (getNlp()) return Promise.resolve(true);
return loadNlp().then((ok) => {
if (ok && inp.isConnected !== false) syncBar();
return ok;
});
};
sideSelect.addEventListener('change', () => {
overrideTarget = sideSelect.value;
if (step2Draft) step2Draft.target = overrideTarget || step2Draft.target;
syncBar();
inp.focus();
});
nextStepBtn.addEventListener('click', () => {
if (!inp.value.trim()) return;
step2Open = true;
playUiTick();
if (!getNlp()) { kickNlp(); return; }
syncBar();
});
const commitCurrentInput = (rawText, stayOpen) => {
const srcRect = inp.getBoundingClientRect?.() || null;
const res = commitOmnibarEntry(rawText, overrideTarget, {
store, u, zh, disambigChoice, suppressedSlots, dismissedTags: Array.from(dismissedAiTags)
});
if (!res?.ok) return;
recordCommitted([{ target: res.target, id: res.id, title: res.title }], rawText);
finishCommitEffects(res, srcRect, stayOpen);
};
const handleSubmit = (stayOpen = false) => {
const rawText = inp.value;
if (isSubmitting || !rawText.trim()) return;
isSubmitting = true;
if (getNlp()) {
try {
commitCurrentInput(rawText, stayOpen);
} finally {
isSubmitting = false;
}
return;
}
Promise.race([
loadNlp().catch(() => false),
new Promise((r) => setTimeout(() => r(false), 250))
]).then(() => {
commitCurrentInput(rawText, stayOpen);
}).finally(() => {
isSubmitting = false;
});
};
inp.addEventListener('compositionstart', () => { composing = true; });
inp.addEventListener('compositionend', () => { setTimeout(() => { composing = false; }, 0); });
inp.addEventListener('focus', () => kickNlp());
inp.addEventListener('input', () => {
if (!getNlp()) kickNlp();
syncBar();
});
inp.addEventListener('keydown', (e) => {
const imeBusy = Boolean(e.isComposing || e.keyCode === 229 || composing);
if (getNlp()?.handleExtendedOmnibarKey?.(e, {
inp, targets: OMNIBAR_TARGETS, undoMgr: getUndoMgr(), fallbackLastRaw, store,
storageDriver: getStorageDriver(), syncNow: () => getSync()?.now?.(), zh, showToast,
statusEl, onSelectTarget: (tgt) => { overrideTarget = tgt; }, syncBar, imeBusy
})) return;
if (e.key === 'Tab' && lastGhost.suffix) {
e.preventDefault();
inp.value = lastGhost.full;
syncBar();
} else if (e.key === 'ArrowRight' && lastGhost.suffix && inp.selectionStart === inp.value.length) {
e.preventDefault();
inp.value = lastGhost.full;
syncBar();
} else if ((e.metaKey || e.ctrlKey) && String(e.key || '').toLowerCase() === 'i') {
e.preventDefault();
captureInstantNote();
} else if (e.key === 'Escape') {
e.preventDefault();
if (step2Open) { step2Open = false; step2Draft = null; syncBar(); return; }
if (inp.value) { inp.value = ''; syncBar(); return; }
stayOpenPinned = false;
syncPin();
opts.onEscape?.();
} else if (e.key === 'Enter' && e.shiftKey && !imeBusy) {
e.preventDefault();
if (inp.value.trim()) {
step2Open = true;
if (!getNlp()) kickNlp();
else syncBar();
}
} else if (e.key === 'Enter' && !imeBusy) {
e.preventDefault();
const stay = Boolean(e.metaKey || e.ctrlKey);
if (stay) stayOpenPinned = true;
handleSubmit(stay);
}
});
submitBtn.addEventListener('click', () => handleSubmit(false));
const moreDetails = el('details', { className: 'disclosure omni-more', 'data-testid': 'omni-more' },
el('summary', { className: 'disclosure__sum', text: zh ? '标签与类型' : 'Tags & type' }),
el('div', 'disclosure__body', isCapture ? null : tagShelf.el, targetRow)
);
const card = el('div', { className: 'card card--pad stack home-omni', style: { width: '100%', maxWidth: '100%', minWidth: 0, overflow: 'hidden', boxSizing: 'border-box' } },
el('div', 'row row--wrap home-omni__row', sideSelect, el('div', { className: 'omni-stack', style: { minWidth: '120px' } }, ghostEl, inp), nextStepBtn, submitBtn, instantBtn),
disambigBox,
batchBox,
previewRow,
step2Panel,
el('div', 'row row--between row--wrap', moreDetails, statusEl),
isCapture ? null : afterCommitEl
);
syncBar();
setTimeout(() => kickNlp(), 0);
return {
el: card,
input: inp,
refresh() { syncBar(); },
focusPreserveDraft() {
syncBar();
setTimeout(() => { try { inp.focus(); } catch (_) {} }, 10);
},
focusAndReset() {
step2Open = false;
step2Draft = null;
overrideTarget = '';
disambigChoice = '';
suppressedSlots.clear();
syncBar();
setTimeout(() => { try { inp.focus(); } catch (_) {} }, 10);
}
};
}
Object.defineProperty(__exp, "renderOmnibarWidget", { enumerable: true, get: () => renderOmnibarWidget });
});
__def("features/home/home-view.js", function(__req, __exp) {
const { clear, el } = __req("ui/dom.js");
const { icon } = __req("ui/icons.js");
const { isZh, t } = __req("core/i18n.js");
const { getStore, getU } = __req("core/env.js");
const { getChunk } = __req("core/chunks.js");
const { withStudy } = __req("core/loader.js");
const { getPoeticGreeting } = __req("core/omnibar.js");
const { getHomeWidgets, getManifestLabel } = __req("core/widget-registry.js");
const { renderOmnibarWidget } = __req("ui/omnibar-widget.js");
function renderHomeView(ctx = {}) {
const store = getStore(), u = getU(), zh = isZh();
const root = el('div', { className: 'home-launchpad', 'data-testid': 'home-launchpad' });
const greetingEl = el('h2', {
className: 'editorial-cover__hello home-greeting',
'data-testid': 'home-greeting',
text: getPoeticGreeting(store?.settings?.()?.displayName || '')
});
const chipsEl = el('div', { className: 'editorial-cover__chips', 'data-testid': 'home-cover-chips' },
el('button', { type: 'button', className: 'cover-chip', 'data-testid': 'cover-chip-today', text: zh ? '今日待办' : 'Today', onClick: () => ctx.navigate?.('tasks') })
);
const kpiEl = el('div', { className: 'kpi-grid', 'data-testid': 'home-kpi-grid' });
const tipSlot = el('div');
const nextCardBody = el('div', { className: 'stack', style: { gap: '4px' } });
const belowSlot = el('div', { className: 'stack', 'data-testid': 'home-desk-slot', style: { width: '100%' } });
const widgetsGrid = el('div', { className: 'home-widgets-grid', 'data-testid': 'home-widgets-grid' });
const omniWidget = renderOmnibarWidget({ mode: 'home', store, u, zh, navigate: ctx.navigate, onCommitted: () => refreshAll() });
const railSlots = { chipsEl, kpiEl, nextCardBody, tipSlot };
const railCtx = { navigate: ctx.navigate, onMutate: () => refreshAll(), focusOmni: () => omniWidget.el.querySelector('textarea')?.focus?.() };
const renderFallbackWidgets = () => {
clear(widgetsGrid);
for (const m of getHomeWidgets(store)) {
widgetsGrid.appendChild(el('button', {
type: 'button',
className: 'home-widget-card',
'data-testid': `home-widget-${m.id}`,
onClick: () => ctx.navigate?.(m.view, m.sub || '')
}, el('div', 'home-widget-card__head', el('span', { className: 'home-widget-card__ico' }, icon(m.icon, 15)), el('span', { className: 'home-widget-card__title', text: getManifestLabel(m, zh) }))));
}
};
const refreshAll = () => {
const study = getChunk('study');
const deskCtx = { navigate: ctx.navigate, onMutate: refreshAll };
if (study?.renderLiveHomeWidgets) {
study.renderHomeRail?.(railSlots, railCtx);
study.renderLiveHomeWidgets(widgetsGrid, deskCtx);
study.renderHomeDesk?.(belowSlot, deskCtx);
return;
}
renderFallbackWidgets();
withStudy((s) => {
s.renderHomeRail?.(railSlots, railCtx);
s.renderLiveHomeWidgets?.(widgetsGrid, deskCtx);
s.renderHomeDesk?.(belowSlot, deskCtx);
});
};
const todayLabel = u?.formatDateLong ? u.formatDateLong(u.today(), zh ? 'zh' : 'en') : '';
const cover = el('section', { className: 'editorial-cover', 'data-testid': 'home-editorial-cover' },
todayLabel ? el('span', { className: 'eyebrow', text: todayLabel }) : null,
greetingEl,
chipsEl
);
const widgetsHead = el('div', 'home-widgets__head',
el('span', { className: 'home-widgets__title', text: t('home_widgets_title') }),
el('div', 'row row--wrap',
el('button', {
type: 'button',
className: 'btn btn--xs btn--ghost',
'data-testid': 'home-progress-reset-btn',
'aria-label': zh ? '重置进度' : 'Reset progress',
title: zh ? '重置进度' : 'Reset',
onClick: () => { store?.setSettings?.({ progressResetAt: u?.today?.() || '' }); refreshAll(); }
}, icon('rotateCcw', 13)),
el('button', {
type: 'button',
className: 'btn btn--xs btn--soft',
'data-testid': 'home-customize-widgets-btn',
onClick: () => withStudy((s) => s.openWidgetCustomizer?.(store, refreshAll, 'home'))
}, icon('sliders', 13), el('span', { text: t('home_customize') }))
)
);
const nextCard = el('div', { className: 'card', style: { padding: '14px 16px' } },
el('div', { className: 'row row--between', style: { marginBottom: '8px' } },
el('span', { className: 'eyebrow', text: zh ? '下节课程' : 'Up Next' }),
el('button', { type: 'button', className: 'btn btn--xs btn--ghost', text: zh ? '课表' : 'Schedule', onClick: () => ctx.navigate?.('timetable') })
),
nextCardBody
);
const durBtn = el('button', {
type: 'button', className: 'btn btn--xs btn--ghost', 'data-testid': 'home-durability-pill',
style: { alignSelf: 'flex-start' },
text: zh ? '耐久备份：本地 + 安全副本' : 'Backups: Local + Safety Copies',
onClick: () => ctx.navigate?.('settings', 'data')
});
root.appendChild(cover);
root.appendChild(el('div', 'home-layout', el('div', 'home-main', omniWidget.el, belowSlot, widgetsHead, widgetsGrid, tipSlot), el('aside', 'home-rail', kpiEl, nextCard, durBtn)));
refreshAll();
return root;
}
Object.defineProperty(__exp, "renderHomeView", { enumerable: true, get: () => renderHomeView });
});
__def("features/notes/notes-shell.js", function(__req, __exp) {
const { getChunk } = __req("core/chunks.js");
const { getFolioHost } = __req("core/env.js");
const { ensureStudyLoaded, isStudyLoaded, renderStudySlot } = __req("core/loader.js");
const LS_NOTES_MODE = 'sp_notes_mode';
function getNotesModePref() {
try {
const saved = localStorage.getItem(LS_NOTES_MODE);
if (saved === 'list' || saved === 'galaxy') return saved;
} catch (_) {}
try {
if (globalThis.matchMedia?.('(max-width: 760px)').matches) return 'list';
} catch (_) {}
return 'list';
}
function setNotesModePref(mode) {
const next = mode === 'list' ? 'list' : 'galaxy';
try { localStorage.setItem(LS_NOTES_MODE, next); } catch (_) {}
if (next === 'list') getFolioHost()?.pause?.();
return next;
}
function resetNotesFilterStateLazy() {
getChunk('study')?.resetNotesFilterState?.();
}
function renderFastNotesListShell(onToggleGalaxy, ctx = {}) {
return renderStudySlot((s) => s.renderFastNotesList?.(onToggleGalaxy), ctx, 'Notes');
}
async function activateGalaxyStageShell(folioStage) {
if (!isStudyLoaded() || !getChunk('study')?.activateGalaxyStage) {
await ensureStudyLoaded();
}
return getChunk('study')?.activateGalaxyStage?.(folioStage);
}
Object.defineProperty(__exp, "activateGalaxyStageShell", { enumerable: true, get: () => activateGalaxyStageShell });
Object.defineProperty(__exp, "getNotesModePref", { enumerable: true, get: () => getNotesModePref });
Object.defineProperty(__exp, "setNotesModePref", { enumerable: true, get: () => setNotesModePref });
Object.defineProperty(__exp, "resetNotesFilterStateLazy", { enumerable: true, get: () => resetNotesFilterStateLazy });
Object.defineProperty(__exp, "renderFastNotesListShell", { enumerable: true, get: () => renderFastNotesListShell });
});
__def("main.js", function(__req, __exp) {
__req("engines/server-adapters.js");
const { APP_BUILD, APP_VERSION, IS_RELEASE_BUILD } = __req("engines/build.js");
const { clear, el } = __req("ui/dom.js");
const { icon } = __req("ui/icons.js");
const { initLang, isZh, setLang, t, installLegacyI18nBridge } = __req("core/i18n.js");
const { initAudioUnlock } = __req("core/audio-stub.js");
const { getFolioHost, getStore, getSync, getU, withRelayUrl } = __req("core/env.js");
const { getChunk, registerChunk } = __req("core/chunks.js");
const { applyThemeAttributes, getThemePref, initThemeWatcher, setTheme } = __req("core/theme.js");
const { getManifestLabel, getSidebarModules } = __req("core/widget-registry.js");
const { createPixelIcon, createPixelLandscapeMark } = __req("ui/pixel-icons.js");
const { maybeLaunchOnboardingLazy } = __req("ui/onboarding-shell.js");
const { ViewScope, formatHash, parseHash, shouldRefreshView } = __req("core/router.js");
const { formatDiagnosticSeal, initCrashSeal, recordCrashSeal } = __req("core/crash-seal.js");
const { ensureNlpLoaded, ensureNotesDeskLoaded, ensureStudyLoaded, renderStudySlot, scheduleIdlePreload, withStudy } = __req("core/loader.js");
const { showToast } = __req("ui/toast.js");
const { closeAllDialogs, confirmDialog, isDialogOpen, openDialog, setOnDialogsClosed } = __req("ui/dialog.js");
const { closePixelPopovers, initPixelControls } = __req("ui/pixel-controls.js");
const { renderOmnibarWidget } = __req("ui/omnibar-widget.js");
const { restoreFocusSession, getFocusState, startFocusTask, subscribeFocusChange } = __req("ui/focus-dock.js");
const { createTopbarAlarmButton, createTopbarNotifButton, initAlarmEngine, updateAlarmBadge, updateNotifBadge } = __req("ui/alarm-stub.js");
const { destroyNpcPerchesLazy, destroySeasonalLoopLazy, hydrateAmbientStudy, mountSeasonalSlot, syncSnowLazy } = __req("ui/ambient-bridge.js");
const { renderHomeView } = __req("features/home/home-view.js");
const { activateGalaxyStageShell, getNotesModePref, renderFastNotesListShell, setNotesModePref } = __req("features/notes/notes-shell.js");
const MOBILE_PRIMARY_TABS = [
['home', 'home', 'nav_home'],
['today', 'today', 'nav_today'],
['tasks', 'tasks', 'nav_tasks'],
['timetable', 'timetable', 'nav_timetable']
];
const platStr = () => String(globalThis.navigator?.platform || globalThis.navigator?.userAgent || '');
const isMacOs = () => /Mac/i.test(platStr());
const isWinOs = () => /Win/i.test(platStr());
const fmtShortcut = (acc) => {
const m = isMacOs();
const a = acc || (m ? 'Alt+Space' : 'CmdOrCtrl+Shift+Space');
return a === 'Alt+Space' ? (m ? '⌥Space' : a) : a === 'Ctrl+Space' ? (m ? '⌃Space' : a) : a === 'CmdOrCtrl+Shift+Space' ? (m ? '⌘⇧Space' : 'Ctrl+Shift+Space') : a;
};
const route = { view: 'home', sub: '' };
let activeScope = null;
let drawerOpen = false;
let folioStageEl = null;
let galaxyFlightActive = false;
function installCompatibilityGlobals() {
installLegacyI18nBridge();
globalThis.UI = {
dialog: openDialog,
closeAll: closeAllDialogs,
toast: showToast,
icon,
isOpen: isDialogOpen,
set onDialogsClosed(fn) { setOnDialogsClosed(fn); },
el: (tag, cls, txt) => el(tag, { className: cls || '', text: txt || '' })
};
globalThis.App = {
go: (v, sub) => navigate(v, sub, 'push'),
refresh: () => renderCurrentView(),
startFocusTask
};
}
const tauri = (cmd, args) => { try { globalThis.__TAURI_INTERNALS__?.invoke?.(cmd, args); } catch (_) {} };
function openCommandPaletteLazy(navFn) { return withStudy((s) => s.openCommandPalette?.(navFn)); }
function setDrawer(open) {
drawerOpen = Boolean(open);
const sb = document.getElementById('sidebar');
const scrim = document.getElementById('sidebar-scrim');
sb?.classList.toggle('is-open', drawerOpen);
scrim?.classList.toggle('is-open', drawerOpen);
}
function hasAnyDirtyNote() {
return Boolean(getChunk('notes')?.hasDirtyOfficialNote?.() || globalThis.__V10_VILLAGE_NOTE_DIRTY__);
}
function guardDirtyNote(onProceed) {
const desk = getChunk('notes');
if (desk?.hasDirtyOfficialNote?.()) {
desk.requestCloseDirtyGuard(onProceed);
return;
}
if (globalThis.__V10_VILLAGE_NOTE_DIRTY__) {
confirmDialog({
title: isZh() ? '有未保存的更改' : 'Unsaved changes',
message: isZh() ? '笔记编辑器中尚有未保存的内容，离开将放弃这些更改。' : 'Unsaved edits remain in the note editor. Leaving will discard them.',
confirmLabel: isZh() ? '放弃更改' : 'Discard',
kind: 'danger'
}).then((ok) => {
if (!ok) return;
globalThis.__V10_VILLAGE_NOTE_DIRTY__ = false;
tauri('set_window_dirty', { dirty: false });
postGalaxyMessage({ type: 'orbit-close-noteview-discard' });
onProceed?.();
});
return;
}
onProceed?.();
}
function postGalaxyMessage(msg) {
try {
const frame = document.querySelector('#folio-host')?.shadowRoot?.querySelector('iframe')
|| document.querySelector('#folio-stage iframe');
frame?.contentWindow?.postMessage?.(msg, globalThis.location?.origin || '*');
if (msg?.type === 'orbit-flight-core') {
frame?.focus?.();
frame?.contentWindow?.focus?.();
}
} catch (_) {}
}
function syncFlyBtn() {
const btn = document.getElementById('notes-fly-btn');
if (!btn) return;
btn.setAttribute('aria-pressed', String(galaxyFlightActive));
btn.className = `btn btn--xs ${galaxyFlightActive ? 'btn--soft is-armed' : 'btn--primary'}`;
const sp = btn.querySelector('span');
if (sp) sp.textContent = galaxyFlightActive ? (isZh() ? '退出飞行' : 'Exit Fly') : (isZh() ? '星际飞行' : 'Fly');
}
function navigate(view, sub = '', historyMode = 'push') {
if (hasAnyDirtyNote()) {
guardDirtyNote(() => navigate(view, sub, historyMode));
return;
}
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
function taskCounts() {
const s = getStore();
const st = s.stats();
const ts = s.todoStats?.() || { open: 0, overdue: 0 };
return [st.open + ts.open, st.overdue + ts.overdue];
}
function renderSidebar() {
const sb = document.getElementById('sidebar');
if (!sb) return;
destroySeasonalLoopLazy();
clear(sb);
const [openTasks, overdueTasks] = taskCounts();
if (document.documentElement.getAttribute('data-tauri') === '1') {
sb.appendChild(el('div', { className: 'sidebar__drag', 'data-tauri-drag-region': '' }));
}
const brandMark = el('span', { className: 'brand__mark' },
createPixelLandscapeMark(28)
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
}, icon('close', 16))
));
const zh = isZh();
const profSt = getStore()?.settings?.() || {};
const profAv = typeof profSt.userAvatar === 'string' && /^data:image\//i.test(profSt.userAvatar) ? profSt.userAvatar : '';
const profG = profSt.userGender === 'female' ? 'female' : (profSt.userGender === 'male' ? 'male' : '');
const profName = String(profSt.displayName || '').trim() || (zh ? '个人档案' : 'Profile');
const profSub = profG === 'female' ? (zh ? '女生形象 · 头像设置' : 'Female · Edit Profile')
: (profG === 'male' ? (zh ? '男生形象 · 头像设置' : 'Male · Edit Profile') : (zh ? '设置头像与性别' : 'Avatar & Gender'));
const profThumb = profAv
? el('img', { src: profAv, alt: profName, style: { width: '26px', height: '26px', borderRadius: '8px', border: '1px solid var(--border)', objectFit: 'cover', flex: '0 0 auto' } })
: createPixelIcon(profG === 'female' ? 'avatarFemale' : (profG === 'male' ? 'avatarMale' : 'avatarUser'), 20);
sb.appendChild(el('button', {
type: 'button',
className: 'navitem',
'data-testid': 'sidebar-user-btn',
'data-tip': profName,
style: { padding: '7px 8px', border: '1px solid var(--border)', marginBottom: '4px' },
onClick: () => withStudy((stMod) => stMod.openUserProfileModal?.(() => renderShell()))
},
profThumb,
el('div', { className: 'stack user-chip__text', style: { gap: '0px', minWidth: '0', textAlign: 'left' } },
el('span', { className: 'navitem__label truncate', text: profName }),
el('span', { className: 'cmdk__meta truncate', style: { fontSize: '10.5px' }, text: profSub })
)));
const list = el('div', 'navlist');
const mods = getSidebarModules(getStore());
for (const mod of mods) {
const isActive = route.view === mod.view && (mod.kind === 'tool' ? route.sub === mod.sub : !route.sub || mod.view !== 'study');
const badge = mod.id === 'tasks' && openTasks > 0
? el('span', { className: `navitem__badge${overdueTasks ? ' is-alert' : ''}`, text: String(openTasks) })
: null;
list.appendChild(el('button', {
type: 'button',
className: `navitem${isActive ? ' is-active' : ''}`,
dataset: { view: mod.view, module: mod.id },
'data-testid': `sidebar-mod-${mod.id}`,
onClick: () => {
if (mod.kind === 'tool') { setDrawer(false); navigate(mod.view, mod.sub); }
else onNavTabClick(mod.view);
}
}, icon(mod.icon, 16), el('span', { className: 'navitem__label', text: getManifestLabel(mod, zh) }), badge));
}
sb.appendChild(list);
sb.appendChild(el('div', 'sidebar__spacer'));
sb.appendChild(el('div', 'sidebar__footer',
el('button', {
type: 'button',
className: 'navitem sidebar__customize',
'data-testid': 'sidebar-customize-btn',
onClick: () => withStudy((s) => s.openWidgetCustomizer?.(getStore(), () => renderShell(), 'sidebar'))
}, icon('plus', 15), el('span', { className: 'navitem__label', text: t('nav_customize') })),
el('button', {
type: 'button',
className: `navitem${route.view === 'settings' ? ' is-active' : ''}`,
dataset: { view: 'settings' },
onClick: () => navigate('settings')
}, icon('settings', 16), el('span', { className: 'navitem__label', text: t('nav_settings') }))
));
}
function renderTabbar() {
const tb = document.getElementById('tabbar');
if (!tb) return;
clear(tb);
for (const [id, ic, key] of MOBILE_PRIMARY_TABS) {
tb.appendChild(el('button', {
type: 'button',
className: `tabbar__btn${route.view === id ? ' is-active' : ''}`,
dataset: { view: id },
'aria-label': t(key),
onClick: () => onNavTabClick(id)
}, icon(ic, 18), el('span', { className: 'tabbar__label', text: t(key) })));
}
tb.appendChild(el('button', {
type: 'button',
className: 'tabbar__btn',
'data-testid': 'tabbar-more-btn',
'aria-label': t('menu'),
onClick: () => setDrawer(!drawerOpen)
}, icon('menu', 18), el('span', { className: 'tabbar__label', text: t('menu') })));
}
function viewSubtitle() {
const u = getU();
if (route.view === 'home') return t('home_sub');
if (route.view === 'today') return u.formatDateLong(u.today(), isZh() ? 'zh' : 'en');
if (route.view === 'tasks') return t('quick_ph');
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
guardDirtyNote(() => {
setNotesModePref(notesMode === 'list' ? 'galaxy' : 'list');
renderShell();
});
}
}, notesMode === 'list' ? icon('orbit', 15) : null, el('span', {
text: notesMode === 'list' ? t('notes_to_galaxy') : t('notes_to_list')
}))
: null;
const flyBtn = (route.view === 'notes' && notesMode === 'galaxy')
? el('button', {
type: 'button',
id: 'notes-fly-btn',
'data-testid': 'notes-topbar-fly-btn',
'aria-pressed': String(galaxyFlightActive),
className: `btn btn--xs ${galaxyFlightActive ? 'btn--soft is-armed' : 'btn--primary'}`,
onClick: () => postGalaxyMessage({ type: 'orbit-flight-core' })
}, icon('orbit', 15), el('span', { text: galaxyFlightActive ? (isZh() ? '退出飞行' : 'Exit Fly') : (isZh() ? '星际飞行' : 'Fly') }))
: null;
const qWarn = syncSt.phase === 'quarantined' || Boolean(getStore()?.dataHealth?.()?.syncBlocked);
const syncBtn = el('button', {
type: 'button',
id: 'sync-btn',
className: `iconbtn${qWarn ? ' is-armed' : ''}`,
'aria-label': t('set_sync'),
title: qWarn ? 'Sync Paused (Safe Desync)' : (syncSt.code ? (syncSt.e2ee ? 'Synced (E2EE)' : 'Synced') : t('set_sync')),
onClick: () => navigate('settings', 'sync')
}, icon('cloud', 16));
const themeBtn = el('button', {
type: 'button',
className: 'iconbtn',
'aria-label': t('set_theme'),
onClick: () => {
const order = ['auto', 'light', 'dark', 'midnight', 'oled'];
const cur = getThemePref();
const idx = order.indexOf(cur);
setTheme(order[(idx + 1) % order.length]);
}
}, icon(getThemePref() === 'light' ? 'sun' : 'moon', 16));
const cmdBtn = el('button', {
type: 'button',
className: 'iconbtn',
'aria-label': t('search'),
title: isMacOs() ? '⌘K' : 'Ctrl+K',
onClick: () => openCommandPaletteLazy((v, sub) => navigate(v, sub))
}, icon('search', 16));
const titlesEl = el('div', 'topbar__titles',
el('h1', { id: 'topbar-title', className: 'topbar__title', text: t(`nav_${route.view}`) }),
el('span', { id: 'topbar-sub', className: 'topbar__sub', text: viewSubtitle() })
);
bar.appendChild(titlesEl);
const alarmBtn = createTopbarAlarmButton();
const notifBtn = createTopbarNotifButton(navigate);
const fluxOn = document.documentElement.getAttribute('data-flux') === '1';
const fluxBtn = el('button', {
type: 'button',
'data-testid': fluxOn ? 'flux-restore-btn' : 'flux-toggle-btn',
className: `btn btn--xs flux-btn${fluxOn ? ' btn--soft is-armed' : ''}`,
'aria-label': fluxOn ? (isZh() ? '恢复特效' : 'Restore Effects') : (isZh() ? '省电模式' : 'Flux Mode'),
onClick: () => withStudy((s) => s.setFluxMode?.(!fluxOn, { store: getStore(), onRefresh: () => renderShell() }))
}, el('span', { text: fluxOn ? (isZh() ? '恢复' : 'Restore') : (isZh() ? '省电' : 'Flux') }));
bar.appendChild(el('div', 'topbar__actions', flyBtn, modeBtn, fluxBtn, notifBtn, alarmBtn, cmdBtn, syncBtn, themeBtn));
}
function renderCurrentView(keepScroll) {
const root = document.getElementById('view-root');
if (!root) return;
const sc = keepScroll ? (root.scrollTop || 0) : 0;
const winY = keepScroll ? (globalThis.scrollY || document.documentElement?.scrollTop || 0) : 0;
const resetTop = () => {
root.scrollTop = 0;
if (document.documentElement) document.documentElement.scrollTop = 0;
if (document.body) document.body.scrollTop = 0;
globalThis.scrollTo?.(0, 0);
};
if (!keepScroll) resetTop();
if (activeScope) activeScope.dispose();
activeScope = new ViewScope();
const notesMode = route.view === 'notes' ? getNotesModePref() : '';
document.body.setAttribute('data-view', route.view);
if (notesMode) document.body.setAttribute('data-notes-mode', notesMode);
else document.body.removeAttribute('data-notes-mode');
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
activateGalaxyStageShell(folioStageEl);
return;
}
galaxyFlightActive = false;
if (folioStageEl) {
folioStageEl.classList.add('folio-stage--hidden');
folioStageEl.setAttribute('aria-hidden', 'true');
folioStageEl.inert = true;
}
getChunk('notes')?.setOfficialEditorState?.(false, null);
globalThis.__V10_VILLAGE_NOTE_DIRTY__ = false;
getFolioHost()?.pause?.();
root.className = 'main';
const inner = el('div', 'main__inner');
if (!keepScroll) inner.classList.add('is-entering');
const ctx = {
sub: route.sub,
scope: activeScope,
navigate: (v, sub) => navigate(v, sub),
setSub: (nextSub) => { route.sub = String(nextSub || ''); },
refreshChrome: () => { renderSidebar(); renderTopbar(); renderTabbar(); }
};
let viewEl;
try {
const map = {
home: renderHomeView,
today: (c) => renderStudySlot((s) => s.renderToday?.(c), c),
tasks: (c) => renderStudySlot((s) => s.renderTasks?.(c), c),
timetable: (c) => renderStudySlot((s) => s.renderTimetable?.(c), c),
notes: (c) => renderFastNotesListShell(() => { setNotesModePref('galaxy'); renderShell(); }, c),
study: (c) => renderStudySlot((s) => s.renderStudy?.(c), c),
settings: (c) => renderStudySlot((s) => s.renderSettings?.(() => {
renderSidebar();
renderTopbar();
renderTabbar();
renderCurrentView(true);
}, c), c)
};
viewEl = (map[route.view] || renderHomeView)(ctx);
} catch (err) {
recordCrashSeal(err, { route: route.view, type: 'view_render' });
viewEl = el('div', { className: 'card card--pad stack', 'data-testid': 'crash-recovery-card' },
el('div', { className: 'card__title', text: isZh() ? '页面渲染出现异常' : 'View could not render' }),
el('p', { className: 'cmdk__meta', text: isZh() ? '本地数据安全无恙。可重新加载视图或复制诊断封签用于排查。' : 'Your local records remain safe. Reload the view or copy the local diagnostic seal.' }),
el('div', { className: 'row row--wrap' },
el('button', { type: 'button', className: 'btn btn--sm btn--primary', text: isZh() ? '重新加载视图' : 'Reload View', onClick: () => renderShell() }),
el('button', {
type: 'button',
className: 'btn btn--sm',
text: isZh() ? '复制诊断封签' : 'Copy Crash Seal',
onClick: () => {
try { globalThis.navigator?.clipboard?.writeText?.(formatDiagnosticSeal()); } catch (_) {}
showToast(t('toast_saved'), 'ok');
}
})
)
);
}
inner.appendChild(viewEl);
root.appendChild(inner);
if (keepScroll) {
if (sc > 0) root.scrollTop = sc;
if (winY > 0) globalThis.scrollTo?.(0, winY);
} else {
resetTop();
}
}
function syncBadge() {
const b = document.querySelector('#sidebar .navitem[data-view="tasks"]');
if (!b) return;
const [n, od] = taskCounts();
let badge = b.querySelector('.navitem__badge');
if (n > 0) {
if (!badge) { badge = el('span', 'navitem__badge'); b.appendChild(badge); }
badge.className = `navitem__badge${od ? ' is-alert' : ''}`;
badge.textContent = String(n);
} else badge?.remove?.();
}
let ime = false;
function canRefreshView() {
const r = document.getElementById('view-root');
const a = document.activeElement;
return !isDialogOpen() && !hasAnyDirtyNote() && !ime &&
!(a && r?.contains(a) && a.matches?.('input:not([type="checkbox"]):not([type="radio"]):not([type="button"]),textarea,[contenteditable="true"]'));
}
function renderShell() {
closePixelPopovers();
renderSidebar();
renderTopbar();
renderTabbar();
renderCurrentView();
}
function registerServiceWorker() {
if (globalThis.__TAURI_INTERNALS__ || !('serviceWorker' in navigator)) return;
const proto = globalThis.location?.protocol || '';
if (proto !== 'http:' && proto !== 'https:') return;
try {
const sw = navigator.serviceWorker;
const had = Boolean(sw.controller);
let okReload = false;
let prompted = false;
sw.addEventListener('controllerchange', () => {
if (had && okReload) { okReload = false; globalThis.location.reload(); }
});
const onWait = (reg) => {
const w = reg?.waiting;
if (!w || prompted) return;
if (performance.now() < 12000 && !getFocusState()?.running && canRefreshView()) {
okReload = true;
w.postMessage({ type: 'SKIP_WAITING' });
return;
}
prompted = true;
showToast(t('sw_update_ready'), 'ok', {
label: t('sw_reload_now'),
duration: 15000,
onClick: () => {
getChunk('notes')?.flushInstantNotes?.();
guardDirtyNote(() => { okReload = true; w.postMessage({ type: 'SKIP_WAITING' }); });
}
});
};
sw.register(withRelayUrl('sw.js')).then((reg) => {
reg.update().catch(() => {});
if (reg.waiting) onWait(reg);
reg.addEventListener?.('updatefound', () => {
const nw = reg.installing;
nw?.addEventListener?.('statechange', () => {
if (nw.state === 'installed' && sw.controller) onWait(reg);
});
});
}).catch(() => {});
} catch (_) {}
}
async function boot() {
const store = getStore();
const sync = getSync();
let winMode = '';
let winParams = null;
try {
winParams = new URLSearchParams(globalThis.location?.search || '');
winMode = winParams.get('window') || '';
} catch (_) {}
installCompatibilityGlobals();
const docEl = document.documentElement;
docEl.setAttribute('data-platform', isMacOs() ? 'macos' : (isWinOs() ? 'windows' : 'linux'));
try {
if (globalThis.localStorage?.getItem?.('landscape.flux_mode.v1') === '1') docEl.setAttribute('data-flux', '1');
} catch (_) {}
if (globalThis.__TAURI_INTERNALS__) {
docEl.setAttribute('data-tauri', '1');
tauri('set_window_dirty', { dirty: false });
}
await store.hydrateAsync().catch(() => { store.init(); });
if (winMode !== 'capture') {
try {
const prevLogins = Number(globalThis.localStorage?.getItem?.('landscape.login_count.v1') || '0') || 0;
globalThis.localStorage?.setItem?.('landscape.login_count.v1', String(prevLogins + 1));
} catch (_) {}
}
initPixelControls();
initCrashSeal();
initLang();
initThemeWatcher();
registerChunk('core', {
el,
clear,
icon,
createPixelIcon,
t,
isZh,
showToast,
openDialog,
confirmDialog,
storeRef: store,
syncRef: sync,
getStore,
getSync,
getU,
navigate: (v, sub) => navigate(v, sub),
refresh: () => renderShell(),
getFocusState,
updateAlarmBadge,
updateNotifBadge,
openSubjectsManager: () => withStudy((s) => s.openSubjectsManager?.(() => renderShell())),
ensureNotesDesk: ensureNotesDeskLoaded
});
const finishBoot = () => {
if (IS_RELEASE_BUILD) {
['Store', 'SYNC', 'U', 'UI', 'App'].forEach((k) => {
try { if (globalThis[k] && typeof globalThis[k] === 'object') Object.freeze(globalThis[k]); } catch (_) {}
});
}
globalThis.__spBooted = true;
globalThis.__hideBoot?.();
};
globalThis.addEventListener?.('beforeunload', (e) => {
const desk = getChunk('notes');
desk?.flushInstantNotes?.();
if (hasAnyDirtyNote()) {
e.preventDefault();
e.returnValue = '';
}
});
globalThis.__onTauriCloseRequested = () => {
getChunk('notes')?.flushInstantNotes?.();
guardDirtyNote(() => tauri('force_close_window', {}));
};
if (winMode === 'capture') {
const de = document.documentElement;
[['window-mode', 'capture'], ['snow', '0'], ['seasonal', '0']].forEach(([k, v]) => de.setAttribute(`data-${k}`, v));
['sidebar', 'topbar', 'tabbar', 'pixel-snow-canvas'].forEach((k) => document.getElementById(k)?.remove());
const viewRoot = document.getElementById('view-root');
if (viewRoot) {
clear(viewRoot);
const qcWidget = renderOmnibarWidget({
mode: 'capture',
store,
u: getU(),
zh: isZh(),
onCommitted: (res) => { if (!res?.stayOpen) tauri('hide_quick_capture', {}); },
onHeightChange: (h) => tauri('resize_quick_capture', { height: h }),
onPinChange: (pinned) => tauri('set_quick_capture_pinned', { pinned }),
onEscape: () => tauri('hide_quick_capture', {})
});
const titleStrong = el('strong', { text: isZh() ? 'Vanir · 随手速记' : 'Vanir Quick Capture', 'data-tauri-drag-region': 'true' });
const shortcutBadge = el('span', { className: 'chip mono', text: fmtShortcut(store.settings().quickCaptureShortcut) });
const qcShell = el('div', {
className: 'qc-win stack',
'data-testid': 'quick-capture-window',
style: { width: '100%', boxSizing: 'border-box', overflowX: 'hidden' }
},
el('div', { className: 'row row--between qc-win__head', 'data-tauri-drag-region': 'true' },
el('div', { className: 'row', 'data-tauri-drag-region': 'true' },
createPixelLandscapeMark(20),
titleStrong
),
shortcutBadge
),
qcWidget.el
);
viewRoot.appendChild(qcShell);
const syncCaptureMeta = () => {
const st = store.settings();
setLang(st.lang || 'en', false);
titleStrong.textContent = isZh() ? 'Vanir · 随手速记' : 'Vanir Quick Capture';
shortcutBadge.textContent = fmtShortcut(st.quickCaptureShortcut);
qcWidget.refresh?.();
};
let syncTimer = null;
store.on?.((evt) => {
if (evt?.type === 'change' && evt.collection !== 'subjects' && evt.collection !== 'settings') return;
if (syncTimer) clearTimeout(syncTimer);
syncTimer = setTimeout(syncCaptureMeta, 50);
});
globalThis.__onQuickCaptureSummoned = () => {
syncCaptureMeta();
qcWidget.focusPreserveDraft();
};
qcWidget.focusPreserveDraft();
}
sync.init();
ensureNlpLoaded();
finishBoot();
return;
}
if (winMode === 'note' && winParams?.get('noteId')) {
document.documentElement.setAttribute('data-window-mode', 'note');
const noteId = winParams.get('noteId');
sync.init();
ensureNotesDeskLoaded().then((ok) => {
const desk = ok ? getChunk('notes') : null;
if (desk?.openOfficialEditor) desk.openOfficialEditor({ noteId, standalone: true, allowEmpty: true });
else document.getElementById('view-root')?.appendChild(el('button', { type: 'button', className: 'btn btn--sm btn--primary', text: t('sw_reload_now'), onClick: () => globalThis.location?.reload?.() }));
finishBoot();
}, () => finishBoot());
return;
}
let scrim = document.getElementById('sidebar-scrim');
if (!scrim) {
scrim = el('div', { id: 'sidebar-scrim', className: 'sidebar-scrim', onClick: () => setDrawer(false) });
(document.getElementById('app') || document.body).appendChild(scrim);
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
let pendCols = null;
let pendAll = false;
let pendView = false;
let queued = false;
const flushRefresh = () => {
queued = false;
syncBadge();
if (!canRefreshView()) { pendView = true; return; }
const cols = pendAll ? null : pendCols;
pendCols = null; pendAll = false; pendView = false;
setLang(store.settings().lang || 'en', false);
applyThemeAttributes();
renderSidebar();
renderTopbar();
if (shouldRefreshView(route.view, cols)) renderCurrentView(true);
};
const queueRefresh = (cols) => {
if (Array.isArray(cols) && cols.length) pendCols = (pendCols || []).concat(cols);
else pendAll = true;
if (!queued) { queued = true; queueMicrotask(flushRefresh); }
};
const vr = document.getElementById('view-root');
if (vr) {
vr.oncompositionstart = () => { ime = true; };
vr.oncompositionend = () => { ime = false; if (pendView) setTimeout(flushRefresh, 0); };
vr.addEventListener('focusout', () => { if (pendView) setTimeout(flushRefresh, 0); });
}
setOnDialogsClosed(() => { if (pendView || pendAll || pendCols) setTimeout(flushRefresh, 0); });
subscribeFocusChange((k) => { if (k === 'complete') queueRefresh(['studySessions', 'homework', 'todos']); });
store.on((evt) => {
if (evt?.type === 'remote') queueRefresh(evt.collections || null);
else if (evt?.type === 'change') {
if (evt.collection === 'homework' || evt.collection === 'todos') syncBadge();
} else if (evt?.type === 'reload') {
withStudy((s) => { s.resetTodayState?.(); s.resetTasksViewState?.(); s.resetNotesFilterState?.(); });
renderShell();
} else if (evt?.type === 'settings') {
setLang(store.settings().lang || 'en', false);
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
if (hasAnyDirtyNote()) {
try { globalThis.history.replaceState(null, '', formatHash(route.view, route.sub)); } catch (_) {}
guardDirtyNote(() => navigate(next.view, next.sub, 'push'));
return;
}
route.view = next.view;
route.sub = next.sub;
renderShell();
});
globalThis.addEventListener?.('message', (ev) => {
const origin = globalThis.location?.origin;
if (ev.origin !== origin && ev.origin !== 'null') return;
if (ev.data?.type === 'orbit-engine-state') {
galaxyFlightActive = Boolean(ev.data.flightActive);
syncFlyBtn();
}
});
const GALAXY_KEYS = new Set(['w', 'a', 's', 'd', 'q', 'e', 'f', 'b', 'shift', 'escape', ' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright']);
const forwardGalaxyKey = (phase, e) => {
if (route.view !== 'notes' || getNotesModePref() !== 'galaxy' || isDialogOpen() || e.metaKey || e.ctrlKey || e.altKey) return;
const tgt = e.target;
if (tgt?.isContentEditable || tgt?.closest?.('input,textarea,select,[contenteditable="true"],[contenteditable=""]')) return;
const kl = String(e.key || '').toLowerCase();
if (!GALAXY_KEYS.has(kl)) return;
if (galaxyFlightActive && (kl === ' ' || kl.startsWith('arrow'))) e.preventDefault();
postGalaxyMessage({ type: 'orbit-key', phase, key: e.key });
};
globalThis.addEventListener('keydown', (e) => {
if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
e.preventDefault();
openCommandPaletteLazy((v, sub) => navigate(v, sub));
return;
}
forwardGalaxyKey('down', e);
});
globalThis.addEventListener('keyup', (e) => forwardGalaxyKey('up', e));
if (IS_RELEASE_BUILD && globalThis.__TAURI_INTERNALS__) {
globalThis.addEventListener?.('contextmenu', (e) => {
if (!e?.target?.closest?.('input, textarea, [contenteditable]')) {
e.preventDefault();
}
});
}
renderShell();
const obWait = maybeLaunchOnboardingLazy({ navigate: (v, sub) => navigate(v, sub), refresh: () => renderShell() });
if (obWait && typeof obWait.then === 'function') obWait.then(finishBoot, finishBoot);
else finishBoot();
hydrateAmbientStudy();
withStudy((s) => { s.recordUsageHeartbeat?.(); s.startUsageTracker?.(); });
try {
if (globalThis.localStorage?.getItem?.('sp.v10.instant_notes.v1')?.includes('"open":true')) ensureNotesDeskLoaded();
} catch (_) {}
const scPref = store.settings().quickCaptureShortcut;
const defSc = isMacOs() ? 'Alt+Space' : 'CmdOrCtrl+Shift+Space';
if (globalThis.__TAURI_INTERNALS__?.invoke && scPref !== undefined && scPref !== defSc) {
tauri('configure_quick_capture_shortcut', { accelerator: scPref || null });
}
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