/**
 * @fileoverview Decoupled Dual-Mode Usage Time Log (`sp.v10.usage_log.v1`)
 * and Time-Aware Effort Horizon Resolver ('today' vs 'tonight').
 * Default mode is strictly on-device `'local'` (0 network calls); `'server'`
 * mode provides an offline-first cache + outbox queue adapter behind the same API.
 */
export const LS_USAGE_LOG = 'sp.v10.usage_log.v1';
export const LS_USAGE_OUTBOX = 'sp.v10.usage_outbox.v1';
const RETENTION_DAYS = 90;
const COALESCE_SEC = 900;
const ACTIVITY_THROTTLE_MS = 300000;

let memState = null;
let lastActivityMs = 0;

function pad2(n) {
  return n < 10 ? `0${n}` : String(n);
}

export function formatLocalDayKey(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export function isWeekendDate(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date);
  const dow = d.getDay();
  return dow === 0 || dow === 6;
}

export function isDaytimeHour(hour) {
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

export function getUsageTransportMode() {
  return activeAdapter.mode;
}

export function configureUsageTransport(opts = {}) {
  memState = null;
  if (opts?.mode === 'server') {
    activeAdapter = createServerUsageAdapter(opts);
  } else {
    activeAdapter = createLocalUsageAdapter();
  }
  return activeAdapter.mode;
}

export async function flushUsageOutbox() {
  return activeAdapter.flush();
}

export function getUsageLogState() {
  return normalizeUsageState(ensureState());
}

export function getUsageDayRecord(dayKey = formatLocalDayKey()) {
  const st = ensureState();
  return st.days[dayKey] ? { ...st.days[dayKey] } : null;
}

export function resolveEffortHorizon(now = new Date()) {
  const d = now instanceof Date ? now : new Date(now);
  if (isWeekendDate(d)) return 'today';
  if (isDaytimeHour(d.getHours())) return 'today';
  const dayKey = formatLocalDayKey(d);
  const rec = ensureState().days[dayKey];
  return rec && rec.daytimeSeen ? 'today' : 'tonight';
}

export function recordUsageHeartbeat(now = new Date()) {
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

export function resetUsageLog() {
  memState = null;
  activeAdapter.clear();
}

export function reloadUsageLogCache() {
  memState = null;
}

export function startUsageTracker() {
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
