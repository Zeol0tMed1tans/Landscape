/**
 * @fileoverview Pure Offline Smart Omnibar Engine (`omnibar.js`).
 * Zero network calls, <1ms intent classification (Notes vs Homework vs Todo vs
 * Exam/ICTA vs Alarm vs Event), Tab ghost-text completion, and atomic Store commits.
 */
import { getStore, getU, safeStorage } from './env.js';
import { getChunk } from './chunks.js';
import { parseQuickLine } from './parser.js';
import { isZh } from './i18n.js';

export function pad2(n) {
  return String(Math.max(0, Math.floor(Number(n) || 0))).padStart(2, '0');
}
export function parseHm(hhmm) {
  const m = String(hhmm || '').match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return null;
  const h = Number(m[1]), min = Number(m[2]);
  if (h < 0 || h > 23 || min < 0 || min > 59) return null;
  return { h, m: min, totalMins: h * 60 + min, str: `${pad2(h)}:${pad2(min)}` };
}
function saveAlarmCore(input, store) {
  const fn = getChunk('study')?.saveCustomAlarm;
  if (fn) return fn(input, { store });
  const hm = parseHm(input?.time);
  if (!hm) return null;
  let list = store?.settings?.()?.v10Alarms;
  if (!Array.isArray(list)) {
    try { list = JSON.parse(safeStorage()?.getItem('sp.v10.alarms') || '[]'); } catch (_) { list = []; }
  }
  const next = Array.isArray(list) ? list.filter((a) => a && parseHm(a.time)) : [];
  const entry = {
    id: input.id ? String(input.id) : `alm_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    time: hm.str, label: String(input.label || 'Study Bell').trim().slice(0, 120) || 'Study Bell',
    enabled: input.enabled !== false,
    days: Array.isArray(input.days) ? [...new Set(input.days.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6))].sort() : [],
    subjectId: String(input.subjectId || ''), kind: 'custom'
  };
  const i = next.findIndex((x) => x.id === entry.id);
  if (i >= 0) next[i] = entry; else next.push(entry);
  const clean = next.slice(0, 60);
  try { safeStorage()?.setItem('sp.v10.alarms', JSON.stringify(clean)); } catch (_) {}
  try { store?.setSettings?.({ v10Alarms: clean }); } catch (_) {}
  return entry;
}

export const OMNIBAR_TARGETS = ['homework', 'todo', 'note', 'alarm', 'event'];

export const WILDCARD_GREETINGS = {
  en: ['Welcome back, {name}', 'Ready when you are, {name}', 'What are we working on, {name}?'],
  zh: ['欢迎回来，{name}', '准备好了吗，{name}', '今天先完成哪一项，{name}？']
};

const ANON_GREETINGS = {
  en: ['Welcome back', 'Ready to start'],
  zh: ['欢迎回来', '准备开始']
};

const GREETINGS = {
  morning: {
    en: ['Good morning, {name}'],
    zh: ['早上好，{name}']
  },
  afternoon: {
    en: ['Good afternoon, {name}'],
    zh: ['下午好，{name}']
  },
  evening: {
    en: ['Good evening, {name}'],
    zh: ['晚上好，{name}']
  },
  night: {
    en: ['Good evening, {name}'],
    zh: ['晚上好，{name}']
  }
};

export const CHRISTMAS_GREETINGS = {
  eve: { en: ['Good evening, {name}'], zh: ['晚上好，{name}'] },
  day: { en: ['Good morning, {name}'], zh: ['早上好，{name}'] },
  days: { en: ['Welcome back, {name}'], zh: ['欢迎回来，{name}'] }
};

export function getPoeticGreeting(name = '', now = new Date(), zh = isZh(), opts = {}) {
  const dt = now instanceof Date ? now : new Date(now);
  const m = dt.getMonth();
  const d = dt.getDate();
  const h = dt.getHours();
  const bucket = (h < 5 || h >= 21) ? 'night' : h < 12 ? 'morning' : h < 18 ? 'afternoon' : 'evening';
  const langKey = zh ? 'zh' : 'en';
  const cleanName = String(name || '').trim();
  const st = getStore()?.settings?.() || {};
  const anonymous = Boolean(opts?.anonymous ?? st.anonymousAgency);
  if (!cleanName && anonymous) {
    const anonList = ANON_GREETINGS[langKey];
    const seedIdx = Number.isFinite(opts?.seed)
      ? Math.abs(Math.floor(opts.seed)) % anonList.length
      : Math.floor((Number.isFinite(opts?.roll) ? Math.abs(opts.roll) * 97 : Math.random() * anonList.length)) % anonList.length;
    return anonList[seedIdx];
  }
  const roll = Number.isFinite(opts?.roll) ? opts.roll : Math.random();
  let list;
  if (m === 11 && d === 24) list = CHRISTMAS_GREETINGS.eve[langKey];
  else if (m === 11 && d === 25) list = CHRISTMAS_GREETINGS.day[langKey];
  else if (m === 11 && d >= 26 && d <= 28) list = CHRISTMAS_GREETINGS.days[langKey];
  else list = roll < 0.15 ? WILDCARD_GREETINGS[langKey] : GREETINGS[bucket][langKey];
  let idx;
  if (Number.isFinite(opts?.seed)) idx = Math.abs(Math.floor(opts.seed)) % list.length;
  else if (Number.isFinite(opts?.roll)) idx = Math.floor(Math.abs(roll) * 97) % list.length;
  else idx = Math.floor(Math.random() * list.length);
  const display = cleanName || (zh ? '无名者' : 'Unnamed');
  return list[idx].replace('{name}', display);
}

function extractTimeToken(str) {
  const m = String(str || '').match(/\b(\d{1,2}):(\d{2})\b/);
  if (!m) return { timeStr: '', rest: str };
  const hm = parseHm(`${pad2(m[1])}:${m[2]}`);
  if (!hm) return { timeStr: '', rest: str };
  const rest = str.replace(m[0], ' ').replace(/\bat\s*$/i, '').replace(/\s+/g, ' ').trim();
  return { timeStr: hm.str, rest };
}

/**
 * Classify free-form input offline into { target, cleanTitle, categorizedTags, ambiguity, badges, ... }.
 * Uses Noema Micro-NLU v1 (`globalThis.__LANDSCAPE_NLP__`) when loaded, with compact fallback.
 * @param {string} rawText
 * @param {{ store?: any, u?: any, zh?: boolean, now?: Date|number, disambigChoice?: string }} [deps]
 */
export function classifyOmnibarInput(rawText, deps = {}) {
  const store = deps.store || getStore();
  const u = deps.u || getU();
  const zh = typeof deps.zh === 'boolean' ? deps.zh : isZh();
  const nlp = getChunk('nlp') || globalThis.__LANDSCAPE_NLP__;
  if (nlp?.analyzeOmnibar) {
    return nlp.analyzeOmnibar(rawText, {
      store,
      u,
      zh,
      now: deps.now,
      disambigChoice: deps.disambigChoice || '',
      suppressedSlots: deps.suppressedSlots
    });
  }

  const text = String(rawText || '').trim();
  if (!text) {
    return { target: 'homework', explicit: false, cleanTitle: '', body: '', subjectId: '', subjectName: '', dueDate: '', duePhrase: '', estMinutes: 0, priority: 'normal', category: 'homework', tags: [], aiTags: [], timeStr: '', timePhrase: '', confidence: 1, aiSource: 'empty', modelName: 'Noema', ambiguity: null, categorizedTags: [], badges: [] };
  }

  let explicit = false;
  let target = '';
  let work = text;
  const pfx = [
    [/^(?:note|formula|笔记|公式)\s*[:：]\s*/i, 'note'],
    [/^#{1,3}\s+/, 'note'],
    [/^(?:alarm|bell|remind|闹钟|提醒)\s*[:：]?\s+/i, 'alarm'],
    [/^(?:event|日程)\s*[:：]\s*/i, 'event'],
    [/^(?:correction|corr|hw|homework|订正|改错|作业)\s*[:：]\s*/i, 'homework'],
    [/^(?:todo|task|待办)\s*[:：]\s*/i, 'todo']
  ];
  for (const [re, tgt] of pfx) {
    const m = work.match(re);
    if (m) { explicit = true; target = tgt; if (!/^#/.test(m[0])) work = work.slice(m[0].length).trim(); break; }
  }
  const { timeStr, rest: noTime } = extractTimeToken(work);
  const parsed = parseQuickLine(work, { store, u, zh, now: deps.now, disambigChoice: deps.disambigChoice });
  const parsedTags = Array.from(work.matchAll(/#([a-zA-Z0-9_\u4e00-\u9fff-]+)/g)).map((m) => m[1].toLowerCase());
  if (!target) {
    const cues = Boolean(parsed.category === 'exam' || parsed.category === 'correction' || parsed.dueDate || parsed.estMinutes || parsed.subjectId || parsedTags.length || /\b(quiz|exam|ws\d*|lab|corrections?|correcting\s+works?)\b|测验|考试|订正|改错/i.test(work));
    target = timeStr && !cues ? 'alarm' : ((work.includes('\n') || work.length > 48) && !cues ? 'note' : (cues ? 'homework' : 'todo'));
  }
  const cleanTitle = (target === 'alarm' ? (noTime.replace(/^[-—:\s]+/, '').trim() || (zh ? '学习提醒' : 'Study Bell')) : (parsed.title || work || text)).trim();
  const subjectName = parsed.subjectId && store?.subjectName ? store.subjectName(parsed.subjectId) : '';
  const badges = [subjectName, timeStr, parsed.dueDate, parsed.estMinutes ? `${parsed.estMinutes}m` : ''].filter(Boolean);
  return {
    target, explicit, cleanTitle, body: target === 'note' ? work : '', parsed,
    subjectId: parsed.subjectId || '', subjectName, dueDate: parsed.dueDate || '', duePhrase: parsed.duePhrase || '',
    estMinutes: parsed.estMinutes || 0, priority: parsed.hwPriority || parsed.priority || 'normal', category: parsed.category || 'homework',
    tags: parsedTags, aiTags: [], timeStr, timePhrase: parsed.timePhrase || '',
    confidence: 0.72, aiSource: explicit ? 'explicit' : 'heuristic', modelName: 'Fallback', ambiguity: parsed.ambiguity || null, categorizedTags: [], badges
  };
}

/**
 * Compute inline Tab ghost completion suffix for zero-latency autocomplete.
 * @param {string} rawText
 * @param {{ store?: any, zh?: boolean }} [deps]
 */
export function computeOmnibarGhost(rawText, deps = {}) {
  const store = deps.store || getStore();
  const zh = typeof deps.zh === 'boolean' ? deps.zh : isZh();
  const nlp = getChunk('nlp') || globalThis.__LANDSCAPE_NLP__;
  if (nlp?.computeSmartGhost) {
    return nlp.computeSmartGhost(rawText, { store, zh, overrideTarget: deps.overrideTarget || '' });
  }
  const raw = String(rawText || '');
  const subjects = store?.activeSubjects?.() || [];
  const firstSub = subjects[0];
  const subCode = firstSub ? (firstSub.code || store.subjectName(firstSub.id)).trim() : (zh ? '物理' : 'Phy');
  const subFull = firstSub ? store.subjectName(firstSub.id).trim() : (zh ? '物理' : 'Physics');

  if (!raw.trim()) {
    const full = zh ? `${subCode} 练习3 明天 30m !! #exam` : `${subCode} ws3 tmw 30m !! #exam`;
    return { full, suffix: full };
  }

  // Partial explicit prefix completions
  if (/^alarm\s*$/i.test(raw)) return { full: `${raw}07:30 Pack bag`, suffix: '07:30 Pack bag' };
  if (/^alarm\s+\d{2}$/i.test(raw)) return { full: `${raw}:30 Study Bell`, suffix: ':30 Study Bell' };
  if (/^note:\s*$/i.test(raw)) {
    const s = `${subFull} — key takeaways`;
    return { full: `${raw}${s}`, suffix: s };
  }
  if (/^#ic$/i.test(raw.trim())) return { full: `${raw}ta tmw`, suffix: 'ta tmw' };
  if (/two days\s*$/i.test(raw)) return { full: `${raw.replace(/\s+$/, '')} later`, suffix: raw.endsWith(' ') ? 'later' : ' later' };
  if (/next y$/i.test(raw)) return { full: `${raw}ear`, suffix: 'ear' };

  // Match partial subject prefix on first token
  const trimmedLeft = raw.replace(/^\s+/, '');
  if (trimmedLeft.length >= 2 && !/\s/.test(trimmedLeft)) {
    const low = trimmedLeft.toLowerCase();
    for (const s of subjects) {
      const name = store.subjectName(s.id);
      if (name && name.toLowerCase().startsWith(low) && name.length > trimmedLeft.length) {
        const suffix = `${name.slice(trimmedLeft.length)} tmw 30m`;
        return { full: `${raw}${suffix}`, suffix };
      }
    }
  }
  return { full: raw, suffix: '' };
}

/**
 * Commit pre-structured / user-reviewed Omnibar draft atomically to Store.
 * @param {Record<string, any>} draft
 * @param {{ store?: any, u?: any, zh?: boolean }} [deps]
 */
export function commitStructuredOmnibarEntry(draft, deps = {}) {
  const store = deps.store || getStore();
  const u = deps.u || getU();
  const zh = typeof deps.zh === 'boolean' ? deps.zh : isZh();
  if (!store) return { ok: false, reason: 'no_store' };

  const target = OMNIBAR_TARGETS.includes(draft?.target) ? draft.target : 'homework';
  const title = String(draft?.title || '').trim();
  const rawBody = String(draft?.body || title || '').trim();
  if (!title && !rawBody) return { ok: false, reason: 'empty' };

  const subjectId = draft?.subjectId || '';
  const dueDate = draft?.dueDate || '';
  const timeStr = draft?.timeStr || '';
  const estMinutes = Math.max(5, Math.min(480, Number(draft?.estMinutes) || Number(store.settings?.()?.defaultEstimate) || 30));
  const priority = draft?.priority || 'normal';
  const category = draft?.category || 'homework';
  const tags = Array.isArray(draft?.tags) ? draft.tags : [];

  const now = Date.now();
  const iso = new Date(now).toISOString();
  const rand = Math.random().toString(36).slice(2, 6);
  const id = `om_${now.toString(36)}_${rand}`;

  let outId = '';
  let outTitle = title;
  let outDue = dueDate;
  let outTime = timeStr;
  let outEst = estMinutes;
  let ok = true;

  if (target === 'alarm') {
    outTitle = title || (zh ? '学习提醒' : 'Study Bell');
    const days = Array.isArray(draft?.repeatDays) ? draft.repeatDays : [];
    const res = saveAlarmCore({ time: timeStr || '08:00', label: outTitle, subjectId, days, enabled: true }, store);
    ok = Boolean(res);
    outId = res?.id || '';
    outTime = res?.time || timeStr || '08:00';
    outEst = 0;
  } else if (target === 'note') {
    outTitle = title.split('\n')[0].slice(0, 100) || (zh ? '无题笔记' : 'Untitled Note');
    outId = `fn_${now.toString(36)}_${rand}`;
    store.add('folio_note', { id: outId, title: outTitle, body: rawBody, subjectId: subjectId ? `ps_${subjectId}` : '', tags, starred: false, created: now, updated: now });
    outDue = ''; outTime = ''; outEst = 0;
  } else if (target === 'event') {
    outId = `ev_${id}`;
    outDue = dueDate || u?.today?.() || '';
    store.add('events', { id: outId, title: outTitle || (zh ? '日程' : 'Event'), date: outDue, time: timeStr, repeat: draft?.repeat || 'none', created: iso });
    outEst = 0;
  } else if (target === 'todo') {
    outId = `td_${id}`;
    const todoPri = (priority === 'ui' || priority === 'i' || priority === 'high') ? 'high' : (priority === 'low' ? 'low' : 'normal');
    store.add('todos', { id: outId, title: outTitle, subjectId, dueDate, estMinutes, priority: todoPri, done: false, created: iso });
  } else {
    outId = `hw_${id}`;
    store.add('homework', { id: outId, title: outTitle, subjectId, dueDate, estMinutes, priority: priority === 'high' ? 'ui' : priority, category, tags, status: 'todo', created: iso });
  }

  return {
    ok, target, id: outId, title: outTitle, subjectId, dueDate: outDue, timeStr: outTime, estMinutes: outEst, tags,
    navigateTo: target === 'note' ? 'notes' : ((target === 'alarm' || target === 'event') ? 'today' : 'tasks')
  };
}

/**
 * Commit classified omnibar input atomically to Store (`homework`, `todos`, `folio_note`, `events`, or `saveCustomAlarm`).
 */
export function commitOmnibarEntry(rawText, overrideTarget = '', deps = {}) {
  const store = deps.store || getStore();
  const u = deps.u || getU();
  const zh = typeof deps.zh === 'boolean' ? deps.zh : isZh();
  if (!store) return { ok: false, reason: 'no_store' };

  const cls = classifyOmnibarInput(rawText, { store, u, zh, now: deps.now, disambigChoice: deps.disambigChoice, suppressedSlots: deps.suppressedSlots });
  if (!cls.cleanTitle && !String(rawText || '').trim()) return { ok: false, reason: 'empty' };
  const target = OMNIBAR_TARGETS.includes(overrideTarget) ? overrideTarget : cls.target;
  const dismissed = new Set(Array.isArray(deps.dismissedTags) ? deps.dismissedTags : []);
  const finalTags = (cls.tags || []).filter((tg) => !dismissed.has(tg));

  return commitStructuredOmnibarEntry({
    target,
    title: cls.cleanTitle,
    body: target === 'note' ? (cls.body || String(rawText || '').trim()) : '',
    subjectId: cls.subjectId,
    dueDate: cls.dueDate,
    timeStr: cls.timeStr,
    estMinutes: cls.estMinutes,
    priority: cls.priority,
    category: cls.category,
    repeat: cls.repeat || 'none',
    repeatDays: cls.repeatDays || [],
    tags: finalTags
  }, { store, u, zh });
}
