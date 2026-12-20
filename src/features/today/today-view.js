/**
 * @fileoverview Today Command Center — Default V10 Home View.
 * Grounded in Zeigarnik Effect, Implementation Intentions, and Self-Compassion:
 * Now/Up Next Class Card + Weight of Tonight Strip + 1-Tap Unresolved Decision +
 * Tonight's Top 3 + Interactive Week Strip & Month Drawer.
 */
import { clear, el, patchKeyedList } from '../../ui/dom.js';
import { icon } from '../../ui/icons.js';
import { isZh, t } from '../../core/i18n.js';
import { st } from '../study/study-i18n.js';
import { getStore, getSync, getU } from '../../core/env.js';
import { computeEffortBudget, formatCapLabel, getUnifiedTasks, parseCustomCapDuration, rescheduleOverdue, setTaskDone } from '../../core/tasks.js';
import { getSilencePref, setSilencePref } from '../../core/theme.js';
import { resolveEffortHorizon } from '../../core/usage-log.js';
import { getChunk } from '../../core/chunks.js';
import { ensureStudyLoaded } from '../../core/loader.js';
import { renderQuickCapture, renderTaskRow } from '../tasks/task-ui.js';
import { showToast } from '../../ui/toast.js';
import { openDialog } from '../../ui/dialog.js';
import { getNextUpcomingAlarm } from '../../core/alarms.js';
import { openAlarmPanelLazy } from '../../ui/alarm-stub.js';
import { createPixelIcon } from '../../ui/pixel-icons.js';
import { flyCapsuleToTarget } from '../../ui/tag-drag.js';
import { startFocusTask } from '../../ui/focus-dock.js';
import { getComputeClient } from '../../core/compute-client.ts';
import { buildScheduleInputFromStore, computeAdaptiveSchedule } from '../../planner/scheduler.ts';
import { createCardShadeControl } from '../../ui/card-shade.js';
import { openHolidaysManagerModal } from '../../ui/holidays-modal.js';
import { renderContextualTipBanner } from '../../ui/contextual-tips.js';

let selectedDay = '';
let showMonth = false;
let monthCursor = '';
let lastTodayKey = '';
let todayMode = 'today';

export function resetTodayState() {
  selectedDay = '';
  showMonth = false;
  monthCursor = '';
  lastTodayKey = '';
  todayMode = 'today';
}

function parseHmMin(hhmm) {
  const m = String(hhmm || '').match(/^(\d{1,2}):(\d{2})/);
  if (!m) return NaN;
  return Number(m[1]) * 60 + Number(m[2]);
}

function buildNowCard(today) {
  const store = getStore();
  const cur = store.currentPeriod?.();
  const nxt = store.nextPeriod?.();
  const lessons = store.lessonsFor?.(today) || [];
  const nowM = Math.floor(new Date().getHours() * 60 + new Date().getMinutes());

  const card = el('div', 'hero-now card--quiet');
  if (cur?.entry) {
    const subj = store.subjectName(cur.subjectId || cur.entry.subjectId) || cur.entry.subjectName || '';
    const endMin = parseHmMin(cur.end || cur.period?.end);
    const rem = Number.isFinite(endMin) ? Math.max(1, endMin - nowM) : 1;
    card.appendChild(el('span', { className: 'hero-now__eyebrow row', style: { gap: '6px' } }, icon('progressRing', 13), el('span', { text: st('now_eyebrow') })));
    card.appendChild(el('div', { className: 'hero-now__title', text: subj }));
    card.appendChild(el('div', {
      className: 'hero-now__meta',
      text: st('ends_in', { m: rem, room: cur.room || cur.entry.room || '—' })
    }));
  } else if (nxt?.entry) {
    const subj = store.subjectName(nxt.subjectId || nxt.entry.subjectId) || nxt.entry.subjectName || '';
    const startMin = parseHmMin(nxt.start || nxt.period?.start);
    const wait = Number.isFinite(startMin) ? Math.max(1, startMin - nowM) : 1;
    card.appendChild(el('span', { className: 'hero-now__eyebrow', text: st('up_next_eyebrow') }));
    card.appendChild(el('div', { className: 'hero-now__title', text: subj }));
    card.appendChild(el('div', {
      className: 'hero-now__meta',
      text: st('starts_in', { m: wait, room: nxt.room || nxt.entry.room || '—' })
    }));
  } else {
    card.appendChild(el('span', { className: 'hero-now__eyebrow', text: lessons.length ? t('today') : st('no_classes_today') }));
    card.appendChild(el('div', { className: 'hero-now__title', text: st('after_school_title') }));
    card.appendChild(el('div', { className: 'hero-now__meta', text: st('after_school_sub') }));
  }
  const nextBell = getNextUpcomingAlarm();
  if (nextBell) {
    card.appendChild(el('button', {
      type: 'button',
      className: 'chip alarm-today-pill',
      'data-testid': 'today-next-bell',
      onClick: () => openAlarmPanelLazy()
    }, icon('clock', 15), el('span', { text: `${st('alarm_next_bell')}: ${nextBell.time} · ${nextBell.shortTitle}` })));
  }
  return card;
}

function buildBudgetCard(budget, onRefresh, horizon = 'today') {
  const store = getStore();
  const u = getU();
  const pct = Math.min(100, Math.round(budget.ratio * 100));
  const fillCls = budget.status === 'heavy' ? 'progress__fill is-over'
    : budget.status === 'steady' ? 'progress__fill is-warn' : 'progress__fill';

  const PRESETS = [60, 90, 120, 180];
  const isCustomActive = !PRESETS.includes(budget.capMins);
  const caps = PRESETS.map((m) => el('button', {
    type: 'button',
    className: `chip${budget.capMins === m ? ' is-active' : ''}`,
    text: m >= 60 && m % 60 === 0 ? `${m / 60}h` : `${m}m`,
    onClick: () => {
      store.setSettings({ dailyCapMins: m });
      onRefresh();
    }
  }));

  const customInp = el('input', {
    type: 'text',
    className: 'input mono',
    'data-testid': 'budget-custom-input',
    value: isCustomActive ? formatCapLabel(budget.capMins) : '',
    placeholder: st('budget_custom_ph'),
    style: { width: '88px', minHeight: '26px', padding: '2px 6px', fontSize: '12px' }
  });
  const submitCustom = () => {
    const mins = parseCustomCapDuration(customInp.value);
    if (mins === null) {
      showToast(st('budget_custom_err'), 'warn');
      customInp.focus?.();
      return;
    }
    store.setSettings({ dailyCapMins: mins });
    onRefresh();
  };
  const customForm = el('div', {
    className: 'row',
    'data-testid': 'budget-custom-form',
    style: { gap: '4px', marginTop: '4px' }
  },
    customInp,
    el('button', {
      type: 'button',
      className: 'btn btn--xs btn--primary',
      'data-testid': 'budget-custom-apply',
      'aria-label': t('done'),
      title: t('done'),
      onClick: submitCustom
    }, icon('check', 13))
  );
  customForm.hidden = true;
  customInp.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); submitCustom(); }
    else if (e.key === 'Escape') { customForm.hidden = true; }
  });

  const customBtn = el('button', {
    type: 'button',
    className: `chip${isCustomActive ? ' is-active' : ''}`,
    'data-testid': 'budget-custom-chip',
    text: isCustomActive ? formatCapLabel(budget.capMins) : st('budget_custom'),
    onClick: () => {
      customForm.hidden = !customForm.hidden;
      if (!customForm.hidden) {
        customInp.focus?.();
        customInp.select?.();
      }
    }
  });

  const titleKey = horizon === 'today' ? 'budget_title_today' : 'budget_title';
  const statusKey = horizon === 'today' && (budget.status === 'clear' || budget.status === 'steady')
    ? `budget_${budget.status}_today`
    : `budget_${budget.status}`;

  return el('div', 'card card--quiet card--pad budget-card',
    el('div', 'budget-card__row',
      el('strong', { 'data-testid': 'budget-title', text: st(titleKey) }),
      el('span', { className: 'mono', text: `${u.fmtMinutes(budget.openMins)} / ${u.fmtMinutes(budget.capMins)}` })
    ),
    el('div', 'progress', el('div', { className: fillCls, style: { width: `${pct}%` } })),
    el('div', 'budget-card__row',
      el('span', { className: 'cmdk__meta', text: st(statusKey) }),
      el('div', { className: 'chips' }, ...caps, customBtn)
    ),
    customForm,
    el('div', 'row row--between',
      el('span', { className: 'cmdk__meta', text: st('digest_title') }),
      el('span', { className: 'chip chip--ok', text: st('digest_val', { mins: budget.weekFocusMins, done: budget.completedCount }) })
    )
  );
}

function buildForgivenessBanner(overdueCount, onRefresh, horizon = 'today') {
  const store = getStore();
  const u = getU();
  const today = u.today();
  const tomorrow = u.addDays(today, 1);

  const move = (targetDay) => {
    const res = rescheduleOverdue(targetDay, { store, u });
    onRefresh();
    if (res.count > 0) {
      globalThis.__notifyStudyValley?.('forgiven');
      showToast(st('forgive_moved', { n: res.count }), 'ok', {
        label: t('undo'),
        onClick: () => {
          res.undo();
          onRefresh();
        }
      });
    }
  };

  const forgetAll = () => {
    const overdue = getUnifiedTasks({ includeDone: false }, { store }).filter((tk) => tk.dueDate && tk.dueDate < today);
    const undos = overdue.map((tk) => setTaskDone(tk, true, { store }));
    onRefresh();
    if (undos.length) {
      showToast(t('toast_deleted'), 'ok', {
        label: t('undo'),
        onClick: () => { undos.forEach((fn) => fn()); onRefresh(); }
      });
    }
  };

  return el('div', 'card card--pad forgiveness-card stack',
    el('div', { className: 'card__title', text: st('forgive_title', { n: overdueCount }) }),
    el('p', { className: 'cmdk__meta', text: st(horizon === 'today' ? 'forgive_sub_today' : 'forgive_sub') }),
    el('div', 'row row--wrap',
      el('button', {
        type: 'button',
        className: 'btn btn--sm btn--primary',
        'data-testid': 'forgive-today-btn',
        text: st(horizon === 'today' ? 'forgive_today' : 'forgive_tonight'),
        onClick: () => move(today)
      }),
      el('button', { type: 'button', className: 'btn btn--sm', text: st('forgive_tomorrow'), onClick: () => move(tomorrow) }),
      el('button', { type: 'button', className: 'btn btn--sm btn--ghost', 'data-testid': 'forgive-forget-btn', text: isZh() ? '删除逾期项' : 'Delete Overdue', onClick: forgetAll })
    )
  );
}

function buildAdaptivePlanCard(today, store, u, onRefresh) {
  const zh = isZh();
  const openTasks = getUnifiedTasks({ includeDone: false }, { store });
  const openByKey = new Map();
  for (const tk of openTasks) {
    openByKey.set(`${tk.kind}:${tk.id}`, tk);
    openByKey.set(tk.id, tk);
  }
  const allTodayPlans = (store.all('plans') || []).filter((p) => p && !p._del && p.dayKey === today);
  const validPlans = [];
  const orphanPlans = [];
  for (const p of allTodayPlans) {
    const live = p.taskId ? (openByKey.get(`${p.taskKind || 'homework'}:${p.taskId}`) || openByKey.get(p.taskId)) : null;
    if (live) {
      validPlans.push({
        ...p,
        title: live.title || p.title,
        subjectId: live.subjectId ?? p.subjectId ?? ''
      });
    } else {
      orphanPlans.push(p);
    }
  }
  let purgedOrphans = false;
  for (const p of orphanPlans) {
    if (p.autoAdaptive) {
      store.remove('plans', p.id);
      purgedOrphans = true;
    }
  }
  if (purgedOrphans) getSync()?.now?.();

  const plannedMinsByKey = new Map();
  for (const p of validPlans) {
    const key = `${p.taskKind || 'homework'}:${p.taskId}`;
    plannedMinsByKey.set(key, (plannedMinsByKey.get(key) || 0) + (Number(p.minutes) || 0));
  }
  let plansFresh = validPlans.length > 0 && orphanPlans.length === 0;
  if (plansFresh) {
    for (const tk of openTasks) {
      if (!tk.dueDate || tk.dueDate <= today) {
        if (!plannedMinsByKey.has(`${tk.kind}:${tk.id}`)) { plansFresh = false; break; }
      }
    }
  }
  if (plansFresh) {
    for (const [key, pm] of plannedMinsByKey.entries()) {
      const tk = openByKey.get(key);
      const est = Number(tk?.estMinutes) || 25;
      if (Math.abs(pm - est) >= 5) { plansFresh = false; break; }
    }
  }

  const previewOut = plansFresh
    ? { blocks: validPlans, todayBlocks: validPlans.slice().sort((a, b) => (a.startMin || 0) - (b.startMin || 0)), overloadMins: 0, suggestions: [] }
    : computeAdaptiveSchedule(buildScheduleInputFromStore(store, u));

  const todayBlocks = (previewOut.todayBlocks || []).slice(0, 8);
  const reflowBtn = el('button', {
    type: 'button',
    className: 'btn btn--xs btn--primary',
    'data-testid': 'today-reflow-btn',
    text: zh ? '重决时序' : 'Redecide Hours',
    onClick: async () => {
      reflowBtn.disabled = true;
      try {
        const input = buildScheduleInputFromStore(store, u);
        const out = await getComputeClient().planSchedule(input);
        const prevPlans = (store.all('plans') || []).filter((p) => p && !p._del).map((p) => ({ ...p }));
        const addedIds = [];
        for (const oldP of prevPlans) store.remove('plans', oldP.id);
        for (const blk of out.blocks || []) {
          const added = store.add('plans', { ...blk, autoAdaptive: true });
          if (added?.id) addedIds.push(added.id);
        }
        const scheduledSet = new Set((out.todayBlocks || []).map((b) => `${b.taskKind}:${b.taskId}`));
        const tomorrow = u.addDays(today, 1);
        const shifted = [];
        for (const col of ['homework', 'todos']) {
          const kind = col === 'todos' ? 'todo' : 'homework';
          for (const tk of store.all(col) || []) {
            if (!tk || tk._del || tk.done) continue;
            const due = tk.dueDate || tk.due || '';
            if (due && due < today && !scheduledSet.has(`${kind}:${tk.id}`)) {
              shifted.push({ col, id: tk.id, prevDueDate: tk.dueDate, prevDue: tk.due });
              store.patch(col, tk.id, { dueDate: tomorrow, due: tomorrow });
            }
          }
        }
        store.flush?.();
        onRefresh();
        showToast(
          zh ? `已重决 ${out.todayBlocks.length} 个时辰` : `Redecided ${out.todayBlocks.length} hours`,
          'ok',
          {
            label: t('undo'),
            onClick: () => {
              for (const nid of addedIds) store.remove('plans', nid);
              for (const oldP of prevPlans) {
                const { id: _oldId, ...rest } = oldP;
                store.add('plans', rest);
              }
              for (const sh of shifted) {
                store.patch(sh.col, sh.id, { dueDate: sh.prevDueDate || '', due: sh.prevDue || '' });
              }
              onRefresh();
            }
          }
        );
      } finally {
        reflowBtn.disabled = false;
      }
    }
  });

  const rows = todayBlocks.length
    ? todayBlocks.map((b) => el('div', { className: 'kv-row', 'data-testid': 'adaptive-plan-block' },
        el('div', null,
          el('strong', { text: `${b.title}${b.partLabel ? ` (${b.partLabel})` : ''}` }),
          el('div', { className: 'cmdk__meta mono', text: `${b.startTime}–${b.endTime} · ${b.minutes}m` })
        ),
        el('button', {
          type: 'button',
          className: 'btn btn--xs btn--soft',
          text: zh ? '▶ 专注' : '▶ Focus',
          onClick: () => startFocusTask({
            id: b.taskId,
            kind: b.taskKind || 'homework',
            title: b.title,
            subjectId: b.subjectId || '',
            estMinutes: b.minutes || 25
          })
        })
      ))
    : [el('div', { className: 'cmdk__meta', text: zh ? '暂无待决时序，点击「重决时序」推演今日。' : 'No hours queued today — select Redecide Hours to project.' })];

  const metaChips = el('div', 'row row--wrap',
    plansFresh ? el('span', { className: 'chip chip--ok', text: zh ? '日程已就绪' : 'Schedule Ready' }) : null,
    previewOut.overloadMins > 0
      ? el('span', { className: 'chip chip--danger', text: zh ? `过重 +${previewOut.overloadMins}m` : `Overweight +${previewOut.overloadMins}m` })
      : null
  );

  const bodyEl = el('div', 'stack',
    ...rows,
    ...(previewOut.suggestions || []).slice(0, 1).map((msg) => el('div', { className: 'cmdk__meta', text: msg }))
  );

  return el('div', { className: 'card card--quiet card--pad stack', 'data-testid': 'today-adaptive-plan' },
    el('div', 'card__head',
      el('div', 'card__title', icon('today', 16), el('span', { text: zh ? '推演时序' : 'Predicted Hours' })),
      el('div', 'row', metaChips, reflowBtn, createCardShadeControl('today-predicted', null, bodyEl, zh))
    ),
    bodyEl
  );
}

function openEventDialogLazy(dayKey, onSaved, existingEv = null) {
  const study = getChunk('study');
  if (study?.openEventDialog) {
    study.openEventDialog(dayKey, onSaved, existingEv);
    return;
  }
  ensureStudyLoaded().then((ok) => {
    if (ok) getChunk('study')?.openEventDialog?.(dayKey, onSaved, existingEv);
  });
}

/**
 * Render the Today Command Center view.
 * @param {{ scope: any, navigate: (view: string, sub?: string) => void }} ctx
 */
export function renderTodayView(ctx) {
  const store = getStore();
  const u = getU();
  const today = u.today();
  if (lastTodayKey && lastTodayKey !== today) {
    selectedDay = today;
    monthCursor = today;
  }
  lastTodayKey = today;
  if (!selectedDay || !u.isValidDateKey(selectedDay)) selectedDay = today;
  if (!monthCursor || !u.isValidDateKey(monthCursor)) monthCursor = today;

  const root = el('div', 'stack');
  const topBody = el('div', 'tasklist');
  const seeAllBtn = el('button', {
    type: 'button',
    className: 'btn btn--xs btn--soft',
    onClick: () => ctx.navigate('tasks', 'list')
  });
  const topTitleEl = el('span', { 'data-testid': 'top3-title', text: st('top3_title_today') });
  const topCard = el('div', { className: 'card', 'data-testid': 'today-top-card' },
    el('div', 'card__head',
      el('div', 'card__title', icon('today', 16), topTitleEl),
      seeAllBtn
    ),
    topBody
  );
  const topSig = (tk) => `${tk.kind}|${tk.done ? 1 : 0}|${tk.title}|${tk.dueDate || ''}|${tk.subjectId || ''}|${tk.raw?.category || ''}|${tk.priority || ''}|${tk.estMinutes || 0}|${Array.isArray(tk.raw?.attachments) ? tk.raw.attachments.map((a) => a.id).join(',') : ''}`;

  const rerender = () => {
    clear(root);
    root.appendChild(buildContent());
  };

  function buildContent() {
    const horizon = resolveEffortHorizon(new Date());
    const budget = computeEffortBudget(today, undefined, { store, u });
    const frag = document.createDocumentFragment();
    const silenceOn = getSilencePref();
    const zh = isZh();
    if (ctx?.sub === 'calendar' && todayMode === 'today') {
      todayMode = 'month';
      showMonth = true;
    }
    const qn = budget.topQueue.length;
    topTitleEl.textContent = qn === 0
      ? (zh ? '今日抉择' : 'Decisions')
      : qn === 1
        ? (zh ? '一项抉择' : 'One Decision')
        : qn === 2
          ? (zh ? '两项抉择' : 'Two Decisions')
          : (horizon === 'today' ? st('top3_title_today') : st('top3_title'));

    const modeDefs = [
      ['today', zh ? '今日' : 'Today'],
      ['month', zh ? '月历' : 'Month'],
      ['week', zh ? '周视图' : 'Week'],
      ['agenda', zh ? '议程' : 'Agenda']
    ];
    const modeBar = el('div', { className: 'seg', role: 'tablist', 'data-testid': 'today-mode-bar' },
      ...modeDefs.map(([mId, lbl]) => el('button', {
        type: 'button',
        role: 'tab',
        'data-testid': `today-mode-${mId}`,
        'aria-selected': String(todayMode === mId),
        className: `seg__btn${todayMode === mId ? ' is-active' : ''}`,
        text: lbl,
        onClick: () => {
          todayMode = mId;
          showMonth = (mId === 'month');
          rerender();
        }
      }))
    );

    const jumpTodayBtn = el('button', {
      type: 'button',
      className: 'btn btn--xs btn--soft',
      'data-testid': 'today-jump-btn',
      text: zh ? '回到今天' : 'Today',
      onClick: () => {
        selectedDay = today;
        monthCursor = today.slice(0, 7);
        rerender();
      }
    });

    // Top mode switcher + compact Today jump + Quiet Mode toggle
    frag.appendChild(renderContextualTipBanner('today', {
      onAction: () => openHolidaysManagerModal(rerender)
    }));
    frag.appendChild(el('div', 'vanir-filter-strip',
      el('div', 'row row--wrap', modeBar, jumpTodayBtn),
      el('button', {
        type: 'button',
        className: `btn btn--xs${silenceOn ? ' btn--primary' : ' btn--ghost'}`,
        'data-testid': 'decisions-silence-btn',
        'aria-pressed': String(silenceOn),
        onClick: () => { setSilencePref(!getSilencePref()); rerender(); }
      }, icon('silence', 16), el('span', { text: silenceOn ? (zh ? '免打扰: 开' : 'Quiet: ON') : (zh ? '免打扰' : 'Quiet') }))
    ));

    // Holiday / Next School Day Banner + Holiday Registration & Auto-Deadline Shift Modal
    const holidays = (store.all('holidays') || []).filter((h) => h && !h._del);
    const activeHol = u.holidayOn ? u.holidayOn(today, holidays) : null;
    const nextDay = u.nextSchoolDay ? u.nextSchoolDay(today, holidays) : u.addDays(today, 1);
    frag.appendChild(el('div', { className: 'card card--pad row row--between row--wrap', 'data-testid': 'today-school-day-banner' },
      el('span', {
        className: 'cmdk__meta',
        text: activeHol
          ? (zh ? `假期：${activeHol.name || '休息日'} · 下次上学：${nextDay}（截止日期已自动顺延）` : `Holiday: ${activeHol.name || 'Break'} · Next school day: ${nextDay} (deadlines auto-shifted)`)
          : (zh ? `下次上学：${nextDay}` : `Next school day: ${nextDay}`)
      }),
      el('button', {
        type: 'button',
        className: 'btn btn--xs btn--soft',
        'data-testid': 'today-add-holiday-btn',
        text: zh ? '+ 假期' : '+ Holiday',
        onClick: () => openHolidaysManagerModal(rerender)
      })
    ));

    // Agenda mode: chronological 14-day view
    if (todayMode === 'agenda') {
      const agendaCard = el('div', { className: 'card card--pad stack', 'data-testid': 'today-agenda-view' });
      let any = false;
      for (let i = 0; i < 14; i++) {
        const dk = u.addDays(today, i);
        const hws = store.homeworkFor(dk);
        const evs = store.eventsFor(dk);
        const hol = u.holidayOn ? u.holidayOn(dk, holidays) : null;
        if (!hws.length && !evs.length && !hol) continue;
        any = true;
        agendaCard.appendChild(el('div', 'stack',
          el('strong', { text: `${dk}${hol ? ` · ${hol.name}` : ''}` }),
          ...evs.map((ev) => el('div', { className: 'cmdk__meta', text: `• ${ev.time ? ev.time + ' ' : ''}${ev.title}` })),
          ...hws.map((hw) => el('div', { className: 'cmdk__meta', text: `• ${hw.title} (${store.subjectName(hw.subjectId) || t('quick_hw')})` }))
        ));
      }
      if (!any) agendaCard.appendChild(el('div', { className: 'empty', text: t('task_empty') }));
      frag.appendChild(agendaCard);
      return frag;
    }

    // Top 2-column command grid: Now Card + Weight Strip
    if (todayMode === 'today') {
      frag.appendChild(el('div', 'today-grid',
        buildNowCard(today),
        buildBudgetCard(budget, rerender, horizon)
      ));
    }

    // Long-Horizon Predicted Execution Omen Strip (7 / 14 / 30d window)
    const horizonDays = Number(store.settings()?.foresightHorizonDays) || 14;
    const horizonEnd = u.addDays(today, horizonDays);
    const openH = getUnifiedTasks({ includeDone: false }, { store }).filter((tk) => tk.dueDate && tk.dueDate <= horizonEnd);
    const totalHMin = openH.reduce((acc, tk) => acc + (Number(tk.estMinutes) || 25), 0);
    const horizonExams = (store.all('countdowns') || []).filter((c) => c && !c._del && (!c.date || c.date <= horizonEnd));
    const dueCardsAll = store.all('flashcards').filter((c) => c && !c._del && (!c.nextReview || c.nextReview <= horizonEnd));
    frag.appendChild(el('div', {
      className: 'card card--quiet card--pad row row--between row--wrap',
      'data-testid': 'long-horizon-foresight-strip'
    },
    el('div', 'row',
      icon('chart', 15),
      el('strong', { text: zh ? `${horizonDays}日负荷概览` : `${horizonDays}d Workload Outlook` }),
      el('span', {
        className: 'cmdk__meta',
        text: zh
          ? `${openH.length} 项任务 (${u.fmtMinutes(totalHMin)}) · ${horizonExams.length} 场考试 · ${dueCardsAll.length} 张待复习闪卡`
          : `${openH.length} tasks (${u.fmtMinutes(totalHMin)}) · ${horizonExams.length} upcoming exams · ${dueCardsAll.length} flashcards due`
      })
    ),
    el('button', {
      type: 'button',
      className: 'btn btn--xs btn--ghost',
      text: zh ? '工作量预测 →' : 'Forecast →',
      onClick: () => ctx.navigate('tasks', 'forecast')
    })));

    // Inline Quick-Capture
    frag.appendChild(renderQuickCapture({
      onCreated: (added, flyMeta) => {
        rerender();
        if (flyMeta?.taskKey && flyMeta?.srcRect) {
          const destEl = root.querySelector(`[data-task-key="${flyMeta.taskKey}"]`);
          if (destEl) flyCapsuleToTarget(flyMeta.srcRect, destEl, flyMeta.summary || added?.title || '');
        }
      }
    }));

    // 1-Tap Decision Triage if unresolved burdens exist
    if (budget.overdueCount > 0) {
      frag.appendChild(buildForgivenessBanner(budget.overdueCount, rerender, horizon));
    }

    // Calm #today Remembrance Due Pill when echoes are due
    const dueCards = store.all('flashcards').filter((c) => c && !c._del && (!c.nextReview || c.nextReview <= today));
    if (dueCards.length > 0) {
      frag.appendChild(el('button', {
        type: 'button',
        className: 'btn btn--xs btn--soft',
        'data-testid': 'today-due-recall-pill',
        text: zh ? `待复习闪卡 · ${dueCards.length} 张 →` : `Flashcards Due · ${dueCards.length} →`,
        onClick: () => ctx.navigate('study', 'recall')
      }));
    }

    // Adaptive Study Plan card with [1-Tap Reflow] & Undo
    frag.appendChild(buildAdaptivePlanCard(today, store, u, rerender));

    // Tonight's Top 3 Queue (persistent container + keyed reconciliation keeps untouched task rows stable)
    const allOpenCount = store.stats().open + (store.todoStats?.().open || 0);
    seeAllBtn.textContent = st('see_all_tasks', { n: allOpenCount });
    if (!budget.topQueue.length) {
      patchKeyedList(topBody, [], (tk) => `${tk.kind}:${tk.id}`, () => el('div'));
      topBody.appendChild(el('div', 'empty', icon('check', 24), el('span', { text: t('task_empty') })));
    } else {
      patchKeyedList(
        topBody,
        budget.topQueue,
        (tk) => `${tk.kind}:${tk.id}`,
        (tk) => {
          const r = renderTaskRow(tk, { onMutate: rerender });
          r.setAttribute('data-sig', topSig(tk));
          return r;
        },
        (existingRow, tk) => {
          const ns = topSig(tk);
          if (existingRow.getAttribute?.('data-sig') === ns) return existingRow;
          const r = renderTaskRow(tk, { onMutate: rerender });
          r.setAttribute('data-sig', ns);
          return r;
        }
      );
    }
    frag.appendChild(topCard);

    // 7-Day Week Strip + Expandable Month Calendar Drawer
    const weekStart = u.weekStartKey(selectedDay, store.settings().weekStartMonday !== false);
    const weekDays = [];
    const todosForDay = (dk) => (typeof store.todosFor === 'function'
      ? store.todosFor(dk)
      : store.all('todos').filter((td) => td && !td._del && !td.done && td.dueDate === dk));

    for (let i = 0; i < 7; i++) {
      const k = u.addDays(weekStart, i);
      const hasTask = store.homeworkFor(k).length > 0 || todosForDay(k).length > 0;
      const hasEv = store.eventsFor(k).length > 0;
      const dt = u.fromKey(k);
      weekDays.push(el('button', {
        type: 'button',
        className: `weekstrip__day${k === today ? ' is-today' : ''}${k === selectedDay ? ' is-selected' : ''}`,
        onClick: () => {
          selectedDay = k;
          monthCursor = k;
          rerender();
        }
      },
      el('span', { className: 'weekstrip__dow', text: u.weekdayShort(k, isZh() ? 'zh' : 'en') }),
      el('span', { className: 'weekstrip__num', text: String(dt.getDate()) }),
      el('span', 'weekstrip__dots',
        hasTask ? el('span', 'weekstrip__dot') : null,
        hasEv ? el('span', 'weekstrip__dot') : null
      )));
    }

    const dayDetail = el('div', 'stack');
    const dayLessons = store.lessonsFor(selectedDay);
    const dayHw = store.homeworkFor(selectedDay);
    const dayTodos = todosForDay(selectedDay);
    const dayEvents = store.eventsFor(selectedDay);

    if (dayLessons.length) {
      dayDetail.appendChild(el('div', 'chips chips--scroll',
        ...dayLessons.map((l) => {
          const pLbl = l.period?.label || (l.period?.index ? `P${l.period.index}` : '');
          return el('span', {
            className: 'chip',
            text: `${pLbl} ${store.subjectName(l.subjectId)}`.trim()
          });
        })
      ));
    }
    for (const ev of dayEvents) {
      dayDetail.appendChild(el('div', 'kv-row',
        el('button', {
          type: 'button',
          className: 'btn btn--xs btn--ghost',
          text: `${ev.time ? ev.time + ' · ' : ''}${ev.title}${ev.repeat && ev.repeat !== 'none' ? ` (${ev.repeat})` : ''}`,
          onClick: () => openEventDialogLazy(selectedDay, rerender, ev)
        }),
        el('button', {
          type: 'button',
          className: 'btn btn--xs btn--ghost',
          text: t('delete'),
          onClick: () => {
            store.remove('events', ev.id);
            rerender();
          }
        })
      ));
    }
    for (const h of dayHw) {
      dayDetail.appendChild(el('div', 'kv-row',
        el('span', { text: `${h.title} (${store.subjectName(h.subjectId) || t('quick_hw')})` }),
        el('span', { className: 'mono cmdk__meta', text: `${h.estMinutes || 30}m` })
      ));
    }
    for (const td of dayTodos) {
      dayDetail.appendChild(el('div', 'kv-row',
        el('span', { text: `${td.title} (${store.subjectName(td.subjectId) || t('quick_todo')})` }),
        el('span', { className: 'mono cmdk__meta', text: `${td.estMinutes || 20}m` })
      ));
    }
    if (!dayLessons.length && !dayEvents.length && !dayHw.length && !dayTodos.length) {
      dayDetail.appendChild(el('div', { className: 'cmdk__meta', text: t('task_empty') }));
    }

    const calBody = el('div', 'card__body',
      el('div', 'weekstrip', ...weekDays),
      dayDetail
    );

    if (showMonth) {
      const renderDrawer = getChunk('study')?.renderMonthDrawer;
      if (renderDrawer) {
        calBody.appendChild(renderDrawer({
          monthCursor,
          selectedDay,
          onCursor: (next) => { monthCursor = next; rerender(); },
          onSelectDay: (k) => { selectedDay = k; rerender(); }
        }));
      } else {
        ensureStudyLoaded().then((ok) => { if (ok && showMonth) rerender(); });
      }
    }

    frag.appendChild(el('div', 'card',
      el('div', 'card__head',
        el('div', 'card__title', icon('calendar', 16), el('span', { text: u.formatDateLong(selectedDay, isZh() ? 'zh' : 'en') })),
        el('div', 'row',
          el('button', {
            type: 'button',
            className: 'btn btn--xs',
            text: st('add_event'),
            onClick: () => openEventDialogLazy(selectedDay, rerender)
          }),
          el('button', {
            type: 'button',
            className: 'btn btn--xs btn--soft',
            text: showMonth ? st('hide_month') : st('month_toggle'),
            onClick: () => { showMonth = !showMonth; rerender(); }
          })
        )
      ),
      calBody
    ));

    return frag;
  }

  rerender();
  return root;
}
