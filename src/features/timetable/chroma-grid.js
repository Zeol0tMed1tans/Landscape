/**
 * @fileoverview Zero-dependency Chrominance & Pastel Cell Grid Detector.
 * Runs cleanly offline over raw RGBA pixels BEFORE luminance normalization so
 * borderless colored/pastel timetable cards are detected without mistaking
 * smooth background gradients or noisy wallpaper clutter for table cells.
 */

function deltaC(r1, g1, b1, r2, g2, b2) {
  const dr = Math.abs(r1 - r2);
  const dg = Math.abs(g1 - g2);
  const db = Math.abs(b1 - b2);
  const maxRgb = Math.max(dr, dg, db);
  const dRg = Math.abs((r1 - g1) - (r2 - g2));
  const dGb = Math.abs((g1 - b1) - (g2 - b2));
  return maxRgb + 0.5 * (dRg + dGb);
}

function clampInt(v, lo, hi) {
  return v < lo ? lo : (v > hi ? hi : v);
}

function medianByte(arr) {
  if (!arr.length) return 0;
  const s = arr.slice().sort((a, b) => a - b);
  return s[s.length >> 1];
}

function rgbToHex(r, g, b) {
  return `#${[r, g, b].map((v) => clampInt(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join('')}`;
}

function hexToRgb(hex) {
  const m = String(hex || '').match(/^#([0-9a-f]{6})$/i);
  if (!m) return null;
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/**
 * Sample a cell's background fill color along its 2..6px inner border ring,
 * rejecting interior dark text strokes.
 * @param {Uint8ClampedArray | Uint8Array} rgba
 * @param {number} width
 * @param {number} height
 * @param {{ x0: number, y0: number, x1: number, y1: number }} bbox
 * @returns {string}
 */
export function sampleCellBackgroundHex(rgba, width, height, bbox) {
  if (!rgba || !width || !height || !bbox) return '';
  const x0 = clampInt(Math.round(bbox.x0), 0, width - 1);
  const y0 = clampInt(Math.round(bbox.y0), 0, height - 1);
  const x1 = clampInt(Math.round(bbox.x1), 0, width - 1);
  const y1 = clampInt(Math.round(bbox.y1), 0, height - 1);
  const bw = x1 - x0;
  const bh = y1 - y0;
  if (bw < 8 || bh < 8) return '';

  const minPad = 2;
  const maxPad = Math.min(6, Math.floor(Math.min(bw, bh) / 3));
  const rsAll = [];
  const gsAll = [];
  const bsAll = [];
  const rsBright = [];
  const gsBright = [];
  const bsBright = [];

  const pushPx = (x, y) => {
    const o = (y * width + x) * 4;
    if ((rgba[o + 3] ?? 255) < 40) return;
    const r = rgba[o];
    const g = rgba[o + 1];
    const b = rgba[o + 2];
    rsAll.push(r);
    gsAll.push(g);
    bsAll.push(b);
    if (r + g + b >= 180) {
      rsBright.push(r);
      gsBright.push(g);
      bsBright.push(b);
    }
  };

  for (let pad = minPad; pad <= maxPad; pad++) {
    const lx = x0 + pad;
    const rx = x1 - pad;
    const ty = y0 + pad;
    const by = y1 - pad;
    if (lx >= rx || ty >= by) break;
    const stepX = Math.max(1, Math.floor((rx - lx) / 16));
    const stepY = Math.max(1, Math.floor((by - ty) / 16));
    for (let x = lx; x <= rx; x += stepX) {
      pushPx(x, ty);
      pushPx(x, by);
    }
    for (let y = ty + stepY; y < by; y += stepY) {
      pushPx(lx, y);
      pushPx(rx, y);
    }
  }

  if (!rsAll.length) return '';
  const useBright = rsBright.length >= Math.max(4, rsAll.length * 0.35);
  const rMed = medianByte(useBright ? rsBright : rsAll);
  const gMed = medianByte(useBright ? gsBright : gsAll);
  const bMed = medianByte(useBright ? bsBright : bsAll);
  return rgbToHex(rMed, gMed, bMed);
}

function dedupeH(segs) {
  const sorted = segs.slice().sort((a, b) => a.y - b.y || a.x0 - b.x0);
  const out = [];
  for (const s of sorted) {
    const hit = out.find((e) => Math.abs(e.y - s.y) <= 3 && s.x0 <= e.x1 + 4 && s.x1 >= e.x0 - 4);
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

function dedupeV(segs) {
  const sorted = segs.slice().sort((a, b) => a.x - b.x || a.y0 - b.y0);
  const out = [];
  for (const s of sorted) {
    const hit = out.find((e) => Math.abs(e.x - s.x) <= 3 && s.y0 <= e.y1 + 4 && s.y1 >= e.y0 - 4);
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

function clusterAxis(vals, tol = 4) {
  const sorted = vals.filter(Number.isFinite).sort((a, b) => a - b);
  if (!sorted.length) return [];
  const groups = [[sorted[0]]];
  for (let i = 1; i < sorted.length; i++) {
    const g = groups[groups.length - 1];
    if (sorted[i] - g[g.length - 1] <= tol) g.push(sorted[i]);
    else groups.push([sorted[i]]);
  }
  return groups.map((g) => g.reduce((s, v) => s + v, 0) / g.length);
}

/**
 * Detect colored cell grid dividers and rectangular cards from raw RGBA pixels.
 * @param {Uint8ClampedArray | Uint8Array} rgba
 * @param {number} width
 * @param {number} height
 * @returns {{ hSegments: Array<{y:number,x0:number,x1:number}>, vSegments: Array<{x:number,y0:number,y1:number}>, hLines: number[], vLines: number[], coloredCells: Array<{x0:number,y0:number,x1:number,y1:number,hex:string}> }}
 */
function downsampleToRgb(rgba, width, height, dw, dh, invScale) {
  const ds = new Uint8Array(dw * dh * 3);
  for (let y = 0; y < dh; y++) {
    const sy = clampInt(Math.floor(y * invScale), 0, height - 1);
    for (let x = 0; x < dw; x++) {
      const sx = clampInt(Math.floor(x * invScale), 0, width - 1);
      const so = (sy * width + sx) * 4;
      const doff = (y * dw + x) * 3;
      ds[doff] = rgba[so];
      ds[doff + 1] = rgba[so + 1];
      ds[doff + 2] = rgba[so + 2];
    }
  }
  return ds;
}

function computeChromaEdges(ds, dw, dh) {
  const hEdge = new Uint8Array(dw * dh);
  const vEdge = new Uint8Array(dw * dh);
  let edgeCount = 0;
  let interiorPixels = 0;
  for (let y = 2; y < dh - 2; y++) {
    for (let x = 2; x < dw - 2; x++) {
      interiorPixels++;
      const p = y * dw + x;
      const up = ((y - 2) * dw + x) * 3;
      const dn = ((y + 2) * dw + x) * 3;
      const lf = (y * dw + (x - 2)) * 3;
      const rt = (y * dw + (x + 2)) * 3;
      const dcV = deltaC(ds[up], ds[up + 1], ds[up + 2], ds[dn], ds[dn + 1], ds[dn + 2]);
      const dcH = deltaC(ds[lf], ds[lf + 1], ds[lf + 2], ds[rt], ds[rt + 1], ds[rt + 2]);
      if (dcV >= 20) hEdge[p] = 1;
      if (dcH >= 20) vEdge[p] = 1;
      if (dcV >= 20 || dcH >= 20) edgeCount++;
    }
  }
  return { hEdge, vEdge, edgeRatio: interiorPixels ? edgeCount / interiorPixels : 1 };
}

function scanAxisEdgeRuns(edgeBuf, dw, dh, invScale, minRun, horizontal) {
  const outerMax = (horizontal ? dh : dw) - 2;
  const innerMax = (horizontal ? dw : dh) - 2;
  const out = [];
  for (let o = 2; o < outerMax; o++) {
    let start = -1;
    let gap = 0;
    for (let i = 2; i < innerMax; i++) {
      const hit = edgeBuf[horizontal ? (o * dw + i) : (i * dw + o)];
      if (hit) { if (start < 0) start = i; gap = 0; continue; }
      if (start < 0 || ++gap <= 2) continue;
      const end = i - gap;
      if (end - start + 1 >= minRun) {
        out.push(horizontal
          ? { y: o * invScale, x0: start * invScale, x1: (end + 1) * invScale }
          : { x: o * invScale, y0: start * invScale, y1: (end + 1) * invScale });
      }
      start = -1;
      gap = 0;
    }
    if (start < 0) continue;
    const end = innerMax - 1 - gap;
    if (end - start + 1 >= minRun) {
      out.push(horizontal
        ? { y: o * invScale, x0: start * invScale, x1: (end + 1) * invScale }
        : { x: o * invScale, y0: start * invScale, y1: (end + 1) * invScale });
    }
  }
  return out;
}

function estimatePerimeterBackground(ds, dw, dh) {
  const bgR = [], bgG = [], bgB = [];
  const pushPx = (x, y) => { const o = (y * dw + x) * 3; bgR.push(ds[o]); bgG.push(ds[o + 1]); bgB.push(ds[o + 2]); };
  for (let x = 0; x < dw; x += 2) { pushPx(x, 0); pushPx(x, dh - 1); }
  for (let y = 1; y < dh - 1; y += 2) { pushPx(0, y); pushPx(dw - 1, y); }
  return [medianByte(bgR), medianByte(bgG), medianByte(bgB)];
}

function floodFillComponent(fg, visited, queue, startP, dw, dh) {
  let head = 0, tail = 0, area = 0;
  let minBx = dw, maxBx = 0, minBy = dh, maxBy = 0;
  queue[tail++] = startP;
  visited[startP] = 1;
  const tryPush = (np) => { if (fg[np] && !visited[np]) { visited[np] = 1; queue[tail++] = np; } };
  while (head < tail) {
    const cur = queue[head++];
    const cy = Math.floor(cur / dw);
    const cx = cur - cy * dw;
    area++;
    if (cx < minBx) minBx = cx;
    if (cx > maxBx) maxBx = cx;
    if (cy < minBy) minBy = cy;
    if (cy > maxBy) maxBy = cy;
    if (cx > 0) tryPush(cur - 1);
    if (cx + 1 < dw) tryPush(cur + 1);
    if (cy > 0) tryPush(cur - dw);
    if (cy + 1 < dh) tryPush(cur + dw);
  }
  return { minBx, maxBx, minBy, maxBy, area };
}

function extractPastelCellBoxes(rgba, width, height, ds, hEdge, vEdge, dw, dh, invScale) {
  const [baseR, baseG, baseB] = estimatePerimeterBackground(ds, dw, dh);
  const fg = new Uint8Array(dw * dh);
  for (let y = 1; y < dh - 1; y++) {
    for (let x = 1; x < dw - 1; x++) {
      const p = y * dw + x;
      if (hEdge[p] || vEdge[p]) continue;
      const o = p * 3;
      if (deltaC(ds[o], ds[o + 1], ds[o + 2], baseR, baseG, baseB) >= 16) fg[p] = 1;
    }
  }
  const visited = new Uint8Array(dw * dh);
  const queue = new Int32Array(dw * dh);
  const origAreaLimit = width * height * 0.75;
  const coloredCells = [];

  for (let p = 0; p < dw * dh; p++) {
    if (!fg[p] || visited[p]) continue;
    const { minBx, maxBx, minBy, maxBy, area } = floodFillComponent(fg, visited, queue, p, dw, dh);
    const dBoxW = maxBx - minBx + 1;
    const dBoxH = maxBy - minBy + 1;
    if (dBoxW < 6 || dBoxH < 5 || area / (dBoxW * dBoxH) < 0.50) continue;
    const x0 = clampInt(Math.round((minBx - 1) * invScale), 0, width - 1);
    const y0 = clampInt(Math.round((minBy - 1) * invScale), 0, height - 1);
    const x1 = clampInt(Math.round((maxBx + 2) * invScale), 0, width);
    const y1 = clampInt(Math.round((maxBy + 2) * invScale), 0, height);
    const bw = x1 - x0;
    const bh = y1 - y0;
    if (bw < 24 || bh < 16 || bw * bh >= origAreaLimit) continue;
    const hex = sampleCellBackgroundHex(rgba, width, height, { x0, y0, x1, y1 });
    const rgb = hexToRgb(hex);
    if (!rgb || deltaC(rgb[0], rgb[1], rgb[2], baseR, baseG, baseB) < 16) continue;
    coloredCells.push({ x0, y0, x1, y1, hex });
  }
  return coloredCells;
}

export function detectColoredCellGrid(rgba, width, height) {
  const empty = { hSegments: [], vSegments: [], hLines: [], vLines: [], coloredCells: [] };
  if (!rgba || rgba.length < width * height * 4 || width < 24 || height < 16) return empty;

  const scale = Math.min(1, 480 / Math.max(width, height));
  const dw = Math.max(16, Math.round(width * scale));
  const dh = Math.max(12, Math.round(height * scale));
  const invScale = 1 / scale;

  const ds = downsampleToRgb(rgba, width, height, dw, dh, invScale);
  const { hEdge, vEdge, edgeRatio } = computeChromaEdges(ds, dw, dh);
  if (edgeRatio > 0.25) return empty;

  let hSegments = dedupeH(scanAxisEdgeRuns(hEdge, dw, dh, invScale, Math.max(12, Math.round(dw * 0.05)), true));
  let vSegments = dedupeV(scanAxisEdgeRuns(vEdge, dw, dh, invScale, Math.max(10, Math.round(dh * 0.04)), false));
  let coloredCells = [];

  if (hSegments.length >= 2 && vSegments.length >= 2) {
    coloredCells = extractPastelCellBoxes(rgba, width, height, ds, hEdge, vEdge, dw, dh, invScale);
    for (const c of coloredCells) {
      hSegments.push({ y: c.y0, x0: c.x0, x1: c.x1 }, { y: c.y1, x0: c.x0, x1: c.x1 });
      vSegments.push({ x: c.x0, y0: c.y0, y1: c.y1 }, { x: c.x1, y0: c.y0, y1: c.y1 });
    }
    hSegments = dedupeH(hSegments);
    vSegments = dedupeV(vSegments);
  }

  return {
    hSegments,
    vSegments,
    hLines: clusterAxis(hSegments.map((s) => s.y), 4),
    vLines: clusterAxis(vSegments.map((s) => s.x), 4),
    coloredCells
  };
}
