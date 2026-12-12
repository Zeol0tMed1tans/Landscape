/**
 * @fileoverview Active Recall Studio — Flashcards + Vocabulary Deck + Mistake Log.
 */
import { clear, el } from '../../ui/dom.js';
import { isZh, t } from '../../core/i18n.js';
import { getStore, getU } from '../../core/env.js';
import { openDialog } from '../../ui/dialog.js';
import { showToast } from '../../ui/toast.js';

let recallTab = 'cards';
let cardIdx = 0;
let cardFlipped = false;

function renderCardsPane() {
  const store = getStore();
  const u = getU();
  const root = el('div', 'stack');

  const draw = () => {
    clear(root);
    const today = u.today();
    const rawCards = store.all('flashcards').filter((c) => c && !c._del);
    const dueCards = rawCards.filter((c) => !c.nextReview || c.nextReview <= today);
    const cards = dueCards.concat(rawCards.filter((c) => c.nextReview && c.nextReview > today));

    const frontIn = el('input', { type: 'text', className: 'input', placeholder: isZh() ? '正面问题…' : 'Front / Prompt…' });
    const backIn = el('input', { type: 'text', className: 'input', placeholder: isZh() ? '背面答案…' : 'Back / Answer…' });

    root.appendChild(el('div', 'card card--pad stack',
      el('div', 'row row--between',
        el('strong', { text: isZh() ? '闪卡队列' : 'Flashcard Queue' }),
        el('span', { className: 'chip chip--accent mono', text: isZh() ? `到期 ${dueCards.length} / 总 ${rawCards.length}` : `${dueCards.length} due / ${rawCards.length}` })
      ),
      el('div', 'row row--wrap', frontIn, backIn, el('button', {
        type: 'button',
        className: 'btn btn--sm btn--primary',
        text: t('add'),
        onClick: () => {
          if (!frontIn.value.trim() || !backIn.value.trim()) return;
          store.add('flashcards', { front: frontIn.value.trim(), back: backIn.value.trim(), nextReview: today, box: 1 });
          showToast(t('toast_saved'), 'ok');
          cardIdx = 0;
          cardFlipped = false;
          draw();
        }
      }))
    ));

    if (!cards.length) {
      root.appendChild(el('div', 'card empty', el('span', { text: t('task_empty') })));
      return;
    }

    cardIdx = ((cardIdx % cards.length) + cards.length) % cards.length;
    const cur = cards[cardIdx];
    const isDue = !cur.nextReview || cur.nextReview <= today;

    root.appendChild(el('div', {
      className: 'card card--pad focus-hero',
      role: 'button',
      tabIndex: 0,
      onClick: () => { cardFlipped = !cardFlipped; draw(); }
    },
    el('div', 'row row--wrap',
      el('span', { className: `chip${isDue ? ' chip--accent' : ''}`, text: `${cardIdx + 1} / ${cards.length} · ${isDue ? (isZh() ? '今日到期' : 'Due') : cur.nextReview} · ${cardFlipped ? (isZh() ? '答案' : 'Answer') : (isZh() ? '点击翻面' : 'Tap to flip')}` }),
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
    el('div', 'row',
      el('button', { type: 'button', className: 'btn btn--xs', text: isZh() ? '再练 (+0d)' : 'Again', onClick: (e) => { e.stopPropagation(); store.patch('flashcards', cur.id, { nextReview: today }); cardFlipped = false; cardIdx++; draw(); } }),
      el('button', { type: 'button', className: 'btn btn--xs btn--soft', text: isZh() ? '掌握 (+3d)' : 'Good (+3d)', onClick: (e) => { e.stopPropagation(); store.patch('flashcards', cur.id, { nextReview: u.addDays(today, 3) }); cardFlipped = false; cardIdx = 0; draw(); } }),
      el('button', { type: 'button', className: 'btn btn--xs btn--primary', text: isZh() ? '熟练 (+7d)' : 'Easy (+7d)', onClick: (e) => { e.stopPropagation(); store.patch('flashcards', cur.id, { nextReview: u.addDays(today, 7) }); cardFlipped = false; cardIdx = 0; draw(); } })
    )));
  };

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

export function renderRecallStudio() {
  const root = el('div', 'stack');
  const slot = el('div', 'stack');
  const draw = () => {
    clear(slot);
    if (recallTab === 'cards') slot.appendChild(renderCardsPane());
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
