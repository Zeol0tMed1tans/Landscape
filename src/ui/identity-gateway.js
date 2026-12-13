/**
 * @fileoverview Step -1 Pre-Language Identity Gateway ("Who Are You?").
 * Launches strictly before Step 0 Language Gateway on fresh workspaces.
 * Features a top-perched shifting pixel character cycling diverse ethnicities,
 * skin tones, hair textures & clothes for 7 seconds before turning into a pure
 * black shadow silhouette with a crisp pale-gold 1px rim & bobbing pixel "?".
 */
import { el } from './dom.js';
import { isZh } from '../core/i18n.js';
import { getStore } from '../core/env.js';
import { drawGenderFigureCanvas } from './user-profile.js';

const LS_ID_DONE = 'sp.v10.identity_done';
const MORPH_MS = 450;
const MYSTERY_THRESHOLD_MS = 7000;

const PERSONAS = [
  { skin: '#f8d5c2', hair: '#2c1b12', coat: '#3b82f6', style: 'straight' },
  { skin: '#8d5524', hair: '#151218', coat: '#f59e0b', style: 'afro' },
  { skin: '#e5b887', hair: '#4a2b13', coat: '#ef4444', style: 'bun' },
  { skin: '#5c3317', hair: '#0d0c10', coat: '#10b981', style: 'braids' },
  { skin: '#c68642', hair: '#2b1e16', coat: '#8b5cf6', style: 'wavy' },
  { skin: '#ffe0bd', hair: '#c2410c', coat: '#14b8a6', style: 'fade' },
  { skin: '#a5693d', hair: '#19161b', coat: '#ec4899', style: 'afro' },
  { skin: '#f1c27d', hair: '#1f2430', coat: '#eab308', style: 'straight' }
];

const idState = {
  open: false,
  cardEl: null,
  canvasEl: null,
  maleFigureEl: null,
  femaleFigureEl: null,
  inputEl: null,
  timerId: 0,
  elapsedMs: 0,
  tick: 0,
  mode: 'morphing'
};

export function hasIdentityCompleted(storeOverride) {
  const store = storeOverride || getStore();
  if (String(store?.settings?.()?.displayName || '').trim()) return true;
  try {
    if (localStorage.getItem(LS_ID_DONE) === '1') return true;
  } catch (_) {}
  return false;
}

export function getIdentityGatewayState() {
  return {
    open: idState.open,
    elapsedMs: idState.elapsedMs,
    tick: idState.tick,
    mode: idState.mode
  };
}

function drawPerchCharacter(canvas) {
  const ctx = canvas?.getContext?.('2d');
  if (!ctx) return;
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, 36, 36);
  const px = (x, y, w, h, c) => {
    ctx.fillStyle = c;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  };

  if (idState.mode === 'mystery') {
    const rim = '#e9d8a6';
    const blk = '#050507';
    // Bobbing pixel '?' above head
    const bob = idState.tick % 2 === 0 ? 0 : 1;
    px(16, 1 + bob, 4, 1, rim);
    px(19, 2 + bob, 1, 2, rim);
    px(17, 4 + bob, 2, 1, rim);
    px(17, 6 + bob, 2, 1, rim);
    // Crisp 1px pale-gold/bone rim around pure black silhouette so dark themes contrast cleanly
    px(12, 9, 12, 11, rim);
    px(11, 20, 14, 10, rim);
    px(12, 30, 4, 5, rim);
    px(20, 30, 4, 5, rim);
    // Pure black inner silhouette
    px(13, 10, 10, 9, blk);
    px(12, 21, 12, 8, blk);
    px(13, 29, 2, 5, blk);
    px(21, 29, 2, 5, blk);
    return;
  }

  const p = PERSONAS[idState.tick % PERSONAS.length];
  const rim = '#18141c';
  // Hair silhouette
  if (p.style === 'afro') {
    px(10, 7, 16, 12, rim);
    px(11, 8, 14, 10, p.hair);
  } else if (p.style === 'bun') {
    px(15, 5, 6, 4, p.hair);
    px(12, 9, 12, 9, rim);
    px(13, 10, 10, 7, p.hair);
  } else if (p.style === 'braids') {
    px(12, 9, 12, 12, p.hair);
    px(10, 14, 2, 9, p.hair);
    px(24, 14, 2, 9, p.hair);
  } else {
    px(12, 9, 12, 10, rim);
    px(13, 10, 10, 8, p.hair);
  }
  // Face + eyes + smile
  px(13, 12, 10, 8, p.skin);
  px(14, 10, 8, 3, p.hair);
  px(15, 15, 1, 2, '#18141c');
  px(20, 15, 1, 2, '#18141c');
  // Torso outfit
  px(11, 20, 14, 10, rim);
  px(12, 21, 12, 8, p.coat);
  px(10, 22, 2, 5, p.skin);
  px(24, 22, 2, 5, p.skin);
  // Dangling sitting legs
  const kick = idState.tick % 2;
  px(13, 29, 3, 5 + kick, '#2b3040');
  px(20, 29, 3, 6 - kick, '#2b3040');
}

export function stepIdentityMorph(deltaMs = MORPH_MS) {
  idState.elapsedMs += Math.max(0, Number(deltaMs) || 0);
  idState.tick += 1;
  idState.mode = idState.elapsedMs >= MYSTERY_THRESHOLD_MS ? 'mystery' : 'morphing';
  if (idState.canvasEl) {
    idState.canvasEl.setAttribute('data-state', idState.mode);
    drawPerchCharacter(idState.canvasEl);
  }
  if (idState.maleFigureEl) drawGenderFigureCanvas(idState.maleFigureEl, 'male', idState.tick);
  if (idState.femaleFigureEl) drawGenderFigureCanvas(idState.femaleFigureEl, 'female', idState.tick);
  return getIdentityGatewayState();
}

export function destroyIdentityGateway() {
  if (idState.timerId) {
    clearInterval(idState.timerId);
    idState.timerId = 0;
  }
  if (idState.cardEl) {
    idState.cardEl.remove?.();
    idState.cardEl = null;
  }
  idState.canvasEl = null;
  idState.maleFigureEl = null;
  idState.femaleFigureEl = null;
  idState.inputEl = null;
  idState.open = false;
}

/**
 * Open Step -1 Pre-Language Name Identity Gateway.
 * @param {{ onDone?: (name: string) => void, onSkip?: () => void, instant?: boolean }} [opts]
 */
export function openIdentityGateway(opts = {}) {
  const doc = globalThis.document;
  if (!doc?.body) return null;
  destroyIdentityGateway();

  idState.open = true;
  idState.elapsedMs = 0;
  idState.tick = 0;
  idState.mode = 'morphing';

  const perchCanvas = el('canvas', {
    width: 36,
    height: 36,
    className: 'identity-perch',
    'data-testid': 'identity-perch-canvas',
    'data-state': 'morphing',
    'aria-hidden': 'true'
  });
  idState.canvasEl = perchCanvas;
  drawPerchCharacter(perchCanvas);

  const zh = isZh();
  const curStore = getStore();
  let selectedGender = curStore?.settings?.()?.userGender === 'female' || curStore?.settings?.()?.userGender === 'male'
    ? curStore.settings().userGender
    : '';

  const nameInp = el('input', {
    type: 'text',
    className: 'input',
    autofocus: true,
    'data-testid': 'identity-name-input',
    placeholder: zh ? '例如：小明…' : 'e.g. Alex…',
    'aria-label': zh ? '账册署名' : 'What should we call you?'
  });
  idState.inputEl = nameInp;

  const maleCvs = el('canvas', { width: 48, height: 64, 'data-testid': 'identity-figure-male', style: { width: '48px', height: '64px', imageRendering: 'pixelated' } });
  const femaleCvs = el('canvas', { width: 48, height: 64, 'data-testid': 'identity-figure-female', style: { width: '48px', height: '64px', imageRendering: 'pixelated' } });
  idState.maleFigureEl = maleCvs;
  idState.femaleFigureEl = femaleCvs;
  drawGenderFigureCanvas(maleCvs, 'male', 0);
  drawGenderFigureCanvas(femaleCvs, 'female', 0);

  const maleBtn = el('button', {
    type: 'button',
    className: `btn btn--sm${selectedGender === 'male' ? ' btn--primary' : ' btn--soft'}`,
    'data-testid': 'identity-gender-male',
    'aria-pressed': String(selectedGender === 'male'),
    style: { flex: '1', height: 'auto', padding: '8px', flexDirection: 'column', gap: '4px' }
  }, maleCvs, el('span', { text: zh ? '男生' : 'Male' }));

  const femaleBtn = el('button', {
    type: 'button',
    className: `btn btn--sm${selectedGender === 'female' ? ' btn--primary' : ' btn--soft'}`,
    'data-testid': 'identity-gender-female',
    'aria-pressed': String(selectedGender === 'female'),
    style: { flex: '1', height: 'auto', padding: '8px', flexDirection: 'column', gap: '4px' }
  }, femaleCvs, el('span', { text: zh ? '女生' : 'Female' }));

  const syncGenderUi = () => {
    maleBtn.className = `btn btn--sm${selectedGender === 'male' ? ' btn--primary' : ' btn--soft'}`;
    femaleBtn.className = `btn btn--sm${selectedGender === 'female' ? ' btn--primary' : ' btn--soft'}`;
    maleBtn.setAttribute('aria-pressed', String(selectedGender === 'male'));
    femaleBtn.setAttribute('aria-pressed', String(selectedGender === 'female'));
  };
  maleBtn.addEventListener('click', () => {
    selectedGender = selectedGender === 'male' ? '' : 'male';
    syncGenderUi();
  });
  femaleBtn.addEventListener('click', () => {
    selectedGender = selectedGender === 'female' ? '' : 'female';
    syncGenderUi();
  });

  const genderPicker = el('div', { className: 'stack', 'data-testid': 'identity-gender-picker', style: { width: '100%' } },
    el('span', { className: 'field__label', text: zh ? '选择性别形象（可选）' : 'Select Figure / Gender (optional)' }),
    el('div', 'row', maleBtn, femaleBtn)
  );

  const commit = () => {
    const clean = nameInp.value.trim().slice(0, 40);
    const store = getStore();
    const patch = {};
    if (clean) {
      patch.displayName = clean;
      patch.anonymousAgency = false;
    }
    if (selectedGender) patch.userGender = selectedGender;
    if (Object.keys(patch).length) store?.setSettings?.(patch);
    try { localStorage.setItem(LS_ID_DONE, '1'); } catch (_) {}
    destroyIdentityGateway();
    opts.onDone?.(clean);
  };

  const skip = () => {
    if (selectedGender) getStore()?.setSettings?.({ userGender: selectedGender });
    try { localStorage.setItem(LS_ID_DONE, '1'); } catch (_) {}
    destroyIdentityGateway();
    opts.onSkip?.();
  };

  const forgetName = () => {
    const store = getStore();
    idState.mode = 'mystery';
    perchCanvas.setAttribute('data-state', 'mystery');
    drawPerchCharacter(perchCanvas);
    store?.setSettings?.({ displayName: '', anonymousAgency: true, ...(selectedGender ? { userGender: selectedGender } : {}) });
    try { localStorage.setItem(LS_ID_DONE, '1'); } catch (_) {}
    destroyIdentityGateway();
    opts.onSkip?.();
  };

  nameInp.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      commit();
    }
  });

  const card = el('div', {
    className: 'card card--pad identity-gw',
    role: 'dialog',
    'aria-modal': 'true',
    'data-testid': 'identity-gateway'
  },
  perchCanvas,
  el('div', { className: 'identity-gw__title', text: zh ? '账册将如何署名？' : 'What name shall the ledger keep?' }),
  el('div', { className: 'identity-gw__sub', text: zh ? '亦可随时于设置中更改或任吾名被遗忘。' : 'You can change or forget your name anytime in Settings.' }),
  nameInp,
  genderPicker,
  el('div', 'row row--between',
    el('button', {
      type: 'button',
      className: 'btn btn--xs btn--ghost',
      'data-testid': 'identity-skip-btn',
      text: zh ? '暂不作答' : 'Ask Not Now',
      onClick: skip
    }),
    el('button', {
      type: 'button',
      className: 'btn btn--sm btn--primary',
      'data-testid': 'identity-submit-btn',
      text: zh ? '铭记此名 →' : 'Inscribe Name →',
      onClick: commit
    })
  ),
  el('button', {
    type: 'button',
    className: 'btn btn--xs btn--ghost',
    'data-testid': 'identity-forget-name-btn',
    style: {
      whiteSpace: 'normal',
      height: 'auto',
      minHeight: '32px',
      lineHeight: '1.35',
      padding: '6px 10px',
      width: '100%'
    },
    text: zh ? '不愿具名 · 任吾名被遗忘' : 'Prefer not to say · Let my name be forgotten',
    onClick: forgetName
  }));

  const backdrop = el('div', { className: 'modal-backdrop' }, card);
  doc.body.appendChild(backdrop);
  idState.cardEl = backdrop;
  if (opts.instant) nameInp.focus?.();
  else setTimeout(() => nameInp.focus?.(), 20);

  if (!opts.instant && typeof globalThis.setInterval === 'function') {
    idState.timerId = setInterval(() => {
      if (!backdrop.isConnected) {
        destroyIdentityGateway();
        return;
      }
      stepIdentityMorph(MORPH_MS);
    }, MORPH_MS);
  }

  return backdrop;
}
