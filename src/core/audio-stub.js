/**
 * @fileoverview Lean Core Audio Bridge (`audio-stub.js`).
 * Delegates Web Audio synthesis (`src/core/audio.js`) lazily to `dist/study.js`.
 */
export function initAudioUnlock() { return globalThis.__VANIR_AUDIO__?.initAudioUnlock?.(); }
export function playUiTick() { return globalThis.__VANIR_AUDIO__?.playUiTick?.() || false; }
export function playSuccessChime() { return globalThis.__VANIR_AUDIO__?.playSuccessChime?.() || false; }
