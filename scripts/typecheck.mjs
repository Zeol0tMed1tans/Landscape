/**
 * @fileoverview Zero-dependency Static Contract Analyzer & Syntax Gate for Noema ES codebase.
 * Verifies:
 *  1) V8 syntax check (`node --check`) on every JS/MJS module & server.js
 *  2) All relative ES `import { sym }` resolve to real exported symbols
 *  3) All `store.*` / `u.*` / `sync.*` / `calc.*` calls match exported APIs in `src/engines/*.js`
 *  4) Zero `HTMLCollection.<arrayMethod>` (.children.slice etc.) hazards
 *  5) Zero unsafe DOM/eval sinks (.innerHTML, .outerHTML, document.write, eval(, new Function()
 */
import { execFileSync } from 'node:child_process';
import esbuild from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'src');

/**
 * Strip comments and string/template/regex literals so regex static checks never false-trigger.
 * Preserves newlines so line numbers stay accurate.
 * @param {string} src
 * @returns {string}
 */
export function stripStringsAndComments(src) {
  let out = '';
  let i = 0;
  const n = src.length;
  let prevNonSpace = ';';
  let prevIdent = '';
  const REGEX_KW = new Set(['return', 'case', 'throw', 'yield', 'await', 'typeof', 'void', 'delete', 'in', 'instanceof', 'of', 'else', 'do', 'new']);

  const canStartRegex = () => /[=(:,[!&|?{};~+\-*/^%<>]/.test(prevNonSpace) || prevNonSpace === '\n' || (prevNonSpace === 'W' && REGEX_KW.has(prevIdent));

  function scanTemplate() {
    i++;
    out += '""';
    while (i < n) {
      if (src[i] === '\\' && i + 1 < n) { i += 2; continue; }
      if (src[i] === '$' && src[i + 1] === '{') {
        i += 2;
        out += ' ';
        prevNonSpace = '{';
        prevIdent = '';
        scanCode(1);
        out += ' ';
        continue;
      }
      if (src[i] === '`') { i++; break; }
      if (src[i] === '\n') out += '\n';
      i++;
    }
    prevNonSpace = '"';
    prevIdent = '';
  }

  function scanCode(braceDepth) {
    while (i < n && braceDepth > 0) {
      const c = src[i];
      const next = src[i + 1];

      if (c === '/' && next === '/') {
        i += 2;
        while (i < n && src[i] !== '\n') i++;
        continue;
      }
      if (c === '/' && next === '*') {
        i += 2;
        while (i < n && !(src[i] === '*' && src[i + 1] === '/')) {
          if (src[i] === '\n') out += '\n';
          i++;
        }
        i += 2;
        continue;
      }
      if (c === '\'' || c === '"') {
        const q = c;
        i++;
        while (i < n && src[i] !== q) {
          if (src[i] === '\\' && i + 1 < n) i += 2;
          else { if (src[i] === '\n') out += '\n'; i++; }
        }
        i++;
        out += '""';
        prevNonSpace = '"';
        continue;
      }
      if (c === '`') {
        scanTemplate();
        continue;
      }
      if (c === '/' && canStartRegex()) {
        i++;
        let inClass = false;
        while (i < n) {
          if (src[i] === '\\' && i + 1 < n) { i += 2; continue; }
          if (src[i] === '[') inClass = true;
          else if (src[i] === ']') inClass = false;
          else if (src[i] === '/' && !inClass) { i++; break; }
          if (src[i] === '\n') break;
          i++;
        }
        while (i < n && /[a-z]/i.test(src[i])) i++;
        out += '/_/';
        prevNonSpace = '/';
        continue;
      }
      if (c === '{') {
        braceDepth++;
      } else if (c === '}') {
        braceDepth--;
        if (braceDepth === 0) {
          i++;
          prevNonSpace = '}';
          prevIdent = '';
          return;
        }
      }

      out += c;
      if (/[A-Za-z0-9_$]/.test(c)) {
        prevIdent = prevNonSpace === 'W' ? prevIdent + c : c;
        prevNonSpace = 'W';
      } else if (!/\s/.test(c)) {
        prevIdent = '';
        prevNonSpace = c;
      } else if (c === '\n' && !/[.,([{]/.test(prevNonSpace)) {
        prevIdent = '';
        prevNonSpace = '\n';
      }
      i++;
    }
  }

  scanCode(Number.POSITIVE_INFINITY);
  return out;
}

function listFiles(dir, exts) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    if (ent.name === 'vendor' || ent.name === '.data' || ent.name === '.git') continue;
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) out.push(...listFiles(full, exts));
    else if (exts.some((ext) => ent.name.endsWith(ext))) out.push(full);
  }
  return out.sort();
}

const JS_KEYWORDS = new Set([
  'if', 'else', 'for', 'while', 'do', 'switch', 'case', 'default', 'break', 'continue',
  'return', 'throw', 'try', 'catch', 'finally', 'function', 'class', 'extends', 'new',
  'super', 'import', 'export', 'from', 'as', 'const', 'let', 'var', 'typeof', 'void',
  'delete', 'in', 'instanceof', 'of', 'await', 'yield', 'with', 'debugger', 'async',
  'static', 'get', 'set'
]);

const STANDARD_GLOBALS = new Set([
  'Array', 'Object', 'Number', 'String', 'Boolean', 'Symbol', 'BigInt', 'Math', 'Date',
  'RegExp', 'Error', 'TypeError', 'RangeError', 'SyntaxError', 'ReferenceError', 'URIError',
  'JSON', 'Promise', 'Set', 'Map', 'WeakSet', 'WeakMap', 'URL', 'URLSearchParams', 'Intl',
  'Reflect', 'Proxy', 'Uint8Array', 'Uint16Array', 'Uint32Array', 'Int8Array', 'Int16Array',
  'Int32Array', 'Float32Array', 'Float64Array', 'Uint8ClampedArray', 'ArrayBuffer', 'DataView',
  'TextEncoder', 'TextDecoder', 'AbortController', 'AbortSignal', 'Event', 'CustomEvent',
  'KeyboardEvent', 'MouseEvent', 'PointerEvent', 'InputEvent', 'FocusEvent', 'Blob', 'File',
  'FileReader', 'FormData', 'Headers', 'Request', 'Response', 'Image', 'Audio', 'AudioContext',
  'webkitAudioContext', 'BroadcastChannel', 'MutationObserver', 'ResizeObserver',
  'IntersectionObserver', 'Worker', 'XMLHttpRequest', 'DOMParser', 'Path2D', 'OffscreenCanvas',
  'parseInt', 'parseFloat', 'isNaN', 'isFinite', 'encodeURIComponent', 'decodeURIComponent',
  'encodeURI', 'decodeURI', 'escape', 'unescape', 'atob', 'btoa', 'fetch', 'alert', 'confirm',
  'prompt', 'setTimeout', 'clearTimeout', 'setInterval', 'clearInterval',
  'requestAnimationFrame', 'cancelAnimationFrame', 'requestIdleCallback', 'cancelIdleCallback',
  'queueMicrotask', 'structuredClone', 'matchMedia', 'getComputedStyle', 'postMessage',
  'scrollTo', 'scrollBy', 'print', 'open', 'close', 'focus', 'blur', 'createImageBitmap',
  'Option', 'EventSource', 'DOMException', 'performance', 'MessageChannel', 'MessageEvent',
  'eval', 'Function', 'globalThis', 'window', 'document', 'navigator', 'console', 'self'
]);

function addPatternNames(pat, set) {
  const s = pat.trim();
  if (!s) return;
  if (/^[A-Za-z_$][A-Za-z0-9_$]*$/.test(s)) {
    set.add(s);
    return;
  }
  // Extract identifiers inside destructuring { a, b: c = 1, ...rest } or [a, b = 1, ...r]
  let depth = 0;
  let i = 0;
  while (i < s.length) {
    const ch = s[i];
    if (ch === '{' || ch === '[' || ch === '(') { depth++; i++; continue; }
    if (ch === '}' || ch === ']' || ch === ')') { depth--; i++; continue; }
    if (ch === '=' && depth === 1) {
      // Skip default expression until comma or closing bracket at depth 1
      i++;
      while (i < s.length && !(depth === 1 && (s[i] === ',' || s[i] === '}' || s[i] === ']'))) {
        if (s[i] === '{' || s[i] === '[' || s[i] === '(') depth++;
        else if (s[i] === '}' || s[i] === ']' || s[i] === ')') {
          if (depth === 1) break;
          depth--;
        }
        i++;
      }
      continue;
    }
    if (/[A-Za-z_$]/.test(ch)) {
      let j = i + 1;
      while (j < s.length && /[A-Za-z0-9_$]/.test(s[j])) j++;
      const ident = s.slice(i, j);
      let k = j;
      while (k < s.length && /\s/.test(s[k])) k++;
      if (s[k] === ':' && depth >= 1) {
        // Property key `a: alias` -> skip key, next identifier is alias
        i = k + 1;
        continue;
      }
      set.add(ident);
      i = j;
      continue;
    }
    i++;
  }
}

function collectDeclaredIdentifiers(clean) {
  const decl = new Set();
  // 1. Named/default/namespace imports
  for (const m of clean.matchAll(/\bimport\s+([\s\S]*?)\s+from\b/g)) {
    const clause = m[1];
    const braceM = clause.match(/\{([^}]*)\}/);
    if (braceM) {
      for (const p of braceM[1].split(',')) {
        const t = p.trim();
        if (!t) continue;
        const am = t.match(/^[A-Za-z0-9_$]+\s+as\s+([A-Za-z0-9_$]+)$/);
        decl.add(am ? am[1] : t);
      }
    }
    const nsM = clause.match(/\*\s+as\s+([A-Za-z0-9_$]+)/);
    if (nsM) decl.add(nsM[1]);
    const lead = clause.replace(/\{[^}]*\}|\*\s+as\s+[A-Za-z0-9_$]+/g, '').replace(/,/g, ' ').trim();
    if (lead && /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(lead)) decl.add(lead);
  }
  // 2. Functions & Classes
  for (const m of clean.matchAll(/\b(?:function\s*\*?|class)\s+([A-Za-z_$][A-Za-z0-9_$]*)/g)) {
    decl.add(m[1]);
  }
  // 3. catch (err) & single-ident arrows `x =>`
  for (const m of clean.matchAll(/\bcatch\s*\(\s*([A-Za-z_$][A-Za-z0-9_$]*)\s*\)/g)) decl.add(m[1]);
  for (const m of clean.matchAll(/([A-Za-z_$][A-Za-z0-9_$]*)\s*=>/g)) {
    if (!JS_KEYWORDS.has(m[1])) decl.add(m[1]);
  }
  const addParamList = (paramStr) => {
    let depth = 0;
    let partStart = 0;
    const handlePart = (rawPart) => {
      let p = rawPart.trim();
      if (!p) return;
      if (p.startsWith('...')) p = p.slice(3).trim();
      // Strip top-level `= defaultExpr`
      let d = 0;
      let eqIdx = -1;
      for (let k = 0; k < p.length; k++) {
        const ch = p[k];
        if (ch === '{' || ch === '[' || ch === '(') d++;
        else if (ch === '}' || ch === ']' || ch === ')') d--;
        else if (ch === '=' && d === 0 && p[k + 1] !== '>') { eqIdx = k; break; }
      }
      if (eqIdx >= 0) p = p.slice(0, eqIdx).trim();
      addPatternNames(p, decl);
    };
    for (let k = 0; k < paramStr.length; k++) {
      const ch = paramStr[k];
      if (ch === '{' || ch === '[' || ch === '(') depth++;
      else if (ch === '}' || ch === ']' || ch === ')') depth--;
      else if (ch === ',' && depth === 0) {
        handlePart(paramStr.slice(partStart, k));
        partStart = k + 1;
      }
    }
    handlePart(paramStr.slice(partStart));
  };
  // 3b. `function (...)`, parenthesized arrows `(a, b) =>`, and method shorthands `foo(a, b) {`
  for (const m of clean.matchAll(/\bfunction\s*\*?(?:\s+[A-Za-z_$][A-Za-z0-9_$]*)?\s*\(/g)) {
    const openIdx = clean.indexOf('(', m.index);
    const closeIdx = findMatchingParen(clean, openIdx);
    if (closeIdx > openIdx) addParamList(clean.slice(openIdx + 1, closeIdx));
  }
  for (let k = 0; k < clean.length; k++) {
    if (clean[k] !== '(') continue;
    const closeIdx = findMatchingParen(clean, k);
    if (closeIdx <= k) continue;
    const after = clean.slice(closeIdx + 1);
    if (/^\s*=>/.test(after)) {
      addParamList(clean.slice(k + 1, closeIdx));
      continue;
    }
    if (/^\s*\{/.test(after)) {
      const before = clean.slice(Math.max(0, k - 64), k);
      const idM = before.match(/([A-Za-z_$][A-Za-z0-9_$]*)\s*$/);
      if (idM && !JS_KEYWORDS.has(idM[1])) {
        addParamList(clean.slice(k + 1, closeIdx));
      }
    }
  }
  // 4. const / let / var declarators (handles multi-declarator commas, skipping initializers)
  const varRe = /\b(?:const|let|var)\s+/g;
  let vm;
  while ((vm = varRe.exec(clean)) !== null) {
    let idx = vm.index + vm[0].length;
    let depth = 0;
    while (idx < clean.length) {
      let patStart = idx;
      while (idx < clean.length) {
        const c = clean[idx];
        if (c === '{' || c === '[' || c === '(') depth++;
        else if (c === '}' || c === ']' || c === ')') depth--;
        else if (depth === 0 && (c === '=' || c === ',' || c === ';')) break;
        else if (depth === 0 && clean.slice(idx).match(/^(?:of|in)\b/) && (idx === patStart || /\s/.test(clean[idx - 1]))) break;
        idx++;
      }
      addPatternNames(clean.slice(patStart, idx), decl);
      if (clean[idx] === '=') {
        idx++;
        while (idx < clean.length) {
          const c = clean[idx];
          if (c === '{' || c === '[' || c === '(') depth++;
          else if (c === '}' || c === ']' || c === ')') {
            if (depth === 0) break;
            depth--;
          } else if (depth === 0 && (c === ',' || c === ';')) break;
          idx++;
        }
      }
      if (clean[idx] === ',') {
        idx++;
        while (idx < clean.length && /\s/.test(clean[idx])) idx++;
        continue;
      }
      break;
    }
  }
  return decl;
}

function findMatchingParen(str, openIdx) {
  let depth = 0;
  for (let i = openIdx; i < str.length; i++) {
    if (str[i] === '(') depth++;
    else if (str[i] === ')') {
      depth--;
      if (depth === 0) return i;
    }
  }
  return -1;
}

function findUndeclaredBareCalls(clean) {
  const decl = collectDeclaredIdentifiers(clean);
  const issues = [];
  const callRe = /(^|[^\w$.])([A-Za-z_$][A-Za-z0-9_$]*)\s*\(/gm;
  let m;
  while ((m = callRe.exec(clean)) !== null) {
    const prefix = m[1];
    const name = m[2];
    if (JS_KEYWORDS.has(name) || STANDARD_GLOBALS.has(name) || decl.has(name)) continue;
    // Skip `obj?.method(`
    const startIdx = m.index + prefix.length;
    if (clean.slice(Math.max(0, startIdx - 2), startIdx) === '?.') continue;
    // Skip `case foo(` or object/class method declaration `foo(...) {` or `(...) =>`
    const openParenIdx = clean.indexOf('(', startIdx);
    const closeParenIdx = findMatchingParen(clean, openParenIdx);
    if (closeParenIdx > 0) {
      const after = clean.slice(closeParenIdx + 1).match(/^\s*(\{|=>)/);
      if (after) continue;
    }
    const lineNo = clean.slice(0, startIdx).split('\n').length;
    issues.push({ name, lineNo });
  }
  return issues;
}

function collectExports(code) {
  const clean = stripStringsAndComments(code);
  const exports = new Set();
  for (const m of clean.matchAll(/^\s*export\s+(?:async\s+)?(?:function|class|const|let|var)\s+([A-Za-z0-9_$]+)/gm)) {
    exports.add(m[1]);
  }
  for (const m of clean.matchAll(/^\s*export\s+\{([^}]+)\}/gm)) {
    for (const part of m[1].split(',')) {
      const tk = part.trim();
      if (!tk) continue;
      const asMatch = tk.match(/^[A-Za-z0-9_$]+\s+as\s+([A-Za-z0-9_$]+)$/);
      exports.add(asMatch ? asMatch[1] : tk);
    }
  }
  if (/^\s*export\s+default\b/m.test(clean)) exports.add('default');
  return exports;
}

function collectEngineProps(filePath, objNames) {
  const clean = stripStringsAndComments(fs.readFileSync(filePath, 'utf8'));
  const props = new Set();
  for (const name of objNames) {
    const re = new RegExp(`\\b${name}\\.([A-Za-z0-9_$]+)\\s*=`, 'g');
    for (const m of clean.matchAll(re)) props.add(m[1]);
  }
  return props;
}

export function runTypecheck() {
  const errors = [];
  const srcFiles = listFiles(SRC, ['.js', '.ts']).filter((f) => !f.endsWith('.d.ts'));
  const rootMjs = [
    path.join(ROOT, 'server.js'),
    ...listFiles(path.join(ROOT, 'scripts'), ['.mjs'])
  ].filter((p) => fs.existsSync(p));

  const transpiledCache = new Map();
  const loadCheckedCode = (filePath) => {
    const abs = path.resolve(filePath);
    if (transpiledCache.has(abs)) return transpiledCache.get(abs);
    const raw = fs.readFileSync(abs, 'utf8');
    if (!abs.endsWith('.ts')) {
      transpiledCache.set(abs, raw);
      return raw;
    }
    try {
      const res = esbuild.transformSync(raw, { loader: 'ts', format: 'esm', target: 'es2022' });
      transpiledCache.set(abs, res.code);
      return res.code;
    } catch (e) {
      errors.push(`TS transform error in ${path.relative(ROOT, abs)}: ${e.message}`);
      transpiledCache.set(abs, '');
      return '';
    }
  };

  // 1. V8 Syntax Check across JS/MJS & esbuild TS syntax + strict tsc --noEmit
  for (const f of [...srcFiles.filter((p) => p.endsWith('.js')), ...rootMjs]) {
    try {
      execFileSync(process.execPath, ['--check', f], { stdio: 'pipe' });
    } catch (e) {
      errors.push(`Syntax error in ${path.relative(ROOT, f)}: ${e.stderr?.toString() || e.message}`);
    }
  }
  const tscBin = path.join(ROOT, 'node_modules/typescript/bin/tsc');
  if (fs.existsSync(tscBin)) {
    try {
      execFileSync(process.execPath, [tscBin, '--noEmit', '-p', path.join(ROOT, 'tsconfig.json')], { cwd: ROOT, stdio: 'pipe' });
    } catch (e) {
      const out = (e.stdout?.toString() || '') + (e.stderr?.toString() || '');
      errors.push(`tsc --noEmit failed:\n${out.trim() || e.message}`);
    }
  } else {
    errors.push('Missing typescript compiler at node_modules/typescript/bin/tsc');
  }

  // 2. Build module export table
  const exportMap = new Map();
  for (const f of srcFiles) {
    exportMap.set(path.resolve(f), collectExports(loadCheckedCode(f)));
  }

  // 3. Engine property contracts extracted from all 6 src/engines/*.js
  const engineProps = {
    store: collectEngineProps(path.join(SRC, 'engines/store.js'), ['Store']),
    sync: collectEngineProps(path.join(SRC, 'engines/sync.js'), ['SYNC']),
    u: collectEngineProps(path.join(SRC, 'engines/util.js'), ['U']),
    calc: collectEngineProps(path.join(SRC, 'engines/calc.js'), ['CALC']),
    shsidGpa: collectEngineProps(path.join(SRC, 'engines/shsid-gpa.js'), ['G']),
    scicalc: collectEngineProps(path.join(SRC, 'engines/scicalc.js'), ['SC'])
  };

  // Standard built-in properties allowed on objects if needed
  const BUILTINS = new Set(['toString', 'valueOf', 'hasOwnProperty']);
  const ARRAY_METHODS = ['slice', 'map', 'filter', 'forEach', 'find', 'some', 'every', 'reduce', 'flatMap'];
  const HTMLCOL_RE = new RegExp(`\\.(?:children|getElementsBy(?:ClassName|TagName))\\s*\\.\\s*(?:${ARRAY_METHODS.join('|')})\\s*\\(`, 'g');

  for (const f of srcFiles) {
    const rel = path.relative(ROOT, f).replace(/\\/g, '/');
    const raw = loadCheckedCode(f);
    const clean = stripStringsAndComments(raw);

    // 3a. Verify relative named imports resolve
    const importRe = /^\s*import\s+\{([^}]+)\}\s+from\s+(['"][^'"]+['"])/gm;
    let im;
    while ((im = importRe.exec(raw)) !== null) {
      const spec = im[2].slice(1, -1);
      if (!spec.startsWith('.')) {
        errors.push(`${rel}: Disallowed bare external import "${spec}"`);
        continue;
      }
      const target = path.resolve(path.dirname(f), spec);
      const exps = exportMap.get(target);
      if (!exps) {
        errors.push(`${rel}: Missing import target "${spec}"`);
        continue;
      }
      for (const part of im[1].split(',')) {
        const tk = part.trim();
        if (!tk) continue;
        const asMatch = tk.match(/^([A-Za-z0-9_$]+)\s+as\s+[A-Za-z0-9_$]+$/);
        const origName = asMatch ? asMatch[1] : tk;
        if (!exps.has(origName)) {
          errors.push(`${rel}: Missing export "${origName}" in ${path.relative(ROOT, target)}`);
        }
      }
    }

    // 3b. Verify engine API calls on all 6 engines (Store, SYNC, CALC, U, SHSIDGPA, SCICALC)
    const checks = [
      { re: /\b(?:Store|store)\s*(?:\?\.|\.)\s*([A-Za-z0-9_$]+)\s*(?:\?\.\s*)?\(/g, props: engineProps.store, label: 'Store', file: 'src/engines/store.js' },
      { re: /\b(?:SYNC|sync)\s*(?:\?\.|\.)\s*([A-Za-z0-9_$]+)\s*(?:\?\.\s*)?\(/g, props: engineProps.sync, label: 'SYNC', file: 'src/engines/sync.js' },
      { re: /\b(?:CALC|calc)\s*(?:\?\.|\.)\s*([A-Za-z0-9_$]+)\s*(?:\?\.\s*)?\(/g, props: engineProps.calc, label: 'CALC', file: 'src/engines/calc.js' },
      { re: /\b(?:U|u)\s*(?:\?\.|\.)\s*([A-Za-z0-9_$]+)\s*(?:\?\.\s*)?\(/g, props: engineProps.u, label: 'U', file: 'src/engines/util.js' },
      { re: /\bSHSIDGPA\s*(?:\?\.|\.)\s*([A-Za-z0-9_$]+)\s*(?:\?\.\s*)?\(/g, props: engineProps.shsidGpa, label: 'SHSIDGPA', file: 'src/engines/shsid-gpa.js' },
      { re: /\bSCICALC\s*(?:\?\.|\.)\s*([A-Za-z0-9_$]+)\s*(?:\?\.\s*)?\(/g, props: engineProps.scicalc, label: 'SCICALC', file: 'src/engines/scicalc.js' }
    ];
    if (/\bgetShsidGpa\b/.test(clean)) {
      checks.push({ re: /\bG\s*(?:\?\.|\.)\s*([A-Za-z0-9_$]+)\s*(?:\?\.\s*)?\(/g, props: engineProps.shsidGpa, label: 'SHSIDGPA', file: 'src/engines/shsid-gpa.js' });
    }
    if (/\bgetSciCalc\b/.test(clean)) {
      checks.push({ re: /\bSC\s*(?:\?\.|\.)\s*([A-Za-z0-9_$]+)\s*(?:\?\.\s*)?\(/g, props: engineProps.scicalc, label: 'SCICALC', file: 'src/engines/scicalc.js' });
    }
    for (const chk of checks) {
      if (rel === chk.file) continue;
      for (const m of clean.matchAll(chk.re)) {
        const prop = m[1];
        if (!chk.props.has(prop) && !BUILTINS.has(prop)) {
          errors.push(`${rel}: Unknown ${chk.label} method ".${prop}()"`);
        }
      }
    }

    // 3c. HTMLCollection hazard check
    for (const m of clean.matchAll(HTMLCOL_RE)) {
      errors.push(`${rel}: HTMLCollection array-method hazard "${m[0]}" — wrap in Array.from(...) first`);
    }

    // 3d. Unsafe DOM / code execution sinks
    if (/\.(?:innerHTML|outerHTML)\s*=/.test(clean) || /\bdocument\.write\s*\(/.test(clean)) {
      errors.push(`${rel}: Disallowed HTML sink (.innerHTML/.outerHTML/document.write)`);
    }
    if (/\beval\s*\(/.test(clean) || /\bnew\s+Function\s*\(/.test(clean)) {
      errors.push(`${rel}: Disallowed dynamic execution sink (eval / new Function)`);
    }

    // 3e. Undeclared bare function call detector (catches missing imports / ReferenceErrors)
    for (const hit of findUndeclaredBareCalls(clean)) {
      errors.push(`${rel}:${hit.lineNo}: Potentially undeclared bare call "${hit.name}()"`);
    }
  }

  return {
    checkedFiles: srcFiles.length + rootMjs.length,
    engineSymbols: {
      Store: engineProps.store.size,
      SYNC: engineProps.sync.size,
      U: engineProps.u.size,
      CALC: engineProps.calc.size,
      SHSIDGPA: engineProps.shsidGpa.size,
      SCICALC: engineProps.scicalc.size
    },
    errors
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const res = runTypecheck();
  if (res.errors.length) {
    console.error('TYPECHECK FAILED:\n' + res.errors.map((e) => '  - ' + e).join('\n'));
    process.exit(1);
  }
  console.log(
    `TYPECHECK PASS (${res.checkedFiles} files verified; engine APIs: ` +
    `Store=${res.engineSymbols.Store}, SYNC=${res.engineSymbols.SYNC}, U=${res.engineSymbols.U}, ` +
    `CALC=${res.engineSymbols.CALC}, SHSIDGPA=${res.engineSymbols.SHSIDGPA}, SCICALC=${res.engineSymbols.SCICALC}; ` +
    `0 HTMLCollection hazards, 0 unsafe sinks).`
  );
}
