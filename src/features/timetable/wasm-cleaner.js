/**
 * @fileoverview Optional WebAssembly timetable image pre-processor (`sp_core.wasm`).
 * Falls back transparently to the pure-JS OCR pipeline whenever WebAssembly is unavailable
 * or the binary fails to load.
 */
import { withRelayUrl } from '../../core/env.js';

let exp = null;
let loadPromise = null;
let wasmReady = false;
let wasmSimd = false;

function hasSimd() {
  try {
    return typeof WebAssembly === 'object' && WebAssembly.validate(new Uint8Array([
      0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123,
      3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0, 253, 15, 253, 98, 11
    ]));
  } catch (_) {
    return false;
  }
}

export function getWasmCleanerState() {
  return { ready: wasmReady, simd: wasmSimd };
}

export function loadWasmCleaner() {
  if (loadPromise) return loadPromise;
  if (typeof WebAssembly !== 'object' || typeof globalThis.fetch !== 'function') {
    return (loadPromise = Promise.resolve(false));
  }
  const simd = hasSimd();
  const rel = simd ? 'wasm/sp_core.simd.wasm' : 'wasm/sp_core.wasm';
  const ver = globalThis.APP_BUILD ? `?v=${encodeURIComponent(globalThis.APP_BUILD)}` : '';
  const url = withRelayUrl(rel + ver);
  const imports = { env: { sin: Math.sin, cos: Math.cos } };
  loadPromise = globalThis.fetch(url)
    .then((r) => {
      if (!r.ok) throw new Error(`wasm ${r.status}`);
      return r.arrayBuffer().then((b) => WebAssembly.instantiate(b, imports));
    })
    .then((m) => {
      exp = m.instance.exports;
      wasmReady = Boolean(exp && exp.alloc && exp.reset && exp.prepare);
      wasmSimd = wasmReady && simd;
      return wasmReady;
    })
    .catch(() => {
      exp = null;
      wasmReady = false;
      wasmSimd = false;
      return false;
    });
  return loadPromise;
}

export async function prepareTimetableCanvas(imageData) {
  if (!imageData || !imageData.data || !imageData.width || !imageData.height) {
    return { usedWasm: false, inverted: 0, skewDeg: 0 };
  }
  const ok = wasmReady || await loadWasmCleaner();
  if (!ok || !exp) {
    return { usedWasm: false, inverted: 0, skewDeg: 0 };
  }
  try {
    exp.reset();
    const len = imageData.data.length;
    const ptr = exp.alloc(len);
    if (!ptr) return { usedWasm: false, inverted: 0, skewDeg: 0 };
    new Uint8Array(exp.memory.buffer, ptr, len).set(imageData.data);
    const inverted = exp.prepare(ptr, imageData.width, imageData.height) || 0;
    imageData.data.set(new Uint8Array(exp.memory.buffer, ptr, len));
    let skewDeg = 0;
    if (typeof exp.deskew === 'function') {
      exp.reset();
      const ptr2 = exp.alloc(len);
      if (ptr2) {
        new Uint8Array(exp.memory.buffer, ptr2, len).set(imageData.data);
        skewDeg = Number(exp.deskew(ptr2, imageData.width, imageData.height)) || 0;
      }
    }
    exp.reset();
    return { usedWasm: true, inverted, skewDeg };
  } catch (_) {
    try { exp.reset(); } catch (_2) {}
    return { usedWasm: false, inverted: 0, skewDeg: 0 };
  }
}
