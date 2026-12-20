/**
 * @fileoverview Synced Burden (Task) File Attachments (`attachments.js`).
 * Small attachments (<=128 KB) inline cleanly; larger files (>128 KB) store raw binary
 * Blobs in IndexedDB (`attachment-blob-store.js`) to bypass ~5 MB `localStorage` caps and
 * sync across devices via `/api/files/upload` & `/api/files/get` when Sync is active.
 * Bundled inside `dist/study.js` (+0 B in `dist/core.js`).
 */
import { getStore, getSync, getU, withRelayUrl } from './env.js';
import { isZh, t } from './i18n.js';
import { el } from '../ui/dom.js';
import { openDialog } from '../ui/dialog.js';
import { showToast } from '../ui/toast.js';
import {
  clearAllAttachmentBlobs,
  deleteAttachmentBlob,
  getAttachmentBlob,
  getAttachmentStorageQuota,
  hasAttachmentBlob,
  listAttachmentBlobMeta,
  putAttachmentBlob,
  requestPersistentAttachmentQuota
} from './attachment-blob-store.js';

export const MAX_ATTACHMENT_BYTES = Infinity; // No artificial cap per synced attachment
export const INLINE_ATTACHMENT_MAX_BYTES = 128 * 1024; // 128 KB inline threshold; larger files live in IDB Vault

export { clearAllAttachmentBlobs, getAttachmentStorageQuota, hasAttachmentBlob, listAttachmentBlobMeta, requestPersistentAttachmentQuota };

let activeViewerBlobUrl = '';

export function formatFileSize(bytes) {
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

/**
 * Read a browser File into a compact attachment record.
 * Files <= 128 KB are stored inline; files > 128 KB are stored as raw binary Blobs in IndexedDB
 * (`landscape_att_blobs_v1`) with `dataUrl: ''` so `localStorage` never hits its ~5 MB limit.
 * @param {File | Blob & { name?: string }} file
 * @returns {Promise<{ id: string, name: string, mime: string, size: number, storage: 'inline'|'idb', dataUrl: string, remoteFileId: string, addedAt: number }>}
 */
export async function readFileAsAttachment(file) {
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

export function resolveRelayFileUrl(pathWithQuery) {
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

/**
 * Mirror or update a task attachment inside `folio_note` so it appears in Notes (by subject)
 * and syncs across devices automatically. Never duplicates >128 KB `dataUrl` onto `folio_note`.
 * @param {{ id: string, kind: 'homework'|'todo', title: string, subjectId?: string }} taskSpec
 * @param {any} att
 * @param {any} [storeOverride]
 */
export function syncAttachmentNote(taskSpec, att, storeOverride) {
  const store = storeOverride || getStore();
  if (!store || !att?.id) return null;
  const noteId = noteIdForAtt(att);
  att.noteId = noteId;
  const existing = store.get?.('folio_note', noteId);
  const subId = taskSpec?.subjectId ? (String(taskSpec.subjectId).startsWith('ps_') ? taskSpec.subjectId : `ps_${taskSpec.subjectId}`) : '';
  const now = Date.now();
  const sizeNum = Number(att.size) || 0;
  const storageMode = att.storage || (sizeNum > INLINE_ATTACHMENT_MAX_BYTES ? 'idb' : 'inline');
  // Task-owned folio_note mirrors never duplicate inline dataUrl (resolveAttachmentDataUrl resolves from task)
  const noteDataUrl = taskSpec?.id ? '' : (storageMode !== 'idb' && sizeNum <= INLINE_ATTACHMENT_MAX_BYTES ? (att.dataUrl || '') : '');
  const payload = {
    ...(existing && !existing._del ? existing : {}),
    id: noteId,
    _del: false,
    title: `[${att.name}] ${taskSpec?.title || 'Task'}`,
    body: `Attached to ${taskSpec?.title || 'task'} (${formatFileSize(sizeNum)})`,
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

/**
 * Attach a file payload to a task record and mirror it into `folio_note` + sync.
 */
export function attachFileToTask(taskSpec, att, storeOverride) {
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

/**
 * Remove an attachment from a task, its mirrored `folio_note`, and its IDB blob.
 */
export function removeAttachmentFromTask(taskSpec, attId, storeOverride) {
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

/**
 * Keep mirrored `folio_note` metadata (subject, task title) synced when a task is edited.
 */
export function syncTaskAttachmentsMeta(taskSpec, prevAttachments, nextAttachments, storeOverride) {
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

/**
 * Migrate inline base64 attachments exceeding `maxInlineBytes` (default 128 KB) out of Store into
 * the IndexedDB Attachment Vault (`landscape_att_blobs_v1`), and deduplicate legacy `folio_note` mirrors.
 * @param {any} [storeOverride]
 * @param {{ maxInlineBytes?: number }} [opts]
 * @returns {Promise<{ migrated: number, bytesFreed: number }>}
 */
function shouldOffloadInlineAttachment(att, maxInlineBytes) {
  if (!att?.id || !att.dataUrl) return false;
  if (maxInlineBytes === 0) return true;
  const sizeNum = Number(att.size) || 0;
  return sizeNum > maxInlineBytes || att.dataUrl.length > maxInlineBytes;
}

async function persistInlineAttachmentBlob(att) {
  const sizeNum = Number(att.size) || 0;
  if (await hasAttachmentBlob(att.id)) return { ok: true, size: sizeNum, blob: null };
  const blob = dataUrlToBlob(att.dataUrl, att.mime);
  if (!blob) return { ok: false, size: sizeNum, blob: null };
  const ok = await putAttachmentBlob(att.id, blob, { name: att.name, mime: att.mime, size: sizeNum || blob.size });
  return { ok, size: sizeNum || blob.size, blob: ok ? blob : null };
}

async function migrateTaskCollectionAttachments(store, col, maxInlineBytes, synced) {
  const kind = col === 'todos' ? 'todo' : 'homework';
  let migrated = 0;
  let bytesFreed = 0;
  for (const rec of (store.all?.(col) || [])) {
    if (!rec || rec._del || !Array.isArray(rec.attachments) || !rec.attachments.length) continue;
    let changed = false;
    const nextAtts = [];
    for (const att of rec.attachments) {
      if (!shouldOffloadInlineAttachment(att, maxInlineBytes)) {
        nextAtts.push(att);
        continue;
      }
      const persisted = await persistInlineAttachmentBlob(att);
      if (!persisted.ok) {
        nextAtts.push(att);
        continue;
      }
      bytesFreed += att.dataUrl.length;
      const stripped = { ...att, storage: 'idb', dataUrl: '', size: persisted.size };
      nextAtts.push(stripped);
      syncAttachmentNote({ id: rec.id, kind, title: rec.title || '', subjectId: rec.subjectId || '' }, stripped, store);
      if (synced && !stripped.remoteFileId) {
        uploadAttachmentBlobToRelay({ id: rec.id, kind }, stripped, store, persisted.blob).catch(() => {});
      }
      changed = true;
      migrated++;
    }
    if (changed) store.patch(col, rec.id, { attachments: nextAtts });
  }
  return { migrated, bytesFreed };
}

async function migrateFolioNoteAttachments(store, maxInlineBytes) {
  let migrated = 0;
  let bytesFreed = 0;
  for (const n of (store.all?.('folio_note') || [])) {
    if (!n || n._del || !n.attachment?.id || !n.attachment.dataUrl) continue;
    const att = n.attachment;
    if (att.taskId) {
      const ownerCol = att.taskKind === 'todo' ? 'todos' : 'homework';
      const owner = store.get?.(ownerCol, att.taskId);
      const ownerAtt = owner && !owner._del && Array.isArray(owner.attachments) ? owner.attachments.find((x) => x && x.id === att.id) : null;
      const persisted = ownerAtt?.dataUrl ? { ok: true } : await persistInlineAttachmentBlob(att);
      if (!persisted.ok) continue;
      bytesFreed += att.dataUrl.length;
      store.put('folio_note', {
        ...n,
        attachment: { ...att, storage: ownerAtt?.storage || att.storage || 'idb', dataUrl: '' },
        updated: Date.now()
      });
      migrated++;
      continue;
    }
    if (!shouldOffloadInlineAttachment(att, maxInlineBytes)) continue;
    const persisted = await persistInlineAttachmentBlob(att);
    if (!persisted.ok) continue;
    bytesFreed += att.dataUrl.length;
    store.put('folio_note', {
      ...n,
      attachment: { ...att, storage: 'idb', dataUrl: '', size: persisted.size },
      updated: Date.now()
    });
    migrated++;
  }
  return { migrated, bytesFreed };
}

export async function migrateInlineAttachmentsToBlobStore(storeOverride, opts = {}) {
  const store = storeOverride || getStore();
  if (!store) return { migrated: 0, bytesFreed: 0 };
  const maxInlineBytes = Number.isFinite(Number(opts?.maxInlineBytes)) ? Math.max(0, Number(opts.maxInlineBytes)) : INLINE_ATTACHMENT_MAX_BYTES;
  const synced = Boolean(getSync()?.state?.()?.code);
  const hw = await migrateTaskCollectionAttachments(store, 'homework', maxInlineBytes, synced);
  const td = await migrateTaskCollectionAttachments(store, 'todos', maxInlineBytes, synced);
  const fn = await migrateFolioNoteAttachments(store, maxInlineBytes);
  const migrated = hw.migrated + td.migrated + fn.migrated;
  const bytesFreed = hw.bytesFreed + td.bytesFreed + fn.bytesFreed;
  if (migrated > 0) store.flush?.();
  return { migrated, bytesFreed };
}

/**
 * Collect all active burden attachments (from tasks + synced folio_note mirrors), filtered optionally by subjectId.
 */
export function getAllBurdenAttachments(storeOverride, subjectFilterId = '') {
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

/**
 * Resolve an attachment's inline dataUrl directly or from its source task record.
 * @param {any} att
 * @param {any} [storeOverride]
 */
export function resolveAttachmentDataUrl(att, storeOverride) {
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

/**
 * Resolve binary `{ blob, mime, dataUrl }` from inline dataUrl, IndexedDB Vault, or sync relay.
 * @param {any} att
 * @param {any} [storeOverride]
 * @returns {Promise<{ blob: Blob | null, mime: string, dataUrl: string } | null>}
 */
export async function resolveAttachmentBlob(att, storeOverride) {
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

/**
 * Safely trigger download for an attachment (sync for inline `dataUrl`, async for IndexedDB/relay blobs).
 * @param {any} att
 * @param {any} [storeOverride]
 */
export function downloadAttachment(att, storeOverride) {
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

/**
 * Open and display an attached file in an in-app viewer modal.
 * Returns `true` synchronously for inline `dataUrl` attachments, or `Promise<boolean>` for IndexedDB/relay blobs.
 * @param {any} att
 * @param {any} [storeOverride]
 */
export function openAttachment(att, storeOverride) {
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

function encodeBytesChunksToParts(bytes, parts) {
  const CHUNK = 49152; // Multiple of 3 bytes so intermediate base64 chunks never emit padding
  for (let off = 0; off < bytes.length; off += CHUNK) {
    const slice = bytes.subarray(off, Math.min(bytes.length, off + CHUNK));
    if (typeof globalThis.btoa === 'function') {
      let bin = '';
      for (let i = 0; i < slice.length; i++) bin += String.fromCharCode(slice[i]);
      parts.push(globalThis.btoa(bin));
    } else if (typeof Buffer === 'function') {
      parts.push(Buffer.from(slice).toString('base64'));
    }
  }
}

function strictDecodeBase64(b64) {
  if (typeof b64 !== 'string') return null;
  const clean = b64.replace(/\s+/g, '');
  if (clean.length % 4 !== 0 || !/^[A-Za-z0-9+/]*={0,2}$/.test(clean)) return null;
  try {
    if (typeof globalThis.atob === 'function') {
      const bin = globalThis.atob(clean);
      const out = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
      return out;
    }
    if (typeof Buffer === 'function') {
      return new Uint8Array(Buffer.from(clean, 'base64'));
    }
  } catch (_) {}
  return null;
}

/**
 * Stream-assemble a composite backup `Blob` including Store JSON and all Attachment Vault binary Blobs.
 * Encodes one Blob at a time in 48 KB chunks to avoid V8/JSC max-string-length RangeErrors.
 * @param {any} [storeOverride]
 * @returns {Promise<{ blob: Blob, attachmentCount: number, vaultBytes: number }>}
 */
export async function buildVaultBackupBlob(storeOverride) {
  const store = storeOverride || getStore();
  if (!store) throw new Error('missing_store');
  const rawEnv = store.exportEnvelope?.() || {};
  const env = {
    ...rawEnv,
    app: 'landscape',
    kind: 'landscape-backup',
    schema: 1,
    exportedAt: rawEnv.exportedAt || new Date().toISOString(),
    build: String(globalThis.APP_BUILD || '')
  };
  const baseJson = JSON.stringify(env);
  const parts = [baseJson.slice(0, -1), ',"_attachmentVault":{"version":1,"entries":{'];

  const refs = getAllBurdenAttachments(store);
  const seen = new Set();
  let attachmentCount = 0;
  let vaultBytes = 0;
  let wroteEntry = false;

  for (const ref of refs) {
    const id = ref?.att?.id;
    if (!id || seen.has(id)) continue;
    seen.add(id);
    const rec = await getAttachmentBlob(id);
    if (!rec?.blob) continue;
    const buf = await rec.blob.arrayBuffer();
    const bytes = new Uint8Array(buf);
    if (wroteEntry) parts.push(',');
    wroteEntry = true;
    const metaHead = `${JSON.stringify(String(id))}:{"name":${JSON.stringify(String(rec.name || ref.att.name || 'attachment'))},"mime":${JSON.stringify(String(rec.mime || ref.att.mime || 'application/octet-stream'))},"size":${Number(bytes.byteLength) || 0},"base64":"`;
    parts.push(metaHead);
    encodeBytesChunksToParts(bytes, parts);
    parts.push('"}');
    attachmentCount += 1;
    vaultBytes += bytes.byteLength;
    if (bytes.byteLength > 1024 * 1024) {
      await new Promise((r) => setTimeout(r, 0));
    }
  }

  parts.push('}}}');
  const blob = new Blob(parts, { type: 'application/json' });
  return { blob, attachmentCount, vaultBytes };
}

/**
 * Parse and validate a backup JSON + optional `_attachmentVault` before mutating local state.
 * @param {string} rawText
 * @param {'merge'|'replace'} [mode]
 * @param {any} [storeOverride]
 * @returns {Promise<{ ok: boolean, error?: string, restoredBlobs: number }>}
 */
export async function importVaultBackupJson(rawText, mode = 'replace', storeOverride) {
  const store = storeOverride || getStore();
  if (!store || typeof rawText !== 'string') return { ok: false, error: 'invalid', restoredBlobs: 0 };
  let parsed = null;
  try {
    parsed = JSON.parse(rawText);
  } catch (_) {
    return { ok: false, error: 'invalid', restoredBlobs: 0 };
  }
  if (!store.validate?.(parsed)) {
    return { ok: false, error: 'invalid', restoredBlobs: 0 };
  }

  const decoded = [];
  if (parsed._attachmentVault !== undefined) {
    const vault = parsed._attachmentVault;
    if (!vault || typeof vault !== 'object' || vault.version !== 1 || !vault.entries || typeof vault.entries !== 'object' || Array.isArray(vault.entries)) {
      return { ok: false, error: 'invalid_vault', restoredBlobs: 0 };
    }
    for (const [id, ent] of Object.entries(vault.entries)) {
      if (!id || !ent || typeof ent !== 'object' || typeof ent.base64 !== 'string') {
        return { ok: false, error: 'invalid_vault', restoredBlobs: 0 };
      }
      const bytes = strictDecodeBase64(ent.base64);
      if (!bytes) {
        return { ok: false, error: 'invalid_vault', restoredBlobs: 0 };
      }
      const mime = String(ent.mime || 'application/octet-stream');
      const blob = typeof Blob === 'function' ? new Blob([bytes], { type: mime }) : null;
      if (!blob) return { ok: false, error: 'blob_unsupported', restoredBlobs: 0 };
      decoded.push({
        id: String(id),
        blob,
        name: String(ent.name || 'attachment'),
        mime,
        size: Number(bytes.byteLength) || 0
      });
    }
  }

  const normalizedMode = mode === 'merge' ? 'merge' : 'replace';
  const prevBlobsHadToWait = normalizedMode === 'replace' ? clearAllAttachmentBlobs() : Promise.resolve(true);
  await prevBlobsHadToWait;
  if (decoded.length) {
    await Promise.all(decoded.map((d) => putAttachmentBlob(d.id, d.blob, { name: d.name, mime: d.mime, size: d.size })));
  }
  const res = store.importEnvelope?.(parsed, normalizedMode);
  if (res && res.ok === false) {
    return { ok: false, error: res.error || 'invalid', restoredBlobs: 0 };
  }
  return { ok: true, restoredBlobs: decoded.length };
}
