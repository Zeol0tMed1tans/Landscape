/**
 * @fileoverview Compact Academic Utilities — Countdown, Attendance, Reading Log,
 * Formula Sheet, Periodic Table & Expandable Accordion Modules (+ / - inline).
 */
import { clear, el } from '../../ui/dom.js';
import { isZh, t } from '../../core/i18n.js';
import { st } from './study-i18n.js';
import { getStore, getSync, getU } from '../../core/env.js';
import { openSubjectsManager } from '../settings/settings-view.js';
import { showToast } from '../../ui/toast.js';

/**
 * Full-row + / - accordion card matching V10 clean inline expansion ergonomics.
 */
function accordionModule(title, defaultOpen, buildContent) {
  let open = Boolean(defaultOpen);
  const ind = el('span', { className: 'modrow__ind mono', 'aria-hidden': 'true', text: open ? '-' : '+' });
  const body = el('div', 'modrow__body');
  body.style.display = open ? 'flex' : 'none';
  if (open) body.appendChild(buildContent());

  const headerBtn = el('button', {
    type: 'button',
    className: 'modrow__head',
    'aria-expanded': open ? 'true' : 'false',
    onClick: () => {
      open = !open;
      headerBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      headerBtn.parentElement?.classList.toggle('is-open', open);
      ind.textContent = open ? '-' : '+';
      body.style.display = open ? 'flex' : 'none';
      if (open && !body.hasChildNodes()) body.appendChild(buildContent());
    }
  }, el('strong', { text: title }), ind);

  return el('div', { className: `card modrow${open ? ' is-open' : ''}` }, headerBtn, body);
}

/**
 * Deterministic Aufbau electron configuration (supports Cr/Cu/Mo/Ag/Au exceptions).
 * @param {number} z Atomic number 1..118
 */
export function electronConfigOf(z) {
  const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
  const toSup = (n) => String(n).split('').map((d) => SUP[Number(d)] || d).join('');
  const ORDER = [
    ['1s', 2], ['2s', 2], ['2p', 6], ['3s', 2], ['3p', 6],
    ['4s', 2], ['3d', 10], ['4p', 6], ['5s', 2], ['4d', 10],
    ['5p', 6], ['6s', 2], ['4f', 14], ['5d', 10], ['6p', 6],
    ['7s', 2], ['5f', 14], ['6d', 10], ['7p', 6]
  ];
  const EXC = {
    24: { '4s': 1, '3d': 5 },
    29: { '4s': 1, '3d': 10 },
    42: { '5s': 1, '4d': 5 },
    47: { '5s': 1, '4d': 10 },
    79: { '6s': 1, '5d': 10 }
  };
  let rem = Math.max(1, Math.min(118, Math.floor(Number(z) || 1)));
  const counts = {};
  const list = [];
  for (const [label, cap] of ORDER) {
    if (rem <= 0) break;
    const take = Math.min(rem, cap);
    counts[label] = take;
    list.push({ label, cap, count: take });
    rem -= take;
  }
  const ex = EXC[Math.max(1, Math.min(118, Math.floor(Number(z) || 1)))];
  if (ex) {
    for (const item of list) {
      if (ex[item.label] !== undefined) item.count = ex[item.label];
    }
  }
  return {
    subshells: list,
    text: list.map((x) => `${x.label}${toSup(x.count)}`).join(' ')
  };
}

export function renderUtilitiesStudio(initialSub = '') {
  const store = getStore();
  const u = getU();
  const root = el('div', 'stack');

  // 1. Countdowns
  root.appendChild(accordionModule(isZh() ? '重要日倒计时' : 'Countdowns', initialSub === 'countdown' || !initialSub, () => {
    const box = el('div', 'stack');
    const draw = () => {
      clear(box);
      const tIn = el('input', { type: 'text', className: 'input', placeholder: isZh() ? '例如：AP 微积分考试' : 'e.g. Final Exam' });
      const dIn = el('input', { type: 'date', className: 'input', value: u.addDays(u.today(), 14) });
      const list = store.all('countdowns').filter((c) => c && !c._del);

      box.appendChild(el('div', 'row row--wrap', tIn, dIn, el('button', {
        type: 'button',
        className: 'btn btn--sm btn--primary',
        text: t('add'),
        onClick: () => {
          if (!tIn.value.trim() || !dIn.value) return;
          store.add('countdowns', { title: tIn.value.trim(), date: dIn.value });
          showToast(t('toast_saved'), 'ok');
          draw();
        }
      })));
      for (const c of list) {
        const diff = u.diffDays(u.today(), c.date);
        box.appendChild(el('div', 'kv-row',
          el('strong', { text: c.title }),
          el('div', 'row',
            el('span', { className: 'chip chip--accent mono', text: diff >= 0 ? `${diff}d` : `${-diff}d ago` }),
            el('button', { type: 'button', className: 'btn btn--xs btn--ghost', text: t('delete'), onClick: () => { store.remove('countdowns', c.id); draw(); } })
          )
        ));
      }
    };
    draw();
    return box;
  }));

  // 2. Reading Log
  root.appendChild(accordionModule(isZh() ? '阅读记录' : 'Reading Log', initialSub === 'reading', () => {
    const box = el('div', 'stack');
    const draw = () => {
      clear(box);
      const bIn = el('input', { type: 'text', className: 'input', placeholder: isZh() ? '书名…' : 'Book title…' });
      const totIn = el('input', { type: 'number', className: 'input', value: '240' });
      totIn.style.maxWidth = '90px';
      box.appendChild(el('div', 'row', bIn, totIn, el('button', {
        type: 'button',
        className: 'btn btn--sm btn--primary',
        text: t('add'),
        onClick: () => {
          if (!bIn.value.trim()) return;
          store.add('reading', { title: bIn.value.trim(), current: 0, total: Math.max(1, Number(totIn.value) || 200) });
          draw();
        }
      })));
      for (const bk of store.all('reading').filter((b) => b && !b._del)) {
        const curPgIn = el('input', { type: 'number', className: 'input mono', min: 0, max: bk.total || 9999, value: String(bk.current || 0), 'aria-label': bk.title });
        curPgIn.style.maxWidth = '78px';
        curPgIn.addEventListener('change', () => {
          const clamped = Math.max(0, Math.min(bk.total || 9999, Number(curPgIn.value) || 0));
          store.patch('reading', bk.id, { current: clamped });
          draw();
        });
        box.appendChild(el('div', 'kv-row',
          el('span', { text: `${bk.title} (${bk.current || 0}/${bk.total})` }),
          el('div', 'row',
            curPgIn,
            el('button', { type: 'button', className: 'btn btn--xs btn--soft', text: '+10p', onClick: () => { store.patch('reading', bk.id, { current: Math.min(bk.total, (bk.current || 0) + 10) }); draw(); } }),
            el('button', { type: 'button', className: 'btn btn--xs btn--ghost', text: t('delete'), onClick: () => { store.remove('reading', bk.id); draw(); } })
          )
        ));
      }
    };
    draw();
    return box;
  }));

  // 2b. Attendance Tracker
  root.appendChild(accordionModule(isZh() ? '考勤与出勤记录' : 'Attendance Log', initialSub === 'attendance', () => {
    const box = el('div', 'stack');
    const draw = () => {
      clear(box);
      const subjects = store.activeSubjects();
      const subjSel = el('select', 'select',
        el('option', { value: '', text: t('unfiled') }),
        ...subjects.map((s) => el('option', { value: s.id, text: store.subjectName(s.id) }))
      );
      const dateIn = el('input', { type: 'date', className: 'input', value: u.today() });
      const statusSel = el('select', 'select',
        el('option', { value: 'present', text: isZh() ? '出勤' : 'Present' }),
        el('option', { value: 'late', text: isZh() ? '迟到' : 'Late' }),
        el('option', { value: 'absent', text: isZh() ? '缺勤' : 'Absent' })
      );

      const rows = store.all('attendance').filter((a) => a && !a._del);
      const counts = { present: 0, late: 0, absent: 0 };
      rows.forEach((r) => { if (counts[r.status] !== undefined) counts[r.status]++; });

      box.appendChild(el('div', 'stat-row',
        el('div', 'stat-tile', el('span', { className: 'stat-tile__label', text: isZh() ? '出勤' : 'Present' }), el('div', { className: 'stat-tile__val', text: String(counts.present) })),
        el('div', 'stat-tile', el('span', { className: 'stat-tile__label', text: isZh() ? '迟到' : 'Late' }), el('div', { className: 'stat-tile__val', text: String(counts.late) })),
        el('div', 'stat-tile', el('span', { className: 'stat-tile__label', text: isZh() ? '缺勤' : 'Absent' }), el('div', { className: 'stat-tile__val', text: String(counts.absent) }))
      ));

      box.appendChild(el('div', 'row row--wrap', dateIn, subjSel, statusSel, el('button', {
        type: 'button',
        className: 'btn btn--sm btn--primary',
        text: t('add'),
        onClick: () => {
          store.add('attendance', { date: dateIn.value || u.today(), subjectId: subjSel.value || '', status: statusSel.value || 'present' });
          showToast(t('toast_saved'), 'ok');
          draw();
        }
      })));

      for (const a of rows.slice().reverse().slice(0, 20)) {
        box.appendChild(el('div', 'kv-row',
          el('span', { text: `${a.date || ''} · ${store.subjectName(a.subjectId) || t('unfiled')} (${a.status})` }),
          el('button', { type: 'button', className: 'btn btn--xs btn--ghost', text: t('delete'), onClick: () => { store.remove('attendance', a.id); draw(); } })
        ));
      }
    };
    draw();
    return box;
  }));

  // 2c. Room File Transfer (/api/files/*)
  root.appendChild(accordionModule(isZh() ? '同房间文件快传' : 'File Transfer', initialSub === 'transfer', () => {
    const box = el('div', 'stack');
    const draw = async () => {
      clear(box);
      const sync = getSync();
      const code = sync?.state?.()?.code || '';
      if (!code) {
        box.appendChild(el('div', { className: 'cmdk__meta', text: isZh() ? '请先在“设置 → 同步与备份”生成或连接同步房间码，即可与同房间设备互传文件。' : 'Connect or generate a sync room code in Settings → Sync & Backup to transfer files across paired devices.' }));
        return;
      }
      const e2ee = Boolean(sync?.isE2ee?.());
      const wireCode = () => (e2ee ? (sync?.relayAuthCode?.() || code) : code);

      const fileInp = el('input', { type: 'file', className: 'sr-only' });
      const listSlot = el('div', 'stack');
      const loadFiles = async () => {
        clear(listSlot);
        try {
          const wCode = wireCode();
          const res = await fetch(`/api/files/list?code=${encodeURIComponent(wCode)}`);
          const j = await res.json();
          if (!j?.ok || !Array.isArray(j.files)) throw new Error('load failed');
          if (!j.files.length) {
            listSlot.appendChild(el('div', { className: 'cmdk__meta', text: t('task_empty') }));
            return;
          }
          for (const f of j.files) {
            const dlEl = e2ee
              ? el('button', {
                type: 'button',
                className: 'btn btn--xs btn--soft',
                text: isZh() ? '解密下载' : 'Decrypt & Save',
                onClick: async () => {
                  try {
                    const r = await fetch(`/api/files/get?code=${encodeURIComponent(wCode)}&id=${encodeURIComponent(f.id)}`);
                    const dec = await sync.decryptFile(new Uint8Array(await r.arrayBuffer()));
                    if (!dec) throw new Error('decrypt failed');
                    const blob = new Blob([dec.bytes], { type: dec.meta?.type || 'application/octet-stream' });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = dec.meta?.name || f.name || 'file';
                    a.click();
                    setTimeout(() => URL.revokeObjectURL(url), 1000);
                  } catch (_) {
                    showToast(t('toast_error'), 'error');
                  }
                }
              })
              : el('a', { className: 'btn btn--xs btn--soft', href: `/api/files/get?code=${encodeURIComponent(wCode)}&id=${encodeURIComponent(f.id)}`, text: isZh() ? '下载' : 'Download' });
            listSlot.appendChild(el('div', 'kv-row',
              el('span', { className: 'truncate', text: `${f.name} (${Math.max(1, Math.round((f.size || 0) / 1024))} KB)` }),
              el('div', 'row',
                dlEl,
                el('button', {
                  type: 'button',
                  className: 'btn btn--xs btn--ghost',
                  text: t('delete'),
                  onClick: async () => {
                    await fetch('/api/files/delete', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ code: wCode, id: f.id })
                    });
                    loadFiles();
                  }
                })
              )
            ));
          }
        } catch (_) {
          listSlot.appendChild(el('div', { className: 'cmdk__meta', text: t('toast_error') }));
        }
      };

      fileInp.addEventListener('change', async () => {
        const f = fileInp.files?.[0];
        if (!f) return;
        try {
          const wCode = wireCode();
          let upName = f.name;
          let upType = f.type || 'application/octet-stream';
          let upBody = f;
          if (e2ee) {
            const packed = await sync.encryptFile(await f.arrayBuffer(), { name: f.name, type: upType });
            if (packed) {
              upName = `enc-${Date.now().toString(36)}.lzk`;
              upType = 'application/octet-stream';
              upBody = packed;
            }
          }
          const res = await fetch(`/api/files/upload?code=${encodeURIComponent(wCode)}&name=${encodeURIComponent(upName)}&type=${encodeURIComponent(upType)}`, {
            method: 'POST',
            body: upBody
          });
          const j = await res.json();
          if (!j?.ok) throw new Error(j?.error || 'upload failed');
          showToast(t('toast_saved'), 'ok');
          loadFiles();
        } catch (err) {
          showToast(err?.message || t('toast_error'), 'error');
        }
      });

      box.appendChild(el('div', 'row row--between',
        el('span', { className: 'chip mono', text: e2ee ? `${code.slice(0, 9)}… (E2EE)` : code }),
        fileInp,
        el('button', { type: 'button', className: 'btn btn--sm btn--primary', text: isZh() ? '上传文件' : 'Upload file', onClick: () => fileInp.click() })
      ));
      box.appendChild(listSlot);
      if (typeof globalThis.fetch === 'function') loadFiles();
    };
    draw();
    return box;
  }));

  // 3. Reference Formula Sheet (textbook math typesetting with stacked fractions & radicals)
  root.appendChild(accordionModule(isZh() ? '高频数理公式速查' : 'Formula Quick Reference', initialSub === 'formulas' || !initialSub, () => {
    const m = (...parts) => el('span', 'math-expr', ...parts);
    const frac = (num, den) => el('span', 'math-frac',
      el('span', 'math-frac__num', ...(Array.isArray(num) ? num : [num])),
      el('span', 'math-frac__den', ...(Array.isArray(den) ? den : [den]))
    );
    const sqrt = (body) => el('span', 'math-sqrt', '√', el('span', 'math-sqrt__body', ...(Array.isArray(body) ? body : [body])));
    const sup = (s) => el('sup', { text: String(s) });
    const sub = (s) => el('sub', { text: String(s) });

    const FORMULAS = [
      { cat: 'alg', en: 'Algebra', zh: '代数', nameEn: 'Quadratic Formula', nameZh: '求根公式', expr: () => m('x =', frac(['−b ± ', sqrt(['b', sup(2), ' − 4ac'])], '2a')) },
      { cat: 'alg', en: 'Algebra', zh: '代数', nameEn: 'Discriminant', nameZh: '判别式', expr: () => m('Δ = b', sup(2), ' − 4ac') },
      { cat: 'alg', en: 'Algebra', zh: '代数', nameEn: 'AP Sum', nameZh: '等差数列前 n 项和', expr: () => m('S', sub('n'), ' =', frac('n', '2'), '(2a', sub('1'), ' + (n − 1)d)') },
      { cat: 'alg', en: 'Algebra', zh: '代数', nameEn: 'GP Sum', nameZh: '等比数列前 n 项和', expr: () => m('S', sub('n'), ' = a', frac(['1 − r', sup('n')], '1 − r')) },
      { cat: 'geo', en: 'Geometry', zh: '几何', nameEn: 'Sphere Volume', nameZh: '球体积', expr: () => m('V =', frac('4', '3'), 'πr', sup(3)) },
      { cat: 'geo', en: 'Geometry', zh: '几何', nameEn: 'Cone Volume', nameZh: '圆锥体积', expr: () => m('V =', frac('1', '3'), 'πr', sup(2), 'h') },
      { cat: 'geo', en: 'Geometry', zh: '几何', nameEn: 'Law of Cosines', nameZh: '余弦定理', expr: () => m('c', sup(2), ' = a', sup(2), ' + b', sup(2), ' − 2ab cos C') },
      { cat: 'geo', en: 'Geometry', zh: '几何', nameEn: 'Law of Sines', nameZh: '正弦定理', expr: () => m(frac('a', 'sin A'), '=', frac('b', 'sin B'), '=', frac('c', 'sin C')) },
      { cat: 'phy', en: 'Physics', zh: '物理', nameEn: 'Kinematics', nameZh: '匀变速位移', expr: () => m('Δx = v', sub(0), 't +', frac('1', '2'), 'at', sup(2)) },
      { cat: 'phy', en: 'Physics', zh: '物理', nameEn: 'Kinetic Energy', nameZh: '动能定理', expr: () => m('E', sub('k'), ' =', frac('1', '2'), 'mv', sup(2)) },
      { cat: 'phy', en: 'Physics', zh: '物理', nameEn: 'Centripetal Force', nameZh: '向心力', expr: () => m('F', sub('c'), ' =', frac(['mv', sup(2)], 'r')) },
      { cat: 'phy', en: 'Physics', zh: '物理', nameEn: 'Ohm & Power', nameZh: '欧姆与电功率', expr: () => m('V = IR ,  P = VI = I', sup(2), 'R') },
      { cat: 'chem', en: 'Chemistry', zh: '化学', nameEn: 'Ideal Gas Law', nameZh: '理想气体状态方程', expr: () => m('PV = nRT  (R = 8.314 J/mol·K)') },
      { cat: 'chem', en: 'Chemistry', zh: '化学', nameEn: 'Molarity', nameZh: '物质的量浓度', expr: () => m('c =', frac('n', 'V'), ' ,  n =', frac('m', 'M')) },
      { cat: 'stat', en: 'Statistics', zh: '统计', nameEn: 'Standard Deviation', nameZh: '标准差', expr: () => m('σ =', sqrt(frac(['Σ(x', sub('i'), ' − μ)', sup(2)], 'N'))) },
      { cat: 'stat', en: 'Statistics', zh: '统计', nameEn: 'z-score', nameZh: '标准分数 z', expr: () => m('z =', frac('x − μ', 'σ')) },
      { cat: 'alg', en: 'Calculus', zh: '微积分', nameEn: 'Integration by Parts', nameZh: '分部积分', expr: () => m('∫ u dv = uv − ∫ v du') }
    ];

    let activeCat = 'all';
    let q = '';
    const box = el('div', 'stack');
    const searchIn = el('input', { type: 'search', className: 'input', placeholder: isZh() ? '搜索公式名称或符号…' : 'Search formula name or symbol…' });
    const chipsEl = el('div', 'chips chips--scroll');
    const listEl = el('div', 'stack');

    const CATS = [
      ['all', isZh() ? '全部' : 'All'],
      ['alg', isZh() ? '代数与微积分' : 'Algebra & Calc'],
      ['geo', isZh() ? '几何三角' : 'Geometry'],
      ['phy', isZh() ? '物理' : 'Physics'],
      ['chem', isZh() ? '化学' : 'Chemistry'],
      ['stat', isZh() ? '统计' : 'Statistics']
    ];

    const draw = () => {
      clear(chipsEl);
      for (const [id, lbl] of CATS) {
        chipsEl.appendChild(el('button', {
          type: 'button',
          className: `chip${activeCat === id ? ' is-active' : ''}`,
          text: lbl,
          onClick: () => { activeCat = id; draw(); }
        }));
      }

      clear(listEl);
      const term = q.trim().toLowerCase();
      const filtered = FORMULAS.filter((f) => {
        if (activeCat !== 'all' && f.cat !== activeCat) return false;
        if (!term) return true;
        return `${f.nameEn} ${f.nameZh} ${f.en} ${f.zh}`.toLowerCase().includes(term);
      });
      if (!filtered.length) {
        listEl.appendChild(el('div', { className: 'cmdk__meta', text: t('cmd_empty') }));
        return;
      }
      for (const f of filtered) {
        listEl.appendChild(el('div', 'formula-row',
          el('div', null,
            el('div', { className: 'formula-row__label', text: isZh() ? f.nameZh : f.nameEn }),
            el('span', { className: 'cmdk__meta', text: isZh() ? f.zh : f.en })
          ),
          f.expr()
        ));
      }
    };

    searchIn.addEventListener('input', () => { q = searchIn.value; draw(); });
    draw();
    box.appendChild(searchIn);
    box.appendChild(chipsEl);
    box.appendChild(listEl);
    return box;
  }));

  // 4. Periodic Table Quick Search (all 118 elements)
  root.appendChild(accordionModule(isZh() ? '元素周期表速查' : 'Periodic Table', initialSub === 'elements', () => {
    const ELEMENTS_RAW = '1,H,Hydrogen,1.008,nonmetal;2,He,Helium,4.0026,noble;3,Li,Lithium,6.94,alkali;4,Be,Beryllium,9.0122,alkaline;5,B,Boron,10.81,metalloid;6,C,Carbon,12.011,nonmetal;7,N,Nitrogen,14.007,nonmetal;8,O,Oxygen,15.999,nonmetal;9,F,Fluorine,18.998,halogen;10,Ne,Neon,20.180,noble;11,Na,Sodium,22.990,alkali;12,Mg,Magnesium,24.305,alkaline;13,Al,Aluminium,26.982,post;14,Si,Silicon,28.085,metalloid;15,P,Phosphorus,30.974,nonmetal;16,S,Sulfur,32.06,nonmetal;17,Cl,Chlorine,35.45,halogen;18,Ar,Argon,39.948,noble;19,K,Potassium,39.098,alkali;20,Ca,Calcium,40.078,alkaline;21,Sc,Scandium,44.956,transition;22,Ti,Titanium,47.867,transition;23,V,Vanadium,50.942,transition;24,Cr,Chromium,51.996,transition;25,Mn,Manganese,54.938,transition;26,Fe,Iron,55.845,transition;27,Co,Cobalt,58.933,transition;28,Ni,Nickel,58.693,transition;29,Cu,Copper,63.546,transition;30,Zn,Zinc,65.38,transition;31,Ga,Gallium,69.723,post;32,Ge,Germanium,72.630,metalloid;33,As,Arsenic,74.922,metalloid;34,Se,Selenium,78.971,nonmetal;35,Br,Bromine,79.904,halogen;36,Kr,Krypton,83.798,noble;37,Rb,Rubidium,85.468,alkali;38,Sr,Strontium,87.62,alkaline;39,Y,Yttrium,88.906,transition;40,Zr,Zirconium,91.224,transition;41,Nb,Niobium,92.906,transition;42,Mo,Molybdenum,95.95,transition;43,Tc,Technetium,98,transition;44,Ru,Ruthenium,101.07,transition;45,Rh,Rhodium,102.91,transition;46,Pd,Palladium,106.42,transition;47,Ag,Silver,107.87,transition;48,Cd,Cadmium,112.41,transition;49,In,Indium,114.82,post;50,Sn,Tin,118.71,post;51,Sb,Antimony,121.76,metalloid;52,Te,Tellurium,127.60,metalloid;53,I,Iodine,126.90,halogen;54,Xe,Xenon,131.29,noble;55,Cs,Caesium,132.91,alkali;56,Ba,Barium,137.33,alkaline;57,La,Lanthanum,138.91,lanthanide;58,Ce,Cerium,140.12,lanthanide;59,Pr,Praseodymium,140.91,lanthanide;60,Nd,Neodymium,144.24,lanthanide;61,Pm,Promethium,145,lanthanide;62,Sm,Samarium,150.36,lanthanide;63,Eu,Europium,151.96,lanthanide;64,Gd,Gadolinium,157.25,lanthanide;65,Tb,Terbium,158.93,lanthanide;66,Dy,Dysprosium,162.50,lanthanide;67,Ho,Holmium,164.93,lanthanide;68,Er,Erbium,167.26,lanthanide;69,Tm,Thulium,168.93,lanthanide;70,Yb,Ytterbium,173.05,lanthanide;71,Lu,Lutetium,174.97,lanthanide;72,Hf,Hafnium,178.49,transition;73,Ta,Tantalum,180.95,transition;74,W,Tungsten,183.84,transition;75,Re,Rhenium,186.21,transition;76,Os,Osmium,190.23,transition;77,Ir,Iridium,192.22,transition;78,Pt,Platinum,195.08,transition;79,Au,Gold,196.97,transition;80,Hg,Mercury,200.59,transition;81,Tl,Thallium,204.38,post;82,Pb,Lead,207.2,post;83,Bi,Bismuth,208.98,post;84,Po,Polonium,209,post;85,At,Astatine,210,halogen;86,Rn,Radon,222,noble;87,Fr,Francium,223,alkali;88,Ra,Radium,226,alkaline;89,Ac,Actinium,227,actinide;90,Th,Thorium,232.04,actinide;91,Pa,Protactinium,231.04,actinide;92,U,Uranium,238.03,actinide;93,Np,Neptunium,237,actinide;94,Pu,Plutonium,244,actinide;95,Am,Americium,243,actinide;96,Cm,Curium,247,actinide;97,Bk,Berkelium,247,actinide;98,Cf,Californium,251,actinide;99,Es,Einsteinium,252,actinide;100,Fm,Fermium,257,actinide;101,Md,Mendelevium,258,actinide;102,No,Nobelium,259,actinide;103,Lr,Lawrencium,266,actinide;104,Rf,Rutherfordium,267,transition;105,Db,Dubnium,268,transition;106,Sg,Seaborgium,269,transition;107,Bh,Bohrium,270,transition;108,Hs,Hassium,269,transition;109,Mt,Meitnerium,278,transition;110,Ds,Darmstadtium,281,transition;111,Rg,Roentgenium,282,transition;112,Cn,Copernicium,285,transition;113,Nh,Nihonium,286,post;114,Fl,Flerovium,289,post;115,Mc,Moscovium,290,post;116,Lv,Livermorium,293,post;117,Ts,Tennessine,294,halogen;118,Og,Oganesson,294,noble';
    const elems = ELEMENTS_RAW.split(';').map((r) => {
      const [z, sym, name, mass, cat] = r.split(',');
      return { z, sym, name, mass, cat };
    });

    const box = el('div', 'stack');
    const searchIn = el('input', { type: 'search', className: 'input', placeholder: isZh() ? '搜索元素符号、名称或原子序数 (如 Au, 79)…' : 'Search symbol, name, or Z (e.g. Au, 79)…' });
    const grid = el('div', 'elem-grid');
    const orbitalDetail = el('div', { className: 'card card--quiet card--pad stack', 'data-testid': 'util-orbital-detail' });
    orbitalDetail.hidden = true;
    const renderOrbital = (elem) => {
      clear(orbitalDetail);
      const z = Number(elem.z) || 1;
      const cfg = electronConfigOf(z);
      const last = cfg.subshells[cfg.subshells.length - 1] || { label: '1s', count: 1, cap: 2 };
      const boxes = Math.ceil(last.cap / 2);
      const boxNodes = [];
      for (let i = 0; i < boxes; i++) {
        const up = last.count > i ? '↑' : '';
        const dn = last.count > i + boxes ? '↓' : '';
        boxNodes.push(el('span', { className: 'chip mono', text: (up + dn) || '·' }));
      }
      orbitalDetail.appendChild(el('div', 'row row--between row--wrap',
        el('strong', { text: `${elem.z} · ${elem.sym} (${elem.name})` }),
        el('span', { className: 'mono chip chip--accent', text: cfg.text })
      ));
      orbitalDetail.appendChild(el('div', 'row row--wrap',
        el('span', { className: 'cmdk__meta', text: `${last.label}:` }),
        ...boxNodes
      ));
      orbitalDetail.hidden = false;
    };

    const draw = () => {
      clear(grid);
      const q = searchIn.value.trim().toLowerCase();
      const shown = elems.filter((e) => !q || e.sym.toLowerCase() === q || e.sym.toLowerCase().includes(q) || e.name.toLowerCase().includes(q) || e.z === q).slice(0, q ? 40 : 18);
      if (!shown.length) {
        grid.appendChild(el('div', { className: 'cmdk__meta', text: t('cmd_empty') }));
        return;
      }
      for (const e of shown) {
        grid.appendChild(el('button', {
          type: 'button',
          className: 'elem-tile',
          'data-testid': `elem-tile-${e.sym}`,
          onClick: () => renderOrbital(e)
        },
        el('div', 'row row--between',
          el('span', { className: 'mono cmdk__meta', text: e.z }),
          el('span', { className: 'cmdk__meta', text: e.cat })
        ),
        el('strong', { style: { fontSize: '18px' }, text: e.sym }),
        el('span', { className: 'cmdk__meta truncate', text: `${e.name} · ${e.mass}` })));
      }
    };

    searchIn.addEventListener('input', draw);
    draw();
    box.appendChild(searchIn);
    box.appendChild(orbitalDetail);
    box.appendChild(grid);
    return box;
  }));

  // 5. Custom Formulas (Store v2 'formulas' collection)
  root.appendChild(accordionModule(isZh() ? '自定义公式库' : 'Custom Formulas', initialSub === 'formulas', () => {
    const box = el('div', { className: 'stack', 'data-testid': 'util-custom-formulas' });
    const draw = () => {
      clear(box);
      const nameIn = el('input', { type: 'text', className: 'input', placeholder: isZh() ? '公式名称' : 'Formula name', 'data-testid': 'formula-title-input' });
      const exprIn = el('input', { type: 'text', className: 'input mono', placeholder: 'E = mc^2', 'data-testid': 'formula-expr-input' });
      const subjSel = el('select', 'select',
        el('option', { value: '', text: t('unfiled') }),
        ...store.activeSubjects().map((s) => el('option', { value: s.id, text: store.subjectName(s.id) }))
      );
      const list = (store.all('formulas') || []).filter((f) => f && !f._del);
      box.appendChild(el('div', 'row row--wrap', nameIn, exprIn, subjSel, el('button', {
        type: 'button',
        className: 'btn btn--sm btn--primary',
        'data-testid': 'formula-add-btn',
        text: t('add'),
        onClick: () => {
          if (!nameIn.value.trim() || !exprIn.value.trim()) return;
          store.add('formulas', { title: nameIn.value.trim(), expr: exprIn.value.trim(), subjectId: subjSel.value || '' });
          draw();
        }
      })));
      for (const f of list) {
        box.appendChild(el('div', 'kv-row',
          el('div', null,
            el('strong', { text: f.title || '' }),
            el('div', { className: 'mono cmdk__meta', text: f.expr || '' })
          ),
          el('button', { type: 'button', className: 'btn btn--xs btn--ghost', text: t('delete'), onClick: () => { store.remove('formulas', f.id); draw(); } })
        ));
      }
      if (!list.length) box.appendChild(el('div', { className: 'cmdk__meta', text: t('task_empty') }));
    };
    draw();
    return box;
  }));

  // 6. Mistake Log (linked with Correction tasks)
  root.appendChild(accordionModule(isZh() ? '错题本' : 'Mistake Log', initialSub === 'mistakes', () => {
    const box = el('div', { className: 'stack', 'data-testid': 'util-mistake-log' });
    const draw = () => {
      clear(box);
      const topicIn = el('input', { type: 'text', className: 'input', placeholder: isZh() ? '知识点 / 题目…' : 'Topic / problem…' });
      const fixIn = el('input', { type: 'text', className: 'input', placeholder: isZh() ? '订正思路…' : 'Correction note…' });
      const list = (store.all('mistakes') || []).filter((m) => m && !m._del);
      box.appendChild(el('div', 'row row--wrap', topicIn, fixIn, el('button', {
        type: 'button',
        className: 'btn btn--sm btn--primary',
        text: t('add'),
        onClick: () => {
          if (!topicIn.value.trim()) return;
          store.add('mistakes', { topic: topicIn.value.trim(), fix: fixIn.value.trim(), reviewed: false });
          draw();
        }
      })));
      for (const m of list) {
        box.appendChild(el('div', 'kv-row',
          el('div', null,
            el('strong', { text: m.topic || '' }),
            m.fix ? el('div', { className: 'cmdk__meta', text: m.fix }) : null
          ),
          el('div', 'row',
            el('button', {
              type: 'button',
              className: `btn btn--xs${m.reviewed ? ' btn--primary' : ' btn--soft'}`,
              text: m.reviewed ? (isZh() ? '已掌握' : 'Reviewed') : (isZh() ? '待复习' : 'Review'),
              onClick: () => { store.patch('mistakes', m.id, { reviewed: !m.reviewed }); draw(); }
            }),
            el('button', { type: 'button', className: 'btn btn--xs btn--ghost', text: t('delete'), onClick: () => { store.remove('mistakes', m.id); draw(); } })
          )
        ));
      }
      if (!list.length) box.appendChild(el('div', { className: 'cmdk__meta', text: t('task_empty') }));
    };
    draw();
    return box;
  }));

  // 7. Revision & Sleep Cycle Calculators
  root.appendChild(accordionModule(isZh() ? '复习节奏与睡眠周期' : 'Revision & Sleep Calculators', initialSub === 'sleep', () => {
    const box = el('div', { className: 'stack', 'data-testid': 'util-rev-sleep' });
    const chaptersIn = el('input', { type: 'number', className: 'input mono', min: 1, value: '10', style: { maxWidth: '80px' } });
    const daysIn = el('input', { type: 'number', className: 'input mono', min: 1, value: '5', style: { maxWidth: '80px' } });
    const paceOut = el('span', { className: 'chip chip--accent mono' });
    const updPace = () => {
      const ch = Math.max(1, Number(chaptersIn.value) || 1);
      const dy = Math.max(1, Number(daysIn.value) || 1);
      paceOut.textContent = `${(ch / dy).toFixed(1)} ch/day`;
    };
    chaptersIn.addEventListener('input', updPace);
    daysIn.addEventListener('input', updPace);
    updPace();

    const wakeIn = el('input', { type: 'time', className: 'input mono', value: '07:00', style: { maxWidth: '120px' } });
    const sleepOut = el('div', 'row row--wrap');
    const updSleep = () => {
      clear(sleepOut);
      const m = /^(\d{2}):(\d{2})$/.exec(wakeIn.value || '07:00');
      if (!m) return;
      const wakeMin = Number(m[1]) * 60 + Number(m[2]);
      for (const cycles of [6, 5, 4]) {
        const bed = (wakeMin - cycles * 90 - 15 + 1440 * 2) % 1440;
        const hh = String(Math.floor(bed / 60)).padStart(2, '0');
        const mm = String(bed % 60).padStart(2, '0');
        sleepOut.appendChild(el('span', { className: 'chip mono', text: `${hh}:${mm} (${cycles}c)` }));
      }
    };
    wakeIn.addEventListener('input', updSleep);
    updSleep();

    box.appendChild(el('div', 'row row--wrap', el('span', { text: isZh() ? '章节/天数' : 'Chapters / Days' }), chaptersIn, daysIn, paceOut));
    box.appendChild(el('div', 'row row--wrap', el('span', { text: isZh() ? '起床时间' : 'Wake time' }), wakeIn, sleepOut));
    return box;
  }));

  // 8. Print Hub
  root.appendChild(accordionModule(isZh() ? '打印中心' : 'Print Hub', initialSub === 'printhub', () => {
    const box = el('div', { className: 'stack', 'data-testid': 'util-print-hub' });
    box.appendChild(el('div', {
      className: 'cmdk__meta',
      text: isZh() ? '打印当前课表、未完成作业或复习公式页。' : 'Print a clean sheet of your timetable, open homework, or formulas.'
    }));
    box.appendChild(el('div', 'row row--wrap',
      el('button', { type: 'button', className: 'btn btn--sm btn--primary no-print', text: isZh() ? '打印当前视图' : 'Print Sheet', onClick: () => globalThis.print?.() })
    ));
    return box;
  }));

  // 9. Subjects Manager quick button
  root.appendChild(el('div', 'card card--pad row row--between',
    el('strong', { text: st('set_subjects') }),
    el('button', { type: 'button', className: 'btn btn--sm btn--soft', text: t('edit'), onClick: () => openSubjectsManager() })
  ));

  return root;
}
