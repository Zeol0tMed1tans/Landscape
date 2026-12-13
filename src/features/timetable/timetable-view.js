/**
 * @fileoverview Clean V10 Timetable view — Today timeline + Mon–Fri A/B grid +
 * Period editor + lazy OCR/PDF import.
 */
import { clear, el } from '../../ui/dom.js';
import { icon } from '../../ui/icons.js';
import { isZh, t } from '../../core/i18n.js';
import { getStore, getTimetableImport, getU } from '../../core/env.js';
import { ensureStudyLoaded } from '../../core/loader.js';
import { openDialog } from '../../ui/dialog.js';
import { showToast } from '../../ui/toast.js';
import { mountNpcPerchLazy } from '../../ui/ambient-bridge.js';
import { exportLandscapeIcs, importIcsTransactional } from '../../ics/ics.ts';
import { st as stTr } from '../study/study-i18n.js';

const DOW_EN = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const DOW_ZH = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];

function findLesson(day, periodId, weekView) {
  const store = getStore();
  const rows = store.all('timetable').filter((e) => !e._del && e.day === day && e.periodId === periodId);
  const wUpper = String(weekView || 'A').toUpperCase();
  return rows.find((e) => String(e.week || 'all').toUpperCase() === wUpper)
    || rows.find((e) => String(e.week || 'all').toUpperCase() === 'ALL')
    || null;
}

function openCellDialog(day, period, weekView, onSaved) {
  const store = getStore();
  const existing = findLesson(day, period.id, weekView);
  const subjects = store.activeSubjects();
  const dowName = (isZh() ? DOW_ZH : DOW_EN)[day] || '';

  const subjSel = el('select', 'select',
    el('option', { value: '', text: t('unfiled') }),
    ...subjects.map((s) => el('option', { value: s.id, text: store.subjectName(s.id) }))
  );
  subjSel.value = existing?.subjectId || '';

  const roomInp = el('input', { type: 'text', className: 'input', value: existing?.room || '' });
  const teacherInp = el('input', { type: 'text', className: 'input', value: existing?.teacher || '' });
  const weekSel = el('select', 'select',
    el('option', { value: 'all', text: stTr('tt_both') }),
    el('option', { value: 'A', text: stTr('tt_week_a') }),
    el('option', { value: 'B', text: stTr('tt_week_b') })
  );
  weekSel.value = existing?.week || 'all';

  const body = el('div', 'formgrid',
    el('label', 'field field--wide', el('span', { className: 'field__label', text: t('subject_label') }), subjSel),
    el('label', 'field', el('span', { className: 'field__label', text: stTr('tt_room') }), roomInp),
    el('label', 'field', el('span', { className: 'field__label', text: stTr('tt_teacher') }), teacherInp),
    el('label', 'field field--wide', el('span', { className: 'field__label', text: stTr('tt_week_scope') }), weekSel)
  );

  const actions = [];
  if (existing) {
    actions.push({
      label: stTr('tt_clear'),
      kind: 'danger',
      apart: true,
      onClick: () => {
        store.remove('timetable', existing.id);
        showToast(t('toast_deleted'), 'ok');
        onSaved();
      }
    });
  }
  actions.push({ label: t('cancel') });
  actions.push({
    label: t('save'),
    kind: 'primary',
    submit: true,
    onClick: () => {
      if (!subjSel.value) {
        showToast(stTr('tt_subj_req'), 'warn');
        return false;
      }
      const patch = {
        day,
        periodId: period.id,
        subjectId: subjSel.value,
        room: roomInp.value.trim(),
        teacher: teacherInp.value.trim(),
        week: weekSel.value || 'all'
      };
      if (existing) store.patch('timetable', existing.id, patch);
      else store.add('timetable', patch);
      showToast(t('toast_saved'), 'ok');
      onSaved();
      return true;
    }
  });

  openDialog({
    title: `${dowName} · P${period.index || ''} (${period.start || ''}–${period.end || ''})`,
    body,
    size: 'sm',
    actions
  });
}

function openPeriodEditor(onSaved) {
  const store = getStore();
  const listEl = el('div', 'stack');

  const draw = () => {
    clear(listEl);
    const cur = store.all('periods').slice().sort((a, b) => (a.index || 0) - (b.index || 0));
    for (const p of cur) {
      const startInp = el('input', { type: 'time', className: 'input', value: p.start || '08:00' });
      const endInp = el('input', { type: 'time', className: 'input', value: p.end || '08:40' });
      startInp.addEventListener('change', () => store.patch('periods', p.id, { start: startInp.value }));
      endInp.addEventListener('change', () => store.patch('periods', p.id, { end: endInp.value }));
      const delBtn = cur.length > 1
        ? el('button', {
          type: 'button',
          className: 'btn btn--xs btn--danger',
          'aria-label': t('delete'),
          text: '✕',
          onClick: () => {
            store.remove('periods', p.id);
            draw();
          }
        })
        : null;
      listEl.appendChild(el('div', 'row',
        el('strong', { text: `P${p.index}` }),
        startInp,
        el('span', { text: '–' }),
        endInp,
        delBtn
      ));
    }
  };
  draw();

  openDialog({
    title: stTr('tt_periods'),
    body: el('div', 'stack', listEl, el('button', {
      type: 'button',
      className: 'btn btn--sm btn--soft',
      text: `+ ${isZh() ? '新增节次' : 'Add period'}`,
      onClick: () => {
        const curList = store.all('periods');
        const nextIdx = (curList.length ? Math.max(...curList.map((x) => x.index || 0)) : 0) + 1;
        store.add('periods', { index: nextIdx, label: `P${nextIdx}`, start: '16:00', end: '16:40' });
        draw();
      }
    })),
    size: 'sm',
    actions: [{ label: t('done'), kind: 'primary', onClick: () => onSaved() }]
  });
}

export function renderTimetableView() {
  const store = getStore();
  const u = getU();
  const today = u.today();
  let weekView = store.weekFor(today);
  if (weekView !== 'A' && weekView !== 'B') weekView = 'A';

  const root = el('div', 'stack');
  const rerender = () => {
    clear(root);
    const periods = store.all('periods').slice().sort((a, b) => (a.index || 0) - (b.index || 0));
    const daysCount = store.settings().showWeekends ? 7 : 5;
    const dowHeaders = (isZh() ? DOW_ZH : DOW_EN).slice(0, daysCount);
    const actualWeek = store.weekFor(today);

    const wkSeg = el('div', { className: 'seg', role: 'tablist' },
      el('button', {
        type: 'button',
        role: 'tab',
        'aria-selected': String(weekView === 'A'),
        className: `seg__btn${weekView === 'A' ? ' is-active' : ''}`,
        text: stTr('tt_week_a'),
        onClick: () => { weekView = 'A'; rerender(); }
      }),
      el('button', {
        type: 'button',
        role: 'tab',
        'aria-selected': String(weekView === 'B'),
        className: `seg__btn${weekView === 'B' ? ' is-active' : ''}`,
        text: stTr('tt_week_b'),
        onClick: () => { weekView = 'B'; rerender(); }
      })
    );

    const setActualBtn = actualWeek !== weekView
      ? el('button', {
        type: 'button',
        className: 'btn btn--xs btn--soft',
        text: stTr('tt_set_week'),
        onClick: () => {
          store.setRotationWeek(weekView, today);
          showToast(t('toast_saved'), 'ok');
          rerender();
        }
      })
      : null;

    const icsInp = el('input', {
      type: 'file',
      accept: '.ics,text/calendar',
      hidden: true,
      onChange: async () => {
        const f = icsInp.files?.[0];
        if (!f) return;
        const txt = await f.text();
        icsInp.value = '';
        const res = importIcsTransactional(store, txt);
        rerender();
        showToast(isZh() ? `已导入 ${res.added} 条 / 更新 ${res.updated} 条日程` : `ICS: ${res.added} added, ${res.updated} updated`, 'ok', {
          label: t('undo'),
          onClick: () => { res.undo(); rerender(); }
        });
      }
    });

    const toolbar = el('div', 'row row--between row--wrap',
      el('div', 'row row--wrap', wkSeg, setActualBtn),
      el('div', 'row row--wrap',
        icsInp,
        el('button', {
          type: 'button',
          className: 'btn btn--sm',
          'data-testid': 'tt-import-btn',
          onClick: async () => {
            await ensureStudyLoaded();
            const imp = getTimetableImport();
            if (imp?.open) imp.open(rerender);
          }
        }, icon('upload', 16), el('span', { text: stTr('tt_import') })),
        el('button', {
          type: 'button',
          className: 'btn btn--sm btn--soft',
          'data-testid': 'tt-export-ics-btn',
          text: isZh() ? '导出 .ics' : 'Export .ics',
          onClick: () => {
            u.download(`landscape-schedule-${today}.ics`, exportLandscapeIcs(store, u), 'text/calendar');
            showToast(t('toast_saved'), 'ok');
          }
        }),
        el('button', {
          type: 'button',
          className: 'btn btn--sm btn--soft',
          'data-testid': 'tt-import-ics-btn',
          text: isZh() ? '导入 .ics' : 'Import .ics',
          onClick: () => icsInp.click()
        }),
        el('button', {
          type: 'button',
          className: 'btn btn--sm btn--ghost',
          text: stTr('tt_periods'),
          onClick: () => openPeriodEditor(rerender)
        })
      )
    );

    // Master grid
    const headRow = el('tr', null,
      el('th', { text: '' }),
      ...dowHeaders.map((d) => el('th', { text: d }))
    );

    const bodyRows = periods.map((p) => {
      const cells = [];
      for (let d = 0; d < daysCount; d++) {
        const entry = findLesson(d, p.id, weekView);
        const sName = entry ? store.subjectName(entry.subjectId) : '';
        const sCol = entry?.subjectId ? store.subjectColor(entry.subjectId) : '';
        cells.push(el('td', null,
          el('button', {
            type: 'button',
            className: 'tt-cell',
            style: sCol ? { borderLeftWidth: '3px', borderLeftColor: sCol } : undefined,
            onClick: () => openCellDialog(d, p, weekView, rerender)
          },
          sName
            ? [
                el('div', { style: { fontWeight: '650', fontSize: '12.5px' }, text: sName }),
                entry.room ? el('div', { className: 'cmdk__meta', text: entry.room }) : null,
                entry.teacher ? el('div', { className: 'cmdk__meta', style: { fontSize: '10.5px' }, text: entry.teacher }) : null
              ]
            : el('div', { className: 'cmdk__meta', text: '+' }))
        ));
      }
      return el('tr', null,
        el('th', null,
          el('div', { style: { fontWeight: '700', fontSize: '12px' }, text: `P${p.index}` }),
          el('div', { className: 'mono cmdk__meta', style: { fontSize: '10.5px' }, text: p.start || '' })
        ),
        ...cells
      );
    });

    root.appendChild(toolbar);
    const gridCard = el('div', 'card card--pad tt-grid-wrap',
      el('table', 'tt-table', el('thead', null, headRow), el('tbody', null, ...bodyRows))
    );
    mountNpcPerchLazy(gridCard, {
      character: 'milo',
      slot: 'timetable',
      withValleyState: true,
      withMiloScarf: true
    });
    root.appendChild(gridCard);
  };

  rerender();
  return root;
}
