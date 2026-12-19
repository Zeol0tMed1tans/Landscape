/**
 * @fileoverview Zero-dependency storage driver bridging Tauri rusqlite IPC,
 * browser IndexedDB + BroadcastChannel, and synchronous memory fallback.
 */
const g = globalThis;
const IDB_NAME = 'landscape_idb_v1';

export function buildFtsQueryTokens(query) {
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

export function createMemoryDriver() {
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
export function createStorageDriver() {
  if (g.__TAURI_INTERNALS__?.invoke) return createTauriDriver(g.__TAURI_INTERNALS__);
  if (typeof g.indexedDB !== 'undefined') return createIndexedDbDriver();
  return createMemoryDriver();
}
export function getStorageDriver() { return activeDriver || (activeDriver = createStorageDriver()); }
export function setStorageDriver(drv) {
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

export function getDriverTelemetry() {
  return { driver: getStorageDriver().name || 'memory', watermarkedRows: lastWm, lastDeltaRows: lastDelta, lastTotalRows: lastTotal, spillActive };
}

export function installStoreSpillGuard(store) {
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
