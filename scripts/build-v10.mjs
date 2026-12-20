import assert from 'node:assert/strict';
import esbuild from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import vm from 'node:vm';
import zlib from 'node:zlib';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'src');
const APP = path.join(ROOT, 'app');
const DIST = path.join(APP, 'dist');

export const VERSION = 'V11.2.0-bridgewater';
export const BUILD = '2026-12-20.327-bridgewater';
export const SW_VERSION = 'bw-v1120-20261220327';

/* ------------------------------------------------------------------ */
/* 1. CSS @layer Compiler                                              */
/* ------------------------------------------------------------------ */
function stripCssComments(css) {
  let out = '';
  let inStr = '';
  for (let i = 0; i < css.length; i++) {
    const ch = css[i];
    if (inStr) {
      out += ch;
      if (ch === '\\' && i + 1 < css.length) { out += css[++i]; continue; }
      if (ch === inStr) inStr = '';
      continue;
    }
    if (ch === '"' || ch === "'") { inStr = ch; out += ch; continue; }
    if (ch === '/' && css[i + 1] === '*') {
      const end = css.indexOf('*/', i + 2);
      if (end < 0) break;
      i = end + 1;
      continue;
    }
    out += ch;
  }
  return out;
}

function minifyCss(css) {
  const noComments = stripCssComments(css);
  let out = '';
  let inStr = '';
  let prevSpace = false;
  for (let i = 0; i < noComments.length; i++) {
    const ch = noComments[i];
    if (inStr) {
      out += ch;
      if (ch === '\\' && i + 1 < noComments.length) { out += noComments[++i]; continue; }
      if (ch === inStr) inStr = '';
      continue;
    }
    if (ch === '"' || ch === "'") { inStr = ch; prevSpace = false; out += ch; continue; }
    if (/\s/.test(ch)) { prevSpace = true; continue; }
    if (ch === ';' && out.length > 0) {
      let j = i + 1;
      while (j < noComments.length && /\s/.test(noComments[j])) j++;
      if (noComments[j] === '}') continue;
    }
    if (prevSpace && out.length > 0 && !/[{}:;,]/.test(out[out.length - 1]) && !/[{};,]/.test(ch)) {
      out += ' ';
    }
    prevSpace = false;
    out += ch;
  }
  return out.trim();
}

function buildCss() {
  const styleDir = path.join(SRC, 'styles');
  const files = fs.readdirSync(styleDir).filter((f) => f.endsWith('.css')).sort();
  const parts = files.map((f) => {
    const raw = fs.readFileSync(path.join(styleDir, f), 'utf8');
    assert.equal(/!important\b/i.test(raw), false, `${f} must contain 0 !important declarations`);
    return minifyCss(raw);
  });
  const combined = parts.join('\n');
  const opens = (combined.match(/\{/g) || []).length;
  const closes = (combined.match(/\}/g) || []).length;
  assert.equal(opens, closes, `Balanced braces check failed: ${opens} vs ${closes}`);
  fs.mkdirSync(DIST, { recursive: true });
  fs.writeFileSync(path.join(DIST, 'v10.css'), combined + '\n', 'utf8');

  const notesDeskRaw = fs.readFileSync(path.join(SRC, 'notes-desk/notes-desk.css'), 'utf8');
  const notesCss = minifyCss(notesDeskRaw) + '\n';
  assert.equal(/!important\b/i.test(notesCss), false, 'notes-desk.css must contain 0 !important declarations');
  const ndOpens = (notesCss.match(/\{/g) || []).length;
  const ndCloses = (notesCss.match(/\}/g) || []).length;
  assert.equal(ndOpens, ndCloses, `Balanced braces check failed in notes-desk.css: ${ndOpens} vs ${ndCloses}`);
  fs.writeFileSync(path.join(DIST, 'notes-desk.css'), notesCss, 'utf8');

  const studyToolsRaw = fs.readFileSync(path.join(SRC, 'styles/lazy/study-tools.css'), 'utf8');
  const studyToolsCss = minifyCss(studyToolsRaw) + '\n';
  assert.equal(/!important\b/i.test(studyToolsCss), false, 'study-tools.css must contain 0 !important declarations');
  const stOpens = (studyToolsCss.match(/\{/g) || []).length;
  const stCloses = (studyToolsCss.match(/\}/g) || []).length;
  assert.equal(stOpens, stCloses, `Balanced braces check failed in study-tools.css: ${stOpens} vs ${stCloses}`);
  fs.writeFileSync(path.join(DIST, 'study-tools.css'), studyToolsCss, 'utf8');

  const paperRaw = fs.readFileSync(path.join(SRC, 'styles/lazy/paper-mode.css'), 'utf8');
  const paperCss = minifyCss(paperRaw) + '\n';
  assert.equal(/!important\b/i.test(paperCss), false, 'paper-mode.css must contain 0 !important declarations');
  assert.equal(/backdrop-filter\s*:\s*blur\(/i.test(paperCss), false, 'paper-mode.css must contain 0 backdrop-filter blur');
  const pmOpens = (paperCss.match(/\{/g) || []).length;
  const pmCloses = (paperCss.match(/\}/g) || []).length;
  assert.equal(pmOpens, pmCloses, `Balanced braces check failed in paper-mode.css: ${pmOpens} vs ${pmCloses}`);
  fs.writeFileSync(path.join(DIST, 'paper-mode.css'), paperCss, 'utf8');

  return { css: combined, notesCss, studyToolsCss, paperCss };
}

/* ------------------------------------------------------------------ */
/* 2. Comment/String-Aware JS Scanner, Safe Minifier & Source Maps v3  */
/* ------------------------------------------------------------------ */
const VLQ_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

function encodeVlq(val) {
  let vlq = val < 0 ? ((-val) << 1) + 1 : (val << 1);
  let out = '';
  do {
    let digit = vlq & 31;
    vlq >>>= 5;
    if (vlq > 0) digit |= 32;
    out += VLQ_CHARS[digit];
  } while (vlq > 0);
  return out;
}

/**
 * Strip comments and safe excess whitespace while preserving strings, templates, regexes,
 * and newlines (keeping ASI safe) and returning original 0-based line numbers for Source Maps.
 * @param {string} src
 * @returns {{ code: string, lineNums: number[] }}
 */
export function stripAndTrackLines(src) {
  const cleanSrc = src.replace(/\r\n/g, '\n');
  const rawLines = [];
  let cur = '';
  let curLine = 0;
  let lineNum = 0;
  let i = 0;
  const n = cleanSrc.length;
  let prevNonSpace = ';';
  let prevIdent = '';
  const REGEX_KW = new Set(['return', 'case', 'throw', 'yield', 'await', 'typeof', 'void', 'delete', 'in', 'instanceof', 'of', 'else', 'do', 'new']);

  const canStartRegex = () => /[=(:,[!&|?{};~+\-*/^%<>]/.test(prevNonSpace) || prevNonSpace === '\n' || (prevNonSpace === 'W' && REGEX_KW.has(prevIdent));
  const pushLine = () => {
    rawLines.push({ text: cur, origLine: curLine });
    cur = '';
    curLine = lineNum + 1;
  };

  function scanTemplate() {
    cur += cleanSrc[i++];
    while (i < n) {
      if (cleanSrc[i] === '\\' && i + 1 < n) {
        cur += cleanSrc[i] + cleanSrc[i + 1];
        i += 2;
        continue;
      }
      if (cleanSrc[i] === '$' && cleanSrc[i + 1] === '{') {
        cur += '${';
        i += 2;
        prevNonSpace = '{';
        prevIdent = '';
        scanBlock(1);
        continue;
      }
      if (cleanSrc[i] === '`') {
        cur += cleanSrc[i++];
        break;
      }
      if (cleanSrc[i] === '\n') { lineNum++; pushLine(); }
      else cur += cleanSrc[i];
      i++;
    }
    prevNonSpace = '`';
    prevIdent = '';
  }

  function scanBlock(braceDepth) {
    while (i < n && braceDepth > 0) {
      const c = cleanSrc[i];
      const next = cleanSrc[i + 1];

      if (c === '/' && next === '/') {
        i += 2;
        while (i < n && cleanSrc[i] !== '\n') i++;
        continue;
      }
      if (c === '/' && next === '*') {
        i += 2;
        while (i < n && !(cleanSrc[i] === '*' && cleanSrc[i + 1] === '/')) {
          if (cleanSrc[i] === '\n') { lineNum++; pushLine(); }
          i++;
        }
        i += 2;
        continue;
      }
      if (c === '\'' || c === '"') {
        const q = c;
        cur += cleanSrc[i++];
        while (i < n && cleanSrc[i] !== q) {
          if (cleanSrc[i] === '\\' && i + 1 < n) {
            cur += cleanSrc[i] + cleanSrc[i + 1];
            i += 2;
          } else {
            if (cleanSrc[i] === '\n') { lineNum++; pushLine(); }
            else cur += cleanSrc[i];
            i++;
          }
        }
        if (i < n) cur += cleanSrc[i++];
        prevNonSpace = q;
        continue;
      }
      if (c === '`') {
        scanTemplate();
        continue;
      }
      if (c === '/' && canStartRegex()) {
        cur += cleanSrc[i++];
        let inClass = false;
        while (i < n) {
          if (cleanSrc[i] === '\\' && i + 1 < n) {
            cur += cleanSrc[i] + cleanSrc[i + 1];
            i += 2;
            continue;
          }
          if (cleanSrc[i] === '[') inClass = true;
          else if (cleanSrc[i] === ']') inClass = false;
          else if (cleanSrc[i] === '/' && !inClass) { cur += cleanSrc[i++]; break; }
          if (cleanSrc[i] === '\n') break;
          cur += cleanSrc[i++];
        }
        while (i < n && /[a-z]/i.test(cleanSrc[i])) cur += cleanSrc[i++];
        prevNonSpace = '/';
        continue;
      }
      if (c === '{') {
        braceDepth++;
      } else if (c === '}') {
        braceDepth--;
        if (braceDepth === 0) {
          cur += cleanSrc[i++];
          prevNonSpace = '}';
          prevIdent = '';
          return;
        }
      }
      if (c === '\n') {
        lineNum++;
        pushLine();
        if (!/[.,([{]/.test(prevNonSpace)) {
          prevIdent = '';
          prevNonSpace = '\n';
        }
        i++;
        continue;
      }
      cur += c;
      if (/[A-Za-z0-9_$]/.test(c)) {
        prevIdent = prevNonSpace === 'W' ? prevIdent + c : c;
        prevNonSpace = 'W';
      } else if (!/\s/.test(c)) {
        prevIdent = '';
        prevNonSpace = c;
      }
      i++;
    }
  }

  scanBlock(Number.POSITIVE_INFINITY);
  rawLines.push({ text: cur, origLine: curLine });

  const outLines = [];
  const lineNums = [];
  for (const row of rawLines) {
    const trimmed = row.text.trim();
    if (!trimmed) continue;
    outLines.push(trimmed);
    lineNums.push(row.origLine);
  }
  return { code: outLines.join('\n'), lineNums };
}

/**
 * Find top-level import declarations outside strings & comments.
 * Supports named `{ a as b }`, namespace `* as ns`, default `Def`, and side-effect `'./x.js'`.
 */
function scanModuleImports(src) {
  const specs = [];
  const re = /^[ \t]*import\s+(?:(?:\*\s+as\s+[A-Za-z0-9_$]+|\{[\s\S]*?\}|[A-Za-z0-9_$]+)(?:\s*,\s*(?:\{[\s\S]*?\}|\*\s+as\s+[A-Za-z0-9_$]+))?\s+from\s+)?['"]([^'"]+)['"];?[ \t]*\r?\n?/gm;
  let m;
  while ((m = re.exec(src)) !== null) {
    specs.push(m[1]);
  }
  return specs;
}

function decodeVlqValue(str, posRef) {
  let shift = 0;
  let val = 0;
  while (posRef.i < str.length) {
    const idx = VLQ_CHARS.indexOf(str[posRef.i++]);
    if (idx < 0) break;
    val += (idx & 31) << shift;
    if ((idx & 32) === 0) {
      const neg = (val & 1) === 1;
      const mag = val >>> 1;
      return neg ? -mag : mag;
    }
    shift += 5;
  }
  return 0;
}

function buildLineRemapTable(mappings, totalGenLines) {
  const lines = String(mappings || '').split(';');
  const out = new Array(Math.max(totalGenLines, lines.length));
  let srcLine = 0;
  let lastKnown = 0;
  for (let l = 0; l < out.length; l++) {
    const segStr = lines[l] || '';
    if (!segStr) {
      out[l] = lastKnown;
      continue;
    }
    const pos = { i: 0 };
    let firstLineForRow = -1;
    while (pos.i < segStr.length) {
      if (segStr[pos.i] === ',') { pos.i++; continue; }
      decodeVlqValue(segStr, pos); // genCol
      if (pos.i < segStr.length && segStr[pos.i] !== ',') {
        decodeVlqValue(segStr, pos); // srcIdx
        srcLine += decodeVlqValue(segStr, pos);
        decodeVlqValue(segStr, pos); // srcCol
        if (firstLineForRow < 0) firstLineForRow = srcLine;
        if (pos.i < segStr.length && segStr[pos.i] !== ',') {
          decodeVlqValue(segStr, pos); // nameIdx
        }
      }
    }
    if (firstLineForRow >= 0) lastKnown = firstLineForRow;
    out[l] = lastKnown;
  }
  return out;
}

const tsTranspileCache = new Map();

function loadModuleSource(fileAbs) {
  const real = path.resolve(fileAbs);
  if (tsTranspileCache.has(real)) return tsTranspileCache.get(real);
  const raw = fs.readFileSync(real, 'utf8');
  if (!real.endsWith('.ts')) {
    const entry = { code: raw, lineRemap: null };
    tsTranspileCache.set(real, entry);
    return entry;
  }
  const relId = path.relative(SRC, real).replace(/\\/g, '/');
  const res = esbuild.transformSync(raw, {
    loader: 'ts',
    format: 'esm',
    target: 'es2022',
    sourcemap: 'external',
    sourcefile: relId,
    sourcesContent: false
  });
  const jsLineCount = res.code.split('\n').length;
  const mapObj = JSON.parse(res.map);
  const lineRemap = buildLineRemapTable(mapObj.mappings, jsLineCount);
  const entry = { code: res.code, lineRemap };
  tsTranspileCache.set(real, entry);
  return entry;
}

function resolveGraph(entryAbs, visited = new Set(), order = []) {
  const real = path.resolve(entryAbs);
  if (visited.has(real)) return order;
  visited.add(real);

  const { code } = loadModuleSource(real);
  for (const spec of scanModuleImports(code)) {
    const target = path.resolve(path.dirname(real), spec);
    resolveGraph(target, visited, order);
  }
  order.push(real);
  return order;
}

function rewriteImports(code, fileAbs) {
  const impRe = /^[ \t]*import\s+(?:(\*\s+as\s+[A-Za-z0-9_$]+|\{[\s\S]*?\}|[A-Za-z0-9_$]+)(?:\s*,\s*(\{[\s\S]*?\}|\*\s+as\s+[A-Za-z0-9_$]+))?\s+from\s+)?['"]([^'"]+)['"];?[ \t]*\r?\n?/gm;
  return code.replace(impRe, (_, clause1, clause2, spec) => {
    const depAbs = path.resolve(path.dirname(fileAbs), spec);
    const depId = path.relative(SRC, depAbs).replace(/\\/g, '/');
    const parts = [clause1, clause2].filter(Boolean);
    if (!parts.length) return `__req(${JSON.stringify(depId)});\n`;
    const reqCall = `__req(${JSON.stringify(depId)})`;
    const lines = [];
    for (const part of parts) {
      const p = part.trim();
      if (p.startsWith('{')) {
        const inner = p.slice(1, -1).replace(/\s+/g, ' ').replace(/\b([A-Za-z0-9_$]+)\s+as\s+([A-Za-z0-9_$]+)\b/g, '$1: $2').trim();
        lines.push(`const { ${inner} } = ${reqCall};`);
      } else if (p.startsWith('*')) {
        const nsName = p.replace(/^\*\s+as\s+/, '').trim();
        lines.push(`const ${nsName} = ${reqCall};`);
      } else {
        lines.push(`const ${p} = ${reqCall}.default;`);
      }
    }
    return lines.join(' ') + '\n';
  });
}

function transformModule(fileAbs) {
  const relId = path.relative(SRC, fileAbs).replace(/\\/g, '/');
  const { code: loadedCode, lineRemap } = loadModuleSource(fileAbs);
  const { code: stripped, lineNums: rawLineNums } = stripAndTrackLines(loadedCode);
  const lineNums = lineRemap
    ? rawLineNums.map((l) => lineRemap[l] ?? l)
    : rawLineNums;

  let code = rewriteImports(stripped, fileAbs);
  const exported = [];

  code = code.replace(/^\s*export\s+default\s+/gm, () => {
    exported.push(['default', '__v10_default']);
    return 'const __v10_default = ';
  });
  code = code.replace(/^\s*export\s+async\s+function\s+([A-Za-z0-9_$]+)\s*\(/gm, (_, n) => {
    exported.push([n, n]);
    return `async function ${n}(`;
  });
  code = code.replace(/^\s*export\s+function\s+([A-Za-z0-9_$]+)\s*\(/gm, (_, n) => {
    exported.push([n, n]);
    return `function ${n}(`;
  });
  code = code.replace(/^\s*export\s+class\s+([A-Za-z0-9_$]+)\b/gm, (_, n) => {
    exported.push([n, n]);
    return `class ${n}`;
  });
  code = code.replace(/^\s*export\s+(const|let|var)\s+([A-Za-z0-9_$]+)\s*=/gm, (_, kw, n) => {
    exported.push([n, n]);
    return `${kw} ${n} =`;
  });
  code = code.replace(/^\s*export\s+\{([^}]+)\};?/gm, (_, list) => {
    for (const part of list.split(',')) {
      const tk = part.trim();
      if (!tk) continue;
      const m = tk.match(/^([A-Za-z0-9_$]+)\s+as\s+([A-Za-z0-9_$]+)$/);
      exported.push(m ? [m[2], m[1]] : [tk, tk]);
    }
    return '';
  });

  const bindLines = exported.map(([extName, locName]) =>
    `Object.defineProperty(__exp, ${JSON.stringify(extName)}, { enumerable: true, get: () => ${locName} });`
  );
  const header = `__def(${JSON.stringify(relId)}, function(__req, __exp) {`;
  const bodyLines = code.split('\n');
  const footerLines = [...bindLines, '});'];
  const allLines = [header, ...bodyLines, ...footerLines];
  const mappedLineNums = [
    0,
    ...bodyLines.map((_, idx) => lineNums[Math.min(idx, Math.max(0, lineNums.length - 1))] ?? 0),
    ...footerLines.map(() => Math.max(0, (lineNums[lineNums.length - 1] ?? 0)))
  ];

  return { relId, sourcePath: `../../src/${relId}`, lines: allLines, lineNums: mappedLineNums };
}

const RUNTIME_HEADER = [
  'const __V10_FAC = globalThis.__V10_FAC || (globalThis.__V10_FAC = {});',
  'const __V10_MODS = globalThis.__V10_MODS || (globalThis.__V10_MODS = {});',
  'function __def(id, fn) { __V10_FAC[id] = fn; }',
  'function __req(id) {',
  '  if (__V10_MODS[id]) return __V10_MODS[id];',
  '  const fn = __V10_FAC[id];',
  "  if (!fn) throw new Error('Missing V10 module: ' + id);",
  '  const exp = {};',
  '  __V10_MODS[id] = exp;',
  '  fn(__req, exp);',
  '  return exp;',
  '}'
];

function emitBundleWithSourceMap(outFile, mapFile, entryId, moduleChunks) {
  const lines = [';(function(){', "'use strict';", ...RUNTIME_HEADER];
  const mappings = [];
  for (let k = 0; k < lines.length; k++) mappings.push('');

  const sources = [];
  let prevSourceIdx = 0;
  let prevOrigLine = 0;

  moduleChunks.forEach((chunk, sIdx) => {
    sources.push(chunk.sourcePath);
    for (let i = 0; i < chunk.lines.length; i++) {
      lines.push(chunk.lines[i]);
      const oLine = chunk.lineNums[i] ?? 0;
      const seg = encodeVlq(0) + encodeVlq(sIdx - prevSourceIdx) + encodeVlq(oLine - prevOrigLine) + encodeVlq(0);
      mappings.push(seg);
      prevSourceIdx = sIdx;
      prevOrigLine = oLine;
    }
  });

  lines.push(`__req(${JSON.stringify(entryId)});`);
  mappings.push('');
  lines.push('})();');
  mappings.push('');
  lines.push(`//# sourceMappingURL=${path.basename(mapFile)}`);
  mappings.push('');

  const bundleText = lines.join('\n');
  // Parse-verify generated bundle syntax at build time
  new vm.Script(bundleText, { filename: path.basename(outFile) });

  fs.writeFileSync(outFile, bundleText, 'utf8');
  fs.writeFileSync(mapFile, JSON.stringify({
    version: 3,
    file: path.basename(outFile),
    sources,
    names: [],
    mappings: mappings.join(';')
  }) + '\n', 'utf8');

  return bundleText;
}

function buildBundles() {
  const coreEntry = path.join(SRC, 'main.js');
  const coreModules = resolveGraph(coreEntry);
  for (const m of coreModules) {
    const rel = path.relative(SRC, m).replace(/\\/g, '/');
    assert.equal(/^(?:cas|planner|fsrs|copilot|ics|at-kernel)\//.test(rel) || rel === 'core/compute-client.ts', false, `Core bundle must exclude lazy module: ${rel}`);
  }
  const coreSet = new Set(coreModules);
  const coreChunks = coreModules.map(transformModule);

  const coreBundle = emitBundleWithSourceMap(
    path.join(DIST, 'core.js'),
    path.join(DIST, 'core.js.map'),
    'main.js',
    coreChunks
  );

  const studyEntry = path.join(SRC, 'study-entry.js');
  const studyModules = resolveGraph(studyEntry).filter((m) => !coreSet.has(m));
  const studyChunks = studyModules.map(transformModule);

  const studyBundle = emitBundleWithSourceMap(
    path.join(DIST, 'study.js'),
    path.join(DIST, 'study.js.map'),
    'study-entry.js',
    studyChunks
  );

  const nlpEntry = path.join(SRC, 'nlp-entry.js');
  const nlpModules = resolveGraph(nlpEntry).filter((m) => !coreSet.has(m));
  const nlpChunks = nlpModules.map(transformModule);

  const nlpBundle = emitBundleWithSourceMap(
    path.join(DIST, 'nlp.js'),
    path.join(DIST, 'nlp.js.map'),
    'nlp-entry.js',
    nlpChunks
  );

  const notesEntry = path.join(SRC, 'notes-desk-entry.js');
  const notesModules = resolveGraph(notesEntry).filter((m) => !coreSet.has(m));
  const notesChunks = notesModules.map(transformModule);

  const notesBundle = emitBundleWithSourceMap(
    path.join(DIST, 'notes-desk.js'),
    path.join(DIST, 'notes-desk.js.map'),
    'notes-desk-entry.js',
    notesChunks
  );

  const workerEntry = path.join(SRC, 'compute-worker-entry.ts');
  const workerModules = resolveGraph(workerEntry);
  for (const m of workerModules) {
    const rel = path.relative(SRC, m).replace(/\\/g, '/');
    const badDom = rel.startsWith('ui/') || (rel.startsWith('features/') && rel !== 'features/timetable/layout-parser.js') || rel.startsWith('notes-desk/');
    assert.equal(badDom, false, `compute-worker bundle must stay DOM-free (disallowed import: ${rel})`);
  }
  const workerChunks = workerModules.map(transformModule);
  const workerBundle = emitBundleWithSourceMap(
    path.join(DIST, 'compute-worker.js'),
    path.join(DIST, 'compute-worker.js.map'),
    'compute-worker-entry.ts',
    workerChunks
  );

  return { coreBundle, studyBundle, nlpBundle, notesBundle, workerBundle };
}

function updateAppShell() {
  // 1. Stamp src/engines/build.js AND app/js/build.js (kept minimal for /js/build.js version poll)
  const buildEsPath = path.join(SRC, 'engines/build.js');
  let bes = fs.readFileSync(buildEsPath, 'utf8');
  bes = bes.replace(/export const APP_BUILD = '[^']*';/, `export const APP_BUILD = '${BUILD}';`)
    .replace(/export const APP_VERSION = '[^']*';/, `export const APP_VERSION = '${VERSION}';`);
  fs.writeFileSync(buildEsPath, bes, 'utf8');

  const buildJsPath = path.join(APP, 'js/build.js');
  fs.writeFileSync(buildJsPath, `/* Auto-stamped by build-v10.mjs */\nwindow.APP_BUILD = '${BUILD}';\nwindow.APP_VERSION = '${VERSION}';\n`, 'utf8');

  // 2. app/version.json
  fs.writeFileSync(path.join(APP, 'version.json'), JSON.stringify({
    build: BUILD,
    version: VERSION,
    published: '2026-12-20',
    notes: [
      'Bridgewater V11.2.0: Emmy Bridgwater surrealist emblem, monochrome Notebook Paper mode, customizable glow effects, adaptive glass UI.'
    ],
    notesZh: [
      'Bridgewater V11.2.0：Emmy Bridgwater 超现实徽章、黑白纸本手记模式、可定制流光效果与自适应毛玻璃界面。'
    ]
  }, null, 2) + '\n', 'utf8');

  // 3. app/sw.js
  const swPath = path.join(APP, 'sw.js');
  let sw = fs.readFileSync(swPath, 'utf8');
  sw = sw.replace(/var VERSION = '[^']*';/, `var VERSION = '${SW_VERSION}';`)
    .replace(/var BUILD = '[^']*';/, `var BUILD = '${BUILD}';`)
    .replace(/var SHELL = \[[\s\S]*?\];/, `var SHELL = [
  './',
  'index.html',
  'manifest.webmanifest',
  'dist/v10.css',
  'dist/notes-desk.css',
  'dist/study-tools.css',
  'dist/paper-mode.css',
  'dist/nlp.js',
  'dist/notes-desk.js',
  'dist/compute-worker.js',
  'dist/core.js',
  'dist/study.js',
  'folio/folio-bundle.js',
  'folio/galaxy.html',
  'folio/galaxy-engine.js',
  'fonts/bricolage-grotesque.woff2',
  'fonts/atkinson-hyperlegible-next.woff2',
  'fonts/atkinson-hyperlegible-mono.woff2',
  'fonts/paper/Serif-Regular.ttf',
  'fonts/paper/Serif-Bold.ttf',
  'fonts/paper/Sans-Regular.ttf',
  'fonts/paper/Sans-Bold.ttf',
  'fonts/paper/Mono-Regular.ttf',
  'fonts/paper/Mono-Bold.ttf',
  'js/vendor/pdf.min.js',
  'js/vendor/pdf.worker.js',
  'icons/icon.svg',
  'icons/favicon.svg',
  'icons/icon-192.png'
];`);
  fs.writeFileSync(swPath, sw, 'utf8');

  // 4. app/index.html
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Bridgewater</title>
<meta name="theme-color" content="#dde5f1">
<link rel="manifest" href="manifest.webmanifest?v=${BUILD}">
<link rel="icon" type="image/svg+xml" href="icons/favicon.svg?v=${BUILD}">
<link rel="alternate icon" type="image/png" href="icons/icon-192.png?v=${BUILD}">
<link rel="apple-touch-icon" sizes="180x180" href="icons/apple-touch-icon.png?v=${BUILD}">
<link rel="preload" href="dist/core.js?v=${BUILD}" as="script">
<link rel="stylesheet" href="dist/v10.css?v=${BUILD}">
<style>
  #boot{position:fixed;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;background:#eef3fa;color:#0f172a;z-index:9999;font-family:"Atkinson Hyperlegible Next","PingFang SC",sans-serif;transition:opacity .12s ease}
  html[data-theme="dark"] #boot{background:#090b10;color:#e6ecf8}
  html[data-oled="1"] #boot{background:#000;color:#f4f6fb}
  html[data-gui="paper"] #boot{background:#faf9f5;color:#141413;font-family:Georgia,serif}
  html[data-gui="paper"][data-theme="dark"] #boot{background:#1b1a18;color:#faf9f5}
  #boot.is-gone{opacity:0;pointer-events:none}
</style>
<script>
try{
  var _t=localStorage.getItem('vanir.theme.v1')||'light';
  var _eff=(_t==='light'||_t==='dark'||_t==='midnight'||_t==='oled')?_t:(matchMedia&&matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light');
  document.documentElement.setAttribute('data-theme',(_eff==='oled'||_eff==='midnight')?'dark':_eff);
  document.documentElement.setAttribute('data-oled',_eff==='oled'?'1':'0');
  document.documentElement.setAttribute('data-midnight',_eff==='midnight'?'1':'0');
  var _gm=localStorage.getItem('vanir.gui.v1')||'glass'; document.documentElement.setAttribute('data-gui',_gm);
  if(_gm==='paper'){var _pl=document.createElement('link');_pl.rel='stylesheet';_pl.href='dist/paper-mode.css?v=${BUILD}';document.head.appendChild(_pl);}
  var _a=localStorage.getItem('vanir.accent.v1')||'custom'; document.documentElement.setAttribute('data-accent',_a);
  if(_a==='custom'){var _c=localStorage.getItem('vanir.custom_accent.v1')||'#b4b6fd';document.documentElement.style.setProperty('--accent',_c);}
  var _d=localStorage.getItem('vanir.density.v1')||'comfortable'; document.documentElement.setAttribute('data-density',_d);
  var _g=localStorage.getItem('vanir.glass_tier.v1')||'auto';
  var _gt=(_g==='full'||_g==='lite'||_g==='solid')?_g:(innerWidth<=768?'lite':'full');
  document.documentElement.setAttribute('data-glass-tier',_gt);
}catch(e){}
</script>
</head>
<body>
<div id="boot">
  <strong>Bridgewater</strong>
</div>
<div id="app" class="app">
  <aside id="sidebar" class="sidebar" aria-label="Main navigation"></aside>
  <header id="topbar" class="topbar"></header>
  <main id="view-root" class="main" role="main"></main>
  <nav id="tabbar" class="tabbar" aria-label="Primary"></nav>
</div>
<div id="modalRoot"></div>
<div id="toastRoot" class="toastroot" role="status" aria-live="polite"></div>
<script src="dist/core.js?v=${BUILD}" defer></script>
<script>
(function(){
  var boot=document.getElementById('boot');
  window.__hideBoot=function(){if(!boot)return;boot.classList.add('is-gone');setTimeout(function(){if(boot&&boot.parentNode)boot.parentNode.removeChild(boot);},160);};
  setTimeout(function(){if(!window.__spBooted&&window.__hideBoot)window.__hideBoot();},8000);
})();
</script>
</body>
</html>
`;
  fs.writeFileSync(path.join(APP, 'index.html'), html, 'utf8');
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  updateAppShell();
  const { css, notesCss, studyToolsCss, paperCss } = buildCss();
  const { coreBundle, studyBundle, nlpBundle, notesBundle, workerBundle } = buildBundles();

  const cssGz = zlib.gzipSync(css, { level: 9 }).length;
  const notesCssGz = zlib.gzipSync(notesCss, { level: 9 }).length;
  const studyToolsCssGz = zlib.gzipSync(studyToolsCss, { level: 9 }).length;
  const paperCssGz = zlib.gzipSync(paperCss, { level: 9 }).length;
  const nlpGz = zlib.gzipSync(nlpBundle, { level: 9 }).length;
  const notesJsGz = zlib.gzipSync(notesBundle, { level: 9 }).length;
  const workerGz = zlib.gzipSync(workerBundle, { level: 9 }).length;
  const coreGz = zlib.gzipSync(coreBundle, { level: 9 }).length;
  const studyGz = zlib.gzipSync(studyBundle, { level: 9 }).length;

  console.log(`Built ${VERSION} (${BUILD}):`);
  console.log(`  app/dist/v10.css:           ${css.length} bytes (${cssGz} bytes gz), 0 !important`);
  console.log(`  app/dist/notes-desk.css:    ${notesCss.length} bytes (${notesCssGz} bytes gz), 0 !important`);
  console.log(`  app/dist/study-tools.css:   ${studyToolsCss.length} bytes (${studyToolsCssGz} bytes gz), 0 !important`);
  console.log(`  app/dist/paper-mode.css:    ${paperCss.length} bytes (${paperCssGz} bytes gz), 0 !important`);
  console.log(`  app/dist/nlp.js:            ${nlpBundle.length} bytes (${nlpGz} bytes gz) + nlp.js.map`);
  console.log(`  app/dist/notes-desk.js:     ${notesBundle.length} bytes (${notesJsGz} bytes gz) + notes-desk.js.map`);
  console.log(`  app/dist/compute-worker.js: ${workerBundle.length} bytes (${workerGz} bytes gz) + compute-worker.js.map`);
  console.log(`  app/dist/core.js:           ${coreBundle.length} bytes (${coreGz} bytes gz) + core.js.map`);
  console.log(`  app/dist/study.js:          ${studyBundle.length} bytes (${studyGz} bytes gz) + study.js.map`);
}
