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

const NAME_MAP = Object.fromEntries(
  'home:home today:today tasks:tasks timetable:timetable notes:notes study:study settings:settings alarm:clock alarmring:bell bell:bell notifbell:bell clock:clock focus:clock fire:flame flame:flame bolt:bolt hourglass:hourglass sparkle:sparkle confetti:sparkle quest:sparkle tag:tag popout:popout instantnote:sticky avataruser:user avatarmale:user avatarfemale:user decision:tasks village:grid star:check check:check preserve:check plus:plus search:search book:notes note:notes hw:tasks task:tasks event:calendar calendar:calendar play:play pause:pause snowflake:settings sliders:settings'
    .split(' ').map((p) => p.split(':'))
);

export const PIXEL_ICON_NAMES = Object.keys(NAME_MAP);

export function createBridgewaterMark(sizePx = 30) {
  const svg = svgEl('svg', {
    width: sizePx,
    height: sizePx,
    viewBox: '0 0 64 64',
    fill: 'none',
    'aria-hidden': 'true',
    class: 'bw-mark vanir-mark'
  });
  const bg = 'var(--bw-mark-bg, #141413)';
  const ink = 'var(--bw-mark-ink, #faf9f5)';

  // Archival rounded ground + delicate poetic hairline border
  svg.appendChild(svgEl('rect', { x: 2, y: 2, width: 60, height: 60, rx: 15, fill: bg }));
  svg.appendChild(svgEl('rect', { x: 5, y: 5, width: 54, height: 54, rx: 12, stroke: ink, 'stroke-opacity': '0.2', 'stroke-width': '0.9' }));

  // Quiet surrealist moon / halo in the upturned gaze's negative space
  svg.appendChild(svgEl('circle', { cx: '17.8', cy: '18.2', r: '2.1', fill: ink, 'fill-opacity': '0.9' }));
  svg.appendChild(svgEl('circle', { cx: '17.8', cy: '18.2', r: '4.6', stroke: ink, 'stroke-opacity': '0.22', 'stroke-width': '0.75' }));

  // Continuous single-line calligraphic uplifted Emmy profile + surrealist flowing water/ink currents + bridge horizon
  const strokes = [
    ['M31.5 13.6C27.2 14.3 24.4 17.4 23.1 21.4C22.4 23.5 20.5 25.1 19.3 26.2C18.7 26.8 18.9 27.6 19.8 27.9L21.5 28.4C20.9 29.8 21.1 30.8 21.8 31.4C21.3 32.8 22.2 34.4 24.2 35C27.6 36 30.2 38.4 31 42.4C31.4 44.6 31.4 46.8 31.1 48.5', 2.1, 1],
    ['M31.5 13.6C29.1 18.8 28.9 24.8 31.1 30.4C33.4 36.1 36.8 41.2 35.6 48.5', 1.85, 0.96],
    ['M36.8 14.6C33.4 21.4 35.1 28.1 39.2 34.1C42.6 39.1 43.3 44 41.4 48.5', 1.65, 0.84],
    ['M42.3 16.8C39.2 22.8 40.9 28.6 44.5 33.9C47.2 37.9 47.9 42.2 46.4 46.4', 1.35, 0.56],
    ['M47.3 20.2C45.3 24.8 46.5 29.2 49 32.8', 1.1, 0.34],
    ['M13 48.5H51', 1.75, 1],
    ['M21.5 52.3H42.5', 1.15, 0.44],
    ['M28 55.2H36', 0.95, 0.24]
  ];
  for (const [d, sw, op] of strokes) {
    svg.appendChild(svgEl('path', {
      d,
      stroke: ink,
      'stroke-width': String(sw),
      'stroke-opacity': String(op),
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round'
    }));
  }
  return svg;
}

// Compatibility aliases for existing callers
export const createVanirMark = createBridgewaterMark;
export const createPixelLandscapeMark = createBridgewaterMark;

export function createPixelIcon(name, size = 14) {
  const mapped = NAME_MAP[String(name || '').toLowerCase()] || 'check';
  const node = icon(mapped, Math.max(12, Number(size) || 14));
  if (node) return node;
  return el('span', { className: 'vanir-ico-fallback', 'aria-hidden': 'true' });
}
