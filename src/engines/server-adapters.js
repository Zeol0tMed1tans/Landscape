/**
 * @fileoverview Vanir Serverization Adapter Registry.
 * Provides swappable StorageAdapter, SyncTransport, and AuthProvider contracts
 * so local-first E2EE can seamlessly plug into managed cloud backends later.
 */
const storageAdapters = new Map();
const syncTransports = new Map();
const authProviders = new Map();

let activeStorage = 'local-storage-idb';
let activeSync = 'vanir-relay-sse';
let activeAuth = 'zero-knowledge-code';

export function registerStorageAdapter(name, adapter) {
  if (!name || !adapter) return false;
  storageAdapters.set(String(name), adapter);
  return true;
}

export function getStorageAdapter(name) {
  const key = name || activeStorage;
  return storageAdapters.get(key) || storageAdapters.get('local-storage-idb') || null;
}

export function registerSyncTransport(name, transport) {
  if (!name || !transport) return false;
  syncTransports.set(String(name), transport);
  return true;
}

export function getSyncTransport(name) {
  const key = name || activeSync;
  return syncTransports.get(key) || syncTransports.get('vanir-relay-sse') || null;
}

export function registerAuthProvider(name, provider) {
  if (!name || !provider) return false;
  authProviders.set(String(name), provider);
  return true;
}

export function getAuthProvider(name) {
  const key = name || activeAuth;
  return authProviders.get(key) || authProviders.get('zero-knowledge-code') || null;
}

export function setActiveAdapters(opts = {}) {
  if (opts.storage && storageAdapters.has(opts.storage)) activeStorage = opts.storage;
  if (opts.sync && syncTransports.has(opts.sync)) activeSync = opts.sync;
  if (opts.auth && authProviders.has(opts.auth)) activeAuth = opts.auth;
}

export function getServerCapabilities() {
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

// Register default local-first / zero-knowledge relay implementations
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

export const VANIR_ADAPTERS = {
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
