/**
 * @fileoverview Pure Offline Smart Omnibar Engine (`omnibar.js`).
 * Zero network calls, <1ms intent classification (Notes vs Homework vs Todo vs
 * Exam/ICTA vs Alarm vs Event), Tab ghost-text completion, and atomic Store commits.
 */
import { getStore, getU } from './env.js';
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
 * Classify free-form input offline into { target, cleanTitle, parsed, badges, ... }.
 * @param {string} rawText
 * @param {{ store?: any, u?: any, zh?: boolean }} [deps]
 */
export function classifyOmnibarInput(rawText, deps = {}) {
  const store = deps.store || getStore();
  const u = deps.u || getU();
  const zh = typeof deps.zh === 'boolean' ? deps.zh : isZh();
  const text = String(rawText || '').trim();
  if (!text) {
    return {
      target: 'homework',
      explicit: false,
      cleanTitle: '',
      body: '',
      subjectId: '',
      subjectName: '',
      dueDate: '',
      estMinutes: 0,
      priority: 'normal',
      category: 'homework',
      tags: [],
      timeStr: '',
      badges: []
    };
  }

  let explicit = false;
  let target = '';
  let work = text;

  const prefixMap = [
    [/^(?:note|formula)\s*:\s*/i, 'note'],
    [/^(?:笔记|公式)\s*[:：]\s*/, 'note'],
    [/^#{1,3}\s+/, 'note'],
    [/^(?:alarm|bell|remind)\s*[:：]?\s+/i, 'alarm'],
    [/^(?:闹钟|提醒)\s*[:：]?\s*/, 'alarm'],
    [/^(?:event)\s*[:：]\s*/i, 'event'],
    [/^(?:日程)\s*[:：]\s*/, 'event'],
    [/^(?:hw|homework)\s*[:：]\s*/i, 'homework'],
    [/^(?:作业)\s*[:：]\s*/, 'homework'],
    [/^(?:todo|task)\s*[:：]\s*/i, 'todo'],
    [/^(?:待办)\s*[:：]\s*/, 'todo']
  ];

  for (const [re, tgt] of prefixMap) {
    const m = work.match(re);
    if (m) {
      explicit = true;
      target = tgt;
      if (!/^#{1,3}\s+/.test(m[0])) work = work.slice(m[0].length).trim();
      break;
    }
  }

  const { timeStr, rest: textNoTime } = extractTimeToken(work);
  const parsed = parseQuickLine(work, { store, u });
  const parsedTags = Array.from(work.matchAll(/#([a-zA-Z0-9_\u4e00-\u9fff-]+)/g)).map((m) => m[1].toLowerCase());

  if (!target) {
    const hasExam = parsed.category === 'exam' || /\b(icta|quiz|exam|test)\b|测验|考试/i.test(work);
    const hasStudyCues = Boolean(
      hasExam ||
      parsed.dueDate ||
      parsed.estMinutes ||
      Boolean(parsed.priority && parsed.priority !== 'normal') ||
      parsed.subjectId ||
      parsedTags.length ||
      /\b(ws\d*|worksheet|lab|essay|ch\d+)\b/i.test(work)
    );
    if (timeStr && !hasStudyCues) {
      target = 'alarm';
    } else if (work.includes('\n') || work.length > 48 || /[`*]/.test(work)) {
      if (!hasExam && !parsed.dueDate && !parsed.estMinutes) target = 'note';
    }
    if (!target) {
      target = hasStudyCues ? 'homework' : 'todo';
    }
  }

  const cleanTitle = (target === 'alarm' ? (textNoTime.replace(/^[-—:\s]+/, '').trim() || (zh ? '学习提醒' : 'Study Bell')) : (parsed.title || work || text)).trim();
  const subjectName = parsed.subjectId && store?.subjectName ? store.subjectName(parsed.subjectId) : '';

  const badges = [];
  if (subjectName) badges.push(subjectName);
  if (timeStr) badges.push(timeStr);
  if (parsed.dueDate) badges.push(parsed.dueDate);
  if (parsed.estMinutes) badges.push(`${parsed.estMinutes}m`);
  if (parsed.hwPriority === 'ui' || parsed.priority === 'high') badges.push('!!');
  if (parsed.category === 'exam') badges.push(zh ? '测验/ICTA' : 'EXAM/ICTA');
  for (const tg of parsedTags) {
    if (!badges.includes(`#${tg}`)) badges.push(`#${tg}`);
  }

  return {
    target,
    explicit,
    cleanTitle,
    body: target === 'note' ? work : '',
    parsed,
    subjectId: parsed.subjectId || '',
    subjectName,
    dueDate: parsed.dueDate || '',
    estMinutes: parsed.estMinutes || 0,
    priority: parsed.hwPriority || parsed.priority || 'normal',
    category: parsed.category || 'homework',
    tags: parsedTags,
    timeStr,
    badges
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
 * Commit classified omnibar input atomically to Store (`homework`, `todos`, `folio_note`, `events`, or `saveCustomAlarm`).
 */
export function commitOmnibarEntry(rawText, overrideTarget = '', deps = {}) {
  const store = deps.store || getStore();
  const u = deps.u || getU();
  const zh = typeof deps.zh === 'boolean' ? deps.zh : isZh();
  if (!store) return { ok: false, reason: 'no_store' };

  const cls = classifyOmnibarInput(rawText, { store, u, zh });
  if (!cls.cleanTitle && !String(rawText || '').trim()) return { ok: false, reason: 'empty' };
  const target = OMNIBAR_TARGETS.includes(overrideTarget) ? overrideTarget : cls.target;
  const now = Date.now();
  const iso = new Date(now).toISOString();
  const id = `om_${now.toString(36)}_${Math.random().toString(36).slice(2, 6)}`;

  if (target === 'alarm') {
    const res = saveCustomAlarm({
      time: cls.timeStr || '08:00',
      label: cls.cleanTitle,
      subjectId: cls.subjectId,
      days: [],
      enabled: true
    }, { store });
    return { ok: Boolean(res), target: 'alarm', id: res?.id || '', title: cls.cleanTitle, timeStr: res?.time || '08:00', navigateTo: 'today' };
  }

  if (target === 'note') {
    const titleLine = cls.cleanTitle.split('\n')[0].slice(0, 100) || (zh ? '无题笔记' : 'Untitled Note');
    store.add('folio_note', {
      id: `fn_${now.toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      title: titleLine,
      body: cls.body || String(rawText || '').trim(),
      subjectId: cls.subjectId ? `ps_${cls.subjectId}` : '',
      tags: cls.tags,
      starred: false,
      created: now,
      updated: now
    });
    return { ok: true, target: 'note', id, title: titleLine, navigateTo: 'notes' };
  }

  if (target === 'event') {
    store.add('events', {
      id: `ev_${id}`,
      title: cls.cleanTitle,
      date: cls.dueDate || u?.today?.() || '',
      time: cls.timeStr || '',
      repeat: 'none',
      created: iso
    });
    return { ok: true, target: 'event', id: `ev_${id}`, title: cls.cleanTitle, navigateTo: 'today' };
  }

  if (target === 'todo') {
    store.add('todos', {
      id: `td_${id}`,
      title: cls.cleanTitle,
      subjectId: cls.subjectId,
      dueDate: cls.dueDate || '',
      estMinutes: cls.estMinutes || Number(store.settings?.()?.defaultEstimate) || 30,
      priority: cls.priority === 'ui' ? 'high' : cls.priority,
      done: false,
      created: iso
    });
    return { ok: true, target: 'todo', id: `td_${id}`, title: cls.cleanTitle, navigateTo: 'tasks' };
  }

  // Default: Homework (including Exam / ICTA)
  store.add('homework', {
    id: `hw_${id}`,
    title: cls.cleanTitle,
    subjectId: cls.subjectId,
    dueDate: cls.dueDate || '',
    estMinutes: cls.estMinutes || Number(store.settings?.()?.defaultEstimate) || 30,
    priority: cls.priority || 'normal',
    category: cls.category || 'homework',
    tags: cls.tags,
    status: 'todo',
    created: iso
  });
  return { ok: true, target: 'homework', id: `hw_${id}`, title: cls.cleanTitle, navigateTo: 'tasks' };
}
