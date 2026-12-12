/**
 * @fileoverview Unified Cross-Chunk Runtime Registry (`globalThis.__NOEMA_CHUNKS__`).
 * Zero imports so core, study, nlp, and notes-desk bundles can register and discover
 * one another cleanly in both browser lazy-loading and Node verification tests.
 */

export function getChunks() {
  if (!globalThis.__NOEMA_CHUNKS__) {
    globalThis.__NOEMA_CHUNKS__ = {
      core: null,
      study: null,
      nlp: null,
      notes: null
    };
  }
  return globalThis.__NOEMA_CHUNKS__;
}

/**
 * Register a loaded chunk API object onto `__NOEMA_CHUNKS__`.
 * @param {'core'|'study'|'nlp'|'notes'} name
 * @param {any} api
 */
export function registerChunk(name, api) {
  const reg = getChunks();
  reg[name] = api;
  return api;
}

/**
 * Retrieve a registered chunk API object (or null if not yet loaded).
 * @param {'core'|'study'|'nlp'|'notes'} name
 */
export function getChunk(name) {
  return getChunks()[name] || null;
}
