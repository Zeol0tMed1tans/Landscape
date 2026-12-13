import { rat, ratAdd, ratDiv, ratMul, ratSub, ratToNumber, ratToString, ratFromString } from './rational.ts';
import type { Rational } from './rational.ts';

export type RationalMatrix = Rational[][];

function cloneMat(m: RationalMatrix): RationalMatrix {
  return m.map((row) => row.map((v) => ({ n: v.n, d: v.d })));
}

export function parseMatrixLiteral(raw: string): RationalMatrix {
  const s = raw.trim();
  if (!s.startsWith('[[') || !s.endsWith(']]')) {
    throw new SyntaxError('Matrix literal must use [[...],[...]] syntax');
  }
  let i = 1;
  const rows: RationalMatrix = [];
  const skipWs = () => { while (i < s.length - 1 && /\s/.test(s[i] ?? '')) i++; };
  while (i < s.length - 1) {
    skipWs();
    if (s[i] !== '[') throw new SyntaxError('Expected "[" for matrix row');
    i++;
    const row: Rational[] = [];
    while (i < s.length - 1) {
      skipWs();
      if (s[i] === ']') { i++; break; }
      const start = i;
      while (i < s.length - 1 && s[i] !== ',' && s[i] !== ']') i++;
      const cell = s.slice(start, i).trim();
      if (!cell) throw new SyntaxError('Empty matrix cell');
      const frac = cell.split('/');
      if (frac.length === 2) {
        row.push(ratDiv(ratFromString(frac[0] ?? ''), ratFromString(frac[1] ?? '')));
      } else if (frac.length === 1) {
        row.push(ratFromString(cell));
      } else {
        throw new SyntaxError(`Invalid matrix entry: ${cell}`);
      }
      skipWs();
      if (s[i] === ',') i++;
    }
    if (!row.length) throw new SyntaxError('Empty matrix row');
    rows.push(row);
    skipWs();
    if (s[i] === ',') i++;
    else break;
  }
  skipWs();
  if (i !== s.length - 1 || !rows.length) throw new SyntaxError('Malformed matrix literal');
  const cols = rows[0]?.length ?? 0;
  for (const r of rows) {
    if (r.length !== cols) throw new RangeError('Matrix rows must have equal length');
  }
  return rows;
}

export function formatMatrix(m: RationalMatrix): string {
  return '[' + m.map((row) => '[' + row.map(ratToString).join(', ') + ']').join(', ') + ']';
}

export function matTranspose(m: RationalMatrix): RationalMatrix {
  const rows = m.length;
  const cols = m[0]?.length ?? 0;
  const out: RationalMatrix = [];
  for (let c = 0; c < cols; c++) {
    const nr: Rational[] = [];
    for (let r = 0; r < rows; r++) {
      nr.push(m[r]?.[c] ?? rat(0n));
    }
    out.push(nr);
  }
  return out;
}

export function matTrace(m: RationalMatrix): Rational {
  const n = m.length;
  if (!n || (m[0]?.length ?? 0) !== n) throw new RangeError('Trace requires a square matrix');
  let sum = rat(0n);
  for (let i = 0; i < n; i++) sum = ratAdd(sum, m[i]?.[i] ?? rat(0n));
  return sum;
}

export function matAdd(a: RationalMatrix, b: RationalMatrix, sign: 1 | -1 = 1): RationalMatrix {
  if (a.length !== b.length || (a[0]?.length ?? 0) !== (b[0]?.length ?? 0)) {
    throw new RangeError('Matrix dimensions do not match');
  }
  return a.map((row, r) => row.map((v, c) => (sign === 1 ? ratAdd : ratSub)(v, b[r]?.[c] ?? rat(0n))));
}

export function matMul(a: RationalMatrix, b: RationalMatrix): RationalMatrix {
  const rows = a.length;
  const inner = a[0]?.length ?? 0;
  const cols = b[0]?.length ?? 0;
  if (!rows || !cols || b.length !== inner) throw new RangeError('Incompatible matrix multiplication dimensions');
  const out: RationalMatrix = [];
  for (let r = 0; r < rows; r++) {
    const rowOut: Rational[] = [];
    for (let c = 0; c < cols; c++) {
      let acc = rat(0n);
      for (let k = 0; k < inner; k++) {
        acc = ratAdd(acc, ratMul(a[r]?.[k] ?? rat(0n), b[k]?.[c] ?? rat(0n)));
      }
      rowOut.push(acc);
    }
    out.push(rowOut);
  }
  return out;
}

export function matDet(m: RationalMatrix): Rational {
  const n = m.length;
  if (!n || (m[0]?.length ?? 0) !== n) throw new RangeError('Determinant requires a square matrix');
  if (n > 8) throw new RangeError('Matrix size limit is 8x8');
  const a = cloneMat(m);
  let det = rat(1n);
  for (let col = 0; col < n; col++) {
    let pivot = -1;
    for (let r = col; r < n; r++) {
      if ((a[r]?.[col]?.n ?? 0n) !== 0n) { pivot = r; break; }
    }
    if (pivot < 0) return rat(0n);
    if (pivot !== col) {
      const tmp = a[col]!;
      a[col] = a[pivot]!;
      a[pivot] = tmp;
      det = ratMul(det, rat(-1n));
    }
    const pv = a[col]![col]!;
    det = ratMul(det, pv);
    for (let r = col + 1; r < n; r++) {
      const target = a[r]![col]!;
      if (target.n === 0n) continue;
      const factor = ratDiv(target, pv);
      for (let c = col; c < n; c++) {
        a[r]![c] = ratSub(a[r]![c]!, ratMul(factor, a[col]![c]!));
      }
    }
  }
  return det;
}

export function matInv(m: RationalMatrix): RationalMatrix {
  const n = m.length;
  if (!n || (m[0]?.length ?? 0) !== n) throw new RangeError('Inverse requires a square matrix');
  if (n > 8) throw new RangeError('Matrix size limit is 8x8');
  const aug = cloneMat(m).map((row, r) => [
    ...row,
    ...Array.from({ length: n }, (_, c) => (r === c ? rat(1n) : rat(0n)))
  ]);
  for (let col = 0; col < n; col++) {
    let pivot = -1;
    for (let r = col; r < n; r++) {
      if ((aug[r]?.[col]?.n ?? 0n) !== 0n) { pivot = r; break; }
    }
    if (pivot < 0) throw new RangeError('Matrix is singular (det = 0)');
    if (pivot !== col) {
      const tmp = aug[col]!;
      aug[col] = aug[pivot]!;
      aug[pivot] = tmp;
    }
    const pv = aug[col]![col]!;
    for (let c = 0; c < 2 * n; c++) {
      aug[col]![c] = ratDiv(aug[col]![c]!, pv);
    }
    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const factor = aug[r]![col]!;
      if (factor.n === 0n) continue;
      for (let c = 0; c < 2 * n; c++) {
        aug[r]![c] = ratSub(aug[r]![c]!, ratMul(factor, aug[col]![c]!));
      }
    }
  }
  return aug.map((row) => row.slice(n));
}

export function evalMatrixCommand(raw: string): { ok: true; formatted: string; numeric?: number } | null {
  const s = raw.trim();
  const cmdM = s.match(/^(det|inv|transpose|trace)\s*\(([\s\S]+)\)$/i);
  if (cmdM) {
    const fn = (cmdM[1] ?? '').toLowerCase();
    const m = parseMatrixLiteral(cmdM[2] ?? '');
    if (fn === 'det') {
      const d = matDet(m);
      return { ok: true, formatted: ratToString(d), numeric: ratToNumber(d) };
    }
    if (fn === 'trace') {
      const tr = matTrace(m);
      return { ok: true, formatted: ratToString(tr), numeric: ratToNumber(tr) };
    }
    if (fn === 'transpose') return { ok: true, formatted: formatMatrix(matTranspose(m)) };
    return { ok: true, formatted: formatMatrix(matInv(m)) };
  }
  const matMulM = s.match(/^matmul\s*\(\s*(\[\[[\s\S]*?\]\])\s*,\s*(\[\[[\s\S]*?\]\])\s*\)$/i);
  if (matMulM) {
    return { ok: true, formatted: formatMatrix(matMul(parseMatrixLiteral(matMulM[1] ?? ''), parseMatrixLiteral(matMulM[2] ?? ''))) };
  }
  const binM = s.match(/^(\[\[[\s\S]*?\]\])\s*(\*|\+|\-)\s*(\[\[[\s\S]*?\]\])$/);
  if (binM) {
    const a = parseMatrixLiteral(binM[1] ?? '');
    const op = binM[2];
    const b = parseMatrixLiteral(binM[3] ?? '');
    if (op === '*') return { ok: true, formatted: formatMatrix(matMul(a, b)) };
    return { ok: true, formatted: formatMatrix(matAdd(a, b, op === '-' ? -1 : 1)) };
  }
  return null;
}
