/**
 * @fileoverview Zero-dependency Headless Chrome CDP E2E Verification Suite for Noema V10.1.10-XMAS.
 * Exercises genuine student workflows (Quick-Capture + reload persistence, Focus Dock,
 * keyed DOM reconciliation, Timetable, Notes Fast List, Study SHSID GPA + SciCalc + Formulas,
 * Settings pixel style switching, WorkBuddy relay checks, and Pixel Christmas UI) across Desktop & Mobile.
 */
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME_BIN = process.env.CHROME_BIN || [
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium'
].find((p) => fs.existsSync(p));

if (!CHROME_BIN) {
  console.error('E2E FAIL: Google Chrome binary not found. Set CHROME_BIN to run E2E.');
  process.exit(1);
}

const targetAppDir = process.env.LANDSCAPE_APP_DIR ? path.resolve(ROOT, process.env.LANDSCAPE_APP_DIR) : path.join(ROOT, 'app');
const pkgBuild = JSON.parse(fs.readFileSync(path.join(targetAppDir, 'version.json'), 'utf8')).build;
const expectedBuild = process.env.EXPECT_BUILD || pkgBuild;
const isReleaseRun = process.env.LANDSCAPE_RELEASE === '1';

class CdpClient {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.nextId = 1;
    this.pending = new Map();
    this.listeners = new Map();
  }

  async connect() {
    await new Promise((resolve, reject) => {
      this.ws.addEventListener('open', resolve, { once: true });
      this.ws.addEventListener('error', (e) => reject(new Error(e?.message || 'CDP WebSocket error')), { once: true });
    });
    this.ws.addEventListener('message', (evt) => {
      const msg = JSON.parse(String(evt.data));
      if (msg.id) {
        const entry = this.pending.get(msg.id);
        if (!entry) return;
        this.pending.delete(msg.id);
        if (msg.error) entry.reject(new Error(`${msg.error.message} (${msg.error.code})`));
        else entry.resolve(msg.result || {});
      } else if (msg.method) {
        for (const fn of this.listeners.get(msg.method) || []) fn(msg.params || {});
      }
    });
  }

  on(method, fn) {
    if (!this.listeners.has(method)) this.listeners.set(method, new Set());
    this.listeners.get(method).add(fn);
  }

  send(method, params = {}) {
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  async evalJs(expression) {
    const res = await this.send('Runtime.evaluate', {
      expression,
      awaitPromise: true,
      returnByValue: true
    });
    if (res.exceptionDetails) {
      throw new Error(`Page eval exception: ${res.exceptionDetails.text || JSON.stringify(res.exceptionDetails)}`);
    }
    return res.result?.value;
  }

  close() {
    try { this.ws.close(); } catch (_) {}
  }
}

async function waitFor(fn, timeoutMs = 8000, stepMs = 50) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const val = await fn();
      if (val) return val;
    } catch (err) {
      if (!/navigated|context was destroyed/i.test(err?.message || '')) throw err;
    }
    await new Promise((r) => setTimeout(r, stepMs));
  }
  throw new Error('Timed out waiting for condition');
}

const tmpDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sp-e2e-data-'));
const tmpChromeDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sp-e2e-chrome-'));

const srvProc = spawn(process.execPath, [path.join(ROOT, 'server.js')], {
  env: { ...process.env, PORT: '0', HOST: '127.0.0.1', DATA_DIR: tmpDataDir },
  stdio: ['ignore', 'pipe', 'pipe']
});

let chromeProc = null;
let cdp = null;

try {
  // 1. Start isolated Landscape server
  // When LANDSCAPE_RELEASE=1 verify *.map returns 404 and SRI integrity is present on core script
  const baseUrl = await new Promise((resolve, reject) => {
    const to = setTimeout(() => reject(new Error('server.js boot timeout')), 6000);
    let out = '';
    srvProc.stdout.on('data', (chunk) => {
      out += chunk.toString();
      const m = out.match(/listening on (http:\/\/127\.0\.0\.1:\d+)/);
      if (m) { clearTimeout(to); resolve(m[1]); }
    });
    srvProc.on('exit', (code) => reject(new Error(`server.js exited prematurely (${code})`)));
  });

  // 2. Launch headless Google Chrome with CDP
  chromeProc = spawn(CHROME_BIN, [
    '--headless=new',
    '--remote-debugging-port=0',
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-gpu',
    '--disable-dev-shm-usage',
    `--user-data-dir=${tmpChromeDir}`,
    'about:blank'
  ], { stdio: ['ignore', 'pipe', 'pipe'] });

  const wsBrowserUrl = await new Promise((resolve, reject) => {
    const to = setTimeout(() => reject(new Error('Chrome DevTools timeout')), 10000);
    let buf = '';
    const onData = (chunk) => {
      buf += chunk.toString();
      const m = buf.match(/DevTools listening on (ws:\/\/[^\s]+)/);
      if (m) { clearTimeout(to); resolve(m[1]); }
    };
    chromeProc.stderr.on('data', onData);
    chromeProc.stdout.on('data', onData);
    chromeProc.on('exit', (code) => reject(new Error(`Chrome exited prematurely (${code})`)));
  });

  const devOrigin = wsBrowserUrl.replace(/^ws:/, 'http:').replace(/\/devtools\/browser\/.*$/, '');
  const targets = await (await fetch(`${devOrigin}/json/list`)).json();
  const pageTarget = targets.find((t) => t.type === 'page') || targets[0];
  assert.ok(pageTarget?.webSocketDebuggerUrl, 'Missing CDP page target');

  cdp = new CdpClient(pageTarget.webSocketDebuggerUrl);
  await cdp.connect();
  await cdp.send('Runtime.enable');
  await cdp.send('Page.enable');
  await cdp.send('Log.enable');
  await cdp.send('Network.enable');

  const pageErrors = [];
  const consoleErrors = [];
  const httpErrors = [];

  cdp.on('Runtime.exceptionThrown', (p) => {
    pageErrors.push(p.exceptionDetails?.exception?.description || p.exceptionDetails?.text || 'exception');
  });
  cdp.on('Log.entryAdded', (p) => {
    if (p.entry?.level === 'error') consoleErrors.push(`${p.entry.source}: ${p.entry.text} (${p.entry.url || ''})`);
  });
  cdp.on('Network.responseReceived', (p) => {
    if (p.response?.status >= 400 && !p.response.url.includes('favicon')) {
      httpErrors.push(`${p.response.status} ${p.response.url}`);
    }
  });

  // 3. Desktop 1280x800 Full Student Utility Suite
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width: 1280, height: 800, deviceScaleFactor: 1, mobile: false
  });
  await cdp.send('Page.navigate', { url: `${baseUrl}/?u=${Date.now()}` });
  await waitFor(() => cdp.evalJs('Boolean(window.__spBooted && document.getElementById("view-root")?.children.length > 0)'));

  if (isReleaseRun) {
    const mapRes = await fetch(`${baseUrl}/dist/core.js.map`);
    assert.equal(mapRes.status, 404, `Release server must return 404 for core.js.map, got ${mapRes.status}`);
    const rootRes = await fetch(`${baseUrl}/`);
    assert.equal(rootRes.headers.get('x-content-type-options'), 'nosniff', 'Release server missing X-Content-Type-Options: nosniff');
    assert.equal(rootRes.headers.get('x-frame-options'), 'SAMEORIGIN', 'Release server missing X-Frame-Options: SAMEORIGIN');
    assert.equal(rootRes.headers.get('referrer-policy'), 'no-referrer', 'Release server missing Referrer-Policy: no-referrer');
    assert.equal(rootRes.headers.get('cross-origin-opener-policy'), 'same-origin', 'Release server missing Cross-Origin-Opener-Policy: same-origin');
    assert.equal(rootRes.headers.get('x-robots-tag'), 'noindex, nofollow, noai, noimageai', 'Release server missing X-Robots-Tag opt-out header');
    const sriCheck = await cdp.evalJs('({ css: document.querySelector("link[href*=\\"dist/v10.css\\"]")?.integrity || "", js: document.querySelector("script[src*=\\"dist/core.js\\"]")?.integrity || "" })');
    assert.ok(sriCheck.css.startsWith('sha384-') && sriCheck.js.startsWith('sha384-'), `Release index.html missing sha384 SRI: ${JSON.stringify(sriCheck)}`);
    const cloakedCheck = await cdp.evalJs('({ chunks: window.__NOEMA_CHUNKS__ === undefined, mods: window.__V10_MODS === undefined, fac: window.__V10_FAC === undefined, frozen: Object.isFrozen(window.Store) && Object.isFrozen(window.SYNC) && Object.isFrozen(window.U) && Object.isFrozen(window.UI) && Object.isFrozen(window.App) })');
    assert.deepEqual(cloakedCheck, { chunks: true, mods: true, fac: true, frozen: true }, `Release cloaking / freezing check failed: ${JSON.stringify(cloakedCheck)}`);
  } else {
    const devUnfrozen = await cdp.evalJs('Object.isFrozen(window.Store) === false && Object.isFrozen(window.App) === false');
    assert.equal(devUnfrozen, true, 'Unrestricted Dev build must keep Store and App unfrozen');
  }

  // Walk through Step 0 Language Gateway -> hover/leave English flag -> Step 1 Identity Gateway -> Skip Quest -> #home Launchpad
  const hasLangGw = await cdp.evalJs('Boolean(document.querySelector("[data-testid=lang-gateway]"))');
  assert.equal(hasLangGw, true, 'Fresh boot must show Language Gateway BEFORE Identity Gateway');
  assert.equal(await cdp.evalJs('Boolean(document.querySelector("[data-testid=identity-gateway]"))'), false, 'Identity Gateway must wait until Language is chosen');
  await cdp.evalJs('document.querySelector("[data-testid=lang-opt-en]")?.dispatchEvent(new MouseEvent("mouseenter", { bubbles: true }))');
  await waitFor(() => cdp.evalJs('document.querySelector("[data-testid=lang-en-stage]")?.hidden === false'));
  await cdp.evalJs('document.querySelector("[data-testid=lang-opt-en]")?.dispatchEvent(new MouseEvent("mouseleave", { bubbles: true }))');
  await waitFor(() => cdp.evalJs('document.querySelector("[data-testid=lang-en-stage]")?.hidden === true'));
  await cdp.evalJs('document.querySelector("[data-testid=lang-opt-en]")?.click()');
  await waitFor(() => cdp.evalJs('Boolean(document.querySelector("[data-testid=identity-gateway]"))'));
  const idBounds = await cdp.evalJs(`(() => {
    const card = document.querySelector('.identity-gw').getBoundingClientRect();
    const btn = document.querySelector('[data-testid="identity-forget-name-btn"]');
    const br = btn.getBoundingClientRect();
    return {
      leftOk: br.left >= card.left - 1,
      rightOk: br.right <= card.right + 1,
      bottomOk: br.bottom <= card.bottom + 1,
      overflowX: btn.scrollWidth > btn.clientWidth + 2
    };
  })()`);
  assert.equal(idBounds.leftOk && idBounds.rightOk && idBounds.bottomOk && !idBounds.overflowX, true, `Identity forget-name button overflowed card: ${JSON.stringify(idBounds)}`);
  await cdp.evalJs(`(() => {
    const inp = document.querySelector('[data-testid="identity-name-input"]');
    if (inp) inp.value = 'Sam';
    document.querySelector('[data-testid="identity-submit-btn"]')?.click();
  })()`);
  await waitFor(() => cdp.evalJs('Boolean(document.querySelector("[data-testid=onboarding-skip]"))'));
  await cdp.evalJs('document.querySelector("[data-testid=onboarding-skip]")?.click()');

  // Navigate to #home Claude/Notion Launchpad & verify greeting + lazy chunks + Offline Micro-NLU + Instant Notes
  await cdp.evalJs('location.hash = "#home"');
  await waitFor(() => cdp.evalJs('Boolean(document.querySelector("[data-testid=home-greeting]")?.textContent?.includes("Sam") && window.__LANDSCAPE_NLP__)'));
  if (isReleaseRun) {
    assert.equal(await cdp.evalJs('Boolean(document.querySelector("script[src*=\\"dist/notes-desk.js\\"]"))'), false, 'notes-desk.js must be lazy on initial #home boot');
  } else {
    assert.equal(await cdp.evalJs('Boolean(window.__NOEMA_CHUNKS__?.notes)'), false, 'notes-desk chunk must be lazy on initial #home boot');
  }

  // Instant Note from Omnibar -> lazy load -> clear typing font -> auto-save across reload
  await cdp.evalJs('document.querySelector("[data-testid=omni-instant-note-btn]")?.click()');
  if (isReleaseRun) {
    await waitFor(() => cdp.evalJs('Boolean(document.querySelector("[data-testid=instant-note-pad]"))'), 8000);
  } else {
    await waitFor(() => cdp.evalJs('Boolean(window.__NOEMA_CHUNKS__?.notes && document.querySelector("[data-testid=instant-note-pad]"))'), 8000);
  }
  const instFont = await cdp.evalJs('getComputedStyle(document.querySelector("[data-testid=instant-note-body]")).fontFamily');
  assert.ok(instFont.includes('Atkinson Hyperlegible Next') && !instFont.includes('Pixel'), `Instant Note textarea must use clear note font, got: ${instFont}`);
  // Gate AP: Verify 300px narrow Instant Note containment, single-row glyph ruler (<=36px at 320px) & WindowShade
  const padNarrowCheck = await cdp.evalJs(`(() => {
    const pad = document.querySelector('[data-testid="instant-note-pad"]');
    if (!pad) return null;
    const origW = pad.style.width;
    pad.style.width = '300px';
    const pr = pad.getBoundingClientRect();
    const sels = [
      'instant-note-close-btn', 'instant-note-title', 'instant-note-shade-btn',
      'instant-note-popout-btn', 'instant-note-history-btn', 'instant-note-ruler-toggle',
      'instant-note-promote-btn', 'fmt-preview-toggle', 'instant-note-statusbar'
    ];
    const items = sels.map((s) => pad.querySelector('[data-testid="' + s + '"]')).filter(Boolean);
    for (const b of pad.querySelectorAll('.note-fmtbar button')) items.push(b);
    const grip = pad.querySelector('.instant-pad__resize');
    if (grip) items.push(grip);
    const clipped = [];
    for (const node of items) {
      const r = node.getBoundingClientRect();
      if (r.width === 0 && r.height === 0) continue;
      if (r.left < pr.left - 1 || r.right > pr.right + 1 || r.bottom > pr.bottom + 1) {
        clipped.push({ id: node.getAttribute('data-testid') || node.className, r, pr });
      }
    }
    pad.style.width = '320px';
    const fmtH = pad.querySelector('[data-testid="note-fmt-toolbar"]')?.getBoundingClientRect()?.height || 0;
    pad.style.width = origW;
    return { clipped, fmtH };
  })()`);
  assert.ok(padNarrowCheck && padNarrowCheck.clipped.length === 0, `300px Instant Note pad overflowed: ${JSON.stringify(padNarrowCheck?.clipped)}`);
  assert.ok(padNarrowCheck.fmtH > 0 && padNarrowCheck.fmtH <= 36, `320px .note-fmtbar must fit on one row <=36px, got ${padNarrowCheck.fmtH}px`);

  // Test WindowShade collapse & restore on Instant Note
  const preShadeH = await cdp.evalJs('document.querySelector("[data-testid=instant-note-pad]")?.getBoundingClientRect()?.height || 0');
  await cdp.evalJs('document.querySelector("[data-testid=instant-note-shade-btn]")?.click()');
  await waitFor(() => cdp.evalJs('(document.querySelector("[data-testid=instant-note-pad]")?.getBoundingClientRect()?.height || 999) <= 44'));
  await cdp.evalJs('document.querySelector("[data-testid=instant-note-shade-btn]")?.click()');
  await waitFor(() => cdp.evalJs(`(document.querySelector("[data-testid=instant-note-pad]")?.getBoundingClientRect()?.height || 0) >= ${Math.max(200, Math.round(preShadeH - 10))}`));

  await cdp.evalJs(`(() => {
    const tInp = document.querySelector('[data-testid="instant-note-title"]');
    const bInp = document.querySelector('[data-testid="instant-note-body"]');
    if (tInp) { tInp.value = 'Live Pad'; tInp.dispatchEvent(new Event('input', { bubbles: true })); }
    if (bInp) { bInp.value = 'Persistent scratch'; bInp.dispatchEvent(new Event('input', { bubbles: true })); }
  })()`);
  await new Promise((r) => setTimeout(r, 200));
  await cdp.evalJs('window.__spPreReload = true');
  await cdp.send('Page.reload', { ignoreCache: true });
  await waitFor(() => cdp.evalJs('Boolean(!window.__spPreReload && window.__spBooted && document.querySelector("[data-testid=instant-note-pad]"))'), 8000);
  assert.equal(await cdp.evalJs('document.querySelector("[data-testid=instant-note-title]")?.value'), 'Live Pad', 'Hovering Instant Note must restore across reload');
  await waitFor(() => cdp.evalJs('Boolean(window.__LANDSCAPE_NLP__)'));

  // 0) Custom 16-bit Pixel Tooltip & Custom Pixel Dropdown on #home (Zero Apple Overrides)
  const tipAttrOk = await cdp.evalJs(`(() => {
    const b = document.querySelector('[data-testid="omni-instant-note-btn"]');
    return Boolean(b && b.getAttribute('title') === null && b.getAttribute('data-tip'));
  })()`);
  assert.equal(tipAttrOk, true, 'Instant Note button must use data-tip and zero native title');
  await cdp.evalJs(`document.querySelector('[data-testid="omni-instant-note-btn"]')?.dispatchEvent(new PointerEvent('pointerover', { bubbles: true }))`);
  await waitFor(() => cdp.evalJs('Boolean(document.getElementById("px-tooltip") && !document.getElementById("px-tooltip").hidden)'));
  const tipSnap = await cdp.evalJs('({ txt: document.getElementById("px-tooltip").textContent, rad: getComputedStyle(document.getElementById("px-tooltip")).borderRadius })');
  assert.ok(tipSnap.txt.includes('Instant Note') && tipSnap.rad === '0px', `Custom Pixel Tooltip failed: ${JSON.stringify(tipSnap)}`);

  await cdp.evalJs('document.querySelector("[data-testid=omni-side-selector]")?.click()');
  await waitFor(() => cdp.evalJs('Boolean(document.getElementById("px-select-menu") && !document.getElementById("px-select-menu").hidden)'));
  const menuRad = await cdp.evalJs('getComputedStyle(document.getElementById("px-select-menu")).borderRadius');
  assert.equal(menuRad, '0px', '#px-select-menu must have 0px pixel corners');
  await cdp.evalJs('document.querySelector("#px-select-menu [data-value=\\"todo\\"]")?.click()');
  await waitFor(() => cdp.evalJs('document.querySelector("[data-testid=omni-side-selector]")?.value === "todo" && document.getElementById("px-select-menu").hidden'));
  await cdp.evalJs('document.querySelector("[data-testid=omni-side-selector]")?.click()');
  await waitFor(() => cdp.evalJs('Boolean(!document.getElementById("px-select-menu").hidden)'));
  await cdp.evalJs('document.querySelector("#px-select-menu [data-value=\\"\\"]")?.click()');
  await waitFor(() => cdp.evalJs('document.querySelector("[data-testid=omni-side-selector]")?.value === "" && document.getElementById("px-select-menu").hidden'));

  // 1) Bare duration disambiguation check ("Phy hw 50min")
  await cdp.evalJs(`(() => {
    const inp = document.querySelector('[data-testid="omnibar-input"]');
    inp.value = 'Phy hw 50min';
    inp.dispatchEvent(new Event('input', { bubbles: true }));
  })()`);
  await waitFor(() => cdp.evalJs('Boolean(!document.querySelector("[data-testid=omni-disambig]")?.hidden && document.querySelector("[data-testid=omni-disambig-later]"))'));
  // 2) Relative date + Step 2 review & Save ("Phy lab report two days later 45m")
  await cdp.evalJs(`(() => {
    const inp = document.querySelector('[data-testid="omnibar-input"]');
    inp.value = 'Phy lab report two days later 45m';
    inp.dispatchEvent(new Event('input', { bubbles: true }));
  })()`);
  await waitFor(() => cdp.evalJs('Boolean(document.querySelector("[data-testid=omni-ai-badge]") && document.querySelector("[data-testid=omni-disambig]")?.hidden)'));
  await cdp.evalJs('document.querySelector("[data-testid=omnibar-next-step-btn]")?.click()');
  await waitFor(() => cdp.evalJs('Boolean(!document.querySelector("[data-testid=omni-step2-panel]")?.hidden && document.querySelector("[data-testid=omni-s2-date]")?.value)'));
  await cdp.evalJs('document.querySelector("[data-testid=omni-s2-date]")?.click()');
  await waitFor(() => cdp.evalJs('Boolean(document.querySelector("[data-testid=px-date-picker]") && !document.querySelector("[data-testid=px-date-picker]").hidden)'), 8000);
  const dateRad = await cdp.evalJs('getComputedStyle(document.querySelector("[data-testid=px-date-picker]")).borderRadius');
  assert.equal(dateRad, '0px', 'Pixel Date Picker must have 0px corners');
  await cdp.evalJs('document.querySelector("[data-testid=px-date-picker] .px-cal__day")?.click()');
  await waitFor(() => cdp.evalJs('document.querySelector("[data-testid=px-date-picker]")?.hidden && /^\\d{4}-\\d{2}-\\d{2}$/.test(document.querySelector("[data-testid=omni-s2-date]")?.value || "")'));
  await cdp.evalJs('document.querySelector("[data-testid=omni-s2-save]")?.click()');
  await waitFor(() => cdp.evalJs('Boolean(!document.querySelector("[data-testid=omni-after-commit]")?.hidden)'));
  // 3) Direct 1-click capture note
  await cdp.evalJs(`(() => {
    const inp = document.querySelector('[data-testid="omnibar-input"]');
    if (!inp) return;
    inp.focus();
    inp.value = 'note: Launchpad Optics Note';
    inp.dispatchEvent(new Event('input', { bubbles: true }));
    document.querySelector('[data-testid="omnibar-submit"]')?.click();
  })()`);
  await new Promise((r) => setTimeout(r, 100));

  // Navigate to #today, wait for lazy ambient study widgets, and verify Study Valley is NOT embedded + time-aware Today's Effort Budget & Custom 6h slot
  await cdp.evalJs('location.hash = "#today"');
  await waitFor(() => cdp.evalJs('Boolean(document.querySelector(".hero-now") && document.querySelector("[data-testid=budget-title]"))'));
  await waitFor(() => cdp.evalJs('Boolean(window.__SP_V10_STUDY__ && document.getElementById("pixel-snow-canvas") && document.querySelector("[data-testid=pixel-santa]"))'), 8000);
  assert.equal(await cdp.evalJs('Boolean(document.querySelector("[data-testid=study-valley-strip]"))'), false, '#today must not embed Study Valley strip');
  const budgetTitleTxt = await cdp.evalJs('document.querySelector("[data-testid=budget-title]")?.textContent || ""');
  assert.ok(budgetTitleTxt.includes("Weight of"), `Weekend/daytime #today must show Weight of Today/Tonight, got: ${budgetTitleTxt}`);
  await cdp.evalJs('document.querySelector("[data-testid=decisions-silence-btn]")?.click()');
  await waitFor(() => cdp.evalJs('document.documentElement.getAttribute("data-silence") === "1"'));
  await cdp.evalJs('document.querySelector("[data-testid=decisions-silence-btn]")?.click()');
  await waitFor(() => cdp.evalJs('document.documentElement.getAttribute("data-silence") === "0"'));
  assert.equal(await cdp.evalJs('Boolean(document.querySelector("[data-testid=long-horizon-foresight-strip]"))'), true, 'Decisions view must render Long-Horizon Foresight strip');
  await cdp.evalJs('document.querySelector("[data-testid=budget-custom-chip]")?.click()');
  await waitFor(() => cdp.evalJs('document.querySelector("[data-testid=budget-custom-form]")?.hidden === false'));
  await cdp.evalJs(`(() => {
    const inp = document.querySelector('[data-testid="budget-custom-input"]');
    if (inp) inp.value = '6h';
    document.querySelector('[data-testid="budget-custom-apply"]')?.click();
  })()`);
  await waitFor(() => cdp.evalJs('document.querySelector("[data-testid=budget-custom-chip]")?.textContent === "6h" && document.querySelector("[data-testid=budget-custom-chip]")?.classList?.contains("is-active")'));

  const bootSnap = await cdp.evalJs(`(async () => {
    await document.fonts.ready;
    const card = document.querySelector('.card');
    const cardCs = card ? getComputedStyle(card) : null;
    const snowCv = document.getElementById('pixel-snow-canvas');
    const snowCs = snowCv ? getComputedStyle(snowCv) : null;
    const snowBox = snowCv ? snowCv.getBoundingClientRect() : null;
    return {
      build: window.APP_BUILD,
      ver: window.APP_VERSION || '',
      hasObj: document.body.textContent.includes('[object Object]'),
      sw: document.documentElement.scrollWidth,
      iw: window.innerWidth,
      surface: document.documentElement.getAttribute('data-surface') || '',
      theme: document.documentElement.getAttribute('data-theme') || '',
      pixel: document.documentElement.getAttribute('data-pixel') || '',
      accent: document.documentElement.getAttribute('data-accent') || '',
      density: document.documentElement.getAttribute('data-density') || '',
      seasonal: document.documentElement.getAttribute('data-seasonal') || '',
      snow: document.documentElement.getAttribute('data-snow') || '',
      snowCanvasOk: Boolean(snowCv && snowCs?.pointerEvents === 'none' && snowBox && snowBox.width > 0 && snowBox.height > 0),
      hasOptSvg: Boolean(document.getElementById('neo-optical-svg')),
      cardRadius: cardCs ? cardCs.borderRadius : '',
      cardBackdrop: cardCs ? cardCs.backdropFilter : '',
      pixelFontLoaded: document.fonts.check('16px "Pixelify Sans"')
    };
  })()`);

  assert.equal(bootSnap.build, expectedBuild, `APP_BUILD mismatch: ${bootSnap.build} vs ${expectedBuild}`);
  assert.equal(bootSnap.hasObj, false, 'Found [object Object] on Today view');
  assert.ok(bootSnap.sw <= bootSnap.iw, `Desktop horizontal overflow: ${bootSnap.sw} > ${bootSnap.iw}`);

  // Pixel Christmas Edition invariants
  assert.equal(bootSnap.surface, 'pixel', 'Pixel Christmas default surface must be pixel');
  assert.equal(bootSnap.theme, 'dark', 'Pixel Christmas default theme must be dark');
  assert.equal(bootSnap.pixel, 'hearth', 'Pixel Christmas default pixel style must be hearth');
  assert.equal(bootSnap.accent, 'amber', 'Pixel Christmas default accent must be amber');
  assert.equal(bootSnap.density, 'compact', 'Pixel Christmas default density must be compact');
  assert.equal(bootSnap.seasonal, '1', 'Pixel Christmas Seasonal Touch must default ON (1)');
  assert.equal(bootSnap.snow, '1', 'Pixel Snow must default ON (1)');
  assert.equal(bootSnap.snowCanvasOk, true, '#pixel-snow-canvas must render with pointer-events: none');

  assert.equal(bootSnap.hasOptSvg, false, 'Must NOT contain #neo-optical-svg');
  assert.equal(bootSnap.cardRadius, '0px', 'Pixel Christmas .card borderRadius must be 0px');
  assert.equal(bootSnap.cardBackdrop, 'none', 'Pixel Christmas .card backdropFilter must be none');
  assert.equal(bootSnap.pixelFontLoaded, true, 'Pixelify Sans font must be loaded');

  const seasonalSnap = await cdp.evalJs(`(() => {
    const boxOk = (el) => {
      const r = el?.getBoundingClientRect();
      return Boolean(r && r.width > 0 && r.height > 0);
    };
    const brandSvg = document.querySelector('[data-testid="brand-landscape-mark"] svg');
    const brandBox = brandSvg?.getBoundingClientRect();
    const hat = document.querySelector('.seasonal-hat svg') || document.querySelector('.seasonal-hat');
    const holly = document.querySelector('.seasonal-holly svg') || document.querySelector('.seasonal-holly');
    const tree = document.querySelector('[data-testid="pixel-tree"]');
    const treeSvg = tree?.querySelector('svg') || tree;
    const santa = document.querySelector('[data-testid="pixel-santa"]');
    const santaSvg = santa?.querySelector('svg') || santa;
    return {
      brandOk: Boolean(brandBox && brandBox.width >= 30 && brandBox.height >= 30),
      hatOk: boxOk(hat),
      hollyOk: boxOk(holly),
      treeOk: boxOk(treeSvg),
      santaOk: boxOk(santaSvg),
      stateBefore: santa?.getAttribute('data-state') || ''
    };
  })()`);
  assert.equal(seasonalSnap.brandOk, true, 'Brand Book & Quill SVG must render >= 30px');
  assert.equal(seasonalSnap.hatOk, true, 'Pixel Santa hat SVG must be visible');
  assert.equal(seasonalSnap.hollyOk, true, 'Pixel Holly SVG must be visible');
  assert.equal(seasonalSnap.treeOk, true, 'Pixel Tree SVG must be visible');
  assert.equal(seasonalSnap.santaOk, true, 'Pixel Santa companion SVG must be visible');
  assert.equal(seasonalSnap.stateBefore, 'idle', 'Pixel Santa initial state must be idle');
  await cdp.evalJs('document.querySelector("[data-testid=pixel-santa]")?.click()');
  const stateReact = await cdp.evalJs('document.querySelector("[data-testid=pixel-santa]")?.getAttribute("data-state")');
  assert.equal(stateReact, 'react', 'Clicking Pixel Santa must trigger stepped reaction');

  // Topbar 1-click Pixel Snow toggle check
  await cdp.evalJs('document.querySelector("[data-testid=snow-toggle-btn]")?.click()');
  await waitFor(() => cdp.evalJs('document.documentElement.getAttribute("data-snow") === "0" && getComputedStyle(document.getElementById("pixel-snow-canvas")).display === "none"'));
  await cdp.evalJs('document.querySelector("[data-testid=snow-toggle-btn]")?.click()');
  await waitFor(() => cdp.evalJs('document.documentElement.getAttribute("data-snow") === "1" && getComputedStyle(document.getElementById("pixel-snow-canvas")).display !== "none"'));

  // Topbar Pixel Alarm & Study Bell panel + Ringing Popup preview check
  await cdp.evalJs('document.querySelector("[data-testid=alarm-btn]")?.click()');
  await waitFor(() => cdp.evalJs('Boolean(document.querySelector("[data-testid=alarm-panel]"))'));
  const alarmPanelOk = await cdp.evalJs('getComputedStyle(document.querySelector("[data-testid=alarm-panel]").closest(".dlg")).borderRadius === "0px"');
  assert.equal(alarmPanelOk, true, 'Pixel Alarm panel dialog must maintain 0px crisp pixel corners');
  await cdp.evalJs('document.querySelector("[data-testid=alarm-test-btn]")?.click()');
  await waitFor(() => cdp.evalJs('Boolean(document.querySelector("[data-testid=alarm-ring-popup]"))'));
  await cdp.evalJs('document.querySelector("[data-testid=alarm-stop-btn]")?.click()');
  await waitFor(() => cdp.evalJs('!document.querySelector("[data-testid=alarm-ring-popup]")'));
  await cdp.evalJs('document.querySelector(".dlg__foot button")?.click()');
  await waitFor(() => cdp.evalJs('!document.querySelector("[data-testid=alarm-panel]")'));

  // 3a. 2nd-Login Quick-Capture Collapsed Behind Show Hint + Quick-Capture -> Persistence -> Focus Dock -> Completion + Live Badge
  await cdp.evalJs('location.hash = "#today"');
  await waitFor(() => cdp.evalJs('Boolean(document.querySelector("[data-testid=today-adaptive-plan]"))'), 8000);
  await cdp.evalJs('document.querySelector("[data-testid=today-reflow-btn]")?.click()');
  await waitFor(() => cdp.evalJs('/Redecided|Reflowed|重决|重排/.test(document.querySelector(".toast")?.textContent || "")'), 6000);

  await cdp.evalJs('location.hash = "#tasks"');
  await waitFor(() => cdp.evalJs('Boolean(document.querySelector("[data-testid=tasks-list-slot]") && document.querySelector(".quickcap input"))'));
  const hintCollapsedOk = await cdp.evalJs('({ hidden: Boolean(document.querySelector("[data-testid=quickcap-formula]")?.hidden), btn: document.querySelector("[data-testid=quickcap-guide-toggle]")?.textContent || "" })');
  assert.equal(hintCollapsedOk.hidden, true, '2nd-login Quick-Capture formula must start collapsed');
  assert.ok(hintCollapsedOk.btn.includes('Show Hint'), `2nd-login toggle must read Show Hint, got: ${hintCollapsedOk.btn}`);
  await cdp.evalJs('document.querySelector("[data-testid=quickcap-guide-toggle]")?.click()');
  await waitFor(() => cdp.evalJs('document.querySelector("[data-testid=quickcap-formula]")?.hidden === false && (document.querySelector("[data-testid=quickcap-guide-toggle]")?.textContent || "").includes("Hide Hint")'));
  await cdp.evalJs(`(() => {
    const inp = document.querySelector('.quickcap input');
    inp.value = 'Calc review tmw 30m !! #exam';
    inp.dispatchEvent(new Event('input', { bubbles: true }));
    document.querySelector('.quickcap .btn--primary')?.click();
  })()`);
  await waitFor(() => cdp.evalJs('document.querySelectorAll(".taskrow").length >= 1 && document.body.textContent.includes("Calc review")'));

  // Verify keyed identity preservation when adding a second task via Quick-Capture
  await cdp.evalJs(`(() => {
    window.__firstRow = document.querySelector('.taskrow');
    const inp = document.querySelector('.quickcap input');
    inp.value = 'Second Keyed Check';
    inp.dispatchEvent(new Event('input', { bubbles: true }));
    document.querySelector('.quickcap .btn--primary')?.click();
  })()`);
  await waitFor(() => cdp.evalJs('document.querySelectorAll(".taskrow").length >= 2 && document.body.textContent.includes("Second Keyed Check")'));
  const keptIdentity = await cdp.evalJs('Array.from(document.querySelectorAll(".taskrow")).includes(window.__firstRow)');
  assert.equal(keptIdentity, true, 'patchKeyedList must preserve untouched taskrow DOM identity');

  // Wait past Store's 220ms scheduleSave debounce before full reload
  await new Promise((r) => setTimeout(r, 350));
  // Verify persistence across full page reload
  await cdp.evalJs('window.__spPreReload = true');
  await cdp.send('Page.reload', { ignoreCache: true });
  await waitFor(() => cdp.evalJs('Boolean(!window.__spPreReload && window.__spBooted && document.body.textContent.includes("Calc review") && document.querySelector(".taskrow button"))'));

  // Launch Focus Dock on task & verify fixed centered positioning across 1280x800 + unmaximized 960x680
  await cdp.evalJs(`(() => {
    const btn = Array.from(document.querySelectorAll('.taskrow button')).find((b) => /Vigil|Focus|守夜|专注/i.test(b.textContent || ''));
    btn?.click();
  })()`);
  await waitFor(() => cdp.evalJs('Boolean(document.querySelector(".focusdock"))'));

  const checkMacLayout = async (label, vpWidth) => {
    const m = await cdp.evalJs(`(() => {
      const dock = document.querySelector('.focusdock');
      const sb = document.getElementById('sidebar');
      const dr = dock.getBoundingClientRect();
      const sr = sb.getBoundingClientRect();
      const study = document.querySelector('.navitem[data-view="study"]')?.getBoundingClientRect();
      const settings = document.querySelector('.navitem[data-view="settings"]')?.getBoundingClientRect();
      return {
        dockPos: getComputedStyle(dock).position,
        dockLeft: dr.left,
        dockRight: dr.right,
        dockBottom: dr.bottom,
        sbRight: sr.right,
        iw: window.innerWidth,
        ih: window.innerHeight,
        sw: document.documentElement.scrollWidth,
        menuDisp: getComputedStyle(document.getElementById('sidebar-toggle')).display,
        closeDisp: getComputedStyle(document.querySelector('.sidebar__close')).display,
        gapStudySettings: study && settings ? Math.round(settings.top - study.bottom) : 999
      };
    })()`);
    assert.equal(m.menuDisp, 'none', `${label}: desktop hamburger must stay hidden`);
    assert.equal(m.closeDisp, 'none', `${label}: desktop sidebar close must stay hidden`);
    assert.ok(m.gapStudySettings < 48, `${label}: Settings gap below Study too large (${m.gapStudySettings}px)`);
    assert.equal(m.dockPos, 'fixed', `${label}: .focusdock must stay position:fixed`);
    assert.ok(m.dockLeft >= m.sbRight - 1, `${label}: .focusdock overlaps sidebar (${m.dockLeft} < ${m.sbRight})`);
    assert.ok(m.dockRight <= m.iw && m.dockBottom <= m.ih, `${label}: .focusdock clipped outside ${m.iw}x${m.ih}`);
    const dockMid = (m.dockLeft + m.dockRight) / 2;
    const mainMid = (m.sbRight + m.iw) / 2;
    assert.ok(Math.abs(dockMid - mainMid) < 20, `${label}: .focusdock off-center (${dockMid} vs ${mainMid})`);
    assert.ok(m.sw <= m.iw, `${label}: horizontal overflow at ${vpWidth}`);
  };

  // 3a-1b. Verify Sidebar User Profile Button below Landscape icon + Home Below-Omnibar Desk & Task Bar +10m/+20m left of Focus
  const sidebarOrderOk = await cdp.evalJs(`(() => {
    const sb = document.getElementById('sidebar');
    const brand = sb?.querySelector('.brand');
    const usr = sb?.querySelector('[data-testid="sidebar-user-btn"]');
    if (!brand || !usr) return false;
    const br = brand.getBoundingClientRect();
    const ur = usr.getBoundingClientRect();
    return ur.top >= br.bottom - 2 && ur.width > 40;
  })()`);
  assert.equal(sidebarOrderOk, true, 'Sidebar user profile button must appear directly below Landscape brand');

  await cdp.evalJs('location.hash = "#home"');
  await waitFor(() => cdp.evalJs('Boolean(document.querySelector("[data-testid=home-below-omnibar]") && document.querySelector("[data-testid=home-hw-dues]") && document.querySelector("[data-testid=home-important]"))'), 8000);
  const homeDeskLayoutOk = await cdp.evalJs(`(() => {
    const desk = document.querySelector('[data-testid="home-below-omnibar"]');
    if (!desk) return { ok: false, reason: 'missing desk' };
    if (desk.querySelector('[data-testid="home-hw-focus"]')) {
      return { ok: false, reason: 'home-hw-focus must be combined into home-hw-dues' };
    }
    const duesCard = desk.querySelector('[data-testid="home-hw-dues"]');
    const impCard = desk.querySelector('[data-testid="home-important"]');
    const duesR = duesCard?.getBoundingClientRect();
    const impR = impCard?.getBoundingClientRect();
    if (!duesR || !impR || impR.top < duesR.bottom - 1 || duesR.width < 500) {
      return { ok: false, reason: 'expected full-width stacked Homework Dues+Focus and Important cards' };
    }
    for (const row of duesCard.querySelectorAll('[data-testid="home-desk-row"]')) {
      const l1 = row.querySelector('[data-testid="home-desk-line1"]')?.getBoundingClientRect();
      const l2 = row.querySelector('[data-testid="home-desk-line2"]')?.getBoundingClientRect();
      if (!l1 || !l2 || l2.top < l1.bottom - 1) {
        return { ok: false, reason: 'combined Dues+Focus row must be double-lined' };
      }
      const rr = row.getBoundingClientRect();
      for (const elNode of row.querySelectorAll('button, span, [data-testid="home-desk-title"]')) {
        const st = getComputedStyle(elNode);
        const br = elNode.getBoundingClientRect();
        if (st.display === 'none' || br.width === 0) continue;
        if (br.right > rr.right + 1 || br.left < rr.left - 1) {
          return { ok: false, reason: 'row overflow node ' + elNode.textContent + ' br=' + br.right + ' rr=' + rr.right };
        }
      }
    }
    for (const card of desk.querySelectorAll('.card')) {
      const cr = card.getBoundingClientRect();
      for (const elNode of card.querySelectorAll('button, span, [data-testid="home-desk-title"]')) {
        const st = getComputedStyle(elNode);
        const br = elNode.getBoundingClientRect();
        if (st.display === 'none' || br.width === 0) continue;
        if (br.right > cr.right + 1 || br.left < cr.left - 1) {
          return { ok: false, reason: 'overflow node ' + elNode.textContent + ' br=' + br.right + ' cr=' + cr.right };
        }
      }
    }
    const cust = desk.querySelector('[data-testid="task-add-custom-form"]');
    if (cust && getComputedStyle(cust).display !== 'none') {
      return { ok: false, reason: 'custom form visible by default' };
    }
    return { ok: true };
  })()`);
  assert.equal(homeDeskLayoutOk.ok, true, `Home below-Omnibar desk layout issue: ${homeDeskLayoutOk.reason || 'unknown'}`);

  // Verify title filter strips redundant subject/type + truncates with '...' without overflowing
  await cdp.evalJs(`(() => {
    const phySub = window.Store.activeSubjects().find((s) => /phys/i.test(s.name || '')) || window.Store.addSubject({ name: 'Physics', code: 'Phy', color: '#38bdf8' }).subject;
    const hwLong = window.Store.add('homework', {
      title: 'Physics homework Handbook chapter 4 super long worksheet review section A through Z',
      subjectId: phySub.id,
      dueDate: window.U.today(),
      estMinutes: 30,
      status: 'todo'
    });
    window.__e2eLongHwId = hwLong.id;
  })()`);
  await cdp.evalJs('location.hash = "#tasks"; location.hash = "#home";');
  await waitFor(() => cdp.evalJs('Array.from(document.querySelectorAll("[data-testid=home-below-omnibar] [data-testid=home-desk-title]")).some((el) => el.textContent.includes("Handbook") && el.textContent.endsWith("..."))'));
  const longFilterOk = await cdp.evalJs(`(() => {
    const desk = document.querySelector('[data-testid="home-below-omnibar"]');
    const titles = Array.from(desk.querySelectorAll('[data-testid="home-desk-title"]'));
    const hit = titles.find((n) => n.textContent.includes('Handbook'));
    if (!hit) return { ok: false, reason: 'missing cleaned title' };
    if (/physics|homework/i.test(hit.textContent)) return { ok: false, reason: 'failed to strip subject/type: ' + hit.textContent };
    if (!hit.textContent.endsWith('...')) return { ok: false, reason: 'missing ellipsis: ' + hit.textContent };
    const card = hit.closest('.card');
    const cr = card.getBoundingClientRect();
    const tr = hit.getBoundingClientRect();
    if (tr.right > cr.right + 1) return { ok: false, reason: 'title overflowed card right border' };
    window.Store.remove('homework', window.__e2eLongHwId);
    delete window.__e2eLongHwId;
    return { ok: true };
  })()`);
  assert.equal(longFilterOk.ok, true, `Long title filter/truncation check failed: ${longFilterOk.reason || 'unknown'}`);
  await cdp.evalJs('location.hash = "#tasks"; location.hash = "#home";');
  await waitFor(() => cdp.evalJs('Boolean(document.querySelector("[data-testid=home-below-omnibar] [data-testid=home-hw-attach-btn]"))'));
  assert.equal(await cdp.evalJs('Boolean(document.querySelector("[data-testid=home-below-omnibar] [data-testid=home-hw-attach-btn]"))'), true, 'Home HW desk must expose + Attach button');
  await cdp.evalJs(`(() => {
    const inp = document.querySelector('[data-testid="home-below-omnibar"] [data-testid="home-hw-attach-input"]');
    const dt = new DataTransfer();
    dt.items.add(new File(['Landscape HW Sheet 1'], 'sheet1.txt', { type: 'text/plain' }));
    inp.files = dt.files;
    inp.dispatchEvent(new Event('change', { bubbles: true }));
  })()`);
  await waitFor(() => cdp.evalJs('Boolean(document.querySelector("[data-testid=home-below-omnibar] [data-testid=home-hw-show-file-btn]"))'));
  const homeAttLayoutOk = await cdp.evalJs(`(() => {
    for (const card of document.querySelectorAll('[data-testid="home-below-omnibar"] .card')) {
      const cr = card.getBoundingClientRect();
      for (const btn of card.querySelectorAll('button')) {
        const st = getComputedStyle(btn);
        const br = btn.getBoundingClientRect();
        if (st.display === 'none' || br.width === 0) continue;
        if (br.right > cr.right + 1 || br.left < cr.left - 1) return false;
      }
    }
    return true;
  })()`);
  assert.equal(homeAttLayoutOk, true, 'Home HW desk Attach and Show File buttons must stay inside card borders');
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await new Promise((r) => setTimeout(r, 80));
  const homeMobileBounds = await cdp.evalJs(`(() => {
    const desk = document.querySelector('[data-testid="home-below-omnibar"]');
    const dues = document.querySelector('[data-testid="home-hw-dues"]');
    if (!desk || !dues) return { ok: false, reason: 'missing home desk on mobile' };
    const dr = desk.getBoundingClientRect();
    const cr = dues.getBoundingClientRect();
    const sw = document.documentElement.scrollWidth;
    if (dr.right > 391 || cr.right > 391 || sw > 391) {
      return { ok: false, reason: 'mobile overflow sw=' + sw + ' deskRight=' + dr.right + ' cardRight=' + cr.right };
    }
    for (const row of dues.querySelectorAll('[data-testid="home-desk-row"]')) {
      const rr = row.getBoundingClientRect();
      if (rr.right > cr.right + 1 || rr.right > 391) return { ok: false, reason: 'mobile row right=' + rr.right };
      for (const elNode of row.querySelectorAll('button, span, [data-testid="home-desk-title"]')) {
        const st = getComputedStyle(elNode);
        const br = elNode.getBoundingClientRect();
        if (st.display === 'none' || br.width === 0) continue;
        if (br.right > rr.right + 1 || br.left < rr.left - 1 || br.right > 391) {
          return { ok: false, reason: 'mobile child overflow ' + elNode.textContent + ' right=' + br.right };
        }
      }
    }
    return { ok: true };
  })()`);
  assert.equal(homeMobileBounds.ok, true, `Mobile 390x844 #home width check failed: ${homeMobileBounds.reason || 'unknown'}`);
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  await cdp.evalJs('document.querySelector("[data-testid=home-below-omnibar] [data-testid=home-hw-show-file-btn]")?.click()');
  await waitFor(() => cdp.evalJs('Boolean(document.querySelector("[data-testid=attachment-viewer-modal]") && (document.querySelector("[data-testid=att-preview-text]")?.textContent || "").includes("Landscape HW Sheet 1"))'));
  await cdp.evalJs('document.querySelector(".dlg__foot .btn--primary")?.click()');
  await waitFor(() => cdp.evalJs('!document.querySelector("[data-testid=attachment-viewer-modal]")'));
  await cdp.evalJs('document.querySelector("[data-testid=home-below-omnibar] [data-testid=task-add-custom-btn]")?.click()');
  await waitFor(() => cdp.evalJs('getComputedStyle(document.querySelector("[data-testid=home-below-omnibar] [data-testid=task-add-custom-form]")).display !== "none"'));

  // Verify X ("Hide this time") -> Restore -> 2x dismissed -> "Never show" inside card borders
  const firstDismissTarget = await cdp.evalJs(`(() => {
    localStorage.removeItem('landscape.home_desk_dismiss.v1');
    const btn = document.querySelector('[data-testid="home-below-omnibar"] [data-testid="home-desk-dismiss-btn"]');
    const beforeRows = document.querySelectorAll('[data-testid="home-below-omnibar"] [data-testid="home-desk-row"]').length;
    const key = btn?.getAttribute('data-desk-key') || '';
    return { key, beforeRows };
  })()`);
  assert.ok(firstDismissTarget.key, 'Home desk must render X dismiss button with data-desk-key');
  await cdp.evalJs(`document.querySelector('[data-testid="home-below-omnibar"] [data-testid="home-desk-dismiss-btn"]')?.click()`);
  await waitFor(() => cdp.evalJs('Boolean(document.querySelector("[data-testid=home-below-omnibar] [data-testid=home-desk-restore-hidden]"))'));
  const sessionDismissOk = await cdp.evalJs(`(() => {
    const key = ${JSON.stringify(firstDismissTarget.key)};
    const afterRows = document.querySelectorAll('[data-testid="home-below-omnibar"] [data-testid="home-desk-row"]').length;
    const [kind, id] = key.split(':');
    const col = kind === 'todo' ? 'todos' : 'homework';
    const stillInStore = Boolean(window.Store.get(col, id));
    const stillRendered = Boolean(document.querySelector('[data-testid="home-below-omnibar"] [data-desk-key="' + key + '"]'));
    return { afterRows, stillInStore, stillRendered };
  })()`);
  assert.ok(sessionDismissOk.afterRows < firstDismissTarget.beforeRows && !sessionDismissOk.stillRendered && sessionDismissOk.stillInStore,
    'Clicking X must hide row from Home desk while keeping task intact in Store');
  await cdp.evalJs('document.querySelector("[data-testid=home-below-omnibar] [data-testid=home-desk-restore-hidden]")?.click()');
  await waitFor(() => cdp.evalJs(`Boolean(document.querySelector('[data-testid="home-below-omnibar"] [data-testid="home-desk-dismiss-btn"][data-desk-key="${firstDismissTarget.key}"]'))`));

  await cdp.evalJs(`(() => {
    const key = ${JSON.stringify(firstDismissTarget.key)};
    localStorage.setItem('landscape.home_desk_dismiss.v1', JSON.stringify({ counts: { [key]: 2 }, never: {} }));
    location.hash = '#tasks';
    location.hash = '#home';
  })()`);
  await waitFor(() => cdp.evalJs(`Boolean(document.querySelector('[data-testid="home-below-omnibar"] [data-testid="home-desk-never-btn"][data-desk-key="${firstDismissTarget.key}"]'))`));
  const neverBtnLayoutOk = await cdp.evalJs(`(() => {
    const key = ${JSON.stringify(firstDismissTarget.key)};
    if (document.querySelector('[data-testid="home-below-omnibar"] [data-testid="home-desk-dismiss-btn"][data-desk-key="' + key + '"]')) return false;
    const btn = document.querySelector('[data-testid="home-below-omnibar"] [data-testid="home-desk-never-btn"][data-desk-key="' + key + '"]');
    const card = btn?.closest('.card');
    if (!btn || !card) return false;
    const br = btn.getBoundingClientRect();
    const cr = card.getBoundingClientRect();
    return br.right <= cr.right + 1 && br.left >= cr.left - 1;
  })()`);
  assert.equal(neverBtnLayoutOk, true, 'After 2 dismissals, Never show must replace X and stay inside card borders');
  await cdp.evalJs(`document.querySelector('[data-testid="home-below-omnibar"] [data-testid="home-desk-never-btn"]')?.click()`);
  await waitFor(() => cdp.evalJs(`!document.querySelector('[data-testid="home-below-omnibar"] [data-desk-key="${firstDismissTarget.key}"]')`));
  await cdp.evalJs(`(() => {
    document.querySelector('[data-testid="home-below-omnibar"] [data-testid="home-desk-restore-hidden"]')?.click();
    localStorage.removeItem('landscape.home_desk_dismiss.v1');
  })()`);
  await waitFor(() => cdp.evalJs(`Boolean(document.querySelector('[data-testid="home-below-omnibar"] [data-testid="home-desk-dismiss-btn"][data-desk-key="${firstDismissTarget.key}"]'))`));

  await cdp.evalJs('location.hash = "#tasks"');
  await waitFor(() => cdp.evalJs('Boolean(document.querySelector(".taskrow [data-testid=task-time-add-group]") && document.querySelector(".taskrow [data-testid=task-focus-btn]"))'));
  const timeBeforeFocus = await cdp.evalJs(`(() => {
    const row = document.querySelector('.taskrow');
    const grp = row?.querySelector('[data-testid="task-time-add-group"]');
    const foc = row?.querySelector('[data-testid="task-focus-btn"]');
    if (!grp || !foc) return false;
    return grp.getBoundingClientRect().right <= foc.getBoundingClientRect().left + 2;
  })()`);
  assert.equal(timeBeforeFocus, true, 'Task bar +10m/+20m/custom buttons must appear strictly left of Focus button');

  await cdp.evalJs('location.hash = "#today"');
  await waitFor(() => cdp.evalJs('Boolean(document.querySelector("[data-testid=today-top-card]"))'));
  assert.equal(await cdp.evalJs('document.querySelector("[data-testid=top3-title]")?.textContent'), 'Three Decisions', 'Decisions header must read Three Decisions when 3 tasks exist');
  await cdp.evalJs(`(() => {
    const t = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const dk = t.getFullYear() + '-' + pad(t.getMonth() + 1) + '-' + pad(t.getDate());
    window.Store.add('plans', { id: 'e2e_ghost_plan', dayKey: dk, taskId: 'deleted_ghost_id', taskKind: 'homework', title: 'wddwdwdw', startTime: '07:00', endTime: '07:30', startMin: 420, minutes: 30, autoAdaptive: true });
  })()`);
  await cdp.evalJs('location.hash = "#tasks"');
  await cdp.evalJs('location.hash = "#today"');
  await waitFor(() => cdp.evalJs('Boolean(document.querySelector("[data-testid=today-adaptive-plan]"))'));
  assert.equal(await cdp.evalJs('(document.querySelector("[data-testid=today-adaptive-plan]")?.textContent || "").includes("wddwdwdw")'), false, 'Predicted Hours must purge deleted ghost plans');
  await checkMacLayout('Desktop 1280x800', 1280);
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width: 960, height: 680, deviceScaleFactor: 2, mobile: false
  });
  await new Promise((r) => setTimeout(r, 80));
  await checkMacLayout('MacBook Unmaximized 960x680', 960);
  for (const scale of [1.25, 1.5]) {
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 1280, height: 800, deviceScaleFactor: scale, mobile: false
    });
    await new Promise((r) => setTimeout(r, 60));
    await checkMacLayout(`Windows Fractional DPI ${Math.round(scale * 100)}% (1280x800)`, 1280);
  }
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width: 1280, height: 800, deviceScaleFactor: 1, mobile: false
  });

  // Check completion toggle -> drops from 3 open tasks to 2 -> Decisions header updates to Two Decisions
  await cdp.evalJs('document.querySelector(".taskrow__check")?.click()');
  await waitFor(() => cdp.evalJs('document.querySelector("[data-testid=top3-title]")?.textContent === "Two Decisions"'));

  // 3a-2. Overdue Normal-Priority Reminder -> Topbar Red Notification Badge -> Apple-Style Notification Center -> Clear All
  await cdp.evalJs(`(() => {
    const d = new Date(Date.now() - 86400000);
    const pad = (n) => String(n).padStart(2, '0');
    const yKey = d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
    window.Store.add('todos', { id: 'e2e_overdue_1', title: 'Overdue Normal Item', dueDate: yKey, priority: 'normal', done: false });
  })()`);
  await waitFor(() => cdp.evalJs('Boolean(document.querySelector("[data-testid=notif-badge]") && !document.querySelector("[data-testid=notif-badge]").hidden && Number(document.querySelector("[data-testid=notif-badge]").textContent) >= 1)'), 6000);
  await cdp.evalJs('document.querySelector("[data-testid=notif-center-btn]")?.click()');
  await waitFor(() => cdp.evalJs('Boolean(document.querySelector("[data-testid=notif-center-panel] [data-testid=notif-item]"))'));
  await cdp.evalJs('document.querySelector("[data-testid=notif-center-panel] [data-testid=notif-expand-btn]")?.click()');
  await waitFor(() => cdp.evalJs('document.querySelector("[data-testid=notif-center-panel] [data-testid=notif-detail-panel]")?.hidden === false'));
  await cdp.evalJs('document.querySelector("[data-testid=notif-center-panel] [data-testid=notif-clear-all]")?.click()');
  await waitFor(() => cdp.evalJs('document.querySelector("[data-testid=notif-badge]")?.hidden === true && !document.querySelector("[data-testid=notif-center-panel] [data-testid=notif-item]")'));
  await cdp.evalJs('document.querySelector("[data-testid=notif-center-btn]")?.click()');
  await cdp.evalJs('document.querySelector("[data-testid=alarm-ignore-btn]")?.click(); document.querySelector("[data-testid=alarm-stop-btn]")?.click();');

  // 3b. Timetable view + Customizable Subject Colors button (consistent 2-line rows for short & long names)
  await cdp.evalJs(`(() => {
    if (!window.Store.activeSubjects().some((s) => s.name === 'Math')) {
      window.Store.addSubject({ name: 'Math', code: 'Math', color: '#2563eb' });
    }
    if (!window.Store.activeSubjects().some((s) => s.name.includes('English Literature'))) {
      window.Store.addSubject({ name: 'English Literature & Composition (HL)', code: 'Eng', color: '#e11d48' });
    }
  })()`);
  await cdp.evalJs('location.hash = "#timetable"');
  await waitFor(() => cdp.evalJs('Boolean(document.querySelector(".tt-table") && document.querySelector("[data-testid=tt-colors-btn]"))'));
  assert.equal(await cdp.evalJs('document.body.textContent.includes("tt_err_rolled_back")'), false);
  await cdp.evalJs('document.querySelector("[data-testid=tt-colors-btn]")?.click()');
  await waitFor(() => cdp.evalJs('document.querySelectorAll("[data-testid=tt-color-row]").length >= 1'));
  const ttColorRowsOk = await cdp.evalJs(`(() => {
    const rows = Array.from(document.querySelectorAll('[data-testid="tt-color-row"]'));
    return rows.length >= 1 && rows.every((row) => {
      const h = row.querySelector('[data-testid="tt-color-row-head"]')?.getBoundingClientRect();
      const s = row.querySelector('[data-testid="tt-color-row-swatches"]')?.getBoundingClientRect();
      return Boolean(h && s && s.top >= h.bottom - 1);
    });
  })()`);
  assert.equal(ttColorRowsOk, true, 'Timetable Subject Colors rows must use consistent 2-line layout (head above swatches)');
  await cdp.evalJs('document.querySelector(".dlg__foot .btn--primary")?.click()');
  await waitFor(() => cdp.evalJs('!document.querySelector("[data-testid=tt-color-row]")'));

  // Regression: scrolling Hours (#timetable) to bottom then opening The Hollow (#valley) must reset window scroll to 0
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 420, deviceScaleFactor: 1, mobile: false });
  await new Promise((r) => setTimeout(r, 80));
  const scrolledY = await cdp.evalJs('(() => { window.scrollTo(0, document.documentElement.scrollHeight); return window.scrollY || document.documentElement.scrollTop || 0; })()');
  assert.ok(scrolledY > 50, `Expected Hours (#timetable) to scroll at 1280x420, got scrollY=${scrolledY}`);
  await cdp.evalJs('document.querySelector(".navitem[data-view=valley]")?.click()');
  await waitFor(() => cdp.evalJs('Boolean(document.querySelector("[data-testid=valley-view]"))'));
  const valleyScrollOk = await cdp.evalJs('({ y: window.scrollY || 0, dt: document.documentElement.scrollTop || 0, tbTop: document.getElementById("topbar")?.getBoundingClientRect().top ?? -99, sbTop: document.getElementById("sidebar")?.getBoundingClientRect().top ?? -99 })');
  assert.equal(valleyScrollOk.y, 0, `Valley view window.scrollY must reset to 0 after scrolling Hours (got ${JSON.stringify(valleyScrollOk)})`);
  assert.equal(valleyScrollOk.dt, 0, 'Valley view documentElement.scrollTop must reset to 0');
  assert.ok(valleyScrollOk.tbTop >= -1 && valleyScrollOk.sbTop >= -1, `Topbar/sidebar shifted off-screen after switching from scrolled Hours to Hollow: ${JSON.stringify(valleyScrollOk)}`);
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });

  // 3c. Notes defaults to Fast List -> Second-line New Window + Zero Overflow -> Full-Window Official Editor -> @ Pixel Font -> Parked Pill -> 3-Choice Guard -> Detached Note Window -> Village Framing
  await cdp.evalJs(`(() => {
    window.Store.add('folio_note', { id: 'e2e_long_note', title: 'Introduction to A-Level Chemistry · 课程', body: '_Kept concise_ ## Lessons | Day 1', subjectId: '', created: Date.now(), updated: Date.now() });
    localStorage.removeItem("sp_notes_mode");
    location.hash = "#notes";
  })()`);
  await waitFor(() => cdp.evalJs('Boolean(document.querySelector("[data-testid=fast-notes-list] .note-card") && document.querySelector("[data-testid=note-card-popout]"))'), 8000);
  const notesCardBoundsOk = await cdp.evalJs(`(() => {
    const cards = Array.from(document.querySelectorAll('[data-testid="fast-notes-list"] .note-card'));
    if (!cards.length) return { ok: false, reason: 'no note cards rendered' };
    for (const card of cards) {
      const cr = card.getBoundingClientRect();
      const titleEl = card.querySelector('[data-testid="note-card-title"]');
      const popBtn = card.querySelector('[data-testid="note-card-popout"]');
      if (!titleEl || !popBtn) return { ok: false, reason: 'missing title or popout button on card' };
      const tr = titleEl.getBoundingClientRect();
      const pr = popBtn.getBoundingClientRect();
      if (pr.top < tr.bottom - 1) {
        return { ok: false, reason: 'New Window button must sit on second line below title: pop.top=' + pr.top + ' title.bottom=' + tr.bottom };
      }
      for (const ch of card.querySelectorAll('strong, button, .chip, .note-card__excerpt')) {
        const st = getComputedStyle(ch);
        const br = ch.getBoundingClientRect();
        if (st.display === 'none' || br.width === 0) continue;
        if (br.left < cr.left - 1 || br.right > cr.right + 1 || br.bottom > cr.bottom + 1) {
          return { ok: false, reason: 'note-card child overflow: ' + ch.textContent + ' br.right=' + br.right + ' cr.right=' + cr.right };
        }
      }
    }
    return { ok: true };
  })()`);
  assert.equal(notesCardBoundsOk.ok, true, `Memories note-card layout check failed: ${notesCardBoundsOk.reason || 'unknown'}`);
  await cdp.evalJs('window.Store.remove("folio_note", "e2e_long_note")');
  await cdp.evalJs('document.querySelector("[data-testid=fast-notes-list] .note-card")?.click()');
  await waitFor(() => cdp.evalJs('Boolean(document.querySelector("[data-testid=official-note-desk]") && document.querySelector("[data-testid=instant-notes-parked-pill]"))'), 8000);
  assert.equal(await cdp.evalJs('Boolean(document.querySelector("[data-testid=note-desk-popout]") && !document.querySelector("[data-testid=note-desk-popout]").hidden)'), true, 'Official Note Desk must show Open in New Window button');
  const deskFont = await cdp.evalJs('({ title: getComputedStyle(document.querySelector("[data-testid=note-desk-title]")).fontFamily, body: getComputedStyle(document.querySelector("[data-testid=note-desk-body]")).fontFamily })');
  assert.ok(deskFont.body.includes('Atkinson Hyperlegible Next') && !deskFont.body.includes('Pixel'), `Official Note body must use clear note font: ${deskFont.body}`);
  await cdp.evalJs(`(() => {
    const body = document.querySelector('[data-testid="note-desk-body"]');
    body.value = '@c';
    body.selectionStart = 2; body.selectionEnd = 2;
    body.dispatchEvent(new Event('input', { bubbles: true }));
  })()`);
  await waitFor(() => cdp.evalJs('document.querySelector("[data-testid=note-at-popup]")?.hidden === false && document.querySelector("[data-testid=note-at-popup] mark.note-at__hl")?.textContent === "C"'));
  const atRowFont = await cdp.evalJs('getComputedStyle(document.querySelector("[data-testid=note-at-popup] .note-at-row")).fontFamily');
  assert.ok(atRowFont.includes('Pixelify Sans') && !atRowFont.startsWith('"Atkinson'), `@ note menu must use Pixel UI font, got: ${atRowFont}`);
  await cdp.evalJs('document.querySelector("[data-testid=note-at-item-calculator]")?.click()');
  await waitFor(() => cdp.evalJs('document.querySelector("[data-testid=note-desk-body]")?.value === "@calculator: "'));
  await cdp.evalJs(`(() => {
    const body = document.querySelector('[data-testid="note-desk-body"]');
    body.value = '@calculator: 1x34';
    body.selectionStart = body.value.length; body.selectionEnd = body.value.length;
    body.dispatchEvent(new Event('input', { bubbles: true }));
  })()`);
  await waitFor(() => cdp.evalJs('document.querySelector("[data-testid=note-calc-ghost]")?.textContent === "=34"'));
  await cdp.evalJs('document.querySelector("[data-testid=note-calc-tab-pill]")?.click()');
  await waitFor(() => cdp.evalJs('document.querySelector("[data-testid=note-desk-body]")?.value === "@calculator: 1x34=34"'));
  await cdp.evalJs(`(() => {
    const body = document.querySelector('[data-testid="note-desk-body"]');
    body.value = '@calculator: 12 N * 4.5 m';
    body.selectionStart = body.value.length; body.selectionEnd = body.value.length;
    body.dispatchEvent(new Event('input', { bubbles: true }));
  })()`);
  await waitFor(() => cdp.evalJs('document.querySelector("[data-testid=note-calc-ghost]")?.textContent === "=54 J"'));
  await cdp.evalJs(`(() => {
    const body = document.querySelector('[data-testid="note-desk-body"]');
    body.value = '@element: Fe';
    body.selectionStart = body.value.length; body.selectionEnd = body.value.length;
    body.dispatchEvent(new Event('input', { bubbles: true }));
  })()`);
  await waitFor(() => cdp.evalJs('(document.querySelector("[data-testid=note-calc-ghost]")?.textContent || "").includes("55.845 g/mol")'));
  await cdp.evalJs('document.querySelector("[data-testid=note-calc-tab-pill]")?.click()');
  await waitFor(() => cdp.evalJs('(document.querySelector("[data-testid=note-desk-body]")?.value || "").includes("Iron (Fe, #26)")'));
  await cdp.evalJs(`(() => {
    const body = document.querySelector('[data-testid="note-desk-body"]');
    body.value = '@hw: Optics Review tmw 30m';
    body.selectionStart = body.value.length; body.selectionEnd = body.value.length;
    body.dispatchEvent(new Event('input', { bubbles: true }));
  })()`);
  await waitFor(() => cdp.evalJs('document.querySelector("[data-testid=note-at-action-pill]")?.hidden === false'));
  await cdp.evalJs('document.querySelector("[data-testid=note-at-action-pill]")?.click()');
  await waitFor(() => cdp.evalJs('/@\\[HW: Optics Review\\|[^\\]]+\\]/.test(document.querySelector("[data-testid=note-desk-body]")?.value || "")'));
  await cdp.evalJs(`(() => {
    const body = document.querySelector('[data-testid="note-desk-body"]');
    body.value += '\\n**edited**\\n- bullet item\\nQ: Speed of light?\\nA: 299792458 m/s';
    body.dispatchEvent(new Event('input', { bubbles: true }));
  })()`);
  await cdp.evalJs('document.querySelector("[data-testid=note-extract-cards-btn]")?.click()');
  await waitFor(() => cdp.evalJs('(window.Store?.all("flashcards") || []).some((c) => !c._del && String(c.front || "").includes("Speed of light"))'), 6000);
  await cdp.evalJs('document.querySelector("[data-testid=fmt-preview-toggle]")?.click()');
  await waitFor(() => cdp.evalJs('document.querySelector("[data-testid=note-desk-preview]")?.hidden === false'));
  const mdListStyle = await cdp.evalJs('getComputedStyle(document.querySelector("[data-testid=note-desk-preview] ul.note-md__list")).listStyleType');
  assert.equal(mdListStyle, 'disc', `Markdown preview ul must show disc bullets, got: ${mdListStyle}`);
  const chipCount = await cdp.evalJs('document.querySelectorAll("[data-testid=note-desk-preview] [data-testid=note-md-ref]").length');
  assert.ok(chipCount >= 1, 'Preview must render interactive @[HW: ...|id] chip');
  await cdp.evalJs('document.querySelector("[data-testid=note-desk-preview] [data-testid=note-md-ref]")?.click()');
  await waitFor(() => cdp.evalJs('(document.querySelector("[data-testid=note-desk-preview] [data-testid=note-md-ref]")?.textContent || "").includes("[✓]")'));
  await cdp.evalJs('document.querySelector("[data-testid=fmt-preview-toggle]")?.click()');
  await cdp.evalJs('document.querySelector("[data-testid=note-desk-close]")?.click()');
  await waitFor(() => cdp.evalJs('Boolean(document.querySelector("[data-testid=note-guard-cancel]"))'));
  await cdp.evalJs('document.querySelector("[data-testid=note-guard-cancel]")?.click()');
  assert.equal(await cdp.evalJs('Boolean(document.querySelector("[data-testid=official-note-desk]"))'), true, 'Guard Cancel must keep editor open');
  await cdp.evalJs('document.querySelector("[data-testid=note-desk-close]")?.click()');
  await waitFor(() => cdp.evalJs('Boolean(document.querySelector("[data-testid=note-guard-save]"))'));
  await cdp.evalJs('document.querySelector("[data-testid=note-guard-save]")?.click()');
  await waitFor(() => cdp.evalJs('!document.querySelector("[data-testid=official-note-desk]") && Boolean(document.querySelector("[data-testid=instant-note-pad]"))'), 8000);
  await cdp.evalJs('document.querySelector("[data-testid=instant-note-close-btn]")?.click()');

  // Verify standalone detached Note window (?window=note&noteId=...) mounts cleanly
  const firstNoteId = await cdp.evalJs('(window.Store?.all("folio_note") || []).find((n) => n && !n._del && !n.unspoken)?.id || "fn_e2e_fallback"');
  const noteWinTarget = await (await fetch(`${devOrigin}/json/new?${encodeURIComponent(`${baseUrl}/?window=note&noteId=${encodeURIComponent(firstNoteId)}`)}`, { method: 'PUT' })).json();
  assert.ok(noteWinTarget?.webSocketDebuggerUrl, 'Failed to open ?window=note CDP target');
  const noteWinCdp = new CdpClient(noteWinTarget.webSocketDebuggerUrl);
  await noteWinCdp.connect();
  await noteWinCdp.send('Runtime.enable');
  noteWinCdp.on('Runtime.exceptionThrown', (p) => {
    pageErrors.push(`note-win: ${p.exceptionDetails?.exception?.description || p.exceptionDetails?.text || 'exception'}`);
  });
  await waitFor(() => noteWinCdp.evalJs('Boolean(window.__spBooted && document.documentElement.getAttribute("data-window-mode") === "note" && document.querySelector("[data-testid=official-note-desk]"))'), 8000);
  noteWinCdp.close();
  await fetch(`${devOrigin}/json/close/${noteWinTarget.id}`, { method: 'PUT' }).catch(() => {});

  // Notes Village Framing Check (must fit cleanly beside topbar/sidebar without occlusion + clear #nvEditor font)
  await cdp.evalJs('document.getElementById("notes-mode-btn")?.click()');
  await waitFor(() => cdp.evalJs('Boolean(document.querySelector("#folio-host")?.shadowRoot?.querySelector("iframe.galaxy-frame")?.contentWindow?.__galaxyBooted)'), 10000);
  const frameBounds = await cdp.evalJs(`(() => {
    const fr = document.querySelector('#folio-host').shadowRoot.querySelector('iframe.galaxy-frame').getBoundingClientRect();
    const sb = document.getElementById('sidebar').getBoundingClientRect();
    const tb = document.getElementById('topbar').getBoundingClientRect();
    const doc = document.querySelector('#folio-host').shadowRoot.querySelector('iframe.galaxy-frame').contentDocument;
    const nvEd = doc?.getElementById('nvEditor');
    return { fLeft: Math.round(fr.left), fTop: Math.round(fr.top), fW: Math.round(fr.width), fH: Math.round(fr.height), sbRight: Math.round(sb.right), tbBottom: Math.round(tb.bottom), nvFont: nvEd ? getComputedStyle(nvEd).fontFamily : '' };
  })()`);
  assert.ok(frameBounds.fLeft >= frameBounds.sbRight - 1, `Embedded village iframe (${frameBounds.fLeft}) overlaps sidebar (${frameBounds.sbRight})`);
  assert.ok(frameBounds.fTop >= frameBounds.tbBottom - 1, `Embedded village iframe (${frameBounds.fTop}) overlaps topbar (${frameBounds.tbBottom})`);
  assert.ok(frameBounds.nvFont.includes('Atkinson Hyperlegible Next') && !frameBounds.nvFont.includes('Pixel'), `Village #nvEditor must use clear note font: ${frameBounds.nvFont}`);

  // 3d. Dedicated Top-Level #valley Route Check + Hollow Stewardship
  await cdp.evalJs('location.hash = "#valley"');
  await waitFor(() => cdp.evalJs('Boolean(document.querySelector("[data-testid=study-valley-strip]") && document.querySelector("[data-testid=valley-open-village-btn]") && document.querySelector("[data-testid=village-stewardship-btn]"))'));
  await cdp.evalJs('document.querySelector("[data-testid=village-stewardship-btn]")?.click()');
  await waitFor(() => cdp.evalJs('Boolean(document.querySelector("[data-testid=hollow-plot-0]"))'));
  await cdp.evalJs('document.querySelector("[data-testid=hollow-plot-0]")?.click()');

  // 3d-2. Builder's Atelier (#study hub) Active Arrangement & Subject Progress Shelf Check
  await cdp.evalJs('location.hash = "#study"');
  await waitFor(() => cdp.evalJs('Boolean(window.__SP_V10_STUDY__ && document.querySelector("[data-testid=atelier-arrangement-table]") && document.querySelector("[data-testid=atelier-opus-shelf]"))'), 10000);
  const atelierShelfOk = await cdp.evalJs(`(() => {
    const shelf = document.querySelector('[data-testid="atelier-opus-shelf"]');
    if (!shelf) return { ok: false, reason: 'missing shelf' };
    const txt = shelf.textContent || '';
    if (!txt.includes('Draft') && !txt.includes('Notes') && !txt.includes('Guide') && !txt.includes('Complete')) {
      return { ok: false, reason: 'expected simple Draft..Complete stage naming, got: ' + txt.slice(0, 140) };
    }
    if (/Sonnet|\bOpus\b/.test(txt)) {
      return { ok: false, reason: 'stale Sonnet/Opus copy still visible' };
    }
    const sr = shelf.getBoundingClientRect();
    for (const row of shelf.querySelectorAll('.kv-row')) {
      for (const ch of row.querySelectorAll('strong, button, .chip, span')) {
        const st = getComputedStyle(ch);
        const br = ch.getBoundingClientRect();
        if (st.display === 'none' || br.width === 0) continue;
        if (br.left < sr.left - 1 || br.right > sr.right + 1) {
          return { ok: false, reason: 'atelier row overflow: ' + ch.textContent };
        }
      }
    }
    return { ok: true };
  })()`);
  assert.equal(atelierShelfOk.ok, true, `Atelier Subject Progress shelf check failed: ${atelierShelfOk.reason || 'unknown'}`);

  // 3d-3. #notes The Unspoken compose -> preserve -> forget flow (switch back from Folio Village to List if needed)
  await cdp.evalJs('location.hash = "#notes"');
  await waitFor(() => cdp.evalJs('Boolean(document.getElementById("notes-mode-btn") || document.querySelector("[data-testid=memories-unspoken-tab]"))'));
  await cdp.evalJs('if (!document.querySelector("[data-testid=memories-unspoken-tab]")) document.getElementById("notes-mode-btn")?.click()');
  await waitFor(() => cdp.evalJs('Boolean(document.querySelector("[data-testid=memories-unspoken-tab]"))'));
  await cdp.evalJs('document.querySelector("[data-testid=memories-unspoken-tab]")?.click()');
  await waitFor(() => cdp.evalJs('Boolean(document.querySelector("[data-testid=unspoken-body-input]"))'));
  await cdp.evalJs(`(() => {
    const t = document.querySelector('[data-testid="unspoken-title-input"]');
    const b = document.querySelector('[data-testid="unspoken-body-input"]');
    if (t) t.value = 'E2E Unspoken Smoke';
    if (b) b.value = 'Quiet snow dissolves all traces';
    document.querySelector('[data-testid="unspoken-preserve-btn"]')?.click();
  })()`);
  await waitFor(() => cdp.evalJs('document.body.textContent.includes("E2E Unspoken Smoke")'));
  await cdp.evalJs('document.querySelector("[data-unspoken-id] [data-testid=unspoken-forget-btn]")?.click()');
  await waitFor(() => cdp.evalJs('!document.body.textContent.includes("E2E Unspoken Smoke")'), 6000);

  // 3d. Study Lazy Chunk + SHSID GPA + SciCalc + CAS Web Worker + Formula Reference
  await cdp.evalJs('location.hash = "#study/math"');
  await waitFor(() => cdp.evalJs('Boolean(window.__SP_V10_STUDY__ && document.querySelector(".calc-keys"))'), 10000);
  const sciOk = await cdp.evalJs('Boolean(window.SCICALC && Math.abs(window.SCICALC.tryEvaluate("2+3*4").value - 14) < 1e-9)');
  assert.equal(sciOk, true, 'Scientific Calculator engine must evaluate 2+3*4 === 14');
  await cdp.evalJs('document.querySelector("[data-testid=math-tab-cas]")?.click()');
  await waitFor(() => cdp.evalJs('Boolean((document.querySelector("[data-testid=cas-output]")?.textContent || "").includes("54 J") && window.__NOEMA_COMPUTE__?.isWorkerActive?.() === true)'), 10000);
  await cdp.evalJs(`(() => {
    const inp = document.querySelector('[data-testid="cas-input"]');
    inp.value = 'diff(3x^2 + 2x, x)';
    document.querySelector('[data-testid="cas-eval-btn"]')?.click();
  })()`);
  await waitFor(() => cdp.evalJs('(document.querySelector("[data-testid=cas-output]")?.textContent || "").includes("6x + 2")'), 8000);

  await cdp.evalJs('location.hash = "#study/focus"');
  await waitFor(() => cdp.evalJs('Boolean(document.querySelector("[data-testid=focus-copilot-drawer]"))'), 8000);

  await cdp.evalJs('location.hash = "#study/recall"');
  await waitFor(() => cdp.evalJs('Boolean(document.querySelector("[data-testid=fsrs-rate-1]") && document.querySelector("[data-testid=fsrs-rate-3]"))'), 8000);
  await cdp.evalJs('document.querySelector("[data-testid=fsrs-rate-3]")?.click()');
  await new Promise((r) => setTimeout(r, 80));

  await cdp.evalJs('location.hash = "#study/records"');
  await waitFor(() => cdp.evalJs('Boolean(document.querySelector(".gpa-slot"))'), 8000);

  await cdp.evalJs('location.hash = "#study/utilities"');
  await waitFor(() => cdp.evalJs('Boolean(document.body.textContent.includes("Formula"))'), 8000);
  await cdp.evalJs(`(() => {
    const btns = Array.from(document.querySelectorAll('.studio-card, .modrow__head, button'));
    btns.find((b) => /Formula/i.test(b.textContent || ''))?.click();
  })()`);
  await waitFor(() => cdp.evalJs('document.querySelectorAll(".math-frac").length > 0'), 8000);

  // 3e. Topbar Sync button deep-links #settings/sync & scrolls Sync card into view + Settings + Privacy Charter + Pixel ZH font verification + Pixel Christmas Style Switching + Seasonal Toggle
  await cdp.evalJs('location.hash = "#home"');
  await waitFor(() => cdp.evalJs('Boolean(document.getElementById("sync-btn"))'));
  await cdp.evalJs('document.getElementById("sync-btn")?.click()');
  await waitFor(() => cdp.evalJs('location.hash === "#settings/sync" && Boolean(document.querySelector("[data-testid=settings-sync-card]"))'));
  await waitFor(() => cdp.evalJs('(() => { const vr = document.getElementById("view-root"); const sc = document.querySelector("[data-testid=settings-sync-card]"); if (!vr || !sc) return false; const r = sc.getBoundingClientRect(); return (window.scrollY || document.documentElement.scrollTop || vr.scrollTop) > 0 && r.top >= -4 && r.top < window.innerHeight; })()'), 4000);
  await cdp.evalJs('location.hash = "#settings"');
  await waitFor(() => cdp.evalJs('Boolean(document.querySelector("[data-testid=pixel-style-seg]") && document.querySelector("[data-testid=settings-privacy-card]"))'));
  const privOrderOk = await cdp.evalJs(`(() => {
    const ph = document.querySelector('[data-testid="philosophy-manifesto-card"]');
    const p = document.querySelector('[data-testid="settings-privacy-card"]');
    const a = document.querySelector('[data-testid="settings-about-card"]');
    return Boolean(!ph && p && a && p.nextElementSibling === a && p.textContent.includes('SECTION 1'));
  })()`);
  assert.equal(privOrderOk, true, 'Settings must omit Philosophy manifesto and place Privacy Charter directly above About card');

  await cdp.evalJs(`Array.from(document.querySelectorAll('[data-testid="settings-score-veil-seg"] .seg__btn')).find((b) => b.textContent.trim() === 'Veiled')?.click()`);
  await waitFor(() => cdp.evalJs('document.documentElement.getAttribute("data-score-veil") === "1"'));
  await cdp.evalJs(`Array.from(document.querySelectorAll('[data-testid="settings-score-veil-seg"] .seg__btn')).find((b) => b.textContent.trim() === 'Visible')?.click()`);
  await waitFor(() => cdp.evalJs('document.documentElement.getAttribute("data-score-veil") === "0"'));

  // Switch language to ZH -> confirm Pixel ZH font loads and Privacy Charter updates to ZH with 断开配对 -> switch back to EN
  await cdp.evalJs(`Array.from(document.querySelectorAll('.seg__btn')).find((b) => b.textContent.trim() === '中文')?.click()`);
  await waitFor(() => cdp.evalJs('document.documentElement.lang === "zh-CN" && document.body.textContent.includes("数据与隐私法案")'));
  const privZhOk = await cdp.evalJs('(() => { const t = document.querySelector("[data-testid=settings-privacy-card]")?.textContent || ""; return t.includes("断开配对") && !t.includes("解除配对"); })()');
  assert.equal(privZhOk, true, 'ZH Privacy Charter must display 断开配对 and not 解除配对');
  const zhFontOk = await cdp.evalJs(`(async () => {
    await document.fonts.ready;
    return {
      ff: getComputedStyle(document.body).fontFamily,
      loaded: document.fonts.check('16px "Pixel ZH"', '笔记')
    };
  })()`);
  assert.ok(zhFontOk.ff.includes('Pixel ZH') && zhFontOk.loaded, `ZH UI must use loaded Pixel ZH font: ${JSON.stringify(zhFontOk)}`);
  await cdp.evalJs(`Array.from(document.querySelectorAll('.seg__btn')).find((b) => b.textContent.trim() === 'English')?.click()`);
  await waitFor(() => cdp.evalJs('document.documentElement.lang === "en"'));
  for (const [label, styleId] of [
    ['Evergreen', 'pine'],
    ['Gingerbread', 'ginger'],
    ['Frostbite', 'frost'],
    ['Obsidian', 'obsidian'],
    ['Hearth', 'hearth']
  ]) {
    await cdp.evalJs(`Array.from(document.querySelectorAll('[data-testid="pixel-style-seg"] .seg__btn')).find((b) => b.textContent.trim().includes(${JSON.stringify(label)}))?.click()`);
    await waitFor(() => cdp.evalJs(`document.documentElement.getAttribute("data-pixel") === ${JSON.stringify(styleId)}`));
  }

  await cdp.evalJs(`Array.from(document.querySelectorAll('[data-testid="seasonal-toggle"] .seg__btn')).find((b) => b.textContent.trim() === 'Off')?.click()`);
  await waitFor(() => cdp.evalJs('document.documentElement.getAttribute("data-seasonal") === "0" && (!document.querySelector("[data-testid=seasonal-stage]") || getComputedStyle(document.querySelector("[data-testid=seasonal-stage]")).display === "none")'));
  await cdp.evalJs(`Array.from(document.querySelectorAll('[data-testid="seasonal-toggle"] .seg__btn')).find((b) => b.textContent.trim() === 'On')?.click()`);
  await waitFor(() => cdp.evalJs('document.documentElement.getAttribute("data-seasonal") === "1" && Boolean(document.querySelector("[data-testid=pixel-santa]"))'));

  await cdp.evalJs(`Array.from(document.querySelectorAll('[data-testid="snow-toggle"] .seg__btn')).find((b) => b.textContent.trim() === 'Off')?.click()`);
  await waitFor(() => cdp.evalJs('document.documentElement.getAttribute("data-snow") === "0" && getComputedStyle(document.getElementById("pixel-snow-canvas")).display === "none"'));
  await cdp.evalJs(`Array.from(document.querySelectorAll('[data-testid="snow-toggle"] .seg__btn')).find((b) => b.textContent.trim() === 'On')?.click()`);
  await waitFor(() => cdp.evalJs('document.documentElement.getAttribute("data-snow") === "1" && getComputedStyle(document.getElementById("pixel-snow-canvas")).display !== "none"'));

  // 3f. Standalone Quick-Capture Window (?window=capture) + Cross-Window BroadcastChannel Propagation + IndexedDB Migration Check
  await cdp.evalJs('location.hash = "#tasks"');
  await waitFor(() => cdp.evalJs('Boolean(document.querySelector("[data-testid=tasks-list-slot]") && document.querySelector(".quickcap input"))'));
  const capTarget = await (await fetch(`${devOrigin}/json/new?${encodeURIComponent(`${baseUrl}/?window=capture`)}`, { method: 'PUT' })).json();
  assert.ok(capTarget?.webSocketDebuggerUrl, 'Failed to open ?window=capture CDP target');
  const capCdp = new CdpClient(capTarget.webSocketDebuggerUrl);
  await capCdp.connect();
  await capCdp.send('Runtime.enable');
  capCdp.on('Runtime.exceptionThrown', (p) => {
    pageErrors.push(`capture: ${p.exceptionDetails?.exception?.description || p.exceptionDetails?.text || 'exception'}`);
  });
  await waitFor(() => capCdp.evalJs('Boolean(window.__spBooted && document.querySelector("[data-testid=quick-capture-window]"))'));
  const capIsolation = await capCdp.evalJs(`({
    noSidebar: !document.getElementById('sidebar'),
    noTopbar: !document.getElementById('topbar'),
    noTabbar: !document.getElementById('tabbar'),
    noSnow: !document.getElementById('pixel-snow-canvas'),
    driver: window.Store?.storageDriverName?.() || ''
  })`);
  assert.equal(capIsolation.noSidebar && capIsolation.noTopbar && capIsolation.noTabbar && capIsolation.noSnow, true, `Capture window leaked shell elements: ${JSON.stringify(capIsolation)}`);
  assert.equal(capIsolation.driver, 'indexeddb', 'Web browser mode must run IndexedDB driver');

  const tCastStart = Date.now();
  await capCdp.evalJs(`(() => {
    const inp = document.querySelector('[data-testid="quickcap-win-input"]');
    inp.value = 'Phy lab report two days later 45m !!';
    inp.dispatchEvent(new Event('input', { bubbles: true }));
    inp.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
  })()`);
  await waitFor(() => cdp.evalJs('document.body.textContent.includes("lab report")'), 3000, 30);
  const castMs = Date.now() - tCastStart;
  assert.ok(castMs < 2000, `Cross-window BroadcastChannel sync too slow (${castMs}ms)`);
  capCdp.close();
  await fetch(`${devOrigin}/json/close/${capTarget.id}`, { method: 'PUT' }).catch(() => {});

  // 4. Mobile 390x844 Check
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width: 390, height: 844, deviceScaleFactor: 2, mobile: true
  });
  await cdp.evalJs('window.__spPreReload = true');
  await cdp.send('Page.reload', { ignoreCache: true });
  await waitFor(() => cdp.evalJs('Boolean(!window.__spPreReload && window.__spBooted)'));
  for (const h of ['#home', '#today', '#tasks', '#timetable', '#notes', '#valley', '#settings']) {
    await cdp.evalJs(`location.hash = ${JSON.stringify(h)}`);
    await new Promise((r) => setTimeout(r, 120));
    const mob = await cdp.evalJs('({ sw: document.documentElement.scrollWidth, iw: window.innerWidth, tbH: document.getElementById("tabbar").getBoundingClientRect().height, tabVisible: getComputedStyle(document.getElementById("tabbar")).display !== "none" })');
    assert.ok(mob.sw <= mob.iw, `Mobile overflow on ${h}: ${mob.sw} > ${mob.iw}`);
    assert.equal(mob.tabVisible, true, `Mobile tabbar hidden on ${h}`);
    assert.ok(mob.tbH <= 76, `Mobile tabbar wrapped to multi-row (${mob.tbH}px) on ${h}`);
  }

  // Verify Settings Reset wipes sp.v10.instant_notes.v1 cleanly
  await cdp.evalJs('location.hash = "#settings"');
  await waitFor(() => cdp.evalJs('Boolean(document.querySelector(".btn--danger"))'));
  await cdp.evalJs(`(() => {
    const btns = Array.from(document.querySelectorAll('.btn--danger'));
    const resetBtn = btns.find((b) => /Let All Local Records Be Forgotten|Reset/i.test(b.textContent || ''));
    resetBtn?.click();
  })()`);
  await waitFor(() => cdp.evalJs('Boolean(document.querySelector(".dlg__foot .btn--danger"))'));
  await cdp.evalJs('document.querySelector(".dlg__foot .btn--danger")?.click()');
  await waitFor(() => cdp.evalJs('localStorage.getItem("sp.v10.instant_notes.v1") === null'));

  assert.equal(pageErrors.length, 0, `Uncaught Chrome exceptions: ${pageErrors.join('; ')}`);
  assert.equal(consoleErrors.length, 0, `Chrome console errors: ${consoleErrors.join('; ')}`);
  assert.equal(httpErrors.length, 0, `HTTP >=400 errors: ${httpErrors.join('; ')}`);

  console.log(`PASS: Chrome CDP E2E verified Desktop (1280x800, 960x680) & Mobile (390x844) Pixel Christmas UI on build ${expectedBuild} (Quick-Capture+Reload+Focus, Keyed DOM, Timetable, Notes, SciCalc+GPA+Formulas, Settings).`);
} finally {
  if (cdp) cdp.close();
  if (chromeProc && chromeProc.exitCode === null && chromeProc.signalCode === null) {
    chromeProc.kill('SIGTERM');
    await new Promise((r) => chromeProc.once('exit', r));
  }
  if (srvProc.exitCode === null && srvProc.signalCode === null) {
    srvProc.kill('SIGTERM');
    await new Promise((r) => srvProc.once('exit', r));
  }
  fs.rmSync(tmpDataDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  fs.rmSync(tmpChromeDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
}
