/**
 * @fileoverview Lazy Task Create / Edit Modal Dialog (`task-editor.js`).
 * Bundled in `dist/study.js` so `dist/core.js` stays ultra-lean.
 */
import { clear, el } from '../../ui/dom.js';
import { isZh, t } from '../../core/i18n.js';
import { getStore, getU } from '../../core/env.js';
import { CATEGORIES, HW_PRIORITIES, TODO_PRIORITIES, catLabel, normalizePriority } from '../../core/parser.js';
import { showToast } from '../../ui/toast.js';
import { openDialog } from '../../ui/dialog.js';

function priLabel(p) {
  return t(`pri_${p}`) || p;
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
    size: 'md',
    body: grid,
    actions
  });
}
