/**
 * @fileoverview Shared Web Audio 16-Bit Synthesizer & Persistent Gesture Unlock.
 * Fixes silent audio on Safari / Tauri macOS WKWebView / Chrome by keeping
 * unlock listeners active until AudioContext reaches `running`, playing a silent
 * 1-sample buffer on unlock, and awaiting `ctx.resume()` before scheduling notes.
 * Zero innerHTML, zero Unicode emojis.
 */

const LS_SFX_ON = 'sp.v10.sfx';

let audioCtx = null;
let unlocked = false;
let hookBound = false;

export function getSoundPref() {
  try {
    return localStorage.getItem(LS_SFX_ON) !== '0';
  } catch (_) {
    return true;
  }
}

export function setSoundPref(enabled) {
  const on = Boolean(enabled);
  try { localStorage.setItem(LS_SFX_ON, on ? '1' : '0'); } catch (_) {}
  return on;
}

function getOrCreateCtx() {
  const Ctx = globalThis.AudioContext || globalThis.webkitAudioContext;
  if (typeof Ctx !== 'function') return null;
  if (!audioCtx || audioCtx.state === 'closed') {
    try {
      audioCtx = new Ctx();
    } catch (_) {
      return null;
    }
  }
  return audioCtx;
}

function tryUnlockFromGesture() {
  const ctx = getOrCreateCtx();
  if (!ctx) return;
  if (ctx.state === 'suspended') {
    try {
      const p = ctx.resume?.();
      if (p && typeof p.then === 'function') {
        p.then(() => {
          if (ctx.state === 'running') markUnlocked();
        }).catch(() => {});
      }
    } catch (_) {}
  }
  try {
    if (typeof ctx.createBuffer === 'function' && typeof ctx.createBufferSource === 'function') {
      const buf = ctx.createBuffer(1, 1, 22050);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.connect(ctx.destination);
      src.start(0);
    }
  } catch (_) {}
  if (ctx.state === 'running') markUnlocked();
}

function markUnlocked() {
  if (unlocked) return;
  unlocked = true;
  if (typeof globalThis.removeEventListener === 'function') {
    for (const evt of ['pointerdown', 'click', 'touchstart', 'keydown']) {
      globalThis.removeEventListener(evt, tryUnlockFromGesture, true);
    }
  }
}

/**
 * Attach persistent capture-phase gesture unlock listeners until AudioContext runs cleanly.
 */
export function initAudioUnlock() {
  if (hookBound || typeof globalThis.addEventListener !== 'function') return;
  hookBound = true;
  for (const evt of ['pointerdown', 'click', 'touchstart', 'keydown']) {
    globalThis.addEventListener(evt, tryUnlockFromGesture, true);
  }
}

function withAudio(fn) {
  const ctx = getOrCreateCtx();
  if (!ctx || ctx.state === 'closed') return false;
  if (ctx.state === 'suspended' && typeof ctx.resume === 'function') {
    try {
      const p = ctx.resume();
      if (p && typeof p.then === 'function') {
        p.then(() => {
          if (ctx.state !== 'closed') fn(ctx);
        }).catch(() => {});
        return true;
      }
    } catch (_) {}
  }
  try {
    fn(ctx);
    return true;
  } catch (_) {
    return false;
  }
}

function playTone(ctx, freq, startOffset, duration, type, peakGain, endFreq) {
  const t0 = (ctx.currentTime || 0) + startOffset;
  const osc = ctx.createOscillator?.();
  const gain = ctx.createGain?.();
  if (!osc || !gain) return;
  osc.type = type || 'triangle';
  osc.frequency?.setValueAtTime?.(freq, t0);
  if (endFreq && osc.frequency?.exponentialRampToValueAtTime) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t0 + duration);
  }
  gain.gain?.setValueAtTime?.(0.0001, t0);
  gain.gain?.linearRampToValueAtTime?.(peakGain, t0 + Math.min(0.015, duration * 0.3));
  gain.gain?.exponentialRampToValueAtTime?.(0.0001, t0 + duration);
  osc.connect?.(gain);
  gain.connect?.(ctx.destination);
  osc.start?.(t0);
  osc.stop?.(t0 + duration + 0.02);
}

/**
 * Twin-bell alarm chime (respects Alarm sound toggle directly; audible even if UI SFX muted).
 */
export function playAlarmChime() {
  return withAudio((ctx) => {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      playTone(ctx, freq, 0.02 + idx * 0.11, 0.34, idx % 2 === 0 ? 'triangle' : 'square', idx % 2 === 0 ? 0.22 : 0.10);
    });
  });
}

/**
 * Subtle crisp pixel tap tick (Quick-Capture submit / village poke).
 */
export function playUiTick() {
  if (!getSoundPref()) return false;
  return withAudio((ctx) => {
    playTone(ctx, 680, 0.005, 0.045, 'triangle', 0.08, 920);
  });
}

/**
 * Warm 3-note chime (Task complete / Omnibar save / Focus done / Bonus claimed).
 */
export function playSuccessChime() {
  if (!getSoundPref()) return false;
  return withAudio((ctx) => {
    const notes = [659.25, 783.99, 1046.5];
    notes.forEach((f, idx) => playTone(ctx, f, 0.01 + idx * 0.08, 0.2, 'triangle', 0.16));
  });
}

/**
 * Celebratory 5-note Stardew/Mario quest finale arpeggio.
 */
export function playFanfare() {
  if (!getSoundPref()) return false;
  return withAudio((ctx) => {
    const notes = [523.25, 659.25, 783.99, 987.77, 1046.5];
    notes.forEach((f, idx) => playTone(ctx, f, 0.02 + idx * 0.085, idx === 4 ? 0.38 : 0.16, 'triangle', 0.18));
  });
}

/**
 * Playful ascending boop when clicking Kairios Big K.
 * @param {number} step
 */
export function playKairiosBoop(step = 1) {
  if (!getSoundPref()) return false;
  return withAudio((ctx) => {
    const base = 360 + Math.min(20, Math.max(1, step)) * 28;
    playTone(ctx, base, 0.005, 0.09, 'square', 0.11, base * 1.32);
  });
}

/**
 * 16-bit Big K click-20 pixel explosion (noise burst + descending square bass).
 */
export function playKairiosBoom() {
  if (!getSoundPref()) return false;
  return withAudio((ctx) => {
    playTone(ctx, 220, 0.01, 0.42, 'square', 0.18, 38);
    if (typeof ctx.createBuffer === 'function' && typeof ctx.createBufferSource === 'function') {
      const len = Math.max(1024, Math.floor((ctx.sampleRate || 44100) * 0.36));
      const buf = ctx.createBuffer(1, len, ctx.sampleRate || 44100);
      const data = buf.getChannelData?.(0);
      if (data) {
        for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      }
      const src = ctx.createBufferSource();
      const gain = ctx.createGain?.();
      src.buffer = buf;
      if (gain) {
        const t0 = ctx.currentTime || 0;
        gain.gain?.setValueAtTime?.(0.18, t0);
        gain.gain?.exponentialRampToValueAtTime?.(0.0001, t0 + 0.36);
        src.connect?.(gain);
        gain.connect?.(ctx.destination);
      }
      src.start?.(ctx.currentTime || 0);
    }
  });
}

globalThis.__VANIR_AUDIO__ = { initAudioUnlock, playUiTick, playSuccessChime, playAlarmChime, playFanfare };
initAudioUnlock();
