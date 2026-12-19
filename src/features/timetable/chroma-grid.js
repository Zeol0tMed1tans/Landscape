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
export function detectColoredCellGrid(rgba, width, height) {
  const empty = { hSegments: [], vSegments: [], hLines: [], vLines: [], coloredCells: [] };
  if (!rgba || rgba.length < width * height * 4 || width < 24 || height < 16) return empty;

  const maxDim = Math.max(width, height);
  const scale = Math.min(1, 480 / maxDim);
  const dw = Math.max(16, Math.round(width * scale));
  const dh = Math.max(12, Math.round(height * scale));
  const invScale = 1 / scale;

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

  // High-pass directional chrominance edge detection (immune to smooth gradients)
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

  if (!interiorPixels || edgeCount / interiorPixels > 0.25) return empty;

  const minHRun = Math.max(12, Math.round(dw * 0.05));
  const minVRun = Math.max(10, Math.round(dh * 0.04));
  const rawH = [];
  const rawV = [];

  for (let y = 2; y < dh - 2; y++) {
    let start = -1;
    let gap = 0;
    for (let x = 2; x < dw - 2; x++) {
      if (hEdge[y * dw + x]) {
        if (start < 0) start = x;
        gap = 0;
      } else if (start >= 0) {
        if (++gap > 2) {
          const end = x - gap;
          if (end - start + 1 >= minHRun) {
            rawH.push({ y: y * invScale, x0: start * invScale, x1: (end + 1) * invScale });
          }
          start = -1;
          gap = 0;
        }
      }
    }
    if (start >= 0) {
      const end = dw - 3 - gap;
      if (end - start + 1 >= minHRun) {
        rawH.push({ y: y * invScale, x0: start * invScale, x1: (end + 1) * invScale });
      }
    }
  }

  for (let x = 2; x < dw - 2; x++) {
    let start = -1;
    let gap = 0;
    for (let y = 2; y < dh - 2; y++) {
      if (vEdge[y * dw + x]) {
        if (start < 0) start = y;
        gap = 0;
      } else if (start >= 0) {
        if (++gap > 2) {
          const end = y - gap;
          if (end - start + 1 >= minVRun) {
            rawV.push({ x: x * invScale, y0: start * invScale, y1: (end + 1) * invScale });
          }
          start = -1;
          gap = 0;
        }
      }
    }
    if (start >= 0) {
      const end = dh - 3 - gap;
      if (end - start + 1 >= minVRun) {
        rawV.push({ x: x * invScale, y0: start * invScale, y1: (end + 1) * invScale });
      }
    }
  }

  let hSegments = dedupeH(rawH);
  let vSegments = dedupeV(rawV);
  const coloredCells = [];

  if (hSegments.length >= 2 && vSegments.length >= 2) {
    // Estimate outer background color along image perimeter
    const bgR = [];
    const bgG = [];
    const bgB = [];
    for (let x = 0; x < dw; x += 2) {
      for (const y of [0, dh - 1]) {
        const o = (y * dw + x) * 3;
        bgR.push(ds[o]);
        bgG.push(ds[o + 1]);
        bgB.push(ds[o + 2]);
      }
    }
    for (let y = 1; y < dh - 1; y += 2) {
      for (const x of [0, dw - 1]) {
        const o = (y * dw + x) * 3;
        bgR.push(ds[o]);
        bgG.push(ds[o + 1]);
        bgB.push(ds[o + 2]);
      }
    }
    const baseR = medianByte(bgR);
    const baseG = medianByte(bgG);
    const baseB = medianByte(bgB);

    const fg = new Uint8Array(dw * dh);
    for (let y = 1; y < dh - 1; y++) {
      for (let x = 1; x < dw - 1; x++) {
        const p = y * dw + x;
        if (hEdge[p] || vEdge[p]) continue;
        const o = p * 3;
        if (deltaC(ds[o], ds[o + 1], ds[o + 2], baseR, baseG, baseB) >= 16) {
          fg[p] = 1;
        }
      }
    }

    const visited = new Uint8Array(dw * dh);
    const queue = new Int32Array(dw * dh);
    const origAreaLimit = width * height * 0.75;

    for (let p = 0; p < dw * dh; p++) {
      if (!fg[p] || visited[p]) continue;
      let head = 0;
      let tail = 0;
      queue[tail++] = p;
      visited[p] = 1;

      let minBx = dw;
      let maxBx = 0;
      let minBy = dh;
      let maxBy = 0;
      let area = 0;

      while (head < tail) {
        const cur = queue[head++];
        const cy = Math.floor(cur / dw);
        const cx = cur - cy * dw;
        area++;
        if (cx < minBx) minBx = cx;
        if (cx > maxBx) maxBx = cx;
        if (cy < minBy) minBy = cy;
        if (cy > maxBy) maxBy = cy;

        if (cx > 0) {
          const np = cur - 1;
          if (fg[np] && !visited[np]) { visited[np] = 1; queue[tail++] = np; }
        }
        if (cx + 1 < dw) {
          const np = cur + 1;
          if (fg[np] && !visited[np]) { visited[np] = 1; queue[tail++] = np; }
        }
        if (cy > 0) {
          const np = cur - dw;
          if (fg[np] && !visited[np]) { visited[np] = 1; queue[tail++] = np; }
        }
        if (cy + 1 < dh) {
          const np = cur + dw;
          if (fg[np] && !visited[np]) { visited[np] = 1; queue[tail++] = np; }
        }
      }

      const dBoxW = maxBx - minBx + 1;
      const dBoxH = maxBy - minBy + 1;
      if (dBoxW < 6 || dBoxH < 5) continue;
      if (area / (dBoxW * dBoxH) < 0.50) continue;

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
      hSegments.push({ y: y0, x0, x1 }, { y: y1, x0, x1 });
      vSegments.push({ x: x0, y0, y1 }, { x: x1, y0, y1 });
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
