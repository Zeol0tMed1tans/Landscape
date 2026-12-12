/**
 * @fileoverview Pure Offline Local Neural Inference Engine (`ai-classifier.js`).
 * Decodes Int8 Base64 quantized parameters of Noema Micro-NLU v1 lazily once
 * and executes sub-millisecond forward pass (`528 -> 24 ReLU -> [5 Intent, 12 Tag, 3 Priority]`).
 */
import {
  HIDDEN_DIM,
  INPUT_DIM,
  INTENTS,
  PRIORITIES,
  TAGS,
  extractSparseFeatures
} from './feature-extractor.js';
import { OMNIBAR_AI_WEIGHTS } from './ai-model-weights.js';

const B64_ALPHA = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
let cachedTensors = null;

function decodeInt8Base64(b64, scale) {
  const clean = String(b64 || '').replace(/[^A-Za-z0-9+/=]/g, '');
  const len = clean.length;
  const pad = clean.endsWith('==') ? 2 : (clean.endsWith('=') ? 1 : 0);
  const byteLen = Math.max(0, (len * 3) / 4 - pad);
  const out = new Float32Array(byteLen);
  let outIdx = 0;

  for (let i = 0; i < len; i += 4) {
    const c0 = B64_ALPHA.indexOf(clean[i]);
    const c1 = B64_ALPHA.indexOf(clean[i + 1]);
    const c2 = clean[i + 2] === '=' ? 0 : B64_ALPHA.indexOf(clean[i + 2]);
    const c3 = clean[i + 3] === '=' ? 0 : B64_ALPHA.indexOf(clean[i + 3]);
    const trip = (c0 << 18) | (c1 << 12) | (c2 << 6) | c3;

    const bytes = [(trip >>> 16) & 255, (trip >>> 8) & 255, trip & 255];
    for (let j = 0; j < 3 && outIdx < byteLen; j++) {
      const signed = bytes[j] > 127 ? bytes[j] - 256 : bytes[j];
      out[outIdx++] = signed * scale;
    }
  }
  return out;
}

function getTensors() {
  if (cachedTensors) return cachedTensors;
  const tMap = OMNIBAR_AI_WEIGHTS.tensors;
  cachedTensors = {
    W1: decodeInt8Base64(tMap.W1.b64, tMap.W1.scale),
    b1: decodeInt8Base64(tMap.b1.b64, tMap.b1.scale),
    W_int: decodeInt8Base64(tMap.W_int.b64, tMap.W_int.scale),
    b_int: decodeInt8Base64(tMap.b_int.b64, tMap.b_int.scale),
    W_tag: decodeInt8Base64(tMap.W_tag.b64, tMap.W_tag.scale),
    b_tag: decodeInt8Base64(tMap.b_tag.b64, tMap.b_tag.scale),
    W_pri: decodeInt8Base64(tMap.W_pri.b64, tMap.W_pri.scale),
    b_pri: decodeInt8Base64(tMap.b_pri.b64, tMap.b_pri.scale)
  };
  return cachedTensors;
}

function softmaxArray(logits) {
  let maxVal = -Infinity;
  for (let i = 0; i < logits.length; i++) if (logits[i] > maxVal) maxVal = logits[i];
  const probs = new Float32Array(logits.length);
  let sum = 0;
  for (let i = 0; i < logits.length; i++) {
    const val = Math.exp(logits[i] - maxVal);
    probs[i] = val;
    sum += val;
  }
  const denom = sum || 1;
  for (let i = 0; i < logits.length; i++) probs[i] /= denom;
  return probs;
}

function sigmoidScalar(v) {
  return v >= 0 ? 1 / (1 + Math.exp(-v)) : Math.exp(v) / (1 + Math.exp(v));
}

/**
 * Predict intent, multi-label semantic tags, and natural priority completely offline.
 * @param {string} rawText
 * @param {Record<string, any>} [hints]
 */
export function predictOmnibarAI(rawText, hints = {}) {
  const x = extractSparseFeatures(rawText, hints);
  const w = getTensors();

  // Hidden layer: ReLU(W1 * x + b1)
  const hid = new Float32Array(HIDDEN_DIM);
  for (let hi = 0; hi < HIDDEN_DIM; hi++) {
    let acc = w.b1[hi];
    const off = hi * INPUT_DIM;
    for (let xi = 0; xi < INPUT_DIM; xi++) {
      if (x[xi] !== 0) acc += w.W1[off + xi] * x[xi];
    }
    hid[hi] = acc > 0 ? acc : 0;
  }

  // Intent head (5-way softmax)
  const intLogits = new Float32Array(INTENTS.length);
  for (let k = 0; k < INTENTS.length; k++) {
    let acc = w.b_int[k];
    const off = k * HIDDEN_DIM;
    for (let hi = 0; hi < HIDDEN_DIM; hi++) acc += w.W_int[off + hi] * hid[hi];
    intLogits[k] = acc;
  }
  const intProbs = softmaxArray(intLogits);
  const intentScores = {};
  let bestIntentIdx = 0;
  for (let k = 0; k < INTENTS.length; k++) {
    intentScores[INTENTS[k]] = Number(intProbs[k].toFixed(4));
    if (intProbs[k] > intProbs[bestIntentIdx]) bestIntentIdx = k;
  }

  // Tag head (12-way independent sigmoid probabilities, top 3 >= 0.50)
  const tagCandidates = [];
  const tagScores = {};
  for (let k = 0; k < TAGS.length; k++) {
    let acc = w.b_tag[k];
    const off = k * HIDDEN_DIM;
    for (let hi = 0; hi < HIDDEN_DIM; hi++) acc += w.W_tag[off + hi] * hid[hi];
    const prob = sigmoidScalar(acc);
    tagScores[TAGS[k]] = Number(prob.toFixed(4));
    if (prob >= 0.5) {
      tagCandidates.push({ id: TAGS[k], prob });
    }
  }
  tagCandidates.sort((a, b) => b.prob - a.prob);
  const tags = tagCandidates.slice(0, 3);

  // Priority head (3-way softmax)
  const priLogits = new Float32Array(PRIORITIES.length);
  for (let k = 0; k < PRIORITIES.length; k++) {
    let acc = w.b_pri[k];
    const off = k * HIDDEN_DIM;
    for (let hi = 0; hi < HIDDEN_DIM; hi++) acc += w.W_pri[off + hi] * hid[hi];
    priLogits[k] = acc;
  }
  const priProbs = softmaxArray(priLogits);
  let bestPriIdx = 0;
  for (let k = 1; k < PRIORITIES.length; k++) {
    if (priProbs[k] > priProbs[bestPriIdx]) bestPriIdx = k;
  }

  return {
    intent: INTENTS[bestIntentIdx],
    confidence: Number(intProbs[bestIntentIdx].toFixed(4)),
    intentScores,
    tags,
    tagScores,
    priority: PRIORITIES[bestPriIdx],
    priorityConfidence: Number(priProbs[bestPriIdx].toFixed(4)),
    modelName: OMNIBAR_AI_WEIGHTS.name
  };
}
