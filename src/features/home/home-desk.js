/**
 * @fileoverview Below-Omnibar Launchpad Desk (`home-desk.js`).
 * Claude-Code horizontal row layout displaying Homework Dues, Homework Focus Queue
 * (with +10m/+20m/custom workload controls left of Focus, + Attach & Show File),
 * and Important Stuff (urgent/important, exams/ICTA, due events).
 * Includes resilient title sanitization (`formatDeskTaskTitle`) stripping redundant
 * subject/type prefixes and truncating overflowing text with `...`.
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
import { createCardShadeControl } from '../../ui/card-shade.js';
import { createTaskTimeAddControls } from '../tasks/task-ui.js';

const LS_DESK_DISMISS = 'landscape.home_desk_dismiss.v1';
const sessionHiddenKeys = new Set();
let fallbackDismissState = { counts: {}, never: {} };

function normalizeDismissState(raw) {
  const counts = raw && typeof raw.counts === 'object' && raw.counts ? { ...raw.counts } : {};
  const never = raw && typeof raw.never === 'object' && raw.never ? { ...raw.never } : {};
  return { counts, never };
}

function readDeskDismissState() {
  try {
    const ls = globalThis.localStorage;
    if (ls) {
      const raw = ls.getItem(LS_DESK_DISMISS);
      if (!raw) return { counts: {}, never: {} };
      return normalizeDismissState(JSON.parse(raw));
    }
  } catch (_) {}
  return normalizeDismissState(fallbackDismissState);
}

function writeDeskDismissState(state) {
  const clean = normalizeDismissState(state);
  fallbackDismissState = clean;
  try {
    globalThis.localStorage?.setItem(LS_DESK_DISMISS, JSON.stringify(clean));
  } catch (_) {}
  return clean;
}

function deskItemKey(item) {
  return `${item?.kind || 'homework'}:${item?.id || ''}`;
}

function isDeskItemHidden(key, state) {
  return sessionHiddenKeys.has(key) || !!state.never[key];
}

function dismissDeskItemOnce(key) {
  const st = readDeskDismissState();
  const prevCount = Number(st.counts[key]) || 0;
  st.counts[key] = prevCount + 1;
  writeDeskDismissState(st);
  sessionHiddenKeys.add(key);
  return () => {
    sessionHiddenKeys.delete(key);
    const cur = readDeskDismissState();
    if (prevCount <= 0) delete cur.counts[key];
    else cur.counts[key] = prevCount;
    writeDeskDismissState(cur);
  };
}

function neverShowDeskItem(key) {
  const st = readDeskDismissState();
  const prevNever = !!st.never[key];
  st.never[key] = true;
  sessionHiddenKeys.delete(key);
  writeDeskDismissState(st);
  return () => {
    const cur = readDeskDismissState();
    if (prevNever) cur.never[key] = true;
    else delete cur.never[key];
    writeDeskDismissState(cur);
  };
}

function restoreAllDeskItems() {
  sessionHiddenKeys.clear();
  writeDeskDismissState({ counts: {}, never: {} });
}

export function clearHomeDeskSessionHides() {
  sessionHiddenKeys.clear();
}

export function resetHomeDeskDismissState(clearPersisted = true) {
  sessionHiddenKeys.clear();
  if (clearPersisted) {
    fallbackDismissState = { counts: {}, never: {} };
    try {
      globalThis.localStorage?.removeItem(LS_DESK_DISMISS);
    } catch (_) {}
  }
}

const SUBJECT_ALIAS_GROUPS = [
  ['physics', 'phy', 'phys', '物理'],
  ['mathematics', 'maths', 'math', '数学'],
  ['history', 'hist', '历史'],
  ['chemistry', 'chem', '化学'],
  ['biology', 'bio', '生物'],
  ['english', 'eng', '英语'],
  ['chinese', 'chn', '语文', '中文'],
  ['arts', 'art', '美术', '艺术'],
  ['geometry', 'geo', '几何'],
  ['spanish', '西班牙语'],
  ['economics', 'econ', '经济'],
  ['computer science', 'cs', '计算机']
];

const TYPE_TOKENS = [
  'homework', 'hw', 'assignment', 'task', 'todo', 'to-do',
  '作业', '功课', '任务', '待办'
];

const CORRECTION_TOKENS = [
  'correcting works', 'correcting work', 'correct works', 'correct work',
  'corrections', 'correction', '订正', '改错', '纠错'
];

function escapeRegExp(s) {
  return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function collectSubjectTokens(subjectName, subjectNameZh, subjectCode) {
  const tokens = new Set();
  const cleanName = String(subjectName || '').replace(/\s*[（(][^()（）]*[)）]\s*/g, ' ').replace(/\s+/g, ' ').trim();
  const baseParts = [cleanName, String(subjectNameZh || '').trim(), String(subjectCode || '').trim()].filter(Boolean);
  for (const p of baseParts) {
    tokens.add(p);
    if (p.length >= 4 && /s$/i.test(p) && !/ics$/i.test(p)) tokens.add(p.slice(0, -1));
  }
  const hay = baseParts.join(' ').toLowerCase();
  if (hay) {
    for (const grp of SUBJECT_ALIAS_GROUPS) {
      if (grp.some((alias) => {
        if (/[\u4e00-\u9fff]/.test(alias)) return hay.includes(alias);
        return new RegExp(`(^|[^a-z0-9])${escapeRegExp(alias)}(?=$|[^a-z0-9])`, 'i').test(hay);
      })) {
        for (const alias of grp) tokens.add(alias);
      }
    }
  }
  return Array.from(tokens).sort((a, b) => b.length - a.length);
}

function stripTokenList(text, tokens) {
  let out = String(text || '');
  for (const tok of tokens) {
    if (!tok) continue;
    if (/[\u4e00-\u9fff]/.test(tok)) {
      out = out.split(tok).join(' ');
    } else {
      const rx = new RegExp(`(^|[^a-z0-9])${escapeRegExp(tok)}(?=$|[^a-z0-9])`, 'gi');
      let next = out.replace(rx, '$1 ');
      while (next !== out) {
        out = next;
        next = out.replace(rx, '$1 ');
      }
    }
  }
  return out;
}

function polishDeskTitle(text) {
  let s = String(text || '').replace(/\s+/g, ' ').trim();
  s = s.replace(/^[\s:：\-–—·/|.,]+|[\s:：\-–—·/|.,]+$/g, '').trim();
  s = s.replace(/\s+/g, ' ');
  return s ? s.replace(/^[a-z]/, (c) => c.toUpperCase()) : '';
}

/**
 * Filter redundant subject and generic type words from HW Desk task titles
 * and enforce `...` truncation when length exceeds `maxChars`.
 * @param {any} rawTitle
 * @param {{ subjectName?: string, subjectNameZh?: string, subjectCode?: string, category?: string, kind?: string, maxChars?: number }} [opts]
 * @returns {string}
 */
export function formatDeskTaskTitle(rawTitle, opts = {}) {
  const raw = String(rawTitle ?? '').replace(/\s+/g, ' ').trim();
  if (!raw) return 'Untitled';

  const subjToks = collectSubjectTokens(opts.subjectName, opts.subjectNameZh, opts.subjectCode);
  const typeToks = TYPE_TOKENS;
  const bothToks = subjToks.concat(typeToks).sort((a, b) => b.length - a.length);

  let cleaned = polishDeskTitle(stripTokenList(raw, bothToks));
  if (cleaned && opts.category === 'correction') {
    const noCorr = polishDeskTitle(stripTokenList(cleaned, CORRECTION_TOKENS));
    if (noCorr) cleaned = noCorr;
  }
  if (!cleaned && subjToks.length) {
    cleaned = polishDeskTitle(stripTokenList(raw, subjToks));
  }
  if (!cleaned) {
    cleaned = polishDeskTitle(stripTokenList(raw, typeToks));
  }
  if (!cleaned) cleaned = raw;

  const limit = Math.max(8, Number(opts.maxChars) || 46);
  if (cleaned.length > limit) {
    return `${cleaned.slice(0, limit - 3).trimEnd()}...`;
  }
  return cleaned;
}

function resolveDeskTitleParts(store, task, maxChars = 42) {
  const sub = task?.subjectId ? store.subjectById?.(task.subjectId) : null;
  const sName = task?.subjectId ? (store.subjectName?.(task.subjectId) || sub?.name || '') : '';
  const display = formatDeskTaskTitle(task?.title, {
    subjectName: sName,
    subjectNameZh: sub?.nameZh || '',
    subjectCode: sub?.code || '',
    category: task?.raw?.category || '',
    kind: task?.kind || 'homework',
    maxChars
  });
  const full = String(task?.title || '').trim() || display;
  return { display, full, subjectName: sName };
}

function makeSubjectBadge(store, subjectId, cachedName) {
  if (!subjectId) return null;
  const sCol = store.subjectColor(subjectId);
  const sName = cachedName || store.subjectName(subjectId);
  if (!sName) return null;
  const shortSubj = sName.length > 16 ? `${sName.slice(0, 14)}...` : sName;
  return el('span', {
    className: 'row',
    title: sName,
    style: { gap: '5px', flexShrink: '0', fontSize: '12px', fontWeight: '700', color: sCol, maxWidth: '148px', overflow: 'hidden', minWidth: 0 }
  },
  el('span', { className: 'taskrow__dot', style: { background: sCol, flexShrink: '0' } }),
  el('span', { style: { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', minWidth: 0 }, text: shortSubj })
  );
}

function makeFocusBtn(task, zh, testId) {
  return el('button', {
    type: 'button',
    className: 'btn btn--xs btn--focus',
    'data-testid': testId || undefined,
    'aria-label': `${t('focus_btn')}: ${task.title}`,
    style: { flexShrink: '0' },
    onClick: () => startFocusTask({
      id: task.id,
      kind: task.kind,
      title: task.title,
      subjectId: task.subjectId,
      estMinutes: task.estMinutes,
      withBreath: true
    })
  }, icon('play', 16), el('span', { text: zh ? '专注' : 'Focus' }));
}

function makeDoneCheck(task, store, onMutate) {
  return el('button', {
    type: 'button',
    role: 'checkbox',
    'aria-checked': 'false',
    className: 'taskrow__check',
    'aria-label': t('done'),
    style: { flexShrink: '0' },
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

function formatDueBadgeText(u, today, dueDate, zh) {
  if (!dueDate) return zh ? '待定' : 'Anytime';
  const diff = u.diffDays(today, dueDate);
  if (diff < 0) return zh ? `逾期 ${-diff}天` : `${-diff}d overdue`;
  if (diff === 0) return t('today');
  if (diff === 1) return t('tomorrow');
  return u.formatDateShort ? u.formatDateShort(dueDate, zh ? 'zh' : 'en') : dueDate;
}

function makeHomeAttachmentControls(hw, store, zh, redraw) {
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
    style: { maxWidth: '100%', flexShrink: '0' },
    text: zh ? '+ 附件' : '+ Attach',
    onClick: () => attInp.click()
  });

  const showBtns = atts.map((att) => {
    const shortName = att.name && att.name.length > 12 ? `${att.name.slice(0, 9)}...` : (att.name || 'File');
    const label = atts.length === 1
      ? (zh ? '查看文件' : 'Show File')
      : (zh ? `查看: ${shortName}` : `Show: ${shortName}`);
    return el('button', {
      type: 'button',
      className: 'btn btn--xs btn--soft',
      'data-testid': 'home-hw-show-file-btn',
      'data-att-id': att.id,
      style: { maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis', flexShrink: '0' },
      title: `${att.name || 'File'} (${formatFileSize(att.size)})`,
      text: label,
      onClick: () => openAttachment(att, store)
    });
  });

  return [attInp, attachBtn, ...showBtns];
}

function makeDeskRow(leftNodes, rightNodes) {
  return el('div', {
    'data-testid': 'home-desk-row',
    style: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: '8px',
      flexWrap: 'wrap',
      padding: '6px 9px',
      border: '1px solid var(--px-edge)',
      background: 'var(--px-panel-2)',
      minWidth: 0,
      width: '100%',
      maxWidth: '100%',
      overflow: 'hidden',
      boxSizing: 'border-box'
    }
  },
  el('div', {
    style: {
      display: 'flex',
      alignItems: 'center',
      gap: '8px',
      flex: '1 1 140px',
      minWidth: 0,
      maxWidth: '100%',
      overflow: 'hidden'
    }
  }, ...leftNodes),
  el('div', {
    style: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'flex-end',
      gap: '5px',
      flexWrap: 'wrap',
      flex: '0 1 auto',
      maxWidth: '100%',
      minWidth: 0
    }
  }, ...rightNodes));
}

function makeDoubleLineDeskRow(line1Left, line1Right, line2Left, line2Right) {
  return el('div', {
    'data-testid': 'home-desk-row',
    style: {
      display: 'flex',
      flexDirection: 'column',
      gap: '6px',
      padding: '8px 10px',
      border: '1px solid var(--px-edge)',
      background: 'var(--px-panel-2)',
      width: '100%',
      minWidth: 0,
      maxWidth: '100%',
      overflow: 'hidden',
      boxSizing: 'border-box'
    }
  },
  el('div', {
    'data-testid': 'home-desk-line1',
    style: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: '8px',
      flexWrap: 'wrap',
      width: '100%',
      minWidth: 0,
      maxWidth: '100%',
      overflow: 'hidden'
    }
  },
  el('div', {
    style: {
      display: 'flex',
      alignItems: 'center',
      gap: '7px',
      flex: '1 1 140px',
      minWidth: 0,
      maxWidth: '100%',
      overflow: 'hidden'
    }
  }, ...line1Left),
  el('div', {
    style: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'flex-end',
      gap: '6px',
      flexWrap: 'wrap',
      flex: '0 1 auto',
      maxWidth: '100%',
      minWidth: 0
    }
  }, ...line1Right)),
  el('div', {
    'data-testid': 'home-desk-line2',
    style: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: '6px',
      flexWrap: 'wrap',
      width: '100%',
      minWidth: 0,
      maxWidth: '100%',
      paddingTop: '6px',
      borderTop: '1px solid var(--px-edge)'
    }
  },
  el('div', {
    style: {
      display: 'flex',
      alignItems: 'center',
      gap: '5px',
      flexWrap: 'wrap',
      minWidth: 0,
      maxWidth: '100%'
    }
  }, ...line2Left),
  el('div', {
    style: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'flex-end',
      gap: '5px',
      flexWrap: 'wrap',
      minWidth: 0,
      maxWidth: '100%'
    }
  }, ...line2Right)));
}

function makeDeskDismissBtn(key, label, zh, dismissState, redraw) {
  const dismissCount = Number(dismissState.counts[key]) || 0;
  if (dismissCount >= 2) {
    return el('button', {
      type: 'button',
      className: 'btn btn--xs btn--ghost',
      'data-testid': 'home-desk-never-btn',
      'data-desk-key': key,
      title: zh ? '不再在主控台显示此项（不影响任务与通知）' : 'Never show on Home Desk (keeps task intact)',
      'aria-label': zh ? '不再显示' : 'Never show',
      text: zh ? '不再显示' : 'Never show',
      style: { flexShrink: '0', maxWidth: '100%' },
      onClick: () => {
        const undo = neverShowDeskItem(key);
        playUiTick();
        redraw();
        showToast(zh ? `已永久隐藏于主控台: ${label}` : `Hidden from Home Desk: ${label}`, 'ok', {
          label: t('undo'),
          onClick: () => { undo(); redraw(); }
        });
      }
    });
  }
  return el('button', {
    type: 'button',
    className: 'btn btn--xs btn--ghost',
    'data-testid': 'home-desk-dismiss-btn',
    'data-desk-key': key,
    title: zh ? '本次不显示（下次打开会恢复）' : 'Hide this time',
    'aria-label': zh ? '本次不显示' : 'Hide this time',
    text: '×',
    style: { minWidth: '24px', padding: '0 6px', flexShrink: '0', fontSize: '14px', lineHeight: '1' },
    onClick: () => {
      const undo = dismissDeskItemOnce(key);
      playUiTick();
      redraw();
      showToast(zh ? '本次已隐藏（任务与通知不受影响）' : 'Hidden for this session (task kept)', 'ok', {
        label: t('undo'),
        onClick: () => { undo(); redraw(); }
      });
    }
  });
}

function makeDeskTitleSpan(display, full) {
  return el('span', {
    'data-testid': 'home-desk-title',
    title: full,
    text: display,
    style: {
      display: 'block',
      flex: '1 1 0',
      minWidth: 0,
      maxWidth: '100%',
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      whiteSpace: 'nowrap',
      fontWeight: '600',
      fontSize: '13px',
      color: 'var(--text)'
    }
  });
}

/**
 * Render the Claude-Code horizontal-row HW Dues / HW Focus / Important desk below the Omnibar.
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

  const dismissState = readDeskDismissState();
  const openAll = getUnifiedTasks({ includeDone: false }, { store });
  const hwOpenAll = openAll
    .filter((tk) => tk.kind === 'homework')
    .slice()
    .sort((a, b) => (a.dueDate || '9999-99-99').localeCompare(b.dueDate || '9999-99-99'));
  const hwOpen = hwOpenAll.filter((tk) => !isDeskItemHidden(deskItemKey(tk), dismissState));

  const importantAll = openAll.filter((tk) => (
    tk.hwPriority === 'ui' || tk.hwPriority === 'i' || tk.priority === 'high'
    || (tk.kind === 'homework' && (tk.raw?.category === 'exam' || tk.raw?.category === 'test'))
    || (tk.dueDate && tk.dueDate < today)
  ));
  const importantItems = importantAll.filter((tk) => !isDeskItemHidden(deskItemKey(tk), dismissState));

  const dueEventsAll = [];
  for (const dayK of [today, tomorrow]) {
    for (const ev of (store.eventsFor?.(dayK) || [])) {
      dueEventsAll.push({ ev, dayK });
    }
  }
  const dueEvents = dueEventsAll.filter(({ ev }) => !isDeskItemHidden(`event:${ev.id}`, dismissState));

  const cardStyle = { minWidth: 0, width: '100%', maxWidth: '100%', overflow: 'hidden', padding: '10px 12px', gap: '6px', boxSizing: 'border-box' };
  const headStyle = { gap: '6px', minWidth: 0, borderBottom: '1px solid var(--px-edge)', paddingBottom: '6px' };
  const chipTruncStyle = { flexShrink: '0', maxWidth: '140px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' };

  // Row Group 1 (Combined): Homework · Dues & Focus (Double-lined row)
  const duesBody = el('div', { className: 'stack', style: { gap: '6px', width: '100%', minWidth: 0 } });
  const duesFocusCard = el('div', { className: 'card card--quiet stack', 'data-testid': 'home-hw-dues', style: cardStyle },
    el('div', { className: 'row row--between row--wrap', style: headStyle },
      el('strong', { text: zh ? '作业 · 截止与专注' : 'Homework · Dues & Focus' }),
      el('div', { className: 'row', style: { gap: '5px' } },
        el('button', {
          type: 'button',
          className: 'btn btn--xs btn--ghost',
          style: { maxWidth: '100%' },
          text: zh ? `全部 (${hwOpenAll.length}) →` : `All (${hwOpenAll.length}) →`,
          onClick: () => ctx.navigate?.('tasks')
        }),
        createCardShadeControl('home-hw-dues', null, duesBody, zh)
      )
    ),
    duesBody
  );
  if (!hwOpen.length) {
    duesBody.appendChild(el('span', {
      className: 'cmdk__meta',
      text: hwOpenAll.length > 0
        ? (zh ? '当前作业已在此处隐藏。' : 'Homework items hidden for now.')
        : (zh ? '暂无未完成作业。添加作业后即可在此处管理截止、附件并开始专注。' : 'No pending homework due. Add homework above to manage due dates, files, and Focus here.')
    }));
  } else {
    for (const hw of hwOpen.slice(0, 6)) {
      const diff = hw.dueDate ? u.diffDays(today, hw.dueDate) : 99;
      const tp = resolveDeskTitleParts(store, hw, 52);
      const key = deskItemKey(hw);
      duesBody.appendChild(makeDoubleLineDeskRow(
        [
          makeDoneCheck(hw, store, redraw),
          makeSubjectBadge(store, hw.subjectId, tp.subjectName),
          hw.raw?.category && hw.raw.category !== 'homework'
            ? el('span', { className: 'chip', style: chipTruncStyle, text: catLabel(hw.raw.category, zh) })
            : null,
          makeDeskTitleSpan(tp.display, tp.full)
        ],
        [
          el('span', {
            className: diff < 0 || diff === 0 ? 'chip chip--danger' : 'chip',
            style: chipTruncStyle,
            text: formatDueBadgeText(u, today, hw.dueDate, zh)
          }),
          makeDeskDismissBtn(key, tp.display, zh, dismissState, redraw)
        ],
        [
          hw.estMinutes ? el('span', { className: 'mono cmdk__meta', style: { flexShrink: '0' }, text: `${hw.estMinutes}m` }) : null,
          createTaskTimeAddControls(hw, redraw)
        ],
        [
          ...makeHomeAttachmentControls(hw, store, zh, redraw),
          makeFocusBtn(hw, zh, 'home-start-focus-btn')
        ]
      ));
    }
  }

  // Row Group 2: Important Stuff (Urgent/Important tasks, Exams/ICTA, Events)
  const impBody = el('div', { className: 'stack', style: { gap: '6px', width: '100%', minWidth: 0 } });
  const impCard = el('div', { className: 'card card--quiet stack', 'data-testid': 'home-important', style: cardStyle },
    el('div', { className: 'row row--between row--wrap', style: headStyle },
      el('strong', { text: zh ? '重要事项' : 'Important' }),
      el('div', { className: 'row', style: { gap: '5px' } },
        el('button', {
          type: 'button',
          className: 'btn btn--xs btn--ghost',
          style: { maxWidth: '100%' },
          text: zh ? '决断 →' : 'Decisions →',
          onClick: () => ctx.navigate?.('today')
        }),
        createCardShadeControl('home-important', null, impBody, zh)
      )
    ),
    impBody
  );
  if (!importantItems.length && !dueEvents.length) {
    impBody.appendChild(el('span', { className: 'cmdk__meta', text: zh ? '暂无考试、重要优先或加急事项。' : 'No urgent items, exams, or priority alerts.' }));
  } else {
    for (const tk of importantItems.slice(0, 4)) {
      const catTag = tk.kind === 'homework' && (tk.raw?.category === 'exam' || tk.raw?.category === 'test')
        ? catLabel(tk.raw.category, zh)
        : (tk.hwPriority === 'ui' ? t('pri_ui') : (tk.dueDate && tk.dueDate < today ? t('overdue') : t('pri_i')));
      const tp = resolveDeskTitleParts(store, tk, 42);
      const key = deskItemKey(tk);
      impBody.appendChild(makeDeskRow(
        [
          makeDoneCheck(tk, store, redraw),
          el('span', { className: 'chip chip--danger', style: chipTruncStyle, text: catTag }),
          makeSubjectBadge(store, tk.subjectId, tp.subjectName),
          makeDeskTitleSpan(tp.display, tp.full)
        ],
        [
          tk.dueDate ? el('span', { className: 'cmdk__meta mono', style: { flexShrink: '0' }, text: formatDueBadgeText(u, today, tk.dueDate, zh) }) : null,
          makeFocusBtn(tk, zh),
          makeDeskDismissBtn(key, tp.display, zh, dismissState, redraw)
        ]
      ));
    }
    for (const { ev, dayK } of dueEvents.slice(0, 2)) {
      const evTitle = formatDeskTaskTitle(ev.title || 'Event', { maxChars: 44 });
      const key = `event:${ev.id}`;
      impBody.appendChild(makeDeskRow(
        [
          makeDeskTitleSpan(evTitle, ev.title || 'Event')
        ],
        [
          el('span', { className: 'cmdk__meta mono', style: { flexShrink: '0' }, text: `${dayK === today ? t('today') : t('tomorrow')}${ev.time ? ` · ${ev.time}` : ''}` }),
          el('button', {
            type: 'button',
            className: 'btn btn--xs btn--soft',
            style: { flexShrink: '0' },
            text: zh ? '查看' : 'Open',
            onClick: () => ctx.navigate?.('today')
          }),
          makeDeskDismissBtn(key, evTitle, zh, dismissState, redraw)
        ]
      ));
    }
  }

  const hiddenKeys = new Set(sessionHiddenKeys);
  for (const k of Object.keys(dismissState.never)) {
    if (dismissState.never[k]) hiddenKeys.add(k);
  }
  const hiddenCount = hiddenKeys.size;
  const restoreBar = hiddenCount > 0
    ? el('div', { style: { display: 'flex', justifyContent: 'flex-end', width: '100%' } },
      el('button', {
        type: 'button',
        className: 'btn btn--xs btn--ghost',
        'data-testid': 'home-desk-restore-hidden',
        text: zh ? `恢复已隐藏 (${hiddenCount})` : `Restore hidden (${hiddenCount})`,
        onClick: () => {
          restoreAllDeskItems();
          playUiTick();
          redraw();
        }
      })
    )
    : null;

  container.appendChild(el('div', {
    'data-testid': 'home-below-omnibar',
    className: 'stack',
    style: { width: '100%', minWidth: 0 }
  },
  el('div', {
    style: { display: 'flex', flexDirection: 'column', gap: '8px', width: '100%', minWidth: 0 }
  }, duesFocusCard, impCard, restoreBar)));
}
