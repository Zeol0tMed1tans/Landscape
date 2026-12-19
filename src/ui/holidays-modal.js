/**
 * @fileoverview Holiday Registration & Automated Deadline Adjustment Modal (`src/ui/holidays-modal.js`).
 * Bundled lazily inside `dist/study.js`.
 */
import { clear, el } from './dom.js';
import { isZh, t } from '../core/i18n.js';
import { getStore, getU } from '../core/env.js';
import {
  applyHolidayDeadlineAdjustments,
  findHolidayOnDate,
  getActiveHolidays,
  registerHolidayWithAutoShift
} from '../core/holidays.js';
import { openDialog } from './dialog.js';
import { showToast } from './toast.js';
import { recordFeatureInteraction } from './contextual-tips.js';

export function openHolidaysManagerModal(onChanged) {
  const store = getStore();
  const u = getU();
  const zh = isZh();
  const today = u?.today?.() || '2026-12-19';
  const box = el('div', { className: 'stack', 'data-testid': 'holidays-manager-modal' });

  let autoShiftOn = true;
  let spreadLoadOn = true;

  const draw = () => {
    clear(box);
    const list = getActiveHolidays(store);

    const nameIn = el('input', {
      type: 'text',
      className: 'input',
      placeholder: zh ? '假期名称（如：寒假、国庆假期）…' : 'Holiday name (e.g. Winter Break)…',
      'data-testid': 'holiday-name-input',
      style: { flex: '1 1 180px' }
    });
    const startIn = el('input', {
      type: 'date',
      className: 'input',
      value: today,
      'data-testid': 'holiday-start-input',
      'aria-label': zh ? '开始日期' : 'Start date'
    });
    const endIn = el('input', {
      type: 'date',
      className: 'input',
      value: today,
      'data-testid': 'holiday-end-input',
      'aria-label': zh ? '结束日期' : 'End date'
    });

    const mkToggleChip = (tid, active, label, onToggle) => el('button', {
      type: 'button',
      className: `chip${active ? ' is-active' : ''}`,
      'data-testid': tid,
      'aria-pressed': String(active),
      text: `${active ? '✓ ' : ''}${label}`,
      onClick: onToggle
    });

    const shiftChip = mkToggleChip(
      'holiday-autoshift-toggle',
      autoShiftOn,
      zh ? '自动顺延假期内的截止日期' : 'Auto-shift deadlines off holiday',
      () => { autoShiftOn = !autoShiftOn; draw(); }
    );
    const spreadChip = mkToggleChip(
      'holiday-spread-toggle',
      spreadLoadOn,
      zh ? '均衡节后每日作业负荷' : 'Balance post-holiday workload',
      () => { spreadLoadOn = !spreadLoadOn; draw(); }
    );

    const submitHoliday = () => {
      const nm = nameIn.value.trim();
      if (!nm) {
        showToast(zh ? '请输入假期名称。' : 'Please enter a holiday name.', 'warn');
        nameIn.focus?.();
        return;
      }
      recordFeatureInteraction('holiday_register');
      const { adjustment } = registerHolidayWithAutoShift({
        name: nm,
        start: startIn.value || today,
        end: endIn.value || startIn.value || today,
        autoShift: autoShiftOn,
        spreadLoad: spreadLoadOn
      }, { store, u });

      draw();
      onChanged?.();

      if (adjustment.shiftedCount > 0) {
        showToast(
          zh
            ? `已登记「${nm}」，并自动顺延均衡了 ${adjustment.shiftedCount} 项假期截止任务。`
            : `Added "${nm}" & shifted ${adjustment.shiftedCount} holiday deadline${adjustment.shiftedCount === 1 ? '' : 's'}.`,
          'ok',
          {
            label: t('undo'),
            onClick: () => {
              adjustment.undo();
              draw();
              onChanged?.();
            }
          }
        );
      } else {
        showToast(zh ? `已登记假期：${nm}` : `Holiday registered: ${nm}`, 'ok');
      }
    };

    nameIn.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.isComposing) {
        e.preventDefault();
        submitHoliday();
      }
    });

    box.appendChild(el('div', 'card card--pad stack',
      el('div', 'row row--wrap', nameIn, startIn, endIn, el('button', {
        type: 'button',
        className: 'btn btn--sm btn--primary',
        'data-testid': 'holiday-add-submit',
        text: t('add'),
        onClick: submitHoliday
      })),
      el('div', 'row row--wrap', shiftChip, spreadChip)
    ));

    // Count open tasks colliding with active holidays right now
    let colliding = 0;
    for (const col of ['homework', 'todos']) {
      for (const r of store.all(col) || []) {
        if (!r || r._del || r.done || r.status === 'done' || !r.dueDate) continue;
        if (findHolidayOnDate(r.dueDate, list, u)) colliding++;
      }
    }

    if (list.length > 0) {
      box.appendChild(el('div', 'row row--between row--wrap',
        el('span', {
          className: 'cmdk__meta',
          'data-testid': 'holiday-collision-summary',
          text: colliding > 0
            ? (zh ? `发现 ${colliding} 项未完成任务落在假期区间内` : `${colliding} open task${colliding === 1 ? '' : 's'} currently fall inside registered holidays`)
            : (zh ? '所有未完成任务的截止日期均已避开假期' : 'All open task deadlines are clear of registered holidays')
        }),
        el('button', {
          type: 'button',
          className: 'btn btn--xs btn--soft',
          'data-testid': 'holiday-rebalance-now-btn',
          text: zh ? '立即顺延并均衡截止日期' : 'Shift & Balance Deadlines Now',
          onClick: () => {
            recordFeatureInteraction('holiday_register');
            const res = applyHolidayDeadlineAdjustments({ store, u });
            draw();
            onChanged?.();
            if (res.shiftedCount > 0) {
              showToast(
                zh ? `已自动顺延 ${res.shiftedCount} 项假期任务。` : `Shifted ${res.shiftedCount} holiday task${res.shiftedCount === 1 ? '' : 's'}.`,
                'ok',
                { label: t('undo'), onClick: () => { res.undo(); draw(); onChanged?.(); } }
              );
            } else {
              showToast(zh ? '无需调整，无任务落在假期内。' : 'No deadlines fall on registered holidays.', 'ok');
            }
          }
        })
      ));
    }

    for (const h of list) {
      const rangeStr = `${h.start || ''}${h.end && h.end !== h.start ? ` → ${h.end}` : ''}`;
      box.appendChild(el('div', { className: 'subj-mgr-row', 'data-testid': 'holiday-item-row', style: { '--subj-col': '#7c5cff' } },
        el('span', { className: 'subj-mgr-rail' }),
        el('div', 'subj-mgr-main',
          el('div', { className: 'row row--wrap', style: { gap: '8px' } },
            el('strong', { text: h.name || 'Holiday' }),
            el('span', { className: 'chip mono', text: rangeStr }),
            h.autoShift !== false ? el('span', { className: 'chip chip--accent', text: zh ? '自动顺延' : 'Auto-shift' }) : null
          ),
          el('button', {
            type: 'button',
            className: 'btn btn--xs btn--danger',
            'data-testid': `holiday-del-${h.id}`,
            text: t('delete'),
            onClick: () => {
              store.remove('holidays', h.id);
              draw();
              onChanged?.();
            }
          })
        )
      ));
    }
    if (!list.length) {
      box.appendChild(el('div', { className: 'cmdk__meta', text: zh ? '尚未登记学校假期。添加假期后，作业与待办截止日期将自动避开假期。' : 'No holidays registered yet. Add break dates above so task deadlines shift off holidays automatically.' }));
    }
  };

  draw();
  openDialog({
    title: zh ? '学校假期与截止日期自动顺延' : 'School Holidays & Auto-Deadline Shift',
    body: box,
    size: 'md',
    actions: [{ label: t('done'), kind: 'primary' }]
  });
}
