/**
 * @fileoverview Command Palette (⌘K / Ctrl+K) searching tasks, notes,
 * subjects, timetable, and Study Studios cleanly.
 */
import { clear, el } from './dom.js';
import { t } from '../core/i18n.js';
import { st } from '../features/study/study-i18n.js';
import { getStore } from '../core/env.js';
import { openDialog } from './dialog.js';
import { openTaskEditor } from '../features/tasks/task-ui.js';
import { openNoteModalById } from '../features/notes/notes-view.js';
import { openAlarmPanelLazy } from './alarm-stub.js';
import { isFluxMode, setFluxMode } from '../core/runtime-autophagy.js';

/**
 * Open the Command Palette overlay.
 * @param {(view: string, sub?: string) => void} navigate
 */
export function openCommandPalette(navigate) {
  const store = getStore();
  const entries = [];

  // Primary navigation & studios
  const shortcuts = [
    [t('nav_home'), t('home_sub'), () => navigate('home')],
    [t('nav_today'), t('app_tag'), () => navigate('today')],
    [t('nav_tasks'), st('task_open'), () => navigate('tasks', 'list')],
    [st('task_tab_forecast'), t('nav_tasks'), () => navigate('tasks', 'forecast')],
    [st('task_tab_matrix'), t('nav_tasks'), () => navigate('tasks', 'matrix')],
    [t('nav_timetable'), st('tt_week_a') + ' / ' + st('tt_week_b'), () => navigate('timetable')],
    [t('nav_notes'), st('notes_fast_list'), () => navigate('notes')],
    [st('studio_focus'), t('nav_study'), () => navigate('study', 'focus')],
    [st('studio_records'), t('nav_study'), () => navigate('study', 'records')],
    [st('studio_math'), t('nav_study'), () => navigate('study', 'math')],
    [st('studio_recall'), t('nav_study'), () => navigate('study', 'recall')],
    [st('studio_writing'), t('nav_study'), () => navigate('study', 'writing')],
    [st('studio_utils'), `${t('nav_study')} · Periodic Table & Formulas`, () => navigate('study', 'utilities')],
    [t('alarm_title'), st('alarm_cmd_meta'), () => openAlarmPanelLazy()],
    [t('nav_settings'), t('set_sync'), () => navigate('settings')],
    [t('set_sync'), t('nav_settings'), () => navigate('settings', 'sync')],
    [isFluxMode() ? 'Restore Structure' : 'Flux Mode', 'Runtime Shedding', () => setFluxMode(!isFluxMode(), { store, onRefresh: () => globalThis.App?.refresh?.() })]
  ];
  for (const [label, meta, go] of shortcuts) entries.push({ label, meta, go });

  // Open tasks (deep-open Task Editor)
  for (const h of store.all('homework')) {
    if (!h || h._del || h.status === 'done') continue;
    entries.push({
      label: h.title,
      meta: t('quick_hw'),
      go: () => {
        navigate('tasks', 'list');
        openTaskEditor({ id: h.id, kind: 'homework', raw: h }, () => globalThis.App?.refresh?.());
      }
    });
  }
  for (const td of store.all('todos')) {
    if (!td || td._del || td.done) continue;
    entries.push({
      label: td.title,
      meta: t('quick_todo'),
      go: () => {
        navigate('tasks', 'list');
        openTaskEditor({ id: td.id, kind: 'todo', raw: td }, () => globalThis.App?.refresh?.());
      }
    });
  }
  // Notes (deep-open Note Modal)
  for (const n of store.all('folio_note')) {
    if (!n || n._del || n.unspoken) continue;
    entries.push({
      label: n.title || 'Note',
      meta: t('nav_notes'),
      go: () => {
        navigate('notes');
        openNoteModalById(n.id, () => globalThis.App?.refresh?.());
      }
    });
  }

  let selectedIdx = 0;
  let filtered = entries.slice(0, 14);

  const inp = el('input', {
    type: 'search',
    className: 'input',
    autofocus: true,
    placeholder: t('cmd_placeholder'),
    'aria-label': t('search')
  });
  const listEl = el('div', 'stack');
  const hint = el('div', { className: 'cmdk__meta', text: t('cmd_hint') });
  const wrap = el('div', 'stack', inp, listEl, hint);

  let closeFn = () => {};

  const renderList = () => {
    clear(listEl);
    if (!filtered.length) {
      listEl.appendChild(el('div', { className: 'empty', text: t('cmd_empty') }));
      return;
    }
    filtered.forEach((item, idx) => {
      const btn = el('button', {
        type: 'button',
        className: `cmdk__item${idx === selectedIdx ? ' is-selected' : ''}`,
        onClick: () => {
          closeFn();
          item.go();
        }
      },
      el('span', { text: item.label }),
      el('span', { className: 'cmdk__meta', text: item.meta }));
      listEl.appendChild(btn);
    });
  };

  inp.addEventListener('input', () => {
    const q = inp.value.trim().toLowerCase();
    filtered = (q ? entries.filter((e) => `${e.label} ${e.meta}`.toLowerCase().includes(q)) : entries).slice(0, 10);
    selectedIdx = 0;
    renderList();
  });

  inp.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      selectedIdx = Math.min(filtered.length - 1, selectedIdx + 1);
      renderList();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      selectedIdx = Math.max(0, selectedIdx - 1);
      renderList();
    } else if (e.key === 'Enter' && filtered[selectedIdx]) {
      e.preventDefault();
      const target = filtered[selectedIdx];
      closeFn();
      target.go();
    }
  });

  renderList();
  closeFn = openDialog({ title: t('search'), body: wrap, size: 'md' });
}
