/**
 * @fileoverview Pluggable Offline OCR Backend Registry & Manifest Guard.
 * Supports:
 *  - `tesseract-wasm` (always-available universal bundled fallback)
 *  - `ppocr-onnx` (optional local PP-OCRv4 QAT-INT8 / FP32 ONNX under `js/vendor/ppocr/`,
 *                  strictly validated for operator/precision compatibility)
 *  - `tauri-native` (optional desktop OS Vision / WinRT OCR IPC bridge)
 * Zero external network calls or CDN fetches.
 */
import { withRelayUrl } from '../../core/env.js';

const BANNED_MODEL_RE = /(?:SLANeXt|PP-DocLayout-V3)/i;

/**
 * Validate a local PP-OCR / ONNX model manifest before initialization.
 * Rejects FP16 Conv on CPU/WASM, naive PTQ-INT8 on CJK CTC models,
 * missing integrity hashes/op types, and banned heavy layout models.
 * @param {any} manifest
 * @returns {{ ok: true, manifest: any } | { ok: false, reason: string }}
 */
export function validateOcrManifest(manifest) {
  if (!manifest || typeof manifest !== 'object') {
    return { ok: false, reason: 'Manifest must be an object' };
  }
  const req = ['backend', 'format', 'sha256', 'detOpType', 'recOpType'];
  for (const field of req) {
    if (!String(manifest[field] || '').trim()) {
      return { ok: false, reason: `Missing required manifest field: ${field}` };
    }
  }

  const blob = JSON.stringify(manifest);
  if (BANNED_MODEL_RE.test(blob)) {
    return { ok: false, reason: 'Banned heavy layout model detected in OCR manifest' };
  }

  const format = String(manifest.format || '').toLowerCase();
  const detPrec = String(manifest.detPrecision || format).toLowerCase();
  const recPrec = String(manifest.recPrecision || format).toLowerCase();
  const provider = String(manifest.executionProvider || 'wasm').toLowerCase();
  const detOp = String(manifest.detOpType || '');
  const recOp = String(manifest.recOpType || '');

  if (provider !== 'webgpu' && (format === 'fp16' || detPrec === 'fp16' || recPrec === 'fp16' || /fp16/i.test(detOp))) {
    return { ok: false, reason: 'FP16 Conv/weights are forbidden on CPU/WASM ORT' };
  }

  const lang = String(manifest.lang || '').toLowerCase();
  const isCjkCtc =
    String(manifest.recType || '').toLowerCase() === 'ctc' ||
    /ctc/i.test(recOp) ||
    /(?:zh|chi|cjk)/.test(lang);
  if (isCjkCtc && (format === 'ptq-int8' || recPrec === 'ptq-int8')) {
    return { ok: false, reason: 'Naive PTQ INT8 is forbidden for CJK CTC recognition (use qat-int8 or fp32)' };
  }

  if (format !== 'qat-int8' && format !== 'fp32') {
    return { ok: false, reason: `Unsupported OCR precision format: ${manifest.format}` };
  }

  return { ok: true, manifest };
}

/**
 * Resolve bundled Tesseract language pack order based on active/requested locale.
 * Prioritizes `chi_sim+eng` when Chinese is active so CJK tables don't drift
 * into Latin glyph substitutions on borderline characters.
 * @param {{ lang?: string, preferCjk?: boolean }} [opts]
 * @returns {'chi_sim+eng' | 'eng+chi_sim'}
 */
export function resolveTesseractLang(opts = {}) {
  const explicit = String(opts?.lang || '').toLowerCase();
  const docLang = String(globalThis.document?.documentElement?.lang || '').toLowerCase();
  if (opts?.preferCjk || explicit.startsWith('zh') || explicit.startsWith('chi') || (!explicit && docLang.startsWith('zh'))) {
    return 'chi_sim+eng';
  }
  return 'eng+chi_sim';
}

export function createTesseractWasmBackend(opts = {}) {
  const lang = resolveTesseractLang(opts);
  return {
    id: 'tesseract-wasm',
    available: true,
    lang,
    reason: 'bundled-offline'
  };
}

export async function createPpOcrBackend(opts = {}) {
  const manifestUrl = withRelayUrl('js/vendor/ppocr/manifest.json');
  if (typeof globalThis.fetch !== 'function' || opts?.disablePpOcr) {
    return { id: 'ppocr-onnx', available: false, reason: 'ppocr-unavailable' };
  }
  try {
    const res = await globalThis.fetch(manifestUrl, {
      cache: 'no-store',
      signal: opts?.signal
    });
    if (!res?.ok) {
      return { id: 'ppocr-onnx', available: false, reason: `ppocr-manifest-http-${res?.status || 0}` };
    }
    const manifest = await res.json();
    const check = validateOcrManifest(manifest);
    if (!check.ok) {
      return { id: 'ppocr-onnx', available: false, reason: check.reason };
    }
    return {
      id: 'ppocr-onnx',
      available: Boolean(globalThis.ort),
      manifest: check.manifest,
      reason: globalThis.ort ? 'ready' : 'onnxruntime-not-loaded'
    };
  } catch (err) {
    if (err?.name === 'AbortError') throw err;
    return { id: 'ppocr-onnx', available: false, reason: 'ppocr-not-installed' };
  }
}

export async function createTauriNativeOcrBackend() {
  const invoke = globalThis.__TAURI__?.core?.invoke || globalThis.__TAURI__?.invoke;
  if (typeof invoke !== 'function') {
    return { id: 'tauri-native', available: false, reason: 'not-tauri' };
  }
  try {
    const ok = await invoke('ocr_capabilities');
    if (ok && ok.available) {
      return { id: 'tauri-native', available: true, invoke };
    }
  } catch (_) {}
  return { id: 'tauri-native', available: false, reason: 'native-ocr-unavailable' };
}

/**
 * Resolve best available offline OCR backend with guaranteed safe fallback
 * to bundled `tesseract-wasm`.
 * @param {{ lang?: string, preferCjk?: boolean, signal?: AbortSignal, disablePpOcr?: boolean, probePpOcr?: boolean }} [opts]
 */
export async function resolveOcrBackend(opts = {}) {
  if (opts?.signal?.aborted) {
    const err = new Error('Operation aborted');
    err.name = 'AbortError';
    throw err;
  }
  const native = await createTauriNativeOcrBackend();
  if (native.available) return native;

  if (opts?.probePpOcr && typeof globalThis.location?.origin === 'string' && /^https?:|^tauri:|^file:/i.test(globalThis.location.origin)) {
    const ppocr = await createPpOcrBackend(opts);
    if (ppocr.available) return ppocr;
  }

  return createTesseractWasmBackend(opts);
}
