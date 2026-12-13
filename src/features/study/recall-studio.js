/**
 * @fileoverview Active Recall Studio — Flashcards + Vocabulary Deck + Mistake Log.
 */
import { clear, el } from '../../ui/dom.js';
import { isZh, t } from '../../core/i18n.js';
import { getStore, getU } from '../../core/env.js';
import { openDialog } from '../../ui/dialog.js';
import { showToast } from '../../ui/toast.js';
import { getComputeClient } from '../../core/compute-client.ts';
import {
  computeRetrievability,
  diffDaysKey,
  examDaysForSubject,
  migrateLegacyBoxToFsrs,
  normalizeFsrsState,
  previewRatings
} from '../../fsrs/fsrs.ts';
import { cleanSubjectId, syncExtractedCardsToStore } from '../../fsrs/note-extractor.ts';

let recallTab = 'cards';
let cardIdx = 0;
let cardFlipped = false;
let subjectFilter = '';

function renderCardsPane(ctx) {
  const store = getStore();
  const u = getU();
  const root = el('div', 'stack');
  let ratingBusy = false;
  let activeRateFn = null;
  let hasActiveCard = false;

  const draw = () => {
    clear(root);
    const today = u.today();
    const zh = isZh();
    const subjects = (store.all('subjects') || []).filter((s) => s && !s._del);
    const countdowns = (store.all('countdowns') || []).filter((c) => c && !c._del);
    const rawAll = (store.all('flashcards') || []).filter((c) => c && !c._del);
    const rawCards = subjectFilter
      ? rawAll.filter((c) => cleanSubjectId(c.subjectId) === subjectFilter)
      : rawAll;
    const dueCards = rawCards.filter((c) => !c.nextReview || c.nextReview <= today);
    const cards = dueCards.concat(rawCards.filter((c) => c.nextReview && c.nextReview > today));

    const rSum = rawCards.reduce((acc, c) => {
      const st = normalizeFsrsState(c, today);
      const elapsed = Math.max(0, diffDaysKey(st.lastReview || today, today));
      return acc + computeRetrievability(elapsed, st.s);
    }, 0);
    const readinessPct = rawCards.length ? Math.round((rSum / rawCards.length) * 100) : 100;

    const subjSel = el('select', {
      className: 'input',
      'aria-label': zh ? '按学科筛选' : 'Filter by subject',
      onChange: () => {
        subjectFilter = subjSel.value;
        cardIdx = 0;
        cardFlipped = false;
        draw();
      }
    },
    el('option', { value: '', text: zh ? '全部学科' : 'All subjects' }),
    ...subjects.map((s) => el('option', { value: cleanSubjectId(s.id), text: s.name || s.id }))
    );
    subjSel.value = subjectFilter;

    const extractBtn = el('button', {
      type: 'button',
      className: 'btn btn--xs btn--soft',
      'data-testid': 'recall-extract-notes-btn',
      text: zh ? '从笔记提取' : 'Extract from Notes',
      onClick: () => {
        const folio = (store.all('folio_note') || []).filter((n) => n && !n._del);
        const fast = (store.all('notes') || []).filter((n) => n && !n._del);
        const res = syncExtractedCardsToStore(store, [...folio, ...fast], today);
        showToast(
          zh ? `已从笔记提取：新增 ${res.created}，更新 ${res.updated}` : `Extracted ${res.created} new, ${res.updated} updated cards`,
          res.total > 0 ? 'ok' : 'info'
        );
        draw();
      }
    });

    const frontIn = el('input', { type: 'text', className: 'input', placeholder: zh ? '正面问题…' : 'Front / Prompt…' });
    const backIn = el('input', { type: 'text', className: 'input', placeholder: zh ? '背面答案…' : 'Back / Answer…' });

    root.appendChild(el('div', 'card card--pad stack',
      el('div', 'row row--between row--wrap',
        el('strong', { text: zh ? 'FSRS v5 记忆队列' : 'FSRS v5 Flashcard Queue' }),
        el('div', 'row row--wrap',
          el('span', { className: 'chip mono', 'data-testid': 'recall-readiness-chip', text: `${zh ? '记忆保持率' : 'Readiness'} ${readinessPct}%` }),
          el('span', { className: 'chip chip--accent mono', text: zh ? `到期 ${dueCards.length} / 总 ${rawCards.length}` : `${dueCards.length} due / ${rawCards.length}` }),
          extractBtn
        )
      ),
      el('div', 'row row--wrap', subjSel, frontIn, backIn, el('button', {
        type: 'button',
        className: 'btn btn--sm btn--primary',
        text: t('add'),
        onClick: () => {
          if (!frontIn.value.trim() || !backIn.value.trim()) return;
          store.add('flashcards', {
            front: frontIn.value.trim(),
            back: backIn.value.trim(),
            subjectId: subjectFilter || '',
            nextReview: today,
            box: 0,
            fsrs: migrateLegacyBoxToFsrs(0, today)
          });
          showToast(t('toast_saved'), 'ok');
          cardIdx = 0;
          cardFlipped = false;
          draw();
        }
      }))
    ));

    if (!cards.length) {
      hasActiveCard = false;
      activeRateFn = null;
      root.appendChild(el('div', 'card empty', el('span', { text: t('task_empty') })));
      return;
    }

    hasActiveCard = true;
    cardIdx = ((cardIdx % cards.length) + cards.length) % cards.length;
    const cur = cards[cardIdx];
    const isDue = !cur.nextReview || cur.nextReview <= today;
    const exDays = examDaysForSubject(cur.subjectId, countdowns, today);
    const previews = previewRatings(cur, today, exDays);

    const rateCard = async (rating) => {
      if (ratingBusy) return;
      ratingBusy = true;
      try {
        const res = await getComputeClient().fsrsReview(cur, rating, today, exDays);
        store.patch('flashcards', cur.id, {
          nextReview: res.nextDue,
          fsrs: res.fsrs,
          box: rating === 1 ? 0 : Math.min(5, (cur.box || 0) + 1)
        });
        cardFlipped = false;
        cardIdx = rating === 1 ? cardIdx + 1 : 0;
        draw();
      } finally {
        ratingBusy = false;
      }
    };
    activeRateFn = rateCard;

    const rateSpecs = [
      [1, zh ? '重来' : 'Again', 'btn--danger'],
      [2, zh ? '困难' : 'Hard', ''],
      [3, zh ? '掌握' : 'Good', 'btn--soft'],
      [4, zh ? '熟练' : 'Easy', 'btn--primary']
    ];

    root.appendChild(el('div', {
      className: 'card card--pad focus-hero',
      role: 'button',
      tabIndex: 0,
      onClick: () => { cardFlipped = !cardFlipped; draw(); }
    },
    el('div', 'row row--wrap',
      el('span', { className: `chip${isDue ? ' chip--accent' : ''}`, text: `${cardIdx + 1} / ${cards.length} · ${isDue ? (zh ? '今日到期' : 'Due') : cur.nextReview} · ${cardFlipped ? (zh ? '答案' : 'Answer') : (zh ? '点击或按空格翻面' : 'Tap / Space to flip')}` }),
      exDays !== null ? el('span', { className: 'chip chip--accent mono', text: `Exam D-${exDays} · 95%` }) : null,
      el('button', {
        type: 'button',
        className: 'btn btn--xs btn--ghost',
        text: t('edit'),
        onClick: (e) => {
          e.stopPropagation();
          const ef = el('input', { type: 'text', className: 'input', value: cur.front || '' });
          const eb = el('input', { type: 'text', className: 'input', value: cur.back || '' });
          openDialog({
            title: t('edit'),
            size: 'sm',
            body: el('div', 'stack', ef, eb),
            actions: [
              { label: t('cancel') },
              {
                label: t('save'),
                kind: 'primary',
                submit: true,
                onClick: () => {
                  if (!ef.value.trim() || !eb.value.trim()) return false;
                  store.patch('flashcards', cur.id, { front: ef.value.trim(), back: eb.value.trim() });
                  showToast(t('toast_saved'), 'ok');
                  draw();
                  return true;
                }
              }
            ]
          });
        }
      }),
      el('button', {
        type: 'button',
        className: 'btn btn--xs btn--danger',
        text: t('delete'),
        onClick: (e) => {
          e.stopPropagation();
          store.remove('flashcards', cur.id);
          cardFlipped = false;
          showToast(t('toast_deleted'), 'ok');
          draw();
        }
      })
    ),
    el('div', { className: 'hero-now__title', text: cardFlipped ? cur.back : cur.front }),
    el('div', 'row row--wrap', ...rateSpecs.map(([r, lbl, cls]) => {
      const pv = previews[r];
      return el('button', {
        type: 'button',
        className: `btn btn--xs${cls ? ` ${cls}` : ''}`,
        'data-testid': `fsrs-rate-${r}`,
        text: `${r}·${lbl} (${pv?.label || ''})`,
        onClick: (e) => {
          e.stopPropagation();
          rateCard(r);
        }
      });
    }))));
  };

  if (typeof globalThis.addEventListener === 'function' && ctx?.scope?.signal) {
    globalThis.addEventListener('keydown', (e) => {
      if (recallTab !== 'cards' || !hasActiveCard) return;
      const ae = document.activeElement;
      if (ae?.matches?.('input, textarea, select, [contenteditable]')) return;
      if (e.key === ' ') {
        e.preventDefault();
        cardFlipped = !cardFlipped;
        draw();
      } else if (e.key === '1' || e.key === '2' || e.key === '3' || e.key === '4') {
        e.preventDefault();
        activeRateFn?.(Number(e.key));
      }
    }, { signal: ctx.scope.signal });
  }

  draw();
  return root;
}

function renderVocabPane() {
  const store = getStore();
  const root = el('div', 'stack');

  const draw = () => {
    clear(root);
    const wordIn = el('input', { type: 'text', className: 'input', placeholder: isZh() ? '单词 / 术语' : 'Word / Term' });
    const defIn = el('input', { type: 'text', className: 'input', placeholder: isZh() ? '释义' : 'Definition' });
    const list = store.all('vocab').filter((v) => v && !v._del);

    root.appendChild(el('div', 'card card--pad stack',
      el('div', 'row row--wrap', wordIn, defIn, el('button', {
        type: 'button',
        className: 'btn btn--sm btn--primary',
        text: t('add'),
        onClick: () => {
          if (!wordIn.value.trim()) return;
          store.add('vocab', { word: wordIn.value.trim(), meaning: defIn.value.trim(), known: false });
          draw();
        }
      })),
      ...(list.length ? list.map((v) => el('div', 'kv-row',
        el('div', null, el('strong', { text: v.word }), el('div', { className: 'cmdk__meta', text: v.meaning })),
        el('div', 'row',
          el('button', { type: 'button', className: `btn btn--xs${v.known ? ' btn--primary' : ''}`, text: v.known ? '✓' : '?', onClick: () => { store.patch('vocab', v.id, { known: !v.known }); draw(); } }),
          el('button', { type: 'button', className: 'btn btn--xs btn--ghost', text: t('delete'), onClick: () => { store.remove('vocab', v.id); draw(); } })
        )
      )) : [el('div', { className: 'cmdk__meta', text: t('task_empty') })])
    ));
  };

  draw();
  return root;
}

function renderMistakesPane() {
  const store = getStore();
  const u = getU();
  const root = el('div', 'stack');

  const draw = () => {
    clear(root);
    const topicIn = el('input', { type: 'text', className: 'input', placeholder: isZh() ? '错题知识点' : 'Topic' });
    const fixIn = el('input', { type: 'text', className: 'input', placeholder: isZh() ? '正确解法 / 反思' : 'Correct fix' });
    const list = store.all('mistakes').filter((m) => m && !m._del);

    root.appendChild(el('div', 'card card--pad stack',
      el('div', 'row row--wrap', topicIn, fixIn, el('button', {
        type: 'button',
        className: 'btn btn--sm btn--primary',
        text: t('add'),
        onClick: () => {
          if (!topicIn.value.trim()) return;
          store.add('mistakes', { topic: topicIn.value.trim(), fix: fixIn.value.trim(), date: u.today(), reviewed: false });
          draw();
        }
      })),
      ...(list.length ? list.map((m) => el('div', 'kv-row',
        el('div', null, el('strong', { text: m.topic }), el('div', { className: 'cmdk__meta', text: m.fix || '' })),
        el('div', 'row',
          el('button', {
            type: 'button',
            className: 'btn btn--xs btn--soft',
            'data-testid': 'mistake-to-card-btn',
            text: isZh() ? '转为闪卡' : 'To FSRS Card',
            onClick: () => {
              const skey = `mistake:${m.id}`;
              const today = u.today();
              const cards = (store.all('flashcards') || []).filter((c) => c && !c._del);
              const existing = cards.find((c) => c.sourceKey === skey);
              if (existing) {
                store.patch('flashcards', existing.id, {
                  front: m.topic,
                  back: m.fix || m.topic,
                  subjectId: cleanSubjectId(m.subjectId)
                });
              } else {
                store.add('flashcards', {
                  front: m.topic,
                  back: m.fix || m.topic,
                  subjectId: cleanSubjectId(m.subjectId),
                  sourceKey: skey,
                  nextReview: today,
                  box: 0,
                  fsrs: migrateLegacyBoxToFsrs(0, today)
                });
              }
              showToast(t('toast_saved'), 'ok');
            }
          }),
          el('button', {
            type: 'button',
            className: `btn btn--xs${m.reviewed ? ' btn--primary' : ''}`,
            text: m.reviewed ? (isZh() ? '已复盘' : 'Reviewed') : (isZh() ? '标为已复盘' : 'Mark reviewed'),
            onClick: () => { store.patch('mistakes', m.id, { reviewed: !m.reviewed }); draw(); }
          }),
          el('button', {
            type: 'button',
            className: 'btn btn--xs btn--ghost',
            text: t('delete'),
            onClick: () => { store.remove('mistakes', m.id); draw(); }
          })
        )
      )) : [el('div', { className: 'cmdk__meta', text: t('task_empty') })])
    ));
  };

  draw();
  return root;
}

export function renderRecallStudio(ctx) {
  const root = el('div', 'stack');
  const slot = el('div', 'stack');
  const draw = () => {
    clear(slot);
    if (recallTab === 'cards') slot.appendChild(renderCardsPane(ctx));
    else if (recallTab === 'vocab') slot.appendChild(renderVocabPane());
    else slot.appendChild(renderMistakesPane());
  };

  const tabs = el('div', 'seg', ...[
    ['cards', isZh() ? '闪卡' : 'Flashcards'],
    ['vocab', isZh() ? '词汇本' : 'Vocabulary'],
    ['mistakes', isZh() ? '错题本' : 'Mistake log']
  ].map(([id, lbl]) => el('button', {
    type: 'button',
    className: `seg__btn${recallTab === id ? ' is-active' : ''}`,
    text: lbl,
    onClick: () => {
      recallTab = id;
      Array.from(tabs.children).forEach((b, i) => b.classList.toggle('is-active', ['cards', 'vocab', 'mistakes'][i] === id));
      draw();
    }
  })));

  root.appendChild(tabs);
  root.appendChild(slot);
  draw();
  return root;
}
