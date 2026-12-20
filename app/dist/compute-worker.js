;(function(){
'use strict';
const __V10_FAC = globalThis.__V10_FAC || (globalThis.__V10_FAC = {});
const __V10_MODS = globalThis.__V10_MODS || (globalThis.__V10_MODS = {});
function __def(id, fn) { __V10_FAC[id] = fn; }
function __req(id) {
  if (__V10_MODS[id]) return __V10_MODS[id];
  const fn = __V10_FAC[id];
  if (!fn) throw new Error('Missing V10 module: ' + id);
  const exp = {};
  __V10_MODS[id] = exp;
  fn(__req, exp);
  return exp;
}
__def("cas/rational.ts", function(__req, __exp) {
function bigintAbs(a) {
return a < 0n ? -a : a;
}
function bigintGcd(a, b) {
let x = bigintAbs(a);
let y = bigintAbs(b);
while (y !== 0n) {
const t = x % y;
x = y;
y = t;
}
return x === 0n ? 1n : x;
}
function bigintLcm(a, b) {
if (a === 0n || b === 0n) return 0n;
return bigintAbs(a / bigintGcd(a, b) * b);
}
function rat(n, d = 1n) {
if (d === 0n) throw new RangeError("Division by zero");
if (n === 0n) return { n: 0n, d: 1n };
const sign = d < 0n ? -1n : 1n;
const sn = n * sign;
const sd = d * sign;
const g = bigintGcd(sn, sd);
return { n: sn / g, d: sd / g };
}
function ratFromString(raw) {
const s = raw.trim();
if (!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(s)) {
throw new SyntaxError(`Invalid rational number: ${raw}`);
}
const parts = s.split(/[eE]/);
const mantissa = parts[0] ?? "0";
const exp = parts[1] !== void 0 ? Number(parts[1]) : 0;
if (!Number.isInteger(exp) || Math.abs(exp) > 100) {
throw new RangeError("Exponent out of range");
}
const sign = mantissa.startsWith("-") ? -1n : 1n;
const unsigned = mantissa.replace(/^[+-]/, "");
const dotIdx = unsigned.indexOf(".");
const fracLen = dotIdx >= 0 ? unsigned.length - dotIdx - 1 : 0;
const digits = unsigned.replace(".", "") || "0";
let num = sign * BigInt(digits);
let den = 10n ** BigInt(fracLen);
if (exp > 0) num *= 10n ** BigInt(exp);
else if (exp < 0) den *= 10n ** BigInt(-exp);
return rat(num, den);
}
function ratFromNumber(v) {
if (!Number.isFinite(v)) throw new RangeError("Non-finite number");
if (Number.isSafeInteger(v)) return rat(BigInt(v), 1n);
return ratFromString(String(v));
}
function ratAdd(a, b) {
return rat(a.n * b.d + b.n * a.d, a.d * b.d);
}
function ratSub(a, b) {
return rat(a.n * b.d - b.n * a.d, a.d * b.d);
}
function ratMul(a, b) {
return rat(a.n * b.n, a.d * b.d);
}
function ratDiv(a, b) {
if (b.n === 0n) throw new RangeError("Division by zero");
return rat(a.n * b.d, a.d * b.n);
}
function ratNeg(a) {
return { n: -a.n, d: a.d };
}
function ratAbs(a) {
return { n: bigintAbs(a.n), d: a.d };
}
function ratPow(base, exp) {
if (!Number.isInteger(exp) || Math.abs(exp) > 200) {
throw new RangeError("Rational exponent must be an integer with |exp| <= 200");
}
if (exp === 0) return { n: 1n, d: 1n };
let b = exp < 0 ? ratDiv({ n: 1n, d: 1n }, base) : base;
let e = Math.abs(exp);
let res = { n: 1n, d: 1n };
while (e > 0) {
if ((e & 1) === 1) res = ratMul(res, b);
e >>= 1;
if (e > 0) b = ratMul(b, b);
}
return res;
}
function ratEq(a, b) {
return a.n === b.n && a.d === b.d;
}
function ratCmp(a, b) {
const diff = a.n * b.d - b.n * a.d;
return diff < 0n ? -1 : diff > 0n ? 1 : 0;
}
function ratToNumber(r) {
const num = Number(r.n) / Number(r.d);
if (Number.isFinite(num)) return num;
const shift = Math.max(r.n.toString().length, r.d.toString().length) - 250;
if (shift > 0) {
const scale = 10n ** BigInt(shift);
return Number(r.n / scale) / Number(r.d / scale);
}
return num;
}
function ratToString(r) {
return r.d === 1n ? r.n.toString() : `${r.n.toString()}/${r.d.toString()}`;
}
function formatRationalDisplay(r) {
const exact = ratToString(r);
const numeric = ratToNumber(r);
if (r.d === 1n) {
return { formatted: exact, exact, numeric };
}
const approx = Number.isFinite(numeric) ? Number(numeric.toPrecision(10)).toString() : "overflow";
return { formatted: `${exact} (${approx})`, exact, numeric };
}
function ratFactorial(n) {
if (!Number.isInteger(n) || n < 0 || n > 50) {
throw new RangeError("Factorial domain is integer 0..50");
}
let acc = 1n;
for (let i = 2n; i <= BigInt(n); i++) acc *= i;
return acc;
}
function ratChoose(n, r) {
if (!Number.isInteger(n) || !Number.isInteger(r) || n < 0 || r < 0 || r > n || n > 200) {
throw new RangeError("nCr requires integers 0 <= r <= n <= 200");
}
const k = Math.min(r, n - r);
let res = 1n;
for (let i = 1; i <= k; i++) {
res = res * BigInt(n - k + i) / BigInt(i);
}
return res;
}

Object.defineProperty(__exp, "bigintAbs", { enumerable: true, get: () => bigintAbs });
Object.defineProperty(__exp, "bigintGcd", { enumerable: true, get: () => bigintGcd });
Object.defineProperty(__exp, "bigintLcm", { enumerable: true, get: () => bigintLcm });
Object.defineProperty(__exp, "formatRationalDisplay", { enumerable: true, get: () => formatRationalDisplay });
Object.defineProperty(__exp, "rat", { enumerable: true, get: () => rat });
Object.defineProperty(__exp, "ratAbs", { enumerable: true, get: () => ratAbs });
Object.defineProperty(__exp, "ratAdd", { enumerable: true, get: () => ratAdd });
Object.defineProperty(__exp, "ratChoose", { enumerable: true, get: () => ratChoose });
Object.defineProperty(__exp, "ratCmp", { enumerable: true, get: () => ratCmp });
Object.defineProperty(__exp, "ratDiv", { enumerable: true, get: () => ratDiv });
Object.defineProperty(__exp, "ratEq", { enumerable: true, get: () => ratEq });
Object.defineProperty(__exp, "ratFactorial", { enumerable: true, get: () => ratFactorial });
Object.defineProperty(__exp, "ratFromNumber", { enumerable: true, get: () => ratFromNumber });
Object.defineProperty(__exp, "ratFromString", { enumerable: true, get: () => ratFromString });
Object.defineProperty(__exp, "ratMul", { enumerable: true, get: () => ratMul });
Object.defineProperty(__exp, "ratNeg", { enumerable: true, get: () => ratNeg });
Object.defineProperty(__exp, "ratPow", { enumerable: true, get: () => ratPow });
Object.defineProperty(__exp, "ratSub", { enumerable: true, get: () => ratSub });
Object.defineProperty(__exp, "ratToNumber", { enumerable: true, get: () => ratToNumber });
Object.defineProperty(__exp, "ratToString", { enumerable: true, get: () => ratToString });
});
__def("cas/units.ts", function(__req, __exp) {
class DimensionError extends Error {
code = "DIMENSION_MISMATCH";
constructor(message) {
super(message);
this.name = "DimensionError";
}
}
const ZERO_DIM = [0, 0, 0, 0, 0, 0, 0];
const BASE_UNITS = {
m: { factor: 1, dims: [1, 0, 0, 0, 0, 0, 0] },
in: { factor: 0.0254, dims: [1, 0, 0, 0, 0, 0, 0], noPrefix: true },
ft: { factor: 0.3048, dims: [1, 0, 0, 0, 0, 0, 0], noPrefix: true },
yd: { factor: 0.9144, dims: [1, 0, 0, 0, 0, 0, 0], noPrefix: true },
mi: { factor: 1609.344, dims: [1, 0, 0, 0, 0, 0, 0], noPrefix: true },
AU: { factor: 149597870700, dims: [1, 0, 0, 0, 0, 0, 0], noPrefix: true },
g: { factor: 1e-3, dims: [0, 1, 0, 0, 0, 0, 0] },
tonne: { factor: 1e3, dims: [0, 1, 0, 0, 0, 0, 0], noPrefix: true },
lb: { factor: 0.45359237, dims: [0, 1, 0, 0, 0, 0, 0], noPrefix: true },
oz: { factor: 0.028349523125, dims: [0, 1, 0, 0, 0, 0, 0], noPrefix: true },
amu: { factor: 16605390666e-37, dims: [0, 1, 0, 0, 0, 0, 0], noPrefix: true },
s: { factor: 1, dims: [0, 0, 1, 0, 0, 0, 0] },
sec: { factor: 1, dims: [0, 0, 1, 0, 0, 0, 0], noPrefix: true },
min: { factor: 60, dims: [0, 0, 1, 0, 0, 0, 0], noPrefix: true },
h: { factor: 3600, dims: [0, 0, 1, 0, 0, 0, 0], noPrefix: true },
hr: { factor: 3600, dims: [0, 0, 1, 0, 0, 0, 0], noPrefix: true },
day: { factor: 86400, dims: [0, 0, 1, 0, 0, 0, 0], noPrefix: true },
yr: { factor: 31557600, dims: [0, 0, 1, 0, 0, 0, 0], noPrefix: true },
A: { factor: 1, dims: [0, 0, 0, 1, 0, 0, 0] },
K: { factor: 1, dims: [0, 0, 0, 0, 1, 0, 0] },
degC: { factor: 1, dims: [0, 0, 0, 0, 1, 0, 0], offsetK: 273.15, affine: "degC", noPrefix: true },
degF: { factor: 5 / 9, dims: [0, 0, 0, 0, 1, 0, 0], offsetK: 273.15 - 32 * 5 / 9, affine: "degF", noPrefix: true },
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
eV: { factor: 1602176634e-28, dims: [2, 1, -2, 0, 0, 0, 0] },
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
M: { factor: 1e3, dims: [-3, 0, 0, 0, 0, 1, 0], noPrefix: true },
rad: { factor: 1, dims: ZERO_DIM, noPrefix: true },
deg: { factor: Math.PI / 180, dims: ZERO_DIM, noPrefix: true },
mph: { factor: 0.44704, dims: [1, 0, -1, 0, 0, 0, 0], noPrefix: true },
knot: { factor: 1852 / 3600, dims: [1, 0, -1, 0, 0, 0, 0], noPrefix: true }
};
const SI_PREFIXES = {
p: 1e-12,
n: 1e-9,
u: 1e-6,
m: 1e-3,
c: 0.01,
d: 0.1,
k: 1e3,
M: 1e6,
G: 1e9,
T: 1e12
};
const CONSTANTS = {
const_c: { value: 299792458, dims: [1, 0, -1, 0, 0, 0, 0] },
const_g: { value: 9.80665, dims: [1, 0, -2, 0, 0, 0, 0] },
const_h: { value: 662607015e-42, dims: [2, 1, -1, 0, 0, 0, 0] },
const_NA: { value: 602214076e15, dims: [0, 0, 0, 0, 0, -1, 0] },
const_R: { value: 8.314462618, dims: [2, 1, -2, 0, -1, -1, 0] },
const_e: { value: 1602176634e-28, dims: [0, 0, 1, 1, 0, 0, 0] },
const_kB: { value: 1380649e-29, dims: [2, 1, -2, 0, -1, 0, 0] },
const_G: { value: 66743e-15, dims: [3, -1, -2, 0, 0, 0, 0] }
};
const NAMED_SI = [
[[0, 0, -1, 0, 0, 0, 0], "Hz"],
[[1, 1, -2, 0, 0, 0, 0], "N"],
[[-1, 1, -2, 0, 0, 0, 0], "Pa"],
[[2, 1, -2, 0, 0, 0, 0], "J"],
[[2, 1, -3, 0, 0, 0, 0], "W"],
[[0, 0, 1, 1, 0, 0, 0], "C"],
[[2, 1, -3, -1, 0, 0, 0], "V"],
[[2, 1, -3, -2, 0, 0, 0], "ohm"],
[[-2, -1, 3, 2, 0, 0, 0], "S"],
[[-2, -1, 4, 2, 0, 0, 0], "F"],
[[2, 1, -2, -2, 0, 0, 0], "H"],
[[0, 1, -2, -1, 0, 0, 0], "T"],
[[2, 1, -2, -1, 0, 0, 0], "Wb"]
];
const BASE_LABELS = ["m", "kg", "s", "A", "K", "mol", "cd"];
function sameDims(a, b) {
for (let i = 0; i < 7; i++) {
if (Math.abs((a[i] ?? 0) - (b[i] ?? 0)) > 1e-9) return false;
}
return true;
}
function mulDims(a, b, sign = 1) {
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
function powDims(a, exp) {
return [a[0] * exp, a[1] * exp, a[2] * exp, a[3] * exp, a[4] * exp, a[5] * exp, a[6] * exp];
}
function formatDimVec(dims) {
if (sameDims(dims, ZERO_DIM)) return "";
for (const [vec, label] of NAMED_SI) {
if (sameDims(dims, vec)) return label;
}
const num = [];
const den = [];
for (let i = 0; i < 7; i++) {
const p = dims[i] ?? 0;
const sym = BASE_LABELS[i] ?? "";
if (Math.abs(p) < 1e-9) continue;
const ap = Math.abs(p);
const term = Math.abs(ap - 1) < 1e-9 ? sym : `${sym}^${Number(ap.toFixed(4))}`;
if (p > 0) num.push(term);
else den.push(term);
}
const left = num.length ? num.join("*") : "1";
if (!den.length) return left;
const right = den.length > 1 ? `(${den.join("*")})` : den[0] ?? "1";
return `${left}/${right}`;
}
function normalizeUnitToken(tok) {
return tok.replace(/Ω/g, "ohm").replace(/µ/g, "u").replace(/μ/g, "u").replace(/°C/g, "degC").replace(/°F/g, "degF").replace(/°/g, "deg");
}
function lookupUnit(rawName) {
const name = normalizeUnitToken(rawName.trim());
if (!name) return null;
if (BASE_UNITS[name]) return BASE_UNITS[name];
if (name.length >= 2) {
const pfx = name[0] ?? "";
const rest = name.slice(1);
const mult = SI_PREFIXES[pfx];
const base = BASE_UNITS[rest];
if (mult !== void 0 && base && !base.noPrefix) {
return { factor: mult * base.factor, dims: base.dims };
}
}
return null;
}
function tokenizeUnitExpr(raw) {
const s = normalizeUnitToken(raw);
const out = [];
let i = 0;
while (i < s.length) {
const c = s[i] ?? "";
if (/\s/.test(c)) {
i++;
continue;
}
if (/[0-9.]/.test(c)) {
const m = s.slice(i).match(/^(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/);
if (!m) return null;
out.push({ t: "num", v: m[0] });
i += m[0].length;
continue;
}
if (/[A-Za-z_]/.test(c)) {
const m = s.slice(i).match(/^[A-Za-z_][A-Za-z0-9_]*/);
if (!m) return null;
out.push({ t: "id", v: m[0] });
i += m[0].length;
continue;
}
if ("+-*/^()".includes(c)) {
out.push({ t: "op", v: c });
i++;
continue;
}
if (c === "\xD7") {
out.push({ t: "op", v: "*" });
i++;
continue;
}
if (c === "\xF7") {
out.push({ t: "op", v: "/" });
i++;
continue;
}
if (c === "\u2212" || c === "\u2013") {
out.push({ t: "op", v: "-" });
i++;
continue;
}
return null;
}
return out;
}
const FUNC_NAMES =  new Set(["sin", "cos", "tan", "sqrt", "ln", "log", "exp", "abs"]);
const UNIT_MATH_FNS = {
sin: Math.sin,
cos: Math.cos,
tan: Math.tan,
ln: Math.log,
log: Math.log10,
exp: Math.exp,
abs: Math.abs
};
const peekUnit = (c) => c.toks[c.pos];
const takeUnit = (c) => c.toks[c.pos++];
const isUnitFactorStart = (tk) => Boolean(tk && (tk.t === "num" || tk.t === "id" || tk.t === "op" && tk.v === "("));
function evalUnitFunctionCall(c, name) {
takeUnit(c);
const arg = parseUnitAdd(c);
if (!arg || peekUnit(c)?.v !== ")") return null;
takeUnit(c);
if (!sameDims(arg.dims, ZERO_DIM) && name !== "abs" && name !== "sqrt") {
throw new DimensionError(`Function ${name}() requires dimensionless input`);
}
if (name === "sqrt") {
if (arg.value < 0) throw new RangeError("sqrt of negative number");
return { value: Math.sqrt(arg.value), dims: powDims(arg.dims, 0.5) };
}
const fn = UNIT_MATH_FNS[name];
if (!fn) return null;
return { value: fn(arg.value), dims: name === "abs" ? arg.dims : ZERO_DIM };
}
function parseUnitPrimary(c) {
const tk = peekUnit(c);
if (!tk) return null;
if (tk.t === "num") {
takeUnit(c);
return { value: Number(tk.v), dims: ZERO_DIM };
}
if (tk.t === "op" && tk.v === "(") {
takeUnit(c);
const inner = parseUnitAdd(c);
if (!inner || peekUnit(c)?.v !== ")") return null;
takeUnit(c);
return inner;
}
if (tk.t !== "id") return null;
takeUnit(c);
if (CONSTANTS[tk.v]) {
c.sawUnitOrConst = true;
return CONSTANTS[tk.v];
}
if (tk.v === "pi") return { value: Math.PI, dims: ZERO_DIM };
if (tk.v === "e") return { value: Math.E, dims: ZERO_DIM };
if (FUNC_NAMES.has(tk.v) && peekUnit(c)?.t === "op" && peekUnit(c)?.v === "(") {
return evalUnitFunctionCall(c, tk.v);
}
const uDef = lookupUnit(tk.v);
if (!uDef) return null;
c.sawUnitOrConst = true;
return { value: uDef.factor, dims: uDef.dims, affine: uDef.affine };
}
function parseUnitPow(c) {
const base = parseUnitPrimary(c);
if (!base) return null;
if (peekUnit(c)?.t !== "op" || peekUnit(c)?.v !== "^") return base;
takeUnit(c);
const exp = parseUnitUnary(c);
if (!exp || !sameDims(exp.dims, ZERO_DIM)) {
throw new DimensionError("Exponent must be dimensionless");
}
return { value: Math.pow(base.value, exp.value), dims: powDims(base.dims, exp.value) };
}
function parseUnitImplicit(c) {
let left = parseUnitPow(c);
if (!left) return null;
while (isUnitFactorStart(peekUnit(c))) {
const rhsPos = c.pos;
const right = parseUnitPow(c);
if (!right) return null;
const rhsTok = c.toks[rhsPos];
if (right.affine && !left.affine && sameDims(left.dims, ZERO_DIM) && rhsTok?.t === "id") {
const uDef = lookupUnit(rhsTok.v);
if (uDef && uDef.offsetK !== void 0) {
left = { value: left.value * uDef.factor + uDef.offsetK, dims: uDef.dims, affine: uDef.affine };
continue;
}
}
left = { value: left.value * right.value, dims: mulDims(left.dims, right.dims, 1) };
}
return left;
}
function parseUnitUnary(c) {
const pk = peekUnit(c);
if (pk?.t !== "op" || pk.v !== "+" && pk.v !== "-") return parseUnitImplicit(c);
const op = takeUnit(c).v;
const inner = parseUnitUnary(c);
if (!inner) return null;
return op === "-" ? { value: -inner.value, dims: inner.dims } : inner;
}
function parseUnitMul(c) {
let left = parseUnitUnary(c);
if (!left) return null;
while (peekUnit(c)?.t === "op" && (peekUnit(c)?.v === "*" || peekUnit(c)?.v === "/")) {
const op = takeUnit(c).v;
const right = parseUnitUnary(c);
if (!right) return null;
if (op === "*") {
left = { value: left.value * right.value, dims: mulDims(left.dims, right.dims, 1) };
} else {
if (right.value === 0) throw new RangeError("Division by zero");
left = { value: left.value / right.value, dims: mulDims(left.dims, right.dims, -1) };
}
}
return left;
}
function parseUnitAdd(c) {
let left = parseUnitMul(c);
if (!left) return null;
while (peekUnit(c)?.t === "op" && (peekUnit(c)?.v === "+" || peekUnit(c)?.v === "-")) {
const op = takeUnit(c).v;
const right = parseUnitMul(c);
if (!right) return null;
if (!sameDims(left.dims, right.dims)) {
const lName = formatDimVec(left.dims) || "scalar";
const rName = formatDimVec(right.dims) || "scalar";
throw new DimensionError(`Cannot ${op === "+" ? "add" : "subtract"} ${lName} and ${rName}`);
}
if ((left.affine || right.affine) && op === "+") {
throw new DimensionError("Cannot add affine temperature readings");
}
left = { value: op === "+" ? left.value + right.value : left.value - right.value, dims: left.dims };
}
return left;
}
function evalUnitTokens(toks) {
if (!toks.length) return null;
const cursor = { toks, pos: 0, sawUnitOrConst: false };
const out = parseUnitAdd(cursor);
if (!out || cursor.pos !== toks.length || !cursor.sawUnitOrConst || !Number.isFinite(out.value)) return null;
return out;
}
function tryEvaluateUnits(raw) {
const s = raw.trim();
const convM = s.match(/^([\s\S]+?)\s+(?:to|in|->)\s+([A-Za-zΩµμ°*^/0-9()._-]+)$/i);
const lhsRaw = convM ? convM[1] ?? "" : s;
const targetRaw = convM ? (convM[2] ?? "").trim() : "";
const lhsTokens = tokenizeUnitExpr(lhsRaw);
if (!lhsTokens) return null;
const hasNumOrConst = lhsTokens.some((t) => t.t === "num" || t.t === "id" && Boolean(CONSTANTS[t.v]));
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
const lName = formatDimVec(qty.dims) || "scalar";
const rName = formatDimVec(targetQty.dims) || "scalar";
const msg = `Cannot convert ${lName} to ${rName}`;
return { ok: false, kind: "error", errorCode: "DIMENSION_MISMATCH", dimensionError: msg, formatted: `Dimension mismatch: ${msg}` };
}
const singleTargetDef = targetTokens.length === 1 && targetTokens[0]?.t === "id" ? lookupUnit(targetTokens[0].v) : null;
const numeric = singleTargetDef && singleTargetDef.offsetK !== void 0 ? (qty.value - singleTargetDef.offsetK) / singleTargetDef.factor : qty.value / targetQty.value;
const clean2 = Math.abs(numeric) < 1e-13 ? 0 : Number(numeric.toPrecision(10));
return {
ok: true,
kind: "unit",
value: clean2,
numeric: clean2,
unit: targetRaw,
formatted: `${clean2} ${targetRaw}`
};
}
const unitLabel = formatDimVec(qty.dims);
const clean = Math.abs(qty.value) < 1e-13 ? 0 : Number(qty.value.toPrecision(10));
const formatted = unitLabel ? `${clean} ${unitLabel}` : String(clean);
return {
ok: true,
kind: "unit",
value: clean,
numeric: clean,
unit: unitLabel,
formatted
};
} catch (err) {
if (err instanceof DimensionError) {
return {
ok: false,
kind: "error",
errorCode: "DIMENSION_MISMATCH",
dimensionError: err.message,
formatted: `Dimension mismatch: ${err.message}`
};
}
if (err instanceof RangeError) {
return { ok: false, kind: "error", errorCode: "MATH_ERROR", formatted: err.message };
}
return null;
}
}

Object.defineProperty(__exp, "DimensionError", { enumerable: true, get: () => DimensionError });
Object.defineProperty(__exp, "formatDimVec", { enumerable: true, get: () => formatDimVec });
Object.defineProperty(__exp, "lookupUnit", { enumerable: true, get: () => lookupUnit });
Object.defineProperty(__exp, "mulDims", { enumerable: true, get: () => mulDims });
Object.defineProperty(__exp, "powDims", { enumerable: true, get: () => powDims });
Object.defineProperty(__exp, "sameDims", { enumerable: true, get: () => sameDims });
Object.defineProperty(__exp, "tryEvaluateUnits", { enumerable: true, get: () => tryEvaluateUnits });
});
__def("cas/symbolic.ts", function(__req, __exp) {
const astNum = (v) => ({ kind: "num", v: Math.abs(v) < 1e-12 ? 0 : v });
const astSym = (name) => ({ kind: "sym", name });
const astAdd = (...args) => ({ kind: "add", args });
const astMul = (...args) => ({ kind: "mul", args });
const astPow = (base, exp) => ({ kind: "pow", base, exp });
const astCall = (fn, arg) => ({ kind: "call", fn, arg });
const ALLOWED_CALLS =  new Set(["sin", "cos", "tan", "ln", "log", "exp", "sqrt", "abs"]);
function tokenizeSym(raw) {
const s = raw.replace(/[−–]/g, "-").replace(/×/g, "*").replace(/÷/g, "/");
const out = [];
let i = 0;
while (i < s.length) {
const c = s[i] ?? "";
if (/\s/.test(c)) {
i++;
continue;
}
if (/[0-9.]/.test(c)) {
const m = s.slice(i).match(/^(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/);
if (!m) throw new SyntaxError(`Bad number near ${s.slice(i, i + 8)}`);
out.push({ t: "num", v: m[0] });
i += m[0].length;
continue;
}
if (/[A-Za-z_]/.test(c)) {
const m = s.slice(i).match(/^[A-Za-z_][A-Za-z0-9_]*/);
if (!m) throw new SyntaxError(`Bad identifier near ${s.slice(i, i + 8)}`);
const word = m[0];
if (ALLOWED_CALLS.has(word) || word === "pi" || word === "e") {
out.push({ t: "id", v: word });
} else {
out.push({ t: "id", v: word });
}
i += word.length;
continue;
}
if ("+-*/^()".includes(c)) {
out.push({ t: "op", v: c });
i++;
continue;
}
throw new SyntaxError(`Unexpected character '${c}' in symbolic expression`);
}
return out;
}
function parseSymExpr(raw) {
const toks = tokenizeSym(raw);
if (!toks.length) throw new SyntaxError("Empty symbolic expression");
let p = 0;
const peek = () => toks[p];
const take = () => toks[p++];
const canImplicitMul = (tk) => Boolean(tk && (tk.t === "id" || tk.t === "num" || tk.t === "op" && tk.v === "("));
const pAdd = () => {
const terms = [pMul()];
while (peek()?.t === "op" && (peek()?.v === "+" || peek()?.v === "-")) {
const op = take().v;
const rhs = pMul();
terms.push(op === "-" ? astMul(astNum(-1), rhs) : rhs);
}
return terms.length === 1 ? terms[0] : astAdd(...terms);
};
const pMul = () => {
const factors = [pUnary()];
while (true) {
const pk = peek();
if (pk?.t === "op" && (pk.v === "*" || pk.v === "/")) {
const op = take().v;
const rhs = pUnary();
factors.push(op === "/" ? astPow(rhs, astNum(-1)) : rhs);
} else if (canImplicitMul(pk)) {
factors.push(pPow());
} else {
break;
}
}
return factors.length === 1 ? factors[0] : astMul(...factors);
};
const pUnary = () => {
if (peek()?.t === "op" && peek()?.v === "+") {
take();
return pUnary();
}
if (peek()?.t === "op" && peek()?.v === "-") {
take();
return astMul(astNum(-1), pUnary());
}
return pPow();
};
const pPow = () => {
const base = pPrim();
if (peek()?.t === "op" && peek()?.v === "^") {
take();
return astPow(base, pUnary());
}
return base;
};
const pPrim = () => {
const tk = peek();
if (!tk) throw new SyntaxError("Unexpected end of expression");
if (tk.t === "num") {
take();
return astNum(Number(tk.v));
}
if (tk.t === "id") {
take();
if (ALLOWED_CALLS.has(tk.v) && peek()?.t === "op" && peek()?.v === "(") {
take();
const arg = pAdd();
if (peek()?.v !== ")") throw new SyntaxError("Expected closing parenthesis");
take();
return astCall(tk.v, arg);
}
return astSym(tk.v);
}
if (tk.t === "op" && tk.v === "(") {
take();
const inner = pAdd();
if (peek()?.v !== ")") throw new SyntaxError("Expected closing parenthesis");
take();
return inner;
}
throw new SyntaxError(`Unexpected token '${tk.v}'`);
};
const res = pAdd();
if (p !== toks.length) throw new SyntaxError(`Trailing token '${toks[p]?.v}'`);
return res;
}
function keyWithoutCoeff(node) {
if (node.kind === "num") return { coeff: node.v, core: "", coreAst: null };
if (node.kind === "mul") {
let coeff = 1;
const rest = [];
for (const f of node.args) {
if (f.kind === "num") coeff *= f.v;
else rest.push(f);
}
if (!rest.length) return { coeff, core: "", coreAst: null };
const coreAst = rest.length === 1 ? rest[0] : astMul(...rest);
return { coeff, core: formatAst(coreAst), coreAst };
}
return { coeff: 1, core: formatAst(node), coreAst: node };
}
function simplifyAst(node) {
if (node.kind === "num" || node.kind === "sym") return node;
if (node.kind === "call") {
const arg = simplifyAst(node.arg);
if (arg.kind === "num") {
const v = evalAst(astCall(node.fn, arg), {});
if (Number.isFinite(v) && Math.abs(v - Math.round(v)) < 1e-11) return astNum(Math.round(v));
}
return astCall(node.fn, arg);
}
if (node.kind === "pow") {
const b = simplifyAst(node.base);
const e = simplifyAst(node.exp);
if (e.kind === "num") {
if (Math.abs(e.v) < 1e-12) return astNum(1);
if (Math.abs(e.v - 1) < 1e-12) return b;
if (b.kind === "num") {
if (b.v === 0 && e.v < 0) throw new RangeError("Division by zero");
return astNum(Math.pow(b.v, e.v));
}
if (b.kind === "pow" && b.exp.kind === "num") {
return simplifyAst(astPow(b.base, astNum(b.exp.v * e.v)));
}
}
return astPow(b, e);
}
if (node.kind === "mul") {
const flat = [];
const pushFactor = (n) => {
const s = simplifyAst(n);
if (s.kind === "mul") flat.push(...s.args);
else flat.push(s);
};
for (const a of node.args) pushFactor(a);
let coeff = 1;
const powers =  new Map();
const others = [];
for (const f of flat) {
if (f.kind === "num") {
coeff *= f.v;
if (Math.abs(coeff) < 1e-12) return astNum(0);
} else if (f.kind === "sym" || f.kind === "pow" && f.exp.kind === "num") {
const base = f.kind === "sym" ? f : f.base;
const exp = f.kind === "sym" ? 1 : f.exp.v;
const bk = formatAst(base);
const cur = powers.get(bk);
if (cur) cur.exp += exp;
else powers.set(bk, { base, exp });
} else {
others.push(f);
}
}
const rebuilt = [];
const entries = [...powers.values()].sort((a, b) => formatAst(a.base).localeCompare(formatAst(b.base)));
for (const { base, exp } of entries) {
if (Math.abs(exp) < 1e-12) continue;
rebuilt.push(Math.abs(exp - 1) < 1e-12 ? base : astPow(base, astNum(exp)));
}
rebuilt.push(...others);
if (!rebuilt.length) return astNum(coeff);
if (Math.abs(coeff - 1) < 1e-12) {
return rebuilt.length === 1 ? rebuilt[0] : astMul(...rebuilt);
}
return astMul(astNum(coeff), ...rebuilt);
}
const flatTerms = [];
for (const a of node.args) {
const s = simplifyAst(a);
if (s.kind === "add") flatTerms.push(...s.args);
else flatTerms.push(s);
}
let constSum = 0;
const groups =  new Map();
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
const outTerms = [];
const ordered = [...groups.values()].filter((g) => Math.abs(g.coeff) > 1e-11).sort((a, b) => {
const deg = (n) => n.kind === "pow" && n.exp.kind === "num" ? n.exp.v : n.kind === "sym" ? 1 : 0;
const dDiff = deg(b.coreAst) - deg(a.coreAst);
return dDiff !== 0 ? dDiff : formatAst(a.coreAst).localeCompare(formatAst(b.coreAst));
});
for (const g of ordered) {
outTerms.push(Math.abs(g.coeff - 1) < 1e-11 ? g.coreAst : simplifyAst(astMul(astNum(g.coeff), g.coreAst)));
}
if (Math.abs(constSum) > 1e-11) outTerms.push(astNum(constSum));
if (!outTerms.length) return astNum(0);
return outTerms.length === 1 ? outTerms[0] : astAdd(...outTerms);
}
function mulExpandedPair(a, b) {
const aTerms = a.kind === "add" ? a.args : [a];
const bTerms = b.kind === "add" ? b.args : [b];
const prod = [];
for (const x of aTerms) {
for (const y of bTerms) {
prod.push(simplifyAst(astMul(x, y)));
}
}
return simplifyAst(astAdd(...prod));
}
function expandAst(node) {
const s = simplifyAst(node);
if (s.kind === "num" || s.kind === "sym") return s;
if (s.kind === "call") return simplifyAst(astCall(s.fn, expandAst(s.arg)));
if (s.kind === "add") return simplifyAst(astAdd(...s.args.map(expandAst)));
if (s.kind === "pow") {
const b = expandAst(s.base);
const e = expandAst(s.exp);
if (e.kind === "num" && Number.isInteger(e.v) && e.v >= 0 && e.v <= 12 && (b.kind === "add" || b.kind === "mul")) {
if (e.v === 0) return astNum(1);
let acc2 = astNum(1);
for (let i = 0; i < e.v; i++) acc2 = mulExpandedPair(acc2, b);
return acc2;
}
return simplifyAst(astPow(b, e));
}
let acc = astNum(1);
for (const factor of s.args) {
acc = mulExpandedPair(acc, expandAst(factor));
}
return acc;
}
function diffAst(node, v) {
const s = simplifyAst(node);
if (s.kind === "num") return astNum(0);
if (s.kind === "sym") return astNum(s.name === v ? 1 : 0);
if (s.kind === "add") return simplifyAst(astAdd(...s.args.map((a) => diffAst(a, v))));
if (s.kind === "mul") {
if (s.args.length === 2) {
const a = s.args[0];
const b = s.args[1];
return simplifyAst(astAdd(astMul(diffAst(a, v), b), astMul(a, diffAst(b, v))));
}
const first = s.args[0];
const rest = astMul(...s.args.slice(1));
return simplifyAst(astAdd(astMul(diffAst(first, v), rest), astMul(first, diffAst(rest, v))));
}
if (s.kind === "pow") {
const { base, exp } = s;
if (exp.kind === "num") {
return simplifyAst(astMul(astNum(exp.v), astPow(base, astNum(exp.v - 1)), diffAst(base, v)));
}
if (base.kind === "num") {
return simplifyAst(astMul(s, astCall("ln", base), diffAst(exp, v)));
}
return simplifyAst(astMul(
s,
astAdd(
astMul(diffAst(exp, v), astCall("ln", base)),
astMul(exp, diffAst(base, v), astPow(base, astNum(-1)))
)
));
}
const u = s.arg;
const du = diffAst(u, v);
if (s.fn === "sin") return simplifyAst(astMul(astCall("cos", u), du));
if (s.fn === "cos") return simplifyAst(astMul(astNum(-1), astCall("sin", u), du));
if (s.fn === "tan") return simplifyAst(astMul(astPow(astCall("cos", u), astNum(-2)), du));
if (s.fn === "exp") return simplifyAst(astMul(s, du));
if (s.fn === "ln") return simplifyAst(astMul(astPow(u, astNum(-1)), du));
if (s.fn === "log") return simplifyAst(astMul(astPow(astMul(u, astNum(Math.LN10)), astNum(-1)), du));
if (s.fn === "sqrt") return simplifyAst(astMul(astNum(0.5), astPow(s, astNum(-1)), du));
return simplifyAst(astMul(u, astPow(s, astNum(-1)), du));
}
function extractLinearCoeff(arg, v) {
const s = expandAst(arg);
const terms = s.kind === "add" ? s.args : [s];
let a = 0;
let b = 0;
for (const t of terms) {
if (t.kind === "num") {
b += t.v;
continue;
}
if (t.kind === "sym") {
if (t.name !== v) return null;
a += 1;
continue;
}
if (t.kind === "mul" && t.args.length === 2 && t.args[0]?.kind === "num" && t.args[1]?.kind === "sym" && t.args[1].name === v) {
a += t.args[0].v;
continue;
}
return null;
}
return a === 0 ? null : { a, b };
}
function integrateAst(node, v) {
const s = expandAst(node);
if (s.kind === "num") return simplifyAst(astMul(s, astSym(v)));
if (s.kind === "sym") {
return s.name === v ? simplifyAst(astMul(astNum(0.5), astPow(astSym(v), astNum(2)))) : simplifyAst(astMul(s, astSym(v)));
}
if (s.kind === "add") return simplifyAst(astAdd(...s.args.map((t) => integrateAst(t, v))));
if (s.kind === "pow" && s.base.kind === "sym" && s.base.name === v && s.exp.kind === "num") {
if (Math.abs(s.exp.v + 1) < 1e-11) return astCall("ln", astCall("abs", astSym(v)));
const np = s.exp.v + 1;
return simplifyAst(astMul(astNum(1 / np), astPow(astSym(v), astNum(np))));
}
if (s.kind === "mul") {
const consts = [];
const dep = [];
for (const f of s.args) {
if (!dependsOn(f, v)) consts.push(f);
else dep.push(f);
}
if (!dep.length) return simplifyAst(astMul(...consts, astSym(v)));
if (dep.length === 1) return simplifyAst(astMul(...consts, integrateAst(dep[0], v)));
}
if (s.kind === "call") {
const lin = extractLinearCoeff(s.arg, v);
if (lin) {
if (s.fn === "sin") return simplifyAst(astMul(astNum(-1 / lin.a), astCall("cos", s.arg)));
if (s.fn === "cos") return simplifyAst(astMul(astNum(1 / lin.a), astCall("sin", s.arg)));
if (s.fn === "exp") return simplifyAst(astMul(astNum(1 / lin.a), astCall("exp", s.arg)));
}
}
throw new Error("Symbolic antiderivative supports polynomials, 1/x, sin, cos, and exp linear forms");
}
function dependsOn(node, v) {
if (node.kind === "num") return false;
if (node.kind === "sym") return node.name === v;
if (node.kind === "call") return dependsOn(node.arg, v);
if (node.kind === "pow") return dependsOn(node.base, v) || dependsOn(node.exp, v);
return node.args.some((a) => dependsOn(a, v));
}
function evalAst(node, env) {
if (node.kind === "num") return node.v;
if (node.kind === "sym") {
if (node.name === "pi") return Math.PI;
if (node.name === "e") return Math.E;
if (env[node.name] !== void 0) return env[node.name];
throw new ReferenceError(`Unbound symbol '${node.name}'`);
}
if (node.kind === "add") return node.args.reduce((s, a) => s + evalAst(a, env), 0);
if (node.kind === "mul") return node.args.reduce((p, a) => p * evalAst(a, env), 1);
if (node.kind === "pow") return Math.pow(evalAst(node.base, env), evalAst(node.exp, env));
const x = evalAst(node.arg, env);
switch (node.fn) {
case "sin":
return Math.sin(x);
case "cos":
return Math.cos(x);
case "tan":
return Math.tan(x);
case "ln":
return Math.log(x);
case "log":
return Math.log10(x);
case "exp":
return Math.exp(x);
case "sqrt":
return Math.sqrt(x);
case "abs":
return Math.abs(x);
default:
return NaN;
}
}
const GL_NODES = [
-0.9894009349916499,
-0.9445750230732326,
-0.8656312023878318,
-0.755404408355003,
-0.6178762444026438,
-0.4580167776572274,
-0.2816035507792589,
-0.0950125098376374,
0.0950125098376374,
0.2816035507792589,
0.4580167776572274,
0.6178762444026438,
0.755404408355003,
0.8656312023878318,
0.9445750230732326,
0.9894009349916499
];
const GL_WEIGHTS = [
0.0271524594117541,
0.0622535239386479,
0.0951585116824928,
0.1246289712555339,
0.1495959888165767,
0.1691565193950025,
0.1826034150449236,
0.1894506104550685,
0.1894506104550685,
0.1826034150449236,
0.1691565193950025,
0.1495959888165767,
0.1246289712555339,
0.0951585116824928,
0.0622535239386479,
0.0271524594117541
];
function definiteIntegrateAst(node, v, a, b) {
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
seg += GL_WEIGHTS[i] * evalAst(node, { [v]: mid + half * GL_NODES[i] });
}
total += seg * half;
}
return Math.abs(total) < 1e-12 ? 0 : Number(total.toPrecision(11));
}
function extractPolyCoeffs(node, v) {
const s = expandAst(node);
const terms = s.kind === "add" ? s.args : [s];
let c0 = 0;
let c1 = 0;
let c2 = 0;
for (const t of terms) {
if (t.kind === "num") {
c0 += t.v;
continue;
}
if (t.kind === "sym" && t.name === v) {
c1 += 1;
continue;
}
if (t.kind === "pow" && t.base.kind === "sym" && t.base.name === v && t.exp.kind === "num" && t.exp.v === 2) {
c2 += 1;
continue;
}
if (t.kind === "mul" && t.args.length === 2 && t.args[0]?.kind === "num") {
const k = t.args[0].v;
const rhs = t.args[1];
if (rhs.kind === "sym" && rhs.name === v) {
c1 += k;
continue;
}
if (rhs.kind === "pow" && rhs.base.kind === "sym" && rhs.base.name === v && rhs.exp.kind === "num" && rhs.exp.v === 2) {
c2 += k;
continue;
}
}
return null;
}
return [c2, c1, c0];
}
function solveEquation(exprText, v) {
const parts = exprText.split("=");
if (parts.length > 2) throw new SyntaxError('Equation may contain at most one "="');
const diffExpr = parts.length === 2 ? `(${parts[0]}) - (${parts[1]})` : parts[0];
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
return [(-b - sq) / (2 * a), (-b + sq) / (2 * a)].map((r) => Math.abs(r) < 1e-12 ? 0 : Number(r.toPrecision(10))).sort((x, y) => x - y);
}
const dAst = diffAst(ast, v);
const f = (x) => {
try {
return evalAst(ast, { [v]: x });
} catch {
return NaN;
}
};
const df = (x) => {
try {
return evalAst(dAst, { [v]: x });
} catch {
return NaN;
}
};
const roots = [];
const step = 0.25;
for (let x = -100; x < 100; x += step) {
const y0 = f(x);
const y1 = f(x + step);
if (!Number.isFinite(y0) || !Number.isFinite(y1)) continue;
if (Math.abs(y0) < 1e-10) {
roots.push(x);
continue;
}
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
function fmtCoeffNum(n) {
const r = Math.abs(n - Math.round(n)) < 1e-10 ? Math.round(n) : Number(n.toPrecision(8));
return String(r);
}
function formatAst(node) {
if (node.kind === "num") return fmtCoeffNum(node.v);
if (node.kind === "sym") return node.name;
if (node.kind === "call") return `${node.fn}(${formatAst(node.arg)})`;
if (node.kind === "pow") {
const bStr = node.base.kind === "add" || node.base.kind === "mul" ? `(${formatAst(node.base)})` : formatAst(node.base);
if (node.exp.kind === "num" && node.exp.v === -1) return `1/${bStr}`;
const eStr = node.exp.kind === "add" || node.exp.kind === "mul" || node.exp.kind === "num" && node.exp.v < 0 ? `(${formatAst(node.exp)})` : formatAst(node.exp);
return `${bStr}^${eStr}`;
}
if (node.kind === "mul") {
let leadNeg = false;
const nums = [];
const rest = [];
for (const f of node.args) {
if (f.kind === "num") nums.push(f.v);
else rest.push(f);
}
const k = nums.reduce((a, b) => a * b, 1);
if (!rest.length) return fmtCoeffNum(k);
let coeffStr = "";
if (Math.abs(k + 1) < 1e-11) leadNeg = true;
else if (Math.abs(k - 1) > 1e-11) coeffStr = fmtCoeffNum(k);
const parts = rest.map((r) => r.kind === "add" ? `(${formatAst(r)})` : formatAst(r));
const body = (coeffStr ? [coeffStr, ...parts] : parts).join(coeffStr && /^[A-Za-z(]/.test(parts[0] ?? "") ? "" : "*");
return leadNeg ? `-${body}` : body;
}
const out = [];
node.args.forEach((t, idx) => {
const raw = formatAst(t);
if (idx === 0) out.push(raw);
else if (raw.startsWith("-")) out.push(`- ${raw.slice(1)}`);
else out.push(`+ ${raw}`);
});
return out.join(" ");
}
function splitTopLevelCommas(s) {
const out = [];
let depth = 0;
let start = 0;
for (let i = 0; i < s.length; i++) {
const c = s[i];
if (c === "(" || c === "[") depth++;
else if (c === ")" || c === "]") depth--;
else if (c === "," && depth === 0) {
out.push(s.slice(start, i).trim());
start = i + 1;
}
}
out.push(s.slice(start).trim());
return out.filter(Boolean);
}
function tryEvaluateSymbolic(raw) {
const m = raw.trim().match(/^(diff|integrate|expand|simplify|solve)\s*\(([\s\S]+)\)$/i);
if (!m) return null;
const cmd = (m[1] ?? "").toLowerCase();
const args = splitTopLevelCommas(m[2] ?? "");
try {
if (cmd === "expand" || cmd === "simplify") {
const ast = parseSymExpr(args[0] ?? "");
const out = cmd === "expand" ? expandAst(ast) : simplifyAst(ast);
return { ok: true, kind: "symbolic", formatted: formatAst(out) };
}
if (cmd === "diff") {
const ast = parseSymExpr(args[0] ?? "");
const v = (args[1] ?? "x").trim();
const out = diffAst(ast, v);
return { ok: true, kind: "symbolic", formatted: formatAst(out) };
}
if (cmd === "integrate") {
const ast = parseSymExpr(args[0] ?? "");
const v = (args[1] ?? "x").trim();
if (args.length >= 4) {
const a = evalAst(parseSymExpr(args[2] ?? "0"), {});
const b = evalAst(parseSymExpr(args[3] ?? "0"), {});
const val = definiteIntegrateAst(ast, v, a, b);
return { ok: true, kind: "symbolic", value: val, numeric: val, formatted: String(val) };
}
const anti = integrateAst(ast, v);
return { ok: true, kind: "symbolic", formatted: `${formatAst(anti)} + C` };
}
if (cmd === "solve") {
const v = (args[1] ?? "x").trim();
const roots = solveEquation(args[0] ?? "", v);
if (!roots.length) return { ok: true, kind: "symbolic", formatted: "No real solutions" };
return { ok: true, kind: "symbolic", formatted: `${v} = ${roots.join(", ")}` };
}
} catch (err) {
return {
ok: false,
kind: "error",
errorCode: "SYMBOLIC_ERROR",
formatted: err instanceof Error ? err.message : "Symbolic error"
};
}
return null;
}

Object.defineProperty(__exp, "definiteIntegrateAst", { enumerable: true, get: () => definiteIntegrateAst });
Object.defineProperty(__exp, "diffAst", { enumerable: true, get: () => diffAst });
Object.defineProperty(__exp, "evalAst", { enumerable: true, get: () => evalAst });
Object.defineProperty(__exp, "expandAst", { enumerable: true, get: () => expandAst });
Object.defineProperty(__exp, "formatAst", { enumerable: true, get: () => formatAst });
Object.defineProperty(__exp, "integrateAst", { enumerable: true, get: () => integrateAst });
Object.defineProperty(__exp, "parseSymExpr", { enumerable: true, get: () => parseSymExpr });
Object.defineProperty(__exp, "simplifyAst", { enumerable: true, get: () => simplifyAst });
Object.defineProperty(__exp, "solveEquation", { enumerable: true, get: () => solveEquation });
Object.defineProperty(__exp, "tryEvaluateSymbolic", { enumerable: true, get: () => tryEvaluateSymbolic });
});
__def("cas/matrix.ts", function(__req, __exp) {
const { rat, ratAdd, ratDiv, ratMul, ratSub, ratToNumber, ratToString, ratFromString } = __req("cas/rational.ts");
function cloneMat(m) {
return m.map((row) => row.map((v) => ({ n: v.n, d: v.d })));
}
function parseMatrixLiteral(raw) {
const s = raw.trim();
if (!s.startsWith("[[") || !s.endsWith("]]")) {
throw new SyntaxError("Matrix literal must use [[...],[...]] syntax");
}
let i = 1;
const rows = [];
const skipWs = () => {
while (i < s.length - 1 && /\s/.test(s[i] ?? "")) i++;
};
while (i < s.length - 1) {
skipWs();
if (s[i] !== "[") throw new SyntaxError('Expected "[" for matrix row');
i++;
const row = [];
while (i < s.length - 1) {
skipWs();
if (s[i] === "]") {
i++;
break;
}
const start = i;
while (i < s.length - 1 && s[i] !== "," && s[i] !== "]") i++;
const cell = s.slice(start, i).trim();
if (!cell) throw new SyntaxError("Empty matrix cell");
const frac = cell.split("/");
if (frac.length === 2) {
row.push(ratDiv(ratFromString(frac[0] ?? ""), ratFromString(frac[1] ?? "")));
} else if (frac.length === 1) {
row.push(ratFromString(cell));
} else {
throw new SyntaxError(`Invalid matrix entry: ${cell}`);
}
skipWs();
if (s[i] === ",") i++;
}
if (!row.length) throw new SyntaxError("Empty matrix row");
rows.push(row);
skipWs();
if (s[i] === ",") i++;
else break;
}
skipWs();
if (i !== s.length - 1 || !rows.length) throw new SyntaxError("Malformed matrix literal");
const cols = rows[0]?.length ?? 0;
for (const r of rows) {
if (r.length !== cols) throw new RangeError("Matrix rows must have equal length");
}
return rows;
}
function formatMatrix(m) {
return "[" + m.map((row) => "[" + row.map(ratToString).join(", ") + "]").join(", ") + "]";
}
function matTranspose(m) {
const rows = m.length;
const cols = m[0]?.length ?? 0;
const out = [];
for (let c = 0; c < cols; c++) {
const nr = [];
for (let r = 0; r < rows; r++) {
nr.push(m[r]?.[c] ?? rat(0n));
}
out.push(nr);
}
return out;
}
function matTrace(m) {
const n = m.length;
if (!n || (m[0]?.length ?? 0) !== n) throw new RangeError("Trace requires a square matrix");
let sum = rat(0n);
for (let i = 0; i < n; i++) sum = ratAdd(sum, m[i]?.[i] ?? rat(0n));
return sum;
}
function matAdd(a, b, sign = 1) {
if (a.length !== b.length || (a[0]?.length ?? 0) !== (b[0]?.length ?? 0)) {
throw new RangeError("Matrix dimensions do not match");
}
return a.map((row, r) => row.map((v, c) => (sign === 1 ? ratAdd : ratSub)(v, b[r]?.[c] ?? rat(0n))));
}
function matMul(a, b) {
const rows = a.length;
const inner = a[0]?.length ?? 0;
const cols = b[0]?.length ?? 0;
if (!rows || !cols || b.length !== inner) throw new RangeError("Incompatible matrix multiplication dimensions");
const out = [];
for (let r = 0; r < rows; r++) {
const rowOut = [];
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
function matDet(m) {
const n = m.length;
if (!n || (m[0]?.length ?? 0) !== n) throw new RangeError("Determinant requires a square matrix");
if (n > 8) throw new RangeError("Matrix size limit is 8x8");
const a = cloneMat(m);
let det = rat(1n);
for (let col = 0; col < n; col++) {
let pivot = -1;
for (let r = col; r < n; r++) {
if ((a[r]?.[col]?.n ?? 0n) !== 0n) {
pivot = r;
break;
}
}
if (pivot < 0) return rat(0n);
if (pivot !== col) {
const tmp = a[col];
a[col] = a[pivot];
a[pivot] = tmp;
det = ratMul(det, rat(-1n));
}
const pv = a[col][col];
det = ratMul(det, pv);
for (let r = col + 1; r < n; r++) {
const target = a[r][col];
if (target.n === 0n) continue;
const factor = ratDiv(target, pv);
for (let c = col; c < n; c++) {
a[r][c] = ratSub(a[r][c], ratMul(factor, a[col][c]));
}
}
}
return det;
}
function matInv(m) {
const n = m.length;
if (!n || (m[0]?.length ?? 0) !== n) throw new RangeError("Inverse requires a square matrix");
if (n > 8) throw new RangeError("Matrix size limit is 8x8");
const aug = cloneMat(m).map((row, r) => [
...row,
...Array.from({ length: n }, (_, c) => r === c ? rat(1n) : rat(0n))
]);
for (let col = 0; col < n; col++) {
let pivot = -1;
for (let r = col; r < n; r++) {
if ((aug[r]?.[col]?.n ?? 0n) !== 0n) {
pivot = r;
break;
}
}
if (pivot < 0) throw new RangeError("Matrix is singular (det = 0)");
if (pivot !== col) {
const tmp = aug[col];
aug[col] = aug[pivot];
aug[pivot] = tmp;
}
const pv = aug[col][col];
for (let c = 0; c < 2 * n; c++) {
aug[col][c] = ratDiv(aug[col][c], pv);
}
for (let r = 0; r < n; r++) {
if (r === col) continue;
const factor = aug[r][col];
if (factor.n === 0n) continue;
for (let c = 0; c < 2 * n; c++) {
aug[r][c] = ratSub(aug[r][c], ratMul(factor, aug[col][c]));
}
}
}
return aug.map((row) => row.slice(n));
}
function evalMatrixCommand(raw) {
const s = raw.trim();
const cmdM = s.match(/^(det|inv|transpose|trace)\s*\(([\s\S]+)\)$/i);
if (cmdM) {
const fn = (cmdM[1] ?? "").toLowerCase();
const m = parseMatrixLiteral(cmdM[2] ?? "");
if (fn === "det") {
const d = matDet(m);
return { ok: true, formatted: ratToString(d), numeric: ratToNumber(d) };
}
if (fn === "trace") {
const tr = matTrace(m);
return { ok: true, formatted: ratToString(tr), numeric: ratToNumber(tr) };
}
if (fn === "transpose") return { ok: true, formatted: formatMatrix(matTranspose(m)) };
return { ok: true, formatted: formatMatrix(matInv(m)) };
}
const matMulM = s.match(/^matmul\s*\(\s*(\[\[[\s\S]*?\]\])\s*,\s*(\[\[[\s\S]*?\]\])\s*\)$/i);
if (matMulM) {
return { ok: true, formatted: formatMatrix(matMul(parseMatrixLiteral(matMulM[1] ?? ""), parseMatrixLiteral(matMulM[2] ?? ""))) };
}
const binM = s.match(/^(\[\[[\s\S]*?\]\])\s*(\*|\+|\-)\s*(\[\[[\s\S]*?\]\])$/);
if (binM) {
const a = parseMatrixLiteral(binM[1] ?? "");
const op = binM[2];
const b = parseMatrixLiteral(binM[3] ?? "");
if (op === "*") return { ok: true, formatted: formatMatrix(matMul(a, b)) };
return { ok: true, formatted: formatMatrix(matAdd(a, b, op === "-" ? -1 : 1)) };
}
return null;
}

Object.defineProperty(__exp, "evalMatrixCommand", { enumerable: true, get: () => evalMatrixCommand });
Object.defineProperty(__exp, "formatMatrix", { enumerable: true, get: () => formatMatrix });
Object.defineProperty(__exp, "matAdd", { enumerable: true, get: () => matAdd });
Object.defineProperty(__exp, "matDet", { enumerable: true, get: () => matDet });
Object.defineProperty(__exp, "matInv", { enumerable: true, get: () => matInv });
Object.defineProperty(__exp, "matMul", { enumerable: true, get: () => matMul });
Object.defineProperty(__exp, "matTrace", { enumerable: true, get: () => matTrace });
Object.defineProperty(__exp, "matTranspose", { enumerable: true, get: () => matTranspose });
Object.defineProperty(__exp, "parseMatrixLiteral", { enumerable: true, get: () => parseMatrixLiteral });
});
__def("cas/index.ts", function(__req, __exp) {
const { rat, ratFromString, ratAdd, ratSub, ratMul, ratDiv, ratNeg, ratPow, ratEq, ratToNumber, ratToString, formatRationalDisplay, bigintGcd, bigintLcm, ratFactorial, ratChoose } = __req("cas/rational.ts");
const { tryEvaluateUnits, formatDimVec, mulDims, sameDims } = __req("cas/units.ts");
const { parseSymExpr, evalAst, simplifyAst, expandAst, diffAst, integrateAst, definiteIntegrateAst, solveEquation, formatAst, tryEvaluateSymbolic } = __req("cas/symbolic.ts");
const { evalMatrixCommand } = __req("cas/matrix.ts");
function fail(errorCode, formatted) {
return { ok: false, kind: "error", errorCode, formatted };
}
function normalizeArith(raw) {
return String(raw || "").trim().replace(/÷/g, "/").replace(/[−–]/g, "-").replace(/×/g, "*").replace(/(\d|\))\s*[xX]\s*(?=[+\-]?\d|\(|\.)/g, "$1*");
}
function tryEvaluateExactRational(exprRaw) {
const expr = normalizeArith(exprRaw);
if (!expr) return null;
if (/[A-Za-z_%]/.test(expr.replace(/gcd|lcm|ncr/gi, "").replace(/[eE][+-]?\d+/g, ""))) {
if (!/^(?:gcd|lcm|ncr)\s*\(/i.test(expr)) return null;
}
let i = 0;
const n = expr.length;
const skipWs = () => {
while (i < n && /\s/.test(expr[i] ?? "")) i++;
};
const parseExpr = () => parseAdd();
const parseAdd = () => {
let left = parseMul();
skipWs();
while (i < n && (expr[i] === "+" || expr[i] === "-")) {
const op = expr[i++];
const right = parseMul();
left = op === "+" ? ratAdd(left, right) : ratSub(left, right);
skipWs();
}
return left;
};
const parseMul = () => {
let left = parseUnary();
skipWs();
while (i < n && (expr[i] === "*" || expr[i] === "/")) {
const op = expr[i++];
const right = parseUnary();
left = op === "*" ? ratMul(left, right) : ratDiv(left, right);
skipWs();
}
return left;
};
const parseUnary = () => {
skipWs();
if (expr[i] === "+") {
i++;
return parseUnary();
}
if (expr[i] === "-") {
i++;
return ratNeg(parseUnary());
}
return parsePow();
};
const parsePow = () => {
const base = parsePostfix();
skipWs();
if (expr[i] === "^") {
i++;
const exp = parseUnary();
if (exp.d !== 1n) throw new RangeError("Fractional exponent requires float evaluator");
return ratPow(base, Number(exp.n));
}
return base;
};
const parsePostfix = () => {
let val = parsePrimary();
skipWs();
while (expr[i] === "!") {
i++;
if (val.d !== 1n || val.n < 0n || val.n > 50n) {
throw new RangeError("Factorial domain is integer 0..50");
}
val = rat(ratFactorial(Number(val.n)), 1n);
skipWs();
}
return val;
};
const parsePrimary = () => {
skipWs();
if (expr[i] === "(") {
i++;
const inner = parseExpr();
skipWs();
if (expr[i] !== ")") throw new SyntaxError("Expected closing parenthesis");
i++;
return inner;
}
const rest = expr.slice(i);
const fnM = rest.match(/^(gcd|lcm|ncr)\s*\(/i);
if (fnM) {
const fn = (fnM[1] ?? "").toLowerCase();
i += fnM[0].length;
const a = parseExpr();
skipWs();
if (expr[i] !== ",") throw new SyntaxError("Expected comma argument");
i++;
const b = parseExpr();
skipWs();
if (expr[i] !== ")") throw new SyntaxError("Expected closing parenthesis");
i++;
if (a.d !== 1n || b.d !== 1n) throw new RangeError(`${fn} requires integers`);
if (fn === "gcd") return rat(bigintGcd(a.n, b.n), 1n);
if (fn === "lcm") return rat(bigintLcm(a.n, b.n), 1n);
return rat(ratChoose(Number(a.n), Number(b.n)), 1n);
}
const numM = rest.match(/^(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/);
if (numM) {
i += numM[0].length;
return ratFromString(numM[0]);
}
throw new SyntaxError("Unexpected token");
};
try {
const val = parseExpr();
skipWs();
if (i !== n) return null;
const disp = formatRationalDisplay(val);
return {
ok: true,
kind: "rational",
formatted: disp.formatted,
exact: disp.exact,
numeric: disp.numeric,
value: disp.numeric
};
} catch (err) {
if (err instanceof RangeError) {
if (err.message.includes("Division by zero")) return fail("DIV_ZERO", "Division by zero");
if (err.message.includes("Factorial") || err.message.includes("nCr")) return fail("DOMAIN_ERROR", err.message);
return null;
}
return null;
}
}
function tryEvaluateFloat(exprRaw) {
const expr = normalizeArith(exprRaw);
const toks = [];
let i = 0;
while (i < expr.length) {
const c = expr[i] ?? "";
if (/\s/.test(c)) {
i++;
continue;
}
if (/[0-9.]/.test(c)) {
const m = expr.slice(i).match(/^(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/);
if (!m) return null;
toks.push({ t: "n", v: m[0] });
i += m[0].length;
continue;
}
if (/[A-Za-z_]/.test(c)) {
const m = expr.slice(i).match(/^[A-Za-z_][A-Za-z0-9_]*/);
if (!m) return null;
toks.push({ t: "id", v: m[0] });
i += m[0].length;
continue;
}
if ("+-*/^%()".includes(c)) {
toks.push({ t: "op", v: c });
i++;
continue;
}
return null;
}
if (!toks.length) return null;
let p = 0;
const peek = () => toks[p];
const take = () => toks[p++];
const pPrim = () => {
const tk = peek();
if (!tk) return NaN;
if (tk.t === "n") {
take();
return Number(tk.v);
}
if (tk.t === "id") {
take();
if (tk.v === "pi") return Math.PI;
if (tk.v === "e") return Math.E;
if (peek()?.v === "(") {
take();
const x = pAdd();
if (take()?.v !== ")") return NaN;
const fns = {
sin: Math.sin,
cos: Math.cos,
tan: Math.tan,
ln: Math.log,
log: Math.log10,
exp: Math.exp,
sqrt: Math.sqrt,
abs: Math.abs
};
const fn = fns[tk.v];
return fn ? fn(x) : NaN;
}
return NaN;
}
if (tk.t === "op" && tk.v === "(") {
take();
const v = pAdd();
return take()?.v === ")" ? v : NaN;
}
return NaN;
};
const pPow = () => {
const b = pPrim();
if (peek()?.v === "^") {
take();
return Math.pow(b, pUn());
}
return b;
};
const pUn = () => {
if (peek()?.v === "+") {
take();
return pUn();
}
if (peek()?.v === "-") {
take();
return -pUn();
}
return pPow();
};
const pMul = () => {
let v = pUn();
while (peek()?.v === "*" || peek()?.v === "/" || peek()?.v === "%") {
const op = take().v;
const r = pUn();
v = op === "*" ? v * r : op === "/" ? r === 0 ? NaN : v / r : r === 0 ? NaN : v % r;
}
return v;
};
const pAdd = () => {
let v = pMul();
while (peek()?.v === "+" || peek()?.v === "-") {
const op = take().v;
v = op === "+" ? v + pMul() : v - pMul();
}
return v;
};
const out = pAdd();
if (p !== toks.length || !Number.isFinite(out)) return null;
const clean = Math.abs(out) < 1e-13 ? 0 : Number(out.toPrecision(12));
if (!Number.isFinite(clean)) return null;
return { ok: true, kind: "numeric", value: clean, numeric: clean, formatted: String(clean) };
}
function evaluateCasExpression(raw, opts = {}) {
const s = String(raw || "").trim();
if (!s) return fail("EMPTY", "Empty expression");
if (opts.requireOperator) {
const hasTrigger = /[+\-*/^%xX×÷!()]|\b(?:to|in)\b|^(?:diff|integrate|expand|simplify|solve|det|inv|transpose|trace|matmul|gcd|lcm|ncr)\s*\(|\[\[/.test(s);
if (!hasTrigger) return fail("NO_OP", "");
}
const sym = tryEvaluateSymbolic(s);
if (sym) return sym;
try {
const mat = evalMatrixCommand(s);
if (mat) {
return { ok: true, kind: "matrix", formatted: mat.formatted, value: mat.numeric, numeric: mat.numeric };
}
} catch (err) {
return fail("MATRIX_ERROR", err instanceof Error ? err.message : "Matrix error");
}
const exact = tryEvaluateExactRational(s);
if (exact) return exact;
const unitRes = tryEvaluateUnits(s);
if (unitRes) return unitRes;
const flt = tryEvaluateFloat(s);
if (flt) return flt;
return fail("PARSE_ERROR", "Unsupported expression");
}

Object.defineProperty(__exp, "bigintGcd", { enumerable: true, get: () => bigintGcd });
Object.defineProperty(__exp, "bigintLcm", { enumerable: true, get: () => bigintLcm });
Object.defineProperty(__exp, "definiteIntegrateAst", { enumerable: true, get: () => definiteIntegrateAst });
Object.defineProperty(__exp, "diffAst", { enumerable: true, get: () => diffAst });
Object.defineProperty(__exp, "evalAst", { enumerable: true, get: () => evalAst });
Object.defineProperty(__exp, "evalMatrixCommand", { enumerable: true, get: () => evalMatrixCommand });
Object.defineProperty(__exp, "evaluateCasExpression", { enumerable: true, get: () => evaluateCasExpression });
Object.defineProperty(__exp, "expandAst", { enumerable: true, get: () => expandAst });
Object.defineProperty(__exp, "formatAst", { enumerable: true, get: () => formatAst });
Object.defineProperty(__exp, "formatDimVec", { enumerable: true, get: () => formatDimVec });
Object.defineProperty(__exp, "integrateAst", { enumerable: true, get: () => integrateAst });
Object.defineProperty(__exp, "mulDims", { enumerable: true, get: () => mulDims });
Object.defineProperty(__exp, "parseSymExpr", { enumerable: true, get: () => parseSymExpr });
Object.defineProperty(__exp, "rat", { enumerable: true, get: () => rat });
Object.defineProperty(__exp, "ratAdd", { enumerable: true, get: () => ratAdd });
Object.defineProperty(__exp, "ratChoose", { enumerable: true, get: () => ratChoose });
Object.defineProperty(__exp, "ratDiv", { enumerable: true, get: () => ratDiv });
Object.defineProperty(__exp, "ratEq", { enumerable: true, get: () => ratEq });
Object.defineProperty(__exp, "ratFactorial", { enumerable: true, get: () => ratFactorial });
Object.defineProperty(__exp, "ratFromString", { enumerable: true, get: () => ratFromString });
Object.defineProperty(__exp, "ratMul", { enumerable: true, get: () => ratMul });
Object.defineProperty(__exp, "ratNeg", { enumerable: true, get: () => ratNeg });
Object.defineProperty(__exp, "ratPow", { enumerable: true, get: () => ratPow });
Object.defineProperty(__exp, "ratSub", { enumerable: true, get: () => ratSub });
Object.defineProperty(__exp, "ratToNumber", { enumerable: true, get: () => ratToNumber });
Object.defineProperty(__exp, "ratToString", { enumerable: true, get: () => ratToString });
Object.defineProperty(__exp, "sameDims", { enumerable: true, get: () => sameDims });
Object.defineProperty(__exp, "simplifyAst", { enumerable: true, get: () => simplifyAst });
Object.defineProperty(__exp, "solveEquation", { enumerable: true, get: () => solveEquation });
Object.defineProperty(__exp, "tryEvaluateUnits", { enumerable: true, get: () => tryEvaluateUnits });
});
__def("features/timetable/layout-parser.js", function(__req, __exp) {
const DAY_PATTERNS = [
[/^(?:mon|mond|monda|monday)\.?$/i, 0],
[/^(?:tue|tues|tuesd|tuesda|tuesday)\.?$/i, 1],
[/^(?:wed|wedn|wedne|wednes|wednesd|wednesda|wednesday)\.?$/i, 2],
[/^(?:thu|thur|thurs|thursd|thursda|thursday)\.?$/i, 3],
[/^(?:fri|frid|frida|friday)\.?$/i, 4],
[/^(?:sat|satu|satur|saturd|saturda|saturday)\.?$/i, 5],
[/^(?:sun|sund|sunda|sunday)\.?$/i, 6],
[/^(?:一|周一|星期一|周1|星期1|礼拜一)$/, 0],
[/^(?:二|周二|星期二|周2|星期2|礼拜二)$/, 1],
[/^(?:三|周三|星期三|周3|星期3|礼拜三)$/, 2],
[/^(?:四|周四|星期四|周4|星期4|礼拜四)$/, 3],
[/^(?:五|周五|星期五|周5|星期5|礼拜五)$/, 4],
[/^(?:六|周六|星期六|周6|星期6|礼拜六)$/, 5],
[/^(?:日|天|周日|周天|星期日|星期天|礼拜日|礼拜天)$/, 6]
];
const STANDARD_DAY_RE = /^(?:mon|monday|tue|tues|tuesday|wed|wednesday|thu|thur|thurs|thursday|fri|friday|sat|saturday|sun|sunday)\.?$/i;
function isClippedDayToken(raw) {
const s = normalizeText(raw).replace(/\s+/g, '');
if (!/^[A-Za-z.]+$/.test(s)) return false;
return dayOf(s) >= 0 && !STANDARD_DAY_RE.test(s);
}
const TIME_RE = /^(\d{1,2})[:：.](\d{2})(?:\s*[-–—~至]\s*(\d{1,2})[:：.](\d{2}))?/;
const TEACHER_EN_TITLE_RE = /(?:^|\s)(?:mr|mrs|ms|miss|mx|dr|prof|sir|madam|coach|teacher)\.?\s+/i;
const TEACHER_ZH_SUFFIX_RE = /(?:老师|教师|教授|先生|女士)$/;
const COMMON_ZH_SURNAMES = '赵钱孙李周吴郑王冯陈褚卫蒋沈韩杨朱秦尤许何吕施张孔曹严华金魏陶姜戚谢邹喻柏水窦章云苏潘葛奚范彭郎鲁韦昌马苗凤花方俞任袁柳鲍史唐费廉岑薛雷贺倪汤滕殷罗毕郝邬安常乐于时傅皮卞齐康伍余元卜顾孟平黄和穆萧尹姚邵湛汪祁毛禹狄米贝明臧计伏成戴谈宋茅庞熊纪舒屈项祝董梁杜阮蓝闵席季麻强贾路娄危江童颜郭梅盛林刁钟徐邱骆高夏蔡田樊胡凌霍虞万支柯昝管卢莫经房裘缪干解应宗丁宣邓郁单杭洪包诸左石崔吉钮龚程嵇邢滑裴陆荣翁荀羊於惠甄曲家封芮羿储靳汲邴糜松井段富巫乌焦巴弓牧隗山谷车侯宓蓬全郗班仰秋仲伊宫宁仇栾暴甘钭厉戎祖武符刘景詹束龙叶幸司韶郜黎蓟薄印宿白怀蒲邰从鄂索咸籍赖卓蔺屠蒙池乔阴郁胥能苍双闻莘党翟谭贡劳逄姬申扶堵冉宰郦雍却璩桑桂濮牛寿通边扈燕冀郏浦尚农温别庄晏柴瞿阎充慕连茹习宦艾鱼容向古易慎戈廖庾终暨居衡步都耿满弘匡国文寇广禄阙东欧殳沃利蔚越夔隆师巩厍聂晁勾敖融冷辛阚那简饶空曾毋沙乜养鞠须丰巢关蒯相查后荆红游竺权逯盖益桓公';
const EXPLICIT_ROOM_EN_RE = /\b(?:(?:Science|Computer|Chem(?:istry)?|Bio(?:logy)?|Phys(?:ics)?|Music|Art|Language|Design|Comp(?:uter)?|Drama|Dance)\s+)?(?:Room|Rm\.?|Lab|Studio|Hall|Gym|Auditorium|Library|Bldg|Building|Floor|Fl\.?|Suite|Classroom|Wing)\s*[#:]?\s*(?:[A-Za-z]{1,3}[- ]?\d{1,4}[A-Za-z]?|\d{1,4}[A-Za-z]?|[A-Z])?\b/i;
const EXPLICIT_ROOM_ZH_RE = /(?:[\u4e00-\u9fa5]{1,6}(?:楼|栋|馆|堂|中心)\s*[A-Za-z]?\d{1,4}[A-Za-z]?|[\u4e00-\u9fa5]{0,4}(?:教室|实验室|机房|微机室|语音室|阶梯教室|报告厅|体育馆|操场|图书馆|音乐室|美术室|画室|舞蹈房)\s*[A-Za-z]?\d{0,4}|(?:教室|实验室|机房|地点|课室)[：:\s]*[A-Za-z0-9\u4e00-\u9fa5\-]{1,14}|[A-Za-z]?\d{2,4}室)/;
const CAMPUS_ROOM_RE = /^[a-z]{2,4}\s+\d{2,4}(?:\s+[A-Za-z\u4e00-\u9fa5][A-Za-z\u4e00-\u9fa5\s\-]{0,36})?$/i;
const ROOM_CONT_RE = /^(?:(?:Zhong\s+)?Xing\s+B(?:uilding)?|Building|Bldg\.?|Hall|Center|Centre|Wing|Lab|Floor|楼|栋|馆|中心|教室|实验室)$/i;
const COMPACT_ROOM_RE = /^(?:[A-GHJ-NP-Z]\d{2,4}[A-Za-z]?|[A-Za-z]{1,2}-\d{2,4}[A-Za-z]?|\d{1,2}F[- ]?\d{2,3}|#\d{2,4}|(?:Rm|RM|Fl|FL|LT|ZT|XM|ZX)\d{2,4})$/;
const COURSE_CODE_NOISE_RE = /^(?:AP|IB|HL|SL|Honors?|Regular|Standard)$/i;
const SUBJECT_WORD_STOPLIST = new Set([
'honors', 'honor', 'standard', 'regular', 'language', 'literature',
'biology', 'chemistry', 'physics', 'english', 'chinese', 'spanish',
'french', 'german', 'japanese', 'history', 'geography', 'geometry',
'algebra', 'calculus', 'statistics', 'economics', 'psychology',
'basketball', 'volleyball', 'football', 'swimming', 'tennis',
'music', 'arts', 'art', 'drama', 'dance', 'computer', 'science',
'introduction', 'a-level', 'ap', 'ib', 'cas', 'tok', 'theory',
'world', 'modern', 'studio', 'seminar', 'studies', 'pe', 'writing'
]);
const OCR_WEEK_A_STAMP_RE = /(?:^|\s)(?:[围图固国早甲])(?:\s*[)\]])?(?=\s|$)/;
const OCR_WEEK_B_STAMP_RE = /(?:^|\s)(?:[园四又欢])(?:\s*[)\]])?(?=\s|$)/;
function normalizeText(raw) {
return String(raw ?? '')
.replace(/\u00a0/g, ' ')
.replace(/\s+/g, ' ')
.replace(/([\u4e00-\u9fa5])\s+(?=[\u4e00-\u9fa5\d])/g, '$1')
.replace(/\s*([（(])\s*/g, ' $1')
.replace(/\s*([）)])\s*/g, '$1 ')
.replace(/\s*([，,、])\s*/g, '$1 ')
.trim();
}
function dayOf(raw) {
const s = normalizeText(raw).replace(/\s+/g, '');
for (const [re, idx] of DAY_PATTERNS) {
if (re.test(s)) return idx;
}
return -1;
}
function parseTimeRange(raw) {
const m = normalizeText(raw).match(TIME_RE);
if (!m) return null;
const h1 = Number(m[1]);
const m1 = Number(m[2]);
if (h1 > 23 || m1 > 59) return null;
const start = `${String(h1).padStart(2, '0')}:${String(m1).padStart(2, '0')}`;
let end = '';
if (m[3] !== undefined && m[3] !== '') {
const h2 = Number(m[3]);
const m2 = Number(m[4] || '00');
if (h2 <= 23 && m2 <= 59) {
end = `${String(h2).padStart(2, '0')}:${String(m2).padStart(2, '0')}`;
}
}
return { start, end };
}
function extractWeek(raw) {
const s = normalizeText(raw);
if (!s) return { week: '', rest: '' };
let week = '';
let rest = s;
if (/(?:^|\s|[(\[])(?:单|单周|week\s*a|odd)(?=\s|[)\]]|$)/i.test(s) || OCR_WEEK_A_STAMP_RE.test(s)) {
week = 'A';
rest = s
.replace(/(?:^|\s)[(\[]?(?:单周|单|week\s*a|odd)[)\]]?(?=\s|$)/gi, ' ')
.replace(/(?:^|\s)[围图固国早甲](?:\s*[)\]])?(?=\s|$)/g, ' ');
} else if (/(?:^|\s|[(\[])(?:双|双周|week\s*b|even)(?=\s|[)\]]|$)/i.test(s) || OCR_WEEK_B_STAMP_RE.test(s)) {
week = 'B';
rest = s
.replace(/(?:^|\s)[(\[]?(?:双周|双|week\s*b|even)[)\]]?(?=\s|$)/gi, ' ')
.replace(/(?:^|\s)[园四又欢](?:\s*[)\]])?(?=\s|$)/g, ' ');
}
return { week, rest: normalizeText(rest) };
}
function extractRoom(raw) {
const s = normalizeText(raw);
if (!s) return null;
const atMatch = s.match(/^(.*?)\s+@([A-Za-z0-9\u4e00-\u9fa5][A-Za-z0-9\u4e00-\u9fa5\- .]{0,18})$/);
if (atMatch && !COURSE_CODE_NOISE_RE.test(atMatch[2].trim())) {
return { room: atMatch[2].trim(), rest: atMatch[1].trim() };
}
const parenMatch = s.match(/^(.*?)\s*[(\[（【]([^()\[\]（）【】]{1,22})[)\]）】]\s*$/);
if (parenMatch) {
const inner = parenMatch[2].trim();
if (!COURSE_CODE_NOISE_RE.test(inner) && /^(?:A|B|Odd|Even|单|双)$/i.test(inner) === false) {
if (EXPLICIT_ROOM_EN_RE.test(inner) || EXPLICIT_ROOM_ZH_RE.test(inner) || COMPACT_ROOM_RE.test(inner) || /^\d{3,4}[A-Za-z]?$/.test(inner)) {
return { room: inner.replace(/^(?:教室|Room|Rm\.?)[：:\s]+/i, '').trim(), rest: parenMatch[1].trim() };
}
}
}
const zhMatch = s.match(EXPLICIT_ROOM_ZH_RE);
if (zhMatch) {
const rm = zhMatch[0].replace(/^(?:教室|实验室|机房|地点|课室)[：:\s]+/, '').trim();
const rest = normalizeText(s.replace(zhMatch[0], ' '));
return { room: rm, rest };
}
if (CAMPUS_ROOM_RE.test(s)) {
return { room: s, rest: '' };
}
const enMatch = s.match(EXPLICIT_ROOM_EN_RE);
if (enMatch && /\S/.test(enMatch[0])) {
const rm = enMatch[0].replace(/^(?:Room|Classroom)[：:\s]+/i, '').trim();
const rest = normalizeText(s.replace(enMatch[0], ' '));
return { room: rm, rest };
}
if (COMPACT_ROOM_RE.test(s)) {
return { room: s.replace(/^#/, ''), rest: '' };
}
const tokens = s.split(/\s+/);
if (tokens.length >= 2) {
const tail = tokens[tokens.length - 1];
if (COMPACT_ROOM_RE.test(tail)) {
return { room: tail.replace(/^#/, ''), rest: tokens.slice(0, -1).join(' ') };
}
}
return null;
}
function extractTeacher(raw, knownSubjects, opts = {}) {
const s = normalizeText(raw);
if (!s || s.length > 44) return null;
if (knownSubjects && knownSubjects.has(s.toLowerCase())) return null;
const inlineEn = s.match(/^(.*?)\s+((?:mr|mrs|ms|miss|mx|dr|prof|coach|teacher)\.?\s+[A-Za-z][A-Za-z.'\- ]{0,24})$/i);
if (inlineEn) {
return { teacher: inlineEn[2].trim(), rest: inlineEn[1].trim() };
}
if (TEACHER_EN_TITLE_RE.test(` ${s}`)) {
return { teacher: s, rest: '' };
}
if (TEACHER_ZH_SUFFIX_RE.test(s) && s.length <= 8) {
return { teacher: s, rest: '' };
}
const inlineZh = s.match(/^(.*?)\s+([\u4e00-\u9fa5]{1,3}(?:老师|教师|教授|先生|女士))$/);
if (inlineZh) {
return { teacher: inlineZh[2].trim(), rest: inlineZh[1].trim() };
}
if (/^[\u4e00-\u9fa5]{2,3}$/.test(s) && COMMON_ZH_SURNAMES.includes(s[0])) {
return { teacher: s, rest: '' };
}
if (opts.allowUntitledLatin !== false && /^[A-Z][a-z.'\-]+(?:\s+[A-Z][a-z.'\-]+){1,2}$/.test(s)) {
const words = s.toLowerCase().split(/\s+/);
if (!words.some((w) => SUBJECT_WORD_STOPLIST.has(w))) {
return { teacher: s, rest: '' };
}
}
return null;
}
function buildKnownSubjectSet(knownSubjects = []) {
const set = new Set([
'math', 'mathematics', 'english', 'chinese', 'physics', 'chemistry', 'biology',
'history', 'geography', 'economics', 'art', 'music', 'pe', 'computer science',
'calculus', 'ap calculus', 'ap physics', 'ap chemistry', 'ap biology', 'psychology',
'数学', '语文', '英语', '物理', '化学', '生物', '历史', '地理', '政治', '体育', '音乐', '美术', '计算机', '信息', '微积分', '经济'
]);
for (const s of knownSubjects) {
if (!s) continue;
if (typeof s === 'string') set.add(s.toLowerCase().trim());
else {
if (s.name) set.add(String(s.name).toLowerCase().trim());
if (s.nameZh) set.add(String(s.nameZh).toLowerCase().trim());
if (s.code) set.add(String(s.code).toLowerCase().trim());
}
}
return set;
}
function stitchWrappedLines(lines) {
const cleaned = lines
.map((ln) => normalizeText(ln))
.filter((clean) => clean && !/^[\d\s.()\-/:]+$/.test(clean) && dayOf(clean) < 0);
const stitched = [];
for (let i = 0; i < cleaned.length; i++) {
let cur = cleaned[i];
if (i + 1 < cleaned.length) {
const next = cleaned[i + 1];
if ((/^[a-z]{2,4}\s+\d{2,4}\b/i.test(cur) || Boolean(extractRoom(cur))) && ROOM_CONT_RE.test(next)) {
cur = `${cur} ${next}`;
i++;
} else if (
TEACHER_EN_TITLE_RE.test(` ${cur}`) &&
cur.split(/\s+/).length <= 3 &&
/^[A-Z][a-z.'\-]{1,18}$/.test(next) &&
!SUBJECT_WORD_STOPLIST.has(next.toLowerCase()) &&
!/^(?:Odd|Even)$/i.test(next) &&
dayOf(next) < 0 &&
!extractRoom(next)
) {
cur = `${cur} ${next}`;
i++;
}
}
stitched.push(cur);
}
return stitched;
}
function splitCellSegments(lines) {
const blocks = [];
let cur = [];
for (const clean of stitchWrappedLines(lines)) {
cur.push(clean);
if (extractRoom(clean)) {
blocks.push(cur);
cur = [];
}
}
if (cur.length) blocks.push(cur);
return blocks;
}
function classifyCellLines(blockLines, knownSubjectSet) {
let week = '';
let room = '';
let teacher = '';
const keptLines = [];
for (let idx = 0; idx < blockLines.length; idx++) {
const wk = extractWeek(blockLines[idx]);
if (wk.week && !week) week = wk.week;
let txt = wk.rest;
if (!txt) continue;
const rm = extractRoom(txt);
if (rm) {
if (!room) room = rm.room;
txt = rm.rest;
}
if (txt) {
const allowUntitledLatin = idx > 0 && blockLines.length >= 2;
const tc = extractTeacher(txt, knownSubjectSet, { allowUntitledLatin });
if (tc) {
if (!teacher) teacher = tc.teacher;
txt = tc.rest;
}
}
if (txt) {
keptLines.push({ text: txt, origIdx: idx });
}
}
if (!keptLines.length && !teacher && !room) return null;
const zhSubject = keptLines.find((l) => /[\u4e00-\u9fa5]/.test(l.text) && !/[A-Za-z]/.test(l.text));
const anyZh = keptLines.find((l) => /[\u4e00-\u9fa5]/.test(l.text));
const enLines = keptLines.filter((l) => /[A-Za-z]/.test(l.text)).map((l) => l.text);
const subject = zhSubject?.text || anyZh?.text || enLines[0] || keptLines[0]?.text || '';
const subjectEn = (zhSubject || anyZh) ? (enLines.find((e) => e !== subject) || '') : '';
const leftovers = keptLines.filter((l) => l.text !== subject && l.text !== subjectEn);
return {
subject,
subjectEn,
teacher,
room,
week: week || 'all',
leftovers,
blockLines,
source: blockLines.join(' | ')
};
}
function extractImmutableTokens(raw) {
const s = normalizeText(raw);
if (!s) return '';
const tokens = [];
const xianMatches = s.match(/限\s*\d+/g) || [];
for (const m of xianMatches) tokens.push(m.replace(/\s+/g, ''));
const levelMatches = s.match(/\b(?:AB|BC|HL|SL|AP|IB|III|II|IV|I|V)\b/gi) || [];
for (const m of levelMatches) tokens.push(m.toUpperCase());
const cleaned = s.replace(/限\s*\d+/g, ' ');
const numMatches = cleaned.match(/\d+/g) || [];
for (const m of numMatches) tokens.push(`#${m}`);
return tokens.sort().join('|');
}
function addReviewReason(ls, reason) {
if (!ls.reviewReasons) ls.reviewReasons = [];
if (!ls.reviewReasons.includes(reason)) ls.reviewReasons.push(reason);
ls.reviewRequired = true;
}
function glitchSkeleton(text) {
let out = normalizeText(text).toLowerCase();
for (let pass = 0; pass < 3; pass++) {
out = out.replace(/([a-z])([015])([a-z])/g, (_, a, d, b) => {
if (d === '0') return `${a}o${b}`;
if (d === '5') return `${a}s${b}`;
return `${a}i${b}`;
});
}
return out;
}
function glitchSkeletonAlt(text) {
let out = normalizeText(text).toLowerCase();
for (let pass = 0; pass < 3; pass++) {
out = out.replace(/([a-z])([015])([a-z])/g, (_, a, d, b) => {
if (d === '0') return `${a}o${b}`;
if (d === '5') return `${a}s${b}`;
return `${a}l${b}`;
});
}
return out;
}
function canonicalSkeleton(text) {
return normalizeText(text).toLowerCase();
}
function matchConfirmedLeftover(ls, field, vocabSet) {
if (ls[field] || !ls.leftovers?.length) return;
for (let i = ls.leftovers.length - 1; i >= 0; i--) {
const cand = ls.leftovers[i].text;
if (!vocabSet.has(cand.toLowerCase())) continue;
ls[field] = cand;
ls.leftovers.splice(i, 1);
return;
}
}
function promotePositionalRoomSlot(ls, knownSubjectSet, confirmedRooms) {
if (ls.room || !ls.blockLines || ls.blockLines.length < 2) return;
const lastIdx = ls.blockLines.length - 1;
const lastText = normalizeText(extractWeek(ls.blockLines[lastIdx]).rest);
const isLeftover = ls.leftovers?.some((l) => l.origIdx === lastIdx && l.text === lastText);
const fallbackOk = !ls.teacher && ls.subject !== lastText && !knownSubjectSet.has(lastText.toLowerCase());
const candidate = isLeftover ? lastText : (fallbackOk ? lastText : '');
if (!candidate || candidate.length > 22 || /^[\W_]+$/.test(candidate) || COURSE_CODE_NOISE_RE.test(candidate)) return;
if (!isLeftover && !/\d|[-#]/.test(candidate)) return;
ls.room = candidate;
if (ls.leftovers) ls.leftovers = ls.leftovers.filter((l) => l.origIdx !== lastIdx);
if (ls.subjectEn === candidate) ls.subjectEn = '';
confirmedRooms.add(candidate.toLowerCase());
}
function buildUnclippedVocabIndex(lessons) {
const fullRooms = new Map();
const fullTeachers = [];
const fullSubjects = [];
const teacherToSubjects = new Map();
const subjectFreq = new Map();
for (const ls of lessons) {
if (ls.subject && !/[A-Za-z][015][A-Za-z]/.test(ls.subject)) {
const k = ls.subject.toLowerCase();
const prev = subjectFreq.get(k);
subjectFreq.set(k, { name: prev?.name || ls.subject, count: (prev?.count || 0) + 1 });
}
if (ls._clippedCol) continue;
if (ls.room) {
const rmLow = ls.room.toLowerCase();
if (!fullRooms.has(rmLow) || ls.room.length > fullRooms.get(rmLow).length) fullRooms.set(rmLow, ls.room);
}
if (ls.teacher && !fullTeachers.some((t) => t.toLowerCase() === ls.teacher.toLowerCase())) fullTeachers.push(ls.teacher);
if (ls.subject && !fullSubjects.some((s) => s.toLowerCase() === ls.subject.toLowerCase())) fullSubjects.push(ls.subject);
if (ls.teacher && ls.subject) {
const tk = ls.teacher.toLowerCase();
if (!teacherToSubjects.has(tk)) teacherToSubjects.set(tk, new Set());
teacherToSubjects.get(tk).add(ls.subject);
}
}
return { fullRoomList: Array.from(fullRooms.values()), fullTeachers, fullSubjects, teacherToSubjects, subjectFreq };
}
function recoverClippedColumnTokens(ls, idx) {
if (!ls._clippedCol) return;
if (ls.room) {
const rmLock = extractImmutableTokens(ls.room);
const prefixM = ls.room.match(/^([a-z]{2,4}\s+\d{2,4})\b/i);
const needle = prefixM ? prefixM[1].toLowerCase() : ls.room.toLowerCase();
const hits = Array.from(new Set(idx.fullRoomList.filter(
(r) => r.toLowerCase().startsWith(needle) && r.length > ls.room.length && extractImmutableTokens(r) === rmLock
)));
if (hits.length === 1) ls.room = hits[0];
}
if (ls.teacher && ls.teacher.length >= 4) {
const tcLow = ls.teacher.toLowerCase();
const hits = idx.fullTeachers.filter((t) => t.toLowerCase().startsWith(tcLow) && t.length > ls.teacher.length);
if (hits.length === 1) ls.teacher = hits[0];
}
if (ls.subject && ls.subject.length >= 3) {
const subLow = ls.subject.toLowerCase();
const subLock = extractImmutableTokens(ls.subject);
const matchesSub = (s) => s.toLowerCase().startsWith(subLow) && s.length > ls.subject.length && (!subLock || extractImmutableTokens(s) === subLock);
const teacherSubs = ls.teacher ? Array.from(idx.teacherToSubjects.get(ls.teacher.toLowerCase()) || []) : [];
const scopedHits = teacherSubs.filter(matchesSub);
const chosen = scopedHits.length === 1 ? scopedHits : idx.fullSubjects.filter(matchesSub);
if (chosen.length === 1) ls.subject = chosen[0];
}
}
function repairSubjectOcrGlitches(ls, subjectFreq, lessonCount) {
if (!ls.subject || !/(?:[A-Za-z]{2,}[015][A-Za-z]|[A-Za-z][015][A-Za-z]{2,})/.test(ls.subject)) return;
const lock = extractImmutableTokens(ls.subject.replace(/([A-Za-z])[015]([A-Za-z])/g, '$1$2'));
const sk1 = glitchSkeleton(ls.subject);
const sk2 = glitchSkeletonAlt(ls.subject);
const minCount = lessonCount <= 4 ? 1 : 2;
const candidates = [];
for (const entry of subjectFreq.values()) {
if (entry.count < minCount || extractImmutableTokens(entry.name) !== lock) continue;
const cSk = canonicalSkeleton(entry.name);
if (cSk === sk1 || cSk === sk2) candidates.push(entry);
}
if (candidates.length === 1 && candidates[0].name !== ls.subject) {
ls.subject = candidates[0].name;
addReviewReason(ls, 'script_repair');
}
}
function recoverAbWeekPairStamps(lessons) {
for (const row of lessons) {
const pair = lessons.filter((r) => r.day === row.day && r.periodIndex === row.periodIndex);
if (pair.length !== 2 || pair.some((r) => (r.week || 'all') !== 'all')) continue;
const wkA = OCR_WEEK_A_STAMP_RE.test(pair[0].source) ? 'A' : (OCR_WEEK_B_STAMP_RE.test(pair[0].source) ? 'B' : '');
const wkB = OCR_WEEK_A_STAMP_RE.test(pair[1].source) ? 'A' : (OCR_WEEK_B_STAMP_RE.test(pair[1].source) ? 'B' : '');
if (!wkA && !wkB) continue;
pair[0].week = wkA || (wkB === 'A' ? 'B' : 'A');
pair[1].week = wkB || (pair[0].week === 'A' ? 'B' : 'A');
}
}
function applyDynamicConsensus(lessons, knownSubjectSet) {
if (!lessons.length) return;
const confirmedRooms = new Set();
const confirmedTeachers = new Set();
let multiLineCells = 0;
let lastLineIsRoom = 0;
for (const ls of lessons) {
if (ls.room) confirmedRooms.add(ls.room.toLowerCase());
if (ls.teacher) confirmedTeachers.add(ls.teacher.toLowerCase());
if (ls.blockLines && ls.blockLines.length >= 2) {
multiLineCells++;
const last = ls.blockLines[ls.blockLines.length - 1];
if (extractRoom(last) || (ls.room && last.toLowerCase().includes(ls.room.toLowerCase()))) lastLineIsRoom++;
}
}
const roomSlotDominant = multiLineCells >= 2 && lastLineIsRoom / multiLineCells >= 0.45;
for (const ls of lessons) {
matchConfirmedLeftover(ls, 'room', confirmedRooms);
matchConfirmedLeftover(ls, 'teacher', confirmedTeachers);
if (roomSlotDominant) promotePositionalRoomSlot(ls, knownSubjectSet, confirmedRooms);
ls.note = (ls.leftovers || []).map((l) => l.text).join(' · ');
delete ls.leftovers;
delete ls.blockLines;
}
const vocabIdx = buildUnclippedVocabIndex(lessons);
for (const ls of lessons) {
recoverClippedColumnTokens(ls, vocabIdx);
delete ls._clippedCol;
repairSubjectOcrGlitches(ls, vocabIdx.subjectFreq, lessons.length);
}
recoverAbWeekPairStamps(lessons);
}
function mergeSplitLessons(lessons) {
const merged = [];
for (const ls of lessons) {
const existing = merged.find((a) => {
if (a.day !== ls.day || a.periodIndex !== ls.periodIndex) return false;
const w1 = a.week || 'all';
const w2 = ls.week || 'all';
return (w1 === w2 || w1 === 'all' || w2 === 'all') && ((!a.teacher || !a.room) !== (!ls.teacher || !ls.room));
});
if (existing) {
if (!existing.subject && ls.subject) existing.subject = ls.subject;
if (!existing.subjectEn && ls.subjectEn) existing.subjectEn = ls.subjectEn;
if (!existing.teacher && ls.teacher) existing.teacher = ls.teacher;
if (!existing.room && ls.room) existing.room = ls.room;
if (!existing.note && ls.note) existing.note = ls.note;
if (existing.week === 'all' && ls.week && ls.week !== 'all') existing.week = ls.week;
if ((ls.periodSpan || 1) > (existing.periodSpan || 1)) existing.periodSpan = ls.periodSpan;
if (!existing.detectedColorHex && ls.detectedColorHex) existing.detectedColorHex = ls.detectedColorHex;
if (!existing.bbox && ls.bbox) existing.bbox = ls.bbox;
if (Array.isArray(ls.reviewReasons)) {
for (const r of ls.reviewReasons) addReviewReason(existing, r);
}
if (ls.minTokenConfidence != null && (existing.minTokenConfidence == null || ls.minTokenConfidence < existing.minTokenConfidence)) {
existing.minTokenConfidence = ls.minTokenConfidence;
}
if (ls.cellConfidence != null && (existing.cellConfidence == null || ls.cellConfidence < existing.cellConfidence)) {
existing.cellConfidence = ls.cellConfidence;
}
if (ls.reviewRequired) existing.reviewRequired = true;
} else {
merged.push(ls);
}
}
merged.sort((a, b) => a.day - b.day || a.periodIndex - b.periodIndex || (a.week || '').localeCompare(b.week || ''));
return merged;
}
function clusterLinesByY(cellItems) {
const lines = [];
const sorted = cellItems.slice().sort((a, b) => a.y - b.y || a.x - b.x);
for (const it of sorted) {
const hit = lines.find((ln) => Math.abs(ln.y - it.y) < Math.max(5.5, (it.h || 10) * 0.48));
if (hit) hit.items.push(it);
else lines.push({ y: it.y, items: [it] });
}
for (const ln of lines) {
ln.items.sort((a, b) => a.x - b.x);
ln.text = normalizeText(ln.items.map((x) => x.s).join(' '));
}
lines.sort((a, b) => a.y - b.y);
return lines.map((l) => l.text);
}
function detectHeaderRoom(items, headerBoundaryY) {
const topLines = clusterLinesByY(items.filter((it) => it.y <= headerBoundaryY));
for (const line of topLines) {
if (/(?:Homeroom|Class(?:room)?|Room|Rm|教室|班级)[：:\s]/i.test(line)) {
const rm = extractRoom(line);
if (rm?.room) return rm.room;
}
}
return '';
}
function computeCellConfidence(cellItems) {
const confItems = (cellItems || []).filter((it) => Number.isFinite(Number(it?.confidence)));
if (!confItems.length) return { minTokenConfidence: null, cellConfidence: null };
let minConf = Infinity;
let weightedSum = 0;
let totalWeight = 0;
for (const it of confItems) {
const c = Number(it.confidence);
if (c < minConf) minConf = c;
const w = Math.max(1, String(it.s || '').replace(/\s+/g, '').length);
weightedSum += c * w;
totalWeight += w;
}
return {
minTokenConfidence: Math.round(minConf),
cellConfidence: totalWeight > 0 ? Math.round(weightedSum / totalWeight) : Math.round(minConf)
};
}
function isNeutralHex(hex) {
const m = String(hex || '').match(/^#([0-9a-f]{6})$/i);
if (!m) return true;
const n = parseInt(m[1], 16);
const r = (n >> 16) & 255;
const g = (n >> 8) & 255;
const b = n & 255;
if (r > 246 && g > 246 && b > 246) return true;
return Math.max(r, g, b) - Math.min(r, g, b) < 16;
}
function matchColorCard(cards, x0, y0, x1, y1) {
if (!cards?.length) return null;
const cx = (x0 + x1) * 0.5;
const cy = (y0 + y1) * 0.5;
let best = null;
let bestArea = Infinity;
for (const card of cards) {
if (cx >= card.x0 - 2 && cx <= card.x1 + 2 && cy >= card.y0 - 2 && cy <= card.y1 + 2) {
const area = Math.max(1, (card.x1 - card.x0) * (card.y1 - card.y0));
if (area < bestArea) {
bestArea = area;
best = card;
}
}
}
return best;
}
function hasAnyBoundaryRule(hSegments, y) {
if (!hSegments?.length) return false;
return hSegments.some((s) => Math.abs(s.y - y) <= 8);
}
function hasHorizontalDividerBetween(hSegments, x0, x1, y) {
if (!hSegments?.length || x1 <= x0) return false;
const width = x1 - x0;
const spans = [];
for (const s of hSegments) {
if (Math.abs(s.y - y) > 8) continue;
const ox0 = Math.max(x0, s.x0);
const ox1 = Math.min(x1, s.x1);
if (ox1 > ox0) spans.push([ox0, ox1]);
}
if (!spans.length) return false;
spans.sort((a, b) => a[0] - b[0]);
let covered = 0;
let cur0 = spans[0][0];
let cur1 = spans[0][1];
for (let i = 1; i < spans.length; i++) {
if (spans[i][0] <= cur1 + 2) {
cur1 = Math.max(cur1, spans[i][1]);
} else {
covered += cur1 - cur0;
cur0 = spans[i][0];
cur1 = spans[i][1];
}
}
covered += cur1 - cur0;
return covered / width >= 0.6;
}
function attachCellTelemetry(parsed, pageNum, box, cellItems, cards, span = 1) {
const { minTokenConfidence, cellConfidence } = computeCellConfidence(cellItems);
const card = matchColorCard(cards, box.x0, box.y0, box.x1, box.y1);
const hex = card?.hex && !isNeutralHex(card.hex) ? String(card.hex).toLowerCase() : '';
parsed.periodSpan = span;
parsed.bbox = {
page: pageNum,
x0: Math.round(box.x0),
y0: Math.round(box.y0),
x1: Math.round(box.x1),
y1: Math.round(box.y1)
};
parsed.detectedColorHex = hex;
parsed.minTokenConfidence = minTokenConfidence;
parsed.cellConfidence = cellConfidence;
parsed.reviewReasons = [];
parsed.reviewRequired = false;
if (span > 1) addReviewReason(parsed, 'merged_span');
if (cellConfidence !== null && (minTokenConfidence < 78 || cellConfidence < 84)) {
addReviewReason(parsed, 'low_confidence');
}
return parsed;
}
function detectPageWeekdayAxes(items, minX, spanW) {
const yBands = [];
for (const it of items.filter((it) => it.s.length <= 24 && dayOf(it.s) >= 0)) {
const band = yBands.find((b) => Math.abs(b.y - it.y) <= 14);
if (band) band.items.push(it);
else yBands.push({ y: it.y, items: [it] });
}
let topDays = [];
for (const b of yBands) {
const uniq = [];
for (const it of b.items) {
const d = dayOf(it.s);
if (d >= 0 && !uniq.some((u) => u.day === d)) uniq.push({ day: d, x: it.x + it.w * 0.5, y: it.y, clipped: isClippedDayToken(it.s) });
}
if (uniq.length > topDays.length) topDays = uniq;
}
topDays.sort((a, b) => a.day - b.day);
const leftDays = [];
for (const it of items) {
if (it.x > minX + spanW * 0.25 || it.s.length > 24) continue;
const d = dayOf(it.s);
if (d >= 0 && !leftDays.some((x) => x.day === d)) leftDays.push({ day: d, x: it.x + it.w * 0.5, y: it.y });
}
leftDays.sort((a, b) => a.y - b.y);
return { topDays, leftDays, transposed: leftDays.length >= 3 && topDays.length < 3 };
}
function parseTransposedTimetableGrid(items, leftDays, bounds, knownSubjectSet, pageNum, cards) {
const { minX, maxX, minY, maxY, spanW, spanH } = bounds;
const periodHeaders = items
.filter((it) => it.y <= minY + spanH * 0.3 && (TIME_RE.test(it.s) || /^(?:Period\s*|P|第)?\d{1,2}节?$/i.test(it.s)))
.sort((a, b) => a.x - b.x)
.map((it, idx) => {
const tm = parseTimeRange(it.s);
const num = it.s.match(/\d{1,2}/)?.[0];
return { index: num && !tm ? Number(num) : idx + 1, x: it.x + it.w * 0.5, start: tm?.start || '', end: tm?.end || '' };
});
if (!periodHeaders.length) return { lessons: [], periods: [], defaultRoom: '', transposed: true };
const colBoxes = periodHeaders.map((ph, i) => {
const step = periodHeaders.length > 1 ? (periodHeaders[1].x - periodHeaders[0].x) / 2 : spanW * 0.1;
return { ...ph, left: i === 0 ? Math.max(minX, ph.x - step) : (periodHeaders[i - 1].x + ph.x) / 2, right: i === periodHeaders.length - 1 ? Math.min(maxX, ph.x + step) : (ph.x + periodHeaders[i + 1].x) / 2 };
});
const rowBoxes = leftDays.map((ld, i) => {
const step = leftDays.length > 1 ? (leftDays[1].y - leftDays[0].y) / 2 : 40;
return { day: ld.day, top: i === 0 ? Math.max(minY, ld.y - step) : (leftDays[i - 1].y + ld.y) / 2, bottom: i === leftDays.length - 1 ? maxY + 2 : (ld.y + leftDays[i + 1].y) / 2 };
});
const lessons = [];
for (const rb of rowBoxes) {
for (const cb of colBoxes) {
const cellItems = items.filter((it) => it.x >= cb.left && it.x < cb.right && it.y >= rb.top && it.y < rb.bottom && dayOf(it.s) < 0);
if (!cellItems.length) continue;
for (const blk of splitCellSegments(clusterLinesByY(cellItems))) {
const parsed = classifyCellLines(blk, knownSubjectSet);
if (!parsed) continue;
Object.assign(parsed, { day: rb.day, periodIndex: cb.index, start: cb.start, end: cb.end, parseMethod: 'transposed-grid' });
attachCellTelemetry(parsed, pageNum, { x0: cb.left, y0: rb.top, x1: cb.right, y1: rb.bottom }, cellItems, cards, 1);
lessons.push(parsed);
}
}
}
return {
lessons,
periods: colBoxes.map((c) => ({ index: c.index, start: c.start, end: c.end })).filter((p) => p.start),
defaultRoom: detectHeaderRoom(items, leftDays[0].y - 10),
transposed: true
};
}
function nearestPeriodNum(periodNumbers, y) {
return periodNumbers.reduce((best, p) => (!best || Math.abs(p.y - y) < Math.abs(best.y - y) ? p : best), null);
}
function buildStandardRowBands(items, bounds, headerY, hLines) {
const { minX, maxY, spanW } = bounds;
const timeAnchors = items
.filter((it) => it.x < minX + spanW * 0.22 && TIME_RE.test(it.s) && it.y > headerY - 2)
.map((it) => ({ ...parseTimeRange(it.s), y: it.y, h: it.h }))
.filter((t) => t.start)
.sort((a, b) => a.y - b.y);
const pairedTimes = [];
for (const t of timeAnchors) {
const prev = pairedTimes[pairedTimes.length - 1];
const gap = Math.max(17, 2.5 * t.h, prev ? 2.5 * prev.h : 0);
if (prev && !prev.end && t.y - prev.y < gap) prev.end = t.start;
else pairedTimes.push({ ...t });
}
const periodNumbers = items
.filter((it) => it.x < minX + spanW * 0.18 && /^(?:Period\s*|P|第)?([1-9]\d?)节?$/i.test(it.s) && it.y > headerY - 2)
.map((it) => ({ n: Number(it.s.match(/\d{1,2}/)[0]), y: it.y }))
.sort((a, b) => a.y - b.y);
let rowAnchors = pairedTimes.length >= 1 ? pairedTimes : periodNumbers.map((p) => ({ y: p.y, start: '', end: '', index: p.n }));
if (!rowAnchors.length) {
const clusters = [];
for (const y of items.filter((it) => it.y > headerY + 8).map((it) => it.y).sort((a, b) => a - b)) {
if (!clusters.length || y - clusters[clusters.length - 1] > 22) clusters.push(y);
}
rowAnchors = clusters.slice(0, 12).map((y, idx) => ({ y, start: '', end: '', index: idx + 1 }));
}
const mergedHLines = [];
for (const y of hLines) {
if (!mergedHLines.length || y - mergedHLines[mergedHLines.length - 1] >= 14) mergedHLines.push(y);
else mergedHLines[mergedHLines.length - 1] = (mergedHLines[mergedHLines.length - 1] + y) / 2;
}
if (mergedHLines.length >= rowAnchors.length + 1) {
const snapped = rowAnchors.map((ra, idx) => {
for (let i = 0; i < mergedHLines.length - 1; i++) {
if (ra.y < mergedHLines[i] - 2 || ra.y >= mergedHLines[i + 1] + 2) continue;
const mn = nearestPeriodNum(periodNumbers, ra.y);
return { index: ra.index || (mn && Math.abs(mn.y - ra.y) < 18 ? mn.n : idx + 1), top: mergedHLines[i], bottom: mergedHLines[i + 1], start: ra.start || '', end: ra.end || '' };
}
return null;
});
if (snapped.every(Boolean) && snapped.every((b, i) => !i || b.top >= snapped[i - 1].top)) return { rowBands: snapped, vectorMatched: true };
}
const step = rowAnchors.length > 1 ? rowAnchors[1].y - rowAnchors[0].y : 40;
return {
vectorMatched: false,
rowBands: rowAnchors.map((ra, idx) => {
const prevY = rowAnchors[idx - 1]?.y ?? (ra.y - 26);
const nextY = rowAnchors[idx + 1]?.y ?? maxY;
const mn = nearestPeriodNum(periodNumbers, ra.y);
return { index: ra.index || (mn && Math.abs(mn.y - ra.y) < 18 ? mn.n : idx + 1), top: idx === 0 ? Math.max(headerY + 4, ra.y - step / 2) : (prevY + ra.y) / 2, bottom: idx === rowAnchors.length - 1 ? maxY + 2 : (ra.y + nextY) / 2, start: ra.start || '', end: ra.end || '' };
})
};
}
function buildStandardColBands(dayCols, bounds, vLines, pageWidth) {
const { minX, maxX, spanW } = bounds;
if (vLines.length >= 2) {
const bracketed = dayCols.map((dc) => {
let left = null;
let right = null;
for (const vx of vLines) {
if (vx <= dc.x) left = vx;
else if (right === null) right = vx;
}
if (left !== null && right === null) right = Math.max(maxX + 6, pageWidth || maxX + 6);
return left !== null && right !== null && right - left >= 24 ? { day: dc.day, left, right, clipped: Boolean(dc.clipped) } : null;
});
if (bracketed.every(Boolean) && bracketed.every((b, k) => !k || b.left >= bracketed[k - 1].right - 2)) return bracketed;
}
const step = dayCols.length > 1 ? (dayCols[1].x - dayCols[0].x) / 2 : spanW * 0.12;
return dayCols.map((dc, idx) => ({
day: dc.day,
left: idx === 0 ? Math.max(minX, dc.x - step) : (dayCols[idx - 1].x + dc.x) / 2,
right: idx === dayCols.length - 1 ? Math.max(maxX + 6, dc.x + step) : (dc.x + dayCols[idx + 1].x) / 2,
clipped: Boolean(dc.clipped)
}));
}
function extractStandardGridLessons(items, colBands, rowBands, knownSubjectSet, pageNum, cards, hSegments, vectorMatched) {
const itemsInBand = (col, row) => items.filter((it) => {
const cy = it.y - (it.h || 8) * 0.35;
return it.x + Math.min(it.w * 0.25, 8) >= col.left && it.x < col.right && cy >= row.top && cy < row.bottom;
});
const lessons = [];
for (const col of colBands) {
const consumedRows = new Set();
for (let rIdx = 0; rIdx < rowBands.length; rIdx++) {
if (consumedRows.has(rIdx)) continue;
const startRow = rowBands[rIdx];
const baseItems = itemsInBand(col, startRow);
if (!baseItems.length) continue;
let endIdx = rIdx;
const cellItems = baseItems.slice();
while (endIdx + 1 < rowBands.length && (endIdx - rIdx + 1) < 4) {
const curBottom = rowBands[endIdx].bottom;
const nextRow = rowBands[endIdx + 1];
const nextItems = itemsInBand(col, nextRow);
const activeCard = matchColorCard(cards, col.left, startRow.top, col.right, curBottom);
const cardSpansNext = Boolean(activeCard && activeCard.y1 > curBottom + Math.max(8, (nextRow.bottom - nextRow.top) * 0.25));
const missingDivider = hSegments.length > 0 && hasAnyBoundaryRule(hSegments, curBottom) && !hasHorizontalDividerBetween(hSegments, col.left, col.right, curBottom);
if (!cardSpansNext && !missingDivider) break;
if (nextItems.length > 0 && !cardSpansNext && classifyCellLines(clusterLinesByY(nextItems), knownSubjectSet)?.subject) break;
endIdx++;
consumedRows.add(endIdx);
if (nextItems.length) cellItems.push(...nextItems);
}
const endRow = rowBands[endIdx];
const periodSpan = endIdx - rIdx + 1;
for (const blk of splitCellSegments(clusterLinesByY(cellItems))) {
const parsed = classifyCellLines(blk, knownSubjectSet);
if (!parsed) continue;
Object.assign(parsed, { day: col.day, periodIndex: startRow.index, start: startRow.start, end: endRow.end || startRow.end, parseMethod: vectorMatched ? 'vector-grid' : 'text-layout', _clippedCol: Boolean(col.clipped) });
attachCellTelemetry(parsed, pageNum, { x0: col.left, y0: startRow.top, x1: col.right, y1: endRow.bottom }, cellItems, cards, periodSpan);
lessons.push(parsed);
}
}
}
return lessons;
}
function parseSinglePage(page, knownSubjectSet, _isOcr, pageIdx = 0) {
const pageNum = Number(page.page) || (pageIdx + 1);
const items = (page.items || [])
.map((it) => ({ ...it, s: normalizeText(it.s), x: Number(it.x) || 0, y: Number(it.y) || 0, w: Number(it.w) || 0, h: Number(it.h) || 10 }))
.filter((it) => it.s);
if (!items.length) return { lessons: [], periods: [], defaultRoom: '', transposed: false };
let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
for (const it of items) {
if (it.x < minX) minX = it.x;
if (it.x + it.w > maxX) maxX = it.x + it.w;
if (it.y < minY) minY = it.y;
if (it.y > maxY) maxY = it.y;
}
const bounds = { minX, maxX, minY, maxY, spanW: Math.max(maxX - minX, 1), spanH: Math.max(maxY - minY, 1) };
const hSegments = Array.isArray(page.hSegments) ? page.hSegments : [];
const cards = [...(Array.isArray(page.filledCells) ? page.filledCells : []), ...(Array.isArray(page.coloredCells) ? page.coloredCells : [])];
const { topDays, leftDays, transposed } = detectPageWeekdayAxes(items, minX, bounds.spanW);
if (transposed) return parseTransposedTimetableGrid(items, leftDays, bounds, knownSubjectSet, pageNum, cards);
const dayCols = topDays.length >= 3 ? topDays : [0, 1, 2, 3, 4].map((d) => ({ day: d, x: minX + bounds.spanW * ((d + 0.5) / 5), guess: true }));
const headerY = dayCols[0]?.y ?? (minY + bounds.spanH * 0.14);
const hLines = (page.hLines || []).filter(Number.isFinite).sort((a, b) => a - b);
const vLines = (page.vLines || []).filter(Number.isFinite).sort((a, b) => a - b);
const { rowBands, vectorMatched } = buildStandardRowBands(items, bounds, headerY, hLines);
const colBands = buildStandardColBands(dayCols, bounds, vLines, page.width);
const lessons = extractStandardGridLessons(items, colBands, rowBands, knownSubjectSet, pageNum, cards, hSegments, vectorMatched);
return {
lessons,
periods: rowBands.filter((r) => r.start).map((r) => ({ index: r.index, start: r.start, end: r.end })),
defaultRoom: detectHeaderRoom(items, headerY),
transposed: false
};
}
function parsePages(pages, opts = {}) {
const knownSubjectSet = buildKnownSubjectSet(opts.knownSubjects);
const allLessons = [];
const periodMap = new Map();
let defaultRoom = '';
let transposed = false;
const pageList = pages || [];
for (let pIdx = 0; pIdx < pageList.length; pIdx++) {
const page = pageList[pIdx];
const res = parseSinglePage(page, knownSubjectSet, Boolean(opts.isOcr || page.ocr), pIdx);
if (res.defaultRoom && !defaultRoom) defaultRoom = res.defaultRoom;
if (res.transposed) transposed = true;
for (const p of res.periods) {
if (!periodMap.has(p.index)) periodMap.set(p.index, p);
}
allLessons.push(...res.lessons);
}
applyDynamicConsensus(allLessons, knownSubjectSet);
const finalRows = mergeSplitLessons(allLessons);
const daysDetected = new Set(finalRows.map((r) => r.day)).size;
const periods = Array.from(periodMap.values()).sort((a, b) => a.index - b.index);
return Object.assign(finalRows, {
periods,
meta: {
defaultRoom,
daysDetected,
periodCount: periods.length || Math.max(0, ...finalRows.map((r) => r.periodIndex || 0)),
transposed
}
});
}
function parseLineEntry(rawLine, knownSubjectSet) {
const clean = normalizeText(rawLine);
if (!clean) return null;
let parts = null;
if (rawLine.includes('\t')) parts = rawLine.split('\t').map((p) => p.trim());
else if (/[|;]/.test(rawLine)) parts = rawLine.split(/\s*[|;]\s*/).map((p) => p.trim());
if (parts && parts.length >= 4) {
const d = dayOf(parts[0]);
const pIdx = Number(String(parts[1]).replace(/\D/g, ''));
if (d >= 0 && pIdx >= 1 && pIdx <= 12) {
const wk = extractWeek(parts.slice(2).join(' '));
const subjWk = extractWeek(parts[2] || '');
return {
day: d,
periodIndex: pIdx,
start: '',
end: '',
subject: subjWk.rest || parts[2] || '',
subjectEn: '',
teacher: parts[3] || '',
room: parts[4] || '',
week: wk.week || 'all',
note: parts.slice(5).filter(Boolean).join(' · '),
source: rawLine.trim()
};
}
}
if (parts && parts.length === 3) {
const m = normalizeText(parts[0]).match(/^(\S+)\s+P?(\d{1,2})\s+(.+)$/i);
if (m) {
const d = dayOf(m[1]);
if (d >= 0) {
const wk = extractWeek(m[3]);
return {
day: d,
periodIndex: Number(m[2]),
start: '',
end: '',
subject: wk.rest.trim(),
subjectEn: '',
teacher: parts[1] || '',
room: parts[2] || '',
week: wk.week || 'all',
note: '',
source: rawLine.trim()
};
}
}
}
const mLine = clean.match(/^(\S+)\s+P?(\d{1,2})\s+(.+)$/i);
if (!mLine) return null;
const d = dayOf(mLine[1]);
const pIdx = Number(mLine[2]);
if (d < 0 || pIdx < 1 || pIdx > 12) return null;
let body = mLine[3].replace(/[|;]/g, ' ');
const wk = extractWeek(body);
body = wk.rest;
let room = '';
const rm = extractRoom(body);
if (rm) {
room = rm.room;
body = rm.rest;
}
let teacher = '';
const tc = extractTeacher(body, knownSubjectSet);
if (tc) {
teacher = tc.teacher;
body = tc.rest;
}
if (!room && body) {
const rm2 = extractRoom(body);
if (rm2) {
room = rm2.room;
body = rm2.rest;
}
}
return {
day: d,
periodIndex: pIdx,
start: '',
end: '',
subject: normalizeText(body),
subjectEn: '',
teacher,
room,
week: wk.week || 'all',
note: '',
source: rawLine.trim()
};
}
function parseText(rawText, opts = {}) {
const text = String(rawText || '');
const lines = text.split(/\r?\n/).filter((l) => l.trim());
if (!lines.length) return Object.assign([], { periods: [], meta: { defaultRoom: '', daysDetected: 0, periodCount: 0, transposed: false } });
const knownSubjectSet = buildKnownSubjectSet(opts.knownSubjects);
const firstCols = lines[0].split('\t').map((c) => normalizeText(c));
const headerDayMap = firstCols.map((c) => dayOf(c));
if (headerDayMap.filter((d) => d >= 0).length >= 2) {
const rows = [];
const periods = [];
for (let r = 1; r < lines.length; r++) {
const cells = lines[r].split('\t');
const rowHead = normalizeText(cells[0] || '');
const tm = parseTimeRange(rowHead);
const pMatch = rowHead.match(/\d{1,2}/);
const pIdx = tm ? r : (pMatch ? Number(pMatch[0]) : r);
if (tm?.start) periods.push({ index: pIdx, start: tm.start, end: tm.end || '' });
for (let c = 0; c < Math.min(cells.length, headerDayMap.length); c++) {
const d = headerDayMap[c];
if (d < 0) continue;
const val = cells[c]?.trim();
if (!val) continue;
const subLines = val.split(/\s*(?:\/|\n|·)\s*/).filter(Boolean);
const classified = classifyCellLines(subLines, knownSubjectSet);
if (!classified) continue;
classified.day = d;
classified.periodIndex = pIdx;
classified.start = tm?.start || '';
classified.end = tm?.end || '';
classified.parseMethod = 'sheet-grid';
rows.push(classified);
}
}
applyDynamicConsensus(rows, knownSubjectSet);
const finalRows = mergeSplitLessons(rows);
return Object.assign(finalRows, {
periods,
meta: { defaultRoom: '', daysDetected: new Set(finalRows.map((x) => x.day)).size, periodCount: periods.length || finalRows.length, transposed: false }
});
}
const parsed = lines.map((ln) => parseLineEntry(ln, knownSubjectSet)).filter((r) => r && (r.subject || r.room || r.teacher));
return Object.assign(parsed, {
periods: [],
meta: { defaultRoom: '', daysDetected: new Set(parsed.map((x) => x.day)).size, periodCount: Math.max(0, ...parsed.map((x) => x.periodIndex || 0)), transposed: false }
});
}
Object.defineProperty(__exp, "normalizeText", { enumerable: true, get: () => normalizeText });
Object.defineProperty(__exp, "dayOf", { enumerable: true, get: () => dayOf });
Object.defineProperty(__exp, "parseTimeRange", { enumerable: true, get: () => parseTimeRange });
Object.defineProperty(__exp, "extractWeek", { enumerable: true, get: () => extractWeek });
Object.defineProperty(__exp, "extractRoom", { enumerable: true, get: () => extractRoom });
Object.defineProperty(__exp, "extractTeacher", { enumerable: true, get: () => extractTeacher });
Object.defineProperty(__exp, "parsePages", { enumerable: true, get: () => parsePages });
Object.defineProperty(__exp, "parseText", { enumerable: true, get: () => parseText });
});
__def("planner/scheduler.ts", function(__req, __exp) {
function clamp(v, lo, hi) {
return Math.max(lo, Math.min(hi, v));
}
function pad2(n) {
const s = Math.floor(Math.max(0, n));
return s < 10 ? `0${s}` : String(s);
}
function formatMinutesAsHm(mins) {
const m = clamp(Math.round(mins), 0, 1440);
const hh = Math.floor(m / 60);
const mm = m % 60;
return `${pad2(hh)}:${pad2(mm)}`;
}
function parseHmToMinutes(hm, fallback) {
const m = String(hm || "").trim().match(/^(\d{1,2}):(\d{2})$/);
if (!m) return fallback;
const hh = Number(m[1]);
const mm = Number(m[2]);
if (!Number.isFinite(hh) || !Number.isFinite(mm) || hh < 0 || hh > 24 || mm < 0 || mm > 59) return fallback;
return clamp(hh * 60 + mm, 0, 1440);
}
function addDayKey(dayKey, deltaDays) {
const m = String(dayKey || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
if (!m) return dayKey;
const dt = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]) + deltaDays));
const y = dt.getUTCFullYear();
const mo = pad2(dt.getUTCMonth() + 1);
const d = pad2(dt.getUTCDate());
return `${y}-${mo}-${d}`;
}
function diffDaysKeys(fromKey, toKey) {
const a = String(fromKey || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
const b = String(toKey || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
if (!a || !b) return null;
const msA = Date.UTC(Number(a[1]), Number(a[2]) - 1, Number(a[3]));
const msB = Date.UTC(Number(b[1]), Number(b[2]) - 1, Number(b[3]));
return Math.round((msB - msA) / 864e5);
}
function computeSubjectVelocities(sessions, tasks) {
const ratioSum =  new Map();
const ratioCount =  new Map();
for (const t of tasks) {
const sid = String(t?.subjectId || "").trim();
const est = Number(t?.estMinutes || 0);
const act = Number(t?.actualMinutes || 0);
if (!sid || !t?.done || !(est > 0) || !(act > 0)) continue;
const r = clamp(act / est, 0.4, 2.5);
ratioSum.set(sid, (ratioSum.get(sid) || 0) + r);
ratioCount.set(sid, (ratioCount.get(sid) || 0) + 1);
}
const completedBySubj =  new Map();
const sessionMinsBySubj =  new Map();
for (const s of sessions) {
const sid = String(s?.subjectId || "").trim();
const m = Number(s?.minutes || 0);
if (!sid || !(m > 0)) continue;
sessionMinsBySubj.set(sid, (sessionMinsBySubj.get(sid) || 0) + m);
}
for (const t of tasks) {
const sid = String(t?.subjectId || "").trim();
const est = Number(t?.estMinutes || 0);
if (!sid || !t?.done || !(est > 0) || Number(t?.actualMinutes || 0) > 0) continue;
completedBySubj.set(sid, (completedBySubj.get(sid) || 0) + est);
}
for (const [sid, sessMins] of sessionMinsBySubj.entries()) {
if (ratioCount.has(sid)) continue;
const estSum = completedBySubj.get(sid) || 0;
if (estSum >= 20 && sessMins >= 15) {
const r = clamp(sessMins / estSum, 0.5, 2);
ratioSum.set(sid, r * 2);
ratioCount.set(sid, 2);
}
}
const out = {};
const priorWeight = 3;
for (const [sid, sum] of ratioSum.entries()) {
const n = ratioCount.get(sid) || 0;
const smooth = (priorWeight * 1 + sum) / (priorWeight + n);
out[sid] = Number(clamp(smooth, 0.75, 1.6).toFixed(2));
}
return out;
}
function subtractBusy(baseStart, baseEnd, busyList) {
let free = baseEnd > baseStart ? [{ start: baseStart, end: baseEnd }] : [];
for (const b of busyList) {
if (b.end <= b.start) continue;
const next = [];
for (const f of free) {
if (b.end <= f.start || b.start >= f.end) {
next.push(f);
} else {
if (b.start > f.start) next.push({ start: f.start, end: b.start });
if (b.end < f.end) next.push({ start: b.end, end: f.end });
}
}
free = next;
}
return free.filter((w) => w.end - w.start >= 20);
}
function minExamDays(subjectId, countdowns, todayKey) {
let best = null;
for (const c of countdowns) {
const cSub = String(c?.subjectId || "").trim();
if (cSub && subjectId && cSub !== subjectId) continue;
const dd = diffDaysKeys(todayKey, String(c?.date || ""));
if (dd === null || dd < 0 || dd > 14) continue;
if (best === null || dd < best) best = dd;
}
return best;
}
function priorityScore(p, urgencyRank) {
const low = String(p || "").toLowerCase();
if (low === "urgent" || low === "high" || low === "!!" || urgencyRank === 3) return 40;
if (low === "med" || low === "medium" || low === "!" || low === "soon" || urgencyRank === 2) return 20;
return 5;
}
function computeAdaptiveSchedule(input) {
const todayKey = String(input?.todayKey || "2026-12-12");
const nowMinutes = clamp(Math.round(Number(input?.nowMinutes || 0)), 0, 1440);
const horizonDays = clamp(Math.round(Number(input?.horizonDays || 7)), 1, 14);
const dailyCapMins = clamp(Math.round(Number(input?.dailyCapMins || 240)), 30, 720);
const sleepCutoff = parseHmToMinutes(input?.sleepCutoff, 22 * 60 + 30);
const morningFloor = parseHmToMinutes(input?.morningFloor, 7 * 60);
const sessions = Array.isArray(input?.studySessions) ? input.studySessions : [];
const tasks = Array.isArray(input?.tasks) ? input.tasks : [];
const countdowns = Array.isArray(input?.countdowns) ? input.countdowns : [];
const events = Array.isArray(input?.events) ? input.events : [];
const holidays = Array.isArray(input?.holidays) ? input.holidays : [];
const lessonsByDay = input?.lessonsByDay || {};
const isRegisteredHoliday = (dk) => {
for (const h of holidays) {
if (!h || h.autoShift === false) continue;
const st = String(h.start || "").slice(0, 10);
const en = String(h.end || st).slice(0, 10);
if (st && dk >= st && dk <= en) return true;
}
return false;
};
const velocities = computeSubjectVelocities(sessions, tasks);
const completedTodayMins = sessions.filter((s) => s && s.date === todayKey && Number(s.minutes || 0) > 0).reduce((acc, s) => acc + Math.round(Number(s.minutes || 0)), 0);
const remainingTodayCap = Math.max(0, dailyCapMins - completedTodayMins);
const dayKeys = [];
const dayWindows =  new Map();
const dayCapLeft =  new Map();
for (let d = 0; d < horizonDays; d++) {
const dk = addDayKey(todayKey, d);
dayKeys.push(dk);
const floorStart = d === 0 ? Math.max(morningFloor, nowMinutes) : morningFloor;
const isHol = isRegisteredHoliday(dk);
const capLeft = isHol ? 0 : d === 0 ? remainingTodayCap : dailyCapMins;
dayCapLeft.set(dk, capLeft);
const busy = [];
for (const l of lessonsByDay[dk] || []) {
const s = clamp(Math.round(Number(l.startMin)), 0, 1440);
const e = clamp(Math.round(Number(l.endMin)), 0, 1440);
if (e > s) busy.push({ start: s, end: e });
}
for (const ev of events) {
if (!ev || ev.date !== dk) continue;
if (!ev.time && !ev.endTime) continue;
const s = parseHmToMinutes(ev.time, -1);
if (s < 0) continue;
const e = ev.endTime ? parseHmToMinutes(ev.endTime, s + 60) : clamp(s + Math.max(15, Number(ev.durationMins || 60)), s, 1440);
if (e > s) busy.push({ start: s, end: e });
}
dayWindows.set(dk, capLeft >= 20 ? subtractBusy(floorStart, sleepCutoff, busy) : []);
}
const openTasks = tasks.filter((t) => t && !t.done && String(t.title || "").trim()).map((t) => {
const sid = String(t.subjectId || "").trim();
const dd = t.dueDate ? diffDaysKeys(todayKey, t.dueDate) : null;
const examDays = minExamDays(sid, countdowns, todayKey);
let score = priorityScore(t.priority, t.urgencyRank);
if (dd !== null) {
if (dd < 0) score += 55 + Math.min(30, Math.abs(dd) * 3);
else if (dd <= 1) score += 45;
else if (dd <= 3) score += 28;
else if (dd <= 7) score += 14;
}
if (examDays !== null) {
score += Math.round(35 * clamp((14 - examDays) / 14, 0.1, 1));
}
const rawMins = clamp(Math.round(Number(t.estMinutes || 30)), 10, 480);
const vel = sid && velocities[sid] ? velocities[sid] : 1;
const calibratedMins = clamp(Math.round(rawMins * vel), 15, 600);
return {
task: t,
sid,
score,
dueDate: String(t.dueDate || "9999-12-31"),
calibratedMins
};
}).sort((a, b) => b.score - a.score || a.dueDate.localeCompare(b.dueDate) || String(a.task.id).localeCompare(String(b.task.id)));
const blocks = [];
let overloadMins = 0;
let seq = 1;
for (const item of openTasks) {
let rem = item.calibratedMins;
const chunks = [];
while (rem > 0) {
if (rem <= 45) {
chunks.push(Math.max(15, rem));
rem = 0;
} else {
const take = rem - 35 >= 20 ? 35 : 40;
chunks.push(take);
rem -= take;
}
}
let partIdx = 0;
for (const chunkMin of chunks) {
let placed = false;
for (const dk of dayKeys) {
const cap = dayCapLeft.get(dk) || 0;
if (cap < Math.min(20, chunkMin)) continue;
const wins = dayWindows.get(dk) || [];
for (let i = 0; i < wins.length; i++) {
const w = wins[i];
const avail = Math.min(w.end - w.start, cap);
if (avail < chunkMin) continue;
const startMin = w.start;
const endMin = startMin + chunkMin;
const restStart = endMin + 5;
if (restStart < w.end && w.end - restStart >= 20) {
wins[i] = { start: restStart, end: w.end };
} else {
wins.splice(i, 1);
}
dayCapLeft.set(dk, Math.max(0, cap - chunkMin));
blocks.push({
id: `pb_${seq++}`,
taskId: String(item.task.id),
taskKind: item.task.kind === "todo" ? "todo" : "homework",
title: String(item.task.title),
subjectId: item.sid,
dayKey: dk,
startMin,
endMin,
startTime: formatMinutesAsHm(startMin),
endTime: formatMinutesAsHm(endMin),
minutes: chunkMin,
calibratedMins: item.calibratedMins,
partLabel: chunks.length > 1 ? `${partIdx + 1}/${chunks.length}` : void 0
});
placed = true;
break;
}
if (placed) break;
}
if (!placed) overloadMins += chunkMin;
partIdx++;
}
}
const todayBlocks = blocks.filter((b) => b.dayKey === todayKey);
const suggestions = [];
if (overloadMins > 0) {
suggestions.push(`Overload of ${overloadMins}m exceeds ${horizonDays}-day capacity \u2014 defer low-priority tasks or raise daily cap.`);
}
const slowSubjects = Object.entries(velocities).filter(([, v]) => v >= 1.25).map(([k]) => k);
if (slowSubjects.length > 0) {
suggestions.push(`Calibrated extra focus buffer for ${slowSubjects.join(", ")}.`);
}
return {
velocities,
blocks,
todayBlocks,
overloadMins,
suggestions,
remainingTodayCap
};
}
function buildScheduleInputFromStore(store, u, nowDate =  new Date()) {
const todayKey = u?.today?.() || "2026-12-12";
const nowMinutes = nowDate.getHours() * 60 + nowDate.getMinutes();
const cfg = store?.settings?.() || {};
const horizonDays = 7;
const lessonsByDay = {};
for (let d = 0; d < horizonDays; d++) {
const dk = u?.addDays ? u.addDays(todayKey, d) : addDayKey(todayKey, d);
const rawLessons = typeof store?.lessonsFor === "function" ? store.lessonsFor(dk) : [];
const list = [];
for (const ls of rawLessons) {
if (!ls) continue;
const startMin = parseHmToMinutes(String(ls.start || ls.time || ""), -1);
const endMin = parseHmToMinutes(String(ls.end || ""), -1);
if (startMin >= 0 && endMin > startMin) {
list.push({ startMin, endMin, title: String(ls.subject || ls.title || "") });
}
}
lessonsByDay[dk] = list;
}
const tasks = [];
for (const h of store?.all?.("homework") || []) {
if (!h || h._del) continue;
tasks.push({
id: String(h.id || ""),
kind: "homework",
title: String(h.title || ""),
subjectId: String(h.subjectId || ""),
dueDate: String(h.dueDate || h.due || ""),
estMinutes: Number(h.estMinutes || h.duration || 30),
actualMinutes: Number(h.actualMinutes || 0) || void 0,
done: Boolean(h.done),
priority: String(h.priority || "normal")
});
}
for (const td of store?.all?.("todos") || []) {
if (!td || td._del) continue;
tasks.push({
id: String(td.id || ""),
kind: "todo",
title: String(td.title || ""),
subjectId: String(td.subjectId || ""),
dueDate: String(td.dueDate || td.due || ""),
estMinutes: Number(td.estMinutes || td.duration || 25),
actualMinutes: Number(td.actualMinutes || 0) || void 0,
done: Boolean(td.done),
priority: String(td.priority || "normal")
});
}
const events = (store?.all?.("events") || []).filter((e) => e && !e._del && e.date).map((e) => ({
date: String(e.date),
time: e.time ? String(e.time) : void 0,
endTime: e.endTime ? String(e.endTime) : void 0,
durationMins: Number(e.durationMins || 60) || void 0,
title: e.title ? String(e.title) : void 0
}));
const countdowns = (store?.all?.("countdowns") || []).filter((c) => c && !c._del && c.date).map((c) => ({
date: String(c.date),
subjectId: c.subjectId ? String(c.subjectId) : void 0,
title: c.title ? String(c.title) : void 0
}));
const studySessions = (store?.all?.("studySessions") || []).filter((s) => s && !s._del).map((s) => ({
date: s.date ? String(s.date) : void 0,
subjectId: s.subjectId ? String(s.subjectId) : void 0,
minutes: Number(s.minutes || s.durationMins || 0) || 0
}));
const holidays = (store?.all?.("holidays") || []).filter((h) => h && !h._del && (h.start || h.date)).map((h) => {
const start = String(h.start || h.date || "").slice(0, 10);
return {
start,
end: String(h.end || start).slice(0, 10),
name: h.name ? String(h.name) : void 0,
autoShift: h.autoShift !== false
};
});
return {
todayKey,
nowMinutes,
horizonDays,
dailyCapMins: Number(cfg.dailyStudyCapMins || 240),
sleepCutoff: typeof cfg.sleepCutoff === "string" ? cfg.sleepCutoff : "22:30",
morningFloor: typeof cfg.morningFloor === "string" ? cfg.morningFloor : "07:00",
lessonsByDay,
events,
countdowns,
studySessions,
holidays,
tasks
};
}

Object.defineProperty(__exp, "buildScheduleInputFromStore", { enumerable: true, get: () => buildScheduleInputFromStore });
Object.defineProperty(__exp, "computeAdaptiveSchedule", { enumerable: true, get: () => computeAdaptiveSchedule });
Object.defineProperty(__exp, "computeSubjectVelocities", { enumerable: true, get: () => computeSubjectVelocities });
Object.defineProperty(__exp, "formatMinutesAsHm", { enumerable: true, get: () => formatMinutesAsHm });
Object.defineProperty(__exp, "parseHmToMinutes", { enumerable: true, get: () => parseHmToMinutes });
});
__def("fsrs/fsrs.ts", function(__req, __exp) {
const FSRS_FACTOR = 19 / 81;
const FSRS_DECAY = -0.5;
const FSRS_WEIGHTS = [
0.40255,
1.18385,
3.173,
15.69105,
7.1949,
0.5345,
1.4604,
46e-4,
1.54575,
0.1192,
1.01925,
1.9395,
0.11,
0.29605,
2.2698,
0.2315,
2.9898,
0.51655,
0.6621
];
function clamp(v, lo, hi) {
if (!Number.isFinite(v)) return lo;
return Math.max(lo, Math.min(hi, v));
}
function pad2(n) {
const s = Math.floor(Math.max(0, n));
return s < 10 ? `0${s}` : String(s);
}
function addDaysKey(dayKey, delta) {
const m = String(dayKey || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
if (!m) return dayKey;
const dt = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]) + delta));
return `${dt.getUTCFullYear()}-${pad2(dt.getUTCMonth() + 1)}-${pad2(dt.getUTCDate())}`;
}
function diffDaysKey(fromKey, toKey) {
const a = String(fromKey || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
const b = String(toKey || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
if (!a || !b) return 0;
const msA = Date.UTC(Number(a[1]), Number(a[2]) - 1, Number(a[3]));
const msB = Date.UTC(Number(b[1]), Number(b[2]) - 1, Number(b[3]));
return Math.round((msB - msA) / 864e5);
}
function migrateLegacyBoxToFsrs(box = 0, todayKey = "2026-12-12") {
const safeBox = clamp(Math.round(Number(box) || 0), 0, 5);
const initStabilities = [0.4, 1, 2.5, 6, 14, 30];
const s = initStabilities[safeBox] ?? 0.4;
const d = clamp(5 - safeBox * 0.25, 1, 10);
return {
s,
d: Number(d.toFixed(4)),
reps: safeBox,
lapses: 0,
lastReview: todayKey,
state: safeBox > 0 ? "review" : "new"
};
}
function normalizeFsrsState(card, todayKey) {
const raw = card?.fsrs;
if (raw && Number.isFinite(raw.s) && Number.isFinite(raw.d)) {
return {
s: clamp(raw.s, 0.1, 36500),
d: clamp(raw.d, 1, 10),
reps: Math.max(0, Math.round(Number(raw.reps || 0))),
lapses: Math.max(0, Math.round(Number(raw.lapses || 0))),
lastReview: String(raw.lastReview || todayKey),
state: raw.state === "learning" || raw.state === "review" || raw.state === "relearning" ? raw.state : "new"
};
}
return migrateLegacyBoxToFsrs(Number(card?.box || 0), todayKey);
}
function computeRetrievability(elapsedDays, stability) {
const t = Math.max(0, Number.isFinite(elapsedDays) ? elapsedDays : 0);
const s = clamp(Number.isFinite(stability) ? stability : 0.4, 0.1, 36500);
return clamp((1 + FSRS_FACTOR * (t / s)) ** FSRS_DECAY, 0, 1);
}
function examDaysForSubject(subjectId, countdowns, todayKey) {
const sid = String(subjectId || "").replace(/^ps_/, "").trim();
let best = null;
for (const c of countdowns || []) {
if (!c?.date) continue;
const cSub = String(c.subjectId || "").replace(/^ps_/, "").trim();
if (cSub && sid && cSub !== sid) continue;
const dd = diffDaysKey(todayKey, String(c.date));
if (dd < 0 || dd > 14) continue;
if (best === null || dd < best) best = dd;
}
return best;
}
function targetRetentionForExam(examDaysLeft) {
if (examDaysLeft === null || examDaysLeft === void 0 || !Number.isFinite(examDaysLeft)) return 0.9;
if (examDaysLeft < 0 || examDaysLeft > 14) return 0.9;
return Number((0.9 + 0.05 * clamp((14 - examDaysLeft) / 14, 0, 1)).toFixed(4));
}
function nextIntervalDays(stability, targetRetention, rating) {
if (rating === 1) return 0;
const r = clamp(targetRetention, 0.75, 0.98);
const raw = stability / FSRS_FACTOR * (r ** (1 / FSRS_DECAY) - 1);
return Math.max(1, Math.min(3650, Math.round(raw)));
}
function initDifficulty(rating) {
const w4 = FSRS_WEIGHTS[4];
const w5 = FSRS_WEIGHTS[5];
return clamp(w4 - Math.exp(w5 * (rating - 1)) + 1, 1, 10);
}
function nextDifficulty(d, rating) {
const w4 = FSRS_WEIGHTS[4];
const w6 = FSRS_WEIGHTS[6];
const w7 = FSRS_WEIGHTS[7];
const deltaD = -w6 * (rating - 3);
const nextD = d + deltaD * ((10 - d) / 9);
const d0Easy = initDifficulty(4);
return clamp(w7 * d0Easy + (1 - w7) * nextD, 1, 10);
}
function formatIntervalLabel(days) {
if (days <= 0) return "<10m";
if (days === 1) return "1d";
if (days < 30) return `${days}d`;
if (days < 365) return `${Math.round(days / 30)}mo`;
return `${(days / 365).toFixed(1)}y`;
}
function rawScheduleSingle(st, rating, todayKey, targetRet) {
const elapsed = Math.max(0, diffDaysKey(st.lastReview || todayKey, todayKey));
const r = computeRetrievability(elapsed, st.s);
let nextS;
let nextD;
let nextLapses = st.lapses;
let nextReps = st.reps + 1;
let cardState = "review";
if (st.state === "new" && st.reps === 0) {
nextS = clamp(FSRS_WEIGHTS[rating - 1] ?? 0.4, 0.1, 36500);
nextD = initDifficulty(rating);
if (rating === 1) {
cardState = "learning";
nextLapses += 1;
} else if (rating === 2 || rating === 3) {
cardState = "review";
}
} else {
nextD = nextDifficulty(st.d, rating);
if (rating === 1) {
const w11 = FSRS_WEIGHTS[11];
const w12 = FSRS_WEIGHTS[12];
const w13 = FSRS_WEIGHTS[13];
const w14 = FSRS_WEIGHTS[14];
const forgetS = w11 * nextD ** -w12 * ((st.s + 1) ** w13 - 1) * Math.exp(w14 * (1 - r));
nextS = clamp(Math.min(st.s * 0.85, forgetS), 0.1, 36500);
nextLapses += 1;
cardState = "relearning";
} else {
const w8 = FSRS_WEIGHTS[8];
const w9 = FSRS_WEIGHTS[9];
const w10 = FSRS_WEIGHTS[10];
const w15 = FSRS_WEIGHTS[15];
const w16 = FSRS_WEIGHTS[16];
const hardPenalty = rating === 2 ? w15 : 1;
const easyBonus = rating === 4 ? w16 : 1;
const recallMult = 1 + Math.exp(w8) * (11 - nextD) * st.s ** -w9 * (Math.exp(w10 * (1 - r)) - 1) * hardPenalty * easyBonus;
nextS = clamp(st.s * recallMult, 0.1, 36500);
cardState = "review";
}
}
let intervalDays = nextIntervalDays(nextS, targetRet, rating);
if (examDaysLeftCap(targetRet) && intervalDays > 14 && targetRet > 0.9) {
intervalDays = Math.max(1, Math.min(intervalDays, Math.round(14 * (0.96 - (targetRet - 0.9) * 6))));
}
return {
intervalDays,
nextState: {
s: Number(nextS.toFixed(4)),
d: Number(nextD.toFixed(4)),
reps: nextReps,
lapses: nextLapses,
lastReview: todayKey,
state: cardState
}
};
}
function examDaysLeftCap(targetRet) {
return targetRet > 0.9001;
}
function previewRatings(card, todayKey, examDaysLeft = null) {
const st = normalizeFsrsState(card, todayKey);
const targetRet = targetRetentionForExam(examDaysLeft);
const raw1 = rawScheduleSingle(st, 1, todayKey, targetRet);
const raw2 = rawScheduleSingle(st, 2, todayKey, targetRet);
const raw3 = rawScheduleSingle(st, 3, todayKey, targetRet);
const raw4 = rawScheduleSingle(st, 4, todayKey, targetRet);
const i1 = Math.max(0, raw1.intervalDays);
const i2 = Math.max(i1, Math.max(1, raw2.intervalDays));
const i3 = Math.max(i2, raw3.intervalDays);
const i4 = Math.max(i3, raw4.intervalDays);
const mk = (rating, intervalDays, fsrs) => ({
rating,
intervalDays,
label: formatIntervalLabel(intervalDays),
nextDue: addDaysKey(todayKey, intervalDays),
fsrs
});
return {
1: mk(1, i1, raw1.nextState),
2: mk(2, i2, raw2.nextState),
3: mk(3, i3, raw3.nextState),
4: mk(4, i4, raw4.nextState)
};
}
function scheduleFsrsReview(card, rating, todayKey, examDaysLeft = null) {
const map = previewRatings(card, todayKey, examDaysLeft);
return map[rating] || map[3];
}

Object.defineProperty(__exp, "FSRS_DECAY", { enumerable: true, get: () => FSRS_DECAY });
Object.defineProperty(__exp, "FSRS_FACTOR", { enumerable: true, get: () => FSRS_FACTOR });
Object.defineProperty(__exp, "FSRS_WEIGHTS", { enumerable: true, get: () => FSRS_WEIGHTS });
Object.defineProperty(__exp, "addDaysKey", { enumerable: true, get: () => addDaysKey });
Object.defineProperty(__exp, "computeRetrievability", { enumerable: true, get: () => computeRetrievability });
Object.defineProperty(__exp, "diffDaysKey", { enumerable: true, get: () => diffDaysKey });
Object.defineProperty(__exp, "examDaysForSubject", { enumerable: true, get: () => examDaysForSubject });
Object.defineProperty(__exp, "migrateLegacyBoxToFsrs", { enumerable: true, get: () => migrateLegacyBoxToFsrs });
Object.defineProperty(__exp, "normalizeFsrsState", { enumerable: true, get: () => normalizeFsrsState });
Object.defineProperty(__exp, "previewRatings", { enumerable: true, get: () => previewRatings });
Object.defineProperty(__exp, "scheduleFsrsReview", { enumerable: true, get: () => scheduleFsrsReview });
Object.defineProperty(__exp, "targetRetentionForExam", { enumerable: true, get: () => targetRetentionForExam });
});
__def("copilot/context-graph.ts", function(__req, __exp) {
function cleanSubj(s) {
return String(s || "").replace(/^ps_/, "").trim().toLowerCase();
}
function tokenizeTerms(s) {
return [...new Set(
String(s || "").toLowerCase().split(/[\s,.;:!?/\\()[\]{}"'`@#$%^&*+=<>|~—–-]+/).filter((w) => w.length >= 2)
)];
}
function extractFormulas(body) {
const formulas = [];
const seen =  new Set();
const lines = String(body || "").split(/\r?\n/);
for (const raw of lines) {
const ln = raw.trim();
if (!ln || ln.length > 140) continue;
const calcM = ln.match(/@calculator:\s*(.+)$/i);
if (calcM) {
const item = calcM[1].trim();
if (item && !seen.has(item)) {
seen.add(item);
formulas.push(item);
}
continue;
}
if (/^[A-Za-z0-9_()\s+\-*/^.=]+=.+$/.test(ln) && (/[+\-*/^]/.test(ln) || /\d/.test(ln))) {
if (!seen.has(ln)) {
seen.add(ln);
formulas.push(ln);
}
}
}
return formulas.slice(0, 4);
}
function buildCopilotContext(req) {
const title = String(req?.title || "").trim();
const titleLow = title.toLowerCase();
const reqSub = cleanSubj(req?.subjectId);
const taskIdLow = String(req?.taskId || "").trim().toLowerCase();
const terms = tokenizeTerms(title);
const notes = Array.isArray(req?.notes) ? req.notes : [];
const mistakes = Array.isArray(req?.mistakes) ? req.mistakes : [];
const flashcards = Array.isArray(req?.flashcards) ? req.flashcards : [];
const todayKey = String(req?.todayKey || "2026-12-12");
const nDocs = notes.length;
const df =  new Map();
for (const t of terms) df.set(t, 0);
for (const n of notes) {
const hay = `${n?.title || ""}
${(n?.tags || []).join(" ")}
${n?.body || ""}`.toLowerCase();
for (const t of terms) {
if (hay.includes(t)) df.set(t, (df.get(t) || 0) + 1);
}
}
const noteHits = [];
for (const n of notes) {
if (!n || !n.id) continue;
const nTitle = String(n.title || "");
const nBody = String(n.body || "");
const tLow = nTitle.toLowerCase();
const bLow = nBody.toLowerCase();
const tagLow = (n.tags || []).join(" ").toLowerCase();
let score = 0;
let firstPos = -1;
if (titleLow && tLow.includes(titleLow)) score += 5;
if (titleLow && bLow.includes(titleLow)) score += 2.5;
for (const term of terms) {
const docFreq = df.get(term) || 0;
if (docFreq === 0) continue;
const idf = Math.log(1 + (nDocs - docFreq + 0.5) / (docFreq + 0.5));
let tf = 0;
if (tLow.includes(term)) tf += 2.5;
if (tagLow.includes(term)) tf += 1.8;
const idx = bLow.indexOf(term);
if (idx >= 0) {
tf += 1;
if (firstPos < 0 || idx < firstPos) firstPos = idx;
}
if (tf > 0) score += idf * (tf * 2.2 / (tf + 1.2));
}
const hasWikiLink = Boolean(
titleLow && (bLow.includes(`[[${titleLow}]]`) || bLow.includes(`@[${titleLow}]`)) || taskIdLow && (bLow.includes(taskIdLow) || bLow.includes(`|${taskIdLow}]`))
);
if (hasWikiLink) score += 4;
const nSub = cleanSubj(n.subjectId);
if (reqSub && nSub && reqSub === nSub) {
score += 1.5;
}
if (score > 0.2) {
const start = firstPos > 24 ? firstPos - 20 : 0;
const snippet = nBody.slice(start, start + 110).replace(/\s+/g, " ").trim();
noteHits.push({
id: String(n.id),
title: nTitle || "Untitled",
snippet,
score: Number(score.toFixed(4)),
formulas: extractFormulas(nBody)
});
}
}
noteHits.sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));
const matchedMistakes = [];
for (const m of mistakes) {
if (!m || !m.id || m.reviewed) continue;
const mSub = cleanSubj(m.subjectId);
const hay = `${m.topic || ""} ${m.fix || ""}`.toLowerCase();
const subMatch = Boolean(reqSub && mSub && reqSub === mSub);
const kwMatch = terms.some((t) => hay.includes(t));
if (subMatch || kwMatch) {
matchedMistakes.push({
id: String(m.id),
topic: String(m.topic || ""),
fix: String(m.fix || "")
});
}
}
let dueFlashcardsCount = 0;
for (const f of flashcards) {
if (!f || f._del) continue;
if (reqSub && cleanSubj(f.subjectId) !== reqSub) continue;
const due = String(f.nextReview || f.due || "");
if (!due || due <= todayKey) dueFlashcardsCount++;
}
return {
notes: noteHits.slice(0, 5),
mistakes: matchedMistakes.slice(0, 5),
dueFlashcardsCount
};
}

Object.defineProperty(__exp, "buildCopilotContext", { enumerable: true, get: () => buildCopilotContext });
});
__def("compute-worker-entry.ts", function(__req, __exp) {
const { evaluateCasExpression } = __req("cas/index.ts");
const { parseText } = __req("features/timetable/layout-parser.js");
const { computeAdaptiveSchedule } = __req("planner/scheduler.ts");
const { previewRatings, scheduleFsrsReview } = __req("fsrs/fsrs.ts");
const { buildCopilotContext } = __req("copilot/context-graph.ts");
const workerSelf = globalThis;
const cancelledIds =  new Set();
const SHSID_PERCENT_BANDS = [
[93, 4.5],
[88, 4.2],
[83, 3.9],
[78, 3.6],
[73, 3.3],
[68, 3],
[60, 2.6],
[0, 0]
];
const DEFAULT_LEVEL_OFFSETS = {
AP: 0,
AL: 0,
IB: 0,
"H+": -0.1,
H: -0.2,
"S+": -0.35,
S: -0.5,
IX: -0.2,
C5: -0.3,
I34: -0.4,
I2: -0.5
};
function shsidBasePoint(score) {
for (const [minScore, pts] of SHSID_PERCENT_BANDS) {
if (score >= minScore) return pts;
}
return 0;
}
function rankNotesBm25(query, docs, limit = 25) {
const qNorm = String(query || "").trim().toLowerCase();
if (!qNorm || !docs.length) return [];
const terms = [...new Set(qNorm.split(/[\s,.;:!?/\\()[\]{}"'`]+/).filter(Boolean))];
if (!terms.length) return [];
const nDocs = docs.length;
const df =  new Map();
for (const term of terms) df.set(term, 0);
for (const d of docs) {
const hay = `${d.title || ""}
${(d.tags || []).join(" ")}
${d.body || ""}`.toLowerCase();
for (const term of terms) {
if (hay.includes(term)) df.set(term, (df.get(term) ?? 0) + 1);
}
}
const hits = [];
for (const d of docs) {
const titleLow = String(d.title || "").toLowerCase();
const tagsLow = (d.tags || []).join(" ").toLowerCase();
const bodyLow = String(d.body || "").toLowerCase();
let score = 0;
let firstPos = -1;
if (titleLow.includes(qNorm)) score += 6;
if (bodyLow.includes(qNorm)) score += 3;
for (const term of terms) {
const docFreq = df.get(term) ?? 0;
if (docFreq === 0) continue;
const idf = Math.log(1 + (nDocs - docFreq + 0.5) / (docFreq + 0.5));
let tf = 0;
if (titleLow.includes(term)) tf += 2.5;
if (tagsLow.includes(term)) tf += 2;
const idx = bodyLow.indexOf(term);
if (idx >= 0) {
tf += 1;
if (firstPos < 0 || idx < firstPos) firstPos = idx;
}
if (tf > 0) score += idf * (tf * 2.2 / (tf + 1.2));
}
if (score > 0) {
const rawBody = String(d.body || "");
const start = firstPos > 30 ? firstPos - 24 : 0;
const snippet = rawBody.slice(start, start + 120).replace(/\s+/g, " ").trim();
hits.push({ id: d.id, score: Number(score.toFixed(4)), snippet });
}
}
hits.sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));
return hits.slice(0, Math.max(1, Math.min(200, limit)));
}
function collectSweepCourses(stateRaw) {
const st = stateRaw || {};
const out = [];
if (Array.isArray(st.courses)) {
for (const item of st.courses) {
const sc = Number(item?.score);
if (!Number.isFinite(sc)) continue;
const cr = Number(item?.credit);
const lvl = String(item?.levelId || item?.level || "H");
const off = typeof item?.offset === "number" ? item.offset : DEFAULT_LEVEL_OFFSETS[lvl] ?? -0.2;
out.push({ label: String(item?.name || item?.title || "Course"), score: sc, credit: Number.isFinite(cr) && cr > 0 ? cr : 1, offset: off });
}
return out;
}
const sems = st.semesters || {};
for (const [semKey, map] of Object.entries(sems)) {
if (!map || typeof map !== "object") continue;
for (const [slotId, entry] of Object.entries(map)) {
if (!entry || typeof entry !== "object") continue;
const sc = Number(entry.score);
if (!Number.isFinite(sc)) continue;
const cr = Number(entry.credit);
const lvl = String(entry.levelId || "H");
const off = typeof entry.offset === "number" ? entry.offset : DEFAULT_LEVEL_OFFSETS[lvl] ?? -0.2;
out.push({ label: `${semKey}:${slotId}`, score: sc, credit: Number.isFinite(cr) && cr > 0 ? cr : 1, offset: off });
}
}
return out;
}
function runGpaSweep(id, stateRaw, targetGpa) {
const courses = collectSweepCourses(stateRaw);
const totalCredits = courses.reduce((s, c) => s + c.credit, 0);
const pointFor = (sc, off) => Math.max(0, shsidBasePoint(sc) + off);
const totalPoints = courses.reduce((s, c) => s + pointFor(c.score, c.offset) * c.credit, 0);
const baselineGpa = totalCredits > 0 ? totalPoints / totalCredits : null;
const deltas = [];
for (const c of courses) {
if (cancelledIds.has(id)) break;
if (baselineGpa === null || c.score >= 100) continue;
const nextPts = totalPoints + (pointFor(Math.min(100, c.score + 5), c.offset) - pointFor(c.score, c.offset)) * c.credit;
const nextGpa = nextPts / totalCredits;
deltas.push({
courseTitle: c.label,
currentScore: c.score,
plusFiveGpa: Number(nextGpa.toFixed(4)),
deltaGpa: Number((nextGpa - baselineGpa).toFixed(4))
});
}
deltas.sort((a, b) => b.deltaGpa - a.deltaGpa);
return {
overallGpa: baselineGpa !== null ? Number(baselineGpa.toFixed(4)) : null,
targetGpa: typeof targetGpa === "number" ? targetGpa : null,
courseCount: courses.length,
topLeverage: deltas.slice(0, 8)
};
}
function handleMessage(ev) {
const req = ev.data;
if (!req || typeof req.id !== "number") return;
const id = req.id;
if (req.cancel) {
cancelledIds.add(id);
workerSelf.postMessage({ id, ok: false, cancelled: true, error: "Cancelled" });
return;
}
try {
if (req.op === "cas.eval") {
const p = req.payload || {};
const res = evaluateCasExpression(String(p.expr || ""));
workerSelf.postMessage({ id, ok: true, result: res });
return;
}
if (req.op === "cas.batch") {
const p = req.payload || {};
const exprs = Array.isArray(p.exprs) ? p.exprs : [];
const out = [];
for (const ex of exprs) {
if (cancelledIds.has(id)) {
cancelledIds.delete(id);
workerSelf.postMessage({ id, ok: false, cancelled: true, error: "Cancelled" });
return;
}
out.push(evaluateCasExpression(String(ex || "")));
}
workerSelf.postMessage({ id, ok: true, result: out });
return;
}
if (req.op === "notes.search") {
const p = req.payload || {};
const hits = rankNotesBm25(String(p.query || ""), Array.isArray(p.docs) ? p.docs : [], p.limit ?? 25);
workerSelf.postMessage({ id, ok: true, result: hits });
return;
}
if (req.op === "timetable.parse") {
const p = req.payload || {};
const parsed = parseText(String(p.text || ""), p.opts || {});
workerSelf.postMessage({ id, ok: true, result: parsed });
return;
}
if (req.op === "gpa.sweep") {
const p = req.payload || {};
const swept = runGpaSweep(id, p.state, p.targetGpa);
if (cancelledIds.has(id)) {
cancelledIds.delete(id);
workerSelf.postMessage({ id, ok: false, cancelled: true, error: "Cancelled" });
return;
}
workerSelf.postMessage({ id, ok: true, result: swept });
return;
}
if (req.op === "planner.schedule") {
const p = req.payload || {};
const planOut = computeAdaptiveSchedule(p);
workerSelf.postMessage({ id, ok: true, result: planOut });
return;
}
if (req.op === "fsrs.preview") {
const p = req.payload || {};
const map = previewRatings(p.card || { front: "", back: "" }, String(p.todayKey || "2026-12-12"), p.examDaysLeft ?? null);
workerSelf.postMessage({ id, ok: true, result: map });
return;
}
if (req.op === "fsrs.review") {
const p = req.payload || {};
const rev = scheduleFsrsReview(p.card || { front: "", back: "" }, p.rating || 3, String(p.todayKey || "2026-12-12"), p.examDaysLeft ?? null);
workerSelf.postMessage({ id, ok: true, result: rev });
return;
}
if (req.op === "copilot.context") {
const p = req.payload || {};
const out = buildCopilotContext(p);
workerSelf.postMessage({ id, ok: true, result: out });
return;
}
workerSelf.postMessage({ id, ok: false, error: `Unknown op: ${String(req.op)}` });
} catch (err) {
workerSelf.postMessage({
id,
ok: false,
error: err instanceof Error ? err.message : "Worker execution failed"
});
} finally {
cancelledIds.delete(id);
}
}
workerSelf.addEventListener("message", handleMessage);
workerSelf.postMessage({ type: "ready", version: "noema-compute-v1" });
});
__req("compute-worker-entry.ts");
})();
//# sourceMappingURL=compute-worker.js.map