/**
 * @fileoverview Shared 60/120fps Pointer-Event Modular Tag Shelf & GPU FLIP Flight Engine.
 * Zero HTML5 draggable overhead, compositor-only translate3d transforms inside rAF,
 * zero innerHTML, zero Unicode emojis.
 */
import { el } from './dom.js';
import { createPixelIcon } from './pixel-icons.js';

const DUE_STRIP_RE = /(?:^|\s)(today|tod|tonight|tmw|tmrw|tomorrow|wknd|weekend|mon|monday|tue|tuesday|wed|wednesday|thu|thursday|fri|friday|sat|saturday|sun|sunday|今天|今日|今晚|明天|明日|后天|下周一|周末)(?=\s|$)/gi;
const EST_STRIP_RE = /(?:^|\s)(\d+\s*(?:m|h|min|mins|hr|hrs|分钟|小时))(?=\s|$)/gi;
const PRI_STRIP_RE = /(?:^|\s)(!!|!high|!urgent|!重要|!紧急|!low|!)(?=\s|$)/gi;

const raf = (fn) => (typeof globalThis.requestAnimationFrame === 'function' ? globalThis.requestAnimationFrame(fn) : setTimeout(fn, 16));
const caf = (id) => (typeof globalThis.cancelAnimationFrame === 'function' ? globalThis.cancelAnimationFrame(id) : clearTimeout(id));
const prefersReducedMotion = () => Boolean(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);

/**
 * Build expanded modular shorthand tag list (up to 6 subjects + when + duration + priority + kind).
 * @param {any} store
 * @param {boolean} zh
 */
export function buildModularTagSpecs(store, zh) {
  const activeSubs = (store?.activeSubjects?.() || []).slice(0, 6);
  const subjTokens = activeSubs.length
    ? activeSubs.map((s) => {
      const code = String(s.code || '').trim();
      const rawName = String(store?.subjectName?.(s.id) || s.name || '').trim();
      const shortTok = code && code.length <= 10 ? code : (rawName.split(/\s+/)[0] || rawName).slice(0, 12);
      return { token: shortTok, group: 'subj', icon: 'book' };
    })
    : (zh ? ['物理', '数学', '生物', '化学', '英语', '历史'] : ['Phy', 'Math', 'Bio', 'Chem', 'Eng', 'Hist']).map(
      (token) => ({ token, group: 'subj', icon: 'book' })
    );

  const dueTokens = (zh ? ['今天', '明天', '后天', '下周一', '周末'] : ['today', 'tmw', 'fri', 'mon', 'wknd']).map(
    (token) => ({ token, group: 'due', icon: 'calendar' })
  );
  const estTokens = (zh ? ['15分钟', '30分钟', '45分钟', '1小时', '2小时'] : ['15m', '30m', '45m', '1h', '2h']).map(
    (token) => ({ token, group: 'est', icon: 'hourglass' })
  );
  const priTokens = ['!', '!!'].map((token) => ({ token, group: 'priority', icon: 'flame' }));
  const kindTokens = (zh ? ['#考试', '#测验', '#订正', '#实验', '#论文', '#阅读'] : ['#exam', '#quiz', '#correction', '#lab', '#essay', '#reading']).map(
    (token) => ({ token, group: 'tag', icon: 'tag' })
  );

  return [...subjTokens, ...dueTokens, ...estTokens, ...priTokens, ...kindTokens];
}

function splitWords(text) {
  return String(text || '').trim().split(/\s+/).filter(Boolean);
}

/**
 * Pure word-boundary insertion / toggle / drop-at-index helper.
 * @param {string} currentText
 * @param {string} tok
 * @param {string} group
 * @param {number | null} [dropFraction]
 */
export function insertModularToken(currentText, tok, group, dropFraction = null) {
  let text = String(currentText || '').trim();
  const hasExact = splitWords(text).some((w) => w.toLowerCase() === tok.toLowerCase());

  if (typeof dropFraction === 'number' && Number.isFinite(dropFraction)) {
    if (group === 'due') text = text.replace(DUE_STRIP_RE, ' ');
    else if (group === 'est') text = text.replace(EST_STRIP_RE, ' ');
    else if (group === 'priority') text = text.replace(PRI_STRIP_RE, ' ');
    const words = splitWords(text).filter((w) => w.toLowerCase() !== tok.toLowerCase());
    const clamped = Math.max(0, Math.min(1, dropFraction));
    const idx = Math.max(0, Math.min(words.length, Math.round(clamped * words.length)));
    words.splice(idx, 0, tok);
    return words.join(' ');
  }

  if (group === 'priority') {
    text = text.replace(PRI_STRIP_RE, ' ').replace(/\s+/g, ' ').trim();
    if (!hasExact) text = text ? `${text} ${tok}` : tok;
    return text;
  }
  if (group === 'due') {
    text = text.replace(DUE_STRIP_RE, ' ').replace(/\s+/g, ' ').trim();
    return hasExact ? text : (text ? `${text} ${tok}` : tok);
  }
  if (group === 'est') {
    text = text.replace(EST_STRIP_RE, ' ').replace(/\s+/g, ' ').trim();
    return hasExact ? text : (text ? `${text} ${tok}` : tok);
  }
  if (group === 'tag') {
    const words = splitWords(text);
    return hasExact
      ? words.filter((w) => w.toLowerCase() !== tok.toLowerCase()).join(' ')
      : (text ? `${text} ${tok}` : tok);
  }
  const words = splitWords(text);
  return hasExact
    ? words.filter((w) => w.toLowerCase() !== tok.toLowerCase()).join(' ')
    : (text ? `${tok} ${text}` : tok);
}

function isRectHit(rect, x, y, padY = 16, padX = 8) {
  if (!rect || (!rect.width && !rect.height)) return false;
  return x >= rect.left - padX && x <= rect.right + padX && y >= rect.top - padY && y <= rect.bottom + padY;
}

function removeNodeSafe(node) {
  try {
    if (node && node.parentNode) node.parentNode.removeChild(node);
  } catch (_) {}
}

function finishGhostSpring(ghost, toRect, absorb = false) {
  const reduced = prefersReducedMotion();
  if (!ghost || reduced || typeof ghost.animate !== 'function' || !toRect) {
    removeNodeSafe(ghost);
    return;
  }
  const cur = ghost.style.transform || 'translate3d(0px, 0px, 0px)';
  const tx = absorb ? `${Math.round(toRect.x)}px` : `${Math.round(toRect.left)}px`;
  const ty = absorb ? `${Math.round(toRect.y)}px` : `${Math.round(toRect.top)}px`;
  const endTf = `translate3d(${tx}, ${ty}, 0) scale(${absorb ? 0.86 : 1})`;
  const anim = ghost.animate(
    absorb
      ? [{ transform: cur, opacity: 1 }, { transform: endTf, opacity: 0 }]
      : [{ transform: cur, opacity: 0.95 }, { transform: endTf, opacity: 0.7 }],
    {
      duration: absorb ? 140 : 180,
      easing: absorb ? 'cubic-bezier(0.2, 0.9, 0.3, 1)' : 'cubic-bezier(0.22, 1, 0.36, 1)',
      fill: 'forwards'
    }
  );
  const done = () => removeNodeSafe(ghost);
  if (anim && anim.finished && typeof anim.finished.then === 'function') {
    anim.finished.then(done, done);
  } else {
    setTimeout(done, absorb ? 150 : 190);
  }
}

/**
 * Mount shared monochrome modular tag tray with tap + GPU pointer drag-and-drop into input.
 */
export function mountModularTagShelf(opts) {
  const { store, zh, input, onChange, testId = 'quickcap-tokens' } = opts || {};
  const specs = buildModularTagSpecs(store, Boolean(zh));
  const tokensEl = el('div', { className: 'quickcap__tokens', 'data-testid': testId });
  const entries = [];

  for (const spec of specs) {
    let suppressClick = false;
    const btn = el('button', {
      type: 'button',
      className: 'chip quickcap__tok',
      'data-tok': spec.token,
      'data-group': spec.group,
      'aria-pressed': 'false',
      onClick: () => {
        if (suppressClick) {
          suppressClick = false;
          return;
        }
        input.value = insertModularToken(input.value, spec.token, spec.group, null);
        input.focus?.();
        onChange?.();
      }
    }, createPixelIcon(spec.icon, 10), el('span', { text: spec.token }));

    btn.addEventListener('pointerdown', (e) => {
      if (e.button && e.button !== 0) return;
      const startX = Number(e.clientX) || 0;
      const startY = Number(e.clientY) || 0;
      let lastX = startX;
      let lastY = startY;
      let dragging = false;
      let rafId = 0;
      let ghost = null;
      const originRect = btn.getBoundingClientRect?.();

      const applyFrame = () => {
        rafId = 0;
        if (!ghost) return;
        const gx = Math.round(lastX - (originRect?.width || 44) * 0.5);
        const gy = Math.round(lastY - 14);
        ghost.style.transform = `translate3d(${gx}px, ${gy}px, 0) scale(1.06)`;
        const over = isRectHit(input.getBoundingClientRect?.(), lastX, lastY, 16, 8);
        input.classList?.toggle?.('is-drop-target', over);
      };

      const onMove = (ev) => {
        lastX = Number(ev.clientX) || 0;
        lastY = Number(ev.clientY) || 0;
        if (!dragging && Math.hypot(lastX - startX, lastY - startY) >= 6) {
          dragging = true;
          btn.classList?.add('is-dragging');
          ghost = el('div', { className: 'tag-drag-ghost', 'aria-hidden': 'true' },
            createPixelIcon(spec.icon, 10),
            el('span', { text: spec.token })
          );
          document.body?.appendChild?.(ghost);
          applyFrame();
        }
        if (dragging && !rafId) rafId = raf(applyFrame);
      };

      const cleanup = () => {
        if (rafId) caf(rafId);
        rafId = 0;
        document.removeEventListener('pointermove', onMove);
        document.removeEventListener('pointerup', onUp);
        document.removeEventListener('pointercancel', onCancel);
        btn.classList?.remove('is-dragging');
        input.classList?.remove?.('is-drop-target');
      };

      const onUp = (ev) => {
        const upX = Number(ev.clientX) || lastX;
        const upY = Number(ev.clientY) || lastY;
        const wasDragging = dragging;
        const activeGhost = ghost;
        ghost = null;
        cleanup();
        if (!wasDragging) return;
        suppressClick = true;
        setTimeout(() => { suppressClick = false; }, 0);

        const rect = input.getBoundingClientRect?.();
        if (isRectHit(rect, upX, upY, 16, 8)) {
          const frac = Math.max(0, Math.min(1, (upX - rect.left) / Math.max(1, rect.width)));
          input.value = insertModularToken(input.value, spec.token, spec.group, frac);
          input.focus?.();
          onChange?.();
          finishGhostSpring(activeGhost, { x: upX - 18, y: upY - 12 }, true);
        } else {
          finishGhostSpring(activeGhost, originRect, false);
        }
      };

      const onCancel = () => {
        const activeGhost = ghost;
        ghost = null;
        cleanup();
        removeNodeSafe(activeGhost);
      };

      document.addEventListener('pointermove', onMove);
      document.addEventListener('pointerup', onUp);
      document.addEventListener('pointercancel', onCancel);
    });

    entries.push({ token: spec.token, btn });
    tokensEl.appendChild(btn);
  }

  const syncActive = (val) => {
    const wordSet = new Set(splitWords(val).map((w) => w.toLowerCase()));
    for (const item of entries) {
      const hit = wordSet.has(item.token.toLowerCase());
      item.btn.classList.toggle('is-active', hit);
      item.btn.setAttribute('aria-pressed', String(hit));
    }
  };

  return { el: tokensEl, syncActive };
}

/**
 * Enable dragging the live-preview pill directly onto a target task list container.
 */
export function bindPreviewDragToList(previewEl, opts = {}) {
  const { getSummary, getDropZone, onCommit } = opts;
  if (!previewEl) return;
  previewEl.addEventListener('pointerdown', (e) => {
    if (e.button && e.button !== 0) return;
    const summary = String(getSummary?.() || '').trim();
    if (!summary) return;
    const startX = Number(e.clientX) || 0;
    const startY = Number(e.clientY) || 0;
    let lastX = startX;
    let lastY = startY;
    let dragging = false;
    let rafId = 0;
    let ghost = null;
    const originRect = previewEl.getBoundingClientRect?.();

    const frame = () => {
      rafId = 0;
      if (!ghost) return;
      ghost.style.transform = `translate3d(${Math.round(lastX - 60)}px, ${Math.round(lastY - 14)}px, 0) scale(1.04)`;
      const dz = getDropZone?.();
      dz?.classList?.toggle?.('is-drop-target', isRectHit(dz?.getBoundingClientRect?.(), lastX, lastY, 18, 12));
    };

    const stopListeners = () => {
      if (rafId) caf(rafId);
      rafId = 0;
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerup', onUp);
      document.removeEventListener('pointercancel', onCancel);
      getDropZone?.()?.classList?.remove?.('is-drop-target');
    };

    const onMove = (ev) => {
      lastX = Number(ev.clientX) || 0;
      lastY = Number(ev.clientY) || 0;
      if (!dragging && Math.hypot(lastX - startX, lastY - startY) >= 6) {
        dragging = true;
        ghost = el('div', { className: 'tag-drag-ghost', 'aria-hidden': 'true' },
          el('span', { text: summary.slice(0, 44) })
        );
        document.body?.appendChild?.(ghost);
        frame();
      }
      if (dragging && !rafId) rafId = raf(frame);
    };

    const onUp = (ev) => {
      const upX = Number(ev.clientX) || lastX;
      const upY = Number(ev.clientY) || lastY;
      const dz = getDropZone?.();
      const dropRect = dz?.getBoundingClientRect?.();
      const srcRect = ghost?.getBoundingClientRect?.() || originRect;
      const activeGhost = ghost;
      const didDrag = dragging;
      ghost = null;
      stopListeners();
      if (!didDrag) return;
      removeNodeSafe(activeGhost);
      if (isRectHit(dropRect, upX, upY, 18, 12)) {
        onCommit?.({ srcRect });
      }
    };

    const onCancel = () => {
      const activeGhost = ghost;
      ghost = null;
      stopListeners();
      removeNodeSafe(activeGhost);
    };

    document.addEventListener('pointermove', onMove);
    document.addEventListener('pointerup', onUp);
    document.addEventListener('pointercancel', onCancel);
  });
}

/**
 * Brief accent land pulse for nav/row targets.
 * @param {HTMLElement | null} destEl
 */
export function pulseNavLanding(destEl) {
  if (!destEl?.classList) return;
  destEl.classList.add('is-fly-landed');
  setTimeout(() => destEl.classList?.remove?.('is-fly-landed'), 420);
}

/**
 * GPU FLIP flight animation from source rect to newly inserted list row / nav target.
 * @param {{ left: number, top: number, width: number, height: number } | null} srcRect
 * @param {HTMLElement | null} destEl
 * @param {string} label
 */
export function flyCapsuleToTarget(srcRect, destEl, label) {
  if (!srcRect || !destEl || prefersReducedMotion()) return;
  const destRect = destEl.getBoundingClientRect?.();
  if (!destRect || (!destRect.width && !destRect.height)) return;

  pulseNavLanding(destEl);
  if (typeof destEl.animate === 'function') {
    destEl.animate(
      [
        { opacity: 0, transform: 'translate3d(0, -10px, 0)' },
        { opacity: 1, transform: 'translate3d(0, 0, 0)' }
      ],
      { duration: 280, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
    );
  }

  if (!document.body?.appendChild) return;
  const pill = el('div', { className: 'tag-fly-pill', 'aria-hidden': 'true' },
    el('span', { text: String(label || '').slice(0, 48) })
  );
  document.body.appendChild(pill);
  if (typeof pill.animate !== 'function') {
    removeNodeSafe(pill);
    return;
  }
  const fromX = Math.round(srcRect.left);
  const fromY = Math.round(srcRect.top);
  const toX = Math.round(destRect.left + Math.min(24, destRect.width * 0.25));
  const toY = Math.round(destRect.top + Math.max(4, (destRect.height - 24) * 0.5));
  const anim = pill.animate(
    [
      { transform: `translate3d(${fromX}px, ${fromY}px, 0) scale(1)`, opacity: 0.96 },
      { transform: `translate3d(${toX}px, ${toY}px, 0) scale(0.92)`, opacity: 0 }
    ],
    { duration: 300, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'forwards' }
  );
  const cleanup = () => removeNodeSafe(pill);
  if (anim && anim.finished && typeof anim.finished.then === 'function') {
    anim.finished.then(cleanup, cleanup);
  } else {
    setTimeout(cleanup, 320);
  }
}
