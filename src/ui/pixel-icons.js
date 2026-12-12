/**
 * @fileoverview Shared 16-bit crispEdges SVG pixel-art icon sprites.
 * Zero glossy Unicode emojis — crisp integer pixel matrices only.
 */

const SVG_NS = 'http://www.w3.org/2000/svg';

const PIXEL_PALETTE = {
  K: '#18141c', // ink outline
  W: '#ffffff', // crisp highlight
  Y: '#ffd166', // gold / warm sun / bell
  O: '#f97316', // warm amber / flame / autumn orange
  R: '#e12d39', // festive berry / autumn red
  P: '#f48fb1', // spring cherry blossom pink
  L: '#fbcfe8', // light blossom petal
  G: '#22c55e', // leaf / spring green
  M: '#15803d', // deep forest green
  C: '#38bdf8', // crisp ice / calendar blue
  B: '#1d4ed8', // azure accent
  I: '#a5f3fc', // frost highlight
  N: '#8f5633', // oak / wood
  T: '#d6a36c', // parchment / sand / roof trim
  V: '#c084fc', // purple tag / arcane
  S: '#94a3b8'  // stone / steel
};

const SPRITES = {
  spring: {
    size: 12,
    rows: [
      '....KKKK....',
      '...KPPLPK...',
      '..KPWWWWPK..',
      '.KPWKKKKWPK.',
      'KPWKKYYKKWPK',
      'KPWKYYYYKWPK',
      '.KPWKKKKWPK.',
      '..KPPYYPPK..',
      '...KPKKPK...',
      '....KGGK....',
      '...KGMGGK...',
      '....KKKK....'
    ]
  },
  summer: {
    size: 12,
    rows: [
      '.....YY.....',
      '.Y...YY...Y.',
      '..Y.KKKK.Y..',
      '...KYYYYK...',
      '..KYYWWYYK..',
      'YYKYWWWWYKYY',
      'YYKYYYYYYKYY',
      '..KYYYYYYK..',
      '...KYYYYK...',
      '..Y.KKKK.Y..',
      '.Y...YY...Y.',
      '.....YY.....'
    ]
  },
  autumn: {
    size: 12,
    rows: [
      '.....KK.....',
      '....KORK....',
      '..KKORROKK..',
      '.KORRYYRROK.',
      '..KKORRROKK.',
      'KKOORYYRROOK',
      'KROOOYYOOORK',
      '.KKROYYORKK.',
      '...KROORK...',
      '....KORK....',
      '....KNNK....',
      '.....KK.....'
    ]
  },
  winter: {
    size: 12,
    rows: [
      '....W..W....',
      '..I..CC..I..',
      '...ICWWCI...',
      'W.ICWKKWCI.W',
      '.CCWCIICWCC.',
      '..KCIWWICK..',
      '..KCIWWICK..',
      '.CCWCIICWCC.',
      'W.ICWKKWCI.W',
      '...ICWWCI...',
      '..I..CC..I..',
      '....W..W....'
    ]
  },
  auto: {
    size: 12,
    rows: [
      '....KKKK....',
      '...KPPCGK...',
      '..KPPCCGGK..',
      '.KPPCCCCGGK.',
      'KKYYCCCCYYKK',
      'KYYYY..YYYYK',
      'KOYY....YYYK',
      'KKOORRRRYYKK',
      '.KOORRRRROK.',
      '..KOORRRROK.',
      '...KOOOOOK..',
      '....KKKK....'
    ]
  },
  book: {
    size: 10,
    rows: [
      '..KKKKKK..',
      '.KNNNNNNK.',
      '.KNYWWWNK.',
      '.KNNNNNNK.',
      '.KNWWWWWK.',
      '.KNTTTTTK.',
      '.KNWWWTWK.',
      '.KNTTTTTK.',
      '.KNNNNNNK.',
      '..KKKKKK..'
    ]
  },
  calendar: {
    size: 10,
    rows: [
      '..KK..KK..',
      '.KRRRRRRK.',
      '.KRRRRRRK.',
      '.KWWWWWWK.',
      '.KWCCWCCK.',
      '.KWWWWWWK.',
      '.KWCCWYYK.',
      '.KWWWWWWK.',
      '.KSSSSSSK.',
      '..KKKKKK..'
    ]
  },
  hourglass: {
    size: 10,
    rows: [
      '.KKKKKKKK.',
      '.KTTTTTTK.',
      '..KWWWWK..',
      '...KYYK...',
      '....KK....',
      '....KK....',
      '...KYYK...',
      '..KYYYYK..',
      '.KTTTTTTK.',
      '.KKKKKKKK.'
    ]
  },
  flame: {
    size: 10,
    rows: [
      '.....KK...',
      '....KORK..',
      '...KORK...',
      '..KORYOK..',
      '.KORYYYOK.',
      '.KORWWWWK.',
      '.KORYYYOK.',
      '..KOOOOK..',
      '...KKKK...',
      '..........'
    ]
  },
  tag: {
    size: 10,
    rows: [
      '.....KKKK.',
      '....KVVWWK',
      '...KVVVWK.',
      '..KVVVVVK.',
      '.KVVVVVK..',
      '.KVVVVVK..',
      '..KVVVK...',
      '...KVK....',
      '....K.....',
      '..........'
    ]
  },
  sparkle: {
    size: 10,
    rows: [
      '....KK....',
      '....YY....',
      '...YWWY...',
      '..YYWWYY..',
      'KYWWWWWWYK',
      '.YYWWWWYY.',
      '..YYWWYY..',
      '...YWWY...',
      '....YY....',
      '....KK....'
    ]
  },
  bolt: {
    size: 10,
    rows: [
      '.....KKKK.',
      '....KYYYK.',
      '...KYYWK..',
      '..KYYWKK..',
      '.KYYYYYYK.',
      '.KKKKYYYK.',
      '....KYYK..',
      '...KYYK...',
      '..KYKK....',
      '..KK......'
    ]
  },
  village: {
    size: 10,
    rows: [
      '.......KK.',
      '....KK.SK.',
      '...KRRKSK.',
      '..KRRRRRK.',
      '.KRRRRRRRK',
      'KKTTTTTTTKK',
      '.KTYYKNNK.',
      '.KTTTKNNK.',
      '.KTTTTTTK.',
      '.KKKKKKKK.'
    ]
  },
  confetti: {
    size: 10,
    rows: [
      '.R..Y...C.',
      '..R..K..C.',
      '...KKYK...',
      '..KRRYYK..',
      '.KROOYYYK.',
      '.KROYYYYK.',
      'KKOOOOOK..',
      '.KKKKKK...',
      '.G....V...',
      '..G....P..'
    ]
  },
  scroll: {
    size: 10,
    rows: [
      '..KKKKKKK.',
      '.KTTTTTTWK',
      '.KTPPPPWWK',
      '.KTPWWPPWK',
      '.KTWWWWWWK',
      '.KTPPPPWWK',
      '.KTTTTTTK.',
      'KWWWWWWK..',
      '.KKKKKK...',
      '..........'
    ]
  },
  play: {
    size: 10,
    rows: [
      '..KK......',
      '..KGGK....',
      '..KGGWK...',
      '..KGGGGK..',
      '..KGGGGWK.',
      '..KGGGGWK.',
      '..KGGGGK..',
      '..KGGWK...',
      '..KGGK....',
      '..KK......'
    ]
  },
  quest: {
    size: 10,
    rows: [
      '..KKKKKK..',
      '.KYYYYYYK.',
      '.KYKKKKYK.',
      '.KYKWWKYK.',
      '.KYKWWKYK.',
      '.KYKWWKYK.',
      '.KYKKKKYK.',
      '.KYKWWKYK.',
      '.KYYYYYYK.',
      '..KKKKKK..'
    ]
  },
  alarm: {
    size: 12,
    rows: [
      '.KK......KK.',
      'KYYK.KK.KYYK',
      'KYYKKKKKKYYK',
      '.KKYYYYYYKK.',
      '..KYYYYYYK..',
      '.KYWWKKWWYK.',
      '.KYWWKWWWYK.',
      '.KYWWKWWWYK.',
      '.KYWWWWKWYK.',
      '..KYYYYYYK..',
      '..KYYKKYYK..',
      '.KK......KK.'
    ]
  },
  alarmRing: {
    size: 12,
    rows: [
      'OKK......KKO',
      'KRRK.KK.KRRK',
      '.KKYYYYYYKK.',
      'OKYYYYYYYYKO',
      '.KYYYYYYYYK.',
      'OKYWWKKWWYKO',
      '.KYWWKWWWYK.',
      'OKYWWKWKWYKO',
      '.KYWWWWWWYK.',
      '..KYYYYYYK..',
      '.KKYYKKYYKK.',
      'KK........KK'
    ]
  }
};

export const PIXEL_ICON_NAMES = Object.keys(SPRITES);

/**
 * Render an integer-grid crispEdges inline SVG pixel sprite (works cleanly in DOM & SSR tests).
 * @param {string} name
 * @param {number} [size=14]
 * @returns {SVGElement}
 */
export function createPixelIcon(name, size = 14) {
  const spec = SPRITES[name] || SPRITES.sparkle;
  const n = spec.size;
  const doc = globalThis.document;
  const svg = doc.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', `0 0 ${n} ${n}`);
  svg.setAttribute('width', String(size));
  svg.setAttribute('height', String(size));
  svg.setAttribute('shape-rendering', 'crispEdges');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('class', `px-ico px-ico--${name}`);

  for (let y = 0; y < spec.rows.length; y++) {
    const row = spec.rows[y];
    let x = 0;
    while (x < row.length) {
      const ch = row[x];
      if (ch === '.' || !PIXEL_PALETTE[ch]) { x++; continue; }
      let span = 1;
      while (x + span < row.length && row[x + span] === ch) span++;
      const rect = doc.createElementNS(SVG_NS, 'rect');
      rect.setAttribute('x', String(x));
      rect.setAttribute('y', String(y));
      rect.setAttribute('width', String(span));
      rect.setAttribute('height', '1');
      rect.setAttribute('fill', PIXEL_PALETTE[ch]);
      svg.appendChild(rect);
      x += span;
    }
  }
  return svg;
}
