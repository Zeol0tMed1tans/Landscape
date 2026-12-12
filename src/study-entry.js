/**
 * @fileoverview Lazy Study Chunk entry point (compiled into app/dist/study.js).
 */
import { SHSIDGPA } from './engines/shsid-gpa.js';
import { SCICALC } from './engines/scicalc.js';
import { renderStudyFeature } from './features/study/study-hub.js';
import { renderValleyView } from './features/valley/valley-view.js';
import { destroyStudyValley } from './ui/study-valley.js';
import { maybeLaunchOnboarding, startOnboarding } from './ui/onboarding.js';
import { openTimetableImport, commitTimetableImport } from './features/timetable/timetable-import-ui.js';
import { readPdfDocument } from './features/timetable/pdf-engine.js';
import { recognizeImageFile, recognizeCanvas, closeOcrWorker } from './features/timetable/ocr-engine.js';
import { parsePages, parseText, dayOf } from './features/timetable/layout-parser.js';

globalThis.SHSIDGPA = SHSIDGPA;
globalThis.SCICALC = SCICALC;
globalThis.__V10_RENDER_STUDY__ = renderStudyFeature;
globalThis.__V10_RENDER_VALLEY__ = renderValleyView;
globalThis.__V10_DESTROY_VALLEY__ = destroyStudyValley;
globalThis.__V10_MAYBE_ONBOARD__ = maybeLaunchOnboarding;
globalThis.__V10_START_ONBOARD__ = startOnboarding;
globalThis.__SP_V10_STUDY__ = true;

globalThis.TimetableImport = {
  open: openTimetableImport,
  readPdf: readPdfDocument,
  commit: commitTimetableImport
};

globalThis.TimetableParse = {
  parsePages,
  parseText,
  parseLines: parseText,
  dayOf
};

globalThis.TimetableOCR = {
  recognize: recognizeImageFile,
  recogniseCanvas: recognizeCanvas,
  close: closeOcrWorker
};
