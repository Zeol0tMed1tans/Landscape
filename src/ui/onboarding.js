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

// Micro 3x5 pixel bitmap font for crisp hand-drawn jiggling "QUEST COMPLETE!" banner
const PX_GLYPHS = {
  Q: [0b111, 0b101, 0b101, 0b111, 0b001],
  U: [0b101, 0b101, 0b101, 0b101, 0b111],
  E: [0b111, 0b100, 0b110, 0b100, 0b111],
  S: [0b111, 0b100, 0b111, 0b001, 0b111],
  T: [0b111, 0b010, 0b010, 0b010, 0b010],
  C: [0b111, 0b100, 0b100, 0b100, 0b111],
  O: [0b111, 0b101, 0b101, 0b101, 0b111],
  M: [0b101, 0b111, 0b111, 0b101, 0b101],
  P: [0b111, 0b101, 0b111, 0b100, 0b100],
  L: [0b100, 0b100, 0b100, 0b100, 0b111],
  '!': [0b010, 0b010, 0b010, 0b000, 0b010],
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
  const palette = ['#ffd166', '#ff4d6d', '#2dd4bf', '#c77dff', '#70d6ff'];
  obState.rockets.push({
    x: side === 'left' ? 22 + ((obState.finaleTick * 3) % 7) : 138 - ((obState.finaleTick * 5) % 7),
    y: 88,
    vy: -8,
    targetY: 20 + ((obState.finaleTick * 7) % 18),
    col: palette[(obState.finaleTick + (side === 'left' ? 0 : 2)) % palette.length],
    side
  });
}

function stepFinaleWorld() {
  const t = obState.finaleTick++;

  // Taper fireworks & bouncy jumps gracefully after ~6s (35 ticks) into calm starlight festival idle!
  const calmPhase = t >= 35;

  if (obState.marioJumpIdx >= 0) {
    obState.marioJumpIdx++;
    if (obState.marioJumpIdx > 6) obState.marioJumpIdx = -1;
  } else if (!calmPhase && t % 10 === 4) {
    obState.marioJumpIdx = 0;
  }

  // Alternating dual-side fireworks launch during active peak salvo only
  if (!calmPhase && t % 5 === 0) spawnSideRocket('left');
  if (!calmPhase && t % 5 === 2) spawnSideRocket('right');

  // Step rockets upward cleanly on quantized grid
  const nextRockets = [];
  for (const r of obState.rockets) {
    r.y += r.vy;
    if (r.y <= r.targetY) {
      // Burst into chunky 8-ray + 4-diag square pixel firework blossoms!
      const dirs = [
        [0, -3], [2, -2], [3, 0], [2, 2], [0, 3], [-2, 2], [-3, 0], [-2, -2],
        [0, -1.6], [1.6, 0], [0, 1.6], [-1.6, 0]
      ];
      for (const [dx, dy] of dirs) {
        obState.sparks.push({ x: r.x, y: r.y, vx: dx, vy: dy, col: r.col, life: 7 });
      }
    } else {
      nextRockets.push(r);
    }
  }
  obState.rockets = nextRockets;

  // Quantized gravity + boil decay on burst sparks
  const nextSparks = [];
  for (const s of obState.sparks) {
    s.x += s.vx;
    s.y += s.vy;
    s.vy += 0.55;
    s.life--;
    if (s.life > 0) nextSparks.push(s);
  }
  obState.sparks = nextSparks;
}

function drawBannerJiggle(ctx, tick) {
  const msg = 'QUEST COMPLETE!';
  let x = 22;
  const baseY = 8;
  for (let i = 0; i < msg.length; i++) {
    const glyph = PX_GLYPHS[msg[i]];
    const boilY = ((tick + i) % 3 === 0) ? -1 : ((tick + i) % 3 === 2 ? 1 : 0);
    if (glyph) {
      for (let r = 0; r < 5; r++) {
        for (let c = 0; c < 3; c++) {
          if ((glyph[r] >> (2 - c)) & 1) {
            ctx.fillStyle = '#090503';
            ctx.fillRect(x + c + 1, baseY + r + boilY + 1, 1, 1);
            ctx.fillStyle = (i % 2 === 0) ? '#ffd166' : '#fef08a';
            ctx.fillRect(x + c, baseY + r + boilY, 1, 1);
          }
        }
      }
    }
    x += msg[i] === ' ' ? 5 : 8;
  }
}

function drawStardewMarioCharacter(ctx, tick, jumpIdx) {
  const cx = 80;
  const floor = 88;
  const arcDy = [2, -6, -13, -17, -13, -6, 1];
  const dy = jumpIdx >= 0 ? arcDy[jumpIdx] : 0;
  const isJumping = jumpIdx >= 1 && jumpIdx <= 5;
  const crouch = jumpIdx === 0 || jumpIdx === 6;
  const jig = (!isJumping && !crouch) ? (tick % 4) : 0;
  const px = (dx, yOff, w, h, col) => {
    ctx.fillStyle = col;
    ctx.fillRect(Math.round(cx + dx), Math.round(floor + dy + yOff), Math.round(w), Math.round(h));
  };

  // Floor shadow
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(cx - (isJumping ? 5 : 8), floor, isJumping ? 10 : 16, 3);

  // Boots (Mario 1-knee-bent kick when jumping, alternating festival jig on ground!)
  if (isJumping) {
    px(-6, -4, 4, 4, '#452312'); // back leg down
    px(2, -7, 5, 4, '#452312');  // front knee bent high!
  } else {
    px(-5, jig === 1 ? -5 : -4, 4, 4, '#452312');
    px(1, jig === 3 ? -5 : -4, 4, 4, '#452312');
  }

  // Blue Denim Overalls
  px(-5, crouch ? -9 : -11, 10, crouch ? 6 : 7, '#1d4ed8');
  px(-4, crouch ? -8 : -10, 8, 4, '#2563eb');
  px(-3, crouch ? -9 : -10, 2, 2, '#ffd166'); // brass overall buttons
  px(1, crouch ? -9 : -10, 2, 2, '#ffd166');

  // Red Plaid Shirt & Arms
  px(-6, crouch ? -13 : -15, 12, 4, '#dc2626');
  if (isJumping) {
    // Classic Mario 1-fist-raised skyward + overhead golden pixel coin/star burst!
    px(-8, -14, 2, 5, '#f8cba6');
    px(6, -24, 3, 10, '#f8cba6');
    // Coin / Star burst above raised fist at jump apex!
    if (jumpIdx >= 2 && jumpIdx <= 4) {
      const sy = jumpIdx === 3 ? -33 : -30;
      px(5, sy, 4, 5, '#ffd166');
      px(6, sy + 1, 2, 3, '#fff9c4');
    }
  } else {
    const lArmY = jig === 0 || jig === 1 ? -19 : -14;
    const rArmY = jig === 2 || jig === 3 ? -19 : -14;
    px(-8, lArmY + (crouch ? 2 : 0), 2, 5, '#f8cba6');
    px(6, rArmY + (crouch ? 2 : 0), 2, 5, '#f8cba6');
  }

  // Head + Rosy Stardew Cheeks
  px(-5, crouch ? -19 : -21, 10, 6, '#f8cba6');
  px(-3, crouch ? -18 : -20, 2, 2, '#18141c');
  px(1, crouch ? -18 : -20, 2, 2, '#18141c');
  px(-4, crouch ? -16 : -18, 2, 1, '#f48fb1');
  px(2, crouch ? -16 : -18, 2, 1, '#f48fb1');

  // Straw Sun-Hat with red festival ribbon + 1px jiggle boil
  const hatBoil = tick % 2 === 0 ? 0 : -1;
  px(-8, (crouch ? -21 : -23) + hatBoil, 16, 2, '#eab308');
  px(-5, (crouch ? -24 : -26) + hatBoil, 10, 3, '#facc15');
  px(-5, (crouch ? -22 : -24) + hatBoil, 10, 1, '#e12d39');
}

function drawFinaleCanvas(canvas) {
  const ctx = canvas.getContext?.('2d');
  if (!ctx) return;
  ctx.imageSmoothingEnabled = false;
  const W = 160;
  const H = 104;
  const t = obState.finaleTick;

  // Starry twilight pixel sky
  ctx.fillStyle = '#11162c';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#1a2342';
  ctx.fillRect(0, 56, W, 32);

  // Jiggling twinkling sky stars
  ctx.fillStyle = '#fef08a';
  [[14, 18], [40, 26], [66, 20], [104, 24], [126, 16], [148, 28]].forEach(([sx, sy], i) => {
    const jx = (t + i) % 2 === 0 ? 0 : 1;
    ctx.fillRect(sx + jx, sy, 2, 2);
  });

  // Snowy festival ground ridge with hand-drawn boil
  ctx.fillStyle = '#255c3c';
  ctx.fillRect(0, 88, W, 16);
  ctx.fillStyle = '#409158';
  for (let gx = 4; gx < W; gx += 12) {
    ctx.fillRect(gx + (t % 2), 88, 6, 3);
  }

  // Dual Left & Right Pixel Mortar Launchers
  [22, 134].forEach((mx) => {
    ctx.fillStyle = '#542c12';
    ctx.fillRect(mx - 2, 82, 6, 6);
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(mx - 1, 83, 4, 2);
  });

  // Rockets ascending cleanly
  for (const r of obState.rockets) {
    const jx = (t % 2 === 0) ? -1 : 1;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(Math.round(r.x), Math.round(r.y), 2, 4);
    ctx.fillStyle = r.col;
    ctx.fillRect(Math.round(r.x + jx), Math.round(r.y + 5), 2, 3);
  }

  // Burst Pixel Sparks with ±1px line boil
  for (const s of obState.sparks) {
    const j = ((Math.round(s.x) + t) % 2 === 0) ? 0 : 1;
    ctx.fillStyle = s.col;
    ctx.fillRect(Math.round(s.x + j), Math.round(s.y), s.life > 3 ? 3 : 2, s.life > 3 ? 3 : 2);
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
    'aria-label': t('ob_finale_title'),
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
      el('div', 'row', createPixelIcon('confetti', 15), el('h2', { className: 'modal__title', text: t('ob_finale_title') }))
    ),
    el('div', 'modal__body stack',
      canvas,
      el('p', { className: 'onboarding-finale__copy', text: t('ob_finale_sub') })
    ),
    el('div', 'modal__foot',
      el('button', {
        type: 'button',
        className: 'btn btn--primary',
        'data-testid': 'onboarding-finale-close',
        onClick: closeModal
      }, createPixelIcon('play', 12), el('span', { text: t('ob_finale_cta') }))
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
      title: zh ? '第 1 步 · 先喂饱课程表' : 'Step 1 · Feed Your Timetable First',
      body: zh
        ? '先把课表放进来！后面的“正在上课 / 下节预告”、速记自动认科目、SHSID GPA 学分和像素小镇街区全靠它自动运转。'
        : 'Feed me your schedule first! Once Timetable is loaded, Right Now / Up Next, Quick-Capture subject matching, GPA credits, and Pixel Village districts wire themselves automatically.',
      actionLabel: zh ? '填入 1 节示例物理课' : 'Fill 1 Demo Class'
    },
    {
      view: 'tasks',
      spotlight: '.quickcap',
      icon: 'bolt',
      title: zh ? '第 2 步 · 一句话施法记作业' : 'Step 2 · Cast 1-Line Task Spells',
      body: zh
        ? '别再填 6 个下拉框啦！打一行如“物理 练习卷3 明天 40分钟 !! #考试”，或点一下魔法词片，科目、截止时间、预算全自动拆好。'
        : 'Forget 6 dropdowns. Type one line like "Phy ws3 tmw 40m !! #exam" (or tap the shorthand chips) and watch Subject, Due, Budget, and Tag snap into place live.',
      actionLabel: zh ? '自动输入示范咒语' : 'Auto-Type Demo Spell'
    },
    {
      view: 'today',
      spotlight: '.budget-card',
      icon: 'hourglass',
      title: zh ? '第 3 步 · 精力预算与学习小镇' : 'Step 3 · Effort Budget & Study Valley',
      body: zh
        ? '你填的 40m 会自动统计成今晚负载。拖欠别慌——点一下宽容顺延零负罪感调整；底下还有四季像素村民陪你一起专注！'
        : 'Your 40m estimates guard Tonight\'s Effort Budget so you know if tonight is chill or overloaded. Missed deadlines? Use 1-tap Forgiveness guilt-free—while Study Valley villagers cheer you on!',
      actionLabel: zh ? '试用 1 键专注计时' : 'Test 1-Click Focus'
    },
    {
      view: 'notes',
      spotlight: '#folio-stage, .notes-list, .topbar',
      icon: 'village',
      title: zh ? '第 4 步 · 像素小镇与学习工坊' : 'Step 4 · Pixel Village & Study Studios',
      body: zh
        ? '每门科目都是一片像素街区，每篇笔记就是一栋小屋（赶时间时随时切回极速列表）！此外“学习”页还藏着 SHSID GPA、科学计算器与公式卡。'
        : 'Every Subject is a village district and every Note is its own pixel cottage (or switch to Fast List before class!). Plus SHSID GPA, SciCalc & Flashcards live inside Study.',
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
      'aria-label': t('ob_guide_label')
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
    text: bonusClaimed ? t('ob_bonus_claimed') : t('ob_claim_bonus'),
    onClick: () => {
      if (bonusClaimed) return;
      bonusClaimed = true;
      claimQuestBonus(store);
      playSuccessChime();
      bonusBadge.disabled = true;
      bonusBadge.className = 'btn btn--xs btn--soft';
      bonusBadge.textContent = t('ob_bonus_claimed');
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
    }, createPixelIcon(cur.icon, 12), el('span', { text: cur.actionLabel }))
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
    }, createPixelIcon('confetti', 12), el('span', { text: t('ob_finish') }))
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
    }, el('span', { text: t('ob_next') }));

  obState.cardEl.appendChild(el('div', 'onboarding-card__head',
    el('div', 'row', createPixelIcon('quest', 13), el('strong', { text: cur.title })),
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
    }, el('span', { text: t('ob_skip') })),
    el('div', 'row',
      idx > 0 ? el('button', {
        type: 'button',
        className: 'btn btn--xs',
        onClick: () => {
          obState.step = Math.max(0, obState.step - 1);
          obState.opts.navigate?.(steps[obState.step].view);
          renderOnboardingCard();
        }
      }, el('span', { text: t('ob_back') })) : null,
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
  const launchLangOrQuest = () => {
    if (!opts.skipLang) {
      openLanguageGateway({
        onSelected: () => {
          opts.refresh?.();
          startQuest();
        },
        onSkip: () => {
          markOnboarded();
          destroyOnboarding();
        }
      });
      return;
    }
    startQuest();
  };
  if (!opts.skipIdentity && (!hasIdentityCompleted() || opts.force)) {
    openIdentityGateway({
      onDone: () => {
        opts.refresh?.();
        launchLangOrQuest();
      },
      onSkip: launchLangOrQuest
    });
    return;
  }
  launchLangOrQuest();
}

/**
 * Auto-launch only when workspace is completely fresh and not onboarded.
 */
export function maybeLaunchOnboarding(opts = {}) {
  if (!shouldAutoLaunchOnboarding(opts.store)) return false;
  startOnboarding(opts);
  return true;
}
