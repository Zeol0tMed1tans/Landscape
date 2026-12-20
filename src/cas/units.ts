export type DimVec = readonly [number, number, number, number, number, number, number];

export interface UnitQuantity {
  readonly value: number;
  readonly dims: DimVec;
  readonly affine?: 'degC' | 'degF';
}

export class DimensionError extends Error {
  readonly code: string = 'DIMENSION_MISMATCH';
  constructor(message: string) {
    super(message);
    this.name = 'DimensionError';
  }
}

const ZERO_DIM: DimVec = [0, 0, 0, 0, 0, 0, 0];

interface UnitDef {
  readonly factor: number;
  readonly dims: DimVec;
  readonly offsetK?: number;
  readonly affine?: 'degC' | 'degF';
  readonly noPrefix?: boolean;
}

const BASE_UNITS: Record<string, UnitDef> = {
  m: { factor: 1, dims: [1, 0, 0, 0, 0, 0, 0] },
  in: { factor: 0.0254, dims: [1, 0, 0, 0, 0, 0, 0], noPrefix: true },
  ft: { factor: 0.3048, dims: [1, 0, 0, 0, 0, 0, 0], noPrefix: true },
  yd: { factor: 0.9144, dims: [1, 0, 0, 0, 0, 0, 0], noPrefix: true },
  mi: { factor: 1609.344, dims: [1, 0, 0, 0, 0, 0, 0], noPrefix: true },
  AU: { factor: 1.495978707e11, dims: [1, 0, 0, 0, 0, 0, 0], noPrefix: true },
  g: { factor: 1e-3, dims: [0, 1, 0, 0, 0, 0, 0] },
  tonne: { factor: 1000, dims: [0, 1, 0, 0, 0, 0, 0], noPrefix: true },
  lb: { factor: 0.45359237, dims: [0, 1, 0, 0, 0, 0, 0], noPrefix: true },
  oz: { factor: 0.028349523125, dims: [0, 1, 0, 0, 0, 0, 0], noPrefix: true },
  amu: { factor: 1.6605390666e-27, dims: [0, 1, 0, 0, 0, 0, 0], noPrefix: true },
  s: { factor: 1, dims: [0, 0, 1, 0, 0, 0, 0] },
  sec: { factor: 1, dims: [0, 0, 1, 0, 0, 0, 0], noPrefix: true },
  min: { factor: 60, dims: [0, 0, 1, 0, 0, 0, 0], noPrefix: true },
  h: { factor: 3600, dims: [0, 0, 1, 0, 0, 0, 0], noPrefix: true },
  hr: { factor: 3600, dims: [0, 0, 1, 0, 0, 0, 0], noPrefix: true },
  day: { factor: 86400, dims: [0, 0, 1, 0, 0, 0, 0], noPrefix: true },
  yr: { factor: 31557600, dims: [0, 0, 1, 0, 0, 0, 0], noPrefix: true },
  A: { factor: 1, dims: [0, 0, 0, 1, 0, 0, 0] },
  K: { factor: 1, dims: [0, 0, 0, 0, 1, 0, 0] },
  degC: { factor: 1, dims: [0, 0, 0, 0, 1, 0, 0], offsetK: 273.15, affine: 'degC', noPrefix: true },
  degF: { factor: 5 / 9, dims: [0, 0, 0, 0, 1, 0, 0], offsetK: 273.15 - (32 * 5) / 9, affine: 'degF', noPrefix: true },
  mol: { factor: 1, dims: [0, 0, 0, 0, 0, 1, 0] },
  cd: { factor: 1, dims: [0, 0, 0, 0, 0, 0, 1] },
  Hz: { factor: 1, dims: [0, 0, -1, 0, 0, 0, 0] },
  N: { factor: 1, dims: [1, 1, -2, 0, 0, 0, 0] },
  Pa: { factor: 1, dims: [-1, 1, -2, 0, 0, 0, 0] },
  bar: { factor: 1e5, dims: [-1, 1, -2, 0, 0, 0, 0] },
  atm: { factor: 101325, dims: [-1, 1, -2, 0, 0, 0, 0], noPrefix: true },
  mmHg: { factor: 133.322387415, dims: [-1, 1, -2, 0, 0, 0, 0], noPrefix: true },
  psi: { factor: 6894.757293168, dims: [-1, 1, -2, 0, 0, 0, 0], noPrefix: true },
  J: { factor: 1, dims: [2, 1, -2, 0, 0, 0, 0] },
  cal: { factor: 4.184, dims: [2, 1, -2, 0, 0, 0, 0] },
  eV: { factor: 1.602176634e-19, dims: [2, 1, -2, 0, 0, 0, 0] },
  Wh: { factor: 3600, dims: [2, 1, -2, 0, 0, 0, 0] },
  W: { factor: 1, dims: [2, 1, -3, 0, 0, 0, 0] },
  C: { factor: 1, dims: [0, 0, 1, 1, 0, 0, 0] },
  V: { factor: 1, dims: [2, 1, -3, -1, 0, 0, 0] },
  ohm: { factor: 1, dims: [2, 1, -3, -2, 0, 0, 0] },
  S: { factor: 1, dims: [-2, -1, 3, 2, 0, 0, 0] },
  F: { factor: 1, dims: [-2, -1, 4, 2, 0, 0, 0] },
  H: { factor: 1, dims: [2, 1, -2, -2, 0, 0, 0] },
  T: { factor: 1, dims: [0, 1, -2, -1, 0, 0, 0] },
  Wb: { factor: 1, dims: [2, 1, -2, -1, 0, 0, 0] },
  L: { factor: 1e-3, dims: [3, 0, 0, 0, 0, 0, 0] },
  l: { factor: 1e-3, dims: [3, 0, 0, 0, 0, 0, 0] },
  M: { factor: 1000, dims: [-3, 0, 0, 0, 0, 1, 0], noPrefix: true },
  rad: { factor: 1, dims: ZERO_DIM, noPrefix: true },
  deg: { factor: Math.PI / 180, dims: ZERO_DIM, noPrefix: true },
  mph: { factor: 0.44704, dims: [1, 0, -1, 0, 0, 0, 0], noPrefix: true },
  knot: { factor: 1852 / 3600, dims: [1, 0, -1, 0, 0, 0, 0], noPrefix: true }
};

const SI_PREFIXES: Record<string, number> = {
  p: 1e-12,
  n: 1e-9,
  u: 1e-6,
  m: 1e-3,
  c: 1e-2,
  d: 1e-1,
  k: 1e3,
  M: 1e6,
  G: 1e9,
  T: 1e12
};

const CONSTANTS: Record<string, UnitQuantity> = {
  const_c: { value: 299792458, dims: [1, 0, -1, 0, 0, 0, 0] },
  const_g: { value: 9.80665, dims: [1, 0, -2, 0, 0, 0, 0] },
  const_h: { value: 6.62607015e-34, dims: [2, 1, -1, 0, 0, 0, 0] },
  const_NA: { value: 6.02214076e23, dims: [0, 0, 0, 0, 0, -1, 0] },
  const_R: { value: 8.314462618, dims: [2, 1, -2, 0, -1, -1, 0] },
  const_e: { value: 1.602176634e-19, dims: [0, 0, 1, 1, 0, 0, 0] },
  const_kB: { value: 1.380649e-23, dims: [2, 1, -2, 0, -1, 0, 0] },
  const_G: { value: 6.6743e-11, dims: [3, -1, -2, 0, 0, 0, 0] }
};

const NAMED_SI: ReadonlyArray<readonly [DimVec, string]> = [
  [[0, 0, -1, 0, 0, 0, 0], 'Hz'],
  [[1, 1, -2, 0, 0, 0, 0], 'N'],
  [[-1, 1, -2, 0, 0, 0, 0], 'Pa'],
  [[2, 1, -2, 0, 0, 0, 0], 'J'],
  [[2, 1, -3, 0, 0, 0, 0], 'W'],
  [[0, 0, 1, 1, 0, 0, 0], 'C'],
  [[2, 1, -3, -1, 0, 0, 0], 'V'],
  [[2, 1, -3, -2, 0, 0, 0], 'ohm'],
  [[-2, -1, 3, 2, 0, 0, 0], 'S'],
  [[-2, -1, 4, 2, 0, 0, 0], 'F'],
  [[2, 1, -2, -2, 0, 0, 0], 'H'],
  [[0, 1, -2, -1, 0, 0, 0], 'T'],
  [[2, 1, -2, -1, 0, 0, 0], 'Wb']
];

const BASE_LABELS: readonly string[] = ['m', 'kg', 's', 'A', 'K', 'mol', 'cd'];

export function sameDims(a: DimVec, b: DimVec): boolean {
  for (let i = 0; i < 7; i++) {
    if (Math.abs((a[i] ?? 0) - (b[i] ?? 0)) > 1e-9) return false;
  }
  return true;
}

export function mulDims(a: DimVec, b: DimVec, sign: 1 | -1 = 1): DimVec {
  return [
    a[0] + sign * b[0],
    a[1] + sign * b[1],
    a[2] + sign * b[2],
    a[3] + sign * b[3],
    a[4] + sign * b[4],
    a[5] + sign * b[5],
    a[6] + sign * b[6]
  ];
}

export function powDims(a: DimVec, exp: number): DimVec {
  return [a[0] * exp, a[1] * exp, a[2] * exp, a[3] * exp, a[4] * exp, a[5] * exp, a[6] * exp];
}

export function formatDimVec(dims: DimVec): string {
  if (sameDims(dims, ZERO_DIM)) return '';
  for (const [vec, label] of NAMED_SI) {
    if (sameDims(dims, vec)) return label;
  }
  const num: string[] = [];
  const den: string[] = [];
  for (let i = 0; i < 7; i++) {
    const p = dims[i] ?? 0;
    const sym = BASE_LABELS[i] ?? '';
    if (Math.abs(p) < 1e-9) continue;
    const ap = Math.abs(p);
    const term = Math.abs(ap - 1) < 1e-9 ? sym : `${sym}^${Number(ap.toFixed(4))}`;
    if (p > 0) num.push(term);
    else den.push(term);
  }
  const left = num.length ? num.join('*') : '1';
  if (!den.length) return left;
  const right = den.length > 1 ? `(${den.join('*')})` : den[0] ?? '1';
  return `${left}/${right}`;
}

function normalizeUnitToken(tok: string): string {
  return tok
    .replace(/Ω/g, 'ohm')
    .replace(/µ/g, 'u')
    .replace(/μ/g, 'u')
    .replace(/°C/g, 'degC')
    .replace(/°F/g, 'degF')
    .replace(/°/g, 'deg');
}

export function lookupUnit(rawName: string): UnitDef | null {
  const name = normalizeUnitToken(rawName.trim());
  if (!name) return null;
  if (BASE_UNITS[name]) return BASE_UNITS[name]!;
  if (name.length >= 2) {
    const pfx = name[0] ?? '';
    const rest = name.slice(1);
    const mult = SI_PREFIXES[pfx];
    const base = BASE_UNITS[rest];
    if (mult !== undefined && base && !base.noPrefix) {
      return { factor: mult * base.factor, dims: base.dims };
    }
  }
  return null;
}

interface UToken {
  readonly t: 'num' | 'id' | 'op';
  readonly v: string;
}

function tokenizeUnitExpr(raw: string): UToken[] | null {
  const s = normalizeUnitToken(raw);
  const out: UToken[] = [];
  let i = 0;
  while (i < s.length) {
    const c = s[i] ?? '';
    if (/\s/.test(c)) { i++; continue; }
    if (/[0-9.]/.test(c)) {
      const m = s.slice(i).match(/^(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/);
      if (!m) return null;
      out.push({ t: 'num', v: m[0] });
      i += m[0].length;
      continue;
    }
    if (/[A-Za-z_]/.test(c)) {
      const m = s.slice(i).match(/^[A-Za-z_][A-Za-z0-9_]*/);
      if (!m) return null;
      out.push({ t: 'id', v: m[0] });
      i += m[0].length;
      continue;
    }
    if ('+-*/^()'.includes(c)) {
      out.push({ t: 'op', v: c });
      i++;
      continue;
    }
    if (c === '×') { out.push({ t: 'op', v: '*' }); i++; continue; }
    if (c === '÷') { out.push({ t: 'op', v: '/' }); i++; continue; }
    if (c === '−' || c === '–') { out.push({ t: 'op', v: '-' }); i++; continue; }
    return null;
  }
  return out;
}

const FUNC_NAMES = new Set(['sin', 'cos', 'tan', 'sqrt', 'ln', 'log', 'exp', 'abs']);
const UNIT_MATH_FNS: Readonly<Record<string, (x: number) => number>> = {
  sin: Math.sin,
  cos: Math.cos,
  tan: Math.tan,
  ln: Math.log,
  log: Math.log10,
  exp: Math.exp,
  abs: Math.abs
};

interface UnitParseCursor {
  readonly toks: readonly UToken[];
  pos: number;
  sawUnitOrConst: boolean;
}

const peekUnit = (c: UnitParseCursor): UToken | undefined => c.toks[c.pos];
const takeUnit = (c: UnitParseCursor): UToken | undefined => c.toks[c.pos++];
const isUnitFactorStart = (tk: UToken | undefined): boolean =>
  Boolean(tk && (tk.t === 'num' || tk.t === 'id' || (tk.t === 'op' && tk.v === '(')));

function evalUnitFunctionCall(c: UnitParseCursor, name: string): UnitQuantity | null {
  takeUnit(c); // consume '('
  const arg = parseUnitAdd(c);
  if (!arg || peekUnit(c)?.v !== ')') return null;
  takeUnit(c); // consume ')'
  if (!sameDims(arg.dims, ZERO_DIM) && name !== 'abs' && name !== 'sqrt') {
    throw new DimensionError(`Function ${name}() requires dimensionless input`);
  }
  if (name === 'sqrt') {
    if (arg.value < 0) throw new RangeError('sqrt of negative number');
    return { value: Math.sqrt(arg.value), dims: powDims(arg.dims, 0.5) };
  }
  const fn = UNIT_MATH_FNS[name];
  if (!fn) return null;
  return { value: fn(arg.value), dims: name === 'abs' ? arg.dims : ZERO_DIM };
}

function parseUnitPrimary(c: UnitParseCursor): UnitQuantity | null {
  const tk = peekUnit(c);
  if (!tk) return null;
  if (tk.t === 'num') {
    takeUnit(c);
    return { value: Number(tk.v), dims: ZERO_DIM };
  }
  if (tk.t === 'op' && tk.v === '(') {
    takeUnit(c);
    const inner = parseUnitAdd(c);
    if (!inner || peekUnit(c)?.v !== ')') return null;
    takeUnit(c);
    return inner;
  }
  if (tk.t !== 'id') return null;
  takeUnit(c);
  if (CONSTANTS[tk.v]) {
    c.sawUnitOrConst = true;
    return CONSTANTS[tk.v]!;
  }
  if (tk.v === 'pi') return { value: Math.PI, dims: ZERO_DIM };
  if (tk.v === 'e') return { value: Math.E, dims: ZERO_DIM };
  if (FUNC_NAMES.has(tk.v) && peekUnit(c)?.t === 'op' && peekUnit(c)?.v === '(') {
    return evalUnitFunctionCall(c, tk.v);
  }
  const uDef = lookupUnit(tk.v);
  if (!uDef) return null;
  c.sawUnitOrConst = true;
  return { value: uDef.factor, dims: uDef.dims, affine: uDef.affine };
}

function parseUnitPow(c: UnitParseCursor): UnitQuantity | null {
  const base = parseUnitPrimary(c);
  if (!base) return null;
  if (peekUnit(c)?.t !== 'op' || peekUnit(c)?.v !== '^') return base;
  takeUnit(c);
  const exp = parseUnitUnary(c);
  if (!exp || !sameDims(exp.dims, ZERO_DIM)) {
    throw new DimensionError('Exponent must be dimensionless');
  }
  return { value: Math.pow(base.value, exp.value), dims: powDims(base.dims, exp.value) };
}

function parseUnitImplicit(c: UnitParseCursor): UnitQuantity | null {
  let left = parseUnitPow(c);
  if (!left) return null;
  while (isUnitFactorStart(peekUnit(c))) {
    const rhsPos = c.pos;
    const right = parseUnitPow(c);
    if (!right) return null;
    const rhsTok = c.toks[rhsPos];
    if (right.affine && !left.affine && sameDims(left.dims, ZERO_DIM) && rhsTok?.t === 'id') {
      const uDef = lookupUnit(rhsTok.v);
      if (uDef && uDef.offsetK !== undefined) {
        left = { value: left.value * uDef.factor + uDef.offsetK, dims: uDef.dims, affine: uDef.affine };
        continue;
      }
    }
    left = { value: left.value * right.value, dims: mulDims(left.dims, right.dims, 1) };
  }
  return left;
}

function parseUnitUnary(c: UnitParseCursor): UnitQuantity | null {
  const pk = peekUnit(c);
  if (pk?.t !== 'op' || (pk.v !== '+' && pk.v !== '-')) return parseUnitImplicit(c);
  const op = takeUnit(c)!.v;
  const inner = parseUnitUnary(c);
  if (!inner) return null;
  return op === '-' ? { value: -inner.value, dims: inner.dims } : inner;
}

function parseUnitMul(c: UnitParseCursor): UnitQuantity | null {
  let left = parseUnitUnary(c);
  if (!left) return null;
  while (peekUnit(c)?.t === 'op' && (peekUnit(c)?.v === '*' || peekUnit(c)?.v === '/')) {
    const op = takeUnit(c)!.v;
    const right = parseUnitUnary(c);
    if (!right) return null;
    if (op === '*') {
      left = { value: left.value * right.value, dims: mulDims(left.dims, right.dims, 1) };
    } else {
      if (right.value === 0) throw new RangeError('Division by zero');
      left = { value: left.value / right.value, dims: mulDims(left.dims, right.dims, -1) };
    }
  }
  return left;
}

function parseUnitAdd(c: UnitParseCursor): UnitQuantity | null {
  let left = parseUnitMul(c);
  if (!left) return null;
  while (peekUnit(c)?.t === 'op' && (peekUnit(c)?.v === '+' || peekUnit(c)?.v === '-')) {
    const op = takeUnit(c)!.v;
    const right = parseUnitMul(c);
    if (!right) return null;
    if (!sameDims(left.dims, right.dims)) {
      const lName = formatDimVec(left.dims) || 'scalar';
      const rName = formatDimVec(right.dims) || 'scalar';
      throw new DimensionError(`Cannot ${op === '+' ? 'add' : 'subtract'} ${lName} and ${rName}`);
    }
    if ((left.affine || right.affine) && op === '+') {
      throw new DimensionError('Cannot add affine temperature readings');
    }
    left = { value: op === '+' ? left.value + right.value : left.value - right.value, dims: left.dims };
  }
  return left;
}

function evalUnitTokens(toks: UToken[]): UnitQuantity | null {
  if (!toks.length) return null;
  const cursor: UnitParseCursor = { toks, pos: 0, sawUnitOrConst: false };
  const out = parseUnitAdd(cursor);
  if (!out || cursor.pos !== toks.length || !cursor.sawUnitOrConst || !Number.isFinite(out.value)) return null;
  return out;
}

export function tryEvaluateUnits(raw: string): CasEvalResult | null {
  const s = raw.trim();
  const convM = s.match(/^([\s\S]+?)\s+(?:to|in|->)\s+([A-Za-zΩµμ°*^/0-9()._-]+)$/i);
  const lhsRaw = convM ? (convM[1] ?? '') : s;
  const targetRaw = convM ? (convM[2] ?? '').trim() : '';

  const lhsTokens = tokenizeUnitExpr(lhsRaw);
  if (!lhsTokens) return null;

  // Reject pure bare units like "m" or "N" without numbers/operators unless converting
  const hasNumOrConst = lhsTokens.some((t) => t.t === 'num' || (t.t === 'id' && Boolean(CONSTANTS[t.v])));
  if (!convM && !hasNumOrConst) return null;

  try {
    const qty = evalUnitTokens(lhsTokens);
    if (!qty) return null;

    if (convM) {
      const targetTokens = tokenizeUnitExpr(targetRaw);
      if (!targetTokens) return null;
      const targetQty = evalUnitTokens(targetTokens);
      if (!targetQty) return null;
      if (!sameDims(qty.dims, targetQty.dims)) {
        const lName = formatDimVec(qty.dims) || 'scalar';
        const rName = formatDimVec(targetQty.dims) || 'scalar';
        const msg = `Cannot convert ${lName} to ${rName}`;
        return { ok: false, kind: 'error', errorCode: 'DIMENSION_MISMATCH', dimensionError: msg, formatted: `Dimension mismatch: ${msg}` };
      }
      const singleTargetDef = targetTokens.length === 1 && targetTokens[0]?.t === 'id' ? lookupUnit(targetTokens[0].v) : null;
      const numeric = singleTargetDef && singleTargetDef.offsetK !== undefined
        ? (qty.value - singleTargetDef.offsetK) / singleTargetDef.factor
        : qty.value / targetQty.value;
      const clean = Math.abs(numeric) < 1e-13 ? 0 : Number(numeric.toPrecision(10));
      return {
        ok: true,
        kind: 'unit',
        value: clean,
        numeric: clean,
        unit: targetRaw,
        formatted: `${clean} ${targetRaw}`
      };
    }

    const unitLabel = formatDimVec(qty.dims);
    const clean = Math.abs(qty.value) < 1e-13 ? 0 : Number(qty.value.toPrecision(10));
    const formatted = unitLabel ? `${clean} ${unitLabel}` : String(clean);
    return {
      ok: true,
      kind: 'unit',
      value: clean,
      numeric: clean,
      unit: unitLabel,
      formatted
    };
  } catch (err) {
    if (err instanceof DimensionError) {
      return {
        ok: false,
        kind: 'error',
        errorCode: 'DIMENSION_MISMATCH',
        dimensionError: err.message,
        formatted: `Dimension mismatch: ${err.message}`
      };
    }
    if (err instanceof RangeError) {
      return { ok: false, kind: 'error', errorCode: 'MATH_ERROR', formatted: err.message };
    }
    return null;
  }
}
