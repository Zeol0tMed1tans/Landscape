/**
 * @fileoverview Production Offline PDF Engine for Timetable Extraction.
 * Lazy-loads bundled pdf.min.js + pdf.worker.js, extracts affine-transformed
 * vector grid rules (stroked lines, cell box rectangles, and thin filled border
 * bars), preserves font-size / bold hierarchy on text items, and automatically
 * renders low-text / scanned pages at high DPI for fallback offline OCR.
 */
import { withRelayUrl } from '../../core/env.js';

let pdfLoadPromise = null;

/**
 * Lazy-load bundled PDF.js without caching failed attempts.
 * @returns {Promise<any>}
 */
export function loadPdfJs() {
  if (globalThis.pdfjsLib) return Promise.resolve(globalThis.pdfjsLib);
  if (pdfLoadPromise) return pdfLoadPromise;

  pdfLoadPromise = new Promise((resolve, reject) => {
    const sc = document.createElement('script');
    sc.src = withRelayUrl('js/vendor/pdf.min.js');
    sc.async = true;
    sc.onload = () => {
      if (!globalThis.pdfjsLib) {
        reject(new Error('PDF engine could not load'));
        return;
      }
      globalThis.pdfjsLib.GlobalWorkerOptions.workerSrc = withRelayUrl('js/vendor/pdf.worker.js');
      resolve(globalThis.pdfjsLib);
    };
    sc.onerror = () => reject(new Error('PDF engine could not load'));
    document.head.appendChild(sc);
  }).catch((err) => {
    pdfLoadPromise = null;
    throw err;
  });

  return pdfLoadPromise;
}

function checkAbort(signal) {
  if (signal?.aborted) {
    const err = new Error('Operation aborted');
    err.name = 'AbortError';
    throw err;
  }
}

/**
 * Compute the fraction of non-whitespace PDF text characters that appear
 * corrupt (`U+FFFD`, Private Use Area `U+E000..U+F8FF`, or non-whitespace C0).
 * @param {Array<{ str?: string, text?: string, s?: string }>} items
 * @returns {number}
 */
export function computeMojibakeRatio(items) {
  let total = 0;
  let corrupt = 0;
  for (const it of items || []) {
    const s = String(it?.str ?? it?.text ?? it?.s ?? '');
    for (let i = 0; i < s.length; i++) {
      const code = s.charCodeAt(i);
      const isBadC0 = code >= 0x00 && code <= 0x1f && code !== 0x09 && code !== 0x0a && code !== 0x0d;
      const isBad = code === 0xfffd || (code >= 0xe000 && code <= 0xf8ff) || isBadC0;
      if (isBad) {
        corrupt++;
        total++;
      } else if (!/\s/.test(s[i])) {
        total++;
      }
    }
  }
  return total > 0 ? corrupt / total : 0;
}

function mulMatrix(a, b) {
  return [
    a[0] * b[0] + a[2] * b[1],
    a[1] * b[0] + a[3] * b[1],
    a[0] * b[2] + a[2] * b[3],
    a[1] * b[2] + a[3] * b[3],
    a[0] * b[4] + a[2] * b[5] + a[4],
    a[1] * b[4] + a[3] * b[5] + a[5]
  ];
}

function applyCtm(ctm, x, y) {
  return [
    ctm[0] * x + ctm[2] * y + ctm[4],
    ctm[1] * x + ctm[3] * y + ctm[5]
  ];
}

function clampByte(n) {
  return Math.max(0, Math.min(255, Math.round(n)));
}

function toHex(rgb) {
  return `#${rgb.map((v) => clampByte(v).toString(16).padStart(2, '0')).join('')}`;
}

function parseRgbArgs(args) {
  if (!Array.isArray(args) || !args.length) return null;
  if (typeof args[0] === 'string') {
    const str = args[0].trim();
    const hm = str.match(/^#([0-9a-f]{6})$/i);
    if (hm) {
      const n = parseInt(hm[1], 16);
      return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    }
    const rm = str.match(/rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/i);
    if (rm) return [clampByte(Number(rm[1])), clampByte(Number(rm[2])), clampByte(Number(rm[3]))];
    return null;
  }
  if (args.length >= 3) {
    const r = Number(args[0]);
    const g = Number(args[1]);
    const b = Number(args[2]);
    if (!Number.isFinite(r) || !Number.isFinite(g) || !Number.isFinite(b)) return null;
    const mx = Math.max(r, g, b);
    const scale = mx <= 1 && (r % 1 !== 0 || g % 1 !== 0 || b % 1 !== 0 || mx === 1) ? 255 : 1;
    return [clampByte(r * scale), clampByte(g * scale), clampByte(b * scale)];
  }
  return null;
}

function isNearWhite(rgb) {
  return !rgb || (rgb[0] > 246 && rgb[1] > 246 && rgb[2] > 246);
}

function clusterCoords(coords, tol = 2.5) {
  const sorted = coords.filter((n) => Number.isFinite(n)).sort((a, b) => a - b);
  if (!sorted.length) return [];
  const clusters = [[sorted[0]]];
  for (let i = 1; i < sorted.length; i++) {
    const cur = clusters[clusters.length - 1];
    if (Math.abs(sorted[i] - cur[cur.length - 1]) <= tol) cur.push(sorted[i]);
    else clusters.push([sorted[i]]);
  }
  return clusters.map((c) => c.reduce((s, v) => s + v, 0) / c.length);
}

function dedupeHSegments(segs) {
  const sorted = segs.slice().sort((a, b) => a.y - b.y || a.x0 - b.x0);
  const out = [];
  for (const s of sorted) {
    const hit = out.find((e) => Math.abs(e.y - s.y) <= 2 && s.x0 <= e.x1 + 3 && s.x1 >= e.x0 - 3);
    if (hit) {
      hit.y = (hit.y + s.y) / 2;
      hit.x0 = Math.min(hit.x0, s.x0);
      hit.x1 = Math.max(hit.x1, s.x1);
    } else {
      out.push({ y: s.y, x0: s.x0, x1: s.x1 });
    }
  }
  return out;
}

function dedupeVSegments(segs) {
  const sorted = segs.slice().sort((a, b) => a.x - b.x || a.y0 - b.y0);
  const out = [];
  for (const s of sorted) {
    const hit = out.find((e) => Math.abs(e.x - s.x) <= 2 && s.y0 <= e.y1 + 3 && s.y1 >= e.y0 - 3);
    if (hit) {
      hit.x = (hit.x + s.x) / 2;
      hit.y0 = Math.min(hit.y0, s.y0);
      hit.y1 = Math.max(hit.y1, s.y1);
    } else {
      out.push({ x: s.x, y0: s.y0, y1: s.y1 });
    }
  }
  return out;
}

function hasOp(OPS, key, fn) {
  return OPS && OPS[key] !== undefined && fn === OPS[key];
}

/**
 * Extract horizontal and vertical grid rules and colored cell fills from a PDF
 * page operator list. Buffers path geometry until paint operators and discards
 * non-painted clipping / endPath geometry.
 * @param {any} pdfPage
 * @param {{ width: number, height: number, transform?: number[] }} viewport
 * @param {any} pdfjsLib
 */
export async function extractVectorRules(pdfPage, viewport, pdfjsLib) {
  const opList = await pdfPage.getOperatorList();
  const OPS = pdfjsLib?.OPS || {};
  const vpW = Number(viewport?.width) || 612;
  const vpH = Number(viewport?.height) || 792;
  const vpArea = Math.max(1, vpW * vpH);

  const hSegmentsRaw = [];
  const vSegmentsRaw = [];
  const filledCellsRaw = [];

  let ctm = Array.isArray(viewport?.transform) && viewport.transform.length === 6
    ? viewport.transform.slice()
    : [1, 0, 0, -1, 0, vpH];
  let fillRgb = null;
  const stack = [];

  let pendingSegments = [];
  let pendingRects = [];
  let pen = null;
  let startPt = null;

  const bufferSegment = (p0, p1) => {
    pendingSegments.push([p0, p1]);
  };

  const bufferRect = (curCtm, rx, ry, rw, rh) => {
    const c0 = applyCtm(curCtm, rx, ry);
    const c1 = applyCtm(curCtm, rx + rw, ry);
    const c2 = applyCtm(curCtm, rx + rw, ry + rh);
    const c3 = applyCtm(curCtm, rx, ry + rh);
    const xs = [c0[0], c1[0], c2[0], c3[0]];
    const ys = [c0[1], c1[1], c2[1], c3[1]];
    const x0 = Math.min(...xs);
    const x1 = Math.max(...xs);
    const y0 = Math.min(...ys);
    const y1 = Math.max(...ys);
    pendingRects.push({ x0, y0, x1, y1 });
  };

  const emitSeg = (p0, p1) => {
    const dx = Math.abs(p1[0] - p0[0]);
    const dy = Math.abs(p1[1] - p0[1]);
    if (dx >= 18 && dy <= 2) {
      hSegmentsRaw.push({ y: (p0[1] + p1[1]) / 2, x0: Math.min(p0[0], p1[0]), x1: Math.max(p0[0], p1[0]) });
    }
    if (dy >= 12 && dx <= 2) {
      vSegmentsRaw.push({ x: (p0[0] + p1[0]) / 2, y0: Math.min(p0[1], p1[1]), y1: Math.max(p0[1], p1[1]) });
    }
  };

  const flushPaint = (doStroke, doFill) => {
    if (doStroke) {
      for (const [p0, p1] of pendingSegments) emitSeg(p0, p1);
      for (const r of pendingRects) {
        const bw = r.x1 - r.x0;
        const bh = r.y1 - r.y0;
        if (bw >= 18 && bh <= 4.5) {
          hSegmentsRaw.push({ y: (r.y0 + r.y1) / 2, x0: r.x0, x1: r.x1 });
        } else if (bh >= 12 && bw <= 4.5) {
          vSegmentsRaw.push({ x: (r.x0 + r.x1) / 2, y0: r.y0, y1: r.y1 });
        } else if (bw >= 16 && bh >= 12 && bw * bh < vpArea * 0.85) {
          emitSeg([r.x0, r.y0], [r.x1, r.y0]);
          emitSeg([r.x0, r.y1], [r.x1, r.y1]);
          emitSeg([r.x0, r.y0], [r.x0, r.y1]);
          emitSeg([r.x1, r.y0], [r.x1, r.y1]);
        }
      }
    }
    if (doFill && fillRgb && !isNearWhite(fillRgb)) {
      const hex = toHex(fillRgb);
      for (const r of pendingRects) {
        const bw = r.x1 - r.x0;
        const bh = r.y1 - r.y0;
        if (bw >= 18 && bh <= 4.5) {
          hSegmentsRaw.push({ y: (r.y0 + r.y1) / 2, x0: r.x0, x1: r.x1 });
        } else if (bh >= 12 && bw <= 4.5) {
          vSegmentsRaw.push({ x: (r.x0 + r.x1) / 2, y0: r.y0, y1: r.y1 });
        } else if (bw >= 16 && bh >= 12 && bw * bh < vpArea * 0.85) {
          filledCellsRaw.push({ x0: r.x0, y0: r.y0, x1: r.x1, y1: r.y1, hex });
          emitSeg([r.x0, r.y0], [r.x1, r.y0]);
          emitSeg([r.x0, r.y1], [r.x1, r.y1]);
          emitSeg([r.x0, r.y0], [r.x0, r.y1]);
          emitSeg([r.x1, r.y0], [r.x1, r.y1]);
        }
      }
    }
    pendingSegments = [];
    pendingRects = [];
    pen = null;
    startPt = null;
  };

  for (let idx = 0; idx < (opList?.fnArray?.length || 0); idx++) {
    const fn = opList.fnArray[idx];
    const args = opList.argsArray[idx];

    if (hasOp(OPS, 'save', fn)) {
      stack.push({ ctm: ctm.slice(), fillRgb: fillRgb ? fillRgb.slice() : null });
    } else if (hasOp(OPS, 'restore', fn)) {
      const prev = stack.pop();
      if (prev) {
        ctm = prev.ctm;
        fillRgb = prev.fillRgb;
      }
    } else if (hasOp(OPS, 'transform', fn) && Array.isArray(args) && args.length >= 6) {
      ctm = mulMatrix(ctm, args);
    } else if (hasOp(OPS, 'setFillRGBColor', fn)) {
      const rgb = parseRgbArgs(args);
      if (rgb) fillRgb = rgb;
    } else if (hasOp(OPS, 'setFillGray', fn) && Array.isArray(args) && args.length >= 1) {
      const g = Number(args[0]);
      if (Number.isFinite(g)) {
        const v = clampByte(g <= 1 ? g * 255 : g);
        fillRgb = [v, v, v];
      }
    } else if (hasOp(OPS, 'rectangle', fn) && Array.isArray(args) && args.length >= 4) {
      bufferRect(ctm, args[0], args[1], args[2], args[3]);
    } else if (hasOp(OPS, 'moveTo', fn) && Array.isArray(args) && args.length >= 2) {
      pen = applyCtm(ctm, args[0], args[1]);
      startPt = pen;
    } else if (hasOp(OPS, 'lineTo', fn) && Array.isArray(args) && args.length >= 2) {
      const next = applyCtm(ctm, args[0], args[1]);
      if (pen) bufferSegment(pen, next);
      pen = next;
    } else if (hasOp(OPS, 'closePath', fn)) {
      if (pen && startPt) bufferSegment(pen, startPt);
      pen = startPt;
    } else if (hasOp(OPS, 'constructPath', fn) && Array.isArray(args)) {
      const subOps = args[0] || [];
      const coords = Array.isArray(args[1]) || ArrayBuffer.isView(args[1]) ? args[1] : [];
      let ci = 0;

      for (let k = 0; k < subOps.length; k++) {
        const sub = subOps[k];
        if (hasOp(OPS, 'rectangle', sub)) {
          bufferRect(ctm, coords[ci], coords[ci + 1], coords[ci + 2], coords[ci + 3]);
          ci += 4;
          pen = null;
          startPt = null;
        } else if (hasOp(OPS, 'moveTo', sub)) {
          pen = applyCtm(ctm, coords[ci], coords[ci + 1]);
          startPt = pen;
          ci += 2;
        } else if (hasOp(OPS, 'lineTo', sub)) {
          const next = applyCtm(ctm, coords[ci], coords[ci + 1]);
          if (pen) bufferSegment(pen, next);
          pen = next;
          ci += 2;
        } else if (hasOp(OPS, 'curveTo', sub)) {
          ci += 6;
          pen = null;
        } else if (hasOp(OPS, 'curveTo2', sub) || hasOp(OPS, 'curveTo3', sub)) {
          ci += 4;
          pen = null;
        } else if (hasOp(OPS, 'closePath', sub)) {
          if (pen && startPt) bufferSegment(pen, startPt);
          pen = startPt;
        }
      }
    } else if (hasOp(OPS, 'clip', fn) || hasOp(OPS, 'eoClip', fn) || hasOp(OPS, 'endPath', fn)) {
      pendingSegments = [];
      pendingRects = [];
      pen = null;
      startPt = null;
    } else {
      const doStroke =
        hasOp(OPS, 'stroke', fn) ||
        hasOp(OPS, 'closeStroke', fn) ||
        hasOp(OPS, 'fillStroke', fn) ||
        hasOp(OPS, 'eoFillStroke', fn) ||
        hasOp(OPS, 'closeFillStroke', fn) ||
        hasOp(OPS, 'closeEOFillStroke', fn);
      const doFill =
        hasOp(OPS, 'fill', fn) ||
        hasOp(OPS, 'eoFill', fn) ||
        hasOp(OPS, 'fillStroke', fn) ||
        hasOp(OPS, 'eoFillStroke', fn) ||
        hasOp(OPS, 'closeFillStroke', fn) ||
        hasOp(OPS, 'closeEOFillStroke', fn);
      if (doStroke || doFill) flushPaint(doStroke, doFill);
    }
  }

  const hSegments = dedupeHSegments(hSegmentsRaw).filter((s) => s.y > 1 && s.y < vpH - 1);
  const vSegments = dedupeVSegments(vSegmentsRaw).filter((s) => s.x > 1 && s.x < vpW - 1);
  const filledCells = [];
  for (const fc of filledCellsRaw) {
    const dup = filledCells.some((e) => Math.abs(e.x0 - fc.x0) <= 2 && Math.abs(e.y0 - fc.y0) <= 2 && Math.abs(e.x1 - fc.x1) <= 2 && Math.abs(e.y1 - fc.y1) <= 2);
    if (!dup) filledCells.push(fc);
  }

  return {
    hLines: clusterCoords(hSegments.map((s) => s.y), 2.5),
    vLines: clusterCoords(vSegments.map((s) => s.x), 2.5),
    hSegments,
    vSegments,
    filledCells
  };
}

function canvasInkRatio(canvas) {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx || !canvas.width || !canvas.height) return 0;
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  let ink = 0;
  let sampled = 0;
  for (let i = 0; i < data.length; i += 16) {
    sampled++;
    if (data[i] < 230 || data[i + 1] < 230 || data[i + 2] < 230) ink++;
  }
  return sampled ? ink / sampled : 0;
}

async function renderPageCanvas(pdfPage, maxWidth, maxScale, signal) {
  checkAbort(signal);
  const baseVp = pdfPage.getViewport({ scale: 1 });
  const scale = Math.max(0.5, Math.min(maxScale, maxWidth / Math.max(1, baseVp.width)));
  const vp = pdfPage.getViewport({ scale });
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(vp.width));
  canvas.height = Math.max(1, Math.round(vp.height));
  try {
    const ctx = canvas.getContext('2d', { alpha: false });
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await pdfPage.render({ canvasContext: ctx, viewport: vp }).promise;
    checkAbort(signal);
    return canvas;
  } catch (err) {
    canvas.width = 0;
    canvas.height = 0;
    throw err;
  }
}

/**
 * Read a PDF File/Blob offline into structured layout pages, preview canvas,
 * and high-DPI scan canvases for any image-only/low-text/mojibake pages.
 * @param {File | Blob} file
 * @param {(info: { status: string, progress: number }) => void} [onProgress]
 * @param {{ signal?: AbortSignal }} [opts]
 */
export async function readPdfDocument(file, onProgress, opts = {}) {
  const signal = opts?.signal;
  checkAbort(signal);
  if (onProgress) onProgress({ status: 'loading pdf engine', progress: 0.1 });
  const pdfjsLib = await loadPdfJs();
  checkAbort(signal);
  const bytes = new Uint8Array(await file.arrayBuffer());
  checkAbort(signal);

  const doc = await pdfjsLib.getDocument({
    data: bytes,
    cMapUrl: withRelayUrl('js/vendor/cmaps/'),
    cMapPacked: true,
    disableFontFace: true,
    isEvalSupported: false
  }).promise;
  checkAbort(signal);

  const pages = [];
  const scans = [];
  let preview = null;
  const allocatedCanvases = [];

  try {
    const total = doc.numPages || 1;
    for (let pageNum = 1; pageNum <= total; pageNum++) {
      checkAbort(signal);
      if (onProgress) {
        onProgress({
          status: 'reading pdf page',
          progress: 0.15 + (pageNum / total) * 0.65
        });
      }
      const pdfPage = await doc.getPage(pageNum);
      checkAbort(signal);
      const vp = pdfPage.getViewport({ scale: 1 });
      const textContent = await pdfPage.getTextContent();
      checkAbort(signal);
      const styles = textContent.styles || {};
      const rules = await extractVectorRules(pdfPage, vp, pdfjsLib);
      checkAbort(signal);

      const rawItems = textContent.items || [];
      const mojibakeRatio = computeMojibakeRatio(rawItems);
      const vpTr = Array.isArray(vp.transform) && vp.transform.length === 6 ? vp.transform : [1, 0, 0, -1, 0, vp.height];
      const vpScale = Math.hypot(vpTr[0], vpTr[1]) || Math.hypot(vpTr[2], vpTr[3]) || 1;

      const items = [];
      let nonSpaceChars = 0;
      for (const it of rawItems) {
        const s = String(it.str || '').trim();
        if (!s) continue;
        nonSpaceChars += s.replace(/\s+/g, '').length;
        const tr = it.transform || [10, 0, 0, 10, 0, 0];
        const tx = typeof pdfjsLib.Util?.transform === 'function'
          ? pdfjsLib.Util.transform(vpTr, tr)
          : mulMatrix(vpTr, tr);
        const fontSize = Math.max(4, Math.hypot(tx[2], tx[3]) || Math.hypot(tx[0], tx[1]) || it.height || 10);
        const fam = String(styles[it.fontName]?.fontFamily || it.fontName || '');
        const isBold = /bold|black|heavy|semibold|demi/i.test(fam);
        items.push({
          s,
          x: tx[4],
          y: tx[5],
          w: Math.max(1, (Number(it.width) || 0) * vpScale),
          h: Math.max(fontSize, (Number(it.height) || 0) * vpScale),
          fontSize,
          isBold
        });
      }

      const isScannedOrSparse = items.length < 6 || nonSpaceChars < 35 || mojibakeRatio > 0.18;
      pages.push({
        page: pageNum,
        width: vp.width,
        height: vp.height,
        hLines: rules.hLines,
        vLines: rules.vLines,
        hSegments: rules.hSegments,
        vSegments: rules.vSegments,
        filledCells: rules.filledCells,
        mojibakeRatio,
        needsScanOcr: isScannedOrSparse,
        items
      });

      if (isScannedOrSparse) {
        const scanCanvas = await renderPageCanvas(pdfPage, 2200, 2.6, signal);
        allocatedCanvases.push(scanCanvas);
        if (canvasInkRatio(scanCanvas) > 0.002) {
          scans.push({ page: pageNum, canvas: scanCanvas });
          if (!preview && pageNum === 1) preview = scanCanvas;
        }
      } else if (pageNum === 1) {
        preview = await renderPageCanvas(pdfPage, 1000, 2.0, signal);
        allocatedCanvases.push(preview);
      }

      if (typeof pdfPage.cleanup === 'function') {
        try { pdfPage.cleanup(); } catch (_) {}
      }
    }
  } catch (err) {
    for (const c of allocatedCanvases) {
      try { c.width = 0; c.height = 0; } catch (_) {}
    }
    throw err;
  } finally {
    try { await doc.destroy(); } catch (_) {}
  }

  return {
    pages,
    preview: preview || document.createElement('canvas'),
    scans,
    pageCount: pages.length
  };
}
