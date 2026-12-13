export interface Rational {
  readonly n: bigint;
  readonly d: bigint;
}

export function bigintAbs(a: bigint): bigint {
  return a < 0n ? -a : a;
}

export function bigintGcd(a: bigint, b: bigint): bigint {
  let x = bigintAbs(a);
  let y = bigintAbs(b);
  while (y !== 0n) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x === 0n ? 1n : x;
}

export function bigintLcm(a: bigint, b: bigint): bigint {
  if (a === 0n || b === 0n) return 0n;
  return bigintAbs((a / bigintGcd(a, b)) * b);
}

export function rat(n: bigint, d: bigint = 1n): Rational {
  if (d === 0n) throw new RangeError('Division by zero');
  if (n === 0n) return { n: 0n, d: 1n };
  const sign = d < 0n ? -1n : 1n;
  const sn = n * sign;
  const sd = d * sign;
  const g = bigintGcd(sn, sd);
  return { n: sn / g, d: sd / g };
}

export function ratFromString(raw: string): Rational {
  const s = raw.trim();
  if (!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(s)) {
    throw new SyntaxError(`Invalid rational number: ${raw}`);
  }
  const parts = s.split(/[eE]/);
  const mantissa = parts[0] ?? '0';
  const exp = parts[1] !== undefined ? Number(parts[1]) : 0;
  if (!Number.isInteger(exp) || Math.abs(exp) > 100) {
    throw new RangeError('Exponent out of range');
  }
  const sign = mantissa.startsWith('-') ? -1n : 1n;
  const unsigned = mantissa.replace(/^[+-]/, '');
  const dotIdx = unsigned.indexOf('.');
  const fracLen = dotIdx >= 0 ? unsigned.length - dotIdx - 1 : 0;
  const digits = unsigned.replace('.', '') || '0';
  let num = sign * BigInt(digits);
  let den = 10n ** BigInt(fracLen);
  if (exp > 0) num *= 10n ** BigInt(exp);
  else if (exp < 0) den *= 10n ** BigInt(-exp);
  return rat(num, den);
}

export function ratFromNumber(v: number): Rational {
  if (!Number.isFinite(v)) throw new RangeError('Non-finite number');
  if (Number.isSafeInteger(v)) return rat(BigInt(v), 1n);
  return ratFromString(String(v));
}

export function ratAdd(a: Rational, b: Rational): Rational {
  return rat(a.n * b.d + b.n * a.d, a.d * b.d);
}

export function ratSub(a: Rational, b: Rational): Rational {
  return rat(a.n * b.d - b.n * a.d, a.d * b.d);
}

export function ratMul(a: Rational, b: Rational): Rational {
  return rat(a.n * b.n, a.d * b.d);
}

export function ratDiv(a: Rational, b: Rational): Rational {
  if (b.n === 0n) throw new RangeError('Division by zero');
  return rat(a.n * b.d, a.d * b.n);
}

export function ratNeg(a: Rational): Rational {
  return { n: -a.n, d: a.d };
}

export function ratAbs(a: Rational): Rational {
  return { n: bigintAbs(a.n), d: a.d };
}

export function ratPow(base: Rational, exp: number): Rational {
  if (!Number.isInteger(exp) || Math.abs(exp) > 200) {
    throw new RangeError('Rational exponent must be an integer with |exp| <= 200');
  }
  if (exp === 0) return { n: 1n, d: 1n };
  let b = exp < 0 ? ratDiv({ n: 1n, d: 1n }, base) : base;
  let e = Math.abs(exp);
  let res: Rational = { n: 1n, d: 1n };
  while (e > 0) {
    if ((e & 1) === 1) res = ratMul(res, b);
    e >>= 1;
    if (e > 0) b = ratMul(b, b);
  }
  return res;
}

export function ratEq(a: Rational, b: Rational): boolean {
  return a.n === b.n && a.d === b.d;
}

export function ratCmp(a: Rational, b: Rational): number {
  const diff = a.n * b.d - b.n * a.d;
  return diff < 0n ? -1 : diff > 0n ? 1 : 0;
}

export function ratToNumber(r: Rational): number {
  const num = Number(r.n) / Number(r.d);
  if (Number.isFinite(num)) return num;
  // Scale down large BigInt fractions so ratios stay representable
  const shift = Math.max(r.n.toString().length, r.d.toString().length) - 250;
  if (shift > 0) {
    const scale = 10n ** BigInt(shift);
    return Number(r.n / scale) / Number(r.d / scale);
  }
  return num;
}

export function ratToString(r: Rational): string {
  return r.d === 1n ? r.n.toString() : `${r.n.toString()}/${r.d.toString()}`;
}

export function formatRationalDisplay(r: Rational): { formatted: string; exact: string; numeric: number } {
  const exact = ratToString(r);
  const numeric = ratToNumber(r);
  if (r.d === 1n) {
    return { formatted: exact, exact, numeric };
  }
  const approx = Number.isFinite(numeric) ? Number(numeric.toPrecision(10)).toString() : 'overflow';
  return { formatted: `${exact} (${approx})`, exact, numeric };
}

export function ratFactorial(n: number): bigint {
  if (!Number.isInteger(n) || n < 0 || n > 50) {
    throw new RangeError('Factorial domain is integer 0..50');
  }
  let acc = 1n;
  for (let i = 2n; i <= BigInt(n); i++) acc *= i;
  return acc;
}

export function ratChoose(n: number, r: number): bigint {
  if (!Number.isInteger(n) || !Number.isInteger(r) || n < 0 || r < 0 || r > n || n > 200) {
    throw new RangeError('nCr requires integers 0 <= r <= n <= 200');
  }
  const k = Math.min(r, n - r);
  let res = 1n;
  for (let i = 1; i <= k; i++) {
    res = (res * BigInt(n - k + i)) / BigInt(i);
  }
  return res;
}
