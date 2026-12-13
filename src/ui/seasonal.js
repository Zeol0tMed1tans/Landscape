/**
 * @fileoverview Pixel Christmas Seasonal Touch — pure crispEdges SVG pixel sprites
 * (Santa hat, Christmas tree, holly sprig, and stepped 2.4 FPS Santa companion).
 */
import { clear, el } from './dom.js';
import { createPixelLandscapeMark } from './pixel-icons.js';
import { isZh, t } from '../core/i18n.js';
import { getSeasonalPref } from '../core/theme.js';

export { createPixelLandscapeMark };

const SVG_NS = 'http://www.w3.org/2000/svg';

const PALETTE = {
  K: '#121318', // deep winter ink outline
  R: '#7a1c24', // weathered claret-oxblood cloak
  D: '#4a1016', // deep claret coat shadow
  W: '#e2e8f0', // pale frost-white trim & snow highlight
  C: '#cbd5e1', // frost-ash fur & snow shade
  S: '#d8c2ab', // weathered winter skin
  P: '#8f4f56', // subdued cold cheek
  E: '#14151a', // crisp pixel eye
  G: '#d4b06a', // tarnished brass lantern frame & solstice star
  Y: '#fef08a', // warm ember lantern glow
  B: '#1e2028', // charcoal boots & belt
  T: '#e9d8a6', // pale-gold solstice glint
  L: '#245239', // frost-dusted silver pine highlight
  F: '#163826', // dark silver pine midtone
  M: '#0d2217', // deep pine shadow
  N: '#5b3c28', // weathered timber trunk
  O: '#3a2417'  // dark timber trunk
};

const HAT_14X10 = [
  '..........KK..',
  '.........KCCK.',
  '.......KKKCCK.',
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
    '....KCFK....',
    '...KCFCMK...',
    '...KLFMMK...',
    '..KCCFYFMK..',
    '...KFFMFK...',
    '..KLCCFFMK..',
    '.KLFFGFCMK..',
    '..KFCFMFK...',
    '.KCFFCCFMK..',
    '.KKKKKKKKKK.',
    '....KNOK....',
    '....KKKK....'
  ],
  b: [
    '.....TG.....',
    '....KTGK....',
    '....KCFK....',
    '...KCFCMK...',
    '...KLFCMK...',
    '..KLCFTFMK..',
    '...KFFMFK...',
    '..KLCCFMFK..',
    '.KLFCCFMMK..',
    '..KFGFMFK...',
    '.KCFCCFFMK..',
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
  '.KKKRCWRKKK.',
  '...KRDRRK...',
  '....KRRK....',
  '.....KK.....'
];

const SANTA_FRAMES = {
  idleA: [
    '.....KKKKKK.....',
    '....KRRRRRRK....',
    '...KRRRRRDCCK...',
    '..KCCCCCCCCCCK..',
    '..KSSSSSSSSSSK..',
    '..KSESSSSSSESK..',
    '..KPCCCCCCCCPK..',
    '...KCCCCCCCCK...',
    '...KRRRRRRRRK...',
    '..KCRRRRRRRRDK..',
    '..KCRKKGGKKRKK..',
    '...KRRRRDRRYGYK.',
    '...KCCCCCCCCGYK.',
    '....KBBKKBBK.K..',
    '...KBBBK.KBBBK..',
    '...KKKK...KKKK..'
  ],
  idleB: [
    '................',
    '.....KKKKKK.....',
    '....KRRRRRRK....',
    '...KRRRRRDCCK...',
    '..KCCCCCCCCCCK..',
    '..KSSSSSSSSSSK..',
    '..KSESSSSSSESK..',
    '..KPCCCCCCCCPK..',
    '..KCCCCCCCCCCK..',
    '.KCRRRRRRRRRDK..',
    '..KCRKKGGKKRKK..',
    '...KRRRRDRRTYTK.',
    '...KCCCCCCCCGYK.',
    '....KBBKKBBK.K..',
    '...KBBBK.KBBBK..',
    '...KKKK...KKKK..'
  ],
  scuttle: [
    '................',
    '.....KKKKKK.....',
    '....KRRRRRRK....',
    '...KRRRRRDCCK...',
    '..KCCCCCCCCCCK..',
    '..KSSSSSSSSSSK..',
    '..KSESSSSSSESK..',
    '..KPCCCCCCCCPK..',
    '...KCCCCCCCCK...',
    '..KCRRRRRRRRDK..',
    '..KCRKKGGKKRKK..',
    '...KRRRRDRRKGK..',
    '...KCCCCCCCCGYK.',
    '....KBBKKBBK.K..',
    '..KBBBK...KBBBK.',
    '..KKKK.....KKKK.'
  ],
  jump: [
    '..T..........T..',
    '.....KKKKKK.....',
    '.W..KRRRRRRK..G.',
    '.KKKRRRRRDCCKKK.',
    'KCKKCCCCCCCCKKGK',
    'KC.KSSSSSSSSK.YK',
    '...KSESSSSESK.K.',
    '...KCCCCCCCCK...',
    '...KRRRRRRRRK...',
    '...KRKKGGKKRK...',
    '...KRRRRDRRRK...',
    '...KCCCCCCCCK...',
    '....KBBKKBBK....',
    '...KBBBK.KBBBK..',
    '...KKKK...KKKK..',
    '................'
  ],
  wave: [
    '............G...',
    '.....KKKKKK.YYK.',
    '....KRRRRRRKGYK.',
    '...KRRRRRDCCKRK.',
    '..KCCCCCCCCCCK..',
    '..KSSSSSSSSSSK..',
    '..KSESSSSSSESK..',
    '..KPCCCCCCCCPK..',
    '...KCCCCCCCCK...',
    '..KCRRRRRRRRK...',
    '..KCRKKGGKKRK...',
    '...KRRRRDRRRK...',
    '...KCCCCCCCCK...',
    '....KBBKKBBK....',
    '...KBBBK.KBBBK..',
    '...KKKK...KKKK..'
  ]
};

const QUIPS_EN = [
  'Snow buries what you choose not to carry.',
  'Midwinter keeps only what was preserved.',
  'The longest night asks for one quiet decision.',
  'Cold air, still lantern. Nothing else is owed.'
];

const QUIPS_ZH = [
  '大雪会掩埋你决定不再背负的事。',
  '隆冬只留存被郑重封存之物。',
  '最长的冬夜，只待一次安静的抉择。',
  '寒夜灯微，无债相逼。'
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
 * Crisp 14x10 pixel-art Christmas hat perched on `.brand__mark`.
 */
export function createPixelSantaHat() {
  return el('span', { className: 'seasonal-hat', 'aria-hidden': 'true' },
    createPixelSprite(HAT_14X10, 28, 20, 'seasonal-hat__svg')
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
    santaBtn.appendChild(createPixelSprite(SANTA_FRAMES[frameKey] || SANTA_FRAMES.idleA, 32, 32));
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
