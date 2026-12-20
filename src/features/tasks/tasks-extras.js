/**
 * @fileoverview Vanir Tasks Workspace Extra Views:
 * Notion Table, 3-Column Liquid Glass Kanban Board, and Files Vault Station.
 * Bundled exclusively inside lazy `dist/study.js` (0 B in `dist/core.js`).
 */
import { clear, el } from '../../ui/dom.js';
import { icon } from '../../ui/icons.js';
import { isZh, t } from '../../core/i18n.js';
import { st } from '../study/study-i18n.js';
import { getStore, getSync, getU } from '../../core/env.js';
import { normalizePriority } from '../../core/parser.js';
import { getUnifiedTasks, invalidateAdaptivePlans, setTaskDone } from '../../core/tasks.js';
import { getTaskWorkflowStatus, setTaskWorkflowStatus, syncCorrectionToMistakeLog } from './task-workflow.js';
import { openTaskEditor } from './task-ui.js';
import { showToast } from '../../ui/toast.js';
import { playSuccessChime, playUiTick } from '../../core/audio.js';
import { recordFeatureInteraction } from '../../ui/contextual-tips.js';
import {
  downloadAttachment,
  formatFileSize,
  openAttachment,
  readFileAsAttachment,
  syncTaskAttachmentsMeta
} from '../../core/attachments.js';

function formatEstShort(mins) {
  const n = Math.max(0, Math.round(Number(mins) || 0));
  if (!n) return '—';
  if (n < 60) return `${n}m`;
  const h = Math.floor(n / 60);
  const r = n % 60;
  return r ? `${h}h ${r}m` : `${h}h`;
}

function formatDueShort(dueDate, u, zh) {
  if (!dueDate) return '—';
  const today = u.today();
  const diff = u.diffDays(today, dueDate);
  if (diff === 0) return t('today');
  if (diff === 1) return t('tomorrow');
  try {
    const parts = String(dueDate).split('-').map(Number);
    const dt = new Date(parts[0], parts[1] - 1, parts[2]);
    if (diff > 1 && diff <= 6) {
      return dt.toLocaleDateString(zh ? 'zh-CN' : 'en-US', { weekday: 'short' });
    }
    return dt.toLocaleDateString(zh ? 'zh-CN' : 'en-US', { day: 'numeric', month: 'short' });
  } catch (_) {
    return u.formatDateShort(dueDate, zh ? 'zh' : 'en');
  }
}

function workflowMeta(wf, zh) {
  if (wf === 'done') return { icon: 'checkCircle', label: zh ? '已完成' : 'Done', cls: 'chip chip--ok', next: 'todo' };
  if (wf === 'correction') return { icon: 'correction', label: zh ? '订正' : 'Correction', cls: 'chip chip--correction', next: 'done' };
  if (wf === 'in_progress') return { icon: 'progressRing', label: zh ? '进行中' : 'In Progress', cls: 'chip chip--inprogress', next: 'correction' };
  return { icon: 'circle', label: zh ? '待办' : 'To Do', cls: 'chip', next: 'in_progress' };
}

function makeSubjectPill(tk, store) {
  if (!tk.subjectId) return el('span', { className: 'chip', text: isZh() ? '未分类' : 'Unassigned' });
  const name = store.subjectName(tk.subjectId);
  const col = store.subjectColor(tk.subjectId);
  if (!name) return el('span', { className: 'chip', text: isZh() ? '未分类' : 'Unassigned' });
  return el('span', { className: 'taskrow__subj', style: { '--subj-col': col } },
    el('span', { className: 'taskrow__dot', style: { background: col, '--subj-col': col } }),
    el('span', { text: name })
  );
}

/**
 * Render Notion Table view for unified tasks.
 * @param {any[]} items
 * @param {{ onMutate: () => void }} opts
 */
export function renderTasksNotionTable(items, { onMutate }) {
  const store = getStore();
  const u = getU();
  const zh = isZh();

  if (!items.length) {
    return el('div', { className: 'card empty', 'data-testid': 'tasks-notion-table' }, icon('check', 24), el('span', { text: t('task_empty') }));
  }

  const headers = zh
    ? ['完成', '标题', '科目', '类型', '状态', '截止', '优先级', '预计']
    : ['Done', 'Title', 'Subject', 'Type', 'Status', 'Due', 'Priority', 'Est.'];

  const tbody = el('tbody');
  for (const tk of items) {
    const wf = getTaskWorkflowStatus(tk);
    const wm = workflowMeta(wf, zh);
    const priVal = tk.raw?.priority === 'high' || tk.hwPriority === 'ui' ? (zh ? '高' : 'High')
      : (tk.raw?.priority === 'low' || tk.hwPriority === 'nui' ? (zh ? '低' : 'Low') : (zh ? '普通' : 'Normal'));

    const checkBtn = el('button', {
      type: 'button',
      role: 'checkbox',
      'aria-checked': String(Boolean(tk.done)),
      'aria-label': tk.done ? t('undo') : t('done'),
      className: `taskrow__check${tk.done ? ' is-done' : ''}`,
      onClick: (e) => {
        e.stopPropagation();
        const undo = setTaskDone(tk, !tk.done, { store });
        playSuccessChime();
        onMutate();
        showToast(!tk.done ? `${t('done')}: ${tk.title}` : t('toast_restored'), 'ok', { label: t('undo'), onClick: () => { undo(); onMutate(); } });
      }
    }, icon('check', 15));

    const tr = el('tr', {
      className: `ntable__row${tk.done ? ' is-done' : ''}`,
      'data-task-key': `${tk.kind}:${tk.id}`,
      onClick: () => openTaskEditor(tk, onMutate)
    },
    el('td', 'ntable__td-check', checkBtn),
    el('td', { className: 'ntable__td-title', text: tk.title }),
    el('td', null, makeSubjectPill(tk, store)),
    el('td', null, el('span', { className: 'chip ntable__kind', text: tk.kind === 'homework' ? (zh ? '作业' : 'Homework') : (zh ? '待办' : 'To-Do') })),
    el('td', null, el('button', {
      type: 'button',
      className: wm.cls,
      onClick: (e) => {
        e.stopPropagation();
        recordFeatureInteraction('tasks_4state_or_correction');
        setTaskWorkflowStatus(tk, wm.next, { store });
        playUiTick();
        onMutate();
      }
    }, icon(wm.icon, 12), el('span', { text: wm.label }))),
    el('td', { className: 'ntable__muted', text: formatDueShort(tk.dueDate, u, zh) }),
    el('td', null, el('span', { className: `chip${priVal === 'High' || priVal === '高' ? ' chip--danger' : ' ntable__pri'}`, text: priVal })),
    el('td', { className: 'ntable__muted', text: formatEstShort(tk.estMinutes) })
    );
    tbody.appendChild(tr);
  }

  return el('div', { className: 'card vanir-study-table-wrap ntable-card', 'data-testid': 'tasks-notion-table' },
    el('table', 'ntable',
      el('thead', null, el('tr', null, ...headers.map((h) => el('th', { text: h })))),
      tbody
    )
  );
}

/**
 * Render 4-Column Liquid Glass Kanban Board (To Do -> In Progress -> Correction -> Done).
 * `In Progress` aggregates active tasks across deadlines/time slots, and `Correction`
 * is a distinct post-`In Progress` Mistake Log workflow stage.
 * @param {any[]} openItems
 * @param {any[]} doneItems
 * @param {{ onMutate: () => void }} opts
 */
export function renderTasksKanbanBoard(openItems, doneItems, { onMutate }) {
  const store = getStore();
  const u = getU();
  const zh = isZh();

  const todoList = openItems.filter((tk) => getTaskWorkflowStatus(tk) === 'todo');
  const progList = openItems.filter((tk) => getTaskWorkflowStatus(tk) === 'in_progress');
  const corrList = openItems.filter((tk) => getTaskWorkflowStatus(tk) === 'correction');

  const renderCard = (tk, colId) => {
    const priVal = tk.raw?.priority === 'high' || tk.hwPriority === 'ui' ? (zh ? '高' : 'High')
      : (tk.raw?.priority === 'low' || tk.hwPriority === 'nui' ? (zh ? '低' : 'Low') : (zh ? '普通' : 'Normal'));
    const kindBadge = el('span', { className: 'kanban-badge kanban-badge--kind', text: tk.kind === 'homework' ? (zh ? '作业' : 'Homework') : (zh ? '待办' : 'To-Do') });
    const priBadge = el('span', { className: `kanban-badge${priVal === 'High' || priVal === '高' ? ' kanban-badge--high' : ' kanban-badge--pri'}`, text: priVal });

    const footBtns = [];
    if (colId === 'todo') {
      footBtns.push(el('button', {
        type: 'button',
        className: 'btn btn--xs kanban-act',
        'data-testid': `kanban-start-${tk.id}`,
        'aria-label': zh ? '开始' : 'Start',
        title: zh ? '移至进行中' : 'Start task',
        onClick: (e) => {
          e.stopPropagation();
          recordFeatureInteraction('tasks_4state_or_correction');
          setTaskWorkflowStatus(tk, 'in_progress', { store });
          playUiTick();
          onMutate();
        }
      }, icon('progressRing', 13), el('span', { text: zh ? '开始' : 'Start' })));
    } else if (colId === 'prog') {
      footBtns.push(el('button', {
        type: 'button',
        className: 'btn btn--xs kanban-act kanban-act--corr',
        'data-testid': `kanban-corr-${tk.id}`,
        'aria-label': zh ? '移至订正' : 'Move to Correction',
        title: zh ? '移至订正' : 'Move to Correction',
        onClick: (e) => {
          e.stopPropagation();
          recordFeatureInteraction('tasks_4state_or_correction');
          const undo = setTaskWorkflowStatus(tk, 'correction', { store });
          playUiTick();
          onMutate();
          showToast(zh ? `已移入订正并同步错题本：${tk.title}` : `Moved to Correction: ${tk.title}`, 'ok', {
            label: t('undo'),
            onClick: () => { undo(); onMutate(); }
          });
        }
      }, icon('correction', 13), el('span', { text: zh ? '订正' : 'Fix' })));
      footBtns.push(el('button', {
        type: 'button',
        className: 'btn btn--xs kanban-act kanban-act--done',
        'data-testid': `kanban-done-${tk.id}`,
        'aria-label': t('done'),
        title: t('done'),
        onClick: (e) => {
          e.stopPropagation();
          const undo = setTaskWorkflowStatus(tk, 'done', { store });
          playSuccessChime();
          onMutate();
          showToast(`${t('done')}: ${tk.title}`, 'ok', { label: t('undo'), onClick: () => { undo(); onMutate(); } });
        }
      }, icon('check', 15)));
    } else if (colId === 'correction') {
      footBtns.push(el('button', {
        type: 'button',
        className: 'btn btn--xs btn--ghost kanban-act',
        'data-testid': `kanban-back-prog-${tk.id}`,
        'aria-label': zh ? '返回进行中' : 'Return to In Progress',
        title: zh ? '返回进行中' : 'In Progress',
        onClick: (e) => {
          e.stopPropagation();
          setTaskWorkflowStatus(tk, 'in_progress', { store });
          playUiTick();
          onMutate();
        }
      }, icon('progressRing', 13)));
      footBtns.push(el('button', {
        type: 'button',
        className: 'btn btn--xs kanban-act kanban-act--done',
        'data-testid': `kanban-done-${tk.id}`,
        'aria-label': t('done'),
        title: t('done'),
        onClick: (e) => {
          e.stopPropagation();
          const undo = setTaskWorkflowStatus(tk, 'done', { store });
          playSuccessChime();
          onMutate();
          showToast(`${t('done')}: ${tk.title}`, 'ok', { label: t('undo'), onClick: () => { undo(); onMutate(); } });
        }
      }, icon('check', 15)));
    } else {
      footBtns.push(el('button', {
        type: 'button',
        className: 'btn btn--xs kanban-act',
        'data-testid': `kanban-reopen-${tk.id}`,
        'aria-label': zh ? '重新打开' : 'Reopen',
        title: zh ? '重新打开' : 'Reopen',
        onClick: (e) => {
          e.stopPropagation();
          const undo = setTaskWorkflowStatus(tk, 'todo', { store });
          playUiTick();
          onMutate();
          showToast(t('toast_restored'), 'ok', { label: t('undo'), onClick: () => { undo(); onMutate(); } });
        }
      }, icon('rotateCcw', 13)));
    }

    const dueLabel = formatDueShort(tk.dueDate, u, zh);
    return el('div', {
      className: 'kanban-card',
      'data-task-key': `${tk.kind}:${tk.id}`,
      role: 'button',
      tabIndex: 0,
      onKeydown: (e) => { if (e.key === 'Enter' && e.target === e.currentTarget) openTaskEditor(tk, onMutate); },
      onClick: () => openTaskEditor(tk, onMutate)
    },
    el('div', 'kanban-card__top', kindBadge, priBadge),
    el('div', { className: 'kanban-card__title', text: tk.title }),
    el('div', 'kanban-card__meta',
      tk.subjectId ? makeSubjectPill(tk, store) : null,
      colId === 'correction' ? el('span', { className: 'chip chip--correction' }, icon('correction', 12), el('span', { text: zh ? '错题本' : 'Mistake Log' })) : null,
      dueLabel !== '—' ? el('span', { className: 'kanban-card__due', text: dueLabel }) : null
    ),
    el('div', 'kanban-card__foot', ...footBtns));
  };

  const mkCol = (id, ic, label, badgeCls, list) => el('section', {
    className: 'kanban-col',
    'data-testid': `kanban-col-${id}`
  },
  el('header', 'kanban-col__head',
    el('span', { className: `kanban-col__pill ${badgeCls}` }, icon(ic, 13), el('span', { text: label })),
    el('span', { className: 'kanban-col__count', text: String(list.length) })
  ),
  el('div', 'kanban-col__list',
    ...(list.length
      ? list.slice(0, 40).map((tk) => renderCard(tk, id))
      : [el('div', { className: 'kanban-empty', text: zh ? '暂无任务' : 'No items' })])
  ));

  return el('div', { className: 'kanban-board', 'data-testid': 'tasks-kanban-board' },
    mkCol('todo', 'circle', zh ? '待办' : 'To Do', 'kanban-col__pill--todo', todoList),
    mkCol('prog', 'progressRing', zh ? '进行中' : 'In Progress', 'kanban-col__pill--prog', progList),
    mkCol('correction', 'correction', zh ? '订正' : 'Correction', 'kanban-col__pill--corr', corrList),
    mkCol('done', 'checkCircle', zh ? '已完成' : 'Done', 'kanban-col__pill--done', doneItems)
  );
}

/**
 * Dedicated Correction & Unified In-Progress Desk relocated directly inside the Homework tab.
 * Aggregates `In Progress` tasks across all deadlines/time slots alongside post-`In Progress`
 * `Correction -> Mistake Log` items with inline mistake reflection notes.
 * @param {any[]} openItems
 * @param {{ onMutate: () => void }} opts
 */
export function renderTasksCorrectionDesk(openItems, { onMutate }) {
  const store = getStore();
  const u = getU();
  const zh = isZh();
  const inProg = openItems.filter((tk) => getTaskWorkflowStatus(tk) === 'in_progress');
  const corr = openItems.filter((tk) => getTaskWorkflowStatus(tk) === 'correction');
  const todoCandidates = openItems.filter((tk) => getTaskWorkflowStatus(tk) === 'todo').slice(0, 5);

  const root = el('div', { className: 'stack', 'data-testid': 'tasks-correction-view' });

  // Section 1: Correction -> Mistake Log Queue (post-In Progress)
  const corrCard = el('div', { className: 'tasks-glass-card stack', 'data-testid': 'correction-stage-card' },
    el('div', 'row row--between row--wrap',
      el('div', 'row',
        el('span', { className: 'chip chip--correction' }, icon('correction', 13), el('span', { text: zh ? '订正 · 错题本' : 'Correction · Mistake Log' })),
        el('span', { className: 'mono cmdk__meta', text: String(corr.length) })
      ),
      el('span', { className: 'cmdk__meta', text: zh ? '待订正项会自动同步至错题本。' : 'Items awaiting correction sync automatically to Mistake Log.' })
    )
  );

  if (!corr.length) {
    corrCard.appendChild(el('div', { className: 'kanban-empty', text: zh ? '当前无待订正项。' : 'No items in Correction.' }));
  } else {
    for (const tk of corr) {
      const mRec = syncCorrectionToMistakeLog({ ...tk.raw, id: tk.id, status: 'correction' }, store);
      const fixInp = el('input', {
        type: 'text',
        className: 'input',
        'data-testid': `correction-fix-input-${tk.id}`,
        value: mRec?.fix || '',
        placeholder: zh ? '记录错因或订正要点…' : 'Record mistake cause or takeaway…',
        style: { flex: '1 1 220px', minHeight: '34px' }
      });
      fixInp.addEventListener('change', () => {
        if (mRec?.id) {
          store.patch('mistakes', mRec.id, { fix: fixInp.value.trim() });
          getSync()?.now?.();
          showToast(t('toast_saved'), 'ok');
        }
      });
      const sCol = tk.subjectId ? store.subjectColor(tk.subjectId) : '#f5c451';
      corrCard.appendChild(el('div', { className: 'subj-mgr-row', 'data-testid': `correction-row-${tk.id}`, style: { '--subj-col': sCol } },
        el('span', { className: 'subj-mgr-rail' }),
        el('div', 'subj-mgr-main',
          el('div', { className: 'row row--wrap', style: { gap: '8px', minWidth: 0 } },
            el('strong', { text: tk.title }),
            tk.subjectId ? makeSubjectPill(tk, store) : null,
            el('span', { className: 'chip chip--correction' }, icon('correction', 12), el('span', { text: zh ? '订正' : 'Correction' })),
            tk.dueDate ? el('span', { className: 'cmdk__meta', text: formatDueShort(tk.dueDate, u, zh) }) : null
          ),
          el('div', 'row',
            el('button', {
              type: 'button',
              className: 'btn btn--xs btn--ghost',
              'aria-label': zh ? '编辑' : 'Edit',
              title: zh ? '编辑' : 'Edit',
              onClick: () => openTaskEditor(tk, onMutate)
            }, icon('edit', 13)),
            el('button', {
              type: 'button',
              className: 'btn btn--xs kanban-act kanban-act--done',
              'data-testid': `correction-complete-${tk.id}`,
              'aria-label': zh ? '标记订正完成' : 'Mark corrected',
              title: t('done'),
              onClick: () => {
                if (mRec?.id && fixInp.value.trim()) {
                  store.patch('mistakes', mRec.id, { fix: fixInp.value.trim(), reviewed: true });
                }
                const undo = setTaskWorkflowStatus(tk, 'done', { store });
                playSuccessChime();
                onMutate();
                showToast(`${t('done')}: ${tk.title}`, 'ok', { label: t('undo'), onClick: () => { undo(); onMutate(); } });
              }
            }, icon('check', 15))
          )
        ),
        el('div', 'row row--wrap', fixInp)
      ));
    }
  }
  root.appendChild(corrCard);

  // Section 2: Unified In-Progress Queue (aggregated across all deadlines/time slots)
  const progCard = el('div', { className: 'tasks-glass-card stack', 'data-testid': 'inprogress-stage-card' },
    el('div', 'row row--between row--wrap',
      el('div', 'row',
        el('span', { className: 'chip chip--inprogress' }, icon('progressRing', 13), el('span', { text: zh ? '进行中' : 'In Progress' })),
        el('span', { className: 'mono cmdk__meta', text: String(inProg.length) })
      ),
      el('span', { className: 'cmdk__meta', text: zh ? '跨截止日期汇总当前进行中的任务。' : 'Active tasks aggregated across all due dates.' })
    )
  );
  if (!inProg.length) {
    progCard.appendChild(el('div', { className: 'kanban-empty', text: zh ? '当前无进行中任务。' : 'No tasks in progress.' }));
  } else {
    for (const tk of inProg) {
      const sCol = tk.subjectId ? store.subjectColor(tk.subjectId) : '#38bdf8';
      progCard.appendChild(el('div', { className: 'subj-mgr-row', 'data-testid': `inprogress-row-${tk.id}`, style: { '--subj-col': sCol } },
        el('span', { className: 'subj-mgr-rail' }),
        el('div', 'subj-mgr-main',
          el('div', { className: 'row row--wrap', style: { gap: '8px', minWidth: 0 } },
            el('strong', { text: tk.title }),
            tk.subjectId ? makeSubjectPill(tk, store) : null,
            tk.dueDate ? el('span', { className: 'chip', text: formatDueShort(tk.dueDate, u, zh) }) : null,
            el('span', { className: 'mono cmdk__meta', text: formatEstShort(tk.estMinutes) })
          ),
          el('div', 'row row--wrap',
            el('button', {
              type: 'button',
              className: 'btn btn--xs kanban-act kanban-act--corr',
              'data-testid': `inprogress-to-corr-${tk.id}`,
              'aria-label': zh ? '移至订正' : 'Move to Correction',
              title: zh ? '移至订正' : 'Move to Correction',
              onClick: () => {
                recordFeatureInteraction('tasks_4state_or_correction');
                setTaskWorkflowStatus(tk, 'correction', { store });
                playUiTick();
                onMutate();
              }
            }, icon('correction', 13), el('span', { text: zh ? '订正' : 'Fix' })),
            el('button', {
              type: 'button',
              className: 'btn btn--xs kanban-act kanban-act--done',
              'aria-label': t('done'),
              title: t('done'),
              onClick: () => {
                const undo = setTaskWorkflowStatus(tk, 'done', { store });
                playSuccessChime();
                onMutate();
                showToast(`${t('done')}: ${tk.title}`, 'ok', { label: t('undo'), onClick: () => { undo(); onMutate(); } });
              }
            }, icon('check', 15))
          )
        )
      ));
    }
  }
  root.appendChild(progCard);

  if (todoCandidates.length) {
    const startCard = el('div', { className: 'tasks-glass-card stack' },
      el('span', { className: 'cmdk__meta', text: zh ? '从「待办」快速启动至「进行中」：' : 'Quick-start from To Do into In Progress:' }),
      el('div', 'row row--wrap',
        ...todoCandidates.map((tk) => el('button', {
          type: 'button',
          className: 'btn btn--xs btn--soft',
          'data-testid': `corrdesk-start-${tk.id}`,
          text: `${zh ? '开始' : 'Start'}: ${tk.title.slice(0, 28)}`,
          onClick: () => {
            recordFeatureInteraction('tasks_4state_or_correction');
            setTaskWorkflowStatus(tk, 'in_progress', { store });
            playUiTick();
            onMutate();
          }
        }))
      )
    );
    root.appendChild(startCard);
  }

  return root;
}

/**
 * Render unified Files Vault Station for all attachments across homework, todos, and notes.
 * @param {{ onMutate: () => void }} opts
 */
export function renderTasksFilesPane({ onMutate }) {
  const store = getStore();
  const zh = isZh();
  const root = el('div', { className: 'stack', 'data-testid': 'tasks-files-pane' });
  let q = '';
  let subj = '';

  const listWrap = el('div', 'files-list');
  const collectFiles = () => {
    const out = [];
    for (const col of ['homework', 'todos', 'folio_note']) {
      for (const rec of store.all(col)) {
        if (!rec || rec._del || !Array.isArray(rec.attachments)) continue;
        for (const att of rec.attachments) {
          if (!att || !att.id) continue;
          out.push({ att, col, rec });
        }
      }
    }
    return out.sort((a, b) => String(b.att.addedAt || '').localeCompare(String(a.att.addedAt || '')));
  };

  const drawFiles = () => {
    clear(listWrap);
    const items = collectFiles().filter(({ att, rec }) => {
      if (subj && rec.subjectId !== subj && rec.subjectId !== `ps_${subj}`) return false;
      if (q.trim()) {
        const hay = `${att.name || ''} ${rec.title || ''}`.toLowerCase();
        if (!hay.includes(q.trim().toLowerCase())) return false;
      }
      return true;
    });
    if (!items.length) {
      listWrap.appendChild(el('div', 'card empty', icon('notes', 24), el('span', { text: zh ? '暂无附件，拖拽文件到上方即可保存。' : 'No attachments yet. Drop files above to save them to your vault.' })));
      return;
    }
    for (const { att, col, rec } of items) {
      const cleanSid = String(rec.subjectId || '').replace(/^ps_/, '');
      const sCol = cleanSid ? store.subjectColor(cleanSid) : '';
      const sName = cleanSid ? store.subjectName(cleanSid) : '';
      listWrap.appendChild(el('div', { className: 'taskrow files-row', 'data-testid': 'files-vault-row' },
        sCol ? el('span', { className: 'taskrow__rail', style: { background: sCol, '--rail-glow': sCol } }) : null,
        el('div', 'taskrow__body',
          el('div', { className: 'taskrow__title', text: att.name || 'File' }),
          el('div', 'taskrow__meta',
            sName ? el('span', { className: 'taskrow__subj', style: { '--subj-col': sCol } }, el('span', { className: 'taskrow__dot', style: { background: sCol, '--subj-col': sCol } }), el('span', { text: sName })) : null,
            el('span', { className: 'chip', text: formatFileSize(att.size || 0) }),
            el('span', { className: 'chip', text: rec.title || col })
          )
        ),
        el('div', 'taskrow__actions',
          el('button', { type: 'button', className: 'btn btn--xs btn--soft', text: zh ? '打开' : 'Open', onClick: () => openAttachment(att, store) }),
          el('button', { type: 'button', className: 'btn btn--xs', text: zh ? '下载' : 'Download', onClick: () => downloadAttachment(att, store) }),
          el('button', {
            type: 'button',
            className: 'btn btn--xs btn--ghost',
            'aria-label': t('delete'),
            text: '×',
            onClick: () => {
              const next = (rec.attachments || []).filter((x) => x.id !== att.id);
              store.patch(col, rec.id, { attachments: next });
              if (col === 'homework' || col === 'todos') {
                syncTaskAttachmentsMeta({ id: rec.id, kind: col === 'todos' ? 'todo' : 'homework', title: rec.title || '', subjectId: rec.subjectId || '' }, rec.attachments || [], next, store);
              }
              drawFiles();
              onMutate();
            }
          })
        )
      ));
    }
  };

  const fileInp = el('input', {
    type: 'file',
    multiple: true,
    hidden: true,
    'data-testid': 'files-upload-input',
    onChange: async () => {
      await ingestFiles(Array.from(fileInp.files || []));
      fileInp.value = '';
    }
  });

  const ingestFiles = async (files) => {
    if (!files.length) return;
    const saved = [];
    for (const f of files) {
      try { saved.push(await readFileAsAttachment(f)); } catch (_) {}
    }
    if (!saved.length) return;
    const rec = store.add('todos', {
      title: saved.length === 1 ? saved[0].name : (zh ? `附件组 (${saved.length})` : `File bundle (${saved.length})`),
      subjectId: subj || '',
      dueDate: '',
      priority: 'normal',
      done: false,
      attachments: saved,
      createdAt: new Date().toISOString()
    });
    if (rec?.id) syncTaskAttachmentsMeta({ id: rec.id, kind: 'todo', title: rec.title, subjectId: rec.subjectId }, [], saved, store);
    showToast(zh ? `已保存 ${saved.length} 个文件` : `Saved ${saved.length} file${saved.length === 1 ? '' : 's'}`, 'ok');
    drawFiles();
    onMutate();
  };

  const dropzone = el('div', { className: 'card files-dropzone', 'data-testid': 'files-dropzone' },
    fileInp,
    icon('plus', 20),
    el('span', { text: zh ? '拖拽文件到此处，或点击上传至本地加密仓库' : 'Drop files here, or click to upload into your vault' }),
    el('button', { type: 'button', className: 'btn btn--primary btn--sm', text: zh ? '+ 上传文件' : '+ Upload File', onClick: () => fileInp.click() })
  );
  dropzone.addEventListener('dragover', (e) => { e.preventDefault(); dropzone.classList.add('is-dragover'); });
  dropzone.addEventListener('dragleave', () => dropzone.classList.remove('is-dragover'));
  dropzone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropzone.classList.remove('is-dragover');
    ingestFiles(Array.from(e.dataTransfer?.files || []));
  });

  const subjSel = el('select', 'select',
    el('option', { value: '', text: zh ? '— 科目 —' : '— Subject —' }),
    ...store.activeSubjects().map((s) => el('option', { value: s.id, text: store.subjectName(s.id) }))
  );
  subjSel.style.maxWidth = '200px';
  subjSel.addEventListener('change', () => { subj = subjSel.value; drawFiles(); });

  const searchInp = el('input', { type: 'search', className: 'input', placeholder: t('search'), 'aria-label': t('search') });
  searchInp.style.maxWidth = '220px';
  searchInp.addEventListener('input', () => { q = searchInp.value; drawFiles(); });

  root.appendChild(dropzone);
  root.appendChild(el('div', 'card card--pad row row--wrap row--between', subjSel, searchInp));
  root.appendChild(listWrap);
  drawFiles();
  return root;
}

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
    const hTasks = open.filter((tk) => tk.dueDate && tk.dueDate <= hEnd).length;
    const hStrip = el('div', {
      className: 'card card--quiet card--pad row row--between',
      'data-testid': 'long-horizon-foresight-strip'
    },
    el('strong', { text: isZh() ? `${horizonDays} 日远期视窗` : `${horizonDays}d Long-Horizon Window` }),
    el('span', { className: 'cmdk__meta', text: isZh() ? `视窗内任务：${hTasks} 项` : `Projected tasks in horizon: ${hTasks}` }));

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
