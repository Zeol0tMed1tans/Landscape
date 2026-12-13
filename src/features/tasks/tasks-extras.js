/**
 * @fileoverview Lazy Tasks Extras — 14-Day Workload Forecast & Eisenhower Q1-Q4 Matrix (`tasks-extras.js`).
 * Bundled in `dist/study.js` so `dist/core.js` stays ultra-lean.
 */
import { clear, el } from '../../ui/dom.js';
import { icon } from '../../ui/icons.js';
import { isZh, t } from '../../core/i18n.js';
import { st } from '../study/study-i18n.js';
import { getStore, getU } from '../../core/env.js';
import { normalizePriority } from '../../core/parser.js';
import { getUnifiedTasks } from '../../core/tasks.js';
import { openTaskEditor } from './task-editor.js';

export function renderForecastPane(viewState) {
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
      el('div', { className: 'seg', role: 'tablist' }, ...[['due', st('forecast_due')], ['spread', st('forecast_spread')]].map(([mode, lbl]) => el('button', {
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
        el('span', { className: 'chip', text: `${st('forecast_busiest')}: ${u.formatDateShort(busiest.key, isZh() ? 'zh' : 'en')} (${busiest.mins}m)` })
      ),
      ...(selDay.entries.length
        ? selDay.entries.map((e) => el('div', 'kv-row', el('span', { text: e.title }), el('span', { className: 'mono', text: `${e.slice}m` })))
        : [el('div', { className: 'cmdk__meta', text: t('task_empty') })])
    );

    const horizonDays = Number(store.settings()?.foresightHorizonDays) || 14;
    const hEnd = u.addDays(today, horizonDays);
    const hBurdens = open.filter((tk) => tk.dueDate && tk.dueDate <= hEnd).length;
    const hStrip = el('div', {
      className: 'card card--quiet card--pad row row--between',
      'data-testid': 'long-horizon-foresight-strip'
    },
    el('strong', { text: isZh() ? `${horizonDays} 日远期视窗` : `${horizonDays}d Long-Horizon Window` }),
    el('span', { className: 'cmdk__meta', text: isZh() ? `视窗内负重：${hBurdens} 项` : `Projected burdens in horizon: ${hBurdens}` }));

    out.appendChild(hStrip);
    out.appendChild(el('div', 'card card--quiet',
      el('div', 'card__head', el('div', 'card__title', icon('chart', 16), el('span', { text: st('task_tab_forecast') }))),
      el('div', 'card__body', toolbar, bars, inspector)
    ));
  };

  draw();
  return out;
}

export function renderMatrixPane() {
  const store = getStore();
  const root = el('div', 'matrix-grid');

  const quads = [
    { id: 'q1', tag: 'Q1', pri: 'ui', title: st('matrix_q1') },
    { id: 'q2', tag: 'Q2', pri: 'i', title: st('matrix_q2') },
    { id: 'q3', tag: 'Q3', pri: 'u', title: st('matrix_q3') },
    { id: 'q4', tag: 'Q4', pri: 'normal', title: st('matrix_q4') }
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
