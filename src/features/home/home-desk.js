/**
 * @fileoverview Below-Omnibar Launchpad Desk (`home-desk.js`).
 * Displays Homework Dues, Homework Focus Queue (with +10m/+20m/custom workload controls
 * left of Start Focus), and Important Stuff (urgent/important, exams/ICTA, due events).
 * Bundled in `dist/study.js` so `dist/core.js` stays ultra-lean.
 */
import { clear, el } from '../../ui/dom.js';
import { icon } from '../../ui/icons.js';
import { isZh, t } from '../../core/i18n.js';
import { getStore, getU } from '../../core/env.js';
import { catLabel } from '../../core/parser.js';
import { getUnifiedTasks, setTaskDone } from '../../core/tasks.js';
import { startFocusTask } from '../../ui/focus-dock.js';
import { showToast } from '../../ui/toast.js';
import { playSuccessChime, playUiTick } from '../../core/audio.js';
import { attachFileToTask, formatFileSize, openAttachment, readFileAsAttachment } from '../../core/attachments.js';
import { createTaskTimeAddControls } from '../tasks/task-ui.js';

function makeSubjectDot(store, subjectId) {
  if (!subjectId) return null;
  const sCol = store.subjectColor(subjectId);
  const sName = store.subjectName(subjectId);
  if (!sName) return null;
  return el('span', 'taskrow__subj',
    el('span', { className: 'taskrow__dot', style: { background: sCol } }),
    el('span', { text: sName })
  );
}

function makeFocusBtn(task, zh, testId) {
  return el('button', {
    type: 'button',
    className: 'btn btn--xs btn--focus',
    'data-testid': testId || undefined,
    'aria-label': `${t('focus_btn')}: ${task.title}`,
    onClick: () => startFocusTask({
      id: task.id,
      kind: task.kind,
      title: task.title,
      subjectId: task.subjectId,
      estMinutes: task.estMinutes,
      withBreath: true
    })
  }, icon('play', 16), el('span', { text: zh ? '开始专注' : 'Start Focus' }));
}

function makeDoneCheck(task, store, onMutate) {
  return el('button', {
    type: 'button',
    role: 'checkbox',
    'aria-checked': 'false',
    className: 'taskrow__check',
    'aria-label': t('done'),
    onClick: () => {
      const undo = setTaskDone(task, true, { store });
      playSuccessChime();
      onMutate?.();
      showToast(`${t('done')}: ${task.title}`, 'ok', {
        label: t('undo'),
        onClick: () => { undo(); onMutate?.(); }
      });
    }
  }, icon('check', 16));
}

function formatDueBadgeText(store, u, today, dueDate, zh) {
  if (!dueDate) return zh ? '待定' : 'Anytime';
  const diff = u.diffDays(today, dueDate);
  if (diff < 0) return zh ? `逾期 ${-diff}天` : `${-diff}d overdue`;
  if (diff === 0) return t('today');
  if (diff === 1) return t('tomorrow');
  return u.formatDateShort ? u.formatDateShort(dueDate, zh ? 'zh' : 'en') : dueDate;
}

function makeHomeAttachmentBar(hw, store, zh, redraw) {
  const col = hw.kind === 'todo' ? 'todos' : 'homework';
  const live = store.get?.(col, hw.id);
  const atts = Array.isArray(live?.attachments) ? live.attachments : (Array.isArray(hw.raw?.attachments) ? hw.raw.attachments : []);

  const attInp = el('input', {
    type: 'file',
    multiple: true,
    hidden: true,
    'data-testid': 'home-hw-attach-input',
    onChange: async () => {
      let addedCount = 0;
      let lastName = '';
      for (const f of Array.from(attInp.files || [])) {
        try {
          const item = await readFileAsAttachment(f);
          attachFileToTask({ id: hw.id, kind: hw.kind, title: hw.title, subjectId: hw.subjectId }, item, store);
          addedCount++;
          lastName = item.name;
        } catch (_) {
          showToast(zh ? '无法读取该文件。' : 'Could not read attachment.', 'warn');
        }
      }
      attInp.value = '';
      if (addedCount > 0) {
        playUiTick();
        showToast(zh ? `已添加附件: ${lastName}` : `Attached: ${lastName}`, 'ok');
        redraw();
      }
    }
  });

  const attachBtn = el('button', {
    type: 'button',
    className: 'btn btn--xs btn--ghost',
    'data-testid': 'home-hw-attach-btn',
    'data-task-id': hw.id,
    style: { maxWidth: '100%' },
    text: zh ? '+ 附件' : '+ Attach',
    onClick: () => attInp.click()
  });

  const showBtns = atts.map((att) => {
    const shortName = att.name && att.name.length > 12 ? `${att.name.slice(0, 11)}…` : (att.name || 'File');
    const label = atts.length === 1
      ? (zh ? '查看文件' : 'Show File')
      : (zh ? `查看: ${shortName}` : `Show: ${shortName}`);
    return el('button', {
      type: 'button',
      className: 'btn btn--xs btn--soft',
      'data-testid': 'home-hw-show-file-btn',
      'data-att-id': att.id,
      style: { maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis' },
      title: `${att.name || 'File'} (${formatFileSize(att.size)})`,
      text: label,
      onClick: () => openAttachment(att, store)
    });
  });

  return el('div', {
    className: 'row row--wrap',
    'data-testid': 'home-hw-att-bar',
    style: { gap: '4px', minWidth: 0, width: '100%' }
  }, attInp, attachBtn, ...showBtns);
}

/**
 * Render the 3-card HW Dues / HW Start Focus / Important Stuff desk directly below the Omnibar.
 * @param {HTMLElement} container
 * @param {{ navigate?: (v: string, sub?: string) => void, onMutate?: () => void }} [ctx]
 */
export function renderHomeDesk(container, ctx = {}) {
  if (!container) return;
  const store = getStore();
  const u = getU();
  const zh = isZh();
  const today = u.today();
  const tomorrow = u.addDays(today, 1);

  clear(container);
  const redraw = () => {
    renderHomeDesk(container, ctx);
    ctx.onMutate?.();
  };

  const openAll = getUnifiedTasks({ includeDone: false }, { store });
  const hwOpen = openAll
    .filter((tk) => tk.kind === 'homework')
    .slice()
    .sort((a, b) => (a.dueDate || '9999-99-99').localeCompare(b.dueDate || '9999-99-99'));

  const importantItems = openAll.filter((tk) => (
    tk.hwPriority === 'ui' || tk.hwPriority === 'i' || tk.priority === 'high'
    || (tk.kind === 'homework' && (tk.raw?.category === 'exam' || tk.raw?.category === 'test'))
    || (tk.dueDate && tk.dueDate < today)
  ));

  const dueEvents = [];
  for (const dayK of [today, tomorrow]) {
    for (const ev of (store.eventsFor?.(dayK) || [])) {
      dueEvents.push({ ev, dayK });
    }
  }

  // Card 1: HW Dues
  const duesCard = el('div', { className: 'card card--quiet card--pad stack', 'data-testid': 'home-hw-dues', style: { minWidth: 0, overflow: 'hidden' } },
    el('div', { className: 'row row--between row--wrap', style: { gap: '6px', minWidth: 0 } },
      el('strong', { text: zh ? '作业截止' : 'HW Dues' }),
      el('button', {
        type: 'button',
        className: 'btn btn--xs btn--ghost',
        style: { maxWidth: '100%' },
        text: zh ? `全部 (${hwOpen.length})` : `All (${hwOpen.length})`,
        onClick: () => ctx.navigate?.('tasks')
      })
    )
  );
  if (!hwOpen.length) {
    duesCard.appendChild(el('span', { className: 'cmdk__meta', text: zh ? '暂无未完成作业。' : 'No pending homework due.' }));
  } else {
    for (const hw of hwOpen.slice(0, 5)) {
      const diff = hw.dueDate ? u.diffDays(today, hw.dueDate) : 99;
      duesCard.appendChild(el('div', { className: 'kv-row', style: { flexWrap: 'wrap', gap: '6px', minWidth: 0 } },
        el('div', { className: 'row', style: { minWidth: 0, flex: '1 1 120px' } },
          makeDoneCheck(hw, store, redraw),
          el('div', { className: 'stack', style: { gap: '2px', minWidth: 0, flex: '1 1 100px' } },
            el('strong', { className: 'truncate', text: hw.title }),
            el('div', 'row row--wrap',
              makeSubjectDot(store, hw.subjectId),
              hw.raw?.category && hw.raw.category !== 'homework'
                ? el('span', { className: 'chip', text: catLabel(hw.raw.category, zh) })
                : null,
              el('span', {
                className: diff < 0 || diff === 0 ? 'chip chip--danger' : 'chip',
                text: formatDueBadgeText(store, u, today, hw.dueDate, zh)
              })
            )
          )
        ),
        makeFocusBtn(hw, zh),
        makeHomeAttachmentBar(hw, store, zh, redraw)
      ));
    }
  }

  // Card 2: Homework -> Start Focus (with +10m/+20m/custom to the left)
  const hwFocusCard = el('div', { className: 'card card--quiet card--pad stack', 'data-testid': 'home-hw-focus', style: { minWidth: 0, overflow: 'hidden' } },
    el('div', { className: 'row row--between row--wrap', style: { gap: '6px', minWidth: 0 } },
      el('strong', { text: zh ? '作业专注' : 'HW Focus' }),
      el('button', {
        type: 'button',
        className: 'btn btn--xs btn--ghost',
        style: { maxWidth: '100%' },
        text: zh ? '任务 →' : 'Burdens →',
        onClick: () => ctx.navigate?.('tasks')
      })
    )
  );
  if (!hwOpen.length) {
    hwFocusCard.appendChild(el('span', { className: 'cmdk__meta', text: zh ? '添加作业后即可在此一键开始专注。' : 'Add homework above to launch Focus from here.' }));
  } else {
    for (const hw of hwOpen.slice(0, 5)) {
      hwFocusCard.appendChild(el('div', { className: 'kv-row', style: { flexWrap: 'wrap', gap: '6px', minWidth: 0 } },
        el('div', { className: 'stack', style: { gap: '2px', minWidth: 0, flex: '1 1 120px' } },
          el('strong', { className: 'truncate', text: hw.title }),
          el('div', 'row row--wrap',
            makeSubjectDot(store, hw.subjectId),
            hw.estMinutes ? el('span', { className: 'mono cmdk__meta', text: `${hw.estMinutes}m` }) : null
          )
        ),
        el('div', { className: 'row row--wrap', style: { justifyContent: 'flex-end', gap: '4px', maxWidth: '100%' } },
          createTaskTimeAddControls(hw, redraw),
          makeFocusBtn(hw, zh, 'home-start-focus-btn')
        ),
        makeHomeAttachmentBar(hw, store, zh, redraw)
      ));
    }
  }

  // Card 3: Important Stuff (Urgent/Important tasks, Exams/ICTA, Events)
  const impCard = el('div', { className: 'card card--quiet card--pad stack', 'data-testid': 'home-important', style: { minWidth: 0, overflow: 'hidden' } },
    el('div', { className: 'row row--between row--wrap', style: { gap: '6px', minWidth: 0 } },
      el('strong', { text: zh ? '重要事项' : 'Important' }),
      el('button', {
        type: 'button',
        className: 'btn btn--xs btn--ghost',
        style: { maxWidth: '100%' },
        text: zh ? '决断 →' : 'Decisions →',
        onClick: () => ctx.navigate?.('today')
      })
    )
  );
  if (!importantItems.length && !dueEvents.length) {
    impCard.appendChild(el('span', { className: 'cmdk__meta', text: zh ? '暂无考试、重要优先或加急事项。' : 'No urgent items, exams, or priority alerts.' }));
  } else {
    for (const tk of importantItems.slice(0, 4)) {
      const catTag = tk.kind === 'homework' && (tk.raw?.category === 'exam' || tk.raw?.category === 'test')
        ? catLabel(tk.raw.category, zh)
        : (tk.hwPriority === 'ui' ? t('pri_ui') : (tk.dueDate && tk.dueDate < today ? t('overdue') : t('pri_i')));
      impCard.appendChild(el('div', { className: 'kv-row', style: { flexWrap: 'wrap', gap: '6px', minWidth: 0 } },
        el('div', { className: 'row', style: { minWidth: 0, flex: '1 1 120px' } },
          makeDoneCheck(tk, store, redraw),
          el('div', { className: 'stack', style: { gap: '2px', minWidth: 0, flex: '1 1 100px' } },
            el('strong', { className: 'truncate', text: tk.title }),
            el('div', 'row row--wrap',
              el('span', { className: 'chip chip--danger', text: catTag }),
              makeSubjectDot(store, tk.subjectId),
              tk.dueDate ? el('span', { className: 'cmdk__meta mono', text: formatDueBadgeText(store, u, today, tk.dueDate, zh) }) : null
            )
          )
        ),
        makeFocusBtn(tk, zh)
      ));
    }
    for (const { ev, dayK } of dueEvents.slice(0, 2)) {
      impCard.appendChild(el('div', { className: 'kv-row', style: { flexWrap: 'wrap', gap: '6px', minWidth: 0 } },
        el('div', { className: 'stack', style: { gap: '2px', minWidth: 0, flex: '1 1 120px' } },
          el('strong', { className: 'truncate', text: ev.title || 'Event' }),
          el('span', { className: 'cmdk__meta mono', text: `${dayK === today ? t('today') : t('tomorrow')}${ev.time ? ` · ${ev.time}` : ''}` })
        ),
        el('button', {
          type: 'button',
          className: 'btn btn--xs btn--soft',
          text: zh ? '查看' : 'Open',
          onClick: () => ctx.navigate?.('today')
        })
      ));
    }
  }

  container.appendChild(el('div', {
    'data-testid': 'home-below-omnibar',
    className: 'stack',
    style: { width: '100%' }
  },
  el('div', {
    style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '10px', width: '100%' }
  }, duesCard, hwFocusCard, impCard)));
}
