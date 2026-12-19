/**
 * @fileoverview Offline Bilingual NLP & Micro-NLU AI Bundle Entry Point (`dist/nlp.js`).
 * Registers `globalThis.__LANDSCAPE_NLP__` synchronously without bloating `dist/core.js`.
 */
import { registerChunk } from './core/chunks.js';
import { EXTENDED_SUBJECT_ALIASES, TAG_META, addMinutesToClock } from './nlp/temporal-db.js';
import { parseTemporalEntities } from './nlp/temporal-parser.js';
import { predictOmnibarAI } from './nlp/ai-classifier.js';
import { analyzeOmnibarInput, resolveSubjectId } from './nlp/omnibar-analyzer.js';
import {
  renderOmnibarAfterCommit,
  renderOmnibarDisambigBanner,
  renderOmnibarPreview,
  renderOmnibarStep2Panel
} from './nlp/omnibar-step2.js';
import {
  attachCaptureLayoutObserver,
  computeSmartGhost,
  createCaptureUndoManager,
  handleExtendedOmnibarKey,
  renderBatchCaptureBar,
  saveCaptureInstantNote,
  splitBatchCaptureLines,
  syncBatchCaptureBox
} from './nlp/quick-capture-ux.js';

export const NLP_ENGINE = {
  version: 'noema-micro-nlu-v1',
  parseTemporal: parseTemporalEntities,
  analyzeOmnibar: analyzeOmnibarInput,
  resolveSubject: resolveSubjectId,
  predictAI: predictOmnibarAI,
  renderDisambig: renderOmnibarDisambigBanner,
  renderPreview: renderOmnibarPreview,
  renderStep2: renderOmnibarStep2Panel,
  renderAfterCommit: renderOmnibarAfterCommit,
  splitBatchCaptureLines,
  computeSmartGhost,
  createCaptureUndoManager,
  renderBatchCaptureBar,
  syncBatchCaptureBox,
  saveCaptureInstantNote,
  handleExtendedOmnibarKey,
  attachCaptureLayoutObserver,
  addMinutesToClock,
  SUBJECT_ALIASES: EXTENDED_SUBJECT_ALIASES,
  TAG_META
};

registerChunk('nlp', NLP_ENGINE);
globalThis.__LANDSCAPE_NLP__ = NLP_ENGINE;
