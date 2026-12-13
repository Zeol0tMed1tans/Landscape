/**
 * @fileoverview Unified Tasks Workspace — List (with inline Quick-Capture),
 * 14-Day Workload Forecast, and Eisenhower Q1–Q4 Priority Matrix.
 */
import { clear, el, patchKeyedList } from '../../ui/dom.js';
import { icon } from '../../ui/icons.js';
import { isZh, t } from '../../core/i18n.js';
import { st } from '../study/study-i18n.js';
import { getStore, getU } from '../../core/env.js';
import { getChunk } from '../../core/chunks.js';
import { ensureStudyLoaded } from '../../core/loader.js';
import { getUnifiedTasks } from '../../core/tasks.js';
import { renderQuickCapture, renderTaskRow } from './task-ui.js';
import { mountNpcPerchLazy, mountSeasonalTraceLazy } from '../../ui/ambient-bridge.js';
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
  const infoStrip = el('div', { className: 'mac-infobar mono', 'data-testid': 'tasks-info-strip' });
  const modeSlot = el('div', 'stack');

  const taskSig = (tk) => `${tk.kind}|${tk.done ? 1 : 0}|${tk.title}|${tk.dueDate || ''}|${tk.subjectId || ''}|${tk.raw?.category || ''}|${tk.priority || ''}|${tk.estMinutes || 0}|${Array.isArray(tk.raw?.attachments) ? tk.raw.attachments.map((a) => a.id).join(',') : ''}`;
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

    const totalMins = all.reduce((s, tk) => s + (Number(tk.estMinutes) || 0), 0);
    const hrs = Math.floor(totalMins / 60);
    const mins = totalMins % 60;
    const estTxt = hrs > 0 ? `${hrs}h ${mins}m` : `${mins}m`;
    const urgentCount = all.filter((tk) => tk.dueDate && tk.dueDate <= today).length;
    infoStrip.textContent = isZh()
      ? `${all.length} 项 · 预计 ${estTxt}${urgentCount ? ` · ${urgentCount} 项今日/逾期` : ''}`
      : `${all.length} item${all.length === 1 ? '' : 's'} · ${estTxt} est${urgentCount ? ` · ${urgentCount} due today/overdue` : ''}`;

    if (!all.length) {
      patchKeyedList(listWrap, [], (tk) => tk.id, () => el('div'));
      clear(listSlot);
      const emp = el('div', 'empty', icon('check', 24), el('span', { text: t('task_empty') }));
      mountSeasonalTraceLazy(emp);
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
    if (viewState.tab === 'forecast' || viewState.tab === 'matrix') {
      const study = getChunk('study');
      const fn = viewState.tab === 'forecast' ? study?.renderForecastPane : study?.renderMatrixPane;
      if (fn) {
        modeSlot.appendChild(fn(viewState));
      } else {
        modeSlot.appendChild(el('div', 'card card--pad', el('span', { className: 'cmdk__meta', text: isZh() ? '正在加载…' : 'Loading…' })));
        ensureStudyLoaded().then((ok) => { if (ok) drawMode(); });
      }
      return;
    }

    const filterBtns = el('div', 'chips chips--scroll',
      ...[['open', st('task_open')], ['soon', st('task_soon')], ['exams', st('task_exams')], ['done', st('task_done')]].map(([id, label]) => el('button', {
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
      el('option', { value: '', text: st('task_all_subj') }),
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
    modeSlot.appendChild(infoStrip);
    modeSlot.appendChild(listSlot);
    drawList();
  };

  const tabBar = el('div', { className: 'seg', role: 'tablist' }, ...[
    ['list', st('task_tab_list')],
    ['forecast', st('task_tab_forecast')],
    ['matrix', st('task_tab_matrix')]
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
  mountNpcPerchLazy(qcCard, { character: 'pip', slot: 'tasks', withValleyState: true });
  root.appendChild(qcCard);
  root.appendChild(el('div', 'row row--between', tabBar));
  root.appendChild(modeSlot);
  drawMode();
  return root;
}
