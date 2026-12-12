/**
 * @fileoverview Pure Offline Smart Omnibar Engine (`omnibar.js`).
 * Zero network calls, <1ms intent classification (Notes vs Homework vs Todo vs
 * Exam/ICTA vs Alarm vs Event), Tab ghost-text completion, and atomic Store commits.
 */
import { getStore, getU } from './env.js';
import { getChunk } from './chunks.js';
import { parseQuickLine } from './parser.js';
import { pad2, parseHm, saveCustomAlarm } from './alarms.js';
import { isZh } from './i18n.js';

export const OMNIBAR_TARGETS = ['homework', 'todo', 'note', 'alarm', 'event'];

export const WILDCARD_GREETINGS = {
  en: [
    'Orchestrating life, {name}',
    'Architecting the hours, {name}',
    'Fortune favors the curious, {name}',
    'What shall we conjure today, {name}?'
  ],
  zh: [
    '谱写生活，{name}',
    '执笔岁月，{name}',
    '运筹帷幄，{name}',
    '今日当有何妙笔，{name}？'
  ]
};

const GREETINGS = {
  morning: {
    en: [
      'Seek for truth, {name}',
      'Hark, the morning breaks — onward, {name}',
      'What fortune hath the dawn prepared, {name}?',
      'Seize the golden hour, {name}',
      'The day is yours to command, {name}'
    ],
    zh: [
      '求索真理，{name}',
      '晨钟初响，万象更新，{name}',
      '一日之计在于晨，{name}',
      '朝气蓬勃，今日可期，{name}'
    ]
  },
  afternoon: {
    en: [
      'Seek for truth, {name}',
      'Strike while the noon sun burns bright, {name}',
      'Stand steadfast in the high noon, {name}',
      'Momentum favors the bold, {name}',
      'Half the sun remains — make it count, {name}'
    ],
    zh: [
      '求索真理，{name}',
      '日正中天，趁势而行，{name}',
      '稳如磐石，专注当下，{name}',
      '午后乘风，势不可挡，{name}'
    ]
  },
  evening: {
    en: [
      'At dusk, the wise gather their stars, {name}',
      'Twilight descends — light thy lamp, {name}',
      'The evening hush belongs to thee, {name}',
      'Crown the day in quiet brilliance, {name}'
    ],
    zh: [
      '暮色四合，智者拾星，{name}',
      '华灯初上，秉烛夜读，{name}',
      '晚风拂面，静享此刻，{name}',
      '以从容收尾今日，{name}'
    ]
  },
  night: {
    en: [
      'Dance the night away, {name}!',
      'Keep thy candle lit, {name}',
      'The witching hour bids thee onward, {name}',
      'In the deep of night, minds burn brightest, {name}',
      'Stars keep watch with thee tonight, {name}'
    ],
    zh: [
      '尽情起舞于星夜，{name}！',
      '秉烛长明，独步星河，{name}',
      '万籁俱寂，思绪最明，{name}',
      '今夜星辰与你同守，{name}'
    ]
  }
};

export const CHRISTMAS_GREETINGS = {
  eve: {
    en: [
      'Silent night, bright hearth — merry Christmas Eve, {name}',
      "Twas the night before Christmas, {name} — hang thy lantern high",
      'Snow falls softly on Christmas Eve, {name}',
      'Keep thy hearth aglow this Christmas Eve, {name}',
      'Bells wait for midnight — dance the Eve away, {name}!'
    ],
    zh: [
      '平安夜钟声将近，灯火可亲，{name}',
      '冬雪落窗前，平安夜安好，{name}',
      '平安夜星河璀璨，愿你顺遂，{name}',
      '今宵平安夜，围炉听雪，{name}'
    ]
  },
  day: {
    en: [
      'Merry Christmas, {name} — may joy crown thy day',
      'Glad tidings of great joy, {name} — Merry Christmas!',
      'Yuletide greetings, {name} — feast, rest, and shine',
      'A bright and merry Christmas to thee, {name}',
      'Hark, the Christmas bells ring for thee, {name}!'
    ],
    zh: [
      '圣诞快乐，{name}！愿喜乐与星光常伴',
      '佳节安康，圣诞快乐，{name}',
      '冬日暖阳，圣诞欢愉，{name}',
      '岁末欢歌，圣诞吉庆，{name}'
    ]
  },
  days: {
    en: [
      'Merry Yuletide days, {name} — linger in the warmth',
      'The Christmas days glow softly onward, {name}',
      'Keep the Yuletide spirit bright, {name}',
      'Winter rest and festive cheer belong to thee, {name}'
    ],
    zh: [
      '圣诞佳节余韵犹温，慢享冬日，{name}',
      '岁末冬日暖意长存，{name}',
      '佳节连日，愿你从容欢喜，{name}'
    ]
  }
};

export function getPoeticGreeting(name = '', now = new Date(), zh = isZh(), opts = {}) {
  const dt = now instanceof Date ? now : new Date(now);
  const m = dt.getMonth();
  const d = dt.getDate();
  const h = dt.getHours();
  const bucket = (h < 5 || h >= 21) ? 'night' : h < 12 ? 'morning' : h < 18 ? 'afternoon' : 'evening';
  const langKey = zh ? 'zh' : 'en';
  const roll = typeof opts?.roll === 'number' ? opts.roll : Math.random();
  let list;
  if (m === 11 && d === 24) list = CHRISTMAS_GREETINGS.eve[langKey];
  else if (m === 11 && d === 25) list = CHRISTMAS_GREETINGS.day[langKey];
  else if (m === 11 && d >= 26 && d <= 28) list = CHRISTMAS_GREETINGS.days[langKey];
  else list = roll < 0.15 ? WILDCARD_GREETINGS[langKey] : GREETINGS[bucket][langKey];
  let idx;
  if (typeof opts?.seed === 'number') idx = Math.abs(Math.floor(opts.seed)) % list.length;
  else if (typeof opts?.roll === 'number') idx = Math.floor(Math.abs(roll) * 97) % list.length;
  else idx = Math.floor(Math.random() * list.length);
  const display = String(name || '').trim() || (zh ? '旅人' : 'Traveler');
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
      disambigChoice: deps.disambigChoice || ''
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
    [/^(?:hw|homework|作业)\s*[:：]\s*/i, 'homework'],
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
    const cues = Boolean(parsed.category === 'exam' || parsed.dueDate || parsed.estMinutes || parsed.subjectId || parsedTags.length || /\b(quiz|exam|ws\d*|lab)\b|测验|考试/i.test(work));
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
    const res = saveCustomAlarm({ time: timeStr || '08:00', label: outTitle, subjectId, days: [], enabled: true }, { store });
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
    store.add('events', { id: outId, title: outTitle || (zh ? '日程' : 'Event'), date: outDue, time: timeStr, repeat: 'none', created: iso });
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

  const cls = classifyOmnibarInput(rawText, { store, u, zh, now: deps.now, disambigChoice: deps.disambigChoice });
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
    tags: finalTags
  }, { store, u, zh });
}
