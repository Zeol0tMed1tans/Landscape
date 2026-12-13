/**
 * @fileoverview Synced Burden (Task) File Attachments (`attachments.js`).
 * Stores compact file payloads directly on task records, mirrors them cleanly into
 * `folio_note` (grouped by subject & synced across devices via SYNC), and exposes
 * subject-grouped queries for Valley & Notes. Bundled inside `dist/study.js`.
 */
import { getStore, getSync, getU } from './env.js';

export const MAX_ATTACHMENT_BYTES = 2 * 1024 * 1024; // 2 MB cap per synced attachment

export function formatFileSize(bytes) {
  const n = Number(bytes) || 0;
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}

/**
 * Read a browser File into a serializable attachment object.
 * @param {File} file
 * @returns {Promise<{ id: string, name: string, mime: string, size: number, dataUrl: string, addedAt: number }>}
 */
export function readFileAsAttachment(file) {
  return new Promise((resolve, reject) => {
    if (!file) return reject(new Error('no_file'));
    if (file.size > MAX_ATTACHMENT_BYTES) return reject(new Error('file_too_large'));
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('read_failed'));
    reader.onload = () => {
      const u = getU();
      const id = u?.uid ? u.uid('att') : `att_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
      resolve({
        id,
        name: String(file.name || 'file').slice(0, 140),
        mime: String(file.type || 'application/octet-stream').slice(0, 120),
        size: Number(file.size) || 0,
        dataUrl: String(reader.result || ''),
        addedAt: Date.now()
      });
    };
    reader.readAsDataURL(file);
  });
}

function noteIdForAtt(att) {
  return att?.noteId || `fn_att_${att?.id || ''}`;
}

/**
 * Mirror or update a task attachment inside `folio_note` so it appears in Notes (by subject)
 * and syncs across devices automatically.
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
  const payload = {
    ...(existing && !existing._del ? existing : {}),
    id: noteId,
    _del: false,
    title: `[${att.name}] ${taskSpec?.title || 'Burden'}`,
    body: `Attached to ${taskSpec?.title || 'burden'} (${formatFileSize(att.size)})`,
    subjectId: subId,
    tags: ['attachment', 'burden'],
    starred: Boolean(existing?.starred),
    attachment: {
      id: att.id,
      name: att.name,
      mime: att.mime || '',
      size: Number(att.size) || 0,
      dataUrl: att.dataUrl || '',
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

/**
 * Attach a file payload to a task record and mirror it into `folio_note` + sync.
 */
export function attachFileToTask(taskSpec, att, storeOverride) {
  const store = storeOverride || getStore();
  if (!store || !taskSpec?.id || !att?.id) return null;
  const col = taskSpec.kind === 'todo' ? 'todos' : 'homework';
  const cur = store.get?.(col, taskSpec.id);
  if (!cur || cur._del) return null;
  const list = Array.isArray(cur.attachments) ? cur.attachments.filter((x) => x && x.id !== att.id) : [];
  const stamped = { ...att, noteId: noteIdForAtt(att) };
  list.push(stamped);
  store.patch(col, taskSpec.id, { attachments: list });
  syncAttachmentNote({ id: taskSpec.id, kind: taskSpec.kind || 'homework', title: cur.title || taskSpec.title || '', subjectId: cur.subjectId ?? taskSpec.subjectId ?? '' }, stamped, store);
  getSync()?.now?.();
  return stamped;
}

/**
 * Remove an attachment from a task and its mirrored `folio_note`.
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
    }
  }
  for (const att of (nextAttachments || [])) {
    syncAttachmentNote(taskSpec, att, store);
  }
  getSync()?.now?.();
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
 * Safely trigger download for an attachment's Data URL.
 */
export function downloadAttachment(att) {
  const doc = globalThis.document;
  if (!doc || !att?.dataUrl) return false;
  try {
    const a = doc.createElement('a');
    a.href = att.dataUrl;
    a.download = att.name || 'attachment';
    doc.body?.appendChild?.(a);
    a.click();
    a.remove?.();
    return true;
  } catch (_) {
    return false;
  }
}
