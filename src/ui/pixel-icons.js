/**
 * @fileoverview Shared 16-bit crispEdges SVG pixel-art icon sprites.
 * Zero glossy Unicode emojis — crisp integer pixel matrices only.
 */

import { el } from './dom.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

const PIXEL_PALETTE = {
  K: '#121318', // deep winter ink outline
  W: '#e6dfd1', // warm bone highlight
  Y: '#d4b06a', // tarnished brass / pale gold
  O: '#b57b45', // weathered amber / hearth glow
  R: '#9e2a35', // weathered garnet
  P: '#8f4f56', // dusty winter rose
  L: '#cbd5e1', // frost highlight
  G: '#245239', // silver pine green
  M: '#163826', // deep pine shadow
  C: '#7d96ad', // frost slate
  B: '#2b445e', // winter slate blue
  I: '#b8cadb', // crisp ice tint
  N: '#6e4930', // weathered timber
  T: '#c2a682', // parchment / stone trim
  V: '#7c6a96', // slate violet
  S: '#64748b'  // ash slate / steel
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
      '.I..Y...L.',
      '..Y..I..Y.',
      '.L.KYWK.I.',
      '..KYWWYK..',
      '.IYWWWWYI.',
      '..KYWWYK..',
      '.I.KYWK.L.',
      '..Y..I..Y.',
      '.S....I...',
      '..L....S..'
    ]
  },
  preserve: {
    size: 10,
    rows: [
      '..KKKKKK..',
      '.KRRRRRRK.',
      'KRRYYYYRRK',
      'KRYWWWWYRK',
      'KRYWKKWYRK',
      'KRYWWWWYRK',
      'KRRYYYYRRK',
      '.KRRRRRRK.',
      '..KRKKRK..',
      '..KK..KK..'
    ]
  },
  notifBell: {
    size: 16,
    rows: [
      '......KKKK......',
      '.....KYYYYK.....',
      '....KKWYYYKK....',
      '...KKWYOOYYKK...',
      '...KYWYYYYOYK...',
      '..KKYWWYYYOYKK..',
      '..KYWWYYYYYOYK..',
      '..KYYYYYYYYOYK..',
      '..KYYYYYYYOOYK..',
      '.KKYYYYYYOOYYKK.',
      '.KYYYYYYOOOYYOK.',
      'KKWWWWWWWWOOOOKK',
      'KOOOOOOOOOOOOONK',
      '.KKKKKKKKKKKKKK.',
      '.....KKYYKK.....',
      '......KKKK......'
    ]
  },
  avatarMale: {
    size: 10,
    rows: [
      '..KKKKKK..',
      '.KBBBBBBK.',
      '.KBBTTBBK.',
      '.KTTTTTTK.',
      '.KTKTTKTK.',
      '..KTTTTK..',
      '.KBBBBBBK.',
      'KBBWYYWBBK',
      'KBBWWWWBBK',
      '.KKKKKKKK.'
    ]
  },
  avatarFemale: {
    size: 10,
    rows: [
      '..KKKKKK..',
      '.KNRRRRNK.',
      'KNNTTTTNNK',
      'KNTTTTTTNK',
      'KNTKTTKTNK',
      'KNNTTTTNNK',
      '.KRRRRRRK.',
      'KRRWWWRRRK',
      'KRRWWRRRRK',
      '.KKKKKKKK.'
    ]
  },
  avatarUser: {
    size: 10,
    rows: [
      '..KKKKKK..',
      '.KSSSSSSK.',
      '.KSTTTTSK.',
      '.KSTKKTSK.',
      '.KTTTTTTK.',
      '..KTTTTK..',
      '.KCCCCCCK.',
      'KCCCCCCCCK',
      'KCCWWWWCCK',
      '.KKKKKKKK.'
    ]
  },
  forgotten: {
    size: 10,
    rows: [
      '..SSSS....',
      '.SS..SS...',
      '..S..SSS..',
      '...SSS..S.',
      '..SS..SS..',
      '.S..SSS...',
      '...SS..SS.',
      '....SSSS..',
      '.I...S..I.',
      '......S...'
    ]
  },
  decision: {
    size: 10,
    rows: [
      '.YY....TT.',
      '.YYY..TTT.',
      '..KKK.KK..',
      '..KYYKTK..',
      '...KYKK...',
      '...KYYK...',
      '...KYYK...',
      '...KYYK...',
      '..KTTTTK..',
      '..KKKKKK..'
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
  },
  instantNote: {
    size: 12,
    rows: [
      '.KKKKKKKK...',
      'KYYYYYYYK...',
      'KYWKKWYYKWK.',
      'KYYYYYYKWOK.',
      'KYKKKKKWOK..',
      'KYYYYYKWOK..',
      'KYKKKWWOK...',
      'KYYYYNOK....',
      'KYYYNOKKKKK.',
      'KYTTKK....K.',
      '.KKKKKKKKKK.',
      '............'
    ]
  },
  popout: {
    size: 10,
    rows: [
      '....KKKKKK',
      '....KWWWWK',
      '..KKKK.KWK',
      '.KWWKKWKWK',
      'KWKWWKWK..',
      'KWKWWK....',
      'KWKKKK.KK.',
      'KWWWWWWWK.',
      '.KKKKKKKK.',
      '..........'
    ]
  }
};

export const PIXEL_ICON_NAMES = Object.keys(SPRITES);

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

function renderPixelMatrixSvg(rows, sizePx, palette, cls) {
  const n = rows.length;
  const doc = globalThis.document;
  const svg = doc.createElementNS(SVG_NS, 'svg');
  const sa = (o, k, v) => o.setAttribute(k, String(v));
  sa(svg, 'viewBox', `0 0 ${n} ${n}`);
  sa(svg, 'width', sizePx);
  sa(svg, 'height', sizePx);
  sa(svg, 'shape-rendering', 'crispEdges');
  sa(svg, 'aria-hidden', 'true');
  sa(svg, 'class', cls);

  for (let y = 0; y < n; y++) {
    const row = rows[y];
    let x = 0;
    while (x < row.length) {
      const ch = row[x];
      const fill = palette[ch];
      if (!fill) { x++; continue; }
      let span = 1;
      while (x + span < row.length && row[x + span] === ch) span++;
      const rect = doc.createElementNS(SVG_NS, 'rect');
      sa(rect, 'x', x);
      sa(rect, 'y', y);
      sa(rect, 'width', span);
      sa(rect, 'height', 1);
      sa(rect, 'fill', fill);
      svg.appendChild(rect);
      x += span;
    }
  }
  return svg;
}

/**
 * Crisp 32x32 golden-framed pixel-art Landscape mark for `.brand__mark`.
 * @param {number} [sizePx]
 */
export function createPixelLandscapeMark(sizePx = 32) {
  return el('span', { className: 'brand__icon', 'data-testid': 'brand-landscape-mark', 'aria-hidden': 'true' },
    renderPixelMatrixSvg(LANDSCAPE_MARK_32X32, sizePx, LANDSCAPE_MARK_PALETTE, 'brand__icon-svg')
  );
}

/**
 * Render an integer-grid crispEdges inline SVG pixel sprite (works cleanly in DOM & SSR tests).
 * @param {string} name
 * @param {number} [size=10]
 * @returns {SVGElement}
 */
export function createPixelIcon(name, size = 10) {
  const spec = SPRITES[name] || SPRITES.sparkle;
  return renderPixelMatrixSvg(spec.rows, size, PIXEL_PALETTE, `px-ico px-ico--${name}`);
}
