import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';
import {
  bigintGcd,
  bigintLcm,
  diffAst,
  evalAst,
  evaluateCasExpression,
  integrateAst,
  parseSymExpr,
  rat,
  ratAdd,
  ratDiv,
  ratEq,
  ratMul,
  ratSub
} from '../src/cas/index.ts';
import { computeAdaptiveSchedule } from '../src/planner/scheduler.ts';
import { previewRatings, scheduleFsrsReview } from '../src/fsrs/fsrs.ts';
import { escapeIcsText, foldIcsLine, parseIcsCalendar } from '../src/ics/ics.ts';
import { extractAtPrediction, filterAtCandidates } from '../src/at-kernel/registry.ts';

function splitMix32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x9e3779b9) >>> 0;
    let t = a ^ (a >>> 16);
    t = Math.imul(t, 0x21f0aaad);
    t ^= t >>> 15;
    t = Math.imul(t, 0x735a2d97);
    return (t ^ (t >>> 15)) >>> 0;
  };
}

const ALPHA_CP = Array.from('abcdefxyz 0123456789+-*/!#()[]中文数学物理明天后天下周小时分钟📅📚⚡🙂');

class Xoshiro128 {
  private s0: number;
  private s1: number;
  private s2: number;
  private s3: number;

  constructor(seedHex: string) {
    const parsed = Number.parseInt(seedHex.replace(/^0x/i, ''), 16);
    const nextSeed = splitMix32(Number.isFinite(parsed) ? parsed : 0x268c0ffee);
    this.s0 = nextSeed() || 1;
    this.s1 = nextSeed() || 2;
    this.s2 = nextSeed() || 3;
    this.s3 = nextSeed() || 4;
  }

  nextU32(): number {
    const rotl = (x: number, k: number) => ((x << k) | (x >>> (32 - k))) >>> 0;
    const result = Math.imul(rotl(Math.imul(this.s1, 5) >>> 0, 7), 9) >>> 0;
    const t = (this.s1 << 9) >>> 0;
    this.s2 ^= this.s0;
    this.s3 ^= this.s1;
    this.s1 ^= this.s2;
    this.s0 ^= this.s3;
    this.s2 ^= t;
    this.s3 = rotl(this.s3, 11);
    return result >>> 0;
  }

  float(): number {
    return this.nextU32() / 4294967296;
  }

  int(min: number, maxInclusive: number): number {
    return min + (this.nextU32() % (maxInclusive - min + 1));
  }

  pick<T>(arr: readonly T[]): T {
    return arr[this.nextU32() % arr.length]!;
  }

  str(maxLen: number): string {
    const len = this.int(0, maxLen);
    let out = '';
    for (let i = 0; i < len; i++) {
      out += ALPHA_CP[this.nextU32() % ALPHA_CP.length] ?? 'x';
    }
    return out;
  }
}

function failFuzz(seed: string, suite: string, caseData: unknown, err: unknown): never {
  console.error(`FUZZ FAIL seed=${seed} suite=${suite} minimal=${JSON.stringify(caseData)}`);
  console.error(err instanceof Error ? err.stack || err.message : String(err));
  process.exit(1);
}

function shrinkOpSeq<T>(seq: T[], propCheck: (candidate: T[]) => boolean): T[] {
  let best = seq.slice();
  let step = Math.max(1, Math.floor(best.length / 2));
  while (best.length > 1 && step >= 1) {
    let reduced = false;
    for (let i = 0; i < best.length; i += step) {
      const cand = best.slice(0, i).concat(best.slice(i + step));
      if (!cand.length) continue;
      if (!propCheck(cand)) {
        best = cand;
        reduced = true;
        break;
      }
    }
    if (!reduced) {
      if (step === 1) break;
      step = Math.max(1, Math.floor(step / 2));
    }
  }
  return best;
}

function setupMemoryStorage(): void {
  const mem = new Map<string, string>();
  const storage = {
    getItem(k: string): string | null {
      return mem.has(k) ? (mem.get(k) ?? null) : null;
    },
    setItem(k: string, v: string): void {
      mem.set(String(k), String(v));
    },
    removeItem(k: string): void {
      mem.delete(String(k));
    },
    clear(): void {
      mem.clear();
    },
    key(idx: number): string | null {
      return [...mem.keys()][idx] ?? null;
    },
    get length(): number {
      return mem.size;
    }
  };
  (globalThis as unknown as Record<string, unknown>).localStorage = storage;
}

async function main(): Promise<void> {
  const seed = process.env.FUZZ_SEED || '0x268c0ffee';
  const rng = new Xoshiro128(seed);
  const t0 = performance.now();

  setupMemoryStorage();
  await import('../src/engines/util.js');
  await import('../src/engines/store.js');
  const { generateE2eeSecret, deriveRoomKeys, encryptRow, decryptRow } = await import('../src/core/e2ee-crypto.js');
  const { analyzeOmnibarInput } = await import('../src/nlp/omnibar-analyzer.js');
  const { parseTemporalEntities } = await import('../src/nlp/temporal-parser.js');
  const { parseText } = await import('../src/features/timetable/layout-parser.js');

  Store.init();

  // Suite 1: Store Convergence (2,500 trials)
  interface Op { col: 'homework' | 'todos' | 'notes'; kind: 'add' | 'patch' | 'remove'; idx: number; title: string; rev: number }
  const COLS: ReadonlyArray<'homework' | 'todos' | 'notes'> = ['homework', 'todos', 'notes'];
  const EMPTY_ENV = {
    kind: 'landscape-backup',
    schema: 1,
    data: {
      settings: { id: 'global', lang: 'en', _rev: 1 },
      subjects: [], periods: [], timetable: [], homework: [], todos: [], events: [],
      studySessions: [], flashcards: [], notes: [], attendance: [], countdowns: [], toolLayout: [],
      habits: [], reading: [], budget: [], vocab: [], plans: [], mistakes: [], essays: [],
      folio_subject: [], folio_note: [], folio_review: [],
      _tombstones: []
    }
  };

  const buildEnvFromOps = (trialId: number, ops: readonly Op[], dev: string, revParity: 0 | 1) => {
    const live = new Map<string, { col: 'homework' | 'todos' | 'notes'; rec: Record<string, unknown> }>();
    const tombs = new Map<string, Record<string, unknown>>();
    for (let i = 0; i < ops.length; i++) {
      const o = ops[i]!;
      const id = `fz_${trialId}_${o.col}_${o.idx}`;
      const rev = o.rev * 2 + revParity;
      if (o.kind === 'add') {
        tombs.delete(`${o.col}:${id}`);
        live.set(`${o.col}:${id}`, { col: o.col, rec: { id, title: o.title, _rev: rev, _upd: 1797000000000 + rev * 10, _dev: dev } });
      } else if (o.kind === 'patch') {
        tombs.delete(`${o.col}:${id}`);
        live.set(`${o.col}:${id}`, { col: o.col, rec: { id, title: `${o.title}_p`, _rev: rev + 10, _upd: 1797000000000 + (rev + 10) * 10, _dev: dev } });
      } else {
        live.delete(`${o.col}:${id}`);
        tombs.set(`${o.col}:${id}`, { collection: o.col, id, _rev: rev + 120, _upd: 1797000000000 + (rev + 120) * 10, _dev: dev });
      }
    }
    const data: Record<string, Array<Record<string, unknown>>> = { subjects: [], homework: [], todos: [], notes: [] };
    for (const item of live.values()) data[item.col]!.push(item.rec);
    return { kind: 'landscape-backup', schema: 1, data: { settings: { id: 'global', lang: 'en', _rev: 1 }, ...data, _tombstones: [...tombs.values()] } };
  };

  const snapCols = (trialId: number): string => {
    const pfx = `fz_${trialId}_`;
    const parts: string[] = [];
    for (const col of COLS) {
      const rows = (Store.all(col) || [])
        .filter((x) => String(x.id || '').startsWith(pfx))
        .map((x) => `${x.id}:${String(x.title)}:${String(x._rev)}:${Boolean(x._del)}`)
        .sort();
      parts.push(rows.join('|'));
    }
    return parts.join('||');
  };

  let nextSubTrial = 0;
  const checkConvergence = (opsA: readonly Op[], opsB: readonly Op[], checkExport: boolean): boolean => {
    const tAB = ++nextSubTrial;
    Store.importEnvelope(buildEnvFromOps(tAB, opsA, 'devA', 0), 'merge');
    Store.importEnvelope(buildEnvFromOps(tAB, opsB, 'devB', 1), 'merge');
    const s1 = snapCols(tAB).replaceAll(`fz_${tAB}_`, 'fz_');
    // Idempotence check
    Store.importEnvelope(buildEnvFromOps(tAB, opsB, 'devB', 1), 'merge');
    const s1Idem = snapCols(tAB).replaceAll(`fz_${tAB}_`, 'fz_');
    if (checkExport) {
      const exp = JSON.parse(Store.exportText()) as { data?: { homework?: unknown[] } };
      if (!Array.isArray(exp.data?.homework)) return false;
    }

    // Reverse order convergence (independent trialId so previous tombstones do not interfere)
    const tBA = ++nextSubTrial;
    Store.importEnvelope(buildEnvFromOps(tBA, opsB, 'devB', 1), 'merge');
    Store.importEnvelope(buildEnvFromOps(tBA, opsA, 'devA', 0), 'merge');
    const s2 = snapCols(tBA).replaceAll(`fz_${tBA}_`, 'fz_');
    if (s1 !== s1Idem || s1 !== s2) return false;

    for (const col of COLS) {
      for (const row of Store.all(col) || []) {
        if (typeof row._rev !== 'number' || row._rev < 1) return false;
      }
    }
    // Periodically compact with EMPTY_ENV so collection arrays stay O(1) small
    if (nextSubTrial % 100 === 0) {
      Store.importEnvelope(structuredClone(EMPTY_ENV), 'replace');
    }
    return true;
  };

  let totalTrials = 0;
  for (let i = 0; i < 2500; i++) {
    const opsA: Op[] = Array.from({ length: rng.int(1, 5) }, (_, k) => ({
      col: rng.pick(COLS),
      kind: rng.pick(['add', 'patch', 'remove'] as const),
      idx: rng.int(0, 3),
      title: `A_${i}_${k}`,
      rev: rng.int(1, 50)
    }));
    const opsB: Op[] = Array.from({ length: rng.int(1, 5) }, (_, k) => ({
      col: rng.pick(COLS),
      kind: rng.pick(['add', 'patch', 'remove'] as const),
      idx: rng.int(0, 3),
      title: `B_${i}_${k}`,
      rev: rng.int(1, 50)
    }));
    if (!checkConvergence(opsA, opsB, i % 100 === 0)) {
      const minimal = shrinkOpSeq(opsA, (cand) => checkConvergence(cand, opsB, false));
      failFuzz(seed, 'store-convergence', { minimal, opsB }, new Error('Store merge commutativity/idempotence failed'));
    }
    totalTrials++;
  }

  // Suite 2: E2EE Soundness (1,500 trials)
  const keys1 = await deriveRoomKeys(generateE2eeSecret(), 'fuzz-pass-1', 'dev_fuzz_1');
  const keys2 = await deriveRoomKeys(generateE2eeSecret(), 'fuzz-pass-2', 'dev_fuzz_2');
  const BATCH = 50;
  for (let b = 0; b < 1500; b += BATCH) {
    const jobs: Array<Promise<void>> = [];
    for (let k = 0; k < BATCH; k++) {
      const idx = b + k;
      const row = {
        collection: rng.pick(COLS),
        record_id: `e2_${idx}`,
        rev: idx + 1,
        deleted: false,
        payload: {
          id: `e2_${idx}`,
          title: rng.str(28),
          body: `${rng.str(40)} 🎉 物理`
        }
      };
      jobs.push((async () => {
        try {
          const wire = await encryptRow(keys1, row) as { payload: { iv: string; ct: string } };
          const dec = await decryptRow(keys1, wire) as { payload: { title: string; body: string } };
          assert.equal(dec.payload.title, row.payload.title);
          assert.equal(dec.payload.body, row.payload.body);

          // Wrong key & 1-char tamper must reject
          if (idx % 10 === 0) {
            let wrongRejected = false;
            try { await decryptRow(keys2, wire); } catch { wrongRejected = true; }
            assert.equal(wrongRejected, true, 'Wrong key decrypted ciphertext');

            const ct = String(wire.payload?.ct || '');
            if (ct.length > 4) {
              const rep = ct[2] === 'A' ? 'B' : 'A';
              const tampered = { ...wire, payload: { ...wire.payload, ct: ct.slice(0, 2) + rep + ct.slice(3) } };
              let tamperRejected = false;
              try { await decryptRow(keys1, tampered); } catch { tamperRejected = true; }
              assert.equal(tamperRejected, true, 'Tampered ciphertext accepted');
            }
          }
        } catch (err) {
          failFuzz(seed, 'e2ee-soundness', row, err);
        }
      })());
    }
    await Promise.all(jobs);
    totalTrials += BATCH;
  }

  // Suite 3: CAS Rational, Calculus & Dimensional Laws (3,000 trials)
  for (let i = 0; i < 1000; i++) {
    const a = rat(BigInt(rng.int(-500, 500)), BigInt(rng.int(1, 97)));
    const b = rat(BigInt(rng.int(1, 500)), BigInt(rng.int(1, 97)));
    try {
      const sum = ratAdd(a, b);
      assert.equal(ratEq(sum, ratAdd(b, a)), true);
      assert.equal(ratEq(ratSub(sum, b), a), true);
      const prod = ratMul(a, b);
      assert.equal(ratEq(ratDiv(prod, b), a), true);
      const x = BigInt(rng.int(1, 2000));
      const y = BigInt(rng.int(1, 2000));
      assert.equal(bigintGcd(x, y) * bigintLcm(x, y), x * y);
    } catch (err) {
      failFuzz(seed, 'cas-rational', { a: `${a.n}/${a.d}`, b: `${b.n}/${b.d}` }, err);
    }
    totalTrials++;
  }

  for (let i = 0; i < 1000; i++) {
    const c0 = rng.int(-9, 9);
    const c1 = rng.int(-9, 9);
    const c2 = rng.int(-6, 6);
    const c3 = rng.int(-4, 4);
    const expr = `${c3}*x^3 + ${c2}*x^2 + ${c1}*x + ${c0}`;
    const x0 = (rng.int(-30, 30)) / 10 + 0.13;
    try {
      const ast = parseSymExpr(expr);
      const dAst = diffAst(ast, 'x');
      const h = 1e-4;
      const numDiff = (evalAst(ast, { x: x0 + h }) - evalAst(ast, { x: x0 - h })) / (2 * h);
      const symDiff = evalAst(dAst, { x: x0 });
      assert.ok(Math.abs(symDiff - numDiff) < 1e-3, `diff mismatch: ${symDiff} vs ${numDiff}`);
      const anti = integrateAst(ast, 'x');
      const ftc = evalAst(diffAst(anti, 'x'), { x: x0 }) - evalAst(ast, { x: x0 });
      assert.ok(Math.abs(ftc) < 1e-5, `FTC mismatch: ${ftc}`);
    } catch (err) {
      failFuzz(seed, 'cas-calculus', { expr, x0 }, err);
    }
    totalTrials++;
  }

  const unitPairs: ReadonlyArray<[string, string, string]> = [
    ['N', 'm', 'J'],
    ['V', 'A', 'W'],
    ['W', 's', 'J'],
    ['Pa', 'm^2', 'N']
  ];
  const badPairs: ReadonlyArray<[string, string]> = [
    ['N', 'm'],
    ['J', 's'],
    ['V', 'kg'],
    ['m', 'A']
  ];
  for (let i = 0; i < 1000; i++) {
    const v1 = rng.int(1, 50);
    const v2 = rng.int(1, 50);
    const [u1, u2, wantUnit] = rng.pick(unitPairs);
    const expr = `${v1} ${u1} * ${v2} ${u2}`;
    try {
      const res = evaluateCasExpression(expr);
      assert.equal(res.ok, true, `Unit expr failed: ${expr}`);
      assert.equal(res.unit, wantUnit);
      assert.equal(res.value, v1 * v2);
      const [bu1, bu2] = rng.pick(badPairs);
      const badRes = evaluateCasExpression(`${v1} ${bu1} + ${v2} ${bu2}`);
      assert.equal(badRes.ok, false);
      assert.ok(badRes.dimensionError && badRes.errorCode === 'DIMENSION_MISMATCH');
    } catch (err) {
      failFuzz(seed, 'cas-units', { expr }, err);
    }
    totalTrials++;
  }

  // Suite 4: Micro-NLU & Timetable Layout-Parser Totality (3,000 trials)
  for (let i = 0; i < 1500; i++) {
    const sample = `${rng.str(36)} ${rng.pick(['tmw', 'two days later', 'next year', '30m', '2h', '明天', '!!', '#exam', ''])}`;
    try {
      const tp = parseTemporalEntities(sample, { todayKey: '2026-12-12' });
      assert.equal(typeof tp, 'object');
      const res = analyzeOmnibarInput(sample, { store: Store, u: U });
      assert.equal(typeof res, 'object');
      if (typeof res.dueDate === 'string' && res.dueDate) {
        assert.equal(res.dueDate.includes('NaN'), false, `NaN dueDate on: ${sample}`);
      }
    } catch (err) {
      failFuzz(seed, 'micro-nlu-totality', { sample }, err);
    }
    totalTrials++;
  }

  for (let i = 0; i < 1500; i++) {
    const sep = rng.pick(['\t', '  ', '|', ',']);
    const lines = Array.from({ length: rng.int(0, 6) }, () =>
      Array.from({ length: rng.int(1, 5) }, () => rng.str(14)).join(sep)
    ).join('\n');
    try {
      const parsed = parseText(lines, {});
      assert.equal(typeof parsed, 'object');
      assert.notEqual(parsed, null);
    } catch (err) {
      failFuzz(seed, 'layout-parser-totality', { lines }, err);
    }
    totalTrials++;
  }

  // Suite 5: FSRS v5 Mathematical Invariants (1,000 trials)
  for (let i = 0; i < 1000; i++) {
    const box = rng.int(0, 5);
    const hasFsrs = rng.float() > 0.35;
    const examDays = rng.float() > 0.5 ? rng.int(0, 14) : null;
    const card = hasFsrs
      ? {
          front: `F${i}`,
          back: `B${i}`,
          fsrs: {
            s: Math.max(0.1, (rng.float() * 40)),
            d: 1 + rng.float() * 9,
            reps: rng.int(0, 12),
            lapses: rng.int(0, 4),
            lastReview: '2026-12-08',
            state: 'review' as const
          }
        }
      : { front: `L${i}`, back: `B${i}`, box };
    try {
      const pv = previewRatings(card, '2026-12-12', examDays);
      assert.ok(pv[1].intervalDays <= pv[2].intervalDays && pv[2].intervalDays <= pv[3].intervalDays && pv[3].intervalDays <= pv[4].intervalDays);
      for (const r of [1, 2, 3, 4] as const) {
        const res = scheduleFsrsReview(card, r, '2026-12-12', examDays);
        assert.ok(Number.isFinite(res.fsrs.s) && res.fsrs.s > 0);
        assert.ok(Number.isFinite(res.fsrs.d) && res.fsrs.d >= 1 && res.fsrs.d <= 10);
      }
    } catch (err) {
      failFuzz(seed, 'fsrs-v5-invariants', { i, box, examDays }, err);
    }
    totalTrials++;
  }

  // Suite 6: Adaptive Scheduler Zero-Overlap & Cap Invariants (500 trials)
  for (let i = 0; i < 500; i++) {
    const nowM = rng.int(420, 1140);
    const cap = rng.int(60, 300);
    const busyS = rng.int(500, 900);
    const busyE = busyS + rng.int(30, 90);
    const tasks = Array.from({ length: rng.int(1, 6) }, (_x, j) => ({
      id: `tk_${j}`,
      kind: (j % 2 === 0 ? 'homework' : 'todo') as 'homework' | 'todo',
      title: `Task ${j}`,
      subjectId: `sub_${j % 3}`,
      dueDate: rng.pick(['2026-12-11', '2026-12-12', '2026-12-14']),
      estMinutes: rng.pick([20, 35, 65, 90]),
      priority: rng.pick(['low', 'normal', 'high'])
    }));
    try {
      const out = computeAdaptiveSchedule({
        todayKey: '2026-12-12',
        nowMinutes: nowM,
        horizonDays: 7,
        dailyCapMins: cap,
        sleepCutoff: '22:30',
        morningFloor: '07:00',
        lessonsByDay: { '2026-12-12': [{ startMin: busyS, endMin: busyE, title: 'Class' }] },
        events: [],
        countdowns: [{ date: '2026-12-16', subjectId: 'sub_0' }],
        studySessions: [],
        tasks
      });
      for (const b of out.todayBlocks) {
        assert.ok(b.startMin >= nowM, `Scheduled before nowMinutes: ${b.startMin} < ${nowM}`);
        assert.equal(b.startMin < busyE && b.endMin > busyS, false, `Overlap with lesson [${busyS},${busyE}]`);
        assert.ok(!Number.isNaN(b.minutes) && b.minutes >= 15);
      }
      const sumToday = out.todayBlocks.reduce((s, b) => s + b.minutes, 0);
      assert.ok(sumToday <= cap, `Today cap exceeded: ${sumToday} > ${cap}`);
    } catch (err) {
      failFuzz(seed, 'adaptive-scheduler-invariants', { nowM, cap, busyS, busyE }, err);
    }
    totalTrials++;
  }

  // Suite 7: RFC 5545 .ics 75-Octet UTF-8 Folding & Round-Trip (500 trials)
  for (let i = 0; i < 500; i++) {
    const rawSummary = `物理测验 ${rng.str(36)}, rev; backslash\\path\nline2`;
    const rawDesc = `复习重点：${rng.str(64)}, note; end`;
    const summaryLine = `SUMMARY:${escapeIcsText(rawSummary)}`;
    const descLine = `DESCRIPTION:${escapeIcsText(rawDesc)}`;
    try {
      const foldedSummary = foldIcsLine(summaryLine);
      const foldedDesc = foldIcsLine(descLine);
      for (const phys of foldedSummary.split('\r\n').concat(foldedDesc.split('\r\n'))) {
        const octets = new TextEncoder().encode(phys).length;
        assert.ok(octets <= 75, `Line exceeded 75 octets: ${octets}`);
      }
      const ics = [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'BEGIN:VEVENT',
        `UID:fuzz-${i}@landscape.local`,
        foldedSummary,
        'DTSTART:20261214T150000',
        foldedDesc,
        'END:VEVENT',
        'END:VCALENDAR'
      ].join('\r\n');
      const parsed = parseIcsCalendar(ics);
      assert.equal(parsed.length, 1);
      assert.equal(parsed[0]!.summary, rawSummary);
      assert.equal(parsed[0]!.description, rawDesc);
    } catch (err) {
      failFuzz(seed, 'ics-rfc5545-roundtrip', { rawSummary }, err);
    }
    totalTrials++;
  }

  // Suite 8: Universal @ Kernel Fuzz Sandbox (1,000 trials — zero throws, zero Store mutations)
  const atPrefixes = [
    '@calc:', '@calculator:', '@cas:', '@solve:', '@diff:', '@integrate:', '@unit:',
    '@stats:', '@element:', '@chem:', '@formula:', '@gpa:', '@date:', '@time:',
    '@nextclass:', '@free:', '@hw:', '@todo:', '@card:', '@mistake:', '@alarm:',
    '@countdown:', '@focus:', '@workflow:', '@note ', '@exam '
  ];
  const countFn = Store.countRecords as () => number;
  const baselineCount = countFn();
  for (let i = 0; i < 1000; i++) {
    const line = `${rng.pick(atPrefixes)} ${rng.str(32)} ${rng.pick(['1/0', '::', '=', 'Fe', 'H2O', 'tmw 30m', 'study-pack', ''])}`;
    try {
      const cands = filterAtCandidates(rng.str(12), Store, () => (i & 1) === 1);
      assert.ok(Array.isArray(cands));
      const pred = extractAtPrediction(line, { storeRef: Store, u: U, todayKey: '2026-12-12' });
      if (pred) assert.equal(pred.pure, true);
      assert.equal(countFn(), baselineCount, `Ghost preview mutated Store on: ${line}`);
    } catch (err) {
      failFuzz(seed, 'at-kernel-sandbox', { line }, err);
    }
    totalTrials++;
  }

  const elapsedMs = Math.round(performance.now() - t0);
  console.log(`PASS: fuzz-noema.mts (${totalTrials} trials across 8 suites, seed=${seed}, elapsed=${elapsedMs}ms)`);
}

await main();
