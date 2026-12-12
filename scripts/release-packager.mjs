/**
 * @fileoverview Zero-Leak Production Compiler, Release Stager & Packager (`npm run build:release`).
 * Leaves canonical `app/` and `scripts/build-v10.mjs` 100% untouched.
 * Emits hardened production bundle to `release-out/app/`, detached maps + module-id-map
 * strictly to `release-out/private-symbols/`, and `Web_Release.zip` + `SHA256SUMS.txt`
 * to `release-assets/`.
 */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import vm from 'node:vm';
import zlib from 'node:zlib';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const APP = path.join(ROOT, 'app');
const REL_ROOT = path.join(ROOT, 'release-out');
const REL_APP = path.join(REL_ROOT, 'app');
const REL_SYMS = path.join(REL_ROOT, 'private-symbols');
const REL_ASSETS = path.join(ROOT, 'release-assets');

const CHUNK_FILES = ['dist/core.js', 'dist/study.js', 'dist/nlp.js', 'dist/notes-desk.js'];
const STANDALONE_JS = ['sw.js', 'js/build.js', 'folio/folio-bundle.js'];

function stripSourceMapTrailer(text) {
  return text
    .replace(/\r?\n?\/\/[#@]\s*sourceMappingURL=[^\r\n]*/g, '')
    .replace(/\r?\n?\/\*[#@]\s*sourceMappingURL=[\s\S]*?\*\//g, '')
    .trimEnd() + '\n';
}

function copyTreeFiltered(srcDir, dstDir, onSkipMap) {
  fs.mkdirSync(dstDir, { recursive: true });
  for (const ent of fs.readdirSync(srcDir, { withFileTypes: true })) {
    const srcPath = path.join(srcDir, ent.name);
    const dstPath = path.join(dstDir, ent.name);
    if (ent.isDirectory()) {
      copyTreeFiltered(srcPath, dstPath, onSkipMap);
    } else if (ent.name.endsWith('.map')) {
      onSkipMap?.(srcPath, ent.name);
    } else {
      fs.copyFileSync(srcPath, dstPath);
    }
  }
}

function rewriteNumericModuleIds(chunkContentsMap) {
  const pathToId = {};
  const idToPath = {};
  let nextId = 0;

  const alloc = (modPath) => {
    if (!Object.prototype.hasOwnProperty.call(pathToId, modPath)) {
      const id = nextId++;
      pathToId[modPath] = id;
      idToPath[String(id)] = modPath;
    }
    return pathToId[modPath];
  };

  for (const rel of CHUNK_FILES) {
    const code = chunkContentsMap.get(rel);
    for (const m of code.matchAll(/__def\(\s*(["'])([^"']+)\1\s*,/g)) alloc(m[2]);
    for (const m of code.matchAll(/__req\(\s*(["'])([^"']+)\1\s*\)/g)) alloc(m[2]);
  }

  for (const rel of CHUNK_FILES) {
    let code = chunkContentsMap.get(rel);
    code = code.replace(/__def\(\s*(["'])([^"']+)\1\s*,/g, (_, _q, p) => `__def(${alloc(p)},`);
    code = code.replace(/__req\(\s*(["'])([^"']+)\1\s*\)/g, (_, _q, p) => `__req(${alloc(p)})`);
    chunkContentsMap.set(rel, code);
  }

  return { count: nextId, idToPath, pathToId };
}

function sha384Sri(bufOrStr) {
  const digest = crypto.createHash('sha384').update(bufOrStr).digest('base64');
  return `sha384-${digest}`;
}

function walkFiles(dir) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) out.push(...walkFiles(p));
    else out.push(p);
  }
  return out;
}

export async function packageRelease(opts = {}) {
  const esbuild = await import('esbuild');

  // Ensure readable dev app/dist/ exists first
  if (!fs.existsSync(path.join(APP, 'dist/core.js')) || !fs.existsSync(path.join(APP, 'version.json'))) {
    execFileSync(process.execPath, [path.join(ROOT, 'scripts/build-v10.mjs')], { cwd: ROOT, stdio: 'inherit' });
  }

  const verMeta = JSON.parse(fs.readFileSync(path.join(APP, 'version.json'), 'utf8'));
  const cleanVer = String(verMeta.version || 'V10.1.10').replace(/[^A-Za-z0-9._-]/g, '_');

  fs.rmSync(REL_ROOT, { recursive: true, force: true });
  fs.mkdirSync(REL_APP, { recursive: true });
  fs.mkdirSync(REL_SYMS, { recursive: true });
  fs.mkdirSync(REL_ASSETS, { recursive: true });

  // 1. Copy runtime files into release-out/app/ skipping all *.map files; preserve *.dev.map privately
  copyTreeFiltered(APP, REL_APP, (srcMapPath, name) => {
    fs.copyFileSync(srcMapPath, path.join(REL_SYMS, name.replace(/\.js\.map$/, '.dev.map')));
  });

  // Strip sourceMappingURL trailers from any prebuilt/vendor JS or CSS files
  for (const fileAbs of walkFiles(REL_APP)) {
    if (fileAbs.endsWith('.js') || fileAbs.endsWith('.css')) {
      const txt = fs.readFileSync(fileAbs, 'utf8');
      if (/sourceMappingURL/i.test(txt)) {
        fs.writeFileSync(fileAbs, stripSourceMapTrailer(txt), 'utf8');
      }
    }
  }

  // 2. Rewrite Noema module IDs ("engines/store.js") -> dense integer IDs (0..N)
  const chunkMap = new Map();
  for (const rel of CHUNK_FILES) {
    chunkMap.set(rel, fs.readFileSync(path.join(REL_APP, rel), 'utf8'));
  }
  const modIdTable = rewriteNumericModuleIds(chunkMap);
  fs.writeFileSync(
    path.join(REL_SYMS, 'module-id-map.json'),
    JSON.stringify({ build: verMeta.build, version: verMeta.version, ...modIdTable }, null, 2) + '\n',
    'utf8'
  );

  // 3. AST Minify + Mangle Local Identifiers via esbuild across chunks & standalone JS
  const devSizes = {};
  const relSizes = {};
  for (const rel of [...CHUNK_FILES, ...STANDALONE_JS]) {
    const rawDev = chunkMap.has(rel) ? chunkMap.get(rel) : fs.readFileSync(path.join(REL_APP, rel), 'utf8');
    devSizes[rel] = {
      raw: Buffer.byteLength(rawDev, 'utf8'),
      gz: zlib.gzipSync(rawDev, { level: 9 }).length
    };
    const res = await esbuild.transform(stripSourceMapTrailer(rawDev), {
      loader: 'js',
      minifyWhitespace: true,
      minifyIdentifiers: true,
      minifySyntax: true,
      legalComments: 'none',
      sourcemap: 'external',
      sourcefile: path.basename(rel),
      target: ['es2020']
    });
    const cleanCode = stripSourceMapTrailer(res.code);
    new vm.Script(cleanCode, { filename: rel });
    fs.writeFileSync(path.join(REL_APP, rel), cleanCode, 'utf8');

    const mapName = `${path.basename(rel, '.js')}.min.map`;
    fs.writeFileSync(path.join(REL_SYMS, mapName), res.map, 'utf8');
    relSizes[rel] = {
      raw: Buffer.byteLength(cleanCode, 'utf8'),
      gz: zlib.gzipSync(cleanCode, { level: 9 }).length
    };
  }

  // 4. Minify inline <style> & <script> inside folio/galaxy.html cleanly
  const galaxyPath = path.join(REL_APP, 'folio/galaxy.html');
  let gHtml = fs.readFileSync(galaxyPath, 'utf8');
  const styleM = gHtml.match(/<style([^>]*)>([\s\S]*?)<\/style>/);
  if (styleM) {
    const cssRes = await esbuild.transform(styleM[2], { loader: 'css', minifyWhitespace: true, minifySyntax: true });
    gHtml = gHtml.replace(styleM[0], () => `<style${styleM[1]}>${cssRes.code.trim()}</style>`);
  }
  const modStart = gHtml.indexOf('<script type="module">');
  const modEnd = gHtml.indexOf('</script>', modStart);
  assert.ok(modStart > 0 && modEnd > modStart, 'galaxy.html missing inline module script');
  const gJsSrc = gHtml.slice(modStart + '<script type="module">'.length, modEnd);
  const gJsRes = await esbuild.transform(gJsSrc, {
    loader: 'js',
    minifyWhitespace: true,
    minifyIdentifiers: true,
    minifySyntax: true,
    legalComments: 'none',
    sourcemap: 'external',
    sourcefile: 'galaxy.inline.js',
    target: ['es2020']
  });
  const gJsClean = stripSourceMapTrailer(gJsRes.code).replace(/<\/script>/gi, '<\\/script>');
  new vm.Script(gJsClean, { filename: 'galaxy.inline.js' });
  fs.writeFileSync(path.join(REL_SYMS, 'galaxy.inline.min.map'), gJsRes.map, 'utf8');
  gHtml = gHtml.slice(0, modStart + '<script type="module">'.length) + gJsClean + gHtml.slice(modEnd);
  fs.writeFileSync(galaxyPath, gHtml, 'utf8');

  // 5. Minify inline blocks + inject sha384 SRI integrity on v10.css & core.js in release-out/app/index.html
  const idxPath = path.join(REL_APP, 'index.html');
  let idxHtml = fs.readFileSync(idxPath, 'utf8');
  const idxStyleM = idxHtml.match(/<style>([\s\S]*?)<\/style>/);
  if (idxStyleM) {
    const cssRes = await esbuild.transform(idxStyleM[1], { loader: 'css', minifyWhitespace: true, minifySyntax: true });
    idxHtml = idxHtml.replace(idxStyleM[0], () => `<style>${cssRes.code.trim()}</style>`);
  }
  const inlineBootM = idxHtml.match(/<script>\s*([\s\S]*?)<\/script>/g);
  if (inlineBootM) {
    for (const blk of inlineBootM) {
      const inner = blk.replace(/^<script>/, '').replace(/<\/script>$/, '');
      const jsRes = await esbuild.transform(inner, {
        loader: 'js',
        minifyWhitespace: true,
        minifyIdentifiers: true,
        minifySyntax: true,
        legalComments: 'none',
        target: ['es2020']
      });
      idxHtml = idxHtml.replace(blk, () => `<script>${stripSourceMapTrailer(jsRes.code).trim()}</script>`);
    }
  }
  const cssSri = sha384Sri(fs.readFileSync(path.join(REL_APP, 'dist/v10.css')));
  const coreSri = sha384Sri(fs.readFileSync(path.join(REL_APP, 'dist/core.js')));
  idxHtml = idxHtml.replace(
    /(<link\s+rel="preload"\s+href="dist\/core\.js[^"]*"\s+as="script")>/,
    `$1 integrity="${coreSri}" crossorigin="anonymous">`
  );
  idxHtml = idxHtml.replace(
    /(<link\s+rel="stylesheet"\s+href="dist\/v10\.css[^"]*")>/,
    `$1 integrity="${cssSri}" crossorigin="anonymous">`
  );
  idxHtml = idxHtml.replace(
    /(<script\s+src="dist\/core\.js[^"]*")(\s+defer)?>/,
    `$1 integrity="${coreSri}" crossorigin="anonymous"$2>`
  );
  fs.writeFileSync(idxPath, idxHtml, 'utf8');

  // 6. Zero-Leak & Budget Audit on release-out/app/
  const leakedMaps = [];
  const leakedUrls = [];
  for (const fileAbs of walkFiles(REL_APP)) {
    const rel = path.relative(REL_APP, fileAbs);
    if (fileAbs.endsWith('.map')) leakedMaps.push(rel);
    if (/\.(?:js|css|html)$/i.test(fileAbs)) {
      const txt = fs.readFileSync(fileAbs, 'utf8');
      if (/sourceMappingURL/i.test(txt)) leakedUrls.push(rel);
    }
  }
  assert.equal(leakedMaps.length, 0, `Zero-Leak Audit FAILED: found .map files in release-out/app: ${leakedMaps.join(', ')}`);
  assert.equal(leakedUrls.length, 0, `Zero-Leak Audit FAILED: found sourceMappingURL in release-out/app: ${leakedUrls.join(', ')}`);

  for (const rel of CHUNK_FILES) {
    const txt = fs.readFileSync(path.join(REL_APP, rel), 'utf8');
    const pathLeak = txt.match(/["'](?:core|engines|features|notes-desk|ui|nlp)\/[A-Za-z0-9_/-]+\.js["']/);
    assert.equal(pathLeak, null, `Zero-Leak Audit FAILED: internal module path ${pathLeak?.[0]} leaked in ${rel}`);
  }

  const relCoreTxt = fs.readFileSync(path.join(REL_APP, 'dist/core.js'), 'utf8');
  assert.ok(relCoreTxt.includes('__NOEMA_CHUNKS__') && relCoreTxt.includes('__onTauriCloseRequested') && relCoreTxt.includes(verMeta.build), 'Reserved core globals missing in minified release core.js');
  const relIdxTxt = fs.readFileSync(idxPath, 'utf8');
  assert.ok(relIdxTxt.includes(`integrity="${cssSri}"`) && relIdxTxt.includes(`integrity="${coreSri}"`), 'Missing SRI integrity attributes in release index.html');

  const relV10CssSize = fs.statSync(path.join(REL_APP, 'dist/v10.css')).size;
  assert.ok(relV10CssSize < 50 * 1024, `Release v10.css too big: ${relV10CssSize}`);
  assert.ok(relSizes['dist/core.js'].gz < 100 * 1024, `Release core.js gz too big: ${relSizes['dist/core.js'].gz}`);

  // 7. Build Web Release .zip & SHA256SUMS.txt in release-assets/
  let webZipName = '';
  if (!opts.skipZip) {
    webZipName = `Landscape_${cleanVer}_Web_Release.zip`;
    const webZipPath = path.join(REL_ASSETS, webZipName);
    fs.rmSync(webZipPath, { force: true });
    const stageTmp = fs.mkdtempSync(path.join(os.tmpdir(), 'landscape-webrel-'));
    try {
      fs.copyFileSync(path.join(ROOT, 'server.js'), path.join(stageTmp, 'server.js'));
      const rawPkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
      const cleanPkg = { name: 'landscape', private: true, version: rawPkg.version, main: 'server.js', scripts: { start: 'LANDSCAPE_RELEASE=1 node server.js' }, engines: rawPkg.engines };
      fs.writeFileSync(path.join(stageTmp, 'package.json'), JSON.stringify(cleanPkg, null, 2) + '\n', 'utf8');
      fs.cpSync(REL_APP, path.join(stageTmp, 'app'), { recursive: true });
      execFileSync('zip', ['-rq', webZipPath, 'server.js', 'package.json', 'app'], { cwd: stageTmp });
    } finally {
      fs.rmSync(stageTmp, { recursive: true, force: true });
    }

    const sumLines = [];
    for (const fName of fs.readdirSync(REL_ASSETS).sort()) {
      if (fName === 'SHA256SUMS.txt' || fName.startsWith('.')) continue;
      const p = path.join(REL_ASSETS, fName);
      if (!fs.statSync(p).isFile()) continue;
      const hash = crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
      sumLines.push(`${hash}  ${fName}`);
    }
    fs.writeFileSync(path.join(REL_ASSETS, 'SHA256SUMS.txt'), sumLines.join('\n') + '\n', 'utf8');
  }

  return { build: verMeta.build, version: verMeta.version, moduleCount: modIdTable.count, devSizes, relSizes, cssSri, coreSri, webZipName };
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const report = await packageRelease();
  console.log(`Packaged Hardened Production Release (${report.version} · ${report.build}, ${report.moduleCount} numeric modules):`);
  for (const rel of CHUNK_FILES) {
    const d = report.devSizes[rel];
    const r = report.relSizes[rel];
    const pct = d.gz ? (((d.gz - r.gz) / d.gz) * 100).toFixed(1) : '0.0';
    console.log(`  ${rel.padEnd(19)} Dev ${String(d.gz).padStart(7)} B gz  ->  Release ${String(r.gz).padStart(7)} B gz  (-${pct}%)`);
  }
  console.log(`  SRI v10.css: ${report.cssSri}`);
  console.log(`  SRI core.js: ${report.coreSri}`);
  console.log(`  Web Release: release-assets/${report.webZipName}`);
}
