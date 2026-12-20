/**
 * @fileoverview Lazy Study Chunk entry point (compiled into app/dist/study.js).
 */
import { CALC } from './engines/calc.js';
import { SHSIDGPA } from './engines/shsid-gpa.js';
import { SCICALC } from './engines/scicalc.js';
import { registerChunk } from './core/chunks.js';
import { getComputeClient } from './core/compute-client.ts';
import { recordUsageHeartbeat, startUsageTracker } from './core/usage-log.js';
import { renderStudyFeature } from './features/study/study-hub.js';
import { compileSubjectBroadsheet, computeCourseOpuses } from './features/study/atelier-builder.js';
import { renderTodayView, resetTodayState } from './features/today/today-view.js';
import { renderTasksView, resetTasksViewState } from './features/tasks/tasks-view.js';
import { renderHomeDesk } from './features/home/home-desk.js';
import { computeHomeContextStats, renderHomeRail, renderLiveHomeWidgets } from './features/home/home-widgets.js';
import { initGlassFx } from './core/glass-fx.js';
import { openSubjectsManager, renderSettingsView } from './features/settings/settings-view.js';
import { migrateInlineAttachmentsToBlobStore } from './core/attachments.js';
import { getDriverTelemetry, installStoreSpillGuard } from './engines/storage-driver.js';
import { getDurabilityStatus, linkLocalVaultFile, syncOpfsMirror, writeLinkedVaultFile } from './engines/vault-durability.js';
import { BUILTIN_PRESETS, listPresets, resolvePresetManifest } from './core/preset-manifest.js';
import { enqueueParserSample, flushParserTelemetry, getTelemetryNotice, scrubHomeworkPaste } from './core/parser-telemetry.js';
import { openWidgetCustomizer } from './ui/widget-customizer.js';
import { flyCapsuleToTarget, mountModularTagShelf } from './ui/tag-drag.js';
import {
  AUTOPHAGY_HIGH_WATER, AUTOPHAGY_LOW_WATER, HOLLOW_IDLE_HIBERNATE_MS, LS_FLUX_PREF,
  WORKER_IDLE_TERMINATE_MS, initRuntimeAutophagy, isFluxMode, measureLocalStorageBytes,
  runSilentAutophagySweep, setFluxMode
} from './core/runtime-autophagy.js';
import { renderTimetableView } from './features/timetable/timetable-view.js';
import { maybeLaunchOnboarding, startOnboarding } from './ui/onboarding.js';
import { drawGenderFigureCanvas, openUserProfileModal } from './ui/user-profile.js';
import { renderPrivacyCard } from './ui/privacy-charter.js';
import {
  checkDueAlarms, formatDayKeyLocal, getNextUpcomingAlarm,
  getUnreadNotificationCount, saveCustomAlarm, syncOverdueNotifications
} from './core/alarms.js';
import { closeRingingAlarm, openAlarmPanel, showRingingAlarm, startPixelChime, stopPixelChime } from './ui/alarm-ui.js';
import { closeNotificationCenter, openNotificationCenter, toggleNotificationCenter } from './ui/notification-center.js';
import { closePixelPickers, isPixelPickerOpen, openPixelDatePicker, openPixelTimePicker } from './ui/pixel-pickers.js';
import { openCommandPalette } from './ui/command-palette.js';
import { openTaskEditor } from './features/tasks/task-editor.js';
import { openEventDialog, renderMonthDrawer } from './features/today/today-extras.js';
import { renderForecastPane, renderMatrixPane, renderTasksCorrectionDesk } from './features/tasks/tasks-extras.js';
import { activateGalaxyStage, renderFastNotesList, resetNotesFilterState } from './features/notes/notes-view.js';
import {
  dismissContextualTip,
  getContextualTipsPref,
  hasFeatureInteraction,
  recordFeatureInteraction,
  renderContextualTipBanner,
  resetContextualTipsState,
  selectContextualTipForPage,
  setContextualTipsPref
} from './ui/contextual-tips.js';
import { openHolidaysManagerModal } from './ui/holidays-modal.js';
import {
  applyHolidayDeadlineAdjustments,
  registerHolidayWithAutoShift,
  resolveHolidaySafeDueDate
} from './core/holidays.js';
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
  installStoreSpillGuard(globalThis.Store);
  initRuntimeAutophagy({ store: globalThis.Store, onRefresh: () => globalThis.App?.refresh?.() });
  initGlassFx();
} catch (_) {}

registerChunk('study', {
  renderStudy: renderStudyFeature,
  renderToday: renderTodayView,
  resetTodayState,
  renderTasks: renderTasksView,
  resetTasksViewState,
  renderHomeDesk,
  renderHomeRail,
  renderLiveHomeWidgets,
  computeHomeContextStats,
  openWidgetCustomizer,
  flyCapsuleToTarget,
  mountModularTagShelf,
  openUserProfileModal,
  drawGenderFigureCanvas,
  renderTimetable: renderTimetableView,
  renderSettings: renderSettingsView,
  openSubjectsManager,
  maybeOnboard: maybeLaunchOnboarding,
  startOnboard: startOnboarding,
  renderPrivacyCard,
  computeCourseOpuses,
  compileSubjectBroadsheet,
  recordUsageHeartbeat,
  startUsageTracker,
  syncOpfsMirror,
  linkLocalVaultFile,
  writeLinkedVaultFile,
  getDurabilityStatus,
  BUILTIN_PRESETS,
  listPresets,
  resolvePresetManifest,
  scrubHomeworkPaste,
  enqueueParserSample,
  flushParserTelemetry,
  getTelemetryNotice,
  openAlarmPanel,
  showRingingAlarm,
  closeRingingAlarm,
  checkDueAlarms,
  formatDayKeyLocal,
  getNextUpcomingAlarm,
  getUnreadNotificationCount,
  saveCustomAlarm,
  syncOverdueNotifications,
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
  renderTasksCorrectionDesk,
  renderContextualTipBanner,
  recordFeatureInteraction,
  hasFeatureInteraction,
  dismissContextualTip,
  resetContextualTipsState,
  selectContextualTipForPage,
  getContextualTipsPref,
  setContextualTipsPref,
  openHolidaysManagerModal,
  applyHolidayDeadlineAdjustments,
  registerHolidayWithAutoShift,
  resolveHolidaySafeDueDate,
  renderFastNotesList,
  activateGalaxyStage,
  resetNotesFilterState,
  installStoreSpillGuard,
  getDriverTelemetry,
  measureLocalStorageBytes,
  runSilentAutophagySweep,
  isFluxMode,
  setFluxMode,
  initRuntimeAutophagy,
  AUTOPHAGY_HIGH_WATER,
  AUTOPHAGY_LOW_WATER,
  HOLLOW_IDLE_HIBERNATE_MS,
  WORKER_IDLE_TERMINATE_MS,
  LS_FLUX_PREF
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
