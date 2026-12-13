/**
 * @fileoverview Study Valley — Slim 4-Season Daily-Rotating Living Pixel Companion Strip.
 * Low-FPS (125ms / 8 FPS) pixelated <canvas> with 3-tier click/poke reactions,
 * custom 7x7 canvas pixel emote matrices (zero glossy emojis), FocusDock body-doubling,
 * and automatic seasonal rotation (Spring -> Summer -> Autumn -> Winter, 1 season/day).
 */
import { clear, el } from './dom.js';
import { isZh, t } from '../core/i18n.js';
import { st } from '../features/study/study-i18n.js';
import { getStore, getU } from '../core/env.js';
import { createPixelIcon } from './pixel-icons.js';
import { getFocusState } from './focus-dock.js';
import { recordPoke, requestSensoryReward } from './reward-pacing.js';
import { playUiTick } from '../core/audio.js';
import {
  VALLEY_SEASONS,
  computeValleyState,
  formatValleyStatus,
  getActiveValleySeason,
  getValleyPref,
  getValleySeasonPref,
  setValleyPref as setValleyPrefBase,
  setValleySeasonOverride as setValleySeasonOverrideBase
} from '../core/valley-state.js';

export { VALLEY_SEASONS, getActiveValleySeason, getValleyPref, getValleySeasonPref };

const VW = 240;
const VH = 52;
const FLOOR_Y = 44;
const TICK_MS = 125; // 8 FPS low-framerate stepped pixel animation

// Crisp 7x7 pixel emote bitmap matrices drawn directly inside speech bubbles (no emojis!)
const EMOTE_MATRICES = {
  bang: ['...R...', '...R...', '...R...', '...R...', '.......', '...R...', '.......'],
  question: ['..YYY..', '.Y...Y.', '....Y..', '...Y...', '...Y...', '.......', '...Y...'],
  sweat: ['...C...', '..CCC..', '.CWCCC.', '.CCCCC.', '.CCCCC.', '..CCC..', '.......'],
  heart: ['.RR.RR.', 'RRRRRRR', 'RRRRRRR', '.RRRRR.', '..RRR..', '...R...', '.......'],
  music: ['...MMM.', '...M.M.', '...M.M.', '.MMM.M.', 'MM..MM.', 'MM..MM.', '.......'],
  zzz: ['.CCCC..', '....C..', '...C...', '..CCCC.', '.......', '.BBB...', '..B.BB.'],
  anger: ['R..R..R', '.R.R.R.', 'R.....R', '.R...R.', 'R..R..R', '..R.R..', '.......'],
  clock: ['..KKK..', '.KWWWK.', 'KWWKWWK', 'KWWKKWK', 'KWWWWWK', '.KWWWK.', '..KKK..'],
  bulb: ['..YYY..', '.YWWWY.', '.YYYYY.', '..YYY..', '..SSS..', '..SSS..', '.......'],
  sparkle: ['...Y...', '...Y...', '.Y.W.Y.', 'YYWWWYY', '.Y.W.Y.', '...Y...', '...Y...'],
  shiver: ['..C.C..', '.CCCCC.', 'CCWWCCC', '..CCC..', '.C...C.', 'C.....C', '.......'],
  water: ['...C...', '..CWC..', '.CCWCC.', '.CCCCC.', '.CCCCC.', '..CCC..', '.......']
};

const EMOTE_COLORS = {
  R: '#e12d39',
  Y: '#ffd166',
  C: '#38bdf8',
  W: '#ffffff',
  M: '#63e2a5',
  B: '#60a5fa',
  K: '#18141c',
  S: '#94a3b8'
};

// Tiny 3x5 crisp bitmap glyph strokes for micro captions ("HEY!", "BUSY!", "RUN!")
const MICRO_FONT = {
  H: [0b101, 0b101, 0b111, 0b101, 0b101],
  E: [0b111, 0b100, 0b110, 0b100, 0b111],
  Y: [0b101, 0b101, 0b010, 0b010, 0b010],
  B: [0b110, 0b101, 0b110, 0b101, 0b110],
  U: [0b101, 0b101, 0b101, 0b101, 0b111],
  S: [0b111, 0b100, 0b111, 0b001, 0b111],
  R: [0b110, 0b101, 0b110, 0b101, 0b101],
  N: [0b111, 0b101, 0b101, 0b101, 0b101],
  '!': [0b010, 0b010, 0b010, 0b000, 0b010]
};

const BIOMES = {
  spring: {
    sky: '#1d2d44',
    skyLight: '#b9e3f7',
    turf: '#338c47',
    turfAlt: '#43a356',
    treeLeaf: '#f48fb1',
    treeLite: '#fbcfe8',
    treeShade: '#be4b78',
    particle: '#fbcfe8'
  },
  summer: {
    sky: '#182b49',
    skyLight: '#9fd8fa',
    turf: '#3f9638',
    turfAlt: '#5fb848',
    treeLeaf: '#1e783d',
    treeLite: '#45a856',
    treeShade: '#134f28',
    particle: '#ffd166'
  },
  autumn: {
    sky: '#291a2e',
    skyLight: '#f6d29f',
    turf: '#965928',
    turfAlt: '#b56e32',
    treeLeaf: '#d95b26',
    treeLite: '#f59e0b',
    treeShade: '#96281b',
    particle: '#f97316'
  },
  winter: {
    sky: '#131d33',
    skyLight: '#d1e7f7',
    turf: '#bdd8ed',
    turfAlt: '#e4f2fc',
    treeLeaf: '#1c5c3a',
    treeLite: '#e4f2fc',
    treeShade: '#103b25',
    particle: '#e8f6ff'
  }
};

const TREES = [76, 178];
const COTTAGE = { x1: 12, x2: 46, y1: 18, y2: FLOOR_Y + 2 };

let valleyState = {
  active: false,
  running: false,
  timerId: 0,
  tick: 0,
  canvas: null,
  ctx: null,
  stripEl: null,
  seasonButtons: [],
  seasonTagEl: null,
  statusEl: null,
  pokesTotal: 0,
  completedWeek: 0,
  overdueCount: 0,
  focusActive: false,
  classSoon: false,
  villagers: [],
  chicken: { x: 148, vx: 0, jumpT: 0, active: false },
  props: [],
  snowballs: [],
  chimneyHearts: [],
  confetti: [],
  particles: Array.from({ length: 18 }, (_, i) => ({
    x: (i * 19) % VW,
    y: (i * 11) % VH,
    dx: (i % 3) - 1,
    speed: 0.45 + (i % 3) * 0.25
  }))
};

function makeInitialVillagers() {
  return [
    {
      id: 0,
      x: 96,
      y: FLOOR_Y,
      vx: 0.65,
      dir: 1,
      state: 'stroll', // stroll | jump | runaway | trip | peek | angry | study | boulder | harvest | snowfight | snack
      stateTimer: 0,
      jumpDy: 0,
      jumpFrame: 0,
      peekTree: 76,
      pokes: 0,
      lastPokeMs: 0,
      emote: null,
      emoteTimer: 0,
      caption: '',
      captionTimer: 0,
      hat: '#e12d39',
      shirt: '#3b82f6'
    },
    {
      id: 1,
      x: 152,
      y: FLOOR_Y,
      vx: -0.55,
      dir: -1,
      state: 'stroll',
      stateTimer: 0,
      jumpDy: 0,
      jumpFrame: 0,
      peekTree: 178,
      pokes: 0,
      lastPokeMs: 0,
      emote: null,
      emoteTimer: 0,
      caption: '',
      captionTimer: 0,
      hat: '#ffd166',
      shirt: '#22c55e'
    }
  ];
}

export function setValleyPref(enabled) {
  const on = setValleyPrefBase(enabled);
  if (!on) destroyStudyValley();
  return on;
}

export function setValleySeasonOverride(mode) {
  const clean = setValleySeasonOverrideBase(mode);
  updateSeasonBadgeUI();
  renderValleyFrame();
  return clean;
}

function isLightMode() {
  return globalThis.document?.documentElement?.getAttribute('data-theme') === 'light';
}

function syncContextFromStore() {
  const store = getStore();
  if (!store) return;
  const world = computeValleyState(store, getFocusState?.());
  valleyState.world = world;
  valleyState.completedWeek = world.doneRecent;
  valleyState.overdueCount = world.overdueTasks;
  valleyState.focusActive = world.companionPosture === 'reading_together';
  valleyState.classSoon = world.clocktower.status === 'class_soon';
  if (valleyState.villagers[1] && world.companions?.milo) {
    valleyState.villagers[1].scarf = world.companions.milo.scarfColor;
  }
  updateSeasonBadgeUI();
}

/**
 * Trigger celebratory reaction from Tasks / Notes / Forgiveness / Focus completions.
 * @param {'task_done'|'note_save'|'milestone'|'forgiven'} evt
 */
export function notifyStudyValleyEvent(evt = 'task_done') {
  if (!valleyState.active || !valleyState.villagers.length) return;
  syncContextFromStore();
  const v = valleyState.villagers[0];
  const milo = valleyState.villagers[1] || v;
  const tier = evt === 'milestone' || evt === 'forgiven' ? 2 : 1;
  const rew = requestSensoryReward({
    source: 'valley',
    entityId: 'v' + v.id,
    tier,
    focusActive: valleyState.focusActive
  });
  if (evt === 'forgiven') {
    milo.state = 'stroll';
    milo.emote = 'heart';
    milo.emoteTimer = 14;
    valleyState.chimneyHearts.push({ x: 35, y: 12, life: 12 });
  } else if (evt === 'milestone') {
    v.state = 'jump';
    v.jumpFrame = 0;
    v.stateTimer = 8;
    v.emote = 'sparkle';
    v.emoteTimer = 14;
    for (let i = 0; i < 8; i++) {
      valleyState.confetti.push({
        x: Math.round(v.x + (i - 4) * 2),
        y: FLOOR_Y - 16 - (i % 3) * 3,
        vx: (i % 2 === 0 ? -1 : 1) * (0.7 + (i % 3) * 0.35),
        vy: -2.0 - (i % 2) * 0.6,
        col: ['#ffd166', '#ff4d6d', '#2dd4bf', '#a78bfa'][i % 4],
        life: 12
      });
    }
  } else if (evt === 'task_done') {
    // Tier 1 routine task check: subtle physical lantern shimmer + gated calm heart
    valleyState.chimneyHearts.push({ x: 35, y: 12, life: 10 });
    if (rew.showEmote) {
      v.emote = 'heart';
      v.emoteTimer = 10;
    }
  } else if (rew.showEmote) {
    valleyState.chimneyHearts.push({ x: 35, y: 12, life: 10 });
    v.emote = 'heart';
    v.emoteTimer = 8;
  }
  renderValleyFrame();
}

function drawMicroCaption(ctx, cx, y, text) {
  const s = String(text || '').toUpperCase();
  let totalW = s.length * 4 - 1;
  let sx = Math.round(cx - totalW / 2);
  ctx.fillStyle = '#090503';
  ctx.fillRect(sx - 2, y - 2, totalW + 4, 9);
  ctx.fillStyle = '#ffd166';
  for (let i = 0; i < s.length; i++) {
    const rows = MICRO_FONT[s[i]];
    if (!rows) { sx += 4; continue; }
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 3; c++) {
        if ((rows[r] >> (2 - c)) & 1) {
          ctx.fillRect(sx + c, y + r, 1, 1);
        }
      }
    }
    sx += 4;
  }
}

function drawEmoteBubble(ctx, cx, topY, key, tick) {
  const mat = EMOTE_MATRICES[key];
  if (!mat) return;
  const wobble = tick % 2 === 0 ? 0 : 1;
  const bx = Math.round(cx - 5);
  const by = Math.round(topY - 12 + (key === 'anger' ? wobble : 0));
  ctx.fillStyle = '#18141c';
  ctx.fillRect(bx, by, 11, 10);
  ctx.fillRect(Math.round(cx - 1), by + 10, 2, 2);
  ctx.fillStyle = '#fffdf7';
  ctx.fillRect(bx + 1, by + 1, 9, 8);
  for (let ry = 0; ry < mat.length; ry++) {
    const row = mat[ry];
    for (let rx = 0; rx < row.length; rx++) {
      const ch = row[rx];
      if (ch !== '.' && EMOTE_COLORS[ch]) {
        ctx.fillStyle = EMOTE_COLORS[ch];
        ctx.fillRect(bx + 2 + rx, by + 1 + ry, 1, 1);
      }
    }
  }
}

function drawTree(ctx, cx, season, shake, lush = false) {
  const b = BIOMES[season];
  const dx = shake ? ((valleyState.tick % 2 === 0) ? -1 : 1) : 0;
  ctx.fillStyle = '#542c12';
  ctx.fillRect(cx - 2, FLOOR_Y - 8, 4, 8);
  if (season === 'winter') {
    ctx.fillStyle = b.treeShade;
    ctx.fillRect(cx - 9 + dx, FLOOR_Y - 14, 18, 7);
    ctx.fillRect(cx - 7 + dx, FLOOR_Y - 21, 14, 7);
    ctx.fillRect(cx - 4 + dx, FLOOR_Y - 27, 8, 6);
    ctx.fillStyle = b.treeLeaf;
    ctx.fillRect(cx - 7 + dx, FLOOR_Y - 14, 14, 5);
    ctx.fillRect(cx - 5 + dx, FLOOR_Y - 21, 10, 5);
    ctx.fillStyle = b.treeLite;
    ctx.fillRect(cx - 6 + dx, FLOOR_Y - 15, 12, 2);
    ctx.fillRect(cx - 4 + dx, FLOOR_Y - 22, 8, 2);
  } else {
    ctx.fillStyle = b.treeShade;
    ctx.fillRect(cx - 10 + dx, FLOOR_Y - 24, 20, 15);
    ctx.fillStyle = b.treeLeaf;
    ctx.fillRect(cx - 9 + dx, FLOOR_Y - 25, 18, 13);
    ctx.fillStyle = b.treeLite;
    ctx.fillRect(cx - 6 + dx, FLOOR_Y - 24, 8, 5);
    if (season === 'spring') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(cx - 3 + dx, FLOOR_Y - 21, 2, 1);
      ctx.fillRect(cx + 4 + dx, FLOOR_Y - 17, 2, 1);
    }
  }
  if (lush) {
    // Lush Quest Bonus upgrade: fuller crown + hanging golden lantern & star blossom specks
    ctx.fillStyle = b.treeLite;
    ctx.fillRect(cx - 6 + dx, FLOOR_Y - 28, 12, 4);
    ctx.fillStyle = (valleyState.tick % 4 < 2) ? '#ffd166' : '#ffeaa7';
    ctx.fillRect(cx - 5 + dx, FLOOR_Y - 11, 2, 2);
    ctx.fillRect(cx + 4 + dx, FLOOR_Y - 16, 2, 2);
    if (season === 'winter') ctx.fillRect(cx - 1 + dx, FLOOR_Y - 29, 2, 2);
  }
}

function drawVillagerSprite(ctx, v, season) {
  const px = Math.round(v.x);
  const py = Math.round(v.y - v.jumpDy);

  if (v.state === 'peek') {
    // Only peeking head out from behind tree trunk!
    ctx.fillStyle = '#f8cba6';
    ctx.fillRect(px + 6, FLOOR_Y - 13, 5, 4);
    ctx.fillStyle = '#18141c';
    ctx.fillRect(px + 9, FLOOR_Y - 12, 1, 1);
    ctx.fillStyle = v.hat;
    ctx.fillRect(px + 5, FLOOR_Y - 15, 7, 2);
    return;
  }

  if (v.state === 'trip') {
    // Flat faceplanted horizontal comical pose
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.fillRect(px - 7, FLOOR_Y, 14, 2);
    ctx.fillStyle = v.shirt;
    ctx.fillRect(px - 6, FLOOR_Y - 4, 8, 4);
    ctx.fillStyle = '#f8cba6';
    ctx.fillRect(px + 2, FLOOR_Y - 5, 5, 4);
    ctx.fillStyle = v.hat;
    ctx.fillRect(px + 4, FLOOR_Y - 7, 4, 3);
    if (v.emote) drawEmoteBubble(ctx, px, FLOOR_Y - 8, v.emote, valleyState.tick);
    return;
  }

  const step = Math.abs(v.vx) > 0.1 ? (valleyState.tick % 2) : 0;
  const crouch = v.state === 'jump' && v.jumpFrame === 0 ? 1 : 0;
  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(px - 4, FLOOR_Y, 8, 2);
  // Boots / Legs
  ctx.fillStyle = '#3b2416';
  ctx.fillRect(px - 3, py - 3 + step, 2, 3 - step);
  ctx.fillRect(px + 1, py - 3 + (1 - step), 2, 3 - (1 - step));
  // Overalls + Shirt
  ctx.fillStyle = '#2563eb';
  ctx.fillRect(px - 3, py - 7 + crouch, 6, 4);
  ctx.fillStyle = v.shirt;
  ctx.fillRect(px - 4, py - 10 + crouch, 8, 4);
  // Raised Mario fist when jumping or shouting anger!
  if (v.state === 'jump' || v.state === 'angry') {
    ctx.fillStyle = '#f8cba6';
    ctx.fillRect(px + 4, py - 14 + crouch, 2, 5);
  }
  // Head & Face
  ctx.fillStyle = '#f8cba6';
  ctx.fillRect(px - 3, py - 14 + crouch, 6, 4);
  ctx.fillStyle = '#f48fb1';
  ctx.fillRect(v.dir > 0 ? px + 1 : px - 3, py - 12 + crouch, 1, 1);
  ctx.fillStyle = '#18141c';
  ctx.fillRect(v.dir > 0 ? px + 1 : px - 2, py - 13 + crouch, 1, 1);
  // Seasonal Beanie / Straw Hat
  ctx.fillStyle = season === 'winter' ? v.hat : '#e6a84c';
  ctx.fillRect(px - 4, py - 16 + crouch, 8, 2);
  ctx.fillRect(px - 2, py - 18 + crouch, 5, 2);

  // Overlays for Milo's upcoming class scarf + neat book stack (vs peaceful reading)
  if (v.id === 1 && v.scarf) {
    ctx.fillStyle = v.scarf;
    ctx.fillRect(px - 3, py - 10 + crouch, 6, 1);
  }
  if (v.state === 'boulder') {
    const bx = px + v.dir * 6;
    const wob = valleyState.tick % 2;
    ctx.fillStyle = '#8f5633';
    ctx.fillRect(bx - 3, FLOOR_Y - 12 - wob, 6, 3);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(bx - 3, FLOOR_Y - 9 - wob, 6, 3);
    ctx.fillStyle = '#e12d39';
    ctx.fillRect(bx - 3, FLOOR_Y - 6, 6, 3);
  } else if (v.state === 'study') {
    // Open pixel Book & Quill on lap
    ctx.fillStyle = '#fdf6e3';
    ctx.fillRect(px + 3, py - 8, 5, 3);
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(px + 5, py - 8, 1, 3);
  }

  if (v.emote) drawEmoteBubble(ctx, px, py - 18, v.emote, valleyState.tick);
  if (v.captionTimer > 0 && v.caption) drawMicroCaption(ctx, px, py - 30, v.caption);
}

function stepSimulation() {
  const s = getActiveValleySeason();
  valleyState.tick++;
  if (valleyState.tick % 16 === 0) syncContextFromStore();

  // Particles
  for (const pt of valleyState.particles) {
    pt.x = (pt.x + pt.dx * 0.5 + VW) % VW;
    if (s === 'summer') {
      pt.y += Math.sin(valleyState.tick * 0.35 + pt.x) * 0.6;
      if (pt.y < 6 || pt.y > FLOOR_Y - 4) pt.y = 18;
    } else {
      pt.y = (pt.y + pt.speed) % FLOOR_Y;
    }
  }

  // Confetti / chimney hearts / props cleanup
  valleyState.confetti = valleyState.confetti.filter((c) => {
    c.x += c.vx;
    c.y += c.vy;
    c.vy += 0.35;
    c.life--;
    return c.life > 0;
  });
  valleyState.chimneyHearts = valleyState.chimneyHearts.filter((h) => {
    h.y -= 1;
    h.life--;
    return h.life > 0;
  });

  // Winter snowball duel projectiles
  valleyState.snowballs = valleyState.snowballs.filter((sb) => {
    sb.x += sb.vx;
    sb.y = FLOOR_Y - 10 - Math.round(Math.sin(sb.t * 0.4) * 8);
    sb.t++;
    return sb.x > 10 && sb.x < VW - 10 && sb.t < 16;
  });

  // Chicken skit
  if (valleyState.chicken.active) {
    valleyState.chicken.x += valleyState.chicken.vx;
    if (valleyState.chicken.jumpT > 0) valleyState.chicken.jumpT--;
    if (valleyState.chicken.x < 30 || valleyState.chicken.x > VW - 14) {
      valleyState.chicken.vx *= -1;
    }
  }

  // Autonomous serene seasonal pacing (~60-120s intervals; suppressed during Focus)
  if (!valleyState.focusActive && valleyState.tick % 640 === 480 && !valleyState.chicken.active) {
    valleyState.chicken = { x: 220, vx: -1.4, jumpT: 0, active: true };
  }
  if (!valleyState.focusActive && s === 'winter' && valleyState.tick % 96 === 0) {
    valleyState.snowballs.push({ x: valleyState.villagers[0].x, y: FLOOR_Y - 10, vx: 3.2, t: 0 });
  }

  // Villagers physics
  for (const v of valleyState.villagers) {
    if (v.emoteTimer > 0) {
      v.emoteTimer--;
      if (v.emoteTimer === 0) v.emote = null;
    }
    if (v.captionTimer > 0) {
      v.captionTimer--;
      if (v.captionTimer === 0) v.caption = '';
    }
    if (v.stateTimer > 0) v.stateTimer--;

    if (v.state === 'jump') {
      const arc = [0, 6, 10, 11, 8, 3, 0];
      v.jumpDy = arc[Math.min(arc.length - 1, v.jumpFrame)] || 0;
      v.jumpFrame++;
      if (v.jumpFrame >= arc.length) {
        v.jumpDy = 0;
        if (v.pokes >= 1 && v.stateTimer > 0) {
          v.state = 'runaway';
          v.vx = v.dir * 2.2;
          v.emote = 'sweat';
          v.emoteTimer = 14;
        } else {
          v.state = 'stroll';
          v.vx = v.dir * 0.6;
        }
      }
      continue;
    }

    if (v.state === 'trip') {
      if (v.stateTimer <= 0) {
        v.state = 'runaway';
        v.vx = (v.peekTree > v.x ? 2.4 : -2.4);
        v.dir = v.vx > 0 ? 1 : -1;
        v.stateTimer = 22;
      }
      continue;
    }

    if (v.state === 'runaway') {
      v.x += v.vx;
      if (v.pokes >= 2 && Math.abs(v.x - v.peekTree) < 5) {
        v.state = 'peek';
        v.vx = 0;
        v.stateTimer = 26;
      } else if (v.stateTimer <= 0 || v.x < 56 || v.x > VW - 16) {
        v.state = 'stroll';
        v.dir = v.x < 60 ? 1 : -1;
        v.vx = v.dir * 0.6;
      }
      v.x = Math.max(52, Math.min(VW - 12, v.x));
      continue;
    }

    if (v.state === 'peek' || v.state === 'angry') {
      if (v.stateTimer <= 0) {
        v.state = 'stroll';
        v.vx = (v.id === 0 ? 0.65 : -0.55);
      }
      continue;
    }

    // Check dropped ground prop inspection!
    if (valleyState.props.length > 0 && v.id === 0) {
      const pr = valleyState.props[0];
      if (Math.abs(v.x - pr.x) > 4) {
        v.dir = pr.x > v.x ? 1 : -1;
        v.x += v.dir * 1.1;
        if (!v.emote) {
          const r = requestSensoryReward({ source: 'valley', entityId: 'v0', tier: 1, focusActive: valleyState.focusActive });
          if (r.showEmote) { v.emote = 'question'; v.emoteTimer = 8; }
        }
      } else {
        valleyState.props.shift();
        const r = requestSensoryReward({ source: 'valley', entityId: 'v0', tier: 1, focusActive: valleyState.focusActive });
        if (r.showEmote) { v.emote = 'heart'; v.emoteTimer = 10; }
      }
      continue;
    }

    // Priority Task-Driven World Behaviors (Deep-Focus Shield suppresses Tier 0/1 random emotes)
    if (valleyState.focusActive) {
      v.state = 'study';
      v.vx = 0;
      v.emote = null;
      v.emoteTimer = 0;
      v.x += ((v.id === 0 ? 105 : 132) - v.x) * 0.15;
      continue;
    }
    if (valleyState.classSoon && v.id === 1) {
      v.state = 'stroll';
      v.vx = v.dir * 1.9;
      if (!v.emote) {
        const r = requestSensoryReward({ source: 'valley', entityId: 'v1', tier: 1, focusActive: false });
        if (r.showEmote) { v.emote = 'clock'; v.emoteTimer = 10; }
      }
    } else if (valleyState.overdueCount >= 2 && v.id === 0) {
      v.state = 'boulder';
      v.vx = v.dir * 0.35;
      if (valleyState.tick % 90 === 0) {
        const r = requestSensoryReward({ source: 'valley', entityId: 'v0', tier: 1, focusActive: false });
        if (r.showEmote) { v.emote = 'sweat'; v.emoteTimer = 9; }
      }
    } else {
      v.state = 'stroll';
      if (Math.abs(v.vx) < 0.3 || Math.abs(v.vx) > 1.2) v.vx = v.dir * 0.6;
      if (valleyState.tick % 120 === v.id * 60) {
        const r = requestSensoryReward({ source: 'valley', entityId: 'v' + v.id, tier: 1, focusActive: false });
        if (r.showEmote) {
          v.emote = s === 'spring' ? 'water' : s === 'summer' ? 'sparkle' : s === 'autumn' ? 'music' : 'heart';
          v.emoteTimer = 8;
        }
      }
    }

    v.x += v.vx;
    if (v.x < 56) { v.x = 56; v.dir = 1; v.vx = Math.abs(v.vx); }
    if (v.x > VW - 16) { v.x = VW - 16; v.dir = -1; v.vx = -Math.abs(v.vx); }
  }
}

export function renderValleyFrame() {
  const ctx = valleyState.ctx;
  if (!ctx) return;
  const s = getActiveValleySeason();
  const b = BIOMES[s];
  const lm = isLightMode();

  // Sky
  ctx.fillStyle = lm ? b.skyLight : b.sky;
  ctx.fillRect(0, 0, VW, FLOOR_Y);

  // Distant hills silhouette
  ctx.fillStyle = lm ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.05)';
  ctx.fillRect(0, 28, VW, FLOOR_Y - 28);
  ctx.fillRect(36, 22, 64, 8);
  ctx.fillRect(142, 20, 74, 10);

  // Night stars (Spring/Summer/Winter dark mode)
  if (!lm) {
    ctx.fillStyle = '#fde68a';
    [[64, 7], [116, 11], [154, 6], [202, 13], [224, 8]].forEach(([sx, sy], i) => {
      if ((valleyState.tick + i) % 9 !== 0) ctx.fillRect(sx, sy, 1, 1);
    });
  }

  // Ground turf + cobblestone
  ctx.fillStyle = b.turf;
  ctx.fillRect(0, FLOOR_Y, VW, VH - FLOOR_Y);
  ctx.fillStyle = b.turfAlt;
  for (let gx = 4; gx < VW; gx += 16) {
    ctx.fillRect(gx, FLOOR_Y + 1, 8, 2);
  }

  const world = valleyState.world;
  const tier = world ? world.prosperityTier : 0;
  const hearthStage = world ? world.hearthStage : 0;
  const cottageCol = world?.activeCottage?.color || (s === 'winter' ? '#e8f4fc' : '#b84237');

  // Prosperity Tier >= 1: Warm Hearth & Cobblestone Path
  if (tier >= 1) {
    ctx.fillStyle = lm ? '#b39573' : '#6e5746';
    for (let cx = 42; cx < 198; cx += 10) ctx.fillRect(cx, FLOOR_Y + 1, 7, 2);
  }

  // Prosperity Tier >= 2: Festive Eave Lights & Flowerboxes
  if (tier >= 2) {
    ctx.fillStyle = '#24150d';
    ctx.fillRect(46, 16, 134, 1);
    const lCols = ['#ffd166', '#ff4d6d', '#2dd4bf', '#a78bfa'];
    for (let lx = 52; lx < 176; lx += 12) {
      ctx.fillStyle = lCols[Math.abs(lx) % lCols.length];
      ctx.fillRect(lx, 17 + (lx % 24 === 0 ? 1 : 0), 2, 2);
    }
  }

  // Dynamic Active-Subject Cottage on left (tinted banner roof!)
  ctx.fillStyle = '#542c12';
  ctx.fillRect(14, FLOOR_Y - 14, 28, 14);
  ctx.fillStyle = '#e6c89a';
  ctx.fillRect(15, FLOOR_Y - 13, 26, 13);
  ctx.fillStyle = cottageCol;
  for (let i = 0; i < 8; i++) ctx.fillRect(12 + i, FLOOR_Y - 14 - i, 32 - i * 2, 1);
  // 3-Stage Central Study Hearth glow when FocusDock is running
  if (hearthStage > 0) {
    ctx.fillStyle = hearthStage >= 3 ? 'rgba(255,209,102,0.34)' : hearthStage === 2 ? 'rgba(255,180,90,0.24)' : 'rgba(255,160,80,0.16)';
    ctx.fillRect(110 - hearthStage * 4, FLOOR_Y - 14, 20 + hearthStage * 8, 14);
  }
  // Cottage door, glowing window & chimney smoke
  ctx.fillStyle = '#6e3d21';
  ctx.fillRect(20, FLOOR_Y - 8, 5, 8);
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(30, FLOOR_Y - 10, 6, 5);
  ctx.fillStyle = '#64748b';
  ctx.fillRect(34, FLOOR_Y - 25, 4, 8);
  const sy = (valleyState.tick >> 1) % 6;
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.fillRect(35, FLOOR_Y - 28 - sy, 2, 2);

  // Prosperity Tier >= 3: Seasonal Craft Stall
  if (tier >= 3) {
    ctx.fillStyle = '#8f5633';
    ctx.fillRect(52, FLOOR_Y - 9, 14, 9);
    ctx.fillStyle = cottageCol;
    ctx.fillRect(50, FLOOR_Y - 12, 18, 3);
  }

  // Prosperity Tier >= 4: Sleeping Valley Cat Nori + Dusk Lanterns!
  if (tier >= 4) {
    ctx.fillStyle = '#f97316';
    ctx.fillRect(14, FLOOR_Y - 3, 4, 3);
    ctx.fillRect(17, FLOOR_Y - 4, 2, 2);
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(202, FLOOR_Y - 12, 2, 2);
  }

  // Timetable Clocktower Landmark (Right side x=218)
  ctx.fillStyle = '#4f3524';
  ctx.fillRect(214, FLOOR_Y - 24, 14, 24);
  ctx.fillStyle = world?.clocktower?.status === 'waiting' ? '#6b4730' : '#fdf0d5';
  ctx.fillRect(217, FLOOR_Y - 20, 8, 8);
  if (world?.clocktower?.status !== 'waiting') {
    ctx.fillStyle = world?.clocktower?.status === 'class_soon' ? '#ffd166' : '#18141c';
    ctx.fillRect(220, FLOOR_Y - 18, 2, 4);
    ctx.fillRect(220, FLOOR_Y - 16, 4, 2);
  }

  // Two Seasonal Trees (shake if peeked behind!) + Lush Quest Sapling
  const p0 = valleyState.villagers[0]?.state === 'peek';
  const p1 = valleyState.villagers[1]?.state === 'peek';
  const isLush = Boolean(world?.lushTrees);
  drawTree(ctx, TREES[0], s, p0, isLush);
  drawTree(ctx, TREES[1], s, p1, isLush);
  if (isLush) drawTree(ctx, 128, s, false, true);

  // Seasonal Props (Autumn Pumpkin Crop Patch + Wheat, Winter Snowman + Campfire, Spring Sprouts, Summer Melon)
  if (s === 'autumn') {
    // Wheat & bright orange pumpkins for farming harvest!
    [108, 118, 128, 138].forEach((px, i) => {
      ctx.fillStyle = '#eab308';
      ctx.fillRect(px, FLOOR_Y - 6, 1, 6);
      ctx.fillRect(px - 1, FLOOR_Y - 7 + ((valleyState.tick >> 2) % 2), 3, 2);
      if (i % 2 === 0) {
        ctx.fillStyle = '#15803d';
        ctx.fillRect(px + 4, FLOOR_Y - 5, 2, 1);
        ctx.fillStyle = '#f97316';
        ctx.fillRect(px + 2, FLOOR_Y - 4, 5, 4);
      }
    });
  } else if (s === 'winter') {
    // Snowman
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(204, FLOOR_Y - 6, 6, 6);
    ctx.fillRect(205, FLOOR_Y - 10, 4, 4);
    ctx.fillStyle = '#f97316';
    ctx.fillRect(209, FLOOR_Y - 9, 2, 1);
    // Campfire
    ctx.fillStyle = '#542c12';
    ctx.fillRect(116, FLOOR_Y - 2, 8, 2);
    ctx.fillStyle = (valleyState.tick % 2 === 0) ? '#f97316' : '#ffd166';
    ctx.fillRect(118, FLOOR_Y - 5, 4, 3);
  } else if (s === 'spring') {
    [110, 124, 138].forEach((fx) => {
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(fx, FLOOR_Y - 3, 1, 3);
      ctx.fillStyle = '#f48fb1';
      ctx.fillRect(fx - 1, FLOOR_Y - 5, 3, 2);
    });
  } else if (s === 'summer') {
    // Watermelon stand / blanket
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(116, FLOOR_Y - 2, 12, 2);
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(120, FLOOR_Y - 5, 4, 3);
  }

  // Dropped Ground Props
  for (const pr of valleyState.props) {
    ctx.fillStyle = s === 'autumn' ? '#f97316' : s === 'winter' ? '#ffffff' : s === 'spring' ? '#f48fb1' : '#e12d39';
    ctx.fillRect(Math.round(pr.x - 2), FLOOR_Y - 4, 4, 4);
  }

  // Flying Snowballs
  for (const sb of valleyState.snowballs) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(Math.round(sb.x), Math.round(sb.y), 3, 3);
  }

  // Runaway Chicken
  if (valleyState.chicken.active) {
    const cx = Math.round(valleyState.chicken.x);
    const cy = FLOOR_Y - 5 - (valleyState.chicken.jumpT > 0 ? 7 : 0);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cx - 2, cy, 5, 4);
    ctx.fillStyle = '#e12d39';
    ctx.fillRect(cx - 1, cy - 1, 2, 1);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(cx - 3, cy + 1, 1, 1);
  }

  // Villagers
  for (const v of valleyState.villagers) {
    drawVillagerSprite(ctx, v, s);
  }

  // Seasonal Sky Particles
  ctx.fillStyle = b.particle;
  for (const pt of valleyState.particles) {
    ctx.fillRect(Math.round(pt.x), Math.round(pt.y), s === 'summer' ? 2 : 1, s === 'summer' ? 2 : 1);
  }

  // Confetti & Chimney Hearts
  for (const c of valleyState.confetti) {
    ctx.fillStyle = c.col;
    ctx.fillRect(Math.round(c.x), Math.round(c.y), 2, 2);
  }
  for (const h of valleyState.chimneyHearts) {
    ctx.fillStyle = '#ff4d6d';
    ctx.fillRect(h.x, h.y, 3, 2);
    ctx.fillRect(h.x + 1, h.y + 2, 1, 1);
  }
}

/**
 * Direct click/tap handler (also callable programmatically in tests!).
 * @param {number} vx Virtual X (0..240)
 * @param {number} vy Virtual Y (0..52)
 */
export function handleValleyClick(vx, vy) {
  const now = Date.now();
  // 1. Check Snowballs
  const sIdx = valleyState.snowballs.findIndex((sb) => Math.abs(sb.x - vx) < 8 && Math.abs(sb.y - vy) < 8);
  if (sIdx >= 0) {
    const sb = valleyState.snowballs.splice(sIdx, 1)[0];
    for (let i = 0; i < 6; i++) {
      valleyState.confetti.push({ x: sb.x, y: sb.y, vx: (i - 3) * 0.8, vy: -1.5, col: '#ffffff', life: 8 });
    }
    renderValleyFrame();
    return 'snowball';
  }
  // 2. Check Chicken
  if (valleyState.chicken.active && Math.abs(valleyState.chicken.x - vx) < 9 && vy >= FLOOR_Y - 12) {
    valleyState.chicken.jumpT = 6;
    renderValleyFrame();
    return 'chicken';
  }
  // 3. Check Villagers (Diminishing-returns poke decay!)
  for (const v of valleyState.villagers) {
    if (Math.abs(v.x - vx) <= 10 && vy >= FLOOR_Y - 22) {
      valleyState.pokesTotal++;
      playUiTick();
      const poke = recordPoke('v' + v.id, now);
      v.pokes = poke.count;
      v.lastPokeMs = now;
      v.dir = vx <= v.x ? 1 : -1;

      if (poke.stage === 'first') {
        v.state = 'jump';
        v.jumpFrame = 0;
        v.stateTimer = 18;
        if (poke.showEmote) {
          v.emote = 'bang';
          v.emoteTimer = 10;
        }
      } else if (poke.stage === 'trip') {
        v.state = 'trip';
        v.stateTimer = 7;
        v.peekTree = Math.abs(v.x - TREES[0]) < Math.abs(v.x - TREES[1]) ? TREES[0] : TREES[1];
        v.emote = null;
        v.emoteTimer = 0;
      } else {
        // De-escalates calmly to quiet resting posture instead of spamming angry jitters
        v.state = 'peek';
        v.vx = 0;
        v.stateTimer = 28;
        v.emote = null;
        v.emoteTimer = 0;
        v.caption = 'BUSY!';
        v.captionTimer = 12;
      }
      renderValleyFrame();
      return poke.stage;
    }
  }
  // 4. Check Cottage
  if (vx >= COTTAGE.x1 && vx <= COTTAGE.x2 && vy >= COTTAGE.y1) {
    valleyState.chimneyHearts.push({ x: 35, y: 12, life: 12 });
    renderValleyFrame();
    return 'cottage';
  }
  // 5. Check Trees
  for (const tx of TREES) {
    if (Math.abs(vx - tx) < 12 && vy >= 12 && vy <= FLOOR_Y) {
      for (let i = 0; i < 6; i++) {
        valleyState.confetti.push({ x: tx + (i - 3) * 3, y: 20, vx: (i - 3) * 0.4, vy: 0.8, col: BIOMES[getActiveValleySeason()].particle, life: 10 });
      }
      for (const v of valleyState.villagers) {
        if (Math.abs(v.x - tx) < 22) {
          v.state = 'jump'; v.jumpFrame = 0; v.stateTimer = 4;
          const r = requestSensoryReward({ source: 'valley', entityId: 'v' + v.id, tier: 1, focusActive: valleyState.focusActive });
          if (r.showEmote) { v.emote = 'shiver'; v.emoteTimer = 8; }
        }
      }
      renderValleyFrame();
      return 'tree';
    }
  }
  // 6. Empty Ground -> drop treat/prop for villager inspection
  valleyState.props.push({ x: Math.max(58, Math.min(VW - 18, Math.round(vx))) });
  renderValleyFrame();
  return 'prop';
}

function updateSeasonBadgeUI() {
  const pref = getValleySeasonPref();
  const active = getActiveValleySeason();
  for (const btn of valleyState.seasonButtons) {
    const mode = btn.getAttribute('data-season-mode');
    btn.classList.toggle('is-active', pref === mode);
    btn.setAttribute('aria-pressed', String(pref === mode));
  }
  if (valleyState.seasonTagEl) {
    const statusLine = valleyState.world ? ` · ${formatValleyStatus(valleyState.world, isZh())}` : '';
    valleyState.seasonTagEl.textContent = (isZh()
      ? (pref === 'auto' ? `每日轮换 · ${st(`valley_${active}`)}` : st(`valley_${active}`))
      : (pref === 'auto' ? `Daily · ${st(`valley_${active}`)}` : st(`valley_${active}`))) + statusLine;
  }
}

export function destroyStudyValley() {
  if (valleyState.timerId) {
    clearInterval(valleyState.timerId);
    valleyState.timerId = 0;
  }
  valleyState.running = false;
  valleyState.active = false;
}

export function getStudyValleyState() {
  return {
    active: valleyState.active,
    running: valleyState.running,
    season: getActiveValleySeason(),
    seasonPref: getValleySeasonPref(),
    tick: valleyState.tick,
    pokesTotal: valleyState.pokesTotal,
    villagerStates: valleyState.villagers.map((v) => v.state)
  };
}

/**
 * Render & start the slim interactive 4-Season Study Valley companion strip.
 */
export function renderStudyValleyStrip() {
  destroyStudyValley();
  valleyState.villagers = makeInitialVillagers();
  valleyState.props = [];
  valleyState.snowballs = [];
  valleyState.confetti = [];
  valleyState.chimneyHearts = [];
  valleyState.tick = 0;

  const canvas = el('canvas', {
    className: 'study-valley__canvas',
    width: VW,
    height: VH,
    'data-testid': 'study-valley-canvas',
    'aria-label': t('valley_title')
  });
  const ctx = canvas.getContext?.('2d') || null;
  if (ctx) ctx.imageSmoothingEnabled = false;

  canvas.addEventListener?.('click', (e) => {
    const rect = canvas.getBoundingClientRect?.();
    if (!rect || !rect.width || !rect.height) {
      handleValleyClick(valleyState.villagers[0].x, FLOOR_Y - 8);
      return;
    }
    const vx = ((e.clientX - rect.left) / rect.width) * VW;
    const vy = ((e.clientY - rect.top) / rect.height) * VH;
    handleValleyClick(vx, vy);
  });

  const seasonButtons = [
    el('button', {
      type: 'button',
      className: 'valley-pill',
      'data-testid': 'valley-season-btn',
      'data-season-mode': 'auto',
      'data-season': 'auto',
      title: isZh() ? '按日自动轮换四季' : 'Auto rotate daily',
      onClick: () => setValleySeasonOverride('auto')
    }, createPixelIcon('auto', 12), el('span', { text: isZh() ? '日轮' : 'Auto' })),
    ...VALLEY_SEASONS.map((s) => el('button', {
      type: 'button',
      className: 'valley-pill',
      'data-testid': 'valley-season-btn',
      'data-season-mode': s,
      'data-season': s,
      title: st(`valley_${s}`),
      onClick: () => setValleySeasonOverride(s)
    }, createPixelIcon(s, 12)))
  ];

  const fullMapBtn = el('button', {
    type: 'button',
    className: 'valley-pill',
    'data-testid': 'open-full-village-btn',
    title: isZh() ? '打开全屏像素村庄地图' : 'Open Full-Screen Village Map',
    onClick: () => {
      try { localStorage.setItem('sp_notes_mode', 'galaxy'); } catch (_) {}
      if (globalThis.location) globalThis.location.hash = '#notes';
    }
  }, createPixelIcon('village', 10), el('span', { text: isZh() ? '全屏村' : 'Full Map' }));

  const seasonTagEl = el('span', { className: 'study-valley__tag' });
  const bar = el('div', 'study-valley__bar',
    el('div', 'study-valley__title', createPixelIcon('village', 20), el('strong', { text: t('valley_title') }), seasonTagEl),
    el('div', 'study-valley__seasons', ...seasonButtons, fullMapBtn)
  );

  const stripEl = el('div', {
    className: 'card study-valley',
    'data-testid': 'study-valley-strip'
  }, bar, canvas);

  valleyState.canvas = canvas;
  valleyState.ctx = ctx;
  valleyState.stripEl = stripEl;
  valleyState.seasonButtons = seasonButtons;
  valleyState.seasonTagEl = seasonTagEl;
  valleyState.active = true;

  syncContextFromStore();
  updateSeasonBadgeUI();
  renderValleyFrame();

  const reduced = Boolean(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  if (!reduced) {
    valleyState.timerId = setInterval(() => {
      if (!valleyState.stripEl?.isConnected || globalThis.document?.hidden) {
        if (!valleyState.stripEl?.isConnected) destroyStudyValley();
        return;
      }
      stepSimulation();
      renderValleyFrame();
    }, TICK_MS);
    valleyState.running = true;
  }

  return stripEl;
}

globalThis.__notifyStudyValley = notifyStudyValleyEvent;
