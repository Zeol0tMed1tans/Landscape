/**
 * @fileoverview Unified Tasks Workspace — List (with inline Quick-Capture),
 * 14-Day Workload Forecast, and Eisenhower Q1–Q4 Priority Matrix.
 */
import { clear, el, patchKeyedList } from '../../ui/dom.js';
import { icon } from '../../ui/icons.js';
import { isZh, t } from '../../core/i18n.js';
import { getStore, getU } from '../../core/env.js';
import { normalizePriority } from '../../core/parser.js';
import { getUnifiedTasks } from '../../core/tasks.js';
import { renderQuickCapture, renderTaskRow, openTaskEditor } from './task-ui.js';
import { mountNpcPerch, mountSeasonalTrace } from '../../ui/npc-perch.js';
import { computeValleyState } from '../../core/valley-state.js';
import { flyCapsuleToTarget } from '../../ui/tag-drag.js';

const viewState = {
  tab: 'list',
  status: 'open',
  subject: '',
  search: '',
  wfCap: 90,
  wfMode: 'due',
  selectedDay: ''
};

export function resetTasksViewState() {
  viewState.tab = 'list';
  viewState.status = 'open';
  viewState.subject = '';
  viewState.search = '';
  viewState.wfCap = 90;
  viewState.wfMode = 'due';
  viewState.selectedDay = '';
}

function renderForecastPane() {
  const store = getStore();
  const u = getU();
  const today = u.today();
  const out = el('div', 'stack');

  const draw = () => {
    clear(out);
    const days = [];
    const byKey = {};
    for (let i = 0; i < 14; i++) {
      const k = u.addDays(today, i);
      const d = { key: k, idx: i, mins: 0, entries: [] };
      days.push(d);
      byKey[k] = d;
    }

    const open = getUnifiedTasks({ includeDone: false }, { store });
    for (const task of open) {
      if (!task.dueDate || !byKey[task.dueDate]) continue;
      const target = byKey[task.dueDate];
      const dur = Number(task.estMinutes) || 25;
      if (viewState.wfMode === 'spread' && target.idx > 0 && task.kind === 'homework') {
        const span = target.idx + 1;
        const per = Math.floor(dur / span);
        const rem = dur - per * span;
        for (let j = 0; j < span; j++) {
          const slice = per + (j < rem ? 1 : 0);
          if (slice <= 0) continue;
          days[j].mins += slice;
          days[j].entries.push({ ...task, slice });
        }
      } else {
        target.mins += dur;
        target.entries.push({ ...task, slice: dur });
      }
    }

    const maxBar = Math.max(viewState.wfCap, ...days.map((d) => d.mins), 60);
    const busiest = days.reduce((best, d) => (d.mins > best.mins ? d : best), days[0]);
    if (!viewState.selectedDay || !byKey[viewState.selectedDay]) viewState.selectedDay = busiest.key;

    const toolbar = el('div', 'row row--between row--wrap',
      el('div', { className: 'seg', role: 'tablist' }, ...[60, 90, 120, 180].map((m) => el('button', {
        type: 'button',
        role: 'tab',
        'aria-selected': String(viewState.wfCap === m),
        className: `seg__btn${viewState.wfCap === m ? ' is-active' : ''}`,
        text: m >= 60 && m % 60 === 0 ? `${m / 60}h` : `${m}m`,
        onClick: () => { viewState.wfCap = m; draw(); }
      }))),
      el('div', { className: 'seg', role: 'tablist' }, ...[['due', t('forecast_due')], ['spread', t('forecast_spread')]].map(([mode, lbl]) => el('button', {
        type: 'button',
        role: 'tab',
        'aria-selected': String(viewState.wfMode === mode),
        className: `seg__btn${viewState.wfMode === mode ? ' is-active' : ''}`,
        text: lbl,
        onClick: () => { viewState.wfMode = mode; draw(); }
      })))
    );

    const bars = el('div', 'forecast-bars', ...days.map((d) => {
      const h = Math.max(4, Math.round((d.mins / maxBar) * 100));
      const over = d.mins > viewState.wfCap;
      return el('button', {
        type: 'button',
        className: 'forecast-col',
        onClick: () => { viewState.selectedDay = d.key; draw(); }
      },
      el('span', { className: 'mono cmdk__meta', text: d.mins ? `${d.mins}m` : '' }),
      el('div', 'forecast-track', el('div', { className: `forecast-fill${over ? ' is-over' : ''}`, style: { height: `${h}%` } })),
      el('span', { className: 'cmdk__meta', text: u.formatDateShort(d.key, isZh() ? 'zh' : 'en') }));
    }));

    const selDay = byKey[viewState.selectedDay] || days[0];
    const inspector = el('div', 'stack',
      el('div', 'row row--between',
        el('strong', { text: `${u.formatDateLong(selDay.key, isZh() ? 'zh' : 'en')} (${selDay.mins}m)` }),
        el('span', { className: 'chip', text: `${t('forecast_busiest')}: ${u.formatDateShort(busiest.key, isZh() ? 'zh' : 'en')} (${busiest.mins}m)` })
      ),
      ...(selDay.entries.length
        ? selDay.entries.map((e) => el('div', 'kv-row', el('span', { text: e.title }), el('span', { className: 'mono', text: `${e.slice}m` })))
        : [el('div', { className: 'cmdk__meta', text: t('task_empty') })])
    );

    out.appendChild(el('div', 'card',
      el('div', 'card__head', el('div', 'card__title', icon('chart', 17), el('span', { text: t('task_tab_forecast') }))),
      el('div', 'card__body', toolbar, bars, inspector)
    ));
  };

  draw();
  return out;
}

function renderMatrixPane() {
  const store = getStore();
  const root = el('div', 'matrix-grid');

  const quads = [
    { id: 'q1', tag: 'Q1', pri: 'ui', title: t('matrix_q1') },
    { id: 'q2', tag: 'Q2', pri: 'i', title: t('matrix_q2') },
    { id: 'q3', tag: 'Q3', pri: 'u', title: t('matrix_q3') },
    { id: 'q4', tag: 'Q4', pri: 'normal', title: t('matrix_q4') }
  ];

  const draw = () => {
    clear(root);
    const open = getUnifiedTasks({ includeDone: false }, { store });

    for (const q of quads) {
      const items = open.filter((task) => {
        if (q.id === 'q4') return task.hwPriority === 'normal' || task.hwPriority === 'low';
        return task.hwPriority === q.pri;
      });

      const qBox = el('div', 'quad',
        el('div', 'row row--between',
          el('strong', { text: q.title }),
          el('span', { className: 'chip', text: String(items.length) })
        ),
        ...(items.length ? items.map((task) => el('div', 'quad__item',
          el('button', {
            type: 'button',
            className: 'truncate',
            text: task.title,
            onClick: () => openTaskEditor(task, draw)
          }),
          el('div', 'row', ...quads.map((dest) => el('button', {
            type: 'button',
            className: `btn btn--xs${dest.id === q.id ? ' btn--soft' : ' btn--ghost'}`,
            disabled: dest.id === q.id,
            text: dest.tag,
            onClick: () => {
              const col = task.kind === 'todo' ? 'todos' : 'homework';
              store.patch(col, task.id, { priority: normalizePriority(dest.pri, task.kind) });
              draw();
            }
          })))
        )) : [el('span', { className: 'cmdk__meta', text: t('task_empty') })])
      );
      root.appendChild(qBox);
    }
  };

  draw();
  return root;
}

/**
 * Render Unified Tasks Workspace view.
 * @param {{ sub?: string }} ctx
 */
export function renderTasksView(ctx = {}) {
  if (ctx.sub === 'forecast' || ctx.sub === 'matrix' || ctx.sub === 'list') {
    viewState.tab = ctx.sub;
  } else if (ctx.sub === 'done') {
    viewState.tab = 'list';
    viewState.status = 'done';
  }

  const store = getStore();
  const u = getU();
  const root = el('div', 'stack');
  const listSlot = el('div', { className: 'card', 'data-testid': 'tasks-list-slot' });
  const modeSlot = el('div', 'stack');

  const taskSig = (tk) => `${tk.kind}|${tk.done ? 1 : 0}|${tk.title}|${tk.dueDate || ''}|${tk.subjectId || ''}|${tk.priority || ''}|${tk.estMinutes || 0}`;
  const listWrap = el('div', 'tasklist');

  const drawList = () => {
    const today = u.today();
    const soonMax = u.addDays(today, 3);
    const includeDone = viewState.status === 'done';
    const all = getUnifiedTasks({ includeDone }, { store }).filter((task) => {
      if (viewState.status === 'done') return task.done;
      if (task.done) return false;
      if (viewState.status === 'soon' && (!task.dueDate || task.dueDate > soonMax)) return false;
      if (viewState.status === 'exams' && task.raw?.category !== 'exam' && task.raw?.category !== 'test') return false;
      if (viewState.subject && task.subjectId !== viewState.subject) return false;
      if (viewState.search.trim()) {
        const hay = `${task.title} ${store.subjectName(task.subjectId)}`.toLowerCase();
        if (!hay.includes(viewState.search.trim().toLowerCase())) return false;
      }
      return true;
    });

    if (!all.length) {
      patchKeyedList(listWrap, [], (tk) => tk.id, () => el('div'));
      clear(listSlot);
      const emp = el('div', 'empty', icon('check', 24), el('span', { text: t('task_empty') }));
      mountSeasonalTrace(emp);
      listSlot.appendChild(emp);
      return;
    }

    if (listWrap.parentNode !== listSlot) {
      clear(listSlot);
      listSlot.appendChild(listWrap);
    }
    patchKeyedList(
      listWrap,
      all,
      (tk) => `${tk.kind}:${tk.id}`,
      (tk) => {
        const row = renderTaskRow(tk, { onMutate: drawList });
        row.setAttribute('data-sig', taskSig(tk));
        return row;
      },
      (existingRow, tk) => {
        const nextSig = taskSig(tk);
        if (existingRow.getAttribute?.('data-sig') === nextSig) return existingRow;
        const fresh = renderTaskRow(tk, { onMutate: drawList });
        fresh.setAttribute('data-sig', nextSig);
        return fresh;
      }
    );
  };

  const drawMode = () => {
    clear(modeSlot);
    if (viewState.tab === 'forecast') {
      modeSlot.appendChild(renderForecastPane());
      return;
    }
    if (viewState.tab === 'matrix') {
      modeSlot.appendChild(renderMatrixPane());
      return;
    }

    const filterBtns = el('div', 'chips chips--scroll',
      ...[['open', t('task_open')], ['soon', t('task_soon')], ['exams', t('task_exams')], ['done', t('task_done')]].map(([id, label]) => el('button', {
        type: 'button',
        className: `chip${viewState.status === id ? ' is-active' : ''}`,
        text: label,
        onClick: () => {
          viewState.status = id;
          drawMode();
        }
      }))
    );

    const subjSel = el('select', 'select',
      el('option', { value: '', text: t('task_all_subj') }),
      ...store.activeSubjects().map((s) => el('option', { value: s.id, text: store.subjectName(s.id) }))
    );
    subjSel.value = viewState.subject;
    subjSel.style.maxWidth = '180px';
    subjSel.addEventListener('change', () => { viewState.subject = subjSel.value; drawList(); });

    const searchInp = el('input', {
      type: 'search',
      className: 'input',
      value: viewState.search,
      placeholder: t('search'),
      'aria-label': t('search')
    });
    searchInp.style.maxWidth = '200px';
    searchInp.addEventListener('input', () => { viewState.search = searchInp.value; drawList(); });

    modeSlot.appendChild(el('div', 'row row--between row--wrap', filterBtns, el('div', 'row', subjSel, searchInp)));
    modeSlot.appendChild(listSlot);
    drawList();
  };

  const tabBar = el('div', { className: 'seg', role: 'tablist' }, ...[
    ['list', t('task_tab_list')],
    ['forecast', t('task_tab_forecast')],
    ['matrix', t('task_tab_matrix')]
  ].map(([id, label]) => el('button', {
    type: 'button',
    role: 'tab',
    'aria-selected': String(viewState.tab === id),
    className: `seg__btn${viewState.tab === id ? ' is-active' : ''}`,
    text: label,
    onClick: () => {
      viewState.tab = id;
      Array.from(tabBar.children).forEach((b, idx) => {
        const active = ['list', 'forecast', 'matrix'][idx] === id;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-selected', String(active));
      });
      drawMode();
    }
  })));

  const qcCard = renderQuickCapture({
    onCreated: (added, flyMeta) => {
      if (viewState.tab === 'list') drawList();
      else drawMode();
      if (flyMeta?.taskKey && flyMeta?.srcRect) {
        const destEl = root.querySelector(`[data-task-key="${flyMeta.taskKey}"]`);
        if (destEl) flyCapsuleToTarget(flyMeta.srcRect, destEl, flyMeta.summary || added?.title || '');
      }
    }
  });
  mountNpcPerch(qcCard, { character: 'pip', slot: 'tasks', state: computeValleyState(store) });
  root.appendChild(qcCard);
  root.appendChild(el('div', 'row row--between', tabBar));
  root.appendChild(modeSlot);
  drawMode();
  return root;
}
