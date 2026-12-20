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
__def("core/compute-client.ts", function(__req, __exp) {
const { evaluateCasExpression } = __req("cas/index.ts");
const { computeAdaptiveSchedule } = __req("planner/scheduler.ts");
const { previewRatings, scheduleFsrsReview } = __req("fsrs/fsrs.ts");
const { buildCopilotContext } = __req("copilot/context-graph.ts");
const REQUEST_TIMEOUT_MS = 8e3;
const isStop = (err) => err instanceof Error && (err.name === "AbortError" || err.name === "TimeoutError");
function rankNotesLocal(query, docs, limit = 25) {
const qLow = String(query || "").trim().toLowerCase();
if (!qLow) return [];
const hits = [];
for (const d of docs) {
const title = String(d.title || "").toLowerCase();
const body = String(d.body || "");
const bodyLow = body.toLowerCase();
let score = 0;
if (title.includes(qLow)) score += 4;
if (bodyLow.includes(qLow)) score += 2;
if (score > 0) {
hits.push({ id: d.id, score, snippet: body.slice(0, 120).replace(/\s+/g, " ").trim() });
}
}
hits.sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));
return hits.slice(0, Math.max(1, limit));
}
function createComputeClient(opts) {
let worker = null;
let workerActive = false;
let lastActiveAt = 0;
let nextId = 1;
const timeoutMs = Number(opts?.timeoutMs) > 0 ? Number(opts?.timeoutMs) : REQUEST_TIMEOUT_MS;
const pending =  new Map();
const rejectAll = (reason, isTimeout) => {
for (const [, job] of pending.entries()) {
clearTimeout(job.timer);
job.cleanupAbort();
const err = new Error(reason);
if (isTimeout) err.name = "TimeoutError";
job.reject(err);
}
pending.clear();
};
const ensureWorker = () => {
if (worker) return worker;
if (typeof Worker !== "function") return null;
try {
const buildTag = encodeURIComponent(String(globalThis.APP_BUILD || "dev"));
worker = new Worker(`dist/compute-worker.js?v=${buildTag}`);
worker.addEventListener("message", (ev) => {
const msg = ev.data;
if (!msg) return;
if (msg.type === "ready") {
workerActive = true;
return;
}
if (typeof msg.id !== "number") return;
workerActive = true;
lastActiveAt = Date.now();
const job = pending.get(msg.id);
if (!job) return;
pending.delete(msg.id);
clearTimeout(job.timer);
job.cleanupAbort();
if (msg.cancelled) {
job.reject(new DOMException("Aborted", "AbortError"));
} else if (msg.ok) {
job.resolve(msg.result);
} else {
job.reject(new Error(msg.error || "Compute worker error"));
}
});
worker.addEventListener("error", (err) => {
workerActive = false;
const w = worker;
worker = null;
try {
w?.terminate();
} catch (_) {
}
rejectAll(err?.message || "Compute worker crashed");
});
return worker;
} catch {
worker = null;
workerActive = false;
return null;
}
};
const callWorker = (op, payload, signal) => {
if (signal?.aborted) {
return Promise.reject(new DOMException("Aborted", "AbortError"));
}
const w = ensureWorker();
if (!w) return Promise.reject(new Error("Worker unavailable"));
const id = nextId++;
return new Promise((resolve, reject) => {
const onAbort = () => {
const job = pending.get(id);
if (!job) return;
pending.delete(id);
clearTimeout(job.timer);
try {
w.postMessage({ id, cancel: true });
} catch (_) {
}
reject(new DOMException("Aborted", "AbortError"));
};
if (signal) signal.addEventListener("abort", onAbort, { once: true });
const timer = setTimeout(() => {
const job = pending.get(id);
if (!job) return;
pending.delete(id);
job.cleanupAbort();
try {
w.terminate();
} catch (_) {
}
if (worker === w) {
worker = null;
workerActive = false;
}
const tErr = new Error(`Timeout: ${op}`);
tErr.name = "TimeoutError";
job.reject(tErr);
rejectAll(`Timeout: ${op}`, true);
}, timeoutMs);
pending.set(id, {
resolve,
reject,
timer,
cleanupAbort: () => {
if (signal) signal.removeEventListener("abort", onAbort);
}
});
try {
lastActiveAt = Date.now();
w.postMessage({ id, op, payload });
} catch (err) {
pending.delete(id);
clearTimeout(timer);
if (signal) signal.removeEventListener("abort", onAbort);
reject(err instanceof Error ? err : new Error("Failed to post message to compute worker"));
}
});
};
const run = async (op, payload, fb, signal) => {
try {
return await callWorker(op, payload, signal);
} catch (err) {
if (isStop(err)) throw err;
return fb();
}
};
return {
casEval: (expr, signal) => run("cas.eval", { expr }, () => evaluateCasExpression(expr), signal),
casBatch: (exprs, signal) => run("cas.batch", { exprs }, () => exprs.map((ex) => evaluateCasExpression(ex)), signal),
notesSearch: (query, docs, limit = 25, signal) => run("notes.search", { query, docs, limit }, () => rankNotesLocal(query, docs, limit), signal),
timetableParse: (text, opts2 = {}, signal) => callWorker("timetable.parse", { text, opts: opts2 }, signal),
gpaSweep: (state, targetGpa, signal) => callWorker("gpa.sweep", { state, targetGpa }, signal),
planSchedule: (input, signal) => run("planner.schedule", input, () => computeAdaptiveSchedule(input), signal),
fsrsPreview: (card, todayKey, examDaysLeft = null, signal) => run("fsrs.preview", { card, todayKey, examDaysLeft }, () => previewRatings(card, todayKey, examDaysLeft), signal),
fsrsReview: (card, rating, todayKey, examDaysLeft = null, signal) => run("fsrs.review", { card, rating, todayKey, examDaysLeft }, () => scheduleFsrsReview(card, rating, todayKey, examDaysLeft), signal),
copilotContext: (req, signal) => run("copilot.context", req, () => buildCopilotContext(req), signal),
isWorkerActive() {
return workerActive;
},
getPendingCount() {
return pending.size;
},
getLastActiveAt() {
return lastActiveAt;
},
terminate() {
workerActive = false;
const w = worker;
worker = null;
try {
w?.terminate();
} catch (_) {
}
rejectAll("Compute client terminated");
}
};
}
let singletonClient = null;
function getComputeClient() {
if (!singletonClient) singletonClient = createComputeClient();
return singletonClient;
}

Object.defineProperty(__exp, "createComputeClient", { enumerable: true, get: () => createComputeClient });
Object.defineProperty(__exp, "getComputeClient", { enumerable: true, get: () => getComputeClient });
});
__def("notes-desk/notes-i18n.js", function(__req, __exp) {
const NOTES_DICT = {
en: {
note_popout: 'Pop Out',
note_unsaved_title: 'Unsaved Changes',
note_unsaved_msg: 'Save changes before closing, or discard them?',
note_dont_save: "Don't Save",
note_dirty: 'Unsaved',
note_saved_badge: 'Saved',
note_tags_ph: 'Tags (comma separated)',
note_write: 'Write',
note_preview: 'Read',
notes_starred: 'Starred',
note_conflict_msg: 'Linked Instant Note has newer edits.',
note_load_instant: 'Load Instant Note',
note_keep_official: 'Keep Saved Copy',
instant_btn_tip: 'Instant Note (Auto-saved)',
instant_title_ph: 'Instant Note…',
instant_autosaved: 'Auto-saved',
instant_history: 'History',
instant_history_empty: 'No instant notes yet.',
instant_save_official: 'Save as Note',
instant_preserve_short: 'Save',
instant_shade_tip: 'WindowShade (collapse / expand)',
instant_ruler_tip: 'Toggle Formatting Ruler',
instant_at_hint: '@ tools',
instant_max5_warn: 'Maximum 5 hovering Instant Notes open.',
instant_parked_msg: '{n} Instant Note(s) safely parked · auto-saved',
instant_restore: 'Restore',
instant_promoted: 'Saved as Note',
instant_storage_warn: 'Recovered Instant Notes cache cleanly.',
note_popup_blocked: 'Popup blocked — opened in full-window workspace.'
},
zh: {
note_popout: '独立窗口',
note_unsaved_title: '未保存的改动',
note_unsaved_msg: '关闭前保存这些更改，还是放弃？',
note_dont_save: '放弃更改',
note_dirty: '未保存',
note_saved_badge: '已保存',
note_tags_ph: '标签（逗号分隔）',
note_write: '编辑',
note_preview: '预览',
notes_starred: '星标',
note_conflict_msg: '关联的随手记存在较新修改。',
note_load_instant: '载入随手记内容',
note_keep_official: '保留已保存版本',
instant_btn_tip: '随手悬浮记（自动保存）',
instant_title_ph: '随手记标题…',
instant_autosaved: '自动保存',
instant_history: '历史',
instant_history_empty: '暂无随手记历史。',
instant_save_official: '保存为笔记',
instant_preserve_short: '保存',
instant_shade_tip: '卷起 / 展开窗口',
instant_ruler_tip: '显示 / 隐藏格式标尺',
instant_at_hint: '@ 工具',
instant_max5_warn: '最多同时悬浮打开 5 张随手记。',
instant_parked_msg: '已安全暂存 {n} 张随手记 · 自动保存',
instant_restore: '召回显示',
instant_promoted: '已保存为笔记',
instant_storage_warn: '已安全恢复随手记本地缓存。',
note_popup_blocked: '弹窗被拦截，已在全屏窗口中打开。'
}
};
function nt(key, zhFlag, vars) {
const table = zhFlag ? NOTES_DICT.zh : NOTES_DICT.en;
let str = Object.prototype.hasOwnProperty.call(table, key)
? table[key]
: (Object.prototype.hasOwnProperty.call(NOTES_DICT.en, key) ? NOTES_DICT.en[key] : key);
if (vars) {
for (const k of Object.keys(vars)) {
str = str.split('{' + k + '}').join(String(vars[k]));
}
}
return str;
}
Object.defineProperty(__exp, "nt", { enumerable: true, get: () => nt });
});
__def("core/alarms.js", function(__req, __exp) {
const { getStore, safeStorage } = __req("core/env.js");
const { getUnifiedTasks, setTaskDone } = __req("core/tasks.js");
const { pad2, parseHm } = __req("core/omnibar.js");

const LS_ALARMS = 'sp.v10.alarms';
const LS_PREFS = 'sp.v10.alarmPrefs';
const LS_NOTIFS = 'sp.v10.notifs';
const LS_NOTIF_DISMISSED = 'sp.v10.notifDismissed';
const DEFAULT_ALARM_PREFS = Object.freeze({
enabled: true,
hwLeadMins: 20,
ictaEveTime: '20:00',
ictaPreMins: 30,
sound: true,
mutedKeys: {}
});
const EXAM_RE = /\b(icta|test|quiz|exam|midterm|final)\b|测验|考试|小测/i;
const firedKeys = new Set();
let activeSnoozes = [];
function resetAlarmRuntime() {
firedKeys.clear();
activeSnoozes = [];
try {
safeStorage()?.removeItem(LS_NOTIFS);
safeStorage()?.removeItem(LS_NOTIF_DISMISSED);
} catch (_) {}
}
function shiftHm(hhmm, deltaMins) {
const p = parseHm(hhmm);
if (!p) return null;
const clamped = Math.max(0, Math.min(23 * 60 + 59, p.totalMins + Math.round(deltaMins)));
return `${pad2(Math.floor(clamped / 60))}:${pad2(clamped % 60)}`;
}
function formatDayKeyLocal(d) {
const dt = d instanceof Date ? d : new Date(d);
return `${dt.getFullYear()}-${pad2(dt.getMonth() + 1)}-${pad2(dt.getDate())}`;
}
function timestampForDayHm(dayKey, hhmm) {
const m = String(dayKey || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
const hm = parseHm(hhmm);
if (!m || !hm) return NaN;
return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), hm.h, hm.m, 0, 0).getTime();
}
function getAlarmPrefs(deps = {}) {
const store = deps.store || getStore();
let raw = store?.settings?.()?.v10AlarmPrefs;
if (!raw || typeof raw !== 'object') {
try {
const ls = safeStorage()?.getItem(LS_PREFS);
if (ls) raw = JSON.parse(ls);
} catch (_) {}
}
const src = raw && typeof raw === 'object' ? raw : {};
const ictaHm = parseHm(src.ictaEveTime)?.str || DEFAULT_ALARM_PREFS.ictaEveTime;
const lead = Number(src.hwLeadMins);
const pre = Number(src.ictaPreMins);
return {
enabled: src.enabled !== false,
hwLeadMins: Number.isFinite(lead) && lead >= 5 && lead <= 120 ? Math.round(lead) : DEFAULT_ALARM_PREFS.hwLeadMins,
ictaEveTime: ictaHm,
ictaPreMins: Number.isFinite(pre) && pre >= 5 && pre <= 120 ? Math.round(pre) : DEFAULT_ALARM_PREFS.ictaPreMins,
sound: src.sound !== false,
mutedKeys: src.mutedKeys && typeof src.mutedKeys === 'object' ? { ...src.mutedKeys } : {}
};
}
function setAlarmPrefs(patch = {}, deps = {}) {
const store = deps.store || getStore();
const next = { ...getAlarmPrefs({ store }), ...patch };
if (patch.mutedKeys) next.mutedKeys = { ...patch.mutedKeys };
try { safeStorage()?.setItem(LS_PREFS, JSON.stringify(next)); } catch (_) {}
try { store?.setSettings?.({ v10AlarmPrefs: next }); } catch (_) {}
return next;
}
function getCustomAlarms(deps = {}) {
const store = deps.store || getStore();
let raw = store?.settings?.()?.v10Alarms;
if (!Array.isArray(raw)) {
try {
const ls = safeStorage()?.getItem(LS_ALARMS);
if (ls) raw = JSON.parse(ls);
} catch (_) {}
}
if (!Array.isArray(raw)) return [];
return raw
.filter((a) => a && typeof a === 'object' && parseHm(a.time))
.map((a) => ({
id: String(a.id || ''),
time: parseHm(a.time).str,
label: String(a.label || 'Alarm').slice(0, 120),
enabled: a.enabled !== false,
days: Array.isArray(a.days) ? a.days.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6) : [],
subjectId: String(a.subjectId || ''),
kind: 'custom'
}));
}
function writeCustomAlarms(list, deps = {}) {
const store = deps.store || getStore();
const clean = (Array.isArray(list) ? list : []).slice(0, 60);
try { safeStorage()?.setItem(LS_ALARMS, JSON.stringify(clean)); } catch (_) {}
try { store?.setSettings?.({ v10Alarms: clean }); } catch (_) {}
return clean;
}
function saveCustomAlarm(input, deps = {}) {
const hm = parseHm(input?.time);
if (!hm) return null;
const list = getCustomAlarms(deps).slice();
const id = input.id ? String(input.id) : `alm_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
const entry = {
id,
time: hm.str,
label: String(input.label || 'Study Bell').trim().slice(0, 120) || 'Study Bell',
enabled: input.enabled !== false,
days: Array.isArray(input.days) ? [...new Set(input.days.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6))].sort() : [],
subjectId: String(input.subjectId || ''),
kind: 'custom'
};
const idx = list.findIndex((x) => x.id === id);
if (idx >= 0) list[idx] = entry;
else list.push(entry);
writeCustomAlarms(list, deps);
return entry;
}
function toggleCustomAlarm(id, enabled, deps = {}) {
const list = getCustomAlarms(deps).map((a) => (a.id === id ? { ...a, enabled: typeof enabled === 'boolean' ? enabled : !a.enabled } : a));
writeCustomAlarms(list, deps);
return list.find((a) => a.id === id) || null;
}
function deleteCustomAlarm(id, deps = {}) {
const next = getCustomAlarms(deps).filter((a) => a.id !== id);
writeCustomAlarms(next, deps);
return next;
}
function toggleSyncedAlarmMute(muteKey, muted, deps = {}) {
const prefs = getAlarmPrefs(deps);
const nextMuted = { ...prefs.mutedKeys };
const willMute = typeof muted === 'boolean' ? muted : !nextMuted[muteKey];
if (willMute) nextMuted[muteKey] = true;
else delete nextMuted[muteKey];
return setAlarmPrefs({ mutedKeys: nextMuted }, deps);
}
function isExamOrIctaTask(task) {
if (!task) return false;
const raw = task.raw || {};
const cat = String(raw.category || '').toLowerCase();
if (cat === 'exam' || cat === 'test' || cat === 'quiz' || cat === 'icta') return true;
const tags = Array.isArray(raw.tags) ? raw.tags.map((x) => String(x).toLowerCase()) : [];
if (tags.some((tg) => tg === 'exam' || tg === 'test' || tg === 'quiz' || tg === 'icta')) return true;
return EXAM_RE.test(String(task.title || ''));
}
function isHighPriorityTask(task) {
if (!task) return false;
const p = String(task.priority || '').toLowerCase();
const rp = String(task.raw?.priority || '').toLowerCase();
return p === 'high' || p === 'urgent' || rp === 'ui' || rp === 'high' || rp === 'urgent';
}
function addDaysLocal(dayKey, delta) {
const m = String(dayKey || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
if (!m) return '';
const dt = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]) + delta);
return formatDayKeyLocal(dt);
}
function diffDaysLocal(dayKeyA, dayKeyB) {
const ma = String(dayKeyA || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
const mb = String(dayKeyB || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
if (!ma || !mb) return 0;
const ua = Date.UTC(Number(ma[1]), Number(ma[2]) - 1, Number(ma[3]));
const ub = Date.UTC(Number(mb[1]), Number(mb[2]) - 1, Number(mb[3]));
return Math.round((ub - ua) / 86400000);
}
function indexTodayLessonsBySubject(todayLessons) {
const bySubject = new Map();
for (const l of todayLessons) {
const sid = l?.subjectId || l?.entry?.subjectId || '';
if (!sid || bySubject.has(sid)) continue;
const lessonStart = parseHm(l.start || l.period?.start)?.str || '';
if (!lessonStart) continue;
bySubject.set(sid, {
lessonStart,
room: (l?.room || l?.entry?.room || '').trim()
});
}
return bySubject;
}
function makeSyncedAlarm(prefs, todayKey, task, fields) {
const { muteKey, time, triggerAt } = fields;
return {
id: muteKey,
muteKey,
dayKey: todayKey,
triggerAt: triggerAt !== undefined ? triggerAt : timestampForDayHm(todayKey, time),
shortTitle: task.title,
room: '',
subjectId: task.subjectId || '',
leadMins: 0,
enabled: !prefs.mutedKeys[muteKey],
taskRef: task,
kind: 'synced',
...fields
};
}
function deriveOverdueTaskAlarm(task, ctx) {
const daysOver = diffDaysLocal(task.dueDate, ctx.todayKey);
if (daysOver < 1 || daysOver > 2) return null;
return makeSyncedAlarm(ctx.prefs, ctx.todayKey, task, {
muteKey: `overdue:${task.kind}:${task.id}`,
category: 'overdue',
time: ctx.nowHm,
dueDate: task.dueDate,
daysOverdue: daysOver,
triggerAt: ctx.nowMs,
title: `Overdue ${daysOver}d · ${ctx.subjPrefix}${task.title}`,
meta: `Due ${task.dueDate} (${daysOver}d overdue · gives up after 2d)`,
notes: String(task.raw?.notes || ''),
estMinutes: Number(task.estMinutes) || 25,
subjectName: ctx.subj,
badgeText: `OVERDUE ${daysOver}D`
});
}
function deriveExamTomorrowAlarm(task, ctx) {
const time = ctx.prefs.ictaEveTime;
return makeSyncedAlarm(ctx.prefs, ctx.todayKey, task, {
muteKey: `icta_eve:${task.kind}:${task.id}`,
category: 'icta_eve',
time,
title: `Exam / ICTA Tomorrow · ${ctx.subjPrefix}${task.title}`,
meta: `${ctx.subj ? ctx.subj + ' · ' : ''}Review tonight for tomorrow`,
badgeText: 'ICTA TMRW'
});
}
function deriveExamTodayAlarm(task, ctx) {
const lesson = ctx.lessonBySubject.get(task.subjectId) || null;
const lessonStart = lesson?.lessonStart || '';
const room = lesson?.room || '';
const time = lessonStart ? shiftHm(lessonStart, -ctx.prefs.ictaPreMins) : '07:30';
return makeSyncedAlarm(ctx.prefs, ctx.todayKey, task, {
muteKey: `icta_day:${task.kind}:${task.id}`,
category: 'icta_day',
time,
title: `Exam / ICTA Today · ${ctx.subjPrefix}${task.title}${room ? ` · ${room}` : ''}`,
meta: lessonStart
? `${ctx.prefs.ictaPreMins}m before ${lessonStart} class${room ? ' · Rm ' + room : ''}`
: 'Exam / ICTA readiness check',
room,
leadMins: lessonStart ? ctx.prefs.ictaPreMins : 0,
badgeText: 'ICTA TODAY'
});
}
function deriveHandinTodayAlarm(task, ctx) {
const lesson = ctx.lessonBySubject.get(task.subjectId) || null;
const lessonStart = lesson?.lessonStart || '';
const room = lesson?.room || '';
const explicitDueHm = parseHm(task.raw?.dueTime)?.str || '';
let time = ctx.nowHm < '08:00' ? '08:00' : '19:30';
let meta = 'Due today · Hand-in check';
if (lessonStart) {
time = shiftHm(lessonStart, -ctx.prefs.hwLeadMins);
meta = `Hand in in ${ctx.prefs.hwLeadMins}m before ${lessonStart}${room ? ' · Rm ' + room : ''}`;
} else if (explicitDueHm) {
time = shiftHm(explicitDueHm, -ctx.prefs.hwLeadMins);
meta = `Hand in in ${ctx.prefs.hwLeadMins}m before ${explicitDueHm}`;
}
return makeSyncedAlarm(ctx.prefs, ctx.todayKey, task, {
muteKey: `handin:${task.kind}:${task.id}`,
category: 'handin',
time,
title: `Hand in in ${ctx.prefs.hwLeadMins}m · ${ctx.subjPrefix}${task.title}${room ? ` · Rm ${room}` : ''}`,
meta,
room,
leadMins: ctx.prefs.hwLeadMins,
badgeText: room ? `RM ${room}` : `${ctx.prefs.hwLeadMins}M PRE`
});
}
function deriveHighPriorityTaskAlarm(task, ctx) {
const muteKey = `high:${task.kind}:${task.id}`;
if (task.dueDate === ctx.tomorrowKey) {
return makeSyncedAlarm(ctx.prefs, ctx.todayKey, task, {
muteKey,
category: 'high',
time: ctx.prefs.ictaEveTime,
title: `Important Tomorrow · ${ctx.subjPrefix}${task.title}`,
meta: 'High-priority check for tomorrow',
badgeText: 'IMPORTANT'
});
}
const lesson = ctx.lessonBySubject.get(task.subjectId) || null;
const lessonStart = lesson?.lessonStart || '';
const room = lesson?.room || '';
const time = lessonStart ? shiftHm(lessonStart, -ctx.prefs.hwLeadMins) : (ctx.nowHm < '08:00' ? '08:00' : '19:30');
return makeSyncedAlarm(ctx.prefs, ctx.todayKey, task, {
muteKey,
category: 'high',
time,
title: `Important · ${ctx.subjPrefix}${task.title}${room ? ` · Rm ${room}` : ''}`,
meta: lessonStart ? `${ctx.prefs.hwLeadMins}m before ${lessonStart}${room ? ' · Rm ' + room : ''}` : 'Auto-armed priority alert',
room,
leadMins: lessonStart ? ctx.prefs.hwLeadMins : 0,
badgeText: 'PRIORITY'
});
}
function deriveTaskSyncedAlarm(task, baseCtx) {
if (!task || task.done) return null;
const due = task.dueDate || '';
const subj = task.subjectId
? (baseCtx.store.subjectName?.(task.subjectId) || baseCtx.store.subjectById?.(task.subjectId)?.name || '').trim()
: '';
const ctx = { ...baseCtx, subj, subjPrefix: subj ? `${subj} — ` : '' };
if (due && due < ctx.todayKey) return deriveOverdueTaskAlarm(task, ctx);
const exam = isExamOrIctaTask(task);
if (exam && due === ctx.tomorrowKey) return deriveExamTomorrowAlarm(task, ctx);
if (exam && due === ctx.todayKey) return deriveExamTodayAlarm(task, ctx);
if (due === ctx.todayKey) return deriveHandinTodayAlarm(task, ctx);
if (isHighPriorityTask(task)) return deriveHighPriorityTaskAlarm(task, ctx);
return null;
}
function computeSyncedAlarms(now = new Date(), deps = {}) {
const store = deps.store || getStore();
const prefs = getAlarmPrefs({ store });
if (!store || !prefs.enabled) return [];
const dt = now instanceof Date ? now : new Date(now);
const todayKey = formatDayKeyLocal(dt);
const todayLessons = typeof store.lessonsFor === 'function' ? (store.lessonsFor(todayKey) || []) : [];
const baseCtx = {
store,
prefs,
todayKey,
tomorrowKey: addDaysLocal(todayKey, 1),
nowHm: `${pad2(dt.getHours())}:${pad2(dt.getMinutes())}`,
nowMs: dt.getTime(),
lessonBySubject: indexTodayLessonsBySubject(todayLessons)
};
const out = [];
for (const task of getUnifiedTasks({ includeDone: false }, { store })) {
const alarm = deriveTaskSyncedAlarm(task, baseCtx);
if (alarm) out.push(alarm);
}
out.sort((a, b) => (a.triggerAt || 0) - (b.triggerAt || 0));
return out;
}
function getAllArmedAlarms(now = new Date(), deps = {}) {
const dt = now instanceof Date ? now : new Date(now);
const todayKey = formatDayKeyLocal(dt);
const monIdx = (dt.getDay() + 6) % 7;
const synced = computeSyncedAlarms(dt, deps);
const custom = getCustomAlarms(deps).map((ca) => {
const matchesToday = ca.days.length === 0 || ca.days.includes(monIdx);
let triggerAt = timestampForDayHm(todayKey, ca.time);
let targetDay = todayKey;
if (!matchesToday || triggerAt < dt.getTime() - 60000) {
for (let d = 1; d <= 7; d++) {
const dKey = addDaysLocal(todayKey, d);
const w = (monIdx + d) % 7;
if (ca.days.length === 0 || ca.days.includes(w)) {
targetDay = dKey;
triggerAt = timestampForDayHm(dKey, ca.time);
break;
}
}
}
return {
...ca,
dayKey: targetDay,
triggerAt,
title: ca.label,
shortTitle: ca.label,
meta: ca.days.length ? `${ca.days.length}d repeat` : 'Once',
badgeText: 'CUSTOM'
};
});
return { synced, custom };
}
function getNextUpcomingAlarm(now = new Date(), deps = {}) {
const dt = now instanceof Date ? now : new Date(now);
const nowMs = dt.getTime();
const { synced, custom } = getAllArmedAlarms(dt, deps);
const all = [...synced, ...custom].filter((a) => a.enabled && Number.isFinite(a.triggerAt) && a.triggerAt >= nowMs - 60000);
if (!all.length) return null;
all.sort((a, b) => a.triggerAt - b.triggerAt);
const first = all[0];
const minsUntil = Math.max(0, Math.round((first.triggerAt - nowMs) / 60000));
return { ...first, minsUntil };
}
function checkDueAlarms(now = new Date(), deps = {}) {
const dt = now instanceof Date ? now : new Date(now);
const nowMs = dt.getTime();
const todayKey = formatDayKeyLocal(dt);
const monIdx = (dt.getDay() + 6) % 7;
const due = [];
const remainingSnoozes = [];
for (const sn of activeSnoozes) {
if (sn.triggerAt <= nowMs && nowMs - sn.triggerAt < 180000) {
const occ = `snooze:${sn.occurrenceKey}@${sn.snoozeSeq}`;
if (!firedKeys.has(occ)) {
firedKeys.add(occ);
due.push({ ...sn, occurrenceKey: occ, isSnoozed: true });
}
} else if (sn.triggerAt > nowMs) {
remainingSnoozes.push(sn);
}
}
activeSnoozes = remainingSnoozes;
const synced = computeSyncedAlarms(dt, deps);
for (const a of synced) {
if (!a.enabled) continue;
const occ = a.category === 'overdue'
? `${a.id}@${a.dayKey}`
: `${a.id}@${a.dayKey}@${a.time}`;
const inWindow = a.category === 'overdue' || (a.triggerAt <= nowMs && nowMs - a.triggerAt < 120000);
if (inWindow && !firedKeys.has(occ)) {
firedKeys.add(occ);
const item = { ...a, occurrenceKey: occ };
due.push(item);
pushNotification(item, { store: deps.store, now: dt });
}
}
const custom = getCustomAlarms(deps);
for (const ca of custom) {
if (!ca.enabled) continue;
const matchesToday = ca.days.length === 0 || ca.days.includes(monIdx);
if (!matchesToday) continue;
const trig = timestampForDayHm(todayKey, ca.time);
if (trig <= nowMs && nowMs - trig < 120000) {
const occ = `${ca.id}@${todayKey}@${ca.time}`;
if (!firedKeys.has(occ)) {
firedKeys.add(occ);
const item = { ...ca, title: ca.label, shortTitle: ca.label, dayKey: todayKey, triggerAt: trig, occurrenceKey: occ };
due.push(item);
pushNotification(item, { store: deps.store, now: dt });
}
}
}
return due;
}
function readRawNotifStore(key, lsKey, fallback, store) {
const st = store || getStore();
let raw = st?.settings?.()?.[key];
if (raw === undefined) {
try {
const s = safeStorage()?.getItem(lsKey);
if (s) raw = JSON.parse(s);
} catch (_) {}
}
return raw !== undefined ? raw : fallback;
}
function writeRawNotifStore(key, lsKey, val, store) {
const st = store || getStore();
try { safeStorage()?.setItem(lsKey, JSON.stringify(val)); } catch (_) {}
try {
if (st?.setSettings && JSON.stringify(st.settings?.()?.[key]) !== JSON.stringify(val)) {
st.setSettings({ [key]: val });
}
} catch (_) {}
}
function serializeNotif(entry, nowMs) {
const tRef = entry.taskRef;
const kind = String(entry.kind === 'synced' && tRef ? tRef.kind : (entry.taskKind || tRef?.kind || ''));
const taskId = String(tRef?.id || entry.taskId || '');
const taskKey = entry.taskKey || (kind && taskId ? `${kind}:${taskId}` : '');
const id = String(entry.id || (entry.category === 'overdue' && taskKey ? `overdue:${taskKey}` : entry.occurrenceKey || `ntf_${nowMs}`));
return {
id,
category: String(entry.category || 'custom'),
muteKey: String(entry.muteKey || (entry.category === 'overdue' && taskKey ? `overdue:${taskKey}` : '')),
taskKey,
taskKind: kind,
taskId,
occurrenceKey: String(entry.occurrenceKey || ''),
badgeText: String(entry.badgeText || (entry.category === 'overdue' ? 'OVERDUE' : 'BELL')),
title: String(entry.shortTitle || entry.title || 'Reminder').slice(0, 120),
fullTitle: String(entry.title || entry.shortTitle || '').slice(0, 160),
meta: String(entry.meta || '').slice(0, 180),
time: String(entry.time || ''),
dueDate: String(entry.dueDate || tRef?.dueDate || ''),
daysOverdue: Number(entry.daysOverdue) || 0,
estMinutes: Number(entry.estMinutes) || Number(tRef?.estMinutes) || 0,
subjectName: String(entry.subjectName || ''),
notes: String(entry.notes || tRef?.raw?.notes || '').slice(0, 300),
createdAt: Number(entry.createdAt) || nowMs
};
}
function getNotifications(deps = {}) {
const store = deps.store || getStore();
const prefs = getAlarmPrefs({ store });
const rawList = readRawNotifStore('v10Notifications', LS_NOTIFS, [], store);
const dismissed = readRawNotifStore('v10NotifDismissed', LS_NOTIF_DISMISSED, {}, store);
const list = Array.isArray(rawList) ? rawList : [];
const dMap = dismissed && typeof dismissed === 'object' ? dismissed : {};
const todayKey = formatDayKeyLocal(deps.now || new Date());
const openMap = new Map();
if (store) {
for (const tk of getUnifiedTasks({ includeDone: false }, { store })) {
openMap.set(`${tk.kind}:${tk.id}`, tk);
}
}
return list.filter((n) => {
if (!n || !n.id || dMap[n.id]) return false;
if (n.muteKey && prefs.mutedKeys[n.muteKey]) return false;
if (n.taskKey && store) {
const tk = openMap.get(n.taskKey);
if (!tk) return false;
if (n.category === 'overdue') {
const d = tk.dueDate ? diffDaysLocal(tk.dueDate, todayKey) : 0;
if (d < 1 || d > 2) return false;
}
}
return true;
}).slice(0, 50);
}
function getUnreadNotificationCount(deps = {}) {
return getNotifications(deps).length;
}
function pushNotification(entry, deps = {}) {
if (!entry) return null;
const store = deps.store || getStore();
const nowMs = (deps.now instanceof Date ? deps.now : new Date(deps.now || Date.now())).getTime();
const item = serializeNotif(entry, nowMs);
const dismissed = readRawNotifStore('v10NotifDismissed', LS_NOTIF_DISMISSED, {}, store);
const dMap = dismissed && typeof dismissed === 'object' ? dismissed : {};
const prefs = getAlarmPrefs({ store });
if (dMap[item.id] || (item.muteKey && prefs.mutedKeys[item.muteKey])) return null;
const rawList = readRawNotifStore('v10Notifications', LS_NOTIFS, [], store);
const cur = Array.isArray(rawList) ? rawList.slice() : [];
const idx = cur.findIndex((x) => x && x.id === item.id);
if (idx >= 0) {
const prev = cur[idx];
if (prev.title === item.title && prev.meta === item.meta && prev.daysOverdue === item.daysOverdue) return prev;
cur[idx] = { ...prev, ...item, createdAt: prev.createdAt || item.createdAt };
} else {
cur.unshift(item);
}
writeRawNotifStore('v10Notifications', LS_NOTIFS, cur.slice(0, 50), store);
return item;
}
function syncOverdueNotifications(now = new Date(), deps = {}) {
const store = deps.store || getStore();
if (!store) return [];
const dt = now instanceof Date ? now : new Date(now);
const synced = computeSyncedAlarms(dt, { store });
for (const a of synced) {
if (a.category === 'overdue' && a.enabled) pushNotification(a, { store, now: dt });
}
return getNotifications({ store, now: dt });
}
function dismissNotification(id, deps = {}) {
if (!id) return false;
const store = deps.store || getStore();
const dismissed = readRawNotifStore('v10NotifDismissed', LS_NOTIF_DISMISSED, {}, store);
const dMap = { ...(dismissed && typeof dismissed === 'object' ? dismissed : {}), [id]: true };
writeRawNotifStore('v10NotifDismissed', LS_NOTIF_DISMISSED, dMap, store);
const rawList = readRawNotifStore('v10Notifications', LS_NOTIFS, [], store);
const next = (Array.isArray(rawList) ? rawList : []).filter((n) => n && n.id !== id);
writeRawNotifStore('v10Notifications', LS_NOTIFS, next, store);
return true;
}
function clearAllNotifications(deps = {}) {
const store = deps.store || getStore();
const prevList = Array.isArray(readRawNotifStore('v10Notifications', LS_NOTIFS, [], store))
? readRawNotifStore('v10Notifications', LS_NOTIFS, [], store)
: [];
const prevDismissed = { ...(readRawNotifStore('v10NotifDismissed', LS_NOTIF_DISMISSED, {}, store) || {}) };
const active = getNotifications({ store, now: deps.now });
const nextDismissed = { ...prevDismissed };
for (const n of active) nextDismissed[n.id] = true;
writeRawNotifStore('v10NotifDismissed', LS_NOTIF_DISMISSED, nextDismissed, store);
writeRawNotifStore('v10Notifications', LS_NOTIFS, [], store);
return {
count: active.length,
undo: () => {
writeRawNotifStore('v10NotifDismissed', LS_NOTIF_DISMISSED, prevDismissed, store);
writeRawNotifStore('v10Notifications', LS_NOTIFS, prevList, store);
}
};
}
function ignoreAlarm(alarmOrNotif, deps = {}) {
if (!alarmOrNotif) return false;
const store = deps.store || getStore();
const taskKey = alarmOrNotif.taskKey || (alarmOrNotif.taskRef ? `${alarmOrNotif.taskRef.kind}:${alarmOrNotif.taskRef.id}` : '');
const muteKey = alarmOrNotif.muteKey || (taskKey ? `overdue:${taskKey}` : '');
if (muteKey) toggleSyncedAlarmMute(muteKey, true, { store });
if (alarmOrNotif.occurrenceKey) dismissAlarm(alarmOrNotif.occurrenceKey);
if (alarmOrNotif.id) dismissNotification(alarmOrNotif.id, { store });
if (muteKey && muteKey !== alarmOrNotif.id) dismissNotification(muteKey, { store });
if (taskKey) {
activeSnoozes = activeSnoozes.filter((s) => `${s.taskRef?.kind}:${s.taskRef?.id}` !== taskKey);
}
return true;
}
function completeNotificationTask(notif, deps = {}) {
if (!notif) return false;
const store = deps.store || getStore();
const kind = notif.taskKind || notif.taskRef?.kind;
const id = notif.taskId || notif.taskRef?.id;
if (!kind || !id) return false;
const ok = setTaskDone({ kind, id }, true, { store });
if (notif.id) dismissNotification(notif.id, { store });
if (notif.occurrenceKey) dismissAlarm(notif.occurrenceKey);
return ok;
}
function snoozeAlarm(alarm, mins = 5, now = new Date()) {
if (!alarm) return null;
const baseMs = (now instanceof Date ? now : new Date(now)).getTime();
const wake = baseMs + Math.max(1, Number(mins) || 5) * 60000;
const wakeDt = new Date(wake);
const seq = Date.now();
const entry = {
...alarm,
time: `${pad2(wakeDt.getHours())}:${pad2(wakeDt.getMinutes())}`,
triggerAt: wake,
snoozeSeq: seq
};
activeSnoozes.push(entry);
return entry;
}
function dismissAlarm(occurrenceKey) {
if (!occurrenceKey) return;
firedKeys.add(String(occurrenceKey));
activeSnoozes = activeSnoozes.filter((s) => s.occurrenceKey !== occurrenceKey);
}
function completeAlarmTask(alarm, deps = {}) {
if (!alarm?.taskRef) return false;
setTaskDone(alarm.taskRef, true, deps);
if (alarm.occurrenceKey) dismissAlarm(alarm.occurrenceKey);
if (alarm.id) dismissNotification(alarm.id, deps);
return true;
}
Object.defineProperty(__exp, "resetAlarmRuntime", { enumerable: true, get: () => resetAlarmRuntime });
Object.defineProperty(__exp, "shiftHm", { enumerable: true, get: () => shiftHm });
Object.defineProperty(__exp, "formatDayKeyLocal", { enumerable: true, get: () => formatDayKeyLocal });
Object.defineProperty(__exp, "timestampForDayHm", { enumerable: true, get: () => timestampForDayHm });
Object.defineProperty(__exp, "getAlarmPrefs", { enumerable: true, get: () => getAlarmPrefs });
Object.defineProperty(__exp, "setAlarmPrefs", { enumerable: true, get: () => setAlarmPrefs });
Object.defineProperty(__exp, "getCustomAlarms", { enumerable: true, get: () => getCustomAlarms });
Object.defineProperty(__exp, "saveCustomAlarm", { enumerable: true, get: () => saveCustomAlarm });
Object.defineProperty(__exp, "toggleCustomAlarm", { enumerable: true, get: () => toggleCustomAlarm });
Object.defineProperty(__exp, "deleteCustomAlarm", { enumerable: true, get: () => deleteCustomAlarm });
Object.defineProperty(__exp, "toggleSyncedAlarmMute", { enumerable: true, get: () => toggleSyncedAlarmMute });
Object.defineProperty(__exp, "isExamOrIctaTask", { enumerable: true, get: () => isExamOrIctaTask });
Object.defineProperty(__exp, "isHighPriorityTask", { enumerable: true, get: () => isHighPriorityTask });
Object.defineProperty(__exp, "diffDaysLocal", { enumerable: true, get: () => diffDaysLocal });
Object.defineProperty(__exp, "computeSyncedAlarms", { enumerable: true, get: () => computeSyncedAlarms });
Object.defineProperty(__exp, "getAllArmedAlarms", { enumerable: true, get: () => getAllArmedAlarms });
Object.defineProperty(__exp, "getNextUpcomingAlarm", { enumerable: true, get: () => getNextUpcomingAlarm });
Object.defineProperty(__exp, "checkDueAlarms", { enumerable: true, get: () => checkDueAlarms });
Object.defineProperty(__exp, "getNotifications", { enumerable: true, get: () => getNotifications });
Object.defineProperty(__exp, "getUnreadNotificationCount", { enumerable: true, get: () => getUnreadNotificationCount });
Object.defineProperty(__exp, "pushNotification", { enumerable: true, get: () => pushNotification });
Object.defineProperty(__exp, "syncOverdueNotifications", { enumerable: true, get: () => syncOverdueNotifications });
Object.defineProperty(__exp, "dismissNotification", { enumerable: true, get: () => dismissNotification });
Object.defineProperty(__exp, "clearAllNotifications", { enumerable: true, get: () => clearAllNotifications });
Object.defineProperty(__exp, "ignoreAlarm", { enumerable: true, get: () => ignoreAlarm });
Object.defineProperty(__exp, "completeNotificationTask", { enumerable: true, get: () => completeNotificationTask });
Object.defineProperty(__exp, "snoozeAlarm", { enumerable: true, get: () => snoozeAlarm });
Object.defineProperty(__exp, "dismissAlarm", { enumerable: true, get: () => dismissAlarm });
Object.defineProperty(__exp, "completeAlarmTask", { enumerable: true, get: () => completeAlarmTask });
Object.defineProperty(__exp, "DEFAULT_ALARM_PREFS", { enumerable: true, get: () => DEFAULT_ALARM_PREFS });
Object.defineProperty(__exp, "pad2", { enumerable: true, get: () => pad2 });
Object.defineProperty(__exp, "parseHm", { enumerable: true, get: () => parseHm });
});
__def("fsrs/note-extractor.ts", function(__req, __exp) {
const { migrateLegacyBoxToFsrs } = __req("fsrs/fsrs.ts");
function fnv1aHex(input) {
let hash = 2166136261;
const s = String(input || "");
for (let i = 0; i < s.length; i++) {
hash ^= s.charCodeAt(i);
hash = Math.imul(hash, 16777619) >>> 0;
}
return hash.toString(16).padStart(8, "0");
}
function stripFencedCodeBlocks(md) {
const lines = String(md || "").split(/\r?\n/);
const out = [];
let inFence = false;
for (const ln of lines) {
if (/^\s*```/.test(ln)) {
inFence = !inFence;
continue;
}
if (!inFence) out.push(ln);
}
return out.join("\n");
}
function cleanSubjectId(rawSubj) {
return String(rawSubj || "").replace(/^ps_/, "").trim();
}
function extractCardsFromNote(note) {
const noteId = String(note?.id || "note");
const subjectId = cleanSubjectId(note?.subjectId);
const body = stripFencedCodeBlocks(String(note?.body || ""));
const lines = body.split(/\r?\n/);
const out = [];
const seenKeys =  new Set();
const pushCard = (kind, frontRaw, backRaw) => {
const front = frontRaw.trim();
const back = backRaw.trim();
if (!front || !back) return;
const sourceKey = `${noteId}:${fnv1aHex(front)}`;
if (seenKeys.has(sourceKey)) return;
seenKeys.add(sourceKey);
out.push({ kind, sourceKey, noteId, subjectId, front, back });
};
for (let i = 0; i < lines.length; i++) {
const line = lines[i].trim();
if (!line) continue;
const qMatch = line.match(/^(?:Q|Question|问)[:：]\s*(.+)$/i);
if (qMatch) {
let j = i + 1;
while (j < lines.length && !lines[j].trim()) j++;
const nextLine = j < lines.length ? lines[j].trim() : "";
const aMatch = nextLine.match(/^(?:A|Answer|答)[:：]\s*(.+)$/i);
if (aMatch) {
pushCard("qa", qMatch[1], aMatch[1]);
i = j;
continue;
}
}
const defIdx = line.indexOf("::");
if (defIdx > 0) {
const left = line.slice(0, defIdx).replace(/^[-*•]\s+/, "").trim();
const right = line.slice(defIdx + 2).trim();
if (left && right) {
pushCard("term", left, right);
continue;
}
}
const clozeMatches = [];
const frontCloze = line.replace(/^[-*•]\s+/, "").replace(/\{\{([^{}]+)\}\}/g, (_m, inner) => {
const clean = String(inner || "").trim();
if (clean) clozeMatches.push(clean);
return "[...]";
});
if (clozeMatches.length > 0 && frontCloze.includes("[...]")) {
pushCard("cloze", frontCloze, clozeMatches.join(" / "));
}
}
return out;
}
function syncExtractedCardsToStore(store, notes, todayKey) {
const existing = (store.all("flashcards") || []).filter((c) => c && !c._del);
const bySource =  new Map();
for (const c of existing) {
if (typeof c.sourceKey === "string" && c.sourceKey) {
bySource.set(c.sourceKey, c);
}
}
let created = 0;
let updated = 0;
let total = 0;
for (const note of notes) {
if (!note || !note.id) continue;
const cards = extractCardsFromNote(note);
for (const card of cards) {
total++;
const hit = bySource.get(card.sourceKey);
if (hit && typeof hit.id === "string") {
if (hit.front !== card.front || hit.back !== card.back || (hit.subjectId || "") !== card.subjectId) {
store.patch("flashcards", hit.id, {
front: card.front,
back: card.back,
subjectId: card.subjectId,
noteId: card.noteId
});
updated++;
}
} else {
const rec = store.add("flashcards", {
front: card.front,
back: card.back,
subjectId: card.subjectId,
noteId: card.noteId,
sourceKey: card.sourceKey,
nextReview: todayKey,
box: 0,
fsrs: migrateLegacyBoxToFsrs(0, todayKey)
});
if (rec) bySource.set(card.sourceKey, rec);
created++;
}
}
}
return { created, updated, total };
}

Object.defineProperty(__exp, "cleanSubjectId", { enumerable: true, get: () => cleanSubjectId });
Object.defineProperty(__exp, "extractCardsFromNote", { enumerable: true, get: () => extractCardsFromNote });
Object.defineProperty(__exp, "fnv1aHex", { enumerable: true, get: () => fnv1aHex });
Object.defineProperty(__exp, "syncExtractedCardsToStore", { enumerable: true, get: () => syncExtractedCardsToStore });
});
__def("at-kernel/reference-data.ts", function(__req, __exp) {
const RAW_ELEMENTS = [
["H", "Hydrogen", "\u6C22", 1.008, "nonmetal"],
["He", "Helium", "\u6C26", 4.0026, "noble gas"],
["Li", "Lithium", "\u9502", 6.94, "alkali metal"],
["Be", "Beryllium", "\u94CD", 9.0122, "alkaline earth"],
["B", "Boron", "\u787C", 10.81, "metalloid"],
["C", "Carbon", "\u78B3", 12.011, "nonmetal"],
["N", "Nitrogen", "\u6C2E", 14.007, "nonmetal"],
["O", "Oxygen", "\u6C27", 15.999, "nonmetal"],
["F", "Fluorine", "\u6C1F", 18.998, "halogen"],
["Ne", "Neon", "\u6C16", 20.18, "noble gas"],
["Na", "Sodium", "\u94A0", 22.99, "alkali metal"],
["Mg", "Magnesium", "\u9541", 24.305, "alkaline earth"],
["Al", "Aluminum", "\u94DD", 26.982, "post-transition"],
["Si", "Silicon", "\u7845", 28.085, "metalloid"],
["P", "Phosphorus", "\u78F7", 30.974, "nonmetal"],
["S", "Sulfur", "\u786B", 32.06, "nonmetal"],
["Cl", "Chlorine", "\u6C2F", 35.45, "halogen"],
["Ar", "Argon", "\u6C29", 39.948, "noble gas"],
["K", "Potassium", "\u94BE", 39.098, "alkali metal"],
["Ca", "Calcium", "\u9499", 40.078, "alkaline earth"],
["Sc", "Scandium", "\u94AA", 44.956, "transition"],
["Ti", "Titanium", "\u949B", 47.867, "transition"],
["V", "Vanadium", "\u9492", 50.942, "transition"],
["Cr", "Chromium", "\u94EC", 51.996, "transition"],
["Mn", "Manganese", "\u9530", 54.938, "transition"],
["Fe", "Iron", "\u94C1", 55.845, "transition"],
["Co", "Cobalt", "\u94B4", 58.933, "transition"],
["Ni", "Nickel", "\u954D", 58.693, "transition"],
["Cu", "Copper", "\u94DC", 63.546, "transition"],
["Zn", "Zinc", "\u950C", 65.38, "transition"],
["Ga", "Gallium", "\u9553", 69.723, "post-transition"],
["Ge", "Germanium", "\u9517", 72.63, "metalloid"],
["As", "Arsenic", "\u7837", 74.922, "metalloid"],
["Se", "Selenium", "\u7852", 78.971, "nonmetal"],
["Br", "Bromine", "\u6EB4", 79.904, "halogen"],
["Kr", "Krypton", "\u6C2A", 83.798, "noble gas"],
["Rb", "Rubidium", "\u94F7", 85.468, "alkali metal"],
["Sr", "Strontium", "\u9536", 87.62, "alkaline earth"],
["Y", "Yttrium", "\u9487", 88.906, "transition"],
["Zr", "Zirconium", "\u9506", 91.224, "transition"],
["Nb", "Niobium", "\u94CC", 92.906, "transition"],
["Mo", "Molybdenum", "\u94BC", 95.95, "transition"],
["Tc", "Technetium", "\u951D", 98, "transition"],
["Ru", "Ruthenium", "\u948C", 101.07, "transition"],
["Rh", "Rhodium", "\u94D1", 102.91, "transition"],
["Pd", "Palladium", "\u94AF", 106.42, "transition"],
["Ag", "Silver", "\u94F6", 107.87, "transition"],
["Cd", "Cadmium", "\u9549", 112.41, "transition"],
["In", "Indium", "\u94DF", 114.82, "post-transition"],
["Sn", "Tin", "\u9521", 118.71, "post-transition"],
["Sb", "Antimony", "\u9511", 121.76, "metalloid"],
["Te", "Tellurium", "\u78B2", 127.6, "metalloid"],
["I", "Iodine", "\u7898", 126.9, "halogen"],
["Xe", "Xenon", "\u6C19", 131.29, "noble gas"],
["Cs", "Cesium", "\u94EF", 132.91, "alkali metal"],
["Ba", "Barium", "\u94A1", 137.33, "alkaline earth"],
["La", "Lanthanum", "\u9567", 138.91, "lanthanide"],
["Ce", "Cerium", "\u94C8", 140.12, "lanthanide"],
["Pr", "Praseodymium", "\u9568", 140.91, "lanthanide"],
["Nd", "Neodymium", "\u9495", 144.24, "lanthanide"],
["Pm", "Promethium", "\u94B7", 145, "lanthanide"],
["Sm", "Samarium", "\u9490", 150.36, "lanthanide"],
["Eu", "Europium", "\u94D5", 151.96, "lanthanide"],
["Gd", "Gadolinium", "\u9486", 157.25, "lanthanide"],
["Tb", "Terbium", "\u94FD", 158.93, "lanthanide"],
["Dy", "Dysprosium", "\u955D", 162.5, "lanthanide"],
["Ho", "Holmium", "\u94AC", 164.93, "lanthanide"],
["Er", "Erbium", "\u94D2", 167.26, "lanthanide"],
["Tm", "Thulium", "\u94E5", 168.93, "lanthanide"],
["Yb", "Ytterbium", "\u9571", 173.05, "lanthanide"],
["Lu", "Lutetium", "\u9565", 174.97, "lanthanide"],
["Hf", "Hafnium", "\u94EA", 178.49, "transition"],
["Ta", "Tantalum", "\u94BD", 180.95, "transition"],
["W", "Tungsten", "\u94A8", 183.84, "transition"],
["Re", "Rhenium", "\u94FC", 186.21, "transition"],
["Os", "Osmium", " osm", 190.23, "transition"],
["Ir", "Iridium", "\u94F1", 192.22, "transition"],
["Pt", "Platinum", "\u94C2", 195.08, "transition"],
["Au", "Gold", "\u91D1", 196.97, "transition"],
["Hg", "Mercury", "\u6C5E", 200.59, "transition"],
["Tl", "Thallium", "\u94CA", 204.38, "post-transition"],
["Pb", "Lead", "\u94C5", 207.2, "post-transition"],
["Bi", "Bismuth", "\u94CB", 208.98, "post-transition"],
["Po", "Polonium", "\u948B", 209, "post-transition"],
["At", "Astatine", "\u7839", 210, "halogen"],
["Rn", "Radon", "\u6C21", 222, "noble gas"],
["Fr", "Francium", "\u94AB", 223, "alkali metal"],
["Ra", "Radium", "\u956D", 226, "alkaline earth"],
["Ac", "Actinium", "\u9515", 227, "actinide"],
["Th", "Thorium", "\u948D", 232.04, "actinide"],
["Pa", "Protactinium", "\u9564", 231.04, "actinide"],
["U", "Uranium", "\u94C0", 238.03, "actinide"],
["Np", "Neptunium", "\u954E", 237, "actinide"],
["Pu", "Plutonium", "\u949A", 244, "actinide"],
["Am", "Americium", "\u9545", 243, "actinide"],
["Cm", "Curium", "\u9514", 247, "actinide"],
["Bk", "Berkelium", "\u952B", 247, "actinide"],
["Cf", "Californium", "\u950E", 251, "actinide"],
["Es", "Einsteinium", "\u953F", 252, "actinide"],
["Fm", "Fermium", "\u9544", 257, "actinide"],
["Md", "Mendelevium", "\u9494", 258, "actinide"],
["No", "Nobelium", "\u9518", 259, "actinide"],
["Lr", "Lawrencium", "\u94F9", 266, "actinide"],
["Rf", "Rutherfordium", "\u{2CB3B}", 267, "transition"],
["Db", "Dubnium", "\u{2CB4A}", 268, "transition"],
["Sg", "Seaborgium", "\u{2CB73}", 269, "transition"],
["Bh", "Bohrium", "\u{2CB5B}", 270, "transition"],
["Hs", "Hassium", "\u{2CB76}", 277, "transition"],
["Mt", "Meitnerium", "\u9FCF", 278, "transition"],
["Ds", "Darmstadtium", "\u{2B7FC}", 281, "transition"],
["Rg", "Roentgenium", "\u{2CB2D}", 282, "transition"],
["Cn", "Copernicium", "\u93B6", 285, "transition"],
["Nh", "Nihonium", "\u9268", 286, "post-transition"],
["Fl", "Flerovium", "\u{2B4E7}", 289, "post-transition"],
["Mc", "Moscovium", "\u9546", 290, "post-transition"],
["Lv", "Livermorium", "\u{2B7F7}", 293, "post-transition"],
["Ts", "Tennessine", "\u9FEC", 294, "halogen"],
["Og", "Oganesson", "\u9FEB", 294, "noble gas"]
];
const ELEMENTS_TABLE = RAW_ELEMENTS.map((row, idx) => ({
z: idx + 1,
symbol: row[0],
name: row[1],
zh: row[2].trim() === "osm" ? "\u9507" : row[2],
mass: row[3],
group: row[4]
}));
const MASS_BY_SYMBOL = new Map(ELEMENTS_TABLE.map((e) => [e.symbol, e.mass]));
function lookupElement(rawQuery) {
const q = String(rawQuery || "").trim();
if (!q) return null;
if (/^\d{1,3}$/.test(q)) {
const z = Number(q);
return ELEMENTS_TABLE[z - 1] || null;
}
const low = q.toLowerCase();
const bySym = ELEMENTS_TABLE.find((e) => e.symbol.toLowerCase() === low);
if (bySym) return bySym;
const byName = ELEMENTS_TABLE.find((e) => e.name.toLowerCase().startsWith(low) || e.zh === q);
return byName || null;
}
function computeMolarMass(rawFormula) {
const f = String(rawFormula || "").replace(/\s+/g, "");
if (!f || !/^[A-Za-z0-9()[\]]+$/.test(f)) return { ok: false, mass: 0, formatted: "" };
let i = 0;
const parseGroup = (stopChar) => {
let sum = 0;
while (i < f.length) {
const ch = f[i];
if (stopChar && ch === stopChar) {
i++;
return sum;
}
if (ch === "(" || ch === "[") {
const close = ch === "(" ? ")" : "]";
i++;
const inner = parseGroup(close);
if (inner === null) return null;
let multStr = "";
while (i < f.length && /\d/.test(f[i])) multStr += f[i++];
const mult = multStr ? Number(multStr) : 1;
sum += inner * mult;
continue;
}
if (/[A-Z]/.test(ch)) {
let sym = ch;
i++;
while (i < f.length && /[a-z]/.test(f[i])) sym += f[i++];
const m = MASS_BY_SYMBOL.get(sym);
if (m === void 0) return null;
let cntStr = "";
while (i < f.length && /\d/.test(f[i])) cntStr += f[i++];
const cnt = cntStr ? Number(cntStr) : 1;
sum += m * cnt;
continue;
}
return null;
}
return stopChar ? null : sum;
};
const total = parseGroup("");
if (total === null || !(total > 0) || !Number.isFinite(total)) return { ok: false, mass: 0, formatted: "" };
const mass = Number(total.toFixed(3));
return { ok: true, mass, formatted: `${mass} g/mol` };
}
const STEM_FORMULAS = [
{ id: "quadratic", name: "Quadratic Formula", zh: "\u6C42\u6839\u516C\u5F0F", expr: "x = (-b \xB1 sqrt(b^2 - 4ac)) / (2a)", keywords: ["quadratic", "roots", "\u6C42\u6839", "\u4E00\u5143\u4E8C\u6B21"] },
{ id: "pythagorean", name: "Pythagorean Theorem", zh: "\u52FE\u80A1\u5B9A\u7406", expr: "a^2 + b^2 = c^2", keywords: ["pythagorean", "triangle", "\u52FE\u80A1"] },
{ id: "distance", name: "Euclidean Distance", zh: "\u4E24\u70B9\u8DDD\u79BB", expr: "d = sqrt((x2 - x1)^2 + (y2 - y1)^2)", keywords: ["distance", "coord", "\u8DDD\u79BB"] },
{ id: "slope", name: "Line Slope", zh: "\u659C\u7387\u516C\u5F0F", expr: "m = (y2 - y1) / (x2 - x1)", keywords: ["slope", "linear", "\u659C\u7387"] },
{ id: "bayes", name: "Bayes Theorem", zh: "\u8D1D\u53F6\u65AF\u5B9A\u7406", expr: "P(A|B) = P(B|A)*P(A) / P(B)", keywords: ["bayes", "probability", "\u8D1D\u53F6\u65AF", "\u6982\u7387"] },
{ id: "derivative_power", name: "Power Rule", zh: "\u5E42\u51FD\u6570\u6C42\u5BFC", expr: "d/dx (x^n) = n * x^(n - 1)", keywords: ["derivative", "power", "diff", "\u6C42\u5BFC"] },
{ id: "kinematics_v", name: "Kinematics Velocity", zh: "\u5300\u53D8\u901F\u901F\u5EA6", expr: "v = v0 + a*t; \u0394x = v0*t + 0.5*a*t^2", keywords: ["kinematics", "motion", "velocity", "\u8FD0\u52A8\u5B66"] },
{ id: "newton2", name: "Newton Second Law", zh: "\u725B\u987F\u7B2C\u4E8C\u5B9A\u5F8B", expr: "F = m * a", keywords: ["newton", "force", "fma", "\u725B\u987F"] },
{ id: "kinetic_energy", name: "Kinetic Energy", zh: "\u52A8\u80FD\u5B9A\u7406", expr: "KE = 0.5 * m * v^2; W = \u0394KE", keywords: ["kinetic", "energy", "work", "\u52A8\u80FD"] },
{ id: "momentum", name: "Momentum & Impulse", zh: "\u52A8\u91CF\u4E0E\u51B2\u91CF", expr: "p = m * v; J = F * \u0394t = \u0394p", keywords: ["momentum", "impulse", "\u52A8\u91CF", "\u51B2\u91CF"] },
{ id: "gravitation", name: "Universal Gravitation", zh: "\u4E07\u6709\u5F15\u529B", expr: "F = G * m1 * m2 / r^2", keywords: ["gravity", "gravitation", "\u5F15\u529B"] },
{ id: "ohm", name: "Ohm's Law & Power", zh: "\u6B27\u59C6\u5B9A\u5F8B", expr: "V = I * R; P = I * V = I^2 * R", keywords: ["ohm", "circuit", "voltage", "\u6B27\u59C6", "\u7535\u8DEF"] },
{ id: "wave", name: "Wave Equation", zh: "\u6CE2\u901F\u516C\u5F0F", expr: "v = f * \u03BB; T = 1 / f", keywords: ["wave", "frequency", "wavelength", "\u6CE2"] },
{ id: "snell", name: "Snell's Law", zh: "\u65AF\u6D85\u5C14\u6298\u5C04", expr: "n1 * sin(\u03B81) = n2 * sin(\u03B82)", keywords: ["snell", "refraction", "optics", "\u6298\u5C04"] },
{ id: "ideal_gas", name: "Ideal Gas Law", zh: "\u7406\u60F3\u6C14\u4F53\u65B9\u7A0B", expr: "PV = nRT (R = 8.314 J/(mol\xB7K))", keywords: ["gas", "pv", "nrt", "ideal", "\u6C14\u4F53"] },
{ id: "ph", name: "pH & Henderson-Hasselbalch", zh: "\u9178\u78B1 pH \u516C\u5F0F", expr: "pH = -log10([H+]); pH = pKa + log10([A-]/[HA])", keywords: ["ph", "acid", "buffer", "\u9178\u78B1"] },
{ id: "gibbs", name: "Gibbs Free Energy", zh: "\u5409\u5E03\u65AF\u81EA\u7531\u80FD", expr: "\u0394G = \u0394H - T * \u0394S", keywords: ["gibbs", "entropy", "enthalpy", "\u5409\u5E03\u65AF", "\u71B5"] }
];
function lookupFormula(rawQuery) {
const q = String(rawQuery || "").trim().toLowerCase();
if (!q) return null;
return STEM_FORMULAS.find(
(f) => f.id === q || f.name.toLowerCase().includes(q) || f.zh.includes(q) || f.keywords.some((k) => k.includes(q) || q.includes(k))
) || null;
}

Object.defineProperty(__exp, "ELEMENTS_TABLE", { enumerable: true, get: () => ELEMENTS_TABLE });
Object.defineProperty(__exp, "STEM_FORMULAS", { enumerable: true, get: () => STEM_FORMULAS });
Object.defineProperty(__exp, "computeMolarMass", { enumerable: true, get: () => computeMolarMass });
Object.defineProperty(__exp, "lookupElement", { enumerable: true, get: () => lookupElement });
Object.defineProperty(__exp, "lookupFormula", { enumerable: true, get: () => lookupFormula });
});
__def("at-kernel/workflows.ts", function(__req, __exp) {
const { extractCardsFromNote, cleanSubjectId } = __req("fsrs/note-extractor.ts");
const { migrateLegacyBoxToFsrs } = __req("fsrs/fsrs.ts");
const { buildCopilotContext } = __req("copilot/context-graph.ts");
const { buildScheduleInputFromStore, computeAdaptiveSchedule } = __req("planner/scheduler.ts");
function pad2(n) {
const v = Math.floor(Math.max(0, n));
return v < 10 ? `0${v}` : String(v);
}
function addDaysKey(dayKey, delta) {
const m = String(dayKey || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
if (!m) return dayKey;
const dt = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]) + delta));
return `${dt.getUTCFullYear()}-${pad2(dt.getUTCMonth() + 1)}-${pad2(dt.getUTCDate())}`;
}
function todayKeyFromCtx(ctx) {
if (ctx.todayKey) return ctx.todayKey;
if (ctx.u?.today) return String(ctx.u.today());
const d = ctx.nowDate ||  new Date();
return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}
function parseWorkflowMatch(textBeforeCaret) {
const raw = String(textBeforeCaret || "");
const lineStart = raw.lastIndexOf("\n") + 1;
const line = raw.slice(lineStart);
const m = line.match(/@(?:workflow|agent):\s*(study-?pack|exam-?brief)\s*$/i);
if (!m) return null;
const norm = m[1].toLowerCase().includes("study") ? "study-pack" : "exam-brief";
const cmdStart = lineStart + (m.index ?? 0);
return {
name: norm,
lineStart,
cmdStart,
cmdEnd: raw.length,
lineKey: `${lineStart}:${line}`
};
}
function predictWorkflowLine(textBeforeCaret, ctx = {}) {
const m = parseWorkflowMatch(textBeforeCaret);
if (!m) return null;
const zh = Boolean(ctx.isZh?.());
const isStudyPack = m.name === "study-pack";
const label = isStudyPack ? zh ? "\u21B5 \u8FD0\u884C\u5DE5\u4F5C\u6D41: Study Pack (\u63D0\u53D6\u95EA\u5361+\u6536\u96C6\u5F85\u529E+\u6392\u7A0B\u68C0\u67E5)" : "\u21B5 Run Workflow: Study Pack (Cards + Tasks + Schedule)" : zh ? "\u21B5 \u8FD0\u884C\u5DE5\u4F5C\u6D41: Exam Brief (\u6C47\u603B\u9519\u9898/\u95EA\u5361/\u516C\u5F0F\u6E05\u5355)" : "\u21B5 Run Workflow: Exam Brief (Cards + Mistakes + Formulas)";
return {
kind: "workflow",
tier: 4,
cmd: `workflow:${m.name}`,
arg: m.name,
lineKey: m.lineKey,
lineStart: m.lineStart,
cmdStart: m.cmdStart,
ghostText: "",
pillLabel: label,
previewSummary: label,
pure: true
};
}
function harvestChecklistItems(body) {
const items = [];
for (const rawLine of String(body || "").split(/\r?\n/)) {
const m = rawLine.match(/^\s*[-*]\s+\[\s\]\s+(.+)$/);
if (!m) continue;
const text = m[1].trim();
if (!text || /@\[(?:HW|Task):/i.test(text)) continue;
items.push(text);
}
return items;
}
function syncStudyPackFlashcards(store, noteId, subjectId, body, todayKey) {
const addedIds = [];
const patchedSnaps = [];
let created = 0;
let updated = 0;
const existing = (store.all("flashcards") || []).filter((c) => c && !c._del);
const bySource =  new Map();
for (const c of existing) {
if (typeof c.sourceKey === "string" && c.sourceKey) bySource.set(c.sourceKey, c);
}
for (const ec of extractCardsFromNote({ id: noteId, subjectId, body })) {
const hit = bySource.get(ec.sourceKey);
if (hit && typeof hit.id === "string") {
if (hit.front !== ec.front || hit.back !== ec.back || (hit.subjectId || "") !== ec.subjectId) {
patchedSnaps.push({
id: hit.id,
prev: { front: hit.front || "", back: hit.back || "", subjectId: hit.subjectId || "", noteId: hit.noteId || "" }
});
store.patch("flashcards", hit.id, { front: ec.front, back: ec.back, subjectId: ec.subjectId, noteId: ec.noteId });
updated++;
}
continue;
}
const rec = store.add("flashcards", {
front: ec.front,
back: ec.back,
subjectId: ec.subjectId,
noteId: ec.noteId,
sourceKey: ec.sourceKey,
nextReview: todayKey,
box: 0,
fsrs: migrateLegacyBoxToFsrs(0, todayKey)
});
if (rec?.id) {
addedIds.push(String(rec.id));
bySource.set(ec.sourceKey, rec);
}
created++;
}
return { created, updated, addedIds, patchedSnaps };
}
function harvestStudyPackTodos(store, u, zh, ctx, noteId, subjectId, body, todayKey) {
const g = globalThis;
const nlp = g.__NOEMA_CHUNKS__?.nlp || g.__LANDSCAPE_NLP__;
const existingTitles = new Set(
(store.all("todos") || []).filter((t) => t && !t._del).map((t) => String(t.title || "").trim().toLowerCase())
);
const addedTodoIds = [];
for (const rawTitle of harvestChecklistItems(body)) {
const analyzed = nlp?.analyzeOmnibar ? nlp.analyzeOmnibar(rawTitle, { store, u, zh, now: ctx.nowDate ||  new Date() }) : null;
const cleanTitle = String(analyzed?.cleanTitle || rawTitle).trim();
if (!cleanTitle || existingTitles.has(cleanTitle.toLowerCase())) continue;
existingTitles.add(cleanTitle.toLowerCase());
const added = store.add("todos", {
title: cleanTitle,
done: false,
completedAt: "",
priority: analyzed?.priority === "high" ? "high" : "normal",
dueDate: String(analyzed?.dueDate || todayKey),
subjectId: String(analyzed?.subjectId || subjectId || ""),
estMinutes: Number(analyzed?.estMinutes || 25) || 25,
notes: `Harvested from note ${noteId}`,
pinned: false,
subtasks: []
});
if (added?.id) addedTodoIds.push(String(added.id));
}
return addedTodoIds;
}
function executeStudyPackWorkflow(m, store, u, ctx, zh, noteId, subjectId, body, todayKey) {
let cardsDelta = 0;
let addedCardIds = [];
let patchedCardSnapshots = [];
let addedTodoIds = [];
if (store?.all && store?.add && store?.patch) {
const cardRes = syncStudyPackFlashcards(store, noteId, subjectId, body, todayKey);
cardsDelta = cardRes.created + cardRes.updated;
addedCardIds = cardRes.addedIds;
patchedCardSnapshots = cardRes.patchedSnaps;
addedTodoIds = harvestStudyPackTodos(store, u, zh, ctx, noteId, subjectId, body, todayKey);
store.flush?.();
}
const uObj = { today: () => String(u?.today?.() || todayKey), addDays: typeof u?.addDays === "function" ? u.addDays.bind(u) : void 0 };
const sched = computeAdaptiveSchedule(buildScheduleInputFromStore(store || { all: () => [], settings: () => ({}), lessonsFor: () => [] }, uObj, ctx.nowDate ||  new Date()));
const replacement = zh ? `> [Study Pack \u5DF2\u540C\u6B65\uFF1A+${cardsDelta} \u5F20\u95EA\u5361\uFF0C+${addedTodoIds.length} \u9879\u5F85\u529E \xB7 \u4ECA\u65E5\u5DF2\u6392 ${sched.todayBlocks.length} \u4E2A\u65F6\u6BB5]` : `> [Study Pack Synced: ${cardsDelta} cards, ${addedTodoIds.length} tasks \xB7 ${sched.todayBlocks.length} blocks scheduled today]`;
return {
ok: true,
replacement,
replaceStart: m.cmdStart,
replaceEnd: m.cmdEnd,
toastMsg: zh ? `Study Pack \u5B8C\u6210\uFF1A${cardsDelta} \u95EA\u5361\uFF0C${addedTodoIds.length} \u4EFB\u52A1` : `Study Pack complete: ${cardsDelta} cards, ${addedTodoIds.length} tasks`,
undo: () => {
for (const cid of addedCardIds) store?.remove?.("flashcards", cid);
for (const snap of patchedCardSnapshots) store?.patch?.("flashcards", snap.id, snap.prev);
for (const tid of addedTodoIds) store?.remove?.("todos", tid);
store?.flush?.();
},
createdIds: [...addedCardIds, ...addedTodoIds]
};
}
function executeExamBriefWorkflow(m, store, ctx, zh, noteId, subjectId, body, todayKey) {
const copilot = buildCopilotContext({
taskId: noteId,
title: String(ctx.getNoteTitle?.() || body.slice(0, 80) || subjectId || "Exam"),
subjectId,
notes: (store?.all?.("folio_note") || []).filter((n) => n && !n._del && !n.unspoken).map((n) => ({
id: String(n.id),
title: String(n.title || ""),
body: String(n.body || ""),
tags: Array.isArray(n.tags) ? n.tags : [],
subjectId: String(n.subjectId || "")
})),
mistakes: (store?.all?.("mistakes") || []).filter((mk) => mk && !mk._del).map((mk) => ({
id: String(mk.id),
topic: String(mk.topic || ""),
fix: String(mk.fix || ""),
subjectId: cleanSubjectId(mk.subjectId),
reviewed: Boolean(mk.reviewed)
})),
flashcards: (store?.all?.("flashcards") || []).filter((f) => f && !f._del).map((f) => ({
id: String(f.id),
subjectId: cleanSubjectId(f.subjectId),
nextReview: f.nextReview ? String(f.nextReview) : "",
due: f.due ? String(f.due) : ""
})),
todayKey
});
const formulas = [...new Set(copilot.notes.flatMap((n) => n.formulas || []))].slice(0, 4);
const openTasks = (typeof store?.unifiedTasks === "function" ? store.unifiedTasks({ includeDone: false }) : []).filter((t) => !subjectId || cleanSubjectId(t.subjectId) === subjectId).slice(0, 4);
const lines = [
zh ? `### \u8003\u524D\u901F\u89C8\u6E05\u5355 (${subjectId || "\u7EFC\u5408"})` : `### Exam Review Brief (${subjectId || "General"})`,
zh ? `- \u5F85\u590D\u4E60 FSRS \u95EA\u5361\uFF1A${copilot.dueFlashcardsCount} \u5F20` : `- Due FSRS Flashcards: ${copilot.dueFlashcardsCount}`
];
for (const mk of copilot.mistakes.slice(0, 3)) {
lines.push(`- [ ] ${zh ? "\u9519\u9898" : "Mistake"}: ${mk.topic}${mk.fix ? ` (${mk.fix})` : ""}`);
}
for (const fm of formulas) lines.push(`- Formula: \`${fm}\``);
for (const tk of openTasks) {
lines.push(`- [ ] @[${tk.kind === "todo" ? "Task" : "HW"}: ${tk.title}|${tk.id}]`);
}
return {
ok: true,
replacement: lines.join("\n"),
replaceStart: m.cmdStart,
replaceEnd: m.cmdEnd,
toastMsg: zh ? "\u5DF2\u63D2\u5165\u8003\u524D\u901F\u89C8\u6E05\u5355" : "Inserted Exam Review Brief",
undo: () => {
}
};
}
function executeWorkflowLine(textBeforeCaret, ctx = {}) {
const m = parseWorkflowMatch(textBeforeCaret);
if (!m) return null;
const store = ctx.storeRef || globalThis.Store;
const u = ctx.u || globalThis.U;
const todayKey = todayKeyFromCtx(ctx);
const zh = Boolean(ctx.isZh?.());
const body = String(ctx.getNoteBody ? ctx.getNoteBody() : textBeforeCaret);
const noteId = String(ctx.noteId || "note");
const subjectId = cleanSubjectId(ctx.subjectId);
return m.name === "study-pack" ? executeStudyPackWorkflow(m, store, u, ctx, zh, noteId, subjectId, body, todayKey) : executeExamBriefWorkflow(m, store, ctx, zh, noteId, subjectId, body, todayKey);
}

Object.defineProperty(__exp, "addDaysKey", { enumerable: true, get: () => addDaysKey });
Object.defineProperty(__exp, "executeWorkflowLine", { enumerable: true, get: () => executeWorkflowLine });
Object.defineProperty(__exp, "pad2", { enumerable: true, get: () => pad2 });
Object.defineProperty(__exp, "parseWorkflowMatch", { enumerable: true, get: () => parseWorkflowMatch });
Object.defineProperty(__exp, "predictWorkflowLine", { enumerable: true, get: () => predictWorkflowLine });
Object.defineProperty(__exp, "todayKeyFromCtx", { enumerable: true, get: () => todayKeyFromCtx });
});
__def("at-kernel/registry.ts", function(__req, __exp) {
const { evaluateCasExpression } = __req("cas/index.ts");
const { deleteCustomAlarm, parseHm, saveCustomAlarm } = __req("core/alarms.js");
const { migrateLegacyBoxToFsrs } = __req("fsrs/fsrs.ts");
const { cleanSubjectId } = __req("fsrs/note-extractor.ts");
const { computeAdaptiveSchedule, buildScheduleInputFromStore } = __req("planner/scheduler.ts");
const { computeMolarMass, lookupElement, lookupFormula } = __req("at-kernel/reference-data.ts");
const { addDaysKey, executeWorkflowLine, pad2, predictWorkflowLine, todayKeyFromCtx } = __req("at-kernel/workflows.ts");
const AT_CATEGORIES = ["TOOLS", "LINKS", "ACTIONS", "WORKFLOWS"];
const COMMAND_CATALOG = [
{
id: "tool:calculator",
cmd: "calculator",
testId: "note-at-item-calculator",
category: "TOOLS",
tier: 1,
title: "Calculator",
badge: "CALC",
metaEn: "Inline CAS math & SI units (@calculator: )",
metaZh: "\u884C\u5185\u7B26\u53F7\u4E0E\u5355\u4F4D\u8BA1\u7B97 (@calculator: )",
insertText: "@calculator: ",
aliases: ["calc", "cas", "math", "\u8BA1\u7B97\u5668", "\u8BA1\u7B97"]
},
{
id: "tool:solve",
cmd: "solve",
category: "TOOLS",
tier: 1,
title: "Solve Equation",
badge: "CAS",
metaEn: "Solve algebraic equation (@solve: x^2-5x+6=0)",
metaZh: "\u89E3\u4EE3\u6570\u65B9\u7A0B (@solve: )",
insertText: "@solve: ",
aliases: ["equation", "roots", "\u89E3\u65B9\u7A0B", "\u6C42\u89E3"]
},
{
id: "tool:diff",
cmd: "diff",
category: "TOOLS",
tier: 1,
title: "Derivative",
badge: "CALC",
metaEn: "Symbolic differentiation (@diff: 3x^2+2x)",
metaZh: "\u7B26\u53F7\u6C42\u5BFC (@diff: )",
insertText: "@diff: ",
aliases: ["derivative", "\u6C42\u5BFC", "\u5BFC\u6570"]
},
{
id: "tool:integrate",
cmd: "integrate",
category: "TOOLS",
tier: 1,
title: "Integral",
badge: "CALC",
metaEn: "Symbolic & definite integral (@integrate: )",
metaZh: "\u7B26\u53F7\u4E0E\u5B9A\u79EF\u5206 (@integrate: )",
insertText: "@integrate: ",
aliases: ["integral", "\u79EF\u5206"]
},
{
id: "tool:unit",
cmd: "unit",
category: "TOOLS",
tier: 1,
title: "Unit Convert",
badge: "UNIT",
metaEn: "SI dimensional conversion (@unit: 90 km/h to m/s)",
metaZh: "\u56FD\u9645\u5355\u4F4D\u6362\u7B97 (@unit: )",
insertText: "@unit: ",
aliases: ["convert", "si", "\u5355\u4F4D", "\u6362\u7B97"]
},
{
id: "tool:stats",
cmd: "stats",
category: "TOOLS",
tier: 1,
title: "Statistics",
badge: "STAT",
metaEn: "Mean, SD & median (@stats: 88, 92, 95)",
metaZh: "\u5747\u503C/\u6807\u51C6\u5DEE/\u4E2D\u4F4D\u6570 (@stats: )",
insertText: "@stats: ",
aliases: ["mean", "sd", "statistics", "\u7EDF\u8BA1"]
},
{
id: "tool:element",
cmd: "element",
category: "TOOLS",
tier: 1,
title: "Element Lookup",
badge: "CHEM",
metaEn: "Periodic Table 1\u2013118 (@element: Fe)",
metaZh: "\u5143\u7D20\u5468\u671F\u8868\u67E5\u8BE2 (@element: Fe)",
insertText: "@element: ",
aliases: ["periodic", "atom", "\u5143\u7D20"]
},
{
id: "tool:chem",
cmd: "chem",
category: "TOOLS",
tier: 1,
title: "Molar Mass",
badge: "CHEM",
metaEn: "Molecular weight (@chem: H2O, Ca(OH)2)",
metaZh: "\u5316\u5B66\u5F0F\u6469\u5C14\u8D28\u91CF (@chem: H2O)",
insertText: "@chem: ",
aliases: ["molar", "mol", "formula weight", "\u6469\u5C14\u8D28\u91CF", "\u5316\u5B66\u5F0F"]
},
{
id: "tool:formula",
cmd: "formula",
category: "TOOLS",
tier: 1,
title: "STEM Formula",
badge: "REF",
metaEn: "Offline Math/Phy/Chem bank (@formula: quadratic)",
metaZh: "\u6570\u7406\u5316\u6838\u5FC3\u516C\u5F0F\u5E93 (@formula: )",
insertText: "@formula: ",
aliases: ["ref", "theorem", "\u516C\u5F0F"]
},
{
id: "tool:gpa",
cmd: "gpa",
category: "TOOLS",
tier: 1,
title: "GPA Snapshot",
badge: "GPA",
metaEn: "Read SHSID GPA from Records (@gpa: )",
metaZh: "\u8BFB\u53D6\u6210\u7EE9\u5355\u52A0\u6743 GPA (@gpa: )",
insertText: "@gpa: ",
aliases: ["grade", "shsid", "\u7EE9\u70B9", "\u6210\u7EE9"]
},
{
id: "tool:date",
cmd: "date",
category: "TOOLS",
tier: 1,
title: "Date NLU",
badge: "TIME",
metaEn: "Resolve natural date (@date: two weeks later)",
metaZh: "\u89E3\u6790\u76F8\u5BF9\u65E5\u671F (@date: \u4E0B\u5468\u4E09)",
insertText: "@date: ",
aliases: ["time", "when", "\u65E5\u671F", "\u65F6\u95F4"]
},
{
id: "tool:nextclass",
cmd: "nextclass",
category: "TOOLS",
tier: 1,
title: "Next Class",
badge: "SCH",
metaEn: "Next timetable period (@nextclass: )",
metaZh: "\u4E0B\u4E00\u8282\u8BFE\u7A0B\u4FE1\u606F (@nextclass: )",
insertText: "@nextclass: ",
aliases: ["class", "period", "\u4E0B\u4E00\u8282", "\u8BFE\u7A0B"]
},
{
id: "tool:free",
cmd: "free",
category: "TOOLS",
tier: 1,
title: "Free Windows",
badge: "SCH",
metaEn: "Today open study slots (@free: )",
metaZh: "\u4ECA\u65E5\u7A7A\u95F2\u5B66\u4E60\u65F6\u6BB5 (@free: )",
insertText: "@free: ",
aliases: ["slots", "schedule", "\u7A7A\u95F2", "\u6392\u7A0B"]
},
{
id: "action:hw",
cmd: "hw",
category: "ACTIONS",
tier: 3,
title: "Create Homework",
badge: "ACT",
metaEn: "NLU create homework & link (@hw: Phy ws3 tmw 40m)",
metaZh: "\u521B\u5EFA\u4F5C\u4E1A\u5E76\u8F6C\u4E3A\u5F15\u7528 (@hw: )",
insertText: "@hw: ",
aliases: ["homework", "assignment", "\u4F5C\u4E1A"]
},
{
id: "action:todo",
cmd: "todo",
category: "ACTIONS",
tier: 3,
title: "Create Todo",
badge: "ACT",
metaEn: "NLU create todo task (@todo: Print essay Friday)",
metaZh: "\u521B\u5EFA\u5F85\u529E\u4E8B\u9879 (@todo: )",
insertText: "@todo: ",
aliases: ["task", "\u5F85\u529E"]
},
{
id: "action:card",
cmd: "card",
category: "ACTIONS",
tier: 3,
title: "Create Flashcard",
badge: "FSRS",
metaEn: "Add FSRS v5 card (@card: Front :: Back)",
metaZh: "\u521B\u5EFA FSRS v5 \u95EA\u5361 (@card: )",
insertText: "@card: ",
aliases: ["flashcard", "recall", "\u95EA\u5361"]
},
{
id: "action:mistake",
cmd: "mistake",
category: "ACTIONS",
tier: 3,
title: "Log Mistake",
badge: "ACT",
metaEn: "Log to Mistake Book (@mistake: Topic :: Fix)",
metaZh: "\u5F55\u5165\u9519\u9898\u672C (@mistake: )",
insertText: "@mistake: ",
aliases: ["error", "bug", "\u9519\u9898"]
},
{
id: "action:alarm",
cmd: "alarm",
category: "ACTIONS",
tier: 3,
title: "Set Alarm",
badge: "BELL",
metaEn: "Arm Pixel Bell (@alarm: 07:15 Pack lab coat)",
metaZh: "\u8BBE\u5B9A\u50CF\u7D20\u95F9\u949F (@alarm: 07:15 \u5185\u5BB9)",
insertText: "@alarm: ",
aliases: ["bell", "remind", "\u95F9\u949F", "\u63D0\u9192"]
},
{
id: "action:countdown",
cmd: "countdown",
category: "ACTIONS",
tier: 3,
title: "Add Exam Countdown",
badge: "EXAM",
metaEn: "Track exam date (@countdown: Physics Midterm next Friday)",
metaZh: "\u6DFB\u52A0\u8003\u8BD5\u5012\u8BA1\u65F6 (@countdown: )",
insertText: "@countdown: ",
aliases: ["exam", "test", "\u5012\u8BA1\u65F6", "\u8003\u8BD5"]
},
{
id: "action:focus",
cmd: "focus",
category: "ACTIONS",
tier: 3,
title: "Start Focus",
badge: "FOC",
metaEn: "Start focus timer (@focus: 25m Wave Optics)",
metaZh: "\u5F00\u542F\u4E13\u6CE8\u8BA1\u65F6 (@focus: 25m \u5185\u5BB9)",
insertText: "@focus: ",
aliases: ["pomodoro", "timer", "focus", "\u4E13\u6CE8", "\u8BA1\u65F6"]
},
{
id: "action:illuminate-plot",
cmd: "illuminate: plot",
category: "ACTIONS",
tier: 3,
title: "Illuminate: Plot",
badge: "PLOT",
metaEn: "Embed pixel curve plotter (@illuminate: plot sin(x))",
metaZh: "\u5D4C\u5165\u50CF\u7D20\u51FD\u6570\u56FE\u50CF (@illuminate: plot x^2 - 4)",
insertText: "@illuminate: plot ",
aliases: ["illuminate", "plot", "graph", "\u7ED8\u56FE", "\u56FE\u50CF"]
},
{
id: "action:illuminate-echo",
cmd: "illuminate: echo",
category: "ACTIONS",
tier: 3,
title: "Illuminate: Echo",
badge: "ECHO",
metaEn: "Embed flashcard recall block (@illuminate: echo optics)",
metaZh: "\u5D4C\u5165\u95EA\u5361\u590D\u4E60\u5757 (@illuminate: echo \u5149\u5B66)",
insertText: "@illuminate: echo ",
aliases: ["illuminate", "echo", "recall", "\u56DE\u54CD", "\u95EA\u5361"]
},
{
id: "workflow:study-pack",
cmd: "workflow: study-pack",
category: "WORKFLOWS",
tier: 4,
title: "Workflow: Study Pack",
badge: "FLOW",
metaEn: "Extract FSRS cards + harvest tasks + check schedule",
metaZh: "\u4E00\u952E\u63D0\u53D6\u95EA\u5361 + \u6536\u96C6\u5F85\u529E + \u68C0\u67E5\u65E5\u7A0B\u5BB9\u91CF",
insertText: "@workflow: study-pack",
aliases: ["workflow", "agent", "studypack", "study-pack", "\u5DE5\u4F5C\u6D41", "\u6253\u5305"]
},
{
id: "workflow:exam-brief",
cmd: "workflow: exam-brief",
category: "WORKFLOWS",
tier: 4,
title: "Workflow: Exam Brief",
badge: "FLOW",
metaEn: "Aggregate due cards, mistakes & formulas for subject",
metaZh: "\u751F\u6210\u672C\u5B66\u79D1\u8003\u524D\u9519\u9898/\u95EA\u5361/\u516C\u5F0F\u6E05\u5355",
insertText: "@workflow: exam-brief",
aliases: ["workflow", "exam-brief", "exambrief", "\u8003\u524D", "\u6E05\u5355"]
}
];
function dayOfWeekLabel(dayKey, zh) {
const m = String(dayKey || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
if (!m) return "";
const dt = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
const en = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const cn = ["\u5468\u65E5", "\u5468\u4E00", "\u5468\u4E8C", "\u5468\u4E09", "\u5468\u56DB", "\u5468\u4E94", "\u5468\u516D"];
return (zh ? cn : en)[dt.getUTCDay()] || "";
}
function resolveTemporalOffline(arg, ctx) {
const baseDay = todayKeyFromCtx(ctx);
const zh = Boolean(ctx.isZh?.());
const g = globalThis;
const nlp = g.__NOEMA_CHUNKS__?.nlp || g.__LANDSCAPE_NLP__;
if (nlp?.parseTemporal) {
try {
const parsed = nlp.parseTemporal(arg, { baseDay, now: ctx.nowDate ||  new Date(), zh });
if (parsed && (parsed.dueDate || parsed.timeStr || parsed.estMinutes)) {
return {
dueDate: String(parsed.dueDate || ""),
timeStr: String(parsed.timeStr || ""),
estMinutes: Number(parsed.estMinutes || 0)
};
}
} catch (_) {
}
}
const raw = String(arg || "").trim().toLowerCase();
let dueDate = "";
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
const timeStr = tM ? `${pad2(Number(tM[1]))}:${tM[2]}` : "";
return { dueDate, timeStr, estMinutes: 0 };
}
function evalStats(arg) {
const nums = (String(arg || "").match(/-?\d+(?:\.\d+)?/g) || []).map(Number).filter((n2) => Number.isFinite(n2));
if (!nums.length) return "";
const sorted = nums.slice().sort((a, b) => a - b);
const n = sorted.length;
const mean = nums.reduce((s, x) => s + x, 0) / n;
const med = n % 2 === 1 ? sorted[n - 1 >> 1] : (sorted[n / 2 - 1] + sorted[n / 2]) / 2;
const variance = nums.reduce((s, x) => s + (x - mean) ** 2, 0) / n;
const sd = Math.sqrt(variance);
const fmt = (v) => Number(v.toFixed(2));
return `mean=${fmt(mean)}, sd=${fmt(sd)}, med=${fmt(med)}`;
}
function evalGpaSnapshot(arg, ctx) {
const store = ctx.storeRef || globalThis.Store;
const model = store?.settings?.()?.gpaModel;
const shsid = globalThis.SHSIDGPA;
if (model && shsid?.computeState) {
const st = shsid.computeState(model);
const q = String(arg || "").trim().toLowerCase();
if (q) {
const actSem = model.activeSemester === "s2" ? st?.semesters?.s2 : st?.semesters?.s1;
const rows = actSem?.rows || [];
const hit = rows.find((r) => String(r?.courseTitle || r?.label || "").toLowerCase().includes(q));
if (hit && hit.weighted !== null && hit.weighted !== void 0) {
return `${hit.courseTitle || hit.label}: ${Number(hit.weighted).toFixed(2)} (${hit.score})`;
}
}
if (st && st.weightedGPA !== null && st.weightedGPA !== void 0) {
return `Semester GPA: ${Number(st.weightedGPA).toFixed(2)} (Weighted${st.unweightedGPA ? ` \xB7 Unw ${Number(st.unweightedGPA).toFixed(2)}` : ""})`;
}
}
return ctx.isZh?.() ? "\u6682\u65E0\u5DF2\u5F55\u5165\u8BC4\u5206\u8BFE\u7A0B" : "No scored courses in Records yet";
}
function matchCandidateScore(c, qLow) {
if (!qLow) return 10;
const tLow = c.title.toLowerCase();
if (tLow.startsWith(qLow)) return 100;
if ((c.aliases || []).some((a) => a.toLowerCase().startsWith(qLow))) return 85;
if (qLow.length < 2) return 0;
if (tLow.includes(qLow)) return 60;
if ((c.aliases || []).some((a) => a.toLowerCase().includes(qLow))) return 45;
return 0;
}
const SCOPE_KIND_MAP = {
note: ["Note"],
hw: ["HW", "Task"],
task: ["HW", "Task"],
subject: ["Subject"],
exam: ["Exam"],
book: ["Reading"],
reading: ["Reading"],
mistake: ["Mistake"],
card: ["Card"]
};
function collectStoreLinkCandidates(storeRef, zh) {
const out = [];
const cleanSub = (id) => String(id || "").replace(/^ps_/, "").trim();
const openTasks = typeof storeRef.unifiedTasks === "function" ? storeRef.unifiedTasks({ includeDone: false }) : [
...(storeRef.all?.("homework") || []).filter((x) => x && !x._del && x.status !== "done").map((x) => ({ kind: "homework", id: x.id, title: x.title, subjectId: x.subjectId, dueDate: x.dueDate })),
...(storeRef.all?.("todos") || []).filter((x) => x && !x._del && !x.done).map((x) => ({ kind: "todo", id: x.id, title: x.title, subjectId: x.subjectId, dueDate: x.dueDate }))
];
for (const tk of openTasks) {
const title = String(tk?.title || "").trim();
if (!title) continue;
const isTodo = tk.kind === "todo";
const badge = isTodo ? "Task" : "HW";
const subName = tk.subjectId ? storeRef.subjectName?.(tk.subjectId) || "" : "";
out.push({
id: `${tk.kind}:${tk.id}`,
tier: 2,
category: "LINKS",
kind: badge,
title,
badge,
meta: [subName, tk.dueDate || ""].filter(Boolean).join(" \xB7 "),
insertText: `@[${badge}: ${title}] `,
aliases: [badge.toLowerCase(), isTodo ? "todo" : "homework", subName].filter(Boolean),
testId: "note-at-item-task"
});
}
for (const note of storeRef.all?.("folio_note") || []) {
if (!note || note._del || note.unspoken) continue;
const title = String(note.title || "").trim();
if (!title) continue;
const subName = note.subjectId ? storeRef.subjectName?.(cleanSub(note.subjectId)) || "" : "";
out.push({
id: `note:${note.id}`,
tier: 2,
category: "LINKS",
kind: "Note",
title,
badge: "Note",
meta: subName || (zh ? "\u7B14\u8BB0\u53CC\u94FE" : "Linked Note"),
insertText: `@[Note: ${title}|${note.id}] `,
aliases: ["note", "n", "\u7B14\u8BB0"]
});
}
const subjects = typeof storeRef.activeSubjects === "function" ? storeRef.activeSubjects() : (storeRef.all?.("subjects") || []).filter((s) => s && !s._del && !s.archived);
for (const sub of subjects) {
const name = zh && sub.nameZh ? sub.nameZh : sub.name;
if (!name) continue;
out.push({
id: `subject:${sub.id}`,
tier: 2,
category: "LINKS",
kind: "Subject",
title: String(name),
badge: "Subj",
meta: sub.code || sub.room || (zh ? "\u5B66\u79D1" : "Subject"),
insertText: `@[Subject: ${String(name)}|${sub.id}] `,
aliases: ["subject", "subj", "\u5B66\u79D1"]
});
}
for (const cd of storeRef.all?.("countdowns") || []) {
if (!cd || cd._del || !cd.title) continue;
out.push({
id: `exam:${cd.id}`,
tier: 2,
category: "LINKS",
kind: "Exam",
title: String(cd.title),
badge: "Exam",
meta: cd.date || (zh ? "\u8003\u8BD5\u5012\u8BA1\u65F6" : "Exam countdown"),
insertText: `@[Exam: ${String(cd.title)}|${cd.id}] `,
aliases: ["exam", "countdown", "\u8003\u8BD5"]
});
}
for (const bk of storeRef.all?.("reading") || []) {
if (!bk || bk._del || !bk.title) continue;
const cur = Number(bk.current || 0);
const tot = Number(bk.total || 0);
const pct = tot > 0 ? Math.round(cur / tot * 100) : 0;
out.push({
id: `book:${bk.id}`,
tier: 2,
category: "LINKS",
kind: "Reading",
title: String(bk.title),
badge: "Book",
meta: tot > 0 ? `p.${cur}/${tot} (${pct}%)` : zh ? "\u9605\u8BFB\u8FDB\u5EA6" : "Reading",
insertText: `@[Reading: ${String(bk.title)}|${bk.id}] `,
aliases: ["book", "reading", "\u9605\u8BFB", "\u4E66"]
});
}
for (const mk of storeRef.all?.("mistakes") || []) {
if (!mk || mk._del || !mk.topic) continue;
out.push({
id: `mistake:${mk.id}`,
tier: 2,
category: "LINKS",
kind: "Mistake",
title: String(mk.topic),
badge: "Err",
meta: String(mk.fix || "").slice(0, 48) || (zh ? "\u9519\u9898\u672C" : "Mistake"),
insertText: `@[Mistake: ${String(mk.topic)}|${mk.id}] `,
aliases: ["mistake", "error", "\u9519\u9898"]
});
}
for (const fc of storeRef.all?.("flashcards") || []) {
if (!fc || fc._del || !fc.front) continue;
out.push({
id: `card:${fc.id}`,
tier: 2,
category: "LINKS",
kind: "Card",
title: String(fc.front),
badge: "Card",
meta: String(fc.back || "").slice(0, 48) || "FSRS",
insertText: `@[Card: ${String(fc.front)}|${fc.id}] `,
aliases: ["card", "flashcard", "\u95EA\u5361"]
});
}
return out;
}
function resolveScopedCandidates(out, qLow) {
const spaceIdx = qLow.indexOf(" ");
const prefixWord = spaceIdx >= 0 ? qLow.slice(0, spaceIdx) : qLow;
const scopedKinds = SCOPE_KIND_MAP[prefixWord];
if (!scopedKinds) return null;
const scopedPool = out.filter((c) => scopedKinds.includes(c.kind));
if (spaceIdx < 0 && scopedPool.length === 0) return null;
const innerQ = spaceIdx >= 0 ? qLow.slice(spaceIdx + 1).trim() : qLow;
const filtered = spaceIdx < 0 ? scopedPool : scopedPool.filter((c) => !innerQ || c.title.toLowerCase().includes(innerQ) || c.meta.toLowerCase().includes(innerQ));
if (filtered.length === 0) return null;
const cmdMatches = out.filter((c) => c.category !== "LINKS" && matchCandidateScore(c, qLow) > 0);
return [...cmdMatches.slice(0, 2), ...filtered].slice(0, 12);
}
function filterAtCandidates(query, storeRef, isZh) {
const zh = Boolean(isZh?.());
const qLow = String(query || "").trim().toLowerCase();
const out = COMMAND_CATALOG.map((def) => ({
id: def.id,
tier: def.tier,
category: def.category,
kind: def.tier === 1 ? "tool" : def.tier === 3 ? "action" : "workflow",
title: def.title,
badge: def.badge,
meta: zh ? def.metaZh : def.metaEn,
insertText: def.insertText,
aliases: def.aliases,
testId: def.testId
}));
if (storeRef) out.push(...collectStoreLinkCandidates(storeRef, zh));
if (!qLow) {
const calc = out[0];
const tasks = out.filter((c) => c.kind === "HW" || c.kind === "Task").slice(0, 4);
const links = out.filter((c) => c.category === "LINKS" && c.kind !== "HW" && c.kind !== "Task").slice(0, 3);
const cmds = out.filter((c) => c.category !== "LINKS" && c.id !== "tool:calculator").slice(0, 4);
return [calc, ...tasks, ...links, ...cmds].slice(0, 12);
}
const scoped = resolveScopedCandidates(out, qLow);
if (scoped) return scoped;
return out.map((item) => ({ item, score: matchCandidateScore(item, qLow) })).filter((pair) => pair.score > 0).sort((a, b) => {
if (a.item.id === "tool:calculator" && "calculator".startsWith(qLow)) return -1;
if (b.item.id === "tool:calculator" && "calculator".startsWith(qLow)) return 1;
return b.score - a.score || a.item.tier - b.item.tier;
}).slice(0, 12).map((pair) => pair.item);
}
function extractAtPrediction(textBeforeCaret, ctx = {}) {
const raw = String(textBeforeCaret || "");
const lineStart = raw.lastIndexOf("\n") + 1;
const line = raw.slice(lineStart);
const zh = Boolean(ctx.isZh?.());
const calcMatch = line.match(/@(calculator|calc|cas):\s*([^=\n]+?)(=)?\s*$/i);
if (calcMatch) {
const cmd = calcMatch[1].toLowerCase();
const expr = calcMatch[2];
const hasEquals = Boolean(calcMatch[3]);
const cmdStart = lineStart + (calcMatch.index ?? 0);
const res = evaluateCasExpression(expr, { requireOperator: cmd === "calculator" });
if (!res.ok) return null;
const ghostText = hasEquals ? res.formatted : `=${res.formatted}`;
return {
kind: "inline",
tier: 1,
cmd,
arg: expr,
lineKey: `${lineStart}:${line}`,
lineStart,
cmdStart,
ghostText,
pillLabel: `Tab \u2192 ${ghostText}`,
previewSummary: res.formatted,
hasEquals,
pure: true
};
}
const extMatch = line.match(/@(solve|diff|integrate|unit|stats|element|chem|formula|gpa|date|time|nextclass|free):\s*([^\n→]*?)(→)?\s*$/i);
if (extMatch) {
const cmd = extMatch[1].toLowerCase();
const arg = extMatch[2].trim();
const hasArrow = Boolean(extMatch[3]);
const cmdStart = lineStart + (extMatch.index ?? 0);
const store = ctx.storeRef || globalThis.Store;
const u = ctx.u || globalThis.U;
let formatted = "";
let prefix = " \u2192 ";
if (cmd === "solve") {
if (arg) {
const casExpr = /^solve\(/i.test(arg) ? arg : `solve(${arg}${arg.includes(",") ? "" : ", x"})`;
const res = evaluateCasExpression(casExpr);
if (res.ok) formatted = res.formatted;
}
} else if (cmd === "diff") {
if (arg) {
const casExpr = /^diff\(/i.test(arg) ? arg : `diff(${arg}${arg.includes(",") ? "" : ", x"})`;
const res = evaluateCasExpression(casExpr);
if (res.ok) {
formatted = res.formatted;
prefix = " = ";
}
}
} else if (cmd === "integrate") {
if (arg) {
const casExpr = /^integrate\(/i.test(arg) ? arg : `integrate(${arg}${arg.includes(",") ? "" : ", x"})`;
const res = evaluateCasExpression(casExpr);
if (res.ok) {
formatted = res.formatted;
prefix = " = ";
}
}
} else if (cmd === "unit") {
if (arg) {
const res = evaluateCasExpression(arg);
if (res.ok) {
formatted = res.formatted;
prefix = " = ";
}
}
} else if (cmd === "stats") {
if (arg) formatted = evalStats(arg);
} else if (cmd === "element") {
const el = lookupElement(arg);
if (el) formatted = `${el.name} (${el.symbol}, #${el.z}) \xB7 ${el.mass} g/mol`;
} else if (cmd === "chem") {
const mm = computeMolarMass(arg);
if (mm.ok) formatted = mm.formatted;
} else if (cmd === "formula") {
const fm = lookupFormula(arg);
if (fm) formatted = fm.expr;
} else if (cmd === "gpa") {
formatted = evalGpaSnapshot(arg, ctx);
} else if (cmd === "date" || cmd === "time") {
if (arg) {
const tp = resolveTemporalOffline(arg, ctx);
if (tp.dueDate || tp.timeStr) {
const dow = tp.dueDate ? dayOfWeekLabel(tp.dueDate, zh) : "";
formatted = [tp.dueDate ? `${tp.dueDate}${dow ? ` (${dow})` : ""}` : "", tp.timeStr].filter(Boolean).join(" ");
}
}
} else if (cmd === "nextclass") {
const np = store?.nextPeriod?.();
formatted = np ? `${np.subject || "Class"} \xB7 ${np.start || ""}${np.room ? ` \xB7 Rm ${np.room}` : ""}` : zh ? "\u4ECA\u65E5\u540E\u7EED\u6682\u65E0\u8BFE\u7A0B" : "No remaining classes today";
} else if (cmd === "free") {
const tk = todayKeyFromCtx(ctx);
const uObj = { today: () => String(u?.today?.() || tk), addDays: typeof u?.addDays === "function" ? u.addDays.bind(u) : void 0 };
const sched = computeAdaptiveSchedule(buildScheduleInputFromStore(store || { all: () => [], settings: () => ({}), lessonsFor: () => [] }, uObj, ctx.nowDate ||  new Date()));
formatted = sched.todayBlocks.length ? `${sched.todayBlocks[0].startTime}\u2013${sched.todayBlocks[0].endTime} (${sched.remainingTodayCap}m cap left)` : zh ? `\u4ECA\u65E5\u53EF\u7528\u4E13\u6CE8\u989D\u5EA6 ${sched.remainingTodayCap}m` : `${sched.remainingTodayCap}m study capacity today`;
}
if (formatted) {
const ghostText = hasArrow ? ` ${formatted}` : `${prefix}${formatted}`;
return {
kind: "inline",
tier: 1,
cmd,
arg,
lineKey: `${lineStart}:${line}`,
lineStart,
cmdStart,
ghostText,
pillLabel: `Tab \u2192 ${ghostText.trim()}`,
previewSummary: formatted,
pure: true
};
}
return null;
}
const wfPred = predictWorkflowLine(raw, ctx);
if (wfPred) return wfPred;
return predictActionLine(raw, ctx);
}
function parseNluTaskLine(rawArg, isHw, ctx) {
const store = ctx.storeRef || globalThis.Store;
const u = ctx.u || globalThis.U;
const zh = Boolean(ctx.isZh?.());
const tk = todayKeyFromCtx(ctx);
const g = globalThis;
const nlp = g.__NOEMA_CHUNKS__?.nlp || g.__LANDSCAPE_NLP__;
if (nlp?.analyzeOmnibar) {
try {
const res = nlp.analyzeOmnibar(`${isHw ? "hw: " : "todo: "}${rawArg}`, { store, u, zh, now: ctx.nowDate ||  new Date() });
if (res && res.cleanTitle) {
return {
title: String(res.cleanTitle).trim(),
subjectId: String(res.subjectId || cleanSubjectId(ctx.subjectId) || ""),
subjectName: String(res.subjectName || ""),
dueDate: String(res.dueDate || tk),
estMinutes: Number(res.estMinutes || 30) || 30,
priority: String(res.priority || "normal")
};
}
} catch (_) {
}
}
const tp = resolveTemporalOffline(rawArg, ctx);
const durM = rawArg.match(/\b(\d+)\s*(m|min|mins|h|hr|hrs)\b/i);
const estMinutes = durM ? durM[2].toLowerCase().startsWith("h") ? Number(durM[1]) * 60 : Number(durM[1]) : 30;
let clean = rawArg.replace(/\b(?:tmw|tmrw|tomorrow|today|tonight)\b|明天|今天|后天/gi, "").replace(/\b\d+\s*(?:m|min|mins|h|hr|hrs)\b/gi, "").replace(/!{1,2}/g, "").replace(/\s+/g, " ").trim();
const sid = cleanSubjectId(ctx.subjectId);
return {
title: clean || rawArg.trim(),
subjectId: sid,
subjectName: sid && store?.subjectName ? String(store.subjectName(sid) || "") : "",
dueDate: tp.dueDate || tk,
estMinutes: Math.max(10, Math.min(480, estMinutes)),
priority: /!!/.test(rawArg) ? isHw ? "ui" : "high" : "normal"
};
}
function parseActionLine(textBeforeCaret, ctx) {
const raw = String(textBeforeCaret || "");
const lineStart = raw.lastIndexOf("\n") + 1;
const line = raw.slice(lineStart);
const m = line.match(/@(hw|todo|card|mistake|alarm|countdown|focus|illuminate):\s*([^\n]+)$/i);
if (!m) return null;
const cmd = m[1].toLowerCase();
const arg = m[2].trim();
if (!arg) return null;
const cmdStart = lineStart + (m.index ?? 0);
const cmdEnd = raw.length;
const lineKey = `${lineStart}:${line}`;
const zh = Boolean(ctx.isZh?.());
if (cmd === "hw" || cmd === "todo") {
const parsed = parseNluTaskLine(arg, cmd === "hw", ctx);
const kindLbl = cmd === "hw" ? zh ? "\u6DFB\u52A0\u4F5C\u4E1A" : "Add HW" : zh ? "\u6DFB\u52A0\u5F85\u529E" : "Add Todo";
const bits = [kindLbl, parsed.title, parsed.subjectName, parsed.dueDate, `${parsed.estMinutes}m`].filter(Boolean);
return { cmd, arg, lineKey, lineStart, cmdStart, cmdEnd, pillLabel: `\u21B5 ${bits.join(" \xB7 ")}`, data: parsed };
}
if (cmd === "card") {
const idx = arg.indexOf("::");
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
pillLabel: `\u21B5 ${zh ? "\u521B\u5EFA FSRS \u95EA\u5361" : "Create FSRS Card"}: ${front.slice(0, 28)}`,
data: { front, back }
};
}
if (cmd === "mistake") {
const idx = arg.indexOf("::");
const topic = (idx > 0 ? arg.slice(0, idx) : arg).trim();
const fix = idx > 0 ? arg.slice(idx + 2).trim() : "";
if (!topic) return null;
return {
cmd,
arg,
lineKey,
lineStart,
cmdStart,
cmdEnd,
pillLabel: `\u21B5 ${zh ? "\u5F55\u5165\u9519\u9898" : "Log Mistake"}: ${topic.slice(0, 28)}`,
data: { topic, fix }
};
}
if (cmd === "alarm") {
const tmM = arg.match(/\b(\d{1,2}:\d{2})\b/);
if (!tmM) return null;
const hm = parseHm(tmM[1]);
if (!hm) return null;
const label = arg.replace(tmM[0], "").trim() || "Study Bell";
return {
cmd,
arg,
lineKey,
lineStart,
cmdStart,
cmdEnd,
pillLabel: `\u21B5 ${zh ? "\u8BBE\u7F6E\u95F9\u949F" : "Set Alarm"}: ${hm.str} ${label.slice(0, 24)}`,
data: { time: hm.str, label }
};
}
if (cmd === "countdown") {
const tp = resolveTemporalOffline(arg, ctx);
const due = tp.dueDate || todayKeyFromCtx(ctx);
const title = arg.replace(/\b\d{4}-\d{2}-\d{2}\b/, "").replace(/\b(?:tmw|tmrw|tomorrow|today|next\s+\w+|two\s+weeks?\s+later|in\s+\d+\s+days?)\b|明天|今天|后天|下周[一二三四五六日天]?/gi, "").replace(/\s+/g, " ").trim() || arg;
return {
cmd,
arg,
lineKey,
lineStart,
cmdStart,
cmdEnd,
pillLabel: `\u21B5 ${zh ? "\u6DFB\u52A0\u5012\u8BA1\u65F6" : "Add Exam Countdown"}: ${title.slice(0, 24)} (${due})`,
data: { title, date: due }
};
}
if (cmd === "focus") {
const minsM = arg.match(/\b(\d{1,3})\s*(?:m|min|mins|分|分钟)?\b/i);
const mins = minsM ? Math.max(5, Math.min(90, Number(minsM[1]))) : 25;
const label = (minsM ? arg.replace(minsM[0], "") : arg).trim() || String(ctx.getNoteTitle?.() || (zh ? "\u6DF1\u5EA6\u4E13\u6CE8" : "Deep Focus"));
return {
cmd,
arg,
lineKey,
lineStart,
cmdStart,
cmdEnd,
pillLabel: `\u21B5 ${zh ? "\u5F00\u542F\u4E13\u6CE8" : "Start Focus"}: ${mins}m ${label.slice(0, 24)}`,
data: { estMinutes: mins, title: label }
};
}
if (cmd === "illuminate") {
const plotM = arg.match(/^plot\s+(.+)$/i);
if (plotM) {
const expr = plotM[1].trim();
return {
cmd,
arg,
lineKey,
lineStart,
cmdStart,
cmdEnd,
pillLabel: `\u21B5 ${zh ? "\u5D4C\u5165\u51FD\u6570\u56FE" : "Illuminate Plot"}: ${expr.slice(0, 26)}`,
data: { mode: "plot", expr }
};
}
const echoM = arg.match(/^echo(?:\s+(.*))?$/i);
if (echoM) {
const topic = (echoM[1] || String(ctx.getNoteTitle?.() || "Recall")).trim() || "Recall";
return {
cmd,
arg,
lineKey,
lineStart,
cmdStart,
cmdEnd,
pillLabel: `\u21B5 ${zh ? "\u5D4C\u5165\u56DE\u54CD\u5361" : "Illuminate Echo"}: ${topic.slice(0, 24)}`,
data: { mode: "echo", topic }
};
}
}
return null;
}
function predictActionLine(textBeforeCaret, ctx) {
const parsed = parseActionLine(textBeforeCaret, ctx);
if (!parsed) return null;
return {
kind: "action",
tier: 3,
cmd: parsed.cmd,
arg: parsed.arg,
lineKey: parsed.lineKey,
lineStart: parsed.lineStart,
cmdStart: parsed.cmdStart,
ghostText: "",
pillLabel: parsed.pillLabel,
previewSummary: parsed.pillLabel,
pure: true
};
}
function commitStoreAddAction(store, collection, payload, meta) {
if (!store?.add) return null;
const rec = store.add(collection, payload);
store.flush?.();
const id = String(rec?.id || "");
return {
ok: true,
replacement: meta.formatReplacement(id),
replaceStart: meta.cmdStart,
replaceEnd: meta.cmdEnd,
toastMsg: meta.toastMsg,
createdIds: id ? [id] : [],
undo: () => {
if (id) {
store.remove?.(collection, id);
store.flush?.();
}
}
};
}
function executeAtCommand(textBeforeCaret, ctx = {}) {
const wfRes = executeWorkflowLine(textBeforeCaret, ctx);
if (wfRes) return wfRes;
const act = parseActionLine(textBeforeCaret, ctx);
if (!act) return null;
const store = ctx.storeRef || globalThis.Store;
const todayKey = todayKeyFromCtx(ctx);
const subjectId = cleanSubjectId(ctx.subjectId);
const zh = Boolean(ctx.isZh?.());
if (act.cmd === "hw") {
return commitStoreAddAction(store, "homework", {
title: act.data.title,
subjectId: act.data.subjectId || subjectId,
dueDate: act.data.dueDate || todayKey,
estMinutes: act.data.estMinutes || 30,
priority: act.data.priority === "ui" ? "ui" : "normal",
category: "homework",
status: "todo"
}, {
cmdStart: act.cmdStart,
cmdEnd: act.cmdEnd,
formatReplacement: (id) => `- [ ] @[HW: ${act.data.title}|${id}]`,
toastMsg: zh ? `\u5DF2\u521B\u5EFA\u4F5C\u4E1A\uFF1A${act.data.title}` : `Created HW: ${act.data.title}`
});
}
if (act.cmd === "todo") {
return commitStoreAddAction(store, "todos", {
title: act.data.title,
done: false,
completedAt: "",
priority: act.data.priority === "high" ? "high" : "normal",
dueDate: act.data.dueDate || todayKey,
subjectId: act.data.subjectId || subjectId,
estMinutes: act.data.estMinutes || 25,
notes: "",
pinned: false,
subtasks: []
}, {
cmdStart: act.cmdStart,
cmdEnd: act.cmdEnd,
formatReplacement: (id) => `- [ ] @[Task: ${act.data.title}|${id}]`,
toastMsg: zh ? `\u5DF2\u521B\u5EFA\u5F85\u529E\uFF1A${act.data.title}` : `Created Todo: ${act.data.title}`
});
}
if (act.cmd === "card") {
return commitStoreAddAction(store, "flashcards", {
front: act.data.front,
back: act.data.back,
subjectId,
noteId: String(ctx.noteId || ""),
nextReview: todayKey,
box: 0,
fsrs: migrateLegacyBoxToFsrs(0, todayKey)
}, {
cmdStart: act.cmdStart,
cmdEnd: act.cmdEnd,
formatReplacement: (id) => `@[Card: ${act.data.front}|${id}]`,
toastMsg: zh ? `\u5DF2\u521B\u5EFA\u95EA\u5361\uFF1A${act.data.front}` : `Created Card: ${act.data.front}`
});
}
if (act.cmd === "mistake") {
return commitStoreAddAction(store, "mistakes", {
topic: act.data.topic,
fix: act.data.fix || "",
date: todayKey,
reviewed: false,
subjectId
}, {
cmdStart: act.cmdStart,
cmdEnd: act.cmdEnd,
formatReplacement: (id) => `@[Mistake: ${act.data.topic}|${id}]`,
toastMsg: zh ? `\u5DF2\u5F55\u5165\u9519\u9898\uFF1A${act.data.topic}` : `Logged Mistake: ${act.data.topic}`
});
}
if (act.cmd === "alarm") {
const saved = saveCustomAlarm({ time: act.data.time, label: act.data.label, enabled: true, subjectId }, { store });
const id = String(saved?.id || "");
return {
ok: Boolean(saved),
replacement: `@[Alarm: ${act.data.time} ${act.data.label}|${id}]`,
replaceStart: act.cmdStart,
replaceEnd: act.cmdEnd,
toastMsg: zh ? `\u5DF2\u8BBE\u5B9A\u95F9\u949F ${act.data.time}` : `Alarm armed for ${act.data.time}`,
createdIds: id ? [id] : [],
undo: () => {
if (id) deleteCustomAlarm(id, { store });
}
};
}
if (act.cmd === "countdown") {
return commitStoreAddAction(store, "countdowns", {
title: act.data.title,
date: act.data.date,
subjectId
}, {
cmdStart: act.cmdStart,
cmdEnd: act.cmdEnd,
formatReplacement: (id) => `@[Exam: ${act.data.title}|${id}]`,
toastMsg: zh ? `\u5DF2\u6DFB\u52A0\u5012\u8BA1\u65F6\uFF1A${act.data.title}` : `Exam tracked: ${act.data.title}`
});
}
if (act.cmd === "focus") {
const fid = `at_foc_${Date.now()}`;
globalThis.App?.startFocusTask?.({
id: fid,
kind: "free",
title: act.data.title,
subjectId,
estMinutes: act.data.estMinutes
});
return {
ok: true,
replacement: `@[Focus: ${act.data.estMinutes}m ${act.data.title}|${fid}]`,
replaceStart: act.cmdStart,
replaceEnd: act.cmdEnd,
toastMsg: zh ? `\u5DF2\u5F00\u59CB\u4E13\u6CE8 ${act.data.estMinutes} \u5206\u949F` : `Focus started (${act.data.estMinutes}m)`,
undo: () => {
try {
globalThis.document?.querySelector?.("#focus-dock button.btn--ghost")?.click?.();
} catch (_) {
}
}
};
}
if (act.cmd === "illuminate") {
const mode = act.data.mode === "plot" ? "plot" : "echo";
const val = mode === "plot" ? act.data.expr : act.data.topic;
return {
ok: true,
replacement: `@[Illuminate: ${mode}|${val}]`,
replaceStart: act.cmdStart,
replaceEnd: act.cmdEnd,
toastMsg: zh ? `\u5DF2\u5D4C\u5165${mode === "plot" ? "\u56FE\u50CF" : "\u56DE\u54CD"}\uFF1A${val}` : `Illuminated ${mode}: ${val}`,
undo: () => {
}
};
}
return null;
}
const VALID_CHIP_KINDS =  new Set([
"HW",
"Task",
"Note",
"Subject",
"Exam",
"Book",
"Reading",
"Mistake",
"Card",
"Alarm",
"Focus",
"Illuminate"
]);
function parseAtChipToken(rawToken) {
const s = String(rawToken || "").trim();
const m = s.match(/^@\[([A-Za-z]+):\s*([^\]]+)\]$/);
if (!m) return null;
const rawKind = m[1];
if (!VALID_CHIP_KINDS.has(rawKind)) return null;
const body = m[2];
const pipeIdx = body.lastIndexOf("|");
const title = (pipeIdx >= 0 ? body.slice(0, pipeIdx) : body).trim();
const id = pipeIdx >= 0 ? body.slice(pipeIdx + 1).trim() : "";
return {
raw: s,
kind: rawKind,
title,
id
};
}

Object.defineProperty(__exp, "AT_CATEGORIES", { enumerable: true, get: () => AT_CATEGORIES });
Object.defineProperty(__exp, "executeAtCommand", { enumerable: true, get: () => executeAtCommand });
Object.defineProperty(__exp, "extractAtPrediction", { enumerable: true, get: () => extractAtPrediction });
Object.defineProperty(__exp, "filterAtCandidates", { enumerable: true, get: () => filterAtCandidates });
Object.defineProperty(__exp, "parseAtChipToken", { enumerable: true, get: () => parseAtChipToken });
Object.defineProperty(__exp, "resolveTemporalOffline", { enumerable: true, get: () => resolveTemporalOffline });
});
__def("notes-desk/markdown-dom.js", function(__req, __exp) {
const { nt } = __req("notes-desk/notes-i18n.js");
const { parseAtChipToken } = __req("at-kernel/registry.ts");
const { evaluateCasExpression } = __req("cas/index.ts");
const TOOLBAR_ACTIONS = [
{ id: 'bold', label: 'B', title: 'Bold (Ctrl/⌘+B)' },
{ id: 'italic', label: 'I', title: 'Italic (Ctrl/⌘+I)' },
{ id: 'strike', label: 'S', title: 'Strikethrough' },
{ id: 'heading', label: 'H2', title: 'Heading', sepBefore: true },
{ id: 'ul', label: '•', title: 'Bullet List' },
{ id: 'ol', label: '1.', title: 'Numbered List' },
{ id: 'check', label: '[ ]', title: 'Checklist' },
{ id: 'quote', label: '>', title: 'Blockquote', sepBefore: true },
{ id: 'code', label: '<>', title: 'Code' },
{ id: 'link', label: '↗', title: 'Link' }
];
function dispatchInputEvent(textarea) {
try {
textarea.dispatchEvent(new Event('input', { bubbles: true }));
} catch (_) {
try { textarea.dispatchEvent({ type: 'input', target: textarea }); } catch (__) {}
}
}
function applyMarkdownFormat(textarea, action) {
if (!textarea) return;
const text = String(textarea.value || '');
const start = typeof textarea.selectionStart === 'number' ? textarea.selectionStart : text.length;
const end = typeof textarea.selectionEnd === 'number' ? textarea.selectionEnd : start;
const selected = text.slice(start, end);
let replacement = '';
let selOffsetStart = 0;
let selOffsetEnd = 0;
const wrap = (prefix, suffix, placeholder) => {
const body = selected || placeholder;
replacement = `${prefix}${body}${suffix}`;
selOffsetStart = start + prefix.length;
selOffsetEnd = selOffsetStart + body.length;
};
const prefixLines = (prefix, placeholder) => {
const lineStart = text.lastIndexOf('\n', Math.max(0, start - 1)) + 1;
const lineEndIdx = text.indexOf('\n', end);
const lineEnd = lineEndIdx < 0 ? text.length : lineEndIdx;
const block = text.slice(lineStart, lineEnd);
const lines = block ? block.split('\n') : [placeholder];
const nextBlock = lines.map((ln, idx) => {
if (action === 'ol') return `${idx + 1}. ${ln}`;
return `${prefix}${ln}`;
}).join('\n');
textarea.value = text.slice(0, lineStart) + nextBlock + text.slice(lineEnd);
const newCursor = lineStart + nextBlock.length;
if (typeof textarea.setSelectionRange === 'function') {
try { textarea.setSelectionRange(newCursor, newCursor); } catch (_) {}
}
textarea.focus?.();
dispatchInputEvent(textarea);
};
if (action === 'bold') wrap('**', '**', 'bold');
else if (action === 'italic') wrap('*', '*', 'italic');
else if (action === 'strike') wrap('~~', '~~', 'text');
else if (action === 'heading') { prefixLines('## ', 'Heading'); return; }
else if (action === 'ul') { prefixLines('- ', 'List item'); return; }
else if (action === 'ol') { prefixLines('1. ', 'Item'); return; }
else if (action === 'check') { prefixLines('- [ ] ', 'Task item'); return; }
else if (action === 'quote') { prefixLines('> ', 'Quote'); return; }
else if (action === 'code') {
if (selected.includes('\n')) wrap('\n```\n', '\n```\n', 'code');
else wrap('`', '`', 'code');
} else if (action === 'link') {
const label = selected || 'link text';
replacement = `[${label}](https://)`;
selOffsetStart = start + label.length + 3;
selOffsetEnd = selOffsetStart + 'https://'.length;
} else {
return;
}
textarea.value = text.slice(0, start) + replacement + text.slice(end);
if (typeof textarea.setSelectionRange === 'function') {
try { textarea.setSelectionRange(selOffsetStart, selOffsetEnd); } catch (_) {}
}
textarea.focus?.();
dispatchInputEvent(textarea);
}
function daysRemainingBadge(dateKey) {
const m = String(dateKey || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
if (!m) return '';
const now = new Date();
const todayUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
const targetUtc = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
const diff = Math.round((targetUtc - todayUtc) / 86400000);
if (diff === 0) return 'Today';
return diff > 0 ? `D-${diff}` : `+${Math.abs(diff)}d`;
}
function renderIlluminatePlotNode(elFn, expr) {
const wrap = elFn('div', { className: 'note-md__illuminate stack' });
const canvas = elFn('canvas', { width: 220, height: 96, className: 'graph-canvas', 'data-testid': 'note-illuminate-plot', 'data-expr': expr });
const ctx = canvas.getContext?.('2d');
if (ctx) {
ctx.imageSmoothingEnabled = false;
ctx.fillStyle = '#0b0c10';
ctx.fillRect(0, 0, 220, 96);
ctx.fillStyle = '#334155';
ctx.fillRect(0, 48, 220, 1);
ctx.fillRect(110, 0, 1, 96);
ctx.fillStyle = '#d4b06a';
for (let px = 0; px < 220; px += 2) {
const xVal = ((px - 110) / 110) * 6;
const substituted = expr.replace(/(\d)(x\b)/gi, '$1*($2)').replace(/\bx\b/gi, `(${xVal.toFixed(3)})`);
const yVal = Number(evaluateCasExpression(substituted)?.numeric ?? NaN);
if (!Number.isFinite(yVal)) continue;
const py = Math.round(48 - (yVal / 6) * 40);
if (py >= 0 && py < 95) ctx.fillRect(px, py, 2, 2);
}
}
wrap.appendChild(canvas);
wrap.appendChild(elFn('span', { className: 'cmdk__meta mono', text: `f(x) = ${expr}` }));
return wrap;
}
function renderIlluminateEchoNode(elFn, store, topic) {
const qLow = topic.toLowerCase();
const cards = (store?.all?.('flashcards') || []).filter((c) => c && !c._del);
const hit = cards.find((c) => `${c.front || ''} ${c.back || ''}`.toLowerCase().includes(qLow)) || cards[0];
const echoWrap = elFn('div', { className: 'note-md__illuminate stack', 'data-testid': 'note-illuminate-echo', 'data-topic': topic });
echoWrap.appendChild(elFn('strong', { text: hit ? `Echo: ${hit.front || ''}` : `Echo: ${topic}` }));
if (!hit) {
echoWrap.appendChild(elFn('span', { className: 'cmdk__meta', text: 'No matching flashcards logged yet.' }));
return echoWrap;
}
const backEl = elFn('div', { className: 'cmdk__meta', hidden: true, text: hit.back || '' });
echoWrap.appendChild(backEl);
echoWrap.appendChild(elFn('button', { type: 'button', className: 'btn btn--xs btn--soft', text: 'Reveal Echo', onClick: () => { backEl.hidden = !backEl.hidden; } }));
return echoWrap;
}
function resolveInteractiveRefChip(chip, store) {
const findByIdOrField = (col, field, val) => store?.all?.(col)?.find((r) => r && !r._del && ((chip.id && r.id === chip.id) || r[field] === val));
if (chip.kind === 'HW' || chip.kind === 'Task') {
const col = chip.kind === 'HW' ? 'homework' : 'todos';
const rec = findByIdOrField(col, 'title', chip.title);
let isDone = rec ? (chip.kind === 'HW' ? rec.status === 'done' : Boolean(rec.done)) : false;
const label = `${isDone ? '[✓]' : '[ ]'} ${chip.kind}: ${chip.title}`;
if (!rec || !store?.patch) return { label, isDone, onClick: () => globalThis.App?.go?.('tasks') };
const recId = rec.id;
return {
label,
isDone,
onClick: (btn) => {
const curRec = store.get?.(col, recId) || store.all?.(col)?.find((r) => r && !r._del && r.id === recId);
if (!curRec) return;
isDone = chip.kind === 'HW' ? curRec.status !== 'done' : !curRec.done;
store.patch(col, curRec.id, chip.kind === 'HW' ? { status: isDone ? 'done' : 'todo', completedAt: isDone ? Date.now() : undefined } : { done: isDone });
store.flush?.();
globalThis.SYNC?.now?.();
btn.textContent = `${isDone ? '[✓]' : '[ ]'} ${chip.kind}: ${chip.title}`;
btn.classList?.toggle?.('is-done', isDone);
}
};
}
if (chip.kind === 'Note') {
return {
label: `@[${chip.kind}: ${chip.title}]`,
isDone: false,
onClick: (_btn, e) => {
const desk = globalThis.__LANDSCAPE_NOTES_DESK__;
if (e?.shiftKey && desk?.openNoteWindow && chip.id) desk.openNoteWindow(chip.id, chip.title);
else if (desk?.openOfficialEditor && chip.id) desk.openOfficialEditor({ noteId: chip.id });
}
};
}
if (chip.kind === 'Exam') {
const cd = findByIdOrField('countdowns', 'title', chip.title);
const badge = cd?.date ? daysRemainingBadge(cd.date) : '';
return { label: `${chip.title}${badge ? ` · ${badge}` : ''}`, isDone: false, onClick: () => globalThis.App?.go?.('study', 'utilities') };
}
if (chip.kind === 'Reading' || chip.kind === 'Book') {
const bk = findByIdOrField('reading', 'title', chip.title);
const badge = bk && Number(bk.total) > 0 ? `p.${Number(bk.current || 0)}/${Number(bk.total)} (${Math.round((Number(bk.current || 0) / Number(bk.total)) * 100)}%)` : '';
return { label: `${chip.title}${badge ? ` · ${badge}` : ''}`, isDone: false, onClick: () => globalThis.App?.go?.('study', 'utilities') };
}
if (chip.kind === 'Focus') {
const minsM = chip.title.match(/(\d+)\s*m/i);
const estMinutes = minsM ? Math.max(5, Math.min(180, Number(minsM[1]))) : 25;
return { label: `@[${chip.kind}: ${chip.title}]`, isDone: false, onClick: () => globalThis.App?.startFocusTask?.({ id: chip.id || `note_focus_${Date.now()}`, kind: 'free', title: chip.title, estMinutes }) };
}
if (chip.kind === 'Subject') {
return { label: chip.title, isDone: false, onClick: () => globalThis.App?.go?.('tasks') };
}
return { label: `@[${chip.kind}: ${chip.title}]`, isDone: false, onClick: null };
}
function buildInteractiveChipNode(rawTok, elFn, opts = {}) {
const store = opts.storeRef || globalThis.Store;
const chip = parseAtChipToken(rawTok);
if (!chip) return elFn('span', { className: 'note-md__ref', text: rawTok });
if (chip.kind === 'Illuminate') {
return chip.title === 'plot'
? renderIlluminatePlotNode(elFn, chip.id || 'x^2')
: renderIlluminateEchoNode(elFn, store, chip.id || 'Recall');
}
const { label, isDone, onClick } = resolveInteractiveRefChip(chip, store);
const btn = elFn('button', {
type: 'button',
className: `note-md__ref${isDone ? ' is-done' : ''}`,
'data-testid': 'note-md-ref',
'data-ref-kind': chip.kind,
'data-ref-id': chip.id || '',
text: label
});
if (onClick) btn.addEventListener?.('click', (e) => onClick(btn, e));
return btn;
}
function appendInlineFormatted(parent, lineText, elFn, opts = {}) {
const doc = globalThis.document;
const textNode = (s) => (doc?.createTextNode ? doc.createTextNode(s) : s);
const inlineRe = /(\*\*([^\s*](?:(?:[^*\n]|\*(?!\*))*?[^\s*])?)\*\*|\*([^\s*](?:[^*\n]*?[^\s*])?)\*|~~([^~\n]+)~~|`([^`\n]+)`|\[([^\]]+)\]\((https?:\/\/[^\s<>()]+(?:\([^\s<>()]*\)[^\s<>()]*)*)\)|@\[(?:HW|Task|Note|Subject|Exam|Book|Reading|Mistake|Card|Alarm|Focus|Illuminate):\s*([^\]]+)\])/g;
let lastIdx = 0;
let match;
while ((match = inlineRe.exec(lineText)) !== null) {
if (match.index > lastIdx) {
const node = textNode(lineText.slice(lastIdx, match.index));
if (typeof node !== 'string') parent.appendChild(node);
}
const tok = match[0];
if (match[2] !== undefined) {
parent.appendChild(elFn('strong', { text: match[2] }));
} else if (match[3] !== undefined) {
parent.appendChild(elFn('em', { text: match[3] }));
} else if (match[4] !== undefined) {
parent.appendChild(elFn('del', { text: match[4] }));
} else if (match[5] !== undefined) {
parent.appendChild(elFn('code', { className: 'note-md__code', text: match[5] }));
} else if (match[6] !== undefined && match[7] !== undefined) {
parent.appendChild(elFn('a', {
href: match[7],
target: '_blank',
rel: 'noopener noreferrer',
className: 'note-md__link',
text: match[6]
}));
} else if (match[8] !== undefined) {
parent.appendChild(buildInteractiveChipNode(tok, elFn, opts));
} else {
const node = textNode(tok);
if (typeof node !== 'string') parent.appendChild(node);
}
lastIdx = match.index + tok.length;
}
if (lastIdx < lineText.length) {
const node = textNode(lineText.slice(lastIdx));
if (typeof node !== 'string') parent.appendChild(node);
}
}
function renderMarkdownDom(markdownText, containerEl, elFn, clearFn, opts = {}) {
if (!containerEl) return;
clearFn(containerEl);
const lines = String(markdownText || '').replace(/\r\n/g, '\n').split('\n');
let i = 0;
while (i < lines.length) {
const line = lines[i];
if (line.trim().startsWith('```')) {
const buf = [];
i++;
while (i < lines.length && !lines[i].trim().startsWith('```')) {
buf.push(lines[i]);
i++;
}
if (i < lines.length) i++;
containerEl.appendChild(elFn('pre', { className: 'note-md__pre' },
elFn('code', { text: buf.join('\n') })
));
continue;
}
const hMatch = line.match(/^(#{1,3})\s+(.+)$/);
if (hMatch) {
const lvl = hMatch[1].length;
const tag = lvl === 1 ? 'h2' : (lvl === 2 ? 'h3' : 'h4');
const hEl = elFn(tag, { className: 'note-md__h' });
appendInlineFormatted(hEl, hMatch[2], elFn, opts);
containerEl.appendChild(hEl);
i++;
continue;
}
if (/^>\s?/.test(line)) {
const bq = elFn('blockquote', { className: 'note-md__quote' });
let firstLine = true;
while (i < lines.length && /^>\s?/.test(lines[i])) {
if (!firstLine) bq.appendChild(elFn('br'));
appendInlineFormatted(bq, lines[i].replace(/^>\s?/, ''), elFn, opts);
firstLine = false;
i++;
}
containerEl.appendChild(bq);
continue;
}
if (/^\s*[-*]\s+\[[ xX]\]\s+/.test(line) || /^\s*[-*]\s+/.test(line)) {
const ul = elFn('ul', { className: 'note-md__list' });
while (i < lines.length && (/^\s*[-*]\s+/.test(lines[i]))) {
const cur = lines[i];
const chkM = cur.match(/^\s*[-*]\s+\[([ xX])\]\s+(.*)$/);
const li = elFn('li', { className: 'note-md__li' });
if (chkM) {
const checked = chkM[1].toLowerCase() === 'x';
li.appendChild(elFn('span', { className: 'note-md__chk', text: checked ? '[x] ' : '[ ] ' }));
appendInlineFormatted(li, chkM[2], elFn, opts);
} else {
appendInlineFormatted(li, cur.replace(/^\s*[-*]\s+/, ''), elFn, opts);
}
ul.appendChild(li);
i++;
}
containerEl.appendChild(ul);
continue;
}
if (/^\s*\d+\.\s+/.test(line)) {
const ol = elFn('ol', { className: 'note-md__list' });
while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
const li = elFn('li', { className: 'note-md__li' });
appendInlineFormatted(li, lines[i].replace(/^\s*\d+\.\s+/, ''), elFn, opts);
ol.appendChild(li);
i++;
}
containerEl.appendChild(ol);
continue;
}
if (!line.trim()) {
containerEl.appendChild(elFn('div', { className: 'note-md__spacer' }));
i++;
continue;
}
const pEl = elFn('p', { className: 'note-md__p' });
appendInlineFormatted(pEl, line, elFn, opts);
containerEl.appendChild(pEl);
i++;
}
}
function createFormattingToolbar(opts = {}) {
const { el, clear, isZh, textarea, previewEl, onTogglePreview, storeRef } = opts;
let previewMode = false;
const groupChildren = [];
const fmtBtns = [];
for (const act of TOOLBAR_ACTIONS) {
if (act.sepBefore) groupChildren.push(el('span', { className: 'note-fmtbar__sep', 'aria-hidden': 'true' }));
const btn = el('button', {
type: 'button',
className: 'btn btn--xs btn--ghost note-fmtbar__btn',
'data-fmt': act.id,
'data-testid': `fmt-btn-${act.id}`,
title: act.title,
text: act.label,
onClick: () => {
if (previewMode) setPreviewMode(false);
applyMarkdownFormat(textarea, act.id);
}
});
fmtBtns.push(btn);
groupChildren.push(btn);
}
const modeBtn = el('button', {
type: 'button',
className: 'btn btn--xs btn--soft note-fmtbar__mode',
'data-testid': 'fmt-preview-toggle',
title: isZh?.() ? '阅读预览 / 编辑' : 'Read Preview / Write',
text: nt('note_preview', isZh?.())
});
const setPreviewMode = (next) => {
previewMode = Boolean(next);
modeBtn.classList.toggle('is-active', previewMode);
modeBtn.textContent = previewMode ? nt('note_write', isZh?.()) : nt('note_preview', isZh?.());
if (textarea) textarea.hidden = previewMode;
if (previewEl) {
previewEl.hidden = !previewMode;
if (previewMode) renderMarkdownDom(textarea?.value || '', previewEl, el, clear, { storeRef });
}
for (const b of fmtBtns) b.disabled = previewMode;
onTogglePreview?.(previewMode);
};
modeBtn.addEventListener('click', () => setPreviewMode(!previewMode));
if (textarea) {
textarea.addEventListener('keydown', (e) => {
if ((e.metaKey || e.ctrlKey) && !e.shiftKey) {
const k = String(e.key || '').toLowerCase();
if (k === 'b') {
e.preventDefault();
applyMarkdownFormat(textarea, 'bold');
} else if (k === 'i') {
e.preventDefault();
applyMarkdownFormat(textarea, 'italic');
}
}
});
}
const barEl = el('div', { className: 'note-fmtbar', 'data-testid': 'note-fmt-toolbar' },
el('div', { className: 'note-fmtbar__group' }, ...groupChildren),
modeBtn
);
return {
el: barEl,
isPreview: () => previewMode,
setPreviewMode
};
}
Object.defineProperty(__exp, "applyMarkdownFormat", { enumerable: true, get: () => applyMarkdownFormat });
Object.defineProperty(__exp, "renderMarkdownDom", { enumerable: true, get: () => renderMarkdownDom });
Object.defineProperty(__exp, "createFormattingToolbar", { enumerable: true, get: () => createFormattingToolbar });
});
__def("notes-desk/note-at-menu.js", function(__req, __exp) {
const { executeAtCommand, extractAtPrediction, filterAtCandidates: kernelFilterAtCandidates } = __req("at-kernel/registry.ts");
function filterAtCandidates(query, storeRef, isZh) {
return kernelFilterAtCandidates(query, storeRef, isZh);
}
function extractCalcPrediction(textBeforeCaret, ctx = {}) {
return extractAtPrediction(textBeforeCaret, ctx);
}
function buildHighlightedTitleSpan(el, titleStr, hlNeedle) {
const titleSpan = el('span', { className: 'note-at__title' });
const hitIdx = hlNeedle ? titleStr.toLowerCase().indexOf(hlNeedle) : -1;
if (hitIdx < 0 || !hlNeedle.length) {
titleSpan.appendChild(el('span', { text: titleStr }));
return titleSpan;
}
if (hitIdx > 0) titleSpan.appendChild(el('span', { text: titleStr.slice(0, hitIdx) }));
titleSpan.appendChild(el('mark', { className: 'note-at__hl', text: titleStr.slice(hitIdx, hitIdx + hlNeedle.length) }));
if (hitIdx + hlNeedle.length < titleStr.length) {
titleSpan.appendChild(el('span', { text: titleStr.slice(hitIdx + hlNeedle.length) }));
}
return titleSpan;
}
function computeActionUndoPatch(curText, replacement, replaceStart, origCmd) {
const idx = curText.indexOf(replacement, Math.max(0, replaceStart - 8));
if (idx >= 0) {
return { next: curText.slice(0, idx) + origCmd + curText.slice(idx + replacement.length), caretPos: idx + origCmd.length };
}
const lastIdx = curText.lastIndexOf(replacement);
if (lastIdx >= 0) {
return { next: curText.slice(0, lastIdx) + origCmd + curText.slice(lastIdx + replacement.length), caretPos: lastIdx + origCmd.length };
}
return null;
}
function renderAtCandidatesList(popupEl, { el, clear, isZh, matches, activeIdx, triggerQuery, onCommit }) {
clear(popupEl);
if (!matches.length) {
popupEl.appendChild(el('div', { className: 'note-at-empty cmdk__meta', text: isZh?.() ? '无匹配项' : 'No matching reference' }));
popupEl.hidden = false;
return;
}
const qParts = triggerQuery.trim().split(/\s+/);
const hlNeedle = (qParts.length > 1 ? qParts.slice(1).join(' ') : triggerQuery).toLowerCase();
const multiCat = new Set(matches.map((m) => m.category)).size > 1;
let lastCat = '';
matches.forEach((item, idx) => {
if (multiCat && item.category && item.category !== lastCat) {
lastCat = item.category;
popupEl.appendChild(el('div', { className: 'note-at-cat', text: item.category }));
}
const fallbackTid = item.id === 'tool:calculator'
? 'note-at-item-calculator'
: (item.kind === 'HW' || item.kind === 'Task' ? 'note-at-item-task' : `note-at-item-${String(item.id || idx).replace(/[^a-z0-9_-]/gi, '-')}`);
const row = el('button', {
type: 'button',
className: `note-at-row${idx === activeIdx ? ' is-active' : ''}`,
role: 'option',
'aria-selected': String(idx === activeIdx),
'data-testid': item.testId || fallbackTid,
onClick: () => onCommit(idx)
},
el('span', { className: 'note-at__badge', text: item.badge }),
buildHighlightedTitleSpan(el, String(item.title || ''), hlNeedle),
item.meta ? el('span', { className: 'note-at__meta cmdk__meta', text: item.meta }) : null
);
row.addEventListener('pointerdown', (e) => e.preventDefault?.());
popupEl.appendChild(row);
});
popupEl.hidden = false;
}
function handleAtTextareaKeydown(e, ctrl) {
if (e.isComposing || e.keyCode === 229) return;
const stop = () => { e.preventDefault?.(); e.stopPropagation?.(); };
if (ctrl.isPopupOpen()) {
const len = ctrl.getMatchCount();
if (e.key === 'ArrowDown' && len) { stop(); ctrl.stepActive(1); }
else if (e.key === 'ArrowUp' && len) { stop(); ctrl.stepActive(-1); }
else if ((e.key === 'Enter' || e.key === 'Tab') && len) { stop(); ctrl.commitActive(); }
else if (e.key === 'Escape') { stop(); ctrl.hidePopup(); }
return;
}
if (ctrl.hasInlinePred()) {
if (e.key === 'Tab') { stop(); ctrl.commitInline(); }
else if (e.key === 'Escape') { stop(); ctrl.dismissInline(); }
return;
}
if (ctrl.hasActionPred()) {
if (e.key === 'Enter') { stop(); ctrl.commitAction(); }
else if (e.key === 'Escape') { stop(); ctrl.dismissAction(); }
}
}
function attachNoteAtAssistant(opts = {}) {
const { textarea, editorWrap, toolbarEl, storeRef, syncRef, getU, showToast, el, clear, isZh, noteId = '', getSubjectId, getNoteTitle, ac } = opts;
if (!textarea || !editorWrap || !el || !clear) {
return { update: () => {}, hide: () => {}, isPopupOpen: () => false };
}
const mirrorPre = el('span', { className: 'note-calc-mirror__pre' });
const ghostEl = el('span', { className: 'note-calc-ghost', 'data-testid': 'note-calc-ghost' });
const mirrorEl = el('div', { className: 'note-calc-mirror', 'aria-hidden': 'true' }, mirrorPre, ghostEl);
const popupEl = el('div', { className: 'note-at-popup card', 'data-testid': 'note-at-popup', role: 'listbox' });
popupEl.hidden = true;
const tabPillBtn = el('button', { type: 'button', className: 'btn btn--xs btn--ghost note-calc-tab-pill', 'data-testid': 'note-calc-tab-pill', title: 'Tab' });
tabPillBtn.hidden = true;
const actionPillBtn = el('button', { type: 'button', className: 'btn btn--xs btn--primary note-at-action-pill', 'data-testid': 'note-at-action-pill', title: 'Enter' });
actionPillBtn.hidden = true;
editorWrap.insertBefore?.(mirrorEl, textarea);
editorWrap.appendChild(popupEl);
if (toolbarEl) {
const modeBtn = toolbarEl.querySelector?.('[data-testid="fmt-preview-toggle"]');
if (modeBtn && toolbarEl.insertBefore) {
toolbarEl.insertBefore(tabPillBtn, modeBtn);
toolbarEl.insertBefore(actionPillBtn, modeBtn);
} else {
toolbarEl.appendChild(tabPillBtn);
toolbarEl.appendChild(actionPillBtn);
}
}
let triggerStart = -1;
let triggerQuery = '';
let matches = [];
let activeIdx = 0;
let activeInlinePred = null;
let activeActionPred = null;
let dismissedLineKey = '';
const buildCtx = () => ({
storeRef, syncRef,
u: typeof getU === 'function' ? getU() : undefined,
isZh,
noteId: String((typeof noteId === 'function' ? noteId() : noteId) || ''),
subjectId: String(typeof getSubjectId === 'function' ? getSubjectId() : ''),
getNoteBody: () => String(textarea.value || ''),
getNoteTitle: () => String(typeof getNoteTitle === 'function' ? getNoteTitle() : '')
});
const hidePopup = () => {
triggerStart = -1; triggerQuery = ''; matches = []; activeIdx = 0;
popupEl.hidden = true; clear(popupEl);
};
const clearGhost = () => {
activeInlinePred = null; activeActionPred = null;
mirrorPre.textContent = ''; ghostEl.textContent = ''; mirrorEl.scrollTop = textarea.scrollTop || 0;
tabPillBtn.hidden = true; tabPillBtn.textContent = '';
actionPillBtn.hidden = true; actionPillBtn.textContent = '';
};
const emitInput = () => {
try { textarea.dispatchEvent(new Event('input', { bubbles: true })); } catch (_) {
try { textarea.dispatchEvent({ type: 'input', target: textarea }); } catch (__) {}
}
};
const setCaret = (pos) => {
if (typeof textarea.setSelectionRange === 'function') {
try { textarea.setSelectionRange(pos, pos); } catch (_) {}
return;
}
try { textarea.selectionStart = pos; textarea.selectionEnd = pos; } catch (_) {}
};
const insertAtSelection = (startIdx, endIdx, inserted) => {
const val = String(textarea.value || '');
textarea.value = val.slice(0, startIdx) + inserted + val.slice(endIdx);
setCaret(startIdx + inserted.length);
textarea.focus?.();
emitInput();
};
const commitCandidate = (idx) => {
const item = matches[idx];
if (!item || triggerStart < 0) return false;
const caret = typeof textarea.selectionStart === 'number' ? textarea.selectionStart : String(textarea.value || '').length;
const inserted = item.insertText || (item.id === 'tool:calculator' ? '@calculator: ' : `@[${item.badge}: ${item.title}] `);
const startIdx = triggerStart;
hidePopup();
insertAtSelection(startIdx, caret, inserted);
return true;
};
const commitInlinePrediction = () => {
if (!activeInlinePred) return false;
const caret = typeof textarea.selectionStart === 'number' ? textarea.selectionStart : String(textarea.value || '').length;
const text = activeInlinePred.ghostText;
dismissedLineKey = ''; clearGhost();
insertAtSelection(caret, caret, text);
return true;
};
const commitActionPrediction = () => {
if (!activeActionPred) return false;
const caret = typeof textarea.selectionStart === 'number' ? textarea.selectionStart : String(textarea.value || '').length;
const fullBeforeVal = String(textarea.value || '');
const res = executeAtCommand(fullBeforeVal.slice(0, caret), buildCtx());
if (!res?.ok) return false;
const origCmd = fullBeforeVal.slice(res.replaceStart, res.replaceEnd);
dismissedLineKey = ''; clearGhost();
insertAtSelection(res.replaceStart, res.replaceEnd, res.replacement);
syncRef?.now?.();
showToast?.(res.toastMsg, 'ok', {
label: isZh?.() ? '撤销' : 'Undo',
onClick: () => {
res.undo?.();
const revertFn = (cur) => computeActionUndoPatch(cur, res.replacement, res.replaceStart, origCmd);
if (textarea.isConnected !== false) {
const patch = revertFn(String(textarea.value || ''));
if (patch) { textarea.value = patch.next; setCaret(patch.caretPos); emitInput(); }
} else if (typeof opts.onApplyText === 'function') {
opts.onApplyText(revertFn);
}
}
});
return true;
};
tabPillBtn.addEventListener('pointerdown', (e) => e.preventDefault?.());
tabPillBtn.addEventListener('click', () => commitInlinePrediction());
actionPillBtn.addEventListener('pointerdown', (e) => e.preventDefault?.());
actionPillBtn.addEventListener('click', () => commitActionPrediction());
const renderPopup = () => renderAtCandidatesList(popupEl, { el, clear, isZh, matches, activeIdx, triggerQuery, onCommit: commitCandidate });
const syncMirrorMetrics = () => {
try {
const cs = globalThis.getComputedStyle?.(textarea);
if (cs) {
mirrorEl.style.fontFamily = cs.fontFamily;
mirrorEl.style.fontSize = cs.fontSize;
mirrorEl.style.lineHeight = cs.lineHeight;
mirrorEl.style.padding = `${cs.paddingTop} ${cs.paddingRight} ${cs.paddingBottom} ${cs.paddingLeft}`;
}
} catch (_) {}
mirrorEl.scrollTop = textarea.scrollTop || 0;
};
const update = () => {
if (textarea.hidden) { hidePopup(); clearGhost(); return; }
const val = String(textarea.value || '');
const start = typeof textarea.selectionStart === 'number' ? textarea.selectionStart : val.length;
const end = typeof textarea.selectionEnd === 'number' ? textarea.selectionEnd : start;
if (start !== end) { hidePopup(); clearGhost(); return; }
const before = val.slice(0, start);
const scopedTrig = before.match(/(?:^|[\s([{"'])(@(note|hw|task|subject|exam|book|reading|mistake|card)\s+([^@\n:]*))$/i);
const simpleTrig = !scopedTrig ? before.match(/(?:^|[\s([{"'])(@([^\s@:]*))$/) : null;
if (scopedTrig || simpleTrig) {
clearGhost();
triggerQuery = scopedTrig ? `${scopedTrig[2]} ${scopedTrig[3]}` : simpleTrig[2];
triggerStart = before.length - (scopedTrig ? scopedTrig[1].length : simpleTrig[1].length);
matches = filterAtCandidates(triggerQuery, storeRef, isZh);
activeIdx = Math.min(activeIdx, Math.max(0, matches.length - 1));
renderPopup();
return;
}
hidePopup();
const pred = extractAtPrediction(before, buildCtx());
if (!pred || pred.lineKey === dismissedLineKey) {
clearGhost();
if (!pred) dismissedLineKey = '';
return;
}
clearGhost();
if (pred.kind === 'inline') {
activeInlinePred = pred;
syncMirrorMetrics();
mirrorPre.textContent = before;
ghostEl.textContent = pred.ghostText;
tabPillBtn.textContent = pred.pillLabel || `Tab → ${pred.ghostText}`;
tabPillBtn.hidden = false;
} else {
activeActionPred = pred;
actionPillBtn.textContent = pred.pillLabel;
actionPillBtn.hidden = false;
}
};
const sig = ac ? { signal: ac.signal } : undefined;
textarea.addEventListener('input', update, sig);
textarea.addEventListener('click', update, sig);
textarea.addEventListener('keyup', (e) => {
if (!['ArrowUp', 'ArrowDown', 'Enter', 'Tab', 'Escape'].includes(e.key)) update();
}, sig);
textarea.addEventListener('scroll', () => { mirrorEl.scrollTop = textarea.scrollTop || 0; }, sig);
textarea.addEventListener('blur', () => { setTimeout(() => { hidePopup(); clearGhost(); }, 120); }, sig);
textarea.addEventListener('keydown', (e) => handleAtTextareaKeydown(e, {
isPopupOpen: () => !popupEl.hidden,
getMatchCount: () => matches.length,
stepActive: (delta) => { activeIdx = (activeIdx + delta + matches.length) % matches.length; renderPopup(); },
commitActive: () => commitCandidate(activeIdx),
hidePopup,
hasInlinePred: () => Boolean(activeInlinePred),
commitInline: commitInlinePrediction,
dismissInline: () => { dismissedLineKey = activeInlinePred.lineKey; clearGhost(); },
hasActionPred: () => Boolean(activeActionPred),
commitAction: commitActionPrediction,
dismissAction: () => { dismissedLineKey = activeActionPred.lineKey; clearGhost(); }
}), { capture: true, ...(ac ? { signal: ac.signal } : {}) });
return { update, hide: () => { hidePopup(); clearGhost(); }, isPopupOpen: () => !popupEl.hidden };
}
Object.defineProperty(__exp, "filterAtCandidates", { enumerable: true, get: () => filterAtCandidates });
Object.defineProperty(__exp, "extractCalcPrediction", { enumerable: true, get: () => extractCalcPrediction });
Object.defineProperty(__exp, "attachNoteAtAssistant", { enumerable: true, get: () => attachNoteAtAssistant });
});
__def("core/subject-meta.js", function(__req, __exp) {
function resolveSubjectMeta(store, sid) {
if (!sid || !store) return null;
const raw = String(sid);
if (raw.startsWith('ps_')) {
const pid = raw.slice(3);
const sub = store.subjectById?.(pid);
if (sub) return { id: raw, name: store.subjectName(pid), color: store.subjectColor?.(pid) || '#64748b' };
}
const fSub = store.get?.('folio_subject', raw);
if (fSub && !fSub._del) return { id: fSub.id, name: fSub.name, color: fSub.color || '#64748b' };
const direct = store.subjectById?.(raw);
if (direct) return { id: `ps_${direct.id}`, name: store.subjectName(direct.id), color: store.subjectColor?.(direct.id) || '#64748b' };
return null;
}
Object.defineProperty(__exp, "resolveSubjectMeta", { enumerable: true, get: () => resolveSubjectMeta });
});
__def("notes-desk/official-note-editor.js", function(__req, __exp) {
const { createFormattingToolbar } = __req("notes-desk/markdown-dom.js");
const { attachNoteAtAssistant } = __req("notes-desk/note-at-menu.js");
const { nt } = __req("notes-desk/notes-i18n.js");
const { syncExtractedCardsToStore } = __req("fsrs/note-extractor.ts");
const { resolveSubjectMeta } = __req("core/subject-meta.js");
function broadcastNotesEvent(payload) {
try {
if (typeof globalThis.BroadcastChannel === 'function') {
const ch = new globalThis.BroadcastChannel('landscape_notes_bus');
ch.postMessage(payload);
ch.close?.();
}
} catch (_) {}
}
function upsertOfficialFolioNote(storeRef, syncRef, fields) {
const { existing, title, body, subjectId = '', tags = [], starred = false, now = Date.now() } = fields;
let savedRecord;
if (existing && !existing._del) {
savedRecord = {
...existing,
title,
body,
subjectId,
tags,
starred,
updated: now
};
storeRef?.put?.('folio_note', savedRecord);
} else {
const savedId = `fn_${now.toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
savedRecord = {
id: savedId,
title,
body,
subjectId,
tags,
starred,
created: now,
updated: now
};
storeRef?.add?.('folio_note', savedRecord);
}
storeRef?.flush?.();
syncRef?.now?.();
broadcastNotesEvent({ type: 'note-updated', noteId: savedRecord.id });
return savedRecord;
}
function setTauriWindowDirty(dirty) {
try {
const inv = globalThis.__TAURI_INTERNALS__?.invoke;
if (typeof inv === 'function') {
inv('set_window_dirty', { dirty: Boolean(dirty || globalThis.__V10_VILLAGE_NOTE_DIRTY__) }).catch(() => {});
}
} catch (_) {}
}
function forceCloseTauriWindow() {
try {
const inv = globalThis.__TAURI_INTERNALS__?.invoke;
if (typeof inv === 'function') {
inv('force_close_window', {}).catch(() => {});
return;
}
} catch (_) {}
try { globalThis.close?.(); } catch (_) {}
setTimeout(() => {
try {
if (!globalThis.closed && globalThis.location) {
globalThis.location.replace(`${globalThis.location.pathname}#notes`);
}
} catch (_) {}
}, 80);
}
function openNoteUnsavedGuardModal(runtime, onSaveChoice, onDiscardChoice) {
const { el, t, isZh, openDialog } = runtime;
if (typeof openDialog === 'function') {
openDialog({
title: nt('note_unsaved_title', isZh?.()),
body: el('div', { 'data-testid': 'note-unsaved-guard' },
el('p', { text: nt('note_unsaved_msg', isZh?.()) })
),
size: 'sm',
actions: [
{ label: t?.('cancel') || 'Cancel', kind: 'ghost', onClick: () => true },
{ label: nt('note_dont_save', isZh?.()), kind: 'danger', onClick: () => { onDiscardChoice?.(); return true; } },
{ label: t?.('save') || 'Save', kind: 'primary', submit: true, onClick: () => onSaveChoice?.() !== false }
]
});
const doc = globalThis.document;
let p = doc?.querySelector?.('[data-testid="note-unsaved-guard"]')?.parentNode;
while (p && !p.classList?.contains('dlg')) p = p.parentNode;
const foot = Array.from(p?.children || []).find((ch) => ch.classList?.contains('dlg__foot'));
if (foot) {
const btns = Array.from(foot.children || []);
if (btns[0]) btns[0].setAttribute('data-testid', 'note-guard-cancel');
if (btns[1]) btns[1].setAttribute('data-testid', 'note-guard-discard');
if (btns[2]) btns[2].setAttribute('data-testid', 'note-guard-save');
}
return;
}
const host = globalThis.document?.getElementById?.('modalRoot') || globalThis.document?.body;
if (!host) { onDiscardChoice?.(); return; }
const wrap = el('div', { className: 'modal-backdrop', 'data-testid': 'note-unsaved-guard' },
el('div', { className: 'dlg dlg--sm' },
el('div', { className: 'dlg__head' }, el('h3', { className: 'dlg__title', text: nt('note_unsaved_title', isZh?.()) })),
el('div', { className: 'dlg__body' }, el('p', { text: nt('note_unsaved_msg', isZh?.()) })),
el('div', { className: 'dlg__foot' },
el('button', { type: 'button', className: 'btn btn--sm btn--ghost', 'data-testid': 'note-guard-cancel', text: t?.('cancel') || 'Cancel', onClick: () => wrap.remove?.() }),
el('button', { type: 'button', className: 'btn btn--sm btn--danger', 'data-testid': 'note-guard-discard', text: nt('note_dont_save', isZh?.()), onClick: () => { wrap.remove?.(); onDiscardChoice?.(); } }),
el('button', { type: 'button', className: 'btn btn--sm btn--primary', 'data-testid': 'note-guard-save', text: t?.('save') || 'Save', onClick: () => { wrap.remove?.(); onSaveChoice?.(); } })
)
)
);
host.appendChild(wrap);
}
function buildLinkedInstantConflictBanner(el, isZh, conflict, onLoad) {
if (!conflict) return null;
const conflictBox = el('div', { className: 'note-conflict row row--between row--wrap', 'data-testid': 'note-conflict-banner' },
el('span', { className: 'cmdk__meta', text: nt('note_conflict_msg', isZh?.()) }),
el('div', { className: 'row' },
el('button', {
type: 'button',
className: 'btn btn--xs btn--primary',
'data-testid': 'note-conflict-load',
text: nt('note_load_instant', isZh?.()),
onClick: () => {
onLoad(conflict);
conflictBox.remove?.();
}
}),
el('button', {
type: 'button',
className: 'btn btn--xs btn--ghost',
'data-testid': 'note-conflict-keep',
text: nt('note_keep_official', isZh?.()),
onClick: () => conflictBox.remove?.()
})
)
);
return conflictBox;
}
function openDetachedNoteWindow(runtime, noteId, title, fallbackOpen) {
const { storeRef, showToast, isZh } = runtime;
if (!noteId) return false;
storeRef?.flush?.();
const cleanTitle = String(title || storeRef?.get?.('folio_note', noteId)?.title || 'Note').slice(0, 80);
const inv = globalThis.__TAURI_INTERNALS__?.invoke;
if (typeof inv === 'function') {
Promise.resolve(storeRef?.flushDriverNow?.()).finally(() => {
inv('open_note_window', { noteId: String(noteId), title: cleanTitle }).catch(() => {
fallbackOpen({ noteId });
});
});
return true;
}
try { Promise.resolve(storeRef?.flushDriverNow?.()).catch(() => {}); } catch (_) {}
const url = `?window=note&noteId=${encodeURIComponent(String(noteId))}`;
try {
const popup = globalThis.open?.(url, `landscape_note_${String(noteId)}`, 'width=960,height=740,resizable=yes,scrollbars=yes');
if (popup) return true;
} catch (_) {}
showToast?.(nt('note_popup_blocked', isZh?.()), 'warn');
fallbackOpen({ noteId });
return false;
}
function bindNoteBusListener(runtime) {
const { storeRef, syncRef, refresh } = runtime;
try {
if (typeof globalThis.BroadcastChannel !== 'function') return null;
const bus = new globalThis.BroadcastChannel('landscape_notes_bus');
bus.addEventListener('message', (ev) => {
if (ev?.data?.type !== 'note-updated' || !storeRef?._mergeOtherTab) return;
try {
const raw = globalThis.localStorage?.getItem?.(storeRef?.STORAGE_KEY || 'landscape.data.v1');
if (!raw) return;
storeRef._mergeOtherTab(raw);
if (globalThis.document?.documentElement?.getAttribute?.('data-window-mode') !== 'note') {
syncRef?.now?.();
}
refresh?.();
} catch (_) {}
});
return bus;
} catch (_) {
return null;
}
}
function mountOfficialNoteSession(runtime, instantMgr, opts, helpers) {
const { el, clear, createPixelIcon, t, isZh, showToast, storeRef, syncRef } = runtime;
const { clearActiveSession, openNoteWindow } = helpers;
const existing = opts.existing || (opts.noteId ? storeRef?.get?.('folio_note', opts.noteId) : null);
if (opts.noteId && (!existing || existing._del) && !opts.allowEmpty) {
instantMgr?.setOfficialEditorState?.(false, null);
return null;
}
const rootHost = globalThis.document?.getElementById?.('modalRoot') || globalThis.document?.body;
if (!rootHost) return null;
const isNew = !existing;
const note = existing || { title: '', body: '', subjectId: opts.defaultSubjectId || '', tags: [], starred: false };
const standalone = Boolean(opts.standalone);
const activeNoteId = existing?.id || opts.noteId || null;
instantMgr?.setOfficialEditorState?.(true, activeNoteId);
const ac = new AbortController();
const wrap = el('div', {
className: `note-desk${standalone ? ' note-desk--standalone' : ''}`,
'data-testid': 'official-note-desk',
role: 'dialog',
'aria-modal': 'true',
'aria-label': note.title || t?.('nav_notes') || 'Notes'
});
const titleInp = el('input', { type: 'text', className: 'input note-desk__title', 'data-testid': 'note-desk-title', placeholder: t?.('title_label') || 'Title' });
titleInp.value = note.title || '';
let starred = Boolean(note.starred);
const starBtn = el('button', {
type: 'button',
className: `btn btn--xs ${starred ? 'btn--primary' : 'btn--ghost'}`,
'data-testid': 'note-desk-star',
'aria-pressed': String(starred),
text: `★ ${nt('notes_starred', isZh?.())}`
});
const subjSel = el('select', { className: 'select', 'data-testid': 'note-desk-subject' },
el('option', { value: '', text: t?.('unfiled') || 'General' }),
...(storeRef?.activeSubjects?.() || []).map((s) => el('option', { value: `ps_${s.id}`, text: storeRef.subjectName(s.id) }))
);
if (note.subjectId && !Array.from(subjSel.options || []).some((o) => o.value === note.subjectId)) {
const meta = resolveSubjectMeta(storeRef, note.subjectId);
if (meta) subjSel.appendChild(el('option', { value: meta.id, text: meta.name }));
}
subjSel.value = note.subjectId || '';
const tagsInp = el('input', { type: 'text', className: 'input', 'data-testid': 'note-desk-tags', placeholder: nt('note_tags_ph', isZh?.()) });
tagsInp.value = Array.isArray(note.tags) ? note.tags.join(', ') : '';
const bodyArea = el('textarea', {
className: 'textarea note-desk__editor',
'data-testid': 'note-desk-body',
placeholder: isZh?.() ? '写下笔记内容…' : 'Write your note here…'
});
bodyArea.value = note.body || '';
const previewEl = el('div', { className: 'note-md note-desk__preview', 'data-testid': 'note-desk-preview' });
previewEl.hidden = true;
const charsEl = el('span', { className: 'cmdk__meta mono', 'data-testid': 'note-desk-chars' });
const statusBadge = el('span', { className: 'chip', 'data-testid': 'note-desk-dirty', text: nt('note_saved_badge', isZh?.()) });
const takeSnapshot = () => JSON.stringify({
title: titleInp.value.trim(),
body: bodyArea.value,
subjectId: subjSel.value || '',
tags: tagsInp.value.split(',').map((x) => x.trim()).filter(Boolean),
starred
});
let cleanSnap = takeSnapshot();
let currentExisting = existing;
const isDirty = () => takeSnapshot() !== cleanSnap;
const updateStatus = () => {
const len = bodyArea.value.replace(/\s+/g, '').length;
charsEl.textContent = isZh?.() ? `${len} 字符` : `${len} chars`;
const dirtyNow = isDirty();
statusBadge.textContent = dirtyNow ? nt('note_dirty', isZh?.()) : nt('note_saved_badge', isZh?.());
statusBadge.classList.toggle('chip--danger', dirtyNow);
setTauriWindowDirty(dirtyNow);
};
starBtn.addEventListener('click', () => {
starred = !starred;
starBtn.className = `btn btn--xs ${starred ? 'btn--primary' : 'btn--ghost'}`;
starBtn.setAttribute('aria-pressed', String(starred));
updateStatus();
});
titleInp.addEventListener('input', updateStatus);
subjSel.addEventListener('change', updateStatus);
tagsInp.addEventListener('input', updateStatus);
bodyArea.addEventListener('input', updateStatus);
const editorWrap = el('div', { className: 'note-editor-wrap note-desk__editor-wrap' }, bodyArea);
let atAssistant = null;
const toolbar = createFormattingToolbar({
el, clear, isZh, storeRef, textarea: bodyArea, previewEl,
onTogglePreview: (pv) => {
editorWrap.hidden = Boolean(pv);
if (pv) atAssistant?.hide?.();
}
});
atAssistant = attachNoteAtAssistant({
textarea: bodyArea, editorWrap, toolbarEl: toolbar.el, storeRef, syncRef,
getU: runtime.getU, showToast,
noteId: () => currentExisting?.id || activeNoteId,
getSubjectId: () => subjSel.value || '',
getNoteTitle: () => titleInp.value.trim(),
el, clear, isZh, ac
});
const conflictBox = buildLinkedInstantConflictBanner(el, isZh, instantMgr?.checkLinkedConflict?.(activeNoteId, note), (conflict) => {
bodyArea.value = conflict.body;
if (conflict.title && !titleInp.value.trim()) titleInp.value = conflict.title;
updateStatus();
});
let popoutBtn = null;
let delBtn = null;
const doSave = () => {
const cleanTitle = titleInp.value.trim();
const rawBody = bodyArea.value;
if (!cleanTitle && !rawBody.trim()) {
showToast?.(t?.('task_title_req') || 'Please enter a title.', 'warn');
titleInp.focus?.();
return false;
}
const tags = tagsInp.value.split(',').map((x) => x.trim()).filter(Boolean).slice(0, 20);
const resolvedTitle = cleanTitle || rawBody.trim().split('\n')[0].slice(0, 60) || 'Untitled';
currentExisting = upsertOfficialFolioNote(storeRef, syncRef, {
existing: currentExisting,
title: resolvedTitle,
body: rawBody,
subjectId: subjSel.value || '',
tags,
starred
});
titleInp.value = resolvedTitle;
if (popoutBtn) popoutBtn.hidden = false;
if (delBtn) delBtn.hidden = false;
cleanSnap = takeSnapshot();
updateStatus();
showToast?.(t?.('toast_saved') || 'Saved', 'ok');
opts.onSaved?.(currentExisting);
return true;
};
const destroySession = (keepInstantRestore = true) => {
ac.abort();
setTauriWindowDirty(false);
if (wrap.parentNode) wrap.parentNode.removeChild(wrap);
clearActiveSession();
if (keepInstantRestore) instantMgr?.setOfficialEditorState?.(false, null);
opts.onClosed?.();
if (standalone) forceCloseTauriWindow();
};
const requestClose = () => {
if (!isDirty()) { destroySession(true); return; }
openNoteUnsavedGuardModal(
runtime,
() => { if (doSave()) destroySession(true); return true; },
() => destroySession(true)
);
};
const closeBtn = el('button', {
type: 'button',
className: 'btn btn--xs btn--soft',
'data-testid': 'note-desk-close',
text: standalone ? (t?.('close') || 'Close') : `← ${t?.('nav_notes') || 'Notes'}`,
onClick: requestClose
});
popoutBtn = !standalone ? el('button', {
type: 'button',
className: 'btn btn--xs btn--soft',
'data-testid': 'note-desk-popout',
title: isZh?.() ? '在新窗口打开' : 'Open in New Window',
onClick: () => {
if (!currentExisting && !titleInp.value.trim() && !bodyArea.value.trim()) {
titleInp.value = isZh?.() ? '未命名笔记' : 'Untitled Note';
}
if ((!currentExisting || isDirty()) && !doSave()) return;
const nid = currentExisting?.id || activeNoteId;
if (nid && openNoteWindow(nid, titleInp.value.trim() || note.title)) destroySession(true);
}
}, createPixelIcon ? createPixelIcon('popout', 12) : null, el('span', { text: isZh?.() ? '新窗口' : 'New Window' })) : null;
delBtn = el('button', {
type: 'button',
className: 'btn btn--xs btn--danger',
'data-testid': 'note-desk-delete',
hidden: !currentExisting,
text: t?.('delete') || 'Delete',
onClick: () => {
if (!currentExisting) return;
storeRef?.remove?.('folio_note', currentExisting.id);
storeRef?.flush?.();
syncRef?.now?.();
broadcastNotesEvent({ type: 'note-updated', noteId: currentExisting.id });
showToast?.(t?.('toast_deleted') || 'Left to be forgotten.', 'ok');
opts.onSaved?.(null);
destroySession(true);
}
});
const saveBtn = el('button', { type: 'button', className: 'btn btn--xs btn--primary', 'data-testid': 'note-desk-save', text: t?.('save') || 'Save', onClick: () => { doSave(); } });
const syncCardsBtn = el('button', {
type: 'button',
className: 'btn btn--xs btn--soft',
'data-testid': 'note-extract-cards-btn',
text: isZh?.() ? '提取闪卡' : 'Sync Flashcards',
onClick: () => {
if (!currentExisting && !doSave()) return;
const nid = currentExisting?.id || activeNoteId;
const todayKey = runtime.getU?.()?.today?.() || new Date().toISOString().slice(0, 10);
const res = syncExtractedCardsToStore(storeRef, [{ id: nid, title: titleInp.value.trim(), body: bodyArea.value, subjectId: subjSel.value || '' }], todayKey);
storeRef?.flush?.();
syncRef?.now?.();
const msg = isZh?.()
? `闪卡同步：新增 ${res.created}，更新 ${res.updated}`
: `Synced flashcards: ${res.created} added, ${res.updated} updated`;
showToast?.(msg, res.total > 0 ? 'ok' : 'info');
}
});
wrap.appendChild(el('div', { className: 'note-desk__top mac-titlebar is-front' },
closeBtn,
el('div', { className: 'mac-titlebar__capsule note-desk__title-cap' }, titleInp),
el('div', { className: 'note-desk__right row' }, starBtn, popoutBtn, saveBtn)
));
wrap.appendChild(el('div', { className: 'note-desk__meta row row--between row--wrap' },
el('div', { className: 'row row--wrap note-desk__meta-fields' },
el('label', { className: 'row' }, el('span', { className: 'field__label', text: t?.('subject_label') || 'Subject' }), subjSel),
el('label', { className: 'row' }, el('span', { className: 'field__label', text: t?.('omni_tags_label') || 'Tags' }), tagsInp)
),
el('div', { className: 'row row--wrap', style: { gap: '6px' } }, syncCardsBtn, delBtn, statusBadge, charsEl)
));
wrap.appendChild(el('div', { className: 'note-desk__main stack' }, conflictBox, toolbar.el, editorWrap, previewEl));
rootHost.appendChild(wrap);
updateStatus();
globalThis.addEventListener?.('keydown', (e) => {
if (e.defaultPrevented || atAssistant?.isPopupOpen?.() || e.target?.closest?.('.instant-pad')) return;
if ((e.metaKey || e.ctrlKey) && String(e.key || '').toLowerCase() === 's') {
e.preventDefault();
doSave();
} else if (e.key === 'Escape') {
if (globalThis.document?.querySelector?.('[data-testid="note-unsaved-guard"], .dlg, .cmdk')) return;
e.preventDefault();
requestClose();
}
}, { signal: ac.signal });
setTimeout(() => { try { (isNew ? titleInp : bodyArea).focus?.(); } catch (_) {} }, 10);
return { el: wrap, noteId: activeNoteId, isDirty, save: doSave, requestClose, destroy: destroySession };
}
function createOfficialNoteController(runtime = {}, instantMgr = null) {
let activeSession = null;
let bus = bindNoteBusListener(runtime);
const hasDirtyOfficialNote = () => Boolean(activeSession && activeSession.isDirty());
const requestCloseDirtyGuard = (onProceed) => {
if (!activeSession || !activeSession.isDirty()) { onProceed?.(); return; }
openNoteUnsavedGuardModal(
runtime,
() => {
if (!activeSession?.save()) return true;
activeSession?.destroy(true);
onProceed?.();
return true;
},
() => {
activeSession?.destroy(true);
onProceed?.();
}
);
};
const openNoteWindow = (noteId, title = '') =>
openDetachedNoteWindow(runtime, noteId, title, (o) => openOfficialEditor(o));
function openOfficialEditor(opts = {}) {
if (activeSession) {
if (activeSession.isDirty()) {
requestCloseDirtyGuard(() => openOfficialEditor(opts));
return activeSession;
}
activeSession.destroy(false);
}
activeSession = mountOfficialNoteSession(runtime, instantMgr, opts, {
clearActiveSession: () => { activeSession = null; },
openNoteWindow
});
return activeSession;
}
function destroy() {
try { activeSession?.destroy?.(false); } catch (_) {}
activeSession = null;
try { bus?.close?.(); } catch (_) {}
bus = null;
}
return {
openOfficialEditor,
openNoteWindow,
hasDirtyOfficialNote,
requestCloseDirtyGuard,
destroy,
getActiveSession: () => activeSession
};
}
Object.defineProperty(__exp, "broadcastNotesEvent", { enumerable: true, get: () => broadcastNotesEvent });
Object.defineProperty(__exp, "upsertOfficialFolioNote", { enumerable: true, get: () => upsertOfficialFolioNote });
Object.defineProperty(__exp, "createOfficialNoteController", { enumerable: true, get: () => createOfficialNoteController });
});
__def("notes-desk/instant-notes.js", function(__req, __exp) {
const { createFormattingToolbar } = __req("notes-desk/markdown-dom.js");
const { attachNoteAtAssistant } = __req("notes-desk/note-at-menu.js");
const { nt } = __req("notes-desk/notes-i18n.js");
const { getChunk } = __req("core/chunks.js");
const { upsertOfficialFolioNote } = __req("notes-desk/official-note-editor.js");
const LS_INSTANT_NOTES = 'sp.v10.instant_notes.v1';
const MAX_INSTANT_NOTES = 5;
function clampNum(v, minV, maxV) {
return Math.max(minV, Math.min(maxV, v));
}
function viewportBounds() {
return {
vw: Number(globalThis.innerWidth) || 1024,
vh: Number(globalThis.innerHeight) || 768
};
}
function clampInstantPadRect(rec) {
const { vw, vh } = viewportBounds();
const minW = Math.min(300, Math.max(240, vw - 16));
const maxW = Math.min(640, vw - 16);
const minH = Math.min(240, Math.max(200, vh - 32));
const maxH = Math.min(560, vh - 32);
rec.w = clampNum(Number(rec.w) || 380, minW, Math.max(minW, maxW));
rec.h = clampNum(Number(rec.h) || 320, minH, Math.max(minH, maxH));
rec.x = clampNum(Number(rec.x) || 24, 8, Math.max(8, vw - rec.w - 8));
rec.y = clampNum(Number(rec.y) || 72, 8, Math.max(8, vh - 60));
}
function parseInstantStorageRecords(raw) {
if (!raw) return [];
const parsed = JSON.parse(raw);
if (!Array.isArray(parsed)) return [];
return parsed.filter((item) => item && typeof item === 'object' && typeof item.id === 'string');
}
function bindInstantPadPointerSession(handleEl, ac, { ignoreTarget, stopProp, onStart, onMove, onEnd }) {
handleEl.addEventListener('pointerdown', (e) => {
if (e.button && e.button !== 0) return;
if (ignoreTarget?.(e.target)) return;
e.preventDefault?.();
if (stopProp) e.stopPropagation?.();
const origin = onStart(Number(e.clientX) || 0, Number(e.clientY) || 0);
const doc = globalThis.document;
doc?.body?.classList?.add('is-dragging-instant-note');
const sessionAc = new AbortController();
const cleanup = () => {
sessionAc.abort();
ac.signal.removeEventListener('abort', cleanup);
doc?.body?.classList?.remove('is-dragging-instant-note');
};
const handleEnd = () => {
cleanup();
onEnd();
};
ac.signal.addEventListener('abort', cleanup, { once: true });
doc?.addEventListener('pointermove', (ev) => {
onMove((Number(ev.clientX) || 0) - origin.startX, (Number(ev.clientY) || 0) - origin.startY, origin, viewportBounds());
}, { signal: sessionAc.signal });
doc?.addEventListener('pointerup', handleEnd, { signal: sessionAc.signal });
doc?.addEventListener('pointercancel', handleEnd, { signal: sessionAc.signal });
}, { signal: ac.signal });
}
function renderInstantHistoryDrawer(deps, rec, drawerEl, onDone) {
const { el, clear, t, isZh, getRecords, openCount, bringToFront, markDirty, flushAll, deleteFromHistory, renderAll } = deps;
clear(drawerEl);
let q = '';
const qInp = el('input', { type: 'search', className: 'input', placeholder: t?.('notes_search_ph') || 'Search…' });
const listEl = el('div', { className: 'instant-history__list' });
const drawRows = () => {
clear(listEl);
const ql = q.trim().toLowerCase();
const sorted = getRecords()
.slice()
.sort((a, b) => (b.updated || 0) - (a.updated || 0))
.filter((item) => !ql || `${item.title || ''} ${item.body || ''}`.toLowerCase().includes(ql));
if (!sorted.length) {
listEl.appendChild(el('div', { className: 'cmdk__meta', text: nt('instant_history_empty', isZh?.()) }));
return;
}
for (const item of sorted) {
const snippet = String(item.body || '').replace(/\s+/g, ' ').trim().slice(0, 64)
|| (isZh?.() ? '(空白)' : '(empty)');
const stampTxt = item.updated ? new Date(item.updated).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';
listEl.appendChild(el('div', { className: 'instant-history__row', 'data-testid': `instant-hist-item-${item.id}` },
el('div', { className: 'instant-history__meta' },
el('strong', { text: item.title || (isZh?.() ? '无题随手记' : 'Untitled Instant Note') }),
el('span', { className: 'cmdk__meta', text: `${stampTxt} · ${snippet}` })
),
el('div', { className: 'row' },
el('button', {
type: 'button',
className: 'btn btn--xs btn--soft',
text: isZh?.() ? '打开' : 'Open',
onClick: () => {
if (!item.open) {
if (openCount() >= MAX_INSTANT_NOTES && rec) {
rec.open = false;
rec.updated = Date.now();
markDirty(rec.id);
}
item.open = true;
item.updated = Date.now();
clampInstantPadRect(item);
bringToFront(item);
markDirty(item.id);
flushAll();
} else {
bringToFront(item);
}
onDone?.();
renderAll();
}
}),
el('button', {
type: 'button',
className: 'btn btn--xs btn--danger',
'aria-label': t?.('delete') || 'Delete',
text: '×',
onClick: () => deleteFromHistory(item.id)
})
)
));
}
};
qInp.addEventListener('input', () => { q = qInp.value; drawRows(); });
drawerEl.appendChild(qInp);
drawerEl.appendChild(listEl);
drawRows();
}
function buildInstantPadElement(deps, rec) {
const { el, clear, createPixelIcon, t, isZh, showToast, storeRef, syncRef, getU, ac, getTopZ, bringToFront, markDirty, scheduleFlush, flushAll, promoteToOfficial, closePad, renderAll, drawerDeps } = deps;
clampInstantPadRect(rec);
let histOpen = false;
const pad = el('section', {
className: 'instant-pad card',
'data-testid': 'instant-note-pad',
'data-instant-id': rec.id,
role: 'region',
'aria-label': t?.('instant_btn_tip') || nt('instant_btn_tip', isZh?.())
});
pad.style.width = `${rec.w}px`;
pad.style.height = `${rec.h}px`;
pad.style.transform = `translate3d(${Math.round(rec.x)}px, ${Math.round(rec.y)}px, 0)`;
pad.style.zIndex = String(rec.z || getTopZ());
pad.addEventListener('pointerdown', () => bringToFront(rec));
const titleInp = el('input', { type: 'text', className: 'input instant-pad__title', 'data-testid': 'instant-note-title', placeholder: nt('instant_title_ph', isZh?.()) });
titleInp.value = rec.title || '';
titleInp.addEventListener('input', () => {
rec.title = titleInp.value;
rec.updated = Date.now();
markDirty(rec.id);
scheduleFlush();
});
titleInp.addEventListener('blur', () => flushAll());
const drawerEl = el('div', { className: 'instant-history stack', 'data-testid': 'instant-note-history-drawer' });
drawerEl.hidden = true;
const histBtn = el('button', {
type: 'button',
className: 'btn btn--xs btn--ghost',
'data-testid': 'instant-note-history-btn',
text: nt('instant_history', isZh?.()),
onClick: () => {
histOpen = !histOpen;
drawerEl.hidden = !histOpen;
histBtn.classList.toggle('is-active', histOpen);
if (histOpen) renderInstantHistoryDrawer(drawerDeps, rec, drawerEl, () => { histOpen = false; drawerEl.hidden = true; });
}
});
const saveOfficialBtn = el('button', {
type: 'button',
className: 'btn btn--xs btn--primary mac-menubar__preserve',
'data-testid': 'instant-note-promote-btn',
title: nt('instant_save_official', isZh?.()),
text: nt('instant_preserve_short', isZh?.()),
onClick: () => promoteToOfficial(rec.id)
});
const rulerBtn = el('button', {
type: 'button',
className: 'btn btn--xs btn--ghost',
'data-testid': 'instant-note-ruler-toggle',
title: nt('instant_ruler_tip', isZh?.()),
'aria-pressed': String(!rec.hideRuler),
text: 'Aa'
});
const popoutInstantBtn = el('button', {
type: 'button',
className: 'mac-winbox mac-winbox--zoom',
'data-testid': 'instant-note-popout-btn',
title: isZh?.() ? '在新窗口打开' : 'Open in New Window',
'aria-label': isZh?.() ? '在新窗口打开' : 'Open in New Window',
onClick: () => {
const nid = promoteToOfficial(rec.id);
if (!nid) return;
const opener = globalThis.__LANDSCAPE_NOTES_DESK__?.openNoteWindow || getChunk('notes')?.openNoteWindow;
if (opener) opener(nid, titleInp.value.trim() || rec.title);
else globalThis.open?.(`?window=note&noteId=${encodeURIComponent(String(nid))}`, `landscape_note_${String(nid)}`, 'width=960,height=740,resizable=yes,scrollbars=yes');
}
}, createPixelIcon ? createPixelIcon('popout', 10) : null);
const shadeBtn = el('button', {
type: 'button',
className: 'mac-winbox mac-winbox--shade',
'data-testid': 'instant-note-shade-btn',
'aria-pressed': String(Boolean(rec.shaded)),
title: nt('instant_shade_tip', isZh?.()),
'aria-label': nt('instant_shade_tip', isZh?.()),
text: rec.shaded ? '▭' : '⊟'
});
const closeBtn = el('button', {
type: 'button',
className: 'mac-winbox mac-winbox--close',
'data-testid': 'instant-note-close-btn',
title: t?.('close') || 'Close',
'aria-label': t?.('close') || 'Close',
text: '×',
onClick: () => closePad(rec.id)
});
const head = el('div', { className: 'instant-pad__head mac-titlebar', 'data-testid': 'instant-note-drag-handle' },
closeBtn,
el('div', { className: 'mac-titlebar__capsule' }, titleInp),
el('div', { className: 'mac-titlebar__right' }, shadeBtn, popoutInstantBtn)
);
const menuBar = el('div', { className: 'mac-menubar', 'data-testid': 'instant-note-menubar' },
el('div', { className: 'mac-menubar__left' }, histBtn, rulerBtn),
saveOfficialBtn
);
bindInstantPadPointerSession(head, ac, {
ignoreTarget: (target) => Boolean(target && (target.closest?.('button, input') || target === titleInp)),
stopProp: false,
onStart: (startX, startY) => { bringToFront(rec); return { startX, startY, origX: rec.x, origY: rec.y }; },
onMove: (dx, dy, origin, { vw, vh }) => {
rec.x = clampNum(origin.origX + dx, 8, Math.max(8, vw - rec.w - 8));
rec.y = clampNum(origin.origY + dy, 8, Math.max(8, vh - 60));
pad.style.transform = `translate3d(${Math.round(rec.x)}px, ${Math.round(rec.y)}px, 0)`;
},
onEnd: () => { rec.updated = Date.now(); markDirty(rec.id); flushAll(); }
});
const textarea = el('textarea', {
className: 'textarea instant-pad__editor',
'data-testid': 'instant-note-body',
placeholder: isZh?.() ? '随时记录灵感（实时自动保存）…' : 'Jot anything — always auto-saved…'
});
textarea.value = rec.body || '';
const statusLeft = el('span', { className: 'mac-statusbar__txt' });
const statusBar = el('div', { className: 'mac-statusbar', 'data-testid': 'instant-note-statusbar' },
statusLeft,
el('span', { className: 'mac-statusbar__hint', text: nt('instant_at_hint', isZh?.()) })
);
const updateStatusBar = () => {
const charCount = String(textarea.value || '').replace(/\s+/g, '').length;
statusLeft.textContent = `${nt('instant_autosaved', isZh?.())} · ${charCount}c`;
};
updateStatusBar();
textarea.addEventListener('input', () => {
rec.body = textarea.value;
rec.updated = Date.now();
updateStatusBar();
markDirty(rec.id);
scheduleFlush();
});
textarea.addEventListener('blur', () => flushAll());
const previewEl = el('div', { className: 'note-md instant-pad__preview', 'data-testid': 'instant-note-preview' });
previewEl.hidden = true;
const editorWrap = el('div', { className: 'note-editor-wrap instant-pad__editor-wrap' }, textarea);
let atAssistant = null;
const toolbar = createFormattingToolbar({
el, clear, isZh, storeRef, textarea, previewEl,
onTogglePreview: (pv) => {
editorWrap.hidden = Boolean(pv) || Boolean(rec.shaded);
if (pv) atAssistant?.hide?.();
}
});
toolbar.el.hidden = Boolean(rec.hideRuler);
atAssistant = attachNoteAtAssistant({
textarea, editorWrap, toolbarEl: toolbar.el, storeRef, syncRef, getU, showToast,
noteId: () => rec.linkedNoteId || rec.id,
getSubjectId: () => '',
getNoteTitle: () => titleInp.value.trim() || rec.title,
onApplyText: (applyFn) => {
const res = applyFn(String(rec.body || ''));
if (!res) return;
rec.body = res.next;
rec.updated = Date.now();
markDirty(rec.id);
flushAll();
renderAll();
},
el, clear, isZh, ac
});
const resizeGrip = el('div', { className: 'instant-pad__resize', 'aria-hidden': 'true', title: 'Resize' });
bindInstantPadPointerSession(resizeGrip, ac, {
stopProp: true,
onStart: (startX, startY) => { bringToFront(rec); return { startX, startY, origW: rec.w, origH: rec.h }; },
onMove: (dx, dy, origin, { vw, vh }) => {
rec.w = clampNum(origin.origW + dx, 300, Math.min(640, vw - 16));
rec.h = clampNum(origin.origH + dy, 240, Math.min(560, vh - 32));
pad.style.width = `${Math.round(rec.w)}px`;
if (!rec.shaded) pad.style.height = `${Math.round(rec.h)}px`;
},
onEnd: () => { rec.updated = Date.now(); markDirty(rec.id); flushAll(); }
});
const applyShadeState = () => {
const sh = Boolean(rec.shaded);
pad.classList?.toggle?.('is-shaded', sh);
pad.style.height = sh ? 'auto' : `${Math.round(rec.h)}px`;
shadeBtn.setAttribute('aria-pressed', String(sh));
shadeBtn.textContent = sh ? '▭' : '⊟';
menuBar.hidden = sh;
drawerEl.hidden = sh || !histOpen;
toolbar.el.hidden = sh || Boolean(rec.hideRuler);
const pv = toolbar.isPreview();
editorWrap.hidden = sh || pv;
previewEl.hidden = sh || !pv;
statusBar.hidden = sh;
resizeGrip.hidden = sh;
};
const toggleShade = () => {
rec.shaded = !rec.shaded;
applyShadeState();
rec.updated = Date.now();
markDirty(rec.id);
flushAll();
};
shadeBtn.addEventListener('click', toggleShade);
head.addEventListener('dblclick', (e) => {
if (e.target && (e.target.closest?.('button, input') || e.target === titleInp)) return;
toggleShade();
});
rulerBtn.addEventListener('click', () => {
rec.hideRuler = !rec.hideRuler;
rulerBtn.setAttribute('aria-pressed', String(!rec.hideRuler));
toolbar.el.hidden = Boolean(rec.shaded) || Boolean(rec.hideRuler);
rec.updated = Date.now();
markDirty(rec.id);
flushAll();
});
pad.appendChild(head);
pad.appendChild(menuBar);
pad.appendChild(drawerEl);
pad.appendChild(toolbar.el);
pad.appendChild(editorWrap);
pad.appendChild(previewEl);
pad.appendChild(statusBar);
pad.appendChild(resizeGrip);
applyShadeState();
return pad;
}
function createInstantNotesManager(runtime = {}) {
const { el, clear, createPixelIcon, isZh, showToast, storeRef, syncRef, navigate } = runtime;
let records = [];
let topZ = 140;
let parked = false;
let officialOpen = false;
let activeOfficialNoteId = null;
let saveTimer = null;
let needsFlush = false;
let layerEl = null;
let parkedPillEl = null;
const padEls = new Map();
const dirtyIds = new Set();
const deletedIds = new Set();
const ac = new AbortController();
const openList = () => records.filter((r) => Boolean(r.open));
const markDirty = (recId) => {
needsFlush = true;
if (recId) { dirtyIds.add(recId); deletedIds.delete(recId); }
};
function loadStorageSafe() {
try {
return parseInstantStorageRecords(globalThis.localStorage?.getItem?.(LS_INSTANT_NOTES));
} catch (_) {
try { showToast?.(nt('instant_storage_warn', isZh?.()), 'warn'); } catch (__) {}
return [];
}
}
function flushAll() {
if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; }
if (!needsFlush) return true;
const clearFlags = () => { needsFlush = false; dirtyIds.clear(); deletedIds.clear(); };
try {
globalThis.localStorage?.setItem?.(LS_INSTANT_NOTES, JSON.stringify(records));
try { (storeRef || globalThis.Store)?.flushDriverNow?.(); } catch (_) {}
clearFlags();
return true;
} catch (_) {
for (let attempt = 0; attempt < 8; attempt++) {
const closed = records
.filter((r) => !r.open)
.sort((a, b) => {
const aEmpty = !String(a.title || '').trim() && !String(a.body || '').trim();
const bEmpty = !String(b.title || '').trim() && !String(b.body || '').trim();
return aEmpty !== bEmpty ? (aEmpty ? -1 : 1) : ((a.updated || 0) - (b.updated || 0));
});
if (!closed.length) break;
const dropId = closed[0].id;
records = records.filter((r) => r.id !== dropId);
try {
globalThis.localStorage?.setItem?.(LS_INSTANT_NOTES, JSON.stringify(records));
clearFlags();
showToast?.(nt('instant_storage_warn', isZh?.()), 'warn');
return true;
} catch (__) {}
}
return false;
}
}
const scheduleFlush = () => {
if (saveTimer) clearTimeout(saveTimer);
saveTimer = setTimeout(() => { saveTimer = null; flushAll(); }, 120);
};
function ensureLayer() {
if (layerEl && layerEl.parentNode) return layerEl;
const doc = globalThis.document;
if (!doc?.body) return null;
layerEl = doc.getElementById?.('instant-notes-layer') || el('div', { id: 'instant-notes-layer', className: 'instant-layer' });
if (!layerEl.parentNode) doc.body.appendChild(layerEl);
return layerEl;
}
function bringToFront(rec) {
topZ += 1;
rec.z = topZ;
for (const [id, elNode] of padEls.entries()) elNode.classList?.toggle?.('is-front', id === rec.id);
const node = padEls.get(rec.id);
if (node) node.style.zIndex = String(topZ);
}
function promoteToOfficial(recId) {
const rec = records.find((r) => r.id === recId);
if (!rec || !storeRef) return null;
flushAll();
const now = Date.now();
const rawBody = String(rec.body || '');
const title = String(rec.title || '').trim()
|| rawBody.split('\n')[0]?.trim()?.slice(0, 60)
|| (isZh?.() ? '随手笔记' : 'Instant Note');
const existing = rec.linkedNoteId ? storeRef.get('folio_note', rec.linkedNoteId) : null;
const saved = upsertOfficialFolioNote(storeRef, syncRef, {
existing: existing && !existing._del ? existing : null,
title,
body: rawBody,
subjectId: existing?.subjectId || '',
tags: Array.isArray(existing?.tags) ? existing.tags : [],
starred: Boolean(existing?.starred),
now
});
rec.linkedNoteId = saved.id;
rec.title = title;
rec.updated = now;
markDirty(rec.id);
flushAll();
showToast?.(nt('instant_promoted', isZh?.()), 'ok', navigate ? {
label: isZh?.() ? '前往笔记' : 'Open in Notes',
onClick: () => navigate('notes')
} : undefined);
renderAll();
return saved.id;
}
function closePad(recId) {
const rec = records.find((r) => r.id === recId);
if (!rec) return;
rec.open = false;
rec.updated = Date.now();
markDirty(rec.id);
flushAll();
renderAll();
}
function deleteFromHistory(recId) {
records = records.filter((r) => r.id !== recId);
dirtyIds.delete(recId);
deletedIds.add(recId);
needsFlush = true;
flushAll();
renderAll();
}
function renderParkedPill(layer, openCount) {
if (parkedPillEl?.parentNode) parkedPillEl.parentNode.removeChild(parkedPillEl);
parkedPillEl = null;
if (!parked || openCount === 0) return;
parkedPillEl = el('div', { className: 'instant-parked-pill card', 'data-testid': 'instant-notes-parked-pill' },
createPixelIcon ? createPixelIcon('instantNote', 16) : null,
el('span', { className: 'cmdk__meta', text: nt('instant_parked_msg', isZh?.(), { n: openCount }) }),
el('button', {
type: 'button',
className: 'btn btn--xs btn--soft',
'data-testid': 'instant-notes-restore-btn',
text: nt('instant_restore', isZh?.()),
onClick: () => { parked = false; renderAll(); }
})
);
layer.appendChild(parkedPillEl);
}
const drawerDeps = {
el, clear, t: runtime.t, isZh,
getRecords: () => records,
openCount: () => openList().length,
bringToFront, markDirty, flushAll, deleteFromHistory,
renderAll: () => renderAll()
};
const padDeps = {
...runtime, ac, drawerDeps,
getTopZ: () => topZ,
bringToFront, markDirty, scheduleFlush, flushAll, promoteToOfficial, closePad,
renderAll: () => renderAll()
};
function renderAll() {
const layer = ensureLayer();
if (!layer) return;
clear(layer);
padEls.clear();
const active = openList();
if (parked) { renderParkedPill(layer, active.length); return; }
let frontId = '';
let maxZ = -Infinity;
for (const rec of active) {
if ((rec.z || 0) >= maxZ) { maxZ = rec.z || 0; frontId = rec.id; }
}
for (const rec of active) {
const node = buildInstantPadElement(padDeps, rec);
if (rec.id === frontId) node.classList?.add?.('is-front');
padEls.set(rec.id, node);
layer.appendChild(node);
}
}
function openNew() {
if (parked) { parked = false; renderAll(); }
const active = openList();
if (active.length >= MAX_INSTANT_NOTES) {
const highest = active.slice().sort((a, b) => (b.z || 0) - (a.z || 0))[0];
if (highest) {
bringToFront(highest);
padEls.get(highest.id)?.querySelector?.('textarea')?.focus?.();
}
showToast?.(nt('instant_max5_warn', isZh?.()), 'warn');
return null;
}
const now = Date.now();
const offset = active.length * 26;
const { vw } = viewportBounds();
const w = Math.min(440, Math.max(280, vw - 24));
topZ += 1;
const rec = {
id: `in_${now.toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
title: '', body: '',
x: Math.max(12, Math.min(vw - w - 12, Math.round((vw - w) * 0.5) + offset)),
y: 76 + offset, w, h: 360, z: topZ, open: true, linkedNoteId: '', created: now, updated: now
};
clampInstantPadRect(rec);
records.push(rec);
markDirty(rec.id);
flushAll();
renderAll();
padEls.get(rec.id)?.querySelector?.('textarea')?.focus?.();
return rec;
}
function openById(recId) {
const rec = records.find((r) => r.id === recId);
if (!rec) return false;
if (!rec.open) {
if (openList().length >= MAX_INSTANT_NOTES) { showToast?.(nt('instant_max5_warn', isZh?.()), 'warn'); return false; }
rec.open = true;
rec.updated = Date.now();
markDirty(rec.id);
}
parked = false;
bringToFront(rec);
flushAll();
renderAll();
return true;
}
function setOfficialEditorState(isOpen, noteId = null) {
officialOpen = Boolean(isOpen);
activeOfficialNoteId = isOpen ? (noteId || null) : null;
try {
flushAll();
if (officialOpen && openList().length > 0) { parked = true; renderAll(); }
else if (!officialOpen && parked) { parked = false; renderAll(); }
} catch (_) {}
}
function checkLinkedConflict(noteId, officialNote) {
if (!noteId) return null;
const hit = records.find((r) => r.linkedNoteId === noteId && String(r.body || '').trim().length > 0);
if (!hit || String(hit.body || '').trim() === String(officialNote?.body || '').trim()) return null;
return { instantId: hit.id, title: hit.title || '', body: hit.body || '', updated: hit.updated || 0 };
}
records = loadStorageSafe();
for (const r of records) if (r.z && r.z > topZ) topZ = r.z;
if (openList().length > 0) renderAll();
globalThis.addEventListener?.('storage', (e) => {
if (!e || e.key !== LS_INSTANT_NOTES) return;
let incoming;
try { incoming = parseInstantStorageRecords(e.newValue); } catch (_) { return; }
const mergedMap = new Map();
for (const item of incoming) if (!deletedIds.has(item.id)) mergedMap.set(item.id, item);
if (needsFlush) {
for (const localRec of records) {
if (!dirtyIds.has(localRec.id)) continue;
const ext = mergedMap.get(localRec.id);
if (!ext || (localRec.updated || 0) >= (ext.updated || 0)) mergedMap.set(localRec.id, localRec);
}
}
records = Array.from(mergedMap.values());
for (const r of records) if (r.z && r.z > topZ) topZ = r.z;
renderAll();
}, { signal: ac.signal });
globalThis.addEventListener?.('pagehide', () => {
globalThis.document?.body?.classList?.remove('is-dragging-instant-note');
flushAll();
}, { signal: ac.signal });
globalThis.document?.addEventListener?.('visibilitychange', () => {
if (globalThis.document?.visibilityState === 'hidden') flushAll();
}, { signal: ac.signal });
return {
openNew,
openById,
flushAll,
resetAll: () => {
if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; }
records = [];
parked = false;
needsFlush = false;
dirtyIds.clear();
deletedIds.clear();
try { globalThis.localStorage?.removeItem?.(LS_INSTANT_NOTES); } catch (_) {}
renderAll();
},
promoteToOfficial,
closePad,
deleteFromHistory,
setOfficialEditorState,
restoreParked: () => { parked = false; renderAll(); },
checkLinkedConflict,
destroy: () => {
flushAll();
ac.abort();
if (layerEl?.parentNode) layerEl.parentNode.removeChild(layerEl);
layerEl = null;
padEls.clear();
},
getState: () => ({
total: records.length,
openCount: openList().length,
parked,
officialOpen,
activeOfficialNoteId,
records: records.map((r) => ({ ...r }))
})
};
}
Object.defineProperty(__exp, "createInstantNotesManager", { enumerable: true, get: () => createInstantNotesManager });
Object.defineProperty(__exp, "LS_INSTANT_NOTES", { enumerable: true, get: () => LS_INSTANT_NOTES });
Object.defineProperty(__exp, "MAX_INSTANT_NOTES", { enumerable: true, get: () => MAX_INSTANT_NOTES });
});
__def("notes-desk/calc-expr.js", function(__req, __exp) {
const { evaluateCasExpression } = __req("cas/index.ts");
function evaluateCalcExpression(raw) {
const res = evaluateCasExpression(String(raw || ''), { requireOperator: true });
if (!res || !res.ok) {
return {
ok: false,
value: null,
formatted: res?.dimensionError ? res.formatted : '',
dimensionError: res?.dimensionError || '',
errorCode: res?.errorCode || '',
kind: res?.kind || 'error'
};
}
return {
ok: true,
value: typeof res.numeric === 'number' ? res.numeric : (typeof res.value === 'number' ? res.value : res.formatted),
formatted: res.formatted,
exact: res.exact,
unit: res.unit,
kind: res.kind
};
}
Object.defineProperty(__exp, "evaluateCalcExpression", { enumerable: true, get: () => evaluateCalcExpression });
});
__def("notes-desk-entry.js", function(__req, __exp) {
const { getChunk, registerChunk } = __req("core/chunks.js");
const { getComputeClient } = __req("core/compute-client.ts");
const { createInstantNotesManager } = __req("notes-desk/instant-notes.js");
const { createOfficialNoteController } = __req("notes-desk/official-note-editor.js");
const { applyMarkdownFormat, renderMarkdownDom } = __req("notes-desk/markdown-dom.js");
const { evaluateCalcExpression } = __req("notes-desk/calc-expr.js");
const { extractCalcPrediction, filterAtCandidates } = __req("notes-desk/note-at-menu.js");
const { AT_CATEGORIES, executeAtCommand, extractAtPrediction, filterAtCandidates: kernelFilterAtCandidates, parseAtChipToken } = __req("at-kernel/registry.ts");
let instantMgr = null;
let officialCtrl = null;
let lastRuntime = null;
function resolveRuntime(runtimeOverride) {
return runtimeOverride || lastRuntime || getChunk('core') || {};
}
function ensureInitialized(runtimeOverride) {
const rt = resolveRuntime(runtimeOverride);
const isStandaloneNote = globalThis.document?.documentElement?.getAttribute?.('data-window-mode') === 'note';
if (!instantMgr && rt.el && !isStandaloneNote) {
lastRuntime = rt;
instantMgr = createInstantNotesManager(rt);
globalThis.__LANDSCAPE_INSTANT_NOTES__ = instantMgr;
}
if (!officialCtrl && rt.el) {
lastRuntime = rt;
officialCtrl = createOfficialNoteController(rt, instantMgr);
}
}
const NOTES_DESK = {
version: 'noema-notes-desk-v1',
init(runtime) {
if (instantMgr) {
try { instantMgr.destroy(); } catch (_) {}
instantMgr = null;
}
if (officialCtrl) {
try { officialCtrl.destroy?.(); } catch (_) {}
officialCtrl = null;
}
const rt = runtime || getChunk('core') || {};
lastRuntime = rt;
ensureInitialized(rt);
return NOTES_DESK;
},
openInstantNote() {
ensureInitialized();
return instantMgr?.openNew?.() || null;
},
openOfficialEditor(opts) {
ensureInitialized();
return officialCtrl?.openOfficialEditor?.(opts) || null;
},
openNoteWindow(noteId, title) {
ensureInitialized();
return officialCtrl?.openNoteWindow?.(noteId, title) || false;
},
setOfficialEditorState(open, noteId) {
ensureInitialized();
instantMgr?.setOfficialEditorState?.(Boolean(open), noteId || null);
},
hasDirtyOfficialNote() {
return Boolean(officialCtrl?.hasDirtyOfficialNote?.());
},
requestCloseDirtyGuard(onProceed) {
if (!officialCtrl) {
onProceed?.();
return;
}
officialCtrl.requestCloseDirtyGuard(onProceed);
},
flushInstantNotes() {
instantMgr?.flushAll?.();
},
resetInstantNotes() {
instantMgr?.resetAll?.();
},
getInstantState() {
return instantMgr?.getState?.() || null;
},
applyMarkdownFormat,
renderMarkdownDom,
filterAtCandidates,
extractCalcPrediction,
evaluateCalcExpression,
atKernel: {
categories: AT_CATEGORIES,
filterCandidates: kernelFilterAtCandidates,
predictLine: extractAtPrediction,
executeLine: executeAtCommand,
parseChip: parseAtChipToken
},
compute: getComputeClient
};
registerChunk('notes', NOTES_DESK);
globalThis.__LANDSCAPE_NOTES_DESK__ = NOTES_DESK;
Object.defineProperty(__exp, "NOTES_DESK", { enumerable: true, get: () => NOTES_DESK });
});
__req("notes-desk-entry.js");
})();
//# sourceMappingURL=notes-desk.js.map