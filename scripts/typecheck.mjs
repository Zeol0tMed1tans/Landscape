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

  while (i < n) {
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
      i++;
      out += '""';
      let depth = 0;
      while (i < n) {
        if (src[i] === '\\' && i + 1 < n) { i += 2; continue; }
        if (src[i] === '$' && src[i + 1] === '{') {
          depth++;
          i += 2;
          out += ' ';
          while (i < n && depth > 0) {
            if (src[i] === '{') depth++;
            else if (src[i] === '}') depth--;
            if (src[i] === '\n') out += '\n';
            i++;
          }
          continue;
        }
        if (src[i] === '`') { i++; break; }
        if (src[i] === '\n') out += '\n';
        i++;
      }
      prevNonSpace = '"';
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
  const srcJs = listFiles(SRC, ['.js']);
  const rootMjs = [
    path.join(ROOT, 'server.js'),
    ...listFiles(path.join(ROOT, 'scripts'), ['.mjs'])
  ].filter((p) => fs.existsSync(p));

  // 1. V8 Syntax Check across all source, scripts, and server.js
  for (const f of [...srcJs, ...rootMjs]) {
    try {
      execFileSync(process.execPath, ['--check', f], { stdio: 'pipe' });
    } catch (e) {
      errors.push(`Syntax error in ${path.relative(ROOT, f)}: ${e.stderr?.toString() || e.message}`);
    }
  }

  // 2. Build module export table
  const exportMap = new Map();
  for (const f of srcJs) {
    exportMap.set(path.resolve(f), collectExports(fs.readFileSync(f, 'utf8')));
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

  for (const f of srcJs) {
    const rel = path.relative(ROOT, f).replace(/\\/g, '/');
    const raw = fs.readFileSync(f, 'utf8');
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
  }

  return {
    checkedFiles: srcJs.length + rootMjs.length,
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
