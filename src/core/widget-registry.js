/**
 * @fileoverview Vanir Unified Widget & Module Registry.
 * Every core view and tool registers a manifest providing a toggleable/reorderable
 * Sidebar entry and optional Home dashboard widget card.
 */
import { getStore } from './env.js';

export const WIDGET_MANIFESTS = (
  'home|core|home||home|Home|首页|1|0\n'
  + 'today|core|today||today|Today|今日|0|1\n'
  + 'tasks|core|tasks||tasks|Tasks|任务|0|1\n'
  + 'timetable|core|timetable||timetable|Timetable|课表|0|1\n'
  + 'notes|core|notes||notes|Notes|笔记|0|1\n'
  + 'study|core|study||study|Tools|工具|0|0\n'
  + 'tool_gpa|tool|study|records|chart|GPA Calculator|GPA 计算器|0|1\n'
  + 'tool_focus|tool|study|focus|clock|Focus Timer|专注计时|0|1\n'
  + 'tool_math|tool|study|math|calc|Math Lab|数学工具|0|1\n'
  + 'tool_recall|tool|study|recall|cards|Flashcards|闪卡复习|0|1\n'
  + 'tool_writing|tool|study|writing|pen|Writing|写作辅助|0|1\n'
  + 'tool_elements|tool|study|utilities:elements|grid|Periodic Table|元素周期表|0|1\n'
  + 'tool_formulas|tool|study|utilities:formulas|notes|Formulas|公式表|0|1\n'
  + 'tool_countdown|tool|study|utilities:countdown|calendar|Countdowns|倒计时|0|1\n'
  + 'tool_printhub|tool|study|utilities:printhub|notes|Print Hub|打印中心|0|0\n'
  + 'calendar|core|today|calendar|calendar|Calendar|日历|0|1\n'
  + 'finished|core|tasks|done|checkCircle|Finished|已完成|0|0\n'
  + 'tool_studylog|tool|study|focus|clock|Study Log|学习记录|0|1\n'
  + 'tool_mistakes|tool|study|utilities:mistakes|correction|Mistake Log|错题本|0|1\n'
  + 'tool_grades|tool|study|records|chart|Grades|成绩|0|1'
).split('\n').map((r) => {
  const [id, kind, view, sub, icon, labelEn, labelZh, p, hw] = r.split('|');
  return { id, kind, view, sub, icon, labelEn, labelZh, pinned: p === '1', homeWidget: hw === '1' };
});

const BY_ID = new Map(WIDGET_MANIFESTS.map((m) => [m.id, m]));

export const DEFAULT_SIDEBAR_IDS = ['home', 'today', 'tasks', 'timetable', 'notes', 'study'];
export const DEFAULT_HOME_WIDGET_IDS = ['today', 'tasks', 'timetable', 'notes', 'tool_gpa', 'tool_focus'];

export function getManifest(id) {
  return BY_ID.get(id) || null;
}

export function getManifestLabel(manifest, zh) {
  if (!manifest) return '';
  return zh ? manifest.labelZh : manifest.labelEn;
}

function sanitizeIds(raw, fallback, ensurePinned = false) {
  const arr = Array.isArray(raw) ? raw : fallback;
  const seen = new Set();
  const out = [];
  for (const id of arr) {
    if (BY_ID.has(id) && !seen.has(id)) {
      seen.add(id);
      out.push(id);
    }
  }
  if (ensurePinned && !seen.has('home')) {
    out.unshift('home');
  }
  return out;
}

export function getSidebarModuleIds(store = getStore()) {
  const raw = store?.settings?.()?.vanirSidebarModules;
  return sanitizeIds(raw, DEFAULT_SIDEBAR_IDS, true);
}

export function getSidebarModules(store) {
  return getSidebarModuleIds(store).map((id) => BY_ID.get(id)).filter(Boolean);
}

export function setSidebarModules(store, ids) {
  const clean = sanitizeIds(ids, DEFAULT_SIDEBAR_IDS, true);
  store?.setSettings?.({ vanirSidebarModules: clean });
  return clean;
}

export function toggleSidebarModule(store, id) {
  const m = BY_ID.get(id);
  if (!m || m.pinned) return getSidebarModuleIds(store);
  const cur = getSidebarModuleIds(store);
  const idx = cur.indexOf(id);
  const next = idx >= 0 ? cur.filter((x) => x !== id) : [...cur, id];
  return setSidebarModules(store, next);
}

export function moveSidebarModule(store, id, dir) {
  const cur = getSidebarModuleIds(store);
  const idx = cur.indexOf(id);
  if (idx < 0) return cur;
  const target = idx + (dir < 0 ? -1 : 1);
  if (target < 0 || target >= cur.length) return cur;
  const next = cur.slice();
  const tmp = next[idx];
  next[idx] = next[target];
  next[target] = tmp;
  return setSidebarModules(store, next);
}

export function getHomeWidgetIds(store) {
  const raw = store?.settings?.()?.vanirHomeWidgets;
  return sanitizeIds(raw, DEFAULT_HOME_WIDGET_IDS, false).filter((id) => BY_ID.get(id)?.homeWidget);
}

export function getHomeWidgets(store) {
  return getHomeWidgetIds(store).map((id) => BY_ID.get(id)).filter(Boolean);
}

export function toggleHomeWidget(store, id) {
  const m = BY_ID.get(id);
  if (!m || !m.homeWidget) return getHomeWidgetIds(store);
  const cur = getHomeWidgetIds(store);
  const next = cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id];
  store?.setSettings?.({ vanirHomeWidgets: next });
  return next;
}

export function resetWidgetLayout(store = getStore()) {
  store?.setSettings?.({
    vanirSidebarModules: DEFAULT_SIDEBAR_IDS.slice(),
    vanirHomeWidgets: DEFAULT_HOME_WIDGET_IDS.slice()
  });
  return {
    sidebar: DEFAULT_SIDEBAR_IDS.slice(),
    home: DEFAULT_HOME_WIDGET_IDS.slice()
  };
}
