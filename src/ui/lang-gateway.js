/**
 * @fileoverview Pre-Onboarding Bilingual Language Selection Gateway (Step 0).
 * - Hover/focus Chinese: Full-viewport low-FPS (~6.7 FPS / 150ms) pixel CGI Dragon
 *   sweeping all the way across the UI frame to the far border.
 * - Hover/choose English: Pixel London Tower (Big Ben) + waving Pixel English Flag
 *   with subtle pixel-dithered translucent outer border (ZERO backdrop-filter blur).
 * - Zero glossy Unicode emojis, zero HTML string sinks, clean timer teardown.
 */
import { el } from './dom.js';
import { setLang } from '../core/i18n.js';
import { getStore } from '../core/env.js';
import { createPixelIcon } from './pixel-icons.js';

const DRAGON_TICK_MS = 150; // ~6.7 FPS stepped pixel CGI feel
const EN_TICK_MS = 170;

const gwState = {
  open: false,
  cardEl: null,
  dragonCanvas: null,
  dragonTimerId: 0,
  dragonRunning: false,
  dragonX: -48,
  dragonTick: 0,
  enStageEl: null,
  enCanvas: null,
  enTimerId: 0,
  enPreviewRunning: false,
  choosingEn: false,
  enTick: 0,
  confirmTimerId: 0
};

function px(ctx, x, y, w, h, c) {
  ctx.fillStyle = c;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function drawXiangyun(ctx, x, y, scale, flip = 1) {
  const s = Math.max(1, scale);
  const c1 = 'rgba(255, 244, 214, 0.52)';
  const c2 = 'rgba(246, 196, 69, 0.42)';
  px(ctx, x - 7 * s * flip, y, 14 * s, 2 * s, c1);
  px(ctx, x - 5 * s * flip, y - 2 * s, 9 * s, 2 * s, c1);
  px(ctx, x - 2 * s * flip, y - 4 * s, 5 * s, 2 * s, c2);
  px(ctx, x + 4 * s * flip, y - 3 * s, 3 * s, 3 * s, c1);
  px(ctx, x - 8 * s * flip, y - 1 * s, 3 * s, 2 * s, c2);
}

function drawLimb(ctx, sx, sy, front, phase, stride) {
  const swing = Math.round(Math.sin(phase) * (front ? 4 : 3));
  const lift = Math.round(Math.cos(phase) * 2);
  const kx = sx + (front ? 3 : -3) + swing;
  const ky = sy + 6 + lift;
  const fx = kx + (front ? 5 : 2);
  const fy = ky + 5;
  const ink = '#26070d';
  const red = '#b91c1c';
  const hi = '#f25c3b';
  const gold = '#f6c445';
  const ivory = '#fff7d6';

  // Upper haunch -> knee
  px(ctx, sx - 2, sy + 1, 5, 5, ink);
  px(ctx, sx - 1, sy + 2, 3, 3, red);
  px(ctx, sx, sy + 2, 2, 2, hi);
  // Forearm -> claw wrist
  px(ctx, Math.min(sx, kx) - 1, Math.min(sy + 4, ky), Math.abs(kx - sx) + 4, 4, ink);
  px(ctx, Math.min(sx, kx), Math.min(sy + 4, ky) + 1, Math.abs(kx - sx) + 2, 2, red);
  px(ctx, kx - 1, ky, Math.abs(fx - kx) + 3, fy - ky + 2, ink);
  px(ctx, kx, ky + 1, Math.abs(fx - kx) + 1, fy - ky, gold);
  // 4 splayed ivory claws
  const dir = stride >= 0 ? 1 : -1;
  px(ctx, fx - 1, fy, 5, 2, gold);
  px(ctx, fx + 3 * dir, fy - 1, 2, 1, ivory);
  px(ctx, fx + 4 * dir, fy + 1, 2, 1, ivory);
  px(ctx, fx + 2 * dir, fy + 2, 2, 1, ivory);
  px(ctx, fx - 2 * dir, fy + 2, 2, 1, ivory);
}

export function drawChineseDragonFrame(canvas) {
  const ctx = canvas.getContext?.('2d');
  if (!ctx) return;
  ctx.imageSmoothingEnabled = false;
  const W = canvas.width || 480;
  const H = canvas.height || 220;
  ctx.clearRect(0, 0, W, H);

  const t = gwState.dragonTick;
  const hx = gwState.dragonX;
  const waveY = (phaseOffset) => 108
    + Math.sin(t * 0.44 - phaseOffset) * 20
    + Math.sin(t * 0.22 - phaseOffset * 0.5) * 6;
  const headY = Math.round(waveY(0));

  // Layered scrolled Xiangyun auspicious clouds drifting behind & under dragon
  for (let c = 0; c < 5; c++) {
    const cx = Math.round(hx - 18 - c * 38);
    const cy = Math.round(waveY(c * 0.72) + (c % 2 === 0 ? -24 : 24));
    if (cx > -24 && cx < W + 24) drawXiangyun(ctx, cx, cy, c % 2 === 0 ? 2 : 1, c % 2 === 0 ? 1 : -1);
  }

  // Sweeping serpentine 34-segment body with dual-harmonic coil, tapered tail & flame plume
  const segCount = 34;
  for (let i = segCount; i >= 1; i--) {
    const phase = i * 0.24;
    const sx = Math.round(hx - i * 4.4);
    const sy = Math.round(waveY(phase));
    const syPrev = Math.round(waveY(Math.max(0, (i - 1) * 0.24)));
    const slope = syPrev - sy;
    if (sx < -24 || sx > W + 24) continue;

    // Taper from muscular neck/torso down to whip tail
    const rad = i > 28 ? 2 : i > 22 ? 4 : i > 14 ? 6 : i > 4 ? 7 : 6;

    // Back-side legs at segments 8 and 20
    if (i === 8 || i === 20) {
      drawLimb(ctx, sx, sy, i === 8, t * 0.65 + (i === 20 ? Math.PI : 0), 1);
    }

    // Fiery 3-ribbon tail plume + floating sparks at tip
    if (i === segCount) {
      for (let f = 1; f <= 11; f++) {
        const fx = sx - f * 2;
        const fy1 = sy + Math.round(Math.sin(t * 0.8 + f * 0.5) * 3) - 3;
        const fy2 = sy + Math.round(Math.cos(t * 0.7 + f * 0.4) * 3) + 2;
        px(ctx, fx, fy1, 3, 2, f < 5 ? '#d62828' : '#f6c445');
        px(ctx, fx - 1, fy2, 3, 2, f < 6 ? '#f25c3b' : '#fff1a8');
      }
      px(ctx, sx - 25, sy + ((t % 2) ? -4 : 3), 2, 2, '#2dd4bf');
      px(ctx, sx - 29, sy + ((t % 2) ? 2 : -2), 2, 2, '#fff1a8');
    }

    // Deep outline ring
    px(ctx, sx - rad - 1, sy - rad - 1, rad * 2 + 2, rad * 2 + 2, '#26070d');
    // Shadowed lower wine flank
    px(ctx, sx - rad, sy - rad, rad * 2, rad * 2, '#7c111b');
    // Imperial vermilion main body + scale banding
    px(ctx, sx - rad, sy - rad, rad * 2, Math.max(2, rad * 2 - 2), i % 2 === 0 ? '#d62828' : '#b91c1c');
    // Cinnabar upper-crest highlight
    px(ctx, sx - rad + 1, sy - rad, Math.max(2, rad * 2 - 2), Math.max(1, Math.floor(rad * 0.7)), '#f25c3b');
    // Segmented pale-gold belly plates along underside (rotated gently with slope)
    const bellyY = sy + Math.max(1, rad - 3);
    px(ctx, sx - rad + 1, bellyY, Math.max(2, rad * 2 - 2), 2, '#f6c445');
    px(ctx, sx - Math.max(1, rad - 2), bellyY + 1, Math.max(2, rad * 2 - 4), 1, '#fff1a8');
    if (i % 3 === 0 && rad >= 4) {
      px(ctx, sx - 1, bellyY, 1, 2, '#b86814'); // ventral plate seam
      px(ctx, sx, sy - 1, 2, 2, '#991b1b'); // scale diamond shadow
    }

    // Scalloped dorsal ridge spines (gold -> jade accent near shoulders)
    if (i % 2 === 1 && i < 31) {
      const spineH = rad >= 6 ? 4 : 3;
      const spineTilt = slope > 1 ? -1 : slope < -1 ? 1 : 0;
      px(ctx, sx - 2, sy - rad - spineH, 3, spineH, '#26070d');
      px(ctx, sx - 1 + spineTilt, sy - rad - spineH + 1, 2, spineH - 1, i <= 7 ? '#2dd4bf' : '#f6c445');
      px(ctx, sx - 1 + spineTilt, sy - rad - spineH + 1, 1, 1, '#fff1a8');
    }

    // Shoulder / hip flame tufts above limbs
    if (i === 7 || i === 19) {
      px(ctx, sx - 4, sy - rad - 3, 5, 2, '#f25c3b');
      px(ctx, sx - 6, sy - rad - 4, 3, 2, '#f6c445');
    }
  }

  // Sculpted Imperial Eastern Dragon Head (facing right, roaring toward Celestial Pearl)
  if (hx > -40 && hx < W + 40) {
    const x0 = Math.round(hx - 6);
    const y0 = Math.round(headY - 12);

    // Swept-back branching golden stag antlers (two forks)
    px(ctx, x0 + 2, y0 - 9, 3, 10, '#26070d');
    px(ctx, x0 + 3, y0 - 8, 2, 9, '#b86814');
    px(ctx, x0 + 3, y0 - 9, 2, 4, '#f6c445');
    px(ctx, x0 - 3, y0 - 11, 7, 2, '#f6c445');
    px(ctx, x0 - 4, y0 - 13, 3, 3, '#fff1a8');
    px(ctx, x0 - 1, y0 - 7, 4, 2, '#f6c445');
    px(ctx, x0 + 7, y0 - 10, 2, 8, '#f6c445');
    px(ctx, x0 + 5, y0 - 12, 3, 2, '#fff1a8');

    // Back cheek mane & jade ear crest
    px(ctx, x0 - 4, y0 - 1, 8, 15, '#26070d');
    px(ctx, x0 - 5, y0 + 1, 4, 4, '#2dd4bf');
    px(ctx, x0 - 6, y0 + 2, 3, 2, '#0f766e');
    px(ctx, x0 - 3, y0, 7, 13, '#d62828');
    px(ctx, x0 - 4, y0 + 6, 4, 6, '#f6c445');
    px(ctx, x0 - 6, y0 + 9, 3, 4, '#f25c3b');

    // Skull outline & crimson upper cranium
    px(ctx, x0 + 2, y0 - 1, 18, 11, '#26070d');
    px(ctx, x0 + 3, y0, 15, 9, '#d62828');
    px(ctx, x0 + 5, y0, 11, 3, '#f25c3b');
    // Fierce golden brow ridge over luminous jade-gold eye
    px(ctx, x0 + 8, y0 + 1, 7, 2, '#f6c445');
    px(ctx, x0 + 9, y0 + 1, 3, 1, '#fff1a8');
    px(ctx, x0 + 10, y0 + 3, 4, 3, '#26070d');
    px(ctx, x0 + 11, y0 + 3, 2, 2, '#2dd4bf');
    px(ctx, x0 + 12, y0 + 3, 1, 1, '#fff7d6');

    // Upturned flared nose ridge & nostrils
    px(ctx, x0 + 17, y0 + 1, 8, 7, '#26070d');
    px(ctx, x0 + 18, y0 + 2, 6, 5, '#f25c3b');
    px(ctx, x0 + 21, y0, 3, 3, '#f6c445');
    px(ctx, x0 + 22, y0 + 2, 2, 1, '#26070d');

    // Open roaring jaw, dark gullet, crimson tongue & razor ivory fangs
    px(ctx, x0 + 10, y0 + 8, 12, 5, '#26070d');
    px(ctx, x0 + 12, y0 + 9, 7, 3, '#7c111b'); // open mouth interior
    px(ctx, x0 + 13, y0 + 10, 5, 2, '#ef4444'); // tongue
    // Upper + lower fangs
    px(ctx, x0 + 16, y0 + 7, 2, 3, '#fff7d6');
    px(ctx, x0 + 21, y0 + 7, 2, 3, '#fff7d6');
    px(ctx, x0 + 17, y0 + 11, 1, 2, '#fff7d6');
    // Lower jawbone + royal gold chin beard
    px(ctx, x0 + 9, y0 + 12, 13, 4, '#26070d');
    px(ctx, x0 + 10, y0 + 13, 11, 2, '#b91c1c');
    px(ctx, x0 + 7, y0 + 14, 7, 3, '#f6c445');
    px(ctx, x0 + 4, y0 + 16, 5, 3, '#fff1a8');

    // Long flowing golden dragon whiskers (sinusoidal pixel arcs)
    for (let w = 0; w < 14; w++) {
      const wx = x0 + 22 + w;
      const wyTop = y0 + 3 + Math.round(Math.sin(t * 0.7 + w * 0.45) * 2.5 - w * 0.25);
      const wyBot = y0 + 11 + Math.round(Math.cos(t * 0.65 + w * 0.4) * 2 + w * 0.2);
      px(ctx, wx, wyTop, 2, 1, w < 5 ? '#f6c445' : '#fff1a8');
      if (w < 11) px(ctx, x0 + 19 - w * 0.3 + w, wyBot, 2, 1, '#f6c445');
    }

    // Floating Flaming Celestial Pearl (火珠) leading the dragon
    const px0 = x0 + 40;
    const py0 = y0 + 5 + Math.round(Math.sin(t * 0.55) * 3);
    px(ctx, px0 - 3, py0 - 3, 9, 9, 'rgba(242, 92, 59, 0.35)');
    px(ctx, px0 - 1, py0 - 1, 5, 5, '#26070d');
    px(ctx, px0, py0, 4, 4, '#f97316');
    px(ctx, px0 + 1, py0 + 1, 2, 2, '#fff7d6');
    px(ctx, px0 + 1, py0 - 4 - (t % 2), 2, 2, '#f6c445');
    px(ctx, px0 - 4, py0 + 1, 2, 1, '#f6c445');
    px(ctx, px0 + 6, py0 + 1, 2, 1, '#2dd4bf');
  }
}

function drawEnglishStageFrame(canvas) {
  const ctx = canvas.getContext?.('2d');
  if (!ctx) return;
  ctx.imageSmoothingEnabled = false;
  const W = 144;
  const H = 68;
  const t = gwState.enTick;

  // Crisp twilight sky backdrop
  ctx.fillStyle = '#18243d';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#233559';
  ctx.fillRect(0, 34, W, 34);

  // Drifting pixel cloud
  const cx = 14 + ((t * 2) % 40);
  ctx.fillStyle = 'rgba(235, 245, 255, 0.72)';
  ctx.fillRect(cx, 12, 16, 4);
  ctx.fillRect(cx + 3, 9, 9, 3);

  // 16-bit Pixel London Tower (Elizabeth Tower / Big Ben) on left-center x=34..54
  const bx = 36;
  // Base & limestone ashlar shaft
  ctx.fillStyle = '#473628';
  ctx.fillRect(bx, 28, 18, 40);
  ctx.fillStyle = '#cbb082';
  ctx.fillRect(bx + 1, 29, 16, 39);
  ctx.fillStyle = '#a88d62';
  for (let sy = 32; sy < 66; sy += 6) {
    ctx.fillRect(bx + 3, sy, 2, 4);
    ctx.fillRect(bx + 8, sy, 2, 4);
    ctx.fillRect(bx + 13, sy, 2, 4);
  }
  // Clock belfry casing & glowing warm golden dial + pixel hands
  ctx.fillStyle = '#785a3c';
  ctx.fillRect(bx - 1, 16, 20, 14);
  ctx.fillStyle = '#d9be8e';
  ctx.fillRect(bx, 17, 18, 12);
  ctx.fillStyle = '#18141c';
  ctx.fillRect(bx + 4, 19, 10, 8);
  ctx.fillStyle = '#fde68a';
  ctx.fillRect(bx + 5, 20, 8, 6);
  ctx.fillStyle = '#18141c';
  ctx.fillRect(bx + 8, 21, 1, 3);
  ctx.fillRect(bx + 9, 23, 2 + (t % 2), 1);
  // Dark slate gothic pyramidal spire + gold pinnacle finial
  ctx.fillStyle = '#1e293b';
  for (let i = 0; i < 12; i++) {
    const hw = Math.max(1, 10 - Math.floor(i * 0.85));
    ctx.fillRect(bx + 9 - hw, 15 - i, hw * 2, 1);
  }
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(bx + 8, 2, 2, 3);

  // Flagpole + waving Pixel English Flag (St George's Cross) at x=76..118, y=18..42
  const fx = 78;
  const fy = 20;
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(fx - 2, fy - 2, 2, 48);
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(fx - 2, fy - 4, 2, 2);

  // Draw waving column strips (white cloth + crisp crimson cross)
  const fw = 36;
  const fh = 22;
  for (let col = 0; col < fw; col++) {
    const waveY = Math.round(Math.sin(t * 0.65 + col * 0.25) * 1.4);
    const sx = fx + col;
    const sy = fy + waveY;
    // White backdrop with subtle shadow crease
    ctx.fillStyle = waveY > 0 ? '#dbe5f0' : '#ffffff';
    ctx.fillRect(sx, sy, 1, fh);
    // Horizontal red bar of St. George's Cross
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(sx, sy + 9, 1, 4);
    // Vertical red bar of St. George's Cross
    if (col >= 16 && col <= 19) {
      ctx.fillRect(sx, sy, 1, fh);
    }
  }

  // Pixel-dithered subtle translucent outer border fade (zero backdrop-filter blur!)
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const dist = Math.min(x, W - 1 - x, y, H - 1 - y);
      if (dist <= 1) {
        ctx.clearRect(x, y, 1, 1);
      } else if (dist <= 4 && (x + y) % 2 === 0) {
        ctx.clearRect(x, y, 1, 1);
      } else if (dist <= 7 && (x % 2 === 0 && y % 2 === 0)) {
        ctx.clearRect(x, y, 1, 1);
      }
    }
  }
}

export function triggerDragonFlight() {
  if (gwState.dragonTimerId) {
    clearInterval(gwState.dragonTimerId);
    gwState.dragonTimerId = 0;
  }
  if (!gwState.dragonCanvas || !gwState.dragonCanvas.isConnected) {
    const cv = el('canvas', {
      className: 'lang-dragon-canvas',
      width: 480,
      height: 220,
      'data-testid': 'lang-dragon-canvas',
      'aria-hidden': 'true'
    });
    gwState.dragonCanvas = cv;
    globalThis.document?.body?.appendChild?.(cv);
  }
  gwState.dragonX = -48;
  gwState.dragonTick = 0;
  drawChineseDragonFrame(gwState.dragonCanvas);

  const reduced = Boolean(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  if (reduced) {
    gwState.dragonX = 240;
    drawChineseDragonFrame(gwState.dragonCanvas);
    return;
  }
  gwState.dragonRunning = true;
  gwState.dragonTimerId = setInterval(() => {
    if (!gwState.dragonCanvas?.isConnected) {
      clearInterval(gwState.dragonTimerId);
      gwState.dragonTimerId = 0;
      gwState.dragonRunning = false;
      return;
    }
    gwState.dragonTick++;
    gwState.dragonX += 11;
    drawChineseDragonFrame(gwState.dragonCanvas);
    // Clean up cleanly once the tail exits past the far right border (x > 660)
    if (gwState.dragonX > 660) {
      clearInterval(gwState.dragonTimerId);
      gwState.dragonTimerId = 0;
      gwState.dragonRunning = false;
      gwState.dragonCanvas?.remove?.();
      gwState.dragonCanvas = null;
    }
  }, DRAGON_TICK_MS);
}

function stopEnglishStage(force = false) {
  if (gwState.choosingEn && !force) return;
  if (gwState.enTimerId) {
    clearInterval(gwState.enTimerId);
    gwState.enTimerId = 0;
  }
  gwState.enPreviewRunning = false;
  if (gwState.enStageEl) gwState.enStageEl.hidden = true;
}

function startEnglishStage() {
  if (gwState.enStageEl) gwState.enStageEl.hidden = false;
  if (!gwState.enCanvas) return;
  gwState.enTick = 0;
  drawEnglishStageFrame(gwState.enCanvas);
  if (gwState.enTimerId) return;
  const reduced = Boolean(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  if (reduced) return;
  gwState.enPreviewRunning = true;
  gwState.enTimerId = setInterval(() => {
    if (!gwState.enCanvas?.isConnected) {
      clearInterval(gwState.enTimerId);
      gwState.enTimerId = 0;
      gwState.enPreviewRunning = false;
      return;
    }
    gwState.enTick++;
    drawEnglishStageFrame(gwState.enCanvas);
  }, EN_TICK_MS);
}

export function destroyLanguageGateway() {
  if (gwState.dragonTimerId) { clearInterval(gwState.dragonTimerId); gwState.dragonTimerId = 0; }
  if (gwState.enTimerId) { clearInterval(gwState.enTimerId); gwState.enTimerId = 0; }
  if (gwState.confirmTimerId) { clearTimeout(gwState.confirmTimerId); gwState.confirmTimerId = 0; }
  gwState.dragonRunning = false;
  gwState.enPreviewRunning = false;
  gwState.choosingEn = false;
  gwState.open = false;
  gwState.dragonCanvas?.remove?.();
  gwState.dragonCanvas = null;
  gwState.cardEl?.remove?.();
  gwState.cardEl = null;
  gwState.enStageEl = null;
  gwState.enCanvas = null;
}

export function getLanguageGatewayState() {
  return {
    open: gwState.open,
    dragonRunning: gwState.dragonRunning,
    dragonX: gwState.dragonX,
    enPreviewRunning: gwState.enPreviewRunning
  };
}

/**
 * Mount the Step 0 Pre-Onboarding Language Gateway over the current view
 * without hijacking location.hash.
 * @param {{ onSelected?: (lang: 'en'|'zh') => void, onSkip?: () => void, instant?: boolean }} [opts]
 */
export function openLanguageGateway(opts = {}) {
  destroyLanguageGateway();
  gwState.open = true;

  const enCanvas = el('canvas', {
    className: 'lang-en-stage__canvas',
    width: 144,
    height: 68,
    'data-testid': 'lang-en-canvas',
    'aria-hidden': 'true'
  });
  const enStage = el('div', { className: 'lang-en-stage', 'data-testid': 'lang-en-stage' }, enCanvas);
  enStage.hidden = true;
  gwState.enCanvas = enCanvas;
  gwState.enStageEl = enStage;

  const choose = (code) => {
    const store = getStore();
    try { store?.setSettings?.({ lang: code }); } catch (_) {}
    setLang(code);
    if (code === 'en' && !opts.instant) {
      gwState.choosingEn = true;
      startEnglishStage();
      gwState.confirmTimerId = setTimeout(() => {
        destroyLanguageGateway();
        opts.onSelected?.(code);
      }, 450);
    } else {
      destroyLanguageGateway();
      opts.onSelected?.(code);
    }
  };

  const btnEn = el('button', {
    type: 'button',
    className: 'btn btn--sm lang-opt',
    'data-testid': 'lang-opt-en',
    onMouseenter: startEnglishStage,
    onMouseleave: () => stopEnglishStage(),
    onFocus: startEnglishStage,
    onBlur: () => stopEnglishStage(),
    onClick: () => choose('en')
  }, createPixelIcon('hourglass', 10), el('span', { text: 'English' }));

  const btnZh = el('button', {
    type: 'button',
    className: 'btn btn--sm lang-opt',
    'data-testid': 'lang-opt-zh',
    onMouseenter: () => { stopEnglishStage(); triggerDragonFlight(); },
    onFocus: () => { stopEnglishStage(); triggerDragonFlight(); },
    onClick: () => choose('zh')
  }, createPixelIcon('flame', 10), el('span', { text: '中文' }));

  const hintEl = el('div', {
    className: 'lang-gateway__hint',
    'data-testid': 'lang-gateway-hint',
    text: 'You can always change the language options in Settings · 随时可在设置中更改语言'
  });

  const card = el('div', {
    className: 'card onboarding-card lang-gateway',
    'data-testid': 'lang-gateway',
    role: 'region',
    'aria-label': 'Language Gateway'
  },
  el('div', 'onboarding-card__head',
    el('div', 'row', createPixelIcon('sparkle', 10), el('strong', { text: 'Choose Language / 选择语言' })),
    el('button', {
      type: 'button',
      className: 'btn btn--xs btn--ghost',
      'data-testid': 'lang-skip',
      text: 'Skip',
      onClick: () => {
        destroyLanguageGateway();
        opts.onSkip?.();
      }
    })
  ),
  enStage,
  el('div', 'lang-gateway__grid', btnEn, btnZh),
  hintEl);

  gwState.cardEl = card;
  globalThis.document?.body?.appendChild?.(card);
  return card;
}
