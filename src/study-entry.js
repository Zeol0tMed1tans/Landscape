/**
 * @fileoverview Lazy Study Chunk entry point (compiled into app/dist/study.js).
 * Registers study engines, ambient pixel companions/snow/seasonal UI, and full alarm modals
 * onto `__NOEMA_CHUNKS__.study` so `dist/core.js` stays strictly < 100KB gz.
 */
import { CALC } from './engines/calc.js';
import { SHSIDGPA } from './engines/shsid-gpa.js';
import { SCICALC } from './engines/scicalc.js';
import { registerChunk } from './core/chunks.js';
import { getComputeClient } from './core/compute-client.ts';
import { computeValleyState } from './core/valley-state.js';
import { recordUsageHeartbeat, startUsageTracker } from './core/usage-log.js';
import { renderStudyFeature } from './features/study/study-hub.js';
import { compileSubjectBroadsheet, computeCourseOpuses } from './features/study/atelier-builder.js';
import { renderTodayView, resetTodayState } from './features/today/today-view.js';
import { renderTasksView, resetTasksViewState } from './features/tasks/tasks-view.js';
import { renderValleyView } from './features/valley/valley-view.js';
import { renderHomeDesk } from './features/home/home-desk.js';
import { openSubjectsManager, renderSettingsView } from './features/settings/settings-view.js';
import { migrateInlineAttachmentsToBlobStore } from './core/attachments.js';
import { renderTimetableView } from './features/timetable/timetable-view.js';
import { destroyStudyValley } from './ui/study-valley.js';
import { maybeLaunchOnboarding, startOnboarding } from './ui/onboarding.js';
import { drawGenderFigureCanvas, openUserProfileModal } from './ui/user-profile.js';
import { renderKairiosAboutCard } from './ui/kairios-egg.js';
import { renderPrivacyCard } from './ui/privacy-charter.js';
import { renderPhilosophyCard } from './ui/philosophy-charter.js';
import { destroyNpcPerches, mountNpcPerch, mountSeasonalTrace } from './ui/npc-perch.js';
import { createPixelHolly, createPixelSantaHat, createPixelSantaWidget, destroySeasonalLoop } from './ui/seasonal.js';
import { initPixelSnow, syncPixelSnow } from './ui/pixel-snow.js';
import { closeRingingAlarm, openAlarmPanel, showRingingAlarm, startPixelChime, stopPixelChime } from './ui/alarm-ui.js';
import { closeNotificationCenter, openNotificationCenter, toggleNotificationCenter } from './ui/notification-center.js';
import { closePixelPickers, isPixelPickerOpen, openPixelDatePicker, openPixelTimePicker } from './ui/pixel-pickers.js';
import { openCommandPalette } from './ui/command-palette.js';
import { openTaskEditor } from './features/tasks/task-editor.js';
import { openEventDialog, renderMonthDrawer } from './features/today/today-extras.js';
import { renderForecastPane, renderMatrixPane } from './features/tasks/tasks-extras.js';
import { activateGalaxyStage, renderFastNotesList, resetNotesFilterState } from './features/notes/notes-view.js';
import { openTimetableImport, commitTimetableImport } from './features/timetable/timetable-import-ui.js';
import { readPdfDocument } from './features/timetable/pdf-engine.js';
import { recognizeImageFile, recognizeCanvas, closeOcrWorker } from './features/timetable/ocr-engine.js';
import { parsePages, parseText, dayOf } from './features/timetable/layout-parser.js';

globalThis.CALC = CALC;
globalThis.SHSIDGPA = SHSIDGPA;
globalThis.SCICALC = SCICALC;
globalThis.__SP_V10_STUDY__ = true;
globalThis.__NOEMA_COMPUTE__ = getComputeClient();

try {
  const curModel = globalThis.Store?.settings?.()?.gpaModel;
  if (curModel && SHSIDGPA?.sanitizeState) {
    const cleanModel = SHSIDGPA.sanitizeState(curModel);
    if (JSON.stringify(cleanModel) !== JSON.stringify(curModel)) {
      globalThis.Store.setSettings({ gpaModel: cleanModel });
    }
  }
  migrateInlineAttachmentsToBlobStore(globalThis.Store).catch(() => {});
} catch (_) {}

registerChunk('study', {
  renderStudy: renderStudyFeature,
  renderToday: renderTodayView,
  resetTodayState,
  renderTasks: renderTasksView,
  resetTasksViewState,
  renderValley: renderValleyView,
  renderHomeDesk,
  openUserProfileModal,
  drawGenderFigureCanvas,
  renderTimetable: renderTimetableView,
  renderSettings: renderSettingsView,
  openSubjectsManager,
  destroyValley: destroyStudyValley,
  maybeOnboard: maybeLaunchOnboarding,
  startOnboard: startOnboarding,
  renderKairiosAboutCard,
  renderPrivacyCard,
  renderPhilosophyCard,
  computeCourseOpuses,
  compileSubjectBroadsheet,
  mountNpcPerch,
  mountSeasonalTrace,
  destroyNpcPerches,
  computeValleyState,
  recordUsageHeartbeat,
  startUsageTracker,
  createPixelSantaHat,
  createPixelHolly,
  createPixelSantaWidget,
  destroySeasonalLoop,
  initPixelSnow,
  syncPixelSnow,
  openAlarmPanel,
  showRingingAlarm,
  closeRingingAlarm,
  toggleNotificationCenter,
  openNotificationCenter,
  closeNotificationCenter,
  startPixelChime,
  stopPixelChime,
  openPixelDatePicker,
  openPixelTimePicker,
  closePixelPickers,
  isPixelPickerOpen,
  openCommandPalette,
  openTaskEditor,
  openEventDialog,
  renderMonthDrawer,
  renderForecastPane,
  renderMatrixPane,
  renderFastNotesList,
  activateGalaxyStage,
  resetNotesFilterState
});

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
