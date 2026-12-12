/**
 * @fileoverview Writing Studio — Essay Outliner + Bilingual Word/CJK Counter + Citation Maker.
 */
import { clear, el } from '../../ui/dom.js';
import { isZh, t } from '../../core/i18n.js';
import { getStore, getU } from '../../core/env.js';
import { showToast } from '../../ui/toast.js';

let writingTab = 'counter';
let activeEssayId = '';

function countWordsAndCjk(txt) {
  const s = String(txt || '');
  const cjk = (s.match(/[\u4e00-\u9fff]/g) || []).length;
  const nonCjk = (s.replace(/[\u4e00-\u9fff]/g, ' ').trim().match(/[A-Za-z0-9'’-]+/g) || []).length;
  return { total: cjk + nonCjk, cjk };
}

function makeBlankOutline(u) {
  return {
    title: isZh() ? '新写作提纲' : 'New Essay Outline',
    thesis: '',
    words: 800,
    paragraphs: [
      { name: 'Introduction', target: 120, text: '' },
      { name: 'Body 1', target: 280, text: '' },
      { name: 'Body 2', target: 280, text: '' },
      { name: 'Conclusion', target: 120, text: '' }
    ],
    date: u.today()
  };
}

function renderCounterPane() {
  const area = el('textarea', {
    className: 'textarea',
    placeholder: isZh() ? '粘贴英文或中文草稿，实时统计字数与阅读时间…' : 'Paste English or Chinese draft for live word, CJK, and reading stats…'
  });
  area.rows = 8;

  const statsEl = el('div', 'stat-row');
  const update = () => {
    clear(statsEl);
    const txt = area.value;
    const { total, cjk } = countWordsAndCjk(txt);
    const mins = Math.max(1, Math.ceil(total / 200));

    statsEl.appendChild(el('div', 'stat-tile', el('span', { className: 'stat-tile__label', text: isZh() ? '总词/字数' : 'Words + CJK' }), el('div', { className: 'stat-tile__val', text: String(total) })));
    statsEl.appendChild(el('div', 'stat-tile', el('span', { className: 'stat-tile__label', text: isZh() ? '汉字数' : 'CJK Chars' }), el('div', { className: 'stat-tile__val', text: String(cjk) })));
    statsEl.appendChild(el('div', 'stat-tile', el('span', { className: 'stat-tile__label', text: isZh() ? '字符(含空格)' : 'Total Chars' }), el('div', { className: 'stat-tile__val', text: String(txt.length) })));
    statsEl.appendChild(el('div', 'stat-tile', el('span', { className: 'stat-tile__label', text: isZh() ? '预计阅读' : 'Read Time' }), el('div', { className: 'stat-tile__val', text: total ? `${mins}m` : '0m' })));
  };
  area.addEventListener('input', update);
  update();

  return el('div', 'card card--pad stack', statsEl, area);
}

function renderOutlinePane() {
  const store = getStore();
  const u = getU();
  const root = el('div', 'card card--pad stack');

  const draw = () => {
    clear(root);
    const essays = store.all('essays').filter((e) => e && !e._del);
    let active = essays.find((e) => e.id === activeEssayId) || essays[0] || null;
    if (active) activeEssayId = active.id;

    // Draft template if no persisted essay exists yet (never auto-adds to Store during render!)
    let draft = active ? null : makeBlankOutline(u);
    const curObj = active || draft;

    const essaySel = el('select', { className: 'select', 'aria-label': isZh() ? '选择提纲' : 'Select outline' },
      ...(essays.length
        ? essays.map((e) => el('option', { value: e.id, text: e.title || (isZh() ? '未命名提纲' : 'Untitled Outline') }))
        : [el('option', { value: '', text: isZh() ? '（未保存草稿 — 编辑后自动保存）' : '(New draft — edits save automatically)' })])
    );
    essaySel.value = active ? active.id : '';
    essaySel.addEventListener('change', () => {
      activeEssayId = essaySel.value;
      draw();
    });

    const headerBar = el('div', 'row row--wrap row--between',
      essaySel,
      el('div', 'row',
        el('button', {
          type: 'button',
          className: 'btn btn--sm btn--soft',
          text: `+ ${isZh() ? '新建提纲' : 'New Outline'}`,
          onClick: () => {
            const created = store.add('essays', makeBlankOutline(u));
            activeEssayId = created.id;
            showToast(t('toast_saved'), 'ok');
            draw();
          }
        }),
        active ? el('button', {
          type: 'button',
          className: 'btn btn--sm btn--danger',
          text: t('delete'),
          onClick: () => {
            store.remove('essays', active.id);
            activeEssayId = '';
            showToast(t('toast_deleted'), 'ok');
            draw();
          }
        }) : null
      )
    );

    const totalChip = el('span', { className: 'chip chip--accent mono', text: '0w' });
    const titleIn = el('input', { type: 'text', className: 'input', value: curObj.title || '', placeholder: isZh() ? '提纲标题' : 'Outline title…' });
    const thesisIn = el('input', { type: 'text', className: 'input', value: curObj.thesis || '', placeholder: isZh() ? '中心论点 (Thesis)' : 'Thesis statement…' });

    const ensurePersisted = () => {
      if (active) return active;
      active = store.add('essays', draft);
      activeEssayId = active.id;
      draft = null;
      return active;
    };

    let saveTimer = null;
    const scheduleSave = () => {
      if (saveTimer) clearTimeout(saveTimer);
      saveTimer = setTimeout(() => {
        const rec = ensurePersisted();
        store.patch('essays', rec.id, {
          title: titleIn.value.trim() || (isZh() ? '新写作提纲' : 'Untitled Outline'),
          thesis: thesisIn.value,
          paragraphs: rec.paragraphs
        });
      }, 350);
    };

    const refreshTotalCount = () => {
      const target = active || curObj;
      const sum = (target.paragraphs || []).reduce((acc, p) => acc + countWordsAndCjk(p.text).total, 0);
      totalChip.textContent = `${sum}w`;
    };

    titleIn.addEventListener('input', () => { curObj.title = titleIn.value; scheduleSave(); });
    thesisIn.addEventListener('input', () => { curObj.thesis = thesisIn.value; scheduleSave(); });

    const parasEl = el('div', 'stack', ...(curObj.paragraphs || []).map((p, idx) => {
      const cntLbl = el('span', { className: 'mono cmdk__meta', text: `${countWordsAndCjk(p.text).total} / ${p.target}w` });
      const pArea = el('textarea', { className: 'textarea', value: p.text || '', placeholder: p.name });
      pArea.rows = 3;
      pArea.addEventListener('input', () => {
        const target = ensurePersisted();
        const next = (target.paragraphs || curObj.paragraphs || []).map((x, j) => (j === idx ? { ...x, text: pArea.value } : x));
        target.paragraphs = next;
        cntLbl.textContent = `${countWordsAndCjk(pArea.value).total} / ${p.target}w`;
        refreshTotalCount();
        scheduleSave();
      });
      return el('div', 'field',
        el('div', 'row row--between', el('span', { className: 'field__label', text: p.name }), cntLbl),
        pArea
      );
    }));

    refreshTotalCount();
    root.appendChild(headerBar);
    root.appendChild(el('div', 'row row--between', titleIn, totalChip));
    root.appendChild(thesisIn);
    root.appendChild(parasEl);
  };

  draw();
  return root;
}

function renderCitePane() {
  const authorIn = el('input', { type: 'text', className: 'input', placeholder: isZh() ? '作者（如：Smith, John）' : 'Author (e.g. Smith, John)' });
  const titleIn = el('input', { type: 'text', className: 'input', placeholder: isZh() ? '文章或书名' : 'Title' });
  const pubIn = el('input', { type: 'text', className: 'input', placeholder: isZh() ? '期刊/出版社' : 'Journal / Publisher' });
  const yearIn = el('input', { type: 'text', className: 'input', placeholder: '2026' });
  const styleSel = el('select', 'select',
    el('option', { value: 'apa', text: 'APA 7' }),
    el('option', { value: 'mla', text: 'MLA 9' })
  );
  const out = el('div', { className: 'card card--pad mono', style: { fontSize: '12.5px' }, text: '' });

  const buildCite = () => {
    const a = authorIn.value.trim() || 'Author.';
    const ti = titleIn.value.trim() || 'Title';
    const pub = pubIn.value.trim() || 'Publisher';
    const y = yearIn.value.trim() || '2026';
    out.textContent = styleSel.value === 'apa'
      ? `${a} (${y}). ${ti}. ${pub}.`
      : `${a} "${ti}." ${pub}, ${y}.`;
  };
  [authorIn, titleIn, pubIn, yearIn, styleSel].forEach((x) => x.addEventListener('input', buildCite));
  buildCite();

  return el('div', 'card card--pad stack',
    el('div', 'formgrid', authorIn, titleIn, pubIn, yearIn, styleSel),
    out,
    el('button', {
      type: 'button',
      className: 'btn btn--sm btn--primary',
      text: isZh() ? '复制引用' : 'Copy Citation',
      onClick: () => navigator.clipboard?.writeText(out.textContent).then(() => showToast(t('toast_saved'), 'ok'))
    })
  );
}

export function renderWritingStudio() {
  const root = el('div', 'stack');
  const slot = el('div', 'stack');
  const draw = () => {
    clear(slot);
    if (writingTab === 'counter') slot.appendChild(renderCounterPane());
    else if (writingTab === 'outline') slot.appendChild(renderOutlinePane());
    else slot.appendChild(renderCitePane());
  };

  const tabs = el('div', 'seg', ...[
    ['counter', isZh() ? '字数统计' : 'Word & CJK Counter'],
    ['outline', isZh() ? '论文大纲' : 'Essay Outliner'],
    ['cite', isZh() ? '引用生成' : 'Citation Maker']
  ].map(([id, lbl]) => el('button', {
    type: 'button',
    className: `seg__btn${writingTab === id ? ' is-active' : ''}`,
    text: lbl,
    onClick: () => {
      writingTab = id;
      Array.from(tabs.children).forEach((b, i) => b.classList.toggle('is-active', ['counter', 'outline', 'cite'][i] === id));
      draw();
    }
  })));

  root.appendChild(tabs);
  root.appendChild(slot);
  draw();
  return root;
}
