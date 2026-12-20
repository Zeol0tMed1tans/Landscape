/**
 * @fileoverview Lazy Task Create / Edit Modal Dialog (`task-editor.js`).
 * Bundled in `dist/study.js` so `dist/core.js` stays ultra-lean.
 */
import { clear, el } from '../../ui/dom.js';
import { icon } from '../../ui/icons.js';
import { isZh, t } from '../../core/i18n.js';
import { st } from '../study/study-i18n.js';
import { getStore, getSync, getU } from '../../core/env.js';
import { invalidateAdaptivePlans } from '../../core/tasks.js';
import { getTaskWorkflowStatus, priLabel, syncCorrectionToMistakeLog } from './task-workflow.js';
import { resolveHolidaySafeDueDate } from '../../core/holidays.js';
import { recordFeatureInteraction } from '../../ui/contextual-tips.js';
import { CATEGORIES, HW_PRIORITIES, TODO_PRIORITIES, catLabel, normalizePriority } from '../../core/parser.js';
import { showToast } from '../../ui/toast.js';
import { openDialog } from '../../ui/dialog.js';
import {
  downloadAttachment,
  formatFileSize,
  openAttachment,
  readFileAsAttachment,
  syncTaskAttachmentsMeta
} from '../../core/attachments.js';

function parseHomeworkScoreInput(scoreValInp, scoreMaxInp) {
  const sv = scoreValInp.value.trim();
  if (!sv) return null;
  if (/^[a-f][+-]?$/i.test(sv)) return { kind: 'letter', letter: sv.toUpperCase() };
  const num = Number(sv);
  const mx = Number(scoreMaxInp?.value) || 100;
  return isFinite(num) ? { kind: 'points', value: num, max: mx } : undefined;
}

function buildTaskAttachmentsEditor(initialAttachments, zh) {
  let attachments = initialAttachments.map((x) => ({ ...x }));
  const attListEl = el('div', 'row row--wrap');
  const drawAttachments = () => {
    clear(attListEl);
    for (const att of attachments) {
      attListEl.appendChild(el('span', { className: 'chip', 'data-testid': 'task-editor-att-chip' },
        el('button', {
          type: 'button',
          className: 'btn btn--xs btn--ghost',
          'data-testid': 'task-editor-show-file',
          title: zh ? '查看文件' : 'Show File',
          style: { border: 0, padding: '0 4px', height: 'auto', minHeight: 0 },
          text: `${att.name} (${formatFileSize(att.size)})`,
          onClick: () => openAttachment(att)
        }),
        el('button', {
          type: 'button',
          className: 'btn btn--xs btn--ghost',
          'aria-label': zh ? '下载' : 'Download',
          title: zh ? '下载' : 'Download',
          style: { border: 0, padding: '0 3px', height: 'auto', minHeight: 0 },
          text: '↓',
          onClick: () => downloadAttachment(att)
        }),
        el('button', {
          type: 'button',
          className: 'btn btn--xs btn--ghost',
          'aria-label': t('delete'),
          style: { border: 0, padding: '0 3px', height: 'auto', minHeight: 0 },
          text: '×',
          onClick: () => {
            attachments = attachments.filter((x) => x.id !== att.id);
            drawAttachments();
          }
        })
      ));
    }
  };
  drawAttachments();

  const attInp = el('input', {
    type: 'file',
    multiple: true,
    hidden: true,
    'data-testid': 'task-attach-input',
    onChange: async () => {
      for (const f of Array.from(attInp.files || [])) {
        try {
          attachments.push(await readFileAsAttachment(f));
        } catch (_) {
          showToast(zh ? '无法读取该文件。' : 'Could not read attachment.', 'warn');
        }
      }
      attInp.value = '';
      drawAttachments();
    }
  });

  const attBox = el('div', { className: 'field field--wide', 'data-testid': 'task-attachments-box' },
    el('span', { className: 'field__label', text: zh ? '附件' : 'Attachments' }),
    el('div', 'row row--wrap',
      attInp,
      el('button', {
        type: 'button',
        className: 'btn btn--xs btn--soft',
        'data-testid': 'task-attach-btn',
        'aria-label': zh ? '添加文件' : 'Attach file',
        onClick: () => attInp.click()
      }, icon('plus', 13), el('span', { text: zh ? '文件' : 'File' })),
      attListEl
    )
  );
  return { el: attBox, getAttachments: () => attachments };
}

function buildTaskStatusSelector(initialStatus, zh) {
  const statusOpts = [
    ['todo', 'circle', zh ? '待办' : 'To do'],
    ['in_progress', 'progressRing', zh ? '进行中' : 'In Progress'],
    ['correction', 'correction', zh ? '订正' : 'Correction'],
    ['done', 'checkCircle', zh ? '已完成' : 'Done']
  ];
  let statusVal = initialStatus;
  const statusBtns = new Map();
  const statusSeg = el('div', { className: 'task-status-seg', role: 'tablist', 'data-testid': 'task-editor-status-seg' });
  for (const [sid, sIcon, slabel] of statusOpts) {
    const act = statusVal === sid;
    const btn = el('button', {
      type: 'button',
      role: 'tab',
      'data-testid': `task-status-${sid}`,
      'aria-selected': String(act),
      className: `seg__btn${act ? ' is-active' : ''}`,
      onClick: () => {
        if (statusVal === sid) return;
        statusVal = sid;
        if (sid === 'in_progress' || sid === 'correction') {
          recordFeatureInteraction('tasks_4state_or_correction');
        }
        for (const [k, b] of statusBtns.entries()) {
          b.classList.toggle('is-active', k === statusVal);
          b.setAttribute('aria-selected', String(k === statusVal));
        }
      }
    }, icon(sIcon, 15), el('span', { text: slabel }));
    statusBtns.set(sid, btn);
    statusSeg.appendChild(btn);
  }
  const statusField = el('div', 'field field--wide',
    el('span', { className: 'field__label', text: zh ? '状态' : 'Status' }),
    statusSeg,
    el('span', {
      className: 'cmdk__meta',
      text: zh ? '标记为「订正」的任务会自动同步至错题本。' : 'Items set to Correction sync automatically to Mistake Log.'
    })
  );
  return { el: statusField, getStatus: () => statusVal };
}

function saveEditedTaskRecord(state) {
  const {
    store, u, zh, isNew, existingTask, raw, kind, statusVal, prevAttachments, attachments,
    titleInp, subjSel, dueInp, estInp, priSel, catSel, descArea, scoreValInp, scoreMaxInp, onSaved
  } = state;
  const cleanTitle = titleInp.value.trim();
  if (!cleanTitle) {
    showToast(t('task_title_req'), 'warn');
    titleInp.focus();
    return false;
  }
  const estMins = Math.max(5, Math.min(480, Number(estInp.value) || 30));
  const col = kind === 'todo' ? 'todos' : 'homework';
  const rawDue = dueInp.value || '';
  const safeDue = rawDue
    ? resolveHolidaySafeDueDate(rawDue, {
        store,
        u,
        estMinutes: estMins,
        excludeKey: existingTask?.id ? `${col}:${existingTask.id}` : ''
      })
    : { dueDate: '', shifted: false, holiday: null };
  const patch = {
    title: cleanTitle,
    subjectId: subjSel.value || '',
    dueDate: safeDue.dueDate,
    ...(safeDue.shifted ? { holidayShiftedFrom: rawDue } : {}),
    estMinutes: estMins,
    priority: normalizePriority(priSel.value, kind),
    desc: descArea.value.trim(),
    status: statusVal,
    inProgress: statusVal === 'in_progress',
    completedAt: statusVal === 'done' ? (raw.completedAt || new Date().toISOString()) : '',
    attachments
  };
  if (kind === 'homework') {
    patch.category = catSel.value || 'homework';
    if (scoreValInp) {
      const parsedScore = parseHomeworkScoreInput(scoreValInp, scoreMaxInp);
      if (parsedScore !== undefined) patch.score = parsedScore;
    }
  } else {
    patch.done = statusVal === 'done';
  }
  let targetId = existingTask?.id || '';
  if (isNew) {
    const baseNew = kind === 'todo'
      ? { ...patch, done: statusVal === 'done', createdAt: new Date().toISOString() }
      : { ...patch, assignedDate: u.today(), dueTime: '', tags: [], labels: [], subtasks: [], createdAt: new Date().toISOString() };
    targetId = store.add(col, baseNew)?.id || '';
  } else {
    store.patch(col, existingTask.id, patch);
  }
  if (targetId && (attachments.length || prevAttachments.length)) {
    syncTaskAttachmentsMeta(
      { id: targetId, kind, title: cleanTitle, subjectId: patch.subjectId || '' },
      prevAttachments,
      attachments,
      store
    );
  }
  if (targetId && (statusVal === 'correction' || (kind === 'homework' && patch.category === 'correction'))) {
    syncCorrectionToMistakeLog({ id: targetId, ...patch, status: 'correction', category: 'correction' }, store);
  }
  invalidateAdaptivePlans(store);
  getSync()?.now?.();
  showToast(
    safeDue.shifted
      ? (zh
          ? `已保存，截止日期已自动避开假期「${safeDue.holiday?.name || ''}」顺延至 ${safeDue.dueDate}。`
          : `Saved & shifted deadline off "${safeDue.holiday?.name || 'Holiday'}" to ${safeDue.dueDate}.`)
      : t('toast_saved'),
    'ok'
  );
  onSaved?.();
  return true;
}

/**
 * Full create/edit modal for Homework or To-Do items.
 * @param {any | null} existingTask
 * @param {(saved?: any) => void} [onSaved]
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

  const customCats = Array.isArray(store.settings?.()?.customCategories)
    ? store.settings().customCategories.map((c) => (typeof c === 'string' ? c.trim() : String(c?.id || c?.name || '').trim())).filter(Boolean)
    : [];
  const allCats = Array.from(new Set([...CATEGORIES, ...customCats]));
  const catSel = el('select', 'select',
    ...allCats.map((c) => el('option', { value: c, text: CATEGORIES.includes(c) ? catLabel(c) : c }))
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

  const prevAttachments = Array.isArray(raw.attachments) ? raw.attachments.map((x) => ({ ...x })) : [];
  const zh = isZh();
  const attCtrl = buildTaskAttachmentsEditor(prevAttachments, zh);
  const statusCtrl = buildTaskStatusSelector(existingTask ? getTaskWorkflowStatus(existingTask) : 'todo', zh);

  const grid = el('div', 'formgrid',
    el('label', 'field field--wide', el('span', { className: 'field__label', text: t('title_label') }), titleInp),
    el('label', 'field', el('span', { className: 'field__label', text: t('subject_label') }), subjSel),
    el('label', 'field', el('span', { className: 'field__label', text: t('due_label') }), dueInp),
    el('label', 'field', el('span', { className: 'field__label', text: t('est_label') }), estInp),
    el('label', 'field', el('span', { className: 'field__label', text: t('pri_label') }), priSel),
    statusCtrl.el,
    attCtrl.el,
    el('label', 'field field--wide', el('span', { className: 'field__label', text: st('notes_body') }), descArea)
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
        syncTaskAttachmentsMeta({ id: existingTask.id, kind, title: raw.title || '', subjectId: raw.subjectId || '' }, prevAttachments, [], store);
        invalidateAdaptivePlans(store);
        getSync()?.now?.();
        onSaved?.();
        showToast(t('toast_deleted'), 'ok', {
          label: t('undo'),
          onClick: () => {
            store.add(col, copy);
            syncTaskAttachmentsMeta({ id: existingTask.id, kind, title: copy.title || '', subjectId: copy.subjectId || '' }, [], prevAttachments, store);
            invalidateAdaptivePlans(store);
            getSync()?.now?.();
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
    onClick: () => saveEditedTaskRecord({
      store,
      u,
      zh,
      isNew,
      existingTask,
      raw,
      kind,
      statusVal: statusCtrl.getStatus(),
      prevAttachments,
      attachments: attCtrl.getAttachments(),
      titleInp,
      subjSel,
      dueInp,
      estInp,
      priSel,
      catSel,
      descArea,
      scoreValInp,
      scoreMaxInp,
      onSaved
    })
  });

  openDialog({
    title: isNew ? t('task_new') : (raw.title || t('edit')),
    size: 'md',
    body: grid,
    actions
  });
}
