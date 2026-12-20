/**
 * @fileoverview Vanir Dark Liquid Glass Tasks Workspace:
 * Top 4-tab capsule modebar (Homework | To-Do | Files | Finished),
 * action bridge pills (+ Quick add | Plan Tonight | Forecast | Notion Table | Priority Matrix),
 * 1x4 glass KPI tiles + sticky Progress Ring card, inline composer with date/priority/subject dot-pills,
 * 4-way filter card + List | Notion Table | Board switcher + Include Homework toggle.
 */
import { clear, el, patchKeyedList } from '../../ui/dom.js';
import { icon } from '../../ui/icons.js';
import { isZh, t } from '../../core/i18n.js';
import { getStore, getU } from '../../core/env.js';
import { getChunk } from '../../core/chunks.js';
import { ensureStudyLoaded } from '../../core/loader.js';
import { parseQuickLine } from '../../core/parser.js';
import { createTaskFromParsed, getUnifiedTasks } from '../../core/tasks.js';
import { getTaskWorkflowStatus } from './task-workflow.js';
import { openTaskEditor, renderTaskRow } from './task-ui.js';
import { renderTasksCorrectionDesk, renderTasksFilesPane, renderTasksKanbanBoard, renderTasksNotionTable } from './tasks-extras.js';
import { showToast } from '../../ui/toast.js';
import { playUiTick } from '../../core/audio.js';
import { recordFeatureInteraction, renderContextualTipBanner } from '../../ui/contextual-tips.js';
import { openHolidaysManagerModal } from '../../ui/holidays-modal.js';

const viewState = {
  tab: 'homework', // 'homework' | 'todo' | 'files' | 'done' | 'forecast' | 'matrix'
  filter: 'open',  // 'open' | 'in_progress' | 'correction' | 'today' | 'priority' | 'done'
  viewMode: 'board', // 'list' | 'board' | 'correction' | 'table'
  includeHw: true,
  subject: '',
  search: '',
  compDate: 'today', // 'today' | 'tomorrow' | 'none'
  compPri: 'normal', // 'low' | 'normal' | 'high'
  compSubj: '',
  compOpen: false,
  wfCap: 90,
  wfMode: 'due',
  selectedDay: ''
};

export function resetTasksViewState() {
  viewState.tab = 'homework';
  viewState.filter = 'open';
  viewState.viewMode = 'board';
  viewState.includeHw = true;
  viewState.subject = '';
  viewState.search = '';
  viewState.compDate = 'today';
  viewState.compPri = 'normal';
  viewState.compSubj = '';
  viewState.compOpen = false;
  viewState.wfCap = 90;
  viewState.wfMode = 'due';
  viewState.selectedDay = '';
}

let _ringMaskUid = 0;

function makeProgressRingSvg(pct) {
  const r = 27;
  const circ = 2 * Math.PI * r;
  const clamped = Math.max(0, Math.min(100, Number(pct) || 0));
  const offset = circ * (1 - clamped / 100);
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 64 64');
  svg.setAttribute('class', 'tasks-ring__svg');
  svg.setAttribute('aria-hidden', 'true');

  const track = document.createElementNS(NS, 'circle');
  track.setAttribute('cx', '32');
  track.setAttribute('cy', '32');
  track.setAttribute('r', String(r));
  track.setAttribute('class', 'tasks-ring__track');
  svg.appendChild(track);

  const arc = document.createElementNS(NS, 'circle');
  arc.setAttribute('cx', '32');
  arc.setAttribute('cy', '32');
  arc.setAttribute('r', String(r));
  arc.setAttribute('class', 'tasks-ring__arc');
  arc.setAttribute('stroke-dasharray', `${circ.toFixed(2)}`);
  arc.setAttribute('stroke-dashoffset', `${offset.toFixed(2)}`);
  if (clamped <= 0) arc.setAttribute('stroke-opacity', '0');
  svg.appendChild(arc);

  if (clamped > 0) {
    const maskId = `vr-ring-${++_ringMaskUid}`;
    const defs = document.createElementNS(NS, 'defs');
    const mask = document.createElementNS(NS, 'mask');
    mask.setAttribute('id', maskId);
    const maskArc = document.createElementNS(NS, 'circle');
    maskArc.setAttribute('cx', '32');
    maskArc.setAttribute('cy', '32');
    maskArc.setAttribute('r', String(r));
    maskArc.setAttribute('fill', 'none');
    maskArc.setAttribute('stroke', '#ffffff');
    maskArc.setAttribute('stroke-width', '6.5');
    maskArc.setAttribute('stroke-linecap', 'round');
    maskArc.setAttribute('stroke-dasharray', `${circ.toFixed(2)}`);
    maskArc.setAttribute('stroke-dashoffset', `${offset.toFixed(2)}`);
    mask.appendChild(maskArc);
    defs.appendChild(mask);
    svg.appendChild(defs);

    const comet = document.createElementNS(NS, 'circle');
    comet.setAttribute('cx', '32');
    comet.setAttribute('cy', '32');
    comet.setAttribute('r', String(r));
    comet.setAttribute('class', 'tasks-ring__comet');
    comet.setAttribute('mask', `url(#${maskId})`);
    svg.appendChild(comet);
  }

  return svg;
}

function countVaultFiles(store) {
  let n = 0;
  for (const col of ['homework', 'todos', 'folio_note']) {
    for (const r of store.all(col)) {
      if (!r || r._del || !Array.isArray(r.attachments)) continue;
      n += r.attachments.length;
    }
  }
  return n;
}

/**
 * Render Unified Tasks Workspace in Vanir Dark Liquid Glass UI.
 * @param {{ sub?: string, navigate?: (h: string) => void }} ctx
 */
export function renderTasksView(ctx = {}) {
  if (ctx.sub === 'forecast' || ctx.sub === 'matrix' || ctx.sub === 'todo' || ctx.sub === 'files') {
    viewState.tab = ctx.sub;
    if (viewState.tab === 'todo' && viewState.filter === 'done') viewState.filter = 'open';
    if (viewState.tab === 'todo' && viewState.viewMode === 'correction') viewState.viewMode = 'list';
  } else if (ctx.sub === 'correction') {
    viewState.tab = 'homework';
    viewState.viewMode = 'correction';
  } else if (ctx.sub === 'board') {
    viewState.tab = 'homework';
    viewState.viewMode = 'board';
  } else if (ctx.sub === 'list' || ctx.sub === 'homework') {
    viewState.tab = 'homework';
    if (viewState.filter === 'done') viewState.filter = 'open';
  } else if (ctx.sub === 'done') {
    viewState.tab = 'done';
    viewState.filter = 'done';
  }

  const store = getStore();
  const u = getU();
  const zh = isZh();

  const root = el('div', { className: 'stack tasks-root', 'data-testid': 'tasks-root' });
  const workspace = el('div', 'tasks-workspace');
  const mainCol = el('div', 'tasks-maincol');
  const listSlot = el('div', { className: 'tasks-data-slot', 'data-testid': 'tasks-list-slot' });
  const kpiRow = el('div', { className: 'tasks-kpis', 'data-testid': 'tasks-kpi-grid' });
  const ringCard = el('div', { className: 'tasks-ring-card', 'data-testid': 'tasks-progress-card' });
  const composerSlot = el('div');
  const filterSlot = el('div');
  const listWrap = el('div', 'tasklist');

  let composerInputRef = null;

  const taskSig = (tk) => `${tk.kind}|${tk.done ? 1 : 0}|${tk.raw?.status || ''}|${tk.raw?.inProgress ? 1 : 0}|${tk.title}|${tk.dueDate || ''}|${tk.subjectId || ''}|${tk.raw?.category || ''}|${tk.priority || ''}|${tk.estMinutes || 0}|${Array.isArray(tk.raw?.attachments) ? tk.raw.attachments.map((a) => a.id).join(',') : ''}`;

  const getModeTasks = () => {
    const all = getUnifiedTasks({ includeDone: true }, { store });
    const hwAll = all.filter((tk) => tk.kind === 'homework');
    const tdAll = all.filter((tk) => tk.kind === 'todo');
    const scopeAll = viewState.tab === 'todo'
      ? (viewState.includeHw ? all : tdAll)
      : (viewState.tab === 'homework' ? hwAll : all);
    return { all, hwAll, tdAll, scopeAll };
  };

  const tabBar = el('div', { className: 'seg seg--fill tasks-tabbar', role: 'tablist', 'data-testid': 'tasks-tabbar' });
  const bridgeBar = el('div', { className: 'menu__list', 'data-testid': 'tasks-bridges' });
  const moreMenu = el('details', { className: 'menu tasks-more' },
    el('summary', {
      className: 'btn btn--sm btn--ghost',
      'data-testid': 'tasks-more-btn',
      'aria-label': zh ? '更多视图' : 'More views',
      title: zh ? '更多' : 'More'
    }, icon('more', 16)),
    bridgeBar
  );
  moreMenu.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && moreMenu.open) {
      e.preventDefault();
      moreMenu.open = false;
      moreMenu.querySelector?.('summary')?.focus?.();
    }
  });
  moreMenu.addEventListener('focusout', (e) => {
    if (moreMenu.open && e.relatedTarget && !moreMenu.contains?.(e.relatedTarget)) {
      moreMenu.open = false;
    }
  });

  const drawHeaderBars = () => {
    const { all, hwAll } = getModeTasks();
    const openHw = hwAll.filter((tk) => !tk.done).length;
    const openTd = all.filter((tk) => tk.kind === 'todo' && !tk.done).length;
    const doneAll = all.filter((tk) => tk.done).length;
    const fileCnt = countVaultFiles(store);

    clear(tabBar);
    const tabs = [
      ['homework', 'tasks-tab-list', zh ? '作业' : 'Homework', openHw],
      ['todo', 'tasks-tab-todo', zh ? '待办' : 'To-Do', openTd > 0 ? openTd : null],
      ['files', 'tasks-tab-files', zh ? '文件' : 'Files', fileCnt > 0 ? fileCnt : null],
      ['done', 'tasks-tab-done', zh ? '已完成' : 'Finished', doneAll]
    ];
    for (const [id, tid, label, cnt] of tabs) {
      const active = viewState.tab === id;
      tabBar.appendChild(el('button', {
        type: 'button',
        role: 'tab',
        'data-testid': tid,
        'aria-selected': String(active),
        className: `seg__btn${active ? ' is-active' : ''}`,
        onClick: () => {
          viewState.tab = id;
          if (id === 'done') viewState.filter = 'done';
          else if (viewState.filter === 'done') viewState.filter = 'open';
          playUiTick();
          drawAll();
        }
      },
      el('span', { text: label }),
      cnt !== null ? el('span', { className: 'tasks-tab-count', text: String(cnt) }) : null));
    }

    clear(bridgeBar);
    const mkBridge = (tid, ic, label, active, onClick) => el('button', {
      type: 'button',
      className: `menu__item${active ? ' is-active' : ''}`,
      'data-testid': tid,
      onClick: () => {
        onClick();
        moreMenu.open = false;
      }
    }, icon(ic, 15), el('span', { text: label }));

    bridgeBar.appendChild(mkBridge('tasks-bridge-holidays', 'calendar', zh ? '假期顺延' : 'Holidays', false, () => {
      openHolidaysManagerModal(drawAll);
    }));
    bridgeBar.appendChild(mkBridge('tasks-bridge-plan', 'clock', zh ? '规划今晚' : 'Plan tonight', false, () => {
      if (ctx.navigate) ctx.navigate('today');
      else globalThis.location.hash = '#today';
    }));
    bridgeBar.appendChild(mkBridge('tasks-tab-forecast', 'chart', zh ? '工作量预测' : 'Forecast', viewState.tab === 'forecast', () => {
      viewState.tab = 'forecast';
      drawAll();
    }));
    bridgeBar.appendChild(mkBridge('tasks-tab-matrix', 'compass', zh ? '优先级矩阵' : 'Priority matrix', viewState.tab === 'matrix', () => {
      viewState.tab = 'matrix';
      drawAll();
    }));
  };

  const drawKpisAndRing = () => {
    const today = u.today();
    const { scopeAll } = getModeTasks();
    const openCnt = scopeAll.filter((tk) => !tk.done).length;
    const todayCnt = scopeAll.filter((tk) => !tk.done && tk.dueDate === today).length;
    const inProgCnt = scopeAll.filter((tk) => getTaskWorkflowStatus(tk) === 'in_progress').length;
    const corrCnt = scopeAll.filter((tk) => getTaskWorkflowStatus(tk) === 'correction').length;
    const priCnt = scopeAll.filter((tk) => !tk.done && (tk.raw?.priority === 'high' || tk.hwPriority === 'ui')).length;
    const doneCnt = scopeAll.filter((tk) => tk.done).length;
    const totalCnt = scopeAll.length;
    const pct = totalCnt > 0 ? Math.round((doneCnt / totalCnt) * 100) : 0;

    clear(kpiRow);
    const kpiDefs = [
      ['open', 'circle', zh ? '待办' : 'Open', openCnt],
      ['today', 'today', zh ? '今日' : 'Today', todayCnt],
      ['in_progress', 'progressRing', zh ? '进行中' : 'In progress', inProgCnt],
      ['correction', 'correction', zh ? '订正' : 'Correction', corrCnt],
      ['priority', 'alert', zh ? '重要' : 'Priority', priCnt],
      ['done', 'checkCircle', zh ? '已完成' : 'Done', doneCnt]
    ];
    for (const [targetFilter, ic, lbl, val] of kpiDefs) {
      const active = viewState.filter === targetFilter;
      kpiRow.appendChild(el('button', {
        type: 'button',
        className: `tasks-kpi-tile${active ? ' is-active' : ''}`,
        'data-testid': `tasks-kpi-${targetFilter}`,
        'aria-pressed': String(active),
        onClick: () => {
          viewState.filter = targetFilter;
          if ((targetFilter === 'in_progress' || targetFilter === 'correction') && viewState.viewMode === 'board') {
            viewState.viewMode = 'list';
          }
          if (viewState.tab === 'done' && targetFilter !== 'done') viewState.tab = 'homework';
          drawAll();
        }
      },
      el('span', 'tasks-kpi-tile__head',
        icon(ic, 13),
        el('span', { className: 'tasks-kpi-tile__lbl', text: lbl })
      ),
      el('span', { className: 'tasks-kpi-tile__val', text: String(val) })));
    }

    clear(ringCard);
    const ringTitle = viewState.tab === 'todo' ? (zh ? '待办' : 'To-Do')
      : (viewState.tab === 'done' ? (zh ? '已完成' : 'Finished') : (zh ? '作业' : 'Homework'));

    ringCard.appendChild(el('div', 'tasks-ring-card__head',
      el('span', { text: ringTitle }),
      el('button', {
        type: 'button',
        className: 'btn btn--xs btn--ghost tasks-reset-btn',
        'data-testid': 'tasks-reset-progress-btn',
        'aria-label': zh ? '重置进度' : 'Reset progress',
        title: zh ? '重置进度' : 'Reset progress',
        onClick: () => {
          store.setSettings({ progressResetAt: u.today() });
          showToast(zh ? '已重置进度统计起点。' : 'Progress ring reset to today.', 'ok');
        }
      }, icon('rotateCcw', 13))
    ));
    ringCard.appendChild(el('div', 'tasks-ring-card__body',
      el('div', 'tasks-ring__wrap',
        makeProgressRingSvg(pct),
        el('span', { className: 'tasks-ring__pct', text: `${pct}%` })
      ),
      el('div', 'tasks-ring-card__meta',
        el('div', { className: 'tasks-ring-card__done', text: `${doneCnt} / ${totalCnt}` }),
        el('div', { className: 'tasks-ring-card__sub', text: zh ? '已完成' : 'Done' })
      )
    ));
  };

  const drawComposer = () => {
    clear(composerSlot);
    if (viewState.tab !== 'homework' && viewState.tab !== 'todo') {
      composerInputRef = null;
      return;
    }
    const isTodo = viewState.tab === 'todo';
    const inp = el('input', {
      type: 'text',
      className: 'input tasks-comp__input',
      'data-testid': 'tasks-composer-input',
      placeholder: isTodo
        ? (zh ? '输入待办并按 Enter 添加…' : 'Add a to-do and press Enter...')
        : (zh ? '输入作业并按 Enter 添加…' : 'Add homework and press Enter...'),
      'aria-label': isTodo ? (zh ? '添加待办' : 'Add a to-do') : (zh ? '添加作业' : 'Add homework')
    });
    composerInputRef = inp;

    const submit = () => {
      const raw = inp.value.trim();
      if (!raw) {
        showToast(t('task_title_req'), 'warn');
        inp.focus();
        return;
      }
      const parsed = parseQuickLine(raw, { store, u, zh });
      const dueDate = viewState.compDate === 'today' ? u.today()
        : (viewState.compDate === 'tomorrow' ? u.addDays(u.today(), 1) : '');
      const overrides = {
        dueDate: parsed.dueDate || dueDate,
        subjectId: parsed.subjectId || viewState.compSubj || '',
        priority: viewState.compPri
      };
      const added = createTaskFromParsed(parsed, isTodo ? 'todo' : 'homework', overrides, { store, u });
      if (added) {
        inp.value = '';
        playUiTick();
        if (added.holidayShiftedFrom) {
          showToast(
            zh
              ? `${t('toast_saved')}: ${added.title}（已自动避开假期顺延至 ${added.dueDate}）`
              : `${t('toast_saved')}: ${added.title} (shifted off holiday to ${added.dueDate})`,
            'ok'
          );
        } else {
          showToast(`${t('toast_saved')}: ${added.title}`, 'ok');
        }
        drawAll();
      }
    };

    inp.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.isComposing) {
        e.preventDefault();
        submit();
      }
    });

    const addBtn = el('button', {
      type: 'button',
      className: 'btn btn--primary tasks-comp__add',
      'data-testid': 'tasks-composer-submit',
      'aria-label': isTodo ? (zh ? '添加待办' : 'Add to-do') : (zh ? '添加作业' : 'Add homework'),
      title: isTodo ? (zh ? '添加待办' : 'Add to-do') : (zh ? '添加作业' : 'Add homework'),
      onClick: submit
    }, icon('plus', 16));

    const detailsBtn = el('button', {
      type: 'button',
      className: 'btn tasks-comp__details',
      'data-testid': 'tasks-composer-details',
      'aria-label': zh ? '详情' : 'Details',
      title: zh ? '详情' : 'Details',
      onClick: () => openTaskEditor(null, drawAll)
    }, icon('edit', 15));

    const dateLabels = { today: zh ? '今日' : 'Today', tomorrow: zh ? '明天' : 'Tomorrow', none: zh ? '无日期' : 'No date' };
    const priLabels = { low: zh ? '低' : 'Low', normal: zh ? '普通' : 'Normal', high: zh ? '高' : 'High' };
    const subjLabel = viewState.compSubj ? store.subjectName(viewState.compSubj) : (zh ? '未分配' : 'Unassigned');

    const dateSeg = el('div', { className: 'seg tasks-comp__seg', role: 'tablist' },
      ...Object.entries(dateLabels).map(([id, lbl]) => el('button', {
        type: 'button',
        role: 'tab',
        'aria-selected': String(viewState.compDate === id),
        className: `seg__btn${viewState.compDate === id ? ' is-active' : ''}`,
        text: lbl,
        onClick: () => { viewState.compDate = id; drawComposer(); }
      }))
    );

    const priSeg = el('div', { className: 'seg tasks-comp__seg', role: 'tablist' },
      ...Object.entries(priLabels).map(([id, lbl]) => el('button', {
        type: 'button',
        role: 'tab',
        'aria-selected': String(viewState.compPri === id),
        className: `seg__btn${viewState.compPri === id ? ' is-active' : ''}`,
        text: lbl,
        onClick: () => { viewState.compPri = id; drawComposer(); }
      }))
    );

    const subjSelect = el('select', {
      className: 'select tasks-comp__subj-sel',
      'data-testid': 'tasks-composer-subject',
      'aria-label': zh ? '科目' : 'Subject'
    },
      el('option', { value: '', text: zh ? '未分配' : 'Unassigned' }),
      ...store.activeSubjects().map((s) => el('option', { value: s.id, text: store.subjectName(s.id) }))
    );
    subjSelect.value = viewState.compSubj;
    subjSelect.addEventListener('change', () => {
      viewState.compSubj = subjSelect.value;
      compSum.textContent = `${dateLabels[viewState.compDate]} · ${priLabels[viewState.compPri]} · ${viewState.compSubj ? store.subjectName(viewState.compSubj) : (zh ? '未分配' : 'Unassigned')}`;
    });
    const subjWrap = el('div', { className: 'tasks-comp__subj-wrap', 'data-testid': 'tasks-composer-subjects' }, subjSelect);

    const compSum = el('summary', { className: 'disclosure__sum', text: `${dateLabels[viewState.compDate]} · ${priLabels[viewState.compPri]} · ${subjLabel}` });
    const compMore = el('details', { className: 'disclosure tasks-comp__more', 'data-testid': 'tasks-composer-options' },
      compSum,
      el('div', 'disclosure__body', el('div', 'tasks-comp__row2', dateSeg, priSeg, subjWrap))
    );
    if (viewState.compOpen) compMore.open = true;
    compMore.addEventListener('toggle', () => { viewState.compOpen = Boolean(compMore.open); });

    composerSlot.appendChild(el('div', { className: 'tasks-glass-card tasks-comp', 'data-testid': 'tasks-inline-composer' },
      el('div', 'tasks-comp__row1', inp, addBtn, detailsBtn),
      compMore
    ));
  };

  const drawFilterCard = () => {
    clear(filterSlot);
    if (viewState.tab === 'files' || viewState.tab === 'forecast' || viewState.tab === 'matrix') return;

    const { scopeAll } = getModeTasks();

    const subjSel = el('select', 'select tasks-filter-subj',
      el('option', { value: '', text: zh ? '— 科目 —' : '— Subject —' }),
      ...store.activeSubjects().map((s) => el('option', { value: s.id, text: store.subjectName(s.id) }))
    );
    subjSel.value = viewState.subject;
    subjSel.addEventListener('change', () => { viewState.subject = subjSel.value; drawDataSlot(); });

    const searchInp = el('input', {
      type: 'search',
      className: 'input tasks-filter-search',
      value: viewState.search,
      placeholder: t('search'),
      'aria-label': t('search')
    });
    searchInp.addEventListener('input', () => { viewState.search = searchInp.value; drawDataSlot(); });

    // Relocated directly onto Homework tab: List | Board | Correction | Table
    const vmOptions = viewState.tab === 'homework'
      ? [
          ['list', zh ? '列表' : 'List'],
          ['board', zh ? '看板' : 'Board'],
          ['correction', zh ? '订正' : 'Correction'],
          ['table', zh ? '表格' : 'Table']
        ]
      : [
          ['list', zh ? '列表' : 'List'],
          ['table', zh ? '表格' : 'Table'],
          ['board', zh ? '看板' : 'Board']
        ];
    if (viewState.tab !== 'homework' && viewState.viewMode === 'correction') {
      viewState.viewMode = 'list';
    }
    const vmSeg = el('div', { className: 'seg tasks-vm-seg', role: 'tablist', 'data-testid': 'tasks-viewmode-seg' },
      ...vmOptions.map(([id, label]) => el('button', {
        type: 'button',
        role: 'tab',
        'data-testid': `tasks-vm-${id}`,
        'aria-selected': String(viewState.viewMode === id),
        className: `seg__btn${viewState.viewMode === id ? ' is-active' : ''}`,
        text: label,
        onClick: () => {
          if (id === 'board' || id === 'correction') {
            recordFeatureInteraction('tasks_4state_or_correction');
          }
          viewState.viewMode = id;
          drawHeaderBars();
          drawFilterCard();
          drawDataSlot();
        }
      }))
    );

    const incHwBtn = el('button', {
      type: 'button',
      className: `tasks-inc-hw${viewState.includeHw ? ' is-active' : ''}`,
      'data-testid': 'tasks-include-hw-btn',
      'aria-pressed': String(viewState.includeHw),
      title: zh ? '包含作业项' : 'Include homework items',
      onClick: () => {
        viewState.includeHw = !viewState.includeHw;
        drawAll();
      }
    }, icon(viewState.includeHw ? 'check' : 'circle', 13), el('span', { text: zh ? '作业' : 'Homework' }));

    const infoStrip = el('span', {
      className: 'cmdk__meta mono',
      'data-testid': 'tasks-info-strip',
      style: { marginLeft: 'auto', whiteSpace: 'nowrap' },
      text: ''
    });

    filterSlot.appendChild(el('div', { className: 'tasks-toolbar', 'data-testid': 'tasks-filter-card' },
      vmSeg,
      searchInp,
      subjSel,
      viewState.tab === 'todo' ? incHwBtn : null,
      infoStrip
    ));
    globalThis.__VANIR_GLASS_FX__?.syncSegGlider?.(vmSeg);
  };

  const drawDataSlot = () => {
    clear(listSlot);
    if (viewState.tab === 'forecast' || viewState.tab === 'matrix') {
      const study = getChunk('study');
      const fn = viewState.tab === 'forecast' ? study?.renderForecastPane : study?.renderMatrixPane;
      if (fn) {
        listSlot.appendChild(fn(viewState));
      } else {
        listSlot.appendChild(el('div', 'card card--pad', el('span', { className: 'cmdk__meta', text: zh ? '正在加载…' : 'Loading…' })));
        ensureStudyLoaded().then((ok) => { if (ok) drawDataSlot(); });
      }
      return;
    }
    if (viewState.tab === 'files') {
      listSlot.appendChild(renderTasksFilesPane({ onMutate: drawAll }));
      return;
    }

    const today = u.today();
    const { scopeAll } = getModeTasks();
    const matchCommon = (tk) => {
      if (viewState.subject && tk.subjectId !== viewState.subject) return false;
      if (viewState.search.trim()) {
        const hay = `${tk.title} ${store.subjectName(tk.subjectId)}`.toLowerCase();
        if (!hay.includes(viewState.search.trim().toLowerCase())) return false;
      }
      return true;
    };

    const filteredBase = scopeAll.filter(matchCommon);
    const filtered = filteredBase.filter((tk) => {
      const wf = getTaskWorkflowStatus(tk);
      if (viewState.filter === 'done') return tk.done;
      if (tk.done) return false;
      if (viewState.filter === 'in_progress') return wf === 'in_progress';
      if (viewState.filter === 'correction') return wf === 'correction';
      if (viewState.filter === 'today') return tk.dueDate === today;
      if (viewState.filter === 'priority') return tk.raw?.priority === 'high' || tk.hwPriority === 'ui';
      return true;
    });

    const infoNode = filterSlot.querySelector?.('[data-testid="tasks-info-strip"]');
    if (infoNode) {
      const estMins = filtered.reduce((sum, tk) => sum + (Number(tk.estMinutes) || 0), 0);
      infoNode.textContent = zh
        ? `${filtered.length} 项 · 预计 ${estMins}m`
        : `${filtered.length} item${filtered.length === 1 ? '' : 's'} · ${estMins}m est`;
    }

    if (viewState.viewMode === 'correction' && viewState.tab === 'homework') {
      listSlot.appendChild(renderTasksCorrectionDesk(filteredBase.filter((tk) => !tk.done), { onMutate: drawAll }));
      return;
    }
    if (viewState.viewMode === 'board' && viewState.tab !== 'done') {
      const openBoard = filteredBase.filter((tk) => !tk.done);
      const doneBoard = filteredBase.filter((tk) => tk.done);
      listSlot.appendChild(renderTasksKanbanBoard(openBoard, doneBoard, { onMutate: drawAll }));
      return;
    }

    if (viewState.viewMode === 'table') {
      listSlot.appendChild(renderTasksNotionTable(filtered, { onMutate: drawAll }));
      return;
    }

    if (!filtered.length) {
      patchKeyedList(listWrap, [], (tk) => tk.id, () => el('div'));
      listSlot.appendChild(el('div', 'card empty', icon('check', 24), el('span', { text: t('task_empty') })));
      return;
    }
    listSlot.appendChild(listWrap);
    patchKeyedList(
      listWrap,
      filtered,
      (tk) => `${tk.kind}:${tk.id}`,
      (tk) => {
        const row = renderTaskRow(tk, { onMutate: drawAll });
        row.setAttribute('data-sig', taskSig(tk));
        return row;
      },
      (existingRow, tk) => {
        const nextSig = taskSig(tk);
        if (existingRow.getAttribute?.('data-sig') === nextSig) return existingRow;
        const fresh = renderTaskRow(tk, { onMutate: drawAll });
        fresh.setAttribute('data-sig', nextSig);
        return fresh;
      }
    );
  };

  const drawAll = () => {
    drawHeaderBars();
    drawKpisAndRing();
    drawComposer();
    drawFilterCard();
    drawDataSlot();
  };

  mainCol.appendChild(el('div', 'tasks-summary', kpiRow, ringCard));
  mainCol.appendChild(composerSlot);
  mainCol.appendChild(filterSlot);
  mainCol.appendChild(listSlot);
  workspace.appendChild(mainCol);

  const tipSlot = renderContextualTipBanner('tasks', {
    onAction: (tipId) => {
      if (tipId === 'tip_tasks_holidays') {
        openHolidaysManagerModal(drawAll);
      } else {
        viewState.tab = 'homework';
        viewState.viewMode = 'correction';
        drawAll();
      }
    }
  });

  root.appendChild(el('div', 'tasks-head', tabBar, moreMenu));
  root.appendChild(workspace);
  root.appendChild(tipSlot);
  drawAll();
  return root;
}
