/**
 * @fileoverview Zero-dependency Offline Maintainer Symbolicator (`scripts/symbolicate-seal.mjs`).
 * Resolves mangled production Crash Seal coordinates (`file:line:col`) across
 * Stage-2 (`*.min.map`) and Stage-1 (`*.dev.map`) back to original `src/` locations.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DEFAULT_SYMS = path.join(ROOT, 'release-out/private-symbols');
const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

function decodeVlqLineSegments(lineStr, state) {
  const segs = [];
  if (!lineStr) return segs;
  state.genCol = 0;

  let i = 0;
  const nextVlq = () => {
    let shift = 0;
    let val = 0;
    while (i < lineStr.length) {
      const idx = B64.indexOf(lineStr[i++]);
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
  };

  while (i < lineStr.length) {
    if (lineStr[i] === ',') { i++; continue; }
    state.genCol += nextVlq();
    const seg = { genCol: state.genCol, srcIdx: -1, srcLine: -1, srcCol: -1, nameIdx: -1 };
    if (i < lineStr.length && lineStr[i] !== ',') {
      state.srcIdx += nextVlq();
      state.srcLine += nextVlq();
      state.srcCol += nextVlq();
      seg.srcIdx = state.srcIdx;
      seg.srcLine = state.srcLine;
      seg.srcCol = state.srcCol;
      if (i < lineStr.length && lineStr[i] !== ',') {
        state.nameIdx += nextVlq();
        seg.nameIdx = state.nameIdx;
      }
    }
    segs.push(seg);
  }
  return segs;
}

function lookupMapPosition(mapJson, line1Based, col0Based) {
  const lines = String(mapJson.mappings || '').split(';');
  const targetIdx = Math.max(0, Number(line1Based) - 1);
  if (targetIdx >= lines.length) return null;

  const state = { genCol: 0, srcIdx: 0, srcLine: 0, srcCol: 0, nameIdx: 0 };
  let segs = [];
  for (let l = 0; l <= targetIdx; l++) {
    segs = decodeVlqLineSegments(lines[l], state);
  }
  if (!segs.length) return null;

  let hit = segs[0];
  for (const s of segs) {
    if (s.genCol <= col0Based) hit = s;
    else break;
  }
  if (hit.srcIdx < 0) return null;
  return {
    source: mapJson.sources?.[hit.srcIdx] || '',
    line: hit.srcLine + 1,
    col: Math.max(0, hit.srcCol),
    name: hit.nameIdx >= 0 ? (mapJson.names?.[hit.nameIdx] || '') : ''
  };
}

export function loadSymbolTable(symbolsDir = DEFAULT_SYMS) {
  const p = path.join(symbolsDir, 'module-id-map.json');
  if (!fs.existsSync(p)) return null;
  try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch (_) { return null; }
}

export function resolveMangledExport(modId, shortKey, symbolsDir = DEFAULT_SYMS) {
  const tbl = loadSymbolTable(symbolsDir);
  if (!tbl) return null;
  const modExports = tbl.exports?.[String(modId)];
  if (modExports && modExports[shortKey]) return modExports[shortKey];
  if (tbl.chunkSlots && tbl.chunkSlots[shortKey]) return tbl.chunkSlots[shortKey];
  return null;
}

export function resolveBundlePosition(fileBase, genLine, genCol = 0, symbolsDir = DEFAULT_SYMS) {
  const stem = String(fileBase || '').replace(/\.js$/, '');
  if (!stem) return { ok: false, error: 'missing file name' };

  const symTbl = loadSymbolTable(symbolsDir);
  const resolveSymbolMeta = (sourceRel, rawName) => {
    const cleanSource = String(sourceRel || '').replace(/^\.\.\/\.\.\//, '');
    const modRel = cleanSource.replace(/^src\//, '');
    const modId = symTbl?.pathToId?.[modRel];
    let restoredName = rawName || '';
    if (rawName && symTbl) {
      restoredName = (modId !== undefined && symTbl.exports?.[String(modId)]?.[rawName])
        || symTbl.chunkSlots?.[rawName]
        || rawName;
    }
    return { cleanSource, modId: modId !== undefined ? modId : null, restoredName };
  };

  const minMapPath = path.join(symbolsDir, `${stem}.min.map`);
  const devMapPath = path.join(symbolsDir, `${stem}.dev.map`);
  if (!fs.existsSync(minMapPath)) return { ok: false, error: `missing ${stem}.min.map` };

  const minMap = JSON.parse(fs.readFileSync(minMapPath, 'utf8'));
  const devPos = lookupMapPosition(minMap, genLine, Math.max(0, Number(genCol) || 0));
  if (!devPos) return { ok: false, error: `no Stage-2 mapping at ${fileBase}:${genLine}:${genCol}` };

  if (!fs.existsSync(devMapPath)) {
    const meta = resolveSymbolMeta(devPos.source, devPos.name);
    return {
      ok: true,
      bundle: fileBase,
      generated: { line: Number(genLine), col: Number(genCol) || 0 },
      dev: { line: devPos.line, col: devPos.col },
      source: meta.cleanSource,
      modId: meta.modId,
      line: devPos.line,
      name: meta.restoredName
    };
  }

  const devMap = JSON.parse(fs.readFileSync(devMapPath, 'utf8'));
  const srcPos = lookupMapPosition(devMap, devPos.line, devPos.col);
  if (!srcPos) {
    return { ok: false, error: `no Stage-1 mapping at dev ${fileBase}:${devPos.line}` };
  }
  const meta = resolveSymbolMeta(srcPos.source, devPos.name || srcPos.name || '');
  return {
    ok: true,
    bundle: fileBase,
    generated: { line: Number(genLine), col: Number(genCol) || 0 },
    dev: { line: devPos.line, col: devPos.col },
    source: meta.cleanSource,
    modId: meta.modId,
    line: srcPos.line,
    name: meta.restoredName
  };
}

export function symbolicateSeal(sealPayload, symbolsDir = DEFAULT_SYMS) {
  const obj = typeof sealPayload === 'string' ? JSON.parse(sealPayload) : sealPayload;
  const entries = Array.isArray(obj?.entries) ? obj.entries : (obj ? [obj] : []);
  return {
    app: obj?.app || 'Landscape',
    build: obj?.build || '',
    resolved: entries.map((entry) => ({
      ...entry,
      resolved: entry.file && entry.line
        ? resolveBundlePosition(entry.file, entry.line, entry.col || 0, symbolsDir)
        : { ok: false, error: 'missing coordinates' }
    }))
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const args = process.argv.slice(2);
  let symbolsDir = DEFAULT_SYMS;
  let rawSeal = '';
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--symbols' && args[i + 1]) symbolsDir = path.resolve(args[++i]);
    else if (args[i] === '--inline' && args[i + 1]) rawSeal = args[++i];
    else if (!rawSeal) rawSeal = fs.readFileSync(path.resolve(args[i]), 'utf8');
  }
  if (!rawSeal) {
    console.error('Usage: node scripts/symbolicate-seal.mjs <seal.json | --inline JSON> [--symbols dir]');
    process.exit(1);
  }
  console.log(JSON.stringify(symbolicateSeal(rawSeal, symbolsDir), null, 2));
}
