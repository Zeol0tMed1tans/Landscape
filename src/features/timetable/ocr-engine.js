/**
 * @fileoverview Production Offline Computer Vision & OCR Engine for Timetables.
 * 100% on-device using bundled Tesseract WASM (`eng+chi_sim`):
 *  - Stage 1: Smart upscaling, auto dark-mode inversion, O(N) 2D integral-image
 *             illumination normalization, 3x3 unsharp glyph sharpening, and fine
 *             projection-variance auto-deskew (-5deg..+5deg).
 *  - Stage 2: Exact-span horizontal/vertical rule detection + selective border erasure.
 *  - Stage 3: Profile-contrast orientation ordering, adaptive PSM 11 -> PSM 6 passes,
 *             and targeted 1.5x padded per-cell crop refinement for small room codes.
 */
import { withRelayUrl } from '../../core/env.js';
import { dayOf, parsePages } from './layout-parser.js';

let workerPromise = null;
let idleTimer = null;

function createCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}

function releaseWorkerLater() {
  if (idleTimer) clearTimeout(idleTimer);
  idleTimer = setTimeout(() => {
    idleTimer = null;
    closeOcrWorker();
  }, 90000);
}

export function closeOcrWorker() {
  if (idleTimer) {
    clearTimeout(idleTimer);
    idleTimer = null;
  }
  const p = workerPromise;
  workerPromise = null;
  return p ? p.then((w) => w.terminate(), () => {}) : Promise.resolve();
}

function loadOcrWorker(onProgress) {
  if (workerPromise) return workerPromise;

  workerPromise = new Promise((resolve, reject) => {
    if (globalThis.Tesseract) {
      resolve(globalThis.Tesseract);
      return;
    }
    const sc = document.createElement('script');
    sc.src = withRelayUrl('js/vendor/tesseract/tesseract.min.js');
    sc.async = true;
    sc.onload = () => {
      if (globalThis.Tesseract) resolve(globalThis.Tesseract);
      else reject(new Error('The offline recognition engine could not load.'));
    };
    sc.onerror = () => reject(new Error('The offline recognition engine could not load.'));
    document.head.appendChild(sc);
  }).then((Tesseract) => {
    const base = new URL('js/vendor/tesseract/', document.baseURI).href;
    return Tesseract.createWorker('eng+chi_sim', 1, {
      workerPath: `${base}worker.min.js`,
      corePath: base.replace(/\/$/, ''),
      langPath: `${base}lang`,
      workerBlobURL: false,
      cacheMethod: 'none',
      gzip: true,
      logger: (msg) => {
        if (onProgress) onProgress(msg);
      }
    });
  }).catch((err) => {
    workerPromise = null;
    throw err;
  });

  return workerPromise;
}

function decodeImageFile(file) {
  if (typeof globalThis.createImageBitmap === 'function') {
    return globalThis.createImageBitmap(file, { imageOrientation: 'from-image' })
      .catch(() => globalThis.createImageBitmap(file));
  }
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('This image could not be opened.'));
    };
    img.src = url;
  });
}

function normalizeImagePixels(rgba, w, h) {
  const n = w * h;
  const gray = new Float32Array(n);
  let mean = 0;
  let darkBg = 0;

  for (let p = 0, i = 0; p < n; p++, i += 4) {
    const g = rgba[i] * 0.299 + rgba[i + 1] * 0.587 + rgba[i + 2] * 0.114;
    gray[p] = g;
    mean += g;
    if (g < 112) darkBg++;
  }
  mean /= Math.max(1, n);

  // Invert dark-mode timetable screenshots into black ink on white paper
  if (mean < 118 && darkBg / Math.max(1, n) > 0.56) {
    for (let p = 0; p < n; p++) gray[p] = 255 - gray[p];
  }

  // O(N) 2D integral image for local illumination estimation
  const iw = w + 1;
  const integ = new Float64Array(iw * (h + 1));
  for (let y = 0; y < h; y++) {
    let rowSum = 0;
    const rowOff = (y + 1) * iw;
    const prevOff = y * iw;
    const gOff = y * w;
    for (let x = 0; x < w; x++) {
      rowSum += gray[gOff + x];
      integ[rowOff + x + 1] = integ[prevOff + x + 1] + rowSum;
    }
  }

  const rad = Math.max(16, Math.min(44, Math.round(Math.min(w, h) * 0.026)));
  const norm = new Float32Array(n);
  for (let y = 0; y < h; y++) {
    const y0 = Math.max(0, y - rad);
    const y1 = Math.min(h, y + rad + 1);
    const off0 = y0 * iw;
    const off1 = y1 * iw;
    const dy = y1 - y0;
    const rowOff = y * w;
    for (let x = 0; x < w; x++) {
      const x0 = Math.max(0, x - rad);
      const x1 = Math.min(w, x + rad + 1);
      const localMean = (integ[off1 + x1] - integ[off0 + x1] - integ[off1 + x0] + integ[off0 + x0]) / ((x1 - x0) * dy);
      let val = (gray[rowOff + x] / Math.max(28, localMean)) * 246;
      val = val >= 232 ? 255 : Math.max(0, Math.min(255, (val - 188) * 1.48 + 205));
      norm[rowOff + x] = val;
    }
  }

  // Gentle 3x3 unsharp mask sharpening for tiny room codes & dense strokes
  for (let y = 0; y < h; y++) {
    const row = y * w;
    const up = Math.max(0, y - 1) * w;
    const dn = Math.min(h - 1, y + 1) * w;
    for (let x = 0; x < w; x++) {
      const idx = row + x;
      const v0 = norm[idx];
      let v = v0;
      if (v0 < 248 && x > 0 && x < w - 1) {
        const blur = (norm[up + x] + norm[dn + x] + norm[idx - 1] + norm[idx + 1] + v0 * 4) * 0.125;
        v = Math.max(0, Math.min(255, v0 + (v0 - blur) * 0.55));
      }
      const o = idx * 4;
      rgba[o] = v;
      rgba[o + 1] = v;
      rgba[o + 2] = v;
      rgba[o + 3] = 255;
    }
  }
}

function estimateDeskewAngle(canvas) {
  const sw = Math.min(360, canvas.width);
  const scale = sw / Math.max(1, canvas.width);
  const sh = Math.max(32, Math.round(canvas.height * scale));
  const tmp = createCanvas(sw, sh);
  const ctx = tmp.getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, sw, sh);
  ctx.drawImage(canvas, 0, 0, sw, sh);
  const data = ctx.getImageData(0, 0, sw, sh).data;

  const darkPts = [];
  for (let y = Math.floor(sh * 0.06); y < sh * 0.94; y += 2) {
    for (let x = Math.floor(sw * 0.06); x < sw * 0.94; x += 2) {
      if (data[(y * sw + x) * 4] < 165) {
        darkPts.push(x - sw * 0.5, y - sh * 0.5);
      }
    }
  }
  if (darkPts.length < 150) return 0;

  const bins = new Int32Array(sh + 8);
  const scoreAngle = (deg) => {
    bins.fill(0);
    const rad = (deg * Math.PI) / 180;
    const s = Math.sin(rad);
    const co = Math.cos(rad);
    const half = sh * 0.5;
    for (let i = 0; i < darkPts.length; i += 2) {
      const ry = Math.round(darkPts[i] * s + darkPts[i + 1] * co + half);
      if (ry >= 0 && ry < sh) bins[ry]++;
    }
    let energy = 0;
    for (let j = 0; j < sh; j++) energy += bins[j] * bins[j];
    return energy;
  };

  const zeroScore = scoreAngle(0);
  let bestDeg = 0;
  let bestScore = zeroScore;
  for (let d = -5.0; d <= 5.001; d += 0.75) {
    const sc = scoreAngle(d);
    if (sc > bestScore) {
      bestScore = sc;
      bestDeg = d;
    }
  }
  for (let f = bestDeg - 0.5; f <= bestDeg + 0.501; f += 0.25) {
    const sf = scoreAngle(f);
    if (sf > bestScore) {
      bestScore = sf;
      bestDeg = f;
    }
  }
  return Math.abs(bestDeg) >= 0.45 && bestScore > zeroScore * 1.06 ? bestDeg : 0;
}

export function preprocessCanvas(source) {
  const sw = source.width || source.naturalWidth;
  const sh = source.height || source.naturalHeight;
  if (!sw || !sh) throw new Error('The image is empty.');

  let scale = Math.min(2400 / Math.max(sw, sh), Math.sqrt(5000000 / (sw * sh)), 2200 / Math.min(sw, sh));
  scale = Math.max(0.25, Math.min(2.5, scale));
  const w = Math.round(sw * scale);
  const h = Math.round(sh * scale);

  const c = createCanvas(w, h);
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, 0, 0, w, h);

  const img = ctx.getImageData(0, 0, w, h);
  normalizeImagePixels(img.data, w, h);
  ctx.putImageData(img, 0, 0);
  if (typeof source.close === 'function') source.close();

  const deg = estimateDeskewAngle(c);
  if (!deg) return c;

  const out = createCanvas(c.width, c.height);
  const octx = out.getContext('2d', { willReadFrequently: true });
  octx.fillStyle = '#ffffff';
  octx.fillRect(0, 0, out.width, out.height);
  octx.translate(out.width / 2, out.height / 2);
  octx.rotate((deg * Math.PI) / 180);
  octx.imageSmoothingEnabled = true;
  octx.imageSmoothingQuality = 'high';
  octx.drawImage(c, -c.width / 2, -c.height / 2);
  out.__deskewDeg = deg;
  return out;
}

export function detectHorizontalRules(canvas) {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const w = canvas.width;
  const h = canvas.height;
  const data = ctx.getImageData(0, 0, w, h).data;
  const spans = [];
  let active = null;
  const samples = Math.max(1, Math.ceil((w * 0.87) / 2));

  for (let y = 0; y < h; y++) {
    let dark = 0;
    for (let x = Math.floor(w * 0.08); x < w * 0.95; x += 2) {
      if (data[(y * w + x) * 4] < 188) dark++;
    }
    const isRule = dark / samples > 0.58;
    if (isRule && active === null) active = y;
    else if (!isRule && active !== null) {
      spans.push({ pos: (active + y - 1) / 2, start: active, end: y - 1 });
      active = null;
    }
  }
  if (active !== null) spans.push({ pos: (active + h - 1) / 2, start: active, end: h - 1 });

  const filtered = spans.filter((s, i, all) => (s.end - s.start) <= 10 && (!i || s.pos - all[i - 1].pos > 3));
  const out = filtered.map((s) => s.pos);
  out.spans = filtered;
  return out;
}

export function detectVerticalRules(canvas, hLines) {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const w = canvas.width;
  const h = canvas.height;
  const data = ctx.getImageData(0, 0, w, h).data;
  const banded = Array.isArray(hLines) && hLines.length >= 2 && hLines[hLines.length - 1] - hLines[0] >= 20;
  const top = banded ? Math.max(0, Math.floor(hLines[0])) : Math.floor(h * 0.08);
  const bottom = banded ? Math.min(h, Math.ceil(hLines[hLines.length - 1])) : Math.floor(h * 0.95);

  const spans = [];
  let active = null;
  for (let x = 0; x < w; x++) {
    let dark = 0;
    let total = 0;
    for (let y = top; y < bottom; y += 2) {
      total++;
      if (data[(y * w + x) * 4] < 194) dark++;
    }
    const isRule = total > 0 && dark / total > 0.45;
    if (isRule && active === null) active = x;
    else if (!isRule && active !== null) {
      spans.push({ pos: (active + x - 1) / 2, start: active, end: x - 1 });
      active = null;
    }
  }
  if (active !== null) spans.push({ pos: (active + w - 1) / 2, start: active, end: w - 1 });

  const filtered = spans.filter((s, i, all) => (s.end - s.start) <= 10 && (!i || s.pos - all[i - 1].pos > 3));
  const out = filtered.map((s) => s.pos);
  out.spans = filtered;
  return out;
}

export function eraseGridRules(canvas, hLines, vLines) {
  const clean = createCanvas(canvas.width, canvas.height);
  const ctx = clean.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(canvas, 0, 0);
  ctx.fillStyle = '#ffffff';

  const hSpans = hLines?.spans || (hLines || []).map((y) => ({ start: Math.floor(y) - 1, end: Math.ceil(y) + 1 }));
  const vSpans = vLines?.spans || (vLines || []).map((x) => ({ start: Math.floor(x) - 1, end: Math.ceil(x) + 1 }));

  for (const sp of hSpans) {
    const top = Math.max(0, sp.start - 1);
    const thick = Math.min(7, Math.max(2, sp.end - sp.start + 3));
    ctx.fillRect(0, top, clean.width, thick);
  }
  for (const sp of vSpans) {
    const left = Math.max(0, sp.start - 1);
    const thick = Math.min(7, Math.max(2, sp.end - sp.start + 3));
    ctx.fillRect(left, 0, thick, clean.height);
  }
  return clean;
}

export function repairOcrToken(raw) {
  let tok = String(raw || '').replace(/[|｜]/g, ' ').trim();
  if (/^[0-9OoIl]{1,2}[:：;.,][0-9OoIl]{2}(?:\s*[-–—~至]\s*[0-9OoIl]{1,2}[:：;.,][0-9OoIl]{2})?$/.test(tok)) {
    tok = tok.replace(/[Oo]/g, '0').replace(/[Il]/g, '1').replace(/[：;]/g, ':');
  }
  return tok;
}

export function itemsFromTsv(tsv, width, height, vLines) {
  const lines = String(tsv || '').split(/\r?\n/);
  const words = [];

  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split('\t');
    if (cols.length < 12 || cols[0] !== '5') continue;
    const text = repairOcrToken(cols.slice(11).join('\t'));
    const conf = Number(cols[10]);
    if (!text || !Number.isFinite(conf) || conf < 0) continue;
    const left = Number(cols[6]);
    const top = Number(cols[7]);
    const w = Number(cols[8]);
    const h = Number(cols[9]);
    words.push({
      s: text,
      x: left,
      y: top + h * 0.78,
      w,
      h,
      confidence: conf,
      line: cols.slice(1, 5).join('/')
    });
  }

  const lineGroups = new Map();
  for (const w of words) {
    if (!lineGroups.has(w.line)) lineGroups.set(w.line, []);
    lineGroups.get(w.line).push(w);
  }

  const items = [];
  const rules = vLines || [];
  for (const [lineKey, arr] of lineGroups.entries()) {
    const sorted = arr.slice().sort((a, b) => a.x - b.x);
    let current = [];
    let prev = null;

    const flushSegment = () => {
      if (!current.length) return;
      const left = Math.min(...current.map((k) => k.x));
      const right = Math.max(...current.map((k) => k.x + k.w));
      const conf = current.reduce((s, k) => s + k.confidence, 0) / current.length;
      const avgY = current.reduce((s, k) => s + k.y, 0) / current.length;
      const maxH = Math.max(...current.map((k) => k.h));
      const joined = current.map((k) => k.s).join(' ').replace(/\s+/g, ' ').trim();
      if (joined) {
        items.push({ s: joined, x: left, y: avgY, w: right - left, h: maxH, confidence: conf, line: lineKey });
      }
      current = [];
    };

    for (const wd of sorted) {
      const crossedRule = prev && rules.some((rx) => rx > prev.x + prev.w - 2 && rx < wd.x + 2);
      const farApart = prev && (wd.x - prev.x - prev.w > Math.max(wd.h * 1.5, 34));
      if (prev && (crossedRule || farApart)) flushSegment();
      current.push(wd);
      prev = wd;
    }
    flushSegment();
  }

  items.sort((a, b) => a.y - b.y || a.x - b.x);
  return { width, height, items, ocr: true };
}

function inkRatioOfBox(ctx, x0, y0, w, h) {
  if (w < 6 || h < 6) return 0;
  const data = ctx.getImageData(Math.floor(x0), Math.floor(y0), Math.floor(w), Math.floor(h)).data;
  let dark = 0;
  const total = data.length / 4;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i] < 175) dark++;
  }
  return dark / Math.max(1, total);
}

/**
 * Targeted per-cell 1.5x crop refinement for low-confidence or missed ink cells.
 * Runs completely offline inside the already loaded worker.
 */
async function refineGridCells(worker, readingCanvas, page) {
  const { hLines, vLines } = page;
  if (!hLines || hLines.length < 4 || !vLines || vLines.length < 4) return;

  const ctx = readingCanvas.getContext('2d', { willReadFrequently: true });
  const candidates = [];

  for (let r = 0; r < hLines.length - 1; r++) {
    for (let c = 0; c < vLines.length - 1; c++) {
      const x0 = vLines[c] + 4;
      const x1 = vLines[c + 1] - 4;
      const y0 = hLines[r] + 4;
      const y1 = hLines[r + 1] - 4;
      const w = x1 - x0;
      const h = y1 - y0;
      if (w < 28 || h < 18) continue;

      const existing = page.items.filter(
        (it) => it.x + it.w * 0.5 >= x0 - 2 && it.x + it.w * 0.5 <= x1 + 2 && it.y >= y0 - 2 && it.y <= y1 + 2
      );
      const avgConf = existing.length
        ? existing.reduce((s, it) => s + (it.confidence || 0), 0) / existing.length
        : 0;
      const ink = inkRatioOfBox(ctx, x0, y0, w, h);

      if ((existing.length === 0 && ink > 0.014) || (existing.length > 0 && avgConf < 70 && ink > 0.01)) {
        candidates.push({ x0, y0, w, h, existing, avgConf });
      }
    }
  }

  if (!candidates.length) return;
  await worker.setParameters({ tessedit_pageseg_mode: '6', preserve_interword_spaces: '1' });

  const pad = 12;
  const zoom = 1.5;
  for (const cell of candidates.slice(0, 24)) {
    const crop = createCanvas(cell.w * zoom + pad * 2, cell.h * zoom + pad * 2);
    const cctx = crop.getContext('2d', { willReadFrequently: true });
    cctx.fillStyle = '#ffffff';
    cctx.fillRect(0, 0, crop.width, crop.height);
    cctx.imageSmoothingEnabled = true;
    cctx.imageSmoothingQuality = 'high';
    cctx.drawImage(readingCanvas, cell.x0, cell.y0, cell.w, cell.h, pad, pad, cell.w * zoom, cell.h * zoom);

    const res = await worker.recognize(crop, { rotateAuto: false, rotateRadians: 0 }, { tsv: true, text: true });
    const parsed = itemsFromTsv(res.data.tsv, crop.width, crop.height, []);
    const cellConf = Number(res.data.confidence) || 0;
    if (!parsed.items.length) continue;
    if (cell.existing.length && cellConf <= cell.avgConf + 4) continue;

    // Remove superseded items in this cell box and inject upscaled tokens
    const existingSet = new Set(cell.existing);
    page.items = page.items.filter((it) => !existingSet.has(it));
    for (const it of parsed.items) {
      page.items.push({
        s: it.s,
        x: cell.x0 + (it.x - pad) / zoom,
        y: cell.y0 + (it.y - pad) / zoom,
        w: it.w / zoom,
        h: it.h / zoom,
        confidence: Math.max(it.confidence, cellConf),
        line: `cell_${it.line}`
      });
    }
  }
}

async function runOcrPass(worker, readingCanvas, canvas, hLines, vLines, psm, opts) {
  await worker.setParameters({ tessedit_pageseg_mode: String(psm), preserve_interword_spaces: '1' });
  const out = await worker.recognize(readingCanvas, { rotateAuto: false, rotateRadians: 0 }, {
    text: true,
    tsv: true,
    blocks: false,
    hocr: false,
    box: false,
    unlv: false,
    osd: false,
    pdf: false
  });
  const page = itemsFromTsv(out.data.tsv, canvas.width, canvas.height, vLines);
  page.hLines = hLines;
  page.vLines = vLines;
  page.confidence = Number(out.data.confidence) || 0;
  page.text = out.data.text || '';
  page.preview = canvas;
  page.readingPreview = readingCanvas;
  page.psm = psm;
  page.rows = parsePages([page], { ...opts, isOcr: true });
  return page;
}

function passScore(page) {
  const days = new Set();
  for (const it of page.items) {
    const d = dayOf(it.s);
    if (d >= 0) days.add(d);
  }
  return page.rows.length * 24 + page.confidence + days.size * 70;
}

function orientationScore(page) {
  const days = new Set();
  let times = 0;
  for (const it of page.items) {
    const d = dayOf(it.s);
    if (d >= 0) days.add(d);
    if (/^\d{1,2}[:.]\d{2}/.test(it.s)) times++;
  }
  const validLessons = page.rows.filter(
    (r) => String(r.subject || '').replace(/[^A-Za-z0-9\u4e00-\u9fa5]/g, '').length >= 3
  ).length;
  page.dayCount = days.size;
  page.timeCount = times;
  page.orientationScore = days.size * 300 + times * 150 + validLessons * 25 + page.confidence;
  page.orientationReliable = days.size >= 3 || (days.size >= 2 && times >= 2);
  return page.orientationScore;
}

function rotateCanvas(source, deg) {
  if (!deg) return source;
  const sideways = deg % 180 !== 0;
  const c = createCanvas(sideways ? source.height : source.width, sideways ? source.width : source.height);
  const ctx = c.getContext('2d');
  ctx.translate(c.width / 2, c.height / 2);
  ctx.rotate((deg * Math.PI) / 180);
  ctx.drawImage(source, -source.width / 2, -source.height / 2);
  return c;
}

function scaledCanvas(source, k) {
  const c = createCanvas(source.width * k, source.height * k);
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, 0, 0, c.width, c.height);
  return c;
}

function profileContrast(c) {
  const sw = Math.min(360, c.width);
  const sh = Math.max(16, Math.round((c.height * sw) / Math.max(1, c.width)));
  const t = createCanvas(sw, sh);
  const ctx = t.getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, sw, sh);
  ctx.drawImage(c, 0, 0, sw, sh);
  const d = ctx.getImageData(0, 0, sw, sh).data;
  const rows = new Float64Array(sh);
  const cols = new Float64Array(sw);
  for (let y = 0; y < sh; y++) {
    for (let x = 0; x < sw; x++) {
      if (d[(y * sw + x) * 4] < 150) {
        rows[y]++;
        cols[x]++;
      }
    }
  }
  const measure = (arr) => {
    let mean = 0;
    let diff = 0;
    for (let i = 0; i < arr.length; i++) mean += arr[i];
    mean /= Math.max(1, arr.length);
    if (!mean) return 0;
    for (let i = 1; i < arr.length; i++) diff += Math.abs(arr[i] - arr[i - 1]);
    return diff / (arr.length * mean);
  };
  return { rows: measure(rows), cols: measure(cols) };
}

/**
 * Run full offline OCR pipeline on an already rendered canvas (e.g., scanned PDF page).
 * @param {HTMLCanvasElement} canvas
 * @param {(msg: any) => void} [onProgress]
 * @param {{ knownSubjects?: any[], isProbe?: boolean }} [opts]
 */
export async function recognizeCanvas(canvas, onProgress, opts = {}) {
  if (idleTimer) {
    clearTimeout(idleTimer);
    idleTimer = null;
  }
  try {
    const worker = await loadOcrWorker(onProgress);
    const hLines = detectHorizontalRules(canvas);
    const vLines = detectVerticalRules(canvas, hLines);
    const readingCanvas = eraseGridRules(canvas, hLines, vLines);

    let page = await runOcrPass(worker, readingCanvas, canvas, hLines, vLines, 11, opts);
    const expectedMin = hLines.length >= 4 && vLines.length >= 4 ? Math.max(4, Math.floor((hLines.length - 1) * 1.5)) : 4;

    if (!opts.isProbe && (page.confidence < 68 || page.rows.length < expectedMin)) {
      if (onProgress) onProgress({ status: 'refining dense table layout', progress: 0.72 });
      const alt = await runOcrPass(worker, readingCanvas, canvas, hLines, vLines, 6, opts);
      if (passScore(alt) > passScore(page)) page = alt;
    }

    if (!opts.isProbe) {
      if (onProgress) onProgress({ status: 'refining low-confidence cells', progress: 0.86 });
      await refineGridCells(worker, readingCanvas, page);
      page.rows = parsePages([page], { ...opts, isOcr: true });
    }

    // Tag OCR rows as reviewable with low-confidence hints
    const lowTokens = page.items.filter((it) => (it.confidence || 0) < 72).map((it) => it.s);
    for (const r of page.rows) {
      r.parseMethod = 'ocr-layout';
      r.confidence = page.confidence;
      r.reviewRequired = true;
      r.confirmed = false;
      const hit = lowTokens.filter((tok) => (r.source || '').includes(tok));
      if (hit.length) {
        r.note = (r.note ? `${r.note} · ` : '') + `Low-confidence text: ${hit.slice(0, 5).join(' ')}`;
      }
    }

    return page;
  } finally {
    releaseWorkerLater();
  }
}

/**
 * Full offline photo/screenshot OCR pipeline with automatic orientation detection.
 * @param {File | Blob} file
 * @param {(msg: any) => void} [onProgress]
 * @param {{ knownSubjects?: any[] }} [opts]
 */
export async function recognizeImageFile(file, onProgress, opts = {}) {
  if (idleTimer) {
    clearTimeout(idleTimer);
    idleTimer = null;
  }
  try {
    if (onProgress) onProgress({ status: 'enhancing image contrast & alignment', progress: 0.1 });
    const decoded = await decodeImageFile(file);
    const base = preprocessCanvas(decoded);
    const order = [0, 90, 270, 180];

    let best = await recognizeCanvas(order[0] ? rotateCanvas(base, order[0]) : base, onProgress, opts);
    best.angle = order[0];
    orientationScore(best);

    if (!best.orientationReliable) {
      const probeScale = Math.min(base.width, base.height) >= 1400 ? 0.5 : 1;
      let topProbe = null;
      for (let i = 1; i < order.length; i++) {
        if (onProgress) onProgress({ status: 'checking orientation', progress: 0.25 + 0.14 * i });
        const view = rotateCanvas(base, order[i]);
        const target = probeScale < 1 ? scaledCanvas(view, probeScale) : view;
        const probe = await recognizeCanvas(target, onProgress, { ...opts, isProbe: true });
        probe.angle = order[i];
        probe.view = view;
        orientationScore(probe);
        if (!topProbe || probe.orientationScore > topProbe.orientationScore) topProbe = probe;
        if (probe.orientationReliable) break;
      }

      if (topProbe && topProbe.orientationScore > best.orientationScore * (probeScale < 1 ? 0.75 : 1)) {
        const full = probeScale < 1
          ? await recognizeCanvas(topProbe.view, onProgress, opts)
          : topProbe;
        full.angle = topProbe.angle;
        orientationScore(full);
        if (full.orientationScore > best.orientationScore) best = full;
      }
    }

    if (!best.rows.length) {
      const err = new Error('No reliable timetable cells were found. Try a sharper, upright photo, or use the editable grid.');
      err.noGrid = true;
      throw err;
    }
    return best;
  } finally {
    releaseWorkerLater();
  }
}
