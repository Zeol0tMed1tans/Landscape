/**
 * @fileoverview Production V10 Timetable Import Studio UI + Transactional Commit.
 * Pure declarative DOM (zero innerHTML), offline PDF + OCR + dynamic room/teacher
 * extraction, clipboard screenshot paste (Ctrl/Cmd+V), grid overlay preview,
 * A/B week rotation, subject sync mapping, and atomic snapshot rollback.
 */
import { clear, el } from '../../ui/dom.js';
import { icon } from '../../ui/icons.js';
import { isZh, t } from '../../core/i18n.js';
import { getStore, getSync } from '../../core/env.js';
import { openDialog } from '../../ui/dialog.js';
import { showToast } from '../../ui/toast.js';
import { readPdfDocument } from './pdf-engine.js';
import { recognizeCanvas, recognizeImageFile } from './ocr-engine.js';
import { parsePages, parseText } from './layout-parser.js';
import { st as stTr } from '../study/study-i18n.js';

const PALETTE = ['#2563eb', '#0d9488', '#d97706', '#e11d48', '#7c3aed', '#0284c7', '#16a34a', '#ea580c'];
const DOW_EN = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const DOW_ZH = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];

function loc(en, zh) {
  return isZh() ? zh : en;
}

function normKey(s) {
  let out = String(s || '').trim();
  try {
    if (out.normalize) out = out.normalize('NFKC');
  } catch (_) {}
  return out.replace(/\s+/g, ' ').toLowerCase();
}

export function formatImportError(err) {
  const msg = String(err?.message || err || '');
  if (/PDF engine could not load/i.test(msg)) return stTr('tt_err_pdf_engine');
  if (/offline recognition engine could not load/i.test(msg)) return stTr('tt_err_ocr_engine');
  if (/image could not be opened/i.test(msg)) return stTr('tt_err_image');
  if (err && /^(InvalidPDFException|MissingPDFException|UnexpectedResponseException|FormatError)$/.test(err.name)) {
    return stTr('tt_err_pdf');
  }
  if (/invalid pdf|pdf structure|password/i.test(msg)) return stTr('tt_err_pdf');
  return msg;
}

function blankLesson(day = 0, periodIndex = 1, week = 'all') {
  return {
    day,
    periodIndex,
    periodSpan: 1,
    start: '',
    end: '',
    subject: '',
    subjectEn: '',
    teacher: '',
    room: '',
    week,
    bbox: null,
    detectedColorHex: '',
    minTokenConfidence: null,
    cellConfidence: null,
    reviewReasons: [],
    confirmed: false,
    reviewRequired: false,
    note: '',
    source: '',
    _blank: false
  };
}

function pickConsistentSubjectColor(name, rows, fallbackHex) {
  const targetKey = normKey(name);
  const colored = (rows || []).filter(
    (r) => normKey(r.subject) === targetKey && /^#[0-9a-f]{6}$/i.test(String(r.detectedColorHex || ''))
  );
  if (!colored.length) return fallbackHex;
  const counts = new Map();
  let topHex = '';
  let topCount = 0;
  for (const r of colored) {
    const hex = String(r.detectedColorHex).toLowerCase();
    const n = (counts.get(hex) || 0) + 1;
    counts.set(hex, n);
    if (n > topCount) {
      topCount = n;
      topHex = hex;
    }
  }
  return topCount / colored.length >= 0.6 ? topHex : fallbackHex;
}

/**
 * Atomic transactional commit of imported lessons, subjects, and periods.
 * Safe to invoke from Node unit tests (pass `{ store }`) as well as browser UI.
 * Rolls back to `pre-timetable-import` snapshot cleanly on any write failure.
 */
export function commitTimetableImport(rawRows, opts = {}) {
  const store = opts.store || getStore();
  const rows = (rawRows || [])
    .map((r) => ({ ...r, subject: String(r?.subject || '').trim() }))
    .filter((r) => r.subject);

  if (!rows.length) {
    return { ok: false, validationError: loc('Add at least one class before importing.', '请至少填写一节课程后再导入。') };
  }

  const allSubjects = store.all('subjects').filter((s) => s && !s._del);
  const subById = new Map(allSubjects.map((s) => [s.id, s]));
  const distinctSubjects = Array.from(new Set(rows.map((r) => r.subject)));
  const mapping = opts.subjectMap || new Map();

  // Phase 1: Validate every subject mapping before writing a single record
  const plannedNew = [];
  for (const name of distinctSubjects) {
    const cfg = mapping.get(name) || autoSubjectPlan(name, allSubjects);
    if (cfg.mode === 'sync') {
      const target = store.get('subjects', cfg.targetId);
      if (!target) {
        return {
          ok: false,
          validationError: loc(`Choose an existing subject for "${name}".`, `请为“${name}”选择一个现有科目。`)
        };
      }
      if (cfg.nameSrc === 'pdf' && name !== target.name) {
        const patch = { name, ...( /[\u4e00-\u9fa5]/.test(name) ? { nameZh: name } : {}) };
        if (store.findSubjectDuplicate({ ...target, ...patch }, target.id)) {
          return {
            ok: false,
            validationError: loc(`"${name}" conflicts with another subject.`, `“${name}”与另一已有科目重名。`)
          };
        }
      }
    } else {
      const baseTarget = cfg.nameSrc === 'existing' && cfg.targetId ? subById.get(cfg.targetId) : null;
      const finalName = String((baseTarget ? baseTarget.name : name) || '').trim();
      const code = String(cfg.code || '').trim();
      if (!finalName) {
        return { ok: false, validationError: loc('New subject must have a name.', '新科目必须填写名称。') };
      }
      const cand = { name: finalName, nameZh: /[\u4e00-\u9fa5]/.test(finalName) ? finalName : '', code };
      if (store.findSubjectDuplicate(cand)) {
        return {
          ok: false,
          validationError: loc(
            `Subject "${finalName}" already exists. Switch it to "Sync existing" or add a distinct course code.`,
            `科目“${finalName}”已存在。请切换为“同步现有课程”或填写课程代码。`
          )
        };
      }
      const dupKey = `${normKey(finalName)}|${normKey(code)}`;
      if (plannedNew.some((x) => x.dupKey === dupKey)) {
        return {
          ok: false,
          validationError: loc(
            `Two imported names map to the same new subject "${finalName}". Map them cleanly or set distinct codes.`,
            `有两个导入名称指向同一新科目“${finalName}”，请合并或区分代码。`
          )
        };
      }
      plannedNew.push({ origName: name, finalName, code, dupKey });
    }
  }

  // Phase 2: Snapshot & Transactional Write
  const snap = store.snapshot?.('pre-timetable-import');
  const snapAt = snap?.at;

  try {
    const resolvedIds = {};
    const existingPeriods = store.all('periods').filter((p) => p && !p._del).slice();
    const periodByIdx = new Map(existingPeriods.map((p) => [Number(p.index), p]));
    const settings = store.settings?.() || {};
    let colorIdx = allSubjects.length;

    const moveRefs = (fromId, toId) => {
      if (fromId && toId && fromId !== toId) {
        store.moveSubjectReferences(fromId, toId);
        if (subById.has(fromId)) store.patch('subjects', fromId, { archived: true });
      }
    };

    // Write/sync subjects
    for (const name of distinctSubjects) {
      const cfg = mapping.get(name) || autoSubjectPlan(name, allSubjects);
      if (cfg.mode === 'sync') {
        const sub = subById.get(cfg.targetId);
        if (cfg.nameSrc === 'pdf' && name && name !== sub.name) {
          const patch = { name, ...( /[\u4e00-\u9fa5]/.test(name) ? { nameZh: name } : {}) };
          store.patch('subjects', sub.id, patch);
          subById.set(sub.id, { ...sub, ...patch });
        }
        resolvedIds[name] = sub.id;
        moveRefs(cfg.moveFromId, sub.id);
      } else {
        const baseTarget = cfg.nameSrc === 'existing' && cfg.targetId ? subById.get(cfg.targetId) : null;
        const finalName = String((baseTarget ? baseTarget.name : name) || '').trim();
        const fallbackColor = PALETTE[colorIdx++ % PALETTE.length];
        const chosenColor = pickConsistentSubjectColor(name, rows, fallbackColor);
        const created = store.addSubject({
          name: finalName,
          nameZh: /[\u4e00-\u9fa5]/.test(finalName) ? finalName : '',
          code: String(cfg.code || '').trim(),
          teacher: settings.teacher || '',
          room: '',
          color: chosenColor,
          archived: false
        });
        if (!created?.ok || !created.subject) {
          throw new Error(loc(`Could not create subject "${finalName}".`, `无法创建科目“${finalName}”。`));
        }
        subById.set(created.subject.id, created.subject);
        resolvedIds[name] = created.subject.id;
        moveRefs(cfg.moveFromId, created.subject.id);
      }
    }

    // Inject test hook support if provided for rollback verification
    if (typeof opts.onBeforeLessons === 'function') opts.onBeforeLessons();

    // Sync detected period start/end times if requested
    if (opts.syncPeriodTimes && Array.isArray(opts.detectedPeriods)) {
      for (const dp of opts.detectedPeriods) {
        const existingP = periodByIdx.get(Number(dp.index));
        if (existingP && dp.start) {
          store.patch('periods', existingP.id, { start: dp.start, ...(dp.end ? { end: dp.end } : {}) });
        }
      }
    }

    let added = 0;
    let replaced = 0;
    let skipped = 0;
    const conflictMode = opts.conflictMode === 'replace' ? 'replace' : 'skip';

    for (const r of rows) {
      const pIdx = Math.min(12, Math.max(1, Number(r.periodIndex) || 1));
      let per = periodByIdx.get(pIdx);
      if (!per) {
        per = store.add('periods', {
          index: pIdx,
          label: `P${pIdx}`,
          start: r.start || '08:00',
          end: r.end || '08:45'
        });
        periodByIdx.set(pIdx, per);
      }

      const subjectId = resolvedIds[r.subject];
      if (!subjectId) throw new Error(`Missing resolved subject for "${r.subject}"`);

      const week = r.week || 'all';
      const clash = store.all('timetable').find(
        (cur) => cur && !cur._del && cur.day === r.day && cur.periodId === per.id && (cur.week || 'all') === week
      );

      const lessonData = {
        subjectId,
        periodId: per.id,
        day: r.day,
        week,
        teacher: String(r.teacher || '').trim(),
        room: String(r.room || '').trim(),
        note: String(r.note || '').trim()
      };

      if (clash) {
        if (conflictMode === 'replace') {
          store.patch('timetable', clash.id, lessonData);
          replaced++;
        } else {
          skipped++;
        }
      } else {
        store.add('timetable', lessonData);
        added++;
      }
    }

    if (rows.some((r) => r.week === 'A' || r.week === 'B')) {
      store.setSettings?.({ rotation: true });
    }

    return { ok: true, added, replaced, skipped };
  } catch (err) {
    let rolledBack = false;
    if (snapAt && typeof store.restoreSnapshot === 'function') {
      try { rolledBack = Boolean(store.restoreSnapshot(snapAt)); } catch (_) {}
    }
    return { ok: false, rolledBack, error: err, message: formatImportError(err) };
  }
}

function autoSubjectPlan(name, activeSubjects) {
  const k = normKey(name);
  const hits = activeSubjects.filter((s) => normKey(s.name) === k || normKey(s.nameZh) === k || (s.code && normKey(s.code) === k));
  if (hits.length === 1) {
    return { mode: 'sync', targetId: hits[0].id, nameSrc: 'existing', code: '', moveFromId: '' };
  }
  return { mode: 'new', targetId: '', nameSrc: 'pdf', code: '', moveFromId: '' };
}

function drawPreviewWithOverlay(hostEl, sourceCanvas, pages, showOverlay) {
  clear(hostEl);
  if (!sourceCanvas || !sourceCanvas.width || !sourceCanvas.height) return;

  const out = document.createElement('canvas');
  out.width = sourceCanvas.width;
  out.height = sourceCanvas.height;
  out.className = 'ttimp__canvas';
  const ctx = out.getContext('2d');
  ctx.drawImage(sourceCanvas, 0, 0);

  if (showOverlay && pages?.length) {
    const p0 = pages[0];
    const scaleX = out.width / Math.max(1, p0.width || out.width);
    const scaleY = out.height / Math.max(1, p0.height || out.height);
    ctx.save();
    ctx.strokeStyle = 'rgba(37, 99, 235, 0.55)';
    ctx.lineWidth = Math.max(1, out.width / 600);
    for (const y of p0.hLines || []) {
      ctx.beginPath();
      ctx.moveTo(0, y * scaleY);
      ctx.lineTo(out.width, y * scaleY);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(13, 148, 136, 0.55)';
    for (const x of p0.vLines || []) {
      ctx.beginPath();
      ctx.moveTo(x * scaleX, 0);
      ctx.lineTo(x * scaleX, out.height);
      ctx.stroke();
    }
    ctx.restore();
  }

  hostEl.appendChild(out);
}

function createCellCropCanvas(item, pageCanvases, previewCanvas, pages) {
  const bbox = item?.bbox;
  if (!bbox) return null;
  const pageNum = Number(bbox.page) || 1;
  const srcCanvas = pageCanvases?.get(pageNum) || previewCanvas;
  if (!srcCanvas || !srcCanvas.width || !srcCanvas.height) return null;

  const pg = (pages || []).find((p) => Number(p.page) === pageNum) || pages?.[0];
  const pageW = Math.max(1, Number(pg?.width) || srcCanvas.width);
  const pageH = Math.max(1, Number(pg?.height) || srcCanvas.height);
  const sxScale = srcCanvas.width / pageW;
  const syScale = srcCanvas.height / pageH;
  const pad = 12;

  const sx = Math.max(0, Math.floor(bbox.x0 * sxScale - pad));
  const sy = Math.max(0, Math.floor(bbox.y0 * syScale - pad));
  const ex = Math.min(srcCanvas.width, Math.ceil(bbox.x1 * sxScale + pad));
  const ey = Math.min(srcCanvas.height, Math.ceil(bbox.y1 * syScale + pad));
  const sw = Math.max(1, ex - sx);
  const sh = Math.max(1, ey - sy);

  const ratio = Math.min(1, 44 / sh, 180 / sw);
  const dstW = Math.max(24, Math.round(sw * ratio));
  const dstH = Math.max(16, Math.round(sh * ratio));

  const out = el('canvas', {
    'data-testid': 'ttimp-cell-crop',
    style: {
      display: 'block',
      maxHeight: '44px',
      maxWidth: '100%',
      height: 'auto',
      border: '2px solid var(--px-edge)',
      margin: '4px 0'
    }
  });
  out.width = dstW;
  out.height = dstH;
  try {
    const ctx = typeof out.getContext === 'function' ? out.getContext('2d') : null;
    if (ctx && typeof ctx.drawImage === 'function') {
      ctx.drawImage(srcCanvas, sx, sy, sw, sh, 0, 0, dstW, dstH);
    }
  } catch (_) {}
  return out;
}

/**
 * Open the V10 Offline Timetable Import Studio modal dialog.
 * @param {(() => void) | Record<string, any>} [onImported]
 * @param {{ store?: any, initialState?: any }} [opts]
 */
export function openTimetableImport(onImported, opts = {}) {
  let cb = onImported;
  let options = opts;
  if (onImported && typeof onImported === 'object') {
    options = onImported;
    cb = onImported.onImported;
  }
  const store = options?.store || getStore();
  const subjects = store.all('subjects').filter((s) => s && !s._del && !s.archived);
  const ac = new AbortController();

  let rows = [blankLesson(0, 1, 'all')];
  let detectedPeriods = [];
  let meta = { defaultRoom: '', daysDetected: 0, periodCount: 0, transposed: false };
  let viewMode = 'grid';
  let weekFilter = 'all';
  let reviewOnly = false;
  let syncPeriodTimes = true;
  let conflictMode = 'skip';
  let showGridOverlay = true;
  let lastPreviewCanvas = null;
  let lastPages = [];
  const pageCanvases = new Map();
  let loadSeq = 0;

  const subjectMap = new Map();
  const root = el('div', 'ttimp stack');

  // 1. File dropzone + clipboard paste + collapsible text paste
  const fileInp = el('input', {
    type: 'file',
    className: 'ttimp__file',
    accept: '.pdf,image/png,image/jpeg,image/webp',
    'aria-label': loc('Choose timetable PDF or photo', '选择课表 PDF 或照片')
  });

  const statusText = el('div', {
    className: 'cmdk__meta',
    'aria-live': 'polite',
    text: loc('Offline engine ready (PDF vector + bundled eng/chi_sim OCR).', '离线引擎就绪（支持 PDF 矢量网格 + 本地内置中英识别）。')
  });
  const progFill = el('div', { className: 'progress__fill', style: { width: '0%' } });
  const progWrap = el('div', 'progress', progFill);
  progWrap.style.display = 'none';

  const dropzone = el('label', 'ttimp__dropzone',
    icon('upload', 20),
    el('strong', { text: stTr('tt_imp_drop') }),
    el('span', { className: 'cmdk__meta', text: 'PDF · PNG · JPG · WEBP · 100% On-Device' }),
    fileInp
  );

  // Collapsible Text / Excel Paste box
  let pasteOpen = false;
  const pasteArea = el('textarea', {
    className: 'textarea',
    rows: 4,
    placeholder: loc(
      'One per line: "Mon 1 AP Physics | Dr. Lin | Lab 302"\nOr paste an Excel / Google Sheets table directly.',
      '每行一节："周一 1 物理 | 李老师 | 实验楼302"\n或直接从 Excel / 表格复制整张课表。'
    )
  });
  const parseTextBtn = el('button', {
    type: 'button',
    className: 'btn btn--sm btn--soft',
    text: loc('Fill grid from text', '从文本提取课表'),
    onClick: () => {
      const parsed = parseText(pasteArea.value, { knownSubjects: subjects });
      if (!parsed.length) {
        statusText.textContent = loc('No lessons found in pasted text. Include weekday + period or a table header row.', '未识别到课表，请包含星期与节次或完整表格表头。');
        return;
      }
      applyDetectedRows(parsed, parsed.periods, parsed.meta, true);
      statusText.textContent = loc(`${parsed.length} classes extracted cleanly (with rooms/teachers).`, `已从文本智能解析 ${parsed.length} 节课程。`);
    }
  });
  const pasteBody = el('div', 'stack', pasteArea, el('div', 'row row--between', parseTextBtn));
  pasteBody.style.display = 'none';

  const pasteToggle = el('button', {
    type: 'button',
    className: 'btn btn--xs btn--ghost',
    text: stTr('tt_imp_paste_toggle'),
    onClick: () => {
      pasteOpen = !pasteOpen;
      pasteBody.style.display = pasteOpen ? 'flex' : 'none';
    }
  });

  // 2. Preview + Dynamic Detection Stats
  const previewWrap = el('div', 'ttimp__preview');
  const overlayChk = el('input', { type: 'checkbox', checked: true });
  overlayChk.addEventListener('change', () => {
    showGridOverlay = overlayChk.checked;
    drawPreviewWithOverlay(previewCanvasSlot, lastPreviewCanvas, lastPages, showGridOverlay);
  });
  const previewCanvasSlot = el('div', 'ttimp__canvasslot');
  const previewControls = el('div', 'row row--between row--wrap',
    el('strong', { className: 'cmdk__meta', text: loc('Source preview', '原图预览') }),
    el('label', 'row', overlayChk, el('span', { className: 'cmdk__meta', text: loc('Show detected grid', '显示识别网格线') }))
  );
  previewWrap.appendChild(previewControls);
  previewWrap.appendChild(previewCanvasSlot);
  previewWrap.style.display = 'none';

  const statsSlot = el('div', 'ttimp__stats');
  const subjDatalist = el('datalist', { id: 'ttimp-subj-list' });
  const tableEl = el('table', 'ttimp__table');
  const tableWrap = el('div', 'ttimp__tablewrap', subjDatalist, tableEl);
  const subjectSyncSlot = el('div', 'stack');

  // Controls toolbar
  const gridBtn = el('button', { type: 'button', className: 'btn btn--xs btn--soft', text: loc('Grid', '表格视图'), onClick: () => { viewMode = 'grid'; renderEditor(); } });
  const listBtn = el('button', { type: 'button', className: 'btn btn--xs btn--ghost', text: loc('List', '列表视图'), onClick: () => { viewMode = 'list'; renderEditor(); } });
  const wkSel = el('select', { className: 'select ttimp__wk', 'aria-label': stTr('tt_week_scope') },
    el('option', { value: 'all', text: stTr('tt_both') }),
    el('option', { value: 'A', text: stTr('tt_week_a') }),
    el('option', { value: 'B', text: stTr('tt_week_b') })
  );
  wkSel.addEventListener('change', () => { weekFilter = wkSel.value; renderEditor(); });

  const reviewBtn = el('button', {
    type: 'button',
    className: 'btn btn--xs btn--ghost',
    text: loc('Review needed', '仅看未确认'),
    onClick: () => { reviewOnly = !reviewOnly; renderEditor(); }
  });
  const addRowBtn = el('button', {
    type: 'button',
    className: 'btn btn--xs btn--ghost',
    text: `+ ${loc('Row', '加一行')}`,
    onClick: () => {
      rows.push(blankLesson(0, 1, weekFilter));
      renderEditor();
    }
  });
  const checkAllBtn = el('button', {
    type: 'button',
    className: 'btn btn--xs btn--ghost',
    text: loc('Check all', '全确认'),
    onClick: () => {
      rows.forEach((r) => { if (r.subject) r.confirmed = true; });
      renderEditor();
    }
  });

  const controlsBar = el('div', 'row row--between row--wrap',
    el('div', 'row row--wrap', gridBtn, listBtn, wkSel),
    el('div', 'row row--wrap', reviewBtn, addRowBtn, checkAllBtn)
  );

  // Import behavior options
  const syncPerChk = el('input', { type: 'checkbox', checked: true });
  syncPerChk.addEventListener('change', () => { syncPeriodTimes = syncPerChk.checked; });
  const replaceChk = el('input', { type: 'checkbox', checked: false });
  replaceChk.addEventListener('change', () => { conflictMode = replaceChk.checked ? 'replace' : 'skip'; });
  const optionsRow = el('div', 'row row--between row--wrap card card--pad',
    el('label', 'row', syncPerChk, el('span', { className: 'cmdk__meta', text: stTr('tt_imp_sync_periods') })),
    el('label', 'row', replaceChk, el('span', { className: 'cmdk__meta', text: stTr('tt_imp_replace') }))
  );

  function refreshDatalist() {
    clear(subjDatalist);
    const seen = new Set();
    for (const s of subjects) {
      for (const nm of [s.name, s.nameZh]) {
        if (nm && !seen.has(nm)) {
          seen.add(nm);
          subjDatalist.appendChild(el('option', { value: nm }));
        }
      }
    }
    for (const r of rows) {
      if (r.subject && !seen.has(r.subject)) {
        seen.add(r.subject);
        subjDatalist.appendChild(el('option', { value: r.subject }));
      }
    }
  }

  function renderStats() {
    clear(statsSlot);
    const active = rows.filter((r) => r.subject?.trim());
    const roomsCount = active.filter((r) => r.room?.trim()).length;
    const teachersCount = active.filter((r) => r.teacher?.trim()).length;
    statsSlot.appendChild(el('span', { className: 'chip chip--accent', text: loc(`${active.length} lessons`, `${active.length} 节课程`) }));
    statsSlot.appendChild(el('span', { className: 'chip', text: loc(`${roomsCount} rooms detected`, `${roomsCount} 间教室`) }));
    if (teachersCount) statsSlot.appendChild(el('span', { className: 'chip', text: loc(`${teachersCount} teachers`, `${teachersCount} 位教师`) }));
    if (meta.transposed) statsSlot.appendChild(el('span', { className: 'chip', text: loc('Transposed grid', '横置课表') }));

    if (meta.defaultRoom) {
      statsSlot.appendChild(el('button', {
        type: 'button',
        className: 'btn btn--xs btn--soft',
        text: loc(`Apply header room (${meta.defaultRoom})`, `填充默认教室 (${meta.defaultRoom})`),
        onClick: () => {
          let filled = 0;
          rows.forEach((r) => {
            if (r.subject && !r.room) {
              r.room = meta.defaultRoom;
              filled++;
            }
          });
          showToast(loc(`Applied room to ${filled} classes`, `已填充 ${filled} 节课教室`), 'ok');
          renderEditor();
        }
      }));
    }
  }

  function renderSubjectSync() {
    clear(subjectSyncSlot);
    const names = Array.from(new Set(rows.map((r) => r.subject?.trim()).filter(Boolean)));
    if (!names.length) return;

    subjectSyncSlot.appendChild(el('strong', { text: loc('Subject Mapping', '科目同步映射') }));
    for (const nm of names) {
      if (!subjectMap.has(nm)) subjectMap.set(nm, autoSubjectPlan(nm, subjects));
      const cfg = subjectMap.get(nm);

      const modeSel = el('select', { className: 'select', 'aria-label': `${nm} mode` },
        el('option', { value: 'new', text: loc('Create new subject', '新建科目') }),
        ...(subjects.length ? [el('option', { value: 'sync', text: loc('Sync existing course', '同步现有科目') })] : [])
      );
      modeSel.value = cfg.mode;

      const targetSel = el('select', { className: 'select', 'aria-label': `${nm} target` },
        el('option', { value: '', text: loc('Choose existing…', '选择现有课程…') }),
        ...subjects.map((s) => el('option', { value: s.id, text: store.subjectName(s.id) }))
      );
      targetSel.value = cfg.targetId || '';
      targetSel.style.display = cfg.mode === 'sync' ? '' : 'none';

      const codeInp = el('input', {
        type: 'text',
        className: 'input',
        placeholder: loc('Optional code', '可选课程代码'),
        value: cfg.code || ''
      });
      codeInp.style.maxWidth = '130px';
      codeInp.style.display = cfg.mode === 'new' ? '' : 'none';

      modeSel.addEventListener('change', () => {
        cfg.mode = modeSel.value;
        targetSel.style.display = cfg.mode === 'sync' ? '' : 'none';
        codeInp.style.display = cfg.mode === 'new' ? '' : 'none';
      });
      targetSel.addEventListener('change', () => { cfg.targetId = targetSel.value; });
      codeInp.addEventListener('input', () => { cfg.code = codeInp.value; });

      subjectSyncSlot.appendChild(el('div', 'ttimp__map',
        el('span', { className: 'ttimp__mapname', text: nm }),
        modeSel,
        targetSel,
        codeInp
      ));
    }
  }

  function renderEditor() {
    const flaggedCount = rows.filter((r) => r.subject?.trim() && r.reviewRequired).length;
    gridBtn.className = `btn btn--xs ${viewMode === 'grid' ? 'btn--soft' : 'btn--ghost'}`;
    listBtn.className = `btn btn--xs ${viewMode === 'list' ? 'btn--soft' : 'btn--ghost'}`;
    reviewBtn.className = `btn btn--xs ${reviewOnly ? 'btn--primary' : 'btn--ghost'}`;
    reviewBtn.setAttribute('data-testid', 'ttimp-review-toggle');
    reviewBtn.textContent = flaggedCount > 0
      ? loc(`Needs Review (${flaggedCount})`, `需复核 (${flaggedCount})`)
      : loc('All Verified', '已全部核对');
    wkSel.value = weekFilter;

    refreshDatalist();
    renderStats();
    clear(tableEl);

    if (viewMode === 'list') {
      tableEl.className = 'ttimp__table ttimp__list';
      const head = el('tr', null,
        el('th', { text: loc('Day', '星期') }),
        el('th', { text: loc('Period', '节次') }),
        el('th', { text: t('subject_label') }),
        el('th', { text: stTr('tt_room') }),
        el('th', { text: stTr('tt_teacher') }),
        el('th', { text: stTr('tt_week_scope') }),
        el('th', { text: '' })
      );
      tableEl.appendChild(el('thead', null, head));

      const tbody = el('tbody');
      const dows = isZh() ? DOW_ZH : DOW_EN;
      rows.forEach((r, idx) => {
        if (reviewOnly && !r.reviewRequired && r.confirmed) return;
        const daySel = el('select', 'select', ...dows.map((d, di) => el('option', { value: String(di), text: d })));
        daySel.value = String(r.day || 0);
        daySel.addEventListener('change', () => { r.day = Number(daySel.value); });

        const pInp = el('input', { type: 'number', className: 'input', min: 1, max: 12, value: String(r.periodIndex || 1) });
        pInp.style.width = '58px';
        pInp.addEventListener('change', () => { r.periodIndex = Math.min(12, Math.max(1, Math.round(Number(pInp.value)) || 1)); });

        const subInp = el('input', { type: 'text', className: 'input', list: 'ttimp-subj-list', value: r.subject || '', placeholder: t('subject_label') });
        subInp.addEventListener('input', () => {
          r.subject = subInp.value.trim();
          r.confirmed = Boolean(r.subject);
          r.reviewRequired = false;
          r.reviewReasons = [];
        });
        subInp.addEventListener('change', () => { renderEditor(); });

        const cropCanvas = r.subject && r.reviewRequired
          ? createCellCropCanvas(r, pageCanvases, lastPreviewCanvas, lastPages)
          : null;
        const confirmRowBtn = r.subject && r.reviewRequired
          ? el('button', {
              type: 'button',
              className: 'btn btn--xs btn--soft',
              'data-testid': 'ttimp-confirm-row',
              text: loc('Confirm ✓', '确认 ✓'),
              onClick: () => {
                r.confirmed = true;
                r.reviewRequired = false;
                r.reviewReasons = [];
                renderEditor();
              }
            })
          : null;

        const rmInp = el('input', { type: 'text', className: 'input', value: r.room || '', placeholder: stTr('tt_room') });
        rmInp.addEventListener('input', () => { r.room = rmInp.value.trim(); });
        rmInp.addEventListener('change', () => renderStats());

        const tcInp = el('input', { type: 'text', className: 'input', value: r.teacher || '', placeholder: stTr('tt_teacher') });
        tcInp.addEventListener('input', () => { r.teacher = tcInp.value.trim(); });

        const wSel = el('select', 'select',
          el('option', { value: 'all', text: stTr('tt_both') }),
          el('option', { value: 'A', text: 'A' }),
          el('option', { value: 'B', text: 'B' })
        );
        wSel.value = r.week || 'all';
        wSel.addEventListener('change', () => { r.week = wSel.value; });

        const delBtn = el('button', {
          type: 'button',
          className: 'iconbtn',
          'aria-label': t('delete'),
          onClick: () => { rows.splice(idx, 1); renderEditor(); }
        }, icon('close', 16));

        tbody.appendChild(el('tr', r.subject && (r.reviewRequired || !r.confirmed) ? 'needs-review' : '',
          el('td', null, daySel),
          el('td', null, pInp),
          el('td', null, subInp, cropCanvas, confirmRowBtn),
          el('td', null, rmInp),
          el('td', null, tcInp),
          el('td', null, wSel),
          el('td', null, delBtn)
        ));
      });
      tableEl.appendChild(tbody);
      renderSubjectSync();
      return;
    }

    // Grid View
    tableEl.className = 'ttimp__table ttimp__grid';
    const hasWeekend = rows.some((r) => r.day >= 5 && r.subject);
    const daysCount = hasWeekend ? 7 : 5;
    const dows = (isZh() ? DOW_ZH : DOW_EN).slice(0, daysCount);
    const maxP = Math.max(
      8,
      store.all('periods').length,
      ...rows.map((r) => Number(r.periodIndex) || 0)
    );

    const thead = el('thead', null,
      el('tr', null,
        el('th', 'ttimp__ph', loc('Period', '节次')),
        ...dows.map((d) => el('th', { text: d }))
      )
    );
    tableEl.appendChild(thead);

    const tbody = el('tbody');
    const existingPeriods = store.all('periods').slice().sort((a, b) => (a.index || 0) - (b.index || 0));

    for (let pIdx = 1; pIdx <= maxP; pIdx++) {
      const detP = detectedPeriods.find((x) => x.index === pIdx);
      const exP = existingPeriods[pIdx - 1];
      const timeStr = detP?.start ? `${detP.start}${detP.end ? '–' + detP.end : ''}` : (exP?.start ? `${exP.start}–${exP.end}` : '');

      const tr = el('tr', null,
        el('th', 'ttimp__ph',
          el('div', { style: { fontWeight: '700' }, text: `P${pIdx}` }),
          timeStr ? el('div', { className: 'mono cmdk__meta', style: { fontSize: '10px' }, text: timeStr }) : null
        )
      );

      for (let d = 0; d < daysCount; d++) {
        const cellMatches = rows.filter(
          (r) => r.day === d && Number(r.periodIndex) === pIdx &&
            (weekFilter === 'all' || (r.week || 'all') === weekFilter || (r.week || 'all') === 'all') &&
            (!reviewOnly || r.reviewRequired || !r.confirmed)
        );
        const list = cellMatches.length ? cellMatches : [blankLesson(d, pIdx, weekFilter)];
        const td = el('td', 'ttimp__cell');

        for (const item of list) {
          const needsRev = Boolean(item.subject && (item.reviewRequired || !item.confirmed));
          const card = el('div', `ttimp__lesson${needsRev ? ' needs-review' : ''}`);
          const wkBadge = el('span', {
            className: 'chip',
            style: { fontSize: '10px', padding: '1px 6px' },
            text: item.week === 'A' ? 'A' : (item.week === 'B' ? 'B' : stTr('tt_both'))
          });
          const spanChip = (item.periodSpan || 1) > 1
            ? el('span', {
                className: 'chip chip--accent',
                style: { fontSize: '10px', padding: '1px 5px' },
                text: `${item.periodSpan}P`
              })
            : null;
          const confirmBtn = item.subject
            ? el('button', {
                type: 'button',
                className: item.reviewRequired ? 'btn btn--xs btn--soft' : 'btn btn--xs btn--ghost',
                ...(item.reviewRequired ? { 'data-testid': 'ttimp-confirm-row' } : {}),
                text: item.reviewRequired
                  ? loc('Confirm ✓', '确认 ✓')
                  : (item.confirmed ? '✓' : loc('Check', '核对')),
                onClick: () => {
                  if (item.reviewRequired) {
                    item.confirmed = true;
                    item.reviewRequired = false;
                    item.reviewReasons = [];
                  } else {
                    item.confirmed = !item.confirmed;
                  }
                  renderEditor();
                }
              })
            : null;

          const cropCanvas = item.subject && item.reviewRequired
            ? createCellCropCanvas(item, pageCanvases, lastPreviewCanvas, lastPages)
            : null;

          const subInp = el('input', {
            type: 'text',
            className: 'input ttimp__subj',
            list: 'ttimp-subj-list',
            placeholder: `+ ${loc('Subject', '科目')}`,
            value: item.subject || '',
            'aria-label': `Day ${d + 1} P${pIdx} subject`
          });
          subInp.addEventListener('input', () => {
            if (!rows.includes(item)) rows.push(item);
            item.subject = subInp.value.trim();
            item.confirmed = Boolean(item.subject);
            item.reviewRequired = false;
            item.reviewReasons = [];
            card.classList.toggle('needs-review', false);
          });
          subInp.addEventListener('change', () => { renderEditor(); });

          const rmInp = el('input', {
            type: 'text',
            className: 'input ttimp__mini',
            placeholder: stTr('tt_room'),
            value: item.room || '',
            'aria-label': `Day ${d + 1} P${pIdx} ${stTr('tt_room')}`
          });
          rmInp.addEventListener('input', () => {
            if (!rows.includes(item)) rows.push(item);
            item.room = rmInp.value.trim();
          });
          rmInp.addEventListener('change', () => renderStats());

          const tcInp = el('input', {
            type: 'text',
            className: 'input ttimp__mini',
            placeholder: stTr('tt_teacher'),
            value: item.teacher || '',
            'aria-label': `Day ${d + 1} P${pIdx} ${stTr('tt_teacher')}`
          });
          tcInp.addEventListener('input', () => {
            if (!rows.includes(item)) rows.push(item);
            item.teacher = tcInp.value.trim();
          });

          card.appendChild(el('div', 'row row--between', el('div', 'row', wkBadge, spanChip), confirmBtn));
          if (cropCanvas) card.appendChild(cropCanvas);
          card.appendChild(subInp);
          card.appendChild(el('div', 'ttimp__minirow', rmInp, tcInp));
          td.appendChild(card);
        }
        tr.appendChild(td);
      }
      tbody.appendChild(tr);
    }

    tableEl.appendChild(tbody);
    renderSubjectSync();
  }

  function applyDetectedRows(newRows, newPeriods = [], newMeta = {}, autoConfirm = false) {
    rows = newRows.length
      ? newRows.map((r) => {
          const merged = { ...blankLesson(r.day, r.periodIndex, r.week), ...r };
          if (autoConfirm) {
            merged.confirmed = true;
            merged.reviewRequired = false;
          } else {
            merged.confirmed = r.reviewRequired ? false : (r.confirmed !== undefined ? Boolean(r.confirmed) : true);
          }
          return merged;
        })
      : [blankLesson(0, 1, 'all')];
    detectedPeriods = Array.isArray(newPeriods) ? newPeriods : [];
    meta = { defaultRoom: '', daysDetected: 0, periodCount: 0, transposed: false, ...(newMeta || {}) };

    const hasAll = rows.some((r) => r.subject && (r.week || 'all') === 'all');
    if (!hasAll && rows.some((r) => r.subject && r.week === 'A')) weekFilter = 'A';
    else if (!hasAll && rows.some((r) => r.subject && r.week === 'B')) weekFilter = 'B';
    else weekFilter = 'all';

    renderEditor();
  }

  async function processFile(file) {
    if (!file) return;
    const mySeq = ++loadSeq;
    fileInp.disabled = true;
    progWrap.style.display = 'block';
    progFill.style.width = '8%';

    const updateProg = (info) => {
      if (mySeq !== loadSeq) return;
      const pct = Math.min(100, Math.max(8, Math.round((info?.progress || 0.1) * 100)));
      progFill.style.width = `${pct}%`;
      const st = String(info?.status || '');
      if (/recognizing text/i.test(st)) statusText.textContent = `${loc('Offline OCR recognizing text…', '正在离线识别课表文字…')} ${pct}%`;
      else if (/loading language/i.test(st)) statusText.textContent = loc('Loading bundled eng+chi_sim model…', '正在载入离线中英识别模型…');
      else if (/refining/i.test(st)) statusText.textContent = loc('Refining low-confidence cells & rooms…', '正在精细重识教室与模糊格子…');
      else if (/checking orientation/i.test(st)) statusText.textContent = `${loc('Checking page orientation…', '正在检测图片方向…')} ${pct}%`;
      else statusText.textContent = loc('Analyzing timetable offline…', '正在本机离线解析课表…');
    };

    try {
      const isPdf = /\.pdf$/i.test(file.name || '') || file.type === 'application/pdf';
      if (isPdf) {
        statusText.textContent = loc('Reading PDF vector grid & text offline…', '正在离线解析 PDF 表格线与文本…');
        const doc = await readPdfDocument(file, updateProg, { signal: ac.signal });
        if (mySeq !== loadSeq || ac.signal.aborted) return;

        pageCanvases.clear();
        if (doc.preview) pageCanvases.set(1, doc.preview);
        lastPreviewCanvas = doc.preview;
        lastPages = doc.pages;
        previewWrap.style.display = 'flex';
        drawPreviewWithOverlay(previewCanvasSlot, lastPreviewCanvas, lastPages, showGridOverlay);

        const textPages = (doc.pages || []).filter((p) => !p.needsScanOcr);
        const textParsed = parsePages(textPages, { knownSubjects: subjects });
        const allRows = [...textParsed];
        const mergedPeriods = new Map();
        for (const p of textParsed.periods || []) {
          if (p && !mergedPeriods.has(p.index)) mergedPeriods.set(p.index, p);
        }

        const scanPageMap = new Map();
        if (doc.scans.length) {
          for (const sc of doc.scans) {
            pageCanvases.set(sc.page, sc.canvas);
            statusText.textContent = loc(
              `Running offline OCR on scanned page ${sc.page}…`,
              `正在离线 OCR 识别扫描页第 ${sc.page} 页…`
            );
            const ocrPage = await recognizeCanvas(sc.canvas, updateProg, {
              knownSubjects: subjects,
              signal: ac.signal,
              pageNum: sc.page
            });
            if (mySeq !== loadSeq || ac.signal.aborted) return;
            allRows.push(...(ocrPage.rows || []));
            scanPageMap.set(sc.page, ocrPage);
            for (const p of ocrPage.rows?.periods || []) {
              if (p && !mergedPeriods.has(p.index)) mergedPeriods.set(p.index, p);
            }
          }
          lastPages = doc.pages.map((p) => scanPageMap.get(p.page) || p);
          drawPreviewWithOverlay(previewCanvasSlot, lastPreviewCanvas, lastPages, showGridOverlay);
        }

        const mergedPeriodsArr = Array.from(mergedPeriods.values()).sort((a, b) => a.index - b.index);
        const scanMeta = Array.from(scanPageMap.values())[0]?.rows?.meta || {};
        const mergedMeta = {
          defaultRoom: textParsed.meta?.defaultRoom || scanMeta.defaultRoom || '',
          daysDetected: new Set(allRows.map((r) => r.day)).size,
          periodCount: mergedPeriodsArr.length || textParsed.meta?.periodCount || scanMeta.periodCount || 0,
          transposed: Boolean(textParsed.meta?.transposed || scanMeta.transposed)
        };
        const parsed = Object.assign(allRows, { periods: mergedPeriodsArr, meta: mergedMeta });

        if (!parsed.length) {
          statusText.textContent = loc('No timetable grid detected in this PDF. Edit manually below.', '此 PDF 未检测到标准课表网格，请在下方手动编辑。');
          applyDetectedRows([]);
          return;
        }

        const rmCount = parsed.filter((r) => r.room).length;
        statusText.textContent = loc(
          `Extracted ${parsed.length} classes (${rmCount} rooms detected) cleanly from PDF.`,
          `已从 PDF 精准提取 ${parsed.length} 节课（含 ${rmCount} 个教室）。`
        );
        applyDetectedRows(parsed, parsed.periods, parsed.meta, false);
      } else {
        statusText.textContent = loc('Preparing image for offline OCR (eng+chi_sim)…', '正在增强图像对比度与纠偏（纯离线 OCR）…');
        const ocr = await recognizeImageFile(file, updateProg, { knownSubjects: subjects, signal: ac.signal });
        if (mySeq !== loadSeq || ac.signal.aborted) return;

        pageCanvases.clear();
        if (ocr.preview) pageCanvases.set(1, ocr.preview);
        lastPreviewCanvas = ocr.preview;
        lastPages = [ocr];
        previewWrap.style.display = 'flex';
        drawPreviewWithOverlay(previewCanvasSlot, lastPreviewCanvas, lastPages, showGridOverlay);

        const rmCount = ocr.rows.filter((r) => r.room).length;
        const flagged = ocr.rows.filter((r) => r.reviewRequired).length;
        statusText.textContent = loc(
          `OCR extracted ${ocr.rows.length} classes (${rmCount} rooms, ${flagged} need review).`,
          `离线识别到 ${ocr.rows.length} 节课（含 ${rmCount} 个教室，${flagged} 项待核对）。`
        );
        applyDetectedRows(ocr.rows, ocr.rows.periods, ocr.rows.meta, false);
      }
    } catch (err) {
      if (mySeq !== loadSeq || err?.name === 'AbortError' || ac.signal.aborted) return;
      statusText.textContent = `${loc('Could not recognize file: ', '识别失败：')}${formatImportError(err)}`;
      showToast(formatImportError(err), 'error');
    } finally {
      if (mySeq === loadSeq) {
        fileInp.disabled = false;
        progFill.style.width = '100%';
        setTimeout(() => {
          if (mySeq === loadSeq) progWrap.style.display = 'none';
        }, 400);
      }
    }
  }

  fileInp.addEventListener('change', () => {
    const f = fileInp.files?.[0];
    if (f) processFile(f);
  });

  // Allow Ctrl/Cmd+V screenshot paste anywhere while modal is open
  globalThis.addEventListener('paste', (e) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (const it of items) {
      if (it.type && it.type.startsWith('image/')) {
        const file = it.getAsFile();
        if (file) {
          e.preventDefault();
          processFile(file);
          return;
        }
      }
    }
  }, { signal: ac.signal });

  root.appendChild(dropzone);
  root.appendChild(el('div', 'row row--between row--wrap', statusText, pasteToggle));
  root.appendChild(progWrap);
  root.appendChild(pasteBody);
  root.appendChild(previewWrap);
  root.appendChild(statsSlot);
  root.appendChild(controlsBar);
  root.appendChild(tableWrap);
  root.appendChild(optionsRow);
  root.appendChild(subjectSyncSlot);

  if (options?.initialState) {
    const init = options.initialState;
    if (Array.isArray(init.pages)) lastPages = init.pages;
    if (init.previewCanvas) {
      lastPreviewCanvas = init.previewCanvas;
      pageCanvases.set(1, init.previewCanvas);
    }
    if (init.pageCanvases && typeof init.pageCanvases.forEach === 'function') {
      init.pageCanvases.forEach((cv, k) => pageCanvases.set(Number(k), cv));
    }
    if (init.viewMode) viewMode = init.viewMode;
    if (typeof init.reviewOnly === 'boolean') reviewOnly = init.reviewOnly;
    if (Array.isArray(init.rows)) {
      applyDetectedRows(init.rows, init.periods || [], init.meta || {}, Boolean(init.autoConfirm));
    }
  }

  renderEditor();

  openDialog({
    title: stTr('tt_imp_title'),
    body: root,
    size: 'lg',
    onClose: () => { ac.abort(); },
    actions: [
      { label: t('cancel'), onClick: () => { ac.abort(); } },
      {
        label: stTr('tt_imp_apply'),
        kind: 'primary',
        onClick: () => {
          const res = commitTimetableImport(rows, {
            store,
            subjectMap,
            detectedPeriods,
            syncPeriodTimes,
            conflictMode
          });
          if (!res.ok) {
            const errText = res.rolledBack
              ? stTr('tt_err_rolled_back').replace('{msg}', res.message || '')
              : (res.validationError || res.message || 'Import failed');
            statusText.textContent = errText;
            showToast(errText, 'error');
            return false;
          }
          ac.abort();
          getSync()?.now?.();
          globalThis.App?.refresh?.();
          if (typeof cb === 'function') cb();
          showToast(
            loc(
              `Imported ${res.added} lessons${res.replaced ? `, replaced ${res.replaced}` : ''}${res.skipped ? `, skipped ${res.skipped}` : ''}.`,
              `已导入 ${res.added} 节课${res.replaced ? `，覆盖 ${res.replaced} 节` : ''}${res.skipped ? `，跳过 ${res.skipped} 个冲突` : ''}。`
            ),
            'ok'
          );
          return true;
        }
      }
    ]
  });
}
