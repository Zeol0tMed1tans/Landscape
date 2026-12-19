/**
 * @fileoverview High-Quota IndexedDB Binary Attachment Vault (`attachment-blob-store.js`).
 * Stores >128 KB attachments as raw binary Blobs in `landscape_att_blobs_v1` instead of
 * base64 inside `localStorage` (~5 MB ceiling), with `navigator.storage.persist()` quota support
 * and clean in-memory Map fallback when `indexedDB` is unavailable.
 * Bundled inside `dist/study.js` (+0 B in `dist/core.js`).
 */

export const ATTACHMENT_BLOB_DB = 'landscape_att_blobs_v1';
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

/**
 * Store a raw attachment Blob in IndexedDB (and memory fallback).
 * @param {string} id
 * @param {Blob} blob
 * @param {{ name?: string, mime?: string, size?: number }} [meta]
 * @returns {Promise<boolean>}
 */
export async function putAttachmentBlob(id, blob, meta = {}) {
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

export function getMemoryAttachmentBlobCount() {
  return memoryBlobs.size;
}

/**
 * Retrieve a stored attachment record `{ id, blob, name, mime, size, updatedAt }` or `null`.
 * @param {string} id
 * @returns {Promise<{ id: string, blob: Blob, name: string, mime: string, size: number, updatedAt: number } | null>}
 */
export async function getAttachmentBlob(id) {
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

/**
 * Enumerate stored attachment metadata using an IDB cursor without retaining `.blob` references.
 * @returns {Promise<Array<{ id: string, name: string, mime: string, size: number, updatedAt: number }>>}
 */
export async function listAttachmentBlobMeta() {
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

/**
 * Check whether an attachment Blob exists without loading Blob bytes into memory.
 * @param {string} id
 * @returns {Promise<boolean>}
 */
export async function hasAttachmentBlob(id) {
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

/**
 * Delete a single attachment Blob from IndexedDB & memory fallback.
 * @param {string} id
 * @returns {Promise<boolean>}
 */
export async function deleteAttachmentBlob(id) {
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

/**
 * Clear all attachment Blobs (used by `Reset All Data`).
 * @returns {Promise<boolean>}
 */
export async function clearAllAttachmentBlobs() {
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

/**
 * Request persistent disk-backed storage quota so large attachments are never evicted under pressure.
 * @returns {Promise<{ persisted: boolean, supported: boolean }>}
 */
export async function requestPersistentAttachmentQuota() {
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

/**
 * Inspect browser origin storage usage, total quota (typically multi-GB), and persistence status.
 * @returns {Promise<{ usage: number, quota: number, persisted: boolean, supported: boolean }>}
 */
export async function getAttachmentStorageQuota() {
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
