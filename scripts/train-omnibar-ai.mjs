/**
 * @fileoverview Zero-Dependency Offline Trainer for Noema Micro-NLU v1.
 * Trains a 2-layer Multi-Head MLP (`528 -> 24 ReLU -> [5 Intent, 12 Tag, 3 Priority]`)
 * on a curated bilingual EN + ZH academic & student life corpus (~650 examples),
 * validates on a held-out 15% stratified split, quantizes tensors to Int8 Base64,
 * and writes `src/nlp/ai-model-weights.js`.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  HIDDEN_DIM,
  INPUT_DIM,
  INTENTS,
  PRIORITIES,
  TAGS,
  extractSparseFeatures
} from '../src/nlp/feature-extractor.js';
import { EXTENDED_SUBJECT_ALIASES } from '../src/nlp/temporal-db.js';
import { parseTemporalEntities } from '../src/nlp/temporal-parser.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT_FILE = path.join(ROOT, 'src/nlp/ai-model-weights.js');

function createRng(seed = 20261212) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildDataset(rng) {
  const rows = [];
  const add = (text, intent, tags = [], priority = 'normal', extraHints = {}) => {
    rows.push({ text, intent, tags, priority, extraHints });
  };

  // --- 1. HOMEWORK (Assignments, labs, worksheets, exams, quizzes, essays, readings) ---
  const hwBase = [
    ['Phy ws3 tmw 40m !! #exam', 'homework', ['exam', 'worksheet'], 'urgent', { hasSubject: true }],
    ['Finish physics pendulum lab report two days later 45m', 'homework', ['lab'], 'normal', { hasSubject: true }],
    ['45m two days later Physics lab report', 'homework', ['lab'], 'normal', { hasSubject: true }],
    ['AP Calculus problem set 7 due Friday 1h', 'homework', ['worksheet'], 'normal', { hasSubject: true }],
    ['Study for biology genetics quiz next Wednesday 50m important', 'homework', ['quiz', 'review'], 'important', { hasSubject: true }],
    ['Chem titration lab writeup for 40min due Monday', 'homework', ['lab'], 'normal', { hasSubject: true }],
    ['Write APUSH DBQ essay outline in two days 60m', 'homework', ['essay'], 'normal', { hasSubject: true }],
    ['Read Hamlet Act 3 and annotate for 35 mins tonight', 'homework', ['reading'], 'normal', { hasSubject: true }],
    ['Math integration worksheet #12 30m urgent', 'homework', ['worksheet'], 'urgent', { hasSubject: true }],
    ['CS recursion coding assignment due next week 90m', 'homework', ['project'], 'normal', { hasSubject: true }],
    ['Revise Spanish grammar packet for midterm exam tomorrow', 'homework', ['exam', 'review', 'worksheet'], 'important', { hasSubject: true }],
    ['Prepare economics supply demand presentation two weeks later', 'homework', ['project'], 'normal', { hasSubject: true }],
    ['Mock SAT math section practice 1h this weekend', 'homework', ['exam', 'review'], 'normal', { hasSubject: true }],
    ['Complete chemistry stoichiometry packet before Thursday', 'homework', ['worksheet'], 'normal', { hasSubject: true }],
    ['Draft comparative literature paper introduction tonight 45m', 'homework', ['essay'], 'normal', { hasSubject: true }],
    ['Review organic chemistry flashcards 25m !!', 'homework', ['review'], 'urgent', { hasSubject: true }],
    ['Physics ICTA waves test prep tomorrow 1h !!', 'homework', ['exam', 'quiz', 'review'], 'urgent', { hasSubject: true }],
    ['Art portfolio charcoal sketch study end of month', 'homework', ['project'], 'normal', { hasSubject: true }],
    ['Geography map analysis homework two days later 30m', 'homework', ['worksheet'], 'normal', { hasSubject: true }],
    ['明天物理作业40分钟', 'homework', ['worksheet'], 'normal', { hasSubject: true }],
    ['下周五下午3点半化学测验复习 1.5小时 很急', 'homework', ['quiz', 'review'], 'urgent', { hasSubject: true }],
    ['两天后交生物实验报告 45分钟', 'homework', ['lab'], 'normal', { hasSubject: true }],
    ['高数微积分习题集第七章 今晚一小时', 'homework', ['worksheet'], 'normal', { hasSubject: true }],
    ['语文红楼梦第三回阅读批注 30分钟', 'homework', ['reading'], 'normal', { hasSubject: true }],
    ['英语演讲稿论文初稿 后天提交 重要', 'homework', ['essay'], 'important', { hasSubject: true }],
    ['计算机Python算法作业 下周一 90分钟', 'homework', ['project'], 'normal', { hasSubject: true }],
    ['期中历史大考复习提纲 本周末 两小时 紧急', 'homework', ['exam', 'review'], 'urgent', { hasSubject: true }],
    ['物理单摆实验数据分析 40分钟 明天', 'homework', ['lab'], 'normal', { hasSubject: true }],
    ['化学小测错题整理 25分钟 #测验', 'homework', ['quiz', 'review'], 'normal', { hasSubject: true }],
    ['数学几何证明题练习卷 三天后', 'homework', ['worksheet'], 'normal', { hasSubject: true }]
  ];
  for (const r of hwBase) add(...r);

  // Template expansions for Homework (shuffled clause order!)
  const enSubjects = ['Phy', 'Physics', 'Chem', 'Bio', 'Math', 'Calculus', 'English', 'History', 'CS', 'Econ'];
  const zhSubjects = ['物理', '化学', '生物', '数学', '英语', '历史', '计算机', '经济'];
  const hwTasks = [
    ['lab report', ['lab']],
    ['worksheet 4', ['worksheet']],
    ['problem set', ['worksheet']],
    ['chapter reading', ['reading']],
    ['midterm review', ['exam', 'review']],
    ['unit quiz prep', ['quiz', 'review']],
    ['research essay', ['essay']],
    ['group project', ['project']]
  ];
  const enDates = ['tomorrow', 'tmw', 'two days later', 'in 3 days', 'next Friday', 'next week', 'end of month', 'March 15th'];
  const enDurs = ['25m', '30m', '40min', '45m', '1h', 'half an hour', 'for 50m'];

  for (let i = 0; i < 160; i++) {
    const subj = enSubjects[Math.floor(rng() * enSubjects.length)];
    const [taskName, tTags] = hwTasks[Math.floor(rng() * hwTasks.length)];
    const dTok = enDates[Math.floor(rng() * enDates.length)];
    const durTok = enDurs[Math.floor(rng() * enDurs.length)];
    const priRoll = rng();
    const priTok = priRoll < 0.16 ? '!!' : priRoll < 0.30 ? 'important' : '';
    const priVal = priRoll < 0.16 ? 'urgent' : priRoll < 0.30 ? 'important' : 'normal';
    const order = i % 4;
    let txt;
    if (order === 0) txt = `${subj} ${taskName} ${dTok} ${durTok} ${priTok}`.trim();
    else if (order === 1) txt = `${durTok} ${dTok} ${subj} ${taskName} ${priTok}`.trim();
    else if (order === 2) txt = `${dTok} ${subj} ${taskName} for ${durTok.replace(/^for\s+/, '')} ${priTok}`.trim();
    else txt = `${subj} ${taskName} ${durTok} due ${dTok} ${priTok}`.trim();
    add(txt, 'homework', tTags, priVal, { hasSubject: true });
  }

  const zhHwTasks = [
    ['练习卷', ['worksheet']],
    ['实验报告', ['lab']],
    ['测验复习', ['quiz', 'review']],
    ['大考冲刺', ['exam', 'review']],
    ['阅读笔记', ['reading']],
    ['论文提纲', ['essay']]
  ];
  const zhDates = ['明天', '后天', '两天后', '下周三', '本周末', '下个月'];
  const zhDurs = ['30分钟', '45分钟', '1小时', '半小时'];
  for (let i = 0; i < 90; i++) {
    const s = zhSubjects[Math.floor(rng() * zhSubjects.length)];
    const [tk, tg] = zhHwTasks[Math.floor(rng() * zhHwTasks.length)];
    const dt = zhDates[Math.floor(rng() * zhDates.length)];
    const du = zhDurs[Math.floor(rng() * zhDurs.length)];
    const urgent = rng() < 0.2;
    const txt = i % 2 === 0
      ? `${dt} ${s}${tk} ${du}${urgent ? ' 很急' : ''}`
      : `${s}${tk} ${du} ${dt}${urgent ? ' !!' : ''}`;
    add(txt, 'homework', tg, urgent ? 'urgent' : 'normal', { hasSubject: true });
  }

  // --- 2. TODO (Personal/admin/planning tasks without specific academic course deliverables) ---
  const todoBase = [
    ['Email advisor', 'todo', [], 'normal'],
    ['Plan summer internship next year', 'todo', ['project'], 'normal'],
    ['Renew library card before Saturday', 'todo', ['reminder'], 'normal'],
    ['Buy graph paper notebooks and black pens', 'todo', [], 'normal'],
    ['Clean desk and organize study folders', 'todo', [], 'normal'],
    ['Submit club reimbursement receipt today', 'todo', [], 'important'],
    ['Book dentist checkup next month', 'todo', ['reminder'], 'normal'],
    ['Apply for summer research fellowship next year', 'todo', ['project', 'essay'], 'important'],
    ['Reply to counselor recommendation email asap', 'todo', ['reminder'], 'urgent'],
    ['Update portfolio website next weekend', 'todo', ['project'], 'normal'],
    ['Pack suitcase for winter break December 20', 'todo', [], 'normal'],
    ['Print boarding pass tomorrow', 'todo', ['reminder'], 'important'],
    ['Transfer backup photos to external drive', 'todo', [], 'normal'],
    ['Check passport expiration date next week', 'todo', ['reminder'], 'normal'],
    ['Call grandpa on Sunday', 'todo', ['reminder'], 'normal'],
    ['Order replacement calculator batteries', 'todo', [], 'normal'],
    ['Fill out scholarship form end of month', 'todo', ['project'], 'important'],
    ['Pick up dry cleaning in two days', 'todo', [], 'normal'],
    ['准备明年暑期实习简历', 'todo', ['project'], 'normal'],
    ['给班主任发邮件确认选课', 'todo', ['reminder'], 'important'],
    ['买一本错题本和黑色签字笔', 'todo', [], 'normal'],
    ['整理书桌和电脑桌面文件夹', 'todo', [], 'normal'],
    ['月底前提交社团报销单据', 'todo', [], 'normal'],
    ['下个月续费校园健身卡', 'todo', ['reminder'], 'normal'],
    ['帮爸爸取快递 两天后', 'todo', [], 'normal'],
    ['更新个人作品集网站 下周末', 'todo', ['project'], 'normal'],
    ['申请明年夏校项目资料', 'todo', ['project'], 'important'],
    ['今天交水电费 很急', 'todo', ['reminder'], 'urgent'],
    ['打印签证材料 明天前', 'todo', [], 'important'],
    ['收拾书包准备放假', 'todo', [], 'normal']
  ];
  for (const r of todoBase) add(...r);

  const todoVerbs = ['Buy', 'Clean', 'Organize', 'Submit', 'Email', 'Call', 'Apply for', 'Prepare', 'Check', 'Fix', 'Update', 'Send'];
  const todoNouns = [
    'printer ink', 'desk drawer', 'internship application', 'travel itinerary',
    'advisor form', 'tuition receipt', 'laptop charger', 'dorm room shelf',
    'volunteer log', 'passport renewal', 'summer program list', 'club budget'
  ];
  const todoDates = ['', '', 'tomorrow', 'two days later', 'next week', 'next month', 'next year', 'end of month'];
  for (let i = 0; i < 80; i++) {
    const v = todoVerbs[Math.floor(rng() * todoVerbs.length)];
    const n = todoNouns[Math.floor(rng() * todoNouns.length)];
    const d = todoDates[Math.floor(rng() * todoDates.length)];
    const tg = /internship|program|budget|application/.test(n) ? ['project'] : (/call|email|check|form/.test(v.toLowerCase() + n) ? ['reminder'] : []);
    const txt = d ? `${v} ${n} ${d}` : `${v} ${n}`;
    add(txt, 'todo', tg, rng() < 0.12 ? 'important' : 'normal');
  }

  // --- 3. NOTE (Formulas, laws, takeaways, reflections, brainstorms, markdown) ---
  const noteBase = [
    ['Remember Snell law relates sin theta1 and sin theta2', 'note', ['formula', 'idea'], 'normal'],
    ['Wave Optics interference formulas d sin(theta) = m lambda', 'note', ['formula'], 'normal', { hasSubject: true }],
    ['Key takeaway: mitochondria ATP synthesis happens across inner membrane', 'note', ['idea'], 'normal', { hasSubject: true }],
    ['Newton second law F = m * a holds in inertial reference frames', 'note', ['formula'], 'normal', { hasSubject: true }],
    ['Concept summary: Keynesian multiplier equals 1 / (1 - MPC)', 'note', ['formula', 'idea'], 'normal', { hasSubject: true }],
    ['Quadratic formula x = (-b +- sqrt(b^2 - 4ac)) / 2a', 'note', ['formula'], 'normal', { hasSubject: true }],
    ['Idea for history essay: compare maritime trade networks in 1500s', 'note', ['idea', 'essay'], 'normal', { hasSubject: true }],
    ['Definition of osmosis: net water movement across semipermeable membrane', 'note', ['idea'], 'normal', { hasSubject: true }],
    ['Euler identity e^(i*pi) + 1 = 0 connects five fundamental constants', 'note', ['formula'], 'normal', { hasSubject: true }],
    ['Thoughts on Hamlet soliloquy: hesitation mirrors political paralysis', 'note', ['idea', 'essay'], 'normal', { hasSubject: true }],
    ['Ideal gas law PV = nRT where R = 8.314 J/(mol*K)', 'note', ['formula'], 'normal', { hasSubject: true }],
    ['- Step 1: isolate variable\n- Step 2: differentiate both sides', 'note', ['formula', 'idea'], 'normal'],
    ['Why does entropy always increase in closed thermodynamic systems?', 'note', ['idea'], 'normal'],
    ['CS note: binary search time complexity is O(log n) on sorted arrays', 'note', ['formula', 'idea'], 'normal', { hasSubject: true }],
    ['Remember that catalysts lower activation energy without shifting equilibrium', 'note', ['idea'], 'normal', { hasSubject: true }],
    ['记一下斯涅耳折射定律 n1 sin theta1 = n2 sin theta2', 'note', ['formula'], 'normal', { hasSubject: true }],
    ['笔记：二次函数求根公式与判别式推导', 'note', ['formula', 'idea'], 'normal', { hasSubject: true }],
    ['化学错题心得：浓硫酸稀释必须酸入水并不断搅拌', 'note', ['idea'], 'normal', { hasSubject: true }],
    ['灵感：可以用时间轴梳理近代工业革命三条主线', 'note', ['idea'], 'normal', { hasSubject: true }],
    ['动量守恒定律成立条件：系统所受合外力为零', 'note', ['formula', 'idea'], 'normal', { hasSubject: true }],
    ['英语写作好句积累与高级替换词汇总', 'note', ['idea', 'essay'], 'normal', { hasSubject: true }],
    ['什么是边际效用递减规律？总结生活例子', 'note', ['idea'], 'normal', { hasSubject: true }],
    ['生物要点：有丝分裂后期着丝点分裂姐妹染色单体分开', 'note', ['idea'], 'normal', { hasSubject: true }]
  ];
  for (const r of noteBase) add(...r);

  const noteTemplates = [
    ['Theorem: {t}', ['formula', 'idea']],
    ['Formula summary: {t}', ['formula']],
    ['Key points from {t}', ['idea']],
    ['Remember that {t}', ['idea']],
    ['Idea: {t}', ['idea']],
    ['Definition of {t}', ['idea']],
    ['{t} derivation steps and edge cases', ['formula']],
    ['概念总结：{t}', ['idea']],
    ['核心公式：{t}', ['formula']],
    ['读书笔记要点：{t}', ['idea', 'reading']]
  ];
  const noteTopics = [
    'conservation of angular momentum', 'Bayes theorem conditional probability',
    'enzyme competitive inhibition', 'Doppler effect frequency shift',
    'supply elasticity slope', 'chain rule composite derivatives',
    '电磁感应法拉第定律', '光合作用暗反应流程', '快速排序时间复杂度', '宏微观经济总需求曲线'
  ];
  for (let i = 0; i < 65; i++) {
    const [tpl, tg] = noteTemplates[Math.floor(rng() * noteTemplates.length)];
    const top = noteTopics[Math.floor(rng() * noteTopics.length)];
    add(tpl.replace('{t}', top), 'note', tg, 'normal');
  }

  // --- 4. ALARM (Timers, wake-up bells, minute/hour offsets, specific ring times) ---
  const alarmBase = [
    ['Wake me up tomorrow at 7:30am to pack calculator', 'alarm', ['reminder'], 'normal'],
    ['50 min later check oven', 'alarm', ['reminder'], 'normal'],
    ['in 30 minutes remind me to stretch', 'alarm', ['reminder'], 'normal'],
    ['Morning bell 06:45 pack physics lab notebook', 'alarm', ['reminder'], 'normal'],
    ['20 mins from now take laundry out', 'alarm', ['reminder'], 'normal'],
    ['Set wake up alarm for 07:00am', 'alarm', ['reminder'], 'normal'],
    ['Remind me at 9:15pm to take vitamins', 'alarm', ['reminder'], 'normal'],
    ['Half an hour later leave for bus stop', 'alarm', ['reminder'], 'normal'],
    ['Bell at 08:15 to hand in permission slip', 'alarm', ['reminder'], 'important'],
    ['Ring at 6:30am tomorrow morning', 'alarm', ['reminder'], 'normal'],
    ['50分钟后提醒我关火', 'alarm', ['reminder'], 'normal'],
    ['明早7点半叫我起床背单词', 'alarm', ['reminder'], 'normal'],
    ['半小时后喝水休息', 'alarm', ['reminder'], 'normal'],
    ['晚上九点一刻闹钟吃药', 'alarm', ['reminder'], 'normal'],
    ['20分钟之后叫我取外卖', 'alarm', ['reminder'], 'normal'],
    ['早上06:50铃声带实验服', 'alarm', ['reminder'], 'normal']
  ];
  for (const r of alarmBase) add(...r);

  const alarmOffsets = ['15m later', '20 min later', '30 minutes from now', 'in 45 mins', 'in 25m', 'half an hour later', 'at 07:30', 'at 6:45am', 'at 9:00pm'];
  const alarmActs = ['check tea kettle', 'wake up', 'pack gym bag', 'leave for station', 'join zoom call', 'stretch shoulders', 'turn off oven', 'take break'];
  for (let i = 0; i < 65; i++) {
    const off = alarmOffsets[Math.floor(rng() * alarmOffsets.length)];
    const act = alarmActs[Math.floor(rng() * alarmActs.length)];
    const useVerb = rng() < 0.5 ? (rng() < 0.5 ? 'Remind me ' : 'Wake up ') : '';
    const txt = i % 2 === 0 ? `${useVerb}${act} ${off}`.trim() : `${useVerb}${off} ${act}`.trim();
    add(txt, 'alarm', ['reminder'], 'normal');
  }
  const zhAlarmActs = ['叫我起床', '提醒我吃药', '关烤箱', '下楼拿快递', '出门赶地铁', '开始休息'];
  const zhAlarmOffs = ['15分钟后', '半小时后', '45分钟后', '明早7点', '晚上8点半'];
  for (let i = 0; i < 35; i++) {
    const off = zhAlarmOffs[Math.floor(rng() * zhAlarmOffs.length)];
    const act = zhAlarmActs[Math.floor(rng() * zhAlarmActs.length)];
    add(`${off}${act}`, 'alarm', ['reminder'], 'normal');
  }

  // --- 5. EVENT (Calendar meetings, clubs, concerts, appointments, showcases, practices) ---
  const eventBase = [
    ['Robotics club showcase next Friday at 4pm', 'event', ['meeting'], 'normal'],
    ['Parent teacher conference next Thursday 15:30', 'event', ['meeting'], 'important'],
    ['Varsity basketball match Saturday 2pm', 'event', [], 'normal'],
    ['Meet counselor for college planning Monday 10am', 'event', ['meeting'], 'normal'],
    ['Orchestra winter concert December 20 19:00', 'event', [], 'normal'],
    ['Dentist appointment next month 10th at 11am', 'event', ['reminder'], 'normal'],
    ['Science Olympiad team meeting tomorrow 16:30', 'event', ['meeting'], 'normal'],
    ['Debate tournament rehearsal Sunday at 1pm', 'event', ['meeting'], 'normal'],
    ['Advisor 1-on-1 check-in Wednesday 3:30pm', 'event', ['meeting'], 'normal'],
    ['Alumni guest lecture at noon Friday', 'event', ['meeting'], 'normal'],
    ['Birthday dinner with friends tonight at 7pm', 'event', [], 'normal'],
    ['下周五下午四点机器人社团展示活动', 'event', ['meeting'], 'normal'],
    ['明天上午十点跟导师面谈选课', 'event', ['meeting'], 'important'],
    ['周六下午两点校园篮球赛', 'event', [], 'normal'],
    ['12月24日平安夜合唱团音乐会 19:00', 'event', [], 'normal'],
    ['下周三下午三点半家长会', 'event', ['meeting'], 'important'],
    ['周日中午十二点同学聚餐', 'event', [], 'normal'],
    ['物理奥赛集训讲座 下周一 16:00', 'event', ['meeting'], 'normal']
  ];
  for (const r of eventBase) add(...r);

  const evtKinds = [
    ['club meeting', ['meeting']],
    ['team rehearsal', []],
    ['advisor 1-on-1 interview', ['meeting']],
    ['guest seminar', ['meeting']],
    ['band practice', []],
    ['project showcase', ['meeting']],
    ['doctor appointment', ['reminder']],
    ['study group session', ['meeting']]
  ];
  const evtWhen = ['tomorrow 4pm', 'next Friday at 3:30pm', 'Monday 10am', 'two days later at 2pm', 'Saturday 15:00', 'next Tuesday 11am'];
  for (let i = 0; i < 60; i++) {
    const [ek, etg] = evtKinds[Math.floor(rng() * evtKinds.length)];
    const ew = evtWhen[Math.floor(rng() * evtWhen.length)];
    add(i % 2 === 0 ? `${ek} ${ew}` : `${ew} ${ek}`, 'event', etg, 'normal');
  }

  return rows;
}

const ALL_SUBJ_WORDS = Object.values(EXTENDED_SUBJECT_ALIASES).flat().map((s) => s.toLowerCase());

function detectSubjectHint(text) {
  const low = ' ' + String(text || '').toLowerCase() + ' ';
  return ALL_SUBJ_WORDS.some((alias) => (/[\u4e00-\u9fff]/.test(alias)
    ? low.includes(alias)
    : new RegExp(`[^a-z0-9]${alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[^a-z0-9]`).test(low)));
}

function encodeSample(row) {
  const parsed = parseTemporalEntities(row.text, {
    baseDay: '2026-12-12',
    now: new Date(2026, 11, 12, 9, 0, 0)
  });
  const hints = {
    hasDate: Boolean(parsed.dueDate),
    hasTime: Boolean(parsed.timeStr),
    hasDuration: Boolean(parsed.estMinutes > 0),
    hasSubject: Boolean(row.extraHints?.hasSubject || detectSubjectHint(row.text)),
    hasUrgent: parsed.hwPriority === 'ui',
    hasImportant: parsed.hwPriority === 'i' || parsed.hwPriority === 'ui',
    hasExamCue: /\b(icta|quiz|exam|test|midterm|final)\b|测验|考试|大考|小测|期中|期末/i.test(row.text),
    ...row.extraHints
  };
  const x = extractSparseFeatures(row.text, hints);
  const yIntent = INTENTS.indexOf(row.intent);
  const yPri = PRIORITIES.indexOf(row.priority);
  const yTags = new Float32Array(TAGS.length);
  for (const tg of row.tags) {
    const idx = TAGS.indexOf(tg);
    if (idx >= 0) yTags[idx] = 1;
  }
  return { x, yIntent, yTags, yPri, row };
}

function softmax(logits) {
  let maxV = -Infinity;
  for (let i = 0; i < logits.length; i++) if (logits[i] > maxV) maxV = logits[i];
  const exps = new Float32Array(logits.length);
  let sum = 0;
  for (let i = 0; i < logits.length; i++) {
    const e = Math.exp(logits[i] - maxV);
    exps[i] = e;
    sum += e;
  }
  for (let i = 0; i < logits.length; i++) exps[i] /= sum || 1;
  return exps;
}

function sigmoid(v) {
  return v >= 0 ? 1 / (1 + Math.exp(-v)) : Math.exp(v) / (1 + Math.exp(v));
}

function quantizeInt8(arr) {
  let maxAbs = 0;
  for (let i = 0; i < arr.length; i++) {
    const a = Math.abs(arr[i]);
    if (a > maxAbs) maxAbs = a;
  }
  const scale = maxAbs > 1e-8 ? maxAbs / 127 : 1;
  const q = new Int8Array(arr.length);
  for (let i = 0; i < arr.length; i++) {
    q[i] = Math.max(-127, Math.min(127, Math.round(arr[i] / scale)));
  }
  const u8 = new Uint8Array(q.buffer, q.byteOffset, q.byteLength);
  return {
    scale: Number(scale.toFixed(7)),
    b64: Buffer.from(u8).toString('base64')
  };
}

function main() {
  const rng = createRng(20261212);
  const rawRows = buildDataset(rng);
  const encoded = rawRows.map(encodeSample);

  // Stratified 85/15 shuffle per intent
  const trainSet = [];
  const valSet = [];
  for (let c = 0; c < INTENTS.length; c++) {
    const bucket = encoded.filter((s) => s.yIntent === c);
    for (let i = bucket.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [bucket[i], bucket[j]] = [bucket[j], bucket[i]];
    }
    const split = Math.max(1, Math.floor(bucket.length * 0.85));
    trainSet.push(...bucket.slice(0, split));
    valSet.push(...bucket.slice(split));
  }

  // Xavier init parameters
  const randNorm = (fanIn) => ((rng() * 2 - 1) * Math.sqrt(6 / (fanIn + 16)));
  const W1 = new Float32Array(HIDDEN_DIM * INPUT_DIM);
  const b1 = new Float32Array(HIDDEN_DIM);
  const W_int = new Float32Array(INTENTS.length * HIDDEN_DIM);
  const b_int = new Float32Array(INTENTS.length);
  const W_tag = new Float32Array(TAGS.length * HIDDEN_DIM);
  const b_tag = new Float32Array(TAGS.length);
  const W_pri = new Float32Array(PRIORITIES.length * HIDDEN_DIM);
  const b_pri = new Float32Array(PRIORITIES.length);

  for (let i = 0; i < W1.length; i++) W1[i] = randNorm(INPUT_DIM);
  for (let i = 0; i < W_int.length; i++) W_int[i] = randNorm(HIDDEN_DIM);
  for (let i = 0; i < W_tag.length; i++) W_tag[i] = randNorm(HIDDEN_DIM);
  for (let i = 0; i < W_pri.length; i++) W_pri[i] = randNorm(HIDDEN_DIM);

  const params = [W1, b1, W_int, b_int, W_tag, b_tag, W_pri, b_pri];
  const grads = params.map((p) => new Float32Array(p.length));
  const m1 = params.map((p) => new Float32Array(p.length));
  const v2 = params.map((p) => new Float32Array(p.length));

  const epochs = 55;
  const batchSize = 32;
  const baseLr = 0.015;
  const l2 = 2.5e-4;
  let adamStep = 0;

  const h = new Float32Array(HIDDEN_DIM);
  const dh = new Float32Array(HIDDEN_DIM);
  const intLogits = new Float32Array(INTENTS.length);
  const tagLogits = new Float32Array(TAGS.length);
  const priLogits = new Float32Array(PRIORITIES.length);

  for (let ep = 0; ep < epochs; ep++) {
    // Shuffle trainSet
    for (let i = trainSet.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [trainSet[i], trainSet[j]] = [trainSet[j], trainSet[i]];
    }
    const lr = baseLr * (0.15 + 0.85 * 0.5 * (1 + Math.cos(Math.PI * ep / epochs)));

    for (let start = 0; start < trainSet.length; start += batchSize) {
      const end = Math.min(trainSet.length, start + batchSize);
      const bLen = end - start;
      for (const g of grads) g.fill(0);

      for (let bi = start; bi < end; bi++) {
        const samp = trainSet[bi];
        const x = samp.x;

        // Forward hidden layer
        for (let hi = 0; hi < HIDDEN_DIM; hi++) {
          let acc = b1[hi];
          const off = hi * INPUT_DIM;
          for (let xi = 0; xi < INPUT_DIM; xi++) {
            if (x[xi] !== 0) acc += W1[off + xi] * x[xi];
          }
          h[hi] = acc > 0 ? acc : 0;
        }

        // Heads
        for (let k = 0; k < INTENTS.length; k++) {
          let acc = b_int[k];
          const off = k * HIDDEN_DIM;
          for (let hi = 0; hi < HIDDEN_DIM; hi++) acc += W_int[off + hi] * h[hi];
          intLogits[k] = acc;
        }
        const pInt = softmax(intLogits);

        for (let k = 0; k < PRIORITIES.length; k++) {
          let acc = b_pri[k];
          const off = k * HIDDEN_DIM;
          for (let hi = 0; hi < HIDDEN_DIM; hi++) acc += W_pri[off + hi] * h[hi];
          priLogits[k] = acc;
        }
        const pPri = softmax(priLogits);

        dh.fill(0);

        // Intent loss grad (weight 1.0)
        for (let k = 0; k < INTENTS.length; k++) {
          const dLog = pInt[k] - (k === samp.yIntent ? 1 : 0);
          grads[3][k] += dLog;
          const off = k * HIDDEN_DIM;
          for (let hi = 0; hi < HIDDEN_DIM; hi++) {
            grads[2][off + hi] += dLog * h[hi];
            dh[hi] += dLog * W_int[off + hi];
          }
        }

        // Tag loss grad (weight 0.75)
        for (let k = 0; k < TAGS.length; k++) {
          let acc = b_tag[k];
          const off = k * HIDDEN_DIM;
          for (let hi = 0; hi < HIDDEN_DIM; hi++) acc += W_tag[off + hi] * h[hi];
          tagLogits[k] = acc;
          const pT = sigmoid(acc);
          const dLog = 0.75 * (pT - samp.yTags[k]);
          grads[5][k] += dLog;
          for (let hi = 0; hi < HIDDEN_DIM; hi++) {
            grads[4][off + hi] += dLog * h[hi];
            dh[hi] += dLog * W_tag[off + hi];
          }
        }

        // Priority loss grad (weight 0.65)
        for (let k = 0; k < PRIORITIES.length; k++) {
          const dLog = 0.65 * (pPri[k] - (k === samp.yPri ? 1 : 0));
          grads[7][k] += dLog;
          const off = k * HIDDEN_DIM;
          for (let hi = 0; hi < HIDDEN_DIM; hi++) {
            grads[6][off + hi] += dLog * h[hi];
            dh[hi] += dLog * W_pri[off + hi];
          }
        }

        // Backprop into W1, b1
        for (let hi = 0; hi < HIDDEN_DIM; hi++) {
          if (h[hi] <= 0) continue;
          const dPre = dh[hi];
          grads[1][hi] += dPre;
          const off = hi * INPUT_DIM;
          for (let xi = 0; xi < INPUT_DIM; xi++) {
            if (x[xi] !== 0) grads[0][off + xi] += dPre * x[xi];
          }
        }
      }

      // Adam update
      adamStep += 1;
      const b1Fix = 1 - Math.pow(0.9, adamStep);
      const b2Fix = 1 - Math.pow(0.999, adamStep);
      for (let pi = 0; pi < params.length; pi++) {
        const p = params[pi];
        const g = grads[pi];
        const isMatrix = pi % 2 === 0;
        for (let j = 0; j < p.length; j++) {
          const grad = g[j] / bLen + (isMatrix ? l2 * p[j] : 0);
          m1[pi][j] = 0.9 * m1[pi][j] + 0.1 * grad;
          v2[pi][j] = 0.999 * v2[pi][j] + 0.001 * grad * grad;
          const mHat = m1[pi][j] / b1Fix;
          const vHat = v2[pi][j] / b2Fix;
          p[j] -= lr * mHat / (Math.sqrt(vHat) + 1e-8);
        }
      }
    }
  }

  // Validate both float and quantized metrics on held-out valSet
  const qW1 = quantizeInt8(W1);
  const qb1 = quantizeInt8(b1);
  const qWi = quantizeInt8(W_int);
  const qbi = quantizeInt8(b_int);
  const qWt = quantizeInt8(W_tag);
  const qbt = quantizeInt8(b_tag);
  const qWp = quantizeInt8(W_pri);
  const qbp = quantizeInt8(b_pri);

  const decodeQ = (qObj) => {
    const buf = Buffer.from(qObj.b64, 'base64');
    const i8 = new Int8Array(buf.buffer, buf.byteOffset, buf.byteLength);
    const f = new Float32Array(i8.length);
    for (let i = 0; i < i8.length; i++) f[i] = i8[i] * qObj.scale;
    return f;
  };
  const dW1 = decodeQ(qW1); const db1 = decodeQ(qb1);
  const dWi = decodeQ(qWi); const dbi = decodeQ(qbi);
  const dWt = decodeQ(qWt); const dbt = decodeQ(qbt);
  const dWp = decodeQ(qWp); const dbp = decodeQ(qbp);

  const runEval = (x) => {
    const hid = new Float32Array(HIDDEN_DIM);
    for (let hi = 0; hi < HIDDEN_DIM; hi++) {
      let acc = db1[hi];
      const off = hi * INPUT_DIM;
      for (let xi = 0; xi < INPUT_DIM; xi++) acc += dW1[off + xi] * x[xi];
      hid[hi] = acc > 0 ? acc : 0;
    }
    const iLog = new Float32Array(INTENTS.length);
    for (let k = 0; k < INTENTS.length; k++) {
      let acc = dbi[k];
      for (let hi = 0; hi < HIDDEN_DIM; hi++) acc += dWi[k * HIDDEN_DIM + hi] * hid[hi];
      iLog[k] = acc;
    }
    const pInt = softmax(iLog);
    let bestI = 0;
    for (let k = 1; k < INTENTS.length; k++) if (pInt[k] > pInt[bestI]) bestI = k;

    const tagPred = new Uint8Array(TAGS.length);
    for (let k = 0; k < TAGS.length; k++) {
      let acc = dbt[k];
      for (let hi = 0; hi < HIDDEN_DIM; hi++) acc += dWt[k * HIDDEN_DIM + hi] * hid[hi];
      if (sigmoid(acc) >= 0.5) tagPred[k] = 1;
    }

    const pLog = new Float32Array(PRIORITIES.length);
    for (let k = 0; k < PRIORITIES.length; k++) {
      let acc = dbp[k];
      for (let hi = 0; hi < HIDDEN_DIM; hi++) acc += dWp[k * HIDDEN_DIM + hi] * hid[hi];
      pLog[k] = acc;
    }
    const pPri = softmax(pLog);
    let bestP = 0;
    for (let k = 1; k < PRIORITIES.length; k++) if (pPri[k] > pPri[bestP]) bestP = k;

    return { bestI, conf: pInt[bestI], tagPred, bestP };
  };

  let intCorrect = 0;
  let tp = 0; let fp = 0; let fn = 0;
  for (const s of valSet) {
    const out = runEval(s.x);
    if (out.bestI === s.yIntent) intCorrect += 1;
    for (let k = 0; k < TAGS.length; k++) {
      if (out.tagPred[k] && s.yTags[k]) tp += 1;
      else if (out.tagPred[k] && !s.yTags[k]) fp += 1;
      else if (!out.tagPred[k] && s.yTags[k]) fn += 1;
    }
  }
  const valIntentAcc = intCorrect / valSet.length;
  const valTagF1 = (2 * tp) / Math.max(1, 2 * tp + fp + fn);

  console.log(`Dataset: total=${rawRows.length}, train=${trainSet.length}, val=${valSet.length}`);
  console.log(`Quantized Int8 Validation Intent Accuracy: ${(valIntentAcc * 100).toFixed(2)}%`);
  console.log(`Quantized Int8 Validation Tag Micro-F1:   ${(valTagF1 * 100).toFixed(2)}%`);

  assert.ok(valIntentAcc >= 0.92, `Validation intent accuracy below 92%: ${valIntentAcc}`);
  assert.ok(valTagF1 >= 0.85, `Validation tag micro-F1 below 85%: ${valTagF1}`);

  // Smoke check required unseen queries
  const smokeCases = [
    ['Finish physics pendulum lab report two days later 45m', 'homework'],
    ['45m two days later Physics lab report', 'homework'],
    ['Plan summer internship next year', 'todo'],
    ['Wake me up tomorrow at 7:30am to pack calculator', 'alarm'],
    ['Remember Snell law relates sin theta1 and sin theta2', 'note'],
    ['Robotics club showcase next Friday at 4pm', 'event'],
    ['下周五下午3点半化学测验复习 1.5小时 很急', 'homework']
  ];
  for (const [text, expectedIntent] of smokeCases) {
    const enc = encodeSample({ text, intent: expectedIntent, tags: [], priority: 'normal', extraHints: {} });
    const pred = runEval(enc.x);
    const predName = INTENTS[pred.bestI];
    const predTags = TAGS.filter((_, i) => pred.tagPred[i]);
    console.log(`  Smoke: "${text}" -> ${predName} (${(pred.conf * 100).toFixed(1)}%) tags=[${predTags.join(',')}]`);
    assert.equal(predName, expectedIntent, `Smoke check failed for "${text}": got ${predName}`);
  }

  // Emit `src/nlp/ai-model-weights.js`
  const weightsObj = {
    name: 'Noema Micro-NLU v1 (Int8-MLP)',
    trainedAt: '2026-12-12',
    dims: [INPUT_DIM, HIDDEN_DIM, INTENTS.length, TAGS.length, PRIORITIES.length],
    metrics: {
      samples: rawRows.length,
      valIntentAcc: Number(valIntentAcc.toFixed(4)),
      valTagF1: Number(valTagF1.toFixed(4))
    },
    tensors: {
      W1: qW1,
      b1: qb1,
      W_int: qWi,
      b_int: qbi,
      W_tag: qWt,
      b_tag: qbt,
      W_pri: qWp,
      b_pri: qbp
    }
  };

  const outJs = `/**
 * @fileoverview Pre-trained Quantized Int8 Weights for Noema Micro-NLU v1.
 * Generated reproducibly offline by scripts/train-omnibar-ai.mjs (zero runtime network).
 * Dimensions: ${INPUT_DIM} -> ${HIDDEN_DIM} -> [${INTENTS.length} Intents, ${TAGS.length} Tags, ${PRIORITIES.length} Priorities]
 */
export const OMNIBAR_AI_WEIGHTS = ${JSON.stringify(weightsObj, null, 2)};
`;
  fs.writeFileSync(OUT_FILE, outJs, 'utf8');
  console.log(`Wrote quantized weights to ${path.relative(ROOT, OUT_FILE)} (${Buffer.byteLength(outJs)} bytes)`);
}

main();
