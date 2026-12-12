/**
 * @fileoverview Antigravity-inspired 16-bit Pixel Snowfall Particle Overlay.
 * Renders multi-size square pixel dust, stepped chunks, and pixel crystal clusters
 * onto a half-res pixel-snapped canvas using a low-overhead 50ms discrete tick (zero rAF).
 */
import { getPixelPref, getSnowPref, registerThemeHook, resolveEffectiveTheme } from '../core/theme.js';

const CANVAS_ID = 'pixel-snow-canvas';
const STEP_MS = 50; // ~20 FPS discrete pixel motion, battery-friendly for MacBook

const TINTS_DARK = {
  hearth: ['#ffffff', '#e2e8f0', '#bae6fd', '#fef3c7'],
  pine: ['#ffffff', '#dcfce7', '#bae6fd', '#fef9c3'],
  ginger: ['#fffaf0', '#fde68a', '#fed7aa', '#e2e8f0'],
  frost: ['#ffffff', '#e0f2fe', '#bae6fd', '#cbd5e1']
};

const TINTS_LIGHT = ['#64748b', '#94a3b8', '#0284c7', '#475569'];

let canvasEl = null;
let ctx = null;
let width = 640;
let height = 400;
let particles = [];
let tickTimer = null;
let resizeTimer = null;
let tickCount = 0;
let resizeHandler = null;
let visHandler = null;
let unsubTheme = null;
let motionMq = null;
let motionHandler = null;

function isReducedMotion() {
  try {
    return Boolean(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  } catch (_) {
    return false;
  }
}

function isGalaxyActive() {
  const b = globalThis.document?.body;
  return b?.getAttribute?.('data-view') === 'notes' && b?.getAttribute?.('data-notes-mode') === 'galaxy';
}

function targetParticleCount() {
  const vw = Number(globalThis.innerWidth || width * 2);
  return vw < 900 ? 28 : 54;
}

function pickKind() {
  const r = Math.random();
  if (r < 0.44) return 'dot1';
  if (r < 0.74) return 'dot2';
  if (r < 0.90) return 'chunk';
  return 'plus';
}

function makeParticle(spawnTop = false) {
  const kind = pickKind();
  let vy = 0.32 + Math.random() * 0.24;
  let alpha = 0.28 + Math.random() * 0.22;
  if (kind === 'dot2') {
    vy = 0.48 + Math.random() * 0.36;
    alpha = 0.44 + Math.random() * 0.24;
  } else if (kind === 'chunk') {
    vy = 0.70 + Math.random() * 0.42;
    alpha = 0.56 + Math.random() * 0.24;
  } else if (kind === 'plus') {
    vy = 0.54 + Math.random() * 0.36;
    alpha = 0.64 + Math.random() * 0.24;
  }

  return {
    x: Math.random() * Math.max(1, width),
    y: spawnTop ? -4 - Math.random() * 14 : Math.random() * Math.max(1, height),
    vy,
    vxDrift: -0.06 + Math.random() * 0.14,
    phase: Math.random() * Math.PI * 2,
    swayAmp: kind === 'dot1' ? 0.12 + Math.random() * 0.16 : 0.18 + Math.random() * 0.28,
    swayFreq: 0.045 + Math.random() * 0.055,
    alpha,
    tintIdx: Math.floor(Math.random() * 4),
    variant: Math.random() < 0.5 ? 0 : 1,
    kind
  };
}

function paletteForTheme() {
  const eff = resolveEffectiveTheme();
  if (eff === 'light') return TINTS_LIGHT;
  return TINTS_DARK[getPixelPref()] || TINTS_DARK.hearth;
}

function syncCanvasDimensions() {
  if (!canvasEl) return;
  const vw = Math.max(320, Number(globalThis.innerWidth || 1280));
  const vh = Math.max(240, Number(globalThis.innerHeight || 800));
  width = Math.max(160, Math.ceil(vw / 2));
  height = Math.max(120, Math.ceil(vh / 2));
  if (canvasEl.width !== width) canvasEl.width = width;
  if (canvasEl.height !== height) canvasEl.height = height;
}

function ensureParticlesSeeded() {
  const target = targetParticleCount();
  while (particles.length < target) particles.push(makeParticle(false));
  if (particles.length > target) particles.length = target;
}

function drawFrame() {
  if (!ctx) return;
  ctx.clearRect?.(0, 0, width, height);
  const colors = paletteForTheme();

  for (let i = 0; i < particles.length; i++) {
    const p = particles[i];
    const px = Math.round(p.x);
    const py = Math.round(p.y);
    const twinkle = p.kind === 'plus' ? 0.85 + 0.15 * Math.sin(tickCount * 0.18 + p.phase) : 1;
    ctx.globalAlpha = Math.max(0.1, Math.min(1, p.alpha * twinkle));
    ctx.fillStyle = colors[p.tintIdx % colors.length];

    if (p.kind === 'dot1') {
      ctx.fillRect?.(px, py, 1, 1);
    } else if (p.kind === 'dot2') {
      ctx.fillRect?.(px, py, 2, 2);
    } else if (p.kind === 'chunk') {
      if (p.variant === 0) {
        // 3x2 / 2x3 stepped L-cluster
        ctx.fillRect?.(px, py, 2, 1);
        ctx.fillRect?.(px + 1, py + 1, 2, 1);
      } else {
        // 3x3 cross-clipped rounded pixel flake
        ctx.fillRect?.(px, py - 1, 1, 1);
        ctx.fillRect?.(px - 1, py, 3, 1);
        ctx.fillRect?.(px, py + 1, 1, 1);
      }
    } else if (p.variant === 0) {
      // Crisp 3x3 + crystal formed by orthogonal arms
      ctx.fillRect?.(px - 1, py, 3, 1);
      ctx.fillRect?.(px, py - 1, 1, 3);
    } else {
      // Crisp 5x5 pixel snowflake cluster
      ctx.fillRect?.(px - 2, py, 5, 1);
      ctx.fillRect?.(px, py - 2, 1, 5);
      ctx.fillRect?.(px - 1, py - 1, 1, 1);
      ctx.fillRect?.(px + 1, py + 1, 1, 1);
    }
  }
  ctx.globalAlpha = 1;
}

function stepFrame() {
  tickCount += 1;
  for (let i = 0; i < particles.length; i++) {
    const p = particles[i];
    p.y += p.vy;
    p.x += p.vxDrift + Math.sin(tickCount * p.swayFreq + p.phase) * p.swayAmp;
    if (p.x < -5) p.x = width + 4;
    else if (p.x > width + 5) p.x = -4;
    if (p.y > height + 5) {
      particles[i] = makeParticle(true);
    }
  }
  drawFrame();
}

function stopLoop() {
  if (tickTimer !== null) {
    clearInterval(tickTimer);
    tickTimer = null;
  }
}

export function syncPixelSnow() {
  if (!canvasEl) return;
  const enabled = getSnowPref();
  const visible = enabled && !isGalaxyActive();
  canvasEl.hidden = !visible;

  if (!visible || globalThis.document?.hidden) {
    stopLoop();
    if (!visible && ctx) ctx.clearRect?.(0, 0, width, height);
    return;
  }

  syncCanvasDimensions();
  ensureParticlesSeeded();
  drawFrame();

  if (isReducedMotion()) {
    stopLoop();
    return;
  }

  if (tickTimer === null && typeof globalThis.setInterval === 'function') {
    tickTimer = globalThis.setInterval(stepFrame, STEP_MS);
  }
}

export function initPixelSnow() {
  const doc = globalThis.document;
  if (!doc?.body) return null;

  if (!canvasEl || canvasEl.parentNode !== doc.body) {
    canvasEl = doc.getElementById?.(CANVAS_ID) || null;
    if (!canvasEl) {
      canvasEl = doc.createElement('canvas');
      canvasEl.id = CANVAS_ID;
      canvasEl.setAttribute('aria-hidden', 'true');
      doc.body.appendChild(canvasEl);
    }
    ctx = canvasEl.getContext?.('2d') || null;
  }

  if (!unsubTheme) {
    unsubTheme = registerThemeHook(syncPixelSnow);
  }

  if (!resizeHandler && typeof globalThis.addEventListener === 'function') {
    resizeHandler = () => {
      if (resizeTimer !== null) clearTimeout(resizeTimer);
      resizeTimer = globalThis.setTimeout(() => {
        resizeTimer = null;
        syncPixelSnow();
      }, 120);
    };
    globalThis.addEventListener('resize', resizeHandler);
  }

  if (!visHandler && typeof doc.addEventListener === 'function') {
    visHandler = () => syncPixelSnow();
    doc.addEventListener('visibilitychange', visHandler);
  }

  if (!motionHandler && typeof globalThis.matchMedia === 'function') {
    try {
      motionMq = globalThis.matchMedia('(prefers-reduced-motion: reduce)');
      if (motionMq?.addEventListener) {
        motionHandler = () => syncPixelSnow();
        motionMq.addEventListener('change', motionHandler);
      }
    } catch (_) {}
  }

  syncPixelSnow();
  return canvasEl;
}

export function destroyPixelSnow() {
  stopLoop();
  if (resizeTimer !== null) {
    clearTimeout(resizeTimer);
    resizeTimer = null;
  }
  if (resizeHandler && typeof globalThis.removeEventListener === 'function') {
    globalThis.removeEventListener('resize', resizeHandler);
  }
  resizeHandler = null;

  if (visHandler && typeof globalThis.document?.removeEventListener === 'function') {
    globalThis.document.removeEventListener('visibilitychange', visHandler);
  }
  visHandler = null;

  if (motionMq?.removeEventListener && motionHandler) {
    motionMq.removeEventListener('change', motionHandler);
  }
  motionMq = null;
  motionHandler = null;

  if (unsubTheme) {
    unsubTheme();
    unsubTheme = null;
  }

  if (ctx) ctx.clearRect?.(0, 0, width, height);
  if (canvasEl?.parentNode) canvasEl.parentNode.removeChild(canvasEl);
  canvasEl = null;
  ctx = null;
  particles = [];
}

export function getPixelSnowState() {
  return {
    active: getSnowPref() && !isGalaxyActive(),
    running: tickTimer !== null,
    count: particles.length,
    canvasPresent: Boolean(canvasEl && canvasEl.parentNode)
  };
}
