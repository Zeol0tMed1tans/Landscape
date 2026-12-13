/**
 * @fileoverview Synced Burden (Task) File Attachments (`attachments.js`).
 * Stores compact file payloads directly on task records, mirrors them cleanly into
 * `folio_note` (grouped by subject & synced across devices via SYNC), and exposes
 * subject-grouped queries for Valley & Notes. Bundled inside `dist/study.js`.
 */
import { getStore, getSync, getU } from './env.js';
import { isZh, t } from './i18n.js';
import { el } from '../ui/dom.js';
import { openDialog } from '../ui/dialog.js';
import { showToast } from '../ui/toast.js';

export const MAX_ATTACHMENT_BYTES = Infinity; // No artificial cap per synced attachment

let activeViewerBlobUrl = '';

export function formatFileSize(bytes) {
  const n = Number(bytes) || 0;
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  if (n < 1024 * 1024 * 1024) return `${(n / (1024 * 1024)).toFixed(2)} MB`;
  return `${(n / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

/**
 * Read a browser File into a serializable attachment object.
 * @param {File} file
 * @returns {Promise<{ id: string, name: string, mime: string, size: number, dataUrl: string, addedAt: number }>}
 */
export function readFileAsAttachment(file) {
  return new Promise((resolve, reject) => {
    if (!file) return reject(new Error('no_file'));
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
      dataUrl: (Number(att.size) || 0) <= 4 * 1024 * 1024 ? (att.dataUrl || '') : '',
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
  store.flush?.();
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
    }
  }
  for (const att of (nextAttachments || [])) {
    syncAttachmentNote(taskSpec, att, store);
  }
  store.flush?.();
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
 * Resolve an attachment's dataUrl directly or from its source task record.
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

function revokeViewerBlob() {
  if (!activeViewerBlobUrl) return;
  try { URL.revokeObjectURL?.(activeViewerBlobUrl); } catch (_) {}
  activeViewerBlobUrl = '';
}

/**
 * Safely trigger download for an attachment (resolves Blob URL for large files).
 * @param {any} att
 * @param {any} [storeOverride]
 */
export function downloadAttachment(att, storeOverride) {
  const doc = globalThis.document;
  const dataUrl = resolveAttachmentDataUrl(att, storeOverride);
  if (!doc || !dataUrl) return false;
  const blobUrl = dataUrlToBlobUrl(dataUrl, inferAttachmentMime(att, dataUrl));
  const href = blobUrl || dataUrl;
  try {
    const a = doc.createElement('a');
    a.href = href;
    a.download = att.name || 'attachment';
    doc.body?.appendChild?.(a);
    a.click();
    a.remove?.();
    if (blobUrl) setTimeout(() => { try { URL.revokeObjectURL?.(blobUrl); } catch (_) {} }, 15000);
    return true;
  } catch (_) {
    if (blobUrl) { try { URL.revokeObjectURL?.(blobUrl); } catch (_2) {} }
    return false;
  }
}

/**
 * Open and display an attached file in an in-app viewer modal (image, text/code, PDF, audio/video, or download/new-tab fallback).
 * @param {any} att
 * @param {any} [storeOverride]
 */
export function openAttachment(att, storeOverride) {
  const zh = isZh();
  const dataUrl = resolveAttachmentDataUrl(att, storeOverride);
  if (!dataUrl) {
    showToast(zh ? '找不到该文件内容。' : 'Attachment data is unavailable.', 'warn');
    return false;
  }
  const mime = inferAttachmentMime(att, dataUrl);
  revokeViewerBlob();
  const blobUrl = dataUrlToBlobUrl(dataUrl, mime);
  if (blobUrl) activeViewerBlobUrl = blobUrl;
  const openHref = blobUrl || dataUrl;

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
      text: decodeTextPreview(dataUrl),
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
