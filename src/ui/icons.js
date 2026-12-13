/**
 * @fileoverview Pure SVG icon builder using SVGElement primitives (zero innerHTML).
 */

const NS = 'http://www.w3.org/2000/svg';

/** @type {Record<string, Array<[string, Record<string, string|number>]>>} */
export const ICON_DEFS = {
  // Threshold: austere stone portal / archway
  home: [
    ['path', { d: 'M3 20h18M5 20V6h14v14M9 20V10h6v10M7 6V4h10v2' }]
  ],
  valley: [
    ['path', { d: 'M2 20h20M4 20v-7l4-4 4 4v7M14 20v-5l3-4 3 4v5M8 16v4' }]
  ],
  // Decisions: hourglass / sundial meridian meeting at a decision point
  today: [
    ['path', { d: 'M6 4h12M6 20h12M7 4l5 8 5-8M7 20l5-8 5 8' }]
  ],
  // Burdens: sharp inscribed stone tablet
  tasks: [
    ['rect', { x: 4, y: 4, width: 16, height: 16 }],
    ['path', { d: 'M8 9h8M8 13h6M8 17h4' }]
  ],
  timetable: [
    ['rect', { x: 3, y: 4, width: 18, height: 16 }],
    ['path', { d: 'M3 10h18M9 4v16M15 4v16' }]
  ],
  // Memories: bound manuscript folio with ribbon
  notes: [
    ['path', { d: 'M5 3h10l4 4v14H5z' }],
    ['path', { d: 'M15 3v4h4M9 3v7l2-1.5L13 10V3M9 14h6M9 17h4' }]
  ],
  // Atelier: Architect's compass & plumb-line (zero generic AI sparkle stars)
  study: [
    ['path', { d: 'M12 3v3M5 20l7-14 7 14M7.5 14h9M12 10v9M10 19h4' }]
  ],
  calendar: [
    ['rect', { x: 3, y: 5, width: 18, height: 16 }],
    ['path', { d: 'M8 3v4M16 3v4M3 10h18' }]
  ],
  clock: [
    ['circle', { cx: 12, cy: 12, r: 8.5 }],
    ['path', { d: 'M12 7.5V12l3 2' }]
  ],
  play: [['polygon', { points: '7,5 19,12 7,19', fill: 'currentColor', stroke: 'none' }]],
  pause: [
    ['rect', { x: 7, y: 5, width: 3.5, height: 14, fill: 'currentColor', stroke: 'none' }],
    ['rect', { x: 13.5, y: 5, width: 3.5, height: 14, fill: 'currentColor', stroke: 'none' }]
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
  edit: [
    ['path', { d: 'M4 20h4l10-10-4-4L4 16z' }],
    ['path', { d: 'M14 6l4 4' }]
  ],
  chevronLeft: [['path', { d: 'M15 5l-7 7 7 7' }]],
  chevronRight: [['path', { d: 'M9 5l7 7-7 7' }]],
  calc: [
    ['rect', { x: 5, y: 3, width: 14, height: 18 }],
    ['path', { d: 'M8.5 7.5h7M8.5 12h.01M12 12h.01M15.5 12h.01M8.5 16h.01M12 16h.01M15.5 16h.01' }]
  ],
  cards: [
    ['rect', { x: 3, y: 7, width: 14, height: 12 }],
    ['path', { d: 'M7 7V3h13v12h-3' }]
  ],
  book: [
    ['path', { d: 'M4 4h15v16H4z' }],
    ['path', { d: 'M8 4v16M11 9h5' }]
  ],
  pen: [['path', { d: 'M12 20h9M16 4l4 4L8 20H4v-4z' }]],
  chart: [['path', { d: 'M4 20V9M10 20V4M16 20v-7M22 20H2' }]],
  cloud: [['path', { d: 'M6 18h12V11h-3V7H9v4H6z' }]],
  menu: [['path', { d: 'M4 7h16M4 12h16M4 17h16' }]],
  close: [['path', { d: 'M6 6l12 12M18 6L6 18' }]],
  grid: [
    ['rect', { x: 3, y: 3, width: 8, height: 8 }],
    ['rect', { x: 13, y: 3, width: 8, height: 8 }],
    ['rect', { x: 3, y: 13, width: 8, height: 8 }],
    ['rect', { x: 13, y: 13, width: 8, height: 8 }]
  ],
  command: [
    ['rect', { x: 4, y: 4, width: 5, height: 5 }],
    ['rect', { x: 15, y: 4, width: 5, height: 5 }],
    ['rect', { x: 4, y: 15, width: 5, height: 5 }],
    ['rect', { x: 15, y: 15, width: 5, height: 5 }],
    ['rect', { x: 9, y: 9, width: 6, height: 6 }]
  ],
  upload: [['path', { d: 'M12 16V4M7 9l5-5 5 5M4 20h16' }]],
  download: [['path', { d: 'M12 4v11M7 10l5 5 5-5M4 20h16' }]],
  eye: [
    ['path', { d: 'M2 12l5-6h10l5 6-5 6H7z' }],
    ['rect', { x: 10, y: 10, width: 4, height: 4 }]
  ],
  snow: [
    ['path', { d: 'M12 2v20M4 7l16 10M20 7L4 17' }],
    ['path', { d: 'M9.5 4.5L12 7l2.5-2.5M9.5 19.5L12 17l2.5 2.5M5 10l2.5-1.5L6.5 6M19 14l-2.5 1.5 1 2.5M19 10l-2.5-1.5 1-2.5M5 14l2.5 1.5L6.5 18' }]
  ],
  preserve: [
    ['rect', { x: 5, y: 4, width: 14, height: 16 }],
    ['path', { d: 'M9 12l2 2 4-4' }]
  ],
  forgotten: [
    ['path', { d: 'M4 8h10M7 12h13M5 16h8M17 6l3 3M20 6l-3 3' }]
  ],
  decision: [
    ['path', { d: 'M12 20v-7l-6-6M12 13l6-6M6 10V7h3M18 10V7h-3' }]
  ],
  silence: [
    ['path', { d: 'M4 12h16M7 7l10 10M17 7L7 17' }]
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
  svg.setAttribute('stroke-linecap', 'square');
  svg.setAttribute('stroke-linejoin', 'miter');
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
