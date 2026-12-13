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
  enTick: 0,
  confirmTimerId: 0
};

function drawChineseDragonFrame(canvas) {
  const ctx = canvas.getContext?.('2d');
  if (!ctx) return;
  ctx.imageSmoothingEnabled = false;
  const W = 320;
  const H = 180;
  ctx.clearRect(0, 0, W, H);

  const t = gwState.dragonTick;
  const hx = gwState.dragonX;
  const baseY = 76 + Math.round(Math.sin(t * 0.45) * 14);

  // Subtle trailing stepped pixel clouds behind flight path
  for (let c = 0; c < 4; c++) {
    const cx = Math.round(hx - 24 - c * 28);
    const cy = Math.round(baseY + Math.sin((t - c) * 0.45) * 14 + (c % 2 === 0 ? -12 : 12));
    if (cx > -20 && cx < W + 10) {
      ctx.fillStyle = 'rgba(255, 240, 210, 0.42)';
      ctx.fillRect(cx, cy, 12, 4);
      ctx.fillRect(cx + 3, cy - 2, 6, 2);
    }
  }

  // Articulated 15-segment undulating crimson & imperial gold Dragon body
  const segCount = 15;
  for (let i = segCount; i >= 1; i--) {
    const sx = Math.round(hx - i * 8);
    const sy = Math.round(baseY + Math.sin((t - i * 0.55) * 0.55) * 15);
    if (sx < -14 || sx > W + 12) continue;
    const rad = i > 11 ? 3 : i > 6 ? 5 : 6;
    // Crimson scales + gold belly + spiky golden dorsal fin
    ctx.fillStyle = '#7f1d1d';
    ctx.fillRect(sx - 1, sy - 1, rad + 2, rad + 2);
    ctx.fillStyle = i % 2 === 0 ? '#dc2626' : '#b91c1c';
    ctx.fillRect(sx, sy, rad, rad);
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(sx, sy + rad - 2, rad, 2); // golden belly
    if (i % 2 === 1) {
      ctx.fillStyle = '#fde047';
      ctx.fillRect(sx + 1, sy - 3, 2, 2); // dorsal spine
    }
    // Dragon claws at segments 4 and 10
    if (i === 4 || i === 10) {
      ctx.fillStyle = '#fde047';
      ctx.fillRect(sx + 1, sy + rad + 1, 2, 3);
      ctx.fillRect(sx + 3, sy + rad + 3, 2, 1);
    }
    // Gold ember sparks trailing tail
    if (i === segCount) {
      ctx.fillStyle = '#fde047';
      ctx.fillRect(sx - 5, sy + ((t % 2) ? -1 : 2), 3, 2);
      ctx.fillStyle = '#f97316';
      ctx.fillRect(sx - 9, sy + 1, 2, 2);
    }
  }

  // Dragon Head (antler horns, whiskers, glowing gold eye, flame pearl!)
  if (hx > -18 && hx < W + 18) {
    ctx.fillStyle = '#7f1d1d';
    ctx.fillRect(hx - 2, baseY - 3, 14, 11);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(hx - 1, baseY - 2, 12, 9);
    // Golden antlers / horns
    ctx.fillStyle = '#facc15';
    ctx.fillRect(hx - 1, baseY - 7, 2, 5);
    ctx.fillRect(hx + 2, baseY - 8, 2, 6);
    ctx.fillRect(hx + 3, baseY - 9, 2, 2);
    // Snout & fangs
    ctx.fillStyle = '#facc15';
    ctx.fillRect(hx + 8, baseY, 6, 4);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(hx + 10, baseY + 4, 1, 2);
    // Eye
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(hx + 5, baseY, 2, 2);
    // Whisker tendrils
    ctx.fillStyle = '#fde047';
    ctx.fillRect(hx + 12, baseY - 2 + (t % 2), 5, 1);
    ctx.fillRect(hx + 12, baseY + 5 - (t % 2), 4, 1);
    // Floating Golden Dragon Pearl slightly ahead of snout
    ctx.fillStyle = '#f97316';
    ctx.fillRect(hx + 20, baseY - 1, 4, 4);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(hx + 21, baseY, 2, 2);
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
      width: 320,
      height: 180,
      'data-testid': 'lang-dragon-canvas',
      'aria-hidden': 'true'
    });
    gwState.dragonCanvas = cv;
    globalThis.document?.body?.appendChild?.(cv);
  }
  gwState.dragonX = -32;
  gwState.dragonTick = 0;
  drawChineseDragonFrame(gwState.dragonCanvas);

  const reduced = Boolean(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  if (reduced) {
    gwState.dragonX = 160;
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
    gwState.dragonX += 9;
    drawChineseDragonFrame(gwState.dragonCanvas);
    // Clean up cleanly once the tail exits past the far right border (x > 460)
    if (gwState.dragonX > 460) {
      clearInterval(gwState.dragonTimerId);
      gwState.dragonTimerId = 0;
      gwState.dragonRunning = false;
      gwState.dragonCanvas?.remove?.();
      gwState.dragonCanvas = null;
    }
  }, DRAGON_TICK_MS);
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
    onFocus: startEnglishStage,
    onClick: () => choose('en')
  }, createPixelIcon('hourglass', 10), el('span', { text: 'English' }));

  const btnZh = el('button', {
    type: 'button',
    className: 'btn btn--sm lang-opt',
    'data-testid': 'lang-opt-zh',
    onMouseenter: triggerDragonFlight,
    onFocus: triggerDragonFlight,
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
