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

/**
 * Extract horizontal and vertical grid rules from a PDF page operator list.
 * Supports vector segments, rectangular cell boxes, and thin filled border bars.
 * @param {any} pdfPage
 * @param {{ width: number, height: number }} viewport
 * @param {any} pdfjsLib
 */
export async function extractVectorRules(pdfPage, viewport, pdfjsLib) {
  const opList = await pdfPage.getOperatorList();
  const OPS = pdfjsLib.OPS;
  const hRaw = [];
  const vRaw = [];

  const pushSegment = (p0, p1) => {
    const dx = Math.abs(p1[0] - p0[0]);
    const dy = Math.abs(p1[1] - p0[1]);
    if (dx >= 40 && dy <= 4) {
      hRaw.push(viewport.height - (p0[1] + p1[1]) / 2);
    }
    if (dy >= 28 && dx <= 4) {
      vRaw.push((p0[0] + p1[0]) / 2);
    }
  };

  const pushRect = (ctm, rx, ry, rw, rh) => {
    const p0 = applyCtm(ctm, rx, ry);
    const p1 = applyCtm(ctm, rx + rw, ry + rh);
    const minX = Math.min(p0[0], p1[0]);
    const maxX = Math.max(p0[0], p1[0]);
    const minY = Math.min(p0[1], p1[1]);
    const maxY = Math.max(p0[1], p1[1]);
    const boxW = maxX - minX;
    const boxH = maxY - minY;

    // Thin horizontal border bar
    if (boxW >= 40 && boxH <= 4.5) {
      hRaw.push(viewport.height - (minY + maxY) / 2);
      return;
    }
    // Thin vertical border bar
    if (boxH >= 28 && boxW <= 4.5) {
      vRaw.push((minX + maxX) / 2);
      return;
    }
    // Genuine table cell or frame rectangle -> emit its 4 edges
    if (boxW >= 32 && boxH >= 14) {
      pushSegment([minX, minY], [maxX, minY]);
      pushSegment([minX, maxY], [maxX, maxY]);
      pushSegment([minX, minY], [minX, maxY]);
      pushSegment([maxX, minY], [maxX, maxY]);
    }
  };

  let ctm = [1, 0, 0, 1, 0, 0];
  const stack = [];

  for (let idx = 0; idx < opList.fnArray.length; idx++) {
    const fn = opList.fnArray[idx];
    const args = opList.argsArray[idx];

    if (fn === OPS.save) {
      stack.push(ctm.slice());
    } else if (fn === OPS.restore) {
      ctm = stack.pop() || ctm;
    } else if (fn === OPS.transform && Array.isArray(args)) {
      ctm = mulMatrix(ctm, args);
    } else if (fn === OPS.rectangle && Array.isArray(args) && args.length >= 4) {
      pushRect(ctm, args[0], args[1], args[2], args[3]);
    } else if (fn === OPS.constructPath && Array.isArray(args)) {
      const subOps = args[0] || [];
      const coords = args[1] || [];
      let ci = 0;
      let pen = null;
      let startPt = null;

      for (let k = 0; k < subOps.length; k++) {
        const sub = subOps[k];
        if (sub === OPS.rectangle) {
          pushRect(ctm, coords[ci], coords[ci + 1], coords[ci + 2], coords[ci + 3]);
          ci += 4;
          pen = null;
          startPt = null;
        } else if (sub === OPS.moveTo) {
          pen = applyCtm(ctm, coords[ci], coords[ci + 1]);
          startPt = pen;
          ci += 2;
        } else if (sub === OPS.lineTo) {
          const next = applyCtm(ctm, coords[ci], coords[ci + 1]);
          if (pen) pushSegment(pen, next);
          pen = next;
          ci += 2;
        } else if (sub === OPS.curveTo) {
          ci += 6;
          pen = null;
        } else if (sub === OPS.curveTo2 || sub === OPS.curveTo3) {
          ci += 4;
          pen = null;
        } else if (sub === OPS.closePath) {
          if (pen && startPt) pushSegment(pen, startPt);
          pen = startPt;
        }
      }
    }
  }

  return {
    hLines: clusterCoords(hRaw, 2.5).filter((y) => y > 1 && y < viewport.height - 1),
    vLines: clusterCoords(vRaw, 2.5).filter((x) => x > 1 && x < viewport.width - 1)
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

async function renderPageCanvas(pdfPage, maxWidth, maxScale) {
  const baseVp = pdfPage.getViewport({ scale: 1 });
  const scale = Math.max(0.5, Math.min(maxScale, maxWidth / Math.max(1, baseVp.width)));
  const vp = pdfPage.getViewport({ scale });
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(vp.width));
  canvas.height = Math.max(1, Math.round(vp.height));
  const ctx = canvas.getContext('2d', { alpha: false });
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  await pdfPage.render({ canvasContext: ctx, viewport: vp }).promise;
  return canvas;
}

/**
 * Read a PDF File/Blob offline into structured layout pages, preview canvas,
 * and high-DPI scan canvases for any image-only/low-text pages.
 * @param {File | Blob} file
 * @param {(info: { status: string, progress: number }) => void} [onProgress]
 */
export async function readPdfDocument(file, onProgress) {
  if (onProgress) onProgress({ status: 'loading pdf engine', progress: 0.1 });
  const pdfjsLib = await loadPdfJs();
  const bytes = new Uint8Array(await file.arrayBuffer());
  const doc = await pdfjsLib.getDocument({
    data: bytes,
    disableFontFace: true,
    isEvalSupported: false
  }).promise;

  const pages = [];
  const scans = [];
  let preview = null;

  try {
    const total = doc.numPages || 1;
    for (let pageNum = 1; pageNum <= total; pageNum++) {
      if (onProgress) {
        onProgress({
          status: 'reading pdf page',
          progress: 0.15 + (pageNum / total) * 0.65
        });
      }
      const pdfPage = await doc.getPage(pageNum);
      const vp = pdfPage.getViewport({ scale: 1 });
      const textContent = await pdfPage.getTextContent();
      const styles = textContent.styles || {};
      const rules = await extractVectorRules(pdfPage, vp, pdfjsLib);

      const items = [];
      let nonSpaceChars = 0;
      for (const it of textContent.items || []) {
        const s = String(it.str || '').trim();
        if (!s) continue;
        nonSpaceChars += s.replace(/\s+/g, '').length;
        const tr = it.transform || [10, 0, 0, 10, 0, 0];
        const fontSize = Math.max(4, Math.hypot(tr[0], tr[1]) || it.height || 10);
        const fam = String(styles[it.fontName]?.fontFamily || it.fontName || '');
        const isBold = /bold|black|heavy|semibold|demi/i.test(fam);
        items.push({
          s,
          x: tr[4],
          y: vp.height - tr[5],
          w: Math.max(0, Number(it.width) || 0),
          h: Math.max(fontSize, Number(it.height) || 0),
          fontSize,
          isBold
        });
      }

      pages.push({
        page: pageNum,
        width: vp.width,
        height: vp.height,
        hLines: rules.hLines,
        vLines: rules.vLines,
        items
      });

      const isScannedOrSparse = items.length < 6 || nonSpaceChars < 35;
      if (isScannedOrSparse) {
        const scanCanvas = await renderPageCanvas(pdfPage, 2200, 2.6);
        if (canvasInkRatio(scanCanvas) > 0.002) {
          scans.push({ page: pageNum, canvas: scanCanvas });
          if (!preview && pageNum === 1) preview = scanCanvas;
        }
      } else if (pageNum === 1) {
        preview = await renderPageCanvas(pdfPage, 1000, 2.0);
      }

      if (typeof pdfPage.cleanup === 'function') {
        try { pdfPage.cleanup(); } catch (_) {}
      }
    }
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
