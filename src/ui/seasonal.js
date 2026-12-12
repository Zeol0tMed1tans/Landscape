/**
 * @fileoverview Pixel Christmas Seasonal Touch — pure crispEdges SVG pixel sprites
 * (Santa hat, Christmas tree, holly sprig, and stepped 2.4 FPS Santa companion).
 */
import { clear, el } from './dom.js';
import { isZh, t } from '../core/i18n.js';
import { getSeasonalPref } from '../core/theme.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

const PALETTE = {
  K: '#18141c', // pixel dark outline
  R: '#e12d39', // festive bright crimson
  D: '#a61b29', // deep hat/coat/berry shade
  W: '#ffffff', // snow-white fur, beard & specular
  C: '#dce4ef', // fur shadow
  S: '#ffd4ac', // warm skin
  P: '#f48fb1', // rosy cheek
  E: '#14151a', // crisp pixel eye
  G: '#f6c445', // gold buckle & star
  Y: '#fde68a', // bright star/ornament glow
  B: '#26242c', // boots & belt
  T: '#2dd4bf', // festive sparkle / cyan ornament
  L: '#22c55e', // bright evergreen / holly highlight
  F: '#15803d', // mid forest pine
  M: '#0d4a26', // deep pine shadow
  N: '#784421', // warm wood trunk
  O: '#542c12'  // dark wood trunk
};

const LANDSCAPE_MARK_PALETTE = {
  a: '#21140e',
  b: '#e9d8a6',
  c: '#15100e',
  d: '#241b17',
  e: '#f5b841',
  f: '#d68c2f',
  g: '#38261e',
  h: '#543628',
  i: '#fff4d4',
  j: '#824226',
  k: '#b36229',
  l: '#7d9458',
  m: '#516942',
  n: '#334730',
  o: '#1f2b1f'
};

const LANDSCAPE_MARK_32X32 = [
  '................................',
  '................................',
  '................................',
  '........aaaaaaaaaaaaaaaa........',
  '......aabbbbbbbbbbbbbbbbaa......',
  '.....abbccccccccccccccccbba.....',
  '....abccddddddddddddddddccba....',
  '....abcdddbddddddddddddddcba....',
  '...aecddddddddddddddfefdddcea...',
  '...aeddddgdddddddddfeeefdddea...',
  '...aedddddhdddddddfebbiefddea...',
  '...aegggggggggggggeebiibeggea...',
  '...aeggggggjggggggfebbbbfggea...',
  '...aegggggjjkkkkfhhfeeefhhhea...',
  '...aehhhhjjjkkkkffhhfefhhhhea...',
  '...aehhhjjjkkkkkkffllllllhhea...',
  '...aehhhhagggggggahllmmmmmlea...',
  '...aellllageiieegalmmmmmmmmea...',
  '...aemmmmageeeiegammmmmmnmmea...',
  '...afmmmmaggfffggammmmmnnnmfa...',
  '...afmmmmmlllllllmmmmmmnnnmfa...',
  '...afmmllmmmmmmmmlllllnnnnnfa...',
  '...afnnnnmmmmmmmmmmmmmmmommfa...',
  '...afnnnnnnnnnnnnnnnnnnnnnnfa...',
  '....afnnnnoooooooooooonnnnfa....',
  '....affooooooooooooooooooffa....',
  '.....affooooooooooooooooffa.....',
  '......aaffffffffffffffffaa......',
  '........aaaaaaaaaaaaaaaa........',
  '................................',
  '................................',
  '................................'
];

const HAT_14X10 = [
  '..........KK..',
  '.........KWWK.',
  '.......KKKWWK.',
  '......KRRRRK..',
  '.....KRRRRRDK.',
  '....KRRRRRRRK.',
  '...KRRRRRRRDK.',
  '..KWWWWWWWWWWK',
  '..KCCCCCCCCCCK',
  '..KKKKKKKKKKKK'
];

const TREE_FRAMES = {
  a: [
    '.....GY.....',
    '....KGGK....',
    '....KLFK....',
    '...KLFFMK...',
    '...KLRFMK...',
    '..KLFGTFMK..',
    '...KFFMFK...',
    '..KLRFFMFK..',
    '.KLFFGYFFMK.',
    '..KFFTFMFK..',
    '.KLFRFFRFMK.',
    '.KKKKKKKKKK.',
    '....KNOK....',
    '....KKKK....'
  ],
  b: [
    '.....YG.....',
    '....KYGK....',
    '....KLFK....',
    '...KLFFMK...',
    '...KLYFMK...',
    '..KLFRTFMK..',
    '...KFFMFK...',
    '..KLTFFMFK..',
    '.KLFFGRFFMK.',
    '..KFFYFMFK..',
    '.KLFGFFTFMK.',
    '.KKKKKKKKKK.',
    '....KNOK....',
    '....KKKK....'
  ]
};

const HOLLY_12X8 = [
  '..KK....KK..',
  '.KLFK..KFLK.',
  'KLFMFKKFMFLK',
  'KFMKRRRRKMFK',
  '.KKKRWRRKKK.',
  '...KRDRRK...',
  '....KRRK....',
  '.....KK.....'
];

const SANTA_FRAMES = {
  idleA: [
    '.....KKKKKK.....',
    '....KRRRRRRK....',
    '...KRRRRRDWWK...',
    '..KWWWWWWWWWWK..',
    '..KSSSSSSSSSSK..',
    '..KSESSSSSSESK..',
    '..KPWWWWWWWWPK..',
    '...KWWWWWWWWK...',
    '...KRRRRRRRRK...',
    '..KWRRRRRRRRWK..',
    '..KWRKKGGKKRWK..',
    '...KRRRRDRRRK...',
    '...KWWWWWWWWK...',
    '....KBBKKBBK....',
    '...KBBBK.KBBBK..',
    '...KKKK...KKKK..'
  ],
  idleB: [
    '................',
    '.....KKKKKK.....',
    '....KRRRRRRK....',
    '...KRRRRRDWWK...',
    '..KWWWWWWWWWWK..',
    '..KSSSSSSSSSSK..',
    '..KSESSSSSSESK..',
    '..KPWWWWWWWWPK..',
    '..KWWWWWWWWWWK..',
    '.KWRRRRRRRRRRWK.',
    '..KWRKKGGKKRWK..',
    '...KRRRRDRRRK...',
    '...KWWWWWWWWK...',
    '....KBBKKBBK....',
    '...KBBBK.KBBBK..',
    '...KKKK...KKKK..'
  ],
  scuttle: [
    '................',
    '.....KKKKKK.....',
    '....KRRRRRRK....',
    '...KRRRRRDWWK...',
    '..KWWWWWWWWWWK..',
    '..KSSSSSSSSSSK..',
    '..KSESSSSSSESK..',
    '..KPWWWWWWWWPK..',
    '...KWWWWWWWWK...',
    '..KWRRRRRRRRWK..',
    '..KWRKKGGKKRWK..',
    '...KRRRRDRRRK...',
    '...KWWWWWWWWK...',
    '....KBBKKBBK....',
    '..KBBBK...KBBBK.',
    '..KKKK.....KKKK.'
  ],
  jump: [
    '..G..........G..',
    '.....KKKKKK.....',
    '.T..KRRRRRRK..T.',
    '.KKKRRRRRDWWKKK.',
    'KWKKWWWWWWWWKKWK',
    'KW.KSSSSSSSSK.WK',
    '...KSESSSSESK...',
    '...KWWWWWWWWK...',
    '...KRRRRRRRRK...',
    '...KRKKGGKKRK...',
    '...KRRRRDRRRK...',
    '...KWWWWWWWWK...',
    '....KBBKKBBK....',
    '...KBBBK.KBBBK..',
    '...KKKK...KKKK..',
    '................'
  ],
  wave: [
    '............G...',
    '.....KKKKKK..KK.',
    '....KRRRRRRKKWK.',
    '...KRRRRRDWWKRK.',
    '..KWWWWWWWWWWK..',
    '..KSSSSSSSSSSK..',
    '..KSESSSSSSESK..',
    '..KPWWWWWWWWPK..',
    '...KWWWWWWWWK...',
    '..KWRRRRRRRRK...',
    '..KWRKKGGKKRK...',
    '...KRRRRDRRRK...',
    '...KWWWWWWWWK...',
    '....KBBKKBBK....',
    '...KBBBK.KBBBK..',
    '...KKKK...KKKK..'
  ]
};

const QUIPS_EN = [
  'Ho ho ho! Stay sharp ✦',
  'Crisp focus, warm cocoa',
  'Finish 1 task → gift unlocked',
  'Calm sleigh pacing on ✦'
];

const QUIPS_ZH = [
  '圣诞快乐，保持专注 ✦',
  '稳住节奏，效率拉满',
  '完成一项任务再休息 ✦',
  '冬日专注模式已开启'
];

let idleTimer = null;
let reactTimers = [];
let visHandler = null;

/**
 * Render an integer-grid pixel sprite via pure SVG DOM (horizontal run-merged `<rect>`s).
 * @param {string[]} rows
 * @param {number} widthPx
 * @param {number} heightPx
 * @param {string} [cls]
 */
function createPixelSprite(rows, widthPx, heightPx, cls = '', palette = PALETTE) {
  const doc = globalThis.document;
  const h = rows.length;
  const w = rows[0]?.length || 16;
  const svg = doc.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
  svg.setAttribute('width', String(widthPx));
  svg.setAttribute('height', String(heightPx));
  svg.setAttribute('shape-rendering', 'crispEdges');
  svg.setAttribute('aria-hidden', 'true');
  if (cls) svg.setAttribute('class', cls);

  for (let y = 0; y < h; y++) {
    const line = rows[y];
    let x = 0;
    while (x < line.length) {
      const ch = line[x];
      const fill = palette[ch];
      if (!fill) {
        x++;
        continue;
      }
      let end = x + 1;
      while (end < line.length && line[end] === ch) end++;
      const rect = doc.createElementNS(SVG_NS, 'rect');
      rect.setAttribute('x', String(x));
      rect.setAttribute('y', String(y));
      rect.setAttribute('width', String(end - x));
      rect.setAttribute('height', '1');
      rect.setAttribute('fill', fill);
      svg.appendChild(rect);
      x = end;
    }
  }
  return svg;
}

/**
 * Cleanly release any idle/reaction timers and visibility listener across sidebar redraws.
 */
export function destroySeasonalLoop() {
  if (idleTimer !== null) {
    clearInterval(idleTimer);
    idleTimer = null;
  }
  for (const tid of reactTimers) clearTimeout(tid);
  reactTimers = [];
  if (visHandler && typeof globalThis.document?.removeEventListener === 'function') {
    globalThis.document.removeEventListener('visibilitychange', visHandler);
  }
  visHandler = null;
}

/**
 * Crisp 32x32 golden-framed pixel-art Landscape mark for `.brand__mark`.
 * @param {number} [sizePx]
 */
export function createPixelLandscapeMark(sizePx = 32) {
  return el('span', { className: 'brand__icon', 'data-testid': 'brand-landscape-mark', 'aria-hidden': 'true' },
    createPixelSprite(LANDSCAPE_MARK_32X32, sizePx, sizePx, 'brand__icon-svg', LANDSCAPE_MARK_PALETTE)
  );
}
export const createPixelBookQuill = createPixelLandscapeMark;

/**
 * Crisp 14x10 pixel-art Christmas hat perched on `.brand__mark`.
 */
export function createPixelSantaHat() {
  return el('span', { className: 'seasonal-hat', 'aria-hidden': 'true' },
    createPixelSprite(HAT_14X10, 26, 18, 'seasonal-hat__svg')
  );
}

/**
 * Crisp 12x14 pixel-art Christmas tree with golden star and glowing ornaments.
 */
export function createPixelTree() {
  return el('span', { className: 'seasonal-tree', 'data-testid': 'pixel-tree', 'aria-hidden': 'true' },
    createPixelSprite(TREE_FRAMES.a, 24, 28, 'seasonal-tree__svg')
  );
}

/**
 * Crisp 12x8 pixel-art holly leaves & berries for the topbar header.
 */
export function createPixelHolly() {
  return el('span', { className: 'seasonal-holly', 'aria-hidden': 'true' },
    createPixelSprite(HOLLY_12X8, 24, 16, 'seasonal-holly__svg')
  );
}

/**
 * Interactive low-FPS (~2.4 FPS) stepped Pixel Santa + Tree diorama widget for sidebar lower rail.
 */
export function createPixelSantaWidget() {
  destroySeasonalLoop();

  let tickStep = 0;
  let reacting = false;
  let quipIdx = -1;

  const captionEl = el('span', { className: 'seasonal-caption', text: t('santa_hint') });
  const treeEl = createPixelTree();
  const santaBtn = el('button', {
    type: 'button',
    className: 'seasonal-santa',
    'data-testid': 'pixel-santa',
    'data-state': 'idle',
    'aria-label': t('santa_hint'),
    title: t('santa_hint')
  });

  const setPose = (frameKey, dx = 0, dy = 0) => {
    clear(santaBtn);
    santaBtn.appendChild(createPixelSprite(SANTA_FRAMES[frameKey] || SANTA_FRAMES.idleA, 34, 34));
    santaBtn.style.transform = (dx || dy) ? `translate3d(${dx}px, ${dy}px, 0)` : 'none';
  };

  const setTreeFrame = (frameKey) => {
    clear(treeEl);
    treeEl.appendChild(createPixelSprite(TREE_FRAMES[frameKey] || TREE_FRAMES.a, 24, 28, 'seasonal-tree__svg'));
  };

  setPose('idleA', 0, 0);

  const reducedMotion = () => {
    try {
      return Boolean(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
    } catch (_) {
      return false;
    }
  };

  const stepIdle = () => {
    if (reacting || !getSeasonalPref()) return;
    if (globalThis.document?.hidden) return;
    tickStep = (tickStep + 1) % 8;
    // Discrete stepped rhythm: idle bob + occasional snappy 3px pixel scuttle + twinkling tree
    if (tickStep === 5) setPose('scuttle', -3, 0);
    else if (tickStep === 6) setPose('scuttle', 3, 0);
    else if (tickStep === 7) setPose('wave', 0, 0);
    else if (tickStep % 2 === 1) setPose('idleB', 0, 0);
    else setPose('idleA', 0, 0);

    setTreeFrame(tickStep % 2 === 1 ? 'b' : 'a');
  };

  const startIdle = () => {
    if (idleTimer !== null || !getSeasonalPref() || reducedMotion()) return;
    if (typeof globalThis.setInterval === 'function') {
      idleTimer = globalThis.setInterval(stepIdle, 420);
    }
  };

  let lastReactAt = 0;
  santaBtn.addEventListener('click', () => {
    const now = Date.now();
    if (lastReactAt && now - lastReactAt < 8000) return;
    lastReactAt = now;
    for (const tid of reactTimers) clearTimeout(tid);
    reactTimers = [];
    reacting = true;
    santaBtn.setAttribute('data-state', 'react');
    setTreeFrame('b');

    const quips = isZh() ? QUIPS_ZH : QUIPS_EN;
    quipIdx = (quipIdx + 1) % quips.length;
    captionEl.textContent = quips[quipIdx];

    if (reducedMotion()) {
      setPose('wave', 0, 0);
      reactTimers.push(setTimeout(() => {
        reacting = false;
        santaBtn.setAttribute('data-state', 'idle');
        setPose('idleA', 0, 0);
        setTreeFrame('a');
      }, 900));
      return;
    }

    const seq = [
      [0, 'idleB', 0, 1],
      [140, 'jump', 0, -5],
      [340, 'wave', 2, -2],
      [560, 'jump', -2, -4],
      [780, 'wave', 0, 0],
      [1050, 'idleA', 0, 0]
    ];
    for (let i = 0; i < seq.length; i++) {
      const [delay, frame, dx, dy] = seq[i];
      const isLast = i === seq.length - 1;
      const tid = setTimeout(() => {
        setPose(frame, dx, dy);
        if (isLast) {
          reacting = false;
          santaBtn.setAttribute('data-state', 'idle');
          setTreeFrame('a');
        }
      }, delay);
      reactTimers.push(tid);
    }
  });

  if (typeof globalThis.document?.addEventListener === 'function') {
    visHandler = () => {
      if (globalThis.document?.hidden) {
        if (idleTimer !== null) {
          clearInterval(idleTimer);
          idleTimer = null;
        }
      } else {
        startIdle();
      }
    };
    globalThis.document.addEventListener('visibilitychange', visHandler);
  }

  startIdle();

  return el('div', { className: 'seasonal-stage', 'data-testid': 'seasonal-stage' },
    el('div', 'seasonal-diorama', santaBtn, treeEl),
    el('div', 'seasonal-stage__text',
      el('strong', { className: 'seasonal-stage__title', text: '★ Pixel Xmas' }),
      captionEl
    )
  );
}
