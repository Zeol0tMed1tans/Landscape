/* Landscape — sync relay + static host.
 *
 * One process, two jobs:
 *   1. serve the web app (app/**)
 *   2. be the real-time sync relay the laptop and phone talk to
 *
 * Zero npm dependencies — only Node built-ins — so it starts instantly in any
 * sandbox. State is kept in memory and mirrored to disk (.data/rooms/*.ndjson)
 * so a restart does not lose the room. Even if the disk is wiped, the clients
 * are local-first and re-seed an empty room from their own full dataset.
 *
 * Durability, in order of how much it can survive:
 *   - every accepted push is fsync'd before the client is told "ok"
 *   - a torn final line (power loss mid-append) is repaired on the next load
 *   - a daily gzip snapshot of every room is kept for 14 days, and is used to
 *     restore a room whose live file has gone missing
 *   - the clients themselves hold the full dataset and re-seed an empty room
 * No single one of those is a guarantee; together they mean there is no
 * ordinary failure that loses a record.
 *
 * Protocol (must match app/js/sync.js → relayTransport):
 *   POST /api/sync/handshake  { code, device, deviceId }  -> { ok, code, room, cursor, devices, ... }
 *   POST /api/sync/push       { code, device, rows:[...] } -> { ok, seq:[...], cursor }
 *   GET  /api/sync/pull       ?code=&since=&limit=         -> { rows:[...], cursor, logLength }
 *   GET  /api/sync/stream     ?code=                       -> SSE, event "changed"
 *   POST /api/sync/rekey      { code }                     -> { ok, code, changed }   (old code -> new)
 *   POST /api/sync/device     { code, op, deviceId, name } -> { ok, devices, deviceCount }
 *   GET  /api/sync/room       ?code=                       -> { ok, code, devices, count, created }
 *   GET  /api/health                                        -> { ok, uptime, rooms, backups }
 *
 * Env: PORT (required by the platform), HOST (default 0.0.0.0), DATA_DIR
 */
'use strict';

var http = require('http');
var https = require('https');
var net = require('net');
var fs = require('fs');
var path = require('path');
var crypto = require('crypto');
var zlib = require('zlib');

var PORT = (process.env.PORT !== undefined && process.env.PORT !== '') ? Number(process.env.PORT) : 3000;
var HOST = process.env.HOST || '0.0.0.0';
var TRUST_PROXY = process.env.TRUST_PROXY === '1' || process.env.TRUST_PROXY === 'true';
var TRUSTED_PROXY_RAW = String(process.env.TRUSTED_PROXY_CIDRS || '127.0.0.1/8,::1/128');
var ALLOWED_ORIGINS = String(process.env.VANIR_ALLOWED_ORIGINS || '').split(',').map(function (x) { return x.trim().replace(/\/+$/, ''); }).filter(Boolean);
var PUBLIC_ORIGIN_RAW = String(process.env.VANIR_PUBLIC_ORIGIN || '').trim().replace(/\/+$/, '');
var PUBLIC_ORIGIN = /^https?:\/\/[^/\s]+$/.test(PUBLIC_ORIGIN_RAW) ? PUBLIC_ORIGIN_RAW : '';
var TLS_CERT_PATH = String(process.env.VANIR_TLS_CERT || '').trim();
var TLS_KEY_PATH = String(process.env.VANIR_TLS_KEY || '').trim();
var TLS_DIR = String(process.env.VANIR_TLS_DIR || '').trim();
var HTTP_REDIRECT_PORT = process.env.VANIR_HTTP_REDIRECT_PORT ? Number(process.env.VANIR_HTTP_REDIRECT_PORT) : 0;
var BLOCKLIST_FILE = String(process.env.VANIR_BLOCKLIST_FILE || '').trim();
var ALLOWLIST_RAW = String(process.env.VANIR_ALLOWLIST_CIDRS || '').trim();

function parseReqUrl(rawUrl) {
  var u = new URL(rawUrl || '/', 'http://localhost');
  var query = Object.create(null);
  u.searchParams.forEach(function (v, k) {
    if (!(k in query)) query[k] = v;
  });
  return { pathname: u.pathname || '/', query: query };
}
var ROOT = __dirname;
var APP_DIR = process.env.LANDSCAPE_APP_DIR ? path.resolve(process.env.LANDSCAPE_APP_DIR) : path.join(ROOT, 'app');
var RELEASE_MODE = process.env.LANDSCAPE_RELEASE === '1' || process.env.NODE_ENV === 'production';
var DATA_DIR = process.env.DATA_DIR || path.join(ROOT, '.data');
var ROOM_DIR = path.join(DATA_DIR, 'rooms');
var FILES_DIR = path.join(DATA_DIR, 'files');
var BACKUP_DIR = path.join(DATA_DIR, 'backups');
var PERMANENT_BACKUP_DIR = path.join(BACKUP_DIR, 'permanent');
var TELEMETRY_DIR = path.join(DATA_DIR, 'telemetry');
var ALIAS_FILE = path.join(DATA_DIR, 'aliases.json');

var STARTED = Date.now();

try { fs.mkdirSync(ROOM_DIR, { recursive: true }); } catch (e) {}
try { fs.mkdirSync(FILES_DIR, { recursive: true }); } catch (e) {}
try { fs.mkdirSync(BACKUP_DIR, { recursive: true }); } catch (e) {}
try { fs.mkdirSync(PERMANENT_BACKUP_DIR, { recursive: true }); } catch (e) {}

/* ------------------------------------------------------------------ */
/* Rooms                                                               */
/* ------------------------------------------------------------------ */
/* A room keeps two structures:
 *   byKey — the LIVE view (tombstones removed), used for counts
 *   log   — every row ever written, ordered by seq, tombstones INCLUDED.
 *           pull() reads the log, otherwise a delete could never reach a
 *           device that was offline when it happened.
 * row = { seq, collection, record_id, rev, device, deleted, payload, at }
 */
var rooms = new Map();

/* ------------------------------------------------------------------ */
/* Capacity limits                                                     */
/* ------------------------------------------------------------------ */
/* These are the numbers that decide whether the relay still behaves at
   assembly-hall scale. Five hundred students is 500 rooms and roughly 500
   open SSE streams; the limits below are set so that the worst case stays
   inside a small container instead of growing until the process dies.

   Sized for a 500-person cohort with headroom: 2,000 rooms is four students
   per seat, and 1,200 concurrent requests is more than one request per
   student in flight at once. A room is only resident while someone is using
   it; idle rooms are paged out to disk.

     MAX_LIVE_ROWS   refuse a room that tries to hold more records than a
                     single student could plausibly have. This is the only
                     hard refusal: it protects every other room.
     MAX_LOG_ROWS    the most history kept per room. Live rows are always
                     kept, so a fresh device can still bootstrap.
     ROOM_IDLE_MS    a room untouched for this long is written out and
                     dropped from memory. Reloading it is one small read.
     MAX_ROOMS       a hard ceiling on resident rooms, evicted LRU.
     MAX_INFLIGHT    concurrent API requests. Beyond this the relay asks the
                     client to come back rather than queueing forever.
     MIN_CODE_LEN    the shortest sync code allowed to CREATE a new room.
     MAX_DEVICES     devices that may be attached to one pairing code. */
var MAX_LIVE_ROWS = 30000;
var MAX_LOG_ROWS = 30000;
var ROOM_IDLE_MS = 30 * 60 * 1000;
var MAX_ROOMS = 2000;
var MAX_INFLIGHT = 1200;
var MIN_CODE_LEN = 8;
var MAX_DEVICES = 20;
var CODE_RE = /^[a-z]{4}-[a-z]{4}-[a-z]{4}$/;

var inflight = 0;

/* A sync code is an invitation, so the obvious courtesies apply: surrounding
   whitespace is not part of it, and its case is not part of it either.
   Lower-casing is not cosmetic — on Windows and macOS the filesystem is
   case-insensitive, so "SAM-…" and "sam-…" would otherwise be two rooms in
   memory fighting over one file on disk. */
function safeCode(code) {
  var c = String(code || '').trim().toLowerCase();
  if (!c) return '';
  if (c.length > 128) c = c.slice(0, 128);
  return c.replace(/[^A-Za-z0-9._:-]/g, '');   // keep filenames safe
}

/* ------------------------------------------------------------------ */
/* Pairing codes                                                       */
/* ------------------------------------------------------------------ */
/* The current format is xxxx-xxxx-xxxx, every x a random lower-case
   letter: 26^12 ≈ 9.5 × 10^16 codes. It carries no product name, so a code
   reveals nothing about what it belongs to.

   Older rooms were created with codes that began with the product name. Those
   codes still exist on real devices, and a rekey must not disconnect anyone —
   so an old code is never invalidated, it is *aliased* to its new one and both
   resolve to the same room forever. */
var CODE_ALPHABET = 'abcdefghijklmnopqrstuvwxyz';

function randomCode() {
  var out = '';
  for (var g = 0; g < 3; g++) {
    if (g) out += '-';
    for (var i = 0; i < 4; i++) out += CODE_ALPHABET[crypto.randomInt(CODE_ALPHABET.length)];
  }
  return out;
}

function isCurrentCode(c) { return CODE_RE.test(c); }

/* old code -> new code. Written once, never removed: an installed phone that
   still has the old code must keep reaching the same room. */
var aliases = Object.create(null);

function loadAliases() {
  try {
    var raw = fs.readFileSync(ALIAS_FILE, 'utf8');
    var o = JSON.parse(raw);
    if (o && typeof o === 'object') {
      Object.keys(o).forEach(function (k) {
        if (typeof o[k] === 'string') aliases[safeCode(k)] = safeCode(o[k]);
      });
    }
  } catch (e) { /* first boot, or an unreadable file: no aliases yet */ }
}

function saveAliases() {
  try {
    var tmp = ALIAS_FILE + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(aliases, null, 0));
    fs.renameSync(tmp, ALIAS_FILE);
  } catch (e) { console.error('[relay] could not write aliases', e.message); }
}

/* Follow an alias chain, bounded, so a corrupt file cannot loop. */
function resolveCode(code) {
  var c = safeCode(code);
  for (var i = 0; i < 4 && aliases[c]; i++) c = aliases[c];
  return c;
}

function codeTaken(c) {
  if (!c) return true;
  if (rooms.has(c)) return true;
  if (aliases[c]) return true;
  try { if (fs.existsSync(roomFile(c))) return true; } catch (e) {}
  try { if (fs.existsSync(fileRoomDir(c))) return true; } catch (e) {}
  return false;
}

function freshCode() {
  for (var i = 0; i < 40; i++) {
    var c = randomCode();
    if (!codeTaken(c)) return c;
  }
  /* 9.5 × 10^16 possibilities: reaching here means something is very wrong,
     so fall back to a longer code rather than returning a collision. */
  return randomCode() + '-' + randomCode();
}

/* The filename is a hex encoding of the code, not the code itself.
   Sanitising a code by replacing illegal characters with "_" is not
   injective — "a:b" and "a_b" would become the same file and two unrelated
   people would share a room. Hex cannot collide. */
function roomFile(code) {
  var c = safeCode(code);
  return path.join(ROOM_DIR, 'r-' + Buffer.from(c, 'utf8').toString('hex') + '.ndjson');
}

/* Rooms written by an earlier relay were stored under the sanitised code.
   Reading them still works: the first time a room is opened, an old file is
   moved to its new name. Nothing is rewritten, nothing is dropped. */
function legacyRoomFile(code) {
  var c = safeCode(code);
  return path.join(ROOM_DIR, c.replace(/[^A-Za-z0-9._-]/g, '_') + '.ndjson');
}

function adoptLegacyFile(code) {
  try {
    var file = roomFile(code);
    if (fs.existsSync(file)) return;
    var old = legacyRoomFile(code);
    if (old === file) return;
    if (fs.existsSync(old)) fs.renameSync(old, file);
  } catch (e) { /* keep going: a missing file just means an empty room */ }
}

/* ------------------------------------------------------------------ */
/* Devices attached to a code                                          */
/* ------------------------------------------------------------------ */
/* The code is the room; the devices are the things in it. A code may carry
   at most MAX_DEVICES, which is what stops a leaked code from being handed to
   a whole class. The registry is a small JSON file beside the room, written
   atomically, so the count survives a restart. */
function deviceFile(code) {
  return path.join(ROOM_DIR, 'd-' + Buffer.from(safeCode(code), 'utf8').toString('hex') + '.json');
}

function blankDevices() { return { created: new Date().toISOString(), devices: {} }; }

function readDevices(code) {
  var out = blankDevices();
  try {
    var raw = fs.readFileSync(deviceFile(code), 'utf8');
    var o = JSON.parse(raw);
    if (o && typeof o === 'object') {
      if (o.created) out.created = String(o.created);
      if (o.devices && typeof o.devices === 'object') out.devices = o.devices;
    }
  } catch (e) { /* a room with no registry yet is a room with no devices */ }
  return out;
}

function writeDevices(code, reg) {
  try {
    var file = deviceFile(code);
    var tmp = file + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(reg));
    fs.renameSync(tmp, file);
  } catch (e) { console.error('[relay] could not write device registry', e.message); }
}

function deviceList(reg) {
  return Object.keys(reg.devices).map(function (k) { return reg.devices[k]; })
    .sort(function (a, b) { return (b.last || 0) - (a.last || 0); });
}

/* An older client sends only a name. Hashing the name with the user agent
   gives it a stable identity, so it is counted once rather than once per
   request — without it, the 20-device cap could not be enforced for the
   installs that predate this build. */
function legacyDeviceId(name, req) {
  var ua = String((req && req.headers && req.headers['user-agent']) || '');
  return 'legacy-' + crypto.createHash('sha1').update(String(name || '') + '|' + ua).digest('hex').slice(0, 16);
}

var LEGACY_PLATFORMS = { android: 1, ios: 1, windows: 1, mac: 1, linux: 1 };

/* What kind of machine is asking. Deliberately a *kind*, not a brand: the
   device list is shared by every platform, and naming one vendor's phone or
   one vendor's desktop there reads as though the app belongs to that vendor.
   Old rooms still hold 'android' / 'ios' / 'mac' / 'windows' — the client maps
   those too, so nothing already stored has to be rewritten. */
function platformOf(req) {
  var ua = String((req && req.headers && req.headers['user-agent']) || '');
  if (/iPad|Tablet|PlayBook|Silk|(Android(?!.*Mobile))/i.test(ua)) return 'tablet';
  if (/iPhone|iPod|Android|Mobile|Windows Phone|IEMobile|BlackBerry/i.test(ua)) return 'phone';
  if (/Windows|Macintosh|Mac OS X|Linux|CrOS|X11/i.test(ua)) return 'computer';
  return 'web';
}

/* A name a person can tell apart in a list. Old clients send the owner's first
   name (or the old product name) as the device name; that is not a device name
   and it collides with every other machine the same person owns, so it is
   replaced with the kind of machine. A name the user typed is left alone. */
function cleanDeviceName(name, req) {
  var n = String(name || '').trim().slice(0, 60);
  var bare = /^(landscape|device|this device)$/i.test(n);
  var possessive = /^sam['\u2019]s?\s/i.test(n);
  if (!n || bare || possessive) {
    var kind = platformOf(req);
    if (kind === 'phone') return 'Phone';
    if (kind === 'tablet') return 'Tablet';
    if (kind === 'computer') return 'Computer';
    return 'Web browser';
  }
  return n;
}

/* Returns { ok, reg, device, added } or { ok:false, error:'device limit' }. */
function touchDevice(code, body, req) {
  var reg = readDevices(code);
  var name = cleanDeviceName(body && body.device, req);
  var id = String((body && body.deviceId) || '').slice(0, 64) || legacyDeviceId(name, req);
  var now = Date.now();
  var known = reg.devices[id];

  if (!known && Object.keys(reg.devices).length >= MAX_DEVICES) {
    return { ok: false, error: 'device limit', limit: MAX_DEVICES, devices: deviceList(reg), deviceCount: Object.keys(reg.devices).length };
  }

  var rec = known || { id: id, name: name, platform: platformOf(req), first: now, last: now };
  rec.name = name || rec.name;
  /* An old room recorded the vendor ('mac', 'ios'); the client still reads
     those, but a fresh handshake upgrades the record in place. */
  if (LEGACY_PLATFORMS[rec.platform]) rec.platform = platformOf(req);
  rec.platform = rec.platform || platformOf(req);
  rec.last = now;
  reg.devices[id] = rec;
  writeDevices(code, reg);
  return { ok: true, reg: reg, device: rec, added: !known, devices: deviceList(reg), deviceCount: Object.keys(reg.devices).length };
}

/* ------------------------------------------------------------------ */
/* Backups                                                             */
/* ------------------------------------------------------------------ */
/* A gzip copy of each room, once a day, kept for a fortnight. It is the
   answer to "the live file is gone" — a bad deploy, an emptied data
   directory, a half-written rename. Restoring is a gunzip, not a rebuild. */
var BACKUP_KEEP_DAYS = 14;
var backupState = { last: 0, files: 0, restored: 0, permanent: 0 };
var permArchiveTimers = Object.create(null);
var telemetryQueue = Promise.resolve();

function dayKey(ts) {
  var d = new Date(ts || Date.now());
  var p = function (n) { return String(n).padStart(2, '0'); };
  return d.getUTCFullYear() + '-' + p(d.getUTCMonth() + 1) + '-' + p(d.getUTCDate());
}

function backupDirFor(day) { return path.join(BACKUP_DIR, day); }

async function writePermanentArchive(file) {
  try {
    if (!file || !fs.existsSync(file)) return false;
    await fs.promises.mkdir(PERMANENT_BACKUP_DIR, { recursive: true });
    var buf = await fs.promises.readFile(file);
    if (!buf.length) return false;
    var zipped = await new Promise(function (resolve, reject) {
      zlib.gzip(buf, { level: 6 }, function (err, out) { if (err) reject(err); else resolve(out); });
    });
    var dest = path.join(PERMANENT_BACKUP_DIR, path.basename(file) + '.gz');
    await fs.promises.writeFile(dest + '.tmp', zipped);
    await fs.promises.rename(dest + '.tmp', dest);
    backupState.permanent++;
    return true;
  } catch (e) { return false; }
}

function schedulePermanentArchive(file, delayMs) {
  if (!file) return;
  if (permArchiveTimers[file]) return;
  permArchiveTimers[file] = setTimeout(function () {
    delete permArchiveTimers[file];
    writePermanentArchive(file);
  }, typeof delayMs === 'number' ? delayMs : 800);
  if (permArchiveTimers[file] && permArchiveTimers[file].unref) permArchiveTimers[file].unref();
}

function scrubTelemetryText(text) {
  var out = String(text || '');
  out = out.replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '[email]');
  out = out.replace(/https?:\/\/[^\s"'<>]+/gi, '[url]');
  out = out.replace(/\b\d{6,}\b/g, '[id]');
  out = out.replace(/(?:\+?\d[\d\s().-]{7,}\d)/g, '[phone]');
  return out.slice(0, 600);
}

async function backupOne(file, day) {
  try {
    var dir = backupDirFor(day);
    await fs.promises.mkdir(dir, { recursive: true });
    var dest = path.join(dir, path.basename(file) + '.gz');
    if (fs.existsSync(dest)) return false;
    var buf = await fs.promises.readFile(file);
    if (!buf.length) return false;
    /* Compression and disk I/O must never block a sync request. The old
       synchronous startup backup could pause the whole relay for seconds. */
    var zipped = await new Promise(function (resolve, reject) {
      zlib.gzip(buf, { level: 6 }, function (err, out) { if (err) reject(err); else resolve(out); });
    });
    await fs.promises.writeFile(dest + '.tmp', zipped);
    await fs.promises.rename(dest + '.tmp', dest);
    backupState.files++;
    return true;
  } catch (e) { return false; }
}

/* Run every six hours. Only files changed since the last snapshot are copied,
   and at most 400 per tick, so a 500-room cohort never stalls the relay. */
async function backupTick(force) {
  var day = dayKey();
  var since = force ? 0 : Date.now() - 6 * 60 * 60 * 1000;
  var count = 0;
  try {
    var names = await fs.promises.readdir(ROOM_DIR);
    for (var i = 0; i < names.length && count < 400; i++) {
      var n = names[i];
      if (!/\.(ndjson|json)$/.test(n)) continue;
      var full = path.join(ROOM_DIR, n);
      var st;
      try { st = await fs.promises.stat(full); } catch (e) { continue; }
      if (!force && st.mtimeMs < since) continue;
      if (await backupOne(full, day)) count++;
      await writePermanentArchive(full);
    }
    /* aliases are tiny and absolutely must survive: without them an old code
       stops reaching its room. */
    if (fs.existsSync(ALIAS_FILE)) {
      await backupOne(ALIAS_FILE, day);
      await writePermanentArchive(ALIAS_FILE);
    }
    backupState.last = Date.now();
  } catch (e) { /* a backup that fails must never take the relay down */ }

  /* Prune old days. */
  try {
    var days = (await fs.promises.readdir(BACKUP_DIR)).filter(function (d) { return /^\d{4}-\d{2}-\d{2}$/.test(d); }).sort();
    while (days.length > BACKUP_KEEP_DAYS) {
      var old = path.join(BACKUP_DIR, days.shift());
      await fs.promises.rm(old, { recursive: true, force: true });
    }
  } catch (e) {}
  return count;
}

/* Newest snapshot for one room file, or null. */
function newestBackup(fileName) {
  var best = null;
  var bestMtime = -1;
  try {
    var perm = path.join(PERMANENT_BACKUP_DIR, fileName + '.gz');
    if (fs.existsSync(perm)) {
      best = perm;
      bestMtime = fs.statSync(perm).mtimeMs;
    }
  } catch (e) {}
  try {
    var days = fs.readdirSync(BACKUP_DIR).filter(function (d) { return /^\d{4}-\d{2}-\d{2}$/.test(d); }).sort().reverse();
    for (var i = 0; i < days.length; i++) {
      var p = path.join(BACKUP_DIR, days[i], fileName + '.gz');
      if (fs.existsSync(p)) {
        var mt = fs.statSync(p).mtimeMs;
        if (!best || mt > bestMtime) { best = p; bestMtime = mt; }
        break;
      }
    }
  } catch (e) {}
  return best;
}

function restoreFromBackup(code) {
  try {
    var file = roomFile(code);
    if (fs.existsSync(file)) return false;
    var bak = newestBackup(path.basename(file));
    if (!bak) return false;
    var buf = zlib.gunzipSync(fs.readFileSync(bak));
    if (!buf.length) return false;
    fs.writeFileSync(file + '.restore', buf);
    fs.renameSync(file + '.restore', file);
    backupState.restored++;
    console.log('[relay] restored room from snapshot ' + path.basename(bak));
    return true;
  } catch (e) { return false; }
}

function loadRoom(code) {
  var hit = rooms.get(code);
  if (hit) {
    hit.touched = Date.now();
    return hit;
  }
  var room = {
    code: code,
    seq: 0,
    log: [],                       // history, tombstones included
    byKey: Object.create(null),    // live rows only
    latest: Object.create(null),   // newest row per key, tombstones included
    clients: new Set(),
    appended: 0,
    touched: Date.now(),
    /* Disk writes are serialised through this chain, so two pushes can never
       interleave inside one file. */
    pending: Promise.resolve(),
    minSeq: 1
  };
  try {
    fs.mkdirSync(ROOM_DIR, { recursive: true });
    adoptLegacyFile(code);
    restoreFromBackup(code);
    var file = roomFile(code);
    if (fs.existsSync(file)) {
      var raw = fs.readFileSync(file, 'utf8');
      /* A process killed mid-append leaves a half line at the end. It is not
         a row and can never become one, so drop it — and rewrite the file,
         otherwise every future append would land after the fragment and the
         file would stay permanently unparseable from that point on. */
      var torn = raw.length > 0 && raw[raw.length - 1] !== '\n';
      var lines = raw.split('\n');
      var dirty = torn;
      for (var i = 0; i < lines.length; i++) {
        var line = lines[i].trim();
        if (!line) continue;
        var row;
        try { row = JSON.parse(line); } catch (e) { dirty = true; continue; }
        if (!row || !row.collection || !row.record_id) { dirty = true; continue; }
        var key = row.collection + '|' + row.record_id;
        /* The replay is already in file order, which is sequence order. */
        if (room.log.length && row.seq <= room.log[room.log.length - 1].seq) {
          /* out-of-order (should not happen) — keep it, but do not regress seq */
        }
        room.log.push(row);
        room.latest[key] = row;
        if (row.deleted) delete room.byKey[key];
        else room.byKey[key] = row;
        if (row.seq > room.seq) room.seq = row.seq;
      }
      room.appended = room.log.length;
      if (dirty) {
        console.log('[relay] repairing room ' + code + ' (torn or unreadable tail)');
        compact(room);
      }
    }
  } catch (e) {
    console.error('[relay] could not read room', code, e.message);
  }
  room.minSeq = room.log.length ? room.log[0].seq : room.seq + 1;
  /* The registry is read lazily by touchDevice; the creation date is useful
     to the UI and costs one small read. */
  try { room.created = readDevices(code).created; } catch (e) { room.created = ''; }
  rooms.set(code, room);
  evictIfNeeded();
  return room;
}

/* Keep the newest row for every key, including a tombstone. Without that
   revision marker a delayed create could resurrect a deleted record after a
   restart. Older redundant history can still fall outside the sliding cap. */
function trimLog(room) {
  var liveCount = Object.keys(room.byKey).length;
  var cap = Math.max(MAX_LOG_ROWS, liveCount + 2000);
  if (room.log.length <= cap) return;
  var from = room.log.length - cap;
  var kept = [];
  for (var i = 0; i < room.log.length; i++) {
    var row = room.log[i];
    var key = row.collection + '|' + row.record_id;
    var latest = room.latest[key];
    if (i >= from || (latest && latest.seq === row.seq)) kept.push(row);
  }
  room.log = kept;
  room.minSeq = kept.length ? kept[0].seq : room.seq + 1;
}

/* The log is ordered by seq, so a pull never needs to walk it from the
   beginning: find the first row past `since` and read forward from there. */
function indexAfter(room, since) {
  var lo = 0, hi = room.log.length;
  while (lo < hi) {
    var mid = (lo + hi) >> 1;
    if (room.log[mid].seq <= since) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

function evictIfNeeded() {
  if (rooms.size <= MAX_ROOMS) return;
  var now = Date.now();
  var idle = [];
  rooms.forEach(function (room, code) {
    if (room.clients.size === 0) idle.push({ code: code, touched: room.touched });
  });
  idle.sort(function (a, b) { return a.touched - b.touched; });
  var need = rooms.size - MAX_ROOMS;
  for (var i = 0; i < idle.length && need > 0; i++) {
    /* Only rooms that have been quiet for a while and have no active disk write:
       evicting a room someone is actively writing would lose pending state. */
    if (now - idle[i].touched < 5000 && rooms.size <= MAX_ROOMS * 1.25) break;
    (function (code, r) {
      Promise.resolve(r.pending).catch(function () {}).then(function () {
        if (r.clients.size === 0 && rooms.get(code) === r && Date.now() - r.touched >= 5000) {
          rooms.delete(code);
        }
      });
    })(idle[i].code, rooms.get(idle[i].code));
    need--;
  }
}

/* A room is only ever reachable by its own code. This is the whole isolation
   story: two codes are two rooms, in memory and on disk, and no code path
   merges them. */
function roomFor(code) {
  return loadRoom(code);
}

function liveRows(room) {
  return Object.keys(room.byKey).map(function (k) { return room.byKey[k]; });
}

/* Append-only mirror: one JSON object per line. Compacts when the log grows
   far beyond the live row count, so a long-lived room does not grow forever.
   Tombstones are kept — they are a few dozen bytes each and are what makes an
   offline device converge. */
/* The write is queued, not blocking. `appendFileSync` would stall the whole
   event loop — and therefore every other student's sync — for the duration of
   a disk write. The returned promise resolves once the bytes are on disk, so
   a caller that wants durability can wait for it. */
function appendRows(room, rows) {
  try {
    fs.mkdirSync(ROOM_DIR, { recursive: true });
    var file = roomFile(room.code);
    var blob = rows.map(function (r) { return JSON.stringify(r); }).join('\n') + '\n';
    /* A failed earlier write must not poison the queue forever, but it MUST be
       reported to its caller. Silent resolve() used to acknowledge data that
       had never reached disk and made a same-revision retry look stale. */
    room.pending = room.pending.catch(function () {}).then(function () {
      return new Promise(function (resolve, reject) {
        fs.open(file, 'a', function (err, fd) {
          if (err) return reject(err);
          fs.writeFile(fd, blob, { encoding: 'utf8' }, function (writeErr) {
            if (writeErr) {
              fs.close(fd, function () { reject(writeErr); });
              return;
            }
            fs.fsync(fd, function (syncErr) {
              fs.close(fd, function (closeErr) {
                var failure = syncErr || closeErr;
                if (failure) return reject(failure);
                room.appended += rows.length;
                resolve();
              });
            });
          });
        });
      });
    });
    return room.pending.then(function () {
      if (room.appended > 400 && room.appended > liveRows(room).length * 4) return compact(room);
    }, function (err) {
      console.error('[relay] write failed', err.message);
      throw err;
    });
  } catch (e) {
    console.error('[relay] write failed', e.message);
    return Promise.reject(e);
  }
}

/* Serialize the complete read → revise → fsync transaction per room. A disk
   failure restores the exact pre-push state; a later push can never be erased
   by an earlier request rolling back. */
function commitRoomRows(room, rows) {
  var run = function () {
    var snapshot = {
      seq: room.seq, log: room.log, minSeq: room.minSeq, appended: room.appended,
      byKey: Object.assign(Object.create(null), room.byKey),
      latest: Object.assign(Object.create(null), room.latest)
    };
    var written = [], outSeqs = [];
    var liveNow = Object.keys(room.byKey).length, incomingNew = 0, seen = Object.create(null);
    rows.forEach(function (r) {
      if (!r || !r.collection || !r.record_id) return;
      var k = r.collection + '|' + r.record_id;
      if (!room.byKey[k] && !seen[k]) { seen[k] = 1; incomingNew++; }
    });
    if (liveNow + incomingNew > MAX_LIVE_ROWS) {
      var full = new Error('room is full'); full.syncStatus = 507; full.limit = MAX_LIVE_ROWS;
      return Promise.reject(full);
    }
    rows.forEach(function (r) {
      if (!r || !r.collection || !r.record_id) { outSeqs.push(null); return; }
      var key = r.collection + '|' + r.record_id;
      var existing = room.latest[key] || room.byKey[key];
      var incomingRev = Number(r.rev) || 0;
      if (existing && (Number(existing.rev) || 0) >= incomingRev) { outSeqs.push(existing.seq); return; }
      var seq = ++room.seq;
      var row = {
        seq: seq, collection: String(r.collection), record_id: String(r.record_id), rev: incomingRev,
        device: r.device ? String(r.device) : '', deleted: !!r.deleted,
        payload: r.payload && typeof r.payload === 'object' ? r.payload : {}, at: new Date().toISOString()
      };
      room.latest[key] = row;
      if (row.deleted) delete room.byKey[key]; else room.byKey[key] = row;
      written.push(row); outSeqs.push(seq);
    });
    if (!written.length) return Promise.resolve({ seq: outSeqs, cursor: room.seq });
    room.log = room.log.concat(written); trimLog(room); room.touched = Date.now();
    return appendRows(room, written).then(function () {
      /* Subscribers are notified only after the same bytes are durable. */
      broadcast(room);
      return { seq: outSeqs, cursor: room.seq };
    }).catch(function (err) {
      room.seq = snapshot.seq; room.log = snapshot.log; room.minSeq = snapshot.minSeq;
      room.byKey = snapshot.byKey; room.latest = snapshot.latest; room.appended = snapshot.appended;
      err.syncStatus = 500;
      throw err;
    });
  };
  room.commit = (room.commit || Promise.resolve()).catch(function () {}).then(run);
  return room.commit;
}

function compact(room) {
  var file = roomFile(room.code), tmp = file + '.tmp';
  var blob = room.log.map(function (r) { return JSON.stringify(r); }).join('\n') + (room.log.length ? '\n' : '');
  room.pending = room.pending.catch(function () {}).then(function () {
    return new Promise(function (resolve, reject) {
      fs.mkdirSync(ROOM_DIR, { recursive: true });
      fs.open(tmp, 'w', function (openErr, fd) {
        if (openErr) return reject(openErr);
        fs.writeFile(fd, blob, { encoding: 'utf8' }, function (writeErr) {
          if (writeErr) { fs.close(fd, function () { reject(writeErr); }); return; }
          fs.fsync(fd, function (syncErr) {
            fs.close(fd, function (closeErr) {
              var failure = syncErr || closeErr;
              if (failure) return reject(failure);
              fs.rename(tmp, file, function (renameErr) {
                if (renameErr) return reject(renameErr);
                room.appended = room.log.length;
                resolve();
              });
            });
          });
        });
      });
    });
  });
  return room.pending.catch(function (err) {
    console.error('[relay] compaction failed; keeping the last complete room file', err.message);
  });
}

function broadcast(room) {
  var payload = 'event: changed\ndata: ' + JSON.stringify({ at: Date.now(), seq: room.seq }) + '\n\n';
  room.clients.forEach(function (res) {
    try { res.write(payload); } catch (e) { room.clients.delete(res); }
  });
}

/* ------------------------------------------------------------------ */
/* Static files                                                        */
/* ------------------------------------------------------------------ */
var MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.txt': 'text/plain; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.bin': 'application/octet-stream',
  '.wasm': 'application/wasm'
};

function send(res, status, body, headers) {
  var h = Object.assign({
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': RELEASE_MODE ? 'no-referrer' : 'same-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()'
  }, headers || {});
  if (RELEASE_MODE) {
    h['X-Frame-Options'] = 'SAMEORIGIN';
    h['Cross-Origin-Opener-Policy'] = 'same-origin';
    h['X-Robots-Tag'] = 'noindex, nofollow, noai, noimageai';
  }
  res.writeHead(status, h);
  if (body === null || body === undefined) res.end();
  else res.end(body);
}

function sendJson(res, status, obj, extra) {
  var h = Object.assign({ 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }, extra || {});
  send(res, status, JSON.stringify(obj), h);
}

/* ------------------------------------------------------------------ */
/* Compression                                                         */
/* ------------------------------------------------------------------ */
/* The app is about 930 KB of text. Sent raw, that is the single largest
   reason a phone took ten seconds to show the calendar. The same bytes
   gzipped are about 200 KB, and brotli is smaller again, so this is not a
   micro-optimisation — it is most of the load time.

   Compressed copies are cached in memory keyed by path + size + mtime, so
   the CPU cost is paid once per file per deploy, not once per visitor. */
var TEXT_EXT = /\.(html|css|js|json|webmanifest|svg|txt|map|xml|bin|wasm)$/i;
var compCache = new Map();
var COMP_CACHE_MAX = 200;

function pickEncoding(req, ext) {
  if (!TEXT_EXT.test(ext)) return null;
  var ae = String(req.headers['accept-encoding'] || '');
  if (/\bbr\b/.test(ae)) return 'br';
  if (/\bgzip\b/.test(ae)) return 'gzip';
  return null;
}

function compressed(key, buf, enc) {
  var hit = compCache.get(key);
  if (hit) return hit;
  var out = null;
  try {
    if (enc === 'br') {
      var params = {};
      /* Quality 6 compresses tightly (~20% smaller than gzip) while running fast
         (~25ms once per file, cached in memory) so cold deploys never stall Node. */
      params[zlib.constants.BROTLI_PARAM_QUALITY] = 6;
      params[zlib.constants.BROTLI_PARAM_SIZE_HINT] = buf.length;
      out = zlib.brotliCompressSync(buf, { params: params });
    } else {
      out = zlib.gzipSync(buf, { level: 6 });
    }
  } catch (e) { return null; }
  if (compCache.size >= COMP_CACHE_MAX) compCache.delete(compCache.keys().next().value);
  compCache.set(key, out);
  return out;
}

function serveStatic(req, res, pathname) {
  var rel;
  try { rel = decodeURIComponent(pathname); }
  catch (e) { return send(res, 400, 'Bad request', { 'Content-Type': 'text/plain; charset=utf-8' }); }
  if (rel === '/' || rel === '') rel = '/index.html';

  /* Retired experiment assets. The files are gone from the source tree, but a
     hosting sandbox can retain files from an earlier publish; never serve them. */
  if (/^\/(?:js\/(?:public-beta|search-beta|timetable-beta|glass|pdftext)\.js|css\/public-beta\.css)/.test(rel)) {
    return send(res, 404, 'Not found', { 'Content-Type': 'text/plain; charset=utf-8' });
  }
  if (RELEASE_MODE && /\.map$/i.test(rel)) {
    return send(res, 404, 'Not found', { 'Content-Type': 'text/plain; charset=utf-8' });
  }

  /* Serve the V10.0.0 2-asset production shell (app/index.html) directly for /
     and /index.html. Also keep ?raw=1 supported cleanly. */
  var effectiveRel = rel === '/index.html' ? '/index.html' : rel;

  /* Never allow escaping the app directory (require path separator after APP_DIR). */
  var target = path.normalize(path.join(APP_DIR, effectiveRel));
  if (target !== APP_DIR && target.indexOf(APP_DIR + path.sep) !== 0) {
    return send(res, 403, 'Forbidden', { 'Content-Type': 'text/plain' });
  }

  fs.stat(target, function (err, st) {
    if (err || !st.isFile()) {
      /* Unknown path: fall back to the app shell so a deep link still works. */
      if (/\.(js|css|map|txt|png|svg|json|webmanifest|ico|woff2?|ttf|bin|wasm)$/i.test(rel)) {
        return send(res, 404, 'Not found', { 'Content-Type': 'text/plain; charset=utf-8' });
      }
      target = path.join(APP_DIR, 'index.html');
      return fs.readFile(target, function (e2, buf) {
        if (e2) return send(res, 404, 'Not found', { 'Content-Type': 'text/plain; charset=utf-8' });
        var enc0 = pickEncoding(req, '.html');
        var headers0 = { 'Content-Type': MIME['.html'], 'Cache-Control': 'no-cache', 'Vary': 'Accept-Encoding' };
        if (shouldEmitHsts(req)) headers0['Strict-Transport-Security'] = 'max-age=31536000; includeSubDomains';
        if (RELEASE_MODE) {
          headers0['X-Content-Type-Options'] = 'nosniff';
          headers0['X-Frame-Options'] = 'SAMEORIGIN';
          headers0['Referrer-Policy'] = 'no-referrer';
          headers0['Cross-Origin-Opener-Policy'] = 'same-origin';
          headers0['X-Robots-Tag'] = 'noindex, nofollow, noai, noimageai';
        }
        var body0 = buf;
        if (enc0 && buf.length > 1024) {
          var z0 = compressed(target + '|fallback|' + buf.length + '|' + enc0, buf, enc0);
          if (z0 && z0.length < buf.length) { body0 = z0; headers0['Content-Encoding'] = enc0; }
        }
        headers0['Content-Length'] = String(body0.length);
        send(res, 200, body0, headers0);
      });
    }

    var ext = path.extname(target).toLowerCase();
    var type = MIME[ext] || 'application/octet-stream';
    var base = path.basename(target);

    /* Three caching classes, and the middle one is what makes a repeat load
       feel instant:

         no-cache        the shell, the worker, and the two files that decide
                         whether this copy is stale. Always revalidate.
         immutable       anything requested with ?v=<build>. The URL itself
                         changes when the build changes, so a one-year cache can
                         never serve the wrong file.
         short           anything unversioned that is not the shell. */
    var versioned = /[?&]v=/.test(req.url || '');
    var isRootShell = (base === 'index.html' || base === 'sw.js' ||
      base === 'build.js' || base === 'version.json' || base === 'manifest.webmanifest');
    var mustRevalidate = isRootShell || (ext === '.html' && !versioned);
    var cache = base === 'manifest.webmanifest' ? 'no-store' : (mustRevalidate
      ? 'no-cache'
      : (versioned ? 'public, max-age=31536000, immutable' : 'public, max-age=3600'));
    var etag = '"' + st.size.toString(16) + '-' + st.mtimeMs.toString(16) + '"';
    /* These public version assets are also read by file:// and legacy shells. */
    var isVersionAsset = rel === '/version.json' || rel === '/js/build.js';

    if (req.headers['if-none-match'] === etag) {
      var notModified = { 'ETag': etag, 'Cache-Control': cache };
      if (isVersionAsset) notModified['Access-Control-Allow-Origin'] = '*';
      return send(res, 304, null, notModified);
    }

    fs.readFile(target, function (e3, buf) {
      if (e3) return send(res, 500, 'Read error', { 'Content-Type': 'text/plain; charset=utf-8' });

      var headers = {
        'Content-Type': type,
        'Cache-Control': cache,
        'ETag': etag,
        'Vary': 'Accept-Encoding'
      };
      if (shouldEmitHsts(req)) headers['Strict-Transport-Security'] = 'max-age=31536000; includeSubDomains';
      if (RELEASE_MODE) {
        headers['X-Content-Type-Options'] = 'nosniff';
        headers['X-Frame-Options'] = 'SAMEORIGIN';
        headers['Referrer-Policy'] = 'no-referrer';
        headers['Cross-Origin-Opener-Policy'] = 'same-origin';
        headers['X-Robots-Tag'] = 'noindex, nofollow, noai, noimageai';
      }
      if (ext === '.html') {
        headers['Content-Security-Policy'] =
          "default-src 'self'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' blob:; " +
          "style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; " +
          "connect-src 'self' data: blob: https: http:; worker-src 'self' blob:; frame-src 'self'; object-src 'none'; base-uri 'self'";
      }
      if (isVersionAsset) headers['Access-Control-Allow-Origin'] = '*';

      var body = buf;
      var enc = pickEncoding(req, ext);
      if (enc && buf.length > 1024) {
        var z = compressed(target + '|' + st.size + '|' + st.mtimeMs + '|' + enc, buf, enc);
        if (z && z.length < buf.length) {
          body = z;
          headers['Content-Encoding'] = enc;
        }
      }
      /* An explicit length keeps the connection reusable; without it Node
         falls back to chunked encoding on every single asset. */
      headers['Content-Length'] = String(body.length);
      send(res, 200, body, headers);
    });
  });
}

/* ------------------------------------------------------------------ */
/* Body reading                                                        */
/* ------------------------------------------------------------------ */
var MAX_BODY = 128 * 1024 * 1024; // 128 MB — accommodates large synced attachments

function readBody(req, maxBytes) {
  var limit = (typeof maxBytes === 'number' && maxBytes > 0) ? maxBytes : MAX_BODY;
  return new Promise(function (resolve, reject) {
    var chunks = [], size = 0, exceeded = false;
    req.on('data', function (c) {
      if (exceeded) return;
      size += c.length;
      if (size > limit) {
        exceeded = true;
        var err = new Error('payload too large');
        err.syncStatus = 413;
        reject(err);
        return;
      }
      chunks.push(c);
    });
    req.on('end', function () {
      if (exceeded) return;
      var raw = Buffer.concat(chunks).toString('utf8');
      if (!raw) return resolve({});
      try { resolve(JSON.parse(raw)); } catch (e) { reject(new Error('invalid JSON')); }
    });
    req.on('error', reject);
  });
}

/* ------------------------------------------------------------------ */
/* API                                                                 */
/* ------------------------------------------------------------------ */
var CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Max-Age': '86400'
};

function normalizeIp(ip) {
  var sIp = String(ip || '').trim();
  if (sIp.indexOf('::ffff:') === 0) return sIp.slice(7);
  return sIp;
}

function ipv4ToInt(ip) {
  var parts = ip.split('.');
  if (parts.length !== 4) return null;
  var n = 0;
  for (var i = 0; i < 4; i++) {
    var o = Number(parts[i]);
    if (!Number.isInteger(o) || o < 0 || o > 255) return null;
    n = (n * 256) + o;
  }
  return n >>> 0;
}

function expandIpv6(ip) {
  if (ip.indexOf(':') < 0) return null;
  var parts = ip.split('::');
  if (parts.length > 2) return null;
  var left = parts[0] ? parts[0].split(':') : [];
  var right = parts.length === 2 && parts[1] ? parts[1].split(':') : [];
  var missing = 8 - (left.length + right.length);
  if (parts.length === 1 && missing !== 0) return null;
  if (missing < 0) return null;
  var full = left.concat(new Array(missing).fill('0'), right);
  if (full.length !== 8) return null;
  var out = [];
  for (var i = 0; i < 8; i++) {
    var v = parseInt(full[i], 16);
    if (isNaN(v) || v < 0 || v > 0xffff) return null;
    out.push(v);
  }
  return out;
}

function parseCidr(raw) {
  var t = String(raw || '').trim();
  if (!t || t.charAt(0) === '#') return null;
  var slash = t.indexOf('/');
  var addr = normalizeIp(slash >= 0 ? t.slice(0, slash) : t);
  var fam = net.isIP(addr);
  if (fam === 4) {
    var bits4 = slash >= 0 ? Number(t.slice(slash + 1)) : 32;
    if (!Number.isInteger(bits4) || bits4 < 0 || bits4 > 32) return null;
    var mask4 = bits4 === 0 ? 0 : ((0xffffffff << (32 - bits4)) >>> 0);
    return { family: 4, base: (ipv4ToInt(addr) & mask4) >>> 0, mask: mask4 };
  }
  if (fam === 6) {
    var bits6 = slash >= 0 ? Number(t.slice(slash + 1)) : 128;
    if (!Number.isInteger(bits6) || bits6 < 0 || bits6 > 128) return null;
    var g = expandIpv6(addr);
    if (!g) return null;
    return { family: 6, groups: g, bits: bits6 };
  }
  return null;
}

function parseCidrList(text) {
  return String(text || '').split(/[s,;]+/).map(parseCidr).filter(Boolean);
}

function ipMatchesCidr(rawIp, c) {
  var addr = normalizeIp(rawIp);
  var fam = net.isIP(addr);
  if (fam !== c.family) return false;
  if (fam === 4) {
    var iv = ipv4ToInt(addr);
    return iv !== null && (((iv & c.mask) >>> 0) === c.base);
  }
  var g = expandIpv6(addr);
  if (!g) return false;
  var rem = c.bits;
  for (var i = 0; i < 8 && rem > 0; i++) {
    var take = Math.min(16, rem);
    var mask = (0xffff << (16 - take)) & 0xffff;
    if ((g[i] & mask) !== (c.groups[i] & mask)) return false;
    rem -= take;
  }
  return true;
}

function ipInCidrs(ip, list) {
  for (var i = 0; i < list.length; i++) {
    if (ipMatchesCidr(ip, list[i])) return true;
  }
  return false;
}

var TRUSTED_PROXY_CIDRS = parseCidrList(TRUSTED_PROXY_RAW);
var LOOPBACK_CIDRS = parseCidrList('127.0.0.1/8,::1/128');

function isLoopbackIp(ip) {
  return ipInCidrs(ip, LOOPBACK_CIDRS);
}

var accessPolicy = { allow: [], block: [] };
function reloadAccessPolicy() {
  var nextAllow = ALLOWLIST_RAW ? parseCidrList(ALLOWLIST_RAW) : [];
  var nextBlock = [];
  if (BLOCKLIST_FILE) {
    try { nextBlock = parseCidrList(fs.readFileSync(BLOCKLIST_FILE, 'utf8')); } catch (e) {}
  }
  accessPolicy = { allow: nextAllow, block: nextBlock };
}
reloadAccessPolicy();

function isIpBlocked(ip) {
  if (isLoopbackIp(ip)) return false;
  var snap = accessPolicy;
  if (snap.allow.length && !ipInCidrs(ip, snap.allow)) return true;
  if (snap.block.length && ipInCidrs(ip, snap.block)) return true;
  return false;
}

var tlsActive = false;
function resolveTlsPaths() {
  if (TLS_CERT_PATH && TLS_KEY_PATH) return { cert: TLS_CERT_PATH, key: TLS_KEY_PATH };
  if (TLS_DIR) {
    var fc = path.join(TLS_DIR, 'fullchain.pem');
    var pk = path.join(TLS_DIR, 'privkey.pem');
    if (fs.existsSync(fc) && fs.existsSync(pk)) return { cert: fc, key: pk };
    try {
      var ents = fs.readdirSync(TLS_DIR);
      var crt = ents.find(function (f) { return /\.crt$|\.pem$/i.test(f) && !/key/i.test(f); });
      var key = ents.find(function (f) { return /\.key$/i.test(f) || /privkey\.pem$/i.test(f); });
      if (crt && key) return { cert: path.join(TLS_DIR, crt), key: path.join(TLS_DIR, key) };
    } catch (e) {}
  }
  return null;
}

function loadTlsCredentials() {
  var paths = resolveTlsPaths();
  if (!paths) return null;
  return { cert: fs.readFileSync(paths.cert), key: fs.readFileSync(paths.key), paths: paths };
}

function shouldEmitHsts(req) {
  if (!RELEASE_MODE) return false;
  if (tlsActive) return true;
  return TRUST_PROXY && String(req.headers['x-forwarded-proto'] || '').toLowerCase() === 'https';
}

function corsHeaders(req) {
  var base = {
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400'
  };
  if (ALLOWED_ORIGINS.length) {
    var reqOrigin = String(req.headers.origin || '').trim().replace(/\/+$/, '');
    if (reqOrigin && ALLOWED_ORIGINS.indexOf(reqOrigin) >= 0) {
      base['Access-Control-Allow-Origin'] = reqOrigin;
    }
    base['Vary'] = 'Origin';
  } else {
    base['Access-Control-Allow-Origin'] = '*';
  }
  if (shouldEmitHsts(req)) {
    base['Strict-Transport-Security'] = 'max-age=31536000; includeSubDomains';
  }
  return base;
}

/* A code shorter than MIN_CODE_LEN may keep being used if that room already
   exists, so an existing pairing never breaks on upgrade — but it cannot
   create a new room. That is what stops a typo like "1" or "test" from
   quietly putting two strangers in the same room. */
function codeRejection(code) {
  if (!code) return 'code required';
  if (code.length >= MIN_CODE_LEN) return null;
  if (rooms.has(code)) return null;
  try { if (fs.existsSync(roomFile(code))) return null; } catch (e) {}
  return 'code too short';
}

/* A runaway loop should be slowed down; a whole school behind one NAT should
   not. The per-IP budget is therefore deliberately generous, and the real
   protection is the in-flight ceiling below. */
var rate = new Map();
var RATE_WINDOW = 10000;
var RATE_MAX = 6000;

function rateLimited(ip) {
  var now = Date.now();
  var e = rate.get(ip);
  if (!e || now - e.t > RATE_WINDOW) {
    if (rate.size > 5000) {
      rate.forEach(function (val, key) { if (now - val.t > RATE_WINDOW) rate.delete(key); });
      if (rate.size > 5000) rate.clear();
    }
    rate.set(ip, { t: now, n: 1 });
    return false;
  }
  e.n++;
  return e.n > RATE_MAX;
}

function clientIp(req) {
  var remote = (req.socket && req.socket.remoteAddress) || 'unknown';
  if (TRUST_PROXY && ipInCidrs(remote, TRUSTED_PROXY_CIDRS)) {
    var fwd = req.headers['x-forwarded-for'];
    if (fwd) {
      var hops = String(fwd).split(',').map(function (h) { return h.trim(); }).filter(Boolean);
      for (var i = hops.length - 1; i >= 0; i--) {
        if (!ipInCidrs(hops[i], TRUSTED_PROXY_CIDRS)) return normalizeIp(hops[i]);
      }
      if (hops.length) return normalizeIp(hops[0]);
    }
  }
  return normalizeIp(remote);
}

/* ------------------------------------------------------------------ */
/* File transfer station                                               */
/* ------------------------------------------------------------------ */
/* The same idea as the sync room, applied to bytes: a file is filed under
   the room whose code uploaded it, and the code is the only key. There is
   no directory listing that crosses rooms and no public URL, so a file is
   exactly as private as the sync code is. Files are streamed to disk, not
   buffered, so a 150 MB video does not become 150 MB of heap.

   Deliberately NOT a drive: nothing is kept forever. The station holds the
   bytes until the receiving device downloads them and the sender clears
   them, which is what "transfer station" means and why it can stay fast. */
var MAX_FILE_BYTES = 200 * 1024 * 1024;          // one file
var MAX_ROOM_BYTES = 2 * 1024 * 1024 * 1024;     // 2 GB per code
var MAX_ROOM_FILES = 120;

function fileRoomDir(code) {
  return path.join(FILES_DIR, 'f-' + Buffer.from(safeCode(code), 'utf8').toString('hex'));
}

function readFileIndex(dir) {
  try {
    var raw = fs.readFileSync(path.join(dir, 'index.json'), 'utf8');
    var o = JSON.parse(raw);
    if (o && Array.isArray(o.files)) return o;
  } catch (e) { /* first upload, or a half-written index: start clean */ }
  return { files: [] };
}

function writeFileIndex(dir, idx) {
  fs.mkdirSync(dir, { recursive: true });
  var tmp = path.join(dir, 'index.tmp');
  fs.writeFileSync(tmp, JSON.stringify(idx));
  fs.renameSync(tmp, path.join(dir, 'index.json'));
}

/* The name is display text only — it never becomes a path — but it does go
   into a Content-Disposition header, so quotes and newlines must not. */
function cleanName(name) {
  var n = String(name || '').replace(/[\u0000-\u001f\u007f]/g, '');
  n = n.replace(/[\\/:*?"<>|]/g, '_').replace(/\s+/g, ' ').trim();
  if (!n) n = 'file';
  if (n.length > 160) {
    var dot = n.lastIndexOf('.');
    var ext = dot > 0 && n.length - dot <= 12 ? n.slice(dot) : '';
    n = n.slice(0, 160 - ext.length) + ext;
  }
  return n;
}

function usedBytes(idx) {
  return idx.files.reduce(function (a, f) { return a + (f.size || 0); }, 0);
}

function fileIdOk(id) { return /^[a-f0-9]{12}$/.test(String(id || '')); }

var fileLocks = new Map();
function withFileLock(code, fn) {
  var prev = fileLocks.get(code) || Promise.resolve();
  var next = prev.then(fn, fn);
  var tail = next.then(function () {
    if (fileLocks.get(code) === tail) fileLocks.delete(code);
  }, function () {
    if (fileLocks.get(code) === tail) fileLocks.delete(code);
  });
  fileLocks.set(code, tail);
  return next;
}

function handleFiles(req, res, parsed, CORS) {
  var p = parsed.pathname;
  var q = parsed.query || {};

  /* Delete carries the code in its JSON body, not the query string, so it
     resolves its own room before the shared check below runs. */
  if (p === '/api/files/delete' && req.method === 'POST') {
    return readBody(req).then(function (body) {
      var code2 = resolveCode(safeCode(body.code || q.code));
      var bad2 = codeRejection(code2);
      if (bad2) return sendJson(res, 400, { ok: false, error: bad2, minLength: MIN_CODE_LEN }, CORS);
      var id = String(body.id || '');
      if (!fileIdOk(id)) return sendJson(res, 400, { ok: false, error: 'bad id' }, CORS);
      return withFileLock(code2, function () {
        var dir2 = fileRoomDir(code2);
        var idx = readFileIndex(dir2);
        var before = idx.files.length;
        idx.files = idx.files.filter(function (f) { return f.id !== id; });
        if (idx.files.length === before) return sendJson(res, 404, { ok: false, error: 'not found' }, CORS);
        try { fs.unlinkSync(path.join(dir2, id + '.bin')); } catch (e) {}
        writeFileIndex(dir2, idx);
        sendJson(res, 200, { ok: true, used: usedBytes(idx) }, CORS);
      });
    }).catch(function () { sendJson(res, 400, { ok: false, error: 'bad request' }, CORS); });
  }

  var code = resolveCode(safeCode(q.code));
  var bad = codeRejection(code);
  if (bad) return sendJson(res, 400, { ok: false, error: bad, minLength: MIN_CODE_LEN }, CORS);

  var dir = fileRoomDir(code);

  /* ---- list ------------------------------------------------------- */
  if (p === '/api/files/list' && req.method === 'GET') {
    var idx = readFileIndex(dir);
    return sendJson(res, 200, {
      ok: true,
      files: idx.files.slice().sort(function (a, b) { return b.at - a.at; }),
      used: usedBytes(idx),
      maxFile: MAX_FILE_BYTES,
      maxFiles: MAX_ROOM_FILES,
      quotaBytes: MAX_ROOM_BYTES
    }, CORS);
  }

  /* ---- download ---------------------------------------------------- */
  if (p === '/api/files/get' && req.method === 'GET') {
    var id = String(q.id || '');
    if (!fileIdOk(id)) return sendJson(res, 400, { ok: false, error: 'bad id' }, CORS);
    var ix = readFileIndex(dir);
    var rec = null;
    for (var i = 0; i < ix.files.length; i++) if (ix.files[i].id === id) { rec = ix.files[i]; break; }
    if (!rec) return sendJson(res, 404, { ok: false, error: 'not found' }, CORS);
    var fp = path.join(dir, id + '.bin');
    if (!fs.existsSync(fp)) return sendJson(res, 404, { ok: false, error: 'missing' }, CORS);
    var ascii = rec.name.replace(/[^\x20-\x7e]/g, '_').replace(/["\\]/g, '_');
    var safeType = /^[a-z0-9!#$&^_.+-]+\/[a-z0-9!#$&^_.+-]+$/i.test(String(rec.type || '')) ? rec.type : 'application/octet-stream';
    var h = {
      'Content-Type': safeType,
      'Content-Length': String(rec.size),
      'Content-Disposition': 'attachment; filename="' + ascii + '"; filename*=UTF-8\'\'' +
        encodeURIComponent(rec.name),
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      /* Belt and braces: even if a browser ignored the disposition, a
         sandboxed response cannot run script on our origin. */
      'Content-Security-Policy': 'sandbox'
    };
    var rs = fs.createReadStream(fp);
    rs.on('error', function () {
      if (!res.headersSent) sendJson(res, 500, { ok: false, error: 'read failed' }, CORS);
      else try { res.destroy(); } catch (e) {}
    });
    res.writeHead(200, h);
    return rs.pipe(res);
  }

  /* ---- upload ------------------------------------------------------ */
  if (p === '/api/files/upload' && req.method === 'POST') {
    var name = cleanName(q.name);
    var rawType = String(q.type || 'application/octet-stream').slice(0, 120);
    var type = /^[a-z0-9!#$&^_.+-]+\/[a-z0-9!#$&^_.+-]+$/i.test(rawType) ? rawType : 'application/octet-stream';
    var idx2 = readFileIndex(dir);
    var used = usedBytes(idx2);
    var declared = Number(req.headers['content-length'] || 0);

    if (declared > MAX_FILE_BYTES) {
      return sendJson(res, 413, { ok: false, error: 'file too large', maxFile: MAX_FILE_BYTES }, CORS);
    }
    if (used + declared > MAX_ROOM_BYTES) {
      return sendJson(res, 413, { ok: false, error: 'storage full', quotaBytes: MAX_ROOM_BYTES, used: used }, CORS);
    }
    if (idx2.files.length >= MAX_ROOM_FILES) {
      return sendJson(res, 413, { ok: false, error: 'too many files', maxFiles: MAX_ROOM_FILES }, CORS);
    }

    var id2 = crypto.randomBytes(6).toString('hex');
    var dest = path.join(dir, id2 + '.bin');
    var tmp = dest + '.part';
    fs.mkdirSync(dir, { recursive: true });

    var size = 0, finished = false;
    var ws = fs.createWriteStream(tmp);
    ws.on('error', function () { bail(500, { ok: false, error: 'disk write failed' }); });

    function bail(status, obj) {
      if (finished) return;
      finished = true;
      try { ws.destroy(); } catch (e) {}
      try { fs.unlinkSync(tmp); } catch (e) {}
      if (!res.headersSent) sendJson(res, status, obj, CORS);
      try { req.destroy(); } catch (e) {}
    }

    req.on('data', function (chunk) {
      if (finished) return;
      size += chunk.length;
      if (size > MAX_FILE_BYTES) return bail(413, { ok: false, error: 'file too large', maxFile: MAX_FILE_BYTES });
      if (used + size > MAX_ROOM_BYTES) return bail(413, { ok: false, error: 'storage full', quotaBytes: MAX_ROOM_BYTES });
      if (!ws.write(chunk)) {
        req.pause();
        ws.once('drain', function () { if (!finished) req.resume(); });
      }
    });
    req.on('aborted', function () { bail(400, { ok: false, error: 'aborted' }); });
    req.on('error', function () { bail(400, { ok: false, error: 'upload failed' }); });
    req.on('end', function () {
      if (finished) return;
      ws.end(function () {
        if (finished) return;
        finished = true;
        withFileLock(code, function () {
          var idx3 = readFileIndex(dir);
          var nowUsed = usedBytes(idx3);
          if (idx3.files.length >= MAX_ROOM_FILES) {
            try { fs.unlinkSync(tmp); } catch (e) {}
            return sendJson(res, 413, { ok: false, error: 'too many files', maxFiles: MAX_ROOM_FILES }, CORS);
          }
          if (nowUsed + size > MAX_ROOM_BYTES) {
            try { fs.unlinkSync(tmp); } catch (e) {}
            return sendJson(res, 413, { ok: false, error: 'storage full', quotaBytes: MAX_ROOM_BYTES, used: nowUsed }, CORS);
          }
          try { fs.renameSync(tmp, dest); } catch (e) {
            try { fs.unlinkSync(tmp); } catch (e2) {}
            return sendJson(res, 500, { ok: false, error: 'could not store' }, CORS);
          }
          var rec2 = { id: id2, name: name, size: size, type: type, at: Date.now() };
          idx3.files.push(rec2);
          writeFileIndex(dir, idx3);
          sendJson(res, 200, { ok: true, file: rec2, used: usedBytes(idx3) }, CORS);
        });
      });
    });
    return;
  }

  return sendJson(res, 404, { ok: false, error: 'no such endpoint' }, CORS);
}

function handleApi(req, res, parsed, CORS) {
  var p = parsed.pathname;

  if (req.method === 'OPTIONS') return send(res, 204, null, CORS);

  if (p.indexOf('/api/files/') === 0) return handleFiles(req, res, parsed, CORS);

  /* Public, no-store version payload for update checks from any app origin. */
  if (p === '/api/version' && req.method === 'GET') {
    try {
      var version = JSON.parse(fs.readFileSync(path.join(APP_DIR, 'version.json'), 'utf8'));
      if (!version || typeof version.build !== 'string' || !version.build) throw new Error('invalid version');
      return sendJson(res, 200, version, CORS);
    } catch (e) {
      return sendJson(res, 500, { ok: false, error: 'version unavailable' }, CORS);
    }
  }

  if (p === '/api/telemetry/parser' && req.method === 'POST') {
    if (process.env.VANIR_TELEMETRY === '0') return sendJson(res, 404, { ok: false, error: 'telemetry disabled' }, CORS);
    return new Promise(function (resolve) {
      var chunks = [];
      var total = 0;
      var aborted = false;
      req.on('data', function (chunk) {
        if (aborted) return;
        total += chunk.length;
        if (total > 64 * 1024) {
          aborted = true;
          sendJson(res, 413, { ok: false, error: 'payload too large' }, CORS);
          resolve();
          return;
        }
        chunks.push(chunk);
      });
      req.on('end', function () {
        if (aborted) return;
        try {
          var body = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
          var samples = Array.isArray(body.samples) ? body.samples.slice(0, 50) : (body.raw ? [body] : []);
          var lines = samples.map(function (it) {
            var safe = {
              at: new Date().toISOString(),
              raw: scrubTelemetryText(it && it.raw),
              parsed: it && it.parsed && typeof it.parsed === 'object' ? {
                kind: String(it.parsed.kind || '').slice(0, 32),
                subject: String(it.parsed.subject || '').slice(0, 64),
                hasDue: !!it.parsed.hasDue,
                hasDuration: !!it.parsed.hasDuration,
                lang: String(it.parsed.lang || 'en').slice(0, 8)
              } : null,
              corrected: !!(it && it.corrected)
            };
            return JSON.stringify(safe);
          });
          if (!lines.length) {
            sendJson(res, 200, { ok: true, accepted: 0 }, CORS);
            return resolve();
          }
          telemetryQueue = telemetryQueue.then(function () {
            return fs.promises.mkdir(TELEMETRY_DIR, { recursive: true }).then(function () {
              return fs.promises.appendFile(path.join(TELEMETRY_DIR, 'parser-samples.jsonl'), lines.join('\n') + '\n', 'utf8');
            });
          }).then(function () {
            sendJson(res, 200, { ok: true, accepted: lines.length }, CORS);
            resolve();
          }).catch(function () {
            sendJson(res, 500, { ok: false, error: 'write failed' }, CORS);
            resolve();
          });
        } catch (e) {
          sendJson(res, 400, { ok: false, error: 'invalid json' }, CORS);
          resolve();
        }
      });
      req.on('error', function () {
        if (!aborted) { aborted = true; resolve(); }
      });
    });
  }

  if (p === '/api/health' || p === '/api/sync/health') {
    var residentRows = 0;
    rooms.forEach(function (r) { residentRows += r.log.length; });
    return sendJson(res, 200, {
      ok: true,
      app: 'Bridgewater relay',
      publicOrigin: PUBLIC_ORIGIN || null,
      tls: !!tlsActive,
      permanentBackups: true,
      capabilities: { e2ee: true, permanentArchive: true, telemetry: process.env.VANIR_TELEMETRY !== '0', swappableStorage: true },
      version: 3,
      uptimeSeconds: Math.round((Date.now() - STARTED) / 1000),
      rooms: rooms.size,
      residentRows: residentRows,
      inflight: inflight,
      codeFormat: 'xxxx-xxxx-xxxx',
      deviceLimit: MAX_DEVICES,
      durability: {
        fsync: true,
        backups: backupState.files,
        lastBackup: backupState.last,
        restored: backupState.restored,
        permanentArchives: backupState.permanent,
        keptDays: BACKUP_KEEP_DAYS
      },
      limits: {
        rooms: MAX_ROOMS, liveRows: MAX_LIVE_ROWS,
        logRows: MAX_LOG_ROWS, inflight: MAX_INFLIGHT,
        minCodeLength: MIN_CODE_LEN, devicesPerCode: MAX_DEVICES
      }
    }, CORS);
  }

  /* ---- room summary (devices, size, creation) ---------------------- */
  if (p === '/api/sync/room' && req.method === 'GET') {
    var qr = parsed.query || {};
    var cr = resolveCode(safeCode(qr.code));
    var badr = codeRejection(cr);
    if (badr) return sendJson(res, 400, { ok: false, error: badr }, CORS);
    var reg = readDevices(cr);
    var roomR = roomFor(cr);
    return sendJson(res, 200, {
      ok: true,
      code: cr,
      devices: deviceList(reg),
      deviceCount: Object.keys(reg.devices).length,
      deviceLimit: MAX_DEVICES,
      count: liveRows(roomR).length,
      created: reg.created,
      server: 'Bridgewater relay'
    }, CORS);
  }

  /* ---- encrypted permanent archives (list / checkpoint / restore) -- */
  if (p === '/api/sync/archives' && req.method === 'GET') {
    var qa = parsed.query || {};
    var ca = resolveCode(safeCode(qa.code));
    var bada = codeRejection(ca);
    if (bada) return sendJson(res, 400, { ok: false, error: bada }, CORS);
    var baseName = path.basename(roomFile(ca));
    var stem = baseName.replace(/\.ndjson$/, '');
    var archives = [];
    try {
      fs.mkdirSync(PERMANENT_BACKUP_DIR, { recursive: true });
      var pFiles = fs.readdirSync(PERMANENT_BACKUP_DIR);
      for (var ai = 0; ai < pFiles.length; ai++) {
        var fn = pFiles[ai];
        if (fn === baseName + '.gz' || (fn.indexOf(stem + '--') === 0 && fn.slice(-10) === '.ndjson.gz')) {
          var stArch = fs.statSync(path.join(PERMANENT_BACKUP_DIR, fn));
          archives.push({
            id: fn,
            size: stArch.size,
            mtimeMs: stArch.mtimeMs,
            createdAt: new Date(stArch.mtimeMs).toISOString()
          });
        }
      }
      archives.sort(function (x, y) { return y.mtimeMs - x.mtimeMs; });
    } catch (e) {}
    return sendJson(res, 200, { ok: true, code: ca, archives: archives }, CORS);
  }

  if (p === '/api/sync/archives/create' && req.method === 'POST') {
    return readBody(req, 64 * 1024).then(function (body) {
      var cc = resolveCode(safeCode(body && body.code));
      var badc = codeRejection(cc);
      if (badc) return sendJson(res, 400, { ok: false, error: badc }, CORS);
      return withFileLock(cc, function () {
        var rm = roomFor(cc);
        return rm.pending.catch(function () {}).then(function () {
          var rf = roomFile(cc);
          var rawBuf = fs.existsSync(rf)
            ? fs.readFileSync(rf)
            : Buffer.from(rm.log.map(function (r) { return JSON.stringify(r); }).join('\n') + (rm.log.length ? '\n' : ''), 'utf8');
          fs.mkdirSync(PERMANENT_BACKUP_DIR, { recursive: true });
          var stemC = path.basename(rf).replace(/\.ndjson$/, '');
          var archId = stemC + '--' + Date.now() + '.ndjson.gz';
          var gzBuf = zlib.gzipSync(rawBuf);
          fs.writeFileSync(path.join(PERMANENT_BACKUP_DIR, archId), gzBuf);
          fs.writeFileSync(path.join(PERMANENT_BACKUP_DIR, path.basename(rf) + '.gz'), gzBuf);
          backupState.permanent++;
          return sendJson(res, 200, {
            ok: true,
            code: cc,
            archive: { id: archId, size: gzBuf.length, createdAt: new Date().toISOString() }
          }, CORS);
        });
      });
    }).catch(function (err) {
      sendJson(res, err && err.statusCode ? err.statusCode : 400, { ok: false, error: String((err && err.message) || err) }, CORS);
    });
  }

  if (p === '/api/sync/archives/restore' && req.method === 'POST') {
    return readBody(req, 64 * 1024).then(function (body) {
      var crst = resolveCode(safeCode(body && body.code));
      var badrst = codeRejection(crst);
      if (badrst) return sendJson(res, 400, { ok: false, error: badrst }, CORS);
      var archId = String((body && body.archiveId) || '').trim();
      var rf = roomFile(crst);
      var baseN = path.basename(rf);
      var stemR = baseN.replace(/\.ndjson$/, '');
      var validId = archId === baseN + '.gz' || (archId.indexOf(stemR + '--') === 0 && archId.slice(-10) === '.ndjson.gz' && archId.indexOf('/') === -1 && archId.indexOf('\\') === -1 && archId.indexOf('..') === -1);
      if (!validId) return sendJson(res, 400, { ok: false, error: 'invalid archiveId for room' }, CORS);
      var archPath = path.join(PERMANENT_BACKUP_DIR, archId);
      if (!fs.existsSync(archPath)) return sendJson(res, 404, { ok: false, error: 'archive not found' }, CORS);

      return withFileLock(crst, function () {
        var existingRoom = roomFor(crst);
        return existingRoom.pending.catch(function () {}).then(function () {
          // Safety checkpoint current ciphertext before restoring
          if (fs.existsSync(rf)) {
            try {
              var curGz = zlib.gzipSync(fs.readFileSync(rf));
              fs.writeFileSync(path.join(PERMANENT_BACKUP_DIR, stemR + '--pre-' + Date.now() + '.ndjson.gz'), curGz);
              backupState.permanent++;
            } catch (e) {}
          }
          var restoredRaw = zlib.gunzipSync(fs.readFileSync(archPath)).toString('utf8');
          var lines = restoredRaw.split('\n');
          var baseSeq = existingRoom.seq;
          var newLog = [];
          var newByKey = Object.create(null);
          var newLatest = Object.create(null);
          for (var li = 0; li < lines.length; li++) {
            var ln = lines[li].trim();
            if (!ln) continue;
            var parsedRow;
            try { parsedRow = JSON.parse(ln); } catch (e) { continue; }
            if (!parsedRow || !parsedRow.collection || !parsedRow.record_id) continue;
            baseSeq += 1;
            parsedRow.seq = baseSeq;
            var rk = parsedRow.collection + '|' + parsedRow.record_id;
            newLog.push(parsedRow);
            newLatest[rk] = parsedRow;
            if (parsedRow.deleted) delete newByKey[rk];
            else newByKey[rk] = parsedRow;
          }
          var outNdjson = newLog.map(function (r) { return JSON.stringify(r); }).join('\n') + (newLog.length ? '\n' : '');
          fs.writeFileSync(rf + '.restore', outNdjson, 'utf8');
          fs.renameSync(rf + '.restore', rf);
          existingRoom.seq = baseSeq;
          existingRoom.log = newLog;
          existingRoom.byKey = newByKey;
          existingRoom.latest = newLatest;
          existingRoom.minSeq = newLog.length ? newLog[0].seq : 1;
          existingRoom.touched = Date.now();
          backupState.restored++;
          broadcast(existingRoom);
          return sendJson(res, 200, { ok: true, code: crst, restoredRows: newLog.length, seq: baseSeq }, CORS);
        });
      });
    }).catch(function (err) {
      sendJson(res, err && err.statusCode ? err.statusCode : 400, { ok: false, error: String((err && err.message) || err) }, CORS);
    });
  }

  /* ---- rekey: move a legacy code to the current format ------------- */
  /* This is the one operation that must never disconnect anyone. The room
     file and the transfer-station directory are renamed, and the old code is
     recorded as an alias of the new one forever, so an installed device that
     has not updated yet keeps reaching exactly the same data. */
  if (p === '/api/sync/rekey' && req.method === 'POST') {
    return readBody(req, 256 * 1024).then(function (body) {
      var c = safeCode(body.code);
      if (!c) return sendJson(res, 400, { ok: false, error: 'code required' }, CORS);
      if (isCurrentCode(c)) {
        return sendJson(res, 200, { ok: true, code: c, changed: false }, CORS);
      }
      if (aliases[c]) {
        return sendJson(res, 200, { ok: true, code: aliases[c], changed: true, already: true }, CORS);
      }
      if (c.length < MIN_CODE_LEN) {
        return sendJson(res, 400, { ok: false, error: 'code too short', minLength: MIN_CODE_LEN }, CORS);
      }

      return withFileLock(c, function () {
        if (aliases[c]) {
          return sendJson(res, 200, { ok: true, code: aliases[c], changed: true, already: true }, CORS);
        }
        var live = rooms.get(c);
        var waitLive = live && (live.commit || live.pending)
          ? Promise.resolve(live.commit || live.pending).catch(function () {})
          : Promise.resolve();
        return waitLive.then(function () {
          var next = freshCode();
          try {
            var oldRoom = roomFile(c);
            var newRoom = roomFile(next);
            if (fs.existsSync(oldRoom)) fs.renameSync(oldRoom, newRoom);

            var oldDev = deviceFile(c);
            var newDev = deviceFile(next);
            if (fs.existsSync(oldDev)) fs.renameSync(oldDev, newDev);

            var oldFiles = fileRoomDir(c);
            var newFiles = fileRoomDir(next);
            if (fs.existsSync(oldFiles)) fs.renameSync(oldFiles, newFiles);
          } catch (e) {
            return sendJson(res, 500, { ok: false, error: 'could not move the room: ' + e.message }, CORS);
          }

          /* A room already in memory must move with the code, or the next push
             would write to the old file name again. */
          var curLive = rooms.get(c);
          if (curLive) {
            rooms.delete(c);
            curLive.code = next;
            rooms.set(next, curLive);
          }

          aliases[c] = next;
          saveAliases();
          schedulePermanentArchive(roomFile(next), 50);
          schedulePermanentArchive(ALIAS_FILE, 50);
          console.log('[relay] rekeyed ' + c + ' -> ' + next);
          return sendJson(res, 200, { ok: true, code: next, changed: true }, CORS);
        });
      });
    }).catch(function (e) { sendJson(res, e.syncStatus || 400, { ok: false, error: e.message }, CORS); });
  }

  /* ---- device registry: rename or remove --------------------------- */
  if (p === '/api/sync/device' && req.method === 'POST') {
    return readBody(req, 256 * 1024).then(function (body) {
      var cd = resolveCode(safeCode(body.code));
      var badd = codeRejection(cd);
      if (badd) return sendJson(res, 400, { ok: false, error: badd }, CORS);
      var regd = readDevices(cd);
      var op = String(body.op || '');
      var id = String(body.deviceId || '').slice(0, 64);
      if (!id || !regd.devices[id]) return sendJson(res, 404, { ok: false, error: 'no such device' }, CORS);

      if (op === 'remove') {
        delete regd.devices[id];
        writeDevices(cd, regd);
        return sendJson(res, 200, {
          ok: true, devices: deviceList(regd), deviceCount: Object.keys(regd.devices).length,
          deviceLimit: MAX_DEVICES
        }, CORS);
      }
      if (op === 'rename') {
        var nm = String(body.name || '').replace(/[\u0000-\u001f]/g, '').trim().slice(0, 60);
        if (!nm) return sendJson(res, 400, { ok: false, error: 'name required' }, CORS);
        regd.devices[id].name = nm;
        writeDevices(cd, regd);
        return sendJson(res, 200, {
          ok: true, devices: deviceList(regd), deviceCount: Object.keys(regd.devices).length,
          deviceLimit: MAX_DEVICES
        }, CORS);
      }
      return sendJson(res, 400, { ok: false, error: 'unknown op' }, CORS);
    }).catch(function (e) { sendJson(res, e.syncStatus || 400, { ok: false, error: e.message }, CORS); });
  }

  if (p === '/api/sync/handshake' && req.method === 'POST') {
    return readBody(req, 256 * 1024).then(function (body) {
      var code = resolveCode(safeCode(body.code));
      var bad = codeRejection(code);
      if (bad) return sendJson(res, 400, { ok: false, error: bad, minLength: MIN_CODE_LEN }, CORS);

      /* Enforce the device cap before the room is touched: a refused device
         must not create an empty room as a side effect. */
      var dev = touchDevice(code, body, req);
      if (!dev.ok) {
        return sendJson(res, 409, {
          ok: false, error: dev.error, limit: dev.limit,
          deviceCount: dev.deviceCount, devices: dev.devices
        }, CORS);
      }

      var room = roomFor(code);
      sendJson(res, 200, {
        ok: true,
        /* The canonical code. A client that sent a legacy alias updates its
           stored code to this and keeps the same room. */
        code: code,
        room: code,
        cursor: room.seq,
        minSeq: room.minSeq,
        /* The client compares its stored cursor against this. If the room was
           ever reset (a redeploy, a wiped disk) the history is shorter than the
           client's position and it must restart from 0 and re-seed. */
        logLength: room.log.length,
        count: liveRows(room).length,
        devices: dev.devices,
        deviceCount: dev.deviceCount,
        deviceLimit: MAX_DEVICES,
        deviceId: dev.device.id,
        created: dev.reg.created,
        server: 'Bridgewater relay'
      }, CORS);
    }).catch(function (e) { sendJson(res, e.syncStatus || 400, { ok: false, error: e.message }, CORS); });
  }

  if (p === '/api/sync/push' && req.method === 'POST') {
    return readBody(req).then(function (body) {
      var code = resolveCode(safeCode(body.code));
      var bad = codeRejection(code);
      if (bad) return sendJson(res, 400, { ok: false, error: bad, minLength: MIN_CODE_LEN }, CORS);
      var rows = Array.isArray(body.rows) ? body.rows : [];
      if (!rows.length) return sendJson(res, 200, { ok: true, seq: [], cursor: 0 }, CORS);
      if (rows.length > 2000) {
        return sendJson(res, 413, { ok: false, error: 'too many rows', limit: 2000 }, CORS);
      }
      for (var ri = 0; ri < rows.length; ri++) {
        var rw = rows[ri];
        if (!rw || typeof rw !== 'object' || Array.isArray(rw) ||
            typeof rw.collection !== 'string' || !/^[a-zA-Z0-9_]{1,40}$/.test(rw.collection) ||
            typeof rw.record_id !== 'string' || !rw.record_id.length || rw.record_id.length > 128 ||
            (rw.payload !== undefined && (!rw.payload || typeof rw.payload !== 'object' || Array.isArray(rw.payload)))) {
          return sendJson(res, 400, { ok: false, error: 'invalid sync row' }, CORS);
        }
        if (rw.payload !== undefined && Buffer.byteLength(JSON.stringify(rw.payload), 'utf8') > 2 * 1024 * 1024) {
          return sendJson(res, 413, { ok: false, error: 'row too large', limit: 2 * 1024 * 1024 }, CORS);
        }
      }

      var room = roomFor(code);
      return commitRoomRows(room, rows).then(function (result) {
        schedulePermanentArchive(roomFile(code), 300);
        sendJson(res, 200, { ok: true, seq: result.seq, cursor: result.cursor }, CORS);
      });
    }).catch(function (e) {
      var status = e.syncStatus || 400;
      sendJson(res, status, { ok: false, error: status === 500 ? 'storage failed; retry the same edit' : e.message, limit: e.limit }, CORS);
    });
  }

  if (p === '/api/sync/pull' && req.method === 'GET') {
    var q = parsed.query || {};
    var code = resolveCode(safeCode(q.code));
    if (!code) return sendJson(res, 400, { ok: false, error: 'code required' }, CORS);
    var since = Number(q.since) || 0;
    var limit = Math.min(Number(q.limit) || 500, 2000);
    var room = roomFor(code);
    var out = [];
    /* Read the LOG, not the live view, so tombstones reach other devices.
       `indexAfter` binary-searches the seq-ordered log, so a pull costs the
       same whether the room holds ten rows or twenty thousand. */
    var start = indexAfter(room, since);
    for (var i = start; i < room.log.length && out.length < limit; i++) {
      out.push(room.log[i]);
    }
    /* `reset` is the honest answer to "your position is older than my
       history". A client that sees it re-seeds rather than assuming it has
       seen everything. */
    var reset = since > room.seq || (since > 0 && since < room.minSeq - 1);
    /* A page cursor is the last row actually returned, not the end of the room.
       Otherwise a client with more than `limit` records skips the remaining
       pages forever. `hasMore` makes continuation explicit for newer clients;
       older clients also understand the last-row cursor. */
    var pageCursor = out.length ? out[out.length - 1].seq : since;
    var hasMore = start + out.length < room.log.length;
    return sendJson(res, 200, {
      ok: true, rows: out, cursor: pageCursor, hasMore: hasMore,
      logLength: room.log.length, count: liveRows(room).length,
      minSeq: room.minSeq, reset: reset
    }, CORS);
  }

  if (p === '/api/sync/stream' && req.method === 'GET') {
    var q2 = parsed.query || {};
    var code2 = resolveCode(safeCode(q2.code));
    if (!code2) return sendJson(res, 400, { ok: false, error: 'code required' }, CORS);
    var room2 = roomFor(code2);

    res.writeHead(200, Object.assign({
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      'Connection': 'keep-alive',
      'X-Accel-Buffering': 'no'
    }, CORS));
    res.write('retry: 3000\n\n');
    res.write('event: hello\ndata: ' + JSON.stringify({ cursor: room2.seq }) + '\n\n');
    room2.clients.add(res);

    var beat = setInterval(function () {
      try { res.write(': ping\n\n'); } catch (e) { clearInterval(beat); }
    }, 20000);

    var bye = function () { clearInterval(beat); room2.clients.delete(res); };
    res.on('close', bye);
    req.on('error', bye);
    res.on('error', bye);
    return;
  }

  return sendJson(res, 404, { ok: false, error: 'unknown endpoint' }, CORS);
}

/* ------------------------------------------------------------------ */
/* Server                                                              */
/* ------------------------------------------------------------------ */
function requestHandler(req, res) {
  var reqIp = clientIp(req);
  if (isIpBlocked(reqIp)) {
    return sendJson(res, 403, { ok: false, error: 'forbidden' }, corsHeaders(req));
  }
  var parsed;
  try { parsed = parseReqUrl(req.url); } catch (e) { return send(res, 400, 'Bad request'); }
  var pathname = parsed.pathname || '/';

  if (pathname.indexOf('/api/') === 0) {
    var reqCors = corsHeaders(req);
    if (rateLimited(reqIp)) {
      return sendJson(res, 429, { ok: false, error: 'too many requests' }, reqCors);
    }
    /* The SSE stream is long-lived by design, so it is not counted against
       the in-flight ceiling — otherwise 400 synced devices would look like
       400 stuck requests. */
    var isStream = pathname === '/api/sync/stream';
    if (!isStream && inflight >= MAX_INFLIGHT) {
      return sendJson(res, 503, { ok: false, error: 'busy' },
        Object.assign({ 'Retry-After': '2' }, reqCors));
    }
    if (!isStream) {
      inflight++;
      var released = false;
      var release = function () { if (!released) { released = true; inflight--; } };
      res.on('close', release);
      res.on('finish', release);
    }
    try { handleApi(req, res, parsed, reqCors); }
    catch (e) { if (!res.headersSent) sendJson(res, 500, { ok: false, error: 'internal' }, reqCors); }
    return;
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, 'Method not allowed');
  serveStatic(req, res, pathname);
}

var tlsCreds = loadTlsCredentials();
var server = tlsCreds
  ? (tlsActive = true, https.createServer({ cert: tlsCreds.cert, key: tlsCreds.key }, requestHandler))
  : http.createServer(requestHandler);
var redirectServer = null;

server.on('clientError', function (err, socket) {
  try { socket.end('HTTP/1.1 400 Bad Request\r\n\r\n'); } catch (e) {}
});

/* Keep SSE connections alive through proxies that close idle sockets. */
server.headersTimeout = 30000;
server.requestTimeout = 0;
server.keepAliveTimeout = 120000;

/* Aliases must be in memory before the first request: they are what keeps a
   pre-V4 pairing working after its room has been moved to the new format. */
var bootReady = false;
var pendingSignals = [];

server.listen(PORT, HOST, function () {
  /* The port is bound before aliases are read. A deploy-time SIGTERM arriving
     before this callback is queued instead of silently killing the boot. */
  loadAliases();
  bootReady = true;
  while (pendingSignals.length) shutdown(pendingSignals.shift());
  var boundPort = (server.address() && server.address().port) || PORT;
  console.log('[Bridgewater] relay + app listening on ' + (tlsActive ? 'https' : 'http') + '://' + HOST + ':' + boundPort);
  if (tlsActive && HTTP_REDIRECT_PORT > 0) {
    redirectServer = http.createServer(function (req, res) {
      var hostHdr = String(req.headers.host || HOST).replace(/:\d+$/, '');
      var dest = 'https://' + hostHdr + (boundPort !== 443 ? ':' + boundPort : '') + (req.url || '/');
      res.writeHead(308, { Location: dest });
      res.end();
    });
    redirectServer.listen(HTTP_REDIRECT_PORT, HOST);
  }
  console.log('[Bridgewater] serving static files from ' + APP_DIR);
  console.log('[Bridgewater] room data directory ' + ROOM_DIR);
  console.log('[Bridgewater] capacity: ' + MAX_ROOMS + ' rooms, ' +
    MAX_LIVE_ROWS + ' rows/room, ' + MAX_INFLIGHT + ' in flight, ' +
    MAX_DEVICES + ' devices/code');
  /* Pre-warm BOTH Brotli & Gzip compression caches for the critical shell and
     Notes Galaxy assets right after listen so the very first visitor pays 0ms CPU. */
  setTimeout(function () {
    [
      'index.html', 'dist/v10.css', 'dist/core.js', 'dist/study.js',
      'dist/nlp.js', 'dist/notes-desk.js', 'dist/notes-desk.css', 'dist/study-tools.css',
      'js/build.js', 'folio/folio-bundle.js', 'folio/galaxy.html'
    ].forEach(function (relPath) {
      var p = path.join(APP_DIR, relPath);
      fs.stat(p, function (e1, st) {
        if (e1 || !st.isFile()) return;
        fs.readFile(p, function (e2, buf) {
          if (e2 || !buf) return;
          compressed(p + '|' + st.size + '|' + st.mtimeMs + '|br|', buf, 'br');
          compressed(p + '|' + st.size + '|' + st.mtimeMs + '|gzip|', buf, 'gzip');
        });
      });
    });
  }, 40);
  /* A snapshot on boot closes the window between a deploy and the first
     scheduled one. It is deliberately after listen: availability first. */
  setTimeout(function () { backupTick(true); }, 4000);
});

/* Snapshot every six hours, and prune beyond the retention window. Unref'd so
   it never keeps the process alive on its own. */
var backuper = setInterval(function () { backupTick(false); }, 6 * 60 * 60 * 1000);
if (backuper.unref) backuper.unref();

/* Housekeeping.
 *
 * A relay that is never restarted accumulates rooms forever. Every room is
 * mirrored to disk the moment it changes, so an idle one can be dropped from
 * memory with no risk: the next request for that code reads it back. Sixty
 * seconds is far more often than this needs to run, and it is unref'd so it
 * never keeps the process alive on its own. */
var sweeper = setInterval(function () {
  var now = Date.now();
  rooms.forEach(function (room, code) {
    if (room.clients.size > 0) return;
    if (now - room.touched < ROOM_IDLE_MS) return;
    /* Wait for any queued append and re-check activity before letting go. */
    Promise.resolve(room.pending).catch(function () {}).then(function () {
      if (room.clients.size === 0 && rooms.get(code) === room && Date.now() - room.touched >= ROOM_IDLE_MS) {
        rooms.delete(code);
      }
    });
  });
  if (rate.size > 2000) {
    rate.forEach(function (e, ip) { if (now - e.t > RATE_WINDOW) rate.delete(ip); });
  }
}, 60000);
if (sweeper.unref) sweeper.unref();

/* Shut down promptly.
 *
 * `server.close()` only stops accepting new connections and then waits for the
 * existing ones to finish. Every synced device holds a long-lived SSE stream
 * open, so on its own it would wait forever and the platform would have to
 * force-kill us on every redeploy. Ending the streams first lets the close
 * complete, and the timer is a backstop in case some other socket lingers. */
var shuttingDown = false;

function shutdown(signal) {
  if (!bootReady) {
    pendingSignals.push(signal);
    console.error('[relay] ' + signal + ' received during boot; deferring until the port is listening');
    return;
  }
  if (shuttingDown) return;
  shuttingDown = true;
  console.error('[relay] shutting down: ' + signal + ' — closing ' + rooms.size + ' room(s)');

  var flushing = [];
  rooms.forEach(function (room) {
    room.clients.forEach(function (res) { try { res.end(); } catch (e) {} });
    room.clients.clear();
    /* The commit queue includes writes that have not reached appendRows yet. */
    flushing.push(room.commit || room.pending);
  });

  /* Stop accepting work immediately, but do not exit until every accepted edit
     has either reached disk or reported its failure to the waiting client. */
  try { server.close(); } catch (e) {}
  if (redirectServer) { try { redirectServer.close(); } catch (e) {} }
  Promise.all(flushing).then(function () { process.exit(0); }, function () { process.exit(1); });

  var force = setTimeout(function () { process.exit(1); }, 10000);
  if (force.unref) force.unref();
}

process.on('SIGHUP', function () {
  reloadAccessPolicy();
  if (tlsActive && typeof server.setSecureContext === 'function') {
    try {
      var next = loadTlsCredentials();
      if (next) server.setSecureContext({ cert: next.cert, key: next.key });
    } catch (e) { console.error('[relay] TLS reload failed:', e.message); }
  }
});
process.on('SIGTERM', function () { shutdown('SIGTERM'); });
process.on('SIGINT', function () { shutdown('SIGINT'); });
process.on('uncaughtException', function (e) {
  console.error('[relay] uncaught', e && e.stack || e);
  shutdown('uncaughtException');
});
