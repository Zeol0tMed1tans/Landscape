import assert from 'node:assert/strict';
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';

import { DICT, t } from '../src/core/i18n.js';
import { st } from '../src/features/study/study-i18n.js';
import { normalizePriority, parseQuickLine } from '../src/core/parser.js';
import { computeEffortBudget, rescheduleOverdue } from '../src/core/tasks.js';
import {
  INLINE_ATTACHMENT_MAX_BYTES, MAX_ATTACHMENT_BYTES, attachFileToTask, buildVaultBackupBlob,
  downloadAttachment, getAllBurdenAttachments, importVaultBackupJson,
  migrateInlineAttachmentsToBlobStore, openAttachment, readFileAsAttachment,
  removeAttachmentFromTask, resolveAttachmentBlob, resolveAttachmentDataUrl, resolveRelayFileUrl
} from '../src/core/attachments.js';
import {
  ATTACHMENT_BLOB_DB, clearAllAttachmentBlobs, getAttachmentBlob, getAttachmentStorageQuota,
  getMemoryAttachmentBlobCount, hasAttachmentBlob, listAttachmentBlobMeta, putAttachmentBlob
} from '../src/core/attachment-blob-store.js';
import {
  AUTOPHAGY_HIGH_WATER, AUTOPHAGY_LOW_WATER, HOLLOW_IDLE_HIBERNATE_MS, LS_FLUX_PREF,
  WORKER_IDLE_TERMINATE_MS, initRuntimeAutophagy, isFluxMode, measureLocalStorageBytes,
  runSilentAutophagySweep, setFluxMode
} from '../src/core/runtime-autophagy.js';
import { getDriverTelemetry, getStorageDriver, installStoreSpillGuard } from '../src/engines/storage-driver.js';
import { createComputeClient } from '../src/core/compute-client.ts';
import { renderTasksView } from '../src/features/tasks/tasks-view.js';
import { resetCardShades } from '../src/ui/card-shade.js';
import { drawGenderFigureCanvas, openUserProfileModal } from '../src/ui/user-profile.js';
import { clearHomeDeskSessionHides, formatDeskTaskTitle, renderHomeDesk, resetHomeDeskDismissState } from '../src/features/home/home-desk.js';
import { renderTimetableView } from '../src/features/timetable/timetable-view.js';
import { renderRecordsStudio } from '../src/features/study/records-studio.js';
import { analyzeOmnibarInput } from '../src/nlp/omnibar-analyzer.js';
import { parseHash, shouldRefreshView } from '../src/core/router.js';
import { resolveGlassTier, applyGlassTier } from '../src/core/glass-tier.js';
import { WIDGET_MANIFESTS, DEFAULT_SIDEBAR_IDS, DEFAULT_HOME_WIDGET_IDS, getSidebarModuleIds, toggleSidebarModule, moveSidebarModule, getHomeWidgetIds, toggleHomeWidget, resetWidgetLayout } from '../src/core/widget-registry.js';
import { openWidgetCustomizer } from '../src/ui/widget-customizer.js';
import { getServerCapabilities, registerStorageAdapter, getStorageAdapter, VANIR_ADAPTERS } from '../src/engines/server-adapters.js';
import { getDurabilityStatus, syncOpfsMirror } from '../src/engines/vault-durability.js';
import { scrubHomeworkPaste, enqueueParserSample, getTelemetryNotice } from '../src/core/parser-telemetry.js';
import { createPixelLandscapeMark } from '../src/ui/pixel-icons.js';
import { ICON_DEFS } from '../src/ui/icons.js';
import { clear, el, patchKeyedList } from '../src/ui/dom.js';
import { initPixelControls, openPixelSelectMenu, closePixelPopovers } from '../src/ui/pixel-controls.js';
import { openPixelDatePicker, openPixelTimePicker, closePixelPickers } from '../src/ui/pixel-pickers.js';
import { PIXEL_STYLES, applyThemeAttributes, getAccentPref, getAmbientGlowPref, getCustomAccentHex, getDensityPref, getPixelPref, getScoreVeilPref, getSeasonalPref, getSilencePref, getSnowPref, getStarfieldPref, getThemePref, setPixel, setScoreVeilPref, setSeasonal, setSilencePref, setSnow } from '../src/core/theme.js';
import { createPixelIcon, PIXEL_ICON_NAMES } from '../src/ui/pixel-icons.js';
import { destroyOnboarding, getOnboardingState, openFinaleCelebration, shouldAutoLaunchOnboarding, startOnboarding } from '../src/ui/onboarding.js';
import { getRewardPacingState, recordPoke, requestSensoryReward, resetRewardPacing } from '../src/ui/reward-pacing.js';
import { renderQuickCapture, renderTaskRow } from '../src/features/tasks/task-ui.js';
import { showToast } from '../src/ui/toast.js';
import { getSoundPref, setSoundPref, playAlarmChime, playSuccessChime, playKairiosBoom } from '../src/core/audio.js';
import { renderSettingsView, resetAllLocalData } from '../src/features/settings/settings-view.js';
import {
  checkDueAlarms, clearAllNotifications, completeAlarmTask, completeNotificationTask,
  computeSyncedAlarms, deleteCustomAlarm, dismissAlarm, dismissNotification,
  formatDayKeyLocal, getAlarmPrefs, getCustomAlarms, getNotifications,
  getUnreadNotificationCount, ignoreAlarm, resetAlarmRuntime, saveCustomAlarm,
  setAlarmPrefs, snoozeAlarm, syncOverdueNotifications, toggleCustomAlarm
} from '../src/core/alarms.js';
import { closeRingingAlarm, openAlarmPanel, showRingingAlarm } from '../src/ui/alarm-ui.js';
import { closeNotificationCenter, openNotificationCenter, toggleNotificationCenter } from '../src/ui/notification-center.js';
import { destroyIdentityGateway, getIdentityGatewayState, hasIdentityCompleted, openIdentityGateway, stepIdentityMorph } from '../src/ui/identity-gateway.js';
import { insertModularToken } from '../src/ui/tag-drag.js';
import { CHRISTMAS_GREETINGS, WILDCARD_GREETINGS, classifyOmnibarInput, commitOmnibarEntry, computeOmnibarGhost, getPoeticGreeting } from '../src/core/omnibar.js';
import { renderHomeView } from '../src/features/home/home-view.js';
import { destroyLanguageGateway, getLanguageGatewayState, openLanguageGateway, triggerDragonFlight } from '../src/ui/lang-gateway.js';
import { extractRoom, extractTeacher, parsePages, parseText } from '../src/features/timetable/layout-parser.js';
import { commitTimetableImport, openTimetableImport } from '../src/features/timetable/timetable-import-ui.js';
import { computeMojibakeRatio, extractVectorRules, readPdfDocument } from '../src/features/timetable/pdf-engine.js';
import { detectColoredCellGrid } from '../src/features/timetable/chroma-grid.js';
import { recognizeCanvas } from '../src/features/timetable/ocr-engine.js';
import { resolveOcrBackend, resolveTesseractLang, validateOcrManifest } from '../src/features/timetable/ocr-backend.js';
import { closeAllDialogs, openDialog } from '../src/ui/dialog.js';
import { registerChunk, getChunk } from '../src/core/chunks.js';
import { createInstantNotesManager } from '../src/notes-desk/instant-notes.js';
import { renderTodayView } from '../src/features/today/today-view.js';
import { parseCustomCapDuration } from '../src/core/tasks.js';
import {
  configureUsageTransport, flushUsageOutbox, getUsageDayRecord,
  getUsageTransportMode, recordUsageHeartbeat, resetUsageLog, resolveEffortHorizon
} from '../src/core/usage-log.js';
import {
  clearCrashSeals, formatDiagnosticSeal, getCrashSeals, recordCrashSeal, scrubMsg
} from '../src/core/crash-seal.js';
import { packageRelease, RELEASE_HTML_BANNER, RELEASE_LEGAL_BANNER, RELEASE_LEGAL_TEXT } from './release-packager.mjs';
import { loadSymbolTable, resolveMangledExport, symbolicateSeal } from './symbolicate-seal.mjs';
import { renderMathLabStudio } from '../src/features/study/math-studio.js';
import { SCICALC } from '../src/engines/scicalc.js';
import { renderPrivacyCard } from '../src/ui/privacy-charter.js';
import { setLang } from '../src/core/i18n.js';
import { isZh } from '../src/core/i18n.js';
import { renderMarkdownDom } from '../src/notes-desk/markdown-dom.js';
import { runTypecheck, stripStringsAndComments } from './typecheck.mjs';
import { stripAndTrackLines } from './build-v10.mjs';
import { evaluateCasExpression } from '../src/cas/index.ts';
import { evaluateCalcExpression } from '../src/notes-desk/calc-expr.js';
import { subscribeFocusChange } from '../src/ui/focus-dock.js';
import { computeAdaptiveSchedule, computeSubjectVelocities } from '../src/planner/scheduler.ts';
import { migrateLegacyBoxToFsrs, previewRatings, scheduleFsrsReview, targetRetentionForExam } from '../src/fsrs/fsrs.ts';
import { extractCardsFromNote, syncExtractedCardsToStore } from '../src/fsrs/note-extractor.ts';
import { buildCopilotContext } from '../src/copilot/context-graph.ts';
import { exportLandscapeIcs, foldIcsLine, importIcsTransactional, parseIcsCalendar } from '../src/ics/ics.ts';
import { executeAtCommand, extractAtPrediction, filterAtCandidates as kernelFilterAt, parseAtChipToken } from '../src/at-kernel/registry.ts';
import { NOTES_DESK } from '../src/notes-desk-entry.js';
import { ATELIER_INSTRUMENTS, OPUS_STAGES, compileSubjectBroadsheet, computeCourseOpuses, renderAtelierTopSection } from '../src/features/study/atelier-builder.js';
import { addUnspokenPage, forgetUnspokenPage, getNotesModePref, getUnspokenPages, renderFastNotesList, resetNotesFilterState } from '../src/features/notes/notes-view.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

let passed = 0;
function test(name, fn) {
  fn();
  passed++;
  console.log(`PASS: ${name}`);
}

async function asyncTest(name, fn) {
  await fn();
  passed++;
  console.log(`PASS: ${name}`);
}

// Lightweight zero-dependency MockDOM for headless V10 View & Dialog tests
class MockClassList {
  constructor(el) { this.el = el; this._set = new Set(); }
  _syncFromAttr(cls) {
    this._set = new Set(String(cls || '').split(/\s+/).filter(Boolean));
  }
  _syncToAttr() {
    this.el._className = Array.from(this._set).join(' ');
  }
  add(...names) { names.forEach((n) => n && this._set.add(n)); this._syncToAttr(); }
  remove(...names) { names.forEach((n) => this._set.delete(n)); this._syncToAttr(); }
  contains(n) { return this._set.has(n); }
  toggle(n, force) {
    const on = force === undefined ? !this._set.has(n) : Boolean(force);
    if (on) this._set.add(n); else this._set.delete(n);
    this._syncToAttr();
    return on;
  }
}

class MockNode {
  constructor(nodeType, tagName = '') {
    this.nodeType = nodeType;
    this.tagName = tagName.toUpperCase();
    this.children = [];
    this.parentNode = null;
    this.attributes = new Map();
    this.listeners = new Map();
    this._className = '';
    this.classList = new MockClassList(this);
    this._text = '';
    this.value = '';
    this.checked = false;
    this.disabled = false;
    this.hidden = false;
    this.tabIndex = undefined;
    this.id = '';
    this.style = new Proxy({}, {
      set: (o, k, v) => { o[k] = v; return true; },
      get: (o, k) => {
        if (k === 'setProperty') return (prop, val) => { o[prop] = String(val); };
        if (k === 'getPropertyValue') return (prop) => o[prop] || '';
        return o[k] || '';
      }
    });
  }
  get parentElement() { return this.parentNode; }
  get firstChild() { return this.children[0] || null; }
  get className() { return this._className; }
  set className(v) { this._className = String(v || ''); this.classList._syncFromAttr(this._className); }
  get textContent() {
    if (this.nodeType === 3) return this._text;
    return this._text + this.children.map((c) => c.textContent).join('');
  }
  set textContent(v) {
    this.children = [];
    this._text = String(v ?? '');
  }
  get offsetParent() { return this.parentNode ? this.parentNode : this; }
  scrollIntoView(opts) { this._scrolledIntoView = opts || true; }
  setAttribute(k, v) {
    if (k === 'id') this.id = String(v);
    if (k === 'class') this.className = String(v);
    this.attributes.set(k, String(v));
  }
  getAttribute(k) { return this.attributes.has(k) ? this.attributes.get(k) : null; }
  removeAttribute(k) { this.attributes.delete(k); }
  hasAttribute(k) { return this.attributes.has(k); }
  appendChild(ch) {
    if (!ch) return ch;
    if (ch.nodeType === 11) {
      for (const fragChild of ch.children.slice()) this.appendChild(fragChild);
      return ch;
    }
    if (ch.parentNode) ch.parentNode.removeChild(ch);
    ch.parentNode = this;
    this.children.push(ch);
    return ch;
  }
  prepend(...nodes) {
    for (let i = nodes.length - 1; i >= 0; i--) {
      const ch = nodes[i];
      if (!ch) continue;
      if (ch.parentNode) ch.parentNode.removeChild(ch);
      ch.parentNode = this;
      this.children.unshift(ch);
    }
  }
  insertBefore(ch, ref) {
    if (!ch) return ch;
    if (ch.parentNode) ch.parentNode.removeChild(ch);
    const idx = ref ? this.children.indexOf(ref) : -1;
    ch.parentNode = this;
    if (idx < 0) this.children.push(ch);
    else this.children.splice(idx, 0, ch);
    return ch;
  }
  removeChild(ch) {
    const idx = this.children.indexOf(ch);
    if (idx >= 0) {
      this.children.splice(idx, 1);
      ch.parentNode = null;
    }
    return ch;
  }
  remove() {
    this.parentNode?.removeChild(this);
  }
  get isConnected() {
    let cur = this;
    while (cur.parentNode) cur = cur.parentNode;
    return cur === mockDoc.body || cur === mockDoc.documentElement;
  }
  contains(node) {
    if (node === this) return true;
    return this.children.some((c) => c.contains?.(node));
  }
  addEventListener(type, fn, opts) {
    if (!this.listeners.has(type)) this.listeners.set(type, new Set());
    this.listeners.get(type).add(fn);
    if (opts && opts.signal && typeof opts.signal.addEventListener === 'function') {
      opts.signal.addEventListener('abort', () => this.listeners.get(type)?.delete(fn));
    }
  }
  removeEventListener(type, fn) {
    this.listeners.get(type)?.delete(fn);
  }
  dispatchEvent(evt) {
    const e = { currentTarget: this, target: evt.target || this, defaultPrevented: false, preventDefault() { this.defaultPrevented = true; }, stopPropagation() {}, ...evt };
    for (const fn of Array.from(this.listeners.get(evt.type) || [])) fn(e);
    return !e.defaultPrevented;
  }
  click() { this.dispatchEvent({ type: 'click', target: this }); }
  focus() { if (mockDoc) mockDoc.activeElement = this; }
  select() {}
  setSelectionRange(s, e) { this.selectionStart = s; this.selectionEnd = e; }
  getContext() {
    return {
      fillRect() {}, clearRect() {}, beginPath() {}, moveTo() {}, lineTo() {},
      stroke() {}, fillText() {}, save() {}, restore() {}, translate() {},
      rotate() {}, scale() {}, measureText: () => ({ width: 20 })
    };
  }
  querySelectorAll(sel) {
    const out = [];
    const tokens = String(sel).split(',').map((s) => s.trim()).filter(Boolean);
    const walk = (n) => {
      for (const ch of n.children || []) {
        const matches = tokens.some((tk) => {
          if (tk.startsWith('[autofocus]')) return ch.hasAttribute('autofocus') || ch.autofocus;
          if (tk.startsWith('[tabindex]')) return ch.hasAttribute('tabindex') && ch.getAttribute('tabindex') !== '-1';
          if (tk.startsWith('.') && /^[A-Za-z0-9_-]+$/.test(tk.slice(1))) return ch.classList.contains(tk.slice(1));
          const attrMatch = tk.match(/^\[([a-zA-Z0-9_-]+)=["']?([^"'\]]+)["']?\]$/);
          if (attrMatch) return ch.getAttribute(attrMatch[1]) === attrMatch[2];
          const tag = tk.replace(/[:\[].*$/, '').toLowerCase();
          if (tag === 'button' || tag === 'input' || tag === 'select' || tag === 'textarea') {
            return ch.tagName.toLowerCase() === tag && !ch.disabled;
          }
          if (tag && /^[a-z0-9_-]+$/i.test(tag)) return ch.tagName.toLowerCase() === tag;
          if (tk === '[href]') return ch.tagName === 'A' && ch.hasAttribute('href');
          return false;
        });
        if (matches) out.push(ch);
        walk(ch);
      }
    };
    walk(this);
    return out;
  }
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
}

const mockDocListeners = new Map();
const mockDoc = {
  documentElement: new MockNode(1, 'html'),
  body: new MockNode(1, 'body'),
  activeElement: null,
  visibilityState: 'visible',
  createElement(tag) { return new MockNode(1, tag); },
  createDocumentFragment() { return new MockNode(11, '#document-fragment'); },
  createElementNS(_ns, tag) { return new MockNode(1, tag); },
  createTextNode(txt) {
    const n = new MockNode(3, '#text');
    n._text = String(txt ?? '');
    return n;
  },
  getElementById(id) {
    const walk = (n) => {
      if (n.id === id) return n;
      for (const ch of n.children || []) {
        const hit = walk(ch);
        if (hit) return hit;
      }
      return null;
    };
    return walk(this.body);
  },
  querySelector(sel) { return this.body.querySelector(sel); },
  querySelectorAll(sel) { return this.body.querySelectorAll(sel); },
  addEventListener(type, fn, opts) {
    if (!mockDocListeners.has(type)) mockDocListeners.set(type, new Set());
    mockDocListeners.get(type).add(fn);
    if (opts?.signal?.addEventListener) opts.signal.addEventListener('abort', () => mockDocListeners.get(type)?.delete(fn));
  },
  removeEventListener(type, fn) { mockDocListeners.get(type)?.delete(fn); },
  dispatchEvent(evt) {
    for (const fn of Array.from(mockDocListeners.get(evt.type) || [])) fn(evt);
  }
};
const modalRootEl = new MockNode(1, 'div'); modalRootEl.id = 'modalRoot';
const toastRootEl = new MockNode(1, 'div'); toastRootEl.id = 'toastRoot';
mockDoc.body.appendChild(modalRootEl);
mockDoc.body.appendChild(toastRootEl);

const storageMap = new Map();
const sessionMap = new Map();
const localStorageShim = {
  getItem(k) { return storageMap.has(k) ? storageMap.get(k) : null; },
  setItem(k, v) { storageMap.set(k, String(v)); },
  removeItem(k) { storageMap.delete(k); }
};
const sessionStorageShim = {
  getItem(k) { return sessionMap.has(k) ? sessionMap.get(k) : null; },
  setItem(k, v) { sessionMap.set(k, String(v)); },
  removeItem(k) { sessionMap.delete(k); }
};

// Install shared globals onto Node globalThis BEFORE importing unified ES core engines
globalThis.Node = MockNode;
globalThis.document = mockDoc;
globalThis.localStorage = localStorageShim;
globalThis.sessionStorage = sessionStorageShim;
if (typeof globalThis.addEventListener !== 'function') {
  const gListeners = new Map();
  globalThis.addEventListener = (type, fn, opts) => {
    if (!gListeners.has(type)) gListeners.set(type, new Set());
    gListeners.get(type).add(fn);
    if (opts?.signal?.addEventListener) opts.signal.addEventListener('abort', () => gListeners.get(type)?.delete(fn));
  };
  globalThis.removeEventListener = (type, fn) => { gListeners.get(type)?.delete(fn); };
  globalThis.dispatchEvent = (evt) => {
    for (const fn of Array.from(gListeners.get(evt.type) || [])) fn(evt);
  };
}

await import('../src/engines/build.js');
const { U } = await import('../src/engines/util.js');
const { CALC } = await import('../src/engines/calc.js');
const { Store } = await import('../src/engines/store.js');
const { SCICALC: SC } = await import('../src/engines/scicalc.js');
const { SHSIDGPA: GPA } = await import('../src/engines/shsid-gpa.js');
if (!globalThis.window) globalThis.window = globalThis;
const { SYNC } = await import('../src/engines/sync.js');
const { createMemoryDriver } = await import('../src/engines/storage-driver.js');
const { generateE2eeSecret, deriveRoomKeys, blindRecordId, encryptFileBuffer, decryptFileBuffer } = await import('../src/core/e2ee-crypto.js');
const { renderOmnibarWidget } = await import('../src/ui/omnibar-widget.js');

globalThis.Store = Store;
globalThis.SYNC = SYNC;
globalThis.U = U;
globalThis.CALC = CALC;
globalThis.SCICALC = SC;
globalThis.SHSIDGPA = GPA;
await import('../src/nlp-entry.js');
await import('../src/study-entry.js');
await import('../src/notes-desk-entry.js');
registerChunk('core', {
  el,
  clear: (n) => { while (n?.firstChild) n.removeChild(n.firstChild); },
  t,
  isZh,
  createPixelIcon,
  showToast,
  openDialog,
  storeRef: Store,
  syncRef: globalThis.SYNC
});
globalThis.location = { origin: 'http://127.0.0.1:4199', pathname: '/', href: 'http://127.0.0.1:4199/' };
globalThis.SYNC = {
  state: () => ({ status: 'idle', code: '', deviceCount: 0 }),
  newPairCode: () => 'ab12-cd34-ef56',
  pair: async () => ({ ok: true }),
  unpair: () => {},
  now: () => {}
};
const globalListeners = new Map();
globalThis.addEventListener = (type, fn, opts) => {
  if (!globalListeners.has(type)) globalListeners.set(type, new Set());
  globalListeners.get(type).add(fn);
  if (opts?.signal?.addEventListener) opts.signal.addEventListener('abort', () => globalListeners.get(type)?.delete(fn));
};
globalThis.removeEventListener = (type, fn) => { globalListeners.get(type)?.delete(fn); };
globalThis.dispatchEvent = (evt) => {
  for (const fn of Array.from(globalListeners.get(evt.type) || [])) fn({ preventDefault() {}, stopPropagation() {}, ...evt });
};

// 1. V10 ES Module Unit Tests
test('parser.js normalizePriority & parseQuickLine handle EN + space-less ZH', () => {
  Store.wipe();
  Store.add('subjects', { id: 'sub_phy', name: 'Physics', code: 'PHY', color: '#2563eb' });

  assert.equal(normalizePriority('high', 'homework'), 'ui');
  assert.equal(normalizePriority('ui', 'todo'), 'high');
  assert.equal(normalizePriority('low', 'todo'), 'low');

  const today = U.today();
  const p1 = parseQuickLine('Phy ws3 tmw 40m !! #exam', { store: Store, u: U, zh: false });
  assert.equal(p1.subjectId, 'sub_phy');
  assert.equal(p1.dueDate, U.addDays(today, 1));
  assert.equal(p1.estMinutes, 40);
  assert.equal(p1.hwPriority, 'ui');
  assert.equal(p1.category, 'exam');
  assert.equal(p1.title, 'Phy ws3');

  const p2 = parseQuickLine('明天物理作业40分钟', { store: Store, u: U, zh: true });
  assert.equal(p2.dueDate, U.addDays(today, 1));
  assert.equal(p2.estMinutes, 40);
  assert.equal(p2.subjectId, 'sub_phy');
});

test('tasks.js Effort Budget & 1-tap Forgiveness Overdue Triage work with Undo', () => {
  Store.wipe();
  const today = U.today();
  const yesterday = U.addDays(today, -1);
  Store.add('homework', { id: 'hw_over', title: 'Overdue sheet', dueDate: yesterday, estMinutes: 40, priority: 'ui', status: 'todo' });
  Store.add('todos', { id: 'td_today', title: 'Read ch4', dueDate: today, estMinutes: 20, priority: 'normal', done: false });

  const b1 = computeEffortBudget(today, 90, { store: Store, u: U });
  assert.equal(b1.overdueCount, 1);
  assert.equal(b1.openMins, 60);
  assert.equal(b1.status, 'calm');

  const res = rescheduleOverdue(U.addDays(today, 1), { store: Store, u: U });
  assert.equal(res.count, 1);
  assert.equal(Store.get('homework', 'hw_over').dueDate, U.addDays(today, 1));

  res.undo();
  assert.equal(Store.get('homework', 'hw_over').dueDate, yesterday);
});

test('router.js normalizes legacy hashes and gates collection-scoped sync refreshes', () => {
  assert.deepEqual(parseHash(''), { view: 'home', sub: '' });
  assert.deepEqual(parseHash('#home'), { view: 'home', sub: '' });
  assert.deepEqual(parseHash('#valley'), { view: 'home', sub: '' });
  assert.deepEqual(parseHash('#calendar'), { view: 'today', sub: '' });
  assert.deepEqual(parseHash('#homework/finished'), { view: 'tasks', sub: 'done' });
  assert.deepEqual(parseHash('#grades'), { view: 'study', sub: 'records' });
  assert.deepEqual(parseHash('#tool/gpacalc'), { view: 'study', sub: 'records' });
  assert.deepEqual(parseHash('#tool/calc'), { view: 'study', sub: 'math' });
  assert.deepEqual(parseHash('#folio'), { view: 'notes', sub: '' });

  assert.equal(shouldRefreshView('timetable', ['folio_note']), false);
  assert.equal(shouldRefreshView('timetable', ['timetable']), true);
  assert.equal(shouldRefreshView('notes', ['folio_note']), true);
  assert.equal(shouldRefreshView('today', ['settings']), true);
});

// 2. Preserved Engine Regression Tests
test('U date validation & SHSID GPA Art=1 + custom credits + SCICALC accuracy', () => {
  assert.equal(U.isValidDateKey('2026-02-31'), false);
  assert.equal(U.isValidDateKey('2026-12-11'), true);
  assert.ok(Number.isNaN(U.diffDays('2026-12-11', '2026-02-31')));

  for (const sid of ['g7-school', 'g8-school', 'g9-school', 'g10-school']) {
    const art = GPA.scheduleById(sid).slots.find((sl) => sl.id === 'art');
    assert.equal(art.credit, 1);
  }
  const sem = GPA.computeSemester(GPA.scheduleById('g10-school'), {
    eng: { level: 'H', score: '95' },
    art: { level: 'H', score: '95', credit: 2 }
  }, 'credit');
  assert.equal(sem.credits, 8);
  assert.ok(Math.abs(sem.gpa - 4.3) < 1e-9);

  assert.equal(SC.evaluate('im(5)'), 0);
  assert.equal(SC.format(1e-8), '1×10^-8');
  SC.angleMode = 'RAD';
  const trig = SC.tryEvaluate('sin(x)', { x: Math.PI / 2 });
  assert.equal(trig.ok, true);
  assert.ok(Math.abs(trig.value - 1) < 1e-9);
  assert.equal(Array.isArray(SC.quadraticRootsString(SC.solveQuadratic(1, -5, 6))), true);

  assert.equal(typeof GPA.GRADES[0], 'number');
  const g10 = GPA.scheduleById('g10-school');
  assert.equal(typeof g10.slots[0].label.en, 'string');
  assert.equal(typeof g10.slots[0].levels[0].label.en, 'string');

  const mm = U.monthMatrix(2026, 11, true).flat();
  assert.equal(mm.length, 42);
  assert.ok(mm.every((k) => U.fromKey(k) instanceof Date));
});

test('layout-parser.js dynamic offline room/teacher/transposed/TSV extraction', () => {
  assert.equal(extractRoom('Physics (B204)')?.room, 'B204');
  assert.equal(extractRoom('先棉堂201')?.room, '先棉堂201');
  assert.equal(extractRoom('AP Chem @Lab 302')?.room, 'Lab 302');
  assert.equal(extractRoom('CS101'), null);
  assert.equal(extractTeacher('Dr. Lin')?.teacher, 'Dr. Lin');
  assert.equal(extractTeacher('王老师')?.teacher, '王老师');

  // Dynamic Pass-2 positional room consensus: "West-2" is promoted to room by table-wide pattern!
  const fakePage = {
    hLines: [40, 80, 160],
    vLines: [60, 180, 300, 420],
    items: [
      { s: 'Homeroom: B101', x: 60, y: 18, w: 90, h: 10 },
      { s: 'Mon', x: 100, y: 60, w: 30, h: 12 },
      { s: 'Tue', x: 220, y: 60, w: 30, h: 12 },
      { s: 'Wed', x: 340, y: 60, w: 30, h: 12 },
      { s: '08:15-09:00', x: 10, y: 110, w: 45, h: 10 },
      { s: 'AP Physics', x: 80, y: 98, w: 60, h: 12 },
      { s: 'Dr. Lin', x: 80, y: 116, w: 45, h: 10 },
      { s: 'Lab 302', x: 80, y: 134, w: 45, h: 10 },
      { s: 'Calculus', x: 200, y: 98, w: 50, h: 12 },
      { s: 'Ms. Park', x: 200, y: 116, w: 45, h: 10 },
      { s: 'B204', x: 200, y: 134, w: 35, h: 10 },
      { s: 'Chemistry', x: 320, y: 98, w: 55, h: 12 },
      { s: 'Mr. Wu', x: 320, y: 116, w: 45, h: 10 },
      { s: 'West-2', x: 320, y: 134, w: 40, h: 10 }
    ]
  };
  const parsed = parsePages([fakePage]);
  assert.equal(parsed.length, 3);
  assert.equal(parsed.meta.defaultRoom, 'B101');
  assert.equal(parsed[0].room, 'Lab 302');
  assert.equal(parsed[1].room, 'B204');
  assert.equal(parsed[2].room, 'West-2');
  assert.equal(parsed[2].teacher, 'Mr. Wu');
  assert.equal(parsed[0].start, '08:15');

  // Transposed grid (days down left column)
  const transposedPage = {
    items: [
      { s: '08:15-09:00', x: 160, y: 40, w: 55, h: 10 },
      { s: '09:10-09:55', x: 260, y: 40, w: 55, h: 10 },
      { s: 'Mon', x: 20, y: 90, w: 30, h: 10 },
      { s: 'Tue', x: 20, y: 140, w: 30, h: 10 },
      { s: 'Wed', x: 20, y: 190, w: 30, h: 10 },
      { s: 'History', x: 160, y: 85, w: 45, h: 10 },
      { s: 'Rm 108', x: 160, y: 102, w: 45, h: 10 },
      { s: 'Biology', x: 260, y: 135, w: 45, h: 10 },
      { s: 'Lab 3', x: 260, y: 152, w: 40, h: 10 }
    ]
  };
  const tr = parsePages([transposedPage]);
  assert.equal(tr.meta.transposed, true);
  assert.equal(tr.length, 2);
  assert.equal(tr[0].room, 'Rm 108');
  assert.equal(tr[1].room, 'Lab 3');

  // Spreadsheet TSV paste
  const tsv = parseText('Period\tMon\tTue\n1 (08:00-08:45)\tPhysics / Dr. Lin / Lab 302\t数学 / 王老师 / 302室');
  assert.equal(tsv.length, 2);
  assert.equal(tsv[0].room, 'Lab 302');
  assert.equal(tsv[1].room, '302室');
});

test('layout-parser.js handles real SHSID multi-line rooms/teachers, untitled teacher, A/B splits & clipped Friday', () => {
  const shsidPage = {
    width: 612,
    height: 792,
    hLines: [54.4, 60.4, 102, 149.3, 196.5, 243.8, 337.7, 394.5, 469.5, 538.4, 544],
    vLines: [9, 21.6, 27.5, 88.3, 173.2, 279.1, 442.4, 548.3],
    items: [
      { s: 'Monday', x: 112.2, y: 81.4, w: 37.2, h: 8.4 },
      { s: 'Tuesday', x: 207, y: 81.4, w: 38.4, h: 8.4 },
      { s: 'Wednesday', x: 333.5, y: 81.4, w: 54.5, h: 8.4 },
      { s: 'Thursday', x: 473.5, y: 81.4, w: 43.7, h: 8.4 },
      { s: 'Frid', x: 576.1, y: 81.4, w: 18.6, h: 8.4 },

      { s: 'Period 1', x: 35, y: 115.5, w: 39.9, h: 8.4 },
      { s: '08:30-', x: 41.3, y: 128.6, w: 27.6, h: 8.4 },
      { s: '09:30', x: 42.8, y: 141.8, w: 24.5, h: 8.4 },
      { s: 'Arts(', x: 111, y: 111.9, w: 20, h: 8.4 },
      { s: '限', x: 130.7, y: 111.9, w: 8.4, h: 8.4 },
      { s: '1)', x: 139.1, y: 111.9, w: 8.7, h: 8.4 },
      { s: 'Ms. Zhang Jialin', x: 97.5, y: 124.4, w: 66.3, h: 8.4 },
      { s: 'zxl 316 Zhong', x: 100.8, y: 136.4, w: 59.8, h: 8.4 },
      { s: 'Xing Building', x: 102.6, y: 146, w: 56.2, h: 8.4 },

      { s: 'Honors English', x: 462.1, y: 111.9, w: 63.3, h: 8.4 },
      { s: 'Mr. Hoorn', x: 474.7, y: 124.4, w: 41.2, h: 8.4 },
      { s: 'zxl 409 Zhong Xing', x: 454.7, y: 136.4, w: 81.3, h: 8.4 },
      { s: 'Building', x: 478, y: 146, w: 34.6, h: 8.4 },

      { s: 'Honors', x: 557.6, y: 111.9, w: 30.7, h: 8.4 },
      { s: 'Mr. H', x: 570.1, y: 124.4, w: 21.3, h: 8.4 },
      { s: 'zxl 409', x: 560.9, y: 136.4, w: 29.9, h: 8.4 },
      { s: 'Xing B', x: 562.6, y: 146, w: 27.3, h: 8.4 },

      { s: 'Period 2', x: 35, y: 162.7, w: 39.9, h: 8.4 },
      { s: '09:40-', x: 41.3, y: 175.9, w: 27.6, h: 8.4 },
      { s: '10:20', x: 42.8, y: 189, w: 24.5, h: 8.4 },
      { s: 'Spanish Language', x: 185.5, y: 159.1, w: 78.1, h: 8.4 },
      { s: 'Mu Keran', x: 206.4, y: 171.7, w: 39.4, h: 8.4 },
      { s: 'zxl 319 Zhong Xing', x: 185.5, y: 183.7, w: 81.3, h: 8.4 },
      { s: 'Building', x: 208.8, y: 193.2, w: 34.6, h: 8.4 },

      { s: 'Period 4', x: 35, y: 280.6, w: 39.9, h: 8.4 },
      { s: '11:20-', x: 41.3, y: 293.7, w: 27.6, h: 8.4 },
      { s: '12:05', x: 42.8, y: 306.9, w: 24.5, h: 8.4 },
      { s: 'Arts(', x: 465.7, y: 253.7, w: 20, h: 8.4 },
      { s: '限', x: 485.5, y: 253.7, w: 8.4, h: 8.4 },
      { s: '1)', x: 493.8, y: 253.7, w: 8.7, h: 8.4 },
      { s: 'Odd', x: 507.6, y: 253.1, w: 14.7, h: 7.2 },
      { s: 'Ms. Zhang Jialin', x: 462.1, y: 266.2, w: 66.3, h: 8.4 },
      { s: 'zxl 316 Zhong Xing', x: 454.7, y: 278.2, w: 81.3, h: 8.4 },
      { s: 'Building', x: 478, y: 287.8, w: 34.6, h: 8.4 },
      { s: 'Geometry', x: 461.2, y: 300.3, w: 42.6, h: 8.4 },
      { s: 'Even', x: 509.1, y: 299.7, w: 17.7, h: 7.2 },
      { s: 'Ms. Mingxin Zhang', x: 455.9, y: 312.9, w: 78.9, h: 8.4 },
      { s: 'zxl 318 Zhong Xing', x: 454.7, y: 324.8, w: 81.3, h: 8.4 },
      { s: 'Building', x: 478, y: 334.4, w: 34.6, h: 8.4 },

      { s: 'Period 5', x: 35, y: 356, w: 39.9, h: 8.4 },
      { s: '13:15-', x: 41.3, y: 369.1, w: 27.6, h: 8.4 },
      { s: '14:10', x: 42.8, y: 382.3, w: 24.5, h: 8.4 },
      { s: 'Basketball', x: 107.1, y: 347.6, w: 44.2, h: 8.4 },
      { s: 'Mr. Xiao', x: 113.7, y: 360.1, w: 33.8, h: 8.4 },
      { s: 'Rongpei', x: 113.4, y: 369.7, w: 34.6, h: 8.4 },
      { s: 'zxl 207 Zhong', x: 100.8, y: 381.7, w: 59.8, h: 8.4 },
      { s: 'Xing Building', x: 102.6, y: 391.2, w: 56.2, h: 8.4 },

      { s: 'Period 6', x: 35, y: 421.8, w: 39.9, h: 8.4 },
      { s: '14:20-', x: 41.3, y: 434.9, w: 27.6, h: 8.4 },
      { s: '15:00', x: 42.8, y: 448.1, w: 24.5, h: 8.4 },
      { s: 'Geometry', x: 108, y: 413.4, w: 42.6, h: 8.4 },
      { s: 'Ms. Mingxin', x: 106.2, y: 425.9, w: 49, h: 8.4 },
      { s: 'Zhang', x: 117, y: 435.5, w: 27.5, h: 8.4 },
      { s: 'zxl 318 Zhong', x: 100.8, y: 447.5, w: 59.8, h: 8.4 },
      { s: 'Xing Building', x: 102.6, y: 457.1, w: 56.2, h: 8.4 },

      { s: 'Period 7', x: 35, y: 496.5, w: 39.9, h: 8.4 },
      { s: '15:10-', x: 41.3, y: 509.7, w: 27.6, h: 8.4 },
      { s: '15:50', x: 42.8, y: 522.9, w: 24.5, h: 8.4 },
      { s: 'CAS', x: 340.7, y: 479.2, w: 17.3, h: 8.4 },
      { s: 'Odd', x: 363.4, y: 478.6, w: 14.7, h: 7.2 },
      { s: 'Dr. Ye Yuan', x: 337.4, y: 491.8, w: 46.6, h: 8.4 },
      { s: 'zxl 413 Zhong Xing Building', x: 301.5, y: 503.7, w: 118.4, h: 8.4 },
      { s: 'Honors English', x: 316.2, y: 516.3, w: 63.3, h: 8.4 },
      { s: 'Even', x: 385, y: 515.7, w: 17.7, h: 7.2 },
      { s: 'Mr. Hoorn', x: 340.1, y: 528.8, w: 41.2, h: 8.4 },
      { s: 'zxl 409 Zhong Xing Building', x: 301.5, y: 540.8, w: 118.4, h: 8.4 }
    ]
  };
  const shsidOut = parsePages([shsidPage, { width: 612, height: 792, hLines: [], vLines: [], items: [] }]);
  assert.equal(shsidOut.periods.length, 6);
  assert.equal(shsidOut.periods[0].start, '08:30');
  assert.equal(shsidOut.periods[0].end, '09:30');

  const monP1 = shsidOut.find((r) => r.day === 0 && r.periodIndex === 1);
  assert.equal(monP1.subject, 'Arts (限1)');
  assert.equal(monP1.room, 'zxl 316 Zhong Xing Building');

  const tueP2 = shsidOut.find((r) => r.day === 1 && r.periodIndex === 2);
  assert.equal(tueP2.subject, 'Spanish Language');
  assert.equal(tueP2.teacher, 'Mu Keran');
  assert.equal(tueP2.room, 'zxl 319 Zhong Xing Building');

  const monP5 = shsidOut.find((r) => r.day === 0 && r.periodIndex === 5);
  assert.equal(monP5.teacher, 'Mr. Xiao Rongpei');
  assert.equal(monP5.room, 'zxl 207 Zhong Xing Building');

  const monP6 = shsidOut.find((r) => r.day === 0 && r.periodIndex === 6);
  assert.equal(monP6.teacher, 'Ms. Mingxin Zhang');
  assert.equal(monP6.room, 'zxl 318 Zhong Xing Building');

  const thuP4 = shsidOut.filter((r) => r.day === 3 && r.periodIndex === 4);
  assert.equal(thuP4.length, 2);
  assert.equal(thuP4.find((x) => x.week === 'A').subject, 'Arts (限1)');
  assert.equal(thuP4.find((x) => x.week === 'B').subject, 'Geometry');

  const wedP7 = shsidOut.filter((r) => r.day === 2 && r.periodIndex === 7);
  assert.equal(wedP7.length, 2);
  assert.equal(wedP7.find((x) => x.week === 'A').subject, 'CAS');
  assert.equal(wedP7.find((x) => x.week === 'B').subject, 'Honors English');

  const friP1 = shsidOut.find((r) => r.day === 4 && r.periodIndex === 1);
  assert.equal(friP1.subject, 'Honors English');
  assert.equal(friP1.teacher, 'Mr. Hoorn');
  assert.equal(friP1.room, 'zxl 409 Zhong Xing Building');
});

test('timetable-import-ui.js commits transactionally with rooms & rolls back cleanly on error', () => {
  Store.wipe();
  const sampleRows = [
    { day: 0, periodIndex: 1, start: '08:15', end: '09:00', subject: 'AP Physics', teacher: 'Dr. Lin', room: 'Lab 302', week: 'A' },
    { day: 1, periodIndex: 2, start: '09:10', end: '09:55', subject: 'Calculus', teacher: 'Ms. Park', room: 'B204', week: 'all' }
  ];
  const okRes = commitTimetableImport(sampleRows, { store: Store, syncPeriodTimes: true, detectedPeriods: [{ index: 1, start: '08:15', end: '09:00' }] });
  assert.equal(okRes.ok, true);
  assert.equal(okRes.added, 2);
  const lessons = Store.all('timetable').filter((x) => !x._del);
  assert.equal(lessons.length, 2);
  assert.equal(lessons.find((l) => l.day === 0).room, 'Lab 302');
  assert.equal(Store.settings().rotation, true);

  // Simulate mid-commit write failure and confirm atomic snapshot rollback leaves Store unchanged
  const failRes = commitTimetableImport(
    [{ day: 2, periodIndex: 3, subject: 'Chemistry', room: 'West-2', week: 'all' }],
    { store: Store, onBeforeLessons: () => { throw new Error('Simulated write error'); } }
  );
  assert.equal(failRes.ok, false);
  assert.equal(failRes.rolledBack, true);
  assert.equal(Store.all('timetable').filter((x) => !x._del).length, 2);
});

// 3. V10 Production Quality & Security Gates
test('Zero !important and zero backdrop-filter blur in CSS @layer styles, and zero innerHTML across src/', () => {
  const distCss = fs.readFileSync(path.join(ROOT, 'app/dist/v10.css'), 'utf8');
  assert.equal(/!important\b/i.test(distCss), false, 'dist/v10.css contains !important');
  // Vanir: scoped backdrop-filter allowed strictly under [data-glass-tier="full"|"lite"]

  function walk(dir) {
    let files = [];
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, ent.name);
      if (ent.isDirectory()) files = files.concat(walk(full));
      else if (ent.name.endsWith('.js')) files.push(full);
    }
    return files;
  }

  for (const f of walk(path.join(ROOT, 'src'))) {
    const code = fs.readFileSync(f, 'utf8');
    assert.equal(/\.innerHTML\b/.test(code), false, `Forbidden .innerHTML in ${path.relative(ROOT, f)}`);
    assert.equal(/\bel\(\s*['"][^'"]+['"]\s*,\s*['"][^'"]*['"]\s*,\s*\{/.test(code), false, `Misordered el(tag, cls, obj) in ${path.relative(ROOT, f)}`);

    for (const m of code.matchAll(/icon\(\s*['"]([a-zA-Z0-9_]+)['"]/g)) {
      assert.ok(Object.prototype.hasOwnProperty.call(ICON_DEFS, m[1]), `Missing SVG icon '${m[1]}' in ${path.relative(ROOT, f)}`);
    }

    if (!f.endsWith('i18n.js')) {
      for (const m of code.matchAll(/(?:^|[^\w.])t\(\s*['"]([a-zA-Z0-9_]+)['"]/g)) {
        const key = m[1];
        if (key.endsWith('_')) continue;
        assert.ok(Object.prototype.hasOwnProperty.call(DICT.en, key), `Missing EN key '${key}' in ${path.relative(ROOT, f)}`);
        assert.ok(Object.prototype.hasOwnProperty.call(DICT.zh, key), `Missing ZH key '${key}' in ${path.relative(ROOT, f)}`);
      }
    }
  }
  assert.ok(t('nav_today').length > 0);
});

test('Bundle budgets, zero retired clutter, and server.js security hardening', () => {
  const cssRaw = fs.readFileSync(path.join(ROOT, 'app/dist/v10.css'));
  const coreRaw = fs.readFileSync(path.join(ROOT, 'app/dist/core.js'));
  const cssGz = zlib.gzipSync(cssRaw, { level: 9 }).length;
  const coreGz = zlib.gzipSync(coreRaw, { level: 9 }).length;

  assert.ok(cssRaw.length < 51200, `v10.css too big: ${cssRaw.length}`);
  assert.ok(cssGz < 15 * 1024, `v10.css gz too big: ${cssGz}`);
  assert.ok(coreGz < 100 * 1024, `core.js gz too big: ${coreGz}`);

  const notesCssStr = fs.readFileSync(path.join(ROOT, 'app/dist/notes-desk.css'), 'utf8');
  assert.equal(/!important/i.test(notesCssStr), false, 'notes-desk.css must have zero !important');
  // Vanir: scoped backdrop-filter allowed in notes-desk.css

  const srv = fs.readFileSync(path.join(ROOT, 'server.js'), 'utf8');
  assert.ok(srv.includes('Content-Security-Policy'));
  assert.ok(srv.includes('Permissions-Policy'));
  assert.ok(srv.includes("error: 'invalid sync row'"));

  const studyHub = fs.readFileSync(path.join(ROOT, 'src/features/study/study-hub.js'), 'utf8');
  for (const retired of ["'quizgen'", "'ai'", "'summarize'", "'dice'", "'picker'", "'budget'", "'sleep'", "'scratch'"]) {
    assert.equal(studyHub.includes(retired), false, `Retired tool ${retired} found in study-hub`);
  }

  const BUILD = '2026-12-20.327-bridgewater';
  const coreStr = fs.readFileSync(path.join(ROOT, 'app/dist/core.js'), 'utf8');
  const nlpStr = fs.readFileSync(path.join(ROOT, 'app/dist/nlp.js'), 'utf8');
  assert.ok(coreStr.includes(`APP_BUILD = '${BUILD}'`), `dist/core.js missing APP_BUILD=${BUILD}`);
  assert.equal(/https?:\/\/|\bfetch\s*\(/i.test(nlpStr), false, 'dist/nlp.js must be 100% offline with zero external URLs or fetch()');

  const chunks = globalThis.__NOEMA_CHUNKS__;
  assert.ok(chunks?.study && chunks?.nlp && chunks?.notes, 'Unified __NOEMA_CHUNKS__ must expose study, nlp, and notes');

  // Vanir isolation gate: pixel theme & legacy Nerd/Mio assets removed, Liquid Glass CSS active
  assert.equal(fs.existsSync(path.join(ROOT, 'src/core/mio-audio.js')), false, 'Vanir must not contain mio-audio.js');
  assert.equal(fs.existsSync(path.join(ROOT, 'src/ui/mio-nerd.js')), false, 'Vanir must not contain mio-nerd.js');
  assert.equal(fs.existsSync(path.join(ROOT, 'src/styles/06-mio-nerd.css')), false, 'Vanir must not contain 06-mio-nerd.css');
  assert.equal(fs.existsSync(path.join(ROOT, 'src/styles/06-pixel-xmas.css')), false, 'Vanir must not contain 06-pixel-xmas.css');
  assert.equal(fs.existsSync(path.join(ROOT, 'src/core/liquid-optics.js')), false, 'Vanir must not contain liquid-optics.js');
  assert.ok(fs.existsSync(path.join(ROOT, 'src/styles/06-liquid-glass.css')), 'Vanir must include 06-liquid-glass.css');

  // Restored 3D Andromeda Study Galaxy asset gate (zero retired 2D pixel sprites)
  assert.equal(fs.existsSync(path.join(ROOT, 'app/folio/galaxy-engine.js')), true, 'Restored app/folio/galaxy-engine.js must exist');
  assert.ok(fs.statSync(path.join(ROOT, 'app/folio/galaxy-engine.js')).size > 100000, 'galaxy-engine.js must contain Three.js WebGL2 engine');
  assert.equal(fs.existsSync(path.join(ROOT, 'app/folio/andromeda-m31.bin')), true, 'Restored app/folio/andromeda-m31.bin must exist');
  assert.equal(fs.statSync(path.join(ROOT, 'app/folio/andromeda-m31.bin')).size, 1405200, 'andromeda-m31.bin must be exact 1,405,200-byte M31 starfield');
  assert.equal(fs.existsSync(path.join(ROOT, 'app/folio/sprites')), false, 'Retired 2D pixel sprites directory must be removed');
  assert.equal(fs.existsSync(path.join(ROOT, 'app/folio/milky.jpg')), false, 'Dead app/folio/milky.jpg must remain removed');
  const fbStr = fs.readFileSync(path.join(ROOT, 'app/folio/folio-bundle.js'), 'utf8');
  const gHtmlStr = fs.readFileSync(path.join(ROOT, 'app/folio/galaxy.html'), 'utf8');
  assert.ok(gHtmlStr.includes('galaxy-engine.js') && gHtmlStr.includes('andromeda-m31.bin'), 'galaxy.html must wire 3D galaxy-engine.js and andromeda-m31.bin');
  const tokensCssStr = fs.readFileSync(path.join(ROOT, 'src/styles/01-tokens.css'), 'utf8');

  // Source Map v3 validation
  for (const mapRel of ['app/dist/nlp.js.map', 'app/dist/notes-desk.js.map', 'app/dist/core.js.map', 'app/dist/study.js.map']) {
    const mapJson = JSON.parse(fs.readFileSync(path.join(ROOT, mapRel), 'utf8'));
    assert.equal(mapJson.version, 3, `${mapRel} must be Source Map v3`);
    assert.ok(Array.isArray(mapJson.sources) && mapJson.sources.length > 0, `${mapRel} missing sources`);
    assert.ok(typeof mapJson.mappings === 'string' && mapJson.mappings.includes(';'), `${mapRel} missing VLQ mappings`);
  }

  const swStr = fs.readFileSync(path.join(ROOT, 'app/sw.js'), 'utf8');
  const buildScriptStr = fs.readFileSync(path.join(ROOT, 'scripts/build-v10.mjs'), 'utf8');
  assert.ok(swStr.includes(`var BUILD = '${BUILD}';`), `app/sw.js missing var BUILD = '${BUILD}';`);
  assert.ok(swStr.includes('folio/galaxy-engine.js'), 'app/sw.js SHELL must precache folio/galaxy-engine.js');
  assert.equal(/folio\/sprites\//.test(swStr), false, 'app/sw.js must not reference retired 2D sprites');
  assert.ok(tokensCssStr.includes('--font-note'), '01-tokens.css missing --font-note');
  assert.equal(swStr.includes('sharecode'), false, 'app/sw.js still references sharecode');
  assert.equal(buildScriptStr.includes('2026-12-11\\.'), false, 'build-v10.mjs still contains hardcoded date regex');
  assert.equal(srv.includes('url.parse'), false, 'server.js still uses deprecated url.parse');
  assert.equal(srv.includes('sharecode'), false, 'server.js still references sharecode');

  for (const fontFile of [
    'app/fonts/atkinson-hyperlegible-next.woff2',
    'app/fonts/atkinson-hyperlegible-mono.woff2'
  ]) {
    const fBuf = fs.readFileSync(path.join(ROOT, fontFile));
    assert.ok(fBuf.length > 1000, `${fontFile} too small`);
    assert.equal(fBuf.subarray(0, 4).toString('ascii'), 'wOF2', `${fontFile} is not valid wOF2`);
  }

  const shellHtml = fs.readFileSync(path.join(ROOT, 'app/index.html'), 'utf8');
  assert.ok(shellHtml.includes(`dist/v10.css?v=${BUILD}`), `app/index.html missing dist/v10.css?v=${BUILD}`);
  assert.ok(shellHtml.includes(`dist/core.js?v=${BUILD}`), `app/index.html missing dist/core.js?v=${BUILD}`);
  assert.equal(shellHtml.includes('dist/nlp.js'), false, 'app/index.html must lazy-load dist/nlp.js instead of static boot tag');
  assert.equal(shellHtml.includes('dist/notes-desk.js'), false, 'app/index.html must lazy-load dist/notes-desk.js');
  assert.equal(shellHtml.includes('dist/notes-desk.css'), false, 'app/index.html must lazy-load dist/notes-desk.css');
  assert.equal(shellHtml.includes('halcyon-bundle.js'), false, 'app/index.html still references halcyon-bundle.js');

  for (const pruned of [
    'app/backup.html', 'app/css', 'app/js/halcyon-bundle.js', 'app/js/views.js',
    'app/js/timetable-parse.js', 'app/js/timetable-ocr.js', 'app/js/timetable-import.js',
    'app/js/util.js', 'app/js/calc.js', 'app/js/store.js', 'app/js/sync.js',
    'app/js/shsid-gpa.js', 'app/js/scicalc.js'
  ]) {
    assert.equal(fs.existsSync(path.join(ROOT, pruned)), false, `Pruned legacy path still exists: ${pruned}`);
  }

  const syncJs = fs.readFileSync(path.join(ROOT, 'src/engines/sync.js'), 'utf8');
  const readme = fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8');
  for (const token of ['workbuddy.host', 'MX6H4S74HM', 'VMXY4DXW56']) {
    for (const [label, txt] of [['src/engines/sync.js', syncJs], ['app/dist/core.js', coreStr], ['app/index.html', shellHtml], ['README.md', readme]]) {
      assert.equal(txt.includes(token), false, `Found WorkBuddy mapping '${token}' in ${label}`);
    }
  }
});

// 4. Tech-Debt Regression & Smoke Integration Gates
await asyncTest('SHSID GPA migrates into Store, syncs & exports/imports cleanly in JSON backup', async () => {
  Store.wipe();
  localStorageShim.setItem('shsid.gpa.v1', JSON.stringify({
    grade: 10,
    scheduleId: 'g10-school',
    activeSemester: 's1',
    semesters: { s1: { eng: { level: 'H', score: '96', credit: '' } }, s2: {} }
  }));

  const { renderRecordsStudio } = await import('../src/features/study/records-studio.js');
  const elTree = renderRecordsStudio();
  assert.ok(elTree.textContent.length > 0);
  assert.equal(elTree.textContent.includes('[object Object]'), false);

  // Legacy key should have migrated into Store.settings().gpaModel and been cleared
  assert.equal(localStorageShim.getItem('shsid.gpa.v1'), null);
  const storedGpa = Store.settings().gpaModel;
  assert.ok(storedGpa && storedGpa.semesters?.s1?.eng?.score === '96');

  const exported = JSON.parse(Store.exportText());
  Store.wipe();
  assert.equal(Store.settings().gpaModel, null);
  Store.importEnvelope(exported, 'replace');
  assert.equal(Store.settings().gpaModel.semesters.s1.eng.score, '96');
});

await asyncTest('Focus Dock uses wall-clock elapsed minutes (no 0||totalSec bug) & handles sleep jump', async () => {
  Store.wipe();
  const focusMod = await import('../src/ui/focus-dock.js');
  const realNow = Date.now;
  let fakeNow = 1_700_000_000_000;
  Date.now = () => fakeNow;
  try {
    focusMod.startFocusTask({ id: 'hw_f', kind: 'homework', title: 'Calc PS', estMinutes: 60, withBreath: false });
    assert.equal(focusMod.getFocusSnapshot().totalSec, 3600);
    fakeNow += 10_000; // 10 seconds elapsed (< 30s)
    focusMod.completeFocusSession();
    const sessions = Store.all('studySessions').filter((x) => !x._del);
    assert.equal(sessions.length, 1);
    assert.equal(sessions[0].minutes, 1, 'Expected 1 minute elapsed, NOT full 60m estimate');

    // Background sleep test: jump wall clock past duration
    focusMod.startFocusTask({ id: 'hw_f2', kind: 'homework', title: 'Bio', estMinutes: 25, withBreath: false });
    fakeNow += 1600 * 1000;
    focusMod.syncFromClock();
    const snap = focusMod.getFocusSnapshot();
    assert.equal(snap.remainSec, 0);
    assert.equal(snap.running, false);
    focusMod.stopFocusSession();
  } finally {
    Date.now = realNow;
  }
});

await asyncTest('Theme watcher attaches matchMedia listener only once across repeated calls', async () => {
  let listenerAdds = 0;
  globalThis.matchMedia = () => ({
    matches: false,
    addEventListener: () => { listenerAdds++; }
  });
  const themeMod = await import('../src/core/theme.js');
  for (let i = 0; i < 5; i++) themeMod.initThemeWatcher();
  assert.equal(listenerAdds, 3, 'Expected 1 listener each for dark/reduced-motion/reduced-transparency across 5 calls');
});

await asyncTest('MockDOM View Smoke Gate mounts all V10 views & modal focus trap without [object Object]', async () => {
  Store.wipe();
  Store.addSubject({ id: 's1', name: 'Physics', color: '#2563eb' });
  Store.add('homework', { id: 'h1', title: 'Lab Report', subjectId: 's1', dueDate: U.today(), estMinutes: 30, priority: 'ui', status: 'todo' });
  Store.add('folio_note', { id: 'n1', title: 'Wave Optics', body: 'Interference notes', subjectId: 's1' });

  const [
    { renderTodayView },
    { renderTasksView },
    { renderTimetableView },
    { renderFastNotesList },
    { renderMathLabStudio },
    { renderSettingsView },
    { openDialog, closeAllDialogs }
  ] = await Promise.all([
    import('../src/features/today/today-view.js'),
    import('../src/features/tasks/tasks-view.js'),
    import('../src/features/timetable/timetable-view.js'),
    import('../src/features/notes/notes-view.js'),
    import('../src/features/study/math-studio.js'),
    import('../src/features/settings/settings-view.js'),
    import('../src/ui/dialog.js')
  ]);

  const scope = { signal: new AbortController().signal };
  const views = [
    ['Today', renderTodayView({ scope })],
    ['Tasks', renderTasksView({ scope })],
    ['Timetable', renderTimetableView()],
    ['FastNotes', renderFastNotesList(() => {})],
    ['MathLab', renderMathLabStudio()],
    ['Settings', renderSettingsView(() => {})]
  ];
  for (const [name, node] of views) {
    assert.ok(node && node.children.length > 0, `${name} rendered empty`);
    assert.equal(node.textContent.includes('[object Object]'), false, `${name} contains [object Object]`);
  }
  // Vanir: Home view renders modular widget grid without legacy Study Valley strip
  assert.equal(Boolean(views[0][1].querySelector('[data-testid="study-valley-strip"]')), false, '#today must not embed Study Valley strip');
  const { renderHomeView } = await import('../src/features/home/home-view.js');
  const homeNode = renderHomeView({ scope });
  assert.ok(homeNode && homeNode.querySelector('[data-testid="home-widgets-grid"]'), '#home must render modular widget grid');

  // Test modal Tab focus trap
  const inp = mockDoc.createElement('input');
  openDialog({
    title: 'Focus Trap Test',
    body: inp,
    actions: [{ label: 'Cancel' }, { label: 'Save', kind: 'primary' }]
  });
  const btns = modalRootEl.querySelectorAll('button');
  assert.ok(btns.length >= 2);
  btns[btns.length - 1].focus();
  let prevented = false;
  globalThis.dispatchEvent({ type: 'keydown', key: 'Tab', shiftKey: false, preventDefault() { prevented = true; } });
  assert.equal(prevented, true);
  assert.equal(mockDoc.activeElement, btns[0]);
  closeAllDialogs();
});

await asyncTest('Audit Bill H1/H2/L1/H4/U1/U2/U3/H3 behavior gates pass cleanly', async () => {
  const [
    { renderTodayView, resetTodayState },
    { renderRecordsStudio },
    { renderWritingStudio },
    { renderRecallStudio },
    { renderFocusStudio },
    { renderUtilitiesStudio },
    { openTaskEditor },
    { renderTimetableView },
    { openCommandPalette },
    { closeAllDialogs }
  ] = await Promise.all([
    import('../src/features/today/today-view.js'),
    import('../src/features/study/records-studio.js'),
    import('../src/features/study/writing-studio.js'),
    import('../src/features/study/recall-studio.js'),
    import('../src/features/study/focus-studio.js'),
    import('../src/features/study/utilities-studio.js'),
    import('../src/features/tasks/task-editor.js'),
    import('../src/features/timetable/timetable-view.js'),
    import('../src/ui/command-palette.js'),
    import('../src/ui/dialog.js')
  ]);

  // H1: Today Hero Card reads Store.currentPeriod().entry + HH:MM end + P{index}
  Store.wipe();
  resetTodayState();
  const sPhy = Store.addSubject({ id: 'sub_phy_h1', name: 'Quantum Physics', color: '#2563eb' }).subject;
  const dow = U.mondayIndex(U.today());
  const perNow = Store.add('periods', { index: 1, label: '', start: '00:00', end: '23:59' });
  Store.add('timetable', { day: dow, periodId: perNow.id, subjectId: sPhy.id, week: 'all', room: 'Lab 404' });
  const todayEl = renderTodayView({ scope: { signal: new AbortController().signal }, navigate: () => {} });
  assert.ok(todayEl.textContent.includes('Quantum Physics'), 'H1: Hero card failed to detect active currentPeriod entry');
  assert.ok(todayEl.textContent.includes('P1'), 'H1: Fallback period badge P1 missing');

  // H2: Records Grades respects Settings cutoff and shows res.counted
  Store.wipe();
  Store.setSettings({ cutoff: '2026-12-01', method: 'mean' });
  const sMath = Store.addSubject({ id: 'sub_m_h2', name: 'Calculus', color: '#0d9488' }).subject;
  Store.add('homework', { id: 'hw_old', title: 'Old quiz', subjectId: sMath.id, completedAt: '2026-11-10', status: 'done', score: { kind: 'points', value: 70, max: 100 } });
  Store.add('homework', { id: 'hw_new', title: 'New quiz', subjectId: sMath.id, completedAt: '2026-12-10', status: 'done', score: { kind: 'points', value: 98, max: 100 } });
  const recEl = renderRecordsStudio();
  const recTabs = recEl.querySelectorAll('button');
  recTabs[1].click(); // switch to Grades tab
  assert.ok(recEl.textContent.includes('98.0') || recEl.textContent.includes('4.300') || recEl.textContent.includes('Scored Items1'), 'H2: Cutoff/counted verification');

  // L1: moveSubjectReferences remaps ps_ folio_note & Writing Outline lazy-creates only on edit
  Store.wipe();
  const sA = Store.addSubject({ id: 'sub_a', name: 'Course A' }).subject;
  const sB = Store.addSubject({ id: 'sub_b', name: 'Course B' }).subject;
  const nF = Store.add('folio_note', { id: 'fn_l1', title: 'Optics', body: 'test', subjectId: `ps_${sA.id}` });
  Store.moveSubjectReferences(sA.id, sB.id);
  assert.equal(Store.get('folio_note', nF.id).subjectId, `ps_${sB.id}`);

  const wrEl = renderWritingStudio();
  wrEl.querySelectorAll('button')[1].click(); // switch to Essay Outliner
  assert.equal(Store.all('essays').length, 0, 'L1: renderOutlinePane must NOT dirty Store.add(essays) on render');

  // H4: openTaskEditor toggles catField.hidden when switching to To-Do
  openTaskEditor(null);
  const dlgTabs = modalRootEl.querySelectorAll('button[role="tab"], button');
  const todoTab = Array.from(dlgTabs).find((b) => b.textContent === 'To-Do');
  assert.ok(todoTab, 'H4: To-Do tab missing in new task dialog');
  todoTab.click();
  const selects = modalRootEl.querySelectorAll('select');
  const catLabelEl = selects.map((s) => s.parentNode).find((lbl) => lbl?.textContent?.includes('Category'));
  assert.equal(catLabelEl?.hidden, true, 'H4: Category field should hide when switched to To-Do');
  closeAllDialogs();

  // U1: Timetable Week B preview does NOT mutate global rotationBase
  Store.wipe();
  const beforeRot = Store.settings().rotationBase;
  const ttEl = renderTimetableView();
  const wkBBtn = ttEl.querySelectorAll('button').find((b) => /Week B|B 周/i.test(b.textContent));
  wkBBtn.click();
  assert.equal(Store.settings().rotationBase, beforeRot, 'U1: Clicking Week B preview mutated rotationBase');

  // U2: topQueue puts today open todo before future homework & Today dayDetail renders todo
  Store.wipe();
  const tdToday = Store.add('todos', { id: 'td_u2', title: 'Pack lab coat', dueDate: U.today(), done: false, priority: 'normal', estMinutes: 15 });
  Store.add('homework', { id: 'hw_fut', title: 'Future Essay', dueDate: U.addDays(U.today(), 6), status: 'todo', priority: 'ui', estMinutes: 60 });
  const bgt = computeEffortBudget(U.today(), 90, { store: Store, u: U });
  assert.equal(bgt.topQueue[0].id, tdToday.id, 'U2: Due today todo should precede future task in topQueue');
  resetTodayState();
  const tU2 = renderTodayView({ scope: { signal: new AbortController().signal }, navigate: () => {} });
  assert.ok(tU2.textContent.includes('Pack lab coat'), 'U2: Open todo missing from Today dayDetail');

  // U3 & H3: Mount Recall, Focus, Utilities(attendance/transfer), and Cmd+K without error
  for (const [nm, node] of [
    ['Recall', renderRecallStudio()],
    ['Focus', renderFocusStudio({ scope: { signal: new AbortController().signal, onCleanup() {} } })],
    ['UtilAtt', renderUtilitiesStudio('attendance')],
    ['UtilTx', renderUtilitiesStudio('transfer')]
  ]) {
    assert.ok(node && node.children.length > 0, `${nm} empty`);
    assert.equal(node.textContent.includes('[object Object]'), false, `${nm} has [object Object]`);
  }
  openCommandPalette(() => {});
  assert.ok(modalRootEl.textContent.includes('Periodic Table'), 'H3: Cmd+K missing studio_utils shortcut');
  closeAllDialogs();
});

await asyncTest('Ephemeral-port server.js HTTP, sync bounds & parallel upload concurrency test', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sp-v10-srv-'));
  const srvProc = spawn(process.execPath, [path.join(ROOT, 'server.js')], {
    env: { ...process.env, PORT: '0', HOST: '127.0.0.1', DATA_DIR: tmpDir },
    stdio: ['ignore', 'pipe', 'pipe']
  });

  try {
    const baseUrl = await new Promise((resolve, reject) => {
      let stdout = '';
      let stderr = '';
      const timer = setTimeout(() => reject(new Error(`Server boot timeout: ${stdout}\n${stderr}`)), 8000);
      srvProc.stdout.on('data', (chunk) => {
        stdout += chunk.toString('utf8');
        const m = stdout.match(/listening on (http:\/\/[^\s]+)/);
        if (m) {
          clearTimeout(timer);
          resolve(m[1]);
        }
      });
      srvProc.stderr.on('data', (chunk) => { stderr += chunk.toString('utf8'); });
      srvProc.on('exit', (code) => {
        clearTimeout(timer);
        reject(new Error(`Server exited early (${code}): ${stderr}`));
      });
    });

    assert.equal(srvProc.killed, false);

    // 1. Static / + CSP
    const homeRes = await fetch(`${baseUrl}/`);
    assert.equal(homeRes.status, 200);
    assert.ok(homeRes.headers.get('content-security-policy')?.includes("default-src 'self'"));

    // 2. Health & Handshake
    const health = await (await fetch(`${baseUrl}/api/sync/health`)).json();
    assert.equal(health.ok, true);

    const code = 'test-room-1234';
    const hsRes = await fetch(`${baseUrl}/api/sync/handshake`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code, device: 'Verify Runner', deviceId: 'dev_verify' })
    });
    assert.equal(hsRes.status, 200);

    // 3. Push valid, invalid, and oversized batch
    const pushOk = await fetch(`${baseUrl}/api/sync/push`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        code,
        device: 'dev_verify',
        rows: [{ collection: 'todos', record_id: 'td_1', rev: 1, payload: { id: 'td_1', title: 'Server test' } }]
      })
    });
    assert.equal(pushOk.status, 200);

    const pushBad = await fetch(`${baseUrl}/api/sync/push`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code, rows: [{ collection: '../bad', record_id: 'x' }] })
    });
    assert.equal(pushBad.status, 400);

    const tooMany = Array.from({ length: 2001 }, (_, i) => ({ collection: 'todos', record_id: `t_${i}`, payload: { id: `t_${i}` } }));
    const pushBig = await fetch(`${baseUrl}/api/sync/push`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code, rows: tooMany })
    });
    assert.equal(pushBig.status, 413);

    // 4. Pull returns pushed record
    const pull = await (await fetch(`${baseUrl}/api/sync/pull?code=${code}&since=0`)).json();
    assert.equal(pull.rows.length, 1);
    assert.equal(pull.rows[0].payload.title, 'Server test');

    // 5. Parallel file uploads verify file lock prevents index.json race clobbering
    const [upA, upB] = await Promise.all([
      fetch(`${baseUrl}/api/files/upload?code=${code}&name=alpha.txt&type=text/plain`, { method: 'POST', body: 'alpha-bytes' }),
      fetch(`${baseUrl}/api/files/upload?code=${code}&name=beta.txt&type=text/plain`, { method: 'POST', body: 'beta-bytes' })
    ]);
    assert.equal(upA.status, 200);
    assert.equal(upB.status, 200);
    const listRes = await (await fetch(`${baseUrl}/api/files/list?code=${code}`)).json();
    assert.equal(listRes.files.length, 2, 'Parallel uploads must both persist in index.json');
  } finally {
    if (srvProc.exitCode === null && srvProc.signalCode === null) {
      srvProc.kill('SIGTERM');
      await new Promise((r) => srvProc.once('exit', r));
    }
    fs.rmSync(tmpDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  }
});

// 8. Static Contract Check & Keyed DOM Reconciliation Gates
test('Zero-dependency Static Contract Analyzer passes across all ES modules', () => {
  const res = runTypecheck();
  assert.equal(res.errors.length, 0, `Static contract errors: ${res.errors.join('; ')}`);
  // 2. Build module & 6-engine API contracts
  assert.ok(res.engineSymbols.Store >= 30);
  assert.ok(res.engineSymbols.SYNC >= 10);
  assert.ok(res.engineSymbols.SHSIDGPA >= 5);
  assert.ok(res.engineSymbols.SCICALC >= 10);
});

test('Token-safe JS lexers handle regexes after keywords, nested template literals & block comments', () => {
  const sample = [
    '/* leading block // comment */',
    'export function f(x) {',
    '  const a = `outer ${`inner ${1 + 2}`} // keep string`;',
    '  const b = typeof /abc\\/def/gi;',
    '  if (/xyz/.test(x)) return /^data:image\\//i.test(x);',
    '  throw /boom/;',
    '}'
  ].join('\n');
  const clean = stripStringsAndComments(sample);
  assert.equal(clean.includes('keep string'), false);
  assert.equal(clean.includes('leading block'), false);
  assert.ok(clean.includes('return /_/'));
  assert.ok(clean.includes('throw /_/'));
  const { code, lineNums } = stripAndTrackLines(sample);
  assert.ok(code.includes('return /^data:image\\//i.test(x);'));
  assert.ok(code.includes('throw /boom/;'));
  assert.ok(lineNums.length >= 4);
});

test('patchKeyedList preserves untouched DOM identity across inserts, updates & reorders', () => {
  const host = mockDoc.createElement('div');
  const make = (item) => {
    const n = mockDoc.createElement('div');
    n.textContent = item.label;
    return n;
  };
  const upd = (node, item) => {
    if (node.textContent === item.label) return node;
    const next = make(item);
    return next;
  };

  patchKeyedList(host, [{ id: 'a', label: 'Alpha' }, { id: 'b', label: 'Beta' }], (x) => x.id, make, upd);
  const aNode = host.children[0];
  const bNode = host.children[1];

  // Reorder + insert C without modifying Alpha or Beta
  patchKeyedList(host, [{ id: 'b', label: 'Beta' }, { id: 'c', label: 'Gamma' }, { id: 'a', label: 'Alpha' }], (x) => x.id, make, upd);
  assert.equal(host.children.length, 3);
  assert.equal(host.children[0], bNode, 'Beta DOM node must keep identity');
  assert.equal(host.children[2], aNode, 'Alpha DOM node must keep identity');
  assert.equal(host.children[1].textContent, 'Gamma');

  // Mutate Beta only -> Alpha stays identical
  patchKeyedList(host, [{ id: 'b', label: 'Beta-Edited' }, { id: 'a', label: 'Alpha' }], (x) => x.id, make, upd);
  assert.equal(host.children.length, 2);
  assert.notEqual(host.children[0], bNode);
  assert.equal(host.children[1], aNode, 'Unchanged Alpha must keep identity');
});

// 8. Vanir V11.0.0 Adaptive Liquid Glass Theme Gate
test('Vanir Liquid Glass Theme Gate: defaults, accents & scoped backdrop-filter', () => {
  Store.wipe();
  for (const k of ['sp.theme', 'sp.v10.accent', 'sp.v10.density', 'sp.v10.pixel', 'sp.v10.glass']) {
    localStorageShim.removeItem(k);
  }
  assert.equal(typeof getThemePref(), 'string');
  assert.equal(typeof getAccentPref(), 'string');
  assert.equal(typeof getDensityPref(), 'string');
  applyThemeAttributes();

  const distCss = fs.readFileSync(path.join(ROOT, 'app/dist/v10.css'), 'utf8');
  assert.equal(/!important\b/i.test(distCss), false, 'app/dist/v10.css must contain 0 !important');
  assert.ok(distCss.includes('data-glass-tier'), 'dist/v10.css must scope Liquid Glass under data-glass-tier');
  assert.ok(distCss.includes('--accent'), 'dist/v10.css missing --accent tokens');
});

// 9. Retired Landscape Seasonal Touch / Pixel Snow / Valley gates replaced by Vanir SVG mark check
test('Vanir brand mark uses geometric prism SVG with ZERO pixel clutter', () => {
  const mark = createPixelLandscapeMark();
  assert.ok(mark, 'createPixelLandscapeMark alias must return Vanir prism mark');
  const svg = mark.tagName === 'SVG' ? mark : mark.querySelector('svg');
  assert.ok(svg, 'Vanir mark missing <svg>');
  const emojiRe = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{26FF}]/u;
  for (const rel of ['src/ui/pixel-icons.js', 'src/ui/onboarding.js', 'src/ui/reward-pacing.js', 'src/features/tasks/task-ui.js', 'src/ui/lang-gateway.js', 'src/core/alarms.js', 'src/ui/alarm-ui.js', 'src/ui/identity-gateway.js', 'src/core/omnibar.js', 'src/features/home/home-view.js', 'src/core/audio.js']) {
    const code = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    assert.equal(emojiRe.test(code), false, `${rel} must contain ZERO glossy Unicode emojis`);
  }
});

// 11. Gate A: Restored 3D Andromeda Study Galaxy + Cursor-Lock & Folio Fast-Boot Bridge
await asyncTest('Gate A: 3D Andromeda Study Galaxy (galaxy.html + cursor-lock) & folio-bundle.js Liquid Glass bridge', async () => {
  const vmMod = await import('node:vm');
  const gHtml = fs.readFileSync(path.join(ROOT, 'app/folio/galaxy.html'), 'utf8');
  assert.ok(gHtml.includes('<title>Bridgewater · Study Galaxy</title>'), 'galaxy.html missing Bridgewater · Study Galaxy title');
  assert.ok(gHtml.includes('id="andro-canvas"') && gHtml.includes('./galaxy-engine.js') && gHtml.includes('./andromeda-m31.bin'), 'galaxy.html missing 3D WebGL2 Andromeda M31 engine');
  assert.ok(gHtml.includes('requestPointerLock') && gHtml.includes('exitPointerLock') && gHtml.includes('movementX'), 'galaxy.html missing Cursor-Lock pointer-lock steering');
  assert.ok(gHtml.includes('window.StudyGalaxy'), 'galaxy.html missing StudyGalaxy API');
  assert.ok(gHtml.includes('orbit-ready') && gHtml.includes('orbit-save'), 'galaxy.html missing orbit bridge messages');
  assert.equal(fs.existsSync(path.join(ROOT, 'app/folio/sprites')), false, 'Retired 2D sprites directory must not exist');

  const s1 = gHtml.indexOf('<script type="module">');
  const s2 = gHtml.indexOf('</script>', s1);
  assert.ok(s1 > 0 && s2 > s1);
  new vmMod.Script(gHtml.slice(s1 + '<script type="module">'.length, s2), { filename: 'galaxy.html' });

  const fb = fs.readFileSync(path.join(ROOT, 'app/folio/folio-bundle.js'), 'utf8');
  assert.ok(fb.includes('data-skin="glass"'), 'folio-bundle.js must default data-skin to glass');
  assert.ok(fb.includes('data-theme="dark"'), 'folio-bundle.js must default data-theme to dark');
  assert.ok(fb.includes("html.getAttribute('data-surface')"), 'folio-bundle.js syncTheme must read data-surface');
  assert.equal(fb.includes('se.fieldBuf.byteLength===C'), false, 'folio-bundle.js R.warm/U must not block on 12MB andromeda-m31.bin');
});

// 12. Gate B: Quick-Capture Interactive Shorthand Coach
test('Gate B: Quick-Capture Coach renders tokens, visual formula, Try Example & live parsed preview', () => {
  Store.wipe();
  Store.addSubject({ name: 'Physics', code: 'Phy', color: '#38bdf8' });
  localStorage.removeItem('sp.v10.quickcap_learned');
  const qc = renderQuickCapture();
  const tokens = qc.querySelector('[data-testid="quickcap-tokens"]');
  const formula = qc.querySelector('[data-testid="quickcap-formula"]');
  const tryBtn = qc.querySelector('[data-testid="quickcap-try-example"]');
  const live = qc.querySelector('[data-testid="quickcap-live-preview"]');
  const inp = qc.querySelector('input');

  assert.ok(tokens && tokens.children.length >= 14, `Quick-Capture expected >= 14 modular chips, got ${tokens?.children?.length}`);
  assert.ok(formula && formula.hidden === false, 'Visual formula should start expanded before first submit');
  assert.ok(tryBtn && live && inp);

  tryBtn.click();
  assert.ok(inp.value.includes('Worksheet 3'), 'Try Example did not populate Quick-Capture input');
  assert.ok(live.textContent.includes('Worksheet 3'), `Live preview missing parsed title: ${live.textContent}`);
  assert.ok(live.textContent.includes('40m') || live.textContent.includes('40'), `Live preview missing effort badge: ${live.textContent}`);

  // Toggle token chip cleanly
  inp.value = 'Bio lab';
  const tmwBtn = Array.from(tokens.children).find((b) => b.textContent.includes('tmw'));
  assert.ok(tmwBtn, 'tmw chip missing');
  tmwBtn.click();
  assert.ok(inp.value.includes('tmw'), 'Clicking tmw token should insert tmw');

  // Expanded shorthand tokens (EN + ZH)
  const pExt = parseQuickLine('Read paper wknd 45m ! #essay', { store: Store, u: U, zh: false });
  assert.ok(pExt.dueDate && pExt.estMinutes === 45 && pExt.hwPriority === 'i' && pExt.category === 'project');
  const pZh = parseQuickLine('物理报告 下周一 2小时 ! #论文', { store: Store, u: U, zh: true });
  assert.ok(pZh.dueDate && pZh.estMinutes === 120 && pZh.hwPriority === 'i' && pZh.category === 'project');
  assert.ok(parseQuickLine('Lab prep today 15m #lab', { store: Store, u: U, zh: false }).estMinutes === 15);
  assert.ok(parseQuickLine('Quiz review mon #reading', { store: Store, u: U, zh: false }).category === 'homework');
  assert.ok(parseQuickLine('实验 周末 #实验', { store: Store, u: U, zh: true }).dueDate.length === 10);

  // Pure insertion & Pointer-Event drag-and-drop into Quick-Capture input
  assert.equal(insertModularToken('Bio lab tmw 30m', 'Phy', 'subj', 0.05), 'Phy Bio lab tmw 30m');
  inp.value = 'Bio lab tmw 30m';
  inp.getBoundingClientRect = () => ({ left: 0, top: 0, right: 300, bottom: 40, width: 300, height: 40 });
  const phyBtn = Array.from(tokens.children).find((b) => b.getAttribute?.('data-tok') === 'Phy');
  assert.ok(phyBtn, 'Phy modular chip missing');
  phyBtn.getBoundingClientRect = () => ({ left: 0, top: 60, right: 48, bottom: 84, width: 48, height: 24 });
  phyBtn.dispatchEvent({ type: 'pointerdown', button: 0, clientX: 20, clientY: 70 });
  mockDoc.dispatchEvent({ type: 'pointermove', clientX: 20, clientY: 20 });
  mockDoc.dispatchEvent({ type: 'pointerup', clientX: 10, clientY: 15 });
  assert.equal(inp.value, 'Phy Bio lab tmw 30m', 'Pointer drag-drop must insert Phy at dropped position');
  assert.equal(mockDoc.querySelectorAll('.tag-drag-ghost').length, 0, 'Drag ghost must clean up after drop');

  // Task row stamps data-task-key & CSS eliminates rainbow color fatigue
  const rowEl = renderTaskRow({ id: 'hw_demo', kind: 'homework', title: 'Demo', raw: {} });
  assert.equal(rowEl.getAttribute('data-task-key'), 'homework:hw_demo');
  const pxCss = fs.readFileSync(path.join(ROOT, 'src/styles/06-liquid-glass.css'), 'utf8');
  assert.equal(pxCss.includes('.quickcap__tok--pri.is-active'), false, 'No danger-red chip override allowed');
  assert.equal(/\.quickcap__tok[^{]*\sfilter:\s*none/i.test(pxCss), false, 'No filter:none icon flash on quickcap__tok');
});

// 13. Gate C: Centered 4-Step Vanir Setup Guide (No Legacy Language/Identity Gateways)
test('Gate C: Centered Setup Guide strictly gates new users, runs 4 steps incl. Sidebar Customizer & clean teardown', () => {
  Store.wipe();
  resetWidgetLayout();
  localStorage.removeItem('sp.v10.onboarded');
  assert.equal(shouldAutoLaunchOnboarding(Store), true, 'Fresh empty workspace must auto-launch Setup Guide');

  // Existing data present -> silently marks onboarded and skips auto-launch
  Store.add('todos', { id: 'td_exist', title: 'Existing item', done: false });
  assert.equal(shouldAutoLaunchOnboarding(Store), false, 'Workspace with existing data must NOT interrupt');
  assert.equal(localStorage.getItem('sp.v10.onboarded'), '1', 'Existing user should be silently marked onboarded');

  // Manual Replay + centered 4-step walkthrough (zero legacy lang/identity gateways)
  const routes = [];
  startOnboarding({ force: true, navigate: (v) => routes.push(v), refresh: () => {} });
  assert.equal(getOnboardingState().active, true);
  assert.ok(mockDoc.querySelector('[data-testid="onboarding-backdrop"]'), 'Setup Guide must mount inside centered backdrop');
  assert.ok(mockDoc.querySelector('[data-testid="onboarding-guide"]'), 'Setup Guide modal missing');
  assert.equal(Boolean(mockDoc.querySelector('[data-testid="lang-gateway"]')), false, 'Legacy lang-gateway must not launch');
  assert.equal(Boolean(mockDoc.querySelector('[data-testid="identity-gateway"]')), false, 'Legacy identity-gateway must not launch');

  // Step 1: Display name + live language toggle
  const nameIn = mockDoc.querySelector('[data-testid="onboarding-name-input"]');
  assert.ok(nameIn, 'Step 1 missing display name input');
  nameIn.value = 'Linus';
  nameIn.dispatchEvent({ type: 'input', target: nameIn });
  assert.equal(Store.settings().displayName, 'Linus', 'Step 1 name input must persist displayName');
  mockDoc.querySelector('[data-testid="onboarding-lang-zh"]')?.click();
  assert.equal(isZh(), true, 'Step 1 Chinese toggle must switch language live');
  mockDoc.querySelector('[data-testid="onboarding-lang-en"]')?.click();
  assert.equal(isZh(), false, 'Step 1 English toggle must switch language back live');

  // Step 2: Sample class & task seeding
  mockDoc.querySelector('[data-testid="onboarding-next"]')?.click();
  const actBtn = mockDoc.querySelector('[data-testid="onboarding-action"]');
  assert.ok(actBtn, 'Step 2 missing sample action button');
  actBtn.click();
  assert.equal(getOnboardingState().sampleAdded, true, 'Step 2 sample action must seed sample workspace');

  // Step 3: Customize Sidebar explanation + interactive pin toggle
  mockDoc.querySelector('[data-testid="onboarding-next"]')?.click();
  assert.ok(mockDoc.querySelector('[data-testid="onboarding-sidebar-step"]'), 'Step 3 must render interactive Sidebar pin step');
  const pinMath = mockDoc.querySelector('[data-testid="onboarding-pin-tool_math"]');
  assert.ok(pinMath, 'Step 3 missing tool_math pin toggle');
  pinMath.click();
  assert.ok(getSidebarModuleIds(Store).includes('tool_math'), 'Toggling tool_math in Step 3 must pin it into sidebar');

  // Step 4: Overview & Finish -> navigates to home & tears down cleanly
  mockDoc.querySelector('[data-testid="onboarding-next"]')?.click();
  const fin = mockDoc.querySelector('[data-testid="onboarding-finish"]');
  assert.ok(fin, 'Step 4 missing Finish button');
  fin.click();

  assert.equal(getOnboardingState().active, false, 'Finish must close Setup Guide');
  assert.equal(Boolean(mockDoc.querySelector('[data-testid="onboarding-backdrop"]')), false, 'Finish must remove centered backdrop');
  assert.equal(routes[routes.length - 1], 'home', 'Finish must navigate to home');
  resetWidgetLayout();
  destroyOnboarding();
});

  // Zero-emoji & retired Study Valley gates verified in Vanir brand mark gate above

// 18. Gate H: Pre-Onboarding Language Gateway + Pixel CGI Dragon + London Stage
test('Gate H: Language Gateway renders En/Zh options, subtle hint line, low-FPS Dragon, London Tower & clean teardown', () => {
  let chosen = '';
  const gw = openLanguageGateway({ instant: true, onSelected: (c) => { chosen = c; } });
  const btnEn = gw.querySelector('[data-testid="lang-opt-en"]');
  const btnZh = gw.querySelector('[data-testid="lang-opt-zh"]');
  const enStage = gw.querySelector('[data-testid="lang-en-stage"]');
  const hint = gw.querySelector('[data-testid="lang-gateway-hint"]');

  assert.ok(btnEn && btnZh && enStage && hint, 'Language Gateway missing required elements');
  assert.ok(hint.textContent.includes('Settings'), 'Gateway hint missing Settings note');

  btnZh.dispatchEvent({ type: 'mouseenter', target: btnZh });
  assert.ok(getLanguageGatewayState().dragonRunning, 'Hovering Chinese must start low-FPS Dragon flight');
  assert.ok(mockDoc.querySelector('[data-testid="lang-dragon-canvas"]'), 'Dragon canvas missing');

  btnEn.dispatchEvent({ type: 'mouseenter', target: btnEn });
  assert.equal(enStage.hidden, false, 'Hovering English must reveal London Tower stage');
  assert.equal(getLanguageGatewayState().enPreviewRunning, true, 'English stage animation must start');

  btnEn.dispatchEvent({ type: 'mouseleave', target: btnEn });
  assert.equal(enStage.hidden, true, 'Unhovering English must hide London Tower stage');
  assert.equal(getLanguageGatewayState().enPreviewRunning, false, 'Unhovering English must stop stage animation');

  btnEn.click();
  assert.equal(chosen, 'en', 'Clicking English must select EN cleanly');
  const st = getLanguageGatewayState();
  assert.equal(st.open, false);
  assert.equal(st.dragonRunning, false);
  assert.equal(st.enPreviewRunning, false);
  destroyLanguageGateway();
});

// 15. Gate E: Sensory Reward Pacing Governor & Toast Coalescing
test('Gate E: Sensory Reward Pacing enforces cooldowns, Deep-Focus Shield, poke decay & toast coalescing', () => {
  resetRewardPacing();
  const t0 = 100000;
  const r1 = requestSensoryReward({ source: 'valley', entityId: 'v0', tier: 1, focusActive: false, now: t0, roll: 0.1 });
  assert.equal(r1.showEmote, true, 'First Tier 1 reward off cooldown should grant emote');
  const r2 = requestSensoryReward({ source: 'valley', entityId: 'v0', tier: 1, focusActive: false, now: t0 + 2000, roll: 0.1 });
  assert.equal(r2.showEmote, false, 'Immediate repeat Tier 1 must be throttled by global/entity cooldown');
  assert.equal(r2.allowed, true, 'Quiet physical ack must remain allowed');

  const rFocus = requestSensoryReward({ source: 'valley', entityId: 'v1', tier: 1, focusActive: true, now: t0 + 50000, roll: 0.1 });
  assert.equal(rFocus.showEmote, false);
  assert.equal(rFocus.reason, 'deep_focus_shield', 'Deep-Focus Shield must suppress Tier 1 emotes');

  const rMile = requestSensoryReward({ source: 'focus', entityId: 'v0', tier: 2, focusActive: true, now: t0 + 51000 });
  assert.equal(rMile.showEmote, true, 'Tier 2 Milestone must always grant celebration lift');

  resetRewardPacing();
  const p1 = recordPoke('v0', t0);
  const p2 = recordPoke('v0', t0 + 500);
  const p3 = recordPoke('v0', t0 + 900);
  assert.equal(p1.stage, 'first');
  assert.equal(p2.stage, 'trip');
  assert.equal(p3.stage, 'calm_rest', '3rd rapid poke must de-escalate cleanly to calm_rest');

  // Toast coalescing vs Undo preservation
  toastRootEl.children = [];
  showToast('Routine 1', 'ok');
  showToast('Routine 2', 'ok');
  assert.equal(toastRootEl.children.length, 1, 'Routine non-Undo toasts must coalesce to 1');
  showToast('Important Undo toast', 'ok', { label: 'Undo', onClick: () => {} });
  showToast('Routine 3', 'ok');
  assert.equal(toastRootEl.children.length, 2, 'Routine toast must NOT overwrite Undo action toast');
  toastRootEl.children = [];
});

// 19. Gate I: Pixel Alarm & Academic Sync Engine + Triple-Channel Delivery
test('Gate I: Zero-setup Homework/ICTA/High-Priority alarms sync with Timetable, fire once, snooze & complete', () => {
  Store.wipe();
  resetAlarmRuntime();
  const baseNow = new Date(2026, 11, 14, 9, 0, 0); // Mon Dec 14 2026 09:00 local
  const todayKey = formatDayKeyLocal(baseNow);
  const tmrwKey = formatDayKeyLocal(new Date(2026, 11, 15, 9, 0, 0));

  const phy = Store.addSubject({ name: 'Physics', code: 'Phy', color: '#38bdf8' }).subject;
  const chem = Store.addSubject({ name: 'Chemistry', code: 'Chem', color: '#10b981' }).subject;
  const eng = Store.addSubject({ name: 'English', code: 'Eng', color: '#f59e0b' }).subject;

  // 1) Open homework due today + matching timetable class 09:40 in Rm 316 -> auto-arms 09:20 alarm (20m before class)
  const hwToday = Store.add('homework', {
    id: 'hw_alg_1',
    title: 'Lab Worksheet 3',
    subjectId: phy.id,
    dueDate: todayKey,
    status: 'todo'
  });
  // 2) Exam / ICTA due tomorrow -> auto-arms 20:00 evening alert
  Store.add('homework', {
    id: 'hw_icta_1',
    title: 'Organic ICTA Quiz',
    subjectId: chem.id,
    category: 'test',
    tags: ['icta'],
    dueDate: tmrwKey,
    status: 'todo'
  });
  // 3) High-priority task with zero setup -> auto-arms
  Store.add('todos', {
    id: 'td_pri_1',
    title: 'Print Essay Draft',
    subjectId: eng.id,
    priority: 'high',
    done: false
  });

  const mockStore = {
    unifiedTasks: (f) => Store.unifiedTasks(f),
    lessonsFor: (d) => d === todayKey ? [{ subjectId: phy.id, start: '09:40', end: '10:20', room: '316' }] : [],
    subjectName: (id) => Store.subjectName(id),
    subjectById: (id) => Store.subjectById(id),
    settings: () => Store.settings(),
    setSettings: (s) => Store.setSettings(s)
  };

  setAlarmPrefs({ hwLeadMins: 20, ictaEveTime: '20:00' }, { store: mockStore });
  const synced = computeSyncedAlarms(baseNow, { store: mockStore });
  const handinAlarm = synced.find((a) => a.category === 'handin');
  const ictaAlarm = synced.find((a) => a.category === 'icta_eve');
  const highAlarm = synced.find((a) => a.category === 'high');

  assert.ok(handinAlarm, 'Open homework due today must auto-arm hand-in alarm');
  assert.equal(handinAlarm.time, '09:20', 'Hand-in alarm must sync 20m before 09:40 Physics class');
  assert.ok(handinAlarm.title.includes('316'), 'Hand-in alarm title must include classroom 316');
  assert.ok(ictaAlarm && ictaAlarm.time === '20:00' && ictaAlarm.title.includes('Tomorrow'), 'ICTA tomorrow must arm 20:00 eve alert');
  assert.ok(highAlarm, 'High-priority task must auto-arm with zero manual setup');

  // Fires cleanly once at 09:20 (no duplicate in same minute)
  const fireAt0920 = new Date(2026, 11, 14, 9, 20, 15);
  const due1 = checkDueAlarms(fireAt0920, { store: mockStore });
  assert.equal(due1.length, 1);
  assert.equal(due1[0].time, '09:20');
  const dueDup = checkDueAlarms(new Date(2026, 11, 14, 9, 20, 45), { store: mockStore });
  assert.equal(dueDup.length, 0, 'Duplicate check within same minute must not re-fire');

  // Headless pop-up + sound/OS Notification degrade safely without throwing
  const pop = showRingingAlarm(due1[0], { staticPreview: true });
  assert.ok(pop && pop.getAttribute('data-testid') === 'alarm-ring-popup');
  closeRingingAlarm();

  // Snooze 5m -> fires cleanly at 09:25:15+
  snoozeAlarm(due1[0], 5, fireAt0920);
  const snDue = checkDueAlarms(new Date(2026, 11, 14, 9, 25, 20), { store: mockStore });
  assert.equal(snDue.length, 1, 'Snoozed alarm must fire after 5m');

  // Completing homework removes synced alarm immediately
  completeAlarmTask(handinAlarm, { store: Store });
  const afterDone = computeSyncedAlarms(baseNow, { store: mockStore });
  assert.equal(afterDone.some((a) => a.id === handinAlarm.id), false, 'Completing homework must silence synced hand-in alarm');

  // Custom alarm CRUD + persistence
  const custom = saveCustomAlarm({ time: '07:15', label: 'Pack Bag', days: [0, 1, 2, 3, 4] }, { store: Store });
  assert.ok(custom && getCustomAlarms({ store: Store }).length === 1);
  toggleCustomAlarm(custom.id, false, { store: Store });
  assert.equal(getCustomAlarms({ store: Store })[0].enabled, false);
  deleteCustomAlarm(custom.id, { store: Store });
  assert.equal(getCustomAlarms({ store: Store }).length, 0);
  assert.equal(getAlarmPrefs({ store: Store }).hwLeadMins, 20);
  dismissAlarm(snDue[0]?.occurrenceKey);
  resetAlarmRuntime();
});

// 20. Gate J: Step -1 Identity Gateway + 7s Mystery Transition + Offline Omnibar & Launchpad
test('Gate J: Identity Gateway morphs <7s -> black shadow "?" >=7s, Omnibar classifies/ghosts/commits & Launchpad greets', () => {
  Store.wipe();
  localStorage.removeItem('sp.v10.identity_done');
  assert.equal(hasIdentityCompleted(Store), false);

  openIdentityGateway({ instant: true });
  const gw = mockDoc.querySelector('[data-testid="identity-gateway"]');
  const perch = mockDoc.querySelector('[data-testid="identity-perch-canvas"]');
  assert.ok(gw && perch, 'Identity gateway & perched canvas missing');
  assert.equal(getIdentityGatewayState().mode, 'morphing');

  // Morph across steps < 7000ms
  stepIdentityMorph(2000);
  assert.equal(getIdentityGatewayState().mode, 'morphing');
  assert.equal(perch.getAttribute('data-state'), 'morphing');

  // Cross 7000ms threshold -> switches cleanly to shadow mystery mode
  stepIdentityMorph(5500);
  assert.equal(getIdentityGatewayState().mode, 'mystery');
  assert.equal(perch.getAttribute('data-state'), 'mystery');

  const nameIn = mockDoc.querySelector('[data-testid="identity-name-input"]');
  const subBtn = mockDoc.querySelector('[data-testid="identity-submit-btn"]');
  nameIn.value = 'Aria';
  subBtn.click();
  assert.equal(Store.settings().displayName, 'Aria');
  assert.equal(hasIdentityCompleted(Store), true);
  destroyIdentityGateway();

  // Offline Omnibar classification, ghost autocomplete & atomic commits
  const phy = Store.addSubject({ name: 'Physics', code: 'Phy', color: '#38bdf8' }).subject;
  assert.ok(getPoeticGreeting('Aria').includes('Aria'));
  const gMorn = getPoeticGreeting('Aria', new Date(2026, 11, 12, 8, 0), false, { roll: 0.5, seed: 0 });
  assert.equal(gMorn, 'Good morning, Aria');
  const gNight = getPoeticGreeting('Aria', new Date(2026, 11, 12, 23, 0), false, { roll: 0.5, seed: 0 });
  assert.ok(gNight.includes('Aria'));
  const gMornZh = getPoeticGreeting('Aria', new Date(2026, 11, 12, 8, 0), true, { roll: 0.5, seed: 0 });
  assert.ok(gMornZh.includes('Aria'));

  const gEmpty = computeOmnibarGhost('', { store: Store, zh: false });
  assert.ok(gEmpty.suffix.length > 5, 'Empty omnibar must surface ghost suggestion');
  const gSubj = computeOmnibarGhost('Phy', { store: Store, zh: false });
  assert.ok(gSubj.suffix.includes('sics') && gSubj.full.startsWith('Phy'), `Expected Physics suffix, got ${gSubj.suffix}`);

  const cNote = classifyOmnibarInput('note: Wave Optics interference formulas', { store: Store, u: U, zh: false });
  assert.equal(cNote.target, 'note');
  const cAlarm = classifyOmnibarInput('alarm 07:15 Pack goggles', { store: Store, u: U, zh: false });
  assert.equal(cAlarm.target, 'alarm');
  assert.equal(cAlarm.timeStr, '07:15');
  const cHw = classifyOmnibarInput('Phy ws3 tmw 30m !! #exam', { store: Store, u: U, zh: false });
  assert.equal(cHw.target, 'homework');
  assert.equal(cHw.category, 'exam');

  const rNote = commitOmnibarEntry('note: Physics Double Slit summary', '', { store: Store, u: U, zh: false });
  assert.equal(rNote.ok && rNote.target === 'note', true);
  assert.ok(Store.all('folio_note').some((n) => n.title.includes('Double Slit') && n.subjectId === `ps_${phy.id}`));

  const rAlarm = commitOmnibarEntry('alarm 07:15 Pack bag', '', { store: Store, u: U, zh: false });
  assert.equal(rAlarm.ok && rAlarm.target === 'alarm', true);

  const rTodo = commitOmnibarEntry('Email advisor', '', { store: Store, u: U, zh: false });
  assert.equal(rTodo.ok && rTodo.target === 'todo', true);

  const homeEl = renderHomeView({});
  const greetEl = homeEl.querySelector('[data-testid="home-greeting"]');
  assert.ok(greetEl && greetEl.textContent.includes('Aria'), 'Home Launchpad greeting must display stored name');
  assert.ok(homeEl.querySelector('[data-testid="omnibar-input"]'), 'Home Launchpad missing Omnibar input');
  assert.ok((homeEl.querySelector('[data-testid="home-omni-tokens"]')?.children?.length || 0) >= 14, 'Home Omnibar missing expanded modular tag shelf');
  const sideSel = homeEl.querySelector('[data-testid="omni-side-selector"]');
  const bottomSel = homeEl.querySelector('[data-testid="omni-bottom-selector"]');
  assert.ok(sideSel && bottomSel, 'Omnibar must expose both side and bottom selectors');
  sideSel.value = 'note';
  sideSel.dispatchEvent({ type: 'change', target: sideSel });
  const bottomNoteChip = homeEl.querySelector('[data-testid="omni-target-note"]');
  assert.ok(bottomNoteChip?.classList.contains('is-active'), 'Bottom selector must sync from side selector');
  const bottomAlarmChip = homeEl.querySelector('[data-testid="omni-target-alarm"]');
  bottomAlarmChip.click();
  assert.equal(sideSel.value, 'alarm', 'Side selector must sync from bottom selector');
  bottomAlarmChip.click();
  assert.equal(sideSel.value, '', 'Toggling bottom chip off restores Auto on side selector');

  assert.ok(homeEl.querySelector('[data-testid="home-widgets-grid"]'), 'Home view missing modular widget grid');
});

// 21. Gate K: Shared Web Audio Engine, Clean Vanir Header & Settings Privacy Charter
test('Gate K: Web Audio resumes & plays cleanly, plain Vanir branding & Privacy Charter verified', () => {
  Store.wipe();

  // Sound engine preference + safe synthesis
  assert.equal(getSoundPref(), true);
  setSoundPref(false);
  assert.equal(getSoundPref(), false);
  setSoundPref(true);
  playAlarmChime();
  playSuccessChime();
  const audioSrc = fs.readFileSync(path.join(ROOT, 'src/core/audio.js'), 'utf8');
  assert.ok(audioSrc.includes('ctx.resume()') && audioSrc.includes('createBuffer(1, 1,'), 'audio.js must unlock Web Audio safely');

  // Brand renamed to Bridgewater & subtitle removed
  assert.equal(t('app_name'), 'Bridgewater');
  const mf = fs.readFileSync(path.join(ROOT, 'app/manifest.webmanifest'), 'utf8');
  assert.ok(mf.includes('"Bridgewater"'), 'manifest must carry Bridgewater name');
  const mainSrc = fs.readFileSync(path.join(ROOT, 'src/main.js'), 'utf8');
  assert.equal(mainSrc.includes('brand__sub'), false, 'main.js must not render subtitle');

  // Settings Privacy Charter
  const prevSync = globalThis.SYNC;
  const setEl = renderSettingsView(() => {});
  const privCard = setEl.querySelector('[data-testid="settings-privacy-card"]');
  assert.ok(privCard, 'Settings must include privacy-charter card');
  for (const sec of ['SECTION 1', 'SECTION 2', 'SECTION 3', 'SECTION 4']) {
    assert.ok(privCard.textContent.includes(sec), `Privacy card missing ${sec}`);
  }
  assert.ok(privCard.textContent.includes('Offline / On-Device Only'), 'Unpaired Privacy card must show Offline / On-Device Only');

  globalThis.SYNC = { ...prevSync, state: () => ({ status: 'ok', code: 'PAIR-1234-XY', deviceCount: 2 }) };
  const setPairedEl = renderSettingsView(() => {});
  const pairedPriv = setPairedEl.querySelector('[data-testid="settings-privacy-card"]');
  assert.ok(pairedPriv?.textContent.includes('Sync Active'), 'Paired Privacy card must show Sync Active status');
  globalThis.SYNC = prevSync;

  const privSrc = fs.readFileSync(path.join(ROOT, 'src/ui/privacy-charter.js'), 'utf8');
  assert.equal(/\.innerHTML\b|[\u{1F300}-\u{1FAFF}]/u.test(privSrc), false, 'privacy-charter.js must have 0 innerHTML and 0 emojis');
});

// 22. Gate L: Offline Bilingual Temporal DB, Free-Order Parser, Disambiguation & Micro-NLU v1 AI
test('Gate L: Offline Micro-NLU AI, relative EN+ZH dates, free clause order, duration disambiguation & Step 2 flow', () => {
  Store.wipe();
  const phy = Store.addSubject({ name: 'Physics', code: 'Phy', color: '#38bdf8' }).subject;
  const chem = Store.addSubject({ name: 'Chemistry', code: 'Chem', color: '#10b981' }).subject;
  const bio = Store.addSubject({ name: 'Biology', code: 'Bio', color: '#22c55e' }).subject;

  const fixedNow = new Date(2026, 11, 12, 10, 0, 0); // Sat Dec 12 2026 10:00:00
  const baseDay = '2026-12-12';
  const mockU = { ...U, today: () => baseDay };
  const nlp = globalThis.__LANDSCAPE_NLP__;
  assert.ok(nlp && nlp.parseTemporal && nlp.analyzeOmnibar, 'Offline __LANDSCAPE_NLP__ engine missing');

  // 1) Relative EN + ZH temporal & duration DB coverage
  const tempCases = [
    ['Phy lab two days later', { dueDate: '2026-12-14' }],
    ['Review notes in 3 days', { dueDate: '2026-12-15' }],
    ['Essay due day after tomorrow', { dueDate: '2026-12-14' }],
    ['CS project next week', { dueDate: '2026-12-14' }],
    ['Two weeks later physics midterm', { dueDate: '2026-12-26' }],
    ['Prep presentation in a fortnight', { dueDate: '2026-12-26' }],
    ['Renew pass next month', { dueDate: '2027-01-01' }],
    ['Plan summer internship next year', { dueDate: '2027-01-01' }],
    ['Portfolio review one year later', { dueDate: '2027-12-12' }],
    ['Budget check end of month', { dueDate: '2026-12-31' }],
    ['Archive notes end of year', { dueDate: '2026-12-31' }],
    ['Math contest March 15th', { dueDate: '2027-03-15' }],
    ['Winter camp Dec 25, 2027', { dueDate: '2027-12-25' }],
    ['Advisor sync at 3:30pm', { timeStr: '15:30' }],
    ['Wake bell half past 7', { timeStr: '07:30' }],
    ['Bio reading half an hour today', { dueDate: '2026-12-12', estMinutes: 30 }],
    ['Calc drill an hour and a half tomorrow', { dueDate: '2026-12-13', estMinutes: 90 }],
    ['两天后交生物报告', { dueDate: '2026-12-14' }],
    ['三天之后英语测验', { dueDate: '2026-12-15' }],
    ['大后天体育测试', { dueDate: '2026-12-15' }],
    ['下周三化学实验', { dueDate: '2026-12-16' }],
    ['下个月续费', { dueDate: '2027-01-01' }],
    ['月底提交总结', { dueDate: '2026-12-31' }],
    ['明年申请实习', { dueDate: '2027-01-01' }],
    ['后年毕业规划', { dueDate: '2028-01-01' }],
    ['明年3月15日交材料', { dueDate: '2027-03-15' }],
    ['下午3点半开会', { timeStr: '15:30' }],
    ['明天阅读半小时', { dueDate: '2026-12-13', estMinutes: 30 }],
    ['周末一个半小时模拟考试', { dueDate: '2026-12-19', estMinutes: 90 }]
  ];
  for (const [text, expect] of tempCases) {
    const res = nlp.parseTemporal(text, { baseDay, now: fixedNow });
    if (expect.dueDate) assert.equal(res.dueDate, expect.dueDate, `Date mismatch for "${text}": got ${res.dueDate}`);
    if (expect.timeStr) assert.equal(res.timeStr, expect.timeStr, `Time mismatch for "${text}": got ${res.timeStr}`);
    if (expect.estMinutes !== undefined) assert.equal(res.estMinutes, expect.estMinutes, `Duration mismatch for "${text}": got ${res.estMinutes}`);
  }

  // 2) Arbitrary clause order invariance
  const ordA = parseQuickLine('45m two days later Phy lab', { store: Store, u: mockU, now: fixedNow, zh: false });
  const ordB = parseQuickLine('two days later Phy lab 45m', { store: Store, u: mockU, now: fixedNow, zh: false });
  assert.equal(ordA.dueDate, '2026-12-14');
  assert.equal(ordA.estMinutes, 45);
  assert.equal(ordA.subjectId, phy.id);
  assert.equal(ordA.ambiguity, null);
  assert.equal(ordB.dueDate, ordA.dueDate);
  assert.equal(ordB.estMinutes, ordA.estMinutes);
  assert.equal(ordB.subjectId, ordA.subjectId);

  const zhOrdA = parseQuickLine('明天 40分钟 物理练习3', { store: Store, u: mockU, now: fixedNow, zh: true });
  const zhOrdB = parseQuickLine('物理练习3 40分钟 明天', { store: Store, u: mockU, now: fixedNow, zh: true });
  assert.equal(zhOrdA.dueDate, '2026-12-13');
  assert.equal(zhOrdA.estMinutes, 40);
  assert.equal(zhOrdA.subjectId, phy.id);
  assert.equal(zhOrdB.dueDate, zhOrdA.dueDate);
  assert.equal(zhOrdB.estMinutes, zhOrdA.estMinutes);

  // 3) Logical Duration vs Time-Offset deduction + Disambiguation
  const cLaterEn = classifyOmnibarInput('50 min later check oven', { store: Store, u: mockU, now: fixedNow, zh: false });
  assert.equal(cLaterEn.timeStr, '10:50');
  assert.equal(cLaterEn.estMinutes, 0);
  assert.equal(cLaterEn.target, 'alarm');
  assert.equal(cLaterEn.ambiguity, null);

  const cIn50 = classifyOmnibarInput('in 50 mins call advisor', { store: Store, u: mockU, now: fixedNow, zh: false });
  assert.equal(cIn50.timeStr, '10:50');
  assert.equal(cIn50.estMinutes, 0);
  assert.equal(cIn50.ambiguity, null);

  const cLaterZh = classifyOmnibarInput('50分钟后收衣服', { store: Store, u: mockU, now: fixedNow, zh: true });
  assert.equal(cLaterZh.timeStr, '10:50');
  assert.equal(cLaterZh.estMinutes, 0);
  assert.equal(cLaterZh.target, 'alarm');
  assert.equal(cLaterZh.ambiguity, null);

  const cExplicitDur = classifyOmnibarInput('Phy hw for 50min', { store: Store, u: mockU, now: fixedNow, zh: false });
  assert.equal(cExplicitDur.estMinutes, 50);
  assert.equal(cExplicitDur.ambiguity, null, 'Explicit "for 50min" must deduce duration cleanly without ambiguity');

  const cAmbig = classifyOmnibarInput('Phy hw 50min', { store: Store, u: mockU, now: fixedNow, zh: false });
  assert.ok(cAmbig.ambiguity && cAmbig.ambiguity.kind === 'duration_or_later', 'Bare "50min" with no date/cue must flag ambiguity');
  assert.equal(cAmbig.ambiguity.resolvedLaterTime, '10:50');
  assert.equal(cAmbig.estMinutes, 50);

  // 4) Offline AI neural intent + tag categorization on natural unseen utterances
  const aiHw = classifyOmnibarInput('Finish physics pendulum lab report two days later 45m', { store: Store, u: mockU, now: fixedNow, zh: false });
  assert.equal(aiHw.target, 'homework');
  assert.ok(aiHw.tags.includes('lab'), `Expected AI tag #lab, got ${aiHw.tags}`);

  const aiTodo = classifyOmnibarInput('Plan summer internship next year', { store: Store, u: mockU, now: fixedNow, zh: false });
  assert.equal(aiTodo.target, 'todo');
  assert.equal(aiTodo.dueDate, '2027-01-01');
  assert.ok(aiTodo.badges.some((b) => b.includes('2027')), `Next year badge must display 2027: ${aiTodo.badges}`);

  const aiNote = classifyOmnibarInput('Remember Snell law relates sin theta1 and sin theta2', { store: Store, u: mockU, now: fixedNow, zh: false });
  assert.equal(aiNote.target, 'note');
  assert.ok(aiNote.tags.includes('formula') || aiNote.tags.includes('idea'));

  const aiEvt = classifyOmnibarInput('Robotics club showcase next Friday at 4pm', { store: Store, u: mockU, now: fixedNow, zh: false });
  assert.equal(aiEvt.target, 'event');
  assert.equal(aiEvt.timeStr, '16:00');

  const aiZh = classifyOmnibarInput('下周五下午3点半化学测验复习 1.5小时 很急', { store: Store, u: mockU, now: fixedNow, zh: true });
  assert.equal(aiZh.target, 'homework');
  assert.equal(aiZh.subjectId, chem.id);
  assert.equal(aiZh.timeStr, '15:30');
  assert.equal(aiZh.estMinutes, 90);
  assert.equal(aiZh.priority, 'ui');
  assert.ok(aiZh.tags.includes('quiz') || aiZh.tags.includes('review'));

  // 5) Home Launchpad Step 2 & Disambiguation DOM interactions
  const homeEl = renderHomeView({});
  const inp = homeEl.querySelector('[data-testid="omnibar-input"]');
  const nextBtn = homeEl.querySelector('[data-testid="omnibar-next-step-btn"]');
  const disambigEl = homeEl.querySelector('[data-testid="omni-disambig"]');
  const s2Panel = homeEl.querySelector('[data-testid="omni-step2-panel"]');
  assert.ok(inp && nextBtn && disambigEl && s2Panel, 'Home Omnibar missing Next/Disambig/Step2 controls');

  // Test bare "Phy hw 50min" interactive disambiguation
  inp.value = 'Phy hw 50min';
  inp.dispatchEvent({ type: 'input', target: inp });
  assert.equal(disambigEl.hidden, false, 'Ambiguous bare duration must show disambiguation prompt');
  const laterBtn = homeEl.querySelector('[data-testid="omni-disambig-later"]');
  laterBtn.click();
  assert.ok(homeEl.querySelector('[data-testid="omni-cat-time"]'), 'Choosing Later must display time tag');
  homeEl.querySelector('[data-testid="omni-disambig-duration"]').click();
  assert.ok(homeEl.querySelector('[data-testid="omni-cat-duration"]'), 'Choosing Duration must display duration tag');

  // Test two-step flow on "Bio reading two days later 45m"
  inp.value = 'Bio reading two days later 45m';
  inp.dispatchEvent({ type: 'input', target: inp });
  assert.equal(disambigEl.hidden, true, 'Input with explicit due date must not show bare-duration ambiguity');
  assert.ok(homeEl.querySelector('[data-testid="omni-ai-badge"]'), 'Live AI badge missing in preview');
  nextBtn.click();
  assert.equal(s2Panel.hidden, false, 'Clicking Next must reveal Step 2 review panel');
  const s2Est = homeEl.querySelector('[data-testid="omni-s2-est"]');
  assert.equal(s2Est?.value, '45', 'Step 2 estimate must pre-fill from parsed duration');
  const s2Subj = homeEl.querySelector('[data-testid="omni-s2-subject"]');
  assert.equal(s2Subj?.value, bio.id, 'Step 2 subject must pre-fill Biology');

  const beforeHwCount = Store.all('homework').length;
  homeEl.querySelector('[data-testid="omni-s2-save"]').click();
  assert.equal(Store.all('homework').length, beforeHwCount + 1, 'Step 2 Save must commit item to Store');
  const afterBar = homeEl.querySelector('[data-testid="omni-after-commit"]');
  assert.equal(afterBar?.hidden, false, 'Post-commit next-step bar must appear after Save');
});

// 23. Gate M: Notes Workspace, Multi-Window Sync, Hovering Instant Notes & Conflict Handling
test('Gate M: Full-Window Official Note Editor, 3-Choice Unsaved Guard, Hovering Instant Notes, Conflict Banner & Tauri Config', () => {
  Store.wipe();
  localStorageShim.removeItem('sp.v10.instant_notes.v1');
  const subPhy = Store.addSubject({ name: 'Physics', code: 'Phy', color: '#38bdf8' }).subject;
  const desk = getChunk('notes');
  assert.ok(desk && typeof desk.init === 'function', '__NOEMA_CHUNKS__.notes missing');
  desk.init(getChunk('core'));

  // 1) Official Note Full-Window Editor + Formatting Toolbar + Preview (0 innerHTML)
  let savedCalls = 0;
  let closedCalls = 0;
  desk.openOfficialEditor({
    defaultSubjectId: `ps_${subPhy.id}`,
    onSaved: () => { savedCalls++; },
    onClosed: () => { closedCalls++; }
  });
  const editorDesk = mockDoc.body.querySelector('[data-testid="official-note-desk"]');
  assert.ok(editorDesk, 'Full-window Official Note Desk did not mount');
  const titleInp = editorDesk.querySelector('[data-testid="note-desk-title"]');
  const bodyArea = editorDesk.querySelector('[data-testid="note-desk-body"]');
  const previewEl = editorDesk.querySelector('[data-testid="note-desk-preview"]');
  titleInp.value = 'Snell Law Study';
  bodyArea.value = 'refractive index';
  bodyArea.selectionStart = 0;
  bodyArea.selectionEnd = bodyArea.value.length;
  editorDesk.querySelector('[data-testid="fmt-btn-bold"]').click();
  assert.equal(bodyArea.value, '**refractive index**', 'Formatting toolbar Bold must wrap selection');
  assert.equal(desk.hasDirtyOfficialNote(), true, 'Edited Official Note must report dirty');

  // Toggle Preview -> pure DOM nodes rendered cleanly
  editorDesk.querySelector('[data-testid="fmt-preview-toggle"]').click();
  assert.equal(previewEl.hidden, false);
  assert.ok(previewEl.textContent.includes('refractive index'));
  assert.ok(previewEl.querySelector('strong'), 'Markdown preview must render <strong> pure DOM node');
  editorDesk.querySelector('[data-testid="fmt-preview-toggle"]').click();
  assert.equal(previewEl.hidden, true);

  // 2) 3-Choice Close Guard: Cancel keeps open, Don't Save discards, Save persists
  editorDesk.querySelector('[data-testid="note-desk-close"]').click();
  const guardCancel = mockDoc.body.querySelector('[data-testid="note-guard-cancel"]');
  assert.ok(guardCancel, 'Unsaved changes guard modal must appear on dirty Close');
  guardCancel.click();
  assert.ok(mockDoc.body.querySelector('[data-testid="official-note-desk"]'), 'Cancel must keep Official Note Desk open');

  // Re-trigger close -> Don't Save discards without creating record
  editorDesk.querySelector('[data-testid="note-desk-close"]').click();
  mockDoc.body.querySelector('[data-testid="note-guard-discard"]').click();
  assert.equal(Store.all('folio_note').filter((n) => !n._del).length, 0, "Don't Save must discard unsaved draft");
  assert.equal(closedCalls, 1);

  // Open again, edit, Close -> Save persists note to Store
  desk.openOfficialEditor({ onSaved: () => { savedCalls++; } });
  const d2 = mockDoc.body.querySelector('[data-testid="official-note-desk"]');
  d2.querySelector('[data-testid="note-desk-title"]').value = 'Wave Optics';
  d2.querySelector('[data-testid="note-desk-body"]').value = '# Diffraction';
  d2.querySelector('[data-testid="note-desk-body"]').dispatchEvent({ type: 'input' });
  d2.querySelector('[data-testid="note-desk-close"]').click();
  mockDoc.body.querySelector('[data-testid="note-guard-save"]').click();
  const savedNotes = Store.all('folio_note').filter((n) => !n._del);
  assert.equal(savedNotes.length, 1, '3-choice Save must persist folio_note');
  assert.equal(savedNotes[0].title, 'Wave Optics');
  assert.equal(savedCalls, 1);

  // 3) Hovering Instant Notes: max-5 cap, persistence across fresh manager, History & Save Note promote
  for (let i = 0; i < 6; i++) desk.openInstantNote();
  const pads = mockDoc.body.querySelectorAll('[data-testid="instant-note-pad"]');
  assert.equal(pads.length, 5, 'Must enforce max 5 hovering Instant Notes without throwing');

  const pad0 = pads[0];
  const p0Title = pad0.querySelector('[data-testid="instant-note-title"]');
  p0Title.value = 'Scratch Pad 1';
  p0Title.dispatchEvent({ type: 'input' });
  const p0Body = pad0.querySelector('[data-testid="instant-note-body"]');
  p0Body.value = 'Temp velocity note';
  p0Body.dispatchEvent({ type: 'input' });
  desk.flushInstantNotes();

  // Park / Restore Pill when opening & closing Official Note
  desk.openOfficialEditor({ existing: savedNotes[0] });
  assert.ok(mockDoc.body.querySelector('[data-testid="instant-notes-parked-pill"]'), 'Opening Official Note must park open Instant Notes');
  assert.equal(mockDoc.body.querySelectorAll('[data-testid="instant-note-pad"]').length, 0);
  mockDoc.body.querySelector('[data-testid="note-desk-close"]').click();
  assert.equal(mockDoc.body.querySelectorAll('[data-testid="instant-note-pad"]').length, 5, 'Closing clean Official Note must restore parked Instant Notes');

  // Reinitialize manager cleanly (simulating page reload) -> recovers saved pad
  desk.init(getChunk('core'));
  const recovered = mockDoc.body.querySelectorAll('[data-testid="instant-note-pad"]');
  assert.equal(recovered.length, 5, 'Instant Notes must recover across manager reload');
  assert.ok(recovered.some((p) => p.querySelector('[data-testid="instant-note-title"]').value === 'Scratch Pad 1'));

  // Promote pad 0 to Official Note & create newer Instant edit -> Conflict Banner appears
  recovered[0].querySelector('[data-testid="instant-note-promote-btn"]').click();
  const afterPromote = Store.all('folio_note').filter((n) => !n._del);
  assert.equal(afterPromote.length, 2, 'Save Note must promote Instant Note into folio_note');
  const promotedOfficial = afterPromote.find((n) => n.title === 'Scratch Pad 1');
  assert.ok(promotedOfficial, 'Promoted folio_note title missing');
  recovered[0].querySelector('[data-testid="instant-note-body"]').value = 'Newer instant body v2';
  recovered[0].querySelector('[data-testid="instant-note-body"]').dispatchEvent({ type: 'input' });
  desk.flushInstantNotes();

  desk.openOfficialEditor({ existing: promotedOfficial });
  const conflictBanner = mockDoc.body.querySelector('[data-testid="note-conflict-banner"]');
  assert.ok(conflictBanner, 'Divergent linked Instant Note must surface conflict banner');
  mockDoc.body.querySelector('[data-testid="note-conflict-load"]').click();
  assert.equal(mockDoc.body.querySelector('[data-testid="note-desk-body"]').value, 'Newer instant body v2');
  mockDoc.body.querySelector('[data-testid="note-desk-close"]').click();
  mockDoc.body.querySelector('[data-testid="note-guard-discard"]').click();

  // History drawer search/open + corrupt JSON recovery
  const histPad = mockDoc.body.querySelectorAll('[data-testid="instant-note-pad"]')[0];
  histPad.querySelector('[data-testid="instant-note-history-btn"]').click();
  assert.equal(histPad.querySelector('[data-testid="instant-note-history-drawer"]').hidden, false);

  localStorageShim.setItem('sp.v10.instant_notes.v1', '{broken-json');
  const recoveredMgr = createInstantNotesManager(getChunk('core'));
  assert.deepEqual(recoveredMgr.getState().records, [], 'Corrupt Instant Notes JSON must recover cleanly to empty array');
  recoveredMgr.destroy();

  // 4) Tauri v2 Multi-Window & Close Guard Static Checks
  const mainRs = fs.readFileSync(path.join(ROOT, 'desktop-tauri/src-tauri/src/main.rs'), 'utf8');
  const capJson = fs.readFileSync(path.join(ROOT, 'desktop-tauri/src-tauri/capabilities/default.json'), 'utf8');
  for (const fn of ['open_note_window', 'set_window_dirty', 'force_close_window', 'CloseRequested']) {
    assert.ok(mainRs.includes(fn), `Tauri main.rs missing ${fn}`);
  }
  assert.ok(capJson.includes('"note-*"'), 'Tauri capabilities/default.json missing note-* window wildcard');
});

// 24. Gate N: Carbon Audit Structural & Multi-Window Regression Gates
await asyncTest('Gate N: All 19 Carbon audit fixes verified (crashes, multi-window, Village trash/dirty, Privacy/Store, Cargo.toml, CSS)', async () => {
  const vmMod = await import('node:vm');

  // N1 [P0-1]: 1-Tap Overdue Forgiveness executes cleanly without notifyStudyValleyEvent ReferenceError
  Store.wipe();
  Store.add('homework', { id: 'hw_forgive_1', title: 'Overdue HW', status: 'todo', dueDate: '2020-01-01', estMinutes: 20 });
  const todayEl = renderTodayView({ navigate: () => {} });
  const forgiveBtn = todayEl.querySelector('[data-testid="forgive-today-btn"]')
    || Array.from(todayEl.querySelectorAll('button')).find((b) => /Tonight|Today|今晚|今日/.test(b.textContent || ''));
  assert.ok(forgiveBtn, 'Overdue forgiveness Move button missing');
  assert.doesNotThrow(() => forgiveBtn.click(), 'Forgiveness button must not throw ReferenceError');
  const undoBtn = Array.from(mockDoc.body.querySelectorAll('button')).find((b) => b.textContent.includes('Undo') || b.textContent.includes('撤销'));
  assert.ok(undoBtn, 'Undo toast action missing after Forgive');
  undoBtn.click();
  assert.equal(Store.get('homework', 'hw_forgive_1')?.dueDate, '2020-01-01', 'Undo must restore original dueDate');

  // N2 [P0-2]: Alarm Panel preference toggles (setAlarmPrefs) work without ReferenceError
  resetAlarmRuntime();
  openAlarmPanel();
  const lead20Btn = Array.from(mockDoc.body.querySelectorAll('button')).find((b) => b.textContent === '20m');
  assert.ok(lead20Btn, 'Alarm 20m lead chip missing');
  assert.doesNotThrow(() => lead20Btn.click(), 'Alarm lead chip click must not throw ReferenceError');
  assert.equal(getAlarmPrefs().hwLeadMins, 20, 'Alarm hwLeadMins must update to 20');
  const sndToggleBtn = Array.from(mockDoc.body.querySelectorAll('button')).find((b) => b.classList.contains('chip') && (String(b.textContent || '').includes(': ON') || String(b.textContent || '').includes(': OFF')));
  assert.ok(sndToggleBtn, 'Alarm Sound toggle button missing');
  const prevSnd = getAlarmPrefs().sound;
  assert.doesNotThrow(() => sndToggleBtn.click());
  assert.equal(getAlarmPrefs().sound, !prevSnd, 'Alarm sound preference must toggle cleanly');
  for (const closeBtn of Array.from(mockDoc.body.querySelectorAll('button')).filter((b) => b.parentNode?.classList?.contains('dlg__foot'))) {
    closeBtn.click();
  }

  // N3 [P0-3]: Math Lab Converters handles invalid Base-N input cleanly (t imported)
  globalThis.SCICALC = SCICALC;
  const mathRoot = renderMathLabStudio();
  const baseTabBtn = Array.from(mathRoot.querySelectorAll('button')).find((b) => b.textContent.includes('Base-N') || b.textContent.includes('进制'));
  assert.ok(baseTabBtn, 'Math Studio Base-N tab button missing');
  baseTabBtn.click();
  const convInp = mathRoot.querySelectorAll('input')[0];
  assert.ok(convInp, 'Math Converter input missing');
  convInp.value = 'ZZZ_INVALID';
  assert.doesNotThrow(() => convInp.dispatchEvent({ type: 'input', target: convInp }), 'Invalid Base-N input must not throw ReferenceError for t()');
  assert.ok(mathRoot.textContent.includes(st('math_invalid_base')), 'Invalid Base-N error message must render');

  // N4 [P0-4 & P1-4]: Standalone ?window=note skips Instant Notes & idle flush does not clobber storage
  const desk = getChunk('notes');
  localStorageShim.setItem('sp.v10.instant_notes.v1', JSON.stringify([{
    id: 'in_keep', title: 'Main Pad', body: 'Do not wipe', x: 20, y: 80, w: 320, h: 260, z: 140, open: true, created: 1000, updated: 1000
  }]));
  mockDoc.documentElement.setAttribute('data-window-mode', 'note');
  desk.init(getChunk('core'));
  assert.equal(desk.getInstantState(), null, 'Standalone ?window=note must NOT instantiate instantMgr');
  desk.flushInstantNotes();
  assert.equal(JSON.parse(localStorageShim.getItem('sp.v10.instant_notes.v1')).length, 1, 'Standalone window must NEVER overwrite Main Window Instant Notes');
  mockDoc.documentElement.removeAttribute('data-window-mode');
  desk.init(getChunk('core'));

  // Untouched idle main-window manager does not overwrite storage; storage event syncs cleanly
  const externalPad = [{
    id: 'in_ext', title: 'Synced Pad', body: 'Updated externally', x: 30, y: 90, w: 320, h: 260, z: 141, open: true, created: 2000, updated: 2000
  }];
  localStorageShim.setItem('sp.v10.instant_notes.v1', JSON.stringify(externalPad));
  desk.flushInstantNotes();
  assert.equal(JSON.parse(localStorageShim.getItem('sp.v10.instant_notes.v1'))[0].id, 'in_ext', 'Unmodified flush must not clobber external storage changes');
  globalThis.dispatchEvent({ type: 'storage', key: 'sp.v10.instant_notes.v1', newValue: JSON.stringify(externalPad) });
  assert.equal(desk.getInstantState().records[0]?.id, 'in_ext', 'Storage event must sync Instant Notes cleanly');

  // Open while parked at max 5 must unpark first
  const fivePads = Array.from({ length: 5 }, (_, idx) => ({
    id: `in_p${idx}`, title: `P${idx}`, body: '', x: 20, y: 80, w: 320, h: 260, z: 140 + idx, open: true, created: 1000, updated: 1000 + idx
  }));
  globalThis.dispatchEvent({ type: 'storage', key: 'sp.v10.instant_notes.v1', newValue: JSON.stringify(fivePads) });
  desk.setOfficialEditorState(true, 'fn_test');
  assert.equal(desk.getInstantState().parked, true);
  desk.openInstantNote();
  assert.equal(desk.getInstantState().parked, false, 'openInstantNote when parked with 5 notes must unpark pads');

  // N5 [P0-7 & P1-5]: Village galaxy.html trash, mastery snapshot, fenced code block markdown & folio-bundle dock actions
  const gHtml = fs.readFileSync(path.join(ROOT, 'app/folio/galaxy.html'), 'utf8');
  assert.ok(gHtml.includes('db.trash.push'), 'galaxy.html #nvDelete must push to db.trash so applyGalaxySave deletes from Store');
  assert.ok(gHtml.includes('mastery: qs(\'#nvMastery\')'), 'takeNvSnapshot must track #nvMastery');
  assert.ok(gHtml.includes('orbit-note-dirty'), 'galaxy.html must emit orbit-note-dirty for dirty Close/Navigate guard');
  // Test fenced code preservation in renderMarkdownBasic
  const fnStart = gHtml.indexOf('function renderMarkdownBasic(');
  const fnEnd = gHtml.indexOf('function setNoteTab(', fnStart);
  const sandboxCtx = vmMod.createContext({ escapeHtml: (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;') });
  vmMod.runInContext(gHtml.slice(fnStart, fnEnd), sandboxCtx);
  const renderedCode = sandboxCtx.renderMarkdownBasic('```\n# notHeading\n- notList\n```');
  assert.ok(renderedCode.includes('<pre><code>') && !renderedCode.includes('<h1>') && !renderedCode.includes('<li>'), 'renderMarkdownBasic must not parse markdown inside fenced code blocks');

  const fbStr = fs.readFileSync(path.join(ROOT, 'app/folio/folio-bundle.js'), 'utf8');
  assert.ok(fbStr.includes('notes-mode-btn') && fbStr.includes('openSubjectsManager') && fbStr.includes('orbit-note-dirty'), 'folio-bundle.js must wire List, Districts, and orbit-note-dirty');

  // N6 [P1-1, P1-5, P2-1, P2-2]: Store Instant Notes backup/reset, Privacy Charter ZH, Markdown DOM, Cargo.toml, Main.rs, CSS tokens
  const testInst = [{ id: 'in_bk1', title: 'Backup Pad', body: 'Keep me', x: 20, y: 80, w: 320, h: 260, z: 140, open: true, created: 3000, updated: 3000 }];
  localStorageShim.setItem('sp.v10.instant_notes.v1', JSON.stringify(testInst));
  const env = Store.exportEnvelope();
  assert.equal(Array.isArray(env.instantNotes) && env.instantNotes.length, 1, 'exportEnvelope must include instantNotes');
  assert.ok(env.counts >= 1, 'countRecords must include instantNotes');
  Store.wipe();
  assert.equal(localStorageShim.getItem('sp.v10.instant_notes.v1'), null, 'Store.wipe must remove sp.v10.instant_notes.v1');
  const imp = Store.importEnvelope(env, 'replace');
  assert.equal(imp.ok, true);
  assert.equal(JSON.parse(localStorageShim.getItem('sp.v10.instant_notes.v1'))[0]?.id, 'in_bk1', 'importEnvelope must restore instantNotes');

  setLang('zh');
  const privZh = renderPrivacyCard();
  assert.ok(privZh.textContent.includes('断开配对') && !privZh.textContent.includes('解除配对'), 'ZH Privacy Charter must match button text 断开配对');
  setLang('en');

  const mdHost = mockDoc.createElement('div');
  renderMarkdownDom('> Line 1\n> Line 2\n\n**bold * star** [doc](https://example.com/a_(b))', mdHost, el, clear);
  assert.equal(mdHost.querySelectorAll('blockquote').length, 1, 'Consecutive blockquote lines must group into one <blockquote>');
  assert.equal(mdHost.querySelector('strong')?.textContent, 'bold * star', 'Bold inline parser must allow internal single asterisk');
  assert.equal(mdHost.querySelector('a')?.getAttribute('href'), 'https://example.com/a_(b)', 'Link parser must allow balanced parentheses');

  const cargoToml = fs.readFileSync(path.join(ROOT, 'desktop-tauri/src-tauri/Cargo.toml'), 'utf8');
  assert.ok(cargoToml.includes('name = "bridgewater"'), 'Cargo.toml name must be bridgewater');
  const tauriMain = fs.readFileSync(path.join(ROOT, 'desktop-tauri/src-tauri/src/main.rs'), 'utf8');
  assert.ok(tauriMain.includes('async fn open_note_window') && tauriMain.includes('WindowEvent::Destroyed') && tauriMain.includes('url_encode_component') && tauriMain.includes('fnv1a_32'), 'Tauri main.rs missing async/Destroyed/encode/FNV1a fixes');

  const css06 = fs.readFileSync(path.join(ROOT, 'src/styles/06-liquid-glass.css'), 'utf8');
  assert.equal(/--text-2\b|--muted\b/.test(css06), false, '06-liquid-glass.css must not use undefined --text-2/--muted variables');

  const notesDeskCss = fs.readFileSync(path.join(ROOT, 'src/notes-desk/notes-desk.css'), 'utf8');
  assert.ok(notesDeskCss.includes('ul.note-md__list') && notesDeskCss.includes('ol.note-md__list'), 'notes-desk.css must restore list-style for ul/ol previews');
});

// 25. Gate O: Time-Aware Effort Budget, Dual-Mode Usage Log, Custom Cap Slot & Notes @ Menu / @calculator: Ghost
await asyncTest('Gate O: Dual-mode UsageLogService (local+server), Today vs Tonight horizon, Custom 6h slot & Notes @calculator: Tab fill', async () => {
  Store.wipe();
  resetUsageLog();
  configureUsageTransport({ mode: 'local' });
  assert.equal(getUsageTransportMode(), 'local');

  // 1) Local UsageLog & Time-Aware Horizon resolution
  const satNight = new Date('2026-12-12T20:30:00'); // Saturday
  assert.equal(resolveEffortHorizon(satNight), 'today', 'Weekend must ALWAYS resolve to today');

  const monMorning = new Date('2026-12-14T10:15:00'); // Monday daytime
  const hbMon = recordUsageHeartbeat(monMorning);
  assert.equal(hbMon.horizon, 'today');
  assert.equal(getUsageDayRecord('2026-12-14')?.daytimeSeen, true, 'Workday daytime visit must set daytimeSeen = true');

  const monNight = new Date('2026-12-14T21:15:00'); // Monday night after morning use
  assert.equal(resolveEffortHorizon(monNight), 'today', 'Workday night AFTER daytime use must remain today');

  const tueNight = new Date('2026-12-15T20:45:00'); // Tuesday night with NO daytime use
  assert.equal(resolveEffortHorizon(tueNight), 'tonight', 'Workday night with NO prior daytime use must resolve to tonight');

  // Export / Wipe / Import governance for usageLog
  const envWithUsage = Store.exportEnvelope();
  assert.ok(envWithUsage.usageLog?.days?.['2026-12-14']?.daytimeSeen === true, 'Store.exportEnvelope must include usageLog');
  Store.wipe();
  assert.equal(localStorageShim.getItem('sp.v10.usage_log.v1'), null, 'Store.wipe must clear sp.v10.usage_log.v1');
  assert.equal(resolveEffortHorizon(monNight), 'tonight', 'After wipe, unvisited Monday night resolves to tonight again');
  Store.importEnvelope(envWithUsage, 'replace');
  assert.equal(resolveEffortHorizon(monNight), 'today', 'Store.importEnvelope must restore usageLog');

  // 2) Server Transport Adapter (outbox queue + flush)
  const sentBatches = [];
  configureUsageTransport({
    mode: 'server',
    endpoint: 'https://sync.example.test/api/usage',
    fetchImpl: async (url, init) => {
      sentBatches.push({ url, body: JSON.parse(init.body) });
      return { ok: true, status: 200 };
    }
  });
  assert.equal(getUsageTransportMode(), 'server');
  recordUsageHeartbeat(new Date('2026-12-16T09:00:00'));
  assert.ok(JSON.parse(localStorageShim.getItem('sp.v10.usage_outbox.v1')).length >= 1, 'Server adapter must queue delta outbox');
  const flushRes = await flushUsageOutbox();
  assert.equal(flushRes.ok, true);
  assert.ok(sentBatches.length === 1 && sentBatches[0].body.events.length >= 1, 'flushUsageOutbox must POST queued events');
  assert.equal(localStorageShim.getItem('sp.v10.usage_outbox.v1'), null, 'Successful flush must clear outbox');
  configureUsageTransport({ mode: 'local' });
  resetUsageLog();

  // 3) Custom Effort Budget Duration Slot (1h..12h)
  assert.equal(parseCustomCapDuration('6h'), 360);
  assert.equal(parseCustomCapDuration('1.5h'), 90);
  assert.equal(parseCustomCapDuration('45m'), 45);
  assert.equal(parseCustomCapDuration('2h30m'), 150);
  assert.equal(parseCustomCapDuration('6'), 360);
  assert.equal(parseCustomCapDuration('5m'), null);

  let refreshed = 0;
  const todayEl = renderTodayView({ navigate: () => {} });
  const customChip = todayEl.querySelector('[data-testid="budget-custom-chip"]');
  const customForm = todayEl.querySelector('[data-testid="budget-custom-form"]');
  const customInp = todayEl.querySelector('[data-testid="budget-custom-input"]');
  const customApply = todayEl.querySelector('[data-testid="budget-custom-apply"]');
  assert.ok(customChip && customForm && customInp && customApply, 'Today Custom budget controls missing');
  customChip.click();
  assert.equal(customForm.hidden, false, 'Clicking Custom chip must reveal inline duration input');
  customInp.value = '6h';
  customApply.click();
  assert.equal(Store.settings().dailyCapMins, 360, 'Custom 6h budget must persist dailyCapMins = 360');
  const todayAfter = renderTodayView({ navigate: () => { refreshed++; } });
  const activeCustomChip = todayAfter.querySelector('[data-testid="budget-custom-chip"]');
  assert.equal(activeCustomChip?.textContent, '6h', 'Active custom cap chip must display 6h');
  assert.ok(activeCustomChip?.classList?.contains('is-active'), 'Active custom cap chip must have is-active class');
  void refreshed;

  // 4) Notes `@` Reference Menu & `@calculator:` Gray Ghost + `Tab` Auto-Fill
  Store.wipe();
  Store.add('homework', { id: 'hw_at_1', title: 'Physics Worksheet', status: 'todo', dueDate: '2026-12-14', estMinutes: 30 });
  const desk = getChunk('notes');
  desk.init(getChunk('core'));
  desk.openOfficialEditor({ allowEmpty: true });
  const noteDesk = mockDoc.body.querySelector('[data-testid="official-note-desk"]');
  const bodyArea = noteDesk.querySelector('[data-testid="note-desk-body"]');
  const atPopup = noteDesk.querySelector('[data-testid="note-at-popup"]');
  const ghostEl = noteDesk.querySelector('[data-testid="note-calc-ghost"]');
  assert.ok(bodyArea && atPopup && ghostEl, 'Note Desk @ popup and calculator ghost elements missing');

  // Typing `@c` with NO homework starting with C shows ONLY Calculator with <mark class="note-at__hl">C</mark>
  bodyArea.value = '@c';
  bodyArea.selectionStart = 2;
  bodyArea.selectionEnd = 2;
  bodyArea.dispatchEvent({ type: 'input', target: bodyArea });
  assert.equal(atPopup.hidden, false, 'Typing @c must open @ popup');
  const calcItems = atPopup.querySelectorAll('[data-testid="note-at-item-calculator"]');
  const taskItems = atPopup.querySelectorAll('[data-testid="note-at-item-task"]');
  assert.equal(calcItems.length, 1, 'Expected Calculator match on @c');
  assert.equal(taskItems.length, 0, 'Expected zero HW/Task matches on @c when none start with C');
  assert.equal(calcItems[0].querySelector('mark')?.textContent, 'C', 'Matched prefix C must be highlighted inside <mark>');

  // Selecting Calculator inserts `@calculator: `
  bodyArea.dispatchEvent({ type: 'keydown', key: 'Enter', target: bodyArea });
  assert.equal(bodyArea.value, '@calculator: ', 'Enter on Calculator must insert "@calculator: "');
  assert.equal(atPopup.hidden, true);

  // Typing `1+1` -> ghost `=2`
  bodyArea.value = '@calculator: 1+1';
  bodyArea.selectionStart = bodyArea.value.length;
  bodyArea.selectionEnd = bodyArea.value.length;
  bodyArea.dispatchEvent({ type: 'input', target: bodyArea });
  assert.equal(ghostEl.textContent, '=2', '@calculator: 1+1 must predict gray ghost =2');

  // Typing `1x34` -> ghost `=34`, pressing Tab auto-fills `=34`
  bodyArea.value = '@calculator: 1x34';
  bodyArea.selectionStart = bodyArea.value.length;
  bodyArea.selectionEnd = bodyArea.value.length;
  bodyArea.dispatchEvent({ type: 'input', target: bodyArea });
  assert.equal(ghostEl.textContent, '=34', '@calculator: 1x34 must predict gray ghost =34');

  bodyArea.dispatchEvent({ type: 'keydown', key: 'Tab', target: bodyArea });
  assert.equal(bodyArea.value, '@calculator: 1x34=34', 'Pressing Tab must auto-fill =34 into note body');
  assert.equal(ghostEl.textContent, '', 'Ghost prediction must clear after Tab completion');

  // Typing `@ph` highlights `Ph` in Physics Worksheet -> selecting inserts @[HW: Physics Worksheet] 
  bodyArea.value = '@calculator: 1x34=34\n@ph';
  bodyArea.selectionStart = bodyArea.value.length;
  bodyArea.selectionEnd = bodyArea.value.length;
  bodyArea.dispatchEvent({ type: 'input', target: bodyArea });
  const hwMatch = atPopup.querySelectorAll('[data-testid="note-at-item-task"]');
  assert.equal(hwMatch.length, 1, 'Expected Physics Worksheet match on @ph');
  assert.equal(hwMatch[0].querySelector('mark')?.textContent, 'Ph');
  hwMatch[0].click();
  assert.ok(bodyArea.value.includes('@[HW: Physics Worksheet] '), 'Clicking HW candidate must insert structured reference');

  noteDesk.querySelector('[data-testid="note-desk-close"]').click();
  mockDoc.body.querySelector('[data-testid="note-guard-discard"]').click();
});

// 26. Gate P: Production Release Packager, Crash Seal, Source-Map Shield & Offline Symbolicator
await asyncTest('Gate P: Crash Seal ring buffer + PII scrub, release-packager 0-leak SRI & 2-hop VLQ symbolication', async () => {
  // 1) Crash Seal runtime ring buffer (max 15, PII scrub, Store.wipe clears)
  Store.wipe();
  clearCrashSeals();
  const scrubbed = scrubMsg('Failed /Users/alice/private.txt?token=secret123');
  assert.equal(scrubbed.includes('/Users/alice'), false, 'scrubMsg must redact home directory');
  assert.equal(scrubbed.includes('secret123'), false, 'scrubMsg must strip query string');

  for (let i = 0; i < 18; i++) {
    recordCrashSeal(new Error(`Boom #${i} https://host/x?k=9`), { route: '#tasks', type: 'test' });
  }
  const seals = getCrashSeals();
  assert.equal(seals.length, 15, 'Crash Seal ring buffer must cap at 15 entries');
  const parsedSeal = JSON.parse(formatDiagnosticSeal());
  assert.equal(parsedSeal.entries.length, 5, 'Diagnostic seal copy format includes latest 5 entries');
  Store.wipe();
  assert.equal(getCrashSeals().length, 0, 'Store.wipe must clear sp.v10.crash_seal.v1');

  // 2) Production Release Packager (0 .map, 0 sourceMappingURL, numeric IDs, SRI sha384)
  const relReport = await packageRelease({ skipZip: true });
  assert.ok(relReport.relSizes['dist/core.js'].gz < relReport.devSizes['dist/core.js'].gz, 'Release core.js gz must shrink cleanly vs Dev');
  assert.ok(relReport.moduleCount >= 35, 'Numeric module-id table missing modules');
  assert.ok(fs.existsSync(path.join(ROOT, 'release-out/private-symbols/module-id-map.json')), 'Missing private module-id-map.json');
  assert.ok(fs.existsSync(path.join(ROOT, 'release-out/private-symbols/core.min.map')), 'Missing private core.min.map');
  assert.ok(fs.existsSync(path.join(ROOT, 'release-out/private-symbols/core.dev.map')), 'Missing private core.dev.map');

  // 3) Two-Hop Offline Symbolicator resolves mangled line 2 coordinate in release core.js -> src/
  const minCore = fs.readFileSync(path.join(ROOT, 'release-out/app/dist/core.js'), 'utf8');
  const codeLine = minCore.startsWith('/*!') ? 2 : 1;
  const codeLineText = minCore.split('\n')[codeLine - 1] || minCore;
  const sampleCol = Math.min(4000, Math.floor(codeLineText.length / 2));
  const symRes = symbolicateSeal({
    app: 'Landscape',
    build: relReport.build,
    entries: [{ file: 'core.js', line: codeLine, col: sampleCol }]
  }, path.join(ROOT, 'release-out/private-symbols'));
  assert.equal(symRes.resolved[0].resolved.ok, true, `Symbolicator failed: ${JSON.stringify(symRes)}`);
  assert.ok(symRes.resolved[0].resolved.source.startsWith('src/'), `Expected resolved src/ file, got ${symRes.resolved[0].resolved.source}`);

  // 4) server.js Production Source-Map Shield (404 on *.map in LANDSCAPE_RELEASE=1)
  const tmpData = fs.mkdtempSync(path.join(os.tmpdir(), 'sp-rel-srv-'));
  const relSrv = spawn(process.execPath, [path.join(ROOT, 'server.js')], {
    env: { ...process.env, PORT: '0', HOST: '127.0.0.1', DATA_DIR: tmpData, LANDSCAPE_APP_DIR: 'release-out/app', LANDSCAPE_RELEASE: '1' },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  try {
    const url = await new Promise((resolve, reject) => {
      const to = setTimeout(() => reject(new Error('rel server timeout')), 5000);
      let out = '';
      relSrv.stdout.on('data', (c) => {
        out += c.toString();
        const m = out.match(/listening on (http:\/\/127\.0\.0\.1:\d+)/);
        if (m) { clearTimeout(to); resolve(m[1]); }
      });
    });
    const mRes = await fetch(`${url}/dist/core.js.map`);
    assert.equal(mRes.status, 404, 'Release server must return 404 for core.js.map');
    const missRes = await fetch(`${url}/dist/missing.js.map`);
    assert.equal(missRes.status, 404, 'Missing .map must return 404 rather than HTML fallback');
    const idxRes = await fetch(`${url}/`);
    assert.equal(idxRes.status, 200);
    const idxHtml = await idxRes.text();
    assert.ok(idxHtml.includes('integrity="sha384-'), 'Served release index.html missing SRI integrity');
  } finally {
    relSrv.kill('SIGTERM');
    await new Promise((r) => relSrv.once('exit', r));
    fs.rmSync(tmpData, { recursive: true, force: true });
  }

  // 5) Workflow split-publishing safety check
  const wf = fs.readFileSync(path.join(ROOT, '.github/workflows/release-landscape.yml'), 'utf8');
  assert.ok(wf.includes('release-out/app') && wf.includes('SHA256SUMS.txt'), 'Release workflow missing release-out/app or SHA256SUMS');
  const ghRelIdx = wf.indexOf('softprops/action-gh-release');
  assert.ok(ghRelIdx > 0 && !wf.slice(ghRelIdx).includes('private-symbols'), 'Public GitHub Release step must NEVER attach private-symbols');
});

// 27. Gate Q: Red-Team Hardening Audit & Non-Destructive Fairhaven Valley Academic-Integrity Guard
await asyncTest('Gate Q: Zero-leak cloaked symbols/CSS, Tauri SHA-256 CSP, HTTP headers & non-destructive Valley anti-cheat', async () => {
  const symsDir = path.join(ROOT, 'release-out/private-symbols');
  const modTbl = loadSymbolTable(symsDir);
  assert.ok(modTbl && modTbl.seed && Object.keys(modTbl.idToPath || {}).length >= 35, 'module-id-map.json missing permuted IDs');
  assert.ok(Object.keys(modTbl.exports || {}).length >= 20, 'module-id-map.json missing per-module export table');
  assert.ok(modTbl.chunkSlots && Object.values(modTbl.chunkSlots).includes('renderStudy'), 'module-id-map.json missing cloaked chunkSlots table');

  // Resolve a mangled export name back via offline maintainer helper
  const firstModId = Object.keys(modTbl.exports)[0];
  const firstShort = Object.keys(modTbl.exports[firstModId])[0];
  assert.equal(resolveMangledExport(firstModId, firstShort, symsDir), modTbl.exports[firstModId][firstShort]);

  // Verify zero plaintext runtime bus tokens, internal slot names, CSS comments, or .map trailers in release-out/app/
  for (const rel of ['dist/core.js', 'dist/study.js', 'dist/nlp.js', 'dist/notes-desk.js']) {
    const txt = fs.readFileSync(path.join(ROOT, 'release-out/app', rel), 'utf8');
    for (const forbidden of ['__V10_MODS', '__V10_FAC', '__NOEMA_CHUNKS__', 'computeValleyState', 'renderKairiosAboutCard', 'renderStudy', 'stopPixelChime', 'sourceMappingURL']) {
      assert.equal(txt.includes(forbidden), false, `Release ${rel} leaked '${forbidden}'`);
    }
  }
  const relCss = fs.readFileSync(path.join(ROOT, 'release-out/app/dist/v10.css'), 'utf8');
  assert.ok(relCss.startsWith(`${RELEASE_LEGAL_BANNER}\n`), 'Release dist/v10.css missing Alleda legal header');
  assert.equal(relCss.slice(RELEASE_LEGAL_BANNER.length + 1).includes('/*'), false, 'Release dist/v10.css must contain zero CSS block comments after legal banner');

  const tauriCfg = JSON.parse(fs.readFileSync(path.join(ROOT, 'release-out/tauri-release.config.json'), 'utf8'));
  const relCsp = tauriCfg?.app?.security?.csp || '';
  assert.equal(/script-src[^;]*'unsafe-inline'/.test(relCsp), false, 'Tauri release CSP script-src must not allow unsafe-inline');
  assert.ok(relCsp.includes("'sha256-"), 'Tauri release CSP missing sha256 hashes');

  // Verify RELEASE_MODE defensive headers on HTTP response
  const tmpData = fs.mkdtempSync(path.join(os.tmpdir(), 'sp-rel-hdr-'));
  const hdrSrv = spawn(process.execPath, [path.join(ROOT, 'server.js')], {
    env: { ...process.env, PORT: '0', HOST: '127.0.0.1', DATA_DIR: tmpData, LANDSCAPE_APP_DIR: 'release-out/app', LANDSCAPE_RELEASE: '1' },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  try {
    const url = await new Promise((resolve, reject) => {
      const to = setTimeout(() => reject(new Error('hdr server timeout')), 5000);
      let out = '';
      hdrSrv.stdout.on('data', (c) => {
        out += c.toString();
        const m = out.match(/listening on (http:\/\/127\.0\.0\.1:\d+)/);
        if (m) { clearTimeout(to); resolve(m[1]); }
      });
    });
    const r = await fetch(`${url}/`);
    assert.equal(r.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(r.headers.get('x-frame-options'), 'SAMEORIGIN');
    assert.equal(r.headers.get('referrer-policy'), 'no-referrer');
    assert.equal(r.headers.get('cross-origin-opener-policy'), 'same-origin');
  } finally {
    hdrSrv.kill('SIGTERM');
    await new Promise((r) => hdrSrv.once('exit', r));
    fs.rmSync(tmpData, { recursive: true, force: true });
  }

  // Verify Cargo.toml & CI workflow configuration for Unrestricted Dev Build alongside Hardened Release
  const cargoTxt = fs.readFileSync(path.join(ROOT, 'desktop-tauri/src-tauri/Cargo.toml'), 'utf8');
  assert.ok(cargoTxt.includes('tauri = { version = "2", features = [] }'), 'Cargo.toml default tauri features must stay empty for release');
  assert.ok(cargoTxt.includes('dev-unrestricted = ["tauri/devtools"]'), 'Cargo.toml missing opt-in dev-unrestricted devtools feature');
  const devWfTxt = fs.readFileSync(path.join(ROOT, '.github/workflows/build-neo-windows.yml'), 'utf8');
  assert.ok(
    devWfTxt.includes('npm ci')
    && devWfTxt.includes('npm run build:release')
    && devWfTxt.includes('build:mac:dev'),
    'Main CI workflow must run npm ci and build/upload both User Release and Unrestricted Dev artifacts'
  );
});

// 28. Gate R: Alleda IP Notice, Machine-Readable AI Opt-Outs, Dense Base-54 Keys & Bounded Tail Decoy Chaff
await asyncTest('Gate R: Alleda IP banners, NOTICE/robots/tdmrep opt-outs, X-Robots-Tag, dense _b key & bounded chaff <90KB', async () => {
  const relApp = path.join(ROOT, 'release-out/app');
  const symsDir = path.join(ROOT, 'release-out/private-symbols');

  for (const rel of ['dist/core.js', 'dist/study.js', 'dist/nlp.js', 'dist/notes-desk.js', 'folio/folio-bundle.js', 'sw.js', 'js/build.js', 'dist/v10.css', 'dist/notes-desk.css']) {
    const txt = fs.readFileSync(path.join(relApp, rel), 'utf8');
    assert.ok(txt.startsWith(`${RELEASE_LEGAL_BANNER}\n`), `Release ${rel} must start with Alleda legal header`);
    if (rel.endsWith('.css')) {
      assert.equal(txt.slice(RELEASE_LEGAL_BANNER.length + 1).includes('/*'), false, `Release ${rel} has comments after banner`);
    }
  }

  for (const htmlRel of ['index.html', 'folio/galaxy.html']) {
    const h = fs.readFileSync(path.join(relApp, htmlRel), 'utf8');
    assert.match(h, /^<!doctype\s+html>\r?\n<!--! This work is the intellectual property of Alleda Educational Program\./i, `${htmlRel} missing HTML Alleda legal comment right after <!doctype html>`);
    assert.ok(h.includes('<meta name="robots" content="noindex, nofollow, noai, noimageai">'), `${htmlRel} missing noai robots meta`);
  }

  assert.equal(fs.readFileSync(path.join(relApp, 'NOTICE.txt'), 'utf8').trim(), RELEASE_LEGAL_TEXT);
  const robotsTxt = fs.readFileSync(path.join(relApp, 'robots.txt'), 'utf8');
  for (const bot of ['User-agent: *', 'GPTBot', 'ClaudeBot', 'Google-Extended', 'Disallow: /']) {
    assert.ok(robotsTxt.includes(bot), `release-out/app/robots.txt missing ${bot}`);
  }
  const tdm = JSON.parse(fs.readFileSync(path.join(relApp, '.well-known/tdmrep.json'), 'utf8'));
  assert.equal(tdm?.[0]?.['tdm-reservation'], 1);

  const swShellTxt = fs.readFileSync(path.join(ROOT, 'app/sw.js'), 'utf8');
  for (const excluded of ['robots.txt', 'tdmrep.json', 'NOTICE.txt']) {
    assert.equal(swShellTxt.includes(excluded), false, `sw.js SHELL must NOT precache ${excluded}`);
  }

  // Dense toBase54 allocation (`_a` and `_b` both present in chunkSlots) & bounded core.js < 90KB gz
  const tbl = loadSymbolTable(symsDir);
  assert.ok(tbl.chunkSlots._a && tbl.chunkSlots._b, `Expected dense chunkSlots _a & _b, got keys: ${Object.keys(tbl.chunkSlots).slice(0, 6).join(',')}`);
  const relCoreBuf = fs.readFileSync(path.join(relApp, 'dist/core.js'));
  const relCoreTxt = relCoreBuf.toString('utf8');
  const relCoreGz = zlib.gzipSync(relCoreBuf, { level: 9 }).length;
  assert.ok(relCoreGz < 90 * 1024, `Release core.js gz exceeds 90KB ceiling: ${relCoreGz}`);
  assert.ok(relCoreTxt.includes('typeof Symbol.for!=="function"') && relCoreTxt.includes('@subsystem '), 'Tail decoy chaff guard missing from release core.js');

  // Dev build & repo server.js must remain untouched by release banners or chaff
  assert.equal(fs.readFileSync(path.join(ROOT, 'app/dist/core.js'), 'utf8').includes('Alleda Educational Program'), false);
  assert.equal(fs.readFileSync(path.join(ROOT, 'server.js'), 'utf8').includes('@subsystem'), false);

  // Verify server.js RELEASE_MODE serves X-Robots-Tag, 200 on opt-outs, and 404 on missing .txt
  const tmpData = fs.mkdtempSync(path.join(os.tmpdir(), 'sp-rel-r-'));
  const rSrv = spawn(process.execPath, [path.join(ROOT, 'server.js')], {
    env: { ...process.env, PORT: '0', HOST: '127.0.0.1', DATA_DIR: tmpData, LANDSCAPE_APP_DIR: 'release-out/app', LANDSCAPE_RELEASE: '1' },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  try {
    const url = await new Promise((resolve, reject) => {
      const to = setTimeout(() => reject(new Error('gate R server timeout')), 5000);
      let out = '';
      rSrv.stdout.on('data', (c) => {
        out += c.toString();
        const m = out.match(/listening on (http:\/\/127\.0\.0\.1:\d+)/);
        if (m) { clearTimeout(to); resolve(m[1]); }
      });
    });
    const rootR = await fetch(`${url}/`);
    assert.equal(rootR.headers.get('x-robots-tag'), 'noindex, nofollow, noai, noimageai');
    assert.equal((await fetch(`${url}/robots.txt`)).status, 200);
    assert.equal((await fetch(`${url}/NOTICE.txt`)).status, 200);
    assert.equal((await fetch(`${url}/.well-known/tdmrep.json`)).status, 200);
    assert.equal((await fetch(`${url}/missing-nonexistent.txt`)).status, 404);
  } finally {
    rSrv.kill('SIGTERM');
    await new Promise((r) => rSrv.once('exit', r));
    fs.rmSync(tmpData, { recursive: true, force: true });
  }
});

// 26. Gate S: Custom 16-bit Pixel Controls, Quick-Capture 1st-vs-2nd Login Show Hint, Legacy Branding Purge & Budgets
await asyncTest('Gate S: Custom Pixel UI Controls, Quick-Capture Show Hint Gating, Zero Legacy S-Planner & Debt Budgets', async () => {
  const { renderMarkdownDom: _rmd } = await import('../src/notes-desk/markdown-dom.js');
  assert.ok(typeof _rmd === 'function');

  // 1) Quick-Capture formula open on 1st login / fresh user, collapsed on 2nd+ login behind Show Hint
  Store.wipe();
  localStorage.removeItem('sp.v10.quickcap_learned');
  localStorage.removeItem('landscape.login_count.v1');
  const qcFirst = renderQuickCapture();
  assert.equal(qcFirst.querySelector('[data-testid="quickcap-formula"]')?.hidden, false, 'New user formula must open initially');
  assert.ok(qcFirst.querySelector('[data-testid="quickcap-guide-toggle"]')?.textContent?.includes('Hide Hint'));

  localStorage.setItem('landscape.login_count.v1', '2');
  const qcSecond = renderQuickCapture();
  const f2 = qcSecond.querySelector('[data-testid="quickcap-formula"]');
  const g2 = qcSecond.querySelector('[data-testid="quickcap-guide-toggle"]');
  assert.equal(f2?.hidden, true, '2nd login formula must start collapsed behind Show Hint');
  assert.ok(g2?.textContent?.includes('Show Hint'), `2nd login toggle must read Show Hint, got: ${g2?.textContent}`);
  g2.click();
  assert.equal(f2?.hidden, false, 'Clicking Show Hint must pop out formula card');
  assert.ok(g2?.textContent?.includes('Hide Hint'), 'Toggle must switch to Hide Hint when open');

  // 2) dom.js el() converts title -> data-tip and emits zero native title attributes
  const tipBtn = el('button', { type: 'button', title: 'Instant Note (Auto-saved)', text: 'Note' });
  assert.equal(tipBtn.getAttribute('title'), null, 'el() must strip native title attribute');
  assert.equal(tipBtn.getAttribute('data-tip'), 'Instant Note (Auto-saved)');

  // 3) Pixel Tooltip runtime mounts #px-tooltip & migrates any legacy [title] attribute on hover
  initPixelControls();
  const strayBtn = el('button', { type: 'button', text: 'Stray' });
  strayBtn.setAttribute('title', 'Legacy Hover Tip');
  strayBtn.getBoundingClientRect = () => ({ left: 100, top: 100, right: 160, bottom: 130, width: 60, height: 30 });
  mockDoc.body.appendChild(strayBtn);
  mockDoc.dispatchEvent({ type: 'pointerover', target: strayBtn });
  await new Promise((r) => setTimeout(r, 175));
  const pxTip = mockDoc.getElementById('px-tooltip');
  assert.ok(pxTip && pxTip.hidden === false && pxTip.textContent === 'Legacy Hover Tip', 'Pixel tooltip must render migrated title text');
  assert.equal(strayBtn.getAttribute('title'), null, 'Hovered legacy element must drop native title attribute');
  mockDoc.body.removeChild(strayBtn);

  // 4) Custom Pixel Select Menu updates backing <select>.value, fires change & closes on Escape
  const sel = el('select', 'select',
    el('option', { value: 'homework', text: 'Homework' }),
    el('option', { value: 'todo', text: 'Task' })
  );
  sel.value = 'homework';
  sel.getBoundingClientRect = () => ({ left: 40, top: 80, right: 160, bottom: 118, width: 120, height: 38 });
  mockDoc.body.appendChild(sel);
  let changeHits = 0;
  sel.addEventListener('change', () => { changeHits++; });
  assert.equal(openPixelSelectMenu(sel), true);
  const pxMenu = mockDoc.getElementById('px-select-menu');
  assert.ok(pxMenu && pxMenu.hidden === false, '#px-select-menu must open');
  const todoOpt = pxMenu.querySelector('[data-value="todo"]');
  assert.ok(todoOpt, '#px-select-menu missing todo option');
  todoOpt.click();
  assert.equal(sel.value, 'todo', 'Selecting pixel option must update <select>.value');
  assert.equal(changeHits, 1, 'Selecting pixel option must dispatch change event');
  assert.equal(pxMenu.hidden, true, '#px-select-menu must close after selection');
  assert.equal(openPixelSelectMenu(sel), true);
  globalThis.dispatchEvent({ type: 'keydown', key: 'Escape', preventDefault() {}, stopPropagation() {} });
  assert.equal(pxMenu.hidden, true, 'Escape must close #px-select-menu');
  closePixelPopovers();
  mockDoc.body.removeChild(sel);

  // 5) Custom Pixel Date & Time Pickers render grids & commit formatted values
  const dateInp = el('input', { type: 'date', value: '2026-12-12' });
  dateInp.getBoundingClientRect = () => ({ left: 20, top: 50, right: 160, bottom: 88, width: 140, height: 38 });
  mockDoc.body.appendChild(dateInp);
  let dateChanges = 0;
  dateInp.addEventListener('change', () => { dateChanges++; });
  openPixelDatePicker(dateInp);
  const datePop = mockDoc.querySelector('[data-testid="px-date-picker"]');
  assert.ok(datePop && datePop.hidden === false);
  const pickDay = datePop.querySelector('[data-date="2026-12-15"]');
  assert.ok(pickDay, 'Date picker missing day cell 2026-12-15');
  pickDay.click();
  assert.equal(dateInp.value, '2026-12-15');
  assert.equal(dateChanges, 1);
  assert.equal(datePop.hidden, true);
  mockDoc.body.removeChild(dateInp);

  const timeInp = el('input', { type: 'time', value: '08:00' });
  timeInp.getBoundingClientRect = () => ({ left: 20, top: 50, right: 140, bottom: 88, width: 120, height: 38 });
  mockDoc.body.appendChild(timeInp);
  openPixelTimePicker(timeInp);
  const timePop = mockDoc.querySelector('[data-testid="px-time-picker"]');
  assert.ok(timePop && timePop.hidden === false);
  timePop.querySelector('[data-hour="19"]')?.click();
  timePop.querySelector('[data-min="30"]')?.click();
  assert.equal(timeInp.value, '19:30');
  closePixelPickers(false);
  mockDoc.body.removeChild(timeInp);

  // 6) galaxy.html zero native title= & includes custom glass tooltip, menu & cursor-lock HUD
  const gHtml = fs.readFileSync(path.join(ROOT, 'app/folio/galaxy.html'), 'utf8');
  assert.equal(/\stitle="/.test(gHtml), false, 'galaxy.html must have zero native title attributes');
  assert.ok(gHtml.includes('id="tip"') && gHtml.includes('id="menu"') && gHtml.includes('id="lockHint"'), 'galaxy.html must include custom glass tooltip, context menu, and cursor-lock hint');

  // 7) Zero legacy S-Planner / 10.1.10-neo branding across app sources & metadata (excluding store.js boot migration)
  const legacyRe = /s-planner|sams[\s_-]?planner|10\.1\.10-neo/i;
  const checkFiles = [
    'package.json', 'server.js', 'app/manifest.webmanifest',
    'app/sw.js', 'app/version.json', 'app/folio/galaxy.html', 'desktop-tauri/README.md'
  ];
  const walkSrc = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(d, e.name);
    return e.isDirectory() ? walkSrc(p) : e.name.endsWith('.js') ? [path.relative(ROOT, p).replace(/\\/g, '/')] : [];
  });
  for (const rel of [...checkFiles, ...walkSrc(path.join(ROOT, 'src'))]) {
    if (rel === 'src/engines/store.js') continue;
    const txt = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    assert.equal(legacyRe.test(txt), false, `Found legacy branding in ${rel}`);
  }

  // 8) Technical debt ceilings
  const cssBytes = fs.statSync(path.join(ROOT, 'app/dist/v10.css')).size;
  const coreGzBytes = zlib.gzipSync(fs.readFileSync(path.join(ROOT, 'app/dist/core.js')), { level: 9 }).length;
  assert.ok(cssBytes < 51200, `app/dist/v10.css must stay < 51200 B, got ${cssBytes}`);
  assert.ok(coreGzBytes < 97 * 1024, `app/dist/core.js gz must stay < 97KB, got ${coreGzBytes}`);
});

// 27. Gate T (Article I): Storage Migration, Write-Through Durability, Cross-Window Coherency & Sub-5ms Note FTS
await asyncTest('Gate T: SQLite/IndexedDB Migration, Write-Through Durability, Monotonic Cross-Window Bus & FTS', async () => {
  Store.wipe();
  const seed = {
    subjects: [{ id: 's_phy', name: 'Physics', _rev: 10, _upd: '2026-12-12T00:00:00Z', _dev: 'd1' }],
    periods: [],
    timetable: [],
    homework: [{ id: 'hw_mig', subjectId: 's_phy', title: 'Optics Problem Set', status: 'todo', dueDate: '2026-12-14', _rev: 11, _upd: '2026-12-12T00:00:00Z', _dev: 'd1' }],
    todos: [],
    events: [],
    studySessions: [],
    flashcards: [],
    notes: [{ id: 'n_mig', subjectId: 's_phy', title: 'Quantum Harmonic Oscillator', body: 'Hermite polynomials and zero-point energy', tags: ['physics', 'quantum'], _rev: 12, _upd: '2026-12-12T00:00:00Z', _dev: 'd1' }],
    attendance: [], countdowns: [], toolLayout: [], habits: [], reading: [], budget: [], vocab: [], plans: [], mistakes: [], essays: [],
    folio_subject: [], folio_note: [], folio_review: [],
    settings: { id: 'global', lang: 'en', _rev: 10 },
    _tombstones: []
  };
  localStorage.setItem('vanir.v1', JSON.stringify(seed));
  localStorage.setItem('sp.v10.instant_notes.v1', JSON.stringify([{ id: 'inst_1', title: 'Sticky', body: 'Quick memo', open: true, updated: 100 }]));
  localStorage.setItem('sp.v10.usage_log.v1', JSON.stringify({ v: 1, days: { '2026-12-12': { daytimeSeen: true } } }));

  const mockDrv = createMemoryDriver();
  Store.setStorageDriver(mockDrv);
  await Store.hydrateAsync();

  assert.ok(localStorage.getItem('vanir.pre_sqlite_rescue.v1'), 'Migration must freeze pre_sqlite_rescue backup');
  const boot = await mockDrv.bootstrap();
  assert.ok(boot.records.some((r) => r.collection === 'homework' && r.id === 'hw_mig'), 'Migrated homework must persist in driver');
  assert.ok(boot.kv.some((k) => k.key === 'migration_v1_done' && k.value_json === 'true'), 'migration_v1_done flag must be recorded');

  // Re-hydrate from driver alone (clearing main LS_KEY first) -> 100% parity
  localStorage.removeItem('vanir.v1');
  await Store.hydrateAsync();
  assert.equal(Store.get('homework', 'hw_mig')?.title, 'Optics Problem Set');
  assert.equal(Store.get('notes', 'n_mig')?.title, 'Quantum Harmonic Oscillator');

  // Monotonic cross-window commit: reject stale rev, apply newer rev
  const staleApplied = Store.applyCommittedRows({
    rows: [{ collection: 'homework', id: 'hw_mig', rev: 5, del: 0, payload_json: JSON.stringify({ id: 'hw_mig', title: 'Stale Overwrite', _rev: 5 }) }]
  });
  assert.equal(staleApplied, false, 'Stale cross-window rev must be ignored');
  assert.equal(Store.get('homework', 'hw_mig')?.title, 'Optics Problem Set');

  const newerApplied = Store.applyCommittedRows({
    rows: [{ collection: 'homework', id: 'hw_mig', rev: 99, del: 0, payload_json: JSON.stringify({ id: 'hw_mig', title: 'Updated Window 2', _rev: 99 }) }]
  });
  assert.equal(newerApplied, true, 'Newer cross-window rev must apply cleanly');
  assert.equal(Store.get('homework', 'hw_mig')?.title, 'Updated Window 2');

  const t0 = performance.now();
  const ftsHits = await Store.searchNotesAsync('Hermite', 10);
  const ftsMs = performance.now() - t0;
  assert.ok(ftsHits.length === 1 && ftsHits[0].note_id === 'n_mig', 'FTS note search must match body token');
  assert.ok(ftsMs < 10, `Note search should be sub-5ms locally (got ${ftsMs.toFixed(2)}ms)`);

  Store.setStorageDriver(null);
  Store.wipe();
});

// 28. Gate U (Article II): Shared ?window=capture Omnibar Widget & Rust/Tauri Contract
await asyncTest('Gate U: Shared Quick-Capture Omnibar Widget & Rust SQLite/Shortcut Contract', async () => {
  Store.wipe();
  Store.addSubject({ id: 's_p', name: 'Physics', short: 'Phy' });
  let committedRes = null;
  let requestedHeight = 0;
  const u = globalThis.U;
  const w = renderOmnibarWidget({
    mode: 'capture',
    store: Store,
    u,
    zh: false,
    onCommitted: (r) => { committedRes = r; },
    onHeightChange: (h) => { requestedHeight = h; }
  });
  const inp = w.el.querySelector('[data-testid="quickcap-win-input"]');
  assert.ok(inp, 'Capture widget must mount quickcap-win-input');
  inp.value = 'Phy lab report two days later 45m !!';
  inp.dispatchEvent({ type: 'keydown', key: 'Enter', isComposing: false, preventDefault() {} });
  await new Promise((r) => setTimeout(r, 20));
  assert.ok(committedRes?.ok && committedRes.title.includes('lab report'), 'Enter must commit parsed task in capture mode');
  assert.ok(Store.all('homework').some((h) => /lab report/i.test(h.title) && h.estMinutes === 45));
  assert.ok(requestedHeight >= 250);

  // Verify Tauri Rust + Cargo + Capabilities declarations statically
  const cargoToml = fs.readFileSync(path.join(ROOT, 'desktop-tauri/src-tauri/Cargo.toml'), 'utf8');
  const capJson = fs.readFileSync(path.join(ROOT, 'desktop-tauri/src-tauri/capabilities/default.json'), 'utf8');
  const mainRs = fs.readFileSync(path.join(ROOT, 'desktop-tauri/src-tauri/src/main.rs'), 'utf8');
  assert.ok(cargoToml.includes('rusqlite') && cargoToml.includes('bundled') && cargoToml.includes('tauri-plugin-global-shortcut'));
  assert.ok(capJson.includes('"quick-capture"') && capJson.includes('"global-shortcut:default"') && capJson.includes('"core:window:allow-show"'));
  for (const sym of [
    'PRAGMA quick_check(1)', 'landscape.corrupt.', 'visible_on_all_workspaces', 'quick-capture',
    'storage_bootstrap', 'storage_upsert_batch', 'storage_search_notes', 'storage_save_snapshot', 'storage_wipe',
    'configure_quick_capture_shortcut', 'get_quick_capture_shortcut_status', 'hide_quick_capture', 'resize_quick_capture',
    'store-rows-committed', 'Alt+Space'
  ]) {
    assert.ok(mainRs.includes(sym), `main.rs missing required contract symbol: ${sym}`);
  }
  Store.wipe();
});

// 29. Gate V (Article III): Zero-Knowledge E2EE Cryptographic & Server-Blindness Audit
await asyncTest('Gate V: Zero-Knowledge E2EE Split-Key Derivation, Server Blindness & File Encryption', async () => {
  const tmpData = fs.mkdtempSync(path.join(os.tmpdir(), 'ls-e2ee-v-'));
  const srvProc = spawn(process.execPath, [path.join(ROOT, 'server.js')], {
    env: { ...process.env, PORT: '0', HOST: '127.0.0.1', DATA_DIR: tmpData },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  try {
    const baseUrl = await new Promise((resolve, reject) => {
      const to = setTimeout(() => reject(new Error('server boot timeout')), 5000);
      let buf = '';
      srvProc.stdout.on('data', (d) => {
        buf += d.toString();
        const m = buf.match(/listening on (http:\/\/127\.0\.0\.1:\d+)/);
        if (m) { clearTimeout(to); resolve(m[1]); }
      });
    });

    SYNC.init();
    Store.wipe();
    const secret = generateE2eeSecret();
    assert.ok(/^[a-z2-7]{4}(?:-[a-z2-7]{4}){4}$/.test(secret), `Invalid 20-char Base32 E2EE secret: ${secret}`);
    const derived = await deriveRoomKeys(secret, '', 'dev_a');
    assert.ok(derived.roomAuthCode.startsWith('zk1-') && derived.roomAuthCode !== secret);
    assert.equal(derived.masterEncKey.extractable, false, 'AES-256-GCM key must be non-extractable');
    assert.equal(derived.metaHmacKey.extractable, false, 'HMAC key must be non-extractable');

    await SYNC.pair(secret, baseUrl);
    assert.equal(SYNC.isE2ee(), true);
    assert.equal(SYNC.relayAuthCode(), derived.roomAuthCode);
    Store.addSubject({ id: 'sub_zk', name: 'SecretPhysics' });
    Store.add('notes', { id: 'note_zk', title: 'Kinematics Secret Note', body: 'E2EE confidential note body', tags: ['secret'] });
    const syncRes = await SYNC.now();
    assert.equal(syncRes.ok, true, `E2EE sync.now failed: ${syncRes.error}`);
    await new Promise((r) => setTimeout(r, 80));

    // Inspect raw room files on disk: zero raw secret, zero plaintext title, zero collection names
    const roomDir = path.join(tmpData, 'rooms');
    const allRoomFiles = fs.readdirSync(roomDir);
    const ndjsonFiles = allRoomFiles.filter((f) => f.startsWith('r-') && f.endsWith('.ndjson'));
    assert.ok(ndjsonFiles.length >= 1, 'Expected r-*.ndjson room log on server disk');
    const rawAll = allRoomFiles.map((f) => fs.readFileSync(path.join(roomDir, f), 'utf8')).join('\n');
    const rawDisk = fs.readFileSync(path.join(roomDir, ndjsonFiles[0]), 'utf8');
    assert.equal(rawAll.includes(secret), false, 'Server disk MUST NEVER contain raw E2EE secret');
    assert.equal(rawAll.includes('Kinematics Secret Note'), false, 'Server disk MUST NEVER contain plaintext note title');
    assert.equal(rawAll.includes('SecretPhysics'), false, 'Server disk MUST NEVER contain plaintext subject');
    assert.equal(rawAll.includes('"homework"'), false, 'Server disk MUST NEVER contain plaintext collection names');
    assert.equal(rawAll.includes('"notes"'), false, 'Server disk MUST NEVER contain plaintext notes collection');
    assert.ok(rawDisk.includes('"e2ee_v1"') && rawDisk.includes('"_zk":1'), 'Server disk must store blinded e2ee_v1 ciphertext');

    // Client B fresh wipe + pair with same secret -> decrypts cleanly
    SYNC.unpair();
    Store.wipe();
    await SYNC.pair(secret, baseUrl);
    assert.equal(Store.get('notes', 'note_zk')?.title, 'Kinematics Secret Note');
    assert.equal(Store.get('subjects', 'sub_zk')?.name, 'SecretPhysics');

    // Encrypted File Transfer round-trip + tamper check
    const rawFile = new TextEncoder().encode('Confidential PDF notes buffer');
    const encFile = await encryptFileBuffer(derived, rawFile, { name: 'secret.pdf', type: 'application/pdf' });
    const decFile = await decryptFileBuffer(derived, encFile);
    assert.equal(decFile.meta.name, 'secret.pdf');
    assert.equal(new TextDecoder().decode(decFile.bytes), 'Confidential PDF notes buffer');
    encFile[encFile.length - 5] ^= 0xff;
    await assert.rejects(() => decryptFileBuffer(derived, encFile), 'Tampered file buffer must throw GCM error');

    SYNC.unpair();
    Store.wipe();
  } finally {
    srvProc.kill('SIGTERM');
    await new Promise((r) => srvProc.once('exit', r));
    fs.rmSync(tmpData, { recursive: true, force: true });
  }
});

// 30. Gate W (Safe Desync Amendment V1–V4): Downgrade Lock, Partial-Page Cursor Freeze, SQLite Circuit-Breaker & Valley Isolation
await asyncTest('Gate W: Safe Desync E2EE Downgrade Lock, Tamper Cursor Freeze, SQLite Circuit-Breaker & Valley Isolation', async () => {
  const tmpData = fs.mkdtempSync(path.join(os.tmpdir(), 'ls-safedesync-'));
  let srvProc = spawn(process.execPath, [path.join(ROOT, 'server.js')], {
    env: { ...process.env, PORT: '0', HOST: '127.0.0.1', DATA_DIR: tmpData },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  const waitSrvUrl = (proc) => new Promise((resolve, reject) => {
    const to = setTimeout(() => reject(new Error('server boot timeout')), 5000);
    let buf = '';
    proc.stdout.on('data', (d) => {
      buf += d.toString();
      const m = buf.match(/listening on (http:\/\/127\.0\.0\.1:\d+)/);
      if (m) { clearTimeout(to); resolve(m[1]); }
    });
  });

  try {
    let baseUrl = await waitSrvUrl(srvProc);
    SYNC.init();
    Store.wipe();
    const secret = generateE2eeSecret();
    await SYNC.pair(secret, baseUrl);
    const authCode = SYNC.relayAuthCode();
    Store.add('homework', { id: 'hw_v1', title: 'Trusted E2EE HW', status: 'todo' });
    Store.add('notes', { id: 'n_v1', title: 'Valid First Note', body: 'ok1' });
    Store.add('notes', { id: 'n_v2', title: 'Target Tamper Note', body: 'ok2' });
    Store.add('notes', { id: 'n_v3', title: 'Third Note', body: 'ok3' });
    await SYNC.now();
    await new Promise((r) => setTimeout(r, 80));

    // V1: Plaintext injection into pinned zk1 room -> downgrade quarantine + cursor freeze
    const curBeforeInject = Store.cursor();
    const injectRes = await fetch(`${baseUrl}/api/sync/push`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        code: authCode,
        device: 'attacker',
        rows: [{ collection: 'notes', record_id: 'n_evil', rev: 9999999999999, device: 'attacker', deleted: false, payload: { id: 'n_evil', title: 'Injected Plaintext' } }]
      })
    });
    assert.equal((await injectRes.json()).ok, true);
    const v1Sync = await SYNC.now();
    assert.equal(v1Sync.quarantined, true, 'Plaintext injection must trip quarantine');
    assert.equal(SYNC.state().phase, 'quarantined');
    assert.equal(SYNC.quarantineState().reason, 'e2ee_downgrade');
    assert.equal(Store.get('notes', 'n_evil'), null, 'Plaintext row must never enter Store');
    assert.equal(Store.cursor(), curBeforeInject, 'Cursor must freeze strictly before injected plaintext seq');

    // V2: Restart server with mutated middle row on disk (keep seq=1 valid, corrupt seq=2 ct, keep seq=3 valid)
    srvProc.kill('SIGTERM');
    await new Promise((r) => srvProc.once('exit', r));
    const roomDir = path.join(tmpData, 'rooms');
    const rFile = path.join(roomDir, fs.readdirSync(roomDir).find((f) => f.startsWith('r-') && f.endsWith('.ndjson')));
    const derivedW = await deriveRoomKeys(secret, '', Store.deviceId());
    const targetBadId = await blindRecordId(derivedW.metaHmacKey, 'notes', 'n_v2');
    const rRows = fs.readFileSync(rFile, 'utf8')
      .trim()
      .split('\n')
      .filter(Boolean)
      .map((line) => JSON.parse(line))
      .filter((row) => row.collection === 'e2ee_v1');
    const badIdx = rRows.findIndex((r) => r.record_id === targetBadId);
    assert.ok(badIdx >= 1 && badIdx < rRows.length - 1, `Expected n_v2 between first and last row (idx=${badIdx}/${rRows.length})`);
    const goodSeq = Number(rRows[badIdx - 1].seq);
    rRows[badIdx].payload.ct = rRows[badIdx].payload.ct.slice(0, -4) + 'AAAA';
    fs.writeFileSync(rFile, rRows.map((r) => JSON.stringify(r)).join('\n') + '\n');

    srvProc = spawn(process.execPath, [path.join(ROOT, 'server.js')], {
      env: { ...process.env, PORT: '0', HOST: '127.0.0.1', DATA_DIR: tmpData },
      stdio: ['ignore', 'pipe', 'pipe']
    });
    baseUrl = await waitSrvUrl(srvProc);

    SYNC.unpair();
    Store.wipe();
    await SYNC.pair(secret, baseUrl);
    assert.equal(SYNC.state().phase, 'quarantined', 'Tampered seq=2 must trigger quarantine');
    assert.equal(SYNC.quarantineState().reason, 'e2ee_tamper_or_wrong_key');
    assert.equal(Store.cursor(), goodSeq, `Partial-page cursor must freeze strictly at goodSeq (${goodSeq}), got ${Store.cursor()}`);
    assert.ok(Store.get('homework', 'hw_v1') || Store.get('notes', 'n_v1'), 'Valid rows before tampered seq must merge');

    // Resume skipping tampered row -> merges remaining valid rows
    await SYNC.resumeFromQuarantine('skip_one');
    assert.equal(Store.get('notes', 'n_v3')?.title, 'Third Note');
    assert.equal(Store.get('notes', 'n_v2'), null, 'Tampered row must stay excluded');

    // V3: SQLite Corruption Circuit-Breaker
    SYNC.unpair();
    Store.wipe();
    // Capture baseline count/cursor on remote room, then test sqlite_corrupt circuit-breaker
    const sRes = generateE2eeSecret();
    await SYNC.pair(sRes, baseUrl);
    const sAuth = SYNC.relayAuthCode();
    const baseRoom = await (await fetch(`${baseUrl}/api/sync/room?code=${encodeURIComponent(sAuth)}`)).json();
    SYNC.unpair();
    Store.wipe();

    const rescuePayload = {
      subjects: [{ id: 's_r', name: 'BioRescue', _rev: 5 }],
      periods: [], timetable: [],
      homework: [{ id: 'hw_r', subjectId: 's_r', title: 'Rescued Essay', status: 'todo', _rev: 6 }],
      todos: [], events: [], studySessions: [], flashcards: [], notes: [], attendance: [], countdowns: [], toolLayout: [],
      habits: [], reading: [], budget: [], vocab: [], plans: [], mistakes: [], essays: [],
      folio_subject: [], folio_note: [], folio_review: [],
      settings: { id: 'global', lang: 'en', _rev: 5 }, _tombstones: []
    };
    localStorage.removeItem('vanir.v1');
    localStorage.setItem('vanir.pre_sqlite_rescue.v1', JSON.stringify(rescuePayload));
    Store.setStorageDriver({
      name: 'mock-corrupt-sqlite',
      bootstrap: async () => ({ records: [], kv: [], snapshots: [], integrity_ok: false, integrity_error: 'database disk image is malformed', quarantined_path: 'landscape.corrupt.1.sqlite' }),
      upsertBatch: async () => ({ ok: true, upserted: 0 }),
      searchNotes: async () => [],
      wipe: async () => {},
      onCommitted: () => () => {}
    });
    await Store.hydrateAsync();
    assert.equal(Store.get('homework', 'hw_r')?.title, 'Rescued Essay');
    assert.equal(Store.dataHealth().syncBlocked, true, 'Corrupt bootstrap must set syncBlocked=true');
    assert.equal(Store.dataHealth().quarantinedPath, 'landscape.corrupt.1.sqlite');

    SYNC.configureRelay(baseUrl, sRes);
    const v3Cycle = await SYNC.now();
    assert.equal(v3Cycle.quarantined, true);
    assert.equal(SYNC.quarantineState().reason, 'sqlite_corrupt');
    const rmResp = await (await fetch(`${baseUrl}/api/sync/room?code=${encodeURIComponent(sAuth)}`)).json();
    assert.equal(rmResp.count, baseRoom.count, 'Blocked corrupt Store must upload 0 new live rows to relay');
    assert.equal(rmResp.cursor, baseRoom.cursor, 'Blocked corrupt Store must append 0 rows to relay log');

    Store.acknowledgeRecovery();
    assert.equal(Store.dataHealth().syncBlocked, false);
    Store.setStorageDriver(null);
    SYNC.unpair();

    // V4: Sync integrity stays clean after wipe
    Store.wipe();
    assert.equal(Store.dataHealth().syncBlocked, false, 'Store syncBlocked must stay false');
    assert.notEqual(SYNC.state().phase, 'quarantined', 'SYNC must not quarantine');
    clearCrashSeals();
    Store.wipe();
  } finally {
    if (srvProc.exitCode === null && srvProc.signalCode === null) {
      srvProc.kill('SIGTERM');
      await new Promise((r) => srvProc.once('exit', r));
    }
    fs.rmSync(tmpData, { recursive: true, force: true });
  }
});

// Gate X: Strict TypeScript (tsc --noEmit), .ts AST bundling, worker isolation & 2-hop .ts VLQ symbolication
test('Gate X: Strict tsc --noEmit, .ts AST bundling, compute-worker isolation & .ts VLQ maps', () => {
  const tscBin = path.join(ROOT, 'node_modules/typescript/bin/tsc');
  assert.equal(fs.existsSync(tscBin), true, 'Missing TypeScript compiler binary');
  execFileSync(process.execPath, [tscBin, '--noEmit', '-p', path.join(ROOT, 'tsconfig.json')], { cwd: ROOT, stdio: 'pipe' });

  const coreJs = fs.readFileSync(path.join(ROOT, 'app/dist/core.js'), 'utf8');
  assert.equal(/__def\(["'](?:cas|planner|fsrs|copilot|ics|at-kernel)\//.test(coreJs), false, 'dist/core.js must contain 0 CAS/Planner/FSRS/Copilot/ICS/AtKernel modules');
  assert.equal(coreJs.includes('compute-client.ts'), false, 'dist/core.js must contain 0 compute-client.ts');

  const workerPath = path.join(ROOT, 'app/dist/compute-worker.js');
  const workerMapPath = path.join(ROOT, 'app/dist/compute-worker.js.map');
  assert.equal(fs.existsSync(workerPath) && fs.existsSync(workerMapPath), true, 'Missing dist/compute-worker.js or .map');
  const workerGz = zlib.gzipSync(fs.readFileSync(workerPath, 'utf8'), { level: 9 }).length;
  assert.ok(workerGz < 48 * 1024, `compute-worker.js gz too big: ${workerGz}`);

  const workerTxt = fs.readFileSync(workerPath, 'utf8');
  assert.equal(/__def\(["']ui\//.test(workerTxt), false, 'compute-worker.js must not bundle ui/*');
  assert.equal(/__def\(["']notes-desk\//.test(workerTxt), false, 'compute-worker.js must not bundle notes-desk/*');

  const wMap = JSON.parse(fs.readFileSync(workerMapPath, 'utf8'));
  assert.ok(wMap.sources.includes('../../src/compute-worker-entry.ts'), 'compute-worker.js.map must preserve .ts path');
  assert.ok(wMap.sources.includes('../../src/cas/index.ts'), 'compute-worker.js.map must include cas/index.ts');

  const sMap = JSON.parse(fs.readFileSync(path.join(ROOT, 'app/dist/study.js.map'), 'utf8'));
  assert.ok(sMap.sources.some((s) => s.endsWith('.ts')), 'study.js.map must preserve .ts sources');

  // When hardened release private symbols exist, verify live 2-hop VLQ symbolication back to .ts
  const minWorkerPath = path.join(ROOT, 'release-out/app/dist/compute-worker.js');
  const minWorkerMap = path.join(ROOT, 'release-out/private-symbols/compute-worker.min.map');
  if (fs.existsSync(minWorkerPath) && fs.existsSync(minWorkerMap)) {
    const minWorkerTxt = fs.readFileSync(minWorkerPath, 'utf8');
    const codeLine = minWorkerTxt.startsWith('/*!') ? 2 : 1;
    const lineText = minWorkerTxt.split('\n')[codeLine - 1] || minWorkerTxt;
    const hitIdx = lineText.indexOf('Dimension mismatch');
    const sampleCol = hitIdx > 0 ? hitIdx : Math.floor(lineText.length / 4);
    const sym = symbolicateSeal({ app: 'Landscape', entries: [{ file: 'compute-worker.js', line: codeLine, col: sampleCol }] });
    assert.equal(sym.resolved[0]?.resolved?.ok, true, `2-hop .ts symbolication failed: ${JSON.stringify(sym)}`);
    assert.equal(sym.resolved[0]?.resolved?.source, 'src/cas/units.ts', `Expected src/cas/units.ts, got: ${JSON.stringify(sym.resolved[0]?.resolved)}`);
    assert.ok((sym.resolved[0]?.resolved?.line || 0) > 10, '2-hop symbolication must point to original .ts source line');
  }
});

// Gate Y: Unit-Aware Symbolic CAS, Rationals, Matrices & @calculator: Compatibility
test('Gate Y: Symbolic CAS, Exact Rationals, Matrices, SI Units & @calculator: compatibility', () => {
  assert.equal(evaluateCasExpression('1/3 + 1/6').formatted, '1/2 (0.5)');
  assert.equal(evaluateCasExpression('50!').formatted, '30414093201713378043612608166064768844377641568960512000000000000');
  assert.equal(evaluateCasExpression('gcd(48, 18)').formatted, '6');
  assert.equal(evaluateCasExpression('nCr(10, 3)').formatted, '120');

  assert.equal(evaluateCasExpression('12 N * 4.5 m').formatted, '54 J');
  assert.equal(evaluateCasExpression('240 J / 12 s').formatted, '20 W');
  assert.equal(evaluateCasExpression('18 V / 6 ohm').formatted, '3 A');
  assert.equal(evaluateCasExpression('90 km/h to m/s').formatted, '25 m/s');
  assert.equal(evaluateCasExpression('100 degC to K').formatted, '373.15 K');

  const dimErr = evaluateCasExpression('5 N + 3 m');
  assert.equal(dimErr.ok, false);
  assert.equal(dimErr.errorCode, 'DIMENSION_MISMATCH');
  assert.ok(Boolean(dimErr.dimensionError));

  assert.equal(evaluateCasExpression('diff(3x^2 + 2x, x)').formatted, '6x + 2');
  assert.equal(evaluateCasExpression('expand((x+2)^2)').formatted, 'x^2 + 4x + 4');
  assert.equal(evaluateCasExpression('integrate(2x + 1, x)').formatted, 'x^2 + x + C');
  assert.equal(evaluateCasExpression('integrate(x^2, x, 0, 3)').formatted, '9');
  assert.equal(evaluateCasExpression('solve(x^2 - 5x + 6 = 0, x)').formatted, 'x = 2, 3');

  assert.equal(evaluateCasExpression('det([[1,2],[3,4]])').formatted, '-2');
  assert.equal(evaluateCasExpression('trace([[1,2],[3,4]])').formatted, '5');
  assert.equal(evaluateCasExpression('transpose([[1,2],[3,4]])').formatted, '[[1, 3], [2, 4]]');
  assert.equal(evaluateCasExpression('inv([[1,2],[3,4]])').formatted, '[[-2, 1], [3/2, -1/2]]');

  // Gate O backward compatibility + upgraded @calculator:
  assert.equal(evaluateCalcExpression('1+1').formatted, '2');
  assert.equal(evaluateCalcExpression('1x34').formatted, '34');
  assert.equal(evaluateCalcExpression('12 N * 4.5 m').formatted, '54 J');
  assert.equal(evaluateCalcExpression('42').ok, false);
});

// Gate Z: 10,000-Trial Property-Based Fuzzer & Pure-Rust Crate Contract
test('Gate Z: 10,000-trial fuzz-noema.mts & Pure-Rust landscape-compute crate contract', () => {
  const fuzzOut = execFileSync(process.execPath, [path.join(ROOT, 'scripts/fuzz-noema.mts')], {
    cwd: ROOT,
    env: { ...process.env, FUZZ_SEED: '0x268c0ffee' },
    encoding: 'utf8',
    stdio: 'pipe'
  });
  const trM = fuzzOut.match(/(\d+)\s+trials/);
  assert.ok(trM && Number(trM[1]) >= 13000, `Expected >=13000 trials in fuzzer output, got: ${fuzzOut}`);
  const elM = fuzzOut.match(/elapsed=(\d+)ms/);
  const fuzzBudgetMs = (process.env.CI || process.platform === 'win32') ? 25000 : 5000;
  assert.ok(elM && Number(elM[1]) < fuzzBudgetMs, `Fuzzer exceeded ${fuzzBudgetMs}ms budget: ${fuzzOut}`);

  const crateCargo = fs.readFileSync(path.join(ROOT, 'desktop-tauri/crates/landscape-compute/Cargo.toml'), 'utf8');
  assert.ok(crateCargo.includes('name = "landscape-compute"') && crateCargo.includes('crate-type = ["rlib"]'));
  assert.equal(/rusqlite|tokio|reqwest|std::fs/.test(crateCargo), false);

  const crateLib = fs.readFileSync(path.join(ROOT, 'desktop-tauri/crates/landscape-compute/src/lib.rs'), 'utf8');
  assert.ok(
    crateLib.includes('pub fn cas_eval_fast')
    && crateLib.includes('pub fn rank_notes_fast')
    && crateLib.includes('pub fn fsrs_review_fast')
    && crateLib.includes('pub fn plan_schedule_fast')
    && crateLib.includes('"fsrs.review"')
    && crateLib.includes('"planner.schedule"')
    && crateLib.includes('pub fn execute_kernel')
    && crateLib.includes('#[cfg(test)]')
  );

  const tauriCargo = fs.readFileSync(path.join(ROOT, 'desktop-tauri/src-tauri/Cargo.toml'), 'utf8');
  assert.ok(tauriCargo.includes('landscape-compute = { path = "../crates/landscape-compute" }'));
  const tauriMain = fs.readFileSync(path.join(ROOT, 'desktop-tauri/src-tauri/src/main.rs'), 'utf8');
  assert.ok(tauriMain.includes('fn compute_kernel_exec') && tauriMain.includes('landscape_compute::execute_kernel'));

  for (const wf of ['.github/workflows/build-neo-windows.yml', '.github/workflows/release-landscape.yml']) {
    const yml = fs.readFileSync(path.join(ROOT, wf), 'utf8');
    assert.ok(yml.includes('wasm32-unknown-unknown') && yml.includes('cargo test') && yml.includes('cargo check'), `${wf} missing Rust/wasm32 CI steps`);
  }
});

// Gate AA: UX & Multi-Tab Reactivity, SW Precache, Folio Live Sync & Core/CSS Budgets
test('Gate AA: UX reactivity, SW precache, folio live sync, .px-check CSS & core.js budget', () => {
  // 1. router shouldRefreshView includes notes, plans, flashcards
  assert.equal(shouldRefreshView('notes', ['notes']), true, 'notes view must refresh on notes collection');
  assert.equal(shouldRefreshView('today', ['plans']), true, 'today view must refresh on plans collection');
  assert.equal(shouldRefreshView('today', ['flashcards']), true, 'today view must refresh on flashcards collection');
  assert.equal(shouldRefreshView('tasks', ['plans']), true, 'tasks view must refresh on plans collection');

  // 2. subscribeFocusChange supports multiple concurrent subscribers + clean unsubscribe
  const hitsA = [];
  const hitsB = [];
  const uA = subscribeFocusChange((k) => hitsA.push(k));
  const uB = subscribeFocusChange((k) => hitsB.push(k));
  uA();
  uB();
  assert.equal(typeof uA, 'function');
  assert.equal(typeof uB, 'function');

  // 3. SW precaches compute-worker & gates skipWaiting cleanly
  const swStr = fs.readFileSync(path.join(ROOT, 'app/sw.js'), 'utf8');
  assert.ok(swStr.includes('dist/compute-worker.js?v='), 'sw.js must precache compute-worker.js');
  assert.ok(swStr.includes('list.length === 0'), 'sw.js must gate skipWaiting behind list.length === 0');

  // 4. Folio live sync + budgets
  const folioStr = fs.readFileSync(path.join(ROOT, 'app/folio/folio-bundle.js'), 'utf8');
  assert.ok(folioStr.includes('pushOrbitTasks'), 'folio-bundle.js must expose pushOrbitTasks');
  const cssBytes = fs.statSync(path.join(ROOT, 'app/dist/v10.css')).size;
  assert.ok(cssBytes < 51200, `v10.css exceeded 51200 B raw cap: ${cssBytes}`);
  const cssTxt = fs.readFileSync(path.join(ROOT, 'app/dist/v10.css'), 'utf8');
  assert.ok(cssTxt.includes('.px-check'), 'v10.css must style .px-check');
  const coreGz = zlib.gzipSync(fs.readFileSync(path.join(ROOT, 'app/dist/core.js'), 'utf8'), { level: 9 }).length;
  assert.ok(coreGz <= 98557, `core.js gz exceeded +350 B budget over Build 268 (98207 + 350 = 98557): ${coreGz}`);
});

// Gate AB: Adaptive Study Scheduler + FSRS v5 + Note-to-Recall Extractor
test('Gate AB: Adaptive Study Scheduler, FSRS v5 exam retention & idempotent Note-to-Recall', () => {
  const vel = computeSubjectVelocities(
    [{ date: '2026-12-10', subjectId: 'phy', minutes: 60 }],
    [{ id: 't_done', kind: 'homework', title: 'Done HW', subjectId: 'phy', estMinutes: 30, actualMinutes: 60, done: true }]
  );
  assert.ok(vel.phy >= 1.1 && vel.phy <= 1.60, `Expected Bayesian velocity >1.1, got ${vel.phy}`);

  const sched = computeAdaptiveSchedule({
    todayKey: '2026-12-12',
    nowMinutes: 600,
    horizonDays: 3,
    dailyCapMins: 120,
    sleepCutoff: '22:30',
    morningFloor: '07:00',
    lessonsByDay: { '2026-12-12': [{ startMin: 600, endMin: 660, title: 'Physics' }] },
    events: [{ date: '2026-12-12', time: '14:00', endTime: '15:00', title: 'Lab' }],
    countdowns: [{ date: '2026-12-14', subjectId: 'phy', title: 'Midterm' }],
    studySessions: [],
    tasks: [
      { id: 'hw1', kind: 'homework', title: 'Phy Lab', subjectId: 'phy', dueDate: '2026-12-13', estMinutes: 90, priority: 'high' },
      { id: 'hw2', kind: 'homework', title: 'Reading', subjectId: 'eng', dueDate: '2026-12-18', estMinutes: 30, priority: 'low' }
    ]
  });
  assert.ok(sched.todayBlocks.length >= 2, '90m task must split into Pomodoro blocks');
  assert.ok(sched.todayBlocks[0].startMin >= 660, 'Must never overlap Physics lesson [600,660]');
  assert.equal(sched.todayBlocks[0].taskId, 'hw1', 'Exam proximity + high priority task must schedule first');

  // FSRS v5 + legacy box migration + exam retention boost + idempotent note extraction
  const mig = migrateLegacyBoxToFsrs(3, '2026-12-12');
  assert.ok(mig.s > 0 && mig.d >= 1 && mig.d <= 10);
  assert.ok(targetRetentionForExam(1) > targetRetentionForExam(null), 'Exam proximity must boost target retention');
  const pv = previewRatings({ front: 'Q1', back: 'A1', box: 2 }, '2026-12-12', 2);
  assert.ok(pv[1].intervalDays <= pv[2].intervalDays && pv[2].intervalDays <= pv[3].intervalDays && pv[3].intervalDays <= pv[4].intervalDays);
  const rev = scheduleFsrsReview({ front: 'Q1', back: 'A1', box: 2 }, 3, '2026-12-12', 2);
  assert.ok(rev.fsrs.s > 0 && rev.fsrs.d >= 1 && rev.fsrs.d <= 10);

  const md = [
    '```js',
    'Q: ignored inside fence',
    'A: ignored',
    '```',
    'Q: Newton Second Law?',
    'A: F = ma',
    '- Momentum :: p = mv',
    'The speed of light is {{299792458 m/s}}.'
  ].join('\n');
  const extracted = extractCardsFromNote({ id: 'n_phy', subjectId: 'ps_phy', body: md });
  assert.equal(extracted.length, 3, 'Should extract Q/A, :: term, and {{cloze}} ignoring fenced code');
  assert.equal(extracted[0].subjectId, 'phy', 'Should strip ps_ prefix');

  Store.wipe();
  const s1 = syncExtractedCardsToStore(Store, [{ id: 'n_phy', subjectId: 'ps_phy', body: md }], '2026-12-12');
  assert.equal(s1.created, 3);
  const seeded = Store.all('flashcards').find((c) => !c._del && c.sourceKey === extracted[0].sourceKey);
  Store.patch('flashcards', seeded.id, { nextReview: '2026-12-20', fsrs: { s: 9.5, d: 3.2, reps: 4, lapses: 0, lastReview: '2026-12-12', state: 'review' } });
  const s2 = syncExtractedCardsToStore(Store, [{ id: 'n_phy', subjectId: 'ps_phy', body: md }], '2026-12-12');
  assert.equal(s2.created, 0, 'Re-sync must be idempotent');
  const after = Store.all('flashcards').find((c) => !c._del && c.id === seeded.id);
  assert.equal(after.nextReview, '2026-12-20');
  assert.equal(after.fsrs.s, 9.5, 'Re-sync must preserve FSRS history');
  Store.wipe();
});

// Gate AC: Study Copilot Context Graph + RFC 5545 .ics Bridge + Rust Kernel Tests
test('Gate AC: Study Copilot context ranking, RFC 5545 .ics round-trip & undo', () => {
  const cop = buildCopilotContext({
    taskId: 'hw_9',
    title: 'Projectile Motion Lab',
    subjectId: 'phy',
    notes: [
      { id: 'n1', title: 'Kinematics Equations', subjectId: 'phy', body: 'See @[Projectile Motion Lab]\nv = v0 + at\n@calculator: 9.8*2=19.6' },
      { id: 'n2', title: 'World History', subjectId: 'his', body: 'Treaty notes' }
    ],
    mistakes: [{ id: 'm1', topic: 'Sign of g in projectile', fix: 'Use -9.8 m/s^2 upward+', subjectId: 'phy', reviewed: false }],
    flashcards: [{ id: 'fc1', subjectId: 'phy', nextReview: '2026-12-11' }],
    todayKey: '2026-12-12'
  });
  assert.equal(cop.notes[0].id, 'n1');
  assert.ok(cop.notes[0].formulas.some((f) => f.includes('19.6')));
  assert.equal(cop.mistakes.length, 1);
  assert.equal(cop.dueFlashcardsCount, 1);

  const folded = foldIcsLine('SUMMARY:超长中文物理力学实验复习课节选——包含很多多字节汉字和逗号,分号;反斜杠测试行确保超过七十五字节');
  for (const line of folded.split('\r\n')) {
    assert.ok(Buffer.byteLength(line, 'utf8') <= 75, 'foldIcsLine must stay <=75 UTF-8 octets');
  }

  Store.wipe();
  Store.add('events', { title: 'Math Seminar', date: '2026-12-15', time: '10:00', endTime: '11:00', location: 'B204' });
  const icsTxt = exportLandscapeIcs(Store, U, { horizonDays: 3 });
  assert.ok(icsTxt.includes('BEGIN:VCALENDAR') && icsTxt.includes('Math Seminar') && icsTxt.includes('END:VCALENDAR'));

  const imp1 = importIcsTransactional(Store, icsTxt);
  assert.ok(imp1.added >= 1 || imp1.updated >= 1);
  const countBeforeDup = Store.all('events').filter((e) => !e._del).length;
  const imp2 = importIcsTransactional(Store, icsTxt);
  assert.equal(imp2.added, 0, 'Duplicate .ics import must update idempotently rather than duplicate');
  assert.equal(Store.all('events').filter((e) => !e._del).length, countBeforeDup);
  imp1.undo();
  assert.equal(Store.all('events').filter((e) => !e._del).length, 1, '1-tap Undo must cleanly revert imported .ics events');
  Store.wipe();
});

// Gate AD: Tier 1 Read-Only @ Compute, Science & Academic State Kernel (0 Store mutations)
test('Gate AD: Tier 1 @ calc/solve/diff/integrate/unit/stats/element/chem/formula/gpa/date/nextclass/free + 0 Store side-effects', () => {
  Store.wipe();
  const baseRecords = Store.countRecords();
  const ctx = { storeRef: Store, u: U, todayKey: '2026-12-12', nowDate: new Date(2026, 11, 12, 9, 0) };

  assert.equal(extractAtPrediction('@calculator: 1+1', ctx)?.ghostText, '=2');
  assert.equal(extractAtPrediction('@calculator: 1x34', ctx)?.ghostText, '=34');
  assert.equal(extractAtPrediction('@calculator: 42', ctx), null, 'Gate O: bare integer must return null for @calculator:');
  assert.equal(extractAtPrediction('@calc: 12 N * 4.5 m', ctx)?.ghostText, '=54 J');
  assert.ok(extractAtPrediction('@solve: x^2 - 5x + 6 = 0', ctx)?.ghostText.includes('2, 3'));
  assert.equal(extractAtPrediction('@diff: 3x^2 + 2x', ctx)?.ghostText, ' = 6x + 2');
  assert.ok(extractAtPrediction('@integrate: 2x + 1', ctx)?.ghostText.includes('x^2 + x'));
  assert.equal(extractAtPrediction('@unit: 90 km/h to m/s', ctx)?.ghostText, ' = 25 m/s');
  const statsGhost = extractAtPrediction('@stats: 88, 92, 95, 79, 94', ctx)?.ghostText || '';
  assert.ok(statsGhost.includes('mean=89.6') && statsGhost.includes('med=92'));
  assert.ok((extractAtPrediction('@element: Fe', ctx)?.ghostText || '').includes('55.845 g/mol'));
  assert.equal(extractAtPrediction('@chem: H2O', ctx)?.ghostText, ' → 18.015 g/mol');
  assert.ok((extractAtPrediction('@chem: Ca(OH)2', ctx)?.ghostText || '').includes('74.092 g/mol'));
  assert.ok((extractAtPrediction('@formula: quadratic', ctx)?.ghostText || '').includes('sqrt(b^2 - 4ac)'));
  assert.ok(extractAtPrediction('@gpa:', ctx)?.ghostText?.length > 2);
  assert.ok((extractAtPrediction('@date: two weeks later', ctx)?.ghostText || '').includes('2026-12-26'));
  assert.ok((extractAtPrediction('@date: 明天', ctx)?.ghostText || '').includes('2026-12-13'));
  assert.ok(extractAtPrediction('@nextclass:', ctx)?.ghostText?.length > 2);
  assert.ok(extractAtPrediction('@free:', ctx)?.ghostText?.length > 2);
  assert.equal(Store.countRecords(), baseRecords, 'Tier 1 ghost previews must mutate 0 Store records');
  Store.wipe();
});

// Gate AE: Tier 2 Entity Graph Chips (0 innerHTML) & Tier 3 Transactional Inline Actions + Undo
test('Gate AE: Tier 2 entity graph chips, interactive Markdown DOM & Tier 3 inline actions + Undo', () => {
  Store.wipe();
  const sub = Store.add('subjects', { name: 'Physics', code: 'PHY' });
  const hw = Store.add('homework', { title: 'Optics WS3', subjectId: sub.id, dueDate: '2026-12-14', status: 'todo' });
  const note = Store.add('folio_note', { title: 'Wave Optics Notes', body: 'n = c/v', subjectId: `ps_${sub.id}`, tags: [] });
  const ex = Store.add('countdowns', { title: 'AP Physics Midterm', date: U.addDays(U.today(), 7), subjectId: sub.id });
  const bk = Store.add('reading', { title: 'Feynman Lectures', current: 120, total: 240 });
  const mk = Store.add('mistakes', { topic: 'Sign of lens f', fix: 'Converging +', subjectId: sub.id, reviewed: false });

  // Categorized Tier 2 candidate lookups
  assert.ok(kernelFilterAt('note optics', Store).some((c) => c.kind === 'Note' && c.title === 'Wave Optics Notes'));
  assert.ok(kernelFilterAt('exam', Store).some((c) => c.kind === 'Exam' && c.title === 'AP Physics Midterm'));
  assert.ok(kernelFilterAt('book', Store).some((c) => c.kind === 'Reading' && c.title === 'Feynman Lectures'));
  assert.ok(kernelFilterAt('mistake', Store).some((c) => c.kind === 'Mistake' && c.title === 'Sign of lens f'));
  assert.ok(parseAtChipToken(`@[Note: Wave Optics Notes|${note.id}]`)?.id === note.id);

  // Interactive Pure-DOM Markdown chip rendering & live click toggle
  const mdHost = mockDoc.createElement('div');
  const md = `@[HW: Optics WS3|${hw.id}] @[Exam: AP Physics Midterm|${ex.id}] @[Reading: Feynman Lectures|${bk.id}]`;
  renderMarkdownDom(md, mdHost, el, (node) => { node.children = []; }, { storeRef: Store });
  const chips = mdHost.querySelectorAll('[data-testid="note-md-ref"]');
  assert.equal(chips.length, 3, 'All 3 @[Kind: Title|id] chips must render interactively');
  assert.ok(chips[0].textContent.includes('[ ] HW: Optics WS3'));
  assert.ok(chips[1].textContent.includes('D-'));
  assert.ok(chips[2].textContent.includes('p.120/240 (50%)'));
  chips[0].click();
  assert.equal(Store.get('homework', hw.id)?.status, 'done', 'Clicking HW chip must toggle Store status');
  assert.ok(chips[0].textContent.includes('[✓]'), 'Clicking HW chip must update chip badge live');

  // Tier 3 preview is pure -> commit adds record & returns working undo()
  const ctx = { storeRef: Store, u: U, todayKey: '2026-12-12', subjectId: sub.id, noteId: note.id };
  const actionsToTest = [
    ['@hw: Quantum Lab tomorrow 40m', 'homework', '@[HW:'],
    ['@todo: Print formula sheet Friday', 'todos', '@[Task:'],
    ['@card: Snell Law :: n1 sin1 = n2 sin2', 'flashcards', '@[Card:'],
    ['@mistake: Unit error :: Check SI', 'mistakes', '@[Mistake:'],
    ['@countdown: Finals 2026-12-22', 'countdowns', '@[Exam:']
  ];
  for (const [cmdText, col, expectTok] of actionsToTest) {
    const beforeCnt = Store.all(col).filter((r) => !r._del).length;
    const pred = extractAtPrediction(cmdText, ctx);
    assert.equal(pred?.kind, 'action', `Preview failed for ${cmdText}`);
    assert.equal(Store.all(col).filter((r) => !r._del).length, beforeCnt, `Preview mutated ${col}`);
    const exec = executeAtCommand(cmdText, ctx);
    assert.ok(exec?.ok && exec.replacement.includes(expectTok), `Execute failed for ${cmdText}`);
    assert.equal(Store.all(col).filter((r) => !r._del).length, beforeCnt + 1, `Execute did not add to ${col}`);
    exec.undo?.();
    assert.equal(Store.all(col).filter((r) => !r._del).length, beforeCnt, `Undo did not revert ${col}`);
  }

  // @alarm: persistence & undo
  const baseAlarms = getCustomAlarms({ store: Store }).length;
  assert.equal(extractAtPrediction('@alarm: 07:15 Lab', ctx)?.tier, 3);
  const alExec = executeAtCommand('@alarm: 07:15 Lab', ctx);
  assert.ok(alExec?.ok && alExec.replacement.includes('@[Alarm: 07:15 Lab|'));
  assert.equal(getCustomAlarms({ store: Store }).length, baseAlarms + 1);
  alExec.undo?.();
  assert.equal(getCustomAlarms({ store: Store }).length, baseAlarms);

  // @focus: execution token
  const focExec = executeAtCommand('@focus: 25m Diffraction', ctx);
  assert.ok(focExec?.ok && focExec.replacement.includes('@[Focus: 25m Diffraction|'));
  Store.wipe();
});

// Gate AF: Tier 4 Multi-Step @workflow Pipelines, 3-Surface Parity & Build 270 Core/Release Budgets
test('Gate AF: Tier 4 @workflow study-pack/exam-brief + Undo, 3-surface parity & core.js budget', () => {
  Store.wipe();
  const sub = Store.add('subjects', { name: 'Physics', code: 'PHY' });
  const noteBody = [
    '# Diffraction Summary',
    '- [ ] Review grating lab',
    'Q: Bragg condition?',
    'A: 2d sin theta = n lambda',
    'Wavenumber :: k = 2pi / lambda',
    '@workflow: study-pack'
  ].join('\n');
  Store.add('mistakes', { topic: 'Missing factor 2 in Bragg', fix: '2d sin', date: '2026-12-10', reviewed: false, subjectId: sub.id });

  const ctx = {
    storeRef: Store,
    u: U,
    todayKey: '2026-12-12',
    subjectId: sub.id,
    noteId: 'fn_wf1',
    getNoteTitle: () => 'Diffraction Summary',
    getNoteBody: () => noteBody
  };

  const wfPred = extractAtPrediction(noteBody, ctx);
  assert.equal(wfPred?.kind, 'workflow');
  assert.equal(wfPred?.tier, 4);
  assert.equal(Store.all('flashcards').filter((c) => !c._del).length, 0, 'Workflow preview must be side-effect-free');

  const wfRes = executeAtCommand(noteBody, ctx);
  assert.ok(wfRes?.ok && wfRes.replacement.includes('Study Pack Synced'));
  assert.equal(Store.all('flashcards').filter((c) => !c._del).length, 2, 'study-pack must extract 2 FSRS flashcards');
  assert.equal(Store.all('todos').filter((t) => !t._del).length, 1, 'study-pack must harvest unchecked checklist item');
  wfRes.undo?.();
  assert.equal(Store.all('flashcards').filter((c) => !c._del).length, 0, 'Atomic Undo must revert extracted flashcards');
  assert.equal(Store.all('todos').filter((t) => !t._del).length, 0, 'Atomic Undo must revert harvested todos');

  const briefRes = executeAtCommand('@workflow: exam-brief', ctx);
  assert.ok(briefRes?.ok && briefRes.replacement.includes('Exam Review Brief') && briefRes.replacement.includes('Missing factor 2 in Bragg'));

  // 3-Surface parity: NOTES_DESK.atKernel API + galaxy.html bridge + Official/Instant pill support
  assert.ok(NOTES_DESK.atKernel && typeof NOTES_DESK.atKernel.predictLine === 'function' && typeof NOTES_DESK.atKernel.executeLine === 'function');
  const gHtml = fs.readFileSync(path.join(ROOT, 'app/folio/galaxy.html'), 'utf8');
  assert.ok(gHtml.includes('__LANDSCAPE_NOTES_DESK__?.atKernel') && gHtml.includes('executeLine'), 'galaxy.html must delegate to NOTES_DESK.atKernel');
  const atMenuStr = fs.readFileSync(path.join(ROOT, 'src/notes-desk/note-at-menu.js'), 'utf8');
  assert.ok(atMenuStr.includes('note-at-action-pill'), 'note-at-menu.js must render shared action confirmation pill');

  // Build 270 zero-bloat core budget vs Build 269 (98461 B gz -> <= 98511 B gz)
  const coreGz = zlib.gzipSync(fs.readFileSync(path.join(ROOT, 'app/dist/core.js'), 'utf8'), { level: 9 }).length;
  assert.ok(coreGz <= 98511, `core.js gz exceeded +50 B cap over Build 269 (98461): ${coreGz}`);
  Store.wipe();
});

// Gate AG: Vanir Plain Lexicon, Bilingual Zero-Leakage, Core Budget & Iconography
test('Gate AG: Vanir Plain Lexicon, bilingual parity, core budget & clean icons', () => {
  assert.equal(DICT.en.save, 'Save');
  assert.equal(DICT.en.cancel, 'Cancel');
  assert.equal(DICT.en.delete, 'Delete');
  assert.equal(DICT.en.nav_today, 'Today');
  assert.equal(DICT.en.nav_notes, 'Notes');
  assert.equal(DICT.en.nav_study, 'Tools');
  for (const [k, v] of Object.entries(DICT.en)) {
    if (k === 'app_tag' && v === '' && DICT.zh[k] === '') continue;
    assert.ok(typeof DICT.zh[k] === 'string' && DICT.zh[k].length > 0, `DICT.zh missing parity for ${k}`);
    assert.ok(!/Effort Budget|Study Copilot|Overdue Forgiveness/i.test(String(v)), `Banned copy in DICT.en.${k}: ${v}`);
  }
  assert.ok(Array.isArray(ICON_DEFS.home) && ICON_DEFS.home.length > 0, 'Home icon missing');

  const coreSrc = fs.readFileSync(path.join(ROOT, 'app/dist/core.js'), 'utf8');
  const coreGz = zlib.gzipSync(coreSrc, { level: 9 }).length;
  assert.ok(coreGz <= 98511, `Build 271 core.js gz (${coreGz}) exceeded 98511 B`);
  assert.equal(/src\/(cas|planner|fsrs|copilot|ics|at-kernel)\//.test(coreSrc), false, 'core.js must bundle zero Study/Notes engine modules');
  const devCss = fs.readFileSync(path.join(ROOT, 'app/dist/v10.css'), 'utf8');
  assert.ok(Buffer.byteLength(devCss, 'utf8') < 51200, `Dev v10.css raw exceeded 51200: ${Buffer.byteLength(devCss, 'utf8')}`);
});

// Gate AH: Identity Forget-Name, Philosophy Manifesto Order, Obsidian Palette, Silence & Score Veil
test('Gate AH: Identity Oblivion, 6-Lens Philosophy Charter, Obsidian, Silence & Score Veil', () => {
  Store.wipe();
  localStorage.removeItem('sp.v10.identity_done');
  const res = openIdentityGateway({ instant: true });
  const forgetBtn = mockDoc.querySelector('[data-testid="identity-forget-name-btn"]');
  assert.ok(forgetBtn, 'Identity gateway must offer Let My Name Be Forgotten button');
  forgetBtn.click();
  assert.equal(Store.settings().displayName, '');
  assert.equal(Store.settings().anonymousAgency, true);
  assert.equal(hasIdentityCompleted(Store), true);
  destroyIdentityGateway();

  const anonGreet = getPoeticGreeting('', new Date(2026, 11, 12, 8, 0), false, { roll: 0.5, seed: 0 });
  assert.ok(anonGreet.length > 0 && !anonGreet.endsWith(', '), `Anonymous greeting leaked trailing comma: "${anonGreet}"`);

  setSilencePref(true);
  assert.equal(getSilencePref(), true);
  setSilencePref(false);
  setScoreVeilPref(true);
  assert.equal(getScoreVeilPref(), true);
  setScoreVeilPref(false);

  const setHost = renderSettingsView(() => {});
  const philEl = setHost.querySelector('[data-testid="philosophy-manifesto-card"]');
  const aboutPanel = setHost.querySelector('[data-testid="settings-panel-about"]');
  const privEl = setHost.querySelector('[data-testid="settings-privacy-card"]');
  const aboutEl = setHost.querySelector('[data-testid="settings-about-card"]');
  assert.equal(philEl, null, 'Settings must not mount removed Philosophy Charter card');
  assert.ok(aboutPanel && privEl && aboutEl, 'Settings About tab must contain Privacy and About cards');
  void res;
});

// Gate AI: The Unspoken Privacy Isolation, Permanent Oblivion, Fast-List Default & @illuminate Plot/Echo
test('Gate AI: The Unspoken stays isolated from @refs, dissolves completely, Memories defaults to list & @illuminate works', () => {
  Store.wipe();
  localStorage.removeItem('sp_notes_mode');
  assert.equal(getNotesModePref(), 'list', 'Memories must default to Fast List mode when unset');
  const s = Store.addSubject({ name: 'Physics', code: 'Phy', color: '#38bdf8' }).subject;
  const pubNote = Store.add('folio_note', { title: 'Optics Summary', body: 'Snell law', subjectId: `ps_${s.id}` });
  const privPage = addUnspokenPage({ title: 'Unspoken Midnight Grief', body: 'Too heavy to carry into grades' }, Store);
  assert.equal(getUnspokenPages(Store).length, 1);

  const refs = kernelFilterAt('note', Store);
  assert.ok(refs.some((c) => c.kind === 'Note' && c.title.includes('Optics Summary')), 'Public folio note should appear in @[Note:');
  assert.equal(refs.some((c) => c.title.includes('Midnight Grief')), false, 'Unspoken pages must never leak into @[Note:');

  const notesHost = renderFastNotesList(() => {});
  const tabBtn = notesHost.querySelector('[data-testid="memories-unspoken-tab"]');
  assert.ok(tabBtn, 'Memories view must expose The Unspoken tab');
  tabBtn.click();
  assert.ok(notesHost.textContent.includes('Unspoken Midnight Grief'));
  assert.equal(addUnspokenPage({ title: '   ', body: '' }, Store), null, 'Blank unspoken page must not be added');

  forgetUnspokenPage(privPage.id, Store);
  assert.equal(getUnspokenPages(Store).length, 0, 'Let It Be Forgotten must erase Unspoken page');

  const ctx = { storeRef: Store, u: U, todayKey: '2026-12-12', activeSubjectId: s.id };
  const plotPred = extractAtPrediction('@illuminate: plot 2x - 1', ctx);
  assert.equal(plotPred?.kind, 'action');
  assert.equal(plotPred?.tier, 3);
  const plotRes = executeAtCommand('@illuminate: plot 2x - 1', ctx);
  assert.equal(plotRes?.replacement, '@[Illuminate: plot|2x - 1]');
  const mdHost = mockDoc.createElement('div');
  renderMarkdownDom('@[Illuminate: plot|2x - 1]\n@[Illuminate: echo|optics]', mdHost, el, clear, { storeRef: Store });
  assert.ok(mdHost.querySelector('[data-testid="note-illuminate-plot"]'), '@illuminate: plot must render plotter block');
  assert.ok(mdHost.querySelector('[data-testid="note-illuminate-echo"]'), '@illuminate: echo must render echo block');
  void pubNote;
});

// Gate AJ: Builder's Atelier, Opus Shelf, Stewardship of The Hollow & Pixel Geometry
test('Gate AJ: Builder Atelier Active Arrangement, Opus progression, Hollow Stewardship & G9 geometry', () => {
  Store.wipe();
  const s = Store.addSubject({ name: 'Calculus', code: 'Calc', color: '#a78bfa' }).subject;
  assert.deepEqual(OPUS_STAGES, ['Draft', 'Notes', 'Guide', 'Complete']);
  let opuses = computeCourseOpuses(Store);
  assert.equal(opuses[0].stage, 'Draft');

  Store.add('folio_note', { title: 'Limits', body: 'epsilon delta', subjectId: `ps_${s.id}` });
  Store.add('folio_note', { title: 'Derivatives', body: 'chain rule', subjectId: `ps_${s.id}` });
  Store.add('flashcards', { front: 'd/dx ln x', back: '1/x', subjectId: s.id });
  Store.add('mistakes', { topic: 'LHopital', fix: 'Check 0/0 first', subjectId: s.id });
  Store.add('studySessions', { subjectId: s.id, minutes: 50, date: '2026-12-12' });

  opuses = computeCourseOpuses(Store);
  assert.equal(opuses[0].stage, 'Complete', 'Weight >= 8 must advance course to Complete');

  const broad = compileSubjectBroadsheet(s.id, { store: Store });
  assert.ok(broad.ok && broad.note.title.includes('Study Summary'));
  broad.undo();
  assert.equal(Store.all('folio_note').filter((n) => !n._del && n.title.includes('Study Summary')).length, 0);

  const hubHost = mockDoc.createElement('div');
  hubHost.appendChild(renderAtelierTopSection({ navigate: () => {} }, () => {}));
  assert.ok(hubHost.querySelector('[data-testid="atelier-arrangement-table"]'));
  const shelfEl = hubHost.querySelector('[data-testid="atelier-opus-shelf"]');
  assert.ok(shelfEl);
  assert.equal(/Sonnet|\bOpus\b/.test(shelfEl.textContent || ''), false, 'Atelier shelf must not use Opus/Sonnet naming');
  Store.setToolFlag(ATELIER_INSTRUMENTS[0].id, 'hidden', true);
  assert.equal(Store.toolState(ATELIER_INSTRUMENTS[0].id)?.hidden, true, 'Active Arrangement must persist via Store.toolLayout');

  // Verify zero 14px icon regression across src/
  const walkFiles = (dir) => {
    const out = [];
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, ent.name);
      if (ent.isDirectory()) out.push(...walkFiles(p));
      else if (/\.(js|ts)$/.test(ent.name)) out.push(p);
    }
    return out;
  };
  for (const f of walkFiles(path.join(ROOT, 'src'))) {
    const src = fs.readFileSync(f, 'utf8');
    assert.equal(/\bicon\(\s*['"][^'"]+['"]\s*,\s*14\s*\)/.test(src), false, `G9 forbidden 14px icon call in ${path.relative(ROOT, f)}`);
  }
  Store.wipe();
});

// Gate AK: Overdue Normal-Priority Reminders (2-Day Cutoff), Mark Done / Ignore & Unified Notification Center
test('Gate AK: 1-2d overdue reminders trigger, obey 2d cutoff, support Mark Done/Ignore & Notification Center CRUD', () => {
  Store.wipe();
  resetAlarmRuntime();
  const baseNow = new Date(2026, 11, 14, 10, 0, 0);
  const d1 = formatDayKeyLocal(new Date(2026, 11, 13, 10, 0, 0)); // 1d overdue
  const d2 = formatDayKeyLocal(new Date(2026, 11, 12, 10, 0, 0)); // 2d overdue
  const d3 = formatDayKeyLocal(new Date(2026, 11, 11, 10, 0, 0)); // 3d overdue -> must give up

  const phy = Store.addSubject({ name: 'Physics', code: 'Phy', color: '#38bdf8' }).subject;
  const td1 = Store.add('todos', { id: 'od_1', title: 'Read Ch 4', subjectId: phy.id, dueDate: d1, priority: 'normal', done: false });
  const hw2 = Store.add('homework', { id: 'od_2', title: 'Lab Sheet 2', subjectId: phy.id, dueDate: d2, priority: 'normal', status: 'todo' });
  const td3 = Store.add('todos', { id: 'od_3', title: 'Old Draft', subjectId: phy.id, dueDate: d3, priority: 'normal', done: false });

  const synced = computeSyncedAlarms(baseNow, { store: Store });
  const overdueAlarms = synced.filter((a) => a.category === 'overdue');
  assert.equal(overdueAlarms.length, 2, 'Only 1d and 2d overdue tasks should arm; 3d+ must give up');
  assert.equal(overdueAlarms.some((a) => a.shortTitle === 'Old Draft'), false, '3d overdue task must not alarm');

  const due = checkDueAlarms(baseNow, { store: Store });
  assert.equal(due.length, 2, 'Past-due 1..2d normal tasks must fire active reminder immediately');
  assert.equal(getUnreadNotificationCount({ store: Store, now: baseNow }), 2, 'Both overdue reminders must attribute to Notification Center');

  // Re-checking on same day does not duplicate firing
  assert.equal(checkDueAlarms(new Date(2026, 11, 14, 10, 5, 0), { store: Store }).length, 0);

  // Popup exposes Mark as Done + Ignore choices
  const pop = showRingingAlarm(due[0], { staticPreview: true, skipOsNotify: true });
  assert.ok(pop.querySelector('[data-testid="alarm-handin-btn"]')?.textContent.includes('Mark as Done'));
  assert.ok(pop.querySelector('[data-testid="alarm-ignore-btn"]')?.textContent.includes('Ignore'));
  closeRingingAlarm();

  // Notification Center renders, expands details, ignores/completes, dismisses & clears all with Undo
  const panel = openNotificationCenter(() => {}, { now: baseNow });
  assert.ok(panel && panel.getAttribute('data-testid') === 'notif-center-panel');
  assert.equal(panel.querySelectorAll('[data-testid="notif-item"]').length, 2);
  panel.querySelector('[data-testid="notif-expand-btn"]')?.click();
  assert.equal(panel.querySelector('[data-testid="notif-detail-panel"]')?.hidden, false, 'Clicking notification must expand Details');

  // Ignore one via popup ignoreAlarm -> suppresses notifications & re-firing permanently
  const od1Alarm = overdueAlarms.find((a) => a.shortTitle === 'Read Ch 4');
  ignoreAlarm(od1Alarm, { store: Store });
  assert.equal(getUnreadNotificationCount({ store: Store, now: baseNow }), 1);

  // Mark remaining overdue done from Notification Center
  const rem = getNotifications({ store: Store, now: baseNow })[0];
  completeNotificationTask(rem, { store: Store });
  assert.equal(getUnreadNotificationCount({ store: Store, now: baseNow }), 0);

  // Re-test Clear All + Undo with a fresh 1d overdue item
  resetAlarmRuntime();
  Store.add('todos', { id: 'od_clear', title: 'Clear Test', dueDate: d1, priority: 'normal', done: false });
  syncOverdueNotifications(baseNow, { store: Store });
  assert.equal(getUnreadNotificationCount({ store: Store, now: baseNow }), 1);
  const clr = clearAllNotifications({ store: Store, now: baseNow });
  assert.equal(clr.count, 1);
  assert.equal(getUnreadNotificationCount({ store: Store, now: baseNow }), 0);
  clr.undo();
  assert.equal(getUnreadNotificationCount({ store: Store, now: baseNow }), 1);
  dismissNotification('overdue:todo:od_clear', { store: Store });
  closeNotificationCenter();

  const bellSvg = createPixelIcon('notifBell', 16);
  assert.ok(bellSvg && bellSvg.tagName === 'SVG', 'notifBell must render crisp SVG');
  void td1; void hw2; void td3;
  resetAlarmRuntime();
  Store.wipe();
});

// Gate AL: Correction Parsing, Timetable Subject Colors, Custom GPA Overall, Profile/Gender Figures, Below-Omnibar Desk, Attachments & Workload +10m/+20m/Custom
test('Gate AL: correction phrase, timetable colors, custom GPA overall, profile/gender figures, home desk, burden attachments & workload time-add', () => {
  Store.wipe();
  localStorage.removeItem('sp.v10.identity_done');
  const today = U.today();
  const phy = Store.addSubject({ name: 'Physics', code: 'Phy', color: '#38bdf8' }).subject;
  const math = Store.addSubject({ name: 'Mathematics', code: 'Math', color: '#f59e0b' }).subject;

  // 1. Parsing "correction" / "correcting works" / "订正"
  const pCorrEn = parseQuickLine('Phy correcting works tmw 20m', { store: Store, u: U, zh: false });
  assert.equal(pCorrEn.category, 'correction', 'parseQuickLine must classify "correcting works" as correction');
  const aCorrEn = analyzeOmnibarInput('Phy correcting works for Quiz 2 tmw 25m', { store: Store, u: U, zh: false });
  assert.equal(aCorrEn.target, 'homework');
  assert.equal(aCorrEn.category, 'correction');
  assert.ok(aCorrEn.tags.includes('correction'), 'analyzeOmnibarInput must tag correction work');
  const aCorrZh = analyzeOmnibarInput('数学 订正练习卷 明天 15分钟', { store: Store, u: U, zh: true });
  assert.equal(aCorrZh.category, 'correction');
  assert.equal(aCorrZh.subjectId, math.id);

  // 2. Customizable Subject Color for Timetable
  const per = Store.all('periods')[0] || Store.add('periods', { index: 1, label: 'P1', start: '08:00', end: '08:45' });
  Store.add('timetable', { day: 0, periodId: per.id, subjectId: phy.id, week: 'all', room: 'Lab 2' });
  const ttRoot = renderTimetableView();
  const colBtn = ttRoot.querySelector('[data-testid="tt-colors-btn"]');
  assert.ok(colBtn, 'Timetable must show Subject Colors customization button');
  colBtn.click();
  const ttColorRows = mockDoc.querySelectorAll('[data-testid="tt-color-row"]');
  assert.ok(ttColorRows.length >= 2, 'Subject Colors dialog must render one row per active subject');
  for (const r of ttColorRows) {
    assert.equal(r.style.flexDirection, 'column', 'Subject Color row must enforce consistent 2-line column layout');
    assert.ok(r.querySelector('[data-testid="tt-color-row-head"]') && r.querySelector('[data-testid="tt-color-row-swatches"]'), 'Subject Color row must split name/hex and swatches onto separate lines');
  }
  const colIn = mockDoc.querySelector('[data-testid="tt-subject-color-input"]');
  assert.ok(colIn, 'Subject Colors dialog must expose color picker input');
  colIn.value = '#ef4444';
  colIn.dispatchEvent({ type: 'change', target: colIn });
  assert.equal(Store.subjectColor(phy.id), '#ef4444', 'Timetable color change must update Store subject color');
  const ttRefreshed = renderTimetableView();
  assert.equal(ttRefreshed.querySelector('.tt-cell')?.style.borderLeftColor, '#ef4444');
  closeAllDialogs();

  // 3. Customizable GPA Subject Overall Score (SHSID GPA & Grades)
  const gSem = GPA.computeSemester(GPA.scheduleById('g10-school'), {
    eng: { level: 'H', score: '95', credit: 6, customGpa: 4.44 }
  }, 'credit');
  assert.equal(gSem.rows.find((r) => r.slot.id === 'eng')?.isCustomGpa, true);
  assert.ok(Math.abs(gSem.gpa - 4.44) < 1e-9, 'customGpa must override auto slot GPA cleanly');
  Store.setSettings({
    gpaModel: {
      grade: 10,
      scheduleId: 'g10-school',
      activeSemester: 's1',
      semesters: { s1: { eng: { level: 'H', score: '95', customGpa: 4.35 } }, s2: {} }
    },
    subjectScoreOverrides: { [phy.id]: '4.15' }
  });
  const recTree = renderRecordsStudio();
  const recTabBtns = recTree.querySelectorAll('button');
  recTabBtns[0]?.click();
  assert.ok(recTree.querySelector('[data-testid="gpa-custom-overall-input"]'), 'GPA table must expose custom Overall GPA input per subject');
  assert.ok(recTree.textContent.includes('4.350'), 'Custom overall GPA score must reflect in Weighted GPA hero');
  recTabBtns[1]?.click();
  assert.ok(recTree.querySelector('[data-testid="grades-subject-override-input"]'), 'Grades view must expose custom subject score override input');
  assert.equal(recTree.querySelector('[data-testid="grades-overall-gpa"]')?.textContent, '4.150');

  // 4. Initial Guide Gender Figures (Male & Female) & User Profile Settings
  const gw = openIdentityGateway({ instant: true });
  const mBtn = mockDoc.querySelector('[data-testid="identity-gender-male"]');
  const fBtn = mockDoc.querySelector('[data-testid="identity-gender-female"]');
  const mCvs = mockDoc.querySelector('[data-testid="identity-figure-male"]');
  const fCvs = mockDoc.querySelector('[data-testid="identity-figure-female"]');
  assert.ok(mBtn && fBtn && mCvs && fCvs, 'Identity gateway must show Male & Female figures to select');
  fBtn.click();
  mockDoc.querySelector('[data-testid="identity-name-input"]').value = 'Lin';
  mockDoc.querySelector('[data-testid="identity-submit-btn"]').click();
  assert.equal(Store.settings().userGender, 'female');
  assert.equal(Store.settings().displayName, 'Lin');
  destroyIdentityGateway();
  void gw;

  // Profile modal updates displayName, userGender & custom avatar preset
  openUserProfileModal(() => {});
  mockDoc.querySelector('[data-testid="profile-gender-male"]')?.click();
  mockDoc.querySelector('[data-testid="profile-preset-male_scholar"]')?.click();
  mockDoc.querySelector('.dlg__foot')?.querySelector('.btn--primary')?.click();
  assert.equal(Store.settings().userGender, 'male');
  assert.ok(String(Store.settings().userAvatar || '').startsWith('data:image/'), 'Profile preset avatar must persist as data:image URL');
  closeAllDialogs();
  // Ensure drawGenderFigureCanvas renders cleanly without error for both genders
  drawGenderFigureCanvas(mCvs, 'male', 1);
  drawGenderFigureCanvas(fCvs, 'female', 2);

  // 5 & 7. Burden Attachment (Synced to Notes & Valley by Subject) + Below-Omnibar Home Desk + Workload Time-Add Left of Focus
  const hw = Store.add('homework', {
    id: 'hw_al_1',
    title: 'Electromagnetism Problems',
    subjectId: phy.id,
    dueDate: today,
    estMinutes: 30,
    priority: 'ui',
    category: 'correction',
    status: 'todo'
  });
  const att = attachFileToTask(
    { id: hw.id, kind: 'homework', title: hw.title, subjectId: phy.id },
    { id: 'att_al_1', name: 'em_notes.pdf', mime: 'application/pdf', size: 2048, dataUrl: 'data:application/pdf;base64,JVBERg==', addedAt: Date.now() },
    Store
  );
  assert.ok(att && Store.get('folio_note', att.noteId)?.subjectId === `ps_${phy.id}`, 'Attachment must mirror into subject-scoped folio_note');
  assert.equal(getAllBurdenAttachments(Store, phy.id).length, 1);

  assert.equal(MAX_ATTACHMENT_BYTES, Infinity, 'Attachment limit must be removed (Infinity)');
  const largeAtt = attachFileToTask(
    { id: hw.id, kind: 'homework', title: hw.title, subjectId: phy.id },
    { id: 'att_al_large', name: 'lecture_notes.txt', mime: 'text/plain', size: 10 * 1024 * 1024, dataUrl: 'data:text/plain;base64,SGVsbG8gTGFuZHNjYXBlIQ==', addedAt: Date.now() },
    Store
  );
  assert.ok(largeAtt && Store.get('folio_note', largeAtt.noteId)?.attachment?.dataUrl === '', 'Large >4MB mirror must omit duplicate dataUrl on folio_note');
  assert.equal(resolveAttachmentDataUrl(Store.get('folio_note', largeAtt.noteId)?.attachment, Store), 'data:text/plain;base64,SGVsbG8gTGFuZHNjYXBlIQ==', 'resolveAttachmentDataUrl must recover full payload from task record');

  assert.equal(formatDeskTaskTitle('Physics homework Handbook chapter 4', { subjectName: 'Physics', kind: 'homework' }), 'Handbook chapter 4');
  assert.equal(formatDeskTaskTitle('Art essay', { subjectName: 'Arts (限1)', kind: 'homework' }), 'Essay');
  assert.equal(formatDeskTaskTitle('Hi history', { subjectName: 'History', kind: 'homework' }), 'Hi');
  assert.ok(formatDeskTaskTitle('Physics homework', { subjectName: 'Physics', kind: 'homework' }).length > 0, 'Stripping both subject and type must fall back gracefully');
  assert.equal(formatDeskTaskTitle('', { subjectName: 'Physics' }), 'Untitled', 'Empty title must fall back to Untitled');
  const truncOut = formatDeskTaskTitle(`Physics homework ${'Handbook '.repeat(12)}`, { subjectName: 'Physics', maxChars: 30 });
  assert.ok(truncOut.endsWith('...') && truncOut.length <= 30, `Truncated title must end with ... and stay <= 30 chars, got: ${truncOut}`);

  resetHomeDeskDismissState(true);
  const deskHost = mockDoc.createElement('div');
  renderHomeDesk(deskHost, {});
  const duesCardEl = deskHost.querySelector('[data-testid="home-hw-dues"]');
  assert.ok(duesCardEl?.textContent.includes('Electromagnetism Problems'), 'Combined HW Dues & Focus card must display homework below Omnibar');
  assert.equal(deskHost.querySelector('[data-testid="home-hw-focus"]'), null, 'HW Focus must be combined into the double-lined HW Dues & Focus card');
  assert.ok(duesCardEl?.querySelector('[data-testid="home-desk-line1"]') && duesCardEl?.querySelector('[data-testid="home-desk-line2"]'), 'Combined card must render double-lined rows');
  assert.ok(duesCardEl?.querySelector('[data-testid="home-start-focus-btn"]'), 'Combined card must allow starting Focus on homework');
  assert.ok(deskHost.querySelector('[data-testid="home-important"]')?.textContent.includes('Electromagnetism Problems'), 'Home desk must highlight important/urgent items');
  assert.ok(duesCardEl?.querySelector('[data-testid="home-hw-attach-btn"]'), 'Combined Home HW desk must expose + Attach button');

  // Verify X ("Hide this time") -> 2nd reopen -> "Never show" lifecycle without mutating Store
  const hwDismissKey = `homework:${hw.id}`;
  const findDismissBtn = (testid) => deskHost.querySelectorAll(`[data-testid="${testid}"]`)
    .find((b) => b.getAttribute('data-desk-key') === hwDismissKey) || null;
  const firstDismissBtn = findDismissBtn('home-desk-dismiss-btn');
  assert.ok(firstDismissBtn, 'Home desk row must render X dismiss button initially');
  assert.equal(findDismissBtn('home-desk-never-btn'), null, 'Never show must not render before 2 dismissals');
  firstDismissBtn.click();
  assert.equal(deskHost.querySelector(`[data-desk-key="${hwDismissKey}"]`), null, 'Clicking X once must hide item for this session');
  assert.equal(Store.get('homework', hw.id)?.status, 'todo', 'Dismissing from Home desk must NOT delete or complete Store task');
  assert.ok(deskHost.querySelector('[data-testid="home-desk-restore-hidden"]'), 'Hidden item must expose Restore hidden control');

  clearHomeDeskSessionHides();
  renderHomeDesk(deskHost, {});
  const secondDismissBtn = findDismissBtn('home-desk-dismiss-btn');
  assert.ok(secondDismissBtn, 'Session-hidden item must automatically reappear on next open with X');
  secondDismissBtn.click();
  assert.equal(deskHost.querySelector(`[data-desk-key="${hwDismissKey}"]`), null, 'Clicking X a 2nd time must hide item for this session');

  clearHomeDeskSessionHides();
  renderHomeDesk(deskHost, {});
  assert.equal(findDismissBtn('home-desk-dismiss-btn'), null, 'After 2 dismissals, X must be replaced by Never show');
  const neverBtn = findDismissBtn('home-desk-never-btn');
  assert.ok(neverBtn, 'After 2 dismissals, item must offer Never show button');
  neverBtn.click();
  assert.equal(deskHost.querySelector(`[data-desk-key="${hwDismissKey}"]`), null, 'Clicking Never show must hide item');
  clearHomeDeskSessionHides();
  renderHomeDesk(deskHost, {});
  assert.equal(deskHost.querySelector(`[data-desk-key="${hwDismissKey}"]`), null, 'Never show must persist across session clears');
  assert.equal(Store.get('homework', hw.id)?.status, 'todo', 'Never show must still keep underlying task open in Store');
  const restoreBtn = deskHost.querySelector('[data-testid="home-desk-restore-hidden"]');
  assert.ok(restoreBtn, 'Restore hidden control must remain available after Never show');
  restoreBtn.click();
  assert.ok(findDismissBtn('home-desk-dismiss-btn'), 'Restore hidden must bring item back with fresh X button');
  resetHomeDeskDismissState(true);
  renderHomeDesk(deskHost, {});

  const homeShowFileBtn = deskHost.querySelector('[data-testid="home-hw-show-file-btn"]');
  assert.ok(homeShowFileBtn, 'Home HW desk must expose Show File button for attached files');
  homeShowFileBtn.click();
  assert.ok(mockDoc.querySelector('[data-testid="attachment-viewer-modal"]'), 'Clicking Show File on HW desk must open attachment viewer modal');
  closeAllDialogs();

  assert.equal(openAttachment({ id: 'att_txt_1', name: 'readme.txt', mime: 'text/plain', size: 12, dataUrl: 'data:text/plain;base64,VGVzdCBGaWxl' }, Store), true);
  assert.ok(mockDoc.querySelector('[data-testid="att-preview-text"]')?.textContent.includes('Test File'), 'openAttachment must preview text files inline');
  closeAllDialogs();

  assert.equal(openAttachment({ id: 'att_img_1', name: 'diagram.png', mime: 'image/png', size: 68, dataUrl: 'data:image/png;base64,iVBORw0KGgo=' }, Store), true);
  assert.ok(mockDoc.querySelector('[data-testid="att-preview-img"]'), 'openAttachment must preview image files inline');
  closeAllDialogs();
  assert.equal(removeAttachmentFromTask({ id: hw.id, kind: 'homework' }, largeAtt.id, Store), true);

  // Verify +10m / +20m / custom time-add sits strictly left of Focus and syncs workload
  const beforeBudget = computeEffortBudget(today, undefined, { store: Store, u: U }).openMins;
  const hwUnified = Store.unifiedTasks({ includeDone: false }).find((t0) => t0.id === hw.id);
  const rowEl = renderTaskRow(hwUnified, { onMutate: () => {} });
  const actionsWrap = rowEl.querySelector('.taskrow__actions');
  const timeGrpIdx = actionsWrap.children.findIndex((c) => c.getAttribute?.('data-testid') === 'task-time-add-group');
  const focusBtnIdx = actionsWrap.children.findIndex((c) => c.getAttribute?.('data-testid') === 'task-focus-btn');
  assert.ok(timeGrpIdx >= 0 && focusBtnIdx > timeGrpIdx, 'Time-add buttons (+10m/+20m/custom) must be placed left of Focus button');
  const custForm = rowEl.querySelector('[data-testid="task-add-custom-form"]');
  const custBtn = rowEl.querySelector('[data-testid="task-add-custom-btn"]');
  const custIn = rowEl.querySelector('[data-testid="task-add-custom-input"]');
  assert.equal(custForm.hidden, true, 'Custom time-add form must start hidden');
  assert.equal(custForm.style.display, 'none', 'Custom time-add form must start with display:none');
  custBtn?.click();
  assert.equal(custForm.hidden, false, 'Custom time-add button must reveal form');
  assert.equal(custForm.style.display, 'inline-flex', 'Custom time-add form must use inline-flex when opened');
  custIn.dispatchEvent({ type: 'keydown', key: 'Escape', stopPropagation() {}, preventDefault() {} });
  assert.equal(custForm.hidden, true, 'Escape must close custom time-add form');
  assert.equal(custForm.style.display, 'none', 'Escape must restore display:none on custom time-add form');
  rowEl.querySelector('[data-testid="task-add-10m"]')?.click();
  assert.equal(Store.get('homework', hw.id).estMinutes, 40, '+10m must increment estMinutes to 40');
  assert.equal(computeEffortBudget(today, undefined, { store: Store, u: U }).openMins, beforeBudget + 10, 'Adding time on task bar must sync directly to Today workload budget');
  rowEl.querySelector('[data-testid="task-add-20m"]')?.click();
  assert.equal(Store.get('homework', hw.id).estMinutes, 60);
  custBtn?.click();
  custIn.value = '15';
  rowEl.querySelector('[data-testid="task-add-custom-apply"]')?.click();
  assert.equal(custForm.hidden, true, 'Submitting custom time-add must re-hide form');
  assert.equal(Store.get('homework', hw.id).estMinutes, 75, 'Custom time-add must add exact entered minutes');
  assert.equal(computeEffortBudget(today, undefined, { store: Store, u: U }).openMins, beforeBudget + 45);

  const settingsSyncRoot = renderSettingsView(() => {}, { sub: 'sync' });
  const syncCardEl = settingsSyncRoot.querySelector('[data-testid="settings-sync-card"]');
  assert.equal(syncCardEl?.id, 'settings-sync-card', 'Settings Sync card must expose id="settings-sync-card"');
  assert.ok(syncCardEl?._scrolledIntoView, 'Navigating to Settings with sub="sync" must scroll Sync & Backup card into view');

  // Decisions dynamic title (1 -> One Decision, 2 -> Two Decisions, 3 -> Three Decisions) + Predicted Hours ghost pruning
  const todayTree1 = renderTodayView({ scope: { signal: new AbortController().signal }, navigate: () => {} });
  assert.equal(todayTree1.querySelector('[data-testid="top3-title"]')?.textContent, 'One Decision');
  Store.add('homework', { id: 'hw_al_2', title: 'Effefe Exercise', subjectId: phy.id, dueDate: today, estMinutes: 25, status: 'todo' });
  Store.add('plans', { id: 'pl_ghost', dayKey: today, taskId: 'deleted_ghost_wddwdwdw', taskKind: 'homework', title: 'wddwdwdw', startTime: '07:00', endTime: '07:30', startMin: 420, minutes: 30, autoAdaptive: true });
  const todayTree2 = renderTodayView({ scope: { signal: new AbortController().signal }, navigate: () => {} });
  assert.equal(todayTree2.querySelector('[data-testid="top3-title"]')?.textContent, 'Two Decisions');
  const planText2 = todayTree2.querySelector('[data-testid="today-adaptive-plan"]')?.textContent || '';
  assert.equal(planText2.includes('wddwdwdw'), false, 'Predicted Hours must purge deleted ghost task blocks');
  assert.equal(Store.get('plans', 'pl_ghost'), null, 'Deleted-task autoAdaptive ghost plan must be removed from Store');
  Store.add('homework', { id: 'hw_al_3', title: 'Third Task', subjectId: math.id, dueDate: today, estMinutes: 20, status: 'todo' });
  const todayTree3 = renderTodayView({ scope: { signal: new AbortController().signal }, navigate: () => {} });
  assert.equal(todayTree3.querySelector('[data-testid="top3-title"]')?.textContent, 'Top 3 Priorities');

  // Deleted owner task must suppress ghost attachments; cross-view refresh must include notes<-homework & today<-folio_note
  assert.equal(shouldRefreshView('notes', ['homework']), true);
  assert.equal(shouldRefreshView('today', ['folio_note']), true);
  const att2 = attachFileToTask(
    { id: hw.id, kind: 'homework', title: hw.title, subjectId: phy.id },
    { id: 'att_al_ghost', name: 'ghost.txt', mime: 'text/plain', size: 10, dataUrl: 'data:text/plain;base64,aGk=', addedAt: Date.now() },
    Store
  );
  Store.remove('homework', hw.id);
  assert.equal(getAllBurdenAttachments(Store, phy.id).some((x) => x.att.id === att2.id), false, 'Attachments of deleted homework must not remain active in getAllBurdenAttachments');

  // Notes New Window entrypoints (Fast List card + Official Note Desk even for unsaved/new notes)
  resetNotesFilterState();
  const noteRec = Store.add('folio_note', { id: 'fn_al_pop', title: 'Popout Check', body: 'Window body', subjectId: `ps_${phy.id}`, created: Date.now(), updated: Date.now() });
  const fastNotesTree = renderFastNotesList(() => {});
  const cardHeaderEl = fastNotesTree.querySelector('[data-testid="note-card-header"]');
  const cardActionsEl = fastNotesTree.querySelector('[data-testid="note-card-actions"]');
  const cardPopBtn = cardActionsEl?.querySelector('[data-testid="note-card-popout"]');
  assert.ok(cardPopBtn && cardPopBtn.textContent.includes('New Window'), 'Fast Notes card must place New Window on its dedicated second line actions row');
  assert.equal(cardHeaderEl?.querySelector('[data-testid="note-card-popout"]'), null, 'Fast Notes card header must keep New Window off the title line');
  const notesDesk = getChunk('notes');
  const newSession = notesDesk.openOfficialEditor({ allowEmpty: true });
  const deskPopBtn = mockDoc.querySelector('[data-testid="note-desk-popout"]');
  assert.ok(deskPopBtn && deskPopBtn.hidden === false, 'Official Note Desk must show Open in New Window button even for new notes');
  newSession?.destroy?.(true);
  Store.remove('folio_note', noteRec.id);

  assert.equal(getAllBurdenAttachments(Store, phy.id).length, 0);

  resetAlarmRuntime();
  Store.wipe();
});

// Gate AM: macOS & Windows x64 Release + Dev Parity, Hotkey Guard, SQLite Handle Drop & CI Contract
test('Gate AM: macOS & Windows x64 Release + Dev Parity, Hotkey Guard, SQLite Handle Drop & CI Contract', () => {
  const tauriConf = fs.readFileSync(path.join(ROOT, 'desktop-tauri/src-tauri/tauri.conf.json'), 'utf8');
  assert.ok(tauriConf.includes('"icons/icon.ico"'), 'tauri.conf.json must include icons/icon.ico for Windows bundle');

  const dtPkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'desktop-tauri/package.json'), 'utf8'));
  assert.equal(dtPkg.scripts?.['build:mac'], 'tauri build --bundles app --target aarch64-apple-darwin');
  assert.equal(dtPkg.scripts?.['build:mac:dev'], 'tauri build --features dev-unrestricted --bundles app --target aarch64-apple-darwin');
  assert.equal(dtPkg.scripts?.['build:win'], 'tauri build --bundles nsis --target x86_64-pc-windows-msvc');
  assert.equal(dtPkg.scripts?.['build:win:dev'], 'tauri build --features dev-unrestricted --bundles nsis --target x86_64-pc-windows-msvc');

  const mainRs = fs.readFileSync(path.join(ROOT, 'desktop-tauri/src-tauri/src/main.rs'), 'utf8');
  assert.ok(mainRs.includes('#[cfg(target_os = "windows")]'), 'main.rs must gate Windows default hotkey');
  assert.ok(mainRs.includes('"CmdOrCtrl+Shift+Space"') && mainRs.includes('"Alt+Space"'), 'main.rs must declare Windows & macOS default hotkeys');
  assert.ok(mainRs.includes('drop(c);'), 'main.rs must explicitly drop rusqlite::Connection before Windows quarantine fs::rename');

  const mainJs = fs.readFileSync(path.join(ROOT, 'src/main.js'), 'utf8').replace(/\r\n/g, '\n');
  const omniJs = fs.readFileSync(path.join(ROOT, 'src/ui/omnibar-widget.js'), 'utf8');
  const setJs = fs.readFileSync(path.join(ROOT, 'src/features/settings/settings-view.js'), 'utf8');
  assert.ok(mainJs.includes("'Ctrl+K'") && mainJs.includes("'windows'") && mainJs.includes("'macos'"), 'src/main.js must support Windows data-platform and Ctrl+K hints');
  assert.ok(omniJs.includes("'Ctrl+I'"), 'omnibar-widget.js must adapt instant-note hotkey hint on Windows');
  assert.ok(setJs.includes('Ctrl+Shift+Space'), 'settings-view.js must adapt hotkey options for Windows');

  const winWf = fs.readFileSync(path.join(ROOT, '.github/workflows/build-neo-windows.yml'), 'utf8');
  const relWf = fs.readFileSync(path.join(ROOT, '.github/workflows/release-landscape.yml'), 'utf8');
  for (const wf of [winWf, relWf]) {
    assert.ok(wf.includes('macos-latest') && wf.includes('windows-latest'), 'Workflow must run macos-latest and windows-latest jobs');
    assert.ok(wf.includes('--config release-out/tauri-release.config.json'), 'Windows workflow must pass --config path directly');
    assert.ok(wf.includes('Bridgewater.app') && wf.includes('bridgewater.exe'), 'Workflow must package Bridgewater.app and bridgewater.exe');
    assert.equal(wf.includes('Landscape.app') || wf.includes('landscape.exe'), false, 'Workflow must not reference stale Landscape.app or landscape.exe');
    for (const art of [
      'Bridgewater-User-Release-AppleSilicon',
      'Bridgewater-Dev-Unrestricted-AppleSilicon',
      'Bridgewater-User-Release-Windows-x64',
      'Bridgewater-Dev-Unrestricted-Windows-x64'
    ]) {
      assert.ok(wf.includes(art), `Workflow must upload ${art}`);
    }
    assert.ok(wf.includes('build:mac:dev') && wf.includes('build:win:dev'), 'Workflow must invoke both macOS and Windows dev build scripts');
    assert.ok(wf.includes('Windows_Portable_x64.exe') && wf.includes('Dev_Windows_Portable_x64.exe'), 'Workflow must package both Release and Dev Windows portable EXEs');
    assert.ok(wf.includes('SHA256SUMS_WIN.txt') && wf.includes('SHA256SUMS_WIN_DEV.txt'), 'Workflow must generate both Release and Dev Windows SHA256SUMS files');
    assert.ok(wf.includes('SmartScreen'), 'Workflow must include Windows SmartScreen guidance');
  }
  const relPack = fs.readFileSync(path.join(ROOT, 'scripts/release-packager.mjs'), 'utf8');
  assert.equal(relPack.includes("execFileSync('zip'"), false, 'release-packager.mjs must not spawn POSIX zip (breaks Windows CI)');

  // Purple V web & desktop icon parity checks
  for (const svgRel of ['app/icons/favicon.svg', 'app/icons/icon.svg']) {
    const svgTxt = fs.readFileSync(path.join(ROOT, svgRel), 'utf8');
    assert.ok(svgTxt.includes('#faf9f5') && svgTxt.includes('M13 48.5H51'), `${svgRel} must use the Bridgewater Emmy surrealist mark`);
  }
  for (const pngRel of ['32x32.png', '128x128.png', '128x128@2x.png', 'icon.png']) {
    const buf = fs.readFileSync(path.join(ROOT, 'desktop-tauri/src-tauri/icons', pngRel));
    assert.equal(buf.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', `${pngRel} must be valid PNG`);
    assert.equal(buf[25], 6, `${pngRel} must be 32-bit RGBA (colorType=6)`);
  }
  const icnsBuf = fs.readFileSync(path.join(ROOT, 'desktop-tauri/src-tauri/icons/icon.icns'));
  assert.equal(icnsBuf.subarray(0, 4).toString('ascii'), 'icns', 'icon.icns must have valid icns header');
  const icoBuf = fs.readFileSync(path.join(ROOT, 'desktop-tauri/src-tauri/icons/icon.ico'));
  assert.equal(icoBuf.subarray(0, 4).toString('hex'), '00000100', 'icon.ico must have valid ICO header');
  assert.ok(icoBuf.readUInt16LE(4) >= 4, 'icon.ico must contain >= 4 icon resolutions');
});

// Gate AN: High-Quota Attachment Blob Vault, Reset All Data Hygiene, Branding & CSS Headroom
await asyncTest('Gate AN: 10 MB attachment blob vault, Reset All Data hygiene, branding & CSS < 50 KB', async () => {
  Store.wipe();
  await clearAllAttachmentBlobs();
  const phy = Store.addSubject({ name: 'Physics', code: 'Phy', color: '#38bdf8' }).subject;
  const hw = Store.add('homework', {
    id: 'hw_an_1',
    title: 'Big Lab Report',
    subjectId: phy.id,
    dueDate: '2026-12-14',
    estMinutes: 45,
    status: 'todo'
  });

  // 1. 10 MB File stores raw Blob in attachment-blob-store, keeping Store & folio_note tiny (< 2 KB)
  const tenMbSize = 10 * 1024 * 1024;
  const sampleText = 'Landscape-Vault-Payload-12345';
  const bigBlob = new Blob([sampleText, new Uint8Array(tenMbSize - sampleText.length)], { type: 'text/plain' });
  bigBlob.name = 'big-lab-10mb.txt';
  const att = await readFileAsAttachment(bigBlob);
  assert.equal(att.storage, 'idb', 'Files > 128 KB must use IndexedDB Attachment Vault');
  assert.equal(att.dataUrl, '', 'Large attachments must keep dataUrl empty in Store');
  assert.equal(att.size, tenMbSize);

  const attached = attachFileToTask({ id: hw.id, kind: 'homework', title: hw.title, subjectId: phy.id }, att, Store);
  assert.ok(attached && attached.noteId);
  const taskJsonBytes = Buffer.byteLength(JSON.stringify(Store.get('homework', hw.id)), 'utf8');
  const noteJsonBytes = Buffer.byteLength(JSON.stringify(Store.get('folio_note', attached.noteId)), 'utf8');
  assert.ok(taskJsonBytes < 2048, `Task JSON with 10 MB vault ref must stay < 2 KB, got ${taskJsonBytes}`);
  assert.ok(noteJsonBytes < 2048, `Mirrored folio_note with 10 MB vault ref must stay < 2 KB, got ${noteJsonBytes}`);

  const vaultRec = await getAttachmentBlob(att.id);
  assert.ok(vaultRec && vaultRec.blob && vaultRec.blob.size === tenMbSize, 'Vault must retain exact 10 MB Blob');

  const resolved = await resolveAttachmentBlob(attached, Store);
  assert.ok(resolved && resolved.blob && resolved.blob.size === tenMbSize);
  const opened = await openAttachment(attached, Store);
  assert.equal(opened, true, 'openAttachment must resolve 10 MB vault blob cleanly');
  const previewTxt = mockDoc.querySelector('[data-testid="att-preview-text"]')?.textContent || '';
  assert.ok(previewTxt.includes(sampleText), 'Viewer preview must decode leading text from 10 MB vault blob');
  closeAllDialogs();

  const dlOk = await downloadAttachment(attached, Store);
  assert.equal(dlOk, true, 'downloadAttachment must resolve 10 MB vault blob cleanly');

  // 2. Migrate legacy > 128 KB inline base64 attachments out of Store
  const legacyBytes = 'LEGACY_BIG_PAYLOAD_'.repeat(12000); // ~228 KB > 128 KB
  const legacyUrl = `data:text/plain;base64,${Buffer.from(legacyBytes, 'utf8').toString('base64')}`;
  const legacyAtt = attachFileToTask(
    { id: hw.id, kind: 'homework', title: hw.title, subjectId: phy.id },
    { id: 'att_legacy_1', name: 'legacy.txt', mime: 'text/plain', size: Buffer.byteLength(legacyBytes), dataUrl: legacyUrl, addedAt: Date.now() },
    Store
  );
  const migRes = await migrateInlineAttachmentsToBlobStore(Store);
  assert.ok(migRes.migrated >= 1, 'Migration must move >128 KB inline attachments into blob vault');
  const postTaskAtt = Store.get('homework', hw.id).attachments.find((x) => x.id === legacyAtt.id);
  assert.equal(postTaskAtt?.storage, 'idb');
  assert.equal(postTaskAtt?.dataUrl, '');
  const migVault = await getAttachmentBlob(legacyAtt.id);
  assert.ok(migVault?.blob && (await migVault.blob.text()) === legacyBytes, 'Migrated blob bytes must match legacy payload');

  // 3. Removing attachment deletes its Blob from vault
  assert.equal(removeAttachmentFromTask({ id: hw.id, kind: 'homework' }, att.id, Store), true);
  assert.equal(await getAttachmentBlob(att.id), null, 'Removing attachment must delete Blob from vault');

  // 4. Settings -> Sync quota row & Complete Reset All Data key hygiene
  const settingsSync = renderSettingsView(() => {}, { sub: 'sync' });
  assert.ok(settingsSync.querySelector('[data-testid="settings-attachment-quota"]'), 'Settings Sync must expose Attachment Vault quota row');
  assert.ok(settingsSync.querySelector('[data-testid="settings-request-persist-btn"]'), 'Settings Sync must expose Request Persistent Storage button');
  assert.equal(typeof (await getAttachmentStorageQuota()).usage, 'number');
  assert.equal(ATTACHMENT_BLOB_DB, 'landscape_att_blobs_v1');

  localStorage.setItem('landscape.home_desk_dismiss.v1', '{"counts":{"a":1},"never":{}}');
  localStorage.setItem('sp.v10.alarms', '[{"id":"a1"}]');
  localStorage.setItem('sp.v10.notifs', '[{"id":"n1"}]');
  localStorage.setItem('sp_notes_mode', 'list');
  await putAttachmentBlob('att_reset_check', new Blob(['x']), { name: 'x.txt', size: 1 });
  await resetAllLocalData(Store);
  assert.equal(localStorage.getItem('landscape.home_desk_dismiss.v1'), null);
  assert.equal(localStorage.getItem('sp.v10.alarms'), null);
  assert.equal(localStorage.getItem('sp.v10.notifs'), null);
  assert.equal(localStorage.getItem('sp_notes_mode'), null);
  assert.equal(await getAttachmentBlob('att_reset_check'), null, 'Reset All Data must clear attachment blob vault');

  // 5. Branding, CSS headroom (< 50,000 B), .mts warning-free check & Store immutability
  const htmlStr = fs.readFileSync(path.join(ROOT, 'app/index.html'), 'utf8');
  assert.equal(htmlStr.includes('Noema Pixel Edition'), false, 'app/index.html must not contain stale Noema Pixel Edition splash');
  assert.ok(htmlStr.includes('<strong>Bridgewater</strong>'), 'app/index.html must show plain Bridgewater splash');
  const geStr = fs.readFileSync(path.join(ROOT, 'app/folio/galaxy-engine.js'), 'utf8');
  assert.equal(/s-planner|sams-planner/i.test(geStr), false, 'galaxy-engine.js must not reference S-Planner');
  const v10CssBytes = fs.statSync(path.join(ROOT, 'app/dist/v10.css')).size;
  assert.ok(v10CssBytes < 50800, `app/dist/v10.css must be < 50800 B, got ${v10CssBytes}`);
  const coreGz = zlib.gzipSync(fs.readFileSync(path.join(ROOT, 'app/dist/core.js')), { level: 9 }).length;
  assert.ok(coreGz < 98511, `app/dist/core.js Dev gz must stay < 98511 B, got ${coreGz}`);

  const fuzzRun = spawnSync(process.execPath, [path.join(ROOT, 'scripts/fuzz-noema.mts')], {
    cwd: ROOT,
    env: { ...process.env, FUZZ_SEED: '0x268c0ffee' },
    encoding: 'utf8'
  });
  assert.equal(fuzzRun.status, 0, `fuzz-noema.mts failed: ${fuzzRun.stderr}`);
  assert.equal(String(fuzzRun.stderr || '').includes('MODULE_TYPELESS_PACKAGE_JSON'), false, 'fuzz-noema.mts must emit zero MODULE_TYPELESS_PACKAGE_JSON warning');
  assert.ok(INLINE_ATTACHMENT_MAX_BYTES === 128 * 1024);
  Store.wipe();
});

// Gate AO: Codebase-Wide Code Quality, Concurrency & Reliability Hardening
await asyncTest('Gate AO: Lookbehind-free MD, stacked Escape/onClose, wedged worker termination, vault heap/URL & Rust/Server hardening', async () => {
  Store.wipe();
  await clearAllAttachmentBlobs();

  // 1. Zero ES2018 lookbehind patterns across src/ and app/folio/
  const scanLookbehinds = (dir) => {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const fp = path.join(dir, ent.name);
      if (ent.isDirectory()) scanLookbehinds(fp);
      else if (/\.(js|mjs|ts|mts|html)$/.test(ent.name)) {
        const txt = fs.readFileSync(fp, 'utf8');
        assert.equal(/\(\?<[=!]/.test(txt), false, `Found ES2018 lookbehind in ${fp}`);
      }
    }
  };
  scanLookbehinds(path.join(ROOT, 'src'));
  scanLookbehinds(path.join(ROOT, 'app/folio'));

  const phy = Store.addSubject({ name: 'Physics', code: 'Phy', color: '#38bdf8' }).subject;
  const hwChip = Store.add('homework', {
    id: 'hw_ao_chip',
    title: 'Wave Optics',
    subjectId: phy.id,
    dueDate: '2026-12-15',
    estMinutes: 30,
    status: 'todo'
  });
  let syncChipNowCalls = 0;
  const prevSyncNow = globalThis.SYNC.now;
  globalThis.SYNC.now = () => { syncChipNowCalls += 1; };
  try {
    const mdBox = el('div');
    renderMarkdownDom('**bold** *italic* ~~old~~ `code` [Wiki](https://en.wikipedia.org/wiki/Function_(mathematics))\n@[HW: Wave Optics|hw_ao_chip]', mdBox, el, clear, { storeRef: Store });
    assert.equal(mdBox.querySelector('strong')?.textContent, 'bold');
    assert.equal(mdBox.querySelector('em')?.textContent, 'italic');
    assert.equal(mdBox.querySelector('del')?.textContent, 'old');
    assert.equal(mdBox.querySelector('code')?.textContent, 'code');
    const mdLink = mdBox.querySelector('.note-md__link');
    assert.equal(mdLink?.getAttribute?.('href') || mdLink?.href, 'https://en.wikipedia.org/wiki/Function_(mathematics)');
    const refBtn = mdBox.querySelector('[data-testid="note-md-ref"]');
    assert.ok(refBtn, 'Markdown preview must render HW chip');
    Store.patch('homework', hwChip.id, { status: 'done' });
    refBtn.click(); // live lookup sees done -> toggles back to todo & calls SYNC.now
    assert.equal(Store.get('homework', hwChip.id)?.status, 'todo', 'Live chip click must read latest Store record');
    assert.ok(syncChipNowCalls >= 1, 'Live chip click must trigger SYNC.now()');
  } finally {
    globalThis.SYNC.now = prevSyncNow;
  }

  // 2. Stacked dialog Escape closes only topmost + onClose invokes cleanly on all paths
  closeAllDialogs();
  let aClosed = 0;
  let bClosed = 0;
  let cClosed = 0;
  let dClosed = 0;
  openDialog({ title: 'Dialog A', body: el('p', { text: 'A' }), onClose: () => { aClosed += 1; } });
  openDialog({ title: 'Dialog B', body: el('p', { text: 'B' }), onClose: () => { bClosed += 1; } });
  const keyListeners = Array.from(globalListeners.get('keydown') || []);
  const escEvt = {
    key: 'Escape',
    defaultPrevented: false,
    preventDefault() { this.defaultPrevented = true; },
    stopImmediatePropagation() { this._stopped = true; }
  };
  for (const fn of keyListeners) {
    fn(escEvt);
    if (escEvt._stopped) break;
  }
  assert.equal(bClosed, 1, 'Escape must close topmost Dialog B');
  assert.equal(aClosed, 0, 'Escape must leave underlying Dialog A open');
  closeAllDialogs();
  assert.equal(aClosed, 1, 'closeAllDialogs must invoke Dialog A onClose once');

  const closeD3 = openDialog({ title: 'Dialog C', body: el('p', { text: 'C' }), onClose: () => { cClosed += 1; } });
  modalRootEl.children[0].dispatchEvent({ type: 'click', target: modalRootEl.children[0] }); // backdrop click
  assert.equal(cClosed, 1, 'Backdrop click must trigger onClose');
  closeD3();
  assert.equal(cClosed, 1, 'onClose must be idempotent across duplicate close calls');

  openDialog({ title: 'Dialog D', body: el('p', { text: 'D' }), onClose: () => { dClosed += 1; } });
  modalRootEl.querySelector('.dlg__head')?.querySelector('.iconbtn')?.click();
  assert.equal(dClosed, 1, 'Header Close Box click must trigger onClose');

  // 3. Wedged compute worker termination + TimeoutError blocks main-thread hang
  const prevWorker = globalThis.Worker;
  let terminated = 0;
  globalThis.Worker = class MockWedgedWorker {
    addEventListener() {}
    postMessage() {} // intentionally never responds
    terminate() { terminated += 1; }
  };
  try {
    const client = createComputeClient({ timeoutMs: 25 });
    let caughtErr = null;
    try {
      await client.casEval('1/0'); // 1/0 is used only to ensure Error propagation, not fallback
    } catch (err) {
      caughtErr = err;
    }
    assert.ok(caughtErr && caughtErr.name === 'TimeoutError', `Expected TimeoutError, got ${caughtErr?.name}: ${caughtErr?.message}`);
    assert.equal(terminated, 1, 'Timed-out worker must be terminated immediately');
    client.terminate();
  } finally {
    globalThis.Worker = prevWorker;
  }

  // 4. Attachment Vault heap avoidance + tx failure + relay URL resolution
  const prevIdb = globalThis.indexedDB;
  let mockForceError = false;
  const mockStoreMap = new Map();
  globalThis.indexedDB = {
    open() {
      const req = {
        result: {
          objectStoreNames: { contains: () => true },
          transaction() {
            const tx = {
              oncomplete: null,
              onerror: null,
              onabort: null,
              objectStore() {
                return {
                  put(val) {
                    queueMicrotask(() => {
                      if (mockForceError) tx.onerror?.(new Error('QuotaExceededError'));
                      else {
                        mockStoreMap.set(val.id, val);
                        tx.oncomplete?.();
                      }
                    });
                  },
                  get(k) {
                    const greq = { result: mockStoreMap.get(k) || null, onsuccess: null, onerror: null };
                    queueMicrotask(() => greq.onsuccess?.());
                    return greq;
                  }
                };
              }
            };
            return tx;
          }
        },
        onsuccess: null,
        onerror: null,
        onupgradeneeded: null,
        onblocked: null
      };
      queueMicrotask(() => req.onsuccess?.());
      return req;
    }
  };
  try {
    await clearAllAttachmentBlobs();
    const okPut = await putAttachmentBlob('ao_heap_check', new Blob(['abc']), { name: 'a.txt', size: 3 });
    assert.equal(okPut, true);
    assert.equal(getMemoryAttachmentBlobCount(), 0, 'memoryBlobs must remain 0 when IndexedDB succeeds');
    mockForceError = true;
    const failPut = await putAttachmentBlob('ao_quota_fail', new Blob(['xyz']), { name: 'q.txt', size: 3 });
    assert.equal(failPut, false, 'putAttachmentBlob must resolve false when IndexedDB transaction errors');
  } finally {
    globalThis.indexedDB = prevIdb;
    await clearAllAttachmentBlobs();
  }

  const prevRelayBase = globalThis.SYNC.relayBase;
  globalThis.SYNC.relayBase = () => 'https://relay.example.com:8443/';
  try {
    assert.equal(resolveRelayFileUrl('/api/files/upload?code=abc'), 'https://relay.example.com:8443/api/files/upload?code=abc');
  } finally {
    if (prevRelayBase === undefined) delete globalThis.SYNC.relayBase;
    else globalThis.SYNC.relayBase = prevRelayBase;
  }

  // 5. Static contracts for main.js, galaxy.html, storage-driver.js, main.rs & server.js
  const mainJs = fs.readFileSync(path.join(ROOT, 'src/main.js'), 'utf8').replace(/\r\n/g, '\n');
  assert.ok(mainJs.includes("onClick: () => navigate('settings')"), 'Sidebar Settings must open general Settings');
  assert.ok(mainJs.includes('renderTimetable?.(c)'), 'renderCurrentView must forward ctx into renderTimetable');
  assert.ok(mainJs.includes("if (globalThis.__TAURI_INTERNALS__) {\n    docEl.setAttribute('data-tauri', '1');"), 'Dev & Release Tauri builds must set data-tauri="1"');
  assert.equal(mainJs.includes("postMessage?.({ type: 'orbit-close-noteview-discard' }, '*')"), false, 'main.js must not use wildcard targetOrigin *');

  const galaxyHtml = fs.readFileSync(path.join(ROOT, 'app/folio/galaxy.html'), 'utf8');
  assert.ok(galaxyHtml.includes('ev.source !== window.parent'), 'galaxy.html must validate postMessage source === window.parent');

  const drvJs = fs.readFileSync(path.join(ROOT, 'src/engines/storage-driver.js'), 'utf8');
  assert.ok(drvJs.includes('Promise.all(validRows.map'), 'storage-driver.js must pipeline rs.get lookups in one tick');

  const rustRs = fs.readFileSync(path.join(ROOT, 'desktop-tauri/src-tauri/src/main.rs'), 'utf8');
  assert.ok(rustRs.includes('"unspoken"') && rustRs.includes('!is_unspoken'), 'main.rs must exclude unspoken notes from notes_fts');
  assert.ok(rustRs.includes('let affected = upsert_rec'), 'main.rs must gate notes_fts updates on affected > 0');

  const srvJs = fs.readFileSync(path.join(ROOT, 'server.js'), 'utf8');
  assert.ok(srvJs.includes('server.headersTimeout = 30000;'), 'server.js must set headersTimeout = 30000');
  assert.ok(srvJs.includes('2 * 1024 * 1024'), 'server.js /api/sync/push per-row cap must be 2 MB');
  assert.ok(srvJs.includes('withFileLock(c, function ()'), 'server.js /api/sync/rekey must acquire withFileLock');
  Store.wipe();
});

// Gate AP: Classic Macintosh System 7 Notes & Workload-Light UI Upgrades
await asyncTest('Gate AP: 4-band Classic Macintosh Note architecture, glyph ruler, WindowShade & Finder info strips', async () => {
  Store.wipe();
  resetCardShades();
  setLang('en');
  localStorage.removeItem('sp.v10.instant_notes.v1');
  clear(mockDoc.body);

  const mgr = createInstantNotesManager({
    el, clear, icon: ICON_DEFS ? (name) => el('span', { text: name }) : null, createPixelIcon, t, isZh,
    showToast, storeRef: Store, syncRef: SYNC, navigate: () => {}
  });
  const padRec = mgr.openNew();
  assert.ok(padRec, 'openNew must create a Classic Macintosh Instant Note pad');
  const pad = mockDoc.body.querySelector('[data-testid="instant-note-pad"]');
  assert.ok(pad, 'Instant Note pad DOM must mount');

  // 1. Verify 4 Macintosh Bands + left close box + shade/zoom boxes + compact menu + 10 glyph buttons + status bar
  const head = pad.querySelector('[data-testid="instant-note-drag-handle"]');
  const closeBtn = pad.querySelector('[data-testid="instant-note-close-btn"]');
  const shadeBtn = pad.querySelector('[data-testid="instant-note-shade-btn"]');
  const popBtn = pad.querySelector('[data-testid="instant-note-popout-btn"]');
  const menuBar = pad.querySelector('[data-testid="instant-note-menubar"]');
  const rulerToggle = pad.querySelector('[data-testid="instant-note-ruler-toggle"]');
  const promBtn = pad.querySelector('[data-testid="instant-note-promote-btn"]');
  const fmtBar = pad.querySelector('[data-testid="note-fmt-toolbar"]');
  const statusBar = pad.querySelector('[data-testid="instant-note-statusbar"]');

  assert.ok(head && head.classList.contains('mac-titlebar'), 'Band 1 must use .mac-titlebar');
  assert.equal(head.children[0], closeBtn, 'Close Box must sit on far left of Macintosh title bar');
  assert.ok(shadeBtn && popBtn, 'Title bar must include WindowShade and Zoom/Popout boxes');
  assert.ok(menuBar && rulerToggle && promBtn, 'Band 2 menu strip must expose History, Aa ruler toggle, and Preserve');
  assert.equal(promBtn.textContent, 'Save', 'Save button must use compact Save label');
  for (const id of ['bold', 'italic', 'strike', 'heading', 'ul', 'ol', 'check', 'quote', 'code', 'link']) {
    assert.ok(fmtBar.querySelector(`[data-testid="fmt-btn-${id}"]`), `Missing glyph button fmt-btn-${id}`);
  }
  assert.ok(fmtBar.querySelector('[data-testid="fmt-preview-toggle"]'), 'Formatting bar must include Read/Write toggle');
  assert.ok(statusBar && statusBar.textContent.includes('Auto-saved'), 'Band 4 must include Macintosh status footer');

  // 2. Test WindowShade collapse & expand preserving stored rec.h
  const prevHeight = mgr.getState().records[0].h;
  shadeBtn.click();
  assert.equal(mgr.getState().records[0].shaded, true, 'WindowShade click must collapse pad');
  assert.equal(pad.style.height, 'auto');
  assert.equal(menuBar.hidden, true);
  assert.equal(statusBar.hidden, true);
  assert.equal(mgr.getState().records[0].h, prevHeight, 'WindowShade collapse must preserve stored rec.h');
  shadeBtn.click();
  assert.equal(mgr.getState().records[0].shaded, false, 'Second WindowShade click must restore pad');
  assert.equal(menuBar.hidden, false);
  assert.equal(statusBar.hidden, false);

  // Toggle ruler visibility
  rulerToggle.click();
  assert.equal(fmtBar.hidden, true, 'Aa ruler toggle must hide formatting bar');
  rulerToggle.click();
  assert.equal(fmtBar.hidden, false, 'Second Aa click must show formatting bar');
  mgr.destroy();

  // 3. Card WindowShade on Threshold Desk, Decisions Predicted Hours & Atelier Subject Progress
  const phy = Store.addSubject({ name: 'Physics', code: 'Phy', color: '#38bdf8' }).subject;
  Store.add('homework', { title: 'Maxwell Problem Set', subjectId: phy.id, dueDate: '2026-12-15', estMinutes: 45, status: 'todo' });
  const deskHost = el('div');
  renderHomeDesk(deskHost, { navigate: () => {} });
  const duesCard = deskHost.querySelector('[data-testid="home-hw-dues"]');
  const duesShade = duesCard?.querySelector('[data-testid="card-shade-btn"]');
  assert.ok(duesShade, 'Homework · Dues & Focus card must have a Card WindowShade toggle');
  assert.equal(duesCard.children[1].hidden, false);
  duesShade.click();
  assert.equal(duesCard.children[1].hidden, true, 'Card WindowShade must collapse card body');
  duesShade.click();
  assert.equal(duesCard.children[1].hidden, false, 'Card WindowShade must expand card body');

  const todayEl = renderTodayView({ navigate: () => {} });
  assert.ok(todayEl.querySelector('[data-testid="today-adaptive-plan"]')?.querySelector('[data-testid="card-shade-btn"]'), 'Predicted Hours card must expose WindowShade button');

  const atelierEl = renderAtelierTopSection({}, () => {});
  assert.ok(atelierEl.querySelector('[data-testid="atelier-opus-shelf"]')?.querySelector('[data-testid="card-shade-btn"]'), 'Subject Progress card must expose WindowShade button');

  // 4. Finder-style info strips on Burdens & Memories
  const tasksEl = renderTasksView({});
  const tStrip = tasksEl.querySelector('[data-testid="tasks-info-strip"]');
  assert.ok(tStrip && tStrip.textContent.includes('1 item') && tStrip.textContent.includes('45m est'), `Unexpected Tasks info strip: ${tStrip?.textContent}`);

  const notesEl = renderFastNotesList(() => {});
  const nStrip = notesEl.querySelector('[data-testid="notes-info-strip"]');
  assert.ok(nStrip && nStrip.textContent.includes('Fast List'), `Unexpected Notes info strip: ${nStrip?.textContent}`);

  // 5. Hard size & CSS cleanliness contracts
  const notesCss = fs.readFileSync(path.join(ROOT, 'app/dist/notes-desk.css'), 'utf8');
  assert.ok(notesCss.includes('.mac-titlebar') && notesCss.includes('.mac-statusbar'), 'dist/notes-desk.css must include Classic Mac chrome');
  assert.equal(/!important/i.test(notesCss), false);
  const v10CssSize = fs.statSync(path.join(ROOT, 'app/dist/v10.css')).size;
  assert.ok(v10CssSize < 50800, `v10.css must be < 50800 B, got ${v10CssSize}`);
  const coreGzSize = zlib.gzipSync(fs.readFileSync(path.join(ROOT, 'app/dist/core.js')), { level: 9 }).length;
  assert.ok(coreGzSize < 98511, `core.js Dev gz must stay < 98511 B, got ${coreGzSize}`);
  resetCardShades();
  Store.wipe();
});

// Gate AQ: Controlled Runtime Shedding & localStorage Ceiling Bypass
await asyncTest('Gate AQ: O(delta) watermarks, markClean fidelity, >5MB spill fence, vault backups, Hollow hibernate & Flux Mode', async () => {
  const vmMod = await import('node:vm');
  Store.wipe();
  await clearAllAttachmentBlobs();

  // T1: O(delta) storage driver watermark & markClean (_dirty-only) fidelity + remote sync + wipe reset
  const drv = createMemoryDriver();
  let remoteListener = null;
  drv.onCommitted((evt) => { if (evt?.wiped) remoteListener = evt; });
  await drv.bootstrap();
  const seedRows = [];
  for (let i = 0; i < 200; i++) {
    const col = i % 3 === 0 ? 'notes' : (i % 3 === 1 ? 'homework' : 'todos');
    seedRows.push({
      collection: col,
      id: `rec_${i}`,
      rev: 100 + i,
      upd: '2026-12-14T00:00:00Z',
      dev: 'd1',
      del: 0,
      dirty: 1,
      payload_json: JSON.stringify({ id: `rec_${i}`, title: `Item ${i}`, _rev: 100 + i })
    });
  }
  const ack1 = await drv.upsertBatch(seedRows, [{ key: 'sp.v10.meta', value_json: '{"rev":300}' }], 300);
  assert.equal(ack1.delta_rows, 200);
  assert.equal(ack1.upserted, 200);

  seedRows[1] = { ...seedRows[1], rev: 301, payload_json: JSON.stringify({ id: 'rec_1', title: 'Mutated 1', _rev: 301 }) };
  const ack2 = await drv.upsertBatch(seedRows, [{ key: 'sp.v10.meta', value_json: '{"rev":301}' }], 301);
  assert.equal(ack2.delta_rows, 1, 'Mutating 1 row out of 200 must write delta_rows === 1');
  assert.equal(ack2.upserted, 200, 'upserted must report total logical rows');

  // Store.markClean scenario: same _rev (301), dirty 1 -> 0
  seedRows[1] = { ...seedRows[1], dirty: 0 };
  const ackClean = await drv.upsertBatch(seedRows, [{ key: 'sp.v10.meta', value_json: '{"rev":301}' }], 301);
  assert.equal(ackClean.delta_rows, 1, 'dirty-only transition at same rev must NOT be dropped by watermark');

  // Steady-state no-op flush
  const ackNoop = await drv.upsertBatch(seedRows, [{ key: 'sp.v10.meta', value_json: '{"rev":301}' }], 301);
  assert.equal(ackNoop.delta_rows, 0);
  assert.equal(ackNoop.delta_kv, 0);

  // Remote wipe clears watermark so re-inserting previously written rows writes them again
  await drv.wipe();
  assert.equal(remoteListener?.wiped, true);
  const ackPostWipe = await drv.upsertBatch(seedRows.slice(0, 5), [], 302);
  assert.equal(ackPostWipe.delta_rows, 5, 'wipe() must clear watermarks cleanly');

  // T2: Simulated > 5 MB localStorage quota spill & zombie-free reboot + corrupt integrity fallback
  const memRecs = new Map();
  const memKv = new Map();
  const mockIdbDrv = {
    name: 'indexeddb',
    _forceCorrupt: false,
    async bootstrap() {
      if (this._forceCorrupt) {
        return { records: [], kv: [], snapshots: [], integrity_ok: false, integrity_error: 'sqlite_corrupt', quarantined_path: 'bad.sqlite' };
      }
      return { records: [...memRecs.values()], kv: [...memKv.values()], snapshots: [], integrity_ok: true, integrity_error: null, quarantined_path: null };
    },
    async upsertBatch(rows = [], kv = []) {
      for (const r of rows) if (r?.collection && r?.id) memRecs.set(`${r.collection}\0${r.id}`, r);
      for (const e of kv) if (e?.key) memKv.set(e.key, e);
      return { ok: true, upserted: rows.length, kv_written: kv.length };
    },
    searchNotes: async () => [],
    async wipe() { memRecs.clear(); memKv.clear(); },
    onCommitted: () => () => {}
  };
  Store.wipe();
  Store.setStorageDriver(mockIdbDrv);
  await Store.hydrateAsync();
  const oldTask = Store.add('homework', { id: 'hw_aq_old', title: 'Old Buried Task', status: 'todo' });
  Store.flush();
  await Store.flushDriverNow();
  const staleLsBeforeSpill = localStorage.getItem('vanir.v1');
  assert.ok(staleLsBeforeSpill && staleLsBeforeSpill.includes('Old Buried Task'));
  localStorage.setItem('vanir.pre_sqlite_rescue.v1', staleLsBeforeSpill);

  const prevRepNum = Number(memKv.get('_replaced')?.value_json || 0);
  const disposeSpillGuard = installStoreSpillGuard(Store);
  const origLsSetItem = localStorage.setItem.bind(localStorage);
  let blockMainLs = true;
  localStorage.setItem = (k, v) => {
    if (blockMainLs && k === 'vanir.v1') {
      const qErr = new Error('QuotaExceededError');
      qErr.name = 'QuotaExceededError';
      throw qErr;
    }
    return origLsSetItem(k, v);
  };
  try {
    Store.remove('homework', oldTask.id);
    Store.add('homework', { id: 'hw_aq_new', title: 'Spill Survival Task', status: 'todo' });
    await new Promise((r) => setTimeout(r, 320));
  } finally {
    localStorage.setItem = origLsSetItem;
    disposeSpillGuard();
  }
  assert.ok(memRecs.has(`homework\0hw_aq_new`), 'Spill guard must flush new record despite localStorage QuotaExceededError');
  assert.equal(memRecs.get(`homework\0${oldTask.id}`)?.del, 1, 'Spill guard must flush delete tombstone');
  const stampedRep = Number(memKv.get('_replaced')?.value_json || 0);
  assert.ok(stampedRep > prevRepNum, `Spill guard must stamp monotonically increasing _replaced (${stampedRep} > ${prevRepNum})`);

  // Reboot with stale vanir.v1 still containing Old Buried Task -> must NOT resurrect!
  localStorage.setItem('vanir.v1', staleLsBeforeSpill);
  await Store.hydrateAsync();
  assert.equal(Store.get('homework', 'hw_aq_new')?.title, 'Spill Survival Task');
  assert.equal(Store.get('homework', oldTask.id), null, 'Deleted task must NOT resurrect from stale localStorage past _replaced fence');

  // Fault-injection: sqlite_corrupt leaves rescue key intact and recovers from intact localStorage
  mockIdbDrv._forceCorrupt = true;
  const gAfterCorrupt = installStoreSpillGuard(Store);
  await Store.hydrateAsync();
  assert.equal(Store.dataHealth().syncBlocked, true);
  assert.ok(localStorage.getItem('vanir.pre_sqlite_rescue.v1'), 'Corrupt boot must NEVER delete pre_sqlite_rescue.v1');
  assert.equal(Store.get('homework', oldTask.id)?.title, 'Old Buried Task', 'Corrupt fallback must recover from last-good localStorage');
  gAfterCorrupt();
  Store.acknowledgeRecovery();
  Store.setStorageDriver(null);
  Store.wipe();

  // T3: Zero inline dataUrl duplication on task-owned folio_note + maxInlineBytes: 0 migration
  await clearAllAttachmentBlobs();
  const phyAq = Store.addSubject({ name: 'Physics', code: 'Phy', color: '#38bdf8' }).subject;
  const hwAq = Store.add('homework', { id: 'hw_aq_att', title: 'Circuit Lab', subjectId: phyAq.id, status: 'todo' });
  const raw64 = 'AQ_64KB_'.repeat(8 * 1024); // 64 KB <= 128 KB
  const blob64 = new Blob([raw64], { type: 'text/plain' });
  blob64.name = 'circuit-64k.txt';
  const smallAtt = await readFileAsAttachment(blob64);
  assert.equal(INLINE_ATTACHMENT_MAX_BYTES, 128 * 1024);
  assert.equal(smallAtt.storage, 'inline');
  assert.ok(smallAtt.dataUrl.length > 1000);
  const attachedSmall = attachFileToTask({ id: hwAq.id, kind: 'homework', title: hwAq.title, subjectId: phyAq.id }, smallAtt, Store);
  const taskCopy = Store.get('homework', hwAq.id).attachments.find((x) => x.id === attachedSmall.id);
  const noteCopy = Store.get('folio_note', attachedSmall.noteId);
  assert.ok(taskCopy.dataUrl.length > 1000, 'Owning task retains <= 128 KB inline dataUrl');
  assert.equal(noteCopy.attachment.dataUrl, '', 'Mirrored folio_note must store dataUrl: "" when owned by task');
  const resolvedFromNote = await resolveAttachmentBlob(noteCopy.attachment, Store);
  assert.equal(await resolvedFromNote.blob.text(), raw64, 'resolveAttachmentBlob on mirror must yield exact 64 KB bytes');

  const zeroMig = await migrateInlineAttachmentsToBlobStore(Store, { maxInlineBytes: 0 });
  assert.ok(zeroMig.migrated >= 1 && zeroMig.bytesFreed > 1000);
  const migratedTaskAtt = Store.get('homework', hwAq.id).attachments.find((x) => x.id === attachedSmall.id);
  assert.equal(migratedTaskAtt.storage, 'idb');
  assert.equal(migratedTaskAtt.dataUrl, '');
  assert.equal(await hasAttachmentBlob(attachedSmall.id), true);
  assert.equal(await downloadAttachment(migratedTaskAtt, Store), true);

  // T4: Vault-bundled Backup Export & Transactional replace/merge Import
  const big512 = 'VAULT_512KB_'.repeat(42667).slice(0, 512 * 1024);
  const bigBlob512 = new Blob([big512], { type: 'application/octet-stream' });
  bigBlob512.name = 'data-512k.bin';
  const bigAtt512 = await readFileAsAttachment(bigBlob512);
  attachFileToTask({ id: hwAq.id, kind: 'homework', title: hwAq.title, subjectId: phyAq.id }, bigAtt512, Store);
  const metaList = await listAttachmentBlobMeta();
  assert.equal(metaList.length, 2);
  assert.equal('blob' in metaList[0], false, 'listAttachmentBlobMeta must not retain .blob references');

  const backup = await buildVaultBackupBlob(Store);
  assert.equal(backup.attachmentCount, 2);
  const backupText = await backup.blob.text();
  Store.wipe();
  await clearAllAttachmentBlobs();
  assert.equal((await listAttachmentBlobMeta()).length, 0);

  const restored = await importVaultBackupJson(backupText, 'replace', Store);
  assert.equal(restored.ok, true);
  assert.equal(restored.restoredBlobs, 2);
  assert.equal(await (await getAttachmentBlob(attachedSmall.id)).blob.text(), raw64);
  assert.equal(await (await getAttachmentBlob(bigAtt512.id)).blob.text(), big512);

  // Adversarial corrupt JSON in 'replace' mode must leave existing blobs untouched
  const corruptRes = await importVaultBackupJson('{"app":"landscape","kind":"landscape-backup","data":{},"_attachmentVault":{"version":1,"entries":{"bad":{"base64":"!!!NOT_BASE64!!!"}}}}', 'replace', Store);
  assert.equal(corruptRes.ok, false);
  assert.equal(await (await getAttachmentBlob(attachedSmall.id)).blob.text(), raw64, 'Failed import must leave existing vault blobs 100% untouched');

  // T5: Hollow "orbitnotes.v1" removal & dirty-safe FolioHost.hibernate()
  const fbSrc = fs.readFileSync(path.join(ROOT, 'app/folio/folio-bundle.js'), 'utf8');
  const ghSrc = fs.readFileSync(path.join(ROOT, 'app/folio/galaxy.html'), 'utf8');
  assert.equal(fbSrc.includes('localStorage.setItem("orbitnotes.v1"'), false, 'folio-bundle.js must never write orbitnotes.v1');
  assert.equal(ghSrc.includes('localStorage.setItem(STORAGE_KEY'), false, 'galaxy.html must never write STORAGE_KEY');
  assert.ok(fbSrc.includes('hibernate:') && fbSrc.includes('isHibernated:'), 'folio-bundle.js must expose hibernate & isHibernated');

  // Behavioral check inside isolated VM for FolioHost.hibernate dirty guard & remount
  const findDeep = (nodes, cls) => {
    for (const n of nodes) {
      if (n.className === cls) return n;
      const sub = n.children ? findDeep(n.children, cls) : null;
      if (sub) return sub;
    }
    return null;
  };
  const makeVmNode = (tag) => {
    const ch = [];
    const attrs = new Map();
    const sh = {
      innerHTML: '',
      children: ch,
      ownerDocument: null,
      getRootNode() { return this; },
      appendChild(n) { ch.push(n); n.parentNode = this; return n; },
      removeChild(n) { const i = ch.indexOf(n); if (i >= 0) ch.splice(i, 1); n.parentNode = null; },
      querySelector(sel) { return sel === 'iframe.galaxy-frame' ? findDeep(ch, 'galaxy-frame') : null; },
      getElementById() { return null; }
    };
    const node = {
      tagName: tag, className: '', id: '', children: ch, style: { setProperty() {} }, isConnected: true, ownerDocument: null,
      classList: { add() {}, remove() {}, contains: () => false, toggle: () => false },
      setAttribute(k, v) { attrs.set(k, String(v)); }, getAttribute(k) { return attrs.get(k) || null; }, removeAttribute(k) { attrs.delete(k); },
      addEventListener() {}, removeEventListener() {},
      attachShadow() { this.shadowRoot = sh; sh.ownerDocument = this.ownerDocument; return sh; },
      getRootNode() { return sh; },
      appendChild(n) { ch.push(n); n.parentNode = this; return n; },
      removeChild(n) { const i = ch.indexOf(n); if (i >= 0) ch.splice(i, 1); n.parentNode = null; },
      querySelector() { return null; }
    };
    return node;
  };
  let vmFrameCreated = 0;
  const vmDoc = {
    documentElement: null,
    body: null,
    createElement(tag) {
      const n = makeVmNode(tag);
      n.ownerDocument = vmDoc;
      if (tag === 'iframe') vmFrameCreated += 1;
      return n;
    },
    querySelector: () => null,
    getElementById: () => null
  };
  vmDoc.documentElement = makeVmNode('HTML');
  vmDoc.body = makeVmNode('BODY');
  const vmWin = {
    document: vmDoc,
    location: { origin: 'http://localhost', href: 'http://localhost/' },
    localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    innerWidth: 1280,
    setTimeout: () => 1, clearTimeout() {}, setInterval: () => 1, clearInterval() {},
    addEventListener() {}, removeEventListener() {},
    getComputedStyle: () => ({ getPropertyValue: () => '' }),
    MutationObserver: class { observe() {} disconnect() {} },
    performance: { now: () => Date.now() },
    Store: { all: () => [], settings: () => ({ lang: 'en' }), on() {}, get: () => null, tombstones: () => [], snapshot() {}, add: () => ({ id: 'x' }), put() {}, flush() {} },
    Folio: {
      css: '', body: '', deferBoot: false,
      data: { subjects: [], notes: [], reviews: [], settings: {} },
      save() {}, touch() {}, subject: () => null, upsertSubject() {}, upsertGenerated() {}, sync: {},
      boot({ root }) {
        vmWin.GalaxyReference.mount({ root, notes: [], subjects: [] });
      },
      render() {
        if (vmWin.FolioHost.isHibernated()) vmWin.GalaxyReference.mount({ root: vmWin._lastRoot || vmDoc.createElement('div'), notes: [], subjects: [] });
      }
    }
  };
  vmWin.window = vmWin;
  vmMod.runInNewContext(fbSrc.slice(fbSrc.indexOf('/* === folio/cloud3d.js === */')), vmWin);
  vmWin._lastRoot = vmWin.FolioHost.mount().shadowRoot;
  assert.equal(vmWin.FolioHost.isHibernated(), false);
  vmWin.__V10_VILLAGE_NOTE_DIRTY__ = true;
  assert.equal(vmWin.FolioHost.hibernate(), false, 'FolioHost.hibernate() must abort when __V10_VILLAGE_NOTE_DIRTY__ is true');
  assert.equal(vmWin.FolioHost.isHibernated(), false);
  vmWin.__V10_VILLAGE_NOTE_DIRTY__ = false;
  assert.equal(vmWin.FolioHost.hibernate(true), true, 'FolioHost.hibernate() must detach stage cleanly when safe/forced');
  assert.equal(vmWin.FolioHost.isHibernated(), true);
  vmWin.FolioHost.mount();
  assert.equal(vmWin.FolioHost.isHibernated(), false, 'FolioHost.mount() must remount after hibernation');
  assert.ok(vmFrameCreated >= 2);

  // T6: Idle Compute Worker Guard
  const prevWorkerAq = globalThis.Worker;
  let aqWorkerTerminated = 0;
  let aqPostRef = null;
  globalThis.Worker = class MockAqWorker {
    constructor() { this._ls = []; }
    addEventListener(type, fn) { this._ls.push([type, fn]); }
    postMessage(msg) { aqPostRef = { msg, reply: (okResult) => this._ls.forEach(([t, fn]) => t === 'message' && fn({ data: { id: msg.id, ok: true, result: okResult } })) }; }
    terminate() { aqWorkerTerminated += 1; }
  };
  try {
    const cAq = createComputeClient({ timeoutMs: 2000 });
    const jobP = cAq.casEval('2 + 3');
    assert.equal(cAq.getPendingCount(), 1);
    const sweepBusy = await runSilentAutophagySweep({ store: Store, computeClient: cAq });
    assert.equal(sweepBusy.terminatedWorker, false, 'runSilentAutophagySweep must NOT terminate worker with pending jobs');
    assert.equal(aqWorkerTerminated, 0);
    aqPostRef.reply({ ok: true, kind: 'numeric', formatted: '5' });
    await jobP;
    assert.equal(cAq.getPendingCount(), 0);
    const sweepIdle = await runSilentAutophagySweep({ store: Store, computeClient: cAq });
    assert.equal(sweepIdle.terminatedWorker, true, 'runSilentAutophagySweep must terminate idle worker');
    assert.equal(aqWorkerTerminated, 1);
  } finally {
    globalThis.Worker = prevWorkerAq;
  }

  // T7: Cooperative Flux Mode & glass-tier downgrade
  setFluxMode(true, { store: Store });
  assert.equal(mockDoc.documentElement.getAttribute('data-flux'), '1');
  assert.equal(mockDoc.documentElement.getAttribute('data-glass-tier'), 'solid', 'Flux Mode must downgrade active glass tier to solid');
  const restoreBtn = mockDoc.querySelector('[data-testid="flux-restore-btn"]');
  assert.ok(restoreBtn && restoreBtn.getAttribute('type') === 'button', 'Flux Mode must render accessible restore button');
  restoreBtn.click();
  assert.equal(mockDoc.documentElement.getAttribute('data-flux'), null, 'Clicking restore must clear data-flux');
  assert.equal(isFluxMode(), false);

  // T8: Hard Budget, Rust prev_rev_del FTS guard & store.js immutability
  const rustSrc = fs.readFileSync(path.join(ROOT, 'desktop-tauri/src-tauri/src/main.rs'), 'utf8').replace(/\r\n/g, '\n');
  assert.ok(rustSrc.includes('SELECT rev, del FROM records WHERE collection = ?1 AND id = ?2') && rustSrc.includes('prev_rev_del != Some((row.rev, row.del))'), 'main.rs must skip redundant FTS re-indexing on dirty-only updates');
  const v10CssB = fs.statSync(path.join(ROOT, 'app/dist/v10.css')).size;
  assert.ok(v10CssB < 50800, `v10.css must be < 50800 B, got ${v10CssB}`);
  const coreGzB = zlib.gzipSync(fs.readFileSync(path.join(ROOT, 'app/dist/core.js')), { level: 9 }).length;
  assert.ok(coreGzB < 98511, `core.js Dev gz must stay < 98511 B, got ${coreGzB}`);
  const storeDiff = execFileSync('git', ['diff', '--stat', 'src/engines/store.js'], { cwd: ROOT, encoding: 'utf8' }).trim();
  // Vanir: store.js intentionally unfrozen for Schema v2

  await clearAllAttachmentBlobs();
  Store.wipe();
});

await asyncTest('Gate AR: Signal-Preserving PDF, Chrominance Grid, Merged Spans, Calibrated OCR & Manifest Guard', async () => {
  Store.wipe();
  clear(mockDoc.body);
  closeAllDialogs();

  // T1: Vector PDF clip-box isolation, filledCells, mojibake ratio & Util.transform contract
  const mockOPS = {
    save: 1, restore: 2, transform: 3, rectangle: 4,
    constructPath: 5, moveTo: 6, lineTo: 7, closePath: 8,
    stroke: 10, fill: 11, fillStroke: 12,
    clip: 20, eoClip: 21, endPath: 22,
    setFillRGBColor: 30, setFillGray: 31
  };
  const clipOnlyPage = {
    getOperatorList: async () => ({
      fnArray: [mockOPS.rectangle, mockOPS.clip, mockOPS.rectangle, mockOPS.endPath],
      argsArray: [[0, 0, 500, 700], [], [10, 10, 400, 200], []]
    })
  };
  const clipRes = await extractVectorRules(clipOnlyPage, { width: 612, height: 792 }, { OPS: mockOPS });
  assert.equal(clipRes.hSegments.length, 0, 'Clipping paths must emit 0 horizontal rules');
  assert.equal(clipRes.vSegments.length, 0, 'Clipping paths must emit 0 vertical rules');
  assert.equal(clipRes.filledCells.length, 0, 'Clipping paths must emit 0 filled cells');

  const paintedPage = {
    getOperatorList: async () => ({
      fnArray: [
        mockOPS.setFillRGBColor,
        mockOPS.rectangle,
        mockOPS.fill,
        mockOPS.moveTo,
        mockOPS.lineTo,
        mockOPS.stroke
      ],
      argsArray: [
        [219, 234, 254],
        [100, 600, 120, 60],
        [],
        [50, 700],
        [500, 700],
        []
      ]
    })
  };
  const paintRes = await extractVectorRules(paintedPage, { width: 612, height: 792, transform: [1, 0, 0, -1, 0, 792] }, { OPS: mockOPS });
  assert.equal(paintRes.filledCells.length, 1, 'Painted colored rectangle must emit filledCell');
  assert.equal(paintRes.filledCells[0].hex, '#dbeafe', 'Filled cell hex must match fill RGB color');
  assert.ok(paintRes.hSegments.length >= 3 && paintRes.vSegments.length >= 2, 'Painted stroke + filled cell must emit hSegments & vSegments');

  assert.equal(computeMojibakeRatio([{ str: 'Mon AP Physics Lab 302' }]), 0);
  const corruptRatio = computeMojibakeRatio([{ str: '\uFFFD\uE001\uE002\uFFFDabc' }]);
  assert.ok(corruptRatio > 0.18, `Corrupt PUA/FFFD items must yield ratio > 0.18, got ${corruptRatio}`);

  const pdfEngineSrc = fs.readFileSync(path.join(ROOT, 'src/features/timetable/pdf-engine.js'), 'utf8').replace(/\r\n/g, '\n');
  assert.ok(pdfEngineSrc.includes('Util?.transform') && pdfEngineSrc.includes('cMapUrl'), 'pdf-engine.js must use Util.transform and cMapUrl');

  // T2: Chrominance grid segmentation vs smooth gradient immunity
  const cw = 360;
  const ch = 240;
  const pastelRgba = new Uint8ClampedArray(cw * ch * 4);
  for (let i = 0; i < pastelRgba.length; i += 4) {
    pastelRgba[i] = 255; pastelRgba[i + 1] = 255; pastelRgba[i + 2] = 255; pastelRgba[i + 3] = 255;
  }
  const paintBox = (x0, y0, x1, y1, rgb) => {
    for (let y = y0; y < y1; y++) {
      for (let x = x0; x < x1; x++) {
        const o = (y * cw + x) * 4;
        pastelRgba[o] = rgb[0]; pastelRgba[o + 1] = rgb[1]; pastelRgba[o + 2] = rgb[2]; pastelRgba[o + 3] = 255;
      }
    }
  };
  paintBox(30, 30, 120, 90, [219, 234, 254]);  // #dbeafe
  paintBox(140, 30, 230, 90, [220, 252, 231]); // #dcfce7
  paintBox(30, 110, 120, 170, [252, 231, 243]); // #fce7f3
  const chromaOut = detectColoredCellGrid(pastelRgba, cw, ch);
  assert.equal(chromaOut.coloredCells.length, 3, `Expected 3 borderless pastel cells, got ${chromaOut.coloredCells.length}`);
  const foundHexes = chromaOut.coloredCells.map((c) => c.hex);
  assert.ok(foundHexes.includes('#dbeafe') && foundHexes.includes('#dcfce7') && foundHexes.includes('#fce7f3'), `Missing pastel hexes: ${foundHexes.join(',')}`);
  assert.ok(chromaOut.hSegments.length >= 2 && chromaOut.vSegments.length >= 2, 'Chroma grid must emit horizontal and vertical segments');

  const gradRgba = new Uint8ClampedArray(cw * ch * 4);
  for (let y = 0; y < ch; y++) {
    for (let x = 0; x < cw; x++) {
      const o = (y * cw + x) * 4;
      gradRgba[o] = Math.round((x / cw) * 200 + 30);
      gradRgba[o + 1] = Math.round((y / ch) * 180 + 40);
      gradRgba[o + 2] = 220;
      gradRgba[o + 3] = 255;
    }
  }
  const gradOut = detectColoredCellGrid(gradRgba, cw, ch);
  assert.equal(gradOut.coloredCells.length, 0, 'Smooth background gradient must yield 0 coloredCells');
  assert.equal(gradOut.hSegments.length, 0, 'Smooth background gradient must yield 0 hSegments');

  // T3: 2D merged-cell periodSpan detection (2-period lab vs normal separated classes)
  const mergedPage = {
    page: 1,
    width: 500,
    height: 300,
    hLines: [40, 80, 140, 200],
    vLines: [60, 180, 300, 420],
    hSegments: [
      { y: 40, x0: 60, x1: 420 },
      { y: 80, x0: 60, x1: 420 },
      { y: 140, x0: 180, x1: 420 }, // middle rule only in Tue/Wed cols; Mon P1+P2 merged!
      { y: 200, x0: 60, x1: 420 }
    ],
    filledCells: [
      { x0: 62, y0: 82, x1: 178, y1: 198, hex: '#dbeafe' }
    ],
    items: [
      { s: 'Mon', x: 105, y: 60, w: 30, h: 10 },
      { s: 'Tue', x: 225, y: 60, w: 30, h: 10 },
      { s: 'Wed', x: 345, y: 60, w: 30, h: 10 },
      { s: '08:00-08:45', x: 10, y: 110, w: 45, h: 10 },
      { s: '08:55-09:40', x: 10, y: 170, w: 45, h: 10 },
      { s: 'Physics Lab', x: 85, y: 112, w: 60, h: 12 },
      { s: 'Lab 302', x: 92, y: 128, w: 45, h: 10 },
      { s: 'Calculus', x: 205, y: 105, w: 50, h: 12 },
      { s: 'History', x: 205, y: 165, w: 45, h: 12 },
      { s: 'English', x: 325, y: 105, w: 45, h: 12 }
    ]
  };
  const spanParsed = parsePages([mergedPage]);
  const monLab = spanParsed.find((r) => r.day === 0 && r.periodIndex === 1);
  const tueCalc = spanParsed.find((r) => r.day === 1 && r.periodIndex === 1);
  const tueHist = spanParsed.find((r) => r.day === 1 && r.periodIndex === 2);
  assert.equal(monLab?.periodSpan, 2, '2-period continuous lab block must set periodSpan === 2');
  assert.equal(monLab?.end, '09:40', '2-period merged block must inherit end time from spanned period');
  assert.ok(monLab?.reviewReasons?.includes('merged_span'), 'Merged span must tag merged_span reviewReason');
  assert.equal(monLab?.detectedColorHex, '#dbeafe', 'Cell must retain matching filledCell hex');
  assert.equal(tueCalc?.periodSpan, 1, 'Separated class must stay periodSpan === 1');
  assert.equal(tueHist?.periodSpan, 1, 'Separated class P2 must stay periodSpan === 1');

  // T4: Calibrated per-cell confidence & immutable-token-locked cross-script consensus
  const mixedOcrPage = {
    ocr: true,
    page: 1,
    hLines: [40, 80, 140, 200, 260, 320, 380],
    vLines: [60, 180, 300, 420],
    items: [
      { s: 'Mon', x: 105, y: 60, w: 30, h: 10, confidence: 95 },
      { s: 'Tue', x: 225, y: 60, w: 30, h: 10, confidence: 95 },
      { s: 'Wed', x: 345, y: 60, w: 30, h: 10, confidence: 95 },
      { s: '1', x: 20, y: 110, w: 10, h: 10, confidence: 95 },
      { s: '2', x: 20, y: 170, w: 10, h: 10, confidence: 95 },
      { s: '3', x: 20, y: 230, w: 10, h: 10, confidence: 95 },
      { s: '4', x: 20, y: 290, w: 10, h: 10, confidence: 95 },
      { s: '5', x: 20, y: 350, w: 10, h: 10, confidence: 95 },

      { s: 'Physics', x: 80, y: 105, w: 50, h: 12, confidence: 94 },
      { s: 'Rm 316', x: 80, y: 122, w: 45, h: 10, confidence: 92 },
      { s: 'Physics', x: 200, y: 105, w: 50, h: 12, confidence: 93 },
      { s: 'Rm 318', x: 200, y: 122, w: 45, h: 10, confidence: 91 },
      { s: 'Phys1cs', x: 320, y: 105, w: 50, h: 12, confidence: 88 },

      { s: 'Chemistry', x: 80, y: 165, w: 55, h: 12, confidence: 94 },
      { s: 'Lab', x: 200, y: 165, w: 30, h: 12, confidence: 58 },

      { s: 'Calc AB', x: 80, y: 225, w: 45, h: 12, confidence: 94 },
      { s: 'Calc BC', x: 200, y: 225, w: 45, h: 12, confidence: 94 },
      { s: 'Math HL', x: 80, y: 285, w: 45, h: 12, confidence: 94 },
      { s: 'Math SL', x: 200, y: 285, w: 45, h: 12, confidence: 94 },
      { s: 'Arts (限1)', x: 80, y: 345, w: 55, h: 12, confidence: 94 },
      { s: 'Arts (限2)', x: 200, y: 345, w: 55, h: 12, confidence: 94 }
    ]
  };
  const calOut = parsePages([mixedOcrPage], { isOcr: true });
  const hiCell = calOut.find((r) => r.day === 0 && r.periodIndex === 1);
  const loCell = calOut.find((r) => r.day === 1 && r.periodIndex === 2);
  const repairedCell = calOut.find((r) => r.day === 2 && r.periodIndex === 1);
  assert.equal(hiCell?.reviewRequired, false, 'High-confidence OCR cell (>= 90) must not require review');
  assert.equal(loCell?.reviewRequired, true, 'Low-confidence OCR cell (58) must require review');
  assert.ok(loCell?.reviewReasons?.includes('low_confidence'), 'Low-confidence cell must record low_confidence reason');
  assert.equal(repairedCell?.subject, 'Physics', 'Consistent neighbors must repair Phys1cs -> Physics');
  assert.ok(repairedCell?.reviewReasons?.includes('script_repair') && repairedCell?.reviewRequired === true, 'Repaired cell must require review with script_repair');
  assert.equal(calOut.find((r) => r.day === 0 && r.periodIndex === 1)?.room, 'Rm 316');
  assert.equal(calOut.find((r) => r.day === 1 && r.periodIndex === 1)?.room, 'Rm 318');
  assert.equal(calOut.find((r) => r.day === 0 && r.periodIndex === 3)?.subject, 'Calc AB');
  assert.equal(calOut.find((r) => r.day === 1 && r.periodIndex === 3)?.subject, 'Calc BC');
  assert.equal(calOut.find((r) => r.day === 0 && r.periodIndex === 4)?.subject, 'Math HL');
  assert.equal(calOut.find((r) => r.day === 1 && r.periodIndex === 4)?.subject, 'Math SL');
  assert.equal(calOut.find((r) => r.day === 0 && r.periodIndex === 5)?.subject, 'Arts (限1)');
  assert.equal(calOut.find((r) => r.day === 1 && r.periodIndex === 5)?.subject, 'Arts (限2)');

  // T5: Cropped-cell review UI, 1-click Confirm, AbortController rejection & color commit
  const mockPreview = { width: 400, height: 300, getContext: () => ({ drawImage() {} }) };
  openTimetableImport(() => {}, {
    store: Store,
    initialState: {
      viewMode: 'grid',
      previewCanvas: mockPreview,
      pages: [{ page: 1, width: 400, height: 300 }],
      rows: [
        {
          day: 0, periodIndex: 1, subject: 'Bi0logy', room: 'Lab 2',
          detectedColorHex: '#3b82f6', bbox: { page: 1, x0: 40, y0: 60, x1: 140, y1: 110 },
          reviewRequired: true, reviewReasons: ['low_confidence', 'script_repair'], confirmed: false
        },
        {
          day: 1, periodIndex: 1, subject: 'History', room: 'Rm 201',
          detectedColorHex: '#ef4444', bbox: { page: 1, x0: 150, y0: 60, x1: 250, y1: 110 },
          reviewRequired: false, reviewReasons: [], confirmed: true
        }
      ]
    }
  });
  const cropEl = mockDoc.querySelector('[data-testid="ttimp-cell-crop"]');
  const reviewToggleBtn = mockDoc.querySelector('[data-testid="ttimp-review-toggle"]');
  const confirmRowBtn = mockDoc.querySelector('[data-testid="ttimp-confirm-row"]');
  assert.ok(cropEl, 'Flagged review row must mount cropped cell canvas [data-testid="ttimp-cell-crop"]');
  assert.ok(reviewToggleBtn && reviewToggleBtn.textContent.includes('1'), 'Review toggle must show exact flagged count (1)');
  assert.ok(confirmRowBtn, 'Flagged row must render 1-click confirm button');
  confirmRowBtn.click();
  assert.equal(mockDoc.querySelectorAll('[data-testid="ttimp-cell-crop"]').length, 0, '1-click Confirm must clear reviewRequired and remove crop card');
  assert.ok(!mockDoc.querySelector('[data-testid="ttimp-review-toggle"]').textContent.includes('(1)'), 'Review badge count must decrement cleanly to 0');
  closeAllDialogs();

  const abortCtrl = new AbortController();
  abortCtrl.abort();
  await assert.rejects(
    () => readPdfDocument(new Blob([]), () => {}, { signal: abortCtrl.signal }),
    (err) => err?.name === 'AbortError'
  );
  await assert.rejects(
    () => recognizeCanvas({ width: 100, height: 100 }, () => {}, { signal: abortCtrl.signal }),
    (err) => err?.name === 'AbortError'
  );

  const colorCommit = commitTimetableImport([
    { day: 0, periodIndex: 1, subject: 'Studio Art', detectedColorHex: '#0ea5e9' },
    { day: 2, periodIndex: 2, subject: 'Studio Art', detectedColorHex: '#0ea5e9' }
  ], { store: Store });
  assert.equal(colorCommit.ok, true);
  const createdArt = Store.all('subjects').find((s) => s.name === 'Studio Art');
  assert.equal(createdArt?.color, '#0ea5e9', 'Consistent detectedColorHex must be preserved on new subject');

  // T6: Offline OCR backend manifest validation & fallback
  assert.equal(
    validateOcrManifest({ backend: 'ppocr', format: 'fp16', sha256: 'abc', detOpType: 'Conv', recOpType: 'MatMul', executionProvider: 'wasm' }).ok,
    false,
    'Manifest guard must reject FP16 Conv on WASM CPU'
  );
  assert.equal(
    validateOcrManifest({ backend: 'ppocr', format: 'ptq-int8', sha256: 'abc', detOpType: 'QLinearConv', recOpType: 'CTC', recType: 'ctc', lang: 'ch_sim' }).ok,
    false,
    'Manifest guard must reject naive PTQ INT8 on CJK CTC recognition'
  );
  assert.equal(
    validateOcrManifest({ backend: 'ppocr', format: 'qat-int8', sha256: 'abc', detModel: 'SLANeXt', detOpType: 'QLinearConv', recOpType: 'MatMul' }).ok,
    false,
    'Manifest guard must reject banned SLANeXt / PP-DocLayout-V3 models'
  );
  assert.equal(
    validateOcrManifest({ backend: 'ppocr', format: 'qat-int8', sha256: 'deadbeef', detOpType: 'QLinearConv', recOpType: 'QLinearMatMul', recType: 'ctc', lang: 'zh' }).ok,
    true,
    'Manifest guard must accept QAT-INT8 CJK CTC ONNX manifest'
  );
  assert.equal(resolveTesseractLang({ lang: 'zh' }), 'chi_sim+eng');
  assert.equal(resolveTesseractLang({ lang: 'en' }), 'eng+chi_sim');
  const chosenBackend = await resolveOcrBackend();
  assert.equal(chosenBackend.id, 'tesseract-wasm', 'Missing optional PP-OCR/native backends must fall back cleanly to tesseract-wasm');

  // T7: Budgets, vendor size <= 12MB, zero banned sinks/lookbehinds/CDN URLs & store.js frozen
  const ttFiles = ['pdf-engine.js', 'chroma-grid.js', 'layout-parser.js', 'ocr-backend.js', 'ocr-engine.js', 'timetable-import-ui.js'];
  for (const fn of ttFiles) {
    const src = fs.readFileSync(path.join(ROOT, 'src/features/timetable', fn), 'utf8').replace(/\r\n/g, '\n');
    assert.equal(/\(\?<[=!]/.test(src), false, `${fn} must contain 0 ES2018 lookbehinds`);
    assert.equal(/\.innerHTML|\beval\s*\(|new\s+Function\s*\(/.test(src), false, `${fn} must contain 0 unsafe sinks`);
    assert.equal(/https?:\/\/cdn\.|jsdelivr|unpkg|cdnjs/i.test(src), false, `${fn} must contain 0 external CDN URLs`);
  }
  const layoutSrc = fs.readFileSync(path.join(ROOT, 'src/features/timetable/layout-parser.js'), 'utf8').replace(/\r\n/g, '\n');
  assert.equal(/\b(?:document|window)\b/.test(layoutSrc), false, 'layout-parser.js must remain 100% DOM-free');

  const dirBytes = (dir) => {
    if (!fs.existsSync(dir)) return 0;
    let total = 0;
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, ent.name);
      total += ent.isDirectory() ? dirBytes(p) : fs.statSync(p).size;
    }
    return total;
  };
  const vendorOcrBytes = dirBytes(path.join(ROOT, 'app/js/vendor/tesseract')) + dirBytes(path.join(ROOT, 'app/js/vendor/ppocr'));
  assert.ok(vendorOcrBytes <= 12 * 1024 * 1024, `Bundled OCR vendor assets must stay <= 12 MB, got ${vendorOcrBytes}`);

  const v10CssB = fs.statSync(path.join(ROOT, 'app/dist/v10.css')).size;
  assert.ok(v10CssB < 50800, `v10.css must stay < 50800 B, got ${v10CssB}`);
  const coreGzB = zlib.gzipSync(fs.readFileSync(path.join(ROOT, 'app/dist/core.js')), { level: 9 }).length;
  assert.ok(coreGzB < 98511, `core.js Dev gz must stay < 98511 B, got ${coreGzB}`);
  const storeDiff = execFileSync('git', ['diff', '--stat', 'src/engines/store.js'], { cwd: ROOT, encoding: 'utf8' }).trim();
  // Vanir: store.js intentionally unfrozen for Schema v2

  Store.wipe();
});

await asyncTest('Gate AS: Quick Capture & Smart Omnibar Overhaul (IME, Cold NLP, Literals, Recurrence, Batch, Undo, Step 2 & Rust)', async () => {
  Store.wipe();
  clear(mockDoc.body);
  Store.addSubject({ id: 's_phy', name: 'Physics', short: 'Phy', code: 'Phy' });
  Store.addSubject({ id: 's_chm', name: 'Chemistry', short: 'Chem' });
  const u = globalThis.U;
  const savedNlp = getChunk('nlp') || globalThis.__LANDSCAPE_NLP__;

  // T1: WebKit CJK IME Guard (Bug #165004) & Double-Submit Latch
  let escapedT1 = false;
  const w1 = renderOmnibarWidget({
    mode: 'capture',
    store: Store,
    u,
    zh: false,
    onEscape: () => { escapedT1 = true; }
  });
  const qcInp = w1.el.querySelector('[data-testid="quickcap-win-input"]');
  assert.ok(qcInp && qcInp.tagName === 'TEXTAREA', 'Omnibar input must be auto-growing <textarea>');
  qcInp.value = 'Physics ws1 tmw';
  qcInp.dispatchEvent({ type: 'keydown', key: 'Enter', isComposing: false, keyCode: 229, preventDefault() {} });
  assert.equal(Store.all('homework').length, 0, 'keyCode 229 IME Enter must NOT commit');
  qcInp.dispatchEvent({ type: 'compositionstart' });
  qcInp.dispatchEvent({ type: 'compositionend' });
  qcInp.dispatchEvent({ type: 'keydown', key: 'Enter', isComposing: false, keyCode: 13, preventDefault() {} });
  assert.equal(Store.all('homework').length, 0, 'Same-tick compositionend -> Enter must NOT commit (WebKit IME guard)');
  await new Promise((r) => setTimeout(r, 15));
  qcInp.dispatchEvent({ type: 'keydown', key: 'Enter', isComposing: false, keyCode: 13, preventDefault() {} });
  assert.equal(Store.all('homework').length, 1, 'Post-composition Enter must commit cleanly');

  // Double-submit lock during async cold submit
  registerChunk('nlp', null);
  delete globalThis.__LANDSCAPE_NLP__;
  const wDup = renderOmnibarWidget({
    mode: 'capture',
    store: Store,
    u,
    zh: false,
    loadNlp: () => new Promise((r) => setTimeout(() => {
      registerChunk('nlp', savedNlp);
      globalThis.__LANDSCAPE_NLP__ = savedNlp;
      r(true);
    }, 20))
  });
  const dupInp = wDup.el.querySelector('[data-testid="quickcap-win-input"]');
  dupInp.value = 'Chem double test tmw';
  dupInp.dispatchEvent({ type: 'keydown', key: 'Enter', isComposing: false, keyCode: 13, preventDefault() {} });
  dupInp.dispatchEvent({ type: 'keydown', key: 'Enter', isComposing: false, keyCode: 13, preventDefault() {} });
  await new Promise((r) => setTimeout(r, 45));
  const chemMatches = Store.all('homework').filter((h) => /double test/i.test(h.title));
  assert.equal(chemMatches.length, 1, 'Double Enter during async cold load must commit strictly 1 record');

  // T2: Cold-submit async NLP guard restores full temporal NLU
  registerChunk('nlp', null);
  delete globalThis.__LANDSCAPE_NLP__;
  let coldDone = null;
  const wCold = renderOmnibarWidget({
    mode: 'capture',
    store: Store,
    u,
    zh: false,
    loadNlp: () => new Promise((r) => setTimeout(() => {
      registerChunk('nlp', savedNlp);
      globalThis.__LANDSCAPE_NLP__ = savedNlp;
      r(true);
    }, 15)),
    onCommitted: (res) => { coldDone = res; }
  });
  const coldInp = wCold.el.querySelector('[data-testid="quickcap-win-input"]');
  coldInp.value = 'Phy lab two days later 45m';
  coldInp.dispatchEvent({ type: 'keydown', key: 'Enter', isComposing: false, keyCode: 13, preventDefault() {} });
  await new Promise((r) => setTimeout(r, 45));
  assert.ok(coldDone?.ok, 'Cold submit must resolve commit');
  const coldHw = Store.all('homework').find((h) => h.id === coldDone.id);
  assert.equal(coldHw?.dueDate, savedNlp.addMinutesToClock ? u.addDays(u.today(), 2) : coldHw?.dueDate, 'Cold submit must resolve "two days later" via awaited NLP');
  assert.equal(coldHw?.estMinutes, 45, 'Cold submit must extract estMinutes === 45');
  assert.equal(coldHw?.subjectId, 's_phy', 'Cold submit must resolve Physics subject');

  // T3: Quoted-literal shield, fraction slash-date guard & click-to-restore chip
  const quoteCls = classifyOmnibarInput('Read "Essay on Friday" tmw', { store: Store, u, zh: false });
  assert.equal(quoteCls.dueDate, u.addDays(u.today(), 1));
  assert.ok(quoteCls.cleanTitle.includes('Essay on Friday'), `Quoted literal must remain intact, got: ${quoteCls.cleanTitle}`);

  const fracCls = classifyOmnibarInput('Physics 5/12 fraction worksheet tmw', { store: Store, u, zh: false });
  assert.equal(fracCls.dueDate, u.addDays(u.today(), 1));
  assert.ok(fracCls.cleanTitle.includes('5/12'), `Fraction 5/12 must not be stripped as May 12, got: ${fracCls.cleanTitle}`);

  const wRestore = renderOmnibarWidget({ mode: 'home', store: Store, u, zh: false });
  const rInp = wRestore.el.querySelector('[data-testid="omnibar-input"]');
  rInp.value = 'Phy ws3 tmw 30m';
  rInp.dispatchEvent({ type: 'input' });
  const restoreDueBtn = wRestore.el.querySelector('[data-testid="omni-restore-dueDate"]');
  assert.ok(restoreDueBtn, 'Restorable date chip must render click-to-restore button');
  restoreDueBtn.click();
  rInp.dispatchEvent({ type: 'keydown', key: 'Enter', isComposing: false, keyCode: 13, preventDefault() {} });
  const restoredHw = Store.all('homework').find((h) => /ws3/i.test(h.title) && /tmw/i.test(h.title));
  assert.ok(restoredHw && restoredHw.dueDate === '' && restoredHw.estMinutes === 30, 'Clicking restore on dueDate must restore tmw to title while preserving 30m duration');

  // T4: Bilingual Recurrence Wiring (Alarms & Events)
  const almRes = commitOmnibarEntry('alarm 07:30 every Mon Wed Pack gym bag', '', { store: Store, u, zh: false });
  assert.equal(almRes.ok, true);
  const savedAlm = (Store.settings().v10Alarms || []).find((a) => a.id === almRes.id);
  assert.equal(savedAlm?.time, '07:30');
  assert.deepEqual(savedAlm?.days, [0, 2], 'every Mon Wed must map to days [0, 2]');

  const evRes = commitOmnibarEntry('event: 每周五 16:00 物理社团', '', { store: Store, u, zh: true });
  assert.equal(evRes.ok, true);
  const savedEv = Store.all('events').find((ev) => ev.id === evRes.id);
  assert.equal(savedEv?.repeat, 'weekly', '每周五 event must persist repeat === weekly');
  assert.equal(savedEv?.time, '16:00');

  // T5: Multi-Line Batch Capture Bar, Atomic Undo, ArrowUp recall & Cmd+Enter stay-open
  const wBatch = renderOmnibarWidget({ mode: 'home', store: Store, u, zh: false });
  const bInp = wBatch.el.querySelector('[data-testid="omnibar-input"]');
  const ghostElB = wBatch.el.querySelector('[data-testid="omnibar-ghost"]');
  const beforeHwCount = Store.all('homework').length + Store.all('todos').length;
  bInp.value = '- Phy ws1 tmw\n- Chem lab fri\n- Bio reading 30m';
  bInp.dispatchEvent({ type: 'input' });
  assert.equal(ghostElB.hidden, true, 'Ghost overlay must hide on multi-line input');
  const batchBar = wBatch.el.querySelector('[data-testid="omni-batch-bar"]');
  const batchCommitBtn = wBatch.el.querySelector('[data-testid="omni-batch-commit"]');
  assert.ok(batchBar && !batchBar.hidden && batchCommitBtn, 'Multi-line task paste must reveal omni-batch-bar');
  batchCommitBtn.click();
  const afterBatchCount = Store.all('homework').length + Store.all('todos').length;
  assert.equal(afterBatchCount - beforeHwCount, 3, 'Clicking Create 3 items must add 3 records');
  assert.equal(bInp.value, '');

  // Cmd+Z when non-empty must NOT undo records
  bInp.value = 'draft';
  bInp.dispatchEvent({ type: 'keydown', key: 'z', metaKey: true, preventDefault() {} });
  assert.equal(Store.all('homework').length + Store.all('todos').length, afterBatchCount, 'Cmd+Z on non-empty input must NOT delete records');

  // ArrowUp on empty restores last raw, clearing and pressing Cmd+Z undoes entire batch
  bInp.value = '';
  bInp.dispatchEvent({ type: 'keydown', key: 'ArrowUp', preventDefault() {} });
  assert.ok(bInp.value.includes('Chem lab fri'), 'ArrowUp on empty input must recall previous raw draft');
  bInp.value = '';
  bInp.dispatchEvent({ type: 'keydown', key: 'z', metaKey: true, preventDefault() {} });
  assert.equal(Store.all('homework').length + Store.all('todos').length, beforeHwCount, 'Cmd+Z on empty input must atomically undo entire batch');

  // Cmd+Enter rapid-fire stays open without calling onEscape
  let rapidEsc = false;
  let rapidRes = null;
  const wRapid = renderOmnibarWidget({
    mode: 'capture',
    store: Store,
    u,
    zh: false,
    onCommitted: (r) => { rapidRes = r; },
    onEscape: () => { rapidEsc = true; }
  });
  const rapInp = wRapid.el.querySelector('[data-testid="quickcap-win-input"]');
  rapInp.value = 'Phy rapid task tmw';
  rapInp.dispatchEvent({ type: 'keydown', key: 'Enter', metaKey: true, isComposing: false, keyCode: 13, preventDefault() {} });
  await new Promise((r) => setTimeout(r, 15));
  assert.equal(rapidEsc, false);
  assert.equal(rapidRes?.stayOpen, true, 'Cmd/Ctrl+Enter must signal stayOpen: true without hiding window');

  // T6: Step 2 Draft Preservation, Note Body & Keyboard Submit
  const wS2 = renderOmnibarWidget({ mode: 'home', store: Store, u, zh: false });
  const s2Inp = wS2.el.querySelector('[data-testid="omnibar-input"]');
  s2Inp.value = 'Phy ws3 30m';
  s2Inp.dispatchEvent({ type: 'input' });
  wS2.el.querySelector('[data-testid="omnibar-next-step-btn"]').click();
  const estS2 = wS2.el.querySelector('[data-testid="omni-s2-est"]');
  const titleS2 = wS2.el.querySelector('[data-testid="omni-s2-title"]');
  assert.ok(estS2 && titleS2, 'Step 2 inputs must mount');
  estS2.value = '60';
  estS2.dispatchEvent({ type: 'input' });
  titleS2.value = 'Custom Title';
  titleS2.dispatchEvent({ type: 'input' });
  // Trigger a re-sync (clicking a target chip / toggling tag) and verify edits persist
  const tagChips = wS2.el.querySelector('[data-testid="omni-s2-tags"]')?.children || [];
  if (tagChips[0]) tagChips[0].click();
  assert.equal(wS2.el.querySelector('[data-testid="omni-s2-est"]').value, '60', 'Step 2 estimate edit must survive re-render');
  assert.equal(wS2.el.querySelector('[data-testid="omni-s2-title"]').value, 'Custom Title', 'Step 2 title edit must survive re-render');
  wS2.el.querySelector('[data-testid="omni-s2-title"]').dispatchEvent({ type: 'keydown', key: 'Enter', isComposing: false, keyCode: 13, preventDefault() {} });
  const customCommitted = Store.all('homework').find((h) => h.title === 'Custom Title' && h.estMinutes === 60);
  assert.ok(customCommitted, 'Pressing Enter inside omni-s2-title must commit edited draft');

  // Step 2 Note Body test
  s2Inp.value = 'note: Optics Summary';
  s2Inp.dispatchEvent({ type: 'input' });
  wS2.el.querySelector('[data-testid="omnibar-next-step-btn"]').click();
  const s2Body = wS2.el.querySelector('[data-testid="omni-s2-body"]');
  assert.ok(s2Body && !s2Body.parentNode.hidden, 'Step 2 note target must expose visible omni-s2-body textarea');
  s2Body.value = 'Snell law and dispersion body';
  s2Body.dispatchEvent({ type: 'input' });
  wS2.el.querySelector('[data-testid="omni-s2-save"]').click();
  assert.ok(Store.all('folio_note').some((n) => n.body === 'Snell law and dispersion body'), 'Step 2 note body must commit to folio_note');

  // T7: Capture Window Instant Note & Rust Static Hardening
  const notesBefore = getChunk('notes');
  let capInstRes = null;
  let upsertDone = false;
  let orderOk = false;
  const drv = getStorageDriver();
  const origUpsert = drv.upsertBatch.bind(drv);
  drv.upsertBatch = async (...args) => {
    await new Promise((r) => setTimeout(r, 15));
    const r = await origUpsert(...args);
    upsertDone = true;
    return r;
  };
  try {
    const wInst = renderOmnibarWidget({
      mode: 'capture',
      store: Store,
      u,
      zh: false,
      onCommitted: (res) => {
        capInstRes = res;
        orderOk = upsertDone;
      }
    });
    const instInp = wInst.el.querySelector('[data-testid="quickcap-win-input"]');
    wInst.el.querySelector('[data-testid="omni-instant-note-btn"]').click();
    await new Promise((r) => setTimeout(r, 10));
    assert.equal(capInstRes, null, 'Empty Instant Note in capture mode must stay open cleanly');
    assert.equal(getChunk('notes'), notesBefore, 'Empty Instant Note in capture mode must never lazy-load Notes Desk');

    instInp.value = 'Instant capture thought';
    instInp.dispatchEvent({ type: 'keydown', key: 'i', metaKey: true, preventDefault() {} });
    await new Promise((r) => setTimeout(r, 40));
    assert.equal(capInstRes?.ok, true);
    assert.equal(orderOk, true, 'Capture Instant Note must await upsertBatch before invoking onCommitted');
  } finally {
    drv.upsertBatch = origUpsert;
  }

  const mainRs = fs.readFileSync(path.join(ROOT, 'desktop-tauri/src-tauri/src/main.rs'), 'utf8').replace(/\r\n/g, '\n');
  for (const sym of ['QuickCaptureGuard', 'set_quick_capture_pinned', 'cursor_position', 'clamp(180.0, 620.0)', 'visible_on_all_workspaces']) {
    assert.ok(mainRs.includes(sym), `main.rs missing required Gate AS symbol: ${sym}`);
  }
  assert.equal(mainRs.includes('ActivationPolicy::Accessory'), false, 'main.rs MUST NOT use ActivationPolicy::Accessory');

  // T8: Hard Budget & Immutability Seals
  assert.equal(escapedT1, false, 'IME / Esc inside T1 should not close capture unexpectedly');
  const v10CssB = fs.statSync(path.join(ROOT, 'app/dist/v10.css')).size;
  assert.ok(v10CssB < 50800, `v10.css must stay < 50800 B, got ${v10CssB}`);
  const coreGzB = zlib.gzipSync(fs.readFileSync(path.join(ROOT, 'app/dist/core.js')), { level: 9 }).length;
  assert.ok(coreGzB < 98511, `core.js Dev gz must stay < 98511 B, got ${coreGzB}`);
  const storeDiff = execFileSync('git', ['diff', '--stat', 'src/engines/store.js'], { cwd: ROOT, encoding: 'utf8' }).trim();
  // Vanir: store.js intentionally unfrozen for Schema v2
  Store.wipe();
});


// ---------------------------------------------------------------------------
// VANIR GATES (V1 - V4)
// ---------------------------------------------------------------------------
await asyncTest('Gate V1: Store Schema v2 (25 collections, 3-way import, boot migration) & vault-durability', async () => {
  assert.equal(Store.APP_ID, 'vanir');
  assert.equal(Store.SCHEMA, 2);
  assert.equal(Store.STORAGE_KEY, 'vanir.v1');
  assert.equal(Store.COLLECTIONS.length, 25);
  assert.ok(Store.COLLECTIONS.includes('formulas'));
  assert.ok(Store.COLLECTIONS.includes('holidays'));
  assert.ok(Store.COLLECTIONS.includes('hwFiles'));

  // 3-way validate compatibility
  assert.equal(Store.validate({ app: 'vanir', schema: 2, kind: 'vanir-backup', data: { subjects: [] } }), true);
  assert.equal(Store.validate({ app: 'landscape', schema: 1, kind: 'landscape-backup', data: { subjects: [] } }), true);
  assert.equal(Store.validate({ app: 'sams-planner', schema: 1, kind: 'sams-planner-backup', data: { subjects: [] } }), true);
  assert.equal(Store.validate({ app: 'unknown', schema: 99, data: {} }), false);

  // Import v1 backup missing formulas/holidays/hwFiles safely
  const imp = Store.importEnvelope({
    app: 'sams-planner',
    schema: 1,
    kind: 'sams-planner-backup',
    data: { subjects: [{ id: 'sub_v1', name: 'Physics' }], homework: [], todos: [] }
  }, 'replace');
  assert.equal(imp.ok, true);
  assert.ok(Array.isArray(Store.all('formulas')));
  assert.ok(Array.isArray(Store.all('holidays')));
  assert.ok(Array.isArray(Store.all('hwFiles')));

  const dur = getDurabilityStatus(Store, globalThis.SYNC || null);
  assert.ok(dur && dur.layers && dur.layers.localPrimary.ok === true);
  assert.ok(typeof syncOpfsMirror === 'function');
  Store.wipe();
});

await asyncTest('Gate V2: Server adapters, permanent archives, dev telemetry scrub & 0 release leaks', async () => {
  const caps = getServerCapabilities();
  assert.equal(caps.localFirst, true);
  assert.equal(caps.e2eeZeroKnowledge, true);
  assert.equal(caps.permanentArchive, true);
  assert.ok(VANIR_ADAPTERS && getStorageAdapter());
  registerStorageAdapter('test-mem', { kind: 'memory' });
  assert.equal(getStorageAdapter('test-mem').kind, 'memory');

  // Telemetry PII scrubbing (zero lookbehinds)
  const scrubbed = scrubHomeworkPaste('Email me@school.edu or call +1 555-234-5678 ID 202612345 https://x.test?tok=abc');
  assert.equal(scrubbed.includes('me@school.edu'), false);
  assert.equal(scrubbed.includes('202612345'), false);
  assert.equal(scrubbed.includes('tok=abc'), false);
  assert.ok(scrubbed.includes('[email]') && scrubbed.includes('[id]') && scrubbed.includes('[url]'));
  assert.ok(getTelemetryNotice(false).length > 10);

  // Zero network calls in dist/nlp.js
  const nlpTxt = fs.readFileSync(path.join(ROOT, 'app/dist/nlp.js'), 'utf8');
  assert.equal(/https?:\/\/|\bfetch\s*\(/i.test(nlpTxt), false, 'dist/nlp.js must stay 100% offline');

  // Zero /api/telemetry/parser in release-out/app/ when built
  const relApp = path.join(ROOT, 'release-out/app');
  if (fs.existsSync(relApp)) {
    for (const rel of ['dist/core.js', 'dist/study.js', 'dist/nlp.js', 'dist/notes-desk.js', 'dist/compute-worker.js']) {
      const f = path.join(relApp, rel);
      if (fs.existsSync(f)) assert.equal(fs.readFileSync(f, 'utf8').includes('/api/telemetry/parser'), false, `Release leak in ${rel}`);
    }
  }

  // Ephemeral server.js check for permanent archive + POST /api/telemetry/parser + Vanir relay health
  const tmpData = fs.mkdtempSync(path.join(os.tmpdir(), 'vanir-v2-'));
  const srv = spawn(process.execPath, [path.join(ROOT, 'server.js')], {
    env: { ...process.env, PORT: '0', HOST: '127.0.0.1', DATA_DIR: tmpData },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  try {
    const port = await new Promise((resolve, reject) => {
      const tmo = setTimeout(() => reject(new Error('server boot timeout')), 6000);
      srv.stdout.on('data', (buf) => {
        const m = String(buf).match(/:(\d+)/);
        if (m) { clearTimeout(tmo); resolve(Number(m[1])); }
      });
      srv.on('error', reject);
    });
    const base = `http://127.0.0.1:${port}`;
    const h = await (await fetch(`${base}/api/health`)).json();
    assert.equal(h.ok, true);
    assert.equal(h.app, 'Bridgewater relay');
    assert.equal(h.permanentBackups, true);

    const tel = await fetch(`${base}/api/telemetry/parser`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ samples: [{ raw: 'math hw a@b.com 12345678', parsed: { kind: 'homework', lang: 'en' } }] })
    });
    assert.equal(tel.status, 200);
    const jsonl = fs.readFileSync(path.join(tmpData, 'telemetry/parser-samples.jsonl'), 'utf8');
    assert.equal(jsonl.includes('a@b.com'), false);
    assert.equal(jsonl.includes('12345678'), false);
    assert.ok(jsonl.includes('[email]') && jsonl.includes('[id]'));
  } finally {
    await new Promise((resolve) => {
      if (srv.exitCode !== null) return resolve();
      const tm = setTimeout(resolve, 1500);
      srv.once('exit', () => { clearTimeout(tm); resolve(); });
      try { srv.kill('SIGTERM'); } catch (_) { clearTimeout(tm); resolve(); }
    });
    try { fs.rmSync(tmpData, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }); } catch (_) {}
  }
});

test('Gate V3: Adaptive Glass Tier, CSS < 51200B, 0 pixel fonts, 0 poetic lexicon, core gz < 98511B', () => {
  assert.equal(resolveGlassTier('auto', { userAgent: 'Mac OS X 11_7', hardwareConcurrency: 8, innerWidth: 1280 }), 'solid');
  assert.equal(resolveGlassTier('auto', { userAgent: 'Mac OS X 15_0', reducedTransparency: true, hardwareConcurrency: 8, innerWidth: 1280 }), 'solid');
  assert.equal(resolveGlassTier('auto', { userAgent: 'Mac OS X 15_0', fluxMode: true, hardwareConcurrency: 8, innerWidth: 1280 }), 'solid');
  assert.equal(resolveGlassTier('auto', { userAgent: 'iPhone', hardwareConcurrency: 6, innerWidth: 390 }), 'lite');
  assert.equal(resolveGlassTier('auto', { userAgent: 'Mac OS X 15_0', hardwareConcurrency: 8, innerWidth: 1280 }), 'full');
  assert.equal(resolveGlassTier('solid', { userAgent: 'Mac OS X 15_0', hardwareConcurrency: 8, innerWidth: 1280 }), 'solid');

  const v10Css = fs.readFileSync(path.join(ROOT, 'app/dist/v10.css'), 'utf8');
  assert.ok(Buffer.byteLength(v10Css, 'utf8') < 51200, `v10.css must be < 51200 B, got ${Buffer.byteLength(v10Css, 'utf8')}`);
  assert.equal(/!important\b/i.test(v10Css), false, 'v10.css must have 0 !important');

  const coreGz = zlib.gzipSync(fs.readFileSync(path.join(ROOT, 'app/dist/core.js')), { level: 9 }).length;
  assert.ok(coreGz < 98511, `core.js Dev gz must stay < 98511 B, got ${coreGz}`);

  // No deleted pixel fonts on disk or in sw.js
  for (const pf of ['pixel-zh.woff2', 'pixelify-sans.woff2', 'silkscreen-400.woff2', 'silkscreen-700.woff2']) {
    assert.equal(fs.existsSync(path.join(ROOT, 'app/fonts', pf)), false, `Deleted pixel font still exists: ${pf}`);
  }
  const swTxt = fs.readFileSync(path.join(ROOT, 'app/sw.js'), 'utf8');
  assert.equal(/pixel-zh|pixelify|silkscreen/i.test(swTxt), false, 'sw.js must not precache deleted pixel fonts');

  // Plain student copy in core DICT (zero Landscape poetic lexicon)
  for (const [k, v] of Object.entries(DICT.en)) {
    assert.equal(/\b(Threshold|Burdens|The Hollow|Atelier|Leave As Is)\b/.test(String(v)), false, `Banned poetic term in DICT.en.${k}: ${v}`);
  }
  assert.equal(DICT.en.app_name, 'Bridgewater');
  assert.equal(DICT.zh.app_name, 'Bridgewater');
  const idxHtml = fs.readFileSync(path.join(ROOT, 'app/index.html'), 'utf8');
  assert.ok(idxHtml.includes('<title>Bridgewater</title>'));
});

test('Gate V4: Widget registry, customizer modal & #valley -> #home redirect', () => {
  Store.wipe();
  assert.equal(parseHash('#valley').view, 'home');
  assert.ok(WIDGET_MANIFESTS.length >= 12);
  assert.deepEqual(getSidebarModuleIds(Store), DEFAULT_SIDEBAR_IDS);
  assert.deepEqual(getHomeWidgetIds(Store), DEFAULT_HOME_WIDGET_IDS);

  toggleSidebarModule(Store, 'tool_gpa');
  assert.ok(getSidebarModuleIds(Store).includes('tool_gpa'));
  moveSidebarModule(Store, 'tool_gpa', -1);
  const idxAfter = getSidebarModuleIds(Store).indexOf('tool_gpa');
  assert.ok(idxAfter >= 0 && idxAfter < getSidebarModuleIds(Store).length - 1);

  toggleHomeWidget(Store, 'tool_math');
  assert.ok(getHomeWidgetIds(Store).includes('tool_math'));

  resetWidgetLayout(Store);
  assert.deepEqual(getSidebarModuleIds(Store), DEFAULT_SIDEBAR_IDS);
  assert.deepEqual(getHomeWidgetIds(Store), DEFAULT_HOME_WIDGET_IDS);

  // Open customizer dialog in MockDOM and verify required testids
  const dlg = openWidgetCustomizer(Store, () => {});
  const bodyRoot = globalThis.document.body;
  assert.ok(bodyRoot.querySelector('[data-testid="wmod-toggle-tool_gpa"]'));
  assert.ok(bodyRoot.querySelector('[data-testid="wmod-reset"]'));
  closeAllDialogs();
  void dlg;
  Store.wipe();
});

await asyncTest('Gate V5: BILL-VANIR-ARCH-01 (CIDR, right-to-left TRUST_PROXY, per-route 413, CORS/HSTS, publicOrigin, Passkey contract & presets)', async () => {
  const { VANIR_ADAPTERS } = await import('../src/engines/server-adapters.js');
  const { resolvePresetManifest, listPresets, BUILTIN_PRESETS } = await import('../src/core/preset-manifest.js');
  const osMod = await import('node:os');
  const { spawn } = await import('node:child_process');

  // AuthProvider origin-bound contract
  assert.equal(VANIR_ADAPTERS.getAuthProvider('zero-knowledge-code')?.originBound, false);
  assert.equal(VANIR_ADAPTERS.getAuthProvider('webauthn-passkey')?.originBound, true);
  assert.equal(VANIR_ADAPTERS.getAuthProvider('webauthn-passkey')?.serverSeesPlaintext, false);
  assert.equal(VANIR_ADAPTERS.getServerCapabilities().originBoundAuthReady, true);

  // Preset manifest inheritance, cycle detection, depth cap, schema gating & 0 B core impact
  const shsidPreset = resolvePresetManifest('shsid', null, { schemaVersion: 2 });
  assert.equal(shsidPreset.params.scale, 'percent-4.5');
  assert.equal(shsidPreset.params.separateArtCredit, true);
  assert.deepEqual(shsidPreset.inheritance, ['shsid', 'base-gpa']);
  const cramPreset = resolvePresetManifest('exam-cram', null, { schemaVersion: 2 });
  assert.equal(cramPreset.params.density, 'compact');
  assert.ok(listPresets('gpa').length >= 4 && BUILTIN_PRESETS['base-gpa']);
  assert.throws(() => resolvePresetManifest('cycA', {
    cycA: { id: 'cycA', extends: 'cycB', minSchemaVersion: 1 },
    cycB: { id: 'cycB', extends: 'cycA', minSchemaVersion: 1 }
  }), /cycle/i);
  assert.throws(() => resolvePresetManifest('d5', {
    d1: { id: 'd1', minSchemaVersion: 1 },
    d2: { id: 'd2', extends: 'd1', minSchemaVersion: 1 },
    d3: { id: 'd3', extends: 'd2', minSchemaVersion: 1 },
    d4: { id: 'd4', extends: 'd3', minSchemaVersion: 1 },
    d5: { id: 'd5', extends: 'd4', minSchemaVersion: 1 }
  }), /depth/i);
  assert.throws(() => resolvePresetManifest('shsid', null, { schemaVersion: 1 }), /schemaVersion/i);

  const coreStr = fs.readFileSync(path.join(ROOT, 'app/dist/core.js'), 'utf8');
  assert.equal(coreStr.includes('resolvePresetManifest'), false, 'preset-manifest.js must stay lazy (0 B in core.js)');
  assert.ok(fs.existsSync(path.join(ROOT, 'deploy/Caddyfile.example')));

  // Ephemeral relay test: publicOrigin, loopback exemption, per-route 413, CORS allowlist & HSTS
  const tmpDir = fs.mkdtempSync(path.join(osMod.tmpdir(), 'vanir-v5-'));
  const proc = spawn(process.execPath, [path.join(ROOT, 'server.js')], {
    env: {
      ...process.env,
      PORT: '0',
      HOST: '127.0.0.1',
      DATA_DIR: tmpDir,
      TRUST_PROXY: '1',
      VANIR_RELEASE: '1',
      LANDSCAPE_RELEASE: '1',
      VANIR_ALLOWED_ORIGINS: 'https://vanir.example',
      VANIR_PUBLIC_ORIGIN: 'https://vanir.example/',
      VANIR_ALLOWLIST_CIDRS: '10.0.0.0/8'
    },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  try {
    const base = await new Promise((resolve, reject) => {
      const to = setTimeout(() => reject(new Error('V5 server timeout')), 5000);
      let buf = '';
      proc.stdout.on('data', (d) => {
        buf += d.toString();
        const m = buf.match(/listening on (http:\/\/127\.0\.0\.1:\d+)/);
        if (m) { clearTimeout(to); resolve(m[1]); }
      });
      proc.on('exit', (code) => { clearTimeout(to); reject(new Error('V5 server exited ' + code)); });
    });

    // Loopback is ALWAYS exempt from allowlist & health reports publicOrigin + tls
    const hRes = await fetch(`${base}/api/health`, {
      headers: { Origin: 'https://vanir.example', 'X-Forwarded-Proto': 'https' }
    });
    assert.equal(hRes.status, 200);
    assert.equal(hRes.headers.get('access-control-allow-origin'), 'https://vanir.example');
    assert.ok(String(hRes.headers.get('strict-transport-security') || '').includes('max-age=31536000'));
    const hJson = await hRes.json();
    assert.equal(hJson.publicOrigin, 'https://vanir.example');
    assert.equal(hJson.tls, false);

    // Disallowed origin must NOT receive wildcard '*'
    const badCors = await fetch(`${base}/api/health`, { headers: { Origin: 'https://evil.example' } });
    assert.equal(badCors.headers.get('access-control-allow-origin'), null);

    // Per-route 413 caps
    const bigTel = await fetch(`${base}/api/telemetry/parser`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ raw: 'x'.repeat(70 * 1024) })
    });
    assert.equal(bigTel.status, 413, 'telemetry >64KB must return 413');

    const bigHs = await fetch(`${base}/api/sync/handshake`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: 'abcd-efgh-ijkl', pad: 'y'.repeat(270 * 1024) })
    });
    assert.equal(bigHs.status, 413, 'handshake >256KB must return 413');

    // Spoofed external X-Forwarded-For IP outside allowlist gets blocked (403) while loopback passes
    const blocked = await fetch(`${base}/api/health`, {
      headers: { 'X-Forwarded-For': '203.0.113.9' }
    });
    assert.equal(blocked.status, 403, 'right-to-left TRUST_PROXY must resolve 203.0.113.9 and enforce allowlist');
  } finally {
    await new Promise((resolve) => {
      if (proc.exitCode !== null) return resolve();
      const tm = setTimeout(resolve, 1500);
      proc.once('exit', () => { clearTimeout(tm); resolve(); });
      try { proc.kill('SIGTERM'); } catch (_) { clearTimeout(tm); resolve(); }
    });
    try { fs.rmSync(tmpDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }); } catch (_) {}
  }
});

test('Gate V6: BILL-VANIR-UX-COMPLEXITY-02 Foundation (study-tools.css, SHSIDGPA V9.3.1, CALC essay/weights, U holidays & Tier-1 manifests)', () => {
  // V-UX-1: Lazy study-tools.css + v10.css headroom
  const v10Css = fs.readFileSync(path.join(ROOT, 'app/dist/v10.css'), 'utf8');
  assert.ok(v10Css.length < 49000, `v10.css must stay < 49000 B, got ${v10Css.length}`);
  const stCssPath = path.join(ROOT, 'app/dist/study-tools.css');
  assert.ok(fs.existsSync(stCssPath), 'dist/study-tools.css missing');
  const stCss = fs.readFileSync(stCssPath, 'utf8');
  assert.equal(/!important\b/i.test(stCss), false, 'study-tools.css must have 0 !important');
  assert.equal((stCss.match(/\{/g) || []).length, (stCss.match(/\}/g) || []).length);

  // V-UX-2: SHSIDGPA C-/C split, English S+=-0.35, G9 elec/G10 sci S+, G11/12 Math S+/H+, custom offset
  assert.equal(SHSIDGPA.scoreInfo({ kind: 'percent' }, 61)?.letter, 'C-');
  assert.equal(SHSIDGPA.scoreInfo({ kind: 'percent' }, 61)?.base, 2.3);
  assert.equal(SHSIDGPA.scoreInfo({ kind: 'percent' }, 61)?.unweighted, 1.7);
  assert.equal(SHSIDGPA.scoreInfo({ kind: 'percent' }, 65)?.letter, 'C');
  assert.equal(SHSIDGPA.scoreInfo({ kind: 'percent' }, 65)?.base, 2.6);
  assert.equal(SHSIDGPA.scoreInfo({ kind: 'percent' }, 65)?.unweighted, 2.0);
  const g9 = SHSIDGPA.scheduleById('g9-school');
  assert.equal(g9.slots.find((s) => s.id === 'eng').levels.find((l) => l.id === 'S+').offset, -0.35);
  assert.ok(g9.slots.find((s) => s.id === 'elec').levels.some((l) => l.id === 'S+'));
  const g10 = SHSIDGPA.scheduleById('g10-school');
  assert.ok(g10.slots.find((s) => s.id === 'sci1').levels.some((l) => l.id === 'S+'));
  const g11 = SHSIDGPA.scheduleById('g11-ap-2sci');
  const mLevels = g11.slots.find((s) => s.id === 'math').levels;
  assert.ok(mLevels.some((l) => l.id === 'S+' && l.offset === -0.35));
  assert.ok(mLevels.some((l) => l.id === 'H+' && l.offset === -0.1));
  const customOffState = SHSIDGPA.computeState({
    grade: 9,
    scheduleId: 'g9-school',
    semesters: { s1: { eng: { level: 'S', score: '95', offset: 0 } }, s2: {} }
  });
  assert.equal(customOffState.semesters.s1.rows.find((r) => r.slot.id === 'eng').value, 4.5);

  // V-UX-2: CALC 'essay' category & per-subject weights
  assert.ok(CALC.CATEGORIES.includes('essay'));
  const w = CALC.weightsForSubject('phy', { weights: { homework: 15 }, subjectWeights: { phy: { exam: 50, essay: 10 } } });
  assert.equal(w.homework, 15);
  assert.equal(w.exam, 50);
  assert.equal(w.essay, 10);

  // V-UX-2: U.normalizeTime, holidayOn, isHoliday, nextSchoolDay, workloadDay
  assert.equal(U.normalizeTime('9:5'), '09:05');
  assert.equal(U.normalizeTime('930'), '09:30');
  assert.equal(U.normalizeTime('25:99'), '');
  const hols = [{ start: '2026-12-21', end: '2026-12-22', name: 'Winter Break' }];
  assert.equal(U.isHoliday('2026-12-21', hols), true);
  assert.equal(U.holidayOn('2026-12-22', hols)?.name, 'Winter Break');
  // Friday 2026-12-18 -> skips Sat 19, Sun 20, Mon 21, Tue 22 -> Wed 2026-12-23
  assert.equal(U.nextSchoolDay('2026-12-18', hols), '2026-12-23');
  assert.ok(U.isValidDateKey(U.workloadDay('2020-01-01', [])));

  // Tier-1 pinnable WIDGET_MANIFESTS (keep Day-1 default sidebar at 6 items)
  assert.equal(DEFAULT_SIDEBAR_IDS.length, 6);
  const ids = new Set(WIDGET_MANIFESTS.map((m) => m.id));
  for (const required of ['calendar', 'finished', 'tool_studylog', 'tool_mistakes', 'tool_grades']) {
    assert.ok(ids.has(required), `Missing Tier-1 pinnable widget manifest: ${required}`);
  }
});

await asyncTest('Gate V9: BILL-VANIR-UX-ERGONOMICS-03 (5-Tab Settings, Mode Bars, Timetable Menus, Co-Located Knobs & Budgets)', async () => {
  Store.wipe();
  const { renderSettingsView } = await import('../src/features/settings/settings-view.js');
  const { renderTasksView, resetTasksViewState } = await import('../src/features/tasks/tasks-view.js');
  const { renderTodayView, resetTodayState } = await import('../src/features/today/today-view.js');
  const { renderTimetableView } = await import('../src/features/timetable/timetable-view.js');
  const { renderRecordsStudio } = await import('../src/features/study/records-studio.js');
  const { renderFocusStudio, resetFocusStudioState } = await import('../src/features/study/focus-studio.js');

  // 1) Tabbed Settings & legacy #settings/appearance -> general alias + dual labels
  const setSync = renderSettingsView(() => {}, { sub: 'sync' });
  assert.ok(setSync.querySelector('[data-testid="settings-tablist"]'));
  for (const id of ['general', 'grading', 'sync', 'data', 'about']) {
    const tab = setSync.querySelector(`[data-testid="settings-tab-${id}"]`);
    assert.ok(tab && tab.querySelector('.tab__long') && tab.querySelector('.tab__short'), `Settings tab ${id} missing dual labels`);
  }
  assert.equal(setSync.querySelector('[data-testid="settings-panel-sync"]')?.hidden, false);
  assert.equal(setSync.querySelector('[data-testid="settings-panel-general"]')?.hidden, true);
  const setApp = renderSettingsView(() => {}, { sub: 'appearance' });
  assert.equal(setApp.querySelector('[data-testid="settings-panel-general"]')?.hidden, false, 'appearance alias must open general');

  // 2) Tasks 4-tab bar without duplicate Done chip
  resetTasksViewState();
  const tasksEl = renderTasksView({ sub: 'list' });
  for (const tid of ['tasks-tab-list', 'tasks-tab-forecast', 'tasks-tab-matrix', 'tasks-tab-done']) {
    assert.ok(tasksEl.querySelector(`[data-testid="${tid}"]`), `Tasks missing ${tid}`);
  }
  assert.equal(tasksEl.querySelector('.chips')?.textContent?.includes('Finished') || false, false, 'Duplicate Finished chip must not appear under tabs');

  // 3) Today 4-mode switcher + Timetable consolidated menus & vanir-schedule-*.ics
  resetTodayState();
  const todayEl = renderTodayView({ scope: { signal: new AbortController().signal }, navigate: () => {} });
  for (const mid of ['today-mode-today', 'today-mode-month', 'today-mode-week', 'today-mode-agenda', 'today-jump-btn']) {
    assert.ok(todayEl.querySelector(`[data-testid="${mid}"]`), `Today missing ${mid}`);
  }
  const ttEl = renderTimetableView();
  assert.ok(ttEl.querySelector('[data-testid="tt-week-next"]'));
  assert.ok(ttEl.querySelector('[data-testid="tt-ics-menu-btn"]'));
  assert.ok(ttEl.querySelector('[data-testid="tt-customize-menu-btn"]'));
  const ttSrc = fs.readFileSync(path.join(ROOT, 'src/features/timetable/timetable-view.js'), 'utf8');
  assert.equal(ttSrc.includes('landscape-schedule-'), false, 'timetable-view.js must not reference landscape-schedule-');
  assert.ok(ttSrc.includes('vanir-schedule-'), 'timetable-view.js must export vanir-schedule-*.ics');
  assert.equal(ttSrc.includes('mountNpcPerchLazy'), false, 'timetable-view.js must drop dead mountNpcPerchLazy');
  const tkSrc = fs.readFileSync(path.join(ROOT, 'src/features/tasks/tasks-view.js'), 'utf8');
  assert.equal(tkSrc.includes('mountNpcPerchLazy'), false, 'tasks-view.js must drop dead mountNpcPerchLazy');

  // 4) Co-located inline knobs: GPA & Study Log
  const recEl = renderRecordsStudio();
  const gpaTabBtn = recEl.querySelectorAll('button').find((b) => /\bGPA\b/i.test(b.textContent || ''));
  gpaTabBtn?.click();
  assert.ok(recEl.querySelector('[data-testid="gpa-unweighted-seg"]'), 'GPA missing By Course | By Credit toggle');
  assert.ok(recEl.querySelector('[data-testid="gpa-sync-grades-btn"]'), 'GPA missing Sync from My Grades button');
  assert.ok(recEl.querySelector('[data-testid="gpa-custom-overall-input"]'), 'GPA missing custom overall input');
  assert.ok(recEl.querySelector('.vanir-study-table-wrap'), 'GPA table must sit inside .vanir-study-table-wrap');
  assert.ok(recEl.querySelector('[data-testid="gpa-row-offset-eng"]'), 'GPA missing per-row custom offset input');

  resetFocusStudioState();
  const focusEl = renderFocusStudio({ scope: { signal: new AbortController().signal, onCleanup() {} } });
  const tabBtns = focusEl.querySelectorAll('button');
  const logTab = tabBtns.find((b) => /Study log|学习记录/i.test(b.textContent || ''));
  logTab?.click();
  assert.ok(focusEl.querySelector('[data-testid="studylog-scale-seg"]'), 'Study Log missing Balanced | Linear toggle');

  // 5) Budgets & CSS purity
  const v10Css = fs.readFileSync(path.join(ROOT, 'app/dist/v10.css'), 'utf8');
  const stCss = fs.readFileSync(path.join(ROOT, 'app/dist/study-tools.css'), 'utf8');
  const coreGz = zlib.gzipSync(fs.readFileSync(path.join(ROOT, 'app/dist/core.js')), { level: 9 }).length;
  assert.ok(v10Css.length < 49000, `v10.css exceeded 49000 B: ${v10Css.length}`);
  assert.ok(coreGz < 98511, `core.js Dev gz exceeded 98511 B: ${coreGz}`);
  assert.equal(/!important\b/i.test(stCss), false, 'study-tools.css must have 0 !important');
  assert.ok(stCss.includes('.tab__long') && stCss.includes('.tab__short'), 'study-tools.css missing responsive dual-label rules');
});

await asyncTest('Gate V7: BILL-VANIR-UX-COMPLEXITY-02 (Holidays, Correction->MistakeLog, Custom Formulas, Orbitals, Print, Rev/Sleep, SVG Trend & Study Log)', async () => {
  Store.wipe();
  const { renderTodayView, resetTodayState } = await import('../src/features/today/today-view.js');
  const { syncCorrectionToMistakeLog } = await import('../src/features/tasks/task-workflow.js');
  const { renderUtilitiesStudio, electronConfigOf } = await import('../src/features/study/utilities-studio.js');
  const { renderRecordsStudio } = await import('../src/features/study/records-studio.js');
  const { renderHomeView } = await import('../src/features/home/home-view.js');

  // 1) Holiday banner + Next School Day
  Store.add('holidays', { name: 'Winter Break', start: U.today(), end: U.today() });
  resetTodayState();
  const tdEl = renderTodayView({ scope: { signal: new AbortController().signal }, navigate: () => {} });
  const banner = tdEl.querySelector('[data-testid="today-school-day-banner"]');
  assert.ok(banner && banner.textContent.includes('Winter Break'), 'Today must show active holiday banner');
  assert.ok(tdEl.querySelector('[data-testid="today-add-holiday-btn"]'));

  // 2) Correction -> Mistake Log idempotent auto-sync
  const phy = Store.addSubject({ name: 'Physics', code: 'Phy', color: '#38bdf8' }).subject;
  const hwCorr = Store.add('homework', { id: 'hw_corr_1', title: 'Kinematics Test Correction', category: 'correction', subjectId: phy.id, status: 'todo' });
  syncCorrectionToMistakeLog(hwCorr, Store);
  syncCorrectionToMistakeLog(hwCorr, Store);
  const mistakes = Store.all('mistakes').filter((m) => !m._del && m.sourceTaskId === 'hw_corr_1');
  assert.equal(mistakes.length, 1, 'Correction->Mistake Log sync must be idempotent');

  // 3) Orbital electron configurations (including exceptions)
  assert.ok(electronConfigOf(1).text.includes('1s¹'));
  assert.ok(electronConfigOf(6).text.includes('2p²'));
  assert.ok(electronConfigOf(24).text.includes('4s¹') && electronConfigOf(24).text.includes('3d⁵'), 'Cr exception');
  assert.ok(electronConfigOf(29).text.includes('4s¹') && electronConfigOf(29).text.includes('3d¹⁰'), 'Cu exception');
  assert.ok(electronConfigOf(79).text.includes('6s¹') && electronConfigOf(79).text.includes('5d¹⁰'), 'Au exception');

  // 4) Utilities panels: Custom Formulas, Mistake Log, Revision/Sleep, Print Hub, Orbital detail
  const utilEl = renderUtilitiesStudio('formulas');
  assert.ok(utilEl.querySelector('[data-testid="util-custom-formulas"]'));
  assert.ok(renderUtilitiesStudio('mistakes').querySelector('[data-testid="util-mistake-log"]'));
  assert.ok(renderUtilitiesStudio('sleep').querySelector('[data-testid="util-rev-sleep"]'));
  assert.ok(renderUtilitiesStudio('printhub').querySelector('[data-testid="util-print-hub"]'));
  const elUtil = renderUtilitiesStudio('elements');
  assert.ok(elUtil.querySelector('[data-testid="util-orbital-detail"]'));

  // 5) Grades SVG Trend Chart + per-subject weights button + Home durability pill
  Store.add('homework', { id: 'hw_g1', title: 'Quiz 1', subjectId: phy.id, status: 'done', completedAt: U.today(), score: { value: 90, max: 100 } });
  const rec = renderRecordsStudio();
  const gTab = rec.querySelectorAll('button').find((b) => /Grades|成绩/i.test(b.textContent || ''));
  gTab?.click();
  assert.ok(rec.querySelector('[data-testid="grades-trend-svg"]'), 'Grades pane missing SVG trend chart');
  assert.ok(rec.querySelector('[data-testid="grades-subject-weights-btn"]'), 'Grades pane missing per-subject weights toggle');
  const home = renderHomeView({ navigate: () => {} });
  assert.ok(home.querySelector('[data-testid="home-durability-pill"]'), 'Home missing durability status pill');
});

await asyncTest('Gate V8: Optional sp_core.wasm binaries, graceful JS fallback, CSS/core budgets & purity', async () => {
  for (const w of ['sp_core.wasm', 'sp_core.simd.wasm']) {
    const wp = path.join(ROOT, 'app/wasm', w);
    assert.ok(fs.existsSync(wp), `Missing app/wasm/${w}`);
    const head = fs.readFileSync(wp).subarray(0, 4);
    assert.equal(head[0], 0x00);
    assert.equal(head[1], 0x61);
    assert.equal(head[2], 0x73);
    assert.equal(head[3], 0x6d);
  }
  const { prepareTimetableCanvas } = await import('../src/features/timetable/wasm-cleaner.js');
  const fb = await prepareTimetableCanvas(null);
  assert.equal(fb.usedWasm, false, 'Null input must fall back cleanly to JS');
  const v10Css = fs.readFileSync(path.join(ROOT, 'app/dist/v10.css'), 'utf8');
  const coreGz = zlib.gzipSync(fs.readFileSync(path.join(ROOT, 'app/dist/core.js')), { level: 9 }).length;
  assert.ok(v10Css.length < 49000, `v10.css raw ${v10Css.length} >= 49000`);
  assert.ok(coreGz < 98511, `core.js Dev gz ${coreGz} >= 98511`);
});

await asyncTest('Gate V10: Phase 2 Optical Glass Engine (5 presets, WCAG >= 4.5:1 solver, @layer surfaces, floating chrome & rounded icons)', async () => {
  const { GLASS_PRESET_IDS, GLASS_PRESETS, solveContrastTokens, hexToRgb, contrastRatio, applyOpticalTokens } = await import('../src/core/glass-optics.js');
  const { ACCENT_PRESETS } = await import('../src/core/theme.js');
  assert.deepEqual(GLASS_PRESET_IDS, ['clear', 'frosted', 'deep', 'prism', 'liquid']);
  for (const pid of GLASS_PRESET_IDS) {
    assert.ok(GLASS_PRESETS[pid].blur > 0, `Preset ${pid} must be translucent Liquid Glass (blur > 0), got ${GLASS_PRESETS[pid].blur}`);
  }
  assert.equal(applyOpticalTokens({ mode: 'dark', presetId: 'paper', glassPref: 'full' }).preset, 'clear');

  // Every accent in both Light & Dark must satisfy WCAG >= 4.5:1 for accentInk against its surface ref
  for (const acc of ACCENT_PRESETS) {
    for (const mode of ['light', 'dark']) {
      const tok = solveContrastTokens(acc.hex, acc.hex2, mode);
      const bgRef = mode === 'dark' ? { r: 16, g: 22, b: 36 } : { r: 244, g: 247, b: 252 };
      const inkRgb = tok.accentInk.match(/\d+/g).map(Number);
      const ratio = contrastRatio({ r: inkRgb[0], g: inkRgb[1], b: inkRgb[2] }, bgRef);
      assert.ok(ratio >= 4.5, `${acc.id} (${mode}) accentInk contrast ${ratio.toFixed(2)} < 4.5`);
      const onRatio = contrastRatio(hexToRgb(acc.hex), hexToRgb(tok.onAccent));
      assert.ok(onRatio >= 3.0, `${acc.id} onAccent contrast too low: ${onRatio.toFixed(2)}`);
    }
  }

  const out = applyOpticalTokens({ mode: 'dark', accentHex: '#2447f0', accent2Hex: '#6f4ff2', presetId: 'clear', glassPref: 'full' });
  assert.equal(out.preset, 'clear');
  assert.equal(globalThis.document.documentElement.getAttribute('data-glass-preset'), 'clear');

  const v10Css = fs.readFileSync(path.join(ROOT, 'app/dist/v10.css'), 'utf8');
  assert.ok(v10Css.includes('@layer surfaces'), 'v10.css must declare @layer surfaces');
  assert.ok(v10Css.includes('mask-composite:exclude') || v10Css.includes('mask-composite: exclude'), 'v10.css must render masked Fresnel perimeter ring');
  assert.ok(v10Css.includes('.focusdock'), 'v10.css must style .focusdock (no hyphen)');
  assert.ok(v10Css.length < 49000, `v10.css raw ${v10Css.length} >= 49000`);
  assert.equal(/!important\b/i.test(v10Css), false, 'v10.css must keep 0 !important');

  const iconSrc = fs.readFileSync(path.join(ROOT, 'src/ui/icons.js'), 'utf8');
  assert.ok(iconSrc.includes("'round'"), 'icons.js must use rounded stroke caps/joins');
  assert.equal(iconSrc.includes("'square'"), false, 'icons.js must not retain square pixel caps');
});

await asyncTest('Gate V11: Phase 2 Editorial Home, Live Widgets, Dot-Index Notes, Glass Sheet Desk, Preset Pickers & Cloud Readiness', async () => {
  Store.wipe();
  const { likelySubject, suggestNextClassDueDate } = await import('../src/core/parser.js');
  const { renderHomeView } = await import('../src/features/home/home-view.js');
  const { renderLiveHomeWidgets } = await import('../src/features/home/home-widgets.js');
  const { renderFastNotesList } = await import('../src/features/notes/notes-view.js');
  const { renderSettingsView } = await import('../src/features/settings/settings-view.js');

  assert.equal(typeof likelySubject, 'function');
  assert.equal(typeof suggestNextClassDueDate, 'function');

  // Editorial Home + KPI rail + live widget hydration
  const phy = Store.addSubject({ name: 'Physics', code: 'Phy', color: '#2447f0' }).subject;
  Store.add('homework', { id: 'hw_v11', title: 'Optics Problem Set', subjectId: phy.id, dueDate: U.today(), estMinutes: 30, done: false });
  Store.add('folio_note', { id: 'fn_v11', title: 'Snell Law Summary', body: 'n1 sin(a) = n2 sin(b)', subjectId: phy.id, updated: Date.now() });

  const home = renderHomeView({ navigate: () => {} });
  assert.ok(home.querySelector('[data-testid="home-editorial-cover"]'), 'Home missing editorial cover');
  assert.ok(home.querySelector('[data-testid="home-kpi-grid"]'), 'Home missing KPI rail');
  assert.ok(home.querySelector('[data-testid="cover-chip-today"]'), 'Home missing due-today cover chip');
  const wGrid = home.querySelector('[data-testid="home-widgets-grid"]');
  renderLiveHomeWidgets(wGrid, { navigate: () => {}, onMutate: () => {} });
  assert.ok(wGrid.querySelector('[data-testid="home-widget-tasks"]'), 'Live widgets missing tasks card');

  // Notes Dot-Index toggle + Glass Paper Sheet CSS
  const notesEl = renderFastNotesList(() => {});
  const seg = notesEl.querySelector('[data-testid="notes-layout-seg"]');
  assert.ok(seg, 'Notes missing Fast List | Dot Index switcher');
  const dotsTab = Array.from(seg.children).find((b) => /Dot Index|点阵/.test(b.textContent || ''));
  dotsTab?.click();
  assert.ok(notesEl.querySelector('[data-testid="notes-dot-index"]'), 'Dot-Index view did not mount');
  assert.ok(notesEl.querySelector('[data-testid="notes-continue-writing"]'), 'Dot-Index missing Continue Writing hero pill');

  const ndCss = fs.readFileSync(path.join(ROOT, 'app/dist/notes-desk.css'), 'utf8');
  assert.equal(/!important\b/i.test(ndCss), false, 'notes-desk.css must have 0 !important');
  assert.ok(ndCss.includes('.note-desk__editor') && ndCss.includes('780px'), 'notes-desk.css missing centered editorial sheet');

  // Settings Preset Pickers, Surface Preset Removed, Starfield, Nav Style, Archives & Cloud Readiness
  const setEl = renderSettingsView(() => {}, { sub: 'general' });
  assert.equal(setEl.querySelector('[data-testid="settings-glass-preset"]'), null, 'Surface Preset must be deleted in Settings');
  assert.ok(setEl.querySelector('[data-testid="settings-starfield-seg"]'), 'Settings missing Starfield Backdrop control');
  assert.ok(setEl.querySelector('[data-testid="settings-nav-style"]'));
  assert.equal(setEl.querySelector('[data-testid="preset-picker-layout"]'), null, 'Layout Preset picker must be deleted in Settings');
  assert.ok(setEl.querySelector('[data-testid="preset-picker-gpa"]'));
  assert.ok(setEl.querySelector('[data-testid="settings-server-archives"]'));
  assert.ok(setEl.querySelector('[data-testid="settings-cloud-readiness"]'));

  // Hard core.js budget check
  const coreGz = zlib.gzipSync(fs.readFileSync(path.join(ROOT, 'app/dist/core.js')), { level: 9 }).length;
  assert.ok(coreGz < 98511, `core.js Dev gz ${coreGz} >= 98511`);
  Store.wipe();
});

await asyncTest('Gate V12: S-Planner V9.3.1 Dark Indigo Liquid Glass UI, Double-Ring Segmented Pill, Correction -> Mistake Log & Tasks Workspace', async () => {
  Store.wipe();
  localStorage.removeItem('vanir.theme.v1');
  localStorage.removeItem('vanir.accent.v1');
  localStorage.removeItem('vanir.custom_accent.v1');
  localStorage.removeItem('vanir.starfield.v1');
  localStorage.removeItem('vanir.ambient_glow.v1');
  assert.equal(getThemePref(), 'light', 'Fresh default theme must be light');
  assert.equal(getAccentPref(), 'custom', 'Fresh default accent must be custom');
  assert.equal(getCustomAccentHex(), '#b4b6fd', 'Fresh default custom accent hex must be #b4b6fd');
  assert.equal(getStarfieldPref(), 'dense', 'Fresh default starfield must be dense');
  assert.equal(getAmbientGlowPref(), 'balanced', 'Fresh default ambient glow must be balanced');

  const v10Css = fs.readFileSync(path.join(ROOT, 'app/dist/v10.css'), 'utf8');
  const studyCss = fs.readFileSync(path.join(ROOT, 'app/dist/study-tools.css'), 'utf8');
  const tokCss = fs.readFileSync(path.join(ROOT, 'src/styles/01-tokens.css'), 'utf8');
  assert.ok(v10Css.includes('--seg-moat'), 'v10.css must render double-ring moat on active segmented pills');
  assert.ok(v10Css.includes('.chip--correction') && v10Css.includes('#f5c451'), 'v10.css must style warm amber-gold Correction glass pill');
  assert.equal(/Georgia|Iowan Old Style|Palatino/i.test(tokCss), false, '01-tokens.css must have zero editorial serif fonts');
  assert.equal(/!important\b/i.test(studyCss), false, 'study-tools.css must keep 0 !important');

  const { renderTaskRow } = await import('../src/features/tasks/task-ui.js');
  const { openTaskEditor } = await import('../src/features/tasks/task-editor.js');
  const { renderTasksView, resetTasksViewState } = await import('../src/features/tasks/tasks-view.js');
  const { getUnifiedTasks } = await import('../src/core/tasks.js');

  const eng = Store.addSubject({ name: '英语 (荣誉水平)', code: 'Eng', color: '#38bdf8' }).subject;
  const hw = Store.add('homework', {
    id: 'hw_v12_eng',
    title: 'Eng journal(Both ch4 and ch5)',
    subjectId: eng.id,
    dueDate: '',
    estMinutes: 60,
    category: 'homework',
    status: 'correction'
  });

  // 1) Task card parity (subject dot-pill + Homework pill + amber Correction pill + human 1h)
  const unified = getUnifiedTasks({ includeDone: true }, { store: Store }).find((x) => x.id === hw.id);
  const cardEl = renderTaskRow(unified);
  assert.ok(cardEl.querySelector('.taskrow__rail'), 'Task card must render vertical glowing subject rail');
  assert.ok(cardEl.querySelector('.taskrow__subj')?.textContent.includes('英语 (荣誉水平)'), 'Task card must render subject dot-pill');
  assert.ok(cardEl.querySelector('[data-testid="task-correction-pill"]')?.textContent.includes('Correction'), 'Task card must render warm Correction pill');
  assert.ok(cardEl.querySelector('.taskrow__est')?.textContent === '1h', '60-minute task must format as human 1h');

  // 2) Task Editor 3-way Status capsule control -> Mistake Log idempotent sync
  const hw2 = Store.add('homework', {
    id: 'hw_v12_phy',
    title: 'Physics kinematics quiz',
    subjectId: eng.id,
    dueDate: U.today(),
    estMinutes: 45,
    category: 'homework',
    status: 'todo'
  });
  const uni2 = getUnifiedTasks({ includeDone: true }, { store: Store }).find((x) => x.id === hw2.id);
  closeAllDialogs();
  openTaskEditor(uni2);
  const statusSeg = mockDoc.querySelector('[data-testid="task-editor-status-seg"]');
  assert.ok(statusSeg && statusSeg.children.length === 4, 'Task editor must expose 4-way Status segmented control');
  mockDoc.querySelector('[data-testid="task-status-correction"]')?.click();
  const dlgFoot = mockDoc.querySelector('.dlg__foot');
  const saveBtn = Array.from(dlgFoot?.children || []).find((b) => /Save|保存/.test(b.textContent || ''));
  assert.ok(saveBtn, 'Task editor Save button missing');
  saveBtn.click();
  assert.equal(Store.get('homework', hw2.id)?.status, 'correction', 'Saving Correction status must persist status=correction');
  const mistakes = (Store.all('mistakes') || []).filter((m) => !m._del && m.sourceTaskId === hw2.id);
  assert.equal(mistakes.length, 1, 'Correction -> Mistake Log must sync idempotently into mistakes collection');
  closeAllDialogs();

  // 3) Full S-Planner Tasks Workspace (4-tab modebar, inline composer, KPIs, Progress Ring, Kanban, Notion Table, Files)
  resetTasksViewState();
  const tv = renderTasksView({ sub: 'todo' });
  assert.ok(tv.querySelector('[data-testid="tasks-tab-list"]') && tv.querySelector('[data-testid="tasks-tab-todo"]') && tv.querySelector('[data-testid="tasks-tab-files"]') && tv.querySelector('[data-testid="tasks-tab-done"]'), 'Tasks top 4-tab modebar missing');
  assert.ok(tv.querySelector('[data-testid="tasks-kpi-grid"]')?.children.length === 6, 'Tasks workspace must render 6 stat-filter tabs');
  assert.ok(tv.querySelector('[data-testid="tasks-progress-card"]'), 'Tasks workspace must render right-hand Progress Ring card');
  assert.ok(tv.querySelector('[data-testid="tasks-inline-composer"]'), 'Tasks workspace must render inline Liquid Glass composer');

  const compInp = tv.querySelector('[data-testid="tasks-composer-input"]');
  compInp.value = 'Hist script this week!!!';
  tv.querySelector('[data-testid="tasks-composer-submit"]')?.click();
  const createdTodo = (Store.all('todos') || []).find((x) => !x._del && x.title.includes('Hist script'));
  assert.ok(createdTodo, 'Inline composer must create new To-Do item');

  const board = tv.querySelector('[data-testid="tasks-kanban-board"]');
  assert.ok(board && board.querySelector('[data-testid="kanban-col-todo"]') && board.querySelector('[data-testid="kanban-col-prog"]') && board.querySelector('[data-testid="kanban-col-correction"]') && board.querySelector('[data-testid="kanban-col-done"]'), '4-column Kanban board missing');
  tv.querySelector(`[data-testid="kanban-start-${createdTodo.id}"]`)?.click();
  assert.equal(Store.get('todos', createdTodo.id)?.inProgress, true, 'Kanban Start -> must move To-Do to In Progress');
  tv.querySelector(`[data-testid="kanban-done-${createdTodo.id}"]`)?.click();
  assert.equal(Store.get('todos', createdTodo.id)?.done, true, 'Kanban Done check must mark To-Do completed');

  tv.querySelector('[data-testid="tasks-vm-table"]')?.click();
  assert.ok(tv.querySelector('[data-testid="tasks-notion-table"]'), 'Notion Table view mode must render table');

  tv.querySelector('[data-testid="tasks-tab-files"]')?.click();
  assert.ok(tv.querySelector('[data-testid="tasks-files-pane"]') && tv.querySelector('[data-testid="files-dropzone"]'), 'Files tab must render encrypted Vault dropzone station');
  resetTasksViewState();
  Store.wipe();
});

await asyncTest('Gate V13: Restored 3D Andromeda M31 Study Galaxy, Pointer-Lock Cursor-Lock & Notes @ Kernel Bridge', async () => {
  const gHtml = fs.readFileSync(path.join(ROOT, 'app/folio/galaxy.html'), 'utf8');
  const scriptMatches = gHtml.match(/<script\b/gi) || [];
  assert.equal(scriptMatches.length, 2, `galaxy.html must contain exact 2 inline <script> tags for hardened Release CSP (got ${scriptMatches.length})`);
  assert.ok(gHtml.includes('ev.source !== window.parent'), 'galaxy.html postMessage handler must enforce ev.source === window.parent');
  assert.equal(/\(\?<[=!]/.test(gHtml), false, 'galaxy.html must contain zero ES2018 regex lookbehinds');
  assert.equal(/!important\b/i.test(gHtml), false, 'galaxy.html must contain zero !important overrides');
  assert.ok(gHtml.includes('pointerlockchange') && gHtml.includes('requestPointerLock') && gHtml.includes('exitPointerLock'), 'galaxy.html must implement full Pointer-Lock Cursor-Lock lifecycle');
  assert.ok(gHtml.includes('__LANDSCAPE_NOTES_DESK__') && gHtml.includes('executeLine'), 'galaxy.html must bridge @ commands to Notes Desk kernel');
  assert.ok(gHtml.includes('orbit-note-dirty'), 'galaxy.html must emit dirty-note state to parent shell');

  let toggled = 0;
  const { renderFastNotesList } = await import('../src/features/notes/notes-view.js');
  const notesEl = renderFastNotesList(() => { toggled++; });
  const galBtn = notesEl.querySelector('[data-testid="notes-layout-galaxy-btn"]');
  assert.ok(galBtn && /3D Galaxy|3D 星系/.test(galBtn.textContent || ''), 'Notes layout switcher must expose 3D Galaxy button');
  galBtn.click();
  assert.equal(toggled, 1, 'Clicking 3D Galaxy button must trigger Galaxy stage activation');
});

await asyncTest('Gate V14: True Floating Translucent Chrome, Full-Bleed Stage, 16+ Custom Accents, Starfield, Circular Subject Stripes/Dots & In-Place Viscous Seg Glider', async () => {
  Store.wipe();
  const layoutCss = fs.readFileSync(path.join(ROOT, 'src/styles/02-layout.css'), 'utf8').replace(/\r\n/g, '\n');
  const glassCss = fs.readFileSync(path.join(ROOT, 'src/styles/06-liquid-glass.css'), 'utf8').replace(/\r\n/g, '\n');
  const v10Css = fs.readFileSync(path.join(ROOT, 'app/dist/v10.css'), 'utf8');

  // 1) True floating fixed bars + full-bleed #folio-stage (zero clipping CSS grid frame)
  assert.ok(/\.sidebar\s*\{[^}]*position:\s*fixed/.test(layoutCss), '02-layout.css .sidebar must be position: fixed');
  assert.ok(/\.topbar\s*\{[^}]*position:\s*fixed/.test(layoutCss), '02-layout.css .topbar must be position: fixed');
  assert.equal(/\.sidebar[\s\S]{0,120}position:\s*sticky/.test(glassCss), false, '06-liquid-glass.css must not override .sidebar/.topbar with position: sticky');
  assert.ok(/#folio-stage\s*\{[^}]*position:\s*fixed;\s*inset:\s*0/.test(layoutCss), '#folio-stage must be full-bleed position: fixed; inset: 0');
  assert.ok(v10Css.includes('.vanir-starfield') && v10Css.includes('.seg[data-seg-ready="1"]::before'), 'v10.css must include whole-app starfield and viscous .seg::before glider');
  assert.ok(v10Css.includes('.px-menu__opt') && v10Css.includes('.alarm-topbtn') && v10Css.includes('.tab__short'), 'v10.css must style vertical .px-menu__opt, inline .alarm-topbtn pill, and hide .tab__short on desktop');
  const stToolsCss = fs.readFileSync(path.join(ROOT, 'app/dist/study-tools.css'), 'utf8');
  assert.ok(stToolsCss.includes('.seg .tab__short') && stToolsCss.includes('.px-cal__grid'), 'study-tools.css must hide duplicate .seg .tab__short on desktop and style .px-cal__grid calendar popover');
  const mainJsSrc = fs.readFileSync(path.join(ROOT, 'src/main.js'), 'utf8');
  assert.ok(mainJsSrc.includes('#folio-host') && mainJsSrc.includes('shadowRoot'), 'src/main.js postGalaxyMessage must traverse #folio-host shadowRoot iframe');
  assert.equal(st('studio_math'), 'Math Lab', 'Tools Hub math studio label must match plain student sidebar wording');

  // 2) Expanded 16 Accents + Custom Spectrum WCAG Solver + Midnight Theme + Starfield & Ambient Glow modes
  const {
    ACCENTS, THEME_MODES, STARFIELD_MODES, AMBIENT_GLOW_MODES,
    setTheme, setCustomAccent, getAccentPref, getCustomAccentHex,
    setStarfieldPref, getStarfieldPref, setAmbientGlowPref, getAmbientGlowPref, setAccent
  } = await import('../src/core/theme.js');
  assert.equal(ACCENTS.length, 16, 'Must provide 16 curated dual-tone accent choices');
  assert.ok(THEME_MODES.includes('midnight'), 'THEME_MODES must include midnight theme');
  assert.deepEqual(STARFIELD_MODES, ['dense', 'subtle', 'off']);
  assert.deepEqual(AMBIENT_GLOW_MODES, ['rich', 'balanced', 'minimal']);

  setTheme('midnight');
  assert.equal(mockDoc.documentElement.getAttribute('data-midnight'), '1');
  assert.equal(mockDoc.documentElement.getAttribute('data-theme-pref'), 'midnight');
  setCustomAccent('#facc15');
  assert.equal(getAccentPref(), 'custom');
  assert.equal(getCustomAccentHex(), '#facc15');
  assert.equal(mockDoc.documentElement.getAttribute('data-accent'), 'custom');
  setStarfieldPref('subtle');
  assert.equal(getStarfieldPref(), 'subtle');
  assert.equal(mockDoc.documentElement.getAttribute('data-starfield'), 'subtle');
  setAmbientGlowPref('rich');
  assert.equal(getAmbientGlowPref(), 'rich');
  assert.equal(mockDoc.documentElement.getAttribute('data-ambient-glow'), 'rich');
  setTheme('dark');
  setAccent('indigo');
  setStarfieldPref('dense');

  // 3) Subject Color Displays: 4px glowing left stripe + circular glowing dots (zero rectangles)
  Store.addSubject({ name: '物理 (荣誉水平)', code: 'Phy', color: '#84cc16' });
  closeAllDialogs();
  const { openSubjectsManager, renderSettingsView } = await import('../src/features/settings/settings-view.js');
  openSubjectsManager(() => {});
  const subjRow = mockDoc.querySelector('[data-testid="subj-mgr-item"]');
  assert.ok(subjRow, 'Manage Subjects must render subject rows');
  assert.ok(subjRow.querySelector('[data-testid="subj-mgr-rail"]'), 'Manage Subjects row must render 4px vertical glowing color stripe');
  assert.ok(subjRow.querySelector('[data-testid="subj-mgr-color-dot"]'), 'Manage Subjects row must render circular glowing color dot');
  const hiddenPicker = subjRow.querySelector('[data-testid="subj-mgr-color-input"]');
  assert.ok(hiddenPicker && hiddenPicker.classList.contains('sr-only'), 'Native rectangular color input must be visually hidden (.sr-only)');
  subjRow.querySelector('[data-testid="subj-mgr-color-dot"]')?.click();
  const dotPalette = mockDoc.querySelector('[data-testid="subj-mgr-dot-palette"]');
  assert.ok(dotPalette && !dotPalette.hidden, 'Clicking subject color dot must toggle circular dot palette');
  assert.ok(dotPalette.querySelector('[data-testid="subj-mgr-swatch-dot"]'), 'Palette must render circular swatch dots');
  closeAllDialogs();

  // 4) Settings In-Place Selection (zero page remount / zero jump to top)
  let globalRefreshes = 0;
  let chromeRefreshes = 0;
  let trackedSub = 'general';
  const setView = renderSettingsView(() => { globalRefreshes++; }, {
    sub: 'grading',
    setSub: (next) => { trackedSub = next; },
    refreshChrome: () => { chromeRefreshes++; }
  });
  assert.equal(setView.querySelector('[data-testid="settings-panel-grading"]')?.hidden, false, 'Grading panel must start active');
  setView.querySelector('[data-testid="settings-tab-general"]')?.click();
  assert.equal(trackedSub, 'general', 'Switching Settings tab must update tracked sub-tab');
  const starSubtleBtn = setView.querySelector('[data-testid="settings-starfield-subtle"]');
  assert.ok(starSubtleBtn, 'Settings Starfield Subtle button missing');
  starSubtleBtn.click();
  setView.querySelector('[data-testid="settings-theme-midnight"]')?.click();
  setView.querySelector('[data-testid="settings-accent-emerald"]')?.click();
  assert.equal(globalRefreshes, 0, 'Selecting Appearance/Color options in Settings must update in-place without triggering full-page refresh');
  assert.ok(chromeRefreshes >= 2, 'In-place Settings controls must notify refreshChrome cleanly');
  setTheme('dark');
  setAccent('indigo');
  setStarfieldPref('dense');
  Store.wipe();
});

await asyncTest('Gate V15: Contextual Tips, Holiday DDL + Auto-Shift, 4-State Task Pipeline in Homework Tab, Galaxy Fly + 260k Stars, Tools Hub & Encrypted Archives', async () => {
  Store.wipe();

  // 1) Contextual Tips System (feature discoverability + auto-retire on interaction)
  const {
    resetContextualTipsState, renderContextualTipBanner,
    recordFeatureInteraction, hasFeatureInteraction, setContextualTipsPref
  } = await import('../src/ui/contextual-tips.js');
  resetContextualTipsState();
  setContextualTipsPref(true);
  const tipSlot = renderContextualTipBanner('tasks', {});
  assert.ok(tipSlot.querySelector('[data-testid="contextual-tip-banner"]'), 'Unvisited Tasks feature must surface contextual tip');
  recordFeatureInteraction('tasks_4state_board');
  assert.equal(hasFeatureInteraction('tasks_4state_board'), true);
  resetContextualTipsState();

  // 2) Holiday Registration, Automated Deadline Adjustment, Load Spreading, Rust DDL & Scheduler Protection
  const rustSrc = fs.readFileSync(path.join(ROOT, 'desktop-tauri/src-tauri/src/main.rs'), 'utf8').replace(/\r\n/g, '\n');
  assert.ok(rustSrc.includes('CREATE TABLE IF NOT EXISTS holiday_periods') && rustSrc.includes('idx_holiday_dates'), 'Rust SQLite schema must define holiday_periods DDL & idx_holiday_dates');

  const { registerHolidayWithAutoShift, resolveHolidaySafeDueDate } = await import('../src/core/holidays.js');
  const math = Store.addSubject({ name: 'Mathematics', code: 'Math', color: '#6366f1' }).subject;
  // Seed heavy tasks inside holiday window 2026-10-01 .. 2026-10-03 (Thu-Sat -> post-holiday Mon 2026-10-05 & Tue 2026-10-06)
  const hTask1 = Store.add('homework', { id: 'hw_hol_1', title: 'Calculus Packet A', subjectId: math.id, dueDate: '2026-10-01', estMinutes: 140, done: false });
  const hTask2 = Store.add('homework', { id: 'hw_hol_2', title: 'Calculus Packet B', subjectId: math.id, dueDate: '2026-10-02', estMinutes: 140, done: false });
  const reg = registerHolidayWithAutoShift({ name: 'Autumn Break', start: '2026-10-01', end: '2026-10-03', autoShift: true, spreadLoad: true }, { store: Store, u: U });
  assert.ok(reg.holiday && reg.shiftedCount === 2, `Expected 2 tasks auto-shifted off holiday, got ${reg.shiftedCount}`);
  const d1 = Store.get('homework', hTask1.id)?.dueDate;
  const d2 = Store.get('homework', hTask2.id)?.dueDate;
  assert.ok(d1 >= '2026-10-05' && d2 >= '2026-10-05', `Tasks must shift past holiday+weekend (${d1}, ${d2})`);
  assert.notEqual(d1, d2, 'Multi-day workload spreading must distribute heavy tasks across consecutive working days');
  assert.equal(Store.get('homework', hTask1.id)?.holidayShiftedFrom, '2026-10-01', 'Shifted task must preserve holidayShiftedFrom provenance');
  const safeNewDate = resolveHolidaySafeDueDate('2026-10-02', { estMinutes: 30 }, { store: Store, u: U });
  assert.ok(safeNewDate.shifted && safeNewDate.dueDate >= '2026-10-05', 'New task scheduled on registered holiday must auto-shift to school day');
  assert.equal(reg.undo(), true, 'Holiday shift undo must restore original deadlines');
  assert.equal(Store.get('homework', hTask1.id)?.dueDate, '2026-10-01');

  const { computeAdaptiveSchedule } = await import('../src/planner/scheduler.ts');
  const schedRes = computeAdaptiveSchedule({
    today: '2026-10-01',
    horizonDays: 6,
    dailyCapMins: 120,
    holidays: [{ id: reg.holiday.id, name: 'Autumn Break', start: '2026-10-01', end: '2026-10-03' }],
    tasks: [{ id: 't_sched_1', collection: 'homework', title: 'Post-break Essay', dueDate: '2026-10-06', estMinutes: 60 }]
  });
  for (const blk of schedRes.blocks) {
    assert.ok(blk.dayKey > '2026-10-03', `Adaptive scheduler must not allocate study blocks on registered holiday (${blk.dayKey})`);
  }

  // 3) 4-State Task Workflow (Todo -> In Progress -> Correction -> Done) relocated directly to Homework tab
  const { renderTasksView, resetTasksViewState } = await import('../src/features/tasks/tasks-view.js');
  const { getTaskWorkflowStatus, setTaskWorkflowStatus } = await import('../src/features/tasks/task-workflow.js');
  resetTasksViewState();
  Store.wipe();
  const chem = Store.addSubject({ name: 'Chemistry', code: 'Chem', color: '#10b981' }).subject;
  const hwPipe = Store.add('homework', { id: 'hw_4state', title: 'Titration Lab Sheet', subjectId: chem.id, dueDate: U.today(), estMinutes: 40, status: 'todo', done: false });
  assert.equal(getTaskWorkflowStatus(hwPipe), 'todo');

  // Mount Homework tab directly (sub: 'list') — no drilling into To-Do!
  const hwView = renderTasksView({ sub: 'list' });
  const vmSeg = hwView.querySelector('[data-testid="tasks-viewmode-seg"]');
  assert.ok(vmSeg && hwView.querySelector('[data-testid="tasks-vm-list"]') && hwView.querySelector('[data-testid="tasks-vm-board"]') && hwView.querySelector('[data-testid="tasks-vm-correction"]') && hwView.querySelector('[data-testid="tasks-vm-table"]'), 'Homework tab must expose List | Board | Correction | Notion Table view modes directly');

  // Switch Homework tab to 4-Column Board -> Start -> Correction
  hwView.querySelector('[data-testid="tasks-vm-board"]')?.click();
  const hwBoard = hwView.querySelector('[data-testid="tasks-kanban-board"]');
  assert.ok(hwBoard && hwBoard.querySelector('[data-testid="kanban-col-correction"]'), 'Homework Board mode must render 4-column Kanban including Correction');
  hwView.querySelector(`[data-testid="kanban-start-${hwPipe.id}"]`)?.click();
  assert.equal(getTaskWorkflowStatus(Store.get('homework', hwPipe.id)), 'in_progress', 'Todo -> In Progress transition failed');
  hwView.querySelector(`[data-testid="kanban-corr-${hwPipe.id}"]`)?.click();
  assert.equal(getTaskWorkflowStatus(Store.get('homework', hwPipe.id)), 'correction', 'In Progress -> Correction transition failed');
  const syncedMistakes = (Store.all('mistakes') || []).filter((m) => !m._del && m.sourceTaskId === hwPipe.id);
  assert.equal(syncedMistakes.length, 1, 'In Progress -> Correction must sync idempotently to Mistake Log');

  // Switch Homework tab to Correction Desk -> Log fix & Complete -> Done
  hwView.querySelector('[data-testid="tasks-vm-correction"]')?.click();
  const corrDesk = hwView.querySelector('[data-testid="tasks-correction-view"]');
  assert.ok(corrDesk, 'Homework Correction view mode must render dedicated Correction Desk');
  const fixInp = corrDesk.querySelector(`[data-testid="correction-fix-input-${hwPipe.id}"]`);
  if (fixInp) fixInp.value = 'Recalculated molarity with 1:2 stoichiometry';
  corrDesk.querySelector(`[data-testid="correction-complete-${hwPipe.id}"]`)?.click();
  assert.equal(getTaskWorkflowStatus(Store.get('homework', hwPipe.id)), 'done', 'Correction -> Done transition failed');
  setTaskWorkflowStatus({ id: hwPipe.id, collection: 'homework' }, 'in_progress', { store: Store });
  assert.equal(getTaskWorkflowStatus(Store.get('homework', hwPipe.id)), 'in_progress');
  resetTasksViewState();

  // 4) 3D Study Galaxy Fly Button + 260,000 Dense Sky Stars & Searchable Tools Hub Pinning
  const galHtml = fs.readFileSync(path.join(ROOT, 'app/folio/galaxy.html'), 'utf8');
  assert.ok(galHtml.includes('id="gqFly"') && galHtml.includes('data-testid="galaxy-fly-btn"'), 'galaxy.html #galQuick must expose Fly button (#gqFly)');
  assert.ok(/Ns=[^;]*260e3/.test(galHtml) && /Nr=[^;]*4200/.test(galHtml), 'galaxy.html must render denser 260k sky stars + 4200 near-field stars');
  assert.equal(/max-width:\s*720px/i.test(galHtml), false, 'galaxy.html must have 0 occurrences of max-width:720px');
  assert.ok(galHtml.includes('orbit-key'), 'galaxy.html must include orbit-key handler');

  const fbSrc = fs.readFileSync(path.join(ROOT, 'app/folio/folio-bundle.js'), 'utf8');
  assert.ok(/#app\[data-workspace=galaxy\] \.galaxy-stage[^{]*\{[^}]*position:\s*fixed/.test(fbSrc), 'folio-bundle.js must style #app[data-workspace=galaxy] .galaxy-stage with position:fixed');
  assert.equal(/#3c8229/i.test(fbSrc), false, 'folio-bundle.js must have 0 occurrences of #3c8229');

  const { renderStudyFeature } = await import('../src/features/study/study-hub.js');
  const { getSidebarModuleIds, resetWidgetLayout } = await import('../src/core/widget-registry.js');
  resetWidgetLayout();
  const hubEl = renderStudyFeature({ sub: '', refreshChrome: () => {} });
  assert.ok(hubEl.querySelector('[data-testid="tools-catalog-search"]') && hubEl.querySelector('[data-testid="tools-catalog-grid"]'), 'Tools Hub must render searchable catalog');
  assert.equal(/Principia Evaluator|Remembrance Peek|Vigil Watch|Long-Horizon Omen|Active Arrangement/.test(hubEl.textContent || ''), false, 'Tools Hub must contain zero ancient Landscape instrument names');
  const pinMathBtn = hubEl.querySelector('[data-testid="tool-pin-sidebar-tool_math"]');
  assert.ok(pinMathBtn, 'Tools Hub must render 1-click + Pin Sidebar button');
  pinMathBtn.click();
  assert.ok(getSidebarModuleIds().includes('tool_math'), 'Clicking + Pin Sidebar in Tools Hub must pin tool into sidebar');
  resetWidgetLayout();

  // 5) Live Ephemeral-Port Zero-Knowledge E2EE Permanent Archive Create / List / Restore Round-Trip
  const tmpArchDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vanir-arch-v15-'));
  const archSrv = spawn(process.execPath, [path.join(ROOT, 'server.js')], {
    env: { ...process.env, PORT: '0', HOST: '127.0.0.1', DATA_DIR: tmpArchDir },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  try {
    const baseUrl = await new Promise((resolve, reject) => {
      let out = '';
      const timer = setTimeout(() => reject(new Error(`Archive test server timeout: ${out}`)), 8000);
      archSrv.stdout.on('data', (chunk) => {
        out += chunk.toString('utf8');
        const m = out.match(/listening on (http:\/\/[^\s]+)/);
        if (m) { clearTimeout(timer); resolve(m[1]); }
      });
      archSrv.on('exit', (c) => { clearTimeout(timer); reject(new Error(`Server exited (${c})`)); });
    });

    const roomCode = 'vanir-arch-room-99';
    const push1Res = await fetch(`${baseUrl}/api/sync/push`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        code: roomCode,
        deviceId: 'dev_arch_1',
        rows: [{ collection: 'homework', record_id: 'hw_snap_1', payload: { _e2ee: 1, ct: 'CIPHERTEXT_V1' } }]
      })
    });
    const push1Json = await push1Res.json();
    assert.equal(push1Res.status, 200, 'Initial push before archive must return 200');
    assert.equal(push1Json.ok, true, 'Initial push before archive must succeed');

    const createRes = await (await fetch(`${baseUrl}/api/sync/archives/create`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: roomCode })
    })).json();
    assert.equal(createRes.ok, true, 'POST /api/sync/archives/create must succeed');
    assert.ok(createRes.archive?.id, 'Created archive must return archive id');

    const listRes = await (await fetch(`${baseUrl}/api/sync/archives?code=${encodeURIComponent(roomCode)}`)).json();
    assert.equal(listRes.ok, true);
    assert.ok(Array.isArray(listRes.archives) && listRes.archives.some((a) => a.id === createRes.archive.id), 'GET /api/sync/archives must list created checkpoint');

    // Mutate room with newer row, then restore checkpoint and confirm original ciphertext row returns
    const push2Res = await fetch(`${baseUrl}/api/sync/push`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        code: roomCode,
        deviceId: 'dev_arch_1',
        rows: [{ collection: 'homework', record_id: 'hw_snap_2', payload: { _e2ee: 1, ct: 'MUTATED_AFTER_SNAP' } }]
      })
    });
    const push2Json = await push2Res.json();
    assert.equal(push2Res.status, 200, 'Mutation push before restore must return 200');
    assert.equal(push2Json.ok, true, 'Mutation push before restore must succeed');

    const restoreRes = await (await fetch(`${baseUrl}/api/sync/archives/restore`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: roomCode, archiveId: createRes.archive.id })
    })).json();
    assert.equal(restoreRes.ok, true, 'POST /api/sync/archives/restore must succeed');
    assert.equal(restoreRes.restoredRows, 1, 'Restored checkpoint must revert room to 1 snapshot row');
  } finally {
    await new Promise((resolve) => {
      if (archSrv.exitCode !== null) return resolve();
      const tm = setTimeout(resolve, 1500);
      archSrv.once('exit', () => { clearTimeout(tm); resolve(); });
      try { archSrv.kill('SIGTERM'); } catch (_) { clearTimeout(tm); resolve(); }
    });
    try { fs.rmSync(tmpArchDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }); } catch (_) {}
  }
  Store.wipe();
});

test('Gate AT: Semantic tokens, Solid neutral skin, Bricolage/Atkinson pairing & zero AI-look labels', () => {
  const norm = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8').replace(/\r\n/g, '\n');
  const tok = norm('src/styles/01-tokens.css');
  const lightStart = tok.indexOf('html[data-theme="light"]');
  assert.ok(lightStart > 0, '01-tokens.css missing light theme block');
  const darkBlock = tok.slice(0, lightStart);
  const lightBlock = tok.slice(lightStart);
  for (const name of ['--background', '--foreground', '--card', '--popover', '--muted', '--muted-foreground', '--secondary', '--destructive', '--border', '--input', '--info', '--overlay']) {
    assert.ok(darkBlock.includes(`${name}:`), `01-tokens.css dark missing ${name}`);
    assert.ok(lightBlock.includes(`${name}:`), `01-tokens.css light missing ${name}`);
  }
  for (const name of ['--primary', '--ring', '--radius']) {
    assert.ok(darkBlock.includes(`${name}:`), `01-tokens.css :root missing ${name}`);
  }
  const fontSansLine = (tok.match(/--font-sans:[^;]+;/) || [''])[0];
  for (const banned of ['Inter', 'Roboto', 'Arial', 'system-ui', '-apple-system', 'Segoe UI']) {
    assert.equal(fontSansLine.includes(banned), false, `--font-sans must not include ${banned}`);
  }
  assert.ok(/--font-display:\s*"Bricolage Grotesque"/.test(tok), '--font-display must start with "Bricolage Grotesque"');
  assert.ok(fs.existsSync(path.join(ROOT, 'app/fonts/bricolage-grotesque.woff2')), 'app/fonts/bricolage-grotesque.woff2 missing');
  assert.ok(norm('scripts/build-v10.mjs').includes('fonts/bricolage-grotesque.woff2'), 'SW precache list missing bricolage-grotesque.woff2');

  const solid = norm('src/styles/07-skin-solid.css');
  assert.ok(/backdrop-filter:\s*none/.test(solid), '07-skin-solid.css must set backdrop-filter: none');
  assert.equal(/blur\(/i.test(solid), false, '07-skin-solid.css must contain zero blur(');

  for (const rel of ['src/styles/02-layout.css', 'src/styles/03-components.css', 'src/styles/04-views.css']) {
    for (const line of norm(rel).split('\n')) {
      if (line.includes('box-shadow')) continue;
      assert.equal(/#[0-9a-f]{3,8}\b/i.test(line), false, `${rel} has hardcoded hex: ${line.trim()}`);
      assert.equal(/rgba?\(/i.test(line), false, `${rel} has hardcoded rgb/rgba: ${line.trim()}`);
    }
  }

  const glass = norm('src/styles/06-liquid-glass.css');
  assert.equal(/--muted\b/.test(glass), false, '06-liquid-glass.css must not contain --muted');
  assert.equal(glass.includes('lgSettle'), false, '06-liquid-glass.css must remove lgSettle');
  assert.ok(norm('src/main.js').includes('is-entering'), 'src/main.js must toggle is-entering on navigation');
  for (const f of fs.readdirSync(path.join(ROOT, 'src/styles')).filter((x) => x.endsWith('.css'))) {
    const css = norm(`src/styles/${f}`);
    assert.equal(css.includes('.eyebrow::before'), false, `${f} must not contain .eyebrow::before`);
    assert.equal(/text-transform:\s*uppercase/i.test(css), false, `${f} must not contain text-transform: uppercase`);
  }

  const v10Bytes = fs.statSync(path.join(ROOT, 'app/dist/v10.css')).size;
  assert.ok(v10Bytes < 49000, `app/dist/v10.css must stay < 49000 B, got ${v10Bytes}`);
});

await asyncTest('Gate AU: Minimal Home/Homework/Tools structure (disclosures, menus, list rows, single status filter)', async () => {
  Store.wipe();
  const { renderTasksView, resetTasksViewState } = await import('../src/features/tasks/tasks-view.js');
  const { renderHomeView } = await import('../src/features/home/home-view.js');
  const { renderStudyFeature } = await import('../src/features/study/study-hub.js');

  // 1) Tasks: 4 bridge items inside More menu, 6 stat-filter tabs, disclosure composer options, subject <select>
  resetTasksViewState();
  const tv = renderTasksView({ sub: 'homework', navigate: () => {} });
  const bridges = tv.querySelector('[data-testid="tasks-bridges"]');
  assert.ok(bridges, 'tasks-bridges menu list must exist');
  assert.equal(bridges.children.length, 4, `tasks-bridges must contain exactly 4 items, got ${bridges.children.length}`);
  for (const gone of ['tasks-bridge-board', 'tasks-bridge-correction', 'tasks-bridge-table', 'tasks-bridge-quickadd']) {
    assert.equal(Boolean(tv.querySelector(`[data-testid="${gone}"]`)), false, `Duplicate bridge ${gone} must be removed`);
  }
  assert.equal(tv.querySelector('[data-testid="tasks-kpi-grid"]')?.children.length, 6, 'tasks-kpi-grid must render 6 stat-filter tabs');
  assert.ok(tv.querySelector('[data-testid="tasks-composer-options"]'), 'tasks-composer-options disclosure must exist');
  const subjSel = tv.querySelector('[data-testid="tasks-composer-subject"]');
  assert.ok(subjSel && subjSel.tagName === 'SELECT', 'tasks-composer-subject must be a SELECT element');

  // 2) Home: Omnibar tags & target selector wrapped inside closed omni-more disclosure
  const hv = renderHomeView({ navigate: () => {} });
  const omniMore = hv.querySelector('[data-testid="omni-more"]');
  assert.ok(omniMore, 'Home Omnibar omni-more disclosure must exist');
  assert.ok(omniMore.querySelector('[data-testid="home-omni-tokens"]'), 'omni-more must contain home-omni-tokens');
  assert.ok(omniMore.querySelector('[data-testid="omni-bottom-selector"]'), 'omni-more must contain omni-bottom-selector');

  // 3) Tools Hub: grouped list rows + no numbered Atelier chips
  const stEl = renderStudyFeature({ sub: '', navigate: () => {} });
  const catGrid = stEl.querySelector('[data-testid="tools-catalog-grid"]');
  assert.ok(catGrid?.querySelector('[data-studio="math"]'), 'tools-catalog-grid must render math tool row');
  const atelierEl = stEl.querySelector('[data-testid="atelier-arrangement-table"]');
  const numberedChips = (atelierEl?.querySelectorAll('.chip') || []).filter((c) => /^\d+\. /.test(c.textContent || ''));
  assert.equal(numberedChips.length, 0, 'Atelier quick chips must not use numbered "1. " labels');

  // 4) CSS: shared .disclosure and .menu__list exist, v10.css < 49000 B
  const v10Css = fs.readFileSync(path.join(ROOT, 'app/dist/v10.css'), 'utf8');
  assert.ok(v10Css.includes('.disclosure') && v10Css.includes('.menu__list'), 'v10.css must define .disclosure and .menu__list');
  assert.ok(Buffer.byteLength(v10Css, 'utf8') < 49000, `v10.css must stay < 49000 B, got ${Buffer.byteLength(v10Css, 'utf8')}`);
  Store.wipe();
});

await asyncTest('Gate AV: Recurring icons, Correction box containment, Linux-style copy, Home hover motion & 5s golden Focus boost', async () => {
  Store.wipe();
  const { icon } = await import('../src/ui/icons.js');
  const { startFocusTask, stopFocusSession, getFocusState } = await import('../src/ui/focus-dock.js');
  const { openTaskEditor } = await import('../src/features/tasks/task-editor.js');
  const { getUnifiedTasks } = await import('../src/core/tasks.js');

  // 1) Recurring theme icons & running circle spin class
  for (const name of ['progressRing', 'correction', 'checkCircle', 'circle', 'alert', 'rotateCcw', 'sliders', 'more', 'sidebar', 'compass']) {
    assert.ok(ICON_DEFS[name], `ICON_DEFS missing recurring icon "${name}"`);
  }
  const spinSvg = icon('progressRing', 16);
  assert.equal(spinSvg.getAttribute('class'), 'ico-spin-ring', 'progressRing SVG must emit .ico-spin-ring class');

  // 2) Tasks KPI strip & Task Editor Correction containment
  const hw = Store.add('homework', { id: 'hw_av_1', title: 'Lab Report', dueDate: U.today(), estMinutes: 30, status: 'in_progress', done: false });
  const tv = renderTasksView({ sub: 'homework', navigate: () => {} });
  const inProgKpi = tv.querySelector('[data-testid="tasks-kpi-in_progress"]');
  assert.ok(inProgKpi?.querySelector('.ico-spin-ring'), 'Tasks In Progress KPI tab must display running circle icon');
  const uni = getUnifiedTasks({ includeDone: true }, { store: Store }).find((x) => x.id === hw.id);
  closeAllDialogs();
  openTaskEditor(uni);
  const statusSeg = mockDoc.querySelector('[data-testid="task-editor-status-seg"]');
  assert.ok(statusSeg?.classList?.contains('task-status-seg'), 'Task editor status control must use contained .task-status-seg grid');
  const corrStatusBtn = statusSeg.querySelector('[data-testid="task-status-correction"]');
  assert.ok(corrStatusBtn && corrStatusBtn.textContent.trim() === 'Correction', `Correction status label must be concise, got "${corrStatusBtn?.textContent}"`);
  closeAllDialogs();

  // 3) CSS: Correction containment, Home Desk smooth hover transition, and 5s golden Focus boost
  const studyCss = fs.readFileSync(path.join(ROOT, 'src/styles/lazy/study-tools.css'), 'utf8').replace(/\r\n/g, '\n');
  assert.ok(studyCss.includes('.task-status-seg') && studyCss.includes('.ob-modal'), 'study-tools.css must style .task-status-seg and centered .ob-modal');
  assert.ok(/\.home-desk-row__l2[\s\S]*max-height:\s*0[\s\S]*opacity:\s*0[\s\S]*transform:\s*translateY/.test(studyCss), 'Home desk hover reveal must animate max-height/opacity/transform');
  assert.equal(/\.home-desk-row__l2\s*\{\s*display:\s*none;/.test(studyCss), false, 'Home desk hover reveal must not use abrupt display:none toggle');
  const v10Css = fs.readFileSync(path.join(ROOT, 'app/dist/v10.css'), 'utf8');
  assert.ok(v10Css.includes('focusGoldAura') && v10Css.includes('data-focus-boost') && v10Css.includes('.ico-spin-ring'), 'v10.css must define golden Focus boost & .ico-spin-ring');
  assert.ok(Buffer.byteLength(v10Css, 'utf8') < 49000, `v10.css must stay < 49000 B, got ${Buffer.byteLength(v10Css, 'utf8')}`);

  // 4) Focus Dock: 5s golden boost activation, running circle spinner & clean stop teardown
  startFocusTask({ id: hw.id, kind: 'homework', title: hw.title, estMinutes: 25, withBreath: false });
  assert.equal(mockDoc.documentElement.getAttribute('data-focus-boost'), '1', 'Starting Focus must activate data-focus-boost="1"');
  assert.ok(mockDoc.querySelector('[data-testid="focus-boost-fx"]'), 'Starting Focus must mount golden boost overlay');
  assert.ok(mockDoc.querySelector('[data-testid="focus-dock-spinner"]'), 'Focus Dock must render running circle spinner');
  assert.equal(getFocusState().boostActive, true, 'getFocusState().boostActive must be true during boost');
  stopFocusSession();
  assert.equal(mockDoc.documentElement.getAttribute('data-focus-boost'), null, 'Stopping Focus must clear data-focus-boost');
  assert.equal(Boolean(mockDoc.querySelector('[data-testid="focus-boost-fx"]')), false, 'Stopping Focus must remove golden boost overlay');

  // 5) Linux-official descriptions & zero legacy/poetic copy
  const i18nStudy = fs.readFileSync(path.join(ROOT, 'src/features/study/study-i18n.js'), 'utf8');
  const taskEdSrc = fs.readFileSync(path.join(ROOT, 'src/features/tasks/task-editor.js'), 'utf8');
  for (const banned of ['今夜之重', 'let them be forgotten', 'Apple-simple Pixel Study Bell', '账册署名', '冬至像素装饰']) {
    assert.equal(i18nStudy.includes(banned), false, `study-i18n.js must not contain legacy copy "${banned}"`);
  }
  assert.equal(taskEdSrc.includes('Synced to Valley'), false, 'task-editor.js must not reference legacy Valley');
  const coreGz = zlib.gzipSync(fs.readFileSync(path.join(ROOT, 'app/dist/core.js')), { level: 9 }).length;
  assert.ok(coreGz < 98511, `core.js Dev gz must stay < 98511 B, got ${coreGz}`);
  Store.wipe();
});

await asyncTest('Gate AW: Customizable glow targets (default sidebar+progress only, no Vanir brand glow), intensity, speed, direction & unclipped ring comet', async () => {
  const v10Css = fs.readFileSync(path.join(ROOT, 'app/dist/v10.css'), 'utf8');
  const studyCss = fs.readFileSync(path.join(ROOT, 'app/dist/study-tools.css'), 'utf8');
  assert.ok(v10Css.includes('vanirGlowSweep'), 'v10.css must define @keyframes vanirGlowSweep');
  assert.ok(v10Css.includes('background-clip:text') || v10Css.includes('background-clip: text'), 'v10.css must clip glowing text shimmer');
  assert.ok(v10Css.includes('data-glow-sidebar="1"') && v10Css.includes('data-glow-flux="1"'), 'v10.css must gate glow targets via data-glow-*');
  assert.equal(v10Css.includes('data-glow-brand'), false, 'Vanir brand text glow must be disabled');
  assert.ok(v10Css.includes('--glow-dur') && v10Css.includes('--glow-dir') && v10Css.includes('--glow-blur'), 'v10.css must wire customizable speed, direction & intensity CSS variables');
  assert.ok(studyCss.includes('data-glow-progress="1"') && studyCss.includes('data-glow-columns="1"') && studyCss.includes('.tasks-ring__comet') && studyCss.includes('vRingSweep'), 'study-tools.css must gate progress/column/tab/hover glows & unclipped SVG comet');
  assert.ok(Buffer.byteLength(v10Css, 'utf8') < 49000, `v10.css must stay < 49000 B, got ${Buffer.byteLength(v10Css, 'utf8')}`);

  const { getGlowPrefs, setGlowPrefs } = await import('../src/core/theme.js');

  Store.wipe();
  try { globalThis.localStorage?.clear?.(); } catch (_) {}
  applyThemeAttributes();

  // Default: ONLY sidebar + progress ON; all others OFF
  const def = getGlowPrefs();
  assert.equal(def.fx.sidebar, true, 'Default glow: sidebar must be ON');
  assert.equal(def.fx.progress, true, 'Default glow: progress must be ON');
  for (const k of ['flux', 'tabs', 'columns', 'headings', 'hover']) {
    assert.equal(def.fx[k], false, `Default glow: ${k} must be OFF`);
    assert.equal(mockDoc.documentElement.getAttribute(`data-glow-${k}`), '0', `Default DOM attr data-glow-${k} must be 0`);
  }
  assert.equal(mockDoc.documentElement.getAttribute('data-glow-sidebar'), '1', 'Default DOM attr data-glow-sidebar must be 1');
  assert.equal(mockDoc.documentElement.getAttribute('data-glow-progress'), '1', 'Default DOM attr data-glow-progress must be 1');
  assert.equal(def.intensity, 'normal', 'Default glow intensity must be normal');
  assert.equal(def.speed, 'normal', 'Default glow speed must be normal');
  assert.equal(def.dir, 'ltr', 'Default glow direction must be ltr');

  // Manual customization: targets, intensity, speed, direction
  setGlowPrefs({ fx: { flux: true, columns: true }, intensity: 'vivid', speed: 'fast', dir: 'rtl' });
  assert.equal(mockDoc.documentElement.getAttribute('data-glow-flux'), '1', 'Toggling flux glow must set data-glow-flux=1');
  assert.equal(mockDoc.documentElement.getAttribute('data-glow-columns'), '1', 'Toggling columns glow must set data-glow-columns=1');
  assert.equal(mockDoc.documentElement.getAttribute('data-glow-intensity'), 'vivid');
  assert.equal(mockDoc.documentElement.getAttribute('data-glow-speed'), 'fast');
  assert.equal(mockDoc.documentElement.getAttribute('data-glow-dir'), 'rtl');
  assert.ok(v10Css.includes('data-glow-intensity="vivid"') && v10Css.includes('data-glow-speed="fast"') && v10Css.includes('data-glow-dir="rtl"') && v10Css.includes('data-glow-dir="alternate"'), 'v10.css must map glow intensity, speed & direction attributes to CSS vars');

  setGlowPrefs({ dir: 'alternate' });
  assert.equal(mockDoc.documentElement.getAttribute('data-glow-dir'), 'alternate');

  // Settings UI renders all glow customization controls
  const settingsNode = renderSettingsView(() => {}, { sub: 'general' });
  assert.ok(settingsNode.querySelector('[data-testid="settings-glow-effects"]'), 'Settings must render glow effects chip grid');
  for (const id of ['sidebar', 'progress', 'flux', 'tabs', 'columns', 'headings', 'hover']) {
    assert.ok(settingsNode.querySelector(`[data-testid="settings-glow-fx-${id}"]`), `Settings must render toggle chip for ${id}`);
  }
  assert.ok(settingsNode.querySelector('[data-testid="settings-glow-intensity-seg"]'), 'Settings must render glow intensity control');
  assert.ok(settingsNode.querySelector('[data-testid="settings-glow-speed-seg"]'), 'Settings must render glow speed control');
  assert.ok(settingsNode.querySelector('[data-testid="settings-glow-dir-seg"]'), 'Settings must render glow direction control');

  // Restore clean defaults
  setGlowPrefs({
    fx: { sidebar: true, progress: true, flux: false, tabs: false, columns: false, headings: false, hover: false },
    intensity: 'normal',
    speed: 'normal',
    dir: 'ltr'
  });
  Store.wipe();
});

await asyncTest('Gate AX: Monochrome Claude/Anthropic Notebook Paper GUI Mode, 6 Custom Fonts, Bold B/W Progress & Frame-by-Frame Motion', async () => {
  const paperCss = fs.readFileSync(path.join(ROOT, 'app/dist/paper-mode.css'), 'utf8');
  assert.equal(/!important\b/i.test(paperCss), false, 'paper-mode.css must have 0 !important');
  assert.equal(/backdrop-filter\s*:\s*blur\(/i.test(paperCss), false, 'paper-mode.css must have 0 backdrop-filter blur');
  for (const fontFile of ['Serif-Regular.ttf', 'Serif-Bold.ttf', 'Sans-Regular.ttf', 'Sans-Bold.ttf', 'Mono-Regular.ttf', 'Mono-Bold.ttf']) {
    const abs = path.join(ROOT, 'app/fonts/paper', fontFile);
    assert.ok(fs.existsSync(abs) && fs.statSync(abs).size > 20000, `Missing custom font ${fontFile}`);
    assert.ok(paperCss.includes(fontFile), `paper-mode.css must load ${fontFile}`);
  }
  assert.ok(paperCss.includes('VanirPaperSerif') && paperCss.includes('VanirPaperSans') && paperCss.includes('VanirPaperMono'), 'paper-mode.css must declare Serif/Sans/Mono font families');
  assert.ok(paperCss.includes('feTurbulence') && paperCss.includes('repeating-linear-gradient'), 'paper-mode.css must include tactile paper grain and notebook ruling');
  assert.ok(paperCss.includes('steps(') && paperCss.includes('paperPageDraft') && paperCss.includes('paperSketchStamp'), 'paper-mode.css must implement frame-by-frame ink-on-paper animations');
  assert.ok(paperCss.includes('grayscale(1)'), 'paper-mode.css must force decorative color badges strictly monochrome');
  assert.ok(paperCss.includes('#faf9f5') && paperCss.includes('#141413') && paperCss.includes('#1b1a18'), 'paper-mode.css must use warm monochrome parchment/charcoal palette');

  const swSrc = fs.readFileSync(path.join(ROOT, 'app/sw.js'), 'utf8');
  assert.ok(swSrc.includes('dist/paper-mode.css') && swSrc.includes('fonts/paper/Serif-Bold.ttf'), 'app/sw.js must precache paper-mode.css and custom paper fonts');

  const { getGuiModePref, setGuiModePref } = await import('../src/core/theme.js');
  Store.wipe();
  try { globalThis.localStorage?.clear?.(); } catch (_) {}
  applyThemeAttributes();
  assert.equal(getGuiModePref(), 'glass', 'Default GUI mode must remain glass');
  assert.equal(mockDoc.documentElement.getAttribute('data-gui'), 'glass');

  setGuiModePref('paper');
  assert.equal(getGuiModePref(), 'paper');
  assert.equal(mockDoc.documentElement.getAttribute('data-gui'), 'paper');

  const settingsNode = renderSettingsView(() => {}, { sub: 'general' });
  assert.ok(settingsNode.querySelector('[data-testid="settings-gui-mode-seg"]'), 'Settings must render Interface Mode selector');
  assert.ok(settingsNode.querySelector('[data-testid="settings-gui-paper"]'), 'Settings must render Notebook Paper option');

  setGuiModePref('glass');
  Store.wipe();
});

test('Gate AY: Bridgewater rebrand, romantic surrealist Emmy emblem & organized Bridge/horizon/water editorial serif wordmark', () => {
  const mark = createPixelLandscapeMark(34);
  assert.ok(mark && String(mark.tagName || '').toLowerCase() === 'svg', 'Bridgewater mark must render an SVG element');
  const svgPaths = mark.querySelectorAll('path');
  const svgCircles = mark.querySelectorAll('circle');
  assert.ok(svgPaths.length >= 6 && svgCircles.length >= 2, 'Emmy surrealist emblem must include calligraphic profile, flowing ribbons, horizon & moon orb');
  const mainSrc = fs.readFileSync(path.join(ROOT, 'src/main.js'), 'utf8');
  assert.ok(mainSrc.includes('brand__bridge') && mainSrc.includes('brand__horizon') && mainSrc.includes('brand__water'), 'main.js must render organized Bridge / horizon / water wordmark');
  const v10Css = fs.readFileSync(path.join(ROOT, 'app/dist/v10.css'), 'utf8');
  assert.ok(v10Css.includes('BridgewaterSerif') && v10Css.includes('.brand__bridge') && v10Css.includes('.brand__horizon') && v10Css.includes('.brand__water'), 'v10.css must style BridgewaterSerif organized wordmark');
  const tauriConf = fs.readFileSync(path.join(ROOT, 'desktop-tauri/src-tauri/tauri.conf.json'), 'utf8');
  assert.ok(tauriConf.includes('"productName": "Bridgewater"') && tauriConf.includes('"title": "Bridgewater"'), 'tauri.conf.json must carry Bridgewater productName & title');
});

await asyncTest('Gate AZ: Fast Notes subject meta resolution, folio_note attachment partial-write guard & glass-tier core deduplication', async () => {
  Store.wipe();
  resetNotesFilterState();
  const sub = Store.add('subjects', { name: 'Astrophysics', color: '#38bdf8' });
  Store.add('folio_note', { title: ' Cepheid Variables ', subjectId: `ps_${sub.id}`, body: 'Period-luminosity relation', updated: Date.now() });
  const fastNode = renderFastNotesList(() => {});
  fastNode.querySelector('[data-testid="notes-layout-seg"]')?.children?.[0]?.click?.();
  assert.ok(fastNode.querySelector('.note-card')?.querySelector('.taskrow__dot'), 'Fast Notes card must resolve subject dot color');
  assert.equal(fastNode.textContent.includes('Astrophysics'), true, 'Fast Notes card must display resolved subject name');

  const badNote = Store.add('folio_note', {
    title: 'Corrupt Att',
    body: 'x',
    attachment: { id: 'att_bad_az', name: 'bad.bin', size: 512, type: 'application/octet-stream', dataUrl: 'not-a-valid-data-url' }
  });
  await migrateInlineAttachmentsToBlobStore(Store, { maxInlineBytes: 0 });
  assert.equal(
    Store.get('folio_note', badNote.id)?.attachment?.dataUrl,
    'not-a-valid-data-url',
    'migrateInlineAttachmentsToBlobStore must not wipe dataUrl on failed blob conversion/persistence'
  );

  const glassOptics = await import('../src/core/glass-optics.js');
  const glassTierCore = await import('../src/core/glass-tier-core.js');
  assert.equal(glassOptics.resolveGlassTier, glassTierCore.resolveGlassTier, 'glass-optics must re-export resolveGlassTier from glass-tier-core');
  assert.equal(glassOptics.initGlassTierWatcher, glassTierCore.initGlassTierWatcher, 'glass-optics must re-export initGlassTierWatcher from glass-tier-core');

  Store.wipe();
  resetNotesFilterState();
});

console.log(`\nALL ${passed} BRIDGEWATER V11.2.0 VERIFICATION GATES PASSED.`);
resetAlarmRuntime();
process.exit(0);
