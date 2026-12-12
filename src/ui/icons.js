/**
 * @fileoverview Pure SVG icon builder using SVGElement primitives (zero innerHTML).
 */

const NS = 'http://www.w3.org/2000/svg';

/** @type {Record<string, Array<[string, Record<string, string|number>]>>} */
export const ICON_DEFS = {
  home: [
    ['path', { d: 'M3 10.5L12 3l9 7.5V20a1 1 0 01-1 1h-5.5v-6h-5v6H4a1 1 0 01-1-1z' }]
  ],
  valley: [
    ['path', { d: 'M3 20h18M5 20v-7l4-3.5 4 3.5V20M15 20v-4l3-4 3 4v4M9 17v3' }]
  ],
  today: [
    ['circle', { cx: 12, cy: 12, r: 4.5 }],
    ['path', { d: 'M12 2v2.5M12 19.5V22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M2 12h2.5M19.5 12H22M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8' }]
  ],
  tasks: [
    ['rect', { x: 4, y: 4, width: 16, height: 16, rx: 3 }],
    ['path', { d: 'M8.5 12l2.5 2.5L16 9.5' }]
  ],
  timetable: [
    ['rect', { x: 3, y: 4, width: 18, height: 16, rx: 2.5 }],
    ['path', { d: 'M3 10h18M9 4v16M15 4v16' }]
  ],
  notes: [
    ['path', { d: 'M6 3h9l5 5v13H6z' }],
    ['path', { d: 'M15 3v5h5M9 13h6M9 17h4' }]
  ],
  study: [
    ['path', { d: 'M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z' }],
    ['path', { d: 'M18.5 15.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z' }]
  ],
  calendar: [
    ['rect', { x: 3, y: 5, width: 18, height: 16, rx: 3 }],
    ['path', { d: 'M8 3v4M16 3v4M3 10h18' }]
  ],
  clock: [
    ['circle', { cx: 12, cy: 12, r: 8.5 }],
    ['path', { d: 'M12 7.5V12l3 2' }]
  ],
  play: [['polygon', { points: '7,5 19,12 7,19', fill: 'currentColor', stroke: 'none' }]],
  pause: [
    ['rect', { x: 7, y: 5, width: 3.5, height: 14, rx: 1, fill: 'currentColor', stroke: 'none' }],
    ['rect', { x: 13.5, y: 5, width: 3.5, height: 14, rx: 1, fill: 'currentColor', stroke: 'none' }]
  ],
  check: [['path', { d: 'M5 12.5l4.5 4.5L19 7' }]],
  plus: [['path', { d: 'M12 5v14M5 12h14' }]],
  search: [
    ['circle', { cx: 11, cy: 11, r: 6.5 }],
    ['path', { d: 'M20 20l-4.2-4.2' }]
  ],
  settings: [
    ['circle', { cx: 12, cy: 12, r: 3 }],
    ['path', { d: 'M12 2.5v2M12 19.5v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2.5 12h2M19.5 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4' }]
  ],
  star: [['path', { d: 'M12 4l2.5 5.2 5.5.8-4 3.9 1 5.5-5-2.7-5 2.7 1-5.5-4-3.9 5.5-.8z' }]],
  starFilled: [['path', { d: 'M12 4l2.5 5.2 5.5.8-4 3.9 1 5.5-5-2.7-5 2.7 1-5.5-4-3.9 5.5-.8z', fill: 'currentColor' }]],
  trash: [['path', { d: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13' }]],
  edit: [
    ['path', { d: 'M4 20h4l10-10-4-4L4 16z' }],
    ['path', { d: 'M14 6l4 4' }]
  ],
  chevronDown: [['path', { d: 'M6 9l6 6 6-6' }]],
  chevronLeft: [['path', { d: 'M15 5l-7 7 7 7' }]],
  chevronRight: [['path', { d: 'M9 5l7 7-7 7' }]],
  calc: [
    ['rect', { x: 5, y: 3, width: 14, height: 18, rx: 2.5 }],
    ['path', { d: 'M8.5 7.5h7M8.5 12h.01M12 12h.01M15.5 12h.01M8.5 16h.01M12 16h.01M15.5 16h.01' }]
  ],
  cards: [
    ['rect', { x: 3, y: 7, width: 14, height: 12, rx: 2.5 }],
    ['path', { d: 'M7 7V5a2 2 0 012-2h9a2 2 0 012 2v10a2 2 0 01-2 2h-2' }]
  ],
  book: [
    ['path', { d: 'M4 5.5A2.5 2.5 0 016.5 3H19v16H6.5A2.5 2.5 0 004 21.5z' }],
    ['path', { d: 'M4 5.5v16' }]
  ],
  pen: [['path', { d: 'M12 20h9M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4z' }]],
  chart: [['path', { d: 'M4 20V9M10 20V4M16 20v-7M22 20H2' }]],
  cloud: [['path', { d: 'M7 18h10a4 4 0 000-8 5.5 5.5 0 00-10.6 1.6A3.5 3.5 0 007 18z' }]],
  menu: [['path', { d: 'M4 7h16M4 12h16M4 17h16' }]],
  close: [['path', { d: 'M6 6l12 12M18 6L6 18' }]],
  grid: [
    ['rect', { x: 3, y: 3, width: 8, height: 8, rx: 2 }],
    ['rect', { x: 13, y: 3, width: 8, height: 8, rx: 2 }],
    ['rect', { x: 3, y: 13, width: 8, height: 8, rx: 2 }],
    ['rect', { x: 13, y: 13, width: 8, height: 8, rx: 2 }]
  ],
  command: [['path', { d: 'M7 9a2 2 0 110-4 2 2 0 012 2v10a2 2 0 11-2-2h10a2 2 0 11-2 2V7a2 2 0 112 2H7z' }]],
  arrowLeft: [['path', { d: 'M15 5l-7 7 7 7' }]],
  arrowRight: [['path', { d: 'M9 5l7 7-7 7' }]],
  upload: [['path', { d: 'M12 16V4M7 9l5-5 5 5M4 20h16' }]],
  download: [['path', { d: 'M12 4v11M7 10l5 5 5-5M4 20h16' }]],
  eye: [
    ['path', { d: 'M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12z' }],
    ['circle', { cx: 12, cy: 12, r: 2.8 }]
  ],
  snow: [
    ['path', { d: 'M12 2v20M4 7l16 10M20 7L4 17' }],
    ['path', { d: 'M9.5 4.5L12 7l2.5-2.5M9.5 19.5L12 17l2.5 2.5M5 10l2.5-1.5L6.5 6M19 14l-2.5 1.5 1 2.5M19 10l-2.5-1.5 1-2.5M5 14l2.5 1.5L6.5 18' }]
  ]
};

/**
 * Create a crisp inline SVG element.
 * @param {string} name
 * @param {number} [size]
 * @returns {SVGElement}
 */
export function icon(name, size = 18) {
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('width', String(size));
  svg.setAttribute('height', String(size));
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '1.9');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');

  const specs = ICON_DEFS[name] || ICON_DEFS.grid;
  for (const [tag, attrs] of specs) {
    const child = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) {
      child.setAttribute(k, String(v));
    }
    svg.appendChild(child);
  }
  return svg;
}
