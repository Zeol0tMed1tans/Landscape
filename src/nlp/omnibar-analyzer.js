/**
 * @fileoverview Unified Offline Omnibar Analyzer (`omnibar-analyzer.js`).
 * Combines Chrono/Duckling bilingual temporal & duration parsing, logical
 * duration-vs-offset disambiguation, and Noema Micro-NLU v1 neural classification.
 * Pure ES module, zero network calls, zero `u`/`store`/`sync`/`calc` variable names.
 */
import { EXTENDED_SUBJECT_ALIASES, TAG_META, addCalendarDays } from './temporal-db.js';
import { parseTemporalEntities } from './temporal-parser.js';
import { predictOmnibarAI } from './ai-classifier.js';

const CAT_TAG_MAP = {
  exam: 'exam',
  final: 'exam',
  midterm: 'exam',
  test: 'test',
  quiz: 'test',
  icta: 'test',
  project: 'project',
  proj: 'project',
  essay: 'project',
  correction: 'correction',
  corrections: 'correction',
  correct: 'correction',
  corr: 'correction',
  hw: 'homework',
  homework: 'homework',
  reading: 'homework',
  read: 'homework',
  lab: 'homework',
  worksheet: 'homework',
  '考试': 'exam',
  '大考': 'exam',
  '测验': 'test',
  '小测': 'test',
  '项目': 'project',
  '论文': 'project',
  '订正': 'correction',
  '改错': 'correction',
  '纠错': 'correction',
  '作业': 'homework',
  '实验': 'homework',
  '阅读': 'homework'
};

const KNOWN_STRIP_TAG_RE = /(?:^|\s)#(exam|test|quiz|icta|project|proj|essay|corrections?|correct|corr|hw|homework|reading|read|lab|worksheet|review|考试|大考|测验|小测|项目|论文|订正|改错|纠错|作业|实验|阅读|复习)(?=\s|$|[.,;!?])/gi;

const PREFIX_MAP = [
  [/^(?:note|formula)\s*:\s*/i, 'note', ''],
  [/^(?:笔记|公式)\s*[:：]\s*/, 'note', ''],
  [/^#{1,3}\s+/, 'note', ''],
  [/^(?:alarm|bell|remind)\s*[:：]?\s+/i, 'alarm', ''],
  [/^(?:闹钟|提醒)\s*[:：]?\s*/, 'alarm', ''],
  [/^(?:event)\s*[:：]\s*/i, 'event', ''],
  [/^(?:日程)\s*[:：]\s*/, 'event', ''],
  [/^(?:correction|corr)\s*[:：]\s*/i, 'homework', 'correction'],
  [/^(?:订正|改错)\s*[:：]\s*/, 'homework', 'correction'],
  [/^(?:hw|homework)\s*[:：]\s*/i, 'homework', ''],
  [/^(?:作业)\s*[:：]\s*/, 'homework', ''],
  [/^(?:todo|task)\s*[:：]\s*/i, 'todo', ''],
  [/^(?:待办)\s*[:：]\s*/, 'todo', '']
];

function escapeRx(s) {
  return String(s || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Order-independent subject matcher against active Store subjects + extended alias DB.
 * @param {string} rawText
 * @param {string} cleanedRest
 * @param {any} storeRef
 */
export function resolveSubjectId(rawText, cleanedRest, storeRef) {
  const subjects = storeRef?.activeSubjects ? storeRef.activeSubjects() : [];
  if (!subjects.length) return '';

  const hayRaw = ` ${String(rawText || '').toLowerCase()} `;
  const exactHits = subjects.filter((sub) => [sub.name, sub.nameZh, sub.code].some((rawN) => {
    const n = String(rawN || '').toLowerCase().trim();
    if (!n || n.length < 2) return false;
    if (/[\u4e00-\u9fff]/.test(n)) return hayRaw.includes(n);
    return new RegExp(`[^a-z0-9]${escapeRx(n)}[^a-z0-9]`).test(hayRaw);
  }));
  if (exactHits.length === 1) return exactHits[0].id;

  const hayRest = ` ${String(cleanedRest || rawText || '').toLowerCase()} `;
  for (const terms of Object.values(EXTENDED_SUBJECT_ALIASES)) {
    const matched = terms.some((term) => (/[\u4e00-\u9fff]/.test(term)
      ? hayRest.includes(term)
      : new RegExp(`[^a-z0-9]${escapeRx(term)}[^a-z0-9]`).test(hayRest)));
    if (!matched) continue;
    const cand = subjects.filter((s) => {
      const sHay = `${s.name || ''} ${s.nameZh || ''} ${s.code || ''}`.toLowerCase();
      return terms.some((term) => sHay.includes(term));
    });
    if (cand.length === 1) return cand[0].id;
  }
  return '';
}

function formatDueBadge(dueDate, baseDay, dateUtil, zh) {
  if (!dueDate) return '';
  if (dueDate === baseDay) return zh ? '今天' : 'Today';
  if (dueDate === addCalendarDays(baseDay, 1)) return zh ? '明天' : 'Tomorrow';
  if (zh && dueDate === addCalendarDays(baseDay, 2)) return '后天';

  const sameYear = dueDate.slice(0, 4) === baseDay.slice(0, 4);
  if (!sameYear) {
    if (dateUtil?.formatDate) {
      return dateUtil.formatDate(dueDate, zh ? 'zh' : 'en', { day: 'numeric', month: 'short', year: 'numeric' });
    }
    return dueDate;
  }
  if (dateUtil?.formatDateShort) {
    return dateUtil.formatDateShort(dueDate, zh ? 'zh' : 'en');
  }
  return dueDate;
}

/**
 * Full offline Omnibar NLU pipeline combining local temporal/duration extraction,
 * subject deduction, Noema Micro-NLU v1 neural classification & tag categorization,
 * and duration-vs-later ambiguity generation.
 */
export function analyzeOmnibarInput(rawText, deps = {}) {
  const storeRef = deps.store;
  const dateUtil = deps.u;
  const zh = Boolean(deps.zh);
  const suppressed = deps.suppressedSlots
    ? (deps.suppressedSlots instanceof Set ? deps.suppressedSlots : new Set(deps.suppressedSlots))
    : null;
  const nowDate = deps.now instanceof Date
    ? deps.now
    : (typeof deps.now === 'number' ? new Date(deps.now) : new Date());
  const baseDay = dateUtil?.today ? dateUtil.today() : `${nowDate.getFullYear()}-${String(nowDate.getMonth() + 1).padStart(2, '0')}-${String(nowDate.getDate()).padStart(2, '0')}`;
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
      duePhrase: '',
      estMinutes: 0,
      priority: 'normal',
      category: 'homework',
      tags: [],
      aiTags: [],
      timeStr: '',
      timePhrase: '',
      repeat: 'none',
      repeatDays: [],
      repeatPhrase: '',
      confidence: 1,
      aiScores: {},
      aiSource: 'empty',
      modelName: 'Noema Micro-NLU v1',
      ambiguity: null,
      categorizedTags: [],
      badges: []
    };
  }

  let explicit = false;
  let target = '';
  let explicitCategory = '';
  let work = text;

  for (const [re, tgt, cat] of PREFIX_MAP) {
    const m = work.match(re);
    if (m) {
      explicit = true;
      target = tgt;
      if (cat) explicitCategory = cat;
      if (!/^#{1,3}\s+/.test(m[0])) work = work.slice(m[0].length).trim();
      break;
    }
  }

  // Extract explicit #tags
  const explicitTags = [];
  for (const m of work.matchAll(/#([a-zA-Z0-9_\u4e00-\u9fff-]+)/g)) {
    const tg = m[1].toLowerCase();
    if (!explicitTags.includes(tg)) explicitTags.push(tg);
  }
  for (const tg of explicitTags) {
    if (!explicitCategory && CAT_TAG_MAP[tg]) {
      explicitCategory = CAT_TAG_MAP[tg];
      break;
    }
  }
  // Strip known shorthand tags like #exam/#quiz/#lab from work for clean title
  const workNoKnownTags = work.replace(KNOWN_STRIP_TAG_RE, ' ').replace(/\s+/g, ' ').trim();

  // Order-independent temporal + duration + clock + priority + recurrence + ambiguity parsing
  const temp = parseTemporalEntities(workNoKnownTags, {
    baseDay,
    now: nowDate,
    zh,
    disambigChoice: deps.disambigChoice || '',
    suppressedSlots: suppressed
  });

  // Order-independent subject resolution
  const subjectId = suppressed?.has('subject') ? '' : resolveSubjectId(work, temp.rest, storeRef);
  const subjectName = subjectId && storeRef?.subjectName ? storeRef.subjectName(subjectId) : '';

  const hasExamCue = explicitCategory === 'exam' || explicitCategory === 'test'
    || /\b(icta|quiz|exam|test|midterm|final)\b|测验|考试|小测|大考|期中|期末/i.test(work);
  const hasCorrectionCue = explicitCategory === 'correction'
    || /\b(?:corrections?|correcting\s+works?|correct\s+works?|fix\s+mistakes?)\b|订正|改错|纠错/i.test(work);
  const hasStudyCues = Boolean(
    hasExamCue || hasCorrectionCue || subjectId || explicitTags.some((tg) => Boolean(CAT_TAG_MAP[tg]))
    || /\b(ws\d*|worksheet|lab|essay|homework|problem\s+set|chapter|ch\d+)\b|作业|练习|实验|论文/i.test(work)
  );
  const hasEventCue = /\b(meeting|club|practice|rehearsal|seminar|lecture|appointment|interview|showcase|concert|dinner|party|match|game)\b|日程|会议|社团|排练|讲座|面谈|面试|比赛|聚餐|活动/i.test(work);

  // Neural AI inference
  const ai = predictOmnibarAI(work, {
    hasDate: Boolean(temp.dueDate),
    hasTime: Boolean(temp.timeStr),
    hasDuration: Boolean(temp.estMinutes > 0),
    hasSubject: Boolean(subjectId),
    hasExplicitTag: explicitTags.length > 0,
    hasUrgent: temp.hwPriority === 'ui',
    hasImportant: temp.hwPriority === 'i' || temp.hwPriority === 'ui',
    hasExamCue
  });

  let aiSource = explicit ? 'explicit' : 'ai';
  let confidence = explicit ? 1 : ai.confidence;

  if (!target) {
    if (deps.disambigChoice === 'later' && !hasStudyCues && !hasEventCue) {
      target = 'alarm';
    } else if (temp.offsetMinutes > 0 && !subjectId && !hasStudyCues && !hasEventCue) {
      target = 'alarm';
    } else if (temp.timeStr && !temp.dueDate && !hasStudyCues && !hasEventCue && !/\n/.test(work) && work.length <= 48) {
      target = 'alarm';
    } else if (/\n/.test(work) && !hasStudyCues && !hasEventCue) {
      target = 'note';
    } else {
      target = ai.intent;
      // High-precision guard when explicit academic cues are present
      if ((hasExamCue || hasCorrectionCue || (subjectId && /\b(ws\d*|hw|worksheet|lab|essay|problem)\b|作业|练习|实验/i.test(work))) && target === 'todo') {
        target = 'homework';
      }
    }
  }

  // Merge tags: explicit #tags + phrase-detected tags + AI predicted tags (filtering duplicates)
  const aiTags = ai.tags.map((obj) => obj.id).filter((id) => !explicitTags.includes(id));
  if (hasCorrectionCue && !explicitTags.includes('correction') && !aiTags.includes('correction')) {
    aiTags.unshift('correction');
  }
  const mergedTags = [...explicitTags, ...aiTags];

  // Category deduction
  let category = explicitCategory || '';
  if (!category) {
    if (hasCorrectionCue || aiTags.includes('correction')) category = 'correction';
    else if (aiTags.includes('exam')) category = 'exam';
    else if (aiTags.includes('quiz')) category = 'test';
    else if (aiTags.includes('essay') || aiTags.includes('project')) category = 'project';
    else category = 'homework';
  }

  // Priority deduction (explicit/phrase first, else AI natural priority)
  let effectivePriority = temp.hwPriority || temp.priority;
  if (!effectivePriority) {
    if (ai.priority === 'urgent' && ai.priorityConfidence >= 0.65) effectivePriority = 'ui';
    else if (ai.priority === 'important' && ai.priorityConfidence >= 0.65) effectivePriority = 'i';
    else effectivePriority = 'normal';
  }

  // Clean title
  let cleanTitle = temp.rest || work;
  if (target === 'alarm') {
    cleanTitle = temp.rest
      .replace(/^(?:at|for|to|wake\s+me\s+up(?:\s+to)?|remind\s+me(?:\s+to)?)\s+/i, '')
      .replace(/^(?:叫我|提醒我)\s*/, '')
      .replace(/^[-—:\s]+/, '')
      .trim() || (zh ? '学习提醒' : 'Study Bell');
  } else {
    cleanTitle = (temp.rest || work).replace(/^(?:due|to)\s+/i, '').trim() || text;
  }

  // Enrich ambiguity descriptor with localized target label
  let ambiguity = temp.ambiguity ? { ...temp.ambiguity } : null;
  if (ambiguity) {
    const namesZh = { homework: '作业', todo: '待办', note: '笔记', alarm: '闹钟', event: '日程' };
    const namesEn = { homework: 'Homework', todo: 'Task', note: 'Note', alarm: 'Alarm', event: 'Event' };
    ambiguity.itemLabel = (zh ? namesZh[target] : namesEn[target]) || (zh ? '任务' : 'task');
  }

  // Build rich categorizedTags & flat badges
  const categorizedTags = [];
  const badges = [];
  if (subjectName) {
    categorizedTags.push({ slot: 'subject', value: subjectId, label: subjectName, rawPhrase: subjectName, icon: 'book', source: 'lexicon', removable: false, restorable: true });
    badges.push(subjectName);
  }
  if (temp.timeStr) {
    const tLabel = temp.timePhrase && !/^\d{1,2}:\d{2}$/.test(temp.timePhrase)
      ? `${temp.timeStr} · ${temp.timePhrase}`
      : temp.timeStr;
    categorizedTags.push({ slot: 'time', value: temp.timeStr, label: tLabel, rawPhrase: temp.timePhrase, icon: 'alarm', source: 'temporal', removable: false, restorable: true });
    badges.push(temp.timeStr);
  }
  if (temp.dueDate) {
    const dueLabel = formatDueBadge(temp.dueDate, baseDay, dateUtil, zh);
    const fullDueLabel = temp.duePhrase && temp.duePhrase.toLowerCase() !== dueLabel.toLowerCase() && temp.duePhrase !== temp.dueDate
      ? `${dueLabel} · ${temp.duePhrase}`
      : dueLabel;
    categorizedTags.push({ slot: 'dueDate', value: temp.dueDate, label: fullDueLabel, shortLabel: dueLabel, rawPhrase: temp.duePhrase, icon: 'calendar', source: 'temporal', removable: false, restorable: true });
    badges.push(dueLabel);
  }
  if (temp.repeat && temp.repeat !== 'none') {
    const dayNames = zh ? ['一', '二', '三', '四', '五', '六', '日'] : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const baseRep = temp.repeat === 'daily'
      ? (zh ? '每天' : 'Daily')
      : temp.repeat === 'weekdays'
        ? (zh ? '工作日' : 'Weekdays')
        : (temp.repeatDays?.length
            ? (zh ? `每周${temp.repeatDays.map((d) => dayNames[d]).join('')}` : `Every ${temp.repeatDays.map((d) => dayNames[d]).join(' ')}`)
            : (zh ? '每周' : 'Weekly'));
    categorizedTags.push({ slot: 'repeat', value: temp.repeat, days: temp.repeatDays, label: baseRep, rawPhrase: temp.repeatPhrase, icon: 'calendar', source: 'temporal', removable: false, restorable: true });
    badges.push(baseRep);
  }
  if (temp.estMinutes > 0) {
    const estLabel = temp.estMinutes >= 60 && temp.estMinutes % 60 === 0
      ? `${temp.estMinutes / 60}${zh ? ' 小时' : 'h'}`
      : `${temp.estMinutes}${zh ? ' 分钟' : 'm'}`;
    categorizedTags.push({ slot: 'duration', value: temp.estMinutes, label: estLabel, rawPhrase: temp.durationPhrase, icon: 'hourglass', source: 'duration', removable: false, restorable: true });
    badges.push(`${temp.estMinutes}m`);
  }
  if (effectivePriority === 'ui' || effectivePriority === 'high') {
    categorizedTags.push({ slot: 'priority', value: effectivePriority, label: zh ? '高优先级 !!' : 'Urgent !!', rawPhrase: temp.priorityPhrase || '!!', icon: 'flame', source: temp.priorityPhrase ? 'temporal' : 'ai', removable: false, restorable: true });
    badges.push('!!');
  } else if (effectivePriority === 'i') {
    categorizedTags.push({ slot: 'priority', value: 'i', label: zh ? '重要 !' : 'Important !', rawPhrase: temp.priorityPhrase || '!', icon: 'flame', source: temp.priorityPhrase ? 'temporal' : 'ai', removable: false, restorable: true });
    badges.push('!');
  }
  if (category === 'exam') {
    badges.push(zh ? '测验/大考' : 'EXAM/ICTA');
  }

  for (const tg of explicitTags) {
    const tagStr = `#${tg}`;
    categorizedTags.push({ slot: 'tag', value: tg, label: tagStr, icon: TAG_META[tg]?.icon || 'tag', source: 'explicit', removable: false });
    if (!badges.includes(tagStr)) badges.push(tagStr);
  }
  if (hasCorrectionCue && !explicitTags.some((tg) => CAT_TAG_MAP[tg] === 'correction')) {
    const corrMeta = TAG_META.correction;
    const corrTagStr = zh ? '#订正' : '#correction';
    categorizedTags.push({
      slot: 'tag',
      value: 'correction',
      label: corrTagStr,
      title: zh ? corrMeta.zh : corrMeta.en,
      icon: corrMeta.icon,
      source: 'lexicon',
      removable: false
    });
    if (!badges.includes(corrTagStr)) badges.push(corrTagStr);
  }
  for (const aiTagObj of ai.tags) {
    if (explicitTags.includes(aiTagObj.id)) continue;
    const meta = TAG_META[aiTagObj.id];
    const tagStr = `#${aiTagObj.id}`;
    categorizedTags.push({
      slot: 'ai_tag',
      value: aiTagObj.id,
      label: tagStr,
      title: meta ? (zh ? meta.zh : meta.en) : aiTagObj.id,
      icon: meta?.icon || 'tag',
      source: 'ai',
      confidence: aiTagObj.prob,
      removable: true
    });
    if (!badges.includes(tagStr)) badges.push(tagStr);
  }

  return {
    target,
    explicit,
    cleanTitle,
    body: target === 'note' ? work : '',
    parsed: {
      raw: text,
      title: cleanTitle,
      subjectId,
      dueDate: temp.dueDate,
      duePhrase: temp.duePhrase,
      timeStr: temp.timeStr,
      timePhrase: temp.timePhrase,
      estMinutes: temp.estMinutes,
      category,
      priority: effectivePriority === 'ui' || effectivePriority === 'i' ? 'high' : effectivePriority,
      hwPriority: effectivePriority,
      ambiguity,
      repeat: temp.repeat || 'none',
      repeatDays: temp.repeatDays || [],
      repeatPhrase: temp.repeatPhrase || '',
      badges: categorizedTags
    },
    subjectId,
    subjectName,
    dueDate: temp.dueDate,
    duePhrase: temp.duePhrase,
    estMinutes: temp.estMinutes,
    priority: effectivePriority,
    category,
    tags: mergedTags,
    aiTags,
    timeStr: temp.timeStr,
    timePhrase: temp.timePhrase,
    repeat: temp.repeat || 'none',
    repeatDays: temp.repeatDays || [],
    repeatPhrase: temp.repeatPhrase || '',
    confidence,
    aiScores: ai.intentScores,
    aiSource,
    modelName: ai.modelName,
    ambiguity,
    categorizedTags,
    badges
  };
}
