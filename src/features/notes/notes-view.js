/**
 * @fileoverview Notes Workspace — Fast List Mode (default on phones <= 760px, <50ms)
 * + 1-Tap On-Demand 3D Galaxy Mode (#folio-stage) with Store sync bridge.
 */
import { clear, el } from '../../ui/dom.js';
import { icon } from '../../ui/icons.js';
import { isZh, t } from '../../core/i18n.js';
import { getFolioHost, getStore, getSync } from '../../core/env.js';
import { ensureFolioLoaded } from '../../core/loader.js';
import { openDialog } from '../../ui/dialog.js';
import { showToast } from '../../ui/toast.js';
import { mountNpcPerch, mountSeasonalTrace } from '../../ui/npc-perch.js';

const LS_NOTES_MODE = 'sp_notes_mode';
let filterQ = '';
let filterSubject = 'all';

export function getNotesModePref() {
  try {
    const saved = localStorage.getItem(LS_NOTES_MODE);
    if (saved === 'list' || saved === 'galaxy') return saved;
  } catch (_) {}
  try {
    if (globalThis.matchMedia?.('(max-width: 760px)').matches) return 'list';
  } catch (_) {}
  return 'galaxy';
}

export function setNotesModePref(mode) {
  const next = mode === 'list' ? 'list' : 'galaxy';
  try { localStorage.setItem(LS_NOTES_MODE, next); } catch (_) {}
  if (next === 'list') {
    const fh = getFolioHost();
    if (fh?.pause) fh.pause();
  }
  return next;
}

function resolveSubjectMeta(sid) {
  if (!sid) return null;
  const store = getStore();
  const raw = String(sid);
  if (raw.startsWith('ps_')) {
    const pid = raw.slice(3);
    const sub = store.subjectById(pid);
    if (sub) return { id: raw, name: store.subjectName(pid), color: store.subjectColor(pid) };
  }
  const fSub = store.get('folio_subject', raw);
  if (fSub && !fSub._del) return { id: fSub.id, name: fSub.name, color: fSub.color || '#64748b' };
  const direct = store.subjectById(raw);
  if (direct) return { id: `ps_${direct.id}`, name: store.subjectName(direct.id), color: store.subjectColor(direct.id) };
  return null;
}

export function resetNotesFilterState() {
  filterQ = '';
  filterSubject = 'all';
}

export function openNoteModalById(noteId, onSaved) {
  const store = getStore();
  const existing = store?.get?.('folio_note', noteId);
  if (!existing || existing._del) return false;
  const note = existing;
  const titleInp = el('input', { type: 'text', className: 'input', autofocus: true, value: note.title || '', placeholder: t('title_label') });
  const subjSel = el('select', 'select',
    el('option', { value: '', text: t('unfiled') }),
    ...store.activeSubjects().map((s) => el('option', { value: `ps_${s.id}`, text: store.subjectName(s.id) }))
  );
  if (note.subjectId && !Array.from(subjSel.options).some((o) => o.value === note.subjectId)) {
    const m = resolveSubjectMeta(note.subjectId);
    if (m) subjSel.appendChild(el('option', { value: m.id, text: m.name }));
  }
  subjSel.value = note.subjectId || '';
  const starChk = el('input', { type: 'checkbox', checked: Boolean(note.starred) });
  const bodyArea = el('textarea', { className: 'textarea', value: note.body || '', placeholder: t('notes_body') });
  bodyArea.rows = 8;

  openDialog({
    title: note.title || t('nav_notes'),
    body: el('div', 'formgrid',
      el('label', 'field field--wide', el('span', { className: 'field__label', text: t('title_label') }), titleInp),
      el('label', 'field', el('span', { className: 'field__label', text: t('subject_label') }), subjSel),
      el('label', { className: 'field', style: { justifyContent: 'center' } }, el('span', 'row', starChk, el('span', { text: `★ ${t('notes_starred')}` }))),
      el('label', 'field field--wide', el('span', { className: 'field__label', text: t('notes_body') }), bodyArea)
    ),
    size: 'md',
    actions: [
      {
        label: t('delete'),
        kind: 'danger',
        apart: true,
        onClick: () => {
          store.remove('folio_note', existing.id);
          getSync()?.now?.();
          showToast(t('toast_deleted'), 'ok');
          onSaved?.();
        }
      },
      { label: t('cancel') },
      {
        label: t('save'),
        kind: 'primary',
        submit: true,
        onClick: () => {
          const title = titleInp.value.trim();
          const bodyTxt = bodyArea.value.trim();
          if (!title && !bodyTxt) { showToast(t('task_title_req'), 'warn'); return false; }
          store.put('folio_note', {
            ...existing,
            title: title || existing.title || 'Untitled',
            body: bodyTxt,
            subjectId: subjSel.value || '',
            starred: starChk.checked,
            updated: Date.now()
          });
          getSync()?.now?.();
          showToast(t('toast_saved'), 'ok');
          onSaved?.();
          return true;
        }
      }
    ]
  });
  return true;
}

export function renderFastNotesList(onToggleGalaxy) {
  const store = getStore();
  const root = el('div', { className: 'stack', 'data-testid': 'fast-notes-list' });
  const chipsSlot = el('div', 'chips chips--scroll');
  const listSlot = el('div', 'notes-list');
  const subTitle = el('div', { className: 'cmdk__meta' });

  const openNoteModal = (existing) => {
    const isNew = !existing;
    const note = existing || {
      title: '',
      body: '',
      subjectId: (filterSubject !== 'all' && filterSubject !== 'starred') ? filterSubject : '',
      starred: false
    };

    const titleInp = el('input', { type: 'text', className: 'input', autofocus: true, value: note.title || '', placeholder: t('title_label') });
    const subjSel = el('select', 'select',
      el('option', { value: '', text: t('unfiled') }),
      ...store.activeSubjects().map((s) => el('option', { value: `ps_${s.id}`, text: store.subjectName(s.id) }))
    );
    if (note.subjectId && !Array.from(subjSel.options).some((o) => o.value === note.subjectId)) {
      const m = resolveSubjectMeta(note.subjectId);
      if (m) subjSel.appendChild(el('option', { value: m.id, text: m.name }));
    }
    subjSel.value = note.subjectId || '';

    const starChk = el('input', { type: 'checkbox', checked: Boolean(note.starred) });
    const bodyArea = el('textarea', { className: 'textarea', value: note.body || '', placeholder: t('notes_body') });
    bodyArea.rows = 8;

    const wordsEl = el('div', { className: 'cmdk__meta mono' });
    const updateWords = () => {
      const txt = bodyArea.value;
      const chars = txt.replace(/\s+/g, '').length;
      wordsEl.textContent = isZh() ? `${chars} 字符` : `${chars} chars`;
    };
    bodyArea.addEventListener('input', updateWords);
    updateWords();

    const body = el('div', 'formgrid',
      el('label', 'field field--wide', el('span', { className: 'field__label', text: t('title_label') }), titleInp),
      el('label', 'field', el('span', { className: 'field__label', text: t('subject_label') }), subjSel),
      el('label', { className: 'field', style: { justifyContent: 'center' } },
        el('span', 'row', starChk, el('span', { text: `★ ${t('notes_starred')}` }))
      ),
      el('label', 'field field--wide',
        el('div', 'row row--between', el('span', { className: 'field__label', text: t('notes_body') }), wordsEl),
        bodyArea
      )
    );

    const actions = [];
    if (!isNew) {
      actions.push({
        label: t('delete'),
        kind: 'danger',
        apart: true,
        onClick: () => {
          store.remove('folio_note', existing.id);
          getSync()?.now?.();
          showToast(t('toast_deleted'), 'ok');
          drawChips();
          drawCards();
        }
      });
    }
    actions.push({ label: t('cancel') });
    actions.push({
      label: t('save'),
      kind: 'primary',
      submit: true,
      onClick: () => {
        const title = titleInp.value.trim();
        const bodyTxt = bodyArea.value.trim();
        if (!title && !bodyTxt) {
          showToast(t('task_title_req'), 'warn');
          return false;
        }
        const now = Date.now();
        if (isNew) {
          store.add('folio_note', {
            id: `fn_${now.toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
            title: title || bodyTxt.split('\n')[0].slice(0, 60) || 'Untitled',
            body: bodyTxt,
            subjectId: subjSel.value || '',
            tags: [],
            starred: starChk.checked,
            created: now,
            updated: now
          });
        } else {
          store.put('folio_note', {
            ...existing,
            title: title || existing.title || 'Untitled',
            body: bodyTxt,
            subjectId: subjSel.value || '',
            starred: starChk.checked,
            updated: now
          });
        }
        getSync()?.now?.();
        showToast(t('toast_saved'), 'ok');
        drawChips();
        drawCards();
        return true;
      }
    });

    openDialog({
      title: isNew ? t('notes_new') : (note.title || t('nav_notes')),
      body,
      size: 'md',
      actions
    });
  };

  function drawChips() {
    clear(chipsSlot);
    const notes = store.all('folio_note').filter((n) => n && !n._del);
    subTitle.textContent = isZh() ? `${notes.length} 篇笔记 · 极速列表` : `${notes.length} notes · Fast List`;

    const mk = (key, label) => el('button', {
      type: 'button',
      className: `chip${filterSubject === key ? ' is-active' : ''}`,
      text: label,
      onClick: () => { filterSubject = key; drawChips(); drawCards(); }
    });
    chipsSlot.appendChild(mk('all', `${t('all')} (${notes.length})`));
    const starredCount = notes.filter((n) => n.starred).length;
    if (starredCount) chipsSlot.appendChild(mk('starred', `★ ${t('notes_starred')} (${starredCount})`));

    for (const s of store.activeSubjects()) {
      const sid = `ps_${s.id}`;
      const cnt = notes.filter((n) => n.subjectId === sid || n.subjectId === s.id).length;
      if (cnt) chipsSlot.appendChild(mk(sid, `${store.subjectName(s.id)} (${cnt})`));
    }
  }

  function drawCards() {
    clear(listSlot);
    const q = filterQ.trim().toLowerCase();
    const notes = store.all('folio_note')
      .filter((n) => n && !n._del)
      .slice()
      .sort((a, b) => {
        if (Boolean(a.starred) !== Boolean(b.starred)) return a.starred ? -1 : 1;
        return (b.updated || 0) - (a.updated || 0);
      })
      .filter((n) => {
        if (filterSubject === 'starred' && !n.starred) return false;
        if (filterSubject !== 'all' && filterSubject !== 'starred') {
          if (n.subjectId !== filterSubject && `ps_${n.subjectId}` !== filterSubject) return false;
        }
        if (!q) return true;
        const sm = resolveSubjectMeta(n.subjectId);
        return `${n.title || ''} ${n.body || ''} ${(n.tags || []).join(' ')} ${sm ? sm.name : ''}`.toLowerCase().includes(q);
      });

    if (!notes.length) {
      listSlot.appendChild(el('div', 'card empty', icon('notes', 24), el('span', { text: t('notes_empty') })));
      return;
    }

    for (const n of notes) {
      const sm = resolveSubjectMeta(n.subjectId);
      const excerpt = String(n.body || '').replace(/\s+/g, ' ').trim();
      const starBtn = el('button', {
        type: 'button',
        className: 'iconbtn',
        'aria-label': t('notes_starred'),
        onClick: (e) => {
          e.stopPropagation();
          store.put('folio_note', { ...n, starred: !n.starred, updated: Date.now() });
          getSync()?.now?.();
          drawChips();
          drawCards();
        }
      }, icon(n.starred ? 'starFilled' : 'star', 16));

      listSlot.appendChild(el('div', {
        className: 'note-card',
        role: 'button',
        tabIndex: 0,
        onClick: () => openNoteModal(n),
        onKeydown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openNoteModal(n); } }
      },
      el('div', 'row row--between',
        el('div', 'row',
          sm ? el('span', { className: 'taskrow__dot', style: { background: sm.color } }) : null,
          el('strong', { className: 'truncate', text: n.title || 'Untitled' })
        ),
        starBtn
      ),
      excerpt ? el('div', { className: 'cmdk__meta', text: excerpt.length > 120 ? excerpt.slice(0, 120) + '…' : excerpt }) : null,
      el('div', 'row row--between',
        sm ? el('span', { className: 'chip', text: sm.name }) : el('span'),
        n.updated ? el('span', { className: 'mono cmdk__meta', text: new Date(n.updated).toLocaleDateString() }) : null
      )));
    }
  }

  const searchInp = el('input', {
    type: 'search',
    className: 'input',
    value: filterQ,
    placeholder: t('notes_search_ph'),
    'aria-label': t('notes_search_ph')
  });
  searchInp.addEventListener('input', () => { filterQ = searchInp.value; drawCards(); });

  const headerCard = el('div', 'card card--pad stack',
    el('div', 'row row--between row--wrap',
      el('div', null, el('strong', { text: t('notes_fast_list') }), subTitle),
      el('div', 'row',
        el('button', { type: 'button', className: 'btn btn--sm btn--primary', text: t('notes_new'), onClick: () => openNoteModal(null) }),
        el('button', { type: 'button', className: 'btn btn--sm btn--soft', text: t('notes_to_galaxy'), onClick: () => onToggleGalaxy?.() })
      )
    ),
    searchInp,
    chipsSlot
  );
  if (store.all('folio_note').filter((n) => n && !n._del).length === 0) {
    mountNpcPerch(headerCard, { character: 'nori', slot: 'notes_empty' });
  } else {
    mountSeasonalTrace(headerCard);
  }
  root.appendChild(headerCard);
  root.appendChild(listSlot);

  drawChips();
  drawCards();
  return root;
}

/**
 * Mount / resume the 3D Galaxy shadow host inside folioStage cleanly.
 * @param {HTMLElement} folioStage
 */
export async function activateGalaxyStage(folioStage) {
  await ensureFolioLoaded();
  const fh = getFolioHost();
  if (!fh?.mount) return;
  if (!folioStage.querySelector('#folio-host')) {
    const mounted = fh.mount();
    if (mounted) folioStage.appendChild(mounted);
  }
  folioStage.classList.remove('folio-stage--hidden');
  folioStage.setAttribute('aria-hidden', 'false');
  folioStage.inert = false;
  fh.syncTheme?.();
  fh.syncRail?.();
  fh.resume?.();
}
