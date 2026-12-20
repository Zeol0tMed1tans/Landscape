/**
 * @fileoverview Pure SVG icon builder using SVGElement primitives (zero innerHTML).
 */

const NS = 'http://www.w3.org/2000/svg';

/** @type {Record<string, Array<[string, Record<string, string|number>]>>} */
export const ICON_DEFS = {
  // Home: clean geometric house
  home: [
    ['path', { d: 'M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5.5v-6.5h-5V21H4a1 1 0 0 1-1-1z' }]
  ],
  valley: [
    ['path', { d: 'M3 19h18M4 19l5-8 4 5 3-4 4 7' }]
  ],
  // Today: clean sun/focus ring
  today: [
    ['circle', { cx: 12, cy: 12, r: 4.5 }],
    ['path', { d: 'M12 2.5v2M12 19.5v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2.5 12h2M19.5 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4' }]
  ],
  // Tasks: clean rounded checklist card
  tasks: [
    ['rect', { x: 4, y: 4, width: 16, height: 16, rx: 3 }],
    ['path', { d: 'M8 9.5l1.5 1.5L12 8.5M14 9.5h3M8 14.5h9' }]
  ],
  timetable: [
    ['rect', { x: 3, y: 4, width: 18, height: 16, rx: 3 }],
    ['path', { d: 'M3 10h18M9 4v16M15 4v16' }]
  ],
  // Notes: clean document sheet
  notes: [
    ['path', { d: 'M6 3h9l4 4v13a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z' }],
    ['path', { d: 'M14 3v5h5M8.5 13h7M8.5 16.5h5' }]
  ],
  // Tools: clean 4-tile grid
  study: [
    ['rect', { x: 4, y: 4, width: 7, height: 7, rx: 2 }],
    ['rect', { x: 13, y: 4, width: 7, height: 7, rx: 2 }],
    ['rect', { x: 4, y: 13, width: 7, height: 7, rx: 2 }],
    ['rect', { x: 13, y: 13, width: 7, height: 7, rx: 2 }]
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
    ['rect', { x: 5, y: 3, width: 14, height: 18, rx: 2.5 }],
    ['path', { d: 'M8.5 7.5h7M8.5 12h.01M12 12h.01M15.5 12h.01M8.5 16h.01M12 16h.01M15.5 16h.01' }]
  ],
  cards: [
    ['rect', { x: 3, y: 7, width: 14, height: 12, rx: 2.5 }],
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
    ['rect', { x: 3, y: 3, width: 8, height: 8, rx: 2 }],
    ['rect', { x: 13, y: 3, width: 8, height: 8, rx: 2 }],
    ['rect', { x: 3, y: 13, width: 8, height: 8, rx: 2 }],
    ['rect', { x: 13, y: 13, width: 8, height: 8, rx: 2 }]
  ],
  command: [
    ['rect', { x: 4, y: 4, width: 5, height: 5, rx: 1.5 }],
    ['rect', { x: 15, y: 4, width: 5, height: 5, rx: 1.5 }],
    ['rect', { x: 4, y: 15, width: 5, height: 5, rx: 1.5 }],
    ['rect', { x: 15, y: 15, width: 5, height: 5, rx: 1.5 }],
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
  ],
  bell: [
    ['path', { d: 'M18 8a6 6 0 1 0-12 0c0 7-3 8-3 8h18s-3-1-3-8' }],
    ['path', { d: 'M10 19a2 2 0 0 0 4 0' }]
  ],
  user: [
    ['circle', { cx: 12, cy: 8, r: 4 }],
    ['path', { d: 'M5 20a7 7 0 0 1 14 0' }]
  ],
  sticky: [
    ['path', { d: 'M5 4h14v11l-5 5H5z' }],
    ['path', { d: 'M14 15v5M14 15h5' }]
  ],
  popout: [
    ['path', { d: 'M14 4h6v6M10 14L20 4' }],
    ['path', { d: 'M18 13v6H5V6h6' }]
  ],
  tag: [
    ['path', { d: 'M4 12V4h8l8 8-8 8-8-8z' }],
    ['circle', { cx: 8.5, cy: 8.5, r: 1.3, fill: 'currentColor', stroke: 'none' }]
  ],
  sparkle: [
    ['path', { d: 'M12 3l2.1 6.4L20.5 12l-6.4 2.6L12 21l-2.1-6.4L3.5 12l6.4-2.6z' }]
  ],
  bolt: [
    ['polygon', { points: '13,2 4,14 11,14 10,22 20,10 13,10' }]
  ],
  hourglass: [
    ['path', { d: 'M6 3h12M6 21h12' }],
    ['path', { d: 'M7 3v4l5 5 5-5V3M7 21v-4l5-5 5 5v4' }]
  ],
  flame: [
    ['path', { d: 'M12 3c3 3.5 6 6.5 6 10.5a6 6 0 1 1-12 0c0-2.5 1.3-4.7 3-6.5.2 1.8 1.2 2.8 2 3.2-.5-2.6.2-5 1-7.2z' }]
  ],
  orbit: [
    ['circle', { cx: 12, cy: 12, r: 3.2 }],
    ['ellipse', { cx: 12, cy: 12, rx: 10, ry: 4.2, transform: 'rotate(-24 12 12)' }]
  ],
  progressRing: [
    ['circle', { cx: 12, cy: 12, r: 8.5, 'stroke-opacity': '0.24' }],
    ['path', { d: 'M12 3.5a8.5 8.5 0 0 1 8.5 8.5' }]
  ],
  correction: [
    ['path', { d: 'M21 12a9 9 0 1 1-3-6.7' }],
    ['path', { d: 'M21 3v5h-5' }],
    ['path', { d: 'M9 12l2 2 4-4' }]
  ],
  checkCircle: [
    ['circle', { cx: 12, cy: 12, r: 9 }],
    ['path', { d: 'M8.5 12.5l2.3 2.3 4.7-4.8' }]
  ],
  circle: [
    ['circle', { cx: 12, cy: 12, r: 8.5 }]
  ],
  alert: [
    ['circle', { cx: 12, cy: 12, r: 9 }],
    ['path', { d: 'M12 8v4.5M12 16h.01' }]
  ],
  rotateCcw: [
    ['path', { d: 'M3 12a9 9 0 1 0 2.6-6.4L3 8' }],
    ['path', { d: 'M3 3v5h5' }]
  ],
  sliders: [
    ['path', { d: 'M4 7h16M4 17h16M9 4v6M15 14v6' }]
  ],
  more: [
    ['path', { d: 'M5 12h.01M12 12h.01M19 12h.01', 'stroke-width': 3 }]
  ],
  sidebar: [
    ['rect', { x: 3, y: 4, width: 18, height: 16, rx: 2.5 }],
    ['path', { d: 'M9 4v16' }]
  ],
  compass: [
    ['circle', { cx: 12, cy: 12, r: 9 }],
    ['polygon', { points: '16,8 14,14 8,16 10,10' }]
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
  if (name === 'progressRing') svg.setAttribute('class', 'ico-spin-ring');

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
