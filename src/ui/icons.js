/**
 * @fileoverview Pure SVG icon builder using SVGElement primitives (zero innerHTML).
 */

const NS = 'http://www.w3.org/2000/svg';
const P = (d, o) => ['path', o ? { d, ...o } : { d }];
const C = (cx, cy, r, o) => ['circle', o ? { cx, cy, r, ...o } : { cx, cy, r }];
const R = (x, y, width, height, rx, o) => ['rect', { x, y, width, height, ...(rx ? { rx } : {}), ...(o || {}) }];
const G = (points, o) => ['polygon', o ? { points, ...o } : { points }];
const F = { fill: 'currentColor', stroke: 'none' };

export const ICON_DEFS = {
  home: [P('M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5.5v-6.5h-5V21H4a1 1 0 0 1-1-1z')],
  valley: [P('M3 19h18M4 19l5-8 4 5 3-4 4 7')],
  today: [C(12, 12, 4.5), P('M12 2.5v2M12 19.5v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2.5 12h2M19.5 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4')],
  tasks: [R(4, 4, 16, 16, 3), P('M8 9.5l1.5 1.5L12 8.5M14 9.5h3M8 14.5h9')],
  timetable: [R(3, 4, 18, 16, 3), P('M3 10h18M9 4v16M15 4v16')],
  notes: [P('M6 3h9l4 4v13a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM14 3v5h5M8.5 13h7M8.5 16.5h5')],
  study: [R(4, 4, 7, 7, 2), R(13, 4, 7, 7, 2), R(4, 13, 7, 7, 2), R(13, 13, 7, 7, 2)],
  calendar: [R(3, 5, 18, 16, 3), P('M8 3v4M16 3v4M3 10h18')],
  clock: [C(12, 12, 8.5), P('M12 7.5V12l3 2')],
  play: [G('7,5 19,12 7,19', F)],
  pause: [R(7, 5, 3.5, 14, 0, F), R(13.5, 5, 3.5, 14, 0, F)],
  check: [P('M5 12.5l4.5 4.5L19 7')],
  plus: [P('M12 5v14M5 12h14')],
  search: [C(11, 11, 6.5), P('M20 20l-4.2-4.2')],
  settings: [C(12, 12, 3), P('M12 2.5v2M12 19.5v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2.5 12h2M19.5 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4')],
  star: [P('M12 4l2.5 5.2 5.5.8-4 3.9 1 5.5-5-2.7-5 2.7 1-5.5-4-3.9 5.5-.8z')],
  starFilled: [P('M12 4l2.5 5.2 5.5.8-4 3.9 1 5.5-5-2.7-5 2.7 1-5.5-4-3.9 5.5-.8z', { fill: 'currentColor' })],
  edit: [P('M4 20h4l10-10-4-4L4 16zM14 6l4 4')],
  chevronLeft: [P('M15 5l-7 7 7 7')],
  chevronRight: [P('M9 5l7 7-7 7')],
  calc: [R(5, 3, 14, 18, 2.5), P('M8.5 7.5h7M8.5 12h.01M12 12h.01M15.5 12h.01M8.5 16h.01M12 16h.01M15.5 16h.01')],
  cards: [R(3, 7, 14, 12, 2.5), P('M7 7V3h13v12h-3')],
  book: [P('M4 4h15v16H4zM8 4v16M11 9h5')],
  pen: [P('M12 20h9M16 4l4 4L8 20H4v-4z')],
  chart: [P('M4 20V9M10 20V4M16 20v-7M22 20H2')],
  cloud: [P('M6 18h12V11h-3V7H9v4H6z')],
  menu: [P('M4 7h16M4 12h16M4 17h16')],
  close: [P('M6 6l12 12M18 6L6 18')],
  grid: [R(3, 3, 8, 8, 2), R(13, 3, 8, 8, 2), R(3, 13, 8, 8, 2), R(13, 13, 8, 8, 2)],
  command: [R(4, 4, 5, 5, 1.5), R(15, 4, 5, 5, 1.5), R(4, 15, 5, 5, 1.5), R(15, 15, 5, 5, 1.5), R(9, 9, 6, 6)],
  upload: [P('M12 16V4M7 9l5-5 5 5M4 20h16')],
  download: [P('M12 4v11M7 10l5 5 5-5M4 20h16')],
  eye: [P('M2 12l5-6h10l5 6-5 6H7z'), R(10, 10, 4, 4)],
  snow: [P('M12 2v20M4 7l16 10M20 7L4 17M9.5 4.5L12 7l2.5-2.5M9.5 19.5L12 17l2.5 2.5M5 10l2.5-1.5L6.5 6M19 14l-2.5 1.5 1 2.5M19 10l-2.5-1.5 1-2.5M5 14l2.5 1.5L6.5 18')],
  preserve: [R(5, 4, 14, 16), P('M9 12l2 2 4-4')],
  forgotten: [P('M4 8h10M7 12h13M5 16h8M17 6l3 3M20 6l-3 3')],
  decision: [P('M12 20v-7l-6-6M12 13l6-6M6 10V7h3M18 10V7h-3')],
  silence: [P('M4 12h16M7 7l10 10M17 7L7 17')],
  bell: [P('M18 8a6 6 0 1 0-12 0c0 7-3 8-3 8h18s-3-1-3-8M10 19a2 2 0 0 0 4 0')],
  user: [C(12, 8, 4), P('M5 20a7 7 0 0 1 14 0')],
  sticky: [P('M5 4h14v11l-5 5H5zM14 15v5M14 15h5')],
  popout: [P('M14 4h6v6M10 14L20 4M18 13v6H5V6h6')],
  tag: [P('M4 12V4h8l8 8-8 8-8-8z'), C(8.5, 8.5, 1.3, F)],
  sparkle: [P('M12 3l2.1 6.4L20.5 12l-6.4 2.6L12 21l-2.1-6.4L3.5 12l6.4-2.6z')],
  bolt: [G('13,2 4,14 11,14 10,22 20,10 13,10')],
  hourglass: [P('M6 3h12M6 21h12M7 3v4l5 5 5-5V3M7 21v-4l5-5 5 5v4')],
  flame: [P('M12 3c3 3.5 6 6.5 6 10.5a6 6 0 1 1-12 0c0-2.5 1.3-4.7 3-6.5.2 1.8 1.2 2.8 2 3.2-.5-2.6.2-5 1-7.2z')],
  orbit: [C(12, 12, 3.2), ['ellipse', { cx: 12, cy: 12, rx: 10, ry: 4.2, transform: 'rotate(-24 12 12)' }]],
  progressRing: [C(12, 12, 8.5, { 'stroke-opacity': '0.24' }), P('M12 3.5a8.5 8.5 0 0 1 8.5 8.5')],
  correction: [P('M21 12a9 9 0 1 1-3-6.7M21 3v5h-5M9 12l2 2 4-4')],
  checkCircle: [C(12, 12, 9), P('M8.5 12.5l2.3 2.3 4.7-4.8')],
  circle: [C(12, 12, 8.5)],
  alert: [C(12, 12, 9), P('M12 8v4.5M12 16h.01')],
  rotateCcw: [P('M3 12a9 9 0 1 0 2.6-6.4L3 8M3 3v5h5')],
  sliders: [P('M4 7h16M4 17h16M9 4v6M15 14v6')],
  more: [P('M5 12h.01M12 12h.01M19 12h.01', { 'stroke-width': 3 })],
  sidebar: [R(3, 4, 18, 16, 2.5), P('M9 4v16')],
  compass: [C(12, 12, 9), G('16,8 14,14 8,16 10,10')]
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
