/**
 * @fileoverview Zero-dependency Headless Chrome CDP E2E Verification Suite for Vanir V11.0.0.
 * Verifies branding, Adaptive Liquid Glass tiers, Sidebar/Home Widget Customizer,
 * 5-tab Settings, Tasks 4-tab bar, Today 4-mode switcher & Holidays, Timetable grouped menus,
 * GPA co-located controls, Grades SVG trend chart, Custom Formulas, Orbital Periodic Table,
 * release hardening (SRI/CSP/404 maps), and 5-viewport zero-overflow geometry.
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
    const res = await this.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (res.exceptionDetails) {
      throw new Error(`Page eval exception: ${res.exceptionDetails.text || JSON.stringify(res.exceptionDetails)}`);
    }
    return res.result?.value;
  }
  close() {
    try { this.ws.close(); } catch (_) {}
  }
}

async function waitFor(fn, timeoutMs = 9000, stepMs = 50) {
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

const tmpDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vanir-e2e-data-'));
const tmpChromeDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vanir-e2e-chrome-'));

const srvProc = spawn(process.execPath, [path.join(ROOT, 'server.js')], {
  env: { ...process.env, PORT: '0', HOST: '127.0.0.1', DATA_DIR: tmpDataDir },
  stdio: ['ignore', 'pipe', 'pipe']
});

let chromeProc = null;
let cdp = null;

try {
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

  chromeProc = spawn(CHROME_BIN, [
    '--headless=new',
    '--remote-debugging-port=0',
    '--no-first-run',
    '--no-default-browser-check',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    '--ignore-gpu-blocklist',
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

  // 1. Desktop 1280x800 Boot & Onboarding
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  await cdp.send('Page.navigate', { url: `${baseUrl}/?u=${Date.now()}` });
  await waitFor(() => cdp.evalJs('Boolean(window.__spBooted && document.getElementById("view-root")?.children.length > 0)'));

  const title = await cdp.evalJs('document.title');
  assert.equal(title, 'Vanir', `Expected <title>Vanir</title>, got ${title}`);
  const glassTier = await cdp.evalJs('document.documentElement.getAttribute("data-glass-tier") || ""');
  assert.ok(['full', 'lite', 'solid'].includes(glassTier), `Unexpected data-glass-tier: ${glassTier}`);

  if (isReleaseRun) {
    const mapRes = await fetch(`${baseUrl}/dist/core.js.map`);
    assert.equal(mapRes.status, 404, `Release server must return 404 for core.js.map, got ${mapRes.status}`);
    const sriCheck = await cdp.evalJs('({ css: document.querySelector("link[href*=\\"dist/v10.css\\"]")?.integrity || "", js: document.querySelector("script[src*=\\"dist/core.js\\"]")?.integrity || "" })');
    assert.ok(sriCheck.css.startsWith('sha384-') && sriCheck.js.startsWith('sha384-'), 'Release index.html missing sha384 SRI');
    const rootRes = await fetch(`${baseUrl}/`);
    assert.equal(rootRes.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(rootRes.headers.get('x-robots-tag'), 'noindex, nofollow, noai, noimageai');
  }

  // Walk through onboarding if shown
  const hasLangGw = await cdp.evalJs('Boolean(document.querySelector("[data-testid=lang-gateway]"))');
  if (hasLangGw) {
    await cdp.evalJs('document.querySelector("[data-testid=lang-opt-en]")?.click()');
    await waitFor(() => cdp.evalJs('Boolean(document.querySelector("[data-testid=identity-gateway]"))'));
    await cdp.evalJs(`(() => {
      const inp = document.querySelector('[data-testid="identity-name-input"]');
      if (inp) inp.value = 'Alex';
      document.querySelector('[data-testid="identity-submit-btn"]')?.click();
    })()`);
    await waitFor(() => cdp.evalJs('Boolean(document.querySelector("[data-testid=onboarding-skip]"))'));
    await cdp.evalJs('document.querySelector("[data-testid=onboarding-skip]")?.click()');
  }

  // 2. Editorial Home, Floating Liquid Glass Chrome, Widget Grid & Sidebar Customizer
  await cdp.evalJs('location.hash = "#home"');
  await waitFor(() => cdp.evalJs('Boolean(document.querySelector("[data-testid=home-editorial-cover]") && document.querySelector("[data-testid=home-kpi-grid]") && document.querySelector("[data-testid=home-widgets-grid]") && document.querySelector("[data-testid=home-durability-pill]"))'));
  const chromeGeo = await cdp.evalJs('(() => { const sb = document.getElementById("sidebar")?.getBoundingClientRect(); const tb = document.getElementById("topbar")?.getBoundingClientRect(); return { theme: document.documentElement.getAttribute("data-theme"), accent: document.documentElement.getAttribute("data-accent"), preset: document.documentElement.getAttribute("data-glass-preset"), sbLeft: sb ? sb.left : -1, tbTop: tb ? tb.top : -1 }; })()');
  assert.equal(chromeGeo.theme, 'light', `Expected default light theme, got ${chromeGeo.theme}`);
  assert.equal(chromeGeo.accent, 'custom', `Expected default custom accent, got ${chromeGeo.accent}`);
  assert.equal(chromeGeo.preset, 'clear', `Expected default glass preset 'clear', got ${chromeGeo.preset}`);
  assert.ok(chromeGeo.sbLeft > 4, `Floating sidebar must detach from left edge (got ${chromeGeo.sbLeft})`);
  assert.ok(chromeGeo.tbTop > 4, `Floating topbar must detach from top edge (got ${chromeGeo.tbTop})`);
  await waitFor(() => cdp.evalJs('Boolean(document.querySelector("[data-testid=sidebar-customize-btn]"))'));
  await cdp.evalJs('document.querySelector("[data-testid=sidebar-customize-btn]")?.click()');
  await waitFor(() => cdp.evalJs('Boolean(document.querySelector("[data-testid=wmod-toggle-tool_gpa]"))'));
  await cdp.evalJs('document.querySelector("[data-testid=wmod-toggle-tool_gpa]")?.click()');
  await waitFor(() => cdp.evalJs('Boolean(document.querySelector("[data-testid=sidebar-mod-tool_gpa]"))'));
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape' });
  await cdp.evalJs('document.querySelector("[data-testid=sidebar-mod-tool_gpa]")?.click()');

  // 3. GPA Co-Located Controls + Grades SVG Trend Chart
  await waitFor(() => cdp.evalJs('Boolean(document.querySelector("[data-testid=gpa-unweighted-seg]") && document.querySelector("[data-testid=gpa-sync-grades-btn]") && document.querySelector("[data-testid=gpa-custom-overall-input]"))'));
  await cdp.evalJs(`Array.from(document.querySelectorAll('button')).find((b) => /Grades/i.test(b.textContent || ''))?.click()`);
  await waitFor(() => cdp.evalJs('Boolean(document.querySelector("[data-testid=grades-trend-svg]"))'));

  // 4. Today 4-Mode Switcher & Holiday Banner
  await cdp.evalJs('location.hash = "#today"');
  await waitFor(() => cdp.evalJs('Boolean(document.querySelector("[data-testid=today-mode-bar]") && document.querySelector("[data-testid=today-school-day-banner]"))'));
  await cdp.evalJs('document.querySelector("[data-testid=today-mode-agenda]")?.click()');
  await waitFor(() => cdp.evalJs('Boolean(document.querySelector("[data-testid=today-agenda-view]"))'));

  // 5. S-Planner V9.3.1 Tasks Workspace (Homework | To-Do | Files | Finished + Kanban + Notion Table)
  // 5. Tasks Workspace: 4-State Pipeline & Board / Correction Relocated to Homework Tab
  await cdp.evalJs('location.hash = "#tasks"');
  await waitFor(() => cdp.evalJs('Boolean(document.querySelector("[data-testid=tasks-viewmode-seg]") && document.querySelector("[data-testid=tasks-vm-board]") && document.querySelector("[data-testid=tasks-vm-correction]"))'));
  await cdp.evalJs('document.querySelector("[data-testid=tasks-vm-board]")?.click()');
  await waitFor(() => cdp.evalJs('Boolean(document.querySelector("[data-testid=tasks-kanban-board]") && document.querySelector("[data-testid=kanban-col-correction]"))'));
  await cdp.evalJs('document.querySelector("[data-testid=tasks-vm-correction]")?.click()');
  await waitFor(() => cdp.evalJs('Boolean(document.querySelector("[data-testid=tasks-correction-view]"))'));

  await cdp.evalJs('location.hash = "#tasks/todo"');
  await waitFor(() => cdp.evalJs('Boolean(document.querySelector("[data-testid=tasks-inline-composer]") && document.querySelector("[data-testid=tasks-vm-board]") && document.querySelector("[data-testid=tasks-progress-card]"))'));
  await cdp.evalJs('document.querySelector("[data-testid=tasks-vm-board]")?.click()');
  await waitFor(() => cdp.evalJs('Boolean(document.querySelector("[data-testid=tasks-kanban-board]"))'));
  await cdp.evalJs(`(() => {
    const inp = document.querySelector('[data-testid="tasks-composer-input"]');
    if (inp) inp.value = 'Eng journal(Both ch4 and ch5)';
    document.querySelector('[data-testid="tasks-composer-submit"]')?.click();
  })()`);
  await cdp.evalJs('document.querySelector("[data-testid=tasks-vm-table]")?.click()');
  await waitFor(() => cdp.evalJs('Boolean(document.querySelector("[data-testid=tasks-notion-table]"))'));
  await cdp.evalJs('document.querySelector("[data-testid=tasks-tab-files]")?.click()');
  await waitFor(() => cdp.evalJs('Boolean(document.querySelector("[data-testid=tasks-files-pane]") && document.querySelector("[data-testid=files-dropzone]"))'));
  await cdp.evalJs('document.querySelector("[data-testid=tasks-tab-done]")?.click()');
  await waitFor(() => cdp.evalJs('Boolean(document.querySelector("[data-testid=tasks-reset-progress-btn]"))'));

  // 6. Timetable Consolidated Menus
  await cdp.evalJs('location.hash = "#timetable"');
  await waitFor(() => cdp.evalJs('Boolean(document.querySelector("[data-testid=tt-week-next]") && document.querySelector("[data-testid=tt-ics-menu-btn]") && document.querySelector("[data-testid=tt-customize-menu-btn]"))'));
  await cdp.evalJs('document.querySelector("[data-testid=tt-ics-menu-btn]")?.click()');
  await waitFor(() => cdp.evalJs('document.querySelector("[data-testid=tt-ics-menu]")?.hidden === false'));
  await cdp.evalJs('document.querySelector("[data-testid=tt-customize-menu-btn]")?.click()');
  await waitFor(() => cdp.evalJs('document.querySelector("[data-testid=tt-customize-menu]")?.hidden === false'));

  // 7. Utilities: Custom Formulas + Orbital Periodic Table
  await cdp.evalJs('location.hash = "#study/utilities"');
  await waitFor(() => cdp.evalJs('Boolean(document.querySelector("[data-testid=util-custom-formulas]") || Array.from(document.querySelectorAll("button")).find((b) => /Custom Formulas/i.test(b.textContent || "")))'));
  await cdp.evalJs(`Array.from(document.querySelectorAll('button')).find((b) => /Periodic Table/i.test(b.textContent || ''))?.click()`);
  await waitFor(() => cdp.evalJs('Boolean(document.querySelector("[data-testid=elem-tile-C]"))'));
  await cdp.evalJs('document.querySelector("[data-testid=elem-tile-C]")?.click()');
  await waitFor(() => cdp.evalJs('document.querySelector("[data-testid=util-orbital-detail]")?.hidden === false'));

  // 8. Tabbed Settings: Single Dual-Responsive Label, Surface Preset Deleted, In-Place Seg Glider (Zero Scroll Reset), Stripes/Dots, Holidays & Server Archives
  await cdp.evalJs('location.hash = "#settings/general"');
  await waitFor(() => cdp.evalJs('Boolean(!document.querySelector("[data-testid=settings-glass-preset]") && document.querySelector("[data-testid=settings-starfield-seg]") && !document.querySelector("[data-testid=preset-picker-layout]") && document.querySelector("[data-testid=settings-nav-style]"))'));
  const tabSingleLabelOk = await cdp.evalJs(`(() => {
    const gTxt = (document.querySelector('[data-testid="settings-tab-general"]')?.innerText || '').trim();
    const aTxt = (document.querySelector('[data-testid="settings-tab-about"]')?.innerText || '').trim();
    return gTxt === 'General' && aTxt === 'About';
  })()`);
  assert.equal(tabSingleLabelOk, true, 'Desktop Settings tabs must display single label (never "General General" / "About About")');
  const scrollStayOk = await cdp.evalJs(`(() => {
    window.scrollTo(0, 140);
    const beforeY = window.scrollY;
    document.querySelector('[data-testid="settings-starfield-subtle"]')?.click();
    const afterY = window.scrollY;
    document.querySelector('[data-testid="settings-starfield-dense"]')?.click();
    const seg = document.querySelector('[data-testid="settings-starfield-seg"]');
    return Math.abs(afterY - beforeY) <= 2 && seg?.getAttribute('data-seg-ready') === '1';
  })()`);
  assert.equal(scrollStayOk, true, 'Settings option selection must glide in-place without resetting scroll position');

  await cdp.evalJs('document.querySelector("[data-testid=settings-tab-grading]")?.click()');
  await waitFor(() => cdp.evalJs('document.querySelector("[data-testid=settings-panel-grading]")?.hidden === false && Boolean(document.querySelector("[data-testid=settings-manage-holidays-btn]"))'));
  await cdp.evalJs('document.querySelector("[data-testid=settings-manage-holidays-btn]")?.click()');
  await waitFor(() => cdp.evalJs('Boolean(document.querySelector("[data-testid=holidays-manager-modal]"))'));
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape' });

  await cdp.evalJs('location.hash = "#settings/sync"');
  await waitFor(() => cdp.evalJs('Boolean(document.querySelector("[data-testid=settings-tab-sync]") && document.querySelector("[data-testid=settings-panel-sync]")?.hidden === false && document.querySelector("[data-testid=settings-server-archives]") && document.querySelector("[data-testid=settings-cloud-readiness]"))'));
  await cdp.evalJs('document.querySelector("[data-testid=settings-tab-data]")?.click()');
  await waitFor(() => cdp.evalJs('document.querySelector("[data-testid=settings-panel-data]")?.hidden === false'));

  // 8b. Notes Desk Header Containment, Dot-Index Constellation, Full-Bleed 3D Andromeda Study Galaxy & Fly Control
  await cdp.evalJs('location.hash = "#notes"');
  await waitFor(() => cdp.evalJs('Boolean(document.querySelector("[data-testid=notes-layout-seg]"))'));
  await cdp.evalJs(`Array.from(document.querySelectorAll('button')).find((b) => /\\+ New note/i.test(b.textContent || ''))?.click()`);
  await waitFor(() => cdp.evalJs('Boolean(document.querySelector(".note-desk"))'));
  const deskHeaderOk = await cdp.evalJs(`(() => {
    const desk = document.querySelector('.note-desk');
    const deskRect = desk?.getBoundingClientRect();
    const topRect = desk?.querySelector('.note-desk__top')?.getBoundingClientRect();
    const metaRect = desk?.querySelector('.note-desk__meta')?.getBoundingClientRect();
    return Boolean(
      deskRect && topRect && metaRect &&
      topRect.right <= deskRect.right + 1 &&
      metaRect.right <= deskRect.right + 1
    );
  })()`);
  assert.equal(deskHeaderOk, true, 'Notes Desk .note-desk__top and .note-desk__meta must stay contained within .note-desk');
  await cdp.evalJs('document.querySelector("[data-testid=note-desk-close]")?.click()');
  await waitFor(() => cdp.evalJs('!document.querySelector(".note-desk")'));

  await cdp.evalJs(`Array.from(document.querySelectorAll('[data-testid="notes-layout-seg"] button')).find((b) => /Dot Index/i.test(b.textContent || ''))?.click()`);
  await waitFor(() => cdp.evalJs('Boolean(document.querySelector("[data-testid=notes-dot-index]"))'));
  await cdp.evalJs('document.querySelector("[data-testid=notes-layout-galaxy-btn]")?.click()');
  await waitFor(() => cdp.evalJs('Boolean(document.getElementById("folio-stage") && !document.getElementById("folio-stage").classList.contains("folio-stage--hidden"))'));
  await waitFor(() => cdp.evalJs('Boolean(document.getElementById("folio-host")?.shadowRoot?.querySelector("iframe.galaxy-frame") || document.querySelector("iframe.galaxy-frame"))'));
  const stageFullBleed = await cdp.evalJs(`(() => {
    const r = document.getElementById('folio-stage')?.getBoundingClientRect();
    const frame = document.getElementById('folio-host')?.shadowRoot?.querySelector('iframe.galaxy-frame')
      || document.querySelector('iframe.galaxy-frame');
    const fr = frame?.getBoundingClientRect();
    const fly = document.getElementById('notes-fly-btn');
    return Boolean(
      r && r.left === 0 && r.top === 0 && Math.abs(r.width - window.innerWidth) <= 1 && Math.abs(r.height - window.innerHeight) <= 1 &&
      fr && fr.left === 0 && fr.top === 0 && fr.width >= window.innerWidth - 1 && fr.height >= window.innerHeight - 1 &&
      fly && !fly.hidden
    );
  })()`);
  assert.equal(stageFullBleed, true, '#folio-stage and iframe.galaxy-frame must span full viewport behind floating bars with #notes-fly-btn visible');
  await waitFor(() => cdp.evalJs(`(() => {
    const frame = document.getElementById('folio-host')?.shadowRoot?.querySelector('iframe.galaxy-frame')
      || document.querySelector('iframe.galaxy-frame');
    const st = frame?.contentWindow?.StudyGalaxy?.getAndromedaState?.();
    return Boolean(st && st.ready === true && st.mobileTurbo === false);
  })()`), 15000);
  await cdp.evalJs('document.getElementById("notes-fly-btn")?.click()');
  await waitFor(() => cdp.evalJs(`(() => {
    const frame = document.getElementById('folio-host')?.shadowRoot?.querySelector('iframe.galaxy-frame')
      || document.querySelector('iframe.galaxy-frame');
    const st = frame?.contentWindow?.StudyGalaxy?.getAndromedaState?.();
    return Boolean(st && st.flightActive === true);
  })()`), 5000);
  await cdp.evalJs('document.getElementById("notes-mode-btn")?.click()');
  await waitFor(() => cdp.evalJs('Boolean(document.querySelector("[data-testid=fast-notes-list]"))'));

  // 8c. Searchable Tools Hub Catalog + Custom Select Vertical Dropdown + Alarm Countdown Topbar Pill Geometry
  await cdp.evalJs('location.hash = "#study"');
  await waitFor(() => cdp.evalJs('Boolean(document.querySelector("[data-testid=tools-catalog-search]") && document.querySelector("[data-testid=tools-catalog-grid]"))'));

  await cdp.evalJs('location.hash = "#home"');
  await waitFor(() => cdp.evalJs('Boolean(document.querySelector("select"))'));
  const popAndAlarmGeo = await cdp.evalJs(`(() => {
    const sel = document.querySelector('select');
    sel?.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true, button: 0 }));
    const menu = document.getElementById('px-select-menu');
    const opts = menu ? Array.from(menu.querySelectorAll('.px-menu__opt')) : [];
    const menuVertical = Boolean(
      menu && !menu.hidden &&
      getComputedStyle(menu).flexDirection === 'column' &&
      opts.length >= 2 &&
      opts[1].getBoundingClientRect().top >= opts[0].getBoundingClientRect().bottom - 2
    );
    document.body.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, button: 0 }));

    // Simulate active 11h9m countdown badge on #alarm-btn and verify zero overlap with adjacent topbar buttons
    const alarmBtn = document.getElementById('alarm-btn');
    const alarmBadge = alarmBtn?.querySelector('[data-testid="alarm-badge"]');
    if (alarmBadge) { alarmBadge.hidden = false; alarmBadge.textContent = '11h9m'; }
    const actions = Array.from(document.querySelectorAll('#topbar .topbar__actions > *')).filter((n) => !n.hidden);
    let alarmNoOverlap = true;
    for (let i = 0; i < actions.length - 1; i++) {
      const a = actions[i].getBoundingClientRect();
      const b = actions[i + 1].getBoundingClientRect();
      if (a.right > b.left + 1) alarmNoOverlap = false;
    }
    return { menuVertical, alarmNoOverlap };
  })()`);
  assert.equal(popAndAlarmGeo.menuVertical, true, 'Custom <select> #px-select-menu must render vertically stacked options');
  assert.equal(popAndAlarmGeo.alarmNoOverlap, true, 'Topbar #alarm-btn countdown badge must stay inline without overlapping neighbor icons');

  // 9. 10-Viewport Zero-Overflow Geometry Sweep across key routes
  const viewports = [
    [1440, 900, false],
    [1280, 800, false],
    [960, 680, false],
    [884, 1104, true],
    [820, 1180, true],
    [768, 1024, true],
    [412, 915, true],
    [390, 844, true],
    [375, 667, true],
    [344, 882, true]
  ];
  for (const [w, h, mob] of viewports) {
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: mob });
    for (const route of ['#home', '#today', '#tasks', '#timetable', '#notes', '#study/records', '#settings/general']) {
      await cdp.evalJs(`location.hash = ${JSON.stringify(route)}`);
      await new Promise((r) => setTimeout(r, 120));
      const ov = await cdp.evalJs('({ sw: document.documentElement.scrollWidth, iw: window.innerWidth })');
      assert.ok(ov.sw <= ov.iw + 1, `Horizontal overflow at ${w}x${h} on ${route}: scrollWidth=${ov.sw} > innerWidth=${ov.iw}`);
    }
    if (mob && w <= 420) {
      const moreOk = await cdp.evalJs('Boolean(document.querySelector("[data-testid=tabbar-more-btn]"))');
      assert.equal(moreOk, true, `Mobile tabbar-more-btn missing at ${w}x${h}`);
      if (w === 390) {
        await cdp.evalJs('document.querySelector("[data-testid=tabbar-more-btn]")?.click()');
        await new Promise((r) => setTimeout(r, 300));
        const drawerHitOk = await cdp.evalJs(`(() => {
          const sb = document.getElementById('sidebar');
          const navBtn = sb?.querySelector('.navitem[data-view="notes"]');
          if (!sb?.classList.contains('is-open') || !navBtn) return false;
          const r = navBtn.getBoundingClientRect();
          const hit = document.elementFromPoint(r.left + r.width * 0.5, r.top + r.height * 0.5);
          const clickable = Boolean(hit && sb.contains(hit));
          if (clickable) hit.click();
          return clickable && !sb.classList.contains('is-open');
        })()`);
        assert.equal(drawerHitOk, true, 'Mobile Menu drawer (#sidebar.is-open) must sit above #sidebar-scrim and be clickable');
      }
    }
  }

  assert.equal(pageErrors.length, 0, `Page errors: ${pageErrors.join(' | ')}`);
  assert.equal(consoleErrors.length, 0, `Console errors: ${consoleErrors.join(' | ')}`);
  assert.equal(httpErrors.length, 0, `HTTP errors: ${httpErrors.join(' | ')}`);

  console.log(`PASS: Chrome CDP E2E verified Vanir V11.1.0 (${expectedBuild}, release=${isReleaseRun}) across 10 viewports (1440x900..344x882).`);
} finally {
  try { cdp?.close(); } catch (_) {}
  const waitExit = (proc) => new Promise((resolve) => {
    if (!proc || proc.exitCode !== null || proc.signalCode !== null) return resolve();
    const timer = setTimeout(resolve, 1500);
    proc.once('exit', () => { clearTimeout(timer); resolve(); });
    try { proc.kill('SIGTERM'); } catch (_) { clearTimeout(timer); resolve(); }
  });
  await Promise.all([waitExit(chromeProc), waitExit(srvProc)]);
  try { fs.rmSync(tmpDataDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }); } catch (_) {}
  try { fs.rmSync(tmpChromeDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }); } catch (_) {}
}
