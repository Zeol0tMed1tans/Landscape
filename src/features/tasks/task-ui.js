/**
 * @fileoverview Shared V10 task row, inline Quick-Capture bar, and task editor dialog.
 */
import { clear, el } from '../../ui/dom.js';
import { icon } from '../../ui/icons.js';
import { isZh, t } from '../../core/i18n.js';
import { st } from '../study/study-i18n.js';
import { getStore, getU } from '../../core/env.js';
import { getChunk } from '../../core/chunks.js';
import { ensureStudyLoaded } from '../../core/loader.js';
import { catLabel, parseQuickLine } from '../../core/parser.js';
import { adjustTaskEstimate, createTaskFromParsed, deferTask, setTaskDone } from '../../core/tasks.js';
import { getTaskWorkflowStatus, setTaskWorkflowStatus } from './task-workflow.js';
import { showToast } from '../../ui/toast.js';
import { startFocusTask } from '../../ui/focus-dock.js';
import { createPixelIcon } from '../../ui/pixel-icons.js';
import { bindPreviewDragToList, mountModularTagShelf } from '../../ui/tag-drag.js';
import { playSuccessChime, playUiTick } from '../../core/audio.js';
import { openAttachment } from '../../core/attachments.js';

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
    }, createPixelIcon('bolt', 10), el('span', { text: st('qc_try_example') }))
  );
  formulaCard.hidden = !showFormula;

  const guideLabel = el('span', { text: showFormula ? st('qc_hide_hint') : st('qc_show_hint') });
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
      guideLabel.textContent = showFormula ? st('qc_hide_hint') : st('qc_show_hint');
      playUiTick();
    }
  }, createPixelIcon('sparkle', 10), guideLabel);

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
  }, icon('plus', 16), el('span', { text: t('add') }));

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
 * Reusable quick time-addition controls (+10m, +20m, custom +Xm) placed left of Focus
 * and synced immediately to Today/Forecast workload via `adjustTaskEstimate`.
 * @param {any} task
 * @param {() => void} [onMutate]
 */
export function createTaskTimeAddControls(task, onMutate) {
  const store = getStore();
  const zh = isZh();

  const applyDelta = (deltaMins) => {
    const res = adjustTaskEstimate(task, deltaMins, { store });
    if (!res) return;
    playUiTick();
    onMutate?.();
    getChunk('core')?.refresh?.();
    showToast(zh ? `+${deltaMins}分钟 · 已同步工作量 (${res.next}m)` : `+${deltaMins}m · Workload ${res.next}m`, 'ok', {
      label: t('undo'),
      onClick: () => {
        res.undo();
        onMutate?.();
        getChunk('core')?.refresh?.();
      }
    });
  };

  const custInp = el('input', {
    type: 'number',
    className: 'input mono',
    'data-testid': 'task-add-custom-input',
    min: 1,
    max: 360,
    placeholder: zh ? '分钟' : 'min',
    'aria-label': zh ? '自定义增加分钟数' : 'Custom minutes to add',
    style: { width: '54px', minHeight: '24px', height: '24px', padding: '1px 4px', fontSize: '11px' }
  });
  const custWrap = el('div', {
    className: 'row',
    'data-testid': 'task-add-custom-form',
    style: { gap: '2px' }
  },
  custInp,
  el('button', {
    type: 'button',
    className: 'btn btn--xs btn--primary',
    'data-testid': 'task-add-custom-apply',
    'aria-label': t('done'),
    title: t('done'),
    style: { minHeight: '24px', height: '24px', padding: '0 6px' },
    onClick: (e) => { e.stopPropagation(); submitCustom(); }
  }, icon('check', 13)));
  const setCustOpen = (open) => {
    custWrap.hidden = !open;
    custWrap.style.display = open ? 'inline-flex' : 'none';
  };
  const submitCustom = () => {
    const mins = Math.round(Number(custInp.value));
    if (!isFinite(mins) || mins < 1 || mins > 360) {
      custInp.focus?.();
      return;
    }
    setCustOpen(false);
    custInp.value = '';
    applyDelta(mins);
  };
  setCustOpen(false);
  custInp.addEventListener('click', (e) => e.stopPropagation());
  custInp.addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.key === 'Enter') { e.preventDefault(); submitCustom(); }
    else if (e.key === 'Escape') { setCustOpen(false); }
  });

  const mkAdd = (mins, tid) => el('button', {
    type: 'button',
    className: 'btn btn--xs btn--ghost mono',
    'data-testid': tid,
    text: `+${mins}m`,
    style: { minHeight: '24px', height: '24px', padding: '0 5px', fontSize: '11px' },
    onClick: (e) => { e.stopPropagation(); applyDelta(mins); }
  });

  const customToggle = el('button', {
    type: 'button',
    className: 'btn btn--xs btn--ghost mono',
    'data-testid': 'task-add-custom-btn',
    text: '+…',
    title: zh ? '自定义增加时间' : 'Custom time add',
    style: { minHeight: '24px', height: '24px', padding: '0 5px', fontSize: '11px' },
    onClick: (e) => {
      e.stopPropagation();
      setCustOpen(custWrap.hidden);
      if (!custWrap.hidden) custInp.focus?.();
    }
  });

  return el('div', {
    className: 'row',
    'data-testid': 'task-time-add-group',
    style: { gap: '2px', flexWrap: 'nowrap' }
  }, mkAdd(10, 'task-add-10m'), mkAdd(20, 'task-add-20m'), customToggle, custWrap);
}

function formatEstHuman(mins) {
  const n = Math.max(0, Math.round(Number(mins) || 0));
  if (!n) return '';
  if (n < 60) return `${n}m`;
  const h = Math.floor(n / 60);
  const r = n % 60;
  return r ? `${h}h ${r}m` : `${h}h`;
}

/**
 * Render a unified task card with Vanir smoked Liquid Glass card geometry.
 * @param {any} task
 * @param {{ onMutate?: () => void, showDefer?: boolean }} [opts]
 */
export function renderTaskRow(task, opts = {}) {
  const store = getStore();
  const u = getU();
  const today = u.today();
  const tomorrow = u.addDays(today, 1);
  const wfStatus = getTaskWorkflowStatus(task);
  const isInProgress = wfStatus === 'in_progress';
  const isCorrection = wfStatus === 'correction';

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
  }, icon('check', 15));

  const metaParts = [];
  if (task.subjectId) {
    const sName = store.subjectName(task.subjectId);
    const sCol = store.subjectColor(task.subjectId);
    if (sName) {
      metaParts.push(el('span', { className: 'taskrow__subj', style: { '--subj-col': sCol } },
        el('span', { className: 'taskrow__dot', style: { background: sCol, '--subj-col': sCol } }),
        el('span', { text: sName })
      ));
    }
  }
  if (task.kind === 'homework') {
    const rawCat = task.raw?.category || 'homework';
    const baseLabel = rawCat === 'correction' ? (isZh() ? '作业' : 'Homework') : catLabel(rawCat);
    metaParts.push(el('span', { className: 'chip', text: baseLabel }));
  } else {
    metaParts.push(el('span', { className: 'chip', text: isZh() ? '待办' : 'To-Do' }));
  }
  if (isInProgress) {
    metaParts.push(el('span', { className: 'chip chip--inprogress', 'data-testid': 'task-inprogress-pill' },
      icon('progressRing', 12),
      el('span', { text: isZh() ? '进行中' : 'In Progress' })
    ));
  }
  if (isCorrection) {
    metaParts.push(el('span', { className: 'chip chip--correction', 'data-testid': 'task-correction-pill' },
      icon('correction', 12),
      el('span', { text: isZh() ? '订正' : 'Correction' })
    ));
  }
  if (task.raw?.holidayShiftedFrom && !task.done) {
    metaParts.push(el('span', {
      className: 'chip chip--accent',
      'data-testid': 'task-holiday-shifted-pill',
      title: isZh() ? `原截止 ${task.raw.holidayShiftedFrom}（假期自动顺延）` : `Shifted off holiday from ${task.raw.holidayShiftedFrom}`,
      text: isZh() ? '假期顺延' : 'Holiday shifted'
    }));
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
  const estStr = formatEstHuman(task.estMinutes);
  if (estStr) {
    metaParts.push(el('span', { className: 'taskrow__est', text: estStr }));
  }
  if (Array.isArray(task.raw?.attachments) && task.raw.attachments.length > 0) {
    metaParts.push(el('button', {
      type: 'button',
      className: 'chip',
      'data-testid': 'task-att-chip',
      title: isZh() ? '查看文件' : 'Show File',
      text: isZh() ? `${task.raw.attachments.length} 附件` : `${task.raw.attachments.length} file${task.raw.attachments.length > 1 ? 's' : ''}`,
      onClick: (e) => {
        e.stopPropagation();
        openAttachment(task.raw.attachments[0], store);
      }
    }));
  }
  if (task.hwPriority === 'ui' && !task.done) {
    metaParts.push(el('span', { className: 'chip', text: priLabel('ui') }));
  }

  const actions = [];
  if (!task.done) {
    const nextStep = wfStatus === 'todo'
      ? ['in_progress', 'progressRing', isZh() ? '开始' : 'Start', isZh() ? '移至进行中' : 'Start task']
      : (wfStatus === 'in_progress'
          ? ['correction', 'correction', isZh() ? '订正' : 'Fix', isZh() ? '移至订正' : 'Move to Correction']
          : ['done', 'check', '', t('done')]);
    actions.push(el('button', {
      type: 'button',
      className: `btn btn--xs ${wfStatus === 'in_progress' ? 'btn--soft' : 'btn--ghost'}`,
      'data-testid': `task-step-${nextStep[0]}`,
      'aria-label': nextStep[3],
      title: nextStep[3],
      onClick: (e) => {
        e.stopPropagation();
        const undo = setTaskWorkflowStatus(task, nextStep[0], { store });
        playUiTick();
        opts.onMutate?.();
        showToast(`${nextStep[3]}: ${task.title}`, 'ok', {
          label: t('undo'),
          onClick: () => { undo(); opts.onMutate?.(); }
        });
      }
    }, icon(nextStep[1], nextStep[2] ? 13 : 15), nextStep[2] ? el('span', { text: nextStep[2] }) : null));
    actions.push(createTaskTimeAddControls(task, opts.onMutate));
    actions.push(el('button', {
      type: 'button',
      className: 'btn btn--xs btn--focus',
      'data-testid': 'task-focus-btn',
      'aria-label': `${t('focus_btn')}: ${task.title}`,
      title: t('focus_btn'),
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
    }, icon('play', 15), el('span', { text: t('focus_btn') })));

    if (opts.showDefer !== false && task.dueDate !== tomorrow) {
      actions.push(el('button', {
        type: 'button',
        className: 'btn btn--xs btn--ghost',
        'aria-label': t('task_defer'),
        title: t('task_defer'),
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
      }, icon('calendar', 13), el('span', { text: '+1d' })));
    }
  }

  const railColor = task.subjectId ? store.subjectColor(task.subjectId) : '';
  return el('div', {
    className: `taskrow${task.done ? ' is-done' : ''}`,
    'data-task-key': `${task.kind}:${task.id}`,
    role: 'button',
    tabIndex: 0,
    style: railColor ? { '--rail-glow': railColor } : null,
    onKeydown: (e) => {
      if ((e.key === 'Enter' || e.key === ' ') && e.target === e.currentTarget) {
        e.preventDefault();
        openTaskEditor(task, opts.onMutate);
      }
    },
    onClick: () => openTaskEditor(task, opts.onMutate)
  },
  railColor ? el('span', { className: 'taskrow__rail', 'aria-hidden': 'true', style: { background: railColor } }) : null,
  checkBtn,
  el('div', 'taskrow__body',
    el('div', { className: 'taskrow__title', text: task.title }),
    el('div', 'taskrow__meta', metaParts)
  ),
  el('div', { className: 'taskrow__actions', style: { flexWrap: 'wrap', justifyContent: 'flex-end' } }, actions));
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
