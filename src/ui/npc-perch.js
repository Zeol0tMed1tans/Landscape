/**
 * @fileoverview Diegetic NPC Perches (Pip, Milo, Nori) & Quiet Seasonal Traces.
 * Anchors 1 compact 24x24 crispEdges SVG pixel companion flush atop a card's border rail
 * with calm click hops, contextual EN/ZH whispers, and poke-decay restraint.
 * Zero DOM HTML string sinks, zero Unicode emojis, zero layout overflow.
 */
import { el } from './dom.js';
import { isZh } from '../core/i18n.js';
import { getActiveValleySeason, getValleyPref } from '../core/valley-state.js';
import { recordPoke } from './reward-pacing.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

const BASE_PALETTE = {
  K: '#18141c',
  W: '#ffffff',
  S: '#f8cba6', // warm skin
  P: '#f48fb1', // rosy blush / spring blossom
  H: '#eab308', // straw hat brim / gold
  Y: '#facc15', // straw hat crown
  R: '#e12d39', // ribbon / maple / red shirt
  B: '#2563eb', // overalls
  G: '#22c55e', // leaf / pip vest
  M: '#15803d', // forest green
  T: '#8f5633', // oak / Milo hair
  N: '#d97706', // orange cat fur
  O: '#f97316', // pumpkin / autumn trace
  C: '#70d6ff', // frost / sky
  D: '#452312', // boots
  A: '#3b82f6'  // dynamic accent scarf placeholder
};

const PERCH_SPRITES = {
  pip: {
    idleA: [
      '....HHHHH...',
      '...HYYYYYH..',
      '...HRRRRRH..',
      '..KKKKKKKK..',
      '..KSSSSSSK..',
      '..KSKSKSKK..',
      '..KSPSSPKS..',
      '...KGGGGK...',
      '..KSBBBBSK..',
      '...KBBBBK...',
      '...KBBBBK...',
      '..KDD..DDK..'
    ],
    idleB: [
      '....HHHHH...',
      '...HYYYYYH..',
      '...HRRRRRH..',
      '..KKKKKKKK..',
      '..KSSSSSSK..',
      '..KSKSKSKK..',
      '..KSPSSPKS..',
      '..SKGGGGKS..',
      '..KKBBBBSK..',
      '...KBBBBK...',
      '...KBBBBK...',
      '...KDDKDDK..'
    ],
    wave: [
      '..SKHHHHH...',
      '.SSKYYYYYH..',
      '..SKRRRRRH..',
      '..KKKKKKKK..',
      '..KSSSSSSK..',
      '..KSKSKSKK..',
      '..KSPSSPKS..',
      '...KGGGGK...',
      '...KBBBBKS..',
      '...KBBBBK...',
      '...KBBBBK...',
      '..KDD..DDK..'
    ],
    rest: [
      '............',
      '............',
      '....HHHHH...',
      '...HYYYYYH..',
      '...HRRRRRH..',
      '..KKKKKKKK..',
      '..KSKSSKSK..',
      '..KGGGGGGK..',
      '..KBBBBBBK..',
      '..KBBBBBBK..',
      '.KDDD..DDDK.',
      '............'
    ]
  },
  milo: {
    idleA: [
      '...TTTTTT...',
      '..TTTTTTTT..',
      '..KSSSSSSK..',
      '..KSKSKSKK..',
      '..KAAAAAAK..',
      '..KAAAAKAK..',
      '..KSBBBBKS..',
      '...KBBBBK...',
      '..WWBBBBK...',
      '..WWBBBBK...',
      '...KDDKDDK..',
      '............'
    ],
    idleB: [
      '...TTTTTT...',
      '..TTTTTTTT..',
      '..KSSSSSSK..',
      '..KSKSKSKK..',
      '..KAAAAAAK..',
      '..KAAAAKAK..',
      '..KSBBBBKS..',
      '...KBBBBK...',
      '..WWBBBBK...',
      '..WWBBBBK...',
      '..KDD..DDK..',
      '............'
    ],
    wave: [
      '..SKTTTTT...',
      '.SSKTTTTTT..',
      '..SKSSSSSK..',
      '..KSKSKSKK..',
      '..KAAAAAAK..',
      '...KAAAKAK..',
      '...KBBBBKS..',
      '..WWBBBBK...',
      '..WWBBBBK...',
      '...KDDKDDK..',
      '............',
      '............'
    ],
    rest: [
      '............',
      '............',
      '...TTTTTT...',
      '..TTTTTTTT..',
      '..KSKSSKSK..',
      '..KAAAAAAK..',
      '..KBBBBBBK..',
      '..WWBBBBK...',
      '..KDD..DDK..',
      '............',
      '............',
      '............'
    ]
  },
  nori: {
    idleA: [
      '............',
      '............',
      '............',
      '..K..K......',
      '.KNNNNK.....',
      '.KNKNKNKKKK.',
      '.KNNNNNNNNNK',
      '.KNOOOOOONNK',
      '.KNNNNNNNNK.',
      '..KKKKKKKKK.',
      '............',
      '............'
    ],
    idleB: [
      '............',
      '............',
      '............',
      '..K..K......',
      '.KNNNNK.....',
      '.KNSNSNKKKK.',
      '.KNNNNNNNNNK',
      '.KNOOOOOONNK',
      '.KNNNNNNNNK.',
      '..KKKKKKKKK.',
      '............',
      '............'
    ],
    wave: [
      '............',
      '..K..K......',
      '.KNNNNK.....',
      '.KNKNKNK....',
      '.KNNNNNNKK..',
      '..KNNNNNNNK.',
      '..KNOOOONNK.',
      '.KNN..NNK...',
      '.KK....KK...',
      '............',
      '............',
      '............'
    ],
    rest: [
      '............',
      '............',
      '............',
      '..K..K......',
      '.KNNNNK.....',
      '.KNSNSNKKKK.',
      '.KNNNNNNNNNK',
      '.KNOOOOOONNK',
      '.KNNNNNNNNK.',
      '..KKKKKKKKK.',
      '............',
      '............'
    ]
  }
};

const TRACE_SPRITES = {
  spring: [
    '....PP....',
    '..PPLLPP..',
    '.PPLWWLPP.',
    '..PPLLPP..',
    '....PP....',
    '..........',
    '..PP......',
    '.PLLP.....',
    '..PP......',
    '..........'
  ],
  summer: [
    '....GG....',
    '..GGMMGG..',
    '..GWWWWG..',
    '..GGMMGG..',
    '....MM....',
    '....M.....',
    '...MM.....',
    '..........',
    '..........',
    '..........'
  ],
  autumn: [
    '....RR....',
    '..RORROR..',
    'RROOYYOORR',
    '.RROYYORR.',
    '...ROOR...',
    '....TT....',
    '....TT....',
    '..........',
    '..........',
    '..........'
  ],
  winter: [
    '.CC....CC.',
    'CCCC..CCCC',
    '.CC....CC.',
    '..........',
    '.....CC...',
    '....CCCC..',
    '.....CC...',
    '..........',
    '..CC......',
    '..........'
  ]
};

const perchState = {
  /** @type {Array<{ slot: string, character: string, btn: HTMLElement, svg: SVGElement, whisperEl: HTMLElement, whisperTimer: number, hopTimer: number, idleTimer: number, frameIdx: number, accentColor: string }>} */
  active: [],
  pokes: 0,
  whispers: 0
};

function renderMatrixSvg(rows, sizePx, accentColor = '', cls = '') {
  const doc = globalThis.document;
  const n = rows.length;
  const svg = doc.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', `0 0 ${n} ${n}`);
  svg.setAttribute('width', String(sizePx));
  svg.setAttribute('height', String(sizePx));
  svg.setAttribute('shape-rendering', 'crispEdges');
  svg.setAttribute('aria-hidden', 'true');
  if (cls) svg.setAttribute('class', cls);

  const pal = accentColor ? { ...BASE_PALETTE, A: accentColor } : BASE_PALETTE;
  for (let y = 0; y < n; y++) {
    const row = rows[y];
    let x = 0;
    while (x < row.length) {
      const ch = row[x];
      if (ch === '.' || !pal[ch]) { x++; continue; }
      let span = 1;
      while (x + span < row.length && row[x + span] === ch) span++;
      const rect = doc.createElementNS(SVG_NS, 'rect');
      rect.setAttribute('x', String(x));
      rect.setAttribute('y', String(y));
      rect.setAttribute('width', String(span));
      rect.setAttribute('height', '1');
      rect.setAttribute('fill', pal[ch]);
      svg.appendChild(rect);
      x += span;
    }
  }
  return svg;
}

function redrawSvg(svg, rows, accentColor) {
  while (svg.firstChild) svg.removeChild(svg.firstChild);
  const next = renderMatrixSvg(rows, Number(svg.getAttribute('width') || 24), accentColor);
  for (const ch of Array.from(next.children)) svg.appendChild(ch);
}

function resolveWhisperText(character, slot, resting, vState, zh) {
  if (resting) return zh ? '休息一下…' : 'Resting a moment...';
  if (slot === 'focus') return zh ? '正安静地陪你自习。' : 'Studying right beside you.';
  if (character === 'nori') return zh ? '安静的喘息角落。' : 'Quiet space to breathe.';
  if (character === 'milo') {
    const up = vState?.clocktower?.upcomingSubject;
    const m = vState?.clocktower?.minsUntil;
    if (up && m) {
      return zh ? `${up.name} ${m}分钟后上课，围巾已备好。` : `${up.name} in ${m}m - scarf ready.`;
    }
    return zh ? '课程开始时我会帮你盯紧时钟。' : "Whenever classes start, I'll watch the clock.";
  }
  return zh ? '记下一小行就够啦。' : 'One small line is enough.';
}

export function destroyNpcPerches(preserveFocus = false) {
  const kept = [];
  for (const entry of perchState.active) {
    if (preserveFocus && entry.slot === 'focus' && entry.btn?.isConnected) {
      kept.push(entry);
      continue;
    }
    if (entry.idleTimer) clearInterval(entry.idleTimer);
    if (entry.whisperTimer) clearTimeout(entry.whisperTimer);
    if (entry.hopTimer) clearTimeout(entry.hopTimer);
    entry.btn?.remove?.();
  }
  perchState.active = kept;
}

export function getNpcPerchState() {
  const viewEntry = perchState.active.find((x) => x.slot !== 'focus') || perchState.active[0] || null;
  return {
    activeSlot: viewEntry?.slot || null,
    character: viewEntry?.character || null,
    count: perchState.active.length,
    pokes: perchState.pokes,
    whispers: perchState.whispers
  };
}

/**
 * Mount a diegetic 24x24 pixel companion atop `hostEl`'s border rail.
 * Enforces max 1 active non-focus perch per view cleanly & obeys `getValleyPref()`.
 * @param {HTMLElement | null} hostEl
 * @param {{ character?: 'pip'|'milo'|'nori', slot?: string, accentColor?: string, season?: string, state?: any, onPoke?: (res: any) => void }} [opts]
 */
export function mountNpcPerch(hostEl, opts = {}) {
  if (!hostEl || !getValleyPref()) return null;
  const character = PERCH_SPRITES[opts.character] ? opts.character : 'pip';
  const slot = String(opts.slot || 'tasks');
  const accentColor = String(opts.accentColor || '');

  // Keep strictly max 1 view perch (or replace existing focus perch when re-mounting focus)
  if (slot === 'focus') {
    for (let i = perchState.active.length - 1; i >= 0; i--) {
      if (perchState.active[i].slot === 'focus') {
        const old = perchState.active.splice(i, 1)[0];
        if (old.idleTimer) clearInterval(old.idleTimer);
        old.btn?.remove?.();
      }
    }
  } else {
    destroyNpcPerches(true);
  }

  hostEl.classList?.add('npc-perch-host');
  const sprites = PERCH_SPRITES[character];
  const svg = renderMatrixSvg(sprites.idleA, 24, accentColor, 'npc-perch__svg');
  const whisperEl = el('span', { className: 'npc-perch__whisper', 'data-testid': 'npc-perch-whisper', role: 'status' });
  whisperEl.hidden = true;

  const entry = {
    slot,
    character,
    btn: null,
    svg,
    whisperEl,
    whisperTimer: 0,
    hopTimer: 0,
    idleTimer: 0,
    frameIdx: 0,
    accentColor
  };

  const label = character.charAt(0).toUpperCase() + character.slice(1);
  const btn = el('button', {
    type: 'button',
    className: 'npc-perch',
    'data-testid': `npc-perch-${character}`,
    'data-character': character,
    'data-slot': slot,
    'aria-label': label,
    onClick: (e) => {
      e.stopPropagation?.();
      perchState.pokes++;
      const poke = recordPoke(`perch_${character}`);
      const resting = poke.stage === 'calm_rest';
      redrawSvg(svg, resting ? sprites.rest : sprites.wave, accentColor);
      btn.setAttribute('data-hop', resting ? '0' : '1');
      if (entry.hopTimer) clearTimeout(entry.hopTimer);
      entry.hopTimer = setTimeout(() => {
        btn.setAttribute('data-hop', '0');
        redrawSvg(svg, resting ? sprites.rest : sprites.idleA, accentColor);
      }, 360);

      whisperEl.textContent = resolveWhisperText(character, slot, resting, opts.state, isZh());
      whisperEl.hidden = false;
      perchState.whispers++;
      if (entry.whisperTimer) clearTimeout(entry.whisperTimer);
      entry.whisperTimer = setTimeout(() => {
        whisperEl.hidden = true;
      }, 2600);
      opts.onPoke?.({ ...poke, whisper: whisperEl.textContent });
    }
  }, svg, whisperEl);

  entry.btn = btn;
  hostEl.appendChild(btn);
  perchState.active.push(entry);

  // Calm ~2.5 FPS idle frame swap (completely still during Focus or reduced motion!)
  const reduced = Boolean(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  if (!reduced && slot !== 'focus' && typeof globalThis.setInterval === 'function') {
    entry.idleTimer = setInterval(() => {
      if (!btn.isConnected || globalThis.document?.hidden) {
        if (!btn.isConnected) {
          clearInterval(entry.idleTimer);
          entry.idleTimer = 0;
        }
        return;
      }
      entry.frameIdx = 1 - entry.frameIdx;
      if (btn.getAttribute('data-hop') !== '1') {
        redrawSvg(svg, entry.frameIdx ? sprites.idleB : sprites.idleA, accentColor);
      }
    }, 420);
  }

  return btn;
}

/**
 * Stamp a subtle static 10x10 seasonal corner trace onto secondary cards.
 * @param {HTMLElement | null} hostEl
 * @param {string} [season]
 */
export function mountSeasonalTrace(hostEl, season) {
  if (!hostEl || !getValleyPref()) return null;
  const active = TRACE_SPRITES[season] ? season : getActiveValleySeason();
  hostEl.classList?.add('npc-perch-host');
  const svg = renderMatrixSvg(TRACE_SPRITES[active], 10, '', 'npc-trace');
  hostEl.appendChild(svg);
  return svg;
}
