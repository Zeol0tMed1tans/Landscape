/* Landscape — scientific math engine (fx-999 class)
 *
 * A real tokenizer + recursive-descent parser + evaluator, not eval().
 * Supports: full operator precedence, implicit multiplication, postfix ! / % / ² / ³ / ⁻¹,
 * functions, constants, variables (A–F, M, Ans, x), numeric Σ and ∫, base-N conversion,
 * continued-fraction S⇔D, surd detection, and exact quadratic/cubic/simultaneous solvers.
 */
const global = globalThis;
  var SC = {};

  SC.angleMode = 'DEG';   // DEG | RAD | GRA

  /* ------------------------------------------------------------------ */
  /* Numbers & helpers                                                   */
  /* ------------------------------------------------------------------ */
  function toRad(x) {
    if (SC.angleMode === 'RAD') return x;
    if (SC.angleMode === 'GRA') return x * Math.PI / 200;
    return x * Math.PI / 180;
  }
  function fromRad(x) {
    if (SC.angleMode === 'RAD') return x;
    if (SC.angleMode === 'GRA') return x * 200 / Math.PI;
    return x * 180 / Math.PI;
  }

  SC.toRad = toRad;
  SC.fromRad = fromRad;

  var EPS = 1e-12;

  function isZero(x) { return Math.abs(x) < 1e-12; }

  /* Lanczos gamma — lets us define factorial for non-integers too. */
  var G = [676.5203681218851, -1259.1392167224028, 771.32342877765313,
    -176.61502916214059, 12.507343278686905, -0.13857109526572012,
    9.9843695780195716e-6, 1.5056327351493116e-7];

  function gamma(z) {
    if (z < 0.5) return Math.PI / (Math.sin(Math.PI * z) * gamma(1 - z));
    z -= 1;
    var x = 0.99999999999980993;
    for (var i = 0; i < G.length; i++) x += G[i] / (z + i + 1);
    var t = z + G.length - 0.5;
    return Math.sqrt(2 * Math.PI) * Math.pow(t, z + 0.5) * Math.exp(-t) * x;
  }

  function factorial(n) {
    if (n < 0 && Math.abs(n - Math.round(n)) < 1e-9) throw new Error('Math ERROR');
    if (Math.abs(n - Math.round(n)) < 1e-9) {
      n = Math.round(n);
      if (n > 170) return Infinity;
      var r = 1;
      for (var i = 2; i <= n; i++) r *= i;
      return r;
    }
    return gamma(n + 1);
  }

  function nCr(n, r) {
    if (r < 0 || n < 0) throw new Error('Math ERROR');
    if (Math.abs(n - Math.round(n)) < 1e-9 && Math.abs(r - Math.round(r)) < 1e-9) {
      n = Math.round(n); r = Math.round(r);
      if (r > n) return 0;
      r = Math.min(r, n - r);
      var res = 1;
      /* Stop once the product overflows: nCr(1e12, 5e11) used to keep looping
         on the main thread long after the answer was already Infinity. */
      for (var i = 1; i <= r; i++) {
        res = res * (n - r + i) / i;
        if (!isFinite(res)) throw new Error('Math ERROR');
      }
      return Math.round(res);
    }
    return gamma(n + 1) / (gamma(r + 1) * gamma(n - r + 1));
  }

  function nPr(n, r) {
    if (r < 0 || r > n) throw new Error('Math ERROR');
    return nCr(n, r) * factorial(r);
  }

  function gcd(a, b) {
    a = Math.abs(Math.round(a)); b = Math.abs(Math.round(b));
    while (b) { var t = b; b = a % b; a = t; }
    return a;
  }

  function lcm(a, b) {
    if (!a || !b) return 0;
    return Math.abs(Math.round(a) * Math.round(b)) / gcd(a, b);
  }

  SC.gcd = gcd; SC.lcm = lcm; SC.factorial = factorial; SC.nCr = nCr; SC.nPr = nPr; SC.gamma = gamma;

  /* ------------------------------------------------------------------ */
  /* Exact-ish forms                                                     */
  /* ------------------------------------------------------------------ */
  /* Continued-fraction best rational approximation.
     Keeps the last convergent that still fits inside maxDen, so a long decimal
     such as 0.3333333333 correctly comes back as 1/3 instead of null. */
  SC.toFraction = function (x, maxDen) {
    maxDen = maxDen || 100000;
    if (!isFinite(x)) return null;
    var sign = x < 0 ? -1 : 1;
    var ax = Math.abs(x);

    var h1 = 1, h0 = 0, k1 = 0, k0 = 1, b = ax;
    var bestN = null, bestD = 0;
    for (var guard = 0; guard < 64; guard++) {
      var a = Math.floor(b);
      var h2 = a * h1 + h0;
      var k2 = a * k1 + k0;
      if (k2 > maxDen) break;                 // finer than we are allowed to go
      bestN = h2; bestD = k2;
      if (k2 > 0 && Math.abs(ax - h2 / k2) <= 1e-13) break;   // exact hit
      var rem = b - a;
      if (rem <= 0) break;
      h0 = h1; h1 = h2; k0 = k1; k1 = k2;
      b = 1 / rem;
    }
    if (bestN === null || bestD <= 0) return null;
    /* Only claim a fraction if it really does represent the value. A 1e-9
       tolerance let a convergent through for almost any irrational
       (pi -> 312689/99532), so require agreement to ~12 significant digits. */
    var err = Math.abs(ax - bestN / bestD);
    if (err > 1e-12 * Math.max(1, ax)) return null;
    return { n: sign * bestN, d: bestD };
  };

  /* Detect a√b and π multiples. */
  SC.surdForm = function (x) {
    if (!isFinite(x) || x === 0) return null;
    var pi = SC.toFraction(x / Math.PI, 1000);
    if (pi && Math.abs(pi.n / pi.d * Math.PI - x) < 1e-9 && pi.d <= 12 && Math.abs(pi.n) <= 12) {
      return { kind: 'pi', n: pi.n, d: pi.d };
    }
    var f = SC.toFraction(x * x, 100000);
    if (f && f.n > 0 && f.d === 1) {
      var n = f.n;
      var outside = 1, inside = n;
      for (var i = 2; i * i <= inside; i++) {
        while (inside % (i * i) === 0) { inside /= i * i; outside *= i; }
      }
      if (inside > 1 && outside <= 1000 && inside <= 10000) {
        return { kind: 'sqrt', a: outside, b: inside, neg: x < 0 };
      }
    }
    return null;
  };

  SC.surdString = function (s) {
    if (!s) return null;
    if (s.kind === 'pi') {
      var coef = s.n === 1 ? '' : s.n === -1 ? '-' : s.n;
      if (s.d === 1) return coef + '\u03C0';
      return coef + '\u03C0/' + s.d;
    }
    if (s.kind === 'sqrt') {
      var a = s.a === 1 ? '' : s.a;
      return (s.neg ? '-' : '') + a + '\u221A' + s.b;
    }
    return null;
  };

  SC.fractionString = function (f) {
    if (!f) return null;
    if (f.d === 1) return String(f.n);
    return f.n + '/' + f.d;
  };

  /* ------------------------------------------------------------------ */
  /* Tokenizer                                                           */
  /* ------------------------------------------------------------------ */
  var FUNCS = {
    sin: 1, cos: 1, tan: 1, asin: 1, acos: 1, atan: 1,
    sinh: 1, cosh: 1, tanh: 1, asinh: 1, acosh: 1, atanh: 1,
    log: 1, ln: 1, log2: 1, lg: 1,
    sqrt: 1, cbrt: 1, abs: 1, sign: 1, int: 1, intg: 1, rnd: 1, round: 1, floor: 1, ceil: 1,
    exp: 1, pow: 1, ncr: 1, npr: 1, gcd: 1, lcm: 1, mod: 1, max: 1, min: 1, ranint: 1,
    sum: 1, prod: 1, integ: 1, dms: 1, deg: 1, rad: 1, arg: 1, conj: 1, re: 1, im: 1,
    not: 1, neg: 1, rec: 1, fact: 1
  };

  var CONSTS = { pi: Math.PI, '\u03C0': Math.PI, e: Math.E, ans: 0 };

  var SYN = { '\u00D7': '*', '\u22C5': '*', '\u00F7': '/', '\u2212': '-', '\u2013': '-', '\u2014': '-' };

  /* Split a run of letters into known names (functions, constants, Ans) and
   * single-letter variables, longest match first, so Ans2, AnsM, Msin(30),
   * xsin(x) and sinx read as implicit products, as on a Casio. */
  function nameToken(lw, word) {
    if (FUNCS[lw]) return { t: 'func', v: lw };
    if (CONSTS[lw] !== undefined) return { t: 'const', v: lw };
    return { t: 'var', v: word };
  }

  function splitWord(word, out) {
    var lw = word.toLowerCase();
    var p = 0;
    while (p < word.length) {
      var take = 1;
      for (var len = word.length - p; len > 1; len--) {
        var part = lw.substr(p, len);
        if (FUNCS[part] || CONSTS[part] !== undefined) { take = len; break; }
      }
      out.push(nameToken(lw.substr(p, take), word.substr(p, take)));
      p += take;
    }
  }

  function tokenize(src) {
    var s = String(src);
    var out = [];
    var i = 0;
    while (i < s.length) {
      var c = s[i];
      if (c === ' ' || c === '\t' || c === ',' && false) { i++; continue; }
      if (c === ' ' || c === '\t') { i++; continue; }

      if (SYN[c]) { out.push({ t: 'op', v: SYN[c] }); i++; continue; }

      if (/[0-9.]/.test(c)) {
        var j = i, seenDot = false;
        while (j < s.length && /[0-9.]/.test(s[j])) {
          if (s[j] === '.') { if (seenDot) throw new Error('Syntax ERROR'); seenDot = true; }
          j++;
        }
        if (j - i === 1 && c === '.') throw new Error('Syntax ERROR');
        // exponent notation 1.2E3 / 1E-13: capital E only (Casio display style).
        // Lower-case e is always Euler's number: 2e3 (keys 2, SHIFT e, 3) = 2*e*3.
        if (s[j] === 'E' && (/[0-9]/.test(s[j + 1] || '') ||
            ((s[j + 1] === '+' || s[j + 1] === '-') && /[0-9]/.test(s[j + 2] || '')))) {
          j++;
          if (s[j] === '+' || s[j] === '-') j++;
          while (j < s.length && /[0-9]/.test(s[j])) j++;
        }
        out.push({ t: 'num', v: parseFloat(s.slice(i, j)) });
        i = j; continue;
      }

      if (/[A-Za-z_]/.test(c)) {
        var k = i;
        while (k < s.length && /[A-Za-z_]/.test(s[k])) k++;
        // log2( is the only name that contains a digit
        if (s.slice(i, k).toLowerCase() === 'log' && s[k] === '2' && s[k + 1] === '(') k++;
        splitWord(s.slice(i, k), out);
        i = k; continue;
      }

      if (c === '\u221A') { out.push({ t: 'func', v: 'sqrt' }); i++; continue; }
      if (c === '\u221B') { out.push({ t: 'func', v: 'cbrt' }); i++; continue; }
      if (c === '\u03C0') { out.push({ t: 'const', v: 'pi' }); i++; continue; }
      if (c === '\u03A3') { out.push({ t: 'func', v: 'sum' }); i++; continue; }
      if (c === '\u03A0') { out.push({ t: 'func', v: 'prod' }); i++; continue; }
      if (c === '\u222B') { out.push({ t: 'func', v: 'integ' }); i++; continue; }

      if (c === '(' || c === ')' || c === ',') { out.push({ t: c }); i++; continue; }
      if (c === '+' || c === '-' || c === '*' || c === '/' || c === '^') { out.push({ t: 'op', v: c }); i++; continue; }
      if (c === '!') { out.push({ t: 'post', v: '!' }); i++; continue; }
      if (c === '%') { out.push({ t: 'post', v: '%' }); i++; continue; }
      if (c === '\u00B2') { out.push({ t: 'post', v: 'sq' }); i++; continue; }
      if (c === '\u00B3') { out.push({ t: 'post', v: 'cube' }); i++; continue; }
      if (c === '\u207B' && s[i + 1] === '\u00B9') { out.push({ t: 'post', v: 'inv' }); i += 2; continue; }

      throw new Error('Syntax ERROR');
    }
    return out;
  }

  /* ------------------------------------------------------------------ */
  /* Parser -> AST                                                       */
  /* ------------------------------------------------------------------ */
  function Parser(tokens) { this.tk = tokens; this.p = 0; }
  Parser.prototype.peek = function () { return this.tk[this.p]; };
  Parser.prototype.next = function () { return this.tk[this.p++]; };
  Parser.prototype.expect = function (t) {
    var x = this.next();
    if (!x || x.t !== t) throw new Error('Syntax ERROR');
    return x;
  };

  function startsPrimary(tk) {
    if (!tk) return false;
    return tk.t === 'num' || tk.t === 'const' || tk.t === 'var' || tk.t === 'func' || tk.t === '(';
  }

  Parser.prototype.parse = function () {
    var e = this.expr();
    if (this.p < this.tk.length) throw new Error('Syntax ERROR');
    return e;
  };

  Parser.prototype.expr = function () {
    var left = this.term();
    for (;;) {
      var tk = this.peek();
      if (tk && tk.t === 'op' && (tk.v === '+' || tk.v === '-')) {
        this.next();
        left = { k: 'bin', op: tk.v, l: left, r: this.term() };
      } else break;
    }
    return left;
  };

  Parser.prototype.term = function () {
    var left = this.implicitTerm();
    for (;;) {
      var tk = this.peek();
      if (tk && tk.t === 'op' && (tk.v === '*' || tk.v === '/')) {
        this.next();
        left = { k: 'bin', op: tk.v, l: left, r: this.implicitTerm() };
      } else break;
    }
    return left;
  };

  /* Implicit multiplication (2π, 3(4+5), 2sin(30)) binds tighter than × and ÷,
   * as on the Casio fx-991: 1/2π = 1/(2π), 6/2(1+2) = 1. */
  Parser.prototype.implicitTerm = function () {
    var left = this.unary();
    while (startsPrimary(this.peek())) {
      left = { k: 'bin', op: '*', l: left, r: this.unary(), implicit: true };
    }
    return left;
  };

  Parser.prototype.unary = function () {
    var tk = this.peek();
    if (tk && tk.t === 'op' && (tk.v === '-' || tk.v === '+')) {
      this.next();
      var operand = this.unary();
      return tk.v === '-' ? { k: 'neg', a: operand } : operand;
    }
    return this.power();
  };

  Parser.prototype.power = function () {
    var base = this.postfix();
    var tk = this.peek();
    if (tk && tk.t === 'op' && tk.v === '^') {
      this.next();
      return { k: 'bin', op: '^', l: base, r: this.unary() }; // right assoc
    }
    return base;
  };

  Parser.prototype.postfix = function () {
    var node = this.primary();
    for (;;) {
      var tk = this.peek();
      if (tk && tk.t === 'post') {
        this.next();
        node = { k: 'post', op: tk.v, a: node };
      } else break;
    }
    return node;
  };

  Parser.prototype.args = function () {
    this.expect('(');
    var list = [];
    if (this.peek() && this.peek().t === ')') { this.next(); return list; }
    for (;;) {
      list.push(this.expr());
      var tk = this.peek();
      if (tk && tk.t === ',') { this.next(); continue; }
      break;
    }
    this.expect(')');
    return list;
  };

  Parser.prototype.primary = function () {
    var tk = this.next();
    if (!tk) throw new Error('Syntax ERROR');
    if (tk.t === 'num') return { k: 'num', v: tk.v };
    if (tk.t === 'const') return { k: 'const', v: tk.v };
    if (tk.t === 'var') return { k: 'var', v: tk.v };
    if (tk.t === '(') {
      var e = this.expr();
      this.expect(')');
      return e;
    }
    if (tk.t === 'func') {
      if (!(this.peek() && this.peek().t === '(')) {
        // √4, sinx, ln2: a function name without "(" applies to the next operand
        return { k: 'call', name: tk.v, args: [this.unary()] };
      }
      var a = this.args();
      return { k: 'call', name: tk.v, args: a };
    }
    throw new Error('Syntax ERROR');
  };

  /* ------------------------------------------------------------------ */
  /* Evaluator                                                           */
  /* ------------------------------------------------------------------ */
  /* A sum/difference that cancels to within rounding noise of its operands
   * (0.1*3-0.3 = 5.55e-17) is 0, as on a decimal calculator. */
  function cancel(v, l, r) {
    return Math.abs(v) < 1e-14 * Math.max(Math.abs(l), Math.abs(r)) ? 0 : v;
  }

  /* Exact values at multiples of a quarter turn: sin(180°) = 0, not 1.2e-16.
   * Returns the number of quarter turns (0..3) or -1 if x is not on one. */
  function quarterTurn(x) {
    var q = SC.angleMode === 'RAD' ? x / (Math.PI / 2) : SC.angleMode === 'GRA' ? x / 100 : x / 90;
    var n = Math.round(q);
    if (n === 0 || Math.abs(q - n) > 1e-14 * Math.max(1, Math.abs(q))) return -1;
    return ((n % 4) + 4) % 4;
  }

  function evalNode(node, vars) {
    switch (node.k) {
      case 'num': return node.v;
      case 'const':
        if (node.v === 'ans') return vars.Ans || 0;
        return CONSTS[node.v];
      case 'var': {
        var name = node.v;
        if (vars && vars[name] !== undefined) return vars[name];
        var lower = name.toLowerCase();
        if (vars && vars[lower] !== undefined) return vars[lower];
        if (CONSTS[lower] !== undefined) return CONSTS[lower];
        if (name === 'M') return vars.M || 0;
        if (name === 'Ans') return vars.Ans || 0;
        throw new Error('Variable ' + name + ' is undefined');
      }
      case 'neg': return -evalNode(node.a, vars);
      case 'bin': {
        var l = evalNode(node.l, vars), r = evalNode(node.r, vars);
        switch (node.op) {
          case '+': return cancel(l + r, l, r);
          case '-': return cancel(l - r, l, r);
          case '*': return l * r;
          case '/':
            if (r === 0) throw new Error('Math ERROR');
            return l / r;
          case '^': return Math.pow(l, r);
        }
        throw new Error('Syntax ERROR');
      }
      case 'post': {
        var a = evalNode(node.a, vars);
        switch (node.op) {
          case '!': return factorial(a);
          case '%': return a / 100;
          case 'sq': return a * a;
          case 'cube': return a * a * a;
          case 'inv': if (a === 0) throw new Error('Math ERROR'); return 1 / a;
        }
        throw new Error('Syntax ERROR');
      }
      case 'call': return callFunc(node.name, node.args, vars);
    }
    throw new Error('Syntax ERROR');
  }

  function callFunc(name, argNodes, vars) {
    function need(n) {
      if (argNodes.length < n) throw new Error('Syntax ERROR');
    }

    /* Σ / Π / ∫ bind a free variable, so their bodies must NOT be evaluated
     * eagerly — the loop supplies `x` on each pass. */
    if (name === 'sum' || name === 'prod') {
      if (argNodes.length < 3) throw new Error('Syntax ERROR');
      var body = argNodes[0];
      var start = evalNode(argNodes[1], vars);
      var end = evalNode(argNodes[2], vars);
      if (!isFinite(start) || !isFinite(end)) throw new Error('Math ERROR');
      if (end - start > 200000) throw new Error('Range ERROR');
      var acc = name === 'sum' ? 0 : 1;
      var scope = Object.assign({}, vars);
      for (var i = Math.round(start); i <= Math.round(end); i++) {
        scope.x = i; scope.X = i;
        var v = evalNode(body, scope);
        acc = name === 'sum' ? acc + v : acc * v;
      }
      return acc;
    }

    if (name === 'integ') {
      if (argNodes.length < 3) throw new Error('Syntax ERROR');
      var f = argNodes[0];
      var lo = evalNode(argNodes[1], vars);
      var hi = evalNode(argNodes[2], vars);
      var scope2 = Object.assign({}, vars);
      function fx(t) { scope2.x = t; scope2.X = t; return evalNode(f, scope2); }
      return integrate(fx, lo, hi);
    }

    var a = argNodes.map(function (n) { return evalNode(n, vars); });

    switch (name) {
      case 'sin': need(1); var qs = quarterTurn(a[0]); if (qs >= 0) return [0, 1, 0, -1][qs]; return Math.sin(toRad(a[0]));
      case 'cos': need(1); var qc = quarterTurn(a[0]); if (qc >= 0) return [1, 0, -1, 0][qc]; return Math.cos(toRad(a[0]));
      case 'tan': {
        need(1);
        var qt = quarterTurn(a[0]);
        if (qt === 1 || qt === 3) throw new Error('Math ERROR');
        if (qt >= 0) return 0;
        var t = Math.tan(toRad(a[0]));
        if (Math.abs(t) > 1e15) throw new Error('Math ERROR');
        return t;
      }
      case 'asin': need(1); if (a[0] < -1 || a[0] > 1) throw new Error('Math ERROR'); return fromRad(Math.asin(a[0]));
      case 'acos': need(1); if (a[0] < -1 || a[0] > 1) throw new Error('Math ERROR'); return fromRad(Math.acos(a[0]));
      case 'atan': need(1); return fromRad(Math.atan(a[0]));
      case 'sinh': need(1); return Math.sinh(a[0]);
      case 'cosh': need(1); return Math.cosh(a[0]);
      case 'tanh': need(1); return Math.tanh(a[0]);
      case 'asinh': need(1); return Math.asinh(a[0]);
      case 'acosh': need(1); return Math.acosh(a[0]);
      case 'atanh': need(1); return Math.atanh(a[0]);
      case 'log': case 'lg':
        need(1);
        if (a.length >= 2) {
          // Casio convention: log(a, b) = log base a of b
          if (a[0] <= 0 || a[0] === 1 || a[1] <= 0) throw new Error('Math ERROR');
          return Math.log(a[1]) / Math.log(a[0]);
        }
        if (a[0] <= 0) throw new Error('Math ERROR');
        return Math.log10(a[0]);
      case 'ln': need(1); if (a[0] <= 0) throw new Error('Math ERROR'); return Math.log(a[0]);
      case 'log2': need(1); return Math.log2(a[0]);
      case 'sqrt': need(1); if (a[0] < 0) throw new Error('Math ERROR'); return Math.sqrt(a[0]);
      case 'cbrt': need(1); return Math.cbrt(a[0]);
      case 'abs': need(1); return Math.abs(a[0]);
      case 'sign': need(1); return Math.sign(a[0]);
      case 'int': case 'intg': need(1); return Math.trunc(a[0]);
      case 'rnd': need(1); return Math.round(a[0] * 1e9) / 1e9;
      case 'round': need(1); return a.length >= 2 ? Math.round(a[0] * Math.pow(10, a[1])) / Math.pow(10, a[1]) : Math.round(a[0]);
      case 'floor': need(1); return Math.floor(a[0]);
      case 'ceil': need(1); return Math.ceil(a[0]);
      case 'exp': need(1); return Math.exp(a[0]);
      case 'pow': need(2); return Math.pow(a[0], a[1]);
      case 'rec': need(1); return 1 / a[0];
      case 'fact': need(1); return factorial(a[0]);
      case 'ncr': need(2); return nCr(a[0], a[1]);
      case 'npr': need(2); return nPr(a[0], a[1]);
      case 'gcd': need(2); return gcd(a[0], a[1]);
      case 'lcm': need(2); return lcm(a[0], a[1]);
      case 'mod': need(2); return a[0] % a[1];
      case 'max': return Math.max.apply(null, a);
      case 'min': return Math.min.apply(null, a);
      case 'ranint': {
        need(2);
        var rLo = Math.min(a[0], a[1]), rHi = Math.max(a[0], a[1]);
        var ia = Math.ceil(rLo), ib = Math.floor(rHi);
        if (!isFinite(ia) || !isFinite(ib) || ib < ia) throw new Error('Math ERROR');
        return Math.floor(ia + Math.random() * (ib - ia + 1));
      }
      case 'dms': {
        // dms(degrees, minutes, seconds) -> decimal degrees (Casio °'" entry)
        need(1);
        var dd = a[0], mm = a[1] || 0, ss = a[2] || 0;
        var neg = dd < 0 || (dd === 0 && (mm < 0 || ss < 0));
        var dec = Math.abs(dd) + Math.abs(mm) / 60 + Math.abs(ss) / 3600;
        return neg ? -dec : dec;
      }
      case 'deg': need(1); return a[0] * 180 / Math.PI;
      case 'rad': need(1); return a[0] * Math.PI / 180;
      case 'neg': need(1); return -a[0];
      case 'not': need(1); return ~Math.trunc(a[0]);
      case 'arg': {
        need(1);
        // arg(re, im): angle of re + im·i
        return fromRad(Math.atan2(a.length > 1 ? a[1] : 0, a[0]));
      }
      case 'conj': case 're': return a[0];
      case 'im': return 0;
    }
    throw new Error('Syntax ERROR');
  }

  function simpson(f, a, b) {
    var n = 200;
    if (b === a) return 0;
    var h = (b - a) / n;
    var s = f(a) + f(b);
    for (var i = 1; i < n; i++) s += f(a + i * h) * (i % 2 ? 4 : 2);
    var r1 = s * h / 3;
    // second pass with finer grid, average for stability
    n = 400; h = (b - a) / n; s = f(a) + f(b);
    for (var j = 1; j < n; j++) s += f(a + j * h) * (j % 2 ? 4 : 2);
    var r2 = s * h / 3;
    return (Math.abs(r2 - r1) < 1e-8 * Math.max(1, Math.abs(r2))) ? r2 : (4 * r2 - r1) / 3;
  }

  SC.simpson = simpson;

  /* Adaptive Gauss–Kronrod (7/15-point) quadrature. The nodes are interior,
   * so the endpoints are never evaluated and ∫(1/√x, 0, 1) works; panels
   * whose Gauss and Kronrod estimates disagree are halved, which localises
   * kinks, jumps and endpoint singularities. An integral that does not
   * settle (∫(1/x, 0, 1) diverges) is reported as Math ERROR. */
  var GK_X = [0.991455371120812639, 0.949107912342758525, 0.864864423359769073, 0.741531185599394440,
    0.586087235467691130, 0.405845151377397167, 0.207784955007898468, 0];
  var GK_WK = [0.022935322010529225, 0.063092092629978553, 0.104790010322250184, 0.140653259715525919,
    0.169004726639267903, 0.190350578064785410, 0.204432940075298892, 0.209482141084727828];
  var GK_WG = [0.129484966168869693, 0.279705391489276668, 0.381830050505118945, 0.417959183673469388];

  function gk15(f, a, b) {
    var c = (a + b) / 2, r = (b - a) / 2;
    var fc = f(c), k = fc * GK_WK[7], g = fc * GK_WG[3], abs = Math.abs(fc) * GK_WK[7];
    for (var i = 0; i < 7; i++) {
      var dx = r * GK_X[i], f1 = f(c - dx), f2 = f(c + dx);
      k += (f1 + f2) * GK_WK[i];
      abs += (Math.abs(f1) + Math.abs(f2)) * GK_WK[i];
      if (i % 2 === 1) g += (f1 + f2) * GK_WG[(i - 1) / 2];
    }
    return { v: k * r, err: Math.abs((k - g) * r), abs: abs * Math.abs(r) };
  }

  function integrate(f, a, b) {
    if (a === b) return 0;
    if (b < a) return -integrate(f, b, a);
    var whole = gk15(f, a, b);
    var scale = Math.max(Math.abs(whole.v), whole.abs);
    var total = 0, panels = 0, unsettled = 0;
    function panel(lo, hi, q, depth) {
      panels++;
      if (q.err <= 1e-12 * scale || depth >= 100 || panels > 4000) {
        total += q.v;
        if (q.err > 1e-8 * scale) unsettled += q.err;
        return;
      }
      var mid = (lo + hi) / 2;
      if (!(mid > lo && mid < hi)) { total += q.v; unsettled += q.err > 1e-8 * scale ? q.err : 0; return; }
      panel(lo, mid, gk15(f, lo, mid), depth + 1);
      panel(mid, hi, gk15(f, mid, hi), depth + 1);
    }
    panel(a, b, whole, 0);
    if (!isFinite(total) || unsettled > 1e-8 * Math.max(scale, Math.abs(total))) throw new Error('Math ERROR');
    // below the accuracy of the rule (e.g. ∫ sin over whole periods): 0
    return Math.abs(total) < 1e-11 * scale ? 0 : total;
  }
  SC.integrate = integrate;

  /* ------------------------------------------------------------------ */
  /* Public evaluate                                                     */
  /* ------------------------------------------------------------------ */
  SC.compile = function (src) {
    var tokens = tokenize(src);
    var ast = new Parser(tokens).parse();
    return ast;
  };

  SC.evaluate = function (src, vars) {
    var ast = typeof src === 'string' ? SC.compile(src) : src;
    var v = evalNode(ast, vars || {});
    if (typeof v === 'number' && !isFinite(v)) throw new Error('Math ERROR');
    return v;
  };

  SC.tryEvaluate = function (src, vars) {
    try { return { ok: true, value: SC.evaluate(src, vars) }; }
    catch (e) { return { ok: false, error: e.message || 'Error' }; }
  };

  /* ------------------------------------------------------------------ */
  /* Formatting                                                          */
  /* ------------------------------------------------------------------ */
  SC.format = function (x, opts) {
    opts = opts || {};
    if (x === null || x === undefined || isNaN(x)) return 'Math ERROR';
    if (!isFinite(x)) return x > 0 ? '\u221E' : '-\u221E';
    if (x === 0) x = 0;
    var a = Math.abs(x);
    function sci(v) {
      var s = v.toExponential(9).replace(/\.?0+e/, 'e');
      return s.replace('e+', '\u00D710^').replace('e-', '\u00D710^-');
    }
    if (a !== 0 && (a >= 1e10 || a < 1e-9)) return sci(x);
    if (opts.dp !== undefined && opts.dp !== null && opts.dp !== '') {
      var dp = Math.max(0, Math.min(9, Number(opts.dp)));
      if (a !== 0 && a < Math.pow(10, -Math.min(6, dp)) * 0.5) return sci(x);
      var fx = x.toFixed(dp);
      return fx === ('-' + (0).toFixed(dp)) ? (0).toFixed(dp) : fx;
    }
    var r = Math.round(x * 1e9) / 1e9;
    if (r === 0) r = 0;
    var str = String(r);
    if (str.indexOf('e') >= 0) str = sci(x);
    return str;
  };

  /* ------------------------------------------------------------------ */
  /* Equation solvers                                                    */
  /* ------------------------------------------------------------------ */
  function nz(v) { return v === 0 ? 0 : v; }

  SC.solveQuadratic = function (a, b, c) {
    if (isZero(a)) {
      if (isZero(b)) return { type: 'none', roots: [], disc: null };
      return { type: 'linear', roots: [nz(-c / b)], disc: null };
    }
    var d = b * b - 4 * a * c;
    // double root when d is within rounding noise of b² and 4ac (relative, not absolute)
    var dTol = 2e-15 * Math.max(b * b, Math.abs(4 * a * c));
    if (d > dTol) {
      var s = Math.sqrt(d);
      // numerically stable form: no cancellation between -b and √d
      var qq = -(b + (b < 0 ? -s : s)) / 2;
      var r1 = nz(qq / a), r2 = nz(c / qq);
      return { type: 'two', roots: [Math.max(r1, r2), Math.min(r1, r2)], disc: d, vertex: { x: nz(-b / (2 * a)), y: nz(c - b * b / (4 * a)) } };
    }
    if (Math.abs(d) <= dTol) return { type: 'double', roots: [nz(-b / (2 * a))], disc: 0, vertex: { x: nz(-b / (2 * a)), y: 0 } };
    var re = nz(-b / (2 * a)), im = Math.abs(Math.sqrt(-d) / (2 * a));
    return { type: 'complex', roots: [], complex: [{ re: re, im: im }, { re: re, im: -im }], disc: d };
  };

  SC.solveCubic = function (a, b, c, d) {
    if (isZero(a)) {
      var q = SC.solveQuadratic(b, c, d);
      return { roots: q.roots, complex: q.complex || [], type: q.type };
    }
    b /= a; c /= a; d /= a;
    var p = c - b * b / 3;
    var q2 = 2 * b * b * b / 27 - b * c / 3 + d;
    var disc = q2 * q2 / 4 + p * p * p / 27;
    var roots = [], complex = [];
    /* Tolerances are relative to the size of the coefficients / of the terms
     * that cancel, so a double root is not reported as a complex pair and a
     * triple root is one root (distinct roots only, as on a Casio). */
    var S = Math.max(Math.abs(b), Math.sqrt(Math.abs(c)), Math.cbrt(Math.abs(d)));
    var discTol = 1e-12 * Math.max(q2 * q2 / 4, Math.abs(p * p * p) / 27);
    function polish(x) {
      for (var it = 0; it < 3; it++) {
        var fx = ((x + b) * x + c) * x + d, dfx = (3 * x + 2 * b) * x + c;
        if (!dfx) break;
        var nx = x - fx / dfx;
        if (!isFinite(nx) || Math.abs(nx - x) > 1e-6 * Math.max(1, S)) break;
        x = nx;
      }
      return x;
    }
    if (Math.abs(p) <= 1e-12 * S * S && Math.abs(q2) <= 1e-12 * S * S * S) {
      roots = [-b / 3];
    } else if (disc > discTol) {
      var s = Math.sqrt(disc);
      var u = Math.cbrt(-q2 / 2 + s), v = Math.cbrt(-q2 / 2 - s);
      roots = [polish(u + v - b / 3)];
      var re = -(u + v) / 2 - b / 3;
      var im = Math.abs(u - v) * Math.sqrt(3) / 2;
      if (im > 1e-12 * Math.max(1, S)) complex = [{ re: re, im: im }, { re: re, im: -im }];
      else roots.push(re);
    } else if (Math.abs(disc) <= discTol) {
      var u2 = Math.cbrt(-q2 / 2);
      roots = [2 * u2 - b / 3, -u2 - b / 3];
    } else {
      var r = Math.sqrt(-p * p * p / 27);
      var phi = Math.acos(Math.max(-1, Math.min(1, -q2 / (2 * r))));
      var m = 2 * Math.sqrt(-p / 3);
      roots = [polish(m * Math.cos(phi / 3) - b / 3),
        polish(m * Math.cos((phi + 2 * Math.PI) / 3) - b / 3),
        polish(m * Math.cos((phi + 4 * Math.PI) / 3) - b / 3)];
    }
    return {
      roots: roots.map(nz).sort(function (x, y) { return y - x; }),
      complex: complex.map(function (c2) { return { re: nz(c2.re), im: c2.im }; }),
      type: complex.length ? 'mixed' : 'real'
    };
  };

  /* Gaussian elimination with partial pivoting. */
  SC.solveLinear = function (A, B) {
    var n = B.length;
    var M = A.map(function (row, i) { return row.slice().concat([B[i]]); });
    for (var col = 0; col < n; col++) {
      var piv = col;
      for (var r = col + 1; r < n; r++) if (Math.abs(M[r][col]) > Math.abs(M[piv][col])) piv = r;
      if (isZero(M[piv][col])) return { singular: true, solution: null };
      var tmp = M[col]; M[col] = M[piv]; M[piv] = tmp;
      for (var r2 = 0; r2 < n; r2++) {
        if (r2 === col) continue;
        var f = M[r2][col] / M[col][col];
        for (var k = col; k <= n; k++) M[r2][k] -= f * M[col][k];
      }
    }
    var sol = [];
    for (var i = 0; i < n; i++) sol.push(M[i][n] / M[i][i]);
    return { singular: false, solution: sol };
  };

  SC.quadraticRootsString = function (res) {
    if (res.type === 'complex' || (res.complex && res.complex.length && !res.roots.length)) {
      var c0 = res.complex[0];
      var imAbs = Math.abs(c0.im).toFixed(6).replace(/0+$/, '').replace(/\.$/, '');
      return [c0.re.toFixed(6).replace(/0+$/, '').replace(/\.$/, '') + ' + ' + imAbs + 'i',
        c0.re.toFixed(6).replace(/0+$/, '').replace(/\.$/, '') + ' \u2212 ' + imAbs + 'i'];
    }
    return res.roots.map(function (r) { return SC.format(r, { dp: 6 }); });
  };

  /* ------------------------------------------------------------------ */
  /* Base conversion                                                     */
  /* ------------------------------------------------------------------ */
  SC.BASES = { DEC: 10, HEX: 16, BIN: 2, OCT: 8 };
  SC.toBase = function (value, base) {
    var v = Math.trunc(Math.abs(value));
    var s = v.toString(base).toUpperCase();
    return (value < 0 ? '-' : '') + s;
  };
  SC.parseBase = function (str, base) {
    var neg = /^-/.test(str);
    var clean = String(str).replace(/^-/, '').replace(/\s/g, '').toUpperCase();
    // every character must be a digit of this base (parseInt stops silently at the first bad one)
    var digits = '0123456789ABCDEF'.slice(0, base);
    if (!clean.length) throw new Error('Syntax ERROR');
    for (var i = 0; i < clean.length; i++) if (digits.indexOf(clean[i]) < 0) throw new Error('Syntax ERROR');
    var v = parseInt(clean, base);
    if (isNaN(v)) throw new Error('Syntax ERROR');
    return neg ? -v : v;
  };

  /* ------------------------------------------------------------------ */
  /* Complex arithmetic                                                  */
  /* ------------------------------------------------------------------ */
  SC.cx = {
    add: function (a, b) { return { re: a.re + b.re, im: a.im + b.im }; },
    sub: function (a, b) { return { re: a.re - b.re, im: a.im - b.im }; },
    mul: function (a, b) { return { re: a.re * b.re - a.im * b.im, im: a.re * b.im + a.im * b.re }; },
    div: function (a, b) {
      var d = b.re * b.re + b.im * b.im;
      if (isZero(d)) throw new Error('Math ERROR');
      return { re: (a.re * b.re + a.im * b.im) / d, im: (a.im * b.re - a.re * b.im) / d };
    },
    abs: function (a) { return Math.hypot(a.re, a.im); },
    arg: function (a) { return Math.atan2(a.im, a.re); },
    fmt: function (a) {
      function r6(v) { return Math.round(v * 1e6) / 1e6; }
      function s6(v) { return SC.format(r6(v)).replace('-', '\u2212'); }
      if (r6(a.im) === 0) return s6(a.re);
      var im = s6(Math.abs(a.im));
      if (r6(a.re) === 0) return (a.im < 0 ? '\u2212' : '') + im + 'i';
      return s6(a.re) + (a.im < 0 ? ' \u2212 ' : ' + ') + im + 'i';
    }
  };

  /* ------------------------------------------------------------------ */
  /* Statistics (fx-999 style 1-var / 2-var)                             */
  /* ------------------------------------------------------------------ */
  SC.stat = function (xs, ys) {
    var n = xs.length;
    if (!n) return null;
    var sx = 0, sy = 0;
    xs.forEach(function (v) { sx += v; });
    var mx = sx / n;
    if (ys && ys.length === n) {
      ys.forEach(function (v) { sy += v; });
      var my = sy / n;
      var sxy = 0, sxx = 0, syy = 0;
      for (var i = 0; i < n; i++) {
        sxy += (xs[i] - mx) * (ys[i] - my);
        sxx += (xs[i] - mx) * (xs[i] - mx);
        syy += (ys[i] - my) * (ys[i] - my);
      }
      var denom = Math.sqrt(sxx * syy);
      var r = denom > 0 ? sxy / denom : null;
      var b = sxx > 0 ? sxy / sxx : null;
      var a = b !== null ? my - b * mx : null;
      return { n: n, meanX: mx, meanY: my, sdX: Math.sqrt(sxx / n), sdY: Math.sqrt(syy / n), r: r, a: a, b: b };
    }
    var s2 = 0, s3 = 0, s4 = 0;
    for (var j = 0; j < n; j++) {
      var d = xs[j] - mx;
      s2 += d * d; s3 += d * d * d; s4 += d * d * d * d;
    }
    var sd = Math.sqrt(s2 / n);
    return {
      n: n, sum: sx, sumSq: xs.reduce(function (a, v) { return a + v * v; }, 0),
      mean: mx, sd: sd, sampleSd: n > 1 ? Math.sqrt(s2 / (n - 1)) : 0,
      min: Math.min.apply(null, xs), max: Math.max.apply(null, xs),
      median: median(xs), q1: quartile(xs, 0.25), q3: quartile(xs, 0.75),
      skew: sd ? (s3 / n) / Math.pow(sd, 3) : 0
    };
  };

  function median(a) {
    var s = a.slice().sort(function (x, y) { return x - y; });
    var m = Math.floor(s.length / 2);
    return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
  }
  /* Casio fx-991 / school method: Q1 and Q3 are the medians of the lower and
   * upper halves; for odd n the median itself belongs to neither half. */
  function quartile(a, p) {
    var s = a.slice().sort(function (x, y) { return x - y; });
    if (s.length < 2) return s[0];
    var half = Math.floor(s.length / 2);
    return median(p < 0.5 ? s.slice(0, half) : s.slice(s.length - half));
  }

  global.SCICALC = SC;

export const SCICALC = SC;
