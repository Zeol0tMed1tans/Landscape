export type SymAst =
  | { readonly kind: 'num'; readonly v: number }
  | { readonly kind: 'sym'; readonly name: string }
  | { readonly kind: 'add'; readonly args: readonly SymAst[] }
  | { readonly kind: 'mul'; readonly args: readonly SymAst[] }
  | { readonly kind: 'pow'; readonly base: SymAst; readonly exp: SymAst }
  | { readonly kind: 'call'; readonly fn: string; readonly arg: SymAst };

const astNum = (v: number): SymAst => ({ kind: 'num', v: Math.abs(v) < 1e-12 ? 0 : v });
const astSym = (name: string): SymAst => ({ kind: 'sym', name });
const astAdd = (...args: SymAst[]): SymAst => ({ kind: 'add', args });
const astMul = (...args: SymAst[]): SymAst => ({ kind: 'mul', args });
const astPow = (base: SymAst, exp: SymAst): SymAst => ({ kind: 'pow', base, exp });
const astCall = (fn: string, arg: SymAst): SymAst => ({ kind: 'call', fn, arg });

const ALLOWED_CALLS = new Set(['sin', 'cos', 'tan', 'ln', 'log', 'exp', 'sqrt', 'abs']);

interface STok {
  readonly t: 'num' | 'id' | 'op';
  readonly v: string;
}

function tokenizeSym(raw: string): STok[] {
  const s = raw.replace(/[−–]/g, '-').replace(/×/g, '*').replace(/÷/g, '/');
  const out: STok[] = [];
  let i = 0;
  while (i < s.length) {
    const c = s[i] ?? '';
    if (/\s/.test(c)) { i++; continue; }
    if (/[0-9.]/.test(c)) {
      const m = s.slice(i).match(/^(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/);
      if (!m) throw new SyntaxError(`Bad number near ${s.slice(i, i + 8)}`);
      out.push({ t: 'num', v: m[0] });
      i += m[0].length;
      continue;
    }
    if (/[A-Za-z_]/.test(c)) {
      const m = s.slice(i).match(/^[A-Za-z_][A-Za-z0-9_]*/);
      if (!m) throw new SyntaxError(`Bad identifier near ${s.slice(i, i + 8)}`);
      const word = m[0];
      if (ALLOWED_CALLS.has(word) || word === 'pi' || word === 'e') {
        out.push({ t: 'id', v: word });
      } else {
        // Split implicit symbol products like "xy" only when unambiguous; keep single multi-char or single-letter var
        out.push({ t: 'id', v: word });
      }
      i += word.length;
      continue;
    }
    if ('+-*/^()'.includes(c)) {
      out.push({ t: 'op', v: c });
      i++;
      continue;
    }
    throw new SyntaxError(`Unexpected character '${c}' in symbolic expression`);
  }
  return out;
}

export function parseSymExpr(raw: string): SymAst {
  const toks = tokenizeSym(raw);
  if (!toks.length) throw new SyntaxError('Empty symbolic expression');
  let p = 0;
  const peek = () => toks[p];
  const take = () => toks[p++];
  const canImplicitMul = (tk: STok | undefined): boolean =>
    Boolean(tk && (tk.t === 'id' || tk.t === 'num' || (tk.t === 'op' && tk.v === '(')));

  const pAdd = (): SymAst => {
    const terms: SymAst[] = [pMul()];
    while (peek()?.t === 'op' && (peek()?.v === '+' || peek()?.v === '-')) {
      const op = take()!.v;
      const rhs = pMul();
      terms.push(op === '-' ? astMul(astNum(-1), rhs) : rhs);
    }
    return terms.length === 1 ? terms[0]! : astAdd(...terms);
  };

  const pMul = (): SymAst => {
    const factors: SymAst[] = [pUnary()];
    while (true) {
      const pk = peek();
      if (pk?.t === 'op' && (pk.v === '*' || pk.v === '/')) {
        const op = take()!.v;
        const rhs = pUnary();
        factors.push(op === '/' ? astPow(rhs, astNum(-1)) : rhs);
      } else if (canImplicitMul(pk)) {
        factors.push(pPow());
      } else {
        break;
      }
    }
    return factors.length === 1 ? factors[0]! : astMul(...factors);
  };

  const pUnary = (): SymAst => {
    if (peek()?.t === 'op' && peek()?.v === '+') { take(); return pUnary(); }
    if (peek()?.t === 'op' && peek()?.v === '-') { take(); return astMul(astNum(-1), pUnary()); }
    return pPow();
  };

  const pPow = (): SymAst => {
    const base = pPrim();
    if (peek()?.t === 'op' && peek()?.v === '^') {
      take();
      return astPow(base, pUnary());
    }
    return base;
  };

  const pPrim = (): SymAst => {
    const tk = peek();
    if (!tk) throw new SyntaxError('Unexpected end of expression');
    if (tk.t === 'num') { take(); return astNum(Number(tk.v)); }
    if (tk.t === 'id') {
      take();
      if (ALLOWED_CALLS.has(tk.v) && peek()?.t === 'op' && peek()?.v === '(') {
        take();
        const arg = pAdd();
        if (peek()?.v !== ')') throw new SyntaxError('Expected closing parenthesis');
        take();
        return astCall(tk.v, arg);
      }
      return astSym(tk.v);
    }
    if (tk.t === 'op' && tk.v === '(') {
      take();
      const inner = pAdd();
      if (peek()?.v !== ')') throw new SyntaxError('Expected closing parenthesis');
      take();
      return inner;
    }
    throw new SyntaxError(`Unexpected token '${tk.v}'`);
  };

  const res = pAdd();
  if (p !== toks.length) throw new SyntaxError(`Trailing token '${toks[p]?.v}'`);
  return res;
}

function keyWithoutCoeff(node: SymAst): { coeff: number; core: string; coreAst: SymAst | null } {
  if (node.kind === 'num') return { coeff: node.v, core: '', coreAst: null };
  if (node.kind === 'mul') {
    let coeff = 1;
    const rest: SymAst[] = [];
    for (const f of node.args) {
      if (f.kind === 'num') coeff *= f.v;
      else rest.push(f);
    }
    if (!rest.length) return { coeff, core: '', coreAst: null };
    const coreAst = rest.length === 1 ? rest[0]! : astMul(...rest);
    return { coeff, core: formatAst(coreAst), coreAst };
  }
  return { coeff: 1, core: formatAst(node), coreAst: node };
}

export function simplifyAst(node: SymAst): SymAst {
  if (node.kind === 'num' || node.kind === 'sym') return node;
  if (node.kind === 'call') {
    const arg = simplifyAst(node.arg);
    if (arg.kind === 'num') {
      const v = evalAst(astCall(node.fn, arg), {});
      if (Number.isFinite(v) && Math.abs(v - Math.round(v)) < 1e-11) return astNum(Math.round(v));
    }
    return astCall(node.fn, arg);
  }
  if (node.kind === 'pow') {
    const b = simplifyAst(node.base);
    const e = simplifyAst(node.exp);
    if (e.kind === 'num') {
      if (Math.abs(e.v) < 1e-12) return astNum(1);
      if (Math.abs(e.v - 1) < 1e-12) return b;
      if (b.kind === 'num') {
        if (b.v === 0 && e.v < 0) throw new RangeError('Division by zero');
        return astNum(Math.pow(b.v, e.v));
      }
      if (b.kind === 'pow' && b.exp.kind === 'num') {
        return simplifyAst(astPow(b.base, astNum(b.exp.v * e.v)));
      }
    }
    return astPow(b, e);
  }
  if (node.kind === 'mul') {
    const flat: SymAst[] = [];
    const pushFactor = (n: SymAst) => {
      const s = simplifyAst(n);
      if (s.kind === 'mul') flat.push(...s.args);
      else flat.push(s);
    };
    for (const a of node.args) pushFactor(a);

    let coeff = 1;
    const powers = new Map<string, { base: SymAst; exp: number }>();
    const others: SymAst[] = [];
    for (const f of flat) {
      if (f.kind === 'num') {
        coeff *= f.v;
        if (Math.abs(coeff) < 1e-12) return astNum(0);
      } else if (f.kind === 'sym' || (f.kind === 'pow' && f.exp.kind === 'num')) {
        const base = f.kind === 'sym' ? f : f.base;
        const exp = f.kind === 'sym' ? 1 : (f.exp as { kind: 'num'; v: number }).v;
        const bk = formatAst(base);
        const cur = powers.get(bk);
        if (cur) cur.exp += exp;
        else powers.set(bk, { base, exp });
      } else {
        others.push(f);
      }
    }
    const rebuilt: SymAst[] = [];
    const entries = [...powers.values()].sort((a, b) => formatAst(a.base).localeCompare(formatAst(b.base)));
    for (const { base, exp } of entries) {
      if (Math.abs(exp) < 1e-12) continue;
      rebuilt.push(Math.abs(exp - 1) < 1e-12 ? base : astPow(base, astNum(exp)));
    }
    rebuilt.push(...others);
    if (!rebuilt.length) return astNum(coeff);
    if (Math.abs(coeff - 1) < 1e-12) {
      return rebuilt.length === 1 ? rebuilt[0]! : astMul(...rebuilt);
    }
    return astMul(astNum(coeff), ...rebuilt);
  }
  // add
  const flatTerms: SymAst[] = [];
  for (const a of node.args) {
    const s = simplifyAst(a);
    if (s.kind === 'add') flatTerms.push(...s.args);
    else flatTerms.push(s);
  }
  let constSum = 0;
  const groups = new Map<string, { coeff: number; coreAst: SymAst }>();
  for (const t of flatTerms) {
    const { coeff, core, coreAst } = keyWithoutCoeff(t);
    if (!coreAst) {
      constSum += coeff;
    } else {
      const cur = groups.get(core);
      if (cur) cur.coeff += coeff;
      else groups.set(core, { coeff, coreAst });
    }
  }
  const outTerms: SymAst[] = [];
  // Order higher polynomial powers first for readable canonical display
  const ordered = [...groups.values()]
    .filter((g) => Math.abs(g.coeff) > 1e-11)
    .sort((a, b) => {
      const deg = (n: SymAst): number => (n.kind === 'pow' && n.exp.kind === 'num' ? n.exp.v : (n.kind === 'sym' ? 1 : 0));
      const dDiff = deg(b.coreAst) - deg(a.coreAst);
      return dDiff !== 0 ? dDiff : formatAst(a.coreAst).localeCompare(formatAst(b.coreAst));
    });
  for (const g of ordered) {
    outTerms.push(Math.abs(g.coeff - 1) < 1e-11 ? g.coreAst : simplifyAst(astMul(astNum(g.coeff), g.coreAst)));
  }
  if (Math.abs(constSum) > 1e-11) outTerms.push(astNum(constSum));
  if (!outTerms.length) return astNum(0);
  return outTerms.length === 1 ? outTerms[0]! : astAdd(...outTerms);
}

function mulExpandedPair(a: SymAst, b: SymAst): SymAst {
  const aTerms = a.kind === 'add' ? a.args : [a];
  const bTerms = b.kind === 'add' ? b.args : [b];
  const prod: SymAst[] = [];
  for (const x of aTerms) {
    for (const y of bTerms) {
      prod.push(simplifyAst(astMul(x, y)));
    }
  }
  return simplifyAst(astAdd(...prod));
}

export function expandAst(node: SymAst): SymAst {
  const s = simplifyAst(node);
  if (s.kind === 'num' || s.kind === 'sym') return s;
  if (s.kind === 'call') return simplifyAst(astCall(s.fn, expandAst(s.arg)));
  if (s.kind === 'add') return simplifyAst(astAdd(...s.args.map(expandAst)));
  if (s.kind === 'pow') {
    const b = expandAst(s.base);
    const e = expandAst(s.exp);
    if (e.kind === 'num' && Number.isInteger(e.v) && e.v >= 0 && e.v <= 12 && (b.kind === 'add' || b.kind === 'mul')) {
      if (e.v === 0) return astNum(1);
      let acc: SymAst = astNum(1);
      for (let i = 0; i < e.v; i++) acc = mulExpandedPair(acc, b);
      return acc;
    }
    return simplifyAst(astPow(b, e));
  }
  // Distribute multiplication over addition
  let acc: SymAst = astNum(1);
  for (const factor of s.args) {
    acc = mulExpandedPair(acc, expandAst(factor));
  }
  return acc;
}

export function diffAst(node: SymAst, v: string): SymAst {
  const s = simplifyAst(node);
  if (s.kind === 'num') return astNum(0);
  if (s.kind === 'sym') return astNum(s.name === v ? 1 : 0);
  if (s.kind === 'add') return simplifyAst(astAdd(...s.args.map((a) => diffAst(a, v))));
  if (s.kind === 'mul') {
    if (s.args.length === 2) {
      const a = s.args[0]!;
      const b = s.args[1]!;
      return simplifyAst(astAdd(astMul(diffAst(a, v), b), astMul(a, diffAst(b, v))));
    }
    const first = s.args[0]!;
    const rest = astMul(...s.args.slice(1));
    return simplifyAst(astAdd(astMul(diffAst(first, v), rest), astMul(first, diffAst(rest, v))));
  }
  if (s.kind === 'pow') {
    const { base, exp } = s;
    if (exp.kind === 'num') {
      return simplifyAst(astMul(astNum(exp.v), astPow(base, astNum(exp.v - 1)), diffAst(base, v)));
    }
    if (base.kind === 'num') {
      return simplifyAst(astMul(s, astCall('ln', base), diffAst(exp, v)));
    }
    // f(x)^g(x) -> f^g * (g' * ln(f) + g * f' / f)
    return simplifyAst(astMul(
      s,
      astAdd(
        astMul(diffAst(exp, v), astCall('ln', base)),
        astMul(exp, diffAst(base, v), astPow(base, astNum(-1)))
      )
    ));
  }
  // call chain rule
  const u = s.arg;
  const du = diffAst(u, v);
  if (s.fn === 'sin') return simplifyAst(astMul(astCall('cos', u), du));
  if (s.fn === 'cos') return simplifyAst(astMul(astNum(-1), astCall('sin', u), du));
  if (s.fn === 'tan') return simplifyAst(astMul(astPow(astCall('cos', u), astNum(-2)), du));
  if (s.fn === 'exp') return simplifyAst(astMul(s, du));
  if (s.fn === 'ln') return simplifyAst(astMul(astPow(u, astNum(-1)), du));
  if (s.fn === 'log') return simplifyAst(astMul(astPow(astMul(u, astNum(Math.LN10)), astNum(-1)), du));
  if (s.fn === 'sqrt') return simplifyAst(astMul(astNum(0.5), astPow(s, astNum(-1)), du));
  return simplifyAst(astMul(u, astPow(s, astNum(-1)), du));
}

function extractLinearCoeff(arg: SymAst, v: string): { a: number; b: number } | null {
  const s = expandAst(arg);
  const terms = s.kind === 'add' ? s.args : [s];
  let a = 0;
  let b = 0;
  for (const t of terms) {
    if (t.kind === 'num') { b += t.v; continue; }
    if (t.kind === 'sym') {
      if (t.name !== v) return null;
      a += 1; continue;
    }
    if (t.kind === 'mul' && t.args.length === 2 && t.args[0]?.kind === 'num' && t.args[1]?.kind === 'sym' && t.args[1].name === v) {
      a += t.args[0].v; continue;
    }
    return null;
  }
  return a === 0 ? null : { a, b };
}

export function integrateAst(node: SymAst, v: string): SymAst {
  const s = expandAst(node);
  if (s.kind === 'num') return simplifyAst(astMul(s, astSym(v)));
  if (s.kind === 'sym') {
    return s.name === v ? simplifyAst(astMul(astNum(0.5), astPow(astSym(v), astNum(2)))) : simplifyAst(astMul(s, astSym(v)));
  }
  if (s.kind === 'add') return simplifyAst(astAdd(...s.args.map((t) => integrateAst(t, v))));
  if (s.kind === 'pow' && s.base.kind === 'sym' && s.base.name === v && s.exp.kind === 'num') {
    if (Math.abs(s.exp.v + 1) < 1e-11) return astCall('ln', astCall('abs', astSym(v)));
    const np = s.exp.v + 1;
    return simplifyAst(astMul(astNum(1 / np), astPow(astSym(v), astNum(np))));
  }
  if (s.kind === 'mul') {
    const consts: SymAst[] = [];
    const dep: SymAst[] = [];
    for (const f of s.args) {
      if (!dependsOn(f, v)) consts.push(f);
      else dep.push(f);
    }
    if (!dep.length) return simplifyAst(astMul(...consts, astSym(v)));
    if (dep.length === 1) return simplifyAst(astMul(...consts, integrateAst(dep[0]!, v)));
  }
  if (s.kind === 'call') {
    const lin = extractLinearCoeff(s.arg, v);
    if (lin) {
      if (s.fn === 'sin') return simplifyAst(astMul(astNum(-1 / lin.a), astCall('cos', s.arg)));
      if (s.fn === 'cos') return simplifyAst(astMul(astNum(1 / lin.a), astCall('sin', s.arg)));
      if (s.fn === 'exp') return simplifyAst(astMul(astNum(1 / lin.a), astCall('exp', s.arg)));
    }
  }
  throw new Error('Symbolic antiderivative supports polynomials, 1/x, sin, cos, and exp linear forms');
}

function dependsOn(node: SymAst, v: string): boolean {
  if (node.kind === 'num') return false;
  if (node.kind === 'sym') return node.name === v;
  if (node.kind === 'call') return dependsOn(node.arg, v);
  if (node.kind === 'pow') return dependsOn(node.base, v) || dependsOn(node.exp, v);
  return node.args.some((a) => dependsOn(a, v));
}

export function evalAst(node: SymAst, env: Record<string, number>): number {
  if (node.kind === 'num') return node.v;
  if (node.kind === 'sym') {
    if (node.name === 'pi') return Math.PI;
    if (node.name === 'e') return Math.E;
    if (env[node.name] !== undefined) return env[node.name]!;
    throw new ReferenceError(`Unbound symbol '${node.name}'`);
  }
  if (node.kind === 'add') return node.args.reduce((s, a) => s + evalAst(a, env), 0);
  if (node.kind === 'mul') return node.args.reduce((p, a) => p * evalAst(a, env), 1);
  if (node.kind === 'pow') return Math.pow(evalAst(node.base, env), evalAst(node.exp, env));
  const x = evalAst(node.arg, env);
  switch (node.fn) {
    case 'sin': return Math.sin(x);
    case 'cos': return Math.cos(x);
    case 'tan': return Math.tan(x);
    case 'ln': return Math.log(x);
    case 'log': return Math.log10(x);
    case 'exp': return Math.exp(x);
    case 'sqrt': return Math.sqrt(x);
    case 'abs': return Math.abs(x);
    default: return NaN;
  }
}

// 16-point Gauss-Legendre nodes & weights on [-1, 1]
const GL_NODES: readonly number[] = [
  -0.9894009349916499, -0.9445750230732326, -0.8656312023878318, -0.755404408355003,
  -0.6178762444026438, -0.4580167776572274, -0.2816035507792589, -0.0950125098376374,
  0.0950125098376374, 0.2816035507792589, 0.4580167776572274, 0.6178762444026438,
  0.755404408355003, 0.8656312023878318, 0.9445750230732326, 0.9894009349916499
];
const GL_WEIGHTS: readonly number[] = [
  0.0271524594117541, 0.0622535239386479, 0.0951585116824928, 0.1246289712555339,
  0.1495959888165767, 0.1691565193950025, 0.1826034150449236, 0.1894506104550685,
  0.1894506104550685, 0.1826034150449236, 0.1691565193950025, 0.1495959888165767,
  0.1246289712555339, 0.0951585116824928, 0.0622535239386479, 0.0271524594117541
];

export function definiteIntegrateAst(node: SymAst, v: string, a: number, b: number): number {
  const panels = 8;
  const h = (b - a) / panels;
  let total = 0;
  for (let p = 0; p < panels; p++) {
    const x0 = a + p * h;
    const x1 = x0 + h;
    const mid = 0.5 * (x0 + x1);
    const half = 0.5 * h;
    let seg = 0;
    for (let i = 0; i < 16; i++) {
      seg += GL_WEIGHTS[i]! * evalAst(node, { [v]: mid + half * GL_NODES[i]! });
    }
    total += seg * half;
  }
  return Math.abs(total) < 1e-12 ? 0 : Number(total.toPrecision(11));
}

function extractPolyCoeffs(node: SymAst, v: string): [number, number, number] | null {
  const s = expandAst(node);
  const terms = s.kind === 'add' ? s.args : [s];
  let c0 = 0;
  let c1 = 0;
  let c2 = 0;
  for (const t of terms) {
    if (t.kind === 'num') { c0 += t.v; continue; }
    if (t.kind === 'sym' && t.name === v) { c1 += 1; continue; }
    if (t.kind === 'pow' && t.base.kind === 'sym' && t.base.name === v && t.exp.kind === 'num' && t.exp.v === 2) {
      c2 += 1; continue;
    }
    if (t.kind === 'mul' && t.args.length === 2 && t.args[0]?.kind === 'num') {
      const k = t.args[0].v;
      const rhs = t.args[1]!;
      if (rhs.kind === 'sym' && rhs.name === v) { c1 += k; continue; }
      if (rhs.kind === 'pow' && rhs.base.kind === 'sym' && rhs.base.name === v && rhs.exp.kind === 'num' && rhs.exp.v === 2) {
        c2 += k; continue;
      }
    }
    return null;
  }
  return [c2, c1, c0];
}

export function solveEquation(exprText: string, v: string): number[] {
  const parts = exprText.split('=');
  if (parts.length > 2) throw new SyntaxError('Equation may contain at most one "="');
  const diffExpr = parts.length === 2 ? `(${parts[0]}) - (${parts[1]})` : parts[0]!;
  const ast = simplifyAst(parseSymExpr(diffExpr));

  const poly = extractPolyCoeffs(ast, v);
  if (poly) {
    const [a, b, c] = poly;
    if (Math.abs(a) < 1e-12) {
      if (Math.abs(b) < 1e-12) return [];
      return [Number((-c / b).toPrecision(10))];
    }
    const disc = b * b - 4 * a * c;
    if (disc < -1e-12) return [];
    if (Math.abs(disc) <= 1e-12) return [Number((-b / (2 * a)).toPrecision(10))];
    const sq = Math.sqrt(disc);
    return [(-b - sq) / (2 * a), (-b + sq) / (2 * a)]
      .map((r) => (Math.abs(r) < 1e-12 ? 0 : Number(r.toPrecision(10))))
      .sort((x, y) => x - y);
  }

  // Numerical bracketed bisection + Newton polish on [-100, 100]
  const dAst = diffAst(ast, v);
  const f = (x: number) => {
    try { return evalAst(ast, { [v]: x }); } catch { return NaN; }
  };
  const df = (x: number) => {
    try { return evalAst(dAst, { [v]: x }); } catch { return NaN; }
  };
  const roots: number[] = [];
  const step = 0.25;
  for (let x = -100; x < 100; x += step) {
    const y0 = f(x);
    const y1 = f(x + step);
    if (!Number.isFinite(y0) || !Number.isFinite(y1)) continue;
    if (Math.abs(y0) < 1e-10) { roots.push(x); continue; }
    if (y0 * y1 > 0) continue;
    let lo = x;
    let hi = x + step;
    let r = 0.5 * (lo + hi);
    for (let it = 0; it < 40; it++) {
      const yr = f(r);
      const dyr = df(r);
      const cand = Number.isFinite(dyr) && Math.abs(dyr) > 1e-12 ? r - yr / dyr : NaN;
      if (Number.isFinite(cand) && cand > lo && cand < hi) r = cand;
      else r = 0.5 * (lo + hi);
      const vLo = f(lo);
      const vR = f(r);
      if (Math.abs(vR) < 1e-11) break;
      if (vLo * vR <= 0) hi = r;
      else lo = r;
    }
    const clean = Math.abs(r) < 1e-11 ? 0 : Number(r.toPrecision(9));
    if (!roots.some((prev) => Math.abs(prev - clean) < 1e-5)) roots.push(clean);
  }
  return roots.sort((x, y) => x - y);
}

function fmtCoeffNum(n: number): string {
  const r = Math.abs(n - Math.round(n)) < 1e-10 ? Math.round(n) : Number(n.toPrecision(8));
  return String(r);
}

export function formatAst(node: SymAst): string {
  if (node.kind === 'num') return fmtCoeffNum(node.v);
  if (node.kind === 'sym') return node.name;
  if (node.kind === 'call') return `${node.fn}(${formatAst(node.arg)})`;
  if (node.kind === 'pow') {
    const bStr = node.base.kind === 'add' || node.base.kind === 'mul' ? `(${formatAst(node.base)})` : formatAst(node.base);
    if (node.exp.kind === 'num' && node.exp.v === -1) return `1/${bStr}`;
    const eStr = node.exp.kind === 'add' || node.exp.kind === 'mul' || (node.exp.kind === 'num' && node.exp.v < 0)
      ? `(${formatAst(node.exp)})`
      : formatAst(node.exp);
    return `${bStr}^${eStr}`;
  }
  if (node.kind === 'mul') {
    let leadNeg = false;
    const nums: number[] = [];
    const rest: SymAst[] = [];
    for (const f of node.args) {
      if (f.kind === 'num') nums.push(f.v);
      else rest.push(f);
    }
    const k = nums.reduce((a, b) => a * b, 1);
    if (!rest.length) return fmtCoeffNum(k);
    let coeffStr = '';
    if (Math.abs(k + 1) < 1e-11) leadNeg = true;
    else if (Math.abs(k - 1) > 1e-11) coeffStr = fmtCoeffNum(k);
    const parts = rest.map((r) => (r.kind === 'add' ? `(${formatAst(r)})` : formatAst(r)));
    const body = (coeffStr ? [coeffStr, ...parts] : parts).join(coeffStr && /^[A-Za-z(]/.test(parts[0] ?? '') ? '' : '*');
    return leadNeg ? `-${body}` : body;
  }
  // add
  const out: string[] = [];
  node.args.forEach((t, idx) => {
    const raw = formatAst(t);
    if (idx === 0) out.push(raw);
    else if (raw.startsWith('-')) out.push(`- ${raw.slice(1)}`);
    else out.push(`+ ${raw}`);
  });
  return out.join(' ');
}

function splitTopLevelCommas(s: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '(' || c === '[') depth++;
    else if (c === ')' || c === ']') depth--;
    else if (c === ',' && depth === 0) {
      out.push(s.slice(start, i).trim());
      start = i + 1;
    }
  }
  out.push(s.slice(start).trim());
  return out.filter(Boolean);
}

export function tryEvaluateSymbolic(raw: string): CasEvalResult | null {
  const m = raw.trim().match(/^(diff|integrate|expand|simplify|solve)\s*\(([\s\S]+)\)$/i);
  if (!m) return null;
  const cmd = (m[1] ?? '').toLowerCase();
  const args = splitTopLevelCommas(m[2] ?? '');
  try {
    if (cmd === 'expand' || cmd === 'simplify') {
      const ast = parseSymExpr(args[0] ?? '');
      const out = cmd === 'expand' ? expandAst(ast) : simplifyAst(ast);
      return { ok: true, kind: 'symbolic', formatted: formatAst(out) };
    }
    if (cmd === 'diff') {
      const ast = parseSymExpr(args[0] ?? '');
      const v = (args[1] ?? 'x').trim();
      const out = diffAst(ast, v);
      return { ok: true, kind: 'symbolic', formatted: formatAst(out) };
    }
    if (cmd === 'integrate') {
      const ast = parseSymExpr(args[0] ?? '');
      const v = (args[1] ?? 'x').trim();
      if (args.length >= 4) {
        const a = evalAst(parseSymExpr(args[2] ?? '0'), {});
        const b = evalAst(parseSymExpr(args[3] ?? '0'), {});
        const val = definiteIntegrateAst(ast, v, a, b);
        return { ok: true, kind: 'symbolic', value: val, numeric: val, formatted: String(val) };
      }
      const anti = integrateAst(ast, v);
      return { ok: true, kind: 'symbolic', formatted: `${formatAst(anti)} + C` };
    }
    if (cmd === 'solve') {
      const v = (args[1] ?? 'x').trim();
      const roots = solveEquation(args[0] ?? '', v);
      if (!roots.length) return { ok: true, kind: 'symbolic', formatted: 'No real solutions' };
      return { ok: true, kind: 'symbolic', formatted: `${v} = ${roots.join(', ')}` };
    }
  } catch (err) {
    return {
      ok: false,
      kind: 'error',
      errorCode: 'SYMBOLIC_ERROR',
      formatted: err instanceof Error ? err.message : 'Symbolic error'
    };
  }
  return null;
}
