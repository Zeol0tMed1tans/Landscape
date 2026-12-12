/**
 * @fileoverview Shared V10 task row, inline Quick-Capture bar, and task editor dialog.
 */
import { clear, el } from '../../ui/dom.js';
import { icon } from '../../ui/icons.js';
import { isZh, t } from '../../core/i18n.js';
import { getStore, getU } from '../../core/env.js';
import { getChunk } from '../../core/chunks.js';
import { ensureStudyLoaded } from '../../core/loader.js';
import { catLabel, parseQuickLine } from '../../core/parser.js';
import { createTaskFromParsed, deferTask, setTaskDone } from '../../core/tasks.js';
import { showToast } from '../../ui/toast.js';
import { startFocusTask } from '../../ui/focus-dock.js';
import { createPixelIcon } from '../../ui/pixel-icons.js';
import { bindPreviewDragToList, mountModularTagShelf } from '../../ui/tag-drag.js';
import { playSuccessChime, playUiTick } from '../../core/audio.js';

const LS_QUICKCAP_LEARNED = 'sp.v10.quickcap_learned';

function priLabel(p) {
  return t(`pri_${p}`) || p;
}

/**
 * Inline 1-line Quick-Capture bar with 1-tap Interactive Shorthand Coach & live preview.
 * Zero Unicode emojis — uses custom crispEdges pixel SVG sprites.
 * @param {{ defaultKind?: 'homework'|'todo', onCreated?: () => void }} opts
 */
export function renderQuickCapture(opts = {}) {
  const store = getStore();
  const u = getU();
  const zh = isZh();
  let kind = opts.defaultKind === 'todo' ? 'todo' : 'homework';

  const inp = el('input', {
    type: 'text',
    className: 'input',
    placeholder: t('quick_ph'),
    'aria-label': t('quick_ph'),
    enterkeyhint: 'done'
  });

  const badgesEl = el('div', { className: 'quickcap__badges quickcap__live', 'data-testid': 'quickcap-live-preview' });
  badgesEl.style.display = 'none';

  const hwBtn = el('button', {
    type: 'button',
    role: 'tab',
    'aria-selected': String(kind === 'homework'),
    className: 'seg__btn is-active',
    text: t('quick_hw'),
    onClick: () => {
      kind = 'homework';
      hwBtn.classList.add('is-active');
      tdBtn.classList.remove('is-active');
      hwBtn.setAttribute('aria-selected', 'true');
      tdBtn.setAttribute('aria-selected', 'false');
    }
  });
  const tdBtn = el('button', {
    type: 'button',
    role: 'tab',
    'aria-selected': String(kind === 'todo'),
    className: 'seg__btn',
    text: t('quick_todo'),
    onClick: () => {
      kind = 'todo';
      tdBtn.classList.add('is-active');
      hwBtn.classList.remove('is-active');
      tdBtn.setAttribute('aria-selected', 'true');
      hwBtn.setAttribute('aria-selected', 'false');
    }
  });
  if (kind === 'todo') {
    hwBtn.classList.remove('is-active');
    tdBtn.classList.add('is-active');
  }

  let tagShelf = null;

  const updatePreview = () => {
    clear(badgesEl);
    const val = inp.value;
    tagShelf?.syncActive(val);

    if (!val.trim()) {
      badgesEl.style.display = 'none';
      return;
    }
    const parsed = parseQuickLine(val, { store, u, zh });
    badgesEl.style.display = 'flex';
    badgesEl.appendChild(el('span', {
      className: 'quickcap__saving',
      text: zh ? `-> 将保存：“${parsed.title}”` : `-> Saving: "${parsed.title}"`
    }));
    for (const b of parsed.badges) {
      const cls = b.kind === 'priority' && b.value === 'high' ? 'chip chip--danger' : 'chip';
      badgesEl.appendChild(el('span', { className: cls, text: b.label }));
    }
  };

  tagShelf = mountModularTagShelf({ store, zh, input: inp, onChange: updatePreview, testId: 'quickcap-tokens' });
  const tokensEl = tagShelf.el;

  // Expandable Magic Shorthand visual formula card (open on first login, collapsed on 2nd+ behind Show Hint)
  let loginCount = 0;
  let learned = false;
  try {
    loginCount = Number(localStorage.getItem('landscape.login_count.v1') || '0') || 0;
    learned = localStorage.getItem(LS_QUICKCAP_LEARNED) === '1';
  } catch (_) {}
  let showFormula = loginCount <= 1 && !learned;

  const sampleText = zh ? '物理 练习卷3 明天 40分钟 !! #考试' : 'Phy Worksheet 3 tmw 40m !! #exam';
  const formulaCard = el('div', { className: 'quickcap__formula', 'data-testid': 'quickcap-formula' },
    el('div', 'quickcap__eq',
      el('span', { className: 'chip', text: zh ? '物理 (科目)' : 'Phy (Subject)' }),
      el('span', { className: 'quickcap__plus', text: '+' }),
      el('span', { className: 'chip', text: zh ? '练习卷3 (标题)' : 'Worksheet 3 (Title)' }),
      el('span', { className: 'quickcap__plus', text: '+' }),
      el('span', { className: 'chip', text: zh ? '明天 (截止)' : 'tmw (Due)' }),
      el('span', { className: 'quickcap__plus', text: '+' }),
      el('span', { className: 'chip', text: zh ? '40分钟 (预算)' : '40m (Budget)' }),
      el('span', { className: 'quickcap__plus', text: '+' }),
      el('span', { className: 'chip', text: zh ? '!! (紧急)' : '!! (Urgent)' }),
      el('span', { className: 'quickcap__plus', text: '+' }),
      el('span', { className: 'chip', text: zh ? '#考试 (类型)' : '#exam (Tag)' })
    ),
    el('button', {
      type: 'button',
      className: 'btn btn--xs btn--soft quickcap__try',
      'data-testid': 'quickcap-try-example',
      onClick: () => {
        inp.value = sampleText;
        inp.focus();
        updatePreview();
      }
    }, createPixelIcon('bolt', 11), el('span', { text: t('qc_try_example') }))
  );
  formulaCard.hidden = !showFormula;

  const guideLabel = el('span', { text: showFormula ? t('qc_hide_hint') : t('qc_show_hint') });
  const guideToggleBtn = el('button', {
    type: 'button',
    className: `btn btn--xs btn--ghost quickcap__guide-btn${showFormula ? ' is-active' : ''}`,
    'data-testid': 'quickcap-guide-toggle',
    'aria-expanded': String(showFormula),
    onClick: () => {
      showFormula = !showFormula;
      formulaCard.hidden = !showFormula;
      guideToggleBtn.classList.toggle('is-active', showFormula);
      guideToggleBtn.setAttribute('aria-expanded', String(showFormula));
      guideLabel.textContent = showFormula ? t('qc_hide_hint') : t('qc_show_hint');
      playUiTick();
    }
  }, createPixelIcon('sparkle', 11), guideLabel);

  const submit = (overrideRect) => {
    const raw = inp.value.trim();
    if (!raw) {
      showToast(t('task_title_req'), 'warn');
      inp.focus();
      return;
    }
    const parsed = parseQuickLine(raw, { store, u, zh });
    const srcRect = overrideRect || inp.getBoundingClientRect?.() || null;
    const summary = parsed.badges.length
      ? `${parsed.title} · ${parsed.badges.map((b) => b.label).join(' · ')}`
      : parsed.title;
    const added = createTaskFromParsed(parsed, kind, {}, { store, u });
    if (added) {
      try { localStorage.setItem(LS_QUICKCAP_LEARNED, '1'); } catch (_) {}
      inp.value = '';
      updatePreview();
      playUiTick();
      showToast(`${t('toast_saved')}: ${added.title}`, 'ok');
      opts.onCreated?.(added, { taskKey: `${kind}:${added.id}`, srcRect, summary });
    }
  };

  bindPreviewDragToList(badgesEl, {
    getSummary: () => inp.value.trim(),
    getDropZone: opts.getDropZone || (() => document.querySelector('[data-testid="tasks-list-slot"], [data-testid="today-top-card"]')),
    onCommit: (meta) => submit(meta?.srcRect)
  });

  inp.addEventListener('input', updatePreview);
  inp.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.isComposing) {
      e.preventDefault();
      submit();
    }
  });

  const addBtn = el('button', {
    type: 'button',
    className: 'btn btn--primary btn--sm',
    onClick: () => submit()
  }, icon('plus', 15), el('span', { text: t('add') }));

  const row = el('div', 'quickcap__row', inp, addBtn);
  const top = el('div', 'row row--between row--wrap',
    el('div', { className: 'seg', role: 'tablist' }, hwBtn, tdBtn),
    el('div', 'row',
      guideToggleBtn,
      el('button', {
        type: 'button',
        className: 'btn btn--xs btn--ghost',
        text: `+ ${t('task_new')}`,
        onClick: () => openTaskEditor(null, opts.onCreated)
      })
    )
  );

  return el('div', 'card card--pad quickcap', top, formulaCard, row, tokensEl, badgesEl);
}

/**
 * Render a unified task row across Today and Tasks views.
 * @param {any} task
 * @param {{ onMutate?: () => void, showDefer?: boolean }} [opts]
 */
export function renderTaskRow(task, opts = {}) {
  const store = getStore();
  const u = getU();
  const today = u.today();
  const tomorrow = u.addDays(today, 1);

  const checkBtn = el('button', {
    type: 'button',
    role: 'checkbox',
    'aria-checked': String(Boolean(task.done)),
    className: `taskrow__check${task.done ? ' is-done' : ''}`,
    'aria-label': task.done ? t('undo') : t('done'),
    onClick: (e) => {
      e.stopPropagation();
      const nextDone = !task.done;
      const undo = setTaskDone(task, nextDone, { store });
      if (nextDone) {
        globalThis.__notifyStudyValley?.('task_done');
        playSuccessChime();
      }
      opts.onMutate?.();
      showToast(nextDone ? `${t('done')}: ${task.title}` : t('toast_restored'), 'ok', {
        label: t('undo'),
        onClick: () => {
          undo();
          opts.onMutate?.();
        }
      });
    }
  }, icon('check', 13));

  const metaParts = [];
  if (task.subjectId) {
    const sName = store.subjectName(task.subjectId);
    const sCol = store.subjectColor(task.subjectId);
    if (sName) {
      metaParts.push(el('span', 'taskrow__subj',
        el('span', { className: 'taskrow__dot', style: { background: sCol } }),
        el('span', { text: sName })
      ));
    }
  }
  if (task.kind === 'homework' && task.raw?.category && task.raw.category !== 'homework') {
    metaParts.push(el('span', { className: 'chip', text: catLabel(task.raw.category) }));
  }
  if (task.dueDate) {
    const diff = u.diffDays(today, task.dueDate);
    let label = u.formatDateShort(task.dueDate, isZh() ? 'zh' : 'en');
    let cls = '';
    if (diff < 0 && !task.done) {
      label = isZh() ? `逾期 ${-diff}天` : `${-diff}d overdue`;
      cls = 'chip chip--danger';
    } else if (diff === 0) {
      label = t('today');
      cls = 'chip';
    } else if (diff === 1) {
      label = t('tomorrow');
    }
    metaParts.push(el('span', { className: cls || undefined, text: label }));
  }
  if (task.estMinutes) {
    metaParts.push(el('span', { className: 'mono', text: `${task.estMinutes}m` }));
  }
  if (task.hwPriority === 'ui' && !task.done) {
    metaParts.push(el('span', { className: 'chip', text: priLabel('ui') }));
  }

  const actions = [];
  if (!task.done) {
    actions.push(el('button', {
      type: 'button',
      className: 'btn btn--xs btn--focus',
      'aria-label': `${t('focus_btn')}: ${task.title}`,
      onClick: (e) => {
        e.stopPropagation();
        startFocusTask({
          id: task.id,
          kind: task.kind,
          title: task.title,
          subjectId: task.subjectId,
          estMinutes: task.estMinutes,
          withBreath: true
        });
      }
    }, icon('play', 12), el('span', { text: t('focus_btn') })));

    if (opts.showDefer !== false && task.dueDate !== tomorrow) {
      actions.push(el('button', {
        type: 'button',
        className: 'btn btn--xs btn--ghost',
        text: t('task_defer'),
        onClick: (e) => {
          e.stopPropagation();
          const undo = deferTask(task, tomorrow, { store });
          opts.onMutate?.();
          showToast(`${t('task_defer')}: ${task.title}`, 'ok', {
            label: t('undo'),
            onClick: () => {
              undo();
              opts.onMutate?.();
            }
          });
        }
      }));
    }
  }

  return el('div', {
    className: `taskrow${task.done ? ' is-done' : ''}`,
    'data-task-key': `${task.kind}:${task.id}`,
    role: 'button',
    tabIndex: 0,
    onKeydown: (e) => {
      if ((e.key === 'Enter' || e.key === ' ') && e.target === e.currentTarget) {
        e.preventDefault();
        openTaskEditor(task, opts.onMutate);
      }
    },
    onClick: () => openTaskEditor(task, opts.onMutate)
  },
  checkBtn,
  el('div', 'taskrow__body',
    el('div', { className: 'taskrow__title', text: task.title }),
    el('div', 'taskrow__meta', metaParts)
  ),
  el('div', 'taskrow__actions', actions));
}

/**
 * Lazy wrapper for full Task Create / Edit modal (implementation in `task-editor.js` inside `dist/study.js`).
 * @param {any | null} existingTask
 * @param {() => void} [onSaved]
 */
export function openTaskEditor(existingTask, onSaved) {
  const study = getChunk('study');
  if (study?.openTaskEditor) {
    study.openTaskEditor(existingTask, onSaved);
    return;
  }
  ensureStudyLoaded().then((ok) => {
    if (ok) getChunk('study')?.openTaskEditor?.(existingTask, onSaved);
  });
}
