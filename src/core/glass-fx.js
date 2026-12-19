/**
 * @fileoverview Lazy Interactive Optical Effects (bundled inside dist/study.js, 0 B in core.js).
 * - Whole-app dense multi-depth Celestial Starfield backdrop (#vanir-starfield)
 * - Viscous FLIP Liquid Glass flowing glider for every .seg control (zero extra DOM child nodes)
 * - Chromium desktop G2-squircle bevel Snell refraction SVG filter (flat interior -> 0px text warp)
 * - Critically damped spring pointer-caustic highlight tracking single hovered element only
 */
import { applyOpticalTokens, hexToRgb } from './glass-optics.js';

export function supportsSvgBackdropRefraction() {
  try {
    const win = globalThis;
    if (!win.CSS?.supports || !win.document) return false;
    if (Number(win.innerWidth || 0) <= 899) return false;
    if (win.matchMedia?.('(pointer: coarse)').matches) return false;
    if (!/Chrome|Chromium|Edg/i.test(String(win.navigator?.userAgent || ''))) return false;
    return win.CSS.supports('backdrop-filter', 'url(#vanir-snell-pill)');
  } catch {
    return false;
  }
}

let snellBuiltScale = -1;
function squircleHeight(x, y, halfW, halfH, r, bevelPx) {
  const ax = Math.abs(x) - (halfW - r);
  const ay = Math.abs(y) - (halfH - r);
  const gx = Math.max(0, ax);
  const gy = Math.max(0, ay);
  const core = (gx > 0 && gy > 0) ? Math.pow(gx * gx * gx * gx + gy * gy * gy * gy, 0.25) : Math.max(ax, ay);
  const depth = r - core;
  if (depth >= bevelPx) return 1;
  if (depth <= 0) return 0;
  const u = depth / bevelPx;
  const omu = 1 - u;
  return Math.pow(Math.max(0, 1 - omu * omu * omu * omu), 0.25);
}

function buildSnellMapDataUrl(w, h, r, bevelPx) {
  const doc = globalThis.document;
  if (!doc?.createElement) return '';
  const canvas = doc.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext?.('2d');
  if (!ctx) return '';
  const img = ctx.createImageData(w, h);
  const data = img.data;
  const hw = w * 0.5;
  const hh = h * 0.5;
  const eps = 0.75;
  const gain = 2.4 / bevelPx;
  const eta = 1 / 1.52;
  for (let py = 0; py < h; py++) {
    for (let px = 0; px < w; px++) {
      const x = px + 0.5 - hw;
      const y = py + 0.5 - hh;
      const gx = (squircleHeight(x + eps, y, hw, hh, r, bevelPx) - squircleHeight(x - eps, y, hw, hh, r, bevelPx)) * gain;
      const gy = (squircleHeight(x, y + eps, hw, hh, r, bevelPx) - squircleHeight(x, y - eps, hw, hh, r, bevelPx)) * gain;
      const invL = 1 / Math.sqrt(1 + gx * gx + gy * gy);
      const nx = -gx * invL;
      const ny = -gy * invL;
      const nz = invL;
      const k = Math.max(0, 1 - eta * eta * (1 - nz * nz));
      const c = eta * nz - Math.sqrt(k);
      const tz = Math.max(0.22, Math.abs(c * nz - eta));
      const dx = Math.max(-1, Math.min(1, ((c * nx) / tz) * 0.9));
      const dy = Math.max(-1, Math.min(1, ((c * ny) / tz) * 0.9));
      const o = (py * w + px) * 4;
      data[o] = Math.round(128 + dx * 127);
      data[o + 1] = Math.round(128 + dy * 127);
      data[o + 2] = 128;
      data[o + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  try { return canvas.toDataURL('image/png'); } catch { return ''; }
}

export function ensureSquircleSnellFilter(scale = 9) {
  const doc = globalThis.document;
  if (!doc?.createElementNS || !doc.body || snellBuiltScale === scale) return;
  const href = buildSnellMapDataUrl(180, 52, 20, 12);
  if (!href) return;
  snellBuiltScale = scale;
  const NS = 'http://www.w3.org/2000/svg';
  let svg = doc.getElementById('vanir-snell-svg');
  if (!svg) {
    svg = doc.createElementNS(NS, 'svg');
    svg.setAttribute('id', 'vanir-snell-svg');
    svg.setAttribute('aria-hidden', 'true');
    svg.style.cssText = 'position:fixed;width:0;height:0;pointer-events:none;overflow:hidden;';
    doc.body.appendChild(svg);
  }
  while (svg.firstChild) svg.removeChild(svg.firstChild);
  const defs = doc.createElementNS(NS, 'defs');
  const filter = doc.createElementNS(NS, 'filter');
  filter.setAttribute('id', 'vanir-snell-pill');
  filter.setAttribute('x', '0%');
  filter.setAttribute('y', '0%');
  filter.setAttribute('width', '100%');
  filter.setAttribute('height', '100%');
  const feImg = doc.createElementNS(NS, 'feImage');
  feImg.setAttribute('href', href);
  feImg.setAttribute('result', 'snellMap');
  feImg.setAttribute('preserveAspectRatio', 'none');
  const feDisp = doc.createElementNS(NS, 'feDisplacementMap');
  feDisp.setAttribute('in', 'SourceGraphic');
  feDisp.setAttribute('in2', 'snellMap');
  feDisp.setAttribute('scale', String(scale));
  feDisp.setAttribute('xChannelSelector', 'R');
  feDisp.setAttribute('yChannelSelector', 'G');
  filter.appendChild(feImg);
  filter.appendChild(feDisp);
  defs.appendChild(filter);
  svg.appendChild(defs);
}

export function syncSnell(scale, tier) {
  const root = globalThis.document?.documentElement;
  if (!root) return;
  if (tier === 'full' && scale > 0 && supportsSvgBackdropRefraction()) {
    ensureSquircleSnellFilter(scale);
    root.setAttribute('data-lg-refract', '1');
  } else {
    root.removeAttribute('data-lg-refract');
  }
}

/* ------------------------------------------------------------------------ */
/* Whole-App Dense Multi-Depth Celestial Starfield Backdrop                 */
/* ------------------------------------------------------------------------ */
let starCanvas = null;
let starPlate = null;
let starBeacons = [];
let starSig = '';
let starTwinkleTimer = 0;
let starResizeBound = false;

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function drawStarCross(ctx, x, y, arm, col, alpha) {
  ctx.save();
  ctx.strokeStyle = col;
  ctx.globalAlpha = alpha;
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(x - arm, y);
  ctx.lineTo(x + arm, y);
  ctx.moveTo(x, y - arm);
  ctx.lineTo(x, y + arm);
  ctx.stroke();
  ctx.restore();
}

export function syncStarfield() {
  const doc = globalThis.document;
  if (!doc?.body || !doc.createElement) return;
  const root = doc.documentElement;
  if (root?.getAttribute?.('data-window-mode') === 'capture') return;
  const modePref = root?.getAttribute?.('data-starfield') || 'dense';
  const theme = root?.getAttribute?.('data-theme') || 'light';
  const flux = root?.getAttribute?.('data-flux') === '1';

  if (modePref === 'off' || flux) {
    if (starCanvas) starCanvas.style.display = 'none';
    if (starTwinkleTimer) { clearInterval(starTwinkleTimer); starTwinkleTimer = 0; }
    return;
  }

  if (!starCanvas) {
    starCanvas = doc.getElementById('vanir-starfield');
    if (!starCanvas) {
      starCanvas = doc.createElement('canvas');
      starCanvas.id = 'vanir-starfield';
      starCanvas.className = 'vanir-starfield';
      starCanvas.setAttribute('aria-hidden', 'true');
      doc.body.insertBefore(starCanvas, doc.body.firstChild);
    }
  }
  starCanvas.style.display = 'block';

  const w = Math.max(320, Number(globalThis.innerWidth || doc.documentElement?.clientWidth || 1280));
  const h = Math.max(320, Number(globalThis.innerHeight || doc.documentElement?.clientHeight || 800));
  const dpr = Math.min(2, Math.max(1, Number(globalThis.devicePixelRatio || 1)));
  const accentHex = root?.style?.getPropertyValue?.('--accent')?.trim?.() || '#b4b6fd';
  const accent2Hex = root?.style?.getPropertyValue?.('--accent-2')?.trim?.() || '#d0acff';
  const nextSig = `${w}x${h}@${dpr}:${modePref}:${theme}:${accentHex}:${accent2Hex}`;

  if (starSig !== nextSig) {
    starSig = nextSig;
    const pw = Math.round(w * dpr);
    const ph = Math.round(h * dpr);
    starCanvas.width = pw;
    starCanvas.height = ph;
    if (!starPlate) starPlate = doc.createElement('canvas');
    starPlate.width = pw;
    starPlate.height = ph;
    const pctx = starPlate.getContext?.('2d');
    if (!pctx) return;
    pctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    pctx.clearRect(0, 0, w, h);

    const isLight = theme === 'light';
    const ac1 = hexToRgb(accentHex);
    const ac2 = hexToRgb(accent2Hex);
    const rand = mulberry32(0x56414e49);

    // Subtle diagonal Milky Way cosmic dust & nebula band across the viewport
    const neb = pctx.createLinearGradient(w * 0.06, h * 0.92, w * 0.94, h * 0.08);
    if (isLight) {
      neb.addColorStop(0, `rgba(${ac1.r},${ac1.g},${ac1.b},0.055)`);
      neb.addColorStop(0.5, `rgba(${ac2.r},${ac2.g},${ac2.b},0.085)`);
      neb.addColorStop(1, `rgba(${ac1.r},${ac1.g},${ac1.b},0.035)`);
    } else {
      neb.addColorStop(0, `rgba(${ac1.r},${ac1.g},${ac1.b},0.05)`);
      neb.addColorStop(0.35, `rgba(${ac2.r},${ac2.g},${ac2.b},0.10)`);
      neb.addColorStop(0.68, 'rgba(148, 178, 255, 0.08)');
      neb.addColorStop(1, `rgba(${ac1.r},${ac1.g},${ac1.b},0.04)`);
    }
    pctx.fillStyle = neb;
    pctx.fillRect(0, 0, w, h);

    const SPECTRA = isLight
      ? ['rgba(72,88,158,', 'rgba(92,84,186,', 'rgba(56,104,172,']
      : [
          'rgba(224,235,255,', // O/B blue-white
          'rgba(246,248,255,', // A/F pure starlight
          'rgba(186,210,255,', // Rigel ice-blue
          'rgba(255,236,204,', // G/K warm ivory-gold
          'rgba(210,196,255,', // Andromeda violet-white
          `rgba(${Math.min(255, ac1.r + 110)},${Math.min(255, ac1.g + 115)},255,`
        ];

    const areaScale = Math.min(1.65, Math.max(0.65, (w * h) / (1280 * 800)));
    const baseCount = modePref === 'dense' ? Math.round(1720 * areaScale) : Math.round(680 * areaScale);
    starBeacons = [];

    for (let i = 0; i < baseCount; i++) {
      let rx = rand();
      let ry = rand();
      // Concentrate ~36% of stars along the Milky Way diagonal galactic plane
      if (i % 3 === 0) {
        const t = rand();
        const spread = (rand() + rand() - 1) * 0.24;
        rx = Math.min(0.999, Math.max(0.001, t + spread * 0.48));
        ry = Math.min(0.999, Math.max(0.001, (1 - t * 0.82) + spread));
      }
      const x = rx * w;
      const y = ry * h;
      const magRoll = rand();
      const colPrefix = SPECTRA[Math.floor(rand() * SPECTRA.length)];

      if (magRoll > 0.986 && !isLight) {
        // Magnitude-1 beacon stars with soft Airy corona + JWST diffraction cross
        const r = 1.35 + rand() * 0.95;
        const alpha = 0.72 + rand() * 0.26;
        starBeacons.push({ x, y, r, colPrefix, phase: rand() * Math.PI * 2, speed: 0.7 + rand() * 1.3 });
        const glow = pctx.createRadialGradient(x, y, 0, x, y, r * 6.2);
        glow.addColorStop(0, `${colPrefix}${(alpha * 0.55).toFixed(3)})`);
        glow.addColorStop(0.4, `${colPrefix}${(alpha * 0.16).toFixed(3)})`);
        glow.addColorStop(1, `${colPrefix}0)`);
        pctx.fillStyle = glow;
        pctx.beginPath();
        pctx.arc(x, y, r * 6.2, 0, Math.PI * 2);
        pctx.fill();
        drawStarCross(pctx, x, y, r * 4.4, `${colPrefix}${(alpha * 0.34).toFixed(3)})`, 1);
        pctx.fillStyle = '#ffffff';
        pctx.beginPath();
        pctx.arc(x, y, r * 0.85, 0, Math.PI * 2);
        pctx.fill();
      } else if (magRoll > 0.78) {
        // Mid-bright crisp stars + subtle halo
        const r = 0.85 + rand() * 0.72;
        const alpha = isLight ? (0.18 + rand() * 0.18) : (0.42 + rand() * 0.46);
        if (!isLight && r > 1.2) {
          pctx.fillStyle = `${colPrefix}${(alpha * 0.18).toFixed(3)})`;
          pctx.beginPath();
          pctx.arc(x, y, r * 2.5, 0, Math.PI * 2);
          pctx.fill();
        }
        pctx.fillStyle = `${colPrefix}${alpha.toFixed(3)})`;
        pctx.beginPath();
        pctx.arc(x, y, r, 0, Math.PI * 2);
        pctx.fill();
      } else {
        // Dense deep-field pinpoint star dust
        const sz = 0.55 + rand() * 0.68;
        const alpha = isLight ? (0.09 + rand() * 0.12) : (0.16 + rand() * 0.38);
        pctx.fillStyle = `${colPrefix}${alpha.toFixed(3)})`;
        pctx.fillRect(x, y, sz, sz);
      }
    }
  }

  const paintFrame = (tSec) => {
    if (!starCanvas || !starPlate) return;
    const ctx = starCanvas.getContext?.('2d');
    if (!ctx) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, starCanvas.width, starCanvas.height);
    ctx.drawImage(starPlate, 0, 0);
    if (tSec > 0 && starBeacons.length) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      for (let i = 0; i < starBeacons.length; i++) {
        const b = starBeacons[i];
        const pulse = 0.5 + 0.5 * Math.sin(tSec * b.speed + b.phase);
        ctx.fillStyle = `${b.colPrefix}${(0.12 + pulse * 0.34).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r * (1.8 + pulse * 1.4), 0, Math.PI * 2);
        ctx.fill();
      }
    }
  };
  paintFrame(0);

  const reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  if (starTwinkleTimer) { clearInterval(starTwinkleTimer); starTwinkleTimer = 0; }
  if (!reduced && theme !== 'light' && starBeacons.length && typeof globalThis.setInterval === 'function') {
    starTwinkleTimer = globalThis.setInterval(() => {
      if (doc.hidden || doc.body?.getAttribute?.('data-notes-mode') === 'galaxy') return;
      paintFrame((typeof performance !== 'undefined' ? performance.now() : Date.now()) * 0.0018);
    }, 110);
  }

  if (!starResizeBound && typeof globalThis.addEventListener === 'function') {
    starResizeBound = true;
    let rTimer = 0;
    globalThis.addEventListener('resize', () => {
      if (rTimer) clearTimeout(rTimer);
      rTimer = setTimeout(() => syncStarfield(), 120);
    }, { passive: true });
  }
}

/* ------------------------------------------------------------------------ */
/* Viscous FLIP Liquid Glass Droplet Glider (.seg::before + .vanir-tabs)     */
/* ------------------------------------------------------------------------ */
let segFlowBound = false;
const pendingFlipByKey = new Map();
const SEG_SEL = '.seg, .vanir-tabs';
const BTN_SEL = '.seg__btn, .vanir-tabs__btn';
const ACTIVE_SEL = '.seg__btn.is-active, .vanir-tabs__btn.is-active';
const segTimers = new WeakMap();
const segObserved = new WeakSet();
let segResizeObs = null;

function prefersReducedMotion() {
  try { return Boolean(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches); } catch { return false; }
}

function clearSegTimers(seg) {
  const list = segTimers.get(seg);
  if (!list) return;
  for (const id of list) clearTimeout(id);
  segTimers.delete(seg);
}

function queueSegTimer(seg, fn, ms) {
  const list = segTimers.get(seg) || [];
  list.push(setTimeout(fn, ms));
  segTimers.set(seg, list);
}

function segTrackKey(seg) {
  if (!seg?.getAttribute) return '';
  const tid = seg.getAttribute('data-testid');
  if (tid) return `tid:${tid}`;
  const labels = Array.from(seg.children || []).map((c) => (c.textContent || '').trim().slice(0, 14)).join('|');
  return labels ? `lbl:${labels}` : '';
}

function findActiveBtn(seg) {
  for (const c of Array.from(seg?.children || [])) {
    if (c.matches?.(ACTIVE_SEL)) return c;
  }
  return seg?.querySelector?.(ACTIVE_SEL) || null;
}

const r10 = (v) => Math.round(v * 10) / 10;

function measureBtnInSeg(seg, btn) {
  if (!seg || !btn) return null;
  const sr = seg.getBoundingClientRect?.();
  const br = btn.getBoundingClientRect?.();
  if (sr && br && sr.width > 0 && br.width > 0) {
    // ::before is absolutely placed in the padding box and scrolls with overflow content
    return {
      x: r10(br.left - sr.left - (Number(seg.clientLeft) || 0) + (Number(seg.scrollLeft) || 0)),
      y: r10(br.top - sr.top - (Number(seg.clientTop) || 0) + (Number(seg.scrollTop) || 0)),
      w: r10(br.width),
      h: r10(br.height)
    };
  }
  return null;
}

// Read the in-flight droplet geometry so rapid re-clicks retarget seamlessly (no snap-back jump)
function readLiveGlider(seg) {
  try {
    const cs = globalThis.getComputedStyle?.(seg, '::before');
    const m = /matrix(3d)?\(([^)]+)\)/.exec(String(cs?.transform || ''));
    const w = parseFloat(cs?.width);
    if (!m || !(w > 0)) return null;
    const p = m[2].split(',').map(Number);
    const is3d = Boolean(m[1]);
    const sx = p[0], sy = is3d ? p[5] : p[3];
    const tx = is3d ? p[12] : p[4], ty = is3d ? p[13] : p[5];
    const [ox, oy] = String(cs.transformOrigin || '0 0').split(' ').map((v) => parseFloat(v) || 0);
    const h = parseFloat(cs.height);
    const box = { x: r10(tx - ox * (1 - sx)), y: r10(ty - oy * (1 - sy)), w: r10(w), h: r10(h > 0 ? h : 36) };
    return [box.x, box.y, box.w].every(Number.isFinite) ? box : null;
  } catch {
    return null;
  }
}

function setGliderScale(seg, sx, sy) {
  seg.style?.setProperty?.('--seg-gsx', String(+sx.toFixed(4)));
  seg.style?.setProperty?.('--seg-gsy', String(+sy.toFixed(4)));
}

function setGlider(seg, b, sx = 1, sy = 1, ox = '50%', oy = '50%') {
  const s = seg.style;
  s.setProperty('--seg-gx', `${b.x}px`);
  s.setProperty('--seg-gy', `${b.y}px`);
  s.setProperty('--seg-gw', `${b.w}px`);
  s.setProperty('--seg-gh', `${b.h}px`);
  s.setProperty('--seg-gox', ox);
  s.setProperty('--seg-goy', oy);
  setGliderScale(seg, sx, sy);
}

function observeSegResize(seg) {
  if (segObserved.has(seg) || typeof globalThis.ResizeObserver !== 'function') return;
  if (!segResizeObs) {
    segResizeObs = new globalThis.ResizeObserver((entries) => {
      for (const en of Array.from(entries || [])) {
        const s = en.target;
        // Wrapped / dynamically resized tracks re-seat instantly; never fight an in-flight flow
        if (s && s.isConnected !== false && s.getAttribute?.('data-seg-flowing') !== '1') placeSegGlider(s, null, true);
      }
    });
  }
  segObserved.add(seg);
  try { segResizeObs.observe(seg); } catch (_) {}
}

function placeSegGlider(seg, prevBox, snap) {
  if (!seg?.style?.setProperty || !seg.querySelector) return false;
  const active = findActiveBtn(seg);
  if (!active) {
    clearSegTimers(seg);
    seg.removeAttribute('data-seg-ready');
    seg.removeAttribute('data-seg-flowing');
    return false;
  }
  const box = measureBtnInSeg(seg, active);
  if (!box) return false;
  observeSegResize(seg);

  const wasReady = seg.getAttribute('data-seg-ready') === '1';
  const flowing = seg.getAttribute('data-seg-flowing') === '1';
  const curX = parseFloat(seg.style.getPropertyValue('--seg-gx') || 'NaN');
  const curY = parseFloat(seg.style.getPropertyValue('--seg-gy') || 'NaN');
  const curW = parseFloat(seg.style.getPropertyValue('--seg-gw') || 'NaN');
  // Already flowing toward this exact target (e.g. unrelated DOM mutation mid-flight): leave choreography intact
  if (!prevBox && !snap && wasReady && flowing && Math.abs(curX - box.x) <= 1.5 && Math.abs(curY - box.y) <= 1.5 && Math.abs(curW - box.w) <= 1.5) return true;
  const fromBox = prevBox
    || (wasReady && flowing ? readLiveGlider(seg) : null)
    || (wasReady && Number.isFinite(curX) && Number.isFinite(curW) ? { x: curX, y: Number.isFinite(curY) ? curY : box.y, w: curW, h: box.h } : null);

  const dx = fromBox ? box.x - fromBox.x : 0;
  const dy = fromBox ? box.y - fromBox.y : 0;
  const moved = Boolean(fromBox) && (Math.abs(dx) > 1.5 || Math.abs(dy) > 1.5 || Math.abs(fromBox.w - box.w) > 1.5);

  // Rapid clicks: drop every stale stretch/settle/flowing timer before choreographing again
  clearSegTimers(seg);

  if (!moved || snap || prefersReducedMotion()) {
    const needSnap = snap || !wasReady || prefersReducedMotion();
    if (needSnap) seg.setAttribute('data-seg-snap', '1');
    seg.setAttribute('data-seg-ready', '1');
    seg.removeAttribute('data-seg-flowing');
    setGlider(seg, box);
    if (needSnap) {
      void seg.offsetWidth;
      seg.removeAttribute('data-seg-snap');
    }
    return true;
  }

  // Directional viscous droplet: leading-edge origin, stretch along travel, thin across (volume-preserving)
  const horiz = Math.abs(dx) >= Math.abs(dy);
  const dist = horiz ? Math.abs(dx) : Math.abs(dy);
  const span = Math.max(24, horiz ? box.w : box.h);
  const k = Math.min(0.12, Math.max(0.03, dist / (span * 7)));
  const ox = horiz ? (dx > 0 ? '100%' : '0%') : '50%';
  const oy = horiz ? '50%' : (dy > 0 ? '100%' : '0%');
  const along = (a, b) => (horiz ? [a, b] : [b, a]);

  seg.setAttribute('data-seg-snap', '1');
  seg.setAttribute('data-seg-ready', '1');
  setGlider(seg, { x: fromBox.x, y: fromBox.y, w: fromBox.w, h: fromBox.h || box.h }, 1, 1, ox, oy);
  // Force style flush so the browser commits the starting FLIP frame
  void seg.offsetWidth;
  seg.removeAttribute('data-seg-snap');
  seg.setAttribute('data-seg-flowing', '1');
  const [s1x, s1y] = along(1 + k, 1 - k * 0.45);
  setGlider(seg, box, s1x, s1y, ox, oy);
  // Surface-tension settle: brief squash against the destination, then rest
  queueSegTimer(seg, () => {
    const [s2x, s2y] = along(1 - k * 0.32, 1 + k * 0.22);
    setGliderScale(seg, s2x, s2y);
  }, 150);
  queueSegTimer(seg, () => setGliderScale(seg, 1, 1), 290);
  queueSegTimer(seg, () => {
    seg.removeAttribute?.('data-seg-flowing');
    segTimers.delete(seg);
  }, 470);
  return true;
}

export function syncSegGlider(seg, prevBox = null) {
  return placeSegGlider(seg, prevBox, false);
}

function syncAllSegs(snap) {
  const doc = globalThis.document;
  if (!doc?.querySelectorAll) return;
  const now = Date.now();
  for (const [k, entry] of pendingFlipByKey.entries()) {
    if (now - entry.ts > 600) pendingFlipByKey.delete(k);
  }
  for (const seg of Array.from(doc.querySelectorAll(SEG_SEL))) {
    const key = segTrackKey(seg);
    let prev = null;
    if (key && pendingFlipByKey.has(key)) {
      prev = pendingFlipByKey.get(key).box;
      pendingFlipByKey.delete(key);
    }
    placeSegGlider(seg, prev, snap && !prev);
  }
}

export function syncAllSegGliders() {
  syncAllSegs(false);
}

export function initLiquidSegFlow() {
  if (segFlowBound || typeof globalThis.addEventListener !== 'function') return;
  const doc = globalThis.document;
  if (!doc?.addEventListener) return;
  segFlowBound = true;

  const captureBeforeChange = (ev) => {
    const btn = ev.target?.closest?.(BTN_SEL);
    if (!btn) return;
    const seg = btn.closest?.(SEG_SEL);
    if (!seg) return;
    const curActive = findActiveBtn(seg);
    if (!curActive || curActive === btn) return;
    const live = seg.getAttribute?.('data-seg-flowing') === '1' ? readLiveGlider(seg) : null;
    const box = live || measureBtnInSeg(seg, curActive);
    if (!box) return;
    const key = segTrackKey(seg);
    if (key) pendingFlipByKey.set(key, { box, ts: Date.now() });
    seg.__prevGliderBox = box;
  };

  doc.addEventListener('pointerdown', captureBeforeChange, { capture: true, passive: true });
  doc.addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter' || ev.key === ' ') captureBeforeChange(ev);
  }, { capture: true });

  doc.addEventListener('click', (ev) => {
    const btn = ev.target?.closest?.(BTN_SEL);
    if (!btn) return;
    const seg = btn.closest?.(SEG_SEL);
    const prev = seg?.__prevGliderBox || null;
    if (seg) delete seg.__prevGliderBox;
    const run = () => {
      if (seg && doc.contains(seg)) {
        const key = segTrackKey(seg);
        if (key) pendingFlipByKey.delete(key);
        placeSegGlider(seg, prev, false);
      } else {
        syncAllSegs(false);
      }
    };
    if (typeof globalThis.requestAnimationFrame === 'function') {
      globalThis.requestAnimationFrame(run);
    } else {
      setTimeout(run, 0);
    }
  });

  if (typeof globalThis.MutationObserver === 'function' && doc.body) {
    let raf = 0;
    const mo = new globalThis.MutationObserver(() => {
      if (raf) return;
      raf = typeof globalThis.requestAnimationFrame === 'function'
        ? globalThis.requestAnimationFrame(() => { raf = 0; syncAllSegs(false); })
        : (setTimeout(() => { raf = 0; syncAllSegs(false); }, 16), 1);
    });
    mo.observe(doc.body, { childList: true, subtree: true });
  }

  let resizeRaf = 0;
  globalThis.addEventListener('resize', () => {
    if (resizeRaf || typeof globalThis.requestAnimationFrame !== 'function') return;
    resizeRaf = globalThis.requestAnimationFrame(() => { resizeRaf = 0; syncAllSegs(true); });
  }, { passive: true });

  syncAllSegs(true);
}

let causticsBound = false;
export function initGlassPointerCaustics() {
  if (causticsBound || typeof globalThis.addEventListener !== 'function') return;
  const win = globalThis;
  if (win.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  if (win.matchMedia?.('(pointer: coarse)').matches) return;
  causticsBound = true;

  let active = null;
  let tx = 20, ty = 12, cx = 20, cy = 12, vx = 0, vy = 0;
  let rafId = 0;
  const SEL = '.card, .home-widget-card, .editorial-cover, .kpi-tile, .note-card, .studio-card, .taskrow, .tasks-kpi-tile, .tasks-ring-card, .tasks-glass-card, .kanban-col, .topbar, .sidebar, .focusdock';

  const step = () => {
    if (!active) { rafId = 0; return; }
    vx = (vx + (tx - cx) * 0.22) * 0.72;
    vy = (vy + (ty - cy) * 0.22) * 0.72;
    cx += vx;
    cy += vy;
    active.style?.setProperty?.('--mx', `${cx.toFixed(1)}%`);
    active.style?.setProperty?.('--my', `${cy.toFixed(1)}%`);
    if (Math.abs(tx - cx) > 0.2 || Math.abs(ty - cy) > 0.2 || Math.abs(vx) > 0.05 || Math.abs(vy) > 0.05) {
      rafId = win.requestAnimationFrame(step);
    } else {
      rafId = 0;
    }
  };

  win.document?.addEventListener?.('pointermove', (ev) => {
    const target = ev.target?.closest?.(SEL);
    if (!target) { active = null; return; }
    const rect = target.getBoundingClientRect?.();
    if (!rect || rect.width <= 0 || rect.height <= 0) return;
    active = target;
    tx = Math.max(0, Math.min(100, ((ev.clientX - rect.left) / rect.width) * 100));
    ty = Math.max(0, Math.min(100, ((ev.clientY - rect.top) / rect.height) * 100));
    if (!rafId && typeof win.requestAnimationFrame === 'function') {
      rafId = win.requestAnimationFrame(step);
    }
  }, { passive: true });
}

export function initGlassFx() {
  globalThis.__VANIR_GLASS_FX__ = {
    syncSnell,
    supportsSvgBackdropRefraction,
    applyOpticalTokens,
    syncStarfield,
    syncSegGlider,
    syncAllSegGliders
  };
  initGlassPointerCaustics();
  initLiquidSegFlow();
  const root = globalThis.document?.documentElement;
  if (root) {
    const mode = root.getAttribute('data-oled') === '1'
      ? 'oled'
      : (root.getAttribute('data-midnight') === '1' ? 'midnight' : (root.getAttribute('data-theme') || 'light'));
    const accentHex = root.style?.getPropertyValue?.('--accent')?.trim?.() || '#b4b6fd';
    const accent2Hex = root.style?.getPropertyValue?.('--accent-2')?.trim?.() || '#d0acff';
    const presetId = root.getAttribute('data-glass-preset') || 'clear';
    const glassPref = root.getAttribute('data-glass-pref') || 'auto';
    const glowPref = root.getAttribute('data-ambient-glow') || 'balanced';
    const glowScale = glowPref === 'minimal' ? 0.35 : (glowPref === 'balanced' ? 0.85 : 1.22);
    applyOpticalTokens({ mode, accentHex, accent2Hex, presetId, glassPref, glowScale });
  }
  syncStarfield();
}
