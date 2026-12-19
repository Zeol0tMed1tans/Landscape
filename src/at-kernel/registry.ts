/**
 * @fileoverview Capability-Safe 4-Tier Notes `@` Kernel (`src/at-kernel/registry.ts`).
 * Phase 1 implements typed catalog + all Tier 1 pure (`pure: true`, 0 Store mutations)
 * compute, science, temporal, GPA, and timetable evaluators.
 */
import { evaluateCasExpression } from '../cas/index.ts';
import { deleteCustomAlarm, parseHm, saveCustomAlarm } from '../core/alarms.js';
import { migrateLegacyBoxToFsrs } from '../fsrs/fsrs.ts';
import { cleanSubjectId } from '../fsrs/note-extractor.ts';
import { computeAdaptiveSchedule, buildScheduleInputFromStore } from '../planner/scheduler.ts';
import { computeMolarMass, lookupElement, lookupFormula } from './reference-data.ts';
import { executeWorkflowLine, predictWorkflowLine } from './workflows.ts';
import type {
  AtCandidate,
  AtCategory,
  AtChipKind,
  AtChipToken,
  AtCommitResult,
  AtGhostPrediction,
  AtRuntimeContext
} from './types.ts';

export const AT_CATEGORIES: readonly AtCategory[] = ['TOOLS', 'LINKS', 'ACTIONS', 'WORKFLOWS'];

interface ToolCommandDef {
  readonly id: string;
  readonly cmd: string;
  readonly testId?: string;
  readonly category: AtCategory;
  readonly tier: 1 | 3 | 4;
  readonly title: string;
  readonly badge: string;
  readonly metaEn: string;
  readonly metaZh: string;
  readonly insertText: string;
  readonly aliases: readonly string[];
}

const COMMAND_CATALOG: readonly ToolCommandDef[] = [
  {
    id: 'tool:calculator',
    cmd: 'calculator',
    testId: 'note-at-item-calculator',
    category: 'TOOLS',
    tier: 1,
    title: 'Calculator',
    badge: 'CALC',
    metaEn: 'Inline CAS math & SI units (@calculator: )',
    metaZh: '行内符号与单位计算 (@calculator: )',
    insertText: '@calculator: ',
    aliases: ['calc', 'cas', 'math', '计算器', '计算']
  },
  {
    id: 'tool:solve',
    cmd: 'solve',
    category: 'TOOLS',
    tier: 1,
    title: 'Solve Equation',
    badge: 'CAS',
    metaEn: 'Solve algebraic equation (@solve: x^2-5x+6=0)',
    metaZh: '解代数方程 (@solve: )',
    insertText: '@solve: ',
    aliases: ['equation', 'roots', '解方程', '求解']
  },
  {
    id: 'tool:diff',
    cmd: 'diff',
    category: 'TOOLS',
    tier: 1,
    title: 'Derivative',
    badge: 'CALC',
    metaEn: 'Symbolic differentiation (@diff: 3x^2+2x)',
    metaZh: '符号求导 (@diff: )',
    insertText: '@diff: ',
    aliases: ['derivative', '求导', '导数']
  },
  {
    id: 'tool:integrate',
    cmd: 'integrate',
    category: 'TOOLS',
    tier: 1,
    title: 'Integral',
    badge: 'CALC',
    metaEn: 'Symbolic & definite integral (@integrate: )',
    metaZh: '符号与定积分 (@integrate: )',
    insertText: '@integrate: ',
    aliases: ['integral', '积分']
  },
  {
    id: 'tool:unit',
    cmd: 'unit',
    category: 'TOOLS',
    tier: 1,
    title: 'Unit Convert',
    badge: 'UNIT',
    metaEn: 'SI dimensional conversion (@unit: 90 km/h to m/s)',
    metaZh: '国际单位换算 (@unit: )',
    insertText: '@unit: ',
    aliases: ['convert', 'si', '单位', '换算']
  },
  {
    id: 'tool:stats',
    cmd: 'stats',
    category: 'TOOLS',
    tier: 1,
    title: 'Statistics',
    badge: 'STAT',
    metaEn: 'Mean, SD & median (@stats: 88, 92, 95)',
    metaZh: '均值/标准差/中位数 (@stats: )',
    insertText: '@stats: ',
    aliases: ['mean', 'sd', 'statistics', '统计']
  },
  {
    id: 'tool:element',
    cmd: 'element',
    category: 'TOOLS',
    tier: 1,
    title: 'Element Lookup',
    badge: 'CHEM',
    metaEn: 'Periodic Table 1–118 (@element: Fe)',
    metaZh: '元素周期表查询 (@element: Fe)',
    insertText: '@element: ',
    aliases: ['periodic', 'atom', '元素']
  },
  {
    id: 'tool:chem',
    cmd: 'chem',
    category: 'TOOLS',
    tier: 1,
    title: 'Molar Mass',
    badge: 'CHEM',
    metaEn: 'Molecular weight (@chem: H2O, Ca(OH)2)',
    metaZh: '化学式摩尔质量 (@chem: H2O)',
    insertText: '@chem: ',
    aliases: ['molar', 'mol', 'formula weight', '摩尔质量', '化学式']
  },
  {
    id: 'tool:formula',
    cmd: 'formula',
    category: 'TOOLS',
    tier: 1,
    title: 'STEM Formula',
    badge: 'REF',
    metaEn: 'Offline Math/Phy/Chem bank (@formula: quadratic)',
    metaZh: '数理化核心公式库 (@formula: )',
    insertText: '@formula: ',
    aliases: ['ref', 'theorem', '公式']
  },
  {
    id: 'tool:gpa',
    cmd: 'gpa',
    category: 'TOOLS',
    tier: 1,
    title: 'GPA Snapshot',
    badge: 'GPA',
    metaEn: 'Read SHSID GPA from Records (@gpa: )',
    metaZh: '读取成绩单加权 GPA (@gpa: )',
    insertText: '@gpa: ',
    aliases: ['grade', 'shsid', '绩点', '成绩']
  },
  {
    id: 'tool:date',
    cmd: 'date',
    category: 'TOOLS',
    tier: 1,
    title: 'Date NLU',
    badge: 'TIME',
    metaEn: 'Resolve natural date (@date: two weeks later)',
    metaZh: '解析相对日期 (@date: 下周三)',
    insertText: '@date: ',
    aliases: ['time', 'when', '日期', '时间']
  },
  {
    id: 'tool:nextclass',
    cmd: 'nextclass',
    category: 'TOOLS',
    tier: 1,
    title: 'Next Class',
    badge: 'SCH',
    metaEn: 'Next timetable period (@nextclass: )',
    metaZh: '下一节课程信息 (@nextclass: )',
    insertText: '@nextclass: ',
    aliases: ['class', 'period', '下一节', '课程']
  },
  {
    id: 'tool:free',
    cmd: 'free',
    category: 'TOOLS',
    tier: 1,
    title: 'Free Windows',
    badge: 'SCH',
    metaEn: 'Today open study slots (@free: )',
    metaZh: '今日空闲学习时段 (@free: )',
    insertText: '@free: ',
    aliases: ['slots', 'schedule', '空闲', '排程']
  },
  {
    id: 'action:hw',
    cmd: 'hw',
    category: 'ACTIONS',
    tier: 3,
    title: 'Create Homework',
    badge: 'ACT',
    metaEn: 'NLU create homework & link (@hw: Phy ws3 tmw 40m)',
    metaZh: '创建作业并转为引用 (@hw: )',
    insertText: '@hw: ',
    aliases: ['homework', 'assignment', '作业']
  },
  {
    id: 'action:todo',
    cmd: 'todo',
    category: 'ACTIONS',
    tier: 3,
    title: 'Create Todo',
    badge: 'ACT',
    metaEn: 'NLU create todo task (@todo: Print essay Friday)',
    metaZh: '创建待办事项 (@todo: )',
    insertText: '@todo: ',
    aliases: ['task', '待办']
  },
  {
    id: 'action:card',
    cmd: 'card',
    category: 'ACTIONS',
    tier: 3,
    title: 'Create Flashcard',
    badge: 'FSRS',
    metaEn: 'Add FSRS v5 card (@card: Front :: Back)',
    metaZh: '创建 FSRS v5 闪卡 (@card: )',
    insertText: '@card: ',
    aliases: ['flashcard', 'recall', '闪卡']
  },
  {
    id: 'action:mistake',
    cmd: 'mistake',
    category: 'ACTIONS',
    tier: 3,
    title: 'Log Mistake',
    badge: 'ACT',
    metaEn: 'Log to Mistake Book (@mistake: Topic :: Fix)',
    metaZh: '录入错题本 (@mistake: )',
    insertText: '@mistake: ',
    aliases: ['error', 'bug', '错题']
  },
  {
    id: 'action:alarm',
    cmd: 'alarm',
    category: 'ACTIONS',
    tier: 3,
    title: 'Set Alarm',
    badge: 'BELL',
    metaEn: 'Arm Pixel Bell (@alarm: 07:15 Pack lab coat)',
    metaZh: '设定像素闹钟 (@alarm: 07:15 内容)',
    insertText: '@alarm: ',
    aliases: ['bell', 'remind', '闹钟', '提醒']
  },
  {
    id: 'action:countdown',
    cmd: 'countdown',
    category: 'ACTIONS',
    tier: 3,
    title: 'Add Exam Countdown',
    badge: 'EXAM',
    metaEn: 'Track exam date (@countdown: Physics Midterm next Friday)',
    metaZh: '添加考试倒计时 (@countdown: )',
    insertText: '@countdown: ',
    aliases: ['exam', 'test', '倒计时', '考试']
  },
  {
    id: 'action:focus',
    cmd: 'focus',
    category: 'ACTIONS',
    tier: 3,
    title: 'Start Focus',
    badge: 'FOC',
    metaEn: 'Start focus timer (@focus: 25m Wave Optics)',
    metaZh: '开启专注计时 (@focus: 25m 内容)',
    insertText: '@focus: ',
    aliases: ['pomodoro', 'timer', 'focus', '专注', '计时']
  },
  {
    id: 'action:illuminate-plot',
    cmd: 'illuminate: plot',
    category: 'ACTIONS',
    tier: 3,
    title: 'Illuminate: Plot',
    badge: 'PLOT',
    metaEn: 'Embed pixel curve plotter (@illuminate: plot sin(x))',
    metaZh: '嵌入像素函数图像 (@illuminate: plot x^2 - 4)',
    insertText: '@illuminate: plot ',
    aliases: ['illuminate', 'plot', 'graph', '绘图', '图像']
  },
  {
    id: 'action:illuminate-echo',
    cmd: 'illuminate: echo',
    category: 'ACTIONS',
    tier: 3,
    title: 'Illuminate: Echo',
    badge: 'ECHO',
    metaEn: 'Embed flashcard recall block (@illuminate: echo optics)',
    metaZh: '嵌入闪卡复习块 (@illuminate: echo 光学)',
    insertText: '@illuminate: echo ',
    aliases: ['illuminate', 'echo', 'recall', '回响', '闪卡']
  },
  {
    id: 'workflow:study-pack',
    cmd: 'workflow: study-pack',
    category: 'WORKFLOWS',
    tier: 4,
    title: 'Workflow: Study Pack',
    badge: 'FLOW',
    metaEn: 'Extract FSRS cards + harvest tasks + check schedule',
    metaZh: '一键提取闪卡 + 收集待办 + 检查日程容量',
    insertText: '@workflow: study-pack',
    aliases: ['workflow', 'agent', 'studypack', 'study-pack', '工作流', '打包']
  },
  {
    id: 'workflow:exam-brief',
    cmd: 'workflow: exam-brief',
    category: 'WORKFLOWS',
    tier: 4,
    title: 'Workflow: Exam Brief',
    badge: 'FLOW',
    metaEn: 'Aggregate due cards, mistakes & formulas for subject',
    metaZh: '生成本学科考前错题/闪卡/公式清单',
    insertText: '@workflow: exam-brief',
    aliases: ['workflow', 'exam-brief', 'exambrief', '考前', '清单']
  }
];

function pad2(n: number): string {
  const s = Math.floor(Math.max(0, n));
  return s < 10 ? `0${s}` : String(s);
}

function addDaysKey(dayKey: string, delta: number): string {
  const m = String(dayKey || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return dayKey;
  const dt = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]) + delta));
  return `${dt.getUTCFullYear()}-${pad2(dt.getUTCMonth() + 1)}-${pad2(dt.getUTCDate())}`;
}

function dayOfWeekLabel(dayKey: string, zh: boolean): string {
  const m = String(dayKey || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return '';
  const dt = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  const en = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const cn = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  return (zh ? cn : en)[dt.getUTCDay()] || '';
}

function todayKeyFromCtx(ctx: AtRuntimeContext): string {
  if (ctx.todayKey) return ctx.todayKey;
  if (ctx.u?.today) return String(ctx.u.today());
  const d = ctx.nowDate || new Date();
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export function resolveTemporalOffline(
  arg: string,
  ctx: AtRuntimeContext
): { dueDate: string; timeStr: string; estMinutes: number } {
  const baseDay = todayKeyFromCtx(ctx);
  const zh = Boolean(ctx.isZh?.());
  const g = globalThis as { __NOEMA_CHUNKS__?: Record<string, any>; __LANDSCAPE_NLP__?: Record<string, any> };
  const nlp = g.__NOEMA_CHUNKS__?.nlp || g.__LANDSCAPE_NLP__;
  if (nlp?.parseTemporal) {
    try {
      const parsed = nlp.parseTemporal(arg, { baseDay, now: ctx.nowDate || new Date(), zh });
      if (parsed && (parsed.dueDate || parsed.timeStr || parsed.estMinutes)) {
        return {
          dueDate: String(parsed.dueDate || ''),
          timeStr: String(parsed.timeStr || ''),
          estMinutes: Number(parsed.estMinutes || 0)
        };
      }
    } catch (_) {}
  }

  const raw = String(arg || '').trim().toLowerCase();
  let dueDate = '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) dueDate = raw;
  else if (/\b(today|tonight)\b|今天|今晚/.test(raw)) dueDate = baseDay;
  else if (/\b(tmw|tmrw|tomorrow)\b|明天/.test(raw)) dueDate = addDaysKey(baseDay, 1);
  else if (/后天|\btwo days later\b/.test(raw)) dueDate = addDaysKey(baseDay, 2);
  else if (/大后天/.test(raw)) dueDate = addDaysKey(baseDay, 3);
  else if (/two weeks later|两周后/.test(raw)) dueDate = addDaysKey(baseDay, 14);
  else if (/next week|下周/.test(raw)) dueDate = addDaysKey(baseDay, 7);
  else {
    const inDays = raw.match(/(\d+)\s*(?:days?\s*later|d\s*later|天后)/);
    const inWeeks = raw.match(/(\d+)\s*(?:weeks?\s*later|周后)/);
    if (inDays) dueDate = addDaysKey(baseDay, Number(inDays[1]));
    else if (inWeeks) dueDate = addDaysKey(baseDay, Number(inWeeks[1]) * 7);
  }
  const tM = raw.match(/\b(\d{1,2}):(\d{2})\b/);
  const timeStr = tM ? `${pad2(Number(tM[1]))}:${tM[2]}` : '';
  return { dueDate, timeStr, estMinutes: 0 };
}

function evalStats(arg: string): string {
  const nums = (String(arg || '').match(/-?\d+(?:\.\d+)?/g) || [])
    .map(Number)
    .filter((n) => Number.isFinite(n));
  if (!nums.length) return '';
  const sorted = nums.slice().sort((a, b) => a - b);
  const n = sorted.length;
  const mean = nums.reduce((s, x) => s + x, 0) / n;
  const med = n % 2 === 1 ? sorted[(n - 1) >> 1]! : (sorted[n / 2 - 1]! + sorted[n / 2]!) / 2;
  const variance = nums.reduce((s, x) => s + ((x - mean) ** 2), 0) / n;
  const sd = Math.sqrt(variance);
  const fmt = (v: number) => Number(v.toFixed(2));
  return `mean=${fmt(mean)}, sd=${fmt(sd)}, med=${fmt(med)}`;
}

function evalGpaSnapshot(arg: string, ctx: AtRuntimeContext): string {
  const store = ctx.storeRef || (globalThis as { Store?: Record<string, any> }).Store;
  const model = store?.settings?.()?.gpaModel;
  const shsid = (globalThis as { SHSIDGPA?: Record<string, any> }).SHSIDGPA;
  if (model && shsid?.computeState) {
    const st = shsid.computeState(model);
    const q = String(arg || '').trim().toLowerCase();
    if (q) {
      const actSem = model.activeSemester === 's2' ? st?.semesters?.s2 : st?.semesters?.s1;
      const rows = actSem?.rows || [];
      const hit = rows.find((r: Record<string, any>) => String(r?.courseTitle || r?.label || '').toLowerCase().includes(q));
      if (hit && hit.weighted !== null && hit.weighted !== undefined) {
        return `${hit.courseTitle || hit.label}: ${Number(hit.weighted).toFixed(2)} (${hit.score})`;
      }
    }
    if (st && st.weightedGPA !== null && st.weightedGPA !== undefined) {
      return `Semester GPA: ${Number(st.weightedGPA).toFixed(2)} (Weighted${st.unweightedGPA ? ` · Unw ${Number(st.unweightedGPA).toFixed(2)}` : ''})`;
    }
  }
  return ctx.isZh?.() ? '暂无已录入评分课程' : 'No scored courses in Records yet';
}

function matchCandidateScore(c: AtCandidate, qLow: string): number {
  if (!qLow) return 10;
  const tLow = c.title.toLowerCase();
  if (tLow.startsWith(qLow)) return 100;
  if ((c.aliases || []).some((a) => a.toLowerCase().startsWith(qLow))) return 85;
  if (qLow.length < 2) return 0;
  if (tLow.includes(qLow)) return 60;
  if ((c.aliases || []).some((a) => a.toLowerCase().includes(qLow))) return 45;
  return 0;
}

export function filterAtCandidates(
  query: string,
  storeRef: Record<string, any> | null | undefined,
  isZh?: () => boolean
): AtCandidate[] {
  const zh = Boolean(isZh?.());
  const raw = String(query || '').trim();
  const qLow = raw.toLowerCase();

  const out: AtCandidate[] = COMMAND_CATALOG.map((def) => ({
    id: def.id,
    tier: def.tier,
    category: def.category,
    kind: def.tier === 1 ? 'tool' : def.tier === 3 ? 'action' : 'workflow',
    title: def.title,
    badge: def.badge,
    meta: zh ? def.metaZh : def.metaEn,
    insertText: def.insertText,
    aliases: def.aliases,
    testId: def.testId
  }));

  if (storeRef) {
    const cleanSub = (id: unknown) => String(id || '').replace(/^ps_/, '').trim();
    const openTasks = typeof storeRef.unifiedTasks === 'function'
      ? storeRef.unifiedTasks({ includeDone: false })
      : [
          ...(storeRef.all?.('homework') || []).filter((x: Record<string, any>) => x && !x._del && x.status !== 'done')
            .map((x: Record<string, any>) => ({ kind: 'homework', id: x.id, title: x.title, subjectId: x.subjectId, dueDate: x.dueDate })),
          ...(storeRef.all?.('todos') || []).filter((x: Record<string, any>) => x && !x._del && !x.done)
            .map((x: Record<string, any>) => ({ kind: 'todo', id: x.id, title: x.title, subjectId: x.subjectId, dueDate: x.dueDate }))
        ];

    for (const tk of openTasks) {
      const title = String(tk?.title || '').trim();
      if (!title) continue;
      const isTodo = tk.kind === 'todo';
      const badge = isTodo ? 'Task' : 'HW';
      const subName = tk.subjectId ? (storeRef.subjectName?.(tk.subjectId) || '') : '';
      out.push({
        id: `${tk.kind}:${tk.id}`,
        tier: 2,
        category: 'LINKS',
        kind: badge,
        title,
        badge,
        meta: [subName, tk.dueDate || ''].filter(Boolean).join(' · '),
        insertText: `@[${badge}: ${title}] `,
        aliases: [badge.toLowerCase(), isTodo ? 'todo' : 'homework', subName].filter(Boolean),
        testId: 'note-at-item-task'
      });
    }

    for (const note of storeRef.all?.('folio_note') || []) {
      if (!note || note._del || note.unspoken) continue;
      const title = String(note.title || '').trim();
      if (!title) continue;
      const subName = note.subjectId ? (storeRef.subjectName?.(cleanSub(note.subjectId)) || '') : '';
      out.push({
        id: `note:${note.id}`,
        tier: 2,
        category: 'LINKS',
        kind: 'Note',
        title,
        badge: 'Note',
        meta: subName || (zh ? '笔记双链' : 'Linked Note'),
        insertText: `@[Note: ${title}|${note.id}] `,
        aliases: ['note', 'n', '笔记']
      });
    }

    const subjects = typeof storeRef.activeSubjects === 'function'
      ? storeRef.activeSubjects()
      : (storeRef.all?.('subjects') || []).filter((s: Record<string, any>) => s && !s._del && !s.archived);
    for (const sub of subjects) {
      const name = (zh && sub.nameZh) ? sub.nameZh : sub.name;
      if (!name) continue;
      out.push({
        id: `subject:${sub.id}`,
        tier: 2,
        category: 'LINKS',
        kind: 'Subject',
        title: String(name),
        badge: 'Subj',
        meta: sub.code || sub.room || (zh ? '学科' : 'Subject'),
        insertText: `@[Subject: ${String(name)}|${sub.id}] `,
        aliases: ['subject', 'subj', '学科']
      });
    }

    for (const cd of storeRef.all?.('countdowns') || []) {
      if (!cd || cd._del || !cd.title) continue;
      out.push({
        id: `exam:${cd.id}`,
        tier: 2,
        category: 'LINKS',
        kind: 'Exam',
        title: String(cd.title),
        badge: 'Exam',
        meta: cd.date || (zh ? '考试倒计时' : 'Exam countdown'),
        insertText: `@[Exam: ${String(cd.title)}|${cd.id}] `,
        aliases: ['exam', 'countdown', '考试']
      });
    }

    for (const bk of storeRef.all?.('reading') || []) {
      if (!bk || bk._del || !bk.title) continue;
      const cur = Number(bk.current || 0);
      const tot = Number(bk.total || 0);
      const pct = tot > 0 ? Math.round((cur / tot) * 100) : 0;
      out.push({
        id: `book:${bk.id}`,
        tier: 2,
        category: 'LINKS',
        kind: 'Reading',
        title: String(bk.title),
        badge: 'Book',
        meta: tot > 0 ? `p.${cur}/${tot} (${pct}%)` : (zh ? '阅读进度' : 'Reading'),
        insertText: `@[Reading: ${String(bk.title)}|${bk.id}] `,
        aliases: ['book', 'reading', '阅读', '书']
      });
    }

    for (const mk of storeRef.all?.('mistakes') || []) {
      if (!mk || mk._del || !mk.topic) continue;
      out.push({
        id: `mistake:${mk.id}`,
        tier: 2,
        category: 'LINKS',
        kind: 'Mistake',
        title: String(mk.topic),
        badge: 'Err',
        meta: String(mk.fix || '').slice(0, 48) || (zh ? '错题本' : 'Mistake'),
        insertText: `@[Mistake: ${String(mk.topic)}|${mk.id}] `,
        aliases: ['mistake', 'error', '错题']
      });
    }

    for (const fc of storeRef.all?.('flashcards') || []) {
      if (!fc || fc._del || !fc.front) continue;
      out.push({
        id: `card:${fc.id}`,
        tier: 2,
        category: 'LINKS',
        kind: 'Card',
        title: String(fc.front),
        badge: 'Card',
        meta: String(fc.back || '').slice(0, 48) || 'FSRS',
        insertText: `@[Card: ${String(fc.front)}|${fc.id}] `,
        aliases: ['card', 'flashcard', '闪卡']
      });
    }
  }

  // Gate O compatibility: when query is empty or matches 'c'/'ca'/'cal...', Calculator leads cleanly;
  // maintain stable deterministic ranking while preserving open task & Tier 2 link matches.
  if (!qLow) {
    const calc = out[0]!;
    const tasks = out.filter((c) => c.kind === 'HW' || c.kind === 'Task').slice(0, 4);
    const links = out.filter((c) => c.category === 'LINKS' && c.kind !== 'HW' && c.kind !== 'Task').slice(0, 3);
    const cmds = out.filter((c) => c.category !== 'LINKS' && c.id !== 'tool:calculator').slice(0, 4);
    return [calc, ...tasks, ...links, ...cmds].slice(0, 12);
  }

  // Scope filter when user types `@note ...`, `@exam ...`, `@book ...`, `@mistake ...`, `@subject ...`
  const scopeMap: Record<string, string[]> = {
    note: ['Note'],
    hw: ['HW', 'Task'],
    task: ['HW', 'Task'],
    subject: ['Subject'],
    exam: ['Exam'],
    book: ['Reading'],
    reading: ['Reading'],
    mistake: ['Mistake'],
    card: ['Card']
  };
  const spaceIdx = qLow.indexOf(' ');
  const prefixWord = spaceIdx >= 0 ? qLow.slice(0, spaceIdx) : qLow;
  const scopedKinds = scopeMap[prefixWord];
  const innerQ = spaceIdx >= 0 ? qLow.slice(spaceIdx + 1).trim() : qLow;

  if (scopedKinds && (spaceIdx >= 0 || out.some((c) => scopedKinds.includes(c.kind)))) {
    const scopedPool = out.filter((c) => scopedKinds.includes(c.kind));
    const filtered = !spaceIdx
      ? scopedPool
      : scopedPool.filter((c) => !innerQ || c.title.toLowerCase().includes(innerQ) || c.meta.toLowerCase().includes(innerQ));
    if (filtered.length > 0 && (spaceIdx >= 0 || scopedPool.length > 0)) {
      const cmdMatches = out.filter((c) => c.category !== 'LINKS' && matchCandidateScore(c, qLow) > 0);
      return [...cmdMatches.slice(0, 2), ...filtered].slice(0, 12);
    }
  }

  return out
    .map((item) => ({ item, score: matchCandidateScore(item, qLow) }))
    .filter((pair) => pair.score > 0)
    .sort((a, b) => {
      if (a.item.id === 'tool:calculator' && 'calculator'.startsWith(qLow)) return -1;
      if (b.item.id === 'tool:calculator' && 'calculator'.startsWith(qLow)) return 1;
      return (b.score - a.score) || a.item.tier - b.item.tier;
    })
    .slice(0, 12)
    .map((pair) => pair.item);
}

/**
 * Pure side-effect-free Tier 1 (+ Tier 3/4 preview stubs) evaluator for text before caret.
 * NEVER mutates `Store`, `localStorage`, timers, or audio.
 */
export function extractAtPrediction(
  textBeforeCaret: string,
  ctx: AtRuntimeContext = {}
): AtGhostPrediction | null {
  const raw = String(textBeforeCaret || '');
  const lineStart = raw.lastIndexOf('\n') + 1;
  const line = raw.slice(lineStart);
  const zh = Boolean(ctx.isZh?.());

  // 1. Legacy & Gate O `@calculator:` / `@calc:` / `@cas:` (exact backward compatibility)
  const calcMatch = line.match(/@(calculator|calc|cas):\s*([^=\n]+?)(=)?\s*$/i);
  if (calcMatch) {
    const cmd = calcMatch[1]!.toLowerCase();
    const expr = calcMatch[2]!;
    const hasEquals = Boolean(calcMatch[3]);
    const cmdStart = lineStart + (calcMatch.index ?? 0);
    const res = evaluateCasExpression(expr, { requireOperator: cmd === 'calculator' });
    if (!res.ok) return null;
    const ghostText = hasEquals ? res.formatted : `=${res.formatted}`;
    return {
      kind: 'inline',
      tier: 1,
      cmd,
      arg: expr,
      lineKey: `${lineStart}:${line}`,
      lineStart,
      cmdStart,
      ghostText,
      pillLabel: `Tab → ${ghostText}`,
      previewSummary: res.formatted,
      hasEquals,
      pure: true
    };
  }

  // 2. Extended Tier 1 commands (allows `=` inside `@solve: x^2-5x+6=0`!)
  const extMatch = line.match(/@(solve|diff|integrate|unit|stats|element|chem|formula|gpa|date|time|nextclass|free):\s*([^\n→]*?)(→)?\s*$/i);
  if (extMatch) {
    const cmd = extMatch[1]!.toLowerCase();
    const arg = extMatch[2]!.trim();
    const hasArrow = Boolean(extMatch[3]);
    const cmdStart = lineStart + (extMatch.index ?? 0);
    const store = ctx.storeRef || (globalThis as { Store?: Record<string, any> }).Store;
    const u = ctx.u || (globalThis as { U?: Record<string, any> }).U;

    let formatted = '';
    let prefix = ' → ';

    if (cmd === 'solve') {
      if (arg) {
        const casExpr = /^solve\(/i.test(arg) ? arg : `solve(${arg}${arg.includes(',') ? '' : ', x'})`;
        const res = evaluateCasExpression(casExpr);
        if (res.ok) formatted = res.formatted;
      }
    } else if (cmd === 'diff') {
      if (arg) {
        const casExpr = /^diff\(/i.test(arg) ? arg : `diff(${arg}${arg.includes(',') ? '' : ', x'})`;
        const res = evaluateCasExpression(casExpr);
        if (res.ok) {
          formatted = res.formatted;
          prefix = ' = ';
        }
      }
    } else if (cmd === 'integrate') {
      if (arg) {
        const casExpr = /^integrate\(/i.test(arg) ? arg : `integrate(${arg}${arg.includes(',') ? '' : ', x'})`;
        const res = evaluateCasExpression(casExpr);
        if (res.ok) {
          formatted = res.formatted;
          prefix = ' = ';
        }
      }
    } else if (cmd === 'unit') {
      if (arg) {
        const res = evaluateCasExpression(arg);
        if (res.ok) {
          formatted = res.formatted;
          prefix = ' = ';
        }
      }
    } else if (cmd === 'stats') {
      if (arg) formatted = evalStats(arg);
    } else if (cmd === 'element') {
      const el = lookupElement(arg);
      if (el) formatted = `${el.name} (${el.symbol}, #${el.z}) · ${el.mass} g/mol`;
    } else if (cmd === 'chem') {
      const mm = computeMolarMass(arg);
      if (mm.ok) formatted = mm.formatted;
    } else if (cmd === 'formula') {
      const fm = lookupFormula(arg);
      if (fm) formatted = fm.expr;
    } else if (cmd === 'gpa') {
      formatted = evalGpaSnapshot(arg, ctx);
    } else if (cmd === 'date' || cmd === 'time') {
      if (arg) {
        const tp = resolveTemporalOffline(arg, ctx);
        if (tp.dueDate || tp.timeStr) {
          const dow = tp.dueDate ? dayOfWeekLabel(tp.dueDate, zh) : '';
          formatted = [tp.dueDate ? `${tp.dueDate}${dow ? ` (${dow})` : ''}` : '', tp.timeStr].filter(Boolean).join(' ');
        }
      }
    } else if (cmd === 'nextclass') {
      const np = store?.nextPeriod?.();
      formatted = np
        ? `${np.subject || 'Class'} · ${np.start || ''}${np.room ? ` · Rm ${np.room}` : ''}`
        : (zh ? '今日后续暂无课程' : 'No remaining classes today');
    } else if (cmd === 'free') {
      const tk = todayKeyFromCtx(ctx);
      const uObj = { today: () => String(u?.today?.() || tk), addDays: typeof u?.addDays === 'function' ? u.addDays.bind(u) : undefined };
      const sched = computeAdaptiveSchedule(buildScheduleInputFromStore(store || { all: () => [], settings: () => ({}), lessonsFor: () => [] }, uObj, ctx.nowDate || new Date()));
      formatted = sched.todayBlocks.length
        ? `${sched.todayBlocks[0]!.startTime}–${sched.todayBlocks[0]!.endTime} (${sched.remainingTodayCap}m cap left)`
        : (zh ? `今日可用专注额度 ${sched.remainingTodayCap}m` : `${sched.remainingTodayCap}m study capacity today`);
    }

    if (formatted) {
      const ghostText = hasArrow ? ` ${formatted}` : `${prefix}${formatted}`;
      return {
        kind: 'inline',
        tier: 1,
        cmd,
        arg,
        lineKey: `${lineStart}:${line}`,
        lineStart,
        cmdStart,
        ghostText,
        pillLabel: `Tab → ${ghostText.trim()}`,
        previewSummary: formatted,
        pure: true
      };
    }
    return null;
  }

  // 3. Tier 4 Workflows & Tier 3 Actions (preview is strictly pure)
  const wfPred = predictWorkflowLine(raw, ctx);
  if (wfPred) return wfPred;
  return predictActionLine(raw, ctx);
}

interface ParsedAction {
  readonly cmd: 'hw' | 'todo' | 'card' | 'mistake' | 'alarm' | 'countdown' | 'focus' | 'illuminate';
  readonly arg: string;
  readonly lineKey: string;
  readonly lineStart: number;
  readonly cmdStart: number;
  readonly cmdEnd: number;
  readonly pillLabel: string;
  readonly data: Record<string, any>;
}

function parseNluTaskLine(rawArg: string, isHw: boolean, ctx: AtRuntimeContext): Record<string, any> {
  const store = ctx.storeRef || (globalThis as { Store?: Record<string, any> }).Store;
  const u = ctx.u || (globalThis as { U?: Record<string, any> }).U;
  const zh = Boolean(ctx.isZh?.());
  const tk = todayKeyFromCtx(ctx);
  const g = globalThis as { __NOEMA_CHUNKS__?: Record<string, any>; __LANDSCAPE_NLP__?: Record<string, any> };
  const nlp = g.__NOEMA_CHUNKS__?.nlp || g.__LANDSCAPE_NLP__;
  if (nlp?.analyzeOmnibar) {
    try {
      const res = nlp.analyzeOmnibar(`${isHw ? 'hw: ' : 'todo: '}${rawArg}`, { store, u, zh, now: ctx.nowDate || new Date() });
      if (res && res.cleanTitle) {
        return {
          title: String(res.cleanTitle).trim(),
          subjectId: String(res.subjectId || cleanSubjectId(ctx.subjectId) || ''),
          subjectName: String(res.subjectName || ''),
          dueDate: String(res.dueDate || tk),
          estMinutes: Number(res.estMinutes || 30) || 30,
          priority: String(res.priority || 'normal')
        };
      }
    } catch (_) {}
  }

  const tp = resolveTemporalOffline(rawArg, ctx);
  const durM = rawArg.match(/\b(\d+)\s*(m|min|mins|h|hr|hrs)\b/i);
  const estMinutes = durM ? (durM[2]!.toLowerCase().startsWith('h') ? Number(durM[1]) * 60 : Number(durM[1])) : 30;
  let clean = rawArg
    .replace(/\b(?:tmw|tmrw|tomorrow|today|tonight)\b|明天|今天|后天/gi, '')
    .replace(/\b\d+\s*(?:m|min|mins|h|hr|hrs)\b/gi, '')
    .replace(/!{1,2}/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  const sid = cleanSubjectId(ctx.subjectId);
  return {
    title: clean || rawArg.trim(),
    subjectId: sid,
    subjectName: sid && store?.subjectName ? String(store.subjectName(sid) || '') : '',
    dueDate: tp.dueDate || tk,
    estMinutes: Math.max(10, Math.min(480, estMinutes)),
    priority: /!!/.test(rawArg) ? (isHw ? 'ui' : 'high') : 'normal'
  };
}

function parseActionLine(textBeforeCaret: string, ctx: AtRuntimeContext): ParsedAction | null {
  const raw = String(textBeforeCaret || '');
  const lineStart = raw.lastIndexOf('\n') + 1;
  const line = raw.slice(lineStart);
  // Ignore inside already-committed `@[Kind: ...]` tokens
  const m = line.match(/@(hw|todo|card|mistake|alarm|countdown|focus|illuminate):\s*([^\n]+)$/i);
  if (!m) return null;
  const cmd = m[1]!.toLowerCase() as ParsedAction['cmd'];
  const arg = m[2]!.trim();
  if (!arg) return null;
  const cmdStart = lineStart + (m.index ?? 0);
  const cmdEnd = raw.length;
  const lineKey = `${lineStart}:${line}`;
  const zh = Boolean(ctx.isZh?.());

  if (cmd === 'hw' || cmd === 'todo') {
    const parsed = parseNluTaskLine(arg, cmd === 'hw', ctx);
    const kindLbl = cmd === 'hw' ? (zh ? '添加作业' : 'Add HW') : (zh ? '添加待办' : 'Add Todo');
    const bits = [kindLbl, parsed.title, parsed.subjectName, parsed.dueDate, `${parsed.estMinutes}m`].filter(Boolean);
    return { cmd, arg, lineKey, lineStart, cmdStart, cmdEnd, pillLabel: `↵ ${bits.join(' · ')}`, data: parsed };
  }
  if (cmd === 'card') {
    const idx = arg.indexOf('::');
    if (idx <= 0) return null;
    const front = arg.slice(0, idx).trim();
    const back = arg.slice(idx + 2).trim();
    if (!front || !back) return null;
    return {
      cmd,
      arg,
      lineKey,
      lineStart,
      cmdStart,
      cmdEnd,
      pillLabel: `↵ ${zh ? '创建 FSRS 闪卡' : 'Create FSRS Card'}: ${front.slice(0, 28)}`,
      data: { front, back }
    };
  }
  if (cmd === 'mistake') {
    const idx = arg.indexOf('::');
    const topic = (idx > 0 ? arg.slice(0, idx) : arg).trim();
    const fix = idx > 0 ? arg.slice(idx + 2).trim() : '';
    if (!topic) return null;
    return {
      cmd,
      arg,
      lineKey,
      lineStart,
      cmdStart,
      cmdEnd,
      pillLabel: `↵ ${zh ? '录入错题' : 'Log Mistake'}: ${topic.slice(0, 28)}`,
      data: { topic, fix }
    };
  }
  if (cmd === 'alarm') {
    const tmM = arg.match(/\b(\d{1,2}:\d{2})\b/);
    if (!tmM) return null;
    const hm = parseHm(tmM[1]!);
    if (!hm) return null;
    const label = arg.replace(tmM[0], '').trim() || 'Study Bell';
    return {
      cmd,
      arg,
      lineKey,
      lineStart,
      cmdStart,
      cmdEnd,
      pillLabel: `↵ ${zh ? '设置闹钟' : 'Set Alarm'}: ${hm.str} ${label.slice(0, 24)}`,
      data: { time: hm.str, label }
    };
  }
  if (cmd === 'countdown') {
    const tp = resolveTemporalOffline(arg, ctx);
    const due = tp.dueDate || todayKeyFromCtx(ctx);
    const title = arg
      .replace(/\b\d{4}-\d{2}-\d{2}\b/, '')
      .replace(/\b(?:tmw|tmrw|tomorrow|today|next\s+\w+|two\s+weeks?\s+later|in\s+\d+\s+days?)\b|明天|今天|后天|下周[一二三四五六日天]?/gi, '')
      .replace(/\s+/g, ' ')
      .trim() || arg;
    return {
      cmd,
      arg,
      lineKey,
      lineStart,
      cmdStart,
      cmdEnd,
      pillLabel: `↵ ${zh ? '添加倒计时' : 'Add Exam Countdown'}: ${title.slice(0, 24)} (${due})`,
      data: { title, date: due }
    };
  }
  if (cmd === 'focus') {
    const minsM = arg.match(/\b(\d{1,3})\s*(?:m|min|mins|分|分钟)?\b/i);
    const mins = minsM ? Math.max(5, Math.min(90, Number(minsM[1]))) : 25;
    const label = (minsM ? arg.replace(minsM[0], '') : arg).trim() || String(ctx.getNoteTitle?.() || (zh ? '深度专注' : 'Deep Focus'));
    return {
      cmd,
      arg,
      lineKey,
      lineStart,
      cmdStart,
      cmdEnd,
      pillLabel: `↵ ${zh ? '开启专注' : 'Start Focus'}: ${mins}m ${label.slice(0, 24)}`,
      data: { estMinutes: mins, title: label }
    };
  }
  if (cmd === 'illuminate') {
    const plotM = arg.match(/^plot\s+(.+)$/i);
    if (plotM) {
      const expr = plotM[1]!.trim();
      return {
        cmd,
        arg,
        lineKey,
        lineStart,
        cmdStart,
        cmdEnd,
        pillLabel: `↵ ${zh ? '嵌入函数图' : 'Illuminate Plot'}: ${expr.slice(0, 26)}`,
        data: { mode: 'plot', expr }
      };
    }
    const echoM = arg.match(/^echo(?:\s+(.*))?$/i);
    if (echoM) {
      const topic = (echoM[1] || String(ctx.getNoteTitle?.() || 'Recall')).trim() || 'Recall';
      return {
        cmd,
        arg,
        lineKey,
        lineStart,
        cmdStart,
        cmdEnd,
        pillLabel: `↵ ${zh ? '嵌入回响卡' : 'Illuminate Echo'}: ${topic.slice(0, 24)}`,
        data: { mode: 'echo', topic }
      };
    }
  }
  return null;
}

function predictActionLine(textBeforeCaret: string, ctx: AtRuntimeContext): AtGhostPrediction | null {
  const parsed = parseActionLine(textBeforeCaret, ctx);
  if (!parsed) return null;
  return {
    kind: 'action',
    tier: 3,
    cmd: parsed.cmd,
    arg: parsed.arg,
    lineKey: parsed.lineKey,
    lineStart: parsed.lineStart,
    cmdStart: parsed.cmdStart,
    ghostText: '',
    pillLabel: parsed.pillLabel,
    previewSummary: parsed.pillLabel,
    pure: true
  };
}

/**
 * Execute Tier 3 inline action or Tier 4 multi-step workflow at the caret.
 * Returns durable replacement token + 1-tap Undo closure reverting Store mutations.
 */
export function executeAtCommand(
  textBeforeCaret: string,
  ctx: AtRuntimeContext = {}
): AtCommitResult | null {
  const wfRes = executeWorkflowLine(textBeforeCaret, ctx);
  if (wfRes) return wfRes;

  const act = parseActionLine(textBeforeCaret, ctx);
  if (!act) return null;
  const store = ctx.storeRef || (globalThis as { Store?: Record<string, any> }).Store;
  const todayKey = todayKeyFromCtx(ctx);
  const subjectId = cleanSubjectId(ctx.subjectId);
  const zh = Boolean(ctx.isZh?.());

  if (act.cmd === 'hw') {
    if (!store?.add) return null;
    const rec = store.add('homework', {
      title: act.data.title,
      subjectId: act.data.subjectId || subjectId,
      dueDate: act.data.dueDate || todayKey,
      estMinutes: act.data.estMinutes || 30,
      priority: act.data.priority === 'ui' ? 'ui' : 'normal',
      category: 'homework',
      status: 'todo'
    });
    store.flush?.();
    const id = String(rec?.id || '');
    return {
      ok: true,
      replacement: `- [ ] @[HW: ${act.data.title}|${id}]`,
      replaceStart: act.cmdStart,
      replaceEnd: act.cmdEnd,
      toastMsg: zh ? `已创建作业：${act.data.title}` : `Created HW: ${act.data.title}`,
      createdIds: id ? [id] : [],
      undo: () => { if (id) { store.remove?.('homework', id); store.flush?.(); } }
    };
  }

  if (act.cmd === 'todo') {
    if (!store?.add) return null;
    const rec = store.add('todos', {
      title: act.data.title,
      done: false,
      completedAt: '',
      priority: act.data.priority === 'high' ? 'high' : 'normal',
      dueDate: act.data.dueDate || todayKey,
      subjectId: act.data.subjectId || subjectId,
      estMinutes: act.data.estMinutes || 25,
      notes: '',
      pinned: false,
      subtasks: []
    });
    store.flush?.();
    const id = String(rec?.id || '');
    return {
      ok: true,
      replacement: `- [ ] @[Task: ${act.data.title}|${id}]`,
      replaceStart: act.cmdStart,
      replaceEnd: act.cmdEnd,
      toastMsg: zh ? `已创建待办：${act.data.title}` : `Created Todo: ${act.data.title}`,
      createdIds: id ? [id] : [],
      undo: () => { if (id) { store.remove?.('todos', id); store.flush?.(); } }
    };
  }

  if (act.cmd === 'card') {
    if (!store?.add) return null;
    const rec = store.add('flashcards', {
      front: act.data.front,
      back: act.data.back,
      subjectId,
      noteId: String(ctx.noteId || ''),
      nextReview: todayKey,
      box: 0,
      fsrs: migrateLegacyBoxToFsrs(0, todayKey)
    });
    store.flush?.();
    const id = String(rec?.id || '');
    return {
      ok: true,
      replacement: `@[Card: ${act.data.front}|${id}]`,
      replaceStart: act.cmdStart,
      replaceEnd: act.cmdEnd,
      toastMsg: zh ? `已创建闪卡：${act.data.front}` : `Created Card: ${act.data.front}`,
      createdIds: id ? [id] : [],
      undo: () => { if (id) { store.remove?.('flashcards', id); store.flush?.(); } }
    };
  }

  if (act.cmd === 'mistake') {
    if (!store?.add) return null;
    const rec = store.add('mistakes', {
      topic: act.data.topic,
      fix: act.data.fix || '',
      date: todayKey,
      reviewed: false,
      subjectId
    });
    store.flush?.();
    const id = String(rec?.id || '');
    return {
      ok: true,
      replacement: `@[Mistake: ${act.data.topic}|${id}]`,
      replaceStart: act.cmdStart,
      replaceEnd: act.cmdEnd,
      toastMsg: zh ? `已录入错题：${act.data.topic}` : `Logged Mistake: ${act.data.topic}`,
      createdIds: id ? [id] : [],
      undo: () => { if (id) { store.remove?.('mistakes', id); store.flush?.(); } }
    };
  }

  if (act.cmd === 'alarm') {
    const saved = saveCustomAlarm({ time: act.data.time, label: act.data.label, enabled: true, subjectId }, { store });
    const id = String(saved?.id || '');
    return {
      ok: Boolean(saved),
      replacement: `@[Alarm: ${act.data.time} ${act.data.label}|${id}]`,
      replaceStart: act.cmdStart,
      replaceEnd: act.cmdEnd,
      toastMsg: zh ? `已设定闹钟 ${act.data.time}` : `Alarm armed for ${act.data.time}`,
      createdIds: id ? [id] : [],
      undo: () => { if (id) deleteCustomAlarm(id, { store }); }
    };
  }

  if (act.cmd === 'countdown') {
    if (!store?.add) return null;
    const rec = store.add('countdowns', {
      title: act.data.title,
      date: act.data.date,
      subjectId
    });
    store.flush?.();
    const id = String(rec?.id || '');
    return {
      ok: true,
      replacement: `@[Exam: ${act.data.title}|${id}]`,
      replaceStart: act.cmdStart,
      replaceEnd: act.cmdEnd,
      toastMsg: zh ? `已添加倒计时：${act.data.title}` : `Exam tracked: ${act.data.title}`,
      createdIds: id ? [id] : [],
      undo: () => { if (id) { store.remove?.('countdowns', id); store.flush?.(); } }
    };
  }

  if (act.cmd === 'focus') {
    const fid = `at_foc_${Date.now()}`;
    (globalThis as { App?: Record<string, any> }).App?.startFocusTask?.({
      id: fid,
      kind: 'free',
      title: act.data.title,
      subjectId,
      estMinutes: act.data.estMinutes
    });
    return {
      ok: true,
      replacement: `@[Focus: ${act.data.estMinutes}m ${act.data.title}|${fid}]`,
      replaceStart: act.cmdStart,
      replaceEnd: act.cmdEnd,
      toastMsg: zh ? `已开始专注 ${act.data.estMinutes} 分钟` : `Focus started (${act.data.estMinutes}m)`,
      undo: () => {
        try {
          (globalThis.document?.querySelector?.('#focus-dock button.btn--ghost') as { click?: () => void } | null)?.click?.();
        } catch (_) {}
      }
    };
  }

  if (act.cmd === 'illuminate') {
    const mode = act.data.mode === 'plot' ? 'plot' : 'echo';
    const val = mode === 'plot' ? act.data.expr : act.data.topic;
    return {
      ok: true,
      replacement: `@[Illuminate: ${mode}|${val}]`,
      replaceStart: act.cmdStart,
      replaceEnd: act.cmdEnd,
      toastMsg: zh ? `已嵌入${mode === 'plot' ? '图像' : '回响'}：${val}` : `Illuminated ${mode}: ${val}`,
      undo: () => {}
    };
  }

  return null;
}

const VALID_CHIP_KINDS = new Set<string>([
  'HW', 'Task', 'Note', 'Subject', 'Exam', 'Book', 'Reading', 'Mistake', 'Card', 'Alarm', 'Focus', 'Illuminate'
]);

export function parseAtChipToken(rawToken: string): AtChipToken | null {
  const s = String(rawToken || '').trim();
  const m = s.match(/^@\[([A-Za-z]+):\s*([^\]]+)\]$/);
  if (!m) return null;
  const rawKind = m[1]!;
  if (!VALID_CHIP_KINDS.has(rawKind)) return null;
  const body = m[2]!;
  const pipeIdx = body.lastIndexOf('|');
  const title = (pipeIdx >= 0 ? body.slice(0, pipeIdx) : body).trim();
  const id = pipeIdx >= 0 ? body.slice(pipeIdx + 1).trim() : '';
  return {
    raw: s,
    kind: rawKind as AtChipKind,
    title,
    id
  };
}
