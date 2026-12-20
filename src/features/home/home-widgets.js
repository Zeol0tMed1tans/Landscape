/**
 * @fileoverview Live Interactive Home Widgets (hydrated lazily inside dist/study.js).
 * Upgrades Home widget bento cards from static summaries into live metrics + 1-tap actions.
 */
import { clear, el } from '../../ui/dom.js';
import { icon } from '../../ui/icons.js';
import { getStore, getU } from '../../core/env.js';
import { isZh } from '../../core/i18n.js';
import { getHomeWidgets, getManifestLabel } from '../../core/widget-registry.js';
import { computeEffortBudget, setTaskDone } from '../../core/tasks.js';
import { getTaskWorkflowStatus } from '../tasks/task-workflow.js';
import { getFocusSnapshot, startFocusTask } from '../../ui/focus-dock.js';
import { showToast } from '../../ui/toast.js';
import { getShsidGpa } from '../../core/env.js';
import { renderContextualTipBanner } from '../../ui/contextual-tips.js';
import { openWidgetCustomizer } from '../../ui/widget-customizer.js';

function clockMin(s) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(s || ''));
  return m ? Number(m[1]) * 60 + Number(m[2]) : -1;
}

function findNextLesson(store, u) {
  try {
    const today = u?.today ? u.today() : '';
    const lessons = store?.lessonsFor?.(today) || [];
    const now = new Date();
    const cur = now.getHours() * 60 + now.getMinutes();
    let best = null;
    for (const l of lessons) {
      const st = clockMin(l.start);
      const en = clockMin(l.end);
      if (en >= cur && (!best || st < best.st)) {
        best = {
          st,
          start: l.start || '',
          end: l.end || '',
          room: l.room || '',
          subject: store?.subjectName?.(l.subjectId) || (l.subject?.name || ''),
          live: st <= cur && en >= cur,
          inMin: Math.max(0, st - cur)
        };
      }
    }
    return best;
  } catch {
    return null;
  }
}

export function renderLiveHomeWidgets(gridEl, ctx = {}) {
  const store = getStore();
  const u = getU();
  if (!gridEl || !store) return;
  const zh = isZh();
  const list = getHomeWidgets(store);
  clear(gridEl);

  const openHw = (store.all('homework') || []).filter((x) => x && !x._del && !x.done && x.status !== 'done');
  const openTd = (store.all('todos') || []).filter((x) => x && !x._del && !x.done && x.status !== 'done');
  const allOpen = [...openHw, ...openTd];

  list.forEach((m) => {
    const card = el('div', {
      className: 'home-widget-card',
      role: 'button',
      tabindex: '0',
      'data-testid': `home-widget-${m.id}`,
      onClick: (ev) => {
        if (ev.target?.closest?.('button,input')) return;
        ctx.navigate?.(m.view, m.sub || '');
      },
      onKeydown: (ev) => {
        if ((ev.key === 'Enter' || ev.key === ' ') && ev.target === card) {
          ev.preventDefault();
          ctx.navigate?.(m.view, m.sub || '');
        }
      }
    },
    el('div', 'home-widget-card__head',
      el('span', { className: 'home-widget-card__ico' }, icon(m.icon, 15)),
      el('span', { className: 'home-widget-card__title', text: getManifestLabel(m, zh) })
    ));

    if (m.id === 'today') {
      const budget = computeEffortBudget(u?.today?.() || '', undefined, { store, u });
      const cap = Math.max(30, Number(budget?.capMins || 90));
      const planned = Math.max(0, Number(budget?.openMins || 0));
      const pct = Math.min(100, Math.round((planned / cap) * 100));
      card.appendChild(el('span', { className: 'home-widget-card__metric', text: `${planned} / ${cap}m` }));
      card.appendChild(el('div', { className: 'progress home-today-prog', style: { height: '6px', borderRadius: '999px' } },
        el('div', { className: 'progress__fill', style: { width: `${pct}%`, height: '100%', borderRadius: '999px' } })
      ));
      const top = allOpen[0];
      if (top) {
        card.appendChild(el('div', 'row row--between',
          el('span', { className: 'home-widget-card__meta', text: top.title || '' }),
          el('button', {
            type: 'button',
            className: 'btn btn--xs btn--soft',
            text: zh ? '专注' : 'Focus',
            onClick: () => startFocusTask({ id: top.id, title: top.title, collection: top.subjectId ? 'homework' : 'todos', minutes: top.estMinutes || 25 })
          })
        ));
      } else {
        card.appendChild(el('span', { className: 'home-widget-card__meta', text: zh ? '今日节奏充裕' : 'Clear pace today' }));
      }
    } else if (m.id === 'tasks') {
      const top2 = allOpen.slice(0, 2);
      card.appendChild(el('span', { className: 'home-widget-card__metric', text: `${allOpen.length}` }));
      if (!top2.length) {
        card.appendChild(el('span', { className: 'home-widget-card__meta', text: zh ? '全部已完成' : 'All caught up' }));
      } else {
        for (const item of top2) {
          const undoRef = { fn: null };
          const chk = el('button', {
            type: 'button',
            className: 'px-check',
            'aria-label': zh ? '标记完成' : 'Complete task',
            onClick: () => {
              undoRef.fn = setTaskDone(item, true, { store });
              showToast(zh ? `已完成：${item.title}` : `Done: ${item.title}`, 'ok', {
                label: zh ? '撤销' : 'Undo',
                onClick: () => {
                  if (typeof undoRef.fn === 'function') undoRef.fn();
                  else setTaskDone(item, false, { store });
                  ctx.onMutate?.();
                }
              });
              ctx.onMutate?.();
            }
          });
          card.appendChild(el('div', { className: 'row', style: { gap: '7px', minWidth: '0' } },
            chk,
            el('span', { className: 'home-widget-card__meta', style: { flex: '1 1 auto' }, text: item.title || '' })
          ));
        }
      }
    } else if (m.id === 'timetable') {
      const next = findNextLesson(store, u);
      card.appendChild(el('span', { className: 'home-widget-card__metric', text: next ? next.start : (zh ? '已下课' : 'Clear') }));
      card.appendChild(el('span', {
        className: 'home-widget-card__meta',
        text: next
          ? `${next.subject}${next.room ? ` · ${next.room}` : ''}${next.live ? (zh ? ' (进行中)' : ' (Live)') : ` (${next.inMin}m)`}`
          : (zh ? '今日无更多课程' : 'No more classes today')
      }));
    } else if (m.id === 'notes') {
      const allNotes = [...(store.all('folio_note') || []), ...(store.all('notes') || [])]
        .filter((n) => n && !n._del && !n.unspoken)
        .sort((a, b) => Number(b.updated || b.updatedAt || 0) - Number(a.updated || a.updatedAt || 0));
      const latest = allNotes[0];
      card.appendChild(el('span', { className: 'home-widget-card__metric', text: `${allNotes.length}` }));
      card.appendChild(el('span', {
        className: 'home-widget-card__meta',
        text: latest ? (latest.title || (zh ? '无标题笔记' : 'Untitled')) : (zh ? '点击新建笔记' : 'Start a fresh note')
      }));
    } else if (m.id === 'tool_gpa') {
      const G = getShsidGpa();
      let gpaText = '—';
      let sub = zh ? '打开 GPA 计算器' : 'Grades & GPA';
      try {
        const raw = store.settings()?.gpaModel;
        if (G && raw) {
          const calc = G.computeState(G.sanitizeState(raw));
          const sem = calc?.semesters?.[calc.activeSemester || 's1'] || calc?.semesters?.s1;
          if (sem && typeof sem.weighted === 'number' && !Number.isNaN(sem.weighted)) {
            gpaText = sem.weighted.toFixed(2);
            sub = typeof sem.unweighted === 'number' ? `UW ${sem.unweighted.toFixed(2)}` : sub;
          }
        }
      } catch (_) {}
      card.appendChild(el('span', { className: 'home-widget-card__metric', text: gpaText }));
      card.appendChild(el('span', { className: 'home-widget-card__meta', text: sub }));
    } else if (m.id === 'tool_focus') {
      const todayKey = u?.today ? u.today() : '';
      const mins = (store.all('studySessions') || [])
        .filter((s) => s && !s._del && String(s.date || s.day || '').slice(0, 10) === todayKey)
        .reduce((sum, s) => sum + Number(s.minutes || s.durationMin || 0), 0);
      const focusRunning = Boolean(getFocusSnapshot?.()?.running);
      card.appendChild(el('div', 'row row--between',
        el('div', 'row',
          focusRunning ? icon('progressRing', 15) : null,
          el('span', { className: 'home-widget-card__metric', text: `${mins}m` })
        ),
        el('button', {
          type: 'button',
          className: 'btn btn--xs btn--primary',
          'aria-label': zh ? '启动 25 分钟专注' : 'Start 25m focus',
          onClick: () => startFocusTask({ id: `quick_${Date.now()}`, title: zh ? '自由专注' : 'Focus session', estMinutes: 25 })
        }, icon('play', 12), el('span', { text: '25m' }))
      ));
      card.appendChild(el('span', { className: 'home-widget-card__meta', text: focusRunning ? (zh ? '专注进行中' : 'Session running') : (zh ? '今日已记录' : 'Logged today') }));
    } else if (m.id === 'tool_countdown') {
      const todayKey = u?.today ? u.today() : '';
      const items = (store.all('countdowns') || []).filter((c) => c && !c._del && c.date >= todayKey).sort((a, b) => a.date.localeCompare(b.date));
      const nearest = items[0];
      const days = nearest && u?.diffDays ? u.diffDays(todayKey, nearest.date) : null;
      card.appendChild(el('span', { className: 'home-widget-card__metric', text: days !== null ? `${days}d` : '—' }));
      card.appendChild(el('span', { className: 'home-widget-card__meta', text: nearest ? (nearest.title || nearest.name || nearest.date) : (zh ? '暂无倒计时' : 'No upcoming dates') }));
    } else {
      card.appendChild(el('span', { className: 'home-widget-card__meta', text: zh ? '点击打开工具' : 'Open tool' }));
    }

    gridEl.appendChild(card);
  });
}

export function computeHomeContextStats(store, u) {
  const todayKey = u?.today ? u.today() : '';
  const tmwKey = u?.addDays && todayKey ? u.addDays(todayKey, 1) : '';
  const hw = (store?.all?.('homework') || []).filter((x) => x && !x._del);
  const td = (store?.all?.('todos') || []).filter((x) => x && !x._del);
  const all = [...hw, ...td];
  const open = all.filter((x) => !x.done && x.status !== 'done');
  const dueToday = open.filter((x) => x.dueDate === todayKey).length;
  const dueTomorrow = open.filter((x) => tmwKey && x.dueDate === tmwKey).length;
  const overdue = open.filter((x) => x.dueDate && todayKey && x.dueDate < todayKey).length;
  const done = all.filter((x) => x.done || x.status === 'done').length;
  const inProgress = open.filter((x) => getTaskWorkflowStatus(x) === 'in_progress').length;
  const correction = open.filter((x) => getTaskWorkflowStatus(x) === 'correction').length;
  const nextLesson = findNextLesson(store, u);
  return { open: open.length, dueToday, dueTomorrow, overdue, done, inProgress, correction, nextLesson };
}

export function renderHomeRail(slots = {}, ctx = {}) {
  const store = getStore();
  const u = getU();
  const zh = isZh();
  const s = computeHomeContextStats(store, u);

  if (slots.tipSlot) {
    clear(slots.tipSlot);
    slots.tipSlot.appendChild(renderContextualTipBanner('home', {
      onAction: () => openWidgetCustomizer(store, () => ctx.onMutate?.(), 'sidebar')
    }));
  }

  if (slots.chipsEl) {
    clear(slots.chipsEl);
    slots.chipsEl.appendChild(el('button', {
      type: 'button',
      className: 'cover-chip',
      'data-testid': 'cover-chip-today',
      onClick: () => (s.dueToday > 0 ? ctx.navigate?.('tasks') : ctx.focusOmni?.())
    }, icon('today', 13), el('span', { text: zh ? `${s.dueToday} 项今日截止` : `${s.dueToday} due today` })));
    slots.chipsEl.appendChild(el('button', {
      type: 'button',
      className: 'cover-chip',
      'data-testid': 'cover-chip-inprogress',
      onClick: () => ctx.navigate?.('tasks', 'board')
    }, icon('progressRing', 13), el('span', { text: zh ? `${s.inProgress} 项进行中` : `${s.inProgress} in progress` })));
    slots.chipsEl.appendChild(el('button', {
      type: 'button',
      className: 'cover-chip',
      'data-testid': 'cover-chip-correction',
      onClick: () => ctx.navigate?.('tasks', 'correction')
    }, icon('correction', 13), el('span', { text: zh ? `${s.correction} 项待订正` : `${s.correction} in correction` })));
    slots.chipsEl.appendChild(el('button', {
      type: 'button',
      className: 'cover-chip',
      'data-testid': 'cover-chip-next',
      onClick: () => ctx.navigate?.('timetable')
    },
    icon(s.nextLesson?.live ? 'progressRing' : 'timetable', 13),
    el('span', {
      text: s.nextLesson
        ? (zh ? `下节 · ${s.nextLesson.subject} ${s.nextLesson.start}` : `Next · ${s.nextLesson.subject} ${s.nextLesson.start}`)
        : (zh ? '今日无更多课程' : 'No more classes today')
    })));
  }

  if (slots.kpiEl) {
    clear(slots.kpiEl);
    const items = [
      ['circle', String(s.open), zh ? '待办' : 'Open', '', () => ctx.navigate?.('tasks')],
      ['today', String(s.dueToday), zh ? '今日' : 'Due Today', '', () => ctx.navigate?.('today')],
      ['alert', String(s.overdue), zh ? '逾期' : 'Overdue', s.overdue > 0 ? 'kpi-tile--warn' : '', () => ctx.navigate?.('tasks')],
      ['checkCircle', String(s.done), zh ? '已完成' : 'Done', s.done > 0 ? 'kpi-tile--ok' : '', () => ctx.navigate?.('tasks', 'done')]
    ];
    for (const [ic, val, lbl, cls, fn] of items) {
      slots.kpiEl.appendChild(el('button', { type: 'button', className: `kpi-tile ${cls}`.trim(), onClick: fn },
        el('span', { className: 'kpi-tile__val', text: val }),
        el('span', { className: 'kpi-tile__lbl row', style: { gap: '5px' } }, icon(ic, 12), el('span', { text: lbl }))));
    }
  }

  if (slots.nextCardBody) {
    clear(slots.nextCardBody);
    if (s.nextLesson) {
      slots.nextCardBody.appendChild(el('div', { className: 'display-num', style: { fontSize: '20px', fontWeight: '600' }, text: s.nextLesson.subject || (zh ? '课程' : 'Class') }));
      slots.nextCardBody.appendChild(el('div', { className: 'home-widget-card__meta', text: `${s.nextLesson.start}${s.nextLesson.room ? ` · ${s.nextLesson.room}` : ''}` }));
    } else {
      slots.nextCardBody.appendChild(el('div', { className: 'home-widget-card__meta', text: zh ? '今日课程已结束。' : 'All classes finished for today.' }));
    }
  }
}
