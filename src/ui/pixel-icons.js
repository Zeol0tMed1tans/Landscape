/**
 * @fileoverview Vanir crisp geometric SVG icon & Prism brand mark helpers.
 * Zero pixel matrices, zero Unicode emojis, zero innerHTML.
 */
import { el } from './dom.js';
import { icon } from './icons.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

function svgEl(tag, attrs = {}) {
  const n = document.createElementNS(SVG_NS, tag);
  Object.keys(attrs).forEach((k) => n.setAttribute(k, String(attrs[k])));
  return n;
}

const NAME_MAP = {
  home: 'home',
  today: 'today',
  tasks: 'tasks',
  timetable: 'timetable',
  notes: 'notes',
  study: 'study',
  settings: 'settings',
  alarm: 'clock',
  alarmring: 'bell',
  bell: 'bell',
  notifbell: 'bell',
  clock: 'clock',
  focus: 'clock',
  fire: 'flame',
  flame: 'flame',
  bolt: 'bolt',
  hourglass: 'hourglass',
  sparkle: 'sparkle',
  confetti: 'sparkle',
  quest: 'sparkle',
  tag: 'tag',
  popout: 'popout',
  instantnote: 'sticky',
  avataruser: 'user',
  avatarmale: 'user',
  avatarfemale: 'user',
  decision: 'tasks',
  village: 'grid',
  star: 'check',
  check: 'check',
  preserve: 'check',
  plus: 'plus',
  search: 'search',
  book: 'notes',
  note: 'notes',
  hw: 'tasks',
  task: 'tasks',
  event: 'calendar',
  calendar: 'calendar',
  play: 'play',
  pause: 'pause',
  snowflake: 'settings',
  sliders: 'settings'
};

export const PIXEL_ICON_NAMES = Object.keys(NAME_MAP);

export function createVanirMark(sizePx = 28) {
  const svg = svgEl('svg', {
    width: sizePx,
    height: sizePx,
    viewBox: '0 0 32 32',
    fill: 'none',
    'aria-hidden': 'true',
    class: 'vanir-mark'
  });
  const defs = svgEl('defs');
  const grad = svgEl('linearGradient', { id: 'vanirPrismG', x1: '0', y1: '0', x2: '32', y2: '32', gradientUnits: 'userSpaceOnUse' });
  grad.appendChild(svgEl('stop', { offset: '0%', 'stop-color': 'var(--accent, #5850ec)' }));
  grad.appendChild(svgEl('stop', { offset: '100%', 'stop-color': 'var(--accent-2, #7c5cff)' }));
  defs.appendChild(grad);
  svg.appendChild(defs);

  // Rounded glass tile background + crisp geometric V prism
  svg.appendChild(svgEl('rect', { x: 2, y: 2, width: 28, height: 28, rx: 9, fill: 'url(#vanirPrismG)' }));
  svg.appendChild(svgEl('path', {
    d: 'M9.5 11.2L16 22.4L22.5 11.2',
    stroke: '#ffffff',
    'stroke-width': '2.6',
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round'
  }));
  svg.appendChild(svgEl('path', {
    d: 'M12.8 11.2L16 16.8L19.2 11.2',
    stroke: 'rgba(255,255,255,0.55)',
    'stroke-width': '1.6',
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round'
  }));
  return svg;
}

// Compatibility alias for existing callers
export const createPixelLandscapeMark = createVanirMark;

export function createPixelIcon(name, size = 14) {
  const mapped = NAME_MAP[String(name || '').toLowerCase()] || 'check';
  const node = icon(mapped, Math.max(12, Number(size) || 14));
  if (node) return node;
  return el('span', { className: 'vanir-ico-fallback', 'aria-hidden': 'true' });
}
