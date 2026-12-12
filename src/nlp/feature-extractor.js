/**
 * @fileoverview Shared Subword/Word/CJK + Structural Feature Extractor
 * for Noema Micro-NLU v1 (`528 -> 24 -> [5 Intent, 12 Tag, 3 Priority]`).
 * Identical pipeline used at training time (Node) and runtime (Browser/Tauri).
 */

export const HASH_DIM = 512;
export const STRUCT_DIM = 16;
export const INPUT_DIM = HASH_DIM + STRUCT_DIM;
export const HIDDEN_DIM = 24;

export const INTENTS = ['homework', 'todo', 'note', 'alarm', 'event'];
export const TAGS = [
  'exam', 'quiz', 'lab', 'essay', 'reading', 'project',
  'worksheet', 'review', 'meeting', 'reminder', 'idea', 'formula'
];
export const PRIORITIES = ['normal', 'important', 'urgent'];

function fnv1a32(str) {
  let hash = 2166136261;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function addHashedToken(vec, featKey, weight) {
  const h = fnv1a32(featKey);
  const bucket = h & (HASH_DIM - 1); // HASH_DIM = 512 (power of 2)
  const sign = (h & 512) ? 1 : -1;
  vec[bucket] += sign * weight;
}

function stemEnToken(tok) {
  if (tok.length > 5 && tok.endsWith('ing')) return tok.slice(0, -3);
  if (tok.length > 4 && tok.endsWith('ed')) return tok.slice(0, -2);
  if (tok.length > 4 && tok.endsWith('es')) return tok.slice(0, -2);
  if (tok.length > 3 && tok.endsWith('s') && !tok.endsWith('ss')) return tok.slice(0, -1);
  return tok;
}

/**
 * Compute structural meta flags automatically from raw text + optional parsed hints.
 * @param {string} rawText
 * @param {Record<string, any>} [hints]
 */
export function computeStructuralMeta(rawText, hints = {}) {
  const txt = String(rawText || '');
  const lower = txt.toLowerCase();
  const cjk = txt.replace(/\s+/g, '');
  return {
    hasDate: Boolean(hints.hasDate),
    hasTime: Boolean(hints.hasTime),
    hasDuration: Boolean(hints.hasDuration),
    hasSubject: Boolean(hints.hasSubject),
    hasExplicitTag: Boolean(hints.hasExplicitTag || /#[a-zA-Z0-9_\u4e00-\u9fff]+/.test(txt)),
    hasUrgent: Boolean(hints.hasUrgent || /!!|!high|!urgent|\b(?:urgent|asap|critical)\b|很急|紧急|加急|十万火急/i.test(txt)),
    hasImportant: Boolean(hints.hasImportant || /(?:^|\s)!(?=\s|$)|!重要|\bimportant\b|重要/i.test(txt)),
    hasFormulaSym: Boolean(/[=≈^→±√∫∑Δ]|\\frac|\b(?:formula|equation|theorem|law|relates|sin|cos|tan|theta)\b|公式|定理|方程|推导/i.test(lower)),
    hasMarkdownOrBullet: Boolean(/(?:^|\n)\s*[-*#`>]\s/.test(txt) || /[`*]/.test(txt)),
    isMultiline: txt.includes('\n'),
    isLongText: txt.length > 48 || cjk.length > 26,
    hasQuestion: /[?？]|\b(?:what is|how does|why does|explain)\b|为什么|什么是|怎么/i.test(lower),
    hasExamCue: Boolean(hints.hasExamCue || /\b(?:exam|quiz|test|midterm|final|icta|mock|sat|ap)\b|考试|测验|小测|大考|期中|期末/i.test(lower)),
    hasAlarmCue: Boolean(hints.hasAlarmCue || /\b(?:alarm|wake me|wake up|bell|remind me|timer|snooze)\b|闹钟|提醒我|叫醒|铃声/i.test(lower)),
    hasEventCue: Boolean(hints.hasEventCue || /\b(?:meeting|club|practice|rehearsal|seminar|lecture|appointment|interview|showcase|concert|dinner|party|match|game)\b|日程|会议|社团|排练|讲座|面谈|面试|比赛|聚餐|活动/i.test(lower)),
    hasNoteCue: Boolean(hints.hasNoteCue || /\b(?:note|notes|summary|takeaway|concept|definition|principle|idea|thoughts|remember that)\b|笔记|总结|要点|错题|心得|灵感|概念|原理/i.test(lower))
  };
}

/**
 * Extract 528-dim L2-normalized Float32Array feature vector from text + structural hints.
 * @param {string} rawText
 * @param {Record<string, any>} [hints]
 * @returns {Float32Array}
 */
export function extractSparseFeatures(rawText, hints = {}) {
  const vec = new Float32Array(INPUT_DIM);
  const txt = String(rawText || '').trim();
  const lower = txt.toLowerCase();
  const meta = computeStructuralMeta(txt, hints);

  // 1. ASCII / Latin words + stems + bigrams + char 3/4-grams
  const words = lower.match(/[a-z0-9#]+/g) || [];
  const stemmed = [];
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    const st = stemEnToken(w);
    stemmed.push(st);
    addHashedToken(vec, `w:${w}`, 1.25);
    if (st !== w) addHashedToken(vec, `s:${st}`, 0.9);
    // Character 3-grams and 4-grams inside wrapped word
    const padded = `<${w}>`;
    for (let j = 0; j + 3 <= padded.length; j++) {
      addHashedToken(vec, `c3:${padded.slice(j, j + 3)}`, 0.45);
      if (j + 4 <= padded.length) {
        addHashedToken(vec, `c4:${padded.slice(j, j + 4)}`, 0.4);
      }
    }
    if (i > 0) {
      addHashedToken(vec, `bg:${stemmed[i - 1]}_${st}`, 0.95);
    }
  }

  // 2. CJK character 1-grams and 2-grams (works seamlessly on space-less Chinese)
  const cjkChars = txt.match(/[\u4e00-\u9fff]/g) || [];
  for (let i = 0; i < cjkChars.length; i++) {
    addHashedToken(vec, `zh1:${cjkChars[i]}`, 1.0);
    if (i + 1 < cjkChars.length) {
      addHashedToken(vec, `zh2:${cjkChars[i]}${cjkChars[i + 1]}`, 1.35);
    }
  }

  // L2-normalize hashed lexical subspace [0..HASH_DIM)
  let normSq = 0;
  for (let i = 0; i < HASH_DIM; i++) normSq += vec[i] * vec[i];
  if (normSq > 1e-8) {
    const inv = 1 / Math.sqrt(normSq);
    for (let i = 0; i < HASH_DIM; i++) vec[i] *= inv;
  }

  // Append 16 dense structural features [HASH_DIM..INPUT_DIM)
  const s = HASH_DIM;
  vec[s + 0] = meta.hasDate ? 1 : 0;
  vec[s + 1] = meta.hasTime ? 1 : 0;
  vec[s + 2] = meta.hasDuration ? 1 : 0;
  vec[s + 3] = meta.hasSubject ? 1 : 0;
  vec[s + 4] = meta.hasExplicitTag ? 1 : 0;
  vec[s + 5] = meta.hasUrgent ? 1 : 0;
  vec[s + 6] = meta.hasImportant ? 1 : 0;
  vec[s + 7] = meta.hasFormulaSym ? 1 : 0;
  vec[s + 8] = meta.hasMarkdownOrBullet ? 1 : 0;
  vec[s + 9] = meta.isMultiline ? 1 : 0;
  vec[s + 10] = meta.isLongText ? 1 : 0;
  vec[s + 11] = meta.hasQuestion ? 1 : 0;
  vec[s + 12] = meta.hasExamCue ? 1 : 0;
  vec[s + 13] = meta.hasAlarmCue ? 1 : 0;
  vec[s + 14] = meta.hasEventCue ? 1 : 0;
  vec[s + 15] = meta.hasNoteCue ? 1 : 0;

  return vec;
}
