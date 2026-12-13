/**
 * @fileoverview Compact Offline STEM Reference Tables (`src/at-kernel/reference-data.ts`).
 * Includes all 118 IUPAC Periodic Table elements, nested chemical formula molar mass parser,
 * and Math/Physics/Chemistry formula bank with zero runtime network dependencies.
 */

export interface ElementEntry {
  readonly z: number;
  readonly symbol: string;
  readonly name: string;
  readonly zh: string;
  readonly mass: number;
  readonly group: string;
}

// Tuple: [symbol, englishName, zhName, atomicMass, groupTag] for Z = 1..118
const RAW_ELEMENTS: ReadonlyArray<readonly [string, string, string, number, string]> = [
  ['H', 'Hydrogen', '氢', 1.008, 'nonmetal'],
  ['He', 'Helium', '氦', 4.0026, 'noble gas'],
  ['Li', 'Lithium', '锂', 6.94, 'alkali metal'],
  ['Be', 'Beryllium', '铍', 9.0122, 'alkaline earth'],
  ['B', 'Boron', '硼', 10.81, 'metalloid'],
  ['C', 'Carbon', '碳', 12.011, 'nonmetal'],
  ['N', 'Nitrogen', '氮', 14.007, 'nonmetal'],
  ['O', 'Oxygen', '氧', 15.999, 'nonmetal'],
  ['F', 'Fluorine', '氟', 18.998, 'halogen'],
  ['Ne', 'Neon', '氖', 20.18, 'noble gas'],
  ['Na', 'Sodium', '钠', 22.99, 'alkali metal'],
  ['Mg', 'Magnesium', '镁', 24.305, 'alkaline earth'],
  ['Al', 'Aluminum', '铝', 26.982, 'post-transition'],
  ['Si', 'Silicon', '硅', 28.085, 'metalloid'],
  ['P', 'Phosphorus', '磷', 30.974, 'nonmetal'],
  ['S', 'Sulfur', '硫', 32.06, 'nonmetal'],
  ['Cl', 'Chlorine', '氯', 35.45, 'halogen'],
  ['Ar', 'Argon', '氩', 39.948, 'noble gas'],
  ['K', 'Potassium', '钾', 39.098, 'alkali metal'],
  ['Ca', 'Calcium', '钙', 40.078, 'alkaline earth'],
  ['Sc', 'Scandium', '钪', 44.956, 'transition'],
  ['Ti', 'Titanium', '钛', 47.867, 'transition'],
  ['V', 'Vanadium', '钒', 50.942, 'transition'],
  ['Cr', 'Chromium', '铬', 51.996, 'transition'],
  ['Mn', 'Manganese', '锰', 54.938, 'transition'],
  ['Fe', 'Iron', '铁', 55.845, 'transition'],
  ['Co', 'Cobalt', '钴', 58.933, 'transition'],
  ['Ni', 'Nickel', '镍', 58.693, 'transition'],
  ['Cu', 'Copper', '铜', 63.546, 'transition'],
  ['Zn', 'Zinc', '锌', 65.38, 'transition'],
  ['Ga', 'Gallium', '镓', 69.723, 'post-transition'],
  ['Ge', 'Germanium', '锗', 72.63, 'metalloid'],
  ['As', 'Arsenic', '砷', 74.922, 'metalloid'],
  ['Se', 'Selenium', '硒', 78.971, 'nonmetal'],
  ['Br', 'Bromine', '溴', 79.904, 'halogen'],
  ['Kr', 'Krypton', '氪', 83.798, 'noble gas'],
  ['Rb', 'Rubidium', '铷', 85.468, 'alkali metal'],
  ['Sr', 'Strontium', '锶', 87.62, 'alkaline earth'],
  ['Y', 'Yttrium', '钇', 88.906, 'transition'],
  ['Zr', 'Zirconium', '锆', 91.224, 'transition'],
  ['Nb', 'Niobium', '铌', 92.906, 'transition'],
  ['Mo', 'Molybdenum', '钼', 95.95, 'transition'],
  ['Tc', 'Technetium', '锝', 98, 'transition'],
  ['Ru', 'Ruthenium', '钌', 101.07, 'transition'],
  ['Rh', 'Rhodium', '铑', 102.91, 'transition'],
  ['Pd', 'Palladium', '钯', 106.42, 'transition'],
  ['Ag', 'Silver', '银', 107.87, 'transition'],
  ['Cd', 'Cadmium', '镉', 112.41, 'transition'],
  ['In', 'Indium', '铟', 114.82, 'post-transition'],
  ['Sn', 'Tin', '锡', 118.71, 'post-transition'],
  ['Sb', 'Antimony', '锑', 121.76, 'metalloid'],
  ['Te', 'Tellurium', '碲', 127.6, 'metalloid'],
  ['I', 'Iodine', '碘', 126.9, 'halogen'],
  ['Xe', 'Xenon', '氙', 131.29, 'noble gas'],
  ['Cs', 'Cesium', '铯', 132.91, 'alkali metal'],
  ['Ba', 'Barium', '钡', 137.33, 'alkaline earth'],
  ['La', 'Lanthanum', '镧', 138.91, 'lanthanide'],
  ['Ce', 'Cerium', '铈', 140.12, 'lanthanide'],
  ['Pr', 'Praseodymium', '镨', 140.91, 'lanthanide'],
  ['Nd', 'Neodymium', '钕', 144.24, 'lanthanide'],
  ['Pm', 'Promethium', '钷', 145, 'lanthanide'],
  ['Sm', 'Samarium', '钐', 150.36, 'lanthanide'],
  ['Eu', 'Europium', '铕', 151.96, 'lanthanide'],
  ['Gd', 'Gadolinium', '钆', 157.25, 'lanthanide'],
  ['Tb', 'Terbium', '铽', 158.93, 'lanthanide'],
  ['Dy', 'Dysprosium', '镝', 162.5, 'lanthanide'],
  ['Ho', 'Holmium', '钬', 164.93, 'lanthanide'],
  ['Er', 'Erbium', '铒', 167.26, 'lanthanide'],
  ['Tm', 'Thulium', '铥', 168.93, 'lanthanide'],
  ['Yb', 'Ytterbium', '镱', 173.05, 'lanthanide'],
  ['Lu', 'Lutetium', '镥', 174.97, 'lanthanide'],
  ['Hf', 'Hafnium', '铪', 178.49, 'transition'],
  ['Ta', 'Tantalum', '钽', 180.95, 'transition'],
  ['W', 'Tungsten', '钨', 183.84, 'transition'],
  ['Re', 'Rhenium', '铼', 186.21, 'transition'],
  ['Os', 'Osmium', ' osm', 190.23, 'transition'],
  ['Ir', 'Iridium', '铱', 192.22, 'transition'],
  ['Pt', 'Platinum', '铂', 195.08, 'transition'],
  ['Au', 'Gold', '金', 196.97, 'transition'],
  ['Hg', 'Mercury', '汞', 200.59, 'transition'],
  ['Tl', 'Thallium', '铊', 204.38, 'post-transition'],
  ['Pb', 'Lead', '铅', 207.2, 'post-transition'],
  ['Bi', 'Bismuth', '铋', 208.98, 'post-transition'],
  ['Po', 'Polonium', '钋', 209, 'post-transition'],
  ['At', 'Astatine', '砹', 210, 'halogen'],
  ['Rn', 'Radon', '氡', 222, 'noble gas'],
  ['Fr', 'Francium', '钫', 223, 'alkali metal'],
  ['Ra', 'Radium', '镭', 226, 'alkaline earth'],
  ['Ac', 'Actinium', '锕', 227, 'actinide'],
  ['Th', 'Thorium', '钍', 232.04, 'actinide'],
  ['Pa', 'Protactinium', '镤', 231.04, 'actinide'],
  ['U', 'Uranium', '铀', 238.03, 'actinide'],
  ['Np', 'Neptunium', '镎', 237, 'actinide'],
  ['Pu', 'Plutonium', '钚', 244, 'actinide'],
  ['Am', 'Americium', '镅', 243, 'actinide'],
  ['Cm', 'Curium', '锔', 247, 'actinide'],
  ['Bk', 'Berkelium', '锫', 247, 'actinide'],
  ['Cf', 'Californium', '锎', 251, 'actinide'],
  ['Es', 'Einsteinium', '锿', 252, 'actinide'],
  ['Fm', 'Fermium', '镄', 257, 'actinide'],
  ['Md', 'Mendelevium', '钔', 258, 'actinide'],
  ['No', 'Nobelium', '锘', 259, 'actinide'],
  ['Lr', 'Lawrencium', '铹', 266, 'actinide'],
  ['Rf', 'Rutherfordium', '𬬻', 267, 'transition'],
  ['Db', 'Dubnium', '𬭊', 268, 'transition'],
  ['Sg', 'Seaborgium', '𬭳', 269, 'transition'],
  ['Bh', 'Bohrium', '𬭛', 270, 'transition'],
  ['Hs', 'Hassium', '𬭶', 277, 'transition'],
  ['Mt', 'Meitnerium', '鿏', 278, 'transition'],
  ['Ds', 'Darmstadtium', '𫟼', 281, 'transition'],
  ['Rg', 'Roentgenium', '𬬭', 282, 'transition'],
  ['Cn', 'Copernicium', '鎶', 285, 'transition'],
  ['Nh', 'Nihonium', '鉨', 286, 'post-transition'],
  ['Fl', 'Flerovium', '𫓧', 289, 'post-transition'],
  ['Mc', 'Moscovium', '镆', 290, 'post-transition'],
  ['Lv', 'Livermorium', '𫟷', 293, 'post-transition'],
  ['Ts', 'Tennessine', '鿬', 294, 'halogen'],
  ['Og', 'Oganesson', '鿫', 294, 'noble gas']
];

export const ELEMENTS_TABLE: readonly ElementEntry[] = RAW_ELEMENTS.map((row, idx) => ({
  z: idx + 1,
  symbol: row[0],
  name: row[1],
  zh: row[2].trim() === 'osm' ? '锇' : row[2],
  mass: row[3],
  group: row[4]
}));

const MASS_BY_SYMBOL = new Map<string, number>(ELEMENTS_TABLE.map((e) => [e.symbol, e.mass]));

export function lookupElement(rawQuery: string): ElementEntry | null {
  const q = String(rawQuery || '').trim();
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

/**
 * Compute exact molar mass (g/mol) for chemical formulas supporting nested `(...)` / `[...]`.
 */
export function computeMolarMass(rawFormula: string): { ok: boolean; mass: number; formatted: string } {
  const f = String(rawFormula || '').replace(/\s+/g, '');
  if (!f || !/^[A-Za-z0-9()[\]]+$/.test(f)) return { ok: false, mass: 0, formatted: '' };

  let i = 0;
  const parseGroup = (stopChar: string): number | null => {
    let sum = 0;
    while (i < f.length) {
      const ch = f[i]!;
      if (stopChar && ch === stopChar) {
        i++;
        return sum;
      }
      if (ch === '(' || ch === '[') {
        const close = ch === '(' ? ')' : ']';
        i++;
        const inner = parseGroup(close);
        if (inner === null) return null;
        let multStr = '';
        while (i < f.length && /\d/.test(f[i]!)) multStr += f[i++];
        const mult = multStr ? Number(multStr) : 1;
        sum += inner * mult;
        continue;
      }
      if (/[A-Z]/.test(ch)) {
        let sym = ch;
        i++;
        while (i < f.length && /[a-z]/.test(f[i]!)) sym += f[i++];
        const m = MASS_BY_SYMBOL.get(sym);
        if (m === undefined) return null;
        let cntStr = '';
        while (i < f.length && /\d/.test(f[i]!)) cntStr += f[i++];
        const cnt = cntStr ? Number(cntStr) : 1;
        sum += m * cnt;
        continue;
      }
      return null;
    }
    return stopChar ? null : sum;
  };

  const total = parseGroup('');
  if (total === null || !(total > 0) || !Number.isFinite(total)) return { ok: false, mass: 0, formatted: '' };
  const mass = Number(total.toFixed(3));
  return { ok: true, mass, formatted: `${mass} g/mol` };
}

export interface FormulaRef {
  readonly id: string;
  readonly name: string;
  readonly zh: string;
  readonly expr: string;
  readonly keywords: readonly string[];
}

export const STEM_FORMULAS: readonly FormulaRef[] = [
  { id: 'quadratic', name: 'Quadratic Formula', zh: '求根公式', expr: 'x = (-b ± sqrt(b^2 - 4ac)) / (2a)', keywords: ['quadratic', 'roots', '求根', '一元二次'] },
  { id: 'pythagorean', name: 'Pythagorean Theorem', zh: '勾股定理', expr: 'a^2 + b^2 = c^2', keywords: ['pythagorean', 'triangle', '勾股'] },
  { id: 'distance', name: 'Euclidean Distance', zh: '两点距离', expr: 'd = sqrt((x2 - x1)^2 + (y2 - y1)^2)', keywords: ['distance', 'coord', '距离'] },
  { id: 'slope', name: 'Line Slope', zh: '斜率公式', expr: 'm = (y2 - y1) / (x2 - x1)', keywords: ['slope', 'linear', '斜率'] },
  { id: 'bayes', name: 'Bayes Theorem', zh: '贝叶斯定理', expr: 'P(A|B) = P(B|A)*P(A) / P(B)', keywords: ['bayes', 'probability', '贝叶斯', '概率'] },
  { id: 'derivative_power', name: 'Power Rule', zh: '幂函数求导', expr: 'd/dx (x^n) = n * x^(n - 1)', keywords: ['derivative', 'power', 'diff', '求导'] },
  { id: 'kinematics_v', name: 'Kinematics Velocity', zh: '匀变速速度', expr: 'v = v0 + a*t; Δx = v0*t + 0.5*a*t^2', keywords: ['kinematics', 'motion', 'velocity', '运动学'] },
  { id: 'newton2', name: 'Newton Second Law', zh: '牛顿第二定律', expr: 'F = m * a', keywords: ['newton', 'force', 'fma', '牛顿'] },
  { id: 'kinetic_energy', name: 'Kinetic Energy', zh: '动能定理', expr: 'KE = 0.5 * m * v^2; W = ΔKE', keywords: ['kinetic', 'energy', 'work', '动能'] },
  { id: 'momentum', name: 'Momentum & Impulse', zh: '动量与冲量', expr: 'p = m * v; J = F * Δt = Δp', keywords: ['momentum', 'impulse', '动量', '冲量'] },
  { id: 'gravitation', name: 'Universal Gravitation', zh: '万有引力', expr: 'F = G * m1 * m2 / r^2', keywords: ['gravity', 'gravitation', '引力'] },
  { id: 'ohm', name: "Ohm's Law & Power", zh: '欧姆定律', expr: 'V = I * R; P = I * V = I^2 * R', keywords: ['ohm', 'circuit', 'voltage', '欧姆', '电路'] },
  { id: 'wave', name: 'Wave Equation', zh: '波速公式', expr: 'v = f * λ; T = 1 / f', keywords: ['wave', 'frequency', 'wavelength', '波'] },
  { id: 'snell', name: "Snell's Law", zh: '斯涅尔折射', expr: 'n1 * sin(θ1) = n2 * sin(θ2)', keywords: ['snell', 'refraction', 'optics', '折射'] },
  { id: 'ideal_gas', name: 'Ideal Gas Law', zh: '理想气体方程', expr: 'PV = nRT (R = 8.314 J/(mol·K))', keywords: ['gas', 'pv', 'nrt', 'ideal', '气体'] },
  { id: 'ph', name: 'pH & Henderson-Hasselbalch', zh: '酸碱 pH 公式', expr: 'pH = -log10([H+]); pH = pKa + log10([A-]/[HA])', keywords: ['ph', 'acid', 'buffer', '酸碱'] },
  { id: 'gibbs', name: 'Gibbs Free Energy', zh: '吉布斯自由能', expr: 'ΔG = ΔH - T * ΔS', keywords: ['gibbs', 'entropy', 'enthalpy', '吉布斯', '熵'] }
];

export function lookupFormula(rawQuery: string): FormulaRef | null {
  const q = String(rawQuery || '').trim().toLowerCase();
  if (!q) return null;
  return STEM_FORMULAS.find((f) =>
    f.id === q
    || f.name.toLowerCase().includes(q)
    || f.zh.includes(q)
    || f.keywords.some((k) => k.includes(q) || q.includes(k))
  ) || null;
}
