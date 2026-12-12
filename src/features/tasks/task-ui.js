/**
 * @fileoverview Shared V10 task row, inline Quick-Capture bar, and task editor dialog.
 */
import { clear, el } from '../../ui/dom.js';
import { icon } from '../../ui/icons.js';
import { isZh, t } from '../../core/i18n.js';
import { getStore, getU } from '../../core/env.js';
import { CATEGORIES, HW_PRIORITIES, TODO_PRIORITIES, catLabel, normalizePriority, parseQuickLine } from '../../core/parser.js';
import { createTaskFromParsed, deferTask, setTaskDone } from '../../core/tasks.js';
import { showToast } from '../../ui/toast.js';
import { openDialog } from '../../ui/dialog.js';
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

  // Expandable Magic Shorthand visual formula card
  let learned = false;
  try { learned = localStorage.getItem(LS_QUICKCAP_LEARNED) === '1'; } catch (_) {}
  let showFormula = !learned;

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
    }
  }, createPixelIcon('sparkle', 11), el('span', { text: t('qc_magic_btn') }));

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
 * Full create/edit modal for Homework or To-Do items.
 * @param {any | null} existingTask
 * @param {() => void} [onSaved]
 */
export function openTaskEditor(existingTask, onSaved) {
  const store = getStore();
  const u = getU();
  const isNew = !existingTask;
  let kind = existingTask?.kind || 'homework';
  const raw = existingTask?.raw || {};

  const titleInp = el('input', {
    type: 'text',
    className: 'input',
    autofocus: true,
    value: raw.title || ''
  });

  const subjSel = el('select', 'select',
    el('option', { value: '', text: t('unfiled') }),
    ...store.activeSubjects().map((s) => el('option', { value: s.id, text: store.subjectName(s.id) }))
  );
  subjSel.value = raw.subjectId || '';

  const dueInp = el('input', {
    type: 'date',
    className: 'input',
    value: raw.dueDate || u.today()
  });

  const estInp = el('input', {
    type: 'number',
    className: 'input',
    min: 5,
    max: 480,
    step: 5,
    value: raw.estMinutes || store.settings().defaultEstimate || 30
  });

  const catSel = el('select', 'select',
    ...CATEGORIES.map((c) => el('option', { value: c, text: catLabel(c) }))
  );
  catSel.value = raw.category || 'homework';

  const priSel = el('select', 'select');
  const refreshPriOptions = (selected) => {
    clear(priSel);
    const list = kind === 'todo' ? TODO_PRIORITIES : HW_PRIORITIES;
    for (const p of list) {
      priSel.appendChild(el('option', { value: p, text: priLabel(p) }));
    }
    priSel.value = normalizePriority(selected, kind);
  };
  refreshPriOptions(raw.priority || 'normal');

  const descArea = el('textarea', {
    className: 'textarea',
    value: raw.desc || ''
  });

  const grid = el('div', 'formgrid',
    el('label', 'field field--wide', el('span', { className: 'field__label', text: t('title_label') }), titleInp),
    el('label', 'field', el('span', { className: 'field__label', text: t('subject_label') }), subjSel),
    el('label', 'field', el('span', { className: 'field__label', text: t('due_label') }), dueInp),
    el('label', 'field', el('span', { className: 'field__label', text: t('est_label') }), estInp),
    el('label', 'field', el('span', { className: 'field__label', text: t('pri_label') }), priSel),
    el('label', 'field field--wide', el('span', { className: 'field__label', text: t('notes_body') }), descArea)
  );

  const catField = el('label', 'field field--wide', el('span', { className: 'field__label', text: t('cat_label') }), catSel);
  catField.hidden = (kind !== 'homework');
  grid.insertBefore(catField, descArea.parentElement);

  if (isNew) {
    const hwKindBtn = el('button', { type: 'button', role: 'tab', 'aria-selected': 'true', className: 'seg__btn is-active', text: t('quick_hw') });
    const tdKindBtn = el('button', { type: 'button', role: 'tab', 'aria-selected': 'false', className: 'seg__btn', text: t('quick_todo') });
    hwKindBtn.addEventListener('click', () => {
      kind = 'homework';
      hwKindBtn.classList.add('is-active');
      tdKindBtn.classList.remove('is-active');
      hwKindBtn.setAttribute('aria-selected', 'true');
      tdKindBtn.setAttribute('aria-selected', 'false');
      catField.hidden = false;
      refreshPriOptions(priSel.value);
    });
    tdKindBtn.addEventListener('click', () => {
      kind = 'todo';
      tdKindBtn.classList.add('is-active');
      hwKindBtn.classList.remove('is-active');
      tdKindBtn.setAttribute('aria-selected', 'true');
      hwKindBtn.setAttribute('aria-selected', 'false');
      catField.hidden = true;
      refreshPriOptions(priSel.value);
    });
    grid.prepend(el('div', 'field field--wide', el('div', { className: 'seg', role: 'tablist' }, hwKindBtn, tdKindBtn)));
  }

  // Score inputs for completed homework
  let scoreValInp = null;
  let scoreMaxInp = null;
  if (!isNew && kind === 'homework' && raw.status === 'done') {
    scoreValInp = el('input', { type: 'text', className: 'input', placeholder: 'e.g. 95 or A', value: raw.score?.letter || raw.score?.value || '' });
    scoreMaxInp = el('input', { type: 'number', className: 'input', placeholder: '100', value: raw.score?.max ?? 100 });
    grid.appendChild(el('label', 'field', el('span', { className: 'field__label', text: isZh() ? '分数 / 等第' : 'Score / Letter' }), scoreValInp));
    grid.appendChild(el('label', 'field', el('span', { className: 'field__label', text: isZh() ? '满分' : 'Max points' }), scoreMaxInp));
  }

  const actions = [];
  if (!isNew) {
    actions.push({
      label: t('delete'),
      kind: 'danger',
      apart: true,
      onClick: () => {
        const col = kind === 'todo' ? 'todos' : 'homework';
        const copy = { ...raw };
        store.remove(col, existingTask.id);
        onSaved?.();
        showToast(t('toast_deleted'), 'ok', {
          label: t('undo'),
          onClick: () => {
            store.add(col, copy);
            onSaved?.();
          }
        });
      }
    });
  }
  actions.push({ label: t('cancel') });
  actions.push({
    label: t('save'),
    kind: 'primary',
    submit: true,
    onClick: () => {
      const cleanTitle = titleInp.value.trim();
      if (!cleanTitle) {
        showToast(t('task_title_req'), 'warn');
        titleInp.focus();
        return false;
      }
      const patch = {
        title: cleanTitle,
        subjectId: subjSel.value || '',
        dueDate: dueInp.value || '',
        estMinutes: Math.max(5, Math.min(480, Number(estInp.value) || 30)),
        priority: normalizePriority(priSel.value, kind),
        desc: descArea.value.trim()
      };
      if (kind === 'homework') {
        patch.category = catSel.value || 'homework';
        if (scoreValInp) {
          const sv = scoreValInp.value.trim();
          if (!sv) {
            patch.score = null;
          } else if (/^[a-f][+-]?$/i.test(sv)) {
            patch.score = { kind: 'letter', letter: sv.toUpperCase() };
          } else {
            const num = Number(sv);
            const mx = Number(scoreMaxInp?.value) || 100;
            if (isFinite(num)) patch.score = { kind: 'points', value: num, max: mx };
          }
        }
      }
      const col = kind === 'todo' ? 'todos' : 'homework';
      if (isNew) {
        store.add(col, kind === 'todo'
          ? { ...patch, done: false, createdAt: new Date().toISOString() }
          : { ...patch, assignedDate: u.today(), dueTime: '', tags: [], labels: [], subtasks: [], status: 'todo', createdAt: new Date().toISOString() }
        );
      } else {
        store.patch(col, existingTask.id, patch);
      }
      showToast(t('toast_saved'), 'ok');
      onSaved?.();
      return true;
    }
  });

  openDialog({
    title: isNew ? t('task_new') : (raw.title || t('edit')),
    body: grid,
    size: 'md',
    actions
  });
}
