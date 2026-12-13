import {
  rat,
  ratFromString,
  ratAdd,
  ratSub,
  ratMul,
  ratDiv,
  ratNeg,
  ratPow,
  ratEq,
  ratToNumber,
  ratToString,
  formatRationalDisplay,
  bigintGcd,
  bigintLcm,
  ratFactorial,
  ratChoose
} from './rational.ts';
import type { Rational } from './rational.ts';
import { tryEvaluateUnits, formatDimVec, mulDims, sameDims } from './units.ts';
import {
  parseSymExpr,
  evalAst,
  simplifyAst,
  expandAst,
  diffAst,
  integrateAst,
  definiteIntegrateAst,
  solveEquation,
  formatAst,
  tryEvaluateSymbolic
} from './symbolic.ts';
import { evalMatrixCommand } from './matrix.ts';

export {
  rat,
  ratFromString,
  ratAdd,
  ratSub,
  ratMul,
  ratDiv,
  ratNeg,
  ratPow,
  ratEq,
  ratToNumber,
  ratToString,
  bigintGcd,
  bigintLcm,
  ratFactorial,
  ratChoose,
  tryEvaluateUnits,
  formatDimVec,
  mulDims,
  sameDims,
  parseSymExpr,
  evalAst,
  simplifyAst,
  expandAst,
  diffAst,
  integrateAst,
  definiteIntegrateAst,
  solveEquation,
  formatAst,
  evalMatrixCommand
};

function fail(errorCode: string, formatted: string): CasEvalResult {
  return { ok: false, kind: 'error', errorCode, formatted };
}

function normalizeArith(raw: string): string {
  return String(raw || '')
    .trim()
    .replace(/÷/g, '/')
    .replace(/[−–]/g, '-')
    .replace(/×/g, '*')
    .replace(/(\d|\))\s*[xX]\s*(?=[+\-]?\d|\(|\.)/g, '$1*');
}

function tryEvaluateExactRational(exprRaw: string): CasEvalResult | null {
  const expr = normalizeArith(exprRaw);
  if (!expr) return null;
  if (/[A-Za-z_%]/.test(expr.replace(/gcd|lcm|ncr/gi, '').replace(/[eE][+-]?\d+/g, ''))) {
    // Allow only gcd/lcm/nCr function identifiers or scientific notation in exact mode
    if (!/^(?:gcd|lcm|ncr)\s*\(/i.test(expr)) return null;
  }

  let i = 0;
  const n = expr.length;
  const skipWs = () => { while (i < n && /\s/.test(expr[i] ?? '')) i++; };

  const parseExpr = (): Rational => parseAdd();

  const parseAdd = (): Rational => {
    let left = parseMul();
    skipWs();
    while (i < n && (expr[i] === '+' || expr[i] === '-')) {
      const op = expr[i++];
      const right = parseMul();
      left = op === '+' ? ratAdd(left, right) : ratSub(left, right);
      skipWs();
    }
    return left;
  };

  const parseMul = (): Rational => {
    let left = parseUnary();
    skipWs();
    while (i < n && (expr[i] === '*' || expr[i] === '/')) {
      const op = expr[i++];
      const right = parseUnary();
      left = op === '*' ? ratMul(left, right) : ratDiv(left, right);
      skipWs();
    }
    return left;
  };

  const parseUnary = (): Rational => {
    skipWs();
    if (expr[i] === '+') { i++; return parseUnary(); }
    if (expr[i] === '-') { i++; return ratNeg(parseUnary()); }
    return parsePow();
  };

  const parsePow = (): Rational => {
    const base = parsePostfix();
    skipWs();
    if (expr[i] === '^') {
      i++;
      const exp = parseUnary();
      if (exp.d !== 1n) throw new RangeError('Fractional exponent requires float evaluator');
      return ratPow(base, Number(exp.n));
    }
    return base;
  };

  const parsePostfix = (): Rational => {
    let val = parsePrimary();
    skipWs();
    while (expr[i] === '!') {
      i++;
      if (val.d !== 1n || val.n < 0n || val.n > 50n) {
        throw new RangeError('Factorial domain is integer 0..50');
      }
      val = rat(ratFactorial(Number(val.n)), 1n);
      skipWs();
    }
    return val;
  };

  const parsePrimary = (): Rational => {
    skipWs();
    if (expr[i] === '(') {
      i++;
      const inner = parseExpr();
      skipWs();
      if (expr[i] !== ')') throw new SyntaxError('Expected closing parenthesis');
      i++;
      return inner;
    }
    const rest = expr.slice(i);
    const fnM = rest.match(/^(gcd|lcm|ncr)\s*\(/i);
    if (fnM) {
      const fn = (fnM[1] ?? '').toLowerCase();
      i += fnM[0].length;
      const a = parseExpr();
      skipWs();
      if (expr[i] !== ',') throw new SyntaxError('Expected comma argument');
      i++;
      const b = parseExpr();
      skipWs();
      if (expr[i] !== ')') throw new SyntaxError('Expected closing parenthesis');
      i++;
      if (a.d !== 1n || b.d !== 1n) throw new RangeError(`${fn} requires integers`);
      if (fn === 'gcd') return rat(bigintGcd(a.n, b.n), 1n);
      if (fn === 'lcm') return rat(bigintLcm(a.n, b.n), 1n);
      return rat(ratChoose(Number(a.n), Number(b.n)), 1n);
    }
    const numM = rest.match(/^(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/);
    if (numM) {
      i += numM[0].length;
      return ratFromString(numM[0]);
    }
    throw new SyntaxError('Unexpected token');
  };

  try {
    const val = parseExpr();
    skipWs();
    if (i !== n) return null;
    const disp = formatRationalDisplay(val);
    return {
      ok: true,
      kind: 'rational',
      formatted: disp.formatted,
      exact: disp.exact,
      numeric: disp.numeric,
      value: disp.numeric
    };
  } catch (err) {
    if (err instanceof RangeError) {
      // Fall back to float only for fractional exponent or non-zero overflow; division by zero stays an error
      if (err.message.includes('Division by zero')) return fail('DIV_ZERO', 'Division by zero');
      if (err.message.includes('Factorial') || err.message.includes('nCr')) return fail('DOMAIN_ERROR', err.message);
      return null;
    }
    return null;
  }
}

function tryEvaluateFloat(exprRaw: string): CasEvalResult | null {
  const expr = normalizeArith(exprRaw);
  const toks: Array<{ t: 'n' | 'id' | 'op'; v: string }> = [];
  let i = 0;
  while (i < expr.length) {
    const c = expr[i] ?? '';
    if (/\s/.test(c)) { i++; continue; }
    if (/[0-9.]/.test(c)) {
      const m = expr.slice(i).match(/^(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/);
      if (!m) return null;
      toks.push({ t: 'n', v: m[0] });
      i += m[0].length;
      continue;
    }
    if (/[A-Za-z_]/.test(c)) {
      const m = expr.slice(i).match(/^[A-Za-z_][A-Za-z0-9_]*/);
      if (!m) return null;
      toks.push({ t: 'id', v: m[0] });
      i += m[0].length;
      continue;
    }
    if ('+-*/^%()'.includes(c)) {
      toks.push({ t: 'op', v: c });
      i++;
      continue;
    }
    return null;
  }
  if (!toks.length) return null;

  let p = 0;
  const peek = () => toks[p];
  const take = () => toks[p++];

  const pPrim = (): number => {
    const tk = peek();
    if (!tk) return NaN;
    if (tk.t === 'n') { take(); return Number(tk.v); }
    if (tk.t === 'id') {
      take();
      if (tk.v === 'pi') return Math.PI;
      if (tk.v === 'e') return Math.E;
      if (peek()?.v === '(') {
        take();
        const x = pAdd();
        if (take()?.v !== ')') return NaN;
        const fns: Record<string, (n: number) => number> = {
          sin: Math.sin, cos: Math.cos, tan: Math.tan,
          ln: Math.log, log: Math.log10, exp: Math.exp,
          sqrt: Math.sqrt, abs: Math.abs
        };
        const fn = fns[tk.v];
        return fn ? fn(x) : NaN;
      }
      return NaN;
    }
    if (tk.t === 'op' && tk.v === '(') {
      take();
      const v = pAdd();
      return take()?.v === ')' ? v : NaN;
    }
    return NaN;
  };
  const pPow = (): number => {
    const b = pPrim();
    if (peek()?.v === '^') { take(); return Math.pow(b, pUn()); }
    return b;
  };
  const pUn = (): number => {
    if (peek()?.v === '+') { take(); return pUn(); }
    if (peek()?.v === '-') { take(); return -pUn(); }
    return pPow();
  };
  const pMul = (): number => {
    let v = pUn();
    while (peek()?.v === '*' || peek()?.v === '/' || peek()?.v === '%') {
      const op = take()!.v;
      const r = pUn();
      v = op === '*' ? v * r : (op === '/' ? (r === 0 ? NaN : v / r) : (r === 0 ? NaN : v % r));
    }
    return v;
  };
  const pAdd = (): number => {
    let v = pMul();
    while (peek()?.v === '+' || peek()?.v === '-') {
      const op = take()!.v;
      v = op === '+' ? v + pMul() : v - pMul();
    }
    return v;
  };

  const out = pAdd();
  if (p !== toks.length || !Number.isFinite(out)) return null;
  const clean = Math.abs(out) < 1e-13 ? 0 : Number(out.toPrecision(12));
  if (!Number.isFinite(clean)) return null;
  return { ok: true, kind: 'numeric', value: clean, numeric: clean, formatted: String(clean) };
}

export function evaluateCasExpression(raw: string, opts: { requireOperator?: boolean } = {}): CasEvalResult {
  const s = String(raw || '').trim();
  if (!s) return fail('EMPTY', 'Empty expression');

  if (opts.requireOperator) {
    const hasTrigger = /[+\-*/^%xX×÷!()]|\b(?:to|in)\b|^(?:diff|integrate|expand|simplify|solve|det|inv|transpose|trace|matmul|gcd|lcm|ncr)\s*\(|\[\[/.test(s);
    if (!hasTrigger) return fail('NO_OP', '');
  }

  // 1. Symbolic CAS commands: diff, integrate, expand, simplify, solve
  const sym = tryEvaluateSymbolic(s);
  if (sym) return sym;

  // 2. Matrix commands / matrix binary arithmetic
  try {
    const mat = evalMatrixCommand(s);
    if (mat) {
      return { ok: true, kind: 'matrix', formatted: mat.formatted, value: mat.numeric, numeric: mat.numeric };
    }
  } catch (err) {
    return fail('MATRIX_ERROR', err instanceof Error ? err.message : 'Matrix error');
  }

  // 3. Exact Rational & Combinatorics (try before units when purely numeric/rational; e.g. `1/3 + 1/6`, `50!`, `1x34`)
  const exact = tryEvaluateExactRational(s);
  if (exact) return exact;

  // 4. SI Dimensional Units & Physical Constants
  const unitRes = tryEvaluateUnits(s);
  if (unitRes) return unitRes;

  // 5. General scientific arithmetic fallback
  const flt = tryEvaluateFloat(s);
  if (flt) return flt;

  return fail('PARSE_ERROR', 'Unsupported expression');
}
