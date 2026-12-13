/**
 * @fileoverview Lazy Today Extras — Event Dialog & Month Calendar Drawer (`today-extras.js`).
 * Bundled in `dist/study.js` so `dist/core.js` stays ultra-lean.
 */
import { el } from '../../ui/dom.js';
import { icon } from '../../ui/icons.js';
import { isZh, t } from '../../core/i18n.js';
import { st } from '../study/study-i18n.js';
import { getStore, getU } from '../../core/env.js';
import { showToast } from '../../ui/toast.js';
import { openDialog } from '../../ui/dialog.js';

export function openEventDialog(dayKey, onSaved, existingEv = null) {
  const store = getStore();
  const isNew = !existingEv;
  const titleInp = el('input', { type: 'text', className: 'input', autofocus: true, value: existingEv?.title || '' });
  const dateInp = el('input', { type: 'date', className: 'input', value: existingEv?.date || dayKey });
  const timeInp = el('input', { type: 'time', className: 'input', value: existingEv?.time || '16:00' });
  const repSel = el('select', 'select',
    el('option', { value: 'none', text: st('repeat_none') }),
    el('option', { value: 'daily', text: st('repeat_daily') }),
    el('option', { value: 'weekly', text: st('repeat_weekly') }),
    el('option', { value: 'monthly', text: st('repeat_monthly') })
  );
  repSel.value = existingEv?.repeat || 'none';

  const actions = [];
  if (!isNew) {
    actions.push({
      label: t('delete'),
      kind: 'danger',
      apart: true,
      onClick: () => {
        store.remove('events', existingEv.id);
        showToast(t('toast_deleted'), 'ok');
        onSaved?.();
      }
    });
  }
  actions.push({ label: t('cancel') });
  actions.push({
    label: t('save'),
    kind: 'primary',
    submit: true,
    onClick: () => {
      if (!titleInp.value.trim()) {
        showToast(t('task_title_req'), 'warn');
        return false;
      }
      const patch = {
        title: titleInp.value.trim(),
        date: dateInp.value || dayKey,
        time: timeInp.value || '',
        repeat: repSel.value || 'none'
      };
      if (isNew) {
        store.add('events', { ...patch, createdAt: new Date().toISOString() });
      } else {
        store.patch('events', existingEv.id, patch);
      }
      showToast(t('toast_saved'), 'ok');
      onSaved?.();
      return true;
    }
  });

  openDialog({
    title: isNew ? st('add_event') : st('event_edit'),
    size: 'sm',
    body: el('div', 'formgrid',
      el('label', 'field field--wide', el('span', { className: 'field__label', text: t('title_label') }), titleInp),
      el('label', 'field', el('span', { className: 'field__label', text: t('due_label') }), dateInp),
      el('label', 'field', el('span', { className: 'field__label', text: isZh() ? '时间' : 'Time' }), timeInp),
      el('label', 'field field--wide', el('span', { className: 'field__label', text: st('event_repeat') }), repSel)
    ),
    actions
  });
}

export function renderMonthDrawer({ monthCursor, selectedDay, onCursor, onSelectDay }) {
  const store = getStore();
  const u = getU();
  const todosForDay = (dk) => (typeof store.todosFor === 'function'
    ? store.todosFor(dk)
    : store.all('todos').filter((td) => td && !td._del && !td.done && td.dueDate === dk));

  const mDate = u.fromKey(monthCursor);
  const yr = mDate.getFullYear();
  const mo = mDate.getMonth();
  const monFirst = store.settings().weekStartMonday !== false;
  const keys = u.monthMatrix(yr, mo, monFirst).flat();

  const navRow = el('div', 'row row--between',
    el('button', {
      type: 'button',
      className: 'iconbtn iconbtn--bordered',
      'aria-label': st('prev_month'),
      onClick: () => onCursor?.(u.toKey(new Date(yr, mo - 1, 1)))
    }, icon('chevronLeft', 16)),
    el('strong', { text: u.monthName(yr, mo, isZh() ? 'zh' : 'en') }),
    el('button', {
      type: 'button',
      className: 'iconbtn iconbtn--bordered',
      'aria-label': st('next_month'),
      onClick: () => onCursor?.(u.toKey(new Date(yr, mo + 1, 1)))
    }, icon('chevronRight', 16))
  );

  const grid = el('div', 'monthgrid',
    ...keys.slice(0, 7).map((k) => el('div', {
      className: 'monthgrid__hdr',
      text: u.weekdayShort(k, isZh() ? 'zh' : 'en')
    })),
    ...keys.map((key) => {
      const dt = u.fromKey(key);
      const inMonth = dt.getMonth() === mo;
      const hasTask = store.homeworkFor(key).length > 0 || todosForDay(key).length > 0;
      const hasEv = store.eventsFor(key).length > 0;
      return el('button', {
        type: 'button',
        className: `monthgrid__cell${inMonth ? '' : ' is-out'}${key === selectedDay ? ' is-selected' : ''}`,
        onClick: () => onSelectDay?.(key)
      },
      el('strong', { text: String(dt.getDate()) }),
      (hasTask || hasEv) ? el('span', 'weekstrip__dots', hasTask ? el('span', 'weekstrip__dot') : null, hasEv ? el('span', 'weekstrip__dot') : null) : null);
    })
  );

  return el('div', 'stack', navRow, grid);
}
