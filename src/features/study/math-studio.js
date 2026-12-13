/**
 * @fileoverview Math Lab Studio — 6-col Scientific Calculator, Solver, Asymptote-Safe Grapher & Converters.
 */
import { clear, el } from '../../ui/dom.js';
import { isZh, t } from '../../core/i18n.js';
import { st } from './study-i18n.js';
import { getSciCalc } from '../../core/env.js';
import { getComputeClient } from '../../core/compute-client.ts';

let mathTab = 'calc';
let expr = '';
let resultStr = '0';
let shift = false;
let alpha = false;
let ansVal = 0;

function renderCalcPane() {
  const SC = getSciCalc();
  if (!SC) return el('div', { className: 'empty', text: 'SCICALC unavailable' });

  const root = el('div', 'card card--pad stack');
  const statusEl = el('div', 'calc-status');
  const exprInp = el('input', { type: 'text', className: 'input mono', value: expr, placeholder: '0' });
  const resEl = el('div', { className: 'calc-result', text: resultStr });
  const keysEl = el('div', 'calc-keys');

  const syncHeader = () => {
    clear(statusEl);
    statusEl.appendChild(el('span', { text: SC.angleMode || 'DEG' }));
    if (shift) statusEl.appendChild(el('span', { text: 'SHIFT' }));
    if (alpha) statusEl.appendChild(el('span', { text: 'ALPHA' }));
  };

  const evalExpr = () => {
    const src = exprInp.value.trim();
    if (!src) return;
    try {
      const val = SC.evaluate(src, { Ans: ansVal, ans: ansVal });
      ansVal = typeof val === 'number' ? val : ansVal;
      resultStr = SC.format(val);
      resEl.textContent = resultStr;
    } catch (err) {
      resEl.textContent = err?.message || 'Math ERROR';
    }
  };

  const KEYS = [
    ['SHIFT', 'S', 'shift'], ['ALPHA', 'x', 'alpha'], ['DEG/RAD', '', 'mode'], ['(', '{', '(', ], [')', '}', ')'], ['DEL', 'AC', 'del'],
    ['sin', 'asin', 'sin('], ['cos', 'acos', 'cos('], ['tan', 'atan', 'tan('], ['ln', 'eˣ', 'ln('], ['log', '10ˣ', 'log('], ['^', '√', '^'],
    ['7', '', '7'], ['8', '', '8'], ['9', '', '9'], ['×', 'nCr', '*'], ['÷', 'nPr', '/'], ['π', 'e', 'pi'],
    ['4', '', '4'], ['5', '', '5'], ['6', '', '6'], ['+', '', '+'], ['-', '', '-'], ['!', 'abs', '!'],
    ['1', '', '1'], ['2', '', '2'], ['3', '', '3'], ['0', '', '0'], ['.', 'Ans', '.'], ['=', '', '=']
  ];

  const drawKeys = () => {
    clear(keysEl);
    KEYS.forEach(([lbl, sec, tok]) => {
      const cls = ['ckey'];
      if (tok === '=') cls.push('ckey--accent');
      else if (['shift', 'alpha', 'mode', 'del', '+', '-', '*', '/'].includes(tok)) cls.push('ckey--op');

      keysEl.appendChild(el('button', {
        type: 'button',
        className: cls.join(' '),
        onClick: () => {
          if (tok === 'shift') { shift = !shift; syncHeader(); return; }
          if (tok === 'alpha') {
            exprInp.value += 'x';
            expr = exprInp.value;
            alpha = false;
            syncHeader();
            return;
          }
          if (tok === 'mode') {
            SC.angleMode = SC.angleMode === 'DEG' ? 'RAD' : (SC.angleMode === 'RAD' ? 'GRA' : 'DEG');
            syncHeader();
            return;
          }
          if (tok === 'del') {
            if (shift) { exprInp.value = ''; resultStr = '0'; resEl.textContent = '0'; shift = false; syncHeader(); }
            else exprInp.value = exprInp.value.slice(0, -1);
            expr = exprInp.value;
            return;
          }
          if (tok === '=') { evalExpr(); return; }
          let insert = tok;
          if (shift && sec) {
            const map = { asin: 'asin(', acos: 'acos(', atan: 'atan(', 'eˣ': 'exp(', '10ˣ': '10^(', '√': 'sqrt(', nCr: 'nCr(', nPr: 'nPr(', e: 'e', abs: 'abs(', Ans: 'Ans' };
            insert = map[sec] || sec;
            shift = false;
            syncHeader();
          }
          exprInp.value += insert;
          expr = exprInp.value;
        }
      }, sec ? el('small', { text: sec }) : null, el('span', { text: lbl })));
    });
  };

  exprInp.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); evalExpr(); }
  });

  syncHeader();
  drawKeys();
  root.appendChild(el('div', 'calc-screen', statusEl, exprInp, resEl));
  root.appendChild(keysEl);
  return root;
}

function renderSolverPane() {
  const SC = getSciCalc();
  const aIn = el('input', { type: 'number', className: 'input', value: '1', 'aria-label': 'Coefficient a' });
  const bIn = el('input', { type: 'number', className: 'input', value: '-5', 'aria-label': 'Coefficient b' });
  const cIn = el('input', { type: 'number', className: 'input', value: '6', 'aria-label': 'Coefficient c' });
  const out = el('div', { className: 'chip chip--accent mono', text: '' });
  const metaEl = el('div', { className: 'cmdk__meta mono', text: '' });

  const solve = () => {
    const a = Number(aIn.value) || 0;
    const b = Number(bIn.value) || 0;
    const c = Number(cIn.value) || 0;
    const res = SC.solveQuadratic(a, b, c);
    const roots = SC.quadraticRootsString(res);
    if (res.type === 'none') {
      out.textContent = isZh() ? '无实数或唯一解' : 'No solution';
    } else if (roots.length === 1) {
      out.textContent = `x = ${roots[0]}`;
    } else {
      out.textContent = roots.map((r, i) => `x${i + 1} = ${r}`).join('  ,  ');
    }
    metaEl.textContent = res.disc !== null && res.disc !== undefined
      ? `Δ = b² − 4ac = ${SC.format(res.disc, { dp: 4 })}`
      : '';
  };
  [aIn, bIn, cIn].forEach((i) => i.addEventListener('input', solve));
  solve();

  return el('div', 'card card--pad stack',
    el('strong', { text: 'ax² + bx + c = 0' }),
    el('div', 'row', aIn, bIn, cIn),
    out,
    metaEl
  );
}

function renderGrapherPane() {
  const SC = getSciCalc();
  const fIn = el('input', { type: 'text', className: 'input mono', value: 'sin(x)', 'aria-label': 'y =' });
  const errEl = el('div', { className: 'cmdk__meta', style: { color: 'var(--danger)' }, text: '' });
  const canvas = el('canvas', 'graph-canvas');
  let xRange = 6;
  let yRange = 4;
  const rangeChip = el('span', { className: 'chip mono', text: `±${xRange} × ±${yRange}` });

  const drawGraph = () => {
    const w = canvas.clientWidth || 320;
    const h = canvas.clientHeight || 260;
    const dpr = Math.min(2, globalThis.devicePixelRatio || 1);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    const xMin = -xRange;
    const xMax = xRange;
    const yMin = -yRange;
    const yMax = yRange;
    rangeChip.textContent = `±${Number(xRange.toFixed(1))} × ±${Number(yRange.toFixed(1))}`;

    // Subtle unit grid
    ctx.strokeStyle = 'rgba(128, 140, 165, 0.14)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let gx = Math.ceil(xMin); gx <= Math.floor(xMax); gx++) {
      const px = ((gx - xMin) / (xMax - xMin)) * w;
      ctx.moveTo(px, 0); ctx.lineTo(px, h);
    }
    for (let gy = Math.ceil(yMin); gy <= Math.floor(yMax); gy++) {
      const py = h - ((gy - yMin) / (yMax - yMin)) * h;
      ctx.moveTo(0, py); ctx.lineTo(w, py);
    }
    ctx.stroke();

    // Principal axes + ticks
    ctx.strokeStyle = 'rgba(128, 140, 165, 0.48)';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2);
    ctx.moveTo(w / 2, 0); ctx.lineTo(w / 2, h);
    ctx.stroke();

    ctx.fillStyle = 'rgba(128, 140, 165, 0.78)';
    ctx.font = '10px ui-monospace, monospace';
    ctx.fillText(String(Number(xMin.toFixed(1))), 6, h / 2 - 4);
    ctx.fillText(String(Number(xMax.toFixed(1))), w - 22, h / 2 - 4);
    ctx.fillText(String(Number(yMax.toFixed(1))), w / 2 + 5, 12);
    ctx.fillText(String(Number(yMin.toFixed(1))), w / 2 + 5, h - 6);

    const src = fIn.value.trim();
    if (!src) {
      errEl.textContent = '';
      return;
    }

    const prevMode = SC.angleMode;
    SC.angleMode = 'RAD';
    let ast;
    try {
      ast = SC.compile(src);
      errEl.textContent = '';
    } catch (e) {
      SC.angleMode = prevMode;
      errEl.textContent = e?.message || 'Syntax error';
      return;
    }

    const accent = typeof globalThis.getComputedStyle === 'function'
      ? (globalThis.getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#2563eb')
      : '#2563eb';
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    let penDown = false;
    let prevPy = null;
    for (let px = 0; px <= w; px += 2) {
      const x = xMin + (px / w) * (xMax - xMin);
      const ev = SC.tryEvaluate(ast, { x });
      const y = ev && ev.ok ? ev.value : NaN;
      if (typeof y !== 'number' || !isFinite(y)) {
        penDown = false;
        prevPy = null;
        continue;
      }
      const py = h - ((y - yMin) / (yMax - yMin)) * h;
      // Asymptote discontinuity break
      if (penDown && prevPy !== null && Math.abs(py - prevPy) > h * 0.65) {
        penDown = false;
      }
      if (!penDown) {
        ctx.moveTo(px, py);
        penDown = true;
      } else {
        ctx.lineTo(px, py);
      }
      prevPy = py;
    }
    ctx.stroke();
    SC.angleMode = prevMode;
  };

  const zoomBar = el('div', 'row row--between row--wrap',
    rangeChip,
    el('div', 'row',
      el('button', { type: 'button', className: 'btn btn--xs', text: isZh() ? '放大 +' : 'Zoom +', onClick: () => { xRange = Math.max(1.5, xRange * 0.65); yRange = Math.max(1, yRange * 0.65); drawGraph(); } }),
      el('button', { type: 'button', className: 'btn btn--xs', text: isZh() ? '缩小 −' : 'Zoom −', onClick: () => { xRange = Math.min(60, xRange * 1.5); yRange = Math.min(40, yRange * 1.5); drawGraph(); } }),
      el('button', { type: 'button', className: 'btn btn--xs btn--ghost', text: isZh() ? '重置' : 'Reset', onClick: () => { xRange = 6; yRange = 4; drawGraph(); } })
    )
  );

  const presets = el('div', 'chips chips--scroll',
    ...['sin(x)', 'x^2 - 2', '1/x', 'tan(x)', 'cos(x) * x'].map((fn) => el('button', {
      type: 'button',
      className: 'chip mono',
      text: fn,
      onClick: () => { fIn.value = fn; drawGraph(); }
    }))
  );

  fIn.addEventListener('input', drawGraph);
  if (typeof globalThis.ResizeObserver === 'function') {
    const ro = new globalThis.ResizeObserver(() => drawGraph());
    try { ro.observe(canvas); } catch (_) {}
  }
  if (typeof globalThis.requestAnimationFrame === 'function') {
    globalThis.requestAnimationFrame(() => setTimeout(drawGraph, 20));
  } else {
    setTimeout(drawGraph, 30);
  }

  return el('div', 'card card--pad stack',
    el('div', 'row', el('strong', { text: 'y =' }), fIn),
    presets,
    zoomBar,
    errEl,
    canvas
  );
}

function renderConvertersPane() {
  const SC = getSciCalc();
  const baseIn = el('input', { type: 'text', className: 'input mono', value: '255' });
  const baseSel = el('select', 'select', ...['DEC', 'HEX', 'BIN', 'OCT'].map((b) => el('option', { value: b, text: b })));
  const out = el('div', 'stack');

  const update = () => {
    clear(out);
    let val = null;
    try {
      val = SC.parseBase(baseIn.value.trim() || '0', SC.BASES[baseSel.value] || 10);
    } catch (_) {
      val = null;
    }
    if (val === null) {
      out.appendChild(el('span', { className: 'cmdk__meta', text: st('math_invalid_base') }));
      return;
    }
    for (const [k, b] of Object.entries(SC.BASES)) {
      out.appendChild(el('div', 'kv-row', el('strong', { text: k }), el('span', { className: 'mono', text: SC.toBase(val, b) })));
    }
  };
  baseIn.addEventListener('input', update);
  baseSel.addEventListener('change', update);
  update();

  // Scientific Unit Converter (Length / Mass / Temp / Speed)
  const UNITS = {
    length: { label: isZh() ? '长度' : 'Length', units: { m: 1, km: 1000, cm: 0.01, mm: 0.001, in: 0.0254, ft: 0.3048, mi: 1609.344 } },
    mass: { label: isZh() ? '质量' : 'Mass', units: { kg: 1, g: 0.001, mg: 1e-6, lb: 0.45359237, oz: 0.0283495231 } },
    speed: { label: isZh() ? '速度' : 'Speed', units: { 'm/s': 1, 'km/h': 1 / 3.6, mph: 0.44704 } },
    temp: { label: isZh() ? '温度' : 'Temperature', units: { '°C': 1, '°F': 1, K: 1 } }
  };

  let cat = 'length';
  const catSel = el('select', 'select', ...Object.entries(UNITS).map(([k, v]) => el('option', { value: k, text: v.label })));
  const uValIn = el('input', { type: 'number', className: 'input mono', value: '1' });
  const uFromSel = el('select', 'select');
  const uOutEl = el('div', 'stack');

  const populateUnitOpts = () => {
    clear(uFromSel);
    for (const uKey of Object.keys(UNITS[cat].units)) {
      uFromSel.appendChild(el('option', { value: uKey, text: uKey }));
    }
  };
  const updateUnits = () => {
    clear(uOutEl);
    const v = Number(uValIn.value);
    if (!Number.isFinite(v)) {
      uOutEl.appendChild(el('span', { className: 'cmdk__meta', text: st('math_invalid_base') }));
      return;
    }
    const from = uFromSel.value;
    if (cat === 'temp') {
      const c = from === '°F' ? (v - 32) * (5 / 9) : (from === 'K' ? v - 273.15 : v);
      for (const [lbl, val] of [['°C', c], ['°F', c * (9 / 5) + 32], ['K', c + 273.15]]) {
        uOutEl.appendChild(el('div', 'kv-row', el('strong', { text: lbl }), el('span', { className: 'mono', text: Number(val.toFixed(4)).toString() })));
      }
      return;
    }
    const factors = UNITS[cat].units;
    const baseVal = v * (factors[from] || 1);
    for (const [k, factor] of Object.entries(factors)) {
      const converted = baseVal / factor;
      uOutEl.appendChild(el('div', 'kv-row', el('strong', { text: k }), el('span', { className: 'mono', text: Number(converted.toPrecision(6)).toString() })));
    }
  };
  catSel.addEventListener('change', () => { cat = catSel.value; populateUnitOpts(); updateUnits(); });
  uValIn.addEventListener('input', updateUnits);
  uFromSel.addEventListener('change', updateUnits);
  populateUnitOpts();
  updateUnits();

  return el('div', 'stack',
    el('div', 'card card--pad stack',
      el('strong', { text: isZh() ? '进制转换器' : 'Base-N Converter' }),
      el('div', 'row', baseIn, baseSel),
      out
    ),
    el('div', 'card card--pad stack',
      el('strong', { text: isZh() ? '物理单位换算' : 'Unit Converter' }),
      el('div', 'row row--wrap', catSel, uValIn, uFromSel),
      uOutEl
    )
  );
}

let casExprStr = '12 N * 4.5 m';

function renderCasPane() {
  const zh = isZh();
  const client = getComputeClient();
  const root = el('div', 'card card--pad stack');
  const inp = el('input', {
    type: 'text',
    className: 'input mono',
    value: casExprStr,
    'data-testid': 'cas-input',
    placeholder: zh ? '输入符号、微积分、矩阵、分数或单位表达式' : 'Symbolic, calculus, matrix, fraction, or SI unit expression'
  });
  const evalBtn = el('button', {
    type: 'button',
    className: 'btn btn--primary',
    'data-testid': 'cas-eval-btn',
    text: zh ? '计算' : 'Evaluate'
  });
  const workerBadge = el('span', {
    className: 'chip',
    'data-testid': 'cas-worker-badge',
    text: client.isWorkerActive() ? 'Worker Ready' : 'Compute Worker'
  });
  const outEl = el('div', { className: 'stack', 'data-testid': 'cas-output' });

  let evalSeq = 0;
  let activeCtrl = null;
  const runCas = async () => {
    const src = inp.value.trim();
    casExprStr = inp.value;
    if (!src) {
      clear(outEl);
      return;
    }
    const seq = ++evalSeq;
    try { activeCtrl?.abort(); } catch (_) {}
    activeCtrl = typeof AbortController === 'function' ? new AbortController() : null;
    try {
      const res = await client.casEval(src, activeCtrl?.signal);
      if (seq !== evalSeq) return;
      clear(outEl);
      workerBadge.textContent = client.isWorkerActive() ? 'Worker Active' : 'Sync Fallback';
      if (!res || !res.ok) {
        outEl.appendChild(el('span', { className: 'cmdk__meta', text: res?.formatted || (zh ? '无法解析表达式' : 'Unsupported expression') }));
        return;
      }
      outEl.appendChild(el('div', 'kv-row', el('strong', { text: zh ? '结果' : 'Result' }), el('span', { className: 'mono', text: res.formatted })));
      if (res.exact && res.exact !== res.formatted) {
        outEl.appendChild(el('div', 'kv-row', el('strong', { text: zh ? '精确值' : 'Exact' }), el('span', { className: 'mono', text: res.exact })));
      }
      if (res.unit) {
        outEl.appendChild(el('div', 'kv-row', el('strong', { text: zh ? '量纲' : 'Unit' }), el('span', { className: 'mono', text: res.unit })));
      }
    } catch (err) {
      if (err?.name === 'AbortError') return;
      clear(outEl);
      outEl.appendChild(el('span', { className: 'cmdk__meta', text: err?.message || 'Error' }));
    }
  };

  evalBtn.addEventListener('click', runCas);
  inp.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); runCas(); }
  });

  const EXAMPLES = [
    '12 N * 4.5 m',
    'diff(3x^2 + 2x, x)',
    'integrate(x^2, x, 0, 3)',
    'solve(x^2 - 5x + 6 = 0, x)',
    'det([[1,2],[3,4]])',
    '1/3 + 1/6'
  ];
  const exRow = el('div', 'row row--wrap', ...EXAMPLES.map((ex) => el('button', {
    type: 'button',
    className: 'btn btn--ghost',
    text: ex,
    onClick: () => { inp.value = ex; runCas(); }
  })));

  root.appendChild(el('div', 'row', el('strong', { text: zh ? '符号微积分与 SI 单位实验室' : 'Symbolic CAS & SI Units' }), workerBadge));
  root.appendChild(el('div', 'row', inp, evalBtn));
  root.appendChild(outEl);
  root.appendChild(exRow);
  runCas();
  return root;
}

export function renderMathLabStudio() {
  const root = el('div', 'stack');
  const slot = el('div', 'stack');
  const draw = () => {
    clear(slot);
    if (mathTab === 'calc') slot.appendChild(renderCalcPane());
    else if (mathTab === 'solver') slot.appendChild(renderSolverPane());
    else if (mathTab === 'graph') slot.appendChild(renderGrapherPane());
    else if (mathTab === 'cas') slot.appendChild(renderCasPane());
    else slot.appendChild(renderConvertersPane());
  };

  const tabIds = ['calc', 'solver', 'graph', 'conv', 'cas'];
  const tabs = el('div', 'seg', ...[
    ['calc', isZh() ? '科学计算器' : 'Calculator'],
    ['solver', isZh() ? '方程求解' : 'Solver'],
    ['graph', isZh() ? '函数绘图' : 'Grapher'],
    ['conv', isZh() ? '进制换算' : 'Base-N'],
    ['cas', isZh() ? '符号与单位' : 'CAS & Units']
  ].map(([id, lbl]) => el('button', {
    type: 'button',
    className: `seg__btn${mathTab === id ? ' is-active' : ''}`,
    'data-testid': `math-tab-${id}`,
    text: lbl,
    onClick: () => {
      mathTab = id;
      Array.from(tabs.children).forEach((b, i) => b.classList.toggle('is-active', tabIds[i] === id));
      draw();
    }
  })));

  root.appendChild(tabs);
  root.appendChild(slot);
  draw();
  return root;
}
