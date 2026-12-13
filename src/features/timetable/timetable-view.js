/**
 * @fileoverview Clean V10 Timetable view — Today timeline + Mon–Fri A/B grid +
 * Period editor + lazy OCR/PDF import.
 */
import { clear, el } from '../../ui/dom.js';
import { icon } from '../../ui/icons.js';
import { isZh, t } from '../../core/i18n.js';
import { getStore, getSync, getTimetableImport, getU } from '../../core/env.js';
import { ensureStudyLoaded } from '../../core/loader.js';
import { openDialog } from '../../ui/dialog.js';
import { showToast } from '../../ui/toast.js';
import { mountNpcPerchLazy } from '../../ui/ambient-bridge.js';
import { exportLandscapeIcs, importIcsTransactional } from '../../ics/ics.ts';
import { st as stTr } from '../study/study-i18n.js';

const DOW_EN = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const DOW_ZH = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];
const SUBJECT_COLOR_PRESETS = [
  '#ef4444', '#f97316', '#f59e0b', '#eab308', '#22c55e', '#14b8a6',
  '#06b6d4', '#3b82f6', '#6366f1', '#a855f7', '#ec4899', '#64748b'
];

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

  let pendingColor = subjSel.value ? store.subjectColor(subjSel.value) : SUBJECT_COLOR_PRESETS[7];
  const colorInp = el('input', {
    type: 'color',
    'data-testid': 'tt-cell-color-input',
    value: /^#[0-9a-f]{6}$/i.test(pendingColor) ? pendingColor : '#3b82f6',
    style: { width: '34px', height: '26px', padding: '1px', border: '1px solid var(--border)', background: 'transparent', cursor: 'pointer' }
  });
  const colorHexLabel = el('span', { className: 'mono cmdk__meta', text: colorInp.value });
  const applyPreviewColor = (hex) => {
    pendingColor = hex;
    if (/^#[0-9a-f]{6}$/i.test(hex)) colorInp.value = hex;
    colorHexLabel.textContent = hex;
  };
  colorInp.addEventListener('input', () => applyPreviewColor(colorInp.value));
  subjSel.addEventListener('change', () => {
    if (subjSel.value) applyPreviewColor(store.subjectColor(subjSel.value));
  });
  const swatches = el('div', 'row row--wrap',
    colorInp,
    colorHexLabel,
    ...SUBJECT_COLOR_PRESETS.slice(0, 8).map((hex) => el('button', {
      type: 'button',
      'aria-label': hex,
      style: { width: '16px', height: '16px', padding: '0', border: '1px solid var(--px-drop,#000)', background: hex, cursor: 'pointer' },
      onClick: () => applyPreviewColor(hex)
    }))
  );

  const body = el('div', 'formgrid',
    el('label', 'field field--wide', el('span', { className: 'field__label', text: t('subject_label') }), subjSel),
    el('div', 'field field--wide', el('span', { className: 'field__label', text: isZh() ? '科目颜色' : 'Subject Color' }), swatches),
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
      if (subjSel.value && pendingColor) {
        store.patch('subjects', subjSel.value, { color: pendingColor });
      }
      if (existing) store.patch('timetable', existing.id, patch);
      else store.add('timetable', patch);
      getSync()?.now?.();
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

function openSubjectColorsDialog(onSaved) {
  const store = getStore();
  const zh = isZh();
  const listEl = el('div', 'stack');

  const draw = () => {
    clear(listEl);
    const subjects = store.activeSubjects();
    if (!subjects.length) {
      listEl.appendChild(el('p', { className: 'cmdk__meta', text: zh ? '暂无科目，请先在设置中新增科目。' : 'No active subjects yet.' }));
      return;
    }
    for (const s of subjects) {
      const curCol = store.subjectColor(s.id) || '#3b82f6';
      const setColor = (hex) => {
        store.patch('subjects', s.id, { color: hex });
        getSync()?.now?.();
        draw();
        onSaved?.();
      };
      const pick = el('input', {
        type: 'color',
        'data-testid': 'tt-subject-color-input',
        'data-subject-id': s.id,
        value: /^#[0-9a-f]{6}$/i.test(curCol) ? curCol : '#3b82f6',
        'aria-label': `${store.subjectName(s.id)} color`,
        style: { width: '30px', height: '24px', padding: '1px', border: '1px solid var(--border)', background: 'transparent', cursor: 'pointer' }
      });
      pick.addEventListener('change', () => setColor(pick.value));

      listEl.appendChild(el('div', {
        className: 'kv-row',
        'data-testid': 'tt-color-row',
        style: { flexDirection: 'column', alignItems: 'stretch', gap: '6px' }
      },
      el('div', {
        className: 'row row--between',
        'data-testid': 'tt-color-row-head',
        style: { width: '100%', minWidth: 0, gap: '8px' }
      },
      el('div', { className: 'row', style: { minWidth: 0, gap: '6px' } },
        el('span', { className: 'taskrow__dot', style: { background: curCol, flexShrink: '0' } }),
        el('strong', { text: store.subjectName(s.id), style: { overflowWrap: 'anywhere' } })
      ),
      el('span', { className: 'mono cmdk__meta', text: curCol, style: { flexShrink: '0' } })
      ),
      el('div', {
        className: 'row row--wrap',
        'data-testid': 'tt-color-row-swatches',
        style: { width: '100%', gap: '6px' }
      },
      ...SUBJECT_COLOR_PRESETS.map((hex) => el('button', {
        type: 'button',
        'data-testid': 'tt-color-swatch',
        'data-subject-id': s.id,
        'data-color': hex,
        'aria-label': `${store.subjectName(s.id)} ${hex}`,
        style: {
          width: '16px',
          height: '16px',
          padding: '0',
          border: curCol.toLowerCase() === hex ? '2px solid var(--text)' : '1px solid var(--px-drop,#000)',
          background: hex,
          cursor: 'pointer'
        },
        onClick: () => setColor(hex)
      })),
      pick
      )));
    }
  };
  draw();

  openDialog({
    title: zh ? '自定义课程表科目颜色' : 'Customize Timetable Subject Colors',
    body: listEl,
    size: 'md',
    actions: [{ label: t('done'), kind: 'primary', onClick: () => onSaved?.() }]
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
          className: 'btn btn--sm btn--soft',
          'data-testid': 'tt-colors-btn',
          text: isZh() ? '科目颜色' : 'Subject Colors',
          onClick: () => openSubjectColorsDialog(rerender)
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
            style: sCol ? {
              borderLeftWidth: '4px',
              borderLeftColor: sCol,
              backgroundColor: `color-mix(in srgb, ${sCol} 16%, transparent)`
            } : undefined,
            onClick: () => openCellDialog(d, p, weekView, rerender)
          },
          sName
            ? [
                el('div', 'row',
                  sCol ? el('span', { className: 'taskrow__dot', style: { background: sCol } }) : null,
                  el('span', { style: { fontWeight: '650', fontSize: '12.5px' }, text: sName })
                ),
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
