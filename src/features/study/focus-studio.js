/**
 * @fileoverview Focus Studio — Pomodoro + Breathing Ritual + Stopwatch + Study Log + Habit Streaks.
 */
import { clear, el } from '../../ui/dom.js';
import { icon } from '../../ui/icons.js';
import { isZh, t } from '../../core/i18n.js';
import { st } from './study-i18n.js';
import { getStore, getU } from '../../core/env.js';
import { getUnifiedTasks } from '../../core/tasks.js';
import { getChunk } from '../../core/chunks.js';
import { ensureNotesDeskLoaded } from '../../core/loader.js';
import { getComputeClient } from '../../core/compute-client.ts';
import { buildCopilotContext } from '../../copilot/context-graph.ts';
import {
  completeFocusSession, fmtTimer, getFocusSnapshot,
  startFocusTask, subscribeFocusChange, toggleFocusRunning
} from '../../ui/focus-dock.js';
import { showToast } from '../../ui/toast.js';

let subTab = 'timer';
let studyLogScale = 'balanced';
let studyLogRange = 'all';
let presetMins = 25;
let withBreath = true;
let boundTaskIdx = 0;
let copilotOpen = true;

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

function buildCopilotDrawer(task, store, u, ctx) {
  const zh = isZh();
  const todayKey = u.today();
  const req = {
    taskId: String(task?.id || ''),
    title: String(task?.title || ''),
    subjectId: String(task?.subjectId || ''),
    notes: [
      ...(store.all('folio_note') || []).filter((n) => n && !n._del && !n.unspoken),
      ...(store.all('notes') || []).filter((n) => n && !n._del && !n.unspoken)
    ].map((n) => ({
      id: String(n.id),
      title: String(n.title || ''),
      body: String(n.body || ''),
      tags: Array.isArray(n.tags) ? n.tags : [],
      subjectId: String(n.subjectId || '')
    })),
    mistakes: (store.all('mistakes') || []).filter((m) => m && !m._del).map((m) => ({
      id: String(m.id),
      topic: String(m.topic || ''),
      fix: String(m.fix || ''),
      subjectId: String(m.subjectId || ''),
      reviewed: Boolean(m.reviewed)
    })),
    flashcards: (store.all('flashcards') || []).filter((f) => f && !f._del).map((f) => ({
      id: String(f.id),
      subjectId: String(f.subjectId || ''),
      nextReview: f.nextReview ? String(f.nextReview) : '',
      due: f.due ? String(f.due) : ''
    })),
    todayKey
  };

  const wrap = el('div', { className: 'card card--pad stack', 'data-testid': 'focus-copilot-drawer' });
  const bodySlot = el('div', 'stack');
  bodySlot.hidden = !copilotOpen;

  const toggleBtn = el('button', {
    type: 'button',
    className: 'btn btn--xs btn--ghost',
    'aria-expanded': String(copilotOpen),
    text: copilotOpen ? (zh ? '收起' : 'Hide') : (zh ? '展开' : 'Show'),
    onClick: () => {
      copilotOpen = !copilotOpen;
      bodySlot.hidden = !copilotOpen;
      toggleBtn.setAttribute('aria-expanded', String(copilotOpen));
      toggleBtn.textContent = copilotOpen ? (zh ? '收起' : 'Hide') : (zh ? '展开' : 'Show');
    }
  });

  const renderHits = (out) => {
    clear(bodySlot);
    if (out.dueFlashcardsCount > 0) {
      bodySlot.appendChild(el('button', {
        type: 'button',
        className: 'btn btn--xs btn--soft',
        text: zh ? `相关待复习闪卡 · ${out.dueFlashcardsCount} 张 →` : `Due Recall · ${out.dueFlashcardsCount} cards →`,
        onClick: () => ctx?.navigate?.('study', 'recall')
      }));
    }
    if (out.notes?.length) {
      for (const n of out.notes) {
        bodySlot.appendChild(el('div', 'kv-row',
          el('div', null,
            el('strong', { text: n.title }),
            n.snippet ? el('div', { className: 'cmdk__meta', text: n.snippet }) : null,
            n.formulas?.length ? el('div', { className: 'cmdk__meta mono', text: n.formulas.join(' · ') }) : null
          ),
          el('button', {
            type: 'button',
            className: 'btn btn--xs btn--soft',
            text: zh ? '打开笔记' : 'Open Note',
            onClick: () => {
              ensureNotesDeskLoaded().then(() => {
                getChunk('notes')?.openOfficialEditor?.({ noteId: n.id });
              });
            }
          })
        ));
      }
    }
    if (out.mistakes?.length) {
      for (const m of out.mistakes) {
        bodySlot.appendChild(el('div', { className: 'cmdk__meta', text: `⚠ ${m.topic}${m.fix ? ` -> ${m.fix}` : ''}` }));
      }
    }
    if (!out.notes?.length && !out.mistakes?.length && !out.dueFlashcardsCount) {
      bodySlot.appendChild(el('div', { className: 'cmdk__meta', text: zh ? '暂无关联笔记或错题。' : 'No linked notes or mistakes for this task yet.' }));
    }
  };

  renderHits(buildCopilotContext(req));
  getComputeClient().copilotContext(req, ctx?.scope?.signal).then((res) => {
    if (!ctx?.scope?.signal?.aborted && res) renderHits(res);
  }).catch(() => {});

  wrap.appendChild(el('div', 'card__head',
    el('div', 'card__title', el('span', { text: zh ? '关联笔记与闪卡' : 'Related Notes & Flashcards' })),
    toggleBtn
  ));
  wrap.appendChild(bodySlot);
  return wrap;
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
        slot.appendChild(el('div', { className: 'card card--pad focus-hero', 'data-running': snap.running ? '1' : '0' },
          el('span', { className: 'chip chip--accent' }, snap.running ? icon('progressRing', 15) : null, el('span', { text: snap.task.title })),
          el('div', { className: 'focus-clock', text: snap.breathingSec > 0 ? `${snap.breathingSec}s` : fmtTimer(snap.remainSec) }),
          el('div', 'row',
            el('button', {
              type: 'button',
              className: 'btn btn--sm',
              onClick: () => { toggleFocusRunning(); draw(); }
            }, snap.breathingSec > 0 ? null : icon(snap.running ? 'pause' : 'play', 15), el('span', { text: snap.breathingSec > 0 ? t('breath_skip') : (snap.running ? t('focus_pause') : t('focus_resume')) })),
            el('button', {
              type: 'button',
              className: 'btn btn--sm btn--primary',
              onClick: () => { completeFocusSession(); draw(); }
            }, icon('check', 15), el('span', { text: t('focus_done') }))
          )
        ));
        slot.appendChild(buildCopilotDrawer(snap.task, store, u, ctx));
      } else {
        const taskSel = el('select', 'select',
          el('option', { value: '-1', text: isZh() ? '自由专注（不绑定具体任务）' : 'Free deep-work session' }),
          ...openTasks.map((tk, i) => el('option', { value: String(i), text: tk.title }))
        );
        taskSel.value = openTasks.length && boundTaskIdx >= 0 && boundTaskIdx < openTasks.length ? String(boundTaskIdx) : '-1';
        taskSel.addEventListener('change', () => { boundTaskIdx = Number(taskSel.value); draw(); });

        const breathChk = el('input', { type: 'checkbox', className: 'px-check', checked: withBreath });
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
          el('label', 'row', breathChk, el('span', { className: 'cmdk__meta', text: st('breath_title') })),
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
          }, icon('play', 16), el('span', { text: t('focus_btn') }))
        ));
        const previewTask = boundTaskIdx >= 0 ? openTasks[boundTaskIdx] : null;
        if (previewTask) slot.appendChild(buildCopilotDrawer(previewTask, store, u, ctx));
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

      slot.appendChild(el('div', { className: 'card card--pad focus-hero', 'data-running': swRun ? '1' : '0' },
        swRun ? el('span', { className: 'chip chip--inprogress' }, icon('progressRing', 13), el('span', { text: isZh() ? '计时中' : 'Running' })) : null,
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
      const todayKey = u.today();
      const cutoff7 = u.addDays(todayKey, -6);
      const rawSessions = store.all('studySessions').filter((s) => !s._del).slice().reverse();
      const sessions = studyLogRange === '7d'
        ? rawSessions.filter((s) => !s.date || s.date >= cutoff7)
        : rawSessions;
      const totalMins = sessions.reduce((acc, s) => acc + (Number(s.minutes) || 0), 0);
      const maxMins = Math.max(1, ...sessions.map((s) => Number(s.minutes) || 0));
      const rangeSel = el('select', { className: 'select', 'data-testid': 'studylog-date-filter', 'aria-label': isZh() ? '时间范围' : 'Range' },
        el('option', { value: 'all', text: isZh() ? '全部' : 'All' }),
        el('option', { value: '7d', text: isZh() ? '近 7 天' : 'Last 7d' })
      );
      rangeSel.value = studyLogRange;
      rangeSel.style.maxWidth = '110px';
      rangeSel.addEventListener('change', () => { studyLogRange = rangeSel.value; draw(); });
      const scaleSeg = el('div', { className: 'seg', role: 'tablist', 'data-testid': 'studylog-scale-seg' },
        ...[['balanced', isZh() ? '均衡' : 'Balanced'], ['linear', isZh() ? '线性' : 'Linear']].map(([k, lbl]) => el('button', {
          type: 'button',
          role: 'tab',
          'aria-selected': String(studyLogScale === k),
          className: `seg__btn${studyLogScale === k ? ' is-active' : ''}`,
          text: lbl,
          onClick: () => { studyLogScale = k; draw(); }
        }))
      );
      slot.appendChild(el('div', 'card card--pad stack',
        el('div', 'row row--between row--wrap',
          el('strong', { text: isZh() ? '学习记录' : 'Study Sessions' }),
          el('div', 'row row--wrap',
            rangeSel,
            scaleSeg,
            el('span', { className: 'chip chip--accent mono', text: `${sessions.length} · ${u.fmtMinutes(totalMins)}` })
          )
        ),
        ...(sessions.length ? sessions.slice(0, 20).map((s) => {
          const m = Number(s.minutes) || 0;
          const pct = studyLogScale === 'balanced'
            ? Math.round(Math.sqrt(Math.max(0, m) / maxMins) * 100)
            : Math.round((Math.max(0, m) / maxMins) * 100);
          return el('div', 'kv-row',
            el('div', { style: { minWidth: '0', flex: '1 1 160px' } },
              el('strong', { text: s.note || store.subjectName(s.subjectId) || 'Focus' }),
              el('div', { className: 'cmdk__meta', text: s.date || '' }),
              el('div', { className: 'vanir-studylog-bar', style: { width: `${Math.max(4, pct)}%`, marginTop: '4px' } })
            ),
            el('div', 'row',
              el('button', {
                type: 'button',
                className: 'btn btn--xs btn--ghost mono',
                'aria-label': 'Add 5 minutes',
                text: '+5m',
                onClick: () => { store.patch('studySessions', s.id, { minutes: m + 5 }); draw(); }
              }),
              el('span', { className: 'mono chip', text: `${m}m` })
            )
          );
        }) : [el('div', { className: 'empty', text: t('task_empty') })])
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

  const unsubFocus = subscribeFocusChange(() => {
    if (subTab === 'timer') draw();
  });
  ctx.scope?.onCleanup(() => {
    unsubFocus();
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
