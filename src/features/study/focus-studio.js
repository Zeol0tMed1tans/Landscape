/**
 * @fileoverview Focus Studio — Pomodoro + Breathing Ritual + Stopwatch + Study Log + Habit Streaks.
 */
import { clear, el } from '../../ui/dom.js';
import { icon } from '../../ui/icons.js';
import { isZh, t } from '../../core/i18n.js';
import { getStore, getU } from '../../core/env.js';
import { getUnifiedTasks } from '../../core/tasks.js';
import {
  completeFocusSession, fmtTimer, getFocusSnapshot, setFocusChangeHandler,
  startFocusTask, toggleFocusRunning
} from '../../ui/focus-dock.js';
import { showToast } from '../../ui/toast.js';

let subTab = 'timer';
let presetMins = 25;
let withBreath = true;
let boundTaskIdx = 0;

// Stopwatch local state
let swMs = 0;
let swRun = false;
let swStart = 0;
let swTimer = null;
let swLaps = [];

export function resetFocusStudioState() {
  subTab = 'timer';
  presetMins = 25;
  withBreath = true;
  boundTaskIdx = 0;
  swMs = 0;
  swRun = false;
  swStart = 0;
  swLaps = [];
  if (swTimer) {
    clearInterval(swTimer);
    swTimer = null;
  }
}

function stopSwTimer() {
  if (swTimer) {
    clearInterval(swTimer);
    swTimer = null;
  }
}

function habitStreak(hb, today, u) {
  const log = hb?.log || {};
  let cursor = log[today] ? today : u.addDays(today, -1);
  let count = 0;
  while (log[cursor]) {
    count++;
    cursor = u.addDays(cursor, -1);
  }
  return count;
}

export function renderFocusStudio(ctx) {
  const store = getStore();
  const u = getU();
  const root = el('div', 'stack');
  const slot = el('div', 'stack');

  const draw = () => {
    clear(slot);
    if (subTab === 'timer') {
      const snap = getFocusSnapshot();
      const openTasks = getUnifiedTasks({ includeDone: false }, { store });

      if (snap.task) {
        slot.appendChild(el('div', 'card card--pad focus-hero',
          el('span', { className: 'chip chip--accent', text: snap.task.title }),
          el('div', { className: 'focus-clock', text: snap.breathingSec > 0 ? `${snap.breathingSec}s` : fmtTimer(snap.remainSec) }),
          el('div', 'row',
            el('button', {
              type: 'button',
              className: 'btn btn--sm',
              text: snap.breathingSec > 0 ? t('breath_skip') : (snap.running ? t('focus_pause') : t('focus_resume')),
              onClick: () => { toggleFocusRunning(); draw(); }
            }),
            el('button', {
              type: 'button',
              className: 'btn btn--sm btn--primary',
              text: t('focus_done'),
              onClick: () => { completeFocusSession(); draw(); }
            })
          )
        ));
      } else {
        const taskSel = el('select', 'select',
          el('option', { value: '-1', text: isZh() ? '自由专注（不绑定具体任务）' : 'Free deep-work session' }),
          ...openTasks.map((tk, i) => el('option', { value: String(i), text: tk.title }))
        );
        taskSel.value = openTasks.length && boundTaskIdx >= 0 && boundTaskIdx < openTasks.length ? String(boundTaskIdx) : '-1';
        taskSel.addEventListener('change', () => { boundTaskIdx = Number(taskSel.value); });

        const breathChk = el('input', { type: 'checkbox', checked: withBreath });
        breathChk.addEventListener('change', () => { withBreath = breathChk.checked; });

        slot.appendChild(el('div', 'card card--pad focus-hero',
          el('div', { className: 'focus-clock', text: fmtTimer(presetMins * 60) }),
          el('div', 'seg', ...[15, 25, 45, 60].map((m) => el('button', {
            type: 'button',
            className: `seg__btn${presetMins === m ? ' is-active' : ''}`,
            text: `${m}m`,
            onClick: () => { presetMins = m; draw(); }
          }))),
          taskSel,
          el('label', 'row', breathChk, el('span', { className: 'cmdk__meta', text: t('breath_title') })),
          el('button', {
            type: 'button',
            className: 'btn btn--primary',
            onClick: () => {
              const sel = boundTaskIdx >= 0 ? openTasks[boundTaskIdx] : null;
              startFocusTask({
                id: sel ? sel.id : `free_${Date.now()}`,
                kind: sel ? sel.kind : 'free',
                title: sel ? sel.title : (isZh() ? '深度专注' : 'Deep Focus'),
                subjectId: sel?.subjectId || '',
                estMinutes: presetMins,
                withBreath
              });
              draw();
            }
          }, icon('play', 15), el('span', { text: t('focus_btn') }))
        ));
      }
      return;
    }

    if (subTab === 'stopwatch') {
      const disp = el('div', { className: 'focus-clock', text: fmtTimer(swMs / 1000) });
      const fmtMs = (ms) => {
        const s = Math.floor(ms / 1000);
        const cs = Math.floor((ms % 1000) / 10);
        return `${fmtTimer(s)}.${String(cs).padStart(2, '0')}`;
      };
      disp.textContent = fmtMs(swMs);

      const tickSw = () => {
        stopSwTimer();
        if (!swRun) return;
        swTimer = setInterval(() => {
          swMs = Date.now() - swStart;
          disp.textContent = fmtMs(swMs);
        }, 50);
      };
      tickSw();

      slot.appendChild(el('div', 'card card--pad focus-hero',
        disp,
        el('div', 'row row--wrap',
          el('button', {
            type: 'button',
            className: 'btn btn--sm btn--primary',
            text: swRun ? t('focus_pause') : t('focus_btn'),
            onClick: () => {
              if (swRun) {
                swMs = Date.now() - swStart;
                swRun = false;
                if (swTimer) clearInterval(swTimer);
              } else {
                swStart = Date.now() - swMs;
                swRun = true;
                tickSw();
              }
              draw();
            }
          }),
          el('button', {
            type: 'button',
            className: 'btn btn--sm',
            text: isZh() ? '计次' : 'Lap',
            disabled: !swRun,
            onClick: () => { swLaps.unshift(fmtMs(Date.now() - swStart)); draw(); }
          }),
          el('button', {
            type: 'button',
            className: 'btn btn--sm btn--ghost',
            text: isZh() ? '重置' : 'Reset',
            onClick: () => { swRun = false; swMs = 0; swLaps = []; if (swTimer) clearInterval(swTimer); draw(); }
          })
        ),
        ...swLaps.slice(0, 8).map((l, idx) => el('div', 'kv-row', el('span', { text: `#${swLaps.length - idx}` }), el('span', { className: 'mono', text: l })))
      ));
      return;
    }

    if (subTab === 'log') {
      const sessions = store.all('studySessions').filter((s) => !s._del).slice().reverse();
      const totalMins = sessions.reduce((acc, s) => acc + (Number(s.minutes) || 0), 0);
      slot.appendChild(el('div', 'card card--pad stack',
        el('div', 'row row--between',
          el('strong', { text: isZh() ? '学习记录' : 'Study Sessions' }),
          el('span', { className: 'chip chip--accent mono', text: `${sessions.length} · ${u.fmtMinutes(totalMins)}` })
        ),
        ...(sessions.length ? sessions.slice(0, 20).map((s) => el('div', 'kv-row',
          el('div', null,
            el('strong', { text: s.note || store.subjectName(s.subjectId) || 'Focus' }),
            el('div', { className: 'cmdk__meta', text: s.date || '' })
          ),
          el('span', { className: 'mono chip', text: `${s.minutes || 0}m` })
        )) : [el('div', { className: 'empty', text: t('task_empty') })])
      ));
      return;
    }

    // Habits
    const today = u.today();
    const days = [];
    for (let i = 6; i >= 0; i--) days.push(u.addDays(today, -i));
    const habits = store.all('habits').filter((h) => h && !h._del);
    const newInp = el('input', { type: 'text', className: 'input', placeholder: isZh() ? '例如：背诵 20 个单词' : 'e.g. Read 20 pages daily' });

    slot.appendChild(el('div', 'card card--pad stack',
      el('div', 'row',
        newInp,
        el('button', {
          type: 'button',
          className: 'btn btn--sm btn--primary',
          text: t('add'),
          onClick: () => {
            if (!newInp.value.trim()) return;
            store.add('habits', { title: newInp.value.trim(), log: {}, createdAt: new Date().toISOString() });
            showToast(t('toast_saved'), 'ok');
            draw();
          }
        })
      ),
      ...(habits.length ? habits.map((hb) => {
        const streak = habitStreak(hb, today, u);
        return el('div', 'kv-row',
          el('div', 'row',
            el('strong', { text: hb.title }),
            streak > 0 ? el('span', { className: 'chip chip--accent mono', text: `${streak}d` }) : null
          ),
          el('div', 'row',
            ...days.map((dk) => {
              const on = Boolean(hb.log?.[dk]);
              return el('button', {
                type: 'button',
                className: `btn btn--xs${on ? ' btn--primary' : ''}`,
                text: u.fromKey(dk).getDate().toString(),
                onClick: () => {
                  const nextLog = { ...(hb.log || {}), [dk]: !on };
                  store.patch('habits', hb.id, { log: nextLog });
                  draw();
                }
              });
            }),
            el('button', {
              type: 'button',
              className: 'btn btn--xs btn--ghost',
              'aria-label': t('delete'),
              text: '✕',
              onClick: () => { store.remove('habits', hb.id); draw(); }
            })
          )
        );
      }) : [el('div', { className: 'empty', text: t('task_empty') })])
    ));
  };

  setFocusChangeHandler(() => {
    if (subTab === 'timer') draw();
  });
  ctx.scope?.onCleanup(() => {
    setFocusChangeHandler(null);
    stopSwTimer();
  });

  const tabs = el('div', { className: 'seg', role: 'tablist' }, ...[
    ['timer', isZh() ? '专注计时' : 'Timer'],
    ['stopwatch', isZh() ? '秒表' : 'Stopwatch'],
    ['log', isZh() ? '学习记录' : 'Study log'],
    ['habits', isZh() ? '习惯打卡' : 'Habits']
  ].map(([id, lbl]) => el('button', {
    type: 'button',
    role: 'tab',
    'aria-selected': String(subTab === id),
    className: `seg__btn${subTab === id ? ' is-active' : ''}`,
    text: lbl,
    onClick: () => {
      if (id !== 'stopwatch') stopSwTimer();
      subTab = id;
      Array.from(tabs.children).forEach((b, i) => {
        const active = ['timer', 'stopwatch', 'log', 'habits'][i] === id;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-selected', String(active));
      });
      draw();
    }
  })));

  root.appendChild(tabs);
  root.appendChild(slot);
  draw();
  return root;
}
