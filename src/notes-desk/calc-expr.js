/**
 * @fileoverview Pure recursive-descent arithmetic evaluator (zero eval / new Function).
 * Compiled lazily inside `dist/notes-desk.js` for inline `@calculator:` predictions.
 */

const CONSTANTS = { pi: Math.PI, e: Math.E };
const FUNCS = {
  sqrt: Math.sqrt,
  abs: Math.abs,
  sin: Math.sin,
  cos: Math.cos,
  tan: Math.tan,
  log: Math.log10,
  ln: Math.log,
  round: Math.round,
  floor: Math.floor,
  ceil: Math.ceil,
  min: Math.min,
  max: Math.max
};

export function normalizeCalcExpression(raw) {
  return String(raw || '')
    .replace(/÷/g, '/')
    .replace(/[−–]/g, '-')
    .replace(/×/g, '*')
    .replace(/(\d|\))\s*[xX]\s*(?=[+\-]?\d|\(|\.)/g, '$1*')
    .trim();
}

export function formatCalcNumber(val) {
  if (typeof val !== 'number' || !Number.isFinite(val)) return null;
  if (Math.abs(val) < 1e-14) return '0';
  const cleaned = Number(val.toPrecision(12));
  if (!Number.isFinite(cleaned)) return null;
  return Object.is(cleaned, -0) ? '0' : String(cleaned);
}

function tokenizeCalc(src) {
  const toks = [];
  let i = 0;
  while (i < src.length) {
    const ch = src[i];
    if (/\s/.test(ch)) { i++; continue; }
    if (/[0-9.]/.test(ch)) {
      const m = src.slice(i).match(/^(?:\d+\.?\d*|\.\d+)(?:[eE][+\-]?\d+)?/);
      if (!m) return null;
      const num = Number(m[0]);
      if (!Number.isFinite(num)) return null;
      toks.push({ t: 'n', v: num });
      i += m[0].length;
      continue;
    }
    if (/[A-Za-z_]/.test(ch)) {
      const m = src.slice(i).match(/^[A-Za-z_][A-Za-z0-9_]*/);
      toks.push({ t: 'id', v: m[0].toLowerCase() });
      i += m[0].length;
      continue;
    }
    if ('+-*/^%(),'.includes(ch)) {
      toks.push({ t: ch, v: ch });
      i++;
      continue;
    }
    return null;
  }
  return toks;
}

export function evaluateCalcExpression(raw) {
  const rawStr = String(raw || '').trim();
  if (!rawStr) return { ok: false };
  const hasOpOrFn = /[+\-*/^%xX×÷]/.test(rawStr)
    || /\b(?:sqrt|abs|sin|cos|tan|log|ln|round|floor|ceil|min|max)\s*\(/i.test(rawStr);
  if (!hasOpOrFn) return { ok: false };

  const expr = normalizeCalcExpression(rawStr);
  const toks = tokenizeCalc(expr);
  if (!toks || !toks.length) return { ok: false };

  let pos = 0;
  const peek = () => toks[pos] || null;
  const take = () => toks[pos++];

  function parsePrimary() {
    const tok = peek();
    if (!tok) return NaN;
    if (tok.t === 'n') { take(); return tok.v; }
    if (tok.t === 'id') {
      take();
      if (peek()?.t === '(') {
        const fn = FUNCS[tok.v];
        if (!fn) return NaN;
        take();
        const args = [];
        if (peek()?.t !== ')') {
          args.push(parseAddSub());
          while (peek()?.t === ',') { take(); args.push(parseAddSub()); }
        }
        if (take()?.t !== ')') return NaN;
        if (!args.length && (tok.v === 'min' || tok.v === 'max')) return NaN;
        return fn(...args);
      }
      return Object.prototype.hasOwnProperty.call(CONSTANTS, tok.v) ? CONSTANTS[tok.v] : NaN;
    }
    if (tok.t === '(') {
      take();
      const val = parseAddSub();
      if (take()?.t !== ')') return NaN;
      return val;
    }
    return NaN;
  }

  function parseImplicitMul() {
    let left = parsePrimary();
    while (Number.isFinite(left) && (peek()?.t === '(' || peek()?.t === 'id')) {
      left *= parsePrimary();
    }
    return left;
  }

  function parsePower() {
    const base = parseImplicitMul();
    if (peek()?.t === '^') {
      take();
      return Math.pow(base, parseUnary());
    }
    return base;
  }

  function parseUnary() {
    if (peek()?.t === '+') { take(); return parseUnary(); }
    if (peek()?.t === '-') { take(); return -parseUnary(); }
    return parsePower();
  }

  function parseMulDiv() {
    let val = parseUnary();
    while (peek()?.t === '*' || peek()?.t === '/' || peek()?.t === '%') {
      const op = take().t;
      const rhs = parseUnary();
      if (op === '*') val *= rhs;
      else if (op === '/') { if (rhs === 0) return NaN; val /= rhs; }
      else { if (rhs === 0) return NaN; val %= rhs; }
    }
    return val;
  }

  function parseAddSub() {
    let val = parseMulDiv();
    while (peek()?.t === '+' || peek()?.t === '-') {
      const op = take().t;
      const rhs = parseMulDiv();
      val = op === '+' ? val + rhs : val - rhs;
    }
    return val;
  }

  const result = parseAddSub();
  if (pos !== toks.length || !Number.isFinite(result)) return { ok: false };
  const formatted = formatCalcNumber(result);
  return formatted === null ? { ok: false } : { ok: true, value: result, formatted };
}
