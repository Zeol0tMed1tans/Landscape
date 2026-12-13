/**
 * @fileoverview Funny, Interactive New-User Starter Quest + Stardew × Mario
 * Low-FPS (~5.8 FPS / 170ms) Jiggling Firework Finale Celebration.
 * Strict New-User Gate + pure DOM node composition + Zero Unicode emojis.
 */
import { clear, el } from './dom.js';
import { isZh, t } from '../core/i18n.js';
import { getStore, getU } from '../core/env.js';
import { createPixelIcon } from './pixel-icons.js';
import { startFocusTask } from './focus-dock.js';
import { destroyLanguageGateway, openLanguageGateway } from './lang-gateway.js';
import { destroyIdentityGateway, hasIdentityCompleted, openIdentityGateway } from './identity-gateway.js';
import { claimQuestBonus } from '../core/valley-state.js';
import { playFanfare, playSuccessChime } from '../core/audio.js';

const LS_ONBOARDED = 'sp.v10.onboarded';
const FINALE_TICK_MS = 170; // ~5.8 FPS stepped jiggle boil (zero smooth 60fps tweening!)

const OB_STR = {
  en: {
    ob_guide_label: 'Let My Past Be Forgotten',
    ob_claim_bonus: 'Preserve +Prosperity & Pines',
    ob_bonus_claimed: 'Preserved · +Prosperity & Pines',
    ob_skip: 'Leave As Is',
    ob_back: 'Back',
    ob_next: 'Next Decision ->',
    ob_finish: 'Seal & Forget Past',
    ob_finale_title: 'It Is Forgotten',
    ob_finale_sub: 'Yesterday holds no claim here. Preserve only what is yours to keep.',
    ob_finale_cta: 'Make the First Decision'
  },
  zh: {
    ob_guide_label: '任过往归于遗忘',
    ob_claim_bonus: '留存（+修筑与松林）',
    ob_bonus_claimed: '已留存 · +修筑与松林',
    ob_skip: '作罢',
    ob_back: '返回',
    ob_next: '下一抉择 ->',
    ob_finish: '封存并忘却过往',
    ob_finale_title: '旧事已忘',
    ob_finale_sub: '昨日已无权索取。只留存值得归你所有之物。',
    ob_finale_cta: '作出第一项抉择'
  }
};
const obTxt = (k) => (isZh() ? OB_STR.zh[k] : OB_STR.en[k]) || k;

const obState = {
  active: false,
  step: 0,
  cardEl: null,
  finaleEl: null,
  finaleRunning: false,
  finaleTick: 0,
  finaleTimerId: 0,
  marioJumpIdx: -1, // -1 idle jig; 0..6 crouch -> Mario bounce arc -> squash
  rockets: [],
  sparks: [],
  spotlightEl: null,
  keyHandler: null,
  opts: {}
};

// Micro 3x5 pixel bitmap font for crisp winter-solstice "IT IS FORGOTTEN" banner
const PX_GLYPHS = {
  I: [0b111, 0b010, 0b010, 0b010, 0b111],
  T: [0b111, 0b010, 0b010, 0b010, 0b010],
  S: [0b111, 0b100, 0b111, 0b001, 0b111],
  F: [0b111, 0b100, 0b110, 0b100, 0b100],
  O: [0b111, 0b101, 0b101, 0b101, 0b111],
  R: [0b110, 0b101, 0b110, 0b101, 0b101],
  G: [0b111, 0b100, 0b101, 0b101, 0b111],
  E: [0b111, 0b100, 0b110, 0b100, 0b111],
  N: [0b101, 0b111, 0b111, 0b101, 0b101],
  ' ': [0, 0, 0, 0, 0]
};

/**
 * Strict New-User Check:
 * Returns true ONLY if not yet onboarded AND all 5 core user data collections are empty.
 * Silently marks onboarded=1 when upgrading users already have data.
 * @param {any} [storeOverride]
 */
export function shouldAutoLaunchOnboarding(storeOverride) {
  const store = storeOverride || getStore();
  try {
    if (localStorage.getItem(LS_ONBOARDED) === '1') return false;
  } catch (_) {}
  if (store?.settings?.()?.v10Onboarded === true) return false;

  const cols = ['timetable', 'homework', 'todos', 'notes', 'folio_note'];
  let total = 0;
  for (const col of cols) {
    const items = store?.all?.(col) || [];
    total += items.filter((x) => x && !x._del).length;
  }
  if (total > 0) {
    markOnboarded(store);
    return false;
  }
  return true;
}

function markOnboarded(storeOverride) {
  const store = storeOverride || getStore();
  try { localStorage.setItem(LS_ONBOARDED, '1'); } catch (_) {}
  try { store?.setSettings?.({ v10Onboarded: true }); } catch (_) {}
}

function clearSpotlight() {
  if (obState.spotlightEl) {
    obState.spotlightEl.classList?.remove('pixel-spotlight');
    obState.spotlightEl = null;
  }
}

function applySpotlight(selector) {
  clearSpotlight();
  if (!selector) return;
  const elFound = globalThis.document?.querySelector?.(selector);
  if (elFound) {
    elFound.classList?.add('pixel-spotlight');
    obState.spotlightEl = elFound;
  }
}

export function getOnboardingState() {
  return {
    active: obState.active,
    step: obState.step,
    finaleOpen: Boolean(obState.finaleEl),
    finaleRunning: obState.finaleRunning,
    finaleTick: obState.finaleTick,
    marioJumpIdx: obState.marioJumpIdx
  };
}

export function destroyOnboarding() {
  clearSpotlight();
  destroyIdentityGateway();
  destroyLanguageGateway();
  if (obState.finaleTimerId) {
    clearInterval(obState.finaleTimerId);
    obState.finaleTimerId = 0;
  }
  obState.finaleRunning = false;
  if (obState.keyHandler) {
    globalThis.removeEventListener?.('keydown', obState.keyHandler);
    obState.keyHandler = null;
  }
  if (obState.cardEl) {
    obState.cardEl.remove?.();
    obState.cardEl = null;
  }
  if (obState.finaleEl) {
    obState.finaleEl.remove?.();
    obState.finaleEl = null;
  }
  obState.active = false;
}

// ============================================================================
// Stardew × Mario Low-FPS Jiggling Pixel Firework Finale Engine
// ============================================================================

function spawnSideRocket(side) {
  const palette = ['#e9d8a6', '#d4b06a', '#cbd5e1', '#7d96ad', '#9e2a35'];
  obState.rockets.push({
    x: side === 'left' ? 26 + ((obState.finaleTick * 3) % 9) : 134 - ((obState.finaleTick * 5) % 9),
    y: 88,
    vy: -4,
    targetY: 24 + ((obState.finaleTick * 7) % 20),
    col: palette[(obState.finaleTick + (side === 'left' ? 0 : 2)) % palette.length],
    side
  });
}

function stepFinaleWorld() {
  const t = obState.finaleTick++;
  const calmPhase = t >= 35;

  if (obState.marioJumpIdx >= 0) {
    obState.marioJumpIdx++;
    if (obState.marioJumpIdx > 6) obState.marioJumpIdx = -1;
  } else if (!calmPhase && t % 12 === 4) {
    obState.marioJumpIdx = 0;
  }

  // Gentle rising pale-gold & frost embers
  if (!calmPhase && t % 5 === 0) spawnSideRocket('left');
  if (!calmPhase && t % 5 === 3) spawnSideRocket('right');

  const nextRockets = [];
  for (const r of obState.rockets) {
    r.y += r.vy;
    if (r.y <= r.targetY) {
      const dirs = [
        [0, -1.8], [1.4, -1.2], [1.8, 0], [1.4, 1.2], [0, 1.8], [-1.4, 1.2], [-1.8, 0], [-1.4, -1.2]
      ];
      for (const [dx, dy] of dirs) {
        obState.sparks.push({ x: r.x, y: r.y, vx: dx, vy: dy, col: r.col, life: 9 });
      }
    } else {
      nextRockets.push(r);
    }
  }
  obState.rockets = nextRockets;

  const nextSparks = [];
  for (const s of obState.sparks) {
    s.x += s.vx * 0.7;
    s.y += s.vy * 0.7;
    s.vy += 0.18;
    s.life--;
    if (s.life > 0) nextSparks.push(s);
  }
  obState.sparks = nextSparks;
}

function drawBannerJiggle(ctx, tick) {
  const msg = 'IT IS FORGOTTEN';
  let x = 22;
  const baseY = 9;
  for (let i = 0; i < msg.length; i++) {
    const glyph = PX_GLYPHS[msg[i]];
    const boilY = ((tick + i) % 5 === 0) ? -1 : 0;
    if (glyph) {
      for (let r = 0; r < 5; r++) {
        for (let c = 0; c < 3; c++) {
          if ((glyph[r] >> (2 - c)) & 1) {
            ctx.fillStyle = '#05070c';
            ctx.fillRect(x + c + 1, baseY + r + boilY + 1, 1, 1);
            ctx.fillStyle = msg[i] === ' ' ? 'transparent' : ((i % 2 === 0) ? '#e9d8a6' : '#cbd5e1');
            ctx.fillRect(x + c, baseY + r + boilY, 1, 1);
          }
        }
      }
    }
    x += msg[i] === ' ' ? 4 : 7;
  }
}

function drawStardewMarioCharacter(ctx, tick, jumpIdx) {
  const cx = 80;
  const floor = 88;
  const arcDy = [1, -4, -9, -12, -9, -4, 1];
  const dy = jumpIdx >= 0 ? arcDy[jumpIdx] : 0;
  const isJumping = jumpIdx >= 1 && jumpIdx <= 5;
  const sway = tick % 4;
  const px = (dx, yOff, w, h, col) => {
    ctx.fillStyle = col;
    ctx.fillRect(Math.round(cx + dx), Math.round(floor + dy + yOff), Math.round(w), Math.round(h));
  };

  // Ground shadow on snow ridge
  ctx.fillStyle = 'rgba(2, 6, 14, 0.5)';
  ctx.fillRect(cx - (isJumping ? 5 : 7), floor, isJumping ? 10 : 14, 3);

  // Dark weathered boots
  px(-4, -4, 3, 4, '#18181f');
  px(1, -4, 3, 4, '#18181f');

  // Deep slate-claret winter cloak releasing embers skyward
  px(-6, -15, 12, 11, '#292e3d');
  px(-5, -14, 10, 9, '#4a1016');
  px(-6, -15, 12, 2, '#cbd5e1'); // frost collar

  // Lantern / lifted hand releasing pale-gold ember
  const handY = isJumping ? -23 : (sway >= 2 ? -18 : -16);
  px(6, handY, 2, 7, '#d8c2ab');
  px(6, handY - 4, 3, 4, '#d4b06a');
  px(7, handY - 3, 1, 2, '#fef08a');
  px(-8, -14, 2, 5, '#d8c2ab');

  // Hooded head & winter eyes
  px(-4, -22, 8, 7, '#1e2028');
  px(-3, -20, 6, 5, '#d8c2ab');
  px(-2, -18, 1, 2, '#121318');
  px(1, -18, 1, 2, '#121318');
  px(-5, -24, 10, 3, '#7a1c24');
  px(-4, -25, 8, 2, '#cbd5e1');
}

function drawFinaleCanvas(canvas) {
  const ctx = canvas.getContext?.('2d');
  if (!ctx) return;
  ctx.imageSmoothingEnabled = false;
  const W = 160;
  const H = 104;
  const t = obState.finaleTick;

  // Deep winter midnight sky
  ctx.fillStyle = '#090d16';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#111827';
  ctx.fillRect(0, 56, W, 32);

  // Falling pale snow grains & winter stars
  ctx.fillStyle = '#cbd5e1';
  [[14, 22], [38, 30], [64, 19], [98, 26], [124, 20], [146, 32]].forEach(([sx, sy], i) => {
    const syDrift = 16 + ((sy + t * (1 + (i % 2))) % 68);
    ctx.fillRect(sx, syDrift, 1, 1);
  });
  ctx.fillStyle = '#e9d8a6';
  [[24, 24], [78, 20], [132, 24]].forEach(([sx, sy], i) => {
    ctx.fillRect(sx + ((t + i) % 2), sy, 2, 2);
  });

  // Snow-covered midnight ridge
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 88, W, 16);
  ctx.fillStyle = '#cbd5e1';
  for (let gx = 2; gx < W; gx += 10) {
    ctx.fillRect(gx, 88, 6, 2);
  }

  // Dual winter stone braziers
  [24, 132].forEach((mx) => {
    ctx.fillStyle = '#334155';
    ctx.fillRect(mx - 2, 82, 6, 6);
    ctx.fillStyle = '#d4b06a';
    ctx.fillRect(mx - 1, 81, 4, 2);
  });

  // Ascending embers
  for (const r of obState.rockets) {
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(Math.round(r.x), Math.round(r.y), 2, 3);
    ctx.fillStyle = r.col;
    ctx.fillRect(Math.round(r.x), Math.round(r.y + 3), 2, 2);
  }

  // Pale-gold & frost drifting embers
  for (const s of obState.sparks) {
    ctx.fillStyle = s.col;
    ctx.fillRect(Math.round(s.x), Math.round(s.y), s.life > 4 ? 2 : 1, s.life > 4 ? 2 : 1);
  }

  drawBannerJiggle(ctx, t);
  drawStardewMarioCharacter(ctx, t, obState.marioJumpIdx);
}

/**
 * Open the Pop-Out Stardew × Mario Firework Finale Celebration Window.
 */
export function openFinaleCelebration(onClose) {
  if (obState.finaleTimerId) clearInterval(obState.finaleTimerId);
  if (obState.finaleEl) { obState.finaleEl.remove(); obState.finaleEl = null; }

  obState.finaleTick = 0;
  obState.marioJumpIdx = 0;
  obState.rockets = [];
  obState.sparks = [];
  spawnSideRocket('left');
  spawnSideRocket('right');

  const canvas = el('canvas', {
    className: 'onboarding-finale__canvas',
    width: 160,
    height: 104,
    'data-testid': 'onboarding-finale-canvas',
    'aria-label': obTxt('ob_finale_title'),
    onClick: () => {
      obState.marioJumpIdx = 0; // trigger instant Mario bounce on click!
      spawnSideRocket(obState.finaleTick % 2 === 0 ? 'left' : 'right');
      drawFinaleCanvas(canvas);
    }
  });

  const closeModal = () => {
    destroyOnboarding();
    onClose?.();
  };

  const modal = el('div', {
    className: 'modal-backdrop onboarding-finale-backdrop',
    'data-testid': 'onboarding-finale-modal',
    role: 'dialog',
    'aria-modal': 'true'
  }, el('div', 'modal modal--sm onboarding-finale',
    el('div', 'modal__head',
      el('div', 'row', createPixelIcon('confetti', 20), el('h2', { className: 'modal__title', text: obTxt('ob_finale_title') }))
    ),
    el('div', 'modal__body stack',
      canvas,
      el('p', { className: 'onboarding-finale__copy', text: obTxt('ob_finale_sub') })
    ),
    el('div', 'modal__foot',
      el('button', {
        type: 'button',
        className: 'btn btn--primary',
        'data-testid': 'onboarding-finale-close',
        onClick: closeModal
      }, createPixelIcon('play', 10), el('span', { text: obTxt('ob_finale_cta') }))
    )
  ));

  obState.finaleEl = modal;
  globalThis.document?.body?.appendChild?.(modal);

  drawFinaleCanvas(canvas);
  const reduced = Boolean(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  if (!reduced) {
    obState.finaleTimerId = setInterval(() => {
      if (!obState.finaleEl?.isConnected) {
        clearInterval(obState.finaleTimerId);
        obState.finaleTimerId = 0;
        obState.finaleRunning = false;
        return;
      }
      stepFinaleWorld();
      drawFinaleCanvas(canvas);
    }, FINALE_TICK_MS);
    obState.finaleRunning = true;
  }

  obState.keyHandler = (e) => { if (e.key === 'Escape') closeModal(); };
  globalThis.addEventListener?.('keydown', obState.keyHandler);
  return modal;
}

// ============================================================================
// Interactive 4-Step Non-Blocking RPG Mentor Guide
// ============================================================================

function getSteps(zh) {
  return [
    {
      view: 'timetable',
      spotlight: '[data-testid="tt-import-btn"], .card',
      icon: 'scroll',
      title: zh ? '第一重抉择 · 定下你的时序' : 'Decision I · Claim Your Hours',
      body: zh
        ? '先把真实的一周课表落定于此。只要时序既明，当前节次、速记科目与寂谷节律皆会各归其位，不再盲目忙乱。'
        : 'Map the claimed hours first. Once Hours are known, current periods, subject recognition, GPA credits, and The Hollow fall quietly into order.',
      actionLabel: zh ? '写入 1 节示例物理课' : 'Place 1 Sample Hour'
    },
    {
      view: 'tasks',
      spotlight: '.quickcap',
      icon: 'decision',
      title: zh ? '第二重抉择 · 一行落笔记负重' : 'Decision II · Name a Burden in One Line',
      body: zh
        ? '不必填写六格表单。落笔一行“物理 练习卷3 明天 40分钟 !! #考试”，科目、时限与缓急即刻归档；不愿背负之事，亦可延后或遗忘。'
        : 'No six-box forms. Write one line like "Phy ws3 tmw 40m !! #exam" — subject, deadline, weight, and urgency separate immediately on the page.',
      actionLabel: zh ? '填入一行示范' : 'Inscribe Sample Burden'
    },
    {
      view: 'today',
      spotlight: '.budget-card',
      icon: 'hourglass',
      title: zh ? '第三重抉择 · 衡度今夜之重，或归于缄默' : 'Decision III · Weigh Tonight or Invoke Silence',
      body: zh
        ? '你的耗时估算将化作今夜之重，不加美化地呈于眼前。未决旧事可延后、纳入今夜或任其遗忘；若数字刺眼，随时开启「缄默」。'
        : 'Estimated minutes weigh Tonight honestly without lectures. Unresolved burdens can be carried, deferred, or forgotten — and Silence veils the numbers anytime.',
      actionLabel: zh ? '开启一次 25 分钟守夜' : 'Begin a 25m Vigil'
    },
    {
      view: 'notes',
      spotlight: '#folio-stage, .notes-list, .topbar',
      icon: 'preserve',
      title: zh ? '第四重抉择 · 留存记忆，并将未言留在身后' : 'Decision IV · Preserve Memories & Leave the Unspoken Behind',
      body: zh
        ? '每一篇记忆皆可修筑寂谷；无需人见的念头可写入「未言之页」，随时任其化雪消散。研习斋中亦备有公理推演与抗遗忘回响。'
        : 'Preserved Memories shape The Hollow; words meant for no eyes live in The Unspoken until you let them be forgotten. Inside Atelier await Principia and Remembrance.',
      actionLabel: ''
    }
  ];
}

function runStepAction(idx, bonusBadge) {
  const store = getStore();
  const u = getU();
  const zh = isZh();

  if (idx === 0) {
    // Fill 1 demo Physics class cleanly if absent
    const subs = store?.activeSubjects?.() || [];
    let phy = subs.find((s) => /phy|物理/i.test(`${s.name || ''} ${s.code || ''}`));
    if (!phy && store?.addSubject) {
      const res = store.addSubject({ name: zh ? '物理' : 'Physics', code: 'Phy', color: '#38bdf8' });
      phy = res?.subject || null;
    }
    const existingP = (store?.all?.('periods') || []).filter((p) => !p._del);
    if (!existingP.length && store?.add) {
      store.add('periods', { index: 1, label: 'P1', start: '08:00', end: '08:45' });
    }
    if (phy && store?.add) {
      store.add('timetable', {
        day: 0,
        periodIndex: 1,
        start: '08:00',
        end: '08:45',
        subjectId: phy.id,
        room: 'Lab 302'
      });
    }
    obState.opts.refresh?.();
    bonusBadge.hidden = false;
  } else if (idx === 1) {
    const inp = globalThis.document?.querySelector?.('.quickcap input');
    if (inp) {
      inp.value = zh ? '物理 练习卷3 明天 40分钟 !! #考试' : 'Phy Worksheet 3 tmw 40m !! #exam';
      inp.dispatchEvent(new Event('input', { bubbles: true }));
      inp.focus();
    } else {
      obState.opts.navigate?.('tasks');
    }
    bonusBadge.hidden = false;
  } else if (idx === 2) {
    startFocusTask({
      id: 'quest-demo',
      kind: 'free',
      title: zh ? '热身专注 25m' : 'Starter Focus Sprint',
      estMinutes: 25,
      withBreath: false
    });
    bonusBadge.hidden = false;
  }
}

function renderOnboardingCard() {
  const zh = isZh();
  const steps = getSteps(zh);
  const idx = Math.max(0, Math.min(steps.length - 1, obState.step));
  const cur = steps[idx];
  const isLast = idx === steps.length - 1;

  if (!obState.cardEl) {
    obState.cardEl = el('div', {
      className: 'card onboarding-card',
      'data-testid': 'onboarding-guide',
      role: 'region',
      'aria-label': obTxt('ob_guide_label')
    });
    globalThis.document?.body?.appendChild?.(obState.cardEl);
  }
  clear(obState.cardEl);

  const store = getStore();
  let bonusClaimed = Boolean(store?.settings?.()?.valleyLushTrees);
  const bonusBadge = el('button', {
    type: 'button',
    className: bonusClaimed ? 'btn btn--xs btn--soft' : 'btn btn--xs btn--primary',
    'data-testid': 'onboarding-claim-bonus',
    disabled: bonusClaimed,
    text: bonusClaimed ? obTxt('ob_bonus_claimed') : obTxt('ob_claim_bonus'),
    onClick: () => {
      if (bonusClaimed) return;
      bonusClaimed = true;
      claimQuestBonus(store);
      playSuccessChime();
      bonusBadge.disabled = true;
      bonusBadge.className = 'btn btn--xs btn--soft';
      bonusBadge.textContent = obTxt('ob_bonus_claimed');
      globalThis.__notifyStudyValley?.('milestone');
      obState.opts.refresh?.();
    }
  });
  bonusBadge.hidden = !bonusClaimed;

  const actionBtn = cur.actionLabel
    ? el('button', {
      type: 'button',
      className: 'btn btn--xs btn--soft',
      'data-testid': 'onboarding-action',
      onClick: () => runStepAction(idx, bonusBadge)
    }, createPixelIcon(cur.icon, 10), el('span', { text: cur.actionLabel }))
    : null;

  const primaryBtn = isLast
    ? el('button', {
      type: 'button',
      className: 'btn btn--sm btn--primary',
      'data-testid': 'onboarding-finish',
      onClick: () => {
        markOnboarded();
        if (!getStore()?.settings?.()?.valleyLushTrees) {
          claimQuestBonus(getStore());
        }
        playFanfare();
        clearSpotlight();
        if (obState.cardEl) { obState.cardEl.remove(); obState.cardEl = null; }
        obState.active = false;
        openFinaleCelebration(() => obState.opts.refresh?.());
      }
    }, createPixelIcon('preserve', 10), el('span', { text: obTxt('ob_finish') }))
    : el('button', {
      type: 'button',
      className: 'btn btn--sm btn--primary',
      'data-testid': 'onboarding-next',
      onClick: () => {
        obState.step = Math.min(steps.length - 1, obState.step + 1);
        const nxt = steps[obState.step];
        obState.opts.navigate?.(nxt.view);
        renderOnboardingCard();
      }
    }, el('span', { text: obTxt('ob_next') }));

  obState.cardEl.appendChild(el('div', 'onboarding-card__head',
    el('div', 'row', createPixelIcon('quest', 10), el('strong', { text: cur.title })),
    el('span', { className: 'chip mono', text: `${idx + 1} / ${steps.length}` })
  ));
  obState.cardEl.appendChild(el('p', { className: 'onboarding-card__body', text: cur.body }));
  if (actionBtn) {
    obState.cardEl.appendChild(el('div', 'row row--wrap', actionBtn, bonusBadge));
  }
  obState.cardEl.appendChild(el('div', 'onboarding-card__foot',
    el('button', {
      type: 'button',
      className: 'btn btn--xs btn--ghost',
      'data-testid': 'onboarding-skip',
      onClick: () => {
        markOnboarded();
        destroyOnboarding();
      }
    }, el('span', { text: obTxt('ob_skip') })),
    el('div', 'row',
      idx > 0 ? el('button', {
        type: 'button',
        className: 'btn btn--xs',
        onClick: () => {
          obState.step = Math.max(0, obState.step - 1);
          obState.opts.navigate?.(steps[obState.step].view);
          renderOnboardingCard();
        }
      }, el('span', { text: obTxt('ob_back') })) : null,
      primaryBtn
    )
  ));

  setTimeout(() => applySpotlight(cur.spotlight), 20);
}

/**
 * Start the interactive Starter Quest (runs Step 0 Language Gateway first unless skipLang:true).
 * @param {{ force?: boolean, skipLang?: boolean, navigate?: (v: string) => void, refresh?: () => void }} [opts]
 */
export function startOnboarding(opts = {}) {
  obState.opts = opts;
  const startQuest = () => {
    obState.active = true;
    obState.step = 0;
    opts.navigate?.('timetable');
    renderOnboardingCard();
  };
  const launchIdentityOrQuest = () => {
    if (!opts.skipIdentity && (!hasIdentityCompleted() || opts.force)) {
      openIdentityGateway({
        onDone: () => {
          opts.refresh?.();
          startQuest();
        },
        onSkip: () => {
          opts.refresh?.();
          startQuest();
        }
      });
      return;
    }
    startQuest();
  };
  if (!opts.skipLang) {
    openLanguageGateway({
      onSelected: () => {
        opts.refresh?.();
        launchIdentityOrQuest();
      },
      onSkip: () => {
        markOnboarded();
        destroyOnboarding();
      }
    });
    return;
  }
  launchIdentityOrQuest();
}

/**
 * Auto-launch only when workspace is completely fresh and not onboarded.
 */
export function maybeLaunchOnboarding(opts = {}) {
  if (!shouldAutoLaunchOnboarding(opts.store)) return false;
  startOnboarding(opts);
  return true;
}
