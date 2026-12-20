/**
 * @fileoverview Vanir Unified Widget & Module Registry.
 * Every core view and tool registers a manifest providing a toggleable/reorderable
 * Sidebar entry and optional Home dashboard widget card.
 */
import { getStore } from './env.js';

export const WIDGET_MANIFESTS = [
  // Core modules
  { id: 'home', kind: 'core', view: 'home', sub: '', icon: 'home', labelEn: 'Home', labelZh: '首页', pinned: true, homeWidget: false },
  { id: 'today', kind: 'core', view: 'today', sub: '', icon: 'today', labelEn: 'Today', labelZh: '今日', pinned: false, homeWidget: true },
  { id: 'tasks', kind: 'core', view: 'tasks', sub: '', icon: 'tasks', labelEn: 'Tasks', labelZh: '任务', pinned: false, homeWidget: true },
  { id: 'timetable', kind: 'core', view: 'timetable', sub: '', icon: 'timetable', labelEn: 'Timetable', labelZh: '课表', pinned: false, homeWidget: true },
  { id: 'notes', kind: 'core', view: 'notes', sub: '', icon: 'notes', labelEn: 'Notes', labelZh: '笔记', pinned: false, homeWidget: true },
  { id: 'study', kind: 'core', view: 'study', sub: '', icon: 'study', labelEn: 'Tools', labelZh: '工具', pinned: false, homeWidget: false },
  // Widgetizable tool modules
  { id: 'tool_gpa', kind: 'tool', view: 'study', sub: 'records', icon: 'chart', labelEn: 'GPA Calculator', labelZh: 'GPA 计算器', pinned: false, homeWidget: true },
  { id: 'tool_focus', kind: 'tool', view: 'study', sub: 'focus', icon: 'clock', labelEn: 'Focus Timer', labelZh: '专注计时', pinned: false, homeWidget: true },
  { id: 'tool_math', kind: 'tool', view: 'study', sub: 'math', icon: 'calc', labelEn: 'Math Lab', labelZh: '数学工具', pinned: false, homeWidget: true },
  { id: 'tool_recall', kind: 'tool', view: 'study', sub: 'recall', icon: 'cards', labelEn: 'Flashcards', labelZh: '闪卡复习', pinned: false, homeWidget: true },
  { id: 'tool_writing', kind: 'tool', view: 'study', sub: 'writing', icon: 'pen', labelEn: 'Writing', labelZh: '写作辅助', pinned: false, homeWidget: true },
  { id: 'tool_elements', kind: 'tool', view: 'study', sub: 'utilities:elements', icon: 'grid', labelEn: 'Periodic Table', labelZh: '元素周期表', pinned: false, homeWidget: true },
  { id: 'tool_formulas', kind: 'tool', view: 'study', sub: 'utilities:formulas', icon: 'notes', labelEn: 'Formulas', labelZh: '公式表', pinned: false, homeWidget: true },
  { id: 'tool_countdown', kind: 'tool', view: 'study', sub: 'utilities:countdown', icon: 'calendar', labelEn: 'Countdowns', labelZh: '倒计时', pinned: false, homeWidget: true },
  { id: 'tool_printhub', kind: 'tool', view: 'study', sub: 'utilities:printhub', icon: 'notes', labelEn: 'Print Hub', labelZh: '打印中心', pinned: false, homeWidget: false },
  { id: 'calendar', kind: 'core', view: 'today', sub: 'calendar', icon: 'calendar', labelEn: 'Calendar', labelZh: '日历', pinned: false, homeWidget: true },
  { id: 'finished', kind: 'core', view: 'tasks', sub: 'done', icon: 'checkCircle', labelEn: 'Finished', labelZh: '已完成', pinned: false, homeWidget: false },
  { id: 'tool_studylog', kind: 'tool', view: 'study', sub: 'focus', icon: 'clock', labelEn: 'Study Log', labelZh: '学习记录', pinned: false, homeWidget: true },
  { id: 'tool_mistakes', kind: 'tool', view: 'study', sub: 'utilities:mistakes', icon: 'correction', labelEn: 'Mistake Log', labelZh: '错题本', pinned: false, homeWidget: true },
  { id: 'tool_grades', kind: 'tool', view: 'study', sub: 'records', icon: 'chart', labelEn: 'Grades', labelZh: '成绩', pinned: false, homeWidget: true }
];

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
