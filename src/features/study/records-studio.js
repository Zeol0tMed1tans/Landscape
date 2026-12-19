/**
 * @fileoverview Academic Records Studio — Grades + SHSID GPA (Art=1 & custom credits) + Report Card.
 */
import { clear, el } from '../../ui/dom.js';
import { isZh, t } from '../../core/i18n.js';
import { st } from './study-i18n.js';
import { getCalc, getShsidGpa, getStore, getU } from '../../core/env.js';

let recTab = 'gpa';
const locText = (v) => (v && typeof v === 'object' ? (isZh() ? (v.zh || v.en || '') : (v.en || v.zh || '')) : String(v || ''));

function loadGpaState(G) {
  const store = getStore();
  let raw = store?.settings?.()?.gpaModel;
  let migrated = false;
  if (!raw || typeof raw !== 'object') {
    try {
      const legacy = localStorage.getItem('shsid.gpa.v1');
      if (legacy) {
        raw = JSON.parse(legacy);
        migrated = Boolean(raw && typeof raw === 'object');
      }
    } catch (_) {}
  }
  const clean = G.sanitizeState(raw);
  if (migrated && store?.setSettings) {
    try {
      store.setSettings({ gpaModel: JSON.parse(JSON.stringify(clean)) });
      localStorage.removeItem('shsid.gpa.v1');
    } catch (_) {}
  }
  return clean;
}

function saveGpaState(state) {
  const store = getStore();
  if (!store?.setSettings) return;
  try {
    store.setSettings({ gpaModel: JSON.parse(JSON.stringify(state)) });
  } catch (_) {}
}

function renderGpaPane() {
  const G = getShsidGpa();
  if (!G) return el('div', { className: 'empty', text: st('rec_gpa_unavailable') });

  const state = loadGpaState(G);
  const root = el('div', 'stack');

  const draw = () => {
    clear(root);
    const schedules = G.schedulesForGrade(state.grade);
    const schedule = G.scheduleById(state.scheduleId);
    const live = G.computeState(state);
    const semData = live.semesters[state.activeSemester];
    const semInputs = state.semesters[state.activeSemester] || {};

    const gradeSel = el('select', { className: 'select', 'aria-label': isZh() ? '年级' : 'Grade' },
      ...G.GRADES.map((g) => el('option', { value: String(g), text: isZh() ? `${g} 年级` : `Grade ${g}` }))
    );
    gradeSel.value = String(state.grade);
    gradeSel.addEventListener('change', () => {
      state.grade = Number(gradeSel.value);
      const nextList = G.schedulesForGrade(state.grade);
      state.scheduleId = nextList[0].id;
      Object.assign(state, G.sanitizeState(state));
      saveGpaState(state);
      draw();
    });

    const schSel = el('select', { className: 'select', 'aria-label': isZh() ? '课程方案' : 'Schedule' },
      ...schedules.map((sc) => el('option', { value: sc.id, text: locText(sc.label) }))
    );
    schSel.value = schedule.id;
    schSel.addEventListener('change', () => {
      state.scheduleId = schSel.value;
      Object.assign(state, G.sanitizeState(state));
      saveGpaState(state);
      draw();
    });

    const semSeg = el('div', { className: 'seg', role: 'tablist' }, ...[['s1', isZh() ? '第一学期' : 'Sem 1'], ['s2', isZh() ? '第二学期' : 'Sem 2']].map(([k, lbl]) => el('button', {
      type: 'button',
      role: 'tab',
      'aria-selected': String(state.activeSemester === k),
      className: `seg__btn${state.activeSemester === k ? ' is-active' : ''}`,
      text: lbl,
      onClick: () => { state.activeSemester = k; saveGpaState(state); draw(); }
    })));

    const uwSeg = el('div', { className: 'seg', role: 'tablist', 'data-testid': 'gpa-unweighted-seg' },
      ...[['simple', isZh() ? '按课程' : 'By Course'], ['credit', isZh() ? '按学分' : 'By Credit']].map(([mode, lbl]) => el('button', {
        type: 'button',
        role: 'tab',
        'aria-selected': String((state.unweightedMode || 'simple') === mode),
        className: `seg__btn${(state.unweightedMode || 'simple') === mode ? ' is-active' : ''}`,
        text: lbl,
        onClick: () => {
          state.unweightedMode = mode;
          saveGpaState(state);
          draw();
        }
      }))
    );

    const syncGradesBtn = el('button', {
      type: 'button',
      className: 'btn btn--xs btn--soft',
      'data-testid': 'gpa-sync-grades-btn',
      text: isZh() ? '从我的成绩同步' : 'Sync from My Grades',
      onClick: () => {
        const calc = getCalc();
        const store = getStore();
        if (!calc || !store) return;
        const hw = (store.all('homework') || []).filter((x) => x && !x._del);
        const computed = calc.compute(hw, { cutoff: store.settings().cutoff || '' });
        let updated = 0;
        for (const slotDef of schedule.slots) {
          const sTitle = String(locText(slotDef.label) || slotDef.id).toLowerCase();
          const subj = store.activeSubjects().find((s) => {
            const nm = String(store.subjectName(s.id) || '').toLowerCase();
            return nm && (sTitle.includes(nm) || nm.includes(sTitle));
          });
          if (!subj) continue;
          const avg = computed.bySubject?.[subj.id]?.numberAverage;
          if (avg === null || avg === undefined) continue;
          const curInp = semInputs[slotDef.id] || { level: slotDef.levels[0].id, score: '', credit: '', customGpa: '', offset: '' };
          curInp.score = String(Math.round(avg * 10) / 10);
          const wanted = String(curInp.level || '');
          const hasLv = slotDef.levels.some((l) => l.id === wanted);
          if (!hasLv) {
            const fallbackLv = wanted === 'H+' ? 'H' : wanted === 'S+' ? 'S' : slotDef.levels[0].id;
            curInp.level = slotDef.levels.some((l) => l.id === fallbackLv) ? fallbackLv : slotDef.levels[0].id;
          }
          semInputs[slotDef.id] = curInp;
          updated++;
        }
        if (updated > 0) { saveGpaState(state); draw(); }
      }
    });

    const toggleVeil = (e) => e.currentTarget?.classList?.toggle('is-revealed');
    const veilAttrs = (text) => ({
      className: 'stat-tile__val score-veil',
      role: 'button',
      tabIndex: 0,
      'aria-label': isZh() ? '点击显隐数值' : 'Toggle veiled score',
      onClick: toggleVeil,
      onKeydown: (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleVeil(e); }
      },
      text
    });
    const weightedValEl = el('div', veilAttrs(live.weightedGPA === null ? '—' : live.weightedGPA.toFixed(3)));
    const unweightedValEl = el('div', veilAttrs(live.unweightedGPA === null ? '—' : live.unweightedGPA.toFixed(3)));
    const semCredValEl = el('div', { className: 'stat-tile__val', text: String(semData.credits || 0) });
    const maxValEl = el('div', veilAttrs(live.maxGPA?.gpa ? live.maxGPA.gpa.toFixed(3) : '—'));

    const hero = el('div', 'stat-row',
      el('div', 'stat-tile',
        el('span', { className: 'stat-tile__label', text: isZh() ? '累计加权 GPA' : 'Weighted GPA' }),
        weightedValEl
      ),
      el('div', 'stat-tile',
        el('span', { className: 'stat-tile__label', text: isZh() ? '未加权均分' : 'Unweighted' }),
        unweightedValEl
      ),
      el('div', 'stat-tile',
        el('span', { className: 'stat-tile__label', text: isZh() ? '当前学期学分' : 'Sem Credits' }),
        semCredValEl
      ),
      el('div', 'stat-tile',
        el('span', { className: 'stat-tile__label', text: isZh() ? '方案上限' : 'Max Possible' }),
        maxValEl
      )
    );

    const badgeMap = new Map();
    const refreshLiveTotals = () => {
      const nextLive = G.computeState(state);
      const nextSem = nextLive.semesters[state.activeSemester];
      weightedValEl.textContent = nextLive.weightedGPA === null ? '—' : nextLive.weightedGPA.toFixed(3);
      unweightedValEl.textContent = nextLive.unweightedGPA === null ? '—' : nextLive.unweightedGPA.toFixed(3);
      semCredValEl.textContent = String(nextSem.credits || 0);
      maxValEl.textContent = nextLive.maxGPA?.gpa ? nextLive.maxGPA.gpa.toFixed(3) : '—';
      for (const [sid, bNode] of badgeMap.entries()) {
        const rr = nextSem.rows.find((row) => row.slot.id === sid);
        bNode.textContent = rr?.selected ? `${rr.score.badge} · ${rr.value.toFixed(2)}${rr.isCustomGpa ? ' *' : ''}` : '';
      }
    };

    const gridCols = { gridTemplateColumns: 'minmax(115px, 1.25fr) minmax(66px, 0.65fr) minmax(72px, 0.72fr) minmax(58px, 0.55fr) minmax(64px, 0.58fr) minmax(78px, 0.72fr)', minWidth: '520px' };
    const rowsEl = el('div', 'stack');
    rowsEl.appendChild(el('div', { className: 'gpa-slot', style: gridCols },
      el('span', { className: 'field__label', text: isZh() ? '课程' : 'Subject' }),
      el('span', { className: 'field__label', text: isZh() ? '等级' : 'Level' }),
      el('span', { className: 'field__label', text: isZh() ? '分数' : 'Score' }),
      el('span', { className: 'field__label', text: isZh() ? '学分' : 'Credits' }),
      el('span', { className: 'field__label', text: isZh() ? '加权偏移' : 'Offset' }),
      el('span', { className: 'field__label', text: isZh() ? '自定义总评' : 'Overall GPA' })
    ));

    for (const slotDef of schedule.slots) {
      const inp = semInputs[slotDef.id] || { level: slotDef.levels[0].id, score: '', credit: '', customGpa: '' };
      semInputs[slotDef.id] = inp;
      const lvlObj = G.levelOf(slotDef, inp.level);
      const r = semData.rows.find((row) => row.slot.id === slotDef.id);
      const badgeEl = el('span', { className: 'cmdk__meta mono', style: { marginLeft: '6px' }, text: r?.selected ? `${r.score.badge} · ${r.value.toFixed(2)}${r.isCustomGpa ? ' *' : ''}` : '' });
      badgeMap.set(slotDef.id, badgeEl);

      const slotTitle = locText(slotDef.label) || slotDef.id;
      const lvlSel = el('select', { className: 'select', 'aria-label': `${slotTitle} level` },
        ...slotDef.levels.map((lv) => el('option', { value: lv.id, text: locText(lv.label) }))
      );
      lvlSel.value = inp.level;
      lvlSel.addEventListener('change', () => {
        inp.level = lvlSel.value;
        saveGpaState(state);
        draw();
      });

      const scoreInp = el('input', { type: 'text', className: 'input', value: inp.score || '', placeholder: '95 / A' });
      scoreInp.addEventListener('input', () => {
        inp.score = scoreInp.value;
        saveGpaState(state);
        refreshLiveTotals();
      });
      scoreInp.addEventListener('change', () => {
        inp.score = scoreInp.value;
        saveGpaState(state);
        draw();
      });

      const defCredit = lvlObj.credit || slotDef.credit;
      const credInp = el('input', {
        type: 'number',
        className: 'input',
        min: 0.5,
        max: 20,
        step: 0.5,
        value: inp.credit !== '' && inp.credit !== undefined ? String(inp.credit) : '',
        placeholder: String(defCredit),
        'aria-label': `${slotTitle} credits`
      });
      credInp.addEventListener('input', () => {
        const v = Number(credInp.value);
        inp.credit = (!credInp.value.trim() || !isFinite(v) || v <= 0 || v > 20) ? '' : v;
        saveGpaState(state);
        refreshLiveTotals();
      });
      credInp.addEventListener('change', () => {
        const v = Number(credInp.value);
        inp.credit = (!credInp.value.trim() || !isFinite(v) || v <= 0 || v > 20) ? '' : v;
        saveGpaState(state);
        draw();
      });

      const autoVal = (!r?.isCustomGpa && r?.selected && r?.value !== null)
        ? r.value.toFixed(2)
        : (isZh() ? '自动' : 'Auto');
      const customGpaInp = el('input', {
        type: 'number',
        className: 'input',
        'data-testid': 'gpa-custom-overall-input',
        'data-slot-id': slotDef.id,
        min: 0,
        max: 5,
        step: 0.01,
        value: inp.customGpa !== '' && inp.customGpa !== undefined ? String(inp.customGpa) : '',
        placeholder: autoVal,
        'aria-label': `${slotTitle} custom overall GPA`
      });
      const applyCustomGpa = () => {
        const rawG = customGpaInp.value.trim();
        const vG = Number(rawG);
        inp.customGpa = (!rawG || !isFinite(vG) || vG < 0 || vG > 5) ? '' : Math.round(vG * 1000) / 1000;
        saveGpaState(state);
      };
      customGpaInp.addEventListener('input', () => { applyCustomGpa(); refreshLiveTotals(); });
      customGpaInp.addEventListener('change', () => { applyCustomGpa(); draw(); });

      const offInp = el('input', {
        type: 'number',
        className: 'input',
        'data-testid': `gpa-row-offset-${slotDef.id}`,
        min: -1.5,
        max: 1.5,
        step: 0.05,
        value: inp.offset !== '' && inp.offset !== undefined ? String(inp.offset) : '',
        placeholder: String(lvlObj.offset ?? 0),
        'aria-label': `${slotTitle} offset`
      });
      const applyOffset = () => {
        const rawO = offInp.value.trim();
        const vO = Number(rawO);
        inp.offset = (!rawO || !isFinite(vO) || vO < -1.5 || vO > 1.5) ? '' : Math.round(vO * 1000) / 1000;
        saveGpaState(state);
      };
      offInp.addEventListener('input', () => { applyOffset(); refreshLiveTotals(); });
      offInp.addEventListener('change', () => { applyOffset(); draw(); });

      rowsEl.appendChild(el('div', { className: 'gpa-slot', style: gridCols },
        el('div', null,
          el('strong', { text: slotTitle }),
          badgeEl
        ),
        lvlSel,
        scoreInp,
        credInp,
        offInp,
        customGpaInp
      ));
    }

    root.appendChild(el('div', 'card card--pad stack',
      el('div', 'row row--wrap row--between',
        el('div', 'row row--wrap', gradeSel, schSel, semSeg),
        el('div', 'row row--wrap', uwSeg, syncGradesBtn)
      ),
      hero,
      el('div', 'vanir-study-table-wrap', rowsEl)
    ));
  };

  draw();
  return root;
}

export function parseSubjectOverride(raw, calc) {
  const str = String(raw ?? '').trim();
  if (!str) return null;
  const up = str.toUpperCase();
  if (calc?.isLetter?.(up)) {
    return { gpa: calc.POINTS[up], label: up };
  }
  const hasPct = str.endsWith('%');
  const num = Number(hasPct ? str.slice(0, -1).trim() : str);
  if (!isFinite(num) || num < 0) return null;
  if (!hasPct && num <= 5 && (str.includes('.') || num <= 4.5)) {
    return { gpa: Math.round(num * 1000) / 1000, label: num.toFixed(2) };
  }
  if (num <= 100) {
    const letter = calc?.letterOf?.(num);
    if (letter && calc.POINTS[letter] !== undefined) {
      return { gpa: calc.POINTS[letter], label: `${num}% (${letter})` };
    }
  }
  return null;
}

function computeGradesSummary(store, calc) {
  const s = store.settings();
  const done = store.all('homework').filter((h) => h && !h._del && h.status === 'done' && calc.isScored(h));
  const res = calc.compute(done, {
    method: s.method || 'mean',
    examMethod: s.examMethod || 'points',
    cutoff: s.cutoff ?? '',
    weights: s.weights,
    dailyScore: s.dailyScore,
    letterValue: s.letterValue
  });
  const overrides = { ...(s.subjectScoreOverrides || {}) };
  const rows = [];
  const seen = new Set();
  for (const sub of store.activeSubjects()) {
    seen.add(sub.id);
    const auto = res.bySubject?.[sub.id] || null;
    const rawOvr = overrides[sub.id] ?? '';
    const parsedOvr = parseSubjectOverride(rawOvr, calc);
    const effGpa = parsedOvr ? parsedOvr.gpa : (auto?.gpa ?? null);
    rows.push({ sid: sub.id, name: store.subjectName(sub.id), color: store.subjectColor(sub.id), auto, rawOvr, parsedOvr, effGpa });
  }
  for (const [sid, b] of Object.entries(res.bySubject || {})) {
    if (seen.has(sid)) continue;
    const rawOvr = overrides[sid] ?? '';
    const parsedOvr = parseSubjectOverride(rawOvr, calc);
    const effGpa = parsedOvr ? parsedOvr.gpa : (b?.gpa ?? null);
    rows.push({ sid, name: store.subjectName(sid) || sid, color: store.subjectColor(sid), auto: b, rawOvr, parsedOvr, effGpa });
  }
  const scored = rows.filter((r) => r.effGpa !== null && isFinite(r.effGpa));
  const overallGpa = scored.length ? scored.reduce((acc, r) => acc + r.effGpa, 0) / scored.length : res.total.gpa;
  return { s, done, res, overrides, rows, overallGpa };
}

function renderGradesPane() {
  const store = getStore();
  const calc = getCalc();
  const root = el('div', 'card card--pad stack');

  const draw = () => {
    clear(root);
    const sum = computeGradesSummary(store, calc);
    const saveOvr = (sid, val) => {
      const next = { ...(store.settings().subjectScoreOverrides || {}) };
      if (!val) delete next[sid];
      else next[sid] = val;
      store.setSettings({ subjectScoreOverrides: next });
    };

    const list = sum.rows.map((r) => {
      const chipEl = el('span', {
        className: 'mono chip',
        text: r.effGpa !== null ? `${r.effGpa.toFixed(2)}${r.parsedOvr ? ' *' : (r.auto?.count ? ` (${r.auto.count})` : '')}` : '—'
      });
      const ovrIn = el('input', {
        type: 'text',
        className: 'input mono',
        'data-testid': 'grades-subject-override-input',
        'data-subject-id': r.sid,
        value: r.rawOvr,
        placeholder: r.auto?.gpa !== null && r.auto?.gpa !== undefined ? r.auto.gpa.toFixed(2) : (isZh() ? '分数 / A+ / 4.2' : '95 / A+ / 4.2'),
        'aria-label': `${r.name} overall score override`,
        style: { width: '112px', minHeight: '28px', padding: '2px 6px', fontSize: '12px' }
      });
      ovrIn.addEventListener('change', () => {
        saveOvr(r.sid, ovrIn.value.trim());
        draw();
      });
      return el('div', 'kv-row',
        el('div', 'row',
          el('span', { className: 'taskrow__dot', style: { background: r.color } }),
          el('strong', { text: r.name })
        ),
        el('div', 'row',
          ovrIn,
          r.rawOvr ? el('button', {
            type: 'button',
            className: 'btn btn--xs btn--ghost',
            'aria-label': t('undo'),
            text: '×',
            onClick: () => { saveOvr(r.sid, ''); draw(); }
          }) : null,
          chipEl
        )
      );
    });

    root.appendChild(el('div', 'stat-row',
      el('div', 'stat-tile', el('span', { className: 'stat-tile__label', text: st('rec_weighted_gpa') }), el('div', { className: 'stat-tile__val', 'data-testid': 'grades-overall-gpa', text: sum.overallGpa !== null ? sum.overallGpa.toFixed(3) : '—' })),
      el('div', 'stat-tile', el('span', { className: 'stat-tile__label', text: st('rec_scored_items') }), el('div', { className: 'stat-tile__val', text: String(sum.res.counted ?? sum.done.length) }))
    ));

    // Pure-SVG Grade Trend Line Chart (0 innerHTML)
    const ns = 'http://www.w3.org/2000/svg';
    const mkSvg = (tag, attrs = {}) => {
      const n = document.createElementNS(ns, tag);
      for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, String(v));
      return n;
    };
    const pts = sum.done
      .map((it) => ({
        date: String(it.completedAt || it.dueDate || '').slice(0, 10),
        pct: calc?.itemPercent ? calc.itemPercent(it, sum.s.letterValue) : null
      }))
      .filter((p) => p.pct !== null && isFinite(p.pct))
      .sort((a, b) => a.date.localeCompare(b.date));
    const trendSvg = mkSvg('svg', { viewBox: '0 0 360 110', class: 'vanir-grade-trend-svg', 'data-testid': 'grades-trend-svg', role: 'img', 'aria-label': 'Grade trend' });
    trendSvg.appendChild(mkSvg('line', { x1: 28, y1: 12, x2: 28, y2: 92, stroke: 'currentColor', 'stroke-opacity': '0.25' }));
    trendSvg.appendChild(mkSvg('line', { x1: 28, y1: 92, x2: 348, y2: 92, stroke: 'currentColor', 'stroke-opacity': '0.25' }));
    if (pts.length >= 1) {
      const coords = pts.map((p, i) => {
        const x = pts.length === 1 ? 188 : 34 + (i / (pts.length - 1)) * 308;
        const y = 92 - Math.max(0, Math.min(100, p.pct)) * 0.78;
        return [Math.round(x * 10) / 10, Math.round(y * 10) / 10, p];
      });
      if (coords.length >= 2) {
        trendSvg.appendChild(mkSvg('polyline', {
          fill: 'none',
          stroke: 'var(--accent)',
          'stroke-width': '2.2',
          points: coords.map((c) => `${c[0]},${c[1]}`).join(' ')
        }));
      }
      for (const [cx, cy] of coords) {
        trendSvg.appendChild(mkSvg('circle', { cx, cy, r: 3.5, fill: 'var(--accent)' }));
      }
    }
    const yLbl100 = mkSvg('text', { x: 4, y: 16, 'font-size': '9', fill: 'currentColor', opacity: '0.6' });
    yLbl100.textContent = '100';
    const yLbl0 = mkSvg('text', { x: 10, y: 94, 'font-size': '9', fill: 'currentColor', opacity: '0.6' });
    yLbl0.textContent = '0';
    trendSvg.appendChild(yLbl100);
    trendSvg.appendChild(yLbl0);
    root.appendChild(el('div', 'card card--quiet card--pad stack',
      el('strong', { text: isZh() ? '成绩趋势' : 'Grade Trend' }),
      trendSvg
    ));

    // Per-subject formula weights editor (backed by CALC.weightsForSubject)
    const activeSubs = store.activeSubjects();
    if (activeSubs.length && calc?.weightsForSubject) {
      const weightsBox = el('div', 'stack');
      weightsBox.hidden = true;
      const wToggle = el('button', {
        type: 'button',
        className: 'btn btn--xs btn--soft',
        'data-testid': 'grades-subject-weights-btn',
        text: isZh() ? '分科权重设置' : 'Per-Subject Weights',
        onClick: () => { weightsBox.hidden = !weightsBox.hidden; }
      });
      for (const sub of activeSubs) {
        const w = calc.weightsForSubject(sub.id, store.settings());
        const saveW = (cat, val) => {
          const allSw = { ...(store.settings().subjectWeights || {}) };
          const cur = { ...(allSw[sub.id] || w) };
          const n = Math.max(0, Math.min(100, Number(val) || 0));
          cur[cat] = n;
          allSw[sub.id] = cur;
          store.setSettings({ subjectWeights: allSw });
        };
        weightsBox.appendChild(el('div', 'kv-row',
          el('span', { text: store.subjectName(sub.id) }),
          el('div', 'row row--wrap',
            ...(calc.CATEGORIES || ['homework', 'test', 'project', 'exam', 'essay']).map((cat) => {
              const inp = el('input', {
                type: 'number',
                className: 'input mono',
                min: 0, max: 100, step: 5,
                value: String(w[cat] ?? 0),
                'aria-label': `${store.subjectName(sub.id)} ${cat} weight`,
                style: { width: '52px', padding: '2px 4px', fontSize: '11px' }
              });
              inp.addEventListener('change', () => saveW(cat, inp.value));
              return el('label', 'row', el('span', { className: 'cmdk__meta', text: cat.slice(0, 2).toUpperCase() }), inp);
            })
          )
        ));
      }
      root.appendChild(el('div', 'stack', el('div', 'row', wToggle), weightsBox));
    }

    root.appendChild(el('p', { className: 'cmdk__meta', text: isZh() ? '可输入各科自定义总评（百分制、等第或 0–5 绩点）覆盖自动计算；留空则自动计算。' : 'Enter a custom subject overall score (%, letter, or 0–5 GPA) to override, or leave blank for auto.' }));
    for (const row of (list.length ? list : [el('div', { className: 'empty', text: t('task_empty') })])) {
      root.appendChild(row);
    }
  };

  draw();
  return root;
}

function renderReportPane() {
  const store = getStore();
  const u = getU();
  const calc = getCalc();
  const sum = computeGradesSummary(store, calc);
  const s = sum.s;
  const todayStr = u.formatDateLong(u.today(), isZh() ? 'zh' : 'en');
  const cutoffStr = s.cutoff ? u.formatDateLong(s.cutoff, isZh() ? 'zh' : 'en') : todayStr;
  const stats = store.stats();

  return el('div', 'card card--pad stack',
    el('div', 'row row--between',
      el('strong', { text: isZh() ? `成绩简报 · ${todayStr}` : `Academic Report · ${todayStr}` }),
      el('button', { type: 'button', className: 'btn btn--sm no-print', text: isZh() ? '打印' : 'Print', onClick: () => globalThis.print() })
    ),
    el('p', { className: 'cmdk__meta', text: isZh() ? `自 ${cutoffStr} 起的已评分记录纳入统计。` : `Only scored work from ${cutoffStr} onwards counts.` }),
    el('div', 'stat-row',
      el('div', 'stat-tile', el('span', { className: 'stat-tile__label', text: st('rec_overall_gpa') }), el('div', { className: 'stat-tile__val', text: sum.overallGpa !== null ? sum.overallGpa.toFixed(2) : '—' })),
      el('div', 'stat-tile', el('span', { className: 'stat-tile__label', text: isZh() ? '已完成任务' : 'Completed' }), el('div', { className: 'stat-tile__val', text: String(stats.done) })),
      el('div', 'stat-tile', el('span', { className: 'stat-tile__label', text: isZh() ? '累计专注' : 'Total Focus' }), el('div', { className: 'stat-tile__val', text: u.fmtMinutes(stats.minutesTotal) }))
    )
  );
}

export function renderRecordsStudio() {
  const root = el('div', 'stack');
  const slot = el('div', 'stack');
  const draw = () => {
    clear(slot);
    if (recTab === 'gpa') slot.appendChild(renderGpaPane());
    else if (recTab === 'grades') slot.appendChild(renderGradesPane());
    else slot.appendChild(renderReportPane());
  };

  const tabs = el('div', { className: 'seg', role: 'tablist' }, ...[
    ['gpa', 'SHSID GPA'],
    ['grades', isZh() ? '成绩概览' : 'Grades'],
    ['report', isZh() ? '报告单' : 'Report card']
  ].map(([id, lbl]) => el('button', {
    type: 'button',
    role: 'tab',
    'aria-selected': String(recTab === id),
    className: `seg__btn${recTab === id ? ' is-active' : ''}`,
    text: lbl,
    onClick: () => {
      recTab = id;
      Array.from(tabs.children).forEach((b, i) => {
        const active = ['gpa', 'grades', 'report'][i] === id;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-selected', String(active));
      });
      draw();
    }
  })));

  root.appendChild(tabs);
  root.appendChild(slot);
  draw();
  return root;
}
