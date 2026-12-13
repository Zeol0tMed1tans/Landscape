/**
 * @fileoverview Builder's Atelier — Composable Active Arrangements (`Store.toolLayout`)
 * & Subject Opus Progression (`Trace -> Fragment -> Sonnet -> Opus` + Broadsheet compiler).
 * Bundled exclusively inside `dist/study.js` (+0 B in `dist/core.js`). Zero innerHTML.
 */
import { clear, el } from '../../ui/dom.js';
import { isZh, t } from '../../core/i18n.js';
import { getStore, getU } from '../../core/env.js';
import { createPixelIcon } from '../../ui/pixel-icons.js';
import { showToast } from '../../ui/toast.js';
import { evaluateCasExpression } from '../../cas/index.ts';
import { startFocusTask } from '../../ui/focus-dock.js';
import { createCardShadeControl } from '../../ui/card-shade.js';

export const ATELIER_INSTRUMENTS = [
  { id: 'inst_principia', order: 0, hidden: false, en: 'Principia Evaluator', zh: '公理速算器' },
  { id: 'inst_echo', order: 1, hidden: false, en: 'Remembrance Peek', zh: '抗遗忘回响' },
  { id: 'inst_vigil', order: 2, hidden: false, en: 'Vigil Watch', zh: '守夜计时' },
  { id: 'inst_omen', order: 3, hidden: false, en: 'Long-Horizon Omen', zh: '远期推演' }
];

export const OPUS_STAGES = ['Draft', 'Notes', 'Guide', 'Complete'];

function subjMatches(recSubjId, sid) {
  const r = String(recSubjId || '');
  return r === sid || r === `ps_${sid}`;
}

/**
 * Compute deterministic Trace -> Fragment -> Sonnet -> Opus progression per active subject.
 * @param {any} storeOverride
 */
export function computeCourseOpuses(storeOverride) {
  const store = storeOverride || getStore();
  if (!store) return [];
  const subs = store.activeSubjects?.() || [];
  const fNotes = (store.all?.('folio_note') || []).filter((n) => n && !n._del && !n.unspoken);
  const rawNotes = (store.all?.('notes') || []).filter((n) => n && !n._del && !n.unspoken);
  const cards = (store.all?.('flashcards') || []).filter((c) => c && !c._del);
  const mistakes = (store.all?.('mistakes') || []).filter((m) => m && !m._del);
  const sessions = (store.all?.('studySessions') || []).filter((s) => s && !s._del);

  return subs.map((s) => {
    const sid = s.id;
    const notesCount = fNotes.filter((n) => subjMatches(n.subjectId, sid)).length
      + rawNotes.filter((n) => subjMatches(n.subjectId, sid)).length;
    const cardsCount = cards.filter((c) => subjMatches(c.subjectId, sid)).length;
    const mistakesCount = mistakes.filter((m) => subjMatches(m.subjectId, sid)).length;
    const focusMins = sessions
      .filter((ss) => subjMatches(ss.subjectId, sid))
      .reduce((acc, ss) => acc + Math.max(0, Number(ss.minutes) || 0), 0);
    const weight = notesCount * 2 + cardsCount + mistakesCount + Math.floor(focusMins / 25);
    const stage = weight >= 8 ? 'Complete' : weight >= 4 ? 'Guide' : weight >= 2 ? 'Notes' : 'Draft';
    return {
      subjectId: sid,
      name: store.subjectName?.(sid) || s.name || sid,
      color: store.subjectColor?.(sid) || s.color || '#d4b06a',
      notesCount,
      cardsCount,
      mistakesCount,
      focusMins,
      weight,
      stage
    };
  });
}

/**
 * Compile a subject's preserved memories, FSRS cards, and mistake scars into a unified Broadsheet memory.
 * Excludes `unspoken` private records completely.
 */
export function compileSubjectBroadsheet(subjectId, deps = {}) {
  const store = deps.store || getStore();
  if (!store || !subjectId) return { ok: false };
  const sName = store.subjectName?.(subjectId) || subjectId;
  const notes = [
    ...(store.all?.('folio_note') || []),
    ...(store.all?.('notes') || [])
  ].filter((n) => n && !n._del && !n.unspoken && subjMatches(n.subjectId, subjectId));
  const cards = (store.all?.('flashcards') || []).filter((c) => c && !c._del && subjMatches(c.subjectId, subjectId));
  const mistakes = (store.all?.('mistakes') || []).filter((m) => m && !m._del && subjMatches(m.subjectId, subjectId));

  const lines = [
    `# ${sName} — Study Summary`,
    '',
    `## Preserved Memories (${notes.length})`,
    ...(notes.length
      ? notes.slice(0, 12).map((n) => `- **${n.title || 'Untitled'}**: ${String(n.body || '').replace(/\s+/g, ' ').slice(0, 140)}`)
      : ['- (None preserved yet)']),
    '',
    `## Remembrance Echoes (${cards.length})`,
    ...(cards.length
      ? cards.slice(0, 12).map((c) => `- **Q:** ${c.front || ''} · **A:** ${c.back || ''}`)
      : ['- (No echoes logged yet)']),
    '',
    `## Mistake Scars (${mistakes.length})`,
    ...(mistakes.length
      ? mistakes.slice(0, 10).map((m) => `- **${m.topic || m.title || 'Error'}**: ${m.fix || m.correction || m.notes || ''}`)
      : ['- (No scars recorded)'])
  ];

  const nowIso = new Date().toISOString();
  const added = store.add?.('folio_note', {
    title: `${sName} — Study Summary`,
    body: lines.join('\n'),
    subjectId: `ps_${subjectId}`,
    category: 'summary',
    tags: ['summary', 'guide'],
    updatedAt: nowIso,
    createdAt: nowIso
  });
  return added
    ? { ok: true, note: added, undo: () => store.remove?.('folio_note', added.id) }
    : { ok: false };
}

function renderInstrumentBody(instId, ctx, zh) {
  const store = getStore();
  const u = getU();
  if (instId === 'inst_principia') {
    const out = el('div', { className: 'chip mono', text: 'x^2 - 5x + 6 = 0 -> x = 2, 3' });
    const inp = el('input', {
      type: 'text',
      className: 'input',
      placeholder: zh ? '输入表达式如 integrate(x^2, x)' : 'e.g. diff(x^3, x) or 2^10',
      'aria-label': 'Principia expression'
    });
    const run = () => {
      const val = inp.value.trim();
      if (!val) return;
      const res = evaluateCasExpression(val);
      out.textContent = res.ok ? res.formatted : (zh ? '无法化简' : 'Cannot evaluate');
    };
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') run(); });
    return el('div', 'stack',
      el('div', 'row', inp, el('button', { type: 'button', className: 'btn btn--xs btn--primary', text: '=', onClick: run })),
      out
    );
  }
  if (instId === 'inst_echo') {
    const today = u?.today?.() || new Date().toISOString().slice(0, 10);
    const due = (store?.all?.('flashcards') || []).filter((c) => c && !c._del && (!c.nextReview || c.nextReview <= today));
    const headCard = due[0];
    if (!headCard) {
      return el('div', 'stack',
        el('span', { className: 'cmdk__meta', text: zh ? '今日暂无待回响卡片。' : 'No Remembrance cards due right now.' }),
        el('button', { type: 'button', className: 'btn btn--xs', text: zh ? '前往回响室' : 'Open Remembrance', onClick: () => ctx.navigate?.('study', 'recall') })
      );
    }
    const ans = el('div', { className: 'cmdk__meta', hidden: true, text: headCard.back || '' });
    return el('div', 'stack',
      el('strong', { text: headCard.front || '' }),
      ans,
      el('div', 'row',
        el('button', { type: 'button', className: 'btn btn--xs btn--soft', text: zh ? '揭示答案' : 'Reveal', onClick: () => { ans.hidden = !ans.hidden; } }),
        el('button', { type: 'button', className: 'btn btn--xs', text: `${due.length} due →`, onClick: () => ctx.navigate?.('study', 'recall') })
      )
    );
  }
  if (instId === 'inst_vigil') {
    return el('div', 'stack',
      el('span', { className: 'cmdk__meta', text: zh ? '保持二十五分钟静默守夜。' : 'Hold a quiet 25-minute Vigil without distraction.' }),
      el('div', 'row',
        el('button', {
          type: 'button',
          className: 'btn btn--xs btn--primary',
          text: zh ? '开始 25m 守夜' : 'Begin 25m Vigil',
          onClick: () => startFocusTask({ id: 'atelier_vigil', kind: 'free', title: zh ? '研习斋守夜' : 'Atelier Vigil', estMinutes: 25, withBreath: false })
        }),
        el('button', { type: 'button', className: 'btn btn--xs', text: zh ? '进入守夜室' : 'Open Vigil', onClick: () => ctx.navigate?.('study', 'focus') })
      )
    );
  }
  // inst_omen
  const days = Number(store?.settings?.()?.foresightHorizonDays) || 14;
  const openHw = (store?.all?.('homework') || []).filter((h) => h && !h._del && h.status !== 'done').length;
  const exams = (store?.all?.('countdowns') || []).filter((c) => c && !c._del).length;
  return el('div', 'stack',
    el('span', {
      className: 'cmdk__meta',
      text: zh
        ? `未来 ${days} 日视野：${openHw} 项未决负重 · ${exams} 场远期大考`
        : `${days}d Foresight: ${openHw} open burdens · ${exams} distant exam horizons`
    }),
    el('button', { type: 'button', className: 'btn btn--xs', text: zh ? '查看抉择视野' : 'Inspect Horizon', onClick: () => ctx.navigate?.('today') })
  );
}

/**
 * Render Builder's Atelier top Active Arrangement + Opus Shelf.
 */
export function renderAtelierTopSection(ctx = {}, onRefresh) {
  const store = getStore();
  const u = getU();
  const zh = isZh();

  const rawOrdered = store?.orderedTools
    ? store.orderedTools(ATELIER_INSTRUMENTS)
    : ATELIER_INSTRUMENTS.map((d, idx) => ({ tool: d, order: idx, hidden: false, fav: false }));
  const ordered = rawOrdered.map((entry, idx) => ({
    ...(entry.tool || entry),
    order: entry.order ?? idx,
    hidden: Boolean(entry.hidden),
    fav: Boolean(entry.fav)
  }));
  const visible = ordered.filter((tItem) => !tItem.hidden);

  const cfgBar = el('div', 'row row--wrap',
    ...ordered.map((item, idx) => {
      const label = zh ? item.zh : item.en;
      return el('button', {
        type: 'button',
        className: `chip${!item.hidden ? ' is-active' : ''}`,
        text: `${idx + 1}. ${label}`,
        onClick: () => {
          store?.setToolFlag?.(item.id, 'hidden', !item.hidden);
          onRefresh?.();
        }
      });
    })
  );

  const arrangementCard = el('div', {
    className: 'card card--pad stack',
    'data-testid': 'atelier-arrangement-table'
  },
  el('div', 'row row--between row--wrap',
    el('div', 'card__title',
      createPixelIcon('decision', 10),
      el('span', { text: zh ? '当前器物陈列 · 研习台' : 'Active Arrangement' })
    ),
    el('span', { className: 'cmdk__meta', text: zh ? '点击器物名切换显隐（已持久同步）' : 'Toggle instruments (persisted in toolLayout)' })
  ),
  cfgBar,
  visible.length
    ? el('div', 'atelier-arr-grid',
        ...visible.map((item, pos) => el('div', { className: 'card card--quiet card--pad stack', 'data-instrument': item.id },
          el('div', 'row row--between',
            el('strong', { text: zh ? item.zh : item.en }),
            el('button', {
              type: 'button',
              className: 'btn btn--xs btn--ghost',
              text: pos > 0 ? '↑ Pin' : 'Hide',
              onClick: () => {
                if (pos > 0) {
                  const reordered = [item.id, ...ordered.map((o) => o.id).filter((id) => id !== item.id)];
                  store?.setToolOrder?.(reordered);
                  store?.setToolFlag?.(item.id, 'hidden', false);
                } else {
                  store?.setToolFlag?.(item.id, 'hidden', true);
                }
                onRefresh?.();
              }
            })
          ),
          renderInstrumentBody(item.id, ctx, zh)
        ))
      )
    : el('p', { className: 'cmdk__meta', text: zh ? '所有器物已收起，点击上方芯片重新陈列。' : 'All instruments veiled — select any chip above to arrange.' })
  );

  const opuses = computeCourseOpuses(store);
  const opusBody = opuses.length
    ? el('div', 'stack', ...opuses.map((op) => el('div', {
        className: 'kv-row',
        style: { gap: '8px', flexWrap: 'wrap', minWidth: 0, maxWidth: '100%', overflow: 'hidden' }
      },
      el('div', { className: 'row', style: { minWidth: 0, flex: '1 1 200px', flexWrap: 'wrap', gap: '6px' } },
        el('span', { className: 'taskrow__dot', style: { background: op.color, flexShrink: '0' } }),
        el('strong', { style: { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '100%' }, text: op.name }),
        el('span', { className: 'chip opus-pill', style: { flexShrink: '0' }, text: op.stage }),
        el('span', { className: 'cmdk__meta mono', style: { flexShrink: '0' }, text: `${op.notesCount}n · ${op.cardsCount}c · ${op.focusMins}m` })
      ),
      el('button', {
        type: 'button',
        className: 'btn btn--xs btn--soft',
        'data-testid': 'opus-compile-broadsheet',
        style: { flexShrink: '0', maxWidth: '100%' },
        text: zh ? '保存汇总页' : 'Save Summary',
        onClick: () => {
          const res = compileSubjectBroadsheet(op.subjectId, { store, u });
          if (res.ok) {
            showToast(t('toast_saved'), 'ok', {
              label: t('undo'),
              onClick: () => { res.undo?.(); onRefresh?.(); }
            });
            onRefresh?.();
          }
        }
      })
      )))
    : el('p', { className: 'cmdk__meta', text: zh ? '先于设置或课表中添加学科，即可追踪进度。' : 'Add subjects in Settings or Hours to track subject progress.' });

  const opusShelf = el('div', {
    className: 'card card--quiet card--pad stack',
    'data-testid': 'atelier-opus-shelf'
  },
  el('div', 'row row--between row--wrap',
    el('div', 'card__title',
      createPixelIcon('preserve', 10),
      el('span', { text: zh ? '学科进度 · 草稿 → 笔记 → 指南 → 完成' : 'Subject Progress · Draft → Notes → Guide → Complete' })
    ),
    el('div', { className: 'row', style: { gap: '6px' } },
      el('span', { className: 'cmdk__meta', text: zh ? '由笔记、闪卡与错题整理累积' : 'Built from your notes, flashcards & focus time' }),
      createCardShadeControl('atelier-progress', null, opusBody, zh)
    )
  ),
  opusBody
  );

  return el('div', 'stack', arrangementCard, opusShelf);
}
