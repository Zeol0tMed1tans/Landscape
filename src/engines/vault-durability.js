/**
 * @fileoverview Vanir 4-Layer Vault Durability Engine (lazy-loaded in study chunk).
 * Coordinates:
 *   Layer 1: LocalStorage + IndexedDB / SQLite live store
 *   Layer 2: OPFS mirror (vanir-vault-mirror.json)
 *   Layer 3: Optional user-linked local .planner.json file (File System Access API)
 *   Layer 4: Encrypted Sync Relay + unpruned permanent server archive
 */
const OPFS_MIRROR_NAME = 'vanir-vault-mirror.json';
let linkedFileHandle = null;
let lastOpfsSyncAt = 0;
let lastFileSyncAt = 0;

export function hasOpfsSupport() {
  try {
    return typeof navigator !== 'undefined' &&
      !!(navigator.storage && typeof navigator.storage.getDirectory === 'function');
  } catch {
    return false;
  }
}

export function hasFileSystemAccessSupport() {
  try {
    return typeof globalThis.showSaveFilePicker === 'function';
  } catch {
    return false;
  }
}

export async function syncOpfsMirror(store) {
  if (!store || typeof store.exportText !== 'function') {
    return { ok: false, error: 'store-missing' };
  }
  if (!hasOpfsSupport()) {
    return { ok: false, error: 'opfs-unavailable' };
  }
  try {
    const root = await navigator.storage.getDirectory();
    const handle = await root.getFileHandle(OPFS_MIRROR_NAME, { create: true });
    const writable = await handle.createWritable();
    const payload = store.exportText();
    await writable.write(payload);
    await writable.close();
    lastOpfsSyncAt = Date.now();
    return { ok: true, fileName: OPFS_MIRROR_NAME, bytes: payload.length, at: lastOpfsSyncAt };
  } catch (err) {
    return { ok: false, error: String((err && err.message) || err || 'opfs-write-failed') };
  }
}

export async function readOpfsMirror() {
  if (!hasOpfsSupport()) return null;
  try {
    const root = await navigator.storage.getDirectory();
    const handle = await root.getFileHandle(OPFS_MIRROR_NAME, { create: false });
    const file = await handle.getFile();
    return await file.text();
  } catch {
    return null;
  }
}

export async function linkLocalVaultFile(store) {
  if (!store || typeof store.exportText !== 'function') {
    return { ok: false, error: 'store-missing' };
  }
  if (!hasFileSystemAccessSupport()) {
    return { ok: false, error: 'fsa-unavailable' };
  }
  try {
    const handle = await globalThis.showSaveFilePicker({
      suggestedName: 'vanir-backup.planner.json',
      types: [{
        description: 'Vanir Backup (.planner.json)',
        accept: { 'application/json': ['.json', '.planner.json'] }
      }]
    });
    const writable = await handle.createWritable();
    const payload = store.exportText();
    await writable.write(payload);
    await writable.close();
    linkedFileHandle = handle;
    lastFileSyncAt = Date.now();
    return { ok: true, name: handle.name || 'vanir-backup.planner.json', bytes: payload.length, at: lastFileSyncAt };
  } catch (err) {
    if (err && err.name === 'AbortError') return { ok: false, cancelled: true };
    return { ok: false, error: String((err && err.message) || err || 'link-failed') };
  }
}

export async function writeLinkedVaultFile(store) {
  if (!linkedFileHandle || !store || typeof store.exportText !== 'function') {
    return { ok: false, error: 'no-linked-file' };
  }
  try {
    const writable = await linkedFileHandle.createWritable();
    const payload = store.exportText();
    await writable.write(payload);
    await writable.close();
    lastFileSyncAt = Date.now();
    return { ok: true, name: linkedFileHandle.name || 'vanir-backup.planner.json', bytes: payload.length, at: lastFileSyncAt };
  } catch (err) {
    return { ok: false, error: String((err && err.message) || err || 'write-failed') };
  }
}

export function getDurabilityStatus(store, sync) {
  const health = store && typeof store.dataHealth === 'function' ? store.dataHealth() : {};
  const meta = store && typeof store.meta === 'function' ? store.meta() : {};
  const syncStatus = sync && typeof sync.state === 'function' ? sync.state() : null;
  const syncOn = !!(meta && meta.syncEnabled && meta.syncCode);
  return {
    layers: {
      localPrimary: { ok: true, safetyCopies: Number(health.safetyCopies || 0) },
      opfsMirror: { supported: hasOpfsSupport(), fileName: OPFS_MIRROR_NAME, lastSyncAt: lastOpfsSyncAt },
      linkedFile: {
        supported: hasFileSystemAccessSupport(),
        linked: !!linkedFileHandle,
        name: linkedFileHandle ? String(linkedFileHandle.name || '') : '',
        lastSyncAt: lastFileSyncAt
      },
      permanentRelay: {
        configured: syncOn,
        connected: !!(syncStatus && syncStatus.state === 'connected'),
        lastSync: Number((meta && meta.lastSync) || 0)
      }
    },
    activeCount: 1 + (lastOpfsSyncAt ? 1 : 0) + (linkedFileHandle ? 1 : 0) + (syncOn ? 1 : 0)
  };
}
