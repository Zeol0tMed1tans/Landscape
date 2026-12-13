/**
 * @fileoverview Settings "About" Section & Haute-Pixel "Big K" Kairios Easter Egg.
 * Zero innerHTML, zero Unicode emojis, session-only explosion state so reloading/reopening
 * the app naturally summons the Big K again.
 */
import { el } from './dom.js';
import { isZh } from '../core/i18n.js';
import { st } from '../features/study/study-i18n.js';
import { playKairiosBoom, playKairiosBoop } from '../core/audio.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

let kClicks = 0;
let kExploded = false;

export function resetKairiosEggState() {
  kClicks = 0;
  kExploded = false;
}

const GOSSIP_EN = [
  'Pip alphabetizes the autumn pumpkins by stem curvature every Tuesday.',
  'Milo secretly knits a matching scarf for every single course in your timetable.',
  'Valley cat Nori refuses to wake up unless Prosperity lanterns hit Tier 4.',
  'Mayor Thomas insists Fairhaven turnip stew has zero sugar, yet Pip spots honey jars.',
  'Bella claims her strawberry seeds whisper formulas before physics quizzes.',
  'Robin measured every cottage porch with a three-pixel wooden ruler twice.',
  'Pip keeps a backup feather behind his straw hat just in case ink runs dry.',
  'At midnight, the Valley clocktower chimes once softly so sleepers never wake.',
  'Milo tried stacking seven chemistry textbooks and invented a portable stool.',
  'Someone hung miniature fairy lanterns inside the spring blossom trees.',
  'Legend says writing notes by candlelight grows brighter flowers on North Hill.',
  'Nori only chases shooting stars when overdue tasks are forgiven cleanly.',
  'Mayor Thomas once raced Pip down Main Street on a shipping crate.',
  'Bella traded two prize sunflowers for a rare 16-bit inkwell.',
  'Pip swears the birch trees lean slightly closer whenever you start a 25m sprint.',
  'The bridge planks play an exact C-major pentatonic scale if you hop slowly.',
  'Everyone in the Valley agrees: resting well builds tomorrow faster than panic.'
];

const GOSSIP_ZH = [
  '小道消息：Pip 每周二都会按瓜蒂弯曲度给南瓜排队。',
  'Milo 悄悄为你课表里的每一门课都织了一条对应色围巾。',
  '山谷猫 Nori 非要四阶灯笼亮起才肯睁眼伸懒腰。',
  'Thomas 镇长嘴上说萝卜汤不放糖，厨房里却藏着三罐蜂蜜。',
  'Bella 说她家的草莓苗在物理小测前会偷偷背公式。',
  '木匠 Robin 用三像素木尺把每座小屋门廊量了两遍。',
  'Pip 的草帽里永远备着第二支羽毛笔，以防墨水告急。',
  '午夜钟楼只会轻敲半声，生怕吵醒已经睡下的旅人。',
  'Milo 试着摞七本化学书，结果发明了一张便携矮凳。',
  '听说有人在春樱树梢里偷偷挂上了暖金色像素小灯笼。',
  '传说在烛火下记笔记，北山坡的花朵会开得更旺。',
  '只有当你温和顺延逾期任务时，Nori 才会出门追流星。',
  'Thomas 镇长曾经坐在木箱上和 Pip 在主街飙车。',
  'Bella 用两朵金奖向日葵换了一瓶限量 16-bit 金墨水。',
  'Pip 发誓每当你开启 25 分钟专注，桦树枝就会悄悄鼓掌。',
  '慢慢走过木桥时，木板会依次奏出五声音阶。',
  '全村公认的秘密：睡个好觉比连夜慌张更能建好明天。'
];

// Bold, super-wide fashion-styled pixel serif "K" rects on a 46x18 grid
const K_MAIN_RECTS = [
  [1, 1, 14, 2],   // Top-left flared luxury serif
  [4, 3, 8, 12],   // Bold vertical editorial pillar
  [1, 15, 14, 2],  // Bottom-left flared luxury serif
  [29, 1, 16, 2],  // Top-right wide couture serif
  [30, 15, 15, 2], // Bottom-right wide couture serif
  // Sweeping upper diagonal arm
  [29, 3, 12, 2],
  [24, 4, 11, 2],
  [19, 5, 11, 2],
  [14, 6, 10, 2],
  [12, 7, 7, 3],
  // Sweeping flared lower leg
  [14, 9, 8, 2],
  [18, 10, 9, 2],
  [23, 11, 9, 2],
  [27, 12, 10, 2],
  [31, 13, 10, 2]
];

const K_HI_RECTS = [
  [1, 1, 14, 1],
  [4, 3, 2, 12],
  [29, 1, 16, 1],
  [30, 15, 14, 1],
  [29, 3, 11, 1],
  [24, 4, 9, 1]
];

function svgRect(x, y, w, h, fill) {
  const r = document.createElementNS(SVG_NS, 'rect');
  r.setAttribute('x', String(x));
  r.setAttribute('y', String(y));
  r.setAttribute('width', String(w));
  r.setAttribute('height', String(h));
  r.setAttribute('fill', fill);
  return r;
}

function buildFashionBigKSvg() {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 46 18');
  svg.setAttribute('class', 'kairios-k-svg');
  svg.setAttribute('shape-rendering', 'crispEdges');
  svg.setAttribute('aria-hidden', 'true');

  for (const [x, y, w, h] of K_MAIN_RECTS) svg.appendChild(svgRect(x + 1, y + 1, w, h, '#1a110a'));
  for (const [x, y, w, h] of K_MAIN_RECTS) svg.appendChild(svgRect(x, y, w, h, '#e9d8a6'));
  for (const [x, y, w, h] of K_HI_RECTS) svg.appendChild(svgRect(x, y, w, h, '#fff7dc'));
  // Couture waist jewel rivet
  svg.appendChild(svgRect(12, 8, 4, 2, '#f5b841'));
  return svg;
}

function spawnPixelExplosion(btn) {
  const rect = btn.getBoundingClientRect?.();
  if (!rect || (!rect.width && !rect.height) || !document.body?.appendChild) return;
  const cx = rect.left + rect.width * 0.5;
  const cy = rect.top + rect.height * 0.5;
  const palette = ['#f5b841', '#e9d8a6', '#fff7dc', '#ef4444', '#22c55e', '#38bdf8'];

  for (let i = 0; i < 26; i++) {
    const shard = el('div', { className: 'kairios-shard', 'aria-hidden': 'true' });
    shard.style.background = palette[i % palette.length];
    document.body.appendChild(shard);
    const angle = (Math.PI * 2 * i) / 26 + (i % 3) * 0.14;
    const dist = 48 + (i % 5) * 28;
    const sx = Math.round(cx + ((i % 7) - 3) * 14);
    const sy = Math.round(cy + ((i % 5) - 2) * 8);
    const ex = Math.round(sx + Math.cos(angle) * dist);
    const ey = Math.round(sy + Math.sin(angle) * dist + 24);
    if (typeof shard.animate === 'function') {
      const anim = shard.animate(
        [
          { transform: `translate3d(${sx}px, ${sy}px, 0) scale(1.2)`, opacity: 1 },
          { transform: `translate3d(${ex}px, ${ey}px, 0) scale(0.25)`, opacity: 0 }
        ],
        { duration: 520 + (i % 4) * 90, easing: 'cubic-bezier(0.2, 0.9, 0.3, 1)', fill: 'forwards' }
      );
      const rm = () => { try { shard.remove(); } catch (_) {} };
      if (anim?.finished?.then) anim.finished.then(rm, rm);
      else setTimeout(rm, 640);
    } else {
      shard.remove();
    }
  }
}

function getBubbleMessage(clicks, zh) {
  if (clicks <= 1) return zh ? '本应用由 Kairios 打造' : 'The app is by Kairios';
  if (clicks === 2) return zh ? '没有他们，山谷永远不会被建成' : 'Without them, the Valley will never be built';
  if (clicks >= 20) {
    return zh
      ? '轰！大 K 炸成像素星尘了——重新打开应用即可再次召唤。'
      : 'BOOM! The K exploded into pixel dust — reopen the app to summon it again.';
  }
  const pool = zh ? GOSSIP_ZH : GOSSIP_EN;
  return pool[(clicks - 3) % pool.length];
}

/**
 * Render the Settings "About" Card with the bold fashion-styled pixel Big K at bottom.
 */
export function renderKairiosAboutCard() {
  const zh = isZh();
  const bubble = el('div', {
    className: 'kairios-bubble',
    'data-testid': 'kairios-bubble'
  });
  bubble.hidden = !kClicks && !kExploded;
  if (kClicks > 0 || kExploded) {
    bubble.textContent = getBubbleMessage(kClicks || 20, zh);
  }

  const stage = el('div', {
    className: 'kairios-stage',
    'data-testid': 'kairios-stage',
    'data-exploded': String(kExploded)
  });

  const kBtn = el('button', {
    type: 'button',
    className: 'kairios-k-btn',
    'data-testid': 'kairios-big-k',
    'aria-label': 'Kairios',
    onClick: () => {
      if (kExploded) return;
      kClicks++;
      bubble.hidden = false;
      bubble.textContent = getBubbleMessage(kClicks, isZh());
      if (kClicks >= 20) {
        kExploded = true;
        playKairiosBoom();
        spawnPixelExplosion(kBtn);
        kBtn.hidden = true;
        kBtn.style.display = 'none';
        stage.setAttribute('data-exploded', 'true');
        return;
      }
      playKairiosBoop(kClicks);
      kBtn.animate?.(
        [
          { transform: 'translate3d(0, 0, 0) rotate(0deg) scale(1)' },
          { transform: 'translate3d(-4px, -2px, 0) rotate(-3deg) scale(1.04)' },
          { transform: 'translate3d(4px, 1px, 0) rotate(3deg) scale(1.03)' },
          { transform: 'translate3d(-2px, 0, 0) rotate(-1.5deg) scale(1.01)' },
          { transform: 'translate3d(0, 0, 0) rotate(0deg) scale(1)' }
        ],
        { duration: 240, easing: 'steps(4, end)' }
      );
    }
  }, buildFashionBigKSvg());
  kBtn.hidden = kExploded;
  if (kExploded) kBtn.style.display = 'none';

  stage.appendChild(bubble);
  stage.appendChild(kBtn);

  return el('div', { className: 'card kairios-about', 'data-testid': 'settings-about-card' },
    el('div', 'card__head',
      el('div', 'card__title', el('span', { text: st('set_about') })),
      el('span', { className: 'chip mono', text: `${globalThis.APP_VERSION || 'V10.1.10-XMAS'}` })
    ),
    el('div', 'card__body', stage)
  );
}
