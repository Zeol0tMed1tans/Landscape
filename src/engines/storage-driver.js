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

function createTauriDriver(tauri) {
  const listeners = new Set();
  let wired = false;
  const emit = (p) => { if (p && typeof p === 'object') listeners.forEach((fn) => { try { fn(p); } catch (_) {} }); };
  const hook = () => {
    if (wired) return;
    wired = true;
    g.__onTauriStoreCommitted = emit;
    try { (tauri.event || g.__TAURI__?.event)?.listen?.('store-rows-committed', (e) => emit(e?.payload)); } catch (_) {}
  };
  return {
    name: 'tauri-sqlite',
    bootstrap: () => tauri.invoke('storage_bootstrap', {}),
    upsertBatch: (rows = [], kv = [], metaRev = null) => tauri.invoke('storage_upsert_batch', { rows, kv, meta_rev: metaRev }),
    searchNotes: (query, limit = 30, fb = []) => tauri.invoke('storage_search_notes', { query: String(query || ''), limit }).catch(() => searchNotesMemory(fb, query, limit)),
    saveSnapshot: (snap) => tauri.invoke('storage_save_snapshot', snap),
    wipe: () => tauri.invoke('storage_wipe', {}),
    onCommitted: (fn) => { hook(); listeners.add(fn); return () => listeners.delete(fn); }
  };
}

function createIndexedDbDriver() {
  const id = winId();
  const listeners = new Set();
  let dbP = null;
  let bc = null;
  const getDb = () => (dbP || (dbP = new Promise((res, rej) => {
    try {
      const req = g.indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains('records')) db.createObjectStore('records', { keyPath: ['collection', 'id'] });
        if (!db.objectStoreNames.contains('kv_meta')) db.createObjectStore('kv_meta', { keyPath: 'key' });
        if (!db.objectStoreNames.contains('snapshots')) db.createObjectStore('snapshots', { keyPath: 'id' });
      };
      req.onsuccess = () => res(req.result);
      req.onerror = () => rej(req.error || new Error('idb_open_failed'));
    } catch (e) { rej(e); }
  })));
  const hookBc = () => {
    if (bc || typeof g.BroadcastChannel !== 'function') return;
    try {
      bc = new g.BroadcastChannel('landscape.store.v1');
      bc.onmessage = (e) => {
        if (e?.data && e.data.source_window !== id) listeners.forEach((fn) => { try { fn(e.data); } catch (_) {} });
      };
    } catch (_) { bc = null; }
  };
  return {
    name: 'indexeddb',
    async bootstrap() {
      try {
        const db = await getDb();
        const tx = db.transaction(['records', 'kv_meta', 'snapshots'], 'readonly');
        const [records, kv, snapshots] = await Promise.all(['records', 'kv_meta', 'snapshots'].map((s) => reqP(tx.objectStore(s).getAll())));
        return { records: records || [], kv: kv || [], snapshots: snapshots || [], integrity_ok: true, integrity_error: null, quarantined_path: null };
      } catch (e) {
        return { records: [], kv: [], snapshots: [], integrity_ok: false, integrity_error: e?.message || 'indexeddb_corrupt', quarantined_path: 'indexeddb://landscape_idb_v1' };
      }
    },
    async upsertBatch(rows = [], kv = [], metaRev = null) {
      const db = await getDb();
      const tx = db.transaction(['records', 'kv_meta'], 'readwrite');
      const rs = tx.objectStore('records');
      const ks = tx.objectStore('kv_meta');
      const validRows = rows.filter((r) => r?.collection && r?.id);
      const existing = await Promise.all(validRows.map((row) => reqP(rs.get([row.collection, row.id]))));
      validRows.forEach((row, i) => {
        if (!existing[i] || Number(existing[i].rev || 0) <= Number(row.rev || 0)) rs.put(row);
      });
      for (const e of kv) if (e?.key) ks.put(e);
      await txDone(tx);
      hookBc();
      try { bc?.postMessage({ source_window: id, rows, kv, meta_rev: metaRev, wiped: false }); } catch (_) {}
      return { ok: true, upserted: rows.length, kv_written: kv.length };
    },
    searchNotes: async (q, l = 30, fb = []) => searchNotesMemory(fb, q, l),
    async saveSnapshot(snap) {
      const tx = (await getDb()).transaction(['snapshots'], 'readwrite');
      tx.objectStore('snapshots').put(snap);
      return txDone(tx);
    },
    async wipe() {
      const tx = (await getDb()).transaction(['records', 'kv_meta', 'snapshots'], 'readwrite');
      ['records', 'kv_meta', 'snapshots'].forEach((s) => tx.objectStore(s).clear());
      await txDone(tx);
      hookBc();
      try { bc?.postMessage({ source_window: id, rows: [], kv: [], meta_rev: null, wiped: true }); } catch (_) {}
    },
    onCommitted(fn) { hookBc(); listeners.add(fn); return () => listeners.delete(fn); }
  };
}

export function createMemoryDriver() {
  const recMap = new Map();
  const kvMap = new Map();
  const snapMap = new Map();
  const listeners = new Set();
  const id = winId();
  const bcast = (evt) => listeners.forEach((fn) => { try { fn(evt); } catch (_) {} });
  return {
    name: 'memory',
    bootstrap: async () => ({ records: [...recMap.values()], kv: [...kvMap.values()], snapshots: [...snapMap.values()], integrity_ok: true, integrity_error: null, quarantined_path: null }),
    async upsertBatch(rows = [], kv = [], metaRev = null) {
      for (const r of rows) {
        if (!r?.collection || !r?.id) continue;
        const k = `${r.collection}\0${r.id}`;
        const prev = recMap.get(k);
        if (!prev || Number(prev.rev || 0) <= Number(r.rev || 0)) recMap.set(k, r);
      }
      for (const e of kv) if (e?.key) kvMap.set(e.key, e);
      bcast({ source_window: id, rows, kv, meta_rev: metaRev, wiped: false });
      return { ok: true, upserted: rows.length, kv_written: kv.length };
    },
    searchNotes: async (q, l = 30, fb = []) => searchNotesMemory(fb, q, l),
    saveSnapshot: async (snap) => { if (snap?.id) snapMap.set(snap.id, snap); },
    async wipe() {
      recMap.clear(); kvMap.clear(); snapMap.clear();
      bcast({ source_window: id, rows: [], kv: [], meta_rev: null, wiped: true });
    },
    onCommitted: (fn) => { listeners.add(fn); return () => listeners.delete(fn); }
  };
}

let activeDriver = null;
export function createStorageDriver() {
  if (g.__TAURI_INTERNALS__?.invoke) return createTauriDriver(g.__TAURI_INTERNALS__);
  if (typeof g.indexedDB !== 'undefined') return createIndexedDbDriver();
  return createMemoryDriver();
}
export function getStorageDriver() { return activeDriver || (activeDriver = createStorageDriver()); }
export function setStorageDriver(drv) { return (activeDriver = drv || createStorageDriver()); }
